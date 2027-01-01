import * as THREE from 'three';

// The album the visitor asked for:
// https://music.youtube.com/watch?v=QKVjwfbwZzs
// music.youtube.com refuses to be framed, so the same video plays through the
// official YouTube player. Its stream is cross-origin, so the scene cannot
// tap the samples. Level follows the visible speakers with the same linear
// rolloff the room radios use.
export const VENUE_VIDEO = 'QKVjwfbwZzs';
export const VENUE_LABEL = 'YouTube Music · GTA VI album';
const REF = 2.2;
const MAX = 16;

const ROOMS = new Set([
  'felda', 'scape', 'raffles',
  'boxpark', 'market',
  'butlers', 'sainsburys', 'quadrant', 'lidl', 'mcdonalds',
  'outlet-arcade', 'outlet-gallery', 'outlet-dining', 'outlet-cabana',
  'wharf-florist', 'wharf-tailor', 'wharf-cafe'
]);

const worldSpeakers = new Map();
let player = null;
let ready = null;
let wanted = false;
let activeId = null;
let lastVolume = -1;

export function venueMusicPlace({ roomId = null, spec = null, tubeMode = 'street', street = '', mall = false, inCourtyard = false } = {}) {
  if (tubeMode !== 'street' || spec?.suite || inCourtyard) return null;
  if (roomId && (ROOMS.has(roomId) || spec?.outlet)) return { id: roomId, kind: 'room' };
  if (roomId) return null;
  if (street === 'London Designer Outlet') return { id: 'outlet-street', kind: 'world' };
  if (mall) return { id: 'wharf-mall', kind: 'world' };
  return null;
}

export function speakerGain(distance) {
  if (!Number.isFinite(distance) || distance >= MAX) return 0;
  if (distance <= REF) return 1;
  return 1 - (distance - REF) / (MAX - REF);
}

export function nearestSpeakerGain(listener, speakers) {
  let best = 0;
  for (const speaker of speakers || []) {
    const distance = Math.hypot(listener.x - speaker.x, listener.y - speaker.y, listener.z - speaker.z);
    best = Math.max(best, speakerGain(distance));
  }
  return best;
}

export function venueSpeakerLocals(spec = {}) {
  const width = spec.width || 12;
  const depth = spec.depth || 12;
  const y = Math.max(2.35, (spec.height || 3.2) - 0.42);
  const s = Math.min(Math.max(3.2, depth * 0.58), depth - 1.2);
  const x = Math.min(3.2, Math.max(1.4, width * 0.28));
  return [{ x: -x, y, s }, { x, y, s }];
}

export function roomSpeakerWorld(origin, rot, floorY, local) {
  const cos = Math.cos(rot), sin = Math.sin(rot);
  return {
    x: origin.x + local.x * cos - local.s * sin,
    y: floorY + local.y,
    z: origin.z - local.x * sin - local.s * cos
  };
}

export function registerWorldSpeakers(id, speakers) {
  worldSpeakers.set(id, speakers);
}

export function speakersFor(id) {
  return worldSpeakers.get(id) || [];
}

export function mountVenueSpeakers(group, spec) {
  const locals = venueSpeakerLocals(spec);
  const cabinet = new THREE.MeshStandardMaterial({ color: 0x1b2126, roughness: 0.62, metalness: 0.28 });
  const grille = new THREE.MeshStandardMaterial({ color: 0x8d9498, roughness: 0.45, metalness: 0.55 });
  for (const local of locals) {
    const box = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.22, 0.28), cabinet);
    box.position.set(local.x, local.y, -local.s);
    box.name = 'venue-speaker';
    const slots = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.12, 0.02), grille);
    slots.position.set(local.x, local.y, -local.s + 0.15);
    group.add(box, slots);
  }
  group.userData.venueSpeakers = locals;
  return locals;
}

function ensure() {
  if (ready) return ready;
  if (typeof document?.createElement !== 'function' || !document.body) return Promise.resolve(null);
  ready = new Promise(resolve => {
    const mount = document.createElement('div');
    mount.id = 'venue-music-player';
    mount.className = 'venue-music-player';
    document.body.appendChild(mount);
    const start = () => {
      player = new window.YT.Player('venue-music-player', {
        videoId: VENUE_VIDEO,
        playerVars: {
          autoplay: 1, controls: 0, disablekb: 1, fs: 0, modestbranding: 1,
          rel: 0, playsinline: 1, loop: 1, playlist: VENUE_VIDEO
        },
        events: {
          onReady: () => { player.setVolume(0); resolve(player); },
          onError: () => resolve(null)
        }
      });
    };
    window.onYouTubeIframeAPIReady = start;
    if (window.YT?.Player) start();
    else {
      const tag = document.createElement('script');
      tag.src = 'https://www.youtube.com/iframe_api';
      document.head.appendChild(tag);
    }
  });
  return ready;
}

export function venueMusicPlay(id) {
  if (!id) return venueMusicStop();
  if (activeId !== id) lastVolume = -1;
  activeId = id;
  wanted = true;
  void ensure().then(() => { if (wanted) player?.playVideo?.(); });
}

export function venueMusicStop() {
  wanted = false;
  activeId = null;
  lastVolume = -1;
  player?.setVolume?.(0);
  player?.pauseVideo?.();
}

export function venueMusicHear(listener, speakers, { duck = 1, paused = false } = {}) {
  if (!wanted || !listener) return 0;
  if (paused) {
    if (lastVolume !== 0) {
      player?.setVolume?.(0);
      player?.pauseVideo?.();
      lastVolume = 0;
    }
    return 0;
  }
  const gain = nearestSpeakerGain(listener, speakers) * duck;
  const volume = Math.round(Math.max(0, Math.min(1, gain)) * 78);
  if (player?.setVolume && volume !== lastVolume) {
    const rising = volume > 2 && lastVolume <= 2;
    player.setVolume(volume);
    lastVolume = volume;
    if (rising) player.playVideo?.();
  }
  return gain;
}

export function venueMusicUnlock() {
  if (wanted) player?.playVideo?.();
}

export function venueMusicDispose() {
  venueMusicStop();
  player?.destroy?.();
  player = null;
  ready = null;
  document.getElementById?.('venue-music-player')?.remove();
}
