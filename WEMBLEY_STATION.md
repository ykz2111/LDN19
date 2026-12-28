# Wembley Park station and steps — reference record

The station entrance, covered landing, fan of stairs and white tapered turret are original Three.js geometry. They are interpretive exterior scenery, not a surveyed digital twin; the staircase rise, tread pitch, landing lengths, canopy dimensions and turret position are visual estimates.

## References

- [Wembley Park — Olympic Steps](https://wembleypark.com/olympicsteps/): the modern stadium-side Olympic Steps replaced the older pedway; this is distinct from the station staircase recreated here.
- [Ian Jones, “The steps at Wembley Park”](https://150greatthingsabouttheunderground.com/2012/03/01/2-the-steps-at-wembley-park/): describes the reshaped station staircase as completed in 2007 and notes the brilliant-white conical turret. The page's photographs informed the broad flights, central handrails, canopy and overhead station lettering; no photographs are shipped with the game.
- [TfL archive — Wembley Park station reopening](https://www.tfl.gov.uk/static/corporate/media/newscentre/archive/3670.html): contemporary reference for the station refurbishment.
- [Wikipedia: Wembley Park tube station](https://en.wikipedia.org/wiki/Wembley_Park_tube_station) (consulted **24 December 2026**): six platforms served by the Jubilee and Metropolitan lines; the 2002–06 Tube Lines reconstruction (about £80 million) raised station capacity by **70%** and provided a significantly larger ticket hall, additional footbridges, widened stairs to Olympic Way and **five lifts** for step-free access; event-day entrances and exits were also built; the work was completed in 2006.
- [TfL station information — Wembley Park](https://tfl.gov.uk/tube/stop/940GZZLUWYP/wembley-park-underground-station) and the [Step-free Tube guide](https://content.tfl.gov.uk/step-free-tube-guide-map.pdf): station facilities and step-free access via lifts; **no escalators** are listed at the station. TfL's 2004 and 2006 press releases on the reconstruction programme are cited by the Wikipedia article above and were used for the same facts.
- TfL line and platform data: platform numbering is **1** fast Metropolitan northbound, **2** local Metropolitan northbound, **3** Jubilee northbound, **4** Jubilee southbound, **5** local Metropolitan southbound, **6** fast Metropolitan southbound.

## Representation

The playable approach begins at the raised station landing and descends three shallow stone flights, with two level rest landings and stainless-steel handrails. The first-person ground profile follows the same risers, allowing the player to walk up or down; all dimensions are approximate. The station hall, glazing, canopy and signs use procedural geometry and original canvas artwork.

### Ticket hall, lifts and platforms

The walkable ticket hall, stair and lift throat, platform level and Tube train are a representative reconstruction of late-2019 Wembley Park as a step-free Zone 4 interchange. They are not a measured survey: hall and platform dimensions, machine and gateline counts, ceiling heights, stair runs, platform widths and all sign positions are **playable estimates** unless stated above.

- **Ticket hall:** a large hall with self-service ticket machines, an eight-pedestal gateline with an accessible wide gate, live departure boards, line-coloured wayfinding, London Underground roundel, help point, ATM, benches, posters, a platform directory, stairs down and five lift doors. Prompts direct players to the stairs and lifts rather than escalators.
- **Platforms 1–6** use the numbering above. On the playable southbound island the Jubilee train uses platform 4 and the Metropolitan train uses 5. The outer fast tracks, lift towers and bridge are scenery.
- **No escalators:** the station has stairs and five lifts; an earlier escalator throat in the game was replaced by the stair and lift arrangement in this pass. The hall and platform signage, departure boards and roundels are original canvas artwork, not TfL assets.

## Travelling to Marylebone

The game uses a compressed corridor with two services. The ticket hall map, train diagrams and journey controls share the stops in `src/railPlan.js`. Train movement takes 28 seconds for the three-stop Metropolitan service and 37 seconds for the ten-stop Jubilee service, excluding doors and player-controlled dwell time. These represent approximately 14 and 18½ minutes respectively in the project brief. Trains wait for input at every call.

- Press **T** at Wembley Park or a Baker Street entrance to reach the platform. Walk down the Wembley ticket hall stairs for the same transfer. Press **C** at either endpoint to choose the other line and **T** to board.
- On board, drag to look around and use the walking controls along the aisle. At intermediate stations **T** continues and **C** steps off. On Jubilee-only platforms **C** changes direction. At Finchley Road, use **C** on the island to change trains in the same direction. Both trains are visible here. Compare TfL’s [Jubilee](https://tfl.gov.uk/tube/stop/940GZZLUFYR/finchley-road-underground-station?lineId=jubilee) and [Metropolitan](https://tfl.gov.uk/tube/stop/940GZZLUFYR/finchley-road-underground-station?lineId=metropolitan) platforms. The current station pages inform the staging and do not establish period lettering or the exact 2019 timetable.
- At either end **T** alights on the arrival platform. Board again to return. **X** exits to street level. At Baker Street, **H** visits the vaulted platforms and returns. **X** starts the escalator ascent to the Marylebone Road exit and a second press skips the ride. Touch controls use the train, transfer, landmark and exit icons.
- The [Jubilee route](https://tfl.gov.uk/tube/route/jubilee) calls at Neasden, Dollis Hill, Willesden Green, Kilburn, West Hampstead, Finchley Road, Swiss Cottage and St John's Wood. The Metropolitan calls only at Finchley Road between the two endpoints.

## Timed interchange run

Press **J** or tap **Start interchange run** on either end platform. Choose either train. The clock runs during boarding, travel and station stops. The gold ring marks the next action. The bar under the next stop tracks progress along the current leg.

At Finchley Road, press **C** to step off, **C** again to change lines, then **T** to board. On touchscreens, tap the transfer arrows twice, waiting for the platform between taps, then tap the train. Press **T** to continue at other stops and to step off at the destination. The game saves a personal best for each direction and starting line in this browser when local storage is available.

Continuing past Finchley Road on the same line or reversing ends the attempt. Free travel continues. Press **J** or tap **Cancel run** to cancel. Exiting to the street or teleporting clears the attempt. Start again from either end platform.

## Announcements

Both services use local speech recordings. Jubilee announcements combine a recorded phrase, station name and any interchange or stadium message. The Metropolitan service uses six S8 clips for approaches and arrivals at Wembley Park, Finchley Road and Baker Street. The Wembley Park arrival combines two excerpts from one recording. The boarding warning is shared. The recorded voice is separate from the simulated motor sound.

The onboard displays and journey panel identify the stop even with audio muted. Changing trains, leaving the railway or starting a new announcement cuts off the previous call. See [clip sources and reuse notes](assets/audio/tube/SOURCES.md) for recording credits, edits and unresolved redistribution permissions.

## How the railway is staged

The four-track cutting places the Jubilee on the inner pair. Look west for the Neasden sidings and sheds, and across the other side for the parallel Chiltern alignment. South of Finchley Road, the two routes use separate scenes for the covered Metropolitan section and the ringed Jubilee bores. Only one of those two scenes is visible at a time.

The Metropolitan S8 uses eight cars, a 2.92 m shell, transverse pairs, longitudinal seats, ceiling vents, magenta rails and open gangways. The seven-car Jubilee 1996 Stock has a 2.63 m shell, curved shoulders, blue benches, perch pads and closed bulkheads. An original synthesised traction sound follows the simulated speed. The Jubilee inverter changes bands and the Metropolitan motor varies continuously. Stock dimensions follow the brief. Car lengths, bogies, seat counts, equipment, colours and sound are interpretations.

Baker Street has glazed Metropolitan canopies, bay ends 1 and 4 and through platforms 2 and 3. A separate walkable passage represents the 1863 Fowler vaults, with brick courses, ribs and illuminated lunettes on 5 and 6. The Jubilee arrives on 7 opposite Bakerloo 8 and returns on 10 opposite 9. The deep-level scene uses iron rings, cream and oxblood finishes, an original silhouette frieze and an escalator approach. The game stages the two deep islands side by side and uses a shared exit sequence. Only Jubilee and Metropolitan services are playable. Other lines, terminating bays, depot and lift shafts provide visual context. This is a representative layout for exploration, with schematic spacing and platform assignments outside the main interchanges.
