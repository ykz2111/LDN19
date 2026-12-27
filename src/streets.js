// Local coordinates are metres west and south. See RESIDENCES.md for sources.
// © OpenStreetMap contributors, ODbL. Street centre lines are simplified;
// the same lines drive the surfaces, the walking limits and the location text.
import { OUTLET_PATH, OUTLET_FRONT, OUTLET_X0, OUTLET_X1 } from './outletPlan.js';
const roads=[
 ['North End Road',7,[[-7,21],[-42,45],[-92,77],[-117,109],[-137,138],[-144,149],[-149,156],[-151,171],[-174,179]]],
 ['Albion Way',6,[[-151,171],[-149,190],[-149,234]]],
 ['Fulton Road',8,[[-174,236],[-149,234],[-102,230],[0,230],[169,229],[186,226],[218,202]]],
 ['Empire Way',11,[[176,155],[211,194],[231,217],[249,240],[286,293],[307,328],[328,366]]],
 ['Harbutt Road',6,[[169,229],[176,253],[200,290],[219,317],[236,348],[236,366]]],
 ['Engineers Way',8,[[0,474],[73,474],[140,475]]],
 ['Exhibition Way',0,[[73,474],[74.7,469],[74.7,402.6],[74.5,392.6]]],
 ['Wembley Park Blvd',0,[[73,474],[74,486],[104,500],[140,514],[140,536],[142.7,576.3]]],
 ['Wembley Park Blvd',0,[[142.7,576.3],[179.8,623.2]],13.65],
 ['Lakeside Way',0,[[142.7,576.3],[174,574]]],
 ['Lakeside Way',7,[[174,574],[259,574],[345,575]]],
 ['North End Road',0,[[-145,150],[-144,162]]],
 ['Empire Way',0,[[190,272],[250,231]]],
 ['Empire Way',0,[[245,246],[279,293]]],
 ['Empire Way',0,[[218,324],[290,275]]],
 ['Lakeside Way',0,[[263,574],[263,620]]],
 ['Lakeside Way',0,[[329,575],[329,620]]],
 // The outlet's forecourt path leaves Lakeside Way at the Wembley Park
 // Boulevard junction and runs along the London Designer Outlet frontage.
 ['London Designer Outlet',0,OUTLET_PATH]
];

// Shared with the on-screen street map and its pedestrian route planner.
export const MAP_ROADS = roads;
const segments=[],facades=[];
function segment([x,s],[endX,endS]){
 const dx=endX-x,ds=endS-s,len=Math.hypot(dx,ds);
 return {x,s,len,u:dx/len,v:ds/len};
}
for(const [name,width,points,radius] of roads){
 for(let i=1;i<points.length;i++)segments.push({...segment(points[i-1],points[i]),name,width,r:radius??(width?width/2+5.4:6.4)});
}
export function dist2(e,x,s){
 const dx=x-e.x,ds=s-e.s,t=Math.max(0,Math.min(e.len,dx*e.u+ds*e.v));
 return (dx-e.u*t)**2+(ds-e.v*t)**2;
}
export function streetAt(x,s){
 let best=Infinity,street='';
 for(const e of segments){const d=dist2(e,x,s);if(d<=e.r*e.r&&d<best){best=d;street=e.name}}
 if(street)for(const e of facades){
  const dx=x-e.x,ds=s-e.s,t=dx*e.u+ds*e.v,z=dx*e.v-ds*e.u;
  if(t>-.32&&t<e.len+.32&&z> -12.32&&z<.64)return '';
 }
 return street;
}

// Road turns overlap slightly below the markings. Keep pavement level with
// Olympic Way so a lateral step through a junction doesn't trigger stairs.
export function streets({face,flush}){
 for(const e of segments){
  const f=face([e.x,e.s],[e.x+e.len*e.u,e.s+e.len*e.v]);
  const L=e.len,w=e.width;
  if(!w){f.box(L/2,.006,0,L+2,.012,e.r*2-.8,0xffffff,'paving');continue}
  f.box(L/2,.012,0,L+2.6,.02,w,0x6b7075,'asphalt');
  for(const k of [-1,1]){
   // Kerb, then the double yellow line along the carriageway edge.
   f.box(L/2,.027,k*w/2,L-.4,.03,.24,0xffffff,'stone');
   for(const offset of [.32,.5])f.box(L/2,.03,k*(w/2-offset),L-2,.01,.085,0xeac564,'paint-matte');
  }
  if(w>6)for(let d=4;d<L-2;d+=6)f.box(d,.031,0,2,.01,.12,0xe1dfd7,'paint-matte');
 }
 // Frame the connecting streets with simple, non-landmark frontage walls.
 facades.length=0;
 // The London Designer Outlet row (x 182–252, s 588–600) is not drawn by the
 // generic frontage loop; it is built in src/outlet.js and its solid footprint
 // is marked here so the walking limit never crosses the shopfronts.
 facades.push(segment([OUTLET_X0,OUTLET_FRONT],[OUTLET_X1,OUTLET_FRONT]));
 function frontage(a,b,h,tone){
  facades.push(segment(a,b));
  const f=face(a,b),L=f.len;
  f.box(L/2,h/2,-6,L,h,12,tone,'brick-buff');
  f.box(L/2,1.9,.05,L,3.8,.12,0x293d4b,'glass-dark');
  f.box(L/2,4,.25,L,.3,.6,0xc9c5bd,'stone');
  for(let i=1.6;i<L;i+=3.4){
   f.box(i,2,.18,.24,4,.24,tone,'stone');
   for(let y=6;y<h-1;y+=3.1){
    const shade=(Math.floor(i+y)%3)?0x8d9fa8:0xa9bcc4;
    f.box(i,y,.04,1.94,2.1,.12,shade,'glass');
    // Flats above the shops: some lit, some not, so the terrace has the uneven
    // sparkle of a street at night rather than a grid of identical squares.
    if((Math.floor(i*3+y*5))%5<3)f.box(i,y,.175,1.7,1.86,.02,0xffffff,(Math.floor(i+y)%4)?'window-warm':'window-cool');
   }
  }
 }
 frontage([-20,12],[-97,64],18,0xb8977d);
 frontage([-100,64],[-157,144],14,0xa87360);
 frontage([-84,89],[-48,65],22,0xc6b69e);
 frontage([-111,126],[-84,89],22,0xb39986);
 frontage([-162,189],[-160,221],28,0xa05f50);
 frontage([-49,218],[-90,218],28,0xb79a86);
 frontage([-159,246],[-53,242],21,0xc88568);
 frontage([162,216],[48,217],23,0xa26b58);
 frontage([68,242],[154,242],24,0xc4b6a8); // starts east of BOXPARK (x≤64.5)
 frontage([157,245],[191,303],37,0x966858);
 frontage([198,313],[220,351],22,0xd3c0ae);
 frontage([307,300],[205,164],15,0xc59e81);
 frontage([250,328],[297,297],21,0xb2a69e);
 // Brent Civic Centre (x 78–173, s 399–467) replaces the east part of this
 // frontage; only the stretch west of it stays a generic terrace.
 frontage([66,460],[49,460],29,0xb3947a);
 frontage([40,514],[93,514],13,0x9c5e50);
 frontage([243,562],[180,562],14,0xd6cdb9);
 frontage([350,562],[244,562],17,0xb8afa6);
 // The outlet row (x 182–252, s 588–600) is built in src/outlet.js and marks
 // its own footprint; this return starts behind it.
 frontage([253,600],[253,638],25,0xa2a3a0);
 frontage([339,638],[339,589],20,0xad8573);
 flush();
 // The first three openings are visible on the walk from the station. These
 // street-name and residence blades are interpretive, not surveyed signage.
 function blade(x,s,heading,line,reverse=false){
  const d=reverse?-1:1,f=face([x-d*1.65,s],[x+d*1.65,s]);
  f.box(1.65,1.56,0,.095,3.12,.1,0x273440,'metal-dark');
  f.box(1.65,2.65,0,3.26,.93,.12,0x182e43);
  f.label(1.65,2.85,.068,3.22,.44,heading,'#163653','#ffda7c');
  f.label(1.65,2.41,.068,3.22,.44,line,'#163653');
 }
 blade(-12.9,37,'NORTH END ROAD','‹   Felda House');
 blade(-13,241,'FULTON ROAD','‹   Scape Wembley');
 blade(13,485,'ENGINEERS WAY','Raffles House   ›');
 blade(68,463,'EXHIBITION WAY',"Sainsbury’s Local",true);
 blade(153,542,'LAKESIDE WAY','Raffles House   ›');
 for(const [x,s,text] of [[-156,223,'ALBION WAY'],[-158,158,'NORTH END ROAD'],[219,219,'EMPIRE WAY'],[179,236,'HARBUTT ROAD'],[184,565,'LAKESIDE WAY']]){
  const f=face([x,s+1.4],[x,s-1.4]);
  f.box(1.4,1.3,0,.1,2.6,.12,0x31425a,'metal-dark');
  f.label(1.4,2.55,.08,2.8,.46,text,'#eeefea','#1d2634');
  face([x,s-1.4],[x,s+1.4]).label(1.4,2.55,.08,2.8,.46,text,'#eeefea','#1d2634');
 }
 flush();
}
