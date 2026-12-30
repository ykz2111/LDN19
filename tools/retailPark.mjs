import assert from 'node:assert/strict';
import { stepWalker } from '../src/physics.js';
import { groundAt, RETAIL_PARK_Y } from '../src/coords.js';
import {
  MCD, SHED_WALLS, CARPARK, DRIVE_LANE, RETAIL_PARK_DOORS, PARKED_CARS, DRIVE_CARS,
  retailParkBays, retailParkWalk, inRetailPark, retailParkPlace
} from '../src/retailParkPlan.js';

const blockedByWall = (x, s, walls) =>
  walls.some(([x0, x1, s0, s1]) => x > x0 && x < x1 && s > s0 && s < s1);

const walls = [
  ...SHED_WALLS,
  [MCD.x0, MCD.x1, MCD.s0, MCD.s1],
  ...PARKED_CARS.map(({ x, s, yaw }) => {
    const alongS = Math.abs(Math.cos(yaw)) > 0.5;
    const hx = alongS ? 1.08 : 2.42, hs = alongS ? 2.42 : 1.08;
    return [x - hx, x + hx, s - hs, s + hs];
  }),
  ...DRIVE_CARS.map(({ x, s, yaw }) => {
    const alongS = Math.abs(Math.cos(yaw)) > 0.5;
    const hx = alongS ? 1.08 : 2.42, hs = alongS ? 2.42 : 1.08;
    return [x - hx, x + hx, s - hs, s + hs];
  })
];

// The point itself is also the street return after a visit by fast travel.
for (const door of RETAIL_PARK_DOORS) {
  assert(retailParkWalk(door.x,door.s), `${door.id} returns outside the walkable pavement`);
  assert(!blockedByWall(door.x,door.s,walls), `${door.id} returns inside the building`);
  assert(retailParkWalk(door.x, door.s - 0.9), `${door.id} doorstep must be walkable`);
  assert(!blockedByWall(door.x, door.s - 0.9, SHED_WALLS.concat([[MCD.x0, MCD.x1, MCD.s0, MCD.s1]])),
    `${door.id} doorstep is inside a wall`);
}

// Walk from Olympic Way into the car park and to both shop doors.
const route = [
  [19.5, 215], [20, 200], [20, 164], [60, 163.6],
  [95.8, 163.5], [100.4, 157.0], [100.4, 145], [100.4, 135.4], [100.5, 127],
  [106, 121], [117.5, 124.6]
];
for (const [x, s] of route) {
  assert(retailParkWalk(x, s), `Route waypoint (${x}, ${s}) must be walkable`);
  assert(!blockedByWall(x, s, walls), `Route waypoint (${x}, ${s}) is blocked`);
  assert(Math.abs(groundAt(x, s) - RETAIL_PARK_Y) < 0.05, `Platform level expected at (${x}, ${s})`);
}
const body = { x: route[0][0], s: route[0][1], y: 0, v: 0, vx: 0, vs: 0 };
for (const [tx, ts] of route.slice(1)) {
  let frames = 0;
  while (Math.hypot(body.x - tx, body.s - ts) > 0.25) {
    const dx = tx - body.x, ds = ts - body.s, k = 2.2 / Math.hypot(dx, ds);
    stepWalker(body, 1 / 60, k * dx, k * ds, 0,
      (x, s) => retailParkWalk(x, s) && !blockedByWall(x, s, walls), groundAt);
    assert(++frames < 4000, `Stuck walking to ${[tx, ts]} at ${[body.x, body.s]}`);
  }
}

// Bays stay inside the parking field and clear of walkable-free setbacks.
for (const bay of retailParkBays()) {
  const cx = (bay.x0 + bay.x1) / 2, cs = (bay.s0 + bay.s1) / 2;
  assert(retailParkWalk(cx, cs), `Bay centre (${cx}, ${cs}) outside the parking field`);
  assert(!blockedByWall(cx, cs, walls), `Bay centre (${cx}, ${cs}) blocked by a car or wall`);
  assert(cx > CARPARK.lot.x0 && cx < CARPARK.lot.x1, 'Bay outside lot extents');
}

// Parked cars sit in standard bays only and never in accessible or parent bays.
assert(PARKED_CARS.every(c => inRetailPark(c.x, c.s) && retailParkWalk(c.x, c.s)));
assert(retailParkPlace(95.8, 163.5) === 'Lidl');
assert(retailParkPlace(117.5, 124.6) === "McDonald's");
assert(retailParkPlace(60, 165) === 'JD Sports');
assert(retailParkPlace(38.85, 163.5) === 'Currys PC World');
assert(retailParkPlace(60, 140) === 'Customer car park');

// Drive-thru lane links the apron to the west lane without crossing the building.
for (const [x, s] of [[105, 156.5], [128.9, 156.5], [128.9, 130], [128.9, 124.5], [112, 124]]) {
  assert(retailParkWalk(x, s), `Drive-thru (${x}, ${s}) walkable`);
  assert(!blockedByWall(x, s, [[MCD.x0, MCD.x1, MCD.s0, MCD.s1]]), `Drive-thru (${x}, ${s}) in building`);
}

console.log('Stadium Retail Park plan checks passed:', RETAIL_PARK_DOORS.length, 'doors,',
  retailParkBays().length, 'bays,', PARKED_CARS.length, 'parked cars.');
