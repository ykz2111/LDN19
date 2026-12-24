import * as THREE from 'three';
import { roomKit } from './roomKit.js';

// One private room per cluster, not a five-person dorm. Local +s (world -z)
// runs from the room door to the window. See INTERIORS.md for source limits.
export const CLUSTER_TOURS = {
  grand: 'grand-felda-5-bed-ensuite',
  raffles: 'raffles-bronze-ensuite'
};

const layouts = {
  [CLUSTER_TOURS.grand]: {
    name: 'Grand Felda House · 5-Bed En-suite', tourTitle: '5-Bed En-suite',
    tag: 'GRAND FELDA HOUSE · EMPIRE WAY', origin: 3800,
    width: 2.50, depth: 5.26, height: 2.55, window: .46, deskStart: 3.16,
    entry: { x: -.51, s: .91, yaw: .075, pitch: -.139, eye: 1.45 },
    // Undimensioned cluster plan: a wardrobe notched into the bathroom pod.
    bath: { partition: -.13, end: 2.28, opening: [.36, 1.35], shower: 1.40 }
  },
  [CLUSTER_TOURS.raffles]: {
    name: 'Raffles House · Bronze En-suite', tourTitle: 'Bronze En-suite',
    tag: 'RAFFLES HOUSE · iQ STERLING COURT', origin: 4000,
    width: 2.56, depth: 4.69, height: 2.55, window: .09, deskStart: 2.91,
    entry: { x: -.49, s: .91, yaw: .078, pitch: -.148, eye: 1.45 },
    // iQ Bedrooms tour and Bronze gallery: wardrobe on the study side.
    bath: { partition: -.18, end: 1.96, opening: [.36, 1.30], shower: 1.21 }
  }
};

export function buildClusterRoom(id, surfaces) {
  const spec = {
    ...layouts[id], id, suite: true, representative: true, grand: id === CLUSTER_TOURS.grand,
    note: 'Representative layout · not measured'
  };
  const kit = roomKit(spec, surfaces);
  const { m } = kit;
  // The kit's materials belong to this room only. Keep the floor and fitted
  // joinery distinct, particularly the grey planks vs pale oak at Sterling.
  m.wood = m.oak.clone();
  m.wood.color.setHex(spec.grand ? 0xb79980 : 0xffe6c6);
  m.oak.color.setHex(0xd5d9de);
  m.carpet.color.setHex(0xd7c9bb);
  m.mirror = m.chrome.clone();
  m.mirror.color.setHex(0xb7c9d0);
  m.mirror.metalness = .62;
  shell(kit, spec);
  windowWall(kit, spec);
  bathroom(kit, spec);
  wardrobe(kit, spec);
  bed(kit, spec);
  study(kit, spec);
  return kit.flush();
}

function shell(k, spec) {
  const { m, box, patch, disc, lamp, solid } = k;
  const { width: w, depth: d, height: h, bath, grand } = spec;
  const r = w / 2, door = (bath.partition - r) / 2;
  // Bake gentle contact falloff along edges; no shadow maps or per-frame work.
  const shade = (dist, s) => (1 - .34 * Math.exp(-dist * 10)) * (.76 + .37 * s / d);
  patch(grand ? m.carpet : m.oak, 26, 40, (u, t) => {
    const x = (u - .5) * w, s = t * d;
    return [x, 0, s, shade(Math.min(r - Math.abs(x), s, d - s), s), u * w, s * .61];
  });
  box(0xfaf8f1, 0, h + .05, d / 2, w, .1, d);
  for (const side of [-1, 1]) {
    patch(0xf5f2e9, 36, 16, (u, t) => {
      const s = d * (side > 0 ? 1 - u : u), y = t * h;
      return [side * r, y, s, shade(Math.min(y, h - y, s, d - s), s)];
    });
    box(m.white, side * (r - .01), .05, d / 2, .02, .10, d);
  }
  box(m.white, 0, h / 2, -.05, w, h, .10);
  box(m.dark, door, 1.06, .025, .97, 2.12, .05);
  box(grand ? 0x503b30 : m.wood, door, 1.035, .055, .89, 2.07, .035);
  box(m.steel, door, .11, .075, .87, .19, .01);
  box(m.chrome, door - .35, 1.01, .10, .06, .22, .05);
  box(m.chrome, door - .30, 1.04, .14, .15, .023, .04);
  box(m.white, -r + .014, 1.27, .33, .025, .09, .09);
  box(m.dark, -r + .03, 1.27, .33, .012, .046, .026);
  solid(door, .045, .97, .09);
  if (grand) {
    box(m.wood, -r + .025, 1.16, 1.34, .05, 1.76, .50);
    box(m.mirror, -r + .055, 1.16, 1.34, .012, 1.70, .44);
    solid(-r + .03, 1.34, .06, .50);
  }
  for (const [x, s] of [[door, 1.22], [0, d - 1.46]]) {
    disc(m.steel, x, h - .014, s, .118, .028);
    disc(m.light, x, h - .032, s, .105, .012);
  }
  lamp(-.15, h - .36, 1.50, 3.1, 0xffefd9, 4.4);
  lamp(spec.window, h - .65, d - .56, 3.6, 0xe9f5ff, 4.8);
}

function windowWall(k, spec) {
  const { m, box, print, panel, solid } = k;
  const { depth: d, width, height, window: x, grand } = spec;
  const r = width / 2, w = grand ? 1.01 : .89;
  // Set a translucent-looking view behind the reveals; no specific floor or
  // sightline is claimed. Grand's lower light is frosted.
  const view = print(256, 512, g => {
    const sky = g.createLinearGradient(0, 0, 0, 512);
    sky.addColorStop(0, '#bad9f0'); sky.addColorStop(.6, '#fffefa'); sky.addColorStop(1, '#e1eaeb');
    g.fillStyle = sky; g.fillRect(0, 0, 256, 512);
    g.fillStyle = '#e0e2df'; g.fillRect(52, 104, 210, 408);
    g.fillStyle = '#b3c5cd';
    for (let i = 0; i < 4; i++) for (let j = 0; j < 5; j++) g.fillRect(67 + i * 51, 125 + j * 84, 26, 53);
    g.fillStyle = grand ? '#eef4f6' : '#f3f4f390'; g.fillRect(0, 310, 256, 202);
  }, true);
  panel(view, x, 1.30, d + .09, w, 2.24);
  for (const side of [-1, 1]) {
    const span = r - w / 2 - side * x;
    box(m.white, x + side * (w + span) / 2, height / 2, d + .09, span, height, .18);
    box(m.dark, x + side * (w / 2 - .025), 1.30, d + .044, .05, 2.24, .085);
  }
  box(m.white, x, .09, d + .09, w, .18, .18);
  box(m.white, x, height - .065, d + .09, w, .13, .18);
  const rail = grand ? 1.06 : 1.26;
  for (const y of [.21, rail, 2.39]) box(m.dark, x, y, d + .04, w, .06, .085);
  box(m.chrome, x - w / 2 + .034, rail + .15, d - .024, .018, .14, .055);
  box(m.white, x, .16, d - .012, w + .07, .05, .17);
  box(0xbfbcb4, x, 2.22, d - .047, w + .11, .55, .034);
  box(m.white, x, 1.95, d - .05, w + .12, .023, .04);
  box(m.white, x + w / 2 + .07, 1.94, d - .052, .006, 1, .006);
  if (grand) {
    box(m.white, -r + .064, .43, 2.46, .09, .54, .81);
    for (let i = 0; i < 18; i++) box(m.white, -r + .115, .43, 2.08 + i * .045, .015, .52, .028);
    solid(-r + .06, 2.46, .12, .81);
  } else {
    box(m.wood, .89, 1.27, d - .027, .49, 1.98, .05);
    box(m.mirror, .89, 1.27, d - .06, .435, 1.92, .02);
    box(m.white, x, .38, d - .106, .81, .43, .08);
    for (let i = 0; i < 18; i++) box(m.white, x - .38 + i * .045, .38, d - .152, .028, .41, .014);
    solid(x, d - .08, .81, .16);
    solid(.89, d - .035, .49, .07);
  }
}

function bathroom(k, spec) {
  const { m, box, solid, rounded, oval, rod, disc, shadow } = k;
  const { width, height: h, grand } = spec;
  const { partition: p, end, opening: [a, b], shower } = spec.bath;
  const r = width / 2, span = r - p, mid = (p + r) / 2;
  const floor = m.tile.clone();
  floor.color.setHex(grand ? 0xcac5bb : 0xa39e96);
  box(floor, mid, .01, end / 2, span, .02, end);
  box(m.tile, mid, h / 2, .015, span, h, .03);
  box(m.tile, r - .018, h / 2, end / 2, .035, h, end);
  box(m.tile, mid, h / 2, end - .054, span, h, .04);
  box(m.white, mid, h / 2, end - .01, span, h, .05);
  solid(mid, end - .03, span, .09);
  // Side entrance on the right of the hall: physical jambs, clear threshold.
  for (const [s0, s1] of [[0, a], [b, end]]) {
    box(m.white, p, h / 2, (s0 + s1) / 2, .08, h, s1 - s0);
    solid(p, (s0 + s1) / 2, .08, s1 - s0);
  }
  const trim = grand ? m.white : m.wood;
  box(m.white, p, (h + 2.09) / 2, (a + b) / 2, .08, h - 2.09, b - a);
  for (const s of [a, b]) box(trim, p, 1.05, s, .11, 2.10, .045);
  box(trim, p, 2.09, (a + b) / 2, .11, .054, b - a + .04);
  box(m.steel, p, .018, (a + b) / 2, .12, .018, b - a);
  disc(m.light, mid, h - .02, .9, .1, .035);

  // Basin and WC share the service wall, opposite the towel rail and shower.
  const sink = .23, wc = .87;
  if (!grand) box(floor, mid, .72, .041, span, 1.44, .022);
  box(m.steel, sink, 1.63, .074, .57, .79, .04);
  box(m.mirror, sink, 1.63, .098, .54, .76, .012);
  if (grand) {
    for (const x of [sink - .265, sink + .265]) box(m.light, x, 1.63, .107, .018, .76, .012);
  } else box(m.light, sink, 2.03, .117, .56, .035, .085);
  box(m.glass, sink, 1.17, .127, .57, .019, .14);
  disc(m.chrome, sink, .55, .245, .025, .35);
  rod(m.chrome, sink, .39, .03, sink, .39, .245, .025);
  // Revolve the profile through the rim and down into the basin.
  const profile = [[0, .68], [.12, .68], [.20, .73], [.28, .84], [.28, .86],
    [.25, .86], [.19, .77], [.09, .72], [0, .72]];
  k.patch(m.gloss, 32, profile.length - 1, (u, t) => {
    const [radius, y] = profile[Math.round(t * (profile.length - 1))];
    const angle = 2 * Math.PI * u;
    return [sink + radius * Math.cos(angle), y, .258 + radius * .74 * Math.sin(angle), 1 - .3 * t];
  });
  rounded(m.gloss, sink, .825, .107, .49, .07, .12, .02);
  disc(m.chrome, sink, .927, .116, .025, .14);
  rounded(m.chrome, sink, .965, .17, .041, .035, .13, .015);
  disc(m.chrome, sink, .723, .26, .029, .01);
  solid(sink, .235, .56, .47);
  oval(m.gloss, wc, .272, .34, .37, .295, .515);
  rounded(m.gloss, wc, .27, .167, .302, .24, .26, .04);
  oval(0xbdbfbc, wc, .403, .34, .37, .04, .516);
  oval(m.gloss, wc, .429, .34, .37, .062, .516);
  box(m.chrome, wc, .97, .067, .19, .114, .027);
  rod(m.gloss, wc, .97, .079, wc, .97, .09, .034);
  shadow(wc, .34, .64, .85, .023);
  solid(wc, .30, .38, .60);

  const left = grand ? .405 : .35, far = end - .075;
  const x = (left + r - .035) / 2, s = (shower + far) / 2;
  box(m.gloss, x, .047, s, r - .035 - left, .055, far - shower);
  disc(m.chrome, x, .08, s, .05, .01);
  box(m.tile, left, h / 2, s, .048, h, far - shower);
  k.panel(m.glass, x, 1.035, shower, r - left - .035, 1.93);
  for (const edge of [left, r - .05]) box(m.chrome, edge, 1.035, shower, .025, 1.96, .022);
  box(m.chrome, x, 2.012, shower, r - left - .02, .027, .03);
  box(m.chrome, left + .11, 1.04, shower - .022, .018, .23, .035);
  disc(m.chrome, x, 1.51, far - .047, .013, 1.12);
  box(m.chrome, x, 1.02, far - .06, .28, .049, .065);
  box(m.chrome, x, 2.065, far - .16, .024, .027, .23);
  disc(m.chrome, x, 2.035, far - .27, .101, .042);
  solid(x, s, r - left + .03, far - shower + .045);
  const rail = grand ? 1.30 : 1.51, cx = (p + left) / 2;
  if (!grand) box(m.tile, cx, h / 2, rail + .05, left - p, h, .06);
  for (const edge of [p + .073, left - .075]) disc(m.chrome, edge, 1.21, rail, .014, .96);
  for (let i = 0; i < 8; i++) box(m.chrome, cx, .76 + i * .13, rail, left - p - .14, .019, .024);
  rounded(0x124b56, cx, 1.31, rail - .027, .32, .73, .04, .019);
  rounded(0xe4a421, cx - .04, 1.08, rail - .07, .21, .43, .04, .019);
  solid(cx, (end + rail - .09) / 2, left - p, end - rail + .09);
}

function wardrobe(k, spec) {
  // Opposite faces: the Grand cupboard opens to the left, while Sterling
  // Court's full-height oak doors face the bed across the aisle.
  const { m, box, solid } = k;
  const { grand, bath, deskStart, width } = spec;
  const side = grand ? -1 : 1;
  const a = grand ? bath.opening[1] + .01 : 2.04, b = grand ? bath.end - .076 : deskStart - .04;
  const left = grand ? bath.partition - .063 : -width / 2, right = grand ? .376 : -width / 2 + .50;
  const face = grand ? left : right;
  box(m.dark, (left + right) / 2, 1.09, (a + b) / 2, right - left, 2.18, b - a);
  for (const i of [-1, 1]) {
    box(grand ? m.white : m.wood, face + side * .012, 1.13, (a + b) / 2 + i * (b - a) / 4,
      .022, 2.09, (b - a) / 2 - .009);
    box(grand ? m.chrome : m.dark, face + side * .035, 1.13, (a + b) / 2 + i * .042, .028, .35, .015);
  }
  box(grand ? m.tile : m.wood, (left + right) / 2, 1.09, a, right - left, 2.18, .022);
  if (!grand) box(m.wood, (left + right) / 2, 1.09, b, right - left, 2.18, .022);
  solid((left + right) / 2 + side * .024, (a + b) / 2, right - left + .048, b - a);
}


// Original woven checks: a broad mustard check for the Grand throw, a fine
// neutral grid for the iQ linen. A single tile covers both top and drape.
function checks(k, grand) {
  const mat = k.print(256, 256, g => {
    g.fillStyle = grand ? '#cc9022' : '#f1e7d8';
    g.fillRect(0, 0, 256, 256);
    for (let axis = 0; axis < 2; axis++) {
      for (let i = 0; i < 256; i += grand ? 64 : 32) {
        if (grand) {
          g.fillStyle = '#ffefc990';
          g.fillRect(i + 8, 0, 19, 256);
        }
        g.fillStyle = grand ? '#70452585' : '#64504499';
        g.fillRect(i, 0, grand ? 4 : 1.6, 256);
      }
      g.transform(0, 1, 1, 0, 0, 0);
    }
  });
  mat.map.wrapS = mat.map.wrapT = THREE.RepeatWrapping;
  mat.roughness = .95;
  mat.side = THREE.DoubleSide;
  return mat;
}

function bed(k, spec) {
  const { box, rounded, patch, shadow, solid, m } = k;
  const { grand, width, bath } = spec;
  const x = width / 2 - .64, head = bath.end + .085, centre = head + .95;
  // Yugo gives 120 × 190 cm. A similar small double is an estimate at iQ.
  solid(x, centre, 1.25, 1.94);
  shadow(x, centre, 1.92, 2.64);
  box(m.dark, x, .16, centre, 1.19, .32, 1.88);
  box(m.wood, x, .20, centre, 1.21, .29, 1.92);
  for (const side of [-1, 1]) {
    const s = centre + side * .47;
    box(m.wood, x - .612, .19, s, .022, .253, .928);
    box(0x503b2f, x - .626, .287, s, .01, .02, .15);
  }
  box(m.wood, x, .51, head - .04, 1.24, 1.02, .063);
  rounded(m.white, x, .424, centre, 1.2, .17, 1.9, .06);
  const pattern = checks(k, grand);
  const grey = grand ? 0xb9b8b5 : 0x9caeb7;
  function cover(material, start, length, lift) {
    patch(material, 42, 30, (u, t) => {
      const fold = .009 * Math.sin(u * 33 + t * 9) + .005 * Math.sin(u * 55 - t * 16);
      const drop = Math.max(0, 1 - u * 9);
      const y = .556 + lift + fold - .23 * drop ** 2 - .043 * t ** 10;
      return [x - .63 + u * 1.23, y, head + start + t * length, 1 - .38 * drop, u * 3.6, t * length * 3];
    });
  }
  rounded(grand ? grey : 0xeae3d7, x, .505, head + 1.10, 1.21, .091, 1.63, .042);
  cover(grand ? grey : pattern, .30, 1.63, 0);
  cover(grand ? pattern : grey, 1.19, .56, .033);
  for (const side of [-1, 1]) {
    rounded(grand ? 0xd4d3d0 : 0xe8dfce, x + side * .28, .681, head + .146, .56, .37, .205, .098, side * .08, 0, .28);
    rounded(grand ? 0xe2a01b : 0xdbceb6, x + side * .30, .681, head + .306, .39, .313, .16, .075, side * .12, side * .12, .23);
  }
  rounded(grand ? 0x202c42 : 0x799181, x, .72, head + .414, .42, .38, .16, .074, -.12, -.085, .2);
  if (grand) {
    box(m.wood, width / 2 - .016, .65, centre, .032, .74, 2.01);
    // Three black-framed graphic prints along the bed wall.
    for (let i = -1; i <= 1; i++) {
      const s = centre + i * .53;
      box(m.dark, width / 2 - .019, 1.66, s, .038, .36, .30);
      box(i ? m.white : m.dark, width / 2 - .041, 1.66, s, .009, .33, .27);
      for (let j = 0; j < 3; j++) for (const side of [-1, 1]) {
        box(i ? m.dark : m.white, width / 2 - .049, 1.598 + j * .069, s + side * .047, .007, .024, .128, 0, 0, side * .68);
      }
    }
  } else {
    // Recessed bed-head shelf, warm strip, socket and botanical print.
    box(m.wood, x, 1.018, head + .046, 1.22, .039, .218);
    box(m.light, x, .993, head + .075, 1.12, .014, .016);
    box(m.white, x - .34, .936, head, .146, .074, .019);
    const art = k.print(192, 256, g => {
      g.fillStyle = '#fbf3dc'; g.fillRect(0, 0, 192, 256);
      g.fillStyle = '#d38863'; g.beginPath(); g.arc(120, 79, 49, 0, 2 * Math.PI); g.fill();
      g.strokeStyle = '#415949'; g.lineWidth = 3;
      g.beginPath(); g.moveTo(110, 233); g.lineTo(79, 66); g.stroke();
      for (let i = 0; i < 6; i++) {
        const sign = i % 2 ? 1 : -1;
        g.fillStyle = sign > 0 ? '#577766' : '#365c48'; g.beginPath();
        g.ellipse(82 + 4 * i + sign * 19, 71 + i * 23, 12, 31, sign * .72, 0, 2 * Math.PI); g.fill();
      }
    });
    box(m.wood, x + .21, 1.291, head + .02, .396, .514, .026);
    k.panel(art, x + .21, 1.291, head + .038, .36, .48, Math.PI);
  }
}

function study(k, spec) {
  const { box, rounded, solid, disc, rod, oval, shadow, m } = k;
  const { depth: d, width, deskStart: start, grand } = spec;
  const wall = -width / 2, length = d - .04 - start, s = start + length / 2;
  solid(wall + .27, s, .54, length);
  shadow(wall + .21, s, 1.13, length + .48);
  if (grand) {
    box(m.wood, wall + .27, .753, s, .54, .04, length);
    box(0x625e59, wall + .25, .374, start + .242, .47, .69, .44);
    for (let i = 0; i < 3; i++) box(m.white, wall + .49, .163 + i * .224, start + .242, .028, .205, .447);
  } else {
    // Rounded aisle-facing oak desk edge on white splayed legs.
    rounded(m.wood, wall + .27, .745, s, .54, .056, length, .027);
    for (const end of [start + .12, d - .16]) {
      rod(m.white, wall + .44, .005, end, wall + .35, .733, end, .023);
      rod(m.white, wall + .07, .005, end, wall + .16, .733, end, .023);
    }
  }
  box(m.white, wall + .062, .36, s, .03, .72, length - .04);
  box(m.white, wall + .284, .365, d - .068, .47, .73, .034);
  const board = grand ? 0xe6a908 : 0x837f7b;
  box(board, wall + .019, 1.285, s, .038, .792, length - .05);
  box(m.white, wall + .029, .871, s, .059, .101, length - .05);
  for (let i = 0; i < 3; i++) {
    const sz = s + .25 * (i - 1);
    box(0xe2e1de, wall + .062, .873, sz, .02, .081, .155);
    for (const z of [sz - .035, sz + .035]) {
      box(m.dark, wall + .075, .886, z, .006, .014, .007);
      for (const side of [-1, 1]) box(m.dark, wall + .075, .86, z + side * .014, .006, .007, .012);
    }
  }
  // White open cubbies with a yellow backing vs the iQ grey wall cabinet.
  box(board, wall + .019, 1.857, s, .038, .38, length);
  for (const y of [1.667, 2.047]) box(m.white, wall + .144, y, s, .288, .026, length);
  for (let i = 0; i <= 3; i++) box(m.white, wall + .144, 1.857, start + i * length / 3, .286, .38, .024);
  if (!grand) {
    box(0xd0cdc6, wall + .293, 1.857, start + length / 3, .024, .381, length * 2 / 3);
    box(m.light, wall + .245, 1.644, s, .019, .021, length - .06);
  }
  for (let i = 0; i < 3; i++) {
    const z = d - .16 - .107 * i;
    box(i === 1 ? 0xc4996d : 0xe3cdab, wall + .156, 1.812, z, .216, .261, .098);
    rod(m.dark, wall + .26, 1.766, z, wall + .266, 1.766, z, .014);
  }
  for (let i = 0; i < 2; i++) box(i ? 0x426e69 : 0xd2a364, wall + .34, .79 + .025 * i, s - .10, .208, .024, .279, i * .16);
  const lampX = wall + .15, lampS = d - .29;
  disc(m.dark, lampX, .79, lampS, .076, .023);
  rod(grand ? 0xb28c48 : m.dark, lampX, .79, lampS, lampX, 1.21, lampS, .009);
  rod(m.dark, lampX, 1.21, lampS, lampX + .105, 1.21, lampS, .01);
  disc(grand ? 0x767777 : m.dark, lampX + .105, 1.164, lampS, .065, .10, .03);
  disc(m.light, lampX + .105, 1.112, lampS, .055, .012);

  const chairX = wall + .563, chairS = d - .57, shell = grand ? m.white : 0x716458;
  solid(chairX, chairS, .47, .46);
  shadow(chairX, chairS, .72, .75);
  rounded(shell, chairX, .455, chairS, .425, .061, .437, .03);
  rounded(shell, chairX + .195, .627, chairS, .056, .393, .425, .027, 0, -.13);
  if (grand) {
    disc(m.chrome, chairX, .26, chairS, .033, .36);
    for (let i = 0; i < 5; i++) {
      const a = i * Math.PI * .4, x = chairX + .21 * Math.cos(a), z = chairS + .21 * Math.sin(a);
      rod(m.chrome, chairX, .126, chairS, x, .059, z, .016);
      oval(m.dark, x, .035, z, .058, .07, .058);
    }
  } else {
    for (const a of [-1, 1]) for (const b of [-1, 1]) {
      rod(m.white, chairX + a * .203, .006, chairS + b * .185, chairX + a * .139, .443, chairS + b * .139, .016, .026);
    }
  }
}
