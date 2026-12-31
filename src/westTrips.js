import * as THREE from 'three';
import {createCharacter} from './characters.js';
import {buildBus} from './busModel.js';
import {buildUKCar} from './traffic.js';

const names=['Northwick Park','Heathrow Terminal 5'];
const modes=['Tube','Bus','Black cab'];
export const westStops=names.flatMap((name,area)=>['Walk',...modes].map((kind,i)=>({
 id:`west-${area}-${i}`,area,mode:i-1,kind,type:'west',group:'WEST LONDON · '+name,
 name:name+' · '+(i?kind+' from Wembley Park':area?'Arrivals & departures':'Station, park & Harrow Campus'),
 keywords:area?'airport LHR Piccadilly taxi':'northwich Westminster university Metropolitan taxi'
})));
const steel=0x485561,cream=0xe6e1d6,wood=0xb47c50,glass=0x547588,navy=0x192f52;
const origin=32000;
// Local metres: +s along the main walk. Walls and movement share one footprint.
function kit(){
 const group=new THREE.Group(),walls=[],boxes=[],people=[];
 let seed=41;
 const rand=()=> (seed=seed*16807%2147483647)/2147483647;
 function box(x,s,y,w,d,h,c,solid=false,angle=0){
  boxes.push([x,s,y,w,d,h,c,angle]);
  if(solid)walls.push([x,s,w/2+.31,d/2+.31]);
 }
 function sign(x,s,y,w,text,bg='#162e55',back=false){
  const canvas=document.createElement('canvas');canvas.width=768;canvas.height=96;
  const ctx=canvas.getContext('2d');ctx.fillStyle=bg;ctx.fillRect(0,0,768,96);
  ctx.fillStyle=bg==='#ffcf32'?'#171a20':'white';ctx.font='bold 56px Arial';ctx.textAlign='center';ctx.fillText(text,384,68,722);
  const map=new THREE.CanvasTexture(canvas);map.colorSpace=THREE.SRGBColorSpace;
  const panel=new THREE.Mesh(new THREE.PlaneGeometry(w,w/8),new THREE.MeshBasicMaterial({map}));
  panel.position.set(x,y,-s);if(back)panel.rotation.y=Math.PI;group.add(panel);
 }
 function person(role,x,s,line,range=0){
  const actor=createCharacter(role,rand);group.add(actor.group);actor.group.position.set(x,0,-s);
  people.push({actor,x,s,line,range});
 }
 function finish(){
  const mesh=new THREE.InstancedMesh(new THREE.BoxGeometry(),new THREE.MeshStandardMaterial({roughness:.72}),boxes.length);
  const obj=new THREE.Object3D();
  boxes.forEach(([x,s,y,w,d,h,c,r],i)=>{
   obj.position.set(x,y,-s);obj.scale.set(w,h,d);obj.rotation.z=r;obj.updateMatrix();mesh.setMatrixAt(i,obj.matrix);mesh.setColorAt(i,new THREE.Color(c));
  });group.add(mesh);return {group,walls,people};
 }
 return {box,sign,person,finish,rand,group};
}
function district(airport){
 const {box,sign,person,finish,group,rand}=kit();
 const accent=airport?'#ffcf32':'#77344e';
 box(0,0,-.17,900,900,.3,airport?0x85898a:0x798951);
 box(0,5,-.05,104,28,.1,0xbab7ac);
 box(0,-14,-.04,300,10,.1,steel);
 for(let x=-90;x<=90;x+=6)box(x,-14,.02,3,.14,.02,cream);
 for(const x of [-12,12]){
  box(x,-7,1.4,.12,.12,2.8,steel,true);box(x,-7,2.85,4,.2,.6,steel);
  sign(x,-6.88,2.85,4,x<0?'Bus · Wembley':'Taxi rank',x<0?'#ab2439':'#222222',true);
  const vehicle=x<0?buildBus('EX','Wembley Park'):buildUKCar('taxi',0x151719);
  vehicle.rotation.y=-Math.PI/2;vehicle.position.set(x,.02,11);group.add(vehicle);
 }
 // Ticket hall, barrier line and covered platform facing the forecourt.
 box(-27,5,4,19,17,.4,cream);box(-27,13,2,19,.4,4,steel,true);
 for(const x of [-36,-18])box(x,5,2,.4,16,4,airport?glass:0x935743,true);
 for(const x of [-34,-31,-29,-25,-23,-20])box(x,4,.53,.44,1.5,1.06,0x899ca1,true);
 box(-27,11,.02,17,.24,.03,0xffcf32);
 sign(-27,-3.6,3.8,11,names[+airport]+'   •   Underground');
 sign(-27,12.7,2.4,9,airport?'Piccadilly  →  Green Park':'Metropolitan  →  Wembley Park',airport?'#13348e':'#870051');
 person('steward',-31,8,'Station staff · Board by the yellow line.');
 sign(0,12,3,14,airport?'← Tube     ↑ Terminal 5     Bus & taxi behind':'← Tube     ↑ Harrow Campus     Park →',accent);
 for(const x of [-6.9,6.9])box(x,12,1.6,.12,.12,3.2,steel,true);
 const front=airport?22:47,back=front+32,W=airport?36:24;
 box(0,front/2,.014,7,front,.024,0xcac1ae);
 box(0,front+16,.02,W*2,32,.05,airport?0xd4d8d6:0xd9cbb7);
 for(const side of [-1,1]){
  box(side*W,front+16,4,.4,32,8,glass,true);
  box(side*(W+3)/2,front,4,W-3,.35,8,airport?glass:0x96513d,true);
  for(let x=4;x<W;x+=2.5){
   box(x*side,front-.22,5,2.3,.12,airport?5:2,airport?0x7794a1:glass);
   box(x*side,front-.32,4,.13,.18,8,cream);
  }
 }
 box(0,back,4,W*2,.4,8,cream,true);
 sign(0,front-.5,4.4,airport?21:18,airport?'Heathrow   |   Terminal 5':'University of Westminster   •   Harrow',accent);
 sign(0,front+.5,3,9,'Way out   •   Tube, bus & taxi',accent,true);
 for(let x=-W;x<W;x+=2){
  const y=airport?8+5*(1-((x+1)/W)**2):8;
  box(x+1,front+15,y,2.1,36,.34,cream,false,airport?-10*(x+1)/(W*W):0);
  if(x%6===0)box(x,front+16,y-.4,.23,34,.24,steel);
 }
 for(const s of [front+6,front+18,front+26])box(0,s,6,W*1.8,.26,.12,0xfff4cb);
 function desk(x,s,c){
  box(x,s,.86,3,1,.14,c,true);
  for(const a of [-1.25,1.25])box(x+a,s,.42,.12,.8,.84,steel);
  box(x,s,1.22,.84,.12,.58,navy);box(x,s-.07,1.23,.74,.03,.45,glass);
 }
 if(!airport){
  box(24,28,.01,48,3,.02,0xc4b194);box(36,38,.016,3,24,.02,0xc4b194);
  box(24,42,.014,16,6,.03,0x557c80,true);
  const crowns=new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1,1),new THREE.MeshStandardMaterial({flatShading:true}),96);
  const m=new THREE.Matrix4();
  for(let i=0;i<96;i++){
   const x=(i%2?1:-1)*(i<40?7+rand()*22:40+rand()*26),s=i<40?17+rand()*8:18+rand()*68;
   box(x,s,2,.46,.46,4,0x654632,true);crowns.setMatrixAt(i,m.makeScale(2+rand(),3+rand(),2.6).setPosition(x,5+rand(),-s));crowns.setColorAt(i,new THREE.Color([0x96602e,0xb88631,0x6a763b][i%3]));
  }group.add(crowns);
  person('jogger',19,28,'Runner · The pond is past the turn.',13);
  person('student',1.7,37,'Film student · We’re recording in the right wing.');
  desk(-5,54,wood);person('teacher',-5,55,'Reception · Library left, media studio right.');
  for(const side of [-1,1]){
   const x=side*13;sign(x,59,3.1,8,side<0?'Library   /   Quiet study':'Media   /   Production',accent);
   box(side*12,60,2,5,.3,4,cream,true);box(side*21,60,2,6,.3,4,cream,true);
   box(side*7,69,2,.3,18,4,cream,true);
   for(const s of [64,70,75])desk(side*15,s,wood);
  }
  for(let i=0;i<5;i++){
   box(-16,77, .35+i*.42,12,.55,.09,wood,true);
   for(let j=0;j<68;j++)box(-21.7+j*.17,77,.55+i*.42,.15,.4,.32,[navy,0xb55035,0x396756,cream][(j+i)%4]);
  }
  box(16,78,2,13,.2,4,0x358858);person('student',12,72,'Presenter · Stand clear of the green screen.');
  person('student',-13,66,'Design student · I’m here until my print dries.');
 }else{
  for(let x=-32;x<=32;x+=8){
   if(!x)continue;
   box(x,26,4,.45,.45,8,cream,true);box(x,26,9,.35,.4,4,cream,false,.6*Math.sign(x));
   desk(x,41,navy);sign(x,40,3,5,x<0?'Arrivals   •   Meet':'Check-in   '+x/8,accent);
   for(let j=0;j<4;j++){
    box(x-1.2+j*.8,32,.47,.72,.68,.15,steel,true);box(x-1.2+j*.8,32.3,.8,.72,.14,.74,navy);
    box(x-1.2+j*.8,32,.23,.15,.5,.46,steel);
   }
  }
  sign(0,37,5,16,'← Arrivals     Departures →',accent);
  sign(0,53.7,4,14,'Security   •   Passengers only',accent);
  for(let i=0;i<4;i++)sign(17,53.6,4.8-i*.8,9,['DEPARTURES    •    LHR','12:15    Madrid      Check-in','12:40    Glasgow    On time','13:05    Dublin      On time'][i],'#181c24');
  person('employee',8,42,'Agent · Have your passport ready for bag drop.');
  person('steward',-2,50,'Security · Public access ends here.');
  person('parent',-10,38,'Family · We’re meeting the flight from Rome.');
  person('tourist',0,35,'Traveller · Where’s the Piccadilly line?',21);
  for(const x of [-27,-15,14,25])person('tourist',x,30,'Passenger · The boards are behind check-in.');
  const jet=new THREE.Mesh(new THREE.SphereGeometry(1,24,16),new THREE.MeshStandardMaterial({color:cream}));
  jet.scale.set(24,2.8,2.8);jet.position.set(58,4,-66);group.add(jet);
  box(58,66,4,6,42,.55,steel);box(76,66,8,5,.5,9,navy,false,.35);
  for(let j=0;j<28;j++)box(42+j*1.2,63.26,4.4,.52,.2,.45,navy);
 }
 return finish();
}


function corridor(area,rail){
 const {box,sign,finish,rand}=kit();
 const calls=rail?(area?['Green Park','Hammersmith','Hounslow West','Heathrow Terminals 2 & 3']:['Preston Road']):area?['Hanger Lane','Southall','Hayes','Bath Road','Western Perimeter Road']:['Preston Road','Kenton','Watford Road'];
 const length=(calls.length+1)*(rail?220:350);
 box(0,length/2,-.18,600,length+500,.2,0x697f52);
 box(0,length/2,-.05,10,length+300,.1,0x43484d);
 for(let s=-70;s<length+90;s+=10){
  if(rail){
   for(const x of [-2.7,-1.3,1.3,2.7])box(x,s,.14,.12,10,.12,0xa5a5a5);
   for(let j=0;j<10;j++)box(0,s+j-5,.04,8,.28,.08,0x624b3c);
   if(area&&s%220<160){box(0,s,6,12,10,.5,steel);for(const x of [-5,5])box(x,s,3,.4,10,6,steel)}
  }else box(0,s,.02,.15,4,.03,cream);
  for(const side of [-1,1]){
   box(side*6,s,.04,2,10,.08,0xaba8a1);
   if(s%50===0){box(side*5.3,s,3,.14,.14,6,steel);box(side*5,s,6,.86,.27,.12,cream);continue}
   const h=5+Math.floor(rand()*4)*3;
   box(side*15,s,h/2,11,9,h,[0x905546,0xc3b29a,0x724439,cream][Math.floor(rand()*4)]);
   box(side*15,s,h,11.4,9.3,.3,steel);
   for(let y=2;y<h;y+=3)for(const z of [-3,0,3])box(side*9.45,s+z,y,.18,2,1.55,rand()<.14?0xffdda2:glass);
  }
 }
 calls.forEach((name,i)=>{
  const s=(i+1)*length/(calls.length+1);
  for(const side of [-1,1]){
   box(side*6,s,2,.2,.2,4,steel);
   sign(side*5,s-side*.2,4,7,name,rail?'#182c71':'#175648',side<0);
  }
 });
 return {...finish(),length,calls};
}
function train(){
 const {box,finish}=kit();
 box(0,0,1.7,2.8,17,3,cream);box(0,0,1.8,2.84,17.1,1.2,navy);
 for(const s of [-8,-4,0,4,8])box(0,s,1.68,2.88,1,2.9,0xc12738);
 box(0,-8.58,1.9,2.2,.1,1.25,glass);return finish().group;
}
export class WestTrips{
 constructor(scene){this.scene=scene;this.cache=new Map();this.vehicles=[];this.time=0}
 close(){if(this.active)this.active.group.visible=false;this.active=null;this.near=-1}
 start({area,mode},returning=false){
  this.close();const g=this.scene;
  this.area=area;this.mode=mode;this.returning=returning;
  const key=area+':'+Math.sign(mode);
  if(!this.cache.has(key)){
   const chunk=mode<0?district(!!area):corridor(area,!mode);
   chunk.group.position.x=origin;g.root.add(chunk.group);this.cache.set(key,chunk);
  }
  this.active=this.cache.get(key);this.active.group.visible=true;
  if(mode>=0){
   this.vehicle=this.vehicles[mode]??=mode===0?train():mode===1?buildBus('EX','Special service'):buildUKCar('taxi',0x101010);
   this.active.group.add(this.vehicle);
   for(const v of this.vehicles)if(v)v.visible=v===this.vehicle;
  }
  this.distance=0;this.next=0;this.hold=0;this.speed=0;
  g.release();g.game.cameraHistory.cut();g.x=origin;g.s=0;g.y=g.v=g.yaw=0;g.pitch=mode<0?0:-.23;
  for(const el of [g.bikeButton,g.scooterButton,g.carButton,g.liftButton,g.tip,g.scooterReadout])if(el)el.hidden=true;
  g.bar.hidden=false;if(g.pad)g.pad.hidden=false;
  this.update(0,0,0);
 }
 action(){
  if(this.mode<0){if(this.near>=0)this.start({area:this.area,mode:this.near},true);return}
  if(this.hold){this.hold=0;return}
  this.alt=!this.alt;
 }
 prompt(message,action){
  const g=this.scene;g.prompt.hidden=!message;g.prompt.textContent=(action&&!g.touch?'F · ':'')+message;
  if(g.doorButton){g.doorButton.hidden=!action;if(action)g.doorButton.setAttribute('aria-label',message)}
 }
 update(dt,a,b){
  const g=this.scene,cam=g.game.camera,chunk=this.active;
  this.time+=dt;
  if(this.mode>=0){
   const {length,calls}=chunk,dir=this.returning?-1:1,rail=this.mode===0;
   const stop=(this.next+1)*length/(calls.length+1);
   if(this.hold>0)this.hold=Math.max(0,this.hold-dt);
   else{
    const target=(rail?24:this.mode===1?14:19)*(1+b*.8);
    this.speed+=(target-this.speed)*(1-Math.exp(-dt*2));this.distance+=this.speed*dt;
    if(this.distance>=length){
     if(this.returning)return g.teleportTo('street-station');
     const mode=this.mode;this.start({area:this.area,mode:-1});
     g.x=origin+[-27,-10,10][mode];g.s=mode?-5:9;g.yaw=mode?0:Math.PI;return;
    }
    if(this.distance>=stop){this.next++;if(this.mode!==2){this.distance=stop;this.hold=rail&&this.area&&calls[this.returning?calls.length-this.next:this.next-1]==='Green Park'?Infinity:3;this.speed=0}}
   }
   g.s=this.returning?length-this.distance:this.distance;g.x=origin-2*dir;
   this.vehicle.position.set(-2*dir,rail?.2:0,-g.s);this.vehicle.rotation.y=dir<0?Math.PI:0;
   g.yaw+=a*dt;const angle=g.yaw+(dir<0?Math.PI:0),r=this.alt?0:rail?16:this.mode===1?14:8;
   cam.position.set(g.x-r*Math.sin(angle),this.alt?(rail?3.7:this.mode===1?4.7:2.1):rail?5:6,-g.s+r*Math.cos(angle));
   cam.rotation.set(g.pitch,-angle,0,'YXZ');
   const idx=this.next-(this.hold?1:0),call=calls[this.returning?calls.length-1-idx:idx]||(this.returning?'Wembley Park':names[this.area]);
   const line=rail?(this.area?((this.returning?g.s<=220:g.s<220)?'Jubilee':'Piccadilly'):'Metropolitan'):modes[this.mode];
   g.showRoute(line+' · Compressed route',(this.hold?'At ':'Next · ')+call,Math.floor(100*this.distance/length)+'%');
   this.prompt(this.hold===Infinity?'Change at Green Park':this.hold?'Continue':'Change view · Forward speeds up, back slows',true);return;
  }
  let x=g.x-origin,s=g.s;
  const speed=dt*(g.sprinting?8:4.7)/Math.max(1,Math.hypot(a,b)),u=Math.sin(g.yaw),v=Math.cos(g.yaw);
  const clear=(X,S)=>Math.abs(X)<44&&S>-8&&S<(this.area?55:82)&&!chunk.walls.some(([p,q,w,d])=>Math.abs(X-p)<w&&Math.abs(S-q)<d);
  const dx=(a*v+b*u)*speed,ds=(b*v-a*u)*speed;
  if(clear(x+dx,s))x+=dx;if(clear(x,s+ds))s+=ds;
  g.stepAudio(Math.hypot(g.x-origin-x,g.s-s),g.sprinting);g.x=origin+x;g.s=s;
  cam.position.set(g.x,1.69,-s);cam.rotation.set(g.pitch,-g.yaw,0,'YXZ');
  let message='';
  for(const {actor,x:px,s:ps,line,range} of chunk.people){
   const t=this.time*(this.area?.09:.21),pos=actor.group.position;
   if(range){pos.x=px+range*Math.sin(t);actor.group.rotation.y=Math.sign(Math.cos(t))*Math.PI/2;pos.y=.04*Math.abs(Math.sin(this.time*6))}
   if(Math.hypot(x-pos.x,s-ps)<2.6)message=line;
  }
  this.near=Math.abs(x+27)<4&&s>9&&s<13?0:s<-4&&Math.abs(x+12)<4?1:s<-4&&Math.abs(x-12)<4?2:-1;
  this.prompt(this.near<0?message:modes[this.near]+' to Wembley Park',this.near>=0);
  const place=x<-18&&s<13?'Underground':s<0?'Bus & taxi rank':this.area?(s<22?'Forecourt':x<0?'Arrivals':'Departures'):s<47?'Park & campus walk':s<60?'Harrow Campus':x<-7?'Library':x>7?'Media studio':'Campus hall';
  g.showRoute(names[this.area],place,'Estimated layout');
 }
}
