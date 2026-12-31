# Greater London expansion · merged implementation review

## Current visitor access (supersedes the historical review below)

**London 2019 expansion — first implementation in place; not playtested.** Commit `0e38cbd` includes all six sections: the shared rail system, Northwick Park, Harrow Hall, Regent Street, Cavendish/BT Tower and Heathrow including Paddington. Nine new local maps share a walking and fast-travel directory. New route and precinct checks are written, not run. The FreeMilk preview exceeds its 100 MB cap at 105.4 MB; GitHub Pages is a separate deployment. See the [live status table and journey guide](LONDON_2019_EXPANSION.md) for what is present, what is estimated and the remaining acceptance checks.

- At M35, walk through the open centre gate to the rear lifts. E or the arrow opens the floor directory. P3, P1, ground, library, café, teaching, 4F studios and 5F gallery have separate landings. The gallery shares its physical deck and stair with the studio. The side openings lead to the roofed Learning Platform.
- Between Olympic Way and Bridge Road, navigation shows the distance to the ticket hall first. Enter with F or the door button. For Bridge Road use the marked side exit (E or arrow); for Olympic Way use the main exit (F or door). Outdoor guidance resumes on the other side.
- At Wembley, use the local map for the Arena Square foyer, Quadrant Court grocery and the main outlet arcade. Enter with F or the door button. Use the foyer directory for the auditorium and outlet lifts for the shopping gallery, dining and Level Four cinema. Escalator landings use the same arrow action to change scenes. F returns outside from any public floor.
- Jubilee serves 20 stops through North Greenwich; Metropolitan still ends at Baker Street. Bond Street, Green Park, Bermondsey and Canada Water now have street portals and connected walking routes in [thamesPlan.js](../src/thamesPlan.js); street actions use the same station lookup as Tube boarding. Local checks on 30 December 2026 verified both walking directions, deck continuity, `nearbyStation`, exit, re-entry and both Finchley Road transfers (see below).
- These are playable interpretations, not a measured campus footprint, period-verified tenancies or a reconstruction of every public concourse. The bridge is staged, Wembley Stadium’s upper tiers remain scenery, and the cinema has no screened film. The arch uses a nominal 133 m outer crown above the pitch and 41 structural rings. Independent measurements, clearances and visual review remain open.
- Added `tools/publicAccess.test.mjs` for floor support, lift returns, deck separation, escalators and mapped approaches. The earlier test results below do not certify these changes. See [the atlas](LONDON_ATLAS.md) for the world records.
- **Verification · 30 December 2026.** `node tools/tube.mjs && node tools/thames.mjs` passed (20 stops, 43 clips, 10+16 vaults, 9 buskers, 10 conversations; 155,786 samples, 4,165.2 m). `node --test tools/*.test.mjs` passed **88/88** (including the district access audit suite). `node tools/verify.mjs --metal --journey --strict --timeout 360000` passed **113 checks** with 1 existing `wall-aabb-overlaps` warning, 0 failures, 0 console/page errors and 0 failed requests (168 captures). The verifier now restores the baseline quality profile before C2 diagnostics/captures after long journey runs, preventing adaptive quality from causing a false `c2-city-lighting` failure; the exit/re-entry check follows a clear radial path around approach footprints and reads the Thames stop count from the plan. A reduced current-tree runtime/journey recheck after subsequent approach edits also passed 113 checks. Local reports: `/tmp/ldn19-review-verify-final2/report.json` and `/tmp/ldn19-review-verify-current3/report.json`.

**29 December 2026** · Reviewed the *LDN19 — Greater London Expansion & Graphics Overhaul* plan against `main` at `4b194e2866906110e0e2768edb6f022fdfaf335e`, then retested the local fixes below. Git fetched and fast-forwarded from `51925c0`. The expansion plan starts at `f85157e`. Its Roman numerals describe a different scope from the older numbered milestones in the handover. The Tube extension is a separate, unnumbered section of the plan.

**Decision at that review** — Keep I, IV and V as playable checkpoints; the campus and Wembley reconstructions were then treated as outstanding, and later source work added the 1F–3F lift-served rooms, OVO Arena foyer/auditorium and outlet/cinema levels described above. No district has the independent route survey, matched photographic comparisons and sustained device results needed to close the whole brief. The [Phase VII graphics guide](PHASE_VII_GRAPHICS.md) proposes two passes, starting with the walk from Reuters Plaza to the B1 shops.

## Health by phase

### I · Baker Street to Regent’s Park — strongest playable checkpoint

The connected approach, two bridges, lakeside loop, Queen Mary’s Gardens, local map, optional pace and streamed park detail are present. The browser sampled all 169 ordered pairs of Marylebone destinations and routes from three extra points on the banks. The controller and bridge raycasts passed in [regents.mjs](../tools/regents.mjs).

The map gives 354.78 m from the main entrance to Clarence Gate, 282.78 m from the side entrance and 470.27 m from the main entrance to the far landing. All fall within 2% of the provisional 354, 278 and 464 m. The [atlas](LONDON_ATLAS.md) records the source limitations. Verify the period frontages, path lengths, planting and lake clearance before sign-off. The slower pace currently applies only in Marylebone.

### II · University of Westminster — eight playable levels, visual verification pending

M35 has an accessible approach, a reception exhibition, an open centre gate, two passages to the roofed Learning Platform and a rear directory. The colour keys on the street totem, foyer board and lift picker come from the same floor list. The picker marks the current level, including the two separate landings in the studio scene. Fast travel groups all eight floors and the Learning Platform under University of Westminster. F or the exit control returns to Marylebone Road.

- P3: walk through the representative Ambika installation. The side stairs return to M35; the central lift opens the directory.
- P1: print and model making on the left, CAT Lab on the right, with detailed plotters, a cutaway model and articulated robot geometry.
- 1F–3F: library stacks, quiet and group study, student common room, café and seminars A1–A3 and B1–B3 have doorway signage and local room names. Left and right are relative to the inbound lift approach.
- 4F–5F: the yellow studio and computer gallery share a guarded stair. The 5F central bay now leads to lift doors instead of a workstation.
- Winter: the entrance canopy and the Learning Platform have dedicated displays. These, the footprint, room assignments and dimensions are illustrative, not surveyed or period-verified.

[Public access tests](../tools/publicAccess.test.mjs) cover lift returns, physical doorway walks, the gallery stair, room status, model bounds and winter clearances; they passed in the 30 December run (88/88 overall, including the district access audit suite). [Browser checks](../tools/verify.mjs) include the directory, winter switches and camera views. 1F–3F also connect by stairs beside the lifts. Facing into the building, go right to climb or left to descend. Walk to the half-landing, use E or the arrow at the door, then walk the second flight. The 40-seat lecture room is straight ahead past A3 and B3 on 3F. Its layout and the stair dimensions are estimates. The new route, support, collision and camera-framing checks are recorded in the [district audit](DISTRICT_AUDIT.md). Earlier totals in the historical sections are superseded by the current verification above.

### III · Wembley — substantial existing game, reconstruction pending

- **Walk and groceries.** A local map probe measured 906.17 m from the station door to Raffles House against the provisional 920 m. The game has Olympic Way, Engineers Way, Arena Square, Lakeside Way and Fulton Road, plus the Bobby Moore Bridge route. [groceryPlan.js](../src/groceryPlan.js) defines Sainsbury’s Local and the representative Tesco Wembley Quadrant Express (Quadrant Court · Empire Way) with a door, interior and map pin; [publicAccess.test.mjs](../tools/publicAccess.test.mjs) verifies mapped routes from Raffles to the Quadrant, arena and outlet doors without crossing residences. The later Wembley Park Boulevard Tesco is excluded. The Bobby Moore Bridge underpass, the 190 m leg and period fit-out still lack an independent survey.
- **Stadium.** Pitch access, tiers, cables, match-day systems and a nominal 315 m span exist. The arch in [stadium.js](../src/stadium.js) uses a 129 m rise and then applies a 22° tilt. Its centreline peaks about 123.6 m above the nominal −4 m pitch, before chord offsets. Resolve the apex datum against the 133 m brief and measure the final outer geometry. A 3.7 m modelling radius and the 25 decorative glow hoops do not establish the specified 7.4 m diameter and 41 structural diaphragms. Audit roof clearance, concessions and public circulation as well.
- **OVO and outlet.** [westPrecinct.js](../src/westPrecinct.js) provides the arena exterior and south loggia. [publicRooms.js](../src/publicRooms.js) and [publicAccessPlan.js](../src/publicAccessPlan.js) now provide the estimated OVO foyer (box office/refreshments) and auditorium bowl with lift access; the outlet arcade, upper gallery, dining terrace and Level Four cinema lobby are linked by lifts and guarded escalators with tested returns, while the four original outlet shop interiors and entrance remain. The Level 4 lift and escalator now land in a representative cinema lobby with concessions, box office and poster lightboxes; Screen 1's doorway leads to the walkable auditorium, which keeps its estimated-layout notice and returns through the lobby. The browser test named `arena-entrance` tests **The O2 at Greenwich**, not the Wembley arena; `outlet-front` remains the portal camera. Interior visual/accessibility review remains open.

### IV · Existing places and central London — continuous riverside blockout

The [source register](LONDON_ATLAS.md) and changed prompts show an address pass. Building footprints and period interiors across the older neighbourhoods still need checking. [thamesPlan.js](../src/thamesPlan.js) connects the river landmarks, named approach destinations and eight Jubilee street entrances across two banks and four public crossings. [thames.mjs](../tools/thames.mjs) samples every walk in both directions: 155,786 floor/contact samples, components under 0.05 m and 4,165.2 m on the authored Westminster-to-Tower route. Both gallery lanes and two lift round trips passed. Six boats follow the inferred channel.

The banks, bridge gradients and landmarks are simplified. Prioritise measured bank lines, approaches and station entrances, then the tower openings, exhibition, machinery, stalls, local walkers and lighting. Keep the existing water and glass-floor tests when replacing geometry. Westminster, Waterloo, Southwark, London Bridge, Bond Street, Green Park, Bermondsey and Canada Water all have working street rail exits; the four new exits passed `nearbyStation`, exit, re-entry and both-direction floor checks.

### V · Canary Wharf — playable estate and B1, limited integration

There are ten street destinations, four lower-level stops, four pairs of escalator lanes, lifts and linked shopping corridors in [wharfPlan.js](../src/wharfPlan.js). [wharf.js](../src/wharf.js) adds a skyline, entrances, docks, squares, weather response and twelve local figures. The later detail commit supersedes the earlier note about absent pedestrians. The figures still lack destination-based journeys. The estate is compressed and remains resident after first use.

Prioritise the walkable quay crossing, the station canopy, two retail bays, covered lighting and reliable surface-to-mall wayfinding. Check decorative beds, posts and the two isolated dock spans against the walkable map. The current estate route checks cover the modelled paths. They cannot establish accuracy against a surveyed estate.

### Tube and shared systems

[Rail plan](../src/railPlan.js): 20 Jubilee and three Metropolitan stops. The four connecting street exits are authored and connected in [thamesPlan.js](../src/thamesPlan.js); see the [atlas](LONDON_ATLAS.md). On 30 December 2026, `tools/tube.mjs`, `tools/thames.mjs` (both directions), all 88 Node tests and the full browser verifier with `--journey` (113 pass, 1 existing wall-overlap warning, 0 fail) passed, including `nearbyStation`, station exit, re-entry and both Finchley Road transfers; a reduced runtime/journey recheck after the approach edits also passed 113. See the current verification above.

The shared spatial contract is incomplete. Hardcoded district predicates still choose navigation, rendering and movement independently. Only the park unloads nearby detail cells. Thames batches its structures by strip and Wharf retains the whole group. The route finder can still return a straight line for disconnected networks outside Marylebone. Validate segment walkability, floor and support before trusting a finite distance.

## Local debugging and evidence

- **Routes and vehicles.** From (−24, 2278) the nearest map edge led through the lake to Clarence Bridge. [navigation.js](../src/navigation.js) now samples the approach and checks up to eight nearby alternatives. If all nine fail, it clears the line and requests a closer path. [traffic.js](../src/traffic.js) now respects the ends of the Marylebone side streets. Driving south from Allsop previously entered the campus. Ten controller cases cover both directions.
- **Travel state.** [tube.js](../src/tube.js) blocks platform entry while driving, including a key press before the HUD refresh. [BootScene.js](../src/scenes/BootScene.js) prevents Baker Street or Wharf visits awarding the Olympic Steps checkpoint. The northbound test now leaves the paid hall and checks the street landing.
- **Water and structures.** [thames.js](../src/thames.js) uses a local tangent for boats under the rotated district. [wharf.js](../src/wharf.js) closes the 0.5 m gap above all four flights, restores the dock rail positions, aligns Cabot fountain effects and retains puddle dimensions. [wharfPlan.js](../src/wharfPlan.js) supplies floor-specific stops to the map and HUD. The station view previously read South Dock. [way.js](../src/way.js) and BootScene now keep rain, snow, blowing leaves and outdoor slip off the covered floor.
- **Regression evidence.** The new boat and landing assertions failed before the geometry fixes. Chromium reproduced the car, indoor rain and false checkpoint defects before their fixes. [verify.mjs](../tools/verify.mjs) adds those checks, map coverage, station labels, accurate outlet framing and new Wharf cameras. Tests changed in [regents.mjs](../tools/regents.mjs), [thames.mjs](../tools/thames.mjs) and [wharf.mjs](../tools/wharf.mjs).

**Verification on this working tree** — All seven Node suites passed using Node 26.15.1. Chromium requested Metal. The 960 × 540 desktop and 390 × 844 emulated portrait runs passed 89 checks each including the input journey. The 844 × 390 emulated landscape and 800 × 450 inspection runs passed 81 each without the journey. No reported warnings in the browser checks, page exceptions, console errors or failed requests. The separate Node module-type warning comes from loading native ES modules without a local package type.

A one-off probe called `LocalMap.update` with stubbed HUD elements and checked every route segment at intervals of at most 25 cm against the relevant floor or walkability function. It found no blocked samples among 225 ordered river pairs, 100 estate pairs and 16 mall pairs, including same-stop pairs. This measures plan geometry. It excludes dynamic obstacles and visual intersections. Temporary probe and reports are under `/tmp/opencode/ldn19/` in `route-audit.mjs`, `route-audit.log`, `unit.xml` and the `final`, `portrait`, `landscape` and `inspect` directories. The [graphics guide](PHASE_VII_GRAPHICS.md) preserves three captures and the browser commands.

```sh
node --test tools/ai.mjs tools/physics.mjs tools/weather.mjs tools/flats.mjs tools/regents.mjs tools/thames.mjs tools/wharf.mjs
node tools/verify.mjs --metal --strict --timeout 360000 --touch --mode forward --width 844 --height 390 --views bridge,wharf,wharf-mall,thames-tower --out /tmp/ldn19-vii-landscape
git diff --check
```

The GitHub connector reported no push workflow runs for the merge. The checked-in release workflow calls npm in a repository without a local package manifest. Add a separate push and pull-request workflow for the actual Node suites. Physical phones, prolonged memory behaviour, target GPU frame rates, archival comparisons and speaker output remain unverified.

## Earlier branch checkpoints

These are historical records from separate branches. Use the merged review above for current status.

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
