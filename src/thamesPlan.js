import { BOND_INDEX, GREEN_PARK_INDEX, BERMONDSEY_INDEX, CANADA_WATER_INDEX, WESTMINSTER_INDEX, WATERLOO_INDEX, SOUTHWARK_INDEX, LONDON_BRIDGE_INDEX } from './railPlan.js';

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

// TfL station reference points, not surveyed door positions. Preserve the existing
// Westminster exit and project the other stations in the same east/south frame.
const anchor=(lat,lon)=>[Math.round(-55+(lon+.124861)*69400), Math.round(-8+(51.50132-lat)*111250)];
const westminster=anchor(51.50132,-.124861), waterloo=anchor(51.503299,-.11478);
const southwark=anchor(51.50427,-.105331), london=anchor(51.505721,-.088873);
export const shardSite=anchor(51.5045,-.0865);
const shardView=[shardSite[0],shardSite[1]-45];
const market=[2270,-580];
const bond=anchor(51.513362,-.148795), green=anchor(51.506947,-.142787);
const bermondsey=anchor(51.497750,-.063993), canada=anchor(51.498053,-.049667);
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

// Each segment is used for collision, pathfinding and street paving. Intermediate
// streets are authored connections, not a reconstruction of every London block.
const newBond=[-1490,bond[1]], stJames=[-800,-380], jamaica=[3650,110];
export const streets=[
 {name:'Oxford Street',points:[bond,newBond]},
 {name:'New Bond Street · Berkeley Street',points:[newBond,[-1380,-925],green]},
 {name:'Piccadilly · St James’s Street',points:[green,[-1020,green[1]],stJames]},
 {name:'St James’s Park · Storey’s Gate',points:[stJames,[-320,-160],square[0]]},
 {name:'Tower Bridge Road',points:[south[18],[3650,-290],jamaica]},
 {name:'Jamaica Road',points:[jamaica,[3920,bermondsey[1]],bermondsey,[4610,bermondsey[1]]]},
 {name:'Lower Road · Surrey Quays Road',points:[[4610,bermondsey[1]],[4900,canada[1]],canada]},
 {name:'York Road',points:[south[3],[waterloo[0],-395],waterloo]},
 {name:'Blackfriars Road',points:[south[7],[southwark[0],-710],southwark]},
 {name:'Borough High Street',points:[south[13],[london[0],-675],london]},
 {name:'Borough Market',points:[south[11],market,[london[0],market[1]]]},
 {name:'London Bridge Street',points:[london,[shardView[0],london[1]],shardView]}
];
const approaches=[[south[17],engine,8],[square[2],westminster,4]];
for(const {points,name} of streets)for(let i=1;i<points.length;i++)approaches.push([points[i-1],points[i],6,name]);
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
