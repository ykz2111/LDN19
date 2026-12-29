# City assets

The paving, asphalt and three brick albedos derive from the [bundled CC0 Poly Haven scans](../wembley/SOURCES.txt). Original JPEGs remain available for fallback. All variants use ETC1S in a KTX2 container, sRGB and a complete mip chain. The encoder flips each image vertically to match WebGL uploads of the original JPEG.

Rebuild from the repository root with Basis Universal 1.16.3 on PATH.

```sh
for surface in paving asphalt brick_red brick_buff brick_grey; do
  for size in 512 1024; do
    basisu -ktx2 -mipmap -y_flip -resample "$size" "$size" -q 180 \
      -file "assets/textures/wembley/${surface}_diff.jpg" \
      -output_file "assets/textures/city/${surface}-$size.ktx2"
  done
done
basisu -ktx2 -mipmap -y_flip -q 220 -file assets/textures/wembley/paving_diff.jpg \
  -output_file assets/textures/city/paving-2048.ktx2
```

[Mesh profiles](../../meshes/city.js) and [textile atlas](../../meshes/textiles.js) are original procedural assets released under [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/). They are stored as indexed mesh generators and atlas source so the game can construct and share them without a model download.

KTX2Loader, ColorSpaces, WorkerPool and the transcoder files were copied from three@0.185.0 examples/jsm. Licences are bundled with [Three.js](../../../vendor/three/THREE-LICENSE.md), [Basis Universal](../../../vendor/three/libs/basis/Apache-2.0.txt), [ktx-parse](../../../vendor/three/libs/ktx-parse-LICENSE) and [zstddec](../../../vendor/three/libs/zstddec-LICENSE).
