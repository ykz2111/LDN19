# LDN19 · Roadmap — milestone development plan

> This roadmap gathers every open thread in the repository into one ordered plan:
> what FreeMilk proposed and built, what the owner asked for and added, and the
> follow-ups recorded in the audit and handoff documents. It is a development
> plan, not a claim sheet: nothing is "done" here until its check has been run
> and the result written down.
>
> Recorded 2026-12-31 on `main` (`ab7a85f`, after v0.1.0). The frozen v0.1.0
> release and the rule for future releases are in [RELEASING.md](RELEASING.md).

## 0. How to read this

- **Order matters.** Milestones run M0 → M12. Later milestones assume the
  evidence of the earlier ones; they can be worked in parallel only when their
  files do not overlap.
- **Every milestone ends with a check and an exit criterion.** A milestone stays
  open until its check passes and its result is recorded in the tracker
  ([GRAPHICS_OVERHAUL_STATUS.md](GRAPHICS_OVERHAUL_STATUS.md),
  [IMPLEMENTATION_PROGRESS.md](IMPLEMENTATION_PROGRESS.md) or the milestone's
  own record).
- **Status legend:** `Done` (code + evidence), `Built` (code present, evidence
  pending), `Open` (not started), `Gated` (blocked on something outside the
  code, such as the GitHub billing lock or a physical device).
- **The rules do not change:** zero-build static browser game, locally vendored
  Three.js, no CDN, offline assets, one `src/main.js` entry, desktop and touch
  input kept in step, no claimed result without its check.

## 1. Where the project stands

| Release | Tag | State |
| --- | --- | --- |
| *London 2019 — Thames & Canary Wharf* | `v0.1.0` | **Frozen forever** (tag `1f01c59`, released 2026-12-29). Wembley Park, Baker Street & Marylebone (M35 eight levels), Regent’s Park, Thames Walk, Canary Wharf + B1, The O2, Jubilee/Metropolitan Tube, graphics Chapters 1 & 2 (`C1.1–C1.6`, `C2.1–C2.6`, `G2.7`). |
| *next* | owner-named | Everything on `main` after `1f01c59` — the whole London 2019 expansion, interior light and sound, seasonal phenology, west-London sites, Tuesday mode, the spawn set-up and the fidelity work. |

Since the v0.1.0 tag, `main` has gained (unreleased):

- **London 2019 expansion** — shared rail catalogue with twelve service patterns
  through Northwick Park, Harrow-on-the-Hill, Paddington, Regent’s Park,
  Oxford Circus, Great Portland Street, Heathrow T2/T3/T4/T5; nine walkable
  precinct maps; Harrow Hall; 309 Regent Street; 115 New Cavendish Street.
- **Interiors** — room light plan, new finishes, tour windows with day/night
  views, filtered street noise at glazing.
- **World** — seasonal phenology (canopy, turf, birds across seasons),
  WebGPU water reflections/caustics, Jubilee street approaches rebuilt from
  dated records, four new street exits, west-London journeys (Northwick Park
  and Heathrow T5 by Tube, bus and black cab), Tuesday mode.
- **Quality** — adaptive quality hysteresis (the “flickering” fix),
  Canary Wharf 128 m cell streaming and safeguards, 4K Olympic Way paving gate.
- **Session** — the load screen is now the spawn set-up (place, time of day,
  season, weather); quickstart URL flags; shared travel directory.

## 2. Where the work comes from

### Stream A · Proposed or built by FreeMilk

| Item | Commits / docs | State |
| --- | --- | --- |
| Graphics overhaul Chapters 1 & 2, terrain/water/atmosphere pass | `C1.1–C1.6`, `C2.1–C2.6`, `G2.7` in [GRAPHICS_OVERHAUL_STATUS.md](GRAPHICS_OVERHAUL_STATUS.md) | Done with evidence (Node + Metal WebGL2/WebGPU runs) |
| District access pass, TV playback, four Jubilee street exits and their approaches | `db1e92a`, `79690e9`, `635a271`, `957ef07` | Done (route verification recorded in [REVIEW_HANDOFF.md](REVIEW_HANDOFF.md)) |
| Sound, radio and NPC voice overhaul | `6fc8525`, `20fe85a` | Built; 21 PA rights flags open (M9) |
| West-London visual pass and journeys (Northwick Park, Harrow Campus, Heathrow T5) | `d358371`, `4eaf6bc` | Built; acceptance open (M2) |
| London 2019 expansion source and records | `0e38cbd`, `74203dd` | Built; acceptance open (M1) |
| Phase VII art direction (Pass A/B, per-district transfers, sign-off checklist) | [PHASE_VII_GRAPHICS.md](PHASE_VII_GRAPHICS.md) | Open (M4–M6) |

### Stream B · Added by the owner

| Item | Commits | State |
| --- | --- | --- |
| Correct London landmarks, Tube exits and walkways; complete the selected map gaps | `75ee0c2`, `9fb76bd` | Done (audited in [DISTRICT_AUDIT.md](DISTRICT_AUDIT.md)) |
| Enhance the map, generate 4K textures, texturise from real references | `62eaa89` | Built; memory profile open (M10) |
| General tuning, maintenance and upgrades | `23c830e` | Done |
| HUD redesign around a rotating street minimap; compact HUD polish | `8487014`, `17827d`, `b3be4ca` | Done |
| Bobby Moore Bridge detail and approach | `c4e41c7`, `aaaf07c` | Done |
| “The game is flickering. Fix graphics and fidelity.” | `70e48c4` | Done (adaptive-quality hysteresis + `tools/quality.test.mjs`) |
| Thames & Canary Wharf landmark enrichment; interiors; retail and campus scenes | `cf471fa`, `96ec479`, `440d451`, `46b8763` | Done |
| WebGPU water, seasonal phenology, Tuesday mode, campus/cinema routes | `a18d622`, `303b7ab`, `594e40f` | Built; checks open (M7) |
| Spawn set-up on the load screen | `d8dadc7`, `ab7a85f` | Done (unit checks added; browser check open, M8) |

### Stream C · Evidence-driven follow-ups

From [PHASE_VII_GRAPHICS.md](PHASE_VII_GRAPHICS.md),
[IMPLEMENTATION_PROGRESS.md](IMPLEMENTATION_PROGRESS.md),
[REVIEW_HANDOFF.md](REVIEW_HANDOFF.md),
[MAP_FIDELITY_PASS.md](MAP_FIDELITY_PASS.md),
[LONDON_ATLAS.md](LONDON_ATLAS.md) and the world audit: physical-phone
frame measurements, PA rights clearance, crowd intent work, world-fidelity
corrections, and the GitHub Actions billing lock.

---

## 3. Milestones

### M0 · Release discipline and a working verification signal — `Gated`
**Goal:** every release is a new version, a new tag (named by the owner, see
[RELEASING.md](RELEASING.md)) and a new GitHub Pages version, and the Node
suites actually run on a push again.

**Steps**
1. Release a new version only on an explicit instruction (“redeploy the game”):
   bump `game.json`, write the release notes, tag with the name the owner gives,
   publish the GitHub Release ([RELEASING.md](RELEASING.md)).
2. Resolve the GitHub Actions billing lock so `.github/workflows/verify.yml`
   starts its `verify` job on push and pull request again.
3. Run the whole local suite before each release: the syntax sweep plus
   `node --test tools/*.test.mjs` and the standalone checks in
   `.github/workflows/verify.yml`.
4. Record the result (pass count, failures, commit) in the release notes.

**Check:** a push to `main` produces a green `verify` run, or the run’s absence
is explained by the billing lock in the release notes.
**Exit:** CI runs again and one release has been cut through the documented
procedure.

### M1 · London 2019 expansion — close the acceptance checks (Plans A–F) — `Built`
**Goal:** every route and precinct in [LONDON_2019_EXPANSION.md](LONDON_2019_EXPANSION.md)
is walked on keyboard and touch, at day and evening, and its result recorded.

**Steps**
1. Rail (Plan A): board and complete every service both ways — Jubilee, the
   Metropolitan short working and all-stations, Harrow fast, Great Portland
   Street city branch, Bakerloo to Paddington, Piccadilly west to Heathrow,
   the one-way T4 loop, Heathrow Express and TfL Rail callings. Check reboarding
   at intermediate calls, `C`/`T`/`X`/`R`/`L` actions, fares labels.
2. Northwick Park (B) and Harrow Hall (F): walk station → ticket hall → quad →
   Forum → library → gallery → Harrow Hall reception, laundry, common room,
   kitchen, study bedroom; test both glazed stairs and the lift cycle.
3. Regent Street (D) and Cavendish (E): Oxford Circus → 309 foyer → cinema →
   The Deep End by stairs and lift; Great Portland Street → 115 foyer → library
   → The Hive; confirm BT Tower sightline from both approaches.
4. Paddington & Heathrow (C): walk all four landside terminals, the T2↔T3
   connection, the arrivals meeting points, and the baggage boundary.
5. Run `tools/expansion.test.mjs`, `tools/precincts.test.mjs` and the new
   `verify.mjs` checks; then do the hand playthrough on a phone and desktop.

**Check:** both Node suites pass; the browser journey checks pass; no dead
door, stair or lift is found; results are appended to the expansion record.
**Exit:** the “Still to check or finish” column for A–F is empty or narrowed to
explicitly accepted limits.

### M2 · West-London rebuild acceptance — `Built`
**Goal:** prove the rebuilt Northwick Park / Harrow Campus / Heathrow T5 trips
still start, run and return cleanly after the west-area visual pass (`4eaf6bc`).

**Steps**
1. From Wembley Park, take each west journey (walk, Tube, bus, black cab) and
   confirm arrival pose, district floor and return path.
2. Check the rebuilt kit’s collision: walls registered by the new `kit()` in
   `src/westTrips.js` match walkable floors; entrances, stairs and doors open.
3. Confirm the journeys do not break the forced-quality and mobile profiles.
4. Re-run the west-related Node suites before any further edit there.

**Check:** each journey reaches its site and returns; no collision gap or stuck
pose; the suites pass.
**Exit:** a written note in [IMPLEMENTATION_PROGRESS.md](IMPLEMENTATION_PROGRESS.md)
closes the west-area pass.

### M3 · Interior light, sound and tour windows acceptance — `Built`
**Goal:** the room light plan, filtered street noise and day/night tour windows
read correctly in every tour room (Scape, Felda, Novotel, Raffles).

**Steps**
1. Walk each tour room at midday and evening; check warm/neutral pools, window
   bounce, corner softness and ceiling reflections.
2. Check the window view changes with day/evening and that rain beads read.
3. Listen at the glazing: window-proximity street noise and rain rise and fall;
   away from the glazing they fade.
4. Re-run `tools/audio_runtime.test.mjs` and `tools/publicAccess.test.mjs`.

**Check:** visual pass at both times plus the two suites.
**Exit:** discrepancies fixed and recorded in [INTERIORS.md](../INTERIORS.md) § Indoor
light and sound.

### M4 · Phase VII Pass A — Canary Wharf to B1 at Wembley quality — `Open`
**Goal:** the benchmark walk (Reuters Plaza → clocks → B1 shops) reaches the
Wembley quality bar set in [PHASE_VII_GRAPHICS.md](PHASE_VII_GRAPHICS.md).

**Steps**
1. A1 · Add a real input replay of the full clocks-to-mall walk to
   `tools/verify.mjs`; keep it as the smoke test for every step below.
2. A2 · Give the estate’s buildings thickness and ground contact; join canopy
   feet, plinths and glazing to the deck; remove floating edges.
3. A3 · Reuse Wembley’s material library on the Wharf fronts, shop bays and
   wet surfaces; no bespoke roughness per object.
4. A4 · Light the route and put people on it: explain the way from the plaza to
   B1 with light, signs and walkers who actually travel the route.
5. Re-measure draw calls with `--profile`; the estate has dropped once already
   (429 → 353 forward calls in C1.2) — hold or improve that.

**Check:** Pass A walk replay passes; captures saved for the sign-off list;
draw-call sample recorded.
**Exit:** Pass A checklist in PHASE_VII is ticked with captures and numbers.

### M5 · Phase VII Pass B — push that same walk toward AAA — `Open`
**Goal:** the art direction of Pass B on the same route: cold November
transition, silver/slate skyline, warm interiors behind dark frames, strong red
transport cues.

**Steps**
1. B1 · Detail what the player touches first: clock lens/hands/base, escalator
   comb plates and returns, canopy shoes, shop windows. Record provenance,
   pivots and collision for each new mesh.
2. B2 · Make reflections and weather describe the place: occluded sky fill under
   the canopy and in the mall, one environment per corridor, calmer dock water,
   masks instead of overlay puddles, dry islands under cover, no rain in B1.
3. B3 · Give the crowd weight and intent: one train-sized arrival pulse around
   the escalator, schedules until rail events drive them, shared rigs, stride
   matching speed, riders locked to the tread.
4. B4 · Keep the image stable in motion: reactive history masks for people,
   water and glass; filtered highlights; one AgX output; same route with
   post-processing off must keep every gameplay cue.
5. Run the motion and inspection captures (`--motion`, `--inspect`) and accept
   or reject changes against them.

**Check:** B1–B4 captures reviewed; no dropped silhouette, exit or light cue.
**Exit:** Pass B sign-off checklist complete, including the physical-phone gate
(M10) or an explicit note that it is still open.

### M6 · Carry the pass into Regent’s Park, Marylebone M35, Wembley and Thames — `Open`
**Goal:** transfer the Pass A/B techniques district by district, in the order the
Phase VII guide sets: park (bare plane-tree structure, reeds, leaf litter, basin
depth), M35 (footprint, floor heights, Learning Platform roof, doorway headroom),
Wembley (arch height after tilt, diaphragm spacing, Arena Square activity,
outlet circulation), Thames (arches, stone courses, quay coping, market queue,
damp-air separation of the far bank).

**Steps**
1. Park: keep the 128 m cells and the lake reflection; check the grass sheet
   clears the deepest trough.
2. M35: nail the accessible route first, then the studio floor, benches,
   mezzanine shadows; capture every doorway from both sides.
3. Wembley: resolve the arch datum against the 133 m brief and the 41-diaphragm
   count before refining cable highlights.
4. Thames: rebuild the bridge and tower openings, then add the foreground quay
   and the market queue; test boats and wakes together from both banks.

**Check:** each district’s named views pass at 960 × 540, plus its touch run.
**Exit:** one committed visual record per district.

### M7 · Crowd life, Tuesday mode and the west-London journey — `Built`
**Goal:** the newest systems work as designed on real devices.

**Steps**
1. Tuesday mode (`src/tuesday.js`, `src/tuesdayPlan.js`): plan a day (home,
   seminar room, times, memory, note), save it, reload and confirm the story
   schedule and saved state survive a restart; never load a remote image.
2. Campus and cinema routes (`594e40f`): walk the stairs and doors added with
   the Tuesday work; confirm the 1F–3F stair connection and the Level 4 cinema
   lobby → auditorium → exit loop (`tools/publicAccess.test.mjs`).
3. West trips: check the three modes for each site, the returning leg, and the
   dialogue lines fire once at the right places.
4. Add the missing Thames walkers noted in the handoff (families, dog walkers,
   fuller weather response) once the routes above are signed off.

**Check:** `tools/tuesdayPlan.test.mjs`, `tools/publicAccess.test.mjs`,
`tools/verify.mjs` journey on keyboard and touch.
**Exit:** Tuesday mode and west trips are in the playable set with checks.

### M8 · Spawn set-up and session flow — `Done`
**Goal:** the load screen lets the player pick where and when to start (done in
`d8dadc7`); its browser behaviour is confirmed on a real screen.

**Steps (done)**
1. Shared travel directory (`src/destinations.js`) feeds both the in-game
   map-pin menu and the load screen.
2. `src/spawnConfig.js` normalises place / day-evening / season / weather and
   accepts `?spawn…&time…&season…&weather…` plus `?quickstart`.
3. `src/spawnSetup.js` + `styles/spawn.css` build the dialog; `src/main.js`
   waits for the pick; `BootScene.applySpawnChoice` applies it, keeping the
   Wembley Park station start ranked.
4. `tools/spawnConfig.test.mjs` covers the rules; `verify.mjs` and
   `mobileAudit.mjs` use `?quickstart=1`.

**Steps (open)**
5. Open the deployed `index.html` once on phone and desktop: pick each group,
   check the “Enter London” button enables after load, confirm the chosen
   place, time, season and weather are active on arrival.
6. Optional follow-ups: remember the last pick; add more offered places if a
   real destination is added later.

**Check:** unit test green; one manual pass on each form factor.
**Exit:** noted in the release notes of the next version.

### M9 · Audio rights, ambience and the listening checklist — `Open`
**Goal:** the sound system is cleared and checked with ears, not only tests.

**Steps**
1. Resolve the 21 PA announcement rights flags against
   [assets/audio/tube/SOURCES.md](../assets/audio/tube/SOURCES.md); replace
   anything that cannot be cleared.
2. Re-run the audio audit (`tools/audio_check.mjs`) and
   `tools/audio_runtime.test.mjs`.
3. Walk the listening checklist in [audio/SOUND_BRIEF.md](../audio/SOUND_BRIEF.md):
   season change after tab resume, 28 s outdoor Christmas loop, indoor repeat,
   radio tuning, NPC voice over the radio, rain swell versus wind swell.
4. Check the Tuesday/west-trip dialogue never talks over the Tube PA.

**Check:** audit clean or downgraded with a note; listening pass recorded.
**Exit:** no unverified rights flags remain.

### M10 · Performance and physical-phone evidence gate — `Gated`
**Goal:** real numbers on the intended machines: 30 FPS on a physical phone
and 60 FPS at 1080p on a desktop GPU, with the measurement protocol in
PHASE_VII (“What to measure before adding detail”: 30 s warm-up, three 60 s
walks per profile, median and p95, cold and warm visits).

**Steps**
1. Extend the recorder so p95 is not the slowest of five samples.
2. Profile the escapes from the 4K Olympic Way paving and other large textures;
   record decoded texture sizes beside download sizes.
3. Run ten repeated district visits; confirm unique geometry, texture and
   render-target counts settle after warm-up (the Canary Wharf cell safeguards
   are the model).
4. Record the physical-phone gate result in the phase record.

**Check:** numbers attached to a revision with device and settings named.
**Exit:** the phone gate is passed or a documented budget decision is recorded.

### M11 · World fidelity follow-ups and records — `Open`
**Goal:** keep the promise that nothing is passed off as better evidence than
it is.

**Steps**
1. Collect dated, reusable 2019 references and measure street widths and terrain
   transitions district by district ([MAP_FIDELITY_PASS.md](MAP_FIDELITY_PASS.md)).
2. Work the world audit’s wrong-not-missing list ([world-audit.md](world-audit.md)).
3. Keep “estimated layout” labels on every illustrative interior, and record
   new estimates in [LONDON_ATLAS.md](LONDON_ATLAS.md) and the worldbuilding
   notes.
4. Keep `docs/IMPLEMENTATION_PROGRESS.md` honest: the source and tests outrank
   older status prose.

**Check:** every change to a place cites its source or is labelled estimated.
**Exit:** an ongoing practice; reviewed at each release.

### M12 · v1.0 — `Open`
**Goal:** the first version whose every milestone M0–M11 is either done or
closed with a written decision.

**Steps**
1. Confirm M0’s CI signal and M1–M3’s acceptance notes.
2. Decide explicitly what v1.0 excludes (for example airside, post-2019
   services, films, measured surveys) and write it in the release notes.
3. Cut the release through [RELEASING.md](RELEASING.md) using the tag name the
   owner gives.
4. Open a discussion thread for v1.0 with known limits and the next horizon.

**Check:** release notes list shipped features, verification evidence, known
limits, and the tag matches `game.json`.
**Exit:** tag, release and discussion published; v0.1.0 remains untouched.
