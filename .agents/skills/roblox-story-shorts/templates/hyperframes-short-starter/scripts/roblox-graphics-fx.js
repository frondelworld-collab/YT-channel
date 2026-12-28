import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.181.2/+esm";
import { RoomEnvironment } from "https://cdn.jsdelivr.net/npm/three@0.181.2/examples/jsm/environments/RoomEnvironment.js/+esm";
import { EffectComposer } from "https://cdn.jsdelivr.net/npm/three@0.181.2/examples/jsm/postprocessing/EffectComposer.js/+esm";
import { RenderPass } from "https://cdn.jsdelivr.net/npm/three@0.181.2/examples/jsm/postprocessing/RenderPass.js/+esm";
import { UnrealBloomPass } from "https://cdn.jsdelivr.net/npm/three@0.181.2/examples/jsm/postprocessing/UnrealBloomPass.js/+esm";
import { OutputPass } from "https://cdn.jsdelivr.net/npm/three@0.181.2/examples/jsm/postprocessing/OutputPass.js/+esm";

/**
 * Reusable Roblox Studio "Future Lighting" Graphics Enhancement Library
 * Preserves 100% blocky Roblox aesthetic while applying PBR textures, IBL reflections,
 * procedural micro-grain, Fresnel rim lighting, soft shadows, water/puddle shaders,
 * animated wind/mist wisps, and high-threshold emissive bloom.
 */

// ---------------------------------------------------------------------------
// 1. IBL Environment Reflections (fixes flat black metal/glass look)
// ---------------------------------------------------------------------------
export function setupStudioEnvironment(renderer, scene, intensity = 0.55) {
  const pmrem = new THREE.PMREMGenerator(renderer);
  pmrem.compileEquirectangularShader();
  const room = new RoomEnvironment();
  const envTex = pmrem.fromScene(room, 0.04).texture;
  scene.environment = envTex;
  scene.environmentIntensity = intensity;
  room.dispose();
  pmrem.dispose();
  return envTex;
}

// ---------------------------------------------------------------------------
// 2. Selective Procedural Noise + Fresnel Rim + Base AO Shader Hook (Gist #01, #04, #09)
// ---------------------------------------------------------------------------
export function injectRobloxShader(material, {
  noiseStrength = 0.045,
  noiseScale = 1.8,
  rimColor = 0xa5f3fc,
  rimStrength = 0.28,
  rimPower = 3.6,
  groundAO = 0.0,
  aoHeight = 0.75
} = {}) {
  const rimCol = new THREE.Color(rimColor);
  const key = `rbfx_${noiseStrength}_${noiseScale}_${rimCol.getHexString()}_${rimStrength}_${rimPower}_${groundAO}_${aoHeight}`;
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

    shader.vertexShader = shader.vertexShader
      .replace(
        "#include <common>",
        `#include <common>
        varying vec3 vFxWorldPos;`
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
        uniform float uNoiseStrength;
        uniform float uNoiseScale;
        uniform vec3 uRimColor;
        uniform float uRimStrength;
        uniform float uRimPower;
        uniform float uGroundAO;
        uniform float uAoHeight;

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
          float n = fxNoise(vFxWorldPos * uNoiseScale) * 0.65 + fxNoise(vFxWorldPos * (uNoiseScale * 2.7)) * 0.35;
          diffuseColor.rgb *= (1.0 + (n - 0.5) * uNoiseStrength * 2.0);
        }
        if (uGroundAO > 0.0001) {
          float ao = smoothstep(-0.05, uAoHeight, vFxWorldPos.y);
          diffuseColor.rgb *= mix(1.0 - uGroundAO, 1.0, ao);
        }`
      )
      .replace(
        "#include <dithering_fragment>",
        `if (uRimStrength > 0.0001) {
          vec3 viewDir = normalize(vViewPosition);
          float fres = pow(1.0 - clamp(abs(dot(normalize(normal), viewDir)), 0.0, 1.0), uRimPower);
          gl_FragColor.rgb += uRimColor * fres * uRimStrength;
        }
        #include <dithering_fragment>`
      );
  };
  material.needsUpdate = true;
  return material;
}

// ---------------------------------------------------------------------------
// 3. Procedural Normal & Roughness Texture Generators (Gist #02, #03)
// ---------------------------------------------------------------------------
export function makeTileNormalAndRoughness(nx, ny, rx, ry, { dampSpots = true, baseRough = 0.34, groutRough = 0.88 } = {}) {
  const size = 256;
  const hCanvas = document.createElement("canvas");
  hCanvas.width = size; hCanvas.height = size;
  const hCtx = hCanvas.getContext("2d");

  const rCanvas = document.createElement("canvas");
  rCanvas.width = size; rCanvas.height = size;
  const rCtx = rCanvas.getContext("2d");

  // Height map: bright tile faces, dark recessed grout + subtle stone bevels
  hCtx.fillStyle = "#dcdcdc";
  hCtx.fillRect(0, 0, size, size);

  const br = Math.round(baseRough * 255);
  const gr = Math.round(groutRough * 255);
  rCtx.fillStyle = `rgb(${br},${br},${br})`;
  rCtx.fillRect(0, 0, size, size);

  // Subtle tile-to-tile sheen & micro-grain variation
  for (let ty = 0; ty < ny; ty++) {
    for (let tx = 0; tx < nx; tx++) {
      const w = size / nx, h = size / ny;
      const x = tx * w, y = ty * h;
      const v = br + (((tx * 37 + ty * 73) % 24) - 12);
      const vc = Math.max(20, Math.min(245, v));
      rCtx.fillStyle = `rgb(${vc},${vc},${vc})`;
      rCtx.fillRect(x + 2, y + 2, w - 4, h - 4);
    }
  }

  // Glossy damp streaks on floor tiles
  if (dampSpots) {
    for (let i = 0; i < 6; i++) {
      const px = ((i * 89 + 41) % (size - 40)) + 20;
      const py = ((i * 131 + 29) % (size - 40)) + 20;
      const grad = rCtx.createRadialGradient(px, py, 4, px, py, 34);
      grad.addColorStop(0, "rgba(22, 22, 22, 0.78)");
      grad.addColorStop(1, "rgba(22, 22, 22, 0)");
      rCtx.fillStyle = grad;
      rCtx.beginPath(); rCtx.arc(px, py, 34, 0, Math.PI * 2); rCtx.fill();
    }
  }

  // Grout channels (height dip + high matte roughness)
  hCtx.strokeStyle = "#363636";
  hCtx.lineWidth = 5;
  rCtx.strokeStyle = `rgb(${gr},${gr},${gr})`;
  rCtx.lineWidth = 5;
  for (let i = 0; i <= nx; i++) {
    const x = (i / nx) * size;
    hCtx.beginPath(); hCtx.moveTo(x, 0); hCtx.lineTo(x, size); hCtx.stroke();
    rCtx.beginPath(); rCtx.moveTo(x, 0); rCtx.lineTo(x, size); rCtx.stroke();
  }
  for (let j = 0; j <= ny; j++) {
    const y = (j / ny) * size;
    hCtx.beginPath(); hCtx.moveTo(0, y); hCtx.lineTo(size, y); hCtx.stroke();
    rCtx.beginPath(); rCtx.moveTo(0, y); rCtx.lineTo(size, y); rCtx.stroke();
  }

  // Convert heightmap to tangent-space normal map via Sobel filter
  const hData = hCtx.getImageData(0, 0, size, size).data;
  const nCanvas = document.createElement("canvas");
  nCanvas.width = size; nCanvas.height = size;
  const nCtx = nCanvas.getContext("2d");
  const nImg = nCtx.createImageData(size, size);
  const strength = 2.6;
  const sampleH = (x, y) => {
    const wx = ((x % size) + size) % size;
    const wy = ((y % size) + size) % size;
    return hData[(wy * size + wx) * 4] / 255.0;
  };
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const dx = (sampleH(x + 1, y) - sampleH(x - 1, y)) * strength;
      const dy = (sampleH(x, y + 1) - sampleH(x, y - 1)) * strength;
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

  const normalMap = new THREE.CanvasTexture(nCanvas);
  normalMap.wrapS = THREE.RepeatWrapping; normalMap.wrapT = THREE.RepeatWrapping;
  normalMap.repeat.set(rx, ry);

  const roughnessMap = new THREE.CanvasTexture(rCanvas);
  roughnessMap.wrapS = THREE.RepeatWrapping; roughnessMap.wrapT = THREE.RepeatWrapping;
  roughnessMap.repeat.set(rx, ry);

  return { normalMap, roughnessMap };
}

export function makeBrushedMetalMaps(rx = 4, ry = 2) {
  const size = 256;
  const nCanvas = document.createElement("canvas");
  nCanvas.width = size; nCanvas.height = size;
  const nCtx = nCanvas.getContext("2d");
  nCtx.fillStyle = "rgb(128,128,255)";
  nCtx.fillRect(0, 0, size, size);

  const rCanvas = document.createElement("canvas");
  rCanvas.width = size; rCanvas.height = size;
  const rCtx = rCanvas.getContext("2d");
  rCtx.fillStyle = "rgb(72,72,72)";
  rCtx.fillRect(0, 0, size, size);

  for (let y = 0; y < size; y += 2) {
    const shade = 118 + ((y * 53) % 20);
    nCtx.fillStyle = `rgb(128,${shade},255)`;
    nCtx.fillRect(0, y, size, 1);
    const rv = 54 + ((y * 37) % 44);
    rCtx.fillStyle = `rgb(${rv},${rv},${rv})`;
    rCtx.fillRect(0, y, size, 2);
  }
  const normalMap = new THREE.CanvasTexture(nCanvas);
  normalMap.wrapS = THREE.RepeatWrapping; normalMap.wrapT = THREE.RepeatWrapping;
  normalMap.repeat.set(rx, ry);
  const roughnessMap = new THREE.CanvasTexture(rCanvas);
  roughnessMap.wrapS = THREE.RepeatWrapping; roughnessMap.wrapT = THREE.RepeatWrapping;
  roughnessMap.repeat.set(rx, ry);
  return { normalMap, roughnessMap };
}

export function makeFabricNormalMap(rx = 3, ry = 3) {
  const size = 128;
  const c = document.createElement("canvas");
  c.width = size; c.height = size;
  const ctx = c.getContext("2d");
  ctx.fillStyle = "rgb(128,128,255)";
  ctx.fillRect(0, 0, size, size);
  for (let y = 0; y < size; y += 4) {
    for (let x = 0; x < size; x += 4) {
      const shift = ((x + y) / 4) % 2 === 0 ? 142 : 114;
      ctx.fillStyle = `rgb(${shift},${shift === 142 ? 116 : 140},255)`;
      ctx.fillRect(x, y, 2, 2);
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping; tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(rx, ry);
  return tex;
}

// ---------------------------------------------------------------------------
// 4. Water / Puddle Shader (Gist #03 Roughness + #07/#08 Ripple Caustics)
// ---------------------------------------------------------------------------
export function createPuddleGroup(w = 4.6, d = 2.4) {
  const c = document.createElement("canvas");
  c.width = 256; c.height = 128;
  const ctx = c.getContext("2d");
  ctx.clearRect(0, 0, 256, 128);

  const grad = ctx.createRadialGradient(128, 64, 18, 128, 64, 120);
  grad.addColorStop(0, "rgba(180, 232, 255, 0.92)");
  grad.addColorStop(0.7, "rgba(120, 195, 235, 0.72)");
  grad.addColorStop(1, "rgba(120, 195, 235, 0)");
  ctx.fillStyle = grad;
  ctx.beginPath(); ctx.ellipse(128, 64, 122, 58, 0, 0, Math.PI * 2); ctx.fill();
  const alphaTex = new THREE.CanvasTexture(c);

  const rC = document.createElement("canvas");
  rC.width = 128; rC.height = 128;
  const rCtx = rC.getContext("2d");
  function drawRipples(t) {
    rCtx.fillStyle = "rgb(128,128,255)";
    rCtx.fillRect(0, 0, 128, 128);
    for (let k = 0; k < 4; k++) {
      const r = ((t * 28 + k * 28) % 60) + 4;
      const a = Math.max(0, 1 - r / 64);
      rCtx.strokeStyle = `rgba(165, 165, 255, ${a * 0.55})`;
      rCtx.lineWidth = 3;
      rCtx.beginPath(); rCtx.arc(64, 64, r, 0, Math.PI * 2); rCtx.stroke();
    }
  }
  drawRipples(0.4);
  const normalTex = new THREE.CanvasTexture(rC);
  normalTex.wrapS = THREE.RepeatWrapping; normalTex.wrapT = THREE.RepeatWrapping;
  normalTex.repeat.set(2, 2);

  const mat = new THREE.MeshStandardMaterial({
    color: 0x0f2537,
    roughness: 0.04,
    metalness: 0.62,
    envMapIntensity: 1.85,
    alphaMap: alphaTex,
    normalMap: normalTex,
    normalScale: new THREE.Vector2(0.45, 0.45),
    transparent: true,
    opacity: 0.88,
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
// 5. Soft Contact Shadow Discs & Soft Billboard Steam / Glow Sprites
// ---------------------------------------------------------------------------
let _contactTex = null;
export function createContactShadow(radius = 1.35, opacity = 0.42) {
  if (!_contactTex) {
    const c = document.createElement("canvas");
    c.width = 128; c.height = 128;
    const ctx = c.getContext("2d");
    const g = ctx.createRadialGradient(64, 64, 6, 64, 64, 62);
    g.addColorStop(0, "rgba(2, 6, 23, 1)");
    g.addColorStop(0.55, "rgba(2, 6, 23, 0.45)");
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
  g.addColorStop(0.35, "rgba(255,255,255,0.45)");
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
  // Luminous full moon + halo visible through overhead viaduct opening
  const moonDisc = new THREE.Mesh(
    new THREE.CircleGeometry(3.2, 24),
    new THREE.MeshBasicMaterial({ color: 0xf8fafc, fog: false })
  );
  moonDisc.position.set(-14, 28, -28);
  group.add(moonDisc);
  const moonHalo = createSoftGlowSprite(0xbae6fd, 18, 0.45);
  moonHalo.position.set(-14, 28, -27.5);
  group.add(moonHalo);

  // Drifting stylized blocky Roblox cloud puffs overhead
  const cloudMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.9, emissive: 0x334155, emissiveIntensity: 0.35 });
  const clouds = [];
  for (let i = 0; i < 6; i++) {
    const cg = new THREE.Group();
    const b1 = new THREE.Mesh(new THREE.BoxGeometry(8 + (i % 3) * 3, 1.4, 3.6), cloudMat);
    const b2 = new THREE.Mesh(new THREE.BoxGeometry(4.5, 1.2, 2.8), cloudMat);
    b2.position.set(1.2, 0.9, 0.2);
    cg.add(b1, b2);
    cg.position.set(-40 + i * 16, 22 + (i % 2) * 3, -18 - (i % 3) * 6);
    group.add(cg);
    clouds.push({ mesh: cg, baseX: cg.position.x, speed: 0.6 + (i % 3) * 0.25 });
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
// 7. Dynamic Texel-Snapped 2048x2048 Soft Shadow Rig (Gist #05)
// ---------------------------------------------------------------------------
export function updateDynamicShadows(keyLight, targetX, targetZ, frustumHalf = 18) {
  const texelSize = (frustumHalf * 2) / 1536;
  const sx = Math.round(targetX / texelSize) * texelSize;
  const sz = Math.round(targetZ / texelSize) * texelSize;
  keyLight.target.position.set(sx, 0, sz);
  keyLight.target.updateMatrixWorld();
  keyLight.position.set(sx + 14, 24, sz + 18);
}

// ---------------------------------------------------------------------------
// 8. Tuned Selective Emissive Bloom + ACES Post-Processing Pipeline (Gist #11, #12)
// ---------------------------------------------------------------------------
export function createPostPipeline(renderer, scene, camera, w, h, {
  bloomStrength = 0.28,
  bloomRadius = 0.42,
  bloomThreshold = 0.86
} = {}) {
  const composer = new EffectComposer(renderer);
  composer.setSize(w, h);
  composer.setPixelRatio(1);

  const renderPass = new RenderPass(scene, camera);
  composer.addPass(renderPass);

  // Bloom is a multi-pass soft Gaussian glow; half-res runs 4x faster on CPU/GPU with zero quality loss
  const bloomPass = new UnrealBloomPass(
    new THREE.Vector2(Math.max(1, Math.floor(w / 2)), Math.max(1, Math.floor(h / 2))),
    bloomStrength,
    bloomRadius,
    bloomThreshold
  );
  composer.addPass(bloomPass);

  const outputPass = new OutputPass();
  composer.addPass(outputPass);

  return { composer, bloomPass, renderPass, outputPass };
}
