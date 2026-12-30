# Hero prop models

The curated CC0 Poly Haven hero props bundled in this folder are re-encoded locally with `glTF-Transform v4.5.1` using `EXT_meshopt_compression` + `KHR_mesh_quantization` and embedded KTX2 or WebP PBR maps (`512x512` albedo, normal, metallic-roughness). They are loaded at boot by `src/heroProps.js` through the vendored `GLTFLoader` + `KTX2Loader` + `MeshoptDecoder` (no CDN, fully offline).

| File | Poly Haven asset | Author | Licence | Target height | Polycount |
| --- | --- | --- | --- | --- | --- |
| `modular_street_seating.glb` | [Modular Street Seating](https://polyhaven.com/a/modular_street_seating) | Stuart Attenborrow | [CC0](https://polyhaven.com/license) | 0.95 m | 25,156 tris |
| `planter_box_02.glb` | [Planter Box 02](https://polyhaven.com/a/planter_box_02) | James Ray Cock | [CC0](https://polyhaven.com/license) | 0.74 m | 10,944 tris |
| `street_lamp_01.glb` | [Street Lamp 01](https://polyhaven.com/a/street_lamp_01) | Josh Dean | [CC0](https://polyhaven.com/license) | 3.90 m | 20,052 tris |
| `outdoor_table_chair_set_01.glb` | [Outdoor Table Chair Set 01](https://polyhaven.com/a/outdoor_table_chair_set_01) | James Ray Cock | [CC0](https://polyhaven.com/license) | 0.86 m | ~9,600 tris |
| `metal_trash_can.glb` | [Metal Trash Can](https://polyhaven.com/a/metal_trash_can) | GurJas Studios | [CC0](https://polyhaven.com/license) | 0.92 m | 13,664 tris |
| `rock_09.glb` | [Rock 09](https://polyhaven.com/a/rock_09) | Jenelle van Heerden | [CC0](https://polyhaven.com/license) | 0.85 m | 12,396 tris |
| `potted_plant_04.glb` | [Potted Plant 04](https://polyhaven.com/a/potted_plant_04) | James Ray Cock | [CC0](https://polyhaven.com/license) | 0.56 m | 8,697 tris |

Every model is re-normalised in `src/heroProps.js` to its real-world height with `y = 0` at `min.y` and centered on `x`/`z`.
- `seating` & `planter`: Canary Wharf plaza furniture and second-floor Marylebone breakout bays.
- `streetLamp`: Marylebone / Baker Street heritage footway lanterns.
- `cafeSet` & `pottedPlant`: BOXPARK Wembley, Wembley Park Market, Samovar plaza, and Marylebone Corner Café terrace furniture.
- `trashCan`: Wembley service street bins alongside Boxpark and Fulton Rd.
- `boulder`: Photogrammetric mossy bank boulders along Wealdstone Brook.

Procedural geometry remains active as the zero-network fallback whenever GLBs cannot be decoded (such as headless Node geometry tests).

## Campus and winter displays

The second-floor Marylebone breakout bays also use `seating` and `planter`, fitted to their own widths with separate walking clearances. The original source meshes in `assets/meshes/campus.js` are the M35 section model, CAT arm, plan plotter and two-group espresso machine.

`assets/meshes/winter.js` and `src/festive.js` build the seasonal displays from local geometry, including the spruce, bells, evergreens, ribbon, angel frames and warm lamp stars.
