# LDN19 · London Walk & Graphics Engine (Release 1.5)

**[Play London 1.5 on GitHub Pages](https://ykz2111.github.io/LDN19/)** · [Releases](https://github.com/ykz2111/LDN19/releases) · [Patch notes](docs/releases/1.5.md)

London 1.5 lights the Harrow, Southall and other outdoor street-exit precincts with the same sun, cascaded shadows, bounce light and evening lanterns as Olympic Way. Covered halls keep their own lamps.

Interactive zero-build Three.js (`0.188.0`) first-person London world set in **November 2019**, spanning **Wembley Park**, **Baker Street & Marylebone**, **University of Westminster (35 Marylebone Rd & Harrow)**, **Regent’s Park**, **Oxford Circus & Regent Street**, **Thames Walk**, **Canary Wharf (Reuters Plaza & Jubilee Place B1)**, **The O2 (North Greenwich)**, **Heathrow**, and the **Metropolitan, Jubilee, Bakerloo & Piccadilly Tube lines**.

Runs directly over static HTTP with locally vendored Three.js modules, KTX2/Meshopt asset decoders, CC0 Poly Haven scans/models, self-hosted British wayfinding & display typography (`Cabin` and `Cormorant Garamond`), instanced London heritage street furniture (Sir Giles Gilbert Scott K6 red telephone kiosks, Royal Mail Type K pillar boxes, City of Westminster fluted bollards & enamel corner signs, TfL bus shelters, Santander Cycles docks, BT PCP cabinets, Belisha beacons, Victorian Dolphin Embankment lamps, black cabs & double-decker buses), and offline spatial audio.

[London 2019 expansion · journey guide, place notes and verification status](docs/LONDON_2019_EXPANSION.md)

## Quick Start

Serve the repository over HTTP (ES modules + WASM Basis transcoder require a web server, not `file://`):

```sh
python3 -m http.server 8080
# Open http://127.0.0.1:8080/
```

The load screen is also the **spawn set-up**: choose where the visit starts (Wembley Park station by default, plus Olympic Way, the stadium podium, Baker Street, the Marylebone and Harrow campuses, Regent Street, Regent’s Park, the Thames bridges, Canary Wharf, Paddington and Heathrow), the time of day (day or evening), the season and the weather, then press **Enter London**. Every offered place is a real destination from the in-game travel directory.

Optional URL query flags:

| Flag | Purpose |
| --- | --- |
| `?backend=webgpu` | Force native Three.js `WebGPURenderer` + TSL pipeline (falls back to WebGL2 if unavailable) |
| `?phoneCheck=MODEL` | Enable the physical mobile walk benchmark overlay (`tools/phone.mjs`) |
| `?spawn=street-baker&time=evening&season=winter&weather=snow` | Pre-select the spawn set-up (any travel-directory id; `winter`/`snow`/`snowy` accepted) |
| `?quickstart=1` | Skip the spawn set-up with the default or the flags above, straight into the world |

Additional standalone tools:

- [tools/playground.html](tools/playground.html) — Live Finish / PostFX tuning lab (AgX, bloom, eye adaptation, film grade, C2.2 debug views).
- [tools/preview-models.html](tools/preview-models.html) — Procedural model catalogue previewer (`POST_BOX`, `BUS-01`, `PERSON-03/04`, `SNOW-01`, `O2-01`).

## Controls

| Action | Keyboard | Touch / UI |
| --- | --- | --- |
| Walk / Look | `WASD` + Drag | Left stick + Drag |
| Sprint | `Shift` | Bolt button |
| Interact / Doors / Lifts | `F` / `E` | Context door / lift button |
| Local Map & Wayfinding | `M` (`1–0` stops, `Backspace` clear) | Map button |
| Teleport Directory | `G` (`Arrows` + `Enter`) | Pin button |
| Cycle Weather | `C` | Weather toggle |
| Toggle Day / Evening | `N` | Moon / Sun toggle |
| Cycle Season (Autumn / Christmas / Spring / Summer) | `X` | Season toggle |
| Bicycle / Shared E-Scooter / UK Car | `B` / `V` / `R` | Vehicle action buttons |
| Tube Lounge & Radio | `K` (Tube) / `T` (Radio) | HUD toggles |
| Quality / Presentation Menu | `Esc` | Pause / Settings button |
| In-hand phone (Camera, Photos, Maps, Radio, Messages, Snake) | `H`; `1–6` apps, `Space` shutter, arrows in Snake | Phone button; tap the screen / swipe in Snake |

## Districts & Transport

- **Wembley Park (`HA9`)**: Wembley Park Underground Station, Bobby Moore Bridge mosaic underpass, Olympic Way, BOXPARK, Wembley Park Market, Troubadour Wembley Park Theatre, Stadium Retail Park (Lidl, JD Sports, Currys, McDonald’s), SSE Arena foyer and bowl, Arena Square, London Designer Outlet including Cabana, Wembley Stadium podium & sunken pitch, Felda / Scape / Raffles residences, and Wealdstone Brook.
- **Baker Street, Marylebone & Regent’s Park (`NW1`)**: Chiltern Court & Baker Street Station, 221B Sherlock Holmes Museum, Sherlock Holmes statue, Madame Tussauds & Planetarium dome, University of Westminster (35 Marylebone Rd: Ground foyer, Learning Platform, P3 Ambika, P1 CAT Lab/Print, 1F–3F Library/Café/Seminars, 4F/5F Studios), and Regent’s Park (Clarence & York Bridges, Boating Lake, Queen Mary’s Gardens).
- **Canary Wharf (`E14`)**: One Canada Square reception, Foster glass canopies, animated dual-lane escalators, six Reuters Plaza world-time clocks, North & South Docks water optics, and walk-in Jubilee Place B1 shops.
- **Thames Walk & The O2 (`SE1 / SE10`)**: Westminster Bridge to Tower Bridge glass-floor walkways, Big Ben, London Eye, The Shard, riverboats with Kelvin wakes, Southwark Park’s bandstand and pavilion, and The O2 dome with walk-in Entertainment Avenue rooms.
- **Harrow-on-the-Hill & Southall**: College Road booking hall and bus station, St Anns Road, Southall station bridge, Bus 482, Himalaya Palace bazaar and Manor House Green.
- **London Underground**: Metropolitan S8 Stock (semi-fast) and Jubilee 1996 Stock (20 stations Wembley Park ↔ North Greenwich) with cross-platform transfer at Finchley Road and 43 PA announcement clips.

## Verification

Run the automated Node verification suites (no browser required):

```sh
node --test tools/ai.mjs tools/physics.mjs tools/weather.mjs tools/flats.mjs tools/regents.mjs tools/thames.mjs tools/wharf.mjs tools/*.test.mjs
node --test tools/tube.mjs tools/audio_check.mjs
```

Run headless Chromium visual & runtime verification (Metal on macOS):

```sh
node tools/verify.mjs --metal --strict --mode both --width 960 --height 540 --views 02-olympic-way-mid-day,wharf,bridge,thames-tower,traffic-car --out /tmp/ldn19-verify
```

## Documentation Index

- [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) — Engine, render pipelines, coordinate contract, assets, and module map
- [docs/ROADMAP.md](docs/ROADMAP.md) — Milestone development plan (M0–M12) transposing the whole roadmap, stream by stream
- [docs/RELEASING.md](docs/RELEASING.md) — Release rule: v0.1.0 stays frozen, every redeploy is a new version, a new owner-named tag and a new Pages version
- [WIKI](https://github.com/ykz2111/LDN19/wiki) and [Discussions](https://github.com/ykz2111/LDN19/discussions) — Guides, place notes, release threads and ideas
- [docs/LONDON_REFERENCE_PACK.md](docs/LONDON_REFERENCE_PACK.md) — Dated, confidence-rated source register and public-interior records for the Jubilee street approaches
- [docs/GRAPHICS_OVERHAUL_STATUS.md](docs/GRAPHICS_OVERHAUL_STATUS.md) — Milestone tracker (Chapters 1 & 2)
- [docs/PLAIN_GUIDE.md](docs/PLAIN_GUIDE.md) — Plain-English walkthrough, next steps, and agent/skill playbook
- [MODEL_CATALOGUE.md](MODEL_CATALOGUE.md) — Asset brief & delivery catalogue
- [GRAPHICS.md](GRAPHICS.md) — Graphics pass, photo-relief notes, Phase VII visual bar and district audit links
- [CREDITS.md](CREDITS.md) — Audio & asset licensing
