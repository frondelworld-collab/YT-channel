import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.181.2/+esm";

const W = 1080;
const H = 1440;
const DUR = 20.0;

const canvas = document.getElementById("three-layer");
const whipEl = document.getElementById("whip-blur");

const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" });
renderer.setSize(W, H, false);
renderer.setPixelRatio(1);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.15;

const scene = new THREE.Scene();
const fogColor = new THREE.Color(0x0b1018);
scene.background = fogColor;
scene.fog = new THREE.FogExp2(0x0b1018, 0.022);

const camera = new THREE.PerspectiveCamera(48, W / H, 0.1, 300);

// Muted Nocturnal Station Lighting + Warm Hero Front Fill
const hemi = new THREE.HemisphereLight(0x88b4cc, 0x161a24, 0.95);
scene.add(hemi);

const stationKey = new THREE.DirectionalLight(0xcbe8f6, 1.35);
stationKey.position.set(8, 22, 16);
stationKey.castShadow = true;
stationKey.shadow.mapSize.set(1024, 1024);
scene.add(stationKey);

const frontFill = new THREE.DirectionalLight(0xffe6cc, 0.65);
frontFill.position.set(0, 5, 16);
scene.add(frontFill);

// Procedural Subway Tile, Safety Strip & Wall Textures
function makeTileTex(bgHex, lineHex, cols, rows, rx, ry) {
  const c = document.createElement("canvas");
  c.width = 256; c.height = 256;
  const ctx = c.getContext("2d");
  ctx.fillStyle = bgHex;
  ctx.fillRect(0, 0, 256, 256);
  ctx.strokeStyle = lineHex;
  ctx.lineWidth = 3;
  const cw = 256 / cols, ch = 256 / rows;
  for (let i = 0; i <= cols; i++) { ctx.beginPath(); ctx.moveTo(i * cw, 0); ctx.lineTo(i * cw, 256); ctx.stroke(); }
  for (let j = 0; j <= rows; j++) { ctx.beginPath(); ctx.moveTo(0, j * ch); ctx.lineTo(256, j * ch); ctx.stroke(); }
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
  ctx.fillStyle = "#e6c319";
  ctx.fillRect(0, 0, 128, 128);
  ctx.fillStyle = "#c99f08";
  for (let y = 12; y < 128; y += 24) {
    for (let x = 12; x < 128; x += 24) {
      ctx.beginPath(); ctx.arc(x, y, 5, 0, Math.PI * 2); ctx.fill();
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping; tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(45, 1);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// 1. 3D Subway Platform & Sunken Track Pit
const platformFloor = new THREE.Mesh(
  new THREE.BoxGeometry(110, 1.6, 18),
  new THREE.MeshStandardMaterial({ map: makeTileTex("#2b323f", "#181d26", 4, 4, 18, 4), roughness: 0.72 })
);
platformFloor.position.set(0, -0.8, 6.0);
platformFloor.receiveShadow = true;
scene.add(platformFloor);

// Tactile yellow warning strip at platform edge (z = -2.65)
const yellowEdge = new THREE.Mesh(
  new THREE.BoxGeometry(110, 0.06, 0.8),
  new THREE.MeshStandardMaterial({ map: makeYellowTactileTex(), roughness: 0.55 })
);
yellowEdge.position.set(0, 0.03, -2.55);
yellowEdge.receiveShadow = true;
scene.add(yellowEdge);

// Track bed & steel rails (z = -6.0)
const trackPit = new THREE.Mesh(
  new THREE.PlaneGeometry(140, 8),
  new THREE.MeshStandardMaterial({ color: 0x0f1218, roughness: 0.96 })
);
trackPit.rotation.x = -Math.PI / 2;
trackPit.position.set(0, -1.6, -6.5);
scene.add(trackPit);

const steelMat = new THREE.MeshStandardMaterial({ color: 0x7c8696, metalness: 0.82, roughness: 0.28 });
for (const rz of [-4.6, -7.8]) {
  const rail = new THREE.Mesh(new THREE.BoxGeometry(140, 0.16, 0.18), steelMat);
  rail.position.set(0, -1.48, rz);
  scene.add(rail);
}
const sleeperMat = new THREE.MeshStandardMaterial({ color: 0x261d17, roughness: 0.92 });
for (let sx = -55; sx <= 55; sx += 2.2) {
  const sleeper = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.14, 4.2), sleeperMat);
  sleeper.position.set(sx, -1.55, -6.2);
  scene.add(sleeper);
}

// Back Tiled Platform Wall + Tunnel Arch + Ceiling (behind z=15.0 so camera stays inside concourse)
const backWall = new THREE.Mesh(
  new THREE.BoxGeometry(120, 12, 0.8),
  new THREE.MeshStandardMaterial({ map: makeTileTex("#232934", "#151922", 6, 4, 20, 3), roughness: 0.78 })
);
backWall.position.set(0, 5.5, 15.0);
backWall.receiveShadow = true;
scene.add(backWall);

// Emerald metro accent band on back wall
const tealBand = new THREE.Mesh(
  new THREE.BoxGeometry(120, 0.55, 0.85),
  new THREE.MeshStandardMaterial({ color: 0x167a6e, roughness: 0.6 })
);
tealBand.position.set(0, 4.8, 14.98);
scene.add(tealBand);

const trackWall = new THREE.Mesh(
  new THREE.BoxGeometry(120, 13, 0.8),
  new THREE.MeshStandardMaterial({ color: 0x12161f, roughness: 0.95 })
);
trackWall.position.set(0, 4.5, -10.5);
scene.add(trackWall);

const ceiling = new THREE.Mesh(
  new THREE.BoxGeometry(120, 0.6, 28),
  new THREE.MeshStandardMaterial({ color: 0x141922, roughness: 0.9 })
);
ceiling.position.set(0, 10.6, 2.0);
scene.add(ceiling);

// Steel I-Beam Columns (kept clear of center x=0 camera sightline) & Overhead Fluorescent Strip Lights
const colMat = new THREE.MeshStandardMaterial({ color: 0x2f3745, metalness: 0.5, roughness: 0.5 });
const fluoMats = [];
for (const x of [-24, -10, 10, 24]) {
  const col = new THREE.Mesh(new THREE.BoxGeometry(0.9, 10.5, 0.9), colMat);
  col.position.set(x, 5.2, 5.8);
  col.castShadow = true;
  scene.add(col);
}
for (let x = -24; x <= 24; x += 12) {
  const fm = new THREE.MeshStandardMaterial({ color: 0xdff2ff, emissive: 0xcbe8ff, emissiveIntensity: 1.5 });
  fluoMats.push(fm);
  const strip = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.16, 0.35), fm);
  strip.position.set(x, 10.1, 1.8);
  scene.add(strip);
}

// Illuminated Hanging Station Sign ("PLATFORM 0 · MIDNIGHT")
function makeSignTex(text, sub) {
  const c = document.createElement("canvas");
  c.width = 512; c.height = 128;
  const ctx = c.getContext("2d");
  ctx.fillStyle = "#0e131b";
  ctx.fillRect(0, 0, 512, 128);
  ctx.strokeStyle = "#22e58a";
  ctx.lineWidth = 6;
  ctx.strokeRect(6, 6, 500, 116);
  ctx.fillStyle = "#22e58a";
  ctx.font = "900 44px Montserrat, Arial, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText(text, 256, 62);
  ctx.fillStyle = "#e6edf7";
  ctx.font = "700 28px Montserrat, Arial, sans-serif";
  ctx.fillText(sub, 256, 102);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}
const signBox = new THREE.Mesh(
  new THREE.BoxGeometry(4.8, 1.2, 0.28),
  [colMat, colMat, colMat, colMat, new THREE.MeshBasicMaterial({ map: makeSignTex("PLATFORM 0", "00:00 MIDNIGHT") }), colMat]
);
signBox.position.set(-2.4, 6.2, 1.8);
scene.add(signBox);

// Platform Bench
const bench = new THREE.Group();
const benchSeat = new THREE.Mesh(new THREE.BoxGeometry(4.6, 0.25, 1.3), new THREE.MeshStandardMaterial({ color: 0x3b4454, metalness: 0.4, roughness: 0.6 }));
benchSeat.position.y = 1.1; bench.add(benchSeat);
for (const bx of [-1.8, 1.8]) {
  const leg = new THREE.Mesh(new THREE.BoxGeometry(0.25, 1.1, 1.1), colMat);
  leg.position.set(bx, 0.55, 0); bench.add(leg);
}
bench.position.set(5.5, 0, 6.2);
scene.add(bench);

// 2. Arriving Multi-Part 3D Midnight Subway Train Car
const trainGroup = new THREE.Group();
const carSteel = new THREE.MeshStandardMaterial({ color: 0x262d3a, metalness: 0.65, roughness: 0.35 });
const carCrimson = new THREE.MeshStandardMaterial({ color: 0x9c1e2a, roughness: 0.45 });
const interiorFloorMat = new THREE.MeshStandardMaterial({ color: 0x333944, roughness: 0.8 });
const interiorWallMat = new THREE.MeshStandardMaterial({ color: 0xc2bcb0, roughness: 0.75 });
const warmCabinMat = new THREE.MeshStandardMaterial({ color: 0xfce4b4, emissive: 0xffd28a, emissiveIntensity: 1.6 });

// Cabin length 44 studs along X, positioned on tracks at z = -6.2, floor level at y = 0.05
const cLen = 44, cW = 5.4, cH = 5.8;
const floorSlab = new THREE.Mesh(new THREE.BoxGeometry(cLen, 0.3, cW), interiorFloorMat);
floorSlab.position.y = -0.15;
trainGroup.add(floorSlab);
const roofSlab = new THREE.Mesh(new THREE.BoxGeometry(cLen, 0.4, cW), carSteel);
roofSlab.position.y = cH;
trainGroup.add(roofSlab);
const farSideWall = new THREE.Mesh(new THREE.BoxGeometry(cLen, cH, 0.25), interiorWallMat);
farSideWall.position.set(0, cH / 2, -cW / 2 + 0.12);
trainGroup.add(farSideWall);

// Front & back bulkheads + black driver windshield ("No driver sits up front")
const frontFace = new THREE.Mesh(new THREE.BoxGeometry(0.35, cH, cW), carSteel);
frontFace.position.set(cLen / 2 - 0.18, cH / 2, 0);
trainGroup.add(frontFace);
const backFace = new THREE.Mesh(new THREE.BoxGeometry(0.35, cH, cW), carSteel);
backFace.position.set(-cLen / 2 + 0.18, cH / 2, 0);
trainGroup.add(backFace);

const driverGlass = new THREE.Mesh(
  new THREE.BoxGeometry(0.4, 2.2, 3.6),
  new THREE.MeshStandardMaterial({ color: 0x05070a, metalness: 0.9, roughness: 0.1 })
);
driverGlass.position.set(cLen / 2 - 0.16, 3.4, 0);
trainGroup.add(driverGlass);

// Blinding Twin Train Headlights + Volumetric Cone Light
const headLightMat = new THREE.MeshBasicMaterial({ color: 0xfff2cf });
for (const hz of [-1.5, 1.5]) {
  const lamp = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.38, 0.2, 12), headLightMat);
  lamp.rotation.z = Math.PI / 2;
  lamp.position.set(cLen / 2 + 0.04, 1.1, hz);
  trainGroup.add(lamp);
}
const trainBeamLight = new THREE.PointLight(0xffe7b8, 0, 48, 1.6);
trainBeamLight.position.set(cLen / 2 + 2.5, 1.6, 0);
trainGroup.add(trainBeamLight);

// Near Side Wall Segments with Central Open Doorway [-2.5 .. +2.5] + Window #9 [-12.5 .. -5.5]
function addNearWallPanel(x0, x1, y0, y1, mat) {
  const w = x1 - x0, h = y1 - y0;
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.25), mat);
  m.position.set((x0 + x1) / 2, (y0 + y1) / 2, cW / 2 - 0.12);
  trainGroup.add(m);
}
addNearWallPanel(-22, -2.5, 0, 2.1, carSteel);      // lower wall left of door
addNearWallPanel(-22, -2.5, 4.7, cH, carSteel);     // upper header left
addNearWallPanel(-22, -12.5, 2.1, 4.7, carSteel);   // far rear pillar
addNearWallPanel(-5.5, -2.5, 2.1, 4.7, carSteel);   // wider door pocket left (clears Seat 9!)
addNearWallPanel(2.5, 22, 0, 2.1, carSteel);        // lower wall right of door
addNearWallPanel(2.5, 22, 4.7, cH, carSteel);       // upper header right
addNearWallPanel(2.5, 4.5, 2.1, 4.7, carSteel);     // door post right
addNearWallPanel(11.5, 22, 2.1, 4.7, carSteel);     // front right body

// Crimson transit belt
const stripeLeft = new THREE.Mesh(new THREE.BoxGeometry(19.5, 0.35, 0.28), carCrimson);
stripeLeft.position.set(-12.25, 1.85, cW / 2 - 0.11);
trainGroup.add(stripeLeft);
const stripeRight = new THREE.Mesh(new THREE.BoxGeometry(19.5, 0.35, 0.28), carCrimson);
stripeRight.position.set(12.25, 1.85, cW / 2 - 0.11);
trainGroup.add(stripeRight);

// Reflective Black Smoked Glass on Seat 9 Window (x = -12.5 .. -5.5 centered at -9.0)
const seat9GlassMat = new THREE.MeshStandardMaterial({
  color: 0x070a10,
  metalness: 0.92,
  roughness: 0.08,
  transparent: true,
  opacity: 0.45
});
const seat9Glass = new THREE.Mesh(new THREE.BoxGeometry(7.0, 2.6, 0.08), seat9GlassMat);
seat9Glass.position.set(-9.0, 3.4, cW / 2 - 0.12);
trainGroup.add(seat9Glass);

// Glowing "SEAT 9 RESERVED" Window Plate above Seat 9
const seatBadge = new THREE.Mesh(
  new THREE.BoxGeometry(1.1, 0.52, 0.14),
  new THREE.MeshBasicMaterial({ map: makeSignTex("SEAT 9", "RESERVED") })
);
seatBadge.position.set(-9.0, 4.9, cW / 2 - 0.05);
trainGroup.add(seatBadge);

// Sliding Steel Doors (Open x = ±4.5, Closed x = ±1.25)
const doorLeft = new THREE.Mesh(new THREE.BoxGeometry(2.5, 4.8, 0.22), carSteel);
doorLeft.position.set(-1.25, 2.4, cW / 2 - 0.22);
trainGroup.add(doorLeft);
const doorRight = new THREE.Mesh(new THREE.BoxGeometry(2.5, 4.8, 0.22), carSteel);
doorRight.position.set(1.25, 2.4, cW / 2 - 0.22);
trainGroup.add(doorRight);

// Warm Cabin Seats + Overhead Hanging Hand Straps + Cabin Interior Light
const benchSeatMat = new THREE.MeshStandardMaterial({ color: 0x73322c, roughness: 0.8 });
const innerBench = new THREE.Mesh(new THREE.BoxGeometry(36, 0.9, 1.4), benchSeatMat);
innerBench.position.set(0, 0.45, -1.65);
trainGroup.add(innerBench);

const handStraps = [];
for (let hx = -14; hx <= 14; hx += 3.5) {
  const strap = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.9, 6), colMat);
  strap.position.set(hx, 4.85, 0.4);
  trainGroup.add(strap);
  handStraps.push(strap);
}
const cabinStrip = new THREE.Mesh(new THREE.BoxGeometry(38, 0.16, 0.6), warmCabinMat);
cabinStrip.position.set(0, 5.6, 0);
trainGroup.add(cabinStrip);
const cabinLight = new THREE.PointLight(0xffdfb0, 2.4, 24, 1.4);
cabinLight.position.set(-4.0, 4.6, 0);
trainGroup.add(cabinLight);

trainGroup.position.set(-68, 0.05, -6.2);
scene.add(trainGroup);

// 3. Dynamic 2D Curved Canvas Face-Decal System (with eyebrows & blinks)
function createFaceRig() {
  const fc = document.createElement("canvas");
  fc.width = 256; fc.height = 256;
  const ctx = fc.getContext("2d");
  const tex = new THREE.CanvasTexture(fc);
  tex.colorSpace = THREE.SRGBColorSpace;
  let last = "";

  function draw(state) {
    if (state === last) return;
    last = state;
    ctx.clearRect(0, 0, 256, 256);

    const drawBrows = (mood) => {
      ctx.strokeStyle = "#111111"; ctx.lineWidth = 8; ctx.lineCap = "round";
      if (mood === "fear" || mood === "scream") {
        ctx.beginPath(); ctx.moveTo(52, 66); ctx.quadraticCurveTo(80, 48, 106, 62); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(150, 62); ctx.quadraticCurveTo(176, 48, 204, 66); ctx.stroke();
      } else if (mood === "grin") {
        ctx.beginPath(); ctx.moveTo(52, 58); ctx.lineTo(106, 74); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(204, 58); ctx.lineTo(150, 74); ctx.stroke();
      } else {
        ctx.beginPath(); ctx.moveTo(54, 62); ctx.quadraticCurveTo(82, 54, 104, 64); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(152, 64); ctx.quadraticCurveTo(174, 54, 202, 62); ctx.stroke();
      }
    };
    const eyes = (pupil = 1.0) => {
      for (const ex of [82, 174]) {
        ctx.fillStyle = "#ffffff"; ctx.strokeStyle = "#111111"; ctx.lineWidth = 8;
        ctx.beginPath(); ctx.arc(ex, 108, 28, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.fillStyle = "#111111"; ctx.beginPath(); ctx.arc(ex, 108, 13 * pupil, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = "#ffffff"; ctx.beginPath(); ctx.arc(ex - 5, 101, 4.5, 0, Math.PI * 2); ctx.fill();
      }
    };

    if (state === "blink_shut") {
      drawBrows("fear");
      ctx.strokeStyle = "#111111"; ctx.lineWidth = 9; ctx.lineCap = "round";
      for (const ex of [82, 174]) { ctx.beginPath(); ctx.arc(ex, 108, 22, 0.15 * Math.PI, 0.85 * Math.PI); ctx.stroke(); }
    } else if (state === "cheerful_open") {
      drawBrows("calm");
      eyes(1.0);
      ctx.strokeStyle = "#111111"; ctx.lineWidth = 8; ctx.lineCap = "round";
      ctx.beginPath(); ctx.arc(128, 166, 26, 0.15 * Math.PI, 0.85 * Math.PI); ctx.stroke();
    } else if (state === "sinister_grin") {
      drawBrows("grin");
      eyes(0.45);
      // Uncanny wide toothy smile for Seat 9 Doppelganger
      ctx.fillStyle = "#ffffff"; ctx.strokeStyle = "#111111"; ctx.lineWidth = 8;
      ctx.beginPath(); ctx.arc(128, 162, 40, 0.05 * Math.PI, 0.95 * Math.PI); ctx.closePath(); ctx.fill(); ctx.stroke();
    } else if (state === "extreme_scream") {
      drawBrows("scream");
      eyes(0.55);
      ctx.fillStyle = "#5c1414"; ctx.strokeStyle = "#111111"; ctx.lineWidth = 8;
      ctx.beginPath(); ctx.ellipse(128, 182, 30, 40, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = "#eb7a8d"; ctx.beginPath(); ctx.ellipse(128, 202, 21, 15, 0, 0, Math.PI * 2); ctx.fill();
    } else {
      // anxious_squiggle default
      drawBrows("fear");
      eyes(1.0);
      ctx.strokeStyle = "#111111"; ctx.lineWidth = 8; ctx.lineCap = "round";
      ctx.beginPath(); ctx.moveTo(92, 178);
      ctx.quadraticCurveTo(106, 166, 120, 178);
      ctx.quadraticCurveTo(134, 190, 148, 178);
      ctx.quadraticCurveTo(160, 168, 168, 178);
      ctx.stroke();
    }
    tex.needsUpdate = true;
  }
  return { tex, draw };
}

// 4. New Topic Character Creation System (14-Part Courier Hybrid Rig w/ Cap, Neon Headphones, Bag & Smartphone)
function buildCourierRig(isDoppelganger = false) {
  const root = new THREE.Group();
  const faceRig = createFaceRig();

  const skinMat = new THREE.MeshStandardMaterial({
    color: 0xfce4b4,
    emissive: 0x3b2c1a,
    emissiveIntensity: isDoppelganger ? 0.35 : 0.25,
    roughness: 0.40
  });
  const parkaMat = new THREE.MeshStandardMaterial({ color: 0x0cfc0c, roughness: 0.46 });
  const pantsMat = new THREE.MeshStandardMaterial({ color: 0x1e223a, roughness: 0.65 });
  const darkTrimMat = new THREE.MeshStandardMaterial({ color: 0x161922, roughness: 0.55 });
  const yellowBagMat = new THREE.MeshStandardMaterial({ color: 0xffe020, roughness: 0.45 });
  const neonEarMat = new THREE.MeshBasicMaterial({ color: 0x00f0ff });

  // Torso (Root y=3.0 so feet touch y=0.0)
  const torso = new THREE.Mesh(new THREE.BoxGeometry(2.0, 2.0, 1.0), parkaMat);
  torso.position.y = 3.0; torso.castShadow = true;
  root.add(torso);

  // Courier zipper & hoodie hood ridge
  const zip = new THREE.Mesh(new THREE.BoxGeometry(0.10, 1.9, 1.03), darkTrimMat);
  torso.add(zip);
  const strap = new THREE.Mesh(new THREE.BoxGeometry(2.45, 0.18, 1.08), darkTrimMat);
  strap.rotation.z = -0.78;
  torso.add(strap);
  const courierPack = new THREE.Mesh(new THREE.BoxGeometry(1.4, 1.4, 0.55), yellowBagMat);
  courierPack.position.set(0, 0.1, -0.75);
  torso.add(courierPack);

  // Head + Neck + Curved Cylindrical Face Decal
  const headPivot = new THREE.Group();
  headPivot.position.set(0, 1.0, 0);
  torso.add(headPivot);

  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.36, 0.2, 12), skinMat);
  neck.position.y = 0.05;
  headPivot.add(neck);

  const headCyl = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.62, 1.15, 24), skinMat);
  headCyl.position.y = 0.62; headCyl.castShadow = true;
  headPivot.add(headCyl);

  const headCrown = new THREE.Mesh(new THREE.CylinderGeometry(0.50, 0.62, 0.10, 24), skinMat);
  headCrown.position.y = 1.24;
  headPivot.add(headCrown);

  const faceArc = new THREE.Mesh(
    new THREE.CylinderGeometry(0.628, 0.628, 0.94, 24, 1, true, -0.82, 1.64),
    new THREE.MeshBasicMaterial({ map: faceRig.tex, transparent: true })
  );
  faceArc.position.y = 0.62;
  headPivot.add(faceArc);

  // 3D Courier Baseball Cap + Forehead Hair Bangs + Glowing Neon Headphones
  const capCrown = new THREE.Mesh(new THREE.BoxGeometry(1.32, 0.44, 1.32), darkTrimMat);
  capCrown.position.set(0, 1.12, -0.02);
  headPivot.add(capCrown);
  const capBrim = new THREE.Mesh(new THREE.BoxGeometry(1.30, 0.10, 0.70), yellowBagMat);
  capBrim.position.set(0, 0.95, 0.72);
  headPivot.add(capBrim);
  for (let i = -2; i <= 2; i++) {
    const bang = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.34, 4), new THREE.MeshStandardMaterial({ color: 0x1a1512, roughness: 0.7 }));
    bang.position.set(i * 0.22, 0.88, 0.60);
    bang.rotation.x = Math.PI - 0.15;
    headPivot.add(bang);
  }
  const phoneBand = new THREE.Mesh(new THREE.BoxGeometry(1.52, 0.16, 0.28), darkTrimMat);
  phoneBand.position.set(0, 1.38, 0);
  headPivot.add(phoneBand);
  for (const hx of [-0.72, 0.72]) {
    const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.18, 12), darkTrimMat);
    cup.rotation.z = Math.PI / 2;
    cup.position.set(hx, 0.68, 0);
    headPivot.add(cup);
    const ring = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.20, 12), neonEarMat);
    ring.rotation.z = Math.PI / 2;
    ring.position.set(hx, 0.68, 0);
    headPivot.add(ring);
  }

  // True 14-Part Hybrid 3-Segment Limbs
  function makeLimb(px, py, isArm) {
    const hip = new THREE.Group();
    hip.position.set(px, py, 0);
    torso.add(hip);
    const w = isArm ? 0.98 : 0.96;
    const hUpper = 0.88, hLower = isArm ? 0.78 : 0.82, hEnd = isArm ? 0.32 : 0.28;
    const uMat = isArm ? parkaMat : pantsMat;
    const lMat = isArm ? skinMat : pantsMat;

    const u = new THREE.Mesh(new THREE.BoxGeometry(w, hUpper, w), uMat);
    u.position.y = isArm ? -0.12 : -0.44; u.castShadow = true; hip.add(u);

    const elbow = new THREE.Group();
    elbow.position.set(0, isArm ? -0.56 : -0.88, 0); hip.add(elbow);
    const l = new THREE.Mesh(new THREE.BoxGeometry(w * 0.98, hLower, w * 0.98), lMat);
    l.position.y = -hLower / 2; l.castShadow = true; elbow.add(l);

    const wrist = new THREE.Group();
    wrist.position.set(0, -hLower, 0); elbow.add(wrist);
    const end = new THREE.Mesh(new THREE.BoxGeometry(w * 0.96, hEnd, isArm ? w * 0.96 : 1.04), lMat);
    end.position.y = -hEnd / 2; end.castShadow = true; wrist.add(end);
    return { upper: hip, lower: elbow, end: wrist };
  }

  const rig = {
    root, torso, headPivot, faceRig,
    armL: makeLimb(-1.5, 0.56, true),
    armR: makeLimb(1.5, 0.56, true),
    legL: makeLimb(-0.5, -1.0, false),
    legR: makeLimb(0.5, -1.0, false),
    phoneScreenMat: null
  };

  if (!isDoppelganger) {
    // Smartphone held in RightHand (glows cyan until 7.4s "phone died right at midnight")
    const phoneBody = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.08, 0.72), darkTrimMat);
    phoneBody.position.set(0, -0.22, 0.35);
    rig.armR.end.add(phoneBody);
    rig.phoneScreenMat = new THREE.MeshStandardMaterial({ color: 0x00e5ff, emissive: 0x00e5ff, emissiveIntensity: 2.0 });
    const phoneScreen = new THREE.Mesh(new THREE.PlaneGeometry(0.36, 0.62), rig.phoneScreenMat);
    phoneScreen.rotation.x = -Math.PI / 2;
    phoneScreen.position.y = 0.045;
    phoneBody.add(phoneScreen);
  }

  return rig;
}

const hero = buildCourierRig(false);
hero.root.position.set(-1.5, 0, 1.5);
scene.add(hero.root);

// Seat-9 Reflection Doppelganger seated inside the arriving train car!
const doppel = buildCourierRig(true);
// Seated pose on inner bench centered at Seat 9 (x = -9.0 inside trainGroup)
doppel.root.position.set(-9.0, 0.35, -1.35);
doppel.legL.upper.rotation.x = -Math.PI / 2;
doppel.legR.upper.rotation.x = -Math.PI / 2;
doppel.legL.lower.rotation.x = Math.PI / 2;
doppel.legR.lower.rotation.x = Math.PI / 2;
doppel.faceRig.draw("sinister_grin");
trainGroup.add(doppel.root);

// Deterministic 60fps Choreographed Frame Function
function renderAt(time) {
  // 1. Station Overhead Flicker when Train Approaches (7.2s - 10.6s)
  for (let i = 0; i < fluoMats.length; i++) {
    let inten = 1.5;
    if (time >= 7.2 && time < 10.8) {
      inten = Math.sin(time * 48 + i * 2.1) > 0.2 ? 1.5 : 0.25;
    } else if (time >= 16.0) {
      // Shift station moody & cold on black-glass realization
      inten = 0.7;
    }
    fluoMats[i].emissiveIntensity = inten;
  }

  // 2. Hero Phone Dies Dead Black at 7.45s
  const phoneAlive = time < 7.45;
  hero.phoneScreenMat.emissiveIntensity = phoneAlive ? 2.0 : 0.0;
  hero.phoneScreenMat.color.setHex(phoneAlive ? 0x00e5ff : 0x080a0f);

  // 3. Train Movement, Braking, Headlights & Sliding Doors
  if (time < 8.5) {
    trainGroup.position.x = -74;
    trainBeamLight.intensity = 0;
  } else if (time < 11.7) {
    // High-speed roar into platform from -74 -> +3.5 with easeOutCubic braking
    const p = (time - 8.5) / 3.2;
    const ease = 1 - Math.pow(1 - p, 3);
    trainGroup.position.x = -74 + ease * 77.5;
    trainBeamLight.intensity = 8.5 * Math.sin(Math.min(1, p * 1.4) * Math.PI * 0.5);
    for (const s of handStraps) s.rotation.z = Math.sin(time * 12) * 0.14 * (1 - p);
  } else {
    trainGroup.position.x = 3.5;
    trainBeamLight.intensity = 1.2;
    for (const s of handStraps) s.rotation.z = Math.sin((time - 11.7) * 5) * 0.08 * Math.exp(-(time - 11.7) * 0.9);
  }

  // Sliding steel doors hiss wide at 11.75-12.7s, begin closing at 19.45-20.0s
  let doorSlide = 0;
  if (time >= 11.75 && time < 12.75) {
    doorSlide = (time - 11.75) / 1.0;
  } else if (time >= 12.75 && time < 19.45) {
    doorSlide = 1.0;
  } else if (time >= 19.45) {
    doorSlide = Math.max(0.18, 1.0 - ((time - 19.45) / 0.55) * 0.82);
  }
  doorLeft.position.x = -1.25 - doorSlide * 2.4;
  doorRight.position.x = 1.25 + doorSlide * 2.4;

  // Warm cabin False Relief (12.5 - 15.8s) -> drops spooky dim crimson-cyan on Black Glass Reveal (>=15.9s)
  if (time >= 15.9) {
    cabinLight.color.setHex(0x8ae8ff);
    cabinLight.intensity = 1.45;
    warmCabinMat.emissive.setHex(0x458ca8);
    warmCabinMat.emissiveIntensity = 0.6;
  } else {
    cabinLight.color.setHex(0xffdfb0);
    cabinLight.intensity = 2.6;
    warmCabinMat.emissive.setHex(0xffd28a);
    warmCabinMat.emissiveIntensity = 1.6;
  }

  // 4. Hero Pose, Walk onto Yellow Line & Face Decals (+ 116ms Active Blinks)
  hero.torso.position.y = 3.0 + Math.sin(time * 4.5) * 0.03;
  if (time < 7.0) {
    // Tense wait checking phone & looking down empty platform
    hero.root.position.set(-1.2 + time * 0.20, 0, 1.8);
    hero.root.rotation.y = 0.22;
    const walk = Math.sin(time * 7.5) * 0.25 * (time < 3.0 ? 1 : 0);
    hero.armL.upper.rotation.x = walk;
    hero.legL.upper.rotation.x = -walk;
    hero.legR.upper.rotation.x = walk;
    hero.armR.upper.rotation.x = -0.82;
    hero.armR.lower.rotation.x = -0.65;
    hero.headPivot.rotation.x = time > 3.2 ? -0.05 : 0.12;
  } else if (time < 12.6) {
    // Holds dying phone cleanly, then turns toward arriving headlights
    hero.root.position.set(0.0, 0, 1.4);
    hero.root.rotation.y = time < 8.6 ? 0.25 : THREE.MathUtils.lerp(0.25, Math.PI * 0.85, Math.min(1, (time - 8.6) / 1.4));
    hero.armR.upper.rotation.x = time < 8.4 ? -0.85 : -0.18;
    hero.armR.lower.rotation.x = time < 8.4 ? -0.65 : -0.22;
    hero.legL.upper.rotation.x = 0; hero.legR.upper.rotation.x = 0;
  } else if (time < 15.6) {
    // Steps onto the yellow line toward open warm doorway
    const stepP = Math.max(0, Math.min(1, (time - 14.1) / 1.2));
    hero.root.position.set(0.4 + stepP * 1.1, 0, 1.2 - stepP * 3.1);
    hero.root.rotation.y = Math.PI * 0.88;
    const st = stepP > 0 && stepP < 1 ? Math.sin(stepP * Math.PI * 4) * 0.45 : 0;
    hero.legL.upper.rotation.x = st; hero.legR.upper.rotation.x = -st;
    hero.armL.upper.rotation.x = -st * 0.7; hero.armR.upper.rotation.x = st * 0.7;
    hero.armR.lower.rotation.x = -0.2;
  } else {
    // Hero on right side frozen on yellow line facing camera-left in sheer terror beside Window #9
    hero.root.position.set(1.8, 0, -1.1);
    hero.root.rotation.y = -Math.PI * 0.25;
    hero.armL.upper.rotation.x = -0.35;
    hero.armR.upper.rotation.x = -0.35;
    hero.armL.upper.rotation.z = -0.15;
    hero.armR.upper.rotation.z = 0.15;
    hero.legL.upper.rotation.x = 0; hero.legR.upper.rotation.x = 0;
  }

  // Expression state + active 7f blinks
  const blink1 = time >= 1.55 && time < 1.67;
  const blink2 = time >= 5.70 && time < 5.82;
  const blink3 = time >= 9.10 && time < 9.22;
  if (blink1 || blink2 || blink3) hero.faceRig.draw("blink_shut");
  else if (time >= 16.0) hero.faceRig.draw("extreme_scream");
  else if (time >= 12.7 && time < 15.6) hero.faceRig.draw("cheerful_open");
  else hero.faceRig.draw("anxious_squiggle");

  // 5. Doppelganger at Seat 9 slowly turns head and WAVES left arm clearly across open Window #9!
  const turnP = Math.max(0, Math.min(1, (time - 16.2) / 0.8));
  doppel.headPivot.rotation.y = turnP * 0.55;
  doppel.headPivot.rotation.x = turnP * 0.08;
  if (time >= 16.9) {
    const waveP = Math.min(1, (time - 16.9) / 0.55);
    doppel.armL.upper.rotation.z = -waveP * 2.25;
    doppel.armL.upper.rotation.x = -0.35;
    doppel.armL.lower.rotation.z = Math.sin((time - 16.9) * 10.5) * 0.35 * waveP;
    doppel.armL.end.rotation.z = Math.sin((time - 16.9) * 10.5) * 0.25 * waveP;
  } else {
    doppel.armL.upper.rotation.z = 0;
    doppel.armL.upper.rotation.x = -0.1;
    doppel.armL.lower.rotation.z = 0;
  }

  // 6. Camera Choreography & Whip-Pan Motion Blur
  let blur = 0;
  if (time < 0.14) {
    blur = (1 - time / 0.14) * 0.85;
    camera.position.set(0.2, 3.0, 11.4 - time * 10);
    camera.lookAt(-0.4, 3.6, 0.5);
    camera.rotation.z = 0.08;
  } else if (time < 3.1) {
    // Unobstructed platform wide-medium tracking full courier + PLATFORM 0 neon sign
    const p = time / 3.1;
    camera.position.set(0.2 + p * 0.6, 2.9, 10.4 - p * 0.7);
    camera.lookAt(-0.8, 3.9, 0.5);
    camera.rotation.z = 0.05 * (1 - p);
  } else if (time < 7.0) {
    // Sweeping crane over the yellow edge down empty midnight tracks
    const p = (time - 3.1) / 3.9;
    if (p < 0.07) blur = (1 - p / 0.07) * 0.75;
    camera.position.set(-7.5 + p * 3.5, 2.8, -1.6);
    camera.lookAt(10.0, 2.2, -5.8);
    camera.rotation.z = -0.10;
  } else if (time < 10.0) {
    // Framed clearly on hero's face + glowing phone dying black at 7.45s -> tilts onto rails
    const p = (time - 7.0) / 3.0;
    const shake = time >= 8.5 ? Math.sin(time * 55) * 0.07 : 0;
    camera.position.set(2.5, 3.6 - p * 1.1, 7.6 - p * 0.6 + shake);
    camera.lookAt(0.2, 3.2 - p * 1.2, 1.4);
    camera.rotation.z = 0.05;
  } else if (time < 11.8) {
    // 320ms Whip-pan down dark tunnel into blinding approaching train headlights!
    const p = (time - 10.0) / 1.8;
    if (p < 0.20) blur = Math.sin((p / 0.20) * Math.PI) * 0.92;
    const shake = p > 0.3 ? Math.sin(time * 62) * 0.12 * p : 0;
    camera.position.set(4.2 - p * 1.8, 2.3 + shake, -0.5);
    camera.lookAt(-22 + p * 24, 2.7 + shake, -6.0);
    camera.rotation.z = -0.12 * Math.sin(p * Math.PI);
  } else if (time < 15.6) {
    // Wide platform framing viewing BOTH hero stepping onto yellow line & open steel train doors!
    const p = (time - 11.8) / 3.8;
    if (p < 0.06) blur = (1 - p / 0.06) * 0.65;
    camera.position.set(6.8 - p * 1.2, 3.3, 4.4 - p * 0.6);
    camera.lookAt(2.8, 2.9, -4.5);
    camera.rotation.z = 0.03;
  } else if (time < 17.0) {
    // 83% Pivot: Snap whip straight onto Black Glass Window #9 (centered x_world = -5.5)!
    const p = (time - 15.6) / 1.4;
    if (p < 0.14) blur = Math.sin((p / 0.14) * Math.PI) * 0.88;
    camera.position.set(-2.5 - p * 1.8, 3.15, 0.5);
    camera.lookAt(-5.5, 3.25, -5.2);
    camera.rotation.z = -0.07 * p;
  } else {
    // Climax Finale: Screaming hero on right third + waving Seat-9 Doppelganger through Window #9 on left!
    const p = (time - 17.0) / 3.0;
    const rumble = time >= 19.5 ? Math.sin(time * 75) * 0.08 : 0;
    camera.position.set(3.2 + rumble, 3.45, 4.5 - p * 0.35);
    camera.lookAt(-2.0, 3.35, -4.5);
    camera.rotation.z = -0.04 + p * 0.02;
  }

  whipEl.style.opacity = blur.toFixed(3);
  renderer.render(scene, camera);
}

window.__timelines = window.__timelines || {};
const state = { t: 0 };
const tl = gsap.timeline({ paused: true, onUpdate: () => renderAt(state.t) });
tl.to(state, { t: DUR, duration: DUR, ease: "none" }, 0);
window.__timelines["scene-3d"] = tl;
window.addEventListener("hf-seek", (e) => renderAt(e.detail.time));
renderAt(window.__hfThreeTime || 0);
