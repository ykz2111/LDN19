import { basin, mirror, shower, toilet } from './roomBathrooms.js';
import { radiator, socket } from './roomFurniture.js';
import { cloth, pillow, postcards, run } from './tourDetails.js';

// 'Bronze' is the requested menu name. The reference is Scape WEMBLEY's
// Standard Studio, pDrznVRbxfz, not the Plus (and not the single en-suite).
export const scapeStudio = {
  id: 'scape-bronze-studio', name: 'Scape Wembley · Bronze Studio', tourTitle: 'Bronze Studio',
  studio: true, detail: 'Standard Studio layout', tag: 'SCAPE WEMBLEY · TOUR 4 SEP 2024',
  note: 'Standard Studio reference · Est. 2.45 × 6.09 m', representative: true,
  width: 2.45, depth: 6.09, height: 2.45, origin: 4400,
  entry: { x: .303, s: 1.486, yaw: -.087, pitch: -.096, eye: 1.33 },
  door: .644, window: -.106, windowWidth: 1.57,
  fit(k, spec) {
    k.m.oak.color.setRGB(1.38, 1.16, .91);
    pod(k, spec);
    kitchen(k);
    sleepingBay(k);
    counter(k);
  }
};

function pod(k, spec) {
  const { box, rounded, rod, disc, patch, solid, lamp, m } = k;
  const h = spec.height, r = spec.width / 2, base = 0xc40917;
  // In plan, the pod, sill and first kitchen front follow one continuous
  // diagonal. The hinge is on its short return, not against the back wall.
  const ax = -.015, a = .455, bx = -.279, b = 1.298;
  const edge = s => ax + Math.min(0, a - s) * .313;
  patch(base, 2, 40, (u, t) => {
    const s = t * 2.018;
    return [-r + u * (r + edge(s)), .009, s, .73 + .24 * u];
  });
  box(m.gloss, -r + .018, h / 2, 1, .036, h, 2);
  box(m.gloss, -.618, h / 2, .024, 1.214, h, .048);
  box(m.gloss, -.854, h / 2, 1.99, .742, h, .067);
  solid(-.854, 1.99, .742, .067);
  box(base, -r + .04, .058, 1, .012, .10, 2);
  box(base, -.618, .058, .052, 1.16, .10, .016);
  run(k, m.gloss, ax, 0, ax, a, h / 2, h, .069, true);
  run(k, m.gloss, bx, b, -.503, 2.015, h / 2, h, .069, true);
  run(k, m.white, ax, a, bx, b, (h + 2.12) / 2, h - 2.12, .072);
  run(k, m.steel, ax, a, bx, b, .009, .014, .075);
  run(k, m.steel, ax, a, bx, b, 2.102, .034, .074);
  for (const [x, s] of [[ax, a], [bx, b]]) {
    box(m.steel, x, 1.058, s, .081, 2.116, .035, -.304);
    solid(x, s, .087, .054, -.304);
  }
  // Mirror-backed door swung into the entry aisle. Local +z faces the door,
  // so its reverse face takes the reflection looking back from the counter.
  const x = .418, z = 1.065, yaw = Math.atan2(z - a, x - ax);
  const cx = (x + ax) / 2, cs = (z + a) / 2;
  run(k, m.gloss, ax, a, x, z, 1.052, 2.078, .041, true);
  mirror(k, cx - .019, 1.054, cs + .014, .64, 1.935, yaw + Math.PI, false);
  for (const sign of [-1, 1]) {
    const px = .383 + .018 * sign, ps = 1.013 - .013 * sign;
    rounded(m.steel, px, 1.016, ps, .043, .121, .008, .004, yaw);
    rounded(m.dark, px + .004 * sign, 1.016, ps - .003 * sign, .027, .101, .006, .003, yaw);
  }
  toilet(k, -.812, .325);
  box(m.white, -.724, 1.704, .111, .916, 1.187, .126);
  mirror(k, -.724, 1.704, .176, .895, 1.157, Math.PI, false);
  box(m.steel, -.724, 1.704, .179, .005, 1.161, .006);
  rod(m.chrome, -.808, .961, .046, -.808, .961, .062, .038);
  rod(m.gloss, -.808, .961, .062, -.808, .961, .065, .027);
  rod(m.chrome, -.094, .72, .225, -.094, .72, .372, .01);
  rod(0xdc6595, -.11, .667, .236, -.11, .667, .349, .053);
  for (let i = 0; i < 4; i++) rod(0x913b66, -.11, .667, .247 + i * .027, -.11, .667, .251 + i * .027, .054);
  basin(k, -1.187, .936, -1);
  mirror(k, -1.177, 1.524, .93, .548, .658, Math.PI / 2, false);
  // Narrow heated rail, hand towel and retractable line socket.
  for (const s of [.301, .621]) disc(m.chrome, -1.13, 1.024, s, .011, .768);
  for (let i = 0; i < 12; i++) rod(m.chrome, -1.13, .664 + .063 * i, .303, -1.13, .664 + .063 * i, .62, .009);
  patch(cloth(k, '#6d8881'), 26, 14, (u, t) => {
    const fold = Math.sin(22 * u + t * 2);
    return [-1.104 + .024 * fold * (1 - t), .513 + .81 * t + .014 * fold, .492 + (u - .5) * (.305 - .237 * t), .78 + .19 * fold];
  });
  rod(m.white, -1.193, 1.85, 1.502, -1.154, 1.85, 1.502, .049);
  shower(k, -.837, 1.612, .694, .674, false);
  box(m.gloss, -.488, h / 2, 1.615, .023, h, .69);
  solid(-.486, 1.615, .034, .69);
  // Seal the triangular strip beside the shower without narrowing the opening.
  run(k, m.gloss, -.488, 1.281, bx, b, h / 2, h, .028, true);
  for (const s of [.598, 1.55]) {
    disc(m.chrome, -.711, h - .012, s, .069, .022);
    disc(m.light, -.711, h - .027, s, .058, .011);
  }
  lamp(-.526, h - .309, .956, 1.72, 0xecf9ff, 2.54);
  radiator(k, 1.153, 1.314, 1.024, 1.775, 13, 1);
  for (const s of [.394, .664]) {
    rod(m.chrome, 1.222, 1.635, s, 1.168, 1.635, s, .014);
    rod(m.chrome, 1.174, 1.632, s, 1.174, 1.666, s, .009);
  }
}

function kitchen(k) {
  const { m, box, rounded, rod, disc, ring, solid, shadow, patch } = k;
  const half = Math.PI / 2, start = 2.012, kink = 2.576, end = 3.587;
  const front = s => -.503 - .112 * Math.min(1, (s - start) / (kink - start));
  // The return above the sink follows the pod wall; the hob and fridge
  // follow the long wall. A continuous coved light runs over the joinery.
  box(0xece9e4, -.929, .091, 2.797, .502, .182, 1.56);
  box(0x65635d, -.928, .487, 2.797, .544, .753, 1.562);
  box(m.gloss, -1.206, 1.196, 2.799, .031, .66, 1.576);
  for (const [a, b] of [[start, kink], [kink, 3.065], [3.065, end]]) {
    const x0 = front(a), x1 = front(b);
    run(k, m.gloss, x0, a + .002, x1, b - .002, .468, .771, .023, true);
    run(k, m.steel, x0 + .006, a, x1 + .006, b, .875, .035, .031);
    run(k, m.white, x0 + .006, a, x1 + .006, b, .903, .021, .034);
    for (let s = a + .008; s < b; s += .019) {
      for (const y of [.869, .881]) box(0x605e58, front(s) + .023, y, s, .003, .005, .006);
    }
  }
  solid(-.93, 2.802, .58, 1.574);
  shadow(-.624, 2.887, .693, 2.066);
  // Cut the worktop around a stainless bowl so looking down reveals the walls
  // of the sink and waste, not a silver rectangle on top of white laminate.
  for (const [a, b] of [[start, 2.155], [2.155, 2.466], [2.466, kink], [kink, end]]) {
    const inset = a === 2.155;
    patch(m.white, 8, 6, (u, t) => {
      const s = a + t * (b - a), left = inset ? -.723 : -1.21;
      return [left + u * (front(s) + .023 - left), .914, s, .84 + .16 * u];
    });
  }
  box(m.white, -1.15, .898, 2.31, .135, .032, .311);
  box(m.steel, -.903, .793, 2.31, .373, .021, .321);
  for (const x of [-1.083, -.722]) box(m.steel, x, .858, 2.31, .01, .119, .316);
  for (const z of [2.156, 2.465]) box(m.steel, -.902, .858, z, .368, .119, .01);
  disc(m.chrome, -.901, .808, 2.31, .037, .008);
  disc(m.dark, -.901, .814, 2.31, .019, .005);
  disc(m.chrome, -1.135, 1.003, 2.31, .024, .176);
  rod(m.chrome, -1.136, 1.045, 2.31, -.945, 1.087, 2.31, .013);
  disc(m.chrome, -.945, 1.072, 2.31, .016, .038);
  rod(m.chrome, -1.14, 1.09, 2.31, -1.073, 1.09, 2.31, .008);
  for (let i = 0; i < 7; i++) box(0xd0cec7, -.904, .915, 2.5 + .023 * i, .279, .003, .007);
  socket(k, -1.183, 1.244, 2.999, -1);
  // Black glass domino hob; oven/microwave fitted overhead as in the sweep.
  rounded(0x19191c, -.927, .925, 3.318, .497, .019, .337, .009);
  for (const x of [-1.04, -.812]) ring(0x696668, x, .936, 3.328, .087, .002, 0, half);
  for (let i = 0; i < 6; i++) disc(0xccc6bc, -.753, .936, 3.192 + i * .012, .003, .003);
  box(m.white, -1.022, 1.923, 2.8, .406, .813, 1.576);
  for (const [a, b, low] of [[start, 2.385, 1.523], [2.385, 2.947, 1.886], [2.947, 3.27, 1.523], [3.27, end, 1.523]]) {
    box(m.gloss, -.809, (2.326 + low) / 2, (a + b) / 2, .022, 2.326 - low, b - a - .005);
  }
  box(m.steel, -.807, 1.701, 2.666, .046, .362, .55);
  box(0x181919, -.782, 1.702, 2.601, .01, .303, .381);
  box(0x41494b, -.776, 1.702, 2.601, .006, .23, .326);
  box(m.dark, -.781, 1.807, 2.857, .009, .052, .095);
  for (let i = 0; i < 9; i++) rod(m.chrome, -.78, 1.751 - .024 * Math.floor(i / 3), 2.823 + i % 3 * .03,
    -.771, 1.751 - .024 * Math.floor(i / 3), 2.823 + i % 3 * .03, .008);
  rod(m.chrome, -.783, 1.646, 2.859, -.754, 1.646, 2.859, .028, .027, 24);
  rounded(m.steel, -.772, 1.579, 2.859, .027, .039, .083, .009);
  box(m.light, -.857, 1.508, 2.81, .022, .017, 1.521);
  box(m.light, -.92, 2.335, 2.819, .043, .014, 1.534);
  // Soft falloff beneath the task strip and along the high cove.
  patch(0xfff8e9, 14, 10, (u, t) => [-1.186, .916 + t * .588, start + u * (end - start), .86 + 1.71 * t ** 3]);
  const board = m.oak.clone(); board.color.setHex(0xda9840);
  rounded(board, -1.138, 1.091, 2.793, .026, .355, .234, .012, 0, .152);
  for (let i = 0; i < 6; i++) disc(board, -1.116 - .009 * i, .949 + .054 * i, 2.91, .017, .042);
  shadow(-.799, 2.969, .317, .286, .916);
  disc(0x898138, -.799, .949, 2.969, .041, .07, .086);
  disc(0x645d23, -.799, .985, 2.969, .08, .003);
  patch(cloth(k, '#d4b68c'), 28, 12, (u, t) => {
    const fold = Math.sin(23 * u + t * 3);
    return [-.569 + .012 * fold - .031 * t ** 9, .514 + t * .356 + .02 * fold * (1 - t), 2.693 + u * .235, .85 + .15 * fold];
  });
  // Two floor-to-ceiling lacquered doors in the notch beside the bed.
  box(0x777673, -.927, 1.172, 4.113, .568, 2.33, 1.052);
  for (const z of [3.849, 4.377]) box(m.gloss, -.632, 1.193, z, .026, 2.27, .521);
  for (const z of [end, 4.645]) box(m.white, -.92, 1.169, z, .601, 2.327, .017);
  box(m.light, -.694, 2.342, 4.112, .029, .012, 1.041);
  solid(-.92, 4.113, .622, 1.07);
}

function sleepingBay(k) {
  const { m, box, rounded, patch, shadow, solid, rod, disc } = k;
  const lilac = cloth(k, '#dabfd4');
  const x = .209, s = 5.352;
  solid(x, s, 1.99, 1.425);
  shadow(x, 4.729, 2.76, .827);
  box(m.white, x, .178, s, 1.985, .356, 1.403);
  rounded(lilac, x, .456, s, 1.982, .26, 1.395, .11);
  // Continuous turn over the front edge; the striped throw and its knotted
  // fringe follow the same roll as the lilac duvet beneath.
  const stripe = cloth(k, '#f2ecdc', g => {
    g.fillStyle = '#73958a';
    for (let i = 0; i < 4; i++) g.fillRect(i * 64 + 4, 0, 27, 256);
  });
  function cover(mat, left, w, drop, lift) {
    patch(mat, 50, 36, (u, t) => {
      const v = (1.36 + drop) * t - drop, fall = Math.max(0, -v);
      const wave = .009 * Math.cos(41 * u - 4 * t) + .009 * Math.sin(15 * t + 25 * u);
      const ridge = .026 * (1 - Math.abs(2 * u - 1) ** 4);
      const y = .589 + lift + wave + ridge - fall * .91;
      const z = 4.692 + Math.max(0, v) - (.094 + lift) * (1 - Math.exp(-fall * 25)) + .68 * wave;
      return [left + w * u + .015 * Math.sin(6 * t), y, z, .94 + 3 * wave - fall * .59, u, t * 2];
    });
  }
  cover(lilac, -.784, 1.969, .165, 0);
  cover(stripe, -.51, .459, .326, .042);
  for (let i = 0; i < 28; i++) {
    const px = -.509 + .0165 * i;
    rod(i % 7 < 3 ? 0x344c47 : 0xe7dcbf, px, .36, 4.555, px + .009 * Math.sin(i), .209 + .038 * Math.sin(i * 3), 4.545, .006, .003);
  }
  for (const z of [5.016, 5.688]) pillow(k, lilac, 1.016, .746, z, .681, .397, .241, Math.PI / 2, .51);
  // Foot-end niche, red trim, folded-paper ornament and woven box.
  box(m.white, -1.006, .382, s, .438, .76, 1.414);
  solid(-1.006, s, .438, 1.414);
  box(m.white, -1.005, .78, s, .438, .036, 1.405);
  box(0xc10e21, -1.204, 1.512, 6.031, .031, 1.416, .032);
  for (const y of [1.61, 1.943]) box(m.white, -1.062, y, s, .326, .026, 1.396);
  socket(k, -1.211, 1.183, 5.168, -1);
  for (const [y, z, n] of [[.812, 5.323, 1], [1.638, 5.82, 2], [1.972, 5.136, 3]]) {
    for (let i = 0; i < n; i++) {
      box([0x829897, 0xd7b37f, 0xdedbc8][i], -1.044, y + .031 * i, z, .209, .029, .287);
      box(0xffedd7, -.936, y + .031 * i, z, .01, .019, .263);
    }
  }
  const blue = 0x9ccbd4;
  disc(blue, -1.028, .819, 5.812, .094, .039);
  rod(blue, -1.028, .828, 5.812, -1.028, 1.023, 5.812, .007);
  rod(blue, -1.028, 1.023, 5.812, -.969, 1.015, 5.774, .007);
  rod(blue, -.969, 1.015, 5.774, -.941, .943, 5.762, .036, .064, 24);
  for (let i = 0; i < 6; i++) rod(i % 2 ? 0xe54e18 : 0xa82d0c, -1.026, 1.623 + i * .041, 5.257,
    -1.026, 1.664 + i * .041, 5.257, i % 2 ? .081 : .036, i % 2 ? .036 : .081, 4);
  const basket = cloth(k, '#d8bc91', g => {
    for (let i = 0; i < 10; i++) for (let j = 0; j < 17; j++) {
      g.fillStyle = (i + j) % 2 ? '#f5dfb9' : '#cbb794'; g.fillRect(i * 26, j * 16, 24, 14);
    }
  });
  box(basket, -1.054, 2.052, 5.707, .26, .191, .344);
  box(0xe8cb9d, -1.054, 2.149, 5.707, .268, .032, .36);
}

function counter(k) {
  const { box, rounded, rod, disc, oval, ring, panel, patch, solid, shadow, m } = k;
  const start = 2.32, end = 4.642, half = Math.PI / 2;
  const length = end - start, s = (start + end) / 2;
  // Rounded leading corners in plan with a thin white edge band.
  const edge = (u, z) => .627 + u * .598 + (1 - u) * (.132 - Math.sqrt(.132 ** 2 - Math.max(0, .132 - z) ** 2));
  patch(m.white, 12, 72, (u, t) => [edge(u, length * t), .767, start + length * t, 1 - .18 * u ** 7]);
  patch(m.white, 72, 1, (u, t) => [edge(0, length * (1 - u)), .727 + .04 * t, end - length * u]);
  box(m.white, .99, .747, start + .008, .46, .04, .016);
  solid(.935, s, .616, length);
  shadow(.972, s, 1.15, length + .312);
  box(0x736c60, .946, .384, 3.098, .484, .695, .436);
  for (let i = 0; i < 3; i++) box(m.white, .689, .164 + .224 * i, 3.097, .029, .204, .431);
  box(m.white, .932, .478, 4.546, .606, .956, .18);
  rounded(0xc8141b, .938, .238, 2.645, .453, .441, .427, .097);
  disc(0x94948e, 1.128, .769, 3.741, .038, .004);
  disc(0x474440, 1.128, .772, 3.741, .032, .003);
  // Navy pendant made from a stepped spun profile.
  const cx = .933, cs = 2.65;
  disc(m.white, cx, 2.435, cs, .056, .03);
  disc(0x18202d, cx, 2.114, cs, .004, .617);
  const profile = [[.144,1.501],[.147,1.512],[.14,1.591],[.124,1.627],[.095,1.664],[.044,1.697],[.042,1.768],[.048,1.779]];
  patch(0x173550, 40, profile.length - 1, (u, t) => {
    const [rad, y] = profile[Math.round(t * (profile.length - 1))], angle = u * 2 * Math.PI;
    return [cx + rad * Math.cos(angle), y, cs + rad * Math.sin(angle), .81 + .19 * t];
  });
  disc(0x173550, cx, 1.781, cs, .048, .009);
  disc(m.light, cx, 1.504, cs, .141, .008);
  ring(m.steel, cx, 1.502, cs, .145, .004, 0, half);
  shadow(1.096, 3.047, .272, .31, .77);
  disc(0xd6c6af, 1.096, .816, 3.047, .047, .094, .053);
  disc(0xe0d4c3, 1.096, .876, 3.047, .042, .05, .103);
  disc(0xc1b39b, 1.096, .902, 3.047, .092, .002);
  // Cork, original photo prints and the black stacked-form poster.
  const cork = cloth(k, '#c6b598');
  box(0xb7a58b, 1.207, 1.535, 3.711, .032, 1.02, 1.406);
  panel(cork, 1.189, 1.535, 3.711, 1.404, 1.016, -half);
  for (const z of [3.043, 3.708, 4.374]) for (const y of [1.058, 2.01]) rod(m.steel, 1.189, y, z, 1.178, y, z, .009);
  const photos = postcards(k);
  for (const [i, y, z] of [[0, 1.38, 3.801], [1, 1.483, 3.637], [2, 1.282, 3.622]]) panel(photos[i], 1.181, y, z, .141, .107, -half);
  const art = k.print(128, 192, g => {
    g.fillStyle = '#fffefa'; g.fillRect(0, 0, 128, 192);
    const ink = g.createLinearGradient(0, 36, 0, 151);
    ink.addColorStop(0, '#261815'); ink.addColorStop(.24, '#c98e48'); ink.addColorStop(.44, '#1b1416');
    g.fillStyle = ink;
    for (let i = 0; i < 4; i++) {
      g.beginPath(); g.ellipse(62 + Math.cos(i * 3) * 7, 54 + i * 27, 28, 21, .03, 0, Math.PI * 2); g.fill();
    }
  });
  panel(art, 1.174, 1.405, 3.266, .197, .293, -half);
  // Book opened to two different spreads, raised spine; print on bed return.
  box(0x345d5d, .898, .775, 3.695, .248, .014, .379);
  for (const side of [-1, 1]) {
    const z = 3.695 + side * .094;
    box(m.white, .898, .791, z, .24, .017, .186, 0, 0, -side * .085);
    panel(photos[side === 1 ? 2 : 0], .898, .801, z, .214, .154, 0, -half - side * .085);
  }
  box(0xa58c71, 1.177, 1.138, 4.54, .031, .36, .194, 0, -.125);
  panel(photos[0], 1.134, 1.138, 4.54, .174, .312, -half);
  disc(m.white, 1.073, .778, 4.26, .079, .02);
  disc(m.white, 1.073, .969, 4.26, .008, .371);
  rod(m.white, 1.073, 1.147, 4.26, .965, 1.147, 4.26, .008);
  ring(0xddaca2, .808, .969, 4.536, .076, .012, 0, half);
  for (const z of [4.481, 4.59]) oval(0xdca297, .755, .985, z, .063, .056, .061);
  const x = .447, z = 4.016;
  solid(x, z, .469, .49, -.253);
  shadow(x, z, .908, .846);
  const chair = 0x897f74;
  for (const i of [-1, 1]) for (const j of [-1, 1]) {
    const dx = i * .177 + j * .045, ds = j * .177 - i * .045;
    rod(chair, x + dx * 1.15, .012, z + ds * 1.15, x + dx, .463, z + ds, .015, .023);
  }
  rounded(chair, x, .451, z, .443, .051, .448, .023, -.253);
  rounded(chair, .233, .628, 4.073, .051, .374, .431, .024, -.253, .118);
  pillow(k, cloth(k, '#ae9431'), .327, .646, 4.064, .39, .404, .157, -half - .253, .21, .062);
}
