import assert from 'node:assert/strict';
import {origin,gates,paths,mallPaths,stops,walkable,floor,wharfAction,beltSpeed} from '../src/wharfPlan.js';

for(const {x,s} of stops)assert(walkable(x,s,0));
for(const [network,y] of [[paths,0],[mallPaths,-5]]){
  for(const {points} of network)for(let i=1;i<points.length;i++){
    const [a,b]=points[i-1],[c,d]=points[i],n=Math.ceil(4*Math.hypot(c-a,d-b));
    for(let j=0;j<=n;j++){
      const x=a+(c-a)*j/n,s=b+(d-b)*j/n;
      assert(walkable(x,s,y),[x,s,y].join(','));
      assert.equal(floor(x,s,y),y);
    }
  }
}
for(const [x,z] of gates){
  for(const dir of [-1,1]){
    let y=dir===1?-5:0;
    for(let i=0;i<=56;i++){
      const s=origin+z+(dir===1?4:18)+dir*i/4;
      assert(walkable(x+dir,s,y));
      y=floor(x+dir,s,y);
    }
    assert.equal(y,dir===1?0:-5);
    assert.equal(Math.sign(beltSpeed(x+dir,origin+z+10)),dir);
    const lift=wharfAction(x+4,origin+z+3,y);
    assert.notEqual(lift.y,y);
    assert(walkable(lift.x,lift.s,lift.y));
  }
}
assert(!walkable(0,origin,0));
assert(!walkable(0,origin-120,0));
assert(!walkable(0,origin,-5));
assert.equal(wharfAction(0,origin+50,-5).tubeStop,18);
console.log('Wharf routes, escalators, lifts and boundaries passed');

// Exercise the actual fixed-step controller, including an unattended ride.
const {stepWalker}=await import('../src/physics.js');
for(const [x,z] of gates)for(const dir of [-1,1]){
  const body={x:x+dir,s:origin+z+(dir===1?5.1:17.9),y:dir===1?-5:0,v:0,vx:0,vs:0};
  for(let i=0;i<1200;i++){
    stepWalker(body,1/60,0,beltSpeed(body.x,body.s),0,
      (a,b)=>walkable(a,b,body.y),(a,b)=>floor(a,b,body.y));
  }
  assert.equal(body.y,dir===1?0:-5);
}
const {registerHooks}=await import('node:module');
registerHooks({resolve(id,ctx,next){
  return next(id==='three'?new URL('../vendor/three/three.module.min.js',import.meta.url).href:id,ctx);
}});
const canvasContext=new Proxy({createLinearGradient:()=>({addColorStop(){}}),createRadialGradient:()=>({addColorStop(){}})},{get:(target,key)=>target[key]??(()=>{})});
globalThis.document={createElement:()=>({getContext:()=>canvasContext})};
const {buildWharf}=await import('../src/wharf.js');
const estate=buildWharf();
const dry=estate.updateWeather({film:0,puddles:0,snow:0,rain:0});
assert.equal(dry.film,0);
const storm=estate.updateWeather({film:.95,puddles:.7,snow:0,rain:1,evening:true});
assert.equal(storm.puddles,.7);
assert.equal(storm.rain,1);
assert.equal(estate.group.getObjectByName('Wharf tower windows').visible,true);
const snow=estate.updateWeather({film:.2,puddles:.1,snow:.85,rain:0});
assert.equal(snow.snow,.85);
assert.equal(snow.evening,false);
assert.equal(estate.group.getObjectByName('Wharf tower windows').visible,false);
estate.updateWeather({film:0,puddles:0,snow:0,rain:0});
estate.group.updateMatrixWorld(true);
estate.group.traverse(object=>{
  assert(object.matrixWorld.elements.every(Number.isFinite));
  if(object.isInstancedMesh)assert(object.instanceMatrix.array.every(Number.isFinite));
});
console.log('Wharf moving lanes and scene transforms passed');

// Verify the actual geometry under the controller at the street end of each flight.
const T=await import('three');
const deck=estate.group.children.filter(o=>o.isInstancedMesh);
const ray=new T.Raycaster(new T.Vector3(),new T.Vector3(0,-1,0),0,1.1);
const structure=estate.group.getObjectByName('Wharf structure');
const ribs=estate.group.getObjectByName('Wharf canopy ribs');
const streetPaving=estate.group.getObjectByName('Wharf street paving');
const mallPaving=estate.group.getObjectByName('Wharf mall paving');
assert(structure.castShadow && structure.receiveShadow && structure.count<=64);
assert(streetPaving?.isMesh && streetPaving.castShadow && streetPaving.receiveShadow);
assert(mallPaving?.isMesh && !mallPaving.castShadow && mallPaving.receiveShadow);
assert(streetPaving.material.vertexColors && Math.max(...streetPaving.geometry.attributes.uv.array)>1);
assert(ribs.castShadow && ribs.count===7*gates.length);
assert.deepEqual(deck.filter(o=>o.castShadow).map(o=>o.name).sort(),['Wharf canopy ribs','Wharf structure']);
for(const [x,z] of gates){
  ray.ray.origin.set(x,1,-origin-z-10);
  assert.equal(ray.intersectObjects([structure,streetPaving]).length,0,'Deck caster closes an escalator well');
  ray.ray.origin.x-=4;
  assert(ray.intersectObjects([structure,streetPaving]).length,'Missing deck caster beside escalator');
}
for(const [x,z] of gates)for(const lane of [-1,1]){
  for(const offset of [17.375,17.625,17.875,18.125]){
    const s=origin+z+offset;
    ray.ray.origin.set(x+lane,1,-s);
    assert(ray.intersectObjects([...deck,streetPaving],false).some(hit=>Math.abs(hit.point.y-floor(x+lane,s,0))<.06),
      'Missing escalator landing at '+[x+lane,s]);
  }
}
const rails=estate.details.children.filter(o=>o.geometry?.type==='TubeGeometry'&&o.geometry.parameters.radius===.055);
assert.equal(rails.length,4);
for(const [x,z] of [[-42,-122],[73,137]])for(const side of [-1,1]){
  assert(rails.some(rail=>{
    const c=new T.Box3().setFromObject(rail).getCenter(new T.Vector3());
    return Math.hypot(c.x-x,c.z+origin+z+side*2.7)<.01;
  }),'Dock handrail missing at '+[x,z,side]);
}
estate.updateWeather({film:.95,puddles:.7,rain:1});
const pool=estate.details.children.find(o=>o.geometry?.type==='CircleGeometry'&&o.position.x===91);
assert.equal(pool.position.z,52,'Wet paving must surround the Cabot Square fountain');
assert(pool.scale.x>10 && pool.scale.y>10,'Rain must preserve the authored puddle footprint');

const details=estate.details.children;
assert.equal(details.filter(o=>o.name==='Wharf florist wet stone').length,4);
assert.equal(details.filter(o=>o.name==='Wharf florist wrapping').length,12);
assert.equal(details.filter(o=>o.name==='Wharf tailor rail').length,4);
assert.equal(details.filter(o=>o.name==='Wharf tailor jacket').length,4);
assert.equal(details.filter(o=>o.name==='Wharf fitting mirror').length,4);
assert.equal(details.filter(o=>o.name==='Wharf tailor warm window').length,4);
assert(details.filter(o=>o.name==='Wharf florist wrapping'||o.name==='Wharf fitting mirror').every(o=>!o.castShadow));

const sharedPaving=new T.MeshStandardMaterial({color:0x123456});
const sharedGranite=new T.MeshStandardMaterial({color:0x654321});
const sharedWarm=new T.MeshBasicMaterial({color:0xffdb94});
const sharedEstate=buildWharf({materials:{paving:sharedPaving,granite:sharedGranite,'window-warm':sharedWarm}});
assert.equal(sharedEstate.group.getObjectByName('Wharf tower windows').material,sharedWarm);
assert.equal(sharedEstate.group.getObjectByName('Wharf street paving').material.color.getHex(),sharedPaving.color.getHex());
assert.equal(sharedEstate.group.getObjectByName('Wharf mall paving').material.color.getHex(),sharedGranite.color.getHex());
sharedEstate.updateWeather({evening:true});
assert.equal(sharedEstate.group.getObjectByName('Wharf tower windows').visible,true);

// C1.2 checks: live dock water (+Y upward normals), animated escalator treads,
// world-time Reuters Plaza clocks, ground contacts, and 128 m cell streaming.
const dockWater = estate.group.getObjectByName('WharfDockWater');
assert(dockWater?.isMesh && dockWater.material.name === 'wharf-dock-water');
assert(dockWater.geometry.attributes.aShoreDist.count > 100);
{
  const pos = dockWater.geometry.attributes.position;
  const idx = dockWater.geometry.index.array;
  const a = new T.Vector3().fromBufferAttribute(pos, idx[0]);
  const b = new T.Vector3().fromBufferAttribute(pos, idx[1]);
  const c = new T.Vector3().fromBufferAttribute(pos, idx[2]);
  const triN = b.clone().sub(a).cross(c.clone().sub(a)).normalize();
  assert(triN.y > 0.99, 'Dock water triangles must face +Y upward');
}
assert(estate.details.getObjectByName('Wharf ground contacts')?.isMesh);

const treads = estate.details.getObjectByName('Wharf escalator treads');
assert(treads?.isInstancedMesh && treads.count === gates.length * 2 * 34);
const mBefore = new T.Matrix4(), mAfter = new T.Matrix4();
treads.getMatrixAt(0, mBefore);
estate.update(0.5, { evening: true });
treads.getMatrixAt(0, mAfter);
assert(Math.abs(mAfter.elements[14] - mBefore.elements[14]) > 0.1, 'Escalator treads should advance over time');

const streamCam = new T.PerspectiveCamera();
streamCam.position.set(0, 1.7, -(origin + 60));
const streamedRoot = estate.group.getObjectByName('Canary Wharf streamed cells');
const gen0 = estate.generation;
let instanceCount;
for (let visit = 1; visit <= 10; visit++) {
  const generation = estate.generation;
  estate.update(0.016, {}, null, streamCam, true);
  assert(estate.generation > generation && streamedRoot.children.length > 0, 'Canary Wharf cells should stream in near camera');
  const instances = [];
  streamedRoot.traverse(object => {
    if (object.isInstancedMesh) instances.push(object);
  });
  assert(instances.length > 0, 'Plaza detail should use instanced batches');
  instanceCount ??= instances.length;
  assert.equal(instances.length, instanceCount, 'Repeated visits must not accumulate plaza batches');
  let released = 0;
  for (const mesh of instances) {
    assert(mesh.instanceMatrix.array.every(Number.isFinite), 'Streamed plaza transforms must stay finite');
    mesh.addEventListener('dispose', () => released++);
  }
  estate.update(0.016, {}, null, streamCam, false);
  assert.equal(streamedRoot.children.length, 0, 'Canary Wharf cells should unload cleanly when inactive');
  assert.equal(released, instances.length, 'Leaving Wharf must release every plaza instance buffer');
}
assert.equal(estate.generation, gen0 + 20, 'Each visit should have exactly one load and one unload transition');

// Visual-bar regression checks for the Phase VII benchmark walk:
// transparent recessed lobby glazing, warm night glow, canopy light spill and
// the podium base on all four tower faces.
const lobbyGlass=estate.group.getObjectByName('arch:glass');
// On the south façade the exterior face is closer than the reception desk.
const lobbyRay=new T.Raycaster(new T.Vector3(2,1.65,-origin-25),new T.Vector3(0,0,1));
assert(Math.abs(lobbyRay.intersectObject(lobbyGlass,false)[0].point.z+origin+17.48)<.001,
  'First hit must be the outer skin, not the back of the lobby glass');
assert.equal(lobbyGlass.material.side,T.FrontSide,'do not hide reversed geometry with double-sided glass');
assert(lobbyRay.intersectObject(lobbyGlass,false)[0].face.normal.z<-.99);
const lobbyWarm=estate.group.getObjectByName('arch:window-warm');
assert(lobbyRay.intersectObject(lobbyWarm,false)[0].distance>lobbyRay.intersectObject(lobbyGlass,false)[0].distance,
  'reception must sit behind the exterior glazing');
const soffitRay=new T.Raycaster(new T.Vector3(2,1.65,-origin-18.5),new T.Vector3(0,1,0));
assert(Math.abs(soffitRay.intersectObject(lobbyWarm,false)[0].point.y-5.23)<.001,
  'the illuminated soffit must face down toward the pavement');
assert(lobbyGlass?.isMesh && lobbyGlass.material.transparent && lobbyGlass.material.opacity<.8,
  'Recessed tower lobbies need transparent glazing');
assert(lobbyWarm?.isMesh && lobbyWarm.geometry.attributes.position.count>800 &&
  estate.group.getObjectByName('arch:stone').geometry.attributes.position.count>3000 &&
  estate.group.getObjectByName('arch:granite').geometry.attributes.position.count>3000,
  'Podium bays and warm lobby interiors should emit through the compiled architecture slots');
const spillMesh=estate.details.getObjectByName('Wharf canopy light spill');
assert(spillMesh?.isInstancedMesh && spillMesh.count===gates.length && spillMesh.material.transparent,
  'Canopy light spill must reuse one instanced additive quad per gate');
estate.updateWeather({evening:false,film:0,puddles:0,snow:0,rain:0});
const dayWarm=lobbyWarm.material.emissiveIntensity;
const wash=estate.details.getObjectByName('Wharf entrance pools');
assert(wash.isInstancedMesh && wash.count>0 && !wash.visible);
const panes=estate.group.getObjectByName('Wharf tower windows').geometry;
const normals=new Set(),tiles=new Set();
for(let v=0;v<panes.attributes.position.count;v+=4){
  const n=panes.attributes.normal;
  normals.add(`${n.getX(v)},${n.getZ(v)}`);
  const uv=panes.attributes.uv;
  tiles.add(`${Math.floor(uv.getX(v)*4)},${Math.floor(uv.getY(v)*4)}`);
}
assert.equal(normals.size,4,'lit offices must face all four streets');
assert.equal(tiles.size,8,'office panes should vary, not repeat one room');
assert.equal(spillMesh.visible,false);
estate.updateWeather({evening:true,film:.95,puddles:.7,snow:0,rain:1});
assert.equal(spillMesh.visible,true);
assert(wash.visible && wash.material.opacity>.1);
assert(spillMesh.material.opacity>.1);
estate.updateWeather({evening:true,mallBlend:1});
assert(!wash.visible && !spillMesh.visible,'surface pools must not shine into B1');
estate.updateWeather({evening:true,mallBlend:0});
assert(lobbyWarm.material.emissiveIntensity>dayWarm*2,'Night lobby glow must brighten visibly');
estate.updateWeather({evening:false,film:0,puddles:0,snow:0,rain:0});
estate.dispose();
console.log('Wharf metric surfaces, evening windows, live docks, escalators, clocks and cells passed');

const fascias=estate.group.children.filter(o=>o.name.startsWith('Jubilee fascia '));
assert.equal(new Set(fascias.map(o=>o.name)).size,7);
const displays=details.filter(o=>o.name.startsWith('Jubilee displays'));
assert(displays.length>0&&displays.length<=12);
for(const batch of displays){
  assert(batch.isInstancedMesh && batch.instanceMatrix.array.every(Number.isFinite));
  batch.computeBoundingBox();
  assert(batch.boundingBox.min.y>=-5.001 && batch.boundingBox.max.y<-.36);
}
const exterior=details.filter(o=>o.isPointLight);
assert.equal(exterior.length,6);
estate.updateWeather({evening:true,rain:1,mallBlend:1});
assert(exterior.every(o=>o.intensity===0));
estate.updateWeather({evening:true,rain:1,mallBlend:0});
assert(exterior.every(o=>o.intensity>0));
