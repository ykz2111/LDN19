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
