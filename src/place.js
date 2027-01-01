import {onPitch} from './coords.js';
import {atWharf} from './wharfPlan.js';
import {nearestOverheadShelter} from './districtCells.js';

export const belowDeck = (s,y) => atWharf(s) && y < -1;

export function classifyPlace({x,s,y,interiors,tube,west,underpass}) {
  if (west?.active) {
    // Keep the real sky, sun and distant weather through the glass. Mask
    // precipitation in world coordinates instead of swapping the background.
    const roof = west.roofAt(x,s);
    const outdoor = !roof?.inside;
    return {room:null,courtView:false,plaza:false,lightContext:'street',zone:'precinct',
      inEstate:false,covered:false,mallBlend:0,outdoor,seasonalOutdoors:outdoor,
      shelter:roof?.mask ?? null,coverHeight:roof?.height ?? 1e6};
  }
  if (underpass?.active) return {
    room:null,courtView:false,plaza:false,lightContext:'lobby',zone:'lobby',inEstate:false,
    covered:true,mallBlend:0,outdoor:false,seasonalOutdoors:false,
    shelter:[x,-s,8,60],coverHeight:3.2
  };
  if (tube?.mode === 'precinct') {
    const outdoor = ['park','street','courtyard'].includes(tube.placeZone);
    const place=tube.place;
    if(place?.doors) {
      // Preserve moving exterior light on the other side of rail-map glass.
      let distance=12.5, shelter=null;
      for(const [a,b,c,d] of place.roofs) {
        const delta=Math.max(a-tube.px,tube.px-b,c-tube.ps,tube.ps-d);
        if(delta<distance){
          shelter=[place.origin.x+(a+b)/2,-place.origin.s-(c+d)/2,(b-a)/2,(d-c)/2];
          distance=delta;
        }
      }
      return {room:null,courtView:false,plaza:false,lightContext:'street',zone:'precinct',
        inEstate:false,covered:false,mallBlend:0,outdoor,seasonalOutdoors:outdoor,
        shelter,coverHeight:place.id==='northwick'?10:16};
    }
    return {room:null,courtView:false,plaza:false,lightContext:outdoor?'street':'lobby',
      zone:outdoor?'precinct':'lobby',inEstate:false,covered:false,mallBlend:0,
      outdoor,seasonalOutdoors:outdoor,shelter:null,coverHeight:outdoor?1e6:0};
  }
  const room = interiors?.active;
  const courtView = !!room && !room.spec.suite && interiors.inCourtyard;
  const plaza = interiors?.activeId === 'greenwich' && interiors.s < 61;
  const street = tube?.mode === 'street';
  const inEstate = !room && street && atWharf(s);
  const covered = inEstate && belowDeck(s,y);
  const depth = inEstate ? Math.min(1,Math.max(0,-y/4.5)) : 0;
  const lightContext = plaza ? 'street' : room ? (room.spec.suite ? 'suite' : courtView ? 'courtyard' : 'lobby')
    : street ? 'street' : tube?.onPlatform ? 'platform' : 'train';
  const zone = room ? (plaza ? 'plaza' : lightContext) : street && onPitch(x,s) ? 'pitch' : lightContext;
  // Canopies block precipitation without changing street traction or lighting.
  const roof = courtView || covered ? null : nearestOverheadShelter(x,s,y);
  return {room,courtView,plaza,lightContext,zone,inEstate,covered,
    mallBlend:depth*depth*(3-2*depth), outdoor:street && !room && !covered,
    seasonalOutdoors:street && !covered && (!room || courtView),
    shelter:courtView ? room.spec.courtyard.shelter : covered ? [x,-s,220,220] : roof.rect,
    coverHeight:courtView ? (room.spec.courtyard.coverHeight ?? 1e6) : covered ? -.36 : roof.ceilingY};
}
