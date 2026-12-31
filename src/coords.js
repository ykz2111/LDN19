import { riverside, floor as riverFloor } from './thamesPlan.js';
import { atWharf } from './wharfPlan.js';
import { parkAt, parkFloor } from './regentsPlan.js';
import { RETAIL_ZONE } from './retailParkPlan.js';
import { m35Floor } from './bakerPlan.js';
import { WEALDSTONE_BROOK, WEMBLEY_HILLS, brookCrossingAt, distanceToPolyline } from './brookPlan.js';

// Authoritative WGS84-to-local projection and surveyed terrain elevations for
// Wembley Park (contemporary real-world baseline).
//
// Coordinate convention:
//   Origin (x = 0, s = 0) = top landing / Bridge Road threshold of the
//   Wembley Park station stairs (51.56287 deg N, -0.27962 deg W).
//   +x = metres west, +s = metres south (Three.js world z = -s), +y = up.
//
// Scale factors at 51.56287 deg N (WGS84 ellipsoid):
//   1 deg latitude  = 111,258 m
//   1 deg longitude = 69,202 m

export const LAT0 = 51.56287;
export const LON0 = -0.27962;
export const M_PER_DEG_LAT = 111258;
export const M_PER_DEG_LON = 69202;

// Levelled platform of the Stadium Retail Park (Wembley Park Drive, HA9 8TS):
// the sheds, customer car park and drive-thru stand on one flat deck between
// Olympic Way and the Wembley Park Drive frontage. See STADIUM_RETAIL_PARK.md.
export const RETAIL_PARK_Y = -0.6;

export function toLocal(lat, lon) {
  return {
    x: (LON0 - lon) * M_PER_DEG_LON,
    s: (LAT0 - lat) * M_PER_DEG_LAT
  };
}

// ------------------------------------------------------------ Station stairs
// Three shallow flights descending 5.0 m from the Bridge Road concourse (y = 5)
// down to Olympic Way (y = 0 at s = 18.56).
export const STATION_TREAD = 0.46;
export const STATION_RISE = 5 / 36;
export const STATION_FLIGHT_STEPS = 12;
export const STATION_FLIGHT_LENGTH = STATION_TREAD * STATION_FLIGHT_STEPS; // 5.52 m
export const STATION_LANDING = 1.0;
export const STATION_STEPS_END = STATION_FLIGHT_LENGTH * 3 + STATION_LANDING * 2; // 18.56 m

export function stationStairsY(s) {
  if (s <= 0) return 5.0;
  if (s >= STATION_STEPS_END) return 0.0;
  const stride = STATION_FLIGHT_LENGTH + STATION_LANDING;
  const flight = Math.min(2, Math.floor(s / stride));
  const local = s - flight * stride;
  if (local >= STATION_FLIGHT_LENGTH) {
    return 5.0 - (flight + 1) * STATION_FLIGHT_STEPS * STATION_RISE;
  }
  const step = Math.min(STATION_FLIGHT_STEPS - 1, Math.floor(local / STATION_TREAD));
  return 5.0 - (flight * STATION_FLIGHT_STEPS + step + 1) * STATION_RISE;
}

// -------------------------------------------------------- Real-world anchors
// Derived directly from verified WGS84 positions in Wembley Park:
export const SURVEY = {
  stationCenter: toLocal(51.56360, -0.27940),        // (-15.2, -81.2)
  novotel: toLocal(51.56128, -0.27920),              // (-29.1, 176.9)
  troubadour: toLocal(51.56085, -0.28179),           // (150.2, 224.7)
  boxpark: toLocal(51.56040, -0.28020),              // (40.1, 274.8)
  landsby: toLocal(51.55950, -0.28050),              // (60.9, 374.9)
  alto: toLocal(51.55942, -0.28284),                 // (222.8, 383.8)
  civicCentre: toLocal(51.55905, -0.28156),          // (134.3, 425.0)
  emeraldGardens: toLocal(51.55875, -0.28380),       // (289.3, 458.4)
  canadaGardens: toLocal(51.55850, -0.27640),        // (-222.8, 486.2)
  ovoArena: toLocal(51.55806, -0.28306),             // (238.1, 535.2)
  madison: toLocal(51.55780, -0.27830),              // (-91.3, 564.1)
  hilton: toLocal(51.55770, -0.28353),               // (270.6, 575.2)
  raffles: toLocal(51.55757, -0.28391),              // (296.9, 589.7)
  beton: toLocal(51.55732, -0.28187),                // (155.7, 617.5)
  bobbyMoore: toLocal(51.55722, -0.27972),           // (6.9, 628.6)
  ldo: toLocal(51.55660, -0.28514),                  // (382.0, 697.6)
  stadium: toLocal(51.55580, -0.27960),              // (-1.4, 786.6)
  whiteHorseBridge: toLocal(51.55480, -0.28560)      // (413.8, 897.9)
};

// -------------------------------------------------- Olympic Steps & Podium
// Real Olympic Steps: 48 granite steps, 40 m wide (x = -20..+20), 50 m horizontal
// run at ~12 deg incline climbing 10.4 m from Samovar Space (s = 574) to the
// Stadium Level 1 Olympic Landing concourse (s = 624, y = PODIUM_Y).
export const OLYMPIC_STEPS = {
  sStart: 574,
  sEnd: 624,
  run: 50,
  width: 40,
  halfW: 20,
  steps: 48,
  flights: 4,
  stepsPerFlight: 12,
  landingDepth: 9.9467,
  riseTotal: 10.4
};
// Real 0.42 m stone treads across 4 flights of 12 steps plus 3 spacious landings
// spanning the full 50 m incline (~11.8 deg mean climb).
export const OLYMPIC_FLIGHT_TREAD = 0.42;
export const OLYMPIC_FLIGHT_STEPS = 12;
export const OLYMPIC_FLIGHT_LEN = OLYMPIC_FLIGHT_TREAD * OLYMPIC_FLIGHT_STEPS; // 5.04 m
export const OLYMPIC_LANDING_LEN = (OLYMPIC_STEPS.run - 4 * OLYMPIC_FLIGHT_LEN) / 3; // 9.9467 m
export const PODIUM_BASE_Y = 0.5;
export const PODIUM_TOP_Y = PODIUM_BASE_Y + OLYMPIC_STEPS.riseTotal; // 10.9 m

// Stadium footprint (center -1.4, 786.6; ~302 m E-W x 256 m N-S, ~1 km circ.)
export const STADIUM_CX = -1.4;
export const STADIUM_CS = 786.6;
export const STADIUM_RX = 151.0; // E-W semi-axis (302 m wide; arch spans 315 m)
export const STADIUM_RS = 128.0; // N-S semi-axis (north rim at s = 658.6 m)

// Spanish Steps: 58 granite steps descending WEST from the Olympic Landing /
// Stadium Podium West Apron toward Arena Square & Wembley Park Boulevard.
// Real tread ~0.38 m => 58 * 0.38 + 3 * 2.4 m landings = 29.24 m run (not 92.8 m!).
export const SPANISH_STEPS = {
  xTop: 48.0,
  sCenter: 604.0,
  halfWidth: 9.0, // 18 m wide monumental stair
  flights: 4,
  stepsPerFlight: [15, 15, 14, 14], // 58 total steps
  tread: 0.38,
  landing: 2.4,
  totalRise: 10.4
};
SPANISH_STEPS.run = 58 * SPANISH_STEPS.tread + 3 * SPANISH_STEPS.landing; // 29.24 m
SPANISH_STEPS.xBottom = SPANISH_STEPS.xTop + SPANISH_STEPS.run; // 77.24 m

function smoothstep(a, b, x) {
  const t = Math.max(0, Math.min(1, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
}

// --------------------------------------------------- Surveyed terrain height
// Captures real Wembley Park ground relief:
//  - Bridge Road elevated abutment (y = 5.0 m north of s = -2; railway cutting
//    dropping to y = -1.5 m west/east behind the station forecourt for s < -12)
//  - Subtle natural dip along Fulton Road (~ -1.15 m around s = 230, matching
//    BOXPARK's documented 11.4 m north / 10.0 m south height delta)
//  - Gradual rise across Samovar Space toward Olympic Steps foot (y = +0.5 m)
//  - Gentle surrounding hills (Chalkhill / Harrow-on-the-Hill ridgeline far NW)
export function terrainY(x, s) {
  let y = 0;

  const sq = (v) => v * v;
  // Fulton Road shallow valley (-1.15 m trough near s = 228)
  const fultonDip = -1.15 * Math.exp(-sq((s - 228) / 88));
  // Rise south of Engineers Way toward Stadium base (+0.5 m for s >= 574)
  const southRise = 0.5 * smoothstep(420, 574, s);
  y += fultonDip + southRise;

  // Subtle Brent valley cross-slope outside the central Olympic Way promenade
  const lateralSlope = -0.35 * smoothstep(24, 180, Math.abs(x)) * Math.exp(-sq((s - 340) / 220));
  y += lateralSlope;

  // Estimated North End Road / Felda approach relief, not surveyed spot levels.
  // Keep the underpass floor low; rise gently away from its south mouth,
  // then blend back into the Fulton valley. Roads and foundations use this
  // same surface, so the visual slope and the walker's floor stay aligned.
  const feldaRise = smoothstep(25, 85, -x) * (1 - smoothstep(185, 245, -x));
  const feldaRun = smoothstep(35, 75, s) * (1 - smoothstep(165, 215, s));
  y += 1.4 * feldaRise * feldaRun;

  // Bridge Road (A4089) elevated crossing (s in -27..0) & open-air railway cutting (s < -27)
  if (s < 19) {
    const bridgeRamp = s <= 0 ? 1.0 : Math.pow(Math.max(0, 1 - s / 16.5), 1.45);
    const cutS = smoothstep(-27, -43, s);
    // Track corridor angles slightly ENE-WSW behind the station (x ~ -15 at s = -81)
    const trackCenter = -0.19 * Math.max(0, -s);
    const cutX = 1 - smoothstep(26, 46, Math.abs(x - trackCenter));
    const bridgeCorridor = s <= 0 && s >= -27
      ? 1.0
      : Math.exp(-sq((s < -27 ? s + 27 : s) / 7));
    const bridgeLift = Math.max(bridgeRamp * (1 - smoothstep(28, 72, Math.abs(x))), bridgeCorridor);
    const embankmentY = 5.0 * bridgeLift;
    const cuttingY = -1.5;
    y = y * (1 - bridgeLift) + embankmentY;
    y = y * (1 - cutS * cutX) + cuttingY * (cutS * cutX);
    if (s > 0 && s < STATION_STEPS_END && Math.abs(x) < 11.2) {
      y = Math.min(y, stationStairsY(s) - 0.16);
    }
  }

  // Wembley Stadium bowl pit: scoop terrain down to -4.3 m inside the seating bowl
  // so it never clips through the sunken pitch (-4.0 m) or lower tier.
  const pitchR = Math.hypot((x - STADIUM_CX) / 108, (s - STADIUM_CS) / 88);
  if (pitchR < 1.12) {
    const pit = 1 - smoothstep(0.68, 1.08, pitchR);
    y = y * (1 - pit) + (-4.3) * pit;
  }

  // Far-field Brent / Harrow hills beyond the developed Wembley Park basin (> 560 m out)
  const radial = Math.hypot(x, s - 420);
  if (radial > 560) {
    const farBlend = smoothstep(560, 1400, radial);
    // Harrow-on-the-Hill rising to the WNW (+x, -s) and Barn Hill to the NE (-x, -s)
    const harrow = 54 * Math.exp(-sq((x - 1400) / 620) - sq((s + 520) / 560))
      + 18 * Math.exp(-sq((x - 1080) / 360) - sq((s + 260) / 290));
    const barnHill = 32 * Math.exp(-sq((x + 1100) / 520) - sq((s + 680) / 480))
      + 22 * Math.exp(-sq((x + 680) / 320) - sq((s + 1140) / 360));
    // Horsenden Hill / Perivale ridge to the WSW (+x, +s), kept north of s = 1480
    const horsenden = (s < 1480 ? 1 : 1 - smoothstep(1480, 1650, s))
      * 28 * Math.exp(-sq((x - 1540) / 420) - sq((s - 1060) / 360));
    // Geological ridged undulation & gentle sedimentary benching on far slopes only
    const outerBlend = smoothstep(780, 1460, radial) * (x > 640 && s > 420 && s < 780 ? 0.12 : 1.0);
    const warpX = x + 190 * Math.sin(s * 0.0019);
    const warpS = s + 190 * Math.cos(x * 0.0017);
    const gentleHills = 16 * Math.sin(warpX * 0.0021) * Math.cos(warpS * 0.0018)
      + 7 * (1 - Math.abs(Math.sin(warpX * 0.0034 + warpS * 0.0026))) + 10;
    const rawRelief = harrow + barnHill + horsenden + Math.max(0, gentleHills) * (0.4 + 0.28 * outerBlend);
    const terracedRelief = rawRelief + outerBlend * 1.45 * Math.sin(rawRelief * 0.42);
    y += farBlend * terracedRelief;
  }

  // Estimated northern skyline relief. Barn Hill's 86 m figure is official;
  // its local placement and rendered rise are deliberately not a survey.
  const barn = WEMBLEY_HILLS.barnHill;
  if (Math.abs(x - barn.x) < barn.radiusX * 3 && Math.abs(s - barn.s) < barn.radiusS * 3) {
    const core = Math.exp(-sq((x - barn.x) / barn.radiusX) - sq((s - barn.s) / barn.radiusS));
    const shoulder = Math.exp(-sq((x - (barn.x - 140)) / 240) - sq((s - (barn.s - 95)) / 180));
    const ledge = 0.04 * Math.sin(x * 0.018 + s * 0.013);
    y += barn.rise * (core + 0.34 * shoulder * (1 - 0.35 * smoothstep(-1340, -1210, s))) * (1 + ledge);
  }
  const ridge = WEMBLEY_HILLS.wembleyHillRoad;
  if (x > 500 && x < 1100 && s > -100 && s < 700) {
    const d = distanceToPolyline(x, s, ridge.points);
    y += ridge.rise * Math.exp(-sq(d / ridge.radius));
  }

  // Wealdstone Brook's narrow cut sits in the terrain outside the raised road
  // deck. The culvert span itself stays open beneath Bridge Road.
  if (x > 70 && x < 225 && s > -48 && s < 76) {
    if (!brookCrossingAt(x, s)) {
      const d = distanceToPolyline(x, s, WEALDSTONE_BROOK.points);
      if (d < WEALDSTONE_BROOK.bankWidth * 0.5) {
        const profile = smoothstep(WEALDSTONE_BROOK.waterWidth * 0.5, WEALDSTONE_BROOK.bankWidth * 0.5, d);
        const bedY = WEALDSTONE_BROOK.waterY - 0.24 + profile * 0.57;
        y = Math.min(y, bedY);
      }
    }
  }

  // Stadium Retail Park platform: the retail park, its car park and the
  // Wembley Park Drive frontage share one levelled deck. The blend sits
  // outside RETAIL_ZONE so every walkable metre of the park is dead level.
  const { x0, x1, s0, s1 } = RETAIL_ZONE;
  const rpX = smoothstep(x0 - 12.4, x0, x) * (1 - smoothstep(x1, x1 + 14, x));
  const rpS = smoothstep(s0 - 12, s0, s) * (1 - smoothstep(s1, s1 + 14, s));
  const rp = rpX * rpS;
  if (rp > 0) y = y * (1 - rp) + RETAIL_PARK_Y * rp;

  // The entire staged Zone 1 apron, including the park approach, is level.
  if (parkAt(x,s)) return 0;
  if (s > 2355 && s < 2815 && x > -225 && x < 295) {
    const bx = smoothstep(-225, -150, x) * (1 - smoothstep(150, 295, x));
    const bs = smoothstep(2355, 2370, s) * (1 - smoothstep(2740, 2815, s));
    y *= 1 - bx * bs;
  }
  return y;
}

// --------------------------------------------------- Olympic & Spanish steps
export function olympicStepsY(s) {
  const base = terrainY(0, OLYMPIC_STEPS.sStart);
  if (s <= OLYMPIC_STEPS.sStart) return base;
  if (s >= OLYMPIC_STEPS.sEnd) return base + OLYMPIC_STEPS.riseTotal;
  const rel = s - OLYMPIC_STEPS.sStart;
  const stride = OLYMPIC_FLIGHT_LEN + OLYMPIC_LANDING_LEN;
  const flight = Math.min(3, Math.floor(rel / stride));
  const local = rel - flight * stride;
  const stepRise = OLYMPIC_STEPS.riseTotal / OLYMPIC_STEPS.steps;
  if (local >= OLYMPIC_FLIGHT_LEN) {
    return base + (flight + 1) * OLYMPIC_FLIGHT_STEPS * stepRise;
  }
  const step = Math.min(OLYMPIC_FLIGHT_STEPS - 1, Math.floor(local / OLYMPIC_FLIGHT_TREAD));
  return base + (flight * OLYMPIC_FLIGHT_STEPS + step + 1) * stepRise;
}

export function spanishStepsY(x) {
  const topY = terrainY(0, OLYMPIC_STEPS.sStart) + OLYMPIC_STEPS.riseTotal;
  const bottomY = terrainY(SPANISH_STEPS.xBottom, SPANISH_STEPS.sCenter);
  if (x <= SPANISH_STEPS.xTop) return topY;
  if (x >= SPANISH_STEPS.xBottom) return bottomY;
  const rel = x - SPANISH_STEPS.xTop;
  const rise = (topY - bottomY) / 58;
  let cursor = 0, stepCount = 0;
  for (let f = 0; f < SPANISH_STEPS.flights; f++) {
    const n = SPANISH_STEPS.stepsPerFlight[f];
    const flen = n * SPANISH_STEPS.tread;
    if (rel < cursor + flen) {
      const k = Math.min(n - 1, Math.floor((rel - cursor) / SPANISH_STEPS.tread));
      return topY - (stepCount + k + 1) * rise;
    }
    cursor += flen;
    stepCount += n;
    if (f < SPANISH_STEPS.flights - 1) {
      if (rel < cursor + SPANISH_STEPS.landing) {
        return topY - stepCount * rise;
      }
      cursor += SPANISH_STEPS.landing;
    }
  }
  return bottomY;
}

export function inStadiumPodium(x, s) {
  // Olympic Landing + Level 1 concourse apron wrapping around the north/west/east of the bowl
  if (s >= OLYMPIC_STEPS.sEnd && s <= 665 && x >= -72 && x <= 72) return true;
  if (s >= 592 && s <= 630 && x >= 21.8 && x <= 48) return true;
  const norm = ((x - STADIUM_CX) / (STADIUM_RX + 24)) ** 2 + ((s - STADIUM_CS) / (STADIUM_RS + 24)) ** 2;
  return norm <= 1.0 && s >= 624;
}

export function onPitch(x,s) {
  return Math.abs(x-STADIUM_CX)<52.25 && Math.abs(s-STADIUM_CS)<36;
}

// Authoritative walkable floor elevation at any (x, s)
export function groundAt(x, s) {
  if (atWharf(s)) return 0;
  if (riverside(x,s)) return riverFloor(x,s) ?? 5;
  if (parkAt(x,s)) return parkFloor(x,s) ?? .055;
  if (onPitch(x,s)) return -3.98;
  // Station upper terrace & grand stairs + Bridge Road (A4089) overbridge deck
  if ((s >= -26.5 && s <= 0 && Math.abs(x) <= 178) ||
      (s > 0 && s <= 2.2 && Math.abs(x) >= 24.1 && Math.abs(x) <= 29.5)) {
    return 5.0;
  }
  if (s >= 0 && s <= STATION_STEPS_END && Math.abs(x) <= 11.2) {
    return stationStairsY(s);
  }
  // Olympic Steps (s = 574..624, |x| <= 20)
  if (s >= OLYMPIC_STEPS.sStart && s <= OLYMPIC_STEPS.sEnd && Math.abs(x) <= OLYMPIC_STEPS.halfW) {
    return olympicStepsY(s);
  }
  // Spanish Steps descending west from podium (x = 48..77.24, s = 595..613)
  if (x >= SPANISH_STEPS.xTop && x <= SPANISH_STEPS.xBottom &&
      Math.abs(s - SPANISH_STEPS.sCenter) <= SPANISH_STEPS.halfWidth) {
    return spanishStepsY(x);
  }
  // Elevated Stadium concourse & Olympic Landing
  if (inStadiumPodium(x, s)) {
    return terrainY(0, OLYMPIC_STEPS.sStart) + OLYMPIC_STEPS.riseTotal;
  }
  return m35Floor(x, s) ?? terrainY(x, s);
}

// Safe minimum foundation Y across a polygon footprint so no corner ever floats.
export function minFootprintY(ring, extraDepth = 0.65) {
  let min = Infinity;
  for (const [x, s] of ring) min = Math.min(min, terrainY(x, s));
  return (Number.isFinite(min) ? min : 0) - extraDepth;
}
