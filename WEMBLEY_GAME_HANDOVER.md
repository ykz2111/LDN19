# Wembley Game Handover & Expansion Master Plan

**Greater London expansion · 29 December 2026** — See the [merged phase audit and test results](docs/IMPLEMENTATION_PROGRESS.md) for the current I–V plan. Regent’s Park, Thames Walk and Canary Wharf have playable checkpoints. The Jubilee now continues to North Greenwich. See the current visitor access notes for campus levels and Wembley venues; the older construction and transport notes below are historical. The [Phase VII graphics guide](docs/PHASE_VII_GRAPHICS.md) starts at Canary Wharf and includes reference captures from this game.

> **Document role:** Consolidated handover, repository reconciliation, future-step plan (including `903fefc9`, `e2f575f7`, QA stabilisation, and Baker Street / University of Westminster / Tube expansion), plus documented real-world research and fidelity baselines for the November 2019 London target.
> **Earlier roadmap · 28 December 2026** — Phases 0 through 6 are implemented on main. The numbered audits below preserve the starting state. For current controls and limitations, see [Interiors](INTERIORS.md), [Troubadour](TROUBADOUR.md) and [the Tube journey guide](WEMBLEY_STATION.md). The earlier cloud working tree was unavailable, so the baseline was the committed project.

---

## 1. Historical repository reconciliation and original audit

### 1.1 Workspace vs. Uploaded Handover Notes (`HEAD` = `1f8e0f6`)

Both prior handover notes (`# Wembley Game Handover.md` and `# Handover: Troubadour Wembley Park Theatre`) were written against a cloud/sandbox session containing uncommitted work that is **not present in `/Users/ykz21/LDN19`**.

| Aspect | Prior Handover Notes (external session) | Verified Local Repo (`/Users/ykz21/LDN19`) |
| --- | --- | --- |
| Branch & `HEAD` | `main`, up to date with `origin/main` | `main` at `1f8e0f6` (`Populate world with procedural characters, families, couples, and pets`), up to date with `origin/main` |
| Working tree | Uncommitted edits in `GRAPHICS.md`, `assets/textures/wembley/SOURCES.txt`, `docs/implementation-map.md`, `src/bicycle.js`, `src/crowdBatch.js`, `src/hud.js`, `src/photoSurfaces.js`, `src/population.js`, `src/scenes/BootScene.js`, `src/scooter.js`, `src/sounds.js`, `styles/main.css` | **Clean** (`nothing to commit`); none of those uncommitted diffs exist locally |
| Untracked / added files | `assets/textures/wembley/2k/` (4× 2048×2048 JPGs), `docs/implementation-map.md`, `src/crowdBatch.js` | **Absent** locally; `assets/textures/wembley/` holds the 1K/2K `SOURCES.txt` baseline (`paving` 2K, all others 1K) |
| Baker St / Westminster / Tube | Not detailed in handover | **Already committed in `1f8e0f6`**: `src/bakerStreet.js` (633 lines), `src/westminsterRoom.js` (303 lines), expanded `src/tube.js` (805 lines) |
| Troubadour (`e2f575f7`) | Not implemented (`TROUBADOUR.md` not created) | **Not implemented**; `industrial-theatre` exterior mass exists in `src/buildings.js:52-77`, `TROUBADOUR.md` does not exist |
| Preview URL | Published at `https://london-ssp6--preview.freemilk.app` | Not re-published from local clone |

**Checkpoint · 28 December 2026** — Work continued on the committed main branch. The historical external working tree was unavailable. Phases 1–3 and the initial Phase 4 exterior are present here. The M35 threshold check now covers the recessed entrance and the glazed speedgates.

### 1.2 Automated Static Verification on `HEAD` (`1f8e0f6`)

Running `runStaticChecks()` from `tools/verify.mjs` directly against `/Users/ykz21/LDN19` produced **9/9 PASS** for those specific assertions (note: headless Chromium WebGL runtime capture timed out under SwiftShader past 45 s and was cancelled cleanly; runtime frame rate and live screenshots remain unverified locally):

- `tube-carriage-door-overlap` (pass), `tube-kit-group-attached` (pass)
- `postfx-sky-depth-cutoff` (pass), `postfx-tcolor-jitter-alignment` (pass), `postfx-render-target-msaa` (pass)
- `station-buried-bollards` (pass)
- `interior-origin-collision` (pass — only checks `studentRooms.js` vs `OUTLET_UNITS`; misses `westminster` vs `scapeStudio`)
- `sun-elevation-nov2019` (pass — `17.1°` elevation, `140.4°` azimuth)
- `boxpark-interior-envelope` (pass — `58 m` vs `58.4 m`)

### 1.3 Confirmed Issues Directly Observed in `HEAD` (`1f8e0f6`)

1. **Population Z-sign & culling mismatch (`src/population.js`)** *(Roadmap `903fefc9`)*:
   - `src/population.js` spawns and updates pedestrians and pets at `z = +s` (`lines 92, 114, 144, 163, 180, 326, 339, 378`) instead of the codebase's `z = -s` convention (`src/coords.js`).
   - Distance culling computes `dz = a.s - cameraPos.z` (`line 296`) and `dz = p.s - cameraPos.z` (`line 349`), which adds instead of subtracting because `cameraPos.z = -playerS`.
   - **Zero population** exists in Baker Street / Marylebone Road / University of Westminster (`s = 2480..2690`) or inside receptions/courtyards.
2. **Olympic Steps central inclinator blockage (`src/scenes/BootScene.js`, `src/navigation.js`)**:
   - `BootScene.js:326` enforces `Math.abs(x) >= 1.55` across `OLYMPIC_STEPS` (`s = 574..624`), blocking the central lift/inclinator spine.
   - `src/navigation.js:9-10` still plots the Olympic Way / Steps centerline through `[0, 574] -> [0, 624]`, stalling guided players at `s ≈ 574.5`. Route guidance should direct players to the side stairs (`|x| >= 2.0`, e.g. `x = ±6`) while keeping the central inclinator intact.
3. **Duplicate `enterBuilding` call (`src/scenes/BootScene.js:253-254`)**:
   - `interact()` invokes `this.enterBuilding(door.id)` twice back-to-back (`if(door){soundPosition(...);this.enterBuilding(door.id);} if(door)this.enterBuilding(door.id);`).
4. **Staging origin collision (`src/interiors.js:50` vs `src/scapeStudio.js:11`)**:
   - `SPECS.westminster` uses `origin: [4400, 0]`, colliding with `scapeStudio.origin: 4400`. Reassign `westminster` to a free staging origin (e.g. `[7000, 0]`).
5. **Troubadour Theatre Fulton Road collision (`src/streets.js:125` vs `src/buildings.js:53-77`)**:
   - `src/streets.js:125` calls `frontage([162, 216], [48, 217], 23, 0xa26b58)`, which extrudes a 23 m generic brick block along `s ≈ 203.9..216.6` across `x = 48..162` and marks `facades` non-walkable. This physically intersects the Troubadour theatre (`x = 127.2..173.2, s = 174..218`) right across its Fulton Road portal (`x = 150.2, s = 218`).
   - Additionally, `Fulton Road` (`src/streets.js:10`) uses `width = 8`, giving `streetAt()` radius `r = 9.4 m` from centerline `s ≈ 229.1`, leaving `s = 218` (`11.1 m` north) outside walkable `streetAt()`.
6. **Small-screen HUD/map layout (`styles/main.css`)**:
   - `.local-map-list` (`styles/main.css:154`) locks `grid-template-columns: 1fr 1fr` on portrait widths, cramping 320 px viewports; `.local-map-legend` (`right:12px;bottom:12px;gap:10px`) has no wrap/responsive rules; opening tip, joystick/action controls, weather/map/teleport toggles, and completion `.result` overlap at 320 px.
7. **Input-mode-specific hints & keyboard activation (`src/hud.js`, `src/navigation.js`, `src/tube.js`)**:
   - `src/hud.js:27` listens to `pointerdown` only; keyboard `Enter`/`Space` produces a `click` (`event.detail === 0`) ignored by generic HUD buttons. Adding generic click support must avoid double-triggering `src/tourMenu.js:22`, `src/teleport.js:55`, and `BootScene.js:97` (`sleepButton`, `weatherButton`).
   - `src/tube.js:579-596` and `src/navigation.js:244,252` hardcode keyboard keys (`T`, `C`, `X`, `1–9, 0`, `M`, `ESC`) even on touch devices.
8. **Tube station camera, stopping pattern & Baker Street fidelity (`src/tube.js`)**:
   - See dedicated Section 5 below (critical bugs: `destinationIndex` stops Jubilee at Neasden `1`; `NAMES` omits Swiss Cottage & St John's Wood; Metropolitan stops at Jubilee-only local stations; single `28.9 m` walk-through longitudinal car shared by S8 & 1996 Stock; Baker Street reduced to 1 flat island; `yaw = ±1.38` faces train wall ~2.5 m away).
9. **Baker Street / Marylebone Road & University of Westminster spatial/architectural fidelity (`src/bakerStreet.js`, `src/westminsterRoom.js`, `src/navigation.js`)**:
   - See dedicated Sections 3 and 4 below (critical bugs: Baker Street `x = 78` runs *through* University of Westminster `x = -46..96`; NE/SE compass labels inverted against `+x = west`; Chiltern Court & Baker Street Station split and miscast in brick vs Portland stone; 35 Marylebone Road misplaced opposite Baker Street Station instead of Madame Tussauds; `westminsterRoom.js` places 4th/5th-floor studio at street ground level while omitting ground foyer and subterranean Ambika P3).
10. **Previously flagged visual/performance items (retained from handover for live verification)**:
    - Inspect spawn `yaw = 180` dark view, `src/way.js` hemisphere (`0.20`) / ambient (`0.015`) fill, and `ketley-paving` appearance (`src/way.js:186-200` clones `map`, `normalMap`, `roughnessMap` with `repeat(1, 1)` while `aoMap` still points to `S['ketley-paving'].aoMap` at `repeat(1/2.4)`).
    - Profile active-play draw calls, triangles, and frame pacing against mobile starting budgets (150 draw calls / 300k triangles).

---

## 2. Integrated Future-Steps Plan (Prioritised & Scoped)

The original work items are preserved in dependency order. The implementation and QA notes describe the current game.

### Phase 0 — Pre-Work Reconciliation & Safety Baseline

**Resolved** — Continued on main, separated the interior origins and removed the duplicate doorway action.

**Original brief**

1. Clarify whether the external uncommitted edits (`assets/textures/wembley/2k/`, `src/crowdBatch.js`, `docs/implementation-map.md`, `src/bicycle.js`, `src/scooter.js`, etc.) should be retrieved from the prior environment or rebuilt cleanly on `main` (`1f8e0f6`).
2. Fix `SPECS.westminster` origin `[4400, 0]` → `[7000, 0]` (`src/interiors.js`) and remove duplicate `this.enterBuilding(door.id)` in `src/scenes/BootScene.js:253-254`.

### Phase 1 — Active Roadmap Item `e2f575f7`: Visit Troubadour Wembley Park Theatre
**Implemented** — Visit the foyer on Fulton Road or through the teleport directory. See [the theatre reference record](TROUBADOUR.md).

**Original brief**

1. **Clear Fulton Road collision (`src/streets.js`, `src/way.js`)**: Split or trim `frontage([162, 216], [48, 217], ...)` in `src/streets.js:125` so it terminates west/east clear of Troubadour (`x = 127.2..173.2`), preserving the existing `industrial-theatre` procedural mass in `src/buildings.js:52-77`.
2. **Approach walkability & entrance detail (`src/way.js`, `src/scenes/BootScene.js`)**: Add exterior entrance doors, canopy/box-office signage, poster frames, and exterior collision walls on `s ≈ 218`; add a narrow approach zone in `BootScene.allowed()` spanning Fulton Road (`s ≈ 229`) up to the theatre portal (`x = 140..160, s = 216..230`) so `streetAt()` radius (`9.4 m`) does not block entry.
3. **Walkable representative foyer (`src/interiors.js`, `src/marketRooms.js` or dedicated `src/troubadourRoom.js`)**:
   - Add `DOORS` entry (`id: 'troubadour'`, `x: SURVEY.troubadour.x`, `s: 218.8`, `label: 'Troubadour Wembley Park Theatre'`, `address: '3 Fulton Road'`, `theatre: true` — **not** a residence).
   - Build procedural foyer using `InteriorKit`: foyer box office, bar/restaurant counter cue, stair/terrace directional signage (1,000–2,000 flexible capacity; former Fountain Studios context), three framed **original illustrative posters** (never archival pixel copies) for *Dinosaur World Live* (18 Jul–1 Sep 2019), *Soul of Shaolin* (26 Sep–6 Oct 2019), and *War Horse* (18 Oct–23 Nov 2019), leading to **visible but physically blocked auditorium doors**.
   - Set `representative: true` and `note: 'Foyer dimensions and layout estimated; illustrative posters'` so the HUD displays the estimate notice.
4. **Map & Teleport (`src/navigation.js`, `src/scenes/BootScene.js`, `styles/main.css`)**: Include theatre destination in `LocalMap` (styled distinctly as venue/theatre, not residence) and `TeleportMenu` under `STATION, MARKETS & SHOPS` (or `VENUES & MARKETS`).
5. **Documentation (`TROUBADOUR.md`)**: Record sources (Quintain press release, Love London Love Culture 31 Jul 2019, Theatre Weekly 2018 exterior-only caveat) and separate confirmed facts from estimated foyer geometry and illustrative posters.

### Phase 2 — Core QA Stabilisation & Roadmap `903fefc9` Completion

**QA record · 28 December 2026** — Phase 2 was implemented on top of `e047dde`, which includes the Troubadour foyer. The numbered items below preserve the original scope.

- Both side stairs at x = ±5.5 m reached the podium. The local map now offers the podium as a destination. Its route crosses the centre only on the landings. The crowd checks include all six Wembley areas and re-entry for a child and a dog.
- Run `node tools/verify.mjs --strict --metal` on macOS, or omit `--metal` for SwiftShader. The 1280 × 720 Chromium run passed 23 checks and captured 18 views including direct and post-processed station and platform views. No shader, page or network errors were recorded.
- Chromium touch emulation at 320 × 568 covered spawn, map, teleport, Tube, Troubadour, BOXPARK and completion. Keyboard and mouse checks covered single activation, held Run, focus restoration, line changes and teleport selection. Six camera sweeps covered pans, travel, close detail, downward views and turns toward bright surfaces.
- During a 120-frame Olympic Way walk at 800 × 450 on Apple M1 with ANGLE Metal, median frame interval was 16.7 ms and p95 was 17.6 ms. Median frame totals were 1,358 draw calls and 2,951,624 triangles across passes. These are browser frame intervals with adaptive rendering. Physical phone performance and screen-reader behaviour remain unverified.


1. **Population Z-sign & culling fix (`src/population.js`)**: Convert all `char.group.position` and `pet.group.position` assignments to `-s`, fix distance culling sign (`cameraPos.z` vs `-a.s`), verify pedestrians/families/pets appear along Olympic Way, station, BOXPARK, residences, Arena Square, and LDO, and assess reception crowds if specified.
2. **Olympic Steps routing (`src/navigation.js`, `src/scenes/BootScene.js`)**: Keep central inclinator collision (`|x| < 1.55`), and split/offset `MAP_PATHS` Olympic Steps segments in `src/navigation.js` to route via side stairs (`x = ±6`) so navigation completes smoothly to the podium.
3. **Responsive HUD & accessibility (`styles/main.css`, `src/hud.js`, `src/navigation.js`, `src/tube.js`)**:
   - Single-column `.local-map-list` below ~420 px, wrapping `.local-map-legend`, minimum-width-safe grid/clamp sizing, and non-overlapping 320 px layout for tip, joystick, prompts, toggles, and completion `.result`.
   - Input-mode-conditional prompt text in `src/tube.js` and `src/navigation.js`.
   - Keyboard activation in `src/hud.js` (`click` when `event.detail === 0` or `Enter`/`Space` handling) reconciled against `tourMenu.js`, `teleport.js`, and `BootScene` so controls fire once.
4. **Live WebGL renderer audit**: Inspect `station` platform view, spawn rear view, `ketley-paving` `aoMap` repeat alignment (`src/way.js`), lighting fill, and active-play draw call/triangle/frame-time telemetry.

### Phase 3 — Expanding & Fidelising Baker Street / Marylebone Road (`src/bakerStreet.js`)

**Implemented · staged Zone 1** — The map changes district automatically. Use the Marylebone teleport group, or take the Tube to Baker Street. Nine local stops include three Underground approaches. The side entrance and the Chiltern Street subway share the station simulation and return through Marylebone Road. The map uses schematic spacing and reports in-game walking distances.

- `src/bakerPlan.js` owns the bounds, station access points, stops and walk network. `src/bakerStreet.js` and `src/marylebone.js` build the street. Treat the older audit and proposed coordinates in §3.2–3.3 as historical.
- The park approach, museum terrace and eastern blocks are compressed. The gate represents the park edge. The visitor attractions are exteriors. The bronze figure is a new procedural interpretation. The shelter boards list nearby services from the brief, without assigning 2019 departures to individual stops. The subway is always available in gameplay.
- References include [Chiltern Court above the station](https://historicengland.org.uk/images-books/photos/item/AA063067), [the south subway](https://davidlewblog.wordpress.com/2023/07/17/least-used-tube-entrances-baker-street-marylebone-road/), [the Georgian museum](https://www.sherlock-holmes.co.uk/about-the-museum/), [Madame Tussauds](https://support.madametussauds.co.uk/hc/en-us/articles/212631145-Where-is-Madame-Tussauds-London-located) and [the two-way bus change record](https://gla.moderngov.co.uk/documents/s109327/MQT%20Jan%202024%20-%20Minutes%20-%20Appendix%203%20-%20Combined%20Appendices.pdf#page=31). Later references inform placement, without establishing exact 2019 signage.
- The verification harness samples all mapped stop pairs at 25 cm intervals, enters and exits each station approach, checks district reset and includes tourists in crowd checks.

**Original brief**

1. **Fix coordinate intersections & compass alignment**: Separate Baker Street (`A41`) cleanly from University of Westminster's footprint; fix East/West (`-x` / `+x`) block labels and positions; align Chiltern Court directly over Baker Street Station between Baker Street and Allsop Place.
2. **Reconstruct real West-to-East A501 Marylebone Road corridor**:
   - West of Baker St: Baker Street junction (in **February 2019 two-way configuration**), NW/SW Edwardian & Georgian blocks.
   - North side (East of Baker St): **Chiltern Court & Baker Street Station** (Portland stone, Charles Walter Clark, with Marylebone Rd, Baker St, and Chiltern St entrances + **1999 Sherlock Holmes statue**) → **Allsop Place** → **Madame Tussauds & Planetarium copper dome**; plus north up Baker St toward **221B Baker Street (Sherlock Holmes Museum)** and **Regent's Park gate**.
   - South side (East of Baker St): Baker St–Chiltern St block → **Chiltern Street** → **35 Marylebone Road (University of Westminster)** bounded by **Luxborough Street** / **Nottingham Place**.
3. **Wire `LocalMap`, `WorldPopulation`, and Westminster street furniture**: Add Zone 1 Baker Street inset/tab in `src/navigation.js` + `BootScene.syncNavigation()`, populate Marylebone commuters/students/tourists in `src/population.js`, add TfL bus shelters (Routes 13, 18, 27, 74, 113, 139, 189, 205, 274, 453), A501 red-route double red lines, pedestrian crossings, and Legible London monoliths.

### Phase 4 — Expanding & Fidelising University of Westminster (`35 Marylebone Road`)

**Implemented · 28 December 2026** — The M35 approach now has a ramp with a shared floor profile, handrails and a raised threshold. The courtyard podium supports a T-shaped upper block with deep floor bands and paired exterior escape stairs. The stairs are visual. The existing ground foyer and studio remain linked by lift. The two rear tower models use 21 and 22 levels respectively, with a 67 m mass for Luxborough Tower. Footprints, heights of individual floors and ramp dimensions are estimates.

The [Survey of London, chapter 32, pp. 21–22](https://www.ucl.ac.uk/bartlett/sites/bartlett/files/chapter32_university_of_westminster.pdf#page=21) distinguishes LCC planning from the GLC Architect’s Department, Education Section, which designed the buildings erected in 1966–70. Ron Ringshall was job architect. The campus opened in 1970.

From M35, walk through either rear opening into the sheltered podium garden. Approach the central lifts for the studios or the stair door on the left for Ambika P3. Use E or the onscreen arrow to travel and F or the exit button to leave from any level. The upper studio has six bays across 108 m, a tiered crit area, a stair to the computer gallery and a glazed CAT Lab on the right. The gallery and lower floor share a footprint. The stair profile controls camera height and the guards prevent dropping off the edge. The lab equipment is static scenery.

The 26 × 50 m P3 hall has guarded testing pits and an original walk-through installation. The courtyard, floor plans, machines and exhibition are interpretations based on §4.1. The routes and placements are estimates, including the stair portal and gallery. No measured period floor plans were available. The verification harness walks all three spaces and checks the street return.

**Original brief**

1. **Exterior architectural accuracy (`src/bakerStreet.js`)**: Credit the GLC Architect’s Department (1966–70) accurately; align podium ramp, courtyard/T-shaped massing, board-marked concrete overhangs, external escape staircases, and rear **Marylebone Hall (21 storeys)** + **Luxborough Tower (67 m, 21–23 storeys)**.
2. **Authentic multi-zone walkable campus interior (`src/westminsterRoom.js`, `src/interiors.js`)**:
   - Replace the anachronistic street-level entry directly into the 5th-floor studio with a walkable **Ground-Floor M35 Foyer & Podium** (accessible ramp/doors, reception desk, courtyard glass view, lift/stair core directory).
   - Add lift/stair portal options to:
     - **4th/5th Floor Architecture Studios & Fabrication Lab** (Jestico + Whiles 2015 open-plan 6-bay refurbishment, yellow floor, gallery mezzanine, critique space, and **CAT Lab / Fabrication Lab** cues).
     - **Subterranean Ambika P3 Exhibition Hall** (~1,300 m² triple-height 1960s concrete testing hall beneath campus).

### Phase 5 — Expanding & Fidelising the Tube (`src/tube.js`, `src/stationHall.js`, `WEMBLEY_STATION.md`)

**Implemented · 28 December 2026** — See [the journey guide](WEMBLEY_STATION.md) for controls, staging limits and references. The source of truth for stops, timings, car spacing and platforms is `src/railPlan.js`. `src/rollingStock.js` builds the two consists. `src/railway.js` owns the corridor, station layers, Fowler vaults and exit. `src/tube.js` handles boarding, walking, transfers and the return to street level. The starting view is 0.45 radians along the platform.

The game pauses at each call for a decision. A visitor can stay on board, change lines at Finchley Road or alight to explore a platform. A missed transfer can be recovered by returning on the opposite service or using the teleport directory. The goal is to reach the correct street exit, with no timetable penalty.

Run `node tools/verify.mjs --strict --metal` for the desktop checks on macOS and add `--touch --width 320 --height 568` to emulate phone controls. For direct, subpixel and single-sided clay views use `--inspect --views studio,p3,s8,baker-jub,vaults`. The harness exercises both services in both directions, transfers, platform clearances, carriage travel limits, the vault roofs, keyboard and button activation, and the street exits. The controls and staged scenes supersede the original audit in §5.2.

**QA record** — All 45 checks passed in each Chromium/Metal run. Desktop at 1280 × 720 produced 44 views, structural inspection at 800 × 450 produced 30, and touch emulation at 320 × 568 and 568 × 320 produced six and seven respectively. No shader failures, page exceptions, console errors or failed requests were recorded. Physical mobile devices, assistive technology and comparisons with recorded train audio remain unverified.

**Original brief**

1. **Fix line logic & stopping patterns (`src/tube.js`)**:
   - Fix `destinationIndex` so **Jubilee southbound** travels all the way to **Baker Street** (not Neasden `1`).
   - Add **Swiss Cottage** and **St John's Wood** to the Jubilee line station array (`10` stations total: Wembley Park → Neasden → Dollis Hill → Willesden Green → Kilburn → West Hampstead → Finchley Road → Swiss Cottage → St John's Wood → Baker Street).
   - Differentiate **Metropolitan line (semi-fast: Wembley Park ↔ Finchley Road ↔ Baker Street, ~14 min)** from **Jubilee line (all-stops, ~18–19 min)**, with **cross-platform interchange at Finchley Road**.
2. **Differentiate rolling stock**:
   - **Metropolitan S8 Stock**: 8-car walk-through wide sub-surface gauge (`2.92 m`), **mixed 2+2 transverse bays + longitudinal seating**, air-conditioned light palette.
   - **Jubilee 1996 Stock**: 7-car **non-walkthrough** deep-level curved tube profile (`2.63 m` wide), sealed inter-car end doors, longitudinal bench + perch seating, distinct 1996 Stock interior/traction audio cues.
3. **Fidelise Wembley Park corridor & Baker Street 10-platform hub**:
   - Add **4-track alignment** (inner Jubilee, outer Metropolitan), **Neasden Depot** visual cues, and **Chiltern Main Line** parallel alignment glimpses.
   - Model Baker Street's three distinct platform eras: **Platforms 1–4** (Metropolitan sub-surface canopy bays/through), **Platforms 5–6** (**1863 Sir John Fowler Grade II* vaulted brick arches & skylight lunettes**, Circle/H&C), and **Platforms 7–10** (**deep-level Bakerloo 1906 & Jubilee 1979 cross-platform islands** with rounded cast-iron tunnels, Sherlock Holmes tile motifs, and escalator bank to the street hall).
   - Fix initial platform camera yaw (`±1.38`) so players look along the platform rather than straight into a train wall at 2.5 m.

### Phase 6 — Graphics, announcements and the interchange run

The [graphics pass](GRAPHICS.md) restores visible paving, adds five scanned finishes and lights the platforms. Both trains have distinct upholstery, passenger displays and [recorded announcements](assets/audio/tube/SOURCES.md). The Metropolitan clips come from S8 field recordings. Redistribution permission remains unverified for the Jubilee archive and some S8 excerpts.

The optional [timed journey](WEMBLEY_STATION.md#timed-interchange-run) rewards a quick change at Finchley Road. Start at either end with J or the on-screen button. The player chooses a service, follows the transfer prompts and steps off at the opposite end to record a best time. A missed change ends the attempt and leaves free travel available.

**QA record** — All 51 checks passed in each of five Chromium/Metal runs on the isolated Phase 6 files. Desktop, structural inspection and two emulated touch orientations produced 88 captures. A separate diagnostic run with seed 62819 added 24 captures, including four Baker Street angles and unlit material views. No shader failures, page exceptions, console errors or failed requests occurred in those runs. The audio checks cover clip selection, decoding, scheduling and interruption. Physical phones and speaker output were not tested.

---

## 3. Research & Documentation: Baker Street & Marylebone Road Area

### 3.1 Confirmed Real-World Facts & Sources (November 2019 Baseline)

| Topic | Confirmed Facts & Figures | Primary / Public Sources |
| --- | --- | --- |
| **Baker Street Station & Junction** | Located at Marylebone Road (A501) / Baker Street (A41), `51.522613° N, -0.157116° E`. Opened **10 January 1863** (Metropolitan Railway, world's first underground railway). **10 platforms** across 5 lines (Bakerloo, Circle, Hammersmith & City, Jubilee, Metropolitan). | Wikipedia: Baker Street tube station; TfL; Randomness.org.uk |
| **Chiltern Court** | Built directly **above** Baker Street station along Marylebone Road (Baker St corner east toward Allsop Place). Designed by Metropolitan Railway architect **Charles Walter Clark** (planned 1912–13, completed 1927–29); **9-storey** Neoclassical mansion block faced entirely in **Portland stone** (*Pevsner*: "the grandest of the mansion flats"). | Wikipedia: Chiltern Court; Pevsner Buildings of England; Paul's Way / Business Insider |
| **Sherlock Holmes Statue & 221B** | Bronze statue of Sherlock Holmes by **John Doubleday**, unveiled **1999**, standing directly outside Baker Street Station's **Marylebone Road entrance**. **Sherlock Holmes Museum (221B Baker Street)** lies ~100–200 m north up Baker Street (between nos. 237–241), near Park Road / Regent's Park (Clarence Gate & York Gate). | Wikipedia: Baker Street; Sherlock Holmes Museum; Atlas Obscura |
| **Baker Street Two-Way Project (Feb 2019)** | Implemented by TfL & Westminster City Council in **February 2019** (prior to the game's early-November 2019 target). Converted Baker Street and Gloucester Place from 1960s one-way gyratories to **two-way traffic**, simplified Marylebone Road pedestrian crossings, and relocated northbound bus services directly onto Baker Street (affecting routes **13, 18, 27, 74, 113, 139, 189, 205, 274, 453**). | TfL; Westminster City Council; Portman Estate; Baker Street Quarter; Marylebone Journal |
| **Eastward Street Order along Marylebone Rd** | Moving **west → east**: **Baker Street** (`-0.1571°`) → **Chiltern Court / Baker Street Station** (north side) → **Allsop Place** (`-0.1555°`, ~110 m east of Baker St, north toward Regent's Park) → **Madame Tussauds & Planetarium dome** (`51.5230° N, -0.1544° E`, ~190 m east of Baker St, north side) **opposite 35 Marylebone Road** (`51.5227° N, -0.1535° E`, south side) → **Luxborough Street** (`-0.1509°`) → **Nottingham Place**. **Chiltern Street** runs N–S on the south side east of Baker St. | Mapcarta; Wikidata; OpenStreetMap / Westminster City Council; Survey of London |

### 3.2 Audit of Current `src/bakerStreet.js` Against Real Coordinates

Using `src/coords.js` (`x = (-0.27962 - lon) * 69202` → **`+x` = West, `-x` = East**; `+s` = South, `z = -s`):

1. **Physical Road-vs-Building Intersection**:
   - `BAKER.bakerX = 78` draws the Baker Street asphalt carriageway (`x = 71.8..84.2`) and pavement (`x = 84..96`) south from `s = 2583` to `s = 2690` (`bakerStreet.js:166, 179`), cutting straight through University of Westminster (`x = -46..96, s = 2596..2658`).
2. **Inverted East/West Compass Labels**:
   - Block `D` (`x = 86..138`) is **west** of `bakerX = 78` (`NW` corner), yet commented as `"NE Baker Street corner mansion block, east of Baker Street north arm"` (`line 362`).
   - Block `E` (`x = 108..138`) is **west** of `bakerX = 78` (`SW` corner), yet commented as `"SE Baker Street"` (`line 387`).
3. **Compressed / Swapped Landmarks**:
   - Chiltern Court (`x = -62..-10`, `brick-buff`) is placed as a separate block *east* of Baker Street station (`x = -8..52`), rather than rising **directly above** the Portland-stone station podium on the Baker Street–Allsop Place block.
   - University of Westminster (`35 Marylebone Road`) sits directly opposite Baker Street Station instead of ~190–250 m east opposite **Madame Tussauds** (`Allsop Place` gap missing on the north side).
   - **Sherlock Holmes statue**, **Allsop Place**, **Chiltern Street**, **Luxborough Street**, **221B Baker Street**, and **Regent's Park gate** are absent.
4. **Disconnected Systems**:
   - `LocalMap` (`src/navigation.js`) has zero Baker Street map data/paths; `BootScene.js:599` suppresses the navigation section when `bakerStreetAt(x, s)` is true.
   - `WorldPopulation` (`src/population.js`) spawns zero pedestrians in Baker Street / Marylebone.

### 3.3 Baker Street Expansion & Fidelisation Blueprint

- **Coordinate Rectification (Staged Zone 1 Datum, `y = 0`)**:
  - Shift `BAKER` bounds (e.g. `x = -190..150`, `s = 2430..2740`, widening `terrain.js` `bakerGround` accordingly) so real relative spacing holds at 1:1 metre scale:
    - **Baker Street (A41)** at `x = +95` (two-way carriageway with February 2019 central island/crossing geometry, northbound & southbound lanes, southbound & northbound bus stops).
    - **Chiltern Court & Baker Street Station** spanning `x = +87..-15` (`~102 m` wide along north side `s = 2540`, `Chiltern Court` rising in **Portland stone** above the classical station entrance/shopfront podium; station entrances on Marylebone Rd, Baker St corner, and Chiltern/Allsop side).
    - **Allsop Place** north-running side street around `x = -20` (north side of Marylebone Rd).
    - **Madame Tussauds & Planetarium** (`x = -40..-135`, north side `s = 2540`, featuring the distinctive **patinated copper dome** and classical stone/terracotta facade).
    - **35 Marylebone Road (University of Westminster)** (`x = -45..-155`, south side `s = 2596`, directly opposite Madame Tussauds, cleanly bounded by **Chiltern Street / Paddington Street** side block on the west and **Luxborough Street** / **Nottingham Place** on the east — completely clear of Baker Street `x = 95`).
    - **221B Baker Street & Park Road / Regent's Park edge**: Extend Baker Street north to `s ≈ 2430` with Victorian terraced shopfronts, a Sherlock Holmes Museum facade (`221B` plaque), and tree-lined Regent's Park railing vista at the north end.
- **High-Value Street Props & Wayfinding**:
  - Bronze **Sherlock Holmes statue** (procedural pedestal + cloaked figure silhouette) at the Marylebone Road station forecourt.
  - TfL **Legible London** dark-navy/yellow-cap pedestrian totems showing local walking times (Regent's Park, Marylebone Rd, Baker St, Chiltern St).
  - Accurate **TfL Bus Shelters** (`Stop D / E` style flags with 2019 route roundels: `13, 18, 27, 74, 113, 139, 189, 205, 274, 453`), **A501 double red lines** (`0xd83b2d` already present in `bakerStreet.js:139` — keep & label as Red Route), pedestrian signal heads, and Westminster black cast-iron bollards.
- **HUD / Map / Crowd Integration**:
  - Add a second `LocalMap` view mode (`Wembley Park · HA9` ↔ `Baker Street & Marylebone · NW1`) that switches automatically when `bakerStreetAt(x, s)` is true (or via a map tab), plus full Baker Street / Westminster route plotting in `BootScene.syncNavigation()`.
  - Add `bakerStreet` and `westminsterCampus` zones to `WorldPopulation` (office commuters, students with backpacks/coffees, tourists around Baker St/Tussauds, dog walkers toward Regent's Park).

---

## 4. Research & Documentation: University of Westminster (`35 Marylebone Road`)

### 4.1 Confirmed Real-World Facts & Sources

| Topic | Confirmed Facts & Figures | Primary / Public Sources |
| --- | --- | --- |
| **Address & Faculties** | **35 Marylebone Road, London NW1 5LS**. Houses School of Architecture + Cities (Faculty of Architecture and the Built Environment) and Westminster Business School. | University of Westminster; Marylebone-London.uk |
| **Architect & Dates** | Planned under the LCC. Designed by the GLC Architect’s Department, Education Section, and built in **1966–70**. | [Survey of London, chapter 32](https://www.ucl.ac.uk/bartlett/sites/bartlett/files/chapter32_university_of_westminster.pdf#page=21) |
| **Exterior Architecture** | "Triumphalist" concrete megastructure along Marylebone Rd: raised continuous concrete podium, insistent horizontal floor bands with deep overhanging top-floor studio roof profile, vertical circulation towers, **expressed external concrete escape staircases** at the ends, later **aluminium structural glazed curtain-walling** and automatic accessible entrance doors off a ramped Marylebone Rd approach. Rear courtyard arrangement shielded from Marylebone Rd traffic (T-shaped block + Luxborough/Chiltern links). | *Survey of London*; AccessAble (35 Marylebone Rd); Hazlemere Commercial |
| **Adjacent Towers** | **Marylebone Hall** (attached **21-storey** student accommodation tower; standard/premier en-suite rooms ~10–10.6 m²). **Luxborough Tower** (adjacent **67 m, 21–23 storey** LCC Brutalist residential tower on Luxborough St with full-width balconies, 115 flats). | University of Westminster Accommodation; Manchester History / Tower Block records |
| **4th & 5th Floor Architecture Studios (Jestico + Whiles)** | Refurbished in **2015** by **Jestico + Whiles**: **2,500 m²** stripped back to a continuous **110-metre-long**, 6-bay open-plan double-height daylit gallery space on the **4th and 5th floors**, retaining the signature **yellow studio floor**, mobile storage/pin-up modules, critique spaces, and interface with the **CAT Lab / Fabrication Lab** (3D printing, laser cutting, CNC routing, robotic fabrication, wood/metal workshops). | Jestico + Whiles; Dezeen; Domus; University of Westminster |
| **Ambika P3 (Subterranean Hall)** | **~14,000 sq ft (~1,300 m²)** **triple-height** post-industrial subterranean concrete exhibition/project space beneath 35 Marylebone Road, converted from the 1960s School of Engineering heavy structural testing hall (where Channel Tunnel and Spaghetti Junction concrete components were tested). | University of Westminster; Architecture Foundation; LCMF; Capital PCC |

### 4.2 Original audit of `src/bakerStreet.js` & `src/westminsterRoom.js`

1. **In-Game Attribution & Level Placement**:
   - `src/westminsterRoom.js` drops the player straight from the Marylebone Road ground entrance (`s = 2595.1`) into the double-height **yellow-floored 4th/5th-floor architecture studio** (`24 × 18 m`, `h = 8.4 m`) at `y = 0`, omitting the ground-floor main reception/podium, internal courtyard, Fabrication Lab, and subterranean **Ambika P3**.
   - The rear computer gallery mezzanine (`y = 3.6 m`, `galleryFront = 11.5`) is non-walkable (`westminsterRoom.js:7`).
   - `SPECS.westminster` (`src/interiors.js:50`) uses `origin: [4400, 0]`, colliding with `scapeStudio.origin: 4400` (`src/scapeStudio.js:11`).
2. **Exterior Massing (`src/bakerStreet.js:205-305`)**:
   - `modernist-civic-campus` (`142 × 62 m`, 7 floors + `concrete` frame, overhangs, external escape stairs, courtyard roof, and two rear 20/22-storey towers) captures the visual language well, but `bakerStreet.js` overlaps `bakerX = 78` with its west wing and sets the rear towers at ungrounded positions relative to Luxborough Street.

### 4.3 University of Westminster Expansion & Fidelisation Blueprint

1. **Exterior Accuracy**:
   - Align the campus footprint strictly between Luxborough Street and the Chiltern/Paddington Street block opposite Madame Tussauds, preserving the deep horizontal concrete slabs, end escape staircases, ramped Marylebone Road entry (`AccessAble` accessible level ramp + glazed lobby), and distinct rear towers (**Marylebone Hall** 21-storey student hall + **Luxborough Tower** 67 m full-width balcony residential block).
   - Allow walking into the sheltered **campus central courtyard / podium garden** (already partially carved out in `bakerBlocked()` `line 51`, currently lacking courtyard benches, concrete planters, and directional signage to Chiltern/Luxborough wings).
2. **Layered Walkable Campus Interior (`src/westminsterRoom.js` + lift/stair selector)**:
   - **Ground Floor — Marylebone Foyer & Podium (`M35`)**: Street entry enters a realistic ground-floor concrete/glazed atrium with low-profile reception desk, turnstiles/access gates, architectural exhibition vitrines, campus directory, and stair/lift portals to upper studios or lower testing hall.
   - **Upper Levels (4th & 5th Floors) — Architecture Studios & Fabrication Lab**: Keep and expand the Jestico + Whiles yellow-floor double-height 6-bay studio (`110 m` feel or lengthened section, mobile pin-up bays, physical scale-model tables, studio crit tiered seating, walkable stair up onto the 5th-floor computer gallery mezzanine, and an adjacent glazed **CAT / Fabrication Lab** bay with CNC/laser-cutter/robotic-arm procedural props).
   - **Basement Level — Ambika P3**: A dramatic walkable **triple-height (~1,300 m²)** raw board-marked concrete subterranean hall with heavy crane/gantry rails, recessed floor pits, brutalist piers, industrial lighting rig, and an architectural installation showcase (labelled clearly as representative exhibition layout).

---

## 5. Research & Documentation: The Tube (`src/tube.js`, `src/stationHall.js`, `WEMBLEY_STATION.md`)

### 5.1 Confirmed Real-World Facts & Sources (November 2019 Baseline)

| Topic | Confirmed Facts & Figures | Primary / Public Sources |
| --- | --- | --- |
| **Wembley Park Station (Zone 4)** | **6 platforms**: `1` Met NB fast, `2` Met NB local, `3` Jubilee NB, `4` Jubilee SB, `5` Met SB local, `6` Met SB fast. 2002–06 rebuild (+70% capacity) added larger ticket hall, wide gateline, **5 lifts**, stairs, **no escalators**. Open-air cutting; adjacent to **Chiltern Main Line** alignment on the railway corridor. | TfL; Wikipedia: Wembley Park tube station; `WEMBLEY_STATION.md` |
| **Wembley Park → Baker Street Corridor** | **4-track Underground corridor** between Wembley Park and Finchley Road (outer tracks = **Metropolitan**, inner tracks = **Jubilee**). **Neasden Depot** lies alongside Neasden station. **Finchley Road** provides **cross-platform interchange** between Jubilee and Metropolitan local tracks. | Wikipedia: Metropolitan line, Jubilee line, Neasden Depot; TfL |
| **2019 Stopping Patterns & Travel Times** | **Metropolitan line (semi-fast)**: Wembley Park → **Finchley Road** → **Baker Street** (~**14 min**); bypasses Neasden, Dollis Hill, Willesden Green, Kilburn, and West Hampstead in normal service (calling only during engineering/disruption/major Wembley events).<br>**Jubilee line (all-stops)**: Wembley Park → Neasden → Dollis Hill → Willesden Green → Kilburn → West Hampstead → Finchley Road → **Swiss Cottage** → **St John's Wood** → Baker Street (~**18–19 min**). | TfL 2019 timetables; Wikipedia; DavidApps / CityTransport |
| **Metropolitan S8 Stock (2010–2012)** | **8-car fully walk-through** sub-surface articulated train; **2.92 m** body width; air-conditioned; **mixed 2+2 transverse bays and longitudinal bench seating** (**306 seats** per train); top speed 62 mph (100 km/h). | Wikipedia: London Underground S7 and S8 Stock; TfL Rolling Stock Data |
| **Jubilee 1996 Stock (1997)** | **7-car non-walkthrough** deep-level tube profile; **2.629 m** (2.63 m) body width; non-air-conditioned; curved roof profile; **longitudinal bench + perch seating only** (no 2+2 transverse bays; **234 seats** per train); distinctive stepped traction inverter sound. | Wikipedia: London Underground 1996 Stock; TfL |
| **Baker Street Station (10 Platforms, Zone 1)** | **Platforms 1–4 (Metropolitan)**: northern sub-surface/open-air canopy island platforms (`1` & `4` bay termini, `2` & `3` through tracks toward Aldgate/Finchley Rd).<br>**Platforms 5–6 (Circle / H&C)**: Grade II* listed **1863 Sir John Fowler** brick-vaulted arches with ventilation/daylight lunettes (`5` Eastbound, `6` Westbound).<br>**Platforms 7–10 (Deep-level cross-platform islands)**: `7` Jubilee SB, `8` Bakerloo SB (lower island); `9` Bakerloo NB, `10` Jubilee NB (upper island). **Bakerloo (1906)** retains Leslie Green oxblood/cream heritage wall cues; **Jubilee (1979)** + **Sherlock Holmes** silhouette tile motifs; **escalator shafts** connect deep-level platforms to concourse. | Wikipedia: Baker Street tube station; Mindspace / VIPAUK; Historical Railway Records |

### 5.2 Original audit of `src/tube.js` Bugs & Simplifications

1. **Broken Jubilee Southbound Route (`src/tube.js:552`)**: `get destinationIndex() { return this.back ? 0 : this.met ? BAKER_INDEX : 1; }` forces Jubilee southbound rides to terminate at stop `1` (**Neasden**), making it impossible to ride the Jubilee line to Baker Street!
2. **Missing Jubilee Stations (`src/tube.js:17`)**: `NAMES` lists 8 stops (`Wembley Park .. Finchley Road, Baker Street`), skipping **Swiss Cottage** and **St John's Wood** even though `jubileeStrip` (`line 467`) prints both!
3. **Inaccurate Metropolitan Stopping Pattern**: Metropolitan trains share `NAMES` and call at all 5 Jubilee-only intermediate stations (`Neasden..West Hampstead`).
4. **Inaccurate Single Shared Train Geometry (`buildCar()`, `tube.js:322-486`)**:
   - Both lines share one `28.9 m`-long `2.76 m`-wide flat-roofed walk-through car with purely longitudinal seating and only swap overhead strip decals + dummy box car stripe colours (`7` vs `8` cars).
   - Misses S8's **2+2 transverse seating bays** and `2.92 m` sub-surface width; misses 1996 Stock's **curved deep-level tube cross-section**, **sealed non-walkthrough end bulkheads**, and **blue Barman-style longitudinal/perch interior**.
5. **Single-Island Baker Street & Sub-Surface Tunnel Bore (`buildWorld()`, `tube.js:103-320`)**:
   - Every station `1..7` renders the exact same `86 m` flat-ceiling box island; Baker Street lacks its **1863 vaulted brick arches** (Circle/H&C 5–6), **canopy Metropolitan terminal/through islands** (1–4), and **deep-level circular tube tunnels & cross-platform interchange** (7–10), plus has no escalator bank leading out to street level (exiting from platform `X` warps straight to `18, 2544`).
6. **Station Platform View (`tube.js:684`)**: `p.yaw = this.side * 1.38` points nearly perpendicular to the `5.1 m`-wide platform directly into the side of the parked train (`2.5 m` away), matching QA issue #6.

### 5.3 Tube Expansion & Fidelisation Blueprint

1. **Line-Authentic Route Graphs & Finchley Road Interchange**:
   - Separate stopping lists:
     - `MET_STOPS`: `['Wembley Park', 'Finchley Road', 'Baker Street']` (semi-fast default; optional "All-stations / event stopping" toggle if desired).
     - `JUB_STOPS`: `['Wembley Park', 'Neasden', 'Dollis Hill', 'Willesden Green', 'Kilburn', 'West Hampstead', 'Finchley Road', 'Swiss Cottage', "St John's Wood", 'Baker Street']`.
   - Fix `destinationIndex` so Jubilee reaches Baker Street (`index 9`), and allow **cross-platform line switching at Finchley Road** (press `C` / platform prompt to step across the island between Jubilee 1996 Stock and Metropolitan S8 Stock!).
2. **Dual Rolling Stock Models (`buildCar('met')` vs `buildCar('jubilee')`)**:
   - **S8 Stock**: Wide `2.92 m` interior, **2+2 transverse seat bays** near car ends + longitudinal central bays, open articulated gangway bellows into adjacent partial-interior cars (no opaque black box wall immediately at `z = ±14.42`), Metropolitan `#9b0058` grab rails & route strips.
   - **1996 Stock**: Curved deep-level cylindrical roof shoulder (`2.63 m` width, `2.2 m` ceiling), **sealed inter-car bulkhead with emergency door** (non-walkthrough), longitudinal seats + perch pads, Jubilee `#7b858f` / blue moquette cues.
3. **Distinct Architectural Character along the Corridor & Baker Street**:
   - **Wembley Park → Finchley Road**: Open-air cutting with **4-track ballast bed** (plus adjacent **Chiltern Main Line** rails), passing **Neasden Depot** sidings/sheds on the west side near Neasden.
   - **Finchley Road → Baker Street**: Metropolitan tracks remain in covered sub-surface cut-and-cover box; Jubilee tracks dive into **circular cast-iron segmented deep-level tube bores** past Swiss Cottage and St John's Wood (distinctive cream/grey tiling and rounded cross-passages).
   - **Baker Street Complex (Exit Experience)**:
     - Arrivals on **Metropolitan** land on **Platforms 2/3** under the glazed canopy/brick retaining walls with view toward terminating bays **1 & 4** and an optional walk-over bridge/passage cue past the **1863 Sir John Fowler vaulted brick arches** of **Platforms 5 & 6**.
     - Arrivals on **Jubilee** land on deep-level **Platform 7** (cross-platform to Bakerloo **Platform 8** across the island!), featuring curved tube ceiling rings, **Sherlock Holmes tile silhouettes**, and an upward **escalator concourse transition** that connects smoothly into the Baker Street Marylebone Road street exit (`x = 18, s = 2544`).
   - **Immediate Camera Fix**: Initialize platform `yaw` angled obliquely along the platform (`±0.45 rad` from the track axis) rather than `±1.38 rad` perpendicular into the carriage wall, so the train nose/doors, roundels, departure boards, and canopy/arches read clearly on spawn.

---

## 6. Reference Ledger & Limits

- **Primary code files verified in `/Users/ykz21/LDN19` (`1f8e0f6`):** `src/bakerStreet.js`, `src/westminsterRoom.js`, `src/tube.js`, `src/stationHall.js`, `src/scenes/BootScene.js`, `src/interiors.js`, `src/navigation.js`, `src/population.js`, `src/hud.js`, `src/teleport.js`, `src/streets.js`, `src/buildings.js`, `src/coords.js`, `src/terrain.js`, `src/way.js`, `src/textures.js`, `src/photoSurfaces.js`, `src/postfx.js`, `src/proceduralArchitecture.js`, `src/scapeStudio.js`, `styles/main.css`, `tools/verify.mjs`.
- **Existing project docs:** `WEMBLEY_STATION.md`, `INTERIORS.md`, `MARKETS.md`, `OUTLET.md`, `RESIDENCES.md`, `GRAPHICS.md`.
- **3D model generation constraint:** In Free mode, procedural Three.js geometry and canvas textures must be used for all new architecture, props (including Sherlock Holmes statue, CAT Lab equipment, Troubadour foyer fixtures, and S8/1996 Stock cars), and signage; no external model generation tool calls should be attempted.
- **Dimensions & authenticity:** All building envelopes, interior room sizes, street cross-sections, platform lengths, and foyer/studio layouts remain **playable estimates** unless directly attributed to a published measurement (e.g., Ambika P3 ~1,300 m², Jestico + Whiles 2,500 m² / 110 m 4th–5th floor studio, Luxborough Tower 67 m, S8 2.92 m width / 306 seats, 1996 Stock 2.63 m width / 234 seats, Troubadour 1,000–2,000 seats).

### Phase IV · Thames Walk blockout

Open quick travel (G or map pin), choose Thames Walk and start at Westminster Underground. M opens local routes. Cross Westminster Bridge, follow the South Bank past the Eye to Bankside and continue east. At Tower Bridge use F or the door button under either tower, follow one of the two glazed lanes and use the opposite lift to return. Engine Rooms are south of the road crossing. Quick travel returns to the original districts. Tube service remains unchanged.

src/thamesPlan.js owns the bank lines, bridge profile, stops, lift volumes and deck collision. src/thames.js builds the district on first entry and reuses it on subsequent visits. The shared water shader blends planar reflections with sky reflections. Boats follow the inferred channel. The existing ambient bus uses courtyard outside, lobby on the high walkways and station in the engine hall. See docs/LONDON_ATLAS.md and docs/IMPLEMENTATION_PROGRESS.md for limits.

## Phase I · Baker Street to Regent’s Park, 2026-12-29

Use the Tube to Baker Street or open G and choose a Marylebone landmark. From the front door turn west on the north pavement and north by the side entrance. Continue past 221B, across Outer Circle and through Clarence Gate. At the path fork turn towards Clarence Bridge. Walk to Queen Mary’s Gardens, then take the southern route over York Bridge and follow the shore back to Clarence Gate. M plots routes. P or the map’s Pace button switches between 5 and 1.4 m/s in this district. Wembley challenge timing is unchanged.

The old gate wall and station label at the northern boundary have been replaced. src/regentsPlan.js owns paths, water, bridge heights and park props. src/regentsPark.js draws these and updates visible detail. src/bakerPlan.js connects the station graph. The placement data drives both navigation and walkers. Read docs/LONDON_ATLAS.md for ODbL attribution and fidelity limits. Run node tools/regents.mjs and the checks in docs/IMPLEMENTATION_PROGRESS.md after editing either bank.

## Phase V checkpoint — Canary Wharf

Use G and choose Canary Wharf, or use F at the Baker Street main entrance. The opposing escalator lanes carry the walker between the street and B1. Stand by a lift door and use F or the touch door button to change floors. At the B1 station sign F returns to Baker Street. Normal rail boarding remains on the existing Tube controls. M selects routes on the current level.

The district is built once on first use and hidden outside the estate. See src/wharfPlan.js for coordinates, paths and collisions, src/wharf.js for geometry and src/scenes/BootScene.js for movement and actions. Run node tools/wharf.mjs after changing any entrance. The compressed model and outstanding work are documented in docs/LONDON_ATLAS.md and docs/IMPLEMENTATION_PROGRESS.md.
