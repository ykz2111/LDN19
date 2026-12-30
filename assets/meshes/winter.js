// London winter displays. Metres, y up, local +z faces the viewer. Built on
// first use, then shared by the exterior, the concourse and the room displays.
import * as THREE from 'three';
import {detailKit,instances,point,tube} from './detail.js';

const tau=Math.PI*2;
const needles=[0x123e30,0x24583e,0x2a6349,0x447658,0x1b4c37,0x3c6950];
const glass=[0xaf1730,0xf2bc64,0x841d36,0xeedaab,0xcf912c];
const brass=0xe6b762, wire=0x30443b;
const standard=options=>new THREE.MeshStandardMaterial({vertexColors:true,...options});
function seed(n){return ()=>((n=Math.imul(n,1664525)+1013904223>>>0)/4294967296);}

// A folded spray with a ridged midrib, graduated, split tips and a dark
// underside. The ridges catch light even when the branch is seen edge on.
function spray(count){
  const xyz=[],index=[];
  for(let i=0;i<=count;i++){
    const t=i/count, w=.22*(.63+.37*Math.sin(t*Math.PI))*(1-.89*t*t);
    const y=.12*t*t-.07*Math.sin(Math.PI*t),n=xyz.length/3;
    xyz.push(t,y,0,t,y-.04,-w*.58,t,y-.04,w*.58);
    if(i)index.push(n-9,n-8,n, n-8,n+1,n, n-7,n-9,n, n-7,n,n+2);
    if(i===count)continue;
    // Slightly offset pairs rather than flat, evenly combed teeth.
    for(const side of [-1,1]){
      const a=xyz.length/3;
      xyz.push(t,y,0, t+.18,y+.04*Math.cos(i*4+side),side*w,
        t+.68/count,y+.012,side*w*.17);
      index.push(a,a+1,a+2);
    }
  }
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(xyz,3));
  g.setIndex(index);g.computeVertexNormals();return g;
}

// Broad loops and falling, twisted velvet tails, with a woven gold selvedge.
function bow(m){
  const kit=detailKit('Velvet bow');
  for(const sign of [-1,1])for(const tail of [false,true]){
    const xyz=[],index=[],edges=[[],[]];
    for(let i=0;i<=30;i++){
      const t=i/30, a=t*Math.PI;
      const x=sign*(tail?.015+.21*t+.04*Math.sin(t*tau):.32*Math.sin(a));
      const y=tail?-.47*t:.055*Math.sin(a);
      const z=tail?.08*Math.sin(t*7):.105*Math.sin(2*a);
      const twist=tail?Math.sin(t*7)*.85:Math.cos(a)*.38;
      const width=tail?.067:.06+.074*Math.sin(a);
      for(let j=0;j<=6;j++){
        const u=(j/3-1),k=xyz.length/3;
        const dx=width*u*Math.cos(twist);
        const p=point(x+(tail?dx:0),y+(tail?.042*t**8*Math.abs(u):dx),z+u*width*Math.sin(twist)+.016*Math.cos(u*4));
        xyz.push(p.x,p.y,p.z);
        if(!j||j===6)edges[j===6?1:0].push(p);
        if(i&&j)index.push(k-8,k-1,k,k-8,k,k-7);
      }
    }
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(xyz,3));
    g.setIndex(index);g.computeVertexNormals();kit.part(g,m.cloth,0xa31c36);
    for(const edge of edges)kit.part(tube(edge,.0035,30,4),m.metal,brass);
  }
  kit.part(new THREE.SphereGeometry(.084,20,16),m.cloth,0x97172b,0,0,.048,0,0,0,1,.96,.78);
  return kit.finish();
}

function haloMap(){
  const n=48,rgba=new Uint8Array(n*n*4);
  for(let i=0;i<n*n;i++){
    const r=Math.hypot((i%n+.5)/n-.5,(Math.floor(i/n)+.5)/n-.5)*2;
    rgba.set([255,232,174,Math.round(255*Math.max(0,1-r)**3)],4*i);
  }
  const map=new THREE.DataTexture(rgba,n,n);map.magFilter=map.minFilter=THREE.LinearFilter;
  map.needsUpdate=true;return map;
}

// The strings have real sockets and a second depth-tested, soft glow at dusk.
// A single pair of materials controls the entire installation, not one light per bulb.
export function winterKit(){
  const m={pine:new THREE.MeshStandardMaterial({roughness:.89,side:THREE.DoubleSide}),
    foliage:standard({roughness:.92}),metal:standard({metalness:.59,roughness:.26}),
    cloth:standard({roughness:.79,side:THREE.DoubleSide}),
    gilt:new THREE.MeshStandardMaterial({color:brass,metalness:.52,roughness:.26}),
    ornament:new THREE.MeshStandardMaterial({metalness:.41,roughness:.19,envMapIntensity:1.6}),
    bulbs:new THREE.MeshStandardMaterial({color:0xfff3ce,emissive:0xffc470,emissiveIntensity:.47,roughness:.21}),
    glow:new THREE.PointsMaterial({color:0xffc679,map:haloMap(),size:.39,transparent:true,opacity:.22,
      depthWrite:false,blending:THREE.AdditiveBlending,toneMapped:false})};
  const sprays=[spray(8),spray(3)],knot=bow(m),bulb=new THREE.SphereGeometry(1,6,4);
  const cap=new THREE.CylinderGeometry(.31,.36,.33,12);
  const bauble=new THREE.SphereGeometry(1,16,12);
  function lights(group,points,r){
    instances(group,bulb,m.bulbs,points.length,(o,i)=>{
      o.position.copy(points[i]);o.scale.setScalar(r*(i%4?1:.87));
      return i%7===0?0xffcc88:0xfff5e1;
    });
    const g=new THREE.BufferGeometry().setFromPoints(points);
    group.add(new THREE.Points(g,m.glow));
  }
  function baubles(group,items,far=false){
    instances(group,far?bulb:bauble,m.ornament,items.length,(o,i)=>{
      const {p,r}=items[i];o.position.copy(p);o.scale.setScalar(r);return glass[i%glass.length];
    });
    if(!far)instances(group,cap,m.gilt,items.length,(o,i)=>{
      const {p,r}=items[i];o.position.copy(p);o.position.y+=r;o.scale.setScalar(r);
    });
  }
  function ribbon(group,x,y,z,size){
    const part=knot.clone();part.position.set(x,y,z);part.scale.setScalar(size);group.add(part);
  }
  return {m,sprays,lights,baubles,ribbon};
}

// Two intersecting warm-edged star frames look dimensional from the sides.
export function starPath(outer,inner,points=5){
  return Array.from({length:points*2+1},(_,i)=>{
    const a=i*Math.PI/points,r=i%2?inner:outer;
    return point(Math.sin(a)*r,Math.cos(a)*r,0);
  });
}
export function outline(path,radius,sides=6){
  return new THREE.TubeGeometry(linePath(path),path.length-1,radius,sides,true);
}
function linePath(path){
  const line=new THREE.CurvePath();
  for(let i=1;i<path.length;i++)line.add(new THREE.LineCurve3(path[i-1],path[i]));
  return line;
}

export function firTree(kit,far=false){
  const {m,sprays,lights,baubles}=kit,rand=seed(3519);
  const model=detailKit('Nordic spruce'),twigs=[],decor=[],bulbs=[];
  const radius=t=>2.48*(1-t)**.81+.08;
  model.part(new THREE.CylinderGeometry(.056,.2,7.44,24),m.foliage,0x694c37,0,3.72);
  // Timber collar with separate staves, recessed bottom rail and two hoops.
  const stave=new THREE.BoxGeometry(.143,.83,.082);
  for(let i=0;i<48;i++){
    const a=tau*i/48;
    model.part(stave,m.foliage,[0x614532,0x734e38,0x845d41][i%3],1.14*Math.sin(a),.42,1.14*Math.cos(a),0,a);
  }
  model.part(new THREE.CylinderGeometry(1.11,1.12,.8,48),m.foliage,0x322c25,0,.4);
  for(const y of [.13,.72])model.part(new THREE.TorusGeometry(1.185,.033,8,64),m.metal,brass,0,y,0,Math.PI/2);
  // Overlapping whorls. Grow dozens of tertiary sprays from curved, sagging
  // lateral branches. The alternate LOD keeps the same branch tips and fruit.
  const limb=new THREE.CylinderGeometry(.007,.036,1,7);
  for(let tier=0;tier<17;tier++){
    const t=tier/16, count=18-Math.floor(t*11), y=1.38+5.98*t;
    for(let j=0;j<count;j++){
      const angle=tau*j/count+tier*2.4+rand()*.16;
      const len=radius(t)*(.9+.16*rand()), drop=(.19+.23*rand())*len;
      const c=Math.cos(angle),s=Math.sin(angle);
      if(!far)model.part(limb,m.foliage,0x55452f,c*len/2,y-drop/2,s*len/2,0,-angle,-Math.PI/2-Math.atan2(drop,len),1,Math.hypot(drop,len),1);
      const rows=far?3:6;
      for(let i=0;i<rows;i++)for(const side of [-1,1]){
        const u=.13+.78*i/(rows-1),v=1-u;
        const scale=(.39+.61*v)*(.18+len*.34)*(far?1.32:1);
        twigs.push({x:len*u*c,y:y-u*drop-.11*Math.sin(u*Math.PI),z:len*u*s,
          a:-angle+side*(.4+.68*v),s:scale,tilt:.32*Math.sin(i*2.4+j),tint:needles[(j+i+tier)%6]});
      }
      if((j+2*tier)%3===0 && tier<15){
        const r=.076+rand()*.064;
        const p=point(c*len,Math.max(r+.04,y-drop-.15),s*len);
        decor.push({p,r});
        if(!far)model.part(new THREE.CylinderGeometry(.005,.005,.14,5),m.metal,brass,p.x,p.y+.13,p.z);
      }
    }
  }
  // Norwegian-style vertical falls of warm white lights following the tree.
  for(let j=0;j<16;j++){
    const line=[];
    for(let i=0;i<=18;i++){
      const t=i/18,a=j*tau/16+.14*Math.sin(t*5+j),r=radius(t)*1.045;
      const p=point(Math.cos(a)*r,.84+6.6*t+.11*Math.cos(j)*(1-t),Math.sin(a)*r);
      line.push(p);if(!far||i%2===0)bulbs.push(p);
    }
    if(!far)model.part(tube(line,.009,30,5),m.foliage,wire);
  }
  model.part(new THREE.CylinderGeometry(.022,.035,.68,12),m.metal,brass,0,7.58);
  for(const a of [0,Math.PI/2]){
    model.part(outline(starPath(.58,.26),.035),m.metal,brass,0,7.99,0,0,a);
    model.part(outline(starPath(.46,.19),.021),m.metal,0xffdb94,0,7.99,0,0,a);
    for(const p of starPath(.53,.23).slice(0,-1))bulbs.push(point(p.x*Math.cos(a),p.y+7.99,p.x*Math.sin(a)));
  }
  const group=model.finish();
  instances(group,sprays[far?1:0],m.pine,twigs.length,(o,i)=>{
    const twig=twigs[i];o.position.set(twig.x,twig.y,twig.z);
    o.rotation.set(twig.tilt,twig.a,.04+twig.tilt*.55,'YXZ');
    o.scale.set(twig.s,twig.s,twig.s*(far?1.95:1.32));return twig.tint;
  });
  baubles(group,decor,far);lights(group,bulbs,.036);return group;
}

export function greenery(kit,ring){
  const {m,lights,sprays,ribbon,baubles}=kit;
  const group=new THREE.Group(),rand=seed(811),points=[],fruit=[];
  group.name=ring?'festive-wreath':'festive-garland';
  const at=t=>ring?point(.48*Math.cos(t*tau),.48*Math.sin(t*tau),0):
    point((t-.5)*4.5,-.36*Math.sin(Math.PI*t),0);
  const centre=Array.from({length:61},(_,i)=>at(i/60));
  group.add(new THREE.Mesh(tube(centre,.083,60,8),new THREE.MeshStandardMaterial({color:0x123928,roughness:.92})));
  const count=ring?125:144;
  instances(group,sprays[0],m.pine,count,(o,i)=>{
    const t=i/count,a=ring?tau*t+Math.PI/2:-.25*Math.cos(t*Math.PI);
    const sign=i%2?1:-1;
    o.position.copy(at(t));o.position.z+=.02+rand()*.085;
    o.rotation.set(Math.PI/2+rand()*.68,-.08-rand()*.48,a+sign*(.32+rand()*.73),'ZYX');
    o.scale.setScalar(.17+.14*rand());return needles[i%6];
  });
  for(let i=0;i<(ring?16:30);i++){
    const p=at((i+.5)/(ring?16:30));p.z=.19;p.y+=.078*Math.sin(i*2.4);points.push(p);
  }
  for(let i=0;i<(ring?7:9);i++){
    const p=at((i+.55)/(ring?7:9));p.z=.145;
    for(let j=0;j<3;j++)fruit.push({p:point(p.x+.075*Math.cos(j*2.1),p.y+.06*Math.sin(j*2.1),p.z),r:j===0?.077:.039});
  }
  baubles(group,fruit);lights(group,points,.021);
  if(ring)ribbon(group,0,-.44,.22,.93);
  else {
    ribbon(group,0,-.36,.19,.68);
    const bell=new THREE.LatheGeometry([[.095,0],[.103,.012],[.099,.02],[.081,.033],[.066,.068],[.059,.12],[.046,.151],[.021,.17],[0,.17]].map(([x,y])=>new THREE.Vector2(x,y)),28);
    instances(group,bell,m.gilt,4,(o,i)=>{
      const p=at([.12,.31,.69,.88][i]);o.position.set(p.x,p.y-.29,.06);o.rotation.z=i%2?.15:-.15;
    });
  }
  return group;
}
