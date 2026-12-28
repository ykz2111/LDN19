import * as THREE from 'three';

// Shared geometry and material caches so 100+ characters & pets stay lightweight.
const geoCache = new Map();
const matCache = new Map();

function boxGeo(w, h, d) {
  const key = `b:${w}:${h}:${d}`;
  if (!geoCache.has(key)) geoCache.set(key, new THREE.BoxGeometry(w, h, d));
  return geoCache.get(key);
}

function cylGeo(rt, rb, h, seg = 8) {
  const key = `c:${rt}:${rb}:${h}:${seg}`;
  if (!geoCache.has(key)) geoCache.set(key, new THREE.CylinderGeometry(rt, rb, h, seg));
  return geoCache.get(key);
}

function sphGeo(r, w = 10, h = 8) {
  const key = `s:${r}:${w}:${h}`;
  if (!geoCache.has(key)) geoCache.set(key, new THREE.SphereGeometry(r, w, h));
  return geoCache.get(key);
}

function mat(color, roughness = 0.78, metalness = 0.04) {
  const key = `${color}:${roughness}:${metalness}`;
  if (!matCache.has(key)) {
    matCache.set(key, new THREE.MeshStandardMaterial({ color, roughness, metalness }));
  }
  return matCache.get(key);
}

const SKIN_TONES = [0xf5d0b5, 0xe8b896, 0xd49a6a, 0xa86b42, 0x6f4328, 0xf2c6a5];
const HAIR_COLORS = [0x1c1714, 0x3b281e, 0x6b4423, 0xb58545, 0x8c3b23, 0x9aa0a6];
const PANTS_COLORS = [0x1f2937, 0x2c3e50, 0x374151, 0x1e293b, 0x4b5563, 0x3b2f2f];

const ROLE_PALETTES = {
  tourist: [0xb44f29, 0x586546, 0xa98149, 0x456183, 0x683747],
  student: [0x2563eb, 0xdc2626, 0x16a34a, 0x9333ea, 0xea580c, 0x0d9488, 0xf59e0b],
  employee: [0x1e293b, 0x334155, 0x1e3a5f, 0x3f3f46, 0x475569, 0x27272a],
  parent: [0x0f766e, 0xb45309, 0x4338ca, 0xbe185d, 0x4d7c0f, 0x6d28d9],
  teacher: [0x78350f, 0x57534e, 0x365314, 0x1e3a8a, 0x7c2d12],
  couple: [0xe11d48, 0x0284c7, 0x7c3aed, 0x059669, 0xd97706, 0x2563eb]
};

function pick(arr, rng) {
  return arr[Math.floor(rng() * arr.length)];
}

/**
 * Builds an articulated procedural human character for a given role.
 * Returns { group, parts: { torso, head, leftArm, rightArm, leftLeg, rightLeg }, scale }.
 */
export function createCharacter(role = 'student', rng = Math.random, opts = {}) {
  const isChild = Boolean(opts.child);
  const scale = isChild ? 0.68 + rng() * 0.08 : 0.94 + rng() * 0.12;

  const skin = pick(SKIN_TONES, rng);
  const hair = pick(HAIR_COLORS, rng);
  const topColor = pick(ROLE_PALETTES[role] || ROLE_PALETTES.student, rng);
  const pantsColor = pick(PANTS_COLORS, rng);
  const shoeColor = rng() > 0.4 ? 0x18181b : 0xe5e7eb;

  const group = new THREE.Group();
  group.scale.setScalar(scale);

  // Pelvis / Hips
  const hipY = 0.86;

  // Legs (pivoted at hipY)
  const legGeo = cylGeo(0.068, 0.055, 0.78, 8);
  const shoeGeo = boxGeo(0.11, 0.08, 0.22);

  function makeLeg(xOffset) {
    const pivot = new THREE.Group();
    pivot.position.set(xOffset, hipY, 0);
    const leg = new THREE.Mesh(legGeo, mat(pantsColor, 0.85));
    leg.position.y = -0.39;
    leg.castShadow = true;
    pivot.add(leg);

    const shoe = new THREE.Mesh(shoeGeo, mat(shoeColor, 0.7));
    shoe.position.set(0, -0.80, 0.04);
    shoe.castShadow = true;
    pivot.add(shoe);
    return pivot;
  }

  const leftLeg = makeLeg(-0.105);
  const rightLeg = makeLeg(0.105);
  group.add(leftLeg, rightLeg);

  // Torso (pivoted at hipY)
  const torso = new THREE.Group();
  torso.position.y = hipY;
  group.add(torso);

  const chest = new THREE.Mesh(boxGeo(0.36, 0.52, 0.20), mat(topColor, 0.8));
  chest.position.y = 0.26;
  chest.castShadow = true;
  torso.add(chest);

  // Collar / scarf / lanyard detail
  if (role === 'employee' || role === 'teacher') {
    const lapel = new THREE.Mesh(boxGeo(0.12, 0.22, 0.215), mat(0xf8fafc, 0.6));
    lapel.position.set(0, 0.36, 0.005);
    torso.add(lapel);
  }

  // Head
  const head = new THREE.Group();
  head.position.set(0, 0.58, 0);
  torso.add(head);

  const skull = new THREE.Mesh(sphGeo(0.125, 10, 8), mat(skin, 0.72));
  skull.position.y = 0.11;
  skull.castShadow = true;
  head.add(skull);

  // Hair / Hat
  const hairCap = new THREE.Mesh(sphGeo(0.132, 10, 8), mat(hair, 0.85));
  hairCap.position.set(0, 0.145, -0.015);
  hairCap.scale.set(1.02, 0.88, 1.05);
  head.add(hairCap);

  // Arms (pivoted at shoulder)
  const armGeo = cylGeo(0.052, 0.044, 0.48, 7);
  const handGeo = sphGeo(0.045, 7, 6);

  function makeArm(xOffset) {
    const pivot = new THREE.Group();
    pivot.position.set(xOffset, 0.48, 0);
    const arm = new THREE.Mesh(armGeo, mat(topColor, 0.8));
    arm.position.y = -0.22;
    arm.castShadow = true;
    pivot.add(arm);

    const hand = new THREE.Mesh(handGeo, mat(skin, 0.72));
    hand.position.y = -0.48;
    pivot.add(hand);
    return pivot;
  }

  const leftArm = makeArm(-0.235);
  const rightArm = makeArm(0.235);
  torso.add(leftArm, rightArm);

  // Role-specific props
  if (role === 'student' && !isChild) {
    // Backpack
    const pack = new THREE.Mesh(boxGeo(0.26, 0.34, 0.14), mat(pick([0x1e293b, 0x991b1b, 0x1d4ed8, 0x3f6212], rng), 0.85));
    pack.position.set(0, 0.28, -0.16);
    pack.castShadow = true;
    torso.add(pack);
    if (rng() > 0.5) {
      // Coffee cup in right hand
      const cup = new THREE.Mesh(cylGeo(0.036, 0.028, 0.11, 8), mat(0xf8fafc, 0.4));
      cup.position.set(0, -0.50, 0.05);
      rightArm.add(cup);
    }
  } else if (role === 'tourist') {
    const camera = new THREE.Mesh(boxGeo(0.17, 0.11, 0.07), mat(0x242729, 0.5));
    camera.position.set(0, 0.28, 0.17);
    const lens = new THREE.Mesh(cylGeo(0.045, 0.045, 0.06, 10), mat(0x435768, 0.2));
    lens.rotation.x = Math.PI / 2;
    lens.position.z = 0.05;
    camera.add(lens);
    torso.add(camera);
  } else if (role === 'employee') {
    // Briefcase or tote in right hand
    const bag = new THREE.Mesh(boxGeo(0.08, 0.24, 0.32), mat(0x27272a, 0.6));
    bag.position.set(0.02, -0.56, 0.02);
    bag.castShadow = true;
    rightArm.add(bag);
  } else if (role === 'teacher') {
    // Satchel / book under left arm
    const book = new THREE.Mesh(boxGeo(0.06, 0.22, 0.18), mat(0x7c2d12, 0.75));
    book.position.set(-0.02, -0.34, 0.06);
    leftArm.add(book);
  } else if (role === 'parent' && !isChild && rng() > 0.5) {
    // Shopping bag
    const bag = new THREE.Mesh(boxGeo(0.12, 0.26, 0.24), mat(pick([0xd97706, 0x2563eb, 0x16a34a], rng), 0.8));
    bag.position.set(0.03, -0.54, 0.02);
    rightArm.add(bag);
  }

  return {
    group,
    parts: { torso, head, leftArm, rightArm, leftLeg, rightLeg },
    scale,
    isChild
  };
}

const DOG_COLORS = [0xd4a373, 0x8d5524, 0x2b2d42, 0xe5e5e5, 0xb08968];
const CAT_COLORS = [0xe07a5f, 0x2b2d42, 0x9ca3af, 0xf4a261, 0x3d405b];

/**
 * Builds an articulated procedural pet ('dog' or 'cat').
 */
export function createPet(kind = 'dog', rng = Math.random) {
  const isDog = kind === 'dog';
  const color = pick(isDog ? DOG_COLORS : CAT_COLORS, rng);
  const s = isDog ? 0.85 + rng() * 0.35 : 0.65 + rng() * 0.15;

  const group = new THREE.Group();
  group.scale.setScalar(s);

  const bodyY = isDog ? 0.32 : 0.22;
  const body = new THREE.Mesh(
    boxGeo(isDog ? 0.22 : 0.16, isDog ? 0.20 : 0.15, isDog ? 0.46 : 0.34),
    mat(color, 0.85)
  );
  body.position.y = bodyY;
  body.castShadow = true;
  group.add(body);

  // Head
  const head = new THREE.Group();
  head.position.set(0, bodyY + (isDog ? 0.10 : 0.07), isDog ? 0.24 : 0.18);
  group.add(head);

  const skull = new THREE.Mesh(sphGeo(isDog ? 0.10 : 0.08, 8, 7), mat(color, 0.85));
  head.add(skull);

  // Snout
  const snout = new THREE.Mesh(boxGeo(0.07, 0.06, 0.09), mat(color, 0.85));
  snout.position.set(0, -0.02, 0.09);
  head.add(snout);

  // Ears
  const earGeo = boxGeo(0.035, isDog ? 0.08 : 0.06, 0.04);
  const leftEar = new THREE.Mesh(earGeo, mat(color, 0.85));
  leftEar.position.set(-0.06, 0.07, -0.01);
  const rightEar = new THREE.Mesh(earGeo, mat(color, 0.85));
  rightEar.position.set(0.06, 0.07, -0.01);
  head.add(leftEar, rightEar);

  // Collar
  const collar = new THREE.Mesh(boxGeo(0.15, 0.04, 0.05), mat(isDog ? 0xdc2626 : 0x2563eb, 0.5));
  collar.position.set(0, bodyY + 0.04, isDog ? 0.18 : 0.13);
  group.add(collar);

  // Tail
  const tail = new THREE.Group();
  tail.position.set(0, bodyY + 0.05, isDog ? -0.22 : -0.16);
  const tailMesh = new THREE.Mesh(cylGeo(0.022, 0.015, isDog ? 0.20 : 0.24, 6), mat(color, 0.85));
  tailMesh.position.set(0, 0.08, -0.05);
  tailMesh.rotation.x = -0.6;
  tail.add(tailMesh);
  group.add(tail);

  // 4 Legs
  const legGeo = cylGeo(0.032, 0.025, isDog ? 0.24 : 0.16, 6);
  const legOffsets = isDog
    ? [[-0.07, 0.16], [0.07, 0.16], [-0.07, -0.16], [0.07, -0.16]]
    : [[-0.05, 0.12], [0.05, 0.12], [-0.05, -0.12], [0.05, -0.12]];

  const legs = legOffsets.map(([lx, lz]) => {
    const pivot = new THREE.Group();
    pivot.position.set(lx, bodyY - 0.05, lz);
    const mesh = new THREE.Mesh(legGeo, mat(color, 0.85));
    mesh.position.y = isDog ? -0.12 : -0.08;
    mesh.castShadow = true;
    pivot.add(mesh);
    group.add(pivot);
    return pivot;
  });

  return {
    group,
    parts: { body, head, tail, legs },
    kind
  };
}
