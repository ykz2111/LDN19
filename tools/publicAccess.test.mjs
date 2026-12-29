import assert from 'node:assert/strict';
import {test} from 'node:test';
import {registerHooks} from 'node:module';

registerHooks({resolve(id,ctx,next){
  return next(id==='three'?new URL('../vendor/three/three.module.min.js',import.meta.url).href:id,ctx);
}});
const ctx=new Proxy({measureText:()=>({width:50}),createLinearGradient:()=>({addColorStop(){}}),createRadialGradient:()=>({addColorStop(){}})}, {get:(o,k)=>o[k]??(()=>{})});
globalThis.window={matchMedia:()=>({matches:false})};
globalThis.document={createElement:()=>({width:0,height:0,getContext:()=>ctx}),createElementNS:()=>({})};
const THREE=await import('three');
const {Interiors,DOORS}=await import('../src/interiors.js');
const {LEVEL_GROUPS,PUBLIC_ROOMS,levelTargets}=await import('../src/publicAccessPlan.js');
const {buildPublicRoom}=await import('../src/publicRooms.js');
const {buildCampusFront}=await import('../src/westminsterExterior.js');
const {streetAt,streets}=await import('../src/streets.js');
const {blocked}=await import('../src/residences.js');
const {LocalMap}=await import('../src/navigation.js');
const material=new THREE.MeshStandardMaterial();
const surfaces={materials:new Proxy({}, {get:()=>material})};

function manager(){
  const i=new Interiors(new THREE.Scene(),surfaces);
  // Only occupancy animation is omitted: transitions, geometry, floors and collisions are real.
  i.showRoom=room=>{room.group.visible=true;i.elapsed=0;};
  return i;
}

test('every campus lift destination can be reached from M35 and return without losing the street pose',()=>{
  const i=manager();i.enter('westminster',-42,2595,0);
  const pose={...i.streetPose};
  for(const target of LEVEL_GROUPS.campus.stops){
    i.takeLift(target);
    assert(i.walkable(i.x,i.s),`Blocked campus landing: ${target.id}`);
    assert(i.nearLift?.group==='campus',`No lift return at ${target.id}`);
    const choices=levelTargets('campus');
    const ground=choices.find(t=>t.target==='westminster');
    assert.notEqual(i.takeLift(ground),null);
    assert.equal(i.activeId,'westminster');
    assert.equal(i.floorY,0);
    assert.deepEqual(i.streetPose,pose);
  }
  assert.deepEqual(i.leave(),pose);
});

test('5F arrival uses the gallery deck, and the return does not inherit its elevation',()=>{
  const i=manager();i.enter('westminster',-42,2595,0);
  i.takeLift(levelTargets('campus').find(t=>t.id==='campus-5'));
  assert.equal(i.floorY,3.6);
  assert.equal(i.active.floorAt(i.x,i.s,i.floorY),3.6);
  assert.equal(i.cameraPosition().y,3.6);
  i.takeLift(levelTargets('campus').find(t=>t.id==='campus-g'));
  assert.equal(i.cameraPosition().y,0);
});

test('all new public rooms have supported, unblocked entry-to-lift paths',()=>{
  const ray=new THREE.Raycaster(new THREE.Vector3(),new THREE.Vector3(0,-1,0));
  for(const [id,spec] of Object.entries(PUBLIC_ROOMS)){
    const room=buildPublicRoom(id,surfaces,spec);
    const i=manager();i.active=room;i.floorY=0;
    room.group.updateMatrixWorld(true);
    for(let s=1.1;s<=Math.min(spec.depth-2,12);s+=.25){
      assert(i.walkable(0,s),`${id} central accessible aisle blocked at ${s}`);
      ray.ray.origin.set(spec.origin[0],.4,spec.origin[1]-s);
      assert(ray.intersectObject(room.group,true).some(hit=>Math.abs(hit.point.y)<.06),`${id} missing floor at ${s}`);
    }
  }
});

test('Wembley arena and outlet are independent venues, with returnable level access',()=>{
  for(const [group,doorId] of [['arena','wembley-arena'],['outlet','outlet-arcade']]){
    const door=DOORS.find(d=>d.id===doorId);
    assert(door,`Missing street door: ${doorId}`);
    const i=manager();i.enter(doorId,door.x,door.s,0);
    const pose={...i.streetPose};
    for(const target of LEVEL_GROUPS[group].stops){
      i.takeLift(target);
      assert(i.walkable(i.x,i.s),`Blocked ${target.id}`);
      assert.equal(i.nearLift?.group,group);
    }
    assert.deepEqual(i.leave(),pose);
  }
  assert.notEqual(DOORS.find(d=>d.id==='wembley-arena').id,'greenwich');
});

test('public floor choices never leak between unrelated buildings',()=>{
  assert.deepEqual(levelTargets('missing'),[]);
  for(const stop of levelTargets('campus'))assert(!stop.target.startsWith('outlet-'));
  for(const stop of levelTargets('outlet'))assert(!stop.target.startsWith('westminster'));
});


test('mapped routes from Raffles reach both Wembley venues and Quadrant Court without crossing residences',()=>{
  streets({face:()=>({len:10,box(){},label(){}}),flush(){}});
  const origin=DOORS.find(d=>d.id==='raffles');
  for(const id of ['quadrant','wembley-arena','outlet-arcade']){
    const destination=DOORS.find(d=>d.id===id);
    assert(destination);
    const map=Object.assign(Object.create(LocalMap.prototype),{zone:false,player:{},destination:{...destination,name:destination.label},playerMarker:{setAttribute(){}},routePath:{setAttribute(){}},distanceLabel:{},routeLabel:{}});
    map.update(origin.x,origin.s,0,true);
    assert(map.route,`No route to ${id}`);
    const points=map.route.points;
    for(let i=1;i<points.length;i++){
      const a=points[i-1],b=points[i],n=Math.max(1,Math.ceil(4*Math.hypot(b.x-a.x,b.s-a.s)));
      for(let j=0;j<=n;j++){
        const x=a.x+(b.x-a.x)*j/n,s=a.s+(b.s-a.s)*j/n;
        assert(streetAt(x,s)&&!blocked(x,s),`Blocked ${id} approach at ${x}, ${s}`);
      }
    }
  }
});


test('outlet escalators carry a stationary walker up and down with guarded edges',()=>{
  const i=manager();i.enter('outlet-arcade',382.5,666.9,0);
  i.x=8;i.s=12.1;i.floorY=.1*4.45/12;
  for(let n=0;n<1100;n++)i.move(1/60,0,0,0,2.4);
  assert.equal(i.floorY,4.45);
  assert(!i.walkable(9.2,i.s));
  assert.equal(i.nearLift?.target,'outlet-gallery');
  i.takeLift();
  assert.equal(i.activeId,'outlet-gallery');
  i.x=-8;i.s=5;i.takeLift();
  assert.equal(i.activeId,'outlet-arcade');
  for(let n=0;n<1100;n++)i.move(1/60,0,0,0,2.4);
  assert.equal(i.floorY,0);
});



test('cross-station guidance ends at the correct hall door and resumes outside',()=>{
  const map=Object.assign(Object.create(LocalMap.prototype),{zone:false,player:{},playerMarker:{setAttribute(){}},routePath:{setAttribute(){}},distanceLabel:{},routeLabel:{}});
  for(const [start,goal,door] of [[230,'station-bridge','station'],[-17.5,'wembley-arena','station-bridge']]){
    const dest=DOORS.find(d=>d.id===goal);
    map.destination={...dest,name:dest.label};
    map.update(0,start,0,true);
    const entrance=DOORS.find(d=>d.id===door);
    assert.equal(map.route?.points.at(-1).s,entrance.s);
    assert.match(map.routeLabel.textContent,/ticket hall/i);
    map.update(0,start>0?-13.5:0,0,true);
    assert.equal(map.route?.points.at(-1).s,dest.s);
  }
});

test('outlet belts carry riders across the full walkable tread but not beyond the rails',()=>{
  const i=manager();i.enter('outlet-arcade',382.5,666.9,0);
  for(const side of [-1,1]){
    assert.equal(i.active.beltAt(side*8.81,18),side*.7);
    assert.equal(i.active.beltAt(side*9,18),0);
  }
});



test('campus teaching floors contain separate modeled rooms off a clear lift route',()=>{
  const floors=[
    ['westminster-print',['campus-cat-lab','campus-print-room']],
    ['westminster-library',['campus-library-stacks','campus-quiet-study','campus-group-study']],
    ['westminster-food',['campus-cafe','campus-student-common']],
    ['westminster-teaching',['campus-seminar-1','campus-seminar-2','campus-seminar-3']]
  ];
  for(const [id,roomIds] of floors){
    const spec=PUBLIC_ROOMS[id],room=buildPublicRoom(id,surfaces,spec);
    for(const roomId of roomIds){
      const space=room.group.getObjectByName(roomId);
      assert(space?.isGroup,`${id} is missing the modeled ${roomId} room`);
      assert(space.children.some(object=>object.isInstancedMesh&&object.count>0),`${roomId} has no partition geometry`);
    }
    const i=manager();i.active=room;i.floorY=0;
    for(let s=1.1;s<=spec.depth-1;s+=.5)assert(i.walkable(0,s),`${id} lift route blocked at ${s}`);
  }
});



test('M35 upper glazing shares a lightweight transparent Fresnel finish',()=>{
  const group=new THREE.Group();
  buildCampusFront(()=>{},()=>{},group);
  const panes=group.children.filter(object=>object.name==='M35 solar-glass band');
  assert.equal(panes.length,5);
  assert(panes.every(object=>object.material.isShaderMaterial&&object.material.transparent&&!object.material.depthWrite));
  assert(panes.every(object=>object.material===panes[0].material),'Campus panes must reuse one shader material');
});
