# London atlas

## World overview · November 2019

Start in [Wembley Park](../worldbuilding/locations/wembley-park.md), walk through Arena Square to the outlet or Quadrant Court, or take the Metropolitan or Jubilee to Baker Street for [Marylebone campus](../worldbuilding/locations/marylebone-campus.md). The Jubilee continues to North Greenwich, with playable street exits at Bond Street, Green Park, Westminster, Waterloo, Southwark, London Bridge, Bermondsey and Canada Water. The older checks below are historical. The [area comparison and corrections](MAP_FIDELITY_PASS.md#real-world-comparison) use TfL station reference points for Westminster, Waterloo, Southwark and London Bridge; the four additional street approaches use TfL StopPoints below. The connecting streets are simplified, not measured station footprints. Canary Wharf has a rail connection at B1 and street level.

[Tesco’s store record](https://www.tesco.com/store-locator/wembley/quadrant-court) distinguishes the Empire Way shop from Wembley Stadium Express. The address is confirmed; the assumed period fit-out, exact threshold, walking distances and historical tenancy dates are not independently verified. Public interiors, stair landings and canopy placement are representative. The arcade display windows do not give access to independent shops; use the four existing outside shop doors.

## Stadium Retail Park · checked 2026-12-29

The retail park on Wembley Park Drive (Lidl Unit 3, JD Sports Unit 1B, Currys PC World Unit 1A, McDonald's and the customer car park) is placed from OpenStreetMap contributors' data under the ODbL — ways 43307317 (shed), 1389637151 (parking), 43307310–43307316 and 43477251 (aisles and drive-thru), 249344515 and 249344519 (McDonald's and canopy), 1543018704–6 (Olympic Way steps) and 43307987 / 43307988 / 326748223–6 / 641918250 (Wembley Park Drive). Converted with `src/coords.js` `toLocal()`; the site is levelled to `RETAIL_PARK_Y`. Unit splits, bay count, markings, signage and the Lidl and McDonald's interiors are estimates. See [STADIUM_RETAIL_PARK.md](../STADIUM_RETAIL_PARK.md) for the source register and confidence notes. No map imagery, photographs or logos are bundled.

## Route checks · 29 December 2026

The [implementation review](IMPLEMENTATION_PROGRESS.md) uses distances from the playable graph. They measure in-game paths and include estimated links to entrances. The plan’s 5% goal requires independent, period-appropriate pedestrian distances.

- Wembley Park station’s Olympic Way door to Raffles House measures 906.17 m through Engineers Way and the western precinct. The plan’s 920 m is provisional. The requested Tesco is **Quadrant Express**. The different Wembley Park Boulevard shop excluded in `src/groceryPlan.js` does not resolve the historical Quadrant Court location. Check the frontage, trading dates and both approaches before placing a new door.
- The Wharf street and B1 maps use different landing positions for the same four entrances. Their 23 m southward offset at street level is an authored approach around the stairwell. The station sign marks a fast-travel connection.

## Phase IV · Thames Walk

Research checked 2026-12-29. External pages supply factual references only. No images, models, map tiles or copyrighted source text were imported. Original procedural geometry, metre scale, approximate positions. The district origin (-11000,6800) is an isolated game anchor at the west end of Westminster Bridge. East decreases x and south increases s. This is not a georeferenced survey. The November 2019 setting retains the former City Hall and the requested restored tower.

- [Parliament](https://www.parliament.uk/globalassets/documents/commons-information-office/Big-Ben.pdf) supports the 12 m square tower and 7 m dials. The brief sets height at 96.3 m. Clock artwork, palace and abbey elevations are illustrative.
- [Tower Bridge](https://www.towerbridge.org.uk/explore-inside) gives 42 m above water and 33.5 m above road for the glass floor. Fixed river datum 0, road at 8.5 m, upper floor at 42 m. The two 4 m galleries, supports, approximate 62 m spacing, engine bays, lift access and road gradients are inferred.
- [London Eye](https://www.londoneye.com/plan-your-visit/information-and-support/faqs/) gives 32 pods and 135 m overall height. [The Shard](https://www.the-shard.com/about/) informs the taper. These are schematic silhouettes.
- The two bank lines, crossings, 5 m quays, market stalls, paths and other volumes are design estimates. Use src/thamesPlan.js to replace estimates with surveyed lines. No 5% distance claim.

### Existing places, second pass

- [BOXPARK](https://www.boxpark.co.uk/venues/wembley/contact), [Troubadour](https://www.troubadourtheatres.com/wembley-park-theatre) and [Novotel](https://all.accor.com/hotel/9389/index.en.shtml) inform updated street prompts. Retained existing door positions. Hotel GPS refers to the property, not the threshold.
- [Brent](https://www.brent.gov.uk/civiccentre) identifies the civic complex. The existing supermarket is on the Exhibition Way side, distinct from the main council entrance. [Felda](https://www.crm-students.com/london/felda-house), [Scape](https://www.scape.com/contact-us/) and the historical Raffles references in RESIDENCES.md inform residence labels. Retained the older residence name.
- TfL lists [Bridge Road](https://tfl.gov.uk/hub/stop/940GZZLUWYP/wembley-park-underground-station) and [Marylebone Road](https://tfl.gov.uk/tube/stop/940GZZLUBST). [The O2](https://www.theo2.co.uk/m/visit-us/maps) confirms Peninsula Square. Address checks do not verify building footprints or station interiors.

## Phase I · Baker Street and the southern park

Checked 2026-12-29. The playable district uses metres with x increasing west and s increasing south. The station retains the existing game's orientation and platform links. The six WGS84 reference points are in [park-anchors.csv](park-anchors.csv). The two way anchors use outline vertices. The optional local reference map was built with interactive-map-builder 0.8.0, no basemap. Its desktop and phone browser tests cover offline search and list selection.

### Architecture and campus evidence · checked 2026-12-29

- [Historic England’s Baker Street Station listing](https://historicengland.org.uk/listing/the-list/list-entry/1239815) identifies the Grade II* main entrance and platforms 1–6, the surviving 1863 Fowler vaults, the 1911–13 Charles W. Clark remodelling, and Portland-stone cladding over a steel frame. It distinguishes the listed station from Chiltern Court above it.
- The [Survey of London, South-East Marylebone, chapter 32](https://www.ucl.ac.uk/bartlett/sites/bartlett/files/chapter32_university_of_westminster.pdf#page=21) describes three educational buildings on a continuous concrete podium about 3 ft above Marylebone Road and credits the GLC Architect’s Department, Education Section, with Ron Ringshall as job architect. The official [Marylebone campus page](https://www.westminster.ac.uk/about-us/visit-us/marylebone) confirms current facilities including Ambika P3, the CAT Lab, café, library, quiet room and Learning Platform. It does not publish a floor-by-floor plan; the playable P1/1F/2F/3F room assignments and all interior dimensions remain estimates.

### Source register and confidence

- [OpenStreetMap contributors](https://www.openstreetmap.org/copyright) © OpenStreetMap contributors. The adapted coordinates in src/regentsPlan.js and the anchor CSV are available under the [Open Database License 1.0](https://opendatacommons.org/licenses/odbl/1-0/). API v0.6 extracts used bounds (-0.1605,51.522,-0.153,51.527) and (-0.163,51.523,-0.149,51.532). High confidence in present-day topology. This is a contemporary snapshot applied to a November 2019 setting.
- The Boating Lake uses way 4082706, the two banks use selected vertices from 4082709 and 4615422, and the gate approach uses 8171853. Clarence Bridge outline 1549583370 spans about 27 m. The 42.6 m playable crossing includes ramp approaches to the bank paths. Local conversion rounds west and south metres from (-0.157,51.5225), using 69,400 and 111,250 metres per degree. Then x = 38 + 0.96 west + 0.28 south and s = 2544 − 0.28 west + 0.96 south, rounded to metres. The existing station exits and southern blocks are retained. The approach is adjusted to meet those pavements.
- [Royal Parks visitor map, August 2024](https://www.royalparks.org.uk/sites/default/files/2024-08/Regents-Park-Map-English.pdf) informed landmark order, lake access and the York Bridge return. [Westminster park management plan](https://www.westminster.gov.uk/media/document/regents-park---management-plan#page=73) identifies the 1885 bridge's stone and lattice construction. [Hurst Peirce + Malcolm](https://hurstpm.net/con-clarencebridge) shows close views of the lattice, supports and painted iron. These are visual references only. Their photos and artwork are excluded from the build.
- Medium confidence in the northern junctions and terrace massing. The museum position is adjusted to the game frontage. Signage, historic shop tenants, architectural details, bed geometry, garden links, rail heights, planting, path widths and deck profiles are illustrative. No surveyed 2019 plans or measured elevation data were available. The park beyond the southern loop is scenery.

### Selected map gaps · provisional placement

- Wembley’s Wealdstone Brook follows contemporary OpenStreetMap way 664042713 (© OpenStreetMap contributors, ODbL). Its local centerline, channel width, bed depth and Bridge Road culvert are illustrative; the OSM snapshot is not November 2019 evidence. Brent Council identifies Barn Hill as reaching 86 m above sea level; the game’s local hill placement and relative rise are approximate. Wembley Hill Road’s ridge height is an estimate.
- The staged Marylebone Lane curve and mews are provisional local inserts, not direct surveyed traces: the researched candidates do not land within the existing block. The Tyburn appears only as intermittent paving inlay and does not represent visible water or a verified alignment. The Regent’s Park rail follows the current staged park boundary and preserves its existing path openings; its exact fence location is estimated.
- These additions do not enlarge the Wembley or Marylebone playable districts or connect them into a continuous London map. The world remains set in November 2019.
- In-game graph lengths from the main and side entrances to Clarence Gate are 354.78 m and 282.78 m. The main entrance to the far landing is 470.27 m. All are within 2% of the supplied provisional 354, 278 and 464 m values. This checks the design targets only. Independent route surveying remains open.

## Canary Wharf in November 2019

The [March 2019 estate art map](https://canarywharf.com/wp-content/uploads/2020/05/canary-wharf-arts-culture-art-map-mar-2019.pdf) identifies the parks, plazas, malls and public art, including the six clocks in Reuters Plaza. Copyright Canary Wharf Group 2019. Consulted as a reference only. The game contains original procedural geometry and signs. No map artwork is bundled.

The estate is a compressed local model. Positive x points west and positive s points south. One Canada Square is centred on (0, 3995) with a nominal 235 m height including its pyramid. The neighbouring towers, bridge, dock edges, clock faces, vegetation, station ribs, shopping passages and lift locations are illustrative. Landmark identities have higher confidence than footprints, facade detail and route lengths. No survey calibration or 5% distance claim. The B1 deck is 5 m below street level. The Jubilee connection represents 2019 service by fast travel. No Elizabeth line service is offered.

### Wharf photographic reference and reuse register · checked 2026-12-29

These external photographs document pedestrian perspectives. Existing project PNGs are game captures for regression comparisons. No source pixels are shipped. Dates below are the Commons file dates for the photographs. Eye heights are uncalibrated. Dimensions are low-confidence modelling estimates using a standing adult of about 1.7 m or a door head of about 2.2 m for scale.

| View and source | Date and credit | Photo reuse licence | Inference for modelling |
| --- | --- | --- | --- |
| [Canopy front](https://commons.wikimedia.org/wiki/File:Canary_Wharf_Station_Entrance.jpg) | 2012-01-14 Garry Knight | [CC BY-SA 2.0](https://creativecommons.org/licenses/by-sa/2.0/) | Arch crown roughly 6–8 m above plaza. Keep the sign below the clear ribs. |
| [Canopy side, left of clock line](https://commons.wikimedia.org/wiki/File:Reuters_Plaza,_Canary_Wharf_clocks_2024-10-03.jpg) and [west end oblique](https://commons.wikimedia.org/wiki/File:Entrance,_Canary_Wharf_tube_station_-_geograph.org.uk_-_572011.jpg) | 2024-10-03 Matt Brown and 2007-05-14 Oxyman / Geograph | [CC BY 2.0](https://creativecommons.org/licenses/by/2.0/) and [CC BY-SA 2.0](https://creativecommons.org/licenses/by-sa/2.0/) respectively | Allow roughly 0.3–0.6 m for the visible metal edge. Planting obscures the footing. |
| [One Canada Square glazed base](https://commons.wikimedia.org/wiki/File:One_Canada_Square_foyer.jpg) | 2019-07-04 JRennocks | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) | About 5–7 m between column centres. Glazing sits behind the columns. |
| [Reuters Plaza clock line](https://commons.wikimedia.org/wiki/File:Reuters_Plaza,_Canary_Wharf_clocks_2024-10-03.jpg) | 2024-10-03 Matt Brown | [CC BY 2.0](https://creativecommons.org/licenses/by/2.0/) | Roughly 0.8–1.2 m dial diameter. Use the 2019 estate map for placement. |
| [Lower escalator landing](https://commons.wikimedia.org/wiki/File:Escalators_at_Canary_Wharf_tube_station.jpg) | 2002-07-07 Ian Mockford / Geograph per catalogue, EXIF says 2005-07-21 | [CC BY-SA 2.0](https://creativecommons.org/licenses/by-sa/2.0/) | Allow 1.3–1.6 m per lane including balustrades. Date uncertain. |
| [Shop threshold](https://commons.wikimedia.org/wiki/File:Amazon_Fresh_Exterior,_Canary_Wharf.jpg) | 2021-08-22 © Y.ssk / Wikimedia Commons | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) | Approximate 2–3 m entrance with recessed glass. Exterior analogue only for the B1 florist. |

For photo reuse retain attribution, source and licence links, indicate changes and observe share-alike where applicable. Later images inform proportions only. They provide no evidence for 2019 tenants or permission to reuse branding.


## Jubilee street approaches

Checked 30 December 2026. The four Jubilee street approaches are documented in the dated, confidence-rated [London reference pack](LONDON_REFERENCE_PACK.md). [TfL Unified API StopPoint references](https://api.tfl.gov.uk/StopPoint/940GZZLUBND,940GZZLUGPK,940GZZLUBMY,940GZZLUCWR) now supply the station children and Underground entrance coordinates: Bond Street station child (51.514304, −0.149723), Green Park (51.506947, −0.142787), Bermondsey entrance 4900ZZLUBMY1 (51.49814, −0.06363) and Canada Water entrance 4900CNDAW1 (51.49806, −0.0499). The two 2022 Elizabeth line entrances at Bond Street (4900BONDST0/1) are recorded but excluded from the November 2019 depiction.

Street centrelines and building footprints follow the OpenStreetMap snapshot of 30 December 2026 (ODbL): Oxford Street, New Bond Street, Old Bond Street, Piccadilly, St James's Street, James's Park and Storey's Gate, Tower Bridge Road, Jamaica Road and Lower Road/Moodkee Street to Canada Water. Supported buildings are limited to those the records establish: the Ritz (Grade II*), Royal Academy / Burlington House (Grade II*), Burlington Arcade (Grade II), Fortnum & Mason, St James's Church (Grade I), Handel & Hendrix House (Grade I), Green Park and St James's Park (registered), Southwark Park (registered Grade II), Canada Water Library (built 2011) and the Canada Water bus station. Burlington Arcade is a walk-through covered corridor; the library, Royal Academy and St James's Church have representative, estimated public interiors. Current LDO and OVO pages remain context only and are not proof of 2019 tenancy or layout. The 2020 hybrid permission (18/AP/1604) and the 2021 Canada Water Dockside permission (21/AP/2655) post-date November 2019 and are not depicted as built. Everything else in these blocks is illustrative estimate massing.

Walkability is checked by `tools/thames.mjs` (continuous floor, stops, headroom raycasts) and `tools/approachDistricts.test.mjs` (footprints, entrances, interiors and evidence links). These checks validate the game’s simplified routes, not surveyed street geometry. The 30 December run also passed `tools/tube.mjs`, 88/88 unit tests and the full browser verifier with `--journey` (113 checks, 1 existing wall-overlap warning, 0 failures), covering both directions, `nearbyStation`, station exit/re-entry and both Finchley Road transfers; a reduced runtime/journey recheck after the approach edits reported 113 passes, and `tools/thames.mjs` sampled 155,786 floor points both ways (4,165.2 m).

### Evidence limits · November 2019 reconstruction

| Record | Confidence and permitted inference |
|---|---|
| TfL StopPoints above, live / undated | High for current station children, entrance coordinates and bus station position. Individual entrance status in 2019 is not dated. |
| Canary Wharf art map, March 2019 | High for period plaza relationships, not underground dimensions. |
| Westminster facilities, LDO directory and Arena visitor guides, current | Medium for public functions; no proof of 2019 tenancy, branding or circulation. Campus 1–3, outlet terraces, arena and cinema are representative estimated layouts; access/return tests passed, while visual, accessibility and period accuracy remain unverified. Cinema visit only, no film; the Level 4 lobby, box office and concessions are representative estimates. |
| Southwark Canada Water library plans, 2007–2017 | High for permission history, front/rear entrances and 2011 opening; plan dimensions are not surveyed into the game. |
| Canada Water masterplan records, 2018–2023 | Excluded as evidence of built 2019 fabric. Jamaica Road, Moodkee Street and Surrey Quays Road forecourts remain illustrative, as do the West End foreground blocks. |

Use factual relationships only; no licence to reproduce drawings, photographs or recordings is inferred. The NPC manifest documents generation provenance, not independent distribution clearance.

## West London sites · checked 31 December 2026

[Northwick Park, Harrow Campus, Harrow Hall and Heathrow Terminal 5](WEST_LONDON_SITES.md) records the published references used for the west-area rebuild: Northwick Park station (1923/1937, Brent, H18/H19, listed K8 kiosk), the Brent playing-field park (1950 pavilion, no pond), Harrow Campus (redeveloped 1995, not the Kodak works; stop BB routes 182/483/N18; The Street, Gallery West, Harrow Library, Smoke Radio/TV, The Forum), Harrow Hall cluster accommodation and Terminal 5 (six-section roof, 6.5° glazing, frontal building, fountain courtyard and 40 London planes, ground Arrivals, level-3 Departures, zones A–J, security boundary, gates A1–A23, BA/Iberia, Piccadilly line and Heathrow Express). All playable geometry and signs are original procedural work; room plans, dimensions and service frequencies remain estimates.



See the [five-district fidelity register](DISTRICT_FIDELITY.md) for the Northwick kiosk correction, street and station treatments, restored clock interpretation and verification limits.
