import { displayKit, finishes } from './mallDisplays.js';
import { canopyRib } from '../assets/meshes/city.js';
import * as T from 'three';
import { origin, gates, towers, trees, tiles, clocks, beltRate, podiumLights, podiumHeights } from './wharfPlan.js';
import { stepsPerLane, treadPitch, treadOffset, treadTop, handrail, railOffset, railSegments, advanceEscalators } from './wharfEscalator.js';
import {
  streetTreePrototypes,
  shrubPrototypes,
  createFoliageMaterial,
  createBlossomMaterial,
  createBarkMaterial,
  createShrubBarkMaterial,
  bindSeasonalTurfShader
} from './vegetation.js';
import { metricBoxes, groundContacts } from './surfaceBoxes.js';
import { KitMeshWriter, emitCompiledArchitecture } from './proceduralArchitecture.js';
import { roomUV } from './windowRooms.js';
import { WATER_PRESETS, createWaterMaterial, createPlanarReflector } from './waterOptics.js';
import { createCellStreamer } from './districtCells.js';
import { createHeroProp, heroTemplate } from './heroProps.js';
import { registerWorldSpeakers } from './venueMusic.js';

const CLOCK_ZONES = [
  { city: 'LONDON', offsetHours: 0 },
  { city: 'NEW YORK', offsetHours: -5 },
  { city: 'FRANKFURT', offsetHours: 1 },
  { city: 'HONG KONG', offsetHours: 8 },
  { city: 'TOKYO', offsetHours: 9 },
  { city: 'SYDNEY', offsetHours: 11 }
];

// Build tessellated North & South Dock water surfaces in local estate coords
// (Three.js z = -localS) at y = waterY with exact shore/quay distance per vertex.
function buildDockWaterGeometry(waterY = -0.88) {
  const positions = [];
  const normals = [];
  const shoreDist = [];
  const indices = [];

  function addBasin(x0, x1, s0, s1, nx, nz, bridgeCut = null) {
    const base = positions.length / 3;
    // In local Three.js space z = -s, so z0 = -s1 < z1 = -s0.
    const zMin = -s1;
    const zMax = -s0;
    for (let j = 0; j <= nz; j++) {
      const v = j / nz;
      const z = zMin + (zMax - zMin) * v;
      for (let i = 0; i <= nx; i++) {
        const u = i / nx;
        const x = x0 + (x1 - x0) * u;
        let d = Math.min(z - zMin, zMax - z, x - x0, x1 - x);
        if (bridgeCut) {
          // West India Quay footbridge pier footprint narrows shore clearance cleanly.
          const bx = Math.max(0, Math.abs(x - bridgeCut.x) - bridgeCut.halfW);
          d = Math.min(d, Math.max(0.15, bx));
        }
        positions.push(x, waterY, z);
        normals.push(0, 1, 0);
        shoreDist.push(Math.max(0, d));
      }
    }
    const stride = nx + 1;
    for (let j = 0; j < nz; j++) {
      for (let i = 0; i < nx; i++) {
        const a = base + j * stride + i;
        const b = a + 1;
        const c = a + stride;
        const d = c + 1;
        // Front face points +Y: (a -> c) x (a -> b) = (+Z) x (+X) = +Y.
        indices.push(a, c, b, b, c, d);
      }
    }
  }

  // North Dock: local s = -134..-110 (24 m wide), bridged at x = 105..115
  addBasin(-215, 215, -134, -110, 64, 12, { x: 110, halfW: 5.2 });
  // South Dock: local s = 113..161 (48 m wide)
  addBasin(-215, 215, 113, 161, 64, 16, null);

  const geo = new T.BufferGeometry();
  geo.setAttribute('position', new T.Float32BufferAttribute(positions, 3));
  geo.setAttribute('normal', new T.Float32BufferAttribute(normals, 3));
  geo.setAttribute('aShoreDist', new T.Float32BufferAttribute(shoreDist, 1));
  geo.setIndex(indices);
  geo.computeBoundingSphere();
  return geo;
}

function makeClockDialTexture(city) {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const g = c.getContext('2d');
  g.fillStyle = '#f8f4e8';
  g.fillRect(0, 0, 512, 512);
  const cx = 256, cy = 256;
  // Subtle recessed dial vignette (safe in headless Node canvas mocks)
  const grad = g.createRadialGradient?.(cx, cy, 40, cx, cy, 248);
  if (grad?.addColorStop) {
    grad.addColorStop(0, '#fffdf5');
    grad.addColorStop(0.84, '#f0eadb');
    grad.addColorStop(1, '#d2cab8');
    g.fillStyle = grad;
  } else {
    g.fillStyle = '#f6f1e4';
  }
  g.beginPath();
  g.arc(cx, cy, 248, 0, Math.PI * 2);
  g.fill();
  // Outer chapter ring & 60 minute ticks + 12 bold hour batons
  g.strokeStyle = '#18242e';
  g.lineWidth = 4;
  g.beginPath();
  g.arc(cx, cy, 224, 0, Math.PI * 2);
  g.stroke();
  for (let i = 0; i < 60; i++) {
    const a = (i / 60) * Math.PI * 2 - Math.PI / 2;
    const hour = i % 5 === 0;
    const major = i % 15 === 0;
    const r0 = major ? 174 : hour ? 184 : 206;
    const r1 = 220;
    g.strokeStyle = hour ? '#121b24' : '#4a5560';
    g.lineWidth = major ? 11 : hour ? 7 : 3;
    g.beginPath();
    g.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0);
    g.lineTo(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1);
    g.stroke();
  }
  g.fillStyle = '#253442';
  g.font = 'bold 28px sans-serif';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText(city, cx, cy - 86);
  g.fillStyle = '#5c6975';
  g.font = 'bold 17px sans-serif';
  g.fillText('REUTERS PLAZA', cx, cy + 104);
  const tex = new T.CanvasTexture(c);
  tex.colorSpace = T.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function makeLaneIndicatorTexture(allow) {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const g = c.getContext('2d');
  g.fillStyle = '#111922';
  g.fillRect(0, 0, 128, 128);
  g.fillStyle = allow ? '#1fc468' : '#d82b34';
  g.beginPath();
  g.arc(64, 64, 48, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = '#ffffff';
  if (allow) {
    g.beginPath();
    g.moveTo(64, 92);
    g.lineTo(36, 56);
    g.lineTo(52, 56);
    g.lineTo(52, 34);
    g.lineTo(76, 34);
    g.lineTo(76, 56);
    g.lineTo(92, 56);
    g.closePath();
    g.fill();
  } else {
    g.fillRect(32, 54, 64, 20);
  }
  const tex = new T.CanvasTexture(c);
  tex.colorSpace = T.SRGBColorSpace;
  return tex;
}

export function buildWharf(surfaces = null, renderer = null) {
  const S = surfaces?.materials ?? {};
  const group = new T.Group();
  const blocks = [];
  const structure = [];
  const lights = [];
  // Use one atlas batch for the whole skyline. A pane faces outward along
  // (nx,nz); the horizontal tangent and vertical axis preserve its winding.
  const towerWindows = new KitMeshWriter();
  function officeRow(x, z, nx, nz, span, step, y, floorStep, seed) {
    const edge = span * .46, bays = Math.floor(2 * edge / step);
    for (let b = 0; b < bays; b++) {
      // Occupancy is shared by small suites rather than alternating every bay.
      const suite = Math.imul(seed + Math.floor((b + (seed & 1)) / 3), 0x9e3779b1) >>> 24;
      if (suite > 101 || (seed + b * 7) % 13 === 0) continue;
      const u = -edge + (b + .5) * step;
      const corner = (side, up) => {
        const t = u + side * (step * .5 - .19);
        return [x + nz*t + nx*.052, y + up*floorStep*.28, z - nx*t + nz*.052];
      };
      towerWindows.appendQuad('window-warm', [corner(-1,-1),corner(1,-1),corner(1,1),corner(-1,1)],
        [1,1,1], roomUV(seed * 31 + b, true));
    }
  }
  const streetPaving = [];
  const mallPaving = [];
  const contactRings = [];
  const details = new T.Group();
  const architecture = new T.Group();
  const streamedRoot = new T.Group();
  let towerWindowBatch = null;

  group.name = 'Canary Wharf';
  details.name = 'Canary Wharf sculpted detail';
  architecture.name = 'Canary Wharf architectural lobbies';
  streamedRoot.name = 'Canary Wharf streamed cells';
  group.add(details, architecture, streamedRoot);
  group.position.z = -origin;

  const steel = 0x465964;
  const silver = 0xb6c4ca;
  const glass = 0x39647b;
  const stone = 0xbcb7aa;
  const gold = 0xffdb94;

  function box(x, y, z, w, h, d, color, lit = false) {
    (lit ? lights : blocks).push([x, y, -z, w, h, d, color]);
  }
  // One opaque caster batch for towers, lift shafts, and warehouse cores (<= 64).
  function structuralBox(x, y, z, w, h, d, color) {
    structure.push([x, y, -z, w, h, d, color]);
  }
  function pavingBox(list, x, y, z, w, h, d, color) {
    list.push([new T.Matrix4().makeScale(w, h, d).setPosition(x, y, -z), color]);
  }
  function addContactRect(cx, cz, w, d) {
    const hw = w * 0.5, hd = d * 0.5;
    contactRings.push([
      [cx - hw, cz - hd],
      [cx + hw, cz - hd],
      [cx + hw, cz + hd],
      [cx - hw, cz + hd]
    ]);
  }

  const signCache = new Map();
  function sign(text, x, y, z, w, back = false, opts = {}) {
    const bg = opts.bg ?? '#102842';
    const fg = opts.fg ?? '#fff6df';
    const key = `${text}|${bg}|${fg}`;
    let matSign = signCache.get(key);
    if (!matSign) {
      const c = document.createElement('canvas');
      c.width = 768;
      c.height = 96;
      const ctx = c.getContext('2d');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, 768, 96);
      ctx.fillStyle = fg;
      ctx.font = 'bold 54px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(text, 384, 67, 732);
      const map = new T.CanvasTexture(c);
      map.colorSpace = T.SRGBColorSpace;
      map.anisotropy = 4;
      matSign = new T.MeshBasicMaterial({ map });
      signCache.set(key, matSign);
    }
    const meshObj = new T.Mesh(new T.PlaneGeometry(w, w / 8), matSign);
    meshObj.position.set(x, y, -z);
    meshObj.rotation.y = back ? Math.PI : 0;
    group.add(meshObj);
    return meshObj;
  }

  const mat = (color, roughness = 0.65, metalness = 0, extra = {}) =>
    new T.MeshStandardMaterial({ color, roughness, metalness, ...extra });

  function mesh(geo, material, x, y, z, opts = {}) {
    const m = new T.Mesh(geo, material);
    m.position.set(x, y, -z);
    m.castShadow = opts.castShadow ?? true;
    m.receiveShadow = opts.receiveShadow ?? true;
    (opts.parent ?? details).add(m);
    return m;
  }

  // Batch repeated small parts into InstancedMeshes to keep Wharf draw calls tight.
  function createInstancedCollector(targetParent, namePrefix) {
    const buckets = new Map();
    const tmp = new T.Object3D();
    function add(geo, material, x, y, z, sx = 1, sy = 1, sz = 1, rx = 0, ry = 0, rz = 0, color = null, castShadow = true) {
      const key = `${geo.uuid}|${material.uuid}|${castShadow ? 1 : 0}`;
      let b = buckets.get(key);
      if (!b) buckets.set(key, b = { geo, material, castShadow, items: [] });
      tmp.position.set(x, y, -z);
      tmp.rotation.set(rx, ry, rz);
      tmp.scale.set(sx, sy, sz);
      tmp.updateMatrix();
      b.items.push([tmp.matrix.clone(), color != null ? new T.Color(color) : null]);
    }
    function flush() {
      let idx = 0;
      for (const b of buckets.values()) {
        const inst = new T.InstancedMesh(b.geo, b.material, b.items.length);
        inst.name = `${namePrefix}-${idx++}`;
        const hasColor = b.items.some(it => it[1] != null);
        b.items.forEach(([m, c], i) => {
          inst.setMatrixAt(i, m);
          if (hasColor) inst.setColorAt(i, c ?? new T.Color(0xffffff));
        });
        inst.instanceMatrix.setUsage(T.StaticDrawUsage);
        if (inst.instanceColor) inst.instanceColor.setUsage(T.StaticDrawUsage);
        inst.castShadow = b.castShadow;
        inst.receiveShadow = true;
        inst.computeBoundingSphere();
        targetParent.add(inst);
      }
      buckets.clear();
    }
    return { add, flush };
  }

  // Shared Wembley/London material library with distinct specular profiles.
  const pavingMaterial = S.paving ?? mat(0xffffff, 0.86);
  const mallPavingMaterial = S['honed-stone'] ?? S.granite ?? S.paving ?? mat(0xffffff, 0.44);
  const towerWindowMaterial = S['window-warm'] ?? new T.MeshBasicMaterial({ color: gold });
  const brushedSteel = mat(0xc2ced4, 0.24, 0.82, { envMapIntensity: 1.45, name: 'wharf-brushed-steel' });
  const darkAnodized = mat(0x28333b, 0.36, 0.72, { envMapIntensity: 1.15, name: 'wharf-anodized' });
  const rubberMat = mat(0x1b1e21, 0.72, 0.04, { name: 'wharf-rubber' });
  const safetyYellow = mat(0xeab92c, 0.42, 0.08, { name: 'wharf-safety-yellow' });
  const treadAlu = mat(0x3a434a, 0.46, 0.65, { name: 'wharf-tread-alu' });
  const quayWallMat = mat(0x50595c, 0.88, 0.04, { name: 'wharf-quay-wall' });
  const copingStoneMat = S.stone ?? mat(0xc6c1b4, 0.78, 0.02, { name: 'wharf-coping-stone' });
  const warmLedMat = new T.MeshBasicMaterial({ color: new T.Color(0xffe7bd).multiplyScalar(1.8), toneMapped: false });
  const coolLedMat = new T.MeshBasicMaterial({ color: 0xb8dbe2, toneMapped: false });
  const foyerLightMat = new T.MeshBasicMaterial({ color: 0xffe6b3, toneMapped: false });

  const tailorWarm = mat(0x6b4a32, 0.48, 0, { emissive: 0xffc98a, emissiveIntensity: 0.22 });
  const tailorFabric = mat(0x273b4a, 0.82);
  const mirror = mat(0x9fb5bd, 0.08, 0.75, { envMapIntensity: 1.2 });
  const floristWrap = mat(0xe7d9bd, 0.75, 0, { transparent: true, opacity: 0.58, side: T.DoubleSide, depthWrite: false });
  const wetStone = mat(0x53656b, 0.18, 0.08);
  const bronze = mat(0x65584b, 0.28, 0.80, { envMapIntensity: 1.3 });
  const warmMetal = mat(0xb9a77f, 0.24, 0.82, { envMapIntensity: 1.35 });
  const darkStone = mat(0x465451, 0.86);
  const leafMats = [0x526d42, 0x687a48, 0x77865a, 0x9a8b5a].map(c => mat(c, 0.82));
  const planterMat = mat(0xaaa79a, 0.74);
  const tactileMat = mat(0xc9a55c, 0.86, 0.02, { name: 'wharf-tactile' });
  const benchWood = mat(0x594534, 0.48);
  const benchFrame = mat(0x34434a, 0.32, 0.72);
  const bark = createBarkMaterial();
  const shrubBark = createShrubBarkMaterial();
  const blossomMat = createBlossomMaterial();
  const foliage = {
    palmate: createFoliageMaterial('palmate'),
    ovate: createFoliageMaterial('ovate')
  };
  const bushPrototypes = shrubPrototypes(4);

  // Shared small primitive geometries for instanced architectural hardware.
  const unitBoxGeo = new T.BoxGeometry(1, 1, 1);
  const unitCylGeo = new T.CylinderGeometry(1, 1, 1, 16);
  const taperCylGeo = new T.CylinderGeometry(0.75, 1, 1, 20);
  const smallRingGeo = new T.TorusGeometry(1, 0.16, 10, 28);
  const sphereGeo = new T.SphereGeometry(1, 14, 10);
  const grassBladeGeo = new T.ConeGeometry(0.14, 1.35, 6, 1);
  const grassBladeMat = bindSeasonalTurfShader(
    new T.MeshStandardMaterial({ color: 0xffffff, roughness: 0.74, name: 'wharf-planter-grass' }),
    { isBlades: true }
  );

  // ------------------------------------------------ 1. Botanical London Planes (replacing dodecahedra)
  const treePrototypes = streetTreePrototypes(8);
  const allTreeCoords = [
    [-144, 82], [-128, 83], [-112, 81], [-96, 84], [-82, 91], [-124, 105], [-100, 104], [-76, 104],
    [35, 87], [57, 88], [80, 88], [104, 88], [128, 88], [151, 87], [45, 101], [70, 102], [98, 102], [127, 101],
    ...trees
  ];
  const treeBuckets = new Map();
  const treeCollector = createInstancedCollector(details, 'WharfTreeGrilles');
  const treePose = new T.Object3D();
  for (const [x, z] of allTreeCoords) {
    if (Math.hypot(x, z - 50) < 20) continue;
    const variant = Math.abs(Math.round(x * 3 + z)) % treePrototypes.length;
    const proto = treePrototypes[variant];
    treePose.position.set(x, 0.04, -z);
    treePose.rotation.set(0, (x * 17 + z * 9) * 0.017, 0);
    treePose.scale.setScalar(0.88 + (Math.abs(Math.round(x + z)) % 6) * 0.036);
    treePose.updateMatrix();
    let list = treeBuckets.get(proto);
    if (!list) treeBuckets.set(proto, list = []);
    list.push(treePose.matrix.clone());
    // Flush cast-iron tree grille & ambient grounding ring
    treeCollector.add(unitBoxGeo, darkAnodized, x, 0.012, z, 2.1, 0.024, 2.1, 0, 0, 0, null, false);
    addContactRect(x, z, 2.1, 2.1);
  }
  treeCollector.flush();
  for (const [proto, matrices] of treeBuckets) {
    const pairs = [[proto.woodGeo, bark], [proto.leafGeo, foliage[proto.foliage]]];
    if (proto.blossomGeo) pairs.push([proto.blossomGeo, blossomMat]);
    for (const [geo, material] of pairs) {
      const batch = new T.InstancedMesh(geo, material, matrices.length);
      matrices.forEach((m, i) => batch.setMatrixAt(i, m));
      batch.instanceMatrix.setUsage(T.StaticDrawUsage);
      batch.castShadow = true;
      batch.receiveShadow = true;
      batch.computeBoundingSphere();
      details.add(batch);
    }
  }

  // ------------------------------------------------ 2. Public Sculpture & Cabot Square Inlays (batched)
  const plazaBatch = createInstancedCollector(details, 'WharfPlazaHardware');

  // Sculptural ribbon public art set cleanly east of the 6 Reuters Plaza clocks at (56, 36)
  mesh(new T.CylinderGeometry(3.9, 4.35, 0.48, 48, 1), darkStone, 56, 0.24, 36);
  const bronzeFoot = mesh(new T.TorusGeometry(3.45, 0.16, 12, 72), warmMetal, 56, 0.52, 36);
  bronzeFoot.rotation.x = Math.PI / 2;
  addContactRect(56, 36, 8.6, 8.6);
  const gesturePts = [];
  for (let i = 0; i <= 96; i++) {
    const t = i / 96, a = t * Math.PI * 3.2;
    gesturePts.push(new T.Vector3(Math.cos(a) * (2.1 - 0.85 * t), 0.75 + t * 8.2, -Math.sin(a) * (2.1 - 0.85 * t)));
  }
  const gesturePath = new T.CatmullRomCurve3(gesturePts, false, 'centripetal');
  mesh(new T.TubeGeometry(gesturePath, 160, 0.29, 14, false), bronze, 56, 0.75, 36);

  // Cabot Square fountain & batched brass rings + 64 pool lights (1 instanced draw instead of 64!)
  const fountainX = 91, fountainS = -52;
  for (const [r, h, y, color] of [[5, 0.5, 0.25, silver], [4.65, 0.08, 0.51, glass], [0.65, 2, 1.5, silver], [2, 0.15, 2.5, glass]]) {
    const basin = new T.Mesh(new T.CylinderGeometry(r, r, h, 40), mat(color, color === glass ? 0.12 : 0.42, color === silver ? 0.45 : 0.05));
    basin.position.set(fountainX, y, -fountainS);
    basin.castShadow = true;
    basin.receiveShadow = true;
    details.add(basin);
  }
  addContactRect(fountainX, fountainS, 10.4, 10.4);
  for (let i = 0; i < 4; i++) {
    const ring = mesh(new T.TorusGeometry(5.5 + i * 1.35, 0.055, 8, 96), warmMetal, fountainX, 0.09, fountainS, { castShadow: false });
    ring.rotation.x = Math.PI / 2;
  }
  for (let i = 0; i < 64; i++) {
    const a = (i / 64) * Math.PI * 2;
    plazaBatch.add(sphereGeo, coolLedMat, fountainX + Math.cos(a) * 7.15, 0.14, fountainS + Math.sin(a) * 7.15, 0.075, 0.075, 0.075, 0, 0, 0, null, false);
  }

  // ------------------------------------------------ 3. Split Plaza Deck, Quay Retaining Walls & Live Dock Water
  function deck(l, r, n, s) {
    pavingBox(streetPaving, (l + r) / 2, -0.18, (n + s) / 2, r - l, 0.36, s - n, stone);
  }
  deck(-180, 180, -110, -35);
  deck(-180, 180, -22, 55);
  deck(-180, 180, 68, 113);
  for (const z of [-40, 50]) {
    let left = -180;
    for (const x of gates.filter(g => g[1] === z).map(g => g[0]).sort((a, b) => a - b)) {
      deck(left, x - 3, z + 5, z + 18);
      left = x + 3;
      // Final tread reaches street height half a metre before the well ends.
      deck(x - 3, x + 3, z + 17.5, z + 18);
    }
    deck(left, 180, z + 5, z + 18);
  }
  deck(-180, 180, -160, -134);
  deck(105, 115, -134, -110);

  // Subtle cut-stone slab expansion joints across the plaza
  for (let i = -176; i <= 176; i += 4) {
    for (const [n, s] of [[-110, -35], [-22, 55], [68, 113]]) {
      box(i, 0.002, (n + s) / 2, 0.032, 0.003, s - n, 0x716d65);
    }
  }
  for (let z = -110; z <= 112; z += 4) {
    if (z < -35 || (z > -22 && z < 55) || z > 68) {
      box(0, 0.002, z, 360, 0.003, 0.032, 0x716d65);
    }
  }

  // Reuters Plaza threshold aprons: 1.5 m slab grid, dark granite landing band,
  // brushed-steel sill, drainage channel, tactile strip and bronze guide lines.
  // These give the paving a readable human scale at every canopy mouth.
  for (const [gx, gz] of gates) {
    const az0 = gz + 18.35, az1 = gz + 35.5;
    for (let dx = -6; dx <= 6; dx += 1.5) {
      box(gx + dx, 0.002, (az0 + az1) / 2, 0.03, 0.003, az1 - az0, 0x6a665f);
    }
    for (let dz = 1.5; dz < az1 - az0; dz += 1.5) {
      box(gx, 0.002, az0 + dz, 13.5, 0.003, 0.03, 0x6a665f);
    }
    plazaBatch.add(unitBoxGeo, darkStone, gx, 0.012, gz + 18.95, 10.6, 0.024, 1.05, 0, 0, 0, null, false);
    plazaBatch.add(unitBoxGeo, brushedSteel, gx, 0.018, gz + 18.26, 9.5, 0.03, 0.3, 0, 0, 0, null, false);
    plazaBatch.add(unitBoxGeo, darkAnodized, gx, 0.014, gz + 18.66, 10.2, 0.022, 0.14, 0, 0, 0, null, false);
    plazaBatch.add(unitBoxGeo, tactileMat, gx, 0.012, gz + 19.75, 6.2, 0.02, 0.44, 0, 0, 0, null, false);
    for (let i = 0; i < 16; i++) {
      const tx = gx - 2.9 + i * (5.8 / 15);
      for (const tz of [gz + 19.64, gz + 19.86]) {
        plazaBatch.add(unitCylGeo, tactileMat, tx, 0.024, tz, 0.03, 0.012, 0.03, 0, 0, 0, null, false);
      }
    }
    for (const side of [-1, 1]) {
      plazaBatch.add(unitBoxGeo, bronze, gx + side * 1.35, 0.004, gz + 31.4, 0.065, 0.004, 21.8, 0, 0, 0, null, false);
    }
  }

  // Quay granite coping slabs & vertical masonry retaining walls descending below waterline (y = -0.88)
  for (const qz of [-134, -110, 113]) {
    plazaBatch.add(unitBoxGeo, quayWallMat, 0, -0.88, qz, 360, 1.72, 0.65, 0, 0, 0, null, false);
    plazaBatch.add(unitBoxGeo, copingStoneMat, 0, 0.02, qz, 360, 0.08, 0.92, 0, 0, 0, null, false);
  }
  // West India Quay footbridge piers seated cleanly into North Dock
  for (const px of [105.2, 114.8]) {
    plazaBatch.add(unitBoxGeo, quayWallMat, px, -0.88, -122, 0.6, 1.72, 24, 0, 0, 0, null, false);
  }

  // Live analytic + planar-reflected dock water (WATER_PRESETS.dock)
  const dockWaterY = -0.88;
  const dockPierBoxes = [
    new T.Vector4(110, -(origin - 122), 5.2, 12.2)
  ];
  const dockPierAxis = [new T.Vector2(1, 0)];
  const dockReflector = createPlanarReflector(renderer, { waterY: dockWaterY, maxSize: 640 });
  const dockWaterMat = createWaterMaterial(WATER_PRESETS.dock, {
    waterY: dockWaterY,
    pierCount: dockPierBoxes.length,
    pierBoxes: dockPierBoxes,
    pierAxis: dockPierAxis
  });
  dockWaterMat.name = 'wharf-dock-water';
  const dockWaterMesh = new T.Mesh(buildDockWaterGeometry(dockWaterY), dockWaterMat);
  dockWaterMesh.name = 'WharfDockWater';
  dockWaterMesh.receiveShadow = true;
  dockWaterMesh.castShadow = false;
  dockWaterMesh.frustumCulled = false;
  group.add(dockWaterMesh);

  // Quay edge railings
  for (const z of [-134, -110, 113]) {
    for (let x = -179; x < 180; x += 3) {
      if (z < 0 && Math.abs(x - 110) < 6) continue;
      box(x, 0.55, z, 0.09, 1.1, 0.09, steel);
      box(x, 1.1, z, 3, 0.08, 0.08, silver);
    }
  }

  // Two sculpted decorative dock spans (retain exact 4 TubeGeometry handrails on details for tools/wharf.mjs)
  for (const [x, z, w] of [[-42, -122, 48], [73, 137, 72]]) {
    const bridge = mesh(new T.BoxGeometry(w, 0.62, 5.4, 24, 1, 4), mat(0xb9b7ac, 0.52, 0.08), x, -0.3, z);
    bridge.geometry.computeVertexNormals();
    for (const side of [-1, 1]) {
      const railCurve = new T.CatmullRomCurve3([
        new T.Vector3(x - w / 2, -0.25, -z + side * 2.7), new T.Vector3(x - w * 0.35, 0.7, -z + side * 2.7),
        new T.Vector3(x - w * 0.15, 1, -z + side * 2.7), new T.Vector3(x, 1.08, -z + side * 2.7),
        new T.Vector3(x + w * 0.15, 1, -z + side * 2.7), new T.Vector3(x + w * 0.35, 0.7, -z + side * 2.7),
        new T.Vector3(x + w / 2, -0.25, -z + side * 2.7)
      ]);
      mesh(new T.TubeGeometry(railCurve, 88, 0.055, 10, false), warmMetal, 0, 0, 0);
      for (let i = 0; i <= Math.floor(w / 2); i++) {
        const px = x - w / 2 + i * 2;
        plazaBatch.add(unitCylGeo, benchFrame, px, 0.05, z + side * 2.7, 0.04, 0.58, 0.04, 0, 0, 0, null, false);
      }
    }
    for (let i = 0; i < Math.floor(w / 2); i++) {
      box(x - w / 2 + i * 2, -0.01, z, 0.035, 0.01, 4.2, 0x596260);
    }
  }

  // ------------------------------------------------ 4. Financial Towers & Recessed Architectural Lobbies
  // xfEstate reflects south into -Z. Restore the exterior winding for the
  // glass, its reveals and the underside of each illuminated canopy.
  const lobbyWriter = new KitMeshWriter({ reflected: true });
  const C_WHITE = [1, 1, 1];
  const C_WARM = [0.96, 0.94, 0.90];
  const C_DARK = [0.76, 0.80, 0.84];
  const C_SLATE = [0.70, 0.78, 0.85];

  const towerPalettes = [
    { core: 0x899ca6, podium: 'granite', trim: 'metal-bright', bay: 5.2 }, // One Canada Square
    { core: 0x3b6379, podium: 'granite', trim: 'metal-bright', bay: 4.8 }, // 8 Canada Square
    { core: 0x335a72, podium: 'stone', trim: 'metal', bay: 4.6 },          // 25 Canada Square
    { core: 0x456b7d, podium: 'granite', trim: 'metal-bright', bay: 4.8 }, // 25 Bank Street
    { core: 0x627782, podium: 'stone', trim: 'metal-dark', bay: 4.5 },     // Cabot Square
    { core: 0x556c78, podium: 'stone', trim: 'metal-dark', bay: 4.8 },     // North Colonnade
    { core: 0x4b6372, podium: 'granite', trim: 'metal', bay: 5.0 },        // Churchill Place
    { core: 0x526b7a, podium: 'stone', trim: 'metal-bright', bay: 4.6 },   // Westferry Circus
    { core: 0x3e6475, podium: 'granite', trim: 'metal', bay: 4.8 }          // 10 Upper Bank Street
  ];

  // Helper to emit local boxes into KitMeshWriter in estate local (x, y, s) coordinates
  const xfEstate = ([u, v, w]) => [u, v, -w];
  const lobbyGlassMat = mat(0x4a7386, 0.08, 0.25, {
    transparent: true, opacity: 0.42, envMapIntensity: 1.55, depthWrite: false, name: 'wharf-lobby-glass'
  });
  const lobbyWarmMat = mat(0x7a5c3f, 0.45, 0, {
    emissive: 0xffd296, emissiveIntensity: 0.42, name: 'wharf-lobby-warm'
  });

  towers.forEach(([x, z, w, d, h, name], tIdx) => {
    const pal = towerPalettes[tIdx % towerPalettes.length];
    const isOneCanada = h === 235;
    const roof = isOneCanada ? 28 : 0;
    const H = h - roof;
    const podiumH = podiumHeights[tIdx];
    const southFace = z + d * 0.5;

    // Main opaque tower shadow-caster core (keeps Wharf structure <= 64 instances)
    structuralBox(x, H / 2, z, w, H, d, pal.core);
    addContactRect(x, z, w + 0.5, d + 0.5);

    // Distinct upper façade mullion & spandrel bands per tower
    const bayStep = isOneCanada ? 3.2 : (tIdx % 2 === 0 ? 3.0 : 3.6);
    const floorStep = isOneCanada ? 4.0 : (tIdx % 3 === 0 ? 3.8 : 4.2);
    for (let i = Math.ceil(podiumH / floorStep) * floorStep; i < H; i += floorStep) {
      box(x, i, z, w + 0.48, 0.44, d + 0.48, isOneCanada ? 0xc8d2d7 : silver);
      const y = i - floorStep * .49;
      if (y - floorStep*.28 < podiumH) continue;
      const seed = tIdx * 587 + Math.round(i / floorStep) * 71;
      officeRow(x,-southFace,0,-1,w,bayStep,y,floorStep,seed);
      officeRow(x,-z+d/2,0,1,w,bayStep,y,floorStep,seed+17);
      officeRow(x-w/2,-z,-1,0,d,bayStep,y,floorStep,seed+31);
      officeRow(x+w/2,-z,1,0,d,bayStep,y,floorStep,seed+47);
    }
    const mullionHalfW = w * 0.46;
    const mullionHalfD = d * 0.46;
    for (const k of [-1, 1]) {
      for (let i = -mullionHalfW; i <= mullionHalfW; i += bayStep) {
        box(x + i, (H + podiumH) * 0.5, z + k * d * 0.5, 0.22, H - podiumH, 0.46, isOneCanada ? 0xc2ccd1 : silver);
      }
      for (let i = -mullionHalfD; i <= mullionHalfD; i += bayStep) {
        box(x + k * w * 0.5, (H + podiumH) * 0.5, z + i, 0.46, H - podiumH, 0.22, isOneCanada ? 0xc2ccd1 : silver);
      }
    }

    // Crown parapet or One Canada Square's stepped pyramid + louvred lantern band.
    if (roof) {
      const top = new T.Mesh(
        new T.ConeGeometry(w / Math.SQRT2, roof, 4),
        mat(0xc9d4da, 0.26, 0.78, { envMapIntensity: 1.45 })
      );
      top.rotation.y = Math.PI / 4;
      top.position.set(x, H + roof / 2, -z);
      top.castShadow = true;
      top.receiveShadow = true;
      details.add(top);

      // Five projecting aluminium courses break the pyramid into its recognisable roof tiers.
      for (let tier = 0; tier < 5; tier++) {
        const rise = 2.8 + tier * 5;
        const ratio = 1 - rise / roof + 0.055;
        box(x, H + rise, z, w * ratio, 0.24, d * ratio, tier % 2 ? 0xb7c5ca : 0xe0e7e9);
      }
      const roofTrim = mat(0xe4ecef, 0.28, 0.72, { envMapIntensity: 1.35 });
      const roofPeak = new T.Vector3(x, h, -z);
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
        const roofBase = new T.Vector3(x + sx * w * 0.5, H + 0.3, -z + sz * d * 0.5);
        const axis = roofPeak.clone().sub(roofBase);
        const rib = new T.Mesh(new T.CylinderGeometry(0.13, 0.13, axis.length(), 6), roofTrim);
        rib.position.copy(roofBase).add(roofPeak).multiplyScalar(0.5);
        rib.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), axis.normalize());
        rib.castShadow = false;
        details.add(rib);
      }
      // Glowing louvred fascia ring below pyramid + red aviation beacon
      box(x, H - 1.2, z, w + 0.65, 1.4, d + 0.65, 0xd8e4ea, true);
      box(x, h + 0.4, z, 0.85, 1.1, 0.85, 0xff3322, true);
    } else {
      // Stepped architectural crown cornice & mechanical penthouse setback
      lobbyWriter.appendLocalBox(pal.podium, xfEstate, [x - w * 0.5 - 0.35, H - 0.6, z - d * 0.5 - 0.35], [x + w * 0.5 + 0.35, H + 1.2, z + d * 0.5 + 0.35], C_WARM);
      lobbyWriter.appendLocalBox('metal-dark', xfEstate, [x - w * 0.32, H + 1.2, z - d * 0.32], [x + w * 0.32, H + 4.4, z + d * 0.32], C_DARK);
    }

    // Ground-floor recessed architectural lobby colonnade (fits cleanly inside the reserved porch zone z+d/2..z+d/2+2.3)
    const porchW = Math.min(w - 2.4, isOneCanada ? 26 : 18);
    const porchX0 = x - porchW * 0.5;
    const porchX1 = x + porchW * 0.5;
    const porchOut = southFace + 2.25;
    const glassZ = southFace + 0.42;

    // Deep canopy fascia & soffit return projecting 2.25 m from the recessed lobby glass
    lobbyWriter.appendLocalBox(pal.podium, xfEstate, [porchX0 - 0.4, podiumH - 1.05, southFace - 0.2], [porchX1 + 0.4, podiumH + 0.2, porchOut], C_WARM);
    lobbyWriter.appendLocalBox(pal.trim, xfEstate, [porchX0 - 0.45, podiumH - 1.12, porchOut - 0.12], [porchX1 + 0.45, podiumH - 0.96, porchOut + 0.08], C_WHITE);
    // Side stone returns framing the recessed vestibule
    lobbyWriter.appendLocalBox(pal.podium, xfEstate, [porchX0 - 0.4, 0, southFace - 0.1], [porchX0 + 0.55, podiumH - 1.0, porchOut], C_WARM);
    lobbyWriter.appendLocalBox(pal.podium, xfEstate, [porchX1 - 0.55, 0, southFace - 0.1], [porchX1 + 0.4, podiumH - 1.0, porchOut], C_WARM);

    // Express structural colonnade piers along the front edge (5 m centres)
    const bays = Math.max(3, Math.round(porchW / pal.bay));
    for (let bi = 1; bi < bays; bi++) {
      const cx = porchX0 + (bi / bays) * porchW;
      lobbyWriter.appendLocalBox(pal.podium, xfEstate, [cx - 0.34, 0, porchOut - 0.72], [cx + 0.34, podiumH - 1.02, porchOut - 0.04], C_WHITE);
      lobbyWriter.appendLocalBox(pal.trim, xfEstate, [cx - 0.37, 0.02, porchOut - 0.75], [cx + 0.37, 0.38, porchOut], C_WHITE);
    }

    // Recessed glazing screen, transom, revolving door drum, and interior security/desk silhouette
    lobbyWriter.appendLocalBox('glass', xfEstate, [porchX0 + 0.55, 0.12, glassZ - 0.08], [porchX1 - 0.55, podiumH - 1.05, glassZ + 0.06], C_SLATE);
    lobbyWriter.appendLocalBox(pal.trim, xfEstate, [porchX0 + 0.55, 3.15, glassZ], [porchX1 - 0.55, 3.30, glassZ + 0.18], C_WHITE);
    for (let mx = porchX0 + 2.2; mx < porchX1 - 1.2; mx += 2.2) {
      lobbyWriter.appendLocalBox(pal.trim, xfEstate, [mx - 0.04, 0.10, glassZ], [mx + 0.04, podiumH - 1.05, glassZ + 0.18], C_WHITE);
    }
    // Warm lit interior reception backdrop visible behind the recessed glazing
    lobbyWriter.appendLocalBox('window-warm', xfEstate, [porchX0 + 1.2, 0.9, southFace + 0.04], [porchX1 - 1.2, podiumH - 1.35, southFace + 0.14], C_WARM);
    // Reception desk, columns and warm soffit read in silhouette behind the glass
    lobbyWriter.appendLocalBox('metal-dark', xfEstate, [x - 2.6, 0.12, southFace + 0.16], [x + 2.6, 1.48, southFace + 0.3], C_DARK);
    for (const side of [-1, 1]) {
      const cx = x + side * porchW * 0.2;
      lobbyWriter.appendLocalBox('metal-dark', xfEstate, [cx - 0.09, 0.12, southFace + 0.16], [cx + 0.09, podiumH - 1.35, southFace + 0.3], C_DARK);
    }
    lobbyWriter.appendLocalBox('window-warm', xfEstate, [porchX0 + 1.0, podiumH - 1.17, southFace + 0.35], [porchX1 - 1.0, podiumH - 1.09, porchOut - 0.35], C_WARM);
    // Walk-off entrance mat & threshold sill at ground level
    lobbyWriter.appendLocalBox('granite', xfEstate, [porchX0 + 0.5, 0.0, southFace], [porchX1 - 0.5, 0.05, porchOut + 0.15], C_DARK);
    plazaBatch.add(unitBoxGeo, rubberMat, x, 0.055, southFace + 1.35, 6.4, 0.02, 1.5, 0, 0, 0, null, false);
    // Revolving door bronze frame & security turnstile silhouette at centre
    plazaBatch.add(unitCylGeo, brushedSteel, x, 1.58, glassZ + 0.45, 1.45, 3.05, 1.45, 0, 0, 0, null, false);
    plazaBatch.add(unitBoxGeo, warmLedMat, x, podiumH - 1.08, southFace + 1.3, porchW - 1.6, 0.05, 0.14, 0, 0, 0, null, false);

    // Building nameplate mounted cleanly into the podium fascia
    sign(name.toUpperCase(), x, podiumH - 0.48, porchOut + 0.06, Math.min(12.5, porchW * 0.65), true, {
      bg: isOneCanada ? '#13222e' : '#102842',
      fg: '#f7f1e1'
    });
    addContactRect(x, southFace + 1.12, porchW + 0.9, 2.35);

    // Street-level podium: plinth, recessed glazed bays, stone piers, projecting
    // cornice and resolved corners wrap all four faces so the tower grid meets
    // the pavement as a framed base rather than a curtain wall running to ground.
    const podiumFace = (axis, pos, out, a0, a1, seed) => {
      if (a1 - a0 < 1.4) return;
      const span = (slot, lo, hi, y0, y1, d0, d1, rgb = C_WARM) => {
        if (hi - lo < 0.04 || y1 - y0 < 0.04) return;
        if (axis === 'x') {
          const z0 = out > 0 ? pos + d0 : pos - d1;
          const z1 = out > 0 ? pos + d1 : pos - d0;
          lobbyWriter.appendLocalBox(slot, xfEstate, [lo, y0, z0], [hi, y1, z1], rgb);
        } else {
          const x0 = out > 0 ? pos + d0 : pos - d1;
          const x1 = out > 0 ? pos + d1 : pos - d0;
          lobbyWriter.appendLocalBox(slot, xfEstate, [x0, y0, lo], [x1, y1, hi], rgb);
        }
      };
      span(pal.podium, a0, a1, 0, 0.5, -0.02, 0.27, C_DARK);
      span(pal.podium, a0, a1, podiumH - 1.12, podiumH - 0.9, -0.01, 0.22, C_WARM);
      span(pal.trim, a0, a1, podiumH - 0.9, podiumH + 0.06, 0.02, 0.35, C_WHITE);
      const nb = Math.max(1, Math.round((a1 - a0) / 5.0));
      const step = (a1 - a0) / nb;
      for (let b = 1; b < nb; b++) {
        const px = a0 + b * step;
        span(pal.podium, px - 0.3, px + 0.3, 0.5, podiumH - 1.1, -0.01, 0.27, C_WARM);
      }
      for (let b = 0; b < nb; b++) {
        const b0 = a0 + b * step + 0.24, b1 = a0 + (b + 1) * step - 0.24;
        if (b1 - b0 < 0.9) continue;
        const mid = (b0 + b1) * 0.5;
        span('glass-dark', b0, b1, 0.5, podiumH - 1.12, -0.01, 0.085, C_SLATE);
        span(pal.trim, mid - 0.04, mid + 0.04, 0.5, podiumH - 1.12, 0.05, 0.16, C_WHITE);
        span(pal.trim, b0, b1, 2.5, 2.64, 0.025, 0.16, C_WHITE);
        const kind = (tIdx * 31 + seed * 17 + b * 7) % 9;
        if (kind === 3) {
          for (let ly = 0.9; ly < podiumH - 1.5; ly += 0.27) {
            span('metal-dark', b0 + 0.1, b1 - 0.1, ly, ly + 0.1, 0.085, 0.18, C_DARK);
          }
        } else if (kind === 6 && b1 - b0 > 1.9) {
          const doorW = Math.min(1.5, (b1 - b0) * 0.52);
          span('window-warm', mid - doorW, mid + doorW, 0.86, 2.86, 0.085, 0.13, C_WARM);
          span('metal-dark', mid - 0.035, mid + 0.035, 0.86, 2.86, 0.12, 0.18, C_DARK);
          span(pal.podium, mid - doorW - 0.22, mid + doorW + 0.22, 2.98, 3.2, 0.08, 0.42, C_WARM);
        }
      }
    };
    podiumFace('x', southFace, 1, x - w * 0.5, porchX0 - 0.25, 1);
    podiumFace('x', southFace, 1, porchX1 + 0.25, x + w * 0.5, 2);
    podiumFace('x', z - d * 0.5, -1, x - w * 0.5, x + w * 0.5, 3);
    podiumFace('z', x + w * 0.5, 1, z - d * 0.5, z + d * 0.5, 4);
    podiumFace('z', x - w * 0.5, -1, z - d * 0.5, z + d * 0.5, 2);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      const cx = x + sx * (w * 0.5 - 0.12), cz = z + sz * (d * 0.5 - 0.12);
      lobbyWriter.appendLocalBox(pal.podium, xfEstate, [cx - 0.42, 0, cz - 0.42], [cx + 0.42, podiumH + 0.14, cz + 0.42], C_WARM);
    }

    if (isOneCanada) {
      plazaBatch.add(unitBoxGeo, rubberMat, x, 0.04, 19.35, 4.4, 0.02, 0.85, 0, 0, 0, null, false);
      // One Canada Square signature flanked planters & warm vertical sconce bars
      for (const sx of [-9.4, 9.4]) {
        const heroPlanter = createHeroProp('planter');
        if (heroPlanter) {
          heroPlanter.position.set(x + sx, 0, -(southFace + 3.2));
          heroPlanter.rotation.y = Math.PI / 2;
          group.add(heroPlanter);
        } else {
          plazaBatch.add(unitBoxGeo, planterMat, x + sx, 0.38, southFace + 3.2, 2.6, 0.74, 1.1, 0, 0, 0, null, true);
        }
        addContactRect(x + sx, southFace + 3.2, 2.6, 1.1);
        for (let j = 0; j < 2; j++) {
          const bush = bushPrototypes[(j + (sx > 0 ? 1 : 0)) % bushPrototypes.length];
          const bx = x + sx + (j === 0 ? -0.62 : 0.62);
          const bz = southFace + 3.2;
          const sc = 0.66;
          for (const [bGeo, bMat] of [
            [bush.woodGeo, shrubBark],
            [bush.leafGeo, foliage.ovate],
            ...(bush.blossomGeo ? [[bush.blossomGeo, blossomMat]] : [])
          ]) {
            plazaBatch.add(bGeo, bMat, bx, 0.72, bz, sc, sc, sc, 0, j * 2.1 + sx, 0, null, true);
          }
        }
        for (const ly of [1.4, 2.8]) {
          plazaBatch.add(unitBoxGeo, foyerLightMat, x + sx * 0.55, ly, porchOut + 0.05, 1.15, 0.05, 0.04, 0, 0, 0, null, false);
        }
      }
    }
  });

  // Down-facing diffusers tucked into the lobby soffits and the metal
  // cornices opposite. Their centres are also the live street-light anchors.
  for(const {x,s,y,front} of podiumLights){
    const width=front?2.45:1.55;
    plazaBatch.add(unitBoxGeo,darkAnodized,x,y+.085,s,width+.14,.12,.43,0,0,0,null,false);
    plazaBatch.add(unitBoxGeo,warmLedMat,x,y,s,width,.055,.22,0,0,0,null,false);
  }

  // Emit all tower recessed lobbies into a minimal set of material-slot BufferGeometries!
  const lobbyMaterialMap = {
    granite: S.granite ?? mat(0x9a9c9d, 0.66),
    stone: S.stone ?? mat(0xc7c2b4, 0.78),
    'metal-bright': brushedSteel,
    metal: mat(0x7c8a92, 0.32, 0.76),
    'metal-dark': darkAnodized,
    'glass-dark': S['glass-dark'] ?? mat(0x1f3646, 0.10, 0.28, { envMapIntensity: 1.55 }),
    glass: lobbyGlassMat,
    'window-warm': lobbyWarmMat
  };
  emitCompiledArchitecture(architecture, lobbyMaterialMap, lobbyWriter);

  // ------------------------------------------------ 5. Six Sculpted, Live World-Time Reuters Plaza Clocks (instanced hardware)
  const clockHandSlots = [];
  const clockDialMats = [];
  const clockBezelGeo = new T.TorusGeometry(0.68, 0.065, 12, 40);
  const clockLensMat = mat(0xd8ebf2, 0.06, 0.12, { transparent: true, opacity: 0.20, envMapIntensity: 1.6, depthWrite: false });
  const handDarkMat = mat(0x151e26, 0.35, 0.55);
  const handRedMat = mat(0xc9252d, 0.32, 0.15);
  const hourHandGeo = new T.BoxGeometry(0.055, 0.38, 0.018);
  hourHandGeo.translate(0, 0.16, 0);
  const minHandGeo = new T.BoxGeometry(0.038, 0.53, 0.016);
  minHandGeo.translate(0, 0.24, 0);
  const secHandGeo = new T.BoxGeometry(0.016, 0.57, 0.012);
  secHandGeo.translate(0, 0.24, 0);
  const dialCircleGeo = new T.CircleGeometry(0.64, 36);

  const faceTotal = clocks.length * 2;
  const clockHourMesh = new T.InstancedMesh(hourHandGeo, handDarkMat, faceTotal);
  const clockMinMesh = new T.InstancedMesh(minHandGeo, handDarkMat, faceTotal);
  const clockSecMesh = new T.InstancedMesh(secHandGeo, handRedMat, faceTotal);
  for (const hm of [clockHourMesh, clockMinMesh, clockSecMesh]) {
    hm.instanceMatrix.setUsage(T.DynamicDrawUsage);
    hm.castShadow = false;
    hm.receiveShadow = false;
    details.add(hm);
  }
  clockHourMesh.name = 'Wharf clock hour hands';
  clockMinMesh.name = 'Wharf clock minute hands';
  clockSecMesh.name = 'Wharf clock second hands';

  clocks.forEach(([x, z], idx) => {
    const zone = CLOCK_ZONES[idx % CLOCK_ZONES.length];
    // Bolted steel base flange, tapered column, twin machined collars, and drum housing
    plazaBatch.add(unitCylGeo, darkAnodized, x, 0.06, z, 0.36, 0.12, 0.36, 0, 0, 0, null, true);
    plazaBatch.add(taperCylGeo, brushedSteel, x, 1.72, z, 0.12, 3.25, 0.12, 0, 0, 0, null, true);
    plazaBatch.add(smallRingGeo, darkAnodized, x, 0.35, z, 0.135, 0.135, 0.135, Math.PI / 2, 0, 0, null, false);
    plazaBatch.add(smallRingGeo, darkAnodized, x, 3.26, z, 0.115, 0.115, 0.115, Math.PI / 2, 0, 0, null, false);
    plazaBatch.add(unitCylGeo, brushedSteel, x, 4.0, z, 0.72, 0.26, 0.72, Math.PI / 2, 0, 0, null, true);
    addContactRect(x, z, 0.85, 0.85);

    const dialTex = makeClockDialTexture(zone.city);
    const dialMat = new T.MeshStandardMaterial({
      map: dialTex,
      roughness: 0.45,
      metalness: 0.04,
      emissive: 0xffe8bf,
      emissiveMap: dialTex,
      emissiveIntensity: 0.08
    });
    clockDialMats.push(dialMat);

    for (const k of [-1, 1]) {
      const faceMesh = new T.Mesh(dialCircleGeo, dialMat);
      faceMesh.position.set(x, 4.0, -z + k * 0.136);
      faceMesh.rotation.y = k < 0 ? Math.PI : 0;
      details.add(faceMesh);

      plazaBatch.add(clockBezelGeo, brushedSteel, x, 4.0, z - k * 0.14, 1, 1, 1, 0, 0, 0, null, false);
      plazaBatch.add(dialCircleGeo, clockLensMat, x, 4.0, z - k * 0.175, 1, 1, 1, 0, k < 0 ? Math.PI : 0, 0, null, false);
      plazaBatch.add(sphereGeo, brushedSteel, x, 4.0, z - k * 0.172, 0.045, 0.045, 0.025, 0, 0, 0, null, false);

      clockHandSlots.push({
        x,
        y: 4.0,
        z: -z + k * 0.152,
        side: k,
        offsetHours: zone.offsetHours
      });
    }
  });

  // Converted red-brick West India Quay dock warehouses (north of North Dock)
  for (let x = 40; x <= 172; x += 22) {
    structuralBox(x, 9, -157, 21.9, 18, 13, 0x985e43);
    addContactRect(x, -157, 22, 13.2);
    for (let i = -8; i <= 8; i += 4) {
      for (let y = 2; y < 18; y += 4) {
        box(x + i, y, -150.4, 2.2, 2.8, 0.3, steel);
      }
    }
  }

  // Estate wayfinding totems (keep Reuters Plaza totem cleanly west of the 6 clocks)
  for (const [x, z, label] of [
    [20, 38, 'Reuters Plaza'], [-104, 37, 'Jubilee Park'], [91, -59, 'Cabot Square'],
    [-80, -56, 'Canada Square'], [110, -149, 'West India Quay'], [0, 111, 'South Dock']
  ]) {
    box(x, 1, z, 0.16, 2, 0.16, steel);
    sign(label, x, 2, z + 0.12, 6, true);
    sign(label, x, 2, z - 0.12, 6);
  }

  // ------------------------------------------------ 6. Norman Foster Canopies & Animated Escalators
  const ribOffsets = [5, 7, 9, 11, 13, 15, 17];
  const ribs = new T.InstancedMesh(canopyRib, brushedSteel, gates.length * ribOffsets.length);
  ribs.name = 'Wharf canopy ribs';
  ribs.castShadow = ribs.receiveShadow = true;
  group.add(ribs);

  const vaultGlass = mat(0x9bc4d1, 0.08, 0.06, {
    transparent: true,
    opacity: 0.32,
    side: T.DoubleSide,
    envMapIntensity: 1.65,
    depthWrite: false,
    name: 'wharf-canopy-glass'
  });
  const balustradeGlass = mat(0x8bb5c4, 0.09, 0.08, {
    transparent: true,
    opacity: 0.28,
    side: T.DoubleSide,
    envMapIntensity: 1.45,
    depthWrite: false,
    name: 'wharf-escalator-glass'
  });
  const vault = new T.CylinderGeometry(5, 5, 14, 64, 1, true, 0, Math.PI);
  const archEdgeRingGeo = new T.TorusGeometry(5.02, 0.09, 10, 48, Math.PI);
  const greenArrowMat = new T.MeshBasicMaterial({ map: makeLaneIndicatorTexture(true) });
  const redStopMat = new T.MeshBasicMaterial({ map: makeLaneIndicatorTexture(false) });

  // Warm light spill in front of each canopy mouth. A single additive instanced
  // quad keeps the route legible at dusk and in rain without adding a light.
  const spillCanvas = document.createElement('canvas');
  spillCanvas.width = spillCanvas.height = 128;
  const spillCtx = spillCanvas.getContext('2d');
  const spillGrad = spillCtx.createRadialGradient?.(64, 64, 6, 64, 64, 64);
  if (spillGrad?.addColorStop) {
    spillGrad.addColorStop(0, 'rgba(255,255,255,0.95)');
    spillGrad.addColorStop(0.45, 'rgba(255,255,255,0.38)');
    spillGrad.addColorStop(1, 'rgba(255,255,255,0)');
    spillCtx.fillStyle = spillGrad;
  } else {
    spillCtx.fillStyle = '#404040';
  }
  spillCtx.fillRect(0, 0, 128, 128);
  const spillTexture = new T.CanvasTexture(spillCanvas);
  spillTexture.colorSpace = T.SRGBColorSpace;
  const spillMat = new T.MeshBasicMaterial({
    map: spillTexture, color: 0xffc27a, transparent: true, opacity: 0,
    depthWrite: false, blending: T.AdditiveBlending, toneMapped: false
  });
  const spillMesh = new T.InstancedMesh(new T.PlaneGeometry(1, 1), spillMat, gates.length);
  spillMesh.name = 'Wharf canopy light spill';
  spillMesh.frustumCulled = false;
  spillMesh.renderOrder = 2;
  const spillPose = new T.Object3D();
  gates.forEach(([gx, gz], i) => {
    spillPose.position.set(gx, 0.035, -(gz + 20.4));
    spillPose.rotation.set(-Math.PI / 2, 0, 0);
    spillPose.scale.set(14.5, 10.8, 1);
    spillPose.updateMatrix();
    spillMesh.setMatrixAt(i, spillPose.matrix);
  });
  spillMesh.visible = false;
  details.add(spillMesh);

  // Distant pools stay anchored to the façade when a closer fixture takes
  // over one of the seven real lights. Keep the wash off the building core.
  const washMat = spillMat.clone();
  washMat.color.setHex(0xffc48b);
  const wash = new T.InstancedMesh(spillMesh.geometry,washMat,podiumLights.length);
  wash.name = 'Wharf entrance pools';
  podiumLights.forEach(({x,s,front},i)=>{
    spillPose.position.set(x,.065,-s-(front?1.6:-1.45));
    spillPose.scale.set(front?11:8,front?7:5,1);
    spillPose.updateMatrix();
    wash.setMatrixAt(i,spillPose.matrix);
  });
  wash.visible=false;
  wash.renderOrder=2;
  details.add(wash);

  // Animated escalator treads: 4 gates x 2 lanes x 34 steps = 272 treads!
  const totalTreads = gates.length * 2 * stepsPerLane;
  const treadGeo = new T.BoxGeometry(2.42, 0.16, 0.34);
  const noseGeo = new T.BoxGeometry(2.40, 0.035, 0.055);
  const treadMesh = new T.InstancedMesh(treadGeo, treadAlu, totalTreads);
  treadMesh.name = 'Wharf escalator treads';
  treadMesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
  treadMesh.castShadow = false;
  treadMesh.receiveShadow = true;
  details.add(treadMesh);

  const noseMesh = new T.InstancedMesh(noseGeo, safetyYellow, totalTreads);
  noseMesh.name = 'Wharf escalator noses';
  noseMesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
  noseMesh.castShadow = false;
  noseMesh.receiveShadow = true;
  details.add(noseMesh);

  const canopyLights = [];
  let ribIndex = 0;

  for (const [x, z, name] of gates) {
    // Curved Foster glass shell + front/rear curved edge fascia rings
    const shell = new T.Mesh(vault, vaultGlass);
    shell.rotation.order = 'ZXY';
    shell.rotation.z = Math.PI / 2;
    shell.rotation.x = Math.PI / 2;
    shell.position.set(x, 1, -z - 11.5);
    group.add(shell);

    for (const endZ of [z + 4.5, z + 18.5]) {
      const portalRing = new T.Mesh(archEdgeRingGeo, brushedSteel);
      portalRing.position.set(x, 1.0, -endZ);
      details.add(portalRing);
    }

    // Ribs + cast-steel base shoe plates & anchor gussets where each rib lands on the granite plinth
    for (const offset of ribOffsets) {
      ribs.setMatrixAt(ribIndex++, new T.Matrix4().makeTranslation(x, 1, -z - offset));
      for (const side of [-1, 1]) {
        plazaBatch.add(unitBoxGeo, darkAnodized, x + side * 5.0, 0.88, z + offset, 0.56, 0.24, 0.48, 0, 0, 0, null, true);
        plazaBatch.add(unitBoxGeo, brushedSteel, x + side * 5.0, 1.06, z + offset, 0.34, 0.16, 0.36, 0, 0, 0, null, false);
      }
    }

    // Longitudinal glazing purlins, EPDM seam gaskets & spider clamps along 7 angular lines of the arch
    for (let aIdx = 1; aIdx <= 7; aIdx++) {
      const theta = (aIdx / 8) * Math.PI;
      const px = x + Math.cos(theta) * 4.97;
      const py = 1.0 + Math.sin(theta) * 4.97;
      plazaBatch.add(unitBoxGeo, darkAnodized, px, py, z + 11.5, 0.065, 0.065, 14.0, 0, 0, theta, null, false);
      if (aIdx === 2 || aIdx === 4 || aIdx === 6) {
        // Warm linear LED wash tucked inside the steel rib spine (lights treads & mouth at night)
        plazaBatch.add(unitBoxGeo, warmLedMat, x + Math.cos(theta) * 4.84, 1.0 + Math.sin(theta) * 4.84, z + 11.5, 0.07, 0.04, 13.4, 0, 0, theta, null, false);
      }
    }

    // Granite side plinths, drainage channels & stairwell guard walls
    for (const k of [-1, 1]) {
      box(x + k * 5.0, 0.42, z + 11.5, 0.52, 0.84, 14.4, stone);
      plazaBatch.add(unitBoxGeo, darkAnodized, x + k * 5.0, 0.85, z + 11.5, 0.58, 0.05, 14.5, 0, 0, 0, null, false);
      plazaBatch.add(unitBoxGeo, darkAnodized, x + k * 5.36, 0.015, z + 11.5, 0.20, 0.03, 14.5, 0, 0, 0, null, false);
      box(x + k * 3.0, -2.5, z + 11.5, 0.14, 5.0, 13.2, 0x8a8c8b);
      // Tiled stairwell lining: dark joints, steel dado rail and skirting give
      // the side wall scale at walking height instead of a blank plane.
      box(x + k * 2.93, -2.5, z + 11.5, 0.06, 4.82, 13.0, 0xb8b4aa);
      for (const jy of [-4.35, -3.25, -2.15, -1.05]) {
        box(x + k * 2.895, jy, z + 11.5, 0.02, 0.035, 13.0, 0x7b776f);
      }
      for (let dz = -4.8; dz <= 4.8; dz += 2.4) {
        box(x + k * 2.895, -2.5, z + 11.5 + dz, 0.02, 4.82, 0.035, 0x7b776f);
      }
      box(x + k * 2.87, -2.95, z + 11.5, 0.06, 0.06, 13.0, silver);
      box(x + k * 2.88, -4.85, z + 11.5, 0.05, 0.28, 13.0, 0x4a5054);
      addContactRect(x + k * 5.0, z + 11.5, 0.7, 14.6);
    }

    // Static sloped step-bed support inside `blocks` (guarantees exact floor raycast at landing & well!)
    for (let i = 0; i < 50; i++) {
      const sy = -5 + (i + 1) / 10;
      box(x, sy - 0.14, z + 5.125 + i / 4, 5.8, 0.18, 0.26, steel);
    }

    // Brushed-steel comb plates & yellow demarcation bars at street top & B1 bottom landings
    plazaBatch.add(unitBoxGeo, brushedSteel, x, -0.005, z + 17.72, 5.8, 0.024, 0.58, 0, 0, 0, null, false);
    plazaBatch.add(unitBoxGeo, safetyYellow, x, 0.008, z + 17.44, 5.65, 0.018, 0.09, 0, 0, 0, null, false);
    plazaBatch.add(unitBoxGeo, brushedSteel, x, -5.005, z + 4.78, 5.8, 0.024, 0.58, 0, 0, 0, null, false);
    plazaBatch.add(unitBoxGeo, safetyYellow, x, -4.992, z + 5.06, 5.65, 0.018, 0.09, 0, 0, 0, null, false);

    // Central divider balustrade + outer glass balustrades + continuous curved rubber handrails
    const slopeAngle = Math.atan2(5.0, 12.5);
    const slopeLen = Math.hypot(12.5, 5.0);
    for (const bx of [x - railOffset, x, x + railOffset]) {
      const isCenter = bx === x;
      // Sloped lower stainless skirting + warm toe-kick skirt LED
      plazaBatch.add(unitBoxGeo, brushedSteel, bx, -2.35, z + 11.25, isCenter ? 0.34 : 0.18, 0.52, slopeLen + 0.4, slopeAngle, 0, 0, null, false);
      if (!isCenter) {
        const inward = bx < x ? 0.11 : -0.11;
        plazaBatch.add(unitBoxGeo, warmLedMat, bx + inward, -2.30, z + 11.25, 0.03, 0.05, slopeLen - 0.6, slopeAngle, 0, 0, null, false);
      }
      // Tempered glass balustrade panel
      plazaBatch.add(unitBoxGeo, balustradeGlass, bx, -1.78, z + 11.25, 0.05, 0.88, slopeLen - 0.2, slopeAngle, 0, 0, null, false);
      // Vulcanized rubber handrail following the exact tread profile with top/bottom newel returns
      const railTube = new T.TubeGeometry(handrail(bx, z), railSegments, 0.052, 8, false);
      mesh(railTube, rubberMat, 0, 0, 0, { castShadow: false });
      // Top & bottom brushed-steel newel housings
      plazaBatch.add(unitBoxGeo, brushedSteel, bx, 0.46, z + 17.78, isCenter ? 0.36 : 0.20, 0.92, 0.52, 0, 0, 0, null, false);
      plazaBatch.add(unitBoxGeo, brushedSteel, bx, -4.54, z + 4.72, isCenter ? 0.36 : 0.20, 0.92, 0.52, 0, 0, 0, null, false);
    }

    // Lane-direction indicators bolted flush onto the brushed-steel outer & center newel housings
    // Top landing faces south (-localZ -> rotation.y = PI), B1 landing faces north (+localZ -> rotation.y = 0)
    const indPlaneGeo = new T.PlaneGeometry(0.17, 0.17);
    for (const [nx, topAllow] of [[-2.86, true], [-0.09, true], [0.09, false], [2.86, false]]) {
      const topInd = new T.Mesh(indPlaneGeo, topAllow ? greenArrowMat : redStopMat);
      topInd.position.set(x + nx, 0.66, -(z + 18.05));
      topInd.rotation.y = Math.PI;
      details.add(topInd);

      const botInd = new T.Mesh(indPlaneGeo, topAllow ? redStopMat : greenArrowMat);
      botInd.position.set(x + nx, -4.34, -(z + 4.45));
      details.add(botInd);
    }

    // Lift shaft core & grounded brushed-steel doors
    structuralBox(x + 6, -0.6, z + 7, 3, 8.8, 3, steel);
    addContactRect(x + 6, z + 7, 3.2, 3.2);
    for (const y of [0, -5]) {
      for (const k of [-1, 1]) {
        box(x + 6 + k * 0.56, y + 1.25, z + 5.46, 1.07, 2.5, 0.08, silver);
      }
      plazaBatch.add(unitBoxGeo, brushedSteel, x + 6, y + 0.02, z + 5.42, 2.24, 0.04, 0.24, 0, 0, 0, null, false);
      sign('LIFT', x + 6, y + 2.85, z + 5.4, 2.6);
    }

    // Portal header sits above the arch crown on a bracketed steel bar, clear of
    // the opening so the view through to One Canada Square stays legible.
    plazaBatch.add(unitBoxGeo, darkAnodized, x, 6.14, z + 18.45, 7.6, 0.12, 0.18, 0, 0, 0, null, false);
    for (const sx of [-3.3, 3.3]) {
      plazaBatch.add(unitBoxGeo, darkAnodized, x + sx, 6.02, z + 18.45, 0.12, 0.26, 0.12, 0, 0, 0, null, false);
    }
    sign(!x ? 'Canary Wharf  ·  Jubilee line ↓' : name + '  ·  ↓', x, 6.46, z + 18.55, 6.2, true, {
      bg: '#102842',
      fg: '#fff6df'
    });
    // B1 way-out sign hangs from the ceiling on two visible steel hangers.
    plazaBatch.add(unitBoxGeo, darkAnodized, x, -1.27, z + 4.9, 7.1, 0.08, 0.12, 0, 0, 0, null, false);
    for (const sx of [-2.5, 2.5]) {
      plazaBatch.add(unitBoxGeo, darkAnodized, x + sx, -0.84, z + 4.9, 0.055, 0.86, 0.055, 0, 0, 0, null, false);
    }
    sign(name + '  ·  Way out ↑', x, -1.72, z + 4.93, 7);

    // Warm linear downlights over the top landing so the mouth reads at night.
    for (const sx of [-1.7, 1.7]) {
      plazaBatch.add(unitBoxGeo, warmLedMat, x + sx, 4.95, z + 17.85, 2.2, 0.045, 0.16, 0, 0, 0, null, false);
    }

    // Warm overhead canopy downlight illuminating the escalator landing & mouth at dusk/night
    const cLight = new T.PointLight(0xffdfb0, 0.8, 26, 1.8);
    cLight.position.set(x, 4.3, -(z + 15.2));
    details.add(cLight);
    canopyLights.push(cLight);

    // Main Canary Wharf Underground roundel monolith beside Reuters Plaza entrance
    if (!x) {
      plazaBatch.add(unitCylGeo, darkAnodized, x - 6, 0.06, z + 19, 0.34, 0.12, 0.34, 0, 0, 0, null, true);
      plazaBatch.add(unitCylGeo, brushedSteel, x - 6, 1.55, z + 19, 0.11, 3.0, 0.11, 0, 0, 0, null, true);
      addContactRect(x - 6, z + 19, 0.78, 0.78);
      const ring = new T.Mesh(
        new T.TorusGeometry(0.92, 0.2, 14, 48),
        mat(0xd32332, 0.26, 0.12, { emissive: 0x660b12, emissiveIntensity: 0.35 })
      );
      ring.position.set(x - 6, 3, -z - 19);
      ring.castShadow = true;
      group.add(ring);
      sign('UNDERGROUND', x - 6, 3, z + 19.23, 3.1, true, { bg: '#0c2364', fg: '#ffffff' });
      sign('UNDERGROUND', x - 6, 3, z + 18.77, 3.1, false, { bg: '#0c2364', fg: '#ffffff' });
    }
  }

  // ------------------------------------------------ 7. Streamed Peripheral Plaza Furniture (128 m cells)
  const streamedItems = [];
  for (const [cx, cz, w, d] of [[-121, 91, 57, 20], [-148, 91, 12, 24], [68, 91, 66, 19], [145, 91, 26, 20]]) {
    streamedItems.push({ kind: 'bed', x: cx, s: cz, w, d });
    addContactRect(cx, cz, w, d);
  }
  for (const [x, z] of [[-151, 52], [-131, 59], [-111, 52], [111, 52], [131, 59], [151, 52]]) {
    streamedItems.push({ kind: 'bollard', x, s: z });
    addContactRect(x, z, 0.72, 0.72);
  }
  for (const [x, z, rot] of [[-125, 76, 0], [-94, 76, 0], [58, 76, 0], [89, 76, 0], [119, 76, 0], [-144, 101, Math.PI / 2]]) {
    streamedItems.push({ kind: 'bench', x, s: z, rot });
  }
  for (const z of [-134, 113]) {
    for (const x of [-160, -140, -120, -100, -80, 80, 100, 120, 140, 160]) {
      streamedItems.push({ kind: 'strip', x, s: z });
    }
  }

  const bollardCapMat = mat(0xe4cda0, 0.24, 0.46, { emissive: 0x5b3e18, emissiveIntensity: 0.13 });
  const cellStreamer = createCellStreamer({
    root: streamedRoot,
    items: streamedItems,
    cellSize: 128,
    enter: 195,
    leave: 228,
    getCoords: item => [item.x, item.s],
    localToWorld: (cx, cs) => [cx, origin + cs],
    buildNear(cellGroup, cellItems) {
      const col = createInstancedCollector(cellGroup, 'WharfCell');
      for (const item of cellItems) {
        if (item.kind === 'bed') {
          const { x: cx, s: cz, w, d } = item;
          col.add(unitBoxGeo, planterMat, cx, 0.32, cz, w, 0.62, d, 0, 0, 0, null, true);
          col.add(unitBoxGeo, darkStone, cx, 0.66, cz, w - 1.3, 0.10, d - 1.3, 0, 0, 0, null, false);
          // Multi-stem woody plaza shrubs seated in planter soil so winter leaves real bare wood
          const shrubCount = Math.max(2, Math.round((w * d) / 6.5));
          for (let k = 0; k < shrubCount; k++) {
            const u = ((k + 0.5) / shrubCount - 0.5) * Math.max(0.4, w - 1.8);
            const v = (((k * 37) % 11) / 10 - 0.5) * Math.max(0.3, d - 1.8);
            const bush = bushPrototypes[(Math.abs(Math.round(cx + cz)) + k) % bushPrototypes.length];
            const sc = 0.72 + (k % 3) * 0.08;
            for (const [bGeo, bMat] of [
              [bush.woodGeo, shrubBark],
              [bush.leafGeo, foliage.ovate],
              ...(bush.blossomGeo ? [[bush.blossomGeo, blossomMat]] : [])
            ]) {
              col.add(bGeo, bMat, cx + u, 0.68, cz + v, sc, sc, sc, 0, k * 2.39996, 0, null, true);
            }
          }
          for (let i = 0; i < 18; i++) {
            const px = cx - w * 0.44 + (((i * 37) % 101) / 101) * w * 0.88;
            const pz = cz - d * 0.4 + (((i * 61) % 97) / 97) * d * 0.8;
            for (let j = 0; j < 2; j++) {
              const height = 0.45 + ((i * j) % 6) * 0.085;
              col.add(
                grassBladeGeo,
                grassBladeMat,
                px + (j - 0.5) * 0.16,
                0.70 + height * 0.45,
                pz,
                0.45, height, 0.45,
                (j - 0.5) * 0.12, ((i * 7 + j * 3) % 11) * 0.4, (j - 0.5) * 0.25,
                leafMats[(i + j) % leafMats.length].color.getHex(),
                false
              );
            }
          }
        } else if (item.kind === 'bollard') {
          const { x, s: z } = item;
          col.add(taperCylGeo, darkStone, x, 0.23, z, 0.34, 0.46, 0.34, 0, 0, 0, null, true);
          col.add(taperCylGeo, warmMetal, x, 0.98, z, 0.24, 1.05, 0.24, 0, 0, 0, null, true);
          col.add(sphereGeo, bollardCapMat, x, 1.53, z, 0.18, 0.18, 0.18, 0, 0, 0, null, false);
          col.add(smallRingGeo, bronze, x, 0.57, z, 0.23, 0.23, 0.23, Math.PI / 2, 0, 0, null, false);
          col.add(smallRingGeo, bronze, x, 1.39, z, 0.175, 0.175, 0.175, Math.PI / 2, 0, 0, null, false);
        } else if (item.kind === 'bench') {
          const { x, s: z, rot } = item;
          const heroSeating = createHeroProp('seating');
          if (heroSeating) {
            heroSeating.position.set(x, 0.02, -z);
            heroSeating.rotation.y = rot;
            cellGroup.add(heroSeating);
            continue;
          }
          const cosR = Math.cos(rot), sinR = Math.sin(rot);
          const toWorld = (lx, ly, lz) => [x + lx * cosR - lz * sinR, ly, z + lx * sinR + lz * cosR];
          for (const lx of [-1.16, 1.16]) {
            const [wx, wy, wz] = toWorld(lx, 0.37, 0);
            col.add(unitBoxGeo, benchFrame, wx, wy, wz, 0.14, 0.72, 0.72, 0, rot, 0, null, true);
          }
          for (let i = 0; i < 5; i++) {
            const [wx, wy, wz] = toWorld(0, 0.68 + i * 0.155, (i - 2) * 0.49);
            col.add(unitBoxGeo, benchWood, wx, wy, wz, 2.7, 0.13, 0.52, 0, rot, 0, null, true);
          }
          const [bx, by, bz] = toWorld(0, 1.58, -0.52);
          col.add(unitBoxGeo, benchFrame, bx, by, bz, 2.78, 0.82, 0.5, 0, rot, 0, null, true);
        } else if (item.kind === 'strip') {
          col.add(unitBoxGeo, coolLedMat, item.x, 0.18, item.s, 1.8, 0.035, 0.12, 0, 0, 0, null, false);
        }
      }
      col.flush();
    }
  });

  // Flush all permanent plaza hardware batches + soft groundContacts
  plazaBatch.flush();
  const contactsMesh = groundContacts(contactRings);
  contactsMesh.name = 'Wharf ground contacts';
  details.add(contactsMesh);

  // ------------------------------------------------ 8. Weather Response (outdoorFinish + Cabot Fountain Spray)
  // Plaza wetness, rain ripples & snow now live on `Wharf street paving` via outdoorFinish.js
  // with real shelter dry-patches under all 4 canopies. Keep the authored Cabot Square
  // fountain spray/wet apron and animated concentric fountain ripples.
  const weather = { film: 0, puddles: 0, snow: 0, evening: false, rain: 0 };
  const wetPaving = new T.MeshStandardMaterial({ color: 0xbcb7aa, roughness: 0.72, metalness: 0.04 });
  const puddleMat = new T.MeshStandardMaterial({ color: 0x738a91, roughness: 0.12, metalness: 0.3, transparent: true, opacity: 0.36 });
  // Feather the fountain's local drift over the normal paving response.
  // Keeping the material transparent avoids a solid 22 m square at 6% snow.
  const snowMat = new T.MeshStandardMaterial({ color: 0xf0f4f3, roughness: .92,
    map: spillTexture, transparent: true, depthWrite: false, opacity: 0 });
  const reflectiveAreas = [];

  {
    const x = fountainX, z = fountainS, w = 22, d = 22;
    const puddle = mesh(new T.CircleGeometry(1, 48), puddleMat, x, 0.035, z, { castShadow: false });
    puddle.rotation.x = -Math.PI / 2;
    puddle.scale.set(w * 0.5, d * 0.5, 1);
    const slick = mesh(new T.PlaneGeometry(w, d, 8, 8), wetPaving, x, 0.012, z, { castShadow: false });
    slick.rotation.x = -Math.PI / 2;
    const snow = mesh(new T.PlaneGeometry(w, d, 1, 1), snowMat, x, 0.042, z, { castShadow: false });
    snow.rotation.x = -Math.PI / 2;
    reflectiveAreas.push({ puddle, slick, snow, rx: w * 0.5, rz: d * 0.5, phase: x * 1.17 + z * 0.43 });
  }
  for (let i = 0; i < 4; i++) {
    const ripple = mesh(
      new T.TorusGeometry(1, 0.018, 6, 48),
      new T.MeshBasicMaterial({ color: 0xd9eef3, transparent: true, opacity: 0.28 }),
      fountainX, 0.62, fountainS,
      { castShadow: false }
    );
    ripple.rotation.x = Math.PI / 2;
    reflectiveAreas.push({ ripple, phase: i * Math.PI * 0.5 });
  }
  const puddleLights = [
    new T.PointLight(0xffd5a0, 0, 26, 2),
    new T.PointLight(0x9ccce8, 0, 28, 2)
  ];
  puddleLights[0].position.set(0, 4, -25);
  puddleLights[1].position.set(-104, 4, -45);
  details.add(...puddleLights);

  // ------------------------------------------------ 9. B1 Jubilee Place Concourse & Shopfronts
  for (const [x, z, label] of [[-40, 41, 'Canada Place ↑'], [-40, -32, 'Cabot Place →'], [-40, -20, 'Jubilee Place ↑']]) {
    sign(label, x, -1.34, z, 7, z !== -20);
  }
  function floristDisplay(u, v, a) {
    const px = u - a * 0.58, pz = v;
    const stonePatch = mesh(new T.BoxGeometry(0.86, 0.018, 0.86), wetStone, px, -4.985, pz, { castShadow: false });
    stonePatch.name = 'Wharf florist wet stone';
    box(px, -4.72, pz, 0.42, 0.45, 0.42, 0x59666a);
    box(px, -4.48, pz, 0.46, 0.06, 0.46, 0xa7b0aa);
    for (let k = -1; k <= 1; k++) {
      const fx = px + k * 0.055, fz = pz + k * 0.13;
      box(fx, -4.25, fz, 0.055, 0.5, 0.055, 0x4f7048);
      box(fx, -3.98, fz, 0.16, 0.14, 0.16, [0xa44230, 0xeed494, 0x9b5b86][Math.abs(k + 1)]);
      const wrap = mesh(new T.CylinderGeometry(0.11, 0.2, 0.46, 8, 1, true), floristWrap, fx, -4.18, fz, { castShadow: false });
      wrap.name = 'Wharf florist wrapping';
    }
  }
  const suitOutline=new T.Shape();
  const half=[[0,.35],[.09,.35],[.29,.27],[.374,-.31],[.252,-.33],[.185,.08],[.203,-.36],[.032,-.36],[0,-.31]];
  suitOutline.setFromPoints([...half,...half.slice(1,-1).reverse().map(([x,y])=>[-x,y])]
    .map(([x,y])=>new T.Vector2(x,y)));
  const suit=new T.ExtrudeGeometry(suitOutline,{depth:.13,bevelSize:.012,bevelThickness:.014,bevelSegments:2});
  suit.center();
  function tailorDisplay(u, v, a) {
    const px = u - a * 0.62, pz = v;
    const rail = mesh(new T.CylinderGeometry(0.025, 0.025, 1.5, 8), warmMetal, px, -2.25, pz, { castShadow: false });
    rail.name = 'Wharf tailor rail';
    rail.rotation.x = Math.PI / 2;
    const jacket = mesh(suit, tailorFabric, px, -3.02, pz - 0.25);
    jacket.rotation.y=-a*Math.PI/2;
    jacket.name = 'Wharf tailor jacket';
    box(px,-3.39,pz+.55,.084,1.44,.55,0xb9a77f);
    box(px, -4.55, pz + 0.55, 0.5, 0.8, 0.5, 0x6b4a32);
    box(px, -4.12, pz + 0.55, 0.56, 0.08, 0.56, 0xb9a77f);
    const fitting = mesh(new T.PlaneGeometry(0.49, 1.36), mirror, px - a * 0.044, -3.39, pz + 0.55, { castShadow: false });
    fitting.name = 'Wharf fitting mirror';
    fitting.rotation.y = -a * Math.PI / 2;
  }
  const shops=Object.keys(finishes);
  const mallContacts=[];
  const windowStart=details.children.length;
  const windowBatch=createInstancedCollector(details,'Jubilee displays');
  const display=displayKit(windowBatch,box);
  for (const [x, z] of tiles) {
    for (let i = -4; i <= 4; i += 2) {
      box(x + i, -4.999, z, 0.006, 0.002, 10, 0xada293);
      box(x, -4.999, z + i, 10, 0.002, 0.006, 0xada293);
    }
    for (const k of [-1, 1]) box(x + k * 2.7, -4.996, z, 0.09, 0.003, 10, 0x76614c);
    pavingBox(mallPaving, x, -5.1, z, 10, 0.2, 10, 0xddd4c4);
    // Suspended ceiling panels finish the slab underside and set out a readable
    // bay rhythm above the shopfronts.
    box(x, -0.4, z, 10, 0.06, 10, 0xcac2b2);
    for (let i = -2.5; i <= 2.5; i += 2.5) {
      box(x + i, -0.434, z, 0.022, 0.012, 10, 0x9d9688);
      box(x, -0.434, z + i, 10, 0.012, 0.022, 0x9d9688);
    }
    for (const [sa, sb] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      if (tiles.some(([u, v]) => u === x + sa * 10 && v === z + sb * 10)) continue;
      if (sb === 1 && gates.some(([u, v]) => x === u && z === v)) continue;
      box(x + sa * 4.84, -0.56, z + sb * 4.84, sa ? 0.3 : 10, 0.34, sb ? 0.3 : 10, 0x5c5448);
    }
    for (const k of [-1, 1]) {
      // Recessed aluminium channel and a small expansion joint at each bay.
      box(x + 3*k, -.417, z, .47, .12, 10, 0x48433e);
      box(x + 3*k, -.479, z, .32, .036, 9.91, 0xffefd0, true);
      box(x + 3.26*k, -.458, z, .045, .045, 10, 0xb9ac98);
    }
    for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      if (tiles.some(([u, v]) => u === x + a * 10 && v === z + b * 10)) continue;
      const gate = b === 1 && gates.some(([u, v]) => x === u && z === v);
      const index = Math.abs(x / 10 + z / 10 + 2 * a + b) % shops.length;

      const florist = x === -40 && z === 30 && a === 1;
      const tailor = x === -40 && z === 30 && a === -1;
      const shop=florist?'FLORIST':tailor?'TAILOR':shops[index];
      const [frame,backing]=finishes[shop];
      const retail=!gate && (x !== 0 || z !== 50);
      if (retail) {
        box(x+a*4.86,-.94,z+b*4.86,a?.14:10,.86,b?.14:10,frame);
        const fascia = sign(shop, x + a * 4.76, -0.94, z + b * 4.76, 5, b === -1,{bg:'#'+frame.toString(16).padStart(6,'0')});
        const cx=x+a*4.55,cz=z+b*4.55;
        mallContacts.push([[cx-b*5,cz-a*5],[cx+b*5,cz+a*5]]);
        fascia.name='Jubilee fascia '+shop;
        if (a) fascia.rotation.y = -a * Math.PI / 2;
      }
      for (let j = -4; j <= 4; j += 2) {
        if (gate && j >= -2) continue;
        const u = x + a * 5 + b * j, v = z + b * 5 + a * j;
        box(u, -2.7, v, a ? 0.12 : 2, 4.6, b ? 0.12 : 2, steel);
        const openShop = j === 0 && (
          (x === -40 && z === 30 && (a === 1 || a === -1)) ||
          (x === -40 && z === 0 && a === 1)
        );
        if (openShop) {
          box(u - a * 0.62, -3.15, v - b * 0.62, a ? 0.85 : 1.55, 2.55, b ? 0.85 : 1.55, 0x2a2118);
          box(u - a * 0.06, -4.97, v - b * 0.06, a ? 0.14 : 1.55, 0.028, b ? 0.14 : 1.55, 0xb4925c);
        } else if (tailor) {
          const pane = mesh(new T.BoxGeometry(a ? 0.1 : 1.88, 3, b ? 0.1 : 1.88), tailorWarm, u - a * 0.1, -3, v, { castShadow: false });
          pane.name = 'Wharf tailor warm window';
        } else if (!openShop) {
          box(u - a * 0.1, -3, v - b * 0.1, a ? 0.1 : 1.88, 3, b ? 0.1 : 1.88, retail ? backing : steel);
        }
        if (x === 0 && z === 50) {
          box(u - a * 0.18, -2.72, v - b * 0.18, a ? 0.18 : 1.9, 4.4, b ? 0.18 : 1.9, 0x939fa1);
          continue;
        }
        if (retail) {
          if (j === 0) {
            box(u - a * 0.06, -4.988, v - b * 0.06, a ? 0.2 : 1.94, 0.024, b ? 0.2 : 1.94, 0xb4925c);
          } else {
            box(u - a * 0.03, -4.82, v - b * 0.03, a ? 0.1 : 1.95, 0.36, b ? 0.1 : 1.95, 0x2f3539);
            box(u - a * 0.055, -4.63, v - b * 0.055, a ? 0.11 : 1.95, 0.04, b ? 0.11 : 1.95, 0xb4925c);
          }
          if (j && florist) floristDisplay(u, v, a);
          if (j && tailor) tailorDisplay(u, v, a);
          display(shop,u,v,a,b,j,florist||tailor);
        }
        box(u - a * 0.14, -1.34, v - b * 0.14, a ? 0.12 : 2, 0.13, b ? 0.12 : 2, gold, true);
      }
    }
  }
  const mallSpeakers = [];
  for (const [x, z] of [[-40, 20], [-40, -10], [-10, 50], [30, -40]]) {
    box(x, -1.15, z, 0.62, 0.16, 0.32, 0x1c2228);
    mallSpeakers.push({ x, y: -1.15, z: -(origin + z) });
  }
  registerWorldSpeakers('wharf-mall', mallSpeakers);
  windowBatch.flush();
  const contactStrip=groundContacts(mallContacts,()=>-5.032);
  contactStrip.material.side=T.DoubleSide;
  details.add(contactStrip);
  const windowMeshes=details.children.slice(windowStart);
  const fascias=group.children.filter(o=>o.name.startsWith('Jubilee fascia '));
  for (let i = -3; i <= 3; i += 2) {
    box(i, -4.45, 47.5, 0.4, 1.1, 1.7, silver);
    box(i, -3.86, 47.5, 0.42, 0.12, 1.73, steel);
    box(i, -3.77, 48, 0.25, 0.06, 0.25, 0xf5c23b, true);
    box(i, -2.7, 45.45, 0.52, 4.6, 0.6, steel);
  }
  sign('Jubilee   ·   Baker Street', 0, -1.45, 46, 7, true);

  // ------------------------------------------------ 10. Structural Curtain-Wall, Static & Metric Batches
  const curtain = new T.MeshStandardMaterial({ envMapIntensity: 1.45, name: 'wharf-curtain-wall' });
  curtain.onBeforeCompile = shader => {
    const varying = 'varying vec3 vBay;\n';
    shader.vertexShader = varying + shader.vertexShader.replace('#include <begin_vertex>', `
      #include <begin_vertex>
      vec3 dims=vec3(instanceMatrix[0].x,instanceMatrix[1].y,instanceMatrix[2].z);
      vec3 metre=position*dims;
      vBay=vec3((abs(normal.x)>.5?metre.z:metre.x)/3.,(metre.y+.5*dims.y)/4.,
                step(80.,dims.y)*step(abs(normal.y),.1));`);
    shader.fragmentShader = varying + shader.fragmentShader
      .replace('#include <roughnessmap_fragment>', `
        #include <roughnessmap_fragment>
        float wharfGlassMask = 0.0;
        if(vBay.z>.5){
          float bayX = floor(vBay.x);
          float bayY = floor(vBay.y);
          float shade = fract(sin(dot(vec2(bayX, bayY), vec2(17.37, 36.73))) * 413.1);
          float blind = fract(sin(dot(vec2(bayX * 0.5, bayY), vec2(91.7, 13.3))) * 271.9);
          float sill = smoothstep(.18, .25, fract(vBay.y));
          float mullion = smoothstep(.04, .08, fract(vBay.x)) * (1.0 - smoothstep(.92, .96, fract(vBay.x)));
          wharfGlassMask = sill * mullion;
          float blindDrop = step(0.35 + blind * 0.55, fract(vBay.y));
          diffuseColor.rgb *= mix(.34, .62 + shade * .34 + blindDrop * .12, wharfGlassMask);
          roughnessFactor = mix(.42, .075 + shade * .045, wharfGlassMask);
        }`)
      .replace('#include <metalnessmap_fragment>', `
        #include <metalnessmap_fragment>
        if(vBay.z>.5){
          metalnessFactor = mix(.38, .16, wharfGlassMask);
        }`);
  };
  const opaque = new T.MeshStandardMaterial({ roughness: 0.52, metalness: 0.25 });
  for (const [items, material] of [[structure, curtain], [blocks, opaque], [lights, new T.MeshBasicMaterial()]]) {
    const batch = new T.InstancedMesh(new T.BoxGeometry(), material, items.length);
    items.forEach(([x, y, z, w, h, d, c], i) => {
      batch.setMatrixAt(i, new T.Matrix4().makeScale(w, h, d).setPosition(x, y, z));
      batch.setColorAt(i, new T.Color(c));
    });
    batch.castShadow = items === structure;
    if (batch.castShadow) batch.name = 'Wharf structure';
    batch.receiveShadow = true;
    group.add(batch);
  }

  const unit = new T.BoxGeometry();
  const streetPavingMesh = metricBoxes(unit, pavingMaterial, streetPaving);
  streetPavingMesh.name = 'Wharf street paving';
  streetPavingMesh.castShadow = true;
  streetPavingMesh.receiveShadow = true;
  group.add(streetPavingMesh);

  const mallPavingMesh = metricBoxes(unit, mallPavingMaterial, mallPaving);
  mallPavingMesh.name = 'Wharf mall paving';
  // B1 shares the street scene, not a room light plan. The two luminous
  // slots are periodic, so reflect them analytically in the polished aggregate.
  if (S['honed-stone']) {
    const floor = mallPavingMesh.material;
    floor.customProgramCacheKey = () => 'jubilee-strip-reflection';
    floor.onBeforeCompile = shader => {
      const varying = 'varying float vMallX;\n';
      shader.vertexShader = varying + shader.vertexShader.replace('#include <begin_vertex>', `
        #include <begin_vertex>
        vMallX = position.x;`);
      shader.fragmentShader = varying + shader.fragmentShader.replace('#include <aomap_fragment>', `
        vec3 mallRay = reflect(-normalize(vViewPosition + vec3(1e-6)),normal) * mat3(viewMatrix);
        float mallHit = vMallX + 4.5 * mallRay.x / max(mallRay.y,.1);
        float slotGap = abs(abs(mod(mallHit+5.,10.)-5.)-3.);
        float blur = .22 + material.roughness * 1.55 + min(1.,fwidth(mallHit));
        float slotGlow = (1.-smoothstep(.0,blur,slotGap)) * smoothstep(.1,.32,mallRay.y);
        float underLamp = abs(abs(mod(vMallX+5.,10.)-5.)-3.);
        reflectedLight.indirectDiffuse *= .87+.27*(1.-smoothstep(.0,2.7,underLamp));
        reflectedLight.indirectSpecular += vec3(.19,.16,.12)*slotGlow;
        #include <aomap_fragment>`);
    };
  }
  mallPavingMesh.castShadow = false;
  mallPavingMesh.receiveShadow = true;
  group.add(mallPavingMesh);
  unit.dispose();

  const panes = towerWindows.toGeometries()['window-warm'];
  if (panes) {
    towerWindowBatch = new T.Mesh(panes, S['room-window-warm'] ?? towerWindowMaterial);
    towerWindowBatch.name = 'Wharf tower windows';
    towerWindowBatch.castShadow = false;
    towerWindowBatch.receiveShadow = false;
    towerWindowBatch.visible = false;
    group.add(towerWindowBatch);
  }

  // ------------------------------------------------ 11. Live Animation Loop (Escalators, Clocks, Water & Cells)
  const stepMat = new T.Matrix4();
  const noseMat = new T.Matrix4();
  const handObj = new T.Object3D();
  const reflLook = new T.Vector3();
  let simTime = 0;
  let lastEnv = null;

  function updateEscalators(t) {
    let idx = 0;
    for (let g = 0; g < gates.length; g++) {
      const [gx, gz] = gates[g];
      // East lane (-1.40) moves DOWN (-0.75 m/s along +s), West lane (+1.40) moves UP (+0.75 m/s along +s)
      for (const [laneX, dir] of [[-1.40, -1], [1.40, 1]]) {
        const travel = treadOffset(t, beltRate * dir);
        for (let s = 0; s < stepsPerLane; s++) {
          const dist = s * treadPitch + travel;
          const localS = gz + 5.0 + dist;
          const y = treadTop(dist) - .08;
          stepMat.makeTranslation(gx + laneX, y, -localS);
          treadMesh.setMatrixAt(idx, stepMat);
          // Yellow safety demarcation sits cleanly along the exposed top-north step nosing on both lanes
          noseMat.makeTranslation(gx + laneX, y + 0.083, -(localS - 0.145));
          noseMesh.setMatrixAt(idx, noseMat);
          idx++;
        }
      }
    }
    treadMesh.instanceMatrix.needsUpdate = true;
    noseMesh.instanceMatrix.needsUpdate = true;
  }

  function updateClocks(t) {
    // Late November London dusk baseline: 16:45:00 + elapsed simulation seconds
    const baseSeconds = 16 * 3600 + 45 * 60 + t;
    for (let i = 0; i < clockHandSlots.length; i++) {
      const c = clockHandSlots[i];
      const localSec = baseSeconds + c.offsetHours * 3600;
      const secs = ((localSec % 60) + 60) % 60;
      const mins = (((localSec / 60) % 60) + 60) % 60;
      const hrs = (((localSec / 3600) % 12) + 12) % 12;
      const faceYaw = c.side < 0 ? Math.PI : 0;

      handObj.position.set(c.x, c.y, c.z);
      handObj.rotation.set(0, faceYaw, -(hrs / 12) * Math.PI * 2);
      handObj.updateMatrix();
      clockHourMesh.setMatrixAt(i, handObj.matrix);

      handObj.position.set(c.x, c.y, c.z + c.side * 0.008);
      handObj.rotation.set(0, faceYaw, -(mins / 60) * Math.PI * 2);
      handObj.updateMatrix();
      clockMinMesh.setMatrixAt(i, handObj.matrix);

      handObj.position.set(c.x, c.y, c.z + c.side * 0.015);
      handObj.rotation.set(0, faceYaw, -(secs / 60) * Math.PI * 2);
      handObj.updateMatrix();
      clockSecMesh.setMatrixAt(i, handObj.matrix);
    }
    clockHourMesh.instanceMatrix.needsUpdate = true;
    clockMinMesh.instanceMatrix.needsUpdate = true;
    clockSecMesh.instanceMatrix.needsUpdate = true;
  }

  // Initialize deterministic pose at t = 0 so initial builds & tests have finite matrices
  updateEscalators(0);
  updateClocks(0);

  function updateWeather(state = {}) {
    weather.film = T.MathUtils.clamp(state.film ?? state.rain ?? 0, 0, 1);
    weather.puddles = T.MathUtils.clamp(state.puddles ?? weather.film * 0.35, 0, 1);
    weather.snow = T.MathUtils.clamp(state.snow ?? 0, 0, 1);
    weather.evening = !!state.evening;
    weather.rain = T.MathUtils.clamp(state.rain ?? 0, 0, 1);

    const wet = weather.film, snow = weather.snow, night = weather.evening;
    if (towerWindowBatch) towerWindowBatch.visible = night;
    wetPaving.roughness = T.MathUtils.lerp(0.76, 0.19, wet);
    wetPaving.metalness = 0.025 + wet * 0.18;
    wetPaving.color.setRGB(0.74 - 0.08 * wet, 0.72 - 0.04 * wet, 0.67 + 0.08 * wet);
    puddleMat.opacity = 0.08 + weather.puddles * 0.54;
    puddleMat.roughness = 0.3 - weather.puddles * 0.23;
    snowMat.opacity = .64 * T.MathUtils.smoothstep(snow,.06,.94);

    for (const area of reflectiveAreas) {
      if (area.ripple) {
        const a = (simTime * 0.72 + area.phase) % (Math.PI * 2);
        const scale = 0.22 + (a / (Math.PI * 2)) * 1.35;
        area.ripple.scale.setScalar(scale);
        area.ripple.material.opacity = (0.10 + weather.rain * 0.22) * (1 - a / (Math.PI * 2));
        continue;
      }
      area.puddle.material = puddleMat;
      area.puddle.visible = weather.puddles > 0.025;
      area.slick.material = wetPaving;
      area.slick.visible = wet > 0.025;
      area.snow.material = snowMat;
      area.snow.visible = snow > 0.06;
      area.puddle.scale.set(
        area.rx * (1 + Math.sin(simTime * 0.45 + area.phase) * weather.rain * 0.015),
        area.rz * (1 + Math.cos(simTime * 0.37 + area.phase) * weather.rain * 0.018),
        1
      );
    }

    const outside=1-T.MathUtils.smoothstep(state.mallBlend??0,0,.65);
    const glint = outside*((night ? 0.85 : 0.16) + wet * 0.9);
    puddleLights[0].intensity = glint;
    puddleLights[1].intensity = glint * 0.7;

    // Warm overhead canopy downlights ramp smoothly at night & backlit clock dials brighten
    const canopyIntensity = night ? 46.0 : (wet > 0.3 ? 6.5 : 1.4);
    for (const light of canopyLights) light.intensity = outside * canopyIntensity;
    for (const dMat of clockDialMats) dMat.emissiveIntensity = night ? 0.65 : 0.08;
    lobbyWarmMat.emissiveIntensity = night ? 1.35 : 0.38;
    warmLedMat.color.setHex(0xffe7bd).multiplyScalar(night ? 2.45 : .82);
    wash.visible = night && outside > .02;
    washMat.opacity = outside * (.22 + .06*wet - .08*snow);
    spillMesh.visible = outside > 0.02 && (night || wet > 0.3);
    spillMat.opacity = outside * (night ? 0.36 : wet * 0.12);

    return weather;
  }

  return {
    group,
    details,
    dockWaterMesh,
    get generation() { return cellStreamer.generation; },
    get elapsed() { return simTime; },
    update(dt = 0, state = {}, envState = null, camera = null, active = true) {
      const stepDt = Number.isFinite(dt) ? advanceEscalators(dt) : 0;
      simTime += stepDt;
      if (envState) lastEnv = envState;
      // The slab occludes window props from the plaza. Keep the four
      // entrance sightlines live for anyone looking down a flight.
      if(camera){
        const show=camera.position.y<1 || gates.some((gate)=>
          Math.abs(camera.position.x-gate[0])<7 && Math.abs(-camera.position.z-origin-gate[1]-14)<16);
        for(const m of windowMeshes)m.visible=show;
        for(const m of fascias)m.visible=show && !group.userData.hideFascias;
      }
      updateEscalators(simTime);
      updateClocks(simTime);
      updateWeather(state);
      dockWaterMat.userData.sync(simTime, lastEnv, dockReflector);
      if (camera) cellStreamer.update(camera, active);
      return weather;
    },
    renderReflection(scene, camera, hiddenObjects = [], quality = null) {
      if (!dockReflector || !group.visible) return;
      // Only pay the planar reflection pass when above water AND facing/near North Dock or South Dock.
      const localS = -camera.position.z - origin;
      camera.getWorldDirection(reflLook);
      const seesSouthDock = localS > 48 && (localS > 98 || reflLook.z < 0.25);
      const seesNorthDock = localS < -48 && (localS < -98 || reflLook.z > -0.25);
      if (camera.position.y < -0.5 || (!seesSouthDock && !seesNorthDock)) {
        dockReflector.reset();
        dockWaterMat.userData.sync(simTime, lastEnv, dockReflector);
        return;
      }
      dockReflector.render(scene, camera, dockWaterMesh, hiddenObjects, quality);
      dockWaterMat.userData.sync(simTime, lastEnv, dockReflector);
    },
    updateWeather,
    dispose() {
      dockReflector?.dispose();
      cellStreamer.dispose();
    }
  };
}
