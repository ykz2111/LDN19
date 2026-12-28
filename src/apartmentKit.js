import * as THREE from 'three';
import { cloth, pillow, postcards, run } from './tourDetails.js';
import { mirror, shower, toilet } from './roomBathrooms.js';
import { socket } from './roomFurniture.js';

// Shared architectural builder for full 5-bedroom PBSA cluster apartments
// (Felda House Flat 504 & Raffles House Flat 8). Keeps the existing hero
// en-suite bedroom untouched at x = 0, opens its front fire door with a real
// full-thickness reveal into a central corridor, and connects Rooms B–E plus a
// sunlit corner shared kitchen & living lounge.

const ROOM_THEMES = {
  felda: [
    {
      label: 'B', tier: 'Ground En-suite', title: 'Room 504B · Ground En-suite', duvet: '#edeae4', throw: '#3f536b',
      headboard: '#8f8479', pinboard: '#5d7b74', cushion: '#d49a47', chair: '#363a42',
      accent: '#4a6b82', doorAngle: 2.58, blinds: 0.42, bookColor: 0x3b586e
    },
    {
      label: 'C', tier: 'Standard En-suite', title: 'Room 504C · Standard En-suite', duvet: '#f2ece3', throw: '#9e5340',
      headboard: '#b39f8b', pinboard: '#2e4a63', cushion: '#dfd3b5', chair: '#403937',
      accent: '#a85a44', doorAngle: 2.64, blinds: 0.25, bookColor: 0x8f4338
    },
    {
      label: 'D', tier: 'Classic En-suite', title: 'Room 504D · Classic En-suite', duvet: '#ebe6db', throw: '#4c6e55',
      headboard: '#998d7e', pinboard: '#d9a926', cushion: '#b56e54', chair: '#2f3834',
      accent: '#4c7356', doorAngle: 2.54, blinds: 0.56, bookColor: 0x45694e
    },
    {
      label: 'E', tier: 'Large En-suite', title: 'Room 504E · Large En-suite', duvet: '#f1e7e1', throw: '#6b535f',
      headboard: '#a8968b', pinboard: '#c7aa8b', cushion: '#4c6e68', chair: '#3a353c',
      accent: '#785866', doorAngle: 2.68, blinds: 0.34, bookColor: 0x6c4c5d
    }
  ],
  raffles: [
    {
      label: 'B', tier: 'Bronze En-suite Plus', title: 'Room 8B · Bronze En-suite Plus', duvet: '#ecebe6', throw: '#2e455c',
      headboard: '#d4bc9c', pinboard: '#556e5c', cushion: '#c88d55', chair: '#4a4e54',
      accent: '#32506b', doorAngle: 2.60, blinds: 0.36, bookColor: 0x2c4861
    },
    {
      label: 'C', tier: 'Silver En-suite', title: 'Room 8C · Silver En-suite', duvet: '#f2eadc', throw: '#a87d44',
      headboard: '#c9b498', pinboard: '#44594a', cushion: '#3a5452', chair: '#5c5247',
      accent: '#8c6936', doorAngle: 2.66, blinds: 0.48, bookColor: 0x99703c
    },
    {
      label: 'D', tier: 'Gold En-suite', title: 'Room 8D · Gold En-suite', duvet: '#ece5dc', throw: '#6e5245',
      headboard: '#bfa890', pinboard: '#6e767b', cushion: '#5b8270', chair: '#3d4045',
      accent: '#755649', doorAngle: 2.52, blinds: 0.28, bookColor: 0x6d4e42
    },
    {
      label: 'E', tier: 'Bronze En-suite Premium', title: 'Room 8E · Bronze En-suite Premium', duvet: '#eef0eb', throw: '#3e624f',
      headboard: '#c6b69d', pinboard: '#7c7065', cushion: '#d49d76', chair: '#4f4a43',
      accent: '#365e47', doorAngle: 2.62, blinds: 0.52, bookColor: 0x3b634b
    }
  ],
  scape: [
    {
      label: 'B', tier: 'Medium En-suite', title: 'Room 12B · Medium En-suite', duvet: '#eef1f6', throw: '#225ea8',
      headboard: '#8a95a5', pinboard: '#b7ab96', cushion: '#e0b422', chair: '#343b46',
      accent: '#2364aa', doorAngle: 2.60, blinds: 0.30, bookColor: 0x225699
    },
    {
      label: 'C', tier: 'Large En-suite', title: 'Room 12C · Large En-suite', duvet: '#f3efe6', throw: '#2a8f88',
      headboard: '#b8a995', pinboard: '#3a6e72', cushion: '#d13b6f', chair: '#3e3a37',
      accent: '#2a8f88', doorAngle: 2.65, blinds: 0.44, bookColor: 0x227873
    },
    {
      label: 'D', tier: 'Standard Plus En-suite', title: 'Room 12D · Standard Plus En-suite', duvet: '#eee9df', throw: '#c9386b',
      headboard: '#9c9286', pinboard: '#b7ab96', cushion: '#2a7c76', chair: '#3a353d',
      accent: '#c23667', doorAngle: 2.55, blinds: 0.24, bookColor: 0xad2e5a
    },
    {
      label: 'E', tier: 'Corner En-suite', title: 'Room 12E · Corner En-suite', duvet: '#edf0ec', throw: '#d8a628',
      headboard: '#a49b8e', pinboard: '#44637a', cushion: '#255c99', chair: '#363c40',
      accent: '#c7961e', doorAngle: 2.62, blinds: 0.40, bookColor: 0xb88919
    }
  ]
};

// Cuts a true full-thickness wall along X (at fixed sCenter, thickness wallT)
// with a clean door opening [doorL, doorR] up to doorH. Zero slivers across the
// opening, exact contact jambs, threshold strip, swung-open FD30S fire door,
// hinges, hydraulic closer, lever handles, spyhole, kickplate & room plaque.
export function buildCorridorDoorWall(k, opts) {
  const {
    x0, x1, sFront = 0, wallT = 0.14, h, doorL, doorR, doorH = 2.09,
    wallMat = 0xf4f1e8, frameMat = 0x34312d, leafMat = 0xd9be99,
    plaqueBg = '#2c3034', plaqueFg = '#f4f0e7', accentHex = '#4a7a2e',
    roomLabel = 'A', flatPrefix = '504', doorAngle = 2.62,
    hingeRight = true, skirtMat = 0x4b433b, corridorSideMat = 0xf0ece3
  } = opts;
  const { box, rod, disc, solid, panel, print, m } = k;
  const sMid = sFront - wallT / 2;
  const sCorr = sFront - wallT;

  // Left & right full-thickness wall piers
  if (doorL > x0 + 0.01) {
    const w = doorL - x0, cx = (x0 + doorL) / 2;
    box(wallMat, cx, h / 2, sMid, w, h, wallT);
    solid(cx, sMid, w, wallT);
    box(skirtMat, cx, 0.055, sCorr - 0.008, w, 0.11, 0.016);
    box(skirtMat, cx, 0.055, sFront + 0.008, w, 0.11, 0.016);
  }
  if (x1 > doorR + 0.01) {
    const w = x1 - doorR, cx = (doorR + x1) / 2;
    box(wallMat, cx, h / 2, sMid, w, h, wallT);
    solid(cx, sMid, w, wallT);
    box(skirtMat, cx, 0.055, sCorr - 0.008, w, 0.11, 0.016);
    box(skirtMat, cx, 0.055, sFront + 0.008, w, 0.11, 0.016);
  }
  // Header above door
  const doorW = doorR - doorL, doorC = (doorL + doorR) / 2;
  box(corridorSideMat, doorC, (h + doorH) / 2, sMid, doorW, h - doorH, wallT);

  // Full-thickness timber/dark FD30S door frame & architraves on both faces
  for (const xj of [doorL + 0.018, doorR - 0.018]) {
    box(frameMat, xj, doorH / 2, sMid, 0.036, doorH, wallT + 0.012);
    box(frameMat, xj, doorH / 2, sCorr - 0.009, 0.056, doorH + 0.04, 0.018);
    box(frameMat, xj, doorH / 2, sFront + 0.009, 0.056, doorH + 0.04, 0.018);
  }
  box(frameMat, doorC, doorH - 0.018, sMid, doorW, 0.036, wallT + 0.012);
  box(frameMat, doorC, doorH + 0.008, sCorr - 0.009, doorW + 0.072, 0.056, 0.018);
  box(frameMat, doorC, doorH + 0.008, sFront + 0.009, doorW + 0.072, 0.056, 0.018);

  // Brushed steel doorway threshold bar
  box(m.steel, doorC, 0.006, sMid, doorW - 0.036, 0.012, wallT + 0.018);

  // Swung-open FD30S fire door leaf into corridor (leaves clear walkway!)
  const leafW = doorW - 0.068;
  const leafT = 0.044;
  const hx = hingeRight ? doorR - 0.034 : doorL + 0.034;
  const hs = sCorr - 0.014;
  // Angle swings outward into -s corridor and folds toward the long wall side
  const dirX = hingeRight ? -1 : 1;
  const ex = hx + Math.cos(doorAngle) * leafW * dirX;
  const es = hs - Math.sin(doorAngle) * leafW;
  run(k, leafMat, hx, hs, ex, es, 1.028, doorH - 0.056, leafT, true);

  // Normal facing outward from leaf face toward the corridor
  const dx = (ex - hx) / leafW, ds = (es - hs) / leafW;
  const nx = -ds * dirX, ns = dx * dirX;
  const lx = (hx + ex) / 2, ls = (hs + es) / 2;

  // Kickplate on lower face (both sides) & hinges
  const kpOff = leafT / 2 + 0.003;
  run(k, m.steel,
    hx + dx * 0.04 + nx * kpOff, hs + ds * 0.04 + ns * kpOff,
    ex - dx * 0.04 + nx * kpOff, es - ds * 0.04 + ns * kpOff,
    0.11, 0.18, 0.004);
  for (const hy of [0.28, 1.05, 1.82]) {
    rod(m.chrome, hx, hy - 0.04, hs, hx, hy + 0.04, hs, 0.01);
  }
  // Lever handles on both faces near free edge
  const handX = ex - dx * 0.09, handS = es - ds * 0.09;
  for (const side of [-1, 1]) {
    const px = handX + nx * side * (leafT / 2 + 0.012);
    const ps = handS + ns * side * (leafT / 2 + 0.012);
    rod(m.chrome, px, 1.02, ps, px + nx * side * 0.048, 1.02, ps + ns * side * 0.048, 0.011);
    rod(m.chrome,
      px + nx * side * 0.048, 1.02, ps + ns * side * 0.048,
      px + nx * side * 0.048 - dx * 0.12, 1.02, ps + ns * side * 0.048 - ds * 0.12, 0.01);
    disc(m.chrome, px, 1.02, ps, 0.025, 0.01);
  }
  // Overhead hydraulic closer arm & body
  box(m.steel, doorC + (hingeRight ? 0.18 : -0.18), doorH - 0.08, sCorr - 0.04, 0.22, 0.055, 0.05);
  rod(m.chrome,
    doorC + (hingeRight ? 0.14 : -0.14), doorH - 0.08, sCorr - 0.06,
    hx + dx * 0.24 + nx * 0.03, doorH - 0.08, hs + ds * 0.24 + ns * 0.03, 0.008);

  // Room number plaque on corridor wall beside the door opening
  const plaqueX = Math.min(x1 - 0.22, Math.max(x0 + 0.22, doorR + 0.22));
  const plaque = print(256, 160, (g, W, H) => {
    g.fillStyle = plaqueBg; g.fillRect(0, 0, W, H);
    g.fillStyle = accentHex; g.fillRect(0, 0, 18, H);
    g.fillStyle = plaqueFg; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.font = 'bold 28px Arial'; g.fillText(`FLAT ${flatPrefix}`, W / 2 + 6, 44);
    g.font = 'bold 78px Arial'; g.fillText(roomLabel, W / 2 + 6, 108);
  });
  panel(plaque, plaqueX, 1.56, sCorr - 0.012, 0.18, 0.115, 0);

  // Floor-mounted rubber doorstop along corridor
  disc(m.steel, ex + dx * 0.02, 0.018, es + ds * 0.02, 0.024, 0.036);
  disc(m.dark, ex + dx * 0.02, 0.042, es + ds * 0.02, 0.018, 0.018);

  // Corridor ceiling blue "Fire door keep shut" disc on leaf (circular alpha mask, zero black corners!)
  const fireDisc = print(128, 128, (g, W, H) => {
    g.clearRect(0, 0, W, H);
    g.fillStyle = '#1b5fa8'; g.beginPath(); g.arc(64, 64, 58, 0, Math.PI * 2); g.fill();
    g.strokeStyle = '#ffffff'; g.lineWidth = 3; g.beginPath(); g.arc(64, 64, 53, 0, Math.PI * 2); g.stroke();
    g.fillStyle = '#ffffff'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.font = 'bold 21px Arial';
    g.fillText('FIRE', 64, 38); g.fillText('DOOR', 64, 62); g.fillText('KEEP', 64, 84); g.fillText('SHUT', 64, 104);
  });
  fireDisc.transparent = true;
  fireDisc.alphaTest = 0.45;
  panel(fireDisc, lx + nx * (kpOff + 0.002), 1.56, ls + ns * (kpOff + 0.002), 0.088, 0.088,
    Math.atan2(nx, -ns));

  // Interior light switch next to the door inside the bedroom
  const swX = doorR + 0.16;
  if (swX < x1 - 0.08) {
    box(m.white, swX, 1.24, sFront + 0.012, 0.086, 0.086, 0.018);
    box(0xdddad2, swX, 1.24, sFront + 0.022, 0.024, 0.038, 0.008);
  }
}

// Secondary furnished en-suite bedroom (B, C, D, or E). Mirrors the high-craft
// geometry & realism of the hero rooms while giving each flatmate their own
// colour palette, desk clutter, framed art, and lighting character.
function buildSecondaryBedroom(k, cfg) {
  const {
    cx, w, d, h, wallT = 0.14, theme, isRaffles = false,
    flatPrefix, doorAngle, corridorS = -0.14, roomIndex = 0
  } = cfg;
  const { box, rounded, rod, disc, oval, panel, patch, print, shadow, solid, m } = k;
  const x0 = cx - w / 2, x1 = cx + w / 2;
  const floorMat = isRaffles ? m.oak : m.carpet;

  // Floor & ceiling with baked edge occlusion + subtle window daylight gradient
  const shade = (dist, s) => (1 - 0.31 * Math.exp(-Math.max(dist, 0) * 9)) * (0.78 + 0.33 * s / d);
  patch(floorMat, 20, 32, (u, t) => {
    const x = x0 + u * w, s = t * d;
    return [x, 0, s, shade(Math.min(x - x0, x1 - x, s, d - s), s), u * w, s * 0.58];
  });
  patch(0xfbf9f4, 14, 24, (u, t) => {
    const x = x0 + u * w, s = (1 - t) * d;
    return [x, h, s, shade(Math.min(x - x0, x1 - x, s, d - s), s) * 1.04];
  });

  // Side walls (inner surface linings + skirtings)
  for (const side of [-1, 1]) {
    const wx = side < 0 ? x0 : x1;
    patch(0xf4f1e8, 22, 12, (u, t) => {
      const s = d * (side > 0 ? 1 - u : u), y = t * h;
      return [wx, y, s, shade(Math.min(y, h - y, s, d - s), s)];
    });
    box(isRaffles ? m.white : 0xe4e0d8, wx - side * 0.009, 0.052, d / 2, 0.018, 0.104, d);
  }

  // Acoustic ceiling light disk
  disc(0xdad7d0, cx - 0.25, h - 0.016, d * 0.62, 0.145, 0.032);
  disc(m.light, cx - 0.25, h - 0.034, d * 0.62, 0.132, 0.014);
  disc(0xdad7d0, cx - 0.45, h - 0.016, 1.05, 0.115, 0.028);
  disc(m.light, cx - 0.45, h - 0.032, 1.05, 0.10, 0.012);

  // Exterior window wall with real cut opening, mullions, sill, frit, blind & view
  const winW = isRaffles ? 0.94 : 1.62;
  const winX = cx + 0.08;
  const sill = isRaffles ? 0.19 : 0.04;
  const top = h - (isRaffles ? 0.16 : 0.11);
  const wy = (sill + top) / 2, wh = top - sill;
  const wl = winX - winW / 2, wr = winX + winW / 2;
  const frame = isRaffles ? 0x26282c : 0x5c4c40;
  for (const [a, b] of [[x0, wl], [wr, x1]]) {
    if (b - a > 0.01) box(m.white, (a + b) / 2, h / 2, d + 0.11, b - a, h, 0.22);
  }
  box(m.white, winX, sill / 2, d + 0.11, winW, sill, 0.22);
  box(m.white, winX, (top + h) / 2, d + 0.11, winW, h - top, 0.22);
  for (const px of [wl + 0.03, wr - 0.03]) box(frame, px, wy, d + 0.06, 0.06, wh, 0.1);
  for (const py of [sill + 0.03, top - 0.03]) box(frame, winX, py, d + 0.06, winW, 0.06, 0.1);
  if (!isRaffles) box(frame, winX - 0.22, wy, d + 0.06, 0.055, wh, 0.1);
  box(frame, winX, isRaffles ? 1.24 : 0.94, d + 0.06, winW, 0.05, 0.1);
  box(m.white, winX, sill + 0.01, d - 0.015, winW + 0.09, 0.04, 0.17);
  // Roller blind pulled down to room-specific height
  const blindDrop = wh * theme.blinds;
  box(0xf0eee8, winX, top + 0.03, d - 0.03, winW + 0.1, 0.075, 0.07);
  box(0xdcd8ce, winX, top - blindDrop / 2, d - 0.045, winW + 0.05, blindDrop, 0.018);
  box(0xc8c3b8, winX, top - blindDrop, d - 0.045, winW + 0.06, 0.016, 0.022);
  panel(m.glass, winX, wy, d + 0.09, winW - 0.08, wh - 0.08);
  // Radiator beneath window
  box(0xe2e0da, winX, sill + 0.28, d - 0.09, Math.min(winW - 0.1, 0.92), 0.44, 0.065);
  solid(winX, d - 0.08, Math.min(winW - 0.1, 0.92), 0.14);

  // Corridor door wall with true open doorway
  const doorW = isRaffles ? 0.89 : Math.min(0.83, w * 0.41);
  const doorCenter = cx - w / 2 + 0.11 + doorW / 2;
  buildCorridorDoorWall(k, {
    x0, x1, sFront: 0, wallT, h,
    doorL: doorCenter - doorW / 2, doorR: doorCenter + doorW / 2,
    doorH: 2.09,
    wallMat: isRaffles ? 0xf5f2e9 : 0xf4f1e8,
    frameMat: isRaffles ? 0x26282c : 0xe9e4da,
    leafMat: isRaffles ? m.wood : m.white,
    plaqueBg: isRaffles ? '#2b322c' : '#35312c',
    accentHex: isRaffles ? '#4a7a2e' : '#c99b49',
    roomLabel: theme.label,
    flatPrefix,
    doorAngle,
    hingeRight: true,
    skirtMat: isRaffles ? 0x3b3d3a : 0x5c5349
  });

  // Private En-suite bathroom pod on the RIGHT side of each bedroom
  const podW = Math.min(isRaffles ? 1.46 : 1.39, w - doorW - 0.22);
  const podL = x1 - podW;
  const podEnd = isRaffles ? 1.96 : 2.15;
  const podMid = (podL + x1) / 2;
  const tileFloor = m.tile.clone(); tileFloor.color.setHex(isRaffles ? 0xa39e96 : 0xaca394);
  box(tileFloor, podMid, 0.008, podEnd / 2, podW, 0.016, podEnd);
  box(m.tile, x1 - 0.018, h / 2, podEnd / 2, 0.036, h, podEnd);
  box(m.tile, podMid, h / 2, 0.02, podW, h, 0.04);
  box(m.tile, podMid, h / 2, podEnd - 0.05, podW, h, 0.08);
  box(m.white, podMid, h / 2, podEnd - 0.008, podW, h, 0.016);
  solid(podMid, podEnd - 0.045, podW, 0.092);
  // Bathroom side partition with open doorway
  const opA = 0.34, opB = 1.24;
  for (const [s0, s1] of [[0, opA], [opB, podEnd]]) {
    box(m.white, podL, h / 2, (s0 + s1) / 2, 0.08, h, s1 - s0);
    solid(podL, (s0 + s1) / 2, 0.08, s1 - s0);
  }
  box(m.white, podL, (h + 2.08) / 2, (opA + opB) / 2, 0.08, h - 2.08, opB - opA);
  for (const zs of [opA, opB]) box(isRaffles ? m.wood : 0xe9e5db, podL, 1.04, zs, 0.11, 2.08, 0.04);
  box(m.steel, podL, 0.008, (opA + opB) / 2, 0.11, 0.012, opB - opA);
  disc(m.light, podMid, h - 0.022, 0.9, 0.10, 0.024);

  // Sanitaryware: basin, mirror, WC, glass shower, towel rail
  const sinkX = podL + 0.36;
  rounded(m.gloss, sinkX, 0.80, 0.21, 0.44, 0.09, 0.33, 0.03);
  disc(m.chrome, sinkX, 0.89, 0.10, 0.022, 0.11);
  rod(m.chrome, sinkX, 0.92, 0.10, sinkX, 0.90, 0.20, 0.013);
  rod(m.chrome, sinkX, 0.74, 0.20, sinkX, 0.49, 0.20, 0.022);
  solid(sinkX, 0.22, 0.46, 0.42);
  box(m.steel, sinkX, 1.56, 0.06, 0.50, 0.74, 0.04);
  mirror(k, sinkX, 1.56, 0.085, 0.47, 0.71, Math.PI, true);
  toilet(k, x1 - 0.38, 0.42);
  shower(k, x1 - 0.42, podEnd - 0.46, 0.76, 0.78, !isRaffles);
  // Chrome towel rail with themed hand towel
  const railX = x1 - 0.06;
  for (const zs of [0.80, 1.18]) disc(m.chrome, railX, 1.08, zs, 0.013, 0.86);
  for (let i = 0; i < 10; i++) rod(m.chrome, railX, 0.72 + i * 0.075, 0.80, railX, 0.72 + i * 0.075, 1.18, 0.009);
  rounded(theme.accent, railX - 0.035, 1.16, 0.99, 0.042, 0.48, 0.24, 0.018);

  // Wardrobe along left wall between entrance & desk
  const wr0 = podEnd + 0.06, wr1 = wr0 + 0.82;
  const wrC = (wr0 + wr1) / 2;
  box(m.dark, x0 + 0.25, 1.08, wrC, 0.50, 2.16, wr1 - wr0);
  for (const side of [-1, 1]) {
    box(isRaffles ? m.wood : m.gloss, x0 + 0.50, 1.09, wrC + side * 0.20, 0.025, 2.08, 0.38);
    rod(m.chrome, x0 + 0.535, 1.02, wrC + side * 0.04, x0 + 0.535, 1.28, wrC + side * 0.04, 0.008);
  }
  solid(x0 + 0.26, wrC, 0.52, wr1 - wr0 + 0.02);

  // Small double bed with themed duvet, draped throw, headboard & pillows
  const bedW = 1.20, bedL = 1.90;
  const bedX = x1 - 0.62, bedHead = podEnd + 0.06, bedC = bedHead + bedL / 2;
  k.bed(bedX, bedC, bedW, bedL);
  shadow(bedX, bedC, 1.72, 2.45);
  box(isRaffles ? m.wood : 0xbeb5a8, bedX, 0.16, bedC, bedW - 0.04, 0.30, bedL - 0.04);
  rounded(m.white, bedX, 0.41, bedC, bedW, 0.18, bedL, 0.055);
  rounded(cloth(k, theme.headboard), bedX, 0.72, bedHead - 0.025, bedW + 0.04, 0.70, 0.05, 0.02);

  const duvetMat = cloth(k, theme.duvet);
  const throwMat = cloth(k, theme.throw);
  function drape(mat, start, span, lift) {
    patch(mat, 30, 26, (u, t) => {
      const a = (u - 0.5) * (bedW + 0.28), b = start + t * span;
      const side = Math.max(0, Math.abs(a) - bedW / 2 + 0.02);
      const foot = Math.max(0, b - bedL + 0.06);
      const ripple = 0.008 * Math.sin(24 * u + 8 * t + roomIndex);
      return [bedX + Math.max(-bedW / 2 - 0.05, Math.min(bedW / 2 + 0.05, a)),
        0.54 + lift + ripple - Math.hypot(side, foot) * 0.9,
        bedHead + Math.min(b, bedL + 0.04),
        0.98 + ripple * 4 - 0.32 * side - 0.25 * foot, u * 2.2, t * 2.2];
    });
  }
  drape(duvetMat, 0.22, 1.72, 0);
  drape(throwMat, 1.18, 0.78, 0.028);
  for (const sgn of [-1, 1]) {
    pillow(k, duvetMat, bedX + sgn * 0.27, 0.67, bedHead + 0.18, 0.52, 0.34, 0.19, sgn * 0.05, 0.38);
  }
  pillow(k, cloth(k, theme.cushion), bedX, 0.71, bedHead + 0.36, 0.42, 0.32, 0.16, 0.08 * (roomIndex % 2 ? 1 : -1), 0.22, 0.06);

  // Framed wall art above the bed head
  const art = print(192, 240, g => {
    g.fillStyle = '#f8f5ee'; g.fillRect(0, 0, 192, 240);
    g.fillStyle = theme.accent;
    if (roomIndex % 3 === 0) {
      g.beginPath(); g.arc(96, 108, 58, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#e7dcc8'; g.fillRect(42, 136, 108, 62);
    } else if (roomIndex % 3 === 1) {
      g.fillRect(28, 34, 136, 166);
      g.fillStyle = '#f0e7d6'; g.beginPath(); g.arc(96, 118, 42, 0, Math.PI * 2); g.fill();
    } else {
      for (let i = 0; i < 4; i++) {
        g.fillStyle = i % 2 ? theme.accent : '#d8c3a5';
        g.fillRect(28 + i * 32, 48 + (i % 2) * 32, 28, 128);
      }
    }
  });
  box(isRaffles ? m.wood : m.dark, bedX, 1.32, bedHead + 0.015, 0.40, 0.50, 0.024);
  panel(art, bedX, 1.32, bedHead + 0.032, 0.36, 0.46, Math.PI);

  // Study desk, pedestal, pinboard, overhead cubbies, lamp, chair & clutter
  const dk0 = wr1 + 0.06, dk1 = d - 0.14, dkC = (dk0 + dk1) / 2, dkLen = dk1 - dk0;
  const oak = m.oak.clone(); oak.color.setHex(isRaffles ? 0xffe4c2 : 0xe5c7a6);
  box(oak, x0 + 0.28, 0.745, dkC, 0.56, 0.038, dkLen);
  box(m.white, x0 + 0.27, 0.36, dk0 + 0.02, 0.52, 0.72, 0.03);
  box(m.white, x0 + 0.27, 0.36, dk1 - 0.02, 0.52, 0.72, 0.03);
  box(0xbbb6ad, x0 + 0.26, 0.36, dk0 + 0.22, 0.48, 0.70, 0.38);
  for (let i = 0; i < 3; i++) box(m.white, x0 + 0.51, 0.16 + i * 0.22, dk0 + 0.22, 0.025, 0.20, 0.36);
  solid(x0 + 0.28, dkC, 0.56, dkLen);
  shadow(x0 + 0.28, dkC, 0.90, dkLen + 0.22);

  // Pinboard & postcards
  box(theme.pinboard, x0 + 0.016, 1.36, dkC, 0.028, 0.96, dkLen - 0.06);
  const cards = postcards(k);
  for (let i = 0; i < 4; i++) {
    panel(cards[(i + roomIndex) % 3], x0 + 0.038, 1.24 + (i % 2) * 0.20, dk0 + 0.24 + i * 0.26, 0.13, 0.10, Math.PI / 2);
  }
  socket(k, x0 + 0.04, 0.92, dkC, -1);

  // Overhead shelf cubbies + books
  for (const sy of [1.74, 2.12]) box(m.white, x0 + 0.15, sy, dkC, 0.30, 0.024, dkLen - 0.04);
  for (let i = 0; i <= 3; i++) box(m.white, x0 + 0.15, 1.93, dk0 + 0.02 + i * (dkLen - 0.04) / 3, 0.30, 0.39, 0.022);
  for (let i = 0; i < 6; i++) {
    const bh = 0.19 + (i * 7 + roomIndex) % 5 * 0.018;
    box([theme.bookColor, 0xd8cbb2, 0x5c6469, 0xc7a373][i % 4], x0 + 0.16, 1.755 + bh / 2, dk0 + 0.18 + i * 0.038, 0.16, bh, 0.03);
  }

  // Desk lamp + open laptop + mug
  disc(m.dark, x0 + 0.16, 0.775, dk1 - 0.22, 0.075, 0.02);
  rod(m.chrome, x0 + 0.16, 0.78, dk1 - 0.22, x0 + 0.18, 1.16, dk1 - 0.22, 0.008);
  rod(m.dark, x0 + 0.18, 1.16, dk1 - 0.22, x0 + 0.27, 1.09, dk1 - 0.28, 0.026, 0.068, 18);
  rod(m.light, x0 + 0.27, 1.09, dk1 - 0.28, x0 + 0.274, 1.084, dk1 - 0.282, 0.056);
  // Laptop
  box(m.steel, x0 + 0.30, 0.772, dkC, 0.22, 0.012, 0.32);
  box(m.dark, x0 + 0.20, 0.875, dkC, 0.012, 0.21, 0.32, 0, 0.22);
  // Ceramic mug
  disc(theme.accent, x0 + 0.34, 0.805, dkC - 0.30, 0.036, 0.088);

  // Study chair tucked neatly by the desk
  const chX = x0 + 0.64, chS = dkC + 0.12;
  solid(chX, chS, 0.44, 0.44);
  for (let i = 0; i < 5; i++) {
    const a = i * Math.PI * 0.4;
    rod(m.dark, chX, 0.12, chS, chX + 0.22 * Math.cos(a), 0.06, chS + 0.22 * Math.sin(a), 0.014);
    oval(m.dark, chX + 0.22 * Math.cos(a), 0.035, chS + 0.22 * Math.sin(a), 0.055, 0.07, 0.055);
  }
  disc(m.dark, chX, 0.26, chS, 0.028, 0.32);
  const chCloth = cloth(k, theme.chair);
  rounded(chCloth, chX, 0.45, chS, 0.42, 0.075, 0.43, 0.035);
  rounded(chCloth, chX + 0.19, 0.69, chS, 0.06, 0.42, 0.42, 0.028, 0, -0.09);

  // Small potted plant by the window corner
  const px = x0 + 0.18, ps = dk1 - 0.04;
  disc(0xded9cf, px, 0.83, ps, 0.06, 0.12, 0.07);
  for (let i = 0; i < 8; i++) {
    const a = i * 2.4;
    oval(i % 2 ? 0x2f5e36 : 0x3f7344, px + Math.cos(a) * 0.065, 0.94 + (i % 3) * 0.03, ps + Math.sin(a) * 0.065, 0.09, 0.02, 0.05, a, 0.35);
  }
}

// Corner shared kitchen & living lounge — full 5-bed PBSA amenity hub:
// dual-aspect windows, 2 ovens & hobs & extractors, 2 tall fridge-freezers,
// sink & drainer, microwave/kettle/toaster, numbered resident cupboards A–E,
// 6-seat dining table, two deep fabric sofas, coffee table, rug, TV & media unit.
function buildSharedKitchenLounge(k, cfg) {
  const {
    x0, x1, sMin, sMax, h, isRaffles = false, flatPrefix,
    openS0, openS1, wallT = 0.12
  } = cfg;
  const { box, rounded, rod, disc, ring, oval, panel, patch, print, shadow, solid, lamp, m } = k;
  const w = x1 - x0, d = sMax - sMin, cx = (x0 + x1) / 2, cs = (sMin + sMax) / 2;

  // Dual-zone floor: timber/stone plank throughout kitchen & lounge
  const kFloor = m.oak.clone();
  kFloor.color.setHex(isRaffles ? 0xd9dde2 : 0xe4d4bf);
  const shade = (dist) => 1 - 0.24 * Math.exp(-Math.max(dist, 0) * 6);
  patch(kFloor, 24, 30, (u, t) => {
    const x = x0 + u * w, s = sMin + t * d;
    return [x, 0, s, shade(Math.min(x - x0, x1 - x, s - sMin, sMax - s)), u * w * 0.85, t * d * 0.85];
  });
  patch(0xfcfaf5, 16, 22, (u, t) => {
    const x = x0 + u * w, s = sMax - t * d;
    return [x, h, s, shade(Math.min(x - x0, x1 - x, s - sMin, sMax - s)) * 1.03];
  });

  // Back wall (corridor spine at sMin)
  box(0xf4f1e8, cx, h / 2, sMin - 0.06, w + 0.16, h, 0.12);
  box(isRaffles ? 0x3b3d3a : 0x5c5349, cx, 0.055, sMin + 0.008, w, 0.11, 0.016);
  solid(cx, sMin - 0.06, w + 0.16, 0.14);

  // Party wall dividing Room E from Kitchen/Lounge — cut open cleanly at corridor!
  const wx = x0 - wallT / 2;
  if (openS0 > sMin + 0.01) {
    box(0xf4f1e8, wx, h / 2, (sMin + openS0) / 2, wallT, h, openS0 - sMin);
    solid(wx, (sMin + openS0) / 2, wallT, openS0 - sMin);
  }
  if (sMax > openS1 + 0.01) {
    box(0xf4f1e8, wx, h / 2, (openS1 + sMax) / 2, wallT, h, sMax - openS1);
    solid(wx, (openS1 + sMax) / 2, wallT, sMax - openS1);
  }
  box(0xf4f1e8, wx, (h + 2.15) / 2, (openS0 + openS1) / 2, wallT, h - 2.15, openS1 - openS0);
  // Framed opening jambs & steel threshold strip
  const jambMat = isRaffles ? 0x2a2e2c : 0xe9e4da;
  for (const zs of [openS0 + 0.02, openS1 - 0.02]) {
    box(jambMat, wx, 1.075, zs, wallT + 0.03, 2.15, 0.04);
  }
  box(jambMat, wx, 2.14, (openS0 + openS1) / 2, wallT + 0.03, 0.05, openS1 - openS0 + 0.04);
  box(m.steel, wx, 0.006, (openS0 + openS1) / 2, wallT + 0.03, 0.012, openS1 - openS0 - 0.04);
  // Subtle "SHARED KITCHEN & LOUNGE" sign above doorway on corridor side
  const kSign = print(512, 96, (g, W, H) => {
    g.fillStyle = isRaffles ? '#2b322c' : '#332e29'; g.fillRect(0, 0, W, H);
    g.fillStyle = isRaffles ? '#568d3a' : '#d2a23d'; g.fillRect(0, 0, W, 8);
    g.fillStyle = '#f5f1e8'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.font = 'bold 34px Arial'; g.fillText('KITCHEN & LOUNGE', W / 2, H / 2 + 4);
  });
  panel(kSign, x0 - wallT - 0.012, 2.28, (openS0 + openS1) / 2, 0.88, 0.165, -Math.PI / 2);

  // Dual-aspect corner Wembley glazing: stadium arch on far window, residential park skyline on east return
  const frameMat = isRaffles ? 0x24272b : 0x57483e;
  const makeView = (seedNum, showArch) => print(1024, 512, (g, W, H) => {
    const sky = g.createLinearGradient(0, 0, 0, H * 0.56);
    sky.addColorStop(0, '#9fc4e2'); sky.addColorStop(0.75, '#f2f7fb'); sky.addColorStop(1, '#dce5ea');
    g.fillStyle = sky; g.fillRect(0, 0, W, H);
    g.fillStyle = '#b9c4c8'; g.fillRect(0, H * 0.56, W, H * 0.44);
    let seed = seedNum;
    const rand = () => (seed = seed * 16807 % 2147483647) / 2147483647;
    for (let i = 0; i < 18; i++) {
      const bx = i * 62 - 10, bh = 80 + rand() * 155, by = H * 0.56 - bh;
      g.fillStyle = ['#dfd9cd', '#c7cfd4', '#d2c2b2', '#cfd6d6'][i % 4];
      g.fillRect(bx, by, 54, bh + 90);
      g.fillStyle = '#6f818d';
      for (let r = by + 10; r < H * 0.72; r += 16) for (let c = bx + 6; c < bx + 48; c += 12) {
        g.fillRect(c, r, 6, 9);
      }
    }
    if (showArch) {
      g.strokeStyle = 'rgba(245,248,252,0.85)'; g.lineWidth = 6;
      g.beginPath(); g.arc(W * 0.52, H * 0.57, 130, Math.PI, Math.PI * 2); g.stroke();
    } else {
      for (let i = 0; i < 12; i++) {
        g.fillStyle = i % 2 ? '#788e6d' : '#657a5c';
        g.beginPath(); g.arc(40 + i * 88, H * 0.57, 34 + rand() * 20, 0, Math.PI * 2); g.fill();
      }
    }
    g.fillStyle = 'rgba(255,255,255,0.22)'; g.fillRect(0, 0, W, H);
  }, true);
  const winView = makeView(isRaffles ? 419 : 211, true);
  const eastView = makeView(isRaffles ? 733 : 607, false);

  // Far sMax wall with broad two-bay window overlooking Wembley
  const fwl = x0 + 0.65, fwr = x1 - 0.65, fww = fwr - fwl, fwc = (fwl + fwr) / 2;
  const fSill = 0.52, fTop = h - 0.16, fwy = (fSill + fTop) / 2, fwh = fTop - fSill;
  box(0xf4f1e8, (x0 + fwl) / 2, h / 2, sMax + 0.1, fwl - x0, h, 0.2);
  box(0xf4f1e8, (fwr + x1) / 2, h / 2, sMax + 0.1, x1 - fwr, h, 0.2);
  box(0xf4f1e8, fwc, fSill / 2, sMax + 0.1, fww, fSill, 0.2);
  box(0xf4f1e8, fwc, (fTop + h) / 2, sMax + 0.1, fww, h - fTop, 0.2);
  for (const px of [fwl + 0.035, fwc, fwr - 0.035, fwl + fww * 0.25, fwl + fww * 0.75]) {
    box(frameMat, px, fwy, sMax + 0.05, 0.058, fwh, 0.11);
  }
  for (const py of [fSill + 0.03, fTop - 0.03, 1.32]) box(frameMat, fwc, py, sMax + 0.05, fww, 0.055, 0.11);
  box(m.white, fwc, fSill + 0.012, sMax - 0.015, fww + 0.12, 0.04, 0.18);
  panel(winView, fwc, 1.35, sMax + 1.4, fww + 5.5, 4.8);
  panel(m.glass, fwc, fwy, sMax + 0.09, fww - 0.08, fwh - 0.08);
  solid(cx, sMax + 0.08, w, 0.2);

  // East x1 wall with tall return window beside the lounge sofa
  const ewl = sMin + 2.45, ewr = sMax - 0.85, eww = ewr - ewl, ewc = (ewl + ewr) / 2;
  box(0xf4f1e8, x1 + 0.1, h / 2, (sMin + ewl) / 2, 0.2, h, ewl - sMin);
  box(0xf4f1e8, x1 + 0.1, h / 2, (ewr + sMax) / 2, 0.2, h, sMax - ewr);
  box(0xf4f1e8, x1 + 0.1, fSill / 2, ewc, 0.2, fSill, eww);
  box(0xf4f1e8, x1 + 0.1, (fTop + h) / 2, ewc, 0.2, h - fTop, eww);
  for (const pz of [ewl + 0.035, ewc, ewr - 0.035]) box(frameMat, x1 + 0.05, fwy, pz, 0.11, fwh, 0.058);
  for (const py of [fSill + 0.03, fTop - 0.03, 1.32]) box(frameMat, x1 + 0.05, py, ewc, 0.11, 0.055, eww);
  box(m.white, x1 - 0.015, fSill + 0.012, ewc, 0.18, 0.04, eww + 0.12);
  panel(eastView, x1 + 1.4, 1.35, ewc, eww + 4.5, 4.8, -Math.PI / 2);
  panel(m.glass, x1 + 0.09, fwy, ewc, eww - 0.08, fwh - 0.08, -Math.PI / 2);
  solid(x1 + 0.08, cs, 0.2, d);

  // ---------------- FITTED L-SHAPED SHARED KITCHEN (along sMin wall) ----------------
  const splashMat = isRaffles ? 0x3b6346 : 0x0c888c;
  const cabLow = isRaffles ? 0x45494c : m.gloss;
  const cabHigh = isRaffles ? m.wood : m.gloss;
  const worktop = isRaffles ? 0xe7e3da : 0xddcaa9;
  const runStart = x0 + 0.25, runLen = 4.00, runEnd = runStart + runLen, runMid = (runStart + runEnd) / 2;

  // Base units, recessed toe-kick, worktop & splashback along sMin
  box(0x2d2e30, runMid, 0.06, sMin + 0.28, runLen, 0.12, 0.56);
  box(0x525252, runMid, 0.49, sMin + 0.30, runLen, 0.74, 0.58);
  box(worktop, runMid, 0.885, sMin + 0.32, runLen + 0.04, 0.05, 0.64);
  box(splashMat, runMid, 1.18, sMin + 0.02, runLen, 0.56, 0.022);
  // Under-cabinet warm LED strip
  box(m.light, runMid, 1.455, sMin + 0.26, runLen - 0.16, 0.014, 0.025);
  solid(runMid, sMin + 0.33, runLen, 0.66);
  shadow(runMid, sMin + 0.42, runLen + 0.25, 1.05);

  // 6 cabinet doors / 2 built-in fan ovens with brushed handles
  for (let i = 0; i < 6; i++) {
    const ux = runStart + (i + 0.5) * (runLen / 6), uw = runLen / 6 - 0.014;
    if (i === 1 || i === 4) {
      // Built-in stainless-steel oven + 4-zone black glass induction hob
      box(m.steel, ux, 0.49, sMin + 0.595, uw, 0.68, 0.025);
      box(0x161a1e, ux, 0.45, sMin + 0.612, uw - 0.05, 0.44, 0.018);
      box(0x2f383f, ux, 0.44, sMin + 0.623, uw - 0.16, 0.28, 0.008);
      rod(m.chrome, ux - uw * 0.35, 0.64, sMin + 0.65, ux + uw * 0.35, 0.64, sMin + 0.65, 0.012);
      for (const sx of [-0.14, 0, 0.14]) rod(m.steel, ux + sx, 0.76, sMin + 0.61, ux + sx, 0.76, sMin + 0.635, 0.016);
      // Black glass induction hob + cooking rings
      rounded(0x131518, ux, 0.916, sMin + 0.33, uw - 0.04, 0.014, 0.48, 0.008);
      for (const dx of [-0.13, 0.13]) for (const ds of [-0.11, 0.11]) {
        ring(0x6e7276, ux + dx, 0.925, sMin + 0.33 + ds, 0.072, 0.0025, 0, Math.PI / 2);
      }
      // Stainless chimney extractor hood above each hob
      box(m.steel, ux, 1.66, sMin + 0.26, uw - 0.04, 0.06, 0.48);
      box(m.steel, ux, 2.08, sMin + 0.15, 0.24, 0.80, 0.26);
      box(m.light, ux, 1.628, sMin + 0.32, uw * 0.5, 0.008, 0.04);
    } else {
      box(cabLow, ux, 0.49, sMin + 0.595, uw, 0.71, 0.025);
      rod(m.chrome, ux - 0.11, 0.78, sMin + 0.63, ux + 0.11, 0.78, sMin + 0.63, 0.008);
    }
  }

  // Upper resident storage cupboards labelled A, B, C, D, E!
  const cupXs = [0, 2, 3, 5];
  const letters = ['A', 'B', 'C', 'D', 'E'];
  cupXs.forEach((slot, idx) => {
    const ux = runStart + (slot + 0.5) * (runLen / 6), uw = runLen / 6 - 0.014;
    box(0xd9d6cf, ux, 1.84, sMin + 0.17, uw, 0.74, 0.34);
    box(cabHigh, ux, 1.84, sMin + 0.345, uw - 0.01, 0.73, 0.024);
    const badge = print(64, 64, g => {
      g.fillStyle = isRaffles ? '#325e1c' : '#2a2e33'; g.fillRect(0, 0, 64, 64);
      g.fillStyle = '#f5f1e8'; g.font = 'bold 38px Arial'; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillText(letters[idx], 32, 34);
    });
    panel(badge, ux, 1.84, sMin + 0.362, 0.09, 0.09, Math.PI);
  });
  // Overhead resident bridge cupboard 'E' above the two tall fridge-freezers
  const bridgeX = runEnd + 0.78;
  box(0xd9d6cf, bridgeX, 2.20, sMin + 0.24, 1.38, 0.44, 0.48);
  box(cabHigh, bridgeX, 2.20, sMin + 0.486, 1.36, 0.42, 0.024);
  const badgeE = print(64, 64, g => {
    g.fillStyle = isRaffles ? '#325e1c' : '#2a2e33'; g.fillRect(0, 0, 64, 64);
    g.fillStyle = '#f5f1e8'; g.font = 'bold 38px Arial'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText('E', 32, 34);
  });
  panel(badgeE, bridgeX, 2.20, sMin + 0.502, 0.09, 0.09, Math.PI);

  // Stainless steel sink, drainer & gooseneck tap (centered at slot 2.5)
  const sinkX = runStart + 2.5 * (runLen / 6);
  rounded(m.steel, sinkX, 0.916, sMin + 0.33, 0.88, 0.016, 0.48, 0.01);
  rounded(0x636b6e, sinkX - 0.18, 0.922, sMin + 0.33, 0.36, 0.008, 0.36, 0.005);
  disc(m.chrome, sinkX - 0.18, 0.928, sMin + 0.33, 0.032, 0.005);
  for (let i = 0; i < 8; i++) box(m.chrome, sinkX + 0.22, 0.926, sMin + 0.19 + i * 0.04, 0.32, 0.006, 0.012);
  rod(m.chrome, sinkX - 0.18, 0.92, sMin + 0.13, sinkX - 0.18, 1.18, sMin + 0.13, 0.014);
  rod(m.chrome, sinkX - 0.18, 1.18, sMin + 0.13, sinkX - 0.18, 1.18, sMin + 0.28, 0.013);
  rod(m.chrome, sinkX - 0.18, 1.18, sMin + 0.28, sinkX - 0.18, 1.11, sMin + 0.28, 0.011);

  // Countertop appliances: microwave, kettle, toaster, knife block, fruit bowl
  box(m.steel, runStart + 0.32, 1.05, sMin + 0.28, 0.46, 0.28, 0.34);
  box(0x1b2025, runStart + 0.29, 1.05, sMin + 0.455, 0.32, 0.20, 0.012);
  disc(m.steel, runEnd - 0.35, 1.02, sMin + 0.28, 0.08, 0.21, 0.06);
  rounded(m.dark, runEnd - 0.62, 0.99, sMin + 0.28, 0.24, 0.17, 0.18, 0.035);
  disc(0xdfcdb2, runStart + 2.05, 0.96, sMin + 0.35, 0.14, 0.09, 0.17);
  for (let i = 0; i < 4; i++) oval([0xcf3d2f, 0x76a83a, 0xe8b92e, 0xd86b24][i], runStart + 2.0 + (i % 2) * 0.08, 1.02, sMin + 0.32 + Math.floor(i / 2) * 0.07, 0.075, 0.07, 0.075);

  // TWO tall stainless-steel fridge-freezers right beside the kitchen run
  for (let fi = 0; fi < 2; fi++) {
    const fx = runEnd + 0.42 + fi * 0.72;
    box(0xc7ccd0, fx, 0.96, sMin + 0.34, 0.66, 1.92, 0.66);
    box(0xb2b8bd, fx, 0.96, sMin + 0.675, 0.64, 1.88, 0.02);
    box(0x454a4f, fx, 0.80, sMin + 0.688, 0.64, 0.022, 0.012);
    rod(m.chrome, fx - 0.25, 0.95, sMin + 0.715, fx - 0.25, 1.38, sMin + 0.715, 0.011);
    rod(m.chrome, fx - 0.25, 0.42, sMin + 0.715, fx - 0.25, 0.72, sMin + 0.715, 0.011);
    box(0x16222a, fx, 1.62, sMin + 0.689, 0.11, 0.055, 0.008);
    // Colourful fridge magnets / flat notes on door
    if (fi === 0) {
      box(0xf5eedb, fx + 0.10, 1.35, sMin + 0.69, 0.14, 0.18, 0.004, 0, 0, 0.07);
      box(0xd75645, fx + 0.10, 1.42, sMin + 0.695, 0.022, 0.022, 0.006);
    }
    solid(fx, sMin + 0.35, 0.68, 0.72);
  }
  // Twin brushed-steel recycling / waste bins
  for (let bi = 0; bi < 2; bi++) {
    const bx = x0 + 0.36 + bi * 0.38, bs = sMin + 1.45;
    box(0xbcc0c4, bx, 0.34, bs, 0.32, 0.68, 0.28);
    box(bi ? 0x2f6e46 : 0x2e3136, bx, 0.69, bs, 0.33, 0.035, 0.29);
    solid(bx, bs, 0.34, 0.30);
  }
  // Red fire blanket & wall clock on party wall
  box(0xb21a16, x0 + 0.04, 1.46, sMin + 0.96, 0.06, 0.20, 0.18);
  disc(m.dark, runMid, 2.18, sMin + 0.02, 0.16, 0.035);
  rod(m.white, runMid, 2.18, sMin + 0.035, runMid, 2.18, sMin + 0.042, 0.14);

  // ---------------- DINING TABLE & 6 CHAIRS (centre) ----------------
  const dtX = x0 + 2.25, dtS = cs + 0.12;
  const oakTop = m.oak.clone(); oakTop.color.setHex(0xe5c79e);
  rounded(oakTop, dtX, 0.74, dtS, 2.10, 0.048, 0.96, 0.015);
  for (const ax of [-0.90, 0.90]) for (const az of [-0.36, 0.36]) {
    rod(m.dark, dtX + ax, 0.02, dtS + az, dtX + ax, 0.72, dtS + az, 0.022);
  }
  solid(dtX, dtS, 2.12, 0.98);
  shadow(dtX, dtS, 2.85, 1.65);
  // Table runner & mugs
  box(isRaffles ? 0x3b6346 : 0x4b6e75, dtX, 0.768, dtS, 1.80, 0.006, 0.28);
  for (const dx of [-0.45, 0.38]) disc(0xf2ede3, dtX + dx, 0.805, dtS + 0.14, 0.04, 0.088);
  disc(0xdecba8, dtX, 0.80, dtS, 0.14, 0.07, 0.16);
  // 6 dining chairs (3 each side)
  const chairMat = cloth(k, isRaffles ? '#3b4a42' : '#404854');
  for (const side of [-1, 1]) for (let i = -1; i <= 1; i++) {
    const chX = dtX + i * 0.66, chS = dtS + side * 0.68 + (i === 0 ? side * 0.04 : 0);
    rounded(chairMat, chX, 0.45, chS, 0.42, 0.055, 0.40, 0.022);
    rounded(chairMat, chX, 0.68, chS + side * 0.18, 0.42, 0.40, 0.05, 0.022);
    for (const ax of [-0.17, 0.17]) for (const az of [-0.16, 0.16]) {
      rod(m.dark, chX + ax, 0.01, chS + az, chX + ax, 0.44, chS + az, 0.014);
    }
    solid(chX, chS, 0.44, 0.44);
  }

  // ---------------- LIVING LOUNGE (by the sunlit corner windows!) ----------------
  const lgX = x1 - 1.55, lgS = sMax - 1.55;
  // Woven area rug
  const rug = print(256, 256, g => {
    g.fillStyle = isRaffles ? '#d8d4c9' : '#d8d3c9'; g.fillRect(0, 0, 256, 256);
    g.strokeStyle = isRaffles ? '#4a6b52' : '#4e6372'; g.lineWidth = 4;
    for (let i = 16; i < 256; i += 32) {
      g.beginPath(); g.moveTo(0, i); g.lineTo(256, i); g.stroke();
      g.beginPath(); g.moveTo(i, 0); g.lineTo(i, 256); g.stroke();
    }
  });
  panel(rug, lgX, 0.008, lgS, 2.75, 2.05, 0, -Math.PI / 2);

  // Main velvet sofa facing the TV wall (on the x0 side)
  const sofaMat = cloth(k, isRaffles ? '#2b5e43' : '#3a4a5e');
  const pillA = cloth(k, isRaffles ? '#d4a64a' : '#d8b464');
  const pillB = cloth(k, isRaffles ? '#e5dfd3' : '#70948c');
  rounded(sofaMat, lgX + 0.92, 0.24, lgS, 0.84, 0.34, 2.15, 0.06);
  rounded(sofaMat, lgX + 1.24, 0.56, lgS, 0.22, 0.56, 2.15, 0.07);
  for (const dz of [-0.98, 0.98]) rounded(sofaMat, lgX + 0.92, 0.44, lgS + dz, 0.84, 0.28, 0.18, 0.055);
  for (const dz of [-0.66, 0, 0.66]) {
    rounded(sofaMat, lgX + 0.88, 0.40, lgS + dz, 0.72, 0.14, 0.62, 0.05);
    pillow(k, dz === 0 ? pillB : pillA, lgX + 1.06, 0.62, lgS + dz, 0.38, 0.38, 0.17, -Math.PI / 2, 0.22, 0.06);
  }
  solid(lgX + 0.92, lgS, 0.88, 2.18);
  shadow(lgX + 0.92, lgS, 1.35, 2.65);

  // Coffee table in front of sofa
  rounded(oakTop, lgX + 0.05, 0.41, lgS, 0.60, 0.04, 1.08, 0.015);
  for (const ax of [-0.24, 0.24]) for (const az of [-0.44, 0.44]) {
    rod(m.dark, lgX + 0.05 + ax, 0.01, lgS + az, lgX + 0.05 + ax, 0.40, lgS + az, 0.016);
  }
  box(0xded5c5, lgX + 0.02, 0.448, lgS - 0.16, 0.22, 0.028, 0.30, 0.14);
  disc(isRaffles ? 0x3b6346 : 0x8f4c3d, lgX + 0.12, 0.468, lgS + 0.22, 0.038, 0.082);
  solid(lgX + 0.05, lgS, 0.64, 1.12);

  // Media console + wall-mounted flat-screen TV on party wall (x0)
  box(oakTop, x0 + 0.22, 0.24, lgS, 0.40, 0.46, 1.65);
  solid(x0 + 0.22, lgS, 0.44, 1.68);
  // Slatted feature panel behind TV
  for (let i = -8; i <= 8; i++) {
    box(isRaffles ? 0x3d4d3a : 0x45413d, x0 + 0.022, 1.35, lgS + i * 0.11, 0.026, 1.75, 0.048);
  }
  box(0x16181c, x0 + 0.08, 1.38, lgS, 0.045, 0.84, 1.44);
  const tvUi = print(512, 288, (g, W, H) => {
    const gr = g.createLinearGradient(0, 0, W, H);
    gr.addColorStop(0, '#101824'); gr.addColorStop(1, '#1d2d3d');
    g.fillStyle = gr; g.fillRect(0, 0, W, H);
    g.fillStyle = isRaffles ? '#568d3a' : '#d2a23d'; g.fillRect(28, 32, 110, 12);
    g.fillStyle = '#e8edf2'; g.font = 'bold 28px Arial';
    g.fillText(isRaffles ? 'Sterling Court · Lounge' : 'Felda House · Lounge', 28, 86);
    for (let i = 0; i < 4; i++) {
      g.fillStyle = ['#3b5f7a', '#6e4e4a', '#446e5a', '#6e5e3d'][i];
      g.fillRect(28 + i * 116, 118, 102, 134);
    }
  }, true);
  panel(tvUi, x0 + 0.106, 1.38, lgS, 1.36, 0.76, Math.PI / 2);

  // Tall potted indoor fiddle-leaf fig with connected petioles & layered leaf canopy
  const tx = x1 - 0.52, ts = sMax - 0.42;
  disc(0xe8e3d9, tx, 0.24, ts, 0.18, 0.48, 0.22);
  disc(0x473b30, tx, 0.48, ts, 0.20, 0.02);
  rod(0x5e4a38, tx, 0.48, ts, tx + 0.03, 1.42, ts - 0.02, 0.026, 0.011, 12);
  for (let i = 0; i < 18; i++) {
    const a = i * 2.39996, r = 0.14 + (i % 3) * 0.09;
    const by = 0.92 + (i / 18) * 0.62;
    const lx = tx + Math.cos(a) * r, ls = ts + Math.sin(a) * r, ly = by + 0.12;
    rod(0x4f6338, tx + 0.015, by, ts - 0.01, lx, ly, ls, 0.005, 0.003, 6);
    oval(i % 2 ? 0x2f6338 : 0x457a49, lx, ly, ls, 0.22, 0.032, 0.14, a, 0.36);
  }
  solid(tx, ts, 0.46, 0.46);

  // Floor standing lamp by sofa corner
  const flX = x1 - 0.45, flS = lgS - 1.28;
  disc(m.dark, flX, 0.018, flS, 0.18, 0.036);
  rod(m.dark, flX, 0.03, flS, flX, 1.48, flS, 0.014);
  disc(0xebe3d3, flX, 1.52, flS, 0.20, 0.26, 0.16);
  disc(m.light, flX, 1.42, flS, 0.14, 0.016);

  // Ceiling pendant lights over dining table + recessed kitchen downlights
  for (const dx of [-0.60, 0.60]) {
    rod(m.dark, dtX + dx, 1.78, dtS, dtX + dx, h, dtS, 0.006);
    disc(isRaffles ? 0x2c4230 : 0x3b3835, dtX + dx, 1.76, dtS, 0.16, 0.14, 0.05);
    disc(m.light, dtX + dx, 1.69, dtS, 0.13, 0.012);
  }
  for (const lx of [runStart + 0.9, runStart + 2.5, runStart + 4.1]) {
    disc(m.light, lx, h - 0.025, sMin + 1.05, 0.085, 0.014);
  }

  // Balanced lighting: cool daylight bounce at corner glazing + warm kitchen glow
  lamp(x1 - 1.2, h - 0.55, sMax - 1.2, 5.8, 0xe8f3ff, 9.5);
  lamp(dtX, h - 0.55, sMin + 1.5, 4.6, 0xfff0d4, 8.2);
}

// Builds the entire walkable 5-bedroom apartment wrapper around the existing
// hero Room A (which remains at x = 0..±w/2, s = 0..depth).
export function buildClusterApartment(k, spec, cfg) {
  const {
    isRaffles = false, brand = isRaffles ? 'raffles' : 'felda', flatPrefix = '504',
    heroTier = isRaffles ? 'Bronze En-suite' : 'Upper Floor En-suite',
    roomW, roomD, partyT = 0.12, wallT = 0.14,
    corridorMinS = -1.78, kitchenW = 5.70
  } = cfg;
  const { box, rod, disc, panel, patch, print, solid, lamp, m } = k;
  const h = spec.height;
  const themes = ROOM_THEMES[brand] || ROOM_THEMES.felda;
  const pitch = roomW + partyT;

  // Room centres: B (-1), A Hero (0), C (+1), D (+2), E (+3)
  const minX = -pitch - roomW / 2;
  const maxX = 3 * pitch + roomW / 2 + partyT + kitchenW;
  const corrMaxS = -wallT;
  const corrMidS = (corridorMinS + corrMaxS) / 2;
  const corrW = corrMaxS - corridorMinS;
  const kX0 = 3 * pitch + roomW / 2 + partyT;

  // Set apartment-wide walking bounds & live zone labels for HUD
  spec.apartment = true;
  spec.bounds = { minX, maxX, minS: corridorMinS, maxS: roomD };
  spec.zones = [
    { name: `Flat ${flatPrefix} · Room ${themes[0].label} (${themes[0].tier})`, minX: -pitch - roomW / 2, maxX: -pitch + roomW / 2, minS: 0, maxS: roomD },
    { name: `Flat ${flatPrefix} · Room A (${heroTier})`, minX: -roomW / 2, maxX: roomW / 2, minS: 0, maxS: roomD },
    { name: `Flat ${flatPrefix} · Room ${themes[1].label} (${themes[1].tier})`, minX: pitch - roomW / 2, maxX: pitch + roomW / 2, minS: 0, maxS: roomD },
    { name: `Flat ${flatPrefix} · Room ${themes[2].label} (${themes[2].tier})`, minX: 2 * pitch - roomW / 2, maxX: 2 * pitch + roomW / 2, minS: 0, maxS: roomD },
    { name: `Flat ${flatPrefix} · Room ${themes[3].label} (${themes[3].tier})`, minX: 3 * pitch - roomW / 2, maxX: 3 * pitch + roomW / 2, minS: 0, maxS: roomD },
    { name: `Flat ${flatPrefix} · Shared Kitchen & Lounge`, minX: kX0, maxX, minS: corridorMinS, maxS: roomD },
    { name: `Flat ${flatPrefix} · Hallway`, minX, maxX: kX0, minS: corridorMinS, maxS: 0 }
  ];

  // ---------------- CENTRAL APARTMENT CORRIDOR ----------------
  const corrFloor = isRaffles ? m.oak : m.carpet;
  const corrLen = kX0 - partyT - minX;
  const corrMidX = (minX + kX0 - partyT) / 2;
  patch(corrFloor, 36, 10, (u, t) => {
    const x = minX + u * corrLen, s = corridorMinS + t * corrW;
    const edge = Math.min(s - corridorMinS, corrMaxS - s, x - minX);
    return [x, 0, s, 0.86 + 0.14 * (1 - Math.exp(-edge * 6)), u * corrLen * 0.72, t * corrW * 0.72];
  });
  patch(0xf9f7f2, 24, 6, (u, t) => {
    const x = minX + u * corrLen, s = corrMaxS - t * corrW;
    return [x, h, s, 0.94];
  });
  // Solid outer corridor back wall (s = corridorMinS)
  box(0xf1ede4, corrMidX, h / 2, corridorMinS - 0.06, corrLen + 0.24, h, 0.12);
  box(isRaffles ? 0x3b3d3a : 0x5c5349, corrMidX, 0.055, corridorMinS + 0.008, corrLen, 0.11, 0.016);
  solid(corrMidX, corridorMinS - 0.06, corrLen + 0.24, 0.14);

  // End wall at minX with Flat Main Entrance Door, intercom, fob & Fire Action notice
  box(0xf1ede4, minX - 0.06, h / 2, corrMidS, 0.12, h, corrW + 0.24);
  solid(minX - 0.06, corrMidS, 0.14, corrW + 0.24);
  box(isRaffles ? 0x26282c : 0x5b5046, minX + 0.025, 1.06, corrMidS, 0.05, 2.12, 0.96);
  box(isRaffles ? m.wood : 0xd8b88a, minX + 0.055, 1.05, corrMidS, 0.035, 2.06, 0.88);
  rod(m.chrome, minX + 0.095, 1.02, corrMidS + 0.30, minX + 0.095, 1.02, corrMidS + 0.18, 0.012);
  rod(m.chrome, minX + 0.075, 1.46, corrMidS, minX + 0.09, 1.46, corrMidS, 0.014);
  box(m.steel, minX + 0.076, 0.11, corrMidS, 0.008, 0.18, 0.84);
  // Green illuminated FIRE EXIT running-man sign above entrance door
  const exitSign = print(256, 96, (g, W, H) => {
    g.fillStyle = '#0e7839'; g.fillRect(0, 0, W, H);
    g.fillStyle = '#ffffff'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.font = 'bold 42px Arial'; g.fillText('← EXIT', W / 2, H / 2 + 2);
  }, true);
  panel(exitSign, minX + 0.04, 2.26, corrMidS, 0.42, 0.16, Math.PI / 2);
  // Intercom handset + Fire Action notice on corridor wall near entrance
  box(m.white, minX + 0.65, 1.32, corridorMinS + 0.03, 0.14, 0.24, 0.06);
  box(m.dark, minX + 0.65, 1.36, corridorMinS + 0.063, 0.08, 0.06, 0.01);
  const notice = print(192, 256, (g, W, H) => {
    g.fillStyle = '#f8f6f2'; g.fillRect(0, 0, W, H);
    g.fillStyle = '#1b5fa8'; g.fillRect(0, 0, W, 52);
    g.fillStyle = '#ffffff'; g.font = 'bold 24px Arial'; g.textAlign = 'center';
    g.fillText('FIRE ACTION', W / 2, 34);
    g.fillStyle = '#24272b'; g.font = '14px Arial';
    g.fillText('FLAT ' + flatPrefix + ' · ASSEMBLY POINT', W / 2, 82);
    for (let i = 0; i < 6; i++) {
      g.fillStyle = i % 2 ? '#c42e29' : '#2a5f9e';
      g.fillRect(16, 108 + i * 22, 16, 14);
      g.fillStyle = '#555'; g.fillRect(42, 111 + i * 22, 128, 7);
    }
  });
  panel(notice, minX + 1.15, 1.48, corridorMinS + 0.012, 0.26, 0.34, Math.PI);

  // Corridor resident noticeboard, radiator, utility cupboard & coat hooks
  const nbX = 1.65;
  box(isRaffles ? 0x2c3e2e : 0x5d5044, nbX, 1.42, corridorMinS + 0.025, 1.18, 0.86, 0.04);
  const corkBoard = print(256, 192, (g, W, H) => {
    g.fillStyle = '#b99f7d'; g.fillRect(0, 0, W, H);
    const cols = ['#d86552', '#4a7a9e', '#f2e8c9', '#5a8a63', '#e0a83a'];
    for (let i = 0; i < 5; i++) {
      g.fillStyle = cols[i]; g.fillRect(14 + (i % 3) * 80, 14 + Math.floor(i / 3) * 88, 66, 70);
      g.fillStyle = 'rgba(0,0,0,0.22)'; g.fillRect(22 + (i % 3) * 80, 26 + Math.floor(i / 3) * 88, 48, 6);
    }
  });
  panel(corkBoard, nbX, 1.42, corridorMinS + 0.048, 1.08, 0.76, Math.PI);
  // Wall-mounted panel radiator & coat hook rail
  box(0xe2e0da, 4.95, 0.44, corridorMinS + 0.055, 1.25, 0.62, 0.075);
  solid(4.95, corridorMinS + 0.06, 1.25, 0.14);
  box(isRaffles ? m.wood : 0x5a4c40, 7.65, 1.56, corridorMinS + 0.022, 0.85, 0.10, 0.032);
  for (let i = 0; i < 5; i++) rod(m.chrome, 7.35 + i * 0.15, 1.56, corridorMinS + 0.035, 7.35 + i * 0.15, 1.56, corridorMinS + 0.08, 0.008);

  // Recessed ceiling downlights & smoke alarms along corridor
  for (let x = minX + 1.4; x < kX0 - 0.5; x += 2.65) {
    disc(0xd4d2cc, x, h - 0.015, corrMidS, 0.085, 0.024);
    disc(m.light, x, h - 0.028, corrMidS, 0.072, 0.01);
  }
  disc(m.white, 0.2, h - 0.02, corrMidS + 0.35, 0.06, 0.035);
  disc(m.white, 5.6, h - 0.02, corrMidS + 0.35, 0.06, 0.035);

  // Corridor ambient lights (keep count small for fast WebGL shaders!)
  lamp(0.8, h - 0.32, corrMidS, 3.6, 0xfff0d6, 9.0);
  lamp(6.4, h - 0.32, corrMidS, 3.6, 0xfff0d6, 9.0);

  // Party walls separating all 5 bedrooms
  for (let i = -1; i <= 3; i++) {
    const px = i * pitch + roomW / 2 + partyT / 2;
    if (i === 3) continue; // Kitchen wall cuts open cleanly below
    box(0xf0ede4, px, h / 2, roomD / 2, partyT, h, roomD);
    solid(px, roomD / 2, partyT, roomD);
  }
  // Outer left wall of Room B
  box(0xf0ede4, minX - 0.06, h / 2, roomD / 2, 0.12, h, roomD);
  solid(minX - 0.06, roomD / 2, 0.14, roomD);

  // Distant Wembley skyline backdrop behind Rooms B–E (gives parallax out every window)
  const roomSky = print(1024, 512, (g, W, H) => {
    const sky = g.createLinearGradient(0, 0, 0, H * 0.56);
    sky.addColorStop(0, '#adcde6'); sky.addColorStop(0.75, '#f4f8fc'); sky.addColorStop(1, '#dce4e9');
    g.fillStyle = sky; g.fillRect(0, 0, W, H);
    g.fillStyle = '#aeb9be'; g.fillRect(0, H * 0.56, W, H * 0.44);
    let seed = isRaffles ? 821 : 571;
    const rand = () => (seed = seed * 16807 % 2147483647) / 2147483647;
    for (let i = 0; i < 24; i++) {
      const bx = i * 44 - 6, bh = 55 + rand() * 140, by = H * 0.56 - bh;
      g.fillStyle = ['#e2dcd0', '#cbd3d8', '#c8b8a8', '#d2d8d7'][i % 4];
      g.fillRect(bx, by, 39, bh + 90);
      g.fillStyle = '#758590';
      for (let r = by + 9; r < H * 0.75; r += 13) for (let c = bx + 4; c < bx + 34; c += 10) {
        g.fillRect(c, r, 5, 7);
      }
    }
    g.fillStyle = 'rgba(255,255,255,0.28)'; g.fillRect(0, 0, W, H);
  }, true);
  for (const slot of [-1, 1, 2, 3]) {
    panel(roomSky, slot * pitch, 1.32, roomD + 2.6, roomW + 2.8, 5.2);
  }

  // ---------------- SECONDARY BEDROOMS: B, C, D, E ----------------
  const offsets = [-1, 1, 2, 3];
  offsets.forEach((slot, idx) => {
    buildSecondaryBedroom(k, {
      cx: slot * pitch, w: roomW, d: roomD, h, wallT,
      theme: themes[idx], isRaffles, flatPrefix,
      doorAngle: themes[idx].doorAngle, roomIndex: idx
    });
  });

  // ---------------- SHARED KITCHEN & LIVING LOUNGE ----------------
  buildSharedKitchenLounge(k, {
    x0: kX0, x1: maxX, sMin: corridorMinS, sMax: roomD, h,
    isRaffles, flatPrefix,
    openS0: corridorMinS + 0.22, openS1: corrMaxS - 0.20,
    wallT: partyT
  });
}
