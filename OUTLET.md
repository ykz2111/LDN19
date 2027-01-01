# London Designer Outlet — late-2019 first row record

The outlet is a playable, representative reconstruction of the strip of shops and dining units met at the eastern entrance in late 2019. It is not a measured copy of London Designer Outlet: the 2019 sources below establish the brands, unit numbers and the order of the arrival frontage, but no dimensioned unit plans, sections or strip-out drawings were found. Every size, storefront bay, entrance width, interior layout and finish in the game is a labelled estimate.

## Sources consulted

- **Archived store directory, 12 December 2019.** [London Designer Outlet — Stores](https://web.archive.org/web/20191212150538/https://www.londondesigneroutlet.com/stores/). Used its SHOP and EAT category lists: Wagamama, Prezzo, GAP Outlet and Treatz are all listed as open in late 2019. The same archive's [Restaurant category page (July 2019)](https://web.archive.org/web/20190716232750/https://www.londondesigneroutlet.com/stores-category/restaurant/) and [Café category page (July 2019)](https://web.archive.org/web/20190716233013/https://www.londondesigneroutlet.com/stores-category/cafe/) confirm the food and drink categories. Individual store slugs were checked in the Internet Archive's index of 2019 captures (`wagamama`, `prezzo`, `gap-outlet`, `treatz`, `cabana`, `pizza-express`, `frankie-bennys`, and others).
- **Archived Centre Map page, 17 November 2019.** [Centre Map for London Designer Outlet](https://web.archive.org/web/20191117114706/https://www.londondesigneroutlet.com/visit/centre-map/) links the centre's July 2019 site guide: [LDO Site Guide, July 2019 (PDF)](https://web.archive.org/web/20190916141741id_/https://www.realm-village-outlets.co.uk/londondesigneroutlet/wp-content/uploads/sites/19/2019/07/LDO-Site-Guide-July-2019.pdf). The guide's store directory gives **Wagamama 104**, **Prezzo 66**, **GAP Outlet 80**, **Treatz 5a** and **Cabana 67a**, and its four-level plans show the centre is split over Ground, Level One, Level Two and Level Four (Cineworld).
- **Frontage photograph, 19 June 2019.** CastleCapt, [London Designer Outlet eastern entrance.jpg](https://commons.wikimedia.org/wiki/File:London_Designer_Outlet_eastern_entrance.jpg), Wikimedia Commons, CC BY-SA 4.0. It shows the eastern entrance on Wembley Park Boulevard: vertical **Wagamama** and **Prezzo** signs stacked on the tower to the left of the entrance, the centre's projecting canopy and **LONDON DESIGNER OUTLET** lettering over the doors, **GAP** on the right-hand shopfront, **CABANA RIO STREET FOOD** on the first-floor terrace above the entrance, and **Treatz** at the far right edge. Red "SALE UP TO 50% OFF" window posters are visible in the GAP windows. The photograph was used as reference only; no pixels are shipped as textures.
- **Location context.** [Wikipedia: London Designer Outlet](https://en.wikipedia.org/wiki/London_Designer_Outlet) (opened 24 October 2013; semi-outdoor; on Wembley Park Boulevard beside Wembley Stadium) and [OpenStreetMap way 45442923](https://www.openstreetmap.org/way/45442923) (© OpenStreetMap contributors, ODbL 1.0) for the retail site's position and the HA9 0FD address. The game's street grid is compressed and simplified (see `RESIDENCES.md`); the outlet is placed against the game's own Lakeside Way / Wembley Park Boulevard geometry rather than at a surveyed position.

## The modelled first row

Order as the player meets the row walking along Lakeside Way from the Wembley Park Boulevard junction (east to west in the game's local x axis). The order comes from the June 2019 photograph's left-to-right sequence, mirrored onto the game's frontage so the entrance canopy sits between Prezzo and GAP as in the photograph.

| Unit | Brand | Site-guide unit | Kind | Late-2019 evidence | Scaled door opening (estimate) |
| --- | --- | --- | --- | --- | --- |
| `outlet-wagamama` | Wagamama | 104 | Dining | Dec 2019 directory; July 2019 restaurant category; June 2019 tower sign | 2.4 m |
| `outlet-prezzo` | Prezzo | 66 | Dining | Dec 2019 directory; June 2019 tower sign | 2.0 m |
| — | London Designer Outlet entrance | — | Portal (closed) | June 2019 canopy and fascia lettering | 5.4 m wide portal, modelled closed |
| `outlet-gap` | GAP Outlet | 80 | Shop | Dec 2019 directory; June 2019 GAP sign and sale posters | 3.0 m |
| `outlet-treatz` | Treatz | 5a | Dessert café | Dec 2019 directory; June 2019 edge sign | 2.0 m |

**Upper terrace:** Cabana (unit 67a) appears in the site guide and above the entrance in the June 2019 photograph. Its exterior terrace parasols, tables, planters, skybridge and glazed lift core appear above the boulevard entrance, and a representative walkable **Cabana Rio Street Food · Unit 67a** restaurant & boulevard-overlook interior opens off Level 2 (`outlet-dining`) via the main LDO lifts and escalators.

**Connection:** the `London Designer Outlet` pedestrian path leaves Lakeside Way at the Wembley Park Boulevard junction and runs along the frontage (`src/outletPlan.js`, consumed by `src/streets.js` and the map router). The row occupies the block at x 182–252, s 588–600, facing the forecourt. An arrival totem at the forecourt's eastern end lists the four walkable units. The generic street frontage that previously stood on this parcel was removed; the neighbouring return block now starts behind the outlet at s 600 so the two do not overlap.

## Confirmed, inferred and unknown

| Item | Status | Basis |
| --- | --- | --- |
| Brand presence in late 2019 (Wagamama, Prezzo, GAP Outlet, Treatz; Cabana above) | Confirmed | 12 December 2019 directory and 19 June 2019 photograph |
| Unit numbers 104, 66, 80, 5a, 67a | Confirmed as printed | July 2019 site guide store directory |
| Entrance row order relative to the centre entrance | Confirmed broadly | June 2019 photograph |
| Frontage span, block depth, storey heights, tower height (27 m) | **Estimated** | Fitted to the game's street scale; no elevation or survey used |
| Storefront bay divisions, fascia sizes, door widths (2.0–3.0 m; portal 5.4 m) | **Estimated** | Scaled proportionally from the photograph's frontage composition |
| Unit floor areas and interior envelopes (e.g. Wagamama 12.6 × 9.6 m) | **Unknown — estimated envelope** | No dimensioned 2019 unit plan located; labelled "Est." in the room HUD |
| Interior layouts and fit-outs (tables, kitchens, rails, fitting rooms, counters) | **Inferred / illustrative** — detailed fit-out pass, 24 Dec 2026 | Brand-appropriate arrangements, not taken from measured plans or dated interior photographs. Wagamama has an open kitchen, pass and canteen benches; Prezzo a bar, back bar, copper pizza oven, banquette and tables; GAP Outlet fitting rooms, denim tables, wall rails, mannequins and a cash wrap; Treatz a gelato freezer, dessert counter, milkshake bar and booths. |
| Position of the units within the centre's multi-level plan | **Simplified** | The site guide shows the centre over several levels; the game models one continuous row at the boulevard entrance |
| Finishes, signage typefaces and colours | **Approximation** | Original procedural canvas lettering in the brands' familiar palettes; no logo files copied or redistributed |
| Later changes to the centre or its tenants after 2019 | Excluded | Only late-2019 sources are used for the row |

## In-game labelling

- The HUD location bar reads **LONDON DESIGNER OUTLET · 2019** on the forecourt.
- Inside each unit the bar reads **LONDON DESIGNER OUTLET · EST.**, the unit name, and its estimated interior size marked inferred, e.g. `Est. 12.6 × 9.6 m · inferred`.
- The arrival totem reads **2019 ROW · EST. DIMENSIONS**.
- Every unit's door prompt shows its site-guide unit number (for example "GAP Outlet · Unit 80").
- The local map carries one destination marker per unit (small purple markers) and routes to each door along the streets. Destination keys are 1–9, then 0 for the tenth.

The hulls, signage, forecourt, totem and interior fixtures are original Three.js geometry and canvas artwork authored for this game. Brand names and trade marks belong to their respective owners; their use here is descriptive of the 2019 directory only and implies no endorsement.
