import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.181.2/+esm";
import { GFX_MODE, USE_GTAO_PASS } from "./gfx-mode.js";
import {
  configureTextureAniso,
  setupOutdoorEnvironment,
  updateShaderGlobals,
  injectRobloxShader,
  makeCobblePBRMaps,
  makeWoodPlankMaps,
  makeStoneBrickMaps,
  makeBrushedMetalMaps,
  makeFabricNormalMap,
  createRiverSystem,
  createContactShadow,
  createSoftGlowSprite,
  createDaylightValleySky,
  updateDynamicShadows,
  createPostPipeline
} from "./roblox-graphics-fx.js";

const ROOT_EL = document.getElementById("root");
const W = parseInt(ROOT_EL?.dataset?.width || "720", 10);
const H = parseInt(ROOT_EL?.dataset?.height || "1280", 10);
const DUR = parseFloat(ROOT_EL?.dataset?.duration || "59.2");
const PARAMS = new URLSearchParams(window.location.search);
const IS_BEFORE = PARAMS.get("gfx") === "before" || GFX_MODE === "before";
const USE_GTAO = PARAMS.get("gtao") === "1" || USE_GTAO_PASS;

const canvas = document.getElementById("three-layer");
const whipEl = document.getElementById("whip-blur");
const vigEl = document.getElementById("cinema-vignette");

const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: "high-performance" });
renderer.setSize(W, H, false);
renderer.setPixelRatio(1);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap;
renderer.toneMapping = IS_BEFORE ? THREE.NoToneMapping : THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = IS_BEFORE ? 1.0 : 1.08;

const MAX_ANISO = IS_BEFORE ? 1 : Math.min(2, renderer.capabilities.getMaxAnisotropy() || 2);

const scene = new THREE.Scene();
scene.background = new THREE.Color(IS_BEFORE ? 0x87ceeb : 0x7cc4fa);
scene.fog = new THREE.FogExp2(IS_BEFORE ? 0x93c5fd : 0xc7e2f7, IS_BEFORE ? 0.0045 : 0.0052);

const camera = new THREE.PerspectiveCamera(45, W / H, 0.2, 360);

// ---------------------------------------------------------------------------
// 1. Outdoor Noon Sunlight + IBL + Fill Bounce
// ---------------------------------------------------------------------------
if (!IS_BEFORE) {
  setupOutdoorEnvironment(renderer, scene, { intensity: 0.84 });
}

const hemi = new THREE.HemisphereLight(
  IS_BEFORE ? 0xdbeafe : 0xa5d8ff,
  IS_BEFORE ? 0x4b5563 : 0x3b4d2b,
  IS_BEFORE ? 0.85 : 0.56
);
scene.add(hemi);

const keySun = new THREE.DirectionalLight(IS_BEFORE ? 0xffffff : 0xfff5db, IS_BEFORE ? 1.35 : 2.35);
keySun.position.set(26, 38, -19.5);
keySun.castShadow = true;
const shadowRes = IS_BEFORE ? 768 : 1024;
keySun.shadow.mapSize.set(shadowRes, shadowRes);
keySun.shadow.camera.near = 4;
keySun.shadow.camera.far = 110;
keySun.shadow.camera.left = -20;
keySun.shadow.camera.right = 20;
keySun.shadow.camera.top = 20;
keySun.shadow.camera.bottom = -20;
keySun.shadow.bias = -0.0003;
keySun.shadow.normalBias = 0.025;
scene.add(keySun);
scene.add(keySun.target);

const fillLight = new THREE.DirectionalLight(0x93c5fd, IS_BEFORE ? 0.25 : 0.42);
fillLight.position.set(-22, 16, 20);
scene.add(fillLight);

// Pendulum "Second Sun" point light (ramps up during spire reveal)
const pendulumLight = new THREE.PointLight(0xfbbf24, 0, 52, 1.2);
pendulumLight.position.set(0, 27, -5);
scene.add(pendulumLight);

const valleySky = IS_BEFORE ? null : createDaylightValleySky(scene);

const post = IS_BEFORE
  ? { composer: { render: () => renderer.render(scene, camera) } }
  : createPostPipeline(renderer, scene, camera, W, H, {
      useComposer: PARAMS.get("composer") === "1"
    });

// ---------------------------------------------------------------------------
// 2. Geometry & Material Helpers (Strictly Blocky Roblox Aesthetic)
// ---------------------------------------------------------------------------
function makeBeveledBox(w, h, d, r = 0.055) {
  const hw = Math.max(0.01, w / 2 - r);
  const hh = Math.max(0.01, h / 2 - r);
  const shape = new THREE.Shape();
  shape.moveTo(-hw, -hh - r);
  shape.lineTo(hw, -hh - r);
  shape.quadraticCurveTo(hw + r, -hh - r, hw + r, -hh);
  shape.lineTo(hw + r, hh);
  shape.quadraticCurveTo(hw + r, hh + r, hw, hh + r);
  shape.lineTo(-hw, hh + r);
  shape.quadraticCurveTo(-hw - r, hh + r, -hw - r, hh);
  shape.lineTo(-hw - r, -hh);
  shape.quadraticCurveTo(-hw - r, -hh - r, -hw, -hh - r);
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: Math.max(0.02, d - r * 2),
    bevelEnabled: true,
    bevelThickness: r,
    bevelSize: r,
    bevelSegments: 1,
    curveSegments: 2
  });
  geo.center();
  return geo;
}

function makeMat(opts, fxOpts = {}) {
  if (IS_BEFORE) {
    // Authentic flat pre-enhancement baseline (no procedural terrain/stone/wood maps, no shaders, no clearcoat)
    const isCharWear = Boolean(opts.map && fxOpts.sssStrength === 0.0);
    const fallbackCol = opts.color ?? (opts.vertexColors ? 0xffffff : 0x7a7f86);
    const m = new THREE.MeshStandardMaterial({
      color: fallbackCol,
      map: isCharWear ? opts.map : null,
      vertexColors: Boolean(opts.vertexColors),
      roughness: 0.88,
      metalness: opts.metalness ?? 0.0,
      emissive: opts.emissive ?? 0x000000,
      emissiveIntensity: (opts.emissiveIntensity ?? 0.0) * 0.4,
      side: opts.side ?? THREE.FrontSide
    });
    return m;
  }
  const MatClass = opts.clearcoat ? THREE.MeshPhysicalMaterial : THREE.MeshStandardMaterial;
  const mat = new MatClass(opts);
  return injectRobloxShader(mat, fxOpts);
}

// PBR Texture Sets
const cobbleMaps = makeCobblePBRMaps({ rx: 8, ry: 8, maxAniso: MAX_ANISO });
const roadMaps = makeCobblePBRMaps({ stoneBase: "#6d727c", mortarColor: "#3e424a", rx: 14, ry: 3, maxAniso: MAX_ANISO });
const woodMaps = makeWoodPlankMaps({ rx: 2, ry: 2, maxAniso: MAX_ANISO });
const darkWoodMaps = makeWoodPlankMaps({ baseColor: "#5c3d28", grainColor: "#3b2516", rx: 2, ry: 3, maxAniso: MAX_ANISO });
const stoneMaps = makeStoneBrickMaps({ rx: 2, ry: 5, maxAniso: MAX_ANISO });
const brassMaps = makeBrushedMetalMaps(3, 2, MAX_ANISO);
const fabNorm = makeFabricNormalMap(3, 3, MAX_ANISO);

// ---------------------------------------------------------------------------
// 3. Open-World Terrain, Valley Ridges & Background Mountain Massif
// ---------------------------------------------------------------------------
function valleyHeight(x, z) {
  // Keep town plaza & road flat (0.0); gentle slopes outside square; gorge dip at z = -18
  const riverDist = Math.abs(z + 18);
  if (riverDist < 8.5) {
    const t = riverDist / 8.5;
    return -1.35 * (1 - t * t);
  }
  const townMask = Math.max(0, Math.min(1, (Math.hypot(x, z - 2) - 24) / 14));
  const roll = (Math.sin(x * 0.065) * 2.4 + Math.cos(z * 0.075) * 2.1 + Math.sin((x + z) * 0.13) * 0.9);
  // Stylized terraced Roblox contour
  return Math.max(0, townMask * (roll + 2.8));
}

const terrainGeo = new THREE.PlaneGeometry(220, 220, 44, 44);
terrainGeo.rotateX(-Math.PI / 2);
const posAttr = terrainGeo.attributes.position;
const colors = new Float32Array(posAttr.count * 3);
const cGrass = new THREE.Color(0x528c3e);
const cLush = new THREE.Color(0x3f7831);
const cRock = new THREE.Color(0x6b7280);
const tmpCol = new THREE.Color();
for (let i = 0; i < posAttr.count; i++) {
  const vx = posAttr.getX(i);
  const vz = posAttr.getZ(i);
  const vy = valleyHeight(vx, vz);
  posAttr.setY(i, vy);
  if (vy < -0.2) tmpCol.setHex(0x64685e);
  else if (vy > 4.2) tmpCol.copy(cGrass).lerp(cRock, Math.min(1, (vy - 4.2) / 3.0));
  else tmpCol.copy(cGrass).lerp(cLush, 0.5 + 0.5 * Math.sin(vx * 0.15 + vz * 0.15));
  colors[i * 3] = tmpCol.r;
  colors[i * 3 + 1] = tmpCol.g;
  colors[i * 3 + 2] = tmpCol.b;
}
terrainGeo.setAttribute("color", new THREE.BufferAttribute(colors, 3));
terrainGeo.computeVertexNormals();

const terrainMat = makeMat(
  { vertexColors: true, roughness: 0.92, metalness: 0.0, envMapIntensity: 0.0 },
  { noiseStrength: 0.08, noiseScale: 0.85, rimStrength: 0.12, creviceAO: 0.08 }
);
const terrainMesh = new THREE.Mesh(terrainGeo, terrainMat);
terrainMesh.receiveShadow = false;
scene.add(terrainMesh);

// Cobble Town Plaza & Main Road crossing the Bridge
const plazaMat = makeMat(
  {
    map: cobbleMaps.map,
    normalMap: IS_BEFORE ? null : cobbleMaps.normalMap,
    normalScale: new THREE.Vector2(0.85, 0.85),
    roughnessMap: IS_BEFORE ? null : cobbleMaps.roughnessMap,
    roughness: 0.78,
    envMapIntensity: 0.15
  },
  { noiseStrength: 0.04, noiseScale: 1.5, rimStrength: 0.14, creviceAO: 0.12 }
);
const plazaMesh = new THREE.Mesh(new THREE.BoxGeometry(36, 0.24, 30), plazaMat);
plazaMesh.position.set(0, -0.05, 5);
plazaMesh.receiveShadow = true;
scene.add(plazaMesh);

const roadMat = makeMat(
  {
    map: roadMaps.map,
    normalMap: IS_BEFORE ? null : roadMaps.normalMap,
    normalScale: new THREE.Vector2(0.75, 0.75),
    roughnessMap: IS_BEFORE ? null : roadMaps.roughnessMap,
    roughness: 0.74,
    envMapIntensity: 0.15
  },
  { noiseStrength: 0.04, noiseScale: 1.5, rimStrength: 0.12 }
);
const southRoad = new THREE.Mesh(new THREE.BoxGeometry(7.2, 0.20, 44), roadMat);
southRoad.position.set(0, -0.03, 12);
southRoad.receiveShadow = true;
scene.add(southRoad);
const northRoad = new THREE.Mesh(new THREE.BoxGeometry(7.2, 0.20, 32), roadMat);
northRoad.position.set(0, -0.03, -40);
northRoad.receiveShadow = true;
scene.add(northRoad);

// River System (Planar Reflections + Rippling Water Shader + Voronoi Caustics)
let riverSys = null;
if (IS_BEFORE) {
  const flatWater = new THREE.Mesh(
    new THREE.PlaneGeometry(110, 16),
    new THREE.MeshStandardMaterial({ color: 0x3b82f6, roughness: 0.35 })
  );
  flatWater.rotation.x = -Math.PI / 2;
  flatWater.position.set(0, -0.45, -18);
  scene.add(flatWater);
} else {
  riverSys = createRiverSystem(scene, { width: 16, length: 110, yWater: -0.38, yBed: -1.28, centerZ: -18, reflectionSize: 220 });
}

// Surrounding Static Background Hills + Hero North Mountain (which detaches at 12:01!)
const rockMat = makeMat(
  { color: 0x6b7280, roughness: 0.88, normalMap: IS_BEFORE ? null : stoneMaps.normalMap, normalScale: new THREE.Vector2(0.5, 0.5) },
  { noiseStrength: 0.09, noiseScale: 0.35, rimStrength: 0.22, groundAO: 0.18, aoHeight: 4.5, creviceAO: 0.16 }
);
const snowMat = makeMat(
  { color: 0xf1f5f9, roughness: 0.55 },
  { noiseStrength: 0.04, rimStrength: 0.35, rimColor: 0xe0f2fe }
);

// Flanking distant mountains
for (const [mx, mz, mw, mh, md] of [
  [-56, -64, 38, 22, 26],
  [54, -62, 42, 25, 28],
  [-68, -22, 28, 16, 36],
  [66, -18, 30, 18, 38]
]) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(mw, mh, md), rockMat);
  m.position.set(mx, mh / 2 - 1.5, mz);
  scene.add(m);
  const cap = new THREE.Mesh(new THREE.BoxGeometry(mw * 0.62, mh * 0.22, md * 0.62), snowMat);
  cap.position.set(mx, mh - 1.0, mz);
  scene.add(cap);
}

// Hero North Mountain Group behind Town Clocktower (lifts at 55.6s!)
const northMountain = new THREE.Group();
northMountain.position.set(0, 0, -68);
scene.add(northMountain);
{
  const base = new THREE.Mesh(new THREE.BoxGeometry(48, 16, 26), rockMat);
  base.position.set(0, 7.5, 0);
  const mid = new THREE.Mesh(new THREE.BoxGeometry(34, 14, 20), rockMat);
  mid.position.set(-2, 19.0, -1);
  const peak = new THREE.Mesh(new THREE.BoxGeometry(19, 11, 14), rockMat);
  peak.position.set(2, 29.0, -2);
  const peakSnow = new THREE.Mesh(new THREE.BoxGeometry(19.6, 4.2, 14.6), snowMat);
  peakSnow.position.set(2, 33.8, -2);
  const shoulder = new THREE.Mesh(new THREE.BoxGeometry(22, 12, 16), rockMat);
  shoulder.position.set(16, 11.0, 3);
  const pineDarkMat = makeMat({ color: 0x244e2b, roughness: 0.85 }, { noiseStrength: 0.06, sssStrength: IS_BEFORE ? 0 : 0.25 });
  for (let i = -3; i <= 3; i++) {
    const ridgeTree = new THREE.Mesh(new THREE.BoxGeometry(3.2, 4.8, 3.2), pineDarkMat);
    ridgeTree.position.set(i * 6.2, 16.5 + (i % 2) * 1.4, 7.5);
    northMountain.add(ridgeTree);
  }
  northMountain.add(base, mid, peak, peakSnow, shoulder);
}

// Floating mountain fracture boulders during 12:01 twist
const mountainRocks = [];
for (let i = 0; i < 14; i++) {
  const rb = new THREE.Mesh(new THREE.BoxGeometry(1.4 + (i % 3) * 0.9, 1.1 + (i % 2) * 0.8, 1.4), rockMat);
  const bx = -18 + i * 2.8;
  const bz = -56 + (i % 3) * 2.5;
  rb.position.set(bx, 0.5, bz);
  rb.visible = false;
  scene.add(rb);
  mountainRocks.push({ mesh: rb, bx, bz, rate: 0.6 + (i % 5) * 0.28, spin: (i % 2 ? 1 : -1) * 0.9 });
}

// ---------------------------------------------------------------------------
// 4. Stone Arch Bridge, Central Clocktower & Detached Golden Second-Sun Pendulum
// ---------------------------------------------------------------------------
const bridgeStoneMat = makeMat(
  {
    map: stoneMaps.map,
    normalMap: IS_BEFORE ? null : stoneMaps.normalMap,
    normalScale: new THREE.Vector2(0.8, 0.8),
    roughnessMap: IS_BEFORE ? null : stoneMaps.roughnessMap,
    roughness: 0.80
  },
  { noiseStrength: 0.04, rimStrength: 0.22, groundAO: 0.22, aoHeight: 1.5, creviceAO: 0.16 }
);

const bridgeGroup = new THREE.Group();
bridgeGroup.position.set(0, 0, -18);
scene.add(bridgeGroup);
{
  const deck = new THREE.Mesh(makeBeveledBox(8.2, 0.72, 18.4, 0.06), bridgeStoneMat);
  deck.position.set(0, 1.55, 0); deck.castShadow = true; deck.receiveShadow = true;
  bridgeGroup.add(deck);
  for (const sx of [-3.75, 3.75]) {
    const wall = new THREE.Mesh(makeBeveledBox(0.65, 1.15, 18.4, 0.05), bridgeStoneMat);
    wall.position.set(sx, 2.35, 0); wall.castShadow = true; wall.receiveShadow = true;
    bridgeGroup.add(wall);
    for (const pz of [-8.2, -2.7, 2.7, 8.2]) {
      const post = new THREE.Mesh(makeBeveledBox(0.95, 1.65, 0.95, 0.05), bridgeStoneMat);
      post.position.set(sx, 2.65, pz); post.castShadow = true;
      bridgeGroup.add(post);
    }
  }
  for (const pz of [-7.5, -2.6, 2.6, 7.5]) {
    for (const sx of [-2.8, 2.8]) {
      const pier = new THREE.Mesh(makeBeveledBox(1.5, 3.2, 1.8, 0.06), bridgeStoneMat);
      pier.position.set(sx, -0.2, pz); pier.castShadow = true; pier.receiveShadow = true;
      bridgeGroup.add(pier);
    }
  }
}

// Central Clocktower (x = 0, z = -5)
const clocktowerGroup = new THREE.Group();
clocktowerGroup.position.set(0, 0, -5);
scene.add(clocktowerGroup);

const roofSlateMat = makeMat(
  { color: 0x334155, roughness: 0.65, normalMap: IS_BEFORE ? null : stoneMaps.normalMap, normalScale: new THREE.Vector2(0.4, 0.4) },
  { noiseStrength: 0.05, rimStrength: 0.28, creviceAO: 0.2 }
);
const darkTimberMat = makeMat(
  { map: darkWoodMaps.map, normalMap: IS_BEFORE ? null : darkWoodMaps.normalMap, roughnessMap: IS_BEFORE ? null : darkWoodMaps.roughnessMap, roughness: 0.72 },
  { noiseStrength: 0.04, rimStrength: 0.20, creviceAO: 0.16 }
);
const brassMat = makeMat(
  {
    color: 0xfacc15,
    metalness: 0.88,
    roughness: 0.18,
    clearcoat: IS_BEFORE ? 0 : 0.6,
    normalMap: IS_BEFORE ? null : brassMaps.normalMap,
    roughnessMap: IS_BEFORE ? null : brassMaps.roughnessMap,
    emissive: 0xd97706,
    emissiveIntensity: 0.28
  },
  { noiseStrength: 0.015, rimStrength: 0.42, rimColor: 0xfef08a }
);

let minuteHandPivot = null;
let hourHandPivot = null;
let clockGlowHalo = null;
{
  const plinth = new THREE.Mesh(makeBeveledBox(6.8, 2.2, 6.8, 0.08), bridgeStoneMat);
  plinth.position.y = 1.1; plinth.castShadow = true; plinth.receiveShadow = true;
  clocktowerGroup.add(plinth);

  const shaft = new THREE.Mesh(makeBeveledBox(5.2, 12.2, 5.2, 0.08), bridgeStoneMat);
  shaft.position.y = 8.2; shaft.castShadow = true; shaft.receiveShadow = true;
  clocktowerGroup.add(shaft);

  // Corner timber buttresses
  for (const cx of [-2.45, 2.45]) {
    for (const cz of [-2.45, 2.45]) {
      const col = new THREE.Mesh(makeBeveledBox(0.55, 12.4, 0.55, 0.04), darkTimberMat);
      col.position.set(cx, 8.2, cz); col.castShadow = true;
      clocktowerGroup.add(col);
    }
  }

  const cornice = new THREE.Mesh(makeBeveledBox(6.1, 0.7, 6.1, 0.06), bridgeStoneMat);
  cornice.position.y = 14.5; cornice.castShadow = true;
  clocktowerGroup.add(cornice);

  // Open belfry cradle pillars (allows camera to see pendulum snapped out of cradle!)
  for (const cx of [-2.1, 2.1]) {
    for (const cz of [-2.1, 2.1]) {
      const pil = new THREE.Mesh(makeBeveledBox(0.75, 4.4, 0.75, 0.05), darkTimberMat);
      pil.position.set(cx, 17.0, cz); pil.castShadow = true;
      clocktowerGroup.add(pil);
    }
  }
  const spireBase = new THREE.Mesh(makeBeveledBox(6.0, 0.8, 6.0, 0.06), roofSlateMat);
  spireBase.position.y = 19.5; spireBase.castShadow = true;
  clocktowerGroup.add(spireBase);

  const spireMid = new THREE.Mesh(new THREE.ConeGeometry(3.8, 5.6, 4), roofSlateMat);
  spireMid.rotation.y = Math.PI / 4;
  spireMid.position.y = 22.7; spireMid.castShadow = true;
  clocktowerGroup.add(spireMid);

  // Glowing Front Clock Dial facing Town Square (+Z)
  const dialC = document.createElement("canvas"); dialC.width = 512; dialC.height = 512;
  const dCtx = dialC.getContext("2d");
  dCtx.fillStyle = "#fffbeb"; dCtx.beginPath(); dCtx.arc(256, 256, 246, 0, Math.PI * 2); dCtx.fill();
  dCtx.strokeStyle = "#b45309"; dCtx.lineWidth = 24; dCtx.stroke();
  dCtx.fillStyle = "#1e293b"; dCtx.font = "900 44px Georgia, serif"; dCtx.textAlign = "center"; dCtx.textBaseline = "middle";
  const rom = ["XII", "I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X", "XI"];
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2 - Math.PI / 2;
    dCtx.fillText(rom[i], 256 + Math.cos(a) * 184, 256 + Math.sin(a) * 184);
  }
  const dialTex = configureTextureAniso(new THREE.CanvasTexture(dialC), MAX_ANISO);
  dialTex.colorSpace = THREE.SRGBColorSpace;
  dialTex.center.set(0.5, 0.5);
  dialTex.rotation = Math.PI / 2;
  const dialMesh = new THREE.Mesh(
    new THREE.CylinderGeometry(1.92, 1.92, 0.24, 32),
    new THREE.MeshStandardMaterial({ map: dialTex, emissive: 0xfef3c7, emissiveMap: dialTex, emissiveIntensity: 0.45, roughness: 0.3 })
  );
  dialMesh.rotation.x = Math.PI / 2;
  dialMesh.position.set(0, 12.2, 2.66);
  clocktowerGroup.add(dialMesh);

  const handMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.25, metalness: 0.6 });
  hourHandPivot = new THREE.Group();
  hourHandPivot.position.set(0, 12.2, 2.82);
  const hHand = new THREE.Mesh(new THREE.BoxGeometry(0.18, 1.05, 0.08), handMat);
  hHand.position.y = 0.46;
  hourHandPivot.add(hHand);
  clocktowerGroup.add(hourHandPivot);

  minuteHandPivot = new THREE.Group();
  minuteHandPivot.position.set(0, 12.2, 2.86);
  const mHand = new THREE.Mesh(new THREE.BoxGeometry(0.13, 1.48, 0.08), handMat);
  mHand.position.y = 0.68;
  minuteHandPivot.add(mHand);
  clocktowerGroup.add(minuteHandPivot);

  if (!IS_BEFORE) {
    clockGlowHalo = createSoftGlowSprite(0xfde68a, 7.5, 0.30);
    clockGlowHalo.position.set(0, 12.2, 3.0);
    clocktowerGroup.add(clockGlowHalo);
  }
}

// Golden Brass Pendulum (swings in belfry until 34.8s -> rises above spire like a Second Sun -> slammed home at 43.8s!)
const pendulumGroup = new THREE.Group();
pendulumGroup.position.set(0, 17.5, -5);
scene.add(pendulumGroup);
const pendulumGlow = createSoftGlowSprite(0xfbbf24, 10.5, 0.0);
{
  const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 3.2, 12), brassMat);
  rod.position.y = -1.2; rod.castShadow = true;
  const bob = new THREE.Mesh(new THREE.CylinderGeometry(1.18, 1.18, 0.62, 24), brassMat);
  bob.rotation.x = Math.PI / 2; bob.position.y = -2.6; bob.castShadow = true;
  const coreRing = new THREE.Mesh(
    new THREE.TorusGeometry(1.26, 0.11, 10, 28),
    new THREE.MeshBasicMaterial({ color: 0xfef08a })
  );
  coreRing.position.y = -2.6;
  pendulumGlow.position.y = -2.6;
  pendulumGroup.add(rod, bob, coreRing, pendulumGlow);
}

// ---------------------------------------------------------------------------
// 5. Town Architecture (Cottages + Baker's Stall + Floating Props + Red Pickup)
// ---------------------------------------------------------------------------
const creamPlasterMat = makeMat(
  { color: 0xeae2d2, roughness: 0.85, normalMap: IS_BEFORE ? null : stoneMaps.normalMap, normalScale: new THREE.Vector2(0.25, 0.25) },
  { noiseStrength: 0.04, rimStrength: 0.18, groundAO: 0.20, aoHeight: 1.2, creviceAO: 0.14 }
);
const windowWarmMat = new THREE.MeshStandardMaterial({ color: 0xfef3c7, emissive: 0xf59e0b, emissiveIntensity: 0.55, roughness: 0.2 });

const floatingCottages = [];
function buildCottage(x, z, rotY, roofColor, floatGroupFlag = false) {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  g.rotation.y = rotY;
  scene.add(g);

  const base = new THREE.Mesh(makeBeveledBox(6.8, 0.7, 5.8, 0.05), bridgeStoneMat);
  base.position.y = 0.35; base.castShadow = true; base.receiveShadow = true;
  const body = new THREE.Mesh(makeBeveledBox(6.4, 4.2, 5.4, 0.06), creamPlasterMat);
  body.position.y = 2.8; body.castShadow = true; body.receiveShadow = true;
  const cRoofMat = makeMat({ color: roofColor, roughness: 0.72 }, { noiseStrength: 0.05, rimStrength: 0.24 });
  const roof = new THREE.Mesh(new THREE.ConeGeometry(4.9, 3.1, 4), cRoofMat);
  roof.rotation.y = Math.PI / 4; roof.position.y = 6.4; roof.castShadow = true;

  // Timber framing & warm windows + hinged shutters
  for (const wx of [-1.6, 1.6]) {
    const win = new THREE.Mesh(new THREE.BoxGeometry(1.15, 1.25, 0.16), windowWarmMat);
    win.position.set(wx, 3.0, 2.72);
    g.add(win);
    for (const sx of [-0.72, 0.72]) {
      const shut = new THREE.Mesh(makeBeveledBox(0.32, 1.25, 0.12, 0.02), darkTimberMat);
      shut.position.set(wx + sx, 3.0, 2.76);
      g.add(shut);
    }
  }
  const door = new THREE.Mesh(makeBeveledBox(1.25, 2.2, 0.18, 0.03), darkTimberMat);
  door.position.set(0, 1.45, 2.72);
  g.add(base, body, roof, door);

  if (floatGroupFlag) floatingCottages.push({ mesh: g, bx: x, by: 0, bz: z, brot: rotY });
  return g;
}

buildCottage(-14.5, 2.0, 0.55, 0x991b1b, true);
buildCottage(14.5, 2.5, -0.52, 0x1e3a8a, true);
buildCottage(-15.0, 14.0, 1.2, 0x92400e, false);
buildCottage(15.2, 13.5, -1.15, 0x3f6212, false);
buildCottage(-12.5, -31.0, 0.25, 0x7c2d12, true);
buildCottage(12.5, -31.5, -0.22, 0x1e40af, false);

// Baker's Market Stall + SSS Red/Cream Awning + Hanging Rope Hero Grabs!
const stallGroup = new THREE.Group();
stallGroup.position.set(-7.5, 0, 8.2);
stallGroup.rotation.y = 0.35;
scene.add(stallGroup);
{
  const counter = new THREE.Mesh(makeBeveledBox(4.8, 1.1, 2.0, 0.05), makeMat({ map: woodMaps.map, normalMap: IS_BEFORE ? null : woodMaps.normalMap, roughness: 0.72 }, { creviceAO: 0.14 }));
  counter.position.y = 0.55; counter.castShadow = true; counter.receiveShadow = true;
  stallGroup.add(counter);
  for (const px of [-2.1, 2.1]) {
    const post = new THREE.Mesh(makeBeveledBox(0.24, 3.2, 0.24, 0.03), darkTimberMat);
    post.position.set(px, 1.6, 0.8); post.castShadow = true;
    stallGroup.add(post);
  }
  const awningMat = makeMat(
    { color: 0xef4444, roughness: 0.76, normalMap: IS_BEFORE ? null : fabNorm },
    { sssStrength: IS_BEFORE ? 0 : 0.45, sssColor: 0xfca5a5, windSway: IS_BEFORE ? 0 : 0.04, windAnchorY: 2.8, rimStrength: 0.24 }
  );
  const awning = new THREE.Mesh(makeBeveledBox(5.2, 0.18, 2.6, 0.03), awningMat);
  awning.position.set(0, 3.15, 0.35); awning.rotation.x = 0.22; awning.castShadow = true;
  stallGroup.add(awning);
}

// Trailing Awning Rope attached cleanly clear in front (-5.1, 2.95, 10.6)
const ropePivot = new THREE.Group();
ropePivot.position.set(-5.1, 2.95, 10.6);
scene.add(ropePivot);
const ropeMat = makeMat({ color: 0xd6b57c, roughness: 0.88 }, { rimStrength: 0.18 });
const ropeSeg = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 2.5, 8), ropeMat);
ropeSeg.position.y = -1.25;
ropePivot.add(ropeSeg);

// Foreground Cafe Table & Floating Coffee Mug (Shot 4 close-up @ 8.9 - 11.15s)
const cafeTable = new THREE.Group();
cafeTable.position.set(-2.6, 0, 9.8);
scene.add(cafeTable);
const woodStdMat = makeMat(
  { map: woodMaps.map, normalMap: IS_BEFORE ? null : woodMaps.normalMap, roughnessMap: IS_BEFORE ? null : woodMaps.roughnessMap, roughness: 0.66 },
  { noiseStrength: 0.03, rimStrength: 0.22, creviceAO: 0.14 }
);
{
  const top = new THREE.Mesh(makeBeveledBox(1.9, 0.14, 1.9, 0.04), woodStdMat);
  top.position.y = 1.15; top.castShadow = true; top.receiveShadow = true;
  const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.18, 1.1, 10), darkTimberMat);
  leg.position.y = 0.55; leg.castShadow = true;
  cafeTable.add(top, leg);
}

const coffeeMug = new THREE.Group();
coffeeMug.position.set(-2.6, 1.24, 9.8);
scene.add(coffeeMug);
{
  const mugMat = makeMat({ color: 0xf8fafc, roughness: 0.16, clearcoat: IS_BEFORE ? 0 : 0.7 }, { rimStrength: 0.35 });
  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.16, 0.34, 16), mugMat);
  body.position.y = 0.17; body.castShadow = true;
  const handle = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.032, 8, 16, Math.PI), mugMat);
  handle.rotation.z = -Math.PI / 2; handle.position.set(0.17, 0.17, 0);
  const liquid = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.03, 14), new THREE.MeshStandardMaterial({ color: 0x3b1f0f, roughness: 0.08 }));
  liquid.position.y = 0.32;
  coffeeMug.add(body, handle, liquid);
}
const coffeeDrop = new THREE.Mesh(new THREE.SphereGeometry(0.06, 12, 10), new THREE.MeshStandardMaterial({ color: 0x451a03, roughness: 0.08 }));
coffeeDrop.position.set(-2.55, 1.65, 9.82);
scene.add(coffeeDrop);

// Floating Plaza Props: Benches, Market Crates, Hay Cart, Soft Landing Hay Bales, Red Pickup Truck
const floatProps = [];
function registerFloatProp(mesh, bx, by, bz, delay, maxLift, spinRate) {
  floatProps.push({ mesh, bx, by, bz, delay, maxLift, spinRate });
}

for (const [bx, bz, ry] of [[-4.8, 3.8, 0.1], [4.8, 3.6, -0.15], [-4.5, 12.6, 0.05], [4.9, 12.5, -0.1]]) {
  const bench = new THREE.Group();
  const seat = new THREE.Mesh(makeBeveledBox(2.2, 0.14, 0.72, 0.03), woodStdMat); seat.position.y = 0.52; seat.castShadow = true;
  const back = new THREE.Mesh(makeBeveledBox(2.2, 0.55, 0.12, 0.03), woodStdMat); back.position.set(0, 0.85, -0.30); back.castShadow = true;
  bench.add(seat, back);
  bench.position.set(bx, 0, bz); bench.rotation.y = ry;
  scene.add(bench);
  registerFloatProp(bench, bx, 0, bz, 0.4, 9.5, 0.35);
}

for (let i = 0; i < 8; i++) {
  const crate = new THREE.Mesh(makeBeveledBox(0.95, 0.95, 0.95, 0.04), woodStdMat);
  const cx = -6.8 + (i % 4) * 1.45;
  const cz = 5.4 + Math.floor(i / 4) * 1.3;
  crate.position.set(cx, 0.48, cz); crate.castShadow = true; crate.receiveShadow = true;
  scene.add(crate);
  registerFloatProp(crate, cx, 0.48, cz, 0.15 + i * 0.08, 12.0 + (i % 3) * 2.5, (i % 2 ? 1 : -1) * 0.65);
}

// Baker's Cherry-Red Roblox Pickup Truck (lifts off cobbles at 18.5s!)
const pickupTruck = new THREE.Group();
pickupTruck.position.set(6.8, 0, 7.2);
pickupTruck.rotation.y = -0.35;
scene.add(pickupTruck);
{
  const redPaintMat = makeMat(
    { color: 0xdc2626, roughness: 0.22, metalness: 0.15, clearcoat: IS_BEFORE ? 0 : 0.88, clearcoatRoughness: 0.08 },
    { noiseStrength: 0.01, rimStrength: 0.40, rimColor: 0xfef2f2 }
  );
  const tireMat = makeMat({ color: 0x111827, roughness: 0.85 }, { noiseStrength: 0.03 });
  const glassMat = new THREE.MeshPhysicalMaterial({ color: 0xbae6fd, roughness: 0.08, metalness: 0.1, transmission: 0.3, transparent: true, opacity: 0.82 });

  const chassis = new THREE.Mesh(makeBeveledBox(2.5, 0.85, 5.2, 0.08), redPaintMat);
  chassis.position.y = 0.85; chassis.castShadow = true; chassis.receiveShadow = true;
  const cab = new THREE.Mesh(makeBeveledBox(2.25, 1.15, 2.0, 0.08), redPaintMat);
  cab.position.set(0, 1.82, 0.55); cab.castShadow = true;
  const windshield = new THREE.Mesh(new THREE.BoxGeometry(2.05, 0.82, 0.12), glassMat);
  windshield.position.set(0, 1.88, 1.56);
  const bumper = new THREE.Mesh(makeBeveledBox(2.6, 0.26, 0.26, 0.04), brassMat);
  bumper.position.set(0, 0.55, 2.62);
  pickupTruck.add(chassis, cab, windshield, bumper);
  for (const wx of [-1.22, 1.22]) {
    for (const wz of [-1.55, 1.65]) {
      const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.52, 0.52, 0.38, 16), tireMat);
      wheel.rotation.z = Math.PI / 2;
      wheel.position.set(wx, 0.52, wz); wheel.castShadow = true;
      pickupTruck.add(wheel);
    }
  }
}

// Floating Hay Cart (hero kicks off @ 39.8s) + Soft Landing Hay Bales (@ 51.5s)
const hayMat = makeMat({ color: 0xeab308, roughness: 0.90 }, { noiseStrength: 0.09, noiseScale: 3.0, rimStrength: 0.25, rimColor: 0xfef08a });
const hayCart = new THREE.Group();
hayCart.position.set(3.8, 0, 2.2);
scene.add(hayCart);
{
  const bed = new THREE.Mesh(makeBeveledBox(2.8, 0.45, 3.6, 0.05), woodStdMat); bed.position.y = 0.85; bed.castShadow = true;
  const hayLoad = new THREE.Mesh(makeBeveledBox(2.4, 1.25, 2.9, 0.12), hayMat); hayLoad.position.y = 1.65; hayLoad.castShadow = true;
  hayCart.add(bed, hayLoad);
}

const landingHayGroup = new THREE.Group();
landingHayGroup.position.set(-1.0, 0, 5.5);
scene.add(landingHayGroup);
for (const [hx, hy, hz, r] of [[-1.1, 0.55, 0, 0.1], [0.9, 0.55, 0.2, -0.15], [0, 0.55, -1.1, 0.3], [0, 1.35, -0.3, 0.05]]) {
  const b = new THREE.Mesh(makeBeveledBox(1.85, 1.05, 1.35, 0.14), hayMat);
  b.position.set(hx, hy, hz); b.rotation.y = r; b.castShadow = true; b.receiveShadow = true;
  landingHayGroup.add(b);
}

// Wooden Fences lining square (villagers cling to these!)
const fencePositions = [[-9.2, 6.2], [-9.2, 9.8], [9.4, 11.2]];
for (const [fx, fz] of fencePositions) {
  const fg = new THREE.Group();
  fg.position.set(fx, 0, fz);
  const p1 = new THREE.Mesh(makeBeveledBox(0.24, 1.35, 0.24, 0.03), darkTimberMat); p1.position.set(-1.1, 0.68, 0); p1.castShadow = true;
  const p2 = new THREE.Mesh(makeBeveledBox(0.24, 1.35, 0.24, 0.03), darkTimberMat); p2.position.set(1.1, 0.68, 0); p2.castShadow = true;
  const rail1 = new THREE.Mesh(makeBeveledBox(2.5, 0.16, 0.12, 0.02), woodStdMat); rail1.position.set(0, 1.05, 0); rail1.castShadow = true;
  const rail2 = new THREE.Mesh(makeBeveledBox(2.5, 0.16, 0.12, 0.02), woodStdMat); rail2.position.set(0, 0.55, 0);
  fg.add(p1, p2, rail1, rail2);
  scene.add(fg);
}

// ---------------------------------------------------------------------------
// 6. Trees, Pines (Selective SSS + Wind Vertex Sway!), River Water Spheres, Falling/Rising Leaves
// ---------------------------------------------------------------------------
const barkMat = makeMat({ color: 0x5c4033, roughness: 0.90 }, { noiseStrength: 0.07, creviceAO: 0.15 });
const oakLeafMat = makeMat(
  { color: 0x4d9434, roughness: 0.68 },
  { noiseStrength: 0.06, sssStrength: IS_BEFORE ? 0 : 0.48, sssColor: 0xa3e635, windSway: IS_BEFORE ? 0 : 0.045, windScale: 0.7, windAnchorY: 2.5, rimStrength: 0.24 }
);
const pineLeafMat = makeMat(
  { color: 0x2d6a36, roughness: 0.72 },
  { noiseStrength: 0.06, sssStrength: IS_BEFORE ? 0 : 0.36, sssColor: 0x65a30d, windSway: IS_BEFORE ? 0 : 0.035, windScale: 0.65, windAnchorY: 2.0, rimStrength: 0.20 }
);

const floatingPines = [];
function addOakTree(x, z, scale = 1.0, cast = true) {
  const g = new THREE.Group();
  g.position.set(x, valleyHeight(x, z), z);
  g.scale.setScalar(scale);
  const trunk = new THREE.Mesh(makeBeveledBox(0.85, 3.6, 0.85, 0.06), barkMat);
  trunk.position.y = 1.8; trunk.castShadow = cast; trunk.receiveShadow = true;
  const c1 = new THREE.Mesh(makeBeveledBox(3.4, 2.5, 3.4, 0.16), oakLeafMat);
  c1.position.y = 4.2; c1.castShadow = cast; c1.receiveShadow = true;
  const c2 = new THREE.Mesh(makeBeveledBox(2.4, 1.8, 2.4, 0.14), oakLeafMat);
  c2.position.set(0.3, 5.7, -0.2); c2.castShadow = cast;
  g.add(trunk, c1, c2);
  scene.add(g);
}

function addPineTree(x, z, scale = 1.0, floatFlag = false) {
  const g = new THREE.Group();
  const baseY = valleyHeight(x, z);
  g.position.set(x, baseY, z);
  g.scale.setScalar(scale);
  const trunk = new THREE.Mesh(makeBeveledBox(0.65, 2.8, 0.65, 0.05), barkMat);
  trunk.position.y = 1.4;
  const t1 = new THREE.Mesh(makeBeveledBox(3.2, 1.8, 3.2, 0.10), pineLeafMat); t1.position.y = 3.1;
  const t2 = new THREE.Mesh(makeBeveledBox(2.3, 1.7, 2.3, 0.10), pineLeafMat); t2.position.y = 4.6;
  const t3 = new THREE.Mesh(makeBeveledBox(1.4, 1.5, 1.4, 0.08), pineLeafMat); t3.position.y = 5.9;
  g.add(trunk, t1, t2, t3);
  scene.add(g);
  if (floatFlag) floatingPines.push({ mesh: g, bx: x, by: baseY, bz: z });
}

for (const [ox, oz, s] of [
  [-9.5, 10.8, 1.0], [9.8, 10.2, 0.95], [-13.5, -5.0, 1.05], [13.5, -4.5, 1.0], [-18, 8, 1.1], [19, 7, 1.1]
]) addOakTree(ox, oz, s, true);

for (let i = 0; i < 18; i++) {
  const px = (i % 2 === 0 ? -1 : 1) * (16 + (i * 4.7) % 28);
  const pz = -26 - ((i * 6.3) % 24);
  addPineTree(px, pz, 0.95 + (i % 3) * 0.22, i < 8);
}

// 32 Shimmering Silver Water Spheres peeling off the river!
const silverWaterMat = makeMat(
  {
    color: 0xe0f2fe,
    metalness: 0.92,
    roughness: 0.05,
    clearcoat: IS_BEFORE ? 0 : 1.0,
    envMapIntensity: 2.2
  },
  { noiseStrength: 0.0, rimStrength: 0.50, rimColor: 0xffffff }
);
const riverSpheres = [];
for (let i = 0; i < 32; i++) {
  const rad = 0.30 + (i % 5) * 0.16;
  const sp = new THREE.Mesh(new THREE.SphereGeometry(rad, 16, 12), silverWaterMat);
  // Keep spheres outside the stone bridge deck [-4.8, +4.8] so they peel cleanly off open water!
  const side = i % 2 === 0 ? 1 : -1;
  const sx = side * (6.2 + ((i * 2.37) % 18.0));
  const sz = -23.5 + ((i * 3.73) % 11.0);
  sp.position.set(sx, -0.25, sz);
  sp.visible = false;
  scene.add(sp);
  riverSpheres.push({ mesh: sp, sx, sz, phase: i * 0.71, speed: 0.75 + (i % 4) * 0.22, rad });
}

// 90 Instanced Oak Leaves (fall gently -> freeze at 7.6s -> float skyward -> rain down at 49.6s!)
const leafMesh = new THREE.InstancedMesh(
  new THREE.BoxGeometry(0.28, 0.05, 0.20),
  new THREE.MeshStandardMaterial({ color: 0x65a30d, roughness: 0.6 }),
  90
);
scene.add(leafMesh);
const leafSeeds = Array.from({ length: 90 }, (_, i) => ({
  x: -16 + ((i * 5.73) % 32),
  y: 1.5 + ((i * 2.11) % 6.5),
  z: -10 + ((i * 4.31) % 24),
  phase: i * 0.63
}));

// ---------------------------------------------------------------------------
// 7. 14-Part Hybrid Blocky Roblox Characters (Hero + 3 Distinct Villagers)
// ---------------------------------------------------------------------------
function createFaceRig(defaultMood = "cheerful_open") {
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
        ctx.fillStyle = "rgba(244, 114, 182, 0.34)";
        ctx.beginPath(); ctx.ellipse(112, 286, 28, 14, 0, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.ellipse(400, 286, 28, 14, 0, 0, Math.PI * 2); ctx.fill();
      }
    };

    if (state === "blink_shut") {
      drawBrows("calm");
      ctx.strokeStyle = "#0f172a"; ctx.lineWidth = 15; ctx.lineCap = "round";
      for (const ex of [164, 348]) {
        ctx.beginPath(); ctx.arc(ex, 216, 44, 0.14 * Math.PI, 0.86 * Math.PI); ctx.stroke();
      }
      ctx.beginPath(); ctx.moveTo(205, 356); ctx.quadraticCurveTo(256, 376, 307, 356); ctx.stroke();
    } else if (state === "cheerful_open") {
      drawBrows("calm"); drawEyes(1.0, true);
      ctx.fillStyle = "#991b1b"; ctx.strokeStyle = "#0f172a"; ctx.lineWidth = 12;
      ctx.beginPath(); ctx.arc(256, 336, 54, 0.06 * Math.PI, 0.94 * Math.PI); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = "#f472b6"; ctx.beginPath(); ctx.ellipse(256, 368, 28, 14, 0, 0, Math.PI * 2); ctx.fill();
    } else if (state === "mild_gasp") {
      drawBrows("fear"); drawEyes(0.75, false);
      ctx.fillStyle = "#7f1d1d"; ctx.strokeStyle = "#0f172a"; ctx.lineWidth = 12;
      ctx.beginPath(); ctx.ellipse(256, 358, 28, 38, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    } else if (state === "extreme_scream") {
      drawBrows("scream"); drawEyes(0.45, false);
      ctx.fillStyle = "#5c1414"; ctx.strokeStyle = "#0f172a"; ctx.lineWidth = 14;
      ctx.beginPath(); ctx.ellipse(256, 368, 62, 82, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = "#fb7185"; ctx.beginPath(); ctx.ellipse(256, 408, 42, 28, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#ffffff"; ctx.fillRect(216, 294, 80, 20);
    } else {
      drawBrows("fear"); drawEyes(0.95, false);
      ctx.strokeStyle = "#0f172a"; ctx.lineWidth = 13; ctx.lineCap = "round";
      ctx.beginPath(); ctx.moveTo(184, 356);
      ctx.quadraticCurveTo(212, 332, 240, 356);
      ctx.quadraticCurveTo(268, 380, 296, 356);
      ctx.stroke();
    }
    tex.needsUpdate = true;
  }
  draw(defaultMood);
  return { tex, draw };
}

function makeShirtTex(baseHex = "#0CFC0C", accentHex = "#0284c7", badgeText = "NOON") {
  const c = document.createElement("canvas"); c.width = 512; c.height = 512;
  const ctx = c.getContext("2d");
  ctx.fillStyle = baseHex; ctx.fillRect(0, 0, 512, 512);
  ctx.fillStyle = "rgba(0,0,0,0.08)"; ctx.fillRect(0, 440, 512, 72);
  ctx.fillStyle = "#1e293b"; ctx.fillRect(246, 32, 20, 470);
  ctx.fillStyle = "#cbd5e1"; ctx.fillRect(251, 36, 10, 462);
  ctx.fillStyle = "#0f172a"; ctx.fillRect(72, 118, 128, 72);
  ctx.fillStyle = accentHex; ctx.fillRect(80, 126, 112, 56);
  ctx.fillStyle = "#ffffff"; ctx.font = "900 28px Arial, sans-serif"; ctx.textAlign = "center";
  ctx.fillText(badgeText, 136, 164);
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
  return configureTextureAniso(tex, MAX_ANISO);
}

function makePantsTex(baseHex = "#1E223A") {
  const c = document.createElement("canvas"); c.width = 256; c.height = 256;
  const ctx = c.getContext("2d");
  ctx.fillStyle = baseHex; ctx.fillRect(0, 0, 256, 256);
  ctx.fillStyle = "#0f172a"; ctx.fillRect(0, 0, 256, 28);
  ctx.fillStyle = "#cbd5e1"; ctx.fillRect(108, 4, 40, 20);
  ctx.strokeStyle = "#334155"; ctx.lineWidth = 5;
  ctx.strokeRect(24, 68, 78, 72); ctx.strokeRect(154, 68, 78, 72);
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
  return configureTextureAniso(tex, MAX_ANISO);
}

function buildRobloxCharacter({ shirtColor = "#0CFC0C", pantsColor = "#1E223A", badgeText = "NOON", isHero = true, hatColor = null } = {}) {
  const root = new THREE.Group();
  const faceRig = createFaceRig("cheerful_open");

  const plasticMat = (opts, fxOpts) =>
    makeMat({ ...opts }, { ...fxOpts, sssStrength: 0.0 });

  // Strict sssStrength: 0.0 on plastic Roblox character skin & clothes!
  const skinMat = plasticMat({ color: 0xfce4b4, roughness: 0.30 }, { noiseStrength: 0.015, rimStrength: 0.34, rimColor: 0xe0f2fe, creviceAO: 0.14 });
  const shirtMat = plasticMat({ map: makeShirtTex(shirtColor, isHero ? "#0284c7" : "#475569", badgeText), normalMap: IS_BEFORE ? null : fabNorm, roughness: 0.38 }, { noiseStrength: 0.02, rimStrength: 0.34, creviceAO: 0.16 });
  const sleeveMat = plasticMat({ color: new THREE.Color(shirtColor), normalMap: IS_BEFORE ? null : fabNorm, roughness: 0.38 }, { noiseStrength: 0.02, rimStrength: 0.34, creviceAO: 0.16 });
  const pantsMat = plasticMat({ map: makePantsTex(pantsColor), normalMap: IS_BEFORE ? null : fabNorm, roughness: 0.46 }, { noiseStrength: 0.025, rimStrength: 0.30, creviceAO: 0.18 });
  const shoeUpperMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.34 });
  const shoeSoleMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.28 });

  const torso = new THREE.Mesh(makeBeveledBox(2.0, 2.0, 1.0, 0.075), shirtMat);
  torso.position.y = 3.0; torso.castShadow = true; torso.receiveShadow = true;
  root.add(torso);

  const cShadow = IS_BEFORE ? null : createContactShadow(1.38, 0.48);
  if (cShadow) root.add(cShadow);

  const headPivot = new THREE.Group(); headPivot.position.set(0, 1.0, 0); torso.add(headPivot);
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.30, 0.34, 0.22, 12), skinMat); neck.position.y = 0.08; headPivot.add(neck);
  const headCyl = new THREE.Mesh(new THREE.CylinderGeometry(0.64, 0.64, 1.12, 24), skinMat); headCyl.position.y = 0.64; headCyl.castShadow = true; headPivot.add(headCyl);
  const headTop = new THREE.Mesh(new THREE.SphereGeometry(0.64, 20, 10, 0, Math.PI * 2, 0, Math.PI * 0.32), skinMat); headTop.position.y = 1.02; headTop.scale.set(1, 0.35, 1); headPivot.add(headTop);

  const faceArc = new THREE.Mesh(
    new THREE.CylinderGeometry(0.648, 0.648, 0.96, 20, 1, true, -0.84, 1.68),
    new THREE.MeshBasicMaterial({ map: faceRig.tex, transparent: true, depthWrite: false })
  );
  faceArc.position.y = 0.62; headPivot.add(faceArc);

  if (isHero) {
    const hairMat = plasticMat({ color: 0x111827, roughness: 0.32 }, { rimStrength: 0.3 });
    const capDome = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.70, 0.34, 20), hairMat); capDome.position.set(0, 1.24, -0.02); headPivot.add(capDome);
    const capVisor = new THREE.Mesh(makeBeveledBox(1.24, 0.11, 0.74, 0.04), hairMat); capVisor.position.set(0, 1.14, 0.52); capVisor.rotation.x = 0.12; headPivot.add(capVisor);
    const capLogo = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.16, 0.08), new THREE.MeshBasicMaterial({ color: 0x22ff22 })); capLogo.position.set(0, 1.25, 0.68); headPivot.add(capLogo);
    const earMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.22, metalness: 0.5 });
    const glowRingMat = new THREE.MeshBasicMaterial({ color: 0x22d3ee });
    for (const ex of [-0.70, 0.70]) {
      const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.18, 14), earMat); cup.rotation.z = Math.PI / 2; cup.position.set(ex, 0.66, 0); headPivot.add(cup);
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.17, 0.03, 8, 16), glowRingMat); ring.rotation.y = Math.PI / 2; ring.position.set(ex + (ex > 0 ? 0.095 : -0.095), 0.66, 0); headPivot.add(ring);
    }
    const pack = new THREE.Mesh(makeBeveledBox(1.42, 1.48, 0.54, 0.08), new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.44 }));
    pack.position.set(0, 0.05, -0.76); pack.castShadow = true; torso.add(pack);
  } else {
    const hatMat = plasticMat({ color: hatColor || 0xf8fafc, roughness: 0.45 }, { rimStrength: 0.26 });
    const hat = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.72, 0.42, 18), hatMat);
    hat.position.set(0, 1.26, 0); hat.castShadow = true; headPivot.add(hat);
  }

  function makeLimb(px, py, isArm) {
    const hip = new THREE.Group(); hip.position.set(px, py, 0); torso.add(hip);
    const w = isArm ? 0.88 : 0.94, d = isArm ? 0.88 : 0.96;
    const hU = isArm ? 0.90 : 0.92, hL = isArm ? 0.76 : 0.82, hE = isArm ? 0.30 : 0.28;
    const uMesh = new THREE.Mesh(makeBeveledBox(w, hU, d, 0.06), isArm ? sleeveMat : pantsMat);
    uMesh.position.y = isArm ? -0.22 : -0.46; uMesh.castShadow = true; hip.add(uMesh);
    const elbow = new THREE.Group(); elbow.position.set(0, isArm ? -0.66 : -0.92, 0); hip.add(elbow);
    const lMesh = new THREE.Mesh(makeBeveledBox(w * 0.92, hL, d * 0.92, 0.055), isArm ? skinMat : pantsMat);
    lMesh.position.y = -hL / 2; lMesh.castShadow = true; elbow.add(lMesh);
    const wrist = new THREE.Group(); wrist.position.set(0, -hL, 0); elbow.add(wrist);
    if (isArm) {
      const hand = new THREE.Mesh(makeBeveledBox(w * 0.82, hE, d * 0.82, 0.06), skinMat);
      hand.position.y = -hE / 2; hand.castShadow = true; wrist.add(hand);
    } else {
      const upper = new THREE.Mesh(makeBeveledBox(w * 0.94, 0.18, 1.12, 0.04), shoeUpperMat); upper.position.set(0, -0.09, 0.08); wrist.add(upper);
      const sole = new THREE.Mesh(makeBeveledBox(w * 0.98, 0.10, 1.18, 0.03), shoeSoleMat); sole.position.set(0, -0.23, 0.08); wrist.add(sole);
    }
    return { hip, elbow, wrist };
  }

  const leftArm = makeLimb(-1.46, 0.56, true);
  const rightArm = makeLimb(1.46, 0.56, true);
  const leftLeg = makeLimb(-0.52, -1.0, false);
  const rightLeg = makeLimb(0.52, -1.0, false);

  return { root, torso, headPivot, leftArm, rightArm, leftLeg, rightLeg, faceRig, cShadow };
}

const hero = buildRobloxCharacter({ shirtColor: "#0CFC0C", badgeText: "NOON", isHero: true });
hero.root.scale.setScalar(0.54);
scene.add(hero.root);

const baker = buildRobloxCharacter({ shirtColor: "#f8fafc", pantsColor: "#475569", badgeText: "BAKE", isHero: false, hatColor: 0xffffff });
baker.root.scale.setScalar(0.54);
scene.add(baker.root);

const villagerA = buildRobloxCharacter({ shirtColor: "#f97316", pantsColor: "#334155", badgeText: "TOWN", isHero: false, hatColor: 0x92400e });
villagerA.root.scale.setScalar(0.52);
scene.add(villagerA.root);

const villagerB = buildRobloxCharacter({ shirtColor: "#38bdf8", pantsColor: "#1e293b", badgeText: "VALY", isHero: false, hatColor: 0xfacc15 });
villagerB.root.scale.setScalar(0.49);
scene.add(villagerB.root);

// ---------------------------------------------------------------------------
// 8. Deterministic Animation & Camera Director (Zero Popping, Smooth Curves!)
// ---------------------------------------------------------------------------
const clamp01 = (v) => Math.max(0, Math.min(1, v));
const lerp = (a, b, t) => a + (b - a) * t;
const smoothstep = (e0, e1, x) => {
  const t = clamp01((x - e0) / Math.max(1e-5, e1 - e0));
  return t * t * (3 - 2 * t);
};
const easeInCubic = (t) => t * t * t;
const easeOutCubic = (t) => 1 - Math.pow(1 - t, 3);

function isBlinking(t) {
  const cyc = (t * 0.42) % 1.0;
  return cyc > 0.945 && cyc < 0.99; // clean ~6-8 frame blink at 60fps
}

// Deterministic Camera Shot Table (smoothly interpolated within every shot + whip-blur pulses on fast turns)
function evaluateCamera(t) {
  // Smooth shot definitions: [start, end, posStart, posEnd, lookStart, lookEnd, fov, dutchDeg, whipAtStart]
  const SHOTS = [
    [0.00, 3.55, [11.5, 9.2, 22.5], [3.8, 7.6, 13.5], [0, 8.2, -5.0], [0, 10.6, -5.0], 45, 0, false],
    [3.55, 5.55, [-3.4, 5.8, 4.2], [-2.2, 7.5, 3.2], [0, 12.2, -2.5], [0, 12.5, -2.5], 40, -7, true],
    [5.55, 8.90, [2.8, 2.3, 15.2], [-0.4, 2.1, 13.2], [-1.2, 1.8, 9.8], [-2.0, 1.6, 9.8], 42, 2, false],
    // Shot 4 (Mug + Hero shocked face cleanly side-by-side above table)
    [8.90, 11.15, [0.2, 2.15, 12.6], [-0.45, 2.30, 12.3], [-2.05, 1.95, 9.8], [-2.0, 2.25, 9.8], 40, 3, false],
    // Shot 5 (Riverbank 3/4 view showing planar river reflection + 3-arch bridge + rising silver spheres)
    [11.15, 15.05, [-18.5, 4.4, -12.5], [-13.0, 5.2, -11.5], [-1.5, 1.2, -18.5], [-1.0, 2.8, -18.5], 48, -3, true],
    // Shot 6 (Unobstructed plaza track showcasing red pickup truck + benches + crates lifting)
    [15.05, 20.30, [0.4, 2.8, 16.2], [3.2, 5.2, 15.4], [5.2, 2.4, 6.2], [6.4, 4.8, 6.8], 46, 8, true],
    // Shot 7 (West-side view outside fence so villagers clinging & kicking legs have zero stall pole occlusion)
    [20.30, 23.55, [-13.0, 2.2, 10.6], [-13.8, 2.9, 9.2], [-9.2, 1.9, 7.6], [-9.2, 2.4, 7.2], 44, -9, true],
    // Shot 8 (Front-below framing clear of stall awning roof so hanging hero & billowing hoodie pop against sky)
    [23.55, 26.90, [-1.5, 1.85, 14.2], [-2.6, 2.15, 13.6], [-5.1, 2.15, 10.6], [-5.1, 2.35, 10.6], 44, 8, false],
    [26.90, 31.20, [-4.5, 6.5, 16.0], [22.0, 24.5, 34.0], [-1.0, 6.5, -4.0], [0, 10.5, -8.0], 54, 0, true],
    [31.20, 36.40, [-5.5, 6.8, 7.5], [-2.8, 14.2, 5.8], [0, 14.5, -5.0], [0, 21.5, -5.0], 43, -8, true],
    // Shot 11 (Side-front hero orbit clearly framing whole glowing golden pendulum above spire tip)
    [36.40, 39.80, [7.2, 25.8, 3.8], [-6.8, 27.6, 5.2], [0, 26.8, -5.0], [0, 26.8, -5.0], 46, 5, false],
    [39.80, 43.85, [3.6, 14.8, 6.8], [2.8, 17.8, 0.8], [1.2, 15.2, -2.0], [0, 16.8, -5.0], 48, 10, true],
    [43.85, 46.45, [-0.6, 16.9, 3.8], [-0.55, 16.95, 3.65], [0, 16.4, -4.6], [0, 16.4, -4.6], 48, 0, false],
    [46.45, 51.45, [-11.5, 14.5, -6.5], [-8.5, 3.4, -8.5], [2.0, 5.0, -17.0], [3.5, 0.4, -18.0], 48, -5, true],
    // Shot 15 (Front-facing group shot framing hero's cheering face & villagers above hay bales!)
    [51.45, 54.65, [-3.8, 2.8, 11.4], [1.8, 2.5, 11.6], [-1.0, 2.35, 6.2], [-1.0, 2.35, 6.2], 42, 0, true],
    // Shot 16 (Clockwise 12:01 clock snap pulling wide past town & hero to rising North Mountain with sky gap!)
    [54.65, 60.00, [-2.2, 11.4, 4.2], [14.5, 7.6, 26.5], [0, 12.2, -4.8], [-1.0, 20.5, -52.0], 48, -7, true]
  ];

  let s = SHOTS[SHOTS.length - 1];
  for (const sh of SHOTS) {
    if (t >= sh[0] && t < sh[1]) { s = sh; break; }
  }
  const u = smoothstep(s[0], s[1], t);
  const px = lerp(s[2][0], s[3][0], u);
  const py = lerp(s[2][1], s[3][1], u);
  const pz = lerp(s[2][2], s[3][2], u);
  const lx = lerp(s[4][0], s[5][0], u);
  const ly = lerp(s[4][1], s[5][1], u);
  const lz = lerp(s[4][2], s[5][2], u);

  camera.fov = s[6];
  camera.updateProjectionMatrix();
  camera.position.set(px, py, pz);
  camera.lookAt(lx, ly, lz);
  camera.rotation.z += THREE.MathUtils.degToRad(s[7]);

  // Brief deterministic whip-blur on dynamic snap cuts (<= 0.18s)
  const elFromCut = t - s[0];
  const whip = (s[8] && elFromCut < 0.18) ? Math.sin((elFromCut / 0.18) * Math.PI) * 0.72 : 0;
  if (whipEl) {
    whipEl.style.display = whip > 0.01 ? "block" : "none";
    whipEl.style.opacity = whip.toFixed(3);
  }
  if (vigEl) vigEl.style.opacity = (0.14 + 0.16 * smoothstep(28, 43, t) * (1 - smoothstep(46, 51, t)) + 0.18 * smoothstep(55, 59, t)).toFixed(3);

  return { targetX: lx, targetZ: lz };
}

const dummy = new THREE.Object3D();

function evaluateAt(t) {
  // 1. Gravity & Uplift Curve (0 = normal gravity, 1 = peak upward lift)
  const liftUp = smoothstep(4.0, 39.5, t) * (1.0 - easeInCubic(smoothstep(46.4, 49.4, t)));
  const zeroGOn = smoothstep(3.8, 12.0, t) * (1.0 - smoothstep(46.4, 47.4, t));
  const frozenSky = smoothstep(43.8, 44.0, t) * (1.0 - smoothstep(46.3, 46.5, t));
  const windGust = (1.0 + 1.9 * smoothstep(14.8, 22.0, t) * (1.0 - smoothstep(43.5, 46.6, t))) * (1.0 - frozenSky * 0.92);

  updateShaderGlobals(t, new THREE.Vector3(0.52, 0.76, -0.39), windGust);

  // Sky storm contrast tint during peak chaos & 12:01 mountain twist
  const stormMix = Math.max(
    smoothstep(24.0, 38.0, t) * (1.0 - smoothstep(46.4, 49.5, t)) * 0.75,
    smoothstep(55.0, 58.2, t) * 0.85
  );
  if (valleySky) valleySky.update(t, stormMix, liftUp);
  if (riverSys) {
    riverSys.update(t, 1.0 - zeroGOn * 0.82);
    const riverInView = (t < 3.6) || (t >= 11.1 && t <= 15.1) || (t >= 26.8 && t <= 31.3) || (t >= 46.4 && t <= 51.5);
    if (!riverInView) riverSys.reflector.visible = false;
  }

  // 2. Clocktower Hands (clockwise from 11:59 -> 12:00 at 3.72s, then snaps clockwise to 12:01 at 55.15s!)
  // Note: in Three.js (+Z facing), negative rotation.z is CLOCKWISE.
  const minAngle = t < 3.72
    ? lerp(0.18, 0.0, smoothstep(0.0, 3.72, t))
    : (t < 55.10 ? 0.0 : lerp(0.0, -0.145, smoothstep(55.10, 55.35, t)));
  if (minuteHandPivot) minuteHandPivot.rotation.z = minAngle;
  if (hourHandPivot) hourHandPivot.rotation.z = minAngle / 12;

  // 3. Golden Brass Pendulum (swings in cradle -> snaps out -> hovers high above spire -> slammed back @ 43.8s!)
  if (t < 34.4) {
    pendulumGroup.position.set(0, 17.5, -5);
    pendulumGroup.rotation.z = Math.sin(t * 2.3) * 0.28 * (1 - smoothstep(3.7, 4.5, t));
    pendulumLight.intensity = 0.0;
    pendulumGlow.material.opacity = 0.0;
  } else if (t < 41.8) {
    const uOut = easeOutCubic(smoothstep(34.4, 37.2, t));
    pendulumGroup.position.set(Math.sin(t * 1.4) * 0.35 * uOut, lerp(17.5, 29.4, uOut), -5);
    pendulumGroup.rotation.z = Math.sin(t * 3.1) * 0.16;
    pendulumLight.position.set(0, pendulumGroup.position.y - 2.4, -5);
    pendulumLight.intensity = 18.0 * uOut;
    pendulumGlow.material.opacity = 0.72 * uOut;
  } else if (t < 43.8) {
    const uBack = easeInCubic(smoothstep(41.8, 43.75, t));
    pendulumGroup.position.set(0, lerp(29.4, 17.5, uBack), -5);
    pendulumGroup.rotation.z = lerp(0.18, 0.0, uBack);
    pendulumLight.intensity = lerp(18.0, 1.5, uBack);
    pendulumGlow.material.opacity = lerp(0.72, 0.08, uBack);
  } else {
    pendulumGroup.position.set(0, 17.5, -5);
    pendulumGroup.rotation.z = Math.sin(t * 2.2) * 0.20 * smoothstep(46.5, 48.0, t);
    pendulumLight.intensity = 0.0;
    pendulumGlow.material.opacity = 0.0;
  }

  // 4. River Silver Water Spheres (peel upward @ 11.9s, fall crashing down @ 47.5-49.4s)
  const spVis = t >= 11.6 && t <= 49.5;
  const spLift = smoothstep(11.6, 18.0, t) * 4.5 + smoothstep(18.0, 39.5, t) * 14.5;
  const spFall = easeInCubic(smoothstep(46.4, 49.3, t));
  for (const s of riverSpheres) {
    s.mesh.visible = spVis;
    if (!spVis) continue;
    const hover = Math.sin(t * s.speed + s.phase) * 0.65 * (1 - frozenSky);
    const y = lerp(-0.35 + spLift * (0.65 + (s.rad * 1.1)) + hover, -0.8, spFall);
    s.mesh.position.set(s.sx + Math.cos(t * 0.5 + s.phase) * 0.45 * (1 - spFall), y, s.sz);
  }

  // 5. Floating Coffee Mug & Drop (8.9 - 11.2s, drops back cleanly @ 46.8s)
  const mugLift = smoothstep(8.95, 11.2, t) * 1.15 + smoothstep(15.0, 38.0, t) * 5.2;
  const mugDrop = easeInCubic(smoothstep(46.4, 48.4, t));
  coffeeMug.position.set(-2.6, lerp(1.24 + mugLift, 1.24, mugDrop), 9.8);
  coffeeMug.rotation.set(0.18 * smoothstep(9.0, 12.0, t) * (1 - mugDrop), t * 0.45 * (1 - mugDrop), 0.14 * (1 - mugDrop));
  coffeeDrop.visible = t > 9.1 && t < 48.0;
  coffeeDrop.position.set(-2.52, coffeeMug.position.y + 0.46 + Math.sin(t * 2.1) * 0.08, 9.82);

  // 6. Floating Plaza Props, Red Pickup Truck, Cottages, Pines & Hay Cart
  const propLiftCurve = smoothstep(15.8, 39.5, t) * (1.0 - easeInCubic(smoothstep(46.4, 49.1, t)));
  for (const p of floatProps) {
    const localU = Math.max(0, propLiftCurve - p.delay * 0.08);
    p.mesh.position.set(p.bx, p.by + localU * p.maxLift, p.bz);
    p.mesh.rotation.x = localU * p.spinRate * 0.45;
    p.mesh.rotation.z = localU * p.spinRate * 0.35;
  }

  const truckU = smoothstep(18.0, 39.5, t) * (1.0 - easeInCubic(smoothstep(46.4, 49.0, t)));
  pickupTruck.position.set(6.8, truckU * 14.5, 7.2);
  pickupTruck.rotation.set(truckU * 0.24, -0.35 + truckU * 0.42, truckU * -0.18);

  const highLiftU = smoothstep(26.5, 40.5, t) * (1.0 - easeInCubic(smoothstep(46.4, 49.5, t)));
  for (let i = 0; i < floatingCottages.length; i++) {
    const c = floatingCottages[i];
    c.mesh.position.set(c.bx, c.by + highLiftU * (8.5 + i * 2.2), c.bz);
    c.mesh.rotation.z = highLiftU * (i % 2 ? 0.08 : -0.07);
  }
  for (let i = 0; i < floatingPines.length; i++) {
    const p = floatingPines[i];
    p.mesh.position.set(p.bx, p.by + highLiftU * (9.5 + (i % 3) * 3.0), p.bz);
  }

  const cartU = smoothstep(17.5, 39.8, t) * (1.0 - easeInCubic(smoothstep(46.4, 49.0, t)));
  hayCart.position.set(lerp(3.8, 1.5, smoothstep(35, 40, t)), cartU * 13.8, lerp(2.2, -1.8, smoothstep(35, 40, t)));
  hayCart.rotation.set(cartU * 0.14, cartU * 0.25, cartU * -0.10);

  // 7. Instanced Leaves (normal fall 0-7.5 -> pause 7.5-8.8 -> rise -> freeze -> green snow 49.4-54)
  for (let i = 0; i < leafSeeds.length; i++) {
    const ls = leafSeeds[i];
    let ly = ls.y;
    if (t < 7.55) {
      ly = ((ls.y - t * 0.85 + 8.0) % 7.5) + 0.3;
    } else if (t < 8.85) {
      ly = ((ls.y - 7.55 * 0.85 + 8.0) % 7.5) + 0.3 + Math.sin(t * 2 + ls.phase) * 0.04;
    } else if (t < 43.8) {
      ly = (((ls.y - 7.55 * 0.85 + (t - 8.85) * 1.45) + 8.0) % 24.0) + 0.4;
    } else if (t < 46.4) {
      ly = (((ls.y - 7.55 * 0.85 + (43.8 - 8.85) * 1.45) + 8.0) % 24.0) + 0.4;
    } else {
      ly = Math.max(0.08, (((ls.y + 12.0 - (t - 46.4) * 3.1) + 24.0) % 14.0));
    }
    dummy.position.set(ls.x + Math.sin(t * 1.8 + ls.phase) * 0.55 * (1 - frozenSky), ly, ls.z + Math.cos(t * 1.3 + ls.phase) * 0.45);
    dummy.rotation.set(t * 1.5 + ls.phase, t * 2.1, ls.phase);
    dummy.updateMatrix();
    leafMesh.setMatrixAt(i, dummy.matrix);
  }
  leafMesh.instanceMatrix.needsUpdate = true;

  // 8. Hero Kinematic Timeline (Zero ghosting, zero sliding, expressive faces + active blinks!)
  const blink = isBlinking(t);
  const resetHeroPose = (char) => {
    char.torso.rotation.set(0, 0, 0);
    char.headPivot.rotation.set(0, 0, 0);
    char.leftArm.hip.rotation.set(0, 0, 0); char.leftArm.elbow.rotation.set(0, 0, 0);
    char.rightArm.hip.rotation.set(0, 0, 0); char.rightArm.elbow.rotation.set(0, 0, 0);
    char.leftLeg.hip.rotation.set(0, 0, 0); char.leftLeg.elbow.rotation.set(0, 0, 0);
    char.rightLeg.hip.rotation.set(0, 0, 0); char.rightLeg.elbow.rotation.set(0, 0, 0);
  };
  resetHeroPose(hero);
  let heroMood = "cheerful_open";

  if (t < 8.9) {
    // Casual walk up to cafe table looking at leaves/clocktower
    const uW = smoothstep(0.0, 7.6, t);
    hero.root.position.set(lerp(-1.2, -1.6, uW), 0, lerp(12.2, 9.8, uW));
    hero.root.rotation.set(0, lerp(Math.PI, -Math.PI * 0.35, smoothstep(5.2, 7.8, t)), 0);
    const walkAmp = (1 - smoothstep(7.2, 8.2, t)) * 0.52;
    const wph = t * 5.2;
    hero.leftLeg.hip.rotation.x = Math.sin(wph) * walkAmp;
    hero.rightLeg.hip.rotation.x = -Math.sin(wph) * walkAmp;
    hero.leftArm.hip.rotation.x = -Math.sin(wph) * walkAmp * 0.75;
    hero.rightArm.hip.rotation.x = Math.sin(wph) * walkAmp * 0.75;
    hero.headPivot.rotation.x = 0.25 * smoothstep(3.2, 5.2, t);
    heroMood = t < 3.6 ? "cheerful_open" : "mild_gasp";
  } else if (t < 23.4) {
    // Amazed 3/4 pose beside floating coffee mug (8.9-19.5s), then running to grab awning rope!
    const uRun = smoothstep(19.5, 23.4, t);
    hero.root.position.set(lerp(-1.55, -5.1, uRun), lerp(0, 0.25, uRun), lerp(9.7, 10.6, uRun));
    hero.root.rotation.set(0, lerp(-0.58, -Math.PI * 0.85, uRun), 0);
    const runPh = t * 9.5;
    hero.leftLeg.hip.rotation.x = Math.sin(runPh) * 0.85 * uRun;
    hero.rightLeg.hip.rotation.x = -Math.sin(runPh) * 0.85 * uRun;
    hero.headPivot.rotation.x = 0.22;
    hero.headPivot.rotation.y = lerp(-0.28, 0.0, uRun);
    heroMood = t < 15.0 ? "mild_gasp" : "anxious_squiggle";
  } else if (t < 31.2) {
    // Grabbing awning rope, billowing horizontally in upward gale cleanly below awning!
    const uHang = smoothstep(23.4, 24.4, t);
    hero.root.position.set(-5.1 + Math.sin(t * 2.5) * 0.14, lerp(0.15, 0.55, uHang), 10.6);
    hero.root.rotation.set(-0.56 * uHang + Math.sin(t * 3.1) * 0.10, -0.25, 0.12);
    hero.rightArm.hip.rotation.set(-2.7, 0, -0.15);
    hero.leftArm.hip.rotation.set(-0.8 + Math.sin(t * 4) * 0.2, 0, 0.65);
    hero.leftLeg.hip.rotation.x = 0.35 + Math.sin(t * 7.5) * 0.45;
    hero.rightLeg.hip.rotation.x = 0.35 - Math.sin(t * 7.5) * 0.45;
    ropePivot.rotation.z = Math.sin(t * 2.8) * 0.22;
    heroMood = "extreme_scream";
  } else if (t < 39.8) {
    // Looking & pointing past clocktower roof toward hovering golden second sun!
    hero.root.position.set(-3.4, 4.2 + Math.sin(t * 1.4) * 0.35, 4.5);
    hero.root.rotation.set(-0.22, Math.PI * 0.92, 0.08);
    hero.headPivot.rotation.x = 0.55;
    hero.rightArm.hip.rotation.set(-2.1, 0, 0.1);
    hero.leftLeg.hip.rotation.x = Math.sin(t * 2.2) * 0.25;
    hero.rightLeg.hip.rotation.x = -Math.sin(t * 2.2) * 0.25;
    heroMood = "mild_gasp";
  } else if (t < 43.85) {
    // Action leap off floating hay cart -> midair lunge -> double-fist slam onto golden pendulum!
    const uLeap = smoothstep(39.8, 43.65, t);
    const arcY = Math.sin(uLeap * Math.PI) * 3.4;
    hero.root.position.set(lerp(1.4, 0.0, uLeap), lerp(14.5, 16.2, uLeap) + arcY, lerp(-1.5, -3.5, uLeap));
    hero.root.rotation.set(-0.75 * Math.sin(uLeap * Math.PI), Math.PI, 0);
    hero.leftArm.hip.rotation.set(-2.5, 0, 0.25);
    hero.rightArm.hip.rotation.set(-2.5, 0, -0.25);
    hero.leftLeg.hip.rotation.x = 0.55;
    hero.rightLeg.hip.rotation.x = -0.35;
    heroMood = "extreme_scream";
  } else if (t < 46.45) {
    // 1s Click freeze!
    hero.root.position.set(0.0, 16.2, -3.5);
    hero.root.rotation.set(-0.25, Math.PI, 0);
    hero.leftArm.hip.rotation.set(-2.2, 0, 0.2);
    hero.rightArm.hip.rotation.set(-2.2, 0, -0.2);
    heroMood = "mild_gasp";
  } else if (t < 51.65) {
    // Tumble fall toward soft hay bales!
    const uFall = easeInCubic(smoothstep(46.45, 51.65, t));
    hero.root.position.set(lerp(0.0, -1.0, uFall), lerp(16.2, 1.35, uFall), lerp(-3.5, 5.5, uFall));
    hero.root.rotation.set(uFall * 2.4, Math.PI * 0.4, 0);
    hero.leftArm.hip.rotation.set(-1.8, 0, 0.8);
    hero.rightArm.hip.rotation.set(-1.8, 0, -0.8);
    heroMood = "extreme_scream";
  } else if (t < 54.65) {
    // Bounce safely off hay bales and cheer!
    const bounce = Math.abs(Math.sin(Math.max(0, t - 51.65) * 4.5)) * Math.exp(-(t - 51.65) * 1.4) * 0.8;
    hero.root.position.set(-1.0, 0.95 + bounce, 5.5);
    hero.root.rotation.set(0, 0.2, 0);
    hero.leftArm.hip.rotation.set(-2.8 + Math.sin(t * 9) * 0.25, 0, 0.35);
    hero.rightArm.hip.rotation.set(-2.8 - Math.sin(t * 9) * 0.25, 0, -0.35);
    heroMood = "cheerful_open";
  } else {
    // Stunned turn watching the entire North Mountain behind town rise!
    hero.root.position.set(-1.0, 0.0, 6.2);
    hero.root.rotation.set(0, lerp(0.2, Math.PI * 0.95, smoothstep(54.8, 56.2, t)), 0);
    hero.headPivot.rotation.x = 0.42 * smoothstep(55.4, 57.0, t);
    heroMood = "mild_gasp";
  }
  hero.faceRig.draw(blink ? "blink_shut" : heroMood);
  if (hero.cShadow) {
    const hGround = Math.max(0, hero.root.position.y);
    hero.cShadow.visible = hGround < 3.5;
    hero.cShadow.position.y = -hGround / 0.54 + 0.03;
    hero.cShadow.material.opacity = 0.46 * Math.max(0, 1 - hGround / 3.5);
  }

  // 9. Villagers (Clinging to fences/shutters 20-26s -> Cheering around hay 52-54.6s -> Staring at mountain 56-59s)
  const vList = [
    { char: baker, fx: -9.2, fz: 6.2, fy: 0.9, rx: 0, h: 1.0 },
    { char: villagerA, fx: -9.2, fz: 9.8, fy: 1.1, rx: 0.4, h: 1.0 },
    { char: villagerB, fx: 9.4, fz: 11.2, fy: 1.0, rx: -0.3, h: 1.0 }
  ];
  vList.forEach((v, idx) => {
    resetHeroPose(v.char);
    const cling = smoothstep(16.5, 20.5, t) * (1 - smoothstep(26.5, 28.0, t));
    const floatH = smoothstep(27.0, 39.5, t) * (1 - easeInCubic(smoothstep(46.4, 49.0, t)));
    if (t < 49.5) {
      v.char.root.position.set(v.fx, v.fy * cling + floatH * (8.5 + idx * 1.8), v.fz);
      v.char.root.rotation.set(-0.85 * cling - 0.5 * floatH, v.rx, 0);
      v.char.leftArm.hip.rotation.set(-2.4 * cling, 0, 0);
      v.char.rightArm.hip.rotation.set(-2.4 * cling, 0, 0);
      v.char.leftLeg.hip.rotation.x = Math.sin(t * 9.0 + idx) * 0.65 * (cling + floatH);
      v.char.rightLeg.hip.rotation.x = -Math.sin(t * 9.0 + idx) * 0.65 * (cling + floatH);
      v.char.faceRig.draw(blink ? "blink_shut" : (t < 14 ? "cheerful_open" : "extreme_scream"));
    } else if (t < 54.65) {
      const side = idx === 0 ? -3.0 : idx === 1 ? 1.4 : -0.6;
      const zpos = idx === 0 ? 7.0 : idx === 1 ? 7.2 : 8.4;
      v.char.root.position.set(side, 0.0, zpos);
      v.char.root.rotation.set(0, side * -0.25, 0);
      v.char.leftArm.hip.rotation.set(-2.7 + Math.sin(t * 8 + idx) * 0.2, 0, 0.3);
      v.char.rightArm.hip.rotation.set(-2.7 - Math.sin(t * 8 + idx) * 0.2, 0, -0.3);
      v.char.faceRig.draw(blink ? "blink_shut" : "cheerful_open");
    } else {
      const side = idx === 0 ? -3.4 : idx === 1 ? 1.8 : 0.4;
      v.char.root.position.set(side, 0.0, 7.6);
      v.char.root.rotation.set(0, Math.PI, 0);
      v.char.headPivot.rotation.x = 0.45;
      v.char.faceRig.draw(blink ? "blink_shut" : "mild_gasp");
    }
  });

  // 10. 12:01 Climax: Whole Mountain Behind Town Rises into the Sky!
  const mtRise = easeInCubic(smoothstep(55.6, 59.2, t)) * 18.5;
  northMountain.position.set(Math.sin(t * 28.0) * 0.28 * smoothstep(55.6, 57.0, t), mtRise, -68);
  northMountain.rotation.z = smoothstep(55.6, 59.2, t) * 0.045;
  for (const r of mountainRocks) {
    r.mesh.visible = t > 55.6;
    if (r.mesh.visible) {
      const dt = t - 55.6;
      r.mesh.position.set(r.bx, dt * 3.8 * r.rate, r.bz);
      r.mesh.rotation.set(dt * r.spin, dt * 0.7, 0);
    }
  }

  // 11. Update Camera & Texel-Snapped Shadows
  const { targetX, targetZ } = evaluateCamera(t);
  updateDynamicShadows(keySun, targetX, targetZ, 24);
  post.composer.render();
}

let _lastRenderedT = -1;
function safeEvaluate(t) {
  const clamped = Math.max(0, Math.min(DUR, t));
  if (Math.abs(clamped - _lastRenderedT) < 1e-6) return;
  _lastRenderedT = clamped;
  evaluateAt(clamped);
}

// ---------------------------------------------------------------------------
// 9. HyperFrames Timeline Contract
// ---------------------------------------------------------------------------
window.__timelines = window.__timelines || {};
const state = { t: 0 };
const tl = gsap.timeline({ paused: true, onUpdate: () => safeEvaluate(state.t) });
tl.to(state, { t: DUR, duration: DUR, ease: "none" }, 0);
window.__timelines["scene-3d"] = tl;

window.addEventListener("hf-seek", (e) => {
  const sec = Number(e?.detail?.time ?? 0);
  state.t = Math.max(0, Math.min(DUR, sec));
  safeEvaluate(state.t);
});

safeEvaluate(0);
