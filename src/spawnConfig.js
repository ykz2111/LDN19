// What the spawn set-up asks for and how a request becomes a valid start.
// Kept free of DOM and Three so node --test can check the same rules the load
// screen applies.
import { DEFAULT_SEASON, normalizeSeasonId } from './seasons.js';
import { forecasts } from './forecasts.js';

// Offered places, each naming a destination in src/destinations.js. Only
// street, venue, precinct and west-site destinations can begin a visit: an
// interior needs a door or lift the player has not reached yet.
export const PLACE_TYPES = Object.freeze(['street', 'venue', 'precinct', 'west']);

export const SPAWN_GROUPS = Object.freeze([
  { id: 'wembley', label: 'Wembley Park', places: [
    { id: 'street-station', name: 'Wembley Park station', note: 'Bridge Road · Olympic Way' },
    { id: 'street-olympic', name: 'Olympic Way', note: 'Bobby Moore Bridge · Samovar' },
    { id: 'street-stadium', name: 'Wembley Stadium podium', note: 'Stadium apron · Spanish Steps' },
    { id: 'street-ldo', name: 'London Designer Outlet', note: 'Arcade · dining · cinema' },
    { id: 'greenwich', name: 'The O2 · North Greenwich', note: 'Peninsula Square · arena' }
  ] },
  { id: 'west-end', label: 'Marylebone, West End & Harrow', places: [
    { id: 'street-baker', name: 'Baker Street station', note: 'Marylebone Road · Chiltern Court' },
    { id: 'street-westminster', name: 'University of Westminster', note: '35 Marylebone Road · M35' },
    { id: 'street-museum', name: '221B Baker Street', note: 'Sherlock Holmes Museum' },
    { id: 'street-park', name: 'Regent’s Park · Clarence Gate', note: 'Boating lake · Queen Mary’s Gardens' },
    { id: 'regent-0', name: 'Oxford Circus · Regent Street', note: '309 Regent Street · West End' },
    { id: 'cavendish-0', name: 'Great Portland Street · Cavendish', note: '115 New Cavendish Street' },
    { id: 'west-0-0', name: 'Northwick Park · Harrow Campus', note: 'Station · playing fields · campus' }
  ] },
  { id: 'thames', label: 'Thames & Canary Wharf', places: [
    { id: 'river-westminster', name: 'Westminster Bridge', note: 'Big Ben · river walkway' },
    { id: 'river-tower', name: 'Tower Bridge', note: 'The Shard · London Bridge' },
    { id: 'wharf-4', name: 'Canary Wharf · Reuters Plaza', note: 'One Canada Square · Jubilee Place B1' }
  ] },
  { id: 'airport', label: 'Paddington & Heathrow', places: [
    { id: 'paddington-0', name: 'Paddington station', note: 'Praed Street · train shed' },
    { id: 'heathrow-central-0', name: 'Heathrow Central', note: 'Terminals 2 & 3 concourse' },
    { id: 'west-1-0', name: 'Heathrow Terminal 5', note: 'Departures · arrivals · aircraft' }
  ] }
]);

export const TIMES = Object.freeze([
  { id: 'day', label: 'Day', evening: false, icon: 'sun' },
  { id: 'evening', label: 'Evening', evening: true, icon: 'moon' }
]);

export const DEFAULT_SPAWN = Object.freeze({
  spawnId: 'street-station', evening: false, season: DEFAULT_SEASON, weather: 'Clear'
});

// Spoken words for the weather menu and for URL flags: the menu says Clear or
// Snow, a person typing a flag may well write sunny or snowy.
const WEATHER_WORDS = Object.freeze({
  sunny: 'clear', clear: 'clear', bright: 'clear',
  cloudy: 'overcast', overcast: 'overcast',
  rainy: 'rain', rain: 'rain', wet: 'rain',
  foggy: 'fog', fog: 'fog', mist: 'fog',
  snowy: 'snow', snow: 'snow'
});

export function parseEvening(value) {
  if (typeof value === 'boolean') return value;
  if (typeof value === 'number') return value !== 0;
  const word = String(value ?? '').trim().toLowerCase();
  return word === 'evening' || word === 'night' || word === 'on' || word === 'true' || word === '1';
}

/// Index into forecasts[] for a label, index or spoken word. Unknown values
/// fall back to the first forecast (Clear) rather than hiding the weather.
export function weatherIndex(value) {
  if (typeof value === 'number' && Number.isInteger(value) && forecasts[value]) return value;
  const word = String(value ?? '').trim().toLowerCase();
  if (word && WEATHER_WORDS[word]) {
    const label = WEATHER_WORDS[word];
    const found = forecasts.findIndex(entry => entry.label.toLowerCase() === label);
    if (found >= 0) return found;
  }
  const direct = forecasts.findIndex(entry => entry.label.toLowerCase() === word);
  return Math.max(0, direct);
}

/// The offered spawn points that the travel directory can place the player at,
/// grouped for the load screen. A destination renamed elsewhere simply drops
/// out of the list instead of leaving a dead button.
export function spawnOptions(destinations = []) {
  const byId = new Map(destinations.map(destination => [destination.id, destination]));
  return SPAWN_GROUPS.map(group => ({
    id: group.id,
    label: group.label,
    places: group.places.flatMap(place => {
      const destination = byId.get(place.id);
      return destination && PLACE_TYPES.includes(destination.type) ? [{ ...place, destination }] : [];
    })
  })).filter(group => group.places.length);
}

/// A complete, valid start: an offered destination (defaulting to Wembley Park
/// station) plus day/evening, an authored season and a forecast. Anything the
/// request gets wrong falls back to the default instead of failing the boot.
export function normalizeSpawn(input = {}, destinations = []) {
  const places = spawnOptions(destinations).flatMap(group => group.places);
  const wanted = typeof input.spawnId === 'string' ? input.spawnId
    : typeof input.spawn === 'string' ? input.spawn : '';
  const place = places.find(entry => entry.id === wanted)
    || places.find(entry => entry.id === DEFAULT_SPAWN.spawnId)
    || places[0] || null;
  const index = weatherIndex(input.weather ?? input.precipitation ?? input.weatherIndex);
  return {
    spawnId: place?.id ?? null,
    destination: place?.destination ?? null,
    evening: parseEvening(input.evening ?? input.time),
    season: normalizeSeasonId(input.season),
    weatherIndex: index,
    weather: forecasts[index].label
  };
}

/// URL flags: ?spawn=street-baker&time=evening&season=winter&weather=snow.
/// ?quickstart (or the phone benchmark's ?phoneCheck) skips the screen.
export function parseSpawnQuery(search = '') {
  const params = new URLSearchParams(search);
  const value = {};
  const pairs = [
    ['spawn', 'spawn'], ['spawnId', 'spawn'], ['place', 'spawn'],
    ['time', 'evening'], ['evening', 'evening'],
    ['season', 'season'],
    ['weather', 'weather'], ['precipitation', 'weather']
  ];
  for (const [param, target] of pairs) {
    const raw = params.get(param);
    if (raw != null && raw !== '') value[target] = raw;
  }
  return {
    quickstart: params.has('quickstart') || params.has('phoneCheck'),
    value
  };
}
