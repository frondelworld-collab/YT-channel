import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.181.2/+esm";
import { IS_BASEPLATE as isBase, FRAME_WIDTH as W, FRAME_HEIGHT as H } from "./config.js";
import {
  setupStudioEnvironment,
  injectRobloxShader,
  makeTileNormalAndRoughness,
  makeFabricNormalMap,
  createContactShadow,
  createMidnightSkylight,
  updateDynamicShadows
} from "./roblox-graphics-fx.js";

const canvas = document.getElementById("three-layer");
const whipEl = document.getElementById("whip-blur");

const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" });
renderer.setSize(W, H, false);
renderer.setPixelRatio(1);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.08;

const scene = new THREE.Scene();
scene.background = new THREE.Color(isBase ? 0x0c243c : 0x546c84);
scene.fog = new THREE.FogExp2(isBase ? 0x0c1628 : 0x9cb4b4, isBase ? 0.012 : 0.019);

const camera = new THREE.PerspectiveCamera(48, W / H, 0.1, 450);

// Studio IBL + Midnight Skylight (Baseplate) + Dynamic 1536x1536 Soft Shadows
setupStudioEnvironment(renderer, scene, isBase ? 0.36 : 0.45);
const skylight = isBase ? createMidnightSkylight(scene) : null;

scene.add(new THREE.HemisphereLight(isBase ? 0x849cc4 : 0xd0e4ea, 0x3b352a, isBase ? 0.92 : 1.25));

const keyLight = new THREE.DirectionalLight(isBase ? 0xddeaff : 0xfff3dc, isBase ? 1.65 : 2.15);
keyLight.position.set(14, 28, 22);
keyLight.castShadow = true;
keyLight.shadow.mapSize.set(1536, 1536);
keyLight.shadow.bias = -0.0005;
keyLight.shadow.normalBias = 0.025;
scene.add(keyLight);

const frontBounce = new THREE.DirectionalLight(0xfff1dd, 0.68);
frontBounce.position.set(-4, 6, 18);
scene.add(frontBounce);

// Procedural PBR-like Terrain & Path Textures
function makeCobbleOrDirtTexture(isPlaza) {
  const c = document.createElement("canvas");
  c.width = 256; c.height = 256;
  const ctx = c.getContext("2d");
  ctx.fillStyle = isPlaza ? "#8c7660" : "#9c7244";
  ctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 420; i++) {
    const x = (i * 73) % 256;
    const y = (i * 137) % 256;
    if (isPlaza) {
      ctx.fillStyle = (i % 3 === 0) ? "#9c846c" : "#6c5a4a";
      ctx.fillRect(x, y, 22, 12);
      ctx.strokeStyle = "#3e342c";
      ctx.strokeRect(x, y, 22, 12);
    } else {
      ctx.fillStyle = (i % 2 === 0) ? "#b48454" : "#7c5a34";
      ctx.fillRect(x, y, 8, 8);
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(isPlaza ? 6 : 4, isPlaza ? 24 : 18);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

const groundMaps = makeTileNormalAndRoughness(4, 4, isBase ? 12 : 8, isBase ? 12 : 8, {
  dampSpots: isBase ? 4 : 2,
  baseRough: 0.78,
  groutRough: 0.94
});
const groundMat = injectRobloxShader(new THREE.MeshStandardMaterial({
  color: isBase ? 0x6e6357 : 0x606b2d,
  map: isBase ? makeCobbleOrDirtTexture(true) : null,
  normalMap: groundMaps.normalMap,
  normalScale: new THREE.Vector2(0.35, 0.35),
  roughnessMap: groundMaps.roughnessMap,
  roughness: 0.90
}), { noiseStrength: 0.045, noiseScale: 1.6, groundAO: 0.0, rimStrength: 0.0 });
const ground = new THREE.Mesh(new THREE.PlaneGeometry(180, 180), groundMat);
ground.rotation.x = -Math.PI / 2;
ground.receiveShadow = true;
scene.add(ground);

const pathMat = injectRobloxShader(new THREE.MeshStandardMaterial({
  map: makeCobbleOrDirtTexture(isBase),
  normalMap: groundMaps.normalMap,
  normalScale: new THREE.Vector2(0.4, 0.4),
  roughnessMap: groundMaps.roughnessMap,
  roughness: 0.86
}), { noiseStrength: 0.04, noiseScale: 1.8, groundAO: 0.0, rimStrength: 0.0 });
const pathMesh = new THREE.Mesh(new THREE.BoxGeometry(7.2, 0.1, 140), pathMat);
pathMesh.position.y = 0.02;
pathMesh.receiveShadow = true;
scene.add(pathMesh);

// 2D Alpha-Cutout Crossed Grass & Wildflower Cards (Wuiby Forest/Meadow Spec)
if (!isBase) {
  const cardCanvas = document.createElement("canvas");
  cardCanvas.width = 64; cardCanvas.height = 64;
  const gctx = cardCanvas.getContext("2d");
  gctx.clearRect(0, 0, 64, 64);
  for (let b = 0; b < 7; b++) {
    gctx.fillStyle = b % 2 === 0 ? "#4f7a1c" : "#6c9226";
    const gx = 8 + b * 7;
    const gh = 26 + (b % 3) * 10;
    gctx.fillRect(gx, 64 - gh, 5, gh);
  }
  // Wildflower buds
  gctx.fillStyle = "#ffe042";
  gctx.fillRect(18, 22, 7, 7);
  gctx.fillStyle = "#e84a3c";
  gctx.fillRect(42, 26, 7, 7);

  const grassTex = new THREE.CanvasTexture(cardCanvas);
  grassTex.magFilter = THREE.NearestFilter;
  grassTex.colorSpace = THREE.SRGBColorSpace;
  const grassMat = new THREE.MeshStandardMaterial({
    map: grassTex,
    alphaTest: 0.45,
    side: THREE.DoubleSide,
    roughness: 0.85
  });

  const tuftCoords = [
    [-4.2, -1.5], [4.4, -2.0], [-5.2, -5.5], [5.0, -6.2],
    [-4.0, -9.5], [4.6, -11.0], [-5.8, -14.0], [5.3, -15.5]
  ];
  for (const [tx, tz] of tuftCoords) {
    for (const ang of [0.4, -0.4]) {
      const card = new THREE.Mesh(new THREE.PlaneGeometry(1.3, 1.3), grassMat);
      card.position.set(tx, 0.65, tz);
      card.rotation.y = ang;
      scene.add(card);
    }
  }
}

function buildHalfTimberedHouse(x, z, rotY) {
  const g = new THREE.Group();
  const plaster = new THREE.MeshStandardMaterial({ color: 0xb49c84, roughness: 0.85 });
  const timber = new THREE.MeshStandardMaterial({ color: 0x3c240c, roughness: 0.8 });
  const glowWin = new THREE.MeshStandardMaterial({
    color: 0xfce4b4,
    emissive: 0xfce4b4,
    emissiveIntensity: isBase ? 1.45 : 0.45
  });
  const body = new THREE.Mesh(new THREE.BoxGeometry(6.2, 5.2, 5.2), plaster);
  body.position.y = 2.6; body.castShadow = true; body.receiveShadow = true;
  g.add(body);
  const roof = new THREE.Mesh(new THREE.ConeGeometry(4.8, 3.0, 4), new THREE.MeshStandardMaterial({ color: 0x3c2c28, roughness: 0.9 }));
  roof.position.y = 6.7; roof.rotation.y = Math.PI / 4; roof.castShadow = true;
  g.add(roof);
  for (const bx of [-3.05, 0, 3.05]) {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.24, 5.25, 5.3), timber);
    post.position.set(bx, 2.6, 0);
    g.add(post);
  }
  const win = new THREE.Mesh(new THREE.BoxGeometry(1.4, 1.4, 0.15), glowWin);
  win.position.set(0, 3.1, 2.62);
  g.add(win);
  g.position.set(x, 0, z);
  g.rotation.y = rotY;
  return g;
}
scene.add(buildHalfTimberedHouse(-8.8, -12, 0.35));
scene.add(buildHalfTimberedHouse(9.0, -15, -0.4));

function buildTree(x, z, scale = 1) {
  const g = new THREE.Group();
  const trunk = new THREE.Mesh(
    new THREE.CylinderGeometry(0.45 * scale, 0.65 * scale, 5.2 * scale, 7),
    new THREE.MeshStandardMaterial({ color: 0x3c2414, roughness: 0.95 })
  );
  trunk.position.y = 2.6 * scale; trunk.castShadow = true;
  g.add(trunk);
  const leafMat = new THREE.MeshStandardMaterial({
    color: isBase ? 0x0c3c0c : 0x346118,
    roughness: 0.85,
    flatShading: true
  });
  if (isBase) {
    // Stacked flat-shaded cones (until_sunrise style)
    for (let i = 0; i < 3; i++) {
      const cone = new THREE.Mesh(new THREE.ConeGeometry((2.1 - i * 0.45) * scale, 2.4 * scale, 6), leafMat);
      cone.position.y = (4.4 + i * 1.4) * scale; cone.castShadow = true;
      g.add(cone);
    }
  } else {
    // Multi-cluster faceted geometric canopy blobs (followed style)
    const offsets = [[0, 5.6, 0, 2.6], [-1.3, 4.9, 0.6, 1.9], [1.4, 5.0, -0.5, 2.0], [0.2, 7.2, 0, 1.8]];
    for (const [ox, oy, oz, rad] of offsets) {
      const blob = new THREE.Mesh(new THREE.DodecahedronGeometry(rad * scale, 0), leafMat);
      blob.position.set(ox * scale, oy * scale, oz * scale);
      blob.castShadow = true;
      g.add(blob);
    }
  }
  g.position.set(x, 0, z);
  return g;
}
scene.add(buildTree(-10.2, -3.5, 1.25));
scene.add(buildTree(9.8, -4.5, 1.35));
scene.add(buildTree(-6.8, -22, 1.65));
scene.add(buildTree(7.4, -24, 1.55));

// Dynamic 2D Canvas Face-Decal Swapper (Curved Cylindrical Wrap + Eyebrows + Mode-Exact Expressions)
const faceCanvas = document.createElement("canvas");
faceCanvas.width = 256; faceCanvas.height = 256;
const fctx = faceCanvas.getContext("2d");
const faceTex = new THREE.CanvasTexture(faceCanvas);
faceTex.colorSpace = THREE.SRGBColorSpace;
let lastFace = "";

function drawFaceDecal(state) {
  if (state === lastFace) return;
  lastFace = state;
  fctx.clearRect(0, 0, 256, 256);

  const drawWuibyBrows = (mode) => {
    fctx.strokeStyle = "#111111";
    fctx.lineWidth = 8;
    fctx.lineCap = "round";
    if (mode === "fear" || mode === "scream") {
      // Raised inner / arched anxiety brows
      fctx.beginPath(); fctx.moveTo(52, 66); fctx.quadraticCurveTo(80, 48, 106, 62); fctx.stroke();
      fctx.beginPath(); fctx.moveTo(150, 62); fctx.quadraticCurveTo(176, 48, 204, 66); fctx.stroke();
    } else {
      fctx.beginPath(); fctx.moveTo(54, 62); fctx.quadraticCurveTo(82, 54, 104, 64); fctx.stroke();
      fctx.beginPath(); fctx.moveTo(152, 64); fctx.quadraticCurveTo(174, 54, 202, 62); fctx.stroke();
    }
  };

  const drawBaseplateBrows = (type) => {
    fctx.strokeStyle = "#111111";
    fctx.lineWidth = 9;
    fctx.lineCap = "round";
    if (type === "cocked") {
      fctx.beginPath(); fctx.moveTo(58, 66); fctx.quadraticCurveTo(82, 54, 104, 66); fctx.stroke();
      fctx.beginPath(); fctx.moveTo(150, 74); fctx.lineTo(198, 62); fctx.stroke();
    } else {
      fctx.beginPath(); fctx.moveTo(56, 64); fctx.lineTo(104, 78); fctx.stroke();
      fctx.beginPath(); fctx.moveTo(200, 64); fctx.lineTo(152, 78); fctx.stroke();
    }
  };

  const eyesOpen = (p = 1.0) => {
    for (const ex of [82, 174]) {
      if (!isBase) {
        fctx.fillStyle = "#ffffff"; fctx.strokeStyle = "#111111"; fctx.lineWidth = 8;
        fctx.beginPath(); fctx.arc(ex, 108, 28, 0, Math.PI * 2); fctx.fill(); fctx.stroke();
        fctx.fillStyle = "#111111"; fctx.beginPath(); fctx.arc(ex, 108, 13 * p, 0, Math.PI * 2); fctx.fill();
        fctx.fillStyle = "#ffffff"; fctx.beginPath(); fctx.arc(ex - 5, 101, 4.5, 0, Math.PI * 2); fctx.fill();
      } else {
        fctx.fillStyle = "#111111"; fctx.beginPath(); fctx.ellipse(ex, 108, 11, 18, 0, 0, Math.PI * 2); fctx.fill();
      }
    }
  };

  if (state === "blink_shut") {
    drawWuibyBrows("fear");
    fctx.strokeStyle = "#111111"; fctx.lineWidth = 9; fctx.lineCap = "round";
    for (const ex of [82, 174]) {
      fctx.beginPath(); fctx.arc(ex, 108, 22, 0.15 * Math.PI, 0.85 * Math.PI); fctx.stroke();
    }
  } else if (state === "skeptical_cocked_frown") {
    drawBaseplateBrows("cocked");
    eyesOpen(1.0);
    fctx.strokeStyle = "#111111"; fctx.lineWidth = 9; fctx.lineCap = "round";
    fctx.beginPath(); fctx.arc(128, 194, 24, 1.15 * Math.PI, 1.85 * Math.PI); fctx.stroke();
  } else if (state === "hollow_gasp") {
    drawBaseplateBrows("scream");
    eyesOpen(1.0);
    fctx.fillStyle = "#ffffff"; fctx.strokeStyle = "#111111"; fctx.lineWidth = 9;
    fctx.beginPath(); fctx.ellipse(128, 182, 22, 28, 0, 0, Math.PI * 2); fctx.fill(); fctx.stroke();
  } else if (state === "terror_scream" || state === "extreme_scream") {
    isBase ? drawBaseplateBrows("scream") : drawWuibyBrows("scream");
    eyesOpen(0.62);
    fctx.fillStyle = "#5c1414"; fctx.strokeStyle = "#111111"; fctx.lineWidth = 8;
    fctx.beginPath(); fctx.ellipse(128, 182, 30, 40, 0, 0, Math.PI * 2); fctx.fill(); fctx.stroke();
    fctx.fillStyle = "#eb7a8d";
    fctx.beginPath(); fctx.ellipse(128, 202, 21, 15, 0, 0, Math.PI * 2); fctx.fill();
  } else {
    // Wuiby default anxious_squiggle
    drawWuibyBrows("fear");
    eyesOpen(1.0);
    fctx.strokeStyle = "#111111"; fctx.lineWidth = 8; fctx.lineCap = "round";
    fctx.beginPath();
    fctx.moveTo(92, 178);
    fctx.quadraticCurveTo(106, 166, 120, 178);
    fctx.quadraticCurveTo(134, 190, 148, 178);
    fctx.quadraticCurveTo(160, 168, 168, 178);
    fctx.stroke();
  }
  faceTex.needsUpdate = true;
}

// Procedural 3D Blocky Protagonist matching ref/03 & templates/character-rig-template.json
function buildHero() {
  const root = new THREE.Group();
  const fabricNrm = makeFabricNormalMap(3, 3);
  const rimHex = isBase ? 0x9ecbff : 0xd6f4ff;
  const skinMat = injectRobloxShader(new THREE.MeshStandardMaterial({
    color: 0xfce4b4,
    emissive: 0x3b2c1a,
    emissiveIntensity: 0.22,
    roughness: isBase ? 0.46 : 0.38
  }), { noiseStrength: 0.015, rimColor: rimHex, rimStrength: 0.14, rimPower: 3.0, groundAO: 0.08 });
  const pantsMat = injectRobloxShader(new THREE.MeshStandardMaterial({
    color: isBase ? 0x0c0c0c : 0x1e223a,
    normalMap: fabricNrm,
    normalScale: new THREE.Vector2(0.16, 0.16),
    roughness: 0.62
  }), { noiseStrength: 0.03, rimColor: rimHex, rimStrength: 0.18, rimPower: 3.2, groundAO: 0.18 });

  let shirtMat;
  if (isBase) {
    // 9-10 horizontal yellow/black stripe pairs matching until_sunrise/sec_141.jpg
    const sc = document.createElement("canvas");
    sc.width = 64; sc.height = 144;
    const sctx = sc.getContext("2d");
    for (let y = 0; y < 144; y += 8) {
      sctx.fillStyle = ((y / 8) % 2 === 0) ? "#ffe020" : "#0c0c0c";
      sctx.fillRect(0, y, 64, 8);
    }
    const tex = new THREE.CanvasTexture(sc);
    tex.magFilter = THREE.NearestFilter;
    tex.colorSpace = THREE.SRGBColorSpace;
    shirtMat = injectRobloxShader(new THREE.MeshStandardMaterial({
      map: tex,
      normalMap: fabricNrm,
      normalScale: new THREE.Vector2(0.15, 0.15),
      roughness: 0.52
    }), { noiseStrength: 0.025, rimColor: rimHex, rimStrength: 0.18, rimPower: 3.0, groundAO: 0.10 });
  } else {
    shirtMat = injectRobloxShader(new THREE.MeshStandardMaterial({
      color: 0x0cfc0c,
      normalMap: fabricNrm,
      normalScale: new THREE.Vector2(0.18, 0.18),
      roughness: 0.44
    }), { noiseStrength: 0.025, rimColor: rimHex, rimStrength: 0.22, rimPower: 2.8, groundAO: 0.10 });
  }

  // Contact shadow disc under feet for crisp grounding
  const heroShadow = createContactShadow(1.35, 0.42);
  heroShadow.position.y = 0.075;
  root.add(heroShadow);

  // Torso (Root at y=3.0 so feet sit flush at y=0.0)
  const torso = new THREE.Mesh(new THREE.BoxGeometry(2.0, 2.0, 1.0), shirtMat);
  torso.position.y = 3.0;
  torso.castShadow = true;
  root.add(torso);

  // Wuiby Cross-Body Satchel Strap + 2 Rolled Parchment Scrolls + Ear Pencil
  if (!isBase) {
    const strapMat = new THREE.MeshStandardMaterial({ color: 0x2b1d12, roughness: 0.75 });
    const strap = new THREE.Mesh(new THREE.BoxGeometry(2.45, 0.16, 1.08), strapMat);
    strap.rotation.z = 0.78;
    torso.add(strap);
    const pouch = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.55, 0.35), new THREE.MeshStandardMaterial({ color: 0x6b4728, roughness: 0.8 }));
    pouch.position.set(0.62, -0.7, 0.62);
    torso.add(pouch);
    for (const sx of [-0.14, 0.14]) {
      const scroll = new THREE.Mesh(
        new THREE.CylinderGeometry(0.11, 0.11, 0.65, 8),
        new THREE.MeshStandardMaterial({ color: 0xe4ccb4, roughness: 0.8 })
      );
      scroll.position.set(0.62 + sx, -0.35, 0.64);
      scroll.rotation.z = sx * 0.6;
      pouch.parent.add(scroll);
    }
  }

  // Neck + Soft Beveled Cylinder Head + Curved Front Face Decal
  const headPivot = new THREE.Group();
  headPivot.position.set(0, 1.0, 0);
  torso.add(headPivot);

  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.36, 0.2, 12), skinMat);
  neck.position.y = 0.05;
  headPivot.add(neck);

  const headCyl = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.62, 1.15, 24), skinMat);
  headCyl.position.y = 0.62;
  headCyl.castShadow = true;
  headPivot.add(headCyl);

  // Crown & chin micro-bevel caps matching classic Roblox rounded head
  const capTop = new THREE.Mesh(new THREE.CylinderGeometry(0.50, 0.62, 0.10, 24), skinMat);
  capTop.position.y = 1.24;
  headPivot.add(capTop);

  // Curved cylindrical arc for 2D face decal so it follows head contour seamlessly
  const faceArc = new THREE.Mesh(
    new THREE.CylinderGeometry(0.628, 0.628, 0.94, 24, 1, true, -0.82, 1.64),
    new THREE.MeshBasicMaterial({ map: faceTex, transparent: true })
  );
  faceArc.position.y = 0.62;
  headPivot.add(faceArc);

  // Layered 3D Hair Bangs + Cerberus 3-Wolf Hat (Wuiby) / Spiky Blond Hair (Baseplate)
  const hairMat = new THREE.MeshStandardMaterial({ color: isBase ? 0xf4e064 : 0x16161a, roughness: 0.42 });
  const crownCap = new THREE.Mesh(new THREE.BoxGeometry(1.32, 0.42, 1.32), hairMat);
  crownCap.position.set(0, 1.12, -0.02);
  headPivot.add(crownCap);

  // Forehead jagged hair bangs
  for (let i = -2; i <= 2; i++) {
    const bang = new THREE.Mesh(new THREE.ConeGeometry(0.17, 0.42, 4), hairMat);
    bang.position.set(i * 0.24, 0.90, 0.60);
    bang.rotation.x = Math.PI - 0.18;
    bang.rotation.z = i * -0.08;
    headPivot.add(bang);
  }

  if (!isBase) {
    // 3 Sculpted Cerberus Wolf Heads w/ Snouts, Ears & Glowing Cyan Eyes
    const wolfMat = new THREE.MeshStandardMaterial({ color: 0x202226, roughness: 0.45, flatShading: true });
    const cyanEye = new THREE.MeshBasicMaterial({ color: 0x4df3ff });
    for (const [wx, wy, wz, ry] of [[0, 1.46, 0.12, 0], [-0.62, 1.24, -0.04, 0.45], [0.62, 1.24, -0.04, -0.45]]) {
      const wg = new THREE.Group();
      wg.position.set(wx, wy, wz);
      wg.rotation.y = ry;
      const skull = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.40, 0.48), wolfMat);
      wg.add(skull);
      const snout = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.22, 0.34), wolfMat);
      snout.position.set(0, -0.06, 0.34);
      wg.add(snout);
      for (const side of [-0.14, 0.14]) {
        const ear = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.32, 4), wolfMat);
        ear.position.set(side, 0.32, -0.04);
        wg.add(ear);
        const eye = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.08, 0.05), cyanEye);
        eye.position.set(side * 0.9, 0.06, 0.25);
        wg.add(eye);
      }
      headPivot.add(wg);
    }
    // Pencil tucked above right ear
    const pencil = new THREE.Mesh(
      new THREE.CylinderGeometry(0.04, 0.04, 0.65, 6),
      new THREE.MeshStandardMaterial({ color: 0xe6b835, roughness: 0.6 })
    );
    pencil.position.set(-0.68, 0.72, 0.1);
    pencil.rotation.x = Math.PI / 2 - 0.28;
    headPivot.add(pencil);
  }

  // Exact Multi-Material R6 Arm (Striped sides, #FCE4B4 flesh -Y hand end cap) vs True 14-Part Hybrid Limb
  function makeLimb(px, py, isArm) {
    const hip = new THREE.Group();
    hip.position.set(px, py, 0);
    torso.add(hip);

    if (isBase) {
      let mat = pantsMat;
      if (isArm) {
        // BoxGeometry face order: +X, -X, +Y, -Y (hand cap!), +Z, -Z
        mat = [shirtMat, shirtMat, shirtMat, skinMat, shirtMat, shirtMat];
      }
      const blk = new THREE.Mesh(new THREE.BoxGeometry(isArm ? 1.0 : 0.96, 2.0, isArm ? 1.0 : 0.96), mat);
      blk.position.y = isArm ? -0.5 : -1.0;
      blk.castShadow = true;
      hip.add(blk);
      return { upper: hip, lower: null, end: null };
    }

    // 14-part Wuiby 3-segment R15 limb matching templates/character-rig-template.json
    const w = isArm ? 0.98 : 0.96;
    const hUpper = 0.88;
    const hLower = isArm ? 0.78 : 0.82;
    const hEnd = isArm ? 0.32 : 0.28;
    const mat = isArm ? skinMat : pantsMat;

    const upperMesh = new THREE.Mesh(new THREE.BoxGeometry(w, hUpper, w), mat);
    upperMesh.position.y = isArm ? -0.12 : -0.44;
    upperMesh.castShadow = true;
    hip.add(upperMesh);

    const elbow = new THREE.Group();
    elbow.position.set(0, isArm ? -0.56 : -0.88, 0);
    hip.add(elbow);

    const lowerMesh = new THREE.Mesh(new THREE.BoxGeometry(w * 0.98, hLower, w * 0.98), mat);
    lowerMesh.position.y = -hLower / 2;
    lowerMesh.castShadow = true;
    elbow.add(lowerMesh);

    const wrist = new THREE.Group();
    wrist.position.set(0, -hLower, 0);
    elbow.add(wrist);

    const endMesh = new THREE.Mesh(new THREE.BoxGeometry(w * 0.96, hEnd, isArm ? w * 0.96 : 1.04), mat);
    endMesh.position.y = -hEnd / 2;
    endMesh.castShadow = true;
    wrist.add(endMesh);

    return { upper: hip, lower: elbow, end: wrist };
  }

  const armY = isBase ? 0.5 : 0.56;
  return {
    root,
    torso,
    headPivot,
    armL: makeLimb(-1.5, armY, true),
    armR: makeLimb(1.5, armY, true),
    legL: makeLimb(-0.5, -1.0, false),
    legR: makeLimb(0.5, -1.0, false)
  };
}
const hero = buildHero();
scene.add(hero.root);

// Mode-Specific Threat Mesh: Quadruped Low-Poly Giant Wolf (Baseplate) vs Rock Colossus (Wuiby)
const entity = new THREE.Group();
let wolfJaw = null;

if (isBase) {
  const furDark = injectRobloxShader(new THREE.MeshStandardMaterial({
    color: 0x1e2028,
    roughness: 0.72,
    flatShading: true
  }), { noiseStrength: 0.05, noiseScale: 2.0, rimColor: 0xff6b42, rimStrength: 0.34, rimPower: 2.6, groundAO: 0.12 });
  const fangMat = new THREE.MeshStandardMaterial({ color: 0xe6e0d4, roughness: 0.38 });
  const wolfEyeMat = new THREE.MeshBasicMaterial({ color: 0xffe020 });
  const rimMat = new THREE.MeshBasicMaterial({ color: 0xd94826 });

  const body = new THREE.Mesh(new THREE.DodecahedronGeometry(9.5, 0), furDark);
  body.scale.set(0.95, 1.0, 1.65);
  body.position.set(0, 11.5, -8);
  body.castShadow = true;
  entity.add(body);

  const head = new THREE.Group();
  head.position.set(0, 16.5, 2.5);
  entity.add(head);

  const skull = new THREE.Mesh(new THREE.DodecahedronGeometry(5.6, 0), furDark);
  skull.scale.set(1.0, 0.85, 1.35);
  head.add(skull);

  for (const ex of [-2.3, 2.3]) {
    const rim = new THREE.Mesh(new THREE.BoxGeometry(1.6, 1.3, 0.4), rimMat);
    rim.position.set(ex, 1.1, 4.8);
    head.add(rim);
    const eye = new THREE.Mesh(new THREE.BoxGeometry(1.2, 1.0, 0.5), wolfEyeMat);
    eye.position.set(ex, 1.1, 4.9);
    head.add(eye);
    const slit = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.92, 0.56), furDark);
    slit.position.set(ex, 1.1, 4.95);
    head.add(slit);
    const ear = new THREE.Mesh(new THREE.ConeGeometry(1.4, 3.8, 4), furDark);
    ear.position.set(ex * 1.1, 4.8, -1.2);
    head.add(ear);
  }

  wolfJaw = new THREE.Group();
  wolfJaw.position.set(0, -1.6, 1.5);
  const jawMesh = new THREE.Mesh(new THREE.BoxGeometry(5.4, 1.4, 5.8), furDark);
  jawMesh.position.set(0, -0.4, 2.4);
  wolfJaw.add(jawMesh);
  for (let i = -2; i <= 2; i++) {
    const fTop = new THREE.Mesh(new THREE.ConeGeometry(0.45, 1.8, 4), fangMat);
    fTop.position.set(i * 1.1, -1.8, 4.2); fTop.rotation.x = Math.PI;
    head.add(fTop);
    const fBot = new THREE.Mesh(new THREE.ConeGeometry(0.42, 1.5, 4), fangMat);
    fBot.position.set(i * 1.1, 0.8, 4.4);
    wolfJaw.add(fBot);
  }
  head.add(wolfJaw);

  for (const [lx, lz] of [[-4.8, 0], [4.8, 0], [-5.2, -16], [5.2, -16]]) {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(3.2, 11.5, 3.6), furDark);
    leg.position.set(lx, 5.75, lz); leg.castShadow = true;
    entity.add(leg);
  }
  entity.position.set(0, 0, -19);
} else {
  const stoneMat = injectRobloxShader(new THREE.MeshStandardMaterial({
    color: 0x3b444b,
    roughness: 0.92,
    flatShading: true
  }), { noiseStrength: 0.06, noiseScale: 1.5, rimColor: 0x8be9ff, rimStrength: 0.30, rimPower: 2.8, groundAO: 0.15 });
  const torsoCol = new THREE.Mesh(new THREE.DodecahedronGeometry(15, 1), stoneMat);
  torsoCol.scale.set(1.05, 1.6, 0.85);
  torsoCol.position.y = 22;
  torsoCol.castShadow = true;
  entity.add(torsoCol);
  const headCol = new THREE.Mesh(new THREE.DodecahedronGeometry(6.5, 1), stoneMat);
  headCol.position.y = 43;
  entity.add(headCol);
  const eyeMat = new THREE.MeshBasicMaterial({ color: 0xccf4ff });
  for (const ex of [-2.1, 2.1]) {
    const e = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.85, 0.5), eyeMat);
    e.position.set(ex, 43.4, 5.8);
    entity.add(e);
  }
  entity.position.set(0, 0, -48);
}
scene.add(entity);

function renderAt(time) {
  const walkBlend = isBase ? 0 : Math.min(1, Math.max(0, (4.2 - time) / 0.38));
  const walkEase = walkBlend * walkBlend * (3 - 2 * walkBlend);
  const phase = time * Math.PI * 3.8;
  const swing = Math.sin(phase) * 0.52 * walkEase;

  const walkedDist = Math.min(time, 4.2) * 1.4;
  hero.root.position.z = isBase ? 0 : 6.0 - walkedDist;
  hero.torso.position.y = 3.0 + Math.sin(time * 4.8) * 0.035;
  hero.armL.upper.rotation.x = swing;
  hero.armR.upper.rotation.x = -swing;
  hero.legL.upper.rotation.x = -swing;
  hero.legR.upper.rotation.x = swing;

  if (!isBase && hero.legL.lower && hero.legL.end) {
    hero.armL.lower.rotation.x = -0.25 * walkEase - 0.10;
    hero.armR.lower.rotation.x = -0.25 * walkEase - 0.10;
    hero.legL.lower.rotation.x = Math.max(0, Math.sin(phase) * 0.36) * walkEase;
    hero.legR.lower.rotation.x = Math.max(0, -Math.sin(phase) * 0.36) * walkEase;
    hero.legL.end.rotation.x = -hero.legL.lower.rotation.x * 0.45;
    hero.legR.end.rotation.x = -hero.legR.lower.rotation.x * 0.45;
  }

  // Expression decals + 6-8 frame Wuiby active blink
    const p = Math.sin(time * 2.5);
    if (isBase) {
      // Subtle R6 arm separation & natural expressive stance exposing flesh -Y hand cap
      hero.armL.upper.rotation.z = -0.10;
      hero.armR.upper.rotation.z = 0.10;
      hero.armL.upper.rotation.x = -0.15 + p * 0.08;
      hero.armR.upper.rotation.x = -0.32 - p * 0.12;
      if (time >= 6.4) drawFaceDecal("terror_scream");
      else if (time >= 3.2) drawFaceDecal("hollow_gasp");
      else drawFaceDecal("skeptical_cocked_frown");
      if (wolfJaw) wolfJaw.rotation.x = 0.35 + Math.sin(time * 4.8) * 0.25;
    } else {
    if (time >= 1.60 && time < 1.72) drawFaceDecal("blink_shut");
    else if (time >= 5.60) drawFaceDecal("extreme_scream");
    else drawFaceDecal("anxious_squiggle");
    entity.position.y = Math.sin(time * 1.6) * 0.25;
  }

  // Camera choreography
  let blur = 0;
  if (isBase) {
    // Baseplate: rapid beat cuts + 67-133ms opening zoom blur + low angles keeping hero fully in frame
    if (time < 0.08) blur = (1 - time / 0.08) * 0.8;
    if (time < 2.2) {
      camera.position.set(1.4, 2.9, 12.8 - time * 0.6);
      camera.lookAt(0, 4.6, -6);
      camera.rotation.z = 0.04;
    } else if (time < 4.5) {
      // Wolf Maw ECU beat cut
      camera.position.set(1.0, 16.0, -1.6);
      camera.lookAt(0, 15.6, -15);
      camera.rotation.z = -0.04;
    } else {
      // Dramatic low-angle keeping hero centered-left and giant wolf towering behind
      camera.position.set(1.2, 2.5, 9.2 - (time - 4.5) * 0.35);
      camera.lookAt(-0.1, 5.4, -15);
      camera.rotation.z = 0.05;
    }
  } else {
    // Wuiby: centered path framing (0-2.85s) -> whip-pan blur (2.85-3.30s) -> wide full-upper-body low-angle framing
    if (time < 0.12) {
      blur = (1 - time / 0.12) * 0.75;
      camera.position.set(0, 2.8, 16.5 - time * 16);
      camera.lookAt(0, 3.8, -6);
      camera.rotation.z = 0.04;
    } else if (time >= 2.85 && time <= 3.30) {
      const p = (time - 2.85) / 0.45;
      blur = Math.sin(p * Math.PI) * 0.92;
      camera.position.set(Math.sin(p * Math.PI) * 10, 2.5 + p * 1.4, 14.2 - p * 4.5);
      camera.lookAt(0, 4.2 + p * 12, -18);
      camera.rotation.z = -0.17 * Math.sin(p * Math.PI);
    } else if (time > 3.30) {
      // Frame full hero comfortably on bottom-right while panning up toward giant head in sky
      const p = Math.min(1, (time - 3.30) / 4.3);
      camera.position.set(-1.9, 2.3, 8.6 - p * 0.8);
      camera.lookAt(0.2, 5.2 + p * 5.0, -18);
      camera.rotation.z = 0.08 * (1 - p * 0.4);
    } else {
      camera.position.set(0, 2.8, 14.5 - time * 1.35);
      camera.lookAt(0, 3.8, -8);
      camera.rotation.z = 0;
    }
  }

  updateDynamicShadows(keyLight, hero.root.position.x, hero.root.position.z - 4, 22);
  if (skylight) skylight.update(time);
  whipEl.style.opacity = blur.toFixed(3);
  renderer.render(scene, camera);
}

window.__timelines = window.__timelines || {};
const dur = isBase ? 8 : 7.6;
const state = { t: 0 };
const tl = gsap.timeline({ paused: true, onUpdate: () => renderAt(state.t) });
tl.to(state, { t: dur, duration: dur, ease: "none" }, 0);
window.__timelines["scene-3d"] = tl;
window.addEventListener("hf-seek", (e) => renderAt(e.detail.time));
renderAt(window.__hfThreeTime || 0);
