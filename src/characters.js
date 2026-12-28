import * as THREE from 'three';

// Shared geometry and material caches so 100+ characters & pets stay lightweight.
const geoCache = new Map();
const matCache = new Map();

function boxGeo(w, h, d) {
  const key = `b:${w}:${h}:${d}`;
  if (!geoCache.has(key)) geoCache.set(key, new THREE.BoxGeometry(w, h, d));
  return geoCache.get(key);
}

function cylGeo(rt, rb, h, seg = 8, heightSegments = 1) {
  const key = `c:${rt}:${rb}:${h}:${seg}:${heightSegments}`;
  if (!geoCache.has(key)) geoCache.set(key, new THREE.CylinderGeometry(rt, rb, h, seg, heightSegments));
  return geoCache.get(key);
}

function sphGeo(r, w = 10, h = 8) {
  const key = `s:${r}:${w}:${h}`;
  if (!geoCache.has(key)) geoCache.set(key, new THREE.SphereGeometry(r, w, h));
  return geoCache.get(key);
}

function capGeo(r, w = 18, h = 12) {
  const key = `cap:${r}:${w}:${h}`;
  if (!geoCache.has(key)) geoCache.set(key, new THREE.SphereGeometry(r, w, h, 0, Math.PI * 2, 0, Math.PI * 0.49));
  return geoCache.get(key);
}

function coneGeo(r, h, seg = 12) {
  const key = `n:${r}:${h}:${seg}`;
  if (!geoCache.has(key)) geoCache.set(key, new THREE.ConeGeometry(r, h, seg, 2));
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
  const hipY = 0.86;

  // Layered trouser legs, rounded knees and a sculpted shoe keep the silhouette
  // readable at street distance while sharing the more detailed meshes.
  const upperLegGeo = cylGeo(0.075, 0.064, 0.43, 16, 2);
  const lowerLegGeo = cylGeo(0.059, 0.047, 0.35, 14, 2);
  const kneeGeo = sphGeo(0.061, 14, 10);
  const shoeGeo = boxGeo(0.12, 0.075, 0.23);
  const soleGeo = boxGeo(0.124, 0.022, 0.235);

  function makeLeg(xOffset) {
    const pivot = new THREE.Group();
    pivot.position.set(xOffset, hipY, 0);
    const upper = new THREE.Mesh(upperLegGeo, mat(pantsColor, 0.86));
    upper.position.y = -0.215;
    const knee = new THREE.Mesh(kneeGeo, mat(pantsColor, 0.88));
    knee.position.y = -0.43;
    knee.scale.set(0.94, 0.84, 0.88);
    const lower = new THREE.Mesh(lowerLegGeo, mat(pantsColor, 0.86));
    lower.position.y = -0.615;
    const shoe = new THREE.Mesh(shoeGeo, mat(shoeColor, 0.56, 0.02));
    shoe.position.set(0, -0.795, 0.055);
    const sole = new THREE.Mesh(soleGeo, mat(0x29282a, 0.76));
    sole.position.set(0, -0.834, 0.055);
    for (const part of [upper, knee, lower, shoe, sole]) {
      part.castShadow = true;
      pivot.add(part);
    }
    return pivot;
  }

  const leftLeg = makeLeg(-0.105);
  const rightLeg = makeLeg(0.105);
  group.add(leftLeg, rightLeg);

  const torso = new THREE.Group();
  torso.position.y = hipY;
  group.add(torso);
  const pelvis = new THREE.Mesh(cylGeo(0.16, 0.17, 0.24, 18, 2), mat(pantsColor, 0.87));
  pelvis.position.y = 0.105;
  torso.add(pelvis);
  const chest = new THREE.Mesh(cylGeo(0.205, 0.16, 0.52, 20, 3), mat(topColor, 0.79));
  chest.position.y = 0.30;
  chest.castShadow = true;
  torso.add(chest);
  const neck = new THREE.Mesh(cylGeo(0.055, 0.062, 0.12, 16, 2), mat(skin, 0.72));
  neck.position.y = 0.565;
  torso.add(neck);
  const collar = new THREE.Mesh(cylGeo(0.105, 0.105, 0.052, 20), mat(0xe7e2d9, 0.7));
  collar.position.set(0, 0.525, 0.006);
  torso.add(collar);

  // Small jacket seams and role-specific lapels add material definition without
  // giving each pedestrian a unique render material.
  const seam = new THREE.Mesh(boxGeo(0.012, 0.31, 0.009), mat(0x3d4146, 0.84));
  seam.position.set(0, 0.30, 0.164);
  torso.add(seam);
  if (role === 'employee' || role === 'teacher') {
    for (const side of [-1, 1]) {
      const lapel = new THREE.Mesh(boxGeo(0.095, 0.21, 0.018), mat(0xf1eee8, 0.58));
      lapel.position.set(side * 0.055, 0.405, 0.143);
      lapel.rotation.z = side * -0.18;
      torso.add(lapel);
    }
  }

  const head = new THREE.Group();
  head.position.set(0, 0.58, 0);
  torso.add(head);
  const skull = new THREE.Mesh(sphGeo(0.125, 20, 16), mat(skin, 0.72));
  skull.position.y = 0.11;
  skull.castShadow = true;
  head.add(skull);

  const hairCap = new THREE.Mesh(capGeo(0.134, 20, 14), mat(hair, 0.86));
  hairCap.position.set(0, 0.145, -0.012);
  hairCap.scale.set(1.02, 0.9, 1.04);
  head.add(hairCap);
  const hairBack = new THREE.Mesh(sphGeo(0.105, 16, 12), mat(hair, 0.88));
  hairBack.position.set(0, 0.057, -0.061);
  hairBack.scale.set(1.03, 0.96, 0.82);
  head.add(hairBack);
  if (rng() > 0.68) {
    const tie = new THREE.Mesh(sphGeo(0.046, 14, 10), mat(hair, 0.86));
    tie.position.set((rng() - 0.5) * 0.13, 0.192, -0.075);
    head.add(tie);
  }

  const eyeWhite = mat(0xf4eee4, 0.48);
  const eyeDark = mat(0x282322, 0.52);
  const eyeGeo = sphGeo(0.014, 12, 10);
  const pupilGeo = sphGeo(0.007, 10, 8);
  for (const side of [-1, 1]) {
    const ear = new THREE.Mesh(sphGeo(0.027, 12, 10), mat(skin, 0.76));
    ear.position.set(side * 0.12, 0.085, -0.004);
    ear.scale.set(0.66, 1, 0.72);
    head.add(ear);
    const eye = new THREE.Mesh(eyeGeo, eyeWhite);
    eye.position.set(side * 0.043, 0.112, 0.112);
    const pupil = new THREE.Mesh(pupilGeo, eyeDark);
    pupil.position.set(side * 0.043, 0.112, 0.124);
    const brow = new THREE.Mesh(boxGeo(0.037, 0.008, 0.009), mat(hair, 0.88));
    brow.position.set(side * 0.043, 0.142, 0.113);
    head.add(eye, pupil, brow);
  }
  const nose = new THREE.Mesh(sphGeo(0.019, 12, 10), mat(skin, 0.7));
  nose.position.set(0, 0.078, 0.126);
  nose.scale.set(0.72, 0.82, 0.75);
  const mouth = new THREE.Mesh(boxGeo(0.033, 0.006, 0.008), mat(0x754b43, 0.82));
  mouth.position.set(0, 0.045, 0.119);
  head.add(nose, mouth);

  // Articulated upper arms and forearms with visible cuffs and hands.
  const upperArmGeo = cylGeo(0.067, 0.057, 0.27, 16, 2);
  const forearmGeo = cylGeo(0.056, 0.045, 0.24, 14, 2);
  const elbowGeo = sphGeo(0.052, 12, 10);
  const handGeo = sphGeo(0.045, 12, 10);
  function makeArm(xOffset) {
    const pivot = new THREE.Group();
    pivot.position.set(xOffset, 0.48, 0);
    const shoulder = new THREE.Mesh(sphGeo(0.078, 14, 10), mat(topColor, 0.8));
    shoulder.position.y = 0.005;
    const upper = new THREE.Mesh(upperArmGeo, mat(topColor, 0.8));
    upper.position.y = -0.14;
    const elbow = new THREE.Mesh(elbowGeo, mat(topColor, 0.8));
    elbow.position.y = -0.285;
    elbow.scale.set(0.92, 0.84, 0.92);
    const forearm = new THREE.Mesh(forearmGeo, mat(topColor, 0.8));
    forearm.position.y = -0.39;
    const cuff = new THREE.Mesh(cylGeo(0.048, 0.048, 0.045, 14), mat(0xe7e2d9, 0.7));
    cuff.position.y = -0.495;
    const hand = new THREE.Mesh(handGeo, mat(skin, 0.72));
    hand.position.y = -0.535;
    for (const part of [shoulder, upper, elbow, forearm, cuff, hand]) {
      part.castShadow = true;
      pivot.add(part);
    }
    return pivot;
  }
  const leftArm = makeArm(-0.225);
  const rightArm = makeArm(0.225);
  torso.add(leftArm, rightArm);

  if (role === 'student' && !isChild) {
    const packColor = pick([0x1e293b, 0x991b1b, 0x1d4ed8, 0x3f6212], rng);
    const pack = new THREE.Mesh(boxGeo(0.28, 0.35, 0.15), mat(packColor, 0.86));
    pack.position.set(0, 0.28, -0.17);
    pack.castShadow = true;
    torso.add(pack);
    const strap = new THREE.Mesh(boxGeo(0.034, 0.42, 0.025), mat(0x292c31, 0.86));
    strap.position.set(-0.13, 0.32, 0.044);
    strap.rotation.z = -0.16;
    torso.add(strap);
    if (rng() > 0.5) {
      const cup = new THREE.Mesh(cylGeo(0.036, 0.028, 0.11, 12, 2), mat(0xf8fafc, 0.4));
      cup.position.set(0, -0.55, 0.05);
      rightArm.add(cup);
    }
  } else if (role === 'employee') {
    const bag = new THREE.Mesh(boxGeo(0.08, 0.24, 0.32), mat(0x27272a, 0.6));
    bag.position.set(0.02, -0.57, 0.02);
    bag.castShadow = true;
    rightArm.add(bag);
  } else if (role === 'teacher') {
    const book = new THREE.Mesh(boxGeo(0.06, 0.22, 0.18), mat(0x7c2d12, 0.75));
    book.position.set(-0.02, -0.38, 0.06);
    leftArm.add(book);
  } else if (role === 'parent' && !isChild && rng() > 0.5) {
    const bag = new THREE.Mesh(boxGeo(0.12, 0.26, 0.24), mat(pick([0xd97706, 0x2563eb, 0x16a34a], rng), 0.8));
    bag.position.set(0.03, -0.55, 0.02);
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
  const body = new THREE.Mesh(sphGeo(0.5, 20, 14), mat(color, 0.86));
  body.scale.set(isDog ? 0.25 : 0.19, isDog ? 0.22 : 0.17, isDog ? 0.47 : 0.34);
  body.position.y = bodyY;
  body.castShadow = true;
  group.add(body);

  const head = new THREE.Group();
  head.position.set(0, bodyY + (isDog ? 0.11 : 0.08), isDog ? 0.25 : 0.19);
  group.add(head);
  const skull = new THREE.Mesh(sphGeo(isDog ? 0.105 : 0.085, 18, 14), mat(color, 0.86));
  head.add(skull);

  const snout = new THREE.Mesh(sphGeo(isDog ? 0.067 : 0.045, 14, 10), mat(color, 0.84));
  snout.position.set(0, -0.025, isDog ? 0.095 : 0.067);
  snout.scale.set(1, 0.72, 1.2);
  head.add(snout);
  const nose = new THREE.Mesh(sphGeo(0.024, 12, 10), mat(0x292524, 0.58));
  nose.position.set(0, -0.014, isDog ? 0.159 : 0.108);
  head.add(nose);

  const eyeGeo = sphGeo(0.012, 10, 8);
  for (const side of [-1, 1]) {
    const eye = new THREE.Mesh(eyeGeo, mat(0x211d1a, 0.5));
    eye.position.set(side * (isDog ? 0.055 : 0.042), 0.024, isDog ? 0.078 : 0.067);
    head.add(eye);
  }

  if (isDog) {
    const earGeo = sphGeo(0.052, 14, 10);
    for (const side of [-1, 1]) {
      const ear = new THREE.Mesh(earGeo, mat(color, 0.88));
      ear.position.set(side * 0.085, 0.055, -0.005);
      ear.scale.set(0.7, 1.5, 0.55);
      ear.rotation.z = side * -0.22;
      head.add(ear);
    }
  } else {
    const earGeo = coneGeo(0.058, 0.17, 12);
    for (const side of [-1, 1]) {
      const ear = new THREE.Mesh(earGeo, mat(color, 0.86));
      ear.position.set(side * 0.057, 0.105, -0.012);
      ear.rotation.z = side * -0.18;
      head.add(ear);
    }
  }

  const collar = new THREE.Mesh(cylGeo(0.09, 0.09, 0.045, 18), mat(isDog ? 0xdc2626 : 0x2563eb, 0.49));
  collar.position.set(0, bodyY + 0.055, isDog ? 0.16 : 0.12);
  collar.rotation.x = Math.PI / 2;
  group.add(collar);

  const tail = new THREE.Group();
  tail.position.set(0, bodyY + 0.05, isDog ? -0.24 : -0.18);
  const tailMesh = new THREE.Mesh(cylGeo(0.025, 0.016, isDog ? 0.23 : 0.25, 10, 2), mat(color, 0.86));
  tailMesh.position.set(0, 0.09, -0.05);
  tailMesh.rotation.x = -0.6;
  tail.add(tailMesh);
  group.add(tail);

  const legGeo = cylGeo(0.034, 0.026, isDog ? 0.24 : 0.16, 10, 2);
  const legOffsets = isDog
    ? [[-0.07, 0.16], [0.07, 0.16], [-0.07, -0.16], [0.07, -0.16]]
    : [[-0.05, 0.12], [0.05, 0.12], [-0.05, -0.12], [0.05, -0.12]];

  const legs = legOffsets.map(([lx, lz]) => {
    const pivot = new THREE.Group();
    pivot.position.set(lx, bodyY - 0.05, lz);
    const mesh = new THREE.Mesh(legGeo, mat(color, 0.86));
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

// The scene manager disposes mesh resources on scene changes. Drop the shared
// references at the same boundary so a fresh scene never reuses disposed assets.
export function clearCharacterCaches() {
  geoCache.clear();
  matCache.clear();
}
