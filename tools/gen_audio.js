// Generates short placeholder WAV files for every real-world sound in the game.
// Replace these with real recordings later; the file names and layout are the
// contract that src/sounds.js reads.
import * as fs from 'fs';

const SR = 44100;
const dir = 'assets/audio';
fs.mkdirSync(dir, { recursive: true });

function writeWav(path, samples) {
  const len = samples.length;
  const buffer = Buffer.alloc(44 + len * 2);
  buffer.write('RIFF', 0);
  buffer.writeUInt32LE(36 + len * 2, 4);
  buffer.write('WAVE', 8);
  buffer.write('fmt ', 12);
  buffer.writeUInt32LE(16, 16);
  buffer.writeUInt16LE(1, 20);
  buffer.writeUInt16LE(1, 22);
  buffer.writeUInt32LE(SR, 24);
  buffer.writeUInt32LE(SR * 2, 28);
  buffer.writeUInt16LE(2, 32);
  buffer.writeUInt16LE(16, 34);
  buffer.write('data', 36);
  buffer.writeUInt32LE(len * 2, 40);
  for (let i = 0; i < len; i++) {
    let s = samples[i];
    if (s > 1) s = 1;
    if (s < -1) s = -1;
    buffer.writeInt16LE(Math.round(s * 32767), 44 + i * 2);
  }
  fs.writeFileSync(path, buffer);
  console.log('wrote', path, `(${Math.round(len / SR * 100) / 1000}s)`);
}

function tone(freq, dur, env = { attack: 0.01, decay: 0.2, sustain: 0, release: 0.1 }) {
  const n = Math.floor(SR * dur);
  const out = new Float32Array(n);
  let phase = 0;
  const phaseStep = (freq / SR) * 2 * Math.PI;
  const { attack, decay, sustain, release } = env;
  const total = n / SR;
  for (let i = 0; i < n; i++) {
    let amp = Math.sin(phase);
    phase += phaseStep;
    const t = i / SR;
    let e = 0;
    if (t < attack) e = t / attack;
    else if (t < attack + decay) e = 1 - (1 - sustain) * ((t - attack) / decay);
    else if (t < total - release) e = sustain;
    else e = sustain * Math.max(0, 1 - (t - (total - release)) / release);
    out[i] = amp * e * 0.3;
  }
  return out;
}

function noise(dur, env = { attack: 0.02, decay: 0.15, sustain: 0, release: 0.08 }) {
  const n = Math.floor(SR * dur);
  const out = new Float32Array(n);
  const { attack, decay, sustain, release } = env;
  const total = n / SR;
  for (let i = 0; i < n; i++) {
    const t = i / SR;
    let e = 0;
    if (t < attack) e = t / attack;
    else if (t < attack + decay) e = 1 - (1 - sustain) * ((t - attack) / decay);
    else if (t < total - release) e = sustain;
    else e = sustain * Math.max(0, 1 - (t - (total - release)) / release);
    out[i] = (Math.random() * 2 - 1) * e * 0.25;
  }
  return out;
}

function chirp(f0, f1, dur, env = { attack: 0.15, decay: 0.6, sustain: 0, release: 0.3 }) {
  const n = Math.floor(SR * dur);
  const out = new Float32Array(n);
  let phase = 0;
  const total = n / SR;
  for (let i = 0; i < n; i++) {
    const t = i / SR;
    const k = Math.pow(f1 / f0, t / total);
    const freq = f0 * k;
    const phaseStep = (freq / SR) * 2 * Math.PI;
    let amp = Math.sin(phase);
    phase += phaseStep;
    let e = 0;
    if (t < env.attack) e = t / env.attack;
    else if (t < env.attack + env.decay) e = 1 - (1 - env.sustain) * ((t - env.attack) / env.decay);
    else if (t < total - env.release) e = env.sustain;
    else e = env.sustain * Math.max(0, 1 - (t - (total - env.release)) / env.release);
    out[i] = amp * e * 0.3;
  }
  return out;
}

const short = 0.45;

// UI
writeWav(`${dir}/click.wav`, tone(900, 0.12, { attack: 0.003, decay: 0.06, sustain: 0, release: 0.03 }));
writeWav(`${dir}/deny.wav`, noise(0.25, { attack: 0.01, decay: 0.12, sustain: 0, release: 0.08 }));

// Doors
writeWav(`${dir}/doorOpen.wav`, tone(420, short, { attack: 0.005, decay: 0.18, sustain: 0, release: 0.12 }));
writeWav(`${dir}/doorClose.wav`, tone(300, short, { attack: 0.01, decay: 0.22, sustain: 0, release: 0.15 }));

// Footsteps (low thuds)
writeWav(`${dir}/footstepWalk.wav`, tone(80, 0.14, { attack: 0.006, decay: 0.08, sustain: 0, release: 0.04 }));
writeWav(`${dir}/footstepRun.wav`, tone(100, 0.12, { attack: 0.005, decay: 0.07, sustain: 0, release: 0.03 }));

// Mount / dismount
writeWav(`${dir}/mount.wav`, tone(220, short, { attack: 0.01, decay: 0.2, sustain: 0, release: 0.12 }));
writeWav(`${dir}/dismount.wav`, tone(160, short, { attack: 0.01, decay: 0.18, sustain: 0, release: 0.14 }));

// Teleport: rising swell
writeWav(`${dir}/teleport.wav`, chirp(320, 900, 0.9, { attack: 0.15, decay: 0.6, sustain: 0.35, release: 0.5 }));

// Sleep / wake
writeWav(`${dir}/sleep.wav`, tone(180, 1.2, { attack: 0.4, decay: 0.6, sustain: 0.4, release: 0.8 }));
writeWav(`${dir}/wake.wav`, tone(330, 1.0, { attack: 0.06, decay: 0.5, sustain: 0, release: 0.6 }));

// Complete: ascending arpeggio (3 quick notes)
{
  const n = Math.floor(SR * 0.8);
  const out = new Float32Array(n);
  const notes = [520, 660, 880];
  const noteDur = 0.8 / notes.length;
  for (let i = 0; i < n; i++) {
    const t = i / SR;
    const note = Math.min(notes.length - 1, Math.floor(t / noteDur));
    const freq = notes[note];
    const nt = t - note * noteDur;
    let phase = (i % Math.floor(SR / freq)) * (freq / SR) * 2 * Math.PI;
    let amp = Math.sin(phase);
    phase += (freq / SR) * 2 * Math.PI;
    const e = Math.min(1, nt / 0.05) * Math.max(0, 1 - nt / 0.22);
    out[i] = amp * e * 0.3;
  }
  writeWav(`${dir}/complete.wav`, out);
}

// Weather shimmer
writeWav(`${dir}/weather.wav`, tone(880, 1.0, { attack: 0.1, decay: 0.7, sustain: 0, release: 0.6 }));

// Evening swell
{
  const n = Math.floor(SR * 1.6);
  const out = new Float32Array(n);
  let phase = 0;
  for (let i = 0; i < n; i++) {
    const t = i / SR;
    let amp = Math.sin(phase);
    phase += (200 / SR) * 2 * Math.PI;
    const e = Math.min(1, t / 0.5) * Math.max(0, 1 - (t - 0.6) / 1.0);
    out[i] = amp * e * 0.2;
  }
  writeWav(`${dir}/evening.wav`, out);
}

// Ambient beds (looped, stereo-ish mono bed)

// Street: distant city hum + light traffic rumble
{
  const n = Math.floor(SR * 6);
  const out = new Float32Array(n);
  let phase = 0;
  for (let i = 0; i < n; i++) {
    const t = i / SR;
    // Low drone
    let phaseStep = (110 / SR) * 2 * Math.PI;
    let amp = Math.sin(phase);
    phase += phaseStep;
    // Slow amplitude flutter
    const flutter = 0.5 + 0.5 * Math.sin(t * 0.7);
    // Traffic rumble bursts
    const rumble = Math.sin(t * 3) * Math.exp(-Math.pow((t % 4) - 2, 2) / 0.5) * 0.15;
    out[i] = (amp * 0.12 + rumble) * flutter * 0.5;
  }
  writeWav(`${dir}/ambient-street.wav`, out);
}

// Station: echoey train station ambience
{
  const n = Math.floor(SR * 6);
  const out = new Float32Array(n);
  let p1 = 0, p2 = 0;
  for (let i = 0; i < n; i++) {
    const t = i / SR;
    p1 += (55 / SR) * 2 * Math.PI;
    p2 += (110 / SR) * 2 * Math.PI;
    let drone = (Math.sin(p1) * 0.1 + Math.sin(p2) * 0.05);
    const echo = Math.sin(t * 2.3) * Math.exp(-Math.pow((t % 5) - 2.5, 2) / 1.0) * 0.08;
    const hiss = (Math.random() * 2 - 1) * 0.02;
    out[i] = (drone + echo + hiss) * 0.5;
  }
  writeWav(`${dir}/ambient-station.wav`, out);
}

// Platform: subway platform ambience
{
  const n = Math.floor(SR * 6);
  const out = new Float32Array(n);
  let p = 0;
  for (let i = 0; i < n; i++) {
    const t = i / SR;
    p += (80 / SR) * 2 * Math.PI;
    let rumble = Math.sin(p) * 0.15;
    const train = Math.sin(t * 1.1) * Math.exp(-Math.pow((t % 8) - 4, 2) / 2.0) * 0.12;
    const hiss = (Math.random() * 2 - 1) * 0.03;
    out[i] = (rumble + train + hiss) * 0.5;
  }
  writeWav(`${dir}/ambient-platform.wav`, out);
}

// Train: train interior rumble + clickety-clack
{
  const n = Math.floor(SR * 6);
  const out = new Float32Array(n);
  let p = 0;
  for (let i = 0; i < n; i++) {
    const t = i / SR;
    p += (130 / SR) * 2 * Math.PI;
    let drone = Math.sin(p) * 0.18;
    const clack = Math.sin(t * 4.4) * Math.exp(-Math.pow((t % 0.45) - 0.22, 2) / 0.02) * 0.1;
    const hiss = (Math.random() * 2 - 1) * 0.025;
    out[i] = (drone + clack + hiss) * 0.5;
  }
  writeWav(`${dir}/ambient-train.wav`, out);
}

// Lobby: quiet indoor room tone, distant murmur
{
  const n = Math.floor(SR * 6);
  const out = new Float32Array(n);
  let p = 0;
  for (let i = 0; i < n; i++) {
    const t = i / SR;
    p += (220 / SR) * 2 * Math.PI;
    let tone = Math.sin(p) * 0.06;
    const murmur = (Math.random() * 2 - 1) * 0.015 * (0.5 + 0.5 * Math.sin(t * 0.5));
    const hiss = (Math.random() * 2 - 1) * 0.01;
    out[i] = (tone + murmur + hiss) * 0.5;
  }
  writeWav(`${dir}/ambient-lobby.wav`, out);
}

// Courtyard: light breeze, distant birds
{
  const n = Math.floor(SR * 6);
  const out = new Float32Array(n);
  let p = 0;
  for (let i = 0; i < n; i++) {
    const t = i / SR;
    p += (180 / SR) * 2 * Math.PI;
    const wind = (Math.random() * 2 - 1) * 0.03 * (0.5 + 0.5 * Math.sin(t * 0.3));
    const bird = Math.sin(t * 440) * Math.exp(-Math.pow((t % 3) - 1.5, 2) / 0.1) * 0.08;
    let tone = Math.sin(p) * 0.05;
    out[i] = (wind + bird + tone) * 0.5;
  }
  writeWav(`${dir}/ambient-courtyard.wav`, out);
}

// Suite: very quiet room tone
{
  const n = Math.floor(SR * 6);
  const out = new Float32Array(n);
  let p = 0;
  for (let i = 0; i < n; i++) {
    const t = i / SR;
    p += (150 / SR) * 2 * Math.PI;
    let tone = Math.sin(p) * 0.04;
    const hiss = (Math.random() * 2 - 1) * 0.008;
    out[i] = (tone + hiss) * 0.5;
  }
  writeWav(`${dir}/ambient-suite.wav`, out);
}

console.log('done');
