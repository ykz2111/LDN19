# Wembley graphics pass

The [Phase VII production guide](docs/PHASE_VII_GRAPHICS.md) compares Olympic Way, Canary Wharf station and Jubilee Place with post-processing disabled. It proposes a first pass using the existing Wembley renderer and a higher-fidelity pass with device checks.

The game uses Three.js r185 with locally bundled textures. The pipeline in [postfx.js](src/postfx.js) combines a temporal resolve, optional bloom and a final output pass. Devices without renderable half-float targets use direct forward rendering.

- **Temporal upscaling.** The scene renders in linear colour at an adaptive resolution with Halton projection jitter. The full-resolution pass reprojects the previous frame, checks depth, clamps history to the current neighbourhood and reduces accumulation during motion. The output pass sharpens the result and applies AgX tone mapping, sRGB transfer and dithering.
- **Contact shading.** [contactLight.js](src/contactLight.js) samples eight positions in the previous frame’s depth history. It attenuates indirect diffuse and specular light on eligible opaque standard materials. The radius is 0.8 m outdoors and 0.4 m in close interiors. The effect fades between 22 and 48 m. Static contact strips and cavity maps also work in forward mode.
- **Fog.** [way.js](src/way.js) starts with exponential fog density of 0.00044 by day and 0.00068 in the evening. Weather can override these values. `scene.fog` is the single atmosphere owner in both forward and postfx paths; the accumulation pass does not add a second density-driven mist term.
- **Clashing massing fixed.** Generic boulevard blocks no longer intersect Novotel London Wembley, BOXPARK, the market frontage or each other; Wembley Park Market gets its own host mass with upper-storey windows only, and the eastern terrace starts beyond BOXPARK.
- **Higher-poly models.** All curved primitives were raised in tessellation: street lamp bulbs and turret cylinders, furniture cylinders and tree/planting icosahedra, courtyard planters/café sets/trunks/arbour and planting (96-segment arch), interior rods, discs, rings, cushions and rounded shells, plus the bicycle and scooter tyres, rims, tubes, spokes and hubs. The buildings themselves remain exact polygon footprints extruded with additional curve segments where shapes are curved.

## Photo relief diagnostics

In the browser console, run `const photo = await import('./src/photoSurfaces.js')` and then `photo.setPhotoDiagnostic('height')`. Call `photo.setPhotoDiagnostic()` to restore shading. These modes apply to photographed finishes with relief enabled.

- `height` samples the height at the final UV using the march mip level.
- `final-uv` shows the repeating UV coordinates in red and green.
- `hit-miss` shows intersections in green, exhausted marches in red and skipped pixels in black.
- `normal` shows the view-space shading normal encoded as RGB.
- `coverage` shows the active relief weight, including distance fade. Tiled surfaces have no silhouette cutouts.
- `self-shadow` shows the sun visibility factor, with white for unoccluded pixels.

## Existing surface work retained

- AgX display rendering with eased exposure between street, evening, interiors and train; the tone map still runs once, now in the output pass.
- An infinite equirectangular sky shared with the reflection environment. Sun/moon positions use the same longitude convention as that environment; their discs use approximate real angular sizes.
- Separate, cached indoor bounced-light environment; sunlight and distance fog no longer leak into off-street room sets.
- Metre-scaled, statically merged mineral surfaces; brick courses at a 225 × 75 mm module and paving at a nominal 600 × 900 mm module (authored material sizes, not surveyed measurements).
- Packed linear cavity-occlusion/roughness maps, corrected tangent-space relief, filtered surface detail and dielectric window reflections. Soft static contact strips ground the existing building footprints.

Existing mapped footprints, property signs, tour disclosures, estimated dimensions, walking rules and route destinations are retained. This pass is a rendering improvement, not evidence that the scene is a surveyed or photographically exact reconstruction.

## Wembley district façade pass

Five representative Quintain apartment blocks now use a dedicated cream-render family with deep window reveals, navy-tinted metal frames, panel spandrels, a darker glazed podium and pale floor bands. The existing brick clusters remain, so the wider district does not collapse into one repeated palette. Near façades retain the existing shadow casting and material relief; distant LODs keep their compact shared geometry.

Run `node tools/wembleyGraphics.mjs` to check module registration, generated material slots and the frame tint. The script has been added but could not be run in this phone-only session; browser rendering and target-device checks remain pending.

## Baker Street and Marylebone campus visual pass

Baker Street retains its layered historic read: the Portland-stone station and Chiltern Court, red/buff-brick Marylebone blocks, Georgian 221B frontage, Madame Tussauds/Planetarium and the later 55 Baker Street skyline piece. The M35 face now follows the documented 1960s institutional palette more closely, combining pale concrete, teal solar glazing and repeated bronze louvre belts without flattening the neighbouring brick and Portland-stone families.

The campus interior directory now leads to purpose-built CAT Lab/print, library/quiet-study, café/student-common and seminar-room layouts. The 4F/5F studio remains one connected volume with a traversable mezzanine stair and a separate step-free lift landing. The five upper M35 glazing bands share a restrained view-space Fresnel sheen shader; no new light or post-processing pass is added. Every room and dimension is a playable estimate, not a measured floor plan. `node --test tools/publicAccess.test.mjs` covers the new room groups, glass treatment and clear central lift routes; the phone-only session could not execute the test or capture a current Baker Street view.

## Phase 6 surfaces and lighting

Olympic Way and the Samovar plaza now face upward. The 2.4 m herringbone repeat is applied once, and both surfaces use the materials updated by the weather system. If one Wembley scan fails to load, only that finish switches to its procedural fallback.

Five [Poly Haven scan sets](assets/textures/transit/SOURCES.md) cover rail ballast, tiled vaults, terrazzo platforms, rubber carriage floors and campus concrete. The first use of a finish loads its three local JPEGs together. Colour uses sRGB. Normals and roughness use linear data. Coarse-pointer devices use 512 px textures after decoding the same 1K files. The tactile strips use a staggered bump pattern and the two trains have distinct woven seat patterns.

Seven existing street lights are reused under platform fixtures, fading at the edge of the lit area. The vaulted passage uses warmer light. The trains share one passenger information texture per consist and redraw it when the message changes.

To check the surfaces, use the fixed cameras in `tools/verify.mjs`. The paving should remain visible from above, the tactile edge should stay distinct from the yellow line, and both seat patterns should read without post-processing. The inspection mode compares direct rendering with a subpixel camera shift and a single-sided clay pass.

## Verification

The renderer behaviour relied on here was checked against the official Three.js r185 source: rendering to a render target disables tone mapping and writes linear working-space colour; non-raw `ShaderMaterial` prefixes declare `toneMappingExposure`, `toneMapping()` and `linearToOutputTexel` for the active renderer settings; `DepthTexture` defaults to `UnsignedIntType`/`DepthFormat`/nearest filtering. The preview publisher serves this zero-build game but does not execute its scripts. Chromium captures cover desktop and emulated touch layouts. Physical phone performance and speaker playback still need an on-device check.


### Thames Walk

The Phase IV blockout batches box instances in 128 m east-west strips, using the renderer's frustum culling. The river and park lake share the wave and planar reflection system in `src/waterOptics.js`. Boat headings use the local path tangent and their wakes use world coordinates. Detail is retained in memory after first visit. The district still needs distance-based unloading, layered ground materials and dedicated evening lighting.

### Canary Wharf

The estate is one lazy root group named `Canary Wharf` in the profiler. Peripheral plaza planting, bollards, benches and light strips now stream in 128 m cells, entering at 195 m and leaving at 228 m; leaving the district releases their instance buffers. Core architecture and mall detail remain resident, so this is not full-district unloading. The mall stays in the street scene with covered weather below the entrance. The `wharf-landing`, `wharf-clocks`, `wharf-rain`, `wharf-night` and `wharf-mall-rain` views supplement the station and mall cameras.

### Automated streaming safeguards

`tools/districtCells.test.mjs` covers exact enter/leave boundaries, stationary updates without rebuilding, translated negative cells, and ten district visits. It checks disposal events for nested instance buffers and owned geometry while preserving shared geometry, materials and textures. `tools/wharf.mjs` also repeats ten visits through the actual estate builder and checks stable batch counts, finite transforms and complete instance-buffer release on exit.

The verification workflow now runs on pull requests as well as main-branch pushes and manual dispatch. It checks JavaScript syntax in `src/` and `tools/`, includes the previously omitted Wembley façade check, and retains the existing geometry and unit suites without adding a package manager or dependency. The latest GitHub verification job for `aaaf07c` never started because of an account billing lock; these added checks have not been executed in this session. The preview publication attempt also stopped at the static-site size gate: 105 MB against a 100 MB limit. Runtime assets have been preserved rather than removing referenced textures, models or audio to force publication. Disposal-event assertions are not GPU-memory or sustained-frame-rate measurements, and publishing this zero-build game does not run them.

## Phase VII visual bar and district audit

The [Phase VII benchmark visual bar](docs/VISUAL_BAR.md) records the repeatable forward-render bar for the Reuters Plaza → Jubilee entrance → B1 walk, with matched before/after captures and a manifest from `node tools/visualBar.mjs`. It covers all-face tower podiums, transparent recessed lobby glazing with warm night reception, paving joins and threshold aprons, B1 suspended ceiling bays, shopfront thresholds, portal signage and canopy light spill using the existing material library and instancing. The [district route and interior audit](docs/DISTRICT_AUDIT.md) records the existing campus, arena, outlet and cinema checks and the thresholds, lit aisles and portal details added from `tools/districtAudit.test.mjs`. No second post-processing stack, new download or measured survey is claimed.

## Regent’s Park streaming and verification

The lake and joined path strips share the same local metres as collision. Detail batches for trees, reeds, roses, benches and lamps stream by 128 m cell. Cell centres enter at 195 m and leave at 228 m. Unload disposes instance buffers and keeps shared material and primitive resources. Inactive cells contribute pruned tree variants to shared 384 m stands. A cell transition repacks the visible instances. The street architecture and bridge assembly remain resident.

The lawn has a cutout along the mapped shoreline. A bank connects it to a submerged bed derived from the lake water preset. The continuous 1.5 m grid carries signed shore distance for wave damping and absorption. Both bridges keep the controller's deck heights. Swans and mallards follow elapsed simulation time and feed their position, heading and speed back into the water shader. Use the `park-birds`, `park-swan` and `park-bank` verification views for close inspection.

tools/verify.mjs now resets renderer.info once per sampled animation interval, disables per-pass resets and counts every render invocation through the next frame boundary. It restores autoReset after sampling. Reports include boot time, median and nearest-rank p95 of five frame intervals, draw calls, triangles, renderer allocations and optional coarse browser JS heap. This sample is a regression smoke check. It cannot establish 1080p GPU throughput, actual GPU memory use or sustained handset performance.

## City rendering and pedestrian simulation

The [local asset inventory and rebuild instructions](assets/textures/city/SOURCES.md) cover the CC0 profiles, four textile swatches and mipmapped Basis albedos. Serve the repository over HTTP with WebAssembly and same-origin assets enabled. The KTX2 transcoder uses blob workers. JPEGs remain available if decoding fails. Only the five listed albedos are compressed. Normal, height and roughness maps retain their original formats.

All profiles begin with 512 px albedos. Desktop Auto and Cinematic stream 1024 px scans; Cinematic uses a 52 m relief range and the initial shadow map at 3072 px. Mobile and Performance retain 512 px scans, disable relief marching and leaf motion, and use 1024 px shadows. The adaptive controller uses separate desktop and mobile frame budgets. The direct WebGL path shares scene materials and skips temporal resolution and bloom.

Outdoor walkers retain logical positions, scale and clothing across detail changes. A two-metre grid limits neighbour searches. Nearby walkers borrow a matching pose from their style pool. Extra walkers use the distant instance batch. Street commuters are hidden below the Wharf deck, where a separate mall population and escalator riders remain active. Indoor seats and rail passengers use their own local coordinate systems.

The simulation uses the existing Match Day switch. There is no match clock, so supporters reverse toward their starting areas after 105 seconds of active street simulation. Everyday hides them immediately. Transfers at Finchley Road follow the open-door state. Retail queues and office visits use scripted destinations. These behaviours are environmental.

Run `node tools/ai.mjs` for the deterministic crowd checks and `node tools/verify.mjs --strict --mode both --views 02-olympic-way-mid-day,wharf,studio,thames-rain` for browser checks. Repeat with `--touch` for mobile layout. To assess ghosting, compare moving edge sequences using the existing history and linear views. Colour variance clipping and depth rejection do not estimate individual mesh velocities.

The 60 FPS desktop Auto target at 1920 × 1080 on RTX 3060-class hardware, integrated graphics stability and sustained 30 FPS handheld target require physical-device measurements. Headless checks exercise functionality and shader compatibility.
