import * as THREE from 'three';

// Scale and placement are scene estimates, not surveyed dimensions. The 2019
// sources establish very different building contexts; they do not establish a
// complete landscape specification for every residence.
export const COURTYARD_PROFILES = {
  felda: {
    width: 14.6, depth: 10.4, portalX: 4.25, portalWidth: 2.8,
    pathEnd: 1.0, pathWidth: 2.65, treatment: 'bronze-screen',
    entryAccent: 0x75695d, stone: 0xd1c9bb, mortar: 0xbab3a7,
    pavers: [0xcfc8bc, 0xd8d1c5, 0xc5beb2], path: 0xaaa297,
    wall: 0x70665c, screen: 0x514a43, timber: 0x8a7057,
    foliage: 0x71835f, soil: 0x69724e,
    beds: [[-5.35, 3.9, 2.0, 3.9], [5.65, 7.6, 1.65, 2.6]],
    benches: [{ x: 5.15, t: 2.0, length: 2.5, axis: 's' }],
    trees: [{ x: -5.2, t: 3.8, height: 2.8 }]
  },
  scape: {
    width: 17.4, depth: 12.0, portalX: 0, portalWidth: 3.2,
    pathEnd: 0, pathWidth: 3.2, treatment: 'sheltered-garden',
    entryAccent: 0x333b40, stone: 0xb9b4a8, mortar: 0xa6a197,
    pavers: [0xc1bbb0, 0xd0c9bd, 0xb7b1a6], path: 0x9d9990,
    wall: 0xc2b7a4, screen: 0x56605d, timber: 0x806a52,
    foliage: 0x6f8860, soil: 0x69744e,
    beds: [[-6.45, 5.1, 2.15, 4.2], [6.45, 5.1, 2.15, 4.2]],
    benches: [
      { x: -6.3, t: 1.55, length: 2.2, axis: 's' },
      { x: 6.3, t: 9.6, length: 2.7, axis: 's' }
    ],
    trees: [{ x: 6.25, t: 3.5, height: 3.0 }]
  },
  grand: {
    width: 18.8, depth: 13.0, portalX: -5.25, portalWidth: 3.0,
    pathEnd: -1.0, pathWidth: 2.85, treatment: 'brick-and-stone-court',
    entryAccent: 0x302b28, stone: 0xb9b4aa, mortar: 0xa39e95,
    pavers: [0xbab5aa, 0xc9c4b9, 0xada89e], path: 0x8b8982,
    wall: 0x514944, screen: 0x302d2b, timber: 0x72583f,
    foliage: 0x6d8157, soil: 0x646c49,
    beds: [[-7.45, 7.7, 1.7, 3.5], [7.35, 4.0, 1.9, 3.0], [6.8, 10.4, 2.4, 1.4]],
    benches: [
      { x: 7.1, t: 8.0, length: 3.0, axis: 's', accent: true },
      { x: -6.1, t: 2.1, length: 2.6, axis: 's' }
    ],
    trees: [{ x: 7.2, t: 3.1, height: 3.2 }, { x: -7.45, t: 8.2, height: 2.7 }]
  },
  raffles: {
    width: 16.4, depth: 11.5, portalX: 4.7, portalWidth: 2.8,
    pathEnd: 0.7, pathWidth: 2.75, treatment: 'podium-parapet',
    entryAccent: 0x55574f, stone: 0xb7b8b2, mortar: 0xa5a69f,
    pavers: [0xb9bbb5, 0xc6c7c1, 0xaeb0aa], path: 0x8f938b,
    wall: 0x525a59, screen: 0x3e4848, timber: 0x766d58,
    foliage: 0x718064, soil: 0x666d52,
    beds: [[-5.85, 3.2, 2.05, 3.3], [5.85, 8.0, 1.8, 2.5]],
    benches: [{ x: -5.9, t: 8.6, length: 2.8, axis: 's' }],
    trees: [{ x: -5.65, t: 3.1, height: 2.6 }]
  }
};

function tint(source, color) {
  const material = source.clone();
  material.color.setHex(color);
  return material;
}

function paverTexture(profile, width, depth) {
  const canvas = document.createElement('canvas');
  canvas.width = 384;
  canvas.height = 256;
  const g = canvas.getContext('2d');
  const hex = n => `#${n.toString(16).padStart(6, '0')}`;
  g.fillStyle = hex(profile.mortar);
  g.fillRect(0, 0, canvas.width, canvas.height);
  const tileW = 96, tileH = 64;
  for (let row = 0; row < 4; row++) {
    const offset = row % 2 ? -tileW / 2 : 0;
    for (let col = -1; col < 5; col++) {
      const x = col * tileW + offset, y = row * tileH;
      const color = profile.pavers[(row * 3 + col + 6) % profile.pavers.length];
      g.fillStyle = hex(color);
      g.fillRect(x + 3, y + 3, tileW - 6, tileH - 6);
      g.fillStyle = 'rgba(255,255,255,.08)';
      g.fillRect(x + 5, y + 5, tileW - 10, 2);
      g.fillStyle = 'rgba(35,35,32,.09)';
      g.fillRect(x + 5, y + tileH - 5, tileW - 10, 2);
    }
  }
  // A small deterministic stipple keeps the paving from reading as a flat fill.
  for (let i = 0; i < 700; i++) {
    const x = (i * 73 + 19) % canvas.width;
    const y = (i * 109 + 31) % canvas.height;
    g.fillStyle = i % 2 ? 'rgba(255,255,255,.045)' : 'rgba(20,24,23,.035)';
    g.fillRect(x, y, 2, 2);
  }
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(width / 1.45, depth / 0.96);
  map.anisotropy = 4;
  return map;
}

// Merge all courtyard blocks by material; the repeatedly placed screens, benches
// and raised beds stay a small number of draw calls on mobile.
function boxBatcher() {
  const groups = new Map();
  function push(target, cx, cy, cz, w, h, d) {
    const hx = w / 2, hy = h / 2, hz = d / 2;
    const faces = [
      [[1, 0, 0], [0, 0, -1], [0, 1, 0], d, h, [hx, 0, 0]],
      [[-1, 0, 0], [0, 0, 1], [0, 1, 0], d, h, [-hx, 0, 0]],
      [[0, 1, 0], [1, 0, 0], [0, 0, -1], w, d, [0, hy, 0]],
      [[0, -1, 0], [1, 0, 0], [0, 0, 1], w, d, [0, -hy, 0]],
      [[0, 0, 1], [1, 0, 0], [0, 1, 0], w, h, [0, 0, hz]],
      [[0, 0, -1], [-1, 0, 0], [0, 1, 0], w, h, [0, 0, -hz]]
    ];
    for (const [n, ua, va, us, vs, off] of faces) {
      const base = target.positions.length / 3;
      for (const [su, sv] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
        target.positions.push(
          cx + off[0] + ua[0] * su * us / 2 + va[0] * sv * vs / 2,
          cy + off[1] + ua[1] * su * us / 2 + va[1] * sv * vs / 2,
          cz + off[2] + ua[2] * su * us / 2 + va[2] * sv * vs / 2
        );
        target.normals.push(n[0], n[1], n[2]);
        target.uvs.push((su + 1) / 2 * us, (sv + 1) / 2 * vs);
      }
      target.indices.push(base, base + 1, base + 2, base, base + 2, base + 3);
    }
  }
  return {
    box(material, x, y, s, w, h, d) {
      let target = groups.get(material.uuid);
      if (!target) groups.set(material.uuid, target = { material, positions: [], normals: [], uvs: [], indices: [] });
      push(target, x, y, -s, w, h, d);
    },
    flush(parent) {
      for (const data of groups.values()) {
        const geometry = new THREE.BufferGeometry();
        geometry.setAttribute('position', new THREE.Float32BufferAttribute(data.positions, 3));
        geometry.setAttribute('normal', new THREE.Float32BufferAttribute(data.normals, 3));
        geometry.setAttribute('uv', new THREE.Float32BufferAttribute(data.uvs, 2));
        geometry.setIndex(data.indices);
        geometry.computeBoundingSphere();
        parent.add(new THREE.Mesh(geometry, data.material));
      }
      groups.clear();
    }
  };
}

function flatPath(profile, lobbyDepth) {
  const shape = new THREE.Shape();
  const start = lobbyDepth + 0.16;
  const end = lobbyDepth + profile.depth - 0.22;
  const half = profile.pathWidth / 2;
  const x0 = profile.portalX, x1 = profile.pathEnd;
  shape.moveTo(x0 - half, start);
  shape.lineTo(x0 + half, start);
  shape.lineTo(x1 + half, end);
  shape.lineTo(x1 - half, end);
  shape.closePath();
  const geometry = new THREE.ShapeGeometry(shape);
  geometry.rotateX(-Math.PI / 2);
  return geometry;
}

export function buildCourtyard(id, surfaces, lobby) {
  const profile = COURTYARD_PROFILES[id];
  if (!profile) return null;

  const group = new THREE.Group();
  group.name = `${id}-resident-courtyard`;
  const obstacles = [];
  const batch = boxBatcher();
  const { width, depth, portalX, portalWidth } = profile;
  const start = lobby.depth, end = start + depth, halfW = width / 2;
  const groundWidth = Math.max(width, lobby.width);
  const radius = 0.19;
  const stone = tint(surfaces.stone, profile.stone);
  const masonry = tint(surfaces.concrete, profile.wall);
  const screen = tint(surfaces['metal-dark'], profile.screen);
  const timber = tint(surfaces.timber, profile.timber);
  const planterSoil = tint(surfaces.planting, profile.soil);
  const leafMaterial = tint(surfaces.leaf, profile.foliage);
  const orange = new THREE.MeshStandardMaterial({ color: 0xc96427, roughness: 0.78 });
  const pathMaterial = new THREE.MeshStandardMaterial({ color: profile.path, roughness: 0.82, metalness: 0.02 });
  const paving = new THREE.MeshStandardMaterial({
    map: paverTexture(profile, groundWidth, depth), color: 0xffffff,
    roughness: 0.82, metalness: 0.01, envMapIntensity: 0.38
  });

  const floorGeometry = new THREE.PlaneGeometry(groundWidth, depth);
  floorGeometry.rotateX(-Math.PI / 2);
  const floor = new THREE.Mesh(floorGeometry, paving);
  floor.position.set(0, 0.004, -(start + depth / 2));
  group.add(floor);
  const walkway = new THREE.Mesh(flatPath(profile, lobby.depth), pathMaterial);
  walkway.position.y = 0.022;
  group.add(walkway);
  batch.box(stone, portalX, 0.028, lobby.depth + 0.06, portalWidth + 0.42, 0.056, 0.62);

  // Open glazed lobby-to-garden threshold: fixed side lights and transom frame,
  // with the two sliding leaves parked clear of the generous walking opening.
  const frame = tint(surfaces['metal-bright'], profile.screen);
  const clearGlass = new THREE.MeshStandardMaterial({
    color: 0xd8e5e5, transparent: true, opacity: 0.2, roughness: 0.16,
    metalness: 0.03, envMapIntensity: 0.55, side: THREE.DoubleSide, depthWrite: false
  });
  const wallZ = -(lobby.depth + 0.13);
  const openingL = portalX - portalWidth / 2;
  const openingR = portalX + portalWidth / 2;
  const leftWidth = openingL + lobby.width / 2;
  const rightWidth = lobby.width / 2 - openingR;
  for (const [edge, widthPart] of [[-lobby.width / 2, leftWidth], [openingR, rightWidth]]) {
    if (widthPart < 0.08) continue;
    const centerX = edge + widthPart / 2;
    const pane = new THREE.Mesh(new THREE.PlaneGeometry(widthPart, 2.20), clearGlass);
    pane.position.set(centerX, 1.40, wallZ);
    group.add(pane);
    batch.box(masonry, centerX, 0.15, lobby.depth + 0.13, widthPart, 0.3, 0.22);
    batch.box(frame, centerX, 2.54, lobby.depth + 0.13, widthPart, 0.08, 0.22);
    obstacles.push([edge, edge + widthPart, lobby.depth - 0.28, lobby.depth + 0.28]);
  }
  const headBase = 2.56;
  if (lobby.height > headBase + 0.05) {
    batch.box(masonry, 0, (headBase + lobby.height) / 2, lobby.depth + 0.13,
      lobby.width, lobby.height - headBase, 0.24);
  }
  batch.box(frame, portalX, 0.31, lobby.depth + 0.13, portalWidth, 0.055, 0.35);
  batch.box(frame, portalX, 2.48, lobby.depth + 0.13, portalWidth, 0.08, 0.24);
  for (const side of [-1, 1]) {
    const parkedX = portalX + side * (portalWidth / 2 + 0.34);
    const leaf = new THREE.Mesh(new THREE.PlaneGeometry(0.64, 2.12), clearGlass);
    leaf.position.set(parkedX, 1.37, wallZ - 0.018);
    group.add(leaf);
    batch.box(frame, parkedX + side * 0.34, 1.38, lobby.depth + 0.16, 0.045, 2.15, 0.06);
  }

  // Raised perimeter beds and a low, property-specific privacy boundary. The
  // high open screens keep the yard readable from the camera instead of boxing
  // the visitor into an opaque room.
  const sideX = halfW - 0.14;
  batch.box(masonry, -sideX, 0.43, start + depth / 2, 0.28, 0.86, depth);
  batch.box(masonry, sideX, 0.43, start + depth / 2, 0.28, 0.86, depth);
  batch.box(masonry, 0, 0.43, end - 0.12, width, 0.86, 0.28);
  batch.box(screen, -sideX, 1.39, start + depth / 2, 0.14, 1.06, depth);
  batch.box(screen, sideX, 1.39, start + depth / 2, 0.14, 1.06, depth);
  batch.box(screen, 0, 1.39, end - 0.12, width, 1.06, 0.14);
  for (let t = 0.42; t < depth - 0.22; t += 0.58) {
    for (const x of [-sideX, sideX]) batch.box(frame, x, 1.36, start + t, 0.095, 1.0, 0.095);
  }
  for (let x = -halfW + 0.35; x < halfW - 0.2; x += 0.62) {
    batch.box(frame, x, 1.36, end - 0.12, 0.095, 1.0, 0.095);
  }
  for (const x of [-sideX, sideX]) batch.box(frame, x, 1.94, start + depth / 2, 0.09, 0.09, depth);
  batch.box(frame, 0, 1.94, end - 0.12, width, 0.09, 0.09);
  obstacles.push([-halfW, -halfW + 0.47, start - 0.12, end + 0.06]);
  obstacles.push([halfW - 0.47, halfW, start - 0.12, end + 0.06]);
  obstacles.push([-halfW, halfW, end - 0.3, end + 0.12]);

  // A restrained Scape-only pergola: the 2017 architect record confirms a
  // sheltered courtyard, but not its exact structure, finish or dimensions.
  if (profile.treatment === 'sheltered-garden') {
    const postX = [-5.05, 5.05];
    const postT = [3.2, 9.35];
    for (const x of postX) for (const t of postT) {
      batch.box(frame, x, 1.42, start + t, 0.14, 2.84, 0.14);
      obstacles.push([x - 0.2, x + 0.2, start + t - 0.2, start + t + 0.2]);
    }
    batch.box(timber, 0, 2.9, start + 3.2, 10.1, 0.16, 0.16);
    batch.box(timber, 0, 2.9, start + 9.35, 10.1, 0.16, 0.16);
    for (let x = -4.7; x <= 4.71; x += 0.72) {
      batch.box(timber, x, 2.96, start + 6.27, 0.1, 0.12, 6.25);
    }
  }

  const leafMatrices = [], leafColors = [], trunkMatrices = [];
  function leafAt(x, y, s, sx, sy, sz, color = profile.foliage) {
    const matrix = new THREE.Matrix4().compose(
      new THREE.Vector3(x, y, -s), new THREE.Quaternion(), new THREE.Vector3(sx, sy, sz)
    );
    leafMatrices.push(matrix);
    leafColors.push(color);
  }
  function bed([x, t, w, d]) {
    const s = start + t;
    batch.box(masonry, x, 0.32, s, w, 0.64, d);
    batch.box(planterSoil, x, 0.66, s, w - 0.16, 0.06, d - 0.16);
    obstacles.push([x - w / 2 - radius, x + w / 2 + radius, s - d / 2 - radius, s + d / 2 + radius]);
    const across = Math.max(2, Math.floor(w / 0.82));
    const along = Math.max(2, Math.floor(d / 0.82));
    for (let ix = 0; ix < across; ix++) {
      for (let iz = 0; iz < along; iz++) {
        const px = x + (ix / (across - 1) - 0.5) * (w - 0.36);
        const ps = s + (iz / (along - 1) - 0.5) * (d - 0.36);
        const scale = 0.28 + ((ix * 7 + iz * 11) % 4) * 0.035;
        leafAt(px, 0.88 + scale * 0.2, ps, scale, scale * 0.78, scale,
          [profile.foliage, 0x84936c, 0x657c59][(ix + iz) % 3]);
      }
    }
  }
  for (const planter of profile.beds) bed(planter);

  // Reused low-poly foliage clusters and trunks; the tree-model service is not
  // available in Free mode, so all landscape geometry is generated locally.
  for (const tree of profile.trees) {
    const s = start + tree.t;
    const trunk = new THREE.Matrix4().compose(
      new THREE.Vector3(tree.x, tree.height / 2, -s), new THREE.Quaternion(),
      new THREE.Vector3(1, tree.height, 1)
    );
    trunkMatrices.push(trunk);
    const crownY = tree.height * 0.72;
    leafAt(tree.x, crownY, s, 0.74, 0.68, 0.72, profile.foliage);
    leafAt(tree.x - 0.42, crownY - 0.14, s - 0.1, 0.5, 0.48, 0.52, 0x7e9365);
    leafAt(tree.x + 0.4, crownY - 0.05, s + 0.13, 0.51, 0.5, 0.54, 0x657d59);
    leafAt(tree.x + 0.03, crownY + 0.48, s + 0.02, 0.48, 0.47, 0.49, 0x8a9a6d);
    obstacles.push([tree.x - 0.3, tree.x + 0.3, s - 0.3, s + 0.3]);
  }

  function bench({ x, t, length, axis, accent = false }) {
    const s = start + t;
    const seatMaterial = accent ? orange : timber;
    if (axis === 's') {
      batch.box(timber, x, 0.43, s, 0.52, 0.12, length);
      batch.box(seatMaterial, x, 0.51, s, 0.48, 0.055, length - 0.08);
      batch.box(timber, x + 0.26, 0.82, s, 0.09, 0.7, length);
      for (const ds of [-length * 0.36, length * 0.36]) batch.box(screen, x, 0.23, s + ds, 0.44, 0.46, 0.12);
      obstacles.push([x - 0.4, x + 0.4, s - length / 2 - 0.08, s + length / 2 + 0.08]);
    } else {
      batch.box(timber, x, 0.43, s, length, 0.12, 0.52);
      batch.box(seatMaterial, x, 0.51, s, length - 0.08, 0.055, 0.48);
      batch.box(timber, x, 0.82, s + 0.26, length, 0.7, 0.09);
      for (const dx of [-length * 0.36, length * 0.36]) batch.box(screen, x + dx, 0.23, s, 0.12, 0.46, 0.44);
      obstacles.push([x - length / 2 - 0.08, x + length / 2 + 0.08, s - 0.4, s + 0.4]);
    }
  }
  for (const seat of profile.benches) bench(seat);

  const trunkMaterial = tint(surfaces.timber, 0x554638);
  const trunkMesh = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.09, 0.15, 1, 7), trunkMaterial, trunkMatrices.length);
  trunkMatrices.forEach((matrix, i) => trunkMesh.setMatrixAt(i, matrix));
  trunkMesh.instanceMatrix.setUsage(THREE.StaticDrawUsage);
  trunkMesh.computeBoundingSphere();
  if (trunkMatrices.length) group.add(trunkMesh);

  const foliageGeometry = new THREE.IcosahedronGeometry(1, 1);
  const foliage = new THREE.InstancedMesh(foliageGeometry, leafMaterial, leafMatrices.length);
  leafMatrices.forEach((matrix, i) => {
    foliage.setMatrixAt(i, matrix);
    foliage.setColorAt(i, new THREE.Color(leafColors[i]));
  });
  foliage.instanceMatrix.setUsage(THREE.StaticDrawUsage);
  if (foliage.instanceColor) foliage.instanceColor.setUsage(THREE.StaticDrawUsage);
  foliage.computeBoundingSphere();
  if (leafMatrices.length) group.add(foliage);

  batch.flush(group);
  return { group, obstacles, width, depth, portalX, portalWidth };
}
