// Coordinates are metres west/south of the station. Local x increases to
// the right as a visitor enters, s increases into the shop. The facade,
// menu, navigation target, entry position and exit share this frame.
export const groceries = {
  sainsburys: {
    id: 'sainsburys', name: "Sainsbury's Local", address: '1–3 Exhibition Way',
    tag: 'CIVIC CENTRE · 2019 PLAN', note: 'Proposed layout · Fixtures estimated',
    representative: true, width: 30, depth: 19.65, height: 3.42,
    face: [78.4,421.5], rot: -Math.PI/2, entryX: -11.25, exitX: 13.72,
    entryS: 1.15, entryYaw: .48, entryPitch: -.034, origin: [6800,0],
    floor: 'granite', floorTint: 0xd5d0c8, wall: 0xf6f2e8, pace: 2.4
  },
  tesco: {
    id: 'tesco', name: 'Tesco Express', address: 'Unit 3, 20 Wembley Park Blvd',
    tag: 'BÉTON · MODERN STORE', note: 'Estimated sales floor · Post-2019',
    representative: true, width: 14.5, depth: 16, height: 3.66,
    face: [155.5,614.41], rot: Math.atan2(35.3,27.9), entryX: 4.12,
    entryS: 1.2, entryYaw: -.26, entryPitch: -.045, origin: [7000,0],
    floor: 'granite', floorTint: 0xe7e6e1, wall: 0xf4f5f2, pace: 2.4
  }
};

export function pavement(spec, localX) {
  const {face:[x,s],rot}=spec;
  return {x:x+localX*Math.cos(rot)+1.08*Math.sin(rot),
          s:s+localX*Math.sin(rot)-1.08*Math.cos(rot)};
}

export const groceryDoors=Object.values(groceries).map(spec=>({
  id:spec.id, label:spec.name, address:spec.address, radius:2.55,
  ...pavement(spec,spec.entryX), shop:true
}));

// Prevent walking into the diagonal ground floor at the outer edge of
// the wider pedestrian boulevard (OSM way 1007529390).
export function insideBeton(x,s){
  const {face,rot}=groceries.tesco;
  const dx=x-face[0],ds=s-face[1];
  const across=dx*Math.cos(rot)+ds*Math.sin(rot);
  const inward=ds*Math.cos(rot)-dx*Math.sin(rot);
  return across > -38.1 && across < 7.57 && inward > -.4 && inward < 31;
}
