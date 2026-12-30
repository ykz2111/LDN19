import test from 'node:test';
import assert from 'node:assert/strict';
import {suiteReturn} from '../src/suiteReturn.js';

test('lobby view is world-relative; courtyard yaw is local', () => {
  const lobby={x:1,s:2,rot:.5};
  const view={yaw:0,pitch:.1};
  assert.deepEqual(suiteReturn(lobby,null,view),{x:1,s:2,...view});
  const door={returnPose:{x:3,s:4,yaw:2}};
  assert.deepEqual(suiteReturn(lobby,door,view),{x:3,s:4,yaw:1.5,pitch:-.08});
});
