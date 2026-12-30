// Footstep pools and small playback variations. Every name here is an entry in
// SOUNDS (src/sounds.js); the pools are imported by the runtime dispatcher and
// audited by tools/audio_check.mjs.

export const FOOTSTEP_SETTINGS = {
  jitterDb: 1.5,
  jitterStereo: 0.3,
  jitterSemitones: 0.3,
  minRepeatGap: 0.08,
};

const takes = (surface, gait) => [1, 2, 3, 4, 5].map(n => `foot-${surface}-${gait}-${n}`);

export const FOOTSTEP_POOLS = {};
for (const surface of ['pavement', 'bridge', 'gravel', 'grass', 'station', 'train', 'tile', 'wood', 'carpet', 'mall']) {
  FOOTSTEP_POOLS[surface] = { walk: takes(surface, 'walk'), run: takes(surface, 'run') };
}

export const FOOTSTEP_SURFACE_ALIASES = {
  street: 'pavement',
  road: 'pavement',
  bridgeDeck: 'bridge',
  park: 'gravel',
  courtyard: 'grass',
  stationHall: 'station',
  platform: 'station',
  carriage: 'train',
  interior: 'tile',
  lobby: 'tile',
  hotel: 'carpet',
  suite: 'carpet',
  wood: 'wood',
  carpet: 'carpet',
  mall: 'mall',
  outlet: 'mall',
  retail: 'tile',
  boxpark: 'tile',
  market: 'tile',
};

const lastPick = new Map();

/// Pick a take from a pool, avoiding the immediately previous take for that
/// surface and gait. The caller applies the random jitter and volume.
export function pickFootstep(surface, running = false, random = Math.random) {
  const key = FOOTSTEP_POOLS[surface] ? surface : (FOOTSTEP_SURFACE_ALIASES[surface] || 'pavement');
  const pool = FOOTSTEP_POOLS[key]?.[running ? 'run' : 'walk'] || FOOTSTEP_POOLS.pavement.walk;
  let index = Math.floor(random() * pool.length) % pool.length;
  const memoryKey = `${key}:${running ? 'run' : 'walk'}`;
  if (pool.length > 1 && pool[index] === lastPick.get(memoryKey)) {
    index = (index + 1) % pool.length;
  }
  lastPick.set(memoryKey, pool[index]);
  return pool[index];
}

export function resetFootstepPools() {
  lastPick.clear();
}
