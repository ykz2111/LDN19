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
assert.equal(wharfAction(0,origin+50,-5).dest,'street-baker');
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
const canvasContext=new Proxy({createLinearGradient:()=>({addColorStop(){}})},{get:(target,key)=>target[key]??(()=>{})});
globalThis.document={createElement:()=>({getContext:()=>canvasContext})};
const {buildWharf}=await import('../src/wharf.js');
const estate=buildWharf();
const dry=estate.updateWeather({film:0,puddles:0,snow:0,rain:0});
assert.equal(dry.film,0);
const storm=estate.updateWeather({film:.95,puddles:.7,snow:0,rain:1,evening:true});
assert.equal(storm.puddles,.7);
assert.equal(storm.rain,1);
const snow=estate.updateWeather({film:.2,puddles:.1,snow:.85,rain:0});
assert.equal(snow.snow,.85);
assert.equal(snow.evening,false);
estate.updateWeather({film:0,puddles:0,snow:0,rain:0});
estate.group.updateMatrixWorld(true);
estate.group.traverse(object=>{
  assert(object.matrixWorld.elements.every(Number.isFinite));
  if(object.isInstancedMesh)assert(object.instanceMatrix.array.every(Number.isFinite));
});
console.log('Wharf moving lanes and scene transforms passed');
