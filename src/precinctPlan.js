import {
  NORTHWICK_INDEX, OXFORD_CIRCUS_INDEX, GREAT_PORTLAND_INDEX, PADDINGTON_BAKERLOO_INDEX,
  HEATHROW_T23_INDEX, HEATHROW_T4_INDEX, HEATHROW_T5_INDEX, HAMMERSMITH_INDEX, SOUTH_KENSINGTON_INDEX,
  HARROW_INDEX, SOUTHALL_INDEX
} from './railPlan.js';

// Staged district origins never enter the legacy street collision grid. Local
// +s is forward from the station; signs and directory points share that frame.
export const districtPlan = {};
export const destinations = [];
function district(id, name, stop, band, bounds, landing, points) {
  const pins = points.map(([label, x, s, kind, yaw=0], i) => ({
    id: `${id}-${i}`, type:'precinct', group:name.toUpperCase(), name:label,
    precinct:id, stop, x,s,kind,yaw,keywords:name
  }));
  districtPlan[id] = {id,name,stop,origin:{x:30000+900*band,s:60000+500*band},bounds,landing,pins};
  destinations.push(...pins);
}

district('northwick','Northwick Park',NORTHWICK_INDEX,0,[-76,76,-16,172],[0,-8,0],[
  ['Northwick Avenue',0,-8,'Station'],['Harrow Campus · The Forum',14,31,'Reception & café',-.7],
  ['Quad & Students’ Union',10,68,'Campus'],['Harrow Library & Student Centre',-21,52,'Reading room',-1.6],
  ['London Gallery West',28,55,'Gallery'],['Harrow Hall',56,102,'Reception',-1.1],
  ['Harrow Hall · laundry',49,109,'Ground floor'],['Harrow Hall · common room',62,105,'Ground floor'],
  ['Harrow Hall · kitchen & diner',59,126,'First floor',1.57],['Harrow Hall · study bedroom',60,146,'Second floor',1.57],
  ['Pryors Path',-12,94,'Park'],['Cricket square',14,129,'Playing fields'],['Fairway pavilion',-16,152,'Changing rooms'],
  ['Playground & outdoor gym',28,133,'Park'],
  ['Broadcast studio',46,46,'Harrow Campus',1.57],
  ['University of Westminster · 182',-17,15,'Bus',.8],['Northwick Avenue · taxis',14,4,'Black cab',-1.6],
  ['Sports hall',45,78,'Basketball court',1.57],['E Block',-21,77,'Students’ Union',-1]
]);
district('regent','Regent Street',OXFORD_CIRCUS_INDEX,1,[-38,32,-148,131],[0,-138,0],[
  ['Oxford Circus',0,-138,'Station'],['309 Regent Street',-6,55,'Westminster',-1.57],
  ['Marble foyer',-13,55,'Reception'],['Fyvie Hall',-13,44,'Assembly hall',Math.PI],
  ['Regent Street Cinema',-11,64,'Auditorium',-.42],['The Deep End',-32,61,'Lower ground café'],
  ['The Hideaway',-19,39,'Social space'],['Gallery Coffee Shop',-14,49,'Café',-1.57],
  ['Little Titchfield Street',17,75,'Street',1.57]
]);
district('cavendish','New Cavendish Street',GREAT_PORTLAND_INDEX,2,[-48,121,-108,90],[-26,-97,.32],[
  ['Great Portland Street',-26,-97,'Station',.32],['115 New Cavendish Street',14,19,'Westminster'],
  ['Student Centre',14,25,'Reception'],['Cavendish Library',5,46,'Reading room',-1.57],
  ['The Hive',23,43,'Restaurant'],['BT Tower',93,-45,'Exterior',Math.PI],['Hanson Street Polyclinic',36,32,'Exterior',1.57]
]);
district('paddington','Paddington',PADDINGTON_BAKERLOO_INDEX,3,[-38,38,-10,96],[0,30,0],[
  ['Paddington concourse',0,30,'Rail & Underground'],['Praed Street',0,12,'Street'],['Train shed',0,50,'Rail',-.25]
]);
district('heathrow-central','Heathrow Central',HEATHROW_T23_INDEX,4,[-48,48,-12,96],[0,-8,0],[
  ['Central bus & rail concourse',0,-8,'Terminals 2 & 3'],['T2 · Queen’s Terminal',-16,38,'Departures',-1.57],
  ['T2 · Arrivals',-28,62,'Meeting point'],['T3 · Oceanic',16,38,'Departures',1.57],['T3 · Arrivals',28,62,'Meeting point']
]);
for(const n of [4,5]) district('heathrow-t'+n,'Heathrow Terminal '+n,n===4?HEATHROW_T4_INDEX:HEATHROW_T5_INDEX,n+1,
  n===4?[-38,38,-12,82]:[-44,44,-12,96],[0,-8,0],[
    [`Terminal ${n} station`,0,-8,'Rail & Underground'],[`T${n} · Departures`,3,26,'Check-in'],
    [`T${n} · Arrivals`,1,n===4?55:65,'Meeting point'],
    ...(n===5 ? [['Terminal 5 · 482',25,16,'Bus',-1.45],['Terminal 5 · taxis',-10,16,'Black cab',1.4]] : [])
  ]);
for (const [id,label,street,stop,band] of [['south-kensington','South Kensington','Pelham Street',SOUTH_KENSINGTON_INDEX,7],['hammersmith','Hammersmith','Hammersmith Broadway',HAMMERSMITH_INDEX,8]]) {
  district(id,label,stop,band,[-24,24,-12,60],[0,-4,0],[[label+' station',0,-4,'Underground'],[street,3,5,'Street'],
    ...(id==='south-kensington' ? [['Station arcade',0,25,'Shops',.12],['Thurloe Street',0,47,'Street',Math.PI]]
      : [['Broadway shopping centre',0,27,'Shops'],['Lower bus station',0,50,'Bus',1.57]])]);
}
district('harrow','Harrow-on-the-Hill',HARROW_INDEX,9,[-48,48,-16,112],[0,-8,0],[
  ['Harrow-on-the-Hill station',0,-8,'Metropolitan & Chiltern'],
  ['Harrow Bus Station',-24,18,'Bus',1.57],
  ['College Road',6,22,'Street',0],
  ['St Anns Road & Katie’s Statue',0,56,'Pedestrian precinct',0],
  ['St Anns Shopping Centre',0,88,'Shopping arcade',0]
]);
district('southall','Southall',SOUTHALL_INDEX,10,[-44,44,-16,116],[0,-8,0],[
  ['Southall station · South Road',0,-8,'TfL Rail'],
  ['The Green · Bus 482',-16,18,'Bus',1.57],
  ['The Himalaya Palace',20,46,'1937 Grade II bazaar',-1.57],
  ['South Road & King Street',0,62,'High street',0],
  ['Southall Manor House Green',-18,90,'Park & 1587 exterior',1.57],
  ['Southall Broadway approach',2,106,'Street',0]
]);

// All arrival modes share district pins, including the return stands.
export function westArrival(area,mode) {
  const pins=districtPlan[area ? 'heathrow-t5' : 'northwick'].pins;
  return mode>0 ? pins.find(pin=>pin.kind===(mode===1?'Bus':'Black cab')) : pins[0];
}

export function returnRide(id,x,s) {
  if(id!=='northwick' && id!=='heathrow-t5') return null;
  const area=Number(id==='heathrow-t5');
  for(const mode of [1,2]) {
    const pin=westArrival(area,mode);
    if(Math.hypot(pin.x-x,pin.s-s)<2.1) {
      const label=mode===2?'Cab to Wembley Park':area?'482 to Southall · onward to Wembley':'182 to Wembley';
      return {id:`west-${area}-${mode+1}`,label,kind:pin.kind};
    }
  }
  return null;
}

// Rasterise the same clearance rectangles used by the walker, once per visit.
// A 1 m walking lattice keeps the larger maps small. Segments to/from off-grid
// poses additionally use an exact segment/rectangle intersection test.
function routePlanner(bounds, boxes, walkable) {
  const [x0,x1,s0,s1]=bounds, w=x1-x0+1, h=s1-s0+1;
  const closed=new Uint8Array(w*h), prev=new Int32Array(w*h), queue=new Int32Array(w*h);
  // Rasterise blocked cells and horizontal/vertical edges once. A railing
  // thinner than a metre still cuts the connection between adjacent cells.
  const edges=new Uint8Array(w*h);
  for(let i=0;i<w;i++)closed[i]=closed[(h-1)*w+i]=1;
  for(let i=0;i<h;i++)closed[i*w]=closed[(i+1)*w-1]=1;
  for(const [a,b,c,d] of boxes) {
    for(let s=Math.max(s0,Math.floor(c));s<=Math.min(s1,Math.ceil(d));s++) {
      for(let x=Math.max(x0,Math.floor(a));x<=Math.min(x1,Math.ceil(b));x++) {
        const i=(s-s0)*w+x-x0;
        if(x>a && x<b && s>c && s<d)closed[i]=1;
        if(x+1>a && x<b && s>c && s<d)edges[i]|=1;
        if(s+1>c && s<d && x>a && x<b)edges[i]|=2;
      }
    }
  }
  const point=i=>[x0+i%w,s0+Math.floor(i/w)];
  function clear([x,s],[u,v]) {
    for (const [a,b,c,d] of boxes) {
      if (Math.max(x,u)<=a || Math.min(x,u)>=b || Math.max(s,v)<=c || Math.min(s,v)>=d) continue;
      if (x===u || s===v) return false;
      const p=(a-x)/(u-x),q=(b-x)/(u-x),r=(c-s)/(v-s),t=(d-s)/(v-s);
      if(Math.max(0,Math.min(p,q),Math.min(r,t))<=Math.min(1,Math.max(p,q),Math.max(r,t))) return false;
    }
    return true;
  }
  function snap(pt) {
    const [x,s]=pt;
    let nearest=-1, distance=Infinity;
    for(let i=Math.floor(x)-1;i<=Math.ceil(x)+1;i++) for(let j=Math.floor(s)-1;j<=Math.ceil(s)+1;j++) {
      const idx=(j-s0)*w+i-x0, dist=(x-i)**2+(s-j)**2;
      if(i<=x0 || i>=x1 || j<=s0 || j>=s1 || closed[idx] || dist>=distance || !clear(pt,[i,j])) continue;
      nearest=idx;distance=dist;
    }
    return nearest;
  }
  return (x,s,u,v)=>{
    const begin=[x,s], end=[u,v];
    if(!walkable(x,s)||!walkable(u,v))return [];
    if(clear(begin,end))return [begin,end];
    const a=snap(begin), b=snap(end);
    if(a<0||b<0) return [];
    prev.fill(-1);prev[a]=a;queue[0]=a;
    let head=0,tail=1;
    const moves=[1,-1,w,-w];
    while(head<tail && prev[b]<0) {
      const i=queue[head++];
      for(const delta of moves) {
        const j=i+delta;
        if(closed[j]||prev[j]>=0)continue;
        if(edges[Math.min(i,j)] & (Math.abs(delta)===1?1:2))continue;
        prev[j]=i;queue[tail++]=j;
      }
    }
    if(prev[b]<0)return [];
    const raw=[end];
    for(let i=b;i!==a;i=prev[i])raw.push(point(i));
    raw.push(point(a));
    const result=[begin];
    for(let i=raw.length-1;i>=0;) {
      let j=0;
      while(j<i && !clear(result.at(-1),raw[j])) j++;
      result.push(raw[j]);i=j-1;
    }
    return result;
  };
}

export function makeWalkPlan(def, k) {
  const boxes=[],roofs=[],ramps=[], lifts=[], lamps=[];
  const [x0,x1,s0,s1]=def.bounds;
  let pathfinder;
  const inside=(x,s,[a,b,c,d])=>x>a && x<b && s>c && s<d;
  function walkable(x,s) {
    if(x<=x0+.26||x>=x1-.26||s<=s0+.26||s>=s1-.26)return false;
    for(const box of boxes)if(inside(x,s,box))return false;
    return true;
  }
  return {...def, boxes, roofs, lamps, walkable,
    solid(x,s,hx,hs){boxes.push([x-hx-.27,x+hx+.27,s-hs-.27,s+hs+.27]);},
    finish(){for(const [a,b,c,d] of k.obstacles) boxes.push([a-.27,b+.27,c-.27,d+.27]);},
    roof(a,b,c,d,zone){roofs.unshift([a,b,c,d,zone]);},
    zone(x,s){return roofs.find(r=>inside(x,s,r))?.[4] ?? (def.id==='northwick'?(s>=90?'park':s>26?'courtyard':'street'):'street');},
    light(x,s,y,color=0xffd5a5){
      lamps.push({
        x:def.origin.x+x, s:def.origin.s+s, y, color,
        range:y*1.55+9, power:y*y*2.55+10, d:0
      });
    },
    surface(a,b,c,d,getY){ramps.unshift([a,b,c,d,getY]);},
    floor(x,s){return ramps.find(r=>x>=r[0]&&x<=r[1]&&s>=r[2]&&s<=r[3])?.[4](x,s) ?? 0;},
    lift(x,s,toX,toS,label){lifts.push({x,s,toX,toS,label});},
    liftAt(x,s){return lifts.find(l=>Math.hypot(l.x-x,l.s-s)<1.9);},
    route(...args){pathfinder ??= routePlanner(def.bounds,boxes,walkable);return pathfinder(...args);}
  };
}
