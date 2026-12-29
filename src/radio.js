// Chill FM is a live online stream rather than one of the decoded sounds in
// sounds.js. Keep it separate so the fixed SOUNDS catalogue remains unchanged.
// The stream stays connected after its first start and is muted outside music
// locations, avoiding a reconnect every time a visitor crosses a doorway.

export const CHILL_FM_STREAM = 'https://edge126.rcs-rds.ro/profm/chillfm.mp3';

const RADIO_VOLUME = 0.22;
const LOBBIES = new Set(['felda', 'scape', 'raffles', 'novotel']);
const COMMON_ROOMS = new Set(['felda-common', 'scape-common', 'raffles-block-a']);

/// Return the music context for the current place, or null when it should be
/// silent. Private suites and outdoor courtyards are intentionally excluded.
export function radioContext({ roomId = null, spec = null, inCourtyard = false,
  tubeMode = 'street', street = '' } = {}) {
  if (roomId) {
    if (spec?.amenity || COMMON_ROOMS.has(roomId)) return 'common';
    if (spec?.suite || inCourtyard) return null;
    if (LOBBIES.has(roomId)) return 'lobby';
    if (roomId === 'station') return 'station';
    if (roomId === 'boxpark') return 'boxpark';
    if (spec?.outlet) return 'mall';
    return null;
  }
  // Underground platforms and carriages use the local procedural busker &
  // commuter music channels in tubeAudio.js rather than an external stream.
  if (tubeMode && tubeMode !== 'street') return null;
  return street === 'London Designer Outlet' ? 'mall' : null;
}

let audio = null;
let requested = null;
let unlocked = false;
let starting = false;
let generation = 0;

function ensureAudio() {
  if (audio) return audio;
  if (typeof Audio === 'undefined') return null;
  audio = new Audio();
  audio.preload = 'none';
  audio.src = CHILL_FM_STREAM;
  audio.volume = requested ? RADIO_VOLUME : 0;
  return audio;
}

async function start() {
  if (starting || !unlocked || !requested) return;
  const element = ensureAudio();
  if (!element || (!element.paused && !element.ended)) return;
  const ticket = generation;
  starting = true;
  try {
    await element.play();
    if (ticket !== generation) {
      element.pause();
      return;
    }
    element.volume = requested ? RADIO_VOLUME : 0;
  } catch (error) {
    // Browsers can reject play() until a user gesture. The next interaction
    // calls radioUnlock() and retries without producing an unhandled rejection.
    if (ticket === generation && error?.name !== 'NotAllowedError' && error?.name !== 'AbortError') {
      console.warn('Chill FM radio could not start.', error);
    }
  } finally {
    if (ticket === generation) starting = false;
  }
}

/// Call from a keyboard or pointer interaction. Playback remains pending until
/// then when a visitor enters a music location before interacting with the page.
export function radioUnlock() {
  unlocked = true;
  if (requested) void start();
}

/// Select a music context. Non-null contexts share the same live stream; null
/// mutes it without interrupting the broadcast.
export function radioPlayback(location) {
  const next = location || null;
  if (next === requested) return;
  requested = next;
  if (audio) audio.volume = requested ? RADIO_VOLUME : 0;
  if (requested) void start();
}

/// Release the media element when the scene is torn down.
export function radioDispose() {
  generation++;
  requested = null;
  unlocked = false;
  starting = false;
  if (!audio) return;
  audio.pause();
  audio.removeAttribute('src');
  audio.load();
  audio = null;
}
