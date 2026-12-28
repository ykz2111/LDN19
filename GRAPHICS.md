# Wembley graphics pass

The render remains native Three.js r185 with no addons or dependencies. CC0 Poly Haven surface maps are bundled locally; there are no runtime image downloads. `src/postfx.js` adds one small in-project pipeline built from built-in Three.js render targets and two full-screen passes:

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
- Four close-read surfaces use new 2K Poly Haven diffuse maps on desktop (asphalt, red and buff brick, and rainscreen panels); their 1K normal/roughness/height maps remain paired, while coarse-pointer devices use the complete 1K sets.
- Rain now darkens photographed paving, asphalt and granite and pools preferentially in low points of the height maps for varied wet sheen, including at night; subtle 64 m-scale damp variation breaks up the repeated promenade surface.

Existing mapped footprints, property signs, tour disclosures, estimated dimensions, walking rules and route destinations are retained. This pass is a rendering improvement, not evidence that the scene is a surveyed or photographically exact reconstruction.

## Verification

The renderer behaviour relied on here was checked against the official Three.js r185 source: rendering to a render target disables tone mapping and writes linear working-space colour; non-raw `ShaderMaterial` prefixes declare `toneMappingExposure`, `toneMapping()` and `linearToOutputTexel` for the active renderer settings; `DepthTexture` defaults to `UnsignedIntType`/`DepthFormat`/nearest filtering. The preview publisher serves this zero-build game but does not execute its scripts. Visual quality, exposure, AO amount and frame rate still need an on-device play check; no measured performance or screenshot comparison is claimed here.

