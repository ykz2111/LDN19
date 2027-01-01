import { arcade } from './districtArcades.js';

import { parkAt, parkBlocked, parkBoundaryBlockedAt, parkFloor, roads, nearLine, garden, lake } from './regentsPlan.js';
import { districtWear } from './maryleboneFinishes.js';
// Baker Street Underground Station, Chiltern Court, Marylebone Road, and the
// University of Westminster Marylebone Campus (35 Marylebone Road) at 1:1 scale.
// Staged south of Wembley (s = 2370..2690) on a levelled Zone 1 urban datum (y = 0)
// and compiled through the $threejs-procedural-architecture grammar + Poly Haven POM relief.
// Coordinate convention (coords.js): +x = west, -x = east, +s = south (Three.js z = -s).

import * as THREE from 'three';
import { isMetricSurface, metricBoxes, groundContacts } from './surfaceBoxes.js';
import {
  streetTreePrototypes,
  shrubPrototypes,
  createFoliageMaterial,
  createBlossomMaterial,
  createBarkMaterial,
  createShrubBarkMaterial
} from './vegetation.js';
import {
  KitMeshWriter,
  createArchitecturePlan,
  compileArchitecturePlan,
  emitCompiledArchitecture
} from './proceduralArchitecture.js';

import { BAKER, bakerStreetAt, BAKER_STOPS } from './bakerPlan.js';
import { MARYLEBONE_GRID, distanceToGridLine } from './maryleboneGrid.js';
import { buildCampusFront } from './westminsterExterior.js';
import { LEVEL_GROUPS } from './publicAccessPlan.js';
import { addMaryleboneDetails } from './marylebone.js';
export { BAKER, bakerStreetAt };

const {
  x0, x1, s0, s1, roadS, roadW, uniFront, uniX0, uniX1, uniDoorX,
  stationFront, stationDoorX, bakerX, chilternStX, allsopX, luxboroughX, nottinghamX
} = BAKER;
const kerbS = roadW / 2;

export function bakerPlace(x, s) {
  if (!bakerStreetAt(x, s)) return '';
  if (distanceToGridLine(x, s, MARYLEBONE_GRID.lane) <= MARYLEBONE_GRID.laneWidth * 0.5 + 1.5) return 'Marylebone Lane';
  if (distanceToGridLine(x, s, MARYLEBONE_GRID.mews) <= MARYLEBONE_GRID.mewsWidth * 0.5 + 1.5) return 'Marylebone Mews';
  const landmark = BAKER_STOPS.find(p => Math.hypot(p.x - x, p.s - s) < 7);
  if (landmark) return landmark.name;
  if (parkAt(x,s)) {
    if (s>=2350 && x>46) return 'Baker Street North';
    if (nearLine(x,s,roads[3],16)) return 'Clarence Terrace';
    if (nearLine(x,s,roads[2],8)) return 'Outer Circle';
    if (nearLine(x,s,roads[1],7)) return 'Park Road';
    if (x>65 && s>2280) return 'Baker Street North';
    if (parkFloor(x,s)!=null) return x < -200 ? 'York Bridge' : 'Clarence Bridge';
    if (Math.hypot(x-garden[0],s-garden[1])<75) return 'Queen Mary’s Gardens';
    return nearLine(x,s,lake,26) ? 'Boating Lake' : 'Regent’s Park';
  }
  if (s > roadS + kerbS) {
    if (Math.abs(x - nottinghamX) < 6) return 'Nottingham Place';
    if (Math.abs(x - luxboroughX) < 6) return 'Luxborough Street';
    if (Math.abs(x - chilternStX) < 6) return 'Chiltern Street';
  } else if (s < stationFront && Math.abs(x - allsopX) < 6) return 'Allsop Place';
  if (Math.abs(s - roadS) < kerbS - 0.4) return 'Marylebone Road';
  if (s > roadS) {
    if (x > bakerX - 6.5) return 'Baker Street';
    if (x >= uniX0 && x <= uniX1) return 'University of Westminster';
    return 'Marylebone Road';
  }
  if (x > 70) return 'Baker Street North';
  if (x < -6) return 'Marylebone Road';
  return 'Baker Street station';
}

export function bakerBlocked(x, s) {
  if (Math.abs(Math.abs(x-46)-2.75)<.33 && Math.abs(s-2590)<2.88) return true;
  if (parkBoundaryBlockedAt(x,s)) return true;
  if (parkAt(x,s) && parkBlocked(x,s)) return true;
  if (x > 98 && x < 120 && s > 2345 && s < 2508) return true;
  if (x > 47 && x < 71 && s > 2325 && s < 2506) return true;
  if (x < -38 && x > -132 && s > 2508 && s < stationFront) return true;
  if (x < -119 && s > 2596 && s < 2670) return true;
  // University of Westminster (35 Marylebone Rd): four building bars around a covered courtyard.
  // Positioned east of Baker Street & Chiltern Street (x = -76..28), clear of road carriageways.
  if (s > uniFront + 0.35 && s < uniFront + 62 && x > uniX0 && x < uniX1) {
    const bar = 16.12;
    const frontBar = s < uniFront + bar;
    const backBar = s > uniFront + 62 - bar;
    const sideBar = (x < uniX0 + bar || x > uniX1 - bar) && !frontBar && !backBar;
    if (frontBar || backBar || sideBar) {
      if (!(frontBar && Math.abs(x - uniDoorX) < 3.6 && s < uniFront + 4.4)) return true;
    }
  }
  // Corner Marylebone / Baker Street / Chiltern Street commercial-mansion block (x = 43..71).
  if (x > 43 && x < 71 && s > uniFront + 0.35 && s < uniFront + 66) return true;
  // Baker Street Station block (x = 4..44), with its recessed subway entrance portal left open.
  if (s < stationFront - 0.35 && s > stationFront - 28 && x > 4 && x < 44) {
    if (!(Math.abs(x - stationDoorX) < 3.5 && s > stationFront - 4.1)) return true;
  }
  // Chiltern Court mansion block at the Baker Street / Marylebone Road corner (x = 44..71).
  if (x >= 44 && x < 71 && s < stationFront - 0.35 && s > stationFront - 34) return true;
  // The cinema drum has curved walls rather than the old rectangular footprint.
  if (Math.hypot(x-BAKER.domeX,s-2525)<15.2) return true;
  // NW Baker Street corner mansion block, west of Baker Street north arm (+x is west).
  if (x > 98 && x < 138 && s < stationFront - 0.35 && s > stationFront - 32) return true;
  // SW Baker Street brick terrace, west of Baker Street south arm (+x is west).
  if (x > 98 && x < 134 && s > roadS + kerbS + 1.5 && s < s1 - 4) return true;
  // East Marylebone red-brick terrace east of Luxborough Street.
  if (x < -88 && x > -104 && s > roadS + kerbS + 1.5 && s < s1 - 4) return true;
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

  // ------------------------------------------------ 1. Marylebone Road, Baker Street & Side-Street Carriageways
  // Metric UVs -> Poly Haven CC0 asphalt, granite flags & Portland stone kerbs with POM relief
  box((x0 + x1) / 2, 0.018, roadS, x1 - x0, 0.036, roadW, 0x6b7075, 'asphalt');
  for (const side of [-1, 1]) {
    // North kerb (side = -1) interrupted at Baker St (x=77.8..90.2) and Allsop Pl (x=-6..4).
    // South kerb (side = +1) interrupted at Baker St, Chiltern St (x=31..41), and Luxborough St (x=-87..-77).
    const gaps = side < 0
      ? [[allsopX - 5, allsopX + 5], [bakerX - 6.2, bakerX + 6.2]]
      : [[nottinghamX - 5, nottinghamX + 5], [luxboroughX - 5, luxboroughX + 5], [chilternStX - 5, chilternStX + 5], [bakerX - 6.2, bakerX + 6.2]];
    let cursor = x0;
    for (const [g0, g1] of gaps) {
      if (g0 > cursor + 0.5) {
        box((cursor + g0) / 2, 0.045, roadS + side * kerbS, g0 - cursor, 0.055, 0.32, 0xffffff, 'stone');
        for (const inset of [0.52, 0.80]) {
          if (g0 - cursor > 4) box((cursor + g0) / 2, 0.042, roadS + side * (kerbS - inset), g0 - cursor - 2, 0.01, 0.09, 0xd83b2d, 'paint-matte');
        }
      }
      cursor = g1;
    }
    if (x1 > cursor + 0.5) {
      box((cursor + x1) / 2, 0.045, roadS + side * kerbS, x1 - cursor, 0.055, 0.32, 0xffffff, 'stone');
      for (const inset of [0.52, 0.80]) {
        if (x1 - cursor > 4) box((cursor + x1) / 2, 0.042, roadS + side * (kerbS - inset), x1 - cursor - 2, 0.01, 0.09, 0xd83b2d, 'paint-matte');
      }
    }
  }

  // Central A501 Marylebone Road granite median islands & pedestrian crossing refuges
  for (const [ix0, ix1] of [
    [x0 + 8, uniDoorX - 5.2],
    [uniDoorX + 5.2, stationDoorX - 5.2],
    [stationDoorX + 5.2, bakerX - 13],
    [bakerX + 13, x1 - 8]
  ]) {
    const iw = ix1 - ix0, icx = (ix0 + ix1) * 0.5;
    if (iw < 3) continue;
    box(icx, 0.055, roadS, iw, 0.075, 1.85, 0xdad6cc, 'granite');
    box(icx, 0.095, roadS, iw - 0.3, 0.02, 1.45, 0xc8c3b8, 'stone');
  }
  // Lane dashes along eastbound & westbound carriageways
  for (const laneS of [roadS - 7.5, roadS + 7.5]) {
    for (let lx = x0 + 8; lx < x1 - 8; lx += 8.5) {
      if (Math.abs(lx - uniDoorX) < 6 || Math.abs(lx - stationDoorX) < 6 || Math.abs(lx - bakerX) < 8) continue;
      box(lx, 0.042, laneS, 3.1, 0.01, 0.14, 0xe6e4dc, 'paint-matte');
    }
  }
  // Signalised pedestrian crossings at Baker Street Station (x=18) and University of Westminster (x=-24)
  for (const cx of [stationDoorX, uniDoorX]) {
    for (let i = -6; i <= 6; i++) {
      box(cx + i * 0.62, 0.044, roadS - 7.4, 0.42, 0.012, 11.8, 0xf2f2ee, 'paint-matte');
      box(cx + i * 0.62, 0.044, roadS + 7.4, 0.42, 0.012, 11.8, 0xf2f2ee, 'paint-matte');
    }
    for (const cs of [roadS - kerbS + 0.6, roadS + kerbS - 0.6]) {
      box(cx, 0.068, cs, 8.2, 0.014, 0.85, 0xd7b972, 'paint-matte');
    }
  }

  // Baker Street (A41) north-south carriageway intersecting Marylebone Road at x = 84 (cleanly west of uniX1 = 28)
  box(bakerX, 0.018, (roadS + kerbS + s1) / 2, 12.4, 0.036, s1 - (roadS + kerbS), 0x6b7075, 'asphalt');
  box(bakerX, 0.018, (s0 + roadS - kerbS) / 2, 12.4, 0.036, (roadS - kerbS) - s0, 0x6b7075, 'asphalt');
  for (const side of [-1, 1]) {
    box(bakerX + side * 6.2, 0.045, (roadS + kerbS + s1) / 2, 0.3, 0.055, s1 - roadS - kerbS - 1, 0xffffff, 'stone');
    box(bakerX + side * 6.2, 0.045, (s0 + roadS - kerbS) / 2, 0.3, 0.055, (roadS - kerbS) - s0 - 1, 0xffffff, 'stone');
  }
  // North-south side streets: Allsop Place (north side), Chiltern Street & Luxborough Street (south side)
  box(allsopX, 0.018, (s0 + roadS - kerbS) / 2, 10, 0.036, (roadS - kerbS) - s0, 0x6b7075, 'asphalt');
  for (const side of [-1, 1]) {
    box(allsopX + side * 5, 0.045, (s0 + roadS - kerbS) / 2, 0.28, 0.055, (roadS - kerbS) - s0 - 1, 0xffffff, 'stone');
  }
  for (const sideX of [chilternStX, luxboroughX, nottinghamX]) {
    box(sideX, 0.018, (roadS + kerbS + s1) / 2, 10, 0.036, s1 - (roadS + kerbS), 0x6b7075, 'asphalt');
    for (const side of [-1, 1]) {
      box(sideX + side * 5, 0.045, (roadS + kerbS + s1) / 2, 0.28, 0.055, s1 - roadS - kerbS - 1, 0xffffff, 'stone');
    }
  }

  // Broad London granite/York flagstone pavements along Marylebone Road, Baker Street, and side streets
  for (const [px0, px1] of [[x0, allsopX - 5], [allsopX + 5, bakerX - 6.2], [bakerX + 6.2, x1]]) {
    box((px0 + px1) / 2, 0.032, (stationFront - 4 + roadS - kerbS) / 2, px1 - px0, 0.044, (roadS - kerbS) - (stationFront - 4), 0xffffff, 'paving');
  }
  for (const [px0, px1] of [[x0, nottinghamX - 5], [nottinghamX + 5, luxboroughX - 5], [luxboroughX + 5, chilternStX - 5], [chilternStX + 5, bakerX - 6.2], [bakerX + 6.2, x1]]) {
    box((px0 + px1) / 2, 0.032, (uniFront + 5 + roadS + kerbS) / 2, px1 - px0, 0.044, (uniFront + 5) - (roadS + kerbS), 0xffffff, 'paving');
  }
  // North-south pavements beside Baker Street, Chiltern Street, and Luxborough Street
  box(bakerX - 9.4, 0.032, (uniFront + s1) / 2, 6.4, 0.044, s1 - uniFront, 0xffffff, 'paving');
  box(bakerX + 9.4, 0.032, (roadS + kerbS + s1) / 2, 6.4, 0.044, s1 - (roadS + kerbS), 0xffffff, 'paving');
  box(chilternStX + 5 + 1.5, 0.032, (uniFront + s1) / 2, 3.0, 0.044, s1 - uniFront, 0xffffff, 'paving');
  box(chilternStX - 5 - 1.5, 0.032, (uniFront + s1) / 2, 3.0, 0.044, s1 - uniFront, 0xffffff, 'paving');
  box(luxboroughX + 5 + 1.5, 0.032, (uniFront + s1) / 2, 3.0, 0.044, s1 - uniFront, 0xffffff, 'paving');
  box(luxboroughX - 5 - 1.5, 0.032, (uniFront + s1) / 2, 3.0, 0.044, s1 - uniFront, 0xffffff, 'paving');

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
  // 104 m frontage (x = -76..28) x 62 m deep (s = 2596..2658), cleanly east of Chiltern St & Baker St.
  // Two-storey concrete podium (0..7.3 m) + five-storey teaching block (7.3..25.05 m).
  const uniW = uniX1 - uniX0;
  const uniCX = (uniX0 + uniX1) * 0.5;
  addBakerBuilding({
    seed: 3501,
    x: uniCX,
    s: uniFront + 31,
    width: uniW,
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
    shaftFootprintStyle: 't-shape',
    wallSlot: 'concrete',
    podiumSlot: 'concrete',
    trimSlot: 'concrete',
    frameSlot: 'metal-dark',
    setback: 1.15,
    balconyDensity: 0,
    roofEquipmentDensity: 0.78,
    entrancePortal: { side: 'front', centerU: uniDoorX - uniCX, width: 8.6, depth: 4.8, height: 5.2 }
  });

  // Signature Marylebone Road concrete frame: deep horizontal overhangs,
  // a covered central court, external escape stairs and roof guardrails.
  const uniBar = 16.12;
  const courtW = uniW - uniBar * 2;
  const courtD = 62 - uniBar * 2;
  box(uniCX, 7.3, uniFront + 31, courtW, 0.32, courtD, 0xffffff, 'concrete');
  for (let x = uniX0 + 11; x <= uniX1 - 11; x += 12) {
    box(x, 7.49, uniFront + 31, 0.16, 0.04, courtD - 1.2, 0x8ea4b0, 'glass-dark');
  }
  function slope(x, start, y0, end, y1, width, thickness, color, key) {
    obj.position.set(x, (y0+y1)/2, -(start+end)/2);
    obj.scale.set(width, thickness, Math.hypot(end-start, y1-y0));
    obj.rotation.set(Math.atan((y1-y0)/(end-start)), 0, 0);
    put(color, key);
  }
  buildCampusFront(box, slope, group);
  // Guardrails follow the crossbar and stem of the T-shaped roof.
  const stem = uniW * 0.24, back = uniFront + 62, turn = uniFront + 62 * 0.42;
  const rim = [[uniX0,uniFront],[uniX1,uniFront],[uniX1,turn],[uniCX+stem,turn],
    [uniCX+stem,back],[uniCX-stem,back],[uniCX-stem,turn],[uniX0,turn]];
  rim.forEach(([x,s],i) => {
    const [ex,es] = rim[(i+1)%rim.length];
    const posts = Math.ceil(Math.hypot(ex-x,es-s)/3);
    box((x+ex)/2,26.2,(s+es)/2,Math.abs(ex-x)||0.06,0.06,Math.abs(es-s)||0.06,0x465368,'metal-dark');
    for (let j=0;j<posts;j++) box(x+(ex-x)*j/posts,25.65,s+(es-s)*j/posts,0.055,1.15,0.055,0x465368,'metal-dark');
  });

  // Marylebone Hall and Luxborough Tower. The latter rises 4.2 + 20 × 2.97 + 3.4 = 67 m.
  for (const tower of [
    { seed: 3511, x: uniCX - 28, s: 2708, floors: 21, floorHeight: 3.1 },
    { seed: 3512, x: uniCX + 26, s: 2728, floors: 22, floorHeight: 2.97 }
  ]) {
    addBakerBuilding({
      ...tower,
      width: 18,
      depth: 18,
      ry: 0,
      bayWidth: 3.2,
      podiumFloors: 1,
      podiumFloorHeight: 4.2,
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

  // B–C. Chiltern Court rises over the station. One continuous street wall
  // avoids a party wall and two sets of corner details at the old x = 44 seam.
  const courtX = (4 + 71) / 2;
  addBakerBuilding({
    seed: 3502,
    x: courtX,
    s: stationFront - 14,
    width: 67,
    depth: 28,
    ry: Math.PI,
    bayWidth: 3.35,
    podiumFloors: 1,
    podiumFloorHeight: 5.3,
    floors: 8,
    floorHeight: 3.4,
    crownFloors: 1,
    crownFloorHeight: 1.35,
    archetype: 'classical-portland-station',
    footprintStyle: 'rectangle',
    wallSlot: 'stone',
    podiumSlot: 'stone',
    trimSlot: 'stone',
    setback: 0.35,
    crownSetback: 0.65,
    balconyDensity: 0,
    roofEquipmentDensity: 0.35,
    entrancePortal: { side: 'front', centerU: courtX - stationDoorX, width: 8.4, depth: 4.4, height: 4.6 }
  });

  // Preserve the deeper Baker Street return (x = 44..71) at ground level.
  box(57.5, 2.55, stationFront - 31, 27, 5.1, 6, 0xffffff, 'stone');
  box(57.5, 5.2, stationFront - 31, 27.3, 0.2, 6.2, 0xffffff, 'stone');

  // D. North Marylebone Block east of Allsop Place (Madame Tussauds frontage, opposite 35 Marylebone Rd)
  addBakerBuilding({
    seed: 3504,
    x: BAKER.waxBlockX,
    s: stationFront - 16,
    width: 60,
    depth: 32,
    ry: Math.PI,
    bayWidth: 3.4,
    podiumFloors: 2,
    podiumFloorHeight: 3.8,
    floors: 5,
    floorHeight: 3.35,
    crownFloors: 1,
    crownFloorHeight: 3.0,
    archetype: 'edwardian-mansion',
    footprintStyle: 'rectangle',
    wallSlot: 'stone',
    podiumSlot: 'stone',
    trimSlot: 'stone',
    setback: 0.3,
    crownSetback: 1.2,
    balconyDensity: 0.15
  });

  // E. NW Baker Street / Marylebone Road Edwardian Corner Block (west of Baker St, +x is west)
  addBakerBuilding({
    seed: 3505,
    x: 118,
    s: stationFront - 16,
    width: 40,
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

  // F. Baker Street / Chiltern Street Corner Block (south of Marylebone Rd, east of Baker St)
  addBakerBuilding({
    seed: 3506,
    x: 57,
    s: uniFront + 33,
    width: 28,
    depth: 66,
    ry: 0,
    bayWidth: 3.3,
    podiumFloors: 1,
    podiumFloorHeight: 4.2,
    floors: 6,
    floorHeight: 3.25,
    crownFloors: 1,
    crownFloorHeight: 2.9,
    archetype: 'edwardian-mansion',
    footprintStyle: 'rectangle',
    wallSlot: 'brick-buff',
    podiumSlot: 'stone',
    trimSlot: 'stone',
    setback: 0.25,
    crownSetback: 1.0,
    balconyDensity: 0.2
  });

  // G. SW Baker Street Georgian / Victorian Brick Terrace (west of Baker Street south arm, +x is west)
  addBakerBuilding({
    seed: 3507,
    x: 113,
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

  // H. East Marylebone Red-Brick Mansion Terrace (east of Luxborough Street, -x is east)
  addBakerBuilding({
    seed: 3508,
    x: -96,
    s: 2633,
    width: 94,
    depth: 16,
    ry: Math.PI / 2, // Front faces West (+X) across Luxborough Street toward Westminster campus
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

  addMaryleboneDetails({ group, box, addBakerBuilding, signPlane, makeBannerCanvas, fitText });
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
  box(uniDoorX, 5.58, uniFront - 3.15, 11.15, 1.02, 0.24, 0x0f2747, 'metal-dark');
  signPlane(uniFasciaTex, uniDoorX, 5.58, uniFront - 3.28, 11, 0.98, 0);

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
    LEVEL_GROUPS.campus.stops.slice().reverse().forEach(({code,name,accent},i)=>{
      fitText(g,code,38,235+i*53,43,23,accent,900);
      fitText(g,name,147,235+i*53,164,18,'#f3f6fa',700);
    });
    fitText(g, '35', w / 2, h - 82, w - 60, 66, '#c8a24a', 900);
  });
  box(uniDoorX - 6.2, 1.55, uniFront - 1.8, 0.96, 3.1, 0.24, 0x162231, 'metal-dark', true);
  signPlane(uniTotemTex, uniDoorX - 6.2, 1.6, uniFront - 1.93, 0.88, 2.85, 0);

  // Historic England 1239815: seven Portland-stone arches. The centre of
  // this staged frontage remains tied to the existing recessed entrance.
  const bayCentres=Array.from({length:7},(_,i)=>stationDoorX+(i-2)*5.6);
  arcade(group,'Baker Street · seven Portland-stone bays',bayCentres.map(x=>[x,4.14,-stationFront-.31]),
    {radius:2.55,rise:2.34,band:.19,depth:.25,colour:0xd9cfb8,yaw:Math.PI,range:65});
  for(const x of bayCentres){
    box(x,6.5,stationFront+.46,.43,.65,.36,0xd7cab0,'stone');
    for(const dir of [-1,1]){
      const pier=x+dir*2.56;
      box(pier,4.09,stationFront+.34,.5,.21,.53,0xe5dac5,'stone');
      // Above the portal head; no change to the recessed player threshold.
      box(pier,4.31,stationFront+.38,.54,.11,.58,0xccbea5,'stone');
    }
  }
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
  box(stationDoorX, 4.92, stationFront + 0.42, 11.4, 1.05, 0.36, 0x102952, 'metal-dark');
  signPlane(bakerFasciaTex, stationDoorX, 4.92, stationFront + 0.61, 11.0, 0.96, Math.PI);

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

  // Baker Street residential entrance, centred on the two middle west bays.
  // Canopy and ironwork reference: https://www.geograph.org.uk/photo/4778270
  // This is a closed frontage, independent of the Underground portal.
  const courtS = stationFront - 14;
  const iron = 0x20232b, brass = 0xc3a369;
  const west = 71;
  const pavementEnd = stationFront - 4;
  const pavementWidth = bakerX - 6.2 - west;
  box(west + pavementWidth / 2, 0.032, (s0 + pavementEnd) / 2,
    pavementWidth, 0.044, pavementEnd - s0, 0xffffff, 'paving');

  // A stone surround, glazed sidelights and paired doors below the fanlight.
  box(west + 0.15, 2.45, courtS, 0.3, 4.9, 6.64, 0xffffff, 'stone');
  box(west + 0.34, 1.53, courtS, 0.1, 3, 1.72, iron, 'metal-dark');
  for (const side of [-1, 1]) {
    const leafS = courtS + side * 0.41;
    box(west + 0.4, 1.32, leafS, 0.04, 1.91, 0.7, 0x38414a, 'glass');
    box(west + 0.45, 1.16, courtS + side * 0.13, 0.07, 0.45, 0.035, brass);
    box(west + 0.36, 1.55, courtS + side * 0.99, 0.18, 3.1, 0.23, 0xffffff, 'stone');
    box(west + 0.33, 1.85, courtS + side * 1.54, 0.08, 1.95, 0.65, 0x303743, 'glass');
    for (const offset of [-0.18, 0, 0.18]) {
      box(west + 0.39, 1.85, courtS + side * 1.54 + offset, 0.04, 1.95, 0.03, iron, 'metal-dark');
    }
    for (let i = 0; i < 10; i++) {
      box(west + 0.34, 0.28 + i * 0.46, courtS + side * 2.71, 0.11, 0.43, 1.18, 0xffffff, 'stone');
    }
  }
  box(west + 0.36, 3.08, courtS, 0.21, 0.18, 2.42, 0xffffff, 'stone');
  const nameplate = makeBannerCanvas(512, 96, (g, w, h) => {
    g.fillStyle = '#181b21';
    g.fillRect(0, 0, w, h);
    fitText(g, 'CHILTERN COURT', w / 2, h / 2, w - 24, 50, '#e2c48e', 600);
  });
  signPlane(nameplate, west + 0.41, 2.52, courtS, 1.56, 0.29, Math.PI / 2);

  const fanlight = makeBannerCanvas(768, 256, (g, w, h) => {
    g.beginPath();
    g.ellipse(w / 2, h, w / 2, h, 0, Math.PI, 2 * Math.PI);
    g.clip();
    g.fillStyle = '#303d49';
    g.fillRect(0, 0, w, h);
    g.lineWidth = 28;
    g.strokeStyle = '#14181f';
    g.stroke();
    for (let i = 1; i < 10; i++) {
      const thickness = i % 3 ? 5 : 14;
      g.fillStyle = '#14181f';
      g.fillRect(i * w / 10 - thickness / 2, 0, thickness, h);
    }
    g.fillRect(0, h * 0.53, w, 10);
  });
  const arch = signPlane(fanlight, west + 0.32, 4.19, courtS, 4.12, 1.37, Math.PI / 2);
  arch.material.alphaTest = 0.5;
  box(west + 0.39, 4.79, courtS, 0.19, 0.47, 0.36, 0xffffff, 'stone');

  // The canopy ribs radiate from a wall plate to an elliptical iron rim.
  const canopy = new THREE.Shape();
  canopy.absellipse(0, 0, 2.08, 2.85, -Math.PI / 2, Math.PI / 2, false);
  canopy.closePath();
  const roof = new THREE.Mesh(
    new THREE.ExtrudeGeometry(canopy, { depth: 0.055, bevelEnabled: false, curveSegments: 16 }),
    new THREE.MeshStandardMaterial({ color: 0x8db5b5, roughness: 0.32 })
  );
  roof.rotation.x = -Math.PI / 2;
  roof.position.set(west + 0.31, 3.48, -courtS);
  roof.castShadow = true;
  group.add(roof);
  function canopyBar(x, s, endX, endS, height) {
    box((x + endX) / 2, 3.48 - height / 2, (s + endS) / 2,
      Math.hypot(endX - x, endS - s), height, 0.055, iron, 'metal-dark', false,
      Math.atan2(endS - s, endX - x));
  }
  const hinge = west + 0.31;
  canopyBar(hinge, courtS - 2.85, hinge, courtS + 2.85, 0.22);
  let prevX = hinge, prevS = courtS - 2.85;
  for (let i = 1; i <= 16; i++) {
    const angle = i * Math.PI / 16;
    const x = hinge + 1.96 * Math.sin(angle), s = courtS - 2.85 * Math.cos(angle);
    canopyBar(prevX, prevS, x, s, 0.16);
    if (i % 2 === 0 && i < 16) canopyBar(hinge, courtS, x, s, 0.08);
    prevX = x;
    prevS = s;
  }

  // Stone balcony on brackets with iron rails returning to the upper wall.
  box(west + 0.58, 5.42, courtS, 1.54, 0.24, 6.6, 0xffffff, 'stone');
  for (const offset of [-2.7, -0.9, 0.9, 2.7]) {
    box(west + 0.7, 5.09, courtS + offset, 1.02, 0.42, 0.27, 0xffffff, 'stone');
  }
  for (const y of [5.66, 6.38, 6.54]) {
    box(west + 1.25, y, courtS, 0.055, 0.055, 6.3, iron, 'metal-dark');
    for (const side of [-1, 1]) {
      box(west + 0.55, y, courtS + side * 3.15, 1.4, 0.055, 0.055, iron, 'metal-dark');
    }
  }
  for (let i = -15; i <= 15; i++) {
    box(west + 1.25, 6.04, courtS + i * 0.21, 0.04, 1, i % 5 ? 0.03 : 0.065, iron, 'metal-dark');
  }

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
  streetBlade(-7.3, 2538, 'ALLSOP PLACE', 'MARYLEBONE · NW1', Math.PI);
  streetBlade(42, 2593, 'CHILTERN STREET', 'MARYLEBONE · W1');
  streetBlade(-88, 2592, 'LUXBOROUGH STREET', 'MARYLEBONE · W1');
  streetBlade(-120, 2592, 'NOTTINGHAM PLACE', 'MARYLEBONE · W1');
  streetBlade(uniDoorX - 14.5, uniFront - 3.2, 'MARYLEBONE ROAD', 'CITY OF WESTMINSTER · NW1', 0);
  streetBlade(stationDoorX + 13.5, stationFront + 3.2, 'BAKER STREET', 'UNDERGROUND STATION · NW1', Math.PI);
  streetBlade(bakerX - 9.2, uniFront + 5.5, 'BAKER STREET', 'MARYLEBONE · W1', -Math.PI / 2);

  // Chiltern Street subway portal. The walkable passage is staged separately;
  // this surface threshold keeps its entrance readable from the pavement.
  const subwayPortalTex = makeBannerCanvas(768, 192, (g, w, h) => {
    g.fillStyle = '#132949'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#efc230'; g.fillRect(0, 0, w, 10);
    fitText(g, 'BAKER STREET  ·  SUBWAY', w / 2, h * .42, w - 60, 54, '#ffffff', 900);
    fitText(g, 'UNDER MARYLEBONE ROAD  ·  TICKET HALL', w / 2, h * .76, w - 80, 28, '#ffd583', 700);
  });
  box(46, .065, 2590, 5.2, .05, 5.2, 0x11181d, 'metal-dark');
  for (const side of [-1, 1]) {
    box(46 + side * 2.75, .62, 2590, .09, 1.24, 5.2, 0x313b43, 'metal-dark');
    box(46 + side * 2.75, 1.25, 2590, .12, .08, 5.2, 0x9aa3a6, 'metal');
  }
  for(const s of [2587.55,2592.45]) {
    for(const x of [43.25,48.75]) box(x,1.8,s,.12,3.6,.12,0x313b43,'metal-dark');
    box(46,3.66,s,5.7,.12,.22,0x313b43,'metal-dark');
  }
  const campusWay=makeBannerCanvas(1024,192,(g,w,h)=>{
    g.fillStyle='#132949';g.fillRect(0,0,w,h);
    fitText(g,'SUBWAY  ·  MARYLEBONE ROAD',w/2,h*.33,w-48,54,'#ffffff',800);
    fitText(g,'University of Westminster  ·  Chiltern Street',w/2,h*.73,w-48,38,'#ffd583',700);
  });
  signPlane(campusWay,18,3.35,2541,5.6,1.05,Math.PI);

  signPlane(subwayPortalTex, 46, 2.97, 2587.42, 5.4, 1.35, 0);
  signPlane(subwayPortalTex, 46, 2.97, 2592.58, 5.4, 1.35, Math.PI);

  // Mature branched London Plane & flowering ornamental trees in flush Silva Cell grilles
  const barkMat = createBarkMaterial();
  const shrubBarkMat = createShrubBarkMaterial();
  const blossomMat = createBlossomMaterial();
  const foliage = {
    palmate: createFoliageMaterial('palmate'),
    ovate: createFoliageMaterial('ovate')
  };
  const planeTrees = streetTreePrototypes(8);
  const medianBushes = shrubPrototypes(4);
  const treeCoords = [
    [95.8, 2406], [95.8, 2456], [95.8, 2488], [72, 2456], [72, 2488],
    [52, 2376], [37, 2382], [25, 2375], [66, 2377], [92, 2377],
    [-64, uniFront - 5.2], [-44, uniFront - 5.2], [14, uniFront - 5.2], [56, uniFront - 5.2],
    [-56, stationFront + 5.2], [-30, stationFront + 5.2], [38, stationFront + 5.2], [62, stationFront + 5.2], [112, stationFront + 5.2]
  ];
  const treeBuckets = new Map();
  const treePose = new THREE.Object3D();
  treeCoords.forEach(([tx, ts], idx) => {
    box(tx, 0.04, ts, 1.85, 0.03, 1.85, 0x22262a, 'metal-dark');
    const protoIdx = (idx * 3) % planeTrees.length;
    const proto = planeTrees[protoIdx];
    const sc = 0.96 + (idx % 4) * 0.05;
    const ry = idx * 1.92;
    treePose.position.set(tx, 0.02, -ts);
    treePose.rotation.set(0, ry, 0);
    treePose.scale.setScalar(sc);
    treePose.updateMatrix();
    let bucket = treeBuckets.get(protoIdx);
    if (!bucket) treeBuckets.set(protoIdx, bucket = { proto, matrices: [] });
    bucket.matrices.push(treePose.matrix.clone());
    walls.push([tx - 0.3, tx + 0.3, ts - 0.3, ts + 0.3]);
  });
  for (const { proto, matrices } of treeBuckets.values()) {
    const wood = new THREE.InstancedMesh(proto.woodGeo, barkMat, matrices.length);
    const leaf = new THREE.InstancedMesh(proto.leafGeo, foliage[proto.foliage] || foliage.palmate, matrices.length);
    const meshes = [wood, leaf];
    if (proto.blossomGeo) meshes.push(new THREE.InstancedMesh(proto.blossomGeo, blossomMat, matrices.length));
    matrices.forEach((m, i) => { for (const inst of meshes) inst.setMatrixAt(i, m); });
    for (const m of meshes) {
      m.instanceMatrix.setUsage(THREE.StaticDrawUsage);
      m.castShadow = true;
      m.receiveShadow = true;
      m.computeBoundingSphere();
      group.add(m);
    }
  }

  // Multi-stem deciduous shrubs along the raised Marylebone Road median islands
  const bushBuckets = medianBushes.map((proto) => ({ proto, matrices: [] }));
  let medianIdx = 0;
  for (const [ix0, ix1] of [
    [x0 + 12, uniDoorX - 8],
    [uniDoorX + 8, stationDoorX - 8],
    [stationDoorX + 8, bakerX - 16],
    [bakerX + 16, x1 - 12]
  ]) {
    for (let bx = ix0; bx <= ix1; bx += 5.2) {
      box(bx, 0.14, roadS, 2.2, 0.10, 1.18, 0x42362a, 'paint-matte');
      const sc = 0.72 + (medianIdx % 4) * 0.07;
      treePose.position.set(bx, 0.18, -roadS);
      treePose.rotation.set(0, medianIdx * 2.39996, 0);
      treePose.scale.setScalar(sc);
      treePose.updateMatrix();
      bushBuckets[medianIdx % bushBuckets.length].matrices.push(treePose.matrix.clone());
      medianIdx++;
    }
  }
  for (const { proto, matrices } of bushBuckets) {
    if (!matrices.length) continue;
    for (const [geo, mat] of [
      [proto.woodGeo, shrubBarkMat],
      [proto.leafGeo, foliage.ovate],
      ...(proto.blossomGeo ? [[proto.blossomGeo, blossomMat]] : [])
    ]) {
      const inst = new THREE.InstancedMesh(geo, mat, matrices.length);
      matrices.forEach((m, i) => inst.setMatrixAt(i, m));
      inst.instanceMatrix.setUsage(THREE.StaticDrawUsage);
      inst.castShadow = true;
      inst.receiveShadow = true;
      inst.computeBoundingSphere();
      group.add(inst);
    }
  }

  // Westminster street lamp columns (9.6 m dark columns with outreach arms, registered for evening lights!)
  for (const ls of [stationFront + 3.4, uniFront - 3.6]) {
    const dir = ls < roadS ? 1 : -1; // arm reaches toward Marylebone Road carriageway
    const sideRoadClear = ls < roadS
      ? lx => Math.abs(lx - bakerX) < 8 || Math.abs(lx - allsopX) < 6.5
      : lx => Math.abs(lx - nottinghamX) < 7 || Math.abs(lx - bakerX) < 8 || Math.abs(lx - chilternStX) < 6.5 || Math.abs(lx - luxboroughX) < 6.5;
    for (let lx = x0 + 14; lx < x1 - 8; lx += 24) {
      if (sideRoadClear(lx)) continue;
      box(lx, 0.22, ls, 0.34, 0.44, 0.34, 0x232830, 'metal-dark', true);
      box(lx, 4.85, ls, 0.15, 9.3, 0.15, 0x2d3540, 'metal-dark');
      const armMidS = ls + dir * 0.95;
      box(lx, 9.35, armMidS, 0.11, 0.11, 2.0, 0x3b4450, 'metal');
      const headS = ls + dir * 1.85;
      const headY = 9.28;
      box(lx, headY + 0.06, headS, 0.36, 0.14, 0.68, 0xa2abb4, 'metal-bright');
      box(lx, headY - 0.04, headS, 0.28, 0.05, 0.52, 0xffe6c4, 'window-warm');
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

  // Shelter sits on the south pavement, clear of the M35 ramp and crossings.
  const shelterX = uniDoorX - 22.5, shelterS = uniFront - 2.55;
  box(shelterX, 1.28, shelterS, 0.08, 2.46, 4.6, 0x7a8b96, 'glass');
  box(shelterX, 2.58, shelterS, 4.4, 0.08, 4.8, 0x1d2833, 'metal-dark');
  box(shelterX, 2.42, shelterS, 4.1, 0.04, 4.4, 0xffe6c4, 'window-warm');
  for (const side of [-2.1, 2.1]) {
    box(shelterX + side, 1.28, shelterS, 0.09, 2.46, 0.09, 0x232b34, 'metal-dark', true);
  }
  box(shelterX, 0.46, shelterS + 0.35, 3.4, 0.07, 0.48, 0x6d5642, 'timber');
  box(shelterX, 0.82, shelterS + 0.52, 3.4, 0.32, 0.06, 0x6d5642, 'timber');
  lamps.push([shelterX, shelterS, 0.02, 2.38]);

  for (const cx of [stationDoorX, uniDoorX]) {
    for (const side of [-3.4, 3.4]) {
      box(cx + side, 0.48, roadS - kerbS + 0.55, 0.16, 0.92, 0.16, 0x2b323b, 'metal-dark', true);
      box(cx + side, 0.48, roadS + kerbS - 0.55, 0.16, 0.92, 0.16, 0x2b323b, 'metal-dark', true);
    }
  }
  box(stationDoorX + 4.4, 1.22, stationFront + 2.2, 1.05, 2.44, 1.05, 0x9b1c2c, 'paint');
  box(stationDoorX + 4.4, 2.48, stationFront + 2.2, 1.08, 0.08, 1.08, 0x1a1d22, 'metal-dark');
  box(stationDoorX + 4.4, 1.55, stationFront + 2.72, 0.72, 1.1, 0.04, 0x7a8b96, 'glass');
  lamps.push([stationDoorX, stationFront + 1.2, 0.02, 3.6]);
  lamps.push([uniDoorX, uniFront - 1.4, 0.02, 4.9]);
  // ------------------------------------------------ 4. Batch Streetscape Meshes (Metric Poly Haven Relief!)
  const unit = new THREE.BoxGeometry(1, 1, 1);
  const grouped = new Map();
  for (const [matrix, color, key] of blocks) {
    let list = grouped.get(key);
    if (!list) grouped.set(key, list = []);
    list.push([matrix, color]);
  }
  const weather = districtWear();
  for (const [key, entries] of grouped) {
    const material = S[key] || S.paint;
    if (isMetricSurface(key)) {
      const m = metricBoxes(unit, material, entries);
      weather(m, material);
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
