#!/usr/bin/env node
// Audit the actual MP3s rather than trusting generation metadata.
// node tools/audio_check.mjs [--report path/to/measurements.json]
import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { existsSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { registerHooks } from 'node:module';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

registerHooks({ resolve(id, ctx, next) {
  return next(id === 'three' ? new URL('../vendor/three/three.module.min.js', import.meta.url).href : id, ctx);
} });
const root = fileURLToPath(new URL('../', import.meta.url));
// Source WAVs are kept outside Git. A clean checkout can still audit every
// shipped MP3, while a production workspace with masters checks those too.
const hasSourceMasters = existsSync(join(root, 'audio/masters'));
const { SOUNDS, BUS_LEVELS, AMBIENCE_ZONES } = await import('../src/sounds.js');
const { FOOTSTEP_POOLS } = await import('../src/soundPools.js');
const { RADIO_STATIONS } = await import('../src/radio.js');
const { NPC_EXCHANGES, BUSKER_REPLY_BY_STOP } = await import('../src/npcChatter.js');
const { TELEVISION_CHANNELS } = await import('../src/television.js');
const { MUSIC_CHANNELS } = await import('../src/tubeAudio.js');
const { announcement } = await import('../src/announcements.js');
const { serviceIndices } = await import('../src/railPlan.js');
const read = file => JSON.parse(readFileSync(join(root, file), 'utf8'));
const files = (dir, regex) => readdirSync(join(root, dir), { recursive: true }).filter(file => regex.test(file));
const named = (key, from) => assert.ok(Object.hasOwn(SOUNDS, key), `${from}: unknown sound '${key}'`);
const used = new Set();
const assetRoot = 'assets/audio/';
function use(file) {
  assert.match(file, /^assets\/audio\/[\w/-]+\.mp3$/);
  used.add(file.slice(assetRoot.length));
}
for (const [key, cue] of Object.entries(SOUNDS)) {
  assert.ok(cue.bus in BUS_LEVELS, `${key}: unknown bus`);
  assert.equal(cue.kind, 'buffer');
  assert.ok(!('tone' in cue));
  use(cue.src);
}
for (const [zone, cfg] of Object.entries(AMBIENCE_ZONES)) {
  named(cfg.bed, zone);
  for (const spot of cfg.spots) named(spot, zone);
  assert.equal(SOUNDS[cfg.bed].loop, true);
}
for (const [surface, gaits] of Object.entries(FOOTSTEP_POOLS)) {
  for (const [gait, keys] of Object.entries(gaits)) {
    assert.equal(new Set(keys).size, 5);
    for (const key of keys) named(key, `${surface}/${gait}`);
  }
}
for (const station of RADIO_STATIONS) {
  assert.ok(station.tracks.length >= 2, `${station.id}: a station needs at least two tracks`);
  for (const url of [...station.tracks, station.static, ...(station.links || []), station.ident].filter(Boolean)) use(url);
}
for (const exchange of NPC_EXCHANGES) for (const line of exchange.lines) use(line.clip);
for (const channel of TELEVISION_CHANNELS) {
  assert.ok(channel.clips.length >= 2, `${channel.id}: a programme needs multiple clips`);
  for (const clip of channel.clips) use(clip.clip);
}
for (const { key } of Object.values(BUSKER_REPLY_BY_STOP)) named(`buskerReply-${key}`, 'busker');
for (const channel of MUSIC_CHANNELS) if (channel.sound) named(channel.sound, channel.id);
const pa = new Set(['doors', 'gap']);
for (const met of [true, false]) for (const stop of serviceIndices(met)) {
  for (const arriving of [true, false]) for (const clip of announcement(met, stop, arriving)) pa.add(clip);
}
for (const clip of pa) use(`assets/audio/tube/${clip}.mp3`);

const legacyZones = { lobby: 'hall' };
for (const file of files('src', /\.js$/)) {
  const text = readFileSync(join(root, 'src', file), 'utf8');
  const calls = /\b(sound|soundPosition|soundLoop|soundAmbient)\s*\(\s*(?:\[\s*)?(['"])([^'"\n]+)\2/g;
  for (const [, fn, , key] of text.matchAll(calls)) {
    if (fn === 'soundAmbient') assert.ok(Object.hasOwn(AMBIENCE_ZONES, legacyZones[key] || key), `${file}: unknown ambience '${key}'`);
    else named(key, file);
  }
}

const manifest = read('audio/manifests/audio_assets.json').assets;
const rows = new Map(manifest.map(a => [a.file, a]));
assert.equal(rows.size, manifest.length, 'Duplicate manifest rows');
const versions = read('audio/manifests/voices.json').voices;
const voiceIds = new Set(Object.values(versions).map(voice => voice.voice_id));
const knownFiles = files(assetRoot, /\.(wav|ogg|mp3|m4a|flac)$/i);
for (const file of knownFiles) {
  assert.equal(file.split('.').at(-1), 'mp3', `Non-MP3 runtime asset: ${file}`);
  assert.ok(!/^tube\/chatter-/.test(file), `Retired commuter clip: ${file}`);
  assert.ok(rows.has(file), `No manifest entry: ${file}`);
}
for (const file of used) assert.ok(knownFiles.includes(file), `No runtime asset: ${file}`);
const unverified = [];
for (const [file, { source, category }] of rows) {
  assert.ok(knownFiles.includes(file), `Manifest references missing ${file}`);
  switch (source.type) {
    case 'cc0':
      assert.equal(source.license, 'CC0 1.0', file);
      assert.ok(source.author && source.source_url && source.licence_seen && source.download_url, file);
      break;
    case 'elevenlabs':
    case 'elevenlabs-take':
      assert.ok(source.model && (source.prompt || source.text || source.voice_id), file);
      if (source.voice_id) assert.ok(voiceIds.has(source.voice_id), file);
      if (hasSourceMasters && source.source_master) assert.ok(existsSync(join(root, source.source_master)), file);
      break;
    case 'archive':
      assert.equal(category, 'tube-pa', file);
      assert.ok(source.source_url && source.license, file);
      if (source.license === 'unverified') unverified.push(file);
      else assert.ok(source.author && source.license === 'CC BY 3.0', file);
      break;
    case 'macos-say': assert.equal(category, 'tube-pa', file); break;
    default: assert.fail(`${file}: unspecified provenance (${source.type})`);
  }
  if (hasSourceMasters && category !== 'tube-pa') assert.ok(existsSync(join(root, 'audio/masters', file.replace(/\.mp3$/, '.wav'))), `No source master: ${file}`);
}
for (const exchange of NPC_EXCHANGES) {
  const voices = exchange.lines.map(line => {
    const row = rows.get(line.clip.slice(assetRoot.length));
    assert.equal(row?.text, line.text, `${line.clip}: caption must match the transcript`);
    assert.equal(row?.speaker, line.speaker, line.clip);
    return row.source.voice_id;
  });
  assert.equal(new Set(voices).size, exchange.lines.length, `${exchange.id}: each turn uses a distinct voice`);
}
for (const channel of TELEVISION_CHANNELS) for (const clip of channel.clips) {
  const row = rows.get(clip.clip.slice(assetRoot.length));
  assert.ok(row, `${channel.id}: missing transcript entry for ${clip.clip}`);
  assert.equal(row.speaker ?? row.source?.voice_name, clip.speaker, `${clip.clip}: television speaker must match`);
  const transcript = row.text ?? row.source?.text;
  assert.equal(transcript?.replace(/^\[[^\]]+\]\s*/, ''), clip.text, `${clip.clip}: subtitle must match the recording`);
}

function probe(file, loop) {
  const full = join(root, assetRoot, file);
  const ff = (cmd, ...args) => execFileSync(cmd, args, { maxBuffer: 8 * 1024 * 1024 });
  const info = JSON.parse(ff('ffprobe', '-v', 'error', '-show_entries', 'stream=codec_name,channels,sample_rate:format=duration', '-of', 'json', full));
  const stream = info.streams[0], duration = Number(info.format.duration);
  assert.ok(stream?.codec_name === 'mp3' && duration > .02, `${file}: invalid MP3 or duration`);
  const pa = file.startsWith('tube/');
  assert.ok(pa || stream.sample_rate === '44100', `${file}: expected 44.1 kHz`);
  const meter = spawnSync('ffmpeg', ['-hide_banner', '-nostats', '-xerror', '-i', full, '-af', 'ebur128=peak=true:framelog=verbose', '-f', 'null', '-'], { encoding: 'utf8' });
  assert.equal(meter.status, 0, `${file}: decoding failed: ${meter.stderr}`);
  const logs = meter.stderr;
  const lufs = Number([...logs.matchAll(/I:\s*([-\d.]+)\s*LUFS/g)].at(-1)?.[1]);
  const peak = Number([...logs.matchAll(/Peak:\s*([-\d.]+)\s*dBFS/g)].at(-1)?.[1]);
  assert.ok(Number.isFinite(lufs) && Number.isFinite(peak) && peak > -58, `${file}: silent or unmeasurable`);
  if (!pa) assert.ok(peak <= 0, `${file}: clipped true peak (${peak} dBTP)`);
  const result = { file, duration_s: Number(duration.toFixed(3)), sample_rate: Number(stream.sample_rate), channels: stream.channels, integrated_lufs: lufs, true_peak_dbfs: peak };
  if (loop) {
    const pcm = ff('ffmpeg', '-v', 'error', '-i', full, '-ar', '8000', '-f', 'f32le', '-');
    const ch = stream.channels, frames = pcm.length / (4 * ch), window = Math.min(400, Math.floor(frames / 4));
    const value = (frame, i) => pcm.readFloatLE((frame * ch + i) * 4);
    const rms = start => Math.sqrt(Array.from({ length: window * ch }, (_, i) => value(start + Math.floor(i / ch), i % ch) ** 2).reduce((a, b) => a + b, 0) / (window * ch));
    const jump = Math.max(...Array.from({ length: ch }, (_, i) => Math.abs(value(0, i) - value(frames - 1, i))));
    result.seam = { rms_diff_db: +Math.abs(20 * Math.log10(Math.max(1e-8, rms(0)) / Math.max(1e-8, rms(frames - window)))).toFixed(2), sample_jump: +jump.toFixed(5) };
    assert.ok(jump < .09, `${file}: discontinuous loop boundary (${jump.toFixed(5)})`);
  }
  return result;
}

const measurements = knownFiles.sort().map(file => probe(file, rows.get(file).loop === true));
const report = process.argv.indexOf('--report');
if (report >= 0) writeFileSync(process.argv[report + 1], JSON.stringify({ assets: measurements, unverified }, null, 2) + '\n');
console.log(`Audio audit passed: ${measurements.length} MP3s, ${Object.keys(FOOTSTEP_POOLS).length} surfaces, ${RADIO_STATIONS.length} tuner slots, ${NPC_EXCHANGES.length} exchanges.`);
console.log(`Existing PA with unverified distribution permission (${unverified.length}): ${unverified.join(', ')}`);
