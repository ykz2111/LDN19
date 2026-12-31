import * as THREE from 'three';
import { createCharacter } from './characters.js';
import { canvasTexture, fitText, plant, stool } from './interiorKit.js';
import { label } from './westScenery.js';

// Bake the existing character rigs into a single static colour batch per
// room. Keep the shared character geometry outside the district disposal tree.
function occupants(k, poses) {
  const pos=[], normals=[], colours=[], indices=[];
  const point=new THREE.Vector3(), normal=new THREE.Matrix3();
  let seed=211;
  const rand=()=> (seed=seed*16807%2147483647)/2147483647;
  for(const [x,s,yaw,role='employee'] of poses) {
    const {group,parts}=createCharacter(role,rand);
    group.position.set(x,.04,-s);
    group.rotation.y=yaw;
    parts.head.rotation.y=rand()*.65-.32;
    parts.leftArm.elbow.rotation.x=-rand()*1.2;
    group.updateMatrixWorld(true);
    group.traverseVisible(mesh=>{
      if(!mesh.isMesh || mesh.userData.range<8) return;
      const {geometry,material,matrixWorld}=mesh;
      const {position,normal:n}=geometry.attributes;
      const base=pos.length/3, c=material.color;
      normal.getNormalMatrix(matrixWorld);
      for(let i=0;i<position.count;i++) {
        point.fromBufferAttribute(position,i).applyMatrix4(matrixWorld);
        pos.push(point.x,point.y,point.z);
        point.fromBufferAttribute(n,i).applyNormalMatrix(normal);
        normals.push(point.x,point.y,point.z);
        colours.push(c.r,c.g,c.b);
      }
      if(geometry.index) for(const index of geometry.index.array) indices.push(base+index);
      else for(let i=0;i<position.count;i++) indices.push(base+i);
    });
    k.solid(x,s,.24,.21);
  }
  const geo=new THREE.BufferGeometry();
  for(const [key,data] of Object.entries({position:pos,normal:normals,color:colours}))
    geo.setAttribute(key,new THREE.Float32BufferAttribute(data,3));
  geo.setIndex(indices);
  k.group.add(new THREE.Mesh(geo,new THREE.MeshStandardMaterial({vertexColors:true,roughness:.79})));
}

// Soft contact under the same footprints as the walking map. One translucent
// batch, with no depth writes. Skip whole buildings and long perimeter walls.
export function floorContacts(api,k) {
  const boxes=api.boxes.filter(([a,b,c,d])=>b-a<9 && d-c<9 && api.floor((a+b)/2,(c+d)/2)===0);
  if(!boxes.length) return;
  const data=new Uint8Array(64*64*4);
  for(let y=0;y<64;y++) for(let x=0;x<64;x++) {
    const r=Math.hypot((x-31.5)/32,(y-31.5)/32);
    data.set([34,27,24,Math.round(155*Math.max(0,1-r*r)**3)],(y*64+x)*4);
  }
  const map=new THREE.DataTexture(data,64,64);
  map.magFilter=THREE.LinearFilter;
  map.needsUpdate=true;
  const batch=new THREE.InstancedMesh(new THREE.PlaneGeometry(),new THREE.MeshBasicMaterial({map,transparent:true,depthWrite:false}),boxes.length);
  boxes.forEach(([a,b,c,d],i)=>{
    const y=api.id==='regent'?.056:.036;
    batch.setMatrixAt(i,new THREE.Matrix4().makeRotationX(-Math.PI/2)
      .scale(new THREE.Vector3((b-a)*1.62,(d-c)*1.62,1)).setPosition((a+b)/2,y,-(c+d)/2));
  });
  k.group.add(batch);
}

function caseBag(k,x,s,colour) {
  for(const side of [-1,1]) {
    k.icyl('matte',0x22252c,x+side*.17,.084,s,.054,.16,Math.PI/2);
    k.icyl('metal',0x868986,x+side*.091,.87,s+.09,.013,.48);
  }
  k.ibox('gloss',colour,x,.405,s,.43,.59,.276);
  k.ibox('metal',0x252731,x,.405,s,.44,.6,.035);
  for(let i=-2;i<=2;i++)k.ibox('satin',colour,x+.07*i,.4,s-.14,.031,.51,.025);
  k.ibox('matte',0x252731,x,1.1,s+.09,.23,.038,.045);
  k.solid(x,s,.225,.15);
}

function terminalKiosks(api,k,x,s,zone) {
  const ink=0x172b44;
  const display=canvasTexture(512,320,(g,w,h)=>{
    g.fillStyle='#102349';g.fillRect(0,0,w,h);
    g.fillStyle='#c5293e';g.fillRect(0,0,w,12);
    fitText(g,'Welcome',256,87,440,59,'white');
    fitText(g,'Check in or print a bag tag',256,163,440,28,'#d7e5ef');
    g.fillStyle='#2766a1';g.fillRect(48,221,416,67);
    fitText(g,'Start   ›',256,255,360,32,'white');
  });
  for(const dx of [-1.4,0,1.4]) {
    const u=x+dx;
    k.ibox('metal',0x454954,u,.08,s,.72,.11,.73);
    k.ibox('satin',0xf3f2ef,u,.68,s,.57,1.16,.5);
    k.ibox('gloss',ink,u,1.42,s,.71,.55,.31);
    const screen=k.sign(display,u,1.42,s-.162,.61,.387);
    k.ibox('metal',0x9ca5ae,u,1.09,s-.21,.65,.065,.37);
    k.ibox('matte',ink,u,.87,s-.26,.41,.13,.06);
    k.ibox('glow',0x80e0bb,u,.88,s-.293,.28,.018,.012);
    k.solid(u,s-.028,.36,.37);
    api.kiosks.push({x:u,s,screen,zone,active:false});
  }
  k.ibox('satin',ink,x,2.77,s+.33,5.2,.83,.15);
  for(const d of [-2.49,2.49]) {
    k.icyl('metal',0x787e85,x+d,1.36,s+.33,.049,2.72);
    k.solid(x+d,s+.33,.05,.05);
  }
  k.sign(label(zone+'   |   Self-service check-in',{bg:'#142442',ink:'#ffffff',ratio:7}),x,2.77,s+.24,5.16,.75);
  k.ibox('glow',0xffecc9,x,2.33,s+.24,5.05,.045,.18);
}

export function kioskAt(place,x,s,yaw) {
  return place.kiosks.find(p=>s<p.s-.3 && p.s-s<1.95 && Math.abs(x-p.x)<.68 &&
    Math.cos(yaw)*(p.s-s)+Math.sin(yaw)*(p.x-x)>.66*Math.hypot(p.x-x,p.s-s));
}

export function toggleKiosk(p) {
  const m=p.screen.material;
  p.home ??= m.map;
  p.details ??= canvasTexture(512,320,(g,w,h)=>{
    g.fillStyle='#e7edf3';g.fillRect(0,0,w,h);
    g.fillStyle='#103266';g.fillRect(0,0,w,74);
    fitText(g,'Bag drop   ·   Zone '+p.zone,256,37,455,37,'white');
    fitText(g,'Have your passport ready',256,138,454,31,'#103266');
    fitText(g,'Take your bags to the staffed desks',256,198,455,27,'#103266');
    fitText(g,'‹  Back',256,275,408,32,'#155d98');
  });
  p.active=!p.active;
  m.map=p.active?p.details:p.home;
}

function terminal(api,k) {
  const t5=api.id==='heathrow-t5',central=api.id==='heathrow-central';
  const rooms=central?[[-28,17.5,31,66],[28,17.5,31,66]]:[[0,t5?35.5:31.5,19,t5?73:60]];
  const people=[];
  for(const [cx,r,a,b] of rooms) {
    const side=central?Math.sign(cx):1;
    const zones=central?[cx-side*7]:t5?[-5.7,5.7]:[-9,9];
    const s=central?44:t5?34:33;
    for(const x of zones) {
      terminalKiosks(api,k,x,s,x<0?'A':'B');
      const u=x-1.42;
      people.push([u,s-1,Math.PI,'tourist'],[x+1.6,s-2.36,2.82,'student']);
      caseBag(k,u+.53,s-1.2,0x972d3d);
      caseBag(k,x+2.1,s-2.3,0x334a66);
    }
    const deskX=central?[cx]:t5?[-19,19]:[0];
    const start=central?36:t5?38:32;
    for(const x of deskX) for(let j=0;j<(central||t5?3:2);j++) {
      people.push([x+(j%2?1.46:-1.46),start+j*5.2+1.12,0]);
      if(j===0) people.push([x-1.42,start-1.17,Math.PI,'student']);
    }
    for(const dir of [-1,1]) {
      if(central && dir!==side) continue;
      const x=cx+dir*r;
      for(let d=a+2;d<b;d+=4) {
        k.ibox('gloss',0x364854,x-dir*.16,4.7,d,.12,8.9,3.94);
        k.ibox('metal',0x919ca5,x-dir*.24,4.7,d-2,.16,9,.13);
        k.ibox('glow',0xffe6c6,x-dir*.26,3.2,d,.12,.08,3.86);
      }
      for(const y of [1.1,3.5,6.2]) k.ibox('metal',0x98a0a5,x-dir*.29,y,(a+b)/2,.12,.13,b-a);
    }
    for(const dir of [-1,1]) {
      const x=cx+dir*(central?5:12);
      plant(k,x,s+5,1.45,0x939698);
      people.push([x,s+7,.55,'parent'],[x+1,s+6.6,-1.7,'employee']);
    }
    // Glazed mezzanine edge and reveal along the arrivals hall.
    const z=b-1.8;
    k.ibox('metal',0x414953,cx,4.15,z,2*r,.65,4.5);
    k.ibox('glow',0xffebc8,cx,3.84,z-2.23,2*r,.073,.12);
    for(let i=0;i<16;i++) {
      const x=cx+(i-7.5)*r/8;
      k.ibox('gloss',0x637581,x,5.06,z-2.05,r/8-.05,1.17,.09);
      k.ibox('gloss',i%3?0x223342:0x34495c,x,7,z+1.8,r/8-.12,5,.11);
      if(i%3===0)k.ibox('glow',0xffe4ae,x,7.8,z+.5,r/8-.42,.09,.21);
    }
    for(const f of [-.86,-.42,.42,.86]) {
      k.icyl('metal',0x939a9e,cx+f*r,1.98,z,.22,3.9);
      k.solid(cx+f*r,z,.22,.22);
    }
  }
  occupants(k,people);
}

function cafe(k,x,s,title) {
  k.ibox('satin',0x223331,x,1.93,s,10,3.84,.22);
  for(let i=-25;i<=25;i++) k.ibox('satin',0x9a6b45,x+i*.19,1.82,s-.135,.089,3.6,.09);
  k.sign(label(title,{bg:'#1d302d',ink:'#ffe7b0',ratio:6}),x,3.02,s-.21,6,1);
  k.ibox('matte',0x342f28,x,.5,s-1.9,8,.95,1.1);
  k.ibox('satin',0xc09c76,x,1.03,s-1.9,8.14,.12,1.2);
  k.ibox('glow',0xffdda3,x,.92,s-2.47,7.92,.045,.04);
  k.solid(x,s-1.9,4.08,.61);
  k.solid(x,s,5,.21);
  for(const dx of [-2.8,-1.4,0,1.4,2.8]) {
    k.icyl('metal',0x3c3936,x+dx,4,s-2,.019,3.6);
    k.icone('satin',0xa86035,x+dx,2.31,s-2,.28,.31);
    k.icyl('glow',0xffe6ab,x+dx,2.16,s-2,.247,.03);
    for(let j=0;j<3;j++)k.icyl('satin',0xfff0d7,x+dx+j*.13,1.17,s-2,.055,.16);
  }
  for(const dx of [-3.4,-1.8,1.8,3.4]) stool(k,x+dx,s-3.1,0x325148,.69);
  occupants(k,[[x-1,s-1,0],[x+2.2,s-3.3,Math.PI,'student']]);
}

export function dressDistrict(api,k) {
  api.kiosks=[];
  if(api.id.startsWith('heathrow')) terminal(api,k);
  if(api.id==='regent') {
    for(const x of [-19.9,-10.16]) {
      for(const s of [48,52,57.4]) {
        k.ibox('satin',0xc9bb9a,x,2.74,s,.49,5.48,.46);
        k.ibox('satin',0x957953,x,5.5,s,.76,.22,.72);
        k.ibox('satin',0x7b6d59,x,.23,s,.56,.45,.57);
        k.solid(x,s,.28,.29);
      }
    }
    for(const h of [5.74,6.21]) k.ibox('satin',0x9e8659,-15,h,53,11.02,.16,10.6);
    for(const x of [-19.3,-17.8,-16.8]) {
      k.icyl('satin',0xf3e7d4,x,1.17,50.2,.09,.18);
      k.icyl('matte',0x4a271b,x,1.261,50.2,.075,.009);
    }
    occupants(k,[[-18,49.12,Math.PI],[-15.1,50.6,-1.45,'student']]);
  }
  if(api.id==='cavendish') {
    cafe(k,23,56.9,'THE HIVE');
    k.ibox('satin',0x534031,23,5.86,55,11,.16,3.42);
    for(const x of [18,28]) k.icyl('metal',0x424442,x,9.43,55,.065,7);
    for(let i=0;i<6;i++) {
      const s=32+i*4;
      k.ibox('gloss',0x314955,33.48,2.93,s,.12,4.24,3.82);
      k.ibox('metal',0xbfc4c1,33.35,2.93,s,.08,4.32,.08);
    }
    for(let s=35;s<58;s+=2.4) {
      k.ibox('satin',0x343e45,24.5,5.81,s,18,.16,.26);
      k.ibox('glow',0xfff6ea,24.5,5.71,s,17.92,.04,.17);
    }
    for(const x of [16.4,29.6]) {
      plant(k,x,52,1.5);
      for(let j=0;j<15;j++)k.ibox('satin',j%3===0?0x966d50:0xb98d62,x+(j-7)*.21,2.6,57.47,.15,5.2,.15);
    }
    for(const x of [20,26]) for(const s of [40,48]) {
      k.icyl('satin',0xe8e5d5,x+.84,.9,s,.085,.19);
      k.icyl('matte',0x523e31,x+.84,.998,s,.074,.012);
      k.ibox('matte',0x394251,x-.47,.814,s,.54,.041,.37);
      k.ibox('gloss',0x263346,x-.47,1.01,s+.18,.54,.36,.027);
    }
  }
  if(api.id==='south-kensington'||api.id==='hammersmith') shopDisplays(k,api.id==='south-kensington');
  if(api.id==='northwick') {
    campusDetails(k);
    for(let i=0;i<37;i++) {
      const x=41+i*.61;
      k.ibox('fabric',i%2?0x242631:0x181a24,x,3,56.96,.63,6,.22);
      k.ibox('fabric',i%2?0x242631:0x181a24,x,3,31,.63,6,.22);
    }
    k.solid(52,56.96,11.35,.14);k.solid(52,31,11.35,.14);
    for(const s of [42,50]) {
      k.ibox('metal',0x161b22,51.25,1.8,s,.5,.21,.6);
      k.ibox('matte',0x272d33,50.5,1.34,s,.41,.24,.18);
    }
    for(const x of [49,54,59]) for(let s=33;s<57;s+=2.4) k.irod('metal',0x292f34,x-3,5.95,s,x+3,5.95,s,.058);
    for(const d of [-1,1]) {
      k.ibox('matte',0x244662,55,1.65,46+d*3,.16,3.3,1.7);
      k.ibox('glow',0x7bc7ed,54.89,1.65,46+d*3,.04,3.2,.085);
      k.solid(55,46+d*3,.12,.85);
    }
    k.ibox('satin',0x243b51,55,.54,46,1.1,1.06,3.9);
    k.ibox('glow',0x91ceef,54.44,.9,46,.04,.06,3.93);
    k.ibox('gloss',0x101e29,55,1.11,46,1.25,.085,4.1);
    k.solid(55,46,.64,2.05);
    occupants(k,[[56,46,-1.57],[49.9,42,1.57,'student'],[49.9,50,1.57,'student'],[3.5,37,0],[-22,44,.4,'student']]);
  }
}

// Match the wall-mounted hoops to the painted ends without introducing
// invisible obstacles under the baskets.
function sportsHall(k) {
  const cream=0xf5ebca;
  for(let i=0;i<110;i++) {
    k.ibox('satin',[0xc09261,0xbc8b5a,0xc79969,0xb8895b][i%4],54,.033,67.1+i*.2,26,.016,.198);
  }
  for(const s of [71,85]) k.ibox('satin',cream,54,.044,s,24,.005,.075);
  for(const x of [42,54,66]) k.ibox('satin',cream,x,.044,78,.075,.005,14);
  for(const x of [46,54,62]) {
    for(let i=0;i<40;i++) {
      const a=i*Math.PI/20,b=(i+1)*Math.PI/20;
      k.irod('matte',cream,x+1.78*Math.cos(a),.044,78+1.78*Math.sin(a),x+1.78*Math.cos(b),.044,78+1.78*Math.sin(b),.026);
    }
  }
  for(const side of [-1,1]) {
    const x=54+side*11.7;
    k.ibox('metal',0x2a3952,x,3.44,78,.11,1.26,1.91);
    k.ibox('satin',cream,x-side*.06,3.44,78,.035,1.17,1.81);
    k.iring('metal',0xb74228,x-side*.36,3.05,78,.23);
    for(const dir of [-1,1]) {
      k.irod('metal',0x373f47,x,3.84,78+dir*.6,x+side*1.86,5.3,78+dir*.6,.061);
      k.ibox('matte',cream,x-side*1.72,.046,78+dir*2.35,4,.006,.055);
    }
    for(let i=0;i<10;i++) {
      const a=i*Math.PI/5;
      k.irod('satin',cream,x-side*.36+.23*Math.cos(a),3.05,78+.23*Math.sin(a),
        x-side*.36+.14*Math.cos(a+.35),2.65,78+.14*Math.sin(a+.35),.009);
    }
    for(let i=0;i<13;i++) {
      k.ibox('fabric',0x284654,42+i*2,1.23,78+side*11.47,1.95,2.4,.15);
    }
    k.solid(54,78+side*11.47,13,.08);
  }
  k.sign(label('HARROW   •   00     00   •   GUESTS',{bg:'#131b24',ink:'#ffb43c',ratio:5}),54,4.7,89.41,6.6,1.32);
}

function campusDetails(k) {
  sportsHall(k);
  // Individual lockers in the two pavilion changing wings.
  for(const side of [-1,1]) {
    const x=-16+side*11.25;
    for(let i=0;i<12;i++) {
      const s=150+i*1.04;
      for(const h of [.59,1.6]) {
        k.ibox('satin',i%3?0x466573:0x365568,x,h,s,.58,.98,.99);
        for(let j=0;j<3;j++) k.ibox('matte',0x1e2b30,x-side*.296,h+.26+j*.05,s,.015,.022,.59);
        k.ibox('metal',0xb2b1ab,x-side*.31,h,s-.32,.07,.14,.05);
      }
    }
    k.solid(x,155.72,.35,6.26);
  }
  // Student work in the gallery, layered reliefs lit from a hanging track.
  for(const x of [23,29,34]) {
    k.irod('metal',0x43423e,x,5.2,58.4,x,3.9,58.4,.03);
    k.icyl('matte',0x2c3031,x,3.85,58.4,.16,.34);
    k.icyl('glow',0xffefda,x,3.67,58.4,.145,.03);
    for(let j=0;j<8;j++) {
      const h=.2+Math.abs(Math.cos(x+j))*.97;
      k.ibox('satin',[0x182b40,0xdfb66f,0x729395,0xf1e3cc][(x+j)%4],x-.88+j*.25,1.16+h*.5,59.79,.21,h,.055);
    }
  }
  for(const x of [-21,-27,-34]) {
    for(const s of [42,51,58]) {
      k.irod('metal',0x343b3c,x,9.5,s,x,3.1,s,.024);
      k.ibox('metal',0x373b3a,x,3.05,s,3,.14,.28);
      k.ibox('glow',0xfff0d7,x,2.97,s,2.92,.025,.21);
    }
  }
  for(const x of [-6.6,6.6]) {
    k.ibox('metal',0x33404b,x,1.07,-12.97,1.1,2.09,.68);
    k.ibox('glow',0x6eafcd,x,1.47,-12.616,.79,.52,.05);
    k.ibox('matte',0x182430,x,.75,-12.616,.51,.1,.047);
    k.solid(x,-12.97,.56,.39);
  }
  for(const x of [2.4,5.6]) {
    k.icyl('metal',0x484749,x,1.31,36,.05,.38);
    k.ibox('matte',0x202129,x,1.55,36,.75,.44,.08);
    k.ibox('glow',0x5683ac,x,1.55,36.045,.69,.38,.015);
  }
  plant(k,11,34,1.32);
  plant(k,-5,37,1.24);
}

function shopDisplays(k,arcade) {
  for(const dir of [-1,1]) {
    // Brass lights, stone plinths and panelling frame the ground floor.
    for(let i=0;i<4;i++) {
      const x=dir*(5.2+i*5);
      k.ibox('satin',0x373a35,x,1.8,-6.88,4.86,3.6,.24);
      k.ibox('gloss',0x273440,x,1.59,-6.72,4.48,2.54,.12);
      for(const d of [-1.43,0,1.43]) k.ibox('metal',0x8c7854,x+d,1.59,-6.63,.068,2.6,.08);
      k.ibox('glow',0xffdfac,x,3.1,-6.63,4.56,.072,.16);
      k.solid(x,-6.8,2.43,.22);
    }
    for(const s of [21,34]) {
      plant(k,dir*3.46,s,1.15,0x404442);
      k.irod('metal',0x383c3b,dir*4.31,2.57,s,dir*3.48,2.57,s,.036);
      k.iball('glow',0xffebc3,dir*3.57,2.37,s,.32,.4,.32);
    }
  }
  occupants(k,[[2.9,26.9,1.49,'shopper'],[-2.65,30,-1.34,'employee'],[-1.95,29.3,-1.9,'student'],
    [1.41,19.7,.3,'parent'],[-3.4,4,.9,'tourist']]);
  if(arcade) {
    for(const s of [22,26,30,34,38,42]) {
      for(const x of [-2.7,2.7]) k.ibox('matte',0x344742,x,.03,s,.43,.01,.43,Math.PI/4);
    }
  }
}
