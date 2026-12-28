import { rafflesReception } from './raffles.js';
import {
  InteriorKit, canvasTexture, fitText, propBox, armchair, sofa, coffeeTable,
  stool, plant, lantern, spot, tvScreen, liftBank, parcelLockers
} from './interiorKit.js';

// Detailed receptions for the three residences. Each layout is a playable
// approximation of the property's documented character and amenities; none is
// a measured plan. See INTERIORS.md for the operator, tour and listing sources.
// Coordinates follow the room shell: x across the frontage, s from the door.

export function buildReception(id, ctx) {
  if (id === 'raffles') return rafflesReception(ctx);
  const kit = new InteriorKit(ctx.S);
  const args = { kit, ctx, S: ctx.S, spec: ctx.spec, w: ctx.spec.width, d: ctx.spec.depth, h: ctx.spec.height };
  if (id === 'felda') feldaReception(args);
  else if (id === 'scape') scapeReception(args);
  // Signs and practical lights live in kit.group; merged surfaces and
  // instanced fittings are added straight to the room group.
  ctx.group.add(kit.group);
  kit.flush(ctx.group);
  for (const [x0, x1, s0, s1] of kit.obstacles) {
    ctx.solid((x0 + x1) / 2, (s0 + s1) / 2, (x1 - x0) / 2, (s1 - s0) / 2);
  }
}

// ------------------------------------------------------------------ shared

function frontage(k, spec, frame = 0x24272a) {
  const { width: w, doorHalf = 1.75 } = spec;
  for (const side of [-1, 1]) {
    k.ibox('satin', frame, side * (doorHalf + 0.07), 1.4, 0.15, 0.14, 2.78, 0.2);
    const span = w / 2 - doorHalf - 0.28;
    const bays = Math.max(1, Math.round(span / 2.3));
    for (let i = 1; i < bays; i++) {
      k.ibox('satin', frame, side * (doorHalf + (span * i) / bays), 1.8, 0.15, 0.07, 1.8, 0.14);
    }
    k.ibox('satin', frame, side * (doorHalf + span / 2), 2.72, 0.14, span, 0.08, 0.14);
    k.ibox('satin', frame, side * (doorHalf + span / 2), 0.93, 0.16, span, 0.06, 0.16);
  }
  k.ibox('satin', frame, 0, 2.74, 0.15, doorHalf * 2 + 0.16, 0.1, 0.2);
}

function skirt(k, w, d, colour = 0x2e2b28) {
  for (const side of [-1, 1]) k.ibox('satin', colour, side * (w / 2 - 0.018), 0.075, d / 2, 0.036, 0.15, d);
  k.ibox('satin', colour, 0, 0.075, d - 0.018, w, 0.15, 0.036);
}

function ceilingRaft(k, x, s, w, d, colour = 0xf3f1eb, glow = 0xfff3dd) {
  k.ibox('matte', 0x2a2d30, x, k.__h - 0.09, s, w + 0.12, 0.12, d + 0.12);
  k.ibox('glow', glow, x, k.__h - 0.16, s, w, 0.03, d);
}

function floorMat(k, title, sub, accent = '#b08a54') {
  const tex = canvasTexture(512, 192, (g, cw, ch) => {
    g.fillStyle = '#24201c'; g.fillRect(0, 0, cw, ch);
    g.strokeStyle = accent; g.lineWidth = 6; g.strokeRect(10, 10, cw - 20, ch - 20);
    fitText(g, title, cw / 2, ch * 0.42, cw - 80, 48, '#f0ece4', 800);
    fitText(g, sub, cw / 2, ch * 0.74, cw - 120, 22, accent, 700);
  });
  k.decal(tex, 0, 1.32, 2.35, 0.86, 0.013, 0, { roughness: 0.97 });
}

function monitor(k, x, s, ry, draw, w = 0.58, h = 0.38) {
  const P = (finish, c, lx, y, ls, ww, hh, dd, lr = 0) => propBox(k, finish, c, x, s, ry, lx, y, ls, ww, hh, dd, lr);
  P('metal', 0x2c3034, 0, 1.02, 0, 0.05, 0.06, 0.05);
  P('satin', 0x2e3337, 0, 1.08, 0, 0.26, 0.03, 0.18);
  const [sx, ss] = k.at(x, s, ry, 0, 0.045);
  tvScreen(k, sx, 1.31, ss, w, h, ry, draw);
}

function deskBell(k, x, s) {
  k.icyl('metal', 0xd2b46a, x, 1.03, s, 0.055, 0.06);
  k.iball('metal', 0xd2b46a, x, 1.09, s, 0.12, 0.09, 0.12);
  k.icyl('matte', 0x1f1f1f, x, 1.14, s, 0.018, 0.03);
}

function leafletStand(k, x, s, colour = 0xb08a54) {
  k.ibox('satin', colour, x, 1.12, s, 0.34, 0.24, 0.09);
  k.ibox('matte', 0x2b2a28, x, 1.31, s + 0.01, 0.26, 0.12, 0.03);
  for (let i = -1; i <= 1; i++) k.ibox('matte', 0xf1ede4, x + i * 0.08, 1.18, s - 0.055, 0.06, 0.16, 0.01);
}

function easyChair(k, x, s, colour, ry, frame = 0xd4cdc1, leg = 0x39352f) {
  armchair(k, x, s, colour, ry, frame, leg);
}

function wallArt(k, x, y, s, w, h, ry, draw, frame = 0x2d2a27) {
  const ty = Math.abs(ry) > 1;
  k.ibox('satin', frame, x, y, s, ty ? 0.05 : w + 0.1, h + 0.1, ty ? w + 0.1 : 0.05);
  // Draw at a fixed 512 px width so artwork using absolute canvas x/y fits;
  // the height grows with the board's proportions.
  const tex = canvasTexture(512, Math.min(1024, Math.round(512 / (w / h))), draw);
  const off = 0.036;
  if (ry > 1) k.sign(tex, x + off, y, s, w, h, Math.PI / 2);
  else if (ry < -1) k.sign(tex, x - off, y, s, w, h, -Math.PI / 2);
  else if (Math.abs(ry) < 0.1) k.sign(tex, x, y, s - off, w, h, 0);
  else k.sign(tex, x, y, s + off, w, h, Math.PI);
}

// ----------------------------------------------------------- Felda House

function feldaReception({ kit: k, ctx, spec, S, w, d, h }) {
  ctx.group.userData.daylight = true;
  k.__h = h;
  const bronze = 0x2f2923, oak = 0xb28b58, cream = 0xf1ebe0, teal = 0x466c61, warm = 0xffe2b3;
  frontage(k, spec, 0x292522);
  skirt(k, w, d, 0x322c26);
  floorMat(k, 'FELDA HOUSE', '575 NORTH END ROAD · RECEPTION', '#c49b62');

  // Feature planting by the entrance glazing.
  plant(k, 6.85, 1.25, 1.08, 0x3c3631, [0x476c4c, 0x587f57, 0x355840]);

  // ---------------------------------------------- reception desk and backline
  const counterX = -4.1, front = 5.05, top = 0.98;
  k.ibox('satin', 0x322d29, counterX, 0.5, front + 0.31, 4.5, 0.92, 0.62);
  k.ibox('satin', 0x26221f, counterX, 0.07, front + 0.34, 4.42, 0.14, 0.54);
  for (let i = 0; i < 48; i++) {
    const tint = i % 5 === 0 ? 0xa98352 : i % 3 === 0 ? 0xb9925f : 0xb28b58;
    k.ibox('satin', tint, counterX - 2.16 + i * 0.092, 0.51, front - 0.015, 0.066, 0.82, 0.04);
  }
  k.ibox('satin', 0xc59d68, counterX, 0.12, front - 0.025, 4.34, 0.045, 0.05);
  k.ibox('glow', warm, counterX, 0.085, front - 0.02, 4.3, 0.022, 0.03);
  // White solid-surface worktop with rounded break to the return on the left.
  k.ibox('satin', 0xf2efe8, counterX, top, front + 0.24, 4.72, 0.065, 0.86);
  k.ibox('satin', 0xf2efe8, -6.66, top, 6.2, 0.62, 0.065, 2.52);
  k.ibox('satin', 0x2f2a26, -6.66, 0.5, 6.2, 0.58, 0.94, 2.4);
  for (let i = 0; i < 24; i++) k.ibox('satin', i % 4 === 0 ? 0xa98352 : 0xb28b58, -6.39, 0.51, 5.08 + i * 0.098, 0.04, 0.82, 0.066);
  // Counter equipment: two check-in screens, card reader, bell, leaflets, parcel.
  monitor(k, -5.15, 5.42, 0, (g, cw, ch) => {
    g.fillStyle = '#15212b'; g.fillRect(0, 0, cw, ch);
    g.fillStyle = '#b28b58'; g.fillRect(0, 0, cw, 46);
    fitText(g, 'FELDA HOUSE · CHECK-IN', cw / 2, 24, cw - 30, 24, '#17130f', 800);
    for (let i = 0; i < 5; i++) {
      g.fillStyle = '#22313e'; g.fillRect(26, 72 + i * 64, cw - 52, 46);
      g.fillStyle = i === 0 ? '#62c48c' : '#3e5366'; g.fillRect(40, 86 + i * 64, 84, 18);
      g.fillStyle = '#9eb3c2'; g.fillRect(142, 89 + i * 64, cw - 224, 11);
    }
  });
  monitor(k, -3.55, 5.42, 0, (g, cw, ch) => {
    g.fillStyle = '#16242c'; g.fillRect(0, 0, cw, ch);
    g.fillStyle = '#243744'; g.fillRect(30, 36, cw - 60, 150);
    fitText(g, 'ROOM READY', cw / 2, 98, cw - 90, 44, '#e9e2d4', 800);
    fitText(g, 'Key cards encoded: 4', cw / 2, 152, cw - 100, 24, '#8fc6a2', 700);
    g.fillStyle = '#314b59'; for (let i = 0; i < 3; i++) g.fillRect(34, 212 + i * 52, cw - 68, 34);
  });
  k.ibox('satin', 0x22262a, -2.72, 1.055, 5.17, 0.2, 0.07, 0.18);
  k.ibox('glow', 0x55c788, -2.72, 1.095, 5.13, 0.1, 0.012, 0.04);
  deskBell(k, -2.2, 5.12);
  leafletStand(k, -1.98, 5.45, oak);
  k.ibox('satin', 0xcbb68f, -4.55, 1.075, 5.05, 0.36, 0.16, 0.28);
  k.ibox('matte', 0xe7dcc7, -4.55, 1.162, 5.05, 0.37, 0.012, 0.29);
  plant(k, -6.6, 5.2, 0.45, 0x4b423a);
  k.solid(-4.12, 6.25, 2.62, 1.46);

  // Staff side: two task chairs and a low printer cabinet.
  for (const x of [-5.2, -3.35]) {
    k.ibox('fabric', 0x434947, x, 0.5, 6.55, 0.46, 0.09, 0.44);
    k.ibox('fabric', 0x434947, x, 0.78, 6.74, 0.44, 0.46, 0.08);
    k.icyl('metal', 0x4a4f53, x, 0.27, 6.55, 0.035, 0.38);
    k.ibox('matte', 0x24282b, x, 0.05, 6.55, 0.42, 0.07, 0.42);
  }
  k.ibox('satin', 0x3a3530, -2.6, 0.42, 7.05, 0.95, 0.84, 0.56);
  k.ibox('satin', 0xd7d8d5, -2.6, 1.0, 7.05, 0.72, 0.34, 0.48);
  k.ibox('matte', 0x1d2226, -2.6, 1.02, 6.8, 0.54, 0.05, 0.05);
  k.ibox('glow', 0x63c7ff, -2.86, 1.12, 6.79, 0.16, 0.07, 0.02);

  // Backline joinery wall with the house plaque and post pigeonholes.
  const backS = 7.84;
  k.ibox('satin', 0x332d28, -4.55, 1.48, backS, 5.6, 2.96, 0.18);
  k.ibox('satin', 0x3f3933, -4.55, 0.11, backS - 0.09, 5.6, 0.22, 0.06);
  const slatX0 = -7.25, slatX1 = -1.85;
  for (let x = slatX0; x <= slatX1; x += 0.16) {
    k.ibox('satin', x > -5.9 && x < -3.2 ? 0xba9460 : 0x9a7748, x, 1.52, backS - 0.115, 0.055, 2.76, 0.06);
  }
  k.ibox('satin', 0x2a2520, -4.55, 2.28, backS - 0.155, 3.0, 1.04, 0.04);
  const houseBoard = canvasTexture(1024, 384, (g, cw, ch) => {
    g.fillStyle = '#2b2520'; g.fillRect(0, 0, cw, ch);
    g.strokeStyle = '#b28b58'; g.lineWidth = 5; g.strokeRect(10, 10, cw - 20, ch - 20);
    fitText(g, 'FELDA HOUSE', cw / 2, 128, cw - 90, 96, '#f0e9dc', 800);
    fitText(g, '575 NORTH END ROAD · WEMBLEY', cw / 2, 222, cw - 240, 32, '#cdb58f', 700);
    g.fillStyle = '#b28b58'; g.fillRect(cw / 2 - 140, 262, 280, 3);
    fitText(g, 'yugo', cw / 2, 314, 230, 54, '#f4efe4', 800);
    fitText(g, 'LIVE · LEARN · THRIVE', cw / 2, 354, 330, 20, '#b8a58c', 600);
  });
  k.sign(houseBoard, -4.55, 2.27, backS - 0.18, 2.72, 1.02);
  // Post pigeonholes on the left of the plaque.
  k.ibox('satin', 0x2a2521, -6.65, 1.25, backS - 0.16, 0.92, 1.34, 0.08);
  for (let col = 0; col < 4; col++) {
    for (let row = 0; row < 5; row++) {
      k.ibox('satin', 0x4a4037, -6.94 + col * 0.194, 0.72 + row * 0.242, backS - 0.205, 0.172, 0.21, 0.045);
      k.ibox('matte', 0xd8cfc0, -6.94 + col * 0.194, 0.79 + row * 0.242, backS - 0.232, 0.07, 0.024, 0.01);
    }
  }
  // Leaflet shelves on the right.
  for (let i = 0; i < 3; i++) k.ibox('satin', 0x8f6f46, -2.55, 0.86 + i * 0.42, backS - 0.2, 0.78, 0.035, 0.22);
  for (let i = 0; i < 6; i++) {
    k.ibox('satin', [0x8f3f34, 0x35586e, 0xd5b16a, 0x52735b, 0xe3d9c6, 0x3d3c44][i], -2.86 + (i % 3) * 0.25, 0.94 + Math.floor(i / 3) * 0.42, backS - 0.21, 0.14, 0.22, 0.05);
  }
  k.solid(-4.55, 9.15, 2.82, 1.82);

  // ----------------------------------------------------- parcel lockers
  parcelLockers(k, -7.7, 3.02, Math.PI / 2, 5, 6, 0x4a5156, 0xb08a54);
  const parcelSign = canvasTexture(640, 128, (g, cw, ch) => {
    g.fillStyle = '#2c2722'; g.fillRect(0, 0, cw, ch);
    g.fillStyle = '#c49b62'; g.fillRect(0, 0, cw, 9);
    fitText(g, 'PARCEL COLLECTION', cw / 2, ch * 0.4, cw - 60, 44, '#f4efe5', 800);
    fitText(g, 'SCAN YOUR QR CODE · 24/7', cw / 2, ch * 0.74, cw - 130, 24, '#c9b28d', 700);
  });
  k.sign(parcelSign, -7.92, 2.92, 3.02, 2.3, 0.46, Math.PI / 2);

  // --------------------------------------------------------- waiting lounge
  sofa(k, 7.42, 3.3, teal, -Math.PI / 2, 2.05, 0x2e2a26);
  coffeeTable(k, 5.72, 3.3, 0.72, 1.1, 0, 0xc39a62, 0x2c2824, 0.41);
  easyChair(k, 4.7, 2.45, 0x5d746b, Math.PI / 2, 0xc8bfb0);
  easyChair(k, 4.7, 4.15, 0x5d746b, Math.PI / 2, 0xc8bfb0);
  // Books and a mug on the table.
  k.ibox('satin', 0xd8cdb9, 5.72, 0.44, 3.15, 0.24, 0.035, 0.31, 0.14);
  k.ibox('satin', 0x763b33, 5.76, 0.468, 3.15, 0.21, 0.03, 0.28, -0.1);
  k.icyl('satin', 0xece8df, 5.7, 0.47, 3.55, 0.04, 0.09);
  tvScreen(k, 7.92, 1.95, 3.3, 1.65, 0.93, -Math.PI / 2, (g, cw, ch) => {
    g.fillStyle = '#15242a'; g.fillRect(0, 0, cw, ch);
    g.fillStyle = '#b28b58'; g.fillRect(0, ch - 72, cw, 72);
    fitText(g, 'WELCOME TO FELDA HOUSE', cw / 2, 96, cw - 50, 44, '#f3eee3', 800);
    fitText(g, 'YOUR ROOM · YOUR COMMUNITY', cw / 2, 158, cw - 90, 24, '#c6d2d8', 700);
    for (let i = 0; i < 3; i++) {
      g.fillStyle = '#243943'; g.fillRect(34 + i * 174, 214, 154, 176);
      g.fillStyle = ['#466c61', '#b28b58', '#d9cfbf'][i]; g.beginPath(); g.arc(111 + i * 174, 278, 34, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#9fb4be'; g.fillRect(60 + i * 174, 334, 102, 10); g.fillRect(72 + i * 174, 354, 78, 8);
    }
    fitText(g, 'STUDY LOUNGE  ·  TV LOUNGE  ·  COURTYARD', cw / 2, ch - 36, cw - 60, 24, '#1d1712', 800);
  });
  // A noticeboard by the window and a plant on the opposite corner.
  wallArt(k, 7.94, 1.72, 1.26, 1.0, 1.32, -Math.PI / 2, (g, cw, ch) => {
    g.fillStyle = '#d7c39d'; g.fillRect(0, 0, cw, ch);
    g.fillStyle = '#2f2923'; g.fillRect(0, 0, cw, 64);
    fitText(g, 'WHAT’S ON', cw / 2, 34, cw - 60, 32, '#f0e7d6', 800);
    const cards = ['#b4523d', '#3e6e72', '#d5a244', '#607c55', '#8f5c73', '#d8cfbc'];
    for (let i = 0; i < 6; i++) {
      const x = 30 + (i % 2) * 226, y = 96 + Math.floor(i / 2) * 152;
      g.fillStyle = cards[i]; g.fillRect(x, y, 200, 126);
      g.fillStyle = '#f5efe2'; g.fillRect(x + 16, y + 16, 120, 11); g.fillRect(x + 16, y + 38, 164, 7); g.fillRect(x + 16, y + 53, 140, 7);
    }
  });
  plant(k, 3.25, 5.05, 0.82, 0x3a3430, [0x496e4d, 0x5a8259, 0x385c42]);

  // Vending machine between the lounge and study area.
  {
    const x = 7.46, s = 5.62;
    k.ibox('satin', 0x22272b, x, 1.0, s, 0.7, 1.96, 0.95);
    k.ibox('glow', 0xdff1ff, x - 0.36, 1.14, s, 0.035, 1.34, 0.78);
    k.box(S.glass, x - 0.385, 1.14, s, 0.02, 1.38, 0.82);
    for (let row = 0; row < 4; row++) {
      for (let col = 0; col < 5; col++) {
        const tint = [0xc9432f, 0x2f7fc1, 0x5b9b54, 0xe1a72f, 0x342f2c][(row + col * 2) % 5];
        k.icyl('satin', tint, x - 0.39, 0.63 + row * 0.32, s - 0.3 + col * 0.15, 0.045, 0.22);
      }
    }
    k.ibox('glow', 0x45c7ff, x - 0.36, 1.88, s, 0.02, 0.12, 0.6);
    k.ibox('satin', 0x11161b, x - 0.37, 0.34, s, 0.05, 0.18, 0.5);
    k.ibox('glow', 0x53cf7d, x - 0.4, 1.02, s + 0.38, 0.02, 0.06, 0.08);
    k.solid(x, s, 0.46, 0.54);
    const vmSign = canvasTexture(512, 96, (g, cw, ch) => {
      g.fillStyle = '#24201c'; g.fillRect(0, 0, cw, ch);
      fitText(g, 'SNACKS · DRINKS · 24/7', cw / 2, ch / 2 + 1, cw - 40, 34, '#f0e8da', 800);
    });
    k.sign(vmSign, 7.94, 2.24, s, 1.15, 0.24, -Math.PI / 2);
  }

  // ------------------------------------------------------------ study lounge
  {
    const x = 7.56, start = 7.18, end = 10.28, s = (start + end) / 2, length = end - start;
    k.ibox('satin', 0xc59a63, x, 0.75, s, 0.92, 0.055, length);
    k.ibox('satin', 0x3a322b, x + 0.12, 0.37, s, 0.6, 0.72, length - 0.18);
    k.ibox('satin', 0x2a2520, x + 0.41, 1.2, s, 0.035, 0.86, length);
    for (let i = 0; i < 3; i++) {
      const ss = start + 0.55 + i * 1.0;
      k.ibox('satin', 0x2c2723, x - 0.42, 0.93, ss, 0.05, 0.38, 0.8);
      k.ibox('glow', 0xffe9c1, x - 0.45, 0.93, ss, 0.012, 0.3, 0.7);
      k.ibox('satin', 0x1d2023, x - 0.47, 1.0, ss + 0.34, 0.06, 0.56, 0.06);
      k.ibox('glow', 0xffe2ac, x - 0.51, 1.28, ss + 0.34, 0.04, 0.05, 0.2);
      stool(k, x - 0.95, ss, 0x30363b, 0.55, 0xd7d2c8, 0.19);
      k.solid(x - 0.95, ss, 0.2, 0.2);
    }
    // Study clutter: notebooks, laptops, cups.
    k.ibox('satin', 0x2c3034, x - 0.12, 0.83, start + 0.52, 0.33, 0.015, 0.24, 0.2);
    k.ibox('glow', 0x6aa7d6, x - 0.12, 0.842, start + 0.52, 0.3, 0.012, 0.21, 0.2);
    k.ibox('satin', 0xd8c8a8, x - 0.15, 0.802, start + 1.52, 0.25, 0.03, 0.32, -0.18);
    k.icyl('satin', 0xe9e4d9, x - 0.1, 0.83, end - 0.36, 0.04, 0.1);
    k.solid(x - 0.12, s, 0.75, length / 2 + 0.08);
    const studySign = canvasTexture(640, 112, (g, cw, ch) => {
      g.fillStyle = '#2e2823'; g.fillRect(0, 0, cw, ch);
      fitText(g, 'STUDY LOUNGE', cw / 2, ch * 0.42, cw - 70, 44, '#f2ebdd', 800);
      fitText(g, 'QUIET SPACE · POWER AT EVERY SEAT', cw / 2, ch * 0.76, cw - 90, 21, '#c7a97e', 700);
    });
    k.sign(studySign, 7.92, 2.68, s, 2.2, 0.42, -Math.PI / 2);
  }

  // Lifts at the rear-left, clear of the courtyard threshold at x 2.85–5.65.
  k.ibox('satin', 0x2e2925, -5.75, 1.45, 10.88, 3.2, 2.9, 0.12);
  liftBank(k, -5.75, 10.77, 0, 2, teal, 'LIFTS · ROOMS & STUDY LOUNGE');
  plant(k, 2.25, 10.22, 0.9, 0x3b3029, [0x486b4b, 0x557b55, 0x35573d]);

  // Ceiling rafts and practical lights.
  ceilingRaft(k, -4.0, 2.15, 2.4, 0.5);
  ceilingRaft(k, 5.1, 2.15, 2.2, 0.5);
  ceilingRaft(k, -4.1, 8.6, 2.6, 0.5);
  ceilingRaft(k, 5.3, 8.6, 2.4, 0.5);
  for (const x of [-6.4, 5.8]) k.ibox('matte', 0x8d9296, x, h - 0.04, 6.3, 0.85, 0.08, 0.85);
  k.ibox('satin', 0x1d2023, 7.95, 1.6, 10.55, 0.16, 0.16, 0.16);
  k.lamp(0xffe6c4, 8, 10, -4.1, 3.05, 8.0);
  k.lamp(0xffe7c8, 7, 9, 5.1, 3.05, 3.4);
}

// ------------------------------------------------------------ Scape Wembley

function scapeReception({ kit: k, spec, S, w, d, h }) {
  k.__h = h;
  const concreteTint = 0xb7b6b0;
  const concrete = S.concrete ? S.concrete.clone() : null;
  if (concrete) { concrete.color.setHex(concreteTint); concrete.roughness = 0.84; concrete.envMapIntensity = 0.4; }
  frontage(k, spec, 0x1e2224);
  skirt(k, w, d, 0x202528);
  floorMat(k, 'scape', 'WEMBLEY · RECEPTION', '#3b8f8a');

  // A tall Fulton Road window view painted into the left wall, so the lounge
  // has the daylight and street context the real glazing gives it.
  const streetView = canvasTexture(768, 1024, (g, cw, ch) => {
    const sky = g.createLinearGradient(0, 0, 0, 470);
    sky.addColorStop(0, '#d5e4ef'); sky.addColorStop(1, '#f7f9fb');
    g.fillStyle = sky; g.fillRect(0, 0, cw, ch);
    g.fillStyle = '#cfd3d5'; g.fillRect(0, 470, cw, 554);
    g.fillStyle = '#e3e0d8'; g.fillRect(40, 140, 230, 640);
    g.fillStyle = '#c1c9cf'; g.fillRect(270, 210, 310, 650);
    g.fillStyle = '#d7d2c8'; g.fillRect(580, 100, 200, 760);
    for (let bx = 0; bx < 3; bx++) {
      const x0 = [40, 270, 580][bx], ww = [230, 310, 200][bx], baseY = [140, 210, 100][bx];
      for (let r = 0; r < 7; r++) for (let c = 0; c < Math.floor(ww / 58); c++) {
        g.fillStyle = (r + c + bx) % 3 ? '#8594a0' : '#aebbc3';
        g.fillRect(x0 + 18 + c * 56, baseY + 38 + r * 80, 34, 46);
      }
    }
    // Bare winter trees, construction hoarding and pavement.
    for (let i = 0; i < 14; i++) {
      const x = 40 + i * 56, base = 700 + (i % 4) * 18;
      g.strokeStyle = '#5f5b53'; g.lineWidth = 5; g.beginPath(); g.moveTo(x, 820); g.lineTo(x + 6, base - 160); g.stroke();
      for (let j = 0; j < 6; j++) {
        g.lineWidth = 2.4; g.beginPath(); g.moveTo(x + 4, 820 - j * 44);
        g.lineTo(x + (j % 2 ? -1 : 1) * (34 + j * 7), 820 - j * 44 - 62); g.stroke();
      }
    }
    g.fillStyle = '#3e9c97'; g.fillRect(480, 690, 288, 170);
    g.fillStyle = '#65b4ae'; for (let i = 0; i < 8; i++) g.fillRect(482 + i * 36, 692, 2, 166);
    g.fillStyle = 'rgba(255,255,255,.16)'; g.fillRect(0, 0, cw, ch);
    // Crisp mullions and transom.
    g.strokeStyle = '#22282b'; g.lineWidth = 22; g.strokeRect(11, 11, cw - 22, ch - 22);
    g.lineWidth = 16; g.beginPath(); g.moveTo(cw / 2, 0); g.lineTo(cw / 2, ch); g.moveTo(0, 465); g.lineTo(cw, 465); g.stroke();
  });
  k.sign(streetView, -w / 2 + 0.06, 2.35, 1.85, 3.25, 4.35, Math.PI / 2);
  k.ibox('matte', 0x1d2225, -w / 2 + 0.11, 0.26, 1.85, 0.12, 0.52, 3.42);
  k.ibox('matte', 0x1d2225, -w / 2 + 0.11, 4.5, 1.85, 0.12, 0.14, 3.42);

  // Board-formed concrete columns with warm track spots.
  for (const [x, s] of [[-4.85, 4.35], [4.85, 4.35], [-4.85, 9.55], [4.85, 9.55]]) {
    k.box(concrete || S.render, x, h / 2, s, 0.58, h, 0.58);
    k.ibox('satin', 0x9a9b97, x, 0.07, s, 0.63, 0.14, 0.63);
    spot(k, x - 0.31, 2.55, s - 0.1, 0.12, -0.06);
    k.solid(x, s, 0.34, 0.34);
  }
  // White cube side tables and teal leather lounge chairs by the glazing.
  function cubeTable(x, s) {
    k.ibox('satin', 0xebebe7, x, 0.27, s, 0.56, 0.54, 0.56);
    k.ibox('satin', 0xd8d8d3, x, 0.55, s, 0.6, 0.025, 0.6);
    k.solid(x, s, 0.32, 0.32);
  }
  function tubChair(x, s, colour, ry) {
    const P = (finish, c, lx, y, ls, ww, hh, dd, lr = 0) => propBox(k, finish, c, x, s, ry, lx, y, ls, ww, hh, dd, lr);
    P('satin', colour, 0, 0.43, 0, 0.86, 0.16, 0.82);
    P('satin', colour, 0, 0.76, 0.34, 0.86, 0.62, 0.16);
    for (const side of [-1, 1]) {
      P('satin', colour, side * 0.43, 0.58, -0.02, 0.12, 0.4, 0.82);
      P('satin', 0x2f7c73, side * 0.43, 0.79, -0.02, 0.125, 0.025, 0.84);
    }
    for (const lx of [-0.34, 0.34]) for (const ls of [-0.3, 0.3]) P('metal', 0x2f7c73, lx, 0.17, ls, 0.035, 0.34, 0.035);
    k.solidAt(x, s, ry, 0.5, 0.5);
  }
  tubChair(-6.5, 3.0, 0x1f7d73, 0.62);
  tubChair(-4.95, 2.05, 0x237f75, -2.5);
  cubeTable(-5.75, 3.2);
  tubChair(-6.4, 4.35, 0x1d766d, 2.55);
  cubeTable(-5.45, 4.2);
  // Small stack of books and a plant on the cubes.
  k.ibox('satin', 0x2f5f62, -5.75, 0.585, 3.2, 0.3, 0.035, 0.22, 0.2);
  k.ibox('satin', 0xd9cfbe, -5.72, 0.618, 3.19, 0.27, 0.03, 0.2, 0.08);
  k.icyl('satin', 0xe8e3db, -5.45, 0.62, 4.2, 0.05, 0.1);

  // Warm paper lanterns in a descending run along the lounge, as in the tour.
  const lanterns = [
    [-5.4, 2.1, 3.6, 0.56], [-6.1, 2.7, 3.05, 0.44], [-4.9, 3.2, 3.2, 0.5],
    [-5.8, 3.6, 2.75, 0.4], [-6.7, 3.9, 3.45, 0.62], [-5.1, 4.3, 3.65, 0.46],
    [-4.6, 5.0, 2.95, 0.42], [-6.1, 4.9, 3.25, 0.5], [-7.0, 2.8, 3.75, 0.48],
    [-3.7, 5.9, 3.3, 0.46], [-3.9, 6.8, 3.62, 0.4], [-5.7, 5.9, 3.9, 0.5]
  ];
  for (const [x, s, y, dia] of lanterns) lantern(k, x, s, h, y, dia, 0xfff0d2, 0x8d8477);
  // The signature red dome pendant by the front window.
  k.ibox('matte', 0x4a4540, -2.8, h - 0.25, 1.35, 0.02, 0.5, 0.02);
  k.iball('gloss', 0xcf121e, -2.8, 3.72, 1.35, 1.34, 0.92, 1.34);
  k.icyl('glow', 0xffd9a2, -2.8, 3.26, 1.35, 0.11, 0.06);

  // High communal table with turquoise top and stools, mid-left.
  {
    const x = -6.55, s = 7.15;
    k.ibox('satin', 0x8edbd5, x, 1.02, s, 2.2, 0.07, 0.92);
    k.ibox('satin', 0xe7e5df, x, 0.51, s, 0.12, 0.98, 0.76);
    for (const dx of [-0.65, 0.65]) for (const ds of [-0.34, 0.34]) {
      const px = x + dx, ps = s + ds;
      const seat = dx < 0 ? -1.45 : 1.45;
      k.icyl('satin', 0x8edbd5, px + seat, 0.78, ps, 0.19, 0.07);
      for (let i = 0; i < 4; i++) {
        const a = i * Math.PI / 2 + Math.PI / 4;
        k.irod('metal', 0xe8e6e0, px + seat + Math.cos(a) * 0.15, 0.75, ps + Math.sin(a) * 0.15,
          px + seat + Math.cos(a) * 0.21, 0.02, ps + Math.sin(a) * 0.21, 0.016);
      }
    }
    k.solid(x, s, 2.05, 0.66);
  }

  // Slatted colour wall on the left, beyond the table.
  const slatColours = [0xd32377, 0xd32377, 0x2d5f9f, 0x2d5f9f, 0xe04b94, 0x3e77b7];
  for (let i = 0; i < 12; i++) {
    k.ibox('satin', slatColours[i % slatColours.length], -w / 2 + 0.08, 2.02, 5.05 + i * 0.22, 0.08, 2.2, 0.14);
  }
  const scapeZones = canvasTexture(640, 176, (g, cw, ch) => {
    g.fillStyle = '#162125'; g.fillRect(0, 0, cw, ch);
    fitText(g, 'STUDY  ·  CINEMA  ·  GYM', cw / 2, 58, cw - 50, 38, '#f1ede4', 800);
    fitText(g, 'Communal lounge & kitchen on the lower level', cw / 2, 110, cw - 60, 23, '#a9c7c8', 600);
    fitText(g, 'Ask reception for the residents’ app', cw / 2, 146, cw - 110, 20, '#8ea3a6', 600);
  });
  k.sign(scapeZones, -w / 2 + 0.14, 2.55, 6.37, 2.5, 0.68, Math.PI / 2);

  // Lift bank on the left rear wall.
  k.ibox('satin', 0x20262a, -9.1, 1.46, 9.55, 0.2, 2.92, 2.95);
  liftBank(k, -8.92, 9.55, Math.PI / 2, 2, 0x36a59d, 'LIFTS · RESIDENTS’ ROOMS');

  // -------------------------------------------------------------- reception
  // A light-oak reception counter on the right, with a slatted front, white
  // worktop and a dark brand wall. The entrance-to-courtyard axis stays open.
  const frontZ = 4.72, deskX = 6.95;
  k.ibox('satin', 0x342f2a, deskX, 0.5, frontZ + 0.34, 4.2, 0.94, 0.66);
  k.ibox('satin', 0x262320, deskX, 0.075, frontZ + 0.36, 4.12, 0.15, 0.58);
  for (let i = 0; i < 40; i++) {
    k.ibox('satin', i % 4 === 0 ? 0xd8b47d : 0xe2c18d, deskX - 2.0 + i * 0.102, 0.52, frontZ - 0.01, 0.068, 0.84, 0.045);
  }
  k.ibox('satin', 0xf2f0ea, deskX, 1.0, frontZ + 0.24, 4.42, 0.07, 0.92);
  k.ibox('glow', 0x9ef3e8, deskX, 0.09, frontZ - 0.02, 4.0, 0.02, 0.028);
  k.ibox('satin', 0xe2c18d, deskX, 0.72, frontZ - 0.17, 4.0, 0.04, 0.2);
  // Counter equipment.
  monitor(k, 8.95 - 1.05, 5.1, 0, (g, cw, ch) => {
    g.fillStyle = '#132328'; g.fillRect(0, 0, cw, ch);
    g.fillStyle = '#36a59d'; g.fillRect(0, 0, cw, 42);
    fitText(g, 'SCAPE WEMBLEY · RECEPTION', cw / 2, 22, cw - 24, 22, '#06201e', 800);
    for (let i = 0; i < 4; i++) {
      g.fillStyle = '#1e353b'; g.fillRect(22, 66 + i * 64, cw - 44, 48);
      g.fillStyle = '#2c7a74'; g.fillRect(34, 80 + i * 64, 74, 20);
      g.fillStyle = '#a8c6c7'; g.fillRect(124, 84 + i * 64, cw - 188, 10);
    }
  });
  monitor(k, 8.95 - 2.55, 5.1, 0, (g, cw, ch) => {
    g.fillStyle = '#102024'; g.fillRect(0, 0, cw, ch);
    fitText(g, 'GOOD AFTERNOON', cw / 2, 86, cw - 50, 38, '#f1ede4', 800);
    g.fillStyle = '#1d363b'; g.fillRect(38, 150, cw - 76, 150);
    fitText(g, 'PARCEL READY', cw / 2, 205, cw - 100, 34, '#8de0d3', 800);
    fitText(g, 'Collect from the locker bank', cw / 2, 254, cw - 100, 22, '#b9d1d0', 600);
    for (let i = 0; i < 3; i++) { g.fillStyle = '#2a4a50'; g.fillRect(38 + i * 150, 334, 132, 86); }
  });
  k.ibox('satin', 0x1d2225, 5.0, 1.07, 4.88, 0.2, 0.07, 0.18);
  k.ibox('glow', 0x6ee7d8, 5.0, 1.11, 4.84, 0.1, 0.012, 0.04);
  deskBell(k, 4.52, 4.86);
  k.ibox('satin', 0xd9b782, 4.95, 1.09, 5.15, 0.36, 0.15, 0.27);
  plant(k, 4.5, 4.98, 0.42, 0xdedad3, [0x4a7d57, 0x3b6850, 0x5c8f64]);
  k.solid(6.95, 7.65, 2.26, 3.2);

  // Staff side and the brand wall behind the desk.
  const brandS = 8.58;
  k.ibox('satin', 0x22282b, deskX, 1.96, brandS, 4.32, 3.92, 0.18);
  for (let i = 0; i < 23; i++) {
    k.ibox('satin', i % 3 ? 0xc6a16b : 0xb08a58, deskX - 2.0 + i * 0.182, 2.1, brandS - 0.115, 0.065, 3.45, 0.055);
  }
  const scapeBoard = canvasTexture(1024, 448, (g, cw, ch) => {
    g.fillStyle = '#171d20'; g.fillRect(0, 0, cw, ch);
    fitText(g, 'scape', cw / 2, 158, cw - 260, 164, '#f7f5ef', 800);
    fitText(g, 'WEMBLEY', cw / 2, 294, cw - 380, 44, '#8ed8d0', 700);
    g.fillStyle = '#3d8f8c'; g.fillRect(cw / 2 - 90, 334, 180, 3);
    fitText(g, 'FULTON ROAD · LONDON HA9 0TF', cw / 2, 382, cw - 280, 26, '#b9c8c9', 600);
  });
  k.sign(scapeBoard, deskX, 2.66, brandS - 0.16, 3.1, 1.36);
  // Low storage, leaflets and a monitor on the back counter.
  k.ibox('satin', 0x2b3134, deskX, 0.46, brandS - 0.55, 3.4, 0.88, 0.58);
  k.ibox('satin', 0xe4c592, deskX, 0.93, brandS - 0.55, 3.46, 0.055, 0.62);
  for (let i = 0; i < 5; i++) {
    k.ibox('satin', [0x2e7d77, 0xe2c18d, 0x30363a, 0xc23d70, 0xdedad2][i], deskX - 1.24 + i * 0.21, 1.13, brandS - 0.63, 0.15, 0.26, 0.24);
  }
  k.ibox('satin', 0x1b2023, deskX + 1.05, 1.2, brandS - 0.59, 0.72, 0.45, 0.06);
  k.ibox('glow', 0x7da8c2, deskX + 1.05, 1.2, brandS - 0.63, 0.62, 0.34, 0.02);

  // Parcel lockers on the right wall, opposite the lifts.
  parcelLockers(k, 9.08, 10.35, -Math.PI / 2, 4, 6, 0x3f6367, 0xb7d9d5);
  const lockerSign = canvasTexture(512, 112, (g, cw, ch) => {
    g.fillStyle = '#1a2427'; g.fillRect(0, 0, cw, ch);
    fitText(g, 'PARCEL COLLECTION', cw / 2, ch * 0.42, cw - 40, 38, '#f2eee6', 800);
    fitText(g, 'SCAN · COLLECT · GO', cw / 2, ch * 0.76, cw - 120, 21, '#9cd6cf', 700);
  });
  k.sign(lockerSign, 9.23, 2.92, 10.35, 2.2, 0.42, -Math.PI / 2);

  // Communal kitchenette / bar counter along the right front wall.
  {
    const x = 8.85, s = 2.45;
    k.ibox('satin', 0x2f3639, x + 0.06, 0.48, s, 0.62, 0.92, 2.55);
    k.ibox('satin', 0xe2c18d, x + 0.03, 0.965, s, 0.74, 0.06, 2.64);
    k.ibox('satin', 0x22282b, x + 0.38, 1.42, s, 0.05, 0.88, 2.5);
    for (let i = 0; i < 3; i++) k.ibox('satin', 0xcaa56f, x + 0.33, 1.14 + i * 0.28, s, 0.03, 0.025, 2.4);
    // Coffee machine, cups, fruit bowl and bottles.
    k.ibox('satin', 0x2e3336, x, 1.22, 1.62, 0.42, 0.46, 0.46);
    k.ibox('glow', 0x8de3d5, x - 0.215, 1.28, 1.62, 0.015, 0.12, 0.2);
    k.ibox('metal', 0xbfc4c8, x, 1.08, 1.62, 0.32, 0.03, 0.34);
    for (let i = 0; i < 4; i++) k.icyl('satin', 0xf0ede5, 8.6, 1.05, 2.1 + i * 0.08, 0.04, 0.09);
    k.iball('satin', 0xd5d1c6, x, 1.08, 2.7, 0.36, 0.17, 0.36);
    for (let i = 0; i < 4; i++) k.iball('satin', [0xd9a33a, 0xb7483f, 0x6f9a52, 0xd9a33a][i], x - 0.08 + (i % 2) * 0.13, 1.17, 2.64 + Math.floor(i / 2) * 0.12, 0.12, 0.12, 0.12);
    for (let i = 0; i < 5; i++) k.icyl('gloss', [0x315f6e, 0x7b9a55, 0xbb7a43, 0x30524a, 0x95a4ac][i], x + 0.12, 1.24, 3.0 + i * 0.1, 0.04, 0.28);
    for (let i = 0; i < 3; i++) {
      const ss = 1.65 + i * 0.8;
      stool(k, 8.08, ss, 0xe6c48f, 0.72, 0x2f3639, 0.18);
    }
    k.solid(8.72, 2.45, 0.72, 1.4);
    const barSign = canvasTexture(768, 112, (g, cw, ch) => {
      g.fillStyle = '#1b2226'; g.fillRect(0, 0, cw, ch);
      fitText(g, 'COMMUNAL KITCHEN & BAR', cw / 2, ch * 0.42, cw - 50, 38, '#f2eee5', 800);
      fitText(g, 'COFFEE · REFILL · MEET YOUR FLATMATES', cw / 2, ch * 0.76, cw - 70, 20, '#9ed8d1', 700);
    });
    k.sign(barSign, 9.24, 2.02, s, 2.2, 0.34, -Math.PI / 2);
  }

  // Stair down to the lower-ground study, cinema, gym and communal kitchen.
  {
    const x0 = -6.95, x1 = -3.95, s0 = 10.25, s1 = 11.55, cx = (x0 + x1) / 2, cs = (s0 + s1) / 2;
    k.ibox('matte', 0x171c1f, cx, 0.006, cs, x1 - x0, 0.012, s1 - s0);
    for (let i = 0; i < 7; i++) k.ibox('matte', 0x4a5558 - i * 0x040404, cx, 0.011, s0 + 0.12 + i * 0.17, x1 - x0 - 0.12, 0.018, 0.16);
    for (const [bx, bs, bw, bd] of [[cx, s0, x1 - x0 + 0.12, 0.035], [x0, cs, 0.035, s1 - s0], [x1, cs, 0.035, s1 - s0]]) {
      k.box(S.glass, bx, 0.58, bs, bw, 1.06, bd);
      k.ibox('satin', 0xb9c0c4, bx, 1.14, bs, bw + 0.03, 0.035, bd + 0.03);
    }
    k.solid(cx, (s0 + s1) / 2, (x1 - x0) / 2 + 0.1, (s1 - s0) / 2 + 0.08);
    const lowerSign = canvasTexture(768, 192, (g, cw, ch) => {
      g.fillStyle = '#172024'; g.fillRect(0, 0, cw, ch);
      g.fillStyle = '#36a59d'; g.fillRect(0, 0, cw, 10);
      fitText(g, 'LOWER GROUND', cw / 2, 54, cw - 80, 34, '#f2eee5', 800);
      fitText(g, 'Study · Cinema · Gym · Kitchen', cw / 2, 108, cw - 80, 32, '#9ed8d1', 700);
      fitText(g, 'Stairs down', cw / 2, 154, cw - 220, 22, '#b7c5c8', 600);
    });
    k.sign(lowerSign, -5.45, 2.15, 11.36, 2.3, 0.78);
  }

  // Ceiling: exposed services, track lights and ventilation grilles.
  for (const s of [2.5, 6.9, 10.4]) {
    k.ibox('matte', 0x30373a, 0, h - 0.16, s, w - 0.8, 0.12, 0.22);
    for (const x of [-6.4, -2.8, 1.2, 5.6]) k.icyl('matte', 0x1e2326, x, h - 0.27, s, 0.075, 0.16);
  }
  for (const [x, s] of [[3.2, 2.1], [3.4, 6.2], [-1.9, 10.6], [-7.9, 6.6]]) k.ibox('matte', 0x989d9f, x, h - 0.035, s, 0.85, 0.07, 0.85);
  for (const x of [-2.2, 2.3]) for (const s of [3.4, 7.6]) {
    k.ibox('glow', 0xfff2d9, x, h - 0.05, s, 0.28, 0.04, 0.28);
    k.ibox('matte', 0x2d3336, x, h - 0.02, s, 0.4, 0.04, 0.4);
  }
  k.lamp(0xffe3b6, 9, 11, -5.6, 3.3, 4.2);
  k.lamp(0xfff0d8, 8, 10, 6.9, 3.0, 6.4);
}
