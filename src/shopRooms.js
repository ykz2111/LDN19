import {
  canvasTexture, fitText, propBox, sofa, coffeeTable, armchair, roundTable, stool, plant, liftBank,
  tvScreen
} from './interiorKit.js';
import { baseRoom, finishRoom, doormat, ceilingLight, bulbPendant, produce } from './roomBase.js';

// Detailed interiors for the late-2019 Olympic Way hotel and shops: Novotel
// London Wembley, Butlers Fine Foods & Provisions, Sainsbury's Local in Brent
// Civic Centre and Tesco Express off Lakeside Way. Each is a playable
// approximation from operator and listing evidence (see MARKETS.md); none is
// a surveyed plan.

export function buildShopRoom(id, spec, surfaces) {
  if (id === 'novotel') return buildNovotel(spec, surfaces);
  if (id === 'butlers') return buildButlers(spec, surfaces);
  if (id === 'sainsburys') return buildSainsburys(spec, surfaces);
  if (id === 'tesco') return buildTesco(spec, surfaces);
  return null;
}

// ------------------------------------------------------------------ helpers

function wallSign(kit, draw, x, y, s, w, h, ry = 0) {
  const aspect = w / h;
  const H = aspect > 4 ? 160 : 512;
  const W = Math.max(256, Math.min(4096, Math.round(H * aspect)));
  const tex = canvasTexture(W, H, (g, cw, ch) => draw(g, cw, ch));
  return kit.sign(tex, x, y, s, w, h, ry);
}

function wallMountedSign(kit, draw, wallSide, w, d, y, s, signW, signH, faceColour = 0x23282b) {
  // wallSide: -1 left wall, +1 right wall.
  const x = wallSide * (w / 2 - 0.06);
  const ry = wallSide < 0 ? Math.PI / 2 : -Math.PI / 2;
  kit.ibox('matte', faceColour, x, y, s, 0.06, signH + 0.1, signW + 0.1);
  return wallSign(kit, draw, x - wallSide * 0.04, y, s, signW, signH, ry);
}

function tubChair(kit, x, s, colour, ry, frame = 0x2c2f31, leg = 0x262727) {
  const P = (finish, c, lx, y, ls, ww, hh, dd, lr = 0) => propBox(kit, finish, c, x, s, ry, lx, y, ls, ww, hh, dd, lr);
  P('fabric', colour, 0, 0.44, 0, 0.82, 0.15, 0.8);
  P('fabric', colour, 0, 0.78, 0.33, 0.82, 0.62, 0.16);
  for (const side of [-1, 1]) {
    P('fabric', colour, side * 0.4, 0.6, 0, 0.14, 0.42, 0.8);
    P('satin', frame, side * 0.4, 0.82, 0, 0.15, 0.03, 0.82);
  }
  for (const lx of [-0.32, 0.32]) for (const ls of [-0.28, 0.28]) P('metal', leg, lx, 0.17, ls, 0.035, 0.34, 0.035);
  kit.solidAt(x, s, ry, 0.48, 0.48);
}

function bottle(kit, colour, x, y, s, height = 0.3, r = 0.038, finish = 'gloss') {
  kit.icyl(finish, colour, x, y + height * 0.36, s, r, height * 0.72);
  kit.icyl(finish, colour, x, y + height * 0.86, s, r * 0.42, height * 0.28);
  kit.icyl('metal', 0xd3b06a, x, y + height, s, r * 0.4, 0.025);
}

function productRow(kit, colours, x, y, sStart, count, step, width = 0.22, height = 0.26, depth = 0.22, axis = 's') {
  for (let i = 0; i < count; i++) {
    const c = colours[(i * 7 + Math.round(sStart * 5)) % colours.length];
    const t = 0.84 + (i % 3) * 0.06;
    if (axis === 's') {
      if (i % 4 === 3) kit.icyl('satin', c, x, y + height * t * 0.5, sStart + i * step, width * 0.42, height * t);
      else kit.ibox('satin', c, x, y + height * t * 0.5, sStart + i * step, depth * 0.86, height * t, width);
    } else {
      if (i % 4 === 3) kit.icyl('satin', c, sStart + i * step, y + height * t * 0.5, x, width * 0.42, height * t);
      else kit.ibox('satin', c, sStart + i * step, y + height * t * 0.5, x, width, height * t, depth * 0.86);
    }
  }
}

function glassChillerDoor(kit, S, x, y, s, w, h, facingZ = true) {
  // Thin glass pane and dark handle on the front (-s) face of a cabinet.
  kit.box(S.glass, x, y, s, w, h, 0.025);
  kit.ibox('metal', 0xbfc5c9, x + w / 2 - 0.08, y, s - 0.035, 0.028, h * 0.55, 0.035);
}

// ------------------------------------------------------------------ Novotel

function buildNovotel(spec, surfaces) {
  const base = baseRoom(spec, surfaces, { openingHalf: 1.6, glazed: true, frame: 0x252b30, ceiling: 0xe9e6df });
  const { kit: k, S, w, d, h } = base;
  const woodFloor = S['wood-floor'].clone();
  woodFloor.color.setHex(0xb4956b); woodFloor.roughness = 0.6;
  const navy = 0x1e3a5c, warm = 0xffe5b5, brass = 0xa98a55, pine = 0xc7a26c, charcoal = 0x2d3033;
  doormat(k, 'NOVOTEL', 'LONDON WEMBLEY · 5 OLYMPIC WAY', '#c7a26c', 2.6, 0.9);

  // Restaurant / bar timber floor zone, contrasting with the stone lobby.
  k.box(woodFloor, 4.88, 0.010, 6.65, 6.1, 0.012, 9.55);
  k.ibox('matte', brass, 1.83, 0.012, 6.65, 0.03, 0.012, 9.55);

  // Lobby rug with a quiet woven pattern.
  const rug = canvasTexture(512, 384, (g, cw, ch) => {
    g.fillStyle = '#535b60'; g.fillRect(0, 0, cw, ch);
    g.strokeStyle = '#8d989c'; g.lineWidth = 10; g.strokeRect(20, 20, cw - 40, ch - 40);
    for (let i = 0; i < 12; i++) {
      g.fillStyle = i % 2 ? '#5f696e' : '#6d787c';
      g.fillRect(44 + i * 36, 46, 16, ch - 92);
    }
  });
  k.decal(rug, -4.65, 3.15, 4.4, 3.45, 0.013, 0, { roughness: 0.99 });

  // ------------------------------------------------ lobby lounge
  sofa(k, -7.4, 3.15, 0x6d787c, Math.PI / 2, 2.15, 0x24272a);
  coffeeTable(k, -5.92, 3.15, 0.72, 1.16, 0, 0xd4d0c6, 0x292c2f, 0.41);
  tubChair(k, -5.92, 2.28, 0x89979a, 0, 0x2c2f31);
  tubChair(k, -5.92, 4.02, 0x89979a, Math.PI, 0x2c2f31);
  armchair(k, -4.48, 2.4, 0x3b5762, -0.5, 0x7e888d, 0x272a2c);
  armchair(k, -4.48, 3.92, 0x3b5762, Math.PI + 0.5, 0x7e888d, 0x272a2c);
  // Table styling.
  k.ibox('satin', 0x263b45, -5.92, 0.46, 2.96, 0.27, 0.04, 0.34, 0.16);
  k.ibox('satin', 0xd1c4aa, -5.88, 0.492, 2.95, 0.24, 0.034, 0.31, -0.1);
  k.icyl('satin', 0xe9e5db, -5.92, 0.49, 3.45, 0.045, 0.1);
  plant(k, -7.62, 1.28, 1.12, 0x33383b, [0x466d50, 0x557c58, 0x385c42]);
  plant(k, -1.65, 5.35, 0.78, 0x343a3d, [0x496f53, 0x5a815c, 0x3b5f44]);
  // The lobby's signature cluster of dangling bare bulbs.
  const bulbs = [
    [-6.25, 3.05, 3.2, 0.07], [-5.95, 2.7, 2.8, 0.06], [-5.5, 3.25, 3.5, 0.075],
    [-5.15, 2.9, 3.0, 0.065], [-6.45, 3.35, 2.65, 0.06], [-5.7, 3.6, 3.8, 0.07],
    [-6.0, 3.5, 3.25, 0.06], [-5.35, 3.62, 2.75, 0.06], [-5.72, 2.55, 3.55, 0.065],
    [-6.15, 2.55, 2.95, 0.06], [-4.95, 3.45, 3.15, 0.065]
  ];
  for (const [x, s, y, r] of bulbs) bulbPendant(k, x, s, h, y, 0xffdf9f, r, 0x26282b);
  k.lamp(0xffddb0, 8, 8.5, -5.7, 3.1, 3.2);

  // ------------------------------------------------ pine reception pods
  const podXs = [-5.38, -3.58, -1.78], podS = 7.96;
  podXs.forEach((x, i) => {
    k.ibox('satin', 0x26282a, x, 0.08, podS, 1.42, 0.16, 0.68);
    k.ibox('satin', pine, x, 0.53, podS, 1.36, 0.8, 0.62);
    for (let j = 0; j < 9; j++) {
      k.ibox('satin', j % 2 ? 0xbb9560 : 0xcaa673, x - 0.6 + j * 0.15, 0.54, podS - 0.325, 0.105, 0.74, 0.04);
    }
    k.ibox('satin', 0xe7e3da, x, 0.98, podS, 1.55, 0.06, 0.86);
    k.ibox('satin', 0x2e3236, x, 1.04, podS, 0.42, 0.05, 0.22);
    // A compact check-in screen facing the guest.
    k.ibox('satin', 0x2f3438, x, 1.09, podS + 0.02, 0.06, 0.12, 0.06);
    tvScreen(k, x, 1.3, podS - 0.06, 0.5, 0.33, 0, (g, cw, ch) => {
      g.fillStyle = '#14222d'; g.fillRect(0, 0, cw, ch);
      g.fillStyle = '#1e3a5c'; g.fillRect(0, 0, cw, 64);
      fitText(g, 'NOVOTEL', cw / 2, 34, cw - 40, 34, '#ffffff', 800);
      fitText(g, i === 1 ? 'WELCOME' : i === 0 ? 'CHECK-IN' : 'CONCIERGE', cw / 2, 128, cw - 50, 42, '#f2eee5', 800);
      fitText(g, ['Arrivals · Key cards', 'Room ready alerts', 'Guest services'][i], cw / 2, 190, cw - 60, 24, '#b9d1e0', 600);
      g.fillStyle = '#233746'; g.fillRect(44, 240, cw - 88, 92);
      fitText(g, ['Reservations open', 'Welcome back', 'How can we help?'][i], cw / 2, 286, cw - 120, 26, '#f0c47e', 700);
    });
    k.ibox('satin', 0x191d20, x + 0.5, 1.04, podS - 0.12, 0.17, 0.055, 0.15);
    k.ibox('glow', 0x50cf87, x + 0.5, 1.075, podS - 0.16, 0.09, 0.012, 0.04);
    k.ibox('satin', 0xd5c29e, x - 0.46, 1.07, podS - 0.06, 0.24, 0.11, 0.19);
    k.icyl('satin', 0xd7d3c8, x - 0.16, 1.07, podS - 0.14, 0.035, 0.09);
  });
  k.solid(-3.58, 9.55, 3.52, 1.95);
  // Staff consoles and chairs behind the pods.
  for (const x of [-4.85, -2.95]) {
    k.ibox('fabric', 0x3d4347, x, 0.55, 9.3, 0.46, 0.09, 0.45);
    k.ibox('fabric', 0x3d4347, x, 0.84, 9.5, 0.44, 0.45, 0.08);
    k.icyl('metal', 0x3b4044, x, 0.28, 9.3, 0.035, 0.42);
    k.ibox('matte', 0x222528, x, 0.05, 9.3, 0.44, 0.07, 0.44);
  }
  for (const [x, s] of [[-6.2, 10.4], [-4.95, 10.4]]) {
    k.ibox('satin', 0x292e32, x, 0.42, s, 0.52, 0.84, 0.56);
    k.ibox('satin', 0xd9dbd8, x, 0.98, s, 0.42, 0.3, 0.44);
    k.ibox('glow', 0x80c7ff, x, 1.06, s - 0.23, 0.14, 0.05, 0.02);
  }

  // Brand wall behind reception.
  const brandS = 11.87;
  k.ibox('satin', 0x43464a, -3.75, 2.15, brandS, 8.3, 4.3, 0.2);
  for (let x = -7.8; x <= 0.35; x += 0.45) {
    k.ibox('satin', 0x36393d, x, 2.3, brandS - 0.115, 0.06, 3.9, 0.05);
  }
  const novotelBoard = canvasTexture(1024, 320, (g, cw, ch) => {
    g.fillStyle = '#202c3a'; g.fillRect(0, 0, cw, ch);
    g.fillStyle = '#1e3a5c'; g.fillRect(0, 0, cw, 14);
    fitText(g, 'NOVOTEL', cw / 2, 122, cw - 260, 124, '#f7f5ef', 800);
    fitText(g, 'LONDON WEMBLEY', cw / 2, 222, cw - 380, 40, '#bcd0e3', 700);
    g.fillStyle = '#c7a26c'; g.fillRect(cw / 2 - 90, 254, 180, 3);
    fitText(g, '5 OLYMPIC WAY · HA9 0NP', cw / 2, 292, cw - 320, 25, '#c7b9a3', 600);
  });
  k.sign(novotelBoard, -3.65, 2.92, brandS - 0.16, 4.6, 1.44);
  // Back console: key-card rack, printer, city guides.
  k.ibox('satin', 0x2b3034, -4.7, 0.5, 11.45, 5.4, 1.0, 0.5);
  k.ibox('satin', pine, -4.7, 1.03, 11.45, 5.5, 0.06, 0.56);
  for (let c = 0; c < 12; c++) for (let r = 0; r < 4; r++) {
    k.ibox('satin', (c + r) % 3 === 0 ? 0x3d5d7a : 0x2e3740, -7.0 + c * 0.32, 1.28 + r * 0.22, 11.65, 0.27, 0.18, 0.08);
    k.ibox('matte', 0xe7dfcd, -7.0 + c * 0.32, 1.29 + r * 0.22, 11.6, 0.12, 0.025, 0.012);
  }
  k.ibox('satin', 0xd6d8d6, -1.45, 1.26, 11.44, 0.75, 0.34, 0.46);
  k.ibox('matte', 0x1b1f22, -1.45, 1.3, 11.2, 0.5, 0.055, 0.05);
  k.ibox('glow', 0x62c4ff, -1.64, 1.4, 11.18, 0.13, 0.055, 0.02);
  k.solid(-3.7, 11.1, 4.1, 0.42);

  // Lifts on the left rear wall.
  k.ibox('satin', 0x34383c, -7.88, 1.48, 10.22, 0.16, 2.96, 2.96);
  liftBank(k, -7.74, 10.22, Math.PI / 2, 2, 0x3c83d6, 'LIFTS · ROOMS · MEETINGS');
  k.solid(-7.8, 10.22, 0.3, 1.52);

  // Left wall between the lounge and the lifts: a Wembley skyline print over
  // the sofa, and a console with a framed mirror and lamp.
  wallMountedSign(k, (g, cw, ch) => {
    g.fillStyle = '#e7e2d8'; g.fillRect(0, 0, cw, ch);
    const sky = g.createLinearGradient(0, 0, 0, ch);
    sky.addColorStop(0, '#dfe6ea'); sky.addColorStop(1, '#f1ede3');
    g.fillStyle = sky; g.fillRect(22, 22, cw - 44, ch - 44);
    g.strokeStyle = '#1e3a5c'; g.lineWidth = 18;
    g.beginPath(); g.moveTo(cw * 0.2, ch * 0.74); g.quadraticCurveTo(cw * 0.5, ch * 0.06, cw * 0.8, ch * 0.74); g.stroke();
    for (let i = 0; i < 9; i++) {
      g.fillStyle = i % 2 ? '#394149' : '#2b3036';
      g.fillRect(cw * 0.1 + i * cw * 0.09, ch * (0.64 + (i % 3) * 0.05), cw * 0.075, ch * 0.3);
    }
    g.fillStyle = '#c7a26c'; g.fillRect(cw * 0.43, ch * 0.68, cw * 0.14, ch * 0.18);
    fitText(g, 'WEMBLEY · LONDON', cw / 2, ch - 48, cw - 140, 30, '#22313a', 800);
  }, -1, w, d, 2.24, 3.15, 2.5, 1.35, 0x2b2f33);
  {
    const cs = 6.2, cy = 0.88;
    k.ibox('satin', 0x2c2a27, -7.78, 0.42, cs, 0.4, 0.84, 2.2);
    k.ibox('satin', 0xc7a26c, -7.78, cy, cs, 0.46, 0.05, 2.28);
    k.ibox('metal', 0xa98a55, -w / 2 + 0.05, 1.72, cs, 0.05, 1.32, 1.34);
    const mirror = canvasTexture(256, 256, (g, cw, ch) => {
      const grad = g.createLinearGradient(0, 0, cw, ch);
      grad.addColorStop(0, '#cfdbe1'); grad.addColorStop(0.45, '#e9eff2');
      grad.addColorStop(0.55, '#b9c8d0'); grad.addColorStop(1, '#d9e4e9');
      g.fillStyle = grad; g.fillRect(0, 0, cw, ch);
      g.fillStyle = 'rgba(255,255,255,.35)';
      g.beginPath(); g.moveTo(46, 0); g.lineTo(112, 0); g.lineTo(26, ch); g.lineTo(0, ch); g.lineTo(0, 110); g.closePath(); g.fill();
      g.fillStyle = '#c7a26c'; g.fillRect(0, 0, cw, 10);
    });
    k.sign(mirror, -w / 2 + 0.085, 1.72, cs, 1.16, 1.14, Math.PI / 2);
    k.ibox('satin', 0x2a2b2c, -7.72, 1.02, cs + 0.72, 0.2, 0.24, 0.2);
    k.icone('glow', 0xffe0ad, -7.72, 1.24, cs + 0.72, 0.16, 0.2);
    plant(k, -7.72, cs - 0.72, 0.48, 0x33383b, [0x466d50, 0x557c58]);
    k.solid(-7.78, cs, 0.3, 1.15);
  }

  // -------------------------------------------- Elements restaurant & bar
  const leather = 0x664835, maroon = 0x703a32;
  // Leather banquette along the right wall.
  k.ibox('satin', 0x3a2d25, 7.68, 0.23, 4.05, 0.6, 0.46, 4.45);
  k.ibox('fabric', leather, 7.52, 0.52, 4.05, 0.72, 0.16, 4.45);
  k.ibox('fabric', leather, 7.87, 0.91, 4.05, 0.2, 0.84, 4.45);
  for (let s = 2.05; s <= 6.1; s += 0.56) k.ibox('satin', 0x4d382b, 7.76, 0.92, s, 0.025, 0.74, 0.04);
  k.ibox('satin', 0x2f231d, 7.86, 1.35, 4.05, 0.24, 0.06, 4.5);
  k.solid(7.56, 4.05, 0.46, 2.25);
  for (const s of [2.62, 4.05, 5.48]) {
    roundTable(k, 6.5, s, 0.46, 0.74, 0xd8d4cb, 0x282b2e);
    // Place settings: two plates, glasses, cutlery, candle.
    for (const dx of [-0.24, 0.24]) {
      k.icyl('satin', 0xf0ede5, 6.5 + dx, 0.785, s, 0.115, 0.018);
      k.icyl('satin', 0xf4f1ea, 6.5 + dx, 0.8, s, 0.075, 0.012);
      k.ibox('metal', 0xc8cccf, 6.5 + dx - 0.15, 0.775, s - 0.05, 0.014, 0.008, 0.16, 0.16);
      k.ibox('gloss', 0xb7d1d9, 6.5 + dx * 0.72, 0.87, s - 0.23, 0.055, 0.12, 0.055);
    }
    k.ibox('glow', 0xffd28c, 6.5, 0.82, s, 0.07, 0.11, 0.07);
    tubChair(k, 5.5, s, 0x2f6f73, Math.PI / 2, 0x22272a);
  }
  // High communal table with white stools along both sides.
  {
    const x = 2.95, s = 3.92;
    k.ibox('satin', 0x9f7f54, x, 1.05, s, 0.82, 0.065, 4.5);
    k.ibox('satin', 0x262a2d, x, 0.52, s, 0.16, 1.0, 4.0);
    for (const ds of [-1.9, 1.9]) k.ibox('satin', 0x262a2d, x, 0.1, s + ds, 0.52, 0.16, 0.16);
    for (const ss of [2.35, 3.92, 5.49]) {
      for (const side of [-1, 1]) {
        stool(k, x + side * 0.78, ss, 0xefede7, 0.76, 0xd9d6cf, 0.18);
      }
      k.ibox('glow', 0xffd08a, x, 1.1, ss, 0.07, 0.1, 0.07);
      k.ibox('satin', 0x26333c, x, 1.095, ss + 0.38, 0.24, 0.035, 0.32, 0.12);
    }
    k.solid(x, s, 1.0, 2.3);
  }
  // Elements bar at the rear right.
  {
    const bx = 5.02, bs = 9.58;
    k.ibox('satin', 0x2a2522, bx, 0.55, bs, 5.6, 1.1, 0.7);
    k.ibox('satin', 0xd9d5cc, bx, 1.13, bs, 5.82, 0.07, 0.92);
    for (let i = 0; i < 28; i++) {
      k.ibox('satin', i % 5 === 0 ? 0xb08a58 : 0x987447, bx - 2.6 + i * 0.19, 0.56, bs - 0.36, 0.11, 0.94, 0.045);
    }
    k.ibox('glow', 0xffc881, bx, 0.12, bs - 0.37, 5.3, 0.025, 0.035);
    k.irod('metal', brass, bx - 2.7, 0.22, bs - 0.55, bx + 2.7, 0.22, bs - 0.55, 0.028);
    // Beer taps, coffee machine, POS, glassware and bottles.
    for (let i = 0; i < 4; i++) {
      const x = 6.0 + i * 0.28;
      k.icyl('metal', 0xc2c8cc, x, 1.29, bs - 0.12, 0.035, 0.28);
      k.ibox('satin', 0x23272a, x, 1.47, bs - 0.12, 0.07, 0.12, 0.15, 0.25);
      k.ibox('satin', 0x1b1e21, x, 1.2, bs - 0.02, 0.18, 0.04, 0.26);
    }
    k.ibox('satin', 0x24292c, 3.2, 1.35, bs - 0.1, 0.5, 0.44, 0.4);
    k.ibox('glow', 0xffbd6a, 3.2, 1.24, bs - 0.32, 0.26, 0.05, 0.02);
    k.ibox('satin', 0x1d2023, 4.05, 1.3, bs - 0.05, 0.44, 0.34, 0.08, 0.2);
    k.ibox('glow', 0x8ac7ee, 4.05, 1.3, bs - 0.1, 0.36, 0.26, 0.02, 0.2);
    for (let i = 0; i < 6; i++) {
      k.icyl('gloss', [0x2f5f4b, 0x7b3a2d, 0x3b5675, 0xc59a4f, 0x456052, 0x8f5a3d][i], 2.55 + (i % 2) * 0.14, 1.34 + Math.floor(i / 2) * 0.01, bs - 0.12 - Math.floor(i / 2) * 0.14, 0.04, 0.3);
    }
    k.solid(bx, 9.18, 3.0, 1.15);
    // Bar stools.
    for (const x of [2.85, 4.1, 5.35, 6.6, 7.35]) {
      stool(k, x, 8.72, 0x254a5a, 0.78, 0xa58a5d, 0.17);
    }
    // Back bar on the rear wall.
    const backS = 11.72;
    k.ibox('satin', 0x2e2b29, bx, 0.46, backS, 5.7, 0.92, 0.6);
    k.ibox('satin', 0xd2a16e, bx, 0.95, backS, 5.76, 0.055, 0.64);
    k.ibox('satin', 0x3e4245, bx, 1.82, backS + 0.12, 5.5, 1.72, 0.12);
    k.ibox('glow', 0xffd79f, bx, 2.12, backS + 0.04, 5.2, 1.38, 0.03);
    for (let level = 0; level < 3; level++) {
      const y = 1.26 + level * 0.46;
      k.ibox('satin', 0x2a2521, bx, y, backS - 0.1, 5.4, 0.045, 0.32);
      k.ibox('glow', 0xffcf8e, bx, y - 0.04, backS - 0.08, 5.25, 0.02, 0.04);
      for (let i = 0; i < 21; i++) {
        bottle(k, [0x315b45, 0x7a3b2c, 0x365777, 0xc4954c, 0x3e6451, 0x64402d][(i + level * 2) % 6],
          bx - 2.5 + i * 0.25, y + 0.022, backS - 0.13, 0.32, 0.036);
      }
    }
    // Hanging stemware overhead.
    k.ibox('metal', 0xc1c7cb, bx, 2.42, 11.2, 4.8, 0.04, 0.04);
    for (let i = 0; i < 12; i++) {
      k.icone('gloss', 0xd8e7ec, bx - 2.2 + i * 0.4, 2.27, 11.2, 0.055, 0.16, Math.PI);
    }
    k.solid(bx, 11.75, 2.95, 0.3);
    const elements = canvasTexture(1024, 256, (g, cw, ch) => {
      g.fillStyle = '#232b31'; g.fillRect(0, 0, cw, ch);
      g.fillStyle = '#c7a26c'; g.fillRect(0, 0, cw, 10);
      fitText(g, 'ELEMENTS', cw / 2, 104, cw - 360, 94, '#f4f2ec', 800);
      fitText(g, 'RESTAURANT & BAR', cw / 2, 178, cw - 300, 35, '#d9b680', 700);
      fitText(g, 'Breakfast · Lunch · Dinner · Drinks', cw / 2, 224, cw - 230, 23, '#a9bccb', 600);
    });
    k.sign(elements, bx, 3.06, 11.42, 4.2, 1.05);
    // Hanging brasserie pendants: warm cone shades over the bar counter.
    for (const x of [3.0, 4.0, 5.0, 6.0, 7.0]) {
      k.ibox('matte', 0x2b2b2b, x, 3.12, bs, 0.02, 2.0, 0.02);
      k.icone('matte', 0x3c3a35, x, 2.1, bs, 0.16, 0.22);
      k.icyl('glow', 0xffd28e, x, 2.0, bs, 0.11, 0.025);
    }
  }
  // A menu lectern by the restaurant entrance.
  {
    const x = 1.98, s = 1.48;
    k.ibox('satin', 0x2b2622, x, 0.55, s, 0.48, 1.1, 0.14, -0.2);
    k.ibox('satin', 0xd7d2c7, x, 1.12, s, 0.42, 0.03, 0.32, -0.2);
    k.ibox('matte', 0x202e38, x, 1.24, s - 0.01, 0.32, 0.2, 0.02, -0.2);
    k.solid(x, s, 0.3, 0.26);
  }
  // Right wall wine list / menu panel near the bar aisle.
  wallMountedSign(k, (g, cw, ch) => {
    g.fillStyle = '#e6dfd1'; g.fillRect(0, 0, cw, ch);
    g.fillStyle = '#22313a'; g.fillRect(0, 0, cw, 96);
    fitText(g, 'ELEMENTS', cw / 2, 48, cw - 60, 52, '#f4f1e8', 800);
    fitText(g, 'WINE · COCKTAILS · ALL-DAY DINING', cw / 2, 138, cw - 50, 26, '#3b4d58', 800);
    for (let i = 0; i < 8; i++) {
      g.fillStyle = i % 2 ? '#cfc3ad' : '#dcd3c2'; g.fillRect(26, 180 + i * 38, cw - 52, 24);
      g.fillStyle = '#56616a'; g.fillRect(38, 188 + i * 38, 150, 8); g.fillRect(cw - 96, 188 + i * 38, 50, 8);
    }
  }, 1, w, d, 2.0, 7.0, 1.15, 1.7, 0x23272b);

  // Front right interior planter and a luggage trolley cue by reception.
  plant(k, 7.4, 1.35, 1.0, 0x313639, [0x466c50, 0x577e59, 0x385c42]);
  k.ibox('satin', 0x9c7a4e, 0.55, 0.42, 6.5, 0.8, 0.08, 0.56);
  k.ibox('satin', 0x24282b, 0.55, 0.72, 6.78, 0.08, 1.42, 0.08);
  k.ibox('satin', 0x24282b, 0.55, 1.42, 6.72, 0.72, 0.06, 0.06);
  k.icyl('matte', 0x1d2022, 0.22, 0.085, 6.5, 0.075, 0.06, 0, 0, Math.PI / 2);
  k.icyl('matte', 0x1d2022, 0.88, 0.085, 6.5, 0.075, 0.06, 0, 0, Math.PI / 2);
  for (let i = 0; i < 3; i++) {
    k.ibox('satin', [0x283f52, 0x6d5a49, 0x3f4a51][i], 0.55, 0.55 + i * 0.25, 6.5 - i * 0.02, 0.62 - i * 0.06, 0.24, 0.4 - i * 0.03);
  }
  k.solid(0.55, 6.55, 0.5, 0.4);

  // Ceiling treatment: linear lights, vents, a bulkhead over reception.
  for (const s of [2.0, 5.4, 7.4, 10.6]) {
    ceilingLight(k, -4.4, s, h - 0.08, 2.2, 0.3, 0xfff1dc);
    ceilingLight(k, 4.3, s, h - 0.08, 2.4, 0.3, 0xfff1dc);
  }
  k.ibox('satin', 0x3a3e42, -3.7, h - 0.1, 7.7, 8.6, 0.16, 0.42);
  for (const [x, s] of [[-6.6, 6.2], [-1.0, 6.2], [3.0, 7.2], [6.9, 7.2], [0.0, 10.3], [-7.0, 10.3]]) {
    k.ibox('matte', 0x9aa0a3, x, h - 0.04, s, 0.8, 0.08, 0.8);
  }
  // Individual wall spot accents on the brand wall.
  for (const x of [-6.4, -4.5, -2.6, -0.7]) {
    k.ibox('matte', 0x1c1f22, x, h - 0.28, 11.5, 0.16, 0.18, 0.16);
    k.icone('glow', 0xffd593, x, h - 0.4, 11.38, 0.06, 0.09);
  }
  k.lamp(0xffe5c2, 8, 12, 4.8, 3.35, 8.3);
  k.lamp(0xffe5c2, 7, 10, 4.4, 3.0, 3.2);

  return finishRoom(base);
}

// ------------------------------------------------------------------ Butlers

function buildButlers(spec, surfaces) {
  const base = baseRoom(spec, surfaces, { openingHalf: 1.2, glazed: true, frame: 0x1d3029, ceiling: 0xebe7dc });
  const { kit: k, S, w, d, h } = base;
  const green = 0x1d3029, green2 = 0x274237, brass = 0xb59a63, oak = 0xc4a16d, cream = 0xeee8dc, warm = 0xffe2b0;
  doormat(k, 'BUTLERS', 'FINE FOODS & PROVISIONS', '#b59a63', 2.2, 0.8);

  // Wall panelling: deep green lower field with oak / brass trims.
  k.ibox('satin', green, 0, 2.98, d - 0.05, w - 0.3, 0.44, 0.08);
  for (const side of [-1, 1]) {
    const x = side * (w / 2 - 0.035);
    k.ibox('satin', green2, x, 1.25, d / 2, 0.06, 1.55, d - 0.2);
    k.ibox('matte', brass, x - side * 0.02, 2.06, d / 2, 0.045, 0.045, d - 0.2);
    k.ibox('satin', oak, x - side * 0.02, 0.16, d / 2, 0.055, 0.14, d - 0.2);
  }

  // ------------------------------------------- wall of chilled multidecks
  const chillerX = [-3.72, -1.86, 0, 1.86, 3.72];
  chillerX.forEach((x, index) => {
    k.ibox('satin', 0x1f2b27, x, 1.05, 7.95, 1.78, 2.1, 0.72);
    k.ibox('satin', 0x2d3934, x, 0.09, 7.66, 1.72, 0.18, 0.08);
    k.ibox('glow', 0xdff3e8, x, 1.08, 7.56, 1.5, 1.56, 0.025);
    k.box(S.glass, x, 1.08, 7.52, 1.58, 1.66, 0.025);
    k.ibox('satin', 0x1d2a25, x, 2.02, 7.54, 1.74, 0.2, 0.06);
    k.ibox('glow', 0xfff0cf, x, 1.9, 7.5, 1.56, 0.045, 0.03);
    for (let level = 0; level < 4; level++) {
      const y = 0.38 + level * 0.38;
      k.ibox('satin', 0xb8c0bd, x, y + 0.02, 7.58, 1.52, 0.025, 0.18);
      const palette = index % 2 === 0
        ? [0xe9e2d2, 0xd6d9dc, 0xd4b375, 0x69805f, 0xbc4b3d]
        : [0x2e6b4d, 0x7a3b2c, 0x37607d, 0xd2a343, 0xe5d8bd, 0x8d5a42];
      for (let i = 0; i < 6; i++) {
        const px = x - 0.62 + i * 0.25;
        if ((level + i + index) % 4 === 1) bottle(k, palette[(i + level) % palette.length], px, y + 0.035, 7.59, 0.28, 0.035);
        else k.ibox('satin', palette[(i + level) % palette.length], px, y + 0.16, 7.59, 0.19, 0.26, 0.15);
      }
    }
    k.ibox('metal', 0xc5cace, x + 0.65, 1.1, 7.48, 0.03, 0.56, 0.03);
  });
  k.solid(0, 8.02, 4.76, 0.55);
  wallSign(k, (g, cw, ch) => {
    g.fillStyle = '#1b2b25'; g.fillRect(0, 0, cw, ch);
    g.fillStyle = '#b59a63'; g.fillRect(0, 0, cw, 8);
    fitText(g, 'CHILLED · DAIRY · DRINKS · READY TO EAT', cw / 2, ch * 0.45, cw - 40, 32, '#f0e8d8', 800);
    fitText(g, 'Locally sourced where possible', cw / 2, ch * 0.76, cw - 100, 20, '#c4b189', 600);
  }, 0, 2.32, 8.38 - 0.0, 6.2, 0.34, 0);

  // ------------------------------------------- deli / coffee counter (left)
  const cx = -4.34, cs = 5.0, clen = 3.6;
  k.ibox('satin', green, cx, 0.5, cs, 0.72, 0.94, clen);
  k.ibox('satin', 0x181c1a, cx, 0.08, cs, 0.64, 0.16, clen - 0.08);
  k.ibox('satin', 0xf0ede5, cx, 1.0, cs, 0.9, 0.065, clen + 0.1);
  for (let i = 0; i < 16; i++) {
    k.ibox('satin', i % 4 === 0 ? brass : 0x3d5a4e, cx + 0.37, 0.52, cs - 1.7 + i * 0.226, 0.035, 0.78, 0.09);
  }
  k.ibox('glow', warm, cx + 0.37, 0.135, cs, 0.025, 0.03, clen - 0.24);
  // Deli display case: artisan cheeses, charcuterie, olives.
  {
    const x = -4.26, s = 4.26, len = 1.42;
    k.ibox('satin', 0x242b28, x, 1.07, s, 0.58, 0.07, len);
    for (const ds of [-len / 2, len / 2]) {
      k.ibox('satin', 0x242b28, x, 1.36, s + ds, 0.58, 0.52, 0.035);
      k.ibox('metal', 0xc0c6c8, x + 0.3, 1.36, s + ds, 0.03, 0.52, 0.035);
    }
    k.box(S.glass, x, 1.36, s, 0.025, 0.48, len);
    k.box(S.glass, x + 0.29, 1.36, s, 0.025, 0.48, len);
    k.box(S.glass, x, 1.62, s, 0.58, 0.025, len);
    // Cheeses, cured meats and bowls.
    for (let i = 0; i < 4; i++) {
      const ss = s - len / 2 + 0.22 + i * 0.34;
      k.icyl('satin', [0xe2c27c, 0xd4a855, 0xf0e3c4, 0xcfb06d][i], x - 0.04, 1.15, ss, 0.105, 0.075);
      k.icyl('satin', [0x9a3f36, 0xbb6252, 0x7f3d33, 0xa14c40][i], x + 0.09, 1.15, ss + 0.03, 0.045, 0.16, 0, 0, Math.PI / 2);
    }
    for (let i = 0; i < 3; i++) {
      k.iball('satin', [0x4b6a3b, 0x613c40, 0x4c5a2f][i], x + 0.05, 1.19, s - 0.42 + i * 0.2, 0.14, 0.09, 0.14);
    }
    k.ibox('glow', 0xffefd2, x - 0.05, 1.6, s, 0.14, 0.02, len - 0.2);
    // Small hand-written slate on the case.
    wallSign(k, (g, cw, ch) => {
      g.fillStyle = '#1e2723'; g.fillRect(0, 0, cw, ch);
      fitText(g, 'TODAY AT THE DELI', cw / 2, 54, cw - 40, 30, '#f0e7d4', 800);
      fitText(g, 'Cheese · Charcuterie · Olives', cw / 2, 112, cw - 30, 25, '#d9bd85', 700);
      fitText(g, 'Freshly made sandwiches', cw / 2, 162, cw - 40, 25, '#f0e7d4', 600);
    }, x + 0.315, 1.36, s, 0.2, 1.1, Math.PI / 2);
  }
  // Espresso machine, grinder, cups and pastry case.
  k.ibox('satin', 0x303635, -4.34, 1.23, 5.52, 0.46, 0.4, 0.5);
  k.ibox('glow', 0xffc978, -4.08, 1.16, 5.52, 0.02, 0.12, 0.3);
  k.ibox('metal', 0xc3c8ca, -4.32, 1.06, 5.52, 0.3, 0.035, 0.36);
  k.icyl('satin', 0x1d2021, -4.4, 1.12, 5.6, 0.08, 0.13);
  for (let i = 0; i < 5; i++) k.icyl('satin', 0xf0ede5, -4.48 + i * 0.04, 1.08, 5.22, 0.04, 0.085);
  k.ibox('satin', 0x2e3332, -4.34, 1.3, 6.16, 0.42, 0.54, 0.24);
  k.ibox('glow', 0xffcb83, -4.34, 1.34, 6.1, 0.3, 0.06, 0.06);
  k.ibox('satin', 0xd7c9ad, -4.33, 1.06, 6.16, 0.36, 0.04, 0.32);
  for (let i = 0; i < 4; i++) k.iball('satin', i % 2 ? 0xd5a45d : 0xe2b877, -4.4 + (i % 2) * 0.13, 1.12, 6.07 + Math.floor(i / 2) * 0.14, 0.11, 0.08, 0.17, 0.3);
  // Pastry display case.
  {
    const x = -4.27, s = 6.47, len = 0.72;
    k.ibox('satin', 0x252c29, x, 1.07, s, 0.54, 0.07, len);
    k.box(S.glass, x, 1.36, s, 0.54, 0.48, 0.025);
    k.box(S.glass, x + 0.27, 1.36, s, 0.025, 0.48, len);
    k.ibox('satin', 0x252c29, x, 1.6, s, 0.56, 0.04, len + 0.02);
    for (let i = 0; i < 3; i++) {
      k.iball('satin', [0xc58a4a, 0x8c5433, 0xdcb26e][i], x, 1.14 + (i % 2) * 0.16, s - 0.2 + i * 0.2, 0.24, 0.12, 0.14);
    }
  }
  k.solid(-4.32, 5.0, 0.5, 1.88);
  // Menu / blackboards above the deli on the wall.
  wallMountedSign(k, (g, cw, ch) => {
    g.fillStyle = '#1b2420'; g.fillRect(0, 0, cw, ch);
    g.strokeStyle = '#b59a63'; g.lineWidth = 8; g.strokeRect(8, 8, cw - 16, ch - 16);
    fitText(g, 'BUTLERS DELI', cw / 2, 72, cw - 60, 54, '#f2e9d5', 800);
    fitText(g, 'COFFEE & ESPRESSO', cw / 2, 142, cw - 60, 34, '#e2bd79', 800);
    ['Flat white', 'Latte', 'Cappuccino', 'Espresso', 'Fresh pastries'].forEach((line, i) =>
      fitText(g, line, 64, 200 + i * 48, cw - 128, 28, '#f0eadc', 600));
    fitText(g, 'Eat in · Take away', cw / 2, ch - 46, cw - 90, 26, '#c6b28a', 700);
  }, -1, w, d, 2.42, 5.15, 2.2, 1.1, 0x1b2420);
  // Shelves of jars above the deli (on the wall).
  for (let i = 0; i < 3; i++) {
    k.ibox('satin', oak, -4.7, 1.5 + i * 0.3, 6.9, 0.18, 0.035, 1.5);
  }
  for (let i = 0; i < 12; i++) {
    k.icyl('gloss', [0x5e6f3e, 0xb06a34, 0xd9c08d, 0x8b3a35][i % 4], -4.64, 1.6 + Math.floor(i / 4) * 0.3, 6.28 + (i % 4) * 0.35, 0.045, 0.17);
  }

  // ------------------------------------------- centre gondolas
  function gondola(x, sMid, label, palette, endTitle, endColour) {
    k.ibox('satin', 0x272a28, x, 0.1, sMid, 0.9, 0.2, 3.35);
    k.ibox('satin', 0x3d5b4f, x, 0.88, sMid, 0.12, 1.5, 3.24);
    k.ibox('satin', oak, x, 1.66, sMid, 0.22, 0.08, 3.4);
    for (let level = 0; level < 4; level++) {
      const y = 0.36 + level * 0.38;
      k.ibox('satin', oak, x, y, sMid, 1.06, 0.045, 3.26);
      k.ibox('satin', 0xe7dcc4, x, y + 0.035, sMid, 1.08, 0.022, 0.05);
      for (const side of [-1, 1]) {
        for (let i = 0; i < 8; i++) {
          const ss = sMid - 1.4 + i * 0.4;
          const c = palette[(i + level * 2 + (side > 0 ? 1 : 0)) % palette.length];
          if ((i + level) % 5 === 4) bottle(k, c, x + side * 0.46, y + 0.055, ss, 0.28, 0.036);
          else k.ibox(side > 0 ? 'satin' : 'matte', c, x + side * 0.46, y + 0.185, ss, 0.22, 0.27, 0.3);
        }
        k.ibox('matte', 0xe3d4b5, x + side * 0.542, 0.55, sMid, 0.014, 0.028, 3.18);
      }
    }
    // Endcap facing the entrance.
    const endS = sMid - 1.72;
    k.ibox('satin', 0x2a2d2b, x, 0.2, endS + 0.08, 0.94, 0.4, 0.26);
    k.ibox('satin', 0x4d6d5e, x, 0.62, endS + 0.08, 0.86, 0.5, 0.2);
    k.ibox('satin', 0xc8a36a, x, 0.9, endS + 0.04, 0.92, 0.045, 0.28);
    for (let i = 0; i < 4; i++) bottle(k, palette[i % palette.length], x - 0.3 + i * 0.2, 0.92, endS + 0.02, 0.28, 0.04);
    wallSign(k, (g, cw, ch) => {
      g.fillStyle = '#1f332b'; g.fillRect(0, 0, cw, ch);
      g.fillStyle = '#b59a63'; g.fillRect(0, 0, cw, 6);
      fitText(g, endTitle, cw / 2, ch * 0.42, cw - 26, 28, endColour, 800);
      fitText(g, 'THIS WEEK AT BUTLERS', cw / 2, ch * 0.73, cw - 50, 16, '#d9c6a1', 700);
    }, x, 1.12, endS - 0.07, 0.8, 0.32, Math.PI);
    k.solid(x, sMid, 0.58, 1.74);
  }
  gondola(-2.08, 4.9, 'WINE & PANTRY', [0x9b3f38, 0xcaa85c, 0x486a4d, 0x7a4b2e, 0xd5c6a5, 0x35586a], 'WINE & PANTRY', '#f0d69f');
  gondola(2.08, 4.9, 'CRISPS & TREATS', [0xd99a30, 0xc9432f, 0x5b8c4f, 0x2f6f9b, 0xe6d7b8, 0x8c4c6f], 'SNACKS & TREATS', '#f0d69f');

  // ------------------------------------------- checkout counter (right front)
  const tillX = 4.18, tillS = 2.3;
  k.ibox('satin', green, tillX, 0.5, tillS, 0.74, 0.94, 1.95);
  k.ibox('satin', 0x181c1a, tillX, 0.08, tillS, 0.66, 0.16, 1.86);
  k.ibox('satin', 0xf0ede5, tillX - 0.04, 1.0, tillS, 0.94, 0.065, 2.08);
  for (let i = 0; i < 9; i++) k.ibox('satin', i % 4 === 0 ? brass : 0x365247, tillX + 0.38, 0.52, tillS - 0.84 + i * 0.21, 0.035, 0.78, 0.08);
  k.ibox('glow', warm, tillX + 0.38, 0.14, tillS, 0.02, 0.03, 1.86);
  // Till, card reader, bags and basket stack.
  k.ibox('satin', 0x22272a, tillX + 0.08, 1.18, tillS + 0.48, 0.08, 0.34, 0.44, 0.15);
  k.ibox('glow', 0x7fc3ef, tillX + 0.03, 1.18, tillS + 0.48, 0.012, 0.26, 0.36, 0.15);
  k.ibox('satin', 0x2a3033, tillX - 0.18, 1.09, tillS + 0.1, 0.18, 0.07, 0.14);
  k.ibox('glow', 0x5ad18b, tillX - 0.18, 1.13, tillS + 0.05, 0.1, 0.012, 0.04);
  for (let i = 0; i < 3; i++) k.ibox('matte', 0xcdb98c, tillX - 0.08, 1.055 + i * 0.012, tillS - 0.35, 0.34, 0.022, 0.42);
  k.ibox('satin', 0x3f7559, tillX - 0.2, 1.1, tillS - 0.75, 0.42, 0.03, 0.42);
  bottle(k, 0x3b6b4d, tillX, 1.03, tillS + 0.88, 0.28, 0.04);
  k.solid(tillX, tillS, 0.52, 1.1);
  wallMountedSign(k, (g, cw, ch) => {
    g.fillStyle = '#1f332b'; g.fillRect(0, 0, cw, ch);
    fitText(g, 'TILL · CARDS & CONTACTLESS', cw / 2, ch * 0.42, cw - 36, 26, '#f1e9d9', 800);
    fitText(g, 'Thank you for shopping locally', cw / 2, ch * 0.74, cw - 80, 18, '#c8b48c', 600);
  }, 1, w, d, 2.34, tillS, 1.75, 0.3, 0x1f332b);

  // ------------------------------------------- produce stand (left front)
  {
    const x = -3.48, s = 1.56;
    k.ibox('satin', 0x3a2f25, x, 0.25, s, 2.0, 0.5, 0.94);
    k.ibox('satin', oak, x, 0.53, s, 2.08, 0.07, 1.02);
    k.ibox('satin', oak, x, 0.82, s + 0.38, 2.04, 0.06, 0.24, 0);
    for (let i = 0; i < 4; i++) {
      const bx = x - 0.75 + i * 0.5;
      k.ibox('satin', 0x7c6243, bx, 0.69, s - 0.14, 0.44, 0.24, 0.55);
      k.ibox('satin', 0x6d553a, bx, 0.69, s + 0.38, 0.44, 0.24, 0.2);
      produce(k, bx, 0.83, s - 0.16, i, 1.08);
      produce(k, bx, 0.83, s + 0.38, i + 2, 0.88);
      k.ibox('matte', 0xefe5cc, bx, 0.6, s - 0.46, 0.34, 0.1, 0.025);
      k.ibox('matte', 0xb54a38, bx, 0.6, s - 0.475, 0.24, 0.04, 0.012);
    }
    k.solid(x, s + 0.05, 1.1, 0.62);
    wallMountedSign(k, (g, cw, ch) => {
      g.fillStyle = '#f0e8d5'; g.fillRect(0, 0, cw, ch);
      g.fillStyle = '#2a5a45'; g.fillRect(0, 0, cw, 12);
      fitText(g, 'FRESH PRODUCE', cw / 2, ch * 0.46, cw - 34, 34, '#213d32', 800);
    }, -1, w, d, 2.26, 1.7, 1.7, 0.38, 0x2a5a45);
  }

  // ------------------------------------------- wine wall (right rear)
  {
    const x = 4.56, s = 5.32, len = 2.2;
    k.ibox('satin', 0x2a2c2b, x + 0.12, 1.13, s, 0.36, 2.22, len);
    k.ibox('satin', oak, x - 0.02, 0.1, s, 0.5, 0.2, len + 0.04);
    for (let lvl = 0; lvl < 5; lvl++) {
      const y = 0.36 + lvl * 0.42;
      k.ibox('satin', oak, x - 0.05, y, s, 0.36, 0.035, len - 0.08);
      for (let i = 0; i < 9; i++) {
        const c = [0x2f5a43, 0x7a3a2d, 0x385a76, 0xcaa557, 0x4a3a4c][(i + lvl) % 5];
        if (lvl % 2 === 0) k.icyl('gloss', c, x - 0.1, y + 0.18, s - 0.94 + i * 0.235, 0.055, 0.3, 0, 0, Math.PI / 2);
        else bottle(k, c, x - 0.02, y + 0.02, s - 0.9 + i * 0.225, 0.31, 0.037);
        // The horizontal bottles sit on their sides with necks pointing left.
        if (lvl % 2 === 0) k.icyl('gloss', c, x - 0.28, y + 0.18, s - 0.94 + i * 0.235, 0.024, 0.12, 0, 0, Math.PI / 2);
      }
    }
    k.solid(x, s, 0.34, 1.14);
    wallMountedSign(k, (g, cw, ch) => {
      g.fillStyle = '#1f332b'; g.fillRect(0, 0, cw, ch);
      fitText(g, 'WINE · SPIRITS · ALES', cw / 2, ch * 0.45, cw - 36, 34, '#f1e9d9', 800);
    }, 1, w, d, 2.46, s, 1.95, 0.34, 0x1f332b);
  }
  // A tall indoor plant by the window and a free-standing flower bucket.
  plant(k, 4.22, 6.42, 0.88, 0x303632, [0x4a7451, 0x5b865b, 0x3c6144]);
  // Pendant lamps down the aisle.
  for (const [x, s] of [[0, 2.4], [0, 4.4], [0, 6.4], [-3.7, 4.4], [2.9, 4.2]]) {
    k.ibox('matte', 0x1c201e, x, (h + 2.65) / 2, s, 0.02, Math.max(0.1, h - 2.65), 0.02);
    k.icone('matte', 0x274237, x, 2.6, s, 0.18, 0.22);
    k.icyl('glow', warm, x, 2.48, s, 0.13, 0.025);
  }
  for (const s of [1.8, 4.2, 6.6]) ceilingLight(k, 0, s, h - 0.07, 1.8, 0.24, 0xfff1dc);
  for (const [x, s] of [[-2.8, 2.9], [2.6, 7.1], [-3.7, 0.9], [3.4, 0.9]]) {
    k.ibox('matte', 0x8f9697, x, h - 0.04, s, 0.7, 0.08, 0.7);
  }
  // Small interior sign over the door side warning of the step.
  wallSign(k, (g, cw, ch) => {
    g.fillStyle = '#1d3029'; g.fillRect(0, 0, cw, ch);
    g.fillStyle = '#b59a63'; g.fillRect(0, 0, cw, 8);
    fitText(g, 'BUTLERS', cw * 0.32, ch * 0.45, cw * 0.5, 62, '#f0e6cf', 800);
    fitText(g, 'FINE FOODS & PROVISIONS', cw * 0.72, ch * 0.47, cw * 0.48, 30, '#d9c9a3', 700);
  }, 0, 2.96, 8.38, 5.4, 0.46, 0);
  k.lamp(0xffe1b6, 8, 9, -2.8, 2.7, 4.8);
  k.lamp(0xffe5be, 7, 8, 2.6, 2.7, 3.0);

  return finishRoom(base);
}

// ------------------------------------------------------------ Sainsbury's

function buildSainsburys(spec, surfaces) {
  const base = baseRoom(spec, surfaces, { openingHalf: 1.4, glazed: true, frame: 0x242a2d, ceiling: 0xf0eee8 });
  const { kit: k, S, w, d, h } = base;
  const orange = 0xf06c00, orangeDark = 0xc85500, cream = 0xf3f1ea, navy = 0x26323b;
  doormat(k, "Sainsbury's", 'LOCAL · WEMBLEY CIVIC CENTRE', '#f06c00', 2.6, 0.86);
  // Signature colour band along the upper walls.
  for (const side of [-1, 1]) {
    k.ibox('satin', orange, side * (w / 2 - 0.035), 2.62, d / 2, 0.055, 0.42, d - 0.3);
    k.ibox('satin', cream, side * (w / 2 - 0.03), 0.1, d / 2, 0.05, 0.2, d - 0.2);
  }
  k.ibox('satin', orange, 0, 2.62, d - 0.04, w - 0.4, 0.42, 0.06);

  // ------------------------------------------- chilled multidecks (rear)
  const backX = [-6.3, -4.2, -2.1, 0, 2.1, 4.2, 6.3];
  backX.forEach((x, idx) => {
    k.ibox('satin', 0x2b3035, x, 1.05, 11.16, 2.02, 2.1, 0.72);
    k.ibox('satin', 0x3a4147, x, 0.09, 10.84, 1.96, 0.18, 0.08);
    k.ibox('glow', 0xe5f5ff, x, 1.06, 10.78, 1.76, 1.6, 0.025);
    k.box(S.glass, x, 1.06, 10.74, 1.84, 1.7, 0.025);
    k.ibox('satin', 0x242a2f, x, 2.04, 10.76, 2.0, 0.22, 0.06);
    k.ibox('glow', 0xf4fbff, x, 1.93, 10.72, 1.8, 0.045, 0.03);
    for (let lvl = 0; lvl < 4; lvl++) {
      const y = 0.38 + lvl * 0.39;
      k.ibox('satin', 0xbac4c9, x, y + 0.02, 10.8, 1.78, 0.025, 0.17);
      const palettes = [
        [0x2d6a9a, 0xe5e9eb, 0x4b8a52, 0xd8b06b, 0xc84636], // drinks
        [0xe9e4d7, 0xd4b577, 0xbb4a3d, 0x658b58, 0xf0eadc], // dairy / ready meals
        [0x3e7f9e, 0xd48c3a, 0x6c9f63, 0xe6d9bd, 0x9a4f66]  // food to go
      ];
      const palette = palettes[idx % palettes.length];
      for (let i = 0; i < 7; i++) {
        const px = x - 0.72 + i * 0.24;
        if (idx % 3 === 0) bottle(k, palette[(i + lvl) % palette.length], px, y + 0.035, 10.81, 0.3, 0.037);
        else k.ibox('satin', palette[(i + lvl) % palette.length], px, y + 0.17, 10.81, 0.2, 0.27, 0.14);
      }
    }
    k.ibox('metal', 0xc3c9cd, x + 0.78, 1.1, 10.7, 0.03, 0.56, 0.03);
    if (idx < backX.length - 1) k.ibox('matte', 0x1e2328, x + 1.05, 1.08, 10.74, 0.06, 2.04, 0.1);
    const label = ['DRINKS', 'DAIRY', 'READY MEALS', 'FRUIT & JUICE', 'FOOD TO GO', 'CHEESE & DELI', 'FROZEN'][idx];
    wallSign(k, (g, cw, ch) => {
      g.fillStyle = '#2a3136'; g.fillRect(0, 0, cw, ch);
      fitText(g, label, cw / 2, ch * 0.45, cw - 30, 34, '#f7f4ec', 800);
    }, x, 2.22, 10.73, 1.55, 0.24, 0);
  });
  k.solid(0, 11.2, 7.55, 0.55);
  // Close the narrow gaps between the end chillers and the side walls.
  k.solid(7.8, 11.2, 0.3, 0.6);
  k.solid(-7.8, 11.2, 0.3, 0.6);
  wallSign(k, (g, cw, ch) => {
    g.fillStyle = '#f3f1ea'; g.fillRect(0, 0, cw, ch);
    fitText(g, "Sainsbury's", cw * 0.38, ch * 0.52, cw * 0.56, 92, '#f06c00', 800);
    fitText(g, 'Local', cw * 0.82, ch * 0.57, cw * 0.26, 56, '#2b3136', 700);
    g.fillStyle = '#f06c00'; g.fillRect(24, ch - 18, cw - 48, 8);
  }, 0, 2.9, 11.87, 7.2, 0.7, 0);
  wallSign(k, (g, cw, ch) => {
    g.fillStyle = '#2b3136'; g.fillRect(0, 0, cw, ch);
    g.fillStyle = '#f06c00'; g.fillRect(0, 0, cw, 8);
    fitText(g, 'CHILLED · FOOD TO GO · DAIRY · DRINKS', cw / 2, ch * 0.46, cw - 40, 30, '#f5f3ec', 800);
  }, 0, 2.36, 10.83, 7.0, 0.26, 0);

  // ------------------------------------------- left wall: produce & wines
  // Produce tables along the left front.
  {
    const x = -7.36, s = 3.85, len = 4.3;
    k.ibox('satin', 0x2f3a33, x, 0.22, s, 1.1, 0.44, len);
    k.ibox('satin', 0xc9a36e, x, 0.47, s, 1.2, 0.06, len + 0.08);
    k.ibox('satin', 0x36533f, x, 0.78, s + len / 2 - 0.13, 1.16, 0.8, 0.05);
    k.ibox('satin', 0x2e6c40, x, 1.5, s + len / 2 - 0.13, 1.22, 0.44, 0.06);
    wallSign(k, (g, cw, ch) => {
      g.fillStyle = '#2e6c40'; g.fillRect(0, 0, cw, ch);
      fitText(g, 'FRESH FRUIT & VEG', cw / 2, ch * 0.4, cw - 40, 38, '#ffffff', 800);
      fitText(g, 'Picked for you · Great value', cw / 2, ch * 0.74, cw - 90, 20, '#d9eedb', 600);
    }, x - 0.62, 1.5, s + len / 2 - 0.13, 1.7, 0.38, Math.PI / 2);
    for (let row = 0; row < 2; row++) {
      for (let i = 0; i < 6; i++) {
        const ss = s - len / 2 + 0.38 + i * 0.7;
        const bx = x - 0.25 + row * 0.38;
        k.ibox('satin', 0x7d6242, bx, 0.62 + row * 0.12, ss, 0.34, 0.22, 0.6, 0.15);
        produce(k, bx, 0.74 + row * 0.12, ss, i + row * 3, 1.22);
        k.ibox('matte', 0xf1ede2, bx - 0.03, 0.55 + row * 0.12, ss - 0.31, 0.34, 0.12, 0.022);
        k.ibox('matte', orange, bx - 0.03, 0.55 + row * 0.12, ss - 0.325, 0.22, 0.045, 0.012);
      }
    }
    k.solid(-7.38, s, 0.6, len / 2 + 0.06);
  }
  // Hand baskets by the entrance.
  for (let i = 0; i < 4; i++) k.ibox('satin', i % 2 ? 0xd5442f : 0xc93f2c, -2.55, 0.16 + i * 0.07, 1.12, 0.48, 0.28, 0.36);
  k.ibox('metal', 0xc9cdd0, -2.55, 0.44, 1.12, 0.38, 0.035, 0.26);
  k.solid(-2.55, 1.12, 0.3, 0.24);

  // Wine and spirits shelving along the left rear wall.
  {
    const x = -8.46, s = 8.35, len = 3.65;
    k.ibox('satin', 0x2e3336, x + 0.16, 1.2, s, 0.42, 2.36, len);
    k.ibox('satin', 0xc9a36e, x + 0.02, 0.12, s, 0.54, 0.22, len + 0.08);
    for (let lvl = 0; lvl < 5; lvl++) {
      const y = 0.38 + lvl * 0.43;
      k.ibox('satin', 0xc9a36e, x - 0.02, y, s, 0.38, 0.035, len - 0.08);
      k.ibox('matte', 0x2e6c40, x - 0.215, y + 0.02, s, 0.016, 0.035, len - 0.14);
      for (let i = 0; i < 14; i++) {
        const c = [0x2e5a43, 0x7b3b2d, 0x395b77, 0xc8a353, 0x5d4050, 0x476a52][(i + lvl * 3) % 6];
        if (lvl < 2) k.icyl('gloss', c, x - 0.05, y + 0.17, s - 1.6 + i * 0.245, 0.05, 0.28, 0, 0, Math.PI / 2);
        else bottle(k, c, x - 0.02, y + 0.02, s - 1.55 + i * 0.235, 0.32, 0.036);
      }
    }
    k.solid(-8.42, s, 0.4, len / 2 + 0.08);
    wallSign(k, (g, cw, ch) => {
      g.fillStyle = '#2e6c40'; g.fillRect(0, 0, cw, ch);
      fitText(g, 'WINE · BEER · SPIRITS', cw / 2, ch * 0.45, cw - 36, 36, '#ffffff', 800);
    }, -1, w, d, 2.44, s, 2.45, 0.34, 0x2e6c40);
  }
  // ATM between produce and wine on the left wall.
  {
    const x = -8.45, s = 6.35;
    k.ibox('satin', 0x26323b, x + 0.15, 1.12, s, 0.45, 2.24, 0.86);
    k.ibox('glow', 0x2b7fc1, x + 0.39, 2.06, s, 0.03, 0.22, 0.74);
    wallSign(k, (g, cw, ch) => {
      g.fillStyle = '#2b7fc1'; g.fillRect(0, 0, cw, ch);
      fitText(g, 'ATM', cw / 2, ch * 0.4, cw - 30, 58, '#ffffff', 800);
      fitText(g, 'FREE CASH WITHDRAWALS', cw / 2, ch * 0.78, cw - 40, 20, '#d4e7f7', 700);
    }, x + 0.39, 2.06, s, 0.7, 0.18, Math.PI / 2);
    k.ibox('matte', 0x11161a, x + 0.39, 1.5, s + 0.12, 0.03, 0.32, 0.46);
    k.ibox('glow', 0x70bdf2, x + 0.41, 1.5, s + 0.12, 0.014, 0.23, 0.36);
    k.ibox('satin', 0x1a2025, x + 0.4, 1.12, s + 0.1, 0.05, 0.14, 0.66);
    k.ibox('glow', 0x5cd18a, x + 0.42, 1.3, s + 0.32, 0.02, 0.06, 0.09);
    k.solid(-8.42, s, 0.28, 0.5);
  }

  // ------------------------------------------- right wall: chiller / freezers
  {
    const x = 8.42, s = 9.0;
    k.ibox('satin', 0x2e3336, x - 0.08, 1.08, s, 0.62, 2.16, 3.55);
    for (let unit = 0; unit < 3; unit++) {
      const ss = s - 1.15 + unit * 1.15;
      k.box(S.glass, x - 0.4, 1.1, ss, 0.025, 1.7, 1.02);
      k.ibox('glow', 0xdff2ff, x - 0.38, 1.1, ss, 0.02, 1.6, 0.94);
      k.ibox('metal', 0xc3c9cd, x - 0.44, 1.1, ss - 0.42, 0.035, 0.6, 0.035);
      for (let lvl = 0; lvl < 3; lvl++) {
        k.ibox('satin', 0xaeb8be, x - 0.36, 0.52 + lvl * 0.45, ss, 0.04, 0.025, 0.9);
        for (let i = 0; i < 4; i++) {
          k.ibox('satin', [0x3b7d9c, 0xd98a37, 0x689d5d, 0xe3d6ba][(i + lvl) % 4], x - 0.35, 0.64 + lvl * 0.45, ss - 0.34 + i * 0.22, 0.1, 0.2, 0.18);
        }
      }
    }
    k.solid(8.38, s, 0.44, 1.86);
    wallMountedSign(k, (g, cw, ch) => {
      g.fillStyle = '#2e6c40'; g.fillRect(0, 0, cw, ch);
      fitText(g, 'FROZEN & CHILLED', cw / 2, ch * 0.45, cw - 36, 36, '#ffffff', 800);
    }, 1, w, d, 2.44, s, 2.4, 0.34, 0x2e6c40);
  }

  // ------------------------------------------- four centre gondolas
  const catPalettes = [
    [0xd98a2b, 0xbabf61, 0x7f3f2e, 0xe7d7b4, 0x497a58, 0xc44e3c], // cupboard
    [0xd64532, 0xe4b63c, 0x3f7ba4, 0x548d53, 0xf0e5cd, 0x8a4f6d], // snacks
    [0x2e6a9c, 0xd9be72, 0x47865a, 0xc74938, 0xe9e3d6, 0x6f5a8a], // drinks
    [0x3d8c92, 0xd5ccb5, 0x6a7c93, 0xd2684a, 0x8ca35f, 0xf0ece1]  // household
  ];
  const gondolaX = [-5.55, -2.78, 2.78, 5.55];
  const cats = ['CUPBOARD ESSENTIALS', 'SNACKS & BISCUITS', 'SOFT DRINKS', 'HOME & WELLBEING'];
  gondolaX.forEach((x, idx) => {
    const sMid = 6.95, len = 4.9, palette = catPalettes[idx];
    k.ibox('satin', 0x262b2e, x, 0.09, sMid, 0.96, 0.18, len);
    k.ibox('satin', 0xf0eee7, x, 0.88, sMid, 0.1, 1.55, len - 0.1);
    k.ibox('satin', 0xc9a36e, x, 1.7, sMid, 0.24, 0.075, len + 0.08);
    for (let lvl = 0; lvl < 4; lvl++) {
      const y = 0.3 + lvl * 0.37;
      k.ibox('satin', idx % 2 ? 0xf0eee7 : 0xc9a36e, x, y, sMid, 1.08, 0.04, len - 0.1);
      k.ibox('matte', 0xffffff, x, y + 0.035, sMid, 1.1, 0.02, 0.045);
      k.ibox('matte', orange, x, y + 0.04, sMid, 1.12, 0.025, 0.06);
      for (const side of [-1, 1]) {
        for (let i = 0; i < 13; i++) {
          const ss = sMid - (len - 0.58) / 2 + i * ((len - 0.58) / 12);
          const c = palette[(i * 2 + lvl + (side > 0 ? 1 : 0)) % palette.length];
          if ((i + lvl + idx) % 5 === 2) bottle(k, c, x + side * 0.47, y + 0.05, ss, 0.3, 0.037);
          else if ((i + lvl) % 4 === 1) k.icyl('satin', c, x + side * 0.47, y + 0.17, ss, 0.08, 0.24);
          else k.ibox('satin', c, x + side * 0.47, y + 0.19, ss, 0.2, 0.28, 0.29);
          // shelf-edge labels and a tiny price flash
          k.ibox('matte', 0xf8f6f0, x + side * 0.548, y + 0.05, ss - 0.09, 0.012, 0.032, 0.1);
          if (i % 3 === 0) k.ibox('matte', 0xd53d2f, x + side * 0.55, y + 0.05, ss + 0.08, 0.012, 0.04, 0.07);
        }
      }
    }
    // Promotional endcap facing the entrance.
    const endS = sMid - len / 2 - 0.24;
    k.ibox('satin', 0x2a2f32, x, 0.22, endS + 0.14, 0.96, 0.44, 0.34);
    k.ibox('satin', idx % 2 ? 0xe6dcbf : 0xcf8b44, x, 0.64, endS + 0.14, 0.88, 0.42, 0.26);
    k.ibox('satin', 0xf0eee7, x, 0.88, endS + 0.1, 0.96, 0.045, 0.32);
    for (let i = 0; i < 4; i++) {
      const c = palette[i % palette.length];
      k.ibox('satin', c, x - 0.32 + i * 0.21, 1.06, endS + 0.09, 0.17, 0.28, 0.2);
    }
    wallSign(k, (g, cw, ch) => {
      const bg = idx % 2 ? '#f06c00' : '#2e6c40';
      g.fillStyle = bg; g.fillRect(0, 0, cw, ch);
      fitText(g, idx % 2 ? 'SAVE' : 'FRESH PICKS', cw / 2, ch * 0.34, cw - 24, 34, '#ffffff', 900);
      fitText(g, ['Store cupboard favourites', 'Big night in', 'Chilled for you', 'Everyday value'][idx], cw / 2, ch * 0.69, cw - 30, 18, '#fff2df', 700);
    }, x, 1.25, endS - 0.045, 0.84, 0.36, Math.PI);
    k.solid(x, sMid, 0.6, len / 2 + 0.03);
    // Hanging category board above the aisle.
    const board = canvasTexture(768, 112, (g, cw, ch) => {
      g.fillStyle = '#2b3136'; g.fillRect(0, 0, cw, ch);
      fitText(g, cats[idx], cw / 2, ch * 0.46, cw - 50, 38, '#f6f3eb', 800);
    });
    k.sign(board, x, 3.04, sMid - 1.3, 2.1, 0.3, 0);
    k.irod('metal', 0xaab1b6, x - 0.7, 3.18, sMid - 1.3, x - 0.7, h - 0.02, sMid - 1.3, 0.015);
    k.irod('metal', 0xaab1b6, x + 0.7, 3.18, sMid - 1.3, x + 0.7, h - 0.02, sMid - 1.3, 0.015);
  });

  // ------------------------------------------- checkouts & self-service
  // Staffed tills along the right front wall.
  {
    const x = 7.92, s = 3.15, len = 2.95;
    k.ibox('satin', 0x2e3437, x + 0.06, 0.48, s, 0.68, 0.92, len);
    k.ibox('satin', 0xf0eee7, x - 0.02, 0.97, s, 0.86, 0.06, len + 0.1);
    k.ibox('satin', 0x1e2327, x - 0.07, 0.985, s, 0.42, 0.035, len - 0.34);
    k.ibox('glow', 0x6fb8e8, 7.95, 1.0, s - 0.96, 0.18, 0.02, 0.72);
    k.ibox('satin', 0x22272a, 7.9, 1.28, s - 0.95, 0.1, 0.42, 0.46);
    k.ibox('glow', 0x88c9ef, 7.84, 1.29, s - 0.95, 0.02, 0.34, 0.38);
    k.ibox('satin', 0x22272a, 7.92, 1.26, s + 0.98, 0.1, 0.4, 0.44);
    k.ibox('glow', 0x88c9ef, 7.86, 1.27, s + 0.98, 0.02, 0.32, 0.36);
    for (const ds of [-0.42, 0.44]) {
      k.ibox('satin', 0x2a3033, 7.94, 1.1, s + ds, 0.24, 0.07, 0.15);
      k.ibox('glow', 0x57cf88, 7.83, 1.15, s + ds - 0.05, 0.02, 0.02, 0.05);
    }
    // Conveyor belt and bagging shelf.
    k.ibox('matte', 0x202428, 7.88, 1.02, s, 0.34, 0.035, 2.2);
    k.ibox('matte', 0x3a4045, 7.88, 1.045, s, 0.055, 0.015, 2.1);
    k.ibox('matte', 0xceb98d, 7.68, 1.06, s + 0.6, 0.3, 0.03, 0.5);
    for (let i = 0; i < 3; i++) k.ibox('matte', 0xe5e0d2, 7.56, 1.033 + i * 0.014, s - 0.36, 0.26, 0.015, 0.36);
    k.ibox('matte', orange, 7.6, 0.96, s - 1.35, 0.04, 0.08, 1.05);
    k.solid(7.84, s, 0.62, len / 2 + 0.08);
  }
  // Self-checkout bank near the right front window.
  for (const [x, s] of [[4.2, 2.15], [5.45, 2.15]]) {
    k.ibox('satin', 0x2e3437, x, 0.52, s, 0.82, 1.04, 0.62);
    k.ibox('satin', 0xf0eee7, x, 0.82, s - 0.13, 0.86, 0.05, 0.5);
    k.ibox('satin', 0x262c2f, x, 0.94, s - 0.3, 0.8, 0.05, 0.36);
    k.ibox('matte', orange, x, 1.0, s - 0.3, 0.86, 0.015, 0.44);
    k.ibox('satin', 0x22272a, x, 1.24, s + 0.02, 0.62, 0.46, 0.09, 0.14);
    k.ibox('glow', 0x7fc6ed, x, 1.24, s - 0.045, 0.52, 0.34, 0.02, 0.14);
    k.ibox('glow', 0x5ad08a, x, 1.53, s - 0.05, 0.28, 0.06, 0.02, 0.14);
    k.ibox('satin', 0x22272a, x, 1.03, s - 0.32, 0.2, 0.09, 0.12);
    k.ibox('glow', 0x67bdff, x, 1.08, s - 0.4, 0.09, 0.012, 0.04);
    k.ibox('matte', 0x252b2e, x, 0.2, s, 0.7, 0.35, 0.5);
    k.solid(x, s, 0.48, 0.42);
  }
  wallSign(k, (g, cw, ch) => {
    g.fillStyle = '#2e6c40'; g.fillRect(0, 0, cw, ch);
    fitText(g, 'SELF-SERVICE CHECKOUTS', cw / 2, ch * 0.42, cw - 36, 34, '#ffffff', 800);
    fitText(g, 'Card & contactless', cw / 2, ch * 0.75, cw - 100, 20, '#d8ecd9', 600);
  }, 4.82, 2.92, 1.35, 2.8, 0.42, 0);

  // ------------------------------------------- details & lighting
  // Promotional "meal deal" board at the entrance, freestanding A-board.
  {
    const x = 2.42, s = 2.0;
    k.ibox('satin', 0x2d3438, x, 0.42, s, 0.62, 0.84, 0.08, -0.28);
    wallSign(k, (g, cw, ch) => {
      g.fillStyle = '#f06c00'; g.fillRect(0, 0, cw, ch);
      fitText(g, 'LUNCH', cw / 2, ch * 0.28, cw - 30, 44, '#ffffff', 900);
      fitText(g, 'MEAL DEAL', cw / 2, ch * 0.55, cw - 30, 32, '#ffffff', 800);
      fitText(g, 'Main · Snack · Drink', cw / 2, ch * 0.79, cw - 40, 20, '#fff1df', 700);
    }, x - 0.025, 0.84, s - 0.055, 0.5, 0.68, -0.28);
    k.solid(x, s, 0.36, 0.18);
  }
  plant(k, 7.9, 6.05, 0.85, 0x32373a, [0x4b7552, 0x5c875d, 0x3e6346]);
  plant(k, -7.9, 1.1, 0.72, 0x34393c, [0x4a7652, 0x5a875c, 0x3d6346]);
  // Ceiling: linear LEDs on a regular grid, air vents and sprinkler heads.
  for (let s = 2.0; s <= 10.2; s += 2.05) {
    for (const x of [-6.6, -3.3, 0, 3.3, 6.6]) {
      ceilingLight(k, x, s, h - 0.06, 2.3, 0.22, 0xf4f9ff);
    }
  }
  for (const [x, s] of [[-4.2, 2.2], [0.3, 2.2], [4.8, 5.2], [-1.4, 10.0], [3.7, 10.0], [-6.4, 5.4]]) {
    k.ibox('matte', 0x9aa1a5, x, h - 0.03, s, 0.7, 0.07, 0.7);
  }
  for (let x = -8; x <= 8; x += 2.0) k.icyl('metal', 0xc7ccd0, x, h - 0.06, 7.8, 0.035, 0.08);
  k.lamp(0xf1f7ff, 11, 11, -4.2, 3.0, 5.8);
  k.lamp(0xf1f7ff, 11, 11, 4.2, 3.0, 5.8);
  k.lamp(0xf7faff, 11, 11, 0, 3.0, 9.6);

  return finishRoom(base);
}

// ------------------------------------------------------------ Tesco Express

function buildTesco(spec, surfaces) {
  const base = baseRoom(spec, surfaces, { openingHalf: 1.2, glazed: true, frame: 0x1d2834, ceiling: 0xf0efeb });
  const { kit: k, S, w, d, h } = base;
  const blue = 0x00539f, blueDark = 0x00407c, red = 0xe2231a, teal = 0x1d8b95, cream = 0xf2f0e9;
  doormat(k, 'Tesco Express', 'WEMBLEY PARK BOULEVARD', '#2a7fc1', 2.2, 0.8);
  for (const side of [-1, 1]) {
    k.ibox('satin', blue, side * (w / 2 - 0.035), 2.5, d / 2, 0.055, 0.3, d - 0.3);
    k.ibox('satin', blueDark, side * (w / 2 - 0.03), 0.09, d / 2, 0.05, 0.18, d - 0.2);
  }
  k.ibox('satin', blue, 0, 2.5, d - 0.05, w - 0.4, 0.3, 0.07);

  // ------------------------------------------- chilled multidecks (rear)
  const units = [-4.0, -2.0, 0, 2.0, 4.0];
  units.forEach((x, idx) => {
    k.ibox('satin', 0x263039, x, 1.04, 8.06, 1.9, 2.08, 0.7);
    k.ibox('satin', 0x323d47, x, 0.09, 7.76, 1.84, 0.18, 0.08);
    k.ibox('glow', 0xe5f4ff, x, 1.04, 7.7, 1.64, 1.56, 0.025);
    k.box(S.glass, x, 1.04, 7.66, 1.72, 1.66, 0.025);
    k.ibox('satin', 0x202a33, x, 2.03, 7.68, 1.88, 0.2, 0.06);
    k.ibox('glow', 0xf1fbff, x, 1.92, 7.64, 1.68, 0.045, 0.03);
    for (let lvl = 0; lvl < 4; lvl++) {
      const y = 0.36 + lvl * 0.38;
      k.ibox('satin', 0xb7c2c9, x, y + 0.02, 7.72, 1.66, 0.025, 0.17);
      const palette = idx === 0 ? [0xd7a444, 0xbc4a3d, 0xe9e2d1, 0x5d8b58] // food to go
        : idx === 1 ? [0x2e7fbf, 0xe4e8eb, 0xd9b76d, 0x4d8d58] // drinks
        : idx === 2 ? [0xe8e1d3, 0xd6b174, 0xbc4c3e, 0x6d985d] // dairy & ready meals
        : idx === 3 ? [0xd13f30, 0xe4b03a, 0x3f7ba4, 0x5c9651] // snacks
        : [0xc7d8e8, 0xe8e6df, 0x4d7da0, 0xd8a85a]; // household / frozen
      for (let i = 0; i < 7; i++) {
        const px = x - 0.67 + i * 0.223;
        const c = palette[(i + lvl * 2) % palette.length];
        if (idx === 1 || idx === 4) bottle(k, c, px, y + 0.035, 7.73, 0.3, 0.035);
        else if (idx === 0 && lvl < 2) k.ibox('satin', c, px, y + 0.17, 7.73, 0.19, 0.25, 0.16, (i % 3 - 1) * 0.08);
        else k.ibox('satin', c, px, y + 0.165, 7.73, 0.18, 0.26, 0.14);
      }
    }
    k.ibox('metal', 0xc0c6ca, x + 0.72, 1.08, 7.62, 0.03, 0.55, 0.03);
    if (idx < units.length - 1) k.ibox('matte', 0x1c242c, x + 1.0, 1.06, 7.66, 0.06, 2.02, 0.1);
    const labels = ['FOOD TO GO', 'DRINKS', 'DAIRY & MEALS', 'SNACKS', 'HOME & FROZEN'];
    wallSign(k, (g, cw, ch) => {
      g.fillStyle = '#1f2d3a'; g.fillRect(0, 0, cw, ch);
      fitText(g, labels[idx], cw / 2, ch * 0.45, cw - 26, 32, '#ffffff', 800);
    }, x, 2.2, 7.63, 1.48, 0.23, 0);
  });
  k.solid(0, 8.08, 5.25, 0.55);
  wallSign(k, (g, cw, ch) => {
    g.fillStyle = '#00539f'; g.fillRect(0, 0, cw, ch);
    fitText(g, 'Tesco Express', cw * 0.46, ch * 0.44, cw * 0.64, 88, '#ffffff', 800);
    g.fillStyle = '#e2231a'; g.fillRect(cw * 0.25, ch * 0.76, cw * 0.5, 8);
    fitText(g, 'Every little helps', cw * 0.84, ch * 0.58, cw * 0.26, 25, '#d7e9f8', 700);
  }, 0, 2.85, 8.38, 5.4, 0.64, 0);
  wallSign(k, (g, cw, ch) => {
    g.fillStyle = '#26313b'; g.fillRect(0, 0, cw, ch);
    g.fillStyle = '#2f8fd0'; g.fillRect(0, 0, cw, 7);
    fitText(g, 'MEAL DEAL · SANDWICHES · DRINKS · DAIRY', cw / 2, ch * 0.46, cw - 36, 29, '#f4f6f7', 800);
  }, 0, 2.3, 7.57, 6.2, 0.25, 0);

  // ------------------------------------------- left: produce & meal deal
  {
    const x = -4.25, s = 2.25, len = 2.5;
    k.ibox('satin', 0x29323b, x, 0.22, s, 0.94, 0.44, len);
    k.ibox('satin', 0xc59f6a, x, 0.47, s, 1.05, 0.06, len + 0.08);
    k.ibox('satin', 0x2a7a83, x, 0.76, s + len / 2 - 0.12, 1.02, 0.74, 0.05);
    wallSign(k, (g, cw, ch) => {
      g.fillStyle = '#2a7a83'; g.fillRect(0, 0, cw, ch);
      fitText(g, 'FRESH BAKERY & FRUIT', cw / 2, ch * 0.42, cw - 40, 34, '#ffffff', 800);
      fitText(g, 'Baked here · Picked for you', cw / 2, ch * 0.74, cw - 100, 19, '#d4f0f2', 600);
    }, x - 0.56, 1.32, s + len / 2 - 0.12, 1.5, 0.34, Math.PI / 2);
    for (let i = 0; i < 4; i++) {
      const ss = s - len / 2 + 0.34 + i * 0.6;
      k.ibox('satin', 0x7b6347, x - 0.1, 0.63, ss, 0.62, 0.22, 0.52);
      if (i < 2) {
        // Bread loaves and rolls in wicker baskets.
        for (let j = 0; j < 3; j++) k.iball('satin', [0xc58b4b, 0x9c6334, 0xddb06c][j], x - 0.2 + (j % 2) * 0.17, 0.8, ss - 0.13 + j * 0.12, 0.2, 0.13, 0.27);
      } else {
        produce(k, x - 0.1, 0.74, ss, i, 1.12);
      }
      k.ibox('matte', 0xf0ede5, x - 0.1, 0.55, ss - 0.28, 0.3, 0.1, 0.022);
      k.ibox('matte', blue, x - 0.1, 0.56, ss - 0.294, 0.2, 0.04, 0.012);
    }
    k.solid(x, s, 0.54, len / 2 + 0.05);
  }
  // Meal deal chiller on the left wall, mid-rear.
  {
    const x = -5.62, s = 5.95, len = 2.35;
    k.ibox('satin', 0x263039, x + 0.04, 1.04, s, 0.54, 2.08, len);
    k.box(S.glass, x + 0.33, 1.06, s, 0.025, 1.6, len - 0.1);
    k.ibox('glow', 0xdff3ff, x + 0.3, 1.06, s, 0.025, 1.54, len - 0.2);
    k.ibox('satin', 0x1e2832, x + 0.3, 2.1, s, 0.08, 0.24, len);
    wallSign(k, (g, cw, ch) => {
      g.fillStyle = '#1b2c3d'; g.fillRect(0, 0, cw, ch);
      g.fillStyle = '#e2231a'; g.fillRect(0, 0, cw, 8);
      fitText(g, 'MEAL DEAL', cw / 2, ch * 0.45, cw - 36, 46, '#ffffff', 900);
    }, x + 0.34, 2.1, s, len - 0.2, 0.22, Math.PI / 2);
    for (let lvl = 0; lvl < 4; lvl++) {
      const y = 0.38 + lvl * 0.38;
      k.ibox('satin', 0xb5c0c7, x + 0.3, y + 0.02, s, 0.18, 0.025, len - 0.22);
      for (let i = 0; i < 7; i++) {
        const c = lvl === 0 ? [0xd8a448, 0xe7dcc4, 0xbc4a3e][i % 3]
          : lvl === 1 ? [0xe4e5e0, 0x6e9a55, 0xce4535][i % 3]
            : lvl === 2 ? [0x2f83c4, 0xd6b368, 0xe6e7e4][i % 3] : [0xe6b53b, 0xc84c39, 0x4e8a59][i % 3];
        if (lvl === 2) bottle(k, c, x + 0.29, y + 0.035, s - 0.88 + i * 0.28, 0.27, 0.035);
        else k.ibox('satin', c, x + 0.3, y + 0.16, s - 0.9 + i * 0.28, 0.16, 0.26, 0.22, (i % 3 - 1) * 0.08);
      }
    }
    k.ibox('metal', 0xc0c6ca, x + 0.39, 1.08, s, 0.03, 0.56, 0.03);
    k.solid(-5.42, s, 0.38, len / 2 + 0.06);
  }

  // ------------------------------------------- centre gondolas
  function gondola(x, sMid, palette, endTitle, endBg) {
    const len = 3.15;
    k.ibox('satin', 0x252d34, x, 0.09, sMid, 0.92, 0.18, len);
    k.ibox('satin', 0xf0eee8, x, 0.87, sMid, 0.1, 1.54, len - 0.1);
    k.ibox('satin', 0xc8a06a, x, 1.68, sMid, 0.24, 0.075, len + 0.06);
    for (let lvl = 0; lvl < 4; lvl++) {
      const y = 0.3 + lvl * 0.36;
      k.ibox('satin', 0xf0eee8, x, y, sMid, 1.04, 0.04, len - 0.1);
      k.ibox('matte', blue, x, y + 0.038, sMid, 1.08, 0.026, 0.06);
      for (const side of [-1, 1]) {
        for (let i = 0; i < 9; i++) {
          const ss = sMid - (len - 0.5) / 2 + i * ((len - 0.5) / 8);
          const c = palette[(i * 2 + lvl + (side > 0 ? 2 : 0)) % palette.length];
          if ((i + lvl) % 4 === 3) bottle(k, c, x + side * 0.45, y + 0.05, ss, 0.28, 0.036);
          else k.ibox('satin', c, x + side * 0.45, y + 0.18, ss, 0.19, 0.27, 0.28);
          k.ibox('matte', 0xf8f6f1, x + side * 0.53, y + 0.05, ss - 0.09, 0.012, 0.03, 0.1);
          if (i % 3 === 0) k.ibox('matte', red, x + side * 0.534, y + 0.05, ss + 0.08, 0.012, 0.04, 0.07);
        }
      }
    }
    const endS = sMid - len / 2 - 0.22;
    k.ibox('satin', 0x263039, x, 0.21, endS + 0.12, 0.92, 0.42, 0.32);
    k.ibox('satin', 0x2a7fc1, x, 0.62, endS + 0.12, 0.86, 0.4, 0.24);
    for (let i = 0; i < 4; i++) k.ibox('satin', palette[i % palette.length], x - 0.3 + i * 0.2, 0.94, endS + 0.1, 0.17, 0.24, 0.19);
    wallSign(k, (g, cw, ch) => {
      g.fillStyle = endBg; g.fillRect(0, 0, cw, ch);
      fitText(g, endTitle, cw / 2, ch * 0.42, cw - 24, 34, '#ffffff', 900);
      fitText(g, 'TESCO EXPRESS', cw / 2, ch * 0.73, cw - 80, 17, '#e4eef7', 700);
    }, x, 1.16, endS - 0.05, 0.82, 0.36, Math.PI);
    k.solid(x, sMid, 0.58, len / 2 + 0.03);
  }
  gondola(-2.15, 5.45, [0xd98a2b, 0xc84637, 0x3f7da9, 0x5e9358, 0xeadfc5, 0x8a4f6f], 'LUNCH ON THE GO', '#1d7fae');
  gondola(2.15, 5.45, [0xe1b43b, 0xcf4434, 0x3d7eab, 0x5a915b, 0xece2ca, 0x7d4d6c], 'SNACKS & DRINKS', '#1d7fae');
  // Hanging aisle markers.
  for (const [x, text] of [[-2.15, 'MEAL DEAL · FOOD TO GO'], [2.15, 'SNACKS · DRINKS · GROCERY']]) {
    const board = canvasTexture(768, 104, (g, cw, ch) => {
      g.fillStyle = '#1f2c38'; g.fillRect(0, 0, cw, ch);
      fitText(g, text, cw / 2, ch * 0.47, cw - 40, 36, '#ffffff', 800);
    });
    k.sign(board, x, 2.86, 4.55, 2.2, 0.3, 0);
    for (const dx of [-0.7, 0.7]) k.irod('metal', 0xaab1b6, x + dx, 3.0, 4.55, x + dx, h - 0.02, 4.55, 0.014);
  }

  // ------------------------------------------- tills, self-checkouts, ATM
  // Self-service checkouts near the right front window.
  for (const [x, s] of [[3.2, 2.25], [4.2, 2.25]]) {
    k.ibox('satin', 0x263039, x, 0.5, s, 0.74, 1.0, 0.58);
    k.ibox('satin', 0xf0eee8, x, 0.8, s - 0.12, 0.78, 0.05, 0.46);
    k.ibox('satin', 0x222a31, x, 0.92, s - 0.28, 0.72, 0.05, 0.34);
    k.ibox('matte', blue, x, 0.98, s - 0.28, 0.78, 0.015, 0.4);
    k.ibox('satin', 0x1d252c, x, 1.22, s + 0.02, 0.56, 0.44, 0.09, 0.14);
    k.ibox('glow', 0x7fc7ee, x, 1.22, s - 0.04, 0.46, 0.32, 0.02, 0.14);
    k.ibox('glow', 0x52cf88, x, 1.5, s - 0.045, 0.25, 0.06, 0.02, 0.14);
    k.ibox('satin', 0x22292f, x, 1.02, s - 0.3, 0.18, 0.08, 0.11);
    k.ibox('glow', 0x61b9ff, x, 1.07, s - 0.37, 0.085, 0.012, 0.035);
    k.ibox('matte', 0x22292f, x, 0.2, s, 0.64, 0.34, 0.46);
    k.solid(x, s, 0.44, 0.4);
  }
  // Staffed till by the right wall.
  {
    const x = 5.42, s = 4.35;
    k.ibox('satin', 0x263039, x + 0.02, 0.47, s, 0.62, 0.94, 1.95);
    k.ibox('satin', 0xf0eee8, x - 0.04, 0.97, s, 0.78, 0.06, 2.06);
    k.ibox('matte', 0x20262c, x - 0.08, 1.0, s, 0.34, 0.03, 1.5);
    k.ibox('satin', 0x1f252b, x - 0.08, 1.28, s + 0.42, 0.1, 0.4, 0.42);
    k.ibox('glow', 0x84c8ee, x - 0.14, 1.29, s + 0.42, 0.02, 0.32, 0.34);
    k.ibox('satin', 0x22282d, x - 0.16, 1.09, s - 0.18, 0.18, 0.07, 0.14);
    k.ibox('glow', 0x55cd86, x - 0.16, 1.135, s - 0.22, 0.09, 0.012, 0.04);
    for (let i = 0; i < 3; i++) k.ibox('matte', 0xd7c49f, x - 0.12, 1.03 + i * 0.014, s - 0.55, 0.3, 0.015, 0.36);
    k.ibox('matte', blue, x - 0.06, 0.965, s - 0.96, 0.05, 0.08, 0.84);
    k.solid(5.28, s, 0.46, 1.06);
    wallMountedSign(k, (g, cw, ch) => {
      g.fillStyle = '#1f2c38'; g.fillRect(0, 0, cw, ch);
      fitText(g, 'TILL · CARDS WELCOME', cw / 2, ch * 0.45, cw - 36, 30, '#ffffff', 800);
    }, 1, w, d, 2.2, s, 1.55, 0.28, 0x1f2c38);
  }
  // ATM on the right front wall.
  {
    const x = 5.7, s = 1.42;
    k.ibox('satin', 0x202b36, x, 1.12, s, 0.52, 2.24, 0.82);
    k.ibox('glow', 0x2f8ed1, x - 0.275, 1.93, s, 0.03, 0.2, 0.7);
    k.ibox('matte', 0x10161b, x - 0.285, 1.46, s, 0.03, 0.3, 0.44);
    k.ibox('glow', 0x7ac5f5, x - 0.305, 1.46, s, 0.014, 0.22, 0.34);
    k.ibox('satin', 0x1b2228, x - 0.285, 1.1, s, 0.05, 0.14, 0.62);
    k.ibox('glow', 0x5fd18c, x - 0.305, 1.27, s + 0.28, 0.02, 0.06, 0.09);
    k.solid(5.3, s, 0.36, 0.46);
    wallMountedSign(k, (g, cw, ch) => {
      g.fillStyle = '#2a7fc1'; g.fillRect(0, 0, cw, ch);
      fitText(g, 'ATM', cw / 2, ch * 0.43, cw - 30, 58, '#ffffff', 800);
      fitText(g, 'FREE CASH WITHDRAWALS', cw / 2, ch * 0.78, cw - 44, 21, '#d3e8f8', 700);
    }, 1, w, d, 2.22, s, 0.74, 0.3, 0x2a7fc1);
  }
  // Baskets stacked inside the door.
  for (let i = 0; i < 4; i++) k.ibox('satin', i % 2 ? 0xd4352c : 0xc92e27, 1.72, 0.15 + i * 0.065, 1.12, 0.42, 0.26, 0.33);
  k.ibox('metal', 0xc5cacd, 1.72, 0.41, 1.12, 0.34, 0.03, 0.24);
  k.solid(1.72, 1.12, 0.27, 0.22);
  // Posters: meal deal and cashback.
  wallMountedSign(k, (g, cw, ch) => {
    g.fillStyle = '#1b2c3d'; g.fillRect(0, 0, cw, ch);
    g.fillStyle = '#e2231a'; g.fillRect(0, 0, cw, 12);
    fitText(g, 'MEAL DEAL', cw / 2, 108, cw - 40, 58, '#ffffff', 900);
    fitText(g, 'Sandwich · Snack · Drink', cw / 2, 188, cw - 38, 26, '#b9d7ef', 800);
    for (let i = 0; i < 3; i++) {
      g.fillStyle = ['#e2b24a', '#d6e1e8', '#c34b3d'][i];
      g.beginPath(); g.arc(112 + i * 144, 318, 54, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#16232f'; g.fillRect(68 + i * 144, 394, 88, 10);
    }
    fitText(g, 'Mix it up at lunch', cw / 2, 448, cw - 60, 30, '#f1c574', 800);
    fitText(g, 'TESCO EXPRESS', cw / 2, 486, cw - 160, 22, '#a9c6df', 700);
  }, -1, w, d, 1.9, 3.65, 1.0, 1.45, 0x1b2c3d);
  plant(k, 5.25, 6.82, 0.72, 0x2a3238, [0x4a7551, 0x5a845b, 0x3c6042]);
  // Ceiling: strip lights and blue trim.
  for (const s of [2.0, 4.4, 6.6]) {
    ceilingLight(k, -2.8, s, h - 0.06, 2.4, 0.22, 0xf4f9ff);
    ceilingLight(k, 2.8, s, h - 0.06, 2.4, 0.22, 0xf4f9ff);
  }
  k.ibox('satin', blue, 0, h - 0.07, 3.1, w - 0.6, 0.08, 0.16);
  k.ibox('satin', blue, 0, h - 0.07, 6.1, w - 0.6, 0.08, 0.16);
  for (const [x, s] of [[-3.3, 3.2], [3.2, 3.4], [-4.6, 7.1], [0.4, 7.1], [4.7, 6.6]]) {
    k.ibox('matte', 0x989fa3, x, h - 0.03, s, 0.65, 0.07, 0.65);
  }
  k.lamp(0xf1f7ff, 10, 10, -2.4, 2.8, 4.8);
  k.lamp(0xf1f7ff, 10, 10, 2.4, 2.8, 4.8);

  return finishRoom(base);
}
