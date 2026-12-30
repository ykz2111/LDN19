import assert from 'node:assert/strict';
import {test} from 'node:test';
import {registerHooks} from 'node:module';
registerHooks({resolve(id,ctx,next){return next(id==='three'?new URL('../vendor/three/three.module.min.js',import.meta.url).href:id,ctx)}});
const T=await import('three');

test('terrain clears the station stair foot and open brook water', async()=>{
  const {addTerrain}=await import('../src/terrain.js');
  const {groundAt}=await import('../src/coords.js');
  const {WEALDSTONE_BROOK,brookCrossingAt}=await import('../src/brookPlan.js');
  const root=new T.Group();
  const {terrainMesh}=addTerrain({root});root.updateMatrixWorld(true);
  const ray=new T.Raycaster(new T.Vector3(),new T.Vector3(0,-1,0));
  const height=(x,s)=>{ray.ray.origin.set(x,20,-s);return ray.intersectObject(terrainMesh)[0]?.point.y??-Infinity};
  for(let s=.25;s<=20;s+=.25)for(const x of [-10,-5,0,5,10])
    assert.ok(height(x,s)<groundAt(x,s),`terrain crosses stairs ${x},${s}`);
  const pts=WEALDSTONE_BROOK.points;
  for(let i=1;i<pts.length;i++)for(let j=0;j<=30;j++){
    const t=j/30,x=T.MathUtils.lerp(pts[i-1][0],pts[i][0],t),s=T.MathUtils.lerp(pts[i-1][1],pts[i][1],t);
    if(!brookCrossingAt(x,s))assert.ok(height(x,s)<WEALDSTONE_BROOK.waterY,`brook covered ${x},${s}`);
  }
});

test('tree and shrub branch faces agree with outward normals',async()=>{
  const {streetTreePrototypes,shrubPrototypes}=await import('../src/vegetation.js');
  const a=new T.Vector3(),b=new T.Vector3(),c=new T.Vector3(),n=new T.Vector3();
  for(const {woodGeo:g} of [...streetTreePrototypes(1),...shrubPrototypes(1)]){
    const p=g.attributes.position,ns=g.attributes.normal,ix=g.index.array;
    for(let i=0;i<ix.length;i+=3){
      a.fromBufferAttribute(p,ix[i]);b.fromBufferAttribute(p,ix[i+1]);c.fromBufferAttribute(p,ix[i+2]);
      b.sub(a);c.sub(a);n.fromBufferAttribute(ns,ix[i]);
      assert.ok(b.cross(c).dot(n)>=-1e-8,`inward triangle ${i/3}`);
    }
  }
});

test('featured rigs are independently visible near their real positions',async()=>{
  const {WorldPopulation}=await import('../src/population.js');
  const root=new T.Group(),population=new WorldPopulation(root);
  assert.equal(population.featuredActors.length,6);
  for(const rig of population.featuredActors){
    assert.equal(rig.parent,null,'actor must be a separate batching root');
    population.update(0,rig.position.clone().add(new T.Vector3(2,0,0)),0,[],null,rig.position.y);
    assert.equal(rig.visible,true);
  }
  population.update(0,new T.Vector3(0,0,-9000));
  assert.ok(population.featuredActors.every(rig=>!rig.visible));
});

test('sleep advances exactly half a day even with a long completion frame',async()=>{
  const {readFile}=await import('node:fs/promises');
  const {createEcology,SLEEP_REAL_SECONDS,SLEEP_HALF_DAY_SECONDS}=await import('../src/ecology.js');
  const src=await readFile(new URL('../src/scenes/BootScene.js',import.meta.url),'utf8');
  const body=src.split('  updateSleep(dt){')[1].split('\n  syncNight(){')[0].replace(/\n  }\s*$/,'');
  const eco=createEcology('spring');
  const run=new Function('worldEcology','SLEEP_REAL_SECONDS','SLEEP_HALF_DAY_SECONDS','forecasts','sound',`return function(dt){${body}}`)(eco,SLEEP_REAL_SECONDS,SLEEP_HALF_DAY_SECONDS,[{}],()=>{});
  const scene={sleeping:{elapsed:0,evening:true},evening:false,weatherIndex:0,festive:{enabled:false},restScreen:{style:{}},setEvening(v){this.evening=v},release(){}};
  const before=eco.snapshot().day;
  run.call(scene,.2);run.call(scene,.7);run.call(scene,4);
  assert.equal(scene.sleeping,null);
  assert.ok(Math.abs(eco.snapshot().day-before-.5)<1e-8);
});

test('rear tyres and casters have horizontal axles and touch the ground',async()=>{
  const {createWheelchairUser}=await import('../src/staffCharacters.js');
  const {group}=createWheelchairUser();
  const rubber=group.children.find(mesh=>mesh.material.color.getHex()===0x2a2a2a);
  rubber.geometry.computeBoundingBox();
  const box=rubber.geometry.boundingBox;
  assert.ok(Math.abs(box.min.y)<1e-5,`tyre bottom ${box.min.y}`);
  assert.ok(box.max.y>.55 && box.max.y<.57);
  // The merged rubber contains four disconnected components. Each wheel
  // must be narrow across X and circular in the vertical Y/Z plane.
  const p=rubber.geometry.attributes.position;
  for(const [x,radius] of [[-.32,.28],[.32,.28],[-.22,.065],[.22,.065]]){
    const component=new T.Box3();
    for(let i=0;i<p.count;i++){
      const v=new T.Vector3().fromBufferAttribute(p,i);
      if(Math.abs(v.x-x)<(radius>.1?.051:.021) && (radius>.1 ? v.z>-.29 : v.z<-.29))component.expandByPoint(v);
    }
    const size=component.getSize(new T.Vector3());
    assert.ok(size.x<.11 && size.y>radius*1.9,`wheel bounds ${size.toArray()}`);
  }
});

test('seasonal slowing preserves bird phase and uses the water clock for buoyancy',async()=>{
  const {waterfowl}=await import('../src/parkBirds.js');
  const uniforms={uWakePosDir:{value:Array.from({length:7},()=>new T.Vector4())},uWakeParam:{value:Array.from({length:7},()=>new T.Vector4())},uMacroAmpScale:{value:1}};
  const swim=waterfowl(new T.Group(),uniforms);
  swim(100,{state:{waterfowlVigour:1}});
  const before=uniforms.uWakePosDir.value[0].clone();
  swim(100,{state:{waterfowlVigour:.52}});
  assert.equal(uniforms.uWakePosDir.value[0].clone().sub(before).length(),0,'season change must not jump backwards');
  swim(100.01,{state:{waterfowlVigour:.52}});
  assert.ok(uniforms.uWakePosDir.value[0].clone().sub(before).length()<.01);
});
