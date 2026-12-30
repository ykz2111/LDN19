import * as T from 'three';
import {lakeLevel} from './regentsPlan.js';
import {sampleWaveCPU,WATER_PRESETS} from './waterOptics.js';

// Home pools clear of both bridge footprints. The local +X axis points
// along the bill, +Y up, +Z to starboard.
const pools=[[-13,2284.5],[-16,2286],[-8,2271],[-89,2363],[-100,2373],[-25,2305],[-268,2383]];
// Sweep one continuous ring strip per swan through the articulated neck.
// Each ring inherits the link frame and the last ring ends inside the head.
function swanNecks(root,birds,material){
  const sides=12,indices=[],rings=[];
  for(const {neck,swan} of birds){
    if(!swan)continue;
    for(let i=0;i<=neck.length;i++){
      const start=rings.length*sides;
      rings.push({link:neck[Math.min(i,neck.length-1)].link,y:i===neck.length?.086:0,
        radius:.052+.048*(1-i/neck.length)**2});
      if(!i)continue;
      for(let j=0;j<sides;j++){
        const a=start+j,b=start+(j+1)%sides;
        indices.push(a-sides,a,b,b,b-sides,a-sides);
      }
    }
  }
  const geo=new T.BufferGeometry();
  const pos=new T.BufferAttribute(new Float32Array(rings.length*sides*3),3);
  pos.setUsage(T.DynamicDrawUsage);
  geo.setAttribute('position',pos);
  geo.setIndex(indices);
  const surface=new T.Mesh(geo,material);
  surface.name='Regents swan necks';
  surface.castShadow=surface.receiveShadow=true;
  root.add(surface);
  const p=new T.Vector3();
  return ()=>{
    let index=0;
    for(const {link,y,radius} of rings){
      for(let i=0;i<sides;i++){
        const a=i*2*Math.PI/sides;
        p.set(radius*Math.cos(a),y,radius*Math.sin(a)).applyMatrix4(link.matrixWorld);
        pos.setXYZ(index++,p.x,p.y,p.z);
      }
    }
    pos.needsUpdate=true;
    geo.computeVertexNormals();
    geo.computeBoundingSphere();
  };
}

export function waterfowl(root,uniforms){
  const parts=[];
  function joint(parent,x,y,z){
    const node=new T.Object3D();
    node.position.set(x,y,z);
    parent.add(node);
    return node;
  }
  function oval(parent,x,y,z,w,h,d,color,angle=0){
    const node=joint(parent,x,y,z);
    node.scale.set(w,h,d);
    node.rotation.z=angle;
    parts.push({node,color});
  }
  const birds=pools.map(([x,s],i)=>{
    const swan=i%3===0, ivory=0xf5f2e7, dark=0x141717;
    const body=swan?ivory:0x805536, plumage=swan?ivory:0x195342;
    const bird=new T.Object3D();
    bird.name=swan?'Mute swan':'Mallard';
    bird.scale.setScalar(swan?1.18:.78);
    oval(bird,0,.072,0,.405,.177,.196,body);
    oval(bird,-.32,.16,0,.186,.06,.12,swan?ivory:dark,-.37);
    const wings=[-1,1].map(side=>{
      const wing=joint(bird,.064,.175,.102*side);
      oval(wing,-.133,.018,side*.037,.296,.104,.081,swan?0xe9e5db:0x746e60,-.18);
      for(let j=0;j<4;j++)
        oval(wing,-.249+j*.037,.064-j*.028,side*(.04+j*.012),.148,.033,.036,
          swan?ivory:j===2?0x28468f:0x463d34,-.32);
      return wing;
    });
    let parent=joint(bird,.235,.148,0);
    const neck=[];
    for(const angle of swan?[.34,.4,.15,-.28,-.48,-.41,-.22]:[-.15,-.28]){
      const link=joint(parent,0,neck.length?.086:0,0);
      const r=.079-neck.length*.004;
      if(!swan)oval(link,0,.04,0,r,.088,r,neck.length?plumage:ivory);
      neck.push({link,angle});
      parent=link;
    }
    const head=joint(parent,0,.086,0);
    oval(head,.022,.015,0,.126,.107,.095,plumage);
    oval(head,.195,-.019,0,.109,.032,.048,swan?0xee8130:0xf4bf3a,-.13);
    if(swan)oval(head,.116,.017,0,.034,.052,.054,dark);
    for(const side of [-1,1]){
      oval(head,.069,.037,side*.083,.016,.016,.012,dark);
      oval(head,.076,.043,side*.092,.005,.005,.004,ivory);
    }
    return {bird,x,s,swan,wings,neck,head};
  });
  const mesh=new T.InstancedMesh(new T.SphereGeometry(1,12,8),new T.MeshStandardMaterial({roughness:.72}),parts.length);
  mesh.name='Regents waterfowl';
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
  mesh.castShadow=mesh.receiveShadow=true;
  parts.forEach(({color},i)=>mesh.setColorAt(i,new T.Color(color)));
  root.add(mesh);
  const updateNecks=swanNecks(root,birds,new T.MeshStandardMaterial({color:0xf5f2e7,roughness:.72}));
  const forward=new T.Vector3(),up=new T.Vector3(),right=new T.Vector3(),basis=new T.Matrix4();
  let lastTime=0, activityTime=0;
  function swim(waterTime,ecology){
    // The shared ecology waterfowlVigour (0.52 in winter .. 1.0 in summer)
    // throttles the flock's swimming rhythm so waterfowl activity matches season.
    const vigour=ecology?.state?.waterfowlVigour;
    const activity=typeof vigour==='number'?Math.max(0,Math.min(1,vigour)):1;
    activityTime+=Math.max(0,waterTime-lastTime)*activity;
    lastTime=waterTime;
    const t=activityTime;
    birds.forEach(({bird,x,s,swan,wings,neck,head},i)=>{
      const phase=t*.53+2.4*i;
      const dip=Math.pow(.5+.5*Math.cos(phase),8);
      // Slow while feeding. Differentiate the path for the pose and wake.
      const a=.235*t+i*2.4-.26*Math.sin(phase);
      const rate=.235-.26*.53*Math.cos(phase);
      const bx=x+1.12*Math.cos(a),bz=-s+Math.sin(a);
      forward.set(-1.12*Math.sin(a),0,Math.cos(a));
      const speed=forward.length()*rate*activity;
      forward.normalize();
      uniforms.uWakePosDir.value[i].set(bx,bz,forward.x,forward.z);
      uniforms.uWakeParam.value[i].set(speed,swan?.24:.15,swan?3.4:2.1,speed*(swan?1.6:1.15));
      const wave=sampleWaveCPU(WATER_PRESETS.lake,bx,bz,waterTime,uniforms.uMacroAmpScale.value);
      bird.position.set(bx,lakeLevel+wave.dy,bz);
      up.set(wave.normalX,wave.normalY,wave.normalZ);
      right.crossVectors(forward,up).normalize();
      forward.crossVectors(up,right);
      bird.quaternion.setFromRotationMatrix(basis.makeBasis(forward,up,right));
      bird.rotateZ(-.17*dip);
      const stretch=Math.pow(.5+.5*Math.sin(t*.38+i),18);
      wings[0].rotation.x=stretch*.84;
      wings[1].rotation.x=-stretch*.84;
      let bend=0;
      for(const {link,angle} of neck){
        const target=T.MathUtils.lerp(angle,-1.45,dip);
        link.rotation.z=target-bend;
        bend=target;
      }
      head.rotation.set(0,.29*Math.sin(t*.91+i),-bend-.47*dip+.06*Math.sin(t*2+i),'ZYX');
      bird.updateMatrixWorld(true);
    });
    updateNecks();
    parts.forEach(({node},i)=>mesh.setMatrixAt(i,node.matrixWorld));
    mesh.instanceMatrix.needsUpdate=true;
    mesh.computeBoundingSphere();
  }
  swim(0);
  return swim;
}
