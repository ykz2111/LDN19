# Implementation map — world fidelity

Step 3 of the Wembley Park & Baker Street brief, built from
`docs/world-audit.md`. Status values: **done** in this pass, **queued** next,
**blocked** on evidence, mode or a staging change.

| ID | Target | Change | Assets needed | Files touched | Verification |
|---|---|---|---|---|---|
| P0-1 | Wembley terrain | Keep the surveyed station abutment, cutting, Fulton trough, Samovar rise and stadium pit; add a climbable Barn Hill rise (86 m) and the Wembley Hill Road ridge (~65 m) west of the site, so the promenade's north end reads uphill | none — heightfield + colouring | `src/coords.js`, `src/terrain.js` | queued. Check: from s = 0 the NE horizon rises; a rider on Barn Hill sees the arch below |
| P0-2 | Wealdstone Brook | Cut the brook between Bridge Road and Wembley Park Drive with a brick culvert head wall and a water strip, so Bridge Road's name has a referent | procedural water material, no download | `src/coords.js`, `src/way.js` | queued |
| P0-3 | Olympic Way axial view | Confirm the station → steps → arch sightline from every s along the promenade and remove any planted mass in the axial cone | none | `src/way.js`, `src/vegetation.js` | queued. Check: the arch apex is visible at s = 30, 230 and 480 |
| P0-4 | Marylebone grid | Add the mews between mansion terraces, a curving Marylebone Lane with a buried-Tyburn hint, and a Regent's Park edge at the north end of the staged block | procedural paving, railings, park rail | `src/bakerStreet.js`, new `src/maryleboneGrid.js` | queued. Needs a staging decision: the block is 210 m long, so one mews and one curve only |
| P0-5 | Baker Street south arm | Stop the south carriageway running through the university footprint: reduce the campus mass to clear x 71.8–84.2, or move the arm. Until then the road is drawn and impassable | none | `src/bakerStreet.js`, `src/interiors.js` (door), `src/westminsterRoom.js` (spec) | queued — requires re-checking the campus interior's entry pose |
| P1-1 | Style families | One colour record of the eight families and the operator accents | none | `src/palette.js` | **done** |
| P1-2 | Faceted office glass | 55 Baker Street's retained slab, wrap and cap, placed beyond the playable edge so it closes the south vista without new collision | procedural canvas wrap | `src/bakerLandmarks.js`, `src/way.js` | **done** — catch: the wrap is a texture on two faces, so it is a 60 m read, not a 15 m one |
| P1-3 | Marylebone Georgian | A three-house row with sashes, stone surrounds, parapet, chimneys and iron railings; museum frontage in the north house | procedural lettering | `src/bakerLandmarks.js` | **done** |
| P1-4 | Portland stone | Nothing to do: Chiltern Court and the station plinth already carry the rusticated base, ashlar shaft and mansard | — | — | **done (pre-existing)** |
| P1-5 | 1960s institutional | 35 Marylebone Road's teal solar glazing, bronze louvre band and recessed entrance under the flat canopy; Ambika P3's yellow-ochre portal frames behind the front bar | procedural | `src/bakerStreet.js`, `src/westminsterRoom.js` | queued — the exterior is modelled, the palette bands are not |
| P1-6 | Wembley surround | Give the Quintain surround blocks a cream-render / navy-frame family preset instead of the generic district module set | none | `src/buildings.js`, `src/proceduralArchitecture.js` | queued — needs a new module family, then a re-compile check |
| P2-1 | Scape Wembley / Apex House | Machine room, lift overrun and roof plant screen on the 82 m crown (**done**); expressed module joints every 2.8 m still queued. Interior already carries the orange bar, teal lounge, gym and en-suites | none | `src/residences.js` | done for the overrun; joints queued |
| P2-2 | iQ Sterling Court | Blue laser-cut cityscape screens and the glass-and-steel pergola recorded in the iQ exterior photograph, added beside the existing documented canopy, lawn and table tennis | procedural screen pattern | `src/courtyards.js`, `src/raffles.js` | queued — must not overwrite the documented canopy/lawn rebuild |
| P2-3 | Madame Tussauds | Black-and-gold fascia, glazed portal five bays wide, glass canopy, red banners, ticket window and queue rail, facing the campus across the crossing | procedural lettering | `src/bakerLandmarks.js` | **done** |
| P2-4 | 221B and the Holmes statue | Museum fascia, 221B plaque, blue lamp, lightwell railings; bronze statue on a stone plinth at the station entrance | procedural bronze figure (model generator blocked in Free mode) | `src/bakerLandmarks.js` | **done** — the statue is lathe/sphere geometry at 40–48 segments, not a generated mesh |
| P2-5 | Baker Street station interior | The 1863 brick-vault platform, cream tiling with darker arch rings, the restored nameboard and the Sherlock Holmes silhouette tiles on the deep-level platforms | procedural tile and lettering | new `src/bakerStreetHall.js`, `src/interiors.js`, `src/tube.js` | queued — a separate ticket: it needs a platform set and a train connection |
| P2-6 | 309 Regent Street | Pale stone Beaux-Arts frontage with giant first-floor arches and bronze signage; marble foyer, Fyvie Hall oak, the cinema auditorium, the Deep End | procedural marble, terrazzo, oak | new staged zone + `src/westminsterRoom.js` | queued — 1.5 km from Baker Street, so it needs its own staged zone rather than being squeezed into the block |
| P2-7 | 115 New Cavendish + BT Tower | Ribbed precast fins, bronze spandrels, dark tinted ribbon glazing; BT Tower behind as the silhouette anchor | procedural | new staged zone | queued — same staging reason; the BT Tower at 1:1 cannot fit inside the current 260 × 460 m apron without reading at the wrong distance |
| P2-8 | Harrow Hall | Three-storey brick-and-sage-render pavilions around lawns, white steel entrance canopies, purple/blue glazed link, institutional kitchens | procedural brick, render, kitchen kit | new staged zone + `src/interiorKit.js` | queued — Harrow is a separate corridor off the Metropolitan line; adding it inside Wembley Park would be false geography |
| P3-1 | Street life | Dark shopfronts with gilt lettering, A-boards, black lamp standards, post boxes, bus stops (2, 13, 18, 27, 30, 74, 113, 139, 189, 205, 274, 453) | procedural lettering | `src/bakerStreet.js`, `src/furniture.js` | queued — lamp standards and a bus shelter exist; the rest do not |
| P3-2 | Marylebone Circus and blade signage | The crossroads named, with a blade at the Baker Street junction | procedural lettering | `src/bakerLandmarks.js` | **done** |

## Assets

`src/palette.js` holds the reference hex values; `src/bakerLandmarks.js` draws
every sign, the 55 Baker Street wrap and the statue's plinth plaque into canvases
at runtime. The Poly Haven CC0 scans in `assets/textures/wembley/` supply stone,
brick, render, concrete and paving. The close-read asphalt, red/buff brick and
panel diffuse maps now have bundled 2K desktop versions, with full 1K sets kept
for coarse-pointer devices and the companion relief maps kept at 1K.

The 3D-model generator is unavailable while the account is in Free mode, so the
Holmes statue — the one recognisable figure this pass needed — is sculpted from
high-tessellation lathe and sphere geometry instead of a generated mesh. If the
account moves to Premium, a generated `sherlock-holmes-statue` model can replace
it at the same plinth without touching the street.

## Verification checklist for this pass

- Imports: `bakerLandmarks.js` imports only `three`, `./surfaceBoxes.js` and
  `./palette.js`, all of which exist and export what is used. `way.js` imports
  `addBakerLandmarks` and calls it after the Baker Street block.
- Collision: the row pushes `[88, 104, 2482, 2508]`; the statue plinth pushes a
  1.9 m square; the Tussauds ticket window and canopy posts push their own
  blockers. No new blocker touches a route, checkpoint or interior door.
- Nothing new sits inside the walkable bounds except the museum row, and it is
  blocked. Everything south of s = 2690 is view-only, outside `bakerStreetAt()`.
- Materials: every key used (`paving`, `asphalt`, `stone`, `brick-red`,
  `paint`, `paint-matte`, `glass`, `glass-dark`, `window-warm`, `metal-dark`,
  `metal-bright`) is registered in `src/textures.js`.
- Lighting: no new lights. Signs are `MeshBasicMaterial`; the bronze, wrap and
  cap are `MeshStandardMaterial` under the existing sun, hemisphere and
  ambient, so nothing renders black.
- Still to check on device: the museum row's read at street width, whether the
  55 Baker Street cap clears the mansion terrace from the crossing, and the
  statue's silhouette against the station plinth. The preview publisher copies
  the files but does not execute them, so nothing here claims a play check.
