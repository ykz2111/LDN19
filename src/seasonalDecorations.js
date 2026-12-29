import * as THREE from 'three';
import { SEASON_ORDER, resolveSeason } from './seasons.js';
import { terrainY } from './coords.js';

const UP = new THREE.Vector3(0, 1, 0);
const COLORS = {
  pine: 0x1d573c,
  pineLight: 0x2b754b,
  pineDark: 0x123c2c,
  red: 0xb52136,
  gold: 0xe0b85b,
  warm: 0xffe2a0
};

function randomSource(seed) {
  let state = seed >>> 0;
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

function leafGeometry() {
  const shape = new THREE.Shape();
  shape.moveTo(0, -0.5);
  shape.quadraticCurveTo(0.36, -0.12, 0, 0.52);
  shape.quadraticCurveTo(-0.36, -0.12, 0, -0.5);
  return new THREE.ShapeGeometry(shape, 8);
}

function petalGeometry() {
  const shape = new THREE.Shape();
  shape.moveTo(0, -0.45);
  shape.bezierCurveTo(0.23, -0.2, 0.21, 0.2, 0, 0.5);
  shape.bezierCurveTo(-0.21, 0.2, -0.23, -0.2, 0, -0.45);
  return new THREE.ShapeGeometry(shape, 8);
}

function particleField(parent, count, geometry, palette, seed, baseSize, fallRate) {
  const random = randomSource(seed);
  const material = new THREE.MeshBasicMaterial({
    color: 0xffffff,
    side: THREE.DoubleSide,
    transparent: true,
    opacity: 0.9,
    depthWrite: false
  });
  const mesh = new THREE.InstancedMesh(geometry, material, count);
  mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  mesh.frustumCulled = false;
  const items = [];
  const dummy = new THREE.Object3D();
  const tint = new THREE.Color();
  for (let i = 0; i < count; i++) {
    items.push({
      x: (random() - 0.5) * 18,
      z: (random() - 0.5) * 18,
      height: 0.55 + random() * 7.2,
      angle: random() * Math.PI * 2,
      spin: (random() - 0.5) * 2.8,
      size: 0.62 + random() * 0.75,
      fall: fallRate * (0.65 + random() * 0.7),
      drift: (random() - 0.5) * 0.55
    });
    tint.setHex(palette[i % palette.length]);
    mesh.setColorAt(i, tint);
  }
  if (mesh.instanceColor) {
    mesh.instanceColor.setUsage(THREE.StaticDrawUsage);
    mesh.instanceColor.needsUpdate = true;
  }
  mesh.computeBoundingSphere();
  parent.add(mesh);
  return { mesh, items, random, dummy, baseSize };
}

function updateField(field, dt, camera, ground, elapsed, petals = false) {
  const { mesh, items, random, dummy, baseSize } = field;
  const cameraPosition = camera.position;
  for (let i = 0; i < items.length; i++) {
    const item = items[i];
    item.height -= dt * item.fall;
    item.x += dt * (item.drift + Math.sin(elapsed * 0.6 + item.angle) * (petals ? 0.13 : 0.2));
    item.z += dt * Math.cos(elapsed * 0.45 + item.angle) * (petals ? 0.11 : 0.16);
    if (item.height < 0.24 || Math.abs(item.x) > 10 || Math.abs(item.z) > 10) {
      item.x = (random() - 0.5) * 18;
      item.z = (random() - 0.5) * 18;
      item.height = 4.2 + random() * 4.5;
      item.angle = random() * Math.PI * 2;
    }
    dummy.position.set(cameraPosition.x + item.x, ground + item.height, cameraPosition.z + item.z);
    dummy.rotation.set(item.angle + elapsed * 0.15, item.spin + elapsed * 0.12, item.angle + item.spin * elapsed);
    dummy.scale.setScalar(baseSize * item.size);
    dummy.updateMatrix();
    mesh.setMatrixAt(i, dummy.matrix);
  }
  mesh.instanceMatrix.needsUpdate = true;
}

function placeInstance(mesh, index, x, y, z, scaleX = 1, scaleY = scaleX, scaleZ = scaleX, rotationZ = 0) {
  const object = placeInstance.object;
  object.position.set(x, y, z);
  object.rotation.set(0, 0, rotationZ);
  object.scale.set(scaleX, scaleY, scaleZ);
  object.updateMatrix();
  mesh.setMatrixAt(index, object.matrix);
}
placeInstance.object = new THREE.Object3D();

function createChristmasTree(parent, materials) {
  const tree = new THREE.Group();
  tree.name = 'seasonalChristmasTree';
  tree.position.set(23, terrainY(23, 535), -535);
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.24, 0.74, 10), materials.trunk);
  trunk.position.y = 0.37;
  tree.add(trunk);
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.48, 0.54, 0.22, 16), materials.base);
  base.position.y = 0.11;
  tree.add(base);
  const tiers = [
    [1.37, 1.42, 1.72],
    [1.16, 2.12, 1.7],
    [0.94, 2.84, 1.62],
    [0.72, 3.55, 1.5],
    [0.49, 4.19, 1.28]
  ];
  for (const [radius, y, height] of tiers) {
    const branch = new THREE.Mesh(new THREE.ConeGeometry(radius, height, 12, 1), materials.pine);
    branch.position.y = y;
    branch.castShadow = true;
    tree.add(branch);
  }
  const bulbGeometry = new THREE.SphereGeometry(0.058, 8, 6);
  const bulbMaterial = new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false });
  const bulbs = new THREE.InstancedMesh(bulbGeometry, bulbMaterial, 72);
  const ornamentGeometry = new THREE.SphereGeometry(0.095, 10, 8);
  const ornamentMaterial = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.27, metalness: 0.08 });
  const ornaments = new THREE.InstancedMesh(ornamentGeometry, ornamentMaterial, 18);
  const bulbTints = [new THREE.Color(COLORS.warm), new THREE.Color(0xfff5d7), new THREE.Color(0xf6c4a2)];
  for (let i = 0; i < 72; i++) {
    const t = i / 71;
    const y = 0.7 + t * 3.78;
    const radius = 1.25 * Math.pow(1 - t, 0.82) + 0.035;
    const angle = t * Math.PI * 15;
    placeInstance(bulbs, i, Math.cos(angle) * radius, y, Math.sin(angle) * radius, 1);
    bulbs.setColorAt(i, bulbTints[i % bulbTints.length]);
  }
  const ornamentTints = [new THREE.Color(COLORS.red), new THREE.Color(COLORS.gold), new THREE.Color(0x2d744b)];
  for (let i = 0; i < 18; i++) {
    const t = (i + 0.4) / 19;
    const y = 0.92 + t * 3.1;
    const radius = 1.18 * Math.pow(1 - t, 0.82);
    const angle = i * 2.399963 + 0.7;
    placeInstance(ornaments, i, Math.cos(angle) * radius, y, Math.sin(angle) * radius, 1);
    ornaments.setColorAt(i, ornamentTints[i % ornamentTints.length]);
  }
  bulbs.computeBoundingSphere();
  ornaments.computeBoundingSphere();
  tree.add(bulbs, ornaments);

  const star = new THREE.Shape();
  for (let i = 0; i < 10; i++) {
    const angle = -Math.PI / 2 + i * Math.PI / 5;
    const radius = i % 2 === 0 ? 0.31 : 0.14;
    const x = Math.cos(angle) * radius, y = Math.sin(angle) * radius;
    if (i === 0) star.moveTo(x, y);
    else star.lineTo(x, y);
  }
  star.closePath();
  const starMesh = new THREE.Mesh(new THREE.ShapeGeometry(star), materials.star);
  starMesh.position.set(0, 4.91, 0.03);
  tree.add(starMesh);
  parent.add(tree);
}

function createWreaths(parent, materials, geometries) {
  const positions = [
    [-15.8, 56], [15.8, 118], [-15.8, 182], [15.8, 246],
    [-15.8, 306], [15.8, 366], [-15.8, 426], [15.8, 492]
  ];
  const rings = new THREE.InstancedMesh(geometries.wreath, materials.pine, positions.length);
  const needles = new THREE.InstancedMesh(geometries.needle, materials.pineLight, positions.length * 24);
  const berries = new THREE.InstancedMesh(geometries.berry, materials.red, positions.length * 3);
  const bows = new THREE.InstancedMesh(geometries.bow, materials.red, positions.length * 2);
  const knots = new THREE.InstancedMesh(geometries.berry, materials.gold, positions.length);
  const tangent = new THREE.Vector3();
  const position = new THREE.Vector3();
  for (let i = 0; i < positions.length; i++) {
    const [x, s] = positions[i];
    const y = terrainY(x, s) + 6.0;
    placeInstance(rings, i, x, y, -s);
    for (let j = 0; j < 24; j++) {
      const a = j / 24 * Math.PI * 2;
      position.set(x + Math.cos(a) * 0.43, y + Math.sin(a) * 0.43, -s + 0.015);
      tangent.set(-Math.sin(a), Math.cos(a), 0).normalize();
      const object = placeInstance.object;
      object.position.copy(position);
      object.quaternion.setFromUnitVectors(UP, tangent);
      object.scale.set(1, 1, 1);
      object.updateMatrix();
      needles.setMatrixAt(i * 24 + j, object.matrix);
    }
    for (let j = 0; j < 3; j++) {
      const a = 2.0 + j * 0.29;
      placeInstance(berries, i * 3 + j, x + Math.cos(a) * 0.33, y + Math.sin(a) * 0.33, -s + 0.07, 1);
    }
    for (let j = 0; j < 2; j++) {
      const dx = j === 0 ? -0.105 : 0.105;
      placeInstance(bows, i * 2 + j, x + dx, y + 0.36, -s + 0.1, 0.82, 1.25, 0.62, j === 0 ? -0.62 : 0.62);
    }
    placeInstance(knots, i, x, y + 0.36, -s + 0.13, 0.72);
  }
  for (const mesh of [rings, needles, berries, bows, knots]) {
    mesh.computeBoundingSphere();
    parent.add(mesh);
  }
}

function createGarlands(parent, materials, geometries) {
  for (const s of [118, 276, 426]) {
    const points = [];
    for (let i = 0; i <= 8; i++) {
      const t = i / 8;
      const x = -14.1 + t * 28.2;
      const y = 9.6 - Math.sin(t * Math.PI) * 1.1;
      points.push(new THREE.Vector3(x, y, -s));
    }
    const curve = new THREE.CatmullRomCurve3(points);
    const strand = new THREE.Mesh(new THREE.TubeGeometry(curve, 40, 0.09, 6, false), materials.pine);
    strand.castShadow = true;
    parent.add(strand);
    const needles = new THREE.InstancedMesh(geometries.needle, materials.pineLight, 30);
    const bulbs = new THREE.InstancedMesh(geometries.bulb, materials.bulb, 15);
    const tint = new THREE.Color();
    for (let i = 0; i < 30; i++) {
      const t = (i + 0.5) / 30;
      const p = curve.getPointAt(t);
      const direction = curve.getTangentAt(t);
      if (i % 2) direction.negate();
      const object = placeInstance.object;
      object.position.copy(p);
      object.quaternion.setFromUnitVectors(UP, direction);
      object.scale.set(1, 1, 1);
      object.updateMatrix();
      needles.setMatrixAt(i, object.matrix);
    }
    for (let i = 0; i < 15; i++) {
      const t = (i + 0.5) / 15;
      const p = curve.getPointAt(t);
      placeInstance(bulbs, i, p.x, p.y - 0.12, p.z, 0.92);
      tint.setHex(i % 3 === 0 ? COLORS.gold : COLORS.warm);
      bulbs.setColorAt(i, tint);
    }
    needles.computeBoundingSphere();
    bulbs.computeBoundingSphere();
    parent.add(needles, bulbs);
  }
}

export function createSeasonalDecorations(scene) {
  const root = new THREE.Group();
  root.name = 'seasonalDecorations';
  scene.add(root);

  const materials = {
    pine: new THREE.MeshStandardMaterial({ color: COLORS.pine, roughness: 0.84 }),
    pineLight: new THREE.MeshStandardMaterial({ color: COLORS.pineLight, roughness: 0.85 }),
    trunk: new THREE.MeshStandardMaterial({ color: 0x60442d, roughness: 0.95 }),
    base: new THREE.MeshStandardMaterial({ color: 0x253c36, roughness: 0.8 }),
    red: new THREE.MeshStandardMaterial({ color: COLORS.red, roughness: 0.38, metalness: 0.05 }),
    gold: new THREE.MeshStandardMaterial({ color: COLORS.gold, roughness: 0.34, metalness: 0.25 }),
    star: new THREE.MeshBasicMaterial({ color: COLORS.gold, side: THREE.DoubleSide, toneMapped: false }),
    bulb: new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false })
  };
  const geometries = {
    wreath: new THREE.TorusGeometry(0.39, 0.075, 8, 28),
    needle: new THREE.ConeGeometry(0.055, 0.22, 5, 1),
    berry: new THREE.SphereGeometry(0.055, 8, 6),
    bow: new THREE.TorusGeometry(0.11, 0.035, 6, 14),
    bulb: new THREE.SphereGeometry(0.055, 8, 6)
  };
  const christmas = new THREE.Group();
  christmas.name = 'christmasStreetDecor';
  root.add(christmas);
  createChristmasTree(christmas, materials);
  createWreaths(christmas, materials, geometries);
  createGarlands(christmas, materials, geometries);

  const autumn = particleField(root, 74, leafGeometry(), [0xb84b2e, 0xd28a36, 0x9d672c, 0xc7a34c], 419, 0.34, 0.72);
  const spring = particleField(root, 62, petalGeometry(), [0xf3b6ca, 0xffdce5, 0xfff0db, 0xe7a8c1], 814, 0.25, 0.52);
  autumn.mesh.visible = false;
  spring.mesh.visible = false;

  let season = 'autumn';
  let elapsed = 0;
  function setSeason(next) {
    season = resolveSeason(next, SEASON_ORDER);
    christmas.visible = season === 'christmas';
    autumn.mesh.visible = false;
    spring.mesh.visible = false;
    elapsed = 0;
    return season;
  }
  function update(dt, camera, ground, outdoors) {
    elapsed += dt;
    christmas.visible = outdoors && season === 'christmas';
    const showAutumn = outdoors && season === 'autumn';
    const showSpring = outdoors && season === 'spring';
    autumn.mesh.visible = showAutumn;
    spring.mesh.visible = showSpring;
    if (!outdoors || !camera) return;
    if (showAutumn) updateField(autumn, dt, camera, ground, elapsed);
    if (showSpring) updateField(spring, dt, camera, ground, elapsed, true);
  }
  return { available: SEASON_ORDER, setSeason, update };
}
