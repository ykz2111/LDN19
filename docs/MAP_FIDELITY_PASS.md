# London map fidelity pass

- The local map shows collision-derived building silhouettes, the Regent’s Park outline, a north indicator and a distance scale. Marylebone and Canary Wharf now use equal horizontal and vertical map scale. Wembley adds the retail park, Fulton crossing and Olympic Steps as destinations. The map shows playable geometry and distances, not a survey.
- Olympic Way navigation starts on the public landing rather than inside the ticket hall. Bridge Road side walk lines stop at the raised pavement; barriers show the deck and stair edges. The stadium’s elevated west apron no longer overlaps the Olympic Steps treads. The central lift guideway remains blocked.
- The existing weather volume now samples 32 vertical slices and adds a finer high-cloud component for more variation between clear and covered skies. No new render pass.
- Olympic Way’s original procedural herringbone generates a 4096 × 4096 colour texture when a desktop WebGL device supports it and Cinematic quality was selected before reloading. The normal and roughness data stay smaller. Auto and touch retain the existing resolutions. Existing licensed Poly Haven scans remain in use for other surfaces; no Google Street View imagery was copied or bundled.

## Verification and recommended follow-up

GitHub verification covers stair and pavement heights and the texture quality gate. For visual sign-off, compare clear and overcast across Wembley, Regent’s Park, the river and Canary Wharf, and walk both directions between the Wembley station landing, Fulton Road and both stadium stair lanes on desktop and a physical phone.

Next, collect dated, reusable 2019 references and survey street widths and terrain transitions. Prioritise the Wembley–retail park approach and side streets, then align rendering, walkable floor and routing against a single measured plan per district. Profile texture memory before extending 4K treatment to other surfaces. Measure the physical-device frame budget before increasing cloud detail further.


## Real-world comparison

Use November 2019 for names and public use. Modern TfL station references are useful for relative placement and platform directions, not proof of period entrances, timetables or access arrangements. Distances below are model or projected metres, not GPS walking distances. The corrections use factual references only, not copies of maps or photography.

### Thames Walk and Jubilee line

TfL’s station links give the coordinates below. The simulation keeps Westminster at local (−55, −8) and converts differences with 69,400 m/degree of longitude and 111,250 m/degree of latitude. East is positive in this table and **negative** in the game’s world X. The last column compares the old and new game markers; it does not measure surveyed entrance error.

| TfL station | Reference lat, lon | Old → new (east, south) | Marker moved |
|---|---|---|---:|
| [Westminster](https://tfl.gov.uk/tube/stop/940GZZLUWSM/westminster-underground-station?lineId=jubilee) | 51.501320, −0.124861 | (−55, −8) → unchanged | 0 m |
| [Waterloo](https://tfl.gov.uk/tube/stop/940GZZLUWLO/waterloo-underground-station) | 51.503299, −0.114780 | (415, −290) → (645, −228) | 238 m |
| [Southwark](https://tfl.gov.uk/tube/stop/940GZZLUSWK/southwark-underground-station) | 51.504270, −0.105331 | (1790, −910) → (1300, −336) | 755 m |
| [London Bridge](https://tfl.gov.uk/tube/stop/940GZZLULNB/london-bridge-underground-station?lineId=jubilee) | 51.505721, −0.088873 | (2810, −818) → (2443, −498) | 487 m |

- Waterloo and Southwark previously shared the London Eye and Tate Modern viewpoints. Their entrances are now inland, with named walking connections, street exits and return points. Westminster’s Jubilee eastbound platform is **3**, westbound **4**, not the reverse. Waterloo’s connection list includes Waterloo & City. The Jubilee running times and playable service limits remain compressed.
- The [Shard](https://www.the-shard.com/about/) sat directly across the London Bridge landing. It now stands southeast of the Tube reference, near the station, using [51.5045, −0.0865](https://en.wikipedia.org/wiki/The_Shard) and a 309.6 m top above the model ground. Borough Market and Southwark Cathedral are west of the station. The river bend and street grid remain a schematic interpretation.
- The walk used to jump from Westminster Bridge to Millennium Bridge, and then to London Bridge. It now includes [Waterloo](https://historicengland.org.uk/listing/the-list/list-entry/1275000), [Blackfriars](https://historicengland.org.uk/listing/the-list/list-entry/1064717) and [Southwark](https://historicengland.org.uk/listing/the-list/list-entry/1252452). All three have five spans. London Bridge has three; Millennium Bridge is a narrow pedestrian crossing. See the [City Bridge Foundation](https://www.citybridgefoundation.org.uk/what-we-do/bridges) and [South Bank Book Market](https://www.southbankcentre.co.uk/shopping/south-bank-book-market/). The seven playable crossings are not a complete bridge inventory: rail-only spans and the Golden Jubilee footbridges are omitted. Deck lengths, gradients, market cover and pier positions are estimates.

### Marylebone, Wembley and Canary Wharf

- **Marylebone:** Two scenery layers each built 221B, the Holmes statue and a wax museum entrance. One duplicate row physically covered the mapped west pavement. Keep one of each and place the [former London Planetarium](https://www.londonpicturearchive.org.uk/embed-item?i=105442) on the west, station-facing end of the museum, in [4D cinema use by 2019](https://www.kraftwerk.at/reference/marvel-universe-4d/). Building sizes and queue furniture are estimates.
- **Wembley:** Use [The SSE Arena, Wembley](https://www.theguardian.com/media/2014/apr/10/wembley-arena-renamed-sse) for the period. Correct Currys signage and join the two [Stadium Retail Park](../STADIUM_RETAIL_PARK.md) paths at one point. The old 3.2 m gap exceeded the graph’s 2.4 m join tolerance. Lidl and McDonald’s now return players to the pavement instead of just inside a collision wall. The existing contemporary stadium stairs, restored clock tower and shared scooters are intentional mixed-era features, not period evidence.
- **Canary Wharf:** The old west-side 153 m tower was called 10 Upper Bank Street. [25 Bank Street](https://en.wikipedia.org/wiki/25_Bank_Street) is southwest of One Canada Square and [10 Upper Bank Street](https://en.wikipedia.org/wiki/10_Upper_Bank_Street) is southeast. Correct the names, heights and bearings, keeping the compressed walkable island. Add the western Cabot Square fountain approach, docks and tower footprints to the surface plan. See the [2019 estate map](https://canarywharf.com/wp-content/uploads/2020/05/canary-wharf-arts-culture-art-map-mar-2019.pdf).

### Checks to run

The verification suite includes station offsets, the three new crossings, bridge floor continuity and headroom, tower bearings, the two retail return points and routed walks through the car park. For a visual check, take the Jubilee to Waterloo, walk to the book market, cross Waterloo Bridge and return via Blackfriars. In Marylebone follow the station-to-221B route along the west footway. Exact façades, in-person accessibility and a full city survey remain outside this comparison.
