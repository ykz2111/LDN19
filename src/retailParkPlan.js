// Stadium Retail Park (Wembley Park Drive, HA9 8TS) — single source of truth
// for the retail park, McDonald's, customer car park and drive-thru.
//
// Coordinates are the game's local metres (x west, s south, z = -s), derived
// from OpenStreetMap contributors' data (ODbL) using src/coords.js toLocal():
//   Stadium Retail Park building  — OSM way 43307317
//   McDonald's                    — OSM way 249344515
//   Customer car park             — OSM way 1389637151 (surface parking)
//   Car park aisles / drive-thru  — OSM ways 43307310-43307316, 43477251, 249344519
//   Wembley Park Drive (A4089)    — OSM ways 43307987, 43307988, 326748223-6
// Unit tenancy (Lidl Unit 3, JD Sports Unit 1B, Currys Unit 1A, McDonald's)
// follows the addresses in STADIUM_RETAIL_PARK.md. Footprints are surveyed;
// unit splits, bay counts, interior layouts and the drive-thru lane are
// playable estimates, not a survey.

export const RETAIL_LABEL = 'STADIUM RETAIL PARK · HA9 8TS';
export const RETAIL_ZONE = { x0: 16.4, x1: 132.0, s0: 88.0, s1: 224.0 };

// The stepped flat-roofed shed. Massing boxes stand 2.1 m behind the glazed
// shopfront line; the JD Sports entrance sits in the recessed bay at s=167.2.
export const SHED = {
  height: 6.4,
  parapet: 6.75,
  front: 167.1,
  blocks: [
    [27.3, 50.4, 167.1, 222.1],
    [50.4, 70.3, 167.1, 215.9],
    [70.3, 78.4, 168.2, 197.2],
    [78.4, 113.2, 167.1, 205.3]
  ]
};

// Axis-aligned collision boxes for the shed, following its north frontage and
// the JD recess so the door there stays reachable.
export const SHED_WALLS = [
  [27.3, 50.4, 165.0, 222.1],
  [50.4, 70.3, 165.0, 215.9],
  [70.3, 78.4, 167.2, 197.2],
  [78.4, 113.2, 165.0, 205.3]
];

export const UNITS = {
  currys: {
    id: 'currys', name: 'Currys PC World', unit: 'Unit 1A',
    address: 'Unit 1A · Stadium Retail Park · HA9 8TS',
    x0: 27.3, x1: 50.4, front: 165.1, back: 167.1, sign: 'CURYS PC WORLD',
    doorX: 38.85, walkIn: false
  },
  jdsports: {
    id: 'jdsports', name: 'JD Sports', unit: 'Unit 1B',
    address: 'Unit 1B · Stadium Retail Park · HA9 8TS',
    x0: 50.4, x1: 70.3, front: 165.1, back: 167.1, sign: 'JD SPORTS',
    doorX: 60.35, walkIn: false,
    recess: { x0: 70.3, x1: 78.4, s: 167.2, doorX: 74.35, depth: 2.1 }
  },
  lidl: {
    id: 'lidl', name: 'Lidl', unit: 'Unit 3',
    address: 'Unit 3 · Stadium Retail Park · HA9 8TS',
    x0: 78.4, x1: 113.2, front: 165.0, back: 167.1, sign: 'LIDL',
    doorX: 95.8, walkIn: true
  }
};

export const MCD = {
  id: 'mcdonalds', name: "McDonald's",
  address: '4 Stadium Retail Park · Wembley Park Drive · HA9 8TS',
  x0: 110.2, x1: 126.4, s0: 126.8, s1: 154.6,
  bodyFront: 128.4, height: 5.6, parapet: 6.1,
  doorX: 117.5, doorS: 126.8,
  // Canopy over the drive-thru payment / collection windows on the west side.
  driveCanopy: { x1: 130.5, s0: 128.6, s1: 135.4 },
  // Width of the one-way drive-thru loop (OSM way 43477251, one-way).
  laneWidth: 4.6,
  lane: [[101.0, 156.4], [128.9, 156.4], [128.9, 125.0], [111.0, 123.6]]
};

export const CARPARK = {
  lot: { x0: 16.45, x1: 101.0, s0: 127.6, s1: 160.0 },
  footway: { x0: 16.45, x1: 113.2, s0: 160.0, s1: 165.05 },
  east: { x0: 16.45, x1: 27.3, s0: 165.0, s1: 223.2 },
  apron: { x0: 98.0, x1: 113.0, s0: 90.0, s1: 127.6 },
  serviceYard: { x0: 78.3, x1: 113.2, s0: 205.3, s1: 216.2 }
};

// Parking rows inside the north lot (bay 2.4 x 4.8 m) and the east strip
// beside the Currys wing (single-loaded bays on a 5.4 m aisle).
export const BAY_ROWS = [
  { id: 'A', x0: 20.2, x1: 92.2, s0: 127.6, s1: 132.4, face: 1 },
  { id: 'B', x0: 20.2, x1: 99.4, s0: 138.4, s1: 143.2, face: -1 },
  { id: 'C', x0: 20.2, x1: 99.4, s0: 149.2, s1: 154.0, face: 1 }
];
export const BAY_W = 2.4;
export const EAST_BAYS = {
  x0: 22.4, x1: 27.3, s0: 166.2, s1: 218.4, step: 2.5,
  aisle: { x0: 17.95, x1: 22.4, s0: 165.4, s1: 222.6 }
};

export function retailParkBays() {
  const bays = [];
  for (const row of BAY_ROWS) {
    const n = Math.floor((row.x1 - row.x0) / BAY_W + 1e-6);
    for (let i = 0; i < n; i++) {
      const x0 = row.x0 + i * BAY_W, x1 = x0 + BAY_W;
      let type = 'standard';
      if (row.id === 'C' && i >= 29) type = 'accessible';
      else if (row.id === 'C' && i >= 23 && i <= 25) type = 'parent';
      bays.push({ row: row.id, x0: x0 + 0.06, x1: x1 - 0.06, s0: row.s0 + 0.05, s1: row.s1 - 0.05, type });
    }
  }
  const eastN = Math.floor((EAST_BAYS.s1 - EAST_BAYS.s0) / EAST_BAYS.step + 1e-6);
  for (let i = 0; i < eastN; i++) {
    const s0 = EAST_BAYS.s0 + i * EAST_BAYS.step, s1 = s0 + EAST_BAYS.step;
    const type = i < 2 ? 'accessible' : 'standard';
    bays.push({ row: 'E', x0: EAST_BAYS.x0 + 0.06, x1: EAST_BAYS.x1 - 0.06, s0: s0 + 0.06, s1: s1 - 0.06, type });
  }
  return bays;
}

// Drive-thru lane strips (walkable) north and west of McDonald's.
export const DRIVE_LANE = {
  south: { x0: 101.0, x1: 131.4, s0: 153.9, s1: 158.9 },
  west: { x0: 126.8, x1: 131.4, s0: 122.4, s1: 158.9 },
  north: { x0: 105.0, x1: 131.4, s0: 118.8, s1: 127.6 }
};

// Deterministic parked cars in and around the bays. No car sits in an
// accessible or parent-and-child bay; the drive-thru holds a short queue.
const CAR_KINDS = ['hatch', 'saloon', 'suv', 'hatch', 'van'];
const CAR_COLOURS = [0xd8dadc, 0x9aa2a8, 0x2b2f33, 0x394d6e, 0x8a2a2a, 0x4d5b4f, 0xbfc4c8, 0x1f2a3a];

function hash01(n) {
  let t = Math.imul(n ^ (n >>> 15), 1 | n);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

function buildParkedCars() {
  const cars = [];
  const bays = retailParkBays();
  bays.forEach((bay, i) => {
    if (bay.type !== 'standard') return;
    if (hash01(i * 17 + 3) > 0.27) return;
    const cx = (bay.x0 + bay.x1) / 2;
    const cs = (bay.s0 + bay.s1) / 2;
    const yaw = bay.row === 'E'
      ? (hash01(i * 29 + 7) > 0.5 ? Math.PI / 2 : -Math.PI / 2)
      : (hash01(i * 29 + 7) > 0.5 ? 0 : Math.PI);
    cars.push({
      x: cx, s: cs, yaw,
      kind: CAR_KINDS[Math.floor(hash01(i * 31 + 5) * CAR_KINDS.length)],
      colour: CAR_COLOURS[Math.floor(hash01(i * 13 + 11) * CAR_COLOURS.length)]
    });
  });
  return cars;
}
export const PARKED_CARS = buildParkedCars();

// Two cars in the McDonald's drive-thru lane: one at the order canopy, one
// waiting behind the menu boards, plus one at the kerb near the entrance.
export const DRIVE_CARS = [
  { x: 128.9, s: 131.6, yaw: 0, kind: 'hatch', colour: 0x394d6e },
  { x: 128.9, s: 141.5, yaw: 0, kind: 'saloon', colour: 0xbfc4c8 }
];

// Trolley shelters, sign totems, car park columns and ANPR posts share these
// anchors between the geometry and the collision list.
export const PARK_PROPS = {
  trolleyShelters: [
    { x: 84.6, s: 161.2, w: 5.2, d: 2.4 },
    { x: 54.6, s: 161.2, w: 5.2, d: 2.4 }
  ],
  columns: [[21.2, 136.0], [59.8, 136.0], [97.2, 136.2], [59.8, 147.4]],
  anprPosts: [[99.2, 102.4], [112.3, 102.4]],
  entranceSigns: [
    { x: 96.7, s: 103.0, ry: 0, kind: 'totem' },
    { x: 115.8, s: 106.4, ry: 0, kind: 'mcdonalds' }
  ],
  baySigns: [{ x: 99.9, s: 127.3, ry: 0 }, { x: 60.5, s: 160.2, ry: 0 }],
  driveMenuBoards: [{ x: 133.2, s: 149.8 }, { x: 133.2, s: 146.0 }],
  bins: [[90.4, 161.6], [62.4, 161.6], [34.5, 161.6]],
  bollards: (() => {
    const out = [];
    for (let x = 22; x <= 98; x += 5.33) {
      if (Math.abs(x - 38.85) < 3 || Math.abs(x - 60.35) < 3 || Math.abs(x - 74.35) < 3.4 || Math.abs(x - 95.8) < 3.6) continue;
      out.push([x, 160.45]);
    }
    for (let s = 168; s <= 216; s += 8) out.push([17.3, s]);
    return out;
  })()
};

export function inRetailPark(x, s) {
  return x >= RETAIL_ZONE.x0 && x <= RETAIL_ZONE.x1 && s >= RETAIL_ZONE.s0 && s <= RETAIL_ZONE.s1;
}

export function retailParkWalk(x, s) {
  const inRect = r => x >= r.x0 && x <= r.x1 && s >= r.s0 && s <= r.s1;
  if (inRect(CARPARK.lot) || inRect(CARPARK.east) || inRect(CARPARK.apron)) return true;
  if (inRect(EAST_BAYS.aisle)) return true;
  if (inRect(CARPARK.footway)) return true;
  if (x >= UNITS.jdsports.recess.x0 && x <= UNITS.jdsports.recess.x1 &&
      s > 165.05 && s <= 167.35) return true; // JD Sports recessed doorway
  if (inRect(DRIVE_LANE.south) || inRect(DRIVE_LANE.west) || inRect(DRIVE_LANE.north)) return true;
  // Pedestrian link from the Olympic Way steps (OSM 1543018704-6).
  if (x >= 16.45 && x <= 27.3 && s >= 215.0 && s <= 223.4) return true;
  return false;
}

export function retailParkPlace(x, s) {
  if (x >= MCD.x0 - 1.5 && x <= MCD.x1 + 1.5 && s >= MCD.s0 - 4 && s <= MCD.s1 + 1) return "McDonald's";
  if (s >= 158.8 && s <= 165.5) {
    if (x > UNITS.lidl.x0 && x < UNITS.lidl.x1) return 'Lidl';
    if (x > UNITS.currys.x0 && x < UNITS.currys.x1) return 'Currys PC World';
    if (x > UNITS.jdsports.recess.x0 - 0.1 && x < UNITS.jdsports.recess.x1) return 'JD Sports';
    if (x > UNITS.jdsports.x0 && x <= UNITS.jdsports.recess.x0) return 'JD Sports';
    return 'Stadium Retail Park';
  }
  if (s >= 127.4 && s <= 160 && x >= 16 && x <= 102) return 'Customer car park';
  if (s >= 98 && s <= 127.6 && x >= 97) return 'Customer car park entrance';
  return 'Stadium Retail Park';
}

// Walkable interiors for Lidl and McDonald's (street doors are registered in
// src/interiors.js).
export const RETAIL_PARK_DOORS = [
  {
    id: 'lidl', x: UNITS.lidl.doorX, s: UNITS.lidl.front + 0.15, radius: 3.0,
    label: 'Lidl', address: 'Unit 3 · Stadium Retail Park · HA9 8TS', shop: true
  },
  {
    id: 'mcdonalds', x: MCD.doorX, s: MCD.doorS + 0.05, radius: 2.8,
    label: "McDonald's", address: 'Stadium Retail Park · Wembley Park Drive · HA9 8TS', shop: true
  }
];

// The shopfront faces north onto the car park; the interiors are staged at
// isolated origins so their local x/s never collide with the street.
export const RETAIL_ROOM_ORIGINS = {
  lidl: [17000, 0],
  mcdonalds: [17300, 0]
};
