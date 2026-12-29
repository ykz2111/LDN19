# LDN19 · Graphics, VFX & Animation Overhaul Status

> **Living Engineering Tracker** · Updated after every milestone with finished deliverables, test & visual verification evidence, work-in-progress notes, and the recommended Lead Model for the next milestone.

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

## Up Next (Paused for Model Switch)

### ⏭️ Next Milestone: C1.3 · Canary Wharf B1 (Jubilee Place) Distinct Shopfronts, Slab Lighting & Mall Crowd
- **Recommended Lead Model**: **Gemini Carbon** (`gemini-4-carbon`, *Better Paseo Antigravity*) — or stay on **Gemini Neon** if you prefer maximum continuity across `wharf.js`!
  - *Why **Gemini Carbon***: Ideal cost/speed/quality balance for building the 7 distinct procedural retail shopfront kits (`FLORIST`, `TAILOR`, `BOOKS`, `CAFÉ`, `DELI`, `OPTICIANS`, `JEWELLERY` legible with signs hidden), street-to-B1 ramp lighting transition & zero slab light-leak in `way.js` / `streetLighting.js`, and floor-aware B1 + escalator pedestrians in `population.js` / `BootScene.js`.
  - *Fast Alternative*: **GPT-6.2-Sol** or **GPT-6.1 Terra** (*Office*) for rapid retail kit iteration.
  - *Free Verifier*: **DeepSeek V4.1 Flash 1214 Free** / **Nemotron 3.5 Super VL (free)** for `wharf-mall` & `wharf-mall-rain` sign-hidden checks.

---

## Roadmap Tracker (Chapters 1 & 2)

| ID | Work Item | Status | Suggested Lead Model |
| --- | --- | --- | --- |
| **C1.1** | Cross-District Binding, Shelter-Aware VFX & 128 m Spatial Streaming Contract | ✅ **Done** | GPT-6.3-Astra / Gemini Carbon |
| **C1.2** | Canary Wharf Plaza, Foster Canopy, Animated Escalators & Live Dock Water | ✅ **Done** | Gemini Neon |
| **C1.3** | Canary Wharf B1 (Jubilee Place) Distinct Shopfronts, Slab Lighting & Mall Crowd | ⏭️ **Next Up** | **Gemini Carbon** *(alt: stay Gemini Neon / GPT-6.2-Sol)* |
| **C1.4** | Regent’s Park Botanical Trees, Carved Lake Basin & Articulated Park Life | ⏳ **Queued** | **Gemini Neon** *(+ Grok 4.6)* |
| **C1.5** | Baker Street Night Glow, Street Props & Westminster Campus M35 Envelope | ⏳ **Queued** | **Gemini Carbon** *(+ GPT-6.2-Astra)* |
| **C1.6** | Thames Walk & The O2 Material Split, Sculpted Boats, Landmarks & Dusk | ⏳ **Queued** | **GPT-6.3-Astra** *(+ Grok 4.6)* |
| **C2.1** | Dual-Backend Three.js r187+ (WebGPU/TSL + WebGL2) & Velocity-Buffer Reactive TAA | 📋 **Planned** | **GPT-6.3-Astra** *(+ Gemini Neon)* |
| **C2.2** | 3-Cascade CSM, True Screen-Space GTAO + Bent Normals & GI Probe Grids | 📋 **Planned** | **GPT-6.3-Astra** *(+ Gemini Carbon)* |
| **C2.3** | Rayleigh/Mie Sky, Aerial Perspective, Volumetric Clouds & Light Shafts | 📋 **Planned** | **Gemini Neon** *(+ GPT-6.3-Astra)* |
| **C2.4** | Modern Asset Pipeline (Full KTX2 ORM, CC0/`img2threejs` GLB Props & Wet Glass) | 📋 **Planned** | **Gemini Carbon** *(+ Gemini Helium)* |
| **C2.5** | GPU Crowd Skinning / VAT, Secondary Cloth Motion & Escalator/Transit IK | 📋 **Planned** | **Grok 4.6** *(+ GPT-6.2-Astra)* |
| **C2.6** | Multi-Mip Veiling Bloom, Asymmetric Eye Adaptation, Filmic Grade & Playground | 📋 **Planned** | **Gemini Neon** *(+ Gemini Carbon)* |
