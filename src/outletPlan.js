// London Designer Outlet — the late-2019 first row seen from the Wembley Park
// Boulevard / Lakeside Way approach. Evidence record: OUTLET.md.
//
// Cross-checked against the archived 12 December 2019 store directory, the
// July 2019 site guide (linked from the 17 November 2019 Centre Map page) and
// the 19 June 2019 photograph of the eastern entrance. The four units below
// are the confirmed arrival row: Wagamama and Prezzo on the tower side of the
// main entrance, GAP Outlet and Treatz on the other. Unit numbers are the
// site guide's. Every dimension, bay width, door width and interior fit-out is
// an estimate labelled as such — no dimensioned unit plan was found.

export const OUTLET_FRONT = 588;   // facade line, south side of Lakeside Way
export const OUTLET_BACK = 600;    // estimated block depth behind the row
export const OUTLET_X0 = 182;
export const OUTLET_X1 = 252;
export const OUTLET_GROUND_H = 4.45;
export const OUTLET_TERRACE_H = 9.4;
export const OUTLET_TOWER_H = 27;  // estimated; the tower height is not sourced
export const OUTLET_PATH = [[175, 574], [182, 585], [255, 585]];

export const OUTLET_PORTAL = {
  x: 217.5,
  opening: 5.4,                    // scaled from the 2019 entrance photograph
  height: 3.6,
  sign: 'LONDON DESIGNER OUTLET'
};

export const OUTLET_UNITS = [
  {
    id: 'outlet-wagamama', brand: 'Wagamama', sign: 'wagamama', unit: '104', kind: 'dining',
    x0: 182, x1: 197.5, doorX: 189.8, doorWidth: 2.4,
    fascia: 0x1d211f, signBg: '#181b19', signFg: '#f6fff2', accent: 0x4d8f3d,
    interior: { width: 12.6, depth: 9.6, height: 3.4, floor: 'wood-floor', floorTint: 0xcbb590, wall: 0xf2efe6, lit: 15 },
    note: 'Est. 12.6 × 9.6 m · inferred'
  },
  {
    id: 'outlet-prezzo', brand: 'Prezzo', sign: 'PREZZO', unit: '66', kind: 'dining',
    x0: 197.5, x1: 212, doorX: 204.5, doorWidth: 2.0,
    fascia: 0x23272f, signBg: '#1b1f26', signFg: '#ffffff', accent: 0x8c3a3a,
    interior: { width: 11.8, depth: 9.0, height: 3.4, floor: 'wood-floor', floorTint: 0xc7a67c, wall: 0xf1e8d9, lit: 15 },
    note: 'Est. 11.8 × 9.0 m · inferred'
  },
  {
    id: 'outlet-gap', brand: 'GAP Outlet', sign: 'GAP OUTLET', unit: '80', kind: 'shop',
    x0: 223, x1: 238, doorX: 229.8, doorWidth: 3.0,
    fascia: 0x14294d, signBg: '#0f2244', signFg: '#ffffff', accent: 0x152b52,
    interior: { width: 12.4, depth: 10.6, height: 4.0, floor: 'stone', floorTint: 0xcfd0cb, wall: 0xf1f0ec, lit: 17 },
    note: 'Est. 12.4 × 10.6 m · inferred'
  },
  {
    id: 'outlet-treatz', brand: 'Treatz', sign: 'treatz', unit: '5a', kind: 'cafe',
    x0: 238, x1: 252, doorX: 245.2, doorWidth: 2.0,
    fascia: 0xa81b6c, signBg: '#8f1460', signFg: '#ffffff', accent: 0xb21d70,
    interior: { width: 9.8, depth: 7.6, height: 3.2, floor: 'stone', floorTint: 0xd9c7cd, wall: 0xf7eff2, lit: 15 },
    note: 'Est. 9.8 × 7.6 m · inferred'
  }
];

/// The upper terrace lettering visible over the entrance in June 2019. It is
/// exterior signage only: the first floor is not part of the walkable row.
export const OUTLET_TERRACE_SIGN = { text: ['CABANA', 'RIO STREET FOOD'], x: 216.5, y: 6.45, width: 9.6, height: 0.9 };
