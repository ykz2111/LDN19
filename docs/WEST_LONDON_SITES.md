# West London sites · Northwick Park, Harrow Campus and Heathrow Terminal 5

Checked 31 December 2026 against published references. The game is a compressed
first-person model set in November 2019; facts below separate verified public
information from the estimated playable layout. No photographs, maps or
proprietary artwork are bundled. All geometry, signs and aircraft livery are
original procedural work.

## Northwick Park and Harrow Campus

| Record | Source | Supports | Limits |
| --- | --- | --- | --- |
| Northwick Park station | [Wikipedia: Northwick Park tube station](https://en.wikipedia.org/wiki/Northwick_Park_tube_station); [TfL station page](https://tfl.gov.uk/tube/stop/940GZZLUNKP/northwick-park-underground-station) | Kenton, London Borough of Brent; Metropolitan line, Zone 4; opened 28 June 1923 as Northwick Park and Kenton, renamed 15 March 1937; two platform faces on an island platform; Grade II K8 telephone kiosk (Historic England list 1485378); buses H18 and H19 | Ticket hall, platform canopy and street forecourt dimensions are illustrative; the island-platform kiosk uses the white private Mark 1 documented in [Historic England 1485378](https://historicengland.org.uk/listing/the-list/list-entry/1485378), listed in 2023; exact 2019 paint condition is not established |
| Northwick Park open space | [Wikipedia: Northwick Park](https://en.wikipedia.org/wiki/Northwick_Park); [Brent Council filming record](https://web.archive.org/web/20190608175748/https://www.brent.gov.uk/business/doing-business-with-us/brent-film-locations/find-a-brent-film-location/northwick-park-filming/) | Public park in Brent; playing fields (nine standard pitches, three cricket pitches, two Gaelic football pitches, eight softball areas, two flying areas); brick single-storey pavilion built circa 1950 with hall, sports green and dedicated car park; 9-hole pay-and-use golf course opened 2006 | No surveyed 2019 pitch layout; the pond shown by an earlier build is removed. Two representative football pitches, one cricket square, play and outdoor gym areas, pavilion and car park stand in for the larger grounds |
| Harrow Campus walking route | [University of Westminster: Harrow](https://www.westminster.ac.uk/about-us/visit-us/harrow) | Campus address Watford Road, HA1 3TP; nearest Tube Northwick Park (Metropolitan); local bus routes 182, 483 and N18 at University of Westminster (stop BB) and nearby Northwick Park Hospital | Walking distances are compressed; stop BB shelter and road crossing are modelled to show the route |
| Harrow Campus history and buildings | [AIM25: Harrow College of Higher Education](https://atom.aim25.com/index.php/harrow-college-of-higher-education-and-predecessors-2); [University of Westminster: Harrow](https://www.westminster.ac.uk/about-us/visit-us/harrow); [London Gallery West](https://www.westminster.ac.uk/about-us/visit-us/london-gallery-west) | Site acquired 1936; first building 1954–59, opened 1961; additions in 1970s; merged with PCL in 1990; campus redeveloped and formally opened 1995. Current buildings include The Forum, The Street, A Block (Maria Hewlett Building), E Block (Students' Union), London Gallery West (main gallery just inside reception, plus Project Space), Harrow Library & Student Centre, Harrow refectory, sports hall; campus specialisms include media, film and television, music, fashion and design; Smoke Radio and Smoke TV are based there | The earlier build attributed the site to a Kodak works conversion; Kodak Harrow was at Headstone Drive, Wealdstone, not Watford Road. That attribution is removed. Room dimensions, displays and café layout are estimates; no brand logos are copied |
| Harrow Hall | [University of Westminster: Harrow Hall](https://www.westminster.ac.uk/study/accommodation/harrow-hall) | Low-rise cluster blocks around lawns and shrubbery, each unit with its own front door and lobby; cluster single en-suite rooms (approx. 10.3 m² standard, 16.3 m² large, 19 m² extra large, 21 m² double studios, 15 m² twin/accessible); 24-hour reception/security, laundry (Circuit app), large TV/common room, shared kitchens, bicycle storage and car park | The playable hall interior in `expansionPrecincts.js` remains a three-stop representative lift route (ground reception/laundry/common room, kitchen, study bedroom). Low-rise pavilion shells and grounds are added around it in the west-area site |

## Heathrow Terminal 5

| Record | Source | Supports | Limits |
| --- | --- | --- | --- |
| Terminal 5A | [Wikipedia: Heathrow Terminal 5](https://en.wikipedia.org/wiki/Heathrow_Terminal_5) | Opened 27 March 2008; designed by Rogers Stirk Harbour + Partners (Richard Rogers) with Arup and Mott MacDonald; main building 396 m long, 176 m wide, 40 m tall; four storeys; single-span undulating steel roof in six sections; closed by a 6.5° inward-leaning glazed facade; T5A holds check-in, departure lounge and baggage reclaim | The game compresses the 396 × 176 m hall to roughly 96 m wide and puts arrivals and departures on one walkable deck, labelled Ground Arrivals and Level 3 Departures |
| Frontal building and transport | [Wikipedia: Heathrow Terminal 5](https://en.wikipedia.org/wiki/Heathrow_Terminal_5) | Separate frontal building: bus station and taxi rank at ground level, short-stay car park on levels 1–4 and drop-off on level 5; connected by covered ground walkways and level-5 skybridges; courtyards contain a dancing fountain and a grove of 40 London planes; rail station directly beneath T5A | Walkways, skybridges, decks, fountain, plane grove and roundel pylon are built as compressed scenery; car decks carry representative parked vehicles |
| Departures, check-in, security and gates | [Wikipedia: Heathrow Terminal 5](https://en.wikipedia.org/wiki/Heathrow_Terminal_5) | Departures entered on level 3, airside lounge reached after security; check-in zones A–J; 53 gates numbered A1–A23, B32–B48 and C52–C66, with A4 and A10 as coaching gates; two BA lounge mezzanines (levels 4–5); airport Transit to T5B/T5C | Security is the public boundary in the game: eight lanes, trays and glazed barrier; the airside shops, seating, lounge galleries, Transit well, gate pods and apron are visible beyond the glass but not walkable. Check-in and flight rows are illustrative |
| Airlines and rail at T5 | [Wikipedia: Heathrow Terminal 5 station](https://en.wikipedia.org/wiki/Heathrow_Terminal_5_station) | Terminal 5 is used by British Airways and Iberia (in 2019); shared station beneath the terminal; Piccadilly line platforms 5–6, Heathrow Express terminus (Paddington in about 21 minutes); the Elizabeth line opened in 2022 and is not shown in the 2019 setting | Buses at the T5 bus station: London Buses routes 350, 423, 482, 490 and night route N9 (plus RailAir coaches). Fares, timetable and service frequencies are not simulated |

## Changes made in this pass

- `src/westTrips.js`: rebuilt the Northwick Park park as playing fields,
  cricket square, pavilion, car park, play area, outdoor gym and Brent notice
  board; corrected station interval board, H18/H19 and 182/483/N18 routes,
  added Grade II K8 kiosk, Watford Road crossing and stop BB shelter; removed
  the invented pond, Kodak attribution and unsupported Harrow signage. The
  Harrow Campus now has a full illustrative interior (London Gallery West,
  Harrow Library & Student Centre, Smoke Radio, Smoke TV, The Forum refectory
  with stepped seating, reception and The Street) and low-rise Harrow Hall
  pavilions. Terminal 5 now has the frontal building, fountain courtyard with
  London planes, six-section roof, 6.5°-leaning glazing, Arrivals carousels
  behind a meeting rail, Arrivals café/info/rail stairs, five A–J check-in
  islands, landside shops, security boundary, airside shops/lounges/gates,
  a British Airways long-haul aircraft, jet bridge and ground equipment.
- `src/westDetails.js`: new procedural K8 kiosk, pitch, cricket square,
  playground, outdoor gym, notice board, fountain, leaning glass and airliner
  builders.
- `src/westScenery.js`: added `board()` and `clockFace()` canvas artwork.
- `docs/LONDON_ATLAS.md`: links this record.

All dimensions, room plans and routes remain playable estimates rather than
survey drawings. Physical-device performance, audio and accessibility checks
are outstanding, as noted in the wider project progress record.


## Continuous entry and interior pass

- On the Northwick Park and Heathrow Terminal 5 walks, approach a framed
  entrance, press **F** or tap the door symbol, and **walk** in either direction.
  The same control operates the rail-map versions of the sites (also **C** on
  those maps). The leaves close after the threshold is clear. The control does
  not set position, turn the walker or replace the room. Map travel, station
  returns, transport, optional lifts and older staged street interiors remain
  separate systems.
- The station and pavilion have new forecourt windows and interior fittings.
  The campus now has a continuous entrance screen, gallery, library, media
  studios and Forum entrances, garden outlooks and reception joinery. Walk
  around the right side of the teaching wing for three illustrative Hall
  pavilions: reception/laundry and common room, kitchen/diner, study rooms
  and shower. On the rail map the three levels remain linked by stairs/lift.
- Arrivals and departures each have a sliding entrance and are linked inside
  the hall. The meeting rail and security line are still public boundaries.
  The hall, terminal fittings, access widths, light positions and individual
  window views are original playable interpretations, not a 2019 survey.
- West walks use the actual surrounding geometry, sky and weather through
  single-surface glazing. Selected legacy Wembley rooms instead have a local
  street/skyline model at depth (not the live street simulation). The cluster
  flat's five bedrooms and corner kitchen share that one view.
- Checks: `tools/westWalk.js` exercises walking, obstruction and sightlines in
  the west walk controller; `tools/precincts.test.mjs` covers the rail-map
  doors and `tools/publicAccess.test.mjs` includes a Raffles window ray.
  Runtime verification and device captures pending.
