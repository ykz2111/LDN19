import { BOND_INDEX, GREEN_PARK_INDEX, BERMONDSEY_INDEX, CANADA_WATER_INDEX, WESTMINSTER_INDEX, WATERLOO_INDEX, SOUTHWARK_INDEX, LONDON_BRIDGE_INDEX } from './railPlan.js';
import { APPROACH_PATHS, APPROACH_STOPS, approachBuildingAt } from './approachPlan.js';

// Local east/south metres relative to Westminster. Heights above model water.
export const point = ([e,n]) => ({x:-11000-e,s:6800+n});
export const riverside = (x,s) => x < -9000 && s > 5000 && s < 7500;
export const south = [[310,60],[365,-85],[415,-290],[500,-490],[610,-620],[860,-800],[1120,-890],[1450,-925],[1790,-910],[2050,-835],[2180,-795],[2270,-790],[2370,-824],[2530,-850],[3020,-825],[3220,-765],[3400,-712],[3580,-655],[3640,-635]];
export const north = [[0,0],[64,-155],[125,-380],[216,-625],[380,-835],[690,-1050],[1060,-1185],[1440,-1200],[1790,-1175],[2050,-1100],[2180,-1055],[2270,-1040],[2370,-1074],[2530,-1100],[3020,-1075],[3220,-1015],[3400,-962],[3580,-905],[3640,-885]];
export const landing=10;
export function deck(i,L,t){
 const run=Math.max(0,Math.min(t,1-t)*L-landing);
 return 5+(i===17?3.5:5)*Math.min(1,run/(L/3.25-landing));
}

// Bank vertices identify crossings. Piers are fractions along the north-to-south deck.
const fifths=[.2,.4,.6,.8];
export const bridges = {
  0: {name:'Westminster Bridge',width:18,piers:Array.from({length:6},(_,j)=>(j+1)/7),arch:0x446e65},
  4: {name:'Waterloo Bridge',width:24,piers:fifths,arch:0xd9d3c3},
  7: {name:'Blackfriars Bridge',width:32,piers:fifths,arch:0x9b4143},
  8: {name:'Millennium Bridge',width:4,piers:[.25,.68]},
  10:{name:'Southwark Bridge',width:17,piers:fifths,arch:0x36776a},
  13:{name:'London Bridge',width:32,piers:[.3,.7]},
  17:{name:'Tower Bridge',width:18,piers:[.376,.624]}
};
export const spans=Object.keys(bridges).map(Number);
export const square=[[-270,12],[-170,12],[-55,0],[0,0]];
export const engine=[3580,-585];

// TfL station reference points (StopPoint station children; Bermondsey and
// Canada Water use their principal street entrances). Not surveyed doors:
// entrances are recorded in approachPlan.js and the reference pack.
const anchor=(lat,lon)=>[Math.round(-55+(lon+.124861)*69400), Math.round(-8+(51.50132-lat)*111250)];
const westminster=anchor(51.50132,-.124861), waterloo=anchor(51.503299,-.11478);
const southwark=anchor(51.50427,-.105331), london=anchor(51.505721,-.088873);
export const shardSite=anchor(51.5045,-.0865);
const shardView=[shardSite[0],shardSite[1]-45];
const market=[2270,-580];
const bond=anchor(51.514304,-.149723), green=anchor(51.506947,-.142787);
const bermondsey=anchor(51.49814,-.06363), canada=anchor(51.49806,-.0499);
export const stations=[
 {stop:WESTMINSTER_INDEX,id:'westminster',name:'Westminster Underground',site:westminster,exitYaw:-.41},
 {stop:WATERLOO_INDEX,id:'waterloo',name:'Waterloo · York Road',site:waterloo,exitYaw:Math.PI},
 {stop:SOUTHWARK_INDEX,id:'southwark',name:'Southwark · Blackfriars Road',site:southwark,exitYaw:Math.PI},
 {stop:LONDON_BRIDGE_INDEX,id:'london',name:'London Bridge station',site:london,exitYaw:Math.PI},
 {stop:BOND_INDEX,id:'bond',name:'Bond Street · Oxford Street',site:bond,exitYaw:-Math.PI/2},
 {stop:GREEN_PARK_INDEX,id:'green-park',name:'Green Park · Piccadilly',site:green,exitYaw:-Math.PI/2},
 {stop:BERMONDSEY_INDEX,id:'bermondsey',name:'Bermondsey · Jamaica Road',site:bermondsey,exitYaw:-Math.PI/2},
 {stop:CANADA_WATER_INDEX,id:'canada-water',name:'Canada Water · Surrey Quays Road',site:canada,exitYaw:Math.PI/2}
];
export const portals=stations.map(({stop,site,exitYaw})=>({stop,...point(site),exitYaw,radius:8}));

// Each segment is used for collision, pathfinding and street paving. The four
// Jubilee approaches follow OSM street centrelines (ODbL snapshot 2026-12-30)
// and are marked fabric:false so their evidence-backed geometry replaces the
// generic building slabs. Unflagged streets keep the earlier schematic fabric.
export const streets=[
 {name:'Oxford Street',width:7,fabric:false,points:[[-1780,-1452],[-1733,-1464],[-1694,-1471],[-1659,-1478],[-1600,-1489],[-1583,-1491]]},
 {name:'New Bond Street',width:6,fabric:false,points:[[-1583,-1491],[-1543,-1425],[-1484,-1335],[-1416,-1230],[-1352,-1131],[-1333,-1102],[-1290,-1036],[-1276,-1013],[-1206,-922]]},
 {name:'Old Bond Street',width:5,fabric:false,points:[[-1206,-922],[-1185,-887],[-1163,-853],[-1120,-783],[-1105,-759]]},
 {name:'Piccadilly',width:7,fabric:false,points:[[-1299,-634],[-1249,-659],[-1192,-690],[-1147,-733],[-1105,-759],[-1057,-781],[-1028,-796],[-1009,-809],[-982,-823],[-942,-843],[-916,-856],[-884,-871],[-845,-894],[-824,-895]]},
 {name:'St James’s Street',width:5.5,fabric:false,points:[[-1147,-733],[-1138,-727],[-1104,-672],[-1088,-637],[-1027,-540],[-1016,-523],[-990,-477],[-968,-432],[-963,-428]]},
 {name:'St James’s Park · Storey’s Gate',width:6,fabric:false,points:[[-963,-428],[-850,-360],[-720,-226],[-560,-140],[-381,0],[0,0]]},
 {name:'Burlington Gardens',width:4,fabric:false,points:[[-1206,-922],[-1185,-930],[-1167,-938]]},
 {name:'Brook Street',width:6,fabric:false,points:[[-1484,-1335],[-1499,-1330],[-1504,-1328],[-1519,-1322]]},
 {name:'Tower Bridge Road',width:6,fabric:false,points:[south[18],[3650,-290],[3837,328]]},
 {name:'Jamaica Road',width:8,fabric:false,points:[[3837,328],[3967,363],[4038,367],[4099,358],[4157,345],[4194,346],[4295,316],[4326,316],[4380,304],[4457,286],[4526,275],[4565,268],[4624,253],[4677,246],[4727,265],[4756,274],[4784,314]]},
 {name:'Lower Road · Moodkee Street',width:5,fabric:false,points:[[4784,314],[4815,344],[4877,336],[4915,369],[5076,396],[5120,410],[5147,355]]},
 {name:'York Road',points:[south[3],[waterloo[0],-395],waterloo]},
 {name:'Blackfriars Road',points:[south[7],[southwark[0],-710],southwark]},
 {name:'Borough High Street',points:[south[13],[london[0],-675],london]},
 {name:'Borough Market',points:[south[11],market,[london[0],market[1]]]},
 {name:'London Bridge Street',points:[london,[shardView[0],london[1]],shardView]}
];
const approaches=[[south[17],engine,8],[square[2],westminster,4]];
for(const {points,name,width=6} of streets)for(let i=1;i<points.length;i++)approaches.push([points[i-1],points[i],width,name]);
for(const {points,name,width=6} of APPROACH_PATHS)for(let i=1;i<points.length;i++)approaches.push([points[i-1],points[i],width,name]);
export const walks=[south,north,square,...spans.map(i=>[north[i],south[i]]),...approaches.map(([a,b])=>[a,b])].map(line=>({
 width:0,points:line.map(p=>{const {x,s}=point(p);return [x,s]})
}));
const stationStop=i=>[stations[i].id,stations[i].name,stations[i].site,i>=4?stations[i].exitYaw:i===0?Math.PI:0,'station'];
export const stops = [
 stationStop(0),
 ['abbey','Parliament Square · Abbey',square[0],0],
 ['clock','Palace of Westminster · Big Ben',north[0],.65],
 ['county','County Hall',south[1],-1.25],
 ['eye','London Eye',south[2],Math.PI/2],
 ['books','South Bank Book Market',south[4],-.7],
 ['tate','Tate Modern · Millennium Bridge',south[8],0],
 ['globe',"Shakespeare’s Globe",south[9],0],
 ['borough','Borough Market · Cathedral',market,0],
 stationStop(3),
 ['hays','Hay’s Galleria',south[14],0],
 ['hall','City Hall',south[16],0],
 ['tower','Tower Bridge · Exhibition',[3580,-749],Math.PI],
 ['engines','Engine Rooms',engine,Math.PI],
 ['fort','Tower of London',north[16],Math.PI],
 stationStop(4),stationStop(5),stationStop(6),stationStop(7),
 stationStop(1),stationStop(2),['shard','The Shard · London Bridge Quarter',shardView,0]
].map(([id,name,p,yaw,type='theatre'])=>({id:'river-'+id,name,...point(p),yaw,type}));
for(const stop of APPROACH_STOPS)stops.push({id:'river-'+stop.id,name:stop.name,...point(stop.at),yaw:stop.yaw,type:'theatre'});

function segment([x,z],[u,v],width,name){
 const dx=u-x,dz=v-z,L=Math.hypot(dx,dz);
 return {x,z,dx:dx/L,dz:dz/L,L,width,name};
}
const links=approaches.map(args=>segment(...args));
const decks=spans.map(i=>({...segment(north[i],south[i],bridges[i].width/2-.5,bridges[i].name),i}));
function contains(line,e,n){
 const x=e-line.x,z=n-line.z,along=x*line.dx+z*line.dz;
 return along>=-.01 && along<=line.L+.01 && Math.abs(x*line.dz-z*line.dx)<line.width;
}

function distanceToSegmentSq(x,z,[ax,az],[bx,bz]){
 const dx=bx-ax,dz=bz-az,len=dx*dx+dz*dz;
 const t=len?Math.max(0,Math.min(1,((x-ax)*dx+(z-az)*dz)/len)):0;
 return (x-ax-dx*t)**2+(z-az-dz*t)**2;
}

const roadSegments=streets.flatMap(({points,width=6,name})=>points.slice(1).map((b,i)=>{
 const a=points[i];
 return {a,b,width,name,minX:Math.min(a[0],b[0]),maxX:Math.max(a[0],b[0]),minZ:Math.min(a[1],b[1]),maxZ:Math.max(a[1],b[1])};
}));

// Keep Thames pedestrians inside the authored bank-path corridor, not merely
// on any surface the broad player floor function also accepts.
export function onBankPath(x,s,points,radius=2.8){
 if(!Number.isFinite(x)||!Number.isFinite(s)||!points||points.length<2)return false;
 let best=Infinity;
 for(let i=1;i<points.length;i++){
  const d=distanceToSegmentSq(x,s,points[i-1],points[i]);
  if(d<best)best=d;
 }
 return best<=radius*radius;
}

// Street center-lines are authored in local east/north metres; their width is
// the same half-width used by floor() when it builds street collision lanes.
export function riverRoadAt(x,s,clearance=.75){
 const e=-11000-x,n=s-6800;
 for(const road of roadSegments){
  const radius=road.width+clearance;
  if(e<road.minX-radius||e>road.maxX+radius||n<road.minZ-radius||n>road.maxZ+radius)continue;
  if(distanceToSegmentSq(e,n,road.a,road.b)<radius*radius)return true;
 }
 return false;
}

export function riverPlace(x,s){
 const e=-11000-x,n=s-6800;
 let near=null, distance=60;
 for(const stop of stops){
  const d=Math.hypot(x-stop.x,s-stop.s);
  if(d<distance){near=stop;distance=d;}
 }
 if(near)return near.name;
 for(const line of decks)if(contains(line,e,n))return line.name;
 for(const line of links)if(line.name&&contains(line,e,n))return line.name;
 return 'Thames Path';
}
export const lifts=[-811,-749];
export function lift(x,s,upper){
 if(Math.abs(x+14580)>7||!lifts.some(n=>Math.abs(s-6800-n)<6))return null;
 return {label:upper?'Tower Bridge · Road level':'Exhibition · Glass walkways'};
}
export function floor(x,s,upper=false){
 const e=-11000-x,n=s-6800;
 if(upper)return Math.abs(e-3580)<6.6 && n>=-816 && n<=-744 &&
   (Math.abs(n+780)>28 || Math.abs(Math.abs(e-3580)-4)<1.86) ? 42:null;
 // Supported building footprints are solid; forecourts and the arcade corridor
 // stop at their walls.
 if(approachBuildingAt(e,n))return null;
 for(const line of links){
  // Round the corners and leave room to turn in front of station doors.
  const t=Math.max(0,Math.min(line.L,(e-line.x)*line.dx+(n-line.z)*line.dz));
  if((e-line.x-line.dx*t)**2+(n-line.z-line.dz*t)**2<line.width**2)return 5;
 }
 if(e>=-277&&e<=0&&Math.abs(n-Math.min(12,-e*.1))<9)return 5;
 for(const line of decks)if(contains(line,e,n)){
  const t=((e-line.x)*line.dx+(n-line.z)*line.dz)/line.L;
  return deck(line.i,line.L,t);
 }
 for(const bank of [south,north])for(let i=1;i<bank.length;i++){
  const [a,b]=bank[i-1],dx=bank[i][0]-a,ds=bank[i][1]-b;
  const t=Math.max(0,Math.min(1,((e-a)*dx+(n-b)*ds)/(dx*dx+ds*ds)));
  if(Math.hypot(e-a-t*dx,n-b-t*ds)<8)return 5;
 }
 return null;
}
