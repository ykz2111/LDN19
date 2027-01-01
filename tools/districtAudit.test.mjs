import assert from 'node:assert/strict';
import {test} from 'node:test';
import {registerHooks} from 'node:module';

// District audit for existing campus, arena, outlet and cinema public routes.
// These checks identify threshold and circulation gaps before any interior is
// extended; see docs/DISTRICT_AUDIT.md for the findings and outstanding tickets.
registerHooks({resolve(id,ctx,next){
  return next(id==='three'?new URL('../vendor/three/three.module.min.js',import.meta.url).href:id,ctx);
}});
const ctx=new Proxy({measureText:()=>({width:50}),createLinearGradient:()=>({addColorStop(){}}),createRadialGradient:()=>({addColorStop(){}})},{get:(o,k)=>o[k]??(()=>{})});
globalThis.window={matchMedia:()=>({matches:false})};
globalThis.document={createElement:()=>({width:0,height:0,getContext:()=>ctx}),createElementNS:()=>({})};
const THREE=await import('three');
const {Interiors,DOORS}=await import('../src/interiors.js');
const {LEVEL_GROUPS,PUBLIC_ROOMS,levelTargets}=await import('../src/publicAccessPlan.js');
const {buildPublicRoom}=await import('../src/publicRooms.js');
const {OUTLET_UNITS,OUTLET_FRONT}=await import('../src/outletPlan.js');
const {WHARF_DOORS,walkable:wharfWalkable}=await import('../src/wharfPlan.js');
const {AVENUE_UNITS,AVENUE_DOOR_X,buildArena}=await import('../src/venue.js');
const material=new THREE.MeshStandardMaterial();
const surfaces={materials:new Proxy({}, {get:()=>material})};

function manager(){
  const i=new Interiors(new THREE.Scene(),surfaces);
  // Occupancy animation is omitted; transitions, geometry, floors and collisions are real.
  i.showRoom=room=>{room.group.visible=true;i.elapsed=0;};
  return i;
}

test('every public room exposes a named entry threshold and clear lift-bank approach',()=>{
  for(const [id,spec] of Object.entries(PUBLIC_ROOMS)){
    const room=buildPublicRoom(id,surfaces,spec);
    assert.equal(room.threshold,true,`${id} has no threshold marker`);
    const mesh=room.group.getObjectByName('entry-threshold');
    assert(mesh?.isMesh&&mesh.userData.threshold===true,`${id} lacks a named entry threshold`);
    assert(Math.abs(mesh.position.x)<1e-6&&mesh.position.z<0,`${id} threshold is outside the entry`);
    const i=manager();i.active=room;i.floorY=0;
    for(let s=0.7;s<=Math.min(4,spec.depth-1);s+=0.2){
      assert(i.walkable(0,s),`${id} lift-bank approach blocked at s=${s}`);
    }
  }
});

test('arena foyer and bowl round-trip through the lift with a lit central aisle',()=>{
  const bowl=buildPublicRoom('wembley-arena-bowl',surfaces,PUBLIC_ROOMS['wembley-arena-bowl']);
  assert.equal(bowl.aisleCirculation,true);
  const check=manager();check.active=bowl;check.floorY=0;
  for(let s=1.1;s<=14;s+=0.25)assert(check.walkable(0,s),`arena aisle blocked at s=${s}`);
  assert(!bowl.obstacles.some(([x0,x1,s0,s1])=>x0<0.8&&x1>-0.8&&s0<14&&s1>1.2),'arena seating intrudes into the central aisle');

  const door=DOORS.find(d=>d.id==='wembley-arena');
  assert(door,'arena street door missing');
  const stops=levelTargets('arena');
  const summary=LEVEL_GROUPS.arena.stops.map(s=>s.target);
  assert.deepEqual(summary,['wembley-arena','wembley-arena-bowl']);
  const i=manager();i.enter('wembley-arena',door.x,door.s,0);
  const pose={...i.streetPose};
  for(const stop of stops){
    i.takeLift(stop);
    assert.equal(i.activeId,stop.target);
    assert(i.walkable(i.x,i.s),`Blocked arena landing ${stop.target}`);
    assert.equal(i.nearLift?.group,'arena');
    assert.equal(i.active.threshold,true,`${stop.target} threshold missing`);
  }
  i.takeLift(stops[0]);
  assert.equal(i.activeId,'wembley-arena');
  assert.deepEqual(i.leave(),pose);
});

test('outlet arcade, gallery, dining and cinema lobby loop by lift and both escalator lanes',()=>{
  const stops=levelTargets('outlet');
  assert.deepEqual(stops.map(s=>s.target),['outlet-arcade','outlet-gallery','outlet-dining','outlet-cinema-lobby']);
  const door=DOORS.find(d=>d.id==='outlet-arcade');
  assert(door,'outlet street portal missing');
  const i=manager();i.enter('outlet-arcade',door.x,door.s,0);
  const pose={...i.streetPose};
  for(const stop of stops){
    i.takeLift(stop);
    assert.equal(i.activeId,stop.target);
    assert(i.walkable(i.x,i.s),`Blocked outlet landing ${stop.target}`);
    assert.equal(i.nearLift?.group,'outlet');
    assert.equal(i.active.threshold,true,`${stop.target} threshold missing`);
  }
  for(let k=0;k<stops.length-1;k++){
    i.takeLift(stops[k]);
    assert.equal(i.activeId,stops[k].target);
    i.x=8;i.s=12.1;i.floorY=.1*4.45/12;
    for(let n=0;n<1100;n++)i.move(1/60,0,0,0,2.4);
    assert.equal(i.floorY,4.45,`${stops[k].target} escalator did not reach the upper landing`);
    assert.equal(i.nearLift?.target,stops[k+1].target,`${stops[k].target} up link does not lead to ${stops[k+1].target}`);
    i.takeLift();
    assert.equal(i.activeId,stops[k+1].target);
    const down=i.active.spec.links.find(link=>link.target===stops[k].target);
    assert(down,`${stops[k+1].target} has no down escalator link`);
    i.x=-8;i.s=5;i.floorY=0;i.takeLift(down);
    assert.equal(i.activeId,stops[k].target);
    for(let n=0;n<1100;n++)i.move(1/60,0,0,0,2.4);
    assert.equal(i.floorY,0,`${stops[k+1].target} down escalator did not return to ${stops[k].target}`);
  }
  i.takeLift(stops[0]);
  assert.equal(i.activeId,'outlet-arcade');
  assert.deepEqual(i.leave(),pose);
});

test('cinema lobby, concessions and auditorium complete the full visit back to the street',()=>{
  const lobbySpec=PUBLIC_ROOMS['outlet-cinema-lobby'], auditoriumSpec=PUBLIC_ROOMS['outlet-cinema'];
  assert.equal(lobbySpec.lift?.group,'outlet','cinema lobby must carry the Level 4 lift');
  assert.equal(auditoriumSpec.lift,null,'auditorium is entered through the lobby, not a lift bank');
  assert(lobbySpec.links.some(link=>link.target==='outlet-cinema'),'lobby does not open onto the auditorium');
  assert.equal(auditoriumSpec.links.length,1,'auditorium should have one return doorway to the lobby');
  assert.equal(auditoriumSpec.links[0].target,'outlet-cinema-lobby');

  const room=buildPublicRoom('outlet-cinema',surfaces,auditoriumSpec);
  assert.equal(room.aisleCirculation,true);
  const check=manager();check.active=room;check.floorY=0;
  for(let s=1.1;s<=10;s+=0.25)assert(check.walkable(0,s),`cinema central aisle blocked at s=${s}`);
  assert(!room.obstacles.some(([x0,x1,s0,s1])=>x0<0.8&&x1>-0.8&&s0<10&&s1>1.2),'cinema seating intrudes into the central aisle');

  const lobby=buildPublicRoom('outlet-cinema-lobby',surfaces,lobbySpec);
  assert.equal(lobby.threshold,true);
  assert(lobby.obstacles.some(([x0,x1,s0,s1])=>x0<5.5&&x1>9.5&&s0<24.5&&s1>22.5),'concessions counter missing from the lobby');
  assert(lobby.obstacles.some(([x0,x1,s0,s1])=>x0<-12&&x1<-7&&s0<9.5&&s1>9),'box office desk missing from the lobby');

  const door=DOORS.find(d=>d.id==='outlet-arcade');
  const i=manager();i.enter('outlet-arcade',door.x,door.s,0);
  const pose={...i.streetPose};
  i.takeLift(levelTargets('outlet').find(stop=>stop.target==='outlet-cinema-lobby'));
  assert.equal(i.activeId,'outlet-cinema-lobby');
  assert.equal(i.nearLift?.group,'outlet');
  assert(i.walkable(i.x,i.s),'Blocked cinema lobby landing');

  // Walk the lobby promenade to the Screen 1 doorway and enter the auditorium.
  i.walkRoom(0,25.6-i.s);i.walkRoom(-8.2,0);
  assert.equal(i.nearLift?.target,'outlet-cinema','Screen 1 doorway does not open the auditorium');
  assert.equal(i.nearLift.door,true,'Screen 1 doorway should sound as a door');
  assert.equal(i.takeLift(),0);
  assert.equal(i.activeId,'outlet-cinema');
  assert.equal(i.nearLift,null,'Auditorium arrival should stand clear of the return doorway');
  for(let s=1.1;s<=10;s+=0.25)assert(i.walkable(0,s),`cinema aisle blocked after entry at s=${s}`);

  // Return through the doorway and the lobby lift to the arcade and street.
  i.walkRoom(0,1.9-i.s);
  assert.equal(i.nearLift?.target,'outlet-cinema-lobby','auditorium has no return doorway to the lobby');
  assert.equal(i.nearLift.door,true);
  assert.equal(i.takeLift(),Math.PI);
  assert.equal(i.activeId,'outlet-cinema-lobby');
  assert(i.walkable(i.x,i.s),'cinema lobby return point is blocked');
  i.walkRoom(-i.x,0);i.walkRoom(0,2-i.s);
  assert.equal(i.nearLift?.group,'outlet','cinema lobby has no accessible lift return');
  i.takeLift(levelTargets('outlet').find(stop=>stop.target==='outlet-arcade'));
  assert.equal(i.activeId,'outlet-arcade');
  assert.deepEqual(i.leave(),pose);
});

test('all four original outlet shopfront interiors remain reachable and return to the forecourt',()=>{
  for(const unit of OUTLET_UNITS){
    const door=DOORS.find(d=>d.id===unit.id);
    assert(door,`${unit.id} door missing`);
    assert.equal(door.x,unit.doorX);
    assert(Math.abs(door.s-(OUTLET_FRONT-0.85))<0.01);
    const i=manager();i.enter(unit.id,door.x,door.s,0);
    const pose={...i.streetPose};
    assert(i.walkable(i.x,i.s),`${unit.id} entry is blocked`);
    assert.deepEqual(i.leave(),pose);
  }
});

test('arena accessible viewing bays and LDO Level 2 Cabana Unit 67a terrace restaurant are walkable and return cleanly',()=>{
  const bowl=buildPublicRoom('wembley-arena-bowl',surfaces,PUBLIC_ROOMS['wembley-arena-bowl']);
  const check=manager();check.active=bowl;check.floorY=0;
  // Step-free accessible viewing aprons at x = ±7.2, s = 12.6 and outer tier gangways at x = ±26
  for(const side of [-1,1]){
    assert(check.walkable(side*6.2,12.6),`accessible viewing bay blocked on side ${side}`);
    for(let s=16;s<=46;s+=3)assert(check.walkable(side*26.2,s),`outer tier gangway blocked at ${side*26.2},${s}`);
  }

  // Enter LDO from street -> lift to Level 2 Dining Terrace -> enter Cabana Unit 67a -> return
  const door=DOORS.find(d=>d.id==='outlet-arcade');
  const i=manager();i.enter('outlet-arcade',door.x,door.s,0);
  const pose={...i.streetPose};
  i.takeLift(levelTargets('outlet').find(stop=>stop.target==='outlet-dining'));
  assert.equal(i.activeId,'outlet-dining');
  i.walkRoom(0,36.5-i.s);i.walkRoom(-9.2,0);
  assert.equal(i.nearLift?.target,'outlet-cabana','Cabana Unit 67a doorway missing from dining terrace');
  assert.equal(i.nearLift.door,true);
  assert.equal(i.takeLift(),0);
  assert.equal(i.activeId,'outlet-cabana');
  for(let s=2.2;s<=17.5;s+=0.5)assert(i.walkable(0,s),`Cabana central promenade blocked at s=${s}`);
  i.walkRoom(0,1.8-i.s);
  assert.equal(i.nearLift?.target,'outlet-dining','Cabana lacks return doorway to dining terrace');
  assert.equal(i.takeLift(),Math.PI);
  assert.equal(i.activeId,'outlet-dining');
  i.walkRoom(-i.x,0);i.walkRoom(0,2-i.s);
  i.takeLift(levelTargets('outlet').find(stop=>stop.target==='outlet-arcade'));
  assert.deepEqual(i.leave(),pose);
});

test('Jubilee Place shops, One Canada Square lobby and O2 avenue rooms open and return',()=>{
  for(const door of WHARF_DOORS){
    const y=door.id==='wharf-one-canada'?0:-5;
    assert(wharfWalkable(door.x,door.s,y),`${door.id} door is not on a walkable floor`);
    assert(DOORS.find(d=>d.id===door.id),`${door.id} missing from street doors`);
    const i=manager();i.enter(door.id,door.x,door.s,0);
    const pose={...i.streetPose};
    for(let s=1.1;s<=8;s+=.5)assert(i.walkable(0,s),`${door.id} aisle blocked at ${s}`);
    assert.deepEqual(i.leave(),pose);
  }
  const avenue=buildArena(surfaces);
  for(const unit of AVENUE_UNITS){
    const x=unit.side*AVENUE_DOOR_X;
    assert(!avenue.obstacles.some(([x0,x1,s0,s1])=>x>x0&&x<x1&&unit.s>s0&&unit.s<s1),`${unit.id} doorway is inside an obstacle`);
    assert.equal(PUBLIC_ROOMS[unit.id].links[0].arrivalX,x);
    assert.equal(PUBLIC_ROOMS[unit.id].links[0].arrivalS,unit.s);
  }
  for(let s=2;s<=12;s+=1){
    assert(!avenue.obstacles.some(([x0,x1,s0,s1])=>0>x0&&0<x1&&s>s0&&s<s1),`Peninsula Square door blocked at s=${s}`);
  }
  const i=manager();i.enter('greenwich',0,0,0);
  for(const unit of AVENUE_UNITS){
    i.x=unit.side*AVENUE_DOOR_X;i.s=unit.s;
    assert.equal(i.nearLift?.target,unit.id,`${unit.id} avenue door missing`);
    assert.equal(i.takeLift(),0);
    assert.equal(i.activeId,unit.id);
    assert(i.walkable(0,6),`${unit.id} aisle blocked`);
    i.walkRoom(0,1.8-i.s);
    assert.equal(i.nearLift?.target,'greenwich');
    assert.equal(i.takeLift(),0);
    assert.equal(i.activeId,'greenwich');
    assert.equal(i.x,unit.side*AVENUE_DOOR_X);
    assert.equal(i.s,unit.s);
  }
});

test('campus floors 1F-3F retain thresholds, lift returns and recorded room zones',()=>{
  const i=manager();i.enter('westminster',-24,2595.1,0);
  const pose={...i.streetPose};
  const stops=levelTargets('campus');
  const ground=stops.find(t=>t.target==='westminster');
  for(const stop of stops){
    i.takeLift(stop);
    assert(i.walkable(i.x,i.s),`Blocked campus landing ${stop.id}`);
    assert.equal(i.nearLift?.group,'campus');
    if(PUBLIC_ROOMS[stop.target])assert.equal(i.active.threshold,true,`${stop.target} threshold missing`);
    i.takeLift(ground);
    assert.equal(i.activeId,'westminster');
  }
  // The three teaching floors expose their named rooms through the same door schedule.
  for(const [id,zones] of [
    ['westminster-print',[[-9,12,'Print & model making'],[9,12,'CAT Lab']]],
    ['westminster-library',[[-9,24,'Quiet study'],[9,24,'Group study'],[10,10,'Library stacks']]],
    ['westminster-food',[[-8,17.1,'Student common room'],[8,17.1,'Marylebone café']]],
    ['westminster-teaching',[
      ...[8,17,26].flatMap((s,n)=>[[-10.4,s,'Seminar A'+(n+1)],[10.4,s,'Seminar B'+(n+1)]]),
      [0,36,'Lecture room']
    ]]
  ]){
    const room=i.room(id);
    assert.equal(room.threshold,true,`${id} threshold missing`);
    assert(room.group.getObjectByName('entry-threshold'),`${id} lacks threshold mesh`);
    assert.equal(typeof room.zoneAt,'function',`${id} has no room readout`);
    i.active=room;i.floorY=0;
    for(const [x,s,name] of zones){
      i.x=x;i.s=s;
      assert.equal(i.currentZone,name,`${id} zone readout at ${x},${s}`);
    }
  }
  i.active=i.room('westminster');i.x=0;i.s=1.1;
  assert.deepEqual(i.leave(),pose);
});
