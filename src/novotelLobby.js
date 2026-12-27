import { groundFloor, loungeChair, tableSet, pedestal, downlight, shadeLight, flowers } from './hospitality.js';
import { cloth } from './tourDetails.js';

// 2016 Novotel factsheet, 2017 lobby views and Accor gallery. The room
// opens into the dining area on the stadium side. Dimensions are estimates.
export function buildNovotel(spec, surfaces) {
  const k = groundFloor(spec, surfaces);
  const { m, box, lamp, solid, rounded } = k;
  const { height: h } = spec;
  const teal = cloth(k, '#145364'), green = cloth(k, '#69953b');
  const paper = newspaper(k);
  const display = concierge(k);
  reception(k, display);
  welcome(k, paper, h);
  trophyCase(k, display, paper);
  bar(k, teal);
  // Two public terminals with keyboards on the window side of reception.
  for (const x of [-9.78, -8.58]) {
    rounded(m.white, x, .776, .66, 1.18, .066, .8, .03);
    for (const i of [-1, 1]) rounded(m.white, x + i * .556, .39, .66, .065, .76, .77, .032);
    monitor(k, display, x, .81, .5, true);
    box(m.white, x, .823, .852, .426, .018, .15);
    for (let j = 0; j < 5; j++) for (let i = 0; i < 15; i++) {
      box(0xc2c3c4, x - .19 + i * .027, .835, .8 + j * .025, .023, .008, .021);
    }
    k.oval(m.white, x - .336, .829, .86, .062, .045, .117);
    solid(x, .64, 1.18, .87);
    loungeChair(k, x, 1.44, 0, green, .86);
  }
  // Seating alcove between the football cabinet and the bar.
  for (const i of [-1, 1]) loungeChair(k, 2.26 + .74 * i, 7.77, -i * .64, green, 1.2, .22);
  pedestal(k, 2.24, 7.26, .31, .49, m.oak);
  k.panel(paper, 2.27, .495, 7.25, .235, .29, .16, -Math.PI / 2);
  // Lower ceiling along the back of the lobby and above the bar.
  box(0xfaf8f5, 0, (h + 3.04) / 2, 8.07, 22, h - 3.04, 2.26);
  for (let i = 0; i < 12; i++) downlight(k, -10.14 + i * 1.83, 7.27, 3.04, .056);
  for (const x of [-9.75, -7.2, -1.5, 1.2, 4.65, 7.8, 10.36]) {
    for (const s of [1, 3.34, 5.84]) downlight(k, x, s, h, .065);
  }
  for (const x of [-8.44, .23, 8.22]) {
    box(0xddd8d1, x, h - .03, 4.61, .93, .062, .93);
    for (let i = 0; i < 12; i++) box(0x89887f, x, h - .064, 4.23 + i * .067, .78, .008, .022);
  }
  // The screens sit on the back of the reception counter. The carpet,
  // seating and two round pendant shades mark the different public zones.
  dining(k, teal, green, h);
  lamp(-7.3, 2.73, 6.61, 8, 0xffe6c6, 5.1);
  lamp(-.15, 2.7, 7.3, 6.2, 0xffe2b9, 5.25);
  lamp(5.3, 3.18, 3.1, 12, 0xffe3c4, 7.5);
  return k.finishGroundFloor();
}

function newspaper(k) {
  return k.print(384, 512, (g, w, h) => {
    g.fillStyle = '#edece5'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#86222b'; g.fillRect(12, 14, 360, 61);
    g.fillStyle = 'white'; g.font = 'bold 43px Georgia'; g.fillText('London Today', 32, 58);
    g.fillStyle = '#252627'; g.font = 'bold 29px Georgia'; g.fillText('A new season at Wembley', 21, 112);
    g.fillStyle = '#8dafc6'; g.fillRect(16, 133, 225, 160);
    g.strokeStyle = '#efefef'; g.lineWidth = 5; g.beginPath(); g.arc(120, 262, 101, Math.PI, 2 * Math.PI); g.stroke();
    g.fillStyle = '#656f75'; g.fillRect(16, 246, 225, 47);
    g.fillStyle = '#4d4a47';
    for (let c = 0; c < 3; c++) for (let j = c === 2 ? 0 : 17; j < 36; j++) {
      g.fillRect(17 + 118 * c, 137 + j * 10, 106 - (j * 17 + c) % 23, 4);
    }
  });
}

function concierge(k) {
  return k.print(768, 432, (g, w, h) => {
    const grad = g.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, '#d4ecff'); grad.addColorStop(1, '#a7c7e9');
    g.fillStyle = grad; g.fillRect(0, 0, w, h);
    g.fillStyle = '#264979'; g.textAlign = 'center'; g.font = 'bold 32px Arial';
    g.fillText('N O V O T E L', w / 2, 56);
    g.font = '18px Arial'; g.fillText('LONDON   /   WEMBLEY', w / 2, 86);
    ['ROOMS', 'DINING', 'WEMBLEY', 'TRAVEL', 'WEATHER', 'MEETINGS'].forEach((label, i) => {
      const x = 186 + i % 3 * 198, y = 172 + Math.floor(i / 3) * 146;
      g.fillStyle = ['#3874a0', '#6095bf', '#729eac'][i % 3];
      g.beginPath(); g.arc(x, y, 55, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#fafcff'; g.font = 'bold 16px Arial'; g.fillText(label, x, y + 6);
    });
  }, true);
}

function monitor(k, screen, x, y, s, silver = false) {
  const { m, rounded, panel } = k;
  const edge = silver ? m.steel : 0x202327;
  rounded(edge, x, y + .014, s, .242, .028, .179, .012);
  rounded(edge, x, y + .119, s, .113, .206, .048, .017);
  rounded(edge, x, y + .334, s, .566, .374, .048, .023);
  rounded(0x13181e, x, y + .351, s + .012, .558, .324, .035, .017);
  panel(screen, x, y + .351, s + .031, .529, .292, Math.PI);
}

function reception(k, screen) {
  const { m, box, rounded, panel, solid, disc, shadow, print } = k;
  const mural = print(768, 768, (g, w, h) => {
    g.fillStyle = '#afc4ce'; g.fillRect(0, 0, w, h);
    for (let j = 0; j < 5; j++) {
      for (let i = 0; i < 9; i++) {
        const x = i * 91 - (j % 2) * 40, y = 104 + j * 134 - (i * 43 + j * 27) % 131;
        g.fillStyle = ['#f4dbc3', '#d2dde0', '#d3a7a4', '#eee2d6', '#b9cbbf'][(i + 2 * j) % 5];
        g.fillRect(x, y, 92, 215);
        g.beginPath(); g.arc(x + 46, y, 46, Math.PI, Math.PI * 2); g.fill();
        g.fillStyle = '#7589988c';
        for (let n = 0; n < 3; n++) for (let p = 0; p < 6; p++) g.fillRect(x + 11 + n * 24, y + 14 + p * 32, 12, 19);
        g.fillStyle = '#fff6e2'; g.fillRect(x, y + 70, 90, 6);
      }
    }
  });
  box(0x474543, -8.0, 1.48, 9.0, 5.8, 2.96, .33);
  for (let i = 0; i < 7; i++) box(0x666260, -10.65 + i * .89, 1.47, 8.83, .013, 2.94, .011);
  box(m.oak, -8.02, .884, 8.52, 5.57, .071, .66);
  solid(-8.02, 8.7, 5.75, 1.0);
  panel(mural, -3.916, 1.56, 9.15, 2.27, 2.71);
  for (const x of [-9.24, -6.75]) {
    rounded(0x141619, x, 1.72, 8.766, 1.46, .856, .079, .032);
    panel(screen, x, 1.72, 8.722, 1.38, .78);
    // Curved front, recessed plinth, seam between two levels of worktop.
    const s = 6.55;
    const curve = (u, span) => (u - .5) * span;
    const z = a => s - .571 + .287 * a * a;
    for (const [mat, lo, hi, span, inset] of [[0x423e38, .012, .12, 2.12, .077],
      [m.oak, .12, .935, 2.2, 0], [m.white, .935, 1.019, 2.27, -.037]]) {
      k.patch(mat, 38, 6, (u, v) => {
        const a = curve(u, span);
        return [x + a, lo + (hi - lo) * v, z(a) + inset, .78 + .22 * v, u * 1.33, v];
      });
      k.patch(mat, 38, 3, (u, v) => {
        const a = curve(u, span), front = z(a) + inset;
        return [x + a, hi, front + v * (s + .45 - front)];
      });
      for (const side of [-1, 1]) {
        const front = z(span / 2) + inset;
        box(mat, x + side * (span / 2 - .01), (lo + hi) / 2, (front + s + .45) / 2, .02, hi - lo, s + .45 - front);
      }
    }
    box(m.oak, x, .517, s + .436, 2.18, .81, .032);
    monitor(k, screen, x - .1, 1.02, s + .075);
    rounded(0x212327, x + .62, 1.066, s - .198, .155, .084, .202, .02, 0, 0, .28);
    box(0x9ab8c7, x + .62, 1.122, s - .193, .113, .006, .142, 0, 0, .28);
    shadow(x, s, 3.1, 1.99); solid(x, s, 2.23, 1.07);
  }
  disc(m.brass, -8, .942, 8.41, .127, .035);
  disc(m.brass, -8, 1.106, 8.41, .014, .313);
  disc(m.light, -8, 1.371, 8.41, .212, .303, .124);
  flowers(k, -5.69, .92, 8.51, .49, 5);
  // Lift doors at the entry to the guest wing.
  box(0x383633, -1.96, 1.39, 9.09, 1.55, 2.78, .2);
  for (const i of [-1, 1]) box(m.steel, -1.96 + i * .326, 1.155, 8.977, .64, 2.31, .036);
  box(0x282522, -1.96, 2.5, 8.973, 1.39, .28, .04);
  const lift = print(512, 96, g => {
    g.fillStyle = '#181819'; g.fillRect(0, 0, 512, 96);
    g.fillStyle = '#ffefc9'; g.textAlign = 'center'; g.font = 'bold 36px Arial'; g.fillText('▲   GUEST ROOMS', 256, 63);
  }, true);
  panel(lift, -1.96, 2.5, 8.947, 1.28, .228);
  box(m.chrome, -2.63, 1.09, 8.945, .094, .238, .05);
  solid(-1.96, 9.01, 1.55, .28);
}

function welcome(k, paper, h) {
  const { m, box, panel, disc, rod, lathe } = k;
  const x = -4.13, s = 4.12;
  const rug = m.carpet.clone();
  rug.color.setHex(0xb69d8f);
  disc(rug, x, .005, s, 1.67, .009);
  k.shadow(x, s, 2.71, 2.71, .016);
  for (const i of [-1, 1]) for (const j of [-1, 1]) {
    rod(0x454446, x + .24 * i, .015, s + .24 * j, x + .47 * i, .87, s + .47 * j, .047, .055);
  }
  lathe(m.oak, x, 0, s, [[0, .852], [.91, .852], [.945, .866], [.945, .949], [.94, .958],
    [.94, .962], [.952, .969], [.952, .988], [.942, .997], [0, .997]], 96);
  disc(m.oak, x, 1.004, s, .302, .014);
  for (let i = 0; i < 3; i++) {
    const a = i * 2.094 + .24, px = x + .63 * Math.sin(a), ps = s - .63 * Math.cos(a);
    box(0xe4ddcd, px, 1.009, ps, .285, .021, .38, a);
    panel(paper, px, 1.021, ps, .285, .38, a, -Math.PI / 2);
  }
  k.solid(x, s, 1.71, 1.71);
  flowers(k, x, 1.01, s, .87, 11);
  // A mirrored canopy with a spiral distribution of individual wire cages.
  disc(m.chrome, x, h - .047, s, 1.35, .087);
  for (let i = 0; i < 23; i++) {
    const r = .257 * Math.sqrt(i), theta = i * 2.4;
    const px = x + r * Math.cos(theta), ps = s + r * Math.sin(theta);
    const y = 2.93 + .22 * Math.sin(i * 5.2) + .43 * r;
    disc(m.chrome, px, h - .124, ps, .061, .082);
    rod(m.dark, px, h - .141, ps, px, y + .14, ps, .004, .004, 6);
    disc(m.brass, px, y + .118, ps, .038, .074);
    lathe(m.light, px, y, ps, [[0, -.036], [.035, -.027], [.048, .007], [.042, .039], [.021, .086], [0, .087]], 15);
    for (let j = 0; j < 6; j++) {
      const a = j * Math.PI / 3, co = Math.cos(a), si = Math.sin(a);
      const joint = [px + .091 * co, y - .001, ps + .091 * si];
      const foot = [px + .073 * co, y - .075, ps + .073 * si];
      rod(m.brass, px + .031 * co, y + .119, ps + .031 * si, ...joint, .0031, .0031, 5);
      rod(m.brass, ...joint, ...foot, .0031, .0031, 5);
      rod(m.brass, ...foot, px + .073 * Math.cos(a + Math.PI / 3), y - .075, ps + .073 * Math.sin(a + Math.PI / 3), .003, .003, 5);
    }
  }
  k.lamp(x, 2.88, s, 9.1, 0xffe6c6, 5.6);
}

function trophyCase(k, display, paper) {
  const { m, solid, box, panel, rod, disc } = k;
  const x = .04, s = 8.53, dark = 0x292522;
  box(dark, x, 1.49, 9.03, 2.31, 2.98, .16);
  for (const i of [-1, 1]) {
    box(dark, x + i * 1.146, 1.49, 8.754, .074, 2.98, .628);
    box(m.oak, x + i * .704, 1.376, 8.763, .044, .944, .45);
    box(m.oak, x + i * .92, 1.371, 8.763, .411, .051, .47);
    for (const y of [.961, 1.416]) for (let j = 0; j < 3; j++) {
      const px = x + i * (.778 + j * .069), dy = .274 + .044 * Math.sin(i + j);
      box([0xc34c3b, 0xf6e6c2, 0x384554][j], px, y + dy / 2, 8.657, .062, dy, .21);
      box(0xeee5d9, px, y + .194, 8.55, .058, .042, .01);
    }
  }
  for (const h of [.643, .925, 1.864, 2.327, 2.92]) box(m.oak, x, h, 8.748, 2.25, .055, .504);
  for (let i = -2; i < 3; i++) {
    const px = x + i * .441;
    box(m.oak, px, .323, 8.74, .434, .638, .522);
    disc(m.chrome, px + .132, .504, 8.462, .014, .022);
    const y = 2.354, scale = 1.1 + Math.cos(i * 3) * .19;
    disc(0x313336, px, y + .023, s + .122, .089, .046);
    k.lathe(m.chrome, px, y + .046, s + .122,
      [[0, 0], [.067, 0], [.059, .019], [.024, .053], [.014, .116],
        [.077, .154], [.093, .198], [.095, .241], [.103, .251], [.096, .255], [.085, .223],
        [.061, .171], [0, .145]].map(([r, a]) => [r * scale, a * scale]), 24);
    for (const side of [-1, 1]) k.tube(m.chrome, [[.076, .157], [.117, .201], [.129, .254], [.087, .233]]
      .map(([r, a]) => [px + r * side * scale, y + .046 + a * scale, s + .122]), .007, 10, 6);
  }
  for (const side of [-1, 1]) {
    const px = x + side * .69;
    k.oval(0x62402b, px, 2.043, 8.72, .297, .297, .297);
    for (let j = 0; j < 4; j++) {
      const angle = Math.PI * j / 4;
      for (let i = 0; i < 3; i++) {
        const a = .051 * (i - 1);
        rod(0xc29d71, px + a * Math.cos(angle) - .019 * Math.sin(angle), 2.05 + a * Math.sin(angle), 8.58,
          px + a * Math.cos(angle) + .019 * Math.sin(angle), 2.05 + a * Math.sin(angle) + .026, 8.576, .004, .004, 5);
      }
    }
  }
  box(m.dark, x, 1.391, s + .092, 1.301, .781, .062);
  panel(display, x, 1.391, s + .055, 1.246, .71);
  panel(paper, x + .48, .675, s + .19, .29, .382, -.18, -Math.PI / 2);
  solid(x, 8.826, 2.35, .72);
}

function bar(k, teal) {
  const { m, box, rounded, solid, panel, print, disc, rod } = k;
  const dark = 0x3e3734;
  box(dark, 7.29, 1.49, 8.99, 7.25, 2.97, .35);
  box(0xfaf8f5, 7.32, 3.84, 7.12, 7.36, 1.69, 3.69);
  // Illuminated bottle shelves. Profiles and labels are geometry.
  for (let i = 0; i < 3; i++) {
    const y = 1.063 + i * .473;
    box(m.oak, 6.42, y, 8.58, 4.62, .052, .48);
    box(m.light, 6.42, y + .034, 8.75, 4.56, .023, .039);
    for (let j = 0; j < 25; j++) {
      if ((j * 7 + i) % 8 === 1) continue;
      const x = 4.32 + j * .175, s = 8.54 + .057 * Math.sin(j * 6 + i);
      const h = .232 + .081 * Math.cos(i * 4 + j * 7);
      const glass = [0x533321, 0x928351, 0x295449, 0x482328, 0x85968b][(i * 3 + j) % 5];
      k.lathe(glass, x, y + .026, s, [[.049, 0], [.049, h * .61], [.021, h * .76], [.018, h], [0, h]], 12);
      rod(0xe6d6ad, x, y + .068, s, x, y + .074 + h * .201, s, .05, .05, 12);
      rod(m.brass, x, y + h, s, x, y + h + .035, s, .021, .021, 10);
    }
  }
  box(0x312c29, 7.27, .49, 8.433, 7.3, .98, .79);
  solid(7.27, 8.6, 7.29, .99);
  // L-shaped white tile bar with a mitred oak return and a strip of light.
  for (const [x, s, length, yaw] of [[6.62, 5.955, 6.12, 0], [9.557, 7.374, 2.19, Math.PI / 2]]) {
    box(0xcfbfae, x, .54, s, length, 1.08, .68, yaw);
    const co = Math.cos(yaw), si = Math.sin(yaw), count = Math.round(length / .525);
    for (let i = 0; i < count; i++) {
      const dx = (i - (count - 1) / 2) * length / count;
      box(0xfaf5e9, x + dx * co + .34 * si, .528, s + dx * si - .34 * co, length / count - .005, 1.046, .022, yaw);
    }
    rounded(m.oak, x, 1.109, s, length + .11, .11, .848, .037, yaw);
    box(m.light, x + .39 * si, 1.056, s - .39 * co, length + .04, .025, .02, yaw);
    solid(x, s, length, .8, yaw);
  }
  box(dark, 8.04, 2.08, 5.959, .868, 1.844, .664);
  const mark = print(256, 512, g => {
    g.fillStyle = '#413b38'; g.fillRect(0, 0, 256, 512);
    g.strokeStyle = '#fff4da'; g.lineWidth = 3; g.textAlign = 'center'; g.font = 'bold 216px Arial';
    for (const offset of [0, 6]) { g.strokeText('G', 128 + offset, 222); g.strokeText('B', 128 + offset, 438); }
  });
  panel(mark, 8.04, 2.111, 5.618, .754, 1.54);
  for (const x of [4.23, 5.56, 6.89]) shadeLight(k, x, 5.92, 3.01, 2.194, .194, 0x292425);
  for (let i = 0; i < 3; i++) {
    const x = 4.86 + .261 * i;
    disc(m.chrome, x, 1.37, 5.903, .023, .413);
    rod(m.chrome, x, 1.54, 5.84, x, 1.54, 6.052, .043);
    rod(i === 1 ? 0xb68332 : 0x225d64, x, 1.54, 5.819, x, 1.54, 5.853, .063);
    rod(m.dark, x, 1.56, 5.976, x, 1.707, 5.909, .014, .022);
  }
  for (const x of [4.13, 5.07, 6.01, 7.54, 8.48, 9.42]) {
    disc(teal, x, .789, 5.013, .216, .09, .205);
    for (const a of [-1, 1]) for (const b of [-1, 1]) {
      rod(m.oak, x + a * .188, .012, 5.01 + b * .163, x + a * .128, .75, 5.01 + b * .114, .014, .026, 10);
    }
    rod(m.steel, x - .178, .246, 5.171, x + .178, .246, 5.171, .013);
    k.shadow(x, 5.01, .81, .81); solid(x, 5.01, .437, .437);
  }
  const screen = print(640, 360, (g, w, h) => {
    g.fillStyle = '#213740'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#fff1cb'; g.font = 'bold 56px Arial'; g.textAlign = 'center';
    g.fillText('G O U R M E T', 320, 160); g.fillText('B A R', 320, 228);
  }, true);
  box(0x1d1b1b, 6.9, 3.805, 5.217, 1.93, 1.13, .116);
  panel(screen, 6.9, 3.805, 5.147, 1.849, 1.046);
  k.lamp(6.7, 2.76, 6.654, 7.5, 0xffd18c, 5.6);
  k.lamp(6.4, 1.08, 5.337, 1.75, 0xffce81, 3.1);
}

function dining(k, teal, green, h) {
  const { m, box, panel, print, disc, rod, solid } = k;
  const birch = print(768, 512, (g, w, h) => {
    g.fillStyle = '#edeae1'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 17; i++) {
      const px = (i * 181) % w;
      g.save(); g.translate(px, h); g.rotate(Math.sin(i * 3) * .17);
      g.fillStyle = i % 2 ? '#c1c1b6' : '#dcdbd5';
      g.fillRect(-14, -h - 20, 28, h + 26);
      for (let j = 0; j < 52; j++) {
        const c = Math.sin(i * 16 + j * 76);
        g.fillStyle = j % 3 ? '#7a786e' : '#b5b1a7';
        g.fillRect(c > 0 ? 14 - 13 * c : -14, -j * 10, 13 * Math.abs(c), 3 + c);
      }
      g.restore();
    }
  });
  panel(birch, 10.96, 2.26, 2.622, 5.18, 4.49, -Math.PI / 2);
  // Two large drum pendants suspended from fine central stems.
  for (const x of [1.71, 7.19]) {
    rod(m.white, x, h, 2.3, x, 2.735, 2.3, .025);
    disc(0xdac6a4, x, 2.755, 2.3, 1.071, .218);
    disc(m.light, x, 2.644, 2.3, 1.031, .021);
    for (let i = 0; i < 6; i++) {
      const a = i * Math.PI / 3;
      rod(m.white, x, 3.19, 2.3, x + .91 * Math.sin(a), 2.844, 2.3 + .91 * Math.cos(a), .011, .011, 8);
    }
  }
  const menu = print(128, 192, g => {
    g.fillStyle = '#ece4d7'; g.fillRect(0, 0, 128, 192);
    g.fillStyle = '#40454a'; g.font = 'bold 22px Arial'; g.textAlign = 'center'; g.fillText('G B', 64, 34);
    for (let j = 0; j < 10; j++) g.fillRect(16, 59 + 11 * j, 91 - (j * 31) % 42, 3);
  });
  for (const [x, s, count] of [[-.19, 1.54, 2], [2.26, 1.83, 3], [4.67, 1.58, 2], [7.05, 2, 3], [9.47, 2, 3]]) {
    tableSet(k, x, s, count === 3 ? .94 : 1.5, teal, m.white, count);
    box(0xe6e1d7, x, .852, s, .135, .218, .022);
    panel(menu, x, .852, s - .014, .135, .218);
    panel(menu, x, .852, s + .014, .135, .218, Math.PI);
  }
  for (const i of [-1, 1]) {
    loungeChair(k, -9.532 + i * .725, 3.97, i < 0 ? 1.53 : -.94, green, 1.25, .31);
  }
  pedestal(k, -9.352, 3.268, .36, .44, m.oak);
  k.rounded(teal, 10.655, .28, 4.216, .606, .496, 1.978, .068);
  k.rounded(teal, 10.82, .71, 4.216, .213, .82, 1.978, .066);
  solid(10.646, 4.216, .614, 1.991);
}
