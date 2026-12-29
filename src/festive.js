import * as THREE from 'three';

function makeStarGeometry(outer = 0.42, inner = 0.19, depth = 0.08) {
  const shape = new THREE.Shape();
  for (let i = 0; i < 10; i++) {
    const radius = i % 2 === 0 ? outer : inner;
    const angle = -Math.PI / 2 + i * Math.PI / 5;
    const x = Math.cos(angle) * radius;
    const y = Math.sin(angle) * radius;
    if (i === 0) shape.moveTo(x, y);
    else shape.lineTo(x, y);
  }
  shape.closePath();
  return new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelSegments: 2,
    bevelSize: 0.025,
    bevelThickness: 0.025,
    curveSegments: 4
  });
}

function tubeGeometry(points, radius, segments = 32, radialSegments = 6) {
  const curve = new THREE.CatmullRomCurve3(points, false, 'centripetal');
  return new THREE.TubeGeometry(curve, segments, radius, radialSegments, false);
}

function mergeTubeGeometries(geometries) {
  const positions = [], normals = [], uvs = [], indices = [];
  for (const geometry of geometries) {
    const offset = positions.length / 3;
    positions.push(...geometry.attributes.position.array);
    normals.push(...geometry.attributes.normal.array);
    uvs.push(...geometry.attributes.uv.array);
    if (geometry.index) {
      for (const index of geometry.index.array) indices.push(index + offset);
    }
    geometry.dispose();
  }
  const merged = new THREE.BufferGeometry();
  merged.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  merged.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  merged.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  merged.setIndex(indices);
  return merged;
}

function pointsOnCurve(curve, count, zOffset = 0) {
  const points = [];
  for (let i = 0; i < count; i++) {
    const point = curve.getPoint(i / Math.max(1, count - 1));
    point.z += zOffset;
    points.push(point);
  }
  return points;
}

function appendNeedle(positions, base, direction, length, radius) {
  const axis = direction.clone().normalize();
  let side = new THREE.Vector3(0, 0, 1).cross(axis);
  if (side.lengthSq() < 0.001) side.set(0, 1, 0).cross(axis);
  side.normalize();
  const up = axis.clone().cross(side).normalize();
  const tip = base.clone().addScaledVector(axis, length);
  const ring = [];
  for (let i = 0; i < 4; i++) {
    const angle = i * Math.PI / 2;
    ring.push(base.clone()
      .addScaledVector(side, Math.cos(angle) * radius)
      .addScaledVector(up, Math.sin(angle) * radius));
  }
  for (let i = 0; i < 4; i++) {
    const a = ring[i], b = ring[(i + 1) % 4];
    positions.push(a.x, a.y, a.z, b.x, b.y, b.z, tip.x, tip.y, tip.z);
  }
}

function makeFirSprigGeometry() {
  const positions = [];
  appendNeedle(positions, new THREE.Vector3(0, 0, 0), new THREE.Vector3(1, -0.25, 0), 1.85, 0.025);
  for (let i = 0; i < 7; i++) {
    const t = 0.14 + i * 0.115;
    const base = new THREE.Vector3(1.55 * t, -0.22 * t, 0);
    for (let side = -1; side <= 1; side += 2) {
      for (let depth = -1; depth <= 1; depth++) {
        const direction = new THREE.Vector3(0.78, side * (0.42 + 0.08 * (i % 2)), depth * 0.46);
        appendNeedle(positions, base, direction, 0.25 + 0.045 * ((i + depth + 2) % 4), 0.008);
      }
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.computeVertexNormals();
  return geometry;
}

function createMaterials() {
  return {
    cable: new THREE.MeshStandardMaterial({ color: 0x283b35, metalness: 0.62, roughness: 0.48 }),
    brass: new THREE.MeshStandardMaterial({ color: 0xb28a4d, metalness: 0.76, roughness: 0.29 }),
    gold: new THREE.MeshStandardMaterial({ color: 0xd0aa63, metalness: 0.65, roughness: 0.25, emissive: 0x48250b, emissiveIntensity: 0.12 }),
    star: new THREE.MeshStandardMaterial({ color: 0xffd98c, metalness: 0.48, roughness: 0.24, emissive: 0x6c3510, emissiveIntensity: 0.32 }),
    pine: new THREE.MeshStandardMaterial({ color: 0x173e2e, roughness: 0.92 }),
    pineLight: new THREE.MeshStandardMaterial({ color: 0x285b3c, roughness: 0.9 }),
    bark: new THREE.MeshStandardMaterial({ color: 0x59432f, roughness: 0.9 }),
    red: new THREE.MeshStandardMaterial({ color: 0x9c2c2c, metalness: 0.22, roughness: 0.32 }),
    ornament: new THREE.MeshStandardMaterial({ color: 0xffffff, metalness: 0.62, roughness: 0.2, emissive: 0x120a03, emissiveIntensity: 0.12 }),
    wreath: new THREE.MeshStandardMaterial({ color: 0x1c5538, roughness: 0.9 }),
    berry: new THREE.MeshStandardMaterial({ color: 0x9e2929, roughness: 0.34, metalness: 0.12 })
  };
}

function makeAngelTemplate(materials, starGeometry) {
  const group = new THREE.Group();
  group.name = 'regent-street-angel';
  const ribs = [];
  const bulbs = [];
  const addRib = (points, radius = 0.027) => {
    const curve = new THREE.CatmullRomCurve3(points, false, 'centripetal');
    ribs.push(new THREE.TubeGeometry(curve, 30, radius, 6, false));
    bulbs.push(...pointsOnCurve(curve, 11, 0.075));
    return curve;
  };

  for (const sign of [-1, 1]) {
    const upper = addRib([
      new THREE.Vector3(sign * 0.25, 1.35, 0),
      new THREE.Vector3(sign * 1.35, 2.15, 0),
      new THREE.Vector3(sign * 3.25, 2.77, 0),
      new THREE.Vector3(sign * 6.15, 2.25, 0)
    ], 0.045);
    const lower = addRib([
      new THREE.Vector3(sign * 0.3, 0.92, 0),
      new THREE.Vector3(sign * 1.55, 0.38, 0),
      new THREE.Vector3(sign * 3.75, 0.24, 0),
      new THREE.Vector3(sign * 6.1, 0.68, 0)
    ], 0.036);
    for (let feather = 0; feather < 6; feather++) {
      const t = (feather + 1) / 7;
      const endX = sign * (1.05 + 5.1 * t);
      const endY = 2.52 - 1.53 * t;
      const line = addRib([
        new THREE.Vector3(sign * 0.32, 1.17, 0.035),
        new THREE.Vector3(sign * (0.85 + 1.85 * t), 2.02 + 0.16 * (1 - t), 0.035),
        new THREE.Vector3(sign * (1.15 + 3.9 * t), endY + 0.17, 0.035),
        new THREE.Vector3(endX, endY, 0.035)
      ], 0.021);
      bulbs.push(...pointsOnCurve(line, 6, 0.045));
    }
    const arm = addRib([
      new THREE.Vector3(sign * 0.23, 1.34, 0.11),
      new THREE.Vector3(sign * 0.72, 1.77, 0.12),
      new THREE.Vector3(sign * 1.18, 1.95, 0.12)
    ], 0.052);
    bulbs.push(...pointsOnCurve(upper, 25, 0.08), ...pointsOnCurve(lower, 18, 0.08), ...pointsOnCurve(arm, 5, 0.1));
    const handStar = new THREE.Mesh(starGeometry, materials.star);
    handStar.position.set(sign * 1.2, 1.98, 0.15);
    handStar.scale.setScalar(0.34);
    group.add(handStar);
  }

  const ribMesh = new THREE.Mesh(mergeTubeGeometries(ribs), materials.brass);
  group.add(ribMesh);

  const robeShape = new THREE.Shape();
  robeShape.moveTo(-0.28, 1.48);
  robeShape.quadraticCurveTo(0, 1.61, 0.28, 1.48);
  robeShape.lineTo(0.27, 0.88);
  robeShape.quadraticCurveTo(0.35, 0.39, 0.69, 0.08);
  robeShape.quadraticCurveTo(0.78, -0.06, 0.6, -0.1);
  robeShape.lineTo(-0.6, -0.1);
  robeShape.quadraticCurveTo(-0.78, -0.06, -0.69, 0.08);
  robeShape.quadraticCurveTo(-0.35, 0.39, -0.27, 0.88);
  robeShape.closePath();
  const robeGeometry = new THREE.ExtrudeGeometry(robeShape, {
    depth: 0.16,
    bevelEnabled: true,
    bevelSegments: 3,
    bevelSize: 0.035,
    bevelThickness: 0.045,
    curveSegments: 8
  });
  robeGeometry.translate(0, 0, -0.08);
  group.add(new THREE.Mesh(robeGeometry, materials.gold));

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.22, 18, 12), materials.gold);
  head.position.set(0, 1.77, 0.015);
  head.scale.set(0.86, 1.08, 0.82);
  group.add(head);
  const halo = new THREE.Mesh(new THREE.TorusGeometry(0.34, 0.028, 8, 40), materials.brass);
  halo.position.set(0, 2.18, -0.08);
  group.add(halo);
  const chest = new THREE.Mesh(new THREE.SphereGeometry(0.13, 12, 8), materials.star);
  chest.position.set(0, 1.25, 0.18);
  group.add(chest);
  return { group, bulbs };
}

function makeStreetSpanTemplate(materials, angelTemplate, starGeometry) {
  const group = new THREE.Group();
  group.name = 'london-christmas-span';
  const hanging = new THREE.Group();
  hanging.name = 'festive-led-anchor';
  hanging.position.y = 7.1;
  group.add(hanging);
  const bulbs = angelTemplate.bulbs.map(point => point.clone());
  hanging.add(angelTemplate.group.clone(true));

  const cableGeometries = [];
  cableGeometries.push(tubeGeometry([
    new THREE.Vector3(-14, 3.45, -0.25), new THREE.Vector3(-7, 3.12, -0.25),
    new THREE.Vector3(0, 3.02, -0.25), new THREE.Vector3(7, 3.12, -0.25),
    new THREE.Vector3(14, 3.45, -0.25)
  ], 0.024, 56));
  for (const sign of [-1, 1]) {
    cableGeometries.push(tubeGeometry([
      new THREE.Vector3(sign * 14, 3.42, -0.25),
      new THREE.Vector3(sign * 10.5, 2.85, -0.18),
      new THREE.Vector3(sign * 6.1, 2.49, -0.08)
    ], 0.018, 24));
  }
  cableGeometries.push(tubeGeometry([
    new THREE.Vector3(0, 3.03, -0.25),
    new THREE.Vector3(0, 2.72, -0.16),
    new THREE.Vector3(0, 2.48, -0.08)
  ], 0.016, 12));
  hanging.add(new THREE.Mesh(mergeTubeGeometries(cableGeometries), materials.cable));

  const starCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-13, 1.95, -0.72), new THREE.Vector3(-6.5, 1.68, -0.72),
    new THREE.Vector3(0, 1.58, -0.72), new THREE.Vector3(6.5, 1.68, -0.72),
    new THREE.Vector3(13, 1.95, -0.72)
  ], false, 'centripetal');
  hanging.add(new THREE.Mesh(new THREE.TubeGeometry(starCurve, 52, 0.018, 6, false), materials.cable));
  bulbs.push(...pointsOnCurve(starCurve, 34, 0.04));
  const stars = new THREE.InstancedMesh(starGeometry, materials.star, 7);
  const dummy = new THREE.Object3D();
  for (let i = 0; i < 7; i++) {
    const point = starCurve.getPoint(i / 6);
    dummy.position.copy(point);
    dummy.position.z -= 0.035;
    dummy.rotation.z = (i % 2 ? 0.08 : -0.08);
    dummy.scale.setScalar(i === 3 ? 0.92 : i % 2 ? 0.56 : 0.68);
    dummy.updateMatrix();
    stars.setMatrixAt(i, dummy.matrix);
  }
  stars.instanceMatrix.needsUpdate = true;
  hanging.add(stars);
  return { group, bulbs };
}

function makeFirTreeTemplate(materials, sprigGeometry, starGeometry) {
  const group = new THREE.Group();
  group.name = 'trafalgar-style-spruce';
  group.add(new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.22, 7.35, 12), materials.bark));
  group.children[0].position.y = 3.68;

  const branchData = [];
  for (let tier = 0; tier < 9; tier++) {
    const fraction = tier / 8;
    const y = 0.82 + fraction * 5.95;
    const radius = 2.82 * Math.pow(1 - fraction, 0.88) + 0.14;
    const count = Math.max(5, 13 - Math.floor(tier * 0.85));
    for (let i = 0; i < count; i++) {
      branchData.push({ tier, i, y, radius, count });
    }
  }
  const branches = new THREE.InstancedMesh(sprigGeometry, materials.pine, branchData.length);
  const dummy = new THREE.Object3D();
  const shade = new THREE.Color();
  branchData.forEach((branch, index) => {
    const angle = branch.i / branch.count * Math.PI * 2 + branch.tier * 0.31;
    const length = branch.radius / 1.85;
    dummy.position.set(0, branch.y, 0);
    dummy.rotation.set(0, angle, 0);
    dummy.scale.set(length, length, length);
    dummy.updateMatrix();
    branches.setMatrixAt(index, dummy.matrix);
    const variation = 0.75 + ((branch.tier * 3 + branch.i * 2) % 6) * 0.045;
    shade.setRGB(variation, Math.min(1, variation + 0.12), variation * 0.84);
    branches.setColorAt(index, shade);
  });
  branches.instanceMatrix.needsUpdate = true;
  if (branches.instanceColor) branches.instanceColor.needsUpdate = true;
  group.add(branches);

  const base = new THREE.Mesh(new THREE.CylinderGeometry(1.92, 2.08, 0.16, 32), materials.pine);
  base.position.y = 0.08;
  group.add(base);
  const baseTrim = new THREE.Mesh(new THREE.TorusGeometry(1.96, 0.045, 8, 40), materials.brass);
  baseTrim.rotation.x = Math.PI / 2;
  baseTrim.position.y = 0.17;
  group.add(baseTrim);

  const ornamentGeometry = new THREE.SphereGeometry(0.125, 12, 8);
  const ornamentPositions = [];
  for (let i = 0; i < 48; i++) {
    const y = 0.9 + (i % 8) * 0.76 + ((i * 17) % 5) * 0.035;
    const profile = 2.82 * Math.pow(Math.max(0.03, 1 - (y - 0.82) / 6.6), 0.88) + 0.12;
    const angle = i * 2.3999632297;
    ornamentPositions.push({ x: Math.cos(angle) * profile * 0.86, y, z: Math.sin(angle) * profile * 0.86, scale: 0.72 + (i % 4) * 0.13 });
  }
  const ornaments = new THREE.InstancedMesh(ornamentGeometry, materials.ornament, ornamentPositions.length);
  const palette = [0x982d2b, 0xd5ae62, 0xf1e7ce, 0x7a1f2a];
  ornamentPositions.forEach((ornament, index) => {
    dummy.position.set(ornament.x, ornament.y, ornament.z);
    dummy.scale.setScalar(ornament.scale);
    dummy.rotation.set(0, index * 0.39, 0);
    dummy.updateMatrix();
    ornaments.setMatrixAt(index, dummy.matrix);
    ornaments.setColorAt(index, new THREE.Color(palette[index % palette.length]));
  });
  ornaments.instanceMatrix.needsUpdate = true;
  if (ornaments.instanceColor) ornaments.instanceColor.needsUpdate = true;
  group.add(ornaments);

  const helixPoints = [];
  const lightPoints = [];
  const turns = 7.25;
  for (let i = 0; i <= 180; i++) {
    const t = i / 180;
    const y = 0.48 + t * 7.1;
    const radius = 2.62 * Math.pow(Math.max(0.015, 1 - t), 0.86) + 0.1;
    const angle = t * turns * Math.PI * 2;
    const point = new THREE.Vector3(Math.cos(angle) * radius, y, Math.sin(angle) * radius);
    helixPoints.push(point);
    if (i % 2 === 0) lightPoints.push(point.clone());
  }
  const helix = new THREE.CatmullRomCurve3(helixPoints, false, 'centripetal');
  group.add(new THREE.Mesh(new THREE.TubeGeometry(helix, 420, 0.018, 5, false), materials.cable));
  const topper = new THREE.Mesh(starGeometry, materials.star);
  topper.position.set(0, 8.12, 0);
  topper.scale.setScalar(1.18);
  group.add(topper);
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.045, 0.55, 7), materials.brass);
  stem.position.y = 7.72;
  group.add(stem);
  return { group, lightPoints };
}

function makeGarlandTemplate(materials, sprigGeometry, sphereGeometry) {
  const group = new THREE.Group();
  group.name = 'festive-garland';
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-2.3, 0.05, 0), new THREE.Vector3(-1.25, -0.18, 0),
    new THREE.Vector3(0, -0.4, 0), new THREE.Vector3(1.25, -0.18, 0),
    new THREE.Vector3(2.3, 0.05, 0)
  ], false, 'centripetal');
  group.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 44, 0.027, 7, false), materials.cable));
  const sprigs = new THREE.InstancedMesh(sprigGeometry, materials.pineLight, 17);
  const dummy = new THREE.Object3D();
  for (let i = 0; i < 17; i++) {
    const t = i / 16;
    dummy.position.copy(curve.getPoint(t));
    dummy.rotation.set(0, i % 2 ? Math.PI : 0, (i % 2 ? 1 : -1) * 0.32);
    dummy.scale.setScalar(0.13 + 0.015 * (i % 3));
    dummy.updateMatrix();
    sprigs.setMatrixAt(i, dummy.matrix);
  }
  sprigs.instanceMatrix.needsUpdate = true;
  group.add(sprigs);

  const berryPoints = [];
  for (let i = 0; i < 12; i++) {
    const point = curve.getPoint((i + 0.5) / 12);
    point.y -= 0.12;
    point.z += 0.13;
    berryPoints.push(point);
  }
  const berries = new THREE.InstancedMesh(sphereGeometry, materials.berry, berryPoints.length);
  berryPoints.forEach((point, index) => {
    dummy.position.copy(point);
    dummy.scale.setScalar(index % 3 === 0 ? 0.078 : 0.055);
    dummy.updateMatrix();
    berries.setMatrixAt(index, dummy.matrix);
  });
  berries.instanceMatrix.needsUpdate = true;
  group.add(berries);

  const bells = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.055, 0.105, 0.15, 10), materials.brass, 3);
  for (let i = 0; i < 3; i++) {
    const t = [0.22, 0.5, 0.78][i];
    const point = curve.getPoint(t);
    dummy.position.set(point.x, point.y - 0.23, point.z + 0.15);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.setScalar(i === 1 ? 1.1 : 0.85);
    dummy.updateMatrix();
    bells.setMatrixAt(i, dummy.matrix);
  }
  bells.instanceMatrix.needsUpdate = true;
  group.add(bells);
  group.add(new THREE.Group());
  group.children[group.children.length - 1].name = 'festive-led-anchor';
  return { group, lightPoints: pointsOnCurve(curve, 36, 0.1) };
}

function makeWreathTemplate(materials, leafGeometry, sphereGeometry) {
  const group = new THREE.Group();
  group.name = 'festive-wreath';
  group.add(new THREE.Mesh(new THREE.TorusGeometry(0.48, 0.12, 9, 40), materials.pine));
  const leaves = new THREE.InstancedMesh(leafGeometry, materials.wreath, 26);
  const dummy = new THREE.Object3D();
  const tint = new THREE.Color();
  for (let i = 0; i < 26; i++) {
    const angle = i / 26 * Math.PI * 2;
    dummy.position.set(Math.cos(angle) * 0.49, Math.sin(angle) * 0.49, 0.055);
    dummy.rotation.set(0, 0, angle + Math.PI / 2);
    dummy.scale.set(0.25, 0.095, 0.11);
    dummy.updateMatrix();
    leaves.setMatrixAt(i, dummy.matrix);
    tint.setRGB(0.78 + (i % 4) * 0.045, 0.9 + (i % 3) * 0.03, 0.76 + (i % 5) * 0.035);
    leaves.setColorAt(i, tint);
  }
  leaves.instanceMatrix.needsUpdate = true;
  if (leaves.instanceColor) leaves.instanceColor.needsUpdate = true;
  group.add(leaves);

  const berries = new THREE.InstancedMesh(sphereGeometry, materials.berry, 9);
  for (let i = 0; i < 9; i++) {
    const angle = i / 9 * Math.PI * 2 + 0.18;
    dummy.position.set(Math.cos(angle) * 0.45, Math.sin(angle) * 0.45, 0.16);
    dummy.scale.setScalar(i % 3 ? 0.075 : 0.095);
    dummy.updateMatrix();
    berries.setMatrixAt(i, dummy.matrix);
  }
  berries.instanceMatrix.needsUpdate = true;
  group.add(berries);

  for (const side of [-1, 1]) {
    const loop = new THREE.Mesh(sphereGeometry, materials.red);
    loop.position.set(side * 0.14, -0.53, 0.12);
    loop.scale.set(0.21, 0.12, 0.07);
    loop.rotation.z = side * 0.46;
    group.add(loop);
  }
  const knot = new THREE.Mesh(sphereGeometry, materials.gold);
  knot.position.set(0, -0.48, 0.16);
  knot.scale.setScalar(0.09);
  group.add(knot);
  const anchor = new THREE.Group();
  anchor.name = 'festive-led-anchor';
  group.add(anchor);
  const lightPoints = [];
  for (let i = 0; i < 8; i++) {
    const angle = i / 8 * Math.PI * 2;
    lightPoints.push(new THREE.Vector3(Math.cos(angle) * 0.53, Math.sin(angle) * 0.53, 0.18));
  }
  return { group, lightPoints };
}

export function createFestive() {
  let enabled = false;
  let built = false;
  let time = 0;
  const groups = [];
  const lightChannels = [];
  const materials = createMaterials();
  const starGeometry = makeStarGeometry();
  const sprigGeometry = makeFirSprigGeometry();
  const sphereGeometry = new THREE.SphereGeometry(1, 10, 8);
  const smallLeafGeometry = new THREE.SphereGeometry(1, 8, 6);
  const bulbGeometries = {
    angel: new THREE.SphereGeometry(0.044, 9, 7),
    tree: new THREE.SphereGeometry(0.035, 8, 6),
    small: new THREE.SphereGeometry(0.032, 8, 6)
  };
  const angel = makeAngelTemplate(materials, starGeometry);
  const streetSpan = makeStreetSpanTemplate(materials, angel, starGeometry);
  const tree = makeFirTreeTemplate(materials, sprigGeometry, starGeometry);
  const garland = makeGarlandTemplate(materials, sprigGeometry, sphereGeometry);
  const wreath = makeWreathTemplate(materials, smallLeafGeometry, sphereGeometry);

  function addBulbs(parent, positions, size, phase) {
    if (!parent || !positions.length) return;
    const material = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      emissive: 0xffc36a,
      emissiveIntensity: 0.045,
      roughness: 0.24,
      metalness: 0.06
    });
    const mesh = new THREE.InstancedMesh(bulbGeometries[size], material, positions.length);
    const transform = new THREE.Object3D();
    const colors = [0xffcf83, 0xffefc9, 0xffb85e, 0xfff6e2];
    positions.forEach((position, index) => {
      transform.position.copy(position);
      transform.scale.setScalar(index % 5 === 0 ? 1.15 : 0.82 + (index % 3) * 0.08);
      transform.updateMatrix();
      mesh.setMatrixAt(index, transform.matrix);
      mesh.setColorAt(index, new THREE.Color(colors[index % colors.length]));
    });
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    parent.add(mesh);
    lightChannels.push({ material, phase });
  }

  // Hang ornaments under the existing lamp heads, including Baker Street.
  function decorateLamps(parent, lamps) {
    if (!lamps.length) return;
    const group = new THREE.Group();
    const stars = new THREE.InstancedMesh(makeStarGeometry(.58,.26,.09),
      new THREE.MeshBasicMaterial({color:0xffdf91}), lamps.length * 2);
    const wires = new THREE.InstancedMesh(new THREE.CylinderGeometry(.012,.012,.9,5),
      new THREE.MeshStandardMaterial({color:0x493933}), lamps.length);
    const matrix = new THREE.Matrix4();
    lamps.forEach(([x,s,,top],i)=>{
      wires.setMatrixAt(i,matrix.makeTranslation(x,top-.45,-s));
      for(let face=0;face<2;face++)
        stars.setMatrixAt(i*2+face,matrix.makeRotationY(face*Math.PI/2).setPosition(x,top-1.36,-s));
    });
    group.add(stars,wires);
    group.visible=enabled;
    groups.push(group);
    parent.add(group);
  }

  function setEnabled(on) {
    enabled = !!on;
    for (const group of groups) group.visible = enabled;
  }

  function attachTo(parent, kind = 'street', options = {}) {
    if (!parent) return null;
    const group = new THREE.Group();
    group.name = `festive-${kind}`;
    group.visible = enabled;

    if (kind === 'street') {
      const span = streetSpan.group.clone(true);
      group.add(span);
      const anchor = span.getObjectByName('festive-led-anchor');
      addBulbs(anchor, streetSpan.bulbs, 'angel', (options.index || 0) * 0.61);
      if (options.landmark) {
        const centerpiece = tree.group.clone(true);
        centerpiece.position.set(6.2, 0, -2.2);
        centerpiece.scale.setScalar(1.02);
        group.add(centerpiece);
        addBulbs(centerpiece, tree.lightPoints, 'tree', 1.7);
      }
    } else {
      const scale = kind === 'suite' ? 0.72 : kind === 'tube' ? 0.76 : 1;
      const swag = garland.group.clone(true);
      swag.position.set(0, kind === 'suite' ? 2.25 : kind === 'tube' ? 2.82 : 2.78, kind === 'tube' ? -2.2 : -2.55);
      swag.scale.setScalar(scale);
      group.add(swag);
      addBulbs(swag.getObjectByName('festive-led-anchor'), garland.lightPoints, 'small', groups.length * 0.27);

      if (kind !== 'tube') {
        const wallWreath = wreath.group.clone(true);
        wallWreath.position.set(kind === 'suite' ? -0.78 : -1.2, kind === 'suite' ? 1.9 : 2.15, -2.42);
        wallWreath.scale.setScalar(kind === 'suite' ? 0.75 : 0.92);
        group.add(wallWreath);
        addBulbs(wallWreath.getObjectByName('festive-led-anchor'), wreath.lightPoints, 'small', groups.length * 0.43 + 0.8);

        const miniatureTree = tree.group.clone(true);
        miniatureTree.position.set(kind === 'suite' ? 1.03 : 1.5, 0, -2.15);
        miniatureTree.scale.setScalar(kind === 'suite' ? 0.145 : 0.19);
        group.add(miniatureTree);
        addBulbs(miniatureTree, tree.lightPoints, 'tree', groups.length * 0.57 + 1.2);
      }
    }

    parent.add(group);
    groups.push(group);
    built = true;
    return group;
  }

  function update(dt, evening) {
    if (!enabled) return;
    time += dt;
    for (const channel of lightChannels) {
      const shimmer = 0.94 + Math.sin(time * 2.1 + channel.phase) * 0.06;
      channel.material.emissiveIntensity = evening ? 2.15 * shimmer : 0.045;
    }
  }

  return { decorateLamps, setEnabled, attachTo, update, get enabled() { return enabled; }, get built() { return built; } };
}
