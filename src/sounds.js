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
const listenerPosition = new THREE.Vector3();
const listenerForward = new THREE.Vector3();

// The current ambient bed plus the last requested context. Keeping the request
// lets the first user gesture start ambience that was requested while locked.
let ambientVoice = null;
let ambientContext = null;
let ambientRequestedContext = null;
let ambientRequest = 0;

/// The audio context, created lazily on first use. iOS and most browsers keep
// it suspended until a user gesture, so it plays nothing until soundUnlock().
function ensureContext() {
  if (context) return context;
  const AudioContext =
    typeof window !== 'undefined' && (window.AudioContext || window.webkitAudioContext);
  if (!AudioContext) return null;
  try {
    context = new AudioContext();
    masterGain = context.createGain();
    masterGain.connect(context.destination);
    masterGain.gain.setValueAtTime(1, context.currentTime);
    return context;
  } catch (error) {
    console.warn('Web Audio is unavailable; sound is disabled.', error);
    context = null;
    masterGain = null;
    return null;
  }
}

function playbackContext() {
  const audio = ensureContext();
  if (!audio || audio.state === 'closed') return null;
  return audioUnlocked || audio.state === 'running' ? audio : null;
}

/// Resumes the audio context. Call from the first user interaction — a tap, a
// key press, a button press — so audio is never started without consent.
export function soundUnlock() {
  const audio = ensureContext();
  if (!audio || audio.state === 'closed') return false;
  audioUnlocked = true;
  if (audio.state === 'suspended') {
    audio.resume().catch(() => {});
  }
  if (ambientRequestedContext) void soundAmbient(ambientRequestedContext);
  return true;
}

/// Attaches the spatial listener to the Three.js camera. Call once at startup
// from the scene's create(). The listener follows the camera automatically
// when soundTick() is called each frame.
export function soundAttachListener(camera) {
  const audio = ensureContext();
  if (!audio || !camera) return;
  listener = audio.listener;
  listenerCamera = camera;
}

/// Updates the listener position and orientation from the camera. Call once
// per frame from the scene's update(), before any positional sounds play.
export function soundTick() {
  if (!listener || !listenerCamera || !context || context.state === 'closed') return;
  const t = context.currentTime;
  listenerCamera.getWorldPosition(listenerPosition);
  listenerCamera.getWorldDirection(listenerForward);
  listener.positionX.setValueAtTime(listenerPosition.x, t);
  listener.positionY.setValueAtTime(listenerPosition.y, t);
  listener.positionZ.setValueAtTime(listenerPosition.z, t);
  listener.forwardX.setValueAtTime(listenerForward.x, t);
  listener.forwardY.setValueAtTime(listenerForward.y, t);
  listener.forwardZ.setValueAtTime(listenerForward.z, t);
  listener.upX.setValueAtTime(0, t);
  listener.upY.setValueAtTime(1, t);
  listener.upZ.setValueAtTime(0, t);
}

/// The current master volume, 0-1. Persisted in the gain node itself.
export function soundMaster(value) {
  const audio = ensureContext();
  if (!audio || !masterGain) return;
  if (value !== undefined) {
    const volume = Number.isFinite(value) ? Math.max(0, Math.min(1, value)) : 0;
    masterGain.gain.setTargetAtTime(volume, audio.currentTime, .02);
  }
  return masterGain.gain.value;
}

function voiceKey(name, id) {
  return id != null ? `${id}:${name}` : null;
}

function releaseVoice(key, voice) {
  if (voices.get(key) === voice) voices.delete(key);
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
  const audio = playbackContext();
  if (!audio) return;
  const start = audio.currentTime + Math.max(0, Number(when) || 0);
  void playBuffer(entry, start, id, false, audio);
}

/// Plays a named sound at a world position, heard through the spatial listener.
// Game coords are (x across, s inward, y up); Web Audio uses (x, y, z) with
// z = -s because the camera looks down -s.
//
//   id   optional; required to update or stop a looping positional sound later
export function soundPosition(name, x, s, y, id, when) {
  const entry = SOUNDS[name];
  if (!entry) return;
  const audio = playbackContext();
  if (!audio) return;
  const start = audio.currentTime + Math.max(0, Number(when) || 0);
  const z = -s;
  if (entry.kind === 'buffer') {
    void playPositionalBuffer(entry, start, id, x, y, z, !!entry.loop, audio);
    return;
  }
  playPositionalTone(entry.tone || entry, start, id, x, y, z, audio, entry.volume ?? 1);
}

/// Changes a sound that is already playing: volume, detune, or playbackRate.
// Only reaches sounds started with an id.
export function soundUpdate(id, params) {
  if (id == null || !context || context.state === 'closed') return;
  const prefix = `${id}:`;
  for (const [key, voice] of voices) {
    if (!key.startsWith(prefix)) continue;
    if (params.volume !== undefined) {
      const volume = Number.isFinite(params.volume) ? Math.max(0, Math.min(1, params.volume)) : 0;
      voice.gain.gain.setTargetAtTime(volume, context.currentTime, .02);
    }
    if (params.playbackRate !== undefined && voice.source?.playbackRate) {
      voice.source.playbackRate.setTargetAtTime(Math.max(.01, params.playbackRate), context.currentTime, .02);
    }
    if (params.detune !== undefined && voice.osc?.detune) {
      voice.osc.detune.setTargetAtTime(params.detune, context.currentTime, .02);
    }
    return;
  }
}

/// Stops one playing sound, or every one when called with no id.
export function soundStop(id) {
  if (id == null) {
    for (const voice of voices.values()) voice.stop();
    voices.clear();
    return;
  }
  const prefix = `${id}:`;
  for (const [key, voice] of voices) {
    if (!key.startsWith(prefix)) continue;
    voice.stop();
    voices.delete(key);
  }
}

function cancelAmbientVoice() {
  ambientRequest++;
  const voice = ambientVoice;
  ambientVoice = null;
  ambientContext = null;
  if (voice) voice.stop(.18);
}

/// Stops the current ambient bed.
export function soundStopAmbient() {
  ambientRequestedContext = null;
  cancelAmbientVoice();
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
  ambientRequestedContext = name ? contextName : null;
  if (name === ambientContext && ambientVoice) return true;
  cancelAmbientVoice();
  if (!name) return false;
  const audio = playbackContext();
  if (!audio) return false;
  const entry = SOUNDS[name];
  if (!entry) return false;
  const request = ambientRequest;
  const voice = await playBuffer(entry, audio.currentTime, `__ambient__:${request}`, true, audio);
  if (!voice) return false;
  if (request !== ambientRequest || context !== audio || ambientRequestedContext !== contextName) {
    voice.stop(.04);
    return false;
  }
  ambientVoice = voice;
  ambientContext = contextName;
  return true;
}

/// Plays an effect without naming it. Prefer named entries in SOUNDS — those
// are the ones FreeMilk can list and the user can find.
export function soundNow(effect, id, when) {
  if (!effect) return;
  const audio = playbackContext();
  if (!audio) return;
  const start = audio.currentTime + Math.max(0, Number(when) || 0);
  if (effect.kind === 'buffer') {
    void playBuffer(effect, start, id, !!effect.loop, audio);
    return;
  }
  playTone(effect, start, id, audio);
}

/// Decodes and plays an audio file at the listener, falling back to the tone.
async function playBuffer(entry, start, id, loop = false, audio = context) {
  if (!audio || audio !== context || audio.state === 'closed' || !masterGain) return null;
  let buffer = buffers.get(entry.src);
  if (!buffer) {
    buffer = await loadBuffer(entry.src, audio);
    if (!buffer) {
      if (entry.tone && context === audio) {
        playTone(entry.tone, Math.max(start, audio.currentTime), id, audio, entry.volume ?? 1);
      }
      return null;
    }
    if (context !== audio || audio.state === 'closed') return null;
    buffers.set(entry.src, buffer);
  }
  if (context !== audio || audio.state === 'closed' || !masterGain) return null;
  const scheduledStart = Math.max(start, audio.currentTime);
  const source = audio.createBufferSource();
  source.buffer = buffer;
  source.loop = loop || !!entry.loop;
  source.playbackRate.setValueAtTime(1, scheduledStart);
  const gain = audio.createGain();
  gain.gain.setValueAtTime(entry.volume ?? 1, scheduledStart);
  source.connect(gain);
  gain.connect(masterGain);

  const key = voiceKey(entry.src, id);
  let stopped = false;
  let voice;
  const cleanup = () => {
    if (key) releaseVoice(key, voice);
    try { source.disconnect(); gain.disconnect(); } catch (error) {}
  };
  const stop = (fade = 0) => {
    if (stopped) return;
    stopped = true;
    try {
      if (fade > 0 && audio.state !== 'closed') {
        const now = audio.currentTime;
        gain.gain.cancelScheduledValues(now);
        gain.gain.setValueAtTime(gain.gain.value, now);
        gain.gain.linearRampToValueAtTime(0, now + fade);
        source.stop(now + fade + .02);
      } else source.stop();
    } catch (error) {}
  };
  voice = { stop, gain, source };
  source.onended = cleanup;
  if (key) {
    voices.get(key)?.stop(.015);
    voices.set(key, voice);
  }
  try {
    source.start(scheduledStart);
  } catch (error) {
    cleanup();
    console.warn(`Sound "${entry.src}" could not start.`, error);
    return null;
  }
  return voice;
}

/// Decodes and plays an audio file at a world position through a PannerNode.
async function playPositionalBuffer(entry, start, id, x, y, z, loop = false, audio = context) {
  if (!audio || audio !== context || audio.state === 'closed' || !masterGain) return null;
  let buffer = buffers.get(entry.src);
  if (!buffer) {
    buffer = await loadBuffer(entry.src, audio);
    if (!buffer) {
      if (entry.tone && context === audio) {
        playPositionalTone(entry.tone, Math.max(start, audio.currentTime), id, x, y, z, audio, entry.volume ?? 1);
      }
      return null;
    }
    if (context !== audio || audio.state === 'closed') return null;
    buffers.set(entry.src, buffer);
  }
  if (context !== audio || audio.state === 'closed' || !masterGain) return null;
  const scheduledStart = Math.max(start, audio.currentTime);
  const source = audio.createBufferSource();
  source.buffer = buffer;
  source.loop = loop || !!entry.loop;
  source.playbackRate.setValueAtTime(1, scheduledStart);

  const panner = audio.createPanner();
  panner.panningModel = 'HRTF';
  panner.distanceModel = 'inverse';
  panner.refDistance = 4;
  panner.maxDistance = 60;
  panner.rolloffFactor = 1;
  panner.positionX.setValueAtTime(x, scheduledStart);
  panner.positionY.setValueAtTime(y, scheduledStart);
  panner.positionZ.setValueAtTime(z, scheduledStart);

  const gain = audio.createGain();
  gain.gain.setValueAtTime(entry.volume ?? 1, scheduledStart);
  source.connect(panner);
  panner.connect(gain);
  gain.connect(masterGain);

  const key = voiceKey(entry.src, id);
  let stopped = false;
  let voice;
  const cleanup = () => {
    if (key) releaseVoice(key, voice);
    try { source.disconnect(); panner.disconnect(); gain.disconnect(); } catch (error) {}
  };
  const stop = (fade = 0) => {
    if (stopped) return;
    stopped = true;
    try {
      if (fade > 0 && audio.state !== 'closed') {
        const now = audio.currentTime;
        gain.gain.cancelScheduledValues(now);
        gain.gain.setValueAtTime(gain.gain.value, now);
        gain.gain.linearRampToValueAtTime(0, now + fade);
        source.stop(now + fade + .02);
      } else source.stop();
    } catch (error) {}
  };
  voice = { stop, gain, source, panner };
  source.onended = cleanup;
  if (key) {
    voices.get(key)?.stop(.015);
    voices.set(key, voice);
  }
  try {
    source.start(scheduledStart);
  } catch (error) {
    cleanup();
    console.warn(`Sound "${entry.src}" could not start.`, error);
    return null;
  }
  return voice;
}

/// Fetches and decodes one audio file. Shared across concurrent callers.
async function loadBuffer(src, audio = context) {
  if (!audio || audio.state === 'closed') return null;
  const pending = fetching.get(src);
  if (pending?.context === audio) return pending.promise;
  let request;
  const promise = (async () => {
    try {
      const response = await fetch(src);
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const arrayBuffer = await response.arrayBuffer();
      const buffer = await audio.decodeAudioData(arrayBuffer);
      return context === audio && audio.state !== 'closed' ? buffer : null;
    } catch (error) {
      console.warn(`Sound "${src}" failed to load; using synthesized fallback.`, error);
      return null;
    } finally {
      if (fetching.get(src) === request) fetching.delete(src);
    }
  })();
  request = { context: audio, promise };
  fetching.set(src, request);
  return promise;
}

/// Synthesizes one voice at the listener (non-positional fallback).
function playTone(entry, start, id, audio = context, volumeScale = 1) {
  if (!audio || audio !== context || audio.state === 'closed' || !masterGain) return null;
  const oscillator = entry.oscillator || {};
  const envelope = entry.envelope || {};
  const scheduledStart = Math.max(start, audio.currentTime);
  const osc = audio.createOscillator();
  const gain = audio.createGain();
  osc.connect(gain);
  gain.connect(masterGain);

  osc.type = oscillator.type || 'sine';
  osc.frequency.setValueAtTime(oscillator.frequency || 440, scheduledStart);
  osc.detune.setValueAtTime(oscillator.detune || 0, scheduledStart);

  const { attack = 0, decay = 0, sustain = 0, release = 0 } = envelope;
  const peak = scheduledStart + attack;
  const sustainEnd = peak + decay;
  const volume = (entry.volume ?? 1) * volumeScale;
  const total = sustainEnd + release;

  gain.gain.setValueAtTime(0, scheduledStart);
  gain.gain.linearRampToValueAtTime(volume, peak);
  gain.gain.linearRampToValueAtTime(volume * sustain, sustainEnd);
  if (release > 0) gain.gain.linearRampToValueAtTime(0, total);
  else gain.gain.setValueAtTime(0, total);

  const key = voiceKey('tone', id);
  let voice;
  const cleanup = () => {
    if (key) releaseVoice(key, voice);
    try { osc.disconnect(); gain.disconnect(); } catch (error) {}
  };
  const stop = () => {
    try { osc.stop(); } catch (error) {}
  };
  voice = { stop, gain, osc };
  osc.onended = cleanup;
  if (key) {
    voices.get(key)?.stop();
    voices.set(key, voice);
  }
  osc.start(scheduledStart);
  osc.stop(total);
  return voice;
}

/// Synthesizes one voice at a world position (positional fallback).
function playPositionalTone(entry, start, id, x, y, z, audio = context, volumeScale = 1) {
  if (!audio || audio !== context || audio.state === 'closed' || !masterGain) return null;
  const oscillator = entry.oscillator || {};
  const envelope = entry.envelope || {};
  const scheduledStart = Math.max(start, audio.currentTime);
  const osc = audio.createOscillator();
  const panner = audio.createPanner();
  panner.panningModel = 'HRTF';
  panner.distanceModel = 'inverse';
  panner.refDistance = 4;
  panner.maxDistance = 60;
  panner.rolloffFactor = 1;
  panner.positionX.setValueAtTime(x, scheduledStart);
  panner.positionY.setValueAtTime(y, scheduledStart);
  panner.positionZ.setValueAtTime(z, scheduledStart);
  const gain = audio.createGain();
  osc.connect(panner);
  panner.connect(gain);
  gain.connect(masterGain);

  osc.type = oscillator.type || 'sine';
  osc.frequency.setValueAtTime(oscillator.frequency || 440, scheduledStart);
  osc.detune.setValueAtTime(oscillator.detune || 0, scheduledStart);

  const { attack = 0, decay = 0, sustain = 0, release = 0 } = envelope;
  const peak = scheduledStart + attack;
  const sustainEnd = peak + decay;
  const volume = (entry.volume ?? 1) * volumeScale;
  const total = sustainEnd + release;

  gain.gain.setValueAtTime(0, scheduledStart);
  gain.gain.linearRampToValueAtTime(volume, peak);
  gain.gain.linearRampToValueAtTime(volume * sustain, sustainEnd);
  if (release > 0) gain.gain.linearRampToValueAtTime(0, total);
  else gain.gain.setValueAtTime(0, total);

  const key = voiceKey('tone', id);
  let voice;
  const cleanup = () => {
    if (key) releaseVoice(key, voice);
    try { osc.disconnect(); panner.disconnect(); gain.disconnect(); } catch (error) {}
  };
  const stop = () => {
    try { osc.stop(); } catch (error) {}
  };
  voice = { stop, gain, osc, panner };
  osc.onended = cleanup;
  if (key) {
    voices.get(key)?.stop();
    voices.set(key, voice);
  }
  osc.start(scheduledStart);
  osc.stop(total);
  return voice;
}

/// Releases every decoded buffer so the game can reload without holding memory.
export function soundDispose() {
  silencePA();
  traction(false, 0);
  soundStopAmbient();
  soundStop();
  buffers.clear();
  fetching.clear();
  ambientRequestedContext = null;
  motor = null;
  if (context) {
    const audio = context;
    context = null;
    masterGain = null;
    listener = null;
    listenerCamera = null;
    audioUnlocked = false;
    if (audio.state !== 'closed') void audio.close().catch(() => {});
  }
}

// Original motor noise follows the simulated speed. The Jubilee inverter
// changes switching bands in steps. The S8 has a quieter continuous whine.
let motor;
export function traction(met, speed) {
  if (!speed || motor && motor.met !== met) {
    if (motor) {
      if (context && context.state !== 'closed') {
        const t = context.currentTime;
        motor.gain.gain.setTargetAtTime(0, t, .025);
        try { motor.osc.stop(t + .14); } catch (error) {}
      }
      motor = null;
    }
    if (!speed) return;
  }
  if (!audioUnlocked || !context || context.state === 'closed' || !masterGain) return;
  const t = context.currentTime;
  if (!motor) {
    const osc=context.createOscillator(), gain=context.createGain();
    osc.type=met?'triangle':'sawtooth';
    const filter=context.createBiquadFilter();
    filter.frequency.value=met?330:850;
    gain.gain.value=0;
    osc.connect(filter).connect(gain).connect(masterGain);
    osc.start();
    motor={osc,gain,met};
  }
  const hz = met ? 65+130*speed : (72+195*speed)*[1,1.52,1.19,1.68,1.33][Math.floor(speed*4)];
  motor.osc.frequency.setTargetAtTime(hz,t,.035);
  motor.gain.gain.setTargetAtTime((met?.022:.04)*Math.sqrt(speed),t,.05);
}

// One PA channel. Schedule sentence fragments against the audio clock so
// slow decodes cannot reverse the words or speak after the rider leaves.
let pa;
const paListeners = new Set();
function notifyPA(active) {
  for (const fn of paListeners) {
    try { fn(active); } catch {}
  }
}

export function onPAState(fn) {
  paListeners.add(fn);
  return () => paListeners.delete(fn);
}

export function soundGraph() {
  const audio = playbackContext();
  if (!audio || !masterGain) return null;
  return { audio, masterGain, loadBuffer: src => loadBuffer(src, audio), buffers };
}

export function silencePA() {
  const channel = pa;
  if (!channel) return;
  pa = null;
  notifyPA(false);
  const audio = channel.audio;
  if (!audio || audio.state === 'closed') {
    for (const source of channel.sources) try { source.stop(); } catch (error) {}
    try { channel.bus.disconnect(); } catch (error) {}
    return;
  }
  const now = audio.currentTime;
  if (!channel.sources.length) {
    try { channel.bus.disconnect(); } catch (error) {}
    return;
  }
  channel.bus.gain.cancelScheduledValues(now);
  channel.bus.gain.setValueAtTime(channel.bus.gain.value, now);
  channel.bus.gain.linearRampToValueAtTime(0, now + .035);
  for (const source of channel.sources) {
    try { source.stop(now + .04); } catch (error) {}
  }
}

export async function playPA(clips, delay = 0) {
  silencePA();
  if (!Array.isArray(clips) || !clips.length) return false;
  const audio = playbackContext();
  if (!audio) return false;
  const channel = pa = { audio, bus: audio.createGain(), sources: [] };
  const start = audio.currentTime + Math.max(0, Number(delay) || 0);
  const decoded = await Promise.all(clips.map(async clip => {
    const url = 'assets/audio/tube/' + clip + '.mp3';
    if (buffers.has(url)) return buffers.get(url);
    const data = await loadBuffer(url, audio);
    if (data && context === audio) buffers.set(url, data);
    return data;
  }));
  if (pa !== channel || decoded.some(buffer => !buffer) || context !== audio || audio.state === 'closed') {
    if (pa === channel) pa = null;
    try { channel.bus.disconnect(); } catch (error) {}
    return false;
  }
  try {
    channel.bus.connect(masterGain);
    notifyPA(true);
    const volume = clips[0].startsWith('met-') ? .84 : .48;
    channel.bus.gain.setValueAtTime(0, audio.currentTime);
    channel.bus.gain.setTargetAtTime(volume, audio.currentTime, .02);
    let time = Math.max(start, audio.currentTime);
    for (const buffer of decoded) {
      const source = audio.createBufferSource();
      source.buffer = buffer;
      source.connect(channel.bus);
      channel.sources.push(source);
      source.start(time);
      time += buffer.duration + .08;
    }
    channel.sources.at(-1).onended = () => {
      try { channel.bus.disconnect(); } catch (error) {}
      if (pa === channel) { pa = null; notifyPA(false); }
    };
    return true;
  } catch (error) {
    for (const source of channel.sources) try { source.stop(); } catch (stopError) {}
    try { channel.bus.disconnect(); } catch (disconnectError) {}
    if (pa === channel) { pa = null; notifyPA(false); }
    console.warn('Tube announcement could not start.', error);
    return false;
  }
}
