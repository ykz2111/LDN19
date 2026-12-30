// One corridor coordinate for map labels, service patterns, platforms and cars.
// Station identities and per-service endpoints are explicitly separated so
// Metropolitan (Wembley Park ↔ Baker Street) and Jubilee (Wembley Park ↔
// North Greenwich) share the corridor without coupling termini to array ends.

export const JUB_STOPS = [
  'Wembley Park',
  'Neasden',
  'Dollis Hill',
  'Willesden Green',
  'Kilburn',
  'West Hampstead',
  'Finchley Road',
  'Swiss Cottage',
  "St John's Wood",
  'Baker Street',
  'Bond Street',
  'Green Park',
  'Westminster',
  'Waterloo',
  'Southwark',
  'London Bridge',
  'Bermondsey',
  'Canada Water',
  'Canary Wharf',
  'North Greenwich'
];

export const WEMBLEY_INDEX = JUB_STOPS.indexOf('Wembley Park');
export const WEST_HAMPSTEAD_INDEX = JUB_STOPS.indexOf('West Hampstead');
export const FINCHLEY = JUB_STOPS.indexOf('Finchley Road');
export const BAKER_INDEX = JUB_STOPS.indexOf('Baker Street');
export const BOND_INDEX = JUB_STOPS.indexOf('Bond Street');
export const GREEN_PARK_INDEX = JUB_STOPS.indexOf('Green Park');
export const WESTMINSTER_INDEX = JUB_STOPS.indexOf('Westminster');
export const WATERLOO_INDEX = JUB_STOPS.indexOf('Waterloo');
export const SOUTHWARK_INDEX = JUB_STOPS.indexOf('Southwark');
export const LONDON_BRIDGE_INDEX = JUB_STOPS.indexOf('London Bridge');
export const BERMONDSEY_INDEX = JUB_STOPS.indexOf('Bermondsey');
export const CANADA_WATER_INDEX = JUB_STOPS.indexOf('Canada Water');
export const CANARY_WHARF_INDEX = JUB_STOPS.indexOf('Canary Wharf');
export const NORTH_GREENWICH_INDEX = JUB_STOPS.indexOf('North Greenwich');

// Stations from Westminster eastward belong to the 1999 Jubilee Line Extension
// (architectural caverns and full-height platform edge doors).
export const JLE_START = WESTMINSTER_INDEX;

export const SERVICES = {
  jubilee: {
    id: 'jubilee',
    name: 'Jubilee',
    stock: '1996 Stock',
    colour: '#7b858f',
    barColour: '#526272',
    indices: JUB_STOPS.map((_, i) => i),
    northTerminus: WEMBLEY_INDEX,
    southTerminus: NORTH_GREENWICH_INDEX
  },
  met: {
    id: 'met',
    name: 'Metropolitan',
    stock: 'S8',
    colour: '#9b0058',
    barColour: '#742448',
    indices: [WEMBLEY_INDEX, FINCHLEY, BAKER_INDEX],
    northTerminus: WEMBLEY_INDEX,
    southTerminus: BAKER_INDEX
  }
};

export const MET_STOPS = SERVICES.met.indices.map(i => JUB_STOPS[i]);

export const STATION_SPACING = 220;
export const stationS = index => index * STATION_SPACING;

export const serviceConfig = met => met ? SERVICES.met : SERVICES.jubilee;
export const serviceIndices = met => serviceConfig(met).indices;
export const service = met => met ? MET_STOPS : JUB_STOPS;

export function serviceTerminus(met, back) {
  const cfg = serviceConfig(met);
  return back ? cfg.northTerminus : cfg.southTerminus;
}

export function isServiceTerminus(index, met, back) {
  return index === serviceTerminus(met, back);
}

export function serviceContains(index, met) {
  return serviceIndices(met).includes(index);
}

export function isInterchange(index) {
  return serviceContains(index, false) && serviceContains(index, true);
}

export function isJleStation(index, met = false) {
  return !met && index >= JLE_START;
}

export function directionLabel(index, met, back) {
  if (!met && index >= WESTMINSTER_INDEX) return back ? 'Westbound' : 'Eastbound';
  return back ? 'Northbound' : 'Southbound';
}

export function nextStop(index, met, back) {
  const stops = serviceIndices(met);
  const position = stops.indexOf(index);
  if (position < 0) throw new RangeError('This service does not call here');
  const next = stops[position + (back ? -1 : 1)];
  return next !== undefined ? next : index;
}

// Compressed running times, excluding user-controlled dwells. 1 sec ≈ 30 sec.
// Wembley Park → Baker Street stays 18.5 min (37 s) on Jubilee and 14 min (28 s)
// on Metropolitan; Bond Street → North Greenwich extends the Jubilee to 38.5 min (77 s).
const jubileeMinutes = [
  0,    // 0  Wembley Park
  2,    // 1  Neasden
  4,    // 2  Dollis Hill
  6,    // 3  Willesden Green
  8,    // 4  Kilburn
  10,   // 5  West Hampstead
  12,   // 6  Finchley Road
  14,   // 7  Swiss Cottage
  16,   // 8  St John's Wood
  18.5, // 9  Baker Street
  20.5, // 10 Bond Street
  22.5, // 11 Green Park
  24.5, // 12 Westminster
  26.0, // 13 Waterloo
  27.5, // 14 Southwark
  29.5, // 15 London Bridge
  31.5, // 16 Bermondsey
  33.5, // 17 Canada Water
  36.0, // 18 Canary Wharf
  38.5  // 19 North Greenwich
];

export function legSeconds(index, next, met) {
  const elapsed = met
    ? i => (i === WEMBLEY_INDEX ? 0 : i === FINCHLEY ? 9 : 14)
    : i => jubileeMinutes[i];
  return 2 * Math.abs(elapsed(next) - elapsed(index));
}

// TfL platform numbering along both lines.
export function platform(index, met, back) {
  if (index === WEMBLEY_INDEX) return met ? (back ? 2 : 5) : (back ? 3 : 4);
  if (index === FINCHLEY) return met ? (back ? 1 : 4) : (back ? 2 : 3);
  if (index === BAKER_INDEX) return met ? (back ? 2 : 3) : (back ? 10 : 7);
  if (index === BOND_INDEX) return back ? 3 : 4;
  if (index === GREEN_PARK_INDEX) return back ? 5 : 6;
  if (index === WESTMINSTER_INDEX) return back ? 4 : 3;
  if (index === WATERLOO_INDEX) return back ? 5 : 6;
  if (index === LONDON_BRIDGE_INDEX) return back ? 3 : 4;
  if (index === NORTH_GREENWICH_INDEX) return back ? 1 : 3;
  return back ? 1 : 2;
}

// Station metadata: subtitle, interchange info, and playable district exit.
export const STATION_META = {
  [WEMBLEY_INDEX]: {
    sub: 'Jubilee   /   Metropolitan',
    exitLabel: 'Olympic Way  /  Stadium',
    exitAction: 'Exit to Wembley Park',
    district: 'wembley'
  },
  [WEST_HAMPSTEAD_INDEX]: {
    sub: 'Jubilee   ·   Overground   /   Thameslink'
  },
  [FINCHLEY]: {
    sub: 'Jubilee   /   Metropolitan'
  },
  [BAKER_INDEX]: {
    sub: 'Jubilee   /   Bakerloo   ·   7–10',
    exitLabel: 'Marylebone Road  ·  Baker Street',
    exitAction: 'Exit to Marylebone',
    district: 'baker',
    escalator: true
  },
  [BOND_INDEX]: {
    sub: 'Jubilee   ·   Central line',
    exitLabel: 'Oxford Street  /  New Bond Street',
    exitAction: 'Exit to Oxford Street',
    district: 'bond-street',
    escalator: true,
    accent: 0xc27b2b,
    interchangeLine: 'Central line'
  },
  [GREEN_PARK_INDEX]: {
    sub: 'Jubilee   ·   Piccadilly   /   Victoria',
    exitLabel: 'Piccadilly  /  Green Park',
    exitAction: 'Exit to Piccadilly',
    district: 'green-park',
    escalator: true,
    accent: 0x3b7a57,
    interchangeLine: 'Piccadilly / Victoria'
  },
  [WESTMINSTER_INDEX]: {
    sub: 'Jubilee   ·   Circle   /   District',
    exitLabel: 'Parliament Square  /  Big Ben',
    exitAction: 'Exit to Westminster',
    district: 'westminster',
    escalator: true,
    accent: 0x3c4b59,
    jleStyle: 'westminster',
    interchangeLine: 'Circle & District'
  },
  [WATERLOO_INDEX]: {
    sub: 'Jubilee   ·   Bakerloo / Northern / Waterloo & City / Rail',
    exitLabel: 'York Road  /  South Bank',
    exitAction: 'Exit to York Road',
    district: 'waterloo',
    escalator: true,
    accent: 0x5d7285,
    jleStyle: 'waterloo',
    interchangeLine: 'Bakerloo / Northern / Waterloo & City / Rail'
  },
  [SOUTHWARK_INDEX]: {
    sub: 'Jubilee   ·   Waterloo East / National Rail',
    exitLabel: 'Blackfriars Road  /  Bankside',
    exitAction: 'Exit to Blackfriars Road',
    district: 'southwark',
    escalator: true,
    accent: 0x1c5aa6,
    jleStyle: 'southwark',
    interchangeLine: 'Waterloo East · National Rail'
  },
  [LONDON_BRIDGE_INDEX]: {
    sub: 'Jubilee   ·   Northern   /   National Rail',
    exitLabel: 'The Shard  /  Borough Market',
    exitAction: 'Exit to London Bridge',
    district: 'london-bridge',
    escalator: true,
    accent: 0x56616c,
    jleStyle: 'london-bridge',
    interchangeLine: 'Northern & National Rail'
  },
  [BERMONDSEY_INDEX]: {
    sub: 'Jubilee   ·   Daylight concrete hall',
    exitLabel: 'Jamaica Road  /  Bermondsey',
    exitAction: 'Exit to Jamaica Road',
    district: 'bermondsey',
    escalator: true,
    accent: 0x6f7c82,
    jleStyle: 'bermondsey'
  },
  [CANADA_WATER_INDEX]: {
    sub: 'Jubilee   ·   London Overground',
    exitLabel: 'Surrey Quays Road  /  Canada Water',
    exitAction: 'Exit to Surrey Quays Road',
    district: 'canada-water',
    escalator: true,
    accent: 0xd96b27,
    jleStyle: 'canada-water',
    interchangeLine: 'London Overground'
  },
  [CANARY_WHARF_INDEX]: {
    sub: 'Jubilee   ·   DLR   ·   Canary Wharf',
    exitLabel: 'Canary Wharf  /  Reuters Plaza',
    exitAction: 'Exit to Canary Wharf',
    district: 'canary-wharf',
    escalator: true,
    accent: 0x00a4a7,
    jleStyle: 'canary-wharf',
    interchangeLine: 'DLR · Canary Wharf'
  },
  [NORTH_GREENWICH_INDEX]: {
    sub: 'Jubilee   ·   The O₂   /   Peninsula Square',
    exitLabel: 'The O₂  /  Peninsula Square',
    exitAction: 'Exit to The O₂',
    district: 'north-greenwich',
    escalator: true,
    accent: 0x1246a6,
    jleStyle: 'north-greenwich',
    interchangeLine: 'The O₂ Arena'
  }
};

export function stationExit(index) {
  return STATION_META[index]?.district ? STATION_META[index] : null;
}

export const islandX = back => back ? -6 : 6;
export const trackX = (met, back) => (back ? -1 : 1) * (met ? 10 : 2);

export const DOORS = [-7.5, -2.5, 2.5, 7.5];
export const DOOR_HALF = .72;
export const HALF_CAR = 9.7;
export const PITCH = 20;
export const PLATFORM_LENGTH = 170;
export const carOffset = (i, count) => (i - (count - 1) / 2) * PITCH;
export const WALLS = [-HALF_CAR, ...DOORS.map(z => z + DOOR_HALF)]
  .map((start, i) => [start, i === DOORS.length ? HALF_CAR : DOORS[i] - DOOR_HALF]);
