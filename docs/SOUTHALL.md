# Southall — Bilingual Station Bridge, Bus 482, Himalaya Palace & Manor House Green

**Early-November 2019 baseline · South Road, The Green & King Street, Southall UB1 / UB2**

Southall (`SOUTHALL_INDEX = 54`) is a Zone 4 Great Western Main Line call on `tflRail` in `src/railPlan.js` (`Paddington ↔ Acton Main Line ↔ Ealing Broadway ↔ West Ealing ↔ Hanwell ↔ Southall ↔ Hayes & Harlington ↔ Heathrow Terminals 2 & 3 ↔ Heathrow Terminal 4`), and the northern interchange of bus route **482** (`Southall Broadway / Southall Station ↔ Hounslow West ↔ Hatton Cross ↔ Heathrow Terminal 4 & Terminal 5`, referenced in `src/precinctPlan.js` and `src/westTrips.js`). Previously platform-only (`stationExit(SOUTHALL_INDEX) === null`), this precinct opens the pre-Elizabeth-line brick road-bridge booking hall onto **South Road / The Green**, **Bus 482**, the Grade II 1937 **Himalaya Palace** bazaar arcade, **King Street** Punjabi high-street shopfronts, and the **Southall Manor House Green** exterior.

All geometry, signage and canvas artwork are original procedural Three.js work; no photographs, map tiles, brand logos or copyrighted source text are bundled.

---

## 1. Source Register & November 2019 Period Controls

| ID | Source | Source date | Proves Nov 2019? | What it supports | Confidence & limits |
| --- | --- | --- | --- | --- | --- |
| `tfl-southall-2019` | TfL StopPoint `910GSTHL` (Southall Rail Station) & Network Rail / Crossrail Southall station records | 2017–2021 records | Yes | In November 2019 Southall was operated by **TfL Rail** from the historic brick road-level booking hall on **South Road** bridging the four-track Great Western Main Line | High for 2019 operator (`TfL Rail`) and road-bridge entrance; layout proportions estimated |
| `crossrail-southall-2021` | Crossrail / Network Rail Southall new glass-and-steel forecourt ticket hall (opened 2021 ahead of May 2022 Elizabeth line launch) | 2021 / May 2022 | **Excluded as operational** | **Critical November 2019 rule:** Do **not** depict the 2021 glass Elizabeth line ticket hall or purple Elizabeth line roundels as open. Use **TfL Rail** (`#6950a1` / blue-bar TfL Rail branding) on the brick road-bridge booking hall, with optional fenced Crossrail works hoarding to one side | High for date exclusion |
| `southall-bilingual-2007` | First Great Western / TfL Rail bilingual station signage at Southall (`Southall` / Gurmukhi Punjabi `ਸਾਊਥਾਲ`), installed 2007 and retained in 2019 | Installed 2007 | Yes | Iconic dual-script English and Gurmukhi Punjabi (`SOUTHALL  ·  ਸਾਊਥਾਲ`) station fascia and platform/forecourt nameboards — one of the very few bilingual rail stations in England | High for historical presence; rendered procedurally via canvas typography |
| `tfl-bus-482` | TfL bus route **482** (`Southall Town Hall / Southall Broadway ↔ Southall Station / The Green ↔ Hounslow West ↔ Hatton Cross ↔ Heathrow T4 & T5`) | 2019 network | Yes | Direct double-decker bus link along South Road / The Green connecting Southall with Heathrow Terminal 5 (matching `src/westTrips.js` and `src/precinctPlan.js`) | High for route and calling pattern |
| `he-himalaya-palace-1380365` | Historic England List Entry `1380365`: The Himalaya Palace (former Liberty / Century Cinema), 18 South Road, Southall (built 1936–37, architect George Coles; Grade II listed) | Listed 1999; built 1937 | Yes | Unmistakable Chinese-pagoda-style green pantiled eaves, projecting exotic Art Deco canopy, red/gold vertical piers and cream/terracotta façade on South Road; traded as an indoor Asian shopping bazaar / market hall in late 2019 following cinema closure | High for listed exterior identity; walk-in ground bazaar foyer is a representative estimate (`ESTIMATED VISITOR LAYOUT`) |
| `he-southall-manor-1079250` | Historic England List Entry `1079250`: Southall Manor House, The Green, Southall (dated 1587, Grade II* timber-framed Elizabethan manor house set in public grounds) | Built 1587; Grade II* | Yes | Black-and-white close-studded Tudor timber framing, jettied gables, brick chimney stacks and public green with mature trees off The Green / South Road | High for exterior landmark form; depicted strictly as an **exterior** heritage building set behind its walled green |

---

## 2. Precinct Contract & Local Coordinates

- **Precinct ID:** `'southall'`
- **Station stop index:** `SOUTHALL_INDEX` (`54` in `src/railPlan.js`)
- **Staging band:** `10` → `origin: { x: 30000 + 900 * 10, s: 60000 + 500 * 10 }` (`x = 39000, s = 65000`)
- **Local coordinate convention (`InteriorKit` & `makeWalkPlan`):**
  - `x` = local transverse metres (`-x` west / bus stand & Manor House Green side, `+x` east / Himalaya Palace & market parade side)
  - `y` = height in metres (`0` = street / bridge concourse walking datum; GWML tracks glimpsed sunken below bridge parapets outside walkable bounds at `y ≈ -5.2 m`)
  - `s` = forward distance in metres along the South Road / The Green → King Street / Broadway axis (`+s` walks out from the station bridge along South Road; renderer maps `z = -s` automatically inside `InteriorKit`)
- **Walkable bounds:** `[-44, 44, -16, 116]`
- **Station landing pose:** `[0, -8, 0]` (`x = 0, s = -8, yaw = 0`)

### Required Directory Pins (`src/precinctPlan.js`)

Every pin below **must** remain strictly walkable (`place.walkable(pin.x, pin.s) === true`) with a continuous obstacle-free walking route (`place.route(0, -8, pin.x, pin.s)`) sampled every `0.20 m`:

| Pin ID | Label | `x` | `s` | `kind` | `yaw` | Role in scene |
| --- | --- | ---: | ---: | --- | ---: | --- |
| `southall-0` | `Southall station · South Road` | `0` | `-8` | `'TfL Rail'` | `0` | Brick road-bridge booking hall, bilingual `SOUTHALL · ਸਾਊਥਾਲ` boards, gateline, GWML parapet glimpse |
| `southall-1` | `The Green · Bus 482` | `-16` | `18` | `'Bus'` | `1.57` | TfL bus shelter & red double-decker `buildBus('482', 'Heathrow Terminal 5')` stand |
| `southall-2` | `The Himalaya Palace` | `20` | `46` | `'1937 Grade II bazaar'` | `-1.57` | Walk-in 1937 George Coles Chinese-pagoda Art Deco landmark foyer / Asian market arcade (`ESTIMATED VISITOR LAYOUT`) |
| `southall-3` | `South Road & King Street` | `0` | `62` | `'High street'` | `0` | Punjabi sweet-centre (`Mithai & Jalebi`), sari/textile & jeweller shopfronts, spice/fruit awning displays |
| `southall-4` | `Southall Manor House Green` | `-18` | `90` | `'Park & 1587 exterior'` | `1.57` | Public green, plane trees, benches and exterior view of Grade II* 1587 timber-framed Manor House |
| `southall-5` | `Southall Broadway approach` | `2` | `106` | `'Street'` | `0` | Northern town-centre junction vista with bilingual street signage and commercial corner blocks |

---

## 3. Spatial Layout & Architectural Zones

1. **Southall Station Brick Bridge Booking Hall (`x: -13..13, s: -15..-1, h: 4.8 m`, `zone: 'station'`):**
   - Historic red/brown London stock brick road-bridge booking hall opening onto South Road (`door: 's'`, `doorX: 0`, `gapW: 6.0`), crowned with a bilingual fascia sign `SOUTHALL  ·  ਸਾਊਥਾਲ` (`TfL Rail · Great Western Main Line · Zone 4`, `#6950a1` TfL Rail accent — **never** Elizabeth line).
   - Clear central walking aisle (`x: -2.2..2.2`) through the Oyster/contactless gateline, flanked by ticket gates, ticket machines, a TfL Rail departures display (`London Paddington`, `Ealing Broadway`, `Heathrow Terminals 2 & 3`, `Heathrow Terminal 4`, `Reading`), and a small fenced 2019 Crossrail station-upgrade hoarding panel off to the east side (`x: 15..26, s: -12..-2`) confirming pre-2021 works in progress.
   - Along `x: -42..-14` and `x: 14..42` at `s: -14..-4`, brick bridge parapets (`api.solid`) overlook sunken Great Western Main Line ballast, sleepers and four steel rails at `y ≈ -5.0 m` so players looking over the bridge parapet see the railway cutting below!

2. **The Green & Bus 482 Interchange (`s: 0..32`):**
   - South Road / The Green carriageway and generous pavements (`x: -36..36, s: 2..32`) with zebra crossing linking the west bus apron (`-16, 18`) and east pavement.
   - **West bus stand (`x: -28..-12, s: 10..26`):** glazed TfL shelter (`api.roof(-24, -14, 13, 23, 'station')`), red TfL bus stop flag (`482 Heathrow Terminal 5 · 105 · 120 · 195 · E5`), Countdown display, benches, and a red London double-decker `buildBus('482', 'Heathrow Terminal 5')` parked cleanly at `x = -26, s = 18` so pin `(-16, 18)` stands safely on the pavement beside the shelter.
   - Opposite east kerb (`x: 14..24, s: 12..24`): black cab bay and local café/bakery shopfront.

3. **The Himalaya Palace (`x: 12..38, s: 34..58, h: 11.5 m`, `zone: 'hall'`):**
   - Facing west onto South Road (`door: 'w'`, `doorS: 46`, `gapW: 6.4`), inspired by George Coles's 1937 Grade II listed façade: cream render massing, scarlet-and-gold fluted pilasters, tiered emerald-green pantiled Chinese pagoda eaves with upturned corner finials (`k.ibox` / `k.irod` / `k.icone`), and an illuminated marquee fascia `THE HIMALAYA PALACE · 1937` + `BAZAAR & ARCADE · ESTIMATED VISITOR LAYOUT`.
   - Walk-in ground-floor bazaar hall (`x: 13..37, s: 35..57`), keeping pin `(20, 46)` and a central `6 m` promenade clear while flanking the north, south and east walls with glowing silk/sari fabric stalls (saffron, magenta, turquoise, crimson, gold), brassware/jewellery glass vitrines, warm hanging red-and-gold lanterns overhead (`k.lamp`), and ornamental floor inlay.

4. **South Road & King Street High-Street Parade (`s: 34..80`):**
   - Along the west frontage (`x: -36..-12, s: 34..74`) and continuing north of Himalaya Palace on the east (`x: 12..36, s: 60..108`): richly detailed Punjabi & South Asian high-street shopfronts behind glass — **Ambala / Punjabi Mithai & Jalebi Sweet Centre** (tiered trays of orange/gold sweets in warm lit display counters), **Gold & Bridal Jewellers**, **Sari & Silk Emporium** (vertical draped fabric bolts), and a greengrocer awning with colourful mango/produce crates kept tucked inside the `api.solid` shopfront threshold so `x: -10..10` carriageway/pavements stay unobstructed.
   - Decorative street lamps with warm lanterns and festive autumn light garlands high overhead (`y >= 5.6 m`) celebrating November Diwali / autumn season in Southall.

5. **Southall Manor House Green & Broadway Vista (`s: 78..114`):**
   - **Manor House Green (`x: -42..-10, s: 78..110`, `zone: 'park'` or outdoor `'street'`):** open public lawn and gravel/paved park walk around pin `(-18, 90)` with mature plane trees, park benches, heritage noticeboard, and the **1587 Grade II* Southall Manor House** (`x: -35, s: 92`, blocked via `api.solid` as an exterior-only monument): white lime-render panels with black close-studded Tudor oak framing, jettied upper storey, steep pitched gable roofs and tall red-brick Tudor chimney stacks.
   - **Southall Broadway approach (`x: -10..14, s: 96..112`):** northern vista pin `(2, 106)` with bilingual fingerpost (`← Southall Broadway / Uxbridge Road · Manor House Green · Southall Station ↓`) and closing street-wall blocks at `s ≈ 113`.

---

## 4. Technical & Memory-Safety Rules (`src/southallPrecinct.js`)

1. **Module signature:** Export `export function buildSouthall(api, k)` from `src/southallPrecinct.js`.
2. **Only touch owned files:** Edit **only** `src/southallPrecinct.js` and `tools/southallPrecinct.test.mjs`. Shared wiring in `src/railPlan.js`, `src/precinctPlan.js` and `src/expansionPrecincts.js` is already connected.
3. **Disposal contract (`src/expansionKit.js` `releaseKit`):**
   - When the player leaves a precinct, `releaseKit(active.group)` disposes **every** mesh, `InstancedMesh`, geometry, material and `material.map` found inside `k.group`.
   - **Never cache** `CanvasTexture`, `THREE.Material` or `THREE.BufferGeometry` in module-level globals across calls to `buildSouthall(api, k)`! Create textures/materials fresh inside each `buildSouthall` call.
   - Do **not** attach shared singleton geometries/materials from city-level modules; use `k.ibox`, `k.icyl`, `k.icone`, `k.iball`, `k.iring`, `k.irod`, `k.sign(canvasTexture(...), ...)`, `k.box(new THREE.MeshStandardMaterial(...), ...)`, `k.lamp(...)`, and `buildBus(route, dest)`.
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
   - `api.roof(x0, x1, s0, s1, zone)` — marks indoor rain/audio cover (`'station'`, `'hall'`).

---

## 5. Verification Checklist (`tools/southallPrecinct.test.mjs`)

Run:

```sh
node --test tools/southallPrecinct.test.mjs tools/precincts.test.mjs tools/expansion.test.mjs
```

Required assertions in `tools/southallPrecinct.test.mjs`:
1. `stationExit(SOUTHALL_INDEX)?.precinct === 'southall'`.
2. `buildPrecincts().show('southall')` produces a walkable landing `[0, -8]`, all 6 `southall-*` pins are walkable, and `place.route(0, -8, pin.x, pin.s)` succeeds with every `0.20 m` point along the polyline walkable.
3. Indoor cover zones (`place.zone(0, -8) === 'station'`, `place.zone(20, 46) === 'hall'`) vs outdoor street/green (`place.zone(0, 62) === 'street'`, `place.zone(-18, 90) === 'street'`).
4. Key solid obstacles (bridge parapets over the GWML cutting, Bus 482 body, Himalaya Palace perimeter walls, Tudor Manor House footprint) block walking while keeping the Himalaya Palace west entrance and station gateline open.
5. Repeated `zones.show('southall')` → `zones.show(null)` disposes all textures and `InstancedMesh` batches cleanly (`zones.world.children.length === 0`).
