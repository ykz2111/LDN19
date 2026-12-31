// The Tube lounge uses the shared music bus. Station Live is a positional
// performance, not another channel playing at the listener.
import { soundPosition, soundLoop, soundStop, soundUpdate } from './sounds.js';
import { playBuskerReply, stopNpcChatter } from './npcChatter.js';

export const MUSIC_CHANNELS = [
  { id: 'live', label: 'Station Live', desc: 'Live platform buskers & station acoustics', sound: null },
  { id: 'lofi', label: 'Jubilee Lo-Fi', desc: 'Warm Rhodes chords & gentle commuter groove', sound: 'tube-lofi' },
  { id: 'jazz', label: 'London Jazz', desc: 'Walking bass & late-evening piano voicings', sound: 'tube-jazz' },
  { id: 'acoustic', label: 'West End Acoustic', desc: 'Fingerpicked acoustic guitar melodies', sound: 'tube-acoustic' },
  { id: 'ambient', label: 'Thames Ambient', desc: 'Warm synth pads & slow night-travel arpeggio', sound: 'tube-ambient' },
  { id: 'quiet', label: 'Quiet Car', desc: 'No lounge music — rails, traction & announcements', sound: null },
];

const LOOP_ID = 'tubeMusic';
const BUSKER_BY_STYLE = { guitar: 'busker-guitar', violin: 'busker-violin', sax: 'busker-sax', keys: 'busker-keys', handpan: 'busker-handpan', harp: 'busker-harp', beatbox: 'busker-beatbox' };
let activeKey = null;

export function updateTubeAudio(dt, { active, channel, buskerStyle, buskerPosition, buskerProximity }) {
  const live = active && channel === 'live' && buskerPosition && buskerProximity > .025;
  const name = !active ? null : live ? BUSKER_BY_STYLE[buskerStyle] : MUSIC_CHANNELS.find(c => c.id === channel)?.sound;
  const key = name ? live ? `${name}:${buskerPosition.x}:${buskerPosition.z}` : name : null;
  if (key !== activeKey) {
    soundStop(LOOP_ID, .24);
    activeKey = null;
    if (name && soundLoop(name, LOOP_ID, 'music', .01, live ? buskerPosition : null)) activeKey = key;
  }
  if (activeKey) soundUpdate(LOOP_ID, { volume: live ? .32 : .31 });
}

export function playBuskerTip(stop, position) {
  if (!position) return false;
  soundPosition('buskerTipCoin', position.x, -position.z, position.y - .9);
  return playBuskerReply(stop, position);
}

// Compatibility with the old channel module; the unvoiced chatter asset pool was retired.
export async function playChatterClip() { return false; }
export function stopChatter() { stopNpcChatter('tube'); }
export function silenceTubeAudio() {
  activeKey = null;
  soundStop(LOOP_ID, .2);
  stopNpcChatter('tube');
}
