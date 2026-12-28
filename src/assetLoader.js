import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/addons/loaders/DRACOLoader.js';

// Asset pipeline loader for optimized glTF/GLB models (Draco + WebP/KTX2).
// Caches loaded scenes by URL and clones them per instance.
export function createAssetLoader({ dracoPath = 'vendor/three/addons/libs/draco/' } = {}) {
  const draco = new DRACOLoader();
  draco.setDecoderPath(dracoPath);

  const gltfLoader = new GLTFLoader();
  gltfLoader.setDRACOLoader(draco);

  const cache = new Map();

  async function loadModel(url) {
    if (!cache.has(url)) {
      cache.set(url, gltfLoader.loadAsync(url));
    }
    const gltf = await cache.get(url);
    return gltf.scene.clone(true);
  }

  function dispose() {
    draco.dispose();
    cache.clear();
  }

  return { loadModel, dispose, gltfLoader };
}
