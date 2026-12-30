import test from 'node:test';
import assert from 'node:assert/strict';
import { WembleyWalk, walkTime } from '../src/wembleyWalk.js';
import { WallIndex, stickAxes } from '../src/physics.js';

test('walk clock rounds up into the next minute rather than showing 60 seconds', () => {
  assert.equal(walkTime(59.96), '01:00.0');
  assert.equal(walkTime(8.06), '00:08.1');
});

test('clock waits for motion, gates must be visited in order and the stairs use the nearer lane', () => {
  const walk = new WembleyWalk(null);
  walk.advance(10, false, 0, 0);
  assert.equal(walk.elapsed, 0);
  walk.advance(1, true, 0, 626);
  assert.equal(walk.cp, 0);
  walk.advance(29, true, 1, 230);
  walk.advance(1, false, 1, 230);
  assert.deepEqual(walk.splits, [30]);
  assert.equal(walk.target(-1, 565).x, -5.5);
  assert.equal(walk.target(0, 565).x, 5.5);
  walk.advance(1, true, 0, 626);
  assert.equal(walk.cp, 1);
  walk.advance(38, true, -5.5, 575);
  assert.equal(walk.target(-5.5, 600).x, -5.5);
  walk.advance(10, true, -5.5, 624);
  assert.deepEqual(walk.splits, [30, 70, 80]);
  assert.equal(walk.target(0, 0), null);
  walk.advance(3, true, 1, 626);
  assert.equal(walk.elapsed, 80);
});

test('practice travel never replaces a best, reset clears splits, a faster clean finish wins', () => {
  let saved = '[32,72,82]';
  const walk = new WembleyWalk(saved, value => { saved = value; });
  const finish = () => {
    walk.advance(30, true, 0, 231);
    walk.advance(40, true, 5, 575);
    walk.advance(10, true, 6, 625);
  };
  walk.practice = true;
  finish();
  assert.equal(walk.best[2], 82);
  walk.reset();
  assert.equal(walk.elapsed, 0);
  assert.equal(walk.cp, 0);
  assert.equal(walk.practice, false);
  finish();
  assert.equal(walk.newBest, true);
  assert.equal(walk.delta(1), '−2.0 s');
  assert.deepEqual(new WembleyWalk(saved).best, [30, 70, 80]);
  assert.equal(new WembleyWalk('[50,40,90]').best, null);
});

test('near-centre stick jitter is idle, full diagonal stays on the unit circle', () => {
  assert.deepEqual(stickAxes(3, -2, 40), [0, 0]);
  assert.deepEqual(stickAxes(0, 40, 40), [0, 1]);
  const [x, s] = stickAxes(-60, 80, 40);
  assert.ok(Math.abs(x + .6) < 1e-8 && Math.abs(s - .8) < 1e-8);
  assert.ok(stickAxes(0, 8, 40)[1] > 0);
});

test('indexed walls keep strict contact edges, negative cells and vehicle corner overlaps', () => {
  const bounds = [[-18,-16,-7,4], [8,9,16,30], [-1,24,55,56]];
  const walls = new WallIndex(bounds);
  assert.equal(walls.blocks(-16, 0), false);
  assert.equal(walls.blocks(-17, 0), true);
  assert.equal(walls.blocks(7, 15, 1.1, 1.1), true);
  assert.equal(walls.blocks(7, 15, 1, 1), false);
  assert.equal(walls.blocks(24.4, 55.8, .5, .2), true);
  assert.equal(walls.blocks(25, 55, .4, .2), false);
  assert.equal(walls.near(7.5, 20).length, 1);
});


test('a wider vehicle footprint can touch a wall several cells away', () => {
  const walls = new WallIndex([[16, 20, -1, 1]]);
  assert.equal(walls.blocks(7, 0, 9.5, .5), true);
  assert.equal(walls.blocks(7, 0, 9, .5), false);
});
