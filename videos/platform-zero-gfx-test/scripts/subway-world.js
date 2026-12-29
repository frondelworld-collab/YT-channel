import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.181.2/+esm";
import {
  configureTextureAniso,
  setupStudioEnvironment,
  injectRobloxShader,
  makeTilePBRMaps,
  makeBallastMaps,
  makeBrushedMetalMaps,
  makeFabricNormalMap,
  createPuddleGroup,
  createContactShadow,
  createSoftGlowSprite,
  createSoftMistTexture,
  createMidnightSkylight,
  updateDynamicShadows,
  createPostPipeline
} from "./roblox-graphics-fx.js";

const W = 1080;
const H = 1440;
const ROOT_EL = document.getElementById("root");
const DUR = parseFloat(ROOT_EL?.dataset?.duration || "12.5");
const IS_BEFORE = new URLSearchParams(window.location.search).get("gfx") === "before";

const canvas = document.getElementById("three-layer");
const whipEl = document.getElementById("whip-blur");
const vigEl = document.getElementById("horror-vignette");

const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" });
renderer.setSize(W, H, false);
renderer.setPixelRatio(1);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = IS_BEFORE ? 1.12 : 1.06;

const MAX_ANISO = IS_BEFORE ? 1 : Math.min(16, renderer.capabilities.getMaxAnisotropy() || 8);

const scene = new THREE.Scene();
const skyBg = new THREE.Color(IS_BEFORE ? 0x162b4a : 0x0b172a);
scene.background = skyBg;
scene.fog = new THREE.FogExp2(IS_BEFORE ? 0x162b4a : 0x0b172a, IS_BEFORE ? 0.0085 : 0.0072);

const camera = new THREE.PerspectiveCamera(48, W / H, 0.1, 340);

// ---------------------------------------------------------------------------
// 1. Lighting & IBL Setup (Real Key-to-Fill Contrast vs Flat Baseline)
// ---------------------------------------------------------------------------
if (!IS_BEFORE) {
  setupStudioEnvironment(renderer, scene, 0.78);
}

const hemi = new THREE.HemisphereLight(
  IS_BEFORE ? 0xeef6ff : 0x9ec5f8,
  IS_BEFORE ? 0x334155 : 0x0f172a,
  IS_BEFORE ? 0.90 : 0.34
);
scene.add(hemi);

const keySun = new THREE.DirectionalLight(IS_BEFORE ? 0xfff6e5 : 0xfff1d6, IS_BEFORE ? 1.48 : 2.45);
keySun.position.set(13, 23, 17);
keySun.castShadow = true;
const shadowRes = IS_BEFORE ? 1024 : 2048;
keySun.shadow.mapSize.set(shadowRes, shadowRes);
keySun.shadow.camera.near = 2;
keySun.shadow.camera.far = 85;
keySun.shadow.camera.left = -16;
keySun.shadow.camera.right = 16;
keySun.shadow.camera.top = 16;
keySun.shadow.camera.bottom = -16;
keySun.shadow.bias = -0.00025;
keySun.shadow.normalBias = 0.022;
scene.add(keySun);
scene.add(keySun.target);

const fillBounce = new THREE.DirectionalLight(IS_BEFORE ? 0xbfdbfe : 0x60a5fa, IS_BEFORE ? 0.45 : 0.42);
fillBounce.position.set(-16, 10, 14);
scene.add(fillBounce);

const camLight = new THREE.PointLight(0xffffff, IS_BEFORE ? 0.36 : 0.24, 18, 1.4);
scene.add(camLight);

// Architectural platform overhead light pools (After mode)
const stationPools = [];
if (!IS_BEFORE) {
  for (const px of [-6.0, 2.0, 10.5]) {
    const pool = new THREE.PointLight(0xdbeafe, 2.2, 16, 1.45);
    pool.position.set(px, 9.2, 4.8);
    scene.add(pool);
    stationPools.push(pool);
  }
}

const skylight = IS_BEFORE ? null : createMidnightSkylight(scene);

// 4x MSAA HalfFloat Composer + Selective Half-Res Bloom + ACES OutputPass (After mode)
const post = IS_BEFORE
  ? { composer: { render: () => renderer.render(scene, camera) } }
  : createPostPipeline(renderer, scene, camera, W, H, {
      bloomStrength: 0.20,
      bloomRadius: 0.36,
      bloomThreshold: 0.90,
      msaaSamples: 4
    });

// ---------------------------------------------------------------------------
// 2. Geometry & Procedural Albedo Helpers
// ---------------------------------------------------------------------------
function makeBeveledBox(w, h, d, r = 0.055) {
  const rr = Math.min(r, w * 0.25, h * 0.25, d * 0.25);
  const hw = w / 2 - rr;
  const hh = h / 2 - rr;
  const shape = new THREE.Shape();
  shape.moveTo(-hw, -hh - rr);
  shape.lineTo(hw, -hh - rr);
  shape.quadraticCurveTo(hw + rr, -hh - rr, hw + rr, -hh);
  shape.lineTo(hw + rr, hh);
  shape.quadraticCurveTo(hw + rr, hh + rr, hw, hh + rr);
  shape.lineTo(-hw, hh + rr);
  shape.quadraticCurveTo(-hw - rr, hh + rr, -hw - rr, hh);
  shape.lineTo(-hw - rr, -hh);
  shape.quadraticCurveTo(-hw - rr, -hh - rr, -hw, -hh - rr);

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: Math.max(0.01, d - rr * 2),
    bevelEnabled: true,
    bevelThickness: rr,
    bevelSize: rr,
    bevelSegments: 2,
    curveSegments: 3
  });
  geo.center();
  return geo;
}

function makeTileTex(c1, c2, nx, ny, rx, ry) {
  const c = document.createElement("canvas");
  c.width = 256; c.height = 256;
  const ctx = c.getContext("2d");
  ctx.fillStyle = c1; ctx.fillRect(0, 0, 256, 256);
  ctx.strokeStyle = c2; ctx.lineWidth = 4;
  for (let i = 0; i <= nx; i++) {
    const x = (i / nx) * 256;
    ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, 256); ctx.stroke();
  }
  for (let j = 0; j <= ny; j++) {
    const y = (j / ny) * 256;
    ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(256, y); ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping; tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(rx, ry);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeYellowTactileTex() {
  const c = document.createElement("canvas");
  c.width = 128; c.height = 128;
  const ctx = c.getContext("2d");
  ctx.fillStyle = "#facc15"; ctx.fillRect(0, 0, 128, 128);
  for (let y = 16; y < 128; y += 32) {
    for (let x = 16; x < 128; x += 32) {
      ctx.fillStyle = "#fde047";
      ctx.beginPath(); ctx.arc(x, y, 9, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#ca8a04";
      ctx.beginPath(); ctx.arc(x + 2, y + 2, 5, 0, Math.PI * 2); ctx.fill();
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping; tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(95, 1);
  tex.colorSpace = THREE.SRGBColorSpace;
  return configureTextureAniso(tex, MAX_ANISO);
}

function makeSignTex(title, sub, accent = "#22e58a", bg = "#0f172a") {
  const c = document.createElement("canvas");
  c.width = 512; c.height = 128;
  const ctx = c.getContext("2d");
  ctx.fillStyle = bg; ctx.fillRect(0, 0, 512, 128);
  ctx.strokeStyle = accent; ctx.lineWidth = 6; ctx.strokeRect(5, 5, 502, 118);
  ctx.fillStyle = accent; ctx.font = "900 44px Montserrat, Arial, sans-serif"; ctx.textAlign = "center";
  ctx.fillText(title, 256, 60);
  ctx.fillStyle = "#f8fafc"; ctx.font = "700 28px Montserrat, Arial, sans-serif";
  ctx.fillText(sub, 256, 102);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return configureTextureAniso(tex, MAX_ANISO);
}

function makeMetroMapTex() {
  const c = document.createElement("canvas");
  c.width = 512; c.height = 256;
  const ctx = c.getContext("2d");
  ctx.fillStyle = "#f8fafc"; ctx.fillRect(0, 0, 512, 256);
  ctx.strokeStyle = "#334155"; ctx.lineWidth = 8; ctx.strokeRect(8, 8, 496, 240);
  ctx.fillStyle = "#0f172a"; ctx.font = "900 22px Arial, sans-serif"; ctx.fillText("METRO LINE 0 — MIDNIGHT LOOP", 24, 38);
  const lines = [
    ["#ef4444", [[36, 90], [180, 90], [280, 150], [470, 150]]],
    ["#0ea5e9", [[36, 180], [160, 180], [260, 110], [470, 110]]],
    ["#10b981", [[220, 48], [220, 224]]]
  ];
  for (const [col, pts] of lines) {
    ctx.strokeStyle = col; ctx.lineWidth = 10; ctx.beginPath();
    pts.forEach(([x, y], idx) => idx === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y));
    ctx.stroke();
    for (const [x, y] of pts) {
      ctx.fillStyle = "#ffffff"; ctx.beginPath(); ctx.arc(x, y, 8, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = "#0f172a"; ctx.lineWidth = 3; ctx.stroke();
    }
  }
  ctx.fillStyle = "#ef4444"; ctx.font = "bold 16px Arial"; ctx.fillText("● YOU ARE HERE: PLATFORM 0", 250, 224);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return configureTextureAniso(tex, MAX_ANISO);
}

const fxMat = (mat, opts) => (IS_BEFORE ? mat : injectRobloxShader(mat, opts));

// ---------------------------------------------------------------------------
// 3. Subway Station World (Before Baseline vs Future-Lighting After)
// ---------------------------------------------------------------------------
const floorPBR = IS_BEFORE
  ? null
  : makeTilePBRMaps("#cbd5e1", "#64748b", 4, 4, 24, 5, {
      dampSpots: true,
      baseRough: 0.18,
      groutRough: 0.92,
      bevelDepth: 4.0,
      maxAniso: MAX_ANISO
    });

const floorMat = fxMat(
  IS_BEFORE
    ? new THREE.MeshStandardMaterial({ map: makeTileTex("#cbd5e1", "#64748b", 4, 4, 24, 5), roughness: 0.55 })
    : new THREE.MeshPhysicalMaterial({
        map: floorPBR.map,
        normalMap: floorPBR.normalMap,
        normalScale: new THREE.Vector2(0.85, 0.85),
        roughnessMap: floorPBR.roughnessMap,
        roughness: 1.0,
        metalness: 0.08,
        clearcoat: 0.25,
        clearcoatRoughness: 0.24,
        envMapIntensity: 1.35
      }),
  { noiseStrength: 0.055, noiseScale: 1.4, rimStrength: 0.10, rimColor: 0xbae6fd }
);

const platformFloor = new THREE.Mesh(new THREE.BoxGeometry(120, 1.6, 21), floorMat);
platformFloor.position.set(0, -0.8, 7.6);
platformFloor.receiveShadow = true;
scene.add(platformFloor);

// Puddle near tactile line (After mode)
const puddle = IS_BEFORE ? { update() {} } : createPuddleGroup(5.6, 2.8);
if (!IS_BEFORE) {
  puddle.mesh.position.set(2.8, 0.018, 0.25);
  scene.add(puddle.mesh);
}

// Yellow tactile strip
const yellowEdge = new THREE.Mesh(
  new THREE.BoxGeometry(120, 0.08, 0.9),
  fxMat(
    new THREE.MeshStandardMaterial({
      map: makeYellowTactileTex(),
      roughness: IS_BEFORE ? 0.55 : 0.34,
      normalMap: IS_BEFORE ? null : floorPBR.normalMap,
      normalScale: new THREE.Vector2(0.25, 0.25)
    }),
    { noiseStrength: 0.04, rimStrength: 0.20, rimColor: 0xfef08a }
  )
);
yellowEdge.position.set(0, 0.04, -2.25);
yellowEdge.receiveShadow = true;
scene.add(yellowEdge);

// Track pit ballast + sleepers + brushed rails
const ballast = IS_BEFORE ? null : makeBallastMaps(20, 3, MAX_ANISO);
const trackPitMat = fxMat(
  new THREE.MeshStandardMaterial({
    color: IS_BEFORE ? 0x334155 : 0x2a3548,
    map: ballast ? ballast.map : null,
    normalMap: ballast ? ballast.normalMap : null,
    normalScale: new THREE.Vector2(0.75, 0.75),
    roughness: 0.90
  }),
  { noiseStrength: 0.09, noiseScale: 2.2, rimStrength: 0.05 }
);
const trackPit = new THREE.Mesh(new THREE.PlaneGeometry(150, 10), trackPitMat);
trackPit.rotation.x = -Math.PI / 2;
trackPit.position.set(0, -1.25, -6.2);
trackPit.receiveShadow = true;
scene.add(trackPit);

const brushedMetal = IS_BEFORE ? null : makeBrushedMetalMaps(12, 1, MAX_ANISO);
const railSteelMat = fxMat(
  new THREE.MeshStandardMaterial({
    color: 0xe2e8f0,
    metalness: IS_BEFORE ? 0.6 : 0.90,
    roughness: IS_BEFORE ? 0.42 : 0.20,
    normalMap: brushedMetal ? brushedMetal.normalMap : null,
    roughnessMap: brushedMetal ? brushedMetal.roughnessMap : null,
    envMapIntensity: 1.85,
    emissive: 0x000000
  }),
  { noiseStrength: 0.02, rimStrength: 0.34, rimColor: 0x7dd3fc }
);

const railA = new THREE.Mesh(new THREE.BoxGeometry(150, 0.20, 0.22), railSteelMat);
railA.position.set(0, -1.02, -4.4);
scene.add(railA);
const railB = new THREE.Mesh(new THREE.BoxGeometry(150, 0.20, 0.22), railSteelMat);
railB.position.set(0, -1.02, -7.8);
scene.add(railB);

const tieMat = fxMat(new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.82 }), { noiseStrength: 0.08, rimStrength: 0.08 });
for (let tx = -54; tx <= 54; tx += 1.9) {
  const tie = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.14, 4.4), tieMat);
  tie.position.set(tx, -1.16, -6.1);
  scene.add(tie);
}

const railRipples = [];
for (let i = 0; i < 4; i++) {
  const rm = new THREE.Mesh(
    new THREE.RingGeometry(0.55, 0.90, 24),
    new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0, side: THREE.DoubleSide })
  );
  rm.rotation.x = -Math.PI / 2;
  rm.position.set(0.5 + (i - 1.5) * 2.1, -0.88, -4.4);
  scene.add(rm);
  railRipples.push(rm);
}
const pebbles = [];
const pebMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.45 });
for (let i = 0; i < 8; i++) {
  const pb = new THREE.Mesh(new THREE.DodecahedronGeometry(0.08, 0), pebMat);
  pb.position.set(-0.2 + i * 0.35, 0.08, -2.0 + (i % 2) * 0.35);
  pb.visible = false;
  scene.add(pb);
  pebbles.push(pb);
}

// Walls & Architectural Detail
const wallPBR = IS_BEFORE
  ? null
  : makeTilePBRMaps("#dce5f0", "#7c8ca3", 6, 4, 24, 3, {
      dampSpots: false,
      baseRough: 0.32,
      groutRough: 0.90,
      bevelDepth: 3.8,
      maxAniso: MAX_ANISO
    });

const backWallMat = fxMat(
  IS_BEFORE
    ? new THREE.MeshStandardMaterial({ map: makeTileTex("#e2e8f0", "#94a3b8", 6, 4, 24, 3), roughness: 0.6 })
    : new THREE.MeshStandardMaterial({
        map: wallPBR.map,
        normalMap: wallPBR.normalMap,
        normalScale: new THREE.Vector2(0.75, 0.75),
        roughnessMap: wallPBR.roughnessMap,
        roughness: 1.0,
        metalness: 0.05
      }),
  { noiseStrength: 0.05, rimStrength: 0.08, groundAO: 0.42, aoHeight: 1.35 }
);

const backWall = new THREE.Mesh(new THREE.BoxGeometry(130, 12.5, 0.8), backWallMat);
backWall.position.set(0, 6.0, 17.5);
backWall.receiveShadow = true;
scene.add(backWall);

const emeraldBand = new THREE.Mesh(
  new THREE.BoxGeometry(130, 0.65, 0.88),
  new THREE.MeshPhysicalMaterial({ color: 0x0d9488, roughness: 0.24, metalness: 0.20, clearcoat: IS_BEFORE ? 0 : 0.45 })
);
emeraldBand.position.set(0, 5.1, 17.45);
scene.add(emeraldBand);

const tunnelBackMat = fxMat(
  IS_BEFORE
    ? new THREE.MeshStandardMaterial({ map: makeTileTex("#64748b", "#334155", 6, 4, 24, 3), roughness: 0.75 })
    : new THREE.MeshStandardMaterial({
        map: makeTileTex("#526178", "#273449", 6, 4, 24, 3),
        normalMap: wallPBR.normalMap,
        normalScale: new THREE.Vector2(0.75, 0.75),
        roughnessMap: wallPBR.roughnessMap,
        roughness: 1.0
      }),
  { noiseStrength: 0.08, rimStrength: 0.10, groundAO: 0.45, aoHeight: 1.4 }
);

const tunnelBack = new THREE.Mesh(new THREE.BoxGeometry(150, 9.8, 0.8), tunnelBackMat);
tunnelBack.position.set(0, 3.6, -11.6);
scene.add(tunnelBack);

// Blocky Architectural Detail: Platform Overhang Curb, Wall Pilasters, Baseboard & Tunnel Ribs (After mode)
const colMat = fxMat(
  new THREE.MeshStandardMaterial({
    color: 0x3f4c63,
    metalness: IS_BEFORE ? 0.35 : 0.65,
    roughness: IS_BEFORE ? 0.55 : 0.30,
    normalMap: brushedMetal ? brushedMetal.normalMap : null,
    envMapIntensity: 1.5
  }),
  { noiseStrength: 0.04, rimStrength: 0.28, rimColor: 0x93c5fd, groundAO: 0.40, aoHeight: 1.1 }
);

if (!IS_BEFORE) {
  // Platform coping curb overhanging track pit
  const curbEdge = new THREE.Mesh(
    makeBeveledBox(120, 0.24, 0.45, 0.04),
    new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.45, metalness: 0.2 })
  );
  curbEdge.position.set(0, -0.02, -2.85);
  scene.add(curbEdge);

  // Dark floor-wall baseboard curb + wall cornice
  const baseboard = new THREE.Mesh(
    new THREE.BoxGeometry(130, 0.42, 0.96),
    new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.42, metalness: 0.3 })
  );
  baseboard.position.set(0, 0.21, 17.42);
  scene.add(baseboard);

  // Vertical architectural wall pilasters along backWall
  for (let wx = -36; wx <= 36; wx += 12) {
    const pil = new THREE.Mesh(makeBeveledBox(0.9, 12.2, 0.6, 0.06), colMat);
    pil.position.set(wx, 6.0, 17.05);
    pil.castShadow = true; pil.receiveShadow = true;
    scene.add(pil);
  }

  // Tunnel Concrete Arch Ribs + Warm Amber Tunnel Sconces receding down tracks!
  const ribMat = fxMat(new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.62 }), { noiseStrength: 0.06, rimStrength: 0.14 });
  const amberBulb = new THREE.MeshBasicMaterial({ color: 0xfbbf24 });
  for (let rx = -58; rx <= 26; rx += 14) {
    const tCol = new THREE.Mesh(makeBeveledBox(0.95, 9.6, 0.85, 0.06), ribMat);
    tCol.position.set(rx, 3.6, -11.0);
    scene.add(tCol);

    const lampBox = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.22, 0.26), amberBulb);
    lampBox.position.set(rx + 0.3, 4.6, -10.5);
    scene.add(lampBox);

    if (rx <= -10 && rx >= -44) {
      const tGlow = createSoftGlowSprite(0xf59e0b, 3.6, 0.28);
      tGlow.position.set(rx + 0.3, 4.6, -10.1);
      scene.add(tGlow);
    }
  }
}

// Station Roof & Framed LED Coffer Housings
const ceilingDeck = new THREE.Mesh(
  new THREE.BoxGeometry(130, 0.6, 17),
  fxMat(new THREE.MeshStandardMaterial({ color: 0x2a364c, roughness: 0.58 }), { noiseStrength: 0.04, rimStrength: 0.08 })
);
ceilingDeck.position.set(0, 12.0, 9.2);
scene.add(ceilingDeck);

const beamMat = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.60, roughness: 0.34 });
for (let bx = -36; bx <= 36; bx += 12) {
  const rib = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.7, 13.0), beamMat);
  rib.position.set(bx, 11.9, -5.0);
  scene.add(rib);
}

const ledMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
for (let lx = -30; lx <= 30; lx += 10) {
  for (const lz of [1.2, 8.8]) {
    if (!IS_BEFORE) {
      const housing = new THREE.Mesh(new THREE.BoxGeometry(5.5, 0.24, 0.68), colMat);
      housing.position.set(lx, 11.66, lz);
      scene.add(housing);
    }
    const tube = new THREE.Mesh(new THREE.BoxGeometry(5.2, 0.18, 0.42), ledMat);
    tube.position.set(lx, 11.55, lz);
    scene.add(tube);
  }
}

for (const cx of [-22, -10, 11, 23]) {
  const col = new THREE.Mesh(makeBeveledBox(0.95, 11.8, 0.95, 0.06), colMat);
  col.position.set(cx, 5.8, 6.2);
  col.castShadow = true; col.receiveShadow = true;
  scene.add(col);
  if (!IS_BEFORE) {
    const plinth = new THREE.Mesh(makeBeveledBox(1.28, 0.45, 1.28, 0.05), new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.45 }));
    plinth.position.set(cx, 0.225, 6.2);
    scene.add(plinth);
    const cShadow = createContactShadow(1.25, 0.48);
    cShadow.position.set(cx, 0.015, 6.2);
    scene.add(cShadow);
  }
}

const mapFrame = new THREE.Mesh(
  new THREE.BoxGeometry(6.8, 3.4, 0.25),
  [colMat, colMat, colMat, colMat, colMat, new THREE.MeshBasicMaterial({ map: makeMetroMapTex() })]
);
mapFrame.position.set(5.2, 3.2, 16.95);
scene.add(mapFrame);

const vend = new THREE.Group();
const vendBody = new THREE.Mesh(
  makeBeveledBox(2.4, 4.4, 1.5, 0.08),
  fxMat(
    IS_BEFORE
      ? new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.45 })
      : new THREE.MeshPhysicalMaterial({ color: 0x0284c7, roughness: 0.24, metalness: 0.15, clearcoat: 0.55, clearcoatRoughness: 0.18 }),
    { noiseStrength: 0.025, rimStrength: 0.28, rimColor: 0x7dd3fc }
  )
);
vendBody.position.y = 2.2; vendBody.castShadow = true; vend.add(vendBody);
const vendWin = new THREE.Mesh(new THREE.PlaneGeometry(1.7, 2.3), new THREE.MeshBasicMaterial({ color: 0xe0f2fe }));
vendWin.position.set(0, 2.65, -0.77); vendWin.rotation.y = Math.PI; vend.add(vendWin);
for (let row = 0; row < 3; row++) {
  for (let col = 0; col < 3; col++) {
    const can = new THREE.Mesh(
      new THREE.CylinderGeometry(0.14, 0.14, 0.34, 10),
      new THREE.MeshStandardMaterial({ color: [0xef4444, 0x22c55e, 0xfacc15][(row + col) % 3], roughness: 0.22, metalness: 0.35 })
    );
    can.position.set(-0.48 + col * 0.48, 1.95 + row * 0.65, -0.68);
    vend.add(can);
  }
}
vend.position.set(-3.8, 0, 15.8);
scene.add(vend);

const chromeMat = new THREE.MeshStandardMaterial({
  color: 0xe2e8f0,
  metalness: IS_BEFORE ? 0.5 : 0.90,
  roughness: IS_BEFORE ? 0.35 : 0.16,
  envMapIntensity: 1.85
});
for (const tx of [7.5, 9.8, 12.1]) {
  const gate = new THREE.Mesh(makeBeveledBox(0.36, 2.1, 2.2, 0.05), chromeMat);
  gate.position.set(tx, 1.05, 11.5); gate.castShadow = true; scene.add(gate);
  const topLight = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.12, 0.28), new THREE.MeshBasicMaterial({ color: 0x4ade80 }));
  topLight.position.set(tx, 2.14, 10.6); scene.add(topLight);
}

const fabNorm = IS_BEFORE ? null : makeFabricNormalMap(2, 2, MAX_ANISO);
const seatMat = fxMat(
  IS_BEFORE
    ? new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.65 })
    : new THREE.MeshPhysicalMaterial({
        color: 0xdc2626,
        roughness: 0.38,
        clearcoat: 0.35,
        clearcoatRoughness: 0.24,
        normalMap: fabNorm,
        normalScale: new THREE.Vector2(0.35, 0.35)
      }),
  { noiseStrength: 0.035, rimStrength: 0.28, rimColor: 0xfecaca, creviceAO: 0.15 }
);
for (const bx of [6.4, -14.5]) {
  const b = new THREE.Group();
  const seat = new THREE.Mesh(makeBeveledBox(4.8, 0.28, 1.35, 0.05), seatMat);
  seat.position.y = 1.1; seat.castShadow = true; seat.receiveShadow = true; b.add(seat);
  const backR = new THREE.Mesh(makeBeveledBox(4.8, 1.0, 0.22, 0.05), seatMat);
  backR.position.set(0, 1.65, 0.56); backR.castShadow = true; b.add(backR);
  for (const lx of [-1.8, 1.8]) {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.24, 1.1, 1.1), chromeMat);
    leg.position.set(lx, 0.55, 0); leg.castShadow = true; b.add(leg);
  }
  if (!IS_BEFORE) {
    const bShadow = createContactShadow(2.4, 0.44);
    bShadow.scale.set(1.2, 0.65, 1);
    b.add(bShadow);
  }
  b.position.set(bx, 0, 6.2);
  scene.add(b);
}

const signBox = new THREE.Mesh(
  new THREE.BoxGeometry(5.2, 1.3, 0.30),
  [colMat, colMat, colMat, colMat, new THREE.MeshBasicMaterial({ map: makeSignTex("PLATFORM 0", "00:00 MIDNIGHT") }), colMat]
);
signBox.position.set(1.5, 6.5, 1.8);
scene.add(signBox);
if (!IS_BEFORE) {
  for (const hx of [-1.8, 1.8]) {
    const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 4.9, 8), chromeMat);
    rod.position.set(1.5 + hx, 9.6, 1.8);
    scene.add(rod);
  }
}

const timerCanvas = document.createElement("canvas");
timerCanvas.width = 512; timerCanvas.height = 256;
const timerCtx = timerCanvas.getContext("2d");
const timerTex = configureTextureAniso(new THREE.CanvasTexture(timerCanvas), MAX_ANISO);
timerTex.colorSpace = THREE.SRGBColorSpace;
let lastTimerStr = "";
function drawTimerBoard(secStr) {
  if (secStr === lastTimerStr) return;
  lastTimerStr = secStr;
  timerCtx.fillStyle = "#0f172a"; timerCtx.fillRect(0, 0, 512, 256);
  timerCtx.strokeStyle = "#ef4444"; timerCtx.lineWidth = 8; timerCtx.strokeRect(8, 8, 496, 240);
  timerCtx.fillStyle = "#f8fafc"; timerCtx.font = "900 32px Montserrat, Arial, sans-serif"; timerCtx.textAlign = "center";
  timerCtx.fillText("PLATFORM 0 · DOOR TIMER", 256, 58);
  timerCtx.fillStyle = "#ef4444"; timerCtx.font = "900 112px monospace";
  timerCtx.fillText(secStr, 256, 178);
  timerCtx.fillStyle = "#facc15"; timerCtx.font = "bold 24px Arial";
  timerCtx.fillText("⚠ DOORS LOCK IN 10 SECONDS", 256, 224);
  timerTex.needsUpdate = true;
}
drawTimerBoard("00:10");

const timerBoard = new THREE.Mesh(
  new THREE.BoxGeometry(5.4, 2.7, 0.32),
  [colMat, colMat, colMat, colMat, new THREE.MeshBasicMaterial({ map: timerTex }), colMat]
);
timerBoard.position.set(-5.8, 6.2, 1.8);
scene.add(timerBoard);
if (!IS_BEFORE) {
  for (const hx of [-2.0, 2.0]) {
    const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 4.5, 8), chromeMat);
    rod.position.set(-5.8 + hx, 9.75, 1.8);
    scene.add(rod);
  }
}

// ---------------------------------------------------------------------------
// 4. Main Arriving 3D Subway Train Car
// ---------------------------------------------------------------------------
const trainGroup = new THREE.Group();
const carSteel = fxMat(
  IS_BEFORE
    ? new THREE.MeshStandardMaterial({ color: 0xcbd5e1, metalness: 0.45, roughness: 0.42 })
    : new THREE.MeshPhysicalMaterial({
        color: 0xd1dae6,
        metalness: 0.85,
        roughness: 0.22,
        clearcoat: 0.35,
        clearcoatRoughness: 0.16,
        normalMap: brushedMetal.normalMap,
        normalScale: new THREE.Vector2(0.45, 0.45),
        roughnessMap: brushedMetal.roughnessMap,
        envMapIntensity: 1.85
      }),
  { noiseStrength: 0.025, rimStrength: 0.26, rimColor: 0xe0f2fe }
);
const carCrimson = fxMat(
  new THREE.MeshPhysicalMaterial({ color: 0xdc2626, roughness: 0.26, metalness: 0.18, clearcoat: IS_BEFORE ? 0 : 0.45 }),
  { noiseStrength: 0.02, rimStrength: 0.24 }
);
const interiorFloorMat = fxMat(new THREE.MeshStandardMaterial({ color: 0x3b485c, roughness: 0.58 }), { noiseStrength: 0.06, rimStrength: 0.06 });
const interiorWallMat = fxMat(new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.46 }), { noiseStrength: 0.03, rimStrength: 0.10, groundAO: 0.22, aoHeight: 0.9 });
const warmCabinMat = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xffe4a0, emissiveIntensity: 1.8 });

const cLen = 46, cW = 5.6, cH = 5.9;
const floorSlab = new THREE.Mesh(new THREE.BoxGeometry(cLen, 0.32, cW), interiorFloorMat);
floorSlab.position.y = -0.16; trainGroup.add(floorSlab);
const roofSlab = new THREE.Mesh(new THREE.BoxGeometry(cLen, 0.42, cW), carSteel);
roofSlab.position.y = cH; trainGroup.add(roofSlab);
const farSideWall = new THREE.Mesh(new THREE.BoxGeometry(cLen, cH, 0.26), interiorWallMat);
farSideWall.position.set(0, cH / 2, -cW / 2 + 0.13); trainGroup.add(farSideWall);

const frontFace = new THREE.Mesh(new THREE.BoxGeometry(0.34, cH - 0.04, cW - 0.04), carSteel);
frontFace.position.set(cLen / 2 - 0.18, cH / 2, 0); trainGroup.add(frontFace);
const backFace = new THREE.Mesh(new THREE.BoxGeometry(0.34, cH - 0.04, cW - 0.04), carSteel);
backFace.position.set(-cLen / 2 + 0.18, cH / 2, 0); trainGroup.add(backFace);
const driverGlass = new THREE.Mesh(
  new THREE.BoxGeometry(0.38, 2.3, 3.8),
  new THREE.MeshPhysicalMaterial({ color: 0x0f172a, metalness: 0.25, roughness: 0.05, clearcoat: 1.0, reflectivity: 1.0, envMapIntensity: 2.0 })
);
driverGlass.position.set(cLen / 2 - 0.16, 3.4, 0); trainGroup.add(driverGlass);

// Soft volumetric headlight beam shader (axial fade + Fresnel silhouette edge fade = zero hard cone rings!)
const beamMatAfter = new THREE.ShaderMaterial({
  uniforms: {
    uColor: { value: new THREE.Color(0xfef08a) },
    uOpacity: { value: 0.34 }
  },
  vertexShader: `
    varying vec2 vUv;
    varying vec3 vNormalV;
    varying vec3 vViewPos;
    void main() {
      vUv = uv;
      vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
      vViewPos = -mvPos.xyz;
      vNormalV = normalize(normalMatrix * normal);
      gl_Position = projectionMatrix * mvPos;
    }
  `,
  fragmentShader: `
    uniform vec3 uColor;
    uniform float uOpacity;
    varying vec2 vUv;
    varying vec3 vNormalV;
    varying vec3 vViewPos;
    void main() {
      // vUv.y = 1.0 at lamp apex, 0.0 at far open end
      float axial = smoothstep(0.05, 0.92, vUv.y);
      axial = pow(axial, 1.7);
      float fres = pow(abs(dot(normalize(vNormalV), normalize(vViewPos))), 1.8);
      float a = axial * fres * uOpacity;
      gl_FragColor = vec4(uColor * a, a);
    }
  `,
  transparent: true,
  depthWrite: false,
  side: THREE.FrontSide,
  blending: THREE.AdditiveBlending
});

const headlightFX = [];
const headLightMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(2.4, 2.3, 1.8) });
for (const hz of [-1.5, 1.5]) {
  const lamp = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.22, 18), headLightMat);
  lamp.rotation.z = Math.PI / 2;
  lamp.position.set(cLen / 2 + 0.05, 1.15, hz);
  trainGroup.add(lamp);

  const halo = createSoftGlowSprite(0xfef08a, IS_BEFORE ? 3.5 : 5.5, IS_BEFORE ? 0.22 : 0.44);
  halo.position.set(cLen / 2 + 0.25, 1.15, hz);
  trainGroup.add(halo);

  const cone = new THREE.Mesh(
    new THREE.ConeGeometry(2.6, 17, 32, 1, true),
    IS_BEFORE
      ? new THREE.MeshBasicMaterial({
          color: 0xfef08a,
          transparent: true,
          opacity: 0.10,
          side: THREE.DoubleSide,
          depthWrite: false,
          blending: THREE.AdditiveBlending
        })
      : beamMatAfter
  );
  cone.rotation.z = Math.PI / 2;
  cone.position.set(cLen / 2 + 8.5, 1.15, hz);
  trainGroup.add(cone);
  headlightFX.push(halo, cone);
}
const trainBeamLight = new THREE.PointLight(0xfef08a, 0, 56, 1.4);
trainBeamLight.position.set(cLen / 2 + 3.0, 1.8, 0);
trainGroup.add(trainBeamLight);

function addNearWall(x0, x1, y0, y1, mat) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(x1 - x0, y1 - y0, 0.26), mat);
  m.position.set((x0 + x1) / 2, (y0 + y1) / 2, cW / 2 - 0.13);
  trainGroup.add(m);
}
addNearWall(-23, -2.4, 0, 2.0, carSteel);
addNearWall(-23, -2.4, 4.8, cH, carSteel);
addNearWall(-23, -12.4, 2.0, 4.8, carSteel);
addNearWall(-5.6, -2.4, 2.0, 4.8, carSteel);
addNearWall(2.4, 23, 0, 2.0, carSteel);
addNearWall(2.4, 23, 4.8, cH, carSteel);
addNearWall(2.4, 6.2, 2.0, 4.8, carSteel);
addNearWall(13.0, 23, 2.0, 4.8, carSteel);
addNearWall(-23, -2.4, 0.85, 1.45, carCrimson);
addNearWall(2.4, 23, 0.85, 1.45, carCrimson);

const clearWin = new THREE.Mesh(
  new THREE.BoxGeometry(6.8, 2.8, 0.08),
  new THREE.MeshPhysicalMaterial({ color: 0xbae6fd, transparent: true, opacity: 0.22, roughness: 0.05, clearcoat: 1.0, envMapIntensity: 1.8 })
);
clearWin.position.set(9.6, 3.4, cW / 2 - 0.14);
trainGroup.add(clearWin);

const window9Mat = new THREE.MeshPhysicalMaterial({ color: 0x050a14, transparent: true, opacity: 0.56, metalness: 0.35, roughness: 0.05, clearcoat: 1.0, reflectivity: 0.95, envMapIntensity: 2.0 });
const window9Glass = new THREE.Mesh(new THREE.BoxGeometry(6.8, 2.8, 0.08), window9Mat);
window9Glass.position.set(-9.0, 3.4, cW / 2 - 0.14);
trainGroup.add(window9Glass);

const seat9Sign = new THREE.Mesh(
  new THREE.BoxGeometry(2.3, 0.60, 0.14),
  [colMat, colMat, colMat, colMat, new THREE.MeshBasicMaterial({ map: makeSignTex("SEAT 9", "RESERVED", "#38bdf8", "#0f172a") }), colMat]
);
seat9Sign.position.set(-9.0, 5.15, cW / 2 - 0.05);
trainGroup.add(seat9Sign);

const doorLeft = new THREE.Mesh(new THREE.BoxGeometry(2.4, 4.8, 0.22), carSteel);
doorLeft.position.set(-1.2, 2.4, cW / 2 - 0.24); trainGroup.add(doorLeft);
const doorRight = new THREE.Mesh(new THREE.BoxGeometry(2.4, 4.8, 0.22), carSteel);
doorRight.position.set(1.2, 2.4, cW / 2 - 0.24); trainGroup.add(doorRight);
for (const d of [doorLeft, doorRight]) {
  const dw = new THREE.Mesh(new THREE.BoxGeometry(1.3, 1.8, 0.25), new THREE.MeshPhysicalMaterial({ color: 0x0f172a, transparent: true, opacity: 0.44, clearcoat: 1.0 }));
  dw.position.y = 0.75; d.add(dw);
}

const mistTex = createSoftMistTexture();
const steamWisps = [];
for (let i = 0; i < 10; i++) {
  const sm = new THREE.SpriteMaterial({ map: mistTex, color: 0xf1f5f9, transparent: true, opacity: 0, depthWrite: false });
  const sp = new THREE.Sprite(sm);
  sp.position.set(-2.2 + i * 0.48, 0.35, cW / 2 + 0.45);
  sp.scale.set(1.5, 1.2, 1);
  trainGroup.add(sp);
  steamWisps.push(sp);
}

const innerBench = new THREE.Mesh(makeBeveledBox(38, 0.92, 1.45, 0.06), seatMat);
innerBench.position.set(0, 0.46, -1.75); trainGroup.add(innerBench);
const innerBack = new THREE.Mesh(makeBeveledBox(38, 1.35, 0.35, 0.05), seatMat);
innerBack.position.set(0, 1.5, -2.35); trainGroup.add(innerBack);

const handStraps = [];
for (let hx = -14; hx <= 14; hx += 3.5) {
  if (Math.abs(hx) % 7 === 0) {
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 5.7, 8), chromeMat);
    pole.position.set(hx, 2.85, 0.5); trainGroup.add(pole);
  }
  const strap = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.92, 8), colMat);
  strap.position.set(hx, 4.9, 0.4); trainGroup.add(strap);
  handStraps.push(strap);
}
const cabinStrip = new THREE.Mesh(new THREE.BoxGeometry(38, 0.18, 0.68), warmCabinMat);
cabinStrip.position.set(0, 5.65, 0); trainGroup.add(cabinStrip);
const cabinLight = new THREE.PointLight(0xffe8ba, 2.8, 28, 1.2);
cabinLight.position.set(-2.0, 4.8, 0); trainGroup.add(cabinLight);

const seat9Spot = new THREE.PointLight(0x38bdf8, 0, 14, 1.0);
seat9Spot.position.set(-9.0, 4.2, -0.5); trainGroup.add(seat9Spot);

trainGroup.position.set(-72, 0.08, -6.2);
scene.add(trainGroup);

// ---------------------------------------------------------------------------
// 5. Cutaway Illustrative Sets (Shot 4 Cab & Shot 5 Commuter Car — ZERO Ghosting!)
// ---------------------------------------------------------------------------
const cabSet = new THREE.Group();
cabSet.position.set(60, 0.08, -6.2);
scene.add(cabSet);
const cabFloor = new THREE.Mesh(new THREE.BoxGeometry(7.5, 0.3, 5.6), interiorFloorMat); cabFloor.position.y = -0.15; cabSet.add(cabFloor);
const cabRoof = new THREE.Mesh(new THREE.BoxGeometry(7.5, 0.35, 5.6), carSteel); cabRoof.position.y = 5.7; cabSet.add(cabRoof);
const cabBack = new THREE.Mesh(new THREE.BoxGeometry(0.3, 5.8, 5.6), carSteel); cabBack.position.set(-3.6, 2.9, 0); cabSet.add(cabBack);
const cabWallL = new THREE.Mesh(new THREE.BoxGeometry(7.5, 5.8, 0.25), interiorWallMat); cabWallL.position.set(0, 2.9, -2.68); cabSet.add(cabWallL);
const consoleDesk = new THREE.Mesh(makeBeveledBox(1.8, 1.5, 3.8, 0.06), new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.32, metalness: 0.35 }));
consoleDesk.position.set(2.2, 0.75, 0); cabSet.add(consoleDesk);
const dashScreen = new THREE.Mesh(
  new THREE.PlaneGeometry(2.2, 1.0),
  new THREE.MeshBasicMaterial({ map: makeSignTex("AUTOPILOT", "NO DRIVER", "#ef4444", "#020617") })
);
dashScreen.rotation.y = -Math.PI / 4;
dashScreen.position.set(1.3, 2.05, -0.6); cabSet.add(dashScreen);
const throttleLever = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.85, 8), carCrimson);
throttleLever.position.set(1.6, 1.65, 1.1); throttleLever.rotation.z = -0.45; cabSet.add(throttleLever);
const emptyChair = new THREE.Group();
const cSeat = new THREE.Mesh(makeBeveledBox(1.2, 0.24, 1.2, 0.05), seatMat); cSeat.position.y = 1.25; cSeat.castShadow = true; emptyChair.add(cSeat);
const cBack = new THREE.Mesh(makeBeveledBox(0.24, 1.55, 1.2, 0.05), seatMat); cBack.position.set(-0.5, 2.0, 0); cBack.castShadow = true; emptyChair.add(cBack);
const cPost = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 1.2, 10), chromeMat); cPost.position.y = 0.6; emptyChair.add(cPost);
emptyChair.position.set(-0.6, 0, 0.3); cabSet.add(emptyChair);
const cabLight = new THREE.PointLight(0x38bdf8, 2.8, 16, 1.2); cabLight.position.set(0.5, 4.4, 0); cabSet.add(cabLight);

const ghostCar = new THREE.Group();
ghostCar.position.set(100, 0.08, -6.2);
scene.add(ghostCar);
const gFloor = new THREE.Mesh(new THREE.BoxGeometry(20, 0.3, 6.2), interiorFloorMat); gFloor.position.y = -0.15; gFloor.receiveShadow = true; ghostCar.add(gFloor);
const gRoof = new THREE.Mesh(new THREE.BoxGeometry(20, 0.35, 6.2), carSteel); gRoof.position.y = 5.7; ghostCar.add(gRoof);
const gWallBack = new THREE.Mesh(new THREE.BoxGeometry(20, 5.8, 0.25), interiorWallMat); gWallBack.position.set(0, 2.9, -2.98); gWallBack.receiveShadow = true; ghostCar.add(gWallBack);
const gBench = new THREE.Mesh(makeBeveledBox(18, 0.92, 1.45, 0.06), seatMat); gBench.position.set(0, 0.46, -1.95); gBench.receiveShadow = true; ghostCar.add(gBench);
const gBenchBack = new THREE.Mesh(makeBeveledBox(18, 1.35, 0.35, 0.05), seatMat); gBenchBack.position.set(0, 1.5, -2.55); gBenchBack.receiveShadow = true; ghostCar.add(gBenchBack);
for (let hx = -7; hx <= 7; hx += 3.5) {
  const gs = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.9, 8), colMat);
  gs.position.set(hx, 4.8, 0); ghostCar.add(gs);
}
const gLight = new THREE.PointLight(0xe0f2fe, 3.2, 24, 1.2); gLight.position.set(0, 4.6, 0); ghostCar.add(gLight);
const gRimLight = new THREE.PointLight(0x38bdf8, IS_BEFORE ? 0 : 1.4, 22, 1.2); gRimLight.position.set(-4.0, 2.8, 2.2); ghostCar.add(gRimLight);

// ---------------------------------------------------------------------------
// 6. 512x512 2D Roblox Face Decals (Exact Identity Preserved)
// ---------------------------------------------------------------------------
function createFaceRig() {
  const fc = document.createElement("canvas");
  fc.width = 512; fc.height = 512;
  const ctx = fc.getContext("2d");
  const tex = configureTextureAniso(new THREE.CanvasTexture(fc), MAX_ANISO);
  tex.colorSpace = THREE.SRGBColorSpace;
  let last = "";

  function draw(state) {
    if (state === last) return;
    last = state;
    ctx.clearRect(0, 0, 512, 512);

    const drawBrows = (mood) => {
      ctx.strokeStyle = "#111827"; ctx.lineWidth = 14; ctx.lineCap = "round";
      if (mood === "fear" || mood === "scream") {
        ctx.beginPath(); ctx.moveTo(104, 132); ctx.quadraticCurveTo(156, 94, 212, 124); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(300, 124); ctx.quadraticCurveTo(356, 94, 408, 132); ctx.stroke();
      } else if (mood === "grin") {
        ctx.beginPath(); ctx.moveTo(102, 114); ctx.lineTo(212, 152); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(410, 114); ctx.lineTo(300, 152); ctx.stroke();
      } else {
        ctx.beginPath(); ctx.moveTo(106, 126); ctx.quadraticCurveTo(160, 108, 208, 128); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(304, 128); ctx.quadraticCurveTo(352, 108, 406, 126); ctx.stroke();
      }
    };

    const drawEyes = (pupilScale = 1.0, blush = false) => {
      for (const ex of [164, 348]) {
        ctx.fillStyle = "#ffffff"; ctx.strokeStyle = "#0f172a"; ctx.lineWidth = 13;
        ctx.beginPath(); ctx.arc(ex, 216, 56, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.fillStyle = "#0f172a";
        ctx.beginPath(); ctx.arc(ex, 216, 26 * pupilScale, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = "#ffffff";
        ctx.beginPath(); ctx.arc(ex - 10, 202, 9, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.arc(ex + 8, 224, 4.5, 0, Math.PI * 2); ctx.fill();
      }
      if (blush) {
        ctx.fillStyle = "rgba(244, 114, 182, 0.36)";
        ctx.beginPath(); ctx.ellipse(112, 286, 28, 14, 0, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.ellipse(400, 286, 28, 14, 0, 0, Math.PI * 2); ctx.fill();
      }
    };

    if (state === "blink_shut") {
      drawBrows("fear");
      ctx.strokeStyle = "#0f172a"; ctx.lineWidth = 15; ctx.lineCap = "round";
      for (const ex of [164, 348]) {
        ctx.beginPath(); ctx.arc(ex, 216, 44, 0.14 * Math.PI, 0.86 * Math.PI); ctx.stroke();
      }
      ctx.beginPath(); ctx.moveTo(192, 356); ctx.quadraticCurveTo(256, 336, 320, 356); ctx.stroke();
    } else if (state === "cheerful_open") {
      drawBrows("calm");
      drawEyes(1.0, true);
      ctx.fillStyle = "#991b1b"; ctx.strokeStyle = "#0f172a"; ctx.lineWidth = 12;
      ctx.beginPath(); ctx.arc(256, 336, 54, 0.06 * Math.PI, 0.94 * Math.PI); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = "#f472b6"; ctx.beginPath(); ctx.ellipse(256, 368, 28, 14, 0, 0, Math.PI * 2); ctx.fill();
    } else if (state === "mild_gasp") {
      drawBrows("fear");
      drawEyes(0.75, false);
      ctx.fillStyle = "#7f1d1d"; ctx.strokeStyle = "#0f172a"; ctx.lineWidth = 12;
      ctx.beginPath(); ctx.ellipse(256, 358, 28, 38, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    } else if (state === "sinister_grin") {
      drawBrows("grin");
      drawEyes(0.42, false);
      ctx.fillStyle = "#ffffff"; ctx.strokeStyle = "#0f172a"; ctx.lineWidth = 14;
      ctx.beginPath(); ctx.arc(256, 318, 86, 0.04 * Math.PI, 0.96 * Math.PI); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.strokeStyle = "#334155"; ctx.lineWidth = 5;
      for (const tx of [200, 228, 256, 284, 312]) {
        ctx.beginPath(); ctx.moveTo(tx, 328); ctx.lineTo(tx, 398); ctx.stroke();
      }
    } else if (state === "extreme_scream") {
      drawBrows("scream");
      drawEyes(0.45, false);
      ctx.fillStyle = "#5c1414"; ctx.strokeStyle = "#0f172a"; ctx.lineWidth = 14;
      ctx.beginPath(); ctx.ellipse(256, 368, 62, 82, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = "#fb7185"; ctx.beginPath(); ctx.ellipse(256, 408, 42, 28, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#ffffff"; ctx.fillRect(216, 294, 80, 20);
      ctx.fillStyle = "#38bdf8";
      ctx.beginPath(); ctx.arc(432, 168, 13, 0, Math.PI * 2); ctx.fill();
    } else {
      drawBrows("fear");
      drawEyes(0.95, false);
      ctx.strokeStyle = "#0f172a"; ctx.lineWidth = 13; ctx.lineCap = "round";
      ctx.beginPath(); ctx.moveTo(184, 356);
      ctx.quadraticCurveTo(212, 332, 240, 356);
      ctx.quadraticCurveTo(268, 380, 296, 356);
      ctx.quadraticCurveTo(320, 336, 338, 356);
      ctx.stroke();
    }
    tex.needsUpdate = true;
  }

  draw("anxious_squiggle");
  return { tex, draw };
}

// ---------------------------------------------------------------------------
// 7. Procedural Clothing + Polished Vinyl/ABS Roblox Rig + Contact Shadow
// ---------------------------------------------------------------------------
function makeShirtTex(baseHex = "#0CFC0C", accentHex = "#0284c7", badgeText = "PZ-09") {
  const c = document.createElement("canvas");
  c.width = 512; c.height = 512;
  const ctx = c.getContext("2d");
  ctx.fillStyle = baseHex; ctx.fillRect(0, 0, 512, 512);
  ctx.fillStyle = "rgba(0,0,0,0.08)";
  ctx.fillRect(0, 440, 512, 72);
  ctx.fillStyle = "#1e293b"; ctx.fillRect(246, 32, 20, 470);
  ctx.fillStyle = "#cbd5e1"; ctx.fillRect(251, 36, 10, 462);
  ctx.fillStyle = "#0f172a";
  ctx.beginPath(); ctx.moveTo(176, 0); ctx.lineTo(256, 76); ctx.lineTo(336, 0); ctx.closePath(); ctx.fill();
  ctx.fillStyle = "#0f172a"; ctx.fillRect(72, 118, 128, 72);
  ctx.fillStyle = accentHex; ctx.fillRect(80, 126, 112, 56);
  ctx.fillStyle = "#ffffff"; ctx.font = "900 28px Arial, sans-serif"; ctx.textAlign = "center";
  ctx.fillText(badgeText, 136, 164);
  ctx.fillStyle = "#facc15"; ctx.fillRect(310, 150, 130, 18);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return configureTextureAniso(tex, MAX_ANISO);
}

function makePantsTex(baseHex = "#1E223A") {
  const c = document.createElement("canvas");
  c.width = 256; c.height = 256;
  const ctx = c.getContext("2d");
  ctx.fillStyle = baseHex; ctx.fillRect(0, 0, 256, 256);
  ctx.fillStyle = "#0f172a"; ctx.fillRect(0, 0, 256, 28);
  ctx.fillStyle = "#cbd5e1"; ctx.fillRect(108, 4, 40, 20);
  ctx.strokeStyle = "#334155"; ctx.lineWidth = 5;
  ctx.strokeRect(24, 68, 78, 72);
  ctx.strokeRect(154, 68, 78, 72);
  ctx.beginPath(); ctx.moveTo(0, 164); ctx.lineTo(256, 164); ctx.stroke();
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return configureTextureAniso(tex, MAX_ANISO);
}

function buildRobloxHero({ shirtColor = "#0CFC0C", isLegacyGhost = false, ghostOpacity = 1.0, showAccessories = true } = {}) {
  const root = new THREE.Group();
  const faceRig = createFaceRig();

  const plasticMat = (opts, fxOpts) =>
    IS_BEFORE
      ? new THREE.MeshStandardMaterial({ ...opts, transparent: isLegacyGhost, opacity: ghostOpacity })
      : injectRobloxShader(
          new THREE.MeshPhysicalMaterial({
            ...opts,
            clearcoat: 0.48,
            clearcoatRoughness: 0.18,
            envMapIntensity: 1.35
          }),
          fxOpts
        );

  const skinMat = plasticMat(
    { color: 0xfce4b4, roughness: IS_BEFORE ? 0.55 : 0.28 },
    { noiseStrength: 0.015, rimStrength: 0.36, rimPower: 2.5, rimColor: 0xe0f2fe, creviceAO: 0.14 }
  );

  const shirtMat = plasticMat(
    {
      map: makeShirtTex(shirtColor),
      normalMap: fabNorm,
      normalScale: new THREE.Vector2(0.28, 0.28),
      roughness: IS_BEFORE ? 0.62 : 0.36
    },
    { noiseStrength: 0.025, rimStrength: 0.38, rimPower: 2.5, rimColor: 0xdbeafe, creviceAO: 0.18 }
  );

  const sleeveMat = plasticMat(
    {
      color: new THREE.Color(shirtColor),
      normalMap: fabNorm,
      normalScale: new THREE.Vector2(0.28, 0.28),
      roughness: IS_BEFORE ? 0.62 : 0.36
    },
    { noiseStrength: 0.025, rimStrength: 0.38, rimPower: 2.5, rimColor: 0xdbeafe, creviceAO: 0.16 }
  );

  const pantsMat = plasticMat(
    {
      map: makePantsTex(),
      normalMap: fabNorm,
      normalScale: new THREE.Vector2(0.32, 0.32),
      roughness: IS_BEFORE ? 0.70 : 0.44
    },
    { noiseStrength: 0.03, rimStrength: 0.34, rimPower: 2.6, rimColor: 0x93c5fd, creviceAO: 0.20 }
  );

  const shoeSoleMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.26, transparent: isLegacyGhost, opacity: ghostOpacity });
  const shoeUpperMat = new THREE.MeshPhysicalMaterial({ color: 0x0f172a, roughness: 0.32, clearcoat: IS_BEFORE ? 0 : 0.4, transparent: isLegacyGhost, opacity: ghostOpacity });
  const shoeStripeMat = new THREE.MeshBasicMaterial({ color: 0x22d3ee, transparent: isLegacyGhost, opacity: ghostOpacity });

  const torso = new THREE.Mesh(makeBeveledBox(2.0, 2.0, 1.0, 0.075), shirtMat);
  torso.position.y = 3.0; torso.castShadow = !isLegacyGhost; torso.receiveShadow = true;
  root.add(torso);

  if (!IS_BEFORE && !isLegacyGhost) {
    const cShadow = createContactShadow(1.38, 0.50);
    root.add(cShadow);
  }

  const headPivot = new THREE.Group();
  headPivot.position.set(0, 1.0, 0);
  torso.add(headPivot);

  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.30, 0.34, 0.22, 12), skinMat);
  neck.position.y = 0.08; headPivot.add(neck);

  const headCyl = new THREE.Mesh(new THREE.CylinderGeometry(0.64, 0.64, 1.12, 24), skinMat);
  headCyl.position.y = 0.64; headCyl.castShadow = !isLegacyGhost; headPivot.add(headCyl);

  const headTop = new THREE.Mesh(new THREE.SphereGeometry(0.64, 24, 10, 0, Math.PI * 2, 0, Math.PI * 0.32), skinMat);
  headTop.position.y = 1.02; headTop.scale.set(1, 0.35, 1); headPivot.add(headTop);

  const faceArc = new THREE.Mesh(
    new THREE.CylinderGeometry(0.648, 0.648, 0.96, 24, 1, true, -0.84, 1.68),
    new THREE.MeshBasicMaterial({ map: faceRig.tex, transparent: true, opacity: isLegacyGhost ? ghostOpacity : 1.0, depthWrite: false })
  );
  faceArc.position.y = 0.62;
  headPivot.add(faceArc);

  if (showAccessories) {
    const hairMat = fxMat(
      new THREE.MeshPhysicalMaterial({ color: 0x111827, roughness: 0.30, clearcoat: IS_BEFORE ? 0 : 0.45 }),
      { noiseStrength: 0.03, rimStrength: 0.34, rimColor: 0x93c5fd }
    );
    const hairCrown = new THREE.Mesh(new THREE.SphereGeometry(0.68, 18, 12), hairMat);
    hairCrown.position.set(0, 1.10, -0.05); hairCrown.scale.set(1.04, 0.56, 1.06); headPivot.add(hairCrown);
    const hairBack = new THREE.Mesh(makeBeveledBox(1.30, 0.84, 0.52, 0.08), hairMat);
    hairBack.position.set(0, 0.72, -0.42); headPivot.add(hairBack);
    for (const sx of [-0.60, 0.60]) {
      const lock = new THREE.Mesh(makeBeveledBox(0.20, 0.76, 0.44, 0.04), hairMat);
      lock.position.set(sx, 0.74, -0.05); headPivot.add(lock);
    }

    const capDome = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.70, 0.34, 20), new THREE.MeshPhysicalMaterial({ color: 0x0f172a, roughness: 0.32, clearcoat: IS_BEFORE ? 0 : 0.35 }));
    capDome.position.set(0, 1.25, -0.02); headPivot.add(capDome);
    const capVisor = new THREE.Mesh(makeBeveledBox(1.24, 0.11, 0.74, 0.04), new THREE.MeshPhysicalMaterial({ color: 0x1e293b, roughness: 0.24, clearcoat: IS_BEFORE ? 0 : 0.45 }));
    capVisor.position.set(0, 1.14, 0.52); capVisor.rotation.x = 0.12; headPivot.add(capVisor);
    const capLogo = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.16, 0.08), new THREE.MeshBasicMaterial({ color: 0x22ff22 }));
    capLogo.position.set(0, 1.26, 0.68); headPivot.add(capLogo);

    const earMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.22, metalness: 0.55 });
    const glowRingMat = new THREE.MeshBasicMaterial({ color: 0x22d3ee });
    for (const ex of [-0.70, 0.70]) {
      const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.25, 0.18, 16), earMat);
      cup.rotation.z = Math.PI / 2; cup.position.set(ex, 0.66, 0); headPivot.add(cup);
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.032, 8, 18), glowRingMat);
      ring.rotation.y = Math.PI / 2; ring.position.set(ex + (ex > 0 ? 0.095 : -0.095), 0.66, 0); headPivot.add(ring);
    }

    const pack = new THREE.Mesh(makeBeveledBox(1.48, 1.56, 0.58, 0.08), new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.42 }));
    pack.position.set(0, 0.05, -0.78); pack.castShadow = true; torso.add(pack);
    const packStripe = new THREE.Mesh(new THREE.BoxGeometry(1.22, 0.22, 0.06), new THREE.MeshBasicMaterial({ color: 0xfacc15 }));
    packStripe.position.set(0, 0.22, -1.08); torso.add(packStripe);
  }

  function makeLimb(px, py, isArm) {
    const hip = new THREE.Group();
    hip.position.set(px, py, 0);
    torso.add(hip);

    const w = isArm ? 0.88 : 0.94;
    const d = isArm ? 0.88 : 0.96;
    const hUpper = isArm ? 0.90 : 0.92;
    const hLower = isArm ? 0.76 : 0.82;
    const hEnd = isArm ? 0.30 : 0.28;

    const uMat = isArm ? sleeveMat : pantsMat;
    const lMat = isArm ? skinMat : pantsMat;

    const uMesh = new THREE.Mesh(makeBeveledBox(w, hUpper, d, 0.06), uMat);
    uMesh.position.y = isArm ? -0.22 : -0.46;
    uMesh.castShadow = !isLegacyGhost; uMesh.receiveShadow = true; hip.add(uMesh);

    const elbow = new THREE.Group();
    elbow.position.set(0, isArm ? -0.66 : -0.92, 0);
    hip.add(elbow);

    const lMesh = new THREE.Mesh(makeBeveledBox(w * 0.92, hLower, d * 0.92, 0.055), lMat);
    lMesh.position.y = -hLower / 2;
    lMesh.castShadow = !isLegacyGhost; lMesh.receiveShadow = true; elbow.add(lMesh);

    const wrist = new THREE.Group();
    wrist.position.set(0, -hLower, 0);
    elbow.add(wrist);

    if (isArm) {
      const hand = new THREE.Mesh(makeBeveledBox(w * 0.82, hEnd, d * 0.82, 0.06), skinMat);
      hand.position.y = -hEnd / 2; hand.castShadow = !isLegacyGhost; wrist.add(hand);
    } else {
      const upper = new THREE.Mesh(makeBeveledBox(w * 0.94, 0.18, 1.12, 0.04), shoeUpperMat);
      upper.position.set(0, -0.09, 0.08); upper.castShadow = !isLegacyGhost; wrist.add(upper);
      const sole = new THREE.Mesh(makeBeveledBox(w * 0.98, 0.10, 1.18, 0.03), shoeSoleMat);
      sole.position.set(0, -0.23, 0.08); wrist.add(sole);
      const stripe = new THREE.Mesh(new THREE.BoxGeometry(w * 1.0, 0.05, 0.9), shoeStripeMat);
      stripe.position.set(0, -0.15, 0.08); wrist.add(stripe);
    }

    return { upper: hip, lower: elbow, end: wrist };
  }

  return {
    root, torso, headPivot, faceRig,
    armL: makeLimb(-1.46, 0.62, true),
    armR: makeLimb(1.46, 0.62, true),
    legL: makeLimb(-0.5, -1.0, false),
    legR: makeLimb(0.5, -1.0, false),
    setPose(pose) {
      if (pose.x !== undefined) root.position.x = pose.x;
      if (pose.y !== undefined) root.position.y = pose.y;
      if (pose.z !== undefined) root.position.z = pose.z;
      if (pose.ry !== undefined) root.rotation.y = pose.ry;
      torso.rotation.x = pose.torsoRx || 0;
      torso.rotation.y = pose.torsoRy || 0;
      torso.rotation.z = pose.torsoRz || 0;
      headPivot.rotation.x = pose.headRx || 0;
      headPivot.rotation.y = pose.headRy || 0;
      headPivot.rotation.z = pose.headRz || 0;
      this.armL.upper.rotation.set(pose.armLRx || 0, 0, pose.armLRz || 0.08);
      this.armL.lower.rotation.x = pose.elbowL || 0;
      this.armR.upper.rotation.set(pose.armRRx || 0, 0, pose.armRRz || -0.08);
      this.armR.lower.rotation.x = pose.elbowR || 0;
      this.legL.upper.rotation.x = pose.legLRx || 0;
      this.legL.lower.rotation.x = pose.kneeL || 0;
      this.legR.upper.rotation.x = pose.legRRx || 0;
      this.legR.lower.rotation.x = pose.kneeR || 0;
    }
  };
}

const hero = buildRobloxHero({ shirtColor: "#0CFC0C", showAccessories: true });
hero.root.position.set(1.5, 0, 1.8);
scene.add(hero.root);

const phoneCanvas = document.createElement("canvas");
phoneCanvas.width = 256; phoneCanvas.height = 512;
const phoneCtx = phoneCanvas.getContext("2d");
const phoneTex = configureTextureAniso(new THREE.CanvasTexture(phoneCanvas), MAX_ANISO);
phoneTex.colorSpace = THREE.SRGBColorSpace;
let lastPhoneMode = "";
function drawPhoneScreen(mode) {
  if (mode === lastPhoneMode) return;
  lastPhoneMode = mode;
  if (mode === "dead") {
    phoneCtx.fillStyle = "#090d16"; phoneCtx.fillRect(0, 0, 256, 512);
    phoneCtx.strokeStyle = "#ef4444"; phoneCtx.lineWidth = 10; phoneCtx.strokeRect(56, 175, 144, 72);
    phoneCtx.fillStyle = "#ef4444"; phoneCtx.font = "900 44px Arial"; phoneCtx.textAlign = "center";
    phoneCtx.fillText("0%", 128, 226);
    phoneCtx.font = "900 32px Arial";
    phoneCtx.fillText("BATTERY DEAD", 128, 320);
  } else {
    phoneCtx.fillStyle = "#0f172a"; phoneCtx.fillRect(0, 0, 256, 512);
    phoneCtx.fillStyle = "#f8fafc"; phoneCtx.font = "900 58px monospace"; phoneCtx.textAlign = "center";
    phoneCtx.fillText(mode === "midnight" ? "00:00" : "23:59", 128, 180);
    phoneCtx.fillStyle = mode === "midnight" ? "#ef4444" : "#facc15";
    phoneCtx.font = "900 36px Arial";
    phoneCtx.fillText(mode === "midnight" ? "1% LOW!" : "3%", 128, 260);
  }
  phoneTex.needsUpdate = true;
}
drawPhoneScreen("23:59");

const phoneGroup = new THREE.Group();
const phoneBody = new THREE.Mesh(
  makeBeveledBox(0.76, 1.38, 0.12, 0.03),
  new THREE.MeshPhysicalMaterial({ color: 0x0f172a, roughness: 0.20, metalness: 0.65, clearcoat: IS_BEFORE ? 0 : 0.6 })
);
phoneGroup.add(phoneBody);
const phoneScreenMat = new THREE.MeshBasicMaterial({ map: phoneTex });
const phoneScreenFront = new THREE.Mesh(new THREE.PlaneGeometry(0.64, 1.22), phoneScreenMat);
phoneScreenFront.position.z = 0.068; phoneGroup.add(phoneScreenFront);
const phoneScreenBack = new THREE.Mesh(new THREE.PlaneGeometry(0.64, 1.22), phoneScreenMat);
phoneScreenBack.position.z = -0.068; phoneScreenBack.rotation.y = Math.PI; phoneGroup.add(phoneScreenBack);
phoneGroup.position.set(0, -0.25, 0.45);
phoneGroup.rotation.x = 0.85;
hero.armL.end.add(phoneGroup);

const doppel = buildRobloxHero({ shirtColor: "#0CFC0C", showAccessories: true });
doppel.faceRig.draw("sinister_grin");
doppel.root.position.set(-9.0, 0.25, -1.55);
doppel.root.rotation.y = 0.08;
trainGroup.add(doppel.root);

// Shot 5 Commuters: 100% Solid Opaque in AFTER mode (zero internal transparent box ghosting!)
const ghosts = [
  buildRobloxHero({ shirtColor: "#ef4444", isLegacyGhost: IS_BEFORE, ghostOpacity: 0.90, showAccessories: false }),
  buildRobloxHero({ shirtColor: "#38bdf8", isLegacyGhost: IS_BEFORE, ghostOpacity: 0.90, showAccessories: false }),
  buildRobloxHero({ shirtColor: "#facc15", isLegacyGhost: IS_BEFORE, ghostOpacity: 0.90, showAccessories: false })
];
ghosts.forEach((g, idx) => {
  g.root.position.set(-4.6 + idx * 4.6, -0.2, -1.6);
  g.setPose({ legLRx: -1.45, legRRx: -1.45, kneeL: 1.45, kneeR: 1.45, elbowL: -0.4, elbowR: -0.4 });
  g.faceRig.draw("mild_gasp");
  ghostCar.add(g.root);
});

// ---------------------------------------------------------------------------
// 8. Smooth Quintic Camera Curves + Organic Handheld Sway + Multi-Joint Animation
// ---------------------------------------------------------------------------
const clamp01 = (v) => Math.max(0, Math.min(1, v));
const lerp = (a, b, t) => a + (b - a) * t;
const easeOut = (t) => 1 - Math.pow(1 - t, 3);
const smooth5 = (t) => t * t * t * (t * (t * 6 - 15) + 10);

const SHOTS = [
  { t0: 0.000, t1: 1.340, p0: [12.8, 7.2, 13.8], p1: [6.4, 4.3, 9.0], l0: [2.0, 3.8, 4.0], l1: [1.5, 3.4, 1.8], f0: 56, f1: 48, r0: -3, r1: 0, whip: 0.14, sway: 0.015, vib: 0 },
  { t0: 1.340, t1: 2.612, p0: [1.5, 3.2, 9.0], p1: [1.6, 3.3, 8.0], l0: [1.5, 3.2, 1.8], l1: [1.5, 3.25, 1.8], f0: 50, f1: 46, r0: 4, r1: 2, whip: 0.08, sway: 0.018, vib: 0 },
  { t0: 2.612, t1: 4.260, p0: [-5.8, 5.4, 10.2], p1: [-5.8, 6.0, 8.6], l0: [-5.8, 6.2, 1.8], l1: [-5.8, 6.2, 1.8], f0: 52, f1: 46, r0: -4, r1: -2, whip: 0.12, sway: 0.012, vib: 0 },
  { t0: 4.260, t1: 5.273, p0: [63.5, 3.4, -1.8], p1: [62.5, 3.0, -2.5], l0: [60.2, 1.7, -6.2], l1: [60.4, 1.7, -6.2], f0: 54, f1: 48, r0: -6, r1: -3, whip: 0.10, sway: 0.022, vib: 0 },
  { t0: 5.273, t1: 7.100, p0: [93.5, 3.0, -1.4], p1: [105.0, 3.1, -1.2], l0: [100.0, 2.5, -7.2], l1: [100.0, 2.5, -7.2], f0: 56, f1: 52, r0: 3, r1: -3, whip: 0.12, sway: 0.018, vib: 0 },
  { t0: 7.100, t1: 8.473, p0: [-0.4, 3.7, 6.6], p1: [0.4, 3.6, 5.8], l0: [1.05, 3.25, 2.3], l1: [1.15, 3.3, 2.2], f0: 50, f1: 44, r0: 3, r1: 1.5, whip: 0.10, sway: 0.020, vib: 0 },
  { t0: 8.473, t1: 10.080, p0: [4.8, 1.9, 0.4], p1: [3.8, 1.7, -0.5], l0: [-0.4, -0.35, -3.5], l1: [-1.0, -0.55, -4.4], f0: 56, f1: 52, r0: -4, r1: 1.5, whip: 0.10, sway: 0.020, vib: 0.018 },
  { t0: 10.080, t1: 11.280, p0: [4.5, 2.8, -0.6], p1: [6.2, 3.1, 0.4], l0: [-14.0, 2.1, -6.2], l1: [-9.0, 2.2, -6.2], f0: 56, f1: 50, r0: 5, r1: 2, whip: 0.13, sway: 0.024, vib: 0.012 },
  { t0: 11.280, t1: 12.720, p0: [2.2, 3.0, 5.4], p1: [0.5, 3.1, 3.6], l0: [0.0, 2.6, -3.4], l1: [0.0, 2.7, -4.2], f0: 52, f1: 48, r0: 0, r1: 0, whip: 0.09, sway: 0.016, vib: 0 },
  { t0: 12.720, t1: 14.297, p0: [0.2, 3.0, -1.8], p1: [1.6, 2.9, -4.0], l0: [-9.0, 2.3, -6.2], l1: [-12.0, 2.3, -6.4], f0: 58, f1: 52, r0: 0, r1: 0, whip: 0.08, sway: 0.012, vib: 0 },
  { t0: 14.297, t1: 15.520, p0: [5.2, 2.2, 3.8], p1: [4.6, 3.4, 3.0], l0: [0.5, 2.2, -1.8], l1: [0.4, 2.7, -2.0], f0: 54, f1: 50, r0: -3, r1: 0, whip: 0.09, sway: 0.015, vib: 0 },
  { t0: 15.520, t1: 16.980, p0: [-9.0, 3.6, 2.8], p1: [-9.0, 3.5, 1.3], l0: [-9.0, 3.4, -3.5], l1: [-9.0, 3.4, -3.5], f0: 52, f1: 44, r0: 8, r1: 4, whip: 0.12, sway: 0.018, vib: 0 },
  { t0: 16.980, t1: 18.440, p0: [-6.4, 3.8, 2.4], p1: [-6.8, 3.7, 1.8], l0: [-7.0, 3.3, -3.5], l1: [-7.2, 3.3, -3.8], f0: 54, f1: 50, r0: -3, r1: -1.5, whip: 0.08, sway: 0.016, vib: 0 },
  { t0: 18.440, t1: 20.000, p0: [-9.0, 3.5, 1.4], p1: [-3.2, 3.6, 3.6], l0: [-9.0, 3.1, -7.75], l1: [-5.8, 3.2, -2.2], f0: 46, f1: 50, r0: 4, r1: -5, whip: 0.10, sway: 0.025, vib: 0.032 }
];

function evaluateAt(t) {
  const ct = Math.max(0, Math.min(20.0, t));

  let s = SHOTS[SHOTS.length - 1];
  for (let i = 0; i < SHOTS.length; i++) {
    if (ct >= SHOTS[i].t0 && (ct < SHOTS[i].t1 || i === SHOTS.length - 1)) {
      s = SHOTS[i];
      break;
    }
  }
  const u = clamp01((ct - s.t0) / Math.max(0.001, s.t1 - s.t0));
  const e = smooth5(u);

  let cx, cy, cz, lx, ly, lz, fov, roll;
  if (ct >= 18.440) {
    if (ct < 19.220) {
      const k = smooth5(clamp01((ct - 18.440) / 0.78));
      cx = -9.0; cy = lerp(3.55, 3.35, k); cz = lerp(1.5, 0.25, k);
      lx = -9.0; ly = 2.95; lz = -7.75;
      fov = lerp(46, 36, k); roll = lerp(4, 7, k);
    } else {
      const k = easeOut(clamp01((ct - 19.220) / 0.78));
      cx = lerp(-2.7, -2.1, k); cy = lerp(3.75, 3.82, k); cz = lerp(4.4, 5.4, k);
      lx = lerp(-5.8, -6.1, k); ly = 3.55; lz = lerp(-2.0, -2.4, k);
      fov = lerp(52, 48, k); roll = lerp(-6, -3, k);
    }
  } else {
    cx = lerp(s.p0[0], s.p1[0], e);
    cy = lerp(s.p0[1], s.p1[1], e);
    cz = lerp(s.p0[2], s.p1[2], e);
    lx = lerp(s.l0[0], s.l1[0], e);
    ly = lerp(s.l0[1], s.l1[1], e);
    lz = lerp(s.l0[2], s.l1[2], e);
    fov = lerp(s.f0, s.f1, e);
    roll = lerp(s.r0, s.r1, e);
  }

  const swayAmt = s.sway || 0.015;
  const vibAmt = s.vib || 0;
  const sx = Math.sin(ct * 2.1) * swayAmt + Math.sin(ct * 4.7) * (swayAmt * 0.45) + Math.sin(ct * 34.0) * vibAmt;
  const sy = Math.cos(ct * 1.7) * swayAmt + Math.cos(ct * 3.9) * (swayAmt * 0.45) + Math.cos(ct * 38.0) * vibAmt;

  camera.fov = fov;
  camera.updateProjectionMatrix();
  camera.position.set(cx + sx, cy + sy, cz);
  camera.lookAt(lx, ly, lz);
  camera.rotateZ((roll * Math.PI) / 180);
  camLight.position.set(cx, cy + 0.6, cz + 0.5);

  if (!IS_BEFORE) {
    updateDynamicShadows(keySun, lx, lz, 16);
    puddle.update(ct);
    skylight.update(ct);
  }

  let blurOp = 0;
  const elFromShot = ct - s.t0;
  if (elFromShot < s.whip) {
    blurOp = 0.65 * Math.pow(1 - elFromShot / s.whip, 2);
  } else if (ct >= 19.200 && ct < 19.320) {
    blurOp = 0.72 * Math.pow(1 - (ct - 19.200) / 0.12, 2);
  }
  whipEl.style.opacity = blurOp.toFixed(3);

  const coldT = clamp01((ct - 15.520) / 0.28);
  const brightCol = new THREE.Color(IS_BEFORE ? 0x162b4a : 0x0b172a);
  const dreadCol = new THREE.Color(0x040b18);
  const curBg = brightCol.clone().lerp(dreadCol, coldT);
  scene.background = curBg;
  scene.fog.color.copy(curBg);
  scene.fog.density = lerp(IS_BEFORE ? 0.0085 : 0.0072, 0.015, coldT);

  hemi.intensity = lerp(IS_BEFORE ? 0.90 : 0.34, IS_BEFORE ? 0.60 : 0.20, coldT);
  keySun.intensity = lerp(IS_BEFORE ? 1.48 : 2.45, IS_BEFORE ? 0.92 : 1.35, coldT);
  vigEl.style.opacity = lerp(0.14, 0.40, coldT).toFixed(3);

  if (ct < 3.45) drawTimerBoard("00:10");
  else if (ct < 4.26) drawTimerBoard("00:09");
  else drawTimerBoard("00:00");

  throttleLever.rotation.z = -0.45 + Math.sin(ct * 8.0) * 0.10;
  emptyChair.rotation.y = Math.sin(ct * 2.2) * 0.16;

  // Commuters in Shot 5: crisp solid Roblox silhouettes + flickering/dimming cabin light (NO transparent double boxes!)
  if (IS_BEFORE) {
    const ghostAlpha = ct >= 5.273 && ct < 7.10 ? Math.max(0.08, 1.0 - smooth5(clamp01((ct - 5.85) / 1.05)) * 0.92) : 0.90;
    ghosts.forEach((g, idx) => {
      g.root.position.y = -0.2 + (1 - ghostAlpha) * 0.95;
      g.root.traverse((obj) => {
        if (obj.isMesh && obj.material && obj.material.transparent) {
          obj.material.opacity = ghostAlpha;
        }
      });
      g.torso.rotation.y = Math.sin(ct * 2.2 + idx) * 0.12;
    });
  } else {
    const inGhostCar = ct >= 5.273 && ct < 7.10;
    const dimT = inGhostCar ? smooth5(clamp01((ct - 6.05) / 0.85)) : 0;
    gLight.intensity = lerp(3.4, 0.22, dimT);
    gRimLight.intensity = lerp(1.5, 0.45, dimT);
    ghosts.forEach((g, idx) => {
      g.root.position.y = -0.2;
      g.torso.rotation.y = Math.sin(ct * 2.0 + idx * 0.9) * 0.10;
      g.headPivot.rotation.y = Math.sin(ct * 1.4 + idx) * 0.12;
    });
  }

  if (ct < 7.45) drawPhoneScreen("23:59");
  else if (ct < 7.95) drawPhoneScreen("midnight");
  else drawPhoneScreen("dead");

  const railActive = ct >= 8.473 && ct < 10.15;
  const vib = railActive ? Math.sin(ct * 42) * 0.028 : 0;
  railA.position.y = -1.02 + vib;
  railB.position.y = -1.02 - vib;
  railSteelMat.emissive.setHex(railActive ? 0x0ea5e9 : 0x000000);
  railSteelMat.emissiveIntensity = railActive ? 0.55 + Math.sin(ct * 24) * 0.22 : 0;
  railRipples.forEach((rm, idx) => {
    if (railActive) {
      const rp = ((ct - 8.473) * 1.6 + idx * 0.25) % 1.0;
      rm.scale.setScalar(0.6 + rp * 3.0);
      rm.material.opacity = (1 - rp) * 0.72;
    } else {
      rm.material.opacity = 0;
    }
  });
  pebbles.forEach((pb, i) => {
    pb.visible = railActive;
    if (railActive) pb.position.y = 0.08 + Math.abs(Math.sin(ct * 18 + i * 1.1)) * 0.22;
  });

  let trainX = -72;
  if (ct >= 10.080 && ct < 12.100) {
    const k = clamp01((ct - 10.080) / 2.020);
    const smoothK = k < 0.5 ? k * 0.9 : 0.45 + easeOut((k - 0.5) * 2) * 0.55;
    trainX = lerp(-62, 0, smoothK);
  } else if (ct >= 12.100) {
    trainX = 0;
  }
  trainGroup.position.x = trainX;
  const beamOn = ct >= 9.95 && ct < 12.50;
  headlightFX.forEach((fx) => { fx.visible = beamOn; });
  trainBeamLight.intensity = (ct >= 10.080 && ct < 12.400) ? lerp(20, 2.4, clamp01((ct - 11.2) / 1.2)) : 0;

  let doorSlide = 0;
  if (ct >= 11.350 && ct < 12.600) {
    doorSlide = smooth5(clamp01((ct - 11.350) / 1.05)) * 2.35;
  } else if (ct >= 12.600) {
    doorSlide = 2.35;
  }
  doorLeft.position.x = -1.2 - doorSlide;
  doorRight.position.x = 1.2 + doorSlide;

  steamWisps.forEach((sp, i) => {
    if (ct >= 11.35 && ct < 12.90) {
      const k = clamp01((ct - 11.35 - i * 0.03) / 1.45);
      const ek = easeOut(k);
      sp.position.y = 0.16 + ek * (0.75 + (i % 3) * 0.22);
      sp.position.x = (-2.2 + i * 0.48) + Math.sin(ct * 3 + i) * 0.16;
      sp.scale.setScalar(0.70 + ek * 1.15);
      sp.material.opacity = (i % 2 === 0 ? 0.22 : 0.14) * Math.sin(k * Math.PI);
    } else {
      sp.material.opacity = 0;
    }
  });

  const sway = Math.sin(ct * 3.8) * (ct < 12.6 ? 0.14 : 0.04);
  handStraps.forEach((st, i) => { st.rotation.z = sway * (i % 2 === 0 ? 1 : -0.85); });

  if (ct < 15.520) {
    cabinLight.color.setHex(0xffe8ba);
    cabinLight.intensity = 2.2;
    warmCabinMat.emissive.setHex(0xffe4a0);
    window9Mat.opacity = 0.34;
    seat9Spot.intensity = 0;
  } else {
    cabinLight.color.setHex(0x1e40af);
    cabinLight.intensity = 1.6;
    warmCabinMat.emissive.setHex(0x38bdf8);
    window9Mat.opacity = ct >= 18.440 ? 0.18 : 0.62;
    seat9Spot.intensity = ct >= 18.440 ? 6.5 : 0.8;
  }

  const breath = Math.sin(ct * 3.1) * 0.032;
  const weightSway = Math.sin(ct * 1.55) * 0.025;
  const blink = (ct >= 1.75 && ct <= 1.87) || (ct >= 7.75 && ct <= 7.87) || (ct >= 13.70 && ct <= 13.82);

  if (ct < 7.100) {
    const look = Math.sin(ct * 2.6);
    hero.setPose({
      x: 1.5, y: breath, z: 1.8, ry: 0.05 + weightSway,
      torsoRy: look * 0.12, torsoRz: weightSway * 0.6,
      headRy: look * 0.38, headRx: Math.sin(ct * 1.9) * 0.05,
      armLRx: -0.06 - look * 0.05, elbowL: -0.26,
      armRRx: -0.06 + look * 0.05, elbowR: -0.26
    });
    hero.faceRig.draw(blink ? "blink_shut" : "anxious_squiggle");
    phoneGroup.visible = false;
  } else if (ct < 8.473) {
    const raise = smooth5(clamp01((ct - 7.100) / 0.35));
    hero.setPose({
      x: 1.5, y: breath, z: 1.8, ry: -0.25,
      torsoRx: 0.06 * raise, headRx: 0.22 * raise, headRy: -0.22 * raise,
      armLRx: lerp(-0.2, -1.15, raise), armLRz: 0.28 * raise, elbowL: lerp(-0.2, -0.55, raise),
      armRRx: -0.15, elbowR: -0.32
    });
    hero.faceRig.draw(blink ? "blink_shut" : (ct >= 7.75 ? "mild_gasp" : "anxious_squiggle"));
    phoneGroup.visible = true;
  } else if (ct < 10.080) {
    const tremor = Math.sin(ct * 22.0) * 0.025;
    hero.setPose({
      x: 1.2, y: breath, z: -1.35, ry: 2.95,
      headRx: 0.32, torsoRx: 0.08,
      armLRx: -0.2 + tremor, elbowL: -0.32,
      armRRx: -0.2 - tremor, elbowR: -0.32
    });
    hero.faceRig.draw("mild_gasp");
    phoneGroup.visible = false;
  } else if (ct < 12.720) {
    const flinch = smooth5(clamp01((ct - 10.080) / 0.38));
    hero.setPose({
      x: 5.2, y: breath, z: 1.8, ry: -2.35,
      torsoRx: -0.08 * flinch, headRy: 0.25 * flinch,
      armRRx: lerp(-0.3, -1.1, flinch), elbowR: lerp(-0.3, -0.95, flinch),
      armLRx: -0.4, elbowL: -0.4
    });
    hero.faceRig.draw("mild_gasp");
    phoneGroup.visible = false;
  } else if (ct < 14.297) {
    hero.setPose({
      x: 4.5, y: breath, z: 1.2, ry: -2.8,
      torsoRy: weightSway, headRx: -0.04,
      armLRx: -0.15, elbowL: -0.22, armRRx: -0.15, elbowR: -0.22
    });
    hero.faceRig.draw(blink ? "blink_shut" : "cheerful_open");
    phoneGroup.visible = false;
  } else if (ct < 15.520) {
    const wt = clamp01((ct - 14.297) / 1.15);
    const sw = Math.sin(wt * Math.PI * 2);
    const liftR = Math.max(0, Math.sin(wt * Math.PI * 2));
    const liftL = Math.max(0, -Math.sin(wt * Math.PI * 2));
    hero.setPose({
      x: lerp(1.2, 0.5, smooth5(wt)),
      y: Math.abs(sw) * 0.14,
      z: lerp(0.5, -1.75, smooth5(wt)),
      ry: 3.05,
      torsoRx: 0.08, torsoRy: sw * 0.10,
      legRRx: -liftR * 0.55 + liftL * 0.25, kneeR: liftR * 0.65,
      legLRx: -liftL * 0.55 + liftR * 0.25, kneeL: liftL * 0.65,
      armLRx: sw * 0.42, elbowL: -0.25,
      armRRx: -sw * 0.42, elbowR: -0.25
    });
    hero.faceRig.draw("cheerful_open");
    phoneGroup.visible = false;
  } else if (ct < 19.220) {
    hero.setPose({
      x: -4.6, y: breath, z: -0.7, ry: -2.35,
      headRy: -0.20 + Math.sin(ct * 2.5) * 0.05,
      armLRx: -0.25, elbowL: -0.45, armRRx: -0.25, elbowR: -0.45
    });
    hero.faceRig.draw("mild_gasp");
    phoneGroup.visible = false;
  } else {
    const sc = smooth5(clamp01((ct - 19.220) / 0.34));
    hero.setPose({
      x: -4.6, y: breath, z: lerp(-0.7, -0.3, sc), ry: lerp(-0.8, 0.45, sc),
      torsoRx: -0.14 * sc, headRx: -0.08 * sc, headRy: 0.10 * sc,
      armLRx: lerp(-0.4, -1.95, sc), armLRz: 0.35 * sc, elbowL: lerp(-0.4, -0.75, sc),
      armRRx: lerp(-0.4, -1.95, sc), armRRz: -0.35 * sc, elbowR: lerp(-0.4, -0.75, sc)
    });
    hero.faceRig.draw("extreme_scream");
    phoneGroup.visible = false;
  }

  if (ct < 18.440) {
    doppel.root.visible = false;
  } else {
    doppel.root.visible = true;
    const wv = Math.sin((ct - 18.440) * 10.5) * 0.42;
    doppel.setPose({
      x: -9.0, y: 0.25, z: -1.55, ry: 0.08,
      headRz: 0.07,
      armLRx: -2.2, armLRz: 0.30 + wv, elbowL: -0.65,
      armRRx: -0.35, elbowR: -0.4,
      legLRx: -1.45, legRRx: -1.45, kneeL: 1.45, kneeR: 1.45
    });
    doppel.faceRig.draw("sinister_grin");
  }

  post.composer.render();
}

window.__timelines = window.__timelines || {};
const state = { t: 0 };
const tl = gsap.timeline({ paused: true, onUpdate: () => evaluateAt(state.t) });
tl.to(state, { t: DUR, duration: DUR, ease: "none" }, 0);
window.__timelines["scene-3d"] = tl;

window.addEventListener("hf-seek", (e) => evaluateAt(e.detail.time));
evaluateAt(0);
