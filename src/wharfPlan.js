import { CANARY_WHARF_INDEX } from './railPlan.js';

// Local estate coordinates in metres, west and south positive.
export const origin = 4000;
export const atWharf = s => Math.abs(s-origin)<200;
export const gates = [
  [0,50,'Canary Wharf'], [-70,50,'Jubilee Place'],
  [-30,-40,'Canada Place'], [100,-40,'Cabot Place']
];
export const towers = [
  [0,-5,44,44,235,'One Canada Square'],[-76,-8,40,42,200,'8 Canada Square'],
  [-132,-12,42,48,200,'25 Canada Square'],[61,15,39,38,153,'25 Bank Street'],
  [149,4,43,50,118,'Cabot Square'],[56,-81,48,30,105,'North Colonnade'],
  [-105,-81,63,29,90,'Churchill Place'],[155,-82,40,36,95,'Westferry Circus'],
  [-142,28,34,28,151,'10 Upper Bank Street']
];
// A shared position for each recessed lobby light, the reflected pavement
// wash and the street light pool. The back elevation has smaller wall lights.
export const podiumHeights = [6.4,6,6,5.8,5.8,5.6,5.6,5.6,5.8];
export const podiumLights = towers.flatMap(([x,s,w,d,h], index) => {
  const lamps=[];
  const ceiling = podiumHeights[index];
  for(const side of [-1,1]){
    lamps.push({x:x+side*(h===235?6.5:4.5),s:s+d/2+1.3,y:ceiling-1.22,front:true});
    lamps.push({x:x+side*w*.25,s:s-d/2-.38,y:ceiling-.96,front:false});
  }
  return lamps;
});
export const clocks=Array.from({length:6},(_,i)=>[28+i*3,42]);
export const trees=[];
for(const x of [-145,-116,-93,-52,-20,26,52,80,113,149])
  for(const z of [77,96])trees.push([x,z]);
export const stops = [
  ...gates,[36,50,'Reuters Plaza'],[-104,50,'Jubilee Park'],[0,-40,'One Canada Square'],
  [-80,-40,'Canada Square'],[0,108,'South Dock'],[110,-144,'West India Quay'],[91,-44,'Cabot Square']
].map(([x,z,name],i)=>({id:'wharf-'+i,x,s:origin+z,name,type:i?'theatre':'station',yaw:Math.PI}));
// Route to the street landing around the stairwell wall.
// The concourse marker stays at the lower end of the flight.
export const mallStops=stops.slice(0,gates.length);
export const surfaceStops=stops.map((stop,i)=>i<gates.length
  ? {...stop,s:stop.s+23} : stop);
export const paths = [
  ...gates.map(([x,z])=>[[x-8,z],[x-8,z+23],[x,z+23]]),
  [[-155,50],[165,50]], [[-155,-40],[165,-40]],
  [[-40,-40],[-40,50]],[[110,-144],[110,-40],[114,-40],[114,50]],
  [[-10,50],[-10,108]], [[-155,108],[165,108]], [[91,-40],[91,-44]]
].map(points=>({width:10,points:points.map(([x,z])=>[x,z+origin])}));
export const mallPaths = [
  [[-70,50],[0,50]],[[-40,-40],[-40,50]],[[-40,-40],[100,-40]]
].map(points=>({width:10,points:points.map(([x,z])=>[x,z+origin])}));
export const tiles=[];
for(const {points:[[a,b],[c,d]]} of mallPaths)
  for(let x=a;x<=c;x+=10)for(let s=b;s<=d;s+=10)
    if(!tiles.some(t=>t[0]===x&&t[1]===s-origin))tiles.push([x,s-origin]);

function ramp(x,z){
  return gates.find(([a,b])=>Math.abs(x-a)<3&&z>=b+5&&z<=b+18);
}
export function floor(x,s,y){
  const z=s-origin,g=ramp(x,z);
  return g ? Math.min(0,-5+(z-g[1]-5)*.4) : y<-4.8?-5:0;
}
export function walkable(x,s,y){
  const z=s-origin;
  if(Math.abs(floor(x,s,y)-y)>.6 && y<0 && y>-4.8)return false;
  const g=ramp(x,z);
  if(g)return Math.abs(x-g[0])<2.6 && Math.abs(floor(x,s,y)-y)<.7;
  if(y<-4.8){
    if(Math.abs(z-47.5)<1.15 && [-3,-1,1,3].some(a=>Math.abs(x-a)<.48))return false;
    return tiles.some(([a,b])=>Math.abs(x-a)<=5&&Math.abs(z-b)<=5);
  }
  return Math.abs(x)<178&&z>-155&&z<112&&(z>=-110||z<=-134||Math.abs(x-110)<4)
    && !towers.some(([a,b,w,d])=>Math.abs(x-a)<w/2+.4&&Math.abs(z-b)<d/2+.4)
    && !clocks.some(([a,b])=>Math.hypot(x-a,z-b)<.55)
    && Math.hypot(x-91,z+52)>5.5
    && !(z<-150&&x>30)
    && !towers.some(([a,b,,d])=>Math.abs(x-a)<9&&Math.abs(z-b-d/2-1)<1.4)
    && !trees.some(([a,b])=>Math.hypot(x-a,z-b)<.8)
    && !gates.some(([a,b])=>Math.abs(x-a-6)<2&&Math.abs(z-b-7)<2);
}
// Representative B1 shop doors and the One Canada Square porch. Coordinates are
// the first walkable point in front of an existing fascia or revolving door.
export const WHARF_DOORS = [
  {id:'wharf-florist',x:-35.9,s:origin+30,radius:1.7,label:'Jubilee Place · Florist',address:'B1 · Estimated shop',wharf:true},
  {id:'wharf-tailor',x:-44.1,s:origin+30,radius:1.7,label:'Jubilee Place · Tailor',address:'B1 · Estimated shop',wharf:true},
  {id:'wharf-cafe',x:-36.15,s:origin,radius:1.7,label:'Jubilee Place · Café',address:'B1 · Estimated café',wharf:true},
  {id:'wharf-one-canada',x:0,s:origin+19.6,radius:2.4,label:'One Canada Square',address:'Reception lobby · Estimated',wharf:true}
];

export function wharfAction(x,s,y){
  const z=s-origin;
  for(const [a,b,name] of gates){
    if(Math.hypot(x-a-6,z-b-4)<2.6)return {label:'Lift · '+(y<-4?'Street':name+' B1'),x:a+4,s:b+origin+3,y:y<-4?0:-5};
  }
  if(y<-4&&Math.hypot(x,z-50)<3)return {label:'Jubilee line · Canary Wharf platforms',tubeStop:CANARY_WHARF_INDEX};
}

// Split the flights into opposing moving lanes. Walking overrides the belt.
export const beltRate = .75;
export function beltSpeed(x,s){
  const g=ramp(x,s-origin);
  return g ? (x > g[0] ? beltRate : -beltRate) : 0;
}

// Closed lanes stay inside the clear aisle. Cross the divider only beyond
// the handrail returns. The landing determines which floor a rider is on.
export const mallLoops = [
  [[-67,49],[-5,49],[-5,51],[-67,51]],
  [[-41,-38],[-41,48],[-39,48],[-39,-38]],
  [[-39,-41],[98,-41],[98,-39],[-39,-39]]
].map(loop=>loop.map(([x,z])=>[x,z+origin]));
export function riderLoop([x,z]) {
  const bottom=origin+z+2, top=origin+z+20;
  // Leave the central aisle free and ride within reach of the outer rail.
  const lane=2.47;
  return [[x+lane,bottom],[x+lane,top],[x-lane,top],[x-lane,bottom]];
}
export const mallFloor=()=>-5;
export function riderFloor([,z]){
  return (x,s)=>floor(x,s,s<origin+z+11 ? -5 : 0);
}
