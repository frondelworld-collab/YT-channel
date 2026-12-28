# Roblox Story Shorts — Graphics & Smoothness Audit Report

**Audited Files:**
- Production short engine: `videos/platform-zero-v2/scripts/subway-world.js` (1,190 lines) & rendered `videos/platform-zero-v2/out.mp4` (`1080×1440`, `60fps`, `20.000s`, `1,200` frames)
- Reusable starter engine: `.agents/skills/roblox-story-shorts/templates/hyperframes-short-starter/scripts/roblox-world.js` (660 lines)
- Composition shell: `videos/platform-zero-v2/compositions/scene-3d.html`

---

## 1. Visual Identity Baseline (What Must Be Preserved)
- **Blocky Roblox Proportions:** `2.0 × 2.0 × 1.0` beveled torso, 14-part hybrid R15 limbs, cylindrical head (`1.28 × 1.12`) with `512×512` 2D curved expression decals (`anxious_squiggle`, `blink_shut`, `cheerful_open`, `mild_gasp`, `sinister_grin`, `extreme_scream`).
- **Character & Environment Identity:** Neon green `#0CFC0C` courier hoodie (`PZ-09` badge), `#1E223A` cargo pants, dark courier cap, cyan headphones, yellow backpack stripe, and bright subway station (`Platform 0`, yellow tactile edge, sunken rails, crimson benches, silver/crimson subway train, Seat 9 doppelganger).
- **Audio & Narrative:** Exact Kokoro `am_adam` `-12.6 LUFS` mastered voiceover, 14-cut story beat sequence, and `1`-word centered captions (`y = 70%`).

---

## 2. Identified Visual, Shader & Smoothness Root Causes

| # | Defect Category | Exact Code Cause (`subway-world.js` / `roblox-world.js`) | Visible Artifact in `out.mp4` |
|---|---|---|---|
| **1** | **Zero IBL / Environment Reflections** | `scene.environment` is unset (`null`) in both engines. | High-metalness surfaces (`railSteelMat` 0.85, `carSteel` 0.72, `chromeMat` 0.80, `window9Mat` 0.78) reflect black void (`#000000`) instead of station/sky highlights, looking like flat matte plastic. |
| **2** | **Flat Procedural Textures (`no normal/roughness`)** | `makeTileTex()`, `makeShirtTex()`, `makePantsTex()` supply only `map` (`albedo`). Zero `normalMap`, `roughnessMap`, or world-space noise (Gist `#01–#03`). | Ceramic floors, subway walls, train panels, and benches have uniform specular sheen with zero grout depth, zero surface grain, and zero glossy-vs-matte variation. |
| **3** | **Static & Low-Res Shadow Frustum (`1024×1024`)** | `keySun.shadow` stays centered at `(0,0,0)` across `48×40` studs at `1024²`. | Distant cuts (Shot 4 `x=60`, Shot 5 `x=100`, Shots 12–14 `x=-9`) fall near/outside shadow bounds; characters lack crisp grounded contact shadows (`Gist #05`). |
| **4** | **Missing Ambient Occlusion & Fresnel Rim** | Pure `MeshStandardMaterial` with no crease AO (`Gist #04`) and no grazing-angle rim (`Gist #09`). | Column bases, train corners, and foreground characters blend flatly into walls with weak silhouette separation. |
| **5** | **No Emissive Bloom or Light Halos** | Direct render without `EffectComposer` / `UnrealBloomPass` (`Gist #11`). | Glowing neon signs (`PLATFORM 0`), overhead LED tubes, `00:10` clock, train headlights, and phone screen stop hard at polygon edges without soft atmospheric glow. |
| **6** | **Hard-Edged Overlapping Steam Spheres** | `steamPuffs` uses 6 low-poly `SphereGeometry(0.55)` solids with uniform opacity (`12.0s hissed`). | Renders as visible overlapping translucent circles along the doorway sill instead of soft rising steam mist. |
| **7** | **High-Frequency Sine Camera Jitter** | `sx = Math.sin(ct * 47.0) * sh` (`~7.5 Hz` oscillation on lines 965–966). | Produces mechanical buzz/jitter on rails and panic shots instead of organic weighted handheld sway. |
| **8** | **Pose Snaps & Single-Joint Stiffness** | Hard `if (ct < ...)` branch cuts without smooth intra-shot torso counter-rotation, ankle roll, or smooth step weight transfer. | Hero steps onto yellow line (`14.3–15.5s`) and turns for reaction (`19.2s`) feel rigid/robotic compared to smooth Roblox Moon Animator motion curves. |
| **9** | **No Outdoor Sky/Cloud Skylight Depth** | Solid flat `ceilingDeck` closes entire station roof (`y=12.0`) over flat `scene.background`. | Removes upper sky parallax, twilight cloud depth, and natural moonlight rim separation. |
| **10** | **Missed Puddle/Floor Specular Detail** | Floor tiles have flat `roughness: 0.48` uniformly. | No reflective platform puddle / floor dampness catching neon signs or headlights (`Gist #03`, `#07`). |

---

## 3. Target Enhancement Plan (Strict Style-Preservation Mode)
Apply the Gist `shader-guide.md` (`01` through `12`) and the 6 cinematic techniques **selectively** without replacing Roblox blocky proportions or story/audio:
1. Build reusable `roblox-graphics-fx.js` (IBL `RoomEnvironment`, procedural noise + normal + roughness map generators, custom `onBeforeCompile` Fresnel Rim + world-space micro-grain shader injection, dynamic texel-snapped `2048²` shadow rig + contact shadow decals, soft billboard mist/wind particles, water/puddle shimmer shader, and tuned `EffectComposer` + subtle `UnrealBloomPass` + `ACESFilmicToneMapping`).
2. Upgrade animation & camera smoothness with weighted ease curves (`quintic`, `smoothstep`), dual-octave handheld sway (`0.7Hz + 1.5Hz`), multi-joint walk/turn weight shifts, and gentle climax camera pullback.
3. Build and render a **12-second Before-vs-After Graphics Test** first, inspect the rendered MP4 frames & render speed, then roll the verified enhancement into both `videos/platform-zero-v2/` and `.agents/skills/roblox-story-shorts/templates/hyperframes-short-starter/`.
