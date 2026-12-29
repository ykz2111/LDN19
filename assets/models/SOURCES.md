# Hero prop models

The two GLB hero props bundled in this folder are CC0 Poly Haven models,
re-encoded locally with `glTF-Transform v4.5.1` using the extensions
`EXT_meshopt_compression`, `KHR_mesh_quantization` and `KHR_texture_basisu`.
They are loaded at boot by `src/heroProps.js` through the vendored
`GLTFLoader` + `KTX2Loader` + `MeshoptDecoder` (no CDN, fully offline).

| File | Poly Haven asset | Author | Licence | Source dimensions | Polycount |
| --- | --- | --- | --- | --- | --- |
| `modular_street_seating.glb` | [Modular Street Seating](https://polyhaven.com/a/modular_street_seating) | Stuart Attenborrow | [CC0](https://polyhaven.com/license) | 4.34 × 0.77 × 0.95 m | 25,156 tris |
| `planter_box_02.glb` | [Planter Box 02](https://polyhaven.com/a/planter_box_02) | James Ray Cock | [CC0](https://polyhaven.com/license) | 1.25 × 0.47 × 0.45 m | 10,944 tris |

Both models are re-normalised in `src/heroProps.js` to the plaza furniture
height (`0.95 m` seating, `0.74 m` planter), with their base seated on `y = 0`
and centred on `x/z`. The modular seating replaces the streamed Canary Wharf
plaza benches; the planter boxes replace the flanking planters outside One
Canada Square. Procedural geometry remains as the fallback whenever the GLBs
cannot be loaded (for example in the Node geometry tests).

No textures are baked offline into the GLBs beyond their embedded KTX2 maps;
all KTX2 decoding uses the vendored Basis transcoder in
`vendor/three/libs/basis/`.
