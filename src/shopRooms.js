import { canvasTexture, fitText, plant } from './interiorKit.js';
import { baseRoom, finishRoom, doormat, ceilingLight, produce } from './roomBase.js';

// Butlers Fine Foods & Provisions at 9 Olympic Way (MARKETS.md).
export function buildShopRoom(id, spec, surfaces) {
  if (id === 'butlers') return buildButlers(spec, surfaces);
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

function bottle(kit, colour, x, y, s, height = 0.3, r = 0.038, finish = 'gloss') {
  kit.icyl(finish, colour, x, y + height * 0.36, s, r, height * 0.72);
  kit.icyl(finish, colour, x, y + height * 0.86, s, r * 0.42, height * 0.28);
  kit.icyl('metal', 0xd3b06a, x, y + height, s, r * 0.4, 0.025);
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
