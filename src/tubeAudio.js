import { soundGraph, onPAState } from './sounds.js';

// Offline Web Audio procedural music & spatial busker/chatter engine for tubes
// and tube stations. Zero external URLs so it runs reliably offline and never
// triggers blocked network requests. Automatically ducks under PA announcements.

export const MUSIC_CHANNELS = [
  { id: 'live', label: 'Station Live', desc: 'Live platform buskers & station acoustics' },
  { id: 'lofi', label: 'Jubilee Lo-Fi', desc: 'Warm Rhodes chords & gentle commuter groove' },
  { id: 'jazz', label: 'London Jazz', desc: 'Walking bass & late-evening piano voicings' },
  { id: 'acoustic', label: 'West End Acoustic', desc: 'Fingerpicked acoustic guitar melodies' },
  { id: 'quiet', label: 'Quiet Car', desc: 'No music — rails, traction & announcements only' }
];

// Musical patterns (MIDI note numbers) per style.
const PATTERNS = {
  guitar: {
    tempo: 0.34,
    wave: 'triangle',
    filter: 1650,
    chords: [
      [50, 57, 62, 66, 69, 66, 62, 57], // Dmaj
      [47, 54, 59, 62, 66, 62, 59, 54], // Bm
      [43, 50, 55, 59, 62, 59, 55, 50], // Gmaj
      [45, 52, 57, 61, 64, 61, 57, 52]  // Amaj
    ],
    gain: 0.105
  },
  violin: {
    tempo: 0.44,
    wave: 'sawtooth',
    filter: 1350,
    chords: [
      [55, 62, 67, 71, 74, 71, 67, 62], // G
      [52, 59, 64, 67, 71, 67, 64, 59], // Em
      [48, 55, 60, 64, 67, 64, 60, 55], // C
      [50, 57, 62, 66, 69, 66, 62, 57]  // D
    ],
    gain: 0.068
  },
  sax: {
    tempo: 0.42,
    wave: 'sawtooth',
    filter: 1120,
    chords: [
      [53, 57, 60, 64, 67, 65, 64, 60], // Fmaj7
      [50, 57, 60, 62, 65, 62, 60, 57], // Dm7
      [55, 58, 62, 65, 69, 67, 65, 62], // Gm7
      [48, 55, 58, 62, 64, 62, 58, 55]  // C9
    ],
    gain: 0.072
  },
  keys: {
    tempo: 0.36,
    wave: 'sine',
    filter: 1900,
    chords: [
      [52, 59, 63, 66, 68, 66, 63, 59], // Emaj9
      [49, 56, 61, 64, 68, 64, 61, 56], // C#m7
      [45, 52, 56, 59, 64, 59, 56, 52], // Amaj7
      [47, 54, 59, 63, 66, 63, 59, 54]  // Badd9
    ],
    gain: 0.115
  },
  lofi: {
    tempo: 0.46,
    wave: 'sine',
    filter: 1200,
    chords: [
      [48, 55, 59, 62, 64, 62, 59, 55], // Cmaj9
      [45, 52, 55, 59, 60, 59, 55, 52], // Am9
      [41, 48, 52, 55, 57, 55, 52, 48], // Fmaj9
      [43, 50, 53, 57, 59, 57, 53, 50]  // G13
    ],
    gain: 0.095,
    pad: true
  },
  jazz: {
    tempo: 0.38,
    wave: 'triangle',
    filter: 1450,
    chords: [
      [46, 53, 58, 62, 65, 62, 58, 53], // Bbmaj7
      [43, 50, 53, 58, 62, 58, 53, 50], // Gm7
      [48, 55, 58, 62, 65, 62, 58, 55], // Cm9
      [41, 48, 51, 57, 60, 57, 51, 48]  // F13
    ],
    gain: 0.09,
    pad: true
  },
  acoustic: {
    tempo: 0.34,
    wave: 'triangle',
    filter: 1700,
    chords: [
      [48, 55, 60, 64, 67, 64, 60, 55],
      [43, 50, 55, 59, 62, 59, 55, 50],
      [45, 52, 57, 60, 64, 60, 57, 52],
      [41, 48, 53, 57, 60, 57, 53, 48]
    ],
    gain: 0.095
  }
};

const midiHz = m => 440 * Math.pow(2, (m - 69) / 12);

let busAudio = null;
let musicBus = null;
let chatterBus = null;
let chatterSource = null;
let paDucked = false;
let stepIndex = 0;
let stepClock = 0;
let activeTargetGain = 0;

onPAState(active => {
  paDucked = active;
  applyDuck();
});

function ensureBuses() {
  const g = soundGraph();
  if (!g) return null;
  if (busAudio !== g.audio || !musicBus) {
    busAudio = g.audio;
    musicBus = g.audio.createGain();
    musicBus.gain.value = 0;
    musicBus.connect(g.masterGain);
    chatterBus = g.audio.createGain();
    chatterBus.gain.value = 0.28;
    chatterBus.connect(g.masterGain);
  }
  return g;
}

function applyDuck() {
  if (!busAudio || busAudio.state === 'closed' || !musicBus) return;
  const now = busAudio.currentTime;
  const factor = paDucked ? 0.28 : 1;
  musicBus.gain.setTargetAtTime(activeTargetGain * factor, now, 0.08);
  if (chatterBus) chatterBus.gain.setTargetAtTime(paDucked ? 0.06 : 0.28, now, 0.06);
}

function triggerNote(audio, dest, freq, dur, wave, filterHz, vol, softAttack = false) {
  const now = audio.currentTime;
  const osc = audio.createOscillator();
  const filt = audio.createBiquadFilter();
  const env = audio.createGain();
  osc.type = wave;
  osc.frequency.setValueAtTime(freq, now);
  filt.type = 'lowpass';
  filt.frequency.setValueAtTime(filterHz, now);
  filt.Q.value = 1.1;

  const atk = softAttack ? 0.08 : 0.014;
  env.gain.setValueAtTime(0.0001, now);
  env.gain.linearRampToValueAtTime(vol, now + atk);
  env.gain.exponentialRampToValueAtTime(0.0001, now + dur);

  osc.connect(filt);
  filt.connect(env);
  env.connect(dest);
  osc.start(now);
  osc.stop(now + dur + 0.04);
}

export function updateTubeAudio(dt, { active, channel, buskerStyle, buskerProximity }) {
  if (!active || channel === 'quiet') {
    activeTargetGain = 0;
    applyDuck();
    return;
  }
  let style = null;
  let volume = 0;
  if (channel === 'live') {
    if (buskerStyle && buskerProximity > 0.04) {
      style = buskerStyle;
      volume = 0.85 * buskerProximity;
    }
  } else if (PATTERNS[channel]) {
    style = channel;
    volume = 0.65;
  }
  activeTargetGain = volume;
  const g = ensureBuses();
  if (!g || !style || volume <= 0.01) {
    applyDuck();
    return;
  }
  applyDuck();
  const pat = PATTERNS[style] || PATTERNS.guitar;
  stepClock += Math.min(0.1, dt);
  if (stepClock < pat.tempo) return;
  stepClock -= pat.tempo;

  const chordIdx = Math.floor(stepIndex / 8) % pat.chords.length;
  const noteIdx = stepIndex % 8;
  const chord = pat.chords[chordIdx];
  const midi = chord[noteIdx];
  const soft = style === 'violin' || style === 'sax';
  triggerNote(g.audio, musicBus, midiHz(midi), pat.tempo * (soft ? 2.1 : 1.75),
    pat.wave, pat.filter, pat.gain, soft);

  // Add warm root harmony on beat 0 and beat 4 for fuller live timbre.
  if (noteIdx === 0 || (pat.pad && noteIdx === 4)) {
    triggerNote(g.audio, musicBus, midiHz(chord[0] - 12), pat.tempo * 3.8,
      'sine', 520, pat.gain * 0.72, true);
  }
  stepIndex++;
}

export function playBuskerTip() {
  const g = ensureBuses();
  if (!g) return;
  const now = g.audio.currentTime;
  // Bright coin clink + grateful major-9th busker chord flourish.
  for (const [delay, hz, vol] of [[0, 2650, 0.055], [0.055, 3420, 0.045], [0.14, 587.3, 0.08], [0.21, 739.9, 0.08], [0.28, 880, 0.085], [0.36, 1174.6, 0.09]]) {
    const osc = g.audio.createOscillator();
    const env = g.audio.createGain();
    osc.type = delay < 0.1 ? 'sine' : 'triangle';
    osc.frequency.setValueAtTime(hz, now + delay);
    env.gain.setValueAtTime(0.0001, now + delay);
    env.gain.linearRampToValueAtTime(vol, now + delay + 0.01);
    env.gain.exponentialRampToValueAtTime(0.0001, now + delay + (delay < 0.1 ? 0.12 : 0.45));
    osc.connect(env).connect(g.masterGain);
    osc.start(now + delay);
    osc.stop(now + delay + 0.5);
  }
}

export async function playChatterClip(clipId) {
  if (!clipId || paDucked) return false;
  const g = ensureBuses();
  if (!g) return false;
  stopChatter();
  const url = `assets/audio/tube/${clipId}.mp3`;
  let buffer = g.buffers.get(url);
  if (!buffer) {
    buffer = await g.loadBuffer(url);
    if (!buffer) return false;
    g.buffers.set(url, buffer);
  }
  if (!busAudio || busAudio !== g.audio || busAudio.state === 'closed' || paDucked) return false;
  try {
    const src = g.audio.createBufferSource();
    src.buffer = buffer;
    src.connect(chatterBus);
    chatterSource = src;
    src.onended = () => { if (chatterSource === src) chatterSource = null; };
    src.start(g.audio.currentTime + 0.02);
    return true;
  } catch {
    return false;
  }
}

export function stopChatter() {
  if (!chatterSource) return;
  try { chatterSource.stop(); } catch {}
  chatterSource = null;
}

export function silenceTubeAudio() {
  activeTargetGain = 0;
  stopChatter();
  applyDuck();
}
