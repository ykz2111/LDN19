import { soundPhrase } from './sounds.js';

const PHRASES = {
  christmas: [784, 988, 1175, 1568, 1175],
  autumn: [523, 440, 392],
  spring: [659, 784, 988],
  summer: [523, 659, 784]
};

function playPhrase(season) {
  const notes = PHRASES[season] || PHRASES.autumn;
  const christmas = season === 'christmas';
  soundPhrase(notes, { spacing: christmas ? .19 : .22, volume: christmas ? .045 : .026, bell: christmas });
}

// Short synthesized seasonal motifs use the shared, user-unlocked audio mixer;
// Christmas adds an occasional quiet bell phrase while the player is outdoors.
export function createSeasonalAudio(initialSeason = 'autumn') {
  let season = initialSeason;
  let elapsed = 0;
  return {
    select(next) {
      season = next;
      elapsed = 0;
      playPhrase(season);
    },
    update(dt, outdoors) {
      if (!outdoors || season !== 'christmas') {
        elapsed = 0;
        return;
      }
      elapsed += dt;
      if (elapsed >= 28) {
        elapsed = 0;
        playPhrase('christmas');
      }
    },
    dispose() {
      elapsed = 0;
    }
  };
}
