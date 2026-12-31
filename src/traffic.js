import { BAKER, bakerStreetAt } from './bakerPlan.js';
import * as THREE from 'three';
import { MAP_ROADS, dist2 } from './streets.js';
import { terrainY } from './coords.js';
import { batchFittings, silhouette } from './vehicleKit.js';
import { buildBus } from './busModel.js';
import { canvasTexture } from './interiorKit.js';
import { cleanMesh, roundedBoxMesh, toGeometry } from './procedural-mesh.js';

const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
// The four bumper corners probed in update(); hoisted so the driving loop
// reuses one array instead of allocating five fresh arrays every frame.
const DRIVE_CORNERS=[[-1,-1],[1,-1],[-1,1],[1,1]];
const colours=[0x243b53,0x646c70,0xd4d7d2,0x8e3337,0x292d31,0xb7a58d,0x1f4d3a,0xc5c9ce];
const material=(color,metalness=.18,roughness=.34)=>new THREE.MeshPhysicalMaterial({
  color,metalness,roughness,clearcoat:.82,clearcoatRoughness:.12,envMapIntensity:1.2
});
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
      // Raise the lower sill through both wheel arches, preserving a continuous
      // curved highlight along the waist. The launch model's opaque greenhouse
      // is replaced by six genuinely open glazed panels below.
      const dz=Math.min(...opts.axles.map(axle=>Math.abs(z-axle)));
      const base=dz<.39 ? Math.max(sill,.34+Math.sqrt(.39**2-dz*dz)) : sill;
      const waist=Math.min(roof-.06,Math.max(belt,base+.05));
      if(t<.32){
        const p=t/.32;
        x=side*w*(.952+.032*p+.018*Math.sin(p*Math.PI));
        y=base+(waist-base)*p;
      }else if(t<.55){
        const p=(t-.32)/.23;
        x=side*w*(.984+.025*Math.sin(p*Math.PI)-.08*p);
        y=waist+(roof-waist)*p;
      }else{
        const p=(t-.55)/.45;
        x=side*w*.904*(1-p);
        y=roof+crown*(1-(1-p)**2);
      }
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
  const vertices=[],uv=[];
  for(let i=1;i<points.length-1;i++){
    vertices.push(...points[0],...points[i],...points[i+1]);
    uv.push(0,0,1,i===1?0:1,i===1?1:0,1);
  }
  const geo=new THREE.BufferGeometry();
  geo.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));
  geo.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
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
  const wheel=new THREE.Group();
  wheel.position.set(side*.886,.35,z);
  wheel.rotation.order='YXZ';
  const tyre=new THREE.TorusGeometry(.261,.089,12,34);
  part(wheel,tyre,rubber,0,0,0,1,1,1,0,Math.PI/2);
  const rim=new THREE.TorusGeometry(.209,.017,7,30);
  part(wheel,rim,chrome,side*.074,0,0,1,1,1,0,Math.PI/2);
  const disc=new THREE.CylinderGeometry(.194,.194,.028,24);
  part(wheel,disc,trim,side*.041,0,0,1,1,1,0,0,Math.PI/2);
  part(wheel,disc,chrome,side*.087,0,0,.33,1,.33,0,0,Math.PI/2);
  const spoke=new THREE.BoxGeometry(.029,.185,.032);
  for(let i=0;i<10;i++){
    const a=2*i*Math.PI/10;
    part(wheel,spoke,chrome,side*.074,.128*Math.cos(a),.128*Math.sin(a),1,1,1,a+.12);
  }
  // Slim circumferential grooves break up the rubber's specular highlight.
  const groove=new THREE.TorusGeometry(.347,.0035,4,34);
  for(const x of [-.03,0,.03]) part(wheel,groove,trim,x,0,0,1,1,1,0,Math.PI/2);
  batchFittings(wheel);
  parent.add(wheel);
  wheel.userData.spin=true;
  return wheel;
}

let droplets;
function rainGlass() {
  if(!droplets){
    droplets=canvasTexture(128,128,g=>{
      g.fillStyle='#212121';
      g.fillRect(0,0,128,128);
      for(let i=0;i<240;i++){
        const x=(i*83.162)%128,y=(i*i*31.673)%128;
        g.fillStyle=i%3?'#777':'#aaa';
        g.fillRect(x,y,1.3,i%9===1?8:1.75);
      }
    });
    droplets.colorSpace=THREE.NoColorSpace;
  }
  return droplets;
}

let treadBump;
function rubberTreadMap() {
  if (!treadBump) {
    treadBump = canvasTexture(128, 128, (g, w, h) => {
      g.fillStyle = '#808080';
      g.fillRect(0, 0, w, h);
      g.fillStyle = '#383838';
      for (let x = 18; x < w; x += 28) g.fillRect(x, 0, 6, h);
      g.strokeStyle = '#525252';
      g.lineWidth = 3;
      for (let y = 0; y < h; y += 16) {
        g.beginPath(); g.moveTo(0, y); g.lineTo(w, y + 10); g.stroke();
      }
    });
    treadBump.wrapS = treadBump.wrapT = THREE.RepeatWrapping;
    treadBump.repeat.set(6, 2);
    treadBump.colorSpace = THREE.NoColorSpace;
  }
  return treadBump;
}

function distantCar(colour,length,roof,axles) {
  const wheel=new THREE.CylinderGeometry(.35,.35,.19,14).rotateZ(Math.PI/2);
  const half=length/2;
  const bodyGeo=toGeometry(cleanMesh(roundedBoxMesh([-.93, -half, .32, .93, half, .94], .085, 2)));
  const cabinGeo=toGeometry(cleanMesh(roundedBoxMesh([-.76, -1.04, .92, .76, 1.12, roof], .095, 2)));
  const roofGeo=toGeometry(cleanMesh(roundedBoxMesh([-.72, -.88, roof-.06, .72, .92, roof+.03], .04, 2)));
  const lensGeo=toGeometry(cleanMesh(roundedBoxMesh([-.21, -.04, -.07, .21, .04, .07], .02, 1)));
  return silhouette([
    [bodyGeo,colour,0,0,0],
    [cabinGeo,0x223843,0,0,.04],
    [roofGeo,colour,0,0,.04],
    ...axles.flatMap(z=>[-1,1].map(side=>[wheel,0x151515,side*.885,.35,z])),
    ...[-1,1].flatMap(side=>[
      [lensGeo,0xf5ebca,side*.6,.72,-length/2],
      [lensGeo,0xdf3030,side*.6,.72,length/2]
    ])
  ]);
}

export function buildUKCar(style='saloon',colour=0x243b53,plate='LN19 WBY'){
  const car=new THREE.Group();car.name=`2019 UK ${style} ${plate}`;
  const paint=new THREE.MeshPhysicalMaterial({color:colour,metalness:.37,roughness:.31,clearcoat:.65,clearcoatRoughness:.17});
  const chassis=new THREE.Group();
  chassis.name='Suspended body';
  const rubber=new THREE.MeshStandardMaterial({color:0x171a1c,metalness:0,roughness:.92,bumpMap:rubberTreadMap(),bumpScale:.006});
  const trim=material(0x252c31,.4,.36);
  const chrome=material(0xb7c0c3,.86,.18);
  const glass=new THREE.MeshPhysicalMaterial({
    color:0x365568,metalness:.2,roughness:.1,transparent:true,opacity:.54,
    side:THREE.DoubleSide,depthWrite:false,bumpMap:rainGlass(),bumpScale:0
  });
  const lamp=material(0xe8eadc,.2,.12);
  const tail=material(0xa01618,.12,.18);
  const signals=[material(0xf29925),material(0xf29925)];
  const instrument=material(0x86bdd5);
  lamp.emissive.setHex(0xfff6df);
  tail.emissive.setHex(0xff1616);
  instrument.emissive.setHex(0x58a0e2);
  for (const signal of signals) signal.emissive.setHex(0xff7d19);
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
  const axles=[-1.28,1.26].map(z=>z*(bodyLength/4.55));
  for (const row of bodyStations) row[5]=Math.min(1.016,row[5]);
  loftBody(bodyStations,paint,chassis,{sub:15,ring:29,crown:.019,axles});

  // Greenhouse / cabin loft sits on the belt for continuous A–C pillars.
  const frontZ=taxi?-1.35:hatch?-1.18:-1.2;
  const rearZ=taxi?1.55:hatch?1.48:1.12;
  const roofFront=taxi?-1.05:hatch?-.72:-.68;
  const roofRear=taxi?1.28:hatch?1.32:.78;
  const roofGeo=toGeometry(cleanMesh(roundedBoxMesh([-.745, roofFront-.035, roofY-.09, .745, roofRear+.035, roofY+.018], .042, 2)));
  part(chassis,roofGeo,paint,0,0,0);
  // Raked windscreens with a dark ceramic border.
  poly([[-.837,1.014,frontZ],[.837,1.014,frontZ],[.74,roofY-.061,roofFront],[-.74,roofY-.061,roofFront]],glass,chassis);
  poly([[.837,1.014,rearZ],[-.837,1.014,rearZ],[-.74,roofY-.061,roofRear],[.74,roofY-.061,roofRear]],glass,chassis);
  const wipers=[];
  for(const side of [-1,1]){
    const signal=signals[side>0?1:0];
    const axis=new THREE.Group();
    axis.position.set(side*.358,1.04,frontZ-.019);
    axis.rotation.x=Math.atan2(roofFront-frontZ,roofY-1.075);
    chassis.add(axis);
    const blade=part(axis,box,trim,0,0,0,.018,.438,.015);
    blade.geometry=box.clone().translate(0,.5,0);
    wipers.push(blade);
    for(const [base,top] of [[frontZ,roofFront],[rearZ,roofRear]]){
      const incline=Math.atan2(top-base,roofY-1.04);
      const pillar=part(chassis,box,paint,side*.792,(roofY+1)/2,(top+base)/2,.124,Math.hypot(top-base,roofY-1),.101);
      pillar.rotation.set(incline,0,side*.11,'ZXY');
      poly([[side*.837,1.014,base],[side*.74,roofY-.061,top],[side*.74,roofY-.061,.08],[side*.837,1.014,.08]],glass,chassis);
    }
    part(chassis,box,trim,side*.79,(roofY+1)/2,.08,.063,roofY-.995,.124,0,0,side*.195);
    part(chassis,box,chrome,side*.852,1.017,(rearZ+frontZ)/2,.044,.024,rearZ-frontZ);
    for(const hz of [-.20,.872])part(chassis,toGeometry(cleanMesh(roundedBoxMesh([-.022, -.079, -.016, .022, .079, .016], .009, 2))),chrome,side*(taxi?1.005:.966),.868,hz);
    part(chassis,box,dark,side*(taxi?1.006:.965),.578,.08,.027,.655,.012);
    part(chassis,toGeometry(cleanMesh(roundedBoxMesh([-.105, -.088, -.058, .105, .088, .058], .028, 2))),trim,side*1.005,1.071,-.92);
    part(chassis,toGeometry(cleanMesh(roundedBoxMesh([-.07, -.005, -.039, .07, .005, .039], .003, 1))),chrome,side*1.04,1.071,-.828);
    part(chassis,box,signal,side*1.057,1.056,-1.013,.09,.017,.007);
    // Wheels
    for(const wz of axles){
      const wheel=wheelAssembly(car,side,wz,rubber,chrome,trim);
      if(wz<0)(car.userData.frontWheels??=[]).push(wheel);
      (car.userData.wheels??=[]).push(wheel);
    }

    const lampHousing=toGeometry(cleanMesh(roundedBoxMesh([-.24, -.032, -.087, .24, .032, .087], .024, 2)));
    const mainLens=toGeometry(cleanMesh(roundedBoxMesh([-.183, -.014, -.061, .183, .014, .061], .012, 2)));
    for(const dir of [-1,1]){
      const z=dir*(half+.014);
      part(chassis,lampHousing,trim,side*.556,.671,z);
      part(chassis,mainLens,dir<0?lamp:tail,side*.522,.67,dir*(half+.053));
      part(chassis,box,signal,side*.743,.67,dir*(half+.055),.062,.121,.023);
      part(chassis,box,chrome,side*.519,.724,dir*(half+.07),.36,.015,.013);
    }
    part(chassis,box,trim,side*.94,.237,0,.053,.064,1.73);
  }

  // Front grille, sculpted bumpers and number plates.
  const bumperGeo=toGeometry(cleanMesh(roundedBoxMesh([-.78, -.05, -.07, .78, .05, .07], .038, 2)));
  part(chassis,bumperGeo,trim,0,.48,-half-.04);
  part(chassis,toGeometry(cleanMesh(roundedBoxMesh([-.29, -.025, -.08, .29, .025, .08], .022, 2))),chrome,0,.697,-half-.035);
  for(let i=-3;i<=3;i++)part(chassis,box,dark,i*.085,.74,-half-.055,.03,.16,.02);
  part(chassis,bumperGeo,trim,0,.48,half+.04);
  part(chassis,toGeometry(cleanMesh(roundedBoxMesh([-.35, -.02, -.08, .35, .02, .08], .018, 2))),chrome,0,.72,half+.035);
  for(const [z,front] of [[-half-.06,true],[half+.06,false]]){
    const map=plateTexture(plate,front);
    const plaque=new THREE.Mesh(new THREE.PlaneGeometry(.74,.18),new THREE.MeshBasicMaterial({map,side:THREE.DoubleSide}));
    plaque.position.set(0,.38,z);plaque.rotation.y=front?Math.PI:0;chassis.add(plaque);
  }

  // UK driving position, passenger seats and two instrument binnacles.
  part(chassis,box,trim,0,1.053,-.826,1.47,.08,.35);
  part(chassis,box,trim,0,1.065,0,.23,.09,1.36);
  for(const z of [.02,.68])for(const x of [-.42,.42]){
    part(chassis,box,seat,x,1.112,z,.438,.245,.136);
    part(chassis,sphere,seat,x,1.297,z,.149,.106,.078);
  }
  for(const x of [.359,.536])part(chassis,sphere,instrument,x,1.118,-.65,.074,.042,.016);
  const wheelSteer=new THREE.Mesh(new THREE.TorusGeometry(.146,.016,8,22),trim);
  wheelSteer.position.set(.447,1.128,-.51);wheelSteer.rotation.x=-.35;
  wheelSteer.userData.moving=true;
  chassis.add(wheelSteer);
  const driver=new THREE.Group();
  part(driver,sphere,seat,.424,1.097,-.162,.231,.182,.123);
  part(driver,sphere,material(0xbe8560),.424,1.286,-.206,.089,.129,.095);
  part(driver,sphere,dark,.424,1.352,-.197,.093,.076,.104);
  for(const side of [-1,1])part(driver,box,seat,.425+side*.151,1.084,-.338,.073,.092,.32);
  batchFittings(driver);
  chassis.add(driver);

  // Roof furniture: amber "TAXI" illuminated sign on London Black Cab, or aerial.
  if(taxi){
    const taxiAmber=material(0xffa91f,.1,.2);
    taxiAmber.emissive.setHex(0xff9d14);
    taxiAmber.emissiveIntensity=1.65;
    part(chassis,box,trim,0,roofY+.055,-.38,.64,.12,.22);
    part(chassis,box,taxiAmber,0,roofY+.062,-.48,.52,.085,.045);
  }else{
    const aerial=part(chassis,new THREE.CylinderGeometry(.008,.01,.32,8),trim,0,roofY+.16,roofRear-.2);
    aerial.rotation.x=-.35;
  }

  // Underbody shadow panel for contact grounding.
  part(chassis,box,dark,0,.12,0,1.55,.04,bodyLength*.9);

  batchFittings(chassis);
  const spray=new THREE.Group();
  const mist=new THREE.MeshBasicMaterial({color:0xc2c9cc,transparent:true,depthWrite:false});
  const droplet=new THREE.SphereGeometry(1,5,4);
  for(const side of [-1,1])for(let n=0;n<18;n++){
    part(spray,droplet,mist,side*(.91+.127*Math.sin(n*1.8)),.128+.13*Math.cos(n*4),axles[1]+.28+n*.063,.038,.036,.122);
  }
  batchFittings(spray);
  spray.visible=false;
  car.add(spray,chassis);
  const lod=new THREE.LOD();
  lod.name=car.name;
  lod.addLevel(car,0);
  lod.addLevel(distantCar(colour,bodyLength,roofY,axles),37,.15);
  lod.addLevel(new THREE.Group(),182,.12);
  lod.userData=car.userData;
  Object.assign(lod.userData,{paint,lamp,tail,glass,signals,wipers,driver,hood:chassis,steering:wheelSteer,instrument,spray,mist});
  car.userData.track=track;
  return lod;
}

const roadSegments=MAP_ROADS.filter(([,width])=>width>0).flatMap(([,width,points])=>points.slice(1).map((b,i)=>{
  const a=points[i],dx=b[0]-a[0],ds=b[1]-a[1],len=Math.hypot(dx,ds);
  return {x:a[0],s:a[1],u:dx/len,v:ds/len,len,width};
}));

export function onRoad(x,s){
  if(x>BAKER.x0+3&&x<BAKER.x1-3&&s>BAKER.s0+3&&s<BAKER.s1-3){
    if(Math.abs(s-BAKER.roadS)<BAKER.roadW/2-1.1)return true;
    // Only Baker Street crosses Marylebone Road. Match the side streets in bakerStreet.js.
    if(Math.abs(x-BAKER.bakerX)<6.2-1.1)return true;
    const sideLimit=5-1.1;
    if(s<BAKER.roadS)return Math.abs(x-BAKER.allsopX)<sideLimit;
    return Math.abs(x-BAKER.chilternStX)<sideLimit ||
      Math.abs(x-BAKER.luxboroughX)<sideLimit || Math.abs(x-BAKER.nottinghamX)<sideLimit;
  }
  return roadSegments.some(e=>dist2(e,x,s)<(e.width/2-1.1)**2);
}

export class Traffic {
  setWeather(rainFactor,evening) {
    this.rain=clamp(rainFactor,0,1);
    this.evening=evening;
  }
  constructor(root){
    this.rain=0;
    this.time=0;
    this.items=[];this.rider=null;this.mounted=false;
    const specs=[
      {x:-28,s:-15.2,yaw:Math.PI/2,style:'hatch',parked:true},
      {x:-31,s:BAKER.roadS+10.2,yaw:Math.PI/2,style:'saloon',parked:true},
      ...[[-95,-15.6,1,-148,148],[74,-19.4,-1,-148,148],
          [-112,BAKER.roadS+6,1,-132,132],[-32,BAKER.roadS+6,1,-132,132],[112,BAKER.roadS-6,-1,-132,132],[27,BAKER.roadS-6,-1,-132,132],
          [-112,231.6,1,-126,126],[95,228.4,-1,-126,126],[-100,475.6,1,-112,128],[110,472.4,-1,-112,128]]
          .map(([x,s,dir,min,max],i)=>({x,s,dir,min,max,yaw:dir*Math.PI/2,style:(i===1||i===3||i===7)?'taxi':i%3===0?'saloon':'hatch'})),
      {x:18,s:-15.6,dir:1,min:-148,max:148,yaw:Math.PI/2,isBus:true,route:'182',dest:'Brent Cross',halfLen:5.6},
      {x:-56,s:-19.4,dir:-1,min:-148,max:148,yaw:-Math.PI/2,isBus:true,route:'83',dest:'Golders Green',halfLen:5.6},
      {x:-72,s:BAKER.roadS-6,dir:-1,min:-132,max:132,yaw:-Math.PI/2,isBus:true,route:'18',dest:'Baker Street',halfLen:5.6},
      {x:44,s:BAKER.roadS+6,dir:1,min:-132,max:132,yaw:Math.PI/2,isBus:true,route:'205',dest:'Paddington',halfLen:5.6},
      {x:-42,s:231.6,dir:1,min:-126,max:126,yaw:Math.PI/2,isBus:true,route:'92',dest:'Wembley Park',halfLen:5.6}
    ];
    specs.forEach((v,i)=>{
      const carColour = v.style === 'taxi' ? 0x15181c : colours[i%colours.length];
      const group=v.isBus
        ? buildBus(v.route,v.dest)
        : buildUKCar(v.style,carColour,`LN19 ${String.fromCharCode(65+(i%20))}${String.fromCharCode(67+(i%20))}${19+i}`);
      group.position.set(v.x,bakerStreetAt(v.x,v.s)?0:terrainY(v.x,v.s),-v.s);group.rotation.y=-v.yaw;group.userData.driver.visible=!v.parked;root.add(group);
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
      if(Math.abs(forward)<(car.halfLen??2.35)&&Math.abs(side)<(car.isBus?1.35:1.02))return true;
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
    this.time+=dt;
    for(const car of this.items){
      if(car===this.rider)continue;
      if(!car.parked){
        const baker=bakerStreetAt(car.x,car.s),min=car.min,max=car.max;
        let stop=Math.hypot(player.x-car.x,player.s-car.s)<4.4&&!player.car;
        if(this.rider&&Math.abs(car.s-this.rider.s)<2.3){const gap=(this.rider.x-car.x)*car.dir;if(gap>0&&gap<8)stop=true;}
        for(const other of this.items)if(other!==car&&other.s===car.s&&other.dir===car.dir){
          const gap=(other.x-car.x)*car.dir-((car.halfLen??2.35)+(other.halfLen??2.35)-4.7);
          if(gap>0&&gap<5.7+car.speed*.56)stop=true;
        }
        car.speed+=((stop?0:baker?8:6)-car.speed)*(-Math.expm1(-(stop?4.8:1.8)*dt));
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
    const clear=DRIVE_CORNERS.every((corner)=>onRoad(nx+corner[0]*sideX+corner[1]*frontX,ns+corner[0]*sideS+corner[1]*frontS));
    if(clear&&!this.blocks(nx,ns,car)){car.x=nx;car.s=ns;car.yaw=yaw;}else car.speed=0;
    this.place(car,dt,turn,b);
  }
  place(car,dt,turn=0,brake=0){
    const {group,speed}=car;
    group.position.set(car.x,bakerStreetAt(car.x,car.s)?0:terrainY(car.x,car.s),-car.s);
    group.rotation.y=-car.yaw;
    const gain=-Math.expm1(-9*dt);
    const decel=dt>0?clamp(((car.lastSpeed??speed)-speed)/dt,-7,9):0;
    car.lastSpeed=speed;
    car.spin=((car.spin||0)-speed*dt/.35)%(2*Math.PI);
    const {driver,hood,wheels,frontWheels,steering,glass,paint,lamp,tail,signals,wipers,spray,mist,instrument}=group.userData;
    const active=!car.parked||car===this.rider;
    driver.visible=active;
    const steered=-Math.atan(turn*.276);
    for(const wheel of wheels) wheel.rotation.x=car.spin;
    for(const wheel of frontWheels) wheel.rotation.y+=(steered-wheel.rotation.y)*gain;
    steering.rotation.z=frontWheels[0].rotation.y*2;
    hood.rotation.x+=(-.0021*decel-hood.rotation.x)*gain;
    hood.rotation.z+=(turn*.0017*speed-hood.rotation.z)*gain;
    hood.position.y=.006*Math.min(Math.abs(speed)*.23,1)*Math.sin(car.spin+car.phase);
    const lit=active&&(this.evening||this.rain>.23);
    lamp.emissiveIntensity=lit?2.45:.03;
    instrument.emissiveIntensity=active?.9:0;
    tail.emissiveIntensity=active&&(brake>.1||decel>.6)?2.4:lit?.68:.02;
    // Indexed loop: a forEach callback closure here is one allocation per car
    // per frame.
    for(let i=0;i<signals.length;i++)signals[i].emissiveIntensity=(i?turn:-turn)>.28&&this.time%1<.52?2.4:0;
    paint.roughness=.31-.15*this.rain;
    paint.clearcoatRoughness=.17-.1*this.rain;
    glass.bumpScale=.009*this.rain;
    const wipe=active&&this.rain>.05?.5-.5*Math.cos(this.time*(3+this.rain*4)):0;
    for(const blade of wipers) blade.rotation.z=-1.38+1.98*wipe;
    spray.visible=this.rain>.16&&speed>3;
    if(spray.visible){
      mist.opacity=.24*this.rain*Math.min(speed/7,1);
      spray.position.z=(this.time*2)% .13;
    }
  }
  get x(){return this.rider?.x??0;} get s(){return this.rider?.s??0;} get yaw(){return this.rider?.yaw??0;} get speed(){return this.rider?.speed??0;}
}
