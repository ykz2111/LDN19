import assert from 'node:assert/strict';
import {test} from 'node:test';
import {registerHooks} from 'node:module';
registerHooks({resolve(id,ctx,next){return next(id==='three'?new URL('../vendor/three/three.module.min.js',import.meta.url).href:id,ctx);}});
const T=await import('three');
const {arcade}=await import('../src/districtArcades.js');
const {releaseKit}=await import('../src/expansionKit.js');

test('near and far mouldings leave the doorway open and spring from the same piers',()=>{
  const parent=new T.Group();
  const lod=arcade(parent,'Door crowns',[[120,3,-80],[126,3,-80]],{radius:2,rise:1,band:.12,depth:.18,colour:0xbdb6a8});
  parent.updateMatrixWorld(true);
  const camera=new T.PerspectiveCamera();
  let nearTriangles;
  for(const z of [-75,160]){
    camera.position.set(123,3,z);camera.updateMatrixWorld();lod.update(camera);
    const mesh=lod.children.find(o=>o.visible);
    assert(mesh.isInstancedMesh && mesh.count===2);
    for(const x of [120,126]){
      const ray=new T.Raycaster(new T.Vector3(x,3.35,-76),new T.Vector3(0,0,-1),0,8);
      assert.equal(ray.intersectObject(mesh).length,0,'arch closes the aperture');
      ray.ray.origin.y=4;
      assert(ray.intersectObject(mesh).length>0,'crown no longer spans its bay');
    }
    if(z<0)nearTriangles=mesh.geometry.index.count/3;
    else assert(mesh.geometry.index.count/3<nearTriangles/3,'distant relief is still high density');
  }
  let releases=0;
  lod.traverse(o=>{if(o.isMesh)o.geometry.addEventListener('dispose',()=>releases++);});
  releaseKit(parent);assert.equal(releases,2);
});
