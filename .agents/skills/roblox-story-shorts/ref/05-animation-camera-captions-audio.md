# Animation (60fps), Camera Grammar, 1-Word Captions & Audio Engineering

*(Exact frame/millisecond/pixel/LUFS measurements extracted across all 3 master MP4s via `ffprobe`, OpenCV, `ffmpeg ebur128`, FFT spectral bins, and 4-frame (`66.7ms`) burst grids.)*

---

## 1. 60fps Animation Principles & Timing Rules

| Principle | `@ItsBaseplate` (`until_sunrise`) | `@Wuiby` (`walking_giant`, `followed`) |
|---|---|---|
| **Timeline Base** | Strictly **`60.0 fps`** (`16.67ms/frame`) | Strictly **`60.0 fps`** (`16.67ms/frame`) |
| **Creature Breathing / Idle** | Smooth `~78-frame` (`~1.3s`) sinusoidal chest rise + jaw drop (`until_sunrise/burst_open_sheet.jpg`), keeping paws anchored cleanly | Subtle `~333ms` (`20f`) character head-tilt breathing sway (`followed/burst_mid_sheet.jpg`) before whip-pans |
| **Walk / Locomotion** | Held expressive story poses (`90°` rigid shoulder holds, angled panic leans) + fast `~8-frame` (`~133ms`) figure pass-throughs (`burst_mid_sheet.jpg`) | Classic opposing arm/leg Roblox pendulum swing (`followed/burst_open_sheet.jpg` `1.400s–1.533s`) + horizontal supine bed sleep pose + bent R15 seated/kneeling poses |
| **2D Face Decal Blink** | Static held expression per shot (`cut-driven` emotion changes) | **Active `100–133ms` (`6–8 frames` @ 60fps)** discrete lid-shut swap (`followed/burst_open_sheet.jpg`: open `0.600s` -> shut `0.667s, 0.733s` -> open `0.800s`), every `~2.5–4.0s` on closeups |
| **Freeze-Hold & Dissolve** | Instant momentum stop (`"And froze."`, jaws locked inches over hero), fast tail-chase spin (`02:31`), sequential **tail → legs → body → head** cube-particle dissolve (`02:38–02:43`) | Slow colossal foot hover/sidestep (`01:44–01:58`), camera impact bounce (`01:58`), storm cloud part revealing colossal head (`02:07–02:20`) |

---

## 2. Camera Framing, Whip-Pan Motion Blur & Cut Rhythm

| Metric | Mode A: `@ItsBaseplate` | Mode B1: `@Wuiby` (Colossal) | Mode B2: `@Wuiby` (Folklore) |
|---|---|---|---|
| **Resolution / Ratio** | **`720 × 1280` (`9:16`)** | **`1080 × 1440` (`3:4`)** | **`1080 × 1440` (`3:4`)** |
| **Cut Count / Cuts per Min** | **`141` cuts · `51.3 cuts/min`** | **`18` cuts · `7.7 cuts/min`** *(sweeps + whip-pans)* | **`69` cuts · `31.9 cuts/min`** |
| **Shot Duration (avg / med)** | `1.169s` / `1.150s` (`0.266–2.417s`) | `7.812s` / `4.351s` (`0.283–22.484s`; incl. `7` long `12.7–22.5s` drone takes) | `1.882s` / `1.333s` (`0.266–7.566s`) |
| **Opening Shot Arrival** | Heavy radial/diagonal motion blur settling in **`67–133ms` (`4–8f`)** (`until_sunrise/burst_open_sheet.jpg`: blurred at `0.000s`, sharp by `0.067s`) | Continuous **`467–933ms` (`28–56f`)** opening radial zoom + lateral cliff whip-pan blur (`walking_giant/burst_open_sheet.jpg` `0.000s–0.933s`) + `~8–15°` banked Dutch tilt | Crisp snap-cut sequence: wide forest walk (`0.00s`) -> **tight 70%-width face closeup (`0.600s`)** -> rear walk (`1.400s`) |
| **Panic Compression** | Rapid-fire **`16–22 frame` (`0.27–0.37s`) hard cuts** during countdown/panic (`124.7–125.7s`) | Continuous unbroken camera flight over evacuees (`01:00`) + bonfire flyover (`01:33–01:43`) | **In-take `180°` watchtower whip-pan (`133–200ms` / `8–12f` streak)** tracking crow flight (`followed/burst_mid_sheet.jpg` `0.933s–1.133s`) |
| **Primary Shot Vocabulary** | Tight ECUs (jaws/snout 100% height), dramatic low-angle upward hero tilts (`4–6°` Dutch tilt), locked portrait reaction cuts | High-altitude drone pulls (`467ms` radial speed ramps), `10–12°` canted OTS table framing (`raw_cut_010.png`), extreme low-angle up-skirt-of-clouds looking at giant sole | Symmetrical centered path walks, wide valley crowd sweeps, `1–2`-frame snap zooms on shock beats, tight static cottage/crow closeups |

---

## 3. Exact 1-Word Caption Specification (`captions.css` / Canvas / ASS)

| Parameter | `@ItsBaseplate` Mode (`720×1280`) | `@Wuiby` Mode (`1080×1440`) |
|---|---|---|
| **Words on Screen** | **Strictly `1` word** (`100%` of frames) | **Strictly `1` word** (`100%` of frames) |
| **Vertical Placement** | **`y ≈ 68%–71%` baseline** (`visual_measurements`: `67.7%–70.8%`), **smartly nudged** up (`~52%`) or down (`~75–78%`) to avoid foreground characters/wolf teeth | **Strictly locked at `y = 69.8%–71.1%` glyph center** (`~974–1063px` on `1440px` height; lower ~`63.8%–65.4%` numbers in raw white-band CSV reflect foreground white sky/shirts overlapping crop box, not text drift) |
| **Glyph Height** | **`57 px` (`4.45%` of `1280px` height)** | **`62–79 px` (`4.31%–5.49%` of `1440px` height)** |
| **Font Family & Weight** | Bold Grotesque Sans (**Inter / Roboto / Arial Bold**, double-story `a`, `800` weight) | Bold Geometric-Rounded Sans (**Montserrat ExtraBold / Poppins Bold**, `800` weight) |
| **Casing & Punctuation** | **100% lowercase, ZERO punctuation** (`in`, `this`, `town`, `pick`, `nobody`) | **Sentence Case + punctuation retained** (`In`, `world,`, `week.`, `Towboy.`) |
| **Text Fill & Color Rule** | **Narration:** `#FFFFFF`<br>**Spoken Character Dialogue (speaker-coded):**<br>- Monster/Wolf (`pick`): Peach-orange `#F5CEB0`<br>- Crowd (`anything`): Ice cyan `#93E0F5`<br>- Mother (`doing`): Rose pink `#F1AFC9`<br>- Protagonist (`you`, `boy`): Butter yellow `#FAF97F` | **100% `#FFFFFF` white** across all narration, dialogue, and climax lines |
| **Stroke & Drop Shadow** | Crisp `#000000` outer stroke (`~4–5%` of glyph height, `~2.5–3px` @ 720p) + soft dark drop shadow | Heavy `#000000` outer stroke (`~8–10%` of glyph height, `~5–6px` @ 1080p) + soft dark drop shadow (`0 4px 12px rgba(0,0,0,0.85)`) |
| **Pop-In Curve** | **`0-frame` snap or `<= 2–3 frames` (`<= 50ms`) micro-pop** (`0.90 -> 1.04 -> 1.00`, zero float/fade tail) | **`0-frame` snap or `<= 2–3 frames` (`<= 50ms`) micro-pop** (`0.90 -> 1.04 -> 1.00`) |

---

## 4. Audio Mastering, EQ Spectral Targets & SFX/BGM Cue Architecture

### Quantitative Mix Targets (`loudness_silence.txt` + FFT Spectral Energy)

| Metric | `@ItsBaseplate` Target (`until_sunrise`) | `@Wuiby` Target (`walking_giant` / `followed`) |
|---|---|---|
| **Sample Rate / Format** | `44.1 kHz` Stereo AAC (`128–192 kbps`) | `44.1 kHz` Stereo AAC (`128–192 kbps`) |
| **Integrated Loudness (I)** | **`-14.1 LUFS`** | **`-10.8` to `-12.6 LUFS`** *(hotter trailer punch)* |
| **Loudness Range (LRA)** | **`1.9 LU`** *(tight brick-wall clarity)* | **`2.4` to `3.8 LU`** *(wider impact headroom)* |
| **True Peak / Peaks > -6dB** | `-0.5 dBFS` · `9.45 / sec` | `+0.6` to `+1.0 dBFS` *(normalize safely to `-0.5 dBFS` ceiling)* · `10.1–13.1 / sec` |
| **Silence / Dead Air** | **`0` spans** | **`0` spans** |
| **Sub-Bass (`20–120 Hz`)** | `1.6%` *(voice-forward thriller)* | **`23.8%–32.4%`** *(heavy whip-pan whooshes & colossal impacts!)* |
| **Low-Body (`120–300 Hz`)** | `23.0%` | `20.4%–30.5%` |
| **Voice Presence (`300–3400 Hz`)** | **`72.2%`** | `38.7%–44.5%` |
| **Air / Sibilance (`3400–8000 Hz`)** | `3.2%` | `1.1%–1.5%` |

### Narration, BGM & SFX Cue Rules
1. **Tighten VO Dead Air Before Mixing:** Trim breath gaps between narrator clauses so **80%+ of word gaps <= 50ms**, default sentence pauses stay **`200–280ms`**, and **no gap exceeds `480ms`** (`400ms` max in Baseplate).
2. **Instant `0.00s` Opening Audio Transient:** Fire an opening whip-whoosh + vocal entry on frame 1 reaching `-5.9 to -0.2 dB` peaks within the first `0.2–1.2s`.
3. **BGM Act Shifts (Minimum 3 Musical Gear Shifts per Short):**
   - *Act 1 (Setup):* Dark minor ambient pad / mysterious strings.
   - *Act 2 (Crisis / Countdown):* Pulsing percussive ostinato or ticking escalation.
   - *Act 3 Pivot (`82–85%`):* **Abrupt BGM & ambience hard-mute drop (`0.5–1.5s`)** on the twist line (`"I picked you. Nobody made a sound."` / `"Boom! ... Then silence."`), followed either by a warm dawn chord (`Baseplate` victory) or cold low-string horror sting (`Wuiby` cliffhanger).
4. **Synced SFX Signatures:**
   - **Baseplate:** Door 3-claw wooden scrape, heavy armor crunch, stone shatter, wolf sniff/heavy breath, ticking clock pulse during 10→2 countdown, heartbeat thump, wet drool drip, sand/dust shimmer dissolve, final pat.
   - **Wuiby:** **Heavy layered air-whooshes + sub-bass booms (`30–80 Hz`)** on every whip-pan & camera dive, distant rumble thuds, parchment page flips, bow creak/twang/arrow thud, fire crackle roar, flock wing-flaps, final hollow wind / twig-snap horror boom.

See mastering template: `templates/ffmpeg-audio-master.sh`.
