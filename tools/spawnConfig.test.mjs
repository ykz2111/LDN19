import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_SPAWN, TIMES, normalizeSpawn, parseEvening, parseSpawnQuery, spawnOptions, weatherIndex
} from '../src/spawnConfig.js';

// A stand-in for the live travel directory: two offered places, one interior
// the screen must skip, and one street the catalogue does not mention.
const destinations = [
  { id: 'street-station', kind: 'Station', name: 'Wembley Park station', type: 'street', x: 0, s: 0 },
  { id: 'street-westminster', kind: 'Campus', name: 'University of Westminster', type: 'street', x: -24, s: 2592 },
  { id: 'regent-0', kind: 'Station', name: 'Oxford Circus', type: 'precinct', precinct: 'regent', stop: 21, x: 0, s: -138 },
  { id: 'greenwich', kind: 'North Greenwich', name: 'The O2', type: 'venue' },
  { id: 'boxpark-interior', kind: 'Food hall', name: 'BOXPARK', type: 'interior', building: 'boxpark' },
  { id: 'street-lesser-known', kind: 'Street', name: 'Unlisted street', type: 'street', x: 12, s: 40 }
];

test('the spawn screen offers places the travel directory can actually place', () => {
  const places = spawnOptions(destinations).flatMap(group => group.places);
  assert.deepEqual(places.map(place => place.id), ['street-station', 'greenwich', 'street-westminster', 'regent-0']);
  assert.ok(places.every(place => typeof place.note === 'string'));
  assert.ok(places.every(place => place.destination.type !== 'interior'));
});

test('a valid pick keeps its place, time, season and weather', () => {
  const pick = normalizeSpawn({ spawnId: 'street-westminster', evening: true, season: 'winter', weather: 'Snow' }, destinations);
  assert.equal(pick.spawnId, 'street-westminster');
  assert.equal(pick.destination.name, 'University of Westminster');
  assert.equal(pick.evening, true);
  assert.equal(pick.season, 'christmas');
  assert.equal(pick.weather, 'Snow');
  assert.equal(pick.weatherIndex, weatherIndex('Snow'));
});

test('precinct places and venues are valid spawns too', () => {
  assert.equal(normalizeSpawn({ spawnId: 'regent-0' }, destinations).spawnId, 'regent-0');
  assert.equal(normalizeSpawn({ spawnId: 'greenwich' }, destinations).spawnId, 'greenwich');
});

test('an unknown or unplaceable spawn falls back to Wembley Park station', () => {
  assert.equal(normalizeSpawn({ spawnId: 'nowhere' }, destinations).spawnId, DEFAULT_SPAWN.spawnId);
  assert.equal(normalizeSpawn({ spawnId: 'boxpark-interior' }, destinations).spawnId, DEFAULT_SPAWN.spawnId);
  assert.equal(normalizeSpawn({ spawnId: 'street-lesser-known' }, destinations).spawnId, DEFAULT_SPAWN.spawnId);
  assert.equal(normalizeSpawn({}, destinations).spawnId, DEFAULT_SPAWN.spawnId);
});

test('empty and missing input still produce a usable start', () => {
  const pick = normalizeSpawn(undefined, destinations);
  assert.equal(pick.spawnId, 'street-station');
  assert.equal(pick.evening, false);
  assert.equal(pick.season, DEFAULT_SPAWN.season);
  assert.equal(pick.weather, 'Clear');
});

test('spoken weather words map onto the authored forecasts', () => {
  assert.equal(weatherIndex('sunny'), weatherIndex('Clear'));
  assert.equal(weatherIndex('rainy'), weatherIndex('Rain'));
  assert.equal(weatherIndex('snowy'), weatherIndex('Snow'));
  assert.equal(weatherIndex('foggy'), weatherIndex('Fog'));
  assert.equal(weatherIndex('cloudy'), weatherIndex('Overcast'));
  assert.equal(weatherIndex('hail'), 0);
  assert.equal(weatherIndex(3), 3);
});

test('evening parsing accepts booleans, words and the time ids', () => {
  assert.equal(parseEvening(true), true);
  assert.equal(parseEvening('evening'), true);
  assert.equal(parseEvening('night'), true);
  assert.equal(parseEvening('day'), false);
  assert.equal(parseEvening(false), false);
  assert.equal(parseEvening(undefined), false);
  assert.deepEqual(TIMES.map(time => time.evening), [false, true]);
});

test('URL flags fill the same pick and quickstart is recognised', () => {
  const flags = parseSpawnQuery('?spawn=street-westminster&time=evening&season=winter&weather=snow');
  assert.equal(flags.quickstart, false);
  const pick = normalizeSpawn(flags.value, destinations);
  assert.equal(pick.spawnId, 'street-westminster');
  assert.equal(pick.evening, true);
  assert.equal(pick.season, 'christmas');
  assert.equal(pick.weather, 'Snow');

  assert.equal(parseSpawnQuery('?quickstart=1').quickstart, true);
  assert.equal(parseSpawnQuery('?phoneCheck=walk').quickstart, true);
  assert.equal(parseSpawnQuery('').quickstart, false);
});
