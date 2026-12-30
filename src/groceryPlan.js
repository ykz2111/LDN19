// Coordinates are metres west/south of the station. Local x increases to
// the right as a visitor enters, s increases into the shop. The facade,
// menu, navigation target, entry position and exit share this frame.
export const groceries = {
  quadrant: {
    id:'quadrant',name:'Tesco Wembley Quadrant Express',address:'Quadrant Court · Empire Way · HA9 0EW',
    tag:'QUADRANT COURT · ESTIMATE',note:'Representative shop and approach, not the later Boulevard store.',
    representative:true,width:14.5,depth:16,height:3.7,face:[414,635],rot:Math.PI,
    entryX:4,entryS:1.55,entryYaw:0,origin:[16000,0],
    floor:'granite',floorTint:0xe1dfd7,wall:0xf9f7ee,pace:2.4
  },
  sainsburys: {
    id: 'sainsburys', name: "Sainsbury's Local", address: 'Brent Civic Centre · 1–3 Exhibition Way',
    tag: 'CIVIC CENTRE · 2019 PLAN', note: 'Proposed layout · Fixtures estimated',
    representative: true, width: 30, depth: 19.65, height: 3.42,
    face: [78.4,421.5], rot: -Math.PI/2, entryX: -11.25, exitX: 13.72,
    entryS: 1.15, entryYaw: .48, entryPitch: -.034, origin: [6800,0],
    floor: 'granite', floorTint: 0xd5d0c8, wall: 0xf6f2e8, pace: 2.4
  }
};

// Tesco Express, Unit 3, 20 Wembley Park Boulevard, opened in February 2026.
// It is not part of the early-November 2019 streetscape, so it has no door,
// frontage, interior, map pin or collision volume.

export function pavement(spec, localX) {
  const {face:[x,s],rot}=spec;
  return {x:x+localX*Math.cos(rot)+1.08*Math.sin(rot),
          s:s+localX*Math.sin(rot)-1.08*Math.cos(rot)};
}

export const groceryDoors=Object.values(groceries).map(spec=>({
  id:spec.id, label:spec.name, address:spec.address, radius:2.55,
  ...pavement(spec,spec.entryX), shop:true
}));
