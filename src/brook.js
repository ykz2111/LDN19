import * as THREE from 'three';
import { BROOK_BRIDGE_CROSSING, WEALDSTONE_BROOK } from './brookPlan.js';
import { terrainY } from './coords.js';

function channelGeometry() {
  const { points, waterWidth, bankWidth, waterY } = WEALDSTONE_BROOK;
  const positions = [], colors = [], indices = [];
  const halfBank = bankWidth * 0.5, halfWater = waterWidth * 0.5;
  const offsets = [-halfBank, -halfWater, halfWater, halfBank];
  const soil = new THREE.Color(0x746b55), bed = new THREE.Color(0x444b43);

  for (let i = 0; i < points.length; i++) {
    const previous = points[Math.max(0, i - 1)], next = points[Math.min(points.length - 1, i + 1)];
    const dx = next[0] - previous[0], ds = next[1] - previous[1];
    const length = Math.hypot(dx, ds) || 1;
    const nx = -ds / length, ns = dx / length;
    for (let j = 0; j < offsets.length; j++) {
      const x = points[i][0] + nx * offsets[j];
      const s = points[i][1] + ns * offsets[j];
      const y = j === 1 || j === 2 ? waterY - 0.24 : terrainY(x, s) + 0.012;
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

function waterGeometry() {
  const { points, waterWidth, waterY } = WEALDSTONE_BROOK;
  const positions = [], indices = [];
  const half = waterWidth * 0.5;
  for (let i = 0; i < points.length; i++) {
    const previous = points[Math.max(0, i - 1)], next = points[Math.min(points.length - 1, i + 1)];
    const dx = next[0] - previous[0], ds = next[1] - previous[1];
    const length = Math.hypot(dx, ds) || 1;
    const nx = -ds / length, ns = dx / length;
    const miter = i === 0 || i === points.length - 1 ? 1 : Math.min(1.45, 1 / Math.max(0.7, Math.hypot(nx, ns)));
    for (const side of [-1, 1]) {
      const x = points[i][0] + nx * half * miter * side;
      const s = points[i][1] + ns * half * miter * side;
      positions.push(x, waterY, -s);
    }
  }
  for (let i = 0; i < points.length - 1; i++) {
    const a = i * 2, b = a + 2, c = a + 1, d = b + 1;
    indices.push(a, b, c, b, d, c);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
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

export function addWealdstoneBrook({ root, surfaces }) {
  const group = new THREE.Group();
  group.name = 'Wealdstone Brook';

  const bankMaterial = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.94, side: THREE.DoubleSide });
  const banks = new THREE.Mesh(channelGeometry(), bankMaterial);
  banks.name = 'Wealdstone Brook cut banks';
  banks.receiveShadow = true;
  group.add(banks);

  const waterMaterial = new THREE.MeshStandardMaterial({ color: 0x487b87, roughness: 0.42, metalness: 0.04, side: THREE.DoubleSide });
  const water = new THREE.Mesh(waterGeometry(), waterMaterial);
  water.name = 'Wealdstone Brook water';
  water.receiveShadow = true;
  group.add(water);

  const cube = new THREE.BoxGeometry(1, 1, 1);
  const brick = surfaces?.materials?.['brick-grey'] ?? new THREE.MeshStandardMaterial({ color: 0x6b5c52, roughness: 0.91 });
  const coping = new THREE.MeshStandardMaterial({ color: 0xaaa398, roughness: 0.88 });
  const darkness = new THREE.MeshBasicMaterial({ color: 0x182329, side: THREE.DoubleSide });
  for (const south of [BROOK_BRIDGE_CROSSING.s0 + 1.4, BROOK_BRIDGE_CROSSING.s1 - 1.2]) {
    const at = sampleAtSouth(south);
    const angle = Math.atan2(at.dx, -at.ds);
    const portal = new THREE.Group();
    portal.name = 'Bridge Road brook culvert portal';
    portal.position.set(at.x, 0, -at.s);
    portal.rotation.y = angle;
    const place = (material, x, y, z, w, h, d) => {
      const mesh = new THREE.Mesh(cube, material);
      mesh.position.set(x, y, z);
      mesh.scale.set(w, h, d);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      portal.add(mesh);
    };
    for (const side of [-1, 1]) {
      place(brick, side * 3.45, 1.7, 0, 2.8, 4.7, 0.68);
    }
    place(brick, 0, 2.55, 0, 9.7, 0.62, 0.72);
    place(coping, 0, 4.08, 0, 10.1, 0.14, 0.88);
    place(darkness, 0, 0.78, 0.39, 4.1, 2.05, 0.08);
    group.add(portal);
  }

  root.add(group);
  return group;
}
