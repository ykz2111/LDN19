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
  for (const id of ['northwick','regent','cavendish','paddington','heathrow-central','heathrow-t4','heathrow-t5','south-kensington','hammersmith','harrow','southall','northwick']) {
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

test('precinct lamp posts register inverse-square lanterns in world space', () => {
  const zones = buildPrecincts();
  for (const id of ['harrow', 'southall', 'northwick']) {
    const place = zones.show(id);
    assert.ok(place.lamps.length > 0, id + ' missing street lanterns');
    const { x: ox, s: os } = place.origin;
    for (const lamp of place.lamps) {
      const reach = Math.hypot(lamp.x - ox, lamp.s - os);
      assert.ok(reach > 1 && reach < 220, id + ' lamp ' + reach);
      assert.ok(lamp.y > 3 && lamp.range > 10 && lamp.power > 20, id + ' lamp energy');
    }
  }
  zones.show(null);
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

test('west rides use district landings and return stands that can be reached on foot',async()=>{
  const {westArrival,returnRide}=await import('../src/precinctPlan.js');
  const zones=buildPrecincts();
  for(const area of [0,1]) {
    const walk=westArrival(area,-1);
    assert.equal(westArrival(area,0),walk);
    const place=zones.show(walk.precinct);
    for(const mode of [1,2]) {
      const pin=westArrival(area,mode);
      assert.ok(place.pins.includes(pin));
      assert.ok(place.route(pin.x,pin.s,walk.x,walk.s).length);
      assert.equal(returnRide(place.id,pin.x,pin.s).id,`west-${area}-${mode+1}`);
    }
  }
  zones.show(null);
});

test('airport kiosks respond only from the screen side and restore shared art',async()=>{
  const {kioskAt,toggleKiosk}=await import('../src/districtInteriors.js');
  const zones=buildPrecincts();
  for(const id of ['heathrow-central','heathrow-t4','heathrow-t5']) {
    const place=zones.show(id);
    for(const p of place.kiosks) {
      assert.equal(place.walkable(p.x,p.s),false);
      assert.equal(kioskAt(place,p.x,p.s+1,Math.PI),undefined);
      assert.equal(kioskAt(place,p.x,p.s-1,Math.PI),undefined);
      assert.equal(kioskAt(place,p.x,p.s-1,0),p);
    }
    const p=place.kiosks[1], home=p.screen.material.map;
    assert.ok(place.route(...place.landing.slice(0,2),p.x,p.s-1.2).length);
    toggleKiosk(p);
    assert.notEqual(home,p.screen.material.map);
    toggleKiosk(p);
    assert.equal(home,p.screen.material.map);
    toggleKiosk(p);
    let freed=0;
    for(const map of [p.home,p.details])map.addEventListener('dispose',()=>freed++);
    zones.show(null);
    assert.equal(freed,2);
  }
});

test('island furniture and end rails block walking while a route to the door stays open',()=>{
  const rail=buildExtraRail(), stop=NORTHWICK_INDEX;
  rail.setActive('metAll',stationS(stop,'metAll'));
  for(const [x,s] of [[-1,20],[0,31],[0,48],[0,84.86]]) assert.ok(rail.blocked(stop,x,s));
  for(const [x,s] of [[-2,20],[1,84],[-1,-74],[0,0]]) {
    const route=rail.approach(stop,x,s,2.5);
    assert.deepEqual(route.at(-1),[0,2.5]);
    for(let i=1;i<route.length;i++) {
      const [u,v]=route[i-1],[a,b]=route[i];
      for(let j=0;j<=200;j++)assert.ok(!rail.blocked(stop,u+(a-u)*j/200,v+(b-v)*j/200));
    }
  }
  rail.setActive(null,0);
});

test('airport tunnel encloses the non-stop T4 bypass and Hammersmith stays open above the tracks',async()=>{
  const {Raycaster,Vector3}=await import('three');
  const {HAMMERSMITH_INDEX,HATTON_CROSS_INDEX,HEATHROW_T4_INDEX}=await import('../src/railPlan.js');
  const rail=buildExtraRail();
  function roof(stop) {
    const s=stationS(stop);
    rail.setActive('piccadilly',s);
    rail.world.updateMatrixWorld(true);
    return new Raycaster(new Vector3(4,1,-s),new Vector3(0,1,0),0,8).intersectObject(rail.world).length;
  }
  assert.equal(roof(HAMMERSMITH_INDEX),0);
  assert.ok(roof(HATTON_CROSS_INDEX));
  assert.ok(roof(HEATHROW_T4_INDEX));
  rail.setActive(null,0);
});

test('Paddington protects occupied and empty tracks while keeping all five platforms accessible',()=>{
  const zones=buildPrecincts(), hall=zones.show('paddington');
  for(const x of [-20,-7,7,20]) for(const s of [59,70,94]) assert.equal(hall.walkable(x,s),false);
  for(const x of [-24,-13,0,13,24]) assert.deepEqual(hall.route(0,30,x,91).at(-1),[x,91]);
  zones.show(null);
});

