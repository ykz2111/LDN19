// Curated CC0 Poly Haven hero props, loaded once into shared templates and
// cloned into Canary Wharf, Wembley Park, Marylebone, and Wealdstone Brook.
// Every fallback path stays procedural when the GLBs are unavailable (e.g. Node tests).
import * as THREE from 'three';

export const HERO_MODELS = {
  seating: {
    url: 'assets/models/modular_street_seating.glb',
    name: 'Modular Street Seating',
    fitHeight: 0.95
  },
  planter: {
    url: 'assets/models/planter_box_02.glb',
    name: 'Planter Box 02',
    fitHeight: 0.74
  },
  streetLamp: {
    url: 'assets/models/street_lamp_01.glb',
    name: 'Street Lamp 01',
    fitHeight: 3.9
  },
  cafeSet: {
    url: 'assets/models/outdoor_table_chair_set_01.glb',
    name: 'Outdoor Table Chair Set 01',
    fitHeight: 0.86
  },
  trashCan: {
    url: 'assets/models/metal_trash_can.glb',
    name: 'Metal Trash Can',
    fitHeight: 0.92
  },
  boulder: {
    url: 'assets/models/rock_09.glb',
    name: 'Rock 09',
    fitHeight: 0.85
  },
  pottedPlant: {
    url: 'assets/models/potted_plant_04.glb',
    name: 'Potted Plant 04',
    fitHeight: 0.56
  }
};

const templates = new Map();
let preloading = null;

function normalize(root, fitHeight) {
  root.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(root);
  const size = box.getSize(new THREE.Vector3());
  if (!Number.isFinite(size.y) || size.y <= 0) return;
  const scale = fitHeight / size.y;
  root.scale.multiplyScalar(scale);
  root.updateMatrixWorld(true);
  const fitted = new THREE.Box3().setFromObject(root);
  const center = fitted.getCenter(new THREE.Vector3());
  root.position.x -= center.x;
  root.position.z -= center.z;
  root.position.y -= fitted.min.y;
  root.updateMatrixWorld(true);
}

export async function preloadHeroModels(renderer) {
  if (preloading) return preloading;
  preloading = (async () => {
    if (typeof document === 'undefined' || typeof fetch === 'undefined') return;
    try {
      const { createAssetLoader } = await import('./assetLoader.js');
      const loader = createAssetLoader({ renderer });
      await Promise.all(Object.entries(HERO_MODELS).map(async ([key, definition]) => {
        if (templates.has(key)) return;
        try {
          const model = await loader.loadModel(definition.url);
          model.traverse(object => {
            if (!object.isMesh) return;
            object.castShadow = true;
            object.receiveShadow = true;
            object.userData.heroProp = key;
          });
          normalize(model, definition.fitHeight);
          const box = new THREE.Box3().setFromObject(model);
          templates.set(key, { model, size: box.getSize(new THREE.Vector3()) });
        } catch (error) {
          console.warn('Hero GLB unavailable:', definition.url, error);
        }
      }));
      loader.dispose();
    } catch (error) {
      console.warn('Hero GLB loader unavailable', error);
    }
  })();
  return preloading;
}

export function heroTemplate(key) {
  return templates.get(key) || null;
}

export function createHeroProp(key) {
  const template = templates.get(key);
  if (!template) return null;
  const clone = template.model.clone(true);
  clone.traverse(object => {
    if (object.isMesh) {
      object.castShadow = true;
      object.receiveShadow = true;
    }
  });
  return clone;
}
