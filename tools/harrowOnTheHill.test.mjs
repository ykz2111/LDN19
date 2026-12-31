import { registerHooks } from 'node:module';
import assert from 'node:assert/strict';
import test from 'node:test';

// Resolve `three` to the vendored build, exactly like tools/precincts.test.mjs.
registerHooks({ resolve(id, ctx, next) {
  return next(id === 'three' ? new URL('../vendor/three/three.module.min.js', import.meta.url).href : id, ctx);
}});

// Canvas 2D mock: every draw call is a no-op, measureText has deterministic
// width so fitText's shrink loop terminates. Real Three buffers, plans,
// collision, kit flush and disposal events are exercised.
const paint = new Proxy({ measureText: text => ({ width: String(text).length * 12 }) }, {
  get: (target, key) => target[key] ?? (() => {})
});
globalThis.document = { createElement: () => ({ getContext: () => paint }) };

const { buildPrecincts } = await import('../src/expansionPrecincts.js');
const { stationExit, HARROW_INDEX } = await import('../src/railPlan.js');
const { destinations } = await import('../src/precinctPlan.js');

const HARROW_PINS = destinations.filter(p => p.precinct === 'harrow');
const LANDING = [0, -8];

function showHarrow() {
  const zones = buildPrecincts();
  const place = zones.show('harrow');
  assert.ok(place, 'harrow precinct builds');
  return { zones, place };
}

// ---------------------------------------------------------------------------
// Check 1 — rail wiring: HARROW_INDEX exits into the harrow precinct.
// ---------------------------------------------------------------------------
test('Harrow-on-the-Hill station exit is wired to the harrow precinct', () => {
  assert.equal(HARROW_INDEX, 20);
  assert.equal(stationExit(HARROW_INDEX)?.precinct, 'harrow');
  assert.equal(HARROW_PINS.length, 5, 'five directory pins are defined');
  for (const pin of HARROW_PINS) {
    assert.equal(pin.stop, HARROW_INDEX);
    assert.equal(stationExit(pin.stop)?.precinct, 'harrow');
  }
});

// ---------------------------------------------------------------------------
// Check 2 — landing + every pin walkable and reachable, sampling the route
// polyline at <= 0.20 m.
// ---------------------------------------------------------------------------
test('landing and all five harrow pins route over fully walkable segments', () => {
  const { zones, place } = showHarrow();
  const [lx, ls] = place.landing;
  assert.deepEqual([lx, ls], LANDING);
  assert.ok(place.walkable(lx, ls), 'station landing is walkable');

  for (const pin of HARROW_PINS) {
    assert.ok(place.walkable(pin.x, pin.s), `${pin.id} ${pin.name} is walkable`);
    const path = place.route(lx, ls, pin.x, pin.s);
    assert.ok(Array.isArray(path) && path.length >= 2, `${pin.id} has a route`);
    assert.deepEqual(path.at(-1), [pin.x, pin.s], `${pin.id} route ends on the pin`);

    // Sample every segment at a fixed 0.20 m spacing.
    for (let i = 1; i < path.length; i++) {
      const [u, v] = path[i - 1], [a, b] = path[i];
      const length = Math.hypot(a - u, b - v);
      const steps = Math.max(1, Math.ceil(length / 0.2));
      for (let j = 0; j <= steps; j++) {
        const t = j / steps;
        const x = u + (a - u) * t, s = v + (b - v) * t;
        assert.ok(place.walkable(x, s), `${pin.id} route crosses a solid at ${x.toFixed(2)},${s.toFixed(2)}`);
      }
    }
  }

  // The spec's clear central walking lane from the landing to College Road
  // and on through the precinct to the atrium must stay open.
  for (let s = -8; s <= 90; s += 0.2) {
    for (const x of [-2.2, 0, 2.2]) {
      assert.ok(place.walkable(x, s), `central lane blocked at ${x},${s.toFixed(1)}`);
    }
  }
  zones.show(null);
});

// ---------------------------------------------------------------------------
// Check 3 — rain / audio cover zones vs the open pedestrian street.
// ---------------------------------------------------------------------------
test('indoor cover zones match the contract and St Anns Road stays outdoor', () => {
  const { zones, place } = showHarrow();
  assert.equal(place.zone(0, -8), 'station', 'booking hall is station cover');
  assert.equal(place.zone(-24, 18), 'station', 'bus station canopy is station cover');
  assert.equal(place.zone(0, 88), 'hall', 'atrium is hall cover');
  assert.equal(place.zone(0, 56), 'street', 'St Anns Road is open street');
  // Forecourt between the hall door and the road is also outdoor street.
  assert.equal(place.zone(0, 4), 'street');
  zones.show(null);
});

// ---------------------------------------------------------------------------
// Check 4 — key solids block walkers while the entrances stay open.
// ---------------------------------------------------------------------------
test('bus stands, statue, shopfronts and atrium perimeter block; doors stay open', () => {
  const { zones, place } = showHarrow();

  // Entrances / circulation are open.
  assert.ok(place.walkable(0, -8), 'landing open');
  assert.ok(place.walkable(0, -2), 'booking hall doorway open');
  assert.ok(place.walkable(0, -5.7), 'central gateline lane open');
  assert.ok(place.walkable(-24, 18), 'bus station pin / aisle open');
  assert.ok(place.walkable(0, 56), 'statue-side promenade open');
  assert.ok(place.walkable(0, 76), 'shopping centre portal open');
  assert.ok(place.walkable(0, 88), 'atrium pin open');

  // Bus stand footprints (double-decker AABBs) block, canopy columns too.
  assert.ok(!place.walkable(-28, 12), 'route 182 bus stand blocks');
  assert.ok(!place.walkable(-28, 24), 'route 140 bus stand blocks');
  assert.ok(!place.walkable(-15.7, 11.6), 'canopy column blocks');

  // Katie's Statue granite plinth blocks; the pin beside it stays clear.
  assert.ok(!place.walkable(4.2, 56), 'statue plinth blocks');

  // Octagonal kiosk blocks but leaves the central spine open.
  assert.ok(!place.walkable(-5.6, 46), 'flower kiosk blocks');
  assert.ok(place.walkable(0, 46), 'spine beside kiosk open');

  // Victorian/Edwardian retail parade walls block, promenade stays open.
  assert.ok(!place.walkable(-25, 54), 'west parade shopfront wall blocks');
  assert.ok(!place.walkable(25, 54), 'east parade shopfront wall blocks');
  assert.ok(place.walkable(0, 54), 'promenade between parades open');

  // Atrium perimeter shop blocks block; portal and central loop stay open.
  assert.ok(!place.walkable(-22, 88), 'west atrium shops block');
  assert.ok(!place.walkable(22, 88), 'east atrium shops block');
  assert.ok(!place.walkable(0, 106), 'south atrium shops block');
  assert.ok(place.walkable(0, 80), 'atrium entrance aisle open');
  assert.ok(place.walkable(0, 96), 'central atrium loop open');

  // Booking hall side furniture blocks but never the central lane.
  assert.ok(!place.walkable(3.2, -5.7), 'ticket gate pod blocks');
  assert.ok(!place.walkable(10.6, -12), 'staffed booth blocks');
  assert.ok(!place.walkable(-8.4, 1.4), 'step-free works hoarding blocks');

  // Every pin still has a route despite those obstacles.
  for (const pin of HARROW_PINS) {
    assert.ok(place.route(0, -8, pin.x, pin.s).length >= 2, `route to ${pin.id}`);
  }
  zones.show(null);
});

// ---------------------------------------------------------------------------
// Check 5 — repeated show/hide disposes every texture and InstancedMesh batch
// and leaves an empty world (no module-level cached GPU resources).
// ---------------------------------------------------------------------------
test('repeated visits dispose all signs, textures and instanced batches', () => {
  const zones = buildPrecincts();

  for (let cycle = 0; cycle < 2; cycle++) {
    const place = zones.show('harrow');
    assert.equal(zones.world.children.length, 1);

    const maps = new Set();
    let instanced = 0;
    place.group.traverse(obj => {
      if (obj.isInstancedMesh) instanced++;
      const mat = obj.material;
      if (mat) {
        if (Array.isArray(mat)) mat.forEach(m => m.map && maps.add(m.map));
        else if (mat.map) maps.add(mat.map);
      }
    });
    assert.ok(instanced > 0, 'expected instanced geometry batches');
    assert.ok(maps.size > 0, 'expected canvas sign textures');

    let mapsDisposed = 0, batchesDisposed = 0;
    for (const map of maps) map.addEventListener('dispose', () => mapsDisposed++);
    place.group.traverse(obj => {
      if (obj.isInstancedMesh) obj.addEventListener('dispose', () => batchesDisposed++);
    });

    zones.show(null);
    assert.equal(zones.world.children.length, 0, 'world emptied after hide');
    assert.equal(mapsDisposed, maps.size, `all ${maps.size} textures disposed on cycle ${cycle}`);
    assert.equal(batchesDisposed, instanced, `all ${instanced} batches disposed on cycle ${cycle}`);
  }

  // A fresh build after disposal still routes (nothing shared was destroyed).
  const again = zones.show('harrow');
  for (const pin of HARROW_PINS) {
    assert.ok(again.route(0, -8, pin.x, pin.s).length >= 2, `post-dispose route ${pin.id}`);
  }
  zones.show(null);
  assert.equal(zones.world.children.length, 0);
});
