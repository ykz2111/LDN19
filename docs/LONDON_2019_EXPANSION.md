# London 2019 · journeys and places

Working record for the November 2019 expansion. **Implemented** means present in the working tree, not playtested. Evidence and outstanding limitations are recorded separately. Update this page alongside changes to routes, doors, destinations or checks.

## Current status · source review

**Six first implementations, nine local maps, no runtime sign-off.** The expansion is committed in `0e38cbd`. GitHub Pages serves the static game from the repository root. The separate FreeMilk preview exceeded its limit (**105.4 MB against 100 MB**). Existing runtime models, textures and sound files have been retained.

| Plan | In the working tree | Still to check or finish |
| --- | --- | --- |
| A · Rail | Station catalogue, 12 service patterns, through-running T4, route selector, original Finchley shortcut, active-line captions | Full door cycles, every interchange, reboarding, return journeys and original Tube challenges |
| B · Northwick Park | Avenue, ticket hall, campus public rooms, quad, park, brook and pavilion | Scale differs from modern walking distances; verify doors, gates, sightlines and district returns |
| F · Harrow Hall | Reception, laundry, common room, two linked stairs, lift, diner and representative en-suite | Check floor transitions and layout in daylight and after dark; no bespoke laundry recording |
| D · Regent Street | Oxford Circus, curved approach, 309, hall, auditorium, cafés and basement | Test cinema aisle, stair, lift, street return and rain |
| E · Cavendish | Great Portland Street, 115, library deck, The Hive, tower and clinic exterior | Check tower visibility from both approaches and return to Baker Street |
| C · Airport | Paddington, two interim street landings, all four landside terminals and rail transfers | Walk the four halls; profile T2/T3 and T5; independent T2/T3 detail streaming is outstanding |
| G · Harrow-on-the-Hill | Metropolitan terminus exit, 1938–48 brick booking hall, Harrow Bus Station (`182` / `140`), College Road, St Anns Road, Katie’s Statue & St Anns atrium ([HARROW_ON_THE_HILL.md](HARROW_ON_THE_HILL.md)) | Precinct build & route/disposal verification in `src/harrowOnTheHill.js` |
| H · Southall | TfL Rail brick road-bridge exit (`SOUTHALL · ਸਾਊਥਾਲ`), Bus `482` stand on The Green, 1937 Grade II Himalaya Palace bazaar, King Street parade & 1587 Manor House Green ([SOUTHALL.md](SOUTHALL.md)) | Precinct build & route/disposal verification in `src/southallPrecinct.js` |

**Checks:** route, station, walking and disposal test cases written; not executed on this working copy. The prior published game and checks on earlier commits cannot validate these changes. Phone and desktop playthroughs, frame budgets and sustained memory measurements are outstanding.

**Deployment and verification:** check the [GitHub runs](https://github.com/ykz2111/LDN19/actions) for the published revision. A successful Pages deployment does not run the gameplay tests. The earlier `46b8763` deployment succeeded while the separate `verify` job was billing-blocked; neither result covers the expansion.

## Starting point of this pass

The interrupted implementation left a platform list, rolling-stock integration, a first station kit and seven precinct shells. They were not a working network: the first two services repeatedly selected each other, the Jubilee included other lines' stops, some deep platforms had a wall on the boarding side, the T4 loop was disconnected, signs were attached to the wrong render group and the Harrow Hall footprint overlapped the play area. `tools/expansion.test.mjs` now captures route and interchange expectations. No test result is implied by adding a check.

## Place and date conventions

- Stations are linked by actual calls, not by walking between isolated maps. Running times and district footprints are compressed. Local distances on a scene map are game metres, not journey-planner promises.
- Current Apple Maps point checks for orientation: Oxford Circus (51.5153056, −0.1419162) to 309 Regent Street (51.5169017, −0.1431388) is roughly 197 m direct, north-west; 115 New Cavendish Street (51.5207421, −0.1399966) to BT Tower (51.5214803, −0.1388515) is about 79 m east and 82 m north, bearing 044°. The tower is an exterior marker, not a public visit.
- Current walking estimates: Northwick Park station to Westminster Harrow campus 576 m / 7 min; campus to The Fairway pavilion 1,591 m / 20 min via Carlton Avenue West. The latter is a road detour, **not** a measurement of Pryors Path. These are modern cross-checks, not claims about 2019 entrances.
- University and airport interiors are representative, not survey drawings. No films, real flight data, airside access, new Elizabeth line, post-2019 regeneration or occupied private flats are implied.

## Development log

1. Resumed in-place from the uncommitted expansion. Kept the original public platform aliases and the zero-build runtime. Added the route regression suite; execution pending.


2. Separated Jubilee's original 20 calls and PA bank from the new platform catalogue. Added service-specific running order, direction, timing and fares. Added tests for walkable destinations, connected landings, stair barriers and repeated release of signs and instance buffers. Checks are not yet run.

## A · Service guide

- Wembley Park ↔ North Greenwich remains Jubilee. The original Metropolitan short working still runs Wembley Park ↔ Finchley Road ↔ Baker Street. The all-stations extension goes north via Preston Road and Northwick Park to Harrow-on-the-Hill; the fast working runs straight from Wembley to Harrow. Use **all stations** for Harrow campus. Great Portland Street is a separate eastbound service at Baker Street.
- Bakerloo links Paddington, Edgware Road, Marylebone, Baker Street, Regent’s Park and Oxford Circus. The extra three calls north of Baker Street let a London passenger reach Paddington without fast travel. Regent’s Park station is platform-only; it is not a second exit to the existing park district.
- Change from Jubilee at Green Park for Piccadilly. Both westbound services call at Hyde Park Corner, Knightsbridge, South Kensington, Gloucester Road, Earl’s Court, Barons Court, Hammersmith, Acton Town, South Ealing, Northfields, Boston Manor, Osterley, Hounslow East, Hounslow Central, Hounslow West and Hatton Cross. This is the daytime pattern, without an early/late Turnham Green call.
- Choose Terminal 5 via Terminals 2 & 3 or the one-way Terminal 4 train. The latter runs Hatton Cross → T4 → T2 & 3 → Hatton Cross, then returns to Green Park. Take the shuttle, not the loop in reverse, from Central to T4.
- Paddington also has Heathrow Express via Central to T5 and TfL Rail local workings to Central and T4. Local calls: Acton Main Line, Ealing Broadway, West Ealing, Hanwell, Southall and Hayes & Harlington. Train transfers between terminals are marked free; Underground legs are marked Tube fare. These are service labels, not a balance or ticket purchase simulation. Frequencies are indicative; departures remain player-controlled.


### Implementation notes · rail and district loading

Station records group platform ids, metadata, street exits and per-service chainage. The original Tube hall and spoken clips still use the Jubilee-only list. New stops use captions. The new island kit draws only stations near the active train; the fast working can pass a platform without a stop. The shared carriage meshes are illustrative: the named stock in the service display is not a fleet of new 2019 rolling-stock models.

District coordinates and pins live in the precinct plan. The street frame is local, with a different staged origin for each visitable area. The scene keeps one active precinct. Its signs, private materials, geometry and instance buffers are released on return to the platforms. T2/T3 share a single walkable scene and unload together; T4 and T5 are separate stops. The map uses the same clearance rectangles as walking, not a second hand-drawn path network.


## Controls and access

1. Enter a station as before. On a connecting platform choose the **route symbol** or **L**. Each row gives the platform number, direction or service, destination and next stop. Choose a row to stand on that platform. On the existing shared islands **C** remains the quick Jubilee/Metropolitan swap, including the timed challenge. **R** changes direction where a reverse train can depart.
2. **T** boards and continues. At intermediate calls **C** alights; at a terminus **T** alights. Stay on the platform to change train or reboard. **X** only appears at a street exit. New stations without an exit are intentionally platform-only.
3. In a new district use the **map symbol** or **M**. Match the numbered points to the list and choose a destination. The amber mark is your position; the displayed distance follows a walkable path. Arrival is recorded for the current session. Walk with the stick or WASD, turn by dragging, sprint with the lightning button or Shift. Near a lift use **C**. **T** returns to the station from anywhere in the district. **G** is still the separate optional fast-travel directory. Selecting a local map point does not teleport you.
4. Touch or click rows, or use the arrow keys and Enter. Close the list with the cross or Escape.


## B · Northwick Park, Harrow campus and the park

**Implemented in the working tree.** Metropolitan all-stations → Northwick Park → Northwick Avenue ticket hall. The island has the K8 beside the stair. Head forward to Watford Road and right to The Forum; go around to the quad, London Gallery West and the library reading room. The Students’ Union, A Block and sports hall frame the campus. Hospital and ridge masses are scenery. The station-to-gate walk is deliberately compressed, not a reconstruction of every street in the modern directions.

Pryors Path runs towards the brick pavilion on The Fairway, with two brook crossings to the west pitches. The field side contains the cricket square, exercise area, play area and parking. The pavilion models a central hall and two changing wings rather than 24 individually furnished rooms. Trees, seats, lighting and sports areas use the local batch kit. Outdoor, student, gallery, library and café sound zones reuse existing recordings. The platform-to-ticket-hall transition uses the station exit action; the island stair is not a continuous surveyed underpass.

## F · Harrow Hall

**Implemented in the working tree.** Stay in the campus district and follow the east side of the quad past the sports hall. The ground-floor entrance opens to reception/security, parcel lockers, laundry and common seating. A central walking lane leads up the two glazed stair links to the shared kitchen/diner (+3 m) and representative study bedroom with en-suite (+6 m). The lift stops cycle through those landings. The three pavilions, window pattern, circulation, room labels and furnishings are estimates. One accessible floor per pavilion is staged along the route, not a complete residence floor plan. Play equipment has its own area clear of the residence.


## D · 309 Regent Street

**Implemented in the working tree.** Baker Street → Regent’s Park → Oxford Circus. The Regent Street axis is rotated into the local forward direction, with a staged bend in the stone terraces. The station landing to 309’s west-side entrance is about 193 game metres. The side-street pin is an approach to Little Titchfield Street, not another campus interior. The foyer links to Fyvie Hall, The Hideaway, Gallery Coffee Shop and the Regent Street Cinema (no film). Use the side stair or lift for The Deep End at −3 m. The floor plan is illustrative.

## E · 115 New Cavendish Street

**Implemented in the working tree.** Choose the City branch at Baker Street. From Great Portland Street the compact street approach leads to the ribbed campus façade and open central door. The Student Centre and The Hive are at ground level. Follow the stair or lift to the library at +3.4 m. Hanson Street Polyclinic and BT Tower are exterior only. The tower is 189 game metres to the mast light, offset (+79, −82) from the campus entrance with positive local s south. The approach is shortened; the tower offset is not. Camera sightlines remain unverified.


## C · Heathrow and Paddington

**Implemented in the working tree.** At Green Park choose a westbound Piccadilly departure. Hammersmith Broadway and Pelham Street at South Kensington are small street landings, not full boroughs. At Paddington, Praed Street leads into the joint station hall and train shed; use the station action and departures board for Bakerloo, Heathrow Express or TfL Rail.

- **Terminals 2 & 3:** a shared station/bus concourse, wayfinding and a central walk to both public halls. Each has its own check-in, flight display and arrivals meeting point. Walk between them without a train.
- **Terminal 5:** one roof span with check-in islands, flight board, two shopfronts and a public arrivals rail. Change at Central for T4.
- **Terminal 4:** its own low hall and check-in. Choose the Piccadilly loop out via Central, or use the TfL Rail local service or free terminal shuttle.

The baggage area is visible behind a continuous non-walkable boundary. Flight rows are fictional. The hall layouts are horizontal, compressed representations rather than a multi-storey reproduction. Aircraft gates and airside are excluded. The game uses existing lighting and ambient zones; a dedicated airport PA and independent streaming of each hall inside the Central stop have not been verified.

## G · Harrow-on-the-Hill

**Documented and wired for build ([HARROW_ON_THE_HILL.md](HARROW_ON_THE_HILL.md)).** Ride either Metropolitan northbound pattern (`metAll` via Northwick Park or `metFast` non-stop from Wembley Park) to its Zone 5 terminus and exit into the 1938–48 elevated brick booking hall on College Road. In keeping with November 2019, the station is stairs-only (TfL’s four step-free lifts opened in March 2022) and the post-2019 sorting-office towers are omitted. Harrow Bus Station stands to the west with routes 182 and 140; St Anns Road runs ahead past Katie’s Statue into a representative ground-floor atrium of St Anns Shopping Centre (`ESTIMATED VISITOR LAYOUT`), with wooded Harrow Hill and St Mary’s spire forming distant southern scenery.

## H · Southall

**Documented and wired for build ([SOUTHALL.md](SOUTHALL.md)).** Take the TfL Rail stopping service from Paddington or Heathrow Central/T4 to Southall and leave through the pre-2021 brick road-bridge booking hall on South Road, carrying Southall’s dual English and Gurmukhi Punjabi signage (`SOUTHALL · ਸਾਊਥਾਲ`; the 2021 glass Elizabeth line forecourt is excluded). Route 482 stands on The Green toward Heathrow Terminal 5, opposite the 1937 Grade II Chinese-pagoda Art Deco façade and representative bazaar hall of The Himalaya Palace, continuing past King Street’s sweet-centre and textile shopfronts to the public green outside the 1587 Grade II* timber-framed Southall Manor House.


## Verification record

- **Source review:** traced legacy station aliases, shared platform choices, direction changes, the T4 through-service, linked exit selection, local collision rectangles and disposal ownership. Thirty-plus new places have walking targets, including the four distinct arrivals points. This review is not an executed test.
- **Automated coverage added, execution pending:** `tools/expansion.test.mjs` follows service legs in both directions, checks intermediate names, one-way options, shared platforms and fares. `tools/precincts.test.mjs` assembles actual Three.js groups, routes every pin, checks vertical links, return lifts, restricted baggage areas and disposal events. Both are included in the repository’s existing unit-test glob.
- **Browser checks added, execution pending:** `tools/verify.mjs` now includes the departure picker, Preston Road reboarding, Northwick Park exit and Hall walking route, Oxford Circus return and the T4 through-service. The harness is separate from preview publishing. No browser captures or frame-time readings were produced.
- **Still required:** play every connection on touch and keyboard, verify island/door alignment and far-end reboarding, walk each campus and terminal route, compare lighting in daylight and after dark, and inspect retained resources over repeated district changes. Treat the maps and service labels as a first implementation until those checks pass.
