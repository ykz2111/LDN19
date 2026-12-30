// Surveyed & OSM street centerlines for contemporary Wembley Park.
// Drives 3D terrain-draped surfaces, LocalMap routing, walking limits, and HUD labels.
import { OUTLET_PATH, OUTLET_FRONT, OUTLET_X0, OUTLET_X1 } from './outletPlan.js';
import { SURVEY, terrainY } from './coords.js';
import { groceryDoors } from './groceryPlan.js';
const arenaDoorX=SURVEY.ovoArena.x+3.6;
const quadrant=groceryDoors.find(door=>door.id==='quadrant');

const roads = [
  ['Bridge Road', 10, [[-180, -17.5], [-32, -17.5], [0, -17.5], [32, -17.5], [180, -17.5]], 9.0],
  // Bridge Road side pavements stop at the south end of the overbridge deck
  // (5.4 m wide at x = ±26.8 m, s = -12.6..2.2 m). The old diagonal tails ran
  // past the paving into unbounded terrain, so collision stopped a walker on
  // open-looking ground. Radius 2.7 m matches the kerb-to-rail pavement and
  // the endpoint sits one radius north of the visible end balustrade (s=2.2).
  ['Bridge Road', 0, [[-26.8, -12.4], [-26.8, -0.5]], 2.7],
  ['Bridge Road', 0, [[26.8, -12.4], [26.8, -0.5]], 2.7],
  // Wembley Park Drive (A4089) runs south-west past the Stadium Retail Park and
  // McDonald's; the surveyed polyline follows OSM ways 43307988 / 326748223-6.
  ['Wembley Park Drive', 10, [[49.5, 50.0], [78.2, 71.5], [94.6, 83.5], [106.6, 91.5], [151.7, 101.3], [293.7, 112.9], [390.0, 122.1]], 10.6],
  // Leave the south mouth of Bobby Moore Bridge before turning east toward
  // Felda. The former diagonal from (-7,21) crossed its mosaic abutment.
  ['North End Road', 7, [[-7, 44], [-24, 44], [-42, 45], [-92, 77], [-117, 109], [-137, 138], [-144, 149], [-149, 156], [-151, 171], [-174, 179]]],
  ['Albion Way', 6, [[-151, 171], [-149, 190], [-149, 234]]],
  ['Fulton Road', 8, [[-174, 236], [-149, 234], [-102, 230], [0, 230], [169, 229], [186, 226], [230, 202]]],
  ['Empire Way', 11, [[176, 155], [211, 194], [231, 217], [249, 240], [286, 293], [307, 328], [336, 372]]],
  ['Harbutt Road', 6, [[169, 229], [176, 253], [200, 290], [219, 317], [236, 348], [236, 366]]],
  ['Humphry Repton Lane', 0, [[16.5, 308], [68, 308], [148, 308]], 6.8],
  ['Engineers Way', 8, [[-125, 474], [0, 474], [73, 474], [148, 475], [202, 488]]],
  ['Exhibition Way', 0, [[73, 474], [74.7, 469], [74.7, 402.6], [74.5, 392.6]]],
  ['Wembley Park Blvd', 0, [[73, 474], [74, 514], [78, 560], [78, 604], [142.7, 576.3]], 14],
  ['Arena Square', 0, [[78, 604], [86, 574], [156, 572], [220, 566], [265, 575]], 24],
  ['Wembley Park Blvd', 0, [[142.7, 576.3], [179.8, 623.2]], 13.65],
  ['Lakeside Way', 0, [[142.7, 576.3], [174, 574]]],
  ['Lakeside Way', 7, [[174, 574], [259, 574], [345, 575]]],
  ['North End Road', 0, [[-145, 150], [-144, 162]]],
  ['Felda House', 0, [[-144, 155], [-139.7, 155]], 2.45],
  ['Scape Wembley', 0, [[-113.3, 227], [-113.3, 225]], 2.55],
  ['Lakeside Way', 0, [[263, 574], [263, 620]]],
  ['Lakeside Way', 0, [[329, 575], [329, 620]]],
  ['London Designer Outlet', 0, OUTLET_PATH, 10],
  ['Arena Square · Foyer',0,[[220,566],[arenaDoorX,566],[arenaDoorX,538]],4],
  ['Raffles House',0,[[293,574],[293,581.6]],2.1],
  ['Quadrant Court',0,[[336,638],[quadrant.x,638],[quadrant.x,quadrant.s]],4],
  ['Empire Way · Quadrant Court',0,[[345,575],[394,575],[394,637],[394,663]],4]
];

export const MAP_ROADS = roads;
const segments = [], facades = [];
function segment([x, s], [endX, endS]) {
  const dx = endX - x, ds = endS - s, len = Math.hypot(dx, ds);
  return { x, s, len, u: dx / len, v: ds / len };
}
for (const [name, width, points, radius] of roads) {
  for (let i = 1; i < points.length; i++) {
    segments.push({ ...segment(points[i - 1], points[i]), name, width, r: radius ?? (width ? width / 2 + 5.4 : 6.4) });
  }
}

export function dist2(e, x, s) {
  const dx = x - e.x, ds = s - e.s, t = Math.max(0, Math.min(e.len, dx * e.u + ds * e.v));
  return (dx - e.u * t) ** 2 + (ds - e.v * t) ** 2;
}

export function streetAt(x, s) {
  let best = Infinity, street = '';
  for (const e of segments) {
    const d = dist2(e, x, s);
    if (d <= e.r * e.r && d < best) { best = d; street = e.name; }
  }
  if (street) {
    for (const e of facades) {
      const dx = x - e.x, ds = s - e.s, t = dx * e.u + ds * e.v, z = dx * e.v - ds * e.u;
      if (t > -.32 && t < e.len + .32 && z > -12.32 && z < .64) return '';
    }
  }
  return street;
}

// Road segments drape across terrainY in <= 12 m chords so carriageways and
// granite plazas follow Bridge Rd, Fulton trough and Samovar rises seamlessly.
export function streets({ face, flush }) {
  for (const e of segments) {
    // The station builder already supplies the raised Bridge Road side slabs.
    if (e.name === 'Bridge Road' && !e.width) continue;
    const steps = Math.max(1, Math.ceil(e.len / 10));
    const stepLen = e.len / steps;
    const w = e.width;
    for (let k = 0; k < steps; k++) {
      const x0 = e.x + e.u * (k * stepLen);
      const s0 = e.s + e.v * (k * stepLen);
      const x1 = e.x + e.u * ((k + 1) * stepLen);
      const s1 = e.s + e.v * ((k + 1) * stepLen);
      const ym = (terrainY(x0, s0) + terrainY(x1, s1)) * 0.5;
      // Drape the whole section, including kerbs and paint, over both
      // gradients. Otherwise the uphill end disappears below the terrain.
      const grade = (terrainY(x1,s1)-terrainY(x0,s0))/stepLen;
      const x = (x0+x1)/2, s = (s0+s1)/2;
      const cross = (terrainY(x+e.v,s-e.u)-terrainY(x-e.v,s+e.u))/2;
      const f = face([x0, s0], [x1, s1], grade, cross);
      if (!w) {
        f.box(stepLen / 2, ym + .014, 0, stepLen + 1.2, .024, e.r * 2 - .8, 0xffffff, 'paving');
        continue;
      }
      f.box(stepLen / 2, ym + .022, 0, stepLen + 1.4, .036, w, 0x6b7075, 'asphalt');
      for (const side of [-1, 1]) {
        f.box(stepLen / 2, ym + .044, side * w / 2, stepLen + 0.2, .045, .24, 0xffffff, 'stone');
        for (const offset of [.32, .5]) {
          f.box(stepLen / 2, ym + .048, side * (w / 2 - offset), stepLen, .012, .085, 0xeac564, 'paint-matte');
        }
      }
      if (w > 6 && k % 2 === 0 && stepLen > 3.5) {
        f.box(stepLen * 0.5, ym + .05, 0, Math.min(2.2, stepLen * 0.4), .012, .12, 0xe1dfd7, 'paint-matte');
      }
    }
  }

  facades.length = 0;
  // Relocated LDO frontline marked solid for walkability boundary
  facades.push(segment([OUTLET_X0, OUTLET_FRONT], [OUTLET_X1, OUTLET_FRONT]));

  function frontage(a, b, h, tone) {
    facades.push(segment(a, b));
    const f = face(a, b), L = f.len;
    const base = Math.min(terrainY(a[0], a[1]), terrainY(b[0], b[1])) - 0.8;
    const refY = terrainY((a[0] + b[0]) * 0.5, (a[1] + b[1]) * 0.5);
    const bayCount = Math.max(2, Math.round(L / 3.4));
    const bayW = L / bayCount;
    // Recessed structural core & granite sub-plinth so window apertures sit inside real brick piers
    f.box(L / 2, (base + refY + 0.55) * 0.5, -6, L + 0.16, (refY + 0.55) - base, 12.16, 0x686c70, 'granite');
    f.box(L / 2, (refY + 0.55 + refY + h) * 0.5, -6.18, L - 0.24, h - 0.55, 11.72, tone, 'brick-buff');
    // Ground-floor shopfront glazing + stone entablature cornice
    f.box(L / 2, refY + 2.15, -0.14, L - 0.3, 3.2, 0.10, 0x243846, 'glass-dark');
    f.box(L / 2, refY + 4.02, 0.14, L + 0.24, 0.42, 0.58, 0xd8d2c6, 'stone');
    // Top stone cornice & parapet coping
    f.box(L / 2, refY + h - 0.24, 0.16, L + 0.3, 0.48, 0.64, 0xded8cc, 'stone');
    // Full-height projecting brick piers framing each bay + stone window sills & lintel hoods
    for (let k = 0; k <= bayCount; k++) {
      const px = Math.min(L - 0.24, Math.max(0.24, k * bayW));
      f.box(px, refY + 2.1, 0.08, 0.48, 3.6, 0.46, 0xd8d2c6, 'stone');
      f.box(px, refY + 4.2 + (h - 4.5) * 0.5, 0.04, 0.76, h - 4.5, 0.42, tone, 'brick-buff');
    }
    for (let k = 0; k < bayCount; k++) {
      const cx = (k + 0.5) * bayW;
      const winW = Math.max(1.2, bayW - 0.92);
      if (k % 2 === 0) f.box(cx, refY + 1.95, -0.11, winW - 0.2, 2.5, 0.03, 0xffffff, 'window-warm');
      for (let y = 5.85; y < h - 1.25; y += 3.15) {
        const seed = k * 19 + Math.round(y * 7);
        const shade = (seed % 3) ? 0x8296a2 : 0x9eb2bc;
        // Spandrel apron + stone drip sill + lintel + recessed sash frame & glass
        f.box(cx, refY + y - 1.38, -0.04, winW + 0.06, 0.78, 0.24, tone, 'brick-buff');
        f.box(cx, refY + y - 1.02, 0.11, winW + 0.18, 0.13, 0.34, 0xe2dcd0, 'stone');
        f.box(cx, refY + y + 1.06, 0.07, winW + 0.14, 0.22, 0.28, 0xdcd5c8, 'stone');
        f.box(cx, refY + y, -0.16, winW, 1.94, 0.08, shade, 'glass');
        f.box(cx, refY + y + 0.12, -0.12, winW, 0.055, 0.09, 0x262b30, 'metal-dark');
        f.box(cx, refY + y, -0.12, 0.055, 1.92, 0.09, 0x262b30, 'metal-dark');
        if ((seed % 5) < 3) {
          f.box(cx, refY + y, -0.14, winW - 0.14, 1.78, 0.02, 0xffffff, (seed % 4) ? 'window-warm' : 'window-cool');
        }
      }
    }
  }
  // North End Rd / Bridge Rd / Fulton outer context (leaving Olympic Way & Arena Square open to bespoke architecture)
  frontage([-20, 12], [-97, 64], 18, 0xb8977d);
  frontage([-100, 64], [-157, 144], 14, 0xa87360);
  frontage([-84, 89], [-48, 65], 22, 0xc6b69e);
  frontage([-111, 126], [-84, 89], 22, 0xb39986);
  frontage([-162, 189], [-160, 221], 28, 0xa05f50);
  frontage([-159, 246], [-53, 242], 21, 0xc88568);
  // Fulton Rd north frontage stops west of the Stadium Retail Park (x 27-113),
  // whose shed and service yard are built by src/retailPark.js.
  frontage([23.5, 217], [12, 218], 18, 0xa26b58);
  frontage([198, 313], [220, 351], 22, 0xd3c0ae);
  frontage([307, 300], [205, 164], 15, 0xc59e81);
  frontage([250, 328], [297, 297], 21, 0xb2a69e);
  flush();

  function blade(x, s, heading, line, reverse = false) {
    const d = reverse ? -1 : 1, f = face([x - d * 1.65, s], [x + d * 1.65, s]);
    const y0 = terrainY(x, s);
    f.box(1.65, y0 + 1.56, 0, .095, 3.12, .1, 0x273440, 'metal-dark');
    f.box(1.65, y0 + 2.65, 0, 3.26, .93, .12, 0x182e43);
    f.label(1.65, y0 + 2.85, .068, 3.22, .44, heading, '#163653', '#ffda7c');
    f.label(1.65, y0 + 2.41, .068, 3.22, .44, line, '#163653');
  }
  blade(-24.8, -12.0, 'BRIDGE ROAD · A4089', '‹  Buses  ·  Station  ›');
  blade(-17.8, 37, 'NORTH END ROAD', '‹   Felda House');
  blade(-17.8, 232, 'FULTON ROAD', '‹   Scape Wembley');
  blade(18.0, 482, 'ENGINEERS WAY', 'Civic Centre  ·  Arena  ›');
  blade(71, 463, 'EXHIBITION WAY', "Sainsbury’s Local", true);
  blade(160, 566, 'ARENA SQUARE', 'SSE Arena  ·  LDO  ›');
  blade(334,582,'LAKESIDE WAY','Quadrant Court  ·  Outlet  ›');
  blade(390,634,'QUADRANT COURT','Tesco Express  ›');
  for (const [x, s, text] of [[-156, 223, 'ALBION WAY'], [-158, 158, 'NORTH END ROAD'], [219, 219, 'EMPIRE WAY'], [179, 236, 'HARBUTT ROAD'], [205, 565, 'ARENA SQUARE']]) {
    const y0 = terrainY(x, s);
    const f = face([x, s + 1.4], [x, s - 1.4]);
    f.box(1.4, y0 + 1.3, 0, .1, 2.6, .12, 0x31425a, 'metal-dark');
    f.label(1.4, y0 + 2.55, .08, 2.8, .46, text, '#eeefea', '#1d2634');
    face([x, s - 1.4], [x, s + 1.4]).label(1.4, y0 + 2.55, .08, 2.8, .46, text, '#eeefea', '#1d2634');
  }
  flush();
}
