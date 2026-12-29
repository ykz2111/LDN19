// Chill FM is a live online stream rather than one of the decoded sounds in
// sounds.js. Keep it separate so the fixed SOUNDS catalogue remains unchanged.
// The stream stays connected after its first start and is muted outside music
// locations, avoiding a reconnect every time a visitor crosses a doorway.
// In a room it behaves like a radio set: its level falls with distance and eases
// across doorways instead of sounding like a full-volume soundtrack.

export const CHILL_FM_STREAM = 'https://edge126.rcs-rds.ro/profm/chillfm.mp3';

const RADIO_VOLUME = 0.085;
const NEAR = 2.2;
const ROLLOFF = 0.35;
const FAR = 0.32;
const FADE_RATE = 1.6;
const LOBBIES = new Set(['felda', 'scape', 'raffles', 'novotel']);
const COMMON_ROOMS = new Set(['felda-common', 'scape-common', 'raffles-block-a']);
const ROOM_LEVEL = { boxpark: 0.9, station: 0.8, novotel: 0.9 };

/// Return a music location for the current place, or null when it should be
/// silent. Private suites and outdoor courtyards are intentionally excluded.
export function radioLocation({ roomId = null, spec = null, inCourtyard = false,
  tubeMode = 'street', street = '' } = {}) {
  if (roomId) {
    if (spec?.suite || inCourtyard) return null;
    let key;
    if (spec?.amenity || COMMON_ROOMS.has(roomId)) key = 'common';
    else if (LOBBIES.has(roomId)) key = 'lobby';
    else if (roomId === 'station') key = 'station';
    else if (roomId === 'boxpark') key = 'boxpark';
    else if (spec?.outlet) key = 'mall';
    else return null;
    const depth = Number.isFinite(spec?.depth) ? spec.depth : 8;
    return {
      key,
      volume: RADIO_VOLUME * (ROOM_LEVEL[roomId] ?? 1),
      x: Number.isFinite(spec?.deskX) ? spec.deskX : 0,
      s: Number.isFinite(spec?.deskS) ? spec.deskS : Math.max(2.6, depth * 0.78)
    };
  }
  // Underground platforms and carriages use the local procedural busker &
  // commuter music channels in tubeAudio.js rather than an external stream.
  if (tubeMode && tubeMode !== 'street') return null;
  return street === 'London Designer Outlet'
    ? { key: 'mall', volume: RADIO_VOLUME, x: null, s: null }
    : null;
}

/// Preserve the earlier context-only API for callers that do not need distance.
export function radioContext(options) {
  return radioLocation(options)?.key ?? null;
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

/// Select a music location or context. Non-null locations share one live stream.
export function radioPlayback(location) {
  const next = typeof location === 'string'
    ? { key: location, volume: RADIO_VOLUME, x: null, s: null }
    : location || null;
  if (next?.key === requested?.key) {
    requested = next;
    return;
  }
  requested = next;
  if (requested) void start();
}

/// Follow the listener and ease the stream in or out as rooms and doors change.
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
