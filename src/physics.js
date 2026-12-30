// Fixed 120 Hz pedestrian integration. Map coordinates use south as positive s.
export function stepWalker(body, dt, vx, vs, ice, allowed, groundAt) {
  const h = 1 / 120;
  body.remaining = Math.min(.1, (body.remaining || 0) + dt);
  while (body.remaining + 1e-10 >= h) {
    body.remaining -= h;
    const gain = 1 - Math.exp(-h / (.035 + .16 * ice));
    body.vx += (vx - body.vx) * gain;
    body.vs += (vs - body.vs) * gain;
    const x = body.x + body.vx * h, s = body.s + body.vs * h;
    if (x !== body.x && allowed(x, body.s)) body.x = x;
    else body.vx = 0;
    if (s !== body.s && allowed(body.x, s)) body.s = s;
    else body.vs = 0;
    const floor = groundAt(body.x, body.s);
    body.v -= 18 * h;
    body.y += body.v * h;
    if (body.y <= floor + .2 && body.v <= 0) {
      body.y = floor;
      body.v = 0;
    }
  }
}


// A small radial dead zone prevents a resting thumb from starting the timer.
// Redistribute the rest of the travel so fine steering still begins at zero.
export function stickAxes(dx, ds, radius) {
  const length = Math.hypot(dx, ds), dead = radius * .12;
  if (radius <= 0 || length <= dead) return [0, 0];
  const gain = Math.min(1, (length - dead) / (radius - dead)) / length;
  return [dx * gain, ds * gain];
}

// The static street rectangles are shared by walkers, riders and the crowd.
// A padded cell covers the whole rotated bicycle footprint (radius 1.14 m).
const cell = value => Math.floor(value / 8);
const margin = 1.2;
export class WallIndex {
  constructor(walls = []) {
    this.walls = walls;
    this.cells = new Map();
    for (const wall of walls) {
      const [x0, x1, s0, s1] = wall;
      for (let x = cell(x0 - margin); x <= cell(x1 + margin); x++) {
        for (let s = cell(s0 - margin); s <= cell(s1 + margin); s++) {
          const key = x + s * 8192;
          if (!this.cells.has(key)) this.cells.set(key, []);
          this.cells.get(key).push(wall);
        }
      }
    }
  }

  near(x, s) { return this.cells.get(cell(x) + cell(s) * 8192); }

  blocks(x, s, ex = 0, es = 0) {
    // A footprint wider than the lookahead must not miss the next cell.
    const rects = ex > margin || es > margin ? this.walls : this.near(x, s);
    if (!rects) return false;
    for (const [a,b,c,d] of rects) {
      if (x + ex > a && x - ex < b && s + es > c && s - es < d) return true;
    }
    return false;
  }
}
