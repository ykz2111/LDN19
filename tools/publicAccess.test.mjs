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
    ['westminster-teaching',['campus-seminar-1','campus-seminar-2','campus-seminar-3','campus-lecture-room']]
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
    if(id!=='westminster-teaching')continue;
    // Follow the centre and both sides of a 1.8 m aisle into all six rooms.
    for(const row of [8,17,26])for(const side of [-1,1]){
      for(const s of [row-.9,row,row+.9])for(let x=0;x<=15;x+=.25){
        assert(i.walkable(side*x,s),`${id} seminar aisle blocked at ${side*x},${s}`);
      }
    }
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


// Walk the actual doorways, rather than only testing the spine of each floor.
test('M35 room status changes through the correct entrance and clears on returning to the lifts',()=>{
  const i=manager();i.enter('westminster',-24,2595.1,0);
  const stops=levelTargets('campus');
  for(const [floor,s,x,zone] of [
    ['p1',6.3,9,'CAT Lab'],['p1',6.3,-9,'Print & model making'],
    ['1',11,8,'Library stacks'],['1',24,-9,'Quiet study'],['1',24,9,'Group study'],
    ['2',17.2,8,'Marylebone café'],['2',17.2,-8,'Student common room'],
    ...[8,17,26].flatMap((s,n)=>[['3',s,-10.4,'Seminar A'+(n+1)],['3',s,10.4,'Seminar B'+(n+1)]])
  ]){
    i.takeLift(stops.find(t=>t.id==='campus-'+floor));
    i.walkRoom(0,s-i.s);i.walkRoom(x,0);
    assert(Math.abs(i.x-x)<.01&&Math.abs(i.s-s)<.01,`Door blocked: ${zone}`);
    assert.equal(i.currentZone,zone);
    i.walkRoom(-x,0);i.walkRoom(0,2-s);
    assert.notEqual(i.currentZone,zone);
    assert.equal(i.nearLift?.group,'campus');
  }
});

test('1F–3F walk both halves of each stair, with correct return prompts and street pose',()=>{
  const i=manager();i.enter('westminster',-24,2595.1,.3);
  const pose={...i.streetPose}, stops=levelTargets('campus');
  i.takeLift(stops.find(t=>t.code==='1F'));
  for(const [direction,destination] of [[1,'2F'],[1,'3F'],[-1,'2F'],[-1,'1F']]){
    const from=i.campusStop;
    assert.equal(i.nearLift?.group,'campus');
    const heading=direction*Math.PI/2;
    for(let n=0;n<100;n++){
      const prev=i.floorY;
      i.move(1/24,0,1,heading,2.4);
      assert((i.floorY-prev)*direction>=-1e-8 && Math.abs(i.floorY-prev)<.06);
      if(Math.abs(i.x)>4.5 && Math.abs(i.x)<8)assert.equal(i.nearLift,null);
    }
    assert.equal(i.campusStop,from);
    assert.equal(i.floorY,direction*2.1);
    assert.equal(i.nearLift?.code,destination);
    assert(i.nearLift.stair && !i.nearLift.group,'stairs must not open the directory');
    assert.match(i.currentZone,/Stairs/);
    const headingOut=i.takeLift();
    assert.equal(headingOut,heading);
    assert.equal(i.campusStop.code,destination);
    assert.equal(i.floorY,-direction*2.1);
    assert(i.walkable(i.x,i.s));assert.equal(i.nearLift,null,'instant return prompt');
    // Walking back to the door must offer the previous floor, not another stop.
    i.walkRoom(-direction*1.6,0);
    assert.equal(i.nearLift?.target,from.target);
    i.walkRoom(-i.x,0);
    assert.equal(i.cameraPosition().y,0);assert.equal(i.nearLift?.group,'campus');
    assert.deepEqual(i.streetPose,pose);
  }
  i.takeLift(stops.find(t=>t.code==='G'));
  assert.deepEqual(i.leave(),pose);
});

test('campus stairs have supported treads, headroom, solid sides and landing stops',()=>{
  const i=manager(), ray=new THREE.Raycaster();
  const up=new THREE.Vector3(0,1,0),down=new THREE.Vector3(0,-1,0);
  for(const [id,directions] of [['westminster-library',[1]],['westminster-food',[-1,1]],['westminster-teaching',[-1]]]){
    i.enter(id,0,0,0);
    const {group,spec}=i.active;
    group.updateMatrixWorld(true);
    assert.deepEqual(spec.links.map(l=>l.side),directions);
    for(const dir of directions){
      for(const s of [1.2,2,2.8]){
        i.walkRoom(0,s-i.s);
        for(const x of [4.3,4.7,5,5.3,5.6,5.9,6.2,6.5,6.8,7.1,7.4,7.7,8,8.25,9.8]){
          i.walkRoom(dir*x-i.x,0);
          assert(Math.abs(i.x-dir*x)<.001 && Math.abs(i.s-s)<.001,`${id} blocked at ${x},${s}`);
          const eye=new THREE.Vector3(spec.origin[0]+i.x,i.floorY+1.66,-s);
          ray.set(eye,down);
          const hit=ray.intersectObject(group,true)[0];
          assert(hit && Math.abs(hit.point.y-i.floorY)<.09,`${id} missing or covered step at ${i.x},${s}`);
          ray.set(eye,up);
          assert(ray.intersectObject(group,true)[0]?.distance>.34,`${id} headroom at ${i.x}`);
        }
        i.walkRoom(dir*4,0);
        assert(Math.abs(i.x)<10.3 && i.nearLift?.stair);
        i.walkRoom(-i.x,0);
      }
      i.walkRoom(0,2-i.s);i.walkRoom(dir*6.2,0);
      for(const side of [1,-1]){
        i.walkRoom(0,side*3);
        assert(Math.abs(i.s-2)<1 && Math.abs(i.floorY-dir*1.05)<.001,'escaped stair side');
      }
      i.walkRoom(0,2-i.s);i.walkRoom(-i.x,0);
      assert.equal(i.nearLift?.group,'campus');
    }
    i.leave();
  }
});

test('campus wayfinding and lecture screen fit landscape and portrait gameplay cameras',()=>{
  const i=manager();
  // Fixed visitor views, not overhead survey cameras. Raycast the expected
  // sign centres so a wall or lintel blocking the face fails this check too.
  for(const [id,x,s,yaw,pitch,targets] of [
    ['westminster-food',0,2,0,.02,[[0,3.04,5.93],[0,2.7,5.93]]],
    ['westminster-library',1.2,2,Math.PI/2,.04,[[4.31,2.95,2],[10.52,3.67,2]]],
    ['westminster-food',-4.1,2,-Math.PI/2,-.53,[[-10.52,-.53,2]]],
    ['westminster-teaching',0,26,0,.03,[[0,2.92,31.44]]],
    ['westminster-teaching',0,32.4,0,-.08,[[0,2.22,43.78]]]
  ]){
    i.enter(id,0,0,0);
    const {group}=i.active;group.updateMatrixWorld(true);
    const eye=group.localToWorld(new THREE.Vector3(x,1.66,-s));
    for(const [tx,ty,ts] of targets){
      const point=group.localToWorld(new THREE.Vector3(tx,ty,-ts));
      const ray=new THREE.Raycaster(eye,point.clone().sub(eye).normalize());
      const hit=ray.intersectObject(group,true)[0];
      assert(hit?.object.material.map?.isCanvasTexture && hit.point.distanceTo(point)<.005,`${id} obscured sign at ${ts}`);
      for(const [fov,aspect] of [[52,960/540],[68,390/844]]){
        const camera=new THREE.PerspectiveCamera(fov,aspect,.1,80);
        camera.position.copy(eye);camera.rotation.set(pitch,-yaw,0,'YXZ');camera.updateMatrixWorld();
        const vertices=hit.object.geometry.attributes.position;
        for(let n=0;n<vertices.count;n++){
          const p=new THREE.Vector3().fromBufferAttribute(vertices,n).applyMatrix4(hit.object.matrixWorld).project(camera);
          assert(Math.abs(p.x)<1 && Math.abs(p.y)<1 && Math.abs(p.z)<1,`${id} sign cropped at ${ts}, FOV ${fov}`);
        }
      }
    }
    i.leave();
  }
});

test('3F lecture room has a clear level route, usable aisles and a visible teaching wall',()=>{
  const i=manager();i.enter('westminster-teaching',-24,2595.1,0);
  const {group}=i.active;group.updateMatrixWorld(true);
  const screen=group.getObjectByName('campus-lecture-screen');
  assert(screen?.isMesh);
  i.walkRoom(0,28);assert.notEqual(i.currentZone,'Lecture room');
  assert(!i.walkable(2,31.6),'walk through lecture partition');
  i.walkRoom(0,2.4);assert.equal(i.currentZone,'Lecture room');
  for(const side of [-1,1]){
    for(const s of [33.9,35.65,37.4,39.15])assert(!i.walkable(side*3.3,s));
    i.walkRoom(side*6.1,0);i.walkRoom(0,8.2);
    assert(Math.abs(i.s-40.6)<.01 && Math.abs(i.x-side*6.1)<.01);
    i.walkRoom(-i.x,0);i.walkRoom(0,-8.2);
  }
  for(const x of [-.9,0,.9]){
    i.walkRoom(x-i.x,0);
    const eye=new THREE.Vector3(i.cameraPosition().x,1.66,-i.s);
    const toScreen=screen.getWorldPosition(new THREE.Vector3()).sub(eye).normalize();
    const ray=new THREE.Raycaster(eye,toScreen);
    assert.equal(ray.intersectObject(group,true)[0]?.object===screen,true,'teaching wall occluded');
    i.walkRoom(0,10);assert(Math.abs(i.s-42.4)<.01);assert.equal(i.floorY,0);
    i.walkRoom(0,-10);
  }
  assert(!i.walkable(-3.3,41.75),'demonstration desk missing');
  i.walkRoom(-i.x,0);i.walkRoom(0,2-i.s);
  assert.equal(i.nearLift?.group,'campus');assert.notEqual(i.currentZone,'Lecture room');
});

test('5F can approach the lift doors and use the stairs back to 4F without confusing the decks',()=>{
  const i=manager();i.enter('westminster',-24,2595.1,0);
  i.takeLift(levelTargets('campus').find(t=>t.id==='campus-5'));
  i.walkRoom(0,17-i.s);
  assert(Math.abs(i.s-17)<.01,'A desk blocks the gallery lift');
  assert.equal(i.nearLift?.group,'campus');
  assert.equal(i.currentZone,'Computer gallery');
  i.walkRoom(0,12.3-i.s);i.walkRoom(-10.2,0);i.walkRoom(0,-7);
  assert.equal(i.floorY,0);assert.equal(i.currentZone,'Architecture studios');
  i.walkRoom(10.2,0);i.walkRoom(0,1.6-i.s);
  assert.equal(i.nearLift?.group,'campus');
});

test('leftmost foyer lift is not the P3 shortcut; the stairs work in both directions',()=>{
  const i=manager();i.enter('westminster',-24,2595.1,0);
  i.walkRoom(0,16-i.s);i.walkRoom(-1.55,0);
  assert.equal(i.nearLift?.group,'campus');
  i.walkRoom(-1.85,0);i.takeLift();assert.equal(i.activeId,'ambika');
  i.walkRoom(-3.4-i.x,0);assert.equal(i.nearLift?.target,'westminster');
  i.takeLift();assert.equal(i.activeId,'westminster');assert(i.walkable(i.x,i.s));
});

test('seasonal campus displays keep the lift spine and both Learning Platform doorways open',async()=>{
  const {createFestive}=await import('../src/festive.js');
  const f=createFestive(),i=manager();i.setFestive(f);i.enter('westminster',-24,2595.1,0);
  const root=i.active.group;
  assert(!root.getObjectByName('trafalgar-style-spruce'),'Do not build hidden tree meshes on room entry');
  f.setEnabled(true);f.update(.05,true);root.updateMatrixWorld(true);
  const trees=[];
  root.traverseVisible(o=>{if(o.name==='trafalgar-style-spruce')trees.push(o);});
  assert.equal(trees.length,1);
  const treeBox=new THREE.Box3().setFromObject(trees[0],true);
  assert(treeBox.max.y>3&&treeBox.max.y<7);
  const path=new THREE.Box3(new THREE.Vector3(6998.8,0,-33),new THREE.Vector3(7001.2,2.1,0));
  assert(!path.intersectsBox(treeBox));
  for(const x of [-5.8,5.8])for(let s=15.5;s<20.8;s+=.2)assert(i.walkable(x,s));
  f.setEnabled(false);assert.equal(root.getObjectByName('festive-interior').visible,false);
  f.setEnabled(true);assert.equal(root.getObjectByName('trafalgar-style-spruce'),trees[0]);
  i.takeLift(levelTargets('campus').find(t=>t.id==='campus-5'));
  assert.equal(i.active.group.getObjectByName('festive-interior').visible,true);
  f.setEnabled(false);assert.equal(i.active.group.getObjectByName('festive-interior').visible,false);
});


test('campus exhibit and machine meshes have detailed, finite surfaces supported by their worktops',()=>{
  const i=manager();
  for(const [id,name,top,ceiling] of [
    ['westminster','M35 section model',1.04,1.9],
    ['westminster-studio','CAT robot arm',.84,3.28],
    ['westminster-print','CAT robot arm',.84,3.28],
    ['westminster-print','Plan plotter',0,2],
    ['westminster-food','Café espresso machine',1.04,2]
  ]){
    const room=i.room(id);room.group.updateMatrixWorld(true);
    const asset=room.group.getObjectByName(name);assert(asset,`Missing ${name} in ${id}`);
    const bounds=new THREE.Box3().setFromObject(asset,true);
    assert(Math.abs(bounds.min.y-top)<.02 && bounds.max.y<ceiling,`${name} floats or clips its enclosure`);
    let triangles=0,draws=0;
    asset.traverse(m=>{if(m.isMesh){draws++;triangles+=(m.geometry.index??m.geometry.attributes.position).count/3*(m.isInstancedMesh?m.count:1);}});
    assert(triangles>=10000&&draws<=8,`${name}: ${triangles} triangles in ${draws} batches`);
  }
});

test('street fir has seasonal collision, lamp ornaments do not hang in pedestrian headroom',async()=>{
  const {createFestive}=await import('../src/festive.js');
  const f=createFestive(),world=new THREE.Group();
  const lamp=f.decorateLamps(world,[[0,0,0,2.38],[5,2,0,9.6]]);
  f.attachTo(world,'tree').position.set(23,0,-535);
  assert.equal(f.blocks(world,23,535),false);
  f.setEnabled(true);world.updateMatrixWorld(true);
  assert(f.blocks(world,23,535));assert(!f.blocks(world,0,535));
  assert(!f.blocks(world,23.05,535,23,535),'Switching on a tree must not trap a walker');
  assert(f.blocks(world,23,535,23.05,535));
  const bounds=new THREE.Box3().setFromObject(lamp,true);
  assert(!bounds.isEmpty()&&bounds.min.y>2.5,'Lamp display hangs too low');
  f.setEnabled(false);assert(!f.blocks(world,23,535));
});


test('all campus travel rows enter a supported destination and leave at M35',async()=>{
  const {campusDestinations}=await import('../src/publicAccessPlan.js');
  const door=DOORS.find(d=>d.id==='westminster'), routes=campusDestinations(door),i=manager();
  const seen=new Set();
  for(const row of routes){
    const yaw=i.enter(row.building,door.x,door.s,0,row.landing);
    assert(Number.isFinite(yaw)&&i.walkable(i.x,i.s),row.id);
    seen.add(i.campusStop.code);
    if(row.id==='campus-platform-interior')assert.equal(i.currentZone,'Learning Platform');
    if(row.id==='westminster-interior')assert(i.s<2,'Fast travel to reception should not put visitors behind the gates');
    assert.deepEqual(i.leave(),{x:-24,s:2595.1,yaw:0});
  }
  assert.equal(new Set(routes.map(r=>r.id)).size,9);
  assert.deepEqual([...seen].sort(),['1F','2F','3F','4F','5F','G','P1','P3']);
});



test('Stadium Retail Park routes join Olympic Way to both shop doors without a wall crossing', async () => {
  const { RETAIL_PARK_DOORS, retailParkWalk, SHED_WALLS, MCD, PARKED_CARS, DRIVE_CARS } = await import('../src/retailParkPlan.js');
  const walls = [...SHED_WALLS, [MCD.x0,MCD.x1,MCD.s0,MCD.s1]];
  for (const {x,s,yaw} of [...PARKED_CARS,...DRIVE_CARS]) {
    const [w,d] = Math.abs(Math.cos(yaw)) > .5 ? [1.08,2.42] : [2.42,1.08];
    walls.push([x-w,x+w,s-d,s+d]);
  }
  for (const door of RETAIL_PARK_DOORS) {
    const map = Object.assign(Object.create(LocalMap.prototype), {zone:false,player:{},destination:door});
    map.update(0, 230, 0);
    assert.ok(map.route && !map.route.transfer, `No direct walk to ${door.id}`);
    const points = map.route.points;
    for (let i=1;i<points.length;i++) {
      const a=points[i-1], b=points[i], steps=Math.ceil(Math.hypot(a.x-b.x,a.s-b.s)*4);
      for(let j=0;j<=steps;j++) {
        const x=a.x+(b.x-a.x)*j/steps,s=a.s+(b.s-a.s)*j/steps;
        assert.ok(x<=16.5 || retailParkWalk(x,s),`Pavement gap at ${x}, ${s}`);
        assert.ok(!walls.some(([l,r,t,u])=>x>l&&x<r&&s>t&&s<u),`Obstruction at ${x}, ${s}`);
      }
    }
  }
});



test('a cached bedroom loses window fill in rain and at night, not its practical lights',()=>{
  const i=manager();
  const suite=i.active=i.suite('scape-bronze-studio');
  const lights=suite.group.children.filter(child=>child.isPointLight);
  const window=lights.find(light=>-light.position.z>5);
  const practical=lights.find(light=>-light.position.z<2);
  const day=window.intensity, power=practical.intensity;
  i.localLighting(false,{wet:true,sun:.16});
  assert(window.intensity<day && window.intensity>0);
  i.localLighting(true,{});
  assert(window.intensity<day*.2 && practical.intensity>=power);
  assert(suite.lighting.windowAt(0,5.75)>suite.lighting.windowAt(0,1.3));
  i.localLighting(false,{});
  assert.equal(window.intensity,day);
  assert.equal(practical.intensity,power);
  assert.equal(i.suite('scape-bronze-studio'),suite);
  i.dispose();
});

test('room light follows the library battens without modifying street materials or adding point lights',()=>{
  const i=manager();i.mobile=true;
  const room=i.room('westminster-library');
  assert.equal(room.group.children.filter(child=>child.isPointLight).length,2);
  const floor=room.group.children.find(o=>o.material?.color?.getHex()===room.spec.floorTint);
  const shader={...THREE.ShaderLib.standard,uniforms:{}};
  floor.material.onBeforeCompile(shader);
  const field=shader.uniforms.roomField?.value;
  assert(field?.isDataTexture);
  const {width,height,data}=field.image;
  assert(width<=128 && height<=128);
  const light=(x,s)=>{
    const offset=4*(Math.floor(s*height/30)*width+Math.floor((x+16)*width/32));
    return data[offset]+data[offset+1];
  };
  assert(light(9,5)>light(0,5));
  assert.equal(room.lighting.windowAt(0,16),0);
  assert.equal(material.onBeforeCompile,THREE.Material.prototype.onBeforeCompile);
  let released=false;field.addEventListener('dispose',()=>{released=true;});
  i.dispose();assert(released);
});

test('rounded joinery retains planar centres and the requested footprint',async()=>{
  const {roomKit}=await import('../src/roomKit.js');
  const kit=roomKit({origin:0},surfaces);
  kit.rounded(0xffffff,0,0,0,1,.4,.6,.04);
  const geo=kit.flush().group.children[0].geometry;
  geo.computeBoundingBox();
  assert(Math.abs(geo.boundingBox.max.x-.5)<1e-6);
  const p=geo.attributes.position,n=geo.attributes.normal;
  let flat=0;
  for(let j=0;j<p.count;j++){
    if(p.getY(j)>.19999 && Math.abs(n.getY(j)-1)<1e-6 && Math.abs(p.getX(j))>.45)flat++;
  }
  assert(flat>=4,'top stays flat to the start of the fillet');
});


// A picture pasted to a bedroom pane looks plausible from one tripod pose,
// but fails as soon as the player walks up to a neighbouring window.
test('Raffles window has a clear reveal with a distant, solid exterior',async()=>{
  const {buildStudentRoom}=await import('../src/studentRooms.js');
  const {group,spec}=buildStudentRoom('raffles-bronze-ensuite',surfaces);
  group.updateMatrixWorld(true);
  const eye=group.localToWorld(new THREE.Vector3(spec.window,1.58,-spec.depth-.075));
  const direction=new THREE.Vector3(0,0,-1).transformDirection(group.matrixWorld);
  const hits=new THREE.Raycaster(eye,direction,0,180).intersectObject(group,true);
  const solid=hits.find(h=>!h.object.material.transparent);
  assert.ok(solid && solid.distance>6,'opaque image on the window or no exterior');
});
