import {
  JUB_STOPS, stationName, LEGACY_STOP_COUNT, WEMBLEY_INDEX, WEST_HAMPSTEAD_INDEX, FINCHLEY, BAKER_INDEX,
  BOND_INDEX, GREEN_PARK_INDEX, WESTMINSTER_INDEX, WATERLOO_INDEX,
  SOUTHWARK_INDEX, LONDON_BRIDGE_INDEX, CANADA_WATER_INDEX,
  CANARY_WHARF_INDEX, NORTH_GREENWICH_INDEX
} from './railPlan.js';

const names = JUB_STOPS.slice(0, LEGACY_STOP_COUNT).map(name => name.toLowerCase().replaceAll(' ', '-').replaceAll("'", ''));
const s8 = new Map([
  [WEMBLEY_INDEX, 'wembley'],
  [FINCHLEY, 'finchley'],
  [BAKER_INDEX, 'baker']
]);

const connections = new Map([
  [WEMBLEY_INDEX, 'stadium'],
  [WEST_HAMPSTEAD_INDEX, 'west-hampstead-change'],
  [FINCHLEY, 'met'],
  [BAKER_INDEX, 'connections'],
  [BOND_INDEX, 'bond-street-change'],
  [GREEN_PARK_INDEX, 'green-park-change'],
  [WESTMINSTER_INDEX, 'westminster-change'],
  [WATERLOO_INDEX, 'waterloo-change'],
  [SOUTHWARK_INDEX, 'southwark-change'],
  [LONDON_BRIDGE_INDEX, 'london-bridge-change'],
  [CANADA_WATER_INDEX, 'canada-water-change'],
  [CANARY_WHARF_INDEX, 'canary-wharf-change'],
  [NORTH_GREENWICH_INDEX, 'north-greenwich-change']
]);

const captions = new Map([
  [WEMBLEY_INDEX, 'Exit for Wembley Stadium. Change for the Metropolitan line.'],
  [WEST_HAMPSTEAD_INDEX, 'Change for London Overground and National Rail.'],
  [FINCHLEY, 'Change for the Metropolitan line.'],
  [BAKER_INDEX, 'Change for Bakerloo, Circle, Hammersmith & City and Metropolitan lines.'],
  [BOND_INDEX, 'Change for the Central line.'],
  [GREEN_PARK_INDEX, 'Change for the Piccadilly and Victoria lines.'],
  [WESTMINSTER_INDEX, 'Change for Circle and District lines. Exit for Parliament Square and Big Ben.'],
  [WATERLOO_INDEX, 'Change for Bakerloo, Northern, Waterloo & City and National Rail. Exit for the South Bank.'],
  [SOUTHWARK_INDEX, 'Change for National Rail at Waterloo East. Exit for Blackfriars Road and Bankside.'],
  [LONDON_BRIDGE_INDEX, 'Change for the Northern line and National Rail. Exit for The Shard and Borough Market.'],
  [CANADA_WATER_INDEX, 'Change for London Overground.'],
  [CANARY_WHARF_INDEX, 'Change for the DLR. Exit for Canary Wharf.'],
  [NORTH_GREENWICH_INDEX, 'Exit for The O₂. This train terminates here.']
]);

export function announcement(met, stop, arriving) {
  if (!Number.isInteger(stop) || stop < 0 || stop >= LEGACY_STOP_COUNT) return [];
  const cue = arriving ? 'here' : 'next';
  if (met) {
    const station = s8.get(stop);
    return station ? [`met-${cue}-${station}`] : [];
  }
  const station = names[stop];
  if (!station) return [];
  const clips = [cue, station];
  if (arriving && connections.has(stop)) clips.push(connections.get(stop));
  return clips;
}

export function announcementCaption(met, stop, arriving) {
  const name = stationName(stop);
  if (!Number.isInteger(stop) || !name) return '';
  const prefix = arriving ? `This is ${name}.` : `The next station is ${name}.`;
  if (met) return arriving && stop === FINCHLEY ? `${prefix} Change for the Jubilee line.` : prefix;
  if (arriving && captions.has(stop)) return `${prefix} ${captions.get(stop)}`;
  return prefix;
}
