import assert from 'node:assert/strict';
import {test} from 'node:test';
import {registerHooks} from 'node:module';

registerHooks({resolve(id, ctx, next) {
  return next(id === 'three' ? new URL('../vendor/three/three.module.min.js', import.meta.url).href : id, ctx);
}});

const {cinematicBusPose, createCinematicInterior, CINEMATIC_BUS_SHOT_SECONDS} = await import('../src/cinematicBus.js');
const {westStops} = await import('../src/westTrips.js');

test('cinematic shots are deterministic and cycle through onboard and exterior views', () => {
  const shots = [0, 1, 2, 3].map(index => cinematicBusPose(index * CINEMATIC_BUS_SHOT_SECONDS));
  assert.deepEqual(shots.map(shot => shot.kind), ['onboard', 'onboard', 'exterior', 'onboard']);
  assert.deepEqual(cinematicBusPose(3.25), cinematicBusPose(3.25));
  for (const shot of shots) {
    assert.ok(Number.isFinite(shot.fov) && shot.fov > 0);
    assert.ok(Number.isFinite(shot.position.y) && Number.isFinite(shot.target.z));
  }
});

test('upper-deck interior is batched by material', () => {
  const interior = createCinematicInterior();
  assert.ok(interior.children.length > 0);
  assert.ok(interior.children.every(child => child.isInstancedMesh));
  assert.equal(new Set(interior.children.map(child => child.geometry)).size, 1);
});

test('directory uses published route sequences rather than an invented Heathrow itinerary', () => {
  const cinematic = westStops.find(stop => stop.cinematic);
  assert.ok(cinematic);
  assert.match(cinematic.name, /Route 18/);
  assert.match(cinematic.name, /Euston/);
  assert.doesNotMatch(cinematic.name, /Heathrow/);
  const heathrowBus = westStops.find(stop => stop.area === 1 && stop.mode === 1 && !stop.cinematic);
  assert.match(heathrowBus.name, /482/);
  assert.match(heathrowBus.name, /Southall Broadway/);
});
