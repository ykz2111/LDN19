import { sound } from './sounds.js';

const CUES = {
  christmas: 'seasonal-christmas',
  autumn: 'seasonal-autumn',
  spring: 'seasonal-spring',
  summer: 'seasonal-summer'
};

function playCue(season) {
  sound(CUES[season] || CUES.autumn);
}

// Short recorded seasonal cues use the shared, user-unlocked audio mixer;
// Christmas adds an occasional quiet cue while the player is outdoors.
export function createSeasonalAudio(initialSeason = 'autumn') {
  let season = initialSeason;
  let elapsed = 0;
  return {
    select(next) {
      season = next;
      elapsed = 0;
      playCue(season);
    },
    update(dt, outdoors) {
      if (!outdoors || season !== 'christmas') {
        elapsed = 0;
        return;
      }
      elapsed += dt;
      if (elapsed >= 28) {
        elapsed = 0;
        playCue('christmas');
      }
    },
    dispose() {
      elapsed = 0;
    }
  };
}
