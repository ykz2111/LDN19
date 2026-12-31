import test from 'node:test';
import assert from 'node:assert/strict';
import {AdaptiveQuality} from '../src/quality.js';

function sampleWindow(quality, dt) {
  let changed = false;
  for (let i = 0; i < 45; i++) changed = quality.sample(dt) || changed;
  return changed;
}

test('an isolated slow frame-time window does not change render resolution', () => {
  const quality = new AdaptiveQuality(false, 'auto');
  const start = quality.scale;
  sampleWindow(quality, 0.021);
  assert.equal(quality.scale, start);
});

test('sustained slow frame-time windows lower resolution by one measured step', () => {
  const quality = new AdaptiveQuality(false, 'auto');
  const start = quality.scale;
  sampleWindow(quality, 0.021);
  assert.equal(quality.scale, start);
  assert.equal(sampleWindow(quality, 0.021), true);
  assert.equal(quality.scale, start - 0.07);
});

test('a recovered frame-time window cancels a pending downshift', () => {
  const quality = new AdaptiveQuality(false, 'auto');
  const start = quality.scale;
  sampleWindow(quality, 0.021);
  sampleWindow(quality, 0.018);
  sampleWindow(quality, 0.021);
  assert.equal(quality.scale, start);
});
