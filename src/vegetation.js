import * as THREE from 'three';
import { worldEcology } from './ecology.js';

// Pipe-model street/park trees and multi-stem deciduous shrubs for Wembley,
// Marylebone Road, Regent's Park, Canary Wharf and residence courtyards.
// Growth is a queued hierarchy: root flare, golden-angle scaffold, area-conserving
// child radii, fine winter twigs, and petiole-anchored leaf/blossom cards driven
// continuously by the multi-day seasonal phenology uniforms in worldEcology.

const GOLDEN = 2.399963229728653;

function prng(seed) {
  let s = (seed >>> 0) || 1;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function appendTube(acc, p0, p1, r0, r1, segs, v0, hint) {
  const dir = new THREE.Vector3().subVectors(p1, p0);
  const len = dir.length();
  if (len < 0.012 || r1 < 0.0025) return 0;
  dir.multiplyScalar(1 / len);
  let tangent = hint ? hint.clone().cross(dir) : new THREE.Vector3();
  if (tangent.lengthSq() < 1e-6) {
    const up = Math.abs(dir.y) > 0.92 ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 1, 0);
    tangent = up.cross(dir);
  }
  tangent.normalize();
  const bitangent = new THREE.Vector3().crossVectors(dir, tangent).normalize();
  const base = acc.pos.length / 3;
  const uRepeats = Math.max(1, (Math.PI * (r0 + r1)) / 0.42);
  for (let ring = 0; ring < 2; ring++) {
    const p = ring === 0 ? p0 : p1;
    const r = ring === 0 ? r0 : r1;
    const v = (v0 + ring * len) / 0.62;
    for (let i = 0; i <= segs; i++) {
      const a = (i / segs) * Math.PI * 2;
      const ca = Math.cos(a);
      const sa = Math.sin(a);
      const nx = tangent.x * ca + bitangent.x * sa;
      const ny = tangent.y * ca + bitangent.y * sa;
      const nz = tangent.z * ca + bitangent.z * sa;
      acc.pos.push(p.x + nx * r, p.y + ny * r, p.z + nz * r);
      acc.norm.push(nx, ny, nz);
      acc.uv.push((i / segs) * uRepeats, v);
    }
  }
  const stride = segs + 1;
  for (let i = 0; i < segs; i++) {
    const a = base + i;
    const b = a + 1;
    const c = a + stride;
    const d = b + stride;
    acc.idx.push(a, b, c, b, d, c);
  }
  return len;
}

function sampleByY(pts, radii, y) {
  for (let i = 0; i < pts.length - 1; i++) {
    const y0 = pts[i].y;
    const y1 = pts[i + 1].y;
    if (y <= y1 || i === pts.length - 2) {
      const t = THREE.MathUtils.clamp((y - y0) / Math.max(1e-4, y1 - y0), 0, 1);
      return {
        p: pts[i].clone().lerp(pts[i + 1], t),
        r: radii[i] + (radii[i + 1] - radii[i]) * t
      };
    }
  }
  return { p: pts[pts.length - 1].clone(), r: radii[radii.length - 1] };
}

function samplePath(path, t) {
  const max = Math.max(1, path.length - 1);
  const f = THREE.MathUtils.clamp(t, 0, 1) * max;
  const i = Math.min(max - 1, Math.floor(f));
  const u = f - i;
  const dir = path[i + 1].p.clone().sub(path[i].p);
  if (dir.lengthSq() < 1e-8) dir.set(0, 1, 0);
  else dir.normalize();
  return {
    p: path[i].p.clone().lerp(path[i + 1].p, u),
    r: path[i].r + (path[i + 1].r - path[i].r) * u,
    dir
  };
}

function sideAxis(dir, angle) {
  const up = Math.abs(dir.y) > 0.88 ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 1, 0);
  const t = new THREE.Vector3().crossVectors(up, dir).normalize();
  const b = new THREE.Vector3().crossVectors(dir, t);
  return t.multiplyScalar(Math.cos(angle)).addScaledVector(b, Math.sin(angle));
}

function leafValueShade(rand) {
  // Neutral botanical value variation; seasonal pigments are driven dynamically
  // by the phenology shader so every tree transitions across all four seasons.
  const roll = rand();
  const v = roll > 0.86 ? 1.06 : roll < 0.14 ? 0.78 : 0.88 + rand() * 0.18;
  const warm = 0.96 + (roll - 0.5) * 0.10;
  return new THREE.Color(v * warm, v, v * (2 - warm));
}

function appendLeafCard(acc, petiole, normal, size, exposure, rand, skip = false) {
  const n = normal.clone();
  if (n.lengthSq() < 1e-8) n.set(0, 1, 0);
  n.normalize();
  const tip = new THREE.Vector3(0, 1, 0).addScaledVector(n, -0.25);
  tip.add(sideAxis(n, rand() * Math.PI * 2).multiplyScalar(0.18));
  tip.addScaledVector(n, -tip.dot(n));
  if (tip.lengthSq() < 1e-8) tip.set(1, 0, 0);
  tip.normalize();
  const side = new THREE.Vector3().crossVectors(n, tip).normalize();
  const color = leafValueShade(rand);
  const w = size * 0.46;
  const h = size;
  const curl = (rand() - 0.5) * size * 0.16;
  const rank = THREE.MathUtils.clamp(exposure * 0.74 + rand() * 0.28, 0.02, 0.97);
  if (skip) return; // Retain identical growth RNG for pruned far-tier cards.
  const corners = [
    [-w, 0, 0, 0, 0],
    [w, 0, 0, 1, 0],
    [w * 0.7, h, curl, 1, 1],
    [-w * 0.7, h, curl, 0, 1]
  ];
  const base = acc.pos.length / 3;
  for (const [lx, ly, lz, u, v] of corners) {
    acc.pos.push(
      petiole.x + side.x * lx + tip.x * ly + n.x * lz,
      petiole.y + side.y * lx + tip.y * ly + n.y * lz,
      petiole.z + side.z * lx + tip.z * ly + n.z * lz
    );
    acc.norm.push(n.x, n.y, n.z);
    acc.uv.push(u, v);
    acc.col.push(color.r, color.g, color.b);
    acc.anchor.push(petiole.x, petiole.y, petiole.z, rank);
  }
  acc.idx.push(base, base + 1, base + 2, base, base + 2, base + 3);
}

function scatterLeaves(acc, path, crownCenter, spec, rand, fromT = 0.22) {
  const stations = 4;
  const invSpread = 1 / Math.max(0.6, spec.spread * 1.15);
  for (let i = 0; i < stations; i++) {
    const t = fromT + (i / (stations - 1)) * (0.98 - fromT);
    const sample = samplePath(path, t);
    const outwardVec = sample.p.clone().sub(crownCenter);
    const dist = outwardVec.length();
    const outward = dist < 0.1 ? new THREE.Vector3(0, 1, 0) : outwardVec.multiplyScalar(1 / dist);
    const exposure = THREE.MathUtils.clamp(0.32 * t + 0.68 * (dist * invSpread), 0.04, 0.98);
    const cards = i === stations - 1 ? 3 : 2;
    for (let c = 0; c < cards; c++) {
      const jitter = new THREE.Vector3(rand() - 0.5, rand() * 0.55 + 0.15, rand() - 0.5).normalize();
      const normal = jitter.lerp(outward, 0.48).normalize();
      const petiole = sample.p.clone().addScaledVector(normal, 0.015 + rand() * 0.02);
      const size = spec.leaf * (1.96 + rand() * 0.72);
      appendLeafCard(
        acc,
        petiole,
        normal,
        spec.far ? size * 2.35 : size,
        exposure,
        rand,
        spec.far && (i !== 2 || c !== 0)
      );
    }
  }
}

function extrudeBranch(wood, job, rand) {
  const sections = job.level === 1 ? 3 : 2;
  const path = [{ p: job.p.clone(), r: job.rad, dir: job.dir.clone() }];
  let p = job.p.clone();
  let dir = job.dir.clone();
  let rad = job.rad;
  let hint = new THREE.Vector3(0, 1, 0);
  let v = 0;
  for (let s = 0; s < sections; s++) {
    const step = job.len / sections;
    const side = sideAxis(dir, rand() * Math.PI * 2);
    const lift = job.level >= 3 ? -0.05 : 0.1 + job.level * 0.03;
    dir = dir.clone()
      .addScaledVector(side, (rand() - 0.5) * (job.level === 1 ? 0.16 : 0.28))
      .add(new THREE.Vector3(0, lift, 0))
      .normalize();
    const next = p.clone().addScaledVector(dir, step);
    const nextR = Math.max(job.minR ?? 0.008, rad * (0.6 + rand() * 0.08));
    const segs = job.level === 1 ? 6 : 5;
    const grown = wood && appendTube(wood, p, next, rad, nextR, segs, v, hint);
    v += grown || step;
    p = next;
    rad = nextR;
    hint = tangentHint(dir);
    path.push({ p: p.clone(), r: rad, dir: dir.clone() });
  }
  return path;
}

function tangentHint(dir) {
  const up = Math.abs(dir.y) > 0.92 ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 1, 0);
  return new THREE.Vector3().crossVectors(up, dir).normalize();
}

const SPECIES = [
  { foliage: 'palmate', trunkH: 4.05, trunkR: 0.26, height: 11.2, boughs: 7, spread: 3.7, leaf: 0.145, tint: 0x6d914c },
  { foliage: 'ovate', trunkH: 3.55, trunkR: 0.15, height: 9.6, boughs: 8, spread: 2.35, leaf: 0.09, tint: 0x5c7c3e },
  { foliage: 'palmate', trunkH: 3.6, trunkR: 0.18, height: 9.2, boughs: 6, spread: 3.05, leaf: 0.11, tint: 0x7d8c46 },
  { foliage: 'ovate', trunkH: 3.8, trunkR: 0.2, height: 10.4, boughs: 6, spread: 3.35, leaf: 0.12, tint: 0x6a8f4e }
];

function toGeometry(acc, withColor) {
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(acc.pos, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(acc.norm, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(acc.uv, 2));
  if (withColor) geo.setAttribute('color', new THREE.Float32BufferAttribute(acc.col, 3));
  if (acc.anchor?.length) geo.setAttribute('aLeafAnchor', new THREE.Float32BufferAttribute(acc.anchor, 4));
  geo.setIndex(acc.idx);
  if (acc.pos.length) geo.computeBoundingSphere();
  return geo;
}

export function buildTreeVariantGeometries(variantIndex, seed = 17, options = {}) {
  const spec = { ...SPECIES[variantIndex % SPECIES.length], ...options };
  const rand = prng((seed + variantIndex * 91) >>> 0);
  const wood = { pos: [], norm: [], uv: [], idx: [] };
  const leaves = { pos: [], norm: [], uv: [], col: [], anchor: [], idx: [] };
  const blossoms = { pos: [], norm: [], uv: [], col: [], anchor: [], idx: [] };
  const height = spec.height * (0.9 + rand() * 0.16);
  const lean = (rand() - 0.5) * 0.22;
  const leanZ = (rand() - 0.5) * 0.22;
  const trunkTop = spec.trunkH * (0.94 + rand() * 0.08);
  const crownCenter = new THREE.Vector3(lean * 0.6, trunkTop + (height - trunkTop) * 0.42, leanZ * 0.6);

  const pts = [
    new THREE.Vector3(0, -0.16, 0),
    new THREE.Vector3(lean * 0.12, 0.42, leanZ * 0.12),
    new THREE.Vector3(lean * 0.4, trunkTop * 0.58, leanZ * 0.4),
    new THREE.Vector3(lean, trunkTop, leanZ),
    new THREE.Vector3(lean * 1.05, trunkTop + (height - trunkTop) * 0.48, leanZ * 1.05),
    new THREE.Vector3(lean * 0.7, height * 0.93, leanZ * 0.7)
  ];
  const radii = [
    spec.trunkR * 1.62,
    spec.trunkR * 1.18,
    spec.trunkR * 0.94,
    spec.trunkR * 0.58,
    spec.trunkR * 0.24,
    spec.trunkR * 0.06
  ];
  let v = 0;
  let hint = new THREE.Vector3(1, 0, 0);
  for (let i = 0; i < pts.length - 1; i++) {
    v += appendTube(wood, pts[i], pts[i + 1], radii[i], radii[i + 1], 8, v, hint);
    hint = tangentHint(pts[i + 1].clone().sub(pts[i]));
  }
  for (let i = 0; i < 3; i++) {
    const az = i * GOLDEN + 0.4;
    const root = new THREE.Vector3(Math.cos(az) * 0.06, 0.02, Math.sin(az) * 0.06);
    const end = new THREE.Vector3(Math.cos(az) * 0.38, -0.1, Math.sin(az) * 0.38);
    appendTube(wood, root, end, spec.trunkR * 0.26, 0.02, 5, 0, new THREE.Vector3(0, 1, 0));
  }

  const queue = [];
  const n = spec.boughs;
  for (let i = 0; i < n; i++) {
    const yTarget = 3.2 + (i / Math.max(1, n - 1)) * (height * 0.76 - 3.2);
    const attach = sampleByY(pts, radii, yTarget);
    const az = i * GOLDEN + (rand() - 0.5) * 0.2;
    const pitch = 0.2 + rand() * 0.38;
    const dir = new THREE.Vector3(
      Math.cos(az) * Math.cos(pitch),
      Math.sin(pitch),
      Math.sin(az) * Math.cos(pitch)
    ).normalize();
    queue.push({
      p: attach.p.clone().addScaledVector(dir, -attach.r * 0.22),
      dir,
      len: spec.spread * (0.7 + rand() * 0.3),
      rad: Math.max(0.03, attach.r * 0.4),
      level: 1
    });
  }

  const blossomRand = prng((seed * 13 + variantIndex * 53 + 7) >>> 0);
  const flowering = spec.flowering ?? (spec.foliage === 'ovate');

  let guard = 0;
  while (queue.length && guard++ < 900) {
    const job = queue.shift();
    // Keep RNG consumption identical at both distances. The far tier
    // connects each scaffold with one taper and omits the fine twigs.
    const twig = options.compactTwigs && job.level === 3;
    const path = extrudeBranch(options.far || twig ? null : wood, job, rand);
    if (options.far && job.level < 3) {
      appendTube(wood, job.p, path.at(-1).p, job.rad, path.at(-1).r, 5, 0);
    }
    if (twig && !options.far) {
      appendTube(wood, job.p, path.at(-1).p, job.rad, path.at(-1).r, 4, 0);
    }
    if (job.level >= 3) {
      scatterLeaves(leaves, path, crownCenter, spec, rand, 0.18);
      if (flowering && !options.far && blossomRand() < 0.52) {
        const s = samplePath(path, 0.58 + blossomRand() * 0.36);
        const out = s.p.clone().sub(crownCenter).normalize();
        appendLeafCard(blossoms, s.p, out, spec.leaf * (1.75 + blossomRand() * 0.65), 0.35 + blossomRand() * 0.5, blossomRand);
      }
      continue;
    }
    const kids = job.level === 1 ? 3 : 2;
    for (let k = 0; k < kids; k++) {
      const t = 0.36 + (k / Math.max(1, kids - 1)) * 0.54;
      const sample = samplePath(path, t);
      const side = sideAxis(sample.dir, k * GOLDEN + rand() * 0.4);
      const childDir = sample.dir.clone()
        .addScaledVector(side, (spec.divergence ?? 0.48) + rand() * 0.32)
        .add(new THREE.Vector3(0, job.level === 1 ? 0.28 + rand() * 0.22 : 0.16 + rand() * 0.28, 0))
        .normalize();
      queue.push({
        p: sample.p.clone().addScaledVector(sample.dir, -sample.r * 0.3),
        dir: childDir,
        len: job.len * (job.level === 1 ? 0.46 + rand() * 0.16 : 0.4 + rand() * 0.16),
        rad: Math.max(0.01, sample.r * Math.sqrt(1 / kids) * 1.08),
        level: job.level + 1
      });
    }
    if (job.level === 2) scatterLeaves(leaves, path, crownCenter, spec, rand, 0.5);
  }

  return {
    woodGeo: toGeometry(wood, false),
    leafGeo: toGeometry(leaves, true),
    blossomGeo: blossoms.idx.length ? toGeometry(blossoms, true) : null,
    foliage: spec.foliage,
    leafCount: leaves.idx.length / 6
  };
}

// Multi-stem deciduous British hedgerow/park shrubs (hawthorn, dogwood, hazel).
// Many woody stems emerge from one root crown and fork into fine winter twigs
// so when winter strips all leaves, bushes stand as authentic bare wood.
const SHRUB_SPECIES = [
  { stems: 8, height: 1.28, spread: 1.05, stemR: 0.026, leaf: 0.072, flowering: true },
  { stems: 10, height: 1.05, spread: 1.18, stemR: 0.022, leaf: 0.065, flowering: false },
  { stems: 7, height: 1.48, spread: 0.96, stemR: 0.028, leaf: 0.078, flowering: true },
  { stems: 9, height: 1.16, spread: 1.10, stemR: 0.024, leaf: 0.068, flowering: true }
];

export function buildShrubVariantGeometries(variantIndex, seed = 211, options = {}) {
  const spec = { ...SHRUB_SPECIES[variantIndex % SHRUB_SPECIES.length], ...options };
  const rand = prng((seed + variantIndex * 131) >>> 0);
  const wood = { pos: [], norm: [], uv: [], idx: [] };
  const leaves = { pos: [], norm: [], uv: [], col: [], anchor: [], idx: [] };
  const blossoms = { pos: [], norm: [], uv: [], col: [], anchor: [], idx: [] };
  const crownCenter = new THREE.Vector3(0, spec.height * 0.42, 0);

  const queue = [];
  for (let i = 0; i < spec.stems; i++) {
    const az = i * GOLDEN + (rand() - 0.5) * 0.35;
    const radial = 0.03 + rand() * 0.07;
    const pitch = 0.46 + rand() * 0.52;
    const dir = new THREE.Vector3(
      Math.cos(az) * Math.cos(pitch),
      Math.sin(pitch),
      Math.sin(az) * Math.cos(pitch)
    ).normalize();
    queue.push({
      p: new THREE.Vector3(Math.cos(az) * radial, -0.035, Math.sin(az) * radial),
      dir,
      len: spec.height * (0.52 + rand() * 0.28),
      rad: spec.stemR * (0.85 + rand() * 0.3),
      minR: 0.0035,
      level: 1
    });
  }

  let guard = 0;
  while (queue.length && guard++ < 420) {
    const job = queue.shift();
    const path = extrudeBranch(wood, job, rand);
    if (job.level >= 3) {
      scatterLeaves(leaves, path, crownCenter, spec, rand, 0.14);
      if (spec.flowering && rand() < 0.46) {
        const s = samplePath(path, 0.52 + rand() * 0.42);
        const out = s.p.clone().sub(crownCenter);
        if (out.lengthSq() < 1e-4) out.set(0, 1, 0);
        else out.normalize();
        appendLeafCard(blossoms, s.p, out, spec.leaf * (1.55 + rand() * 0.5), 0.3 + rand() * 0.55, rand);
      }
      continue;
    }
    const kids = job.level === 1 ? 3 : 2;
    for (let k = 0; k < kids; k++) {
      const t = 0.28 + (k / Math.max(1, kids - 1)) * 0.62;
      const sample = samplePath(path, t);
      const side = sideAxis(sample.dir, k * GOLDEN + rand() * 0.55);
      const childDir = sample.dir.clone()
        .addScaledVector(side, 0.52 + rand() * 0.34)
        .add(new THREE.Vector3(0, job.level === 1 ? 0.12 + rand() * 0.18 : 0.04 + rand() * 0.16, 0))
        .normalize();
      queue.push({
        p: sample.p.clone().addScaledVector(sample.dir, -sample.r * 0.35),
        dir: childDir,
        len: job.len * (job.level === 1 ? 0.56 + rand() * 0.18 : 0.48 + rand() * 0.18),
        rad: Math.max(0.0045, sample.r * Math.sqrt(1 / kids) * 1.05),
        minR: 0.0032,
        level: job.level + 1
      });
    }
    if (job.level === 2) scatterLeaves(leaves, path, crownCenter, spec, rand, 0.38);
  }

  return {
    woodGeo: toGeometry(wood, false),
    leafGeo: toGeometry(leaves, true),
    blossomGeo: blossoms.idx.length ? toGeometry(blossoms, true) : null
  };
}

const prototypes = [];
export function streetTreePrototypes(count = 8) {
  for (let i = prototypes.length; i < count; i++) {
    prototypes.push(buildTreeVariantGeometries(i % SPECIES.length, 40 + i * 89));
  }
  return prototypes.slice(0, count);
}

const shrubCache = [];
export function shrubPrototypes(count = 4) {
  for (let i = shrubCache.length; i < count; i++) {
    shrubCache.push(buildShrubVariantGeometries(i % SHRUB_SPECIES.length, 211 + i * 97));
  }
  return shrubCache.slice(0, count);
}

function canvasMap(draw) {
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  draw(canvas.getContext('2d'), 256, 256);
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 8;
  map.wrapS = map.wrapT = THREE.ClampToEdgeWrapping;
  map.flipY = true;
  return map;
}

// Neutral luminance leaf silhouettes preserve vein relief while allowing the
// seasonal fragment shader to blend smoothly across spring, summer, autumn and frost.
function drawPalmate(g, w, h) {
  g.clearRect(0, 0, w, h);
  g.save();
  g.translate(w * 0.5, h * 0.9);
  g.scale(1, -1);
  const grad = g.createLinearGradient(0, 0, 0, 200);
  grad.addColorStop(0, '#969a8e');
  grad.addColorStop(0.45, '#cfd2c6');
  grad.addColorStop(1, '#f4f5ec');
  g.fillStyle = grad;
  const lobe = (angle, len, width) => {
    g.save();
    g.rotate(angle);
    g.beginPath();
    g.moveTo(0, 16);
    g.bezierCurveTo(width, 34, width * 0.72, len * 0.62, 0, len);
    g.bezierCurveTo(-width * 0.72, len * 0.62, -width, 34, 0, 16);
    g.fill();
    g.restore();
  };
  lobe(0, 186, 30);
  lobe(0.58, 148, 26);
  lobe(-0.58, 148, 26);
  lobe(1.12, 108, 20);
  lobe(-1.12, 108, 20);
  g.strokeStyle = 'rgba(72, 74, 62, 0.72)';
  g.lineWidth = 1.8;
  g.lineCap = 'round';
  for (const [angle, len] of [[0, 170], [0.58, 132], [-0.58, 132], [1.12, 92], [-1.12, 92]]) {
    g.beginPath();
    g.moveTo(0, 22);
    g.lineTo(Math.sin(angle) * len * 0.72, 22 + Math.cos(angle) * len * 0.72);
    g.stroke();
  }
  g.strokeStyle = '#7b7462';
  g.lineWidth = 3.2;
  g.beginPath();
  g.moveTo(0, 0);
  g.lineTo(0, 28);
  g.stroke();
  g.restore();
}

function drawOvate(g, w, h) {
  g.clearRect(0, 0, w, h);
  g.save();
  g.translate(w * 0.5, h * 0.9);
  g.scale(1, -1);
  const grad = g.createLinearGradient(0, 0, 18, 190);
  grad.addColorStop(0, '#919589');
  grad.addColorStop(0.52, '#cacdc1');
  grad.addColorStop(1, '#f2f3ea');
  g.fillStyle = grad;
  g.beginPath();
  g.moveTo(0, 8);
  g.bezierCurveTo(54, 28, 46, 120, 0, 188);
  g.bezierCurveTo(-46, 120, -54, 28, 0, 8);
  g.fill();
  g.strokeStyle = 'rgba(68, 70, 58, 0.68)';
  g.lineWidth = 1.6;
  g.beginPath();
  g.moveTo(0, 18);
  g.lineTo(0, 176);
  g.stroke();
  for (let i = 1; i <= 6; i++) {
    const y = 28 + i * 22;
    g.beginPath();
    g.moveTo(0, y);
    g.lineTo(16 + i, y + 14);
    g.moveTo(0, y);
    g.lineTo(-16 - i, y + 14);
    g.stroke();
  }
  g.strokeStyle = '#78715f';
  g.lineWidth = 3;
  g.beginPath();
  g.moveTo(0, 0);
  g.lineTo(0, 16);
  g.stroke();
  g.restore();
}

function drawBlossomSpray(g, w, h) {
  g.clearRect(0, 0, w, h);
  const flower = (cx, cy, r, blush, alpha) => {
    g.save();
    g.globalAlpha = alpha;
    g.translate(cx, cy);
    for (let p = 0; p < 5; p++) {
      g.save();
      g.rotate((p * Math.PI * 2) / 5 + 0.2);
      const grad = g.createRadialGradient(0, r * 0.25, r * 0.08, 0, r * 0.55, r);
      grad.addColorStop(0, blush ? '#f4b5c8' : '#fde5ec');
      grad.addColorStop(0.65, blush ? '#fbdde7' : '#fff7fa');
      grad.addColorStop(1, '#ffffff');
      g.fillStyle = grad;
      g.beginPath();
      g.moveTo(0, r * 0.12);
      g.bezierCurveTo(r * 0.52, r * 0.28, r * 0.48, r * 0.92, 0, r);
      g.bezierCurveTo(-r * 0.48, r * 0.92, -r * 0.52, r * 0.28, 0, r * 0.12);
      g.fill();
      g.restore();
    }
    // Warm receptacle & stamen cluster
    g.fillStyle = '#d97c8e';
    g.beginPath();
    g.arc(0, 0, r * 0.18, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = '#f3d16b';
    for (let s = 0; s < 6; s++) {
      const a = (s * Math.PI) / 3;
      g.beginPath();
      g.arc(Math.cos(a) * r * 0.22, Math.sin(a) * r * 0.22, r * 0.06, 0, Math.PI * 2);
      g.fill();
    }
    g.restore();
  };
  g.strokeStyle = '#5f463c';
  g.lineWidth = 3.5;
  g.beginPath();
  g.moveTo(128, 250);
  g.quadraticCurveTo(124, 155, 130, 68);
  g.stroke();
  flower(128, 198, 46, true, 0.99);
  flower(88, 156, 42, false, 0.92);
  flower(166, 148, 44, true, 0.86);
  flower(106, 102, 40, true, 0.76);
  flower(152, 92, 38, false, 0.68);
  flower(128, 56, 34, true, 0.56);
}

const leafWind = { value: new THREE.Vector2() };
export function setLeafWind(time, strength) {
  leafWind.value.set(time, strength);
}

// Reusable shader binder for any MeshStandardMaterial representing deciduous
// leaves, shrubs, living-wall foliage, spring blossoms or summer blooms.
export function bindSeasonalFoliageShader(material, {
  hasAnchor = false,
  kind = 'leaf',
  baseAlphaTest = 0.26,
  autumnBias = 0.0
} = {}) {
  if (!material || material.userData.seasonalShaderBound) return material;
  material.userData.seasonalShaderBound = true;
  material.userData.seasonalHasAnchor = hasAnchor;
  material.userData.seasonalWind = leafWind;
  worldEcology.registerFoliageMaterial(material, { kind, baseAlphaTest });
  const prevCompile = material.onBeforeCompile;
  const prevKey = material.customProgramCacheKey;
  const uEco = worldEcology.uniforms;

  material.onBeforeCompile = function (shader, renderer) {
    prevCompile?.call(this, shader, renderer);
    shader.uniforms.leafWind = leafWind;
    shader.uniforms.uEcoCanopy = uEco.uCanopy;
    shader.uniforms.uEcoFreshness = uEco.uFreshness;
    shader.uniforms.uEcoSenescence = uEco.uSenescence;
    shader.uniforms.uEcoGrowing = uEco.uGrowing;
    shader.uniforms.uEcoBlossom = uEco.uBlossom;
    shader.uniforms.uEcoSummerBloom = uEco.uSummerBloom;

    const headerVert = `
      uniform vec2 leafWind;
      uniform float uEcoCanopy, uEcoFreshness, uEcoSenescence, uEcoGrowing, uEcoBlossom, uEcoSummerBloom;
      ${hasAnchor ? 'attribute vec4 aLeafAnchor;' : ''}
      varying float vTreeSeed;
      varying float vCardRank;
    `;

    shader.vertexShader = headerVert + '\n' + shader.vertexShader.replace('#include <begin_vertex>', `
      #include <begin_vertex>
      vec3 ecoOrigin = modelMatrix[3].xyz;
      #ifdef USE_INSTANCING
        ecoOrigin = (modelMatrix * instanceMatrix[3]).xyz;
      #endif
      vTreeSeed = fract(sin(dot(ecoOrigin.xz, vec2(12.9898, 78.233))) * 43758.5453);
      ${hasAnchor
        ? 'vec3 ecoAnchor = aLeafAnchor.xyz; float ecoRank = aLeafAnchor.w;'
        : `vec3 ecoAnchor = vec3(0.0);
           float ecoRank = 0.35;
           #ifdef USE_INSTANCING
             ecoRank = clamp(0.04 + 0.92 * fract(float(gl_InstanceID) * 0.61803399 + vTreeSeed * 0.37), 0.03, 0.96);
           #endif`
      }
      vCardRank = ecoRank;
      ${kind === 'blossom'
        ? `float ecoCardScale = clamp((uEcoBlossom - ecoRank * 0.46) / 0.48, 0.0, 1.0);`
        : kind === 'summerBloom'
        ? `float ecoCardScale = clamp((uEcoSummerBloom - ecoRank * 0.44) / 0.48, 0.0, 1.0);`
        : `float budScale = clamp((uEcoCanopy - ecoRank * 0.42) / 0.44, 0.0, 1.0);
           float abscise = smoothstep(ecoRank - 0.03, ecoRank + 0.07, uEcoCanopy);
           float witherCurl = 1.0 - 0.22 * uEcoSenescence * (1.0 - smoothstep(ecoRank, min(1.0, ecoRank + 0.28), uEcoCanopy));
           float matureScale = abscise * witherCurl;
           float ecoCardScale = mix(matureScale, budScale, uEcoGrowing);
           transformed.y -= 0.038 * uEcoSenescence * (1.0 - uEcoGrowing) * (1.0 - ecoCardScale * 0.35) * max(0.0, transformed.y - ecoAnchor.y);`
      }
      transformed = mix(ecoAnchor, transformed, ecoCardScale);
      if (leafWind.y > 0.0 && ecoCardScale > 0.01) {
        float phase = position.x * 1.7 + position.z + position.y * 0.7 + ecoOrigin.x * 0.22 + ecoOrigin.z * 0.14;
        float flex = ${hasAnchor ? 'uv.y' : 'clamp(length(transformed - ecoAnchor) * 2.5, 0.0, 1.0)'};
        transformed.xz += vec2(0.014, 0.007) * leafWind.y * flex * ecoCardScale * sin(phase + leafWind.x * 3.2);
      }
    `);

    const headerFrag = `
      uniform float uEcoCanopy, uEcoFreshness, uEcoSenescence, uEcoBlossom, uEcoSummerBloom;
      varying float vTreeSeed;
      varying float vCardRank;
    `;

    const pigmentBody = kind === 'leaf' ? `
      float speciesHue = fract(vTreeSeed + ${autumnBias.toFixed(3)} + vCardRank * 0.19);
      vec3 summerPigment = mix(vec3(0.19, 0.38, 0.13), vec3(0.36, 0.54, 0.21), fract(vTreeSeed * 3.7 + vCardRank * 0.31));
      vec3 springPigment = mix(vec3(0.42, 0.69, 0.22), vec3(0.60, 0.80, 0.30), fract(vCardRank * 2.3 + vTreeSeed));
      vec3 autumnGold = vec3(0.83, 0.60, 0.20);
      vec3 autumnCopper = vec3(0.79, 0.33, 0.14);
      vec3 autumnOlive = vec3(0.58, 0.62, 0.24);
      vec3 autumnRusset = vec3(0.60, 0.34, 0.16);
      vec3 autumnPigment = speciesHue < 0.34
        ? mix(autumnGold, autumnOlive, speciesHue / 0.34)
        : speciesHue < 0.72
        ? mix(autumnOlive, autumnCopper, (speciesHue - 0.34) / 0.38)
        : mix(autumnCopper, autumnRusset, (speciesHue - 0.72) / 0.28);
      vec3 frostDeadPigment = mix(vec3(0.37, 0.26, 0.16), vec3(0.46, 0.34, 0.21), vCardRank);
      float deadBlend = smoothstep(0.52, 0.06, uEcoCanopy) * smoothstep(0.65, 0.98, uEcoSenescence);
      vec3 seasonalPigment = mix(
        mix(summerPigment, springPigment, uEcoFreshness),
        mix(autumnPigment, frostDeadPigment, deadBlend),
        smoothstep(0.04, 0.94, uEcoSenescence * (0.76 + 0.42 * vCardRank))
      );
      diffuseColor.rgb *= seasonalPigment * 1.42;
    ` : '';

    shader.fragmentShader = headerFrag + '\n'
      + shader.fragmentShader
        .replace('#include <map_fragment>', `#include <map_fragment>\n${pigmentBody}`)
        .replace('#include <opaque_fragment>', `
          if (!gl_FrontFacing) outgoingLight += diffuseColor.rgb * reflectedLight.indirectDiffuse * vec3(0.32, 0.50, 0.20);
          #include <opaque_fragment>
        `);
  };

  material.customProgramCacheKey = () =>
    `${prevKey ? prevKey.call(material) : material.name}-eco-v2-${kind}-${hasAnchor ? 1 : 0}-${autumnBias.toFixed(2)}`;
  material.needsUpdate = true;
  return material;
}

// Reusable shader binder for grass tufts, reeds, and mowed park/courtyard lawns.
export function bindSeasonalTurfShader(material, { isBlades = false } = {}) {
  if (!material || material.userData.seasonalTurfBound) return material;
  material.userData.seasonalTurfBound = true;
  const prevCompile = material.onBeforeCompile;
  const prevKey = material.customProgramCacheKey;
  const uEco = worldEcology.uniforms;

  material.onBeforeCompile = function (shader, renderer) {
    prevCompile?.call(this, shader, renderer);
    shader.uniforms.uEcoTurf = uEco.uTurf;
    shader.uniforms.uEcoFreshness = uEco.uFreshness;
    shader.uniforms.leafWind = leafWind;
    if (isBlades) {
      shader.vertexShader = 'uniform float uEcoTurf;\nuniform vec2 leafWind;\n' + shader.vertexShader.replace('#include <begin_vertex>', `
        #include <begin_vertex>
        float herbHeightScale = 0.52 + 0.48 * smoothstep(0.05, 0.85, uEcoTurf);
        transformed.y *= herbHeightScale;
        if (leafWind.y > 0.0) {
          float bend = max(0.0, transformed.y);
          transformed.xz += vec2(0.018, 0.010) * leafWind.y * bend * bend * sin(leafWind.x * 2.6 + position.x * 3.1);
        }
      `);
    }
    shader.fragmentShader = 'uniform float uEcoTurf, uEcoFreshness;\n' + shader.fragmentShader.replace('#include <color_fragment>', `
      #include <color_fragment>
      vec3 dormantStraw = vec3(0.76, 0.70, 0.52);
      vec3 autumnTurf = vec3(0.96, 0.94, 0.82);
      vec3 summerTurf = vec3(0.86, 1.04, 0.82);
      vec3 springTurf = vec3(0.98, 1.16, 0.84);
      vec3 livelyTurf = mix(summerTurf, springTurf, uEcoFreshness);
      vec3 turfTone = uEcoTurf < 0.48
        ? mix(dormantStraw, autumnTurf, uEcoTurf / 0.48)
        : mix(autumnTurf, livelyTurf, (uEcoTurf - 0.48) / 0.52);
      diffuseColor.rgb *= turfTone;
    `);
  };
  material.customProgramCacheKey = () =>
    `${prevKey ? prevKey.call(material) : material.name}-eco-turf-v1-${isBlades ? 1 : 0}`;
  material.needsUpdate = true;
  return material;
}

const foliageCache = new Map();
export function createFoliageMaterial(kind = 'palmate', autumn = false) {
  const leafKind = kind === 'ovate' ? 'ovate' : 'palmate';
  const key = leafKind + (autumn ? '-park' : '-street');
  if (foliageCache.has(key)) return foliageCache.get(key);

  const map = canvasMap((g) => {
    const leaf = document.createElement('canvas');
    leaf.width = leaf.height = 256;
    const draw = leafKind === 'ovate' ? drawOvate : drawPalmate;
    draw(leaf.getContext('2d'), 256, 256);

    for (let i = 0; i < 10; i++) {
      const side = i % 2 ? 1 : -1;
      g.save();
      g.globalAlpha = 0.52 + (i / 10) * 0.36;
      g.translate(128 + side * (i % 4) * 12, 234 - Math.floor(i / 2) * 24);
      g.rotate(side * (0.38 + 0.82 * Math.sin(i * 2.4) ** 2));
      g.drawImage(leaf, -58, -108, 116, 116);
      g.restore();
    }
    g.globalAlpha = 1;
    g.strokeStyle = '#6f6550';
    g.lineWidth = 4;
    g.beginPath();
    g.moveTo(128, 256);
    g.lineTo(128, 72);
    g.stroke();
    const placements = [
      [237, -0.95, 142, 0.99],
      [210, 0.89, 155, 0.94],
      [177, -0.78, 154, 0.86],
      [155, 0.73, 142, 0.78],
      [121, -0.41, 134, 0.68],
      [105, 0.38, 120, 0.56]
    ];
    for (const [y, angle, size, alpha] of placements) {
      g.save();
      g.globalAlpha = alpha;
      g.translate(128, y);
      g.rotate(angle);
      g.drawImage(leaf, -size * 0.5, -size * 0.9, size, size);
      g.restore();
    }
  });

  const material = new THREE.MeshStandardMaterial({
    map,
    alphaTest: 0.26,
    side: THREE.DoubleSide,
    roughness: 0.64,
    metalness: 0,
    vertexColors: true,
    color: 0xffffff,
    envMapIntensity: 0.38
  });
  material.name = `foliage-${key}`;
  bindSeasonalFoliageShader(material, {
    hasAnchor: true,
    kind: 'leaf',
    baseAlphaTest: 0.26,
    autumnBias: autumn ? 0.14 : 0.0
  });
  foliageCache.set(key, material);
  return material;
}

let blossomMaterial = null;
export function createBlossomMaterial() {
  if (blossomMaterial) return blossomMaterial;
  const map = canvasMap(drawBlossomSpray);
  blossomMaterial = new THREE.MeshStandardMaterial({
    map,
    alphaTest: 0.24,
    side: THREE.DoubleSide,
    roughness: 0.58,
    metalness: 0,
    vertexColors: true,
    color: 0xffffff,
    envMapIntensity: 0.42
  });
  blossomMaterial.name = 'foliage-blossom';
  bindSeasonalFoliageShader(blossomMaterial, {
    hasAnchor: true,
    kind: 'blossom',
    baseAlphaTest: 0.24
  });
  return blossomMaterial;
}

let barkMaterial = null;
export function createBarkMaterial() {
  if (barkMaterial) return barkMaterial;
  const size = 512;
  let map = null;
  if (typeof document !== 'undefined') {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = size;
    const g = canvas.getContext('2d');
    const rand = prng(23);
    g.fillStyle = '#8a7564';
    g.fillRect(0, 0, size, size);
    const patches = ['#e4d7c0', '#c5cba8', '#6a6158', '#b7a48c', '#d8cbb4', '#7d8a68', '#a89078'];
    for (let i = 0; i < 70; i++) {
      g.globalAlpha = 0.5 + rand() * 0.45;
      g.fillStyle = patches[i % patches.length];
      g.beginPath();
      g.ellipse(rand() * size, rand() * size, 22 + rand() * 84, 16 + rand() * 58, rand() * 6.2, 0, Math.PI * 2);
      g.fill();
    }
    g.globalAlpha = 0.4;
    g.strokeStyle = '#3a3028';
    g.lineWidth = 2;
    for (let i = 0; i < 22; i++) {
      g.beginPath();
      let x = rand() * size;
      g.moveTo(x, 0);
      for (let y = 0; y <= size; y += 28) {
        x += (rand() - 0.5) * 16;
        g.lineTo(x, y);
      }
      g.stroke();
    }
    g.globalAlpha = 1;
    map = new THREE.CanvasTexture(canvas);
    map.colorSpace = THREE.SRGBColorSpace;
    map.wrapS = map.wrapT = THREE.RepeatWrapping;
    map.anisotropy = 8;
  }
  barkMaterial = new THREE.MeshStandardMaterial({
    map,
    color: map ? 0xffffff : 0x8a7564,
    roughness: 0.94,
    metalness: 0,
    envMapIntensity: 0.28
  });
  barkMaterial.name = 'bark';
  return barkMaterial;
}

let shrubBarkMaterial = null;
export function createShrubBarkMaterial() {
  if (shrubBarkMaterial) return shrubBarkMaterial;
  const base = createBarkMaterial();
  shrubBarkMaterial = base.clone();
  shrubBarkMaterial.color.setHex(0x6b5644);
  shrubBarkMaterial.roughness = 0.95;
  shrubBarkMaterial.name = 'bark-shrub';
  return shrubBarkMaterial;
}
