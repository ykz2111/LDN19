# LDN19 Plain-English Guide & Team Playbook

> Written as an accessible companion to [`ARCHITECTURE.md`](ARCHITECTURE.md) and [`../README.md`](../README.md). No Three.js or shader degree required.

---

## 1. The Short Story: What LDN19 Actually Does

Imagine walking out of **Wembley Park Underground Station**, strolling past **BOXPARK** and **Olympic Way** up to **Wembley Stadium**, hopping onto the **Jubilee / Metropolitan Tube**, visiting **Baker Street & Regent's Park**, strolling across the **Thames bridges**, and arriving among the glass towers of **Canary Wharf** — all running directly inside a web browser with **no build step, no bundler, and zero internet required** once downloaded.

Think of the engine like a film set built out of five layers stacked together every frame (`1/60th of a second`):

1. **The Terrain & Ground ("The Landscape Floor")** — [`src/coords.js`](../src/coords.js), [`src/terrain.js`](../src/terrain.js), [`src/brook.js`](../src/brook.js)
2. **The Props, Vehicles & Landmarks ("Everything Standing On It")** — [`src/traffic.js`](../src/traffic.js), [`src/busModel.js`](../src/busModel.js), [`src/furniture.js`](../src/furniture.js), [`src/marylebone.js`](../src/marylebone.js), [`src/regentsPark.js`](../src/regentsPark.js), [`src/stadium.js`](../src/stadium.js), [`src/heroProps.js`](../src/heroProps.js)
3. **The Living Crowd ("Who Moves Through It")** — [`src/characters.js`](../src/characters.js), [`src/crowdSkin.js`](../src/crowdSkin.js), [`src/crowdBatches.js`](../src/crowdBatches.js), [`src/population.js`](../src/population.js), [`src/staffCharacters.js`](../src/staffCharacters.js)
4. **The Lighting, Water & Air ("Mood & Physics")** — [`src/cityLighting.js`](../src/cityLighting.js), [`src/nativeLighting.js`](../src/nativeLighting.js), [`src/atmosphere.js`](../src/atmosphere.js), [`src/waterOptics.js`](../src/waterOptics.js)
5. **The Virtual Cinema Camera Lens ("Film Look & Finish")** — [`src/finish.js`](../src/finish.js), [`src/nativeGrade.js`](../src/nativeGrade.js), [`src/nativeRenderer.js`](../src/nativeRenderer.js)

> **Wait — why didn't Terraform change the hills?**  
> `/terraform-specialist` and `/terraform-module-library` are tools for **cloud servers** (AWS, Azure, Google Cloud), despite the word "terra". For **3D landscapes and hills** in a Three.js game, we used Three.js terrain and procedural-field workflows instead (`threejs-terrain-and-landscapes` + `threejs-procedural-fields`).

---

## 2. How Each Upgrade Works (In Plain English)

### Plump Terrain & Horizon Closure
- **Before:** Beyond the station and Olympic Way plazas, hills were smooth bumps and flat-colored triangles ending at a square border.
- **After:** [`src/coords.js`](../src/coords.js) sculpts multi-ridge Brent & Harrow hills with rocky/sedimentary shoulder terraces (keeping every walkable street, station stair, retail deck, and park flat and safe). [`src/terrain.js`](../src/terrain.js) adds higher mesh detail (`152×152` adaptive grid), continuous North/East/West horizon skirts so no empty sky gap ever peeks underneath distant ridges, jointed ragstone rock outcrops along **Wealdstone Brook** and the railway cutting, hillside woodland clusters, and a multi-scale ground shader blending meadow greens, exposed chalk scree on steeper slopes, and micro-normal texture close to your feet.

### Atmosphere, Bloom, SSAO & Water Optics
- **Sky & Haze ([`src/atmosphere.js`](../src/atmosphere.js), [`src/weatherNodes.js`](../src/weatherNodes.js)):** Instead of flat fog washed evenly over the screen, distant haze now tints **warm golden toward the sun** and **cool slate-blue away from the sun**. Volumetric clouds use noise dithering (`IGN`) so thin cloud wisps no longer show horizontal stripe slices.
- **Soft Contact Shadows / GTAO ([`src/cityLighting.js`](../src/cityLighting.js), [`src/nativeLighting.js`](../src/nativeLighting.js)):** Ambient occlusion darkens tight corners where boots touch pavement or curbs meet roads, using **edge-safe depth sampling** so lamp posts and pedestrians stop casting dark outline halos against buildings. On WebGPU (`?backend=webgpu`), AO runs through `builtinAOContext` so it softens indirect ambient shadows *only* without dirtying direct sunlight.
- **Water & Brook ([`src/waterOptics.js`](../src/waterOptics.js), [`src/brook.js`](../src/brook.js)):** Water now computes **chromatic RGB sunlight caustics** shimmering across shallow gravel beds, **backlit emerald wave crests** (subsurface scatter), windrow surface foam trails, and distance-safe wave glitter filtering (`Cox–Munk`) so open water at the horizon doesn't sparkle like barcode noise. **Wealdstone Brook** outside Bridge Road was promoted from a flat blue rectangle to a live flowing stream with stone voussoir culvert arches and photogrammetric mossy boulders.
- **Film Bloom & Grade ([`src/finish.js`](../src/finish.js), [`src/nativeGrade.js`](../src/nativeGrade.js)):** Bloom only triggers above real bright HDR light levels (`> 1.7`), preventing white stone or clouds from turning muddy grey, while wide cinematic bloom adds gentle warm halation around street lamps and headlights plus warm-highlight / cool-shadow cinema color separation.

### High-Poly Models, Crowds & Free CC0 Scans
- **Real 3D Scans Added Locally ([`src/heroProps.js`](../src/heroProps.js), [`assets/models/SOURCES.md`](../assets/models/SOURCES.md)):** Five realistic **CC0 Poly Haven** models were fetched, compressed offline with `glTF-Transform` (`Meshopt` + `WebP` textures, ~160–336 KB each), and integrated with zero-network procedural fallbacks:
  - `street_lamp_01.glb` — cast-iron Victorian/heritage lanterns along Baker Street
  - `outdoor_table_chair_set_01.glb` — wooden street cafe tables at BOXPARK, Wembley Market, Samovar, and The Corner Café
  - `potted_plant_04.glb` — textured ceramic plants beside street seating
  - `metal_trash_can.glb` — steel street service bins
  - `rock_09.glb` — photogrammetric mossy rocks along Wealdstone Brook banks
- **Cars & Buses ([`src/traffic.js`](../src/traffic.js), [`src/busModel.js`](../src/busModel.js)):** Replaced razor-sharp box roofs, mirrors, bumpers, headlights, chrome grilles, bus wheel hubs, and distant vehicle LOD silhouettes with **chamfered, lofted, and revolved meshes**, plus procedural tire tread bump maps.
- **Pedestrians, Clothing & Statues ([`src/characters.js`](../assets/meshes/textiles.js), [`src/crowdBatches.js`](../src/crowdBatches.js), [`src/population.js`](../src/population.js), [`src/stadium.js`](../src/stadium.js)):** Upgraded pedestrian shoes from squashed spheres to contoured Derby/trainer profiles, beveled all backpacks, briefcases, books, caps, and distant crowd silhouettes (`distantCrowd` now uses rounded anatomical capsules instead of 5 sharp rectangular boxes), added woven normal relief onto knit/twill/fur clothing, wired existing hi-vis **TfL station staff** and **wheelchair commuters** into plazas, and sculpted the **Bobby Moore bronze statue** with anatomical torso/limb contours and bevelled stone plinths.

---

## 3. Who Does What Best: Agent & Model Playbook

When working on a multi-layer 3D world like **LDN19** with a multi-agent workflow, match each model's strengths to the work type and skill:

| Agent / Model | Strength Profile | Best Jobs in LDN19 | Pair With Skills |
| --- | --- | --- | --- |
| **Claude Sonnet** *(e.g. Sonnet 4.x)* | Fast, clean full-stack TypeScript/JS refactoring, reliable multi-file wiring, clear explanations | Scene integration, UI/HUD plumbing, documentation (`README`, `PLAIN_GUIDE`), test fixing, geometry builders | `threejs-skills`, `code-documentation-doc-generate`, `code-documentation-code-explain`, `architect-review` |
| **Claude Haiku** *(or `Gemini Flash` / `Flash-Lite`)* | Ultra-fast, low-cost, parallelizable workers | Batch asset auditing, generating repetitive prop placement tables, checking test logs, searching codebases | `find-skills`, `free-3d-models` *(read-only survey / verification)* |
| **Gemini Neon / Pro (High / XHigh)** | Deep multimodal reasoning, GLSL/TSL math, visual screenshot inspection, complex cross-system debugging | Custom WebGPU/TSL shader passes, SSAO/GTAO horizon fixes, bloom & tone mapping, inspecting headless Chrome renders visually | `threejs-visual-validation`, `threejs-image-pipeline`, `threejs-screen-space-ambient-occlusion`, `threejs-atmosphere-aerial-perspective`, `threejs-spectral-ocean` |
| **GPT-6.3-Astra / Codex High-Reasoning** | Strict algorithmic invariants, spatial physics, complex math, hard debugging loops | Crowd navigation AI (`WorldPopulation`), path-graph collisions (`WallIndex`), procedural CAD/CSG geometry (`MeshData`), FFT water math | `threejs-procedural-geometry`, `threejs-gameplay-systems`, `paseo-committee` *(root-cause arbitration)* |
| **Luna / Fast Creative Coding Models** | Rapid ideation, styling, interactive explorers & shader prototypes | Building interactive parameter tuning UIs (`tools/playground.html`), audio-visual prototyping, lighting mood experiments | `playground`, `frontend-design`, `threejs-cinematic-scenes` |
| **Iceman / Deterministic Reviewer & QA Models** | Methodical, skeptical regression verification, strict spec enforcement | Pre-merge acceptance gates, sub-pixel flicker sweeps (`--motion`), comparing baseline vs overhaul metrics, auditing `verify.mjs` | `threejs-visual-validation`, `threejs-temporal-stability` |
| **Image Generator *(Nano Banana)* / `Gemini Carbon`** | 2D reference art, textures, concept stills, skybox/concept ideation | Generating moodboards & reference architectural styles before modeling, custom decals/signage concepts *(then turned into 3D via `img2threejs`)* | `img2threejs`, `ip-as-logo`, `threejs-reference-reading` |

> **Rule of thumb:** Never burn an expensive XHigh reasoning model on renaming 20 coordinates (`Haiku`/`Flash` handles that cleanly), and don't ask a tiny fast model to debug a WebGL2/WebGPU shader depth-reconstruction halo (`Neon`/`Astra` solves the math on the first try).

---

## 4. Ecosystem Skills Found via `find-skills` (Ready If You Want Them)

These external skills were discovered via `npx skills find` (not installed automatically — review before installing):

- **`cloudai-x/threejs-skills@threejs-geometry`** *(48K installs)* — procedural Three.js geometry primitives & extrusion patterns  
  Install: `npx skills add cloudai-x/threejs-skills@threejs-geometry`  
  Link: <https://skills.sh/cloudai-x/threejs-skills/threejs-geometry>
- **`cloudai-x/threejs-skills@threejs-materials`** *(50.3K installs)* — PBR materials, env maps, physical clearcoat & fabrics  
  Install: `npx skills add cloudai-x/threejs-skills@threejs-materials`  
  Link: <https://skills.sh/cloudai-x/threejs-skills/threejs-materials>
- **`cloudai-x/threejs-skills@threejs-asset-pipeline`** *(31.8K installs)* — glTF optimization, LOD budgets & texture compression  
  Install: `npx skills add cloudai-x/threejs-skills@threejs-asset-pipeline`  
  Link: <https://skills.sh/cloudai-x/threejs-skills/threejs-asset-pipeline>
- **`cloudai-x/threejs-skills@threejs-loaders`** *(44.5K installs)* — KTX2, Meshopt, Draco & progressive scene asset loading  
  Install: `npx skills add cloudai-x/threejs-skills@threejs-loaders`  
  Link: <https://skills.sh/cloudai-x/threejs-skills/threejs-loaders>
- **`gamedev-skills/awesome-gamedev-agent-skills@threejs-gltf-loading`** *(33.3K installs)* — GLB animation & scene normalization  
  Install: `npx skills add gamedev-skills/awesome-gamedev-agent-skills@threejs-gltf-loading`  
  Link: <https://skills.sh/gamedev-skills/awesome-gamedev-agent-skills/threejs-gltf-loading>
- **`img2threejs/img2threejs@img2threejs`** *(4.3K installs)* — single-image reference to procedural mesh / textured GLB workflow  
  Install: `npx skills add img2threejs/img2threejs@img2threejs`  
  Link: <https://skills.sh/img2threejs/img2threejs/img2threejs>

---

## 5. Suggested Next Steps

1. **Test Both Backends Interactively:** Open `?backend=webgpu` alongside default WebGL2 on a GPU machine and compare `park-birds`, `wharf`, and `02-olympic-way-mid-day` in `tools/playground.html`.
2. **Add High-Poly Parked Bikes & London Delivery Vans:** Use `src/procedural-mesh.js` (`loft` + `tubeAlong`) in `src/traffic.js` and `src/bicycle.js` to model articulated Royal Mail / supermarket delivery vans and tubed bicycle frames/baskets.
3. **Bake Local Probe Grids (`LightProbeGrid`) for Underpasses & Regent's Park Bridges:** Deepen indirect sky-bounce realism beneath **Bobby Moore Bridge** and inside **Canary Wharf B1** escalators (`threejs-lighting-and-gi`).
4. **Add Procedural Pedestrian Morphs / Clothing Variety:** Feed jacket trim stripes, scarves, and collars into `crowdSkin.js` vertex colors/uvs so close-up walkers along Olympic Way exhibit distinct autumn wool coats vs sportswear.
5. **Run Motion Flicker Audits Before Releases:** Periodically run `node tools/verify.mjs --metal --mode postfx --motion --inspect` to ensure moving leaves, water ripples, and specular rails stay free of sub-pixel shimmer.
