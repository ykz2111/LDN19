import * as T from 'three';
import {
  buildTreeVariantGeometries,
  shrubPrototypes,
  createBarkMaterial,
  createShrubBarkMaterial,
  createFoliageMaterial,
  createBlossomMaterial,
  bindSeasonalFoliageShader,
  bindSeasonalTurfShader
} from './vegetation.js';

// Golden plane, columnar lime, broad maple and copper beech. Neutral spray
// luminance + shared seasonal phenology uniforms transition every crown from
// bare winter timber to spring buds/blossom, summer green and November gold.
const habits = [
  { tint: 0xd19a3e, leaf: 0.38, spread: 4.2, flowering: false },
  { tint: 0x9aab52, leaf: 0.33, spread: 2.05, height: 12.4, flowering: true },
  { tint: 0xd26932, leaf: 0.405, spread: 3.85, flowering: false },
  { tint: 0xa2763a, leaf: 0.365, spread: 3.6, flowering: true }
];
const cache = [];
function prototype(index, far) {
  const key = index + (far ? 4 : 0);
  if (!cache[key]) {
    const tree = buildTreeVariantGeometries(index, 120 + index * 17, {
      ...habits[index],
      divergence: 1.04,
      compactTwigs: true,
      far
    });
    const suffix = far ? 'stand' : 'detail';
    tree.woodGeo.name = 'Park timber ' + suffix;
    tree.leafGeo.name = 'Park foliage ' + suffix;
    if (tree.blossomGeo) tree.blossomGeo.name = 'Park blossom ' + suffix;
    cache[key] = tree;
  }
  return cache[key];
}

const parkShrubCache = [];
function parkShrubPrototype(index) {
  const key = index % 4;
  if (!parkShrubCache[key]) {
    const raw = shrubPrototypes(4)[key];
    const woodGeo = raw.woodGeo.clone();
    woodGeo.name = 'Park shrub wood';
    parkShrubCache[key] = {
      woodGeo,
      leafGeo: raw.leafGeo,
      blossomGeo: raw.blossomGeo
    };
  }
  return parkShrubCache[key];
}

// A shared tuft of curved blades with a fixed base and a narrow tip.
function tuft() {
  const p = [], indices = [], uv = [];
  for (let i = 0; i < 15; i++) {
    const a = 2.4 * i, x = Math.cos(a), z = Math.sin(a), h = 0.5 + 0.36 * Math.cos(i * 4.3);
    const start = p.length / 3;
    for (let k = 0; k <= 3; k++) {
      const t = k / 3, r = 0.13 + 0.33 * t * t, w = 0.025 * (1 - 0.98 * t);
      for (const side of [-1, 1]) {
        p.push(x * r - z * w * side, h * t, z * r + x * w * side);
        uv.push((side + 1) / 2, t);
      }
      const j = start + k * 2;
      if (k) indices.push(j - 2, j - 1, j, j, j - 1, j + 1);
    }
  }
  const geo = new T.BufferGeometry();
  geo.setAttribute('position', new T.Float32BufferAttribute(p, 3));
  geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

const blades = tuft();
const bladeMat = bindSeasonalTurfShader(
  new T.MeshStandardMaterial({ roughness: 0.88, side: T.DoubleSide, name: 'park-herb-blades' }),
  { isBlades: true }
);
const caneMat = new T.MeshStandardMaterial({ roughness: 0.93, metalness: 0, name: 'bark-rose-cane' });
const fallback = bindSeasonalFoliageShader(
  new T.MeshStandardMaterial({ vertexColors: true, side: T.DoubleSide, name: 'foliage-park-fallback' }),
  { hasAnchor: true, kind: 'leaf', baseAlphaTest: 0 }
);
const fallbackBlossom = bindSeasonalFoliageShader(
  new T.MeshStandardMaterial({ vertexColors: true, side: T.DoubleSide, name: 'foliage-blossom-fallback' }),
  { hasAnchor: true, kind: 'blossom', baseAlphaTest: 0 }
);

let roseLeafMat = null;
function getRoseLeafMaterial() {
  if (roseLeafMat) return roseLeafMat;
  const base = typeof document === 'undefined' ? null : createFoliageMaterial('ovate', true);
  roseLeafMat = new T.MeshStandardMaterial({
    map: base?.map || null,
    alphaTest: base?.map ? 0.26 : 0,
    side: T.DoubleSide,
    roughness: 0.66,
    metalness: 0,
    vertexColors: true,
    color: 0xffffff,
    name: 'foliage-rose-spray'
  });
  bindSeasonalFoliageShader(roseLeafMat, {
    hasAnchor: false,
    kind: 'leaf',
    baseAlphaTest: base?.map ? 0.26 : 0,
    autumnBias: 0.08
  });
  return roseLeafMat;
}

export function plantTree(part, at, a, detail) {
  const index = Math.floor(a * 17) % habits.length;
  const tree = prototype(index, !detail);
  const bark = typeof document === 'undefined' ? caneMat : createBarkMaterial();
  const leaf = typeof document === 'undefined' ? fallback : createFoliageMaterial(tree.foliage, true);
  const width = 1.14 + 0.24 * Math.sin(13 * a), height = 1.04 + 0.18 * Math.cos(21 * a);
  const base = at(0, 0.01, 0);
  const shade = new T.Color(0xffffff).multiplyScalar(0.92 + 0.18 * Math.sin(a * 7));
  part(tree.woodGeo, bark, base, width, height, width, 0xc0ad95, a);
  part(tree.leafGeo, leaf, base, width, height, width, shade, a);
  if (detail && tree.blossomGeo) {
    const blossom = typeof document === 'undefined' ? fallbackBlossom : createBlossomMaterial();
    part(tree.blossomGeo, blossom, base, width, height, width, 0xffffff, a);
  }
  if (detail) {
    for (let j = 0; j < 7; j++) {
      const r = 0.42 + 0.31 * Math.sin(j * 4 + a) ** 2;
      part(blades, bladeMat, at(r * Math.sin(j), 0.005, r * Math.cos(j)), 0.68, 0.22, 0.68, 0x697737, j);
    }
    // Companion woodland hedgerow bush seated beside every third park specimen
    // tree, well within its root-flare skirt so paths stay 100% clear.
    if (Math.floor(a * 31) % 3 === 0) {
      const bush = parkShrubPrototype(Math.floor(a * 19));
      const shrubBark = typeof document === 'undefined' ? caneMat : createShrubBarkMaterial();
      const shrubLeaf = typeof document === 'undefined' ? fallback : createFoliageMaterial('ovate', true);
      const bx = 1.45 * Math.cos(a * 3.1), bz = 1.45 * Math.sin(a * 3.1);
      const sc = 0.78 + 0.18 * Math.sin(a * 11);
      const bushPos = at(bx, 0.01, bz);
      part(bush.woodGeo, shrubBark, bushPos, sc, sc, sc, 0x8c7762, a * 1.7);
      part(bush.leafGeo, shrubLeaf, bushPos, sc, sc, sc, shade, a * 1.7);
      if (bush.blossomGeo) {
        const blossom = typeof document === 'undefined' ? fallbackBlossom : createBlossomMaterial();
        part(bush.blossomGeo, blossom, bushPos, sc, sc, sc, 0xffffff, a * 1.7);
      }
    }
  }
}

export function plantRushes(part, at, a) {
  for (let j = -1; j <= 1; j++) {
    part(
      blades,
      bladeMat,
      at(j * 0.32, -0.21, 0.17 * Math.cos(j + a)),
      1.1,
      1.3 + 0.36 * Math.sin(a + j),
      1.1,
      j ? 0x85803f : 0x707535,
      a + j
    );
  }
}

// Layered, cupped petals share a recessed centre and overlap at their rims.
function rosette() {
  const p = [], indices = [], colors = [];
  for (let i = 0; i < 13; i++) {
    const a = 2.4 * i, r = 1 - i * 0.055, c = Math.cos(a), s = Math.sin(a);
    const start = p.length / 3;
    for (let k = 0; k < 3; k++) {
      const t = k * 0.5;
      for (let j = -1; j <= 1; j++) {
        const d = r * (0.08 + t * 0.92) * (1 - 0.18 * j * j), w = r * j * (0.12 + 0.48 * t);
        p.push(d * c - w * s, t * (0.49 + i * 0.035) + 0.12 * j * j, d * s + w * c);
        const value = 0.38 + t * 0.62;
        colors.push(value, value, value);
      }
    }
    for (const n of [0, 1, 3, 4]) {
      const j = start + n;
      indices.push(j, j + 1, j + 3, j + 3, j + 1, j + 4);
    }
  }
  const geo = new T.BufferGeometry();
  geo.setAttribute('position', new T.Float32BufferAttribute(p, 3));
  geo.setAttribute('color', new T.Float32BufferAttribute(colors, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

const bloom = rosette();
const petalMat = bindSeasonalFoliageShader(
  new T.MeshStandardMaterial({ roughness: 0.72, side: T.DoubleSide, vertexColors: true, name: 'rose-petals' }),
  { hasAnchor: false, kind: 'summerBloom', baseAlphaTest: 0 }
);
const spray = new T.PlaneGeometry(1, 1);
spray.translate(0, 0.5, 0);
spray.setAttribute('color', new T.Float32BufferAttribute([
  1, 1, 1, 1, 1, 1, 0.78, 0.82, 0.74, 0.78, 0.82, 0.74
], 3));
const stem = new T.CylinderGeometry(0.65, 1, 1, 5, 1, true);

export function roseBush({ part, beam }, at, j, k, h, a) {
  const leaf = getRoseLeafMaterial();
  const phase = a + j * 5.7 + k * 1.7;
  const base = at(j, 0.2, k);
  for (let i = 0; i < 6; i++) {
    const angle = phase + i * 2.4, r = i === 0 ? 0.08 : 0.36;
    const u = j + r * Math.sin(angle), v = k + r * Math.cos(angle);
    const size = h * (1.46 + 0.33 * Math.sin(i + phase));
    const tip = at(u, 0.2 + size, v);
    // Woody rose cane + secondary forked lateral twig so bare winter rose beds
    // read as authentic pruned woody bushes.
    beam(base, tip, 0.019, 0.019, 0x5c4632, caneMat, stem);
    const forkNode = base.clone().lerp(tip, 0.54);
    const forkTip = at(
      u + 0.16 * Math.cos(angle + 0.7),
      0.2 + size * 0.86,
      v - 0.16 * Math.sin(angle + 0.7)
    );
    beam(forkNode, forkTip, 0.011, 0.011, 0x4e3b2a, caneMat, stem);

    for (let n = 0; n < 3; n++) {
      const rot = new T.Quaternion().setFromEuler(new T.Euler(0.47, angle + n * 2.4, 0, 'YXZ'));
      part(spray, leaf, base.clone().lerp(tip, 0.22 + n * 0.26), 0.64, 0.52, 1, 0xffffff, rot);
    }
    if (i % 2 === 0) {
      const tilt = new T.Quaternion().setFromEuler(new T.Euler(0.47, angle, 0.24, 'YXZ'));
      part(bloom, petalMat, tip, 0.13, 0.15, 0.13, a > 3 ? 0xe43d53 : 0xffb498, tilt);
    }
  }
}
