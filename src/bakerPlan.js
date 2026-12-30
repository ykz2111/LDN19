import { parkAt, paths, parkStops } from './regentsPlan.js';
import { MARYLEBONE_GRID } from './maryleboneGrid.js';
// Local metres. +x west, +s south, rendered z = -s.
export const BAKER = {
  x0: -148,
  x1: 140,
  s0: 2370,
  s1: 2690,
  // Marylebone Road (A501): 30 m dual carriageway between kerbs, running east-west.
  roadS: 2568,
  roadW: 30,
  // South pavement: University of Westminster Marylebone Campus frontage (35 Marylebone Rd).
  uniFront: 2596,
  uniX0: -76,
  uniX1: 28,
  uniDoorX: -24,
  // North pavement: Baker Street Underground station & Chiltern Court frontage (west to Allsop Pl).
  stationFront: 2540,
  stationDoorX: 18,
  // The former planetarium is the west wing, nearest the station.
  domeX: -23, waxX: -67, waxBlockX: -68,
  // Baker Street (A41): north-south carriageway west of Chiltern Court (+x is west).
  bakerX: 84,
  chilternStX: 36,
  allsopX: -1,
  luxboroughX: -82,
  nottinghamX: -114
};

export function bakerStreetAt(x, s) {
  const { x0, x1, s0, s1 } = BAKER;
  return parkAt(x,s) || x >= x0 + 1.2 && x <= x1 - 1.2 && s >= s0 + 1.2 && s <= s1 - 1.2;
}

export const BAKER_ENTRIES = [
  { id: 'baker-main', name: 'Baker Street station', x: BAKER.stationDoorX, s: BAKER.stationFront + 4, type: 'station' },
  { id: 'baker-west', name: 'Baker Street entrance', x: 74, s: 2536, type: 'station' },
  { id: 'chiltern-subway', name: 'Chiltern Street subway', x: 46, s: 2590, type: 'station' }
];

export function nearBakerEntry(x, s) {
  return BAKER_ENTRIES.some((entry, i) => i === 0
    ? Math.abs(x - entry.x) < 6.5 && Math.abs(s - BAKER.stationFront - 0.5) < 6.5
    : Math.hypot(x - entry.x, s - entry.s) < 3.2);
}

export const BAKER_STOPS = [
  BAKER_ENTRIES[0],
  { id: 'campus', name: 'University of Westminster', x: BAKER.uniDoorX, s: BAKER.uniFront - 4, type: 'podium' },
  { id: 'wax', name: 'Madame Tussauds', x: BAKER.waxX, s: 2546, type: 'theatre' },
  { id: 'dome', name: '4D cinema · Former London Planetarium', x: BAKER.domeX, s: 2546, type: 'theatre' },
  { id: 'holmes', name: 'Sherlock Holmes statue', x: 8, s: 2548, type: 'theatre' },
  { id: 'museum', name: '221B Baker Street', x: 94, s: 2393, type: 'theatre' },
  ...parkStops,
  ...BAKER_ENTRIES.slice(1)
];

// Pedestrian graph separate from the road markings drawn on the map.
export const BAKER_WALKS = [
  [[-136,2548],[131,2548]], [[-136,2588],[96,2588]],
  [[18,2544],[18,2588]], [[-24,2548],[-24,2592]],
  ...MARYLEBONE_GRID.paths, [[74,2370],[74,2588]], [[94,2380],[94,2588]], [[74,2380],[94,2380]], ...paths,
  [[74,2410],[94,2410]], [[74,2465],[94,2465]],
  [[-8,2548],[-8,2500]], [[29,2588],[29,2668]],
  [[-78,2588],[-78,2668]], [[-107,2588],[-107,2668]]
].map(points => ({ points, width: 0 }));

// Approximate street-to-foyer transition, shared by collision and rendering.
export const M35_RAMP = {
  x: BAKER.uniDoorX, halfWidth: 2.45, start: BAKER.uniFront - 7,
  landing: BAKER.uniFront - 1, end: BAKER.uniFront + 4.5,
  base: 0.055, rise: 0.36
};

export function m35Floor(x, s) {
  const r = M35_RAMP;
  if (s < r.start || s > r.end || Math.abs(x - r.x) > r.halfWidth) return null;
  return r.base + r.rise * Math.min(1, (s - r.start) / (r.landing - r.start));
}
