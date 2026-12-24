import * as THREE from 'three';

// Street furniture for Olympic Way and the residence frontages.
//
// Everything here is a repeated prop — a lamp column, a bench, a bin, a tree, a
// bollard, a wayfinding totem, a signal head — so each is drawn once as unit
// primitives and instanced, then split into blocks of the promenade. A block
// drops its small parts at middle distance and disappears altogether when it is
// well behind the player, which is what keeps the walk smooth on a phone while
// the near 60 m still reads as a photographed street.

const BOX = new THREE.BoxGeometry(1, 1, 1);
const CYLINDER = new THREE.CylinderGeometry(1, 1, 1, 12);
const TAPER = new THREE.CylinderGeometry(0.72, 1, 1, 12);
const BLOB = new THREE.IcosahedronGeometry(1, 1);
const PLANE = new THREE.PlaneGeometry(1, 1);

const _matrix = new THREE.Matrix4();
const _flat = new THREE.Matrix4().makeRotationX(-Math.PI / 2);

/// Accumulates instances and emits one InstancedMesh per geometry+material.
function batch() {
  const groups = new Map();
  return {
    add(geometry, material, matrix, color) {
      const key = `${geometry.uuid}:${material.uuid}`;
      let group = groups.get(key);
      if (!group) groups.set(key, group = { geometry, material, entries: [] });
      group.entries.push([matrix.clone(), color]);
    },
    flush(parent) {
      for (const { geometry, material, entries } of groups.values()) {
        const mesh = new THREE.InstancedMesh(geometry, material, entries.length);
        entries.forEach(([matrix, color], i) => {
          mesh.setMatrixAt(i, matrix);
          if (color != null) mesh.setColorAt(i, new THREE.Color(color));
        });
        mesh.instanceMatrix.setUsage(THREE.StaticDrawUsage);
        if (mesh.instanceColor) mesh.instanceColor.setUsage(THREE.StaticDrawUsage);
        parent.add(mesh);
      }
      groups.clear();
    }
  };
}

/// Compose a position, a Y rotation and a scale into one reusable matrix.
function trs(x, y, z, sx, sy, sz, ry = 0) {
  const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, ry, 0));
  return _matrix.compose(
    new THREE.Vector3(x, y, z),
    q,
    new THREE.Vector3(sx, sy, sz)
  ).clone();
}

/// A canvas sign face, drawn once and shared by every copy of the prop.
function face(width, height, draw) {
  const element = document.createElement('canvas');
  element.width = width;
  element.height = height;
  draw(element.getContext('2d'), width, height);
  const map = new THREE.CanvasTexture(element);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;
  return map;
}

/// Wembley Park's banner pair: an identity banner in the estate's maroon and a
/// pale wayfinding banner, both hung from the twin arms of a lamp column.
function bannerMaterials() {
  const identity = face(256, 768, (g, w, h) => {
    g.fillStyle = '#6d1128';
    g.fillRect(0, 0, w, h);
    g.fillStyle = '#8e1b34';
    g.fillRect(0, 0, w, 10);
    g.fillStyle = '#ffffff';
    g.font = 'bold 27px Arial';
    g.textAlign = 'center';
    g.fillText('IF YOU', w / 2, 170);
    g.fillText('LIVED HERE.', w / 2, 205);
    g.fillStyle = '#f2c6cf';
    g.font = 'bold 19px Arial';
    g.fillText('WEMBLEY PARK', w / 2, 300);
    g.strokeStyle = '#ffffff55';
    g.lineWidth = 3;
    g.beginPath();
    g.moveTo(28, 340);
    g.lineTo(w - 28, 340);
    g.stroke();
    g.fillStyle = '#ffffff';
    g.font = 'bold 21px Arial';
    g.fillText('LONDON', w / 2, 470);
    g.fillText('HA9', w / 2, 500);
    g.font = '17px Arial';
    g.fillStyle = '#ffffffcc';
    g.fillText('QUINTAIN', w / 2, 700);
  });
  const wayfinding = face(256, 768, (g, w, h) => {
    g.fillStyle = '#d6dde0';
    g.fillRect(0, 0, w, h);
    g.strokeStyle = '#5b7178';
    g.lineWidth = 5;
    g.beginPath();
    g.moveTo(30, 120);
    g.lineTo(w - 30, 120);
    g.stroke();
    g.strokeStyle = '#8fa4aa';
    g.lineWidth = 3;
    for (let i = 0; i < 5; i++) {
      g.beginPath();
      g.moveTo(40, 180 + i * 70);
      g.lineTo(w - 40, 180 + i * 70);
      g.stroke();
    }
    g.fillStyle = '#2b4149';
    g.font = 'bold 22px Arial';
    g.textAlign = 'center';
    g.fillText('WEMBLEY', w / 2, 330);
    g.fillText('PARK', w / 2, 358);
    g.font = 'bold 17px Arial';
    g.fillText('OLYMPIC WAY', w / 2, 430);
    g.fillStyle = '#ffffff';
    g.beginPath();
    g.arc(w / 2, 600, 34, 0, 6.28);
    g.fill();
    g.fillStyle = '#2b4149';
    g.font = 'bold 26px Arial';
    g.fillText('W', w / 2, 610);
  });
  return [
    new THREE.MeshStandardMaterial({ map: identity, roughness: 0.86, metalness: 0.0, side: THREE.DoubleSide }),
    new THREE.MeshStandardMaterial({ map: wayfinding, roughness: 0.82, metalness: 0.0, side: THREE.DoubleSide })
  ];
}

/// The totem at every junction: a graphite pylon with the local map printed on
/// both broad faces, the way TfL and Quintain wayfind the estate.
function totemMaterials() {
  const map = face(384, 1024, (g, w, h) => {
    g.fillStyle = '#20343a';
    g.fillRect(0, 0, w, h);
    g.fillStyle = '#f2f3ee';
    g.fillRect(14, 14, w - 28, h - 28);
    g.fillStyle = '#20343a';
    g.font = 'bold 30px Arial';
    g.fillText('WEMBLEY PARK', 34, 66);
    g.fillStyle = '#5e7379';
    g.font = '18px Arial';
    g.fillText('OLYMPIC WAY · HA9', 34, 96);
    // A plan of the estate between the station and the stadium.
    g.strokeStyle = '#b9c3c4';
    g.lineWidth = 16;
    g.beginPath();
    g.moveTo(w / 2, 130);
    g.lineTo(w / 2, h - 120);
    g.stroke();
    g.strokeStyle = '#ffffff';
    g.lineWidth = 11;
    g.beginPath();
    g.moveTo(w / 2, 130);
    g.lineTo(w / 2, h - 120);
    g.stroke();
    g.strokeStyle = '#d8b34a';
    g.lineWidth = 5;
    g.beginPath();
    g.moveTo(w / 2, 130);
    g.lineTo(w / 2, h - 120);
    g.stroke();
    g.strokeStyle = '#b9c3c4';
    g.lineWidth = 12;
    g.beginPath();
    g.moveTo(40, 300);
    g.lineTo(w - 40, 300);
    g.moveTo(40, 690);
    g.lineTo(w - 40, 690);
    g.stroke();
    g.fillStyle = '#20343a';
    g.beginPath();
    g.arc(w / 2, 140, 12, 0, 6.28);
    g.fill();
    g.fillStyle = '#1f6f3f';
    g.fillRect(w / 2 - 46, h - 172, 92, 40);
    g.fillStyle = '#ffffff';
    g.font = 'bold 20px Arial';
    g.textAlign = 'center';
    g.fillText('STADIUM', w / 2, h - 144);
    g.fillStyle = '#20343a';
    g.textAlign = 'left';
    g.font = 'bold 17px Arial';
    g.fillText('WEMBLEY PARK STATION', 34, h - 84);
    g.fillStyle = '#6d8188';
    g.font = '16px Arial';
    g.fillText('Felda House · Grand Felda House', 34, h - 58);
    g.fillText('Raffles House · Scape Wembley', 34, h - 34);
  });
  return new THREE.MeshStandardMaterial({ map, roughness: 0.55, metalness: 0.2 });
}

export function buildFurniture(scene, surfaces) {
  const S = surfaces.materials;
  const root = new THREE.Group();
  root.name = 'furniture';
  scene.add(root);

  const banners = bannerMaterials();
  const totem = totemMaterials();
  const decals = [];
  const lamps = [];

  // Blocks of the promenade. Each holds its own instanced batches so the whole
  // block can be switched off behind the player or reduced to its main masses.
  const blocks = new Map();
  function block(s) {
    const key = Math.floor(s / 55);
    let entry = blocks.get(key);
    if (!entry) {
      const group = new THREE.Group();
      const detail = new THREE.Group();
      const body = new THREE.Group();
      group.add(body, detail);
      root.add(group);
      entry = { group, body, detail, detailBatch: batch(), bodyBatch: batch(), at: key * 55 + 27.5 };
      blocks.set(key, entry);
    }
    return entry;
  }

  // The sun is fixed, so every cast shadow is baked once as a soft quad lying
  // along the sun's azimuth. It costs no frame time and grounds each prop.
  const sun = surfaces.sunDirection;
  const elevation = Math.asin(sun.y);
  const ground = new THREE.Vector3(-sun.x, 0, -sun.z).normalize();
  const shadowAngle = Math.atan2(ground.x, ground.z);
  function castShadow(s, x, height, width) {
    const length = Math.min(26, height / Math.max(0.35, Math.tan(elevation)));
    const centre = new THREE.Vector3(x, 0.032, -s).addScaledVector(ground, length * 0.42);
    const matrix = new THREE.Matrix4().makeTranslation(centre.x, centre.y, centre.z)
      .multiply(new THREE.Matrix4().makeRotationY(shadowAngle))
      .multiply(_flat)
      .multiply(new THREE.Matrix4().makeScale(width, length, 1));
    decals.push(matrix);
  }

  // ------------------------------------------------------------ lamp column
  // A 9 m tapered column with twin arms carrying the banner pair, as on the
  // promenade in every reference view.
  function lamp(s, x, variant) {
    const b = block(s);
    b.bodyBatch.add(TAPER, S['metal'], trs(x, 4.5, -s, 0.14, 9, 0.14));
    b.bodyBatch.add(CYLINDER, S['metal-dark'], trs(x, 0.16, -s, 0.28, 0.32, 0.28));
    b.bodyBatch.add(BOX, S['metal'], trs(x, 6.35, -s, 2.5, 0.1, 0.12));
    b.bodyBatch.add(BOX, S['metal'], trs(x, 8.9, -s, 0.5, 0.16, 0.28));
    b.detailBatch.add(BOX, S['metal-bright'], trs(x, 8.82, -s, 0.62, 0.1, 0.36));
    // Banners hang in pairs from the cross arm, their broad faces toward the
    // walker, just clear of the promenade.
    const material = banners[variant % banners.length];
    for (const side of [-1, 1]) {
      const bx = x + side * 0.95;
      b.bodyBatch.add(BOX, S['metal'], trs(bx, 5.15, -s, 0.1, 2.5, 0.1));
      b.bodyBatch.add(PLANE, material, trs(bx, 4.62, -s + 0.055, 1.28, 2.3, 1, 0));
      b.bodyBatch.add(PLANE, material, trs(bx, 4.62, -s - 0.055, 1.28, 2.3, 1, Math.PI));
    }
    castShadow(s, x, 9, 0.6);
    lamps.push([x, s]);
    return [x - 0.28, x + 0.28, s - 0.28, s + 0.28];
  }

  // ------------------------------------------------------------ tree planter
  // Raised granite planter, clipped hedge ring and a London plane: three
  // canopy clumps in the mass, one at distance.
  function tree(s, x) {
    const b = block(s);
    b.bodyBatch.add(BOX, S.stone, trs(x, 0.28, -s, 2.6, 0.56, 2.6));
    b.bodyBatch.add(BOX, S.planting, trs(x, 0.56, -s, 2.2, 0.1, 2.2));
    b.bodyBatch.add(CYLINDER, S.timber, trs(x, 3.2, -s, 0.15, 5.4, 0.15), 0x6d6357);
    b.bodyBatch.add(BLOB, S.leaf, trs(x, 7.1, -s, 2.3, 1.9, 2.3));
    b.detailBatch.add(BLOB, S.leaf, trs(x - 0.9, 6.1, -s - 0.5, 1.4, 1.2, 1.4, 0.5), 0x8fa87a);
    b.detailBatch.add(BLOB, S.leaf, trs(x + 0.8, 6.4, -s + 0.6, 1.5, 1.3, 1.5, 1.1), 0x7e9a6c);
    b.detailBatch.add(BLOB, S.leaf, trs(x + 0.1, 8.3, -s, 1.6, 1.4, 1.6, 2.2), 0x9db486);
    castShadow(s, x, 7.6, 4.4);
  }

  // ------------------------------------------------------------ bench
  // Oak slats on cast-iron ends. The seat runs along the promenade and faces
  // across it, so `facing` is the side the backrest sits on.
  function bench(s, x, facing) {
    const b = block(s);
    for (let i = 0; i < 4; i++) {
      b.detailBatch.add(BOX, S.timber, trs(x + (i - 1.5) * 0.16, 0.46, -s, 0.13, 0.055, 1.86));
    }
    for (let i = 0; i < 3; i++) {
      b.detailBatch.add(BOX, S.timber, trs(x + facing * (0.3 + i * 0.035), 0.66 + i * 0.15, -s, 0.05, 0.14, 1.8));
    }
    for (const end of [-0.85, 0.85]) {
      b.bodyBatch.add(BOX, S['metal-dark'], trs(x, 0.22, -s + end, 0.62, 0.13, 0.1));
      b.bodyBatch.add(BOX, S['metal-dark'], trs(x, 0.42, -s + end, 0.52, 0.42, 0.09));
      b.bodyBatch.add(BOX, S['metal-dark'], trs(x + facing * 0.14, 0.6, -s + end, 0.1, 0.56, 0.09));
    }
    castShadow(s, x, 0.95, 2.2);
  }

  // ------------------------------------------------------------ bin
  function bin(s, x) {
    const b = block(s);
    b.bodyBatch.add(CYLINDER, S['metal-dark'], trs(x, 0.55, -s, 0.28, 1.1, 0.28));
    b.bodyBatch.add(CYLINDER, S['metal'], trs(x, 1.13, -s, 0.3, 0.07, 0.3));
    b.detailBatch.add(BOX, S['paint-matte'], trs(x, 0.82, -s + 0.285, 0.3, 0.12, 0.02), 0x2b3138);
    castShadow(s, x, 1.2, 0.7);
  }

  // ------------------------------------------------------------ bollard
  function bollard(s, x) {
    const b = block(s);
    b.bodyBatch.add(CYLINDER, S['metal-dark'], trs(x, 0.5, -s, 0.09, 1.0, 0.09));
    b.bodyBatch.add(CYLINDER, S['metal-bright'], trs(x, 0.86, -s, 0.095, 0.05, 0.095));
    b.bodyBatch.add(CYLINDER, S['metal-dark'], trs(x, 0.08, -s, 0.15, 0.16, 0.15));
    castShadow(s, x, 1.0, 0.5);
    return [x - 0.14, x + 0.14, s - 0.14, s + 0.14];
  }

  // ------------------------------------------------------------ totem
  function wayfinder(s, x) {
    const b = block(s);
    b.bodyBatch.add(BOX, S['metal-dark'], trs(x, 0.05, -s, 1.0, 0.1, 0.24));
    b.bodyBatch.add(BOX, S['metal-dark'], trs(x, 1.2, -s, 0.94, 2.4, 0.2));
    b.detailBatch.add(PLANE, totem, trs(x, 1.28, -s + 0.105, 0.82, 2.1, 1, 0));
    b.detailBatch.add(PLANE, totem, trs(x, 1.28, -s - 0.105, 0.82, 2.1, 1, Math.PI));
    castShadow(s, x, 2.5, 1.4);
  }

  // ------------------------------------------------------------ cycle stand
  // Sheffield stands: two hoops per cluster, as outside every residence.
  function cycles(s, x) {
    const b = block(s);
    for (let i = 0; i < 4; i++) {
      const z = -s + (i - 1.5) * 0.8;
      b.bodyBatch.add(BOX, S['metal-bright'], trs(x, 0.42, z, 0.08, 0.84, 0.08));
      b.bodyBatch.add(BOX, S['metal-bright'], trs(x, 0.42, z + 0.42, 0.08, 0.84, 0.08));
      b.bodyBatch.add(BOX, S['metal-bright'], trs(x, 0.82, z + 0.21, 0.08, 0.08, 0.5));
    }
    castShadow(s, x, 0.9, 3.2);
  }

  // ------------------------------------------------------------ signal head
  // Pedestrian crossing at Fulton Road: a signal pole, a lamp head and the
  // push-button unit on the pavement side.
  function signal(s, x, facing) {
    const b = block(s);
    b.bodyBatch.add(CYLINDER, S['metal-dark'], trs(x, 1.8, -s, 0.075, 3.6, 0.075));
    b.bodyBatch.add(BOX, S['paint-matte'], trs(x, 3.1, -s + facing * 0.12, 0.32, 0.78, 0.18), 0x1b1f24);
    const lights = [[0xd8392b, 0.2], [0xe0a32b, 0], [0x35a55b, -0.2]];
    for (const [color, offset] of lights) {
      b.detailBatch.add(BLOB, S['paint-matte'], trs(x, 3.1 + offset, -s + facing * 0.22, 0.085, 0.085, 0.085), color);
    }
    b.detailBatch.add(BOX, S['paint-matte'], trs(x, 1.15, -s + facing * 0.16, 0.2, 0.28, 0.1), 0x2c333a);
    castShadow(s, x, 3.7, 0.5);
  }

  // ------------------------------------------------------------ placement
  // The promenade: lamps in pairs of pairs, planting behind the rail line,
  // benches and bins where the reference views put them.
  const walls = [];
  for (let s = 24; s <= 456; s += 24) {
    if (Math.abs(s - 230) < 9) continue;
    for (const side of [-1, 1]) {
      const variant = Math.round(s / 24) + (side > 0 ? 1 : 0);
      walls.push(lamp(s, side * 9, variant));
    }
  }
  for (let s = 52; s <= 448; s += 46) {
    for (const side of [-1, 1]) tree(s + (side > 0 ? 9 : 0), side * 13.7);
  }
  for (let s = 74; s <= 430; s += 62) {
    bench(s, 13.2, 1);
    bench(s + 4, -13.2, -1);
    bin(s + 1.4, 12.4);
    bin(s + 5.4, -12.4);
  }
  for (const [s, x] of [[58, 12.6], [196, -12.6], [334, 12.6], [442, -12.6]]) {
    wayfinder(s, x);
  }
  // Bollards guard the station forecourt and both sides of the Fulton Road
  // crossing. They are solid, so they join the collision set.
  for (let x = -8; x <= 8; x += 2.2) {
    if (Math.abs(x) < 1.6) continue;
    walls.push(bollard(9.5, x));
    walls.push(bollard(17, x));
  }
  for (const s of [222, 238]) {
    for (let x = 12.5; x <= 30; x += 2.4) {
      bollard(s, x);
      bollard(s, -x);
    }
  }
  for (const side of [-1, 1]) {
    signal(224.5, side * 11.6, side > 0 ? 1 : -1);
    signal(235.5, side * 11.6, side > 0 ? -1 : 1);
  }
  // The pavement behind the railings, and the Lakeside Way end of the walk.
  cycles(199, -13.6);
  cycles(207, -13.6);
  cycles(462, 14.2);
  cycles(300, 15.2);
  for (const [s, x] of [[188, -12.6], [244, 12.8], [578, 24], [566, 20]]) {
    bench(s, x, x > 0 ? 1 : -1);
    bin(s + 1.2, x + (x > 0 ? -1.1 : 1.1));
  }
  for (const s of [185, 250, 570]) wayfinder(s, s === 250 ? 12.6 : -12.6);
  // Scape's forecourt and the Grand Felda podium get their own planting.
  for (const [s, x] of [[212, -15.4], [262, 12.2], [318, 12.2], [500, 14.5], [520, -14.2]]) {
    tree(s, x);
  }

  for (const entry of blocks.values()) {
    entry.bodyBatch.flush(entry.body);
    entry.detailBatch.flush(entry.detail);
  }

  // One instanced decal mesh for every baked shadow, laid flat just above the
  // paving so it never z-fights with it.
  let shadows = null;
  if (decals.length) {
    shadows = new THREE.InstancedMesh(PLANE, surfaces.contactMaterial, decals.length);
    decals.forEach((matrix, i) => shadows.setMatrixAt(i, matrix));
    shadows.instanceMatrix.setUsage(THREE.StaticDrawUsage);
    shadows.renderOrder = 1;
    root.add(shadows);
  }

  const position = new THREE.Vector3();
  return {
    root,
    walls,
    lamps,
    /// The baked daylight shadows, hidden once the lamps take over.
    shadows,
    /// Called once a frame from the scene's update. The small parts of each
    /// block drop out at middle distance, and a block well out of sight or far
    /// behind the player stops being submitted at all.
    update(camera) {
      position.copy(camera.position);
      const south = -position.z;
      for (const entry of blocks.values()) {
        const away = Math.hypot(position.x, south - entry.at);
        entry.group.visible = away < 620;
        entry.detail.visible = away < 88;
      }
    }
  };
}
