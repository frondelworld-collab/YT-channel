# Open-World Roblox Cinematic Short — DESIGN PLAN
## "Gravity Turns Off At Noon" (Original `@Wuiby`-Style Adaptation)

---

## 1. Phase 1 — Reference Video & Channel Analysis
- **Reference Channel:** `https://www.youtube.com/@Wuiby`
- **Reference Video:** `https://youtube.com/shorts/ZEQSnjoKMAY` (*Walking Giant*, `1080×1440`, `60fps`, `140.62s`, `18` cuts / `7.7 cuts/min`)
- **Channel Catalog Observation:** `@Wuiby` covers surreal, high-stakes Roblox world anomalies (including `Gravity Turns Off At Noon 🌀`). All characters, world geography, plot twists, and script lines here are **100% original**.
- **Core `@Wuiby` Storytelling & Visual Grammar Applied:**
  1. **Immediate `0.00s` Hook & Low-Gap Narration (`am_adam`):** Opens directly at `0.00s` with calm awe before snapping into world-scale crisis by `3.36s`.
  2. **14-Part Hybrid Blocky Hero Silhouette:** Neon-green hoodie (`#0CFC0C`), navy pants (`#1E223A`), crisp `512×512` curved 2D face decals with active `6–8f` eyelid blinks (`>=30%` chromatic pop over the desaturated sandstone/sage/slate valley).
  3. **Sweeping Scale Contrasts:** Intimate tabletop close-ups (`9–11s`) alternating with wide aerial crane pullbacks (`26–32s`, `36–40s`, `56–59s`) and low-angle `8–13°` Dutch-tilted crisis shots (`16–26s`).
  4. **~78–83% Silence Pivot + Twist Ending:** Total silence/audio drop right on `"Click."` (`43.80s` = `75%`, peak impact `"slammed back"` at `47.4s` = `81%`), joyful relief (`51–53s`), then final spine-chilling `"12:01"` twist (`55–59s`).
  5. **Word-Level 1-Word Captions & Loud-Master Audio:** Montserrat ExtraBold 1-word captions centered at `y = 70%`, `-10.8 LUFS` / `-0.5 dBFS` sub-bass-weighted master.

---

## 2. Synchronized Narration Script (205 words, `0.00s -> 58.24s`, total render `59.20s`)
> *In this valley, the clocktower hasn't missed noon in three hundred years.* (`0.00–3.12s`)  
> *Today it struck twelve, and gravity turned off.* (`3.36–5.54s`)  
> *It started small in the town square.* (`5.54–7.52s`)  
> *Oak leaves stopped falling.* (`7.52–8.92s`)  
> *My mug floated straight off the table.* (`8.92–10.90s`)  
> *On the stone bridge, the river peeled off the rocks in shimmering silver spheres.* (`10.90–14.70s`)  
> *Then the wind shifted upward.* (`14.70–16.32s`)  
> *Benches, market crates, even the baker's red pickup lifted off the cobbles.* (`16.32–20.16s`)  
> *Villagers clung to fences and shutters, legs kicking in midair.* (`20.16–23.52s`)  
> *I grabbed a loose awning rope as my green hoodie billowed like a sail.* (`23.52–26.84s`)  
> *High above the valley, cottages, river spheres, and pine trees drifted toward the clouds.* (`26.84–31.08s`)  
> *Nobody knew why until I looked above the clocktower roof.* (`31.08–33.68s`)  
> *The golden pendulum had snapped free from its cradle.* (`33.68–36.40s`)  
> *It hovered over the spire like a second sun, pulling the entire world upward.* (`36.40–39.80s`)  
> *I kicked off a floating hay cart, lunged through the wind, and slammed it back inside.* (`39.80–43.80s`)  
> *Click.* (`43.80–44.80s`)  
> *For one heartbeat, the sky held still.* (`44.80–46.40s`)  
> *Then gravity slammed back.* (`46.40–47.92s`)  
> *Water thundered into the riverbed.* (`47.92–49.64s`)  
> *Leaves rained down like green snow.* (`49.64–51.40s`)  
> *We tumbled into soft hay, cheering.* (`51.40–53.44s`)  
> *People thought it was over.* (`53.44–54.68s`)  
> *Until the clock ticked 12:01, and the whole mountain behind town started to rise.* (`54.68–59.20s`)

---

## 3. Open-World Environment Layout (`scripts/open-world.js`)
Continuous `220m × 220m` valley with layered foreground, midground, and background depth:
- **Foreground & Midground Town Plaza (`z ∈ [-10, +24]`):**
  - Cobblestone plaza (`makeCobblePBRMaps`), half-timbered Roblox cottages (`x = -14..+16`), Baker's Stall with striped awning & trailing rope, floating wooden cafe table + ceramic coffee mug, wooden park benches, strapped market crates, hay cart + soft landing hay bales, baker's cherry-red Roblox pickup truck.
  - **Central Stone Clocktower (`x = 0, z = -4, h = 24m`):** Stepped masonry base, timber belfry arches, glowing **clock dial** (`12:00` golden hands ticking to `12:01` at `55.3s`), open spire cradle housing the **Giant Golden Brass Pendulum**.
- **River Gorge & Stone Arch Bridge (`z = -18`):**
  - `110m`-long clear flowing valley river with **`Reflector` planar reflections**, rippling **Fresnel water shader**, animated **Voronoi riverbed caustics**, and a 3-arch Roblox stone bridge (`x = 0, z = -18`).
- **Valley Terrain, Pine Forests & Background Mountain Range (`z = -35..-95`):**
  - Multi-octave sculpted grass valley + oak trees (crown foliage w/ Wind Sway + Subsurface Scattering) + pine woods + hero **North Peak Mountain (`z = -68`, snow-capped layered blocky massif)** that physically detaches and rises slowly with trailing pebbles at `55.5–59.2s`!
- **Sky, God-Rays & Clouds:** Full `220m` gradient sky dome (noon blue -> amber-slate zero-G shift -> crisp return), volumetric sun shafts, drifting blocky Roblox clouds, and low gorge mist cards.

---

## 4. Integration of All 12 Shaders & 6 Visual Keywords
| # | Technique / Keyword | Open-World Implementation (`scripts/roblox-graphics-fx.js`) |
|---|---|---|
| 1 | Procedural Noise | World-space 3D FBM grain (`uNoiseStrength`) across stone, wood, terrain, mountain rock |
| 2 | Normal Mapping | 512×512 Sobel normal maps (`cobbles`, `stoneBrick`, `woodPlank`, `brushedMetal`, `fabric`) + 8× aniso |
| 3 | Roughness Mapping | Wet cobble specular streaks, matte mortar, glossy brass/truck clearcoat, satin wood |
| 4 | Ambient Occlusion | Half-res `GTAOPass` (benchmarked in Phase 12) + ground/crevice shader AO + radial contact shadows |
| 5 | Soft Directional Shadows | `2048×2048` `PCFSoftShadowMap`, texel-snapped (`updateDynamicShadows`) tracking active hero/shot |
| 6 | Subsurface Scattering | Sun-backlit wrap translucency (`uSssStrength`) on oak/pine leaves, grass, and market awnings (`0` on plastic skin!) |
| 7 | Planar Reflections | Real `Reflector` underneath translucent river plane reflecting bridge, spire, cottages, and sky |
| 8 | Water Caustics | Animated dual-layer Voronoi caustics projected across submerged riverbed |
| 9 | Fresnel Rim Lighting | Upward-biased sky/sun rim separation (`uRimStrength`) framing blocky hero & props against depth |
| 10 | Volumetric Fog & Shafts | Exponential valley fog (`FogExp2`) + additive sun god-ray planes + drifting gorge mist |
| 11 | Emissive Bloom | Half-res `UnrealBloomPass` (`threshold: 0.86`) highlighting sun glints, clock dial, & hovering pendulum sun |
| 12 | ACES Filmic Tone Mapping | `THREE.ACESFilmicToneMapping` + `OutputPass` + crisp `FXAAShader` anti-aliasing |
| + | 6 Visual Keywords | Detailed blocky modeling, stylized Roblox shading, wind vertex sway (`uWindTime`), animated river shader, golden-noon atmospheric lighting, sweeping camera pullbacks |

---

## 5. Deterministic Gravity & Physics Simulation (`gravityState(t)`)
All world objects evaluate cleanly from time `t` with zero random jitter or popping:
- `t ∈ [0.00, 3.85]`: Normal noon (`g = 1.0`), gentle breeze, clock pendulum swings smoothly in cradle, hands hit `12:00` at `3.72s`.
- `t ∈ [3.85, 11.2]`: Soft zero-G onset (`g -> 0.25`): oak leaves pause mid-fall (`7.5s`), coffee mug + warm coffee droplets lift linearly w/ slow spin (`9.0s`).
- `t ∈ [11.2, 27.5]`: Full zero-G uplift (`g = 0.0`, upward wind gust `1.8x`): river sheet drops/thins while `32` glossy **silver water spheres** rise and orbit (`11.9–15.0s`); benches, crates, and red pickup truck rise smoothly with damped roll/pitch (`16.3–20.2s`); villagers kick smoothly while clinging to fence/shutters; hero grabs awning rope, legs trail in upward wind (`23.5–26.8s`).
- `t ∈ [27.5, 43.8]`: High-altitude drift & Pendulum Climax (`liftHeight` peaks at `t = 43.5s`); glowing golden pendulum hovers `8m` above broken spire casting golden aura; hero kicks off floating hay cart (`39.8s`), arcs smoothly into spire cradle, and slams pendulum home (`43.4–43.8s`).
- `t ∈ [43.80, 46.40]`: **Suspended Heartbeat Pause (`Click.`)**: velocity zeroes (`v = 0`) for `1.0s`, eerie still float before release.
- `t ∈ [46.40, 53.50]`: **Gravity Slams Back (`easeInCubic` fall + cushion squash)**: river spheres drop & merge back into full roaring river surface (`47.9–49.6s`); oak leaves shower down; truck/benches/crates settle smoothly back onto cobbles with gentle spring bounce; hero & villagers tumble onto soft hay bales (`51.5–53.4s`) raising arms in cheers.
- `t ∈ [54.68, 59.20]`: **12:01 Twist**: clock minute hand snaps to `12:01` (`55.2s`); massive North Mountain massif cracks upward with rising boulder debris (`55.8–59.2s`).
