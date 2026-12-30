# LDN19 review & handoff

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


## 5. Final local evidence

Node 26.15.1: **64/64** tests passed after the fixes, including the new rail regression. Re-ran `tools/regents.mjs` and `tools/retailPark.mjs` after the geometry changes (116 bays, 37 parked cars). CI targets Node 24; this is not a hosted CI result. No new assets, runtime dependency or build step. This was a direct code and test review, not an independent reviewer sign-off or a headphone pass.

## Standards

- **Fixed — duplicate sources of truth.** `src/retailParkPlan.js` explicitly owns the retail footprint. Terrain now imports its bounds and the test builds both kinds of car blockers with the same calculation.
- **Follow-up — possible divergent change.** `src/scenes/BootScene.js` coordinates input, travel, audio and HUD. Before moving code, add a scenario for transit → street → interior → replay. Extract only the transition reset logic if it removes duplication. Assert that prompts, movement, radio and captions follow the new location without leaking state. This is a maintainability recommendation, not a standards violation.

## Spec

- **Fixed — seasonal feedback.** `SEASONS.md` describes seasonal audio; the shared mixer now schedules it without attempting a file download. Next: use the listening checklist in `audio/SOUND_BRIEF.md` and test season changes after tab resume, including 28 seconds outdoors at Christmas.
- **Fixed — walkability.** The park opening, six seminar aisles and retail deck now have explicit clearance/height tests. Next visual check: approach the west-bank opening from both sides, then walk 3F from the lift into A1 and B3. Check desk clearance and seated NPC alignment as well as collision.
- **Open — station calls are not street exits.** `src/railPlan.js` already lists 20 Jubilee stops. Bond Street, Green Park, Bermondsey and Canada Water lack playable exits. Do not duplicate the service. Start with one paired entry/exit, test `stationExit`, `Tube.exitToStreet(true)` and `nearbyStation` together, and preserve the three-stop Metropolitan. Southwark and London Bridge already have both Thames portal records and shared return logic.

## Next agent: priorities outside this patch

1. Resolve the 21 PA rights flags against `assets/audio/tube/SOURCES.md` before further distribution; replace anything that cannot be cleared. Re-run the audio audit.
2. Fill the missing street connections above. Use `src/thamesPlan.js` and `tools/tube.mjs` as references. Check both directions on foot, including after switching lines at Finchley Road.
3. Build on existing locations rather than older status notes in `docs/IMPLEMENTATION_PROGRESS.md`. Campus 1F–3F already have lift destinations; confirm stair coverage and lecture space. The Wembley auditorium tiers are solid scenery; the cinema has an auditorium but needs a lobby and concessions. Outlet levels already have lift and escalator links; verify the full return walk and all four original shops. Thames walkers and photographers exist; focus on families, dogs and weather-aware routes, checking every segment against the river floor.

Review count: 2 standards findings (1 fixed, 1 maintainability follow-up); 3 gameplay findings (2 fixed, 1 open: missing station exits). No claim that a visual or accessibility survey has been completed.
