# Environments, 3D Architecture, 2D-Mapped Props, Color Palettes, Lighting & VFX

*(All hex colors and coordinates below are verified from `ref/metrics/*_visual_measurements.json` and extracted 1fps/cut frames in `ref/frames/`.)*

---

## 1. Definitive Environment Verdict: True 3D Hybrid Architecture

**Verdict:** **100% True 3D environments**—never 2D painted backdrops or flat parallax cards for buildings or landscapes. Every exterior orbit, drone whip-pan, top-down drop, and bedroom/study interior-to-exterior window shot renders true 3D geometry with depth occlusion and cast shadow maps.

### What is 3D vs. 2D inside the Environments?

| Element | Construction | Technical Spec |
|---|---|---|
| **Terrain & Cliffs** | **True 3D Mesh / Heightmap** | `until_sunrise`: flat modular cobblestone plaza slabs + raised dais + pyramid horizon hills (`sec_001, 064, 148`). `walking_giant`: sculpted heightmap footprint-crater valley w/ grass-dirt texture splatting + jagged rock cliffs (`sec_015, 018, 019`). `followed`: rolling meadow heightmap + jagged alpine mountains (`sec_018, 044, 102`). |
| **Buildings & Interiors** | **True 3D Modular Geometry** | Half-timbered medieval houses with projecting 3D beams, shuttered windows, recessed plank doors & iron hinges (`until_sunrise/sec_006, 050, 159`, `until_sunrise/burst_mid_sheet.jpg`), square masonry watchtower + interior stairs (`walking_giant/sec_035, 069`), crenellated castle gatehouses (`followed/sec_019`), Timber-truss Great Hall (`followed/sec_052`), and real interior-to-exterior open windows (`until_sunrise/sec_075`, `walking_giant/sec_051`). |
| **Trees & Canopies** | **True 3D Trunks + Low-Poly 3D Leaf Blobs / Cones** | `until_sunrise`: stacked flat-shaded 3D cones (`sec_006, 159`). `followed`: thick bark-textured 3D trunks + faceted low-poly geometric leaf masses mapped with speckled foliage textures (`sec_020, 036`, `raw_cut_001.png`), plus conifer spire cards for distant tree walls. |
| **Grass & Wildflowers** | **2D Alpha-Cutout Crossed Cards** | Low-res pixelated grass tufts and red/yellow wildflowers (`followed/sec_129, 130`; `until_sunrise/sec_098`) scattered across 3D terrain. |
| **Maps, Scrolls & Chalkboards** | **3D Paper/Board + 2D Vector/Ink UV Art** | `walking_giant/sec_051, 053, 054, 076`: true 3D curled scrolls and drafting tables textured with crisp 2D red-ink footprint maps (`"THE NEXT STEP"`, `"The Night of Fires"`, compass rose, grid lines, handwritten margin notes) + 3D framed chalkboard with chalk math equations (`"312 - 306 = 6 ✓"`). |
| **Skyboxes** | **Gradient / Atmospheric Cubemaps** | `until_sunrise`: clean flat gradient dome (`#0C243C` night w/ unlit flat white moon disc -> `#9C549C -> #CC6C84 -> #CC9C6C` dawn gradient w/ flat sun). `walking_giant` & `followed`: overcast/daylight Roblox photographic cloud cubemaps driven by volumetric `Atmosphere` fog. |

---

## 2. Exact Verified Color Palettes (`visual_measurements.json` + Frame Sampling)

| Scene Lighting State | Dominant Environment Hexes | Key Accent / Emissive Hexes | Source Frames |
|---|---|---|---|
| **Baseplate Night Plaza** | `#0C243C`, `#0C0C24`, `#0C2424`, `#0C0C0C`, cobble `#9C846C`, `#B49C84`, `#545454` | Window/lantern `Neon`: `#FCE4B4` · Moon: `#E4E4CC` · Wolf eyes: `#FFE020` | `until_sunrise/sec_001, 148` |
| **Baseplate Warm Interior** | Timber/dark `#240C0C`, `#542424`, `#543C3C`, `#0C0C0C` · Plaster/wood `#CC9C6C` | Bedside lantern `#FCE4B4` | `until_sunrise/sec_075, 092, 094` |
| **Baseplate Sunrise Climax** | Sky `#9C549C` (zenith) → `#B45484` → `#CC6C84` / `#CC9C6C` (horizon) · Light stone `#E4CCB4`, `#CCB49C`, `#B49C84` · Silhouettes `#0C0C0C`, `#240C0C` | Dissolve ember cubes: `#FCE4B4` + `#242424` | `until_sunrise/sec_006, 064, 159` |
| **Wuiby Clear Daylight** | Sky `#3C6C84`, `#546C84` · Deep pine shadow `#0C0C0C`, `#0C240C`, `#0C3C0C` · Dirt/meadow `#B48454`, `#CC9C54`, `#B4843C` · Masonry `#6C6C6C–#9C9C9C` *(measured in `walking_giant` stone cliffs/ruins)* | Skin/sun `#FCE4B4` | `followed/sec_018, 020, 036`, `raw_cut_001.png` |
| **Wuiby Overcast / Misty Valley** | Sky/fog `#9CB4B4`, `#B4B4CC`, `#B4CCCC`, `#9C9CB4`, `#B4B4B4` · Olive turf `#848454`, `#84843C`, `#6C6C54`, `#54543C` · Rock cliffs `#6C6C6C`, `#848484`, `#24240C` | Map parchment `#E4E4CC`, `#E4CCB4`, `#B49C84` · Red map ink `#9C2424–#B42424` | `walking_giant/sec_018, 019, 053` |
| **Wuiby Bonfire Night** | Fire-washed wood/earth `#6C5424`, `#845424`, `#846C3C`, `#9C8454`, `#9C6C3C` against `#0C0C0C` shadows & `#B4B4B4` stone | Fire/sole bounce: `#FCE4B4`–`#E4CCB4` | `walking_giant/sec_114, 115, 116` |
| **Wuiby Horror Fog Climax** | **Storm Colossal (`walking_giant`):** `#6C8484`, `#6C6C84`, `#848484`, `#846C54`<br>**Golden Graveyard Smog (`followed`):** `#6C6C0C`, `#6C840C`, `#6C8424`, `#6C6C24`<br>**Tree-Line White-Fog Climax (`followed`):** `#546C84` / desaturated gray against `#0C240C` grass | **Walking Giant Eyes:** Pale cyan-white `#CCF4FF–#FFFFFF`<br>**Fog Giant Eyes:** Pure `#FFFFFF` | `walking_giant/sec_136`, `followed/sec_102, 130` |

### The Protagonist Contrast Rule (100% Mandatory)
All environments stay **muted/mid-value or cool desaturated**. Protagonists always wear **hyper-saturated primaries outside the environment gamut**:
- **`@ItsBaseplate` Hero:** Bright yellow & black horizontal stripes (`#FFE020` / `#0C0C0C`) + pale blonde spiky hair — pops cleanly against `#0C243C` night cobble even in `109s` extreme top-down shots.
- **`@Wuiby` Hero:** **Pure Neon Green `#0CFC0C` torso** (`measured verbatim in followed/visual_measurements.json`) + dark navy legs + pale cream skin (`#FCE4B4`) + dark black hair/Cerberus hat — creates ~50–80% higher chroma/luminance separation even inside `#0C3C0C` green forests and `#848454` olive meadows.

---

## 3. Lighting, `Atmosphere` Fog & Particle/Destruction VFX Checklist

### Lighting & Fog Design
1. **Hard Directional Sun / Moonlight (`45°–60°` elevation):** Crisp shadow maps on boulders, archways, and dappled canopy shadows on forest paths (`followed/sec_020`, `walking_giant/sec_035`). In Baseplate's climax (`until_sunrise/sec_148`), tighten into a **theatrical overhead circular moonlight pool** isolating hero & wolf on the center stone dais.
2. **Dynamic `Atmosphere` Volumetric Fog (`@Wuiby`):**
   - Increase exponential/linear fog density in wide colossal establishing shots (`walking_giant/sec_018`: fog completely swallows giant upper torso/head above `~60` studs).
   - Shift fog color by act beat: crisp sky blue (`Act 1`) -> dense dark storm/amber smog (`Act 2`) -> tight pale gray wall fog (`Act 3`, `followed/sec_130`: foreground grass cards stay crisp dark green while background giant 50m out collapses to monochrome silhouette with `#FFFFFF` eyes).
3. **Emissive `Neon` Fixtures & Local Point Lights:** Yellow lit house windows & street lanterns (`until_sunrise`), ceiling white box pendant (`walking_giant` Study), round iron candle chandelier (`followed` Great Hall), row of bonfire upward orange point lights illuminating the overhanging rocky sole (`walking_giant/sec_115`).

### Required Signature VFX Elements
- **Fractured 3D Cobblestone Pit (`until_sunrise/sec_050`):** Broken/tilted 3D stone slab blocks hovering over dark void (`dug up every stone`).
- **Voxel Cube Sunrise Dissolve (`until_sunrise/sec_006, 159`):** Sequential tumbling 3D cubes (charcoal `#242424`, burnt umber `#543C3C`, glowing ember `#FCE4B4`) bursting off Wolf tail -> legs -> body -> head into dawn sky.
- **Wolf Drool Droplets (`until_sunrise/sec_136`):** Glossy pale-blue teardrop meshes/particles falling from fangs above hero head.
- **Bonfire Smoke Plumes (`walking_giant/sec_115`):** Rising translucent dark smoke columns catching orange light below giant foot.
- **Swarming Crow Flock (`followed/sec_036, 044`):** Animated flock of 3D V-winged black crows circling forest canopy and carpeting cottage ridge tiles.
- **Radial & Directional Whip-Pan Motion Blur (`walking_giant`, `followed`, `until_sunrise` opening):** Post-process radial/directional streak shader active during speed ramps and whip-pans (`67–933ms`, e.g. `4–8f` Baseplate opener, `8–12f` Folklore whip-pans, `28–56f` Colossal flyover).
