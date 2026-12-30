import * as THREE from 'three';
import {detailKit,instances,point,tube} from '../assets/meshes/detail.js';
import {winterKit,greenery,firTree,starPath,outline} from '../assets/meshes/winter.js';

// A suspended, double-curved wirework angel. Each feather returns to its
// own spine, rather than a solid backdrop; the sky shows between the ribs.
function streetSpan({m,lights}){
  const model=detailKit('london-christmas-span'),bulbs=[];
  function strand(points,r,steps=0,metal=m.metal,colour=0xe9b86b){
    const path=new THREE.CatmullRomCurve3(points);
    model.part(new THREE.TubeGeometry(path,Math.max(16,steps),r,6),metal,colour);
    for(let i=0;i<steps;i++)bulbs.push(path.getPointAt((i+.5)/steps));
  }
  strand([point(-16,3.8,0),point(0,3.24,0),point(16,3.8,0)],.029,0,m.foliage,0x293939);
  strand([point(0,3.22,0),point(0,2.96,0),point(0,2.63,0)],.016);
  for(const sign of [-1,1]){
    const p=(x,y,z=0)=>point(x*sign,y,z);
    // Tension lines terminate in sleeved masts just outside the clear walk.
    model.part(new THREE.CylinderGeometry(.065,.115,11.45,12),m.metal,0x354849,sign*16.72,-1.7,0);
    model.part(new THREE.CylinderGeometry(.098,.098,.26,16),m.metal,0xd2a760,sign*16.72,3.8,0);
    strand([p(16,3.8),p(16.34,3.82),p(16.72,3.84)],.03);
    strand([p(.19,1.31),p(2.35,2.93,-.62),p(4.5,2.7,-.3),p(6.7,1.89,.36)],.047,38);
    strand([p(.16,1.15,.12),p(1,1.68,.22),p(1.37,2.26,.14)],.045,11);
    for(let i=0;i<11;i++){
      const f=i/10,x=1.48+f*5.22,y=-.47+f*f*2.35;
      strand([p(.25,1.22),p(x*.42,1.6+f,-.46),p(x*.84,y+.42,-.19),p(x,y,.36),p(x-.34,y-.02,.34),p(.26,1.04)],.017,18);
    }
    for(let i=0;i<6;i++){
      const x=6.7+1.53*i, y=1.88-.65*Math.sin(i*Math.PI/5);
      strand([p(x,3.24+.56*(x/16)**2),p(x,y+.8),p(x,y,.36)],.013,0,m.foliage,0x293939);
      if(i)model.part(outline(starPath(.36,.15),.026),m.metal,0xffd685,x*sign,y-.35,.36);
    }
    strand([p(6.7,1.89,.36),p(10.2,1.24,.36),p(14.35,1.88,.36),p(16,3.8)],.021,42);
    for(let i=0;i<6;i++){
      const f=i/5;
      strand([p(.16,1.3),p(.22+.03*f,.6,.18),p(.36+.62*f,-.58,.27),p(.14+f,-1.02,.02)],.018,11);
    }
  }
  model.part(new THREE.SphereGeometry(.24,24,16),m.metal,0xf6d395,0,1.61,.14,0,0,0,.91,1.2,1);
  model.part(new THREE.TorusGeometry(.44,.028,8,42),m.metal,0xffd582,0,2.21,0);
  for(let i=0;i<24;i++)bulbs.push(point(.44*Math.cos(i*Math.PI/12),2.21+.44*Math.sin(i*Math.PI/12),.04));
  const group=model.finish();lights(group,bulbs,.046);return group;
}

// Bolt warm, open filigree stars to tall lanterns, never to the light probes
// inside shelters, low shopfronts or below the station and M35 canopies.
function lampStars(parent,lamps,kit){
  const heads=lamps.filter(([x,s,base,top,,wall])=>!wall && top-base>=5.2);
  if(!heads.length)return;
  const {m}=kit;
  const place=(pose,i)=>{
    const [x,s,,top]=heads[i];pose.position.set(x,top-1.11,-s);
    pose.rotation.y=s>2300?0:Math.sign(x)*.48;
  };
  instances(parent,outline(starPath(.6,.27,6),.022),m.gilt,heads.length,place);
  instances(parent,outline(starPath(.48,.21,6),.021),m.bulbs,heads.length,place);
  instances(parent,new THREE.CylinderGeometry(.012,.012,.55,6),m.gilt,heads.length,(pose,i)=>{
    place(pose,i);pose.position.y+=.835;
  });
}

// Keep only anchors until the first winter. All clones share geometry and
// materials, including two fixed lighting channels regardless of room count.
export function createFestive(){
  let enabled=false,elapsed=0,kit;
  const roots=[],templates=new Map(),footprints=new WeakMap();
  function copy(id,build){
    if(!templates.has(id))templates.set(id,build());
    return templates.get(id).clone(true);
  }
  function place(parent,obj,x,y,s,scale=1,yaw=0){
    obj.position.set(x,y,-s);obj.scale.setScalar(scale);obj.rotation.y=yaw;
    parent.add(obj);return obj;
  }
  function decorate({group,kind,options}){
    if(group.children.length)return;
    kit??=winterKit();
    const swag=(x,y,s,size=1,yaw=0)=>place(group,copy('swag',()=>greenery(kit,false)),x,y,s,size,yaw);
    const wreath=(x,y,s,size=1,yaw=0)=>place(group,copy('wreath',()=>greenery(kit,true)),x,y,s,size,yaw);
    function tree(x,s,scale){
      const lod=new THREE.LOD();lod.name='trafalgar-style-spruce';
      lod.addLevel(copy('spruce',()=>firTree(kit)),0);
      lod.addLevel(copy('spruce-distance',()=>firTree(kit,true)),32*scale,.14);
      place(group,lod,x,0,s,scale);
      const parent=group.parent;
      if(!footprints.has(parent))footprints.set(parent,[]);
      footprints.get(parent).push({group,x,s,r:scale*1.72+.18});
    }
    if(kind==='lamps')return lampStars(group,options.lamps,kit);
    if(kind==='street')return place(group,copy('span',()=>streetSpan(kit)),0,7.1,0);
    if(kind==='tree')return tree(0,0,options.scale??1);
    if(kind==='m35'){
      for(const side of [-1,1]){
        swag(side*2.69,5.02,-3.22,1.16);
        wreath(side*3.1,2.36,4.14,1.1);
      }
      return;
    }
    const {id,spec}=options;
    if(id==='westminster'){
      // Above the real openings and on the unused face of the rear core.
      for(const side of [-1,1])swag(side*5.8,3.86,17.78,.53);
      wreath(3.43,1.98,17.74,.94);
      tree(-3.4,31.76,.6);
      for(const side of [-1,1])swag(side*3.2,4.31,18.64,1.18,Math.PI);
    }else if(id==='westminster-studio'){
      for(const side of [-1,1])swag(side*3.7,4.67,11.31,1.6);
    }else if(spec?.lift?.group==='campus'){
      // Keep every room sign and the P3 stairs visible.
      for(const side of [-1,1])swag(side*3.6,3.73,.35,1,Math.PI);
    }else if(kind==='suite'){
      const {minX,maxX,minS}=spec?.bounds??{};
      if(Number.isFinite(minX+maxX+minS))wreath(minX+(maxX-minX)*.27,1.85,minS+.18,.53,Math.PI);
      else wreath(-(spec?.width??4)*.26,1.84,.22,.52,Math.PI);
    }else if(kind==='tube'){
      swag(0,3.7,2.2,.9);
    }else{
      const half=(spec?.width??10)*.5;
      const top=Math.min(3.64,(spec?.height??3.4)-.14);
      swag(0,top,.32,Math.min(.94,half/3),Math.PI);
      wreath(half*.73,2.07,.32,.76,Math.PI);
    }
  }
  function attachTo(parent,kind='street',options={}){
    if(!parent)return null;
    const group=new THREE.Group();group.name=`festive-${kind}`;group.visible=enabled;
    parent.add(group);
    const display={group,kind,options};roots.push(display);
    if(enabled)decorate(display);
    return group;
  }
  function setEnabled(on){
    enabled=!!on;
    for(const entry of roots){
      if(enabled)decorate(entry);
      entry.group.visible=enabled;
    }
  }
  function blocks(parent,x,s,fromX,fromS){
    const trees=enabled&&footprints.get(parent);
    if(!trees)return false;
    for(const t of trees){
      const dx=x-t.group.position.x-t.x,ds=s+t.group.position.z-t.s;
      const distance=dx*dx+ds*ds;
      if(distance>=t.r*t.r)continue;
      // A winter switch can happen while standing on a new tree site. Allow
      // only outward steps until the visitor clears the collar.
      if(fromX!=null&&fromS!=null){
        const px=fromX-t.group.position.x-t.x,ps=fromS+t.group.position.z-t.s;
        if(distance>px*px+ps*ps)continue;
      }
      return true;
    }
    return false;
  }
  function update(dt,evening){
    if(!enabled||!kit)return;
    elapsed+=dt;
    const glow=.97+.03*Math.sin(elapsed*1.32);
    kit.m.bulbs.emissiveIntensity=evening?3.6*glow:.55;
    kit.m.glow.opacity=evening?.7*glow:.16;
  }
  return {decorateLamps:(parent,lamps)=>attachTo(parent,'lamps',{lamps}),attachTo,setEnabled,blocks,update,
    get enabled(){return enabled;},get built(){return !!kit;}};
}
