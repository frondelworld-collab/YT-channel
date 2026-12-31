# Phase 12 — Open-World Graphics Test & Validation Report

## 1. Playable Test Render Summary
- **Output Artifact:** `renders/phase12_openworld_test.mp4` (`19.7 MB`)
- **Video Stream:** `h264 (High)`, `720×1280` (`9:16` portrait), `60 fps` (`nb_frames = 720`), `12.00s` (`1.5s–13.5s` timeline window covering valley/clocktower -> noon strike -> oak leaves & wind sway -> floating coffee mug -> bridge, planar river reflections, Voronoi caustics, and mirror silver water spheres)
- **Audio Stream:** `aac (LC)`, `44.1 kHz`, stereo, `192 kbps`, synchronized narration (`am_adam`), clock chimes, reverse-whoosh, and crystal water peel SFX (`-11.1 LUFS` master).

## 2. Matched Before-vs-After Comparison (`inspection/phase12/before_after_comparison.jpg`)
Evaluated at identical camera angles, poses, character geometry, and timestamps (`1.5s`, `7.2s`, `13.5s`):
1. **`1.5s` Clocktower & Valley:** Replaced flat gray masonry and opaque flat blue river strip with Sobel stone-brick normal/roughness maps, sunlit directional shadows, glowing clock dial halo, cobblestone plaza specular sheen, sky-gradient dome, drifting blocky clouds, and river water reflections.
2. **`7.2s` Town Square & Hero:** Upgraded flat dark shadows and untextured props into beveled wood-plank normals/roughness on cafe table/benches, wet cobble specular streaks, backlit Subsurface Scattering (`uSssStrength: 0.48`) + Wind Sway on oak crowns (`0.0` SSS preserved strictly on hero vinyl skin/hoodie), grounded contact shadow disc, and Fresnel rim separation.
3. **`13.5s` Stone Bridge & Silver Water Spheres:** Replaced opaque matte water and dull gray balls with live `Reflector` planar bridge-arch reflections underneath translucent animated Fresnel water, Voronoi riverbed caustics, and mirror-chrome rising silver spheres.

## 3. Motion Smoothness & Frame-Pacing Inspection
- **60fps Hero Walk & Turn (`inspection/phase12/hero_walk_60fps_strip.jpg`):** 6 consecutive `16.6ms` frames verified smooth arm/leg swing, grounded contact shadow tracking, zero ghosting, zero duplicate meshes, and zero foot sliding.
- **60fps River Reflection & Spheres (`inspection/phase12/motion_60fps_strip.jpg`):** Verified continuous smooth vertical lift of mirror spheres over stable planar reflections without shadow flickering or popping.

## 4. SwiftShader Performance & Optimization Telemetry
| Configuration | Workers | Capture Time / Frame | Notes |
|---|---:|---:|---|
| Baseline w/ `EffectComposer` + `4x MSAA` HalfFloat (`1080×1440` ref) | 2 | ~10.8s/frame | Software HalfFloat bottleneck |
| `720×1280` w/ `HalfFloat` `EffectComposer` + `FXAA` | 4 | ~4.10s/frame | 4-worker SwiftShader thread contention |
| Single-pass `ACES` + `antialias: false` + `1-octave fxNoise` (`before dedup`) | 1 | 3.90s/frame | Redundant `onUpdate` + `hf-seek` double render |
| **Final Optimized (`safeEvaluate` dedup + matte PMREM cull + `aniso=2`)** | **2** | **1.41s/frame** (`8m 30s` / 360f) | **~2.8x faster** vs un-deduped baseline |

## 5. Pre-Phase-13 Refinements Identified & Applied
1. Rotated `dialTex` by `Math.PI / 2` so Roman numeral `XII` sits cleanly at 12 o'clock top center.
2. Oriented hero into a 3/4 face pose (`-0.58` rad) during `8.9–19.5s` (`Shot 4`) so his shocked eyes remain clearly visible alongside the floating mug.
