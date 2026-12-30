# Wembley Park & Baker Street — world audit

Step 1 of the research brief (`Wembley Park & Baker Street — World-Fidelity
Research Guide`). Produced before any change, from the code as it stood, then
annotated with what this pass changed.

The brief's `screenshots/` folder was not copied into the project with the
document, so this audit relies on the written findings plus the project's own
reference records: `RESIDENCES.md`, `INTERIORS.md`, `GRAPHICS.md`,
`WEMBLEY_STATION.md`, `MARKETS.md`, `OUTLET.md`, and the sourced scans in
`assets/textures/wembley/SOURCES.txt`.

## 1.1 How the world is authored

| Question | Answer |
|---|---|
| Authoring | Procedural, all in code. No glTF, no Tiled/JSON map, no tilemap. |
| World assembly | `src/way.js` `build()` calls terrain, stadium, west precinct, district buildings, residences, outlet, hotel front, Olympic 2019 markets, street furniture, then `buildBakerStreetScene()` and now `addBakerLandmarks()`. |
| Buildings | `src/proceduralArchitecture.js` — a mass grammar (podium / shaft / crown tiers), a module registry of façade kits, and `KitMeshWriter` which merges everything by material slot. `archetype` is a coarse preset (`wembley-brick-residential`, `wembley-panel-tower`, `edwardian-mansion`, `classical-portland-station`, `modernist-civic-campus`, `london-terrace`, `industrial-theatre`). |
| Residences | `src/residences.js` extrudes the OSM outlines and paints elevations per side with a small style function (`panel`, `white`, `amber`, `grey`). |
| Baker Street | `src/bakerStreet.js` stages one block at 1:1 scale, s = 2480–2690, on the levelled Zone 1 datum, again through the architecture grammar. |
| Unit scale | 1 unit = 1 metre. `src/coords.js` projects WGS84 to local metres: x west, s south, three.js z = −s. |
| Origin | Wembley Park station stair landing, 51.56287 N, −0.27962 W. |
| Transform | Buildings are placed by centre `(x, s)` plus `ry`, with `groundY` and a foundation skirt from the minimum terrain corner (`minFootprintY`). |
| LOD / instancing | Hero detail is compiled into per-material merged meshes. Street furniture, trees, suburb context, crowds and night lamps are instanced. There is no distance LOD swap: a façade is built once at whatever detail level it was authored at. |

## 1.2 Geography scores

2 = correct, 1 = partial or stylised, 0 = absent or wrong.

| Criterion | Wembley Park | Baker Street / Marylebone |
|---|---|---|
| **Topography** | **1** — `terrainY` preserves the Bridge Road abutment, railway cutting, Fulton trough, Samovar rise and stadium pit, and adds estimated Wembley Hill Road and Barn Hill relief. Barn Hill’s 86 m height is an official fact; its local position and rendered rise are approximate. The northern heightfield is backdrop only and does not extend playable streets. | **1** — the staged block remains levelled to y = 0 on the existing 260 × 460 m apron. The park rail edge is an approximate scenery/collision boundary, not a surveyed fence alignment. |
| **Water / brooks** | **1** — Wealdstone Brook now has an illustrative cut, water strip and Bridge Road culvert. The route follows contemporary OSM topology; its width, bed and culvert details are estimates, not evidence of the November 2019 channel condition. | **1** — the provisional Marylebone Lane and mews are walkable; intermittent slate paving is only a buried-Tyburn cue, not open water or a verified river alignment. |
| **Road hierarchy** | **2** — Bridge Road, North End Road, Albion Way, Fulton Road, Empire Way, Harbutt Road, Humphry Repton Lane, Engineers Way, Exhibition Way, Wembley Park Boulevard, Arena Square, Lakeside Way and the LDO path are all surveyed polylines in `streets.js`; Olympic Way is a bespoke 33 m Ketley promenade with Olympic Steps and Spanish Steps. | **1** — Marylebone Road (A501), the Baker Street cross-arm, one estimated curving Marylebone Lane and a single mews spur; this remains the same staged block, not a continuous London street grid. |
| **Landmarks / skyline** | **2** — stadium bowl on three tiers with the 315 m / 133 m steel arch and forestays, OVO Arena, LDO, BOXPARK and market, Apex House at 82 m, the cream mid-rise Quintain surround. | **1** — Chiltern Court, the station plinth and rounded arches, 35 Marylebone Road, Baker Street terraces. **Missing:** 55 Baker Street, Madame Tussauds, 221B, the Holmes statue, BT Tower toward Cavendish. 55 Baker Street, Tussauds, 221B and the statue were added in this pass. |
| **District grain** | **1** — the masterplan plots, courtyard residences and markets read correctly; the 1930s Metro-land streets survive only as the instanced context ring beyond 560 m, so the west terraces are backdrop, not walkable. | **1** — brick mansion terraces frame one provisional mews and a curving lane; this is still not a full conservation-area fine grain. |
| **Transport** | **2** — Wembley Park ticket hall (machines, gateline, departure boards, five lifts, six numbered platforms), Jubilee/Metropolitan train interiors and the interchange. | **1** — Baker Street station frontage, roundel totem, triple-arched plinth and the crossing to the campus. **No Baker Street platform interior** (1863 brick vault, Sherlock Holmes tiles). |
| **Greenery** | **1** — London plane trees in Silva grilles along the streets, courtyards with planting. **No 7-acre park, no Wembley Lawns, no Barn Hill / Fryent Country Park.** | **1** — plane trees and street trees; an estimated Regent's Park rail edge is now present, but there are no garden squares. |

### Geography findings that are wrong, not merely missing

- **The Baker Street south arm runs into the university.** `BAKER` places the
  campus at x −46..96 (centre 25, width 142) while the south carriageway is
  x 71.8..84.2 for s 2583–2690. `bakerBlocked()` blocks the campus footprint,
  so the roadway between s 2596 and 2658 is both drawn and impassable, and a
  player cannot walk south past the campus on the carriageway. This is the same
  class of massing clash `GRAPHICS.md` records as fixed for Wembley.
- **Sides are mirrored.** Chiltern Court sits at x −36 (east of Baker Street in
  the staged frame) and the Tussauds corner block at x 112 (west), the reverse
  of the real street. The row added this pass (221B at x 88–104) follows the
  staged frame's convention, so it fronts the carriageway correctly in-game but
  is on the mirrored side.
- **The block is compressed.** The real 0.6 mi Baker Street between Regent's
  Park Road and Oxford Street is staged as 210 m of s, and Marylebone Road's
  35 m of development depth stands in for a much deeper plot.

## 1.3 Building style families

| Family (brief §1.3) | In the game | Score | Evidence |
|---|---|---|---|
| 1. Wembley Park modern (cream render, anthracite frames in white reveals, dark base, glazed ground floor) | Felda panel elevation, Scape ivory GRC tower with terracotta wings, Raffles light render over a grey base | **2** | `residences.js` `elevation()` styles `panel` / `white` / `grey`; `RESIDENCES.md` pins Felda to March 2019 grey panels and Scape to Tide's white GRC. |
| 2. Metro-land suburban (1930s terraces, pitched roofs, brick) | Context ring only | **1** | `terrain.js` 190 instanced blocks with hip roofs and a five-colour brick/stucco palette, 560–1420 m out. Not walkable, not a street. |
| 3. Wembley civic and venue | Stadium bowl, arch, OVO Arena, LDO | **2** | `stadium.js`: three raked tiers, elliptical roof ring, 315 m arch with 22° north tilt, forestays, abutments; night arch glow. |
| 4. Marylebone Georgian / Regency mansion blocks | Terraces at both ends of the block; **now** a three-house Georgian row with sashes, surrounds, iron railings, lightwell and parapet | **2** (was 1) | `bakerStreet.js` E/F terraces; `bakerLandmarks.js` §1. |
| 5. Portland-stone Neoclassical (Chiltern Court pattern) | Station block plus Chiltern Court, rusticated podium, ashlar shaft, mansard crown | **2** | `bakerStreet.js` B/C; `edwardian-mansion` + `classical-portland-station` presets, stone podium, `crownSetback` mansard. |
| 6. Edwardian Beaux-Arts institutional (309 Regent Street) | **Absent** | **0** | No Regent Street campus anywhere in the scene. |
| 7. 1960s–70s institutional (35 Marylebone Road; 115 New Cavendish) | Marylebone Campus as a concrete megastructure with escape stairs, covered court and roof rails | **1** | `bakerStreet.js` A. Teal solar glazing and the bronze louvre band are not modelled; Cavendish, its ribbed precast fins and BT Tower are absent. |
| 8. 2000s–2010s faceted office glass (55 Baker Street) | **Now** a backdrop block: pale retained slab ribbons, silver/graphite diagonal-mullion wrap from a canvas, flat-shaded eight-sided crystalline cap | **1** | `bakerLandmarks.js` §3. Simplified; beyond the playable edge, so it closes a vista rather than being walkable. |

### Rooms and interiors (already at the brief's P2 standard)

Felda Bronze Studio and 5-bed en-suite, Scape Standard En-suite and Standard
Studio, Raffles Bronze en-suite, the Felda/Scape/Raffles receptions, all three
courtyards, the station hall and platforms, BOXPARK, the market, Novotel,
Butlers, Sainsbury's Local, four LDO units — all walkable and documented in
`INTERIORS.md`. The brief's room-module kit (§2.6) is effectively implemented as
`interiorKit.js` + `roomKit.js` + `clusterRooms.js`.

## 1.4 Wrong scale / wrong material issues

- Campus overlapping the south arm of Baker Street (above).
- Baker Street's sides mirrored against real geography.
- 221B's townhouse is a compressed 16.4 m four-storey terrace; the real museum
  is a narrow 3-bay Georgian house and the row only needs to read as one.
- 55 Baker Street's faceted wrap is a canvas texture on two faces, not a real
  envelope; it reads correctly at 60 m and above, less so at 15 m.
- Scape Wembley's tower has white ribs every third module but no expressed
  module joints. Its machine room, lift overrun and roof plant screen were
  added in this pass at the crown; the module joints are still queued.
- iQ Sterling Court's courtyard has the documented canopy, lawn and table
  tennis, but not the glass-and-steel pergola with the blue laser-cut
  cityscape screens the iQ exterior photograph shows.
- Felda House's 2019 grey/bronze scheme is retained deliberately; the October
  2026 gold re-clad is correctly excluded.
- Wembley's surround blocks use the district builder's generic module sets
  rather than a cream-render-with-navy-frame family, so they drift toward
  buff brick at a distance.

## 1.5 What this pass changed

1. `src/palette.js` — the eight style families plus operator accents, as one
   colour record, so a family can be corrected once instead of per call site.
2. `src/bakerLandmarks.js` — 221B row with the Sherlock Holmes Museum fascia,
   221B plaque and blue lamp; Madame Tussauds portal, black-and-gold fascia,
   canopy, banners and ticket window; the Holmes statue on its plinth outside
   the station entrance; 55 Baker Street with its retained slab, wrap and
   crystalline cap; a red-brick mansion terrace closing the south vista; the
   Marylebone Circus street blade; pavement and carriageway continuation south
   of the playable edge.
3. `src/way.js` — the landmark layer is built after the Baker Street block and
   contributes its blockers to the shared wall list.
4. `src/residences.js` — Apex House's crown gets its machine room, lift overrun
   and plant screen, so the tower no longer ends on a flat modular slab.
5. `docs/implementation-map.md` — the task map, with what is done and what is
   queued.

Nothing was retagged that already had dated evidence behind it: Felda's grey
panels, Scape's white GRC and Raffles' render are correct as built and are not
"improved" toward the brief's generic Wembley palette.

## 1.6 Current Wembley district visual pass

`src/proceduralArchitecture.js` now has a dedicated contemporary Wembley façade
family: deep reveals, navy-tinted frames, panel spandrels and a dark glazed
podium under a pale cap band. `src/buildings.js` applies it to five selected
Quintain blocks; red- and buff-brick residential groups remain distinct. The
existing shared sun/shadow pipeline, contact shading, night windows and mapped
crowd routes are unchanged. `tools/wembleyGraphics.mjs` covers the family’s
module registration and compiled material output. A live visual capture and
phone performance check are still outstanding.

## 1.7 Baker Street and Marylebone campus pass

`src/westminsterExterior.js` now uses the 1960s campus palette of pale concrete,
teal solar glazing and bronze louvre belts, with a shared restrained Fresnel
sheen on the five upper glass bands. The Portland-stone station/Chiltern Court,
Georgian museum row, brick terraces, Tussauds frontage and 55 Baker Street remain
separate architectural families. `src/publicRooms.js` gives the P1 CAT Lab and
print room, library/quiet and group study, café/common room and seminar bands
named room geometry off the central lift aisle. The existing ground foyer,
Learning Platform, connected 4F/5F studio/gallery and P3 exhibition remain in
place. Official research supports the campus podium and facility character, not
these floor-by-floor layouts: all interior assignments and dimensions are still
playable estimates. The added route/room assertions and a current visual capture
have not been run in this phone-only session.
