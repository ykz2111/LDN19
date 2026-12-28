import { JUB_STOPS, FINCHLEY, BAKER_INDEX } from './railPlan.js';

const names = JUB_STOPS.map(name => name.toLowerCase().replaceAll(' ', '-').replaceAll("'", ''));
const s8 = new Map([[0, 'wembley'], [FINCHLEY, 'finchley'], [BAKER_INDEX, 'baker']]);
const connections = new Map([[0, 'stadium'], [5, 'west-hampstead-change'], [FINCHLEY, 'met'], [BAKER_INDEX, 'connections']]);

export function announcement(met, stop, arriving) {
  const cue = arriving ? 'here' : 'next';
  if (met) return ['met-' + cue + '-' + s8.get(stop)];
  const clips = [cue, names[stop]];
  if (arriving && connections.has(stop)) clips.push(connections.get(stop));
  return clips;
}
