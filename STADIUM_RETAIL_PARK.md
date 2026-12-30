# Stadium Retail Park — McDonald's, Lidl, JD Sports and the customer car park

**Early-November 2019 baseline · Wembley Park Drive, HA9 8TS**

The retail park on the west (right-hand) side of Olympic Way, opposite the Novotel, is rebuilt from OpenStreetMap footprints and directory evidence: the stepped single-storey retail shed holding **Lidl** (Unit 3), **JD Sports** (Unit 1B) and **Currys PC World** (Unit 1A), the standalone **McDonald's** with its drive-thru, the **ANPR customer car park**, the service yard, and the **Wembley Park Drive (A4089)** frontage. All geometry, signage and lettering are original procedural work; no photographs, logos or map pixels are redistributed.

## Local coordinates

`x = (−0.27962 − longitude) × 69,202` metres west, `s = (51.56287 − latitude) × 111,258` metres south, renderer `z = −s` (see `src/coords.js`). The site is levelled to `RETAIL_PARK_Y = −0.6` in `terrainY()` so the sheds, car park and drive-thru share one flat deck. Plan values live in `src/retailParkPlan.js`; geometry in `src/retailPark.js`; interiors in `src/retailParkRooms.js`.

## Source register

| Source | Date | What it supports | Confidence |
| --- | --- | --- | --- |
| [OpenStreetMap way 43307317](https://www.openstreetmap.org/way/43307317) (Stadium Retail Park) | surveyed, ODbL | Building outline x≈27–113, s≈165–222, stepped rear edge, height 7 m, 1 level | High for outline; unit splits are estimates |
| [OSM way 1389637151](https://www.openstreetmap.org/way/1389637151) (`amenity=parking`) | surveyed, ODbL | Customer car park wrapping north and east of the shed to Olympic Way (s≈127–223) | High for extent; bay rows are estimates |
| OSM ways 43307310–43307316 (`parking_aisle`) and 43477251 (`drive-through`), 249344519 (`canopy`) | surveyed, ODbL | Car park aisle lines and the one-way McDonald's drive-thru loop; order/payment canopy at the north-west corner | High for alignment; widths and markings estimated |
| [OSM way 249344515](https://www.openstreetmap.org/way/249344515) (McDonald's, 4 Wembley Park Drive) | surveyed, ODbL | McDonald's footprint x≈110–127, s≈126–155; `drive_through=yes`, `indoor_seating=yes`, 24 h opening | High for footprint and uses |
| OSM nodes 305084453 (Lidl), 2456852066 (JD Sports), 305084452 (Currys) | surveyed, ODbL | Tenant positions: Lidl at the west end of the shed, JD Sports central, Currys at the east end | High for position; recent snapshot (2026), assumed to reflect the 2019 split |
| OSM ways 1543018704–1543018706 | surveyed, ODbL | Steps and footway linking Olympic Way to the car park strip at s≈218–224 | High for the link; simplified as a gentle paving junction |
| OSM ways 43307987, 43307988, 326748223–6, 641918250 (Wembley Park Drive, A4089) | surveyed, ODbL | Road corridor from Bridge Road past the site to the west | Medium — compressed to seven centreline points in `src/streets.js` |
| [AllInLondon, Stadium Retail Park directory](https://www.allinlondon.co.uk/directory/retail-parks/126558-stadium-retail-park) | undated; names Maplin, which closed in 2018 | Directory lists **Lidl, Maplin Electronics, Currys, JD Sports and McDonald's** together, placing this mix before 2018 and so supporting the November 2019 tenancy | Medium-high for tenancy; no dated 2019 trading-day confirmation |
| Lidl store finder (lidl.co.uk), Google/Apple local listings for Unit 3, Unit 1B, Unit 1A and 126 Wembley Park Drive | accessed Dec 2026 | Addresses, unit numbers and uses; current listings describe a 90-minute maximum stay ANPR car park | High for addresses; the 90-minute rule is a present-day term, applied as an estimate for 2019 signage |
| Brent planning application 24/1841 (approved 18 Dec 2025) | 2025 | Redevelopment of 1A & 1B Stadium Retail Park proposing demolition of the existing building — confirms the shed is the pre-redevelopment, 2019 state | High for building form |

**Confidence limits.** Footprints, the car park extent and the drive-thru loop come from surveyed map data. Unit frontage splits (Lidl 34.8 m at the west end, JD Sports 20–28 m with the recessed bay at s=167.2, Currys 23 m at the east end), bay rows (three double rows of 2.4 m bays plus the single-loaded east strip — about 115 bays), accessible and parent-and-child bays, kerbs, bollards, trolley shelters, lamp columns, signage wording and all interior layouts are **playable estimates**, not a measured survey. The exact 2019 fascia designs, car park tariff and opening hours are not documented in the sources found and are represented in the style of the period.

## Placement and architecture

- **Shed:** single-storey modern retail-park portals, 6.4 m eaves with a 6.75 m parapet and roof plant, steel-badge cladding over a brick-grey plinth, glazed shopfronts set behind a shallow 2 m display zone, deep fascias carrying the brand signs, roll-shutter service doors at the rear and a fenced service yard off Fulton Road.
- **Shopfronts:** all three units face north across the car park. Lidl has the blue/yellow fascia, trolley bay and promotional board; JD Sports the black/yellow fascia, shoe wall and mannequins; Currys PC World the white/blue electronics fascia with TV wall and white goods. Lettering is painted to canvas at runtime — no brand artwork is copied.
- **McDonald's:** standalone pavilion with charcoal/grey cladding and timber-tone soffit, north-facing glazed dining front with warm interior silhouettes, a pylon sign at the Wembley Park Drive entrance, two menu boards on posts and a canopy over the payment and collection windows on the west elevation, with the one-way lane wrapping the south and west sides.
- **Car park:** marked bays on asphalt, footway of paving flags along the shopfronts, trolley shelters, bins, bollards, lamp columns, ANPR camera masts, an entrance totem and rule boards at the Wembley Park Drive apron.
- **Vibe:** an edge-of-centre low-rise retail enclave in the shadow of the station and the new residential towers — a busy, functional forecourt that contrasts with the copper Novotel opposite. At the golden hour the dark fascias and full-height glazing face the sun, and the lit warm windows carry the evening scene without new real-time lights.

## Interiors

- **Lidl (Unit 3)** — walkable, `representative` ("ESTIMATED STORE LAYOUT"). 30 × 34 m sales floor estimate: entrance lobby with trolley bay and baskets, customer service desk with tobacco shutter, five staffed checkouts, fruit & veg tables, in-store bakery, wall chillers and rear freezer run, six double-sided gondolas (one given to bottles), Middle of Lidl pallets, blue wall band, LED battens and skylight panels.
- **McDonald's** — walkable, `representative` ("ESTIMATED DINING ROOM"). 16 × 20 m estimate: booths, window-side high table, café tables, McCafé counter with pastry case, main service counter with digital menu boards, four self-order kiosks, drinks and condiment station, toilets, and a visible kitchen line behind the counter.
- **JD Sports and Currys PC World** are display-only behind glazing: shoe wall and mannequins; TV wall and white goods. No walk-in room.

## In-game integration

- Doors registered as `shop` destinations (`lidl`, `mcdonalds`) → LocalMap pins and the quick-travel directory ("Supermarket", "Restaurant").
- Street glazing, wall blockers and the `retailParkWalk` predicate (car park, footway, JD recess, drive-thru lane, east strip, Olympic Way link) are wired into `BootScene.allowed`; HUD area label reads "STADIUM RETAIL PARK · HA9 8TS" with place names (Customer car park, Lidl, JD Sports, Currys PC World, McDonald's).
- Walkers and shop-window idlers are added in `src/population.js`; interior activity in `src/roomActivity.js`.
- Wembley Park Drive is added to the `src/streets.js` road list so it carries asphalt, footway walkability, street lamps and LocalMap routing.

## Representation notes

- Wembley Park Drive's centreline is simplified to seven points and its junction with Bridge Road is schematic.
- The service yard, the rear notch of the shed (x 70–78, s 197–216) and the McDonald's forecourt are visual scenery outside the walkable zones.
- No generated 3D models were used: everything is geometry from code, consistent with the other Wembley Park interiors where the model generator is unavailable.
