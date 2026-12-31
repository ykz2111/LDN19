import * as THREE from 'three';
import {baseRoom,finishRoom,ceilingLight,doormat} from './roomBase.js';
import {plaque,fabricationLab} from './campus.js';
import {plant,canvasTexture,fitText} from './interiorKit.js';
import {campusLevel,escalatorFloor,onTread} from './publicAccessPlan.js';
import {campusStairs,lectureRoom} from './campusFloors.js';
import {campusModel} from '../assets/meshes/campus.js';
import {createHeroProp,heroTemplate} from './heroProps.js';

// The campus breakout area reuses the already-loaded timber and planter GLBs.
// Fit the whole centred template, not individual meshes or the asset pivot.
function breakout(k,group,x,s){
  for(const [kind,offset,width] of [['seating',0,4.2],['planter',-3.2,1.56],['planter',3.2,1.56]]){
    const model=createHeroProp(kind);
    if(!model)continue;
    const {size}=heroTemplate(kind);
    const anchor=new THREE.Group(),scale=width/Math.max(size.x,size.z);
    anchor.add(model);anchor.position.set(x+offset,0,-s);anchor.scale.setScalar(scale);
    if(size.z>size.x)anchor.rotation.y=Math.PI/2;
    group.add(anchor);
    k.solid(x+offset,s,width/2+.18,Math.min(size.x,size.z)*scale/2+.2);
  }
}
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
  if(spec.lift.group!=='campus'){
    plaque(k,spec.name,0,3.72,spec.depth-.2,Math.min(8.4,spec.width-6));
    plaque(k,'ESTIMATED VISITOR LAYOUT',0,2.45,spec.depth-.2,5.6);
  }
}

// Every public room receives a threshold at the lift-bank / entry line: a metal
// sill, a contrasting safety edge and a named entry mat. Checked by
// tools/districtAudit.test.mjs so a new public room cannot omit one.
function entryThreshold(k,spec,level){
  const accent=level?.accent??'#b08a54';
  const accentHex=parseInt(accent.slice(1),16);
  const group=spec.lift?.group;
  const title=level?`${level.code} · ${level.name}`
    :group==='arena'?(spec.kind==='arena'?'SSE ARENA · AUDITORIUM':'SSE ARENA · FOYER')
    :group==='outlet'?(spec.kind==='cinema'?'LEVEL 4 · CINEMA'
      :spec.kind==='cinema-lobby'?'LEVEL 4 · CINEMA LOBBY'
      :spec.kind==='food'?'OUTLET · DINING TERRACE':'OUTLET · SHOPPING')
    :spec.name.toUpperCase();
  k.ibox('satin',0x9aa3a8,0,.008,.34,2.9,.016,.22);
  k.ibox('matte',accentHex,0,.006,.49,2.6,.012,.055);
  const mat=doormat(k,title,'REPRESENTATIVE INTERIOR · ESTIMATED',accent,2.35,.82);
  mat.name='entry-threshold';
  mat.userData.threshold=true;
  return mat;
}

function campusSpaceBuilder(group,kit){
  const geometry=new THREE.BoxGeometry(1,1,1);
  const material=new THREE.MeshStandardMaterial({color:0xb9c0c1,roughness:.74,metalness:.03});
  const pose=new THREE.Object3D();
  return (id,walls)=>{
    const area=new THREE.Group();area.name=id;
    const partitions=new THREE.InstancedMesh(geometry,material,walls.length);
    walls.forEach(([x,s,w,d,h=2.8],i)=>{
      pose.position.set(x,h/2,-s);pose.scale.set(w,h,d);pose.updateMatrix();
      partitions.setMatrixAt(i,pose.matrix);
      kit.solid(x,s,w/2+.1,d/2+.1);
    });
    partitions.instanceMatrix.setUsage(THREE.StaticDrawUsage);
    partitions.castShadow=true;partitions.receiveShadow=true;partitions.computeBoundingSphere();
    area.add(partitions);group.add(area);return area;
  };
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

// Original illustrative one-sheet art for the cinema lobby lightboxes. Text and
// colour blocks only; no film artwork, poster or logo is reproduced.
function cinemaPoster(title,sub,tint,second){
  return canvasTexture(384,544,(g,w,h)=>{
    g.fillStyle='#111419';g.fillRect(0,0,w,h);
    g.fillStyle=tint;g.fillRect(0,0,w,h*.64);
    g.fillStyle=second;g.beginPath();g.arc(w/2,h*.62,w*.36,Math.PI,0);g.fill();
    g.fillStyle='#181c22';g.fillRect(0,h*.6,w,h*.05);
    fitText(g,title,w/2,h*.75,w-40,44,'#f5ead0',800);
    fitText(g,sub,w/2,h*.85,w-64,24,'#ffd33b',700);
  });
}

export function buildPublicRoom(id,surfaces,spec){
  const base=baseRoom(spec,surfaces,{glazed:false,floorOpening:spec.stairwell?.opening,
    ceiling:spec.kind==='cinema'?0x20232b:spec.kind==='cinema-lobby'?0x2c2f36:0xc9cbc5});
  const {kit:k,group,w,d,h}=base;
  group.name=id;
  if(spec.lift)liftLobby(k,spec);
  else {
    plaque(k,spec.name.toUpperCase(),0,Math.min(h-.55,3.6),d-.17,Math.min(12,w-4));
    plaque(k,'ESTIMATED VISITOR LAYOUT',0,Math.min(h-1.15,2.9),d-.17,6);
  }
  const level=campusLevel(id);
  entryThreshold(k,spec,level);
  const campusSpace=level?campusSpaceBuilder(group,k):null;
  const zones=[];
  // One door schedule drives the corridor plates, coloured reveals and room
  // readout. The trim sits over the opening, clear of the walking surface.
  function entrance(name,side,inner,outer,front,rear,s,gap){
    zones.push({name,side,inner,outer,front,rear});
    const x=side*inner;
    for(const dir of [-1,1]){
      k.ibox('satin',0x1e3549,x,1.35,s+dir*gap/2,.21,2.7,.1);
      k.ibox('gloss',level.accent,x-side*.111,1.35,s+dir*gap/2,.015,2.7,.055);
    }
    k.ibox('satin',0x1e3549,x,2.53,s,.21,.46,gap+.1);
    plaque(k,name.toUpperCase(),x-side*.12,2.53,s,gap-.04,-side*Math.PI/2,level.accent);
    k.ibox('satin',level.accent,x,.006,s,.27,.012,gap);
  }
  const corridor=spec.lecture?.front??d;
  if(level){
    if(!spec.lecture)plaque(k,level.label.toUpperCase(),0,2.5,d-.17,7.8,0,level.accent);
    if(spec.stairwell)campusStairs(base,level);
    else {
      const span=5.75;
      for(const x of [-2.4,2.4])k.irod('metal',0x293848,x,h,5,x,3.36,5,.018);
      k.ibox('matte',0x122339,0,3.12,5,span,.81,.11);
      plaque(k,level.label,0,3.12,4.93,span,0,level.accent);
      plaque(k,level.code+'   /   LIFTS ↑',0,3.12,5.07,span,Math.PI,level.accent);
    }
    for(const side of [-1,1]){
      k.ibox('satin',0x425569,side*1.68,.005,corridor/2,.045,.009,corridor-.7);
      k.ibox('satin',level.accent,side*1.75,.005,corridor/2,.075,.009,corridor-.7);
    }
  }
  // Readable fixtures, two real lights; the existing room environment supplies fill.
  for(let s=5;s<corridor;s+=7)for(const x of [-w*.28,w*.28])ceilingLight(k,x,s,h-.18,3,.2);
  k.lamp(0xffefd7,50,Math.max(w,d),-w*.22,h-.6,corridor*.3);
  k.lamp(0xe4efff,50,Math.max(w,d),spec.lecture?3.3:w*.22,h-.6,spec.lecture?37:d*.72);
  if(spec.kind==='library'){
    for(const x of [-11,11])for(const s of [5,11,17])shelf(k,x,s);
    for(const x of [-5.5,5.5])for(const s of [8.5,15]){
      table(k,x,s);seat(k,x,s+1.4);k.solid(x,s+1.4,.6,.7);
    }
    for(const s of [21.5,26]){
      for(const x of [-11,-7]){
        table(k,x,s);seat(k,x,s+1.4);k.solid(x,s+1.4,.6,.7);
        k.ibox('satin',0x53787c,x,1.01,s-.46,2.4,.48,.06);
        k.ibox('matte',0xefe9d2,x,.804,s,.44,.022,.32,.13);
      }
      table(k,10,s,5.2);
      for(const x of [8,9,10,11,12]){
        seat(k,x,s+1.4);k.solid(x,s+1.4,.45,.61);
        k.ibox('matte',0xedece2,x,.804,s,.4,.022,.28,x*.14);
      }
    }
    campusSpace('campus-library-stacks',[
      [-13,10,.12,3.8,1.9],[-13,16,.12,3.8,1.9],[13,10,.12,3.8,1.9],[13,16,.12,3.8,1.9]
    ]);
    campusSpace('campus-quiet-study',[
      [-9.5,18.9,10.2,.14,2.7],[-14.6,24, .14,10.2,2.7],[-9.5,29.1,10.2,.14,2.7],
      [-4.4,20.2,.14,2.6,2.7],[-4.4,27.8,.14,2.6,2.7]
    ]);
    campusSpace('campus-group-study',[
      [9.5,18.9,10.2,.14,2.7],[14.6,24,.14,10.2,2.7],[9.5,29.1,10.2,.14,2.7],
      [4.4,20.2,.14,2.6,2.7],[4.4,27.8,.14,2.6,2.7]
    ]);
    for(const side of [-1,1]){
      entrance(side<0?'Quiet study':'Group study',side,4.4,14.6,18.9,29.1,24,5);
      zones.push({name:'Library stacks',side,inner:7,outer:14.6,front:3,rear:18.9});
      plaque(k,side<0?'QUIET STUDY':'GROUP STUDY',side*9.5,2.13,18.8,5.2,0,level.accent);
      plaque(k,side<0?'ARCHITECTURE':'BUSINESS',side*11,2.53,4.8,3.5,0,level.accent);
    }
  }else if(spec.kind==='workshop'){
    // Existing CAT kit is kept in its own local frame and its collision moves with it.
    const lab=new THREE.Group();
    const local=new (k.constructor)(surfaces);fabricationLab(local,false);
    lab.add(local.flush());lab.position.x=-11.5;group.add(lab);
    for(const [a,b,c,e] of local.obstacles)k.obstacles.push([a+lab.position.x,b+lab.position.x,c,e]);
    // Two separately entered workshops sit behind the central, step-free aisle.
    campusSpace('campus-cat-lab',[
      [9.5,4.7,10.2,.14,2.8],[14.6,15.1,.14,20.8,2.8],[9.5,25.5,10.2,.14,2.8],
      [4.4,15.1,.14,14.4,2.8]
    ]);
    campusSpace('campus-print-room',[
      [-9.5,4.7,10.2,.14,2.8],[-14.6,15.1,.14,20.8,2.8],[-9.5,25.5,10.2,.14,2.8],
      [-4.4,15.1,.14,14.4,2.8]
    ]);
    for(const s of [9,17,22])table(k,-8,s,5);
    for(const x of [-7,-11.5]){
      campusModel(group,'plotter',x,0,24.45);
      k.solid(x,24.4,1.19,.74);
    }
    campusModel(group,'maquette',-8,.793,17,.92);
    for(const s of [12,20]){
      k.ibox('matte',0x303b43,-11,.68,s,3.8,1.36,1.05);
      k.ibox('metal',0x92999b,-11,1.42,s,3.9,.12,1.1);
      for(let i=0;i<5;i++)k.ibox('satin',[0x76979b,0xb7b2a7,0x59666e][i%3],-12.4+i*.7,1.52,s,.55,.09,.78);
      k.solid(-11,s,2.1,.72);
    }
    for(const side of [-1,1]){
      const name=side<0?'Print & model making':'CAT Lab';
      entrance(name,side,4.4,14.6,4.7,25.5,6.3,3.2);
      plaque(k,name.toUpperCase(),side*9.5,2.08,4.6,6.2,0,level.accent);
    }
  }else if(spec.kind==='teaching'){
    for(const [row,s] of [8,17,26].entries()){
      const walls=[];
      for(const side of [-1,1]){
        const x=side*10.4,inner=side*5.2,outer=side*15.6;
        walls.push([outer,s,.14,6.8,3.05]);
        walls.push([side*10.4,s-3.4,10.4,.14,3.05],[side*10.4,s+3.4,10.4,.14,3.05]);
        walls.push([inner,s-2.4,.14,2.0,3.05],[inner,s+2.4,.14,2.0,3.05]);
        // One desk row per room, set north of the door axis so the entrance
        // from the corridor stays clear all the way to the teaching wall.
        for(const x of [side*8,side*13]){
          table(k,x,s-2.65);
          const chairS=s-1.75;
          seat(k,x,chairS);k.solid(x,chairS,.6,.7);
        }
        const name='Seminar '+(side>0?'B':'A')+(row+1);
        entrance(name,side,5.2,15.6,s-3.4,s+3.4,s,2.8);
        plaque(k,name.toUpperCase(),x,2.22,s-3.49,4,0,level.accent);
        k.ibox('metal',0x36434b,x,1.8,s+3.25,5.15,1.92,.1);
        k.ibox('matte',0xf3f0e2,x,1.8,s+3.18,5,1.8,.08);
      }
      campusSpace('campus-seminar-'+(row+1),walls);
    }
  }else if(spec.kind==='food'&&spec.lift?.group==='campus'){
    for(const x of [-8.7,8.7])breakout(k,group,x,8.6);
    counter(k,8.35,d-5);
    campusModel(group,'espresso',8.35,1.04,d-5);
    plaque(k,'MARYLEBONE CAFÉ  /  FOOD & DRINK',8.8,2.22,21.99,7);
    campusSpace('campus-cafe',[
      [8.8,12.1,10.0,.14,2.8],[13.8,17.1,.14,10.0,2.8],[8.8,22.1,10.0,.14,2.8],
      [3.8,14.4,.14,2.3,2.8],[3.8,19.8,.14,2.3,2.8]
    ]);
    campusSpace('campus-student-common',[
      [-8.8,12.1,10.0,.14,2.5],[-13.8,17.1,.14,10.0,2.5],[-8.8,22.1,10.0,.14,2.5],
      [-3.8,14.4,.14,2.3,2.5],[-3.8,19.8,.14,2.3,2.5]
    ]);
    for(const x of [-9,-6])for(const s of [15,19]){
      table(k,x,s,2.2);seat(k,x,s+1.2);seat(k,x,s-1.2,0,true);k.solid(x,s,1.2,1.7);
    }
    for(const x of [5.4,10.4]){
      table(k,x,15,2);seat(k,x,16.2);k.solid(x,16.2,.6,.7);
    }
    for(const side of [-1,1]){
      const name=side<0?'Student common room':'Marylebone café';
      entrance(name,side,3.8,13.8,12.1,22.1,17.1,3.1);
      plaque(k,name.toUpperCase(),side*8.8,1.94,12,5.75,0,level.accent);
    }
  }else if(spec.kind==='food'){
    for(const x of [-w*.3,w*.3]){
      counter(k,x,d-5);plaque(k,'CAFE · FOOD & DRINK',x,2.8,d-3.5,7);
    }
    for(const x of [-5,5])for(const s of spec.escalators?[7,33]:[6,11]){
      table(k,x,s,2);seat(k,x,s+1.3);k.solid(x,s+1.3,.6,.7);
    }
    if(spec.lift?.group==='outlet'){
      // Cabana Unit 67a storefront portal on the left rear terrace & open-air wayfinding
      const cx=-9.2, cs=37.8;
      for(const side of [-1,1]){
        k.ibox('matte',0x13263a,cx+side*2.1,1.9,cs,.38,3.8,.32);
        k.ibox('glow',0xffd23f,cx+side*1.75,1.8,cs-.14,.14,2.5,.04);
      }
      k.ibox('matte',0x111c2b,cx,3.85,cs,4.6,.46,.34);
      plaque(k,'CABANA · RIO STREET FOOD · UNIT 67A',cx,4.45,cs-.1,5.2,0,'#45a6dd');
      plaque(k,'LEVEL 2 TERRACE · LIFTS & ESCALATORS TO L4 CINEMA ↑',0,4.2,10.5,8.4,0,'#ffd33b');
      // Open-air terrace glass balustrade along the Boulevard overlook
      k.ibox('metal',0x2c343c,0,1.08,d-.35,w-4,.08,.08);
      for(let rx=-12;rx<=12;rx+=4)k.ibox('metal',0x2c343c,rx,.54,d-.35,.07,1.08,.07);
    }
  }else if(spec.kind==='cabana-terrace'){
    // Cabana Rio Street Food (Unit 67a, July/Dec 2019 LDO directory & June 2019 terrace photo):
    // Churrasco rotisserie grill & Rio tile bar on the right, colourful distressed-timber booths
    // on the left, hanging tropical festoon lights & Boulevard terrace balcony ahead.
    const rioBlue=0x1e7fb0, marigold=0xe8a829, teak=0x8e5d38, charcoal=0x222830;
    // Right-hand Brasilian barbecue pass & tiled bar (clear of central x=0 spine)
    k.ibox('satin',rioBlue,6.8,.54,11.5,2.2,1.08,9.2);k.solid(6.8,11.5,1.25,4.75);
    k.ibox('satin',teak,6.8,1.12,11.5,2.4,.08,9.4);
    // Copper churrasco rotisserie hood & glowing charcoal bed behind the pass
    k.ibox('metal',0xb56d3b,8.8,2.65,12.2,1.9,1.15,5.4);
    k.ibox('glow',0xff8638,9.1,1.18,12.2,.85,.22,4.2);
    k.ibox('matte',charcoal,9.2,.56,12.2,1.5,1.12,5.6);k.solid(9.2,12.2,.85,2.9);
    for(const bs of [7.8,9.6,11.4,13.2,15.0]){
      k.icyl('metal',0x2e353d,5.15,.38,bs,.06,.76);
      k.icyl('fabric',marigold,5.15,.78,bs,.21,.09);
      k.solid(5.15,bs,.28,.28);
    }
    plaque(k,'CABANA · BRASILIAN BARBECUE · UNIT 67A',6.6,3.35,11.5,7.2,-Math.PI/2,'#45a6dd');
    // Left-hand colourful Rio street-food dining booths
    for(const [i,bs] of [6.2,10.6,15.0].entries()){
      const seatCol=i%2?rioBlue:0xc94f38;
      table(k,-6.4,bs,2.3);
      for(const dir of [-1,1]){
        k.ibox('fabric',seatCol,-6.4,.46,bs+dir*1.18,2.3,.48,.58);
        k.ibox('fabric',marigold,-6.4,.92,bs+dir*1.42,2.3,.52,.14);
      }
      k.solid(-6.4,bs,1.35,1.65);
    }
    // Covered Boulevard Terrace overlook along rear glazed wall (s = 17.6..19.6)
    k.ibox('metal',charcoal,0,1.08,19.4,18,.08,.08);
    for(let tx=-8;tx<=8;tx+=2)k.ibox('metal',charcoal,tx,.54,19.4,.07,1.08,.07);
    for(const wx of [-6,0,6])k.ibox('glow',0xd9ebf4,wx,2.2,19.76,5.4,3.4,.06);
    plaque(k,'BOULEVARD TERRACE OVERLOOK · EST. LAYOUT',0,3.82,19.55,8.2,0,'#ffd23f');
    plant(k,-9.4,3.6,1.15);plant(k,9.4,3.6,1.15);plant(k,-9.4,17.8,1.2);
    for(const ls of [5.5,10.5,15.5]){
      ceilingLight(k,0,ls,h-.18,4.6,.18);
      for(const lx of [-3.6,3.6])k.iball('glow',0xffdc96,lx,h-.55,ls,.26,.32,.26);
    }
  }else if(spec.kind==='foyer'){
    for(const x of [-w*.3,w*.3]){
      counter(k,x,d-5);
      plaque(k,x<0?'BOX OFFICE · ACCESSIBLE TICKETS':'MERCHANDISE & REFRESHMENTS',x,2.8,d-3.5,7);
    }
    for(const x of [-5,5])for(const s of [6,11]){
      table(k,x,s,2);seat(k,x,s+1.3);k.solid(x,s+1.3,.6,.7);
    }
    // Step-free auditorium & accessible viewing bay directory + acoustic ceiling baffles
    plaque(k,'STEP-FREE LIFT TO AUDITORIUM & ACCESSIBLE VIEWING BAYS',0,3.85,d-.35,10.5,0,'#5bb4e5');
    for(let bx=-14;bx<=14;bx+=3.5)k.ibox('satin',0x323942,bx,h-.25,d/2,.16,.38,d-3);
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
    // Open-air retail street canopy beams & multi-level wayfinding totem (off central aisle)
    for(let rs=8;rs<=38;rs+=6)k.ibox('metal',0x343d46,0,h-.32,rs,w-1.2,.24,.22);
    k.ibox('matte',0x182028,-3.8,1.55,8.5,.95,3.1,.32);k.solid(-3.8,8.5,.58,.26);
    plaque(k,'L1 GALLERY · L2 CABANA & DINING · L4 CINEMA',-3.8,2.45,8.3,2.8,0,'#ffd33b');
    plaque(k,'LIFTS · STEP-FREE TO EVERY LEVEL',0,3.8,7.5,6);
  }else if(spec.kind==='arena'||spec.kind==='cinema'){
    const cinema=spec.kind==='cinema';
    const start=cinema?11:16,rows=cinema?9:14,rowStep=cinema?1.5:2.5;
    for(let row=0;row<rows;row++){
      const s=start+row*rowStep,rise=row*.22;
      for(const side of [-1,1]){
        const half=cinema?6:11,x=side*(half+2);
        k.ibox('matte',0x40434a,x,rise/2,s,half*2,rise+.02,cinema?1.4:2.3);
        k.solid(x,s,half+.2,cinema?.72:1.2);
        for(let i=0;i<(cinema?12:22);i++)seat(k,side*(3+i*.88),s,rise,true);
        // Low-level step lights mark each tier edge along the central aisle.
        k.ibox('glow',0xffd8a0,side*2.5,rise+.026,s-(cinema?.7:1.15)+.05,.34,.02,.035);
      }
    }
    // Guarded handrails follow the two aisle edges from the entry to the top tier.
    for(const side of [-1,1]){
      const railX=side*2.25;
      k.irod('metal',0x7d868c,railX,.94,start-1.3,railX,.94+(rows-1)*.22,start+(rows-1)*rowStep,.03);
      for(let row=0;row<rows;row+=2){
        const s=start+row*rowStep,rise=row*.22;
        k.ibox('metal',0x5c656b,railX,rise+.47,s,.045,.94,.045);
      }
    }
    k.ibox('matte',0x20252d,0,cinema?4:1,d-8,cinema?23:32,cinema?8:2,cinema?.2:10);
    k.solid(0,d-8,cinema?11.7:16.3,cinema?.4:5.3);
    if(cinema){
      k.ibox('glow',0xb0bec3,0,4.6,d-8.15,21,5.5,.04);
      plaque(k,'CINEMA · NO FILM PLAYING',0,3.5,d-8.2,10);
      plaque(k,'AUDITORIUM · ESTIMATED LAYOUT',0,2.6,4.1,7);
    }else{
      // Step-free accessible wheelchair viewing bays at the front of both lower tiers
      // (x = ±7.2, s = 12.6), keeping central aisle |x| < 2.25 and lateral gangways clear.
      for(const side of [-1,1]){
        const ax=side*7.2, as=12.6;
        k.ibox('satin',0x2c4a63,ax,.03,as,6.4,.06,2.3);
        // Front glazed safety rail & companion seating
        k.ibox('metal',0x7d8892,ax,.92,as+1.12,6.4,.06,.06);
        k.ibox('gloss',0x56768c,ax,.48,as+1.12,6.2,.82,.04);
        k.solid(ax,as+1.12,3.25,.16);
        seat(k,ax-side*2.1,as-.35,0,true);
        k.solid(ax-side*2.1,as-.35,.45,.45);
        plaque(k,'ACCESSIBLE VIEWING BAY · STEP-FREE',ax,1.35,as+1.14,4.4,Math.PI,'#4aa3df');
        // Outer tier circulation gangway markers, handrails & illuminated vomitory portals
        const gx=side*27.5;
        k.irod('metal',0x7d868c,gx,.95,14,gx,.95,50,.032);
        for(const [bi,bs] of [18,30,42].entries()){
          k.ibox('matte',0x1c2229,side*(w/2-.18),2.2,bs,.24,3.4,2.6);
          k.ibox('glow',0xffd596,side*(w/2-.32),3.75,bs,.08,.12,2.1);
          plaque(k,`BLOCK ${side<0?'A':'B'}${bi+1} · TIER PORTAL`,side*(w/2-.35),3.25,bs,2.6,side>0?-Math.PI/2:Math.PI/2,'#e5a93c');
        }
      }
      // Concert rigging: line-array PA clusters, lighting spots & stage wedges
      for(const x of [-16,16])k.ibox('metal',0x272d32,x,9,d-10,.5,18,.5);
      k.ibox('metal',0x272d32,0,18,d-10,32,.5,.5);
      for(const side of [-1,1]){
        for(let boxIdx=0;boxIdx<6;boxIdx++){
          k.ibox('matte',0x15181d,side*13.5,16.4-boxIdx*.52,d-10.2,1.35,.46,.95);
        }
      }
      for(let lx=-12;lx<=12;lx+=4){
        k.icyl('metal',0x232830,lx,17.55,d-10,.18,.44);
        k.icyl('glow',0xffe6b3,lx,17.31,d-10,.15,.05);
      }
      plaque(k,'THE SSE ARENA, WEMBLEY',0,10,d-.3,24);
      for(let s=10;s<d;s+=10)k.ibox('matte',0xbcbab1,0,h-.6,s,w,.8,.6);
    }
    for(const side of [-1,1])plaque(k,'EXIT · FOYER',side*(w/2-3),2.5,2,4,Math.PI);
  }else if(spec.kind==='cinema-lobby'){
    // Representative cinema foyer at the Level 4 entrance: box office,
    // concessions and the Screen 1 doorway. Fit-out and dimensions are
    // estimates from current visitor guides; no 2019 foyer plan exists.
    const charcoal=0x1e2228, yellow='#ffd33b';
    // Concessions counter, back bar and menu boards on the rear right.
    const cx=7.6;
    counter(k,cx,23.2);
    k.ibox('matte',charcoal,cx,3.03,22.0,7.9,.94,.08);
    plaque(k,'CONCESSIONS · POPCORN · DRINKS · PICK & MIX',cx,3.03,21.94,7.6,0,yellow);
    k.ibox('matte',0x23272d,cx,.56,27.25,5.6,1.12,.75);k.solid(cx,27.25,2.85,.44);
    k.ibox('satin',0x343a42,cx,1.15,27.25,5.7,.06,.83);
    for(const x of [5.6,6.75,7.9]){
      k.ibox('matte',0x2a2e34,x,1.62,27.28,.95,.9,.52);
      k.ibox('glow',0xffc964,x,1.58,27.0,.74,.56,.04);
      k.iball('satin',0xf0c869,x,2.11,27.28,.66,.17,.4);
    }
    for(const x of [9.0,9.8]){
      k.ibox('matte',0x22262b,x,1.9,27.3,.56,1.5,.48);
      k.ibox('glow',0x9fd2e8,x,2.35,27.04,.3,.5,.04);
      k.ibox('metal',0xaab1b6,x,1.36,27.02,.16,.16,.1);
    }
    plaque(k,'CINEWORLD · CONCESSIONS · EST.',8.0,4.75,27.7,7.4,0,yellow);
    for(const [x,colour] of [[5.7,0xffe2a8],[7.6,0xbfe3f2],[9.5,0xffd0dc]]){
      k.ibox('matte',0x15181c,x,3.55,27.74,1.52,.86,.08);
      k.ibox('glow',colour,x,3.55,27.7,1.34,.7,.03);
    }
    for(const x of [5.2,7.0]){
      k.icyl('metal',0x8d9499,x,.52,20.9,.045,1.04);
      k.icyl('satin',0x24282d,x,.04,20.9,.2,.08);
      k.solid(x,20.9,.18,.18);
    }
    k.irod('fabric',0x7d2c3a,5.2,.95,20.9,7.0,.95,20.9,.035);
    // Pick & mix stand facing the promenade.
    k.ibox('satin',0x2b2f35,12.55,.68,18.4,1.24,1.36,.82);k.solid(12.55,18.4,.68,.47);
    for(let i=0;i<3;i++)for(let j=0;j<3;j++)
      k.ibox('satin',[0xd65a7c,0xe6a23c,0x71b06b,0x8a7ccc,0xe8d45a,0xd96148][(i*2+j)%6],
        11.9,1.02+j*.42,18.02+i*.38,.07,.36,.34);
    plaque(k,'PICK & MIX',11.88,2.5,18.4,2.0,-Math.PI/2,yellow);
    // Box office and ticket collection screens on the left.
    const bx=-10.4, bs=9.2;
    counter(k,bx,bs);
    plaque(k,'BOX OFFICE · TICKETS · COLLECT',bx,2.95,bs-1.35,6.2,0,yellow);
    for(const x of [-11.9,-10.4,-8.9]){
      k.ibox('matte',0x15181c,x,1.2,bs,.44,.3,.05);
      k.ibox('glow',0x9fc6d8,x,1.2,bs-.03,.36,.22,.02);
    }
    k.ibox('matte',0x1c2025,-13.6,1.1,4.9,.7,2.2,.45);k.solid(-13.6,4.9,.42,.3);
    k.ibox('glow',0xffd33b,-13.6,1.55,4.65,.42,.5,.03);
    // Waiting bench along the right wall.
    k.ibox('fabric',0x7d303c,13.95,.45,10.6,.78,.14,2.6);
    k.ibox('fabric',0x7d303c,14.32,.86,10.6,.16,.72,2.6);
    k.solid(14.05,10.6,.45,1.36);
    // Poster lightboxes on the left wall (original illustrative artwork).
    for(const [i,s] of [14,17.2,20.4].entries()){
      const [title,sub,tint,second]=[
        ['CINEWORLD · SCREEN 1','AUDITORIUM · THIS LEVEL',0x273b4f,0xd9a13b],
        ['SCREENS 2–9','UPPER LEVELS · LIFT',0x3f3554,0xd9613b],
        ['LOBBY & CONCESSIONS','ESTIMATED LAYOUT',0x24503f,0xe2b94f]
      ][i];
      k.ibox('matte',0x15181c,-14.93,2.72,s,.08,3.14,2.24);
      k.sign(cinemaPoster(title,sub,tint,second),-14.86,2.72,s,2.0,2.9,Math.PI/2);
      k.ibox('glow',0xffe9be,-14.94,4.43,s,.06,.07,1.9);
    }
    // Screen 1 doorway on the rear wall, left of the level plaque.
    const px=-8.2, ps=27.5;
    for(const side of [-1,1]){
      k.ibox('matte',charcoal,px+side*2.5,2.15,ps,.44,4.3,.36);
      k.ibox('satin',0x2c3138,px+side*1.95,1.45,27.64,.72,2.8,.12);
      k.ibox('glow',0xffe7a8,px+side*1.95,1.95,27.57,.24,.24,.03);
      k.ibox('metal',0xd9c37a,px+side*1.62,1.4,27.55,.06,.5,.06);
    }
    k.ibox('matte',charcoal,px,4.3,ps,5.44,.44,.36);
    k.ibox('matte',0x0c0e12,px,2.1,27.82,4.6,4.2,.06);
    plaque(k,'SCREEN 1 · AUDITORIUM',px,5.6,27.56,4.8,0,yellow);
    plaque(k,'ESTIMATED LAYOUT · NO FILM',px,4.95,27.56,4.2,0,yellow);
    plant(k,-4.9,26.8,1.05);plant(k,-11.5,26.8,1.05);
  }else if(spec.kind==='library-ground'){
    // Ground floor: café, quick-pick browsing, computers and station lobby.
    for(const s of [6.2,10.4])shelf(k,-8.2,s);
    counter(k,-6.6,15.4);plaque(k,'CAFÉ · GROUND FLOOR',-6.6,2.85,14.3,5,0,'#8b6e45');
    for(const [x,s] of [[-6.4,8.2],[-3.4,8.2],[-6.4,11.6],[-3.4,11.6]]){
      table(k,x,s,1.7);seat(k,x,s+1.1);k.solid(x,s+1.1,.5,.6);
    }
    for(const s of [6,12,17.4]){
      k.ibox('satin',0x8d7a5f,8.6,.74,s,3.2,.08,1.1);k.solid(8.6,s,1.7,.7);
      for(const x of [7.4,8.6,9.8]){
        k.ibox('matte',0x242b30,x,1.2,s-.15,.55,.36,.06);
        k.ibox('glow',0x9fc6d8,x,1.25,s-.12,.45,.24,.02);
      }
      seat(k,8.6,s+.85);
    }
    plaque(k,'COMPUTERS · WI-FI · PRINT',8.5,3.1,5.4,5,0,'#8b6e45');
    for(const s of [4.2,8.6]){
      k.ibox('satin',0x9a8b74,-8.3,.9,s,3.4,1.8,.5);k.solid(-8.3,s,1.8,.35);
    }
    plaque(k,'QUICK PICKS · NEW BOOKS',-8.2,3.1,5.4,5,0,'#8b6e45');
    k.ibox('matte',0x3a5f7a,8.6,2.3,19.1,3.4,1.1,.08);
    plaque(k,'STATION ENTRANCE · LIBRARY LOBBY',0,3.45,1.4,7,Math.PI,'#8b6e45');
    for(const s of [6.4,12.2,17.4])ceilingLight(k,-5.8,s,h-.2,6,.2);
  }else if(spec.kind==='library-main'){
    // Single main library floor with study tables and performance space.
    for(const x of [-11.4,11.4])for(const s of [5.6,11.4,17.2])shelf(k,x,s);
    for(const [x,s] of [[-5.4,8.2],[5.4,8.2],[-5.4,14.2],[5.4,14.2],[-5.4,20.2]]){
      table(k,x,s,2.2);seat(k,x,s+1.3);seat(k,x,s-1.3,0,true);k.solid(x,s,1.4,1.9);
    }
    table(k,7.2,20.2,2.6);seat(k,7.2,21.5);k.solid(7.2,21.5,.55,.62);
    k.ibox('matte',0x6d6358,0,.24,25.4,11,.48,2.2);k.solid(0,25.4,5.6,1.2);
    k.ibox('glow',0xffe3b4,0,1.6,27.72,7.5,2.6,.08);
    plaque(k,'PERFORMANCE SPACE · EST. LAYOUT',0,2.3,27.5,7.4,0,'#7f8f6a');
    for(let i=0;i<8;i++)seat(k,-4.2+i*1.2,23.1,0,true);
    for(const side of [-1,1])for(let i=0;i<5;i++)k.ibox('glow',0xdcecf2,side*12.4,3.4,7+i*4.4,.06,1.5,3.2);
    plaque(k,'MAIN LIBRARY FLOOR · STUDY SPACES',0,3.55,5.4,8,0,'#7f8f6a');
    for(const s of [6.8,12.6,18.4,24.2])ceilingLight(k,0,s,h-.2,5,.2);
  }else if(spec.kind==='gallery'){
    // Entrance hall with Doric screen, staircase and toplit main gallery.
    const marble=0xd8d0bf, gilt=0xc9a96a, canvas=[0x6d4b3d,0x334c5b,0x6f6a51,0x4f5944];
    for(const x of [-3.1,3.1,-7.4,7.4]){
      k.ibox('satin',marble,x,1.9,8.2,.56,3.8,.56);k.solid(x,8.2,.33,.33);
      k.ibox('satin',marble,x,3.92,8.2,.8,.22,.8);
    }
    k.ibox('satin',marble,0,4.45,8.2,15.6,.6,.7);
    plaque(k,'ENTRANCE HALL',0,4.45,8.6,6.4,0,'#8e7b5e');
    for(let i=0;i<10;i++)k.ibox('satin',0xc3bbaa,-8.9,.16+i*.32,11+i*.42,4.6,.34,1.65);
    k.solid(-8.9,13.5,2.35,5.2);
    k.ibox('metal',0x3f464a,-6.55,1.8,13.5,.07,1,9.6);
    plaque(k,'STONE STAIRCASE · UPPER GALLERIES (EST.)',-8.9,3.6,7.8,5.6,0,'#8e7b5e');
    k.ibox('satin',0x9a835e,-7.4,.56,5.2,3.2,1.12,.9);k.solid(-7.4,5.2,1.75,.62);
    plaque(k,'INFORMATION & FREE DISPLAYS',-7.4,2.35,4.5,4.4,0,'#8e7b5e');
    counter(k,8.6,6.2);plaque(k,'CAFÉ',8.6,2.6,4,3,0,'#8e7b5e');
    for(const x of [-6.8,6.8])for(const s of [15.6,23.4]){
      k.ibox('satin',marble,x,2.4,s,.6,4.8,.6);k.solid(x,s,.36,.36);
    }
    for(let i=0;i<8;i++){
      const a=i*Math.PI/4+Math.PI/8, r=4.6;
      k.ibox('glow',0xe7e2d3,Math.cos(a)*r,h-.24,19.5+Math.sin(a)*r,1.5,.05,1.5,Math.PI/4);
    }
    plaque(k,'OCTAGON · GLAZED DOME (EST.)',0,4.7,19.3,7.4,0,'#8e7b5e');
    for(const side of [-1,1])for(let i=0;i<4;i++){
      const s=20.2+i*2.6;
      k.ibox('matte',gilt,side*12.55,4.2,s,.11,2.1,1.75);
      k.ibox('matte',canvas[(i+(side>0?1:0))%4],side*12.48,4.2,s,.05,1.78,1.43);
      k.ibox('matte',gilt,side*12.55,1.9,s,.11,1.55,1.25);
      k.ibox('matte',canvas[(i+2)%4],side*12.48,1.9,s,.05,1.28,.98);
    }
    for(const [x,s] of [[-8.2,21.6],[8.2,21.6],[-8.2,27.2],[8.2,27.2]]){
      k.ibox('satin',0xd6cec0,x,.62,s,.9,1.24,.9);k.solid(x,s,.55,.55);
      k.ibox('metal',0x59606a,x,1.55,s,.42,1.08,.42);
    }
    for(let i=0;i<4;i++)k.ibox('glow',0xe9e4d6,-6.3+i*4.2,h-.16,25.6,.9,.05,8.4);
    plaque(k,'MAIN GALLERIES · TOPLIT · EST. LAYOUT',0,4.2,30.8,9,0,'#8e7b5e');
    for(const s of [5.6,12.4,19.6,26.8])ceilingLight(k,0,s,h-.2,4,.2);
  }else if(spec.kind==='church'){
    const stone=0xc9beaa, oak=0x6f533b, gold=0xcaa75f;
    for(const side of [-1,1])for(const s of [8.4,14.4,20.4]){
      k.ibox('satin',stone,side*3.4,2.8,s,.62,5.6,.62);k.solid(side*3.4,s,.42,.42);
      k.ibox('satin',stone,side*3.4,5.72,s,.86,.24,.86);
    }
    for(const side of [-1,1])for(let i=0;i<8;i++){
      const s=8.4+i*1.75;
      k.ibox('satin',oak,side*6.4,.44,s,4.2,.92,.42);k.solid(side*6.4,s,2.2,.34);
      k.ibox('matte',oak,side*6.4,1.05,s,.14,.5,4.2);
    }
    for(const side of [-1,1]){
      k.ibox('satin',oak,side*8.35,4.8,13.6,1.7,.3,14);
      k.ibox('metal',0x4a4f52,side*7.55,5.55,13.6,.08,.7,14);
      for(const s of [7,10.4,13.8,17.2,20.6])k.ibox('satin',stone,side*7.55,5.15,s,.18,1.25,.18);
    }
    k.icyl('satin',stone,5.6,.55,4.2,.62,1.1);k.icyl('satin',stone,5.6,1.2,4.2,.82,.22);
    k.solid(5.6,4.2,.78,.78);
    k.ibox('satin',oak,4.8,1.15,22.6,1.25,2.3,1.25);k.solid(4.8,22.6,.78,.78);
    k.ibox('satin',oak,4.8,3.1,22.6,1.45,.22,1.45);
    k.ibox('satin',0x5e4632,0,.55,28.2,3.4,1.1,1.35);k.solid(0,28.2,1.9,.9);
    k.ibox('satin',0xd0c4ae,0,1.2,28.25,3.6,.25,1.55);
    k.ibox('satin',stone,0,3.1,31.6,9.2,5.2,.3);
    for(let i=0;i<5;i++){
      k.ibox('satin',gold,-3.6+i*1.8,2.85,31.35,.34,3.4,.34);
      k.ibox('glow',0xf0d79f,-3.6+i*1.8,6.4,31.35,.7,2.1,.1);
    }
    k.ibox('glow',0xdfeaf2,0,7.2,31.3,3.2,3.6,.12);
    k.ibox('matte',0x4a3b2e,0,7.2,31.36,.26,3.9,.14);
    k.ibox('matte',0x4a3b2e,0,7.2,31.36,3.5,.26,.14);
    plaque(k,'CHANCEL · REREDOS & EAST WINDOW · EST.',0,5.95,31.35,7.4,0,'#8a6c50');
    k.ibox('satin',oak,0,6.4,3.6,6.4,3.6,1.1);
    for(let i=0;i<9;i++){
      const pipeH=1.2+Math.abs(4-i)*.28;
      k.icyl('metal',gold,-2.4+i*.6,7.0+pipeH/2,3.6,.13,pipeH);
    }
    plaque(k,'ST JAMES’S CHURCH · PICCADILLY · 1684',0,9.1,31.7,9,0,'#8a6c50');
    for(const s of [6,13,20,27])ceilingLight(k,0,s,h-.2,3,.2);
  }else if(spec.kind==='park-pavilion'){
    // Left wing: Southwark Park Café counter, pastry case and park-view tables.
    // Central spine x = 0 stays completely clear from entry to the lakeside glazing.
    counter(k,-7.2,17.8);
    plaque(k,'SOUTHWARK PARK CAFÉ · TEA & PASTRIES',-7.2,2.95,16.6,6.4,0,'#4f7553');
    k.ibox('gloss',0x9ac1cf,-5.4,1.22,17.4,1.35,.48,.58);
    for(let i=0;i<4;i++)k.icyl('satin',0xd9a15b,-5.85+i*.3,1.16,17.4,.09,.07);
    for(const [tx,ts] of [[-8.2,7.2],[-4.4,7.2],[-8.2,11.8],[-4.4,11.8]]){
      table(k,tx,ts,1.8);seat(k,tx,ts+1.15);seat(k,tx,ts-1.15,0,true);
      k.solid(tx,ts,1.1,1.75);
    }
    plant(k,-10.6,4.2,1.15);plant(k,10.6,4.2,1.15);
    // Right wing: Lake Gallery (Southwark Park Galleries) contemporary art displays.
    plaque(k,'LAKE GALLERY · SOUTHWARK PARK GALLERIES',7.4,3.35,4.6,7.0,0,'#4f7553');
    const frames=[0x355c7d,0xc06c84,0x6c5b7b,0xd99b52,0x487860];
    for(let i=0;i<4;i++){
      const s=7.2+i*4.2;
      k.ibox('satin',0x2c3238,11.65,2.15,s,.1,1.95,2.45);
      k.ibox('matte',frames[i%frames.length],11.58,2.15,s,.05,1.68,2.18);
      k.ibox('glow',0xfff2d6,11.55,3.32,s,.08,.06,1.8);
    }
    // Freestanding gallery partition & sculptural plinths off the central aisle
    k.ibox('matte',0xf4f0e6,6.8,1.7,13.4,4.6,3.4,.28);k.solid(6.8,13.4,2.45,.32);
    k.ibox('matte',frames[3],6.8,1.85,13.22,2.4,1.5,.05);
    k.ibox('matte',frames[4],6.8,1.85,13.58,2.4,1.5,.05);
    for(const [px,ps,col] of [[5.2,7.8,0xb87a4b],[8.6,19.4,0x4c6b78]]){
      k.ibox('satin',0xe3ddd0,px,.58,ps,.88,1.16,.88);k.solid(px,ps,.58,.58);
      k.icyl('metal',col,px,1.52,ps,.24,.72);
    }
    // Rear lakeside window wall & Ada Salter park heritage board
    for(const wx of [-6.8,0,6.8]){
      k.ibox('glow',0xd5e8ee,wx,2.1,25.72,5.6,3.2,.08);
      k.ibox('metal',0x36444b,wx,2.1,25.68,5.8,.1,0.12);
    }
    plaque(k,'ADA SALTER HERITAGE & BOATING LAKE VIEW · EST.',0,3.88,25.55,9.2,0,'#4f7553');
    for(const s of [6.5,13.0,19.5])ceilingLight(k,0,s,h-.2,5.4,.2);
  }else if(spec.kind==='wharf-florist'){
    counter(k,5.4,8.6);
    plaque(k,'WRAPPING · BOUQUETS',5.4,2.7,7.2,4.6,0,'#245649');
    for(const [i,s] of [5.4,8.2,11].entries()){
      k.icyl('metal',0x8a8478,5.6,.42,s,.28,.84);
      k.iball('matte',[0xf88067,0xffcb76,0xb02e57][i],5.6,1.15,s,.34);
      k.solid(5.6,s,.42,.42);
    }
    plant(k,-5.6,5.2,1.1);plant(k,-5.6,10.4,1.15);
    for(const s of [5.5,10])ceilingLight(k,0,s,h-.18,4,.18);
  }else if(spec.kind==='wharf-tailor'){
    k.irod('metal',0x24364a,5.4,1.7,6.2,5.4,1.7,11.4,.04);
    for(const s of [7,8.6,10.2]){
      k.ibox('fabric',0x977257,5.4,1.15,s,.55,1.3,.16);
      k.solid(5.4,s,.4,.7);
    }
    k.ibox('gloss',0xd5dde2,5.8,1.55,12.2,.08,1.7,.9);
    k.solid(5.8,12.2,.2,.9);
    k.ibox('fabric',0x3d4a58,-5.4,.46,8.2,2.4,.48,.7);
    k.solid(-5.4,8.2,1.4,.5);
    plaque(k,'FITTING · ALTERATIONS',5.2,2.8,8.4,4.8,-Math.PI/2,'#24364a');
    for(const s of [5.5,10])ceilingLight(k,0,s,h-.18,4,.18);
  }else if(spec.kind==='wharf-cafe'){
    counter(k,5.2,9.2);
    plaque(k,'COFFEE · PASTRY',5.2,2.7,7.6,4.2,0,'#813428');
    for(const s of [5.6,9.4]){
      table(k,-5.2,s,1.8);seat(k,-5.2,s+1.15);seat(k,-5.2,s-1.15,0,true);
      k.solid(-5.2,s,1.15,1.6);
    }
    plant(k,6.4,4.4,1);
    for(const s of [5.5,10])ceilingLight(k,0,s,h-.18,4,.18);
  }else if(spec.kind==='wharf-lobby'){
    k.ibox('satin',0x1b2832,4.8,.62,11.2,4.2,1.24,1.3);k.solid(4.8,11.2,2.3,.8);
    plaque(k,'RECEPTION',4.8,2.15,10.2,3.6,0,'#d7c39a');
    for(const side of [-1,1]){
      k.ibox('metal',0x8d97a0,side*4.6,.7,6.8,.9,1.05,.28);
      k.solid(side*4.6,6.8,.7,.3);
      k.ibox('satin',0x13222e,side*8.2,2.2,8.4,.55,4.4,.55);k.solid(side*8.2,8.4,.4,.4);
    }
    plaque(k,'TURNSTILES · VISITORS',0,2.4,6.6,5.2,0,'#d7c39a');
    plaque(k,'ONE CANADA SQUARE · EST. LOBBY',-6.2,2.6,4.8,5,0,'#d7c39a');
    for(const s of [5.2,10.4])ceilingLight(k,0,s,h-.2,6,.2);
  }else if(spec.kind==='o2-lounge'||spec.kind==='o2-grill'){
    const grill=spec.kind==='o2-grill';
    k.ibox('satin',grill?0x6a3a28:0x243044,4.6,.55,7.4,2.4,1.1,4.2);k.solid(4.6,7.4,1.4,2.3);
    if(grill)k.ibox('glow',0xff8638,4.8,1.15,7.4,1.2,.16,2.4);
    for(const s of [5.2,8.4]){
      table(k,-4.2,s,1.7);seat(k,-4.2,s+1.05);k.solid(-4.2,s,1.05,1.3);
    }
    plaque(k,grill?'GRILL · EST. LAYOUT':'LOUNGE · EST. LAYOUT',4.4,2.5,5.2,4.2,-Math.PI/2,'#f5bd1a');
    for(const s of [4.8,8.6])ceilingLight(k,0,s,h-.18,3.4,.16);
  }else if(spec.kind==='o2-coffee'||spec.kind==='o2-dining'){
    const dining=spec.kind==='o2-dining';
    counter(k,4.6,7.6);
    plaque(k,dining?'DINING · EST. LAYOUT':'COFFEE · EST. LAYOUT',4.6,2.55,6.2,4.4,0,dining?'#083b87':'#5a4636');
    for(const s of [5.2,8.6]){
      table(k,-4.2,s,1.7);seat(k,-4.2,s+1.05);seat(k,-4.2,s-1.05,0,true);
      k.solid(-4.2,s,1.05,1.45);
    }
    for(const s of [4.8,8.6])ceilingLight(k,0,s,h-.18,3.4,.16);
  }
  if(spec.escalators)escalators(base);
  if(spec.lift?.group==='outlet' && spec.links?.some(link=>link.arrivalFloor>0))plaque(k,'DOWN ESCALATOR · USE ARROW',-8,2.8,5.5,4);
  if(spec.lecture)lectureRoom(base,level,campusSpace,seat,table);
  const room=finishRoom(base);
  room.threshold=Boolean(group.getObjectByName('entry-threshold'));
  room.aisleCirculation=spec.kind==='arena'||spec.kind==='cinema';
  if(spec.stairwell)room.floorAt=spec.stairwell.floorAt;
  if(level)room.zoneAt=(x,s)=>{
    const flight=spec.stairwell?.flightAt(x,s);
    if(flight)return `Stairs · ${level.code} / ${flight.code}`;
    if(spec.lecture && s>spec.lecture.front && s<d && Math.abs(x)<spec.lecture.halfWidth)return 'Lecture room';
    for(const z of zones)if(x*z.side>z.inner&&x*z.side<z.outer&&s>z.front&&s<z.rear)return z.name;
    return null;
  };
  if(spec.escalators){
    room.floorAt=escalatorFloor;
    room.beltAt=(x,s)=>s>12&&s<24&&onTread(x) ? Math.sign(x)*.7 : 0;
  }
  return room;
}
