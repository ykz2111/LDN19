import * as T from 'three';
import {buildTreeVariantGeometries,createBarkMaterial,createFoliageMaterial} from './vegetation.js';

// Golden plane, columnar lime, broad maple and copper beech. The autumn
// pigments are baked into the sprays so wind and snow use the city shaders.
const habits=[
  {tint:0xd19a3e,leaf:.38,spread:4.2},
  {tint:0x9aab52,leaf:.33,spread:2.05,height:12.4},
  {tint:0xd26932,leaf:.405,spread:3.85},
  {tint:0xa2763a,leaf:.365,spread:3.6}
];
const cache=[];
function prototype(index,far){
  const key=index+(far?4:0);
  if(!cache[key]){
    const tree=buildTreeVariantGeometries(index,120+index*17,{...habits[index],divergence:1.04,compactTwigs:true,far});
    // The shared tube writer winds its surface towards the centreline.
    const indices=tree.woodGeo.index.array;
    for(let i=0;i<indices.length;i+=3){
      const a=indices[i];indices[i]=indices[i+1];indices[i+1]=a;
    }
    const suffix=far?'stand':'detail';
    tree.woodGeo.name='Park timber '+suffix;
    tree.leafGeo.name='Park foliage '+suffix;
    cache[key]=tree;
  }
  return cache[key];
}

// A shared tuft of curved blades with a fixed base and a narrow tip.
function tuft(){
  const p=[],indices=[],uv=[];
  for(let i=0;i<15;i++){
    const a=2.4*i,x=Math.cos(a),z=Math.sin(a),h=.5+.36*Math.cos(i*4.3);
    const start=p.length/3;
    for(let k=0;k<=3;k++){
      const t=k/3,r=.13+.33*t*t,w=.025*(1-.98*t);
      for(const side of [-1,1]){
        p.push(x*r-z*w*side,h*t,z*r+x*w*side);
        uv.push((side+1)/2,t);
      }
      const j=start+k*2;
      if(k)indices.push(j-2,j-1,j,j,j-1,j+1);
    }
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(p,3));
  geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}
const blades=tuft();
const bladeMat=new T.MeshStandardMaterial({roughness:.88,side:T.DoubleSide});
const fallback=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide});
export function plantTree(part,at,a,detail){
  const index=Math.floor(a*17)%habits.length;
  const tree=prototype(index,!detail);
  const bark=typeof document==='undefined'?bladeMat:createBarkMaterial();
  const leaf=typeof document==='undefined'?fallback:createFoliageMaterial(tree.foliage,true);
  const width=1.14+.24*Math.sin(13*a),height=1.04+.18*Math.cos(21*a);
  const base=at(0,.01,0);
  part(tree.woodGeo,bark,base,width,height,width,0xc0ad95,a);
  part(tree.leafGeo,leaf,base,width,height,width,new T.Color(0xffffff).multiplyScalar(.92+.18*Math.sin(a*7)),a);
  if(detail)for(let j=0;j<7;j++){
    const r=.42+.31*Math.sin(j*4+a)**2;
    part(blades,bladeMat,at(r*Math.sin(j),.005,r*Math.cos(j)),.68,.22,.68,0x697737,j);
  }
}
export function plantRushes(part,at,a){
  for(let j=-1;j<=1;j++)
    part(blades,bladeMat,at(j*.32,-.21,.17*Math.cos(j+a)),1.1,1.3+.36*Math.sin(a+j),1.1,j?0x85803f:0x707535,a+j);
}

// Layered, cupped petals share a recessed centre and overlap at their rims.
function rosette(){
  const p=[],indices=[],colors=[];
  for(let i=0;i<13;i++){
    const a=2.4*i,r=1-i*.055,c=Math.cos(a),s=Math.sin(a);
    const start=p.length/3;
    for(let k=0;k<3;k++){
      const t=k*.5;
      for(let j=-1;j<=1;j++){
        const d=r*(.08+t*.92)*(1-.18*j*j),w=r*j*(.12+.48*t);
        p.push(d*c-w*s,t*(.49+i*.035)+.12*j*j,d*s+w*c);
        const value=.38+t*.62;
        colors.push(value,value,value);
      }
    }
    for(const n of [0,1,3,4]){
      const j=start+n;
      indices.push(j,j+1,j+3,j+3,j+1,j+4);
    }
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(p,3));
  geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}
const bloom=rosette();
const petalMat=new T.MeshStandardMaterial({roughness:.72,side:T.DoubleSide,vertexColors:true});
const spray=new T.PlaneGeometry(1,1);
spray.translate(0,.5,0);
spray.setAttribute('color',new T.Float32BufferAttribute([1,1,1,1,1,1,.46,.54,.35,.46,.54,.35],3));
const stem=new T.CylinderGeometry(.65,1,1,5,1,true);
export function roseBush({part,beam},at,j,k,h,a){
  const leaf=typeof document==='undefined'?fallback:createFoliageMaterial('ovate',true);
  const phase=a+j*5.7+k*1.7;
  const base=at(j,.2,k);
  for(let i=0;i<6;i++){
    const angle=phase+i*2.4,r=i===0?.08:.36;
    const u=j+r*Math.sin(angle),v=k+r*Math.cos(angle);
    const size=h*(1.46+.33*Math.sin(i+phase));
    const tip=at(u,.2+size,v);
    beam(base,tip,.018,.018,0x4a5729,bladeMat,stem);
    for(let n=0;n<3;n++){
      const rot=new T.Quaternion().setFromEuler(new T.Euler(.47,angle+n*2.4,0,'YXZ'));
      part(spray,leaf,base.clone().lerp(tip,n*.26),.64,.52,1,0x527638,rot);
    }
    if(i%2===0){
      const tilt=new T.Quaternion().setFromEuler(new T.Euler(.47,angle,.24,'YXZ'));
      part(bloom,petalMat,tip,.12,.14,.12,a>3?0xe43d53:0xffb498,tilt);
    }
  }
}
