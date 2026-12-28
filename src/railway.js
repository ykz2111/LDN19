import { ballast, ceramic, tactile, terrazzo } from './railFinishes.js';
import { posterTextures } from './posters.js';
import * as THREE from 'three';
import { InteriorKit, canvasTexture, fitText, drawRoundel } from './interiorKit.js';
import { JUB_STOPS, FINCHLEY, BAKER_INDEX, stationS, islandX, platform, PLATFORM_LENGTH } from './railPlan.js';

const split = stationS(FINCHLEY)+90, baker = stationS(BAKER_INDEX);
const steel=0x46525b, stone=0xbcb8af, navy=0x142b52, lamp=0xfff5dc;

function board(text, sub='', stripe='#da2033') {
  return canvasTexture(768,180,(g,w,h)=>{
    g.fillStyle='#132949'; g.fillRect(0,0,w,h);
    g.fillStyle=stripe; g.fillRect(0,0,w,10);
    drawRoundel(g,90,94,42);
    fitText(g,text,178,sub?68:95,w-200,61,'#ffffff',800,'left');
    if(sub) fitText(g,sub,178,133,w-198,34,'#ffd583',700,'left');
  });
}

// Ring segments and roofs use the same arch profile, with an intrados,
// extrados and closed reveals. Orientation along the track is local -Z.
function vault(k,x,y,s,r,length,colour,thickness=.16,turn=Math.PI) {
  const shape=new THREE.Shape();
  const a=(Math.PI-turn)/2, b=Math.PI-a;
  shape.absarc(0,0,r,a,b,false);
  shape.absarc(0,0,r+thickness,b,a,true);
  shape.closePath();
  const geo=new THREE.ExtrudeGeometry(shape,{depth:length,curveSegments:24,bevelEnabled:false});
  const mesh=new THREE.Mesh(geo,colour.isMaterial ? colour : new THREE.MeshStandardMaterial({color:colour,roughness:.82}));
  mesh.position.set(x,y,-s-length/2);
  k.group.add(mesh);
  return mesh;
}

function track(k,x,start,end) {
  const mid=(start+end)/2, span=end-start;
  k.box(ballast(),x,-1.12,mid,3.54,.18,span);
  for (const dx of [-.72,.72]) k.ibox('metal',0x949b9d,x+dx,-.985,mid,.096,.11,span);
  // Fourth rail and insulated return, a bolted channel beside each line.
  k.ibox('metal',0x6a6561,x,-.915,mid,.102,.127,span);
  k.ibox('matte',0x242831,x-1.42,-.9,mid,.17,.13,span);
  for(const d of [-.045,.045]) k.ibox('satin',0x515251,x-1.42+d,-.829,mid,.031,.023,span);
  k.ibox('satin',0x78746b,x+1.23,-.94,mid,.1,.11,span);
  // Concrete cess drainage channel with slotted grates and signal cable trough
  k.ibox('matte',0x3d3b38,x+1.58,-1.09,mid,.24,.09,span);
  k.ibox('matte',0x1d2024,x+1.58,-1.04,mid,.13,.02,span);
  for(const cy of [-.78,-.66]) k.ibox('satin',0x2c3138,x-1.64,cy,mid,.055,.045,span);
  for(let s=start+.4;s<end;s+=1.2) k.ibox('matte',0x62574b,x,-1.056,s,2.77,.09,.24);
  for(let s=start+6;s<end;s+=18) k.ibox('metal',0x545b61,x+1.58,-1.028,s,.21,.016,.44);
}

function platformBase(k,x,s,width=5,span=PLATFORM_LENGTH) {
  k.box(terrazzo(),x,-.53,s,width,1.06,span);
  for(const side of [-1,1]) {
    const edge=x+side*(width/2-.15);
    k.ibox('matte',0x595852,edge+side*.151,-.13,s,.019,.09,span);
    k.ibox('metal',0x797870,edge+side*.156,-.088,s,.024,.021,span);
    k.ibox('matte',0x474648,edge-side*.868,.004,s,.071,.008,span);
    for(const dir of [-1,1])k.ibox('metal',0x868985,edge-side*.868+dir*.018,.01,s,.008,.01,span);
    k.ibox('satin',0xf3eddd,edge,.008,s,.25,.016,span);
    k.ibox('satin',0xe8b82b,edge-side*.29,.009,s,.18,.018,span);
    k.box(tactile(),edge-side*.62,.008,s,.4,.016,span);
    for(let d=-span/2+1;d<span/2;d+=2) {
      k.ibox('matte',0x65625b,edge-side*.62,.017,s+d,.4,.002,.014);
      k.ibox('matte',0x87847a,edge,.017,s+d,.25,.002,.013);
    }
  }
}

function furnishings(k,x,s,title,departures,heritage=false) {
  for(const dz of (heritage?[-22,14]:[-56,-22,14,54])) {
    k.ibox('matte',navy,x,2.88,s+dz,4,.9,.09);
    for(const dir of [-1,1]) {
      k.sign(title,x,2.88,s+dz-dir*.051,3.95,.87,dir>0?0:Math.PI);
      const top=heritage?9:4.24;
      k.icyl('metal',steel,x+dir*1.55,(top+3.33)/2,s+dz,.023,top-3.33);
    }
    for(const off of [-.58,0,.58]) {
      k.ibox('metal',0x7d848a,x+.84,.44,s+dz+off,.52,.085,.54);
      k.ibox('satin',0x394550,x+.64,.76,s+dz+off,.09,.58,.54);
      k.ibox('metal',steel,x+.84,.21,s+dz+off,.1,.42,.33);
    }
  }
  k.ibox('matte',0x111823,x,2.76,s+6,3.24,.78,.12);
  for(const side of [-1,1]) {
    k.sign(departures,x,2.76,s+6-side*.07,3.2,.74,side>0?0:Math.PI);
    const top=heritage?9:4.24;
    k.icyl('metal',steel,x+side*1.15,(top+3.15)/2,s+6,.02,top-3.15);
  }
  k.ibox('satin',navy,x+.85,1.05,s+21,.45,2.1,.42);
  for(let strip=0;strip<6;strip++) k.ibox('metal',0x303b4e,x+.85,.26+.045*strip,s+20.787,.31,.017,.021);
  k.icyl('satin',0xd5dfe6,x+.85,1.34,s+20.765,.11,.08,Math.PI/2);
  k.icyl('glow',0x30aefb,x+.85,1.34,s+20.72,.071,.021,Math.PI/2);
  k.ibox('glow',0xffc526,x+.85,1.68,s+20.78,.31,.24,.02);
  k.icyl('satin',steel,x+.85,.46,s-31,.25,.92);
  k.iring('metal',0xb0bec7,x+.85,.91,s-31,.25);
}

function canopy(k,x,s,glazed=false,colour=navy) {
  const glass=new THREE.MeshStandardMaterial({color:0xbadbe7,opacity:.46,transparent:true,depthWrite:false});
  for (const side of [-1,1]) {
    const centre=x+side*1.58;
    if (glazed) k.box(glass,centre,4.35,s,3.12,.08,160);
    else k.ibox('satin',stone,centre,4.35,s,3.12,.12,160);
    k.ibox('metal',steel,x+side*3.1,4.2,s,.12,.28,160);
    k.ibox('glow',lamp,x+side*1.32,3.99,s,.105,.055,159);
  }
  k.ibox('metal',steel,x,3.9,s,.24,.22,160);
  for(let d=-76;d<=76;d+=8) {
    k.ibox('satin',colour,x+.65,1.63,s+d,.183,.56,.183);
    k.ibox('metal',0x282e34,x+.65,.21,s+d,.223,.42,.223);
    k.ibox('metal',0x383c3f,x+.65,.039,s+d,.34,.078,.34);
    for(const side of [-1,1]){
      k.ibox('satin',colour,x+side*3.166,4.23,s+d,.03,.156,7.99);
      k.ibox('metal',0x687381,x+side*1.32,4.055,s+d,.18,.079,7.84);
    }
    k.ibox('metal',steel,x+.65,2.05,s+d,.17,4.1,.17);
    k.ibox('metal',steel,x,4.15,s+d,6.34,.19,.13);
    for(const side of [-1,1]) k.irod('metal',steel,x+.65,3.15,s+d,x+side*2.7,4.14,s+d,.062);
  }
}

function openAir(k) {
  k.ibox('matte',0x514b44,0,-1.27,(split-120)/2,85,.12,split+120);
  for(const side of [-1,1]) {
    for(const x of [2,10]) track(k,side*x,-120,split);
    if(side<0) for(const x of [26,30]) track(k,-x,-120,split);
    track(k,side*18,-110,110);
    platformBase(k,side*14,0);
    canopy(k,side*14,0);
    const fast=board(side>0?'6   Metropolitan fast':'1   Metropolitan fast',side>0?'Southbound':'Northbound','#9b0058');
    for (const z of [-38,0,38]) {
      k.ibox('metal',steel,side*14,3.35,z,.12,1.5,.1);
      k.sign(fast,side*13.9,2.8,z,4,.96,-side*Math.PI/2);
    }
    for(let s=-100;s<split;s+=20) {
      if(side>0 && s>110 && s<310) continue;
      k.ibox('matte',0x765548,side*33,1.6,s,.72,5.8,20);
      k.ibox('satin',stone,side*33,4.57,s,.94,.18,20);
      k.ibox('matte',0x503b34,side*32.5,1.6,s,.31,5.8,.6);
      k.ibox('matte',0xb6b0a5,side*39,4,s,9,10+(s%7)*.4,19);
    }
  }
  // Bridge Road and the five lift shafts sit clear of all running lines.
  k.ibox('metal',steel,0,5.6,-40,42,.8,10);
  for(const x of [-14,-6,6,14,7.4]) k.ibox('satin',0x879ba6,x,2.6,-40,1.36,5.2,2);
  for(let s=110;s<split;s+=36) {
    k.irod('metal',steel,-31,5,s,31,5,s,.09);
    for(const x of [-22,22]) k.icyl('metal',steel,x,2,s,.12,6);
  }
  for(const x of [-28]) {
    const sign=board('Chiltern Main Line','Marylebone');
    for (let s=360;s<split;s+=290) {
      k.ibox('metal',steel,x,.32,s,.09,2.8,.12);
      k.sign(sign,x,1.68,s,4,.94,-Math.sign(x)*Math.PI/2);
    }
  }
  // West-side depot sidings and sawtooth shed roofs.
  const depot=board('NEASDEN DEPOT','Staff access only');
  for(const x of [15,19,23]) {
    track(k,x,120,326);
    k.ibox('satin',0xddddda,x,.23,225,2.75,2.55,54);
    k.ibox('gloss',0x172b3c,x,1.08,225,2.78,.59,54);
    for(let s=201;s<=250;s+=5) k.ibox('satin',0xb12c31,x,.34,s,2.8,2.12,1.26);
  }
  for (let s=138;s<320;s+=16) {
    k.ibox('matte',0x7b6050,38,2.9,s,12,8,15.95);
    k.push('metal',0xa2adb1,'box',38,7.25,s,12.4,.18,16.3,.16);
    for(let z=-6;z<=6;z+=3) k.ibox('glow',0xffe6bf,31.94,4,s+z,.09,1.8,2.34);
  }
  k.ibox('metal',steel,13.4,3.6,220,.2,1.8,8);
  k.sign(depot,13.28,3.6,220,7.8,1.78,-Math.PI/2);
  for(const s of [217,223]) k.icyl('metal',steel,13.4,1,s,.07,4.2);
}

function vaultRibs(k,x,y,start,end,step,r,depth,colour,thickness,turn=Math.PI) {
  const shape=vault(k,x,y,start,r,depth,colour,thickness,turn);
  k.group.remove(shape);
  const count=Math.ceil((end-start)/step);
  const rings=new THREE.InstancedMesh(shape.geometry,shape.material,count);
  rings.name='Cast iron joint';
  const matrix=new THREE.Matrix4();
  for(let i=0;i<count;i++) rings.setMatrixAt(i,matrix.makeTranslation(x,y,shape.position.z-step*i));
  k.group.add(rings);
}

function tubeBore(k,start,end) {
  for(const x of [-2,2]) {
    const mid=(start+end)/2;
    vault(k,x,.95,mid,1.94,end-start,0x44484a,.13,Math.PI*1.75);
    vaultRibs(k,x,.95,start+.3,end,2.6,1.89,.1,0x272d32,.05,Math.PI*1.75);
    for(const d of [-.16,0,.16]) k.ibox('satin',0x202428,x+Math.sign(x)*1.78,.6+d,mid,.07,.07,end-start);
    for(let s=start+3;s<end;s+=9) {
      k.ibox('glow',lamp,x+Math.sign(x)*1.76,1.49,s,.08,.08,1.4);
    }
  }
}

function tile() {
  return canvasTexture(512,256,(g,w,h)=>{
    g.fillStyle='#efe2ca';g.fillRect(0,0,w,h);
    // Original pipe and deerstalker profile in a two-colour glazed tile frieze.
    for(let i=0;i<4;i++) {
      g.save();g.translate(i*128+9,69);g.fillStyle=i%2?'#724232':'#384b55';
      g.beginPath();
      for(const [x,y] of [[4,37],[16,23],[37,10],[40,4],[49,5],[52,10],[70,20],[78,31],[100,39],[76,38],[76,47],[88,62],[78,64],[77,78],[62,84],[66,95],[82,108],[12,108],[30,86],[23,64],[19,41]]) g.lineTo(x,y);
      g.fill();g.fillRect(76,70,26,3);g.fillRect(98,61,10,12);g.restore();
    }
    g.strokeStyle='#c9b99d'; g.lineWidth=2;
    for(let i=0;i<8;i++) g.strokeRect((i%4)*128,Math.floor(i/4)*128,128,128);
  });
}

function deepIsland(k,x,s,atBaker,motif) {
  const side=Math.sign(x);
  const roof=vault(k,x,1.05,s,5.86,170,ceramic());
  roof.name='Island vault';
  const {position,uv}=roof.geometry.attributes;
  for(let i=0;i<position.count;i++) {
    uv.setXY(i,position.getZ(i),5.86*Math.atan2(position.getY(i),position.getX(i)));
  }
  vaultRibs(k,x,1.05,s-84,s+85,6,5.75,.17,0x555c60,.11);
  for(const dir of [-1,1]) {
    const wall=x+dir*5.77;
    k.box(ceramic(),wall,.39,s,.17,2.95,170);
    // Subtle dark lower plinth grime & seepage staining band along deep-level walls
    k.ibox('matte',0x4c473f,wall-dir*.088,-.92,s,.02,.32,170);
    for(let ws=-74;ws<=74;ws+=19) k.ibox('matte',0x6e6659,wall-dir*.09,.18,s+ws,.016,1.15,.22);
    k.ibox('satin',dir===side&&atBaker?0x843423:0x778490,wall-dir*.11,1.62,s,.08,.27,170);
    if(atBaker) {
      motif.wrapS=THREE.RepeatWrapping;
      motif.repeat.x=3;
      for(let d=-78;d<=80;d+=6) k.sign(motif,wall-dir*.1,.85,s+d,5.98,1.12,-dir*Math.PI/2);
    }
    k.ibox('glow',lamp,x+dir*1.84,4.12,s,.12,.07,164);
  }
  for(let d=-81;d<=81;d+=6) {
    k.ibox('metal',steel,x,4.24,s+d,9.43,.16,.13);
    k.irod('metal',steel,x,4.24,s+d,x,6.88,s+d,.04);
  }
  if(atBaker) {
    const other=board(side>0?'8   Bakerloo':'9   Bakerloo',side>0?'Southbound  ·  1906':'Northbound  ·  1906','#89432d');
    for(const d of [-22,3,33]) k.sign(other,x+side*5.58,1.82,s+d,4.2,.98,-side*Math.PI/2);
    const passage=vault(k,x,1.57,s+41,1.54,10,0x865439,.24);
    passage.name='Rounded escalator approach';
    for (const edge of [-1,1]) {
      k.ibox('satin',0x943e29,x+edge*1.66,.79,s+41,.24,1.58,10);
      k.ibox('glow',lamp,x+edge*1.45,1.62,s+41,.06,.06,10);
    }
    k.sign(board('Way out ↑','Escalators  /  Marylebone Road'),x,3.54,s+36,4,.92);
  }
}

// A separate walkable passage on the route to the street. The station
// groups share no co-located visible shells.
function heritage(k) {
  const x=0;
  k.ibox('matte',0x473d34,0,-1.23,0,13.4,.22,98);
  platformBase(k,x,0,5,96);
  const arch=vault(k,0,2.42,0,6.65,98,0xffffff,.32);
  arch.name='Fowler barrel vault';
  const bricks=canvasTexture(512,512,(g,w,h)=>{
    g.fillStyle='#775641';g.fillRect(0,0,w,h);
    for(let i=0;i<16;i++) for(let j=-1;j<5;j++) {
      g.fillStyle=['#b88d69','#c9a580','#cca279','#bf9772','#b88761'][(i*3+j+5)%5];
      g.fillRect(j*128+(i%2)*64,i*32,125,29);
    }
  });
  bricks.wrapS=bricks.wrapT=THREE.RepeatWrapping;
  const {position,uv}=arch.geometry.attributes;
  for(let i=0;i<position.count;i++) {
    uv.setXY(i,position.getZ(i)/2,Math.atan2(position.getY(i),position.getX(i))*3.33);
  }
  arch.material.map=bricks;
  const title=board('BAKER STREET','5–6   Circle   /   Hammersmith & City','#efa627');
  furnishings(k,0,0,title,board('1863   /   Metropolitan Railway','Fowler vaults   ·   Way out ↑'),true);
  const lunette=canvasTexture(512,256,(g,w,h)=>{
    g.fillStyle='#ffefc2';g.beginPath();g.arc(256,256,254,Math.PI,2*Math.PI);g.fill();
    g.strokeStyle='#523622';g.lineWidth=11;
    for(let i=0;i<=10;i++) {g.beginPath();g.moveTo(256,256);g.lineTo(256+256*Math.cos(i*.314),256-256*Math.sin(i*.314));g.stroke();}
  });
  for (const side of [-1,1]) {
    track(k,side*4,-50,50);
    const direction=board(side>0?'5   Eastbound':'6   Westbound','Circle   /   Hammersmith & City','#efa627');
    k.ibox('matte',0x925941,side*6.8,1,0,.4,4.3,98);
    for(let n=0;n<21;n++) k.ibox('matte',0xba8667,side*6.58,.15*n,0,.04,.019,98);
    for(let z=-44;z<48;z+=8) {
      k.ibox('matte',0x834c38,side*6.4,1.2,z,.49,4.5,.75);
      k.sign(lunette,side*6.48,2.06,z+4,3.44,1.72,-side*Math.PI/2,{transparent:true});
      k.sign(direction,side*6.45,.74,z+4,3.68,.78,-side*Math.PI/2);
      if (side>0) vault(k,0,2.42,z,6.17,.77,0x82523f,.48);
    }
  }
  for(const z of [-49,49]) k.ibox('matte',0x452a24,0,3.8,z,13.3,10,.4);
}

function escalators(k) {
  const steelBlue=0x596975;
  k.ibox('satin',stone,0,-.15,-3,10,.3,6);
  for(const x of [-2,0,2]) {
    for(let i=0;i<48;i++){
      k.ibox('metal',steelBlue,x,i*.16-.1,i*.32+.16,1.7,.2,.32);
      k.ibox('satin',0xfbc74b,x,i*.16+.004,i*.32+.02,1.52,.008,.034);
    }
    for(const side of [-1,1]) {
      k.irod('matte',0x22262a,x+side*.82,1,0,x+side*.82,8.68,15.36,.06);
      k.push('satin',0x9ca5a8,'box',x+side*.82,.42+3.84,7.68,.12,1.05,17.2,Math.atan(.5));
    }
  }
  for(const side of [-1,1]) {
    k.push('satin',0xe4ddca,'box',side*3.22,5.65,7.68,.3,5,17.2,Math.atan(.5));
    k.irod('glow',lamp,side*2.76,3.26,0,side*2.76,10.94,15.36,.07);
  }
  k.push('matte',0x70757a,'box',0,7.94,7.68,6.4,.3,17.2,Math.atan(.5));
  k.ibox('satin',stone,0,7.52,20.36,14,.32,10);
  k.ibox('satin',stone,0,12,20.36,14,.32,10);
  k.ibox('satin',0xdec9b5,0,9.9,25.36,14,4.44,.32);
  for(const side of [-1,1]) {
    k.ibox('satin',0x762d23,side*7,9.9,20.36,.32,4.44,10);
    k.ibox('gloss',0x456479,side*1.2,9.2,25,2.25,3,.12);
    k.ibox('glow',lamp,side*2.5,11.8,20,.18,.06,8);
  }
  k.sign(board('Way out  ↑','Marylebone Road  ·  Baker Street'),0,11.22,24.88,5.2,1.2);
}

export function buildWorld() {
  const world=new THREE.Group();
  world.name='UndergroundWorld';
  function layer(name,build) {
    const k=new InteriorKit();
    build(k);
    const group=k.flush();
    group.name=name;
    world.add(group);
    return group;
  }
  const motif=tile();
  const campaigns=posterTextures();
  function station(layerKit,i,met) {
    const k=new InteriorKit();
    const s=stationS(i), bakerStop=i===BAKER_INDEX;
    const deep=i>FINCHLEY&&!met;
    for(const back of [false,true]) {
      const x=islandX(back);
      platformBase(k,x,s);
      if(deep) deepIsland(k,x,s,bakerStop,motif);
      else canopy(k,x,s,bakerStop,[0x234576,0x435064,0x406367,0x7d3844,0x426073,0x384051,0x7d385a][i]);
      if(i===0||i===FINCHLEY||bakerStop){
        const way=board(i===FINCHLEY?'Change here  ↔':'Way out  ↑',i===0?'Olympic Way  /  Stadium':bakerStop?'Marylebone Road':'Jubilee   /   Metropolitan','#efc230');
        for(const z of [-8,27]){
          k.ibox('matte',0x151d27,x,2.59,s+z,2.72,.66,.08);
          for(const d of [-1,1]){
            k.sign(way,x,2.59,s+z-d*.046,2.7,.64,d>0?0:Math.PI);
            k.icyl('metal',steel,x+d*1.13,3.54,s+z,.019,1.26);
          }
        }
      }
      const interchange=i===0||i===FINCHLEY;
      const sub=interchange?'Jubilee   /   Metropolitan':met?'Metropolitan   /   1–4':bakerStop?'Jubilee   /   Bakerloo   ·   7–10':'Jubilee';
      const title=board(JUB_STOPS[i],sub,met?'#9b0058':'#7b858f');
      const departures=interchange ? board('Jubilee '+platform(i,false,back)+'   /   Met '+platform(i,true,back),back?'Northbound':'Southbound  ·  Baker Street')
        : board('Platform '+platform(i,met,back)+'    '+(met?'Metropolitan':'Jubilee'),back?'Northbound':'Southbound');
      furnishings(k,x,s,title,departures);
      if (deep || bakerStop) for(const d of [-41,20,47]) {
        const dir=back?-1:1, wall=x+dir*(deep?5.5:6.25);
        k.ibox('metal',steel,wall,1.61,s+d,.1,2.4,1.78);
        k.sign(campaigns[(i+(d<0?0:d<30?1:2))%campaigns.length],wall-dir*.055,1.61,s+d,1.64,2.28,-dir*Math.PI/2);
      }
      if(!deep&&!bakerStop)for(const d of [-32,32]){
        const wall=x+1.88;
        k.ibox('metal',steel,wall,1.47,s+d,.12,2.55,1.78);
        k.sign(campaigns[(i+(d<0?0:1))%campaigns.length],wall-.065,1.52,s+d,1.63,2.24,-Math.PI/2);
      }
      if(!deep) {
        for(const z of [-64,-16,28,69]) {
          k.ibox('metal',steel,x,.97,s+z,.12,1.94,.12);
          k.ibox('satin',navy,x,1.81,s+z,.11,.86,3.4);
          for(const dir of [-1,1]) k.sign(title,x+dir*.065,1.81,s+z,3.34,.8,dir*Math.PI/2);
        }
      }
      if(bakerStop&&met) {
        const dir=back?-1:1;
        k.ibox('matte',0x975e46,dir*13,1.8,s,.5,6.2,170);
        for(let z=-81;z<84;z+=6) k.ibox('matte',0x754836,dir*12.6,2,s+z,.36,6,.68);
        k.ibox('satin',0xce392a,dir*2,.53,s+32,2.8,.45,.28);
        k.ibox('metal',steel,dir*2,-.25,s+32,2.1,1.2,.47);
        k.sign(board((back?'1':'4')+'   Bay','Trains terminate here','#9b0058'),dir*2,1.27,s+32,3,.7);
      }
    }
    const stationGroup=k.flush();
    stationGroup.name=JUB_STOPS[i];
    layerKit.group.add(stationGroup);
  }
  const common=layer('Wembley to Finchley',k=>{
    openAir(k);
    for(let i=0;i<=FINCHLEY;i++) station(k,i,false);
  });
  const met=layer('Cut and cover',k=>{
    const end=baker-85;
    k.ibox('matte',0x473d34,0,-1.23,(split+baker+105)/2,26,.22,baker+105-split);
    for(const side of [-1,1]) {
      track(k,side*10,split,baker+105);
      track(k,side*2,end,baker+32);
      k.ibox('matte',0x624838,side*12.7,1.5,(split+end)/2,.4,5.6,end-split);
      for(let s=split;s<end;s+=8) {
        k.ibox('glow',lamp,side*12.44,2,s,.09,.16,2);
        k.ibox('metal',steel,side*7,1.5,s,.34,5.6,.38);
        if(side>0) k.ibox('metal',steel,0,3.82,s,25,.35,.4);
      }
    }
    k.ibox('matte',0x4a423b,0,4.2,(split+end)/2,26,.42,end-split);
    station(k,BAKER_INDEX,true);
  });
  const jub=layer('Deep level',k=>{
    k.ibox('matte',0x312c29,0,-1.23,(split+baker+150)/2,25,.22,baker+150-split);
    for(const side of [-1,1]) {
      track(k,side*2,split,baker+110);
      track(k,side*10,baker-85,baker+85);
    }
    let start=split;
    for(let i=FINCHLEY+1;i<=BAKER_INDEX;i++) {
      tubeBore(k,start,stationS(i)-85);
      station(k,i,false);
      start=stationS(i)+85;
    }
    tubeBore(k,start,baker+150);
  });
  const archive=layer('Fowler vaults',heritage);
  const exit=layer('Baker Street escalators',escalators);
  return {world,common,met,jub,archive,exit};
}
