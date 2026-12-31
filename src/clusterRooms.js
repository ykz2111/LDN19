import * as THREE from 'three';
import { pillow, cloth } from './tourDetails.js';
import { roomKit } from './roomKit.js';
import { windowView } from './tourWindows.js';
import { buildClusterApartment, buildCorridorDoorWall } from './apartmentKit.js';

// Full 5-bedroom cluster apartment around the Bronze En-suite.
export const rafflesRoom = {
  id: 'raffles-bronze-ensuite', detail: '5-bed flat · full walkthrough', representative: true,
  apartment: true, flatPrefix: '8',
  note: '5-bed flat · Est. 19.2 × 6.4 m',
  name: 'Raffles House · Bronze En-suite', tourTitle: 'Bronze En-suite',
  tag: 'RAFFLES HOUSE · FLAT 8', origin: 5200,
  width: 2.56, depth: 4.69, height: 2.55, window: .09, deskStart: 2.91,
  entry: { x: -.49, s: .91, yaw: .078, pitch: -.148, eye: 1.45 },
  // iQ Bedrooms tour and Bronze gallery: wardrobe on the study side.
  bath: { partition: -.18, end: 1.96, opening: [.36, 1.30], shower: 1.21 }
};

export function buildRafflesRoom(surfaces) {
  const spec = { ...rafflesRoom, suite: true };
  const kit = roomKit(spec, surfaces);
  const { m } = kit;
  // The kit's materials belong to this room only. Keep the floor and fitted
  // joinery distinct, particularly the grey planks vs pale oak at Sterling.
  m.wood = m.oak.clone();
  m.wood.color.setHex(0xffe6c6);
  m.oak.color.setHex(0xd5d9de);
  m.mirror = m.chrome.clone();
  m.mirror.color.setHex(0xb7c9d0);
  m.mirror.metalness = .62;
  shell(kit, spec);
  windowWall(kit, spec);
  bathroom(kit, spec);
  wardrobe(kit, spec);
  bed(kit, spec);
  study(kit, spec);
  buildClusterApartment(kit, spec, {
    isRaffles: true, flatPrefix: '8',
    roomW: spec.width, roomD: spec.depth,
    partyT: 0.12, wallT: 0.14, corridorMinS: -1.74, kitchenW: 5.80
  });
  return kit.flush();
}

function shell(k, spec) {
  const { m, box, patch, disc, lamp, solid } = k;
  const { width: w, depth: d, height: h, bath } = spec;
  const r = w / 2, door = (bath.partition - r) / 2;
  // Bake gentle contact falloff along edges; no shadow maps or per-frame work.
  const shade = (dist, s) => (1 - .34 * Math.exp(-dist * 10)) * (.76 + .37 * s / d);
  patch(m.oak, 26, 40, (u, t) => {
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
  buildCorridorDoorWall(k, {
    x0: -r, x1: r, sFront: 0, wallT: 0.14, h,
    doorL: door - 0.445, doorR: door + 0.445, doorH: 2.09,
    wallMat: 0xf5f2e9, frameMat: 0x26282c, leafMat: m.wood,
    plaqueBg: '#2b322c', accentHex: '#4a7a2e',
    roomLabel: 'A', flatPrefix: '8',
    doorAngle: 2.58, hingeRight: false, skirtMat: 0x3b3d3a
  });
  for (const [x, s] of [[door, 1.22], [0, d - 1.46]]) {
    disc(m.steel, x, h - .014, s, .118, .028);
    disc(m.light, x, h - .032, s, .105, .012);
  }
  lamp(-.15, h - .36, 1.50, 3.1, 0xffefd9, 4.4);
  k.windowLight(spec.window, h - .65, d - .56, 3.6, 0xe9f5ff, 4.8);
}

function windowWall(k, spec) {
  const { m, box, print, panel, solid } = k;
  const { depth: d, width, height, window: x } = spec;
  const r = width / 2, w = .89;
  // Set a translucent-looking view behind the reveals; no specific floor or
  // sightline is claimed.
  const view = windowView(print, 256, 512, (g, W, H, night) => {
    const sky = g.createLinearGradient(0, 0, 0, H);
    sky.addColorStop(0, night ? '#1a3254' : '#bad9f0');
    sky.addColorStop(.6, night ? '#947674' : '#fffefa');
    sky.addColorStop(1, night ? '#22283b' : '#e1eaeb');
    g.fillStyle = sky; g.fillRect(0, 0, W, H);
    g.fillStyle = night ? '#353b4d' : '#e0e2df'; g.fillRect(52,104,210,408);
    for (let i=0;i<4;i++) for (let j=0;j<5;j++) {
      const a=67+i*51, b=125+j*84, seed=(i*17+j*7+i*j)%13;
      g.fillStyle = night ? '#172334' : '#778284'; g.fillRect(a-3,b-4,31,58);
      g.fillStyle = night ? (seed<4 ? '#ffd59b' : '#213049') : '#9fb6bf';
      g.fillRect(a,b,26,53);
      g.fillStyle = night ? '#16223394' : '#e1ececd0';
      g.fillRect(a,b,26,seed*2.8); g.fillRect(a+10,b,2,53);
      g.fillRect(a-5,b+53,36,3);
    }
    g.fillStyle = night ? '#33394796' : '#f3f4f390'; g.fillRect(0,310,256,202);
  });
  panel(view, x, 1.30, d + .09, w, 2.24);
  panel(m.glass, x, 1.30, d + .054, w - .05, 2.18);
  for (const side of [-1, 1]) {
    const span = r - w / 2 - side * x;
    box(m.white, x + side * (w + span) / 2, height / 2, d + .09, span, height, .18);
    box(m.dark, x + side * (w / 2 - .025), 1.30, d + .044, .05, 2.24, .085);
  }
  box(m.white, x, .09, d + .09, w, .18, .18);
  box(m.white, x, height - .065, d + .09, w, .13, .18);
  const rail = 1.26;
  for (const y of [.21, rail, 2.39]) box(m.dark, x, y, d + .04, w, .06, .085);
  box(m.chrome, x - w / 2 + .034, rail + .15, d - .024, .018, .14, .055);
  box(m.white, x, .16, d - .012, w + .07, .05, .17);
  box(0xbfbcb4, x, 2.22, d - .047, w + .11, .55, .034);
  box(m.white, x, 1.95, d - .05, w + .12, .023, .04);
  box(m.white, x + w / 2 + .07, 1.94, d - .052, .006, 1, .006);
  box(m.wood, .89, 1.27, d - .027, .49, 1.98, .05);
  box(m.mirror, .89, 1.27, d - .06, .435, 1.92, .02);
  box(m.white, x, .38, d - .106, .81, .43, .08);
  for (let i = 0; i < 18; i++) box(m.white, x - .38 + i * .045, .38, d - .152, .028, .41, .014);
  solid(x, d - .08, .81, .16);
  solid(.89, d - .035, .49, .07);
}

function bathroom(k, spec) {
  const { m, box, solid, rounded, oval, rod, disc, shadow } = k;
  const { width, height: h } = spec;
  const { partition: p, end, opening: [a, b], shower } = spec.bath;
  const r = width / 2, span = r - p, mid = (p + r) / 2;
  const floor = m.tile.clone();
  floor.color.setHex(0xa39e96);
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
  const trim = m.wood;
  box(m.white, p, (h + 2.09) / 2, (a + b) / 2, .08, h - 2.09, b - a);
  for (const s of [a, b]) box(trim, p, 1.05, s, .11, 2.10, .045);
  box(trim, p, 2.09, (a + b) / 2, .11, .054, b - a + .04);
  box(m.steel, p, .018, (a + b) / 2, .12, .018, b - a);
  k.hingedDoor({
    hingeX: p, hingeS: a, width: b - a, height: 2.05,
    dirX: 0, dirS: 1, swing: -Math.PI / 2, startOpen: false,
    leafMat: m.white, handleMat: m.chrome, name: 'en-suite-A'
  });
  disc(m.light, mid, h - .02, .9, .1, .035);

  // Basin and WC share the service wall, opposite the towel rail and shower.
  const sink = .23, wc = .87;
  box(floor, mid, .72, .041, span, 1.44, .022);
  box(m.steel, sink, 1.63, .074, .57, .79, .04);
  box(m.mirror, sink, 1.63, .098, .54, .76, .012);
  box(m.light, sink, 2.03, .117, .56, .035, .085);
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

  const left = .35, far = end - .075;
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
  const rail = 1.51, cx = (p + left) / 2;
  box(m.tile, cx, h / 2, rail + .05, left - p, h, .06);
  for (const edge of [p + .073, left - .075]) disc(m.chrome, edge, 1.21, rail, .014, .96);
  for (let i = 0; i < 8; i++) box(m.chrome, cx, .76 + i * .13, rail, left - p - .14, .019, .024);
  rounded(0x124b56, cx, 1.31, rail - .027, .32, .73, .04, .019);
  rounded(0xe4a421, cx - .04, 1.08, rail - .07, .21, .43, .04, .019);
  solid(cx, (end + rail - .09) / 2, left - p, end - rail + .09);
}

function wardrobe(k, spec) {
  const { m, box, solid } = k;
  const { deskStart, width } = spec;
  const a = 2.04, b = deskStart - .04;
  const left = -width / 2, right = -width / 2 + .50;
  box(m.dark, (left + right) / 2, 1.09, (a + b) / 2, right - left, 2.18, b - a);
  for (const i of [-1, 1]) {
    box(m.wood, right + .012, 1.13, (a + b) / 2 + i * (b - a) / 4,
      .022, 2.09, (b - a) / 2 - .009);
    box(m.dark, right + .035, 1.13, (a + b) / 2 + i * .042, .028, .35, .015);
  }
  box(m.wood, (left + right) / 2, 1.09, a, right - left, 2.18, .022);
  box(m.wood, (left + right) / 2, 1.09, b, right - left, 2.18, .022);
  solid((left + right) / 2 + .024, (a + b) / 2, right - left + .048, b - a);
}

// A fine neutral grid continues across the top and the drape.
function checks(k) {
  const mat = k.print(256, 256, g => {
    g.fillStyle = '#f1e7d8';
    g.fillRect(0, 0, 256, 256);
    for (let axis = 0; axis < 2; axis++) {
      for (let i = 0; i < 256; i += 32) {
        g.fillStyle = '#64504499';
        g.fillRect(i, 0, 1.6, 256);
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
  const { width, bath } = spec;
  const x = width / 2 - .64, head = bath.end + .085, centre = head + .95;
  // The small double and joinery dimensions are estimates.
  k.bed(x, centre, 1.25, 1.94);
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
  const pattern = checks(k);
  const grey = 0x9caeb7;
  function cover(material, start, length, lift) {
    patch(material, 84, 62, (u, t) => {
      const fold = .009 * Math.sin(u * 33 + t * 9) + .005 * Math.sin(u * 55 - t * 16);
      const drop = Math.max(0, 1 - u * 9);
      const y = .556 + lift + fold - .23 * drop ** 2 - .043 * t ** 10;
      return [x - .63 + u * 1.23, y, head + start + t * length, 1 - .38 * drop, u * 3.6, t * length * 3];
    });
  }
  rounded(0xeae3d7, x, .505, head + 1.10, 1.21, .091, 1.63, .042);
  cover(pattern, .30, 1.63, 0);
  cover(grey, 1.19, .56, .033);
  const ivory = cloth(k, '#e8dfce'), sand = cloth(k, '#dbceb6');
  for (const side of [-1, 1]) {
    pillow(k, ivory, x + side * .28, .696, head + .146, .56, .37, .205, side * .08, .31, .035);
    pillow(k, sand, x + side * .30, .681, head + .306, .39, .313, .16, side * .12, .23);
  }
  pillow(k, cloth(k, '#799181'), x, .72, head + .414, .42, .38, .16, -.12, .23, .047);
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

function study(k, spec) {
  const { box, rounded, solid, disc, rod, shadow, m } = k;
  const { depth: d, width, deskStart: start } = spec;
  const wall = -width / 2, length = d - .04 - start, s = start + length / 2;
  solid(wall + .27, s, .54, length);
  shadow(wall + .21, s, 1.13, length + .48);
  // Rounded aisle-facing oak desk edge on white splayed legs.
  rounded(m.wood, wall + .27, .745, s, .54, .056, length, .027);
  for (const end of [start + .12, d - .16]) {
    rod(m.white, wall + .44, .005, end, wall + .35, .733, end, .023);
    rod(m.white, wall + .07, .005, end, wall + .16, .733, end, .023);
  }
  box(m.white, wall + .062, .36, s, .03, .72, length - .04);
  box(m.white, wall + .284, .365, d - .068, .47, .73, .034);
  const board = 0x837f7b;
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
  // Open end cubby and grey wall cabinet.
  box(board, wall + .019, 1.857, s, .038, .38, length);
  for (const y of [1.667, 2.047]) box(m.white, wall + .144, y, s, .288, .026, length);
  for (let i = 0; i <= 3; i++) box(m.white, wall + .144, 1.857, start + i * length / 3, .286, .38, .024);
  box(0xd0cdc6, wall + .293, 1.857, start + length / 3, .024, .381, length * 2 / 3);
  box(m.light, wall + .245, 1.644, s, .019, .021, length - .06);
  for (let i = 0; i < 3; i++) {
    const z = d - .16 - .107 * i;
    box(i === 1 ? 0xc4996d : 0xe3cdab, wall + .156, 1.812, z, .216, .261, .098);
    rod(m.dark, wall + .26, 1.766, z, wall + .266, 1.766, z, .014);
  }
  for (let i = 0; i < 2; i++) box(i ? 0x426e69 : 0xd2a364, wall + .34, .79 + .025 * i, s - .10, .208, .024, .279, i * .16);
  const lampX = wall + .15, lampS = d - .29;
  disc(m.dark, lampX, .79, lampS, .076, .023);
  rod(m.dark, lampX, .79, lampS, lampX, 1.21, lampS, .009);
  rod(m.dark, lampX, 1.21, lampS, lampX + .105, 1.21, lampS, .01);
  disc(m.dark, lampX + .105, 1.164, lampS, .065, .10, .03);
  disc(m.light, lampX + .105, 1.112, lampS, .055, .012);

  const chairX = wall + .563, chairS = d - .57, shell = 0x716458;
  solid(chairX, chairS, .47, .46);
  shadow(chairX, chairS, .72, .75);
  rounded(shell, chairX, .455, chairS, .425, .061, .437, .03);
  rounded(shell, chairX + .195, .627, chairS, .056, .393, .425, .027, 0, -.13);
  for (const a of [-1, 1]) for (const b of [-1, 1]) {
    rod(m.white, chairX + a * .203, .006, chairS + b * .185, chairX + a * .139, .443, chairS + b * .139, .016, .026);
  }
}
