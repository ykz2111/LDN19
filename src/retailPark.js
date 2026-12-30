import * as THREE from 'three';
import { InteriorKit, canvasTexture, fitText } from './interiorKit.js';
import { RETAIL_PARK_Y } from './coords.js';
import {
  SHED, SHED_WALLS, UNITS, MCD, CARPARK, EAST_BAYS, DRIVE_LANE,
  PARKED_CARS, DRIVE_CARS, PARK_PROPS, retailParkBays
} from './retailParkPlan.js';

// Stadium Retail Park (Wembley Park Drive, HA9 8TS): the stepped retail shed
// holding Lidl, JD Sports and Currys PC World, the standalone McDonald's with
// its drive-thru, the ANPR customer car park, and the service yard behind.
// Low-rise retail-park architecture — steel-clad portal boxes, flat roofs,
// glazed shopfronts behind a surface car park — in contrast to the copper
// Novotel and the residential towers on the rest of the estate.
// Geometry and lettering are original procedural work; see
// STADIUM_RETAIL_PARK.md for the OSM-derived placement and its limits.

const Y0 = RETAIL_PARK_Y;

function tex(w, h, draw) {
  return canvasTexture(w, h, (g, cw, ch) => draw(g, cw, ch));
}

function plate(w, h, bg, lines) {
  return tex(w, h, (g, cw, ch) => {
    g.fillStyle = bg; g.fillRect(0, 0, cw, ch);
    for (const [text, y, size, colour, weight] of lines) {
      fitText(g, text, cw / 2, y, cw - 44, size, colour, weight ?? 800);
    }
  });
}

function arches(g, cx, cy, size, colour) {
  g.strokeStyle = colour;
  g.lineWidth = size * 0.3;
  g.lineCap = 'round';
  g.lineJoin = 'round';
  g.beginPath();
  g.moveTo(cx - size * 0.7, cy + size * 0.46);
  g.quadraticCurveTo(cx - size * 0.56, cy - size * 0.72, cx - size * 0.3, cy - size * 0.08);
  g.quadraticCurveTo(cx - size * 0.06, cy + size * 0.48, cx, cy + size * 0.46);
  g.quadraticCurveTo(cx + size * 0.06, cy + size * 0.48, cx + size * 0.3, cy - size * 0.08);
  g.quadraticCurveTo(cx + size * 0.56, cy - size * 0.72, cx + size * 0.7, cy + size * 0.46);
  g.stroke();
}

function lidlFascia() {
  return tex(1024, 256, (g, w, h) => {
    g.fillStyle = '#0b4ea2'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#e4002b'; g.fillRect(0, h - 26, w, 26);
    g.fillStyle = '#ffd400';
    g.beginPath(); g.arc(146, h / 2 - 12, 84, 0, Math.PI * 2); g.fill();
    g.strokeStyle = '#e4002b'; g.lineWidth = 16;
    g.beginPath(); g.arc(146, h / 2 - 12, 84, 0, Math.PI * 2); g.stroke();
    fitText(g, 'LIDL', 146, h / 2 - 8, 126, 68, '#0b4ea2', 900);
    fitText(g, 'LIDL', w * 0.62, h / 2 - 12, w * 0.6, 172, '#ffd400', 900);
  });
}

function jdFascia() {
  return tex(1024, 256, (g, w, h) => {
    g.fillStyle = '#101113'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#f7d117'; g.fillRect(46, 46, 164, 164);
    fitText(g, 'JD', 128, 130, 132, 118, '#101113', 900);
    fitText(g, 'SPORTS', w * 0.64, h / 2, w * 0.6, 152, '#ffffff', 900);
    g.fillStyle = '#f7d117'; g.fillRect(0, h - 16, w, 16);
  });
}

function currysFascia() {
  return tex(1024, 256, (g, w, h) => {
    g.fillStyle = '#f5f5f2'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#0b3d91'; g.fillRect(0, 0, w, 20);
    fitText(g, UNITS.currys.sign.split(' ')[0], w * 0.29, h / 2 + 6, w * 0.42, 148, '#0b3d91', 900);
    fitText(g, 'PC WORLD', w * 0.73, h / 2 + 6, w * 0.44, 122, '#1763b6', 800);
  });
}

function mcdFascia() {
  return tex(1024, 256, (g, w, h) => {
    g.fillStyle = '#2a2e32'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#1f2327'; g.fillRect(0, h - 22, w, 22);
    arches(g, 150, h / 2 - 6, 150, '#ffc72c');
    fitText(g, "McDonald's", w * 0.63, h / 2 - 4, w * 0.62, 142, '#ffffff', 800);
  });
}

function mcdPylon() {
  return tex(512, 768, (g, w, h) => {
    g.fillStyle = '#b3201d'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#8f1714'; g.fillRect(0, h - 150, w, 150);
    arches(g, w / 2, 250, 190, '#ffc72c');
    fitText(g, "McDonald's", w / 2, 480, w - 70, 72, '#ffffff', 800);
    fitText(g, 'OPEN 24 HOURS', w / 2, 560, w - 130, 42, '#ffc72c', 800);
    fitText(g, 'DRIVE THRU', w / 2, 688, w - 170, 58, '#ffffff', 800);
  });
}

function parkTotem() {
  return tex(768, 1024, (g, w, h) => {
    g.fillStyle = '#f3f2ee'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#1d2b3a'; g.fillRect(0, 0, w, 164);
    fitText(g, 'STADIUM RETAIL PARK', w / 2, 84, w - 66, 70, '#ffffff', 800);
    const rows = [
      ['LIDL', '#0b4ea2', '#ffd400'],
      ['JD SPORTS', '#111214', '#f7d117'],
      [UNITS.currys.sign, '#0b3d91', '#ffffff'],
      ["McDONALD'S", '#b3201d', '#ffc72c']
    ];
    rows.forEach((r, i) => {
      const y = 214 + i * 126;
      g.fillStyle = r[1]; g.fillRect(46, y, w - 92, 96);
      fitText(g, r[0], w / 2, y + 50, w - 170, 62, r[2], 800);
    });
    g.fillStyle = '#dfe3e6'; g.fillRect(46, 748, w - 92, 240);
    g.fillStyle = '#1d5ea8'; g.fillRect(70, 772, 132, 132);
    fitText(g, 'P', 136, 842, 110, 122, '#ffffff', 900);
    fitText(g, 'CUSTOMER CAR PARK', 490, 792, 430, 40, '#1d2b3a', 800);
    fitText(g, '90 MINUTES MAX STAY', 490, 850, 430, 38, '#b3201d', 800);
    fitText(g, 'ANPR IN OPERATION', 490, 906, 430, 32, '#39434d', 700);
    fitText(g, 'Return within 24 hours', 490, 950, 430, 26, '#5b6670', 600);
  });
}

function parkRules() {
  return plate(768, 384, '#f3f2ee', [
    ['CUSTOMER PARKING ONLY', 74, 52, '#1d2b3a'],
    ['90 MINUTES MAXIMUM STAY', 158, 56, '#b3201d'],
    ['ANPR cameras record entry and exit', 238, 36, '#39434d', 600],
    ['Blue badge holders: use marked bays', 300, 34, '#39434d', 600],
    ['Parking Charge Notices may apply', 356, 30, '#5b6670', 600]
  ]);
}

function menuBoard() {
  return tex(512, 320, (g, w, h) => {
    g.fillStyle = '#15181b'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#262b30'; g.fillRect(14, 14, w - 28, 52);
    fitText(g, 'BURGERS · FRIES · McCafé', w / 2, 42, w - 60, 30, '#ffc72c', 800);
    for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) {
      const x = 24 + i * 160, y = 84 + j * 112;
      g.fillStyle = '#20262b'; g.fillRect(x, y, 146, 98);
      g.fillStyle = '#c98a34'; g.beginPath(); g.ellipse(x + 73, y + 46, 48, 12, 0, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#6e3f22'; g.beginPath(); g.ellipse(x + 73, y + 56, 46, 11, 0, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#7fc45a'; g.beginPath(); g.ellipse(x + 73, y + 64, 44, 6, 0, 0, Math.PI * 2); g.fill();
      fitText(g, '£' + (2 + i % 3) + '.' + (j ? '49' : '99'), x + 112, y + 16, 62, 19, '#ffffff', 800);
    }
  });
}

function arrowSign(text) {
  return tex(256, 256, (g, w, h) => {
    g.clearRect(0, 0, w, h);
    g.fillStyle = '#f0efe9';
    fitText(g, text, w / 2, 66, w - 30, 62, '#f0efe9', 900);
    g.beginPath();
    g.moveTo(w / 2, 104); g.lineTo(w / 2 + 40, 154); g.lineTo(w / 2 + 14, 154);
    g.lineTo(w / 2 + 14, 226); g.lineTo(w / 2 - 14, 226); g.lineTo(w / 2 - 14, 154);
    g.lineTo(w / 2 - 40, 154); g.closePath(); g.fill();
  });
}

function accessibleMark() {
  return tex(256, 256, (g, w, h) => {
    g.clearRect(0, 0, w, h);
    g.fillStyle = '#ffffff'; g.strokeStyle = '#ffffff'; g.lineWidth = 18; g.lineCap = 'round';
    g.beginPath(); g.arc(120, 62, 19, 0, Math.PI * 2); g.fill();
    g.beginPath(); g.moveTo(120, 92); g.lineTo(120, 160); g.lineTo(182, 160); g.stroke();
    g.beginPath(); g.arc(118, 174, 46, -0.55, Math.PI * 0.95); g.stroke();
  });
}

function parentMark() {
  return tex(256, 256, (g, w, h) => {
    g.clearRect(0, 0, w, h);
    fitText(g, 'PARENT', w / 2, 78, w - 22, 55, '#ffffff', 800);
    fitText(g, '& CHILD', w / 2, 144, w - 22, 55, '#ffffff', 800);
    g.fillStyle = '#ffffff'; g.fillRect(64, 186, 128, 12);
  });
}

const CAR_SPECS = {
  hatch: [4.05, 1.78, 0.72, 0.5],
  saloon: [4.55, 1.82, 0.72, 0.5],
  suv: [4.6, 1.9, 0.86, 0.54],
  van: [5.1, 2.0, 1.05, 0.6]
};

export function buildRetailPark(root, surfaces, walls) {
  const S = surfaces.materials;
  const k = new InteriorKit(surfaces);
  k.group.name = 'Stadium Retail Park · Wembley Park Drive';
  root.add(k.group);

  const glass = new THREE.MeshStandardMaterial({
    color: 0xb7d1d6, roughness: .08, metalness: .4, transparent: true, opacity: .28,
    depthWrite: false, envMapIntensity: 1.35
  });
  const white = 0xe6e4dc, blue = 0x2c6eaa, yellow = 0xd9a51c;

  for (const [x0, x1, s0, s1] of SHED_WALLS) walls.push([x0, x1, s0, s1]);
  walls.push([MCD.x0, MCD.x1, MCD.s0, MCD.s1]);

  // ------------------------------------------------------------- ground slabs
  const slab = (mat, x0, x1, s0, s1, top = 0.03, thick = 0.14) =>
    k.box(mat, (x0 + x1) / 2, Y0 + top - thick / 2, (s0 + s1) / 2, x1 - x0, thick, s1 - s0);

  // Asphalt: north car park, access apron, drive-thru lane and east strip.
  slab(S.asphalt, CARPARK.lot.x0, CARPARK.lot.x1, CARPARK.lot.s0, CARPARK.lot.s1);
  slab(S.asphalt, CARPARK.apron.x0, CARPARK.apron.x1, CARPARK.apron.s0, CARPARK.apron.s1);
  slab(S.asphalt, 17.95, 27.3, 165.0, 222.6);
  slab(S.asphalt, DRIVE_LANE.south.x0, DRIVE_LANE.south.x1, DRIVE_LANE.south.s0, DRIVE_LANE.south.s1);
  slab(S.asphalt, DRIVE_LANE.west.x0, DRIVE_LANE.west.x1, DRIVE_LANE.west.s0, DRIVE_LANE.west.s1);
  slab(S.asphalt, DRIVE_LANE.north.x0, DRIVE_LANE.north.x1, DRIVE_LANE.north.s0, DRIVE_LANE.north.s1);
  // Joining curve between apron and the north drive-thru lane.
  slab(S.asphalt, 104.0, 113.0, 118.0, 128.0);

  // Paving: shopfront footway, east pavement link, JD recess, McDonald's forecourt.
  slab(S.paving, 16.45, 113.2, 160.0, 165.05, 0.05, 0.16);
  slab(S.paving, 16.45, 17.95, 165.05, 223.2, 0.05, 0.16);
  slab(S.paving, 70.3, 78.4, 165.05, 167.25, 0.05, 0.16);
  slab(S.paving, 111.0, 124.0, 122.0, 127.6, 0.05, 0.16);

  // Kerbs and service yard.
  k.box(S.stone, 64.8, Y0 + 0.05, 160.04, 96.4, 0.18, 0.18);
  k.box(S.stone, 17.95, Y0 + 0.05, 194.1, 0.18, 0.18, 57.9);
  slab(S.concrete, CARPARK.serviceYard.x0, CARPARK.serviceYard.x1, CARPARK.serviceYard.s0, CARPARK.serviceYard.s1, 0.035);

  // ---------------------------------------------------------- parking markings
  const acc = accessibleMark(), par = parentMark();
  for (const bay of retailParkBays()) {
    const cx = (bay.x0 + bay.x1) / 2, cs = (bay.s0 + bay.s1) / 2;
    const colour = bay.type === 'accessible' ? blue : bay.type === 'parent' ? yellow : white;
    if (bay.type === 'accessible') k.ibox('matte', blue, cx, Y0 + 0.036, cs, bay.x1 - bay.x0, 0.008, bay.s1 - bay.s0);
    if (bay.row === 'E') {
      for (const sLine of [bay.s0, bay.s1]) k.ibox('matte', colour, cx, Y0 + 0.045, sLine, bay.x1 - bay.x0, 0.012, 0.1);
      k.ibox('matte', colour, bay.x1 - 0.05, Y0 + 0.045, cs, 0.1, 0.012, bay.s1 - bay.s0);
    } else {
      for (const xLine of [bay.x0, bay.x1]) k.ibox('matte', colour, xLine, Y0 + 0.045, cs, 0.1, 0.012, bay.s1 - bay.s0);
      k.ibox('matte', colour, cx, Y0 + 0.045, bay.s0, bay.x1 - bay.x0, 0.012, 0.1);
    }
    if (bay.type === 'accessible') k.decal(acc, cx, cs, 1.7, 1.7, Y0 + 0.054, 0, { transparent: true, roughness: .9 });
    else if (bay.type === 'parent') k.decal(par, cx, cs, 1.7, 1.7, Y0 + 0.054, 0, { transparent: true, roughness: .9 });
  }

  // Aisle centre dashes and direction arrows (white).
  for (const sAisle of [135.4, 146.3, 157.0]) {
    for (let x = 22; x < 130; x += 3.4) {
      if (sAisle === 157.0 && x > 100 && x < 126) continue;
      k.ibox('matte', white, x, Y0 + 0.045, sAisle, 1.5, 0.012, 0.1);
    }
  }
  const inArrow = arrowSign('IN'), outArrow = arrowSign('OUT');
  k.decal(inArrow, 100.6, 110.5, 1.9, 1.9, Y0 + 0.052, 0, { transparent: true, roughness: .9 });
  k.decal(outArrow, 110.2, 106.0, 1.9, 1.9, Y0 + 0.052, Math.PI, { transparent: true, roughness: .9 });
  for (const [ax, as] of [[40, 157.0], [84, 157.0], [40, 146.3], [84, 146.3], [40, 135.4], [84, 135.4]]) {
    k.decal(inArrow, ax, as, 1.5, 1.5, Y0 + 0.052, 0, { transparent: true, roughness: .9 });
  }

  // Drive-thru lane edge lines and hatched order bay.
  for (const sLine of [154.35, 158.55]) k.ibox('matte', white, 114.4, Y0 + 0.045, sLine, 26.4, 0.012, 0.1);
  for (const xLine of [127.3, 130.5]) k.ibox('matte', yellow, xLine, Y0 + 0.045, 140.4, 0.1, 0.012, 34.6);
  for (let i = 0; i < 6; i++) {
    k.ibox('matte', yellow, 131.9, Y0 + 0.045, 130.4 + i * 0.55, 1.1, 0.012, 0.12, Math.PI / 4);
  }
  k.ibox('matte', yellow, 124.8, Y0 + 0.045, 156.4, 0.1, 0.012, 4.1);

  // -------------------------------------------------------------- parked cars
  function addCar(car, collide = true) {
    const [len, wid, bodyH, roofH] = CAR_SPECS[car.kind] || CAR_SPECS.hatch;
    const { x, s, yaw } = car;
    const cos = Math.cos(yaw), sin = Math.sin(yaw);
    const P = (lx, ls) => [x + lx * cos - ls * sin, s + lx * sin + ls * cos];
    k.ibox('satin', car.colour, x, Y0 + 0.62, s, wid, bodyH, len, yaw);
    k.ibox('gloss', 0x161c22, x, Y0 + 0.62 + bodyH / 2 + roofH / 2, s, wid * 0.86, roofH, len * 0.5, yaw);
    for (const lx of [-wid / 2 + 0.04, wid / 2 - 0.04]) {
      for (const ls of [-len * 0.31, len * 0.31]) {
        const [wx, ws] = P(lx, ls);
        k.ibox('matte', 0x121418, wx, Y0 + 0.34, ws, 0.24, 0.64, 0.68, yaw);
      }
    }
    for (const ls of [-len / 2 - 0.02, len / 2 + 0.02]) {
      const [lx2, ls2] = P(0, ls);
      k.ibox('gloss', ls < 0 ? 0xf3f1e6 : 0xb32824, lx2, Y0 + 0.7, ls2, wid * 0.78, 0.14, 0.06, yaw);
    }
    const alongS = Math.abs(Math.cos(yaw)) > 0.5;
    const halfX = alongS ? 1.08 : 2.42, halfS = alongS ? 2.42 : 1.08;
    if (collide) walls.push([x - halfX, x + halfX, s - halfS, s + halfS]);
  }
  for (const car of PARKED_CARS) addCar(car);
  for (const car of DRIVE_CARS) addCar(car);
  // A parked hatch by the payment canopy and a small van at the service yard.
  addCar({ x: 133.8, s: 134.2, yaw: 0, kind: 'hatch', colour: 0x4d5b4f }, false);
  addCar({ x: 108.8, s: 210.4, yaw: Math.PI / 2, kind: 'van', colour: 0xbfc4c8 }, false);

  // ---------------------------------------------------------- car park furniture
  const trolleyColour = 0x1e5fa8;
  function trolley(x, s, yaw = 0) {
    k.ibox('metal', 0xb8bec2, x, Y0 + 0.98, s, 0.56, 0.36, 0.92, yaw);
    k.ibox('metal', 0xb8bec2, x, Y0 + 0.56, s, 0.5, 0.05, 0.86, yaw);
    k.ibox('satin', trolleyColour, x, Y0 + 1.18, s - 0.48, 0.6, 0.06, 0.07, yaw);
    for (const [lx, ls] of [[-0.22, -0.36], [0.22, -0.36], [-0.22, 0.36], [0.22, 0.36]]) {
      k.ibox('matte', 0x1d2124, x + lx, Y0 + 0.42, s + ls, 0.06, 0.16, 0.16, yaw);
    }
  }
  for (const shelter of PARK_PROPS.trolleyShelters) {
    const { x, s, w, d } = shelter;
    for (const sx of [-w / 2 + 0.1, w / 2 - 0.1]) for (const ss of [-d / 2 + 0.1, d / 2 - 0.1]) {
      k.ibox('metal', 0x606a72, x + sx, Y0 + 1.35, s + ss, 0.1, 2.7, 0.1);
    }
    k.ibox('satin', 0x2b3136, x, Y0 + 2.74, s, w + 0.2, 0.12, d + 0.2);
    k.ibox('gloss', 0xf4f2e6, x, Y0 + 2.82, s, w - 0.4, 0.03, d - 0.4);
    for (let i = 0; i < 8; i++) trolley(x - w / 2 + 0.75 + i * 0.34, s + (i % 2 ? 0.42 : -0.38), 0);
    for (let i = 0; i < 5; i++) trolley(x + w / 2 - 0.9 - i * 0.34, s - 0.2, 0);
    k.ibox('satin', 0xe3b31f, x, Y0 + 2.2, s - d / 2, w - 0.2, 0.24, 0.06);
    walls.push([x - w / 2, x + w / 2, s - d / 2, s + d / 2]);
  }
  for (const [bx, bs] of PARK_PROPS.bins) {
    k.icyl('satin', 0x3c4349, bx, Y0 + 0.55, bs, 0.28, 1.1);
    k.icyl('matte', 0x23282c, bx, Y0 + 1.13, bs, 0.3, 0.08);
  }
  for (const [bx, bs] of PARK_PROPS.bollards) {
    k.icyl('matte', 0x2f3438, bx, Y0 + 0.48, bs, 0.085, 0.96);
    k.icyl('matte', 0xe3b31f, bx, Y0 + 0.78, bs, 0.09, 0.1);
  }
  for (const [cx, cs] of PARK_PROPS.columns) {
    k.icyl('satin', 0x70787e, cx, Y0 + 4.8, cs, 0.15, 9.6);
    k.ibox('satin', 0x3b4248, cx, Y0 + 9.66, cs, 0.7, 0.16, 0.34);
    k.ibox('glow', 0xffe9bd, cx, Y0 + 9.56, cs, 0.6, 0.06, 0.26);
    walls.push([cx - 0.24, cx + 0.24, cs - 0.24, cs + 0.24]);
  }
  // ANPR camera masts at the entrance and exit.
  for (const [px, ps] of PARK_PROPS.anprPosts) {
    k.icyl('satin', 0x50585f, px, Y0 + 1.8, ps, 0.075, 3.6);
    k.ibox('satin', 0x2d3338, px, Y0 + 3.6, ps, 0.34, 0.26, 0.5);
    k.ibox('glow', 0x6fd3ff, px, Y0 + 3.6, ps + 0.26, 0.16, 0.1, 0.03);
    walls.push([px - 0.16, px + 0.16, ps - 0.16, ps + 0.16]);
  }
  // Entrance totem and McDonald's pylon at Wembley Park Drive.
  const totemTex = parkTotem(), pylonTex = mcdPylon(), rulesTex = parkRules();
  for (const sign of PARK_PROPS.entranceSigns) {
    const tall = sign.kind === 'mcdonalds';
    const poleH = tall ? 6.2 : 5.4, boardH = tall ? 3.4 : 4.3, boardW = tall ? 2.3 : 2.7;
    const y = Y0 + poleH + boardH / 2 - 0.1;
    k.ibox('satin', 0x39424a, sign.x, Y0 + poleH / 2, sign.s, 0.26, poleH, 0.26);
    k.box(S['metal-dark'], sign.x, y, sign.s, boardW + 0.24, boardH + 0.24, 0.34);
    k.sign(tall ? pylonTex : totemTex, sign.x, y, sign.s - 0.19, boardW, boardH, 0);
    k.sign(tall ? pylonTex : totemTex, sign.x, y, sign.s + 0.19, boardW, boardH, Math.PI);
    walls.push([sign.x - 0.5, sign.x + 0.5, sign.s - 0.3, sign.s + 0.3]);
  }
  for (const sign of PARK_PROPS.baySigns) {
    k.icyl('satin', 0x4b535a, sign.x, Y0 + 1.3, sign.s, 0.06, 2.6);
    k.box(S['metal-dark'], sign.x, Y0 + 2.76, sign.s, 1.72, 0.96, 0.1);
    k.sign(rulesTex, sign.x, Y0 + 2.76, sign.s - 0.06, 1.62, 0.86, 0);
    k.sign(rulesTex, sign.x, Y0 + 2.76, sign.s + 0.06, 1.62, 0.86, Math.PI);
  }

  // ------------------------------------------------------------ shed exterior
  const wallTop = SHED.height;
  for (const [x0, x1, s0, s1] of SHED.blocks) {
    const cx = (x0 + x1) / 2, cs = (s0 + s1) / 2, w = x1 - x0, d = s1 - s0;
    k.box(S['brick-grey'], cx, Y0 + 0.2, cs, w + 0.1, 1.3, d + 0.1);                 // plinth
    k.box(S['panel-grey'], cx, Y0 + 3.625, cs, w, 5.55, d);                          // cladding shaft 0.85-6.4
    k.box(S['metal-dark'], cx, Y0 + wallTop + 0.175, cs, w + 0.26, 0.35, d + 0.26);  // parapet coping
    k.box(S['metal-dark'], cx, Y0 + wallTop - 0.03, cs, w - 0.5, 0.08, d - 0.5);     // roof deck
  }
  // Rooftop plant, rooflights and extract ducts.
  const plantPts = [[36, 180], [44, 196], [58, 186], [84, 178], [96, 176], [106, 188], [88, 196], [100, 192]];
  for (const [px, ps] of plantPts) {
    k.ibox('satin', 0xa9b0b5, px, Y0 + wallTop + 0.55, ps, 2.3, 1.1, 1.7);
    k.icyl('matte', 0x2d3237, px, Y0 + wallTop + 1.16, ps, 0.5, 0.12);
  }
  for (const [px, ps] of [[40, 176], [62, 188], [90, 184]]) {
    k.box(S['glass-dark'], px, Y0 + wallTop + 0.16, ps, 5.2, 0.26, 1.5);
  }
  for (const [px, ps] of [[45.5, 189], [92, 190]]) {
    k.icyl('satin', 0x8a9298, px, Y0 + wallTop + 1.1, ps, 0.34, 2.2);
    k.ibox('matte', 0x596166, px, Y0 + wallTop + 2.28, ps, 0.9, 0.2, 0.9);
  }

  // Shopfront module (glazed 2 m vitrine in front of the shed wall).
  function shopfront(spec, boardTex, boardW, kind) {
    const { x0, x1, front } = spec;
    const back = spec.back ?? SHED.front;
    const W = x1 - x0, cx = (x0 + x1) / 2, d = back - front, mid = (front + back) / 2;
    const glassW = W - 1.9;
    k.box(S.paving, cx, Y0 + 0.03, mid, W, 0.12, d);
    k.box(S['metal-dark'], cx, Y0 + 3.44, mid, W, 0.12, d);
    for (const side of [-1, 1]) {
      const px = cx + side * (W / 2 - 0.45);
      k.box(S['brick-grey'], px, Y0 + 0.425, mid, 0.9, 0.85, d + 0.04);
      k.box(S['panel-grey'], px, Y0 + 3.625, mid, 0.9, 5.55, d + 0.04);
    }
    // Glazing, stall riser and mullions.
    k.box(S['metal-dark'], cx, Y0 + 0.23, mid + 0.62, glassW, 0.46, 0.14);
    k.box(glass, cx, Y0 + 1.93, front + 0.09, glassW, 2.96, 0.05);
    const bays = Math.max(2, Math.round(glassW / 1.85));
    for (let i = 0; i <= bays; i++) {
      const gx = x0 + 0.95 + (glassW * i) / bays;
      k.ibox('satin', 0x232a30, gx, Y0 + 1.92, front + 0.05, 0.075, 2.96, 0.14);
    }
    k.ibox('satin', 0x232a30, cx, Y0 + 3.36, front + 0.05, glassW, 0.09, 0.15);
    k.ibox('satin', 0x232a30, cx, Y0 + 0.5, front + 0.05, glassW, 0.1, 0.15);
    // Entrance doors (closed sliding leaves, or automatic doors for the Lidl lobby).
    const doorW = kind === 'lidl' ? 2.6 : 1.9;
    for (const side of [-1, 1]) {
      k.ibox('metal', 0x3a4248, spec.doorX + side * (doorW / 2 + 0.06), Y0 + 1.55, front + 0.04, 0.1, 3.1, 0.2);
      k.box(glass, spec.doorX + side * doorW / 4, Y0 + 1.55, front + 0.03, doorW / 2 - 0.06, 2.86, 0.04);
      k.ibox('satin', 0x5a6268, spec.doorX + side * 0.14, Y0 + 1.25, front - 0.02, 0.05, 0.6, 0.05);
    }
    k.ibox('metal', 0x3a4248, spec.doorX, Y0 + 3.12, front + 0.04, doorW + 0.24, 0.14, 0.2);
    k.sign(plate(512, 128, kind === 'lidl' ? '#0b4ea2' : '#2a3036', [[kind === 'lidl' ? 'AUTOMATIC DOORS' : 'ENTRANCE', 64, 46, '#ffffff']]),
      spec.doorX, Y0 + 2.94, front - 0.06, 1.4, 0.34, 0);
    // Fascia + brand sign.
    k.box(S['metal-dark'], cx, Y0 + 4.32, mid, W, 1.76, d);
    const bh = Math.min(1.42, (W - 3.2) * 0.25), bw = bh * 4;
    k.sign(boardTex, cx, Y0 + 4.32, front - 0.06, bw, bh, 0);
    // Upper cladding strip above the fascia.
    k.box(S['panel-grey'], cx, Y0 + 5.8, mid, W, 1.2, d);
    // Entrance canopy over the doors.
    k.box(S['metal-dark'], spec.doorX, Y0 + 3.58, front - 0.85, doorW + 1.8, 0.14, 1.9);
    k.ibox('glow', 0xffefc8, spec.doorX, Y0 + 3.49, front - 1.1, doorW + 1.1, 0.04, 0.16);

    // Lit backdrop and window displays (parallax through the glass).
    k.box(S['window-warm'], cx, Y0 + 1.9, back - 0.045, glassW - 0.15, 2.7, 0.04);
    if (kind === 'jdsports') {
      for (let col = 0; col < 9; col++) {
        const sx = x0 + 1.85 + col * ((W - 3.7) / 8);
        if (Math.abs(sx - spec.doorX) < 1.55) continue;
        for (let lvl = 0; lvl < 4; lvl++) {
          const y = 0.98 + lvl * 0.56;
          k.ibox('satin', 0xe6e4de, sx, Y0 + y - 0.035, back - 0.26, 0.92, 0.055, 0.3);
          k.ibox('satin', [0xd93b2f, 0x2a58a8, 0xf0b626, 0x1f2327, 0xe9e9e9, 0x4a8b4f][(col + lvl) % 6],
            sx, Y0 + y + 0.13, back - 0.3, 0.56, 0.2, 0.22);
        }
      }
      for (const mx of [spec.doorX - 2.6, spec.doorX + 2.4]) {
        k.icyl('matte', 0x22262a, mx, Y0 + 0.42, front + 1.2, 0.09, 0.84);
        k.ibox('satin', 0x2c3238, mx, Y0 + 1.29, front + 1.2, 0.46, 0.72, 0.24);
        k.iball('matte', 0xe0d4c4, mx, Y0 + 1.86, front + 1.2, 0.25, 0.29, 0.25);
      }
      k.sign(plate(512, 256, '#f7d117', [['SALE', 96, 120, '#101113', 900], ['UP TO 50% OFF', 196, 52, '#101113']]),
        spec.doorX - 4.9, Y0 + 2.2, back - 0.34, 1.7, 0.85, 0);
    } else if (kind === 'currys') {
      for (let col = 0; col < 7; col++) {
        const sx = x0 + 1.95 + col * ((W - 3.9) / 6);
        if (Math.abs(sx - spec.doorX) < 1.6) continue;
        for (let row = 0; row < 2; row++) {
          const y = 1.6 + row * 0.92;
          k.ibox('matte', 0x14171b, sx, Y0 + y, back - 0.28, 1.3, 0.78, 0.09);
          k.ibox('glow', [0x7fa7c9, 0x9cb6c9, 0x5d7b95][(col + row) % 3], sx, Y0 + y, back - 0.335, 1.16, 0.64, 0.02);
        }
      }
      for (let i = 0; i < 5; i++) {
        const sx = x0 + 2.5 + i * 2.35;
        if (Math.abs(sx - spec.doorX) < 1.7) continue;
        k.ibox('satin', 0xe8ebee, sx, Y0 + 0.86, front + 1.15, 0.72, 1.52, 0.7);
        k.icyl('gloss', 0x2c3a45, sx, Y0 + 0.86, front + 0.78, 0.22, 0.05, Math.PI / 2);
      }
      k.sign(plate(512, 192, '#0b3d91', [[UNITS.currys.sign, 66, 52, '#ffffff', 800], ['LAPTOPS · TV · APPLIANCES', 140, 34, '#ffd400', 700]]),
        spec.doorX - 0.2, Y0 + 2.62, front + 0.55, 5.4, 0.72, 0);
    } else if (kind === 'lidl') {
      for (let i = 0; i < 7; i++) trolley(x0 + 2.3 + i * 0.28, front + 1.15, 0);
      for (let i = 0; i < 5; i++) {
        const sx = x1 - 6.6 + (i % 3) * 1.52, ss = front + 0.85 + Math.floor(i / 3) * 0.9;
        k.ibox('satin', 0x4e5a4c, sx, Y0 + 0.42, ss, 1.34, 0.72, 0.8);
        k.ibox('satin', [0xc43d20, 0x84a139, 0xe39c27, 0xdac24f, 0x86a658][i % 5], sx, Y0 + 0.83, ss, 1.18, 0.16, 0.66);
      }
      k.sign(lidlFascia(), spec.doorX - 6.7, Y0 + 2.2, back - 0.34, 4.4, 1.1, 0);
      k.sign(plate(384, 512, '#ffd400', [['MIDDLE', 150, 78, '#0b4ea2', 900], ['OF LIDL', 250, 78, '#0b4ea2', 900], ['THIS WEEK', 388, 54, '#e4002b', 800]]),
        spec.doorX + 5.5, Y0 + 1.8, front + 1.16, 1.25, 1.7, 0);
      k.ibox('glow', 0xe9f4ff, cx, Y0 + 3.3, front + 0.8, glassW - 1.2, 0.05, 0.18);
    }
  }

  shopfront(UNITS.currys, currysFascia(), 15.5, 'currys');
  shopfront(UNITS.jdsports, jdFascia(), 13.8, 'jdsports');
  shopfront(UNITS.lidl, lidlFascia(), 17.5, 'lidl');

  // JD Sports recessed entrance bay (x 70.3-78.4, front at s = 167.2).
  {
    const r = UNITS.jdsports.recess;
    const W = r.x1 - r.x0, cx = (r.x0 + r.x1) / 2, back = 168.2, mid = (r.s + back) / 2;
    k.box(S.paving, cx, Y0 + 0.03, (165.05 + r.s) / 2, W, 0.12, r.s - 164.99);
    k.box(S.paving, cx, Y0 + 0.05, mid, W, 0.12, back - r.s);
    for (const px of [r.x0 + 0.35, r.x1 - 0.35]) {
      k.box(S['brick-grey'], px, Y0 + 0.425, mid, 0.7, 0.85, back - r.s);
      k.box(S['panel-grey'], px, Y0 + 3.625, mid, 0.7, 5.55, back - r.s);
    }
    k.box(S['metal-dark'], cx, Y0 + 3.44, mid, W, 0.14, back - r.s);
    k.box(S['metal-dark'], cx, Y0 + 4.32, mid, W, 1.76, back - r.s);
    k.sign(jdFascia(), cx, Y0 + 4.32, r.s - 0.06, 6.0, 1.5, 0);
    k.box(S['panel-grey'], cx, Y0 + 5.8, mid, W, 1.2, back - r.s);
    k.box(S['metal-dark'], cx, Y0 + 6.57, mid, W, 0.35, back - r.s + 0.2);
    const glassW = W - 1.4;
    k.box(glass, cx, Y0 + 1.93, r.s + 0.08, glassW, 2.96, 0.05);
    for (const gx of [r.x0 + 0.7, r.doorX - 1.25, r.doorX + 1.25, r.x1 - 0.7]) {
      k.ibox('satin', 0x232a30, gx, Y0 + 1.92, r.s + 0.04, 0.08, 2.96, 0.14);
    }
    k.box(glass, r.doorX, Y0 + 1.55, r.s + 0.02, 2.4, 2.86, 0.04);
    k.ibox('satin', 0x5a6268, r.doorX - 0.16, Y0 + 1.25, r.s - 0.04, 0.05, 0.6, 0.05);
    k.ibox('satin', 0x5a6268, r.doorX + 0.16, Y0 + 1.25, r.s - 0.04, 0.05, 0.6, 0.05);
    k.box(S['window-warm'], cx, Y0 + 1.9, back - 0.05, glassW - 0.1, 2.7, 0.04);
    for (let col = 0; col < 6; col++) {
      const sx = r.x0 + 1.3 + col * ((W - 2.6) / 5);
      if (Math.abs(sx - r.doorX) < 1.3) continue;
      for (let lvl = 0; lvl < 4; lvl++) {
        const y = 0.98 + lvl * 0.56;
        k.ibox('satin', 0xe6e4de, sx, Y0 + y - 0.035, back - 0.26, 0.9, 0.055, 0.3);
        k.ibox('satin', [0xd93b2f, 0x2a58a8, 0xf0b626, 0x1f2327, 0xe9e9e9, 0x4a8b4f][(col + lvl) % 6],
          sx, Y0 + y + 0.13, back - 0.3, 0.56, 0.2, 0.22);
      }
    }
  }

  // Shed service yard: roller shutters, cages, compactor and fencing.
  for (const doorX of [86.2, 97.6]) {
    k.box(S['metal-dark'], doorX, Y0 + 1.65, 205.36, 3.6, 3.1, 0.12);
    for (let i = 0; i < 7; i++) k.ibox('satin', 0x525a60, doorX, Y0 + 0.35 + i * 0.42, 205.44, 3.5, 0.05, 0.05);
  }
  k.ibox('satin', 0x3d6b46, 88.5, Y0 + 1.25, 209.2, 2.6, 1.6, 1.6);       // compactor skip
  for (const [bx, bs] of [[93.4, 209.8], [95.4, 210.2], [99.6, 208.4]]) {
    k.ibox('metal', 0xb8bec2, bx, Y0 + 0.85, bs, 1.2, 1.3, 1.1);
  }
  for (let x = 79.2; x <= 112.4; x += 2.4) {
    k.ibox('satin', 0x4b545b, x, Y0 + 1.2, 216.1, 0.12, 2.4, 0.12);
  }
  k.box(S['metal-dark'], 95.8, Y0 + 2.36, 216.1, 33.6, 0.12, 0.1);
  walls.push([78.3, 113.2, 205.4, 216.3]);

  // ------------------------------------------------------- McDonald's pavilion
  {
    const bx0 = MCD.x0, bx1 = MCD.x1, bs0 = MCD.bodyFront, bs1 = MCD.s1;
    const cx = (bx0 + bx1) / 2, cs = (bs0 + bs1) / 2, W = bx1 - bx0, D = bs1 - bs0;
    k.box(S['brick-grey'], cx, Y0 + 0.2, cs, W + 0.1, 1.3, D + 0.1);
    k.box(S['panel-grey'], cx, Y0 + 3.225, cs, W, 4.75, D);                     // 0.85-5.6
    k.box(S['metal-dark'], cx, Y0 + MCD.height + 0.175, cs, W + 0.24, 0.35, D + 0.24);
    k.box(S['metal-dark'], cx, Y0 + MCD.height - 0.03, cs, W - 0.5, 0.08, D - 0.5);
    for (const [px, ps] of [[114.5, 145], [121.5, 146.5]]) {
      k.ibox('satin', 0xa9b0b5, px, Y0 + MCD.height + 0.52, ps, 2.1, 1.0, 1.6);
      k.icyl('matte', 0x2d3237, px, Y0 + MCD.height + 1.06, ps, 0.45, 0.12);
    }

    // North glazed front (dining room frontage).
    const front = MCD.doorS, back = MCD.bodyFront;
    const mid = (front + back) / 2, d = back - front;
    k.box(S.paving, cx, Y0 + 0.03, mid, W, 0.12, d);
    k.box(S['metal-dark'], cx, Y0 + 3.44, mid, W, 0.12, d);
    for (const px of [bx0 + 0.45, bx1 - 0.45]) {
      k.box(S['brick-grey'], px, Y0 + 0.425, mid, 0.9, 0.85, d + 0.04);
      k.box(S['panel-grey'], px, Y0 + 3.625, mid, 0.9, 5.55, d + 0.04);
    }
    const glassW = W - 1.9;
    k.box(S['metal-dark'], cx, Y0 + 0.23, mid + 0.62, glassW, 0.46, 0.14);
    k.box(glass, cx, Y0 + 1.93, front + 0.09, glassW, 2.96, 0.05);
    const bays = Math.round(glassW / 2.1);
    for (let i = 0; i <= bays; i++) {
      k.ibox('satin', 0x232a30, bx0 + 0.95 + (glassW * i) / bays, Y0 + 1.92, front + 0.05, 0.08, 2.96, 0.14);
    }
    k.ibox('satin', 0x232a30, cx, Y0 + 3.36, front + 0.05, glassW, 0.09, 0.15);
    for (const side of [-1, 1]) {
      k.ibox('metal', 0x3a4248, MCD.doorX + side * 1.04, Y0 + 1.55, front + 0.04, 0.1, 3.1, 0.2);
      k.box(glass, MCD.doorX + side * 0.5, Y0 + 1.55, front + 0.03, 0.92, 2.86, 0.04);
      k.ibox('satin', 0x5a6268, MCD.doorX + side * 0.15, Y0 + 1.25, front - 0.02, 0.05, 0.6, 0.05);
    }
    k.ibox('metal', 0x3a4248, MCD.doorX, Y0 + 3.12, front + 0.04, 2.3, 0.14, 0.2);
    k.box(S['metal-dark'], cx, Y0 + 4.32, mid, W, 1.76, d);
    k.sign(mcdFascia(), cx, Y0 + 4.32, front - 0.06, 6.0, 1.5, 0);
    k.box(S['panel-grey'], cx, Y0 + 5.43, mid, W, 0.34, d);
    k.box(S['metal-dark'], MCD.doorX, Y0 + 3.58, front - 0.95, 5.2, 0.14, 2.0);
    k.ibox('glow', 0xffe2a6, MCD.doorX, Y0 + 3.49, front - 1.3, 4.4, 0.04, 0.16);
    // Warm dining silhouettes seen through the glass.
    k.box(S['window-warm'], cx, Y0 + 1.9, back - 0.05, glassW - 0.1, 2.7, 0.04);
    for (const [tx, ts, col] of [[114.2, 127.6, 0x8f2a26], [121.0, 127.6, 0x50585e], [118.6, 127.7, 0x8f2a26]]) {
      k.ibox('fabric', col, tx, Y0 + 0.72, ts, 0.9, 0.9, 0.6);
      k.ibox('satin', 0xd8d3c7, tx, Y0 + 0.76, ts + 0.6, 0.8, 0.06, 0.6);
    }
    for (const px of [112.4, 116.8, 120.2, 124.2]) {
      k.icyl('glow', 0xffdba6, px, Y0 + 2.55, front + 0.9, 0.12, 0.16);
      k.irod('metal', 0x3a3a3a, px, Y0 + 2.62, front + 0.9, px, Y0 + 3.25, front + 0.9, 0.014);
    }

    // West elevation: drive-thru payment / collection windows under the canopy.
    const canopy = MCD.driveCanopy;
    for (const ws of [130.6, 133.4]) {
      k.box(S['glass-dark'], bx1 + 0.05, Y0 + 1.45, ws, 0.08, 1.35, 1.5);
      k.box(S['window-warm'], bx1 + 0.09, Y0 + 1.45, ws, 0.04, 1.2, 1.34);
      k.ibox('satin', 0x2a2e32, bx1 + 0.1, Y0 + 2.2, ws, 0.14, 0.16, 1.7);
    }
    k.box(S['metal-dark'], (bx1 + canopy.x1) / 2, Y0 + 3.05, (canopy.s0 + canopy.s1) / 2, canopy.x1 - bx1, 0.22, canopy.s1 - canopy.s0);
    k.ibox('glow', 0xffe2a6, bx1 + 1.6, Y0 + 2.92, (canopy.s0 + canopy.s1) / 2, 2.2, 0.05, 0.16);
    k.ibox('satin', 0xffc72c, bx1 + 0.14, Y0 + 3.05, (canopy.s0 + canopy.s1) / 2, 0.12, 0.26, canopy.s1 - canopy.s0);
    for (const px of [bx1 + 0.25, canopy.x1 - 0.25]) {
      k.icyl('satin', 0x4d565d, px, Y0 + 1.45, canopy.s1 - 0.25, 0.09, 2.9);
    }
    k.sign(plate(768, 160, '#2a2e32', [["McDonald's DRIVE THRU", 80, 66, '#ffc72c']]),
      bx1 + 0.02, Y0 + 4.3, 144.5, 6.2, 0.9, Math.PI / 2);

    // Menu boards on posts along the one-way lane, facing approaching drivers.
    const menuTex = menuBoard();
    for (const board of PARK_PROPS.driveMenuBoards) {
      for (const dx of [-0.72, 0.72]) k.icyl('satin', 0x4b535a, board.x + dx, Y0 + 0.68, board.s, 0.06, 1.36);
      k.box(S['metal-dark'], board.x, Y0 + 1.95, board.s, 2.0, 1.3, 0.16);
      k.sign(menuTex, board.x, Y0 + 1.95, board.s + 0.09, 1.86, 1.16, Math.PI);
      walls.push([board.x - 1.02, board.x + 1.02, board.s - 0.14, board.s + 0.14]);
    }
    // Order / pay markers on the kerb.
    k.sign(plate(384, 96, '#b3201d', [['ORDER HERE', 48, 44, '#ffffff']]), bx1 + 0.9, Y0 + 2.9, 129.6, 1.3, 0.32, Math.PI / 2);
    k.sign(plate(384, 96, '#b3201d', [['PAY HERE', 48, 44, '#ffffff']]), bx1 + 0.9, Y0 + 2.9, 134.4, 1.3, 0.32, Math.PI / 2);
    // Outdoor bench and bin by the entrance.
    k.ibox('satin', 0x6c4a35, 112.4, Y0 + 0.45, 125.2, 1.8, 0.08, 0.5);
    for (const lx of [-0.75, 0.75]) k.ibox('metal', 0x3c444a, 112.4 + lx, Y0 + 0.23, 125.2, 0.08, 0.46, 0.46);
    k.icyl('satin', 0x394045, 122.9, Y0 + 0.5, 125.0, 0.26, 1.0);
    walls.push([111.4, 113.4, 124.8, 125.6]);
  }

  k.flush();
  return { group: k.group };
}
