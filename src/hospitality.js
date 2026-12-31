import * as THREE from 'three';
import { roomKit } from './roomKit.js';

// Shared furnishings for the glazed ground floor on Olympic Way. In local
// coordinates +x points towards the stadium, +s towards the back of the unit.
export const hotelFront = {
  hotel: 171.5, cafe: 192.4, grocery: 214.6, glassX: -25
};

export function groundFloor(spec, surfaces) {
  const k = roomKit(spec, surfaces);
  const { m, box, patch, panel, print, solid } = k;
  const { width: w, depth: d, height: h, entryX: door, floorBreak } = spec;
  const half = w / 2;
  const cafe = spec.id === 'costa';
  const frame = 0x26292a;
  const fade = a => 1 - .34 * Math.exp(-Math.max(0, a) * 7);
  const edge = (x, y, s) => fade(Math.min(half - Math.abs(x), s, d - s, y, h - y));
  const stone = m.tile.clone();
  stone.color.setHex(cafe ? 0xaba49b : 0xe9e0cd);
  stone.roughness = .59;
  m.oak.color.setRGB(cafe ? .83 : 1.28, cafe ? .67 : 1.1, cafe ? .57 : .98);
  m.brass = m.chrome.clone();
  m.brass.color.setHex(0xe4ac74);
  m.brass.roughness = .32;
  // Build the floor last, once the furniture has supplied its footprints.
  function floor(from, to, mat) {
    if (to <= from) return;
    patch(mat, Math.ceil((to - from) * 7), Math.ceil(d * 7), (u, t) => {
      const x = from + (to - from) * u, s = t * d;
      const light = (.85 + .61 * Math.exp(-s * .52)) * edge(x, 1, s);
      return [x, 0, s, light * k.floorShade(x, s), x * .64, s * .49];
    });
  }
  for (const side of [-1, 1]) {
    patch(spec.wall, 28, 16, (u, v) => {
      const s = (side === 1 ? 1 - u : u) * d, y = v * h;
      return [side * half, y, s, edge(0, y, s) * (1.2 - .35 * s / d)];
    });
    box(frame, side * (half - .025), .062, d / 2, .05, .124, d);
  }
  patch(spec.wall, 64, 18, (u, v) => {
    const x = (u - .5) * w, y = v * h;
    return [x, y, d, edge(x, y, 1)];
  });
  box(frame, 0, .062, d - .027, w, .124, .054);
  patch(cafe ? 0x36302b : 0xf3efe7, 64, 36, (u, v) => {
    const x = (u - .5) * w, s = (1 - v) * d;
    return [x, h, s, edge(x, 1, s) * (1.12 - .24 * s / d)];
  });
  const doorHalf = cafe ? .96 : 1.32;
  // Floor-to-ceiling street glazing. A second depth plane carries the distant
  // buildings. The pavements and benches between the two move in parallax.
  streetWindow(k, w, h);
  for (const [a, b] of [[-half, door - doorHalf], [door + doorHalf, half]]) {
    const bays = Math.ceil((b - a) / (cafe ? 2 : 2.45)), step = (b - a) / bays;
    for (let i = 0; i <= bays; i++) {
      const x = a + i * step;
      box(frame, x, h / 2, .082, .07, h, .16);
      if (i === bays) continue;
      const cx = x + step / 2;
      if (!cafe) {
        const drop = .9 + .24 * ((i + 1) % 3);
        box(0xe2d6c1, cx, h - drop / 2, .196, step - .047, drop, .028);
        box(m.steel, cx, h - drop, .2, step - .035, .025, .04);
      }
      box(frame, cx, .11, .084, step, .15, .16);
      box(frame, cx, 2.66, .05, step, .064, .096);
    }
  }
  const dotFilm = print(512, 64, g => {
    for (let i = 0; i < 16; i++) {
      g.fillStyle = '#ffffffc9';
      g.beginPath(); g.arc(16 + i * 32, 32, 9.5, 0, Math.PI * 2); g.fill();
    }
  }, true);
  dotFilm.transparent = true;
  dotFilm.depthWrite = false;
  for (let x = -half + .8; x < half; x += 1.6) {
    panel(dotFilm, x, 1.34, .018, 1.6, .2, Math.PI);
  }
  box(frame, door, 2.59, .12, doorHalf * 2, .16, .24);
  if (cafe) {
    for (const i of [-1, 1]) {
      box(frame, door + .023 * i, 1.25, .085, .04, 2.5, .14);
      box(m.steel, door + .126 * i, 1.2, .185, .031, .67, .065);
    }
  } else {
    k.disc(frame, door, 2.49, .03, doorHalf, .14);
    k.disc(m.light, door, 2.41, .03, doorHalf * .93, .018);
    k.disc(m.steel, door, 1.21, .03, .057, 2.42);
    // Stationary revolving door with an opening towards the lobby.
    for (const sign of [-1, 1]) {
      const theta = sign * .57;
      box(m.glass, door + sign * .537, 1.22, .37, 1.24, 2.36, .021, theta);
      box(frame, door + sign * 1.05, 1.22, .69, .034, 2.39, .037);
      solid(door + sign * .53, .36, 1.24, .04, theta);
    }
  }
  k.group.userData.glazedFront = true;
  for (const x of [-.3 * w, .24 * w]) k.windowLight(x, h * .65, .25, cafe ? 8 : 18, 0xe5f2ff, 8.5);
  k.finishGroundFloor = () => {
    floor(-half, floorBreak, stone);
    floor(floorBreak, half, m.oak);
    const built = k.flush();
    // Public rooms use axis-aligned sliding. Bound each rotated footprint
    // including the visitor clearance, keeping the small fittings decorative.
    built.obstacles = built.obstacles.map(({ x, s, cos, sin, halfX, halfS }) => {
      const a = Math.abs(cos) * halfX + Math.abs(sin) * halfS + .12;
      const b = Math.abs(sin) * halfX + Math.abs(cos) * halfS + .12;
      return [x - a, x + a, s - b, s + b];
    });
    return built;
  };
  return k;
}

export function streetWindow(k, w, h) {
  const { m, box, panel, print, rod } = k;
  const sky = print(2048, 512, (g, width, height) => {
    const grad = g.createLinearGradient(0, 0, 0, height);
    grad.addColorStop(0, '#bad9eb'); grad.addColorStop(.68, '#fdfbf4'); grad.addColorStop(1, '#e8e4de');
    g.fillStyle = grad; g.fillRect(0, 0, width, height);
    for (let i = 0; i < 13; i++) {
      const x = i * 164, y = 116 + 72 * Math.sin(i * 5);
      g.fillStyle = ['#b49079', '#d2cac1', '#bb8b74', '#bbb7af'][i % 4];
      g.fillRect(x, y, 164, height - y);
      for (let j = 0; j < 5; j++) for (let z = y + 14; z < 424; z += 45) {
        g.fillStyle = (j + i) % 3 ? '#8298a7' : '#697b88';
        g.fillRect(x + 10 + j * 31, z, 17, 28);
        g.fillStyle = '#c9d6d9'; g.fillRect(x + 11 + j * 31, z + 1, 15, 5);
      }
      g.fillStyle = '#586269'; g.fillRect(x, 443, 164, 69);
      g.fillStyle = '#a4b0b3';
      for (let j = 0; j < 6; j++) g.fillRect(x + 3 + j * 27, 465, 24, 42);
    }
  }, true);
  const paving = new THREE.MeshBasicMaterial({ color: 0xcac8c0, vertexColors: true });
  panel(sky, 0, 11.9, -35, 100, 24, Math.PI);
  box(paving, 0, -.11, -18, 110, .2, 36.1);
  // Return planes fill the acute sightlines along the shopfront.
  for (const side of [-1, 1]) panel(sky, side * (w / 2 + 5), 10, -17.5, 35, 20, -side * Math.PI / 2);
  panel(paving, 0, 21, -17.5, 110, 36, 0, Math.PI / 2);
  panel(m.glass, 0, h / 2, 0, w, h, Math.PI);
  const foliage = print(512, 512, (g, width, height) => {
    let n = 813;
    const random = () => (n = (n * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < 2500; i++) {
      const t = random() * Math.PI * 2, r = random() * .42;
      g.fillStyle = ['#75845a', '#627445', '#798d5e', '#92a76a', '#b6be82'][Math.floor(random() * 5)];
      g.beginPath();
      g.ellipse((.5 + Math.cos(t) * r) * width, (.5 + Math.sin(t) * r) * height, 3 + 12 * random(), 3 + 10 * random(), t, 0, Math.PI * 2);
      g.fill();
    }
  }, true);
  foliage.alphaTest = .5;
  for (let i = -2; i <= 2; i++) {
    const x = i * 7.3 + .94, s = -11 - Math.cos(i * 7) * 3;
    rod(0x604c3e, x, 0, s, x, 4.5, s, .16, .091, 10);
    for (let j = 0; j < 5; j++) {
      const dx = Math.sin(i + j * 2.38) * 1.4;
      rod(0x655645, x, 1.9, s, x + dx, 4.1 + j * .39, s, .07, .018, 8);
      panel(foliage, x + dx, 4.1 + j * .39, s - j * .26, 3.4, 3.66, Math.PI + dx * .26);
    }
    box(0x555453, x, .27, s, 2.6, .54, 1.44);
    box(0xbe8053, x, .55, s, 2.72, .07, 1.55);
    rod(m.steel, x + 3.8, 0, -8.5, x + 3.8, 6, -8.5, .075, .045);
  }
}

// Three nested skins give the chair a changing section from the armrests
// into the high back and a continuous rolled edge. The open side faces -s.
export function loungeChair(k, x, s, yaw, fabric, scale = 1, high = 0, leg = 0xe7cfac) {
  const co = Math.cos(yaw), si = Math.sin(yaw);
  const local = (u, y, v) => [x + (u * co - v * si) * scale, y, s + (u * si + v * co) * scale];
  const seat = .435, span = .268 * scale;
  function rim(u, v, t) {
    const a = (u - .5) * 3.94, depth = Math.cos(a);
    const radius = .236 + v * .032 + t * .045;
    const rise = .13 + (.23 + high) * Math.pow(Math.max(0, (depth + .39) / 1.39), 1.74);
    const height = seat - .073 + rise * v + .019 * Math.sin(Math.PI * t) * v;
    return [...local(Math.sin(a) * radius, height, depth * radius + v * .064),
      .7 + v * .29 + Math.sin(Math.PI * t) * .09, u, v];
  }
  k.patch(fabric, 28, 8, (u, v) => rim(u, v, 0));
  k.patch(fabric, 28, 8, (u, v) => rim(1 - u, v, 1));
  k.patch(fabric, 28, 5, (u, v) => rim(u, 1, v));
  for (const side of [0, 1]) k.patch(fabric, 4, 8, (u, v) => rim(side, v, side ? u : 1 - u));
  k.rounded(fabric, x, seat - .023, s, span * 1.97, .102, span * 1.8, .048, yaw);
  for (const i of [-1, 1]) for (const j of [-1, 1]) {
    const a = local(.211 * i, .01, .195 * j);
    k.rod(leg, ...a, ...local(.142 * i, .39, .125 * j), .013, .023, 12);
  }
  k.shadow(x, s, 1.08 * scale, 1.14 * scale);
  k.solid(x, s, span * 1.95, span * 1.98, yaw);
}

export function pedestal(k, x, s, r, h, top, base = 0x292b2d) {
  k.disc(top, x, h - .021, s, r, .042, r + .001);
  k.lathe(base, x, 0, s, [[.006, .004], [r * .62, .004], [r * .62, .018],
    [r * .55, .024], [.072, .029], [.042, .046], [.033, .087], [.033, h - .07],
    [.091, h - .051], [r * .4, h - .049], [r * .4, h - .042]]);
  k.shadow(x, s, 1.15, 1.15);
  k.solid(x, s, r * 1.65, r * 1.65);
}

export function tableSet(k, x, s, yaw, fabric, top, count = 3) {
  const r = count === 2 ? .34 : .44;
  pedestal(k, x, s, r, .743, top);
  for (let i = 0; i < count; i++) {
    const a = yaw + i * 2 * Math.PI / count;
    loungeChair(k, x + Math.sin(a) * (r + .215), s + Math.cos(a) * (r + .215), -a, fabric, .92);
  }
}

export function cup(k, x, y, s, ceramic, yaw = 0, coffee = true) {
  k.lathe(ceramic, x, y, s, [[0, 0], [.027, 0], [.031, .005], [.038, .019],
    [.044, .058], [.044, .071], [.041, .073], [.039, .071], [.037, .025], [0, .011]], 28);
  const points = [];
  for (let j = 0; j <= 6; j++) {
    const a = j * Math.PI / 6, dx = .039 + .028 * Math.sin(a);
    points.push([x + dx * Math.cos(yaw), y + .039 + .022 * Math.cos(a), s + dx * Math.sin(yaw)]);
  }
  k.tube(ceramic, points, .004, 13, 6);
  if (coffee) {
    k.disc(0xb67841, x, y + .061, s, .039, .003);
    for (let i = 0; i < 4; i++) {
      k.disc(0xf6e8ca, x - .012 + .008 * i, y + .063 + i * .0004, s, .018 - .002 * i, .001);
    }
  }
}

export function downlight(k, x, s, h, radius = .068) {
  k.box(0x302d28, x, h - .012, s, radius * 2.67, .023, radius * 2.67);
  k.disc(k.m.steel, x, h - .026, s, radius, .008);
  k.disc(k.m.light, x, h - .032, s, radius * .78, .008);
}

export function shadeLight(k, x, s, h, y, radius, mat) {
  k.rod(0x292523, x, h, s, x, y + .23, s, .006, .006, 8);
  k.disc(k.m.steel, x, h - .014, s, .067, .029);
  k.disc(mat, x, y + .156, s, radius, .31, radius * .51);
  k.disc(k.m.light, x, y - .001, s, radius * .955, .008);
  k.disc(0x343032, x, y + .34, s, .047, .064);
}

// Hand-shaped petals curl around a central rib. Use broad leaves at the
// base and a second tier of six-point blooms on longer stems.
export function flowers(k, x, y, s, scale = 1, blooms = 7) {
  const vase = k.m.chrome.clone();
  vase.color.setHex(0x2d2726);
  vase.roughness = .14;
  k.lathe(vase, x, y, s, [[0, 0], [.081, 0], [.127, .029], [.151, .08], [.144, .12],
    [.084, .171], [.065, .2], [.107, .247], [.094, .28], [.05, .311],
    [.043, .38], [.085, .68], [.092, .704], [.085, .713], [.077, .69], [.025, .31], [0, .31]]
    .map(([r, h]) => [r * scale, h * scale]), 48);
  const green = 0x4c6125;
  function leaf(px, py, ps, angle, radius, rise, width, colour) {
    const co = Math.cos(angle), si = Math.sin(angle);
    const at = (u, v) => {
      const t = 2 * u - 1, broad = Math.sin(Math.PI * v) ** .68;
      const a = v * radius, b = width * broad * t;
      const up = rise * v + .078 * Math.sin(v * Math.PI) + .018 * t * t * broad;
      return [px + scale * (a * co - b * si), py + scale * up, ps + scale * (b * co + a * si),
        .59 + .41 * v + .08 * Math.abs(t)];
    };
    k.patch(colour, 4, 8, at);
    k.patch(colour, 4, 8, (u, v) => at(1 - u, v));
  }
  for (let i = 0; i < blooms; i++) {
    const a = i * 2.4, r = scale * (.116 + .13 * ((i * 3) % 4) / 4);
    const px = x + r * Math.cos(a), ps = s + r * Math.sin(a);
    const py = y + scale * (.94 + .24 * Math.sin(i * 3.77) + (i === 0 ? .29 : 0));
    k.rod(green, x, y + .52 * scale, s, px, py, ps, .007 * scale, .005 * scale, 7);
    leaf(x, y + .74 * scale, s, a, .31, -.12 + .14 * Math.sin(a), .056, i % 2 ? 0x476b29 : 0x67912e);
    leaf((x + px) / 2, py - .19 * scale, (s + ps) / 2, a + .74, .19, .134, .035, 0x547528);
    for (let j = 0; j < 6; j++) {
      leaf(px, py, ps, a + j * 1.047, .143 - (j % 2) * .04, .035 + .074 * Math.sin(j * 8 + a),
        .042, (i + j) % 3 ? 0xfff8e3 : 0xf6c7d4);
    }
    for (let j = 0; j < 3; j++) k.rod(0xb18136, px, py, ps,
      px + (j - 1) * .028 * scale, py + .121 * scale, ps + Math.cos(j) * .024 * scale, .002 * scale, .004 * scale, 5);
  }
}
