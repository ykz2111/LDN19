// Every sound the game plays, by name.
//
// THIS FILE IS A FIXED CONTRACT, like src/haptics.js. FreeMilk reads it to list
// the game's sounds, and it is written by the set_sound and remove_sound tools —
// not by hand. Three things must stay true:
//
//   1. the file stays at src/sounds.js
//   2. the export stays named SOUNDS
//   3. every value is a plain object literal (no function calls, no variables)
//
// A sound is a decoded audio file (kind: 'buffer') with a synthesized voice
// (tone) as fallback if the file cannot load. All playback runs through a single
// master gain so the game can duck music under effects or mute everything at
// once. There is no web audio until the user has tapped or pressed a key — the
// context starts suspended and soundUnlock() resumes it on the first interaction.
//
//   kind        'buffer' (real audio file)
//   volume      0-1 gain layered on top of the master gain
//   src         project-relative path to an audio file
//   loop        whether it loops (ambient beds only)
//   tone        synthesized fallback {oscillator, envelope}
//
// One-shots play without an id. Pass an id to update or stop a sound while it
// runs — looping / sustained beds only. Unknown names are ignored rather than
// throwing, so a renamed effect never crashes a scene mid-frame.

import * as THREE from 'three';

export const SOUNDS = {
  // A short, crisp UI click — the smallest thing worth hearing.
  click: {
    kind: 'buffer',
    src: 'assets/audio/click.wav',
    volume: 0.3,
    tone: {
      oscillator: { type: 'sine', frequency: 900, detune: 0 },
      envelope: { attack: 0.004, decay: 0.06, sustain: 0, release: 0.04 }
    }
  },

  // A denied action — a low, brief buzz that reads as "no".
  deny: {
    kind: 'buffer',
    src: 'assets/audio/deny.wav',
    volume: 0.35,
    tone: {
      oscillator: { type: 'sawtooth', frequency: 140, detune: 0 },
      envelope: { attack: 0.01, decay: 0.12, sustain: 0, release: 0.08 }
    }
  },

  // A door latch click followed by a soft thud as the door settles.
  doorOpen: {
    kind: 'buffer',
    src: 'assets/audio/doorOpen.wav',
    volume: 0.45,
    tone: {
      oscillator: { type: 'sine', frequency: 420, detune: 0 },
      envelope: { attack: 0.005, decay: 0.18, sustain: 0, release: 0.12 }
    }
  },
  doorClose: {
    kind: 'buffer',
    src: 'assets/audio/doorClose.wav',
    volume: 0.5,
    tone: {
      oscillator: { type: 'sine', frequency: 300, detune: 0 },
      envelope: { attack: 0.01, decay: 0.22, sustain: 0, release: 0.15 }
    }
  },

  // Footsteps: a soft thud on pavement, lighter when walking, sharper running.
  footstepWalk: {
    kind: 'buffer',
    src: 'assets/audio/footstepWalk.wav',
    volume: 0.14,
    tone: {
      oscillator: { type: 'sine', frequency: 90, detune: 0 },
      envelope: { attack: 0.008, decay: 0.09, sustain: 0, release: 0.05 }
    }
  },
  footstepRun: {
    kind: 'buffer',
    src: 'assets/audio/footstepRun.wav',
    volume: 0.22,
    tone: {
      oscillator: { type: 'sine', frequency: 110, detune: 0 },
      envelope: { attack: 0.006, decay: 0.07, sustain: 0, release: 0.04 }
    }
  },

  // Mounting and dismounting a bicycle or e-scooter: a mechanical clunk.
  mount: {
    kind: 'buffer',
    src: 'assets/audio/mount.wav',
    volume: 0.35,
    tone: {
      oscillator: { type: 'square', frequency: 220, detune: 0 },
      envelope: { attack: 0.01, decay: 0.2, sustain: 0, release: 0.12 }
    }
  },
  dismount: {
    kind: 'buffer',
    src: 'assets/audio/dismount.wav',
    volume: 0.3,
    tone: {
      oscillator: { type: 'square', frequency: 160, detune: 0 },
      envelope: { attack: 0.01, decay: 0.18, sustain: 0, release: 0.14 }
    }
  },

  // Teleporting between places: a rising swell that settles.
  teleport: {
    kind: 'buffer',
    src: 'assets/audio/teleport.wav',
    volume: 0.4,
    tone: {
      oscillator: { type: 'sine', frequency: 320, detune: 0 },
      envelope: { attack: 0.12, decay: 0.4, sustain: 0.35, release: 0.5 }
    }
  },

  // Falling asleep and waking up: a soft, drifting tone.
  sleep: {
    kind: 'buffer',
    src: 'assets/audio/sleep.wav',
    volume: 0.25,
    tone: {
      oscillator: { type: 'triangle', frequency: 180, detune: 0 },
      envelope: { attack: 0.4, decay: 0.6, sustain: 0.4, release: 0.8 }
    }
  },
  wake: {
    kind: 'buffer',
    src: 'assets/audio/wake.wav',
    volume: 0.3,
    tone: {
      oscillator: { type: 'triangle', frequency: 330, detune: 0 },
      envelope: { attack: 0.06, decay: 0.5, sustain: 0, release: 0.6 }
    }
  },

  // The walk is complete: a short ascending arpeggio read as a success chime.
  complete: {
    kind: 'buffer',
    src: 'assets/audio/complete.wav',
    volume: 0.45,
    tone: {
      oscillator: { type: 'sine', frequency: 660, detune: 0 },
      envelope: { attack: 0.01, decay: 0.25, sustain: 0, release: 0.2 }
    }
  },

  // The weather changes: a light shimmer.
  weather: {
    kind: 'buffer',
    src: 'assets/audio/weather.wav',
    volume: 0.2,
    tone: {
      oscillator: { type: 'sine', frequency: 880, detune: 0 },
      envelope: { attack: 0.1, decay: 0.7, sustain: 0, release: 0.6 }
    }
  },

  // Day flips to evening or back: a gentle low swell.
  evening: {
    kind: 'buffer',
    src: 'assets/audio/evening.wav',
    volume: 0.22,
    tone: {
      oscillator: { type: 'triangle', frequency: 200, detune: 0 },
      envelope: { attack: 0.5, decay: 0.9, sustain: 0.5, release: 1 }
    }
  },

  // Ambient location beds (looped, played at the listener).
  'ambient-street': {
    kind: 'buffer',
    src: 'assets/audio/ambient-street.wav',
    volume: 0.18,
    loop: true
  },
  'ambient-station': {
    kind: 'buffer',
    src: 'assets/audio/ambient-station.wav',
    volume: 0.16,
    loop: true
  },
  'ambient-platform': {
    kind: 'buffer',
    src: 'assets/audio/ambient-platform.wav',
    volume: 0.17,
    loop: true
  },
  'ambient-train': {
    kind: 'buffer',
    src: 'assets/audio/ambient-train.wav',
    volume: 0.2,
    loop: true
  },
  'ambient-lobby': {
    kind: 'buffer',
    src: 'assets/audio/ambient-lobby.wav',
    volume: 0.12,
    loop: true
  },
  'ambient-courtyard': {
    kind: 'buffer',
    src: 'assets/audio/ambient-courtyard.wav',
    volume: 0.14,
    loop: true
  },
  'ambient-suite': {
    kind: 'buffer',
    src: 'assets/audio/ambient-suite.wav',
    volume: 0.08,
    loop: true
  },
};

// One master gain for every sound the game plays. Fade it to duck music under
// effects, or to zero to mute the whole game without tearing anything down.
let context;
let masterGain;
let compressor;
let audioUnlocked = false;

// Voices still playing, keyed by the id passed to sound(). One-shots have no id
// and clean themselves up when they end.
const voices = new Map();

// Decoded audio buffers, keyed by src, so a file is fetched once and reused.
const buffers = new Map();

// Pending fetches per src, so repeated calls while a file is still loading
// share one request instead of launching many.
const fetching = new Map();

// The AudioListener for spatial audio, and the camera it tracks.
let listener;
let listenerCamera;
const _forward = new THREE.Vector3();

// The currently playing ambient bed, keyed by location context.
let ambientVoice = null;
let ambientContext = null;
let pendingAmbient = null;
let ambientToken = 0;

/// The audio context, created lazily on first use. iOS and most browsers keep
// it suspended until a user gesture, so it plays nothing until soundUnlock().
function ensureContext() {
  if (context) return context;
  const AudioContext =
    typeof window !== 'undefined' && (window.AudioContext || window.webkitAudioContext);
  if (!AudioContext) return null;
  context = new AudioContext();
  masterGain = context.createGain();
  // A gentle limiter keeps overlapping footsteps, doors and crowd cues from
  // clipping when several positional voices land together.
  compressor = context.createDynamicsCompressor();
  compressor.threshold.value = -18;
  compressor.knee.value = 18;
  compressor.ratio.value = 4;
  compressor.attack.value = 0.003;
  compressor.release.value = 0.25;
  masterGain.connect(compressor);
  compressor.connect(context.destination);
  masterGain.gain.setValueAtTime(1, context.currentTime);
  return context;
}

function gestureUnlock() {
  if (!context || audioUnlocked) return audioUnlocked;
  if (typeof navigator !== 'undefined' && navigator.userActivation?.isActive) {
    soundUnlock();
    return true;
  }
  return context.state === 'running';
}

/// Resumes the audio context. Call from the first user interaction — a tap, a
// key press, a button press — so audio is never started without consent.
export function soundUnlock() {
  if (!ensureContext()) return;
  audioUnlocked = true;
  const resume = context.state === 'running' ? Promise.resolve() : context.resume();
  Promise.resolve(resume)
    .then(() => {
      if (!pendingAmbient || !audioUnlocked) return;
      const next = pendingAmbient;
      pendingAmbient = null;
      soundAmbient(next);
    })
    .catch(() => {});
}

/// Attaches the spatial listener to the Three.js camera. Call once at startup
// from the scene's create(). The listener follows the camera automatically
// when soundTick() is called each frame.
export function soundAttachListener(camera) {
  ensureContext();
  if (!context) return;
  listener = context.listener;
  listenerCamera = camera;
}

/// Updates the listener position and orientation from the camera. Call once
// per frame from the scene's update(), before any positional sounds play.
export function soundTick() {
  if (!context || !listener || !listenerCamera) return;
  const pos = listenerCamera.position;
  const t = context.currentTime;
  if (listener.positionX) {
    listener.positionX.setValueAtTime(pos.x, t);
    listener.positionY.setValueAtTime(pos.y, t);
    listener.positionZ.setValueAtTime(pos.z, t);
  } else if (listener.setPosition) {
    listener.setPosition(pos.x, pos.y, pos.z);
  }
  listenerCamera.getWorldDirection(_forward);
  if (listener.forwardX) {
    listener.forwardX.setValueAtTime(_forward.x, t);
    listener.forwardY.setValueAtTime(_forward.y, t);
    listener.forwardZ.setValueAtTime(_forward.z, t);
    listener.upX.setValueAtTime(0, t);
    listener.upY.setValueAtTime(1, t);
    listener.upZ.setValueAtTime(0, t);
  } else if (listener.setOrientation) {
    listener.setOrientation(_forward.x, _forward.y, _forward.z, 0, 1, 0);
  }
}

/// The current master volume, 0-1. Persisted in the gain node itself.
export function soundMaster(value) {
  if (!ensureContext()) return;
  if (value !== undefined) masterGain.gain.setValueAtTime(Math.max(0, Math.min(1, value)), context.currentTime);
  return masterGain.gain.value;
}

function voiceKey(name, id) {
  return id != null ? `${id}:${name}` : null;
}

function releaseVoice(key, voice) {
  if (voice && voices.get(key) !== voice) return;
  voices.delete(key);
}

function stopExisting(key) {
  if (!key) return;
  const previous = voices.get(key);
  if (!previous) return;
  voices.delete(key);
  try { previous.stop(); } catch (e) {}
}

/// Plays a named sound at the listener (non-positional). Unknown names are
// ignored rather than throwing.
//
//   id   optional; required to update or stop a looping / sustained sound later
//   when seconds offset from now (mostly for scheduled beats)
export function sound(name, id, when) {
  const entry = SOUNDS[name];
  if (!entry) return;
  if (entry.loop) {
    // Looping sounds are ambient beds — route through soundAmbient instead.
    return;
  }
  if (!ensureContext()) return;
  if (!audioUnlocked && !gestureUnlock()) return;
  if (context.state !== 'running') context.resume().catch(() => {});
  const start = context.currentTime + (when || 0);
  if (entry.kind === 'buffer' && entry.src) {
    playBuffer(entry, start, id, !!entry.loop);
  } else if (entry.tone) {
    playTone(entry.tone, start, id, entry.volume);
  } else if (entry.oscillator) {
    playTone(entry, start, id, entry.volume);
  }
}

/// Plays a named sound at a world position, heard through the spatial listener.
// Game coords are (x across, s inward, y up); Web Audio uses (x, y, z) with
// z = -s because the camera looks down -s.
//
//   id   optional; required to update or stop a looping positional sound later
export function soundPosition(name, x, s, y, id, when) {
  const entry = SOUNDS[name];
  if (!entry) return;
  if (!ensureContext()) return;
  if (!audioUnlocked && !gestureUnlock()) return;
  if (context.state !== 'running') context.resume().catch(() => {});
  const start = context.currentTime + (when || 0);
  const z = -s;
  const py = Number.isFinite(y) ? y : 1.4;
  if (entry.kind === 'buffer' && entry.src) {
    playPositionalBuffer(entry, start, id, x, py, z, !!entry.loop);
    return;
  }
  const tone = entry.tone || (entry.oscillator ? entry : null);
  if (tone) playPositionalTone(tone, start, id, x, py, z, entry.volume);
}

/// Changes a sound that is already playing: volume, detune, playbackRate, or
/// a positional voice's world coordinates. Only reaches sounds started with an id.
export function soundUpdate(id, params = {}) {
  if (id == null || !context) return;
  const now = context.currentTime;
  let matched = false;
  for (const [key, v] of voices) {
    if (!key.startsWith(id + ':')) continue;
    matched = true;
    if (params.volume !== undefined && v.gain) {
      const volume = Math.max(0, Math.min(2, params.volume));
      v.gain.gain.setTargetAtTime(volume, now, 0.03);
    }
    if (params.playbackRate !== undefined && v.source?.playbackRate) {
      v.source.playbackRate.setTargetAtTime(Math.max(0.25, params.playbackRate), now, 0.03);
    }
    if (params.detune !== undefined && v.source?.detune) {
      v.source.detune.setTargetAtTime(params.detune, now, 0.03);
    }
    if (v.panner) {
      const x = params.x ?? params.position?.x;
      const s = params.s ?? params.position?.s;
      const y = params.y ?? params.position?.y;
      if (x !== undefined) v.panner.positionX.setTargetAtTime(x, now, 0.03);
      if (y !== undefined) v.panner.positionY.setTargetAtTime(y, now, 0.03);
      if (s !== undefined) v.panner.positionZ.setTargetAtTime(-s, now, 0.03);
    }
  }
  return matched;
}

/// Stops one playing sound, or every one when called with no id.
export function soundStop(id) {
  if (id == null) {
    for (const v of voices.values()) {
      try { v.stop(); } catch (e) {}
    }
    voices.clear();
    return;
  }
  for (const [key, v] of [...voices]) {
    if (!key.startsWith(id + ':')) continue;
    try { v.stop(); } catch (e) {}
    voices.delete(key);
  }
}

function stopAmbientVoice(fade = 0) {
  const voice = ambientVoice;
  ambientVoice = null;
  ambientContext = null;
  if (!voice) return;
  try {
    if (fade > 0 && voice.fadeOut) voice.fadeOut(fade);
    else voice.stop();
  } catch (e) {}
}

/// Stops the current ambient bed.
export function soundStopAmbient() {
  ambientToken++;
  pendingAmbient = null;
  stopAmbientVoice(0);
}

/// Plays (or continues) the ambient bed for a location context:
// street, station, platform, train, lobby, courtyard, suite.
// Passing an unknown or falsy context stops the ambient bed.
// Only call when the context changes — it returns early if already playing.
export async function soundAmbient(contextName) {
  const map = {
    street: 'ambient-street',
    station: 'ambient-station',
    platform: 'ambient-platform',
    train: 'ambient-train',
    lobby: 'ambient-lobby',
    courtyard: 'ambient-courtyard',
    suite: 'ambient-suite',
  };
  const name = contextName ? map[contextName] : null;
  if (!name) {
    soundStopAmbient();
    return;
  }
  if (name === ambientContext && ambientVoice) return;
  if (!ensureContext()) return;
  if (!audioUnlocked && context.state !== 'running') {
    // Remember the bed so the first tap or key press can start it. Without
    // this the scene marks the context as handled and silence sticks.
    pendingAmbient = contextName;
    return;
  }
  if (context.state !== 'running') context.resume().catch(() => {});
  const token = ++ambientToken;
  pendingAmbient = null;
  stopAmbientVoice(0.45);
  const entry = SOUNDS[name];
  if (!entry) return;
  const start = context.currentTime;
  const voice = await playBuffer(entry, start, '__ambient__', true, { fadeIn: 0.5 });
  if (token !== ambientToken) {
    try { voice?.stop(); } catch (e) {}
    return;
  }
  ambientContext = contextName;
  ambientVoice = voice || null;
}

/// Plays an effect without naming it. Prefer named entries in SOUNDS — those
// are the ones FreeMilk can list and the user can find.
export function soundNow(effect, id, when) {
  if (!effect) return;
  if (!ensureContext()) return;
  if (!audioUnlocked && !gestureUnlock()) return;
  if (context.state !== 'running') context.resume().catch(() => {});
  const start = context.currentTime + (when || 0);
  if (effect.kind === 'buffer' && effect.src) {
    playBuffer(effect, start, id, !!effect.loop);
    return;
  }
  playTone(effect.tone || effect, start, id, effect.volume);
}

/// Decodes and plays an audio file at the listener, falling back to the tone.
async function playBuffer(entry, start, id, loop = false, options = {}) {
  if (!entry?.src) {
    if (entry?.tone) playTone(entry.tone, start, id, entry.volume);
    return null;
  }
  let buffer = buffers.get(entry.src);
  if (!buffer) {
    buffer = await loadBuffer(entry.src);
    if (!buffer) {
      if (entry.tone) playTone(entry.tone, start, id, entry.volume);
      return null;
    }
    buffers.set(entry.src, buffer);
  }
  if (!context) return null;
  const source = context.createBufferSource();
  source.buffer = buffer;
  source.loop = loop || !!entry.loop;
  const playStart = Math.max(start, context.currentTime + 0.005);
  const rate = options.playbackRate ?? 1;
  source.playbackRate.setValueAtTime(rate, playStart);

  const gain = context.createGain();
  const volume = entry.volume || 1;
  const fadeIn = Math.max(0, options.fadeIn || 0);
  if (fadeIn > 0) {
    gain.gain.setValueAtTime(0, playStart);
    gain.gain.linearRampToValueAtTime(volume, playStart + fadeIn);
  } else {
    gain.gain.setValueAtTime(volume, playStart);
  }
  source.connect(gain);
  gain.connect(masterGain);

  let cleaned = false;
  const cleanup = () => {
    if (cleaned) return;
    cleaned = true;
    try { source.disconnect(); } catch (e) {}
    try { gain.disconnect(); } catch (e) {}
  };
  const stop = () => {
    try { source.stop(); } catch (e) {}
    cleanup();
  };
  const fadeOut = (seconds) => {
    if (!context || seconds <= 0) { stop(); return; }
    const now = context.currentTime;
    const end = now + seconds;
    gain.gain.cancelScheduledValues(now);
    gain.gain.setValueAtTime(Math.max(0.0001, gain.gain.value), now);
    gain.gain.linearRampToValueAtTime(0, end);
    try { source.stop(end + 0.02); } catch (e) {}
  };
  const voice = { stop, fadeOut, gain, source, panner: null, entry, loop: source.loop };

  const key = voiceKey(entry.src, id);
  if (key) {
    stopExisting(key);
    voices.set(key, voice);
  }
  source.onended = () => {
    cleanup();
    if (key) releaseVoice(key, voice);
  };
  source.start(playStart);
  if (!source.loop) {
    const duration = buffer.duration / Math.max(0.25, rate);
    try { source.stop(playStart + duration); } catch (e) {}
  }
  return voice;
}

/// Decodes and plays an audio file at a world position through a PannerNode.
async function playPositionalBuffer(entry, start, id, x, y, z, loop = false, options = {}) {
  if (!entry?.src) {
    if (entry?.tone) playPositionalTone(entry.tone, start, id, x, y, z, entry.volume);
    return null;
  }
  let buffer = buffers.get(entry.src);
  if (!buffer) {
    buffer = await loadBuffer(entry.src);
    if (!buffer) {
      if (entry.tone) playPositionalTone(entry.tone, start, id, x, y, z, entry.volume);
      return null;
    }
    buffers.set(entry.src, buffer);
  }
  if (!context) return null;
  const source = context.createBufferSource();
  source.buffer = buffer;
  source.loop = loop || !!entry.loop;
  const playStart = Math.max(start, context.currentTime + 0.005);
  const rate = options.playbackRate ?? 1;
  source.playbackRate.setValueAtTime(rate, playStart);

  const panner = context.createPanner();
  panner.panningModel = entry.panningModel || 'HRTF';
  panner.distanceModel = 'inverse';
  panner.refDistance = entry.refDistance || 4;
  panner.maxDistance = entry.maxDistance || 60;
  panner.rolloffFactor = entry.rolloffFactor ?? 1;
  panner.positionX.setValueAtTime(x, playStart);
  panner.positionY.setValueAtTime(y, playStart);
  panner.positionZ.setValueAtTime(z, playStart);

  const gain = context.createGain();
  const volume = entry.volume || 1;
  const fadeIn = Math.max(0, options.fadeIn || 0);
  if (fadeIn > 0) {
    gain.gain.setValueAtTime(0, playStart);
    gain.gain.linearRampToValueAtTime(volume, playStart + fadeIn);
  } else {
    gain.gain.setValueAtTime(volume, playStart);
  }

  source.connect(panner);
  panner.connect(gain);
  gain.connect(masterGain);

  let cleaned = false;
  const cleanup = () => {
    if (cleaned) return;
    cleaned = true;
    try { source.disconnect(); } catch (e) {}
    try { panner.disconnect(); } catch (e) {}
    try { gain.disconnect(); } catch (e) {}
  };
  const stop = () => {
    try { source.stop(); } catch (e) {}
    cleanup();
  };
  const fadeOut = (seconds) => {
    if (!context || seconds <= 0) { stop(); return; }
    const now = context.currentTime;
    const end = now + seconds;
    gain.gain.cancelScheduledValues(now);
    gain.gain.setValueAtTime(Math.max(0.0001, gain.gain.value), now);
    gain.gain.linearRampToValueAtTime(0, end);
    try { source.stop(end + 0.02); } catch (e) {}
  };
  const voice = { stop, fadeOut, gain, source, panner, entry, loop: source.loop };

  const key = voiceKey(entry.src, id);
  if (key) {
    stopExisting(key);
    voices.set(key, voice);
  }
  source.onended = () => {
    cleanup();
    if (key) releaseVoice(key, voice);
  };
  source.start(playStart);
  if (!source.loop) {
    const duration = buffer.duration / Math.max(0.25, rate);
    try { source.stop(playStart + duration); } catch (e) {}
  }
  return voice;
}

/// Fetches and decodes one audio file. Shared across concurrent callers.
async function loadBuffer(src) {
  if (!src) return null;
  let promise = fetching.get(src);
  if (promise) return promise;
  const ctx = context;
  promise = (async () => {
    try {
      const response = await fetch(src);
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const arrayBuffer = await response.arrayBuffer();
      if (!ctx || ctx.state === 'closed') return null;
      return await ctx.decodeAudioData(arrayBuffer);
    } catch (e) {
      console.warn(`Sound "${src}" failed to load; using synthesized fallback.`, e);
      return null;
    } finally {
      fetching.delete(src);
    }
  })();
  fetching.set(src, promise);
  return promise;
}

/// Synthesizes one voice at the listener (non-positional fallback).
function playTone(entry, start, id, volumeOverride) {
  if (!entry?.oscillator || !context) return null;
  const { oscillator, envelope } = entry;
  const playStart = Math.max(start, context.currentTime + 0.005);
  const osc = context.createOscillator();
  const gain = context.createGain();
  osc.connect(gain);
  gain.connect(masterGain);

  osc.type = oscillator.type || 'sine';
  osc.frequency.setValueAtTime(oscillator.frequency || 440, playStart);
  osc.detune.setValueAtTime(oscillator.detune || 0, playStart);

  const { attack = 0, decay = 0, sustain = 0, release = 0 } = envelope || {};
  const peak = playStart + attack;
  const sustainEnd = peak + decay;
  const volume = volumeOverride ?? entry.volume ?? 1;
  const total = sustainEnd + release;

  gain.gain.setValueAtTime(0, playStart);
  gain.gain.linearRampToValueAtTime(volume, peak);
  gain.gain.linearRampToValueAtTime(volume * sustain, sustainEnd);
  if (release > 0) gain.gain.linearRampToValueAtTime(0, total);
  else gain.gain.setValueAtTime(0, total);

  osc.start(playStart);
  osc.stop(total);

  let cleaned = false;
  const cleanup = () => {
    if (cleaned) return;
    cleaned = true;
    try { osc.disconnect(); } catch (e) {}
    try { gain.disconnect(); } catch (e) {}
  };
  const stop = () => {
    try { osc.stop(); } catch (e) {}
    cleanup();
  };
  const voice = { stop, gain, source: osc, panner: null, entry, loop: false };

  const key = voiceKey('tone', id);
  if (key) {
    stopExisting(key);
    voices.set(key, voice);
  }
  osc.onended = () => {
    cleanup();
    if (key) releaseVoice(key, voice);
  };
  return voice;
}

/// Synthesizes one voice at a world position (positional fallback).
function playPositionalTone(entry, start, id, x, y, z, volumeOverride) {
  if (!entry?.oscillator || !context) return null;
  const { oscillator, envelope } = entry;
  const playStart = Math.max(start, context.currentTime + 0.005);
  const osc = context.createOscillator();
  const panner = context.createPanner();
  panner.panningModel = 'HRTF';
  panner.distanceModel = 'inverse';
  panner.refDistance = 4;
  panner.maxDistance = 60;
  panner.rolloffFactor = 1;
  panner.positionX.setValueAtTime(x, playStart);
  panner.positionY.setValueAtTime(y, playStart);
  panner.positionZ.setValueAtTime(z, playStart);
  const gain = context.createGain();
  osc.connect(panner);
  panner.connect(gain);
  gain.connect(masterGain);

  osc.type = oscillator.type || 'sine';
  osc.frequency.setValueAtTime(oscillator.frequency || 440, playStart);
  osc.detune.setValueAtTime(oscillator.detune || 0, playStart);

  const { attack = 0, decay = 0, sustain = 0, release = 0 } = envelope || {};
  const peak = playStart + attack;
  const sustainEnd = peak + decay;
  const volume = volumeOverride ?? entry.volume ?? 1;
  const total = sustainEnd + release;

  gain.gain.setValueAtTime(0, playStart);
  gain.gain.linearRampToValueAtTime(volume, peak);
  gain.gain.linearRampToValueAtTime(volume * sustain, sustainEnd);
  if (release > 0) gain.gain.linearRampToValueAtTime(0, total);
  else gain.gain.setValueAtTime(0, total);

  osc.start(playStart);
  osc.stop(total);

  let cleaned = false;
  const cleanup = () => {
    if (cleaned) return;
    cleaned = true;
    try { osc.disconnect(); } catch (e) {}
    try { panner.disconnect(); } catch (e) {}
    try { gain.disconnect(); } catch (e) {}
  };
  const stop = () => {
    try { osc.stop(); } catch (e) {}
    cleanup();
  };
  const voice = { stop, gain, source: osc, panner, entry, loop: false };

  const key = voiceKey('tone', id);
  if (key) {
    stopExisting(key);
    voices.set(key, voice);
  }
  osc.onended = () => {
    cleanup();
    if (key) releaseVoice(key, voice);
  };
  return voice;
}

/// Releases every decoded buffer so the game can reload without holding memory.
export function soundDispose() {
  ambientToken++;
  pendingAmbient = null;
  soundStop();
  stopAmbientVoice(0);
  buffers.clear();
  fetching.clear();
  if (context) {
    context.close();
    context = null;
    masterGain = null;
    compressor = null;
    listener = null;
    listenerCamera = null;
    audioUnlocked = false;
  }
}
