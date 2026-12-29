// Chill FM is a live online stream rather than one of the decoded sounds in
// sounds.js. Keep it separate so the fixed SOUNDS catalogue remains unchanged.
// The stream stays connected after its first start and is muted outside music
// locations, avoiding a reconnect every time a visitor crosses a doorway.
//
// In the world it is a small radio set playing in the room, not a soundtrack:
// it sits below the effects, fades the further the visitor stands from the set
// and swells or sinks gently as a doorway is crossed, so it belongs to the
// place it is heard in.

export const CHILL_FM_STREAM = 'https://edge126.rcs-rds.ro/profm/chillfm.mp3';

// Level at the set itself, before distance and doorway fade. Well below the
// footsteps, doors and room ambience the rest of the game plays.
const RADIO_VOLUME = 0.085;
// Distance in room metres at which the radio stops carrying at full strength,
// how quickly it falls away beyond that, and the quietest it gets at the far
// end of the same room.
const NEAR = 2.2;
const ROLLOFF = 0.35;
const FAR = 0.32;
// How fast the level travels when a doorway is crossed, per second.
const FADE_RATE = 1.6;

// Rooms where staff leave a radio on. Reception desks host it behind the
// counter; the busier halls keep it a little lower under their own noise.
const MUSIC_ROOMS = new Set(['felda', 'scape', 'raffles', 'novotel', 'boxpark', 'station']);
const ROOM_LEVEL = { boxpark: 0.9, station: 0.8, novotel: 0.9 };

/// The radio context for the current place, or null when it should be silent.
// Private suites and outdoor courtyards are intentionally excluded. The
// returned x and s are the set's position in the room's own local metres.
export function radioLocation({ roomId = null, spec = null, inCourtyard = false,
  tubeMode = 'street' } = {}) {
  if (roomId) {
    if (spec?.suite || inCourtyard) return null;
    let key, volume = RADIO_VOLUME;
    if (spec?.outlet) key = 'outlet';
    else if (MUSIC_ROOMS.has(roomId)) {
      key = roomId;
      volume *= ROOM_LEVEL[roomId] ?? 1;
    } else return null;
    const depth = Number.isFinite(spec?.depth) ? spec.depth : 8;
    const x = Number.isFinite(spec?.deskX) ? spec.deskX : 0;
    const s = Number.isFinite(spec?.deskS) ? spec.deskS : Math.max(2.6, depth * 0.78);
    return { key, volume, x, s };
  }
  // The platforms keep the station's own speaker at a fixed low level.
  if (tubeMode === 'platform') return { key: 'platform', volume: RADIO_VOLUME * 0.75, x: null, s: null };
  return null;
}

let audio = null;
let requested = null;
let unlocked = false;
let starting = false;
let generation = 0;
let level = 0;
let reach = 1;
let applied = -1;

function ensureAudio() {
  if (audio) return audio;
  if (typeof Audio === 'undefined') return null;
  audio = new Audio();
  audio.preload = 'none';
  audio.playsInline = true;
  audio.src = CHILL_FM_STREAM;
  audio.volume = 0;
  applied = 0;
  return audio;
}

function apply() {
  if (!audio) return;
  const volume = requested ? level * reach * (requested.volume ?? RADIO_VOLUME) : 0;
  const next = Math.max(0, Math.min(1, volume));
  if (Math.abs(next - applied) < 0.001) return;
  applied = next;
  audio.volume = next;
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
    apply();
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

/// Select a music location (as radioLocation returns) or null. Music locations
/// share the same live stream; null lets it fade to silence without
/// interrupting the broadcast.
export function radioPlayback(location) {
  const next = location || null;
  if (next?.key === requested?.key) {
    requested = next;
    return;
  }
  requested = next;
  if (requested) void start();
}

/// Follow the listener each frame so the music carries only as far as the room
/// around the set allows, and eases across doorways. x and s are the visitor's
/// position in the room's local metres.
export function radioTick(dt, x = 0, s = 0) {
  const step = Math.min(1, Math.max(0, dt) * FADE_RATE);
  level += ((requested ? 1 : 0) - level) * step;
  if (!requested && level < 0.002) level = 0;
  let target = 1;
  if (requested && Number.isFinite(requested.x) && Number.isFinite(requested.s)) {
    const distance = Math.hypot(x - requested.x, s - requested.s);
    target = distance <= NEAR ? 1 : Math.max(FAR, NEAR / (NEAR + (distance - NEAR) * ROLLOFF));
  }
  reach += (target - reach) * step;
  if (level > 0 || reach < 0.999) apply();
}

/// Release the media element when the scene is torn down.
export function radioDispose() {
  generation++;
  requested = null;
  unlocked = false;
  starting = false;
  level = 0;
  reach = 1;
  applied = -1;
  if (!audio) return;
  audio.pause();
  audio.removeAttribute('src');
  audio.load();
  audio = null;
}
