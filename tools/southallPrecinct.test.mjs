import { registerHooks } from 'node:module';
import assert from 'node:assert/strict';
import test from 'node:test';

// Route `three` to the vendored build, exactly like tools/precincts.test.mjs.
registerHooks({
  resolve(id, ctx, next) {
    return next(id === 'three' ? new URL('../vendor/three/three.module.min.js', import.meta.url).href : id, ctx);
  }
});

// Canvas 2D mock: every draw call is a no-op, measureText has a stable width.
const paint = new Proxy({ measureText: text => ({ width: String(text).length * 12 }) }, {
  get: (target, key) => target[key] ?? (() => {})
});
globalThis.document = { createElement: () => ({ getContext: () => paint }) };

const { buildPrecincts } = await import('../src/expansionPrecincts.js');
const { SOUTHALL_INDEX, stationExit } = await import('../src/railPlan.js');
const { destinations } = await import('../src/precinctPlan.js');

const PIN_EXPECT = [
  [0, -8], [-16, 18], [20, 46], [0, 62], [-18, 90], [2, 106]
];

// Walk every segment of a route polyline at a true 0.20 m spacing and require
// each sampled point (plus both endpoints) to be walkable.
function assertPolylineWalkable(place, path) {
  assert.ok(path.length >= 2, 'route must contain a start and end');
  for (let i = 1; i < path.length; i++) {
    const [u, v] = path[i - 1];
    const [a, b] = path[i];
    const len = Math.hypot(a - u, b - v);
    const steps = Math.max(1, Math.ceil(len / 0.2));
    for (let j = 0; j <= steps; j++) {
      const t = j / steps;
      const x = u + (a - u) * t;
      const s = v + (b - v) * t;
      assert.ok(place.walkable(x, s), `route sample (${x.toFixed(2)}, ${s.toFixed(2)}) crosses a solid`);
    }
  }
}

test('1 · Southall rail exit is wired to the southall precinct (SOUTHALL_INDEX 54)', () => {
  const exit = stationExit(SOUTHALL_INDEX);
  assert.ok(exit, 'Southall must have a station exit record');
  assert.equal(exit.precinct, 'southall');
  assert.equal(exit.exitAction, 'Exit to Southall');
});

test('2 · landing and all six southall pins are walkable and route at 0.20 m sampling', () => {
  const zones = buildPrecincts();
  const place = zones.show('southall');
  assert.equal(zones.world.children.length, 1);

  assert.ok(place.walkable(0, -8), 'station landing must be walkable');
  const pins = destinations.filter(p => p.precinct === 'southall');
  assert.equal(pins.length, 6, 'six directory pins are defined');

  pins.forEach((pin, i) => {
    assert.deepEqual([pin.x, pin.s], PIN_EXPECT[i], `pin ${pin.id} coordinates match the contract`);
    assert.ok(place.walkable(pin.x, pin.s), `${pin.name} (${pin.x},${pin.s}) must be walkable`);
    const path = place.route(0, -8, pin.x, pin.s);
    assert.ok(path.length, `${pin.name} is disconnected from the station landing`);
    assert.deepEqual(path.at(-1), [pin.x, pin.s], 'route ends on the exact pin');
    assertPolylineWalkable(place, path);
  });

  zones.show(null);
  assert.equal(zones.world.children.length, 0);
});

test('3 · rain/audio zones: station hall and bazaar covered, street and green open', () => {
  const zones = buildPrecincts();
  const place = zones.show('southall');

  assert.equal(place.zone(0, -8), 'station', 'booking hall landing is under station cover');
  assert.equal(place.zone(20, 46), 'hall', 'Himalaya Palace bazaar is hall cover');
  assert.equal(place.zone(0, 62), 'street', 'high-street pin is open street');
  assert.equal(place.zone(-18, 90), 'street', 'Manor House Green is open outdoor ground');
  // The contracted bus-shelter roof region is registered as station cover.
  assert.equal(place.zone(-16, 18), 'station');

  zones.show(null);
});

test('4 · parapets, bus, palace walls and manor block; entrance and gateline stay open', () => {
  const zones = buildPrecincts();
  const place = zones.show('southall');

  // --- Blocked: GWML bridge parapets and sunken cutting spans --------------
  for (const [x, s, label] of [
    [-28, -4, 'west street parapet'],
    [-28, -9, 'west sunken cutting'],
    [34.5, -4, 'east street parapet'],
    [34.5, -9, 'east sunken cutting']
  ]) {
    assert.equal(place.walkable(x, s), false, `${label} must block walking`);
  }

  // --- Blocked: Bus 482 body at its x=-26, s=18 stand ---------------------
  assert.equal(place.walkable(-26, 18), false, 'double-decker bus body blocks its stand');

  // --- Blocked: Himalaya Palace perimeter walls (west door stays open) ------
  for (const [x, s, label] of [
    [12, 38.4, 'west wall south of entrance'],
    [12, 53.6, 'west wall north of entrance'],
    [25, 34.2, 'south wall'],
    [25, 57.8, 'north wall'],
    [37.8, 46, 'east wall']
  ]) {
    assert.equal(place.walkable(x, s), false, `${label} must block`);
  }

  // --- Blocked: Tudor Manor House footprint and Crossrail compound ---------
  assert.equal(place.walkable(-35, 92), false, 'Manor House is an exterior-only solid');
  assert.equal(place.walkable(20.5, -7), false, 'Crossrail works compound is fenced off');

  // --- Open: palace west entrance, bazaar promenade and station gateline --
  for (const [x, s, label] of [
    [12, 46, 'Himalaya west doorway'],
    [13.6, 46, 'bazaar threshold'],
    [20, 46, 'bazaar pin / central promenade'],
    [0, -5.2, 'central gateline lane'],
    [0, -1, 'station entrance gap'],
    [0, -8, 'station landing'],
    [-16, 18, 'bus pin pavement'],
    [-18, 90, 'green pin'],
    [2, 106, 'Broadway pin']
  ]) {
    assert.ok(place.walkable(x, s), `${label} must stay walkable`);
  }
  // Gateline bank centres are solid while the central lane is clear.
  assert.equal(place.walkable(-4.35, -5.2), false, 'west gateline bank blocks');
  assert.equal(place.walkable(4.35, -5.2), false, 'east gateline bank blocks');

  // The palace doorway and station aisle each route through, not just stand open.
  assert.ok(place.route(0, -8, 20, 46).length, 'route through station and palace door');
  assert.ok(place.route(0, -8, -16, 18).length, 'route to the bus stand');

  zones.show(null);
});

test('5 · repeated show/null cycles dispose every texture and InstancedMesh batch', () => {
  const zones = buildPrecincts();

  for (let cycle = 0; cycle < 2; cycle++) {
    const place = zones.show('southall');
    assert.ok(place, 'southall builds on cycle ' + cycle);
    assert.equal(zones.world.children.length, 1);

    const maps = new Set();
    let instanced = 0;
    zones.world.traverse(o => {
      if (o.material?.map) maps.add(o.material.map);
      if (o.isInstancedMesh) instanced++;
    });
    assert.ok(maps.size > 0, 'sign/canvas textures are present');
    assert.ok(instanced > 0, 'instanced geometry batches are present');

    let disposedMaps = 0;
    let disposedInst = 0;
    for (const map of maps) map.addEventListener('dispose', () => disposedMaps++);
    zones.world.traverse(o => {
      if (o.isInstancedMesh) o.addEventListener('dispose', () => disposedInst++);
    });

    zones.show(null);
    assert.equal(zones.world.children.length, 0, 'precinct group removed from the world');
    assert.equal(disposedMaps, maps.size, 'every canvas texture is disposed');
    assert.equal(disposedInst, instanced, 'every InstancedMesh batch is disposed');
  }

  // A final clean build leaves exactly one live group, then null clears it.
  zones.show('southall');
  assert.equal(zones.world.children.length, 1);
  zones.show(null);
  assert.equal(zones.world.children.length, 0);
});
