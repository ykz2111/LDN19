import * as THREE from 'three';
import { MAP_ROADS, dist2 } from './streets.js';
import { BAKER } from './bakerPlan.js';
import { terrainY } from './coords.js';
import { canvasTexture } from './interiorKit.js';

const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const colours=[0x243b53,0x646c70,0xd4d7d2,0x8e3337,0x292d31,0xb7a58d,0x1f4d3a,0xc5c9ce];
const material=(color,metalness=.12,roughness=.36)=>new THREE.MeshStandardMaterial({color,metalness,roughness});
const hermite=(a,b,before,after,t)=>{
  const m0=(b-before)*.5,m1=(after-a)*.5;
  return (2*t*t*t-3*t*t+1)*a+(t*t*t-2*t*t+t)*m0+(-2*t*t*t+3*t*t)*b+(t*t*t-t*t)*m1;
};
const sampleStations=(stations,sub=6)=>{
  const out=[];
  for(let j=0;j<stations.length-1;j++)for(let step=0;step<sub;step++){
    const t=step/sub,row=[0];
    for(let n=1;n<stations[j].length;n++){
      const a=stations[j][n],b=stations[j+1][n];
      const before=stations[Math.max(0,j-1)][n],after=stations[Math.min(stations.length-1,j+2)][n];
      row[n]=hermite(a,b,before,after,t);
    }
    row[0]=stations[j][0]*(1-t)+stations[j+1][0]*t;
    out.push(row);
  }
  out.push(stations.at(-1).slice());
  return out;
};

// Dense longitudinal loft: each station is [z, halfWidth, sillY, beltY, shoulderY, roofY].
// Cross-section uses 24 rings so fenders, belt, DLO and roof crown stay continuous.
function loftBody(stations,mat,parent,opts={}){
  const sub=opts.sub??7,ring=opts.ring??24;
  const sections=sampleStations(stations,sub);
  const positions=[],indices=[],uvs=[];
  for(let si=0;si<sections.length;si++){
    const [z,w,sill,belt,shoulder,roof]=sections[si];
    const crown=opts.crown??.06;
    for(let k=0;k<ring;k++){
      const u=k/(ring-1),side=u<=.5?1:-1,t=u<=.5?u*2: (1-u)*2;
      let x,y;
      if(t<.12){ // rocker / sill flare
        const p=t/.12;x=side*w*(.72+.18*p);y=sill+.02*p;
      }else if(t<.34){ // lower door / fender
        const p=(t-.12)/.22;x=side*w*(.9+.08*Math.sin(p*Math.PI));y=sill+p*(belt-sill)*.55;
      }else if(t<.52){ // belt line
        const p=(t-.34)/.18;x=side*w*(.98-.02*p);y=belt+p*(shoulder-belt)*.35;
      }else if(t<.74){ // window shoulder
        const p=(t-.52)/.22;x=side*w*(.96-.14*p);y=shoulder+p*(roof-shoulder)*.72;
      }else{ // roof crown
        const p=(t-.74)/.26;x=side*w*(.82-.82*p*p);y=roof+crown*(1-(2*p-1)**2)*.55;
      }
      // Mild plan taper already in w; add soft nose/tail pinch via opts.pinch if set.
      if(opts.pinch){const pinch=1-opts.pinch*Math.max(0,Math.abs(z)-opts.pinchStart||0)/(opts.pinchSpan||1);x*=Math.max(.55,pinch);}
      positions.push(x,y,z);uvs.push(u,si/(sections.length-1));
    }
  }
  for(let j=0;j<sections.length-1;j++)for(let k=0;k<ring-1;k++){
    const a=j*ring+k,b=a+1,c=(j+1)*ring+k,d=c+1;
    indices.push(a,b,d,a,d,c);
  }
  // Cap nose and tail with triangle fans.
  const noseCenter=positions.length/3;positions.push(0,sections[0][2]+.2,sections[0][0]);uvs.push(.5,0);
  const tailCenter=positions.length/3;positions.push(0,sections.at(-1)[2]+.2,sections.at(-1)[0]);uvs.push(.5,1);
  for(let k=0;k<ring-1;k++){
    indices.push(noseCenter,k+1,k);
    const base=(sections.length-1)*ring;
    indices.push(tailCenter,base+k,base+k+1);
  }
  const geo=new THREE.BufferGeometry();
  geo.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
  geo.setAttribute('uv',new THREE.Float32BufferAttribute(uvs,2));
  geo.setIndex(indices);geo.computeVertexNormals();
  const mesh=new THREE.Mesh(geo,mat);parent.add(mesh);return mesh;
}

function poly(points,mat,parent){
  const vertices=[];
  for(let i=1;i<points.length-1;i++)vertices.push(...points[0],...points[i],...points[i+1]);
  const geo=new THREE.BufferGeometry();
  geo.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));
  geo.computeVertexNormals();
  const mesh=new THREE.Mesh(geo,mat);parent.add(mesh);return mesh;
}

function part(parent,geo,mat,x,y,z,sx=1,sy=1,sz=1,rx=0,ry=0,rz=0){
  const mesh=new THREE.Mesh(geo,mat);
  mesh.position.set(x,y,z);mesh.scale.set(sx,sy,sz);mesh.rotation.set(rx,ry,rz);
  parent.add(mesh);return mesh;
}

function plateTexture(text,front){
  return canvasTexture(256,64,(g,w,h)=>{
    g.fillStyle=front?'#f5f5ee':'#f1cb2b';g.fillRect(0,0,w,h);
    g.fillStyle='#15377a';g.fillRect(0,0,22,h);
    g.fillStyle='#18191b';g.font='bold 34px monospace';g.textAlign='center';g.textBaseline='middle';
    g.fillText(text,140,34);
  });
}

function wheelAssembly(parent,side,z,rubber,chrome,trim){
  const wheel=new THREE.Group();wheel.position.set(side*.93,.355,z);
  const tire=new THREE.Mesh(new THREE.TorusGeometry(.33,.11,20,56),rubber);
  tire.rotation.y=Math.PI/2;wheel.add(tire);
  const rim=new THREE.Mesh(new THREE.CylinderGeometry(.24,.24,.09,48),chrome);
  rim.rotation.z=Math.PI/2;wheel.add(rim);
  const disc=new THREE.Mesh(new THREE.CylinderGeometry(.2,.2,.04,40),trim);
  disc.rotation.z=Math.PI/2;disc.position.x=side*.02;wheel.add(disc);
  const hub=new THREE.Mesh(new THREE.CylinderGeometry(.09,.09,.1,28),chrome);
  hub.rotation.z=Math.PI/2;wheel.add(hub);
  for(let i=0;i<12;i++){
    const spoke=part(wheel,new THREE.BoxGeometry(1,1,1),trim,0,0,0,.035,.19,.016);
    spoke.rotation.x=i*Math.PI/6;
  }
  // Brake disc hint behind rim.
  const brake=new THREE.Mesh(new THREE.CylinderGeometry(.2,.2,.02,32),material(0x4a4e52,.5,.4));
  brake.rotation.z=Math.PI/2;brake.position.x=-side*.04;wheel.add(brake);
  parent.add(wheel);wheel.userData.spin=true;return wheel;
}

export function buildUKCar(style='saloon',colour=0x243b53,plate='LN19 WBY'){
  const car=new THREE.Group();car.name=`2019 UK ${style} ${plate}`;
  const paint=material(colour,.42,.24);
  const rubber=material(0x171a1c,0,.92);
  const trim=material(0x252c31,.4,.36);
  const chrome=material(0xb7c0c3,.86,.18);
  const glass=new THREE.MeshPhysicalMaterial({
    color:0x2a4558,metalness:.2,roughness:.08,transparent:true,opacity:.72,
    side:THREE.DoubleSide,depthWrite:false,transmission:.12
  });
  const lamp=material(0xe8eadc,.2,.12);
  const tail=material(0xa01618,.12,.18);
  const seat=material(0x343b3c,0,.93);
  const dark=material(0x101214,.05,.7);
  const box=new THREE.BoxGeometry(1,1,1);
  const sphere=new THREE.SphereGeometry(1,24,16);
  const taxi=style==='taxi',hatch=style==='hatch';
  const bodyLength=taxi?4.85:hatch?4.2:4.58;
  const half=bodyLength/2;
  const roofY=taxi?1.86:hatch?1.52:1.48;
  const track=1.86;

  // Main painted shell — denser stations for UK saloon / hatch / TX silhouette.
  const bodyStations=taxi
    ? [[-half,.78,.28,.62,.78,.92],[-half+.2,.96,.24,.78,.98,1.08],[-1.55,1.0,.22,.86,1.12,1.22],
       [-.4,1.02,.22,.88,1.18,1.28],[.55,1.02,.22,.88,1.2,1.3],[1.55,1.0,.24,.84,1.1,1.2],
       [half-.22,.94,.26,.74,.96,1.06],[half,.76,.3,.58,.74,.88]]
    : hatch
    ? [[-half,.7,.26,.58,.72,.84],[-half+.16,.9,.22,.74,.92,1.02],[-1.2,.96,.2,.82,1.05,1.14],
       [-.15,.98,.2,.84,1.08,1.18],[.85,.97,.2,.84,1.1,1.2],[1.55,.94,.22,.8,1.02,1.12],
       [half-.12,.86,.26,.68,.88,.98],[half,.68,.3,.54,.7,.82]]
    : [[-half,.72,.26,.6,.74,.86],[-half+.14,.9,.22,.75,.93,1.04],[-1.25,.96,.2,.82,1.05,1.15],
       [-.2,.98,.2,.84,1.08,1.18],[.9,.98,.2,.84,1.08,1.18],[1.35,.95,.22,.8,1.0,1.1],
       [half-.14,.86,.26,.68,.86,.96],[half,.68,.3,.54,.7,.82]];
  loftBody(bodyStations,paint,car,{sub:8,ring:26,crown:.05});

  // Greenhouse / cabin loft sits on the belt for continuous A–C pillars.
  const frontZ=taxi?-1.35:hatch?-1.18:-1.2;
  const rearZ=taxi?1.55:hatch?1.48:1.12;
  const roofFront=taxi?-1.05:hatch?-.72:-.68;
  const roofRear=taxi?1.28:hatch?1.32:.78;
  loftBody([
    [frontZ,.82,.92,1.0,1.05,1.08],
    [roofFront,.78,1.0,roofY-.22,roofY-.08,roofY],
    [(roofFront+roofRear)*.4,.76,1.0,roofY-.2,roofY-.06,roofY+.02],
    [roofRear,.76,1.0,roofY-.2,roofY-.08,roofY],
    [rearZ,.8,.9,.98,1.02,1.05]
  ],paint,car,{sub:6,ring:22,crown:.04});

  // Glazing planes — slightly inset so pillars read as body thickness.
  const inset=.04;
  poly([[-.7,1.02,frontZ+inset],[.7,1.02,frontZ+inset],[.66,roofY-.1,roofFront],[-.66,roofY-.1,roofFront]],glass,car);
  poly([[.68,1.02,rearZ-inset],[-.68,1.02,rearZ-inset],[-.64,roofY-.12,roofRear],[.64,roofY-.12,roofRear]],glass,car);
  for(const side of [-1,1]){
    // Front door glass
    poly([
      [side*(.84-inset),1.04,frontZ+.08],
      [side*(.8-inset),roofY-.12,roofFront+.05],
      [side*(.79-inset),roofY-.1,-.05],
      [side*(.86-inset),1.03,-.08]
    ],glass,car);
    // Rear door / hatch glass
    poly([
      [side*(.86-inset),1.03,.05],
      [side*(.79-inset),roofY-.1,.02],
      [side*(.78-inset),roofY-.12,roofRear-.05],
      [side*(.83-inset),1.02,rearZ-.1]
    ],glass,car);

    // Door shut lines and handles.
    part(car,box,dark,side*.955,.72,-.02,.012,.55,1.85);
    part(car,box,trim,side*.948,.48,0,.03,.02,2.35);
    for(const hz of [-.58,.55])part(car,box,chrome,side*.96,.93,hz,.03,.03,.16);
    // Wing mirror
    part(car,box,trim,side*1.0,1.05,-.92,.2,.12,.28);
    part(car,box,glass,side*1.08,1.06,-.9,.012,.07,.14);
    part(car,box,lamp,side*1.1,1.055,-.93,.01,.03,.1);

    // Wheels
    for(const wz of [-1.28,1.26]){
      const wheel=wheelAssembly(car,side,wz*(bodyLength/4.55),rubber,chrome,trim);
      if(wz<0)(car.userData.frontWheels??=[]).push(wheel);
      (car.userData.wheels??=[]).push(wheel);
    }

    // Headlamps and tail lamps — rounded units rather than flat slabs.
    const head=part(car,sphere,lamp,side*.58,.68,-half-.02,.22,.14,.1);
    head.scale.set(.38,.22,.12);
    const rear=part(car,sphere,tail,side*.58,.7,half+.02,.22,.15,.1);
    rear.scale.set(.4,.24,.12);
    // Side repeater / sill reflector
    part(car,box,lamp,side*.98,.55,side<0?-half+.35:half-.35,.02,.06,.12);
    part(car,box,trim,side*.94,.42,0,.04,.08,2.0); // side skirt
  }

  // Front grille, chrome bar and number plates.
  part(car,box,trim,0,.48,-half-.04,1.55,.14,.1);
  part(car,box,chrome,0,.74,-half-.035,.82,.2,.05);
  for(let i=-4;i<=4;i++)part(car,box,dark,i*.085,.74,-half-.055,.03,.16,.02);
  part(car,box,trim,0,.48,half+.04,1.55,.14,.1);
  part(car,box,chrome,0,.72,half+.035,.7,.16,.04);
  for(const [z,front] of [[-half-.06,true],[half+.06,false]]){
    const map=plateTexture(plate,front);
    const plaque=new THREE.Mesh(new THREE.PlaneGeometry(.74,.18),new THREE.MeshBasicMaterial({map,side:THREE.DoubleSide}));
    plaque.position.set(0,.38,z);plaque.rotation.y=front?0:Math.PI;car.add(plaque);
  }

  // Bonnet scoop crease + boot lid shut.
  part(car,box,dark,0,.98,-1.55,.9,.015,1.1);
  part(car,box,dark,0,.95,half-.35,1.2,.012,.5);

  // Cabin interior cues (visible through glass).
  part(car,box,trim,0,1.18,.05,1.3,.05,.22);
  for(const z of [-.22,.58])for(const x of [-.42,.42])part(car,box,seat,x,1.12,z,.42,.48,.45);
  const wheelSteer=new THREE.Mesh(new THREE.TorusGeometry(.17,.02,12,28),trim);
  wheelSteer.position.set(.46,1.24,-.5);wheelSteer.rotation.x=-.35;car.add(wheelSteer);

  // Roof furniture: taxi light or aerial.
  if(taxi){
    part(car,box,trim,0,roofY+.06,-.05,.72,.14,.34);
    part(car,box,lamp,0,roofY+.13,-.05,.54,.05,.24);
  }else{
    const aerial=part(car,new THREE.CylinderGeometry(.008,.01,.32,8),trim,0,roofY+.16,roofRear-.2);
    aerial.rotation.x=-.35;
  }

  // Underbody shadow panel for contact grounding.
  part(car,box,dark,0,.12,0,1.55,.04,bodyLength*.9);

  car.userData.track=track;
  return car;
}

const roadSegments=MAP_ROADS.filter(([,width])=>width>0).flatMap(([,width,points])=>points.slice(1).map((b,i)=>{
  const a=points[i],dx=b[0]-a[0],ds=b[1]-a[1],len=Math.hypot(dx,ds);
  return {x:a[0],s:a[1],u:dx/len,v:ds/len,len,width};
}));

export function onRoad(x,s){
  if(x>BAKER.x0+3&&x<BAKER.x1-3&&s>BAKER.s0+3&&s<BAKER.s1-3){
    if(Math.abs(s-BAKER.roadS)<BAKER.roadW/2-1.1)return true;
    for(const [cx,w] of [[BAKER.bakerX,12.4],[BAKER.allsopX,10],[BAKER.chilternStX,10]])
      if(Math.abs(x-cx)<w/2-1.1&&Math.abs(s-BAKER.roadS)>BAKER.roadW/2-1.5)return true;
    return false;
  }
  return roadSegments.some(e=>dist2(e,x,s)<(e.width/2-1.1)**2);
}

export class Traffic {
  constructor(root){
    this.items=[];this.rider=null;this.mounted=false;
    const specs=[
      {x:-28,s:-15.2,yaw:Math.PI/2,style:'hatch',parked:true},
      {x:-31,s:BAKER.roadS+10.2,yaw:Math.PI/2,style:'saloon',parked:true},
      ...[[-95,-15.6,1,-148,148],[74,-19.4,-1,-148,148],
          [-112,BAKER.roadS+6,1,-132,132],[-32,BAKER.roadS+6,1,-132,132],[112,BAKER.roadS-6,-1,-132,132],[27,BAKER.roadS-6,-1,-132,132],
          [-112,231.6,1,-126,126],[95,228.4,-1,-126,126],[-100,475.6,1,-112,128],[110,472.4,-1,-112,128]]
          .map(([x,s,dir,min,max],i)=>({x,s,dir,min,max,yaw:dir*Math.PI/2,style:i===1?'taxi':i%3===0?'saloon':'hatch'}))
    ];
    specs.forEach((v,i)=>{
      const group=buildUKCar(v.style,colours[i%colours.length],`LN19 ${String.fromCharCode(65+i)}${String.fromCharCode(66+i)}${19+i}`);
      group.position.set(v.x,v.s>2300?0:terrainY(v.x,v.s),-v.s);group.rotation.y=v.yaw;root.add(group);
      this.items.push({...v,group,speed:0,phase:i*3.1});
    });
  }
  near(x,s){
    if(this.rider)return null;
    let best=null,d=3.15;
    for(const car of this.items){if(!car.parked)continue;const distance=Math.hypot(x-car.x,s-car.s);if(distance<d){best=car;d=distance;}}
    return best;
  }
  blocks(x,s,ignore=this.rider){
    for(const car of this.items){if(car===ignore)continue;
      const dx=x-car.x,ds=s-car.s,forward=dx*Math.sin(car.yaw)+ds*Math.cos(car.yaw),side=dx*Math.cos(car.yaw)-ds*Math.sin(car.yaw);
      if(Math.abs(forward)<2.35&&Math.abs(side)<1.02)return true;
    }
    return false;
  }
  mount(x,s){const car=this.near(x,s);if(!car)return null;this.rider=car;this.mounted=true;return car;}
  dismount(canStand){
    const car=this.rider;if(!car)return null;car.speed=0;this.rider=null;this.mounted=false;
    for(const side of [1,-1]){const x=car.x+side*Math.cos(car.yaw)*2.1,s=car.s-side*Math.sin(car.yaw)*2.1;if(canStand(x,s))return {x,s,yaw:car.yaw};}
    return {x:car.x,s:car.s,yaw:car.yaw};
  }
  update(dt,throttle,brake,steer,player){
    for(const car of this.items){
      if(car===this.rider)continue;
      if(!car.parked){
        const baker=car.s>2300,min=car.min,max=car.max;
        let stop=Math.hypot(player.x-car.x,player.s-car.s)<4.4&&!player.car;
        if(this.rider&&Math.abs(car.s-this.rider.s)<2.3){const gap=(this.rider.x-car.x)*car.dir;if(gap>0&&gap<8)stop=true;}
        for(const other of this.items)if(other!==car&&other.s===car.s&&other.dir===car.dir){
          const gap=(other.x-car.x)*car.dir;if(gap>0&&gap<7.5)stop=true;
        }
        car.speed+=((stop?0:baker?8:6)-car.speed)*Math.min(1,dt*1.8);
        car.x+=car.dir*car.speed*dt;
        if(car.x*car.dir>max){car.x=car.dir>0?min:-min;car.speed=0;}
      }
      this.place(car,dt);
    }
    const car=this.rider;if(!car)return;
    const t=clamp(throttle,0,1),b=clamp(brake,0,1),turn=clamp(steer,-1,1);
    car.speed=clamp(car.speed+(t*3.8-b*(car.speed>0?10:2.5)-Math.sign(car.speed)*.75)*dt,-4,13);
    if(!t&&!b&&Math.abs(car.speed)<.08)car.speed=0;
    let yaw=car.yaw+turn*dt*clamp(Math.abs(car.speed)*.085,0,.68)*Math.sign(car.speed);
    const step=car.speed*dt,nx=car.x+Math.sin(yaw)*step,ns=car.s+Math.cos(yaw)*step;
    const sideX=Math.cos(yaw)*.82,sideS=-Math.sin(yaw)*.82,frontX=Math.sin(yaw)*1.95,frontS=Math.cos(yaw)*1.95;
    const clear=[[-1,-1],[1,-1],[-1,1],[1,1]].every(([side,end])=>onRoad(nx+side*sideX+end*frontX,ns+side*sideS+end*frontS));
    if(clear&&!this.blocks(nx,ns,car)){car.x=nx;car.s=ns;car.yaw=yaw;}else car.speed=0;
    for(const wheel of car.group.userData.frontWheels||[])wheel.rotation.y=turn*.26;
    this.place(car,dt);
  }
  place(car,dt){
    car.group.position.set(car.x,car.s>2300?0:terrainY(car.x,car.s),-car.s);
    car.group.rotation.y=car.yaw;
    for(const wheel of car.group.userData.wheels||[])wheel.rotation.x+=car.speed*dt/.34;
  }
  get x(){return this.rider?.x??0;} get s(){return this.rider?.s??0;} get yaw(){return this.rider?.yaw??0;} get speed(){return this.rider?.speed??0;}
}
