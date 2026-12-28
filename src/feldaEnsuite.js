import { shower, toilet, mirror } from './roomBathrooms.js';
import { socket } from './roomFurniture.js';
import { cloth, pillow, postcards, run } from './tourDetails.js';
import { buildClusterApartment } from './apartmentKit.js';

// Yugo Felda House, level '5 bed upper floor'.
// The scan's 3.35 m bedroom span starts beyond the entrance and bathroom.
export const feldaEnsuite = {
  id: 'felda-ensuite', name: 'Felda House · Upper Floor En-suite', tourTitle: 'Upper Floor En-suite',
  detail: '5-bed flat · full walkthrough', tag: 'FELDA HOUSE · FLAT 504',
  apartment: true, flatPrefix: '504',
  representative: true, note: '5-bed flat · Est. 18.7 × 7.3 m',
  width: 2.48, depth: 5.54, height: 2.45, origin: 4200, carpet: true,
  entry: { x: -.48, s: 1.84, yaw: .135, pitch: -.122, eye: 1.35 },
  door: -.701, window: .06, windowWidth: 1.69,
  bath: { partition: -.152, end: 2.19, opening: [.28, 1.22] },
  fit(k, spec) {
    k.m.carpet.color.setRGB(1.37, 1.36, 1.46);
    bathroom(k, spec);
    bed(k, spec);
    study(k, spec);
    buildClusterApartment(k, spec, {
      isRaffles: false, flatPrefix: '504',
      roomW: spec.width, roomD: spec.depth,
      partyT: 0.12, wallT: 0.14, corridorMinS: -1.78, kitchenW: 5.70
    });
  }
};

function bathroom(k, spec) {
  const { box, rounded, disc, rod, panel, patch, solid, lamp, m } = k;
  const { partition: p, end, opening: [a, b] } = spec.bath;
  const r = spec.width / 2, h = spec.height, mid = (r + p) / 2;
  const wall = m.tile.clone();
  // Longer, horizontally laid ceramics, not the square stone floor tiles.
  for (const map of ['map', 'normalMap', 'roughnessMap', 'aoMap']) {
    if (!wall[map]) continue;
    wall[map] = wall[map].clone();
    wall[map].repeat.set(.59, .92);
  }
  const stone = m.tile.clone();
  stone.color.setHex(0xa79c8c);
  box(stone, mid, .001, end / 2, r - p, .014, end);
  box(wall, mid, h / 2, .023, r - p, h, .046);
  box(wall, r - .02, h / 2, end / 2, .04, h, end);
  box(wall, mid, h / 2, end - .05, r - p, h, .08);
  box(m.white, mid, h / 2, end - .008, r - p, h, .016);
  solid(mid, end - .047, r - p, .094);
  for (const [s0, s1] of [[0, a], [b, end]]) {
    box(m.white, p, h / 2, (s0 + s1) / 2, .088, h, s1 - s0);
    solid(p, (s0 + s1) / 2, .088, s1 - s0);
  }
  box(m.white, p, (h + 2.08) / 2, (a + b) / 2, .088, h - 2.08, b - a);
  for (const s of [a, b]) {
    box(0xe9e5db, p, 1.044, s, .135, 2.088, .048);
    solid(p, s, .135, .048);
  }
  box(0xe9e5db, p, 2.073, (a + b) / 2, .135, .055, b - a);
  box(0x413b36, p, .011, (a + b) / 2, .117, .018, b - a);
  // Pale timber edge to the open white door and two chrome lever handles.
  // Angled closer to the bathroom partition so the straight walkway from spawn to the corridor is generous and unobstructed.
  const d0x = p - .052, d0s = a, d1x = -.42, d1s = .89;
  const dLen = Math.hypot(d1x - d0x, d1s - d0s);
  const ddx = (d1x - d0x) / dLen, dds = (d1s - d0s) / dLen;
  const dnx = -dds, dns = ddx;
  run(k, m.white, d0x, d0s, d1x, d1s, 1.033, 2.05, .041, true);
  run(k, 0xd5b27d, d1x + ddx * .002, d1s + dds * .002, d1x - ddx * .01, d1s - dds * .01, 1.033, 2.05, .044);
  const hPos = dLen - .09, hbx = d0x + ddx * hPos, hbs = d0s + dds * hPos;
  rod(m.chrome, hbx - dnx * .042, 1, hbs - dns * .042, hbx + dnx * .042, 1, hbs + dns * .042, .015);
  for (const sgn of [-1, 1]) {
    rod(m.chrome, hbx + dnx * sgn * .042, 1, hbs + dns * sgn * .042,
      hbx + dnx * sgn * .042 - ddx * .11, 1, hbs + dns * sgn * .042 - dds * .11, .012);
  }
  disc(m.steel, d1x + ddx * .02, .004, d1s + dds * .02, .038, .008);
  box(m.white, -r + .012, 1.09, 1.62, .024, 1.78, .458);
  mirror(k, -r + .026, 1.09, 1.62, .437, 1.75, Math.PI / 2, true);
  solid(-r + .016, 1.62, .032, .458);
  // The double wardrobe is recessed *beside* the shower. Its face looks
  // across the entrance, keeping the bedroom wall flush behind the bed.
  const z = (end + b) / 2;
  box(wall, .138, h / 2, z, .487, h, end - b);
  solid(.138, z, .487, end - b);
  box(0x605e58, p - .055, 1.104, z, .029, 2.208, end - b - .026);
  for (const side of [-1, 1]) {
    box(m.gloss, p - .083, 1.133, z + side * .233, .028, 2.139, .458);
    rod(m.chrome, p - .118, .942, z + side * .046, p - .118, 1.25, z + side * .046, .008);
    for (const y of [.942, 1.25]) rod(m.chrome, p - .118, y, z + side * .046, p - .094, y, z + side * .046, .007);
  }
  solid(p - .08, z, .094, end - b);
  box(m.white, p - .077, 2.215, z, .04, .025, end - b);
  box(wall, .86, h / 2, .16, .69, h, .23);
  solid(.86, .16, .69, .23);
  toilet(k, .862, .54);
  rod(m.chrome, .853, 1.002, .276, .853, 1.002, .285, .035);
  rod(m.chrome, 1.176, .74, .501, 1.176, .74, .66, .009);
  rod(m.white, 1.15, .686, .522, 1.15, .686, .632, .052, .052, 24);

  // A shaped china rim with a hollow bowl, slotted waste and exposed trap.
  const cx = .205, cs = .255;
  const profile = [[.001,.679],[.122,.681],[.2,.743],[.26,.777],[.27,.837],[.257,.858],
    [.222,.858],[.205,.833],[.158,.758],[.084,.716],[.001,.71]];
  patch(m.gloss, 42, profile.length - 1, (u, t) => {
    const [rad, y] = profile[Math.round(t * (profile.length - 1))], angle = u * Math.PI * 2;
    return [cx + rad * Math.cos(angle), y, cs + .748 * rad * Math.sin(angle), 1 - .29 * t];
  });
  rounded(m.gloss, cx, .81, .112, .499, .094, .126, .027);
  solid(cx, .244, .544, .451);
  disc(m.chrome, cx, .715, cs, .029, .008);
  disc(m.chrome, cx, .536, cs, .03, .294);
  rod(m.chrome, cx, .491, cs, .514, .491, cs, .021);
  disc(m.chrome, cx, .919, .107, .026, .126, .021);
  rod(m.chrome, cx, .949, .107, cx, .917, .22, .015);
  rounded(m.chrome, cx, .99, .145, .033, .013, .089, .006, 0, 0, -.17);
  rounded(0xdac997, .342, .869, .106, .105, .02, .079, .01);
  disc(0x858077, .081, .911, .112, .034, .109, .039);
  disc(0x524e4a, .081, .966, .112, .033, .003);
  box(m.steel, cx, 1.617, .093, .567, .85, .095);
  mirror(k, cx, 1.617, .143, .547, .833, Math.PI, true);
  for (let i = 0; i < 3; i++) box(m.chrome, .419 + i * .006, 1.617, .146, .003, .815, .004);
  box(m.glass, cx, 1.105, .14, .554, .011, .186);
  box(0x83a798, cx, 1.106, .233, .554, .01, .003);
  for (const x of [.018, .394]) rod(m.chrome, x, 1.09, .047, x, 1.09, .125, .009);
  box(m.white, .504, 1.155, .159, .021, .133, .08);
  for (const s of [.143, .175]) box(0x464440, .492, 1.136, s, .003, .009, .004);
  shower(k, .794, 1.682, .807, .825, true);
  // Wire basket and chrome ladder on the service wall, botanical hand towel.
  for (const y of [1.32, 1.4]) {
    rod(m.chrome, .959, y, 2.077, 1.175, y, 1.856, .005);
    for (let i = 0; i <= 6; i++) rod(m.chrome, .959 + .036 * i, y, 2.077 - .037 * i, 1.175, y, 2.077 - .037 * i, .003);
  }
  for (const s of [.717, 1.211]) disc(m.chrome, 1.142, 1.103, s, .015, .945);
  for (let i = 0; i < 18; i++) {
    const y = .662 + .043 * i + .073 * Math.floor(i / 7);
    rod(m.chrome, 1.142, y, .718, 1.142, y, 1.21, .011);
  }
  const towel = cloth(k, '#f4ecd8', g => {
    for (let i = 0; i < 16; i++) {
      g.beginPath(); g.fillStyle = i % 2 ? '#c1ad4a' : '#9da355';
      g.ellipse(32 + i % 4 * 64, 32 + Math.floor(i / 4) * 64, 11, 25, i % 2 ? .54 : -.54, 0, Math.PI * 2); g.fill();
    }
  });
  patch(towel, 30, 14, (u, t) => {
    const fold = Math.sin(u * 24 + t);
    return [1.102 + .011 * fold + .029 * t ** 15, .736 + t * .621 + .009 * fold, .877 + u * .286, .89 + .12 * fold, u, t * 1.98];
  });
  solid(1.151, .969, .112, .53);
  disc(m.white, .564, h - .034, .824, .151, .067);
  disc(m.light, .564, h - .075, .824, .143, .021);
  lamp(.45, h - .38, .966, 2.19, 0xfff3dd, 2.77);
}

function bed(k, spec) {
  const { box, rounded, rod, disc, oval, shadow, solid, patch, m } = k;
  const head = spec.bath.end + .061, x = .614, s = head + .95;
  k.bed(x, s, 1.249, 1.953);
  shadow(x, s, 1.88, 2.65);
  box(0xbcb5aa, x, .065, s, 1.142, .13, 1.827);
  box(m.white, x, .218, s, 1.195, .298, 1.9);
  for (const z of [s - .473, s + .473]) {
    box(0xe9e5db, .008, .22, z, .022, .277, .934);
    rounded(0xbcb5aa, -.005, .343, z, .009, .014, .147, .004);
  }
  rounded(m.white, x, .452, s, 1.198, .189, 1.9, .06);
  const headboard = cloth(k, '#b8a693');
  rounded(headboard, .555, .731, head - .029, 1.355, .733, .053, .023);
  box(m.white, -.039, 1.074, head, .068, .025, .003);
  box(m.white, .112, .818, head + .008, .145, .083, .019);
  box(0x9d958c, .112, .818, head + .019, .025, .052, .009);
  socket(k, 1.225, .363, 4.884, 1);
  // Padded duvet with small, recessed waffle checks over the full drape.
  const ivory = cloth(k, '#f3ece1', g => {
    for (let i = 0; i < 16; i++) for (let j = 0; j < 16; j++) {
      g.fillStyle = '#d4cbbf'; g.fillRect(i * 16 + 2, j * 16 + 2, 11, 11);
      g.fillStyle = '#eee7db'; g.fillRect(i * 16 + 4, j * 16 + 4, 9, 9);
    }
  });
  const velvet = cloth(k, '#416452', g => {
    for (let i = 0; i < 280; i++) {
      g.fillStyle = i % 2 ? '#c3d6af12' : '#001e130f';
      g.beginPath(); g.ellipse(i * 41 % 256, i * i * 19 % 256, 8, 24, i * 1.175, 0, Math.PI * 2); g.fill();
    }
  });
  function drape(mat, start, span, drop, lift) {
    patch(mat, 58, 46, (u, t) => {
      const a = u * (1.19 + drop) - drop, b = start + span * t;
      const side = Math.max(0, -a), foot = Math.max(0, b - 1.865);
      const ripple = .012 * Math.sin(31 * u + 11 * t) + .008 * Math.cos(37 * t - 19 * u);
      const fold = .021 * Math.sin(58 * t + u) * Math.min(1, side * 4);
      const y = .598 + lift + ripple - Math.hypot(side, foot) * .83;
      return [.037 + Math.max(0, a) - (.071 + lift * .67) * (1 - Math.exp(-side * 18)) + fold,
        y, head + Math.min(b, 1.865) + (.091 + lift) * (1 - Math.exp(-foot * 17)) + ripple,
        1 + ripple * 4 - .41 * side - .25 * foot, a * 2.52, b * 2.52];
    });
  }
  drape(ivory, .153, 1.911, .286, 0);
  drape(velvet, 1.224, 1.012, .479, .035);
  const embroidered = cloth(k, '#f6f2e7', g => {
    g.strokeStyle = '#ac894d'; g.lineWidth = 2;
    for (let j = 0; j < 3; j++) {
      g.beginPath(); g.moveTo(5 + j * 93, 10); g.lineTo(72 + j * 93, 250); g.stroke();
      for (let i = 0; i < 8; i++) {
        g.beginPath(); g.ellipse(10 + j * 93 + 8.3 * i + (i % 2 ? 11 : -11), 24 + i * 29, 6, 18, i % 2 ? -.52 : .89, 0, Math.PI * 2); g.stroke();
      }
    }
  });
  for (const sign of [-1, 1]) pillow(k, embroidered, x + sign * .291, .761, head + .183, .589, .414, .237, sign * .047, .47);
  pillow(k, cloth(k, '#087e64'), .629, .823, head + .405, .471, .502, .22, .064, .22, .126);
  // Slim chrome bedside spotlight above the headboard.
  rod(m.chrome, .823, 1.42, head - .068, .823, 1.42, head - .027, .046, .046, 24);
  rod(m.chrome, .823, 1.42, head - .025, .823, 1.452, head + .058, .009);
  rod(m.steel, .823, 1.452, head + .058, .798, 1.394, head + .088, .024, .031, 24);
  rod(m.light, .798, 1.394, head + .088, .796, 1.39, head + .09, .027);
  box(0xbca88e, -.074, .373, head + .187, .17, .044, .376);
  box(0xbca88e, -.074, .209, head + .013, .17, .33, .022);
  solid(-.074, head + .187, .17, .376);
  for (let i = 0; i < 3; i++) box([0xe7d9bb, 0xb3946e, 0x5a4a3e][i], -.07, .032 + .036 * i, head + .142, .14, .033, .214);
  // Twin bells on the narrow bedside clock.
  const z = head + .176;
  disc(m.steel, -.075, .399, z, .043, .009);
  rod(m.steel, -.075, .475, z - .027, -.075, .475, z + .027, .065, .065, 28);
  rod(m.white, -.075, .475, z + .027, -.075, .475, z + .031, .057, .057, 28);
  for (const dx of [-.04, .04]) oval(m.steel, -.075 + dx, .535, z, .059, .038, .043, 0, dx * 14);
  for (let i = 0; i < 12; i++) {
    const a = Math.PI * i / 6;
    box(m.dark, -.075 + .048 * Math.sin(a), .475 + .048 * Math.cos(a), z + .032, .002, .007, .002, 0, -a);
  }
  rod(m.dark, -.075, .475, z + .034, -.044, .491, z + .034, .002);
  rod(m.dark, -.075, .475, z + .034, -.097, .502, z + .034, .002);
}

function study(k, spec) {
  const { m, box, rounded, disc, rod, oval, solid, shadow, panel, patch } = k;
  const left = -spec.width / 2, start = 3.51, end = spec.depth - .12, z = (start + end) / 2;
  const oak = m.oak.clone(); oak.color.setHex(0xe5c7a6);
  box(oak, left + .283, .747, z, .566, .035, end - start);
  box(oak, left + .014, .81, z, .026, .097, end - start);
  box(m.white, left + .275, .361, start + .015, .55, .722, .03);
  box(m.white, left + .273, .361, end - .016, .545, .722, .032);
  box(0xbeb9b0, left + .264, .364, start + .237, .498, .716, .422);
  for (let i = 0; i < 3; i++) box(m.white, left + .528, .169 + .223 * i, start + .237, .028, .208, .411);
  solid(left + .283, z, .566, end - start);
  shadow(left + .21, z, .98, 2.395);
  box(0xe8bc00, left + .016, 1.523, z, .03, 1.302, end - start);
  box(m.white, left + .026, .945, z, .051, .114, end - start);
  for (const s of [4.041, 4.282, 4.516]) socket(k, left + .055, .947, s, -1);
  for (const y of [1.716, 2.163]) box(m.white, left + .163, y, z, .326, .026, end - start);
  for (let i = 0; i < 4; i++) box(m.white, left + .163, 1.942, start + i * (end - start) / 3, .325, .451, .023);
  // Objects from the reverse sweep: clock, files, books, photos and memo cards.
  for (let i = 0; i < 14; i++) {
    const s = 3.633 + i * .035, h = .231 + .034 * Math.sin(i * 4);
    box([0xcbac7b, 0x656452, 0x517489, 0xe9e3ce][i % 4], -1.043, 1.73 + h / 2, s, .182, h, .033);
    box(0xf9eed8, -.95, 1.805, s, .006, .016, .028);
  }
  for (let i = 0; i < 3; i++) {
    const s = 4.871 + i * .132;
    box(0xd8c6a9, -1.057, 1.89, s, .217, .31, .123);
    rod(m.dark, -.95, 1.81, s, -.944, 1.81, s, .016);
  }
  const cards = postcards(k);
  for (let i = 0; i < 7; i++) {
    const s = 3.747 + .218 * i, y = 1.254 + .205 * Math.abs(Math.sin(i * 4));
    if (i % 2) panel(cards[i % 3], -1.204, y, s, .141, .108, Math.PI / 2);
    else {
      box(i === 2 ? 0xedb3ac : m.white, -1.204, y, s, .005, .118, .094, 0, 0, .14 * Math.cos(i));
      for (let j = 0; j < 5; j++) box(0x747671, -1.2, y + .019 - j * .011, s, .004, .002, .062, 0, 0, .13);
    }
    rod(i % 2 ? 0x877b93 : 0x823635, -1.2, y + .048, s, -1.193, y + .048, s, .011);
  }
  // Ribbed ceramic pot and layered, pointed leaves.
  const px = -1.024, ps = 3.784;
  shadow(px, ps, .285, .263, .766);
  disc(m.white, px, .829, ps, .063, .125, .074);
  disc(0x372926, px, .891, ps, .068, .004);
  for (let i = 0; i < 32; i++) {
    const a = i * Math.PI / 16;
    rod(0xe8ddcc, px + .064 * Math.cos(a), .77, ps + .064 * Math.sin(a), px + .074 * Math.cos(a), .89, ps + .074 * Math.sin(a), .003);
  }
  const leaf = cloth(k, '#295836');
  for (let i = 0; i < 13; i++) patch(leaf, 6, 8, (u, t) => {
    const a = i * 2.4, bend = t * t * (.071 + .038 * Math.sin(i)), side = (u - .5) * .055 * Math.sin(3.14 * t);
    return [px + bend * Math.cos(a) + side * Math.sin(a), .886 + t * (.131 + .052 * Math.cos(i)) - .014 * Math.abs(u - .5),
      ps + bend * Math.sin(a) - side * Math.cos(a), .72 + .4 * t + .25 * Math.abs(u - .5)];
  });
  for (let i = 0; i < 3; i++) box([0xc3a39d, 0x945a62, 0xd8d6d4][i], -1.041, .782 + .033 * i, 4.114, .226, .032, .285, i * .026);
  disc(0x383536, -1.027, .777, 5.198, .097, .024);
  rod(0xc3964b, -1.027, .787, 5.198, -1.027, 1.233, 5.198, .009);
  rod(m.dark, -1.027, 1.233, 5.198, -.924, 1.244, 5.086, .011);
  rod(m.dark, -.924, 1.244, 5.086, -.861, 1.12, 5.015, .029, .08, 24);
  rod(m.light, -.861, 1.12, 5.015, -.858, 1.115, 5.012, .071);
  // Push the chair slightly under the desk, clear of the main walking path.
  const x = -.589, s = 4.611;
  solid(x, s, .469, .464);
  shadow(x, s, .92, .86);
  for (let i = 0; i < 5; i++) {
    const a = i * 2 * Math.PI / 5, xx = x + .238 * Math.cos(a), ss = s + .238 * Math.sin(a);
    rod(m.dark, x, .131, s, xx, .074, ss, .017, .013);
    oval(m.dark, xx, .044, ss, .064, .083, .064);
  }
  disc(m.dark, x, .263, s, .032, .344);
  const navy = cloth(k, '#353844');
  rounded(navy, x, .46, s, .445, .086, .463, .041);
  rod(m.dark, x + .161, .41, s, x + .213, .606, s, .022);
  patch(navy, 22, 16, (u, t) => {
    const curve = 4 * (u - .5) ** 2;
    return [x + .207 + .05 * t - curve * .063, .51 + .361 * t - .047 * curve * t ** 4, s + (u - .5) * .465, .76 + .2 * t];
  });
}
