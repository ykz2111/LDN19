// Authentic London street furniture & heritage vernacular prototypes:
//  - STREET-02 · Royal Mail Type K pillar post box
//  - STREET-03 · TfL-style bus shelter
//  - STREET-04 · Sir Giles Gilbert Scott K6 Red Telephone Kiosk (1935 Jubilee crown & domed roof)
//  - STREET-05 · City of Westminster / Borough cast-iron fluted heritage bollard with gilded bands
//  - STREET-06 · London OpenReach / BT green street PCP utility cabinet on concrete plinth
//  - STREET-07 · Santander Cycles red docking terminal & docked bikes
//  - STREET-08 · Cast-iron manhole / Thames Water / GPO inspection covers
// Instanced via the furniture & street batch systems so each prop family costs 1-2 draw calls.
import {
  revolve, roundedBox, box, buildGroup, cleanMesh, smoothShade,
  BEVEL, SMOOTH, translate, toGeometry
} from './procedural-mesh.js';
import * as THREE from 'three';

function flattenGroupToSingleGeometry(group) {
  const merged = new THREE.BufferGeometry();
  const positions = [], normals = [], uvs = [], colors = [];
  const tmpPos = new THREE.Vector3(), tmpNrm = new THREE.Vector3();
  const normalMat = new THREE.Matrix3();
  group.updateMatrixWorld(true);
  group.traverse(child => {
    if (!child.isMesh) return;
    const geo = child.geometry;
    const pos = geo.attributes.position;
    const nrm = geo.attributes.normal;
    const uv = geo.attributes.uv;
    const col = child.material?.color ?? new THREE.Color(0xffffff);
    normalMat.getNormalMatrix(child.matrixWorld);
    const idx = geo.index ? geo.index.array : null;
    const count = idx ? idx.length : pos.count;
    for (let k = 0; k < count; k++) {
      const i = idx ? idx[k] : k;
      tmpPos.fromBufferAttribute(pos, i).applyMatrix4(child.matrixWorld);
      tmpNrm.fromBufferAttribute(nrm, i).applyNormalMatrix(normalMat).normalize();
      positions.push(tmpPos.x, tmpPos.y, tmpPos.z);
      normals.push(tmpNrm.x, tmpNrm.y, tmpNrm.z);
      uvs.push(uv ? uv.getX(i) : 0, uv ? uv.getY(i) : 0);
      colors.push(col.r, col.g, col.b);
    }
  });
  merged.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  merged.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  merged.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  merged.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  merged.computeBoundingSphere();
  return merged;
}

// ── STREET-02 · Pillar post box ──────────────────────────────────────────
// Type K cylindrical pillar box: 1.50 m tall, 0.51 m body diameter.
// Vertex-coloured so black plinth, white collection plate, gold EIIR cipher & red cylinder batch into 1 draw call.
const postBoxCache = { geometry: null, material: null };

export function postBoxPrototype() {
  if (postBoxCache.geometry) return postBoxCache;

  const materials = {
    red: new THREE.MeshStandardMaterial({ color: 0xc8102e, roughness: .52, metalness: .08 }),
    black: new THREE.MeshStandardMaterial({ color: 0x181a1d, roughness: .78, metalness: .06 }),
    gold: new THREE.MeshStandardMaterial({ color: 0xd9b04c, roughness: .36, metalness: .52 }),
    white: new THREE.MeshStandardMaterial({ color: 0xf2f0e6, roughness: .55, metalness: .02 })
  };

  const bodyProfile = [
    [0, 0], [.280, 0], [.280, .04], [.265, .06],
    [.255, .16], [.255, 1.24], [.262, 1.28], [.270, 1.32],
    [.260, 1.38], [.220, 1.44], [.140, 1.48], [0, 1.50],
  ];
  const body = revolve(bodyProfile, 24, { smooth: 42 });

  const plinthProfile = [
    [.255, -.005], [.286, -.005], [.286, .06], [.266, .06],
    [.266, .18], [.255, .18],
  ];
  const plinth = revolve(plinthProfile, 24, { smooth: 40, capStart: false, capEnd: false });

  const bandProfile = [[.256, 1.26], [.265, 1.26], [.265, 1.30], [.256, 1.30]];
  const band = revolve(bandProfile, 24, { smooth: 40, capStart: false, capEnd: false });

  // Posting aperture hood, recessed black throat, collection times card & royal cipher
  const guard = roundedBox([-.125, .248, 1.19, .125, .276, 1.225], BEVEL.hardware, 1);
  const slot = box(-.105, .245, 1.135, .105, .266, 1.185);
  const plate = roundedBox([-.082, .248, .82, .082, .264, 1.02], BEVEL.hardware, 1);
  const cipher = roundedBox([-.055, .248, .56, .055, .266, .70], BEVEL.hardware, 1);

  const group = buildGroup({
    red: [body, guard],
    black: [plinth, band, slot],
    white: [plate],
    gold: [cipher]
  }, materials, { name: 'postbox' });

  postBoxCache.geometry = flattenGroupToSingleGeometry(group);
  postBoxCache.material = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.54,
    metalness: 0.10,
    name: 'royal-mail-postbox'
  });
  return postBoxCache;
}

// ── STREET-03 · Bus shelter ──────────────────────────────────────────────
// ── STREET-03 · TfL Bus shelter ──────────────────────────────────────────
// Cantilevered curved-roof London bus shelter with cast base shoes, roof ribs,
// rear/side windbreak frames, illuminated timetable Adshel totem, slatted bench
// with armrests, and a TfL bus stop flag pole with red roundel.
const shelterCache = { geometry: null, material: null };

export function busShelterPrototype() {
  if (shelterCache.geometry) return shelterCache;

  const mats = {
    frame: new THREE.MeshStandardMaterial({ color: 0x252a34, roughness: .40, metalness: .68 }),
    roof: new THREE.MeshStandardMaterial({ color: 0x6b7c8a, roughness: .22, metalness: .28 }),
    glass: new THREE.MeshStandardMaterial({ color: 0x3b4d59, roughness: .14, metalness: .20 }),
    panel: new THREE.MeshStandardMaterial({ color: 0xf4efe2, roughness: .35, metalness: .04 }),
    red: new THREE.MeshStandardMaterial({ color: 0xc8102e, roughness: .42, metalness: .12 }),
    timber: new THREE.MeshStandardMaterial({ color: 0x6d4c32, roughness: .68, metalness: .04 })
  };

  const frameParts = [];
  const roofParts = [];
  const glassParts = [];
  const panelParts = [];
  const redParts = [];
  const timberParts = [];

  // Rear main columns + cast-iron base shoes
  for (const z of [-2.05, -0.68, 0.68, 1.85]) {
    frameParts.push(roundedBox([-0.64, z - 0.045, 0.0, -0.54, z + 0.045, 2.46], BEVEL.hardware, 1));
    frameParts.push(roundedBox([-0.68, z - 0.08, 0.0, -0.50, z + 0.08, 0.06], BEVEL.hardware, 1));
  }
  // Front-end Adshel totem frame (right end) & left windbreak post
  frameParts.push(roundedBox([-0.64, -2.12, 0.0, 0.54, -2.02, 2.44], BEVEL.hardware, 1));
  frameParts.push(roundedBox([-0.64, 1.72, 0.0, 0.58, 2.16, 2.46], BEVEL.panel, 1));
  // Illuminated Adshel timetable faces (front & back of right-end totem)
  panelParts.push(roundedBox([-0.54, 1.70, 0.34, 0.48, 1.73, 2.12], BEVEL.hardware, 1));
  panelParts.push(roundedBox([-0.54, 2.15, 0.34, 0.48, 2.18, 2.12], BEVEL.hardware, 1));
  redParts.push(roundedBox([-0.55, 1.69, 2.12, 0.49, 2.19, 2.34], BEVEL.hardware, 1));

  // Rear & side glazing rails + toughened glass infill
  for (const z of [-1.36, 0.0, 1.26]) {
    frameParts.push(roundedBox([-0.61, z - 0.66, 0.14, -0.57, z + 0.66, 0.19], BEVEL.hardware, 1));
    frameParts.push(roundedBox([-0.61, z - 0.66, 2.28, -0.57, z + 0.66, 2.34], BEVEL.hardware, 1));
    glassParts.push(box(-0.60, z - 0.63, 0.20, -0.58, z + 0.63, 2.27));
  }
  glassParts.push(box(-0.52, -2.08, 0.20, 0.48, -2.06, 2.27));

  // Cantilevered roof ribs, front gutter fascia & curved polycarbonate canopy
  for (const z of [-2.05, -0.68, 0.68, 1.85]) {
    frameParts.push(roundedBox([-0.66, z - 0.035, 2.42, 0.68, z + 0.035, 2.52], BEVEL.hardware, 1));
  }
  frameParts.push(roundedBox([0.62, -2.18, 2.39, 0.72, 2.22, 2.49], BEVEL.hardware, 1));
  frameParts.push(roundedBox([-0.72, -2.18, 2.44, -0.62, 2.22, 2.53], BEVEL.hardware, 1));
  roofParts.push(roundedBox([-0.66, -2.16, 2.49, 0.66, 2.20, 2.55], BEVEL.panel, 1));

  // Slatted timber/steel bench with 3 armrests
  for (const z of [-1.52, -0.30, 0.92]) {
    frameParts.push(roundedBox([-0.52, z - 0.025, 0.0, -0.44, z + 0.025, 0.45], BEVEL.hardware, 1));
    frameParts.push(roundedBox([-0.50, z - 0.025, 0.42, -0.14, z + 0.025, 0.62], BEVEL.hardware, 1));
  }
  for (const x of [-0.46, -0.34, -0.22]) {
    timberParts.push(roundedBox([x - 0.04, -1.62, 0.43, x + 0.04, 1.02, 0.47], BEVEL.hardware, 1));
  }

  // TfL bus stop flag pole & roundel
  frameParts.push(roundedBox([0.48, 2.32, 0.0, 0.56, 2.40, 2.95], BEVEL.hardware, 1));
  panelParts.push(roundedBox([0.44, 2.26, 2.48, 0.60, 2.66, 2.92], BEVEL.hardware, 1));
  redParts.push(roundedBox([0.43, 2.34, 2.60, 0.61, 2.58, 2.84], BEVEL.hardware, 1));

  const group = buildGroup({
    frame: frameParts,
    roof: roofParts,
    glass: glassParts,
    panel: panelParts,
    red: redParts,
    timber: timberParts
  }, mats, { name: 'bus-shelter' });
  shelterCache.geometry = flattenGroupToSingleGeometry(group);
  shelterCache.material = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.40,
    metalness: 0.46,
    name: 'tfl-bus-shelter'
  });
  return shelterCache;
}

// ── STREET-04 · K6 Red Telephone Box (Sir Giles Gilbert Scott, 1935) ─────
// 0.91 m square footprint, 2.52 m tall, cast-iron Post Office Red shell,
// 8x3 glazing transom bars, illuminated "TELEPHONE" opalescent fascia on 4 sides,
// Tudor crown ventilators, and domed segmental roof.
const k6Cache = { shellGeo: null, shellMat: null, glassGeo: null, glassMat: null };

export function phoneBoxPrototype() {
  if (k6Cache.shellGeo) return k6Cache;

  const mats = {
    red: new THREE.MeshStandardMaterial({ color: 0xc8102e, roughness: 0.46, metalness: 0.14 }),
    plinth: new THREE.MeshStandardMaterial({ color: 0x1e2024, roughness: 0.82, metalness: 0.08 }),
    signBg: new THREE.MeshStandardMaterial({ color: 0xf4f1e6, roughness: 0.35, metalness: 0.02 }),
    gold: new THREE.MeshStandardMaterial({ color: 0xd9b04c, roughness: 0.38, metalness: 0.55 }),
    interior: new THREE.MeshStandardMaterial({ color: 0x2c3035, roughness: 0.75, metalness: 0.2 })
  };

  const redParts = [];
  const plinthParts = [];
  const signParts = [];
  const goldParts = [];
  const interiorParts = [];
  const glassParts = [];

  const hw = 0.455;
  // Concrete/cast-iron base plinth (0..0.10 m)
  plinthParts.push(roundedBox([-hw - .02, -hw - .02, 0, hw + .02, hw + .02, .09], BEVEL.panel, 1));
  // Corner piers (4 cast-iron corner columns from 0.09..2.12 m)
  const pw = 0.078;
  for (const sx of [-1, 1]) {
    for (const sy of [-1, 1]) {
      redParts.push(roundedBox([
        sx > 0 ? hw - pw : -hw,
        sy > 0 ? hw - pw : -hw,
        0.09,
        sx > 0 ? hw : -hw + pw,
        sy > 0 ? hw : -hw + pw,
        2.12
      ], BEVEL.hardware, 1));
    }
  }
  // Solid lower kick panels (0.09..0.44 m) on all 4 faces + solid rear spine wall
  for (const side of [-1, 1]) {
    redParts.push(roundedBox([-hw + pw, side * (hw - .035), .09, hw - pw, side * hw, .44], BEVEL.hardware, 1));
    redParts.push(roundedBox([side * (hw - .035), -hw + pw, .09, side * hw, hw - pw, .44], BEVEL.hardware, 1));
  }
  // Solid rear backplate (-y face) with interior backboard & coin box
  redParts.push(roundedBox([-hw + pw, -hw, .44, hw - pw, -hw + .04, 1.94], BEVEL.hardware, 1));
  interiorParts.push(roundedBox([-.22, -hw + .04, .92, .22, -hw + .14, 1.54], BEVEL.hardware, 1));
  goldParts.push(roundedBox([.24, hw - .01, 1.02, .27, hw + .022, 1.24], BEVEL.hardware, 1)); // brass door pull

  // Characteristic Scott horizontal wider sight-bars & two thin vertical glazing muntins on 3 glazed sides (+y front, +-x sides)
  const barHeights = [0.64, 0.85, 1.06, 1.27, 1.48, 1.69, 1.90];
  for (const hz of barHeights) {
    // Front (+y)
    redParts.push(box(-hw + pw, hw - .026, hz - .012, hw - pw, hw - .004, hz + .012));
    // Left & Right (+-x)
    for (const sx of [-1, 1]) {
      redParts.push(box(sx * (hw - .026), -hw + pw, hz - .012, sx * (hw - .004), hw - pw, hz + .012));
    }
  }
  for (const off of [-0.14, 0.14]) {
    // Front vertical bars
    redParts.push(box(off - .008, hw - .024, .44, off + .008, hw - .006, 1.94));
    // Side vertical bars
    for (const sx of [-1, 1]) {
      redParts.push(box(sx * (hw - .024), off - .008, .44, sx * (hw - .006), off + .008, 1.94));
    }
  }

  // Glazing panes on front and two sides
  glassParts.push(box(-hw + pw, hw - .022, .44, hw - pw, hw - .012, 1.94));
  for (const sx of [-1, 1]) {
    glassParts.push(box(sx * (hw - .022), -hw + pw, .44, sx * (hw - .012), hw - pw, 1.94));
  }

  // Entablature frieze & TELEPHONE opalescent white panels + Tudor crown medallions (1.94..2.28 m)
  redParts.push(roundedBox([-hw - .018, -hw - .018, 1.94, hw + .018, hw + .018, 2.28], BEVEL.panel, 1));
  for (const s of [-1, 1]) {
    signParts.push(box(-0.31, s * (hw + .012), 2.00, 0.31, s * (hw + .024), 2.13));
    signParts.push(box(s * (hw + .012), -0.31, 2.00, s * (hw + .024), 0.31, 2.13));
    // Gilded Tudor Crown relief above each TELEPHONE transom
    goldParts.push(roundedBox([-0.065, s * (hw + .014), 2.165, 0.065, s * (hw + .026), 2.235], BEVEL.hardware, 1));
    goldParts.push(roundedBox([s * (hw + .014), -0.065, 2.165, s * (hw + .026), 0.065, 2.235], BEVEL.hardware, 1));
  }

  // Domed segmental K6 roof pediments & central shallow dome (2.28..2.52 m)
  redParts.push(roundedBox([-hw - .026, -hw - .026, 2.28, hw + .026, hw + .026, 2.34], BEVEL.panel, 1));
  const dome = revolve([
    [0, 2.33], [.46, 2.33], [.43, 2.40], [.34, 2.46], [.20, 2.50], [0, 2.52]
  ], 24, { smooth: 42 });
  redParts.push(dome);

  const shellGroup = buildGroup({
    red: redParts,
    plinth: plinthParts,
    signBg: signParts,
    gold: goldParts,
    interior: interiorParts
  }, mats, { name: 'k6-phone-box-shell' });

  const glassGroup = buildGroup({
    glass: glassParts
  }, { glass: mats.signBg }, { name: 'k6-phone-box-glass' });

  k6Cache.shellGeo = flattenGroupToSingleGeometry(shellGroup);
  k6Cache.shellMat = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.46,
    metalness: 0.14,
    name: 'k6-phone-box'
  });
  k6Cache.glassGeo = flattenGroupToSingleGeometry(glassGroup);
  k6Cache.glassMat = new THREE.MeshPhysicalMaterial({
    color: 0x8aa8b8,
    roughness: 0.12,
    metalness: 0.1,
    transparent: true,
    opacity: 0.36,
    side: THREE.DoubleSide,
    depthWrite: false,
    name: 'k6-phone-glass'
  });
  return k6Cache;
}

// ── STREET-05 · City of Westminster Cast-Iron Heritage Bollard ───────────
// Black painted cast-iron canon-style fluted bollard with white/gold visibility neck ring (1.04 m tall).
const heritageBollardCache = { geometry: null, material: null };

export function westminsterBollardPrototype() {
  if (heritageBollardCache.geometry) return heritageBollardCache;

  const mats = {
    iron: new THREE.MeshStandardMaterial({ color: 0x1a1e22, roughness: 0.48, metalness: 0.42 }),
    band: new THREE.MeshStandardMaterial({ color: 0xf2efe6, roughness: 0.40, metalness: 0.08 }),
    gold: new THREE.MeshStandardMaterial({ color: 0xd4ac4b, roughness: 0.34, metalness: 0.62 })
  };
  const body = revolve([
    [0, 0], [.145, 0], [.145, .05], [.122, .09], [.118, .18],
    [.096, .24], [.084, .74], [.104, .78], [.086, .82],
    [.082, .91], [.098, .95], [.082, 1.00], [.045, 1.035], [0, 1.045]
  ], 20, { smooth: 42 });
  const whiteBand = revolve([
    [.084, .825], [.088, .825], [.088, .905], [.084, .905]
  ], 20, { smooth: 40, capStart: false, capEnd: false });
  const goldRing = revolve([
    [.097, .942], [.102, .942], [.102, .958], [.097, .958]
  ], 20, { smooth: 40, capStart: false, capEnd: false });

  const grp = buildGroup({ iron: [body], band: [whiteBand], gold: [goldRing] }, mats, { name: 'westminster-bollard' });
  heritageBollardCache.geometry = flattenGroupToSingleGeometry(grp);
  heritageBollardCache.material = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.46,
    metalness: 0.36,
    name: 'westminster-bollard'
  });
  return heritageBollardCache;
}

// ── STREET-06 · London BT / OpenReach Green PCP Telecom Cabinet ──────────
// The unmistakable dark-brooklands-green cast-steel roadside cabinet on a weathered concrete kerb plinth.
const telecomCabinetCache = { geometry: null, material: null };

export function telecomCabinetPrototype() {
  if (telecomCabinetCache.geometry) return telecomCabinetCache;

  const mats = {
    green: new THREE.MeshStandardMaterial({ color: 0x1e4631, roughness: 0.56, metalness: 0.24 }),
    darkGreen: new THREE.MeshStandardMaterial({ color: 0x143222, roughness: 0.64, metalness: 0.28 }),
    plinth: new THREE.MeshStandardMaterial({ color: 0x8d8b84, roughness: 0.90, metalness: 0.02 }),
    steel: new THREE.MeshStandardMaterial({ color: 0x9aa2a8, roughness: 0.38, metalness: 0.68 })
  };

  const plinth = roundedBox([-.64, -.24, 0, .64, .24, .11], BEVEL.panel, 1);
  const body = roundedBox([-.60, -.21, .11, .60, .21, 1.34], BEVEL.panel, 1);
  const roof = roundedBox([-.625, -.23, 1.34, .625, .23, 1.40], BEVEL.panel, 1);
  // Twin recessed door seams & ventilation louvre strips + chrome T-locks
  const doorL = roundedBox([-.55, .202, .18, -.02, .218, 1.26], BEVEL.hardware, 1);
  const doorR = roundedBox([.02, .202, .18, .55, .218, 1.26], BEVEL.hardware, 1);
  const louvreTop = box(-.50, .212, 1.14, .50, .222, 1.21);
  const louvreBot = box(-.50, .212, .22, .50, .222, .29);
  const lockL = box(-.07, .214, .70, -.04, .226, .76);
  const lockR = box(.04, .214, .70, .07, .226, .76);

  const grp = buildGroup({
    plinth: [plinth],
    green: [body, roof, doorL, doorR],
    darkGreen: [louvreTop, louvreBot],
    steel: [lockL, lockR]
  }, mats, { name: 'telecom-cabinet' });

  telecomCabinetCache.geometry = flattenGroupToSingleGeometry(grp);
  telecomCabinetCache.material = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.58,
    metalness: 0.22,
    name: 'london-telecom-cabinet'
  });
  return telecomCabinetCache;
}

// ── STREET-07 · Santander Cycles Docking Row & Terminal Totem ────────────
// Iconic TfL Santander red cycle hire terminal totem + 4 angled silver/red docking bollards.
const cycleDockCache = { geometry: null, material: null };

export function santanderDockPrototype() {
  if (cycleDockCache.geometry) return cycleDockCache;

  const mats = {
    red: new THREE.MeshStandardMaterial({ color: 0xdc241f, roughness: 0.44, metalness: 0.16 }),
    dark: new THREE.MeshStandardMaterial({ color: 0x222830, roughness: 0.52, metalness: 0.45 }),
    silver: new THREE.MeshStandardMaterial({ color: 0xc2cad0, roughness: 0.34, metalness: 0.72 }),
    screen: new THREE.MeshStandardMaterial({ color: 0x7ec4e6, roughness: 0.22, metalness: 0.1 }),
    rubber: new THREE.MeshStandardMaterial({ color: 0x17191c, roughness: 0.88, metalness: 0.04 })
  };

  const redParts = [];
  const darkParts = [];
  const silverParts = [];
  const screenParts = [];
  const rubberParts = [];

  // Payment terminal kiosk monolith at z = -2.2 m (in Z-up: y = -2.2)
  darkParts.push(roundedBox([-.19, -2.35, 0, .19, -2.05, 1.38], BEVEL.panel, 1));
  redParts.push(roundedBox([-.20, -2.36, 1.38, .20, -2.04, 2.08], BEVEL.panel, 1));
  screenParts.push(box(.185, -2.29, 1.10, .202, -2.11, 1.30));

  // 4 Docking posts along y = -1.2, -0.3, +0.6, +1.5 + 3 docked Santander red bicycles
  const dockYs = [-1.2, -0.3, 0.6, 1.5];
  dockYs.forEach((dy, idx) => {
    silverParts.push(roundedBox([-.09, dy - .09, 0, .09, dy + .09, .78], BEVEL.hardware, 1));
    darkParts.push(roundedBox([-.10, dy - .10, .78, .10, dy + .10, .86], BEVEL.hardware, 1));
    if (idx !== 2) {
      // Docked Santander red step-through frame & wheels extending in +x
      const tyreF = toGeometry(cleanMesh(revolve([[.24, -.024], [.31, -.024], [.31, .024], [.24, .024]], 18, { smooth: 38 })));
      void tyreF;
      rubberParts.push(roundedBox([.22, dy - .025, .02, .82, dy + .025, .62], BEVEL.hardware, 1));
      rubberParts.push(roundedBox([1.16, dy - .025, .02, 1.76, dy + .025, .62], BEVEL.hardware, 1));
      redParts.push(roundedBox([.48, dy - .03, .30, 1.38, dy + .03, .46], BEVEL.hardware, 1));
      redParts.push(roundedBox([.36, dy - .06, .34, .68, dy + .06, .52], BEVEL.hardware, 1)); // red rear mudguard fairing
      silverParts.push(roundedBox([.50, dy - .018, .46, .55, dy + .018, .88], BEVEL.hardware, 1)); // handlebar stem
      darkParts.push(roundedBox([.46, dy - .24, .88, .58, dy + .24, .92], BEVEL.hardware, 1)); // handlebars
      darkParts.push(roundedBox([1.16, dy - .07, .74, 1.36, dy + .07, .80], BEVEL.hardware, 1)); // saddle
    }
  });

  const grp = buildGroup({
    red: redParts,
    dark: darkParts,
    silver: silverParts,
    screen: screenParts,
    rubber: rubberParts
  }, mats, { name: 'santander-cycle-dock' });

  cycleDockCache.geometry = flattenGroupToSingleGeometry(grp);
  cycleDockCache.material = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.48,
    metalness: 0.30,
    name: 'santander-cycle-dock'
  });
  return cycleDockCache;
}

// ── Placement data ───────────────────────────────────────────────────────
export const POST_BOX_LOCATIONS = [
  { x: -18.5, s: 38, yaw: Math.PI / 2 },       // North End Road near station
  { x: -148, s: 168, yaw: 0 },                   // Albion Way near Felda
  { x: 14.2, s: 268, yaw: -Math.PI / 2 },        // Olympic Way near BOXPARK
  { x: 72, s: 472, yaw: Math.PI },                // Engineers Way
  { x: -30, s: 2586, yaw: Math.PI / 2 },          // Marylebone Road south pavement
];

export const BUS_SHELTER_LOCATIONS = [
  { x: -26, s: -14, yaw: Math.PI / 2 },          // Bridge Road westbound
  { x: 26, s: -14, yaw: -Math.PI / 2 },           // Bridge Road eastbound
  { x: -52, s: 2546, yaw: 0 },                    // Baker Street northbound
  { x: 24, s: 2589, yaw: Math.PI },               // Marylebone Road eastbound
];
