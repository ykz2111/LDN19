import * as THREE from 'three';
import {streets,dist2} from './streets.js';

// Clockwise in (west, south), so the outside of an edge is (ds, -dx).
// OSM outlines, rounded and simplified. Heights/door assignments: RESIDENCES.md.
const felda=[[-140,180.7],[-141.3,173.6],[-132.6,163.4],[-138.7,158.9],[-138.6,151.4],[-136.7,149],[-129.4,147.8],[-116.9,160.1],[-115,159.8],[-102.4,171],[-102.5,178.5],[-103.9,180.3],[-112.1,182],[-122.3,173],[-130.8,182.7],[-137.8,182.9]];
const scape=[[-143.5,219.9],[-143.3,201.9],[-142.1,201.9],[-142,186.5],[-126.9,186.6],[-127,202.4],[-122.15,206.4],[-97.7,206.4],[-97.7,223.4],[-122.15,223.4],[-122.15,224.8],[-137.1,224.8]];
const grand=[[241.4,248.5],[272.9,294.3],[231.7,322.7],[199.8,277.2]];
const raffles=[[269.4,583.2],[322.4,583.4],[322.2,650.9],[269.2,650.7]];
const halls=[['Felda House',felda],['Scape Wembley',scape],['Grand Felda House',grand],['Raffles House',raffles]].map(([name,ring])=>{
 const edges=ring.map(([x,s],i)=>{const [a,b]=ring[(i+1)%ring.length],len=Math.hypot(a-x,b-s);return {x,s,len,u:(a-x)/len,v:(b-s)/len}});
 return {name,edges};
});
export function residenceAt(x,s){
 let best=16*16,name='';
 for(const h of halls)for(const e of h.edges){const d=dist2(e,x,s);if(d<best){best=d;name=h.name}}
 return name;
}
export function blocked(x,s){
 for(const h of halls){
  let inside=false;
  for(const e of h.edges){
   if(dist2(e,x,s)<.72*.72)return true;
   if((e.s>s)!==(e.s+e.v*e.len>s)&&x<e.x+(s-e.s)*e.u/e.v)inside=!inside;
  }
  if(inside)return true;
 }
 return false;
}

// All scene children have a material so the interchange can hide the street in
// one pass. Batch each building separately for bounding-sphere culling.
export function buildResidences(scene,paint,S){
 const cube=new THREE.BoxGeometry(),rows=[];
 const dark=0x293443,brass=0xb39c88,ivory=0xe6e1d7;
 // Detail boxes carry their own surface key so glazing reflects the sky, metal
 // piers catch it, and painted soffits stay matte.
 function flush(){
  if(!rows.length)return;
  const groups=new Map();
  for(const entry of rows){let list=groups.get(entry[2]);if(!list)groups.set(entry[2],list=[]);list.push(entry)}
  for(const [key,list] of groups){
   const mesh=new THREE.InstancedMesh(cube,S[key]||S.paint,list.length);
   list.forEach(([m,c],i)=>{mesh.setMatrixAt(i,m);mesh.setColorAt(i,new THREE.Color(c))});
   mesh.instanceMatrix.setUsage(THREE.StaticDrawUsage);
   if(mesh.instanceColor)mesh.instanceColor.setUsage(THREE.StaticDrawUsage);
   mesh.computeBoundingSphere();scene.add(mesh);
  }
  rows.length=0;
 }
 function face([x,s],[a,b]){
  const len=Math.hypot(a-x,b-s),u=(a-x)/len,v=(b-s)/len;
  function box(t,y,z,w,h,d,c,key='paint'){
   const matrix=new THREE.Matrix4().set(u*w,0,v*d,x+t*u+z*v, 0,h,0,y, -v*w,0,u*d,-s-t*v+z*u, 0,0,0,1);
   rows.push([matrix,c,key]);
  }
  function label(t,y,z,w,h,text,bg='#1e2935',fg='#ffffff'){
   const W=Math.min(1024,Math.round(128*w/h));
   const map=paint(W,128,g=>{g.fillStyle=bg;g.fillRect(0,0,W,128);g.fillStyle=fg;g.textAlign='center';g.textBaseline='middle';g.font='bold 83px Arial';g.fillText(text,W/2,68,W*.91)});
   const m=new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({map}));
   m.rotation.y=Math.atan2(v,u);m.position.set(x+t*u+z*v,y,-s-t*v+z*u);scene.add(m);
  }
  return {len,box,label};
 }
 // Each building's mass is an extruded outline, so its side walls already carry
 // UVs in metres and a brick map lands at one metre per tile without any
 // per-face work.
 function mass(ring,base,top,key,detail,hole){
  const path=r=>r.map(([x,s])=>new THREE.Vector2(x,s));
  const shape=new THREE.Shape(path(ring));
  if(hole)shape.holes.push(new THREE.Path(path(hole).reverse()));
  const geometry=new THREE.ExtrudeGeometry(shape,{depth:top-base,bevelEnabled:false});
  geometry.rotateX(-Math.PI/2);geometry.translate(0,base,0);
  scene.add(new THREE.Mesh(geometry,S[key]||S.concrete));
  ring.forEach((p,i)=>{const f=face(p,ring[(i+1)%ring.length]);f.box(f.len/2,top-.12,.04,f.len,.24,.14,dark,'metal-dark');detail(f,i)});
 }
 // Recesses have dark cheeks, glazing, a transom and projecting reveals. Vary
 // the blind and reflected sky values deterministically, not every frame.
 function elevation(f,style,base,top,levels,count){
  const {len,box}=f,span=len/count,dy=(top-base)/levels;
  const isFelda=style==='bronze',tower=style==='white',amber=style==='amber',grey=style==='grey';
  for(let i=0;i<count;i++){
   const t=(i+.5)*span,w=span*(isFelda ? .62 : grey ? .5 : tower ? .73 : .68);
   box(t,(top+base)/2,.035,w+.1,top-base-.22,.08,grey?0x656467:dark,'paint-matte');
   if(tower||isFelda)box(t-w/2-.08,(top+base)/2,.12,.17,top-base,.26,tower?ivory:brass,tower?'render-ivory':'metal-bright');
   for(let j=0;j<levels;j++){
    const y=base+(j+.53)*dy,seed=i*31+j*19+i*j*3;
    const glass=[0x9fb4c0,0x768b99,0x8fa3b0,0xb7c5cc,0x7f929e,0x93a6b1,0x8497a4][seed%7];
    const accent=amber&&(i*5+Math.floor(j/2)*3)%7<3;
    const h=dy*(isFelda ? .71 : grey ? .69 : .76);
    box(t,y,.087,w,h,.04,glass,'glass');
    // Behind most of these panes somebody has a light on after dark: warm in the
    // studios, cooler where a shared kitchen runs along the floor. The lit pane
    // sits a few millimetres proud of the glass and is invisible until evening.
    if(seed%7<4)box(t,y,.112,w*.9,h*.86,.02,0xffffff,seed%3===0?'window-cool':'window-warm');
    box(t,y+h*.31,.12,w,.055,.06,dark,'paint-matte');
    if(accent)box(t+w*.21,y,.137,w*.57,dy-.05,.08,[0xff9618,0xda6218,0xf5af28][i%3],'paint-matte');
    else if(seed%4===1)box(t,y+.26*h,.124,w*.9,h*.31,.02,0xc0bcb2,'paint-matte');
    if(isFelda&&(i+Math.floor(j/2))%3===0){
     for(const side of [-1,1])box(t+side*(w/2+.065),y,.22,.115,dy,.42,0x897260,'metal-bright');
     if(j%2===0)box(t,y-dy*.48,.22,w+.22,.15,.42,0x897260,'metal-bright');
    }
    if(tower&&j%3===2)box(t,y+.47*dy,.14,span,.17,.23,ivory,'render-ivory');
    if(grey)box(t,y-h*.39,.14,w,.12,.09,0x9ca4a7,'metal-bright');
   }
  }
 }
 function shop(f,h,trim){
  const {box,len}=f,n=Math.max(1,Math.round(len/3.5)),w=len/n;
  box(len/2,h/2,.045,len,h,.12,0x172b39,'glass-dark');
  for(let i=0;i<n;i++){
   const t=(i+.5)*w;
   box(t,h*.45,.12,w-.14,h*.78,.05,i%3===0?0x536672:0x344653,'glass-dark');
   // Some of the units are still trading after dark; the rest are shut, which is
   // what stops a row of shopfronts reading as one continuous light box.
   if(i%2===0)box(t,h*.38,.152,w-.26,h*.62,.012,0xffffff,'window-warm');
   box(t,h*.43,.16,w,.06,.06,0x96a6a7,'metal-bright');
   box(t-w/2+.12,h/2,.17,.24,h,.38,trim,'metal');
   box(t,h*.75,.16,w,.08,.08,dark,'paint-matte');
  }
  box(len/2,h-.27,.24,len,.54,.5,trim,'metal');
  box(len/2,.14,.19,len,.28,.32,dark,'metal-dark');
 }
 function door(f,t,name,width,color){
  const {box,label}=f;
  box(t,1.63,.24,3.54,3.26,.2,0x111921,'glass-dark');
  for(const k of [-1,1]){
   box(t+k*1.67,1.68,.37,.22,3.36,.41,color,'metal');
   box(t+k*.686,1.46,.36,1.29,2.77,.06,0x354958,'glass');
   box(t+k*.69,1.1,.42,1.29,.075,.05,ivory,'metal-bright');
   box(t+k*.14,1.2,.46,.05,.79,.07,0xd7d5c9,'metal-bright');
  }
  box(t,3.21,.69,width+.32,.16,1.56,color,'metal');
  box(t,3.11,1.32,width*.72,.055,.085,0xffebb2,'paint-matte');
  box(t,.035,.94,3.25,.06,1.6,0x5b6266,'stone');
  box(t,3.69,.36,width,.82,.22,color,'metal');
  label(t,3.69,.49,width,.8,name);
 }
 streets({face,flush});
 mass(felda,0,56,'brick-red',(f,i)=>{
  shop(f,4.7,0xa18770);
  elevation(f,'bronze',4.7,56,17,Math.max(1,Math.round(f.len/2.95)));
  if(i===3){
   door(f,f.len/2,'Felda House',3.65,0x834727);
   f.label(f.len/2,2.96,.5,2.72,.24,'575  NORTH END ROAD','#884124');
  }
 });
 flush();
 // The white Apex tower turns the chamfer onto Albion Way; both red wings
 // stop below its white ribs. The south wing faces the Fulton pavement.
 const tower=[scape[0],scape[1],[-127,201.9],scape[6],scape[9],scape[10],scape[11]];
 const wings=[[scape[2],scape[3],scape[4],scape[5]], [scape[6],scape[7],scape[8],scape[9]]];
 mass(scape,0,4.3,'metal-dark',(f,i)=>{
  shop(f,4.3,0x46474c);
  if(i===8)door(f,f.len*.64,'Scape Wembley',5.9,0x26282a);
  if(i===11)f.label(f.len/2,3.53,.55,4.4,1.15,'scape','#202532');
 });
 mass(tower,4.3,82,'render-ivory',(f,i)=>elevation(f,'white',4.3,82,28,Math.max(1,Math.round(f.len/(i===6?2.45:2.7)))));
 for(const wing of wings)mass(wing,4.3,23,'brick-red',f=>elevation(f,'clay',4.3,23,6,Math.round(f.len/3.1)));
 flush();
 mass(grand,0,7.8,'brick-buff',(f,i)=>{
  shop(f,7.8,0x514b49);
  f.box(f.len/2,4.2,.31,f.len,.23,.7,0x353639,'metal-dark');
  if(i===0){
   door(f,20,'GRAND FELDA HOUSE',7.9,0x9d3420);
   f.label(25,2,.31,1.5,3.3,'GF','#cc5320');
   for(let j=0;j<7;j++)f.box(16.2+j*1.25,4.35,.61,.41,.13,.14,0xffeee0,'paint-matte');
  }
  if(i===3)f.label(f.len*.6,3.6,.55,8,.95,'Wembley Leisure Centre','#34494d');
 });
 const innerA=[227,258.3],innerB=[258.5,304.1];
 for(const [outline,h,n] of [[[grand[0],grand[1],innerB,innerA],54,15],[[[211.9,268.8],[243.8,314.3],grand[2],grand[3]],26,6]]){
  mass(outline,7.8,h,'brick-buff',f=>elevation(f,'amber',7.8,h,n,Math.round(f.len/2.8)));
 }
 flush();
 const court=[[282,597],[309,597],[309,637],[282,637]];
 mass(raffles,0,10.2,'brick-grey',(f,i)=>{
  shop(f,4.2,dark);
  const w=f.len/Math.round(f.len/3.3);
  for(let j=0;j<Math.round(f.len/3.3);j++){
   const t=w*(j+.5);
   f.box(t,7.1,.14,w-.1,5.7,.3,j%3?0xacc5c8:0x6e7c81,'glass');
   f.box(t,7.12,.33,w,.12,.16,0x455664,'metal-bright');
   if(j%4===0)f.box(t-w/2,7.12,.37,.23,6,.35,ivory,'render-ivory');
  }
  if(i===0){
   f.box(29,7,.42,5,6.1,.33,0x607f88,'glass');
   for(let j=0;j<=4;j++)f.box(26.5+j*1.25,7,.62,.08,6,.08,dark,'metal-dark');
   f.box(29,2.06,.32,3.85,4,.34,0xa1c823,'paint-matte');
   f.label(29,2.28,.51,3.76,2.6,'iQ','#a1c823');
   door(f,23.7,'Sterling Court',5.7,dark);
   f.label(23.7,2.98,.49,2.85,.29,'6   LAKESIDE WAY');
   f.box(11,1.86,.42,5.45,3.72,.2,0x18202b,'glass-dark');
   f.box(13.71,1.83,.56,.27,3.66,.25,0xf3b332,'metal');
  }
 });
 mass(raffles,10.2,28.8,'render-ivory',(f,i)=>elevation(f,'grey',10.2,28.8,6,[18,26,18,26][i]),court);
 mass([[272,586],[319,586],[319,648],[272,648]],28.8,32,'concrete',f=>elevation(f,'grey',28.8,32,1,Math.round(f.len/4.7)),court);
 flush();
}
