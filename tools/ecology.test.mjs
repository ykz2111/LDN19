import assert from 'node:assert/strict';
import {test} from 'node:test';
import {createEcology, worldEcology} from '../src/ecology.js';

test('autumn settles to its seasonal targets', () => {
  const eco = createEcology('autumn');
  assert.equal(eco.targetSeason, 'autumn');
  assert.ok(eco.state.canopy > 0.6 && eco.state.canopy < 0.72, `canopy ${eco.state.canopy}`);
  assert.ok(eco.state.sap > 0.3 && eco.state.sap < 0.55, `sap ${eco.state.sap}`);
  assert.ok(eco.state.songbirds > 0.3 && eco.state.songbirds < 0.6, `songbirds ${eco.state.songbirds}`);
  assert.equal(eco.state.swallows, 0);
  assert.ok(eco.state.leafFall > 0.5, `leafFall ${eco.state.leafFall}`);
});

test('switching to spring unfurls buds, blossom and songbirds over in-game days', () => {
  const eco = createEcology('autumn');
  eco.setTargetSeason('spring');
  eco.advanceDays(3);
  assert.ok(eco.state.sap > 0.95, `sap ${eco.state.sap}`);
  assert.ok(eco.state.canopy > 0.8, `canopy ${eco.state.canopy}`);
  assert.ok(eco.state.blossom > 0.5, `blossom ${eco.state.blossom}`);
  assert.ok(eco.state.songbirds > 0.9, `songbirds ${eco.state.songbirds}`);
  assert.ok(eco.state.swallows > 0.4, `swallows ${eco.state.swallows}`);
  assert.ok(eco.state.petalFall > 0.5, `petalFall ${eco.state.petalFall}`);
});

test('winter die-back browns out to bare wood and stops leaf fall', () => {
  const eco = createEcology('autumn');
  eco.setTargetSeason('christmas');
  eco.advanceDays(8);
  assert.ok(eco.state.canopy < 0.05, `canopy ${eco.state.canopy}`);
  assert.ok(eco.state.leafFall < 0.01, `leafFall ${eco.state.leafFall}`);
  assert.ok(eco.state.songbirds < 0.2, `songbirds ${eco.state.songbirds}`);
  assert.ok(eco.state.squirrels < 0.2, `squirrels ${eco.state.squirrels}`);
});

test('snow response suppresses songbirds and slows the die-back', () => {
  const eco = createEcology('autumn');
  eco.advanceDays(1);
  const before = eco.state.songbirds;
  eco.advance(150, {snow: true});
  assert.ok(eco.state.songbirds < before * 0.7, `songbirds ${before} -> ${eco.state.songbirds}`);
  assert.ok(eco.state.squirrels < 1, `squirrels ${eco.state.squirrels}`);
});

test('foliage materials track the canopy through registration', () => {
  const eco = createEcology('autumn');
  const mat = {visible: true, alphaTest: 0.26, userData: {}};
  eco.registerFoliageMaterial(mat, {kind: 'leaf', baseAlphaTest: 0.26});
  assert.equal(mat.visible, true);
  assert.ok(mat.alphaTest >= 0.26 && mat.alphaTest <= 0.99, `alphaTest ${mat.alphaTest}`);
  eco.setTargetSeason('christmas');
  eco.advanceDays(8);
  assert.equal(mat.visible, false, 'bare winter wood must hide leaf materials');
});

test('snapshot and restore round-trip the phenology state', () => {
  const eco = createEcology('autumn');
  eco.advanceDays(2);
  const snap = eco.snapshot();
  assert.equal(snap.targetSeason, 'autumn');
  const eco2 = createEcology('autumn');
  eco2.restore(snap);
  assert.ok(Math.abs(eco2.state.canopy - snap.canopy) < 1e-6);
  assert.ok(Math.abs(eco2.state.songbirds - snap.songbirds) < 1e-6);
  assert.equal(eco2.targetSeason, 'autumn');
});

test('worldEcology singleton is settled and advances', () => {
  assert.ok(worldEcology.state);
  assert.ok(typeof worldEcology.advance === 'function');
  worldEcology.advance(0.5, {});
  assert.ok(worldEcology.state.canopy > 0, 'advance keeps state finite');
});

test('canopy converges to every destination season from every starting season', async () => {
  const {SEASON_TARGETS}=await import('../src/ecology.js');
  for(const from of Object.keys(SEASON_TARGETS))for(const to of Object.keys(SEASON_TARGETS)){
    const eco=createEcology(from);
    eco.setTargetSeason(to);
    eco.advanceDays(30);
    assert.ok(Math.abs(eco.state.canopy-SEASON_TARGETS[to].canopy)<.01,
      `${from} -> ${to}: ${eco.state.canopy}`);
  }
});
