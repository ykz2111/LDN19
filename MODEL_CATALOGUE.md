# LDN19 | Asset designer’s model catalogue

Start with the walk from Wembley Park through North End Road to Felda and Scape. Check each prop at walking height, in daylight, in rain and after dark in snow. Preserve the 2019 setting where dated evidence exists. Log later reference dates and flag uncertain placement.

**Read each row as a production brief.** Reuse means a procedural builder exists. Upgrade means retain that builder’s gameplay contract while improving its visuals. Create means a new deliverable is requested or proposed. An entry here does not establish that the object is already visible or accessible.

## Skills for the asset designer

Start with the installed threejs-reference-reading skill to extract dimensions and sightlines from references. Use these two installed skills for production. The local files matched the upstream source when checked.

- [threejs-geometry](https://skills.sh/cloudai-x/threejs-skills/threejs-geometry) — 46.4K installs at lookup. Use for profiles, door pivots, custom buffers, instancing, merged street furniture and modular façades.
- [threejs-materials](https://skills.sh/cloudai-x/threejs-skills/threejs-materials) — 48.7K installs at lookup. Use for glass, enamel, wet surfaces, paint, upholstery, normal maps and emission.

Both come from [CloudAI-X/threejs-skills](https://github.com/CloudAI-X/threejs-skills), a community repository with 5,787 stars at lookup. Skills.sh reported passes from Gen Agent Trust Hub, Socket and Snyk for both. Review the current source before installing on another machine. The optional project installation commands are `npx skills add cloudai-x/threejs-skills@threejs-geometry` and `npx skills add cloudai-x/threejs-skills@threejs-materials`.

For imported meshes use the local threejs-asset-pipeline skill to validate glTF and check decoder support. Finish with threejs-visual-validation for matched cameras and web-game-playtest for actual access. Preserve procedural geometry for repeatable structures and small variants.

## First delivery • player interactions

| ID | Action | Model family and individual parts | Placement and acceptance |
|---|---|---|---|
| DOOR-01 | Upgrade | Reversible fire door, leaf, closer, hinges, frame, threshold, lever, lock, fire disc, number plaque | Felda 504 and Raffles 8, rooms A–E. Keep the hallway clear. Closed blocks movement and open allows crossing both ways. |
| DOOR-02 | Upgrade | En-suite door, privacy latch, shower screen and hinge | Bathroom pod. Check the narrowest passage with the door open. |
| DOOR-03 | Upgrade | Flat front door, viewer, illuminated exit sign, reader, intercom | End of hall. Distinguish the return to reception from a bedroom door. |
| DOOR-04 | Upgrade | Glazed lobby sliders, mullions, safety dots, push bars, courtyard gates | Residence thresholds and side entrances. Keep visible and physical openings aligned. |
| DOOR-05 | Reuse | Lift pair, call buttons, floor indicator, turnstile, accessible gate | Station and building cores. Preserve activation distances. |
| PERSON-01 | Upgrade | Adult student, commuter, tourist, teacher, employee, parent, child, dog | Vary height, silhouette, gait, hair and layers. Keep families together. |
| PERSON-02 | Upgrade | Four seated flatmates per cluster, headphones, book, laptop and mug | One each in B–E. Verify chair height, knees, hand placement and clear aisles. A belongs to the player. |
| PERSON-03 | Upgraded | Station staff, steward, reception staff, cleaner, courier and supporters | `src/staffCharacters.js` (`createStaffCharacter`), integrated at Wembley Park, Baker St & Canary Wharf plazas alongside `src/characters.js`. |
| PERSON-04 | Upgraded | Wheelchair user and chair, cane, pushchair, suitcase, umbrella and backpack | `src/staffCharacters.js` (`createWheelchairUser`) & `src/characters.js` beveled backpacks/briefcases/totes/shoes. |

Integration points include [roomKit](src/roomKit.js), [apartmentKit](src/apartmentKit.js), [interiors](src/interiors.js), [characters](src/characters.js) and [population](src/population.js).

## Roads, stations and transport

| ID | Action | Deliverables | Use |
|---|---|---|---|
| CAR-01 | Upgraded | Saloon 4.58 m, hatchback 4.20 m and black cab 4.85 m, matching existing body lengths | `src/traffic.js`: lofted contoured shell, beveled roof/mirrors/lamps/bumpers/handles, tread bump map, chamfered distant LOD, steering/wipers/lights intact. |
| CAR-02 | Create | Estate, compact SUV, panel van, accessible taxi, delivery lorry and refuse truck | Vary paint and loads. Validate turning radius and kerb clearance before spawning. |
| BUS-01 | Upgraded | Red double-decker (New Routemaster), destination display, doors, cab, seats, wipers & deep-dish wheels | `src/busModel.js`: double-deck loft, revolved wheel & lug hubs, tubular mirrors, illuminated cabin decks, chamfered distant LOD. |
| CYCLE-01 | Reuse | Bicycle, rack, shared scooter, handlebars, pedals, brake cables, reflectors | Retain mounting and dismounting clearance in [bicycle](src/bicycle.js) and [scooter](src/scooter.js). |
| RAIL-01 | Upgrade | Jubilee 1996 Stock and Metropolitan S8, cab, inter-car connections, doors, glazing, grab poles, seats and displays | Preserve separate cross-sections and platform alignments in [rollingStock](src/rollingStock.js). |
| RAIL-02 | Upgrade | Rails, sleepers, ballast, cable troughs, signal heads, platform lip, tactile strip and canopy supports | Keep track clearances and train sightlines. |
| TUBE-01 | Upgrade | Wembley Park white turret, canopy, station lettering, railings, flights, landings, bridge entrance and lifts | Compare [station references](WEMBLEY_STATION.md) at the top and bottom of the steps. |
| TUBE-02 | Upgrade | Ticket machine, reader, help point, CCTV, PA speaker, clocks, maps, bins, departure boards and benches | Match [station hall](src/stationHall.js) sound zones and passenger paths. |
| TUBE-03 | Upgrade | Baker Street brick arches, heritage tiles, roof glazing, lamps, stairs and interchange signs | Check both street and platform views. |
| ROAD-01 | Upgrade | Sloping pavement, kerbs, dropped kerbs, drainage grates, inspection covers, tactile paving, yellow lines and crossings | North End Road, Albion Way and Fulton Road. Keep paint on grade. |
| STREET-01 | Upgraded | Lamp columns, banners, wayfinding totems, benches, bins, bollards, traffic lights, cycle stands and planters | `src/furniture.js`, `src/marylebone.js`, `src/regentsPark.js`: revolved bollards & Victorian streetlamps, beveled bench slats, CC0 Poly Haven `streetLamp`/`cafeSet`/`pottedPlant`/`trashCan`. |
| STREET-02 | Upgraded | Red cylindrical pillar post box, collection plate, aperture flap, black plinth | `src/streetProps.js` (`postBoxPrototype`), instanced along Olympic Way, Station forecourt, Engineers Way & Marylebone Rd. |
| STREET-03 | Upgraded | Bus shelter, timetable case, utility cabinets, bins, park furniture & boulders | `src/streetProps.js` (`busShelterPrototype`) & `assets/models/rock_09.glb` / `metal_trash_can.glb`. |

## Buildings and room sets

| ID | Action | Deliverables | Placement |
|---|---|---|---|
| EXT-01 | Upgrade | Cassette panels, bronze podium, recessed corner glazing and stacked sign | Felda, 575 North End Road. Use the dated scheme in [RESIDENCES](RESIDENCES.md). |
| EXT-02 | Upgrade | Scape street glazing, entrance recess, columns and lamps. Raffles brick bays, shopfronts and block doors | Fulton Road and Lakeside Way. Match door coordinates and ground level. |
| FLAT-01 | Upgrade | Bronze en suite, fitted bed, duvet, wardrobe, radiator, desk, chair, task lamp, pinboard, outlets and blinds | Felda and Raffles. Keep five rooms, one connected hall and one shared kitchen per flat. |
| FLAT-02 | Upgrade | Hob, oven, extractor, fridge, labelled cupboards, sink, tap, kettle, crockery, dining chairs, sofa and TV | Shared kitchen and lounge. Check clearance around islands and chairs. |
| FLAT-03 | Reuse | Shower tray, WC, basin, tap, mirror, shelf, towel rail and tile joints | En suites and the single Scape studio type. |
| FLAT-04 | Upgrade | Scape Bronze Studio, private kitchenette, bed, study joinery and bath pod | Standard Studio reference. Bronze is the in-game label. |
| LOBBY-01 | Upgrade | Reception desk, monitors, parcels, access reader, fire point, mat, signs, letter trays and visitor seating | Match each operator’s finishes in [receptionRooms](src/receptionRooms.js). |
| FELDA-01 | Create | Orange post-box bank with individual slots, label holders, lock barrels, dark plinth, postage mural and flags | Felda post room. Use fictional flat numbers. |
| FELDA-02 | Create | Open oak bookcase, inset TV, blue chairs, orange stools, round table, table football, study counter and laundry | [Yugo gallery](https://yugo.com/en-gb/global/united-kingdom/london/felda-house). |
| SCAPE-01 | Create | Black-and-white portal frames, table tennis, red cone shades, globe lamps, cinema screen, projector, acoustic ribs, sofas and beanbags | [Scape gallery](https://www.scape.com/student-accommodation-wembley/). Keep a continuous aisle. |
| RAFFLES-01 | Upgrade | Gym equipment, screening room, laundry machines, games tables, event kitchen and study seats | [Block A](src/rafflesBuilding.js). Verify access from the courtyard. |
| COURT-01 | Upgrade | Ring bench, trees, planting beds, screens, outdoor tables, festoon strings, shelter, paving and drainage | Use separate [courtyard profiles](src/courtyards.js) and test return through each threshold. |
| SHOP-01 | Reuse | Outlet display racks, mannequins, market stalls, food counters, supermarket shelves, baskets and tills | Retail and market interiors. Preserve shop-specific width and signage. |
| PUBLIC-01 | Upgrade | Hotel reception, beds, theatre seating, university studios, lockers, workshop tables and gallery lighting | Validate against existing interior and campus builders. |

## Venues, vegetation and seasons

| ID | Action | Deliverables | Use |
|---|---|---|---|
| WEM-01 | Upgrade | Arch, lattice, cables, sliding roof, bowl, tier seats, screens, turnstiles, pitch markings, goals, nets and corner flags | [Wembley Stadium](src/stadium.js). Test podium, pitch and exit independently. |
| WEM-02 | Upgrade | Arena Square fountains, paving, OVO Arena stepped roof, colonnade, doors and marquee | [West precinct](src/westPrecinct.js). Keep this venue in Wembley. |
| O2-01 | Upgraded | North Greenwich station exits, pedestrian approach, entrance canopy, tent membrane, yellow masts and tension cables | `src/o2Model.js` & `src/venue.js`. Verify travel against [The O2 directions](https://www.theo2.co.uk/visit-us/tube). |
| O2-02 | Create | Entrance hall, concourse, food fronts, portals, arena bowl, rails, seating blocks, floor and stage rig | Provide a route from the entrance to seating and back. |
| GREEN-01 | Upgrade | London planes, birches, evergreen shrubs, tree guards, grilles, fallen leaves and branch variants | Share trunks across seasons. Vary canopy density by season. |
| SNOW-01 | Create | Snow caps, kerb drifts, slush ridges, compacted footsteps, tyre grooves and ice patches | Use masks for thin layers and geometry for silhouette changes. Exclude covered spaces. |
| XMAS-01 | Upgrade | Spans, wing ornaments, lamp stars, wreaths, garlands, trees, window lights and baubles | [Festive](src/festive.js). Verify disabled cost, clearance and evening glow in each district. |

## Delivery and sign-off

1. Record the ID, builder or source file, reference URL, capture date, licence, estimated dimensions, intended camera distance and placement. Keep real photographs out of distributed textures unless cleared.
2. Model in metres, Y up. The game places map coordinates at (x, y, −s). Put static origins at floor contact and moving origins at physical pivots. Name moving parts separately.
3. Supply reusable materials, lower-detail variants for repeated models, simple collision footprints and any required sockets. Preserve local Three.js imports. Check triangle counts, draw calls and texture memory before and after placement.
4. Save matched daylight and evening views, then test rain, snow, touch controls, collision, entry and exit. A model counts as delivered when the player can find it and use its intended interactions.
5. Record the actual builder, test result and screenshot with the asset ID. Keep proposed models marked Create until integration has been checked.
