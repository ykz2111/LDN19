import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
import test from 'node:test';

registerHooks({ resolve(id, context, next) {
  return next(id === 'three' ? new URL('../vendor/three/three.module.min.js', import.meta.url).href : id, context);
} });

const { BootScene } = await import('../src/scenes/BootScene.js');
const destinations = [
  { id: 'street-station', type: 'street', x: 0, s: 0 },
  { id: 'street-olympic', type: 'street', x: 0, s: 200 }
];

function spawnFixture() {
  const calls = [];
  const scene = {
    destinations,
    walk: { practice: false, elapsed: 0, reset() { this.practice = false; this.elapsed = 0; } },
    world: { setWeather() {} },
    selectSeason() {}, setFestive() {}, weatherLabel() {}, setEvening() {},
    teleportTo(id) { calls.push(['teleport', id]); this.walk.practice = true; return true; },
    choose(mode) { calls.push(['choose', mode]); this.walk.reset(); }
  };
  return { scene, calls };
}

test('a fresh station spawn starts ranked, including after a restored room', () => {
  const fresh = spawnFixture();
  assert.equal(BootScene.prototype.applySpawnChoice.call(fresh.scene, { spawnId: 'street-station' }), true);
  assert.deepEqual(fresh.calls, []);
  assert.equal(fresh.scene.walk.practice, false);

  const restored = spawnFixture();
  restored.scene.walk.practice = true;
  restored.scene.walk.elapsed = 18;
  assert.equal(BootScene.prototype.applySpawnChoice.call(restored.scene, { spawnId: 'street-station' }, true), true);
  assert.deepEqual(restored.calls, [['teleport', 'street-station'], ['choose', 0]]);
  assert.equal(restored.scene.walk.practice, false);
  assert.equal(restored.scene.walk.elapsed, 0);
});

test('a different spawn still enters practice mode', () => {
  const { scene, calls } = spawnFixture();
  assert.equal(BootScene.prototype.applySpawnChoice.call(scene, { spawnId: 'street-olympic' }, true), true);
  assert.deepEqual(calls, [['teleport', 'street-olympic']]);
  assert.equal(scene.walk.practice, true);
});
