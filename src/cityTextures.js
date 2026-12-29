import * as THREE from 'three';
import { KTX2Loader } from '../vendor/three/loaders/KTX2Loader.js';

// One transcoder pool serves the metric scans and KHR_texture_basisu in local GLBs.
let loader, size = 512, generation = 0;
const scans = new Map();
const clones = new WeakMap();

export function initCityTextures(renderer) {
  if (typeof Worker === 'undefined' || typeof WebAssembly === 'undefined') return;
  loader = new KTX2Loader().setTranscoderPath('vendor/three/libs/basis/')
    .setWorkerLimit(2).detectSupport(renderer);
}

export function cityTextureLoader() { return loader; }

const resolution = name => name === 'paving' ? size : Math.min(size, 1024);

async function decode(name, width) {
  const [map, normalMap, orm] = await Promise.all(['', '-nor', '-orm'].map(async suffix => {
    const texture = await loader.loadAsync(`assets/textures/city/${name}${suffix}-${width}.ktx2`);
    texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
    texture.colorSpace = suffix ? THREE.NoColorSpace : THREE.SRGBColorSpace;
    texture.anisotropy = 4;
    return texture;
  }));
  return { map, normalMap, orm };
}

export async function loadCityScan(name, fallback) {
  if (loader) {
    try {
      const pack = await decode(name, resolution(name));
      scans.set(name, pack);
      // A lazy transit load can span a change of quality.
      if (pack.map.image.width !== resolution(name)) upgrade(name, pack, generation);
      return pack;
    } catch (error) { console.warn('Using JPEG for', name, error); }
  }
  return fallback();
}

// The material library owns independent UV transforms. Its tinted/weather
// material clones already share the same textures, so register only here.
export function cloneCityMap(source, repeat) {
  const texture = source.clone();
  texture.repeat.setScalar(repeat);
  if (source.isCompressedTexture) {
    if (!clones.has(source)) clones.set(source, new Set());
    clones.get(source).add(new WeakRef(texture));
  }
  return texture;
}

function replace(texture, next) {
  texture.dispose();
  texture.source = next.source;
  texture.mipmaps = next.mipmaps;
  texture.format = next.format;
  texture.needsUpdate = true;
}

async function upgrade(name, pack, token) {
  const width = resolution(name);
  if (pack.map.image.width === width) return;
  try {
    const replacement = await decode(name, width);
    if (token !== generation) return;
    // Change all three channels together, never mixing resolutions mid-frame.
    for (const key of ['map', 'normalMap', 'orm']) {
      const source = pack[key], next = replacement[key];
      replace(source, next);
      const copies = clones.get(source);
      if (!copies) continue;
      for (const ref of copies) {
        const map = ref.deref();
        if (map) replace(map, next);
        else copies.delete(ref);
      }
    }
  } catch (error) { console.warn('Keeping current scan for', name, error); }
}

export async function streamCityTextures(profile) {
  const next = profile.mobile || profile.preference === 'performance' ? 512
    : profile.preference === 'cinematic' ? 2048 : 1024;
  if (next === size || !loader) return;
  size = next;
  const token = ++generation;
  for (const [name, pack] of scans) {
    await new Promise(resolve => setTimeout(resolve, 32));
    if (token !== generation) return;
    await upgrade(name, pack, token);
  }
}
