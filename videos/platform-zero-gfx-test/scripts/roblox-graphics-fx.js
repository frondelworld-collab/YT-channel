import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.181.2/+esm";
import { EffectComposer } from "https://cdn.jsdelivr.net/npm/three@0.181.2/examples/jsm/postprocessing/EffectComposer.js/+esm";
import { RenderPass } from "https://cdn.jsdelivr.net/npm/three@0.181.2/examples/jsm/postprocessing/RenderPass.js/+esm";
import { UnrealBloomPass } from "https://cdn.jsdelivr.net/npm/three@0.181.2/examples/jsm/postprocessing/UnrealBloomPass.js/+esm";
import { OutputPass } from "https://cdn.jsdelivr.net/npm/three@0.181.2/examples/jsm/postprocessing/OutputPass.js/+esm";

/**
 * Reusable Roblox Studio "Future Lighting" Graphics Enhancement Library (Iteration 2)
 * Preserves 100% blocky Roblox aesthetic while delivering genuine visual depth:
 * - High-contrast procedural Lightbox Studio + Night-Sky IBL (no flat gray RoomEnvironment)
 * - Pre-tonemap Fresnel rim + crevice/ground AO + procedural world micro-grain
 * - 512x512 beveled tile normal & roughness maps + max anisotropic filtering
 * - 4x MSAA HalfFloat WebGLRenderTarget + half-res selective UnrealBloomPass + ACES OutputPass
 * - Texel-snapped 2048x2048 soft directional shadows + grounded contact AO
 */

// ---------------------------------------------------------------------------
// 0. Anisotropic Texture Helper (crisp floor/wall tiles at grazing angles)
// ---------------------------------------------------------------------------
export function configureTextureAniso(tex, maxAniso = 8) {
  if (!tex) return tex;
  tex.anisotropy = maxAniso;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.needsUpdate = true;
  return tex;
}

// ---------------------------------------------------------------------------
// 1. High-Contrast Roblox Studio + Midnight Station IBL Environment
// ---------------------------------------------------------------------------
export function setupStudioEnvironment(renderer, scene, intensity = 0.78) {
  const pmrem = new THREE.PMREMGenerator(renderer);
  pmrem.compileEquirectangularShader();

  const envScene = new THREE.Scene();
  envScene.background = new THREE.Color(0x0b1628);

  // Dark floor reflector so underside reflections stay grounded & rich
  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(40, 40),
    new THREE.MeshBasicMaterial({ color: 0x0f172a, side: THREE.DoubleSide })
  );
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = -6;
  envScene.add(floor);

  // Cool midnight sky dome band
  const skyBand = new THREE.Mesh(
    new THREE.CylinderGeometry(20, 20, 12, 24, 1, true),
    new THREE.MeshBasicMaterial({ color: 0x1e3a5f, side: THREE.BackSide })
  );
  skyBand.position.y = 4;
  envScene.add(skyBand);

  // Overhead bright cool-white fluorescent light strips (reflect sharply in floors, chrome, train & clearcoat!)
  const stripMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(4.5, 5.2, 6.4) });
  for (const x of [-9, 0, 9]) {
    for (const z of [-6, 4]) {
      const strip = new THREE.Mesh(new THREE.BoxGeometry(5.5, 0.3, 1.2), stripMat);
      strip.position.set(x, 10, z);
      envScene.add(strip);
    }
  }

  // Warm key bounce panel + cyan rim strip for distinct Roblox studio highlights on characters & steel
  const warmPanel = new THREE.Mesh(
    new THREE.PlaneGeometry(14, 7),
    new THREE.MeshBasicMaterial({ color: new THREE.Color(3.6, 2.9, 2.0), side: THREE.DoubleSide })
  );
  warmPanel.position.set(12, 5, 10);
  warmPanel.lookAt(0, 0, 0);
  envScene.add(warmPanel);

  const cyanRim = new THREE.Mesh(
    new THREE.PlaneGeometry(16, 5),
    new THREE.MeshBasicMaterial({ color: new THREE.Color(0.9, 2.6, 3.8), side: THREE.DoubleSide })
  );
  cyanRim.position.set(-14, 3, -8);
  cyanRim.lookAt(0, 0, 0);
  envScene.add(cyanRim);

  // Accent crimson station reflection bar (subtle)
  const redAccent = new THREE.Mesh(
    new THREE.BoxGeometry(10, 0.7, 0.5),
    new THREE.MeshBasicMaterial({ color: new THREE.Color(2.2, 0.35, 0.35) })
  );
  redAccent.position.set(0, 0.5, 14);
  envScene.add(redAccent);

  const envTex = pmrem.fromScene(envScene, 0.025).texture;
  scene.environment = envTex;
  scene.environmentIntensity = intensity;
  pmrem.dispose();
  return envTex;
}

// ---------------------------------------------------------------------------
// 2. Pre-Tonemap Procedural Micro-Grain + Crevice/Ground AO + Fresnel Rim Shader
// ---------------------------------------------------------------------------
export function injectRobloxShader(material, {
  noiseStrength = 0.065,
  noiseScale = 1.8,
  rimColor = 0x93c5fd,
  rimStrength = 0.32,
  rimPower = 2.6,
  groundAO = 0.0,
  aoHeight = 0.95,
  creviceAO = 0.0
} = {}) {
  const rimCol = new THREE.Color(rimColor);
  const key = `rbfx2_${noiseStrength}_${noiseScale}_${rimCol.getHexString()}_${rimStrength}_${rimPower}_${groundAO}_${aoHeight}_${creviceAO}`;
  material.customProgramCacheKey = () => key;
  material.userData.fxUniforms = {
    uRimColor: { value: rimCol },
    uRimStrength: { value: rimStrength }
  };

  material.onBeforeCompile = (shader) => {
    shader.uniforms.uNoiseStrength = { value: noiseStrength };
    shader.uniforms.uNoiseScale = { value: noiseScale };
    shader.uniforms.uRimColor = material.userData.fxUniforms.uRimColor;
    shader.uniforms.uRimStrength = material.userData.fxUniforms.uRimStrength;
    shader.uniforms.uRimPower = { value: rimPower };
    shader.uniforms.uGroundAO = { value: groundAO };
    shader.uniforms.uAoHeight = { value: aoHeight };
    shader.uniforms.uCreviceAO = { value: creviceAO };

    shader.vertexShader = shader.vertexShader
      .replace(
        "#include <common>",
        `#include <common>
        varying vec3 vFxWorldPos;
        varying vec3 vFxLocalPos;`
      )
      .replace(
        "#include <worldpos_vertex>",
        `#include <worldpos_vertex>
        vFxLocalPos = transformed;
        vec4 fxWp = vec4(transformed, 1.0);
        #ifdef USE_INSTANCING
          fxWp = instanceMatrix * fxWp;
        #endif
        fxWp = modelMatrix * fxWp;
        vFxWorldPos = fxWp.xyz;`
      );

    shader.fragmentShader = shader.fragmentShader
      .replace(
        "#include <common>",
        `#include <common>
        varying vec3 vFxWorldPos;
        varying vec3 vFxLocalPos;
        uniform float uNoiseStrength;
        uniform float uNoiseScale;
        uniform vec3 uRimColor;
        uniform float uRimStrength;
        uniform float uRimPower;
        uniform float uGroundAO;
        uniform float uAoHeight;
        uniform float uCreviceAO;

        float fxHash(vec3 p) {
          p = fract(p * 0.3183099 + 0.1);
          p *= 17.0;
          return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
        }
        float fxNoise(vec3 x) {
          vec3 i = floor(x);
          vec3 f = fract(x);
          f = f * f * (3.0 - 2.0 * f);
          return mix(
            mix(mix(fxHash(i + vec3(0,0,0)), fxHash(i + vec3(1,0,0)), f.x),
                mix(fxHash(i + vec3(0,1,0)), fxHash(i + vec3(1,1,0)), f.x), f.y),
            mix(mix(fxHash(i + vec3(0,0,1)), fxHash(i + vec3(1,0,1)), f.x),
                mix(fxHash(i + vec3(0,1,1)), fxHash(i + vec3(1,1,1)), f.x), f.y), f.z);
        }`
      )
      .replace(
        "#include <color_fragment>",
        `#include <color_fragment>
        if (uNoiseStrength > 0.0001) {
          float n = fxNoise(vFxWorldPos * uNoiseScale) * 0.65 + fxNoise(vFxWorldPos * (uNoiseScale * 2.8)) * 0.35;
          diffuseColor.rgb *= (1.0 + (n - 0.5) * uNoiseStrength * 2.0);
        }
        if (uGroundAO > 0.0001) {
          float ao = smoothstep(-0.08, uAoHeight, vFxWorldPos.y);
          diffuseColor.rgb *= mix(1.0 - uGroundAO, 1.0, ao);
        }
        if (uCreviceAO > 0.0001) {
          // Darken downward-facing / recessed block seams cleanly
          float seamAO = smoothstep(-0.85, 0.35, vFxLocalPos.y);
          diffuseColor.rgb *= mix(1.0 - uCreviceAO, 1.0, seamAO);
        }`
      )
      .replace(
        "#include <lights_fragment_end>",
        `#include <lights_fragment_end>
        if (uRimStrength > 0.0001) {
          vec3 fxViewDir = normalize(vViewPosition);
          vec3 fxN = normalize(normal);
          float fxFres = pow(1.0 - clamp(abs(dot(fxN, fxViewDir)), 0.0, 1.0), uRimPower);
          // Upward-bias sky/key rim so undersides don't glow unnaturally
          float upMask = clamp(fxN.y * 0.45 + 0.65, 0.25, 1.0);
          reflectedLight.indirectSpecular += uRimColor * fxFres * uRimStrength * upMask;
        }`
      );
  };
  material.needsUpdate = true;
  return material;
}

// ---------------------------------------------------------------------------
// 3. 512x512 Beveled Tile Albedo + Normal + Roughness + Ballast Generators
// ---------------------------------------------------------------------------
export function makeTilePBRMaps(c1, c2, nx, ny, rx, ry, {
  dampSpots = true,
  baseRough = 0.20,
  groutRough = 0.92,
  bevelDepth = 3.6,
  maxAniso = 8
} = {}) {
  const size = 512;
  const aCanvas = document.createElement("canvas");
  aCanvas.width = size; aCanvas.height = size;
  const aCtx = aCanvas.getContext("2d");

  const hCanvas = document.createElement("canvas");
  hCanvas.width = size; hCanvas.height = size;
  const hCtx = hCanvas.getContext("2d");

  const rCanvas = document.createElement("canvas");
  rCanvas.width = size; rCanvas.height = size;
  const rCtx = rCanvas.getContext("2d");

  aCtx.fillStyle = c1;
  aCtx.fillRect(0, 0, size, size);
  hCtx.fillStyle = "#e4e4e4";
  hCtx.fillRect(0, 0, size, size);

  const br = Math.round(baseRough * 255);
  const gr = Math.round(groutRough * 255);
  rCtx.fillStyle = `rgb(${br},${br},${br})`;
  rCtx.fillRect(0, 0, size, size);

  const w = size / nx;
  const h = size / ny;
  for (let ty = 0; ty < ny; ty++) {
    for (let tx = 0; tx < nx; tx++) {
      const x = tx * w;
      const y = ty * h;
      const delta = ((tx * 37 + ty * 73) % 18) - 9;

      // Subtle ceramic tile tonal variation + bright top-left bevel highlight + AO rim
      aCtx.fillStyle = delta >= 0 ? "rgba(255,255,255,0.045)" : "rgba(15,23,42,0.055)";
      aCtx.fillRect(x + 4, y + 4, w - 8, h - 8);
      aCtx.strokeStyle = "rgba(255,255,255,0.16)";
      aCtx.lineWidth = 3;
      aCtx.strokeRect(x + 5, y + 5, w - 10, h - 10);

      // Height bevel edge per tile so normal map catches crisp directional specular edges!
      hCtx.strokeStyle = "#b0b0b0";
      hCtx.lineWidth = 6;
      hCtx.strokeRect(x + 4, y + 4, w - 8, h - 8);

      const vc = Math.max(18, Math.min(240, br + delta * 2));
      rCtx.fillStyle = `rgb(${vc},${vc},${vc})`;
      rCtx.fillRect(x + 4, y + 4, w - 8, h - 8);
    }
  }

  // Realistic glossy damp floor streaks (low roughness 0.05 catches station LED strips!)
  if (dampSpots) {
    for (let i = 0; i < 8; i++) {
      const px = ((i * 113 + 57) % (size - 80)) + 40;
      const py = ((i * 167 + 43) % (size - 80)) + 40;
      const rad = 46 + (i % 3) * 20;
      const grad = rCtx.createRadialGradient(px, py, 6, px, py, rad);
      grad.addColorStop(0, "rgba(14, 14, 14, 0.88)");
      grad.addColorStop(0.65, "rgba(26, 26, 26, 0.45)");
      grad.addColorStop(1, "rgba(26, 26, 26, 0)");
      rCtx.fillStyle = grad;
      rCtx.beginPath(); rCtx.arc(px, py, rad, 0, Math.PI * 2); rCtx.fill();

      // Slight darkening on wet ceramic tiles
      const aGrad = aCtx.createRadialGradient(px, py, 6, px, py, rad);
      aGrad.addColorStop(0, "rgba(15, 23, 42, 0.14)");
      aGrad.addColorStop(1, "rgba(15, 23, 42, 0)");
      aCtx.fillStyle = aGrad;
      aCtx.beginPath(); aCtx.arc(px, py, rad, 0, Math.PI * 2); aCtx.fill();
    }
  }

  // Recessed grout channels with soft crevice AO bleed
  aCtx.strokeStyle = c2;
  aCtx.lineWidth = 7;
  hCtx.strokeStyle = "#222222";
  hCtx.lineWidth = 8;
  rCtx.strokeStyle = `rgb(${gr},${gr},${gr})`;
  rCtx.lineWidth = 8;

  for (let i = 0; i <= nx; i++) {
    const x = (i / nx) * size;
    aCtx.beginPath(); aCtx.moveTo(x, 0); aCtx.lineTo(x, size); aCtx.stroke();
    hCtx.beginPath(); hCtx.moveTo(x, 0); hCtx.lineTo(x, size); hCtx.stroke();
    rCtx.beginPath(); rCtx.moveTo(x, 0); rCtx.lineTo(x, size); rCtx.stroke();
  }
  for (let j = 0; j <= ny; j++) {
    const y = (j / ny) * size;
    aCtx.beginPath(); aCtx.moveTo(0, y); aCtx.lineTo(size, y); aCtx.stroke();
    hCtx.beginPath(); hCtx.moveTo(0, y); hCtx.lineTo(size, y); hCtx.stroke();
    rCtx.beginPath(); rCtx.moveTo(0, y); rCtx.lineTo(size, y); rCtx.stroke();
  }

  // Sobel Height -> Normal
  const hData = hCtx.getImageData(0, 0, size, size).data;
  const nCanvas = document.createElement("canvas");
  nCanvas.width = size; nCanvas.height = size;
  const nCtx = nCanvas.getContext("2d");
  const nImg = nCtx.createImageData(size, size);
  const sampleH = (x, y) => {
    const wx = ((x % size) + size) % size;
    const wy = ((y % size) + size) % size;
    return hData[(wy * size + wx) * 4] / 255.0;
  };
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const dx = (sampleH(x + 1, y) - sampleH(x - 1, y)) * bevelDepth;
      const dy = (sampleH(x, y + 1) - sampleH(x, y - 1)) * bevelDepth;
      const nz = 1.0;
      const len = Math.hypot(-dx, -dy, nz);
      const idx = (y * size + x) * 4;
      nImg.data[idx] = Math.round(((-dx / len) * 0.5 + 0.5) * 255);
      nImg.data[idx + 1] = Math.round(((-dy / len) * 0.5 + 0.5) * 255);
      nImg.data[idx + 2] = Math.round(((nz / len) * 0.5 + 0.5) * 255);
      nImg.data[idx + 3] = 255;
    }
  }
  nCtx.putImageData(nImg, 0, 0);

  const map = new THREE.CanvasTexture(aCanvas);
  map.wrapS = THREE.RepeatWrapping; map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(rx, ry);
  map.colorSpace = THREE.SRGBColorSpace;
  configureTextureAniso(map, maxAniso);

  const normalMap = new THREE.CanvasTexture(nCanvas);
  normalMap.wrapS = THREE.RepeatWrapping; normalMap.wrapT = THREE.RepeatWrapping;
  normalMap.repeat.set(rx, ry);
  configureTextureAniso(normalMap, maxAniso);

  const roughnessMap = new THREE.CanvasTexture(rCanvas);
  roughnessMap.wrapS = THREE.RepeatWrapping; roughnessMap.wrapT = THREE.RepeatWrapping;
  roughnessMap.repeat.set(rx, ry);
  configureTextureAniso(roughnessMap, maxAniso);

  return { map, normalMap, roughnessMap };
}

// Backwards-compatible helper for templates
export function makeTileNormalAndRoughness(nx, ny, rx, ry, opts = {}) {
  const { normalMap, roughnessMap } = makeTilePBRMaps("#cbd5e1", "#64748b", nx, ny, rx, ry, opts);
  return { normalMap, roughnessMap };
}

export function makeBallastMaps(rx = 16, ry = 3, maxAniso = 8) {
  const size = 256;
  const aC = document.createElement("canvas"); aC.width = size; aC.height = size;
  const aCtx = aC.getContext("2d");
  const nC = document.createElement("canvas"); nC.width = size; nC.height = size;
  const nCtx = nC.getContext("2d");

  aCtx.fillStyle = "#263143"; aCtx.fillRect(0, 0, size, size);
  nCtx.fillStyle = "rgb(128,128,255)"; nCtx.fillRect(0, 0, size, size);
  for (let i = 0; i < 650; i++) {
    const x = (i * 79 + (i % 7) * 19) % size;
    const y = (i * 131 + (i % 5) * 23) % size;
    const r = 4 + (i % 6);
    aCtx.fillStyle = (i % 3 === 0) ? "#3b495e" : (i % 2 === 0 ? "#1e293b" : "#475569");
    aCtx.fillRect(x, y, r, r - 1);
    const nxv = 96 + ((i * 53) % 64);
    const nyv = 96 + ((i * 97) % 64);
    nCtx.fillStyle = `rgb(${nxv},${nyv},235)`;
    nCtx.fillRect(x, y, r, r - 1);
  }
  const map = new THREE.CanvasTexture(aC);
  map.wrapS = THREE.RepeatWrapping; map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(rx, ry); map.colorSpace = THREE.SRGBColorSpace;
  configureTextureAniso(map, maxAniso);

  const normalMap = new THREE.CanvasTexture(nC);
  normalMap.wrapS = THREE.RepeatWrapping; normalMap.wrapT = THREE.RepeatWrapping;
  normalMap.repeat.set(rx, ry);
  configureTextureAniso(normalMap, maxAniso);

  return { map, normalMap };
}

export function makeBrushedMetalMaps(rx = 4, ry = 2, maxAniso = 8) {
  const size = 256;
  const nCanvas = document.createElement("canvas");
  nCanvas.width = size; nCanvas.height = size;
  const nCtx = nCanvas.getContext("2d");
  nCtx.fillStyle = "rgb(128,128,255)";
  nCtx.fillRect(0, 0, size, size);

  const rCanvas = document.createElement("canvas");
  rCanvas.width = size; rCanvas.height = size;
  const rCtx = rCanvas.getContext("2d");
  rCtx.fillStyle = "rgb(56,56,56)";
  rCtx.fillRect(0, 0, size, size);

  for (let y = 0; y < size; y += 2) {
    const shade = 112 + ((y * 53) % 32);
    nCtx.fillStyle = `rgb(128,${shade},255)`;
    nCtx.fillRect(0, y, size, 1);
    const rv = 38 + ((y * 37) % 52);
    rCtx.fillStyle = `rgb(${rv},${rv},${rv})`;
    rCtx.fillRect(0, y, size, 2);
  }
  const normalMap = new THREE.CanvasTexture(nCanvas);
  normalMap.wrapS = THREE.RepeatWrapping; normalMap.wrapT = THREE.RepeatWrapping;
  normalMap.repeat.set(rx, ry);
  configureTextureAniso(normalMap, maxAniso);

  const roughnessMap = new THREE.CanvasTexture(rCanvas);
  roughnessMap.wrapS = THREE.RepeatWrapping; roughnessMap.wrapT = THREE.RepeatWrapping;
  roughnessMap.repeat.set(rx, ry);
  configureTextureAniso(roughnessMap, maxAniso);

  return { normalMap, roughnessMap };
}

export function makeFabricNormalMap(rx = 3, ry = 3, maxAniso = 8) {
  const size = 128;
  const c = document.createElement("canvas");
  c.width = size; c.height = size;
  const ctx = c.getContext("2d");
  ctx.fillStyle = "rgb(128,128,255)";
  ctx.fillRect(0, 0, size, size);
  for (let y = 0; y < size; y += 4) {
    for (let x = 0; x < size; x += 4) {
      const shift = ((x + y) / 4) % 2 === 0 ? 148 : 108;
      ctx.fillStyle = `rgb(${shift},${shift === 148 ? 110 : 146},255)`;
      ctx.fillRect(x, y, 2, 2);
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping; tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(rx, ry);
  configureTextureAniso(tex, maxAniso);
  return tex;
}

// ---------------------------------------------------------------------------
// 4. Water / Puddle Shader (Gloss Reflection + Ripple Normal Caustics)
// ---------------------------------------------------------------------------
export function createPuddleGroup(w = 4.6, d = 2.4) {
  const c = document.createElement("canvas");
  c.width = 256; c.height = 128;
  const ctx = c.getContext("2d");
  ctx.clearRect(0, 0, 256, 128);

  const grad = ctx.createRadialGradient(128, 64, 18, 128, 64, 120);
  grad.addColorStop(0, "rgba(210, 240, 255, 0.94)");
  grad.addColorStop(0.7, "rgba(140, 210, 245, 0.78)");
  grad.addColorStop(1, "rgba(140, 210, 245, 0)");
  ctx.fillStyle = grad;
  ctx.beginPath(); ctx.ellipse(128, 64, 122, 58, 0, 0, Math.PI * 2); ctx.fill();
  const alphaTex = new THREE.CanvasTexture(c);

  const rC = document.createElement("canvas");
  rC.width = 128; rC.height = 128;
  const rCtx = rC.getContext("2d");
  rCtx.fillStyle = "rgb(128,128,255)";
  rCtx.fillRect(0, 0, 128, 128);
  for (let k = 0; k < 4; k++) {
    const r = ((0.4 * 28 + k * 28) % 60) + 4;
    const a = Math.max(0, 1 - r / 64);
    rCtx.strokeStyle = `rgba(175, 175, 255, ${a * 0.65})`;
    rCtx.lineWidth = 3;
    rCtx.beginPath(); rCtx.arc(64, 64, r, 0, Math.PI * 2); rCtx.stroke();
  }
  const normalTex = new THREE.CanvasTexture(rC);
  normalTex.wrapS = THREE.RepeatWrapping; normalTex.wrapT = THREE.RepeatWrapping;
  normalTex.repeat.set(2.5, 2.5);

  const mat = new THREE.MeshPhysicalMaterial({
    color: 0x0b1f33,
    roughness: 0.03,
    metalness: 0.45,
    clearcoat: 1.0,
    clearcoatRoughness: 0.03,
    envMapIntensity: 2.2,
    alphaMap: alphaTex,
    normalMap: normalTex,
    normalScale: new THREE.Vector2(0.55, 0.55),
    transparent: true,
    opacity: 0.90,
    depthWrite: false
  });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, d), mat);
  mesh.rotation.x = -Math.PI / 2;

  return {
    mesh,
    update(t) {
      normalTex.offset.set(t * 0.06, -t * 0.04);
    }
  };
}

// ---------------------------------------------------------------------------
// 5. Soft Contact Shadow Discs & Soft Billboard Mist / Glow Sprites
// ---------------------------------------------------------------------------
let _contactTex = null;
export function createContactShadow(radius = 1.35, opacity = 0.52) {
  if (!_contactTex) {
    const c = document.createElement("canvas");
    c.width = 128; c.height = 128;
    const ctx = c.getContext("2d");
    const g = ctx.createRadialGradient(64, 64, 6, 64, 64, 62);
    g.addColorStop(0, "rgba(2, 6, 23, 1)");
    g.addColorStop(0.50, "rgba(2, 6, 23, 0.52)");
    g.addColorStop(1, "rgba(2, 6, 23, 0)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 128, 128);
    _contactTex = new THREE.CanvasTexture(c);
  }
  const m = new THREE.Mesh(
    new THREE.PlaneGeometry(radius * 2, radius * 2),
    new THREE.MeshBasicMaterial({ map: _contactTex, transparent: true, opacity, depthWrite: false })
  );
  m.rotation.x = -Math.PI / 2;
  m.position.y = 0.015;
  return m;
}

export function createSoftGlowSprite(colorHex = 0xfef08a, scale = 4.0, opacity = 0.35) {
  const c = document.createElement("canvas");
  c.width = 128; c.height = 128;
  const ctx = c.getContext("2d");
  const g = ctx.createRadialGradient(64, 64, 2, 64, 64, 64);
  g.addColorStop(0, "rgba(255,255,255,1)");
  g.addColorStop(0.32, "rgba(255,255,255,0.42)");
  g.addColorStop(1, "rgba(255,255,255,0)");
  ctx.fillStyle = g; ctx.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(c);
  const mat = new THREE.SpriteMaterial({
    map: tex, color: colorHex, transparent: true, opacity, depthWrite: false, blending: THREE.AdditiveBlending
  });
  const sp = new THREE.Sprite(mat);
  sp.scale.set(scale, scale, 1);
  return sp;
}

export function createSoftMistTexture() {
  const c = document.createElement("canvas");
  c.width = 128; c.height = 128;
  const ctx = c.getContext("2d");
  const g = ctx.createRadialGradient(64, 64, 8, 64, 64, 62);
  g.addColorStop(0, "rgba(241, 245, 249, 0.85)");
  g.addColorStop(0.5, "rgba(226, 232, 240, 0.35)");
  g.addColorStop(1, "rgba(226, 232, 240, 0)");
  ctx.fillStyle = g; ctx.fillRect(0, 0, 128, 128);
  return new THREE.CanvasTexture(c);
}

// ---------------------------------------------------------------------------
// 6. Outdoor Skylight Sky Dome + Drifting Roblox Clouds (Wind Simulation)
// ---------------------------------------------------------------------------
export function createMidnightSkylight(scene) {
  const group = new THREE.Group();
  const moonDisc = new THREE.Mesh(
    new THREE.CircleGeometry(2.6, 24),
    new THREE.MeshBasicMaterial({ color: 0xf8fafc, fog: false })
  );
  moonDisc.position.set(-10, 19, -24);
  group.add(moonDisc);
  const moonHalo = createSoftGlowSprite(0xbae6fd, 16, 0.42);
  moonHalo.position.set(-10, 19, -23.5);
  group.add(moonHalo);

  const cloudMat = new THREE.MeshStandardMaterial({
    color: 0x64748b,
    roughness: 0.85,
    emissive: 0x1e3a5f,
    emissiveIntensity: 0.45
  });
  const clouds = [];
  for (let i = 0; i < 8; i++) {
    const cg = new THREE.Group();
    const b1 = new THREE.Mesh(new THREE.BoxGeometry(7.5 + (i % 3) * 2.8, 1.3, 3.2), cloudMat);
    const b2 = new THREE.Mesh(new THREE.BoxGeometry(4.2, 1.1, 2.4), cloudMat);
    b2.position.set(1.1, 0.85, 0.15);
    cg.add(b1, b2);
    cg.position.set(-44 + i * 13, 15.5 + (i % 3) * 2.0, -14 - (i % 3) * 4.5);
    group.add(cg);
    clouds.push({ mesh: cg, baseX: cg.position.x, speed: 0.65 + (i % 3) * 0.25 });
  }
  scene.add(group);
  return {
    group,
    update(t) {
      clouds.forEach((c) => {
        c.mesh.position.x = ((c.baseX + t * c.speed + 55) % 110) - 55;
      });
    }
  };
}

// ---------------------------------------------------------------------------
// 7. Dynamic Texel-Snapped 2048x2048 Soft Shadow Rig
// ---------------------------------------------------------------------------
export function updateDynamicShadows(keyLight, targetX, targetZ, frustumHalf = 16) {
  const texelSize = (frustumHalf * 2) / 2048;
  const sx = Math.round(targetX / texelSize) * texelSize;
  const sz = Math.round(targetZ / texelSize) * texelSize;
  keyLight.target.position.set(sx, 0, sz);
  keyLight.target.updateMatrixWorld();
  keyLight.position.set(sx + 13, 23, sz + 17);
}

// ---------------------------------------------------------------------------
// 8. 4x MSAA Half-Float Composer + Selective Emissive Bloom + ACES OutputPass
// ---------------------------------------------------------------------------
export function createPostPipeline(renderer, scene, camera, w, h, {
  bloomStrength = 0.22,
  bloomRadius = 0.38,
  bloomThreshold = 0.88,
  msaaSamples = 4
} = {}) {
  const rt = new THREE.WebGLRenderTarget(w, h, {
    type: THREE.HalfFloatType,
    samples: msaaSamples
  });
  const composer = new EffectComposer(renderer, rt);
  composer.setSize(w, h);
  composer.setPixelRatio(1);

  const renderPass = new RenderPass(scene, camera);
  composer.addPass(renderPass);

  const bloomPass = new UnrealBloomPass(
    new THREE.Vector2(Math.max(1, Math.floor(w / 2)), Math.max(1, Math.floor(h / 2))),
    bloomStrength,
    bloomRadius,
    bloomThreshold
  );
  composer.addPass(bloomPass);

  const outputPass = new OutputPass();
  composer.addPass(outputPass);

  return { composer, bloomPass, renderPass, outputPass, rt };
}
