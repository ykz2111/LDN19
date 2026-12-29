# City surface scans (KTX2 UASTC + ORM)

The city, Wembley and transit finishes derive from CC0 Poly Haven surface scans
listed in [the Wembley source sheet](../wembley/SOURCES.txt). Original JPEGs
remain in `assets/textures/wembley/` and `assets/textures/transit/` and are used
as the runtime fallback when KTX2 decoding is unavailable.

## Encoding pipeline (C2.4)

[`tools/packCityTextures.mjs`](../../../tools/packCityTextures.mjs) builds every
pack from the authored JPEGs and the matching Poly Haven AO maps:

- **Albedo** — `basisu -ktx2 -mipmap -y_flip` from the scan's diffuse JPEG,
  sRGB, sRGB colour space on the texture.
- **Normal** — OpenGL-convention normal maps encoded to KTX2 with UASTC
  (`-linear -uastc -uastc_level 2 -uastc_rdo_l 1 -mip_renorm`).
- **ORM** — ambient occlusion (R), roughness (G) and height/displacement (A)
  packed into one RGBA image. Dielectrics keep the metalness channel at zero.
  Wembley scans with a displacement map carry height in alpha (the parallax
  occlusion shader samples `.a`); transit scans without one use three channels.
  ORM is encoded to KTX2 UASTC with a full mip chain.
- **Resolutions** — `512` and `1024`. `cityTextures.js` streams `512` on
  mobile/performance and `1024` on auto/cinematic, replacing all three channels
  of a scan together. The authored 2K paving source is reduced to 1K for the
  bundled runtime textures to keep the static site within its publishing limit.

Surfaces included: `paving`, `asphalt`, `brick_red`, `brick_buff`,
`brick_grey`, `render`, `concrete`, `panels`, `stone` (Wembley) and
`gravel_stones`, `terrazzo_tiles`, `long_white_tiles`, `rubber_tiles`,
`concrete_floor_02` (transit). `paving` is stored with height in ORM alpha;
`concrete_floor_02` etc. use the three-channel ORM path.

Rebuild from the repository root with `sharp` installed and Basis Universal
1.16.3 on `PATH`:

```sh
node tools/packCityTextures.mjs /path/to/polyhaven/ao/maps
```

## Procedural assets

[Mesh profiles](../../meshes/city.js) and the [textile atlas](../../meshes/textiles.js)
are original procedural assets released under [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/).

## Vendored decoders and licences

`KTX2Loader`, `GLTFLoader`, `WorkerPool`, `BufferGeometryUtils`, `SkeletonUtils`,
`ColorSpaces`, `zstddec`, `ktx-parse`, the Basis transcoder and the Meshopt
decoder were copied from three@0.188.0 examples/jsm and the Basis Universal /
Meshoptimizer distributions. Licences:

- [Three.js](../../../vendor/three/THREE-LICENSE.md)
- [Basis Universal](../../../vendor/three/libs/basis/Apache-2.0.txt)
- [ktx-parse](../../../vendor/three/libs/ktx-parse-LICENSE)
- [zstddec](../../../vendor/three/libs/zstddec-LICENSE)
- [Meshoptimizer](../../../vendor/three/libs/meshoptimizer-LICENSE)
