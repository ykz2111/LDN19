import * as THREE from 'three';
import { KTX2Loader } from '../vendor/three/loaders/KTX2Loader.js';

// Shared by all material clones, including weather and merged facade batches.
const scans = new Set(['paving','asphalt','brick_red','brick_buff','brick_grey']);
const bindings = new Map();
let loader, size = 512, generation = 0;

export function initCityTextures(renderer) {
  if (typeof Worker === 'undefined' || typeof WebAssembly === 'undefined') return;
  loader = new KTX2Loader().setTranscoderPath('vendor/three/libs/basis/')
    .setWorkerLimit(2).detectSupport(renderer);
}

async function decode(name, resolution) {
  const texture = await loader.loadAsync(`assets/textures/city/${name}-${resolution}.ktx2`);
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.anisotropy = 4;
  return texture;
}

export async function albedo(name, fallback) {
  if (loader && scans.has(name)) {
    try { return await decode(name, 512); }
    catch (error) { console.warn('Using JPEG for', name, error); }
  }
  return fallback();
}

export function trackAlbedo(name, pack, material) {
  if (!loader || !scans.has(name)) return;
  if (!bindings.has(name)) bindings.set(name, {pack, maps:new Set()});
  bindings.get(name).maps.add(material.map);
}

// Stagger replacement across separate tasks. Keep each clone's UV transform and the
// previous image until its replacement has successfully transcoded.
export async function streamCityTextures(profile) {
  const next = profile.mobile || profile.preference === 'performance' ? 512
    : profile.preference === 'cinematic' ? 2048 : 1024;
  if (next === size || !loader) return;
  size = next;
  const token = ++generation;
  for (const [name,{pack,maps}] of bindings) {
    await new Promise(resolve => setTimeout(resolve, 32));
    if (token !== generation) return;
    const resolution = name==='paving' ? next : Math.min(next,1024);
    if (!pack.map.isCompressedTexture || pack.map.image.width === resolution) continue;
    try {
      const replacement = await decode(name,resolution);
      if (token !== generation) { replacement.dispose(); return; }
      for (const map of [pack.map,...maps]) {
        if (!map.isCompressedTexture || !replacement.isCompressedTexture) continue;
        map.dispose();
        map.source = replacement.source;
        map.mipmaps = replacement.mipmaps;
        map.format = replacement.format;
        map.needsUpdate = true;
      }
    } catch (error) { console.warn('Keeping current scan for',name,error); }
  }
}
