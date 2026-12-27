import * as THREE from 'three';
import {
  canvasTexture, fitText, propBox, armchair, roundTable, stool, plant, tvScreen
} from './interiorKit.js';
import { baseRoom, finishRoom, doormat, ceilingLight } from './roomBase.js';

// Walkable interiors for the four London Designer Outlet units modelled in the
// first row. No 2019 unit plans or fit-out photographs beyond the shopfronts
// were found, so every dimension is an estimate and every layout is an
// inferred, representative arrangement rather than a measured replica. This
// pass adds the brand character and fit-out detail a visitor would recognise:
// Wagamama's open kitchen and canteen benches, Prezzo's bar and pizza oven,
// GAP's fitting rooms and denim tables, and Treatz's dessert counter.
// See OUTLET.md for what the sources confirm and what they cannot.

export function buildOutletRoom(id, surfaces, spec) {
  if (id === 'outlet-wagamama') return buildWagamama(spec, surfaces);
  if (id === 'outlet-prezzo') return buildPrezzo(spec, surfaces);
  if (id === 'outlet-gap') return buildGap(spec, surfaces);
  if (id === 'outlet-treatz') return buildTreatz(spec, surfaces);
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

function pendant(kit, x, s, ceilingY, y, shadeColour, cord = 0x1c1d1f, radius = 0.18, glow = 0xffdca3) {
  kit.ibox('matte', cord, x, (ceilingY + y) / 2 + 0.1, s, 0.018, Math.max(0.1, ceilingY - y - 0.1), 0.018);
  kit.icone('satin', shadeColour, x, y + 0.1, s, radius, 0.26);
  kit.icyl('glow', glow, x, y - 0.035, s, radius * 0.58, 0.025);
}

function plate(kit, x, y, s, colour = 0xf3f0e8) {
  kit.icyl('satin', colour, x, y + 0.014, s, 0.115, 0.018);
  kit.icyl('satin', 0xfbf9f3, x, y + 0.024, s, 0.075, 0.012);
}

function glassTumbler(kit, x, y, s, colour = 0xb9d6de) {
  kit.icyl('gloss', colour, x, y + 0.06, s, 0.032, 0.12);
}

function foldStack(kit, x, y, s, width, depth, colours, layers = 4, w = 0.44, d = 0.32, ry = 0) {
  for (let i = 0; i < layers; i++) {
    const col = colours[i % colours.length];
    kit.ibox('fabric', col, x, y + 0.035 + i * 0.05, s, w, 0.045, d, ry);
    kit.ibox('fabric', shade(col, 0.86), x, y + 0.011 + i * 0.05, s, w - 0.02, 0.009, d - 0.02, ry);
  }
}

function shade(colour, factor) {
  const c = new THREE.Color(colour).multiplyScalar(factor);
  return c.getHex();
}

function bottle(kit, colour, x, y, s, height = 0.3, r = 0.038) {
  kit.icyl('gloss', colour, x, y + height * 0.36, s, r, height * 0.72);
  kit.icyl('gloss', colour, x, y + height * 0.86, s, r * 0.42, height * 0.28);
  kit.icyl('metal', 0xd3b06a, x, y + height, s, r * 0.4, 0.025);
}

// ---------------------------------------------------------------- Wagamama

function buildWagamama(spec, surfaces) {
  const base = baseRoom(spec, surfaces, { openingHalf: spec.doorHalf ?? 1.2, glazed: true, frame: 0x1b1e1d, ceiling: 0x242826 });
  const { kit: k, S, w, d, h } = base;
  const green = 0x4f9440, greenDark = 0x315d2f, wood = 0xd2bd97, dark = 0x202423, steel = 0xb6bec2, warm = 0xffdca3;
  doormat(k, 'wagamama', 'NOODLES · RAMEN · RICE · CURRY', '#6cbd58', 2.2, 0.82);

  // Dark canteen ceiling with exposed ductwork and strip lights.
  for (const s of [1.9, 4.5, 7.0]) k.ibox('satin', 0x3c4240, 0, h - 0.24, s, w - 0.6, 0.28, 0.3);
  k.ibox('satin', 0x434b49, 0, h - 0.55, 3.2, 0.7, 0.42, 4.8);
  k.ibox('satin', 0x434b49, w / 2 - 1.0, h - 0.5, 6.0, 0.6, 0.36, 4.6);
  for (const s of [2.6, 5.4]) for (const x of [-2.9, 2.9]) ceilingLight(k, x, s, h - 0.07, 1.8, 0.2, 0xf8f0df);

  // ---------------------------------------------- open kitchen and noodle pass
  // Green tiled back wall with steel cook line and extractor hood.
  const backS = d - 0.08;
  k.ibox('satin', 0x2d3b31, 0, 2.08, backS, 9.8, 2.1, 0.08);
  for (let x = -4.8; x <= 4.8; x += 0.46) k.ibox('matte', 0x1e2b23, x, 2.08, backS - 0.045, 0.024, 2.06, 0.014);
  for (let y = 1.22; y <= 2.9; y += 0.44) k.ibox('matte', 0x1e2b23, 0, y, backS - 0.045, 9.8, 0.024, 0.014);
  k.ibox('satin', greenDark, 0, 3.02, backS - 0.06, 9.8, 0.44, 0.08);
  for (const x of [-4.2, 4.2]) {
    k.ibox('satin', 0x242c29, x, 2.35, 8.85, 0.24, 4.7, 0.24);
  }
  // Cook line: range, stock pots, woks, steamer baskets and a flaming pan.
  k.ibox('metal', 0x737c81, 0, 0.46, 9.04, 8.8, 0.92, 0.62);
  k.ibox('metal', steel, 0, 0.95, 9.04, 8.9, 0.06, 0.7);
  for (let i = 0; i < 6; i++) {
    const x = -3.45 + i * 1.38;
    k.icyl('matte', 0x1b1e20, x, 0.995, 9.08, 0.21, 0.04);
    k.iring('metal', 0x8a9195, x, 1.02, 9.08, 0.2, 0.9);
    if (i % 2 === 0) {
      k.icyl('metal', 0x8e969b, x, 1.16, 9.08, 0.17, 0.28);
      k.icyl('metal', 0x9ca4a9, x, 1.3, 9.08, 0.175, 0.025);
      k.icyl('matte', 0x1a1c1d, x, 1.33, 9.08, 0.03, 0.04);
    } else {
      k.icyl('matte', 0x1e2021, x, 1.08, 8.98, 0.24, 0.1);
      k.irod('metal', 0x9aa2a7, x + 0.06, 1.07, 8.93, x + 0.82, 1.11, 8.74, 0.022);
      k.ibox('glow', 0xff9b45, x - 0.06, 1.12, 8.94, 0.2, 0.06, 0.12);
      k.icyl('matte', 0x8a3c24, x + 0.1, 1.16, 8.9, 0.08, 0.09);
    }
  }
  // Extractor hood and duct, with heat lamps.
  k.ibox('metal', 0x7e878c, 0, 2.62, 8.9, 7.8, 0.36, 1.05);
  k.ibox('matte', 0x2c3235, 0, 2.4, 8.55, 7.4, 0.08, 0.18);
  k.ibox('glow', 0xffb153, 0, 2.36, 8.56, 7.1, 0.025, 0.05);
  k.ibox('metal', 0x8d959a, 0, 3.1, 9.15, 1.6, 0.58, 0.7);
  for (let i = 0; i < 6; i++) k.iball('glow', 0xffd18c, -3.0 + i * 1.2, 2.24, 8.55, 0.12, 0.08, 0.12);
  // Back shelf with bowls, condiments and delivery boxes.
  k.ibox('satin', wood, 0, 1.82, 9.5, 8.6, 0.045, 0.26);
  for (let i = 0; i < 10; i++) {
    k.icyl('satin', 0xf0ede4, -4.0 + i * 0.88, 1.92, 9.45, 0.13, 0.13);
    k.icyl('matte', 0xdfe8d8, -4.0 + i * 0.88, 1.99, 9.45, 0.1, 0.012);
  }
  // Pass counter with steel top, pale-oak slatted front and menu tickets.
  const passS = 7.66;
  k.ibox('satin', 0x242a27, 0, 0.51, passS, 8.4, 1.0, 0.86);
  for (let i = 0; i < 32; i++) k.ibox('satin', i % 3 === 0 ? 0xc4ad86 : wood, -4.0 + i * 0.258, 0.54, passS - 0.445, 0.19, 0.86, 0.035);
  k.ibox('metal', steel, 0, 1.04, passS, 8.62, 0.07, 1.0);
  k.ibox('matte', 0x202423, 0, 0.08, passS, 8.5, 0.16, 0.9);
  k.ibox('glow', 0x8ade78, 0, 0.2, passS - 0.46, 8.2, 0.025, 0.02);
  // Bowls, chopsticks, tickets and POS screens on the pass.
  for (let i = 0; i < 6; i++) {
    const x = -3.3 + i * 1.28;
    k.icyl('satin', 0xf2efe7, x, 1.12, passS - 0.14, 0.15, 0.1, 0.12);
    k.icyl('gloss', [0xb97832, 0x7d9e55, 0xbc4b39][i % 3], x, 1.18, passS - 0.14, 0.125, 0.02);
    k.icyl('satin', 0xe6dfcf, x + 0.27, 1.16, passS - 0.18, 0.05, 0.17, 0.05);
    for (let j = 0; j < 5; j++) k.ibox('matte', 0x3a2a20, x + 0.24 + j * 0.014, 1.27, passS - 0.18, 0.008, 0.22, 0.008);
    k.ibox('matte', 0xf5f1e6, x - 0.3, 1.085, passS - 0.32, 0.16, 0.01, 0.22, 0.14);
    k.ibox('matte', 0x1f2321, x - 0.3, 1.092, passS - 0.32, 0.1, 0.004, 0.018, 0.14);
  }
  for (const x of [-2.9, 2.9]) {
    k.ibox('satin', 0x191c1e, x, 1.3, passS + 0.12, 0.44, 0.04, 0.3);
    k.ibox('glow', 0x69c7ff, x, 1.45, passS + 0.08, 0.38, 0.28, 0.035, 0.15);
    k.ibox('satin', 0x1d2123, x, 1.32, passS + 0.17, 0.06, 0.08, 0.2, 0.15);
  }
  k.ibox('satin', 0x1c2022, 3.75, 1.22, passS - 0.2, 0.32, 0.26, 0.1, -0.15);
  k.ibox('glow', 0x7ed3ff, 3.74, 1.22, passS - 0.26, 0.26, 0.18, 0.02, -0.15);
  k.solid(0, 8.45, 4.4, 1.25);
  // Back-wall kitchen signs.
  wallSign(k, (g, cw, ch) => {
    g.fillStyle = '#1b211e'; g.fillRect(0, 0, cw, ch);
    g.fillStyle = '#6fbf5b'; g.fillRect(0, 0, cw, 10);
    fitText(g, 'wagamama', cw * 0.34, ch * 0.48, cw * 0.48, 92, '#f7f5ee', 800);
    fitText(g, 'NOODLES · RAMEN · RICE · CURRY', cw * 0.76, ch * 0.52, cw * 0.42, 30, '#9cd28a', 700);
  }, 0, 3.02, backS - 0.14, 6.2, 0.46, 0);
  wallSign(k, (g, cw, ch) => {
    g.fillStyle = '#1c211f'; g.fillRect(0, 0, cw, ch);
    fitText(g, 'FRESHLY MADE TO ORDER', cw / 2, ch * 0.4, cw - 60, 46, '#f4f0e5', 800);
    fitText(g, 'Please tell us about allergies when you order', cw / 2, ch * 0.72, cw - 90, 26, '#a9c7a2', 700);
  }, 0, 2.44, passS - 0.52, 3.6, 0.52, 0);

  // ---------------------------------------------- canteen tables and benches
  const rows = [3.15, 5.58];
  rows.forEach((row, ri) => {
    for (const side of [-1, 1]) {
      const x = side * 3.45;
      k.ibox('satin', wood, x, 0.76, row, 3.3, 0.065, 0.94);
      k.ibox('matte', 0x24282a, x, 0.7, row, 3.2, 0.09, 0.78);
      for (const ds of [-0.8, 0.8]) {
        k.ibox('satin', wood, x, 0.46, row + ds, 3.3, 0.065, 0.32);
        for (const dx of [-1.35, 0, 1.35]) {
          k.ibox('matte', 0x1d2021, x + dx, 0.22, row + ds, 0.075, 0.44, 0.28);
          k.ibox('matte', 0x1d2021, x + dx, 0.36, row + ds - Math.sign(ds) * 0.12, 0.06, 0.42, 0.06, 0.25);
        }
      }
      // Place settings for four.
      for (const dx of [-1.15, -0.38, 0.38, 1.15]) {
        k.icyl('satin', 0xf2efe7, x + dx, 0.805, row - 0.1, 0.135, 0.022);
        k.icyl('gloss', ri === 0 ? 0x527a42 : 0xb46537, x + dx, 0.82, row - 0.1, 0.105, 0.01);
        k.icyl('satin', 0xe8e3d8, x + dx + 0.2, 0.85, row + 0.12, 0.045, 0.14);
        k.ibox('matte', 0xe7e1d3, x + dx - 0.03, 0.79, row + 0.28, 0.32, 0.008, 0.23, ri === 0 ? 0.08 : -0.07);
        k.ibox('matte', 0x1e2d22, x + dx - 0.03, 0.797, row + 0.28, 0.17, 0.006, 0.03, ri === 0 ? 0.08 : -0.07);
        glassTumbler(k, x + dx + 0.27, 0.77, row - 0.25);
      }
      k.ibox('glow', 0xffd18c, x, 0.83, row, 0.07, 0.09, 0.07);
      k.icyl('metal', 0xb7bdc0, x, 0.79, row, 0.035, 0.04);
      k.solid(x, row, 1.86, 1.24);
      // Two black pendants over each table.
      for (const dx of [-0.85, 0.85]) pendant(k, x + dx, row, h, 2.45, 0x1e2221, 0x1a1c1d, 0.2, warm);
    }
  });

  // ---------------------------------------------- side walls and front zone
  // Left wall: green tile panel, brand board and menu lightbox.
  k.ibox('satin', 0x2f4936, -w / 2 + 0.045, 1.42, 5.5, 0.07, 2.7, 3.2);
  for (let i = 0; i < 28; i++) {
    k.ibox('satin', i % 2 ? 0x3f7140 : 0x38653a, -w / 2 + 0.09, 1.42, 3.98 + (i % 14) * 0.22, 0.04, 2.6, 0.16);
  }
  wallSign(k, (g, cw, ch) => {
    g.fillStyle = '#1d241f'; g.fillRect(0, 0, cw, ch);
    fitText(g, 'wagamama', cw / 2, ch * 0.34, cw - 160, 84, '#f7f4eb', 800);
    fitText(g, 'NOURISH THE NATION', cw / 2, ch * 0.6, cw - 260, 27, '#9fd18d', 700);
    fitText(g, 'Eat in · Take away', cw / 2, ch * 0.8, cw - 360, 23, '#c8d5c2', 600);
  }, -w / 2 + 0.085, 2.15, 5.5, 2.2, 1.3, Math.PI / 2);
  // Right wall: self-serve condiments near the door and a green waiting bench.
  {
    const x = 5.78, s = 1.62;
    k.ibox('satin', 0x242a27, x, 0.46, s, 0.64, 0.92, 1.25);
    k.ibox('satin', wood, x - 0.02, 0.96, s, 0.78, 0.06, 1.38);
    for (let i = 0; i < 3; i++) {
      k.icyl('gloss', [0x8f2f24, 0x2f2b22, 0xdfd9ca][i], x - 0.14, 1.08, s - 0.38 + i * 0.24, 0.065, 0.2);
      k.icyl('metal', 0xc0c5c8, x - 0.14, 1.2, s - 0.38 + i * 0.24, 0.04, 0.05);
    }
    for (let i = 0; i < 5; i++) k.icyl('satin', 0xe6e1d6, x - 0.14, 1.06, s + 0.38 + (i - 2) * 0.06, 0.032, 0.13);
    k.ibox('matte', 0xf0ece2, x - 0.24, 1.04, s + 0.26, 0.22, 0.12, 0.3);
    k.solid(x, s, 0.46, 0.75);
    wallSign(k, (g, cw, ch) => {
      g.fillStyle = '#1c221f'; g.fillRect(0, 0, cw, ch);
      fitText(g, 'CHILLI OIL · SOY · WATER', cw / 2, ch * 0.42, cw - 36, 34, '#f3eee4', 800);
      fitText(g, 'Help yourself · Please ask about allergies', cw / 2, ch * 0.75, cw - 60, 20, '#a9c7a2', 600);
    }, w / 2 - 0.07, 1.85, s, 1.5, 0.48, -Math.PI / 2);
  }
  k.ibox('satin', 0x2f4936, w / 2 - 0.045, 1.2, 5.35, 0.07, 2.24, 2.8);
  for (let i = 0; i < 12; i++) k.ibox('satin', i % 2 ? 0x39663a : 0x437a42, w / 2 - 0.09, 1.2, 4.1 + i * 0.22, 0.04, 2.1, 0.16);
  k.ibox('fabric', 0x3e6d3c, w / 2 - 0.35, 0.46, 5.35, 0.52, 0.12, 2.3);
  k.ibox('fabric', 0x355f34, w / 2 - 0.13, 0.86, 5.35, 0.15, 0.62, 2.3);
  k.ibox('satin', wood, w / 2 - 0.35, 0.34, 5.35, 0.56, 0.06, 2.36);
  for (const ds of [-1.05, 1.05]) k.ibox('matte', 0x1d2021, w / 2 - 0.35, 0.16, 5.35 + ds, 0.44, 0.32, 0.06);
  k.solid(w / 2 - 0.35, 5.35, 0.36, 1.2);
  wallSign(k, (g, cw, ch) => {
    g.fillStyle = '#1c221f'; g.fillRect(0, 0, cw, ch);
    g.fillStyle = '#6fbf5b'; g.fillRect(0, 0, cw, 10);
    fitText(g, 'EAT IN OR TAKE AWAY', cw / 2, ch * 0.42, cw - 50, 38, '#f2efe5', 800);
    fitText(g, 'Freshly cooked · Made to order', cw / 2, ch * 0.76, cw - 90, 22, '#aac9a3', 600);
  }, w / 2 - 0.085, 2.18, 5.35, 2.3, 0.62, -Math.PI / 2);
  // Left-front menu stand and the host / welcome podium.
  {
    const x = -2.05, s = 1.34;
    k.ibox('matte', 0x1c201e, x, 0.5, s, 0.5, 0.98, 0.07, -0.2);
    wallSign(k, (g, cw, ch) => {
      g.fillStyle = '#1c221f'; g.fillRect(0, 0, cw, ch);
      g.strokeStyle = '#6fbf5b'; g.lineWidth = 8; g.strokeRect(8, 8, cw - 16, ch - 16);
      fitText(g, 'wagamama', cw / 2, 82, cw - 50, 60, '#f5f2e9', 800);
      g.fillStyle = '#6fbf5b'; g.fillRect(50, 124, cw - 100, 4);
      ['ramen', 'teppanyaki', 'curry', 'salads', 'rice bowls', 'desserts'].forEach((line, i) =>
        fitText(g, line, cw / 2, 176 + i * 44, cw - 80, 28, '#d7e6d0', 600));
    }, x - 0.025, 0.98, s - 0.055, 0.46, 0.92, -0.2);
    k.solid(x, s, 0.34, 0.24);
  }
  {
    const x = -5.38, s = 1.52;
    k.ibox('satin', 0x242a27, x, 0.53, s, 0.62, 1.0, 0.7);
    k.ibox('satin', wood, x, 1.06, s, 0.76, 0.06, 0.84);
    k.ibox('satin', 0xf0ece1, x, 1.12, s, 0.34, 0.09, 0.44);
    k.ibox('matte', 0x2a2f2c, x, 1.23, s, 0.06, 0.2, 0.24, 0.25);
    k.ibox('glow', 0x78e07c, x - 0.1, 1.43, s, 0.04, 0.04, 0.04);
    k.solid(x, s, 0.45, 0.46);
    wallSign(k, (g, cw, ch) => {
      g.fillStyle = '#1a211e'; g.fillRect(0, 0, cw, ch);
      fitText(g, 'KONNICHIWA', cw / 2, ch * 0.4, cw - 60, 52, '#f4f0e6', 800);
      fitText(g, 'PLEASE WAIT TO BE SEATED', cw / 2, ch * 0.72, cw - 70, 24, '#a9c8a2', 700);
    }, -w / 2 + 0.08, 2.15, 1.55, 1.7, 0.46, Math.PI / 2);
  }
  // Ceiling vents and point lights.
  for (const [x, s] of [[-4.7, 1.5], [4.8, 3.5], [-3.8, 8.6], [3.8, 8.6], [0, 2.0], [0, 5.4]]) {
    k.ibox('matte', 0x7d8588, x, h - 0.05, s, 0.8, 0.08, 0.8);
  }
  k.lamp(0xffe3bd, 10, 10, -3.3, 2.85, 4.3);
  k.lamp(0xffe3bd, 10, 10, 3.3, 2.85, 4.3);
  k.lamp(0xffe2b8, 10, 10, 0, 2.85, 7.9);

  return finishRoom(base);
}

// ------------------------------------------------------------------- Prezzo

function buildPrezzo(spec, surfaces) {
  const base = baseRoom(spec, surfaces, { openingHalf: spec.doorHalf ?? 1.0, glazed: true, frame: 0x211d1b, ceiling: 0x2d2220 });
  const { kit: k, S, w, d, h } = base;
  const burgundy = 0x7a2f33, darkWood = 0x33241f, brass = 0xb69962, cream = 0xe6dccb, warm = 0xffd6a0;
  doormat(k, 'PREZZO', 'ITALIAN KITCHEN · UNIT 66', '#e2b46c', 2.0, 0.8);

  // Feature timber beams, warm downlights and ducts.
  for (const s of [2.0, 4.6, 7.1]) k.ibox('satin', 0x3b2a24, 0, h - 0.2, s, w - 0.5, 0.24, 0.26);
  k.ibox('satin', 0x4b413b, 0, h - 0.52, 4.5, 0.62, 0.4, 8.0);
  for (const [x, s] of [[-3.8, 2.2], [3.8, 2.2], [-3.0, 6.3], [3.0, 6.3], [0, 2.4], [0, 5.8]]) {
    k.ibox('glow', 0xffe2b4, x, h - 0.07, s, 0.34, 0.035, 0.34);
    k.ibox('matte', 0x1f1a18, x, h - 0.03, s, 0.46, 0.04, 0.46);
  }

  // ---------------------------------------------- back bar and pizza oven
  const backS = d - 0.08;
  k.ibox('satin', 0x2a201d, 0, 1.95, backS, 6.8, 2.5, 0.08);
  k.ibox('glow', 0xffc27c, 0, 1.94, backS - 0.055, 6.2, 1.72, 0.035);
  k.ibox('satin', 0x3f2b25, 0, 1.94, backS - 0.02, 6.6, 2.1, 0.05);
  // Backlit shelves with wine, spirits and glassware.
  for (let lvl = 0; lvl < 3; lvl++) {
    const y = 1.22 + lvl * 0.48;
    k.ibox('satin', darkWood, 0, y, backS - 0.18, 6.3, 0.045, 0.3);
    k.ibox('glow', 0xffcf8d, 0, y - 0.035, backS - 0.12, 6.15, 0.016, 0.035);
    for (let i = 0; i < 21; i++) {
      const c = [0x315b45, 0x7b3a2d, 0x36597a, 0xd1a04f, 0x41614f, 0xad7c48][(i + lvl * 2) % 6];
      k.icyl('gloss', c, -2.9 + i * 0.29, y + 0.19, backS - 0.2, 0.042, 0.3);
      k.icyl('gloss', c, -2.9 + i * 0.29, y + 0.36, backS - 0.2, 0.018, 0.11);
      k.icyl('metal', 0xd1c19e, -2.9 + i * 0.29, y + 0.42, backS - 0.2, 0.022, 0.025);
    }
  }
  for (let i = 0; i < 14; i++) k.icone('gloss', 0xd7e7ec, -2.75 + i * 0.42, 2.55, backS - 0.22, 0.055, 0.17, Math.PI);
  k.ibox('metal', 0xbac1c5, 0, 2.72, backS - 0.22, 5.9, 0.035, 0.035);
  // Back counter and bar counter.
  k.ibox('satin', darkWood, 0, 0.48, backS - 0.42, 6.5, 0.94, 0.56);
  k.ibox('satin', 0xd8c6ab, 0, 0.98, backS - 0.42, 6.6, 0.06, 0.62);
  k.ibox('satin', 0x2a1e1b, 0, 0.55, 7.78, 6.6, 1.1, 0.68);
  for (let i = 0; i < 25; i++) k.ibox('satin', i % 4 === 0 ? 0x5e3d2d : i % 4 === 1 ? 0x9b3d41 : 0x37251f, -3.1 + i * 0.258, 0.58, 7.43, 0.19, 0.94, 0.04);
  k.ibox('satin', 0xe2d7c7, 0, 1.13, 7.78, 6.86, 0.07, 0.88);
  k.ibox('matte', 0x1f1816, 0, 0.08, 7.78, 6.7, 0.16, 0.72);
  k.ibox('glow', 0xffc36d, 0, 0.18, 7.41, 6.3, 0.025, 0.025);
  k.irod('metal', brass, -3.2, 0.24, 7.3, 3.2, 0.24, 7.3, 0.028);
  // Bar top: bottles, glasses, cocktail shaker, beer fonts, POS.
  for (const x of [-2.65, -2.25, -1.85]) {
    k.icyl('metal', 0xc4cacd, x, 1.31, 7.75, 0.035, 0.3);
    k.ibox('satin', 0x1d1c1b, x, 1.49, 7.75, 0.08, 0.12, 0.16, 0.2);
    k.ibox('satin', 0x2c2420, x, 1.2, 7.64, 0.2, 0.035, 0.24);
  }
  for (let i = 0; i < 7; i++) {
    const x = 0.75 + (i % 4) * 0.23;
    k.icyl('gloss', [0x37644d, 0x7a3c2e, 0xbc8c4e, 0x355774][i % 4], x, 1.36 + Math.floor(i / 4) * 0.02, 7.88 - Math.floor(i / 4) * 0.14, 0.042, 0.3);
  }
  for (let i = 0; i < 4; i++) k.icyl('gloss', 0xd8e7ec, 2.3 + i * 0.15, 1.25, 7.62, 0.05, 0.12);
  k.icyl('metal', 0xc0c6c9, 2.95, 1.3, 7.72, 0.055, 0.2);
  k.icone('metal', 0xc8ced1, 2.95, 1.45, 7.72, 0.06, 0.1);
  k.ibox('satin', 0x1e1c1b, 1.95, 1.34, 7.8, 0.38, 0.34, 0.08, 0.15);
  k.ibox('glow', 0x7fc5ee, 1.93, 1.35, 7.75, 0.3, 0.25, 0.02, 0.15);
  k.solid(-0.45, 7.86, 4.15, 1.12);
  // High stools at the bar.
  for (const x of [-2.4, -0.8, 0.8, 2.4]) {
    k.icyl('fabric', 0x6f2b30, x, 0.78, 7.08, 0.18, 0.075);
    k.icyl('fabric', 0x63262b, x, 1.02, 7.24, 0.18, 0.34);
    k.icyl('metal', brass, x, 0.38, 7.08, 0.035, 0.76);
    k.icyl('metal', brass, x, 0.025, 7.08, 0.21, 0.05);
    k.iring('metal', brass, x, 0.3, 7.08, 0.15, 1.0, Math.PI / 2);
  }
  wallSign(k, (g, cw, ch) => {
    g.fillStyle = '#241a18'; g.fillRect(0, 0, cw, ch);
    g.fillStyle = '#b99a61'; g.fillRect(0, 0, cw, 10);
    fitText(g, 'PREZZO', cw * 0.38, ch * 0.46, cw * 0.56, 92, '#f3ead8', 800);
    fitText(g, 'ITALIAN KITCHEN', cw * 0.78, ch * 0.52, cw * 0.38, 28, '#deb97c', 700);
  }, 0, 3.04, backS - 0.13, 4.6, 0.56, 0);

  // Copper pizza oven at the left rear, with its glowing mouth and stone base.
  {
    const x = -5.15, s = 7.95;
    k.ibox('satin', 0xd8ccbc, x, 0.48, s, 1.2, 0.96, 1.45);
    k.ibox('matte', 0x3b2f29, x, 0.06, s, 1.24, 0.12, 1.5);
    k.iball('metal', 0xb9713e, x, 1.45, s, 1.28, 0.95, 1.5);
    k.ibox('satin', 0xc9bda9, x, 0.98, s, 1.3, 0.08, 1.52);
    // Mouth and inner glow facing the dining room (+x).
    k.ibox('matte', 0x1b1411, x + 0.59, 1.34, s, 0.1, 0.42, 0.72);
    k.ibox('glow', 0xff8e3d, x + 0.64, 1.3, s, 0.025, 0.27, 0.56);
    k.ibox('glow', 0xffd37e, x + 0.68, 1.23, s, 0.02, 0.06, 0.22);
    k.ibox('metal', 0xb3b9bd, x + 0.68, 1.05, s, 0.04, 0.05, 0.86);
    // Pizza peel and stacked boxes.
    k.irod('metal', 0xb9c0c4, x + 0.5, 1.24, s + 0.9, x + 0.9, 1.7, s + 0.45, 0.022);
    k.ibox('metal', 0xb9c0c4, x + 0.87, 1.69, s + 0.48, 0.26, 0.018, 0.3, -0.3);
    for (let i = 0; i < 5; i++) k.ibox('satin', 0xd6c7b0, x + 0.32, 1.02 + i * 0.045, s - 1.0, 0.48, 0.04, 0.5);
    k.solid(x, s, 0.68, 0.78);
    wallSign(k, (g, cw, ch) => {
      g.fillStyle = '#2a1d1a'; g.fillRect(0, 0, cw, ch);
      fitText(g, 'FORNO', cw / 2, ch * 0.42, cw - 80, 58, '#f2e6d2', 800);
      fitText(g, 'PIZZA NAPOLETANA', cw / 2, ch * 0.74, cw - 80, 26, '#e0b474', 700);
    }, -w / 2 + 0.08, 2.55, 7.95, 1.5, 0.58, Math.PI / 2);
  }

  // ---------------------------------------------- banquette and left tables
  const benchX = -5.55, benchS = 4.15, benchLen = 3.7;
  k.ibox('satin', 0x2e211d, benchX, 0.23, benchS, 0.62, 0.46, benchLen);
  k.ibox('fabric', burgundy, benchX + 0.14, 0.51, benchS, 0.78, 0.14, benchLen);
  k.ibox('fabric', burgundy, benchX - 0.2, 0.9, benchS, 0.18, 0.84, benchLen);
  for (let s = 2.55; s <= 5.85; s += 0.46) k.ibox('satin', 0x5e2227, benchX - 0.1, 0.92, s, 0.025, 0.72, 0.04);
  k.ibox('satin', 0x241916, benchX - 0.2, 1.35, benchS, 0.22, 0.06, benchLen + 0.04);
  k.solid(-5.48, benchS, 0.45, benchLen / 2 + 0.04);
  for (const s of [2.95, 4.15, 5.35]) {
    roundTable(k, -4.36, s, 0.42, 0.74, 0xe2d8c8, 0x2b1f1c);
    tableSetting(k, -4.36, s, burgundy);
    tuftedChair(k, -3.3, s, 0x7a2f33, -Math.PI / 2, brass);
    pendant(k, -4.36, s, h, 2.36, 0x5e2428, 0x1c1817, 0.17, warm);
  }
  // ---------------------------------------------- free-standing right tables
  for (const s of [2.85, 5.2]) {
    roundTable(k, 3.95, s, 0.42, 0.74, 0xe2d8c8, 0x2b1f1c);
    tableSetting(k, 3.95, s, burgundy);
    tuftedChair(k, 2.92, s, 0x7a2f33, Math.PI / 2, brass);
    tuftedChair(k, 4.98, s, 0x7a2f33, -Math.PI / 2, brass);
    pendant(k, 3.95, s, h, 2.36, 0x5e2428, 0x1c1817, 0.17, warm);
  }
  // Right wall: wine shelves and a chalkboard.
  {
    const x = 5.68, s = 5.25, len = 2.1;
    k.ibox('satin', 0x2b201c, x + 0.14, 1.3, s, 0.26, 2.3, len);
    for (let lvl = 0; lvl < 4; lvl++) {
      const y = 0.55 + lvl * 0.46;
      k.ibox('satin', darkWood, x, y, s, 0.4, 0.04, len - 0.08);
      k.ibox('glow', 0xffcc85, x - 0.1, y - 0.035, s, 0.035, 0.016, len - 0.18);
      for (let i = 0; i < 8; i++) {
        k.icyl('gloss', [0x315b45, 0x7a3a2d, 0x355774, 0xcaa152, 0x42614f][(i + lvl) % 5], x - 0.01, y + 0.19, s - 0.9 + i * 0.258, 0.046, 0.31);
        k.icyl('gloss', [0x315b45, 0x7a3a2d, 0x355774, 0xcaa152, 0x42614f][(i + lvl) % 5], x - 0.01, y + 0.38, s - 0.9 + i * 0.258, 0.018, 0.12);
      }
    }
    k.solid(x, s, 0.3, len / 2 + 0.04);
    wallSign(k, (g, cw, ch) => {
      g.fillStyle = '#e4dac9'; g.fillRect(0, 0, cw, ch);
      g.fillStyle = '#2c1f1b'; g.fillRect(0, 0, cw, 86);
      fitText(g, 'VINI & COCKTAIL', cw / 2, 44, cw - 50, 44, '#f2e9d8', 800);
      fitText(g, 'Italian wines by the glass', cw / 2, 134, cw - 70, 28, '#3d2c26', 700);
      for (let i = 0; i < 7; i++) {
        g.fillStyle = i % 2 ? '#d3c5ad' : '#c8b89f'; g.fillRect(34, 188 + i * 40, cw - 68, 24);
        g.fillStyle = '#5d4a3f'; g.fillRect(46, 196 + i * 40, 150, 8); g.fillRect(cw - 110, 196 + i * 40, 54, 8);
      }
    }, w / 2 - 0.06, 1.88, 1.6, 1.1, 1.4, -Math.PI / 2);
  }
  // Waiter station on the left front, and a welcome podium beside the door.
  {
    const x = -5.46, s = 1.45;
    k.ibox('satin', 0x32221d, x, 0.48, s, 0.68, 0.94, 1.02);
    k.ibox('satin', 0xe0d4c2, x, 0.97, s, 0.8, 0.055, 1.12);
    for (let i = 0; i < 5; i++) k.icyl('satin', 0xf0ece4, x, 1.02 + i * 0.018, s - 0.36, 0.13, 0.016);
    for (let i = 0; i < 4; i++) k.ibox('fabric', burgundy, x, 1.04 + i * 0.03, s + 0.05 + (i % 2) * 0.02, 0.28, 0.035, 0.34, 0.1);
    k.ibox('matte', 0xece6d8, x - 0.1, 1.14, s + 0.32, 0.32, 0.025, 0.42);
    for (let i = 0; i < 4; i++) k.irod('metal', 0xc8cdd0, x - 0.2 + i * 0.08, 1.165, s + 0.15, x - 0.2 + i * 0.08, 1.175, s + 0.48, 0.009);
    k.ibox('matte', 0xe7e1d7, x, 0.5, s - 0.54, 0.5, 0.78, 0.05, 0);
    k.solid(x, s, 0.5, 0.62);
    wallSign(k, (g, cw, ch) => {
      g.fillStyle = '#231a18'; g.fillRect(0, 0, cw, ch);
      g.strokeStyle = '#b99a61'; g.lineWidth = 8; g.strokeRect(8, 8, cw - 16, ch - 16);
      fitText(g, 'PREZZO', cw / 2, 150, cw - 100, 80, '#f3ebd9', 800);
      fitText(g, 'BUON APPETITO', cw / 2, 246, cw - 130, 34, '#e2b77b', 700);
      ['Pasta fresca', 'Pizza dal forno', 'Dolci'].forEach((t, i) => fitText(g, t, cw / 2, 330 + i * 46, cw - 160, 28, '#e8dfcd', 600));
    }, -w / 2 + 0.08, 1.95, 1.5, 1.65, 1.25, Math.PI / 2);
  }
  {
    const x = 2.02, s = 1.26;
    k.ibox('satin', 0x2b1f1c, x, 0.55, s, 0.46, 1.1, 0.18);
    k.ibox('satin', 0x2b1f1c, x, 0.06, s, 0.62, 0.12, 0.52);
    k.ibox('satin', 0xe1d5c3, x, 1.13, s, 0.52, 0.035, 0.34);
    k.ibox('matte', 0xe8decb, x, 1.24, s - 0.06, 0.3, 0.2, 0.03, -0.3);
    k.ibox('matte', 0x1f1917, x + 0.02, 1.24, s - 0.075, 0.2, 0.12, 0.02, -0.3);
    k.solid(x, s, 0.34, 0.3);
  }
  // Small details: candles, menu holders, staff bell on bar, coat hooks.
  for (const x of [-2.9, 2.9]) {
    k.ibox('glow', 0xffd18c, x, 1.2, 7.78, 0.065, 0.1, 0.065);
    k.icyl('metal', 0xb9c0c4, x, 1.16, 7.78, 0.035, 0.04);
  }
  k.ibox('satin', 0x1d1b1a, 1.3, 1.25, 7.92, 0.34, 0.28, 0.08, -0.18);
  k.ibox('glow', 0x86c9ee, 1.28, 1.26, 7.86, 0.27, 0.2, 0.02, -0.18);
  // Ceiling vents.
  for (const [x, s] of [[-4.6, 1.3], [4.7, 1.2], [-3.8, 8.4], [3.9, 8.4], [0, 3.8], [0, 6.4]]) {
    k.ibox('matte', 0x7f8283, x, h - 0.04, s, 0.74, 0.08, 0.74);
  }
  k.lamp(0xffdcae, 10, 10, -3.1, 2.85, 4.1);
  k.lamp(0xffdcae, 10, 10, 3.1, 2.85, 4.1);
  k.lamp(0xffd9a6, 10, 10, 0, 2.85, 7.6);

  return finishRoom(base);
}

function tuftedChair(kit, x, s, colour, ry, frame = 0xb69962) {
  const P = (finish, c, lx, y, ls, ww, hh, dd, lr = 0) => propBox(kit, finish, c, x, s, ry, lx, y, ls, ww, hh, dd, lr);
  P('fabric', colour, 0, 0.47, 0, 0.5, 0.1, 0.5);
  P('fabric', colour, 0, 0.76, 0.25, 0.5, 0.48, 0.1);
  P('satin', frame, 0, 0.93, 0.25, 0.52, 0.04, 0.12);
  for (const side of [-1, 1]) {
    P('fabric', colour, side * 0.26, 0.6, 0.02, 0.055, 0.32, 0.45);
    propBox(kit, 'metal', frame, x, s, ry, side * 0.21, 0.22, -0.2, 0.032, 0.44, 0.032);
    propBox(kit, 'metal', frame, x, s, ry, side * 0.21, 0.22, 0.2, 0.032, 0.44, 0.032);
  }
  kit.solidAt(x, s, ry, 0.32, 0.32);
}

function tableSetting(kit, x, s, burgundy) {
  for (const dx of [-0.24, 0.24]) {
    plate(kit, x + dx, 0.765, s);
    kit.ibox('fabric', burgundy, x + dx * 0.65, 0.795, s - 0.23, 0.09, 0.05, 0.14);
    kit.ibox('metal', 0xc8cccf, x + dx - 0.16, 0.768, s - 0.03, 0.012, 0.008, 0.17, 0.1);
    kit.ibox('metal', 0xc8cccf, x + dx + 0.16, 0.768, s - 0.03, 0.012, 0.008, 0.17, -0.1);
  }
  kit.ibox('glow', 0xffd18c, x, 0.8, s, 0.06, 0.1, 0.06);
  kit.icyl('metal', 0xb8bec2, x, 0.765, s, 0.06, 0.025);
  for (const dx of [-0.25, 0.25]) {
    kit.icyl('gloss', 0xb9d0d8, x + dx, 0.845, s + 0.22, 0.026, 0.075);
    kit.icyl('gloss', 0xb9d0d8, x + dx, 0.905, s + 0.22, 0.03, 0.06);
  }
}

// ---------------------------------------------------------------- GAP Outlet

function buildGap(spec, surfaces) {
  const base = baseRoom(spec, surfaces, { openingHalf: spec.doorHalf ?? 1.5, glazed: true, frame: 0x0f1f3a, ceiling: 0xe9e8e3 });
  const { kit: k, S, w, d, h } = base;
  const navy = 0x13294f, navyDark = 0x0d1c36, white = 0xf1f1ee, pale = 0xe5e4de, red = 0xc8102e;
  const denims = [0x273f60, 0x36577a, 0x4c6f93, 0x1d2e47, 0x6c8dab, 0x2f4c6c];
  const tops = [0xb8373a, 0xe4e1d8, 0x202c42, 0x4e7b58, 0xd8aa4d, 0x7a4d72, 0x243e63, 0xe9dfca];
  doormat(k, 'GAP OUTLET', 'UNIT 80 · DENIM · KIDS · MEN · WOMEN', '#c8102e', 2.8, 0.9);

  // Navy wall bands, ceiling tracks and a bright retail grid.
  for (const side of [-1, 1]) {
    k.ibox('satin', navy, side * (w / 2 - 0.035), 3.06, d / 2, 0.055, 0.5, d - 0.3);
    k.ibox('matte', 0x9a9fa3, side * (w / 2 - 0.03), 0.08, d / 2, 0.045, 0.16, d - 0.2);
  }
  k.ibox('satin', navy, 0, 3.06, d - 0.04, w - 0.4, 0.5, 0.06);
  for (const s of [2.0, 4.4, 6.8, 8.9]) {
    k.ibox('matte', 0x25292c, 0, h - 0.09, s, w - 1.2, 0.06, 0.1);
    for (let x = -w / 2 + 1.1; x <= w / 2 - 1.1; x += 1.9) {
      k.ibox('glow', 0xf7f8f8, x, h - 0.14, s, 0.36, 0.045, 0.3);
      k.ibox('matte', 0x17191b, x, h - 0.22, s, 0.1, 0.14, 0.1);
    }
  }
  for (const x of [-3.4, 0, 3.4]) {
    k.ibox('glow', 0xf4f6f7, x, h - 0.05, 5.4, 0.3, 0.03, 5.4);
    k.ibox('matte', 0x262a2d, x, h - 0.02, 5.4, 0.4, 0.035, 5.5);
  }

  // ------------------------------------------- fitting rooms (rear)
  {
    const fitS = 9.55, bay = 2.1, left = -5.25;
    k.ibox('satin', 0xf0efeb, 0, 1.27, d - 0.45, 9.6, 2.54, 0.12);
    for (let i = 0; i <= 5; i++) {
      const x = left + i * bay;
      k.ibox('satin', 0xf4f3ef, x, 1.28, fitS + 0.52, 0.09, 2.56, 1.08);
    }
    k.ibox('satin', 0x2d3136, 0, 2.6, fitS - 0.03, 10.62, 0.16, 0.14);
    for (let i = 0; i < 5; i++) {
      const x = left + (i + 0.5) * bay;
      // Navy curtain, with a slightly open gap on the middle cubicle.
      const gap = i === 2 ? 0.16 : 0.04;
      for (const side of [-1, 1]) {
        const cw = (bay - 0.16 - gap) / 2;
        const cx = x + side * (gap / 2 + cw / 2);
        k.ibox('fabric', navy, cx, 1.29, fitS - 0.04, cw, 2.34, 0.05);
        for (let j = -2; j <= 2; j++) k.ibox('fabric', navyDark, cx + j * cw / 6, 1.29, fitS - 0.075, 0.03, 2.3, 0.025);
        k.ibox('metal', 0xc4c9cd, cx, 2.46, fitS - 0.04, cw, 0.03, 0.04);
      }
      // Number disc, mirror, bench and hook inside each cubicle.
      k.icyl('satin', 0xf4f3ee, x, 2.33, fitS - 0.11, 0.13, 0.025, Math.PI / 2);
      wallSign(k, (g, cw, ch) => {
        g.fillStyle = '#f2f1ed'; g.fillRect(0, 0, cw, ch);
        fitText(g, String(i + 1), cw / 2, ch / 2 + 4, cw - 20, 160, '#152b50', 900);
      }, x, 2.33, fitS - 0.135, 0.2, 0.2, 0); // thin numbering card on the curtain line
      k.ibox('satin', 0xd8d2c4, x, 0.44, fitS + 0.72, 1.0, 0.07, 0.42);
      for (const dx of [-0.4, 0.4]) k.ibox('matte', 0x26292c, x + dx, 0.21, fitS + 0.72, 0.07, 0.42, 0.36);
      k.ibox('glass', 0xc7dbe4, x, 1.55, d - 0.28, 0.72, 1.55, 0.025);
      k.ibox('matte', 0x20262c, x, 1.55, d - 0.25, 0.82, 1.65, 0.03);
      k.ibox('metal', 0xc6cbcf, x - 0.62, 1.85, fitS + 0.95, 0.14, 0.08, 0.05);
      k.ibox('glow', 0xf6f5f0, x, 2.5, fitS + 0.75, 0.45, 0.035, 0.45);
    }
    k.solid(0, fitS + 0.52, 5.1, 0.62);
    wallSign(k, (g, cw, ch) => {
      g.fillStyle = '#13294f'; g.fillRect(0, 0, cw, ch);
      fitText(g, 'FITTING ROOMS', cw * 0.36, ch * 0.48, cw * 0.5, 52, '#ffffff', 800);
      fitText(g, '5 CUBICLES · PLEASE ASK A TEAM MEMBER FOR HELP', cw * 0.74, ch * 0.52, cw * 0.46, 21, '#c8d3e4', 700);
    }, 0, 2.74, fitS - 0.12, 6.6, 0.52, 0);
    // Side wall sale signage beside the fitting rooms.
    wallSign(k, (g, cw, ch) => {
      g.fillStyle = '#c8102e'; g.fillRect(0, 0, cw, ch);
      fitText(g, 'SALE', cw / 2, ch * 0.32, cw - 80, 96, '#ffffff', 900);
      fitText(g, 'UP TO 50% OFF', cw / 2, ch * 0.58, cw - 60, 44, '#ffffff', 800);
      fitText(g, 'SELECTED STYLES · OUTLET PRICES', cw / 2, ch * 0.82, cw - 70, 20, '#ffe2e5', 700);
    }, -w / 2 + 0.07, 2.1, 8.65, 1.55, 1.9, Math.PI / 2);
    wallSign(k, (g, cw, ch) => {
      g.fillStyle = '#13294f'; g.fillRect(0, 0, cw, ch);
      fitText(g, 'GAP OUTLET', cw / 2, ch * 0.3, cw - 80, 60, '#ffffff', 800);
      fitText(g, 'DENIM · KIDS · MEN · WOMEN', cw / 2, ch * 0.62, cw - 90, 27, '#d7dfeb', 700);
      fitText(g, 'UNIT 80', cw / 2, ch * 0.86, cw - 260, 22, '#9cb0cc', 700);
    }, 0, 3.33, d - 0.16, 5.2, 0.7, 0);
  }

  // ------------------------------------------- cash wrap (right front)
  {
    const x = 5.25, s = 2.4, len = 2.4;
    k.ibox('satin', navy, x, 0.52, s, 0.72, 1.02, len);
    k.ibox('satin', navyDark, x, 0.08, s, 0.66, 0.16, len - 0.04);
    k.ibox('satin', white, x - 0.02, 1.06, s, 0.92, 0.06, len + 0.12);
    k.ibox('satin', 0xe3e2dd, x - 0.39, 0.55, s, 0.04, 0.84, len - 0.2);
    k.ibox('glow', 0xf5f6f4, x - 0.37, 0.18, s, 0.025, 0.03, len - 0.24);
    // Two tills with screens, card readers and folded stock.
    for (const ds of [-0.68, 0.5]) {
      k.ibox('satin', 0x22262a, x + 0.04, 1.26, s + ds, 0.08, 0.4, 0.42, 0.16);
      k.ibox('glow', 0x86c7ee, x - 0.02, 1.27, s + ds, 0.02, 0.32, 0.34, 0.16);
      k.ibox('satin', 0x272c30, x - 0.24, 1.115, s + ds - 0.3, 0.2, 0.08, 0.14);
      k.ibox('glow', 0x5fd08b, x - 0.24, 1.16, s + ds - 0.34, 0.1, 0.012, 0.04);
    }
    foldStack(k, x - 0.16, 1.095, s, 0.5, 0.4, denims.slice(0, 4), 3, 0.46, 0.32, 0.06);
    foldStack(k, x - 0.19, 1.095, s + 1.02, 0.46, 0.36, tops, 2, 0.42, 0.3, -0.1);
    for (let i = 0; i < 3; i++) k.ibox('matte', 0xdfbba6, x - 0.25, 1.095 + i * 0.015, s - 1.0, 0.3, 0.02, 0.4);
    k.solid(x, s, 0.62, len / 2 + 0.1);
    // Back wall shelving / bag storage behind the till.
    k.ibox('satin', 0xe6e5e0, w / 2 - 0.2, 1.75, s, 0.34, 1.5, 2.3);
    for (let lvl = 0; lvl < 3; lvl++) {
      k.ibox('satin', white, w / 2 - 0.24, 1.12 + lvl * 0.44, s, 0.38, 0.035, 2.2);
      for (let i = 0; i < 5; i++) k.ibox('satin', i % 2 ? 0xd7d9da : navy, w / 2 - 0.28, 1.22 + lvl * 0.44, s - 0.86 + i * 0.43, 0.26, 0.16 + (i % 3) * 0.05, 0.34);
    }
    wallSign(k, (g, cw, ch) => {
      g.fillStyle = '#13294f'; g.fillRect(0, 0, cw, ch);
      fitText(g, 'CASH WRAP', cw / 2, ch * 0.42, cw - 60, 40, '#ffffff', 800);
      fitText(g, 'CARD · CONTACTLESS · GIFT CARDS', cw / 2, ch * 0.74, cw - 90, 21, '#c8d3e4', 700);
    }, w / 2 - 0.05, 2.77, s, 1.95, 0.34, -Math.PI / 2);
    // Queue posts.
    for (const ds of [-0.9, 0.9]) {
      k.icyl('metal', 0xb9bfc4, 4.25, 0.5, s + ds, 0.035, 1.0);
      k.icyl('satin', 0x262b30, 4.25, 0.62, s + ds, 0.16, 0.05);
      k.icyl('satin', 0x262b30, 4.25, 0.02, s + ds, 0.19, 0.04);
    }
    k.irod('fabric', 0x1d3358, 4.25, 0.86, s - 0.9, 4.25, 0.86, s + 0.9, 0.018);
    k.solid(4.25, s, 0.2, 1.05);
  }

  // ------------------------------------------- mannequins (left front)
  function mannequin(x, s, top, bottom, dress = false) {
    k.ibox('satin', 0xe0d3ba, x, 0.05, s, 0.68, 0.1, 0.68);
    k.icyl('metal', 0x8c9297, x, 0.42, s, 0.028, 0.64);
    k.icyl('metal', 0x8c9297, x, 0.11, s, 0.2, 0.03);
    for (const dx of [-0.11, 0.11]) {
      k.irod('fabric', bottom, x, 0.86, s, x + dx, 0.68, s, 0.085);
      k.irod('fabric', bottom, x + dx, 0.68, s, x + dx, 0.18, s, 0.072);
      k.ibox('fabric', bottom, x + dx, 0.15, s - 0.05, 0.16, 0.07, 0.3);
    }
    if (dress) {
      k.icone('fabric', top, x, 1.12, s, 0.32, 0.66);
      k.icyl('fabric', top, x, 0.94, s, 0.26, 0.36);
    } else {
      k.ibox('fabric', bottom, x, 0.95, s, 0.38, 0.24, 0.24);
      k.ibox('fabric', top, x, 1.24, s, 0.44, 0.52, 0.26);
    }
    for (const side of [-1, 1]) {
      k.irod('fabric', top, x + side * 0.21, 1.42, s, x + side * 0.35, 1.05, s, 0.06);
      k.irod('fabric', top, x + side * 0.35, 1.05, s, x + side * 0.36, 0.82, s, 0.05);
    }
    k.icyl('satin', 0xe9e2d7, x, 1.6, s, 0.08, 0.16);
    k.iball('satin', 0xe9e2d7, x, 1.78, s, 0.24, 0.3, 0.26);
    k.solid(x, s, 0.38, 0.38);
  }
  mannequin(-5.15, 1.85, 0xe7e2d8, 0x2a456a);
  mannequin(-4.2, 1.5, 0x20365c, 0x314d6f);
  mannequin(-3.15, 1.85, 0xb93c3c, 0x222e46, false);
  wallSign(k, (g, cw, ch) => {
    g.fillStyle = '#f0f0ec'; g.fillRect(0, 0, cw, ch);
    g.fillStyle = '#13294f'; g.fillRect(0, 0, cw, 96);
    fitText(g, 'GAP OUTLET', cw / 2, 48, cw - 70, 60, '#ffffff', 800);
    fitText(g, 'DENIM FOR EVERYONE', cw / 2, 160, cw - 100, 38, '#13294f', 800);
    fitText(g, 'Unit 80 · London Designer Outlet', cw / 2, 218, cw - 140, 24, '#55657e', 700);
    g.fillStyle = '#c8102e'; g.fillRect(cw * 0.2, 270, cw * 0.6, 78);
    fitText(g, 'SALE UP TO 50% OFF', cw / 2, 309, cw * 0.56, 36, '#ffffff', 800);
    g.fillStyle = '#13294f'; g.beginPath(); g.arc(cw / 2, 452, 82, 0, Math.PI * 2); g.fill();
    fitText(g, 'GAP', cw / 2, 454, 112, 54, '#ffffff', 800);
  }, -w / 2 + 0.07, 2.22, 3.05, 1.55, 2.1, Math.PI / 2);
  // A-frame sale board at the door.
  {
    const x = -1.96, s = 1.28;
    k.ibox('satin', navy, x, 0.55, s, 0.6, 1.1, 0.08, -0.2);
    wallSign(k, (g, cw, ch) => {
      g.fillStyle = '#c8102e'; g.fillRect(0, 0, cw, ch);
      fitText(g, 'SALE', cw / 2, 92, cw - 50, 86, '#ffffff', 900);
      fitText(g, 'UP TO', cw / 2, 190, cw - 110, 42, '#ffffff', 800);
      fitText(g, '50%', cw / 2, 300, cw - 80, 120, '#ffffff', 900);
      fitText(g, 'OFF', cw / 2, 410, cw - 160, 52, '#ffffff', 800);
      fitText(g, 'GAP OUTLET · UNIT 80', cw / 2, 478, cw - 100, 24, '#ffe4e7', 700);
    }, x - 0.025, 0.87, s - 0.055, 0.5, 0.82, -0.2);
    k.solid(x, s, 0.38, 0.22);
  }

  // ------------------------------------------- side-wall rails and shelves
  function wallRail(side, sMid, colourShift) {
    const x = side * (w / 2 - 0.36);
    const len = 2.2;
    k.ibox('metal', 0xb8bfc4, x, 1.86, sMid, 0.045, 0.045, len);
    for (const ds of [-len / 2 + 0.08, len / 2 - 0.08]) {
      k.ibox('metal', 0xaeb5ba, x, 1.24, sMid + ds, 0.045, 1.2, 0.045);
      k.ibox('metal', 0xaeb5ba, x - side * 0.12, 1.82, sMid + ds, 0.28, 0.045, 0.045);
    }
    for (let i = 0; i < 8; i++) {
      const ss = sMid - len / 2 + 0.2 + i * 0.256;
      const c = tops[(i + colourShift) % tops.length];
      k.irod('metal', 0xb6bcc0, x, 1.84, ss, x, 1.72, ss, 0.008);
      k.ibox('fabric', c, x, 1.38, ss, 0.42, 0.66, 0.2);
      k.ibox('fabric', shade(c, 0.88), x - side * 0.06, 1.38, ss + 0.055, 0.3, 0.56, 0.06);
      for (const dx of [-0.12, 0.12]) k.ibox('fabric', c, x + dx * 0.56, 1.64, ss, 0.12, 0.42, 0.18, dx > 0 ? 0.1 : -0.1);
    }
    // Shelf above with folded tops.
    k.ibox('satin', white, x, 2.2, sMid, 0.5, 0.045, len + 0.06);
    for (let i = 0; i < 4; i++) {
      const ss = sMid - 0.78 + i * 0.52;
      foldStack(k, x - side * 0.02, 2.225, ss, 0.44, 0.38, tops, 3, 0.4, 0.3, side > 0 ? -Math.PI / 2 : Math.PI / 2);
    }
    k.solid(x, sMid, 0.34, len / 2 + 0.06);
  }
  for (const side of [-1, 1]) {
    wallRail(side, 5.35, side > 0 ? 0 : 3);
    wallRail(side, 7.75, side > 0 ? 2 : 5);
  }

  // ------------------------------------------- centre display tables
  function denimTable(x, s, index) {
    k.ibox('satin', 0xf1f0ec, x, 0.86, s, 1.92, 0.07, 1.0);
    k.ibox('satin', 0xdcdbd6, x, 0.33, s, 1.84, 0.05, 0.92);
    for (const dx of [-0.82, 0.82]) for (const ds of [-0.38, 0.38]) k.ibox('satin', 0x25292c, x + dx, 0.43, s + ds, 0.065, 0.86, 0.065);
    // Tabletop stacks of denim and tops.
    for (let i = 0; i < 4; i++) {
      for (let j = 0; j < 2; j++) {
        const px = x - 0.69 + i * 0.46, ps = s - 0.23 + j * 0.46;
        const set = (i + j + index) % 3 === 0 ? tops : denims;
        foldStack(k, px, 0.9, ps, 0.44, 0.38, set, 3 + ((i + j) % 2), 0.42, 0.34, (i % 2 ? 0.05 : -0.04));
        k.ibox('matte', 0x2d3033, px, 0.905, ps - 0.19, 0.15, 0.09, 0.02);
        k.ibox('matte', 0xf4f3ee, px, 0.91, ps - 0.2, 0.1, 0.035, 0.012);
      }
    }
    // Lower shelf stock and a small promo card.
    for (let i = 0; i < 3; i++) {
      foldStack(k, x - 0.56 + i * 0.56, 0.355, s, 0.44, 0.38, i % 2 ? denims : tops, 3, 0.48, 0.58, 0);
    }
    k.ibox('satin', navy, x, 1.03, s, 0.52, 0.22, 0.05, 0.05);
    wallSign(k, (g, cw, ch) => {
      g.fillStyle = '#13294f'; g.fillRect(0, 0, cw, ch);
      fitText(g, index % 2 ? 'DENIM EVENT' : 'OUTLET PRICES', cw / 2, ch * 0.4, cw - 30, 34, '#ffffff', 800);
      fitText(g, index % 2 ? 'SALE UP TO 50% OFF' : 'NEW STYLES ADDED', cw / 2, ch * 0.74, cw - 50, 22, '#cfdaea', 700);
    }, x, 1.03, s - 0.03, 0.5, 0.2, 0.05);
    k.solid(x, s, 1.08, 0.64);
  }
  denimTable(-3.15, 4.15, 0);
  denimTable(3.15, 4.15, 1);
  denimTable(-3.15, 6.75, 1);
  denimTable(3.15, 6.75, 0);
  // Hanging category signs over the floor.
  const signs = [
    [-3.15, 'WOMEN', 3.2], [3.15, 'MEN', 3.2], [-3.15, 'KIDS', 5.8], [3.15, 'DENIM', 5.8]
  ];
  for (const [x, text, s] of signs) {
    const board = canvasTexture(512, 128, (g, cw, ch) => {
      g.fillStyle = '#13294f'; g.fillRect(0, 0, cw, ch);
      g.fillStyle = '#ffffff'; g.fillRect(20, ch - 18, cw - 40, 4);
      fitText(g, text, cw / 2, ch * 0.45, cw - 60, 54, '#ffffff', 800);
    });
    k.ibox('matte', 0x101b2d, x, 2.92, s, 1.3, 0.44, 0.06);
    k.sign(board, x, 2.92, s - 0.035, 1.22, 0.36, 0);
    for (const dx of [-0.45, 0.45]) k.irod('metal', 0xb3bac0, x + dx, 3.08, s, x + dx, h - 0.02, s, 0.014);
  }
  plant(k, 5.62, 5.7, 0.7, 0x2d3236, [0x4e7553, 0x5c845c, 0x406546]);
  for (const [x, s] of [[-5.2, 8.45], [5.1, 8.45], [-2.8, 2.0], [2.8, 2.0], [0, 8.3]]) {
    k.ibox('matte', 0x9da3a6, x, h - 0.03, s, 0.62, 0.07, 0.62);
  }
  k.lamp(0xf4f8ff, 11, 11, -3.4, 3.5, 4.8);
  k.lamp(0xf4f8ff, 11, 11, 3.4, 3.5, 4.8);
  k.lamp(0xf4f8ff, 10, 10, 0, 3.5, 8.0);

  return finishRoom(base);
}

// ------------------------------------------------------------------ Treatz

function buildTreatz(spec, surfaces) {
  const base = baseRoom(spec, surfaces, { openingHalf: spec.doorHalf ?? 1.0, glazed: true, frame: 0x3b102a, ceiling: 0xf6e8ef });
  const { kit: k, S, w, d, h } = base;
  const pink = 0xb21d70, magenta = 0x8f1460, blush = 0xf3c6d8, mint = 0x8ad6c8, cream = 0xfff4f8, cool = 0xdff2ff;
  const waffle = 0xd8a151, choc = 0x5c3525, berry = 0xc23a63;
  doormat(k, 'treatz', 'WAFFLES · CREPES · GELATO · MILKSHAKES', '#ffd23f', 2.0, 0.8);

  // Pink/white interior panels, strip lighting and neon.
  k.ibox('satin', blush, 0, 3.08, d - 0.04, w - 0.3, 0.24, 0.08);
  for (const side of [-1, 1]) {
    k.ibox('satin', blush, side * (w / 2 - 0.035), 1.4, d / 2, 0.055, 2.5, d - 0.2);
    k.ibox('satin', pink, side * (w / 2 - 0.03), 0.09, d / 2, 0.05, 0.18, d - 0.2);
    k.ibox('satin', cream, side * (w / 2 - 0.02), 2.7, d / 2, 0.03, 0.06, d - 0.3);
  }
  // Candy-stripe feature wall on the left, behind the gelato freezer.
  for (let i = 0; i < 16; i++) {
    k.ibox('satin', i % 2 ? 0xf6d6e2 : 0xef9fbe, -w / 2 + 0.055, 1.5, 4.0 + i * 0.205, 0.045, 2.5, 0.12);
  }
  for (const s of [1.9, 4.3, 6.5]) {
    k.ibox('glow', 0xfff3f8, 0, h - 0.06, s, w - 1.8, 0.035, 0.26);
    k.ibox('matte', 0x2c2328, 0, h - 0.02, s, w - 1.7, 0.035, 0.34);
  }

  // ------------------------------------------------ gelato freezer (left wall)
  {
    const x = -4.42, s = 4.0, len = 2.2;
    k.ibox('satin', 0xf5eef1, x, 0.48, s, 0.74, 0.94, len);
    k.ibox('satin', pink, x, 0.94, s, 0.82, 0.08, len + 0.08);
    k.box(S.glass, x, 1.25, s, 0.72, 0.035, len);
    k.box(S.glass, x + 0.37, 1.25, s, 0.025, 0.56, len);
    k.ibox('glow', 0xe8f7ff, x, 1.01, s, 0.7, 0.025, len - 0.08);
    for (let i = 0; i < 6; i++) {
      const ss = s - len / 2 + 0.25 + i * 0.34;
      k.icyl('gloss', 0xe9e4dd, x, 1.1, ss, 0.145, 0.18);
      k.icyl('gloss', [0xf0c9d8, 0x8a5a3b, 0xd9e3a1, 0xf2d58d, 0xc04a63, 0xe8e0cc][i], x, 1.2, ss, 0.135, 0.045);
      k.ibox('matte', 0xfff4f8, x + 0.1, 1.29, ss, 0.28, 0.035, 0.1, 0.1);
    }
    // Waffle cone dispenser at the front end.
    k.ibox('satin', 0x2a2427, x, 1.3, s - len / 2 - 0.18, 0.36, 0.56, 0.3);
    for (let i = 0; i < 3; i++) k.icone('satin', waffle, x, 1.27 + i * 0.03, s - len / 2 - 0.28 + i * 0.09, 0.055, 0.26, 0.2, 0, 0.15);
    k.ibox('glow', 0xffd23f, x, 1.6, s - len / 2 - 0.18, 0.34, 0.05, 0.32);
    k.solid(x, s, 0.5, len / 2 + 0.05);
    wallSign(k, (g, cw, ch) => {
      g.fillStyle = '#8f1460'; g.fillRect(0, 0, cw, ch);
      fitText(g, 'GELATO', cw / 2, ch * 0.34, cw - 80, 70, '#fff4f9', 900);
      fitText(g, 'PICK YOUR SCOOPS', cw / 2, ch * 0.62, cw - 100, 28, '#ffd23f', 800);
      fitText(g, 'Cones · Tubs · Shakes', cw / 2, ch * 0.83, cw - 160, 22, '#f6c8dd', 700);
    }, -w / 2 + 0.085, 2.2, 3.82, 1.15, 1.2, Math.PI / 2);
  }

  // ------------------------------------------------ dessert counter (rear)
  const counterS = 6.36;
  k.ibox('satin', 0x5e1443, 0, 0.48, counterS, 8.8, 0.96, 0.72);
  k.ibox('satin', cream, 0, 0.99, counterS, 8.96, 0.065, 0.86);
  for (let i = 0; i < 28; i++) {
    k.ibox('satin', i % 3 === 0 ? 0xe870a4 : i % 3 === 1 ? 0xf5d7e2 : pink, -4.25 + i * 0.315, 0.5, counterS - 0.375, 0.24, 0.82, 0.045);
  }
  k.ibox('glow', 0xffd8e8, 0, 0.15, counterS - 0.385, 8.4, 0.025, 0.025);
  k.ibox('matte', 0x26121e, 0, 0.08, counterS, 8.86, 0.16, 0.78);
  // Left: glass waffle and crepe display case with warm lights.
  {
    const x = -3.1, s = counterS, len = 2.4;
    k.ibox('satin', 0x2e2429, x, 1.08, s, 0.68, 0.09, len);
    for (const ds of [-len / 2, len / 2]) k.ibox('satin', 0x2e2429, x, 1.38, s + ds, 0.68, 0.52, 0.035);
    k.box(S.glass, x, 1.38, s, 0.025, 0.5, len);
    k.box(S.glass, x + 0.34, 1.38, s, 0.025, 0.5, len);
    k.box(S.glass, x, 1.64, s, 0.68, 0.025, len);
    k.ibox('glow', 0xffe3b5, x, 1.62, s, 0.28, 0.02, len - 0.15);
    for (let i = 0; i < 5; i++) {
      const ss = s - len / 2 + 0.27 + i * 0.47;
      k.icyl('satin', 0xf5f0e8, x - 0.03, 1.16, ss, 0.15, 0.035);
      k.ibox('satin', [waffle, choc, 0xe6b06e, 0xc48645, 0x8e4e33][i], x - 0.03, 1.2, ss, 0.22, 0.055, 0.22, 0.22);
      k.iball('gloss', [berry, 0xf0d9a2, 0x8a5636][i % 3], x + 0.08, 1.25, ss + 0.02, 0.08, 0.07, 0.08);
      k.ibox('matte', 0xfff4f8, x + 0.26, 1.2, ss, 0.02, 0.12, 0.24);
    }
    k.ibox('matte', 0xfff4f8, -3.1, 1.11, s - len / 2 - 0.16, 0.24, 0.08, 0.16);
  }
  // Centre: waffle irons, batter jugs, toppings and sprinkles.
  for (const x of [-1.2, -0.35]) {
    k.ibox('satin', 0x2e3235, x, 1.08, counterS, 0.52, 0.1, 0.48);
    k.icyl('metal', 0x9098a0, x, 1.15, counterS, 0.18, 0.045);
    k.irod('metal', 0x9aa2a8, x - 0.24, 1.14, counterS + 0.1, x - 0.52, 1.1, counterS + 0.15, 0.022);
    k.ibox('glow', 0xffb55c, x, 1.15, counterS, 0.22, 0.01, 0.22);
  }
  k.ibox('satin', 0xe9e2dd, 0.4, 1.09, counterS, 0.56, 0.16, 0.66);
  for (let i = 0; i < 6; i++) k.icyl('gloss', [0xd94c7c, 0xf0c53c, 0x7a4b35, 0x8fd1c2, 0xe6e0d4, 0x5c3525][i], 0.24 + (i % 3) * 0.16, 1.2, counterS - 0.16 + Math.floor(i / 3) * 0.26, 0.065, 0.1);
  k.ibox('satin', 0xf5f0ea, 1.22, 1.08, counterS, 0.72, 0.12, 0.6);
  for (let i = 0; i < 8; i++) k.icyl('gloss', [0xf4b6cf, 0x6e422d, 0xf1e5d3, 0xf3c84b, 0x9bd3c5, 0xce4a78, 0x8a5a3b, 0xf8f1e8][i], 1.0 + (i % 4) * 0.15, 1.18, counterS - 0.14 + Math.floor(i / 4) * 0.26, 0.062, 0.14);
  k.icyl('gloss', 0xf5f0e8, 1.8, 1.16, counterS - 0.12, 0.07, 0.26);
  k.icone('metal', 0xbfc5c9, 1.8, 1.36, counterS - 0.12, 0.07, 0.16);
  // Right: milkshake bar with blenders, syrups, cups and POS.
  {
    for (const x of [2.35, 2.78]) {
      k.ibox('satin', 0x262a2d, x, 1.25, counterS + 0.08, 0.3, 0.42, 0.3);
      k.icyl('gloss', 0x9fc5d6, x, 1.5, counterS + 0.08, 0.12, 0.2);
      k.ibox('metal', 0xbfc5c9, x, 1.66, counterS + 0.08, 0.24, 0.05, 0.24);
      k.ibox('satin', 0x22272a, x, 1.1, counterS + 0.08, 0.36, 0.08, 0.36);
    }
    for (let i = 0; i < 6; i++) {
      bottle(k, [0xe85a9a, 0xf1c33d, 0x6e422d, 0x89cfc1, 0xf0e6da, 0xc73960][i], 3.2 + (i % 3) * 0.19, 1.03, counterS - 0.16 + Math.floor(i / 3) * 0.3, 0.27, 0.042);
    }
    for (let i = 0; i < 5; i++) k.icyl('satin', i % 2 ? 0xf9e4ed : 0xf4f1ea, 3.95, 1.1 + i * 0.035, counterS - 0.12, 0.09, 0.03);
    k.ibox('satin', 0x1d2124, 3.95, 1.24, counterS + 0.2, 0.3, 0.3, 0.1, -0.15);
    k.ibox('glow', 0x86c9ee, 3.93, 1.25, counterS + 0.14, 0.24, 0.22, 0.02, -0.15);
    k.ibox('satin', 0x252a2d, 3.92, 1.09, counterS - 0.26, 0.18, 0.06, 0.13);
    k.ibox('glow', 0x5fd08a, 3.91, 1.13, counterS - 0.3, 0.09, 0.012, 0.04);
  }
  k.solid(0, 6.88, 4.55, 0.7);

  // Back wall: pink splashback, shelves of syrups and cups, and the menu.
  const backS = d - 0.08;
  k.ibox('satin', 0xf2b6cc, 0, 1.85, backS, 9.4, 1.7, 0.06);
  for (let x = -4.5; x <= 4.5; x += 0.52) k.ibox('matte', 0xe499b5, x, 1.85, backS - 0.035, 0.025, 1.66, 0.014);
  for (let y = 1.28; y <= 2.6; y += 0.42) k.ibox('matte', 0xe499b5, 0, y, backS - 0.035, 9.4, 0.025, 0.014);
  for (const y of [1.55, 2.08]) {
    k.ibox('satin', 0xf7f3f0, 0, y, backS - 0.16, 8.8, 0.04, 0.3);
    for (let i = 0; i < 14; i++) {
      const x = -4.1 + i * 0.63;
      if (y < 1.8) bottle(k, [0xe85a9a, 0xf1c33d, 0x6e422d, 0x89cfc1, 0xf0e6da, 0xc73960][i % 6], x, y + 0.02, backS - 0.17, 0.3, 0.045);
      else if (i % 3 === 0) k.icyl('satin', 0x2a2528, x, y + 0.14, backS - 0.16, 0.11, 0.24);
      else k.icyl('satin', i % 2 ? 0xf7e3ec : 0xf6f3ed, x, y + 0.1, backS - 0.16, 0.085, 0.18);
    }
  }
  wallSign(k, (g, cw, ch) => {
    g.fillStyle = '#8f1460'; g.fillRect(0, 0, cw, ch);
    g.fillStyle = '#ffd23f'; g.fillRect(0, 0, cw, 10);
    fitText(g, 'treatz', cw * 0.3, ch * 0.46, cw * 0.42, 100, '#fff4f9', 900);
    fitText(g, 'WAFFLES · CREPES · GELATO · MILKSHAKES', cw * 0.68, ch * 0.52, cw * 0.56, 28, '#ffd8e8', 800);
  }, 0, 2.92, backS - 0.1, 6.4, 0.56, 0);
  // Menu board over the pass, on the room-facing side.
  wallSign(k, (g, cw, ch) => {
    g.fillStyle = '#1b1f24'; g.fillRect(0, 0, cw, ch);
    g.fillStyle = '#ffd23f'; g.fillRect(0, 0, cw, 9);
    fitText(g, 'TREATZ MENU', cw * 0.24, ch * 0.3, cw * 0.36, 52, '#fff4f9', 900);
    const cols = [
      ['WAFFLES', 'Bubble waffle', 'Belgian waffle', 'Waffle stack'],
      ['CREPES', 'Banana & chocolate', 'Strawberry cream', 'Biscoff crunch'],
      ['GELATO', 'Single scoop', 'Double scoop', 'Sundae'],
      ['SHAKES', 'Thick shake', 'Oreo crush', 'Strawberry']
    ];
    cols.forEach((col, i) => {
      const x = cw * (0.14 + i * 0.24);
      fitText(g, col[0], x, 74, cw * 0.2, 28, '#ffd23f', 900);
      fitText(g, col[1], x, 114, cw * 0.2, 20, '#f5e8ef', 600);
      fitText(g, col[2], x, 144, cw * 0.2, 20, '#f5e8ef', 600);
      fitText(g, col[3], x, 174, cw * 0.2, 20, '#f5e8ef', 600);
    });
  }, 0, 2.64, counterS - 0.42, 5.4, 0.62, 0);

  // ------------------------------------------------ booths and tables
  // Right wall banquette with two round tables and magenta chairs.
  {
    const bx = w / 2 - 0.5, bs = 2.95, len = 2.9;
    k.ibox('satin', 0xf3dbe5, bx, 0.22, bs, 0.62, 0.44, len);
    k.ibox('fabric', 0xd85b99, bx - 0.06, 0.5, bs, 0.72, 0.15, len);
    k.ibox('fabric', 0xd85b99, bx + 0.16, 0.86, bs, 0.18, 0.8, len);
    for (let s = bs - len / 2 + 0.25; s < bs + len / 2; s += 0.4) k.ibox('fabric', 0xb63e7a, bx + 0.07, 0.88, s, 0.03, 0.72, 0.05);
    k.ibox('fabric', 0xf7dbe7, bx + 0.15, 1.28, bs, 0.2, 0.06, len + 0.02);
    k.solid(bx, bs, 0.42, len / 2 + 0.04);
    for (const s of [2.35, 3.85]) {
      roundTable(k, bx - 0.95, s, 0.39, 0.73, 0xf7f1f0, 0x34272f);
      sweetSetting(k, bx - 0.95, s);
      // Rounded tub chair facing the table.
      tubTreatz(k, bx - 1.95, s, 0xbf4b86, Math.PI / 2);
      pendant(k, bx - 0.95, s, h, 2.42, 0xd85b99, 0x24161f, 0.16, 0xffd6e5);
    }
  }
  // Left window tables with mint and pink chairs.
  for (const [x, s, cols] of [[-3.45, 2.0, [0x8ad6c8, 0xe3619f]], [-3.45, 3.65, [0xe3619f, 0x8ad6c8]]]) {
    roundTable(k, x, s, 0.36, 0.73, 0xf7f1f0, 0x34272f);
    sweetSetting(k, x, s);
    tubTreatz(k, x - 0.78, s, cols[0], Math.PI / 2);
    tubTreatz(k, x + 0.78, s, cols[1], -Math.PI / 2);
    pendant(k, x, s, h, 2.42, 0x8ad6c8, 0x24161f, 0.15, 0xffd6e5);
  }
  // Drinks fridge on the right wall, close to the counter.
  {
    const x = w / 2 - 0.35, s = 5.18;
    k.ibox('satin', 0xf1e7ec, x, 1.0, s, 0.62, 2.0, 1.0);
    k.box(S.glass, x - 0.33, 1.12, s, 0.025, 1.52, 0.84);
    k.ibox('glow', 0xe2f4ff, x - 0.29, 1.12, s, 0.025, 1.48, 0.78);
    for (let lvl = 0; lvl < 4; lvl++) {
      for (let i = 0; i < 5; i++) {
        k.icyl('gloss', [0xe85a9a, 0xf1c33d, 0x6e422d, 0x89cfc1, 0xf0e6da][(i + lvl) % 5], x - 0.3, 0.55 + lvl * 0.34, s - 0.28 + i * 0.14, 0.045, 0.22);
      }
      k.ibox('satin', 0xcfd4d7, x - 0.3, 0.45 + lvl * 0.34, s, 0.03, 0.025, 0.76);
    }
    k.ibox('metal', 0xc5cace, x - 0.36, 1.12, s - 0.36, 0.03, 0.55, 0.03);
    k.solid(x, s, 0.38, 0.56);
    wallSign(k, (g, cw, ch) => {
      g.fillStyle = '#8f1460'; g.fillRect(0, 0, cw, ch);
      fitText(g, 'COLD DRINKS', cw / 2, ch * 0.48, cw - 40, 40, '#fff4f9', 800);
    }, w / 2 - 0.07, 2.3, s, 1.2, 0.3, -Math.PI / 2);
  }
  // Little neon "treatz" sign on the right wall near the window.
  wallSign(k, (g, cw, ch) => {
    g.fillStyle = '#2a1022'; g.fillRect(0, 0, cw, ch);
    g.strokeStyle = '#ff6fb7'; g.lineWidth = 10; g.strokeRect(10, 10, cw - 20, ch - 20);
    g.shadowColor = '#ff5fb0'; g.shadowBlur = 26;
    fitText(g, 'treatz', cw / 2, ch * 0.44, cw - 80, 112, '#ff86c7', 900);
    g.shadowBlur = 0;
    fitText(g, 'DESSERT BAR · UNIT 5A', cw / 2, ch * 0.78, cw - 130, 26, '#ffd23f', 800);
  }, w / 2 - 0.07, 2.16, 1.35, 1.5, 0.9, -Math.PI / 2);
  // Sprinkles / pickup shelf by the door on the left.
  {
    const x = -2.95, s = 1.3;
    k.ibox('satin', 0xf1dfe7, x, 0.42, s, 0.95, 0.84, 0.46);
    k.ibox('satin', 0xfaf5f7, x, 0.86, s, 1.02, 0.05, 0.52);
    for (let i = 0; i < 4; i++) k.icyl('gloss', [0xf3b6cf, 0xf0c43d, 0x8fd1c2, 0x8f5a3e][i], x - 0.33 + i * 0.22, 0.99, s, 0.06, 0.2);
    k.solid(x, s, 0.55, 0.3);
  }
  for (const [x, s] of [[-4.2, 1.0], [4.2, 1.0], [-2.6, 5.4], [2.8, 5.9], [0, 2.0]]) {
    k.ibox('matte', 0x9da3a6, x, h - 0.03, s, 0.6, 0.07, 0.6);
  }
  k.lamp(0xffdbe8, 10, 10, 0, 2.7, 6.0);
  k.lamp(0xffdbe8, 8, 9, -2.8, 2.7, 2.8);
  k.lamp(0xffdbe8, 8, 9, 2.8, 2.7, 2.8);

  return finishRoom(base);
}

function tubTreatz(kit, x, s, colour, ry, frame = 0x34272f) {
  const P = (finish, c, lx, y, ls, ww, hh, dd, lr = 0) => propBox(kit, finish, c, x, s, ry, lx, y, ls, ww, hh, dd, lr);
  P('fabric', colour, 0, 0.44, 0, 0.7, 0.13, 0.68);
  P('fabric', colour, 0, 0.76, 0.28, 0.7, 0.54, 0.14);
  for (const side of [-1, 1]) {
    P('fabric', colour, side * 0.34, 0.57, 0, 0.12, 0.34, 0.68);
    propBox(kit, 'metal', frame, x, s, ry, side * 0.27, 0.2, -0.24, 0.03, 0.4, 0.03);
    propBox(kit, 'metal', frame, x, s, ry, side * 0.27, 0.2, 0.24, 0.03, 0.4, 0.03);
  }
  kit.solidAt(x, s, ry, 0.42, 0.4);
}

function sweetSetting(kit, x, s) {
  // A waffle plate, shake glass and candle on each dessert table.
  kit.icyl('satin', 0xf7f3ee, x, 0.775, s, 0.13, 0.02);
  kit.icyl('satin', 0xe6b06e, x, 0.8, s, 0.09, 0.035);
  kit.iball('gloss', 0xc23a63, x - 0.03, 0.83, s, 0.05, 0.04, 0.05);
  kit.icyl('gloss', 0xf2c4d8, x + 0.22, 0.85, s - 0.1, 0.07, 0.2);
  kit.icyl('satin', 0xfff3f7, x + 0.22, 0.97, s - 0.1, 0.08, 0.025);
  kit.ibox('glow', 0xffd18c, x - 0.2, 0.82, s + 0.16, 0.055, 0.09, 0.055);
  kit.icyl('metal', 0xb9c0c4, x - 0.2, 0.78, s + 0.16, 0.035, 0.04);
}
