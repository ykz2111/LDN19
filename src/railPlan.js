// One corridor coordinate for map labels, service patterns, platforms and cars.
export const JUB_STOPS = ['Wembley Park','Neasden','Dollis Hill','Willesden Green','Kilburn',
  'West Hampstead','Finchley Road','Swiss Cottage',"St John's Wood",'Baker Street'];
export const FINCHLEY = JUB_STOPS.indexOf('Finchley Road');
export const BAKER_INDEX = JUB_STOPS.length-1;
export const MET_STOPS = [JUB_STOPS[0], JUB_STOPS[FINCHLEY], JUB_STOPS[BAKER_INDEX]];
export const STATION_SPACING = 220;
export const stationS = index => index * STATION_SPACING;
export const service = met => met ? MET_STOPS : JUB_STOPS;
export function nextStop(index, met, back) {
  const stops = service(met);
  const position = stops.indexOf(JUB_STOPS[index]);
  if (position < 0) throw new RangeError('This service does not call here');
  const next = stops[position + (back ? -1 : 1)];
  return next ? JUB_STOPS.indexOf(next) : index;
}
// Compressed running times, excluding user-controlled dwells. 1 sec ≈ 30 sec.
const minutes = [0,2,4,6,8,10,12,14,16,18.5];
export function legSeconds(index, next, met) {
  const elapsed = met ? i => i === 0 ? 0 : i === FINCHLEY ? 9 : 14 : i => minutes[i];
  return 2 * Math.abs(elapsed(next) - elapsed(index));
}
export function platform(index, met, back) {
  if (index === BAKER_INDEX) return met ? (back ? 2 : 3) : (back ? 10 : 7);
  if (!index) return met ? (back ? 2 : 5) : (back ? 3 : 4);
  if (index === FINCHLEY) return met ? (back ? 1 : 4) : (back ? 2 : 3);
  return back ? 1 : 2;
}
export const islandX = back => back ? -6 : 6;
export const trackX = (met,back) => (back ? -1 : 1) * (met ? 10 : 2);

export const DOORS = [-7.5,-2.5,2.5,7.5];
export const DOOR_HALF = .72;
export const HALF_CAR = 9.7;
export const PITCH = 20;
export const PLATFORM_LENGTH = 170;
export const carOffset = (i,count) => (i-(count-1)/2)*PITCH;
export const WALLS = [ -HALF_CAR, ...DOORS.map(z => z+DOOR_HALF) ]
  .map((start,i) => [start, i===DOORS.length ? HALF_CAR : DOORS[i]-DOOR_HALF]);
