import { OLYMPIC_STEPS, SPANISH_STEPS, inStadiumPodium, onPitch } from './coords.js';

const fulton = { name:'Fulton Road', x:0, s:230 };
const steps = { name:'Olympic Steps', x:0, s:OLYMPIC_STEPS.sStart };
const podium = { name:'Stadium podium', x:0, s:OLYMPIC_STEPS.sEnd };
const spanish = { name:'Spanish Steps', x:SPANISH_STEPS.xBottom, s:SPANISH_STEPS.sCenter };
const lanes = [-5.5, 5.5].map(x => [{...steps, x}, {...podium, x}]);

export function walkTime(seconds) {
  const tenths = Math.round(seconds * 10);
  return `${String(Math.floor(tenths / 600)).padStart(2, '0')}:${String(Math.floor(tenths / 10) % 60).padStart(2, '0')}.${tenths % 10}`;
}

function validSplits(times) {
  return Array.isArray(times) && times.length === 3 &&
    times.every((t, i) => Number.isFinite(t) && t > (times[i - 1] ?? 0));
}

export class WembleyWalk {
  constructor(raw, save) {
    this.save = save;
    this.best = null;
    try {
      const times = JSON.parse(raw);
      if (validSplits(times)) this.best = times;
    } catch { /* A missing record doesn't prevent a walk. */ }
    this.reset();
  }

  reset() {
    this.elapsed = 0;
    this.practice = this.newBest = false;
    this.previous = this.best;
    this.splits = [];
    this.names = [];
  }

  get cp() { return this.splits.length; }

  // The minimap and arrow agree on a side stair before the centre lift blocks
  // the route. Stay on that side all the way up to the upper landing.
  target(x, s) {
    if (!this.cp) return fulton;
    if (this.cp === 1 && s < steps.s - 26) return steps;
    if (this.cp === 2 && s === steps.s && Math.abs(x) < 2.2) return lanes[x < 0 ? 0 : 1][0];
    if (this.cp === 2 && x >= SPANISH_STEPS.xTop && Math.abs(s - spanish.s) <= SPANISH_STEPS.halfWidth) return spanish;
    return lanes[x < 0 ? 0 : 1][this.cp - 1] ?? null;
  }

  advance(dt, moving, x, s) {
    if (this.cp === 3) return false;
    if (moving || this.elapsed) this.elapsed += dt;
    let reached;
    if (this.cp === 0) {
      if (Math.abs(x) <= 16.5 && s >= fulton.s && s < fulton.s + 15) reached = fulton;
    } else if (this.cp === 1) {
      if (Math.abs(x) <= 22 && s >= steps.s && s < steps.s + 15) reached = steps;
    } else if (s >= podium.s && inStadiumPodium(x, s) && !onPitch(x, s)) reached = podium;
    else if (Math.abs(s - spanish.s) <= SPANISH_STEPS.halfWidth && x >= spanish.x - 1.5 && x <= spanish.x) reached = spanish;
    if (!reached) return false;
    this.names.push(reached.name);
    this.splits.push(Math.round(this.elapsed * 10) / 10);
    if (this.cp === 3 && !this.practice && validSplits(this.splits) && (!this.best || this.splits[2] < this.best[2])) {
      this.newBest = true;
      this.best = this.splits.slice();
      this.save?.(JSON.stringify(this.best));
    }
    return true;
  }

  delta(index) {
    if (this.practice || !this.previous || index >= this.cp) return '';
    const difference = Math.round((this.splits[index] - this.previous[index]) * 10);
    return difference === 0 ? 'Even' : `${difference < 0 ? '−' : '+'}${(Math.abs(difference) / 10).toFixed(1)} s`;
  }
}
