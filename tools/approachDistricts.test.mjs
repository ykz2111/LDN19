import test from 'node:test';
import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
import fs from 'node:fs';

registerHooks({
  resolve(id, context, next) {
    return next(id === 'three' ? new URL('../vendor/three/three.module.min.js', import.meta.url).href : id, context);
  }
});
const ctx = new Proxy({ measureText: () => ({ width: 50 }), createLinearGradient: () => ({ addColorStop() {} }), createRadialGradient: () => ({ addColorStop() {} }) },
  { get: (o, k) => o[k] ?? (() => {}) });
globalThis.window = { matchMedia: () => ({ matches: false }) };
globalThis.document = { createElement: () => ({ width: 0, height: 0, getContext: () => ctx }), createElementNS: () => ({}) };

const THREE = await import('three');
const {
  APPROACH_SOURCES, APPROACH_SOURCE_IDS, APPROACH_BUILDINGS, APPROACH_PATHS,
  APPROACH_STOPS, APPROACH_ENTRANCES, RIVER_DOORS, approachSourceIdsUsed,
  approachBuildingAt, insidePolygon
} = await import('../src/approachPlan.js');
const thames = await import('../src/thamesPlan.js');
const { PUBLIC_ROOMS } = await import('../src/publicAccessPlan.js');
const { DOORS, Interiors } = await import('../src/interiors.js');
const { buildPublicRoom } = await import('../src/publicRooms.js');

const material = new THREE.MeshStandardMaterial();
const surfaces = { materials: new Proxy({}, { get: () => material }) };
const doc = fs.readFileSync(new URL('../docs/LONDON_REFERENCE_PACK.md', import.meta.url), 'utf8');

function manager() {
  const i = new Interiors(new THREE.Scene(), surfaces);
  i.showRoom = room => { room.group.visible = true; i.elapsed = 0; };
  return i;
}

test('the reference pack records every runtime source with date, 2019 status, confidence and reuse limits', () => {
  assert.deepEqual(Object.keys(APPROACH_SOURCES).sort(), APPROACH_SOURCE_IDS.slice().sort());
  for (const id of APPROACH_SOURCE_IDS) {
    const r = APPROACH_SOURCES[id];
    assert.ok(r.title && r.url && r.date && r.reuse, `missing fields: ${id}`);
    assert.ok(['yes', 'partial', 'no'].includes(r.proves2019), `bad 2019 status: ${id}`);
    assert.ok(r.supports && r.confidence, `missing support/confidence: ${id}`);
    assert.ok(doc.includes('`' + id + '`'), `reference pack does not list ${id}`);
  }
  for (const id of approachSourceIdsUsed()) assert.ok(APPROACH_SOURCES[id], `unknown runtime source ${id}`);
  assert.match(doc, /not proof of 2019 tenancy or layout/i);
  assert.match(doc, /2021 Canada Water|21\/AP\/2655/);
  assert.match(doc, /Canary Wharf art|arts & culture estate map/i);
  assert.match(doc, /Canada Water Library/);
  assert.match(doc, /OVO/);
  assert.match(doc, /LDO/);
});

test('post-2019 masterplan records are never used as 2019 built fabric', () => {
  for (const id of ['cw-masterplan', 'cw-181604-2020', 'cw-dockside-2021', 'tfl-elizabeth-bond-2022']) {
    assert.equal(APPROACH_SOURCES[id].proves2019, 'no', id);
  }
  for (const b of APPROACH_BUILDINGS) {
    for (const id of b.sources) assert.ok(!['cw-masterplan', 'cw-181604-2020', 'cw-dockside-2021'].includes(id), `${b.id} cites ${id}`);
  }
  const bond = APPROACH_ENTRANCES.bond;
  assert.equal(bond.open.length, 6, 'Bond Street has six 2019 Underground entrances recorded');
  assert.equal(bond.excluded.length, 2, 'two 2022 Elizabeth line entrances are recorded but excluded');
  assert.ok(bond.excluded.every(e => /Elizabeth line/.test(e.note)));
});

test('supported buildings and destinations stay on the walkable plan', () => {
  assert.ok(APPROACH_BUILDINGS.length >= 8);
  for (const b of APPROACH_BUILDINGS) {
    if (b.polygon) {
      assert.ok(b.polygon.length >= 3 && b.height > 3, b.id);
      const area = Math.abs(b.polygon.reduce((sum, [e, n], i) => {
        const [e2, n2] = b.polygon[(i + 1) % b.polygon.length];
        return sum + e * n2 - e2 * n;
      }, 0)) / 2;
      assert.ok(area > 40, `${b.id} footprint too small`);
    }
    if (b.corridor) assert.ok(b.corridor.length === 2 && b.width > 2, b.id);
  }
  for (const stop of APPROACH_STOPS) {
    const p = thames.point(stop.at);
    assert.equal(thames.floor(p.x, p.s), 5, `${stop.id} not on walkable floor`);
    assert.equal(approachBuildingAt(stop.at[0], stop.at[1]), null, `${stop.id} inside a building`);
    assert.ok(insidePolygon(stop.at[0], stop.at[1], [[stop.at[0] - 1, stop.at[1] - 1], [stop.at[0] + 1, stop.at[1] - 1], [stop.at[0] + 1, stop.at[1] + 1], [stop.at[0] - 1, stop.at[1] + 1]]));
  }
  for (const path of APPROACH_PATHS) {
    assert.ok(path.points.length >= 2 && path.width >= 2, path.id);
    for (let i = 1; i < path.points.length; i++) {
      const [ae, an] = path.points[i - 1], [be, bn] = path.points[i];
      const steps = Math.ceil(Math.hypot(be - ae, bn - an) / 1.5);
      for (let j = 0; j <= steps; j++) {
        const e = ae + (be - ae) * j / steps, n = an + (bn - an) * j / steps;
        const p = thames.point([e, n]);
        assert.equal(thames.floor(p.x, p.s), 5, `${path.id} gap at ${e},${n}`);
        assert.equal(approachBuildingAt(e, n), null, `${path.id} crosses a building at ${e},${n}`);
      }
    }
  }
  for (const [key, group] of Object.entries(APPROACH_ENTRANCES)) {
    for (const ent of group.open) {
      if (ent.integrated) continue;
      const p = thames.point(ent.at);
      assert.equal(thames.floor(p.x, p.s), 5, `${key} entrance ${ent.id} not walkable`);
    }
  }
});

test('public interiors open from their street doors, keep the lift route and return cleanly', () => {
  for (const door of RIVER_DOORS) {
    const match = DOORS.find(d => d.id === door.id);
    assert.ok(match, `missing door ${door.id}`);
    assert.equal(match.river, true);
    const spec = PUBLIC_ROOMS[door.id];
    assert.ok(spec, `missing room ${door.id}`);
    assert.equal(spec.representative, true);
    const street = thames.point(door.at);
    assert.equal(thames.floor(street.x, street.s), 5, `door ${door.id} not on street floor`);
    assert.equal(match.x, street.x); assert.equal(match.s, street.s);
    const i = manager();
    i.enter(door.id, match.x, match.s, 0);
    const pose = { ...i.streetPose };
    assert.equal(i.activeId, door.id);
    const room = buildPublicRoom(door.id, surfaces, spec);
    for (let s = 1.1; s <= Math.min(spec.depth - 2, 12); s += .5) {
      const at = Object.assign(Object.create(i), { active: room, floorY: 0 });
      assert.ok(at.walkable(0, s), `${door.id} aisle blocked at ${s}`);
    }
    if (spec.lift) {
      const up = i.nearLift;
      assert.ok(up?.target && PUBLIC_ROOMS[up.target], `${door.id} has no lift target`);
      i.takeLift(up);
      assert.equal(i.activeId, up.target);
      const back = i.nearLift;
      assert.ok(back?.target === door.id, `${door.id} lift cannot return`);
      i.takeLift(back);
      assert.equal(i.activeId, door.id);
    }
    assert.deepEqual(i.leave(), pose);
  }
});
