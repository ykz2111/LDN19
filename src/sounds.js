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

// The currently playing ambient bed, keyed by location context.
let ambientVoice = null;
let ambientContext = null;

/// The audio context, created lazily on first use. iOS and most browsers keep
// it suspended until a user gesture, so it plays nothing until soundUnlock().
function ensureContext() {
  if (context) return context;
  const AudioContext =
    typeof window !== 'undefined' && (window.AudioContext || window.webkitAudioContext);
  if (!AudioContext) return null;
  context = new AudioContext();
  masterGain = context.createGain();
  masterGain.connect(context.destination);
  masterGain.gain.setValueAtTime(1, context.currentTime);
  return context;
}

/// Resumes the audio context. Call from the first user interaction — a tap, a
// key press, a button press — so audio is never started without consent.
export function soundUnlock() {
  if (!ensureContext()) return;
  audioUnlocked = true;
  if (context.state === 'suspended') {
    context.resume();
  }
}

/// Attaches the spatial listener to the Three.js camera. Call once at startup
// from the scene's create(). The listener follows the camera automatically
// when soundTick() is called each frame.
export function soundAttachListener(camera) {
  ensureContext();
  if (!listener) {
    listener = context.listener;
    listenerCamera = camera;
  }
}

/// Updates the listener position and orientation from the camera. Call once
// per frame from the scene's update(), before any positional sounds play.
export function soundTick() {
  if (!listener || !listenerCamera) return;
  const pos = listenerCamera.position;
  const t = context.currentTime;
  listener.positionX.setValueAtTime(pos.x, t);
  listener.positionY.setValueAtTime(pos.y, t);
  listener.positionZ.setValueAtTime(pos.z, t);
  const forward = new THREE.Vector3();
  listenerCamera.getWorldDirection(forward);
  listener.forwardX.setValueAtTime(forward.x, t);
  listener.forwardY.setValueAtTime(forward.y, t);
  listener.forwardZ.setValueAtTime(forward.z, t);
  listener.upX.setValueAtTime(0, t);
  listener.upY.setValueAtTime(1, t);
  listener.upZ.setValueAtTime(0, t);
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

function releaseVoice(key) {
  voices.delete(key);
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
  ensureContext();
  if (!audioUnlocked && context && context.state === 'suspended') return;
  const start = context.currentTime + (when || 0);
  playBuffer(entry, start, id, !!entry.loop);
}

/// Plays a named sound at a world position, heard through the spatial listener.
// Game coords are (x across, s inward, y up); Web Audio uses (x, y, z) with
// z = -s because the camera looks down -s.
//
//   id   optional; required to update or stop a looping positional sound later
export function soundPosition(name, x, s, y, id, when) {
  const entry = SOUNDS[name];
  if (!entry) return;
  ensureContext();
  if (!audioUnlocked && context && context.state === 'suspended') return;
  const start = context.currentTime + (when || 0);
  const z = -s;
  if (entry.kind === 'buffer') {
    playPositionalBuffer(entry, start, id, x, y, z, !!entry.loop);
    return;
  }
  playPositionalTone(entry.tone || entry, start, id, x, y, z);
}

/// Changes a sound that is already playing: volume, detune, or playbackRate.
// Only reaches sounds started with an id.
export function soundUpdate(id, params) {
  if (id == null) return;
  for (const [key, v] of voices) {
    if (!key.endsWith(':' + id)) continue;
    if (params.volume !== undefined) {
      v.gain.gain.setValueAtTime(params.volume, context.currentTime);
    }
    return;
  }
}

/// Stops one playing sound, or every one when called with no id.
export function soundStop(id) {
  if (id == null) {
    for (const [key, v] of voices) {
      try { v.stop(); } catch (e) {}
    }
    voices.clear();
    return;
  }
  for (const [key, v] of voices) {
    if (key.endsWith(':' + id)) {
      try { v.stop(); } catch (e) {}
      voices.delete(key);
      return;
    }
  }
}

/// Stops the current ambient bed.
export function soundStopAmbient() {
  if (ambientVoice) {
    try { ambientVoice.stop(); } catch (e) {}
    ambientVoice = null;
    ambientContext = null;
  }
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
  if (name === ambientContext && ambientVoice) return;
  soundStopAmbient();
  if (!name) return;
  ensureContext();
  if (!audioUnlocked && context && context.state === 'suspended') return;
  const entry = SOUNDS[name];
  if (!entry) return;
  const start = context.currentTime;
  await playBuffer(entry, start, '__ambient__', true);
  ambientVoice = voices.get(`__ambient__:${entry.src}`);
  ambientContext = contextName;
}

/// Plays an effect without naming it. Prefer named entries in SOUNDS — those
// are the ones FreeMilk can list and the user can find.
export function soundNow(effect, id, when) {
  if (!effect) return;
  ensureContext();
  if (!audioUnlocked && context && context.state === 'suspended') return;
  const start = context.currentTime + (when || 0);
  if (effect.kind === 'buffer') {
    playBuffer(effect, start, id, !!effect.loop);
    return;
  }
  playTone(effect, start, id);
}

/// Decodes and plays an audio file at the listener, falling back to the tone.
async function playBuffer(entry, start, id, loop = false) {
  let buffer = buffers.get(entry.src);
  if (!buffer) {
    buffer = await loadBuffer(entry.src);
    if (!buffer) {
      if (entry.tone) playTone(entry.tone, start, id);
      return;
    }
    buffers.set(entry.src, buffer);
  }
  const source = context.createBufferSource();
  source.buffer = buffer;
  source.loop = loop || !!entry.loop;
  source.playbackRate.setValueAtTime(1, start);
  const gain = context.createGain();
  gain.gain.setValueAtTime(entry.volume || 1, start);
  source.connect(gain);
  gain.connect(masterGain);
  source.start(start);

  const stop = () => {
    try { source.stop(); } catch (e) {}
    source.disconnect();
    gain.disconnect();
  };

  const key = voiceKey(entry.src, id);
  if (key) {
    voices.set(key, { stop, gain });
    if (!loop) {
      const stopAt = start + buffer.duration;
      source.onended = () => releaseVoice(key);
      source.stop(stopAt);
    }
  } else if (!loop) {
    source.onended = () => stop();
  }
}

/// Decodes and plays an audio file at a world position through a PannerNode.
async function playPositionalBuffer(entry, start, id, x, y, z, loop = false) {
  let buffer = buffers.get(entry.src);
  if (!buffer) {
    buffer = await loadBuffer(entry.src);
    if (!buffer) {
      if (entry.tone) playPositionalTone(entry.tone, start, id, x, y, z);
      return;
    }
    buffers.set(entry.src, buffer);
  }
  const source = context.createBufferSource();
  source.buffer = buffer;
  source.loop = loop || !!entry.loop;
  source.playbackRate.setValueAtTime(1, start);

  const panner = context.createPanner();
  panner.panningModel = 'HRTF';
  panner.distanceModel = 'inverse';
  panner.refDistance = 4;
  panner.maxDistance = 60;
  panner.rolloffFactor = 1;
  panner.positionX.setValueAtTime(x, start);
  panner.positionY.setValueAtTime(y, start);
  panner.positionZ.setValueAtTime(z, start);

  const gain = context.createGain();
  gain.gain.setValueAtTime(entry.volume || 1, start);

  source.connect(panner);
  panner.connect(gain);
  gain.connect(masterGain);
  source.start(start);

  const stop = () => {
    try { source.stop(); } catch (e) {}
    source.disconnect();
    panner.disconnect();
    gain.disconnect();
  };

  const key = voiceKey(entry.src, id);
  if (key) {
    voices.set(key, { stop, gain });
    if (!loop) {
      const stopAt = start + buffer.duration;
      source.onended = () => releaseVoice(key);
      source.stop(stopAt);
    }
  } else if (!loop) {
    source.onended = () => stop();
  }
}

/// Fetches and decodes one audio file. Shared across concurrent callers.
async function loadBuffer(src) {
  let promise = fetching.get(src);
  if (promise) return promise;
  promise = (async () => {
    try {
      const response = await fetch(src);
      const arrayBuffer = await response.arrayBuffer();
      return await context.decodeAudioData(arrayBuffer);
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
function playTone(entry, start, id) {
  const { oscillator, envelope } = entry;
  const osc = context.createOscillator();
  const gain = context.createGain();
  osc.connect(gain);
  gain.connect(masterGain);

  osc.type = oscillator.type || 'sine';
  osc.frequency.setValueAtTime(oscillator.frequency || 440, start);
  osc.detune.setValueAtTime(oscillator.detune || 0, start);

  const { attack, decay, sustain, release } = envelope;
  const peak = start + (attack || 0);
  const sustainEnd = peak + (decay || 0);
  const volume = entry.volume || 1;
  const total = sustainEnd + (release || 0);

  gain.gain.setValueAtTime(0, start);
  gain.gain.linearRampToValueAtTime(volume, peak);
  gain.gain.linearRampToValueAtTime(volume * (sustain || 0), sustainEnd);
  if (release > 0) gain.gain.linearRampToValueAtTime(0, total);
  else gain.gain.setValueAtTime(0, total);

  osc.start(start);
  osc.stop(total);

  const stop = () => {
    try { osc.stop(); } catch (e) {}
    osc.disconnect();
    gain.disconnect();
  };

  const key = voiceKey('tone', id);
  if (key) {
    voices.set(key, { stop, gain });
    osc.onended = () => releaseVoice(key);
  } else {
    osc.onended = stop;
  }
}

/// Synthesizes one voice at a world position (positional fallback).
function playPositionalTone(entry, start, id, x, y, z) {
  const { oscillator, envelope } = entry;
  const osc = context.createOscillator();
  const panner = context.createPanner();
  panner.panningModel = 'HRTF';
  panner.distanceModel = 'inverse';
  panner.refDistance = 4;
  panner.maxDistance = 60;
  panner.rolloffFactor = 1;
  panner.positionX.setValueAtTime(x, start);
  panner.positionY.setValueAtTime(y, start);
  panner.positionZ.setValueAtTime(z, start);
  const gain = context.createGain();
  osc.connect(panner);
  panner.connect(gain);
  gain.connect(masterGain);

  osc.type = oscillator.type || 'sine';
  osc.frequency.setValueAtTime(oscillator.frequency || 440, start);
  osc.detune.setValueAtTime(oscillator.detune || 0, start);

  const { attack, decay, sustain, release } = envelope;
  const peak = start + (attack || 0);
  const sustainEnd = peak + (decay || 0);
  const volume = entry.volume || 1;
  const total = sustainEnd + (release || 0);

  gain.gain.setValueAtTime(0, start);
  gain.gain.linearRampToValueAtTime(volume, peak);
  gain.gain.linearRampToValueAtTime(volume * (sustain || 0), sustainEnd);
  if (release > 0) gain.gain.linearRampToValueAtTime(0, total);
  else gain.gain.setValueAtTime(0, total);

  osc.start(start);
  osc.stop(total);

  const stop = () => {
    try { osc.stop(); } catch (e) {}
    osc.disconnect();
    panner.disconnect();
    gain.disconnect();
  };

  const key = voiceKey('tone', id);
  if (key) {
    voices.set(key, { stop, gain });
    osc.onended = () => releaseVoice(key);
  } else {
    osc.onended = stop;
  }
}

/// Releases every decoded buffer so the game can reload without holding memory.
export function soundDispose() {
  silencePA();
  traction(false,0);
  soundStop();
  soundStopAmbient();
  buffers.clear();
  fetching.clear();
  if (context) {
    context.close();
    context = null;
    masterGain = null;
    listener = null;
    listenerCamera = null;
    audioUnlocked = false;
  }
}

// Original motor noise follows the simulated speed. The Jubilee inverter
// changes switching bands in steps. The S8 has a quieter continuous whine.
let motor;
export function traction(met, speed) {
  if (!speed || motor && motor.met !== met) {
    if (motor) {
      const t = context.currentTime;
      motor.gain.gain.setTargetAtTime(0,t,.025);
      motor.osc.stop(t+.14);
      motor = null;
    }
    if (!speed) return;
  }
  if (!audioUnlocked || !context) return;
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
export function silencePA() {
  if (!pa) return;
  const now = context.currentTime;
  pa.bus.gain.setTargetAtTime(0, now, .012);
  for (const source of pa.sources) source.stop(now + .06);
  pa = null;
}

export async function playPA(clips, delay = 0) {
  silencePA();
  if (!context || !audioUnlocked || !clips.length) return false;
  const channel = pa = { bus: context.createGain(), sources: [] };
  const start = context.currentTime + delay;
  const decoded = await Promise.all(clips.map(async clip => {
    const url = 'assets/audio/tube/' + clip + '.mp3';
    if (buffers.has(url)) return buffers.get(url);
    const data = await loadBuffer(url);
    if (data && context) buffers.set(url, data);
    return data;
  }));
  if (pa !== channel || decoded.some(b => !b)) return false;
  channel.bus.connect(masterGain);
  channel.bus.gain.value = clips[0].startsWith('met-') ? .84 : .48;
  let time = Math.max(start, context.currentTime);
  for (const buffer of decoded) {
    const source = context.createBufferSource();
    source.buffer = buffer;
    source.connect(channel.bus);
    channel.sources.push(source);
    source.start(time);
    time += buffer.duration + .035;
  }
  channel.sources.at(-1).onended = () => {
    channel.bus.disconnect();
    if (pa === channel) pa = null;
  };
  return true;
}
