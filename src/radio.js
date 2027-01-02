// Building radios share Web Audio and each location remembers its tuning.
import { soundGraph, soundUnlock } from './sounds.js';

const station = (id, label) => {
  const base = `assets/audio/radio/${id}/`;
  return { id, label, tracks: [base + 'music-01.mp3', base + 'music-02.mp3', base + 'music-03.mp3'],
    ident: base + 'ident.mp3', links: [base + 'dj-01.mp3', base + 'dj-02.mp3'], static: base + 'static.mp3' };
};

export const RADIO_STATIONS = [
  station('ldn19', 'LDN19 Student Radio'),
  station('raffles', 'Raffles Classic FM'),
  station('boxpark', 'BOXPARK Radio'),
  station('market', 'Market Radio'),
  station('outlet', 'Designer Outlet Radio'),
  station('travel', 'Wembley Park Travel Radio'),
  {
    // Existing original lounge instrumentals, not the live broadcast.
    id: 'chill', label: 'Chill FM (offline mix)',
    tracks: ['assets/audio/music/tube-lofi.mp3', 'assets/audio/music/tube-acoustic.mp3'],
    static: 'assets/audio/radio/travel/static.mp3',
  },
  { id: 'bbc1', label: 'BBC Radio 1',
    tracks: ['assets/audio/music/busker-keys.mp3', 'assets/audio/music/tube-lofi.mp3'],
    static: 'assets/audio/radio/ldn19/static.mp3' },
  { id: 'bbc4', label: 'BBC Radio 4',
    tracks: ['assets/audio/music/tube-acoustic.mp3', 'assets/audio/music/busker-violin.mp3'],
    static: 'assets/audio/radio/raffles/static.mp3' },
  { id: 'capital', label: 'Capital',
    tracks: ['assets/audio/music/busker-sax.mp3', 'assets/audio/music/tube-jazz.mp3'],
    static: 'assets/audio/radio/boxpark/static.mp3' },
];

const byId = new Map(RADIO_STATIONS.map(s => [s.id, s]));
const defaults = {
  common: 'ldn19', felda: 'ldn19', scape: 'ldn19', raffles: 'raffles',
  boxpark: 'boxpark', market: 'market', station: 'travel', outlet: 'outlet', novotel: 'chill',
};
// The handset borrows the output, never the room's tuner or speaker.
let phoneActive = false, phoneStation = RADIO_STATIONS[0];
export function radioPhoneActive() { return phoneActive; }
export function radioPhone(active) {
  if (phoneActive === !!active) return phoneActive;
  phoneActive = !!active;
  if (phoneActive) soundUnlock();
  if (radioStation()) void tune();
  else stopSession(.08);
  return phoneActive;
}
export function radioPhoneReset() {
  radioPhone(false);
  phoneStation = RADIO_STATIONS[0];
}
export function radioPhoneStation(id) {
  const station = byId.get(id);
  if (!station) return false;
  if (phoneActive && phoneStation === station) return true;
  phoneStation = station;
  phoneActive = true;
  soundUnlock();
  void tune(true);
  return true;
}

export function radioContext({ roomId = null, spec = null, inCourtyard = false,
  tubeMode = 'street', street = '' } = {}) {
  if (tubeMode !== 'street' || inCourtyard) return null;
  if (!roomId) return street === 'London Designer Outlet' ? 'outlet' : null;
  if (spec?.amenity || roomId === 'felda-common' || roomId === 'scape-common') return spec?.raffles ? 'raffles' : 'common';
  if (spec?.suite) return null;
  if (spec?.outlet) return 'outlet';
  return Object.hasOwn(defaults, roomId) ? roomId : null;
}

const selection = new Map();
const tails = new Set();
const SWEEP = .6;
let requested = null, location = null, session = null, speaker = null;

export function radioSpeaker(position) { speaker = position || null; }

function stopSession(fade) {
  const old = session;
  session = null;
  if (!old) return;
  for (const voice of old.voices) voice.stop(fade);
}

function scheduleFor(s) {
  if (!s.ident) return [...s.tracks];
  const links = s.links || [];
  return s.tracks.flatMap((track, i) => i === 0
    ? [track, s.ident]
    : [track, ...(links.length ? [links[(i - 1) % links.length]] : [])]);
}

function track(run, voice) {
  if (!voice) return;
  run.voices.add(voice);
  tails.add(voice);
  void voice.ended.then(() => { run.voices.delete(voice); tails.delete(voice); });
}

async function tune(sweep = false) {
  const selected = radioStation();
  const graph = selected && soundGraph();
  const source = phoneActive ? 'phone' : location;
  if (!graph || (session?.station === selected && session.source === source)) return;
  stopSession(.08);
  const run = session = {
    station: selected, source, speaker: phoneActive ? null : speaker,
    graph, order: scheduleFor(selected), buffers: new Map(),
    voices: new Set(), index: 0, next: Infinity,
  };
  const loading = Promise.all([...new Set(run.order)].map(async url => {
    run.buffers.set(url, await graph.loadBuffer(url));
  }));
  let after = graph.audio.currentTime;
  if (sweep) {
    const buffer = await graph.loadBuffer(selected.static);
    if (session !== run) return;
    const seconds = Math.min(buffer?.duration ?? 0, SWEEP);
    if (seconds > 0) {
      track(run, graph.playBuffer(buffer, {
        bus: 'radio', volume: .52, duration: seconds, playbackRate: seconds / SWEEP, fadeIn: .025, fadeOut: .08,
        position: run.speaker, lowpass: run.speaker ? 4200 : 0,
      }));
      after = graph.audio.currentTime + SWEEP;
    }
  }
  await loading;
  if (session !== run) return;
  // One failed clip must not silence an otherwise playable programme.
  run.order = run.order.filter(url => run.buffers.get(url));
  if (run.order.length) run.next = Math.max(after, graph.audio.currentTime);
}

// A short lookahead puts overlaps on the audio clock instead of on render frames.
export function radioUpdate() {
  const run = session;
  if (!run || run.graph.audio.state !== 'running') return;
  const now = run.graph.audio.currentTime;
  if (run.next > now + .12) return;
  const url = run.order[run.index % run.order.length];
  const buffer = run.buffers.get(url);
  const isMusic = run.station.tracks.includes(url);
  const nextIsMusic = run.station.tracks.includes(run.order[(run.index + 1) % run.order.length]);
  const overlap = Math.min(buffer.duration / 4, isMusic ? .42 : .12, nextIsMusic ? .4 : .12);
  const at = Math.max(now, run.next);
  track(run, run.graph.playBuffer(buffer, {
    bus: 'radio', volume: isMusic ? .46 : .66, at, position: run.speaker, lowpass: run.speaker ? 4800 : 0,
    fadeIn: isMusic ? .4 : .12, fadeOut: overlap,
  }));
  run.index++;
  run.next = at + buffer.duration - overlap;
}

export function radioUnlock() {
  if (soundUnlock()) void tune();
}

export function radioPlayback(context, key = context) {
  if (context === requested && key === location) return;
  requested = context || null;
  location = key || null;
  if (phoneActive) return;
  if (requested) void tune();
  else stopSession(.35);
}

export function radioCycle() {
  const current = radioStation(requested);
  if (!current) return null;
  const next = RADIO_STATIONS[(RADIO_STATIONS.indexOf(current) + 1) % RADIO_STATIONS.length];
  selection.set(location, next.id);
  if (!phoneActive && soundUnlock()) void tune(true);
  return next;
}

export function radioStation(context = phoneActive ? 'phone' : requested) {
  if (context === 'phone') return phoneStation;
  if (!context) return null;
  const key = context === requested ? location : context;
  return byId.get(selection.get(key) || defaults[context]) || null;
}

export function radioCurrentStation() { return session?.station ?? null; }
export function radioStationLabel(context) { return radioStation(context)?.label ?? ''; }
export function radioContextForStation(id) { return Object.keys(defaults).find(key => defaults[key] === id) ?? null; }

export function radioDispose() {
  stopSession(0);
  for (const voice of tails) voice.stop(0);
  tails.clear();
  requested = location = speaker = null;
  phoneActive = false;
  phoneStation = RADIO_STATIONS[0];
  selection.clear();
}
