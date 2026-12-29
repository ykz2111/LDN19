# Phase V implementation checkpoint

Base revision `f85157e8e61ba2a806ae28a940f1040bf026dd9c`. Fast-forward pull reported current. Phase V is an independent change on this base, which lacks phases I–IV.

- `src/wharfPlan.js` and `src/wharf.js` contain the estate, skyline, dock bridge, public spaces, station entrances and linked mall corridors.
- `src/navigation.js`, `src/scenes/BootScene.js` and `src/way.js` integrate floor-specific maps, street visibility, quick travel, two-way lift actions and escalator motion.
- `tools/wharf.mjs` samples the routes every 25 cm and tests floor, collision, controller and geometry behaviour. `tools/verify.mjs` adds two camera views and transfer checks. It measures renderer calls between consecutive animation callbacks and honours the timeout option during evaluation.
- See `WEMBLEY_GAME_HANDOVER.md`, `INTERIORS.md` and `docs/LONDON_ATLAS.md` for operating instructions and model limitations.

## Validation

Passed `node tools/ai.mjs`, `node tools/physics.mjs`, `node tools/weather.mjs`, `node tools/flats.mjs`, `node tools/wharf.mjs` and `git diff --check`.

Focused Chromium renders at 640 × 360 used a standalone camera and lighting rig. Local captures are /tmp/entrance.png, /tmp/mall.png, /tmp/stairs.png, /tmp/skyline.png and /tmp/quay.png. Five isolated browser round trips through the BootScene actions and touch map passed at 390 × 844 with unrelated game systems stubbed. Full touch verification exceeded the original 60 s evaluation limit.

## Remaining work

Replace the fast-travel shortcut with the separately planned Jubilee extension and platform simulation. Survey pedestrian distances, compare landmark views to archival photographs, refine the simplified station and retail frontages and add district pedestrians. Validate the full touch and weather matrix, crowds, performance percentiles and memory over repeated transitions. The estate currently uses one lazy scene group with instanced boxes, without 128 m streaming.

## Desktop browser result

`node tools/verify.mjs --chrome /usr/bin/chromium --mode forward --width 384 --height 216 --views wharf,wharf-mall --timeout 480000 --out /tmp/wharf-final` passed 66 checks with no warnings or failures, including the three station and lift checks. Report and game screenshots are in /tmp/wharf-final. Software rendering took 145.9 s to boot. Single-frame samples were 2440 ms outside and 1261 ms in the mall, with 467 geometries and 208 textures reported in both. These measurements do not establish native GPU performance. This run loaded the scene before final sign, shelf, barrier and map approach changes. Focused Chromium renders, touch route checks and the Node estate tests cover those later changes.
