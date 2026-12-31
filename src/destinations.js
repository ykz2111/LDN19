// Every place the quick-travel directory can send the player. Shared so the
// load screen's spawn set-up and the in-game map-pin menu read one list: a
// spawn point is always a real destination rather than a second hand-written
// pose that can drift from the walking code.
import { DOORS, TOURS } from './interiors.js';
import { COURTYARD_PROFILES } from './courtyards.js';
import { campusDestinations } from './publicAccessPlan.js';
import { destinations as precinctStops } from './precinctPlan.js';
import { westStops } from './westTrips.js';
import { stops as surfaceStops } from './wharfPlan.js';
import { stops as riverStops } from './thamesPlan.js';
import { BAKER_STOPS } from './bakerPlan.js';
import { SHOPS } from './shopping.js';
import { SURVEY, STADIUM_CX, STADIUM_CS } from './coords.js';

export function teleportDestinations() {
 const door=id=>DOORS.find(item=>item.id===id);
 const list=[
  {id:'street-station',group:'STREET & LANDMARKS',kind:'Station',name:'Wembley Park station · Bridge Road',type:'street',x:0,s:0,yaw:0},
  {id:'street-bridge-road',group:'STREET & LANDMARKS',kind:'Street',name:'Bridge Road (above station)',type:'street',x:10,s:-15.5,yaw:Math.PI},
  {id:'street-olympic',group:'STREET & LANDMARKS',kind:'Street',name:'Olympic Way',type:'street',x:0,s:230,yaw:0},
  {id:'street-retailpark',group:'STREET & LANDMARKS',kind:'Retail',name:'Stadium Retail Park · Wembley Park Drive',type:'street',x:60,s:163.4,yaw:0},
  {id:'stadium-pitch',group:'STREET & LANDMARKS',kind:'Stadium interior',name:'Wembley Stadium · Pitch',type:'street',x:STADIUM_CX,s:STADIUM_CS-32,yaw:0},
  {id:'street-stadium',group:'STREET & LANDMARKS',kind:'Landmark',name:'Wembley Stadium podium',type:'street',x:0,s:626,yaw:0},
  {id:'street-steps',group:'STREET & LANDMARKS',kind:'Landmark',name:'Spanish Steps',type:'street',x:58,s:604,yaw:-Math.PI/2},
  {id:'greenwich',group:'STREET & LANDMARKS',kind:'North Greenwich',name:'The O2 · Peninsula Square',type:'venue'},
  {id:'street-arena',group:'STREET & LANDMARKS',kind:'Landmark',name:'Arena Square · The SSE Arena, Wembley',type:'street',x:224,s:562,yaw:Math.atan2(SURVEY.ovoArena.x-224,538-562)},
  {id:'street-ldo',group:'STREET & LANDMARKS',kind:'Retail',name:'London Designer Outlet',type:'street',x:365,s:663,yaw:Math.PI},
  ...westStops,
  ...precinctStops,
  ...surfaceStops.map(point=>({...point,type:'street',group:'CANARY WHARF',kind:'Isle of Dogs'})),
  ...riverStops.map(stop=>({...stop,group:stop.type==='station'?'JUBILEE · STREET ENTRANCES':'THAMES WALK',kind:stop.type==='station'?'Station entrance':'Landmark',type:'street'})),
  ...BAKER_STOPS.slice(0,-2).map(({id,name,x,s},i)=>({
    id:i===0?'street-baker':i===1?'street-westminster':'street-'+id,
    group:'MARYLEBONE & BAKER STREET',kind:i===0?'Station':i===1?'Campus':'Landmark',
    name,type:'street',x,s,yaw:i===1?0:id==='museum'?Math.PI/2:id==='park'?-2.33:id==='bridge'?.88:Math.PI
  })),
  {id:'street-baker-subway',group:'MARYLEBONE & BAKER STREET',kind:'Heritage reconstruction',name:'Chiltern House corridor · Baker Street',type:'underpass',entry:'chiltern',x:46,s:2590,yaw:Math.PI},
  {id:'street-baker-underpass',group:'MARYLEBONE & BAKER STREET',kind:'Heritage reconstruction',name:'Baker Street station · Chiltern House corridor',type:'underpass',entry:'station',x:18,s:2544,yaw:0}
 ];
 for(const [id,profile] of Object.entries(COURTYARD_PROFILES)){
  const {label}=door(id);
  list.push({id:`${id}-reception`,group:'RESIDENCES & COURTYARDS',kind:'Reception',name:`${label} reception`,type:'reception',building:id,door:door(id)});
  list.push({id:`${id}-court`,group:'RESIDENCES & COURTYARDS',kind:'Courtyard',name:`${label} ${profile.space}`,type:'courtyard',building:id,court:id,door:door(id),turn:id==='felda'?-0.78:id==='raffles'?-.365:0});
 }
 for(const [building,tours] of Object.entries(TOURS)){
  for(const tour of tours){
   list.push({id:tour.id,group:'ROOM TOURS',kind:tour.amenity?'Common rooms':tour.studio?'Studio':tour.hotel?'Hotel':tour.id==='raffles-block-a'?'Event kitchen':'En-suite',name:tour.name,type:'suite',building,door:door(building),keywords:tour.amenity?'':'fridge kitchen'});
  }
 }
 // Every other walkable interior is reachable in one step from the map-pin
 // directory as well as on foot: station ticket hall, market halls, hotel,
 // shops and the outlet row.
 const interiorKinds={station:'Station',troubadour:'Theatre',boxpark:'Food hall',market:'Market',novotel:'Hotel',butlers:'Shop',sainsburys:'Shop',quadrant:'Shop','wembley-arena':'Arena foyer',lidl:'Supermarket',mcdonalds:'Restaurant'};
 for(const id of Object.keys(interiorKinds)){
  const item=door(id);if(!item)continue;
  list.push({id:`${id}-interior`,group:'STATION, MARKETS & SHOPS',kind:interiorKinds[id]||'Interior',name:item.label,type:'interior',building:id,door:item});
 }
 list.push(...campusDestinations(door('westminster')));
 for(const item of DOORS.filter(entry=>entry.wharf)){
  list.push({id:`${item.id}-interior`,group:'CANARY WHARF',kind:'Interior',name:item.label,type:'interior',building:item.id,door:item});
 }
 for(const item of DOORS.filter(entry=>entry.outlet)){
  list.push({id:`${item.id}-interior`,group:'LONDON DESIGNER OUTLET · 2019',kind:item.address,name:item.label,type:'interior',building:item.id,door:item});
 }
 for(const place of list){
  if(place.type==='interior'&&SHOPS[place.building])place.keywords='groceries food shopping';
 }
 return list;
}
