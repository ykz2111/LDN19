import assert from 'node:assert/strict';
import {test} from 'node:test';
import {registerHooks} from 'node:module';

registerHooks({resolve(id, ctx, next) {
  return next(id === 'three' ? new URL('../vendor/three/three.module.min.js', import.meta.url).href : id, ctx);
}});

const {
  BAKER_UNDERPASS, underpassFloor, underpassWalkable, underpassPortalAt, nearBakerUnderpass
} = await import('../src/bakerUnderpass.js');

test('heritage corridor has a level centre and ramped street thresholds', () => {
  assert.equal(underpassFloor(0, 0), -BAKER_UNDERPASS.depth);
  assert.equal(underpassFloor(0, -BAKER_UNDERPASS.length / 2), 0);
  assert.equal(underpassFloor(0, BAKER_UNDERPASS.length / 2), 0);
  assert.ok(underpassFloor(0, -20) < 0);
  assert.equal(underpassFloor(99, 0), null);
});

test('corridor collision keeps the walker inside the passage and portals at both ends', () => {
  assert.equal(underpassWalkable(0, 0), true);
  assert.equal(underpassWalkable(BAKER_UNDERPASS.halfWidth, 0), false);
  assert.equal(underpassPortalAt(0, -27).id, 'baker-main');
  assert.equal(underpassPortalAt(0, 27).id, 'chiltern-subway');
  assert.equal(underpassPortalAt(0, 0), null);
});

test('surface trigger is limited to the researched Chiltern House threshold', () => {
  assert.equal(nearBakerUnderpass(46, 2590), true);
  assert.equal(nearBakerUnderpass(18, 2544), false);
  assert.equal(nearBakerUnderpass(0, 0), false);
});
