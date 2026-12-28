# Roblox Story Shorts — Antigravity Skills & Replication Kit

This repository contains the complete **`roblox-story-shorts`** replication skill package plus the full companion skill suite (**OpenMontage**, **HyperFrames**, **GSAP**, and **Impeccable**).

## Quick Start

- **Master Skill:** [.agents/skills/roblox-story-shorts/SKILL.md](.agents/skills/roblox-story-shorts/SKILL.md)
- **Empirical Analysis & Visual References:** [.agents/skills/roblox-story-shorts/ref/](.agents/skills/roblox-story-shorts/ref/)
  - `01-style-comparison-matrix.md` — `@ItsBaseplate` (`9:16` R6 rapid-cut) vs `@Wuiby` (`3:4` 14-part hybrid whip-pan)
  - `02-scripts-and-beats.md` — Verbatim scripts, pause histograms, WPM, and the `82%–85%` twist formula
  - `03-characters-and-rigging.md` — 3D geometry vs 2D decals/textures, R6 vs hybrid R15 proportions, expression states, shaders, pivots
  - `04-environments-lighting-vfx.md` — True 3D worlds, 2D grass/map props, verified hex palettes, volumetric fog, particles
  - `05-animation-camera-captions-audio.md` — 60fps animation/blink timing, whip-pan blur, 1-word captions, LUFS/EQ targets
  - `frames/` & `metrics/` — Contact sheets, 4-frame burst sheets, caption crops, key frames & JSON metrics
- **Production Templates:** [.agents/skills/roblox-story-shorts/templates/](.agents/skills/roblox-story-shorts/templates/)
  - `script-paradox-baseplate.md`, `script-colossus-wuiby.md`, `script-rite-anomaly-wuiby.md`
  - `storyboard-shotlist-template.json`, `character-rig-template.json`
  - `caption-renderer-template.html`, `ffmpeg-audio-master.sh`
  - `hyperframes-short-starter/` (validated 60fps HyperFrames + Three.js + GSAP starter composition)

## Installed Companion Skill Suites (`.agents/skills/`)

Includes all skills from:
- `OpenMontageInc/OpenMontage` (3D world/asset generation, character rigging, pose library design, FFmpeg, TTS/audio providers)
- `heygen-com/hyperframes` (`hyperframes`, `hyperframes-core`, `hyperframes-animation`, `hyperframes-creative`, `hyperframes-media`, `hyperframes-cli`, `hyperframes-registry`, etc.)
- `greensock/gsap-skills` (`gsap-core`, `gsap-timeline`, `gsap-plugins`, `gsap-performance`, `gsap-utils`, `gsap-react`, `gsap-frameworks`, `gsap-scrolltrigger`)
- `pbakaus/impeccable` (UI craft & polish workflows)
