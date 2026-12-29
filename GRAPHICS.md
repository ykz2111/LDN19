# Wembley graphics pass

The render remains native Three.js r185 with locally bundled textures and no external runtime downloads. `src/postfx.js` adds one small in-project pipeline built from built-in Three.js render targets and two full-screen passes:

- **Temporal upscaling / DLSS-like path.** The world renders into a linear half-float target at an adaptive internal resolution (0.55–1.0, stepping with frame time), with a Halton sub-pixel projection jitter. A full-resolution history pass reprojects the previous frame, validates depth to reject disocclusions, clamps against the current neighbourhood and fades accumulation with screen-space motion. An output pass applies a light contrast-adaptive-style sharpening kernel, the renderer's AgX tone map (`#include <tonemapping_fragment>`), sRGB transfer (`#include <colorspace_fragment>`) and dithering. If the device cannot render to a half-float target the scene manager falls back to the direct forward render.
- **Ambient occlusion.** The accumulation pass reconstructs view-space positions from the depth texture, estimates normals from depth derivatives and evaluates a 10-sample rotated hemisphere per pixel inside a 0.8 m radius, faded from 70–170 m. Combined with the existing packed cavity AO maps and static ground-contact strips, it adds contact darkening where walls, kerbs, furniture and reveals meet.
- **Fog and ground mist.** `FogExp2` density is raised to 0.00125 by day and 0.00165 at night, while the composite adds a ground-hugging exponential mist (5.5 m scale height) whose colour and density follow the active scene fog — so interiors and carriages stay mist-free automatically.
- **Clashing massing fixed.** Generic boulevard blocks no longer intersect Novotel London Wembley, BOXPARK, the market frontage or each other; Wembley Park Market gets its own host mass with upper-storey windows only, and the eastern terrace starts beyond BOXPARK.
- **Higher-poly models.** All curved primitives were raised in tessellation: street lamp bulbs and turret cylinders, furniture cylinders and tree/planting icosahedra, courtyard planters/café sets/trunks/arbour and planting (96-segment arch), interior rods, discs, rings, cushions and rounded shells, plus the bicycle and scooter tyres, rims, tubes, spokes and hubs. The buildings themselves remain exact polygon footprints extruded with additional curve segments where shapes are curved.

## Existing surface work retained

- AgX display rendering with eased exposure between street, evening, interiors and train; the tone map still runs once, now in the output pass.
- An infinite equirectangular sky shared with the reflection environment. Sun/moon positions use the same longitude convention as that environment; their discs use approximate real angular sizes.
- Separate, cached indoor bounced-light environment; sunlight and distance fog no longer leak into off-street room sets.
- Metre-scaled, statically merged mineral surfaces; brick courses at a 225 × 75 mm module and paving at a nominal 600 × 900 mm module (authored material sizes, not surveyed measurements).
- Packed linear cavity-occlusion/roughness maps, corrected tangent-space relief, filtered surface detail and dielectric window reflections. Soft static contact strips ground the existing building footprints.

Existing mapped footprints, property signs, tour disclosures, estimated dimensions, walking rules and route destinations are retained. This pass is a rendering improvement, not evidence that the scene is a surveyed or photographically exact reconstruction.

## Phase 6 surfaces and lighting

Olympic Way and the Samovar plaza now face upward. The 2.4 m herringbone repeat is applied once, and both surfaces use the materials updated by the weather system. If one Wembley scan fails to load, only that finish switches to its procedural fallback.

Five [Poly Haven scan sets](assets/textures/transit/SOURCES.md) cover rail ballast, tiled vaults, terrazzo platforms, rubber carriage floors and campus concrete. The first use of a finish loads its three local JPEGs together. Colour uses sRGB. Normals and roughness use linear data. Coarse-pointer devices use 512 px textures after decoding the same 1K files. The tactile strips use a staggered bump pattern and the two trains have distinct woven seat patterns.

Seven existing street lights are reused under platform fixtures, fading at the edge of the lit area. The vaulted passage uses warmer light. The trains share one passenger information texture per consist and redraw it when the message changes.

To check the surfaces, use the fixed cameras in `tools/verify.mjs`. The paving should remain visible from above, the tactile edge should stay distinct from the yellow line, and both seat patterns should read without post-processing. The inspection mode compares direct rendering with a subpixel camera shift and a single-sided clay pass.

## Verification

The renderer behaviour relied on here was checked against the official Three.js r185 source: rendering to a render target disables tone mapping and writes linear working-space colour; non-raw `ShaderMaterial` prefixes declare `toneMappingExposure`, `toneMapping()` and `linearToOutputTexel` for the active renderer settings; `DepthTexture` defaults to `UnsignedIntType`/`DepthFormat`/nearest filtering. The preview publisher serves this zero-build game but does not execute its scripts. Chromium captures cover desktop and emulated touch layouts. Physical phone performance and speaker playback still need an on-device check.


### Thames Walk

The Phase IV blockout batches box instances in 128 m east-west strips, using the renderer's frustum culling. The reflected instances share transform and colour attributes. The water material animates with simulation delta. Detail is retained in memory after first visit. The district does not yet have distance-based unloading, PBR ground layers, full scene reflections or dedicated lighting for evening.

## Regent’s Park streaming and verification

The lake and joined path strips share the same local metres as collision. Detail batches for trees, reeds, roses, benches and lamps stream by 128 m cell. Cell centres enter at 195 m and leave at 228 m. Unload disposes instance buffers and keeps shared material and primitive resources. A simpler tree stand remains in each inactive cell. The street architecture and bridge assembly remain resident. Water uses scrolling mipmapped height, roughness and colour data. Birds use elapsed simulation time.

tools/verify.mjs now resets renderer.info once per sampled animation interval, disables per-pass resets and counts every render invocation through the next frame boundary. It restores autoReset after sampling. Reports include boot time, median and nearest-rank p95 of five frame intervals, draw calls, triangles, renderer allocations and optional coarse browser JS heap. This sample is a regression smoke check. It cannot establish 1080p GPU throughput, actual GPU memory use or sustained handset performance.
