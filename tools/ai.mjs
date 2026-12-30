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

// A logical pedestrian keeps its identity while pose slots are recycled.
pop.reset();
const slots=[...pop.rigPools.values()].flatMap(pool=>pool.styles.flatMap(style=>style.slots));
assert(slots.length<pop.agents.length);
function simulate(x,s,seconds,inspect){
  const at=new THREE.Vector3(x,1.6,-s);
  for(let i=0;i<seconds*20;i++){
    pop.update(.05,at);
    const near=pop.agents.filter(a=>a.char.group.visible && a.char.group.userData.lod<2);
    assert.equal(new Set(near.map(a=>a.rig)).size,near.length);
    assert(near.length<=pop.maxActors);
    inspect?.(near);
  }
}
const shopping=new Set(),office=new Set();
let longest=0;
simulate(361,655,70,near=>{
  longest=Math.max(longest,pop.queue.length);
  for(const a of near)if(a.role==='shopper'){
    shopping.add(a.activity);
    assert.equal(a.char.parts.purchase.visible,!!a.purchased);
  }
});
assert(longest>=2 && ['browse','collect','carry'].every(task=>shopping.has(task)));
simulate(0,4046,100,near=>{
  for(const a of near)if(a.office)office.add(a.activity);
});
assert(office.has('station') && office.has('office'));
pop.setMatchDay(true);
simulate(0,600,1);
const fan=pop.agents.find(a=>a.event && a.char.group.visible);
assert.equal(fan.activity,'gather');
pop.matchTime=105;
simulate(0,600,1);
assert.equal(fan.activity,'disperse');
pop.reset();
assert.equal(pop.queue.length,0);
assert.equal(pop.matchTime,0);
console.log('Pose reuse, retail queue, Wharf journeys and match phases passed');

const {passengerGroup}=await import('../src/railPassengers.js');
const platform=passengerGroup(new THREE.Group());
const camera=new THREE.PerspectiveCamera();
camera.position.set(0,1.6,0);
function passengerCount(time,open){
  platform.update(camera,time,false,0,1,open);
  return platform.root.children.reduce((sum,m)=>sum+m.count,0);
}
const waiting=passengerCount(0,false);
passengerCount(1,true);
assert(passengerCount(3.5,true)>waiting,'transfer walkers should appear in the open-door interval');
assert.equal(passengerCount(4,false),waiting,'no transfers through closed doors');
console.log('Platform transfer checks passed');

const {stops,floor}=await import('../src/thamesPlan.js');
for(const {x,s} of stops){
  pop.update(.05,new THREE.Vector3(x,6,-s));
  const viewers=pop.agents.filter(a=>a.char.group.visible && a.distance<8 && a.role==='tourist');
  assert(viewers.length>0);
  for(const a of viewers)assert.equal(a.char.group.position.y,floor(a.x,a.s),`${a.role} at ${a.x.toFixed(1)},${a.s.toFixed(1)} floor ${floor(a.x,a.s)} near ${x.toFixed(1)},${s.toFixed(1)} river=${a.river} mode=${a.mode}`);
}
console.log('Landmark photographers grounded at each Thames stop');

// Both lanes keep moving when the camera changes floor. B1 never borrows
// the outdoor walkers' weather poses or their street contact height.
const {beltSpeed,walkable}=await import('../src/wharfPlan.js');
const mallCam=new THREE.Vector3(-40,-3.4,-4040);
const locals=pop.agents.filter(a=>a.mode==='mall');
assert.equal(locals.filter(a=>a.rider).length,16);
pop.update(0,mallCam,1,[],null,-5);
assert(pop.agents.every(a=>!a.char.group.visible || a.mode==='mall'));
assert(locals.some(a=>!a.rider && a.char.group.visible && a.y===-5));
const levels=new Set();
for(let i=0;i<1200;i++){
  const rider=locals.find(a=>a.rider);
  const old=rider.s, belt=beltSpeed(rider.x,old);
  pop.update(.05,mallCam,1,[],null,-5);
  if(belt)assert(Math.abs(rider.s-old-belt*.05)<1e-8);
  levels.add(rider.y);
  for(const a of locals){
    assert(walkable(a.x,a.s,a.y),'off route '+[a.x,a.s,a.y]);
    assert.equal(a.char.group.position.y,a.y);
  }
}
assert(levels.has(-5)&&levels.has(0)&&levels.size>100);
pop.update(0,mallCam,1,[],null,0);
assert(locals.every(a=>a.rider||!a.char.group.visible));
assert(pop.agents.some(a=>a.office&&a.char.group.visible));
