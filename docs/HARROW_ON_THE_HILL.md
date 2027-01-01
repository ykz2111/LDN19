# Harrow-on-the-Hill — Station, Bus Station, College Road & St Anns Precinct

**Early-November 2019 baseline · College Road & St Anns Road, Harrow HA1 1BB**

Harrow-on-the-Hill (`HARROW_INDEX = 20`) is the northern terminus of both expansion Metropolitan services in `src/railPlan.js` (`metAll` all-stations via Preston Road & Northwick Park, and `metFast` non-stop from Wembley Park), as well as the northern town-centre origin of bus route **182** (`Harrow-on-the-Hill ↔ Northwick Park ↔ Wembley Park ↔ Brent Cross`). Previously platform-only (`stationExit(HARROW_INDEX) === null`), this precinct opens the 1938–48 brick elevated booking hall onto **College Road**, **Harrow Bus Station**, and the pedestrianised **St Anns Road** shopping promenade leading into a representative **St Anns Shopping Centre** ground-floor atrium (`ESTIMATED VISITOR LAYOUT`).

All geometry, signage and canvas artwork are original procedural Three.js work; no photographs, map tiles, brand logos or copyrighted source text are bundled.

---

## 1. Source Register & November 2019 Period Controls

| ID | Source | Source date | Proves Nov 2019? | What it supports | Confidence & limits |
| --- | --- | --- | --- | --- | --- |
| `tfl-harrow-stop` | TfL StopPoint `940GZZLUHOH` (Harrow-on-the-Hill Underground / Rail Station) & Harrow Bus Station (`490000098B`) | Live reference; accessed Dec 2026 | Partial | Six-platform Metropolitan & Chiltern Railways interchange; College Road (south/town-centre) and Lowlands Road / Station Approach exits; adjacent Harrow Bus Station stands | High for interchange topology and routes (`182`, `140`, `H18`, `H19`, `258`, `114`); dimensions estimated |
| `lt-1938-48-rebuild` | London Passenger Transport Board / New Works Programme architectural history (1938–48 rebuild of Harrow-on-the-Hill station) | Historical fabric (completed 1948) | Yes | Elevated brick-and-concrete concourse spanning the six tracks; buff/red brick ticket hall fronting College Road with tall metal-framed concourse windows and flat concrete canopy | High for period fabric; interior concourse proportions are playable estimates |
| `tfl-harrow-stepfree-2022` | TfL press record: Harrow-on-the-Hill becomes step-free (opened March 2022; works active 2018–2022) | March 2022 | **Excluded as completed** | **Critical November 2019 rule:** The four new passenger lifts and glazed lift towers did **not** open until March 2022. In November 2019 the station was stairs-only with active step-free upgrade works hoarding beside the concourse | High for date exclusion; depict stairs-only concourse (optional discreet 2019 TfL works hoarding, **no** public station lifts) |
| `college-road-towers-post2019` | Harrow Council planning records for former Royal Mail Sorting Office, 51 College Road (redevelopment completed 2021–2023) | 2021–2023 | **Excluded** | High-rise residential towers east of the station post-date November 2019; keep low/mid-rise 2019 commercial brick/concrete street wall on College Road | High for exclusion |
| `st-anns-centre-1987` | St Anns Shopping Centre (opened 1987, St Anns Road HA1 1AT) & *Katie's Statue* (1987 bronze figure of a skipping girl by James Butler, placed on St Anns Road outside St Anns Shopping Centre) | Built 1987 | Yes | Pedestrianised red/buff brick shopping precinct on St Anns Road, bronze skipping-girl statue on a stone plinth, and glazed brick shopping-centre entrance rotunda | High for landmark presence; atrium dimensions, shop bays and café counters are representative estimates (`ESTIMATED VISITOR LAYOUT`) |
| `he-st-marys-harrow` | Historic England Grade I: Church of St Mary, Harrow on the Hill (spire landmark on the wooded hill south of the station) | Medieval / 1840s Scott restoration | Yes | Wooded Harrow Hill ridge rising south behind Lowlands/College Road with St Mary's lead spire visible on the distant southern/hillside skyline | High for skyline landmark cue; rendered strictly as distant non-walkable backdrop scenery |

---

## 2. Precinct Contract & Local Coordinates

- **Precinct ID:** `'harrow'`
- **Station stop index:** `HARROW_INDEX` (`20` in `src/railPlan.js`)
- **Staging band:** `9` → `origin: { x: 30000 + 900 * 9, s: 60000 + 500 * 9 }` (`x = 38100, s = 64500`)
- **Local coordinate convention (`InteriorKit` & `makeWalkPlan`):**
  - `x` = local transverse metres (`-x` west / bus-station wing, `+x` east / College Road parade)
  - `y` = height in metres (`0` = street / concourse walking datum)
  - `s` = forward distance in metres from the station concourse (`+s` walks out through College Road into St Anns Road; renderer maps `z = -s` automatically inside `InteriorKit`)
- **Walkable bounds:** `[-48, 48, -16, 112]`
- **Station landing pose:** `[0, -8, 0]` (`x = 0, s = -8, yaw = 0`)

### Required Directory Pins (`src/precinctPlan.js`)

Every pin below **must** remain strictly walkable (`place.walkable(pin.x, pin.s) === true`) with a continuous obstacle-free walking route (`place.route(0, -8, pin.x, pin.s)`) sampled every `0.20 m`:

| Pin ID | Label | `x` | `s` | `kind` | `yaw` | Role in scene |
| --- | --- | ---: | ---: | --- | ---: | --- |
| `harrow-0` | `Harrow-on-the-Hill station` | `0` | `-8` | `'Metropolitan & Chiltern'` | `0` | Elevated 1938–48 brick booking hall, gateline, ticket machines, departure board |
| `harrow-1` | `Harrow Bus Station` | `-24` | `18` | `'Bus'` | `1.57` | Bus apron off College Road with Route `182` (Brent Cross / Wembley) & `140` (Heathrow) double-deckers |
| `harrow-2` | `College Road` | `6` | `22` | `'Street'` | `0` | Station forecourt, taxi rank, K6 phone box, pillar box, mid-rise brick commercial blocks |
| `harrow-3` | `St Anns Road & Katie’s Statue` | `0` | `56` | `'Pedestrian precinct'` | `0` | Brick-paved pedestrian shopping street, plane trees, flower/fruit kiosk, bronze skipping-girl statue |
| `harrow-4` | `St Anns Shopping Centre` | `0` | `88` | `'Shopping arcade'` | `0` | Walk-in glazed entrance rotunda & skylit ground-floor arcade (`ESTIMATED VISITOR LAYOUT`) |

---

## 3. Spatial Layout & Architectural Zones

1. **Booking Hall (`x: -14..14, s: -15..-2, h: 5.4 m`, `zone: 'station'`):**
   - 1938–48 LPTB buff/red brick shell opening south/forward (`door: 's'`, `doorX: 0`, `gapW: 6.4`) onto the College Road canopy forecourt.
   - Ticket gateline split cleanly so a clear central walking lane (`x: -2.2..2.2`) passes unobstructed from `[0, -8]` to College Road (`s > 0`), flanked by Oyster/contactless ticket gates (`x = ±3.2, ±4.6`), self-service ticket machines against the side walls, a staffed glass booth / news-and-coffee counter, and a live departures board listing **Metropolitan** (`Baker Street`, `Aldgate`, `Uxbridge`, `Amersham`) and **Chiltern Railways** (`London Marylebone`, `Aylesbury`).
   - Include a neat blue/magenta 2019 TfL notice / fenced corner hoarding (`STEP-FREE ACCESS WORKS · IN PROGRESS`) without blocking any pin or doorway, honouring the pre-2022 stairs-only state.
   - Look-through bridge windows along the rear wall (`s ≈ -14.8`) hinting at the rail tracks below.

2. **College Road & Harrow Bus Station (`s: -2..32`):**
   - **College Road carriageway & broad paved forecourt (`x: -46..46, s: 6..26`):** asphalt bus/taxi loop with raised kerbs, zebra crossing connecting the station forecourt (`x = 0`) to St Anns Road (`s = 32+`) and to Harrow Bus Station (`x = -24, s = 18`).
   - **Harrow Bus Station (`x: -44..-12, s: 8..28`):** cantilevered steel-and-glass island canopy (`api.roof(-42, -14, 10, 26, 'station')`), red TfL Countdown stand flags (`Stands A–D · 182 · 140 · H18 · H19 · 258`), benches, and two parked London double-decker buses built via `buildBus('182', 'Brent Cross')` and `buildBus('140', 'Heathrow Central')` with matching `api.solid(...)` footprints clear of the `(-24, 18)` pin and pedestrian walkways.
   - **East forecourt (`x: 8..44, s: 4..28`):** black cab rank, heritage red telephone box / post box cues, 3–4 storey 1930s–1980s brick/concrete commercial blocks (`x: 18..44` outside roadway) — **no** post-2019 glass towers.
   - **Distant Harrow Hill backdrop (`s < -16` or high visual ridge behind station, outside walkable bounds):** green wooded rise and distant slender lead spire silhouette of St Mary's Church on Harrow Hill.

3. **St Anns Road Pedestrianised Precinct (`x: -12..12` clear promenade flanked by shopfront blocks `x: -36..-12` and `12..36`, `s: 32..76`):**
   - Patterned red-and-buff brick pedestrian paving (`y ≈ 0.015`), mature London plane trees in low brick planters, timber benches, cast-iron/dark-steel lamp columns, and a small octagonal flower/newspaper kiosk offset to one side (`x ≈ -5.5, s ≈ 46`) so the central spine (`x: -3..3`) stays wide open.
   - **Katie's Statue (`x ≈ 4.2, s ≈ 56`):** procedural bronze figure on a granite plinth (`api.solid(4.2, 56, 0.75, 0.75)`) depicting the 1987 skipping-girl landmark with an arched bronze skipping rope (`k.iring` / `k.irod`) and plaque, positioned beside — never on top of — pin `harrow-3` (`0, 56`).
   - Continuous 2–3 storey late-Victorian / Edwardian red-brick and terracotta retail parades on both sides (`x = ±24`, `s = 34..74`) with recessed glazed display bays (books, bakery, pharmacy, menswear, optician, café).

4. **St Anns Shopping Centre Rotunda & Ground Atrium (`x: -24..24, s: 76..108, h: 8.5 m`, `zone: 'hall'`):**
   - Walk-in brick-and-glass octagonal/stepped entrance portal at `s = 76` (`gapW: 7` centred at `x = 0`), fascia sign `ST ANNS SHOPPING CENTRE` and a clear disclosure plaque `ESTIMATED VISITOR LAYOUT · NOVEMBER 2019`.
   - Skylit central atrium (`s: 76..108`) with pitched glazed roof ribs overhead, terrazzo floor tiles, central directory monolith (offset at `x = -4.5, s = 84`), planters, café seating pods (`x = 7, s = 90`), and lit display shopfronts lining the east, west and south walls, keeping pin `harrow-4` (`0, 88`) and a generous loop completely clear.

---

## 4. Technical & Memory-Safety Rules (`src/harrowOnTheHill.js`)

1. **Module signature:** Export `export function buildHarrowOnTheHill(api, k)` from `src/harrowOnTheHill.js`.
2. **Only touch owned files:** Edit **only** `src/harrowOnTheHill.js` and `tools/harrowOnTheHill.test.mjs`. Shared wiring in `src/railPlan.js`, `src/precinctPlan.js` and `src/expansionPrecincts.js` is already connected.
3. **Disposal contract (`src/expansionKit.js` `releaseKit`):**
   - When the player leaves a precinct, `releaseKit(active.group)` disposes **every** mesh, `InstancedMesh`, geometry, material and `material.map` found inside `k.group`.
   - **Never cache** `CanvasTexture`, `THREE.Material` or `THREE.BufferGeometry` in module-level globals across calls to `buildHarrowOnTheHill(api, k)`! Create textures/materials fresh inside each `buildHarrowOnTheHill` call.
   - Do **not** attach shared singleton geometries/materials from city-level modules (`characters.js` raw meshes, etc.); use `k.ibox`, `k.icyl`, `k.icone`, `k.iball`, `k.iring`, `k.irod`, `k.sign(canvasTexture(...), ...)`, `k.box(new THREE.MeshStandardMaterial(...), ...)`, `k.lamp(...)`, and `buildBus(route, dest)` (which builds fresh per-call meshes).
4. **`InteriorKit` (`k`) & `WalkPlan` (`api`) quick reference:**
   - Finishes for `k.ibox` / `k.icyl` / `k.icone` / `k.iball` / `k.iring` / `k.irod`: `'matte'`, `'satin'`, `'gloss'`, `'metal'`, `'fabric'`, `'glow'`.
   - `k.ibox(finish, hex, x, y, s, w, h, d, ry = 0)`
   - `k.icyl(finish, hex, x, y, s, radius, height, rx = 0, ry = 0, rz = 0)`
   - `k.icone(finish, hex, x, y, s, radius, height, rx = 0, ry = 0, rz = 0)`
   - `k.iball(finish, hex, x, y, s, w, h, d)`
   - `k.iring(finish, hex, x, y, s, radius, heightScale = 1, rx = Math.PI/2, ry = 0, rz = 0)`
   - `k.irod(finish, hex, x1, y1, s1, x2, y2, s2, radius)`
   - `k.sign(canvasTexture(w, h, (g, w, h) => ...), x, y, s, planeW, planeH, ry = 0)`
   - `api.solid(x, s, halfX, halfS)` (or `k.solid(x, s, halfX, halfS)`) — registers collision AABB `[x - halfX, x + halfX, s - halfS, s + halfS]` (padded by `0.27 m` player radius in `makeWalkPlan`). Keep at least `1.2 m` clear around every pin and along doorways/aisles so the `1 m` lattice router in `precinctPlan.js` never disconnects!
   - `api.roof(x0, x1, s0, s1, zone)` — marks indoor rain/audio cover (`'station'`, `'hall'`, `'dining'`).

---

## 5. Verification Checklist (`tools/harrowOnTheHill.test.mjs`)

Run:

```sh
node --test tools/harrowOnTheHill.test.mjs tools/precincts.test.mjs tools/expansion.test.mjs
```

Required assertions in `tools/harrowOnTheHill.test.mjs`:
1. `stationExit(HARROW_INDEX)?.precinct === 'harrow'`.
2. `buildPrecincts().show('harrow')` produces a walkable landing `[0, -8]`, all 5 `harrow-*` pins are walkable, and `place.route(0, -8, pin.x, pin.s)` succeeds with every `0.20 m` point along the polyline walkable.
3. Indoor cover zones (`place.zone(0, -8) === 'station'`, `place.zone(-24, 18) === 'station'`, `place.zone(0, 88) === 'hall'`) vs outdoor street (`place.zone(0, 56) === 'street'`).
4. Key solid obstacles (bus stands, Katie's Statue plinth, shopfront walls, atrium perimeter) block walking while leaving entrances open.
5. Repeated `zones.show('harrow')` → `zones.show(null)` disposes all textures and `InstancedMesh` batches cleanly (`zones.world.children.length === 0`).
