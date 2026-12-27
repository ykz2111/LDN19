import { cloth, duvet, pillow } from './tourDetails.js';

// Positions are in room coordinates (x across, s from fire door to window).
// See INTERIORS.md for the corresponding sweeps and the estimated dimensions.
const halfPi = Math.PI / 2;

export function furnishBronze(k, spec) {
  const { box, rod, disc, rounded, solid, shadow, m } = k;
  kitchenette(k);
  // The head is against the back of the bathroom, not against the window.
  const x = -1.047, s = spec.bath.end + 1.046;
  k.bed(x, s, 1.282, 2.037);
  shadow(x, s, 1.94, 2.91);
  box(0xc9bca9, x, .152, s, 1.208, .304, 1.958);
  box(0xebe4da, x, .274, s, 1.245, .219, 1.993);
  rounded(0xf6ebdc, x, .438, s, 1.242, .209, 1.983, .063);
  const linen = cloth(k, '#f3e5d7'), charcoal = cloth(k, '#39353d');
  duvet(k, linen, x, .604, s + .071, 1.266, 1.866);
  for (const side of [-1, 1]) {
    pillow(k, linen, x + side * .28, .759, s - .825, .58, .365, .205, side * .042, .42, .022);
    pillow(k, charcoal, x + side * .256, .73, s - .582, .524, .321, .183, side * .071, .54, .032);
  }
  // Checked throw on the bias over the foot only. Folds continue over the
  // exposed long side of the mattress and turn down at the foot.
  k.patch(m.check, 66, 42, (u, t) => {
    const across = u * 1.58, along = t * .755;
    const fall = Math.max(0, across - 1.19), end = Math.max(0, along - .55);
    const ripple = Math.sin(u * 39 + t * 1.7) + .47 * Math.cos(t * 14 - u * 8);
    const y = .635 + .011 * ripple - .76 * fall - .67 * end - .02 * u;
    return [x - .60 + Math.min(across, 1.19) + .09 * (1 - Math.exp(-fall * 14)), y,
      s + .43 + Math.min(along, .55) + end * .39 + ripple * .008, .93 + .053 * ripple,
      (across - along) * .96, (along + across) * .96];
  });
  box(0x322c34, x, .627, s + .428, 1.21, .021, .018);
  socket(k, -1.686, 1.402, 4.36, -1);
  socket(k, -1.686, .34, 5.13, -1);
  // Full-length black frame and basket at the foot of the bed.
  const reflection = k.print(128, 256, ctx => {
    const g = ctx.createLinearGradient(0, 0, 96, 256);
    g.addColorStop(0, '#f4f0e5'); g.addColorStop(.63, '#d4d0c7'); g.addColorStop(1, '#a7a5a1');
    ctx.fillStyle = g; ctx.fillRect(0, 0, 128, 256);
    ctx.fillStyle = '#80aaaa'; ctx.fillRect(0, 60, 42, 63);
    ctx.fillStyle = '#efede6'; ctx.fillRect(0, 138, 127, 6); ctx.fillRect(78, 144, 50, 79);
    ctx.fillStyle = '#777774'; for (let j = 0; j < 3; j++) ctx.fillRect(80, 148 + j * 23, 48, 3);
  }, true);
  box(m.dark, -1.51, .823, 4.964, .051, 1.617, .416, .13);
  k.panel(reflection, -1.481, .854, 4.968, .388, 1.48, halfPi + .13);
  box(m.dark, -1.49, .03, 4.964, .243, .038, .45, .13);
  solid(-1.48, 4.964, .25, .46, .13);
  disc(0xb79262, -1.069, .215, 5.191, .154, .422, .207);
  disc(0x795739, -1.069, .428, 5.191, .192, .006);
  for (let i = 0; i < 23; i++) {
    const a = i * Math.PI * 2 / 23;
    for (const side of [-1, 1]) rod(0xe4c89e, -1.069 + .159 * Math.cos(a), .016, 5.191 + .159 * Math.sin(a),
      -1.069 + .213 * Math.cos(a + side * .25), .428, 5.191 + .213 * Math.sin(a + side * .25), .003);
  }
  rod(m.dark, -1.066, .405, 5.184, -.926, .768, 5.136, .068, .068, 20);
  solid(-1.069, 5.191, .4, .405);
  plant(k, -.526, 0, 5.231, 1);
  solid(-.526, 5.231, .244, .242);
  shadow(-.774, 5.196, 1.64, .81);
  dining(k);
  bronzeStudy(k);
}

function kitchenette(k) {
  const { m, box, rounded, disc, rod, ring, solid, shadow, print, panel } = k;
  const start = .335, end = 2.278, s = (start + end) / 2, span = end - start;
  solid(1.38, s, .64, span);
  box(0xada99f, 1.41, .063, s, .55, .126, span);
  box(0x686661, 1.405, .49, s, .561, .749, span);
  box(0xf2eee6, 1.385, .883, s, .627, .048, span + .012);
  shadow(1.29, s, .894, 2.75);
  // Three fronts and finger recesses; the shorter cupboard covers the hood.
  for (const [a, b] of [[start, .945], [.945, 1.601], [1.601, end]]) {
    const z = (a + b) / 2, width = b - a - .007, oven = a === start;
    box(m.gloss, 1.103, .494, z, .044, .732, width);
    const low = oven ? 1.699 : 1.415;
    box(0xdbdad6, 1.536, (2.275 + low) / 2, z, .318, 2.275 - low, width);
    box(m.gloss, 1.362, (2.305 + low) / 2, z, .027, 2.245 - low, width);
    box(0xcdc9c1, 1.366, low + .017, z, .013, .02, width);
  }
  box(0xf5f2ed, 1.683, 1.145, 1.617, .018, .481, 1.336);
  box(m.teal, 1.666, .979, 1.618, .017, .144, 1.331);
  box(m.steel, 1.675, 1.3, .636, .034, .79, .604);
  box(m.steel, 1.489, 1.674, .636, .412, .05, .601);
  for (let i = 0; i < 17; i++) box(0x646563, 1.481, 1.647, .4 + i * .029, .289, .005, .012);
  // Black glass induction hob and inset oven, steel grille and controls.
  rounded(0x141519, 1.364, .917, .643, .505, .021, .393, .01);
  for (const x of [1.243, 1.49]) ring(0x707071, x, .93, .638, .096, .0024, 0, halfPi);
  box(m.steel, 1.077, .543, .642, .018, .459, .577);
  box(0x13181d, 1.063, .519, .642, .018, .381, .55);
  box(0x343d43, 1.052, .518, .704, .006, .283, .361);
  rod(m.chrome, 1.016, .39, .494, 1.016, .656, .494, .014);
  for (const y of [.394, .654]) rod(m.chrome, 1.017, y, .494, 1.056, y, .494, .012);
  box(0xb11b19, 1.051, .64, .414, .01, .018, .061);
  for (const y of [.42, .47, .52]) rod(m.steel, 1.054, y, .411, 1.044, y, .411, .014);
  for (let i = 0; i < 14; i++) box(0x7d7b76, 1.079, .812, .47 + i * .026, .007, .045, .008);
  // Stainless bowl and ribbed draining board on the way to the desk.
  rounded(m.steel, 1.372, .918, 1.451, .485, .021, .919, .01);
  rounded(0x676f6f, 1.352, .931, 1.236, .371, .009, .39, .004);
  rounded(0x919999, 1.352, .937, 1.236, .316, .008, .329, .004);
  disc(m.chrome, 1.36, .944, 1.212, .036, .005);
  for (let i = 0; i < 10; i++) box(m.chrome, 1.365, .932, 1.51 + i * .039, .343, .008, .013);
  disc(m.chrome, 1.578, 1.028, 1.259, .025, .201);
  rod(m.chrome, 1.578, 1.09, 1.26, 1.384, 1.126, 1.26, .014);
  disc(m.chrome, 1.386, 1.111, 1.26, .016, .042);
  for (const s of [1.54, 1.77, 2.092]) socket(k, 1.664, 1.14, s, 1);
  disc(m.steel, 1.526, 1.023, 1.916, .083, .226, .061);
  disc(m.dark, 1.526, 1.14, 1.916, .063, .015);
  ring(m.dark, 1.528, 1.039, 1.837, .061, .014, halfPi);
  rounded(m.dark, 1.496, .997, 2.118, .225, .18, .16, .04);
  for (const s of [2.089, 2.148]) box(0x6b6660, 1.496, 1.087, s, .168, .004, .022);
  box(0xb2140f, 1.649, 1.56, 2.413, .078, .198, .179);
  const blanket = print(128, 128, ctx => {
    ctx.fillStyle = '#ae1d19'; ctx.fillRect(0, 0, 128, 128);
    ctx.fillStyle = 'white'; ctx.font = 'bold 19px sans-serif'; ctx.textAlign = 'center';
    ctx.fillText('FIRE', 64, 34); ctx.fillText('BLANKET', 64, 56);
    for (let n = 0; n < 4; n++) ctx.fillRect(34, 76 + 9 * n, 60, 2);
  });
  panel(blanket, 1.608, 1.562, 2.413, .169, .182, -halfPi);
  for (const s of [2.382, 2.444]) box(m.dark, 1.644, 1.389, s, .011, .154, .018);
}

export function socket(k, x, y, s, side) {
  k.box(0xe7e5df, x, y, s, .024, .084, .142);
  for (const ds of [-.031, .031]) for (const i of [-1, 0, 1]) {
    k.box(0x56514c, x - side * .013, y + (i ? -.008 : .012), s + ds + i * .012, .004, .009, .005);
  }
}

function plant(k, x, y, s, scale) {
  const { disc, oval, rod, m } = k;
  disc(m.dark, x, y + .083 * scale, s, .07 * scale, .166 * scale, .092 * scale);
  for (let i = 0; i < 9; i++) {
    const a = i * 2.4, r = (.11 + (i % 3) * .044) * scale;
    const cx = x + r * Math.cos(a), cs = s + r * Math.sin(a), cy = y + (.33 + i * .037) * scale;
    rod(0x46602d, x, y + .158 * scale, s, cx, cy, cs, .004 * scale);
    oval(i % 2 ? 0x326131 : 0x234d26, cx, cy, cs, .224 * scale, .03 * scale, .138 * scale, a, .51 - i * .12);
  }
}

export function radiator(k, x, s, y, height, count, side) {
  const { m, box, rounded, rod, solid } = k;
  const span = count * .045;
  box(0xe0dfda, x, y, s, .061, height, span);
  for (let i = 0; i < count; i++) {
    rounded(m.white, x - side * .041, y, s + (i - (count - 1) / 2) * .045, .031, height, .042, .014);
  }
  rod(m.chrome, x, y - height / 2 - .09, s - span / 2, x, y - height / 2, s - span / 2, .012);
  solid(x, s, .112, span);
}

function dining(k) {
  const { box, rod, rounded, disc, ring, solid, shadow, m } = k;
  radiator(k, 1.616, 3.107, .424, .584, 20, 1);
  const x = 1.222, s = 2.953;
  box(0xf3eee6, x, .741, s, .723, .037, .768);
  for (const side of [-1, 1]) {
    const px = x + side * .264;
    for (const end of [-1, 1]) rod(0x88867c, px, .012, s + end * .35, px, .725, s + end * .25, .019);
    box(0x88867c, px, .013, s, .032, .026, .714);
  }
  solid(x, s, .723, .768);
  rounded(0xe5e4de, .782, .46, s, .407, .037, .386, .018);
  rounded(0xe3e1dc, .57, .608, s, .033, .372, .375, .016, 0, .125);
  for (const a of [-1, 1]) for (const b of [-1, 1]) {
    rod(0x9b9a91, .78 + a * .201, .012, s + b * .184, .78 + a * .165, .45, s + b * .15, .014);
  }
  solid(.762, s, .46, .405);
  shadow(.981, s, 1.53, 1.13);
  disc(0xb4a898, 1.107, .763, s, .186, .006);
  for (let i = 0; i < 7; i++) ring(0xd5cabc, 1.107, .767, s, .122 + i * .01, .002, 0, halfPi);
  disc(0xb6aea1, 1.107, .805, s, .063, .077, .113);
  disc(0xeae3d5, 1.107, .844, s, .106, .003);
  rod(m.chrome, .984, .768, s + .077, 1.144, .768, s + .159, .006);
  plant(k, 1.43, .76, 3.17, .241);
}

function books(k, x, y, s, count) {
  const palette = [0x47535d, 0xefe9d4, 0xd8b37e, 0x81b3ac, 0x9d413a, 0xd9d3c5];
  for (let i = 0; i < count; i++) {
    const h = .157 + (i * 13 % 7) * .009, z = s + i * .032;
    k.box(palette[i % palette.length], x, y + h / 2, z, .143, h, .03);
    k.box(0xf6f1dc, x - .072, y + h * .75, z, .003, .01, .022);
  }
}

function bronzeStudy(k) {
  const { m, box, rounded, rod, disc, oval, solid, shadow } = k;
  box(0xdbcdb9, 1.371, .746, 4.461, .632, .044, 1.586);
  solid(1.371, 4.461, .632, 1.586);
  box(m.white, 1.386, .36, 5.214, .588, .72, .033);
  box(0x6a6862, 1.397, .372, 3.887, .547, .703, .396);
  for (let i = 0; i < 3; i++) box(m.gloss, 1.105, .159 + i * .222, 3.887, .031, .202, .394);
  shadow(1.298, 4.446, 1.161, 2.127);
  box(m.teal, 1.678, 1.514, 4.46, .032, 1.425, 1.578);
  for (const z of [3.696, 4.203, 4.711, 5.221]) box(m.white, 1.533, 1.998, z, .302, .464, .023);
  for (const y of [1.766, 2.226]) box(m.white, 1.533, y, 4.458, .306, .021, 1.552);
  box(0xe0b874, 1.532, 2.302, 4.438, .247, .134, .315);
  for (let i = 0; i < 3; i++) box(0x8e7042, 1.405, 2.246 + i * .014, 4.438, .007, .007, .314);
  books(k, 1.484, 1.778, 4.265, 12);
  books(k, 1.502, 1.778, 3.762, 3);
  plant(k, 1.477, 1.777, 4.849, .34);
  for (let i = 0; i < 16; i++) {
    const y = 1.842 - .026 * i;
    oval(i % 2 ? 0x366635 : 0x4c7c40, 1.347, y, 4.848 + .023 * Math.sin(i * 1.2), .046, .044, .059);
  }
  socket(k, 1.646, .918, 4.394, 1);
  for (let i = 0; i < 7; i++) {
    const s = 4.2 + .157 * (i % 3) + .04 * Math.sin(i), y = 1.211 + Math.floor(i / 3) * .173;
    box(0xf8f2e7, 1.652, y, s, .009, .115, .085, 0, 0, Math.sin(i + .5) * .32);
    disc(i % 2 ? 0xede29a : 0x773938, 1.641, y + .047, s, .011, .014);
    for (let j = 0; j < 3; j++) box(0x87908a, 1.647, y - .009 * j, s, .005, .003, .046);
  }
  box(0xf6e6b7, 1.318, .771, 4.633, .33, .007, .251);
  disc(m.dark, 1.492, .788, 4.195, .087, .035);
  rod(m.dark, 1.488, .798, 4.181, 1.522, 1.169, 4.19, .013);
  rod(m.dark, 1.522, 1.169, 4.19, 1.426, 1.186, 4.271, .016);
  rod(m.dark, 1.426, 1.186, 4.271, 1.371, 1.11, 4.307, .039, .088, 22);
  // Five-spoke black swivel chair beside the window.
  const x = .858, s = 4.599;
  for (let i = 0; i < 5; i++) {
    const a = i * Math.PI * .4, px = x + .293 * Math.cos(a), ps = s + .293 * Math.sin(a);
    rod(m.dark, x, .137, s, px, .073, ps, .018);
    oval(m.dark, px, .042, ps, .072, .084, .066);
  }
  disc(m.dark, x, .299, s, .036, .356);
  rounded(0x1f2025, x, .485, s, .48, .097, .471, .045);
  rod(m.dark, x - .21, .422, s, x - .266, .849, s, .026);
  rounded(m.dark, x - .258, .782, s, .059, .366, .434, .027, 0, .09);
  for (let i = 0; i < 13; i++) box(0x373a3d, x - .29, .789, s + (i - 6) * .027, .008, .323, .009, 0, .09);
  solid(x - .018, s, .565, .499);
  shadow(x, s, 1.16, 1.124);
}

export function furnishScape(k, spec) {
  const { m, box, rod, solid, rounded, shadow, patch, panel, print } = k;
  const { width, depth: d, bath } = spec;
  const side = width / 2;
  // Follow the scan's diagonal run from the en-suite reveal to the desk.
  // An orthogonal wardrobe here would cut off the view into the wet room.
  const s0 = bath.opening[1], s1 = 3.056, x0 = bath.partition, x1 = .385;
  const angle = -Math.atan2(x1 - x0, s1 - s0), len = Math.hypot(s1 - s0, x1 - x0);
  const dx = -Math.sin(angle), ds = Math.cos(angle);
  const front = (t, inset) => [x0 + t * dx + inset * ds, s0 + t * ds - inset * dx];
  const [cx, cs] = front(len / 2, 0);
  box(0x777777, cx, 1.107, cs, .043, 2.21, len, angle);
  solid(cx, cs, .075, len, angle);
  box(0xe7e6e1, .679, 1.104, 2.548, .564, 2.194, 1.022);
  // Close off the top of the tapered run above the angled cupboard doors.
  k.patch(m.white, 1, 1, (u, t) => [x0 + t * (x1 - x0) + u * (side - x0 - t * (x1 - x0)),
    2.214, s0 + t * (s1 - s0)]);
  box(m.white, .665, 1.095, s1, .57, 2.19, .024);
  box(m.white, .108, 1.102, s0 + .014, .175, 2.20, .026);
  for (let i = 0; i < 3; i++) {
    const [x, s] = front((i + .5) * len / 3, -.031);
    box(m.gloss, x, 1.125, s, .032, 2.147, len / 3 - .006, angle);
  }
  for (const offset of [-.055, .055]) {
    const [x, s] = front(len * 2 / 3 + offset, -.054);
    rod(m.steel, x, 1.026, s, x - .009, 1.026, s, .019);
    rod(m.dark, x - .01, 1.026, s, x - .012, 1.026, s, .012);
  }
  radiator(k, -.888, 2.403, .975, 1.64, 11, -1);
  for (const s of [1.359, 1.632]) {
    rod(m.chrome, -.962, 1.766, s, -.89, 1.766, s, .011);
    rod(m.chrome, -.892, 1.758, s, -.892, 1.792, s, .012);
  }
  const cork = print(256, 256, ctx => {
    ctx.fillStyle = '#b7ab96'; ctx.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 7400; i++) {
      ctx.fillStyle = i % 2 ? '#f5e9d72b' : '#2c1f151d';
      ctx.fillRect(i * 41.03 % 256, (i * i * .4923) % 256, 1.3, 1.6);
    }
  });
  box(0xac9f87, -.95, 1.479, 3.465, .027, 1.084, 1.236);
  panel(cork, -.935, 1.479, 3.465, 1.234, 1.08, halfPi);
  for (const y of [1.011, 1.95]) for (const s of [2.923, 4.003]) rod(m.steel, -.938, y, s, -.925, y, s, .009);
  box(m.white, -.922, 1.36, 3.813, .009, .306, .211);
  for (let j = 0; j < 5; j++) for (let i = 0; i < 7; i++) {
    box(m.dark, -.916, 1.269 + j * .046, 3.739 + i * .024, .005, .037, .014, 0, 0, .18 * Math.sin(i + j));
  }
  // Bed is crossways between the two side walls, with pillows on the right.
  const bedFront = d - 1.386;
  k.bed(0, d - .693, width, 1.386);
  shadow(0, bedFront + .206, 3.35, 1.01);
  box(0xedece5, 0, .193, d - .694, width - .036, .386, 1.364);
  rounded(m.blue, 0, .465, d - .702, width - .047, .281, 1.342, .107);
  for (const s of [d - 1.03, d - .406]) pillow(k, m.blue, .749, .746, s, .588, .324, .194, halfPi, .68, .018);
  patch(m.blue, 92, 72, (u, t) => {
    const fall = Math.max(0, .215 - t);
    const wave = .009 * Math.sin(u * 19 + t * 6) + .006 * Math.cos(t * 45 + u * 9);
    const sag = Math.sin(u * 23 + t * 4) * .016;
    return [(u - .5) * 1.891, .623 + wave + .018 * Math.sin(3.14 * u) - fall * 1.58,
      bedFront + .06 + (t - .215) * 1.62 + fall * 1.245 + sag, .92 + wave * 4, u * 1.86, t * 1.36];
  });
  scapeStudy(k, s1, bedFront);
}

function scapeStudy(k, start, end) {
  const { m, box, rounded, rod, disc, ring, solid, shadow, print, panel } = k;
  const mid = (start + end) / 2;
  box(m.white, .676, .734, mid, .578, .047, end - start);
  box(m.gloss, .676, .477, end - .092, .578, .946, .179);
  solid(.676, mid, .578, end - start);
  box(0xe1e0df, .949, 1.576, 4.26, .028, 1.271, 2.39);
  for (const y of [1.51, 1.829, 2.183]) box(m.gloss, .797, y, 4.294, .332, .029, 2.457);
  box(m.light, .704, 2.207, 4.294, .046, .011, 2.377);
  for (const s of [3.73, 4.578, 5.501]) box(m.white, .799, 1.672, s, .323, .308, .023);
  books(k, .766, 1.529, 4.043, 6);
  for (let i = 0; i < 4; i++) box([0x9a8d75, 0xf0d4a0, 0xcecbb8, 0x96a3b2][i], .746, 1.539 + .032 * i, 4.914, .176, .03, .242);
  box(0xe6cc24, .709, 1.639, 4.349, .061, .211, .142, 0, -.17);
  box(0xd1c4b8, .775, 1.94, 3.895, .253, .186, .381);
  box(0xb8a587, .903, 1.109, 4.107, .034, .342, .249);
  const art = print(128, 192, ctx => {
    ctx.fillStyle = '#f6f3eb'; ctx.fillRect(0, 0, 128, 192);
    ctx.fillStyle = '#ae5a58'; ctx.font = 'italic bold 16px serif'; ctx.textAlign = 'center';
    ctx.fillText('SO MUCH', 64, 26); ctx.fillText('LOVE', 64, 44);
    for (let i = 0; i < 12; i++) {
      ctx.fillStyle = ['#6884a2', '#8e9599', '#ded4be'][i % 3];
      ctx.fillRect(15 + i % 4 * 26, 60 + Math.floor(i / 4) * 39, 11, 26);
    }
  });
  panel(art, .883, 1.11, 4.107, .222, .31, -halfPi);
  disc(0xc9a16c, .527, 1.011, 4.079, .054, .117);
  disc(0x795b3f, .527, 1.07, 4.079, .046, .005);
  ring(0xc9a16c, .527, 1.009, 4.024, .034, .008, halfPi);
  // Open laptop, keyboard deck and folded headphones.
  box(m.steel, .621, .768, 3.614, .265, .017, .365);
  box(m.dark, .668, .778, 3.614, .136, .005, .331);
  for (let i = 0; i < 11; i++) box(0xbab9b1, .671, .781, 3.482 + i * .027, .134, .002, .002);
  box(0x949696, .555, .778, 3.614, .067, .004, .116);
  box(m.steel, .779, .885, 3.614, .014, .245, .366, 0, -.234);
  box(0x202331, .77, .885, 3.614, .009, .221, .347, 0, -.234);
  ring(0xd7b1a6, .781, .789, 3.263, .075, .011, 0, halfPi);
  for (const s of [3.218, 3.316]) rod(0xcca091, .702, .799, s, .702, .799, s + .021, .041);
  // Flat woven checker rug with fringe, between the radiator and the bed.
  const rug = print(512, 256, ctx => {
    for (let i = 0; i < 8; i++) for (let j = 0; j < 5; j++) {
      ctx.fillStyle = [[ '#f2e9db', '#dbc8b0' ], [ '#dbc8b0', '#b9a28d' ]][i % 2][j % 2];
      ctx.fillRect(i * 64, j * 52, 64, 52);
    }
    for (let i = 0; i < 512; i += 2) {
      ctx.fillStyle = '#69493026'; ctx.fillRect(i, 0, 1, 256);
      ctx.fillStyle = '#fff8e652'; ctx.fillRect(0, i, 512, 1);
    }
  });
  panel(rug, 0, .007, 3.632, 1.51, .936, 0, -halfPi);
  for (let i = 0; i < 62; i++) box(0xb2997e, -.789, .006, 3.18 + .01485 * i, .06 + .02 * Math.sin(i * 47), .006, .008);
  // Sled-frame chair tucked in at a slight angle; pale yellow cushion.
  for (const side of [-1, 1]) {
    const s = 3.6 + side * .192;
    rod(0x544d42, -.085, .021, s, .383, .021, s, .016);
    rod(0x544d42, -.085, .021, s, -.012, .47, s, .016);
    rod(0x544d42, .383, .021, s, .328, .47, s, .016);
  }
  rounded(0x83796b, .167, .467, 3.604, .425, .048, .408, .023, -.09);
  rounded(0x827968, -.046, .636, 3.625, .046, .351, .417, .02, -.09, .187);
  rounded(0xd6d192, -.068, .666, 3.597, .138, .382, .393, .065, -.11, .259, .131);
  solid(.133, 3.603, .536, .444, -.09);
  shadow(.105, 3.583, 1.026, .894, .013);
}
