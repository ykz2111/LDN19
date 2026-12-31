# LDN19 review & handoff

## Current verification · 30 December 2026

Route verification is closed for the four Jubilee street exits and their connecting walking routes.

- `node tools/tube.mjs && node tools/thames.mjs` passed: 20 stops, 43 audio clips, 10 deep + 16 JLE vaults, 9 buskers, 10 conversations; 155,786 floor samples and 4,165.2 m of authored walk. `tools/thames.mjs` samples every `walks` polyline in both directions, including Oxford Street–New Bond Street–Green Park–Piccadilly–St James’s Park–Parliament Square/Westminster and Tower Bridge Road–Jamaica Road–Lower/Surrey Quays Road–Canada Water, checking riverside containment, floor continuity (steps < 0.05 m), deck contact and walking headroom.
- `node --test tools/*.test.mjs` passed **88/88** tests, including the new district access audit suite.
- `node tools/verify.mjs --metal --journey --strict --timeout 360000` passed **113 checks** with 1 pre-existing warning (`wall-aabb-overlaps`) and 0 failures, 0 console errors, 0 page errors and 0 failed requests; 168 captures were written to `/tmp/ldn19-review-verify-final2`. This includes the eight journey checks, both Tube directions, `nearbyStation`, station exit, walk and re-entry for Bond Street, Green Park, Bermondsey and Canada Water plus the older river/Wharf/Greenwich exits, and both Finchley Road northbound/southbound transfers. After the subsequent street-approach geometry changes, a reduced runtime/journey recheck also passed 113 checks (`/tmp/ldn19-review-verify-current3/report.json`).
- One harness failure appeared only under `--journey`: adaptive quality dropped to level 4 during the long replay, intentionally disabling detailed city lighting before `c2-city-lighting` ran. `tools/verify.mjs` now restores the baseline `auto` profile before C2 diagnostics/captures and records the quality level in the check detail. The exit/re-entry check now walks a clear radial path around the new approach footprints, and the Thames stop count is read from the plan instead of being hard-coded. The reduced replay and the full run then passed.
- Evidence is local headless Chromium with `--metal` requested. No physical-device FPS, visual survey or audio-rights audit is implied. Reports: `/tmp/ldn19-review-verify-final2/report.json` and `/tmp/ldn19-review-verify-current3/report.json`.

## 1. Resume point

Base: `aaaf07c` on `main`, after the audio merge (`20fe85a`) and Wembley changes. Scope: finish the interrupted review, not a new district or feature pass. The working tree already contained seasonal playback, park rail, retail terrain, hill and campus adjustments, verification changes and deletion of a merge scratch copy. Treat those as candidates, not verified fixes. Keep the zero-build browser entry and existing Node checks.

Checks to repeat: run the standalone checks in `.github/workflows/verify.yml`, then `node --test tools/*.test.mjs` and launch via Run. Review geometry against the actual collision predicates, not just the rendered scene.


## 2. Audio and baseline verification

- Initial local run: 62/63 unit checks passed. `tools/audio_runtime.test.mjs` stopped at the chime fade: the Web Audio test double lacked `exponentialRampToValueAtTime`. Extend the double rather than weakening the real envelope. The underlying regression was a synthesized seasonal cue going through a recorded-file loader with no `src`. The recovered oscillator path reuses the unlocked effects mixer.
- All 12 standalone checks exited successfully. The Tube check uses solid finishes under Node (`Image` is unavailable), so it verifies routes, not browser texture appearance. The audio audit measured 318 files and flagged 21 existing PA clips for unverified distribution rights. Do not equate asset integrity with permission to redistribute.


## 3. Geometry regression probes

- Reversing the north rail in `src/regentsPlan.js` moved the two cut points by ~16 and ~25 cm. The opening exit used the same bisection polarity as the entrance. A short rail from x=-68 to -65 at s=2371.2 also produced a backwards stub. Add a direction-invariance test and drop negative-length remnants.
- `src/retailParkPlan.js` owns the deck bounds. Use those directly in terrain blending. The old parking assertion treated a parked car in its own bay as an obstruction; distinguish building setbacks, occupied standard bays and reserved bays. Keep real car collisions in the route test.
- The recovered campus test only sampled the positive side of a seminar doorway, despite claiming both sides. Check a continuous entry lane from the corridor instead.


## 4. Fixes after reproduction

The new probes failed on the reversed rail and on the chair at (-7.5, 7.1). Rail cuts now track the previous gap state, trim 60 cm in metres, and skip backwards sections. The seminar desks and chairs moved together against the north partition, leaving a 1.8 m aisle. The route test samples centre and both sides every 25 cm across six rooms. Terrain now reads `RETAIL_ZONE`; the parking check requires a unique standard bay per car. Retained the recovered estimated Wembley Hill Road profile, not a new survey.

The audio test now checks start spacing, a positive fade, shared routing, disconnection, the 28-second outdoor repeat and no indoor repeat. CI includes the audio and Wembley façade checks, ensuring ffmpeg/ffprobe are available for the existing measurement script. The deleted `.merge-upstream` scene was an unreferenced merge copy; `src/scenes/BootScene.js` remains the real scene.


## 5. Evidence at that checkpoint

Node 26.15.1 at that checkpoint: **64/64** tests passed after the fixes, including the new rail regression. Re-ran `tools/regents.mjs` and `tools/retailPark.mjs` after the geometry changes (116 bays, 37 parked cars). CI targets Node 24; this is not a hosted CI result. No new assets, runtime dependency or build step. This was a direct code and test review, not an independent reviewer sign-off or a headphone pass. Current totals are recorded at the top of this file.

## Standards

- **Fixed — duplicate sources of truth.** `src/retailParkPlan.js` explicitly owns the retail footprint. Terrain now imports its bounds and the test builds both kinds of car blockers with the same calculation.
- **Follow-up — possible divergent change.** `src/scenes/BootScene.js` coordinates input, travel, audio and HUD. Before moving code, add a scenario for transit → street → interior → replay. Extract only the transition reset logic if it removes duplication. Assert that prompts, movement, radio and captions follow the new location without leaking state. This is a maintainability recommendation, not a standards violation.

## Spec

- **Fixed — seasonal feedback.** `SEASONS.md` describes seasonal audio; the shared mixer now schedules it without attempting a file download. Next: use the listening checklist in `audio/SOUND_BRIEF.md` and test season changes after tab resume, including 28 seconds outdoors at Christmas.
- **Fixed — walkability.** The park opening, six seminar aisles and retail deck now have explicit clearance/height tests. Next visual check: approach the west-bank opening from both sides, then walk 3F from the lift into A1 and B3. Check desk clearance and seated NPC alignment as well as collision.
- **Verified — station exits and street approaches.** Bond Street, Green Park, Bermondsey and Canada Water have working street portals and connected walking routes. Local runs on 30 December 2026: `tools/tube.mjs`, `tools/thames.mjs`, all 88 Node tests and the full browser verifier with `--journey` (113 pass, 1 existing wall-overlap warning, 0 fail) passed, covering both walking directions, `nearbyStation`, station exit, re-entry and both Finchley Road transfers. Do not rebuild these routes.

## Next agent: priorities outside this route pass

1. Resolve the 21 PA rights flags against `assets/audio/tube/SOURCES.md` before further distribution; replace anything that cannot be cleared. Re-run the audio audit.
2. Remaining playable-feature gaps, reconciling roadmap descriptions with the source:
   - Campus 1F–3F have lift-served library/study, café/student and six seminar rooms with modeled partitions and tested lift returns. A stair connection between these floors and a dedicated lecture space remain open.
   - OVO Arena foyer (box office/refreshments) and auditorium bowl are implemented and accessible from Arena Square; the outlet arcade, upper gallery, dining terrace and Level Four cinema lobby are linked by tested lifts and guarded escalators, with all four original outlet shop interiors preserved. These interiors are estimated layouts and were verified by the Node access tests/geometry probe, while dedicated interior camera/accessibility review remains open.
   - The Level 4 cinema now has a representative lobby and concessions (box office, pick & mix, poster lightboxes); Screen 1's doorway leads to the walkable auditorium with its estimated-layout notice, and the full visit returns through the lobby lift to the outlet and street.
   - Thames walkers include tourists, joggers and viewpoint-facing idle photographers; families, dog walkers and fuller weather variation remain to be added and checked against the river floor.
3. Before broadening the world further, use the current source and tests rather than older status prose in `docs/IMPLEMENTATION_PROGRESS.md`; preserve the November 2019 evidence limits in `docs/LONDON_ATLAS.md`.

Review count: 2 standards findings (1 fixed, 1 maintainability follow-up); 3 gameplay findings (all 3 fixed, with station exits and both Finchley transfers now browser-verified). No claim that a visual or accessibility survey has been completed.
