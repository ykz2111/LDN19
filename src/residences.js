import * as THREE from 'three';
import {streets,dist2} from './streets.js';
import {isMetricSurface,metricBoxes,groundContacts} from './surfaceBoxes.js';
import {COURTYARD_PROFILES} from './courtyards.js';
import {terrainY,minFootprintY} from './coords.js';

// Clockwise in (west, south), so the outside of an edge is (ds, -dx).
// OSM outlines, rounded and simplified. Heights/door assignments: RESIDENCES.md.
const felda=[[-140,180.7],[-141.3,173.6],[-132.6,163.4],[-138.7,158.9],[-138.6,151.4],[-136.7,149],[-129.4,147.8],[-116.9,160.1],[-115,159.8],[-102.4,171],[-102.5,178.5],[-103.9,180.3],[-112.1,182],[-122.3,173],[-130.8,182.7],[-137.8,182.9]];
const scape=[[-143.5,219.9],[-143.3,201.9],[-142.1,201.9],[-142,186.5],[-126.9,186.6],[-127,202.4],[-122.15,206.4],[-97.7,206.4],[-97.7,223.4],[-122.15,223.4],[-122.15,224.8],[-137.1,224.8]];
const raffles=[[269.4,583.2],[322.4,583.4],[322.2,650.9],[269.2,650.7]];
const halls=[['Felda House',felda],['Scape Wembley',scape],['Raffles House',raffles]].map(([name,ring])=>{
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
 const dark=0x293443,ivory=0xe6e1d7;
 // Detail boxes carry their own surface key so glazing reflects the sky, metal
 // piers catch it, and painted soffits stay matte.
 function flush(){
  if(!rows.length)return;
  const groups=new Map();
  for(const entry of rows){let list=groups.get(entry[2]);if(!list)groups.set(entry[2],list=[]);list.push(entry)}
  for(const [key,list] of groups){
   if(isMetricSurface(key)){scene.add(metricBoxes(cube,S[key]||S.paint,list));continue}
   const mesh=new THREE.InstancedMesh(cube,S[key]||S.paint,list.length);
   list.forEach(([m,c],i)=>{mesh.setMatrixAt(i,m);mesh.setColorAt(i,new THREE.Color(c))});
   mesh.instanceMatrix.setUsage(THREE.StaticDrawUsage);
   if(mesh.instanceColor)mesh.instanceColor.setUsage(THREE.StaticDrawUsage);
   mesh.computeBoundingSphere();scene.add(mesh);
  }
  rows.length=0;
 }
 function face([x,s],[a,b],grade=0,cross=0){
  const len=Math.hypot(a-x,b-s),u=(a-x)/len,v=(b-s)/len;
  function box(t,y,z,w,h,d,c,key='paint'){
   const matrix=new THREE.Matrix4().set(u*w,0,v*d,x+t*u+z*v, grade*w,h,cross*d,y+cross*z, -v*w,0,u*d,-s-t*v+z*u, 0,0,0,1);
   rows.push([matrix,c,key]);
  }
  function label(t,y,z,w,h,text,bg='#1e2935',fg='#ffffff'){
   const W=Math.min(1024,Math.round(128*w/h));
   const map=paint(W,128,g=>{g.fillStyle=bg;g.fillRect(0,0,W,128);g.fillStyle=fg;g.textAlign='center';g.textBaseline='middle';g.font='bold 83px Arial';g.fillText(text,W/2,68,W*.91)});
   const m=new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({map}));
   m.rotation.y=Math.atan2(v,u);m.position.set(x+t*u+z*v,y,-s-t*v+z*u);scene.add(m);
  }
  // A multi-line card: the stacked corner plaque, the orange window banners
  // and the Better leisure centre board. Each line is fitted to the card.
  function poster(t,y,z,w,h,lines,bg='#1e2935',fg='#ffffff'){
   const W=Math.min(1024,Math.round(512*w/h));
   const map=paint(W,512,g=>{
    g.fillStyle=bg;g.fillRect(0,0,W,512);g.fillStyle=fg;g.textAlign='center';g.textBaseline='middle';
    const row=512/lines.length;
    lines.forEach((line,i)=>{
     const size=Math.min(row*.62,W*.9/(Math.max(1,line.length)*.62));
     g.font=`bold ${Math.round(size)}px Arial`;g.fillText(line,W/2,row*(i+.5),W*.9);
    });
   });
   const m=new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({map}));
   m.rotation.y=Math.atan2(v,u);m.position.set(x+t*u+z*v,y,-s-t*v+z*u);scene.add(m);
  }
  return {len,box,label,poster};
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
  if(style==='panel'){
   // Felda House, March 2019: flat grey cassettes carrying a mixed grid of
   // square two-pane windows and narrow slit windows, dark frames, recessed
   // glazing behind a rebated head and a metal sill.
   for(let i=0;i<count;i++){
    const t=(i+.5)*span;
    for(let j=0;j<levels;j++){
     const y=base+(j+.48)*dy,seed=i*31+j*19+i*j*3,narrow=seed%9<2;
     const w=span*(narrow?.3:.62),h=dy*(narrow?.74:.6);
     box(t,y,.035,w+.16,h+.18,.05,0x383d41,'paint-matte');
     box(t,y,.045,w,h,.04,[0x8ba0ad,0x6e8392,0x9aadb8,0x7a8f9c,0x62778a][seed%5],'glass');
     if(seed%6<3)box(t,y,.07,w*.92,h*.86,.015,0xffffff,seed%3===0?'window-cool':'window-warm');
     box(t,y+h/2+.045,.09,w+.16,.075,.09,0x33373b,'paint-matte');
     box(t,y-h/2-.05,.1,w+.18,.065,.1,0x6d7276,'metal-bright');
     for(const k of [-1,1])box(t+k*(w/2+.04),y,.09,.07,h,.08,0x33373b,'paint-matte');
    }
   }
   return;
  }
  const tower=style==='white',amber=style==='amber',grey=style==='grey';
  for(let i=0;i<count;i++){
   const t=(i+.5)*span,w=span*(grey ? .5 : tower ? .73 : .68);
   box(t,(top+base)/2,.035,w+.1,top-base-.22,.08,grey?0x656467:dark,'paint-matte');
   if(tower)box(t-w/2-.08,(top+base)/2,.12,.17,top-base,.26,ivory,'render-ivory');
   for(let j=0;j<levels;j++){
    const y=base+(j+.53)*dy,seed=i*31+j*19+i*j*3;
    const glass=[0x9fb4c0,0x768b99,0x8fa3b0,0xb7c5cc,0x7f929e,0x93a6b1,0x8497a4][seed%7];
    const accent=amber&&(i*5+Math.floor(j/2)*3)%7<3;
    const h=dy*(grey ? .69 : .76);
    box(t,y,.087,w,h,.04,glass,'glass');
    // Behind most of these panes somebody has a light on after dark: warm in the
    // studios, cooler where a shared kitchen runs along the floor. The lit pane
    // sits a few millimetres proud of the glass and is invisible until evening.
    if(seed%7<4)box(t,y,.112,w*.9,h*.86,.02,0xffffff,seed%3===0?'window-cool':'window-warm');
    box(t,y+h*.31,.12,w,.055,.06,dark,'paint-matte');
    if(accent)box(t+w*.21,y,.137,w*.57,dy-.05,.08,[0xff9618,0xda6218,0xf5af28][i%3],'paint-matte');
    else if(seed%4===1)box(t,y+.26*h,.124,w*.9,h*.31,.02,0xc0bcb2,'paint-matte');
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
 function door(f,t,name,width,profile){
  const {box,label}=f;
  const color=profile.entryAccent;
  box(t,1.63,.24,3.54,3.26,.2,0x111921,'glass-dark');
  for(const k of [-1,1]){
   box(t+k*1.67,1.68,.37,.22,3.36,.41,color,'metal');
   box(t+k*.686,1.46,.36,1.29,2.77,.06,0x354958,'glass');
   box(t+k*.69,1.1,.42,1.29,.075,.05,ivory,'metal-bright');
   box(t+k*.14,1.2,.46,.05,.79,.07,0xd7d5c9,'metal-bright');
  }
  if(name==='Felda House'){
   box(t,3.94,.31,width,1.48,.52,0x796e62,'paint');
   for(const side of [-1,1])box(t+side*1.87,1.61,.33,.52,3.22,.62,0x978679,'paint');
  }else{
   box(t,3.21,.69,width+.32,.16,1.56,color,'metal');
   box(t,3.11,1.32,width*.72,.055,.085,0xffebb2,'paint-matte');
   box(t,3.69,.36,width,.82,.22,color,'metal');
   label(t,3.69,.49,width,.8,name);
  }
  // Estimated entry landing in the property's courtyard stone palette, with a
  // narrow threshold inlay. The 2019 frontage evidence does not establish a
  // paving design, so this is a game connection rather than a measured detail.
  const landing=Math.max(3.25,width*.62);
  box(t,.035,.91,landing,.07,1.55,profile.stone,'stone');
  box(t,.078,1.61,landing-.42,.025,.12,profile.entryAccent,'metal');
 }
 // Felda House's 2019 podium: bronze-taupe cladding, wide piers and deep-set
 // glazing under the shadow reveal where the grey panels begin. `gap` keeps the
 // bays and piers clear of the recessed corner entrance.
 function feldaGround(f,gap){
  const {box,len}=f,H=4.78,n=Math.max(1,Math.round(len/4)),w=len/n;
  box(len/2,H/2,.06,len,H,.12,0x8b7e71,'paint');
  box(len/2,.14,.13,len,.28,.2,0x4b443d,'paint-matte');
  for(let i=0;i<n;i++){
   const t=(i+.5)*w;
   if(gap&&Math.abs(t-gap[0])<gap[1]+w/2)continue;
   const bayW=w-1.02;
   box(t,2.32,.125,bayW,3.65,.05,0x32414d,'glass-dark');
   box(t,1.14,.155,bayW,.075,.05,0x1d2226,'paint-matte');
   box(t,3.52,.155,bayW,.075,.05,0x1d2226,'paint-matte');
   for(const k of [-1,1])box(t+k*bayW/2,2.32,.16,.08,3.65,.06,0x1d2226,'paint-matte');
  }
  for(let i=0;i<=n;i++){
   const t=Math.min(len-.34,Math.max(.34,i*w));
   if(gap&&Math.abs(t-gap[0])<gap[1]+.32)continue;
   box(t,H/2,.2,.68,H-.06,.34,0x92857a,'paint');
   box(t,H/2,.245,.075,H-.16,.08,0x5b5248,'metal-bright');
  }
  box(len/2,H-.09,.19,len,.16,.26,0x3e3833,'metal-dark');
 }
 streets({face,flush});
 const feldaFloor=terrainY(-120,165);
 const feldaSub=minFootprintY(felda,0.85);
 // Real Grand Felda House massing: 9-storey podium/south-west wings (0..29.5 m)
 // stepped cleanly up to the 18-storey main NE tower (29.5..54 m).
 const feldaTower=[[-138.7,151.4],[-129.4,147.8],[-116.9,160.1],[-126.2,171.2]];
 mass(felda,feldaSub,feldaFloor+29.5,'panel-grey',(f,i)=>{
  const doorway=i===3?[f.len/2,2.05]:null;
  const gOff=terrainY(felda[i][0],felda[i][1]);
  feldaGround({len:f.len,box:(t,y,z,w,h,d,c,k)=>f.box(t,gOff+y,z,w,h,d,c,k)},doorway);
  elevation(f,'panel',feldaFloor+4.78,feldaFloor+29.5,8,Math.max(1,Math.round(f.len/2.95)));
  if(i===3){
   door({box:(t,y,z,w,h,d,c,k)=>f.box(t,gOff+y,z,w,h,d,c,k),label:(t,y,z,w,h,txt,bg,fg)=>f.label(t,gOff+y,z,w,h,txt,bg,fg)},f.len/2,'Felda House',3.65,COURTYARD_PROFILES.felda);
   f.label(f.len/2,gOff+2.96,.52,2.72,.24,'575  NORTH END ROAD','#463c34','#f2ede4');
   f.poster(6.38,gOff+2.74,.155,.92,1.52,['FELDA','HOUSE'],'#3c3731','#f4f0e7');
  }
 });
 mass(feldaTower,feldaFloor+29.5,feldaFloor+54.0,'panel-grey',(f)=>{
  elevation(f,'panel',feldaFloor+29.5,feldaFloor+54.0,9,Math.max(1,Math.round(f.len/2.95)));
 });
 flush();
 const scapeFloor=terrainY(-120,210);
 const scapeSub=minFootprintY(scape,0.85);
 const tower=[scape[0],scape[1],[-127,201.9],scape[6],scape[9],scape[10],scape[11]];
 const wings=[[scape[2],scape[3],scape[4],scape[5]], [scape[6],scape[7],scape[8],scape[9]]];
 mass(scape,scapeSub,scapeFloor+4.3,'metal-dark',(f,i)=>{
  const gOff=terrainY(scape[i][0],scape[i][1]);
  const fOff={len:f.len,box:(t,y,z,w,h,d,c,k)=>f.box(t,gOff+y,z,w,h,d,c,k),label:(t,y,z,w,h,txt,bg,fg)=>f.label(t,gOff+y,z,w,h,txt,bg,fg)};
  shop(fOff,4.3,0x46474c);
  if(i===8)door(fOff,f.len*.64,'Scape Wembley',5.9,COURTYARD_PROFILES.scape);
  if(i===11)fOff.label(f.len/2,3.53,.55,4.4,1.15,'scape','#202532');
 });
 mass(tower,scapeFloor+4.3,scapeFloor+82,'render-ivory',(f,i)=>elevation(f,'white',scapeFloor+4.3,scapeFloor+82,28,Math.max(1,Math.round(f.len/(i===6?2.45:2.7)))));
 // Apex House's machine room and lift overrun break the modular crown in every
 // published elevation; the plant screen sits on the roof ring below it. Size
 // and position are estimates, like the tower's storey count.
 const apexPlant=new THREE.Mesh(new THREE.BoxGeometry(8.5,3.6,7),S['metal-dark']);
 apexPlant.position.set(-118,scapeFloor+83.8,-212);
 apexPlant.castShadow=true;
 scene.add(apexPlant);
 const apexScreen=new THREE.Mesh(new THREE.BoxGeometry(12,1.4,9),S['panel-grey']);
 apexScreen.position.set(-118,scapeFloor+82.7,-212);
 apexScreen.castShadow=true;
 scene.add(apexScreen); for(const wing of wings)mass(wing,scapeFloor+4.3,scapeFloor+23,'brick-red',f=>elevation(f,'clay',scapeFloor+4.3,scapeFloor+23,6,Math.round(f.len/3.1)));
 flush();
 const raffFloor=terrainY(296,615);
 const raffSub=minFootprintY(raffles,0.85);
 const court=[[282,597],[309,597],[309,637],[282,637]];
 mass(raffles,raffSub,raffFloor+10.2,'brick-grey',(f,i)=>{
  const fOff={len:f.len,box:(t,y,z,w,h,d,c,k)=>f.box(t,raffFloor+y,z,w,h,d,c,k),label:(t,y,z,w,h,txt,bg,fg)=>f.label(t,raffFloor+y,z,w,h,txt,bg,fg)};
  shop(fOff,4.2,dark);
  const w=f.len/Math.round(f.len/3.3);
  for(let j=0;j<Math.round(f.len/3.3);j++){
   const t=w*(j+.5);
   fOff.box(t,7.1,.14,w-.1,5.7,.3,j%3?0xacc5c8:0x6e7c81,'glass');
   fOff.box(t,7.12,.33,w,.12,.16,0x455664,'metal-bright');
   if(j%4===0)fOff.box(t-w/2,7.12,.37,.23,6,.35,ivory,'render-ivory');
  }
  if(i===0){
   fOff.box(29,7,.42,5,6.1,.33,0x607f88,'glass');
   for(let j=0;j<=4;j++)fOff.box(26.5+j*1.25,7,.62,.08,6,.08,dark,'metal-dark');
   fOff.box(29,2.06,.32,3.85,4,.34,0xa1c823,'paint-matte');
   fOff.label(29,2.28,.51,3.76,2.6,'iQ','#a1c823');
   door(fOff,23.7,'Raffles House',5.7,COURTYARD_PROFILES.raffles);
   fOff.label(23.7,2.98,.49,2.85,.29,'6   LAKESIDE WAY');
   fOff.box(11,1.86,.42,5.45,3.72,.2,0x18202b,'glass-dark');
   fOff.box(13.71,1.83,.56,.27,3.66,.25,0xf3b332,'metal');
  }
 });
 mass(raffles,raffFloor+10.2,raffFloor+28.8,'render-ivory',(f,i)=>elevation(f,'grey',raffFloor+10.2,raffFloor+28.8,6,[18,26,18,26][i]),court);
 mass([[272,586],[319,586],[319,648],[272,648]],raffFloor+28.8,raffFloor+32,'concrete',f=>elevation(f,'grey',raffFloor+28.8,raffFloor+32,1,Math.round(f.len/4.7)),court);
 flush();
 scene.add(groundContacts([felda,scape,raffles],terrainY));
}
