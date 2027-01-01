import {registerHooks} from 'node:module';
import assert from 'node:assert/strict';
import test from 'node:test';
registerHooks({ resolve(id, ctx, next) {
  return next(id === 'three' ? new URL('../vendor/three/three.module.min.js',import.meta.url).href : id,ctx);
}});
// Texture drawing is the only browser dependency. Use real Three buffers, plans,
// collision data, kit flush, scene traversal and disposal events.
const paint = new Proxy({measureText: text => ({width: String(text).length * 12})}, {
  get: (target, key) => target[key] ?? (()=>{})
});
globalThis.document = {createElement:()=>({getContext:()=>paint})};
const { buildPrecincts } = await import('../src/expansionPrecincts.js');
const { buildExtraRail } = await import('../src/expansionRail.js');
const { stationS, NORTHWICK_INDEX, METALL_BAKER_INDEX, stationExit } = await import('../src/railPlan.js');
const { destinations } = await import('../src/precinctPlan.js');

test('all district pins route from a walkable station landing; repeated trips release their signs and batches', () => {
  const zones = buildPrecincts();
  assert.equal(zones.world.children.length,0);
  for (const id of ['northwick','regent','cavendish','paddington','heathrow-central','heathrow-t4','heathrow-t5','south-kensington','hammersmith','northwick']) {
    const place = zones.show(id);
    const [x,s] = place.landing;
    assert.ok(place.walkable(x,s),id+' landing');
    const pins = destinations.filter(p=>p.precinct===id);
    assert.ok(pins.length, id);
    for (const pin of pins) {
      assert.equal(stationExit(pin.stop)?.precinct, id);
      assert.ok(place.walkable(pin.x, pin.s),pin.name);
      const path = place.route(x,s,pin.x,pin.s);
      assert.ok(path.length, pin.name+' disconnected');
      assert.deepEqual(path.at(-1), [pin.x,pin.s]);
      for (let i=1;i<path.length;i++) {
        const [u,v] = path[i-1], [a,b] = path[i];
        const steps = Math.ceil(5*Math.hypot(u-a,v-b));
        for (let j=1;j<=steps;j++) assert.ok(place.walkable(u+(a-u)*j/steps,v+(b-v)*j/steps),pin.name+' crosses solid');
      }
    }
    assert.equal(zones.world.children.length,1);
    let freed = 0, signs = 0;
    const maps = new Set();
    zones.world.traverse(o=>{
      if(o.material?.map) { maps.add(o.material.map); signs++; }
      if(o.isInstancedMesh) o.addEventListener('dispose',()=>freed++);
    });
    let disposed = 0;
    for(const map of maps) map.addEventListener('dispose',()=>disposed++);
    zones.show(null);
    assert.ok(signs>0 && freed>0,id+' missing signs or live batches');
    assert.equal(disposed,maps.size,id);
    assert.equal(zones.world.children.length,0);
  }
});

test('Harrow Hall has a clear linked corridor and stairs without a sideways floor jump',()=>{
  const place = buildPrecincts().show('northwick');
  for(let s=101;s<152;s+=.2) assert.ok(place.walkable(56,s),'link blocked at '+s);
  assert.equal(place.floor(56,101),0);
  assert.equal(place.floor(56,126),3);
  assert.equal(place.floor(56,146),6);
  assert.ok(!place.walkable(53.8,118), 'stair side rail');
  assert.ok(!place.walkable(50,120.2), 'no access through elevated wall');
});

test('Metropolitan city platforms and Northwick Park stream even for shared services',()=>{
  const rail = buildExtraRail();
  assert.equal(rail.world.children.length,0);
  for (const [line,stop,name] of [['metCity',METALL_BAKER_INDEX,'Baker Street'],['metAll',NORTHWICK_INDEX,'Northwick Park']]) {
    rail.setActive(line,stationS(stop,line));
    assert.ok(rail.world.children.some(group=>group.name.includes(name)&&group.visible));
  }
  rail.setActive(null,0);
  assert.equal(rail.world.children.length,0);
});


test('both West End lifts connect to the same levels as the stairs',()=>{
  const zones=buildPrecincts();
  for(const [id,x,s,level] of [['cavendish',8,38.9,3.4],['regent',-24,45.1,-3]]) {
    const place=zones.show(id);
    const lift=place.liftAt(x,s);
    assert.ok(place.walkable(x,s) && place.walkable(lift.toX,lift.toS));
    assert.equal(place.floor(lift.toX,lift.toS),level);
    const back=place.liftAt(lift.toX,lift.toS);
    assert.deepEqual([back.toX,back.toS],[x,s]);
  }
  zones.show(null);
});

test('terminal meeting points stop at the baggage rail, not the belt',()=>{
  const zones=buildPrecincts();
  for(const [id,x,s] of [['heathrow-central',-28,67],['heathrow-central',28,67],['heathrow-t4',0,61],['heathrow-t5',0,74]]) {
    const place=zones.show(id);
    assert.ok(place.walkable(x,s-1));
    assert.ok(!place.walkable(x,s+.3));
    assert.ok(!place.walkable(x,s+2));
  }
  zones.show(null);
});


// Closed glass is a movement constraint, not a permanent break in the map.
for (const [id,x,s] of [['northwick',0,-5.21],['northwick',14,26.21],['northwick',56,100.21],['heathrow-t5',0,18.21]]) {
  test(`${id} entrance at ${s} opens, stays clear and relatches on exit`,()=>{
    const areas=buildPrecincts(), site=areas.show(id);
    assert.ok(site.walkable(x,s));
    const doors=site.doors;
    assert.ok(doors?.blocks(x,s),'missing closed barrier');
    assert.ok(doors.update(0,x,s-1));
    assert.ok(doors.activate());
    for(let i=0;i<45;i++)doors.update(1/60,x,s-1);
    assert.ok(!doors.blocks(x,s));
    for(let i=0;i<60;i++)doors.update(.1,x,s);
    assert.ok(!doors.blocks(x,s),'occupied threshold closed');
    for(let i=0;i<60;i++)doors.update(.1,x,s+3);
    assert.ok(doors.blocks(x,s));
    areas.show(null);
  });
}
