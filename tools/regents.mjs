import assert from 'node:assert/strict';
import {registerHooks} from 'node:module';
import {stepWalker} from '../src/physics.js';
import {groundAt} from '../src/coords.js';
import {approach, crossing, eastBank, westBank, york, northBank, gardenWalk, paths, spans, parkFloor, inLake} from '../src/regentsPlan.js';
registerHooks({resolve(id,ctx,next){
  return next(id==='three'?new URL('../vendor/three/three.module.min.js',import.meta.url).href:id,ctx);
}});
const {BAKER,bakerStreetAt,bakerBlocked,bakerPlace}=await import('../src/bakerStreet.js');
const {Traffic}=await import('../src/traffic.js');
const allowed=(x,s)=>bakerStreetAt(x,s)&&!bakerBlocked(x,s);

// Drive from Marylebone Road with the real four-corner checks and no renderer.
for(const [x,north,south] of [
  [BAKER.bakerX,true,true], [BAKER.allsopX,true,false],
  [BAKER.chilternStX,false,true], [BAKER.luxboroughX,false,true], [BAKER.nottinghamX,false,true]
]){
  for(const [yaw,open] of [[Math.PI,north],[0,south]]){
    const car={x,s:BAKER.roadS,yaw,speed:0};
    const traffic=Object.assign(Object.create(Traffic.prototype),{time:0,items:[car],rider:car,place(){}});
    for(let i=0;i<300;i++) traffic.update(1/60,1,0,0,car);
    const distance=Math.abs(car.s-BAKER.roadS);
    assert(open ? distance>30 : distance<BAKER.roadW/2,
      `Unexpected ${yaw?'north':'south'} access from x=${x}, stopped at s=${car.s}`);
    assert(!bakerBlocked(car.x,car.s),'Car entered a building at '+[car.x,car.s]);
  }
}
console.log('Marylebone Road junctions passed in both directions.');

assert.equal(bakerPlace(74,2398),'Baker Street North');
for(const {a,b} of spans){
  const [x,s]=a.map((v,i)=>(v+b[i])/2);
  assert(parkFloor(x,s)>.6);
  assert(allowed(x,s));
}
assert(inLake(-11,2282)&&!allowed(-11,2282));
for(const path of paths){
  for(let i=1;i<path.length;i++){
    const [a,b]=path[i-1],[c,d]=path[i],n=Math.ceil(4*Math.hypot(c-a,d-b));
    let y=groundAt(a,b);
    for(let j=0;j<=n;j++){
      const x=a+(c-a)*j/n,s=b+(d-b)*j/n;
      assert(allowed(x,s),'Blocked at '+[x,s]);
      assert(Math.abs(groundAt(x,s)-y)<.06,'Step at '+[x,s]);
      y=groundAt(x,s);
    }
  }
}
const loop=[[18,2544],[18,2548],[74,2548],...approach,...crossing,...northBank,...gardenWalk,...york,...westBank.slice().reverse(),...crossing.slice(0,-1).reverse(),...approach.slice().reverse()];
for(const speed of [5,1.4]){
  const body={x:18,s:2544,y:0,v:0,vx:0,vs:0};
  for(const [x,s] of loop){
    let frames=0;
    while(Math.hypot(body.x-x,body.s-s)>.24){
      const dx=x-body.x,ds=s-body.s,k=speed/Math.hypot(dx,ds);
      stepWalker(body,1/60,k*dx,k*ds,0,allowed,groundAt);
      assert(++frames<8000,'Stuck at '+[body.x,body.s]+' heading to '+[x,s]);
    }
  }
}
console.log('Regent’s Park route, shoreline, bridge grades and walking loops passed.');

// Compare the actual front-facing deck surfaces with the controller at 25 cm intervals.
const T=await import('three');
const {buildPark}=await import('../src/regentsPark.js');
const root=new T.Group();
const park=buildPark(root,[]);
const camera=new T.PerspectiveCamera();
camera.position.set(-11,2,-2278);
root.updateMatrixWorld(true);
const ray=new T.Raycaster(new T.Vector3(),new T.Vector3(0,-1,0));
const decks=root.children.filter(m=>m.isInstancedMesh&&m.geometry.type==='BoxGeometry');
for(const {a,b} of spans){
  const n=Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])*4);
  for(let i=1;i<n;i++){
    const x=a[0]+(b[0]-a[0])*i/n,s=a[1]+(b[1]-a[1])*i/n;
    ray.ray.origin.set(x,3,-s);
    const [hit]=ray.intersectObjects(decks,false);
    assert(hit&&Math.abs(hit.point.y-groundAt(x,s))<.015,'Deck mismatch '+[x,s]);
  }
}
const initial=root.children.length;
for(let i=0;i<3;i++){
  park.update(.016,camera,true,{rain:0});
  assert(root.children.length>initial);
  park.update(.016,camera,false,{rain:0});
  assert.equal(root.children.length,initial);
}
console.log('Deck raycasts and repeated park cell unloads passed.');
