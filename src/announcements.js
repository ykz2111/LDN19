import { JUB_STOPS, FINCHLEY, BAKER_INDEX } from './railPlan.js';

const names = JUB_STOPS.map(name => name.toLowerCase().replaceAll(' ', '-').replaceAll("'", ''));
const s8 = new Map([[0, 'wembley'], [FINCHLEY, 'finchley'], [BAKER_INDEX, 'baker']]);
const connections = new Map([[0, 'stadium'], [5, 'west-hampstead-change'], [FINCHLEY, 'met'], [BAKER_INDEX, 'connections']]);

export function announcement(met, stop, arriving) {
  if (!Number.isInteger(stop) || stop < 0 || stop >= JUB_STOPS.length) return [];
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
