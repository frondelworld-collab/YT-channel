# Style Comparison Matrix: `@ItsBaseplate` vs. `@Wuiby`

Reference sources studied for exact 1:1 replication:

1. **Ref 1 — `@ItsBaseplate` (*Until Sunrise 🐺*):** https://youtube.com/shorts/Zg61i8acd1k?si=XO9H3O6UrOstM0gJ  
   Channel profile reference: `ref/frames/channel_baseplate.png` (`1.47M` subscribers, `348` videos; visible Shorts hits: *Until Sunrise 🐺* `7.5M`, *You Won 👑* `3.7M`, *Stone Maker 🪨* `18M`, *Wooden Mask 🪵* `7.6M`, *Act NPC 🧍* `6.5M`, *Only Monster 😈* `16M`)
2. **Ref 2 — `@Wuiby` (*Walking Giant 🗿*):** https://youtube.com/shorts/ZEQSnjoKMAY?si=_cPqOawcrJ3cX3t8  
   Channel profile reference: `ref/frames/channel_wuiby.png` (`9.65K` subscribers, `22` videos)
3. **Ref 3 — `@Wuiby` (*Followed... 👣*):** https://youtube.com/shorts/9Hsml80Ml7I?si=jJgWbujlwC-PAjcr

*(All numbers below come directly from `ffprobe`, OpenCV scene/frame analysis, faster-whisper alignment, and visual frame inspection on the 3 downloaded 60fps master files — stored in `ref/metrics/` and `ref/frames/`.)*

---

## 1. Master Side-by-Side Specification

| Dimension | Mode A: `@ItsBaseplate` (`until_sunrise`) | Mode B1: `@Wuiby` — Colossal (`walking_giant`) | Mode B2: `@Wuiby` — Folklore (`followed`) |
|---|---|---|---|
| **Sub-Genre / Tone** | Survival rule-paradox thriller; clockwork countdown; ironic underdog win | Colossal-scale dread + lore-myth subversion (`"The old people were wrong"`) | Rite-of-passage anomaly; two-act human tyrant decoy → Act 3 cosmic dread |
| **Resolution / Aspect** | **`720 × 1280` (`9:16` vertical)** | **`1080 × 1440` (`3:4` tall portrait)** | **`1080 × 1440` (`3:4` tall portrait)** |
| **Frame Rate / Frames** | **`60.0 fps`** (`9,888` frames, `164.86s`) | **`60.0 fps`** (`8,434` frames, `140.62s`) | **`60.0 fps`** (`7,788` frames, `129.87s`) |
| **Video Encoding** | H.264 Main, `3,456.7 kb/s` | H.264 High, `4,076.7 kb/s` | H.264 High, `4,310.6 kb/s` |
| **Scene Cuts & Pace** | **`141` cuts · `51.3 cuts/min`** (avg `1.17s`, med `1.15s`, `0.27–2.42s`) | **`18` cuts · `7.7 cuts/min`** (avg `7.81s`, med `4.35s`, `0.28–22.48s`; 7 long `12.7–22.5s` drone sweeps + whip-pans) | **`69` cuts · `31.9 cuts/min`** (avg `1.88s`, med `1.33s`, `0.27–7.57s`) |
| **Camera Grammar** | Rapid hard beat-cuts every clause; `67–133ms` (`4–8f`) opening arrival zoom blur; slow push-ins; ECUs; `4–6°` tilts | Continuous sweeping aerial paths; `8–15°` banked Dutch tilts; `467–933ms` (`28–56f`) opener radial & whip-pan streak blurs; OTS table framing | Hybrid snap-cut zooms (`wide -> 70% face ECU -> rear walk`) + `4.6–7.6s` sweeping takes + `133–200ms` (`8–12f`) `180°` watchtower whip-pan |
| **Character Construction** | **100% 3D** strict **6-part rigid R6** blocks (`Head`, `Torso`, `L/R Arm`, `L/R Leg`; no elbow/knee bends) + 3D UGC hair/armor + **flat 2D face decals** + **flat 2D UV shirt/pants** | **100% 3D** **14-part hybrid R6-torso + R15-segmented-limb** blocks (visible elbow/knee/ankle joints) + 3D extruded clothing/brows/glasses/hats + **2D face decals** + **PBR fabric weave normals** | **100% 3D** **14-part hybrid R6-torso + R15-segmented-limb** blocks + 3D scarves/capes/brows/chains + **2D face decals** (w/ **6–8f active blinks**) + **PBR fabric weave normals** |
| **Protagonist Silhouette** | Bright horizontal yellow/black striped shirt + bright spiky blond hair against cool dark slate/navy (`#0C243C`) | Neon green `#0CFC0C` shirt + dark navy pants + black spiky hair & 3-headed glowing-cyan Cerberus wolf hat + satchel/ear pencil | Neon green `#0CFC0C` shirt + dark navy pants + black spiky hair & Cerberus cyan-eyed wolf hat |
| **Creatures & Giants** | Low-poly faceted Giant Wolf (`~25–35 studs`, yellow glowing slit eyes, hinged jaw, 3D fangs); knitted/voxel small animals | Towering `500+` stud rock-cliff giant w/ cracked-mud sole displacement, attached trees & **voxel cyan-white emissive eyes** | Sculpted/fur-normal wolves, bears, deer, White Stag, birds (`3D eyes`); dark `~30`-stud Fog Giant w/ **pure white circle eyes** |
| **Environment Tier** | **100% 3D** stylized low-poly village (`herringbone cobble`, `half-timbered houses`, `clocktower`, `3D pines`, `pyramid hills`, minimalist gradient sky) + fractured 3D floor void | **100% 3D** PBR-textured heightmap footprint crater + watchtower + stone gatehouse + study w/ **2D ink parchment maps & chalkboard** + heavy storm `Atmosphere` fog | **100% 3D** sculpted valley/mountains + forest trunks/faceted canopies + Great Hall + cottage + **2D alpha-cutout pixelated grass/flower cards** + shifting amber/gray `Atmosphere` fog |
| **Caption Style** | **1 word/screen**, bold grotesque sans (Inter/Roboto Bold), **100% lowercase, ZERO punctuation**, `#FFFFFF` white narration + **per-speaker colored dialogue** (wolf peach-orange, crowd cyan, mom rose, hero yellow), `~68–71%` down (avoids foreground faces/teeth), `~4.45%` height, `0–3f` snap | **1 word/screen**, bold geometric-rounded sans (Montserrat Bold), **Sentence Case + punctuation** (`.` `,`), **`#FFFFFF` white only**, **locked `~69.9–71.1%` down**, `4.31–5.49%` height, heavy black stroke + shadow, `0–3f` snap | **1 word/screen**, bold geometric-rounded sans (Montserrat Bold), **Sentence Case + punctuation** (`.` `,`), **`#FFFFFF` white only**, **locked `~69.8%` down**, `~4.31%` height, heavy black stroke + shadow, `0–3f` snap |
| **Word Count & WPM** | `712 words` · **`259.1 WPM`** (`109` sentences, mean `6.53w`) | `500 words` · **`213.3 WPM`** (`80` sentences, mean `6.25w`) | `594 words` · **`274.4 WPM`** (`67` sentences, mean `8.87w`) |
| **Voice & Pause Cap** | Tight narration (`97.9%` narration); **80.0% word gaps <= 50ms**; pause mean `239.5ms`, **hard cap `400ms`**; pitched monster reverb on `"PICK!"` | Measured deep narration (`98.2%` narration); **81.8% gaps <= 50ms**; pause mean `268.7ms`, **hard cap `480ms`** (`"Boom! [480ms]"`) | Rapid urgent storytelling (`91.3%` narration, `0%` dialogue until `82.9%` twist monologue); **80.9% gaps <= 50ms**; pause mean `224.4ms`, **hard cap `400ms`** |
| **Audio Loudness & EQ** | **`-14.1 LUFS`** · LRA `1.9 LU` · Peak `-0.5 dBFS` · `0` silences · Sub-bass `1.6%` / Voice-mid `72.2%` | **`-10.8 LUFS`** · LRA `3.8 LU` · Peak `+1.0 dBFS` · `0` silences · Sub-bass **`32.4%`** / Voice-mid `38.7%` | **`-12.6 LUFS`** · LRA `2.4 LU` · Peak `+0.6 dBFS` · `0` silences · Sub-bass **`23.8%`** / Voice-mid `44.5%` |

---

## 2. Invariant Cross-Channel DNA (Must Never Break in Either Mode)

Regardless of whether you target **`Baseplate Mode (9:16)`** or **`Wuiby Mode (3:4)`**, all 3 reference videos strictly enforce these **8 shared invariants**:

1. **Pure 1-Word Captions (`100%` compliance):** Never display 2+ words simultaneously. Keep center near `y = 70%` (`±2%`, except Baseplate teeth/mouth collision shifts), crisp dark outline + soft drop shadow, `<= 3 frames` (`<= 50ms`) snap-in.
2. **Cold Open `"In this [town/world]..."` at `0.00s`:** Hook completes rule + lethal/colossal stake + immediate personal threat (`"tonight"`, `"tomorrow"`, `"I walked out"`) in **`5.6%–6.1%` (`7.4–9.9s`, `26–42` words)** while Frame 1 already shows hero + looming monster/anomaly.
3. **82%–85% Decisive Pivot Rule:** Never reveal the real twist or rule-breaking survival mechanism early (`84.9%` in *Until Sunrise*, `82.1%` in *Walking Giant*, `82.9%` in *Followed*).
4. **3.3%–3.7% False Relief Beat:** Plant an apparent victory (`Leo saw orange sunrise`, `Town cheered & hugged me`, `Buried tyrant & stag`) that lasts only `4.7–5.7s` before snapping into dread or payoff.
5. **Sub-Half-Second Dead-Air Ban:** `80%–82%` of word-to-word gaps are `<= 50ms`; inter-sentence gaps sit at `200–280ms`; `0` dead silences; longest dramatic freeze pause is strictly **`<= 480ms`** (`<= 400ms` in Baseplate / *Followed*).
6. **Zero Adjectives / Concrete Physical Telling:** Zero words like *scary/terrifying/creepy*; dread comes from concrete similes (`"eyes like two lanterns"`, `"Teeth as long as my arm"`, `"antlers like dead branches"`) and physical tells (`"legs were shaking"`, `"went pale"`, `"holding empty leashes"`).
7. **High-Chroma Hero Against Muted 3D World:** Environments stay desaturated (`#0C243C`, `#6C6C54`, `#9C846C`, `#0C3C0C`, `#9CB4B4`) while the protagonist wears out-of-gamut primaries (`#0CFC0C` neon green or `#FFE020` / `#0C0C0C` yellow-black stripes).
8. **3D Worlds & Blocky Humanoids + 2D Decal Faces:** Characters and environments are **always true 3D** with perspective foreshortening and cast shadows; **only** humanoid facial expressions, clothing prints/weaves, parchment diagrams, and small ground grass/flower billboards use 2D assets.

---

## 3. Production Engine Routing Matrix

Choose the rendering backend based on what tools/environments the user wants:

| Workflow Path | Best For | Key Integration & Skills Used |
|---|---|---|
| **Path A: HyperFrames + Three.js + GSAP (`templates/hyperframes-short-starter/`)** | Autonomous end-to-end automated rendering to MP4 in this sandbox or Studio with zero manual UI clicks | `hyperframes`, `hyperframes-core`, `hyperframes-animation` (`adapters/three.md`), `hyperframes-media`, `threejs-*`, `gsap-timeline`, `ffmpeg` |
| **Path B: Roblox Studio + Moon Animator + Blender Export (Authentic Baseplate/Wuiby Pipeline)** | Generating `.blend` / `.rbxlx` / Lua rigs & animations matching Baseplate's exact toolchain (Roblox Studio + Caution's Blender plugin + Moon Animator + OBS / Cycles/EEVEE -> HyperFrames caption/SFX composite) | `character-rigging`, `pose-library-design`, `3d-asset-generation`, `hyperframes` (for final `1-word` caption & audio mastering pass) |
| **Path C: OpenMontage / Blender Headless Renders Composited in HyperFrames** | High-detail PBR/volumetric Wuiby environments rendered as 60fps PNG/MP4 plates from Blender or `threejs_world`, then cut + whip-blurred + captioned + ducked-mixed in HyperFrames | `3d-asset-generation`, `threejs-world-generation`, `ffmpeg`, `hyperframes`, `hyperframes-media` |
