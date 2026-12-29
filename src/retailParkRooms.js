import { canvasTexture, fitText, stool, armchair, roundTable } from './interiorKit.js';
import { baseRoom, finishRoom, doormat, ceilingLight, bulbPendant, produce } from './roomBase.js';

// Walkable interiors for the Stadium Retail Park: Lidl (Unit 3) and McDonald's.
// Both are representative estimates built with the shared InteriorKit — no
// surveyed store plans were available (see STADIUM_RETAIL_PARK.md). The JD
// Sports and Currys PC World units are display-only behind their shopfronts
// and are built by src/retailPark.js.

export const RETAIL_PARK_ROOM_SPECS = {
  lidl: {
    id: 'lidl', name: 'Lidl', tag: 'STADIUM RETAIL PARK · EST.',
    note: 'Estimated store layout · fixtures and aisles not surveyed',
    representative: true, width: 30, depth: 34, height: 4.8, rot: 0,
    origin: [17000, 0], floor: 'granite', floorTint: 0xe2e6e5, wall: 0xf2f4f2,
    accent: 0x0b4ea2, pace: 2.4
  },
  mcdonalds: {
    id: 'mcdonalds', name: "McDonald's", tag: 'STADIUM RETAIL PARK · EST.',
    note: 'Estimated dining room and kitchen · not a surveyed plan',
    representative: true, width: 16, depth: 20, height: 3.6, rot: 0,
    origin: [17300, 0], floor: 'granite', floorTint: 0x8f918f, wall: 0x3b3f43,
    accent: 0xffc72c, pace: 2.4
  }
};

function wallSign(k, draw, x, y, s, w, h, ry = 0, double = false) {
  let texture = draw;
  if (!texture?.isTexture) {
    const aspect = w / h;
    const H = aspect > 4 ? 160 : 512;
    const W = Math.max(256, Math.min(4096, Math.round(H * aspect)));
    texture = canvasTexture(W, H, (g, cw, ch) => draw(g, cw, ch));
  }
  return k.sign(texture, x, y, s, w, h, ry, { double });
}

function plateBoard(text, bg, fg, sub = '') {
  return canvasTexture(768, 224, (g, w, h) => {
    g.fillStyle = bg; g.fillRect(0, 0, w, h);
    fitText(g, text, w / 2, sub ? 74 : 112, w - 46, sub ? 86 : 118, fg, 800);
    if (sub) fitText(g, sub, w / 2, 156, w - 60, 48, fg, 700);
  });
}

function trolley(k, x, s, ry = 0, colour = 0x1e5fa8) {
  k.ibox('metal', 0xb8bec2, x, 0.98, s, 0.56, 0.36, 0.92, ry);
  k.ibox('metal', 0xb8bec2, x, 0.56, s, 0.5, 0.05, 0.86, ry);
  k.ibox('satin', colour, x, 1.18, s - 0.48, 0.6, 0.06, 0.07, ry);
  for (const [lx, ls] of [[-0.22, -0.36], [0.22, -0.36], [-0.22, 0.36], [0.22, 0.36]]) {
    k.ibox('matte', 0x1d2124, x + lx, 0.42, s + ls, 0.06, 0.16, 0.16, ry);
  }
}

export function buildRetailParkRoom(id, surfaces) {
  if (id === 'lidl') return buildLidl(RETAIL_PARK_ROOM_SPECS.lidl, surfaces);
  if (id === 'mcdonalds') return buildMcdonalds(RETAIL_PARK_ROOM_SPECS.mcdonalds, surfaces);
  return null;
}

// ------------------------------------------------------------------ Lidl

const LIDL_PALETTES = [
  [0x2a6fb0, 0xf2c230, 0xe4572e, 0x3f8f6b, 0xe8e4d8, 0xc9432f],
  [0x1b4f8a, 0xf6c04a, 0x7a4b2a, 0xd8d6cc, 0x5b8a4e, 0xb8322e],
  [0x26648f, 0xe0e0da, 0xd7a13a, 0x8a3f36, 0x4c8b7d, 0xf0e6cf],
  [0x3e8ed0, 0xf4d35e, 0x9b6a3a, 0xdddddd, 0x6ca35a, 0xc65a4b],
  [0x1f5d9a, 0xf1b93b, 0x505b62, 0xece7d8, 0x3e7d5a, 0xb24a3c],
  [0x2f71ac, 0xf5cd53, 0x7d3f30, 0xdcdcd2, 0x4f8f70, 0xe07a3f]
];

function lidlGondola(k, x, s0, s1, cat, bottles = false) {
  const mid = (s0 + s1) / 2, len = s1 - s0;
  const pal = LIDL_PALETTES[cat % LIDL_PALETTES.length];
  k.ibox('matte', 0x4b5052, x, 0.09, mid, 1.15, 0.18, len);
  k.ibox('satin', 0xdadbd5, x, 1.05, mid, 0.14, 1.9, len);
  for (const side of [-1, 1]) {
    for (let lvl = 0; lvl < 4; lvl++) {
      const y = 0.42 + lvl * 0.37;
      k.ibox('satin', 0xd9d9d1, x + side * 0.33, y, mid, 0.52, 0.045, len - 0.08);
      k.ibox('matte', 0xf7d117, x + side * 0.6, y + 0.02, mid, 0.03, 0.05, len - 0.14);
      if (bottles) {
        for (let s = s0 + 0.36; s < s1 - 0.2; s += 0.42) {
          const col = [0x243a2a, 0x5a1f24, 0x7c7f38, 0x3a2a1e][Math.floor((s * 7 + lvl + (side + 1) * 3) % 4)];
          k.icyl('gloss', col, x + side * 0.36, y + 0.19, s, 0.055, 0.28);
          k.icyl('gloss', col, x + side * 0.36, y + 0.38, s, 0.022, 0.12);
        }
      } else {
        let i = 0;
        for (let s = s0 + 0.34; s < s1 - 0.22; s += 0.38, i++) {
          const hgt = 0.24 + ((i + lvl + cat) % 3) * 0.05;
          const col = pal[(i * 3 + lvl + cat) % pal.length];
          k.ibox('satin', col, x + side * 0.35, y + 0.025 + hgt / 2, s, 0.34, hgt, 0.3);
          k.ibox('matte', 0xf8f6ee, x + side * 0.525, y + 0.06 + (i % 3) * 0.04, s, 0.02, 0.09, 0.22);
        }
      }
    }
  }
  // Promo endcap at the front of the run.
  k.ibox('satin', 0xd8d4c2, x, 0.3, s0 - 0.32, 1.2, 0.6, 0.62);
  for (let i = 0; i < 4; i++) {
    k.ibox('satin', pal[i % pal.length], x - 0.36 + (i % 2) * 0.72, 0.76 + Math.floor(i / 2) * 0.34, s0 - 0.32, 0.62, 0.32, 0.52);
  }
  wallSign(k, (g, w, h) => {
    g.fillStyle = '#f7d117'; g.fillRect(0, 0, w, h);
    fitText(g, 'MIDDLE OF LIDL', w / 2, h * 0.38, w - 40, 70, '#0b4ea2', 900);
    fitText(g, 'THIS WEEK ONLY', w / 2, h * 0.74, w - 120, 46, '#e4002b', 800);
  }, x, 2.72, s0 - 0.12, 1.5, 0.62, 0);
  k.solid(x, mid, 0.7, len / 2 + 0.72);
}

function lidlChiller(k, x, s0, s1, side) {
  // side +1: unit against the left wall (x negative) opening toward +x.
  const mid = (s0 + s1) / 2, len = s1 - s0;
  const bays = Math.max(1, Math.round(len / 2.2)), bay = len / bays;
  k.ibox('satin', 0x2b3136, x - side * 0.28, 1.12, mid, 0.78, 2.24, len);
  for (let b = 0; b < bays; b++) {
    const bs = s0 + (b + 0.5) * bay;
    k.ibox('glow', 0xf6fbff, x + side * 0.1, 1.16, bs, 0.05, 1.6, bay - 0.14);
    k.box(k.S.glass, x + side * 0.14, 1.16, bs, 0.03, 1.66, bay - 0.1);
    k.ibox('satin', 0x2b3136, x + side * 0.14, 2.06, bs, 0.1, 0.18, bay - 0.06);
    k.ibox('glow', 0xfff8e0, x + side * 0.16, 1.98, bs, 0.03, 0.04, bay - 0.2);
    for (let lvl = 0; lvl < 4; lvl++) {
      const y = 0.34 + lvl * 0.4;
      k.ibox('satin', 0xcfd4d4, x + side * 0.06, y, bs, 0.4, 0.04, bay - 0.16);
      for (let i = 0; i < 7; i++) {
        const ps = bs - bay / 2 + 0.2 + i * ((bay - 0.4) / 6);
        const pal = LIDL_PALETTES[(b + lvl) % LIDL_PALETTES.length];
        k.ibox('satin', pal[(i + lvl) % pal.length], x + side * 0.08, y + 0.16, ps, 0.26, 0.27, 0.22);
      }
    }
  }
  k.ibox('matte', 0xf7d117, x + side * 0.42, 0.2, mid, 0.03, 0.05, len - 0.1);
  k.solid(x - side * 0.1, mid, 0.6, len / 2);
}

function buildLidl(spec, surfaces) {
  const base = baseRoom(spec, surfaces, { openingHalf: 2.0, glazed: true, frame: 0x14315f, ceiling: 0xe9ecec });
  const { kit: k, S, w, d, h } = base;
  doormat(k, 'LIDL', 'STADIUM RETAIL PARK · WEMBLEY', '#f6c60c', 2.8, 0.95);

  // Blue wall band and painted guide stripe from the entrance.
  k.ibox('matte', 0x0b4ea2, 0, 0.014, 5.2, 1.15, 0.008, 8.4);
  for (const side of [-1, 1]) {
    k.ibox('satin', 0x0b4ea2, side * (w / 2 - 0.06), 3.42, d / 2, 0.05, 0.5, d - 0.4);
  }
  k.ibox('satin', 0x0b4ea2, 0, 3.42, d - 0.06, w - 0.4, 0.5, 0.05);

  // Trolley bay and baskets just inside the doors, left of the entrance.
  for (let i = 0; i < 8; i++) {
    trolley(k, -6.9 + i * 0.38, 2.5 + (i % 2) * 0.5);
  }
  k.solid(-5.6, 3.0, 1.55, 1.05);
  for (let i = 0; i < 8; i++) {
    k.ibox('matte', 0x2a2e33, -2.9, 0.09 + i * 0.06, 2.4, 0.62, 0.14, 0.44);
    k.ibox('satin', 0x9aa1a6, -2.9, 0.15 + i * 0.06, 2.4, 0.64, 0.015, 0.46);
  }
  k.solid(-2.9, 2.4, 0.45, 0.34);
  wallSign(k, (g, cw, ch) => {
    g.fillStyle = '#0b4ea2'; g.fillRect(0, 0, cw, ch);
    fitText(g, 'TROLLEYS', cw / 2, ch * 0.42, cw - 60, 84, '#ffffff', 800);
    fitText(g, 'Please return after use', cw / 2, ch * 0.74, cw - 90, 40, '#ffd400', 700);
  }, -5.6, 3.6, 4.4, 2.5, 0.62, 0);

  // Customer service desk on the left front wall.
  k.ibox('satin', 0x2c3237, -10.4, 0.52, 3.4, 2.8, 1.04, 1.1);
  k.ibox('satin', 0xe4e2da, -10.4, 1.07, 3.4, 2.9, 0.06, 1.2);
  k.ibox('matte', 0x1d2227, -10.4, 1.72, 4.0, 2.4, 1.1, 0.12);
  for (let i = 0; i < 6; i++) k.ibox('satin', 0x565c61, -11.4 + i * 0.4, 1.72, 3.92, 0.36, 1.0, 0.04);
  wallSign(k, (g, cw, ch) => {
    g.fillStyle = '#0b4ea2'; g.fillRect(0, 0, cw, ch);
    fitText(g, 'CUSTOMER SERVICE', cw / 2, ch * 0.42, cw - 50, 60, '#ffffff', 800);
    fitText(g, 'Lottery · Returns · Tobacco', cw / 2, ch * 0.74, cw - 110, 38, '#ffd400', 700);
  }, -10.4, 2.9, 3.98, 3.0, 0.66, 0);
  k.solid(-10.4, 3.4, 1.5, 0.75);

  // Five staffed checkouts to the right of the entrance.
  for (let i = 0; i < 5; i++) {
    const x = 3.4 + i * 2.1;
    k.ibox('satin', 0x40464b, x, 0.46, 4.1, 0.66, 0.92, 2.9);
    k.ibox('matte', 0x24282c, x, 0.95, 4.1, 0.56, 0.03, 2.3);
    k.ibox('satin', 0x9da3a8, x, 0.97, 4.1, 0.4, 0.02, 2.2);
    k.ibox('satin', 0x33383c, x + 0.34, 1.35, 5.2, 0.3, 0.5, 0.08);      // till display
    k.ibox('glow', 0x7fd6e8, x + 0.34, 1.35, 5.15, 0.24, 0.36, 0.02);
    k.ibox('satin', 0x2c3135, x, 0.9, 2.3, 0.8, 0.05, 0.66);           // packing shelf
    k.ibox('matte', 0x9aa1a6, x, 1.55, 5.4, 0.05, 1.4, 0.05);
    k.ibox('glow', i % 2 ? 0x35d07f : 0xe14c3a, x, 1.92, 5.4, 0.14, 0.14, 0.14);
    k.solid(x, 3.6, 0.5, 1.75);
  }
  wallSign(k, plateBoard('CHECKOUTS', '#0b4ea2', '#ffffff', '1 – 5'), 9.7, 3.4, 6.4, 3.2, 0.7, 0);

  // Produce tables in front-left.
  for (const [i, x] of [[0, -11.6], [1, -8.2], [2, -4.8]]) {
    k.ibox('satin', 0x4a524c, x, 0.42, 10.2, 2.4, 0.84, 3.1);
    k.ibox('satin', 0x3c433d, x, 0.86, 10.2, 2.5, 0.06, 3.2);
    const kinds = [0, 2, 4, 1, 3, 5];
    for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) {
      const cx = x - 0.78 + c * 0.78, cs = 9.45 + r * 0.82;
      k.ibox('matte', 0x242a24, cx, 1.02, cs, 0.62, 0.16, 0.6);
      produce(k, cx, 1.1, cs, kinds[(r + c + i) % 6], 0.82);
    }
    k.solid(x, 10.2, 1.3, 1.55);
  }
  wallSign(k, plateBoard('FRUIT & VEG', '#0b4ea2', '#ffd400', 'Fresh every day'), -8.2, 3.4, 8.85, 3.4, 0.8, 0);

  // In-store bakery, front-right.
  k.ibox('satin', 0x3a4045, 9.2, 0.55, 8.5, 7.4, 1.1, 1.25);
  k.ibox('satin', 0xd8cfba, 9.2, 1.12, 8.5, 7.5, 0.06, 1.35);
  k.box(k.S.glass, 9.2, 1.6, 8.2, 7.0, 0.8, 0.04);
  for (let i = 0; i < 5; i++) for (let j = 0; j < 5; j++) {
    k.iball('satin', j % 2 ? 0xb87333 : 0xd9a65a, 6.4 + i * 1.4, 1.3, 8.05 + (j % 3) * 0.2, 0.3, 0.22, 0.36);
  }
  k.ibox('glow', 0xfff0c9, 9.2, 2.06, 8.3, 6.6, 0.04, 0.16);
  k.ibox('satin', 0x2a2f33, 13.6, 1.25, 8.6, 1.0, 2.5, 2.6);            // oven stack
  for (const y of [0.85, 1.65]) k.ibox('glow', 0xffb35c, 13.1, y, 8.6, 0.06, 0.4, 1.4);
  k.solid(9.2, 8.5, 3.8, 0.75);
  k.solid(13.55, 8.6, 0.6, 1.35);
  wallSign(k, plateBoard('IN-STORE BAKERY', '#0b4ea2', '#ffd400', 'Baked through the day'), 9.2, 3.4, 8.6, 3.6, 0.84, 0);

  // Wall chillers along both side walls and the rear wall.
  lidlChiller(k, -14.3, 13.2, 31.2, 1);
  lidlChiller(k, 14.3, 11.4, 31.2, -1);
  for (let i = 0; i < 8; i++) {
    const x = -12.2 + i * 3.45;
    const freezer = i % 3 === 1;
    k.ibox('satin', freezer ? 0xe6e9ea : 0x2b3136, x, 1.1, 32.75, 3.2, 2.2, 1.0);
    k.box(k.S.glass, x, 1.2, 32.22, 3.0, 1.9, 0.04);
    k.ibox('glow', freezer ? 0xd6efff : 0xf6fbff, x, 1.2, 32.28, 2.7, 1.6, 0.03);
    for (let lvl = 0; lvl < 4; lvl++) {
      const y = 0.44 + lvl * 0.4;
      for (let j = 0; j < 6; j++) {
        k.ibox('satin', LIDL_PALETTES[(i + lvl) % 6][(j + i) % 6], x - 1.05 + j * 0.42, y, 32.36, 0.34, 0.28, 0.16);
      }
    }
    k.ibox('matte', 0xf7d117, x, 2.26, 32.2, 3.1, 0.06, 0.05);
  }
  k.solid(0, 32.75, 13.8, 0.85);
  wallSign(k, (g, cw, ch) => {
    g.fillStyle = '#0b4ea2'; g.fillRect(0, 0, cw, ch);
    g.fillStyle = '#ffd400'; g.beginPath(); g.arc(ch * 0.42, ch / 2, ch * 0.34, 0, Math.PI * 2); g.fill();
    g.strokeStyle = '#e4002b'; g.lineWidth = 12;
    g.beginPath(); g.arc(ch * 0.42, ch / 2, ch * 0.34, 0, Math.PI * 2); g.stroke();
    fitText(g, 'LIDL', cw * 0.62, ch / 2, cw * 0.5, ch * 0.6, '#ffd400', 900);
  }, 0, 4.15, 33.82, 7.4, 1.1, 0);

  // Aisles: six double-sided gondolas, the last one given over to bottles.
  const runs = [[-10.6, 0, false], [-6.9, 1, false], [-3.2, 2, false], [0.5, 3, false], [4.2, 4, false], [7.9, 5, true]];
  const heads = ['HOUSEHOLD', 'CUPBOARD', 'SNACKS', 'DRINKS', 'CHILLED', 'WINE & BEER'];
  runs.forEach(([x, cat, bottles], i) => {
    lidlGondola(k, x, 13.6, 29.4, cat, bottles);
    wallSign(k, (g, cw, ch) => {
      g.fillStyle = '#0b4ea2'; g.fillRect(0, 0, cw, ch);
      g.fillStyle = '#ffd400'; g.fillRect(0, ch - 18, cw, 18);
      fitText(g, heads[i], cw / 2, ch * 0.44, cw - 40, 78, '#ffffff', 800);
    }, x, 3.42, 12.35, 2.35, 0.5, 0, true);
    k.irod('metal', 0x6e767c, x - 0.8, 3.67, 12.35, x - 0.8, h, 12.35, 0.015);
    k.irod('metal', 0x6e767c, x + 0.8, 3.67, 12.35, x + 0.8, h, 12.35, 0.015);
  });

  // Promotional pallets in the front cross-aisle.
  for (const [px, ps, cat] of [[-3.2, 11.4, 2], [4.2, 11.2, 4]]) {
    k.ibox('satin', 0xc9b98f, px, 0.1, ps, 1.4, 0.2, 1.2);
    for (let i = 0; i < 6; i++) {
      k.ibox('satin', LIDL_PALETTES[cat][i % 6], px - 0.4 + (i % 3) * 0.4, 0.42 + Math.floor(i / 3) * 0.42, ps, 0.36, 0.36, 0.9);
    }
    wallSign(k, plateBoard('LIDL', '#ffd400', '#0b4ea2', 'LOW PRICES'), px, 1.25, ps - 0.62, 1.3, 0.56, 0);
    k.solid(px, ps, 0.75, 0.65);
  }

  // Ceiling trusses, LED battens and skylight panels.
  for (const s of [4.5, 10.5, 16.5, 22.5, 28.5, 33.2]) {
    k.ibox('satin', 0x5b656b, 0, h - 0.42, s, w - 1.4, 0.14, 0.14);
  }
  for (let s = 3.4; s < d - 1.2; s += 3.9) {
    for (const x of [-11.2, -5.6, 0, 5.6, 11.2]) {
      ceilingLight(k, x, s, h - 0.09, 0.2, 2.4, 0xfff9ee);
    }
  }
  for (const s of [7.5, 19.5, 27.5]) {
    k.ibox('glow', 0xeaf2f7, 0, h - 0.06, s, 4.2, 0.03, 3.2);
  }
  k.lamp(0xfff6e4, 22, 17, -7.5, h - 0.7, 10.5);
  k.lamp(0xfff6e4, 22, 17, 7.5, h - 0.7, 25.5);

  return finishRoom(base);
}

// ------------------------------------------------------------- McDonald's

function mcdMenuTexture(variant) {
  return canvasTexture(512, 288, (g, w, h) => {
    g.fillStyle = '#14171b'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#242a30'; g.fillRect(0, 0, w, 46);
    fitText(g, ['BURGERS', 'MEALS', 'McCafé', 'SNACKS', 'DRINKS'][variant % 5], w / 2, 24, w - 50, 30, '#ffc72c', 800);
    for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) {
      const x = 16 + i * 164, y = 60 + j * 108;
      g.fillStyle = '#1e242a'; g.fillRect(x, y, 152, 98);
      g.fillStyle = ['#caa257', '#b6483b', '#69a15a', '#e0b24c'][(i + j + variant) % 4];
      g.beginPath(); g.ellipse(x + 76, y + 46, 46, 20, 0, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#6e3f24';
      g.beginPath(); g.ellipse(x + 76, y + 56, 42, 10, 0, 0, Math.PI * 2); g.fill();
      fitText(g, '£' + (1 + (i + variant) % 4) + '.' + (j ? '49' : '99'), x + 118, y + 18, 56, 18, '#ffffff', 800);
    }
  });
}

function kioskScreen() {
  return canvasTexture(256, 384, (g, w, h) => {
    g.fillStyle = '#1a1d21'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#ffc72c'; g.fillRect(0, 0, w, 52);
    fitText(g, "McDonald's", w / 2, 28, w - 40, 30, '#1a1d21', 800);
    fitText(g, 'Tap to order', w / 2, 88, w - 50, 26, '#ffffff', 700);
    for (let i = 0; i < 6; i++) {
      const x = 18 + (i % 2) * 118, y = 112 + Math.floor(i / 2) * 82;
      g.fillStyle = '#262c32'; g.fillRect(x, y, 102, 72);
      g.fillStyle = ['#caa257', '#b6483b', '#69a15a'][i % 3];
      g.beginPath(); g.ellipse(x + 51, y + 36, 32, 14, 0, 0, Math.PI * 2); g.fill();
    }
  });
}

function buildMcdonalds(spec, surfaces) {
  const base = baseRoom(spec, surfaces, { openingHalf: 1.6, glazed: true, frame: 0x232629, ceiling: 0x2a2d31, matteFrame: true });
  const { kit: k, S, w, d, h } = base;
  doormat(k, "McDonald's", 'STADIUM RETAIL PARK · OPEN 24 HOURS', '#e09a2c', 2.6, 0.9);

  // Charcoal shell with timber and red accents; pale tile under the counter.
  k.ibox('matte', 0x9a9c9a, 0, 0.012, 12.4, 10.4, 0.008, 5.2);
  for (const side of [-1, 1]) {
    k.ibox('satin', 0x8a5a3c, side * (w / 2 - 0.05), 1.5, 3.2, 0.06, 0.95, 4.6);
  }
  k.ibox('satin', 0x50201d, -0.2, 1.42, 12.98, 8.4, 2.0, 0.05);

  // Booth seating along the left wall.
  for (const [i, bs] of [3.2, 5.5, 7.8].entries()) {
    k.ibox('fabric', i % 2 ? 0x8f2a26 : 0x4a5158, -7.35, 0.46, bs, 0.92, 0.14, 1.92);
    k.ibox('fabric', i % 2 ? 0x8f2a26 : 0x4a5158, -7.82, 0.98, bs, 0.16, 0.98, 1.92);
    k.ibox('satin', 0x2a2e32, -7.35, 0.3, bs, 0.9, 0.32, 1.9);
    k.ibox('satin', 0xd8d5cd, -6.55, 0.75, bs, 0.82, 0.05, 0.78);
    k.icyl('metal', 0x2b2f33, -6.55, 0.37, bs, 0.05, 0.72);
    k.ibox('fabric', 0x4a5158, -5.95, 0.46, bs, 0.5, 0.1, 0.52);
    k.ibox('fabric', 0x4a5158, -5.95, 0.82, bs + 0.22, 0.5, 0.52, 0.1);
    for (const lx of [-6.14, -5.76]) for (const ls of [-0.2, 0.2]) {
      k.ibox('metal', 0x2b2f33, lx, 0.21, bs + ls, 0.04, 0.42, 0.04);
    }
    k.solid(-7.1, bs, 1.0, 1.0);
    bulbPendant(k, -6.55, bs, h, 2.2, 0xffdca6, 0.09);
  }

  // Window-side high table on the right.
  k.ibox('satin', 0xb98a5f, 7.35, 1.08, 4.7, 0.55, 0.06, 4.7);
  for (const ls of [2.6, 4.7, 6.8]) k.ibox('metal', 0x2b2f33, 7.55, 0.54, ls, 0.06, 1.08, 0.06);
  for (let i = 0; i < 5; i++) stool(k, 6.78, 2.75 + i * 0.98, 0x35393d, 0.74);
  k.solid(7.1, 4.7, 0.62, 2.45);

  // Café tables in the middle-right.
  roundTable(k, 2.7, 3.2, 0.44, 0.74, 0xd8d5cd);
  armchair(k, 1.7, 3.2, 0x8f2a26, 1.2);
  armchair(k, 3.7, 3.2, 0x8f2a26, -1.2);
  roundTable(k, 3.5, 6.0, 0.44, 0.74, 0xd8d5cd);
  armchair(k, 2.5, 6.0, 0x4a5158, 1.4);
  armchair(k, 4.5, 6.0, 0x4a5158, -1.4);

  // McCafé counter and pastry case on the left of the service area.
  k.ibox('satin', 0x2e3338, -4.5, 0.52, 11.55, 5.5, 1.04, 0.72);
  k.ibox('satin', 0xe3e1da, -4.5, 1.07, 11.55, 5.6, 0.06, 0.82);
  k.ibox('metal', 0x9da3a8, -6.4, 1.32, 11.4, 0.62, 0.46, 0.5);          // espresso machine
  k.ibox('matte', 0x202428, -6.4, 1.12, 11.2, 0.56, 0.05, 0.06);
  k.box(k.S.glass, -3.9, 1.36, 11.4, 1.5, 0.5, 0.5);                     // pastry case
  for (let i = 0; i < 4; i++) {
    k.iball('satin', i % 2 ? 0xc08a4a : 0xe0c58e, -4.45 + i * 0.36, 1.2, 11.4, 0.26, 0.18, 0.3);
  }
  k.ibox('glow', 0xfff0cf, -3.9, 1.63, 11.4, 1.4, 0.03, 0.36);
  k.solid(-4.5, 11.55, 2.85, 0.52);
  wallSign(k, plateBoard('McCafé', '#3a2a22', '#f2e6d0', 'Barista coffee · pastries'), -4.5, 2.15, 12.1, 2.9, 0.72, 0);
  for (const bx of [-6.6, -5.4, -4.2, -3.0, -1.8]) {
    wallSign(k, mcdMenuTexture(bx > -4 ? 2 : 0), bx, 3.02, 12.55, 1.05, 0.6, 0);
  }

  // Main service counter and digital menu boards.
  k.ibox('satin', 0x2f3438, 3.3, 0.52, 11.95, 7.8, 1.04, 0.72);
  k.ibox('satin', 0xe3e1da, 3.3, 1.07, 11.95, 7.9, 0.06, 0.82);
  k.ibox('satin', 0x9d2520, 3.3, 0.56, 11.57, 7.4, 0.86, 0.06);
  for (const px of [1.0, 3.2, 5.4]) {
    k.ibox('matte', 0x1b1e22, px, 1.26, 11.95, 0.34, 0.34, 0.06);
    k.ibox('glow', 0x77c8e0, px, 1.26, 11.91, 0.27, 0.27, 0.02);
    k.icyl('metal', 0x6c7378, px + 0.24, 1.32, 12.05, 0.022, 0.4);
  }
  for (let i = 0; i < 3; i++) {
    k.ibox('satin', 0xd9d3c4, 0.4 + i * 0.9, 1.13, 11.72, 0.5, 0.08, 0.36);
  }
  k.solid(3.3, 11.95, 4.0, 0.52);
  for (let i = 0; i < 5; i++) {
    wallSign(k, mcdMenuTexture(i), 0.0 + i * 1.48, 2.76, 12.6, 1.36, 0.76, 0);
  }

  // Self-order kiosks in front of the counter.
  const screen = kioskScreen();
  for (const kx of [1.3, 2.5, 3.7, 4.9]) {
    k.ibox('satin', 0x1b1e22, kx, 0.68, 10.2, 0.46, 1.36, 0.34);
    k.sign(screen, kx, 1.32, 10.02, 0.4, 0.6, 0);
    k.ibox('matte', 0x131619, kx, 0.06, 10.2, 0.6, 0.12, 0.5);
    k.solid(kx, 10.2, 0.3, 0.25);
  }

  // Drinks, condiments and tray return on the right wall.
  k.ibox('satin', 0x2c3135, 7.15, 0.5, 9.3, 0.85, 1.0, 2.2);
  k.ibox('satin', 0xdedcd4, 7.15, 1.02, 9.3, 0.9, 0.05, 2.3);
  for (const ts of [8.55, 9.3, 10.05]) {
    k.ibox('matte', 0x23282c, 7.0, 1.32, ts, 0.3, 0.56, 0.42);
    k.ibox('glow', 0xe3772c, 7.0, 1.36, ts - 0.22, 0.22, 0.3, 0.02);
  }
  k.ibox('satin', 0x3a3f44, 7.45, 0.55, 8.2, 0.44, 1.05, 0.5);
  k.ibox('matte', 0x15181b, 7.45, 1.1, 8.2, 0.34, 0.06, 0.36);
  k.solid(7.2, 9.3, 0.58, 1.25);

  // Kitchen line behind the counter (visible over the pass).
  k.ibox('satin', 0x8f969b, 3.3, 0.52, 13.3, 8.0, 1.04, 0.6);
  k.ibox('satin', 0xabb2b7, 3.3, 1.07, 13.3, 8.1, 0.06, 0.7);
  for (let i = 0; i < 4; i++) {
    k.ibox('metal', 0x6d7479, -0.2 + i * 2.3, 1.25, 15.4, 1.15, 0.42, 0.8);
    k.ibox('glow', 0xff9d4a, -0.2 + i * 2.3, 1.24, 15.0, 0.9, 0.08, 0.05);
  }
  for (let i = 0; i < 3; i++) {
    k.ibox('metal', 0x9aa1a6, 0.4 + i * 1.2, 1.32, 14.4, 0.56, 0.7, 0.52);
    k.ibox('glow', 0xfff0c4, 0.4 + i * 1.2, 1.74, 14.4, 0.44, 0.04, 0.4);
  }
  k.ibox('satin', 0x2a2e32, 3.3, 2.62, 14.6, 8.6, 0.34, 3.6);            // extract hood
  k.ibox('glow', 0xffe6b4, 3.3, 2.42, 13.9, 7.4, 0.04, 0.12);
  k.ibox('satin', 0x4c5358, -6.6, 1.2, 14.6, 2.0, 2.4, 1.0);             // back store
  k.solid(3.3, 13.4, 4.3, 0.5);
  k.solid(0, 16.8, 8, 3.0);

  // Toilets door and wall graphics.
  k.ibox('matte', 0x2b3034, -7.94, 1.05, 9.6, 0.06, 2.1, 1.1);
  wallSign(k, plateBoard('TOILETS', '#1b1e21', '#ffffff', 'Baby change'), -7.88, 2.5, 9.6, 1.2, 0.42, Math.PI / 2);
  wallSign(k, (g, cw, ch) => {
    g.fillStyle = '#7c1f1b'; g.fillRect(0, 0, cw, ch);
    fitText(g, 'OPEN 24 HOURS', cw / 2, ch * 0.4, cw - 50, 82, '#ffffff', 800);
    fitText(g, 'Breakfast from 5am', cw / 2, ch * 0.72, cw - 110, 42, '#ffc72c', 700);
  }, -7.9, 2.35, 5.6, 1.9, 0.62, Math.PI / 2);
  wallSign(k, plateBoard('FRESHLY MADE', '#22262a', '#ffc72c', 'Order at the counter or a kiosk'), 7.9, 2.4, 5.6, 1.8, 0.62, -Math.PI / 2);
  for (const hx of [-2.4, 2.2]) {
    k.ibox('satin', 0x6b4a35, hx, 0.42, 1.4, 0.56, 0.84, 0.5);
    k.ibox('satin', 0x6b4a35, hx, 1.0, 1.2, 0.5, 0.3, 0.3);
    k.solid(hx, 1.3, 0.32, 0.34);
  }

  // Ceiling light rows and pendants.
  for (const s of [2.6, 5.8, 8.6, 11.4]) {
    for (const x of [-5.4, -1.8, 1.8, 5.4]) ceilingLight(k, x, s, h - 0.09, 0.16, 2.2, 0xffe6bd);
  }
  for (const s of [14.6, 17.6]) ceilingLight(k, 0, s, h - 0.12, 0.2, 3.4, 0xfff2df);
  for (const x of [-2.7, 2.7]) bulbPendant(k, x, 4.6, h, 2.45, 0xffdca6, 0.08);
  k.lamp(0xffe2b0, 14, 13, 0, h - 0.6, 5.2);
  k.lamp(0xffe2b0, 14, 13, 0, h - 0.6, 14.6);

  return finishRoom(base);
}
