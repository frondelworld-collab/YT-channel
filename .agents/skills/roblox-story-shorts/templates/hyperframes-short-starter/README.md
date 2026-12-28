# HyperFrames + Three.js Roblox Story Short Starter

Deterministic `60fps` starter composition matching both **`@Wuiby` (`1080×1440` `3:4`)** and **`@ItsBaseplate` (`720×1280` `9:16`)** specs:
- `index.html`: Root HyperFrames composition (`data-fps="60"`) mounting two `<template>` sub-compositions via `data-composition-src`:
  - `compositions/scene-3d.html` + `scripts/roblox-world.js`: Procedural **100% 3D** Roblox humanoids (`6-part R6` w/ 9 stripe pairs & flesh hand caps for Baseplate; true **14-part R6-torso/R15-limb hybrid** w/ `#0CFC0C` shirt, `#1E223A` pants, 3-wolf Cerberus snouts, satchel/scrolls & ear pencil for Wuiby), curved cylindrical **2D canvas face-decal swapper** w/ eyebrows & `116ms / 7f` blink, 2D grass/flower cards, 3D Giant Wolf vs rock Colossus, Dutch tilt & directional streak whip-pan blur.
  - `compositions/captions.html`: Strictly **1-word** lower-third (`y = 70%`) caption track (`data-track-kind="captions"`) synced across the complete verbatim `0.00–7.60s` Beat 1 opener (`0–3f` snap-pop, `avoidY` collision offset, speaker colors in Baseplate mode).
- `scripts/config.js` & `scripts/mode-switch.mjs`: Atomic preset switching across code & HTML dimensions.

## Switching Modes Atomically

```bash
npm run mode:baseplate   # Updates scripts/config.js + HTML dimensions to 720x1280 (9:16, 8.0s)
npm run mode:wuiby       # Updates scripts/config.js + HTML dimensions to 1080x1440 (3:4, 7.6s)
```

*(If rendering inside an air-gapped environment without internet access, download and vendor `gsap@3.15.0` and `three@0.181.2` locally and update `<script>` / `import` paths.)*

## Validate & Render (HyperFrames 0.10.60+)

```bash
npx hyperframes lint
npx hyperframes check --json
npx hyperframes snapshot --at 0.45,1.65,3.08,6.5
npx hyperframes render --quality delivery -o out.mp4
```
