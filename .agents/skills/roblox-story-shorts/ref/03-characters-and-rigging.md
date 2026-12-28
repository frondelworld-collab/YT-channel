# Characters, Construction (3D vs 2D), Facial Decals, Material Shaders & Rigging

*(1-indexed 1fps frames note: `sec_001.jpg` = `0.0s`, `sec_024.jpg` = `23.0s`, etc.; all cited evidence frames are archived in `ref/frames/`.)*

---

## 1. Definitive Classification: Hybrid 3D Geometry + 2D Decals/Textures

**Verdict:** **100% True 3D character, creature, and prop geometry** rendered in 3D space with **flat 2D face decals** and **2D/PBR-mapped clothing & surface textures**. Zero 2D cutout puppets or frame-by-frame drawn 2D characters exist anywhere in the 3 reference Shorts. Every character displays true 3D perspective foreshortening, multi-plane directional lighting/shadows across orthogonal cube faces, and 3D camera parallax.

### Breakdown by Layer

| Component Layer | Construction Type | `@ItsBaseplate` (`until_sunrise`) | `@Wuiby` (`walking_giant`, `followed`) |
|---|---|---|---|
| **Base Humanoid Body** | **True 3D Blocky Mesh** | Strict **6-part rigid R6** (`Head`, `Torso`, `L/R Arm`, `L/R Leg`); hairline gap between parallel legs; **zero elbow/knee joints** | **14-part Hybrid R6-Torso + R15-Segmented-Limbs** (`Head`, solid 1-piece `Torso`, 3-segment `Upper/Lower/Hand` & `Upper/Lower/Foot`) |
| **Hair, Hats, Brows, Glasses, Clothing Meshes** | **True 3D UGC / Extruded Meshes** | 3D hair helmets (`afro`, `middle-part`, `twin-bun`, `spiky blond`), occasional 3D knight pauldrons/helmet (`sec_036`) & 3D scarf | Extensive 3D layered meshes: overhanging sleeve cuffs, knitted scarves w/ tassels, capes, coats, neck ruffs, gold chains/medallions, round glasses, pipe, **Cerberus 3-head hat**, hats, and **3D sculpted white eyebrows, mustaches & beards on elder NPCs** |
| **Humanoid Faces** | **Flat 2D Texture Decals** | Flat 2D expression decal wrapped onto front face of cylindrical R6 head; black-oval eyes (mostly zero sclera); instant cut swaps | Flat 2D expression decal wrapped onto front of softly-beveled R6 head (subtle cylindrical wrap curve at `walking_giant/sec_050`); large anime/cartoon white sclera + black outline + specular highlights + cheek blush/freckles; **active `100–133ms` (`6–8f`) blink swaps** (`followed/burst_open_sheet.jpg`) |
| **Clothing Surfaces** | **2D UV / PBR Textures** | Clean flat 2D Roblox Shirt/Pants templates painted on R6 box faces (stripes wrap horizontally around arms — rotating vertical when arm lifts 90° at `sec_140.jpg`!) | Hero wears clean neon `#0CFC0C` green shirt & navy pants (`#1E223A`); NPCs use **high-frequency PBR fabric weave / knit / floral quilted normal & bump maps** (`followed/sec_012`, `sec_096`, `sec_104`) |
| **Creatures & Giants** | **Custom 3D Polygonal / Sculpted Meshes** | Low-poly faceted Giant Wolf (`~25–35 studs`, crisp planar shade breaks, hinged jaw, 3D fangs, claws); sculpted knitted bunny, low-poly bird, segmented ant, voxel dog | Sculpted/faceted wolves, bears, foxes, White Stag/deer (`recessed 3D eyes`), crows (`split beak`, feather sheen); `500+`-stud rock-cliff Walking Giant w/ Voronoi cracked-mud displacement; `~30`-stud Fog Giant |

---

## 2. Exact Character Proportions (Standard Roblox Studs: 1 Torso Width = 2.0 Studs)

| Part / Rig Feature | `@ItsBaseplate` (`R6`) | `@Wuiby` (`14-Part Hybrid`) |
|---|---|---|
| **Standard Kid/Adult Height** | `5.0 studs` (`kids` uniformly scaled `~0.85x`) | `~5.0–5.2 studs` (`younger kids/elders` scaled `~0.75–0.85x`) |
| **Head** | Beveled vertical cylinder `1.20 × 1.15 × 1.20` studs, tight top/bottom bevel | Rounded cylinder `~1.25–1.35 × 1.15 × 1.25` studs with **larger soft crown/chin bevel radius** (`0.10–0.15` studs) |
| **Torso** | `2.0 (W) × 2.0 (H) × 1.0 (D)` studs; crisp `~0.02–0.04` stud micro-bevel | `2.0 (W) × 2.0 (H) × 1.0 (D)` studs; soft `~0.06–0.08` stud bevel; NPCs add 3D coats/skirts over hips |
| **Arms (each)** | **1 rigid block** `1.0 × 2.0 × 1.0` studs | **3 stacked beveled segments** (`UpperArm ~0.85–0.90 H`, `LowerArm ~0.75–0.80 H`, `Hand ~0.30–0.35 H`), enabling 90° elbow bends (`walking_giant/sec_050, 051, 087`) |
| **Legs (each)** | **1 rigid block** `1.0 × 2.0 × 1.0` studs (hairline gap at center `x = 0`) | **3 stacked beveled segments** (`UpperLeg ~0.85–0.90 H`, `LowerLeg ~0.80–0.85 H`, `Foot ~0.25–0.30 H`), enabling 90° seated knee bends (`walking_giant/sec_087`) |
| **Creature & Colossus Scale** | Giant Wolf `~25–35 studs` (`5–7x` human); Dog `~1.8`; Bunny `~1.2`; Cardinal `~1.0`; Ant `~0.25` | Wolves/Bears `~4–6 studs`; White Stag `~6–7` incl. antlers; Crow `~1.0`; Mice `~0.6`; Fog Giant `~30`; Walking Giant `~500+ studs` (`~100x` human) |

---

## 3. Complete 2D Facial Expression Library & Blink Mechanics

*(Discrete 2D face-decal swaps—NO 3D mesh blendshapes or phoneme lip-sync. Swap on scene/beat cuts or trigger quick 6–8 frame blinks.)*

### A. `@ItsBaseplate` Decal States (`until_sunrise`)
1. `happy_closed` (`^^` curved eyes + wide `U` smile) — running boy (`sec_064`)
2. `classic_smile` (`:)` / `:D` open black-bordered D-mouth w/ red tongue) — knight (`sec_036`), triumphant boy (`sec_165`)
3. `neutral_stern` (angled brows + horizontal `-` mouth) — green-sweater kid (`sec_046`)
4. `skeptical_cocked_frown` (1 brow raised, 1 furrowed, inverted-U frown `⌒`) — boy & bunny (`sec_002`), townspeople (`sec_008`), hero (`sec_075`)
5. `worried_sad` (upturned inner brows + downturned frown) — townsman (`sec_124`), background villagers (`sec_008`, `sec_123`)
6. `anime_crying` (square white-highlight tear eyes + red open sad mouth) — boy w/ bunny (`sec_003`)
7. `cheek_tear_streaks` (solid cyan/blue vertical tear streaks + frown) — terrified hero (`sec_082`)
8. `squeezed_grimace` (curved `︶ ︶` shut lids + red open grimace) — hero bracing (`sec_119`)
9. `hollow_gasp` (`:O` wide white/hollow vertical oval mouth, furrowed brows) — shock (`sec_010, 083, 123`)
10. `terror_scream` (furrowed V-brows + squint lines + wide vertical red-tongued scream) — blue kid (`sec_021`), Mom (`sec_132`), hero (`sec_141`)
11. `monster_split` *(Channel reference `Only Monster`)* — vertical jagged tooth-split face

### B. `@Wuiby` Decal States (`walking_giant`, `followed`)
*(Large anime/cartoon white sclera with thick black outline, iris, and white specular dot; elder NPCs — Stepwatcher, Lord, Crow Woman — add 3D sculpted white brows above eyes, while kids/youth use flat 2D black brows on the decal; active blink closes to shut lid line for `100–133ms` / `6–8 frames` at `60fps` then re-opens.)*
1. `blink_shut` (`6–8f` horizontal curved closed-eyelid line) — `followed/burst_open_sheet.jpg` (`0.667s–0.733s`)
2. `cheerful_open` (wide bright eyes + open black `U` smile or `^^` closed-arc happy eyes) — villagers (`walking_giant/sec_043, 048`)
3. `soft_neutral_blush` (spaced small black eyes + **pink oval cheek blush** + `-` mouth) — crow woman (`followed/sec_104`)
4. `bored_glare` (half-lidded eyes; female variant adds **winged lashes, pink blush, orange freckles**) — blonde girl (`followed/sec_013`), Wuiby (`walking_giant/sec_050`)
5. `sad_teary` (outer-drooping brows/lids + **light-blue lower-lid tear pools**) — King (`followed/sec_053, 066`)
6. `anxious_squiggle` (wide circular eyes + thin wavy/squiggly `~` mouth) — Wuiby (`followed/raw_cut_001.png`, `walking_giant/sec_007`), Stepwatcher (`walking_giant/sec_057`)
7. `angry_furrow` (steep V-brows + narrowed almond eyes + frown) — (`walking_giant/sec_075`)
8. `mild_gasp` (wide round eyes + small dark `o` / red-tongued vertical oval mouth) — shock beats (`followed/sec_030, 108, 122`)
9. `extreme_scream` (massive circular eyes + pinprick irises + oversized maroon/pink-tongued `:O` scream) — (`walking_giant/sec_141`, `followed/sec_062, 119`)
10. `corpse_gray` (skin vertex/albedo shifted desaturated cold gray + pale frozen eyes) — dying lord (`followed/sec_094` / `sec_095`)

### C. Creature & Giant 3D/Emissive Eyes
- **Baseplate Wolf:** 3D elliptical yellow `#FFE020` eyeballs w/ orange/red rim + vertical black slit pupil; angry/alert silhouette controlled by **3D brow-ridge meshes**.
- **Wuiby Cerberus Hat:** Flat glowing cyan emissive triangle/slit eyes.
- **Wuiby Forest Creatures:** Recessed 3D glossy golden slit eyes (wolves) or brown/amber spheres under brow sockets (stag/crows).
- **Wuiby Giants:** `walking_giant` = **pixelated/voxelized pale cyan-white `#CCF4FF` emissive eyes** set deep in rock skull sockets; `followed` Fog Giant = **flat pure-white `#FFFFFF` unlit twin circles** in dark fog silhouette.

---

## 4. Exact Material & Shader Rules

| Surface | `@ItsBaseplate` (`until_sunrise`) | `@Wuiby` (`walking_giant`, `followed`) |
|---|---|---|
| **Plastic Skin / Base** | Matte-satin Roblox plastic (`roughness ~0.45–0.55`, sharp micro-bevel highlights) | Softer bevels (`roughness ~0.38–0.48`) catching warm directional rim highlights |
| **Clothes** | Pure **2D diffuse UV bitmap**, `0` cloth weave normal map (`roughness ~0.65`) | Protagonist keeps flat clean green (`#0CFC0C`) & navy (`#1E223A`); **NPC coats, scarves, pillows, & blankets apply tiled PBR weave/knit normal + bump maps** |
| **Metal Trim** | Matte painted armor plate (`roughness ~0.4–0.5`) | High-gloss metallic gold (`metalness ~0.85`, `roughness ~0.22`) on glasses rims, coat buttons, collar clasps, royal chain medallions |
| **Creatures & Stone** | Flat-shaded faceted polygons (sharp facet edges on Wolf; knitted yarn bump on Bunny) | Sculpted normal & displacement maps: streaky feather sheen (crows), fur brush normals (wolves/bears), **Voronoi cracked-mud + strata displacement** (Walking Giant) |

---

## 5. Rigging Hierarchy & Joint Pivots

```text
[BASEPLATE R6 RIG - 6 Parts, 5 Main Joints + Accessory Sockets]
HumanoidRootPart (root loc/rot/tilt)
 └─ Torso (2x2x1 center; attaches Armor/Scarf)
     ├─ Head (neck pivot at y=+1.0; holds Hair_Mesh + Front Face_Decal plane)
     ├─ LeftArm (shoulder ball/hinge at x=-1.5, y=+0.5; holds PropSocket at hand end)
     ├─ RightArm (shoulder ball/hinge at x=+1.5, y=+0.5; holds PropSocket at hand end)
     ├─ LeftLeg (hip hinge at x=-0.5, y=-1.0; swings rigid from hip)
     └─ RightLeg (hip hinge at x=+0.5, y=-1.0; swings rigid from hip)

[WUIBY 14-PART HYBRID RIG - Solid R6 Torso + R15 3-Segment Limbs]
HumanoidRootPart
 └─ Torso (single solid 2x2x1 block; mounts Satchel/Scrolls, Scarf, Capelet, CoatSkirt, Quiver)
     ├─ Head (neck pivot; mounts CerberusHat/Hair, EarPencil, Glasses, Pipe, 3D_Eyebrows, Mustache/Beard, Face_Decal)
     ├─ LeftUpperArm  -> LeftLowerArm (elbow hinge) -> LeftHand (wrist; Bow/Pencil)
     ├─ RightUpperArm -> RightLowerArm (elbow hinge) -> RightHand (wrist; Rod/Cane/Torch/Basket)
     ├─ LeftUpperLeg  -> LeftLowerLeg (knee hinge)  -> LeftFoot (ankle)
     └─ RightUpperLeg -> RightLowerLeg (knee hinge) -> RightFoot (ankle)

[GIANT WOLF QUADRUPED RIG (until_sunrise)]
Root/Pelvis -> Spine_Mid -> Chest -> Neck -> Head (Ear_L/R, BrowRidge_L/R, Eye_L/R, LowerJaw >60° hinge)
            -> Tail_01..04 (sinusoidal wave + tail-chase snap)
            -> FL / FR / BL / BR Legs (Shoulder/Hip -> Upper -> Lower -> 3-Claw Paw)

[PROPS & ENVIRONMENT HINGES]
- Twin Town/Castle Doors: outer-vertical-edge hinge rotations (`±95°`)
- Scrolls / Map Sheets (`walking_giant`): 3D curled cylinder end-caps + flat/curved central UV plane for 2D ink diagrams
```

See reusable schema: `templates/character-rig-template.json` and 60fps Three.js procedural builder: `templates/hyperframes-short-starter/`.
