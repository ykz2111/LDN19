import * as THREE from 'three';
import { roomKit } from './roomKit.js';
import { cloth, pillow, postcards, run } from './tourDetails.js';
import { mirror, shower, toilet } from './roomBathrooms.js';
import { socket } from './roomFurniture.js';
import { buildCorridorDoorWall } from './apartmentKit.js';

// High-craft procedural builders for every studio & multi-bed apartment tier
// across Felda House (Yugo), Scape Wembley, and Raffles House (iQ Sterling Court).
// Covers all 5 private kitchen typologies:
//   - 'compact'     : Bronze Studio (2-ring hob, under-counter fridge, combi-oven, sink)
//   - 'galley-bar'  : Silver / Medium Studio (tall fridge-freezer, high combi tower, 2-seat bar)
//   - 'wide-dining' : Gold Studio (4-zone hob, chimney hood, tall fridge, round dining table + armchair)
//   - 'l-island'    : Platinum / Large Penthouse (L-kitchen + pendant island bar, 2-seat sofa, TV, dual window)
//   - 'accessible'  : Accessible Adapted Studio (0.76 m knee-clearance hob/sink, mid-height oven, roll-in wet room)

export function buildStudioUnit(k, spec, opts) {
  const {
    cx = 0, w, d, h, brand = 'felda', kitchenType = 'galley-bar',
    inCorridor = false, flatPrefix = 'C', roomLabel = '1', doorAngle = 2.60,
    duvetHex = '#f1ebe0', throwHex = '#3c5a6e', cushionHex = '#d29e46',
    headboardHex = '#a89682', splashHex = 0x0c888c, cabLowHex = 0xf4f2ec,
    cabHighHex = 0xe4c598, pinHex = '#5d7671', panoramic = false
  } = opts;
  const { box, rounded, rod, disc, ring, oval, panel, patch, print, shadow, solid, lamp, m } = k;
  const x0 = cx - w / 2, x1 = cx + w / 2;
  const isAccessible = kitchenType === 'accessible';
  const isDeluxe = kitchenType === 'l-island';
  const isGold = kitchenType === 'wide-dining';

  // Floor & ceiling with baked contact shade
  const floorMat = brand === 'felda' && !isDeluxe ? m.oak.clone() : m.oak.clone();
  floorMat.color.setHex(brand === 'raffles' ? 0xd8dce0 : brand === 'scape' ? 0xe7cfa8 : 0xdfc9ab);
  const shade = (dist, s) => (1 - 0.28 * Math.exp(-Math.max(dist, 0) * 8)) * (0.80 + 0.28 * s / d);
  patch(floorMat, 24, 34, (u, t) => {
    const x = x0 + u * w, s = t * d;
    return [x, 0, s, shade(Math.min(x - x0, x1 - x, s, d - s), s), u * w * 0.8, s * 0.62];
  });
  patch(0xfcfaf5, 16, 24, (u, t) => {
    const x = x0 + u * w, s = (1 - t) * d;
    return [x, h, s, shade(Math.min(x - x0, x1 - x, s, d - s), s) * 1.03];
  });

  // Side walls & skirtings
  const skirtCol = brand === 'raffles' ? 0x3b3d3a : brand === 'scape' ? 0x262b30 : 0x5c5349;
  for (const side of [-1, 1]) {
    const wx = side < 0 ? x0 : x1;
    patch(0xf5f2ea, 24, 12, (u, t) => {
      const s = d * (side > 0 ? 1 - u : u), y = t * h;
      return [wx, y, s, shade(Math.min(y, h - y, s, d - s), s)];
    });
    box(skirtCol, wx - side * 0.01, 0.052, d / 2, 0.02, 0.104, d);
  }

  // Front entrance wall (either open corridor FD30S doorway or standalone closed fire door)
  const doorW = isAccessible ? 1.02 : 0.88;
  const podW = isAccessible ? 1.88 : 1.44;
  const podEnd = isAccessible ? 2.26 : 2.02;
  const podR = x0 + podW; // Bathroom pod sits on LEFT (x0..podR)
  const doorC = Math.min(x1 - 0.65, podR + 0.14 + doorW / 2);

  if (inCorridor) {
    buildCorridorDoorWall(k, {
      x0, x1, sFront: 0, wallT: 0.14, h,
      doorL: doorC - doorW / 2, doorR: doorC + doorW / 2, doorH: 2.09,
      wallMat: 0xf4f1e8,
      frameMat: brand === 'raffles' ? 0x26282c : 0xe9e4da,
      leafMat: brand === 'raffles' ? m.oak : m.white,
      plaqueBg: brand === 'raffles' ? '#2b322c' : '#26303a',
      accentHex: brand === 'raffles' ? '#4a7a2e' : brand === 'scape' ? '#2a9d95' : '#c99b49',
      roomLabel, flatPrefix, doorAngle, hingeRight: true, skirtMat: skirtCol
    });
  } else {
    box(0xf4f1e8, cx, h / 2, -0.06, w, h, 0.12);
    box(0x2a2d32, doorC, 1.06, 0.022, doorW + 0.08, 2.12, 0.044);
    box(brand === 'felda' ? m.white : 0xdcc09a, doorC, 1.04, 0.048, doorW, 2.07, 0.036);
    box(m.steel, doorC, 0.10, 0.068, doorW - 0.04, 0.18, 0.008);
    rod(m.chrome, doorC - doorW * 0.36, 1.02, 0.065, doorC - doorW * 0.36, 1.02, 0.12, 0.012);
    rod(m.chrome, doorC - doorW * 0.36, 1.02, 0.12, doorC - doorW * 0.36 + 0.12, 1.02, 0.12, 0.011);
    box(m.steel, doorC + 0.22, 2.01, 0.08, 0.22, 0.055, 0.06);
    solid(cx, -0.04, w, 0.12);
  }

  // ---------------- EXTERIOR WINDOW WALL (panoramic for Penthouse/Deluxe) ----------------
  const winW = Math.min(w - 0.56, panoramic || isDeluxe ? w - 0.62 : w * 0.64);
  const winX = cx + 0.10;
  const sill = panoramic || isDeluxe ? 0.24 : 0.42, top = h - 0.14;
  const wy = (sill + top) / 2, wh = top - sill;
  const wl = winX - winW / 2, wr = winX + winW / 2;
  const frameCol = brand === 'raffles' ? 0x24272b : brand === 'scape' ? 0x2c3238 : 0x594a3f;

  if (wl > x0 + 0.01) box(m.white, (x0 + wl) / 2, h / 2, d + 0.1, wl - x0, h, 0.2);
  if (x1 > wr + 0.01) box(m.white, (wr + x1) / 2, h / 2, d + 0.1, x1 - wr, h, 0.2);
  box(m.white, winX, sill / 2, d + 0.1, winW, sill, 0.2);
  box(m.white, winX, (top + h) / 2, d + 0.1, winW, h - top, 0.2);
  const mullions = panoramic || isDeluxe ? [wl + 0.03, winX - winW * 0.18, winX + winW * 0.18, wr - 0.03] : [wl + 0.03, winX, wr - 0.03];
  for (const px of mullions) box(frameCol, px, wy, d + 0.05, 0.056, wh, 0.1);
  for (const py of [sill + 0.03, top - 0.03, 1.28]) box(frameCol, winX, py, d + 0.05, winW, 0.052, 0.1);
  box(m.white, winX, sill + 0.012, d - 0.015, winW + 0.1, 0.04, 0.18);

  const viewTex = print(1024, 512, (g, W, H) => {
    const sky = g.createLinearGradient(0, 0, 0, H * 0.58);
    sky.addColorStop(0, panoramic ? '#8bb6dc' : '#a6c8e4');
    sky.addColorStop(0.75, '#f4f8fc');
    sky.addColorStop(1, '#dce5ea');
    g.fillStyle = sky; g.fillRect(0, 0, W, H);
    g.fillStyle = '#b4c0c5'; g.fillRect(0, H * 0.58, W, H * 0.42);
    let seed = Math.round(Math.abs(cx * 37) + w * 101);
    const rand = () => (seed = seed * 16807 % 2147483647) / 2147483647;
    for (let i = 0; i < 20; i++) {
      const bx = i * 54 - 8, bh = (panoramic ? 55 : 85) + rand() * 140, by = H * 0.58 - bh;
      g.fillStyle = ['#dfd9cd', '#c7cfd4', '#d2c2b2', '#cfd6d6'][i % 4];
      g.fillRect(bx, by, 47, bh + 95);
      g.fillStyle = '#6f818d';
      for (let r = by + 10; r < H * 0.76; r += 15) for (let c = bx + 5; c < bx + 42; c += 11) g.fillRect(c, r, 5, 8);
    }
    if (panoramic || isDeluxe || isGold) {
      g.strokeStyle = 'rgba(248,250,255,0.9)'; g.lineWidth = 7;
      g.beginPath(); g.arc(W * 0.52, H * 0.59, 145, Math.PI, Math.PI * 2); g.stroke();
    }
    g.fillStyle = 'rgba(255,255,255,0.2)'; g.fillRect(0, 0, W, H);
  }, true);
  panel(viewTex, winX, 1.38, d + 1.5, winW + 4.2, 4.6);
  panel(m.glass, winX, wy, d + 0.085, winW - 0.08, wh - 0.08);
  solid(cx, d + 0.08, w, 0.2);

  // ---------------- PRIVATE EN-SUITE POD (LEFT: x0..podR, 0..podEnd) ----------------
  const podMid = (x0 + podR) / 2;
  const podFloor = m.tile.clone();
  podFloor.color.setHex(brand === 'scape' ? 0xb52428 : isAccessible ? 0x8f999e : 0xa59e93);
  box(podFloor, podMid, 0.008, podEnd / 2, podW, 0.016, podEnd);
  box(m.tile, x0 + 0.018, h / 2, podEnd / 2, 0.036, h, podEnd);
  box(m.tile, podMid, h / 2, 0.02, podW, h, 0.04);
  box(m.tile, podMid, h / 2, podEnd - 0.05, podW, h, 0.08);
  box(m.white, podMid, h / 2, podEnd - 0.008, podW, h, 0.016);
  solid(podMid, podEnd - 0.045, podW, 0.092);

  const opA = 0.30, opB = isAccessible ? 1.32 : 1.18;
  for (const [s0, s1] of [[0, opA], [opB, podEnd]]) {
    box(m.white, podR, h / 2, (s0 + s1) / 2, 0.08, h, s1 - s0);
    solid(podR, (s0 + s1) / 2, 0.08, s1 - s0);
  }
  box(m.white, podR, (h + 2.08) / 2, (opA + opB) / 2, 0.08, h - 2.08, opB - opA);
  for (const zs of [opA, opB]) box(0xe6e1d6, podR, 1.04, zs, 0.11, 2.08, 0.04);
  box(m.steel, podR, 0.006, (opA + opB) / 2, 0.11, 0.01, opB - opA);
  // The private shower room has a real door, closed at rest and opening inward.
  k.hingedDoor({
    hingeX: podR, hingeS: opA, width: opB - opA, height: 2.06,
    dirX: 0, dirS: 1, swing: Math.PI / 2, startOpen: false,
    leafMat: brand === 'raffles' ? m.wood : m.gloss, handleMat: m.chrome,
    name: `en-suite-${flatPrefix}-${roomLabel}`
  });
  disc(m.light, podMid, h - 0.022, podEnd * 0.5, 0.11, 0.024);

  // Sanitaryware inside pod (with adapted grab rails, fold-down seat & emergency cord if accessible!)
  const sinkX = podR - 0.38;
  const sinkY = isAccessible ? 0.73 : 0.81;
  rounded(m.gloss, sinkX, sinkY, 0.22, 0.46, 0.085, 0.34, 0.03);
  disc(m.chrome, sinkX, sinkY + 0.09, 0.10, 0.022, 0.11);
  rod(m.chrome, sinkX, sinkY + 0.12, 0.10, sinkX, sinkY + 0.10, 0.21, 0.013);
  solid(sinkX, 0.22, 0.48, 0.42);
  box(m.steel, sinkX, 1.50, 0.06, 0.50, 0.74, 0.04);
  mirror(k, sinkX, 1.50, 0.085, 0.47, 0.71, Math.PI, true);
  toilet(k, x0 + 0.40, 0.44);

  if (isAccessible) {
    // Roll-in wet room: level chrome drain grate, fold-down slatted shower seat, stainless grab rails & red pull-cord
    box(m.steel, x0 + 0.55, 0.017, podEnd - 0.52, 0.46, 0.004, 0.09);
    rounded(m.white, x0 + 0.26, 0.48, podEnd - 0.52, 0.38, 0.04, 0.42, 0.015);
    for (const gz of [0.26, 0.64]) {
      rod(m.chrome, x0 + 0.04, 0.76, gz, x0 + 0.62, 0.76, gz, 0.016);
    }
    rod(m.chrome, x0 + 0.05, 0.76, podEnd - 0.88, x0 + 0.05, 0.76, podEnd - 0.22, 0.016);
    rod(m.chrome, x0 + 0.08, 1.10, podEnd - 0.52, x0 + 0.08, 1.96, podEnd - 0.52, 0.014);
    disc(m.chrome, x0 + 0.24, 1.96, podEnd - 0.52, 0.09, 0.025);
    // Red emergency assistance pull-cord
    rod(0xcc1f1a, podR - 0.18, 0.35, 0.52, podR - 0.18, h - 0.04, 0.52, 0.004);
    disc(0xcc1f1a, podR - 0.18, 0.48, 0.52, 0.028, 0.04, 0.006);
  } else {
    shower(k, x0 + 0.44, podEnd - 0.46, 0.78, 0.78, brand !== 'scape');
  }

  // ---------------- PRIVATE FITTED KITCHENETTE (RIGHT WALL: x1, s = 0.32..kEnd) ----------------
  const kStart = 0.32;
  const kLen = isDeluxe ? 2.45 : isGold ? 2.25 : kitchenType === 'galley-bar' ? 2.05 : 1.72;
  const kEnd = kStart + kLen, kMid = (kStart + kEnd) / 2;
  const wtY = isAccessible ? 0.76 : 0.885;
  const worktopCol = brand === 'raffles' ? 0xe7e3da : 0xdfcca9;

  // Worktop & splashback
  box(worktopCol, x1 - 0.32, wtY, kMid, 0.64, 0.046, kLen);
  box(splashHex, x1 - 0.02, wtY + 0.28, kMid, 0.022, 0.52, kLen);
  box(m.light, x1 - 0.24, wtY + 0.53, kMid, 0.022, 0.012, kLen - 0.12);

  if (isAccessible) {
    // Open knee-clearance under hob & sink; end drawers & mid-height easy-reach oven at kEnd
    box(cabLowHex, x1 - 0.30, wtY / 2, kStart + 0.24, 0.58, wtY - 0.04, 0.46);
    box(cabLowHex, x1 - 0.30, 0.68, kEnd + 0.34, 0.60, 1.36, 0.64);
    // Mid-height accessible combi-oven
    box(m.steel, x1 - 0.61, 0.96, kEnd + 0.34, 0.022, 0.46, 0.56);
    box(0x161a1e, x1 - 0.625, 0.95, kEnd + 0.34, 0.012, 0.32, 0.44);
    solid(x1 - 0.32, (kStart + kEnd + 0.68) / 2, 0.66, kLen + 0.68);
  } else {
    box(0x2b2d30, x1 - 0.28, 0.06, kMid, 0.56, 0.12, kLen);
    box(cabLowHex, x1 - 0.30, 0.47, kMid, 0.58, 0.74, kLen);
    for (let i = 0; i < 3; i++) {
      const uz = kStart + (i + 0.5) * (kLen / 3);
      box(cabLowHex, x1 - 0.60, 0.48, uz, 0.024, 0.71, kLen / 3 - 0.014);
      rod(m.chrome, x1 - 0.625, 0.76, uz - 0.09, x1 - 0.625, 0.76, uz + 0.09, 0.008);
    }
    // Built-in oven on Gold & Deluxe
    if (isGold || isDeluxe || kitchenType === 'compact') {
      const oz = kStart + kLen / 6;
      box(m.steel, x1 - 0.605, 0.48, oz, 0.024, 0.64, kLen / 3 - 0.04);
      box(0x161a1e, x1 - 0.62, 0.45, oz, 0.012, 0.42, kLen / 3 - 0.12);
    }
    solid(x1 - 0.32, kMid, 0.66, kLen);
  }

  // Upper wall cupboards
  const upY = isAccessible ? 1.56 : 1.78;
  for (let i = 0; i < 3; i++) {
    const uz = kStart + (i + 0.5) * (kLen / 3);
    box(0xdad7d0, x1 - 0.18, upY, uz, 0.34, 0.64, kLen / 3 - 0.012);
    box(cabHighHex, x1 - 0.355, upY, uz, 0.024, 0.63, kLen / 3 - 0.016);
  }

  // Induction hob (4-zone on Gold/Deluxe, 2-zone on Compact/Silver/Accessible)
  const hobZ = kStart + 0.38;
  rounded(0x13161a, x1 - 0.32, wtY + 0.028, hobZ, 0.46, 0.014, isGold || isDeluxe ? 0.52 : 0.34, 0.008);
  const hRings = isGold || isDeluxe ? [[-0.11, -0.13], [0.11, -0.13], [-0.11, 0.13], [0.11, 0.13]] : [[0, -0.09], [0, 0.09]];
  for (const [rx, rz] of hRings) ring(0x72767a, x1 - 0.32 + rx, wtY + 0.036, hobZ + rz, 0.066, 0.0024, 0, Math.PI / 2);

  // Stainless sink, drainer & gooseneck tap
  const sinkZ = kStart + kLen * 0.64;
  rounded(m.steel, x1 - 0.32, wtY + 0.028, sinkZ, 0.46, 0.014, 0.68, 0.008);
  rounded(0x646c70, x1 - 0.32, wtY + 0.034, sinkZ - 0.14, 0.34, 0.008, 0.32, 0.004);
  rod(m.chrome, x1 - 0.14, wtY + 0.03, sinkZ - 0.14, x1 - 0.14, wtY + 0.26, sinkZ - 0.14, 0.013);
  rod(m.chrome, x1 - 0.14, wtY + 0.26, sinkZ - 0.14, x1 - 0.30, wtY + 0.26, sinkZ - 0.14, 0.012);
  // Kettle & toaster
  disc(m.steel, x1 - 0.24, wtY + 0.12, kEnd - 0.18, 0.072, 0.19, 0.055);
  rounded(m.dark, x1 - 0.26, wtY + 0.10, kEnd - 0.40, 0.18, 0.16, 0.22, 0.03);

  // Tall integrated fridge-freezer (all tiers except compact Bronze which uses under-counter)
  let kitchenEndS = isAccessible ? kEnd + 0.68 : kEnd;
  if (kitchenType !== 'compact' && !isAccessible) {
    const fz = kEnd + 0.34;
    box(0xc7ccd0, x1 - 0.32, 0.96, fz, 0.62, 1.92, 0.64);
    box(0x454a4f, x1 - 0.635, 0.80, fz, 0.012, 0.02, 0.62);
    rod(m.chrome, x1 - 0.655, 0.96, fz - 0.24, x1 - 0.655, 1.38, fz - 0.24, 0.01);
    if (kitchenType === 'galley-bar') {
      // High combi-oven inset into tower
      box(0x181c20, x1 - 0.635, 1.36, fz, 0.014, 0.34, 0.52);
    }
    solid(x1 - 0.32, fz, 0.66, 0.66);
    kitchenEndS = kEnd + 0.68;
  }

  // Kitchen dining element by typology:
  if (kitchenType === 'galley-bar') {
    // Cantilevered oak breakfast bar + 2 stools
    const bz = kitchenEndS + 0.28;
    rounded(0xdfbe92, x1 - 0.58, 0.88, bz, 1.12, 0.042, 0.46, 0.012);
    rod(m.dark, x1 - 1.08, 0.02, bz, x1 - 1.08, 0.86, bz, 0.022);
    for (const sx of [x1 - 0.42, x1 - 0.88]) {
      disc(0x32383e, sx, 0.62, bz + 0.30, 0.16, 0.05);
      rod(m.dark, sx, 0.02, bz + 0.30, sx, 0.60, bz + 0.30, 0.018);
    }
    solid(x1 - 0.58, bz + 0.08, 1.14, 0.62);
    kitchenEndS = bz + 0.46;
  } else if (isGold) {
    // Round 2-person oak dining table & 2 upholstered chairs
    const tx = x1 - 0.72, tz = kitchenEndS + 0.62;
    disc(0xe2c396, tx, 0.74, tz, 0.44, 0.038);
    rod(m.dark, tx, 0.02, tz, tx, 0.72, tz, 0.028);
    disc(m.dark, tx, 0.016, tz, 0.24, 0.028);
    for (const side of [-1, 1]) {
      const chZ = tz + side * 0.54;
      rounded(cloth(k, throwHex), tx, 0.45, chZ, 0.40, 0.055, 0.38, 0.02);
      rounded(cloth(k, throwHex), tx, 0.68, chZ + side * 0.16, 0.40, 0.38, 0.048, 0.02);
      rod(m.dark, tx - 0.15, 0.01, chZ, tx - 0.15, 0.44, chZ, 0.014);
      rod(m.dark, tx + 0.15, 0.01, chZ, tx + 0.15, 0.44, chZ, 0.014);
    }
    solid(tx, tz, 0.90, 1.24);
    kitchenEndS = tz + 0.68;
  } else if (isDeluxe) {
    // Peninsula breakfast island with pendant lights + 2 bar stools + 2-seat lounge sofa!
    const iz = kitchenEndS + 0.34, ix = x1 - 0.82;
    box(cabLowHex, ix, 0.44, iz, 1.56, 0.86, 0.56);
    rounded(worktopCol, ix, 0.89, iz, 1.64, 0.046, 0.68, 0.014);
    for (const dx of [-0.42, 0.42]) {
      rod(m.dark, ix + dx, 1.72, iz, ix + dx, h, iz, 0.005);
      disc(0x2a3530, ix + dx, 1.70, iz, 0.11, 0.12, 0.04);
      disc(m.light, ix + dx, 1.64, iz, 0.09, 0.01);
      disc(0xc99c63, ix + dx, 0.63, iz + 0.42, 0.16, 0.05);
      rod(m.dark, ix + dx, 0.02, iz + 0.42, ix + dx, 0.61, iz + 0.42, 0.018);
    }
    solid(ix, iz + 0.10, 1.64, 0.86);
    // Compact 2-seat velvet lounge sofa + coffee table by the window
    const sfZ = d - 0.88, sfX = x1 - 0.86;
    const sfMat = cloth(k, throwHex);
    rounded(sfMat, sfX, 0.23, sfZ, 1.38, 0.30, 0.74, 0.05);
    rounded(sfMat, sfX, 0.54, sfZ + 0.28, 1.38, 0.48, 0.18, 0.055);
    pillow(k, cloth(k, cushionHex), sfX - 0.36, 0.54, sfZ + 0.14, 0.34, 0.32, 0.15, 0.1, 0.2);
    pillow(k, cloth(k, cushionHex), sfX + 0.36, 0.54, sfZ + 0.14, 0.34, 0.32, 0.15, -0.1, 0.2);
    solid(sfX, sfZ, 1.42, 0.78);
    disc(0xe2c396, sfX, 0.40, sfZ - 0.66, 0.30, 0.034);
    rod(m.dark, sfX, 0.02, sfZ - 0.66, sfX, 0.38, sfZ - 0.66, 0.02);
    solid(sfX, sfZ - 0.66, 0.62, 0.62);
    kitchenEndS = iz + 0.55;
  }

  // ---------------- SLEEPING ZONE (LEFT: against pod back wall) ----------------
  const bedW = isDeluxe || isGold ? 1.35 : 1.22, bedL = 1.92;
  const bedX = x0 + bedW / 2 + 0.06, bedHead = podEnd + 0.06, bedC = bedHead + bedL / 2;
  k.bed(bedX, bedC, bedW, bedL);
  shadow(bedX, bedC, bedW + 0.48, bedL + 0.48);
  box(0xc9b496, bedX, 0.16, bedC, bedW - 0.04, 0.30, bedL - 0.04);
  rounded(m.white, bedX, 0.41, bedC, bedW, 0.18, bedL, 0.055);
  rounded(cloth(k, headboardHex), bedX, 0.74, bedHead - 0.025, bedW + 0.04, 0.72, 0.05, 0.02);

  const dMat = cloth(k, duvetHex), tMat = cloth(k, throwHex);
  for (const [mat, st, sp, lf] of [[dMat, 0.22, 1.72, 0], [tMat, 1.18, 0.76, 0.028]]) {
    patch(mat, 28, 24, (u, t) => {
      const a = (u - 0.5) * (bedW + 0.26), b = st + t * sp;
      const side = Math.max(0, Math.abs(a) - bedW / 2 + 0.02);
      const foot = Math.max(0, b - bedL + 0.06);
      const rip = 0.008 * Math.sin(24 * u + 8 * t);
      return [bedX + Math.max(-bedW / 2 - 0.05, Math.min(bedW / 2 + 0.05, a)),
        0.54 + lf + rip - Math.hypot(side, foot) * 0.88,
        bedHead + Math.min(b, bedL + 0.04), 0.98 - 0.3 * side, u * 2.2, t * 2.2];
    });
  }
  for (const sgn of [-1, 1]) pillow(k, dMat, bedX + sgn * 0.29, 0.67, bedHead + 0.18, 0.54, 0.34, 0.19, sgn * 0.05, 0.36);
  pillow(k, cloth(k, cushionHex), bedX, 0.71, bedHead + 0.36, 0.42, 0.32, 0.16, 0.06, 0.22, 0.05);

  // Wardrobe & Study Desk (placed cleanly along remaining left/right wall near window)
  const wrZ = bedHead + bedL + 0.36;
  if (d - wrZ > 0.72) {
    // Desk along left wall by the window, wardrobe tucked neatly
    const dk0 = bedHead + bedL + 0.08, dk1 = d - 0.14, dkC = (dk0 + dk1) / 2, dkLen = dk1 - dk0;
    const dkY = isAccessible ? 0.73 : 0.75;
    box(0xe4c59c, x0 + 0.29, dkY, dkC, 0.56, 0.038, dkLen);
    box(m.white, x0 + 0.28, dkY / 2, dk0 + 0.02, 0.52, dkY, 0.03);
    box(m.white, x0 + 0.28, dkY / 2, dk1 - 0.02, 0.52, dkY, 0.03);
    box(pinHex, x0 + 0.016, 1.32, dkC, 0.026, 0.84, dkLen - 0.06);
    const cards = postcards(k);
    for (let i = 0; i < 3; i++) panel(cards[i], x0 + 0.036, 1.28, dk0 + 0.20 + i * Math.max(0.22, (dkLen - 0.4) / 2), 0.12, 0.09, Math.PI / 2);
    solid(x0 + 0.29, dkC, 0.56, dkLen);
    if (!isAccessible) {
      const chX = x0 + 0.64, chS = dkC;
      rounded(cloth(k, '#383d45'), chX, 0.45, chS, 0.40, 0.065, 0.40, 0.03);
      rounded(cloth(k, '#383d45'), chX + 0.18, 0.68, chS, 0.055, 0.38, 0.40, 0.025);
      disc(m.dark, chX, 0.24, chS, 0.028, 0.34);
      solid(chX, chS, 0.42, 0.42);
    }
  }
  // Wardrobe on right wall when clear of deluxe sofa
  if (!isDeluxe) {
    const wz0 = Math.max(kitchenEndS + 0.12, d - 1.18), wz1 = d - 0.16;
    if (wz1 - wz0 > 0.55) {
      const wzC = (wz0 + wz1) / 2;
      box(0x33363a, x1 - 0.26, 1.08, wzC, 0.52, 2.16, wz1 - wz0);
      box(cabHighHex, x1 - 0.525, 1.08, wzC, 0.024, 2.10, wz1 - wz0 - 0.03);
      rod(m.chrome, x1 - 0.55, 1.02, wzC, x1 - 0.55, 1.28, wzC, 0.008);
      solid(x1 - 0.27, wzC, 0.54, wz1 - wz0 + 0.02);
    }
  }

  // Ceiling lights & balanced room illumination
  disc(0xd8d5ce, cx, h - 0.016, d * 0.35, 0.14, 0.028);
  disc(m.light, cx, h - 0.032, d * 0.35, 0.125, 0.012);
  disc(0xd8d5ce, cx, h - 0.016, d * 0.75, 0.14, 0.028);
  disc(m.light, cx, h - 0.032, d * 0.75, 0.125, 0.012);
  socket(k, x1 - 0.035, wtY + 0.22, kEnd - 0.12, 1);

  if (!inCorridor) {
    lamp(cx, h - 0.45, d * 0.38, 4.2, 0xfff1d8, 6.2);
    k.windowLight(winX, h - 0.55, d - 0.65, 4.8, 0xe8f3ff, 6.8);
  }
}

// ---------------- STANDALONE STUDIO & TWO-BED SPECS ----------------

export const EXTRA_FELDA_TOURS = [
  {
    id: 'felda-silver-studio', studio: true,
    name: 'Felda House · Silver Studio', tourTitle: 'Silver Studio',
    detail: 'Private bar kitchen · 20.5 m²', tag: 'FELDA HOUSE · SILVER STUDIO',
    representative: true, note: 'Silver Studio · Est. 3.70 × 5.75 m',
    width: 3.70, depth: 5.75, height: 2.50, origin: 8600,
    entry: { x: 0.42, s: 0.82, yaw: -0.06, pitch: -0.08, eye: 1.42 },
    buildOpts: {
      brand: 'felda', kitchenType: 'galley-bar',
      duvetHex: '#f2ede4', throwHex: '#466862', cushionHex: '#d49d49',
      splashHex: 0x2e6e68, cabLowHex: 0xf4f2ec, cabHighHex: 0xdfc298, pinHex: '#56756e'
    }
  },
  {
    id: 'felda-gold-studio', studio: true,
    name: 'Felda House · Gold Studio', tourTitle: 'Gold Studio',
    detail: '4-zone kitchen & dining · 22 m²', tag: 'FELDA HOUSE · GOLD STUDIO',
    representative: true, note: 'Gold Studio · Est. 4.05 × 5.85 m',
    width: 4.05, depth: 5.85, height: 2.52, origin: 8800,
    entry: { x: 0.46, s: 0.85, yaw: -0.08, pitch: -0.08, eye: 1.42 },
    buildOpts: {
      brand: 'felda', kitchenType: 'wide-dining',
      duvetHex: '#f5efe2', throwHex: '#a87832', cushionHex: '#355c56',
      splashHex: 0x1e5652, cabLowHex: 0x3b4044, cabHighHex: 0xe6c79c, pinHex: '#c79b3b'
    }
  },
  {
    id: 'felda-platinum-penthouse', studio: true,
    name: 'Felda House · Platinum Penthouse', tourTitle: 'Platinum Penthouse',
    detail: 'Island kitchen & lounge · 25.5 m²', tag: 'FELDA HOUSE · TOP FLOOR PENTHOUSE',
    representative: true, note: 'Platinum Penthouse · Est. 4.65 × 6.10 m',
    width: 4.65, depth: 6.10, height: 2.62, origin: 9000,
    entry: { x: 0.52, s: 0.88, yaw: -0.08, pitch: -0.07, eye: 1.44 },
    buildOpts: {
      brand: 'felda', kitchenType: 'l-island', panoramic: true,
      duvetHex: '#f4f0e8', throwHex: '#284f48', cushionHex: '#d8a648',
      splashHex: 0x164642, cabLowHex: 0x2e3337, cabHighHex: 0xe2c090, pinHex: '#385c54'
    }
  }
];

export const EXTRA_SCAPE_TOURS = [
  {
    id: 'scape-medium-studio', studio: true,
    name: 'Scape Wembley · Medium Plus Studio', tourTitle: 'Medium Plus Studio',
    detail: 'Expanded kitchen & bar · 19.8 m²', tag: 'SCAPE WEMBLEY · MEDIUM STUDIO',
    representative: true, note: 'Medium Plus Studio · Est. 3.55 × 5.80 m',
    width: 3.55, depth: 5.80, height: 2.46, origin: 9200,
    entry: { x: 0.40, s: 0.80, yaw: -0.05, pitch: -0.08, eye: 1.40 },
    buildOpts: {
      brand: 'scape', kitchenType: 'galley-bar',
      duvetHex: '#eef2f7', throwHex: '#1f5da6', cushionHex: '#e2b624',
      splashHex: 0x2a9d95, cabLowHex: 0xf4f3ef, cabHighHex: 0xe4c696, pinHex: '#b8aa95'
    }
  },
  {
    id: 'scape-large-studio', studio: true,
    name: 'Scape Wembley · Large Premium Studio', tourTitle: 'Large Premium Studio',
    detail: 'Island kitchen & sofa · 24.5 m²', tag: 'SCAPE WEMBLEY · LARGE STUDIO',
    representative: true, note: 'Large Premium Studio · Est. 4.40 × 6.00 m',
    width: 4.40, depth: 6.00, height: 2.52, origin: 9400,
    entry: { x: 0.48, s: 0.85, yaw: -0.07, pitch: -0.08, eye: 1.42 },
    buildOpts: {
      brand: 'scape', kitchenType: 'l-island', panoramic: true,
      duvetHex: '#f2efe9', throwHex: '#257c76', cushionHex: '#d1336c',
      splashHex: 0x2364aa, cabLowHex: 0xf3f2ee, cabHighHex: 0xe3c390, pinHex: '#2a7d77'
    }
  },
  {
    id: 'scape-two-bed-apartment', studio: true, apartment: true,
    name: 'Scape Wembley · Two-Bed Apartment', tourTitle: 'Two-Bed Apartment',
    detail: '2 en-suites + private kitchen', tag: 'SCAPE WEMBLEY · 2-BED APARTMENT',
    representative: true, note: '2-Bed Apartment · Est. 7.80 × 5.60 m',
    width: 2.60, depth: 5.60, height: 2.48, origin: 9600,
    entry: { x: 0, s: 1.10, yaw: 0, pitch: -0.06, eye: 1.44 }
  }
];

function buildScapeTwoBed(spec, surfaces) {
  const s = { ...spec, suite: true, apartment: true };
  const k = roomKit(s, surfaces);
  const { box, rounded, rod, disc, ring, panel, patch, print, shadow, solid, lamp, m } = k;
  const h = s.height, d = s.depth;
  // Central Kitchen/Living hub x in [-1.50, +1.50], Bedroom 1 left [-4.02, -1.62], Bedroom 2 right [+1.62, +4.02]
  const minX = -4.02, maxX = 4.02;
  s.bounds = { minX, maxX, minS: 0.08, maxS: d };
  s.zones = [
    { name: 'Two-Bed Flat · Bedroom 1 (En-suite)', minX: -4.02, maxX: -1.56, minS: 0, maxS: d },
    { name: 'Two-Bed Flat · Bedroom 2 (En-suite)', minX: 1.56, maxX: 4.02, minS: 0, maxS: d },
    { name: 'Two-Bed Flat · Private Kitchen & Lounge', minX: -1.56, maxX: 1.56, minS: 0, maxS: d }
  ];

  const floor = m.oak.clone(); floor.color.setHex(0xe5cba3);
  patch(floor, 32, 24, (u, t) => [minX + u * (maxX - minX), 0, t * d, 0.92, u * 6, t * 4]);
  patch(0xfbf9f4, 20, 16, (u, t) => [minX + u * (maxX - minX), h, (1 - t) * d, 0.96]);
  box(0xf3f0e8, 0, h / 2, -0.06, maxX - minX + 0.2, h, 0.12);
  solid(0, -0.05, maxX - minX + 0.2, 0.12);
  for (const side of [-1, 1]) {
    box(0xf3f0e8, side * (maxX + 0.06), h / 2, d / 2, 0.12, h, d);
    solid(side * (maxX + 0.06), d / 2, 0.14, d);
  }
  // Entrance fire door at x = 0, s = 0
  box(0x252a30, 0, 1.05, 0.03, 0.92, 2.10, 0.04);
  box(0xe3c392, 0, 1.04, 0.05, 0.84, 2.05, 0.03);

  // Two internal partition walls at x = -1.56 and x = +1.56 with open doorways at s in [0.45, 1.35]
  for (const side of [-1, 1]) {
    const wx = side * 1.56;
    box(0xf3f0e8, wx, h / 2, 0.225, 0.12, h, 0.45);
    solid(wx, 0.225, 0.12, 0.45);
    box(0xf3f0e8, wx, h / 2, (1.35 + d) / 2, 0.12, h, d - 1.35);
    solid(wx, (1.35 + d) / 2, 0.12, d - 1.35);
    box(0xf3f0e8, wx, (2.08 + h) / 2, 0.90, 0.12, h - 2.08, 0.90);
    box(0x262b30, wx, 1.04, 0.46, 0.14, 2.08, 0.04);
    box(0x262b30, wx, 1.04, 1.34, 0.14, 2.08, 0.04);
    box(m.steel, wx, 0.006, 0.90, 0.14, 0.01, 0.86);
  }

  // Central Shared 2-Person Kitchen (s = 1.65..3.55 along x = -1.48) & Lounge/Dining
  box(0xf4f3ef, -1.18, 0.45, 2.55, 0.56, 0.86, 1.80);
  box(0xe5c596, -1.16, 0.89, 2.55, 0.60, 0.044, 1.84);
  box(0x2a9d95, -1.48, 1.16, 2.55, 0.02, 0.50, 1.80);
  rounded(0x14171b, -1.16, 0.92, 2.05, 0.44, 0.012, 0.36, 0.008);
  ring(0x74787c, -1.16, 0.928, 1.96, 0.065, 0.0024, 0, Math.PI / 2);
  ring(0x74787c, -1.16, 0.928, 2.14, 0.065, 0.0024, 0, Math.PI / 2);
  rounded(m.steel, -1.16, 0.92, 2.82, 0.44, 0.012, 0.56, 0.008);
  rod(m.chrome, -1.34, 0.92, 2.72, -1.34, 1.14, 2.72, 0.012);
  box(0xc7ccd0, -1.18, 0.96, 3.78, 0.58, 1.92, 0.62);
  solid(-1.18, 2.85, 0.62, 2.52);
  // 2-person dining table + mustard sofa at central window
  disc(0xe4c496, 0.78, 0.74, 2.45, 0.42, 0.036);
  rod(m.dark, 0.78, 0.02, 2.45, 0.78, 0.72, 2.45, 0.026);
  for (const dz of [-0.52, 0.52]) {
    rounded(cloth(k, '#225ea8'), 0.78, 0.45, 2.45 + dz, 0.38, 0.055, 0.38, 0.02);
  }
  solid(0.78, 2.45, 0.86, 1.18);
  rounded(cloth(k, '#e2b624'), 0.42, 0.24, d - 0.76, 1.44, 0.32, 0.72, 0.05);
  rounded(cloth(k, '#e2b624'), 0.42, 0.54, d - 0.48, 1.44, 0.46, 0.18, 0.05);
  solid(0.42, d - 0.76, 1.46, 0.76);

  // Exterior window wall across all 3 bays
  const sky = print(1024, 512, (g, W, H) => {
    const gr = g.createLinearGradient(0, 0, 0, H * 0.6);
    gr.addColorStop(0, '#9bc2e2'); gr.addColorStop(1, '#eef5fa');
    g.fillStyle = gr; g.fillRect(0, 0, W, H);
    g.fillStyle = '#b7c2c7'; g.fillRect(0, H * 0.6, W, H * 0.4);
    for (let i = 0; i < 18; i++) {
      g.fillStyle = ['#dfd9cd', '#c7cfd4', '#d2c2b2'][i % 3];
      g.fillRect(i * 58, H * 0.6 - 70 - (i * 29) % 95, 48, 180);
    }
  }, true);
  box(m.white, 0, 0.22, d + 0.08, maxX - minX, 0.44, 0.16);
  box(m.white, 0, h - 0.10, d + 0.08, maxX - minX, 0.20, 0.16);
  panel(sky, 0, 1.38, d + 1.4, 12.5, 4.6);
  panel(m.glass, 0, 1.40, d + 0.06, maxX - minX - 0.4, h - 0.64);
  solid(0, d + 0.06, maxX - minX, 0.18);

  // Bedroom 1 (Left) & Bedroom 2 (Right) — each with en-suite pod, double bed & study desk
  for (const [side, throwCol] of [[-1, '#1f5da6'], [1, '#d1336c']]) {
    const bcx = side * 2.82;
    // Compact en-suite pod in outer front corner
    const px = side * 3.42;
    box(0xb52428, px, 0.008, 0.90, 1.16, 0.016, 1.80);
    box(m.white, side * 2.84, h / 2, 1.35, 0.08, h, 0.90);
    box(m.white, px, h / 2, 1.80, 1.16, h, 0.08);
    solid(px, 0.90, 1.18, 1.82);
    toilet(k, side * 3.55, 0.42);
    // Double bed & desk
    const bx = bcx, bz = 2.90;
    k.bed(bx, bz, 1.20, 1.88);
    box(0xdedbd4, bx, 0.16, bz, 1.16, 0.30, 1.84);
    rounded(cloth(k, throwCol), bx, 0.43, bz, 1.20, 0.20, 1.88, 0.055);
    pillow(k, cloth(k, '#f4f2ec'), bx - 0.26, 0.62, bz - 0.72, 0.48, 0.30, 0.16, 0, 0.3);
    pillow(k, cloth(k, '#f4f2ec'), bx + 0.26, 0.62, bz - 0.72, 0.48, 0.30, 0.16, 0, 0.3);
    box(0xe4c496, side * 3.70, 0.74, d - 0.76, 0.52, 0.036, 1.16);
    solid(side * 3.70, d - 0.76, 0.54, 1.18);
  }

  lamp(0, h - 0.4, 2.5, 4.6, 0xfff1d8, 8.5);
  k.windowLight(-2.8, h - 0.45, 3.6, 3.4, 0xe8f3ff, 6.5);
  k.windowLight(2.8, h - 0.45, 3.6, 3.4, 0xe8f3ff, 6.5);
  return k.flush();
}

const extraMap = new Map([...EXTRA_FELDA_TOURS, ...EXTRA_SCAPE_TOURS].map(t => [t.id, t]));

export function buildExtraAccommodationSuite(id, surfaces) {
  const base = extraMap.get(id);
  if (!base) return null;
  if (id === 'scape-two-bed-apartment') return buildScapeTwoBed(base, surfaces);
  const spec = { ...base, suite: true };
  const kit = roomKit(spec, surfaces);
  buildStudioUnit(kit, spec, {
    cx: 0, w: spec.width, d: spec.depth, h: spec.height,
    inCorridor: false, ...spec.buildOpts
  });
  return kit.flush();
}
