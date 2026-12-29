import * as THREE from 'three';
import {baseRoom,finishRoom,ceilingLight} from './roomBase.js';
import {plaque,fabricationLab} from './campus.js';
import {escalatorFloor} from './publicAccessPlan.js';

// Model generation was unavailable. These original fittings use the existing
// batched kit; no new renderer, external assets or per-seat draw calls.
function seat(k,x,s,y=0,auditorium=false){
  k.ibox('fabric',0x773745,x,y+.48,s,.53,.16,.53);
  k.ibox('fabric',0x773745,x,y+.91,s+(auditorium?-.26:.26),.53,.8,.14);
  for(const a of [-1,1]){
    k.ibox('metal',0x30363c,x+a*.23,y+.23,s,.055,.46,.38);
    k.ibox('matte',0x30363c,x+a*.32,y+.7,s,.065,.08,.51);
  }
}
function table(k,x,s,w=2.4){
  k.ibox('satin',0xc6aa7c,x,.76,s,w,.065,1.1);
  for(const a of [-1,1])k.ibox('metal',0x354048,x+a*(w/2-.16),.36,s,.065,.72,.86);
  k.solid(x,s,w/2+.24,.77);
}
function shelf(k,x,s){
  k.ibox('satin',0xbba47d,x,1.2,s,3,2.4,.15);
  for(const a of [-1,1])k.ibox('satin',0xc6b18a,x+a*1.5,1.2,s,.08,2.4,.7);
  for(let row=0;row<5;row++){
    const y=.18+row*.43;
    k.ibox('satin',0xc6b18a,x,y,s,3,.06,.7);
    for(let i=0;i<24;i++){
      const h=.24+.025*(i%4);
      k.ibox('matte',[0x25445c,0x923c42,0xd7c8a9,0xc79943][(i+row)%4],x-1.37+i*.115,y+.035+h/2,s-.22,.1,h,.25);
    }
  }
  k.solid(x,s,1.76,.61);
}
function counter(k,x,s){
  k.ibox('satin',0xa78255,x,.48,s,5,.96,1.2);
  k.ibox('matte',0x303c43,x,1,s,5.15,.08,1.35);
  for(let i=0;i<30;i++)k.ibox('satin',0xd1ae79,x-2.42+i*.165,.5,s-.63,.09,.82,.055);
  k.solid(x,s,2.85,.9);
}
function liftLobby(k,spec){
  for(const x of [-.65,.65])k.ibox('metal',0xa6afb2,x,1.2,.15,1.26,2.4,.13);
  k.ibox('matte',0x26323b,0,2.61,.14,3.1,.3,.2);
  plaque(k,spec.lift.group==='arena'?'PUBLIC SPACES':'LIFTS · ALL PUBLIC LEVELS',0,2.62,.26,3,Math.PI);
  plaque(k,spec.name,0,3.35,spec.depth-.2,Math.min(11,spec.width-4));
  plaque(k,'ESTIMATED VISITOR LAYOUT',0,2.8,spec.depth-.2,6);
}

function escalators(base){
  const {kit:k,group}=base;
  const matrix=new THREE.Matrix4(),count=32;
  const steps=new THREE.InstancedMesh(new THREE.BoxGeometry(1.65,.12,.38),new THREE.MeshStandardMaterial({color:0x666d70,roughness:.65}),count*2);
  const noses=new THREE.InstancedMesh(new THREE.BoxGeometry(1.65,.02,.055),new THREE.MeshBasicMaterial({color:0xe9bf38}),count*2);
  steps.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  noses.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  steps.frustumCulled=noses.frustumCulled=false;
  group.add(steps,noses);
  for(const x of [-8,8]){
    for(const side of [-1,1]){
      const railX=x+side*1.04;
      k.irod('metal',0x69757c,railX,.8,12,railX,5.25,24,.055);
      k.irod('matte',0x242b2f,railX,1.04,12,railX,5.49,24,.07);
      for(let j=0;j<=12;j+=2)k.ibox('metal',0x69757c,railX,.5+j*4.45/12,12+j,.07,1,.08);
    }
    k.ibox('metal',0x737b80,x,4.39,25,1.7,.12,2);
    for(const side of [-1,1]){
      k.ibox('metal',0x69757c,x+side*1.04,4.98,25,.07,1.06,2);
      k.solid(x+side*1.04,18,.2,6);
    }
    k.solid(x,26.15,1.1,.15);
    plaque(k,x>0?'UP · NEXT LEVEL':'DOWN · ARRIVALS',x,2.3,10.6,3.5);
    if(x>0)plaque(k,'CONTINUE · USE ARROW CONTROL',x,6.1,26,4);
  }
  group.userData.breeze=time=>{
    for(let lane=0;lane<2;lane++)for(let j=0;j<count;j++){
      const distance=THREE.MathUtils.euclideanModulo(j*.375+time*(lane?.7:-.7),12);
      const x=lane?8:-8,s=12+distance,y=distance*4.45/12;
      matrix.makeTranslation(x,y-.06,-s);steps.setMatrixAt(lane*count+j,matrix);
      matrix.makeTranslation(x,y+.008,-s+.16);noses.setMatrixAt(lane*count+j,matrix);
    }
    steps.instanceMatrix.needsUpdate=noses.instanceMatrix.needsUpdate=true;
  };
  group.userData.breeze(0);
}

export function buildPublicRoom(id,surfaces,spec){
  const base=baseRoom(spec,surfaces,{glazed:false,ceiling:spec.kind==='cinema'?0x20232b:0xc9cbc5});
  const {kit:k,group,w,d,h}=base;
  group.name=id;
  liftLobby(k,spec);
  // Readable fixtures, two real lights; the existing room environment supplies fill.
  for(let s=5;s<d;s+=7)for(const x of [-w*.28,w*.28])ceilingLight(k,x,s,h-.18,3,.2);
  k.lamp(0xffefd7,50,Math.max(w,d),-w*.22,h-.6,d*.3);
  k.lamp(0xe4efff,50,Math.max(w,d),w*.22,h-.6,d*.72);
  if(spec.kind==='library'){
    for(const x of [-11,11])for(const s of [7,13,19])shelf(k,x,s);
    for(const x of [-5.5,5.5])for(const s of [9,18,25]){
      table(k,x,s);seat(k,x,s+1.4);k.solid(x,s+1.4,.6,.7);
    }
    plaque(k,'QUIET STUDY',-10,2.9,d-.3,5);
    plaque(k,'BOOKS · ARCHITECTURE & BUSINESS',9,2.9,d-.3,8);
  }else if(spec.kind==='workshop'){
    // Existing CAT kit is kept in its own local frame and its collision moves with it.
    const lab=new THREE.Group();
    const local=new (k.constructor)(surfaces);fabricationLab(local);
    lab.add(local.flush());lab.position.x=-11.5;group.add(lab);
    for(const [a,b,c,e] of local.obstacles)k.obstacles.push([a+lab.position.x,b+lab.position.x,c,e]);
    // The CAT partition sits off the central aisle, with a doorway at s=4..7.
    for(const s of [9,17,23])table(k,-8,s,5);
    for(const s of [19,24]){
      k.ibox('satin',0xd5d9d4,7,.6,s,3,1.2,1.3);
      k.ibox('metal',0x3e4951,7,1.27,s,3.25,.18,1.4);
      k.ibox('matte',0x27323d,7,1.65,s+.45,2.5,.65,.32);
      k.solid(7,s,1.9,.95);
    }
    plaque(k,'PRINT · MODEL MAKING',-8,3,d-.2,7);
  }else if(spec.kind==='teaching'){
    for(const side of [-1,1]){
      for(const s of [8,17,26]){
        // Clear entrances at either end of each side classroom, not painted doors.
        k.ibox('matte',0xced3cf,side*4,1.6,s+2,.16,3.2,5);
        k.solid(side*4,s+2,.28,2.7);
        for(const x of [side*8,side*13]){
          table(k,x,s);seat(k,x,s+1.3);k.solid(x,s+1.3,.6,.7);
        }
        plaque(k,'SEMINAR '+(side>0?'B':'A')+Math.round(s/8),side*10,2.6,s+4.4,5);
        k.ibox('matte',0xf3f0e2,side*10,1.9,s+4.55,5,1.8,.08);
      }
    }
  }else if(spec.kind==='food'||spec.kind==='foyer'){
    for(const x of [-w*.3,w*.3]){
      counter(k,x,d-5);
      plaque(k,spec.kind==='food'?'CAFE · FOOD & DRINK':'BOX OFFICE · REFRESHMENTS',x,2.8,d-3.5,7);
    }
    for(const x of [-5,5])for(const s of spec.escalators?[7,33]:[6,11]){
      table(k,x,s,2);seat(k,x,s+1.3);k.solid(x,s+1.3,.6,.7);
    }
  }else if(spec.kind==='shops'){
    const labels=['FASHION','BOOKS','GIFTS','HOME','SHOES'];
    for(const side of [-1,1])for(let i=0;i<5;i++){
      const x=side*12,s=7+i*7;
      k.ibox('matte',0x2d3f4b,x,1.6,s,4,3.2,5.2);
      k.solid(x,s,2.3,2.85);
      k.box(base.S.glass,x-side*2.03,1.5,s,.05,2.6,4.5);
      for(let j=-1;j<=1;j++)k.ibox('satin',[0x9b6949,0x568378,0xd1bd85][(i+j+3)%3],x-side*1.7,.85,s+j*1.2,.35,1.4,.65);
      plaque(k,labels[i],x-side*2.1,3.65,s,4.8,side>0?-Math.PI/2:Math.PI/2);
    }
    plaque(k,'LIFTS · STEP-FREE TO EVERY LEVEL',0,3.8,7.5,6);
  }else if(spec.kind==='arena'||spec.kind==='cinema'){
    const cinema=spec.kind==='cinema';
    const start=cinema?11:16,rows=cinema?9:14;
    for(let row=0;row<rows;row++){
      const s=start+row*(cinema?1.5:2.5),rise=row*.22;
      for(const side of [-1,1]){
        const half=cinema?6:11,x=side*(half+2);
        k.ibox('matte',0x40434a,x,rise/2,s,half*2,rise+.02,cinema?1.4:2.3);
        k.solid(x,s,half+.2,cinema?.72:1.2);
        for(let i=0;i<(cinema?12:22);i++)seat(k,side*(3+i*.88),s,rise,true);
      }
    }
    k.ibox('matte',0x20252d,0,cinema?4:1,d-8,cinema?23:32,cinema?8:2,cinema?.2:10);
    k.solid(0,d-8,cinema?11.7:16.3,cinema?.4:5.3);
    if(cinema){
      k.ibox('glow',0xb0bec3,0,4.6,d-8.15,21,5.5,.04);
      plaque(k,'CINEMA · NO FILM PLAYING',0,3.5,d-8.2,10);
    }else{
      for(const x of [-16,16])k.ibox('metal',0x272d32,x,9,d-10,.5,18,.5);
      k.ibox('metal',0x272d32,0,18,d-10,32,.5,.5);
      plaque(k,'WEMBLEY ARENA',0,10,d-.3,24);
      for(let s=10;s<d;s+=10)k.ibox('matte',0xbcbab1,0,h-.6,s,w,.8,.6);
    }
    for(const side of [-1,1])plaque(k,'EXIT · FOYER',side*(w/2-3),2.5,2,4,Math.PI);
  }
  if(spec.escalators)escalators(base);
  if(spec.links?.some(link=>link.arrivalFloor>0))plaque(k,'DOWN ESCALATOR · USE ARROW',-8,2.8,5.5,4);
  const room=finishRoom(base);
  if(spec.escalators){
    room.floorAt=escalatorFloor;
    room.beltAt=(x,s)=>s>12&&s<24&&(Math.abs(x-8)<.8||Math.abs(x+8)<.8)?(x>0?.7:-.7):0;
  }
  return room;
}
