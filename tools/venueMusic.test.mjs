import assert from 'node:assert/strict';
import { test } from 'node:test';
import { registerHooks } from 'node:module';

registerHooks({ resolve(id, ctx, next) {
  return next(id === 'three' ? new URL('../vendor/three/three.module.min.js', import.meta.url).href : id, ctx);
} });

const {
  venueMusicPlace, speakerGain, nearestSpeakerGain, roomSpeakerWorld, VENUE_VIDEO
} = await import('../src/venueMusic.js');

test('the linked album is the only venue track', () => {
  assert.equal(VENUE_VIDEO, 'QKVjwfbwZzs');
});

test('venue music is limited to receptions, shops and malls', () => {
  assert.equal(venueMusicPlace({ roomId: 'felda' }).id, 'felda');
  assert.equal(venueMusicPlace({ roomId: 'scape' }).kind, 'room');
  assert.equal(venueMusicPlace({ roomId: 'raffles' }).id, 'raffles');
  assert.equal(venueMusicPlace({ roomId: 'boxpark' }).id, 'boxpark');
  assert.equal(venueMusicPlace({ roomId: 'lidl' }).id, 'lidl');
  assert.equal(venueMusicPlace({ roomId: 'outlet-wagamama', spec: { outlet: true } }).id, 'outlet-wagamama');
  assert.equal(venueMusicPlace({ street: 'London Designer Outlet' }).id, 'outlet-street');
  assert.equal(venueMusicPlace({ mall: true }).id, 'wharf-mall');
  assert.equal(venueMusicPlace({ roomId: 'felda-bronze-studio', spec: { suite: true } }), null);
  assert.equal(venueMusicPlace({ roomId: 'raffles', inCourtyard: true }), null);
  assert.equal(venueMusicPlace({ roomId: 'greenwich' }), null);
  assert.equal(venueMusicPlace({ roomId: 'felda', tubeMode: 'platform' }), null);
  assert.equal(venueMusicPlace({ street: 'Olympic Way' }), null);
});

test('speaker level falls off like a room radio and follows the room frame', () => {
  assert.equal(speakerGain(1), 1);
  assert.equal(speakerGain(20), 0);
  assert.ok(speakerGain(8) < speakerGain(3));
  const listener = { x: 0, y: 1.6, z: -4 };
  const near = nearestSpeakerGain(listener, [{ x: 0, y: 2.4, z: -4 }]);
  const far = nearestSpeakerGain(listener, [{ x: 30, y: 2.4, z: -4 }]);
  assert.equal(near, 1);
  assert.equal(far, 0);
  const world = roomSpeakerWorld({ x: 10, z: -20 }, 0, 0, { x: 2, y: 3, s: 4 });
  assert.equal(world.x, 12);
  assert.equal(world.y, 3);
  assert.equal(world.z, -24);
});
