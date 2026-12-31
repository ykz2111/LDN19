import { feldaCommon, scapeCommon, buildCommonRoom } from './commonRooms.js';
import { superiorQueen } from './novotelRoom.js';
import { roomKit } from './roomKit.js';
import { fitBathroom } from './roomBathrooms.js';
import { furnishBronze, furnishScape } from './roomFurniture.js';
import { rafflesRoom, buildRafflesRoom } from './clusterRooms.js';

import { feldaEnsuite } from './feldaEnsuite.js';
import { scapeStudio } from './scapeStudio.js';
import { tourWindow, windowView } from './tourWindows.js';
import { buildCorridorDoorWall, buildClusterApartment } from './apartmentKit.js';
import { EXTRA_FELDA_TOURS, buildExtraAccommodationSuite } from './accommodationSuites.js';
import { RAFFLES_WING_TOURS, buildRafflesWing } from './rafflesBuilding.js';

// The first option retains the original E shortcut. Dates are creation dates
// of the reference views, not dates of construction or proof of 2019 finishes.
export const ROOM_TOURS = {
  felda: [feldaEnsuite, feldaCommon, {
    id: 'felda-bronze-studio', bronze: true, studio: true, detail: 'Compact kitchen · 18.6 m²',
    name: 'Felda House · Bronze Studio', tourTitle: 'Bronze Studio', tag: 'FELDA HOUSE · TOUR 25 JUL 2026',
    width: 3.40, depth: 5.46, height: 2.50, origin: 4800,
    entry: { x: .41, s: .58, yaw: -.054, pitch: -.092, eye: 1.35 },
    door: .43, window: .30, windowWidth: 1.88,
    bath: { partition: -.20, end: 2.37, opening: [.26, 1.25] }
  }, ...EXTRA_FELDA_TOURS],
  scape: [scapeStudio, scapeCommon],
  raffles: [rafflesRoom, ...RAFFLES_WING_TOURS],
  novotel: [superiorQueen]
};

const specs = new Map(Object.values(ROOM_TOURS).flat().map(tour => [tour.id, tour]));

export function buildStudentRoom(id, surfaces) {
  if (specs.get(id)?.amenity) return buildCommonRoom(specs.get(id), surfaces);
  if (id === rafflesRoom.id) return buildRafflesRoom(surfaces);
  const extra = buildExtraAccommodationSuite(id, surfaces) || buildRafflesWing(id, surfaces);
  if (extra) return extra;
  if (!specs.has(id)) return null;
  const spec = { ...specs.get(id), suite: true };
  spec.note ??= `Est. ${spec.width.toFixed(2)} × ${spec.depth.toFixed(2)} m`;
  const kit = roomKit(spec, surfaces);
  if (spec.fit) {
    // Build the joinery before the shell so the floor can bake contact shade
    // against the same footprints the visitor walks around.
    tourWindow(kit, spec);
    spec.fit(kit, spec);
    shell(kit, spec);
    entrance(kit, spec);
  } else {
    shell(kit, spec);
    entrance(kit, spec);
    glazing(kit, spec);
    fitBathroom(kit, spec);
    if (spec.bronze) furnishBronze(kit, spec);
    else {
      furnishScape(kit, spec);
      if (spec.apartment) {
        buildClusterApartment(kit, spec, {
          isRaffles: false, brand: 'scape', heroTier: 'Standard En-suite',
          flatPrefix: spec.flatPrefix || '12',
          roomW: spec.width, roomD: spec.depth,
          partyT: 0.12, wallT: 0.14, corridorMinS: -1.76, kitchenW: 5.60
        });
      }
    }
  }
  return kit.flush();
}

function shell(k, spec) {
  const { box, patch, disc, lamp, m } = k;
  const { width: w, depth: d, height: h, bronze, bath } = spec;
  const right = w / 2;
  const fade = distance => 1 - .34 * Math.exp(-Math.max(distance, 0) * 9);
  function floor(start, end, material) {
    patch(material, spec.fit ? 52 : 32, spec.fit ? 104 : 40, (u, t) => {
      const x = (u - .5) * w, s = start + t * (end - start);
      const edge = Math.min(right - Math.abs(x), s, d - s);
      const ambient = fade(edge) * (.79 + .34 * s / d) * (spec.fit ? k.floorShade(x, s) : 1);
      return [x, 0, s, ambient, x + right, s * .55];
    });
  }
  floor(0, bronze ? bath.end : d, spec.carpet ? m.carpet : m.oak);
  if (bronze) {
    floor(bath.end, d, m.carpet);
    box(m.steel, 0, .002, bath.end, w, .005, .026);
  }
  // Subtle warming toward the skirting, corner falloff and a wash of window light.
  for (const side of [-1, 1]) {
    patch(0xf5f3ee, 26, 16, (u, t) => {
      const s = d * (side > 0 ? 1 - u : u), y = t * h;
      const shade = fade(Math.min(y, h - y, s, d - s)) * (.80 + .24 * s / d);
      return [side * right, y, s, shade];
    });
    box(0xe4e1d9, side * (right - .009), .053, d / 2, .018, .106, d);
    box(0xbbb5ac, side * (right - .01), .012, d / 2, .02, .012, d);
  }
  patch(0xfdfbf7, 18, 30, (u, t) => {
    const x = (u - .5) * w, s = (1 - t) * d;
    return [x, h, s, fade(Math.min(s, d - s, right - Math.abs(x))) * (.92 + .16 * s / d)];
  });
  if (!spec.apartment) box(m.white, 0, h / 2, -.06, w, h, .12);
  const x = spec.fit ? spec.door : bronze ? .37 : -.43;
  if (spec.fit) {
    // Cool window bounce and a warmer interior fixture. The pod has its own
    // practical, so all four reference suites use three point lights apiece.
    const cx = spec.studio ? .18 : -.36;
    if (!spec.studio) for (const [px, z] of [[x, 1.27], [cx, 3.97]]) {
      disc(0xd7d6d3, px, h - .018, z, .175, .035);
      disc(m.light, px, h - .04, z, .165, .023, .16);
    }
    disc(m.white, cx, h - .022, 2.48, .07, .044);
    disc(0xc9c6c1, cx, h - .049, 2.48, .056, .013);
    disc(m.white, cx, h - .061, 2.48, .054, .014);
    lamp(cx, h - .51, spec.studio ? 2.89 : 2.31, 4.1, 0xfff0da, 5.2);
    k.windowLight(spec.window, h - .69, d - .54, 4.45, 0xe9f4ff, 5.4);
    return;
  }
  if (bronze) for (const s of [1.32, 3.99]) {
    disc(0xd2cfc8, x, h - .016, s, .187, .032);
    disc(m.light, x, h - .041, s, .18, .028, .17);
  }
  disc(0xe1dfd7, x, h - .023, 2.77, .063, .045);
  disc(0xfaf9f4, x, h - .049, 2.77, .049, .008);
  lamp(x, h - .38, 1.74, bronze ? 2.65 : 1.7, 0xfff0de, 4.4);
  k.windowLight(spec.window, h - .60, d - .51, bronze ? 3.85 : 2.6, 0xe7f4ff, 4.9);
}

function entrance(k, spec) {
  const { box, rod, oval, panel, print, m } = k;
  const { bronze, door: x } = spec;
  const w = bronze ? .90 : .827;
  if (spec.apartment) {
    buildCorridorDoorWall(k, {
      x0: -spec.width / 2, x1: spec.width / 2, sFront: 0, wallT: 0.14, h: spec.height,
      doorL: x - w / 2, doorR: x + w / 2, doorH: 2.09,
      wallMat: 0xf4f1e8, frameMat: 0xe9e4da, leafMat: m.white,
      plaqueBg: '#35312c', accentHex: '#c99b49',
      roomLabel: 'A', flatPrefix: spec.flatPrefix || '504',
      doorAngle: 2.60, hingeRight: false, skirtMat: 0x5c5349
    });
    return;
  }
  box(0xb7b2aa, x, 1.043, .014, w + .02, 2.086, .028);
  box(0xf0eee8, x, 1.036, .032, w, 2.063, .025);
  for (const side of [-1, 1]) {
    box(m.white, x + side * (w / 2 + .031), 1.071, .039, .05, 2.142, .078);
  }
  box(m.white, x, 2.112, .039, w, .06, .078);
  for (const y of [.26, 1, 1.86]) rod(m.chrome, x - w / 2, y, .056, x - w / 2, y + .086, .056, .009);
  box(m.steel, x - .24, 1.995, .088, .24, .067, .075);
  rod(m.chrome, x - .27, 2.035, .095, x - .05, 2.045, .18, .012);
  rod(m.chrome, x - .05, 2.045, .18, x + .08, 2.09, .09, .012);
  rod(m.chrome, x, 1.46, .04, x, 1.46, .054, .014);
  oval(m.dark, x, 1.46, .055, .013, .013, .008);
  const metal = bronze || spec.fit && spec.studio ? 0xb2996a : m.chrome;
  const handle = x + w / 2 - .09;
  box(metal, handle, 1.01, .052, .043, .177, .017);
  rod(metal, handle, 1.035, .05, handle, 1.035, .113, .017);
  rod(metal, handle, 1.035, .111, handle - .127, 1.035, .111, .012);
  if (bronze || spec.carpet) {
    rod(0x2264a9, x, 1.67, .044, x, 1.67, .048, .042, .042, 24);
    for (const y of [1.655, 1.666, 1.677]) box(m.white, x, y, .049, .042, .004, .002);
    if (spec.carpet) return;
    box(0xdfded9, 1.21, 2.08, .066, .40, .224, .13);
    box(m.white, 1.21, 2.09, .14, .35, .151, .023);
    box(m.white, 1.21, 2.336, .035, .132, .33, .07);
  } else {
    const notice = print(128, 192, ctx => {
      ctx.fillStyle = '#fffefa'; ctx.fillRect(0, 0, 128, 192);
      for (let i = 0; i < 5; i++) {
        ctx.fillStyle = ['#255584', '#227c57', '#227c57', '#b33428', '#4e4f51'][i];
        ctx.fillRect(8, 8 + i * 36, 112, 7);
        ctx.fillRect(8, 18 + i * 36, 16, 15);
        for (let j = 0; j < 4; j++) ctx.fillRect(30, 18 + i * 36 + j * 4, 83 - j * 8, 1.4);
      }
    });
    panel(notice, x, 1.65, .046, .213, .31, Math.PI);
    const switchX = spec.studio ? .032 : -.951;
    box(m.dark, switchX, 1.28, .34, .028, .153, .08);
    rod(m.white, switchX - .009, 1.48, .34, switchX + .029, 1.48, .34, .044);
  }
}

function glazing(k, spec) {
  const { m, box, rod, panel, print } = k;
  const { window: x, windowWidth: w, width, height, depth: d, bronze } = spec;
  const top = height - (bronze ? .115 : .34), bottom = bronze ? .045 : .30;
  const y = (top + bottom) / 2, h = top - bottom;
  const frame = bronze ? 0x52463d : 0x383735;
  for (const side of [-1, 1]) {
    const bw = (width - w) / 2 - side * x;
    box(m.white, x + side * (w + bw) / 2, height / 2, d + .115, bw, height, .23);
    box(frame, x + side * (w / 2 - .032), y, d + .045, .064, h, .12);
  }
  box(m.white, x, (height + top) / 2, d + .115, w, height - top, .23);
  box(m.white, x, bottom / 2, d + .115, w, bottom, .23);
  for (const edge of [top - .035, bottom + .035]) box(frame, x, edge, d + .045, w, .07, .12);
  // A local, original street elevation beyond the reveal, not the opaque blue
  // glass used on distant buildings. Offset gives parallax even at the sill.
  panel(windowView(print, 1024, 512, (ctx, W, H, night) => outlook(ctx, W, H, bronze, night)), x, 1.42, d + .80, 10, 7.3);
  panel(m.glass, x, y, d + .081, w - .10, h - .12);
  const split = bronze ? x - .21 : x + w / 2 - .04;
  const vent = split - (x - w / 2);
  box(frame, split, y, d + .02, .068, h, .107);
  box(frame, split - vent / 2, .89, d + .025, vent, .061, .12);
  const handle = bronze ? split - .068 : x - w / 2 + .095;
  rod(m.steel, handle, 1.27, d, handle, 1.27, d - .048, .011);
  rod(m.chrome, handle, 1.27, d - .048, handle, 1.15, d - .048, .01);
  box(0xf1efe9, x, top + .026, d - .038, w + .095, .081, .085);
  rod(0xb0a79d, x + w / 2 + .03, top, d - .028, x + w / 2 + .03, 1.26, d - .028, .003);
  if (bronze) {
    const screen = print(256, 512, ctx => {
      ctx.fillStyle = '#443934';
      for (let i = 0; i < 512; i += 4) {
        ctx.fillRect(0, i, 256, 1);
        if (i < 256) ctx.fillRect(i, 0, 1, 512);
      }
    }, true);
    screen.transparent = true;
    screen.depthWrite = false;
    screen.opacity = .54;
    panel(screen, split - vent / 2, y, d + .006, vent - .073, h - .14);
  } else {
    box(0xabc7d4, x, .604, d + .064, w - .104, .544, .013);
    box(m.white, x, top - .052, d - .046, w + .046, .108, .018);
    rod(0xc51718, x - w / 2 - .035, top + .053, d - .085, x + w / 2 + .035, top + .053, d - .085, .027);
  }
}

// Small, deliberately soft shapes: foliage, overcast light and the blocks
// seen through the glazing. The room geometry is the limit of the walk.
function outlook(ctx, w, h, bronze, night = false) {
  let seed = 813;
  const random = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  const sky = ctx.createLinearGradient(0, 160, 0, 337);
  sky.addColorStop(0, night ? '#162c50' : '#d7e7f2'); sky.addColorStop(.55, night ? '#826777' : '#fcffff');
  sky.addColorStop(.56, night ? '#33394a' : '#b8c2bb'); sky.addColorStop(1, night ? '#1e2732' : '#a3a29c');
  ctx.fillStyle = sky; ctx.fillRect(0, 0, w, h);
  for (let i = 0; i < 16; i++) {
    const x = i * 70, windows = bronze ? 7 : 6;
    const y = bronze && i === 8 ? 169 : 216 + random() * 48;
    ctx.fillStyle = night ? ['#374157','#303446','#38485a','#424358'][i%4] : ['#e7e5df', '#c4bbac', '#d2dde6', '#e3e1d8'][i % 4];
    ctx.fillRect(x, y, 70, 316 - y);
    ctx.fillStyle = night ? '#202d42' : bronze ? '#7b8faf' : '#829496';
    ctx.fillRect(x, y, 19, 316 - y);
    for (let row = y + 4; row < 310; row += 10) for (let col = 0; col < windows; col++) {
      const tone = random();
      ctx.fillStyle = night ? (tone>.82 ? '#ffda9d' : tone>.7 ? '#bf986f' : '#15273b') : tone>.5 ? '#879298' : '#aebbc4';
      ctx.fillRect(x + 2 + col * 10, row, 5, 6);
      ctx.fillStyle = '#14233355'; ctx.fillRect(x + 4 + col * 10, row, .6, 6);
    }
  }
  for (let i = 0; i < 29; i++) {
    const x = random() * w, y = 256 + random() * 51;
    ctx.fillStyle = '#7d796e'; ctx.fillRect(x, y, 3, 340 - y);
    const radius = 14 + random() * 35;
    for (let j = 0; j < 580; j++) {
      const angle = j * 6.28 / 90, r = radius * Math.sqrt(random());
      ctx.fillStyle = night ? ['#1a2631','#202e36','#1b2935','#2a3235'][j%4] : ['#748461', '#9caa78', '#abb88d', '#859669'][j % 4];
      ctx.fillRect(x + Math.sin(angle) * r, y + Math.cos(angle) * r, 2 + random() * 5, 2 + random() * 5);
    }
  }
  ctx.fillStyle = night ? '#16284526' : 'rgba(248,252,255,.24)'; ctx.fillRect(0, 0, w, h);
}
