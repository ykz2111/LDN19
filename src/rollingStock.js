import { moquette, rubber } from './railFinishes.js';
import * as THREE from 'three';
import { InteriorKit, canvasTexture, fitText } from './interiorKit.js';
import { DOORS, DOOR_HALF, WALLS, HALF_CAR, PITCH, service, carOffset } from './railPlan.js';

// Continuous hollow roof section. The 1996 Stock shoulders roll into the
// bodyside much lower than the shallow S8 eaves. Local s increases south.
function roof(width, height, radius) {
  const shape = new THREE.Shape();
  const x = width/2-radius, y = height-radius;
  shape.moveTo(-width/2,y);
  shape.absarc(-x,y,radius,Math.PI,Math.PI/2,true);
  shape.lineTo(x,height);
  shape.absarc(x,y,radius,Math.PI/2,0,true);
  shape.lineTo(width/2-.055,y);
  shape.absarc(x,y,radius-.055,0,Math.PI/2,false);
  shape.lineTo(-x,height-.055);
  shape.absarc(-x,y,radius-.055,Math.PI/2,Math.PI,false);
  shape.closePath();
  const geometry = new THREE.ExtrudeGeometry(shape,{depth:2*HALF_CAR,bevelEnabled:false,curveSegments:12});
  geometry.translate(0,0,-HALF_CAR);
  return geometry;
}

function routeMap(met) {
  const stops=service(met);
  return canvasTexture(1536,178,(g,w,h)=>{
    g.fillStyle='#fffcf6'; g.fillRect(0,0,w,h);
    g.fillStyle=met?'#9b0058':'#7b858f'; g.fillRect(0,0,w,64);
    fitText(g,met?'Metropolitan   /   S8 Stock':'Jubilee   /   1996 Stock',32,33,w-64,42,'white',800,'left');
    g.fillRect(90,95,w-180,10);
    stops.forEach((name,i)=>{
      const x=90+(w-180)*i/(stops.length-1);
      g.beginPath(); g.arc(x,100,12,0,Math.PI*2); g.fillStyle='white'; g.fill();
      g.lineWidth=5; g.strokeStyle='#202e47'; g.stroke();
      fitText(g,name,x,144,145,24,'#16263d',700);
    });
  });
}

// Four moving groups per consist, one for each side and slide direction.
// The leaf slides outside the jamb. All carriages use the same apertures.
function slidingDoors(car, count, half, glass) {
  const doors=[];
  for(const side of [-1,1]) {
    const leaves=[];
    for(const dir of [-1,1]) {
      const k=new InteriorKit();
      for(let i=0;i<count;i++) for(const centre of DOORS) {
        const s=carOffset(i,count)+centre-dir*.36;
        const x=side*(half+.024);
        for (const edge of [-1,1]) k.ibox('gloss',0xc91429,x,1.31,s+edge*.318,.045,.94,.084);
        k.ibox('gloss',0xc91429,x,.43,s,.045,.82,.72);
        k.ibox('gloss',0xc91429,x,1.86,s,.045,.16,.72);
        k.ibox('matte',0x181919,x,.01,s,.05,.02,.72);
        k.box(glass,x,1.31,s,.016,.94,.552);
        for (const edge of [-1,1]) {
          k.ibox('matte',0x241e24,x,1.31,s+edge*.272,.049,.95,.032);
          k.ibox('matte',0x241e24,x,1.31+edge*.46,s,.049,.032,.55);
        }
        k.ibox('matte',0x241e24,x,.97,s+dir*.352,.051,1.94,.016);
      }
      const mesh=k.flush();
      car.add(mesh);
      leaves.push({mesh,dir,baseZ:0});
    }
    doors.push({side,leaves});
  }
  return doors;
}

export function buildCar(met) {
  const width=met?2.92:2.63, half=width/2, height=met?2.48:2.2;
  const radius=met?.23:.49, rail=met?0x9b0058:0xe9b52a;
  const count=met?8:7, car=new THREE.Group();
  car.name=met?'Metropolitan S8':'Jubilee 1996';
  car.userData={width,count,gangway:met,transverse:met};
  const kit=new InteriorKit(), shell=0xe7e9e9, navy=0x20385a;
  const glass=new THREE.MeshStandardMaterial({color:0x7fbed0,roughness:.11,transparent:true,opacity:.21,depthWrite:false});
  const roofMesh=new THREE.Mesh(roof(width,height,radius),new THREE.MeshStandardMaterial({color:shell}));
  const doors=slidingDoors(car,count,half,glass), strip=routeMap(met);
  // One detailed module is shared across the consist.
  const length=2*HALF_CAR;
  const fabric=moquette(met);
  // Every car in the consist shares one display. Redraw only on a change
  // of message, even if the player is moving between carriages.
  const display=canvasTexture(640,72,()=>{});
  function setMessage(text) {
    if (display.name===text) return;
    display.name=text;
    const g=display.image.getContext('2d');
    g.fillStyle='#141717';
    g.fillRect(0,0,640,72);
    fitText(g,text,320,38,612,48,'#ffb43c');
    display.needsUpdate=true;
  }
  for (const dir of [-1,1]) {
    const y=height-.17;
    kit.ibox('matte',0x25292e,0,y,dir*6.6,1.34,.19,.12);
    kit.sign(display,0,y,dir*6.535,1.28,.144,dir>0?0:Math.PI);
  }
  kit.box(rubber(),0,-.055,0,width,.11,length);
  kit.ibox('matte',0x282e34,0,-.38,0,width-.42,.54,length-.2);
  for (const s of [-7,7]) for (const x of [-.72,.72]) {
    kit.icyl('metal',0x43484d,x,-.62,s,.31,.16,0,0,Math.PI/2);
  }
  for (const side of [-1,1]) {
    const x=side*(half-.04);
    for (const [a,b] of WALLS) {
      const len=b-a, mid=(a+b)/2;
      kit.ibox('satin',navy,x,.46,mid,.08,.92,len);
      kit.ibox('satin',shell,x,.965,mid,.08,.09,len);
      for (const s of [a+.075,b-.075]) kit.ibox('satin',shell,x,1.36,s,.08,.70,.15);
      kit.box(glass,x,1.36,mid,.04,.7,len-.3);
      // Recessed glazing bead, sill, centre mullion and a kick plate.
      for (const y of [1.01,1.71]) kit.ibox('matte',0x202731,x,y,mid,.092,.045,len-.27);
      for (const z of [a+.15,b-.15,mid]) kit.ibox('matte',0x202731,x,1.36,z,.092,.71,.043);
      kit.ibox('metal',0xabb7bb,side*(half-.094),.98,mid,.06,.02,len-.28);
      kit.ibox('metal',0x788087,x,.06,mid,.094,.1,len);
      if (met) kit.ibox('satin',shell,x,1.98,mid,.08,.54,len);
      kit.ibox('satin',met?rail:0x7b858f,side*(half-.085),1.66,mid,.015,.07,len);
      if (met && Math.abs(mid)>4 && Math.abs(mid)<7) {
        // Paired transverse seats facing each other on both sides of the aisle.
        for (const dir of [-1,1]) for (const dx of [.65,1.1]) {
          const s=mid+.81*dir;
          kit.ibox('matte',navy,side*dx,.23,s,.37,.46,.39);
          kit.box(fabric,side*dx,.49,s,.43,.105,.48);
          kit.box(fabric,side*dx,.82,s+dir*.24,.43,.66,.095);
          kit.ibox('satin',rail,side*dx,1.14,s+dir*.24,.43,.045,.11);
        }
      } else {
        const perch=!met && len<2, n=Math.floor((len-.25)/.46), pitch=(len-.25)/n;
        const seatX=side*(half-(perch?.23:.36));
        kit.ibox('satin',navy,seatX,.215,mid,perch?.21:.48,.43,len-.22);
        for (let j=0;j<n;j++) {
          const s=mid+(j-(n-1)/2)*pitch;
          kit.box(fabric,seatX,perch?.65:.48,s,perch?.26:.53,perch?.44:.12,pitch-.012);
          kit.box(fabric,side*(half-.155),.75,s,.125,.51,pitch-.015);
          if (!perch && j>0) kit.irod('metal',0xadb4b5,seatX-side*.21,.65,s-pitch/2,seatX+side*.17,.65,s-pitch/2,.017);
        }
      }
      for (const s of [a+.12,b-.12]) kit.icyl('gloss',rail,side*(half-.54),.99,s,.022,1.98);
    }
    for (const s of DOORS) {
      kit.ibox('satin',0xe8c458,side*(half-.14),.008,s,.25,.016,DOOR_HALF*2);
      if (met) kit.ibox('satin',shell,x,2.095,s,.08,.31,DOOR_HALF*2);
      else kit.ibox('satin',shell,side*(half-.105),1.96,s,.08,.04,DOOR_HALF*2);
      if (met) kit.sign(strip,side*(half-.09),2.09,s,2.25,.25,-side*Math.PI/2);
    }
    kit.irod('gloss',rail,side*(half-.54),1.98,-9.6,side*(half-.54),1.98,9.6,.024);
    for (let s=-9;s<10;s+=1.5) {
      kit.irod('metal',0x969da4,side*(half-.54),1.98,s,side*(half-.54),height-.06,s,.014);
      kit.iring('gloss',rail,side*(half-.54),1.9,s,.074,1,0,Math.PI/2);
    }
    for (let s=-8;s<=8;s+=2) {
      kit.ibox('glow',met?0xecfaff:0xfff3d9,side*.57,height-.073,s,.17,.036,1.85);
      if (met) for (let j=0;j<4;j++) kit.ibox('matte',0x7d8891,side*(.14+j*.06),height-.063,s,.034,.016,1.9);
    }
  }
  function endWall(k, dir, cab) {
    const s=dir*(HALF_CAR-.06);
    const lintel=met?2.12:1.7;
    for (const side of [-1,1]) k.ibox('satin',cab?0xbe1a28:shell,side*(half+.52)/2,lintel/2,s,half-.52,lintel,.12);
    k.ibox('satin',cab?0xbe1a28:shell,0,(lintel+height-.055)/2,s,width-2*radius,height-lintel-.055,.12);
    if (!met || cab) {
      k.ibox('satin',cab?0xb42529:0x63707b,0,lintel/2,s,1.04,lintel,.12);
      k.ibox('gloss',0x182938,0,1.3,s-dir*.068,.66,.69,.018);
      k.ibox('metal',0xbfc4c8,.35,.92,s-dir*.09,.057,.29,.05);
      if (cab) {
        k.ibox('gloss',0x172734,0,1.41,s+dir*.07,width-.4,.77,.03);
        for (const x of [-.85,.85]) k.icyl('glow',0xfff1bc,x,.53,s+dir*.08,.1,.04,Math.PI/2);
      }
    }
  }
  if (!met) for (const dir of [-1,1]) {
    kit.sign(strip,0,1.89,dir*(HALF_CAR-.13),2.13,.25,dir>0?0:Math.PI);
  }
  const module=kit.flush();
  module.add(roofMesh);
  const links=new InteriorKit();
  for (let i=0;i<count;i++) {
    const offset=carOffset(i,count);
    const body=module.clone();
    body.name='Car '+(i+1);
    body.position.z=-offset;
    car.add(body);
    if (i===0 || i===count-1) {
      const cabKit=new InteriorKit();
      endWall(cabKit,i===0?-1:1,true);
      body.add(cabKit.flush());
    }
    if (i<count-1) links.ibox('metal',0x555c60,0,-.35,offset+PITCH/2,.27,.25,.6);
    if (met && i<count-1) {
      const s=offset+PITCH/2;
      links.ibox('matte',0x44484a,0,-.04,s,1.15,.08,.6);
      links.ibox('matte',0x494e54,0,2.18,s,1.15,.08,.6);
      for (const side of [-1,1]) for (let j=0;j<10;j++) {
        links.ibox('matte',j%2?0x30363c:0x646a71,side*.56,1.09,s-.27+j*.06,.08,2.18,.06);
      }
    }
    if (!met) for (const dir of [-1,1]) {
      if ((i===0 && dir<0) || (i===count-1 && dir>0)) continue;
      const end=new InteriorKit();
      endWall(end,dir,false);
      body.add(end.flush());
    }
  }
  car.add(links.flush());
  const lamp=new THREE.PointLight(0xfff5e1,4,9,2);
  lamp.position.set(0,1.97,-2.5);
  car.add(lamp);
  return {car,doors,lamp,setMessage};
}
