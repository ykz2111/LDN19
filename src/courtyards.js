import * as THREE from 'three';

// Dimensions and placement are playable estimates. Layouts and visible
// furnishings follow operator, architect and student-portal reference views of
// the actual courtyards (see INTERIORS.md); they are not measured surveys.
export const COURTYARD_PROFILES = {
  felda: {
    width: 14.6, depth: 10.4, portalX: 4.25, portalWidth: 2.8,
    space: 'courtyard', treatment: 'ring-bench-court',
    entryAccent: 0x75695d, stone: 0xb9b6ae, mortar: 0x9d9a93,
    pavers: [0xc0beb7, 0xcbc9c2, 0xb4b2ab], header: 0xd6d1c8, trim: 0x4c565c,
    bench: 0xf0e1c9, planter: 0x8f8d87, soil: 0x50493f
  },
  scape: {
    width: 17.4, depth: 12.0, portalX: 0, portalWidth: 3.2,
    space: 'courtyard', treatment: 'landscaped-garden',
    entryAccent: 0x333b40, stone: 0xc9c2b4, mortar: 0xb3ac9f,
    pavers: [0xd5cdbf, 0xdfd8cb, 0xc9c1b2], header: 0xdad7cf, trim: 0x26313a,
    navy: 0x2f4a5b, white: 0xece8de, bench: 0xf0e1c9, soil: 0x504c40,
    yellow: 0xe9bf27, magenta: 0xd12a6d
  },
  grand: {
    width: 18.8, depth: 13.0, portalX: -5.25, portalWidth: 3.0,
    space: 'roof terrace', treatment: 'podium-roof-terrace',
    entryAccent: 0x302b28, stone: 0xa39a8d, mortar: 0x7e7468,
    pavers: [0x735340, 0x7e5c47, 0x684a39], header: 0xc9b3a5, trim: 0x1e2328,
    planter: 0x3d4b54, bench: 0xf1e3cb, soil: 0x51493c, orange: 0xc96427
  },
  raffles: {
    width: 16.4, depth: 11.5, portalX: 4.7, portalWidth: 2.8,
    space: 'courtyard', treatment: 'lawn-and-table-tennis',
    entryAccent: 0x55574f, stone: 0xc6c4bc, mortar: 0xaaa8a0,
    pavers: [0xc9c8c2, 0xd2d1cb, 0xbebdb7], header: 0xe0dbd0, trim: 0x474d50,
    lawn: 0x69a143, planter: 0x48545a, bench: 0xf0e2c9, soil: 0x574d43
  }
};

const GREENS = [0xe8f3d8, 0xd6e8c2, 0xc4dab0, 0xedf5e0, 0xcfe3ba];
const SILVER = [0xedf1e6, 0xdde7d1, 0xf3f5eb, 0xd4e0c8];
const OLIVE = [0xe4e6c9, 0xd5dab8, 0xc6cfae, 0xedefd8];
const FLOWERS = [0xda4e86, 0xb93262, 0xea7fa8, 0xf0c0d5];

function hex(value) {
  return `#${value.toString(16).padStart(6, '0')}`;
}

function tint(source, color) {
  const material = source.clone();
  material.color.setHex(color);
  return material;
}

function canvasTexture(width, height, draw, repeatX = 1, repeatY = 1) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  draw(canvas.getContext('2d'), width, height);
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(repeatX, repeatY);
  map.anisotropy = 4;
  return map;
}

function paverTexture(profile, width, depth) {
  return canvasTexture(384, 384, (g, w, h) => {
    g.fillStyle = hex(profile.mortar);
    g.fillRect(0, 0, w, h);
    const rows = 4, cols = 4, tileW = w / cols, tileH = h / rows;
    for (let row = 0; row < rows; row++) {
      const offset = row % 2 ? -tileW / 2 : 0;
      for (let col = -1; col <= cols; col++) {
        const x = col * tileW + offset, y = row * tileH;
        g.fillStyle = hex(profile.pavers[(row * 3 + col + 8) % profile.pavers.length]);
        g.fillRect(x + 2, y + 2, tileW - 4, tileH - 4);
        g.fillStyle = 'rgba(255,255,255,.09)';
        g.fillRect(x + 4, y + 4, tileW - 8, 2);
        g.fillStyle = 'rgba(30,32,30,.08)';
        g.fillRect(x + 4, y + tileH - 5, tileW - 8, 2);
      }
    }
    for (let i = 0; i < 700; i++) {
      const x = (i * 73 + 19) % w, y = (i * 109 + 31) % h;
      g.fillStyle = i % 2 ? 'rgba(255,255,255,.045)' : 'rgba(20,24,23,.04)';
      g.fillRect(x, y, 2, 2);
    }
  }, width / 2.4, depth / 2.4);
}

function deckTexture(profile, width, depth) {
  const colors = [0x735340, 0x7f5d47, 0x684a39, 0x88654e];
  return canvasTexture(512, 512, (g, w, h) => {
    const planks = 8, ph = h / planks;
    for (let i = 0; i < planks; i++) {
      g.fillStyle = hex(colors[(i * 3 + 1) % colors.length]);
      g.fillRect(0, i * ph, w, ph);
      g.fillStyle = 'rgba(28,20,15,.45)';
      g.fillRect(0, i * ph, w, 2);
      for (let j = 0; j < 18; j++) {
        const y = i * ph + 8 + ((j * 17 + i * 11) % Math.max(1, ph - 14));
        g.fillStyle = j % 2 ? 'rgba(255,220,190,.055)' : 'rgba(30,18,12,.07)';
        g.fillRect(0, y, w, 1);
      }
      const joint = ((i * 173 + 71) % w);
      g.fillStyle = 'rgba(24,16,12,.5)';
      g.fillRect(joint, i * ph, 2, ph);
    }
  }, width / 2.4, depth / 1.6);
}

function lawnTexture(width, depth) {
  return canvasTexture(256, 256, (g, w, h) => {
    g.fillStyle = '#6ea348';
    g.fillRect(0, 0, w, h);
    for (let i = 0; i < 5200; i++) {
      const x = (i * 67 + 13) % w, y = (i * 43 + 29) % h;
      g.fillStyle = i % 3 === 0 ? 'rgba(205,232,170,.28)'
        : i % 3 === 1 ? 'rgba(55,105,36,.25)' : 'rgba(122,167,76,.25)';
      g.fillRect(x, y, 2, 1);
    }
  }, width / 0.9, depth / 0.9);
}

// Merge all courtyard blocks by material so dozens of window bays, chairs and
// furniture parts still render as a handful of draw calls on mobile.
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

function addFloor(group, material, width, depth, start) {
  const geometry = new THREE.PlaneGeometry(width, depth);
  geometry.rotateX(-Math.PI / 2);
  const mesh = new THREE.Mesh(geometry, material);
  mesh.position.set(0, 0.004, -(start + depth / 2));
  group.add(mesh);
}

function ellipseShape(rx, ry) {
  const shape = new THREE.Shape();
  shape.absellipse(0, 0, rx, ry, 0, Math.PI * 2, false, 0);
  return shape;
}

function arcShape(inner, outer, a0, a1) {
  const shape = new THREE.Shape();
  shape.absarc(0, 0, outer, a0, a1, false);
  shape.absarc(0, 0, inner, a1, a0, true);
  return shape;
}

function addShapePlanter(group, shape, x, s, height, wallMat, soilMat) {
  const bodyGeometry = new THREE.ExtrudeGeometry(shape, { depth: height, bevelEnabled: false, curveSegments: 32 });
  bodyGeometry.rotateX(-Math.PI / 2);
  const body = new THREE.Mesh(bodyGeometry, wallMat);
  body.position.set(x, 0, -s);
  group.add(body);
  const topGeometry = new THREE.ShapeGeometry(shape, 32);
  topGeometry.rotateX(-Math.PI / 2);
  const top = new THREE.Mesh(topGeometry, soilMat);
  top.position.set(x, height + 0.006, -s);
  group.add(top);
}

function addRoundPlanter(group, x, s, radius, height, wallMat, soilMat) {
  const body = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius * 0.94, height, 40), wallMat);
  body.position.set(x, height / 2, -s);
  group.add(body);
  const soil = new THREE.Mesh(new THREE.CylinderGeometry(radius * 0.88, radius * 0.88, 0.035, 40), soilMat);
  soil.position.set(x, height + 0.018, -s);
  group.add(soil);
}

function addSideWall(batch, material, side, halfW, start, depth, height, thickness = 0.36) {
  batch.box(material, side * (halfW + thickness / 2), height / 2, start + depth / 2,
    thickness, height, depth + thickness * 2);
}

function addBackWall(batch, material, halfW, end, height, thickness = 0.36) {
  batch.box(material, 0, height / 2, end + thickness / 2, halfW * 2 + thickness * 2, height, thickness);
}

function addWallCaps(batch, capMat, halfW, start, end, height, thickness = 0.36) {
  for (const side of [-1, 1]) {
    batch.box(capMat, side * (halfW + thickness / 2), height + 0.05, start + (end - start) / 2,
      thickness + 0.12, 0.1, end - start + thickness * 2 + 0.12);
  }
  batch.box(capMat, 0, height + 0.05, end + thickness / 2, halfW * 2 + thickness * 2 + 0.12, 0.1, thickness + 0.12);
}

function sideWindow(batch, halfW, side, frameMat, glassMat, s, y, w, h) {
  batch.box(frameMat, side * (halfW - 0.04), y, s, 0.08, h + 0.18, w + 0.18);
  batch.box(glassMat, side * (halfW - 0.095), y, s, 0.06, h, w);
}

function backWindow(batch, end, frameMat, glassMat, x, y, w, h) {
  batch.box(frameMat, x, y, end - 0.04, w + 0.18, h + 0.18, 0.08);
  batch.box(glassMat, x, y, end - 0.095, w, h, 0.06);
}

function addBenchAlongS(batch, seatMat, frameMat, x, s, length, backSide = 0) {
  batch.box(seatMat, x, 0.46, s, 0.55, 0.06, length);
  for (const ds of [-length * 0.34, length * 0.34]) {
    batch.box(frameMat, x, 0.23, s + ds, 0.46, 0.46, 0.07);
  }
  if (backSide) batch.box(seatMat, x + backSide * 0.28, 0.79, s, 0.06, 0.58, length);
}

function addCafeSet(group, batch, material, x, s) {
  const top = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.38, 0.04, 40), material);
  top.position.set(x, 0.73, -s);
  group.add(top);
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.045, 0.7, 20), material);
  stem.position.set(x, 0.36, -s);
  group.add(stem);
  const foot = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.26, 0.035, 40), material);
  foot.position.set(x, 0.018, -s);
  group.add(foot);
  function chair(px, pz, bx, bz) {
    batch.box(material, px, 0.45, pz, 0.42, 0.05, 0.42);
    for (const ox of [-0.16, 0.16]) for (const os of [-0.16, 0.16]) {
      batch.box(material, px + ox, 0.225, pz + os, 0.035, 0.45, 0.035);
    }
    if (bx) batch.box(material, px + bx, 0.74, pz, 0.05, 0.48, 0.42);
    else batch.box(material, px, 0.74, pz + bz, 0.42, 0.48, 0.05);
  }
  chair(x, s - 0.82, 0, -0.21);
  chair(x, s + 0.82, 0, 0.21);
  chair(x - 0.82, s, -0.21, 0);
  chair(x + 0.82, s, 0.21, 0);
}

function addRectPlanter(batch, material, soilMat, x, s, w, h, d) {
  batch.box(material, x, h / 2, s, w, h, d);
  batch.box(soilMat, x, h + 0.008, s, w - 0.14, 0.035, d - 0.14);
}

function createPlanting(surfaces) {
  const leaves = [], leafColors = [], flowers = [], flowerColors = [];
  const trunks = { green: [], birch: [] };
  function leaf(x, y, s, sx, sy, sz, color) {
    leaves.push(new THREE.Matrix4().compose(
      new THREE.Vector3(x, y, -s), new THREE.Quaternion(), new THREE.Vector3(sx, sy, sz)
    ));
    leafColors.push(color);
  }
  function flower(x, y, s, scale, color) {
    flowers.push(new THREE.Matrix4().compose(
      new THREE.Vector3(x, y, -s), new THREE.Quaternion(), new THREE.Vector3(scale, scale * 0.85, scale)
    ));
    flowerColors.push(color);
  }
  function tree(x, s, height, birch = false, colors = GREENS) {
    trunks[birch ? 'birch' : 'green'].push({ x, s, height });
    const u = height / 3.2, crownY = height * 0.72;
    const clusters = [
      [0, 0, 0, 0.72],
      [-0.4, -0.12, 0.1, 0.5],
      [0.4, -0.08, -0.1, 0.52],
      [0.02, 0.34, 0.02, 0.46],
      [-0.2, 0.22, -0.28, 0.4],
      [0.23, 0.25, 0.27, 0.4]
    ];
    clusters.forEach(([dx, dy, ds, sc], i) => {
      leaf(x + dx * u, crownY + dy * u, s + ds * u, sc * u, sc * u * 0.82, sc * u, colors[i % colors.length]);
    });
  }
  function scatterEllipse(cx, s, rx, ry, count, baseY, colors, min = 0.2, max = 0.4) {
    for (let i = 0; i < count; i++) {
      const a = i * 2.399963, r = Math.sqrt((i + 0.5) / count) * 0.82;
      const sc = min + (max - min) * (((i * 37) % 17) / 16);
      leaf(cx + Math.cos(a) * r * rx, baseY + sc * 0.3, s + Math.sin(a) * r * ry,
        sc, sc * 0.85, sc, colors[i % colors.length]);
    }
  }
  function scatterRect(x, s, w, d, count, baseY, colors, min = 0.2, max = 0.4) {
    for (let i = 0; i < count; i++) {
      const ox = (((i * 37) % 101) / 100 - 0.5) * (w - 0.24);
      const os = (((i * 53 + 17) % 101) / 100 - 0.5) * (d - 0.24);
      const sc = min + (max - min) * (((i * 29) % 13) / 12);
      leaf(x + ox, baseY + sc * 0.3, s + os, sc, sc * 0.85, sc, colors[i % colors.length]);
    }
  }
  function scatterArc(cx, s, r0, r1, a0, a1, count, baseY, colors, min = 0.2, max = 0.4) {
    for (let i = 0; i < count; i++) {
      const a = a0 + (a1 - a0) * ((i + 0.5) / count);
      const r = r0 + (r1 - r0) * (0.5 + 0.5 * Math.sin(i * 1.7 + 0.4));
      const sc = min + (max - min) * (((i * 31) % 11) / 10);
      leaf(cx + Math.cos(a) * r, baseY + sc * 0.3, s + Math.sin(a) * r,
        sc, sc * 0.85, sc, colors[i % colors.length]);
    }
  }
  function flowersInRect(x, s, w, d, count, baseY, colors = FLOWERS) {
    for (let i = 0; i < count; i++) {
      const ox = (((i * 41) % 97) / 96 - 0.5) * (w - 0.22);
      const os = (((i * 61 + 11) % 97) / 96 - 0.5) * (d - 0.22);
      flower(x + ox, baseY + 0.16 + (i % 3) * 0.045, s + os, 0.065 + (i % 4) * 0.016, colors[i % colors.length]);
    }
  }
  function flush(group) {
    if (leaves.length) {
      const material = surfaces.leaf.clone();
      material.color.setHex(0xffffff);
      material.roughness = 0.88;
      const mesh = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 2), material, leaves.length);
      leaves.forEach((matrix, i) => {
        mesh.setMatrixAt(i, matrix);
        mesh.setColorAt(i, new THREE.Color(leafColors[i]));
      });
      mesh.instanceMatrix.setUsage(THREE.StaticDrawUsage);
      if (mesh.instanceColor) mesh.instanceColor.setUsage(THREE.StaticDrawUsage);
      mesh.computeBoundingSphere();
      group.add(mesh);
    }
    if (flowers.length) {
      const material = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.82, metalness: 0 });
      const mesh = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 1), material, flowers.length);
      flowers.forEach((matrix, i) => {
        mesh.setMatrixAt(i, matrix);
        mesh.setColorAt(i, new THREE.Color(flowerColors[i]));
      });
      mesh.instanceMatrix.setUsage(THREE.StaticDrawUsage);
      if (mesh.instanceColor) mesh.instanceColor.setUsage(THREE.StaticDrawUsage);
      mesh.computeBoundingSphere();
      group.add(mesh);
    }
    function addTrunks(list, geometry, material) {
      if (!list.length) return;
      const mesh = new THREE.InstancedMesh(geometry, material, list.length);
      list.forEach(({ x, s, height }, i) => {
        const u = height / 3.2;
        mesh.setMatrixAt(i, new THREE.Matrix4().compose(
          new THREE.Vector3(x, height / 2, -s), new THREE.Quaternion(), new THREE.Vector3(u, height, u)
        ));
      });
      mesh.instanceMatrix.setUsage(THREE.StaticDrawUsage);
      mesh.computeBoundingSphere();
      group.add(mesh);
    }
    addTrunks(trunks.green, new THREE.CylinderGeometry(0.075, 0.13, 1, 16),
      new THREE.MeshStandardMaterial({ color: 0x5c4d3e, roughness: 0.9 }));
    addTrunks(trunks.birch, new THREE.CylinderGeometry(0.045, 0.075, 1, 16),
      new THREE.MeshStandardMaterial({ color: 0xcac4b6, roughness: 0.82 }));
  }
  return { leaf, flower, tree, scatterEllipse, scatterRect, scatterArc, flowersInRect, flush };
}

function buildThreshold(group, batch, obstacles, lobby, profile, masonry, stone, frame, clearGlass) {
  const { portalX, portalWidth } = profile;
  const d = lobby.depth, wallZ = -(d + 0.13);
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
    batch.box(masonry, centerX, 0.15, d + 0.13, widthPart, 0.3, 0.22);
    batch.box(frame, centerX, 2.54, d + 0.13, widthPart, 0.08, 0.22);
    obstacles.push([edge, edge + widthPart, d - 0.28, d + 0.28]);
  }
  const headBase = 2.56;
  if (lobby.height > headBase + 0.05) {
    batch.box(masonry, 0, (headBase + lobby.height) / 2, d + 0.13,
      lobby.width, lobby.height - headBase, 0.24);
  }
  batch.box(stone, portalX, 0.028, d + 0.06, portalWidth + 0.42, 0.056, 0.62);
  batch.box(frame, portalX, 0.31, d + 0.13, portalWidth, 0.055, 0.35);
  batch.box(frame, portalX, 2.48, d + 0.13, portalWidth, 0.08, 0.24);
  for (const side of [-1, 1]) {
    const parkedX = portalX + side * (portalWidth / 2 + 0.34);
    const leaf = new THREE.Mesh(new THREE.PlaneGeometry(0.64, 2.12), clearGlass);
    leaf.position.set(parkedX, 1.37, wallZ - 0.018);
    group.add(leaf);
    batch.box(frame, parkedX + side * 0.34, 1.38, d + 0.16, 0.045, 2.15, 0.06);
  }
}

function buildFeldaCourt(group, batch, obstacles, surfaces, profile, lobby, start, end, halfW, depth, planting) {
  const groundWidth = Math.max(profile.width, lobby.width);
  const floorMaterial = new THREE.MeshStandardMaterial({
    map: paverTexture(profile, groundWidth, depth), color: 0xffffff,
    roughness: 0.82, metalness: 0.01, envMapIntensity: 0.35
  });
  addFloor(group, floorMaterial, groundWidth, depth, start);

  const wallMat = tint(surfaces['render-ivory'], 0xd9d5cc);
  const bandMat = tint(surfaces['panel-grey'], 0x8a8c8d);
  const frameMat = new THREE.MeshStandardMaterial({ color: 0x27323a, roughness: 0.34, metalness: 0.55, envMapIntensity: 0.8 });
  const glassMat = new THREE.MeshStandardMaterial({ color: 0x243744, roughness: 0.14, metalness: 0.25, envMapIntensity: 1.05 });
  const height = 9.6;
  addSideWall(batch, wallMat, -1, halfW, start, depth, height);
  addSideWall(batch, wallMat, 1, halfW, start, depth, height);
  addBackWall(batch, wallMat, halfW, end, height);
  addWallCaps(batch, tint(surfaces['metal-dark'], 0x20272c), halfW, start, end, height);

  // Modern grey/ivory facade with large high-level windows and ground glazing.
  for (const side of [-1, 1]) {
    for (const y of [4.5, 7.25]) {
      for (let s = start + 1.5; s <= end - 1.1; s += 2.45) {
        sideWindow(batch, halfW, side, frameMat, glassMat, s, y, 1.5, 2.0);
      }
    }
    for (const s of [start + 2.4, start + 5.8, start + 8.8]) {
      sideWindow(batch, halfW, side, frameMat, glassMat, s, 1.6, 1.85, 2.25);
    }
    batch.box(bandMat, side * (halfW - 0.015), 3.12, start + depth / 2, 0.035, 0.16, depth - 0.2);
    batch.box(bandMat, side * (halfW + 0.2), height - 0.08, start + depth / 2, 0.42, 0.16, depth + 0.5);
  }
  for (const y of [4.5, 7.25]) {
    for (let x = -halfW + 1.5; x <= halfW - 1.1; x += 2.35) {
      backWindow(batch, end, frameMat, glassMat, x, y, 1.45, 2.0);
    }
  }

  // Living wall at the far end, with a low stone base and projecting greenery.
  const hedgeMat = tint(surfaces.leaf, 0xdbe8cf);
  batch.box(tint(surfaces.stone, 0xa8a59c), 0, 0.2, end - 0.34, 9.4, 0.4, 0.5);
  batch.box(hedgeMat, 0, 2.02, end - 0.16, 9.2, 3.45, 0.24);
  const trellis = tint(surfaces['metal-dark'], 0x2c3336);
  for (let x = -4.2; x <= 4.21; x += 1.4) {
    batch.box(trellis, x, 2.02, end - 0.3, 0.045, 3.35, 0.06);
  }
  for (let x = -4.15; x <= 4.2; x += 0.56) {
    planting.leaf(x, 1.15 + Math.abs(((x * 7 + 9) % 3)) * 0.55, end - 0.42, 0.25, 0.22, 0.17,
      GREENS[Math.abs(Math.round(x * 3)) % GREENS.length]);
  }

  // Circular tree planter wrapped by a segmented timber bench.
  const cx = 0.1, cs = start + 5.05;
  const planterMat = tint(surfaces.concrete, 0xb1aea6);
  const soilMat = new THREE.MeshStandardMaterial({ color: profile.soil, roughness: 0.95 });
  const benchMat = tint(surfaces.timber, profile.bench);
  const supportMat = tint(surfaces['metal-dark'], 0x30373b);
  addRoundPlanter(group, cx, cs, 1.12, 0.58, planterMat, soilMat);
  const seatGeo = new THREE.BoxGeometry(0.34, 0.06, 0.58);
  const seats = new THREE.InstancedMesh(seatGeo, benchMat, 28);
  const supportGeo = new THREE.BoxGeometry(0.08, 0.44, 0.08);
  const supports = new THREE.InstancedMesh(supportGeo, supportMat, 8);
  const matrix = new THREE.Matrix4(), quat = new THREE.Quaternion(), pos = new THREE.Vector3();
  const up = new THREE.Vector3(0, 1, 0), one = new THREE.Vector3(1, 1, 1);
  for (let i = 0; i < 28; i++) {
    const angle = (i / 28) * Math.PI * 2;
    pos.set(cx + Math.cos(angle) * 1.68, 0.47, -(cs + Math.sin(angle) * 1.68));
    quat.setFromAxisAngle(up, angle + Math.PI / 2);
    matrix.compose(pos, quat, one);
    seats.setMatrixAt(i, matrix);
    if (i < 8) {
      const a = (i / 8) * Math.PI * 2;
      matrix.compose(
        new THREE.Vector3(cx + Math.cos(a) * 1.68, 0.22, -(cs + Math.sin(a) * 1.68)),
        new THREE.Quaternion().setFromAxisAngle(up, a + Math.PI / 2), one
      );
      supports.setMatrixAt(i, matrix);
    }
  }
  for (const mesh of [seats, supports]) {
    mesh.instanceMatrix.setUsage(THREE.StaticDrawUsage);
    mesh.computeBoundingSphere();
    group.add(mesh);
  }
  planting.tree(cx, cs, 3.7, false, GREENS);
  planting.scatterEllipse(cx, cs, 0.82, 0.82, 9, 0.64, GREENS, 0.2, 0.34);
  obstacles.push([cx - 2.12, cx + 2.12, cs - 2.12, cs + 2.12]);

  // Two slim planted edges keep the court soft without blocking the route.
  addRectPlanter(batch, tint(surfaces.concrete, 0x9c9992), soilMat, -halfW + 0.62, start + 8.4, 0.9, 0.62, 1.9);
  planting.scatterRect(-halfW + 0.62, start + 8.4, 0.7, 1.65, 4, 0.63, GREENS, 0.2, 0.32);
  obstacles.push([-halfW + 0.05, -halfW + 1.2, start + 7.35, start + 9.45]);
}

function buildScapeCourt(group, batch, obstacles, surfaces, profile, lobby, start, end, halfW, depth, planting) {
  const groundWidth = Math.max(profile.width, lobby.width);
  const floorMaterial = new THREE.MeshStandardMaterial({
    map: paverTexture(profile, groundWidth, depth), color: 0xffffff,
    roughness: 0.8, metalness: 0.01, envMapIntensity: 0.4
  });
  addFloor(group, floorMaterial, groundWidth, depth, start);

  const wallLight = tint(surfaces['render-ivory'], 0xd8d5cd);
  const wallBrick = tint(surfaces['brick-red'], 0xd9b9a9);
  const frameMat = new THREE.MeshStandardMaterial({ color: 0x202a32, roughness: 0.34, metalness: 0.55, envMapIntensity: 0.85 });
  const glassMat = new THREE.MeshStandardMaterial({ color: 0x253846, roughness: 0.14, metalness: 0.24, envMapIntensity: 1.05 });
  const height = 9.4;
  addSideWall(batch, wallBrick, -1, halfW, start, depth, height);
  addSideWall(batch, wallLight, 1, halfW, start, depth, height);
  addBackWall(batch, wallLight, halfW, end, height);
  addWallCaps(batch, tint(surfaces['metal-dark'], 0x20272c), halfW, start, end, height);

  for (const side of [-1, 1]) {
    for (const y of [4.3, 7.1]) {
      for (let s = start + 1.4; s <= end - 1.2; s += 2.35) {
        sideWindow(batch, halfW, side, frameMat, glassMat, s, y, 1.45, 1.85);
      }
    }
    for (const s of [start + 2.1, start + 4.85, start + 7.6, start + 10.2]) {
      sideWindow(batch, halfW, side, frameMat, glassMat, s, 1.65, 1.7, 2.2);
    }
  }
  for (const y of [4.3, 7.1]) {
    for (let x = -halfW + 1.5; x <= halfW - 1.2; x += 2.2) {
      backWindow(batch, end, frameMat, glassMat, x, y, 1.4, 1.85);
    }
  }
  for (const x of [-3.6, -1.8, 0, 1.8, 3.6]) {
    backWindow(batch, end, frameMat, glassMat, x, 1.55, 1.62, 2.25);
  }

  const navyMat = tint(surfaces.concrete, profile.navy);
  const whiteMat = tint(surfaces.concrete, profile.white);
  const soilMat = new THREE.MeshStandardMaterial({ color: profile.soil, roughness: 0.95 });
  const benchMat = tint(surfaces.timber, profile.bench);
  const trimMat = tint(surfaces['metal-dark'], 0x1b242b);
  const yellow = new THREE.MeshStandardMaterial({ color: profile.yellow, roughness: 0.42, metalness: 0.3, envMapIntensity: 0.7 });
  const magenta = new THREE.MeshStandardMaterial({ color: profile.magenta, roughness: 0.42, metalness: 0.3, envMapIntensity: 0.7 });

  // Sweeping navy planters with birch trees and lush underplanting.
  const arcOuter = 4.35, arcInner = 3.2;
  addShapePlanter(group, arcShape(arcInner, arcOuter, -0.62, 0.62), -8.0, start + 5.5, 0.58, navyMat, soilMat);
  addShapePlanter(group, arcShape(arcInner + 0.05, arcOuter + 0.1, Math.PI - 0.62, Math.PI + 0.62), 8.0, start + 5.5, 0.58, navyMat, soilMat);
  addShapePlanter(group, ellipseShape(2.5, 1.05), 0.2, start + 10.35, 0.58, navyMat, soilMat);
  obstacles.push([-5.5, -3.55, start + 2.82, start + 8.18]);
  obstacles.push([3.42, 4.9, start + 2.82, start + 8.18]);
  obstacles.push([-2.45, 2.85, start + 9.15, start + 11.56]);

  for (const a of [-0.3, 0.3]) {
    const x = -8 + 3.76 * Math.cos(a), s = start + 5.5 + 3.76 * Math.sin(a);
    planting.tree(x, s, 3.55 + (a > 0 ? 0.2 : 0), true, GREENS);
  }
  for (const a of [Math.PI - 0.3, Math.PI + 0.3]) {
    const x = 8 + 3.82 * Math.cos(a), s = start + 5.5 + 3.82 * Math.sin(a);
    planting.tree(x, s, 3.5 + (a > Math.PI ? 0.18 : 0), true, GREENS);
  }
  planting.tree(-0.95, start + 10.35, 3.4, true, GREENS);
  planting.tree(1.35, start + 10.35, 3.15, true, GREENS);
  planting.scatterArc(-8, start + 5.5, arcInner + 0.2, arcOuter - 0.2, -0.55, 0.55, 11, 0.64, GREENS, 0.22, 0.4);
  planting.scatterArc(8, start + 5.5, arcInner + 0.25, arcOuter - 0.15, Math.PI - 0.55, Math.PI + 0.55, 11, 0.64, GREENS, 0.22, 0.4);
  planting.scatterEllipse(0.2, start + 10.35, 2.15, 0.8, 9, 0.64, GREENS, 0.22, 0.4);

  // Round white concrete planters with birch trees, straight from the garden photos.
  addRoundPlanter(group, -5.3, start + 1.45, 0.72, 0.66, whiteMat, soilMat);
  addRoundPlanter(group, 6.4, start + 1.8, 0.68, 0.62, whiteMat, soilMat);
  planting.tree(-5.3, start + 1.45, 3.15, true, SILVER);
  planting.tree(6.4, start + 1.8, 2.95, true, SILVER);
  obstacles.push([-6.15, -4.45, start + 0.6, start + 2.3]);
  obstacles.push([5.55, 7.25, start + 0.95, start + 2.65]);

  // Bright café tables and chairs, matching the yellow and magenta seating refs.
  addCafeSet(group, batch, yellow, -1.5, start + 3.4);
  addCafeSet(group, batch, magenta, 1.7, start + 6.3);
  obstacles.push([-2.85, -0.15, start + 1.9, start + 4.9]);
  obstacles.push([0.35, 3.05, start + 4.8, start + 7.8]);

  // Timber slatted bench beside the right planted edge.
  addBenchAlongS(batch, benchMat, trimMat, 6.35, start + 5.9, 2.6, 0);
  obstacles.push([5.95, 6.75, start + 4.5, start + 7.3]);
}

function buildGrandCourt(group, batch, obstacles, surfaces, profile, lobby, start, end, halfW, depth, planting) {
  const groundWidth = Math.max(profile.width, lobby.width);
  const floorMaterial = new THREE.MeshStandardMaterial({
    map: deckTexture(profile, groundWidth, depth), color: 0xffffff,
    roughness: 0.84, metalness: 0.01, envMapIntensity: 0.35
  });
  addFloor(group, floorMaterial, groundWidth, depth, start);
  const width = profile.width;

  const wingMat = tint(surfaces['brick-charcoal'], 0xd9c8bc);
  const orangeMat = new THREE.MeshStandardMaterial({ color: profile.orange, roughness: 0.62, metalness: 0.04 });
  const frameMat = new THREE.MeshStandardMaterial({ color: 0x1f252b, roughness: 0.4, metalness: 0.55, envMapIntensity: 0.8 });
  const glassMat = new THREE.MeshStandardMaterial({ color: 0x2b3c48, roughness: 0.15, metalness: 0.24, envMapIntensity: 1.0 });
  const trimMat = tint(surfaces['metal-dark'], 0x1b2024);
  const planterMat = tint(surfaces.concrete, profile.planter);
  const soilMat = new THREE.MeshStandardMaterial({ color: profile.soil, roughness: 0.95 });
  const benchMat = tint(surfaces.timber, profile.bench);
  const balustradeGlass = new THREE.MeshStandardMaterial({
    color: 0xcbdde4, transparent: true, opacity: 0.22, roughness: 0.06,
    metalness: 0.04, envMapIntensity: 0.8, side: THREE.DoubleSide, depthWrite: false
  });

  // Tall brick/orange wing on the left, open glass balustrade to the views.
  const wingHeight = 10.6;
  addSideWall(batch, wingMat, -1, halfW, start, depth, wingHeight);
  batch.box(trimMat, -(halfW - 0.01), 3.15, start + depth / 2, 0.04, 0.16, depth - 0.2);
  for (const y of [4.45, 7.25, 9.35]) {
    for (let s = start + 1.5; s <= end - 1.2; s += 2.45) {
      const bay = Math.round((s - start) / 2.45);
      if (bay % 4 === 2) {
        batch.box(orangeMat, -(halfW - 0.055), y, s, 0.05, 1.72, 1.35);
      } else {
        sideWindow(batch, halfW, -1, frameMat, glassMat, s, y, 1.35, y > 9 ? 1.35 : 1.8);
      }
    }
  }
  for (const s of [start + 2.1, start + 6.8, start + 11.2]) {
    sideWindow(batch, halfW, -1, frameMat, glassMat, s, 1.65, 1.75, 2.2);
  }

  // Glass balustrade on the right and far edges.
  const railX = halfW - 0.06, railEnd = end - 0.06;
  const sideGlass = new THREE.Mesh(new THREE.BoxGeometry(0.035, 1.1, depth - 0.16), balustradeGlass);
  sideGlass.position.set(railX, 0.66, -(start + depth / 2));
  group.add(sideGlass);
  const endGlass = new THREE.Mesh(new THREE.BoxGeometry(width - 0.14, 1.1, 0.035), balustradeGlass);
  endGlass.position.set(0, 0.66, -railEnd);
  group.add(endGlass);
  for (const y of [0.11, 1.23]) {
    batch.box(trimMat, railX, y, start + depth / 2, 0.06, 0.055, depth);
    batch.box(trimMat, 0, y, railEnd, width - 0.05, 0.055, 0.06);
  }
  for (let s = start + 0.15; s <= end - 0.1; s += 1.85) {
    batch.box(trimMat, railX, 0.68, s, 0.06, 1.22, 0.06);
  }
  for (let x = -halfW + 0.12; x <= halfW - 0.08; x += 1.85) {
    batch.box(trimMat, x, 0.68, railEnd, 0.06, 1.22, 0.06);
  }

  // Planter modules and timber slat benches seen on the podium roof garden.
  function planter(x, t, w, d, h = 0.72) {
    const s = start + t;
    addRectPlanter(batch, planterMat, soilMat, x, s, w, h, d);
    obstacles.push([x - w / 2 - 0.12, x + w / 2 + 0.12, s - d / 2 - 0.12, s + d / 2 + 0.12]);
    return s;
  }
  planter(-8.05, 6.5, 1.55, 5.2);
  planter(8.0, 5.6, 1.55, 4.6);
  planter(1.8, 12.0, 5.2, 1.25);
  planter(-1.8, 2.4, 2.4, 1.1);

  addBenchAlongS(batch, benchMat, trimMat, -6.95, start + 6.5, 3.8, 0);
  addBenchAlongS(batch, benchMat, trimMat, 6.95, start + 5.6, 3.2, 0);
  obstacles.push([-7.35, -6.55, start + 4.5, start + 8.5]);
  obstacles.push([6.55, 7.35, start + 3.9, start + 7.3]);

  planting.tree(-8.05, start + 5.1, 2.8, false, OLIVE);
  planting.tree(8.0, start + 4.4, 2.55, false, OLIVE);
  planting.tree(0.45, start + 12.0, 2.85, false, OLIVE);
  planting.tree(3.15, start + 12.0, 2.45, false, OLIVE);
  planting.tree(-1.8, start + 2.4, 2.25, false, OLIVE);
  planting.scatterRect(-8.05, start + 7.6, 1.25, 2.5, 8, 0.74, OLIVE, 0.22, 0.42);
  planting.scatterRect(8.0, start + 6.6, 1.25, 2.2, 8, 0.74, OLIVE, 0.22, 0.42);
  planting.scatterRect(1.8, start + 12.0, 4.9, 0.95, 12, 0.74, OLIVE, 0.22, 0.42);
  planting.scatterRect(1.8, start + 12.0, 4.9, 0.95, 12, 0.84, OLIVE, 0.18, 0.28);
  planting.scatterRect(-1.8, start + 2.4, 2.1, 0.82, 7, 0.74, OLIVE, 0.22, 0.4);

  // A parapet-edge bench on the open right/far corner.
  addBenchAlongS(batch, benchMat, trimMat, 7.7, start + 10.9, 1.9, 0);
  obstacles.push([7.3, 8.1, start + 9.85, start + 11.95]);

  // Procedural Wembley skyline and stadium arch beyond the glass, reinforcing
  // the elevated podium setting without claiming a surveyed horizon.
  const farMat = new THREE.MeshStandardMaterial({ color: 0x7c8a94, roughness: 0.9, metalness: 0.02 });
  const farLight = new THREE.MeshStandardMaterial({ color: 0x9ba6ad, roughness: 0.88, metalness: 0.02 });
  const skyline = [
    [-42, 82, 16, 11, 12, 0], [-26, 98, 12, 8, 12, 1], [-13, 78, 10, 14, 10, 0],
    [34, 86, 14, 15, 12, 0], [48, 105, 18, 10, 14, 1], [2, 68, 9, 7, 8, 1],
    [24, 72, 9, 10, 8, 0], [-34, 68, 10, 8, 8, 1], [62, 92, 15, 12, 12, 0]
  ];
  for (const [x, dist, w, h, dpt, light] of skyline) {
    batch.box(light ? farLight : farMat, x, h / 2, end + dist, w, h, dpt);
  }
  batch.box(farMat, 10, 3, end + 120, 58, 6, 22);
  const arch = new THREE.Mesh(
    new THREE.TorusGeometry(20, 0.38, 16, 96, Math.PI),
    new THREE.MeshStandardMaterial({ color: 0xe7edf2, roughness: 0.58, metalness: 0.08 })
  );
  arch.position.set(10, 2.8, -(end + 120));
  group.add(arch);
}

function buildRafflesCourt(group, batch, obstacles, surfaces, profile, lobby, start, end, halfW, depth, planting) {
  const groundWidth = Math.max(profile.width, lobby.width);
  const floorMaterial = new THREE.MeshStandardMaterial({
    map: paverTexture(profile, groundWidth, depth), color: 0xffffff,
    roughness: 0.82, metalness: 0.01, envMapIntensity: 0.35
  });
  addFloor(group, floorMaterial, groundWidth, depth, start);

  const wallMat = tint(surfaces['render-ivory'], 0xddd9ce);
  const bandMat = tint(surfaces['panel-grey'], 0xa6a8a8);
  const frameMat = new THREE.MeshStandardMaterial({ color: 0x272f35, roughness: 0.35, metalness: 0.5, envMapIntensity: 0.8 });
  const glassMat = new THREE.MeshStandardMaterial({ color: 0x263944, roughness: 0.14, metalness: 0.25, envMapIntensity: 1.0 });
  const height = 9.5;
  addSideWall(batch, wallMat, -1, halfW, start, depth, height);
  addSideWall(batch, wallMat, 1, halfW, start, depth, height);
  addBackWall(batch, wallMat, halfW, end, height);
  addWallCaps(batch, tint(surfaces['metal-dark'], 0x22282c), halfW, start, end, height);

  for (const side of [-1, 1]) {
    for (const y of [4.25, 7.15]) {
      for (let s = start + 1.45; s <= end - 1.2; s += 2.35) {
        sideWindow(batch, halfW, side, frameMat, glassMat, s, y, 1.45, 1.9);
      }
    }
    for (const s of [start + 2.15, start + 4.9, start + 7.65, start + 10.25]) {
      sideWindow(batch, halfW, side, frameMat, glassMat, s, 1.65, 1.65, 2.2);
    }
    batch.box(bandMat, side * (halfW - 0.015), 3.12, start + depth / 2, 0.035, 0.14, depth - 0.2);
  }
  for (const y of [4.25, 7.15]) {
    for (let x = -halfW + 1.5; x <= halfW - 1.2; x += 2.2) {
      backWindow(batch, end, frameMat, glassMat, x, y, 1.4, 1.9);
    }
  }
  for (const x of [-5.5, -3.7, -1.9, 0, 1.9, 3.7, 5.5]) {
    backWindow(batch, end, frameMat, glassMat, x, 1.58, 1.6, 2.2);
  }

  // Central artificial lawn with dark edging.
  const lawnMat = new THREE.MeshStandardMaterial({
    map: lawnTexture(8.2, 5.6), color: 0xffffff, roughness: 0.95, metalness: 0.01, envMapIntensity: 0.25
  });
  const lawnGeo = new THREE.PlaneGeometry(8.2, 5.6);
  lawnGeo.rotateX(-Math.PI / 2);
  const lawn = new THREE.Mesh(lawnGeo, lawnMat);
  const lawnX = -0.5, lawnT = 5.6, lawnS = start + lawnT;
  lawn.position.set(lawnX, 0.02, -lawnS);
  group.add(lawn);
  const edgeMat = tint(surfaces['metal-dark'], 0x343d3f);
  for (const ds of [-2.84, 2.84]) batch.box(edgeMat, lawnX, 0.024, lawnS + ds, 8.32, 0.024, 0.06);
  for (const dx of [-4.14, 4.14]) batch.box(edgeMat, lawnX + dx, 0.024, lawnS, 0.06, 0.024, 5.72);

  // White outdoor table-tennis table on the lawn.
  const tableX = -0.8, tableS = start + 5.55;
  const tableTopMat = new THREE.MeshStandardMaterial({ color: 0x3d6b82, roughness: 0.46, metalness: 0.12, envMapIntensity: 0.7 });
  const whiteMat = new THREE.MeshStandardMaterial({ color: 0xf0f0e8, roughness: 0.52, metalness: 0.12, envMapIntensity: 0.5 });
  const netMat = new THREE.MeshStandardMaterial({ color: 0xdce1e0, roughness: 0.82, metalness: 0.02 });
  batch.box(tableTopMat, tableX - 0.69, 0.78, tableS, 1.34, 0.04, 1.5);
  batch.box(tableTopMat, tableX + 0.69, 0.78, tableS, 1.34, 0.04, 1.5);
  for (const ds of [-0.74, 0.74]) batch.box(whiteMat, tableX, 0.67, tableS + ds, 2.74, 0.14, 0.05);
  for (const dx of [-1.36, 1.36]) batch.box(whiteMat, tableX + dx, 0.67, tableS, 0.05, 0.14, 1.5);
  for (const dx of [-1.02, 1.02]) for (const ds of [-0.55, 0.55]) {
    batch.box(whiteMat, tableX + dx, 0.36, tableS + ds, 0.08, 0.72, 0.08);
  }
  batch.box(whiteMat, tableX, 0.18, tableS, 2.1, 0.07, 1.1);
  batch.box(whiteMat, tableX, 0.802, tableS, 2.68, 0.007, 0.028);
  for (const ds of [-0.72, 0.72]) batch.box(whiteMat, tableX, 0.802, tableS + ds, 2.68, 0.007, 0.026);
  for (const dx of [-1.34, 1.34]) batch.box(whiteMat, tableX + dx, 0.802, tableS, 0.026, 0.007, 1.48);
  for (const ds of [-0.82, 0.82]) batch.box(whiteMat, tableX, 0.9, tableS + ds, 0.04, 0.22, 0.04);
  batch.box(netMat, tableX, 0.9, tableS, 0.022, 0.17, 1.62);
  batch.box(frameMat, tableX, 0.99, tableS, 0.035, 0.025, 1.64);
  obstacles.push([tableX - 1.54, tableX + 1.54, tableS - 0.94, tableS + 0.94]);

  // Dark steel shade canopy with pale fabric panels and a bench beneath.
  const canopyX = -6.15, canopyS = start + 6.0;
  const darkFrame = tint(surfaces['metal-dark'], 0x20272b);
  const fabricMat = new THREE.MeshStandardMaterial({ color: 0xefede6, roughness: 0.9, metalness: 0, side: THREE.DoubleSide });
  for (const x of [-7.18, -5.12]) for (const ds of [-2.2, 2.2]) {
    batch.box(darkFrame, x, 1.36, canopyS + ds, 0.1, 2.72, 0.1);
    obstacles.push([x - 0.14, x + 0.14, canopyS + ds - 0.14, canopyS + ds + 0.14]);
  }
  for (const ds of [-2.2, 2.2]) batch.box(darkFrame, canopyX, 2.72, canopyS + ds, 2.16, 0.12, 0.12);
  for (const x of [-7.18, -5.12]) batch.box(darkFrame, x, 2.72, canopyS, 0.1, 0.12, 4.5);
  for (const dt of [-1.42, 0, 1.42]) {
    batch.box(fabricMat, canopyX, 2.84, canopyS + dt, 2.05, 0.035, 1.3);
  }
  for (const dt of [-0.72, 0.72]) {
    batch.box(darkFrame, canopyX, 2.8, canopyS + dt, 2.18, 0.06, 0.06);
  }
  const benchMat = tint(surfaces.timber, profile.bench);
  addBenchAlongS(batch, benchMat, darkFrame, -6.55, canopyS, 3.05, -1);
  obstacles.push([-7.0, -6.05, canopyS - 1.65, canopyS + 1.65]);

  // Planters with silvery shrubs, small trees and pink flowers.
  const planterMat = tint(surfaces.concrete, profile.planter);
  const soilMat = new THREE.MeshStandardMaterial({ color: profile.soil, roughness: 0.95 });
  const planters = [
    [-3.9, 10.7, 3.0, 1.15], [4.1, 10.7, 3.0, 1.15],
    [-4.5, 1.5, 2.2, 1.0], [6.9, 7.8, 1.4, 3.2]
  ];
  for (const [x, t, w, d] of planters) {
    const s = start + t;
    addRectPlanter(batch, planterMat, soilMat, x, s, w, 0.62, d);
    obstacles.push([x - w / 2 - 0.14, x + w / 2 + 0.14, s - d / 2 - 0.14, s + d / 2 + 0.14]);
    planting.scatterRect(x, s, w - 0.15, d - 0.15, Math.max(5, Math.round(w * d * 2.2)), 0.65, SILVER, 0.2, 0.36);
    planting.flowersInRect(x, s, w - 0.15, d - 0.15, Math.max(4, Math.round(w * d * 1.5)), 0.65);
  }
  planting.tree(-4.55, start + 10.7, 2.7, false, SILVER);
  planting.tree(4.65, start + 10.7, 2.45, false, SILVER);
  planting.tree(6.9, start + 7.5, 2.55, false, SILVER);
  planting.tree(-4.5, start + 1.5, 2.25, true, GREENS);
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

  const masonry = id === 'grand'
    ? tint(surfaces['brick-charcoal'], profile.header)
    : tint(surfaces.concrete, profile.header);
  const stone = tint(surfaces.stone, profile.stone);
  const frame = tint(surfaces['metal-bright'], profile.trim);
  const clearGlass = new THREE.MeshStandardMaterial({
    color: 0xd8e5e5, transparent: true, opacity: 0.2, roughness: 0.16,
    metalness: 0.03, envMapIntensity: 0.55, side: THREE.DoubleSide, depthWrite: false
  });
  buildThreshold(group, batch, obstacles, lobby, profile, masonry, stone, frame, clearGlass);

  const planting = createPlanting(surfaces);
  if (id === 'felda') buildFeldaCourt(group, batch, obstacles, surfaces, profile, lobby, start, end, halfW, depth, planting);
  else if (id === 'scape') buildScapeCourt(group, batch, obstacles, surfaces, profile, lobby, start, end, halfW, depth, planting);
  else if (id === 'grand') buildGrandCourt(group, batch, obstacles, surfaces, profile, lobby, start, end, halfW, depth, planting);
  else if (id === 'raffles') buildRafflesCourt(group, batch, obstacles, surfaces, profile, lobby, start, end, halfW, depth, planting);

  planting.flush(group);
  batch.flush(group);
  return { group, obstacles, width, depth, portalX, portalWidth };
}
