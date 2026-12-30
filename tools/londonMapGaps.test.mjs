import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';
import {registerHooks} from 'node:module';

registerHooks({resolve(id,ctx,next){
  return next(id==='three'?new URL('../vendor/three/three.module.min.js',import.meta.url).href:id,ctx);
}});

const {terrainY}=await import('../src/coords.js');
const {BROOK_BRIDGE_CROSSING,WEALDSTONE_BROOK,brookAt,brookBlockedAt,brookCrossingAt}=await import('../src/brookPlan.js');
const bootSceneSource=readFileSync(new URL('../src/scenes/BootScene.js',import.meta.url),'utf8');
const {BAKER,BAKER_STOPS,BAKER_WALKS,bakerStreetAt}=await import('../src/bakerPlan.js');
const {bakerBlocked,bakerPlace}=await import('../src/bakerStreet.js');
const {MARYLEBONE_GRID}=await import('../src/maryleboneGrid.js');
const {PARK_BOUNDARY_RAILS,parkBlocked,parkBoundaryBlockedAt,parkRailOpeningAt,parkRailSections,paths,nearLine}=await import('../src/regentsPlan.js');
const {LocalMap}=await import('../src/navigation.js');

function sampleLine(points,step=.25){
  const samples=[];
  for(let i=1;i<points.length;i++){
    const [x0,s0]=points[i-1],[x1,s1]=points[i];
    const n=Math.max(1,Math.ceil(Math.hypot(x1-x0,s1-s0)/step));
    for(let j=0;j<=n;j++)samples.push([x0+(x1-x0)*j/n,s0+(s1-s0)*j/n]);
  }
  return samples;
}

test('Wealdstone Brook reads as a cut channel, is blocked off-road, and remains crossable under Bridge Road',()=>{
  assert.equal(WEALDSTONE_BROOK.points[0][0],209);
  assert(brookAt(90,55));
  assert(terrainY(90,55)<terrainY(98,55)-.35,'the stream bed must sit below its bank');
  assert(brookBlockedAt(90,55),'the water corridor must not become walkable ground');
  assert(brookCrossingAt(180,-17.5),'terrain and collision must share the Bridge Road opening');
  assert(!brookCrossingAt(BROOK_BRIDGE_CROSSING.x1+1,-17.5),'the crossing exception must not spread beyond the culvert');
  assert(terrainY(180,-17.5)>-0.1,'the stream cut must not continue through the Bridge Road opening');
  assert(!brookBlockedAt(180,-17.5),'Bridge Road remains the mapped crossing');
});

test('the player movement gate applies the Brook bank collision',()=>{
  const allowed=bootSceneSource.split('allowed(x,s){')[1]?.split('moveAllowed(x,s)')[0]??'';
  assert.match(allowed,/brookBlockedAt\(x,s\)/);
});

test('the northern hill forms a distinct backdrop without extending the playable streets',()=>{
  assert(terrainY(-240,-1570)>terrainY(-240,-1250)+20,'Barn Hill marker should sit on a visible rise');
  assert(terrainY(805,245)>terrainY(805,570)+20,'the Wembley Hill Road ridge should read above the basin');
  assert.equal(bakerStreetAt(0,-1570),false);
  assert.equal(BAKER.s0,2370);
  assert.equal(BAKER.s1,2690);
});

test('the estimated Marylebone Lane and mews stay walkable and connect to the route graph',()=>{
  const {lane,mews,paths:gridPaths}=MARYLEBONE_GRID;
  assert.equal(lane[0][0],-136);
  assert.equal(lane[0][1],2548);
  assert.equal(bakerPlace(-140,2520),'Marylebone Lane');
  assert.equal(bakerPlace(-126,2503),'Marylebone Mews');
  for(const line of gridPaths){
    for(const [x,s] of sampleLine(line)){
      assert(bakerStreetAt(x,s),`outside staged Marylebone bounds at ${x},${s}`);
      assert(!bakerBlocked(x,s),`blocked new lane at ${x},${s}`);
    }
    assert(BAKER_WALKS.some(walk=>walk.points===line),'the new lane must feed the walking graph');
  }

  const destination=BAKER_STOPS.find(stop=>stop.id==='baker-main');
  const map=Object.assign(Object.create(LocalMap.prototype),{
    zone:true,destination,player:{},routeOrigin:null,isOpen:false,
    map:{left:25,top:20,west:150,north:1890,scale:1.2},
    playerMarker:{setAttribute(){}},routePath:{setAttribute(){}},
    distanceLabel:{},routeLabel:{}
  });
  map.update(-126,2503,0,true);
  assert(map.route,'a mews-to-station route should be available');
  for(const [x,s] of sampleLine(map.route.points.map(point=>[point.x,point.s]))){
    assert(bakerStreetAt(x,s)&&!bakerBlocked(x,s),`route crosses a blocked footprint at ${x},${s}`);
  }
});

test('the Regent’s Park rail geometry and collision preserve identical path openings',()=>{
  assert(PARK_BOUNDARY_RAILS.length>0);
  const sections=PARK_BOUNDARY_RAILS.flatMap(parkRailSections);
  assert(parkRailOpeningAt(-66,2371.2),'the mapped west-bank path should cross the north rail');
  assert(!parkBoundaryBlockedAt(-66,2371.2),'the west-bank path must remain walkable');
  assert(!sections.some(section=>nearLine(-66,2371.2,section,.6)),'the rendered rail must stop for the west-bank path');
  assert(!parkRailOpeningAt(-120,2371.2),'the intact north rail must not become a second opening');
  assert(parkBoundaryBlockedAt(-120,2371.2),'the intact north rail must remain solid to collision');
  assert(sections.some(section=>nearLine(-120,2371.2,section,.6)),'the intact north rail must still be rendered');
  for(const line of PARK_BOUNDARY_RAILS){
    for(const [x,s] of sampleLine(line,.2)){
      const opening=parkRailOpeningAt(x,s);
      assert.equal(parkBoundaryBlockedAt(x,s),!opening,`rail collision disagrees with the path opening at ${x},${s}`);
      assert.equal(sections.some(section=>nearLine(x,s,section,.6)),!opening,`rendered rail disagrees with the path opening at ${x},${s}`);
    }
  }
  // The 1.5 m opening corridor is the walked gap. Rendered rails stop beyond
  // it (with clearance) so a post never stands in the path.
  for(const section of sections)for(const [x,s] of sampleLine(section,.1)){
    for(const line of paths)assert(!nearLine(x,s,line,1.6),`rendered rail intrudes into the path opening at ${x},${s}`);
  }
  for(const line of paths){
    for(const [x,s] of sampleLine(line))assert(!parkBlocked(x,s),`existing park path blocked at ${x},${s}`);
  }
  for(const [x,s] of [[74,2370],[-143,2470]])assert(!bakerBlocked(x,s),`an access opening was closed at ${x},${s}`);
});


test('rail cuts are direction-independent and drop stubs shorter than the setback',()=>{
  const rail=PARK_BOUNDARY_RAILS[0];
  const forward=parkRailSections(rail);
  const reversed=parkRailSections([...rail].reverse()).reverse().map(pair=>pair.reverse());
  assert.equal(forward.length,reversed.length);
  forward.flat().forEach(([x,s],i)=>{
    const [rx,rs]=reversed.flat()[i];
    assert(Math.hypot(rx-x,rs-s)<1e-5,'reversing a rail moved the gate');
  });
  assert.deepEqual(parkRailSections([[-68,2371.2],[-65,2371.2]]),[]);
});
