import test from 'node:test';
import assert from 'node:assert/strict';
import { filterPixel, clockLabel, addPhoto, hitRegion, snakeStart, snakeTurn, snakeStep, snakeInterval } from '../src/phonePlan.js';

test('filtering preserves original and produces grayscale mono', () => {
  assert.deepEqual(filterPixel('Original', 200, 80, 20), [200, 80, 20]);
  const mono = filterPixel('Mono', 200, 80, 20);
  assert.equal(mono[0], mono[1]);
  assert.equal(mono[1], mono[2]);
  assert.notDeepEqual(filterPixel('Warm', 200, 80, 20), [200, 80, 20]);
});

test('fictional clock advances from Monday 11 November 2019', () => {
  assert.equal(clockLabel(0), 'Mon 11 Nov 2019 · 10:09');
  assert.equal(clockLabel(86400), 'Tue 12 Nov 2019 · 10:09');
});

test('roll keeps the newest 24 photos and discards oldest first', () => {
  const initial = Array.from({length: 24}, (_, id) => ({id}));
  const next = addPhoto(initial, {id: 24});
  assert.equal(next.length, 24);
  assert.deepEqual(next.map(photo => photo.id), Array.from({length: 24}, (_, i) => i + 1));
  assert.equal(initial[0].id, 0);
});

test('screen hit regions use screen coordinates and reject gaps', () => {
  const regions = [{x: 20, y: 30, w: 60, h: 40, action: 'camera'}];
  assert.equal(hitRegion(regions, 25, 45)?.action, 'camera');
  assert.equal(hitRegion(regions, 100, 45), null);
});

test('snake rejects reverse, grows on fruit and hits walls', () => {
  let game = snakeStart(() => 0);
  const oldHead = game.body[0];
  assert.equal(snakeTurn(game, 'left').direction, 'right');
  game = {...game, fruit: {x: oldHead.x + 1, y: oldHead.y}};
  const grown = snakeStep(game, () => 0);
  assert.equal(grown.score, 1);
  assert.equal(grown.body.length, game.body.length + 1);
  assert.ok(snakeInterval(8) < snakeInterval(0));
  assert.equal(snakeStep({...game, body: [{x: 20, y: 0}], fruit: {x: 2, y: 2}}).over, true);
});

test('snake collides with its own occupied body but can enter the vacated tail', () => {
  const game = {...snakeStart(), direction: 'right', body: [{x: 4, y: 4}, {x: 4, y: 5}, {x: 5, y: 5}, {x: 5, y: 4}], fruit: {x: 0, y: 0}};
  assert.equal(snakeStep(game).over, false);
  assert.equal(snakeStep({...game, body: [...game.body, {x: 6, y: 4}]}).over, true);
});
