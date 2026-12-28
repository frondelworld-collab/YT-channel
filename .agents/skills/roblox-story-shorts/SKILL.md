---
name: roblox-story-shorts
description: Produce 60fps Roblox animated folk-horror / dark-fantasy story Shorts 100% matching @ItsBaseplate (9:16 R6 rapid-cut thriller) and @Wuiby (3:4 14-part hybrid whip-pan dread). Covers scripts, hooks, 83% twists, 3D+2D character rigging, 2D decal swaps/blinks, 3D worlds, lighting, 1-word captions, and LUFS audio mastering.
---

# Roblox Story Shorts — 1:1 Style Replication Skill

Use this skill whenever the user asks to write, storyboard, rig, animate, caption, mix, or render a Roblox animated storytelling YouTube Short matching `@ItsBaseplate` or `@Wuiby`.

## Reference Videos Studied (Exact Ground-Truth Sources)

1. **`@ItsBaseplate` — *Until Sunrise 🐺*** (`1.47M` subs, `7.5M` views):  
   https://youtube.com/shorts/Zg61i8acd1k?si=XO9H3O6UrOstM0gJ  
   *(Captured reference sheets & metrics: `ref/frames/until_sunrise/`, `ref/frames/channel_baseplate.png`, `ref/metrics/until_sunrise_metrics.json`)*
2. **`@Wuiby` — *Walking Giant 🗿*** (`9.65K` subs):  
   https://youtube.com/shorts/ZEQSnjoKMAY?si=_cPqOawcrJ3cX3t8  
   *(Captured reference sheets & metrics: `ref/frames/walking_giant/`, `ref/frames/channel_wuiby.png`, `ref/metrics/walking_giant_metrics.json`)*
3. **`@Wuiby` — *Followed... 👣***:  
   https://youtube.com/shorts/9Hsml80Ml7I?si=jJgWbujlwC-PAjcr  
   *(Captured reference sheets & metrics: `ref/frames/followed/`, `ref/metrics/followed_metrics.json`)*

---

## Core Construction Truths (3D vs. 2D — Never Violate)

| Layer | Verdict | Exact Spec |
|---|---|---|
| **Characters** | **100% 3D Blocky Roblox Mesh + 2D Face Decals + 2D/PBR Cloth** | `@ItsBaseplate` uses strict **6-part rigid R6** (`Head`, `Torso`, `L/R Arm`, `L/R Leg`; **no elbow/knee joints**). `@Wuiby` uses **14-part hybrid** (`Head`, solid 1-piece `Torso`, 3-segment `Upper/Lower/Hand` arms & `Upper/Lower/Foot` legs allowing 90° bends). Both apply **flat 2D expression decals** on the cylindrical head front (`6–8 frame` active blinks in Wuiby) and 3D UGC hair/hats/glasses (+ 3D white brows on elder NPCs). *(See `ref/03-characters-and-rigging.md`.)* |
| **Environments** | **100% True 3D Architecture & Heightmap Terrain + 2D Foliage/Map Cards** | Never fake backgrounds with 2D matte backdrops. Build full 3D half-timbered houses, watchtowers, Great Halls, open interior-to-exterior windows, 3D trunks + faceted low-poly leaf blobs/cones, `Atmosphere` fog, plus **2D alpha-cutout pixelated grass/flower cards** and **3D scrolls/chalkboards mapped with 2D red-ink maps**. *(See `ref/04-environments-lighting-vfx.md`.)* |
| **Captions** | **Strictly 1 Word / Screen (`y ≈ 70%`)** | `@ItsBaseplate`: `57px` @ `720×1280`, **lowercase + zero punctuation**, `#FFFFFF` narration + speaker-colored dialogue (`#F5CEB0`, `#93E0F5`, `#F1AFC9`, `#FAF97F`). `@Wuiby`: `62–79px` @ `1080×1440`, **Sentence Case + punctuation**, `#FFFFFF` only, locked `69.8%–71.1%` center, `5–6px` black stroke, `0–3 frame` snap-pop. *(See `ref/05-animation-camera-captions-audio.md`.)* |

---

## Mode Selection Matrix (Pick One Before Writing Code or Script)

| Parameter | Mode A: `@ItsBaseplate` | Mode B1: `@Wuiby` (Colossal) | Mode B2: `@Wuiby` (Folklore) |
|---|---|---|---|
| **Canvas / FPS** | **`720 × 1280` (`9:16`) @ `60fps`** | **`1080 × 1440` (`3:4`) @ `60fps`** | **`1080 × 1440` (`3:4`) @ `60fps`** |
| **Word Budget / WPM** | `660–720w` (`250–265 WPM`, `~160s`) | `485–520w` (`205–225 WPM`, `~140s`) | `570–610w` (`265–275 WPM`, `~130s`) |
| **Script Template** | `templates/script-paradox-baseplate.md` | `templates/script-colossus-wuiby.md` | `templates/script-rite-anomaly-wuiby.md` |
| **Cuts / Camera** | **`~51 cuts/min`** (median `1.15s`; `67–133ms` arrival blur; tight ECUs, `4–6°` tilts, rapid `16–22f` panic cuts) | **`~8 cuts/min`** (`0.28–22.48s` w/ `7` long `12.7–22.5s` crane sweeps, `8–15°` Dutch tilts, `467–933ms` opener/whip radial blurs) | **`~32 cuts/min`** (`1.33s` med; wide -> `70%` face snap-cuts + `133–200ms` (`8–12f`) `180°` whip-pans) |
| **Hero Design** | `6-part R6`, ~9–10 yellow/black stripes (`#FFE020/#0C0C0C`, `#FCE4B4` hands) + blond hair | `14-part Hybrid`, neon green `#0CFC0C` shirt + navy `#1E223A` pants + Cerberus cyan-eyed hat | `14-part Hybrid`, neon green `#0CFC0C` shirt + navy `#1E223A` pants + Cerberus cyan-eyed hat |
| **Audio Target** | **`-14.1 LUFS`** (`LRA 1.9`, max gap **`400ms`**, `72%` voice-mid) | **`-10.8 LUFS`** (`LRA 3.8`, max gap **`480ms`**, `32%` sub-bass) | **`-12.6 LUFS`** (`LRA 2.4`, max gap **`400ms`**, `24%` sub-bass) |

---

## Deterministic 6-Step Replication Workflow

### Step 1: Write the Script Using Calibrated Story Engineering
Read `ref/02-scripts-and-beats.md` and copy the matching template (`templates/script-paradox-baseplate.md`, `script-colossus-wuiby.md`, or `script-rite-anomaly-wuiby.md`). Enforce every rule:
1. **Frame-1 Contract (`0.00–9.9s`, `5.6–6.1%` runtime):** Open verbatim with `"In this [town/world], ..."` stating a concrete supernatural rule + fatal stake + present deadline (`tonight` / `tomorrow` / `I walked out`) in `26–42` words.
2. **Kid Underdog POV & Chekhov Flaw:** Anchor first-person narration in an underestimated kid (`"scared of dogs"`, `"toe boy"`, `"stray"`) and plant one mundane detail early that resolves or traps the climax.
3. **Zero Adjectives / Concrete Telling:** Ban vague adjectives (*terrifying, scary, creepy*). Express dread through physical similes (`"Teeth as long as my arm"`, `"eyes like two lanterns"`) and somatic tells (`"legs were shaking"`, `"went pale"`, `"holding empty leashes"`).
4. **Rule-of-Three Anaphora & Compression:** Pair long setup lines (`12–24w`) with `1–4w` hammer fragments (`"Wind roared. Trees bent flat. People screamed."`).
5. **False Relief (`3.3–3.7%`) & 82%–85% Pivot:** Place a brief `4.7–5.7s` apparent victory **either before the ~83% pivot** (`until_sunrise`, `followed`) **or immediately after the ~82% survival pivot** before the final monster twist (`walking_giant`, `86.6%–90.0%`).
6. **Sub-Half-Second Pause Budget:** Keep `>=80%` of word-to-word transitions `<=50ms`, default sentence gaps `200–280ms`, and reserve `360–480ms` strictly for the pivot/impact freeze.

### Step 2: Tighten VO -> Extract Timestamps -> Mix Audio (Exact Sync Order)
**Critical Order:** ALWAYS trim dead air **before** running word transcription or placing beat-locked SFX so captions never drift!
1. **Synthesize Voiceover:** Generate clean kid/young-adult first-person speech via `hyperframes-media` (`scripts/audio.mjs` / `scripts/heygen-tts.mjs` for HeyGen Starfish, or Kokoro/ElevenLabs; note `npx hyperframes tts` CLI is Kokoro-only). Pitch-shift monster voice lines (`"PICK!"`) lower with dark room reverb.
2. **Phase 1 — Tighten VO Dead Air First:** Strip leading silence at `0.00s` and cap gaps > `380ms` (`baseplate` / `wuiby_folklore`) or `460ms` (`wuiby_colossal`):  
   `bash templates/ffmpeg-audio-master.sh <mode> --tighten-only raw_vo.wav vo_tight.wav`
3. **Phase 2 — Extract Word Timestamps & Lock SFX to `vo_tight.wav`:** Run `npx hyperframes transcribe vo_tight.wav --model small.en --json` so every word boundary and `1-word` caption matches final locked audio frame-for-frame. Build 3+ BGM act cues (`Act 1` pad -> `Act 2` tension -> **`0.5–1.5s` hard mute drop at 82–85% pivot** -> dawn/horror sting) and align SFX timestamps directly to `vo_tight.wav`.
4. **Phase 3 — Two-Pass Loudnorm Master Mix:**  
   `bash templates/ffmpeg-audio-master.sh <baseplate|wuiby_colossal|wuiby_folklore> vo_tight.wav bgm.wav sfx.wav master.m4a`  
   Guarantees linear integrated loudness (`-14.1` / `-10.8` / `-12.6 LUFS`), `-0.5 dBFS` true peak, `0` silences, and target sub-bass / voice EQ.

### Step 3: Build the Structured Beat-to-Shot Storyboard
Populate `templates/storyboard-shotlist-template.json` (including per-word `"words"` array for each shot):
- Enforce cut rhythm (`~51 cpm` hard cuts vs `8–32 cpm` drone sweeps/whip-pans).
- Define lighting & color isolation (`ref/04-environments-lighting-vfx.md`): desaturate environments (`#0C243C`, `#6C6C54`, `#9C846C`, `#0C3C0C`, `#9CB4B4`) so your `#0CFC0C` neon green or `#FFE020` striped protagonist pops even in overhead wide drops.
- Specify `Atmosphere` volumetric fog progression (mild clear air -> amber smog -> gray tree-line wall hiding silhouettes with glowing white/cyan eyes).

### Step 4: Construct Characters, Props & 3D World
Load `templates/character-rig-template.json` alongside `character-rigging`, `pose-library-design`, and `threejs-*`:
- **Autonomous Programmatic Render (Fastest):** Copy `templates/hyperframes-short-starter/` and switch modes cleanly with `npm run mode:baseplate` or `npm run mode:wuiby` (updates both `scripts/config.js` AND root/sub-composition HTML dimensions). Expand `scripts/roblox-world.js` with full scene sets, creatures, 2D canvas face decals (`blink_shut` `100–133ms` / `6–8f` @ `60fps`), and 3D parchment/chalkboard UV maps (`walking_giant` style). *(Note: vendor `gsap@3.15.0` and `three@0.181.2` locally under `vendor/` if running offline.)*
- **Authentic Studio / Blender Workflow (Highest Architectural Detail):** Export R6/R15 rigs & worlds from Roblox Studio / Caution's Blender plugin, keyframe `60fps` Moon Animator / Blender poses + sinusoidal breathing (`1.3s` cycle) + cloth/fur normals + Voronoi rock displacement, render PNG/MP4 plates cleanly, and composite into `templates/hyperframes-short-starter/` for captioning & mastering.

### Step 5: Animate Camera, Whip-Pan Blur & 1-Word Captions (`60fps`)
Follow `ref/05-animation-camera-captions-audio.md`:
1. **Camera Discipline:** Apply `67–133ms` (`4–8f`) radial arrival settle blur on Baseplate openers, `467–933ms` (`28–56f`) continuous flyover/cliff whip-pan blur on Wuiby Colossal openers, or `133–200ms` (`8–12f`) directional whip-pans + `8–15°` banked Dutch tilts on Wuiby crane transitions.
2. **1-Word Caption Sync:** Drive word timing via `templates/caption-renderer-template.html` or `compositions/captions.html`. Guarantee:
   - Strictly `1` word visible at any timestamp.
   - `0–3 frame` (`<=50ms`) snap-pop scale (`0.90 -> 1.04 -> 1.00`).
   - Exact casing/color mode (`lowercase + no-punct + speaker colors` in Baseplate; `Sentence Case + punct + #FFFFFF` in Wuiby).

### Step 6: Validate, Lint & Verify 1:1 Fidelity (Mandatory Gate)
Run every verification check before finalizing an output Short:
1. Validate HTML composition: `npx hyperframes lint` (**0 errors, 0 warnings**), `npx hyperframes validate`, `npx hyperframes inspect`, and `npx hyperframes check --json`.
2. Inspect rendered stills on active caption & motion beats: `npx hyperframes snapshot --at 0.45,1.65,3.08,6.5` (verify zero 2-word captions, zero blank >480ms gaps, clean hero chroma pop, active blink frames, and valid caption y-placement ~`70%`).
3. Render `60fps` final master: `npx hyperframes render --quality delivery -o out.mp4` and verify via `ffprobe` (`60/1` fps, `720x1280` or `1080x1440`) and `ffmpeg -af ebur128,silencedetect` (`0` silence spans, LUFS within `±1.0` of mode target).

---

## Companion Skills & Repo File Index

| Resource | Path | Purpose |
|---|---|---|
| **Style Matrix** | `ref/01-style-comparison-matrix.md` | Baseplate vs Wuiby master spec & engine routing |
| **Scripts & Beats** | `ref/02-scripts-and-beats.md` | Verbatim scripts, pause histograms, hook & 83% pivot rules |
| **Characters & Rigging** | `ref/03-characters-and-rigging.md` | 3D/2D split, R6 vs 14-part hybrid, decals, shaders, pivots |
| **Environments & VFX** | `ref/04-environments-lighting-vfx.md` | 19 set recipes, verified hex palettes, fog, particles |
| **Anim, Cam, Captions, Mix** | `ref/05-animation-camera-captions-audio.md` | 60fps curves, whip blur, CSS/ASS caption spec, LUFS/EQ |
| **Visual Reference Archive** | `ref/frames/` & `ref/metrics/` | Extracted contact sheets, 4f burst sheets, caption crops & JSONs |
| **Script Templates** | `templates/script-*.md` | 3 fill-in-the-blank beat-timed script generators |
| **Storyboard / Rig JSONs** | `templates/storyboard-shotlist-template.json`, `templates/character-rig-template.json` | Machine-readable shot & rig schemas |
| **HyperFrames 3D Starter** | `templates/hyperframes-short-starter/` | Validated 60fps Three.js + GSAP + 1-word caption project |
| **Caption & Audio Tools** | `templates/caption-renderer-template.html`, `templates/ffmpeg-audio-master.sh` | Interactive caption tester & LUFS/silence FFmpeg pipeline |
| **Installed Skill Suite** | `.agents/skills/` (`104`+ companion skills) | `hyperframes*`, `OpenMontage` (`3d-asset-generation`, `threejs-world-generation`, `character-rigging`, `pose-library-design`, `ffmpeg`), `gsap-*`, `impeccable` |
