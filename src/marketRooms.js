import * as THREE from 'three';

// Walkable interiors for the late-2019 Olympic Way frontages: BOXPARK Wembley,
// Wembley Park Market at 27–29 Olympic Way, Novotel London Wembley, Butlers at
// 9 Olympic Way, Sainsbury's Local in Brent Civic Centre and Tesco Express off
// Lakeside Way. Every plan is an estimate from opening coverage, OSM outlines
// and the published 371 m² market area; see MARKETS.md for sources and limits.

export const MARKET_SPECS = {
  boxpark: {
    name: 'BOXPARK Wembley', tag: 'BOX HALL · EST. LAYOUT', note: 'Units estimated',
    representative: true, width: 44, depth: 58, height: 8.6, rot: -Math.PI / 2,
    origin: [6000, 0], floor: 'granite', floorTint: 0x8c8d89, wall: 0x33383c, accent: 0xc9402a
  },
  market: {
    name: 'Wembley Park Market', tag: '371 m² · EST. LAYOUT', note: 'Stalls estimated',
    representative: true, width: 14.4, depth: 25.8, height: 3.6, rot: Math.PI / 2,
    origin: [6200, 0], floor: 'wood-floor', floorTint: 0xd9c6a5, wall: 0xf1ece1, accent: 0x2c3a33
  },
  novotel: {
    name: 'Novotel London Wembley', tag: 'HOTEL LOBBY · ESTIMATE',
    width: 16, depth: 12, height: 4.4, rot: Math.PI / 2,
    origin: [6400, 0], floor: 'granite', floorTint: 0x99968d, wall: 0xeae5dc, accent: 0x1e3a5c
  },
  butlers: {
    name: 'Butlers Fine Foods', tag: '9 OLYMPIC WAY · ESTIMATE',
    width: 9.6, depth: 8.5, height: 3.2, rot: Math.PI / 2,
    origin: [6600, 0], floor: 'granite', floorTint: 0xc7c2b6, wall: 0xf0ede5, accent: 0x274235
  },
  sainsburys: {
    name: "Sainsbury's Local", tag: 'CIVIC CENTRE · ESTIMATE',
    width: 18, depth: 12, height: 3.5, rot: Math.PI,
    origin: [6800, 0], floor: 'granite', floorTint: 0xd0cdc4, wall: 0xf3f0e8, accent: 0xf06c00
  },
  tesco: {
    name: 'Tesco Express', tag: 'CONVENIENCE · ESTIMATE',
    width: 12, depth: 9, height: 3.2, rot: Math.PI / 2,
    origin: [7000, 0], floor: 'granite', floorTint: 0xd3d0c6, wall: 0xf2f0e9, accent: 0x00539f
  }
};

// ---------------------------------------------------------------- helpers

function canvasTexture(width, height, draw) {
  const element = document.createElement('canvas');
  element.width = width;
  element.height = height;
  draw(element.getContext('2d'), width, height);
  const map = new THREE.CanvasTexture(element);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;
  return map;
}

function fitText(g, value, x, y, maxWidth, size, colour, weight = 800) {
  let s = size;
  g.fillStyle = colour;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.font = `${weight} ${s}px Arial`;
  while (g.measureText(value).width > maxWidth && s > 8) {
    s -= 1;
    g.font = `${weight} ${s}px Arial`;
  }
  g.fillText(value, x, y);
}

function batcher() {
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

function signFace(parent, texture, x, y, s, w, h, facing = 0) {
  const mesh = new THREE.Mesh(
    new THREE.PlaneGeometry(w, h),
    new THREE.MeshBasicMaterial({ map: texture, toneMapped: false })
  );
  mesh.position.set(x, y, -s);
  mesh.rotation.y = facing;
  parent.add(mesh);
  return mesh;
}

function makeMaterials(spec, S) {
  const source = S[spec.floor] || S.granite;
  const floor = new THREE.MeshStandardMaterial({
    map: source.map, normalMap: source.normalMap, roughnessMap: source.roughnessMap,
    aoMap: source.aoMap, aoMapIntensity: 0.65, dithering: true,
    color: spec.floorTint, roughness: 0.72, metalness: 0, envMapIntensity: 0.65,
    normalScale: new THREE.Vector2(0.45, 0.45)
  });
  const wall = new THREE.MeshStandardMaterial({
    map: S.render.map, normalMap: S.render.normalMap,
    aoMap: S.render.aoMap, aoMapIntensity: 0.65, dithering: true,
    color: spec.wall, roughness: 0.92, metalness: 0, envMapIntensity: 0.35,
    normalScale: new THREE.Vector2(0.3, 0.3)
  });
  const ceiling = new THREE.MeshStandardMaterial({ color: 0xe9e5dd, roughness: 0.95, envMapIntensity: 0.22 });
  const dark = new THREE.MeshStandardMaterial({ color: 0x22262a, roughness: 0.55, metalness: 0.3 });
  const accent = new THREE.MeshStandardMaterial({ color: spec.accent, roughness: 0.55, metalness: 0.08 });
  const oak = new THREE.MeshStandardMaterial({
    map: S.timber.map, normalMap: S.timber.normalMap, color: 0xbfa480,
    roughness: 0.55, metalness: 0.02, envMapIntensity: 0.4
  });
  const white = new THREE.MeshStandardMaterial({ color: 0xf1ede3, roughness: 0.6, envMapIntensity: 0.35 });
  const steel = S['metal-bright'];
  return { floor, wall, ceiling, dark, accent, oak, white, steel, glass: S.glass, S };
}

function flat(colour) {
  return new THREE.MeshStandardMaterial({ color: colour, roughness: 0.78, metalness: 0.02, envMapIntensity: 0.35 });
}

function shell(batch, spec, mats, openingHalf, glazed = true) {
  const { width: w, depth: d, height: h } = spec;
  batch.box(mats.floor, 0, -0.05, d / 2, w, 0.1, d);
  batch.box(mats.ceiling, 0, h + 0.05, d / 2, w, 0.1, d);
  batch.box(mats.wall, -(w / 2 + 0.1), h / 2, d / 2, 0.2, h, d);
  batch.box(mats.wall, w / 2 + 0.1, h / 2, d / 2, 0.2, h, d);
  batch.box(mats.wall, 0, h / 2, d + 0.1, w + 0.4, h, 0.2);
  for (const side of [-1, 1]) {
    const segW = w / 2 - openingHalf;
    const cx = side * (openingHalf + segW / 2);
    if (glazed) {
      batch.box(mats.wall, cx, 0.45, 0.1, segW, 0.9, 0.2);
      batch.box(mats.glass, cx, 1.8, 0.1, segW, 1.8, 0.08);
      batch.box(mats.wall, cx, (2.7 + h) / 2, 0.1, segW, h - 2.7, 0.2);
      batch.box(mats.dark, side * (w / 2 - 0.12), 1.8, 0.1, 0.1, 1.8, 0.14);
      const n = Math.max(1, Math.round(segW / 2.4));
      for (let i = 1; i < n; i++) {
        batch.box(mats.dark, side * (openingHalf + (segW * i) / n), 1.8, 0.12, 0.09, 1.8, 0.12);
      }
    } else {
      batch.box(mats.wall, cx, h / 2, 0.1, segW, h, 0.2);
      batch.box(mats.glass, cx, h - 2.3, 0.16, Math.max(0.6, segW - 1.6), 1.5, 0.06);
    }
  }
  batch.box(mats.wall, 0, (2.7 + h) / 2, 0.1, openingHalf * 2, h - 2.7, 0.2);
  batch.box(mats.dark, 0, 2.74, 0.1, openingHalf * 2, 0.09, 0.22);
}

function lamp(group, x, y, s, intensity, distance) {
  const light = new THREE.PointLight(0xffe6c4, intensity, distance, 2);
  light.position.set(x, y, -s);
  group.add(light);
  return light;
}

function makeBase(id, surfaces) {
  const spec = MARKET_SPECS[id];
  const mats = makeMaterials(spec, surfaces.materials);
  const group = new THREE.Group();
  group.position.set(spec.origin[0], 0, spec.origin[1]);
  group.rotation.y = spec.rot;
  const batch = batcher();
  const obstacles = [];
  function solid(x, s, halfX, halfS) {
    obstacles.push([x - halfX, x + halfX, s - halfS, s + halfS]);
  }
  return { spec, mats, group, batch, obstacles, solid };
}

// ---------------------------------------------------------------- BOXPARK

const BOXPARK_TRADERS = [
  'Longboys', 'Udderlicious', 'Yamagoya', 'Koolcha', 'Drums & Flats', 'Cut + Grind',
  'Nanny Bills', 'Smoky Boys', 'Mitsuryu', 'Boki', 'TapaVino', 'WOLF', 'Gabagools',
  'Oatopia', 'Bombay Burrito', 'Hola Guacamole', 'Zucla', "Mama Jacq's", 'Zia Lucia',
  'The Athenian'
];
const BOXPARK_MORE = ['Ugly Dumpling', 'Thai Express', 'Spice Shack', 'Kabab'];

function boxparkTraderSign(name, index) {
  const backgrounds = ['#1b1f23', '#22302c', '#2f231c', '#1f2a35'];
  return canvasTexture(512, 96, (g, w, h) => {
    g.fillStyle = backgrounds[index % backgrounds.length];
    g.fillRect(0, 0, w, h);
    g.strokeStyle = '#d7d2c6';
    g.lineWidth = 3;
    g.strokeRect(4, 4, w - 8, h - 8);
    fitText(g, name, w / 2 - 22, h / 2 + 2, w - 124, 40, '#f5f0e3', 800);
    g.fillStyle = '#f0a63c';
    g.beginPath();
    g.arc(w - 42, h / 2, 25, 0, Math.PI * 2);
    g.fill();
    fitText(g, '?', w - 42, h / 2 + 2, 34, 36, '#22180a', 900);
  });
}

function buildBoxpark(id, surfaces) {
  const base = makeBase(id, surfaces);
  const { spec, mats, group, batch, solid } = base;
  const w = spec.width, d = spec.depth, h = spec.height;
  shell(batch, spec, mats, 2.8, false);
  const containerColors = [0x3f5a4a, 0x2f4a63, 0xb15a2a, 0x8d7a2f, 0x7a3038, 0x305d5a, 0x4a4f55, 0x6a4a2f];
  const containers = containerColors.map(c => new THREE.MeshStandardMaterial({
    color: c, roughness: 0.62, metalness: 0.22, envMapIntensity: 0.55
  }));
  const glow = flat(0xf0c68a);

  // Portal-frame trusses under the shed roof.
  for (let s = 4.6; s < d - 2; s += 5.6) {
    batch.box(mats.dark, 0, h - 0.55, s, w - 1.2, 0.22, 0.26);
    batch.box(mats.dark, 0, h - 0.18, s, 0.26, 0.7, 0.26);
    for (const x of [-w / 2 + 0.8, -w / 4, 0, w / 4, w / 2 - 0.8]) {
      batch.box(mats.dark, x, h - 0.95, s, 0.16, 0.5, 0.16);
    }
  }
  for (const x of [-w / 2 + 0.9, w / 2 - 0.9]) {
    batch.box(mats.dark, x, h - 0.65, d / 2, 0.26, 0.32, d - 2);
  }

  let unitIndex = 0;
  function unit(axis, cx, cs, width, dir) {
    const name = BOXPARK_TRADERS[unitIndex % BOXPARK_TRADERS.length];
    const mat = containers[unitIndex % containers.length];
    const index = unitIndex;
    unitIndex++;
    if (axis === 's') {
      const sign = Math.sign(cx);
      const fx = cx - sign * 1.31;
      batch.box(mat, cx, 1.5, cs, 2.6, 3.0, width);
      batch.box(mats.dark, cx - sign * 1.28, 0.08, cs, 2.8, 0.16, width + 0.1);
      batch.box(mats.dark, cx - sign * 1.28, 2.94, cs, 2.8, 0.12, width + 0.1);
      for (let k = -width / 2 + 0.5; k < width / 2; k += 0.9) {
        batch.box(mats.dark, fx, 1.5, cs + k, 0.07, 2.7, 0.08);
      }
      batch.box(mats.dark, fx, 1.66, cs, 0.12, 1.4, width * 0.56);
      batch.box(glow, fx - sign * 0.05, 1.5, cs, 0.04, 0.9, width * 0.4);
      batch.box(mats.steel, cx - sign * 1.62, 1.0, cs, 0.55, 0.07, width * 0.62);
      batch.box(mats.oak, cx - sign * 1.62, 0.53, cs, 0.2, 0.86, width * 0.62);
      batch.box(mats.dark, fx - sign * 0.5, 3.44, cs, 0.1, 0.72, width * 0.9);
      signFace(group, boxparkTraderSign(name, index), fx - sign * 0.57, 3.44, cs, width * 0.84, 0.62,
        sign > 0 ? -Math.PI / 2 : Math.PI / 2);
      solid(cx, cs, 1.34, width / 2 + 0.02);
    } else {
      batch.box(mat, cx, 1.5, cs, width, 3.0, 2.6);
      batch.box(mats.dark, cx, 0.08, cs + dir * 1.28, width + 0.1, 0.16, 2.8);
      batch.box(mats.dark, cx, 2.94, cs + dir * 1.28, width + 0.1, 0.12, 2.8);
      const fs = cs + dir * 1.31;
      for (let k = -width / 2 + 0.5; k < width / 2; k += 0.9) {
        batch.box(mats.dark, cx + k, 1.5, fs, 0.08, 2.7, 0.07);
      }
      batch.box(mats.dark, cx, 1.66, fs, width * 0.56, 1.4, 0.12);
      batch.box(glow, cx, 1.5, fs + dir * 0.05, width * 0.4, 0.9, 0.04);
      batch.box(mats.steel, cx, 1.0, cs + dir * 1.62, width * 0.62, 0.07, 0.55);
      batch.box(mats.oak, cx, 0.53, cs + dir * 1.62, width * 0.62, 0.86, 0.2);
      batch.box(mats.dark, cx, 3.44, fs + dir * 0.5, width * 0.9, 0.72, 0.1);
      signFace(group, boxparkTraderSign(name, index), cx, 3.44, fs + dir * 0.57, width * 0.84, 0.62,
        dir > 0 ? Math.PI : 0);
      solid(cx, cs, width / 2 + 0.02, 1.34);
    }
  }

  // 20 inward-facing containers: 6 per long side, 4 on the rear wall, 4
  // flanking the entrance. Positions are estimates (flagged on every sign).
  for (const side of [-1, 1]) {
    for (let i = 0; i < 6; i++) unit('s', side * (w / 2 - 1.4), 10.2 + i * 7.4, 6.9);
  }
  for (const x of [-16.0, -7.9, 7.9, 16.0]) unit('x', x, d - 1.5, 7.2, -1);
  for (const x of [-13.65, -6.55, 6.55, 13.65]) unit('x', x, 1.55, 6.5, 1);

  // Interior brand wordmark over the entrance, and the verified trader
  // directory board with the unverified-unit key.
  signFace(group, canvasTexture(768, 192, (g, cw, ch) => {
    g.fillStyle = '#0c0e10';
    g.fillRect(0, 0, cw, ch);
    fitText(g, 'BOXPARK', cw / 2, ch * 0.42, cw - 70, 128, '#ffffff', 900);
    fitText(g, 'WEMBLEY', cw / 2, ch * 0.82, cw - 280, 40, '#c9cbcd', 700);
  }), 0, 5.35, 0.24, 7.2, 1.85, Math.PI);
  signFace(group, canvasTexture(1024, 512, (g, cw, ch) => {
    g.fillStyle = '#15181b';
    g.fillRect(0, 0, cw, ch);
    g.strokeStyle = '#6d757b';
    g.lineWidth = 5;
    g.strokeRect(6, 6, cw - 12, ch - 12);
    fitText(g, 'TRADERS OPEN BY MARCH 2019', cw / 2, 42, cw - 90, 38, '#f1a53c', 800);
    fitText(g, 'Container unit positions are estimated (?) · PLAYBOX games bar opened March 2019',
      cw / 2, 80, cw - 70, 19, '#c9c5ba', 600);
    const all = [...BOXPARK_TRADERS, ...BOXPARK_MORE];
    all.forEach((name, i) => {
      const col = Math.floor(i / 8), row = i % 8;
      fitText(g, name, 172 + col * 340, 132 + row * 41, 300, 25, '#ebe5d6', 700);
    });
    g.fillStyle = '#f1a53c';
    g.beginPath();
    g.arc(64, 472, 20, 0, Math.PI * 2);
    g.fill();
    fitText(g, '?', 64, 474, 28, 30, '#22180a', 900);
    fitText(g, 'unit position estimated · names from the 25 Mar 2019 opener list',
      cw / 2 + 26, 474, cw - 180, 21, '#c9c5ba', 600);
  }), 9.6, 5.25, 0.24, 9.4, 2.7, Math.PI);

  // Central island bar and long communal tables with a clear cross aisle.
  batch.box(mats.oak, 0, 0.55, 25, 8.2, 1.1, 3.0);
  batch.box(mats.steel, 0, 1.15, 25, 8.6, 0.08, 3.3);
  batch.box(mats.dark, 0, 0.28, 25, 8.4, 0.56, 3.2);
  batch.box(mats.dark, 0, 1.85, 25.9, 7.4, 0.1, 0.3);
  for (let i = -3; i <= 3; i++) batch.box(mats.accent, i * 1.05, 1.5, 25.55, 0.34, 0.55, 0.22);
  solid(0, 25, 4.5, 1.9);
  const rowS = [12.6, 18.4, 31.4, 37.2, 43.0];
  for (const row of rowS) {
    for (const side of [-1, 1]) {
      const cx = side * 6.9;
      batch.box(mats.oak, cx, 0.76, row, 10.4, 0.08, 1.1);
      for (const ds of [-0.85, 0.85]) batch.box(mats.oak, cx, 0.45, row + ds, 10.4, 0.06, 0.34);
      for (const dxx of [-4.9, 0, 4.9]) for (const ds of [-0.42, 0.42]) {
        batch.box(mats.dark, cx + dxx, 0.38, row + ds, 0.08, 0.76, 0.08);
      }
      solid(cx, row, 5.35, 1.3);
    }
  }

  // Main stage and event screen at the rear.
  batch.box(mats.dark, 0, 0.4, 53.7, 8.0, 0.8, 3.4);
  batch.box(mats.oak, 0, 0.82, 53.7, 8.2, 0.08, 3.6);
  solid(0, 53.7, 4.15, 1.85);
  signFace(group, canvasTexture(1024, 448, (g, cw, ch) => {
    g.fillStyle = '#0a0d10';
    g.fillRect(0, 0, cw, ch);
    const palette = ['#2d6f8e', '#c4542f', '#d9a13b', '#3f7a5c', '#8a3d5a'];
    for (let i = 0; i < 20; i++) {
      g.fillStyle = palette[i % palette.length];
      g.globalAlpha = 0.28 + ((i * 7) % 4) * 0.08;
      g.fillRect(i * (cw / 20) + 6, 20 + ((i * 53) % 90), cw / 20 - 12, ch - 40 - ((i * 53) % 90));
    }
    g.globalAlpha = 1;
    g.fillStyle = 'rgba(7,9,11,.72)';
    g.fillRect(cw * 0.12, ch * 0.24, cw * 0.76, ch * 0.52);
    fitText(g, 'BOXPARK WEMBLEY', cw / 2, ch * 0.42, cw * 0.68, 84, '#ffffff', 900);
    fitText(g, 'LIVE EVENTS  ·  FAN ZONE', cw / 2, ch * 0.62, cw * 0.6, 38, '#efb14a', 700);
  }), 0, 6.15, d - 0.08, 9.2, 4.0, 0);

  // Playbox games bar zone (opened March 2019): pool, shuffleboard, table football.
  batch.box(mats.dark, -11.6, 0.42, 6.0, 2.4, 0.85, 1.3);
  batch.box(mats.accent, -11.6, 0.86, 6.0, 2.3, 0.07, 1.2);
  solid(-11.6, 6.0, 1.3, 0.78);
  batch.box(mats.oak, -13.6, 0.4, 9.4, 3.0, 0.78, 0.85);
  solid(-13.6, 9.4, 1.65, 0.58);
  batch.box(mats.dark, -8.6, 0.4, 9.4, 1.5, 0.82, 0.9);
  solid(-8.6, 9.4, 0.9, 0.58);
  signFace(group, canvasTexture(768, 128, (g, cw, ch) => {
    g.fillStyle = '#16191c';
    g.fillRect(0, 0, cw, ch);
    g.strokeStyle = '#f0a63c';
    g.lineWidth = 6;
    g.strokeRect(5, 5, cw - 10, ch - 10);
    fitText(g, 'PLAYBOX', cw * 0.34, ch * 0.5, cw * 0.46, 64, '#f0a63c', 900);
    fitText(g, 'GAMES BAR', cw * 0.76, ch * 0.52, cw * 0.34, 36, '#e9e4d7', 700);
  }), -11.4, 4.5, 7.4, 4.4, 0.72, 0);
  for (const x of [-13.0, -9.8]) batch.box(mats.dark, x, 6.55, 7.4, 0.06, 4.0, 0.06);

  lamp(group, -11, 7.2, 17, 70, 30);
  lamp(group, 11, 7.2, 17, 70, 30);
  lamp(group, -11, 7.2, 43, 70, 30);
  lamp(group, 11, 7.2, 43, 70, 30);
  batch.flush(group);
  return base;
}

// -------------------------------------------------- Wembley Park Market

function buildMarket(id, surfaces) {
  const base = makeBase(id, surfaces);
  const { spec, mats, group, batch, solid } = base;
  const w = spec.width, d = spec.depth;
  shell(batch, spec, mats, 1.4, true);
  const goods = [flat(0xb7542f), flat(0x4f7da5), flat(0x6e9b5a), flat(0xd9a441), flat(0xd8c3a0), flat(0x7a4a34), flat(0xd46a86)];
  const amber = flat(0xf0a63c);
  function badge(name, sure) {
    return canvasTexture(768, 104, (g, cw, ch) => {
      g.fillStyle = '#222623';
      g.fillRect(0, 0, cw, ch);
      g.strokeStyle = '#e8e1d1';
      g.lineWidth = 3;
      g.strokeRect(4, 4, cw - 8, ch - 8);
      fitText(g, name, cw / 2 - (sure ? 0 : 30), ch / 2 + 2, cw - (sure ? 90 : 190), 44, '#f3ecdc', 800);
      if (!sure) {
        g.fillStyle = '#f0a63c';
        g.beginPath();
        g.arc(cw - 46, ch / 2, 27, 0, Math.PI * 2);
        g.fill();
        fitText(g, '?', cw - 46, ch / 2 + 2, 36, 38, '#22180a', 900);
      }
    });
  }
  function bay(side, sC, width, trader, kind, sure = true) {
    const xBack = side * (w / 2 - 0.06);
    const xFront = side * (w / 2 - 2.42);
    const xCounter = side * (w / 2 - 2.0);
    batch.box(mats.white, xBack - side * 0.75, 1.35, sC, 1.5, 2.7, Math.max(0.2, width - 0.2));
    batch.box(mats.oak, xCounter, 0.48, sC, 0.62, 0.96, width - 0.14);
    batch.box(mats.steel, xCounter, 0.98, sC, 0.72, 0.05, width - 0.06);
    for (const h of [1.35, 1.9, 2.35]) {
      batch.box(mats.oak, side * (w / 2 - 0.32), h, sC, 0.36, 0.06, width - 0.3);
    }
    for (const end of [-1, 1]) {
      batch.box(mats.dark, side * (w / 2 - 1.24), 1.35, sC + end * (width / 2 - 0.04), 2.4, 2.7, 0.07);
    }
    for (const end of [-1, 1]) {
      batch.box(mats.dark, xFront - side * 0.05, 2.55, sC + end * (width / 2 - 0.35), 0.1, 0.56, 0.08);
    }
    batch.box(mats.dark, xFront - side * 0.05, 2.9, sC, 0.1, 0.1, width);
    signFace(group, badge(trader, sure), xFront - side * 0.12, 2.55, sC, width - 0.5, 0.62,
      side < 0 ? Math.PI / 2 : -Math.PI / 2);
    // Painted goods on the back shelves and counter, one arrangement per trader.
    const shelfX = side * (w / 2 - 0.32);
    for (let i = 0; i < 7; i++) {
      const s = sC - (width - 1.2) / 2 + i * ((width - 1.2) / 6);
      const colour = goods[(i + (kind || 0)) % goods.length];
      if (kind === 1) {
        batch.box(amber, xCounter, 1.09, s, 0.14, 0.16, 0.16); // candle jar
      } else {
        batch.box(colour, shelfX, 1.45, s, 0.26, 0.2, 0.34);
        batch.box(colour, shelfX, 2.0, s, 0.26, 0.18, 0.3);
        batch.box(goods[(i + 2) % goods.length], xCounter, 1.08, s, 0.3, 0.16, 0.32);
      }
    }
    solid(side * (w / 2 - 1.24), sC, 1.26, width / 2 + 0.01);
  }

  // Left wall: five verified July 2019 launch traders.
  const leftTraders = ['PATOKA', 'LAGOM', 'DUCK POND MARKET', 'MOKAYA', 'CHERRY D CAKES'];
  leftTraders.forEach((name, i) => bay(-1, 4.4 + i * 4.6, 4.32, name, i));
  // Right wall: Makers Gallery & Workshop double bay, barber, two flexible
  // units whose late-2019 occupiers are unconfirmed and carry an amber '?'.
  const xR = w / 2 - 1.24;
  const xFr = w / 2 - 2.3;
  batch.box(mats.white, xR + 0.75, 1.35, 6.7, 1.5, 2.7, 8.5);
  batch.box(mats.oak, xFr, 0.48, 8.9, 0.62, 0.96, 3.6);
  batch.box(mats.steel, xFr, 0.98, 8.9, 0.72, 0.05, 3.7);
  for (const h of [1.35, 1.9, 2.35]) batch.box(mats.oak, xR + 0.32, h, 6.7, 0.36, 0.06, 8.0);
  for (const end of [-1, 1]) batch.box(mats.dark, xR, 1.35, 6.7 + end * 4.28, 2.4, 2.7, 0.07);
  batch.box(mats.dark, xFr - 0.05, 2.9, 6.7, 0.1, 0.1, 8.7);
  signFace(group, badge('WEMBLEY PARK MAKERS GALLERY & WORKSHOP', true), xFr - 0.12, 2.55, 6.7, 8.0, 0.62, -Math.PI / 2);
  // Craft displays and a workshop bench with stools.
  for (let i = 0; i < 10; i++) {
    const s = 2.85 + i * 0.82;
    batch.box(goods[i % goods.length], xFr, 1.09, s, 0.3, 0.18 + (i % 3) * 0.06, 0.3);
    batch.box(goods[(i + 3) % goods.length], xR + 0.32, 1.45 + (i % 2) * 0.55, s, 0.26, 0.2, 0.3);
  }
  batch.box(mats.oak, xFr - 0.55, 0.76, 5.2, 1.3, 0.07, 2.4);
  for (const ds of [-0.8, 0.8]) batch.box(mats.dark, xFr - 0.55, 0.38, 5.2 + ds, 0.1, 0.76, 0.1);
  for (const s of [4.3, 6.1]) {
    batch.box(mats.dark, xFr - 0.55, 0.42, s, 0.4, 0.1, 0.4);
  }
  solid(xR, 6.7, 1.26, 4.3);
  bay(1, 13.5, 4.32, 'LONDON BEARD COMPANY', 5);
  bay(1, 18.1, 4.32, 'FLEXIBLE UNIT · UNCONFIRMED', 1, false);
  bay(1, 22.7, 4.32, 'FLEXIBLE UNIT · UNCONFIRMED', 1, false);

  // Interior naming, verified opening hours and the unconfirmed-unit key.
  signFace(group, canvasTexture(1024, 128, (g, cw, ch) => {
    g.fillStyle = '#f1ead9';
    g.fillRect(0, 0, cw, ch);
    g.strokeStyle = '#232826';
    g.lineWidth = 8;
    g.strokeRect(4, 4, cw - 8, ch - 8);
    fitText(g, 'WEMBLEY PARK MARKET', cw / 2, ch * 0.42, cw - 80, 64, '#1e2321', 800);
    fitText(g, '27–29 OLYMPIC WAY · ESTIMATED MODULAR LAYOUT', cw / 2, ch * 0.8, cw - 230, 22, '#5a5f58', 700);
  }), 0, 3.05, 0.24, 6.6, 0.82, Math.PI);
  signFace(group, canvasTexture(512, 128, (g, cw, ch) => {
    g.fillStyle = '#222623';
    g.fillRect(0, 0, cw, ch);
    fitText(g, 'OPEN TUE–SAT 10–7', cw / 2, 38, cw - 50, 34, '#f3ecdc', 800);
    fitText(g, 'SUNDAY 11–5', cw / 2, 88, cw - 50, 30, '#e0a13c', 700);
  }), 2.85, 1.95, 0.24, 2.3, 0.58, Math.PI);

  lamp(group, 0, 3.15, 5, 16, 12);
  lamp(group, 0, 3.15, 13, 16, 12);
  lamp(group, 0, 3.15, 21, 16, 12);
  batch.flush(group);
  return base;
}

// ---------------------------------------------------------------- Novotel

function buildNovotel(id, surfaces) {
  const base = makeBase(id, surfaces);
  const { spec, mats, group, batch, solid } = base;
  const w = spec.width, d = spec.depth;
  shell(batch, spec, mats, 1.6, true);
  signFace(group, canvasTexture(768, 160, (g, cw, ch) => {
    g.fillStyle = '#14294a';
    g.fillRect(0, 0, cw, ch);
    fitText(g, 'NOVOTEL', cw / 2, ch * 0.44, cw - 130, 96, '#ffffff', 800);
    fitText(g, 'LONDON WEMBLEY', cw / 2, ch * 0.82, cw - 280, 28, '#c9d3e2', 600);
  }), 0, 3.4, d - 0.14, 6.2, 1.3, 0);
  // Reception desk, back panel and screen.
  batch.box(mats.oak, -4.6, 0.47, 6.9, 4.4, 0.94, 0.8);
  batch.box(mats.white, -4.6, 0.94, 6.9, 4.56, 0.06, 0.94);
  batch.box(mats.accent, -4.6, 0.48, 6.46, 4.0, 0.55, 0.06);
  batch.box(mats.dark, -3.4, 1.2, 7.0, 0.5, 0.32, 0.1);
  batch.box(mats.accent, -4.6, 1.5, 8.2, 4.6, 2.4, 0.12);
  signFace(group, canvasTexture(512, 96, (g, cw, ch) => {
    g.fillStyle = '#14294a';
    g.fillRect(0, 0, cw, ch);
    fitText(g, 'CHECK-IN  ·  RECEPTION', cw / 2, ch / 2 + 1, cw - 50, 34, '#f1ede2', 700);
  }), -4.6, 2.35, 8.12, 3.4, 0.62, 0);
  solid(-4.6, 6.9, 2.35, 0.56);
  // Two lifts beside the reception.
  for (let i = 0; i < 2; i++) {
    const cx = 4.7 + i * 1.55;
    batch.box(mats.steel, cx, 1.15, 10.2, 1.28, 2.3, 0.12);
    batch.box(mats.dark, cx, 1.15, 10.1, 1.4, 2.42, 0.08);
    batch.box(mats.dark, cx + 0.74, 1.2, 10.02, 0.12, 0.26, 0.06);
  }
  solid(5.45, 10.1, 1.6, 0.3);
  // Waiting area and planter.
  batch.box(mats.accent, -5.0, 0.22, 3.2, 1.9, 0.44, 0.82);
  batch.box(mats.accent, -5.0, 0.62, 3.5, 1.9, 0.5, 0.22);
  for (const side of [-1, 1]) batch.box(mats.accent, -5.0 + side * 0.88, 0.42, 3.2, 0.16, 0.5, 0.82);
  solid(-5.0, 3.3, 1.0, 0.5);
  batch.box(mats.oak, -5.0, 0.38, 4.6, 1.1, 0.06, 0.6);
  for (const dx of [-0.45, 0.45]) for (const ds of [-0.22, 0.22]) batch.box(mats.dark, -5.0 + dx, 0.18, 4.6 + ds, 0.05, 0.36, 0.05);
  solid(-5.0, 4.6, 0.6, 0.35);
  batch.box(mats.dark, 5.6, 0.3, 2.7, 0.62, 0.6, 0.62);
  batch.box(flat(0xa8bb90), 5.6, 0.95, 2.7, 0.78, 1.25, 0.78);
  solid(5.6, 2.7, 0.42, 0.42);
  signFace(group, canvasTexture(512, 96, (g, cw, ch) => {
    g.fillStyle = '#14294a';
    g.fillRect(0, 0, cw, ch);
    fitText(g, 'BAR & RESTAURANT', cw / 2, ch / 2 + 1, cw - 46, 34, '#f1ede2', 700);
  }), w / 2 - 0.16, 2.45, 4.6, 3.0, 0.58, -Math.PI / 2);
  lamp(group, -3.5, 3.6, 6.2, 16, 14);
  lamp(group, 3.5, 3.6, 6.2, 16, 14);
  batch.flush(group);
  return base;
}

// ------------------------------------------------- Butlers Fine Foods

function buildButlers(id, surfaces) {
  const base = makeBase(id, surfaces);
  const { spec, mats, group, batch, solid } = base;
  const w = spec.width, d = spec.depth;
  shell(batch, spec, mats, 1.2, true);
  const goods = [flat(0xd9a441), flat(0xb8493a), flat(0x6e9b5a), flat(0xe4d7b8), flat(0x4f7da5), flat(0x8b5e3c)];
  signFace(group, canvasTexture(1024, 112, (g, cw, ch) => {
    g.fillStyle = '#1d3029';
    g.fillRect(0, 0, cw, ch);
    fitText(g, 'BUTLERS', cw * 0.28, ch * 0.44, cw * 0.4, 56, '#f0e6cf', 800);
    fitText(g, 'FINE FOODS & PROVISIONS', cw * 0.7, ch * 0.46, cw * 0.5, 32, '#d9c9a3', 700);
    fitText(g, '9 OLYMPIC WAY', cw / 2, ch * 0.83, cw * 0.4, 18, '#b7ad93', 600);
  }), 0, 2.86, d - 0.12, 8.2, 0.56, 0);
  // Chilled cabinets along the back wall.
  for (let i = 0; i < 3; i++) {
    const cx = -1.7 + i * 1.7;
    batch.box(mats.dark, cx, 1.02, d - 0.55, 1.56, 2.0, 0.7);
    batch.box(mats.glass, cx, 1.25, d - 0.88, 1.36, 1.4, 0.05);
    batch.box(mats.steel, cx, 0.16, d - 0.86, 1.5, 0.2, 0.08);
    for (let j = 0; j < 5; j++) {
      batch.box(goods[(i + j) % goods.length], cx - 0.48 + j * 0.24, 1.3 + (j % 2) * 0.34, d - 0.91, 0.16, 0.28, 0.1);
    }
  }
  solid(0, d - 0.55, 2.6, 0.52);
  // Two gondola shelves.
  for (const side of [-1, 1]) {
    const cx = side * 2.2;
    batch.box(mats.oak, cx, 0.85, 4.9, 1.0, 1.7, 3.4);
    for (const lvl of [0.55, 1.0, 1.45]) {
      for (const face of [-1, 1]) {
        for (let i = 0; i < 6; i++) {
          batch.box(goods[(i + (face > 0 ? 1 : 0) + Math.abs(side)) % goods.length],
            cx + face * 0.54, lvl, 3.55 + i * 0.54, 0.12, 0.24, 0.34);
        }
      }
    }
    solid(cx, 4.9, 0.62, 1.8);
  }
  // Checkout counter with till screen.
  batch.box(mats.oak, 3.25, 0.48, 2.4, 1.5, 0.96, 1.6);
  batch.box(mats.white, 3.25, 0.97, 2.4, 1.62, 0.05, 1.7);
  batch.box(mats.dark, 3.4, 1.22, 2.2, 0.36, 0.4, 0.08);
  batch.box(mats.accent, 3.25, 0.5, 1.63, 1.2, 0.5, 0.05);
  solid(3.25, 2.4, 0.86, 0.86);
  // ATM on the left wall and a produce crate by the window.
  batch.box(mats.dark, -4.55, 1.45, 2.7, 0.3, 0.7, 0.6);
  signFace(group, canvasTexture(256, 128, (g, cw, ch) => {
    g.fillStyle = '#123c6b';
    g.fillRect(0, 0, cw, ch);
    fitText(g, 'ATM', cw / 2, ch * 0.42, cw - 40, 54, '#ffffff', 800);
    fitText(g, 'CASH', cw / 2, ch * 0.78, cw - 90, 22, '#c9d9ee', 600);
  }), -4.38, 2.0, 2.7, 0.66, 0.4, Math.PI / 2);
  batch.box(mats.oak, -3.35, 0.3, 1.35, 1.0, 0.6, 0.62);
  for (let i = 0; i < 4; i++) batch.box(goods[i % goods.length], -3.66 + i * 0.2, 0.7, 1.35, 0.16, 0.16, 0.5);
  solid(-3.35, 1.35, 0.5, 0.34);
  lamp(group, -2, 2.85, 4.6, 12, 10);
  lamp(group, 2, 2.85, 4.6, 12, 10);
  batch.flush(group);
  return base;
}

// ------------------------------------------------------- Sainsbury's Local

function buildSainsburys(id, surfaces) {
  const base = makeBase(id, surfaces);
  const { spec, mats, group, batch, solid } = base;
  const w = spec.width, d = spec.depth;
  shell(batch, spec, mats, 1.4, true);
  const goods = [flat(0xe07b1f), flat(0x6d9b4b), flat(0xc9432f), flat(0xe8d9b4), flat(0x3f7ea8), flat(0xd9b04a)];
  signFace(group, canvasTexture(1024, 112, (g, cw, ch) => {
    g.fillStyle = '#f4f1e8';
    g.fillRect(0, 0, cw, ch);
    fitText(g, "Sainsbury's", cw * 0.42, ch * 0.52, cw * 0.62, 76, '#f06c00', 800);
    fitText(g, 'Local', cw * 0.83, ch * 0.56, cw * 0.26, 46, '#2b2f33', 700);
  }), 0, 3.02, d - 0.14, 7.4, 0.74, 0);
  // Chilled bank along the back wall.
  for (let i = 0; i < 5; i++) {
    const cx = -6.5 + i * 1.85;
    batch.box(mats.dark, cx, 1.05, d - 0.5, 1.78, 2.1, 0.72);
    batch.box(mats.glass, cx, 1.3, d - 0.84, 1.56, 1.5, 0.05);
    for (let j = 0; j < 6; j++) {
      batch.box(goods[(i + j) % goods.length], cx - 0.62 + j * 0.25, 1.22 + (j % 2) * 0.36, d - 0.88, 0.17, 0.3, 0.1);
    }
  }
  solid(-2.8, d - 0.5, 5.0, 0.54);
  // Four shelf gondolas.
  for (const cx of [-6.4, -3.0, 3.0, 6.4]) {
    batch.box(mats.oak, cx, 0.9, 7.25, 1.0, 1.8, 5.4);
    for (const lvl of [0.55, 1.02, 1.5]) {
      for (const face of [-1, 1]) {
        for (let i = 0; i < 9; i++) {
          const tint = goods[(i + (face > 0 ? 1 : 0) + Math.abs(Math.round(cx))) % goods.length];
          batch.box(tint, cx + face * 0.55, lvl, 4.85 + i * 0.58, 0.12, 0.26, 0.36);
        }
      }
    }
    solid(cx, 7.25, 0.62, 2.76);
  }
  // Produce crates along the left wall.
  for (let i = 0; i < 6; i++) {
    batch.box(mats.oak, -8.0, 0.35, 2.6 + i * 0.95, 1.0, 0.7, 0.86);
    batch.box(goods[i % goods.length], -8.0, 0.76, 2.6 + i * 0.95, 0.88, 0.12, 0.74);
  }
  solid(-8.0, 5.0, 0.56, 2.95);
  // Till bank and self-checkouts on the right.
  batch.box(mats.white, 7.3, 0.5, 2.9, 2.0, 1.0, 3.0);
  batch.box(mats.oak, 7.3, 0.48, 2.9, 2.1, 0.9, 3.1);
  batch.box(mats.white, 7.3, 1.0, 2.9, 2.16, 0.06, 3.16);
  for (const s of [2.0, 3.8]) {
    batch.box(mats.dark, 7.0, 1.24, s, 0.36, 0.42, 0.08);
    batch.box(mats.accent, 7.7, 1.1, s, 0.3, 0.2, 0.4);
  }
  solid(7.3, 2.9, 1.1, 1.56);
  for (const cx of [3.7, 4.9]) {
    batch.box(mats.steel, cx, 0.55, 1.6, 0.8, 0.1, 0.7);
    batch.box(mats.dark, cx, 0.95, 1.38, 0.5, 0.5, 0.08);
    batch.box(mats.dark, cx, 0.3, 1.6, 0.5, 0.6, 0.5);
    solid(cx, 1.6, 0.46, 0.42);
  }
  batch.box(mats.accent, -2.4, 0.3, 1.4, 0.7, 0.55, 0.5);
  solid(-2.4, 1.4, 0.45, 0.36);
  lamp(group, -5, 3.1, 6, 18, 14);
  lamp(group, 5, 3.1, 6, 18, 14);
  lamp(group, 0, 3.1, 9.6, 18, 14);
  batch.flush(group);
  return base;
}

// ------------------------------------------------------------ Tesco Express

function buildTesco(id, surfaces) {
  const base = makeBase(id, surfaces);
  const { spec, mats, group, batch, solid } = base;
  const w = spec.width, d = spec.depth;
  shell(batch, spec, mats, 1.2, true);
  const goods = [flat(0x2a7fc1), flat(0xd33c34), flat(0x5d9d4d), flat(0xe6dcbd), flat(0xe0a13c), flat(0x8b5e3c)];
  signFace(group, canvasTexture(768, 112, (g, cw, ch) => {
    g.fillStyle = '#00539f';
    g.fillRect(0, 0, cw, ch);
    fitText(g, 'Tesco Express', cw / 2, ch * 0.46, cw - 90, 62, '#ffffff', 800);
    g.fillStyle = '#e2231a';
    g.fillRect(cw * 0.3, ch - 16, cw * 0.4, 5);
  }), 0, 2.72, d - 0.14, 5.6, 0.6, 0);
  for (let i = 0; i < 3; i++) {
    const cx = -1.5 + i * 1.5;
    batch.box(mats.dark, cx, 1.02, d - 0.52, 1.42, 2.04, 0.7);
    batch.box(mats.glass, cx, 1.28, d - 0.86, 1.24, 1.42, 0.05);
    for (let j = 0; j < 5; j++) {
      batch.box(goods[(i + j) % goods.length], cx - 0.42 + j * 0.21, 1.24 + (j % 2) * 0.36, d - 0.9, 0.15, 0.28, 0.1);
    }
  }
  solid(0, d - 0.52, 2.5, 0.54);
  for (const side of [-1, 1]) {
    const cx = side * 2.4;
    batch.box(mats.oak, cx, 0.86, 5.0, 0.95, 1.72, 4.0);
    for (const lvl of [0.55, 1.0, 1.45]) {
      for (const face of [-1, 1]) {
        for (let i = 0; i < 7; i++) {
          batch.box(goods[(i + (face > 0 ? 2 : 0) + (side > 0 ? 1 : 0)) % goods.length],
            cx + face * 0.52, lvl, 3.3 + i * 0.55, 0.12, 0.26, 0.34);
        }
      }
    }
    solid(cx, 5.0, 0.58, 2.1);
  }
  batch.box(mats.oak, 4.25, 0.48, 2.6, 1.3, 0.96, 1.8);
  batch.box(mats.white, 4.25, 0.97, 2.6, 1.4, 0.05, 1.9);
  batch.box(mats.dark, 4.1, 1.22, 2.2, 0.34, 0.4, 0.08);
  batch.box(mats.accent, 4.25, 0.5, 1.66, 1.05, 0.5, 0.05);
  solid(4.25, 2.6, 0.76, 1.02);
  batch.box(mats.steel, -4.2, 0.55, 1.8, 0.8, 0.1, 0.7);
  batch.box(mats.dark, -4.2, 0.95, 1.58, 0.5, 0.5, 0.08);
  batch.box(mats.dark, -4.2, 0.3, 1.8, 0.5, 0.6, 0.5);
  solid(-4.2, 1.8, 0.46, 0.44);
  lamp(group, -2, 2.85, 4.5, 12, 10);
  lamp(group, 2, 2.85, 4.5, 12, 10);
  batch.flush(group);
  return base;
}

const BUILDERS = {
  boxpark: buildBoxpark,
  market: buildMarket,
  novotel: buildNovotel,
  butlers: buildButlers,
  sainsburys: buildSainsburys,
  tesco: buildTesco
};

export function buildMarketRoom(id, surfaces) {
  const builder = BUILDERS[id];
  if (!builder) return null;
  const base = builder(id, surfaces);
  return { group: base.group, obstacles: base.obstacles, spec: base.spec };
}
