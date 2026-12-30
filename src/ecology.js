// Continuous multi-day seasonal phenology and wildlife activity state.
// Selecting a season sets the climatic target; biological channels evolve over
// in-game days so spring buds unfurl gradually and winter die-back browns and
// sheds foliage down to bare wood rather than popping instantaneously.
import { DEFAULT_SEASON, normalizeSeasonId } from './seasons.js';

// One in-game day equals 150 active game seconds (2.5 minutes of real-time
// exploration); each sleep cycle (day -> evening or evening -> morning)
// advances half an in-game day (75 game seconds).
export const DAY_SECONDS = 150;
export const SLEEP_HALF_DAY_SECONDS = DAY_SECONDS * 0.5;
// The sleep rest screen lasts SLEEP_REAL_SECONDS of real time, but a sleep
// cycle advances half an in-game day (SLEEP_HALF_DAY_SECONDS of game seconds).
export const SLEEP_REAL_SECONDS = 1.8;

const clamp01 = (v) => Math.max(0, Math.min(1, Number(v) || 0));
const smoothstep = (e0, e1, x) => {
  const t = clamp01((x - e0) / Math.max(1e-6, e1 - e0));
  return t * t * (3 - 2 * t);
};
const approach = (value, target, dtDays, tauDays) =>
  value + (target - value) * -Math.expm1(-dtDays / Math.max(1e-4, tauDays));

export const SEASON_TARGETS = Object.freeze({
  christmas: Object.freeze({
    sap: 0.0,
    canopy: 0.0,
    freshness: 0.0,
    senescence: 1.0,
    blossom: 0.0,
    summerBloom: 0.0,
    turf: 0.08,
    songbirds: 0.12,
    pigeons: 0.44,
    gulls: 0.72,
    squirrels: 0.08,
    swallows: 0.0,
    pollinators: 0.0,
    broods: 0.0,
    waterfowlVigour: 0.52
  }),
  spring: Object.freeze({
    sap: 1.0,
    canopy: 0.86,
    freshness: 1.0,
    senescence: 0.0,
    blossom: 1.0,
    summerBloom: 0.34,
    turf: 0.88,
    songbirds: 1.0,
    pigeons: 0.92,
    gulls: 0.62,
    squirrels: 0.82,
    swallows: 0.52,
    pollinators: 0.76,
    broods: 0.88,
    waterfowlVigour: 0.96
  }),
  summer: Object.freeze({
    sap: 1.0,
    canopy: 1.0,
    freshness: 0.16,
    senescence: 0.0,
    blossom: 0.0,
    summerBloom: 1.0,
    turf: 1.0,
    songbirds: 0.88,
    pigeons: 1.0,
    gulls: 0.55,
    squirrels: 0.90,
    swallows: 1.0,
    pollinators: 1.0,
    broods: 1.0,
    waterfowlVigour: 1.0
  }),
  autumn: Object.freeze({
    sap: 0.42,
    canopy: 0.68,
    freshness: 0.0,
    senescence: 0.88,
    blossom: 0.0,
    summerBloom: 0.22,
    turf: 0.48,
    songbirds: 0.46,
    pigeons: 0.84,
    gulls: 0.85,
    squirrels: 1.0,
    swallows: 0.0,
    pollinators: 0.06,
    broods: 0.0,
    waterfowlVigour: 0.84
  })
});

export function createEcology(initialSeason = DEFAULT_SEASON) {
  let targetSeason = normalizeSeasonId(initialSeason);
  let day = 1;

  const state = {
    sap: 0,
    canopy: 0,
    freshness: 0,
    senescence: 0,
    growing: 0,
    blossom: 0,
    summerBloom: 0,
    turf: 0,
    leafFall: 0,
    petalFall: 0,
    songbirds: 0,
    pigeons: 0,
    gulls: 0,
    squirrels: 0,
    swallows: 0,
    pollinators: 0,
    broods: 0,
    waterfowlVigour: 0.84
  };

  // Shared GPU uniform holders mutated in place so all foliage, shrub, flower
  // and turf shaders stay synchronized with zero per-frame allocations.
  const uniforms = {
    uCanopy: { value: 0 },
    uFreshness: { value: 0 },
    uSenescence: { value: 0 },
    uGrowing: { value: 0 },
    uBlossom: { value: 0 },
    uSummerBloom: { value: 0 },
    uTurf: { value: 0 }
  };

  const trackedMaterials = new Set();

  function registerFoliageMaterial(material, { kind = 'leaf', baseAlphaTest = 0.28 } = {}) {
    if (!material) return material;
    material.userData.seasonalKind = kind;
    material.userData.baseAlphaTest = baseAlphaTest;
    trackedMaterials.add(material);
    syncMaterial(material);
    return material;
  }

  function syncMaterial(material) {
    const kind = material.userData.seasonalKind || 'leaf';
    const baseAlpha = material.userData.baseAlphaTest ?? 0.28;
    if (kind === 'blossom') {
      const b = state.blossom;
      material.visible = b > 0.008;
      if (material.alphaTest > 0) {
        material.alphaTest = b > 0.008 ? baseAlpha + (1 - smoothstep(0.02, 0.75, b)) * 0.62 : 0.99;
      }
      return;
    }
    if (kind === 'summerBloom') {
      const b = state.summerBloom;
      material.visible = b > 0.008;
      if (material.alphaTest > 0) {
        material.alphaTest = b > 0.008 ? baseAlpha + (1 - smoothstep(0.02, 0.75, b)) * 0.62 : 0.99;
      }
      return;
    }
    const c = state.canopy;
    material.visible = c > 0.004;
    if (material.alphaTest > 0) {
      // Thin shadow-map and cutout coverage smoothly as leaves abscise or sprout.
      material.alphaTest = c > 0.004
        ? baseAlpha + (1 - smoothstep(0.02, 0.88, c)) * (0.92 - baseAlpha)
        : 0.99;
    }
  }

  function syncUniforms() {
    uniforms.uCanopy.value = state.canopy;
    uniforms.uFreshness.value = state.freshness;
    uniforms.uSenescence.value = state.senescence;
    uniforms.uGrowing.value = state.growing;
    uniforms.uBlossom.value = state.blossom;
    uniforms.uSummerBloom.value = state.summerBloom;
    uniforms.uTurf.value = state.turf;
    for (const mat of trackedMaterials) syncMaterial(mat);
  }

  function settle(season = targetSeason) {
    targetSeason = normalizeSeasonId(season);
    const t = SEASON_TARGETS[targetSeason];
    state.sap = t.sap;
    state.canopy = t.canopy;
    state.freshness = t.freshness;
    state.senescence = t.senescence;
    state.growing = targetSeason === 'spring' ? 0.35 : 0;
    state.blossom = t.blossom;
    state.summerBloom = t.summerBloom;
    state.turf = t.turf;
    state.leafFall = targetSeason === 'autumn' ? 0.58 : 0;
    state.petalFall = targetSeason === 'spring' ? 0.68 : 0;
    state.songbirds = t.songbirds;
    state.pigeons = t.pigeons;
    state.gulls = t.gulls;
    state.squirrels = t.squirrels;
    state.swallows = t.swallows;
    state.pollinators = t.pollinators;
    state.broods = t.broods;
    state.waterfowlVigour = t.waterfowlVigour;
    syncUniforms();
    return state;
  }

  function setTargetSeason(next) {
    targetSeason = normalizeSeasonId(next);
    return targetSeason;
  }

  function stepOne(dtSeconds, weather = {}) {
    const dtDays = dtSeconds / DAY_SECONDS;
    day += dtDays;
    const t = SEASON_TARGETS[targetSeason];
    const snowing = !!weather.snow || (weather.snowCover ?? 0) > 0.25;
    const raining = !!weather.wet;

    // 1. Cambial sap reservoir leads budbreak and frost dormancy.
    const sapColdDrag = targetSeason !== 'christmas' && snowing ? 1.32 : 1.0;
    const tauSap = t.sap > state.sap ? 0.82 * sapColdDrag : 0.62;
    state.sap = clamp01(approach(state.sap, t.sap, dtDays, tauSap));

    // 2. Canopy growth vs abscission die-back.
    const prevCanopy = state.canopy;
    const budGate = smoothstep(Math.min(0.20, t.sap * 0.25), Math.max(0.001, t.sap), state.sap);
    const effectiveCanopyTarget = t.canopy > state.canopy
      ? t.canopy * budGate
      : t.canopy * (targetSeason === 'christmas' ? smoothstep(0.04, 0.85, state.sap) : 1);

    if (effectiveCanopyTarget >= state.canopy) {
      // Budding & leaf expansion: ~2 in-game days from bare wood to visible spring greenery.
      const growingUp = t.canopy > state.canopy + 0.02;
      state.growing = clamp01(approach(state.growing, growingUp ? 1 : 0, dtDays, 0.35));
      // Clear old winter senescence on bare branches before fresh green buds open.
      if (state.canopy < 0.04 && t.senescence < 0.2) {
        state.senescence = clamp01(approach(state.senescence, 0, dtDays, 0.14));
      } else {
        state.senescence = clamp01(approach(state.senescence, t.senescence, dtDays, 1.1));
      }
      // Fresh lime-green chlorophyll peaks on young emerging shoots, then deepens in summer.
      const youngBoost = growingUp && state.canopy < 0.55 ? Math.max(t.freshness, 0.85) : t.freshness;
      state.freshness = clamp01(approach(state.freshness, youngBoost, dtDays, 0.42));
      state.canopy = clamp01(approach(state.canopy, effectiveCanopyTarget, dtDays, 1.02 * sapColdDrag));
    } else {
      // Autumn thinning or winter die-back: leaves bronze/wither first, then abscise over ~2.5-3.5 days.
      state.growing = clamp01(approach(state.growing, 0, dtDays, 0.28));
      const frostRate = targetSeason === 'christmas' ? (snowing ? 0.52 : 0.72) : 1.25;
      state.senescence = clamp01(approach(state.senescence, t.senescence, dtDays, frostRate));
      state.freshness = clamp01(approach(state.freshness, 0, dtDays, 0.48));
      const dieTau = targetSeason === 'christmas' ? (snowing ? 0.88 : 1.04) : 1.45;
      let nextCanopy = approach(state.canopy, effectiveCanopyTarget, dtDays, dieTau);
      if (targetSeason === 'christmas' && nextCanopy < 0.024 && state.sap < 0.14) nextCanopy = 0;
      state.canopy = clamp01(nextCanopy);
    }

    // 3. Spring tree/shrub blossoms (lead leaf canopy slightly; frost-sensitive).
    const blossomGate = smoothstep(0.15, 0.86, state.sap);
    const blossomTarget = t.blossom * blossomGate;
    const prevBlossom = state.blossom;
    state.blossom = clamp01(approach(
      state.blossom,
      blossomTarget,
      dtDays,
      blossomTarget > state.blossom ? 0.88 * sapColdDrag : (targetSeason === 'christmas' ? 0.48 : 0.85)
    ));
    if (t.blossom === 0 && state.blossom < 0.01) state.blossom = 0;

    // 4. Summer blooms (roses, courtyard perennials, wildflowers).
    const bloomGate = smoothstep(0.32, 0.95, state.sap);
    const bloomTarget = t.summerBloom * (t.summerBloom > state.summerBloom ? bloomGate : 1);
    state.summerBloom = clamp01(approach(
      state.summerBloom,
      bloomTarget,
      dtDays,
      bloomTarget > state.summerBloom ? 1.15 : (targetSeason === 'christmas' ? 0.58 : 1.05)
    ));
    if (t.summerBloom === 0 && state.summerBloom < 0.01) state.summerBloom = 0;

    // 5. Turf, grass tufts & lakeside reeds vitality.
    state.turf = clamp01(approach(state.turf, t.turf, dtDays, t.turf > state.turf ? 1.35 : 1.55));

    // 6. Airborne falling leaves & drifting blossom petals.
    // Leaves fall while trees still hold foliage and are actively shedding or in autumn;
    // once trees are bare dead wood in winter, airborne leaf fall stops completely.
    const canopyDropRate = Math.max(0, (prevCanopy - state.canopy) / Math.max(1e-5, dtDays));
    const hasLeavesToShed = smoothstep(0.03, 0.22, state.canopy);
    const rawLeafFall = hasLeavesToShed * Math.min(1,
      canopyDropRate * 1.65 + (targetSeason === 'autumn' ? 0.58 * state.senescence : 0)
    );
    state.leafFall = clamp01(approach(state.leafFall, rawLeafFall, dtDays, 0.12));
    if (state.canopy <= 0.005) state.leafFall = 0;

    const blossomDropRate = Math.max(0, (prevBlossom - state.blossom) / Math.max(1e-5, dtDays));
    const rawPetalFall = smoothstep(0.18, 0.55, state.blossom) * (targetSeason === 'spring' ? 0.72 : 0)
      + smoothstep(0.04, 0.25, state.blossom) * Math.min(0.9, blossomDropRate * 1.3);
    state.petalFall = clamp01(approach(state.petalFall, snowing ? 0 : rawPetalFall, dtDays, 0.10));
    if (state.blossom <= 0.01) state.petalFall = 0;

    // 7. Seasonal fauna guilds (slow multi-day migration, emergence, and shelter response).
    const weatherChill = snowing ? 0.35 : raining ? 0.65 : 1.0;
    // Songbirds follow canopy availability normally, but snowfall forces the
    // flightless (bare wood / dormant) gate so they shelter during snow.
    const birdGate = snowing
      ? smoothstep(0.45, 0.95, state.sap)
      : smoothstep(0.05, 0.65, state.canopy || (targetSeason === 'christmas' ? 0.12 : 0));
    state.songbirds = clamp01(approach(
      state.songbirds,
      t.songbirds * (0.35 + 0.65 * birdGate),
      dtDays,
      t.songbirds > state.songbirds ? 1.15 : 0.95
    ));
    state.pigeons = clamp01(approach(state.pigeons, t.pigeons * weatherChill, dtDays, 0.45));
    state.gulls = clamp01(approach(state.gulls, t.gulls, dtDays, 0.95));
    state.squirrels = clamp01(approach(
      state.squirrels,
      snowing && targetSeason === 'christmas' ? 0 : t.squirrels * (snowing ? 0.25 : 1),
      dtDays,
      t.squirrels > state.squirrels ? 1.10 : 0.85
    ));
    state.swallows = clamp01(approach(
      state.swallows,
      snowing ? 0 : t.swallows * smoothstep(0.35, 0.85, state.sap),
      dtDays,
      t.swallows > state.swallows ? 1.35 : 0.75
    ));
    const floralNectar = Math.max(state.blossom, state.summerBloom);
    const pollinatorTarget = (snowing || raining) ? 0 : t.pollinators * smoothstep(0.22, 0.68, floralNectar);
    state.pollinators = clamp01(approach(
      state.pollinators,
      pollinatorTarget,
      dtDays,
      pollinatorTarget > state.pollinators ? 0.95 : 0.48
    ));
    const broodTarget = t.broods * smoothstep(0.48, 0.92, state.sap);
    state.broods = clamp01(approach(
      state.broods,
      broodTarget,
      dtDays,
      broodTarget > state.broods ? 1.25 : 0.90
    ));
    state.waterfowlVigour = clamp01(approach(state.waterfowlVigour, t.waterfowlVigour, dtDays, 0.85));
  }

  function advance(dtSeconds, weather = {}) {
    if (!Number.isFinite(dtSeconds) || dtSeconds <= 0) return state;
    let remaining = dtSeconds;
    // Sub-step at <= 1 game second so real-time frames (20-144 Hz) and sleep
    // jumps produce identical biological trajectories.
    while (remaining > 1e-9) {
      const step = Math.min(remaining, 1.0);
      remaining -= step;
      stepOne(step, weather);
    }
    syncUniforms();
    return state;
  }

  function advanceDays(days, weather = {}) {
    if (!Number.isFinite(days) || days <= 0) return state;
    return advance(days * DAY_SECONDS, weather);
  }

  function snapshot() {
    return {
      targetSeason,
      day: +day.toFixed(4),
      sap: +state.sap.toFixed(4),
      canopy: +state.canopy.toFixed(4),
      freshness: +state.freshness.toFixed(4),
      senescence: +state.senescence.toFixed(4),
      growing: +state.growing.toFixed(4),
      blossom: +state.blossom.toFixed(4),
      summerBloom: +state.summerBloom.toFixed(4),
      turf: +state.turf.toFixed(4),
      leafFall: +state.leafFall.toFixed(4),
      petalFall: +state.petalFall.toFixed(4),
      songbirds: +state.songbirds.toFixed(4),
      pigeons: +state.pigeons.toFixed(4),
      gulls: +state.gulls.toFixed(4),
      squirrels: +state.squirrels.toFixed(4),
      swallows: +state.swallows.toFixed(4),
      pollinators: +state.pollinators.toFixed(4),
      broods: +state.broods.toFixed(4),
      waterfowlVigour: +state.waterfowlVigour.toFixed(4)
    };
  }

  function restore(saved, fallbackSeason = targetSeason) {
    if (!saved || typeof saved !== 'object' || !Number.isFinite(saved.canopy)) {
      day = 1;
      return settle(fallbackSeason);
    }
    targetSeason = normalizeSeasonId(saved.targetSeason ?? fallbackSeason);
    day = Number.isFinite(saved.day) && saved.day >= 1 ? saved.day : 1;
    for (const key of Object.keys(state)) {
      if (Number.isFinite(saved[key])) state[key] = clamp01(saved[key]);
    }
    syncUniforms();
    return state;
  }

  function describe() {
    const dayNumber = Math.max(1, Math.floor(day + 1e-6));
    let summary = 'Autumn canopy';
    if (targetSeason === 'christmas') {
      if (state.canopy <= 0.015) summary = 'Dormant bare wood';
      else if (state.canopy < 0.28) summary = 'Last dry leaves shedding';
      else if (state.senescence > 0.55) summary = 'Canopy withering in cold';
      else summary = 'Frost chilling foliage';
    } else if (targetSeason === 'spring') {
      if (state.canopy <= 0.02) summary = 'Sap rising in bare wood';
      else if (state.canopy < 0.22) summary = 'Early buds swelling';
      else if (state.canopy < 0.58) summary = 'Young shoots & blossom opening';
      else summary = 'Spring greenery & birdsong';
    } else if (targetSeason === 'summer') {
      if (state.canopy < 0.35) summary = 'New shoots leafing out';
      else if (state.canopy < 0.85 || state.summerBloom < 0.55) summary = 'Canopy thickening into summer';
      else summary = 'Full summer canopy & bloom';
    } else {
      if (state.canopy < 0.25) summary = 'Early shoots emerging';
      else if (state.senescence < 0.45) summary = 'Leaves turning autumn gold';
      else summary = 'Autumn gold & drifting leaves';
    }
    return { day: dayNumber, dayFloat: day, targetSeason, summary };
  }

  settle(targetSeason);

  return {
    state,
    uniforms,
    get day() { return day; },
    get targetSeason() { return targetSeason; },
    get birdActivity() {
      return clamp01(0.10 + 0.62 * state.songbirds + 0.28 * state.swallows);
    },
    setTargetSeason,
    settle,
    advance,
    advanceDays,
    registerFoliageMaterial,
    snapshot,
    restore,
    describe
  };
}

// Default singleton shared across district modules so materials created during
// static world construction automatically bind to the live scene ecology.
export const worldEcology = createEcology(DEFAULT_SEASON);
