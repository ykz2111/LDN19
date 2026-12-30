import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { registerHooks } from 'node:module';

registerHooks({
  resolve(id, ctx, next) {
    return next(id === 'three' ? new URL('../vendor/three/three.module.min.js', import.meta.url).href : id, ctx);
  }
});

const {
  JUB_STOPS, MET_STOPS, WEMBLEY_INDEX, FINCHLEY, BAKER_INDEX, BOND_INDEX,
  GREEN_PARK_INDEX, WESTMINSTER_INDEX, WATERLOO_INDEX, SOUTHWARK_INDEX,
  LONDON_BRIDGE_INDEX, BERMONDSEY_INDEX, CANADA_WATER_INDEX,
  CANARY_WHARF_INDEX, NORTH_GREENWICH_INDEX, JLE_START,
  serviceTerminus, serviceIndices, serviceContains, isInterchange, isJleStation,
  directionLabel, stationExit, nextStop, legSeconds, platform, stationS,
  DOORS, DOOR_HALF, WALLS, HALF_CAR, PLATFORM_LENGTH, carOffset
} = await import('../src/railPlan.js');
const { announcement, announcementCaption } = await import('../src/announcements.js');
const { InterchangeRun } = await import('../src/interchange.js');
const { TubeLife, BUSKERS, CONVERSATIONS, POEMS, TRIVIA, platformTicker } = await import('../src/tubeLife.js');
const { MUSIC_CHANNELS } = await import('../src/tubeAudio.js');
const { TUBE_CAMPAIGNS, DIGITAL_BILLBOARDS } = await import('../src/tubeAds.js');

// 1. Exact TfL Jubilee Line station order (20 stops: Wembley Park → North Greenwich)
assert.deepEqual(JUB_STOPS, [
  'Wembley Park', 'Neasden', 'Dollis Hill', 'Willesden Green', 'Kilburn',
  'West Hampstead', 'Finchley Road', 'Swiss Cottage', "St John's Wood", 'Baker Street',
  'Bond Street', 'Green Park', 'Westminster', 'Waterloo', 'Southwark',
  'London Bridge', 'Bermondsey', 'Canada Water', 'Canary Wharf', 'North Greenwich'
]);
assert.deepEqual(MET_STOPS, ['Wembley Park', 'Finchley Road', 'Baker Street']);

// 2. Service endpoints are decoupled from JUB_STOPS.length - 1
assert.equal(WEMBLEY_INDEX, 0);
assert.equal(FINCHLEY, 6);
assert.equal(BAKER_INDEX, 9);
assert.equal(NORTH_GREENWICH_INDEX, 19);
assert.equal(serviceTerminus(true, false), BAKER_INDEX);
assert.equal(serviceTerminus(true, true), WEMBLEY_INDEX);
assert.equal(serviceTerminus(false, false), NORTH_GREENWICH_INDEX);
assert.equal(serviceTerminus(false, true), WEMBLEY_INDEX);
assert.deepEqual(serviceIndices(true), [0, 6, 9]);
assert.equal(serviceIndices(false).length, 20);
assert.equal(isInterchange(WEMBLEY_INDEX), true);
assert.equal(isInterchange(FINCHLEY), true);
assert.equal(isInterchange(BAKER_INDEX), true);
for (let i = BOND_INDEX; i <= NORTH_GREENWICH_INDEX; i++) {
  assert.equal(isInterchange(i), false);
  assert.equal(serviceContains(i, true), false);
  assert.equal(serviceContains(i, false), true);
  assert.throws(() => nextStop(i, true, false), RangeError);
}

// 3. Running times preserve Wembley↔Baker durations and extend cleanly to North Greenwich
const dur = (route, met) => route.slice(1).reduce((t, n, i) => t + legSeconds(route[i], n, met), 0);
assert.equal(dur([0, 6, 9], true), 28);
assert.equal(dur([9, 6, 0], true), 28);
assert.equal(dur([0, 1, 2, 3, 4, 5, 6, 7, 8, 9], false), 37);
assert.equal(dur([9, 8, 7, 6, 5, 4, 3, 2, 1, 0], false), 37);
assert.equal(dur(serviceIndices(false), false), 77);
assert.equal(dur([...serviceIndices(false)].reverse(), false), 77);

// 4. Platform numbering, directions, JLE flags & playable station exits
assert.equal(platform(BAKER_INDEX, true, false), 3);
assert.equal(platform(BAKER_INDEX, false, false), 7);
assert.equal(platform(BAKER_INDEX, false, true), 10);
// At Westminster the eastbound Jubilee platform is 3, not 4 like London Bridge.
assert.equal(platform(WESTMINSTER_INDEX, false, false), 3);
assert.equal(platform(WESTMINSTER_INDEX, false, true), 4);
assert.equal(platform(WATERLOO_INDEX, false, false), 6);
assert.equal(platform(SOUTHWARK_INDEX, false, true), 1);
assert.match(stationExit(WATERLOO_INDEX).interchangeLine, /Waterloo & City/);
assert.match(stationExit(SOUTHWARK_INDEX).exitLabel, /Blackfriars Road/);
assert.equal(platform(NORTH_GREENWICH_INDEX, false, true), 1);
assert.equal(platform(NORTH_GREENWICH_INDEX, false, false), 3);
assert.equal(directionLabel(BAKER_INDEX, false, false), 'Southbound');
assert.equal(directionLabel(WESTMINSTER_INDEX, false, false), 'Eastbound');
assert.equal(directionLabel(NORTH_GREENWICH_INDEX, false, true), 'Westbound');
assert.equal(isJleStation(GREEN_PARK_INDEX, false), false);
assert.equal(isJleStation(WESTMINSTER_INDEX, false), true);
assert.equal(isJleStation(NORTH_GREENWICH_INDEX, false), true);
assert.equal(isJleStation(BAKER_INDEX, true), false);

for (const idx of [
  WEMBLEY_INDEX, BAKER_INDEX, WESTMINSTER_INDEX, WATERLOO_INDEX,
  SOUTHWARK_INDEX, LONDON_BRIDGE_INDEX, CANARY_WHARF_INDEX, NORTH_GREENWICH_INDEX
]) {
  assert.ok(stationExit(idx), `Expected playable exit at ${JUB_STOPS[idx]}`);
}
assert.equal(stationExit(FINCHLEY), null);
for(const idx of [BOND_INDEX,GREEN_PARK_INDEX,BERMONDSEY_INDEX,CANADA_WATER_INDEX]){
  const exit=stationExit(idx);
  assert.ok(exit?.escalator && exit.exitAction && exit.exitLabel,JUB_STOPS[idx]);
}

// 5. Announcements routing + every clip file exists on disk
const audioDir = path.resolve(fileURLToPath(new URL('../assets/audio/tube', import.meta.url)));
const referencedClips = new Set(['doors', 'gap']);
for (const met of [false, true]) {
  for (const stop of serviceIndices(met)) {
    for (const arriving of [false, true]) {
      const clips = announcement(met, stop, arriving);
      assert.ok(clips.length >= 1, `Missing announcement for met=${met} stop=${stop} arr=${arriving}`);
      assert.ok(announcementCaption(met, stop, arriving).includes(JUB_STOPS[stop]));
      for (const clip of clips) referencedClips.add(clip);
    }
  }
}
for (const exchange of CONVERSATIONS) {
  assert.ok(exchange.lines.length >= 2);
  for (const line of exchange.lines) assert.ok(fs.existsSync(new URL('../' + line.clip, import.meta.url)), line.clip);
}
for (const clip of referencedClips) {
  const full = path.join(audioDir, clip + '.mp3');
  assert.ok(fs.existsSync(full), `Missing audio clip on disk: ${full}`);
  assert.ok(fs.statSync(full).size > 1000, `Audio clip unexpectedly tiny: ${full}`);
}

// 6. Interchange challenge preserved on Wembley Park ↔ Baker Street even with continuous southbound Jubilee
{
  const run = new InterchangeRun();
  const fake = { stop: WEMBLEY_INDEX, met: true, back: false, mode: 'platform' };
  run.start(fake);
  assert.equal(run.active, true);
  assert.equal(run.goal, BAKER_INDEX);
  run.board(fake);
  fake.stop = FINCHLEY; fake.mode = 'arrived';
  assert.equal(run.shouldAlight(fake), true);
  fake.mode = 'platform'; fake.met = false;
  run.board(fake);
  assert.equal(run.changed, true);
  fake.stop = BAKER_INDEX; fake.mode = 'arrived';
  assert.equal(run.shouldAlight(fake), true);
  // Riding past Baker Street onto Bond Street fails cleanly
  const runPast = new InterchangeRun();
  runPast.start({ stop: WEMBLEY_INDEX, met: true, back: false });
  runPast.board({ stop: WEMBLEY_INDEX, met: true, back: false });
  runPast.board({ stop: FINCHLEY, met: false, back: false });
  runPast.board({ stop: BAKER_INDEX, met: false, back: false });
  assert.equal(runPast.active, false);
  assert.match(runPast.result, /rode past Baker Street/);
  // Alighting at Baker Street wins!
  fake.mode = 'platform';
  run.alight(fake);
  assert.equal(run.active, false);
  assert.match(run.result, /Complete/);
}

// 7. TubeLife: buskers, conversations, trivia, poems, ads & music channels
{
  const life = new TubeLife();
  assert.ok(Object.keys(BUSKERS).length >= 8);
  assert.ok(CONVERSATIONS.length >= 10);
  assert.ok(CONVERSATIONS.some(c => c.zone === 'train'));
  for (const stop of [WEMBLEY_INDEX, FINCHLEY, BAKER_INDEX, WESTMINSTER_INDEX, LONDON_BRIDGE_INDEX, CANARY_WHARF_INDEX, NORTH_GREENWICH_INDEX]) {
    assert.ok(CONVERSATIONS.some(c => c.zone === 'platform' && c.stops?.includes(stop)), `Missing local voices at ${JUB_STOPS[stop]}`);
    assert.equal(new TubeLife().pickConversation(stop, 'ride').zone, 'train');
  }
  assert.ok(POEMS.length >= 4);
  assert.ok(TRIVIA.length >= 8);
  assert.ok(TUBE_CAMPAIGNS.length >= 10);
  assert.ok(DIGITAL_BILLBOARDS.length >= 4);
  assert.ok(MUSIC_CHANNELS.length >= 4);
  const firstChannel = life.channel.id;
  assert.notEqual(life.cycleChannel().id, firstChannel);
  const chat = life.triggerConversation(NORTH_GREENWICH_INDEX, { mode: 'platform' });
  assert.ok(chat && chat.text.length > 10);
  const busker = life.tipBusker(WESTMINSTER_INDEX);
  assert.ok(busker && life.tipsGiven === 1);
  const q = TRIVIA[life.triviaIndex];
  const ans = life.answerTrivia(q.answer);
  assert.equal(ans.correct, true);
  assert.equal(life.triviaScore, 1);
  assert.ok(platformTicker(CANARY_WHARF_INDEX, false).length >= 5);
}

// 8. 3D railway & rolling stock geometry, single-sided vaults (deep + JLE + Fowler) & PED alignment
const canvasCtx = new Proxy(
  {
    measureText: () => ({ width: 50 }),
    createRadialGradient: () => ({ addColorStop() {} }),
    createLinearGradient: () => ({ addColorStop() {} })
  },
  { get: (t, k) => t[k] ?? (() => {}) }
);
globalThis.window = { matchMedia: () => ({ matches: false }) };
globalThis.document = {
  createElement: () => ({ width: 0, height: 0, getContext: () => canvasCtx }),
  createElementNS: () => ({})
};
const THREE = await import('three');
const { buildWorld } = await import('../src/railway.js');
const { buildCar } = await import('../src/rollingStock.js');

const layers = buildWorld();
layers.world.updateMatrixWorld(true);
const deepVaults = layers.jub.getObjectsByProperty('name', 'Island vault');
const jleVaults = layers.jub.getObjectsByProperty('name', 'JLE vault');
const fowlerVault = layers.archive.getObjectByName('Fowler barrel vault');
assert.equal(deepVaults.length, 10, '5 deep stations (Swiss Cottage..Green Park) × 2 islands = 10 vaults');
assert.equal(jleVaults.length, 16, '8 JLE stations (Westminster..North Greenwich) × 2 islands = 16 vaults');
assert.ok(fowlerVault, 'Fowler heritage vault present');

function overhead(mesh, x, s, expectedY) {
  const ray = new THREE.Raycaster(new THREE.Vector3(x, 1.56, -s), new THREE.Vector3(0, 1, 0));
  const hit = ray.intersectObject(mesh, false)[0];
  return hit && Math.abs(hit.point.y - expectedY) < .06;
}
for (const v of deepVaults) {
  for (const d of [-70, 0, 70]) assert.ok(overhead(v, v.position.x, -v.position.z - 85 + d, 6.91), 'Deep vault intrados check');
}
for (const v of jleVaults) {
  for (const d of [-70, 0, 70]) assert.ok(overhead(v, v.position.x, -v.position.z - 85 + d, 8.0), 'JLE vault intrados check');
}
for (const d of [-40, 0, 40]) assert.ok(overhead(fowlerVault, 0, d, 9.07), 'Fowler vault intrados check');

// Verify PED door sync & station visibility culling
layers.pedDoors.update(true, 3.58, stationS(CANARY_WHARF_INDEX), 1);
assert.equal(layers.pedDoors.root.visible, true);
assert.equal(layers.pedDoors.root.position.z, -stationS(CANARY_WHARF_INDEX));
layers.updateVisibility(stationS(NORTH_GREENWICH_INDEX), true);
assert.equal(layers.jub.getObjectByName('North Greenwich').visible, true);
assert.equal(layers.jub.getObjectByName('Swiss Cottage').visible, false);

// Verify both rolling stock assemblies & finite transforms
const jubStock = buildCar(false), metStock = buildCar(true);
assert.equal(jubStock.car.userData.count, 7);
assert.equal(metStock.car.userData.count, 8);
for (const obj of [layers.world, jubStock.car, metStock.car]) {
  obj.updateMatrixWorld(true);
  obj.traverse(node => {
    assert.ok(node.matrixWorld.elements.every(Number.isFinite));
  });
}

console.log(`Tube extension checks passed: ${JUB_STOPS.length} stops, ${referencedClips.size} audio clips, ${deepVaults.length} deep + ${jleVaults.length} JLE vaults, ${Object.keys(BUSKERS).length} buskers, ${CONVERSATIONS.length} conversations`);
