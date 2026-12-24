# Wembley graphics pass

The render remains native Three.js r185 with one forward render, hardware antialiasing and the existing adaptive pixel-ratio ceiling of 2. No addons, new dependencies, image downloads, post-processing passes, screen-space AO or dynamic shadow maps are used.

## Changes

- AgX display rendering, with one sRGB output conversion and eased exposure when changing between the street, evening, interiors and train.
- An infinite equirectangular sky, shared with the reflection environment. Sun/moon positions use the same longitude convention as that environment; their discs use approximate real angular sizes.
- Separate, cached indoor bounced-light environment; sunlight and distance fog no longer leak into off-street room sets. Reception light placement follows the rooms' negative-z convention.
- Metre-scaled, statically merged mineral surfaces on the promenade and connecting streets. Brick courses repeat at a 225 × 75 mm module, paving at a nominal 600 × 900 mm module. These are authored material sizes, not new surveyed measurements.
- Packed linear cavity-occlusion/roughness maps, corrected tangent-space relief, filtered surface detail and dielectric window reflections. Soft static contact strips ground the existing building footprints. The cavity maps describe texture recesses, not geometric screen-space occlusion.

Existing mapped footprints, property signs, tour disclosures, estimated dimensions, walking rules and route destinations are retained. This pass is a rendering improvement, not evidence that the scene is a surveyed or photographically exact reconstruction.

## Verification

The equirectangular coordinate convention, PMREM capture options, AO texture channels and vertex-alpha support were checked against the official Three.js r185 source. Review imports, exports and day/evening/interior restoration together. The preview publisher serves this zero-build game but does not execute its scripts. Visual quality, exposure and frame rate still need an on-device play check; no measured performance or screenshot comparison is claimed here.
