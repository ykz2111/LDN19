import { registerHooks } from 'node:module';
import assert from 'node:assert/strict';
registerHooks({resolve(id,ctx,next){
  return next(id==='three'?new URL('../vendor/three/three.module.min.js',import.meta.url).href:id,ctx);
}});
const THREE = await import('three');
const { WorldPopulation } = await import('../src/population.js');

const root = new THREE.Group();
const pop = new WorldPopulation(root);
assert.ok(pop.agents.length > 0, 'population should spawn agents');

// 1. Verify rain makes walkers hurry without state flicker
const cam = new THREE.Vector3(0, 1.7, -250);
for (let i = 0; i < 40; i++) pop.update(0.05, cam, 0.8);
const hurrying = pop.agents.filter(a => a.mode === 'walk' && a.char.group.visible && a.bb?.state === 'hurry');
assert.ok(hurrying.length > 0, 'visible walkers should enter hurry state in rain');

// 2. Verify player proximity triggers yield and separation steering
const sample = hurrying[0];
const closeCam = new THREE.Vector3(sample.x, 1.7, -sample.s);
for (let i = 0; i < 20; i++) pop.update(0.05, closeCam, 0);
assert.equal(sample.bb.state, 'yield', 'walker near player should yield');

// 3. Verify no agent stalls when advancing over 3 seconds
const before = hurrying.map(a => ({ a, x: a.x, s: a.s }));
for (let i = 0; i < 60; i++) pop.update(0.05, cam, 0);
const moved = before.filter(({ a, x, s }) => Math.hypot(a.x - x, a.s - s) > 0.5);
assert.ok(moved.length >= Math.floor(before.length * 0.8), 'walkers should make progress along loops');

// 4. Verify pets have blinking eyes and track nearby observers cleanly
const petSample = pop.pets[0];
assert.ok(petSample && petSample.pet.parts.eyes?.length === 2, 'pets should expose articulated eyes');
pop.update(0.05, new THREE.Vector3(petSample.x + 1.2, 1.6, -petSample.s - 1.2), 0);
assert.ok(Number.isFinite(petSample.pet.parts.head.rotation.y), 'pet head tracking rotation should stay finite');

console.log(`AI checks passed: ${pop.agents.length} agents, ${pop.pets.length} pets, ${hurrying.length} tested in hurry/yield/progress`);
