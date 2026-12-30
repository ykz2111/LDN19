import * as THREE from 'three';
import { BROOK_BRIDGE_CROSSING, WEALDSTONE_BROOK, brookCrossingAt } from './brookPlan.js';
import { terrainY } from './coords.js';
import { beveledPrismMesh, flatShade, toGeometry } from './procedural-mesh.js';
import { createHeroProp } from './heroProps.js';
import { WATER_PRESETS, createWaterMaterial } from './waterOptics.js';
import {
  shrubPrototypes,
  createShrubBarkMaterial,
  createFoliageMaterial,
  createBlossomMaterial
} from './vegetation.js';

function channelGeometry() {
  const { points, waterWidth, bankWidth, waterY } = WEALDSTONE_BROOK;
  const positions = [], colors = [], indices = [];
  const halfBank = bankWidth * 0.5, halfWater = waterWidth * 0.5;
  const offsets = [-halfBank, -halfWater, halfWater, halfBank];
  const soil = new THREE.Color(0x6e6650), bed = new THREE.Color(0x3a433b);

  for (let i = 0; i < points.length; i++) {
    const previous = points[Math.max(0, i - 1)], next = points[Math.min(points.length - 1, i + 1)];
    const dx = next[0] - previous[0], ds = next[1] - previous[1];
    const length = Math.hypot(dx, ds) || 1;
    const nx = -ds / length, ns = dx / length;
    for (let j = 0; j < offsets.length; j++) {
      const x = points[i][0] + nx * offsets[j];
      const s = points[i][1] + ns * offsets[j];
      const y = j === 1 || j === 2 ? waterY - 0.26 : terrainY(x, s) + 0.012;
      positions.push(x, y, -s);
      colors.push(...(j === 1 || j === 2 ? bed : soil).toArray());
    }
  }

  for (let i = 0; i < points.length - 1; i++) {
    for (let j = 0; j < offsets.length - 1; j++) {
      const a = i * offsets.length + j, b = a + offsets.length, c = a + 1, d = b + 1;
      indices.push(a, b, c, b, d, c);
    }
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}

// Subdivided brook ribbon with centerline + left/right shore distances so the shared
// analytic water shader renders caustics, flow ripples, and shoreline menisci.
function waterGeometry() {
  const { points, waterWidth, waterY } = WEALDSTONE_BROOK;
  const positions = [], shoreDist = [], indices = [];
  const half = waterWidth * 0.5;
  const samples = [];
  const SUBDIV = 6;
  for (let i = 0; i < points.length - 1; i++) {
    const [ax, as] = points[i], [bx, bs] = points[i + 1];
    const count = i === points.length - 2 ? SUBDIV : SUBDIV - 1;
    for (let k = 0; k <= count; k++) {
      const t = k / SUBDIV;
      samples.push([ax + (bx - ax) * t, as + (bs - as) * t]);
    }
  }
  const cols = [-1, 0, 1];
  for (let i = 0; i < samples.length; i++) {
    const previous = samples[Math.max(0, i - 1)], next = samples[Math.min(samples.length - 1, i + 1)];
    const dx = next[0] - previous[0], ds = next[1] - previous[1];
    const length = Math.hypot(dx, ds) || 1;
    const nx = -ds / length, ns = dx / length;
    for (const side of cols) {
      const x = samples[i][0] + nx * half * side;
      const s = samples[i][1] + ns * half * side;
      positions.push(x, waterY, -s);
      shoreDist.push(side === 0 ? half : 0.03);
    }
  }
  for (let i = 0; i < samples.length - 1; i++) {
    const row0 = i * 3, row1 = (i + 1) * 3;
    indices.push(row0, row1, row0 + 1, row1, row1 + 1, row0 + 1);
    indices.push(row0 + 1, row1 + 1, row0 + 2, row1 + 1, row1 + 2, row0 + 2);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('aShoreDist', new THREE.Float32BufferAttribute(shoreDist, 1));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}

function sampleAtSouth(s) {
  const points = WEALDSTONE_BROOK.points;
  for (let i = 1; i < points.length; i++) {
    const a = points[i - 1], b = points[i];
    if (s < Math.min(a[1], b[1]) || s > Math.max(a[1], b[1])) continue;
    const t = (s - a[1]) / (b[1] - a[1]);
    return { x: a[0] + (b[0] - a[0]) * t, s, dx: b[0] - a[0], ds: b[1] - a[1] };
  }
  return { x: points[0][0], s, dx: 0, ds: 1 };
}

function culvertArchGeometry() {
  // Segmental masonry culvert surround with recessed dark arch ring & splayed wingwalls.
  const outerW = 4.9, archW = 2.08, crownY = 2.15, springY = 0.85, topY = 4.02;
  const poly = [[-outerW, 0], [outerW, 0], [outerW, topY], [-outerW, topY]];
  const mesh = beveledPrismMesh(poly, -0.36, 0.36, 0.03, 0.05, 1);
  flatShade(mesh);
  return { geo: toGeometry(mesh, 0.25), archW, crownY, springY };
}

export function addWealdstoneBrook({ root, surfaces }) {
  const group = new THREE.Group();
  group.name = 'Wealdstone Brook';

  const bankMaterial = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.94, side: THREE.DoubleSide });
  const banks = new THREE.Mesh(channelGeometry(), bankMaterial);
  banks.name = 'Wealdstone Brook cut banks';
  banks.receiveShadow = true;
  group.add(banks);

  const waterMaterial = createWaterMaterial(WATER_PRESETS.brook, { waterY: WEALDSTONE_BROOK.waterY });
  const water = new THREE.Mesh(waterGeometry(), waterMaterial);
  water.name = 'Wealdstone Brook water';
  water.receiveShadow = true;
  group.add(water);

  const cube = new THREE.BoxGeometry(1, 1, 1);
  const brick = surfaces?.materials?.['brick-grey'] ?? new THREE.MeshStandardMaterial({ color: 0x6b5c52, roughness: 0.91 });
  const coping = new THREE.MeshStandardMaterial({ color: 0xa8a196, roughness: 0.84 });
  const keystoneMat = new THREE.MeshStandardMaterial({ color: 0x8e887e, roughness: 0.86 });
  const darkness = new THREE.MeshBasicMaterial({ color: 0x162127, side: THREE.DoubleSide });
  const { archW } = culvertArchGeometry();
  const voussoir = toGeometry(beveledPrismMesh([[-0.22, -0.18], [0.22, -0.18], [0.18, 0.18], [-0.18, 0.18]], -0.38, 0.38, 0.02, 0.025, 1), 0.5);

  for (const south of [BROOK_BRIDGE_CROSSING.s0 + 1.4, BROOK_BRIDGE_CROSSING.s1 - 1.2]) {
    const at = sampleAtSouth(south);
    const angle = Math.atan2(at.dx, -at.ds);
    const portal = new THREE.Group();
    portal.name = 'Bridge Road brook culvert portal';
    portal.position.set(at.x, 0, -at.s);
    portal.rotation.y = angle;
    const place = (material, x, y, z, w, h, d, ry = 0) => {
      const mesh = new THREE.Mesh(cube, material);
      mesh.position.set(x, y, z);
      mesh.scale.set(w, h, d);
      if (ry) mesh.rotation.y = ry;
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      portal.add(mesh);
    };
    for (const side of [-1, 1]) {
      place(brick, side * 3.45, 1.7, 0, 2.8, 4.7, 0.68);
      // Angled stone wingwall buttresses along the channel embankments
      place(brick, side * 5.05, 1.2, 0.45, 0.65, 3.3, 1.4, side * 0.28);
      place(coping, side * 5.05, 2.88, 0.45, 0.78, 0.16, 1.48, side * 0.28);
    }
    place(brick, 0, 2.55, 0, 9.7, 0.62, 0.72);
    place(coping, 0, 4.08, 0, 10.1, 0.16, 0.88);
    // Stone voussoir arch collar above the culvert opening
    for (let v = 0; v < 9; v++) {
      const a = Math.PI * (0.12 + 0.76 * (v / 8));
      const archStone = new THREE.Mesh(voussoir, keystoneMat);
      archStone.position.set(Math.cos(a) * archW, 0.92 + Math.sin(a) * 1.12, 0.04);
      archStone.rotation.x = Math.PI * 0.5;
      archStone.rotation.y = a - Math.PI * 0.5;
      archStone.castShadow = true;
      portal.add(archStone);
    }
    place(darkness, 0, 0.78, 0.39, 4.1, 2.05, 0.08);
    group.add(portal);
  }

  // Photogrammetric CC0 mossy river boulders along natural brook bends (fallback omitted gracefully in Node)
  for (const [bx, bs, yaw, sc] of [
    [138, 13.5, 0.4, 0.92], [120, 29.2, 1.9, 1.15], [101, 38.4, 2.7, 0.85], [93.2, 52.8, 0.9, 1.05], [87.1, 61.5, 4.1, 0.78]
  ]) {
    const boulder = createHeroProp('boulder');
    if (!boulder) continue;
    boulder.name = 'Wealdstone Brook moss boulder';
    boulder.position.set(bx, terrainY(bx, bs) - 0.14, -bs);
    boulder.rotation.y = yaw;
    boulder.scale.multiplyScalar(sc);
    group.add(boulder);
  }

  // Riparian deciduous bushes (hawthorn, dogwood & willow scrub) seated along
  // the Wealdstone Brook cut banks outside the Bridge Road culvert.
  const bushes = shrubPrototypes(4);
  const shrubBark = createShrubBarkMaterial();
  const shrubLeaf = createFoliageMaterial('ovate', true);
  const shrubBlossom = createBlossomMaterial();
  const buckets = bushes.map((proto) => ({ proto, matrices: [] }));
  const pose = new THREE.Object3D();
  const pts = WEALDSTONE_BROOK.points;
  let bushIdx = 0;
  for (let i = 1; i < pts.length; i++) {
    const [ax, as] = pts[i - 1], [bx, bs] = pts[i];
    const segLen = Math.hypot(bx - ax, bs - as);
    const nx = -(bs - as) / (segLen || 1), ns = (bx - ax) / (segLen || 1);
    const steps = Math.max(1, Math.floor(segLen / 5.5));
    for (let k = 0; k < steps; k++) {
      const t = (k + 0.5) / steps;
      const cx = ax + (bx - ax) * t, cs = as + (bs - as) * t;
      if (brookCrossingAt(cx, cs)) continue;
      const side = bushIdx % 2 === 0 ? 1 : -1;
      const bankOffset = WEALDSTONE_BROOK.bankWidth * 0.44;
      const px = cx + nx * bankOffset * side;
      const ps = cs + ns * bankOffset * side;
      const py = terrainY(px, ps) + 0.02;
      const sc = 0.85 + (bushIdx % 5) * 0.11;
      pose.position.set(px, py, -ps);
      pose.rotation.set(0, bushIdx * 2.39996, 0);
      pose.scale.setScalar(sc);
      pose.updateMatrix();
      buckets[bushIdx % buckets.length].matrices.push(pose.matrix.clone());
      bushIdx++;
    }
  }
  for (const { proto, matrices } of buckets) {
    if (!matrices.length) continue;
    for (const [geo, mat] of [
      [proto.woodGeo, shrubBark],
      [proto.leafGeo, shrubLeaf],
      ...(proto.blossomGeo ? [[proto.blossomGeo, shrubBlossom]] : [])
    ]) {
      const inst = new THREE.InstancedMesh(geo, mat, matrices.length);
      matrices.forEach((m, idx) => inst.setMatrixAt(idx, m));
      inst.instanceMatrix.setUsage(THREE.StaticDrawUsage);
      inst.castShadow = true;
      inst.receiveShadow = true;
      inst.computeBoundingSphere();
      group.add(inst);
    }
  }

  let clock = 0;
  group.userData.update = (dt = 0, envState = null) => {
    clock += dt;
    waterMaterial.userData.sync?.(clock, envState, null);
  };

  root.add(group);
  return group;
}
