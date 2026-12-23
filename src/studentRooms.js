import * as THREE from 'three';

// Only room types backed by a full property tour are walkable. Dimensions below
// are fitted to the tour proportions; neither operator publishes a measured plan.
export const ROOM_TOURS = {
  felda: 'felda-bronze-studio',
  scape: 'scape-standard-ensuite'
};

const SPECS = {
  'felda-bronze-studio': {
    name: 'Felda House · Bronze Studio', tag: 'BRONZE STUDIO', note: 'Layout follows the Matterport tour · dimensions estimated',
    width: 5.6, depth: 6.8, height: 2.7, floor: 'carpet', floorTint: 0xc6c4bd,
    wall: 0xf4f2ec, accent: 0x15979a, duvet: 'checked-bedding', bathFloor: 0xd7d4cc
  },
  'scape-standard-ensuite': {
    name: 'Scape Wembley · Standard En-suite', tag: 'STANDARD EN-SUITE', note: 'Layout follows the official floor plan and room tour · dimensions estimated',
    width: 3.7, depth: 6.7, height: 2.7, floor: 'wood-floor', floorTint: 0xcac7bf,
    wall: 0xf1f0ec, accent: 0x245a78, duvet: 'blue-fabric', bathFloor: 0x2e886e
  }
};

const ORIGINS = {
  'felda-bronze-studio': [3400, 0],
  'scape-standard-ensuite': [3600, 0]
};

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

function makeMaterial(surface, color, roughness = 0.78, metalness = 0) {
  return new THREE.MeshStandardMaterial({
    map: surface?.map,
    normalMap: surface?.normalMap,
    roughnessMap: surface?.roughnessMap,
    normalScale: new THREE.Vector2(0.4, 0.4),
    color,
    roughness,
    metalness,
    envMapIntensity: 0.6
  });
}

function addShape(parent, geometry, material, x, y, s, rotation = null) {
  const mesh = new THREE.Mesh(geometry, material);
  mesh.position.set(x, y, -s);
  if (rotation) mesh.rotation.set(rotation.x || 0, rotation.y || 0, rotation.z || 0);
  parent.add(mesh);
  return mesh;
}

export function buildStudentRoom(id, surfaces) {
  const spec = SPECS[id];
  if (!spec) return null;
  const S = surfaces.materials;
  const { width: w, depth: d, height: h } = spec;
  const origin = ORIGINS[id];
  const group = new THREE.Group();
  group.name = id;
  group.position.set(origin[0], 0, origin[1]);
  const batch = batcher();
  const obstacles = [];

  const floor = makeMaterial(S[spec.floor], spec.floorTint, 0.9);
  const wall = new THREE.MeshStandardMaterial({
    map: S.render.map, normalMap: S.render.normalMap,
    normalScale: new THREE.Vector2(0.25, 0.25),
    color: spec.wall, roughness: 0.92, envMapIntensity: 0.35
  });
  const ceiling = new THREE.MeshStandardMaterial({ color: 0xf1f0eb, roughness: 0.96, envMapIntensity: 0.25 });
  const white = new THREE.MeshStandardMaterial({ color: 0xf2f3f1, roughness: 0.55 });
  const laminate = new THREE.MeshStandardMaterial({ color: 0xe9e9e4, roughness: 0.36 });
  const wood = makeMaterial(S['wood-floor'], 0xc8ad88, 0.62);
  const carpet = makeMaterial(S.carpet, 0xb7b5ae, 0.96);
  const duvet = makeMaterial(S[spec.duvet], 0xffffff, 0.96);
  const paleTile = makeMaterial(S['bathroom-tile'], 0xf1f0eb, 0.48);
  const bathFloor = makeMaterial(S['bathroom-tile'], spec.bathFloor, 0.42);
  const teal = new THREE.MeshStandardMaterial({ color: spec.accent, roughness: 0.3, metalness: 0.03 });
  const chrome = new THREE.MeshStandardMaterial({ color: 0xb7c0c4, roughness: 0.24, metalness: 0.82 });
  const dark = new THREE.MeshStandardMaterial({ color: 0x2a3034, roughness: 0.62, metalness: 0.12 });
  const glass = S.glass;

  function box(material, x, y, s, bw, bh, bd, solid = false) {
    batch.box(material, x, y, s, bw, bh, bd);
    if (solid) obstacles.push([x - bw / 2, x + bw / 2, s - bd / 2, s + bd / 2]);
  }

  // Private-room shell. The measured scans inform the arrangement; unprovided
  // dimensions are deliberately treated as scene-scale estimates.
  box(floor, 0, -0.05, d / 2, w, 0.1, d);
  box(ceiling, 0, h + 0.05, d / 2, w, 0.1, d);
  box(wall, -(w / 2 + 0.05), h / 2, d / 2, 0.1, h, d);
  box(wall, w / 2 + 0.05, h / 2, d / 2, 0.1, h, d);

  const doorWidth = 0.92;
  const sideWidth = (w - doorWidth) / 2;
  for (const side of [-1, 1]) {
    box(wall, side * (doorWidth / 2 + sideWidth / 2), h / 2, 0.04, sideWidth, h, 0.12);
  }
  box(wall, 0, h - 0.25, 0.04, doorWidth, 0.5, 0.12);

  const windowWidth = Math.min(2.15, w * 0.62);
  const windowHeight = 1.28;
  const windowY = 1.9;
  const windowBottom = windowY - windowHeight / 2;
  const windowTop = windowY + windowHeight / 2;
  const backSide = (w - windowWidth) / 2;
  for (const side of [-1, 1]) {
    box(wall, side * (windowWidth / 2 + backSide / 2), h / 2, d - 0.04, backSide, h, 0.12);
  }
  box(wall, 0, windowBottom / 2, d - 0.04, windowWidth, windowBottom, 0.12);
  box(wall, 0, (h + windowTop) / 2, d - 0.04, windowWidth, h - windowTop, 0.12);
  box(glass, 0, windowY, d - 0.12, windowWidth - 0.08, windowHeight - 0.08, 0.055);
  box(dark, 0, windowY, d - 0.08, 0.055, windowHeight, 0.08);
  box(dark, 0, windowY, d - 0.08, windowWidth, 0.055, 0.08);
  box(white, 0, windowBottom - 0.06, d - 0.13, windowWidth + 0.12, 0.12, 0.18);

  // En-suite position follows the source plan/tour. Its exact partition and
  // fixture dimensions are model estimates, not a published survey.
  const bathWidth = Math.min(1.42, w * 0.4);
  const bathDepth = 2.3;
  const bathLeft = w / 2 - bathWidth;
  const bathCentre = w / 2 - bathWidth / 2;
  const bathStart = 0.22;
  const bathEnd = bathStart + bathDepth;
  box(bathFloor, bathCentre, 0.018, bathStart + bathDepth / 2, bathWidth, 0.035, bathDepth);
  box(paleTile, bathCentre, 1.32, bathEnd, bathWidth, 2.64, 0.08);
  box(paleTile, w / 2 - 0.07, 1.32, bathStart + bathDepth / 2, 0.08, 2.64, bathDepth);
  const doorGap = 0.72;
  const partSpan = bathDepth - doorGap;
  box(wall, bathLeft, h / 2, bathStart + partSpan / 2, 0.08, h, partSpan);
  box(wall, bathLeft, h / 2, bathEnd - 0.08, 0.08, h, 0.16);
  box(paleTile, bathLeft + 0.05, 1.18, bathStart + bathDepth - 0.38, 0.06, 2.36, 0.66);

  // Walk-in shower, basin, WC and chrome fittings visible in the ensuite tours.
  const showerS = bathEnd - 0.52;
  box(white, bathCentre, 0.065, showerS, bathWidth - 0.1, 0.09, 0.92);
  box(glass, bathLeft + 0.48, 1.02, showerS - 0.02, 0.045, 1.95, 0.98);
  box(chrome, bathLeft + 0.18, 1.28, showerS + 0.29, 0.045, 1.65, 0.045);
  box(chrome, bathLeft + 0.18, 2.08, showerS + 0.29, 0.36, 0.045, 0.045);
  box(chrome, bathLeft + 0.18, 2.13, showerS + 0.29, 0.08, 0.08, 0.08);
  box(white, bathCentre, 0.84, bathStart + 0.43, 0.72, 0.14, 0.42);
  box(white, bathCentre, 1.06, bathStart + 0.43, 0.66, 0.35, 0.32);
  box(chrome, bathCentre, 1.22, bathStart + 0.43, 0.08, 0.23, 0.08);
  box(white, bathLeft + 0.42, 0.38, bathStart + 1.22, 0.48, 0.48, 0.55);
  box(white, bathLeft + 0.42, 0.7, bathStart + 1.22, 0.48, 0.52, 0.18);
  box(chrome, bathLeft + 0.42, 1.45, bathStart + 0.53, 0.72, 0.82, 0.035);
  box(chrome, bathLeft + 0.34, 0.98, bathStart + 0.43, 0.18, 0.06, 0.14);
  box(dark, bathLeft + 0.5, 1.62, bathStart + 0.43, 0.05, 0.05, 0.05);
  for (let i = 0; i < 3; i++) {
    box(chrome, w / 2 - 0.16, 1.45 + i * 0.22, bathStart + 0.48, 0.08, 0.045, 0.58);
  }
  obstacles.push(
    [bathCentre - 0.48, bathCentre + 0.48, showerS - 0.5, showerS + 0.5],
    [bathLeft + 0.06, bathLeft + 0.8, bathStart + 0.28, bathStart + 1.62]
  );

  if (id === 'felda-bronze-studio') {
    // The scan shows white kitchenette cabinetry, a teal splashback, checked
    // bedding, desk space, carpet, timber-look entry flooring and tiled ensuite.
    box(wood, -w / 2 + 0.85, 0.012, 1.06, 1.7, 0.035, 2.05);
    box(white, -w / 2 + 0.42, 0.42, 2.02, 0.72, 0.84, 2.18, true);
    box(laminate, -w / 2 + 0.42, 0.88, 2.02, 0.82, 0.08, 2.25);
    box(teal, -w / 2 + 0.085, 1.28, 2.02, 0.035, 0.66, 2.14);
    box(white, -w / 2 + 0.42, 1.95, 2.02, 0.72, 0.58, 2.05);
    box(chrome, -w / 2 + 0.42, 0.98, 1.5, 0.38, 0.035, 0.34);
    box(dark, -w / 2 + 0.42, 0.99, 2.5, 0.28, 0.025, 0.28);

    // Desk beside the window and a single bed with the checked cover seen in the scan.
    box(laminate, -0.88, 0.76, d - 0.74, 1.85, 0.08, 0.58, true);
    for (const x of [-1.62, -0.14]) box(white, x, 0.38, d - 0.74, 0.06, 0.76, 0.5);
    box(dark, -0.88, 0.47, d - 1.3, 0.48, 0.46, 0.42, true);
    box(white, -0.88, 0.72, d - 1.3, 0.48, 0.08, 0.42);
    box(wood, 1.1, 0.2, 4.45, 1.48, 0.34, 2.18, true);
    box(white, 1.1, 0.42, 4.45, 1.42, 0.14, 2.1);
    box(duvet, 1.1, 0.53, 4.28, 1.34, 0.12, 1.58);
    box(white, 1.1, 0.62, 5.48, 0.94, 0.16, 0.45);
    box(wood, 1.1, 0.95, 5.6, 1.5, 0.98, 0.1);
    box(carpet, 0, 0.006, 4.78, 1.95, 0.012, 0.12);
    obstacles.push([0.28, 1.92, 3.25, 5.62]);

    const lampGeometry = new THREE.SphereGeometry(0.13, 12, 8);
    const lampMaterial = new THREE.MeshBasicMaterial({ color: 0xffedcf, toneMapped: false });
    addShape(group, lampGeometry, lampMaterial, 0, h - 0.36, 3.45);
  } else {
    // Scape's official plan places the entrance at the near-left, ensuite near-right,
    // desk on the right wall and bed at the far window wall.
    box(floor, -w / 2 + 0.48, 0.012, 1.0, 0.96, 0.035, 1.75);
    box(white, -w / 2 + 0.48, 0.99, 1.02, 0.88, 1.98, 0.56, true);
    box(laminate, 0.92, 0.76, 4.68, 1.42, 0.08, 0.58, true);
    for (const x of [0.36, 1.48]) box(white, x, 0.38, 4.68, 0.055, 0.76, 0.52);
    box(dark, 0.88, 0.46, 4.14, 0.46, 0.46, 0.42, true);
    box(white, 0.88, 0.72, 4.14, 0.46, 0.08, 0.42);
    box(wood, -0.42, 0.18, 5.32, 1.28, 0.3, 2.08, true);
    box(white, -0.42, 0.4, 5.32, 1.24, 0.14, 2.0);
    box(duvet, -0.42, 0.51, 5.12, 1.18, 0.12, 1.46);
    box(white, -0.42, 0.6, 6.18, 0.88, 0.16, 0.42);
    box(wood, -0.42, 0.92, 6.23, 1.32, 0.96, 0.1);
    obstacles.push([-1.08, 0.24, 4.25, 6.4]);
  }

  const ceilingLamp = new THREE.MeshStandardMaterial({
    color: 0xfff5df, emissive: 0xffebc8, emissiveIntensity: 0.85, roughness: 0.92
  });
  box(ceilingLamp, 0, h - 0.04, d * 0.52, 0.88, 0.06, 0.52);
  const light = new THREE.PointLight(0xffedda, 7.5, Math.max(w, d) * 1.5, 2);
  light.position.set(0, h - 0.55, -d * 0.52);
  group.add(light);

  batch.flush(group);
  return { group, obstacles, spec: { ...spec, id, suite: true, width: w, depth: d } };
}
