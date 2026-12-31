# LDN19 · Graphics, VFX & Animation Overhaul Status

> **Living Engineering Tracker** · Updated after every milestone with finished deliverables, test & visual verification evidence, work-in-progress notes, and the recommended Lead Model for the next milestone.

## London 2019 expansion · current working copy

**Status: first implementation, visual acceptance pending.** All six sections have code. The rail layer adds shared island platforms and distance-based loading. Nine walkable local maps cover Northwick Park and Harrow Hall together, two West End campuses, Paddington, two compact Piccadilly street exits and three Heathrow stops serving four terminals. The plans use the existing instanced room and station kits. T2/T3 share their scene. No new frame-rate, memory, visual-parity or physical-phone result is claimed.

[Current status by place, journey controls, estimates and verification gaps](LONDON_2019_EXPANSION.md). Source review and documentation are in place; the preview retry confirmed 105.4 MB against a 100 MB maximum. No reliable playable ETA until the size issue and verification are resolved. The last pushed revision `46b8763` did not run its verification job due to a GitHub billing lock; its separate build and deployment do not include this local work.

## Approved Strategic Decisions (2026-12-29)
- **Chapter 1 Execution Strategy**: **Canary Wharf vertical slice first** (`C1.1` → `C1.2` → `C1.3` as reference template, followed by `C1.4` Regent’s Park, `C1.5` Baker Street / Westminster M35, and `C1.6` Thames Walk & The O2).
- **Chapter 2 Renderer Backend (`C2.1`)**: **Three.js r187+ Dual-Backend (`WebGPURenderer` + TSL NodeMaterials with automatic WebGL2 fallback)**, keeping local vendoring and zero-CDN offline compatibility.
- **Hero Prop Asset Policy (`C2.4`)**: **Procedural + curated local CC0 / `img2threejs` GLB hero props** via vendored `GLTFLoader` + `MeshoptDecoder` alongside `KTX2Loader`.
- **Execution Cadence**: Pause after each milestone, log finished work & verification results here, and suggest the best model to switch to for the upcoming milestone.

---

## Completed Milestones

### ✅ Milestone C1.1 · Cross-District Binding, Shelter-Aware VFX & 128 m Spatial Streaming Contract
- **Completed**: `2026-12-29`
- **Verification**: `15/15` Node test suites passing, `git diff --check` clean.
- **Files Changed**:
  - `[NEW]` [src/districtCells.js](file:///Users/ykz21/LDN19/src/districtCells.js) — Reusable `createCellStreamer` (`128 m` cells, `195 m` enter / `228 m` leave hysteresis, buffer disposal, `generation` tracking) and `OVERHEAD_SHELTERS` / `isUnderOverheadShelter` / `nearestOverheadShelter` across Wembley, Canary Wharf, Marylebone, and Tower Bridge.
  - `[MODIFY]` [src/contactLight.js](file:///Users/ykz21/LDN19/src/contactLight.js) — Expanded cache key with `atWharf`, `riverside`, `covered` (Wharf B1), and `cellGen`.
  - `[MODIFY]` [src/vfx.js](file:///Users/ykz21/LDN19/src/vfx.js) & [src/scenes/BootScene.js](file:///Users/ykz21/LDN19/src/scenes/BootScene.js) — Blocked rain ripples/motes under all 10 London canopies/galleries and dynamically routed nearest canopy bounds into `weather.js` and `outdoorFinish.js`.
  - `[MODIFY]` [src/regentsPark.js](file:///Users/ykz21/LDN19/src/regentsPark.js) & [src/way.js](file:///Users/ykz21/LDN19/src/way.js) — Migrated Regent’s Park cell streaming onto `createCellStreamer` and wired `cellGen` propagation.
  - `[MODIFY]` [src/population.js](file:///Users/ykz21/LDN19/src/population.js) & [src/crowdMotion.js](file:///Users/ykz21/LDN19/src/crowdMotion.js) — Added Manhattan district-band culling and per-actor `groundAt` / `floorY` / `indoorFloor` hooks.
  - `[NEW]` [tools/districtCells.test.mjs](file:///Users/ykz21/LDN19/tools/districtCells.test.mjs) — Automated verification of shelters, canopy VFX rejection, cell hysteresis, and cross-district `contactLight` binding.

### ✅ Milestone C1.2 · Canary Wharf Plaza, Foster Canopy, Animated Escalators & Live Dock Water
- **Completed**: `2026-12-29`
- **Verification**:
  - `15/15` Node suites passing (including expanded `tools/wharf.mjs` checks for live dock water `+Y` normals, animated escalator treads, ground contacts, and 128 m cell unloading).
  - Chromium Metal strict verification (`tools/verify.mjs --metal --strict --mode both --profile --width 960 --height 540`): **86/86 pass, 0 warn, 0 fail** (`shaderError: false`, `postfxActive: true`).
  - **Draw-call & frame-time improvement**: Canary Wharf forward calls reduced from `429` (`369` estate) → **`353`** (`242` total / `158` estate at `wharf-landing`); median `16.1–16.8 ms` (`p95: 16.6–17.5 ms`).
  - Visual captures audited in `/tmp/ldn19-c12-check-v2/` (`wharf--forward.png`, `wharf--postfx.png`, `wharf-landing--postfx.png`, `wharf-clocks--postfx.png`, `wharf-rain--postfx.png`, `wharf-night--postfx.png`).
- **Files Changed**:
  - `[MODIFY]` [src/waterOptics.js](file:///Users/ykz21/LDN19/src/waterOptics.js) — Added `WATER_PRESETS.dock` calibrated for sheltered Canary Wharf dock basins.
  - `[MODIFY]` [src/proceduralArchitecture.js](file:///Users/ykz21/LDN19/src/proceduralArchitecture.js) — Added `'curtain-wall-tower'` archetype with `'curtain-wall-podium-bay'` and `'curtain-wall-bay'` modules.
  - `[MODIFY]` [src/wharf.js](file:///Users/ykz21/LDN19/src/wharf.js) —
    - Replaced flat tower box fronts with deep recessed double-height colonnade lobbies (`KitMeshWriter` material-slot compilation), revolving door drums, warm backlit receptions, distinct per-tower palettes, fixed curtain-wall roughness/metalness shader variation, and `groundContacts` across every tower, lift core, planter, plinth, and clock.
    - Replaced static dock boxes with tessellated North & South Dock `WharfDockWater` (`WATER_PRESETS.dock`, quay coping walls, West India Quay pier damping, frustum-gated `createPlanarReflector`).
    - Upgraded all 4 Norman Foster glass canopies with cast-steel rib shoe plates, granite plinths/drains, longitudinal purlins/EPDM gaskets, warm linear underside LEDs + evening downlights, consolidated non-stacking transom signage, and sculpted Underground roundel monolith.
    - Built animated dual-lane escalator treads & yellow safety nosings synced to `beltSpeed` (`±0.75 m/s`), brushed-steel comb plates, glass balustrades, curved rubber handrails, skirt LEDs, and bolted red/green lane-direction indicators.
    - Sculpted all 6 Reuters Plaza world-time clocks (`LONDON`, `NEW YORK`, `FRANKFURT`, `HONG KONG`, `TOKYO`, `SYDNEY`) with instanced bezels/lenses/rotating hands, backlit dusk dials, and clean spacing clear of the bronze ribbon sculpture.
    - Replaced 20 dodecahedron trees with pipe-model London planes in cast-iron grilles, removed the 5 fake pulsing plaza puddle overlays in favor of `outdoorFinish.js` dry-canopy masking, batched plaza hardware, and wired `createCellStreamer` (`128 m` cells).
  - `[MODIFY]` [src/scenes/BootScene.js](file:///Users/ykz21/LDN19/src/scenes/BootScene.js) — Passed `renderer`, `waterEnv`, and `camera` into `buildWharf` / `estate.update`, wired `estate.renderReflection` in `preRender`, propagated `env.wharfCellGen`, and added `estate.dispose()`.
  - `[MODIFY]` [tools/wharf.mjs](file:///Users/ykz21/LDN19/tools/wharf.mjs) — Added assertions for `WharfDockWater` upward normals, `Wharf ground contacts`, animated `Wharf escalator treads`, and 128 m cell streaming/unloading.

---

### ✅ C1.3 · Jubilee Place B1 shopfronts, lighting and pedestrians

- **Shopfronts** — Seven shop types share a two-metre bay layout in [mallDisplays.js](../src/mallDisplays.js). Bouquets, hanging jackets, book spines, cups, striped bakery stalls, spectacle frames and necklace stands identify each shop with its fascia hidden. These are display fronts with closed doors.
- **Lighting** — The four flights use player elevation to fade sun and plaza lights, change environment maps at zero reflection weight, and bring up fixed warm fixtures using the existing seven-light pool. The concourse uses the retail environment. The transition approximates light occlusion from the viewer's position.
- **Population** — Walkers follow three concourse loops. Sixteen riders use four pairs of opposing lanes, stop walking on the moving treads and cross beyond the handrails. The crowd uses shared pose batches and B1 contact shadows. Routes are scripted and do not simulate queues or yielding.
- **Verification** — 16 Node tests passed including a minute of simulated rider travel. Chromium Metal passed 88 checks with no warnings or failures. The ramp test compares eleven elevations in both directions. The 27 forward and postprocessed captures in `/tmp/ldn13final/` include seven sign-hidden storefronts, both ramp directions, the plaza and the dry mall during rain. Reproduce the close-ups with the `wharf-shop-*` view IDs in [verify.mjs](../tools/verify.mjs).

---

The mall and ramp also passed the runtime checks in clay and subpixel inspection mode (`/tmp/ldn13inspect/`) and eight-frame motion mode (`/tmp/ldn13motion/`). The motion diagnostics show the largest changes along the ceiling strips and shop trim.

### ✅ C1.4 · Regent’s Park botanical trees, carved lake basin and articulated park life

- **Planting** — [parkPlants.js](../src/parkPlants.js) generates four broadleaf forms with tapered branch hierarchies, autumn foliage, wind, root tufts, reeds and layered roses. The 1,188 tree placements include a new row along the west-bank walk. Detailed cells retain the 128 m streaming contract. Distant variants share batches across 384 m blocks.
- **Lake** — The mapped shoreline cuts through the lawn. A bank connects to a bed shaped by the shared water depth preset. A continuous 1.5 m grid removes mismatched subdivisions along moving wave edges. The water surface sits 16.5 cm below datum. The terrain and Baker Street apron clear the basin. The western tip now participates in the shoreline test.
- **Wildlife** — [parkBirds.js](../src/parkBirds.js) animates three swans and four mallards. Elapsed time drives swimming, feeding, wing and head movement. Swan necks use continuous articulated surfaces. Wake direction and strength follow velocity. Unused wake slots start at zero across the shared water system. The birds follow scripted loops.
- **Checks** — All 16 Node tests passed. The park tests sample the deck, cutout area, basin depth, terrain clearance, tree counts across streaming transitions and 30 seconds of bird motion. Chromium Metal passed 90 checks with no warnings or failures on the main, inspection and motion runs. Local reports are in `/tmp/park14verified/`, `/tmp/park14inspect/` and `/tmp/park14motion/`. The close-up views are `park-bank`, `park-birds` and `park-swan`.
- **Rendering cost** — At 960 × 540 with postprocessing, the bridge view rose from 306 to 411 draw calls and the rose garden from 183 to 337. Distant batching reduced the first iteration’s cost. The checks do not establish sustained mobile performance.

### ✅ C1.5 · Baker Street night glow, street props and Westminster campus M35

- **Night** — Lamp heads emit into the shared lantern pool. Station, M35 soffit and the Marylebone Road shelter register extra emitters. Shop interiors and campus floor bands use `window-warm`, which evening mode already drives.
- **Street** — A TfL shelter, crossing bollards and a kiosk sit on the pavement. The M35 ramp, foyer threshold and three station approaches stay clear. `marylebone-routes` and `m35-ramp` still pass.
- **Campus** — Horizontal glazing sits on the teaching block above the podium. Recessed soffit strips use the evening window material.
- **Checks** — 16 Node tests passed. Chromium Metal passed 90 checks with no warnings. Captures are in `/tmp/ldn156/` (`night-baker`, `campus`, `holmes`, `marylebone`, `snow-baker`).

### ✅ C1.6 · Thames Walk material split, sculpted boats, landmarks and dusk

- **Materials** — River structures batch by stone, brick, iron, gold and paint instead of one roughness. The O2 membrane uses a named PTFE material separate from the yellow masts and steel cables.
- **Boats** — Six hulls use tapered geometry, cabins, glazing and funnels. Wake direction still matches boat forward. `tools/thames.mjs` checks the split materials and the six wakes.
- **Landmarks** — Tower Bridge dusk strips remain. London Eye capsules carry unlit warm points. Clock faces stay readable at night.
- **Checks** — Same 90 Metal checks include `thames-stops`, both Tower lifts and North Greenwich. Views: `thames-clock`, `thames-eye`, `thames-tower`, `thames-night`, `thames-rain`.

---

---

## Chapter 2 & World Graphics Overhaul (`C2.1 – C2.6` + `2026-12-30` Pass)

> Chapters `C2.1–C2.6` are implemented in the repository (both WebGL2 default and `?backend=webgpu` TSL pipeline), followed by a terrain, lighting/atmosphere/water, high-poly procedural geometry, and curated CC0 Poly Haven asset pass.

### ✅ `C2.1–C2.6` · Core Dual-Backend Graphics & Animation Engine
- **WebGPU & TSL Pipeline**: [src/nativeRenderer.js](../src/nativeRenderer.js), [src/nativeLighting.js](../src/nativeLighting.js), [src/nativeGrade.js](../src/nativeGrade.js), [src/weatherNodes.js](../src/weatherNodes.js) — `PassNode` MRT + opaque `normalView` GTAO pre-pass (`builtinAOContext` indirect-only), `CSMShadowNode` (3 cascades, `196 m` maxFar), `TRAANode` + luminance reactive rejection, `BloomNode` (`threshold: 1.7`), `64×36` weighted log-luminance adaptation, film grade, and AgX transform.
- **WebGL2 PostFX Pipeline**: [src/postfx.js](../src/postfx.js), [src/cityLighting.js](../src/cityLighting.js), [src/cityShadows.js](../src/cityShadows.js), [src/irradianceGrid.js](../src/irradianceGrid.js), [src/contactLight.js](../src/contactLight.js), [src/atmosphere.js](../src/atmosphere.js), [src/atmosphereFields.js](../src/atmosphereFields.js), [src/finish.js](../src/finish.js) — MSAA×4 scene target, 3-cascade CSM atlas, 3D GI probe grid, half-res GTAO + bent-normal buffer (`8` directions × `5` steps with minimum-difference edge-safe normal reconstruction and view-space thickness falloff), IGN-dithered dual-scattering clouds, Rayleigh/Mie aerial inscatter, HDR Karis bloom (`threshold: 1.7`, optional anamorphic streak & warm halation in wide mode), and `32³` 3D LUT film grade.
- **Water Optics & Wealdstone Brook**: [src/waterOptics.js](../src/waterOptics.js), [src/brook.js](../src/brook.js), [src/way.js](../src/way.js) — Added `WATER_PRESETS.brook` + chromatic RGB shallow caustics, backlit wave crest subsurface scatter, flow windrow foam, and Cox–Munk horizon slope-variance roughness clamping; animated live in `way.js` alongside Thames, Regent's Park Lake, and Canary Wharf docks.
- **Terrain & Geological Relief**: [src/coords.js](../src/coords.js), [src/terrain.js](../src/terrain.js) — Stratified Brent/Harrow/Horsenden outer ridge shoulders (preserving all walkable streets and core `radial <= 560` elevations), `152×152` adaptive grid with continuous North/East/West horizon closure skirts, causal 3-scale field shader (`slope`, `strata`, `macro/meso/detail` with distance-attenuated relief normals), jointed limestone/ragstone outcrops along Wealdstone Brook and cutting walls, and distant woodland ridge clusters (`NaN boundingSpheres: 0`).
- **High-Poly Vehicles, Crowds, Furniture & Curated CC0 Poly Haven GLBs**: [src/heroProps.js](../src/heroProps.js), [assets/models/SOURCES.md](../assets/models/SOURCES.md), [src/traffic.js](../src/traffic.js), [src/busModel.js](../src/busModel.js), [src/characters.js](../src/characters.js), [src/staffCharacters.js](../src/staffCharacters.js), [src/crowdSkin.js](../src/crowdSkin.js), [src/crowdBatches.js](../src/crowdBatches.js), [assets/meshes/textiles.js](../assets/meshes/textiles.js), [src/furniture.js](../src/furniture.js), [src/marylebone.js](../src/marylebone.js), [src/regentsPark.js](../src/regentsPark.js), [src/stadium.js](../src/stadium.js), [src/bakerLandmarks.js](../src/bakerLandmarks.js) —
  - Bundled 5 additional compressed CC0 Poly Haven GLBs (`street_lamp_01.glb`, `outdoor_table_chair_set_01.glb`, `metal_trash_can.glb`, `rock_09.glb`, `potted_plant_04.glb` — `161–336 KB` each via `Meshopt + WebP`).
  - Upgraded car/bus shells, roofs, mirrors, bumpers, lamp clusters, revolved wheels, and chamfered distant LODs; upgraded pedestrian footwear, backpacks, briefcases, totes, caps, skinned textile weave bump relief, chamfered `distantCrowd` silhouettes, station staff uniforms, devolved park lamps/benches, all Olympic Way bollards, Royal Mail pillar boxes, and Bobby Moore / Holmes bronze statues.
- **Verification**:
  - Node suites (`ai`, `physics`, `weather`, `flats`, `regents`, `thames`, `wharf`, `tube`, `*.test.mjs`): **71 / 71 passing**.
  - Chromium Metal WebGL2 (`1280×720`): **104 pass, 1 warn, 1 pre-existing fail (`tube-entertainment` check at headless audio/lounge gate), zero NaN errors, zero shader errors**.
  - Chromium Metal WebGPU (`--backend webgpu`): **103 pass, zero page errors, zero shader errors**.

## Roadmap Tracker (Chapters 1 & 2)

| ID | Work Item | Status | Lead / Recommended Agent |
| --- | --- | --- | --- |
| **C1.1 – C1.6** | Districts, Shelters, Canary Wharf B1, Regent’s Park, Baker St/M35, Thames/O2 | ✅ **Done** | Multi-agent |
| **C2.1 – C2.6** | Dual-Backend WebGPU/WebGL2, CSM+GTAO+GI, Sky/Clouds, KTX2/GLBs, Crowd Skinning, Bloom/AgX | ✅ **Done** | Multi-agent |
| **G2.7** | Terrain Strata, Horizon Closure, Brook Optics, High-Poly Vehicles/Crowds/Statues & 5 CC0 Poly Haven GLBs | ✅ **Done** | Gemini Neon / Claude Sonnet |
