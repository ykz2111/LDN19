import assert from 'node:assert/strict';
import {floor,walks,stops,lift,riverside,point} from '../src/thamesPlan.js';
let samples=0;
function sample(points,upper=false){
 let length=0;
 for(let i=1;i<points.length;i++){
  const [x,s]=points[i-1],dx=points[i][0]-x,ds=points[i][1]-s;
  const n=Math.ceil(Math.hypot(dx,ds)*4);
  let prev=floor(x,s,upper);
  for(let j=0;j<=n;j++){
   const h=floor(x+dx*j/n,s+ds*j/n,upper);
   assert.ok(Number.isFinite(h)&&Math.abs(h-prev)<.05,`gap or step at ${x+dx*j/n}, ${s+ds*j/n} (${prev} → ${h})`);
   prev=h;samples++;
  }
  length+=Math.hypot(dx,ds);
 }
 return length;
}
const lengths=walks.map(({points})=>{
 for(const [x,s] of points)assert.ok(riverside(x,s),`Outside district: ${x},${s}`);
 sample([...points].reverse());
 return sample(points);
});
for(const {x,s} of stops)assert.ok(riverside(x,s)&&floor(x,s)!==null);
for(const x of [-14584,-14576]){
 sample([[x,5989],[x,6051]],true);
 for(const s of [5989,6051]){
  assert.ok(lift(x,s,false)&&lift(x,s,true));
  assert.equal(floor(x,s,true),42);assert.equal(floor(x,s),8.5);
 }
}
for(const p of [[3580,-780],[3570,-780],[3590,-780]]){
 const {x,s}=point(p);assert.equal(floor(x,s,true),null);
}
assert.equal(floor(-14500,6020),null);
assert.equal(floor(-11000,6800,true),null);
console.log({samples,walkMetres:lengths[3]+lengths[0]-Math.hypot(60,20)});

// Use the same offline Three build as index.html. Stub only the sign canvas.
const {registerHooks}=await import('node:module');
registerHooks({resolve(id,context,next){
 return id==='three'?{shortCircuit:true,url:new URL('../vendor/three/three.module.min.js',import.meta.url).href}:next(id,context);
}});
globalThis.document={createElement:()=>({getContext:()=>({fillRect(){},fillText(){}})})};
const T=await import('three');
const {buildThames}=await import('../src/thames.js');
const root=new T.Group(),scene=buildThames(root);
scene.update(.016);root.updateMatrixWorld(true);
const ray=new T.Raycaster(new T.Vector3(),new T.Vector3(0,-1,0),0,1.3);
const support=scene.district.children.filter(m=>m.isInstancedMesh&&m.scale.y>0||m.geometry?.type==='ShapeGeometry'||m.material?.opacity===.27);
function contact(x,s,upper=false){
 const h=floor(x,s,upper);
 ray.ray.origin.set(x,h+1,-s);
 const hits=ray.intersectObjects(support,false);
 assert.ok(hits.some(hit=>Math.abs(hit.distance-1)<.06),`Missing deck at ${x},${s} floor ${h}`);
}
for(const {x,s} of stops)contact(x,s);
// A readable dial at dusk must not require a separate light per face.
const dials=scene.district.getObjectByName('Elizabeth Tower opal clock dials');
assert.equal(dials?.count,4);
const daylightGlow=dials.material.emissiveIntensity;
const sky={sunDir:new T.Vector3(0,1,0),sunColor:new T.Color(0xffffff),sunIntensity:1,skyHorizon:new T.Color(0xb3c3d1),skyZenith:new T.Color(0x5780a0),rain:0,snow:0,ice:0,wind:1,evening:true};
scene.update(.016,sky);
assert.ok(dials.material.emissiveIntensity>daylightGlow);
scene.update(.016,{...sky,evening:false});
assert.equal(dials.material.emissiveIntensity,daylightGlow);
const shard=scene.district.getObjectByName('The Shard');
const station=stops.find(stop=>stop.id==='river-london');
const tower=shard.getWorldPosition(new T.Vector3());
assert.ok(-tower.z > station.s && tower.x < station.x, 'Shard must be south-east of the Underground entrance');
assert.ok(Math.hypot(tower.x-station.x,-tower.z-station.s)<260, 'Shard and London Bridge station must be neighbours');
const clearance=new T.Raycaster(new T.Vector3(),new T.Vector3(0,1,0),0,2.1);
for(const {points} of walks.slice(2))for(let i=1;i<points.length;i++){
  const [a,b]=points[i-1],[u,v]=points[i],n=Math.ceil(Math.hypot(a-u,b-v)/8);
  for(let j=0;j<=n;j++){
    const x=a+(u-a)*j/n,s=b+(v-b)*j/n;
    clearance.ray.origin.set(x,floor(x,s)+.1,-s);
    assert.equal(clearance.intersectObjects(support,false).length,0,`Blocked walking headroom at ${x},${s}`);
  }
}
for(const {points} of walks)for(let i=1;i<points.length;i++){
 const [x,s]=points[i-1],[a,b]=points[i];
 for(let j=0;j<=10;j++)contact(x+(a-x)*j/10,s+(b-s)*j/10);
}
for(const x of [-14584,-14576])for(let s=5989;s<=6051;s++)contact(x,s,true);

// Boat transforms are relative to the district. The shader receives world-space wakes.
const boats=scene.district.children.filter(o=>o.children[0]?.material?.name==='thames-boat');
assert.equal(boats.length,6);
const structureNames=[...new Set(scene.district.children.filter(o=>o.isInstancedMesh).map(o=>o.material?.name).filter(Boolean))];
assert.ok(structureNames.includes('thames-stone')&&structureNames.includes('thames-iron'),structureNames.join(','));
for(const dt of [0,14,73]){
 scene.update(dt);
 root.updateMatrixWorld(true);
 const wakes=scene.waterMesh.material.uniforms.uWakePosDir.value;
 boats.forEach((boat,i)=>{
  const p=boat.getWorldPosition(new T.Vector3()),wake=wakes[i];
  assert(Math.hypot(p.x-wake.x,p.z-wake.y)<.01);
  const forward=boat.getWorldDirection(new T.Vector3());
  assert(forward.x*wake.z+forward.z*wake.w>.99,'Boat '+i+' faces away from its wake direction');
 });
}
