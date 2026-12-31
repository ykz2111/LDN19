// Authored visitor circulation, not measured 2019 floor plans. Room origins are
// staging coordinates; the street pose is retained throughout a building visit.
export const LEVEL_GROUPS = {
  campus: { title:'Marylebone campus', stops:[
    {id:'campus-p3',code:'P3',name:'Ambika exhibition',target:'ambika',travelId:'ambika-interior',hint:'Field Studies · Former testing hall',accent:'#ffad72'},
    {id:'campus-p1',code:'P1',name:'Fabrication & print',target:'westminster-print',hint:'Print & model making left · CAT Lab right',accent:'#ffad72'},
    {id:'campus-g',code:'G',name:'M35 & Learning Platform',target:'westminster',travelId:'westminster-interior',arrivalS:14,arrivalYaw:Math.PI,hint:'Rear lifts · Side doors to open study',accent:'#e5eef7'},
    {id:'campus-1',code:'1F',name:'Library & study',target:'westminster-library',hint:'Quiet study left · Group study right',accent:'#83daca'},
    {id:'campus-2',code:'2F',name:'Café & student space',target:'westminster-food',hint:'Common room left · Café right',accent:'#ffae9e'},
    {id:'campus-3',code:'3F',name:'Seminars & lecture room',target:'westminster-teaching',hint:'A1–A3 left · B1–B3 right · Lecture room ahead',accent:'#9dcaff'},
    {id:'campus-4',code:'4F',name:'Architecture studios',target:'westminster-studio',travelId:'westminster-studio-interior',arrivalS:1.6,hint:'Gallery stairs left · Fabrication lab right',accent:'#ffda56'},
    {id:'campus-5',code:'5F',name:'Computer gallery',target:'westminster-studio',arrivalS:14,arrivalFloor:3.6,arrivalYaw:Math.PI,hint:'Above the studio · Lift at the centre',accent:'#ffda56'}
  ].map(stop=>({...stop,label:`${stop.code} · ${stop.name}`,tag:`${stop.code} · MARYLEBONE CAMPUS · EST.`}))},
  arena: { title:'The SSE Arena, Wembley', stops:[
    {id:'arena-foyer',label:'G · Entrance foyer',target:'wembley-arena'},
    {id:'arena-floor',label:'G · Auditorium floor',target:'wembley-arena-bowl'}
  ]},
  outlet: { title:'London Designer Outlet', stops:[
    {id:'outlet-g',label:'G · Shopping arcade',target:'outlet-arcade'},
    {id:'outlet-1',label:'1 · Upper shopping gallery',target:'outlet-gallery'},
    {id:'outlet-2',label:'2 · Dining terrace',target:'outlet-dining'},
    {id:'outlet-4',label:'4 · Cinema lobby & concessions',target:'outlet-cinema-lobby'}
  ]}
};

// 4F and 5F occupy the same scene. Only the raised deck is the fifth floor.
export function campusLevel(id,y=0){
  return LEVEL_GROUPS.campus.stops.find(stop=>stop.target===id && (stop.arrivalFloor??0)===y);
}

export function campusDestinations(door){
  const group='UNIVERSITY OF WESTMINSTER · MARYLEBONE';
  const common={type:'interior',group,door};
  const list=levelTargets('campus').map(stop=>({
    ...common,id:stop.travelId??stop.id+'-interior',kind:'Campus · '+stop.code,
    name:stop.code==='G'?'M35 ground foyer':stop.name,building:stop.target,
    keywords:stop.hint,landing:stop.code==='G'?undefined:stop
  }));
  list.splice(3,0,{...common,id:'campus-platform-interior',kind:'Campus · G',
    name:'Learning Platform',building:'westminster',keywords:'M35 open study courtyard garden',
    landing:{arrivalX:5.8,arrivalS:19.2,arrivalYaw:-.62}});
  return list;
}

export function levelTargets(group) {
  return (LEVEL_GROUPS[group]?.stops ?? []).map(stop=>({arrivalX:0,arrivalS:2,arrivalYaw:0,arrivalFloor:0,...stop}));
}

const publicRoom=(name,origin,width,depth,kind,group,height=4.2)=>({
  name,tag:'REPRESENTATIVE INTERIOR · ESTIMATED LAYOUT',origin:[origin,0],width,depth,height,
  rot:0,entryX:0,entryS:2,entryYaw:0,representative:true,pace:2.4,
  floor:'granite',floorTint:0xc2bdb2,wall:0xe5e1d7,kind,
  lift:{x:0,s:2,radius:2.6,group,label:group==='arena'?'Choose public space':'Choose lift floor'},
  note:'Estimated visitor layout and level assignments · Use the lift control near the entrance. F returns to the street.'
});
export const PUBLIC_ROOMS = {
  'westminster-print':publicRoom('P1 · Fabrication & print',14000,32,28,'workshop','campus'),
  'westminster-library':publicRoom('Library & quiet study',14200,32,30,'library','campus'),
  'westminster-food':publicRoom('Food & student space',14400,28,26,'food','campus'),
  'westminster-teaching':{
    ...publicRoom('Seminars & lecture room',14600,36,44,'teaching','campus'),
    lecture:{front:31.6,halfWidth:7.2,doorHalf:1.6}
  },
  'wembley-arena':publicRoom('The SSE Arena, Wembley · Foyer',14800,36,18,'foyer','arena',6),
  'wembley-arena-bowl':publicRoom('The SSE Arena, Wembley · Auditorium',15000,64,76,'arena','arena',20),
  'outlet-arcade':publicRoom('London Designer Outlet · Arcade',15200,30,44,'shops','outlet',9.4),
  'outlet-gallery':publicRoom('London Designer Outlet · Upper gallery',15400,30,44,'shops','outlet',9.4),
  'outlet-dining':publicRoom('London Designer Outlet · Dining terrace',15600,30,44,'food','outlet',9.4),
  'outlet-cinema-lobby':{
    ...publicRoom('Level Four · Cinema lobby & concessions',16800,30,28,'cinema-lobby','outlet',6.2),
    floorTint:0x9f9b93,wall:0xd8d3c9,accent:0xffd33b,
    tag:'LEVEL 4 · CINEMA LOBBY & CONCESSIONS · EST.',
    note:'Estimated lobby, box office and concessions · Screen 1 auditorium beyond the doorway · No film is screened · F returns to the street.'
  },
  'outlet-cinema':{
    ...publicRoom('Level Four · Cinema auditorium',15800,32,42,'cinema','outlet',9),
    lift:null,tag:'LEVEL 4 · CINEMA AUDITORIUM · EST.',
    note:'Estimated auditorium with screen and nine tiered rows · Entered through the Level 4 lobby · No film is screened · F returns to the street.'
  },
  // Jubilee street approaches: dated public interiors reproduced from the
  // records in docs/LONDON_REFERENCE_PACK.md. Layouts and dimensions are
  // representative estimates, not measured 2019 floor plans.
  'canada-water-library':{
    name:'Canada Water Library · Ground floor',tag:'GROUND FLOOR · ESTIMATED VISITOR LAYOUT',
    origin:[16000,0],width:24,depth:20,height:4.4,rot:0,entryX:0,entryS:2,entryYaw:0,
    representative:true,pace:2.4,floor:'granite',floorTint:0xb8b5ac,wall:0xe8e3d7,
    accent:0x8b6e45,kind:'library-ground',note:'Estimated visitor layout from 2007–2017 Southwark planning and library records. F returns to Surrey Quays Road.',
    lift:{x:0,s:2,radius:2.6,target:'canada-water-library-floor',arrivalX:0,arrivalS:2,arrivalYaw:0,label:'Lift to main library floor'}
  },
  'canada-water-library-floor':{
    name:'Canada Water Library · Main floor',tag:'MAIN LIBRARY FLOOR · ESTIMATED VISITOR LAYOUT',
    origin:[16200,0],width:30,depth:28,height:4.4,rot:0,entryX:0,entryS:2,entryYaw:0,
    representative:true,pace:2.4,floor:'granite',floorTint:0xc3bfb2,wall:0xeee9dc,
    accent:0x7f8f6a,kind:'library-main',note:'Estimated single main library floor with study tables and performance space, following the 2011 CZWG/BBC programme. F returns to the plaza.',
    lift:{x:0,s:2,radius:2.6,target:'canada-water-library',arrivalX:0,arrivalS:2,arrivalYaw:0,label:'Lift to ground floor & street'}
  },
  'royal-academy':{
    name:'Royal Academy of Arts · Burlington House',tag:'ENTRANCE HALL & GALLERY · ESTIMATED VISITOR LAYOUT',
    origin:[16400,0],width:26,depth:34,height:7.4,rot:0,entryX:0,entryS:2,entryYaw:0,
    representative:true,pace:2.4,floor:'granite',floorTint:0xbcb6a8,wall:0xe7dfcf,
    accent:0x8e7b5e,kind:'gallery',note:'Representative entrance hall, staircase and toplit gallery from the Grade II* listing and current visitor page. No artworks reproduced. F returns to the forecourt.'
  },
  'st-james-church':{
    name:'St James’s Church · Piccadilly',tag:'NAVE & CHANCEL · ESTIMATED VISITOR LAYOUT',
    origin:[16600,0],width:18,depth:32,height:10.5,rot:0,entryX:0,entryS:2,entryYaw:0,
    representative:true,pace:2.4,floor:'stone',floorTint:0xb6b0a3,wall:0xeae5db,
    accent:0x8a6c50,kind:'church',note:'Representative Wren nave with galleries and chancel from the Grade I listing. Dimensions and furnishings are estimates. F returns to Piccadilly.'
  },
  'southwark-park-pavilion':{
    name:'Southwark Park Pavilion · Café & Lake Gallery',tag:'PARK CAFÉ & GALLERY · ESTIMATED VISITOR LAYOUT',
    origin:[17000,0],width:24,depth:26,height:4.6,rot:0,entryX:0,entryS:2,entryYaw:0,
    representative:true,pace:2.4,floor:'granite',floorTint:0xc4beb2,wall:0xede8dc,
    accent:0x4f7553,kind:'park-pavilion',note:'Representative park café and Lake Gallery exhibition space from Southwark Park records. Dimensions and layout are estimates. F returns to the park.'
  }
};

// Estimated 4.2 m storeys. Each room owns the half-flight to its landing;
// the shared action crosses the fire door to the other half, facing onward.
// Local +x climbs, -x descends. Neither the street nor lift poses are moved.
{
  const floors=levelTargets('campus').filter(stop=>['campus-1','campus-2','campus-3'].includes(stop.id));
  const start=4.4, landing=8, end=10.6, rise=2.1, risers=12, s=2, half=1.2;
  for(const [index,stop] of floors.entries()){
    const spec=PUBLIC_ROOMS[stop.target];
    const links=spec.links=[];
    for(const side of [-1,1]){
      const to=floors[index+side];
      if(!to)continue;
      links.push({stair:true,side,target:to.target,code:to.code,accent:to.accent,
        x:side*(end-.8),s,y:side*rise,radius:1.25,
        arrivalX:-side*(landing+.25),arrivalS:s,arrivalFloor:-side*rise,
        arrivalYaw:side*Math.PI/2,arrivalPitch:side>0 ? .12 : -.43,
        label:`Continue ${side>0?'up':'down'} to ${to.code}`});
    }
    function flightAt(x,z){
      if(Math.abs(x)<start || Math.abs(x)>end || Math.abs(z-s)>half)return null;
      for(const link of links)if(link.side*x>0)return link;
      return null;
    }
    spec.stairwell={start,landing,end,risers,s,half,flightAt,
      opening:index>0?{x0:-end,x1:-start,s0:s-half,s1:s+half}:null,
      floorAt(x,z){
        const flight=flightAt(x,z);
        return flight?flight.y*Math.min(1,(Math.abs(x)-start)/(landing-start)):0;
      }
    };
  }
}

// Adjacent escalator connections are staged at a landing, with a continuous
// walkable flight and an accessible lift to the same destination on each deck.
for (let i=0;i<LEVEL_GROUPS.outlet.stops.length;i++) {
  const stops=levelTargets('outlet'), spec=PUBLIC_ROOMS[stops[i].target];
  spec.links=[];
  if(i<stops.length-1){
    spec.escalators=true;
    spec.links.push({x:8,s:25,radius:1.3,y:4.45,...stops[i+1],arrivalX:8,arrivalS:5,label:'Continue to '+stops[i+1].label});
  }
  if(i>0)spec.links.push({x:-8,s:5,radius:1.5,y:0,...stops[i-1],arrivalX:-8,arrivalS:23.95,arrivalFloor:4.43146,arrivalYaw:Math.PI,label:'Down escalator · '+stops[i-1].label});
}

// Level 4's lift and up escalator land in the cinema lobby; Screen 1's doors
// open off the lobby and return to it, keeping the lift as the accessible way
// back down to the outlet and the street.
{
  const lobby=PUBLIC_ROOMS['outlet-cinema-lobby'], auditorium=PUBLIC_ROOMS['outlet-cinema'];
  lobby.links.push({x:-8.2,s:25.6,radius:1.8,target:'outlet-cinema',arrivalX:0,arrivalS:3.4,arrivalYaw:0,door:true,label:'Enter Screen 1 · Auditorium'});
  auditorium.links=[{x:0,s:1.9,radius:1.25,target:'outlet-cinema-lobby',arrivalX:-8.2,arrivalS:23.3,arrivalYaw:Math.PI,door:true,label:'Return to cinema lobby'}];
}

export const onTread = x => Math.abs(Math.abs(x)-8) <= .85;

export function escalatorFloor(x,s,previous=0) {
  const lane=Math.abs(Math.abs(x)-8);
  if(s>=12&&s<=26&&lane<1.05){
    if(!onTread(x))return NaN;
    return Math.min(1,(s-12)/12)*4.45;
  }
  return previous>.09 ? NaN : 0;
}

export function nearbyAccess(spec,x,s,y=0) {
  const near=entry=>entry&&Math.abs(y-(entry.y??0))<=.35&&Math.hypot(x-entry.x,s-entry.s)<entry.radius;
  return spec.links?.find(near)??spec.lifts?.find(near)??(near(spec.stairs)?spec.stairs:near(spec.lift)?spec.lift:null);
}
