// Real-world London Designer Outlet alignment on Wembley Park Boulevard
// (centered near SURVEY.ldo = (382.0, 697.6)). Preserves all four walkable
// retail interiors while replacing the fictional 27 m residential slab with
// the real 3-storey open-air shopping arcade + Cineworld cinema crown.
export const OUTLET_FRONT = 668;
export const OUTLET_BACK = 724;
export const OUTLET_X0 = 330;
export const OUTLET_X1 = 426;
export const OUTLET_GROUND_H = 4.45;
export const OUTLET_TERRACE_H = 9.4;
export const OUTLET_UPPER_H = 14.2; // 3 retail storeys (plus Cineworld parapet at 17.6 m)

// Pedestrian approach running SW along true Wembley Park Blvd from Lakeside Way
// (at Hilton forecourt) into London Designer Outlet's open-air mall frontage.
export const OUTLET_PATH = [
  [265, 575],
  [336, 575],
  [336, 663],
  [424, 663]
];

export const OUTLET_PORTAL = {
  x: 382.5,
  opening: 5.4,
  height: 3.8,
  sign: 'LONDON DESIGNER OUTLET'
};

export const OUTLET_UNITS = [
  {
    id: 'outlet-wagamama', brand: 'wagamama', sign: 'wagamama', unit: '104', kind: 'restaurant',
    x0: 332, x1: 344, doorX: 338.0, doorWidth: 2.4,
    fascia: 0x1c1e1d, signBg: '#1c1e1d', signFg: '#f4f2ec', accent: '#6cbd58',
    interior: { width: 10.6, depth: 9.2, height: 4.1, floor: 'wood-floor', floorTint: 0xd0bc96, wall: 0x262928, lit: 22 },
    note: 'Open kitchen, communal canteen benches and green tiled back pass; dimensions and layout estimated.'
  },
  {
    id: 'outlet-prezzo', brand: 'Prezzo', sign: 'PREZZO', unit: '66', kind: 'restaurant',
    x0: 344, x1: 356, doorX: 350.0, doorWidth: 2.3,
    fascia: 0x242832, signBg: '#242832', signFg: '#f6f3ec', accent: '#c9a66b',
    interior: { width: 10.4, depth: 9.2, height: 4.1, floor: 'wood-floor', floorTint: 0x9b7958, wall: 0xeee9df, lit: 18 },
    note: 'Tile floor to the pass, wood dining zone, curved pizza oven and banquettes; dimensions estimated.'
  },
  {
    id: 'outlet-gap', brand: 'GAP Outlet', sign: 'GAP', unit: '80', kind: 'retail',
    x0: 356, x1: 374, doorX: 365.0, doorWidth: 3.0,
    fascia: 0x13264a, signBg: '#13264a', signFg: '#ffffff', accent: '#23427c',
    interior: { width: 15.8, depth: 11.4, height: 4.1, floor: 'wood-floor', floorTint: 0xd8cdb8, wall: 0xf4f3ef, lit: 32 },
    note: 'Denim perimeter bays, folded table stacks, cash desk and fitting alcoves; dimensions estimated.'
  },
  {
    id: 'outlet-treatz', brand: 'Treatz', sign: 'TREATZ', unit: '5a', kind: 'dessert',
    x0: 394, x1: 406, doorX: 400.0, doorWidth: 2.2,
    fascia: 0x451a57, signBg: '#451a57', signFg: '#ff8bd1', accent: '#f15bb5',
    interior: { width: 9.8, depth: 8.6, height: 3.9, floor: 'stone', floorTint: 0xf2eef4, wall: 0xfcf9fe, lit: 22 },
    note: 'Gelato display case, pink neon counter canopy and booth seating; dimensions estimated.'
  }
];

export const OUTLET_TERRACE_SIGN = {
  text: ['CABANA', 'RIO STREET FOOD'],
  x: 368.5,
  y: 6.45,
  width: 9.6,
  height: 0.9
};
