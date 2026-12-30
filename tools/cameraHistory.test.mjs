import test from 'node:test';
import assert from 'node:assert/strict';
import {CameraHistory} from '../src/cameraHistory.js';

test('cuts and cover changes reset once between frames',()=>{
  let resets=0;
  const history=new CameraHistory({reset(){resets++;}});
  history.beforeRender({zone:'street',covered:false});
  history.beforeRender({zone:'street',covered:false});
  assert.equal(resets,1);
  history.cut();
  history.cut();
  history.beforeRender({zone:'platform',covered:false});
  assert.equal(resets,2);
  history.beforeRender({zone:'platform',covered:true});
  assert.equal(resets,3);
});


test('changing a reused environment from platform to hall discards history', () => {
  let resets = 0;
  const history = new CameraHistory({reset() { resets++; }});
  const environment = {zone:'platform', covered:false};
  history.beforeRender(environment);
  environment.zone = 'lobby';
  history.beforeRender(environment);
  assert.equal(resets, 2);
});

test('same-zone cuts take effect immediately and rearm after rendering', () => {
  let resets = 0;
  const history = new CameraHistory({reset() { resets++; }});
  const street = {zone:'street', covered:false};
  history.beforeRender(street);
  history.cut();
  history.cut();
  assert.equal(resets, 2);
  history.beforeRender(street);
  history.cut();
  assert.equal(resets, 3);
});

test('a forward-only scene needs no temporal renderer', () => {
  const history = new CameraHistory(null);
  history.cut();
  history.beforeRender({zone:'street', covered:false});
});
