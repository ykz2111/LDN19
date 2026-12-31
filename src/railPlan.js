// Stable platform keys for saved poses and the legacy geometry. Numerical
// adjacency does not imply a physical connection, a service or a distance.
export const PLATFORM_NAMES = [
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
  'North Greenwich',
  // Expansion platform ids are a lookup table, not a timetable. See LINES.
  'Harrow-on-the-Hill',        // 20  Metropolitan all-stations
  'Northwick Park',            // 21
  'Preston Road',              // 22
  'Wembley Park',              // 23  Metropolitan all-stations platforms
  'Finchley Road',             // 24
  'Baker Street',              // 25
  'Great Portland Street',     // 26  Metropolitan City branch
  'Paddington',                // 27  Bakerloo
  'Edgware Road',              // 28
  'Marylebone',                // 29
  'Baker Street',              // 30  Bakerloo platforms
  "Regent's Park",             // 31
  'Oxford Circus',             // 32
  'Green Park',                // 33  Piccadilly
  'Hyde Park Corner',          // 34
  'Knightsbridge',             // 35
  'South Kensington',          // 36
  'Gloucester Road',           // 37
  "Earl's Court",              // 38
  'Barons Court',              // 39
  'Hammersmith',               // 40
  'Acton Town',                // 41
  'Hatton Cross',              // 42
  'Heathrow Terminals 2 & 3',  // 43
  'Heathrow Terminal 5',       // 44
  'Heathrow Terminal 4',       // 45
  'South Ealing',              // 46
  'Northfields',               // 47
  'Boston Manor',              // 48
  'Paddington',                // 49  TfL Rail
  'Acton Main Line',           // 50
  'Ealing Broadway',           // 51
  'West Ealing',               // 52
  'Hanwell',                   // 53
  'Southall',                  // 54
  'Hayes & Harlington',        // 55
  'Heathrow Terminals 2 & 3',  // 56
  'Heathrow Terminal 4',       // 57
  'Paddington',                // 58  Heathrow Express
  'Heathrow Terminals 2 & 3',  // 59
  'Heathrow Terminal 5',       // 60
  'Osterley', 'Hounslow East', 'Hounslow Central', 'Hounslow West'
];

// Never append a platform to the station hall's Jubilee timetable or the PA bank.
export const LEGACY_STOP_COUNT = 20;
export const JUB_STOPS = PLATFORM_NAMES.slice(0, LEGACY_STOP_COUNT);
export const stationName = index => PLATFORM_NAMES[index];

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

// Saved platform aliases. Distances are assigned below by corridor.
export const HARROW_INDEX = 20;
export const NORTHWICK_INDEX = 21;
export const PRESTON_INDEX = 22;
export const METALL_WEMBLEY_INDEX = 23;
export const METALL_FINCHLEY_INDEX = 24;
export const METALL_BAKER_INDEX = 25;
export const GREAT_PORTLAND_INDEX = 26;
export const PADDINGTON_BAKERLOO_INDEX = 27;
export const EDGWARE_ROAD_INDEX = 28;
export const MARYLEBONE_INDEX = 29;
export const BAKERLOO_BAKER_INDEX = 30;
export const REGENTS_PARK_INDEX = 31;
export const OXFORD_CIRCUS_INDEX = 32;
export const PICCADILLY_GREEN_PARK_INDEX = 33;
export const HYDE_PARK_INDEX = 34;
export const KNIGHTSBRIDGE_INDEX = 35;
export const SOUTH_KENSINGTON_INDEX = 36;
export const GLOUCESTER_ROAD_INDEX = 37;
export const EARLS_COURT_INDEX = 38;
export const BARONS_COURT_INDEX = 39;
export const HAMMERSMITH_INDEX = 40;
export const ACTON_TOWN_INDEX = 41;
export const HATTON_CROSS_INDEX = 42;
export const HEATHROW_T23_INDEX = 43;
export const HEATHROW_T5_INDEX = 44;
export const HEATHROW_T4_INDEX = 45;
export const SOUTH_EALING_INDEX = 46;
export const NORTHFIELDS_INDEX = 47;
export const BOSTON_MANOR_INDEX = 48;
export const TFL_PADDINGTON_INDEX = 49;
export const ACTON_MAIN_LINE_INDEX = 50;
export const EALING_BROADWAY_INDEX = 51;
export const WEST_EALING_INDEX = 52;
export const HANWELL_INDEX = 53;
export const SOUTHALL_INDEX = 54;
export const HAYES_INDEX = 55;
export const TFL_T23_INDEX = 56;
export const TFL_T4_INDEX = 57;
export const HEX_PADDINGTON_INDEX = 58;
export const HEX_T23_INDEX = 59;
export const HEX_T5_INDEX = 60;
export const OSTERLEY_INDEX = 61;
export const HOUNSLOW_EAST_INDEX = 62;
export const HOUNSLOW_CENTRAL_INDEX = 63;
export const HOUNSLOW_WEST_INDEX = 64;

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

// The 2019 daytime Heathrow branch, skipping the early/late Turnham Green call.
const piccadillyWest = [PICCADILLY_GREEN_PARK_INDEX, HYDE_PARK_INDEX, KNIGHTSBRIDGE_INDEX,
  SOUTH_KENSINGTON_INDEX, GLOUCESTER_ROAD_INDEX, EARLS_COURT_INDEX, BARONS_COURT_INDEX,
  HAMMERSMITH_INDEX, ACTON_TOWN_INDEX, SOUTH_EALING_INDEX, NORTHFIELDS_INDEX, BOSTON_MANOR_INDEX,
  OSTERLEY_INDEX, HOUNSLOW_EAST_INDEX, HOUNSLOW_CENTRAL_INDEX, HOUNSLOW_WEST_INDEX, HATTON_CROSS_INDEX];
const north = [HARROW_INDEX, NORTHWICK_INDEX, PRESTON_INDEX, METALL_WEMBLEY_INDEX, METALL_FINCHLEY_INDEX, METALL_BAKER_INDEX];
const directions = { fwd: 'Southbound', rev: 'Northbound' };
export const LINES = {
  jubilee: { ...SERVICES.jubilee, ...directions },
  met: { ...SERVICES.met, ...directions, service: 'Wembley Park – Baker Street' },
  metFast: {
    ...SERVICES.met, ...directions, id: 'metFast', service: 'Fast · non-stop Harrow – Wembley',
    indices: [HARROW_INDEX, METALL_WEMBLEY_INDEX, METALL_FINCHLEY_INDEX, METALL_BAKER_INDEX],
    northTerminus: HARROW_INDEX, southTerminus: METALL_BAKER_INDEX
  },
  metAll: {
    id: 'metAll', name: 'Metropolitan', service: 'all stations via Preston Road',
    stock: 'S8', colour: '#9b0058', barColour: '#742448',
    indices: north,
    northTerminus: HARROW_INDEX, southTerminus: METALL_BAKER_INDEX,
    fwd: 'Southbound', rev: 'Northbound'
  },
  metCity: {
    id: 'metCity', name: 'Metropolitan', service: 'City branch',
    stock: 'S8', colour: '#9b0058', barColour: '#742448',
    indices: [METALL_BAKER_INDEX, GREAT_PORTLAND_INDEX],
    northTerminus: METALL_BAKER_INDEX, southTerminus: GREAT_PORTLAND_INDEX,
    fwd: 'Eastbound', rev: 'Westbound'
  },
  bakerloo: {
    id: 'bakerloo', name: 'Bakerloo', stock: '1972 Stock', colour: '#b36305', barColour: '#8d4f06',
    indices: [PADDINGTON_BAKERLOO_INDEX, EDGWARE_ROAD_INDEX, MARYLEBONE_INDEX, BAKERLOO_BAKER_INDEX, REGENTS_PARK_INDEX, OXFORD_CIRCUS_INDEX],
    northTerminus: PADDINGTON_BAKERLOO_INDEX, southTerminus: OXFORD_CIRCUS_INDEX,
    fwd: 'Southbound', rev: 'Northbound'
  },
  piccadilly: {
    id: 'piccadilly', name: 'Piccadilly', stock: '1973 Stock', colour: '#003688', barColour: '#00295e',
    indices: [...piccadillyWest, HEATHROW_T23_INDEX, HEATHROW_T5_INDEX], service: 'Heathrow via Terminals 2 & 3',
    northTerminus: PICCADILLY_GREEN_PARK_INDEX, southTerminus: HEATHROW_T5_INDEX,
    fwd: 'Westbound', rev: 'Eastbound'
  },
  piccadillyT4: {
    id: 'piccadillyT4', name: 'Piccadilly', service: 'Heathrow Terminal 4 loop',
    stock: '1973 Stock', colour: '#003688', barColour: '#00295e',
    indices: [...piccadillyWest, HEATHROW_T4_INDEX, HEATHROW_T23_INDEX],
    northTerminus: PICCADILLY_GREEN_PARK_INDEX, southTerminus: HEATHROW_T23_INDEX,
    fwd: 'via Terminal 4', rev: '', oneWay: true, through: { lineId: 'piccadilly', back: true }
  },
  tflRail: {
    id: 'tflRail', name: 'TfL Rail', service: 'Terminal 4 · every 30 min', stock: 'Class 360/2', colour: '#6950a1', barColour: '#4a3678',
    indices: [
      TFL_PADDINGTON_INDEX, ACTON_MAIN_LINE_INDEX, EALING_BROADWAY_INDEX, WEST_EALING_INDEX,
      HANWELL_INDEX, SOUTHALL_INDEX, HAYES_INDEX, TFL_T23_INDEX, TFL_T4_INDEX
    ],
    northTerminus: TFL_PADDINGTON_INDEX, southTerminus: TFL_T4_INDEX,
    fwd: 'Heathrow Airport', rev: 'London Paddington'
  },
  heathrowExpress: {
    id: 'heathrowExpress', name: 'Heathrow Express', stock: 'Class 332', colour: '#6c1d45', barColour: '#45132c',
    indices: [HEX_PADDINGTON_INDEX, HEX_T23_INDEX, HEX_T5_INDEX],
    northTerminus: HEX_PADDINGTON_INDEX, southTerminus: HEX_T5_INDEX,
    fwd: 'Heathrow Terminal 5', rev: 'London Paddington'
  }
};

LINES.tflCentral = { ...LINES.tflRail, id: 'tflCentral', service: 'Terminals 2 & 3 · every 30 min',
  indices: LINES.tflRail.indices.slice(0,-1), southTerminus: TFL_T23_INDEX };
LINES.shuttle = { ...LINES.tflRail, id: 'shuttle', service: 'Free terminal shuttle',
  indices: [TFL_T23_INDEX, TFL_T4_INDEX], northTerminus: TFL_T23_INDEX, fwd: 'Terminal 4', rev: 'Terminals 2 & 3' };
export const EXTRA_LINE_IDS = Object.keys(LINES).filter(id => !(id in SERVICES));

// Central's eastbound train carries on without a forced alight, platform swap
// or a second call at T2 & 3. There is no westbound Central → T4 departure.
export function lineArrival(lineId, stop, back) {
  const line = LINES[lineId];
  if (line.through && stop === line.southTerminus) return { ...line.through, stop };
  return { lineId, stop, back };
}

export function railFare(lineId, from, to) {
  if (!['tflRail','tflCentral','shuttle','heathrowExpress'].includes(lineId)) return 'Tube fare';
  const airport = i => STATION_META[i]?.precinct?.startsWith('heathrow-');
  return airport(from) && airport(to) ? 'Free transfer' : 'Rail fare';
}

export function lineConfig(line) {
  return typeof line === 'string' ? (LINES[line] || LINES.jubilee) : (line ? LINES.met : LINES.jubilee);
}
export function isExtraLine(line) { return EXTRA_LINE_IDS.includes(line); }
export function lineIndices(line) { return lineConfig(line).indices; }
export function lineTerminus(line, back) {
  const cfg = lineConfig(line);
  if (cfg.oneWay) return cfg.southTerminus;
  return back ? cfg.northTerminus : cfg.southTerminus;
}
export function lineContains(line, index) { return lineConfig(line).indices.includes(index); }
export function lineNext(line, index, back) {
  const cfg = lineConfig(line), stops = cfg.indices;
  const pos = stops.indexOf(index);
  if (pos < 0) return index;
  if (cfg.oneWay) {
    const forward = stops[pos + 1];
    return forward !== undefined ? forward : stops[stops.length - 1];
  }
  const next = stops[pos + (back ? -1 : 1)];
  return next !== undefined ? next : index;
}
export function lineDirection(line, back, index) {
  if (line === 'jubilee') return directionLabel(index, false, back);
  const cfg = lineConfig(line);
  return back && !cfg.oneWay ? cfg.rev : cfg.fwd;
}
export function linePlatform(line, index, back) {
  const meta = STATION_META[index] || {};
  if (meta.platforms) return back ? meta.platforms[1] : meta.platforms[0];
  if (isExtraLine(line)) return back ? 2 : 1;
  return platform(index, line === 'met', back);
}
export function lineLegSeconds(line, index, next) {
  if (!isExtraLine(line)) return legSeconds(index, next, line === 'met');
  if (line === 'metAll' || line === 'metFast') {
    const elapsed = [0,5,11,17,35,45]; // Northwick → Baker Street: 40 compressed seconds
    return Math.abs(elapsed[north.indexOf(index)] - elapsed[north.indexOf(next)]);
  }
  if (line === 'heathrowExpress') return index === HEX_PADDINGTON_INDEX || next === HEX_PADDINGTON_INDEX ? 30 : 8;
  return line.startsWith('tfl') ? 6 : 4;
}
export function linesAtStation(index) {
  return Object.keys(LINES).filter(id => lineContains(id,index));
}
export function connectedStations(index) {
  return stationByPlatform[index]?.platforms.filter(other => other !== index) || [];
}
export function transferOptions(lineId, stop) {
  const out = [];
  for (const at of [stop, ...connectedStations(stop)]) for (const id of linesAtStation(at)) {
    if (LINES[id].oneWay && at === LINES[id].southTerminus) continue;
    const option = { lineId:id, stop:at };
    if (id === lineId && at === stop) out.unshift(option);
    else out.push(option);
  }
  return out;
}

// A platform choice includes direction. Never offer an arrivals-only train.
export function departuresAt(lineId, stop) {
  const rows = [];
  for (const option of transferOptions(lineId,stop)) {
    const line = LINES[option.lineId];
    for (const back of line.oneWay ? [false] : [false,true]) {
      const next = lineNext(line.id,option.stop,back);
      if (next === option.stop) continue;
      const dest = lineTerminus(line.id,back);
      rows.push({ ...option, back, next, dest, line, fare:railFare(line.id, option.stop, next) });
    }
  }
  return rows;
}

export const STATION_SPACING = 220;
// Distances belong to corridors, not to numerical stop ids. Shared tracks have
// identical chainage, including the passed stations on a non-stopping Met.
const corridors = [
  [0, SERVICES.jubilee.indices], [5200, [...north,GREAT_PORTLAND_INDEX]],
  [7600, LINES.bakerloo.indices], [9800, [...piccadillyWest, HEATHROW_T4_INDEX, HEATHROW_T23_INDEX, HEATHROW_T5_INDEX]],
  [15100, LINES.tflRail.indices], [18100, LINES.heathrowExpress.indices]
];
const chainage = new Map();
for (const [origin,stops] of corridors) stops.forEach((stop,i)=>chainage.set(stop,origin + i*STATION_SPACING));
export function stationS(index, lineId) {
  return stationByPlatform[index]?.chainage[lineId] ?? chainage.get(index);
}
export function nearestStop(lineId, s) {
  const calls = LINES[lineId].indices;
  let nearest = calls[0];
  for (const i of calls) if (Math.abs(stationS(i,lineId)-s) < Math.abs(stationS(nearest,lineId)-s)) nearest=i;
  return nearest;
}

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
  return !met && index >= JLE_START && index <= NORTH_GREENWICH_INDEX;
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
    exitLabel: 'Marylebone Road  ·  University subway',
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
  },
  // ---------------- Expansion stations ----------------
  [HARROW_INDEX]: {
    sub: 'Metropolitan   ·   Zone 5   /   National Rail', accent: 0x9b0058, railStyle: 'surface',
    exitLabel: 'College Road  /  Harrow Bus Station  /  St Anns',
    exitAction: 'Exit to Harrow-on-the-Hill', precinct: 'harrow'
  },
  [NORTHWICK_INDEX]: {
    sub: 'Metropolitan   ·   Zone 4', accent: 0x9b0058, railStyle: 'surface',
    exitLabel: 'Northwick Avenue  /  Harrow Campus  /  Northwick Park',
    exitAction: 'Exit to Northwick Park', precinct: 'northwick'
  },
  [PRESTON_INDEX]: { sub: 'Metropolitan   ·   Zone 4', accent: 0x9b0058, railStyle: 'surface' },
  [METALL_WEMBLEY_INDEX]: { sub: 'Metropolitan   ·   all stations   ·   Zone 4', accent: 0x9b0058, railStyle: 'surface', links: [WEMBLEY_INDEX] },
  [METALL_FINCHLEY_INDEX]: { sub: 'Metropolitan   ·   all stations   ·   Zone 2', accent: 0x9b0058, railStyle: 'surface', links: [FINCHLEY] },
  [METALL_BAKER_INDEX]: { sub: 'Metropolitan   ·   all stations   ·   Zone 1', accent: 0x9b0058, railStyle: 'deep', links: [BAKER_INDEX] },
  [GREAT_PORTLAND_INDEX]: {
    sub: 'Metropolitan   ·   City branch   ·   Zone 1', accent: 0x9b0058, railStyle: 'deep',
    exitLabel: 'Great Portland Street  /  New Cavendish Street',
    exitAction: 'Exit to Cavendish', precinct: 'cavendish', links: []
  },
  [PADDINGTON_BAKERLOO_INDEX]: {
    sub: 'Bakerloo   ·   Zone 1   /   National Rail', accent: 0xb36305, railStyle: 'deep',
    exitLabel: 'Paddington  /  Praed Street', exitAction: 'Exit to Paddington', precinct: 'paddington',
    links: [TFL_PADDINGTON_INDEX, HEX_PADDINGTON_INDEX]
  },
  [EDGWARE_ROAD_INDEX]: { sub: 'Bakerloo   ·   Zone 1', accent: 0xb36305, railStyle: 'deep' },
  [MARYLEBONE_INDEX]: { sub: 'Bakerloo   ·   Zone 1   /   National Rail', accent: 0xb36305, railStyle: 'deep' },
  [BAKERLOO_BAKER_INDEX]: {
    sub: 'Bakerloo   ·   Zone 1', accent: 0xb36305, railStyle: 'deep',
    exitLabel: 'Marylebone Road  ·  University subway', exitAction: 'Exit to Baker Street'
  },
  [REGENTS_PARK_INDEX]: { sub: 'Bakerloo   ·   Zone 1', accent: 0xb36305, railStyle: 'deep' },
  [OXFORD_CIRCUS_INDEX]: {
    sub: 'Bakerloo   ·   Zone 1', accent: 0xb36305, railStyle: 'deep',
    exitLabel: 'Regent Street  /  Oxford Circus', exitAction: 'Exit to Regent Street', precinct: 'regent'
  },
  [PICCADILLY_GREEN_PARK_INDEX]: {
    sub: 'Piccadilly   ·   Zone 1', accent: 0x003688, railStyle: 'deep',
    platforms: [5, 6], links: [GREEN_PARK_INDEX]
  },
  [HYDE_PARK_INDEX]: { sub: 'Piccadilly   ·   Zone 1', accent: 0x003688, railStyle: 'deep' },
  [KNIGHTSBRIDGE_INDEX]: { sub: 'Piccadilly   ·   Zone 1', accent: 0x003688, railStyle: 'deep' },
  [SOUTH_KENSINGTON_INDEX]: { sub: 'Piccadilly   ·   Zone 1', accent: 0x003688, railStyle: 'deep' },
  [GLOUCESTER_ROAD_INDEX]: { sub: 'Piccadilly   ·   Zone 1', accent: 0x003688, railStyle: 'deep' },
  [EARLS_COURT_INDEX]: { sub: 'Piccadilly   ·   Zone 1 / 2', accent: 0x003688, railStyle: 'deep' },
  [BARONS_COURT_INDEX]: { sub: 'Piccadilly   ·   Zone 2', accent: 0x003688, railStyle: 'surface' },
  [HAMMERSMITH_INDEX]: { sub: 'Piccadilly   ·   Zone 2', accent: 0x003688, railStyle: 'surface' },
  [ACTON_TOWN_INDEX]: { sub: 'Piccadilly   ·   Zone 3', accent: 0x003688, railStyle: 'surface' },
  [HATTON_CROSS_INDEX]: { sub: 'Piccadilly   ·   Zone 5 / 6', accent: 0x003688, railStyle: 'deep' },
  [HEATHROW_T23_INDEX]: {
    sub: 'Piccadilly   ·   Terminals 2 & 3   ·   Zone 6', accent: 0x003688, railStyle: 'deep',
    exitLabel: 'Central Bus Station  /  Terminals 2 & 3', exitAction: 'Exit to Terminals 2 & 3',
    precinct: 'heathrow-central', platforms: [1, 2]
  },
  [HEATHROW_T5_INDEX]: {
    sub: 'Piccadilly   ·   Terminal 5   ·   Zone 6', accent: 0x003688, railStyle: 'deep',
    exitLabel: 'Terminal 5 departures  /  arrivals', exitAction: 'Exit to Terminal 5',
    precinct: 'heathrow-t5', platforms: [1, 2], links: [HEX_T5_INDEX]
  },
  [HEATHROW_T4_INDEX]: {
    sub: 'Piccadilly   ·   Terminal 4   ·   Zone 6', accent: 0x003688, railStyle: 'deep',
    exitLabel: 'Terminal 4 departures  /  arrivals', exitAction: 'Exit to Terminal 4',
    precinct: 'heathrow-t4'
  },
  [SOUTH_EALING_INDEX]: { sub:'Piccadilly   ·   Zone 3',railStyle:'surface',accent:0x003688 },
  [NORTHFIELDS_INDEX]: { sub:'Piccadilly   ·   Zone 3',railStyle:'surface',accent:0x003688 },
  [BOSTON_MANOR_INDEX]: { sub:'Piccadilly   ·   Zone 4',railStyle:'surface',accent:0x003688 },
  [TFL_PADDINGTON_INDEX]: {
    sub: 'TfL Rail   ·   Heathrow Airport   ·   Paddington', accent: 0x6950a1, railStyle: 'mainline',
    exitLabel: 'Paddington  /  Praed Street', exitAction: 'Exit to Paddington', precinct: 'paddington',
    links: [PADDINGTON_BAKERLOO_INDEX, HEX_PADDINGTON_INDEX]
  },
  [ACTON_MAIN_LINE_INDEX]: { sub: 'TfL Rail   ·   Zone 3', accent: 0x6950a1, railStyle: 'mainline' },
  [EALING_BROADWAY_INDEX]: { sub: 'TfL Rail   ·   Zone 3', accent: 0x6950a1, railStyle: 'mainline' },
  [WEST_EALING_INDEX]: { sub: 'TfL Rail   ·   Zone 3', accent: 0x6950a1, railStyle: 'mainline' },
  [HANWELL_INDEX]: { sub: 'TfL Rail   ·   Zone 4', accent: 0x6950a1, railStyle: 'mainline' },
  [SOUTHALL_INDEX]: {
    sub: 'TfL Rail   ·   Zone 4', accent: 0x6950a1, railStyle: 'mainline',
    exitLabel: 'South Road  /  The Green  /  Himalaya Palace',
    exitAction: 'Exit to Southall', precinct: 'southall'
  },
  [HAYES_INDEX]: { sub: 'TfL Rail   ·   Zone 5   /   Heathrow Airport', accent: 0x6950a1, railStyle: 'mainline' },
  [TFL_T23_INDEX]: {
    sub: 'TfL Rail   ·   Terminals 2 & 3   ·   Zone 6', accent: 0x6950a1, railStyle: 'mainline',
    exitLabel: 'Central Bus Station  /  Terminals 2 & 3', exitAction: 'Exit to Terminals 2 & 3',
    precinct: 'heathrow-central'
  },
  [TFL_T4_INDEX]: {
    sub: 'TfL Rail   ·   Terminal 4   ·   Zone 6', accent: 0x6950a1, railStyle: 'mainline',
    exitLabel: 'Terminal 4 departures  /  arrivals', exitAction: 'Exit to Terminal 4',
    precinct: 'heathrow-t4'
  },
  [HEX_PADDINGTON_INDEX]: {
    sub: 'Heathrow Express   ·   Paddington', accent: 0x6c1d45, railStyle: 'mainline',
    exitLabel: 'Paddington  /  Praed Street', exitAction: 'Exit to Paddington', precinct: 'paddington',
    links: [PADDINGTON_BAKERLOO_INDEX, TFL_PADDINGTON_INDEX]
  },
  [HEX_T23_INDEX]: {
    sub: 'Heathrow Express   ·   Terminals 2 & 3', accent: 0x6c1d45, railStyle: 'mainline',
    exitLabel: 'Central Bus Station  /  Terminals 2 & 3', exitAction: 'Exit to Terminals 2 & 3',
    precinct: 'heathrow-central'
  },
  [HEX_T5_INDEX]: {
    sub: 'Heathrow Express   ·   Terminal 5', accent: 0x6c1d45, railStyle: 'mainline',
    exitLabel: 'Terminal 5 departures  /  arrivals', exitAction: 'Exit to Terminal 5',
    precinct: 'heathrow-t5', links: [HEATHROW_T5_INDEX]
  }
};

for (const [stop,precinct,street] of [[SOUTH_KENSINGTON_INDEX,'south-kensington','Pelham Street'],[HAMMERSMITH_INDEX,'hammersmith','Hammersmith Broadway']]) {
  Object.assign(STATION_META[stop],{ precinct, exitLabel:street, exitAction:'Exit to '+street });
}
for (const i of [OSTERLEY_INDEX,HOUNSLOW_EAST_INDEX,HOUNSLOW_CENTRAL_INDEX,HOUNSLOW_WEST_INDEX]) STATION_META[i] = {
  sub:'Piccadilly   ·   Zone ' + (i===HOUNSLOW_WEST_INDEX?5:4), railStyle:i===HOUNSLOW_WEST_INDEX?'deep':'surface', accent:0x003688
};
// A single record owns every platform at the same stop. Build once from the
// platform catalogue so transfers are reciprocal, even at three-way junctions.
export const STATIONS = Object.create(null);
const stationByPlatform = [];
for (const [i,s] of chainage) {
  const name = stationName(i);
  const id = name.toLowerCase().replaceAll("'",'').replace(/[^a-z0-9]+/g,'-');
  const record = STATIONS[id] ??= {id,name,platforms:[],chainage:{},meta:{},exit:null};
  const meta = STATION_META[i] ?? {};
  record.meta[i] = meta;
  record.platforms.push(i);
  stationByPlatform[i] = record;
  for (const line of linesAtStation(i)) record.chainage[line] = s;
  if ((meta.district || meta.precinct) && record.exit == null) record.exit=i;
}
for(const station of Object.values(STATIONS)) for(const stop of station.platforms) {
  if(station.platforms.length>1)station.meta[stop].links=connectedStations(stop);
}
export const streetStop = index => stationByPlatform[index]?.exit ?? index;
export function stationExit(index) {
  const at = stationByPlatform[index]?.exit;
  return at == null ? null : STATION_META[at];
}
export const islandX = back => back ? -6 : 6;
export function trackX(line, back) {
  if (isExtraLine(line)) return back || line === 'piccadillyT4' ? -4 : 4;
  return (back ? -1 : 1) * (line === 'met' || line === true ? 10 : 2);
}

export const DOORS = [-7.5, -2.5, 2.5, 7.5];
export const DOOR_HALF = .72;
export const HALF_CAR = 9.7;
export const PITCH = 20;
export const PLATFORM_LENGTH = 170;
export const carOffset = (i, count) => (i - (count - 1) / 2) * PITCH;
export const WALLS = [-HALF_CAR, ...DOORS.map(z => z + DOOR_HALF)]
  .map((start, i) => [start, i === DOORS.length ? HALF_CAR : DOORS[i] - DOOR_HALF]);
