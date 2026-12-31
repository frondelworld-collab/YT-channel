import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.181.2/+esm";
import { EffectComposer } from "https://cdn.jsdelivr.net/npm/three@0.181.2/examples/jsm/postprocessing/EffectComposer.js/+esm";
import { RenderPass } from "https://cdn.jsdelivr.net/npm/three@0.181.2/examples/jsm/postprocessing/RenderPass.js/+esm";
import { UnrealBloomPass } from "https://cdn.jsdelivr.net/npm/three@0.181.2/examples/jsm/postprocessing/UnrealBloomPass.js/+esm";
import { ShaderPass } from "https://cdn.jsdelivr.net/npm/three@0.181.2/examples/jsm/postprocessing/ShaderPass.js/+esm";
import { OutputPass } from "https://cdn.jsdelivr.net/npm/three@0.181.2/examples/jsm/postprocessing/OutputPass.js/+esm";
import { FXAAShader } from "https://cdn.jsdelivr.net/npm/three@0.181.2/examples/jsm/shaders/FXAAShader.js/+esm";
import { GTAOPass } from "https://cdn.jsdelivr.net/npm/three@0.181.2/examples/jsm/postprocessing/GTAOPass.js/+esm";
import { Reflector } from "https://cdn.jsdelivr.net/npm/three@0.181.2/examples/jsm/objects/Reflector.js/+esm";

/**
 * Reusable Open-World Roblox Cinematic Graphics Library
 * Integrates all 12 Shader Techniques + 6 Visual Keywords while strictly preserving
 * blocky Roblox geometry, proportions, and visual identity:
 *  1. Procedural Noise (3D world-space FBM grain)
 *  2. Normal Mapping (Sobel stone/cobble/wood/bark/fabric + anisotropy)
 *  3. Roughness Mapping (gloss streaks, weathered mortar, satin wood, rough slate)
 *  4. Ambient Occlusion (GTAOPass toggle + ground/crevice shader AO + contact discs)
 *  5. Soft Directional Shadows (2048x2048 PCFSoftShadowMap, texel-snapped)
 *  6. Selective Subsurface Scattering (foliage/leaves/cloth ONLY — never plastic hero skin)
 *  7. Planar Reflections (Reflector river mirror underneath translucent water)
 *  8. Water Caustics (animated riverbed Voronoi light patterns)
 *  9. Fresnel Rim Lighting (view-dependent sky/sun silhouette separation)
 * 10. Volumetric Fog & Sun Shafts (FogExp2 + additive god-ray planes + drifting mist)
 * 11. Emissive Bloom (half-res UnrealBloomPass for sun glints & golden pendulum)
 * 12. ACES Filmic Tone Mapping (ACESFilmic + OutputPass)
 * Plus deterministic Wind Simulation vertex sway (uWindTime) and FXAA anti-aliasing.
 */

export function configureTextureAniso(tex, maxAniso = 8) {
  if (!tex) return tex;
  tex.anisotropy = maxAniso;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.needsUpdate = true;
  return tex;
}

// ---------------------------------------------------------------------------
// 1. Outdoor Noon-to-Golden/Storm Skylight IBL Environment
// ---------------------------------------------------------------------------
export function setupOutdoorEnvironment(renderer, scene, {
  intensity = 0.86,
  skyTop = 0x1d4ed8,
  skyHorizon = 0x93c5fd,
  sunColor = [7.0, 6.2, 4.6],
  groundBounce = 0x3b4d2b
} = {}) {
  const pmrem = new THREE.PMREMGenerator(renderer);
  pmrem.compileEquirectangularShader();

  const envScene = new THREE.Scene();
  envScene.background = new THREE.Color(skyHorizon);

  const skyDome = new THREE.Mesh(
    new THREE.SphereGeometry(32, 24, 16),
    new THREE.ShaderMaterial({
      side: THREE.BackSide,
      uniforms: {
        uTop: { value: new THREE.Color(skyTop) },
        uHoriz: { value: new THREE.Color(skyHorizon) },
        uGround: { value: new THREE.Color(groundBounce) }
      },
      vertexShader: `varying vec3 vPos; void main(){ vPos = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
      fragmentShader: `
        varying vec3 vPos;
        uniform vec3 uTop, uHoriz, uGround;
        void main() {
          float h = normalize(vPos).y;
          vec3 col = h >= 0.0
            ? mix(uHoriz, uTop, pow(clamp(h, 0.0, 1.0), 0.55))
            : mix(uHoriz * 0.65, uGround, clamp(-h * 2.2, 0.0, 1.0));
          gl_FragColor = vec4(col, 1.0);
        }
      `
    })
  );
  envScene.add(skyDome);

  // High-luminance sun disk in IBL so metallic brass, water & truck paint catch real specular
  const sunDisc = new THREE.Mesh(
    new THREE.CircleGeometry(4.2, 24),
    new THREE.MeshBasicMaterial({ color: new THREE.Color(sunColor[0], sunColor[1], sunColor[2]) })
  );
  sunDisc.position.set(18, 22, -16);
  sunDisc.lookAt(0, 0, 0);
  envScene.add(sunDisc);

  // Broad warm bounce card + cool sky fill card
  const cloudStrip = new THREE.Mesh(
    new THREE.PlaneGeometry(24, 8),
    new THREE.MeshBasicMaterial({ color: new THREE.Color(2.4, 2.5, 2.7), side: THREE.DoubleSide })
  );
  cloudStrip.position.set(-16, 12, 14);
  cloudStrip.lookAt(0, 0, 0);
  envScene.add(cloudStrip);

  const envTex = pmrem.fromScene(envScene, 0.03).texture;
  scene.environment = envTex;
  scene.environmentIntensity = intensity;
  pmrem.dispose();
  return envTex;
}

// Keep studio signature available for template compatibility
export const setupStudioEnvironment = setupOutdoorEnvironment;

// ---------------------------------------------------------------------------
// 2. Unified Open-World Roblox Shader Injection
//    Noise + Crevice/Ground AO + Fresnel Rim + Selective SSS + Wind Sway
// ---------------------------------------------------------------------------
const sharedTimeUniform = { value: 0 };
const sharedSunDirUniform = { value: new THREE.Vector3(0.52, 0.76, -0.39).normalize() };
const sharedWindGustUniform = { value: 1.0 };

export function updateShaderGlobals(t, sunDirVec3 = null, windGust = 1.0) {
  sharedTimeUniform.value = t;
  sharedWindGustUniform.value = windGust;
  if (sunDirVec3) sharedSunDirUniform.value.copy(sunDirVec3).normalize();
}

export function injectRobloxShader(material, {
  noiseStrength = 0.06,
  noiseScale = 1.6,
  rimColor = 0xbfe2ff,
  rimStrength = 0.28,
  rimPower = 2.8,
  groundAO = 0.0,
  aoHeight = 1.1,
  creviceAO = 0.14,
  sssStrength = 0.0,
  sssColor = 0x84cc16,
  windSway = 0.0,
  windScale = 0.65,
  windAnchorY = 0.0
} = {}) {
  const rimCol = new THREE.Color(rimColor);
  const sssCol = new THREE.Color(sssColor);
  const key = [
    "rbfx3",
    noiseStrength, noiseScale,
    rimCol.getHexString(), rimStrength, rimPower,
    groundAO, aoHeight, creviceAO,
    sssStrength, sssCol.getHexString(),
    windSway, windScale, windAnchorY
  ].join("_");

  material.customProgramCacheKey = () => key;
  material.userData.fxUniforms = {
    uRimColor: { value: rimCol },
    uRimStrength: { value: rimStrength },
    uSssColor: { value: sssCol },
    uSssStrength: { value: sssStrength }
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
    shader.uniforms.uSssColor = material.userData.fxUniforms.uSssColor;
    shader.uniforms.uSssStrength = material.userData.fxUniforms.uSssStrength;
    shader.uniforms.uWindSway = { value: windSway };
    shader.uniforms.uWindScale = { value: windScale };
    shader.uniforms.uWindAnchorY = { value: windAnchorY };
    shader.uniforms.uFxTime = sharedTimeUniform;
    shader.uniforms.uWindGust = sharedWindGustUniform;
    shader.uniforms.uSunDir = sharedSunDirUniform;

    shader.vertexShader = shader.vertexShader
      .replace(
        "#include <common>",
        `#include <common>
        varying vec3 vFxWorldPos;
        varying vec3 vFxLocalPos;
        uniform float uWindSway;
        uniform float uWindScale;
        uniform float uWindAnchorY;
        uniform float uFxTime;
        uniform float uWindGust;`
      )
      .replace(
        "#include <begin_vertex>",
        `#include <begin_vertex>
        vFxLocalPos = position;
        if (uWindSway > 0.0001) {
          float liftH = max(0.0, position.y - uWindAnchorY);
          float phase = position.x * uWindScale + position.z * (uWindScale * 0.8) + uFxTime * 2.4;
          float gust = (sin(phase) * 0.65 + cos(phase * 1.7 + position.y) * 0.35) * uWindGust;
          transformed.x += gust * uWindSway * liftH;
          transformed.z += cos(phase * 0.9) * uWindSway * 0.55 * liftH * uWindGust;
        }`
      )
      .replace(
        "#include <worldpos_vertex>",
        `#include <worldpos_vertex>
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
        uniform vec3 uSssColor;
        uniform float uSssStrength;
        uniform vec3 uSunDir;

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
          float n = fxNoise(vFxWorldPos * (uNoiseScale * 1.45));
          diffuseColor.rgb *= (1.0 + (n - 0.5) * uNoiseStrength * 2.0);
        }
        if (uGroundAO > 0.0001) {
          float ao = smoothstep(-0.15, uAoHeight, vFxWorldPos.y);
          diffuseColor.rgb *= mix(1.0 - uGroundAO, 1.0, ao);
        }
        if (uCreviceAO > 0.0001) {
          float seamAO = smoothstep(-0.85, 0.38, vFxLocalPos.y);
          diffuseColor.rgb *= mix(1.0 - uCreviceAO, 1.0, seamAO);
        }`
      )
      .replace(
        "#include <lights_fragment_end>",
        `#include <lights_fragment_end>
        vec3 fxViewDir = normalize(vViewPosition);
        vec3 fxN = normalize(normal);
        if (uRimStrength > 0.0001) {
          float fxFres = pow(1.0 - clamp(abs(dot(fxN, fxViewDir)), 0.0, 1.0), uRimPower);
          float upMask = clamp(fxN.y * 0.45 + 0.65, 0.25, 1.0);
          reflectedLight.indirectSpecular += uRimColor * fxFres * uRimStrength * upMask;
        }
        if (uSssStrength > 0.0001) {
          vec3 fxSunView = normalize((viewMatrix * vec4(uSunDir, 0.0)).xyz);
          vec3 halfBack = normalize(fxSunView + fxN * 0.35);
          float backScatter = pow(clamp(dot(fxViewDir, -halfBack), 0.0, 1.0), 2.4);
          float wrap = clamp(dot(fxN, fxSunView) * 0.5 + 0.5, 0.0, 1.0);
          reflectedLight.directDiffuse += uSssColor * (backScatter * 0.85 + wrap * 0.22) * uSssStrength;
        }`
      );
  };
  material.needsUpdate = true;
  return material;
}

// ---------------------------------------------------------------------------
// 3. Procedural 512x512 Normal + Roughness + Albedo Texture Generators
// ---------------------------------------------------------------------------
function heightToNormalCanvas(hCanvas, bevelDepth = 3.2) {
  const size = hCanvas.width;
  const hData = hCanvas.getContext("2d").getImageData(0, 0, size, size).data;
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
  return nCanvas;
}

export function makeCobblePBRMaps({
  stoneBase = "#8a867e",
  mortarColor = "#4a4843",
  rx = 8,
  ry = 8,
  maxAniso = 8
} = {}) {
  const size = 512;
  const aC = document.createElement("canvas"); aC.width = size; aC.height = size;
  const hC = document.createElement("canvas"); hC.width = size; hC.height = size;
  const rC = document.createElement("canvas"); rC.width = size; rC.height = size;
  const aCtx = aC.getContext("2d"), hCtx = hC.getContext("2d"), rCtx = rC.getContext("2d");

  aCtx.fillStyle = mortarColor; aCtx.fillRect(0, 0, size, size);
  hCtx.fillStyle = "#202020"; hCtx.fillRect(0, 0, size, size);
  rCtx.fillStyle = "rgb(235,235,235)"; rCtx.fillRect(0, 0, size, size);

  const rows = 8, cols = 8;
  const cellW = size / cols, cellH = size / rows;
  for (let row = 0; row < rows; row++) {
    const xOff = (row % 2) * (cellW * 0.5);
    for (let col = -1; col <= cols; col++) {
      const seed = (row * 31 + col * 79) & 255;
      const shade = ((seed % 26) - 13);
      const x = col * cellW + xOff + 4;
      const y = row * cellH + 4;
      const w = cellW - 8;
      const h = cellH - 8;

      aCtx.fillStyle = stoneBase;
      aCtx.beginPath(); aCtx.roundRect(x, y, w, h, 8); aCtx.fill();
      aCtx.fillStyle = shade >= 0 ? "rgba(255,250,240,0.08)" : "rgba(20,24,36,0.09)";
      aCtx.beginPath(); aCtx.roundRect(x, y, w, h, 8); aCtx.fill();
      aCtx.strokeStyle = "rgba(255,255,255,0.14)";
      aCtx.lineWidth = 2;
      aCtx.beginPath(); aCtx.roundRect(x + 2, y + 2, w - 4, h - 4, 6); aCtx.stroke();

      hCtx.fillStyle = `rgb(${205 + shade},${205 + shade},${205 + shade})`;
      hCtx.beginPath(); hCtx.roundRect(x, y, w, h, 8); hCtx.fill();

      const rv = 152 + ((seed * 3) % 45);
      rCtx.fillStyle = `rgb(${rv},${rv},${rv})`;
      rCtx.beginPath(); rCtx.roundRect(x, y, w, h, 8); rCtx.fill();
    }
  }

  const map = new THREE.CanvasTexture(aC);
  map.wrapS = THREE.RepeatWrapping; map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(rx, ry); map.colorSpace = THREE.SRGBColorSpace;
  configureTextureAniso(map, maxAniso);

  const normalMap = new THREE.CanvasTexture(heightToNormalCanvas(hC, 4.2));
  normalMap.wrapS = THREE.RepeatWrapping; normalMap.wrapT = THREE.RepeatWrapping;
  normalMap.repeat.set(rx, ry);
  configureTextureAniso(normalMap, maxAniso);

  const roughnessMap = new THREE.CanvasTexture(rC);
  roughnessMap.wrapS = THREE.RepeatWrapping; roughnessMap.wrapT = THREE.RepeatWrapping;
  roughnessMap.repeat.set(rx, ry);
  configureTextureAniso(roughnessMap, maxAniso);

  return { map, normalMap, roughnessMap };
}

export function makeWoodPlankMaps({
  baseColor = "#7c5438",
  grainColor = "#5a3a24",
  planks = 6,
  rx = 2,
  ry = 2,
  maxAniso = 8
} = {}) {
  const size = 512;
  const aC = document.createElement("canvas"); aC.width = size; aC.height = size;
  const hC = document.createElement("canvas"); hC.width = size; hC.height = size;
  const rC = document.createElement("canvas"); rC.width = size; rC.height = size;
  const aCtx = aC.getContext("2d"), hCtx = hC.getContext("2d"), rCtx = rC.getContext("2d");

  aCtx.fillStyle = baseColor; aCtx.fillRect(0, 0, size, size);
  hCtx.fillStyle = "#d8d8d8"; hCtx.fillRect(0, 0, size, size);
  rCtx.fillStyle = "rgb(175,175,175)"; rCtx.fillRect(0, 0, size, size);

  const ph = size / planks;
  for (let p = 0; p < planks; p++) {
    const y0 = p * ph;
    aCtx.fillStyle = (p % 2 === 0) ? "rgba(255,255,255,0.04)" : "rgba(0,0,0,0.05)";
    aCtx.fillRect(0, y0 + 2, size, ph - 4);
    for (let g = 0; g < 18; g++) {
      const gy = y0 + 4 + ((g * 17 + p * 23) % Math.max(4, ph - 8));
      aCtx.fillStyle = grainColor;
      aCtx.globalAlpha = 0.22;
      aCtx.fillRect(0, gy, size, 2);
      hCtx.fillStyle = "#b0b0b0";
      hCtx.fillRect(0, gy, size, 2);
    }
    aCtx.globalAlpha = 1;
    aCtx.fillStyle = "#322014"; aCtx.fillRect(0, y0, size, 4);
    hCtx.fillStyle = "#2b2b2b"; hCtx.fillRect(0, y0, size, 5);
    rCtx.fillStyle = "rgb(230,230,230)"; rCtx.fillRect(0, y0, size, 5);
  }

  const map = new THREE.CanvasTexture(aC);
  map.wrapS = THREE.RepeatWrapping; map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(rx, ry); map.colorSpace = THREE.SRGBColorSpace;
  configureTextureAniso(map, maxAniso);

  const normalMap = new THREE.CanvasTexture(heightToNormalCanvas(hC, 3.4));
  normalMap.wrapS = THREE.RepeatWrapping; normalMap.wrapT = THREE.RepeatWrapping;
  normalMap.repeat.set(rx, ry);
  configureTextureAniso(normalMap, maxAniso);

  const roughnessMap = new THREE.CanvasTexture(rC);
  roughnessMap.wrapS = THREE.RepeatWrapping; roughnessMap.wrapT = THREE.RepeatWrapping;
  roughnessMap.repeat.set(rx, ry);
  configureTextureAniso(roughnessMap, maxAniso);

  return { map, normalMap, roughnessMap };
}

export function makeStoneBrickMaps({
  stoneColor = "#9d988f",
  mortarColor = "#5e5a53",
  rx = 3,
  ry = 5,
  maxAniso = 8
} = {}) {
  const size = 512;
  const aC = document.createElement("canvas"); aC.width = size; aC.height = size;
  const hC = document.createElement("canvas"); hC.width = size; hC.height = size;
  const rC = document.createElement("canvas"); rC.width = size; rC.height = size;
  const aCtx = aC.getContext("2d"), hCtx = hC.getContext("2d"), rCtx = rC.getContext("2d");

  aCtx.fillStyle = mortarColor; aCtx.fillRect(0, 0, size, size);
  hCtx.fillStyle = "#282828"; hCtx.fillRect(0, 0, size, size);
  rCtx.fillStyle = "rgb(235,235,235)"; rCtx.fillRect(0, 0, size, size);

  const rows = 8, cols = 4;
  const bw = size / cols, bh = size / rows;
  for (let r = 0; r < rows; r++) {
    const off = (r % 2) * (bw * 0.5);
    for (let c = -1; c <= cols; c++) {
      const seed = (r * 47 + c * 97) & 255;
      const x = c * bw + off + 4;
      const y = r * bh + 4;
      const w = bw - 8, h = bh - 8;
      aCtx.fillStyle = stoneColor; aCtx.fillRect(x, y, w, h);
      aCtx.fillStyle = (seed % 3 === 0) ? "rgba(255,255,255,0.08)" : "rgba(15,23,42,0.07)";
      aCtx.fillRect(x, y, w, h);
      hCtx.fillStyle = `rgb(${195 + (seed % 35)},${195 + (seed % 35)},${195 + (seed % 35)})`;
      hCtx.fillRect(x, y, w, h);
      const rv = 165 + (seed % 45);
      rCtx.fillStyle = `rgb(${rv},${rv},${rv})`;
      rCtx.fillRect(x, y, w, h);
    }
  }

  const map = new THREE.CanvasTexture(aC);
  map.wrapS = THREE.RepeatWrapping; map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(rx, ry); map.colorSpace = THREE.SRGBColorSpace;
  configureTextureAniso(map, maxAniso);

  const normalMap = new THREE.CanvasTexture(heightToNormalCanvas(hC, 3.8));
  normalMap.wrapS = THREE.RepeatWrapping; normalMap.wrapT = THREE.RepeatWrapping;
  normalMap.repeat.set(rx, ry);
  configureTextureAniso(normalMap, maxAniso);

  const roughnessMap = new THREE.CanvasTexture(rC);
  roughnessMap.wrapS = THREE.RepeatWrapping; roughnessMap.wrapT = THREE.RepeatWrapping;
  roughnessMap.repeat.set(rx, ry);
  configureTextureAniso(roughnessMap, maxAniso);

  return { map, normalMap, roughnessMap };
}

export function makeBrushedMetalMaps(rx = 3, ry = 2, maxAniso = 8) {
  const size = 256;
  const nCanvas = document.createElement("canvas"); nCanvas.width = size; nCanvas.height = size;
  const rCanvas = document.createElement("canvas"); rCanvas.width = size; rCanvas.height = size;
  const nCtx = nCanvas.getContext("2d"), rCtx = rCanvas.getContext("2d");
  nCtx.fillStyle = "rgb(128,128,255)"; nCtx.fillRect(0, 0, size, size);
  rCtx.fillStyle = "rgb(58,58,58)"; rCtx.fillRect(0, 0, size, size);
  for (let y = 0; y < size; y += 2) {
    const shade = 114 + ((y * 53) % 28);
    nCtx.fillStyle = `rgb(128,${shade},255)`; nCtx.fillRect(0, y, size, 1);
    const rv = 36 + ((y * 37) % 48);
    rCtx.fillStyle = `rgb(${rv},${rv},${rv})`; rCtx.fillRect(0, y, size, 2);
  }
  const normalMap = new THREE.CanvasTexture(nCanvas);
  normalMap.wrapS = THREE.RepeatWrapping; normalMap.wrapT = THREE.RepeatWrapping;
  normalMap.repeat.set(rx, ry); configureTextureAniso(normalMap, maxAniso);
  const roughnessMap = new THREE.CanvasTexture(rCanvas);
  roughnessMap.wrapS = THREE.RepeatWrapping; roughnessMap.wrapT = THREE.RepeatWrapping;
  roughnessMap.repeat.set(rx, ry); configureTextureAniso(roughnessMap, maxAniso);
  return { normalMap, roughnessMap };
}

export function makeFabricNormalMap(rx = 3, ry = 3, maxAniso = 8) {
  const size = 128;
  const c = document.createElement("canvas"); c.width = size; c.height = size;
  const ctx = c.getContext("2d");
  ctx.fillStyle = "rgb(128,128,255)"; ctx.fillRect(0, 0, size, size);
  for (let y = 0; y < size; y += 4) {
    for (let x = 0; x < size; x += 4) {
      const shift = ((x + y) / 4) % 2 === 0 ? 148 : 108;
      ctx.fillStyle = `rgb(${shift},${shift === 148 ? 110 : 146},255)`;
      ctx.fillRect(x, y, 2, 2);
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping; tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(rx, ry); configureTextureAniso(tex, maxAniso);
  return tex;
}

// ---------------------------------------------------------------------------
// 4. Open-World River System: Planar Reflections + Animated Water Shader + Caustics
// ---------------------------------------------------------------------------
export function createRiverSystem(scene, {
  width = 16,
  length = 110,
  yWater = -0.38,
  yBed = -1.25,
  centerZ = -18,
  reflectionSize = 360
} = {}) {
  const group = new THREE.Group();

  // A. Riverbed with animated Voronoi Caustics Shader (Technique #8)
  const bedGeo = new THREE.PlaneGeometry(length, width + 4, 24, 6);
  bedGeo.rotateX(-Math.PI / 2);
  const bedMat = new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uGravity: { value: 1.0 },
      uBaseColor: { value: new THREE.Color(0x3a4a4e) },
      uDeepColor: { value: new THREE.Color(0x1b3442) },
      uCausticColor: { value: new THREE.Color(0xbae6fd) }
    },
    vertexShader: `
      varying vec3 vWPos;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWPos = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: `
      varying vec3 vWPos;
      uniform float uTime;
      uniform float uGravity;
      uniform vec3 uBaseColor;
      uniform vec3 uDeepColor;
      uniform vec3 uCausticColor;

      vec2 hash2(vec2 p) {
        return fract(sin(vec2(dot(p, vec2(127.1, 311.7)), dot(p, vec2(269.5, 183.3)))) * 43758.5453);
      }
      float voronoiCaustic(vec2 uv, float t) {
        vec2 n = floor(uv);
        vec2 f = fract(uv);
        float md = 8.0;
        for (int j = -1; j <= 1; j++) {
          for (int i = -1; i <= 1; i++) {
            vec2 g = vec2(float(i), float(j));
            vec2 o = hash2(n + g);
            o = 0.5 + 0.45 * sin(t + 6.2831 * o);
            vec2 r = g + o - f;
            md = min(md, dot(r, r));
          }
        }
        return pow(clamp(1.0 - sqrt(md), 0.0, 1.0), 3.0);
      }
      void main() {
        float c1 = voronoiCaustic(vWPos.xz * 0.42 + vec2(uTime * 0.25, 0.0), uTime * 1.4);
        float c2 = voronoiCaustic(vWPos.xz * 0.65 - vec2(0.0, uTime * 0.18), uTime * 1.9);
        float caustic = (c1 * 0.65 + c2 * 0.55) * mix(0.25, 1.0, uGravity);
        float edge = clamp(abs(vWPos.z - (${centerZ.toFixed(2)})) / (${(width * 0.5).toFixed(2)}), 0.0, 1.0);
        vec3 col = mix(uDeepColor, uBaseColor, edge * edge);
        col += uCausticColor * caustic * 0.95;
        gl_FragColor = vec4(col, 1.0);
      }
    `
  });
  const bedMesh = new THREE.Mesh(bedGeo, bedMat);
  bedMesh.position.set(0, yBed, centerZ);
  group.add(bedMesh);

  // B. Real Planar Reflection Layer (Technique #7)
  const reflectorGeo = new THREE.PlaneGeometry(length, width);
  const reflector = new Reflector(reflectorGeo, {
    clipBias: 0.003,
    textureWidth: reflectionSize,
    textureHeight: reflectionSize,
    color: 0x6ea8c9
  });
  reflector.rotation.x = -Math.PI / 2;
  reflector.position.set(0, yWater - 0.03, centerZ);
  group.add(reflector);

  // C. Translucent Rippling Fresnel Water Surface above Reflector (Keyword #4: Water Shader)
  const waterGeo = new THREE.PlaneGeometry(length, width, 48, 12);
  waterGeo.rotateX(-Math.PI / 2);
  const waterMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: {
      uTime: { value: 0 },
      uShallowColor: { value: new THREE.Color(0x38bdf8) },
      uDeepColor: { value: new THREE.Color(0x0369a1) },
      uSkyColor: { value: new THREE.Color(0xe0f2fe) },
      uSunDir: sharedSunDirUniform,
      uOpacity: { value: 0.58 }
    },
    vertexShader: `
      uniform float uTime;
      varying vec3 vWorldPos;
      varying vec3 vNormalW;
      void main() {
        vec3 p = position;
        float w1 = sin(p.x * 0.55 + uTime * 2.1) * 0.06;
        float w2 = cos(p.z * 0.90 - uTime * 1.6) * 0.045;
        p.y += w1 + w2;
        float dx = cos(p.x * 0.55 + uTime * 2.1) * 0.033;
        float dz = -sin(p.z * 0.90 - uTime * 1.6) * 0.04;
        vNormalW = normalize(vec3(-dx, 1.0, -dz));
        vec4 wp = modelMatrix * vec4(p, 1.0);
        vWorldPos = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: `
      uniform float uTime;
      uniform vec3 uShallowColor;
      uniform vec3 uDeepColor;
      uniform vec3 uSkyColor;
      uniform vec3 uSunDir;
      uniform float uOpacity;
      varying vec3 vWorldPos;
      varying vec3 vNormalW;

      void main() {
        vec3 V = normalize(cameraPosition - vWorldPos);
        vec3 N = normalize(vNormalW + vec3(
          sin(vWorldPos.x * 2.4 + uTime * 2.6) * 0.09,
          0.0,
          cos(vWorldPos.z * 2.9 - uTime * 2.1) * 0.09
        ));
        float fres = pow(1.0 - max(dot(N, V), 0.0), 3.2);
        vec3 H = normalize(uSunDir + V);
        float spec = pow(max(dot(N, H), 0.0), 96.0) * 1.8;
        float foam = smoothstep(0.62, 0.95, abs(vWorldPos.z - (${centerZ.toFixed(2)})) / (${(width * 0.5).toFixed(2)}));
        vec3 base = mix(uDeepColor, uShallowColor, fres * 0.7 + foam * 0.35);
        vec3 col = mix(base, uSkyColor, fres * 0.52) + vec3(1.0, 0.97, 0.88) * spec + vec3(0.88, 0.96, 1.0) * (foam * 0.38);
        gl_FragColor = vec4(col, uOpacity + fres * 0.25);
      }
    `
  });
  const waterMesh = new THREE.Mesh(waterGeo, waterMat);
  waterMesh.position.set(0, yWater, centerZ);
  group.add(waterMesh);

  scene.add(group);
  return {
    group,
    bedMesh,
    reflector,
    waterMesh,
    update(t, gravityFactor = 1.0) {
      bedMat.uniforms.uTime.value = t;
      bedMat.uniforms.uGravity.value = gravityFactor;
      waterMat.uniforms.uTime.value = t;
      // When river peels off rocks in Zero-G, surface sinks & breaks into silver spheres!
      const dropY = yWater - (1.0 - gravityFactor) * 0.58;
      waterMesh.position.y = dropY;
      reflector.position.y = dropY - 0.03;
      waterMat.uniforms.uOpacity.value = 0.22 + gravityFactor * 0.38;
      reflector.visible = gravityFactor > 0.12;
    }
  };
}

// ---------------------------------------------------------------------------
// 5. Contact Shadow Discs + Valley Sky Dome + Volumetric Sun Shafts & Clouds
// ---------------------------------------------------------------------------
let _contactTex = null;
export function createContactShadow(radius = 1.35, opacity = 0.48) {
  if (!_contactTex) {
    const c = document.createElement("canvas"); c.width = 128; c.height = 128;
    const ctx = c.getContext("2d");
    const g = ctx.createRadialGradient(64, 64, 6, 64, 64, 62);
    g.addColorStop(0, "rgba(10, 14, 24, 1)");
    g.addColorStop(0.55, "rgba(10, 14, 24, 0.45)");
    g.addColorStop(1, "rgba(10, 14, 24, 0)");
    ctx.fillStyle = g; ctx.fillRect(0, 0, 128, 128);
    _contactTex = new THREE.CanvasTexture(c);
  }
  const m = new THREE.Mesh(
    new THREE.PlaneGeometry(radius * 2, radius * 2),
    new THREE.MeshBasicMaterial({ map: _contactTex, transparent: true, opacity, depthWrite: false })
  );
  m.rotation.x = -Math.PI / 2;
  m.position.y = 0.018;
  return m;
}

export function createSoftGlowSprite(colorHex = 0xfef08a, scale = 4.0, opacity = 0.35) {
  const c = document.createElement("canvas"); c.width = 128; c.height = 128;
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

export function createDaylightValleySky(scene) {
  const group = new THREE.Group();

  // Gradient open-world Sky Dome (renders smooth noon sky -> golden cliff horizon -> dramatic storm-gold shift)
  const skyMat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
    uniforms: {
      uTopColor: { value: new THREE.Color(0x1e56a0) },
      uMidColor: { value: new THREE.Color(0x7cc4fa) },
      uHorizonColor: { value: new THREE.Color(0xeaf6ff) },
      uSunDir: sharedSunDirUniform,
      uStormMix: { value: 0.0 }
    },
    vertexShader: `varying vec3 vWorld; void main(){ vec4 wp = modelMatrix * vec4(position, 1.0); vWorld = wp.xyz; gl_Position = projectionMatrix * viewMatrix * wp; }`,
    fragmentShader: `
      varying vec3 vWorld;
      uniform vec3 uTopColor, uMidColor, uHorizonColor, uSunDir;
      uniform float uStormMix;
      void main() {
        vec3 d = normalize(vWorld);
        float h = clamp(d.y, 0.0, 1.0);
        vec3 sky = mix(uHorizonColor, uMidColor, smoothstep(0.0, 0.28, h));
        sky = mix(sky, uTopColor, smoothstep(0.24, 0.85, h));
        // Subtle sunlit atmospheric halo toward sun
        float sunDot = max(dot(d, normalize(uSunDir)), 0.0);
        sky += vec3(1.0, 0.90, 0.72) * (pow(sunDot, 12.0) * 0.28 + pow(sunDot, 90.0) * 0.85);
        // Zero-G dramatic tint (slate/amber sky contrast)
        vec3 dramatic = mix(vec3(0.75, 0.62, 0.48), vec3(0.10, 0.19, 0.34), smoothstep(0.0, 0.65, h));
        sky = mix(sky, dramatic, uStormMix * 0.58);
        gl_FragColor = vec4(sky, 1.0);
      }
    `
  });
  const skyDome = new THREE.Mesh(new THREE.SphereGeometry(220, 32, 20), skyMat);
  group.add(skyDome);

  // Volumetric God-Ray Sun Shafts over the clocktower valley (Technique #10)
  const rayC = document.createElement("canvas"); rayC.width = 128; rayC.height = 256;
  const rCtx = rayC.getContext("2d");
  const grad = rCtx.createLinearGradient(0, 0, 0, 256);
  grad.addColorStop(0, "rgba(255, 246, 210, 0.38)");
  grad.addColorStop(0.55, "rgba(255, 238, 190, 0.14)");
  grad.addColorStop(1, "rgba(255, 238, 190, 0)");
  rCtx.fillStyle = grad; rCtx.fillRect(0, 0, 128, 256);
  // Soft horizontal falloff mask
  rCtx.globalCompositeOperation = "destination-in";
  const hGrad = rCtx.createLinearGradient(0, 0, 128, 0);
  hGrad.addColorStop(0, "rgba(255,255,255,0)");
  hGrad.addColorStop(0.5, "rgba(255,255,255,1)");
  hGrad.addColorStop(1, "rgba(255,255,255,0)");
  rCtx.fillStyle = hGrad; rCtx.fillRect(0, 0, 128, 256);
  const rayTex = new THREE.CanvasTexture(rayC);

  const rays = [];
  for (let i = 0; i < 4; i++) {
    const rayMat = new THREE.MeshBasicMaterial({
      map: rayTex, transparent: true, opacity: 0.24, depthWrite: false,
      blending: THREE.AdditiveBlending, side: THREE.DoubleSide
    });
    const ray = new THREE.Mesh(new THREE.PlaneGeometry(14 + i * 3, 52), rayMat);
    ray.position.set(-14 + i * 11, 20, -24 - (i % 2) * 14);
    ray.rotation.z = -0.36;
    ray.rotation.y = 0.22;
    group.add(ray);
    rays.push(ray);
  }

  // Blocky Roblox Clouds drifting smoothly across valley
  const cloudMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.92,
    emissive: 0xdbeafe,
    emissiveIntensity: 0.18
  });
  const clouds = [];
  for (let i = 0; i < 14; i++) {
    const cg = new THREE.Group();
    const w1 = 10 + (i % 4) * 3.5;
    const b1 = new THREE.Mesh(new THREE.BoxGeometry(w1, 1.8, 4.6), cloudMat);
    const b2 = new THREE.Mesh(new THREE.BoxGeometry(w1 * 0.55, 1.5, 3.2), cloudMat);
    b2.position.set(1.2, 1.2, 0.2);
    cg.add(b1, b2);
    const bx = -85 + i * 13.5;
    const by = 24 + (i % 4) * 3.2;
    const bz = -52 + (i % 5) * 16;
    cg.position.set(bx, by, bz);
    group.add(cg);
    clouds.push({ mesh: cg, baseX: bx, baseY: by, speed: 0.55 + (i % 4) * 0.22 });
  }

  // Valley mist cards hugging the river gorge
  const mistC = document.createElement("canvas"); mistC.width = 128; mistC.height = 128;
  const mCtx = mistC.getContext("2d");
  const mg = mCtx.createRadialGradient(64, 64, 8, 64, 64, 62);
  mg.addColorStop(0, "rgba(235, 246, 255, 0.45)");
  mg.addColorStop(1, "rgba(235, 246, 255, 0)");
  mCtx.fillStyle = mg; mCtx.fillRect(0, 0, 128, 128);
  const mistTex = new THREE.CanvasTexture(mistC);
  const mists = [];
  for (let i = 0; i < 6; i++) {
    const m = new THREE.Mesh(
      new THREE.PlaneGeometry(24, 6.5),
      new THREE.MeshBasicMaterial({ map: mistTex, transparent: true, opacity: 0.22, depthWrite: false })
    );
    m.position.set(-35 + i * 14, 1.6, -24);
    group.add(m);
    mists.push({ mesh: m, baseX: m.position.x, speed: 0.3 + (i % 3) * 0.14 });
  }

  scene.add(group);
  return {
    group,
    skyMat,
    rays,
    update(t, stormMix = 0.0, gravityLift = 0.0) {
      skyMat.uniforms.uStormMix.value = stormMix;
      clouds.forEach((c) => {
        c.mesh.position.x = ((c.baseX + t * c.speed + 95) % 190) - 95;
        c.mesh.position.y = c.baseY + Math.sin(t * 0.3 + c.baseX) * 0.35 + gravityLift * 1.5;
      });
      mists.forEach((m, idx) => {
        m.mesh.position.x = ((m.baseX + t * m.speed + 55) % 110) - 55;
        m.mesh.position.y = 1.6 + gravityLift * 3.5 + Math.sin(t * 0.7 + idx) * 0.25;
      });
      rays.forEach((r, idx) => {
        r.material.opacity = (0.18 + Math.sin(t * 0.5 + idx) * 0.04) * (1.0 - stormMix * 0.35);
      });
    }
  };
}

// ---------------------------------------------------------------------------
// 6. Dynamic Texel-Snapped 2048x2048 Soft Shadow Rig
// ---------------------------------------------------------------------------
export function updateDynamicShadows(keyLight, targetX, targetZ, frustumHalf = 22) {
  const texelSize = (frustumHalf * 2) / 2048;
  const sx = Math.round(targetX / texelSize) * texelSize;
  const sz = Math.round(targetZ / texelSize) * texelSize;
  keyLight.target.position.set(sx, 0, sz);
  keyLight.target.updateMatrixWorld();
  keyLight.position.set(sx + 26, 38, sz - 19.5);
}

// ---------------------------------------------------------------------------
// 7. Fast Open-World Post Pipeline: Render -> Optional GTAO -> Half-Res Bloom -> ACES Output -> FXAA
// ---------------------------------------------------------------------------
export function createPostPipeline(renderer, scene, camera, w, h, {
  bloomStrength = 0.24,
  bloomRadius = 0.42,
  bloomThreshold = 0.86,
  msaaSamples = 0,
  useGTAO = false,
  useFXAA = true,
  useComposer = false
} = {}) {
  if (!useComposer) {
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    return {
      composer: { render: () => renderer.render(scene, camera) },
      bloomPass: null,
      renderPass: null,
      gtaoPass: null,
      outputPass: null,
      fxaaPass: null,
      rt: null
    };
  }
  const rt = new THREE.WebGLRenderTarget(w, h, {
    type: THREE.HalfFloatType,
    samples: msaaSamples
  });
  const composer = new EffectComposer(renderer, rt);
  composer.setSize(w, h);
  composer.setPixelRatio(1);

  const renderPass = new RenderPass(scene, camera);
  composer.addPass(renderPass);

  let gtaoPass = null;
  if (useGTAO) {
    gtaoPass = new GTAOPass(scene, camera, w, h);
    gtaoPass.output = GTAOPass.OUTPUT.Default;
    gtaoPass.updateGtaoMaterial({
      radius: 0.45,
      distanceExponent: 1.4,
      thickness: 1.0,
      scale: 1.05,
      samples: 8
    });
    composer.addPass(gtaoPass);
  }

  const bloomPass = new UnrealBloomPass(
    new THREE.Vector2(Math.max(1, Math.floor(w / 4)), Math.max(1, Math.floor(h / 4))),
    bloomStrength,
    bloomRadius,
    bloomThreshold
  );
  composer.addPass(bloomPass);

  const outputPass = new OutputPass();
  composer.addPass(outputPass);

  let fxaaPass = null;
  if (useFXAA) {
    fxaaPass = new ShaderPass(FXAAShader);
    fxaaPass.material.uniforms.resolution.value.set(1 / w, 1 / h);
    composer.addPass(fxaaPass);
  }

  return { composer, bloomPass, renderPass, gtaoPass, outputPass, fxaaPass, rt };
}
