import test from 'node:test';
import assert from 'node:assert/strict';
import {
  BOBBY_MOORE_MOSAIC_PALETTE,
  createBobbyMooreMosaic
} from '../src/bobbyMooreBridge.js';

test('Bobby Moore Bridge mosaic is deterministic and uses the full original tile palette', () => {
  const first = createBobbyMooreMosaic(128, 28);
  const second = createBobbyMooreMosaic(128, 28);

  assert.equal(first.columns, 128);
  assert.equal(first.rows, 28);
  assert.equal(first.tiles.length, 128 * 28);
  assert.deepEqual([...first.tiles], [...second.tiles]);
  assert.equal(BOBBY_MOORE_MOSAIC_PALETTE.length, 6);
  assert.deepEqual([...new Set(first.tiles)].sort(), [0, 1, 2, 3, 4, 5]);
});
