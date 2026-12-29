
## Phase IV · playable blockout, 2026-12-29

Baseline f85157e8e61ba2a806ae28a940f1040bf026dd9c. Worktree checkpoint only. Concurrent park edits share the game and verification files.

- Added src/thamesPlan.js, src/thames.js and tools/thames.mjs. Integrated via src/scenes/BootScene.js, src/way.js, src/navigation.js and src/teleport.js. Updated src/interiors.js and src/groceryPlan.js address prompts. Extended tools/verify.mjs, GRAPHICS.md, WEMBLEY_GAME_HANDOVER.md and docs/LONDON_ATLAS.md.
- G opens Thames Walk, M routes, F operates the bridge lifts. The four public crossings are Westminster, Millennium, London and Tower. The Westminster Bridge west end to Tower Bridge south end measures 4,161 m along the authored route.
- node tools/thames.mjs checks 39,909 samples spaced at most 25 cm apart, both gallery lanes, road and water rejection and representative downward Three.js raycasts against actual geometry. Existing node tools/ai.mjs, tools/physics.mjs, tools/weather.mjs and tools/flats.mjs passed.
- Browser commands and temporary report / screenshot directories follow. Each capture records the median and maximum (nearest-rank p95) of five frames. Treat these as smoke checks only. The SwiftShader boot timed out. Use Metal on this Mac.

```sh
node tools/verify.mjs --metal --mode both --width 640 --height 360 --views thames-clock,thames-eye,thames-tower,thames-night,thames-glass,thames-snow,thames-rain --out /tmp/river-review --timeout 300000
node tools/verify.mjs --metal --touch --mode forward --width 390 --height 844 --views thames-tower,thames-glass --out /tmp/river-touch --timeout 300000
```

Next, replace the estimated bank lines and property footprints with attributed survey geometry, measure against independent pedestrian routes and match eye-level photos. The playable space is confined to corridors, with simplified station fronts, market stalls, towers, exhibition and machinery. No rail extensions, match-day crowd test in the new district, verified historic building corrections, region-specific NPC routes, custom river audio recordings or listening test. Verify full weather surface response and reflections, eliminate secondary gaps outside the walking corridor and test long-session memory on target hardware.

Final Metal runs on 2026-12-29 passed 71 checks each on desktop and emulated touch, with no console errors, page errors or failed requests. The checks include all 15 river stops and two lift and district round trips. Reports are in /tmp/river-review/report.json and /tmp/river-touch/report.json.

## Phase I · Southern Regent’s Park, 2026-12-29

Base f85157e8e61ba2a806ae28a940f1040bf026dd9c. Git fetch and fast-forward pull reported current. Implementation checkpoint e22740835cafa07e43cf3a4de7717dcf9518f866 on local branch phase1-regents-park. The separate branch excludes unrelated Thames work in the shared main checkout. No deployment or push.

Changed files under src are bakerPlan.js, bakerStreet.js, marylebone.js, regentsPlan.js, regentsPark.js, coords.js, terrain.js, navigation.js, population.js, way.js, contactLight.js, posters.js, streetLighting.js, traffic.js and scenes/BootScene.js. Tests live in tools/regents.mjs, tools/verify.mjs and tools/journey.mjs. Records include GRAPHICS.md, WEMBLEY_GAME_HANDOVER.md, docs/LONDON_ATLAS.md, docs/park-anchors.csv and this log.

- Phase I extends the Tube-connected Marylebone map to 13 destinations. Three measured graph routes fall within 2% of the provisional targets. The two banks form a loop via Clarence and York bridges. Sixteen additional walkers use the lake and garden paths. The 1.4 m/s setting is optional in Marylebone.
- Standalone checks passed with node tools/ai.mjs, node tools/physics.mjs, node tools/weather.mjs, node tools/flats.mjs and node tools/regents.mjs. The park check samples every path at most 25 cm apart, runs stepWalker at both speeds, raycasts the bridge decks and checks three detail unload cycles.
- Temporary evidence is local to this machine. Baseline /tmp/phase1-before/report.json recorded 63 passes. The district camera sweep in /tmp/phase1-final passed 70 checks. It covers daytime, snow at night, rain, match-day population toggling and repeated garden returns. Check bridge--postfx.png, gate--forward.png, roses--postfx.png, terrace--postfx.png, lake--postfx.png, york--postfx.png and park-snow--postfx.png. See /tmp/park-desktop for the refined lattice and the keyboard journey, 78 passes. Shared checkout touch replay /tmp/park-mobile passed 82 checks including concurrent district checks. The independent six-point reference map is /tmp/ldn19-park-map/map.html. Offline desktop and phone search, clear and list selection passed.
- A subsequent full camera sweep in /tmp/park-checkpoint captured the latest bridge, rain and snow. The Felda hallway replay overshot the door trigger before reaching the park input stage. The follow-up replay walks back when outside the trigger. It keeps both original latch assertions.
- Chromium used the Metal backend. A 60-second baseline evaluation timed out under load. Use --timeout 360000. Frame data cover five intervals per view. Further work includes an independent distance survey, period shop and garden references, more detailed trees and sustained hardware profiling. The first map task for Phase II is replacing the campus envelope while preserving the M35 ramp connection.

Reproduction from the checkpoint branch

```sh
node tools/verify.mjs --metal --mode both --width 960 --height 540 --views bridge,gate,roses,york,terrace,park-rain,park-snow,museum,lake --journey --strict --timeout 360000 --out /tmp/park-checkpoint
node tools/verify.mjs --metal --touch --mode forward --width 390 --height 844 --views gate,bridge --journey --strict --timeout 300000 --out /tmp/park-mobile
node tools/verify.mjs --metal --mode both --width 800 --height 450 --views bridge,gate,roses --journey --strict --timeout 360000 --out /tmp/park-replay
```

Final isolated replay /tmp/park-replay/report.json passed 78 checks, including Felda, both latch states, park pace controls, the walking journey and shader checks. The final map is captured in play-park-map.png. The touch replay preceded the last marker enlargement and hallway recovery change. It used Chromium emulation, not physical hardware.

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
