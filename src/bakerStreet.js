// Baker Street Underground Station, Chiltern Court, Marylebone Road, and the
// University of Westminster Marylebone Campus (35 Marylebone Road) at 1:1 scale.
// Staged south of Wembley (s = 2480..2690) on a levelled Zone 1 urban datum (y = 0)
// and compiled through the $threejs-procedural-architecture grammar + Poly Haven POM relief.

import * as THREE from 'three';
import { isMetricSurface, metricBoxes, groundContacts } from './surfaceBoxes.js';
import { streetTreePrototypes, createFoliageMaterial, createBarkMaterial } from './vegetation.js';
import {
  KitMeshWriter,
  createArchitecturePlan,
  compileArchitecturePlan,
  emitCompiledArchitecture
} from './proceduralArchitecture.js';

export const BAKER = {
  x0: -70,
  x1: 140,
  s0: 2480,
  s1: 2690,
  // Marylebone Road (A501): 30 m dual carriageway between kerbs, running east-west.
  roadS: 2568,
  roadW: 30,
  // South pavement: University of Westminster Marylebone Campus frontage (35 Marylebone Rd).
  uniFront: 2596,
  uniDoorX: 24,
  // North pavement: Baker Street Underground station & Chiltern Court frontage.
  stationFront: 2540,
  stationDoorX: 18,
  bakerX: 78
};

const { x0, x1, s0, s1, roadS, roadW, uniFront, uniDoorX, stationFront, stationDoorX, bakerX } = BAKER;
const kerbS = roadW / 2;

export function bakerStreetAt(x, s) {
  return x >= x0 + 1.2 && x <= x1 - 1.2 && s >= s0 + 1.2 && s <= s1 - 1.2;
}

export function bakerPlace(x, s) {
  if (!bakerStreetAt(x, s)) return '';
  if (Math.abs(s - roadS) < kerbS - 0.4) return 'Marylebone Road';
  if (s > roadS) return x > bakerX - 6 ? 'Baker Street' : 'University of Westminster';
  return x > bakerX - 6 ? 'Baker Street North' : 'Baker Street station';
}

export function bakerBlocked(x, s) {
  // University of Westminster: four building bars around a covered courtyard.
  // The central court is walkable; only the front portal recess is open.
  if (s > uniFront + 0.35 && s < uniFront + 62 && x > -46 && x < 96) {
    const bar = 16.12;
    const frontBar = s < uniFront + bar;
    const backBar = s > uniFront + 62 - bar;
    const sideBar = (x < -46 + bar || x > 96 - bar) && !frontBar && !backBar;
    if (frontBar || backBar || sideBar) {
      if (!(frontBar && Math.abs(x - uniDoorX) < 3.6 && s < uniFront + 4.4)) return true;
    }
  }
  // Baker Street Station block, with its recessed subway entrance portal left open.
  if (s < stationFront - 0.35 && s > stationFront - 28 && x > -8 && x < 52) {
    if (!(Math.abs(x - stationDoorX) < 3.5 && s > stationFront - 4.1)) return true;
  }
  // Chiltern Court mansion block, west of the station entrance.
  if (x < -10 && x > -62 && s < stationFront - 0.35 && s > stationFront - 34) return true;
  // NE Baker Street corner mansion block, east of Baker Street north arm.
  if (x > 86 && x < 138 && s < stationFront - 0.35 && s > stationFront - 32) return true;
  // Terraces closing the east and west ends of the Marylebone / Baker Street block.
  if (x > 108 && s > roadS + kerbS + 1.5 && s < s1 - 4) return true;
  if (x < -58 && s > s0 + 4 && s < s1 - 4) return true;
  return false;
}

function makeBannerCanvas(width, height, draw) {
  const c = document.createElement('canvas');
  c.width = width;
  c.height = height;
  draw(c.getContext('2d'), width, height);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

function fitText(g, text, x, y, maxW, size, color, weight = 800) {
  let sz = size;
  g.fillStyle = color;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.font = `${weight} ${sz}px Arial`;
  while (g.measureText(text).width > maxW && sz > 9) {
    sz -= 1;
    g.font = `${weight} ${sz}px Arial`;
  }
  g.fillText(text, x, y);
}

export function buildBakerStreetScene(scene, surfaces) {
  const S = surfaces.materials;
  const group = new THREE.Group();
  group.name = 'bakerStreetAndWestminsterUni';

  const blocks = [];
  const walls = [];
  const lamps = [];
  const obj = new THREE.Object3D();

  function put(color, key) {
    obj.updateMatrix();
    blocks.push([obj.matrix.clone(), new THREE.Color(color), key]);
  }
  function box(x, y, s, w, h, d, c = 0xffffff, key = 'paint', solid = false, ry = 0) {
    obj.position.set(x, y, -s);
    obj.scale.set(w, h, d);
    obj.rotation.set(0, ry, 0);
    put(c, key);
    if (solid) walls.push([x - w / 2 - 0.28, x + w / 2 + 0.28, s - d / 2 - 0.28, s + d / 2 + 0.28]);
  }

  function signPlane(tex, x, y, s, w, h, ry = 0, doubleSide = false) {
    const m = new THREE.Mesh(
      new THREE.PlaneGeometry(w, h),
      new THREE.MeshBasicMaterial({ map: tex, side: doubleSide ? THREE.DoubleSide : THREE.FrontSide })
    );
    m.position.set(x, y, -s);
    m.rotation.y = ry;
    group.add(m);
    return m;
  }

  // ------------------------------------------------ 1. Marylebone Road & Baker Street Carriageways & Pavements
  // Metric UVs -> Poly Haven CC0 asphalt, granite flags & Portland stone kerbs with POM relief
  box((x0 + x1) / 2, 0.018, roadS, x1 - x0, 0.036, roadW, 0x6b7075, 'asphalt');
  for (const side of [-1, 1]) {
    // Interrupted kerb at Baker Street junction (x = 72..84)
    box((x0 + bakerX - 6) / 2, 0.045, roadS + side * kerbS, (bakerX - 6) - x0, 0.055, 0.32, 0xffffff, 'stone');
    box((bakerX + 6 + x1) / 2, 0.045, roadS + side * kerbS, x1 - (bakerX + 6), 0.055, 0.32, 0xffffff, 'stone');
    for (const inset of [0.52, 0.80]) {
      box((x0 + bakerX - 8) / 2, 0.042, roadS + side * (kerbS - inset), (bakerX - 8) - x0 - 4, 0.01, 0.09, 0xd83b2d, 'paint-matte');
    }
  }

  // Central A501 Marylebone Road granite median islands & pedestrian crossing refuge
  for (const [ix0, ix1] of [[-52, uniDoorX - 5.2], [uniDoorX + 5.2, bakerX - 9], [bakerX + 9, x1 - 8]]) {
    const iw = ix1 - ix0, icx = (ix0 + ix1) * 0.5;
    box(icx, 0.055, roadS, iw, 0.075, 1.85, 0xdad6cc, 'granite');
    box(icx, 0.095, roadS, iw - 0.3, 0.02, 1.45, 0xc8c3b8, 'stone');
  }
  // Lane dashes along eastbound & westbound carriageways
  for (const laneS of [roadS - 7.5, roadS + 7.5]) {
    for (let lx = x0 + 8; lx < x1 - 8; lx += 8.5) {
      if (Math.abs(lx - uniDoorX) < 6 || Math.abs(lx - bakerX) < 8) continue;
      box(lx, 0.042, laneS, 3.1, 0.01, 0.14, 0xe6e4dc, 'paint-matte');
    }
  }
  // Signalised pedestrian crossing linking Baker Street Station (x=18..24) to Westminster Uni (x=24)
  for (let i = -6; i <= 6; i++) {
    box(uniDoorX + i * 0.62, 0.044, roadS - 7.4, 0.42, 0.012, 11.8, 0xf2f2ee, 'paint-matte');
    box(uniDoorX + i * 0.62, 0.044, roadS + 7.4, 0.42, 0.012, 11.8, 0xf2f2ee, 'paint-matte');
  }
  // Tactile blister strips at crossing thresholds
  for (const cs of [roadS - kerbS + 0.6, roadS + kerbS - 0.6]) {
    box(uniDoorX, 0.068, cs, 8.2, 0.014, 0.85, 0xd7b972, 'paint-matte');
  }

  // Baker Street north-south carriageway intersecting Marylebone Road at x = 78
  box(bakerX, 0.018, (roadS + kerbS + s1) / 2, 12.4, 0.036, s1 - (roadS + kerbS), 0x6b7075, 'asphalt');
  box(bakerX, 0.018, (s0 + roadS - kerbS) / 2, 12.4, 0.036, (roadS - kerbS) - s0, 0x6b7075, 'asphalt');
  for (const side of [-1, 1]) {
    box(bakerX + side * 6.2, 0.045, (roadS + kerbS + s1) / 2, 0.3, 0.055, s1 - roadS - kerbS - 1, 0xffffff, 'stone');
    box(bakerX + side * 6.2, 0.045, (s0 + roadS - kerbS) / 2, 0.3, 0.055, (roadS - kerbS) - s0 - 1, 0xffffff, 'stone');
  }

  // Broad London granite/York flagstone pavements along north & south Marylebone Road + Baker Street
  box((x0 + bakerX - 6.2) / 2, 0.032, (stationFront - 4 + roadS - kerbS) / 2, (bakerX - 6.2) - x0, 0.044, (roadS - kerbS) - (stationFront - 4), 0xffffff, 'paving');
  box((bakerX + 6.2 + x1) / 2, 0.032, (stationFront - 4 + roadS - kerbS) / 2, x1 - (bakerX + 6.2), 0.044, (roadS - kerbS) - (stationFront - 4), 0xffffff, 'paving');
  box((x0 + bakerX - 6.2) / 2, 0.032, (uniFront + 5 + roadS + kerbS) / 2, (bakerX - 6.2) - x0, 0.044, (uniFront + 5) - (roadS + kerbS), 0xffffff, 'paving');
  box((bakerX + 6.2 + x1) / 2, 0.032, (uniFront + 5 + roadS + kerbS) / 2, x1 - (bakerX + 6.2), 0.044, (uniFront + 5) - (roadS + kerbS), 0xffffff, 'paving');
  box((bakerX - 6.2 + 96) / 2 - 4, 0.032, (uniFront + s1) / 2, 8.5, 0.044, s1 - uniFront, 0xffffff, 'paving');
  box(102, 0.032, (roadS + kerbS + s1) / 2, 12, 0.044, s1 - (roadS + kerbS), 0xffffff, 'paving');

  // ------------------------------------------------ 2. Procedural Architecture Compilation
  const writer = new KitMeshWriter();
  const contactRings = [];

  function addBakerBuilding(spec) {
    const plan = createArchitecturePlan({
      groundY: 0,
      baseY: -0.6,
      detailLevel: 'hero',
      ...spec
    });
    compileArchitecturePlan(plan, writer);
    const cosR = Math.abs(Math.cos(spec.ry || 0));
    const sinR = Math.abs(Math.sin(spec.ry || 0));
    const hw = (spec.width * cosR + spec.depth * sinR) * 0.5;
    const hd = (spec.width * sinR + spec.depth * cosR) * 0.5;
    contactRings.push([
      [spec.x - hw, spec.s - hd],
      [spec.x + hw, spec.s - hd],
      [spec.x + hw, spec.s + hd],
      [spec.x - hw, spec.s + hd]
    ]);
  }

  // A. University of Westminster · Marylebone Campus (35 Marylebone Road)
  // 142 m frontage (x = -46..96) x 62 m deep (s = 2596..2658), estimated
  // two-storey concrete podium (0..7.3 m) + five-storey teaching block (7.3..25.05 m).
  // The reference shows a concrete megastructure, not a Portland-stone base.
  addBakerBuilding({
    seed: 3501,
    x: 25,
    s: uniFront + 31,
    width: 142,
    depth: 62,
    ry: 0, // Front faces North (-s = +Z) onto Marylebone Road at s = 2596
    bayWidth: 3.6,
    podiumFloors: 2,
    podiumFloorHeight: 3.65,
    floors: 7,
    floorHeight: 3.55,
    crownFloors: 0,
    archetype: 'modernist-civic-campus',
    footprintStyle: 'courtyard-block',
    wallSlot: 'concrete',
    podiumSlot: 'concrete',
    trimSlot: 'concrete',
    frameSlot: 'metal-dark',
    setback: 1.15,
    balconyDensity: 0,
    roofEquipmentDensity: 0.78,
    entrancePortal: { side: 'front', centerU: uniDoorX - 25, width: 8.6, depth: 4.8, height: 5.2 }
  });

  // Signature Marylebone Road concrete frame: deep horizontal overhangs,
  // a covered central court, external escape stairs and roof guardrails.
  // These are visible reference cues; their dimensions remain estimates.
  const uniBar = 16.12;
  const courtW = 142 - uniBar * 2;
  const courtD = 62 - uniBar * 2;
  box(25, 7.3, uniFront + 31, courtW, 0.32, courtD, 0xffffff, 'concrete');
  for (let x = -35; x <= 85; x += 12) {
    box(x, 7.49, uniFront + 31, 0.16, 0.04, courtD - 1.2, 0x8ea4b0, 'glass-dark');
  }
  for (const y of [7.3, 10.85, 14.4, 17.95, 21.5, 25.05]) {
    box(25, y, uniFront - 0.72, 142, 0.28, 1.44, 0xffffff, 'concrete');
  }
  box(uniDoorX, 5.2, uniFront - 1.1, 10, 0.22, 2.2, 0xffffff, 'concrete');

  for (const [sx, dir] of [[-42.5, 1], [92.5, -1]]) {
    for (let floor = 0; floor < 7; floor++) {
      const base = floor * 3.55;
      const landingS = uniFront - 1.8;
      box(sx, base + 0.12, landingS, 3, 0.24, 1.4, 0xffffff, 'concrete');
      for (let step = 0; step < 12; step++) {
        const y = base + (step + 1) * (3.55 / 12);
        const stepS = landingS + dir * (step + 0.5) * 0.28;
        box(sx, y, stepS, 2.4, 0.16, 0.3, 0xffffff, 'concrete');
      }
      for (const railSide of [-1, 1]) {
        const railX = sx + railSide * 1.25;
        box(railX, base + 1.72, landingS + dir * 1.7, 0.055, 0.08, 3.8, 0x465368, 'metal-dark');
        for (let post = 0; post < 4; post++) {
          box(railX, base + 0.9, landingS + dir * (0.25 + post * 1.05), 0.055, 1.65, 0.055, 0x465368, 'metal-dark');
        }
      }
    }
  }
  for (const x of [-46, 96]) {
    for (let s = uniFront; s <= uniFront + 62; s += 3) {
      box(x, 25.65, s, 0.055, 1.15, 0.055, 0x465368, 'metal-dark');
    }
  }
  box(25, 26.2, uniFront, 142, 0.06, 0.06, 0x465368, 'metal-dark');
  box(25, 26.2, uniFront + 62, 142, 0.06, 0.06, 0x465368, 'metal-dark');

  // Rear student-hostel and Luxborough tower masses visible behind the
  // Marylebone Road teaching block. Their footprints/heights are estimates,
  // but the two-tower skyline is documented in the Survey of London.
  for (const tower of [
    { seed: 3511, x: -12, s: 2708, floors: 20 },
    { seed: 3512, x: 48, s: 2728, floors: 22 }
  ]) {
    addBakerBuilding({
      ...tower,
      width: 18,
      depth: 18,
      ry: 0,
      bayWidth: 3.2,
      podiumFloors: 1,
      podiumFloorHeight: 4.2,
      floorHeight: 3.1,
      crownFloors: 1,
      crownFloorHeight: 3.4,
      archetype: 'wembley-panel-tower',
      footprintStyle: 'rectangle',
      wallSlot: 'concrete',
      podiumSlot: 'concrete',
      trimSlot: 'concrete',
      frameSlot: 'metal-dark',
      setback: 0.4,
      crownSetback: 0.8,
      balconyDensity: 0,
      roofEquipmentDensity: 0.25
    });
  }

  // B. Baker Street Underground Station (Charles Clark Portland-stone classical Metropolitan frontage)
  // 60 m wide (x = -8..52) x 28 m deep (s = 2512..2540), facing South (+s) across Marylebone Road.
  addBakerBuilding({
    seed: 3502,
    x: 22,
    s: stationFront - 14,
    width: 60,
    depth: 28,
    ry: Math.PI, // Front faces South (+s = -Z) at s = 2540; centerU = 22 - 18 = +4.0
    bayWidth: 3.4,
    podiumFloors: 1,
    podiumFloorHeight: 5.3,
    floors: 3,
    floorHeight: 3.35,
    crownFloors: 1,
    crownFloorHeight: 1.35,
    archetype: 'classical-portland-station',
    footprintStyle: 'rectangle',
    wallSlot: 'stone',
    podiumSlot: 'stone',
    trimSlot: 'stone',
    setback: 0.28,
    crownSetback: 0.22,
    balconyDensity: 0,
    roofEquipmentDensity: 0.35,
    entrancePortal: { side: 'front', centerU: 22 - stationDoorX, width: 8.4, depth: 4.4, height: 4.6 }
  });

  // C. Chiltern Court (1929 Grade II buff-brick & Portland-stone mansion block above Baker St West)
  // 52 m wide (x = -62..-10) x 34 m deep (s = 2506..2540), 32 m tall with mansard attic crown.
  addBakerBuilding({
    seed: 3503,
    x: -36,
    s: stationFront - 17,
    width: 52,
    depth: 34,
    ry: Math.PI,
    bayWidth: 3.35,
    podiumFloors: 2,
    podiumFloorHeight: 3.85,
    floors: 8,
    floorHeight: 3.4,
    crownFloors: 1,
    crownFloorHeight: 3.2,
    archetype: 'edwardian-mansion',
    footprintStyle: 'l-shape',
    wallSlot: 'brick-buff',
    podiumSlot: 'stone',
    trimSlot: 'stone',
    setback: 0.35,
    crownSetback: 1.25,
    balconyDensity: 0.35,
    roofEquipmentDensity: 0.45
  });

  // D. NE Baker Street / Marylebone Road Edwardian Corner Mansion Block (x = 86..138, s = 2508..2540)
  addBakerBuilding({
    seed: 3504,
    x: 112,
    s: stationFront - 16,
    width: 52,
    depth: 32,
    ry: Math.PI,
    bayWidth: 3.3,
    podiumFloors: 2,
    podiumFloorHeight: 3.8,
    floors: 7,
    floorHeight: 3.3,
    crownFloors: 1,
    crownFloorHeight: 3.0,
    archetype: 'edwardian-mansion',
    footprintStyle: 'l-shape',
    wallSlot: 'brick-red',
    podiumSlot: 'stone',
    trimSlot: 'stone',
    setback: 0.3,
    crownSetback: 1.2,
    balconyDensity: 0.25
  });

  // E. SE Baker Street Georgian / Victorian Brick Terrace (x = 108..138, s = 2588..2682)
  addBakerBuilding({
    seed: 3505,
    x: 123,
    s: 2635,
    width: 94,
    depth: 30,
    ry: -Math.PI / 2, // Front faces East (-X) onto Baker Street
    bayWidth: 3.2,
    podiumFloors: 1,
    podiumFloorHeight: 4.2,
    floors: 6,
    floorHeight: 3.25,
    crownFloors: 1,
    crownFloorHeight: 2.8,
    archetype: 'london-terrace',
    footprintStyle: 'rectangle',
    wallSlot: 'brick-buff',
    podiumSlot: 'stone',
    trimSlot: 'stone',
    setback: 0.2,
    crownSetback: 0.9,
    balconyDensity: 0
  });

  // F. West Marylebone Red-Brick Mansion Terrace (x = -74..-58, s = 2586..2680)
  addBakerBuilding({
    seed: 3506,
    x: -66,
    s: 2633,
    width: 94,
    depth: 16,
    ry: Math.PI / 2, // Front faces West (+X) across Westminster courtyard lane
    bayWidth: 3.2,
    podiumFloors: 1,
    podiumFloorHeight: 4.1,
    floors: 5,
    floorHeight: 3.25,
    crownFloors: 0,
    archetype: 'london-terrace',
    footprintStyle: 'rectangle',
    wallSlot: 'brick-red',
    podiumSlot: 'stone',
    trimSlot: 'stone',
    setback: 0.15,
    balconyDensity: 0
  });

  emitCompiledArchitecture(group, S, writer);
  group.add(groundContacts(contactRings));

  // ------------------------------------------------ 3. Signage, Roundels, Trees & Street Furniture
  // University of Westminster main architectural fascia & campus monolith totem
  const uniFasciaTex = makeBannerCanvas(1024, 160, (g, w, h) => {
    g.fillStyle = '#0f2747';
    g.fillRect(0, 0, w, h);
    g.fillStyle = '#c8a24a';
    g.fillRect(0, h - 10, w, 10);
    fitText(g, 'UNIVERSITY OF WESTMINSTER', w / 2, h * 0.42, w - 70, 62, '#ffffff', 800);
    fitText(g, '35 MARYLEBONE ROAD  ·  ARCHITECTURE & CITIES', w / 2, h * 0.78, w - 120, 26, '#cbd8ea', 700);
  });
  box(uniDoorX, 6.22, uniFront - 0.36, 15.6, 1.24, 0.22, 0x0f2747, 'metal-dark');
  signPlane(uniFasciaTex, uniDoorX, 6.22, uniFront - 0.48, 15.2, 1.12, 0);

  // Freestanding Westminster campus totem beside entrance forecourt
  const uniTotemTex = makeBannerCanvas(256, 768, (g, w, h) => {
    g.fillStyle = '#0f2747';
    g.fillRect(0, 0, w, h);
    g.fillStyle = '#c8a24a';
    g.fillRect(18, 22, w - 36, 8);
    fitText(g, 'WESTMINSTER', w / 2, 82, w - 36, 30, '#ffffff', 900);
    fitText(g, 'MARYLEBONE', w / 2, 122, w - 42, 22, '#bdd0e8', 700);
    fitText(g, 'CAMPUS', w / 2, 152, w - 42, 22, '#bdd0e8', 700);
    g.strokeStyle = 'rgba(255,255,255,0.25)';
    g.lineWidth = 3;
    g.beginPath(); g.moveTo(28, 196); g.lineTo(w - 28, 196); g.stroke();
    ['ARCHITECTURE', 'FABRICATION LAB', 'EXHIBITION HALL', 'LIBRARY', 'LECTURE THEATRES'].forEach((line, idx) => {
      fitText(g, line, w / 2, 260 + idx * 62, w - 44, 21, '#f3f6fa', 700);
    });
    fitText(g, '35', w / 2, h - 82, w - 60, 66, '#c8a24a', 900);
  });
  box(uniDoorX - 6.2, 1.55, uniFront - 1.8, 0.96, 3.1, 0.24, 0x162231, 'metal-dark', true);
  signPlane(uniTotemTex, uniDoorX - 6.2, 1.6, uniFront - 1.93, 0.88, 2.85, 0);

  // Baker Street Station classical fascia + London Underground roundel street totem
  const bakerFasciaTex = makeBannerCanvas(1024, 160, (g, w, h) => {
    g.fillStyle = '#102952';
    g.fillRect(0, 0, w, h);
    g.strokeStyle = '#e1251b';
    g.lineWidth = 10;
    g.strokeRect(6, 6, w - 12, h - 12);
    fitText(g, 'BAKER STREET STATION', w / 2, h * 0.44, w - 90, 66, '#ffffff', 900);
    fitText(g, 'UNDERGROUND  ·  BAKERLOO · CIRCLE · HAMMERSMITH & CITY · JUBILEE · METROPOLITAN', w / 2, h * 0.80, w - 90, 24, '#d9e3f2', 700);
  });
  box(stationDoorX, 4.92, stationFront + 0.36, 11.4, 1.05, 0.22, 0x102952, 'metal-dark');
  signPlane(bakerFasciaTex, stationDoorX, 4.92, stationFront + 0.48, 11.0, 0.96, Math.PI);

  const roundelTex = makeBannerCanvas(512, 512, (g, w, h) => {
    g.fillStyle = '#f5f3ee';
    g.fillRect(0, 0, w, h);
    g.lineWidth = 56;
    g.strokeStyle = '#e1251b';
    g.beginPath();
    g.arc(w / 2, h / 2, 168, 0, Math.PI * 2);
    g.stroke();
    g.fillStyle = '#102c5c';
    g.fillRect(28, h / 2 - 48, w - 56, 96);
    fitText(g, 'BAKER STREET', w / 2, h / 2 + 2, w - 88, 50, '#ffffff', 900);
  });
  box(stationDoorX - 5.8, 2.05, stationFront + 2.5, 0.16, 4.1, 0.16, 0x222831, 'metal-dark', true);
  box(stationDoorX - 5.8, 3.65, stationFront + 2.5, 1.18, 1.18, 0.14, 0x102c5c, 'metal-dark');
  signPlane(roundelTex, stationDoorX - 5.8, 3.65, stationFront + 2.58, 1.08, 1.08, Math.PI);
  signPlane(roundelTex, stationDoorX - 5.8, 3.65, stationFront + 2.42, 1.08, 1.08, 0);

  // Chiltern Court Portland-stone crest plaque
  const chilternTex = makeBannerCanvas(512, 128, (g, w, h) => {
    g.fillStyle = '#e6dfd0';
    g.fillRect(0, 0, w, h);
    g.strokeStyle = '#7d7567';
    g.lineWidth = 6;
    g.strokeRect(8, 8, w - 16, h - 16);
    fitText(g, 'CHILTERN COURT', w / 2, h / 2 + 2, w - 48, 48, '#2b2925', 800);
  });
  signPlane(chilternTex, -36, 7.95, stationFront + 0.36, 5.4, 0.85, Math.PI);

  // Westminster / City of London street nameplates & wayfinding blades
  function streetBlade(x, s, heading, sub, ry = 0) {
    box(x, 1.68, s, 0.11, 3.36, 0.11, 0x232b34, 'metal-dark', true);
    box(x, 2.82, s, 2.85, 0.86, 0.12, 0x14263b, 'metal-dark', false, ry);
    const tex = makeBannerCanvas(512, 160, (g, w, h) => {
      g.fillStyle = '#f6f5f0';
      g.fillRect(0, 0, w, h);
      g.strokeStyle = '#1d242c';
      g.lineWidth = 8;
      g.strokeRect(6, 6, w - 12, h - 12);
      fitText(g, heading, w / 2, h * 0.38, w - 44, 46, '#14181d', 900);
      fitText(g, sub, w / 2, h * 0.76, w - 52, 30, '#c9261d', 800);
    });
    const dx = Math.sin(ry) * 0.075, ds = Math.cos(ry) * 0.075;
    signPlane(tex, x + dx, 2.82, s - ds, 2.75, 0.78, ry);
    signPlane(tex, x - dx, 2.82, s + ds, 2.75, 0.78, ry + Math.PI);
  }
  streetBlade(uniDoorX - 14.5, uniFront - 3.2, 'MARYLEBONE ROAD', 'CITY OF WESTMINSTER · NW1', 0);
  streetBlade(stationDoorX + 13.5, stationFront + 3.2, 'BAKER STREET', 'UNDERGROUND STATION · NW1', Math.PI);
  streetBlade(bakerX + 8.2, uniFront + 5.5, 'BAKER STREET', 'MARYLEBONE · W1', -Math.PI / 2);

  // Mature branched London Plane trees in flush cast-iron Silva Cell grilles (replacing old green boxes!)
  const barkMat = createBarkMaterial();
  const foliage = {
    palmate: createFoliageMaterial('palmate'),
    ovate: createFoliageMaterial('ovate')
  };
  const planeTrees = streetTreePrototypes(8);
  const treeCoords = [
    [-34, uniFront - 5.2], [-10, uniFront - 5.2], [8, uniFront - 5.2],
    [42, uniFront - 5.2], [64, uniFront - 5.2],
    [-42, stationFront + 5.2], [-18, stationFront + 5.2], [44, stationFront + 5.2], [96, stationFront + 5.2]
  ];
  treeCoords.forEach(([tx, ts], idx) => {
    box(tx, 0.04, ts, 1.85, 0.03, 1.85, 0x22262a, 'metal-dark');
    const proto = planeTrees[(idx * 3) % planeTrees.length];
    const sc = 0.96 + (idx % 4) * 0.05;
    const ry = idx * 1.92;
    const woodMesh = new THREE.Mesh(proto.woodGeo, barkMat);
    const leafMesh = new THREE.Mesh(proto.leafGeo, foliage[proto.foliage] || foliage.palmate);
    for (const m of [woodMesh, leafMesh]) {
      m.position.set(tx, 0.02, -ts);
      m.rotation.y = ry;
      m.scale.setScalar(sc);
      m.castShadow = true;
      m.receiveShadow = true;
      group.add(m);
    }
    walls.push([tx - 0.3, tx + 0.3, ts - 0.3, ts + 0.3]);
  });

  // Westminster street lamp columns (9.6 m dark columns with outreach arms, registered for evening lights!)
  for (const ls of [stationFront + 3.4, uniFront - 3.6]) {
    const dir = ls < roadS ? 1 : -1; // arm reaches toward Marylebone Road carriageway
    for (let lx = x0 + 14; lx < x1 - 8; lx += 24) {
      if (Math.abs(lx - bakerX) < 8) continue;
      box(lx, 0.22, ls, 0.34, 0.44, 0.34, 0x232830, 'metal-dark', true);
      box(lx, 4.85, ls, 0.15, 9.3, 0.15, 0x2d3540, 'metal-dark');
      const armMidS = ls + dir * 0.95;
      box(lx, 9.35, armMidS, 0.11, 0.11, 2.0, 0x3b4450, 'metal');
      const headS = ls + dir * 1.85;
      const headY = 9.28;
      box(lx, headY + 0.06, headS, 0.36, 0.14, 0.68, 0xa2abb4, 'metal-bright');
      lamps.push([lx, headS, 0.02, headY - 0.06]);
    }
  }

  // Benches, litter bins & TfL London bus shelter along Marylebone Road
  for (const [bx, bs] of [[uniDoorX - 9.5, uniFront - 2.3], [uniDoorX + 9.5, uniFront - 2.3], [stationDoorX + 8.5, stationFront + 2.5]]) {
    box(bx, 0.46, bs, 1.9, 0.07, 0.54, 0x6d5642, 'timber');
    box(bx, 0.78, bs + (bs > roadS ? 0.22 : -0.22), 1.9, 0.34, 0.06, 0x6d5642, 'timber');
    for (const side of [-0.78, 0.78]) box(bx + side, 0.24, bs, 0.08, 0.46, 0.48, 0x2b323b, 'metal-dark');
  }
  for (const [bx, bs] of [[uniDoorX + 12.2, uniFront - 2.4], [stationDoorX - 3.8, stationFront + 2.8]]) {
    box(bx, 0.56, bs, 0.46, 1.08, 0.46, 0x1b2b24, 'metal-dark', true);
    box(bx, 1.06, bs, 0.48, 0.06, 0.48, 0xc8a24a, 'metal-bright');
  }
  // TfL red-topped bus stop flag & glazed shelter outside University of Westminster
  const busX = uniDoorX + 23, busS = uniFront - 2.8;
  box(busX, 2.58, busS, 4.6, 0.12, 1.85, 0x2b323b, 'metal-dark');
  for (const sx of [-2.1, 2.1]) box(busX + sx, 1.3, busS + 0.75, 0.1, 2.55, 0.1, 0x2b323b, 'metal-dark', true);
  box(busX, 1.32, busS + 0.75, 4.1, 2.25, 0.06, 0x8ea4b0, 'glass');
  box(busX, 0.46, busS + 0.45, 3.2, 0.07, 0.38, 0x8d959d, 'metal');
  box(busX - 3.2, 1.65, busS - 0.55, 0.12, 3.3, 0.12, 0x8d959d, 'metal', true);
  box(busX - 3.2, 3.1, busS - 0.55, 0.48, 0.62, 0.08, 0xe1251b, 'paint');

  // ------------------------------------------------ 4. Batch Streetscape Meshes (Metric Poly Haven Relief!)
  const unit = new THREE.BoxGeometry(1, 1, 1);
  const grouped = new Map();
  for (const [matrix, color, key] of blocks) {
    let list = grouped.get(key);
    if (!list) grouped.set(key, list = []);
    list.push([matrix, color]);
  }
  for (const [key, entries] of grouped) {
    const material = S[key] || S.paint;
    if (isMetricSurface(key)) {
      const m = metricBoxes(unit, material, entries);
      m.castShadow = key !== 'paving' && key !== 'asphalt';
      m.receiveShadow = true;
      group.add(m);
      continue;
    }
    const mesh = new THREE.InstancedMesh(unit, material, entries.length);
    entries.forEach(([matrix, color], i) => {
      mesh.setMatrixAt(i, matrix);
      mesh.setColorAt(i, color);
    });
    mesh.instanceMatrix.setUsage(THREE.StaticDrawUsage);
    if (mesh.instanceColor) mesh.instanceColor.setUsage(THREE.StaticDrawUsage);
    mesh.castShadow = key !== 'glass';
    mesh.receiveShadow = true;
    mesh.computeBoundingSphere();
    group.add(mesh);
  }
  unit.dispose();

  scene.add(group);
  return { group, walls, lamps };
}

export { buildBakerStreetScene as buildBakerStreet };
