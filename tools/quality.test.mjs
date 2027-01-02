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


test('loading hitches and transitions cannot combine separated slow windows', () => {
  const q = new AdaptiveQuality(false,'auto');
  const start = q.scale;
  for (let i=0;i<90;i++)q.sample(i%45===0 ? .2 : 1/60);
  assert.equal(q.scale,start);
  q.resetSamples();
  sampleWindow(q,.024);
  q.resetSamples();
  assert.equal(sampleWindow(q,.024),false);
  assert.equal(q.scale,start);
});

test('recovery requires uninterrupted headroom, including on high refresh displays', () => {
  for(const mobile of [false,true]){
    const q = new AdaptiveQuality(mobile,'auto');
    const start=q.scale;
    sampleWindow(q,.05);sampleWindow(q,.05);
    const low=q.scale;
    assert.ok(low<start);
    for(let i=0;i<6;i++)sampleWindow(q,1/120);
    assert.equal(q.scale,low);
    sampleWindow(q,mobile?1/30:.018);
    for(let i=0;i<3;i++)sampleWindow(q,1/60);
    assert.equal(q.scale,low);
    for(let i=0;i<4;i++)sampleWindow(q,1/60);
    assert.ok(q.scale>low);
  }
});

test('sustained very slow play is not mistaken for one loading spike; tiers recover before scale', () => {
  const q=new AdaptiveQuality(true,'performance');
  for(let i=0;i<18;i++)sampleWindow(q,.105);
  assert.equal(q.scale,q.profile.minScale);
  assert.equal(q.profile.level,4);
  for(let i=0;i<7;i++)sampleWindow(q,1/60);
  assert.equal(q.profile.level,3);
  assert.equal(q.scale,q.profile.minScale);
  for(let i=0;i<75;i++)sampleWindow(q,1/60);
  assert.equal(q.profile.level,0);
  assert.equal(q.scale,q.profile.maxScale);
});
