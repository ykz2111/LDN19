// Local asset pipeline for optimised glTF/GLB hero props (Meshopt + KTX2).
// Loaders and decoders are vendored so the game stays CDN-free and offline.
import { GLTFLoader } from '../vendor/three/loaders/GLTFLoader.js';
import { KTX2Loader } from '../vendor/three/loaders/KTX2Loader.js';
import { MeshoptDecoder } from '../vendor/three/libs/meshopt_decoder.module.js';
import { cityTextureLoader } from './cityTextures.js';

export function createAssetLoader({
  renderer = null,
  transcoderPath = 'vendor/three/libs/basis/'
} = {}) {
  const ktx2 = cityTextureLoader() ??
    (renderer ? new KTX2Loader().setTranscoderPath(transcoderPath).detectSupport(renderer) : null);
  const gltfLoader = new GLTFLoader();
  if (ktx2) gltfLoader.setKTX2Loader(ktx2);
  gltfLoader.setMeshoptDecoder(MeshoptDecoder);
  // The bundled hero props use Meshopt + KTX2; no DRACO decoder is vendored.
  const cache = new Map();

  async function loadModel(url) {
    if (!cache.has(url)) {
      cache.set(url, gltfLoader.loadAsync(url));
    }
    const gltf = await cache.get(url);
    return gltf.scene.clone(true);
  }

  function dispose() {
    cache.clear();
  }

  return { loadModel, dispose, gltfLoader };
}
