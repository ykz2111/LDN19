# Implementation map — world fidelity

Step 3 of the Wembley Park & Baker Street brief, built from
`docs/world-audit.md`. Status values: **done** in this pass, **queued** next,
**blocked** on evidence, mode or a staging change.

| ID | Target | Change | Assets needed | Files touched | Verification |
|---|---|---|---|---|---|
| P0-1 | Wembley terrain | Preserve the surveyed station abutment, cutting, Fulton trough, Samovar rise and stadium pit; add a northern Barn Hill skyline backdrop (86 m is official; local placement and rendered rise are estimates) and an estimated Wembley Hill Road ridge, without extending playable streets | none — heightfield + colouring | `src/coords.js`, `src/terrain.js` | implemented — geometry assertions added; visual playthrough pending |
| P0-2 | Wealdstone Brook | Add a channel cut, water strip and brick culvert portals following contemporary OSM topology; width, bed, culvert and local 2019 condition remain unverified estimates. Keep Bridge Road crossable and block the banks | procedural geometry and water material | `src/brook.js`, `src/brookPlan.js`, `src/coords.js`, `src/scenes/BootScene.js`, `src/way.js` | implemented — regression assertions added; tests and visual playthrough pending |
| P0-3 | Olympic Way axial view | Confirm the station → steps → arch sightline from every s along the promenade and remove any planted mass in the axial cone | none | `src/way.js`, `src/vegetation.js` | queued. Check: the arch apex is visible at s = 30, 230 and 480 |
| P0-4 | Marylebone grid | Add one provisional lane curve and mews with walkability/routing, an intermittent buried-Tyburn paving cue, and an estimated Regent's Park rail edge with existing path openings preserved. Keep the current staged block | procedural paving, railings, park rail | `src/bakerPlan.js`, `src/bakerStreet.js`, `src/marylebone.js`, `src/maryleboneGrid.js`, `src/navigation.js`, `src/minimap.js`, `src/regentsPlan.js`, `src/regentsPark.js` | implemented — route/collision assertions added; tests and visual playthrough pending |
| P0-5 | Baker Street south arm | Campus x −76..28, M35 entrance x −24, Baker Street centre x 84. The campus footprint no longer overlaps the road. | none | `src/bakerPlan.js`, `src/bakerStreet.js`, `src/interiors.js` | implemented — current playthrough pending |
| P1-1 | Style families | One colour record of the eight families and the operator accents | none | `src/palette.js` | **done** |
| P1-2 | Faceted office glass | 55 Baker Street's retained slab, wrap and cap, placed beyond the playable edge so it closes the south vista without new collision | procedural canvas wrap | `src/bakerLandmarks.js`, `src/way.js` | **done** — catch: the wrap is a texture on two faces, so it is a 60 m read, not a 15 m one |
| P1-3 | Marylebone Georgian | A three-house row with sashes, stone surrounds, parapet, chimneys and iron railings; museum frontage in the north house | procedural lettering | `src/bakerLandmarks.js` | **done** |
| P1-4 | Portland stone | Nothing to do: Chiltern Court and the station plinth already carry the rusticated base, ashlar shaft and mansard | — | — | **done (pre-existing)** |
| P1-5 | 1960s institutional | M35 teal glazing, bronze louvres and recessed entrance; Ambika P3 ochre stair portal and industrial hall | procedural | `src/westminsterExterior.js`, `src/campus.js`, `src/westminsterRoom.js` | implemented — [campus status and limits](IMPLEMENTATION_PROGRESS.md) |
| P1-6 | Wembley surround | Give the Quintain surround blocks a cream-render / navy-frame family preset instead of the generic district module set | none | `src/buildings.js`, `src/proceduralArchitecture.js` | queued — needs a new module family, then a re-compile check |
| P2-1 | Scape Wembley / Apex House | Machine room, lift overrun and roof plant screen on the 82 m crown (**done**); expressed module joints every 2.8 m still queued. Interior already carries the orange bar, teal lounge, gym and en-suites | none | `src/residences.js` | done for the overrun; joints queued |
| P2-2 | iQ Sterling Court | Blue laser-cut cityscape screens and the glass-and-steel pergola recorded in the iQ exterior photograph, added beside the existing documented canopy, lawn and table tennis | procedural screen pattern | `src/courtyards.js`, `src/raffles.js` | **done** — glass-and-steel pergola over central social tables + perforated blue London/Wembley skyline screens framing the lawn and pergola bays while keeping all four block doors unobstructed |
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
brick, render, concrete and paving. The close-read asphalt, red/buff brick and panel diffuse maps use their 1K
source versions on all devices; the paving scan retains its full 2K PBR set.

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
