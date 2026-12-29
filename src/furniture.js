import * as THREE from 'three';
import { terrainY } from './coords.js';
import { revolve, cleanMesh, toGeometry } from './procedural-mesh.js';
import { streetTreePrototypes, createFoliageMaterial, createBarkMaterial } from './vegetation.js';

// Contemporary Olympic Way streetscape:
//  - 48 Avenue of Champions branched temperate trees in flush Silva Cell grilles (no raised stone boxes)
//  - 34 Speirs Major 13.5 m columns with 4.5 m inward outreach arms & RGBW finials
//  - Benches, bins, bollards, wayfinders, Sheffield stands and crossing signals seated on terrainY

const BOX = new THREE.BoxGeometry(1, 1, 1);
const CYLINDER = new THREE.CylinderGeometry(1, 1, 1, 18);
const TAPER = new THREE.CylinderGeometry(0.55, 1, 1, 16);
const PLANE = new THREE.PlaneGeometry(1, 1);

const _matrix = new THREE.Matrix4();
const _flat = new THREE.Matrix4().makeRotationX(-Math.PI / 2);

function batch() {
  const groups = new Map();
  return {
    add(geometry, material, matrix, color) {
      const key = `${geometry.uuid}:${material.uuid}`;
      let group = groups.get(key);
      if (!group) groups.set(key, group = { geometry, material, entries: [] });
      group.entries.push([matrix.clone(), color]);
    },
    flush(parent, castShadow = true) {
      for (const { geometry, material, entries } of groups.values()) {
        const mesh = new THREE.InstancedMesh(geometry, material, entries.length);
        entries.forEach(([matrix, color], i) => {
          mesh.setMatrixAt(i, matrix);
          if (color != null) mesh.setColorAt(i, new THREE.Color(color));
        });
        mesh.instanceMatrix.setUsage(THREE.StaticDrawUsage);
        if (mesh.instanceColor) mesh.instanceColor.setUsage(THREE.StaticDrawUsage);
        mesh.castShadow = castShadow;
        mesh.receiveShadow = true;
        mesh.computeBoundingSphere();
        parent.add(mesh);
      }
      groups.clear();
    }
  };
}

function trs(x, y, z, sx, sy, sz, ry = 0, rz = 0) {
  const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, ry, rz));
  return _matrix.compose(
    new THREE.Vector3(x, y, z),
    q,
    new THREE.Vector3(sx, sy, sz)
  ).clone();
}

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

function bannerMaterials() {
  const identity = face(256, 768, (g, w, h) => {
    g.fillStyle = '#6d1128';
    g.fillRect(0, 0, w, h);
    g.fillStyle = '#8e1b34';
    g.fillRect(0, 0, w, 10);
    g.fillStyle = '#ffffff';
    g.font = 'bold 27px Arial';
    g.textAlign = 'center';
    g.fillText('WEMBLEY', w / 2, 175);
    g.fillText('PARK', w / 2, 212);
    g.fillStyle = '#f2c6cf';
    g.font = 'bold 18px Arial';
    g.fillText('OLYMPIC WAY', w / 2, 305);
    g.fillStyle = '#ffffff';
    g.font = 'bold 21px Arial';
    g.fillText('LONDON HA9', w / 2, 490);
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
    g.fillStyle = '#2b4149';
    g.font = 'bold 22px Arial';
    g.textAlign = 'center';
    g.fillText('AVENUE OF', w / 2, 320);
    g.fillText('CHAMPIONS', w / 2, 355);
    g.font = 'bold 17px Arial';
    g.fillText('STADIUM  ·  ARENA  ·  LDO', w / 2, 440);
  });
  return [
    new THREE.MeshStandardMaterial({ map: identity, roughness: 0.86, metalness: 0.0, side: THREE.DoubleSide }),
    new THREE.MeshStandardMaterial({ map: wayfinding, roughness: 0.82, metalness: 0.0, side: THREE.DoubleSide })
  ];
}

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
    g.strokeStyle = '#d8b34a';
    g.lineWidth = 6;
    g.beginPath();
    g.moveTo(w / 2, 130);
    g.lineTo(w / 2, h - 120);
    g.stroke();
    g.fillStyle = '#1f6f3f';
    g.fillRect(w / 2 - 52, h - 172, 104, 40);
    g.fillStyle = '#ffffff';
    g.font = 'bold 20px Arial';
    g.textAlign = 'center';
    g.fillText('STADIUM', w / 2, h - 144);
    g.fillStyle = '#20343a';
    g.textAlign = 'left';
    g.font = 'bold 17px Arial';
    g.fillText('ARENA SQUARE · LDO · CIVIC', 34, h - 84);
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
  const rgbwFinials = [];

  // Eight grown prototypes so neighbouring avenue trees are not the same clone.
  const barkMat = createBarkMaterial();
  const foliage = {
    palmate: createFoliageMaterial('palmate'),
    ovate: createFoliageMaterial('ovate')
  };
  const treePrototypes = streetTreePrototypes(8);
  const finialMat = new THREE.MeshStandardMaterial({
    color: 0xd0d8e0, emissive: 0x3b82f6, emissiveIntensity: 0.15, roughness: 0.28, metalness: 0.2
  });

  const blocks = new Map();
  function block(s) {
    const key = Math.floor(s / 300);
    let entry = blocks.get(key);
    if (!entry) {
      const group = new THREE.Group();
      const detail = new THREE.Group();
      const body = new THREE.Group();
      group.add(body, detail);
      root.add(group);
      entry = { group, body, detail, detailBatch: batch(), bodyBatch: batch(), at: key * 300 + 150 };
      blocks.set(key, entry);
    }
    return entry;
  }

  const sun = surfaces.sunDirection;
  const elevation = Math.asin(sun.y);
  const ground = new THREE.Vector3(-sun.x, 0, -sun.z).normalize();
  const shadowAngle = Math.atan2(ground.x, ground.z);
  function castShadow(s, x, y0, height, width) {
    const length = Math.min(26, height / Math.max(0.35, Math.tan(elevation)));
    const centre = new THREE.Vector3(x, y0 + 0.032, -s).addScaledVector(ground, length * 0.42);
    const matrix = new THREE.Matrix4().makeTranslation(centre.x, centre.y, centre.z)
      .multiply(new THREE.Matrix4().makeRotationY(shadowAngle))
      .multiply(_flat)
      .multiply(new THREE.Matrix4().makeScale(width, length, 1));
    decals.push(matrix);
  }

  // -------------------------------------- 34 x 13.5 m Speirs Major columns
  // Slim tapered steel masts with 4.5 m inward cantilever arm, luminaire head,
  // and illuminated RGBW top finial cylinder.
  function speirsMajorColumn(s, x, variant) {
    const b = block(s);
    const y0 = terrainY(x, s);
    const dir = x >= 0 ? -1 : 1; // outreach arm sweeps inward toward promenade center
    b.bodyBatch.add(TAPER, S['metal-dark'], trs(x, y0 + 6.75, -s, 0.145, 13.5, 0.145));
    b.bodyBatch.add(CYLINDER, S['metal-dark'], trs(x, y0 + 0.2, -s, 0.25, 0.4, 0.25));
    // 4.5 m canted inward outreach arm near 12.6 m
    const armLen = 4.5;
    const armMidX = x + dir * (armLen * 0.48);
    const armY = y0 + 12.35;
    b.bodyBatch.add(BOX, S['metal'], trs(armMidX, armY, -s, armLen, 0.11, 0.13, 0, dir * -0.14));
    // Dual luminaire optics head at arm tip
    const headX = x + dir * 4.25;
    const headY = y0 + 12.65;
    b.bodyBatch.add(BOX, S['metal-bright'], trs(headX, headY, -s, 0.92, 0.12, 0.28));
    // Top RGBW light-finial cylinder (13.5..14.25 m)
    b.bodyBatch.add(CYLINDER, finialMat, trs(x, y0 + 13.85, -s, 0.12, 0.72, 0.12));
    // Vertical street banner mounted along lower mast (y0 + 5.2..7.5)
    const material = banners[variant % banners.length];
    const bx = x + dir * 0.85;
    b.detailBatch.add(BOX, S['metal-dark'], trs(x + dir * 0.45, y0 + 7.2, -s, 0.95, 0.08, 0.08));
    b.detailBatch.add(PLANE, material, trs(bx, y0 + 5.85, -s + 0.04, 1.05, 2.3, 1, 0));
    b.detailBatch.add(PLANE, material, trs(bx, y0 + 5.85, -s - 0.04, 1.05, 2.3, 1, Math.PI));

    castShadow(s, x, y0, 13.5, 0.65);
    lamps.push([headX, s, y0, headY - 0.08]);
    rgbwFinials.push([x, y0 + 13.85, s]);
    return [x - 0.26, x + 0.26, s - 0.26, s + 0.26];
  }

  // -------------------------------------- Branched tree in flush grille (Zero raised stone boxes!)
  function streetTree(s, x, idx) {
    const b = block(s);
    const y0 = terrainY(x, s);
    // Flush cast-iron perforated Silva Cell grille & soil core opening
    b.bodyBatch.add(BOX, S['metal-dark'], trs(x, y0 + 0.014, -s, 1.9, 0.028, 1.9));
    b.detailBatch.add(BOX, S['paint-matte'], trs(x, y0 + 0.022, -s, 0.85, 0.02, 0.85), 0x3b3328);

    const proto = treePrototypes[(idx * 3) % treePrototypes.length];
    const ry = (idx * 2.39996) % (Math.PI * 2);
    const sc = 0.92 + ((idx * 37) % 10) * 0.022;
    const mtx = trs(x, y0, -s, sc, sc, sc, ry);
    b.bodyBatch.add(proto.woodGeo, barkMat, mtx);
    b.bodyBatch.add(proto.leafGeo, foliage[proto.foliage] || foliage.palmate, mtx);
    castShadow(s, x, y0, 8.2, 4.6);
    return [x - 0.28, x + 0.28, s - 0.28, s + 0.28];
  }

  function bench(s, x, facing) {
    const b = block(s);
    const y0 = terrainY(x, s);
    for (let i = 0; i < 4; i++) {
      b.detailBatch.add(BOX, S.timber, trs(x + (i - 1.5) * 0.16, y0 + 0.46, -s, 0.13, 0.055, 1.86));
    }
    for (let i = 0; i < 3; i++) {
      b.detailBatch.add(BOX, S.timber, trs(x + facing * (0.3 + i * 0.035), y0 + 0.66 + i * 0.15, -s, 0.05, 0.14, 1.8));
    }
    for (const end of [-0.85, 0.85]) {
      b.bodyBatch.add(BOX, S['metal-dark'], trs(x, y0 + 0.22, -s + end, 0.62, 0.13, 0.1));
      b.bodyBatch.add(BOX, S['metal-dark'], trs(x, y0 + 0.42, -s + end, 0.52, 0.42, 0.09));
      b.bodyBatch.add(BOX, S['metal-dark'], trs(x + facing * 0.14, y0 + 0.6, -s + end, 0.1, 0.56, 0.09));
    }
    castShadow(s, x, y0, 0.95, 2.2);
  }

  function bin(s, x) {
    const b = block(s);
    const y0 = terrainY(x, s);
    b.bodyBatch.add(CYLINDER, S['metal-dark'], trs(x, y0 + 0.55, -s, 0.28, 1.1, 0.28));
    b.bodyBatch.add(CYLINDER, S['metal'], trs(x, y0 + 1.13, -s, 0.3, 0.07, 0.3));
    castShadow(s, x, y0, 1.2, 0.7);
  }

  // Two-instance trial of the generated SNOW-01 bollard profile. Retain the
  // existing material, reflective band, one-metre height and collision bounds.
  const trialBollard = toGeometry(cleanMesh(revolve([
    [0, 0], [.15, 0], [.15, .04], [.09, .08], [.09, .92],
    [.095, .96], [.09, 1.0], [0, 1.0]
  ], 24, { smooth: 42 })));

  function bollard(s, x) {
    const b = block(s);
    const y0 = terrainY(x, s);
    const trial = s === 222 && (Math.abs(x - 14.5) < .001 || Math.abs(x - 16.9) < .001);
    if (trial) b.bodyBatch.add(trialBollard, S['metal-dark'], trs(x, y0, -s, 1, 1, 1));
    else b.bodyBatch.add(CYLINDER, S['metal-dark'], trs(x, y0 + 0.5, -s, 0.09, 1.0, 0.09));
    b.bodyBatch.add(CYLINDER, S['metal-bright'], trs(x, y0 + 0.86, -s, 0.095, 0.05, 0.095));
    if (!trial) b.bodyBatch.add(CYLINDER, S['metal-dark'], trs(x, y0 + 0.08, -s, 0.15, 0.16, 0.15));
    castShadow(s, x, y0, 1.0, 0.5);
    return [x - 0.14, x + 0.14, s - 0.14, s + 0.14];
  }

  function wayfinder(s, x) {
    const b = block(s);
    const y0 = terrainY(x, s);
    b.bodyBatch.add(BOX, S['metal-dark'], trs(x, y0 + 0.05, -s, 1.0, 0.1, 0.24));
    b.bodyBatch.add(BOX, S['metal-dark'], trs(x, y0 + 1.2, -s, 0.94, 2.4, 0.2));
    b.detailBatch.add(PLANE, totem, trs(x, y0 + 1.28, -s + 0.105, 0.82, 2.1, 1, 0));
    b.detailBatch.add(PLANE, totem, trs(x, y0 + 1.28, -s - 0.105, 0.82, 2.1, 1, Math.PI));
    castShadow(s, x, y0, 2.5, 1.4);
  }

  function cycles(s, x) {
    const b = block(s);
    const y0 = terrainY(x, s);
    for (let i = 0; i < 4; i++) {
      const z = -s + (i - 1.5) * 0.8;
      b.bodyBatch.add(BOX, S['metal-bright'], trs(x, y0 + 0.42, z, 0.08, 0.84, 0.08));
      b.bodyBatch.add(BOX, S['metal-bright'], trs(x, y0 + 0.42, z + 0.42, 0.08, 0.84, 0.08));
      b.bodyBatch.add(BOX, S['metal-bright'], trs(x, y0 + 0.82, z + 0.21, 0.08, 0.08, 0.5));
    }
    castShadow(s, x, y0, 0.9, 3.2);
  }

  function signal(s, x, facing) {
    const b = block(s);
    const y0 = terrainY(x, s);
    b.bodyBatch.add(CYLINDER, S['metal-dark'], trs(x, y0 + 1.8, -s, 0.075, 3.6, 0.075));
    b.bodyBatch.add(BOX, S['paint-matte'], trs(x, y0 + 3.1, -s + facing * 0.12, 0.32, 0.78, 0.18), 0x1b1f24);
    const lights = [[0xd8392b, 0.2], [0xe0a32b, 0], [0x35a55b, -0.2]];
    for (const [color, offset] of lights) {
      b.detailBatch.add(CYLINDER, S['paint-matte'], trs(x, y0 + 3.1 + offset, -s + facing * 0.22, 0.08, 0.05, 0.08, 0, Math.PI / 2), color);
    }
    b.detailBatch.add(BOX, S['paint-matte'], trs(x, y0 + 1.15, -s + facing * 0.16, 0.2, 0.28, 0.1), 0x2c333a);
    castShadow(s, x, y0, 3.7, 0.5);
  }

  // ------------------------------------------------------------ placement
  const walls = [];

  // 34 Speirs Major 13.5 m columns (17 pairs at x = +-15.8 m along Olympic Way + 2 on Samovar)
  const colPositions = [28, 56, 86, 118, 150, 182, 212, 246, 276, 306, 336, 366, 396, 426, 456, 492, 536];
  colPositions.forEach((s, i) => {
    for (const side of [-1, 1]) {
      walls.push(speirsMajorColumn(s, side * 15.8, i + (side > 0 ? 1 : 0)));
    }
  });

  // 48 Avenue of Champions trees (24 pairs along Olympic Way at x = +-13.8 m in flush grates)
  for (let i = 0; i < 24; i++) {
    const s = 34 + i * 21.8;
    // Leave clear crossing at Fulton Rd (s=224..236) and Engineers Way (s=468..480)
    const treeS = Math.abs(s - 230) < 9 ? 214 : Math.abs(s - 474) < 9 ? 460 : s;
    for (const side of [-1, 1]) {
      walls.push(streetTree(treeS + (side > 0 ? 4 : -4), side * 13.8, i * 2 + (side > 0 ? 1 : 0)));
    }
  }
  // Additional Arena Square / Civic plaza specimen trees
  for (const [sx, sPos] of [[104, 540], [104, 570], [176, 540], [176, 570], [260, 546]]) {
    walls.push(streetTree(sPos, sx, Math.round(sx + sPos)));
  }

  for (let s = 74; s <= 520; s += 62) {
    bench(s, 12.6, 1);
    bench(s + 4, -12.6, -1);
    bin(s + 1.4, 11.8);
    bin(s + 5.4, -11.8);
  }
  for (const [s, x] of [[58, 12.6], [196, -12.6], [334, 12.6], [442, -12.6], [568, 14.5]]) {
    wayfinder(s, x);
  }
  for (let x = -8; x <= 8; x += 2.2) {
    if (Math.abs(x) < 1.6) continue;
    walls.push(bollard(17, x));
  }
  for (const s of [222, 238]) {
    for (let x = 14.5; x <= 32; x += 2.4) {
      bollard(s, x);
      bollard(s, -x);
    }
  }
  for (const side of [-1, 1]) {
    signal(224.5, side * 16.5, side > 0 ? 1 : -1);
    signal(235.5, side * 16.5, side > 0 ? -1 : 1);
  }

  cycles(199, -15.6);
  cycles(207, -15.6);
  cycles(462, 15.6);
  cycles(300, 15.2);

  for (const entry of blocks.values()) {
    entry.bodyBatch.flush(entry.body, true);
    entry.detailBatch.flush(entry.detail, false);
  }

  let shadows = null;
  if (decals.length) {
    shadows = new THREE.InstancedMesh(PLANE, surfaces.contactMaterial, decals.length);
    decals.forEach((matrix, i) => shadows.setMatrixAt(i, matrix));
    shadows.instanceMatrix.setUsage(THREE.StaticDrawUsage);
    shadows.renderOrder = 1;
    root.add(shadows);
  }

  const position = new THREE.Vector3();
  let detailRange = 190, bodyRange = 760;
  return {
    root,
    walls,
    lamps,
    shadows,
    setQuality(q) {
      detailRange = q?.mobile || q?.preference === 'performance' ? 140 : 210;
      bodyRange = q?.mobile ? 560 : 760;
    },
    setNight(on) {
      finialMat.emissiveIntensity = on ? 1.85 : 0.15;
    },
    update(camera) {
      position.copy(camera.position);
      const south = -position.z;
      for (const entry of blocks.values()) {
        const away = Math.abs(south - entry.at);
        entry.group.visible = away < bodyRange;
        entry.detail.visible = away < detailRange;
      }
    }
  };
}
