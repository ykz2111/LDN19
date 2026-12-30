import test from 'node:test';
import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
import { groundAt, inStadiumPodium, olympicStepsY, PODIUM_TOP_Y } from '../src/coords.js';
import { streetAt } from '../src/streets.js';

registerHooks({resolve(id, ctx, next) {
  return next(id === 'three' ? new URL('../vendor/three/three.module.min.js', import.meta.url).href : id, ctx);
}});
const { promenadeTextureSize } = await import('../src/textures.js');

test('Bridge Road side paths stop at the raised pavement edge', () => {
  for (const x of [-26.8, 26.8]) {
    assert.equal(streetAt(x, 1.9), 'Bridge Road');
    assert.equal(groundAt(x, 1.9), 5);
    assert.equal(streetAt(x, 2.5), '');
  }
});

test('stadium stairs and the adjoining apron have distinct elevations', () => {
  for (const x of [-5.5, 5.5]) {
    assert.equal(inStadiumPodium(x, 603), false);
    assert.equal(groundAt(x, 603), olympicStepsY(603));
    assert.equal(inStadiumPodium(x, 626), true);
  }
  assert.ok(Math.abs(groundAt(30, 604) - PODIUM_TOP_Y) < .001);
});

test('4K paving is gated to capable cinematic desktops', () => {
  assert.equal(promenadeTextureSize(false, 'cinematic', 4096), 4096);
  assert.equal(promenadeTextureSize(false, 'cinematic', 2048), 1024);
  assert.equal(promenadeTextureSize(false, 'auto', 8192), 1024);
  assert.equal(promenadeTextureSize(true, 'cinematic', 8192), 512);
});
