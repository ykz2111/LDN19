import { groceries } from './groceryPlan.js';
import { buildGrocery } from './groceries.js';
import * as THREE from 'three';
import {
  canvasTexture, fitText, stool, plant
} from './interiorKit.js';
import { baseRoom, finishRoom, doormat, ceilingLight } from './roomBase.js';
import { buildNovotel } from './novotelLobby.js';
import { buildShopRoom } from './shopRooms.js';
import { buildRetailParkRoom, RETAIL_PARK_ROOM_SPECS } from './retailParkRooms.js';

// Walkable interiors for the late-2019 Olympic Way frontages: BOXPARK Wembley,
// Wembley Park Market at 27–29 Olympic Way, Novotel London Wembley, Butlers at
// 9 Olympic Way, Sainsbury's Local and Quadrant Court. The later Wembley Park
// Boulevard Tesco remains excluded. Plans are estimates from opening coverage, OSM outlines and
// published areas; see MARKETS.md for sources, dated corrections and limits.

export const MARKET_SPECS = {
  boxpark: {
    name: 'BOXPARK Wembley', tag: 'BOX HALL · EST. LAYOUT', note: 'Units estimated · Playbox upstairs',
    representative: true, width: 44, depth: 58, height: 8.6, rot: -Math.PI / 2,
    origin: [6000, 0], floor: 'granite', floorTint: 0x8c8d89, wall: 0x2f3438, accent: 0xc9402a
  },
  market: {
    name: 'Wembley Park Market', tag: '371 m² · EST. LAYOUT', note: 'Stalls estimated',
    representative: true, width: 14.4, depth: 25.8, height: 3.6, rot: Math.PI / 2,
    origin: [6200, 0], floor: 'wood-floor', floorTint: 0xd9c6a5, wall: 0xf1ece1, accent: 0x2c3a33
  },
  novotel: {
    id: 'novotel', name: 'Novotel London Wembley', tag: 'HOTEL LOBBY · ESTIMATE',
    width: 22, depth: 9.2, height: 4.65, rot: Math.PI / 2, origin: [6400, 0],
    entryX: -5.5, entryS: 1.47, entryYaw: .357, entryPitch: -.034, floorBreak: -1.65,
    wall: 0xe9e5dd, pace: 2.45
  },
  butlers: {
    name: 'Butlers Fine Foods', tag: '9 OLYMPIC WAY · ESTIMATE',
    width: 9.6, depth: 8.5, height: 3.2, rot: Math.PI / 2,
    origin: [6600, 0], floor: 'granite', floorTint: 0xbdb8ad, wall: 0xece8de, accent: 0x274235
  },
  ...groceries,
  ...RETAIL_PARK_ROOM_SPECS
};

const BOXPARK_TRADERS = [
  'Longboys', 'Udderlicious', 'Yamagoya', 'Koolcha', 'Drums & Flats', 'Cut + Grind',
  'Nanny Bills', 'Smoky Boys', 'Mitsuryu', 'Boki', 'TapaVino', 'WOLF', 'Gabagools',
  'Oatopia', 'Bombay Burrito', 'Hola Guacamole', 'Zucla', "Mama Jacq's", 'Zia Lucia',
  'The Athenian'
];
const BOXPARK_MORE = ['Ugly Dumpling', 'Thai Express', 'Spice Shack', 'Kabab'];

function shade(colour, factor) {
  return new THREE.Color(colour).multiplyScalar(factor).getHex();
}

function wallSign(kit, draw, x, y, s, w, h, ry = 0) {
  const aspect = w / h;
  const H = aspect > 4 ? 160 : 512;
  const W = Math.max(256, Math.min(4096, Math.round(H * aspect)));
  const tex = canvasTexture(W, H, (g, cw, ch) => draw(g, cw, ch));
  return kit.sign(tex, x, y, s, w, h, ry);
}

function boxparkTraderSign(name, index) {
  const backgrounds = ['#1b1f23', '#22302c', '#2f231c', '#1f2a35'];
  const accent = ['#f0a63c', '#e4572e', '#e7b04a', '#58b3a6'][index % 4];
  return canvasTexture(512, 96, (g, w, h) => {
    g.fillStyle = backgrounds[index % backgrounds.length];
    g.fillRect(0, 0, w, h);
    g.strokeStyle = '#d7d2c6';
    g.lineWidth = 3;
    g.strokeRect(4, 4, w - 8, h - 8);
    fitText(g, name, w / 2 - 22, h / 2 + 2, w - 124, 40, '#f5f0e3', 800);
    g.fillStyle = '#f0a63c';
    g.beginPath();
    g.arc(w - 42, h / 2, 25, 0, Math.PI * 2);
    g.fill();
    fitText(g, '?', w - 42, h / 2 + 2, 34, 36, '#22180a', 900);
    g.fillStyle = accent;
    g.fillRect(8, h - 9, 70, 4);
  });
}

export function buildMarketRoom(id, surfaces) {
  if (RETAIL_PARK_ROOM_SPECS[id]) return buildRetailParkRoom(id, surfaces);
  if (groceries[id]) return buildGrocery(groceries[id], surfaces);
  if (id === 'novotel') return buildNovotel(MARKET_SPECS.novotel, surfaces);
  if (id === 'boxpark') return buildBoxpark(MARKET_SPECS.boxpark, surfaces);
  if (id === 'market') return buildMarket(MARKET_SPECS.market, surfaces);
  const spec = MARKET_SPECS[id];
  return spec ? buildShopRoom(id, spec, surfaces) : null;
}

// ------------------------------------------------------------------ BOXPARK

function buildBoxpark(spec, surfaces) {
  const base = baseRoom(spec, surfaces, { openingHalf: 2.8, glazed: false, frame: 0x15181b, ceiling: 0x2c3034 });
  const { kit: k, S, w, d, h } = base;
  doormat(k, 'BOXPARK', 'WEMBLEY · 18 OLYMPIC WAY', '#e4572e', 3.4, 1.05);

  // Warm timber dining field in the middle of the polished-concrete shed.
  const woodFloor = S['wood-floor'].clone();
  woodFloor.color.setHex(0x9b7b54); woodFloor.roughness = 0.66;
  k.box(woodFloor, 0, 0.011, 28.2, 24.2, 0.012, 39.8);
  for (const x of [-12.1, 12.1]) k.ibox('matte', 0x1e2225, x, 0.016, 28.2, 0.06, 0.018, 39.8);

  // Portal-frame shed roof: chords, ties, diagonal webs and purlins.
  const steel = 0x363d43, darker = 0x24292d;
  for (let s = 10.4; s < d - 2.5; s += 5.6) {
    k.ibox('satin', steel, 0, h - 0.5, s, w - 1.0, 0.22, 0.24);
    k.ibox('satin', darker, 0, h - 1.12, s, 0.22, 0.92, 0.24);
    for (let x = -w / 2 + 1.6; x < w / 2 - 1; x += 4.0) {
      k.ibox('satin', steel, x, h - 0.5, s, 0.14, 0.2, 0.2);
      k.irod('metal', 0x4d555d, x, h - 0.36, s, x + 2.0, h - 0.98, s, 0.04);
      k.irod('metal', 0x4d555d, x + 2.0, h - 0.98, s, x + 4.0, h - 0.36, s, 0.04);
    }
  }
  for (const x of [-18, -12, -6, 0, 6, 12, 18]) {
    k.ibox('satin', darker, x, h - 0.28, d / 2, 0.14, 0.18, d - 2.2);
  }
  for (const x of [-w / 2 + 0.9, w / 2 - 0.9]) k.ibox('satin', darker, x, h - 0.62, d / 2, 0.24, 0.3, d - 2.2);

  // High-bay lights beneath the roof.
  for (const s of [9.2, 14.4, 21.0, 28.0, 35.0, 42.0, 49.0]) {
    for (const x of [-12.2, 0, 12.2]) {
      k.ibox('matte', 0x1e2225, x, h - 1.64, s, 0.72, 0.14, 0.72);
      k.ibox('glow', 0xfff0d8, x, h - 1.72, s, 0.56, 0.035, 0.56);
      k.ibox('satin', 0x3c4248, x, h - 1.22, s, 0.045, 0.76, 0.045);
    }
  }
  // Exposed services: cable trays and ventilation ducts along the ridge.
  for (const x of [-4.4, 4.4]) {
    k.ibox('satin', 0x30363b, x, h - 1.34, 32.0, 0.5, 0.16, 44.0);
    k.ibox('matte', 0x1f2428, x, h - 1.23, 32.0, 0.56, 0.06, 44.2);
  }
  for (let s = 12; s < 54; s += 5.6) k.ibox('satin', 0x4a5158, 0, h - 1.95, s, 0.7, 0.5, 5.5);

  // -------------------------------------------------------- shipping containers
  const containerColours = [0x3f5a4a, 0x2f4a63, 0xa8572a, 0x87752f, 0x74343a, 0x305d5a, 0x4a4f55, 0x67482f];
  let unitIndex = 0;
  function container(axis, cx, cs, width, dir) {
    const index = unitIndex++;
    const name = BOXPARK_TRADERS[index % BOXPARK_TRADERS.length];
    const colour = containerColours[index % containerColours.length];
    const ribColour = shade(colour, 0.8);
    const hatchColour = index % 3 === 0 ? 0xffd087 : index % 3 === 1 ? 0xffe1b0 : 0xffcb92;
    const side = Math.sign(cx) || 1;
    if (axis === 's') {
      const fx = cx - side * 1.3;
      const len = width, openingW = len * 0.55;
      k.ibox('satin', colour, cx, 1.5, cs, 2.6, 3.0, len);
      k.ibox('satin', shade(colour, 0.9), cx, 3.03, cs, 2.7, 0.14, len + 0.06);
      k.ibox('satin', shade(colour, 0.86), cx, 0.07, cs, 2.72, 0.14, len + 0.06);
      for (const ds of [-len / 2 + 0.06, len / 2 - 0.06]) {
        k.ibox('satin', darker, cx - side * 1.33, 1.5, cs + ds, 0.18, 3.0, 0.18);
      }
      for (let u = -len / 2 + 0.26; u <= len / 2 - 0.26; u += 0.265) {
        if (Math.abs(u) < openingW / 2 + 0.08) continue;
        k.ibox('satin', (Math.round(u * 10) % 2 === 0) ? ribColour : colour, fx - side * 0.03, 1.5, cs + u, 0.07, 2.72, 0.08);
      }
      for (let u = -len / 2 + 0.26; u <= len / 2 - 0.26; u += 0.265) {
        k.ibox('satin', ribColour, fx - side * 0.03, 2.7, cs + u, 0.07, 0.46, 0.08);
      }
      // Open kitchen hatch: dark reveal, warmly lit servery, extractor hood.
      k.ibox('matte', 0x101315, fx - side * 0.02, 1.74, cs, 0.1, 1.38, openingW);
      k.ibox('glow', hatchColour, fx - side * 0.075, 1.72, cs, 0.035, 1.02, openingW - 0.2);
      k.ibox('matte', 0x1a1d20, fx - side * 0.085, 1.38, cs, 0.05, 0.06, openingW - 0.24);
      k.ibox('matte', 0x1a1d20, fx - side * 0.085, 1.78, cs, 0.05, 0.035, openingW - 0.24);
      for (let i = 0; i < 4; i++) {
        const ss = cs - openingW / 2 + 0.28 + i * ((openingW - 0.56) / 3);
        k.icyl('metal', 0x2d3236, fx - side * 0.1, 1.56 + (i % 2) * 0.16, ss, 0.085, 0.16);
        k.ibox('satin', [0xc84636, 0x4c8a58, 0xd7a33d, 0x3a6f95][(i + index) % 4], fx - side * 0.11, 1.94, ss, 0.035, 0.16, 0.22);
        k.iball('glow', 0xffd28d, fx - side * 0.13, 2.34, ss, 0.1, 0.07, 0.1);
      }
      k.ibox('metal', 0x868e94, fx - side * 0.22, 2.55, cs, 0.46, 0.26, openingW + 0.12);
      k.ibox('matte', 0x343a3e, fx - side * 0.42, 2.55, cs, 0.06, 0.18, openingW - 0.08);
      // Servery counter, kick panel, shelf and POS.
      k.ibox('satin', 0x22282c, fx - side * 0.3, 0.52, cs, 0.68, 0.88, len * 0.62);
      k.ibox('metal', 0xb8bfc4, fx - side * 0.3, 1.0, cs, 0.72, 0.065, len * 0.66);
      k.ibox('satin', 0xab8858, fx - side * 0.65, 0.53, cs, 0.06, 0.76, len * 0.62);
      for (let i = 0; i < 11; i++) k.ibox('satin', i % 2 ? 0x8f6f45 : 0x9d7c50, fx - side * 0.685, 0.54, cs - len * 0.28 + i * len * 0.056, 0.03, 0.68, 0.05);
      k.ibox('satin', 0x181c1f, fx - side * 0.5, 1.15, cs + len * 0.22, 0.32, 0.22, 0.05);
      k.ibox('glow', 0x69c7ff, fx - side * 0.53, 1.15, cs + len * 0.22, 0.02, 0.16, 0.2);
      for (let i = 0; i < 4; i++) k.icyl('satin', [0xc84535, 0xd7a43a, 0x5b8d58, 0xe8dfc9][i], fx - side * 0.24, 1.09, cs - len * 0.22 + i * 0.15, 0.045, 0.12);
      k.ibox('matte', 0x14181b, fx - side * 0.1, 3.46, cs, 0.14, 0.72, len * 0.9);
      k.sign(boxparkTraderSign(name, index), fx - side * 0.18, 3.46, cs, len * 0.82, 0.6, side > 0 ? -Math.PI / 2 : Math.PI / 2);
      for (const ds of [-len * 0.22, 0, len * 0.22]) {
        stool(k, fx - side * 0.98, cs + ds, index % 2 ? 0xd8502d : 0x2f6b69, 0.74, 0x262a2d, 0.17);
      }
      k.solid(cx - side * 0.45, cs, 2.05, len / 2 + 0.04);
    } else {
      const frontS = cs + dir * 1.3;
      const len = width, openingW = len * 0.55;
      k.ibox('satin', colour, cx, 1.5, cs, len, 3.0, 2.6);
      k.ibox('satin', shade(colour, 0.9), cx, 3.03, cs, len + 0.06, 0.14, 2.7);
      k.ibox('satin', shade(colour, 0.86), cx, 0.07, cs, len + 0.06, 0.14, 2.72);
      for (const dx of [-len / 2 + 0.06, len / 2 - 0.06]) {
        k.ibox('satin', darker, cx + dx, 1.5, frontS - dir * 0.03, 0.18, 3.0, 0.18);
      }
      for (let u = -len / 2 + 0.26; u <= len / 2 - 0.26; u += 0.265) {
        if (Math.abs(u) < openingW / 2 + 0.08) continue;
        k.ibox('satin', (Math.round(u * 10) % 2 === 0) ? ribColour : colour, cx + u, 1.5, frontS + dir * 0.03, 0.08, 2.72, 0.07);
      }
      for (let u = -len / 2 + 0.26; u <= len / 2 - 0.26; u += 0.265) {
        k.ibox('satin', ribColour, cx + u, 2.7, frontS + dir * 0.03, 0.08, 0.46, 0.07);
      }
      k.ibox('matte', 0x101315, cx, 1.74, frontS + dir * 0.02, openingW, 1.38, 0.1);
      k.ibox('glow', hatchColour, cx, 1.72, frontS + dir * 0.075, openingW - 0.2, 1.02, 0.035);
      k.ibox('matte', 0x1a1d20, cx, 1.38, frontS + dir * 0.085, openingW - 0.24, 0.06, 0.05);
      k.ibox('matte', 0x1a1d20, cx, 1.78, frontS + dir * 0.085, openingW - 0.24, 0.035, 0.05);
      for (let i = 0; i < 4; i++) {
        const xx = cx - openingW / 2 + 0.28 + i * ((openingW - 0.56) / 3);
        k.icyl('metal', 0x2d3236, xx, 1.56 + (i % 2) * 0.16, frontS + dir * 0.1, 0.085, 0.16);
        k.ibox('satin', [0xc84636, 0x4c8a58, 0xd7a33d, 0x3a6f95][(i + index) % 4], xx, 1.94, frontS + dir * 0.11, 0.22, 0.16, 0.035);
        k.iball('glow', 0xffd28d, xx, 2.34, frontS + dir * 0.13, 0.1, 0.07, 0.1);
      }
      k.ibox('metal', 0x868e94, cx, 2.55, frontS + dir * 0.22, openingW + 0.12, 0.26, 0.46);
      k.ibox('matte', 0x343a3e, cx, 2.55, frontS + dir * 0.42, openingW - 0.08, 0.18, 0.06);
      k.ibox('satin', 0x22282c, cx, 0.52, frontS + dir * 0.3, len * 0.62, 0.88, 0.68);
      k.ibox('metal', 0xb8bfc4, cx, 1.0, frontS + dir * 0.3, len * 0.66, 0.065, 0.72);
      k.ibox('satin', 0xab8858, cx, 0.53, frontS + dir * 0.65, len * 0.62, 0.76, 0.06);
      for (let i = 0; i < 11; i++) k.ibox('satin', i % 2 ? 0x8f6f45 : 0x9d7c50, cx - len * 0.28 + i * len * 0.056, 0.54, frontS + dir * 0.685, 0.05, 0.68, 0.03);
      k.ibox('satin', 0x181c1f, cx + len * 0.22, 1.15, frontS + dir * 0.5, 0.05, 0.22, 0.32);
      k.ibox('glow', 0x69c7ff, cx + len * 0.22, 1.15, frontS + dir * 0.53, 0.2, 0.16, 0.02);
      for (let i = 0; i < 4; i++) k.icyl('satin', [0xc84535, 0xd7a43a, 0x5b8d58, 0xe8dfc9][i], cx - len * 0.22 + i * 0.15, 1.09, frontS + dir * 0.24, 0.045, 0.12);
      k.ibox('matte', 0x14181b, cx, 3.46, frontS + dir * 0.1, len * 0.9, 0.72, 0.14);
      k.sign(boxparkTraderSign(name, index), cx, 3.46, frontS + dir * 0.18, len * 0.82, 0.6, dir > 0 ? Math.PI : 0);
      for (const dx of [-len * 0.22, 0, len * 0.22]) {
        stool(k, cx + dx, frontS + dir * 0.98, index % 2 ? 0x2f6b69 : 0xd8502d, 0.74, 0x262a2d, 0.17);
      }
      k.solid(cx, cs + dir * 1.2, len / 2 + 0.04, 2.25);
    }
  }
  for (const side of [-1, 1]) {
    for (let i = 0; i < 6; i++) container('s', side * (w / 2 - 1.4), 10.25 + i * 7.4, 6.9, 0);
  }
  for (const x of [-16.0, -7.9, 7.9, 16.0]) container('x', x, d - 1.5, 7.2, -1);
  for (const x of [-13.65, -6.55, 6.55, 13.65]) container('x', x, 1.55, 6.5, 1);

  // ---------------------------------------------- first-floor mezzanine
  // Playbox opened on the first floor in 2019, not on the ground-floor hall.
  // A full-width mezzanine over the entrance holds the games bar; its glazed
  // edge, signs and games are visible from below, while the ground floor stays
  // the food hall the BDP plan describes.
  const deckY = 4.36, deckT = 0.22, deckS0 = 0.44, deckS1 = 6.3, deckMid = (deckS0 + deckS1) / 2;
  k.ibox('satin', 0x24282c, 0, deckY - deckT / 2, deckMid, w - 0.8, deckT, deckS1 - deckS0);
  k.ibox('matte', 0x171a1d, 0, deckY - deckT / 2, deckS1 + 0.03, w - 0.8, 0.36, 0.1);
  for (const x of [-15, -7.5, 0, 7.5, 15]) {
    k.ibox('satin', 0x30363b, x, deckY - deckT - 0.14, deckMid, 0.22, 0.2, deckS1 - deckS0);
  }
  k.box(S.glass, 0, deckY + 0.55, deckS1 - 0.04, w - 1.4, 1.02, 0.035);
  k.ibox('metal', 0xc0c6cb, 0, deckY + 1.09, deckS1 - 0.04, w - 1.3, 0.055, 0.075);
  for (let x = -w / 2 + 0.9; x <= w / 2 - 0.8; x += 2.35) {
    k.ibox('satin', 0x32383d, x, deckY + 0.56, deckS1 - 0.04, 0.055, 1.04, 0.07);
  }
  for (const x of [-15, -9, -3, 3, 9, 15]) {
    for (const s of [1.9, 4.5]) ceilingLight(k, x, s, deckY - deckT - 0.07, 1.8, 0.2, 0xffe6bd);
  }
  const faceS = deckS1 + 0.1;
  const wordmark = canvasTexture(768, 192, (g, cw, ch) => {
    g.fillStyle = '#0c0e10'; g.fillRect(0, 0, cw, ch);
    fitText(g, 'BOXPARK', cw / 2, ch * 0.43, cw - 70, 128, '#ffffff', 900);
    fitText(g, 'WEMBLEY', cw / 2, ch * 0.82, cw - 280, 40, '#c9cbcd', 700);
  });
  k.ibox('matte', 0x0c0e10, -15.0, 5.06, faceS - 0.02, 5.8, 1.08, 0.08);
  k.sign(wordmark, -15.0, 5.06, faceS + 0.03, 5.5, 0.96, Math.PI);
  const playboxBoard = canvasTexture(1024, 176, (g, cw, ch) => {
    g.fillStyle = '#0d0a15'; g.fillRect(0, 0, cw, ch);
    g.strokeStyle = '#ff3ea5'; g.lineWidth = 8; g.strokeRect(8, 8, cw - 16, ch - 16);
    g.shadowColor = '#ff5ab5'; g.shadowBlur = 22;
    fitText(g, 'PLAYBOX', cw * 0.27, ch * 0.46, cw * 0.4, 86, '#ff6ec0', 900);
    g.shadowColor = '#4fe6e0'; g.shadowBlur = 16;
    fitText(g, 'FIRST FLOOR', cw * 0.55, ch * 0.32, cw * 0.3, 42, '#6cebe5', 800);
    g.shadowBlur = 0;
    fitText(g, 'GAMES BAR · DAY-GLO PING PONG · POOL · SHUFFLEBOARD · KARAOKE', cw * 0.65, ch * 0.64, cw * 0.58, 21, '#f2ecff', 700);
    fitText(g, '↑ Stairs by the right-hand containers', cw * 0.65, ch * 0.82, cw * 0.5, 20, '#b7a9cf', 600);
  });
  k.ibox('matte', 0x120d1c, -6.55, 5.08, faceS - 0.02, 7.1, 1.22, 0.08);
  k.sign(playboxBoard, -6.55, 5.08, faceS + 0.03, 6.9, 1.14, Math.PI);
  const directory = canvasTexture(1024, 512, (g, cw, ch) => {
    g.fillStyle = '#15181b'; g.fillRect(0, 0, cw, ch);
    g.strokeStyle = '#6d757b'; g.lineWidth = 5; g.strokeRect(6, 6, cw - 12, ch - 12);
    fitText(g, 'TRADERS OPEN BY MARCH 2019', cw / 2, 42, cw - 90, 38, '#f1a53c', 800);
    fitText(g, 'Container positions are estimated (?) · Playbox upstairs', cw / 2, 80, cw - 70, 21, '#c9c5ba', 700);
    const all = [...BOXPARK_TRADERS, ...BOXPARK_MORE];
    all.forEach((name, i) => {
      const col = Math.floor(i / 8), row = i % 8;
      fitText(g, name, 172 + col * 340, 132 + row * 41, 300, 25, '#ebe5d6', 700);
    });
    g.fillStyle = '#f1a53c'; g.beginPath(); g.arc(64, 472, 20, 0, Math.PI * 2); g.fill();
    fitText(g, '?', 64, 474, 28, 30, '#22180a', 900);
    fitText(g, 'unit position estimated · names from the 25 Mar 2019 opener list', cw / 2 + 26, 474, cw - 180, 21, '#c9c5ba', 600);
  });
  k.ibox('matte', 0x111417, 7.6, 5.28, faceS - 0.02, 7.5, 1.96, 0.08);
  k.sign(directory, 7.6, 5.28, faceS + 0.03, 7.3, 1.82, Math.PI);

  // Playbox games, arranged behind the balustrade across the mezzanine.
  {
    const y0 = deckY;
    k.ibox('satin', 0x1f1b2a, 0.2, y0 + 0.55, 4.05, 5.2, 1.1, 0.62);
    k.ibox('satin', 0xe7d9ff, 0.2, y0 + 1.13, 4.05, 5.34, 0.06, 0.78);
    k.ibox('glow', 0x37e5df, 0.2, y0 + 0.22, 3.72, 4.9, 0.035, 0.04);
    k.ibox('glow', 0xff4ba5, 0.2, y0 + 0.94, 3.72, 4.9, 0.03, 0.04);
    for (let i = 0; i < 6; i++) {
      k.icyl('metal', 0xc3c8cc, -1.9 + i * 0.32, y0 + 1.28, 3.9, 0.035, 0.28);
      k.ibox('satin', 0x18151f, -1.9 + i * 0.32, y0 + 1.44, 3.78, 0.08, 0.13, 0.14);
    }
    k.ibox('satin', 0x262033, 0.2, y0 + 1.9, 2.2, 5.4, 0.14, 0.3);
    k.ibox('glow', 0xff4ba5, 0.2, y0 + 1.81, 2.2, 5.0, 0.025, 0.05);
    for (let i = 0; i < 18; i++) {
      k.icyl('gloss', [0x36b8b3, 0xe23c8e, 0xdcb94e, 0x7a4ad1, 0xe0e4ef][i % 5], -2.3 + i * 0.3, y0 + 2.12, 2.25, 0.038, 0.28);
    }
    for (const x of [-1.7, -0.5, 0.7, 1.9]) stool(k, x, 5.05, 0x4b2c7a, 0.76, 0xff5ab5, 0.17);
    // Pool table on the left.
    {
      const x = -10.4, s = 4.72;
      k.ibox('satin', 0x3a261c, x, y0 + 0.78, s, 2.3, 0.2, 1.24);
      k.ibox('fabric', 0x2b7f9a, x, y0 + 0.89, s, 2.06, 0.03, 1.0);
      for (const dx of [-1.02, 1.02]) for (const ds of [-0.46, 0.46]) k.ibox('satin', 0x2b1c15, x + dx, y0 + 0.4, s + ds, 0.14, 0.8, 0.14);
      for (let i = 0; i < 6; i++) {
        const c = [0xf1dc51, 0xd43b32, 0x2f62b5, 0x5d3c9a, 0xe26e2d, 0x2f8f57][i];
        k.iball('gloss', c, x - 0.35 + (i % 3) * 0.2, y0 + 0.93, s - 0.14 + Math.floor(i / 3) * 0.25, 0.065, 0.065, 0.065);
      }
      k.iball('gloss', 0xf6f3ea, x + 0.55, y0 + 0.93, s + 0.1, 0.065, 0.065, 0.065);
      k.irod('satin', 0xd7b78a, x - 1.0, y0 + 0.93, s - 0.25, x + 1.0, y0 + 0.93, s - 0.25, 0.012);
    }
    // Day-glo ping-pong table on the far left.
    {
      const x = -16.7, s = 4.72;
      k.ibox('glow', 0xbdf500, x, y0 + 0.79, s, 2.45, 0.06, 1.28);
      k.ibox('satin', 0x1b1e24, x, y0 + 0.39, s, 2.2, 0.74, 1.1);
      k.ibox('satin', 0xf0f0e8, x, y0 + 0.83, s, 2.4, 0.008, 0.025);
      k.ibox('satin', 0xf0f0e8, x, y0 + 0.83, s, 0.025, 0.008, 1.22);
      k.ibox('matte', 0xe9e6ff, x, y0 + 0.97, s, 0.025, 0.18, 1.34);
      k.ibox('glow', 0xff52a8, x - 0.75, y0 + 0.84, s - 0.28, 0.16, 0.02, 0.16);
      k.iball('glow', 0xffec4f, x + 0.9, y0 + 0.87, s + 0.2, 0.06, 0.06, 0.06);
    }
    // Table football.
    {
      const x = -4.8, s = 5.08;
      k.ibox('satin', 0x3a2a20, x, y0 + 0.82, s, 1.6, 0.22, 0.86);
      k.ibox('fabric', 0x2a7b4a, x, y0 + 0.94, s, 1.42, 0.025, 0.68);
      for (const dx of [-0.7, 0.7]) for (const ds of [-0.34, 0.34]) k.ibox('satin', 0x2a211b, x + dx, y0 + 0.4, s + ds, 0.1, 0.8, 0.1);
      for (let i = 0; i < 6; i++) {
        const rx = x - 0.55 + i * 0.22;
        k.irod('metal', 0xc7cbd0, rx, y0 + 1.0, s - 0.48, rx, y0 + 1.0, s + 0.48, 0.018);
        for (let j = 0; j < 3; j++) k.icyl('satin', i % 2 ? 0xf1eee5 : 0xd84336, rx, y0 + 0.99, s - 0.2 + j * 0.2, 0.035, 0.09);
      }
    }
    // Shuffleboard to the right of the bar.
    {
      const x = 4.9, s = 5.05;
      k.ibox('satin', 0x7e5a34, x, y0 + 0.82, s, 2.6, 0.16, 0.68);
      k.ibox('satin', 0xcaa66e, x, y0 + 0.9, s, 2.44, 0.025, 0.56);
      for (const dx of [-1.05, -0.3, 0.45, 1.1]) k.ibox('glow', 0x78c9e8, x + dx, y0 + 0.92, s, 0.025, 0.012, 0.5);
      for (const dx of [-0.8, 0, 0.8]) {
        k.icyl('gloss', dx < 0 ? 0xe64d3d : 0x3f7ccf, x + dx, y0 + 0.94, s, 0.07, 0.035);
      }
      for (const dx of [-0.95, 0.95]) k.ibox('satin', 0x2a1f18, x + dx, y0 + 0.41, s, 0.12, 0.82, 0.54);
    }
    // Viewing screen and karaoke corner on the right.
    k.ibox('matte', 0x16121f, 10.6, y0 + 1.52, 2.6, 2.6, 1.25, 0.08);
    const viewScreen = canvasTexture(512, 240, (g, cw, ch) => {
      g.fillStyle = '#120e1c'; g.fillRect(0, 0, cw, ch);
      g.fillStyle = '#ff4ba5'; g.fillRect(0, 0, cw, 38);
      fitText(g, 'PLAYBOX · LIVE SPORT & KARAOKE', cw / 2, 20, cw - 30, 21, '#ffffff', 800);
      for (let i = 0; i < 6; i++) {
        g.fillStyle = ['#2e6b8f', '#a6457e', '#6f7fd0', '#c05632', '#3c8b72', '#8f6cc2'][i];
        g.globalAlpha = 0.7; g.fillRect(20 + i * 80, 56, 64, 138 - (i % 3) * 18);
      }
      g.globalAlpha = 1; fitText(g, 'KARAOKE · FRIDAYS FROM 8', cw / 2, 220, cw - 50, 22, '#ffe9a8', 800);
    });
    k.sign(viewScreen, 10.6, y0 + 1.52, 2.55, 2.44, 1.1, Math.PI);
    for (const x of [-10, -4, 3, 9]) {
      k.ibox('glow', (x + 10) % 2 ? 0x4fe6e0 : 0xff4ba5, x, y0 + 2.72, 3.6, 3.2, 0.045, 0.05);
    }
  }

  // Stairs along the right wall up to the Playbox mezzanine.
  {
    const sx = 20.38, sBottom = 0.92, step = 0.232, rise = 0.19, count = 22;
    for (let i = 0; i < count; i++) {
      const topY = (i + 1) * rise;
      const ss = sBottom + i * step;
      k.ibox('satin', 0x3d4348, sx, topY - 0.045, ss, 1.45, 0.09, step + 0.025);
      k.ibox('metal', 0xc6ccd1, sx, topY + 0.006, ss - step / 2, 1.45, 0.03, 0.035);
      k.ibox('matte', 0x1b1e21, sx, topY / 2 - 0.05, ss, 1.35, topY - 0.1, 0.08);
    }
    k.irod('metal', 0xc1c7cc, 21.11, 0.96, sBottom, 21.11, 5.06, sBottom + count * step, 0.032);
    k.irod('metal', 0xc1c7cc, 21.11, 0.42, sBottom + 0.1, 21.11, 4.46, sBottom + count * step, 0.022);
    for (let i = 0; i < 5; i++) {
      const ss = sBottom + i * (count * step / 4);
      const yy = 0.98 + (ss - sBottom) * (rise / step);
      k.irod('metal', 0xb9bfc4, 21.11, yy - 0.66, ss, 21.11, yy, ss, 0.022);
    }
    k.ibox('satin', 0x24282c, 19.68, 2.1, 3.4, 0.07, 4.2, 5.5);
    k.solid(sx, 3.42, 0.88, 3.1);
    const arrow = canvasTexture(512, 128, (g, cw, ch) => {
      g.fillStyle = '#130e1d'; g.fillRect(0, 0, cw, ch);
      g.strokeStyle = '#ff52a8'; g.lineWidth = 5; g.strokeRect(4, 4, cw - 8, ch - 8);
      fitText(g, 'PLAYBOX  ↑', cw * 0.42, ch * 0.5, cw * 0.6, 54, '#ff78c8', 900);
      fitText(g, 'FIRST FLOOR', cw * 0.8, ch * 0.52, cw * 0.3, 22, '#72ebe6', 800);
    });
    k.ibox('matte', 0x130e1d, 20.15, 2.78, 6.38, 1.44, 0.42, 0.06);
    k.sign(arrow, 20.15, 2.78, 6.33, 1.36, 0.34, 0);
  }

  // Cloakroom / merchandise desk under the mezzanine, left front.
  {
    const x = -20.45, s = 3.3;
    k.ibox('satin', 0x1f2428, x, 0.5, s, 0.7, 0.95, 2.45);
    k.ibox('satin', 0xab8756, x - 0.02, 1.0, s, 0.86, 0.065, 2.58);
    for (let i = 0; i < 12; i++) k.ibox('satin', i % 3 === 0 ? 0x8c6a43 : 0x9d7a4d, x + 0.36, 0.53, s - 1.07 + i * 0.19, 0.035, 0.76, 0.1);
    k.ibox('satin', 0x181c1f, x, 1.16, s - 0.7, 0.08, 0.24, 0.36);
    k.ibox('glow', 0x6ecaff, x + 0.05, 1.16, s - 0.7, 0.02, 0.18, 0.28);
    for (let i = 0; i < 4; i++) k.ibox('satin', [0x2a2d31, 0xe7b13a, 0x2f6b69, 0xbb432f][i], x + 0.03, 1.1 + i * 0.014, s + 0.35, 0.32, 0.03, 0.34);
    k.solid(x, s, 0.52, 1.42);
    const cloak = canvasTexture(768, 160, (g, cw, ch) => {
      g.fillStyle = '#171b1e'; g.fillRect(0, 0, cw, ch);
      g.fillStyle = '#e2a23f'; g.fillRect(0, 0, cw, 8);
      fitText(g, 'CLOAKROOM · MERCH', cw / 2, 62, cw - 50, 46, '#f3eee4', 800);
      fitText(g, 'Bags · Coats · BOXPARK tees & totes', cw / 2, 118, cw - 70, 24, '#c6b18e', 700);
    });
    k.sign(cloak, -21.93, 2.5, s, 2.55, 0.52, Math.PI / 2);
    for (let i = 0; i < 6; i++) {
      k.ibox('satin', 0x2c3034, -21.9, 1.72, s - 1.25 + i * 0.5, 0.14, 0.12, 0.12);
      k.ibox('fabric', [0x2c2f33, 0xe5dfd2, 0x913c33, 0x2e5f68, 0x1c1e21, 0xc7943e][i], -21.84, 1.28, s - 1.25 + i * 0.5, 0.18, 0.7, 0.42);
    }
  }

  // ---------------------------------------------------- island bar
  {
    const bx = 0, bs = 25.0;
    k.ibox('satin', 0x8e6d47, bx, 0.56, bs, 8.2, 1.12, 3.0);
    k.ibox('satin', 0x1f2326, bx, 0.2, bs, 8.45, 0.4, 3.2);
    k.ibox('metal', 0xc3c9cd, bx, 1.16, bs, 9.0, 0.07, 3.6);
    k.ibox('matte', 0x2a2622, bx, 1.09, bs, 8.6, 0.07, 3.3);
    for (let i = 0; i < 30; i++) {
      const x = bx - 3.9 + i * 0.269;
      for (const side of [-1, 1]) k.ibox('satin', i % 2 ? 0xaa8351 : 0x9a7546, x, 0.6, bs + side * 1.52, 0.11, 0.92, 0.035);
    }
    for (let i = 0; i < 11; i++) {
      const s = bs - 1.38 + i * 0.276;
      for (const side of [-1, 1]) k.ibox('satin', i % 2 ? 0xaa8351 : 0x9a7546, bx + side * 4.12, 0.6, s, 0.035, 0.92, 0.11);
    }
    k.irod('metal', 0xb59a63, bx - 4.3, 0.22, bs - 1.72, bx + 4.3, 0.22, bs - 1.72, 0.028);
    k.irod('metal', 0xb59a63, bx - 4.3, 0.22, bs + 1.72, bx + 4.3, 0.22, bs + 1.72, 0.028);
    k.irod('metal', 0xb59a63, bx - 4.3, 0.22, bs - 1.72, bx - 4.3, 0.22, bs + 1.72, 0.028);
    k.irod('metal', 0xb59a63, bx + 4.3, 0.22, bs - 1.72, bx + 4.3, 0.22, bs + 1.72, 0.028);
    for (const dx of [-4.15, 4.15]) for (const ds of [-1.45, 1.45]) {
      k.ibox('satin', 0x2c3135, bx + dx, 1.85, bs + ds, 0.09, 1.4, 0.09);
    }
    k.ibox('satin', 0x22262a, bx, 2.72, bs, 8.8, 0.12, 3.25);
    k.ibox('glow', 0xffdc9e, bx, 2.63, bs, 8.2, 0.025, 2.6);
    for (const ds of [-1.25, 1.25]) {
      k.ibox('metal', 0xb4bbc0, bx, 2.36, bs + ds, 7.2, 0.035, 0.04);
      for (let i = 0; i < 22; i++) {
        k.icone('gloss', 0xd7e9ec, bx - 3.45 + i * 0.33, 2.22, bs + ds, 0.055, 0.16, Math.PI);
      }
    }
    for (const ds of [-0.6, 0.6]) {
      for (let i = 0; i < 16; i++) {
        k.icyl('gloss', [0x315b45, 0x7b3a2d, 0x36597a, 0xd1a04f, 0x436150][(i + (ds > 0 ? 2 : 0)) % 5],
          bx - 3.6 + i * 0.48, 1.4, bs + ds, 0.048, 0.36);
        k.icyl('gloss', [0x315b45, 0x7b3a2d, 0x36597a, 0xd1a04f, 0x436150][(i + (ds > 0 ? 2 : 0)) % 5],
          bx - 3.6 + i * 0.48, 1.61, bs + ds, 0.02, 0.13);
      }
    }
    for (let i = 0; i < 6; i++) {
      const x = bx + 0.9 + i * 0.26;
      k.icyl('metal', 0xc2c8cc, x, 1.36, bs - 0.45, 0.035, 0.32);
      k.ibox('satin', 0x202428, x, 1.56, bs - 0.45, 0.07, 0.12, 0.16, 0.25);
    }
    k.ibox('satin', 0x22272a, bx - 2.6, 1.42, bs, 0.55, 0.46, 0.42);
    k.ibox('glow', 0xffbf6b, bx - 2.6, 1.3, bs - 0.23, 0.28, 0.055, 0.02);
    k.ibox('satin', 0x1c2023, bx + 3.0, 1.38, bs - 0.2, 0.42, 0.32, 0.08, 0.2);
    k.ibox('glow', 0x8ac7ee, bx + 3.0, 1.38, bs - 0.25, 0.34, 0.24, 0.02, 0.2);
    const barSign = canvasTexture(512, 160, (g, cw, ch) => {
      g.fillStyle = '#171a1d'; g.fillRect(0, 0, cw, ch);
      g.strokeStyle = '#f0a63c'; g.lineWidth = 8; g.strokeRect(6, 6, cw - 12, ch - 12);
      fitText(g, 'BAR', cw * 0.38, ch * 0.5, cw * 0.46, 92, '#f3c16e', 900);
      fitText(g, 'COCKTAILS · BEER · SOFT DRINKS', cw * 0.74, ch * 0.52, cw * 0.46, 22, '#e8e2d4', 700);
    });
    k.sign(barSign, bx, 2.42, bs - 1.64, 3.8, 0.56, 0);
    for (const dx of [-3.1, -1.55, 0, 1.55, 3.1]) {
      stool(k, bx + dx, bs - 2.12, 0xa44a2d, 0.78, 0x2a2d30, 0.17);
      stool(k, bx + dx, bs + 2.12, 0x2f6b69, 0.78, 0x2a2d30, 0.17);
    }
    k.solid(bx, bs, 4.95, 2.45);
  }

  // Long communal dining tables either side of the central spine.
  const rows = [12.7, 18.5, 31.5, 37.3, 43.1];
  rows.forEach((row, ri) => {
    for (const side of [-1, 1]) {
      const cx = side * 6.9;
      k.ibox('satin', 0x9e7b4f, cx, 0.78, row, 10.4, 0.08, 1.08);
      k.ibox('matte', 0x23272a, cx, 0.72, row, 10.2, 0.1, 0.92);
      for (const ds of [-0.86, 0.86]) {
        k.ibox('satin', 0x9a784c, cx, 0.46, row + ds, 10.4, 0.065, 0.36);
        for (const dx of [-4.6, -2.3, 0, 2.3, 4.6]) k.ibox('satin', 0x2a2e31, cx + dx, 0.22, row + ds, 0.08, 0.44, 0.3);
      }
      for (const dx of [-4.9, 0, 4.9]) for (const ds of [-0.36, 0.36]) k.ibox('satin', 0x292d30, cx + dx, 0.37, row + ds, 0.09, 0.7, 0.09);
      for (let i = 0; i < 4; i++) {
        const tx = cx - 3.7 + i * 2.46;
        k.ibox('satin', [0x262b2f, 0x8c4d2b, 0x356160, 0x2a2d31][(i + ri) % 4], tx, 0.835, row - 0.22, 0.46, 0.028, 0.34, 0.08);
        k.iball('satin', [0xd9a13d, 0xc34a36, 0xe6ddc7][i % 3], tx + 0.04, 0.87, row - 0.23, 0.11, 0.09, 0.11);
        k.icyl('satin', 0xe9e4d8, tx + 0.16, 0.87, row - 0.18, 0.04, 0.1);
        for (const dx2 of [-0.24, 0.24]) k.ibox('satin', 0x1f2326, tx + dx2, 0.9, row + 0.32, 0.16, 0.04, 0.22);
      }
      k.solid(cx, row, 5.35, 1.3);
    }
  });

  // ------------------------------------------------ stage and event screen
  {
    const bx = 0, bs = 53.8;
    k.ibox('satin', 0x1e2225, bx, 0.4, bs, 8.0, 0.8, 3.2);
    k.ibox('satin', 0x927146, bx, 0.84, bs, 8.2, 0.07, 3.3);
    k.ibox('satin', 0x6f5536, bx - 1.6, 0.68, 52.16, 3.4, 0.28, 0.34);
    k.ibox('satin', 0x6f5536, bx + 1.6, 0.68, 52.16, 3.4, 0.28, 0.34);
    for (const dx of [-1.7, 1.7]) {
      k.ibox('satin', 0x2a2e31, bx + dx, 0.34, 52.1, 3.2, 0.48, 0.24);
      k.ibox('matte', 0x17191c, bx + dx, 0.62, 51.94, 3.0, 0.06, 0.045);
    }
    // Backline silhouettes and monitor wedges.
    k.icyl('satin', 0xc7532e, 0, 1.3, 54.15, 0.36, 0.42);
    for (const dx of [-0.5, 0.5]) {
      k.icyl('satin', 0x262a2e, dx, 1.2, 54.0, 0.08, 0.5);
      k.icyl('metal', 0xc1c6ca, dx, 1.8, 54.0, 0.02, 0.7);
    }
    for (const dx of [-2.2, 2.2]) {
      k.ibox('satin', 0x1d2024, dx, 0.95, 52.5, 0.62, 0.3, 0.44, dx > 0 ? -0.3 : 0.3);
      k.ibox('satin', 0x2c3034, dx * 1.2, 1.05, 53.35, 0.5, 1.12, 0.44);
      k.icyl('matte', 0x16191b, dx * 1.2, 1.05, 53.08, 0.17, 0.03, Math.PI / 2);
    }
    for (const dx of [-5.0, 5.0]) {
      for (let i = 0; i < 3; i++) k.ibox('satin', 0x1b1e21, dx, 0.46 + i * 0.42, 53.2, 0.72, 0.4, 0.62);
      k.ibox('metal', 0x4c5359, dx, 1.72, 53.2, 0.74, 0.04, 0.64);
      k.solid(dx, 53.2, 0.46, 0.44);
    }
    for (const dx of [-4.8, 4.8]) {
      k.ibox('satin', 0x2e3439, dx, 3.8, 54.4, 0.26, 6.2, 0.26);
      k.irod('metal', 0x4a5158, dx, 1.0, 54.4, dx, 6.2, 54.4, 0.03);
      k.irod('metal', 0x4a5158, dx, 1.0, 53.6, dx, 6.2, 53.6, 0.03);
    }
    k.ibox('satin', 0x2e3439, 0, 6.84, 54.4, 9.8, 0.28, 0.28);
    k.ibox('matte', 0x1c2023, 0, 6.5, 54.1, 9.0, 0.18, 0.18);
    const lampColours = [0xff8b4d, 0xffd36e, 0x67d6ff, 0xff6caf, 0xffd36e];
    const lampXs = [-3.4, -1.7, 0, 1.7, 3.4];
    lampXs.forEach((dx, i) => {
      k.ibox('satin', 0x22262a, dx, 6.26, 54.0, 0.28, 0.34, 0.34, 0.25);
      k.ibox('glow', lampColours[i], dx, 6.08, 54.18, 0.18, 0.05, 0.18);
    });
    k.ibox('matte', 0x0c0f12, 0, 4.28, d - 0.14, 9.5, 4.1, 0.16);
    const screen = canvasTexture(1024, 448, (g, cw, ch) => {
      g.fillStyle = '#0a0d10'; g.fillRect(0, 0, cw, ch);
      const palette = ['#2d6f8e', '#c4542f', '#d9a13b', '#3f7a5c', '#8a3d5a', '#4b4f9e'];
      for (let i = 0; i < 28; i++) {
        g.fillStyle = palette[i % palette.length];
        g.globalAlpha = 0.22 + ((i * 7) % 4) * 0.085;
        g.fillRect(i * (cw / 28) + 4, 20 + ((i * 53) % 110), cw / 28 - 8, ch - 40 - ((i * 53) % 110));
      }
      g.globalAlpha = 1;
      g.fillStyle = 'rgba(7,9,11,.7)'; g.fillRect(cw * 0.1, ch * 0.23, cw * 0.8, ch * 0.55);
      fitText(g, 'BOXPARK WEMBLEY', cw / 2, ch * 0.4, cw * 0.7, 86, '#ffffff', 900);
      fitText(g, 'LIVE EVENTS · FAN ZONE · 2,000 CAPACITY', cw / 2, ch * 0.59, cw * 0.64, 34, '#efb14a', 700);
      fitText(g, 'STAGE', cw / 2, ch * 0.74, 200, 26, '#c9d2d8', 700);
    });
    k.sign(screen, 0, 4.28, d - 0.23, 9.2, 3.85, 0);
    k.solid(0, bs - 0.45, 4.3, 1.95);
  }

  // Bins, wayfinding and high side-wall panels.
  for (const [x, s] of [[-17.4, 8.6], [17.4, 8.6], [-17.4, 50.6], [17.4, 50.6], [-8.2, 28.8], [8.2, 28.8]]) {
    k.icyl('satin', 0x2f6b69, x, 0.46, s, 0.24, 0.92);
    k.ibox('matte', 0x171a1c, x, 0.95, s, 0.5, 0.08, 0.5);
    k.solid(x, s, 0.3, 0.3);
  }
  const wayfinding = canvasTexture(768, 128, (g, cw, ch) => {
    g.fillStyle = '#171b1e'; g.fillRect(0, 0, cw, ch);
    g.fillStyle = '#f0a63c'; g.fillRect(0, 0, cw, 8);
    fitText(g, 'STAGE  ↑   ·   TOILETS  →   ·   PLAYBOX  ↑', cw / 2, ch * 0.55, cw - 50, 38, '#f2eee4', 800);
  });
  k.sign(wayfinding, 0, 3.25, 52.7, 5.8, 0.5, 0);
  for (const side of [-1, 1]) {
    const x = side * (w / 2 - 0.06);
    for (const s of [20, 34, 48]) {
      k.ibox('satin', 0x3c454c, x, 4.9, s, 0.08, 1.7, 2.6);
      k.ibox('glow', 0xffe7c1, x - side * 0.05, 4.9, s, 0.02, 1.34, 2.2);
      for (let i = -1; i <= 1; i++) k.ibox('matte', 0x1a1e21, x - side * 0.075, 4.9, s + i * 0.74, 0.05, 1.42, 0.06);
    }
  }
  for (const x of [-16, -8, 8, 16]) {
    k.irod('matte', 0x7d2e2e, x, h - 1.58, 10, x, h - 1.58, 56, 0.035);
    for (let s = 12; s < 56; s += 4.0) k.icone('metal', 0xc1c6ca, x, h - 1.7, s, 0.045, 0.13);
  }
  k.lamp(0xffdfb5, 68, 36, -10.5, 7.3, 14.5);
  k.lamp(0xffdfb5, 68, 36, 10.5, 7.3, 14.5);
  k.lamp(0xffdfb5, 70, 36, -10.5, 7.3, 42.0);
  k.lamp(0xffdfb5, 70, 36, 10.5, 7.3, 42.0);

  return finishRoom(base);
}

// ------------------------------------------------------- Wembley Park Market

function buildMarket(spec, surfaces) {
  const base = baseRoom(spec, surfaces, { openingHalf: 1.4, glazed: true, frame: 0x222623, ceiling: 0xede7da });
  const { kit: k, S, w, d, h } = base;
  const green = 0x2c3a33, dark = 0x232825, oak = 0xc39d68, cream = 0xf1ead9;
  doormat(k, 'WEMBLEY PARK MARKET', '27–29 OLYMPIC WAY · EST. MODULAR LAYOUT', '#6c9a52', 2.6, 0.86);
  // Exposed timber beams and track lighting.
  for (let s = 3.0; s < d - 1; s += 3.3) {
    k.ibox('satin', 0x9d7a4d, 0, h - 0.14, s, w - 0.4, 0.18, 0.2);
    k.ibox('matte', 0x1f2321, 0, h - 0.28, s, 0.12, 0.12, 0.12);
    for (const x of [-4.2, -1.4, 1.4, 4.2]) {
      k.ibox('matte', 0x1f2321, x, h - 0.32, s, 0.12, 0.16, 0.12);
      k.ibox('glow', 0xffe9c1, x, h - 0.42, s, 0.14, 0.035, 0.14);
    }
  }
  // Colour-washed feature wall at the rear and a large interior name board.
  k.ibox('satin', 0x23362e, 0, 1.8, d - 0.06, w - 0.3, 3.5, 0.08);
  for (let i = 0; i < 16; i++) {
    k.ibox('satin', i % 2 ? 0x2c4a3f : 0x243b32, -w / 2 + 0.45 + i * 0.88, 1.85, d - 0.13, 0.12, 3.25, 0.07);
  }
  wallSign(k, (g, cw, ch) => {
    g.fillStyle = cream; g.fillRect(0, 0, cw, ch);
    g.strokeStyle = '#232826'; g.lineWidth = 8; g.strokeRect(5, 5, cw - 10, ch - 10);
    fitText(g, 'WEMBLEY PARK MARKET', cw / 2, ch * 0.42, cw - 80, 64, '#1e2321', 800);
    fitText(g, '27–29 OLYMPIC WAY · INDEPENDENT MAKERS, FOOD & VINTAGE', cw / 2, ch * 0.76, cw - 130, 22, '#5a5f58', 700);
  }, 0, 3.05, d - 0.2, 6.8, 0.84, 0);
  wallSign(k, (g, cw, ch) => {
    g.fillStyle = cream; g.fillRect(0, 0, cw, ch);
    g.strokeStyle = '#232826'; g.lineWidth = 8; g.strokeRect(5, 5, cw - 10, ch - 10);
    fitText(g, 'WEMBLEY PARK MARKET', cw / 2, ch * 0.4, cw - 70, 64, '#1e2321', 800);
    fitText(g, 'LAUNCH TRADERS · JULY 2019 · MODULAR LAYOUT EST.', cw / 2, ch * 0.77, cw - 160, 21, '#5a5f58', 700);
  }, 0, 3.02, 0.3, 6.4, 0.8, Math.PI);

  function badge(name, sure = true, sub = '', signW = 3.8) {
    const W = Math.max(512, Math.min(1536, Math.round(112 * signW / 0.62)));
    return canvasTexture(W, 112, (g, cw, ch) => {
      g.fillStyle = '#222623'; g.fillRect(0, 0, cw, ch);
      g.strokeStyle = '#e8e1d1'; g.lineWidth = 3; g.strokeRect(4, 4, cw - 8, ch - 8);
      fitText(g, name, cw / 2 - (sure ? 0 : 24), ch * (sub ? 0.38 : 0.5) + 2, cw - (sure ? 80 : 150), sub ? 42 : 44, '#f3ecdc', 800);
      if (sub) fitText(g, sub, cw / 2, ch * 0.74, cw - 80, 22, '#b9c6a9', 700);
      if (!sure) {
        g.fillStyle = '#f0a63c'; g.beginPath(); g.arc(cw - 56, ch / 2, 27, 0, Math.PI * 2); g.fill();
        fitText(g, '?', cw - 56, ch / 2 + 2, 36, 38, '#22180a', 900);
      }
    });
  }

  // Shared bay shell: stall counter, back shelving, side panels and sign.
  function bayFrame(side, sC, width, sure, name, sub, accent = green) {
    const xBack = side * (w / 2 - 0.6), xFront = side * (w / 2 - 2.42), xCounter = side * (w / 2 - 2.06);
    k.ibox('satin', 0xf1ebe0, xBack, 1.38, sC, 1.1, 2.76, width - 0.2);
    for (const y of [1.28, 1.78, 2.26]) k.ibox('satin', oak, side * (w / 2 - 0.3), y, sC, 0.32, 0.045, width - 0.32);
    for (const ds of [-(width / 2 - 0.28), width / 2 - 0.28]) k.ibox('satin', oak, side * (w / 2 - 0.3), 1.7, sC + ds, 0.05, 2.2, 0.05);
    k.ibox('satin', oak, xCounter, 0.47, sC, 0.62, 0.94, width - 0.16);
    k.ibox('satin', 0xf2eee5, xCounter, 0.96, sC, 0.72, 0.05, width - 0.08);
    k.ibox('satin', accent, xCounter - side * 0.33, 0.49, sC, 0.04, 0.72, width - 0.34);
    for (let i = 0; i < 10; i++) {
      k.ibox('satin', i % 2 ? 0xe7c18d : 0xd2aa72, xCounter - side * 0.36, 0.5, sC - (width - 0.6) / 2 + i * ((width - 0.6) / 9), 0.028, 0.68, 0.06);
    }
    for (const end of [-1, 1]) {
      k.ibox('satin', 0x262d29, side * (w / 2 - 1.22), 1.36, sC + end * (width / 2 - 0.035), 2.4, 2.72, 0.07);
      k.ibox('glow', 0xffe3b2, side * (w / 2 - 1.95), 2.08, sC + end * (width / 2 - 0.04), 0.05, 1.72, 0.03);
    }
    k.ibox('satin', dark, xFront, 2.93, sC, 0.12, 0.12, width + 0.03);
    k.ibox('matte', 0x1c211f, xFront - side * 0.06, 2.55, sC, 0.12, 0.64, width - 0.3);
    k.sign(badge(name, sure, sub, width - 0.5), xFront - side * 0.13, 2.55, sC, width - 0.5, 0.62,
      side < 0 ? Math.PI / 2 : -Math.PI / 2);
    k.solid(side * (w / 2 - 1.24), sC, 1.25, width / 2 + 0.02);
    return { xBack, xCounter, xFront };
  }

  // ------------------------------------------- left row: launch traders
  // Patoka — refill station for food, toiletries and cleaning products.
  {
    const s = 4.4, cols = bayFrame(-1, s, 4.3, true, 'PATOKA', 'ZERO-WASTE REFILL · FOOD · HOME', 0x4f7a52);
    const { xBack, xCounter } = cols;
    for (let i = 0; i < 6; i++) {
      const ss = s - 1.35 + i * 0.54;
      k.icyl('satin', 0xe9e5da, xBack - 0.05, 1.55, ss, 0.15, 0.54);
      k.icyl('gloss', [0xd2a14b, 0xe8dcc0, 0x8b5d3c, 0x6c8e56, 0xcaa64e, 0xdecfb0][i], xBack - 0.05, 1.47, ss, 0.13, 0.36);
      k.icone('metal', 0xb8bec2, xBack - 0.05, 1.22, ss, 0.08, 0.14);
      k.ibox('metal', 0xb8bec2, xBack - 0.22, 1.14, ss, 0.16, 0.035, 0.045);
      k.ibox('matte', 0xf3eee2, xBack - 0.36, 1.5, ss, 0.02, 0.16, 0.2);
    }
    for (let i = 0; i < 5; i++) {
      const ss = s - 1.25 + i * 0.62;
      k.icyl('gloss', [0xcfa24a, 0x7d9c5d, 0x9c6a42, 0xe7d5ae, 0x66859b][i], xCounter, 1.18, ss, 0.12, 0.38);
      k.icyl('metal', 0xb9c0c4, xCounter, 1.44, ss, 0.07, 0.14);
      k.ibox('matte', 0xf2eee2, xCounter - 0.3, 1.12, ss, 0.04, 0.18, 0.24);
    }
    for (let i = 0; i < 8; i++) {
      k.icyl('gloss', [0xc9984f, 0xe4d9c0, 0x6f8f56, 0x935f3e][i % 4], xBack - 0.02, 2.02, s - 1.4 + i * 0.4, 0.085, 0.24);
    }
    k.ibox('satin', 0x4f7a52, xCounter - 0.32, 1.36, s, 0.04, 0.38, 1.8);
    wallSign(k, (g, cw, ch) => {
      g.fillStyle = '#243a3a'; g.fillRect(0, 0, cw, ch);
      fitText(g, 'REFILL · REUSE · REPEAT', cw / 2, ch * 0.42, cw - 40, 46, '#f1ead9', 800);
      fitText(g, 'Bring a jar or bottle · Zero-waste essentials', cw / 2, ch * 0.74, cw - 40, 26, '#b8d6b2', 700);
    }, xCounter + 0.36, 1.32, s, 1.7, 0.3, Math.PI / 2);
  }
  // Lagom — soy wax candles and home fragrance.
  {
    const s = 9.0, cols = bayFrame(-1, s, 4.3, true, 'LAGOM', 'PLANT-BASED SOY CANDLES', 0xb08a54);
    const { xBack, xCounter } = cols;
    for (let row = 0; row < 3; row++) {
      for (let i = 0; i < 8; i++) {
        const ss = s - 1.45 + i * 0.41, y = 1.36 + row * 0.5;
        k.icyl('gloss', [0xe8d7b9, 0xd9bd8c, 0x9b7f58, 0xf1e7d4][i % 4], xBack - 0.04, y + 0.04, ss, 0.085, 0.15);
        k.icyl('matte', 0x2a2825, xBack - 0.04, y + 0.12, ss, 0.085, 0.025);
        k.ibox('glow', 0xffcf88, xBack - 0.04, y + 0.17, ss, 0.025, 0.05, 0.025);
        k.ibox('matte', 0xf0e7d5, xBack - 0.135, y + 0.08, ss, 0.014, 0.075, 0.1);
      }
    }
    for (let i = 0; i < 6; i++) {
      const ss = s - 1.4 + i * 0.56;
      k.icyl('gloss', [0xe8d7b9, 0xd9bd8c, 0xf1e7d4, 0xbb9a6c, 0xeadcc3, 0xcbb086][i], xCounter, 1.12, ss, 0.1, 0.24);
      k.icyl('matte', 0x2a2825, xCounter, 1.255, ss, 0.1, 0.02);
      k.icyl('glow', 0xffd48d, xCounter + 0.02, 1.31, ss, 0.04, 0.05);
      k.ibox('satin', 0xf0e4ce, xCounter - 0.28, 1.06, ss, 0.22, 0.12, 0.24, 0.15);
      k.ibox('matte', 0x6f5b43, xCounter - 0.3, 1.07, ss, 0.14, 0.085, 0.18, 0.15);
    }
    k.ibox('satin', 0x5a4633, xCounter - 0.15, 1.04, s + 1.65, 0.42, 0.1, 0.3);
    k.ibox('matte', 0xf1e7d5, xCounter - 0.17, 1.13, s + 1.65, 0.3, 0.08, 0.21);
    wallSign(k, (g, cw, ch) => {
      g.fillStyle = '#2d2a24'; g.fillRect(0, 0, cw, ch);
      fitText(g, 'LAGOM', cw / 2, ch * 0.36, cw - 160, 68, '#f0e4cd', 800);
      fitText(g, 'SOY WAX CANDLES · HAND-POURED IN LONDON', cw / 2, ch * 0.68, cw - 90, 24, '#d5b77e', 700);
    }, xCounter + 0.36, 1.55, s + 1.4, 1.0, 0.5, Math.PI / 2);
  }
  // Duck Pond Market — local, ethical and vintage collective.
  {
    const s = 13.6, cols = bayFrame(-1, s, 4.3, true, 'DUCK POND MARKET', 'LOCAL · ETHICAL · VINTAGE FINDS', 0x5e7c5a);
    const { xBack, xCounter } = cols;
    const goods = [0xb7542f, 0x4f7da5, 0x6e9b5a, 0xd9a441, 0xd8c3a0, 0x7a4a34, 0xd46a86, 0x8b6f94];
    for (let i = 0; i < 8; i++) {
      const ss = s - 1.5 + i * 0.42;
      k.ibox('satin', goods[i % goods.length], xBack - 0.02, 1.42 + (i % 2) * 0.4, ss, 0.26, 0.26, 0.32, (i % 3 - 1) * 0.1);
      k.ibox('matte', 0xece3cf, xBack - 0.16, 1.44 + (i % 2) * 0.4, ss, 0.012, 0.1, 0.16);
      k.ibox('satin', goods[(i + 3) % goods.length], xBack - 0.02, 2.08, ss, 0.26, 0.24, 0.3);
    }
    k.ibox('satin', 0x6f4e33, xCounter + 0.05, 0.72, s - 1.15, 0.46, 0.1, 0.7, 0.1);
    k.ibox('satin', 0x5a3f2a, xCounter + 0.05, 0.46, s - 1.15, 0.1, 0.5, 0.1);
    k.ibox('satin', 0x5a3f2a, xCounter + 0.05, 0.46, s - 1.15, 0.42, 0.5, 0.1);
    plant(k, xCounter - 0.2, s - 1.15, 0.42, 0xd8c8aa, [0x4d7752, 0x5f8a60]);
    for (let i = 0; i < 6; i++) {
      k.icyl('gloss', [0xd8c3a0, 0x7a4a34, 0xb7542f, 0x6e9b5a, 0xe0cfa9, 0x8a6c58][i], xCounter, 1.14 + (i % 2) * 0.02, s - 0.15 + i * 0.27, 0.07, 0.18 + (i % 3) * 0.05);
      k.ibox('matte', 0xece3cf, xCounter - 0.18, 1.12, s - 0.15 + i * 0.27, 0.012, 0.07, 0.11);
    }
    k.ibox('satin', 0x9a7b55, xCounter + 0.02, 1.1, s + 1.45, 0.5, 0.26, 0.52);
    k.ibox('fabric', 0xc46f7c, xCounter, 1.24, s + 1.45, 0.4, 0.12, 0.4, 0.3);
    k.ibox('fabric', 0x54728e, xCounter - 0.08, 1.26, s + 1.52, 0.24, 0.1, 0.28, -0.3);
  }
  // Mokaya — single-origin chocolate brownies and truffles.
  {
    const s = 18.2, cols = bayFrame(-1, s, 4.3, true, 'MOKAYA', 'BROWNIES · TRUFFLES · SINGLE ORIGIN', 0x5a3a2b);
    const { xBack, xCounter } = cols;
    k.ibox('satin', 0x3a2a22, xBack - 0.02, 1.4, s, 0.28, 0.94, 3.8);
    for (let i = 0; i < 4; i++) for (let j = 0; j < 5; j++) {
      k.ibox('satin', [0x5c3828, 0x74452f, 0x4a2d22, 0xd7bd94][(i + j) % 4], xBack - 0.17, 1.12 + i * 0.22, s - 1.35 + j * 0.6, 0.03, 0.18, 0.42);
      k.ibox('matte', 0xe8d6b6, xBack - 0.18, 1.16 + i * 0.22, s - 1.35 + j * 0.6, 0.012, 0.06, 0.24);
    }
    k.ibox('satin', 0x2e211b, xCounter, 1.07, s, 0.6, 0.07, 3.6);
    k.box(S.glass, xCounter, 1.38, s, 0.5, 0.54, 3.54);
    k.ibox('satin', 0x2e211b, xCounter, 1.67, s, 0.54, 0.04, 3.6);
    for (let i = 0; i < 5; i++) {
      const ss = s - 1.4 + i * 0.7;
      k.ibox('satin', [0x4f2f20, 0x653b27, 0x7a4a30, 0x57332a, 0x6e422c][i], xCounter, 1.2, ss, 0.36, 0.15, 0.44);
      k.ibox('matte', 0xe7d2ac, xCounter - 0.25, 1.18, ss, 0.02, 0.08, 0.3);
    }
    for (let i = 0; i < 4; i++) for (let j = 0; j <= i; j++) {
      k.iball('satin', [0x4f2e20, 0x713f27, 0x9b6a45, 0xd2b183][j % 4], xCounter - 0.08, 1.21 + i * 0.1, s + 1.4 + (j - i / 2) * 0.11, 0.12, 0.11, 0.12);
    }
    for (let i = 0; i < 6; i++) {
      k.ibox('satin', 0x3f2a20, xCounter + 0.02, 1.12, s - 1.35 + i * 0.28, 0.26, 0.14, 0.22);
      k.ibox('matte', 0xd7bd94, xCounter + 0.02, 1.2, s - 1.35 + i * 0.28, 0.2, 0.012, 0.16);
    }
    wallSign(k, (g, cw, ch) => {
      g.fillStyle = '#33231b'; g.fillRect(0, 0, cw, ch);
      fitText(g, 'MOKAYA', cw / 2, ch * 0.36, cw - 160, 68, '#f0dfc4', 800);
      fitText(g, 'SMALL-BATCH BROWNIES & TRUFFLES', cw / 2, ch * 0.68, cw - 100, 24, '#d5ad7a', 700);
    }, xCounter + 0.36, 1.55, s - 1.4, 1.0, 0.5, Math.PI / 2);
  }
  // CherryDCakes — occasion cakes with the six-tier Wembley showstopper.
  {
    const s = 22.8, cols = bayFrame(-1, s, 4.3, true, 'CHERRY D CAKES', 'OCCASION CAKES · CUPCAKES', 0xb75367);
    const { xBack, xCounter } = cols;
    k.ibox('satin', 0xf4dce1, xBack - 0.05, 1.85, s, 0.05, 1.65, 3.5);
    for (let i = 0; i < 5; i++) {
      const ss = s - 1.45 + i * 0.72;
      k.icyl('gloss', 0xf2eee5, xBack - 0.2, 1.24, ss, 0.21, 0.04);
      k.icyl('satin', 0x2f2a29, xBack - 0.2, 1.46, ss, 0.03, 0.42);
      for (let t = 0; t < 3; t++) {
        k.icyl('gloss', [0xf2c1cb, 0xf7e3df, 0xe9adba][t], xBack - 0.2, 1.52 + t * 0.16, ss, 0.24 - t * 0.055, 0.16);
        k.icyl('matte', 0xe3a6b4, xBack - 0.2, 1.59 + t * 0.16, ss, 0.245 - t * 0.055, 0.025);
      }
      k.iball('gloss', 0xaecf6a, xBack - 0.2, 2.02, ss, 0.12, 0.12, 0.12);
    }
    const cx = xCounter, cs = s;
    for (let t = 0; t < 6; t++) {
      const r = 0.44 - t * 0.055, y = 1.03 + t * 0.135;
      k.icyl('gloss', [0xf4d9d0, 0xefc2bd, 0xf6e7df, 0xe9aeb5, 0xf3d1c8, 0xf7eadf][t], cx, y, cs, r, 0.13);
      k.icyl('matte', [0xd99b9a, 0xf6e9de, 0xc98a8d, 0xf4ddcf, 0xd99b9a, 0xc98a8d][t], cx, y + 0.07, cs, r + 0.006, 0.018);
      for (let i = 0; i < 8; i++) {
        const a = i / 8 * Math.PI * 2 + t * 0.3;
        k.iball('gloss', [0xe593a6, 0xf7f1e6, 0xd56f87][i % 3], cx + Math.cos(a) * r * 0.78, y + 0.04, cs + Math.sin(a) * r * 0.78, 0.07, 0.07, 0.07);
      }
    }
    k.irod('metal', 0xd8b25a, cx - 0.18, 1.82, cs, cx, 2.16, cs, 0.018);
    k.irod('metal', 0xd8b25a, cx, 2.16, cs, cx + 0.18, 1.82, cs, 0.018);
    for (const dx of [-0.18, 0.18]) k.icyl('satin', 0xf0e6d8, cx + dx, 1.78, cs, 0.055, 0.08);
    k.icyl('matte', 0x7b9b6a, cx, 1.81, cs + 0.2, 0.17, 0.045);
    k.ibox('satin', 0xb65f6d, cx - 0.17, 1.08, cs, 0.05, 0.06, 0.48);
    k.ibox('matte', 0xf5eee2, cx - 0.17, 1.12, cs, 0.03, 0.05, 0.34);
    for (let i = 0; i < 5; i++) {
      const ss = s - 1.5 + i * 0.48 + (i > 1 ? 0.42 : 0);
      k.icyl('satin', 0xf0e8df, cx, 1.08, ss, 0.15, 0.14);
      k.icyl('gloss', [0xf3c1c8, 0xf6e0d6, 0xdca0a9, 0xf1e8db, 0xe8b4bd][i], cx, 1.17, ss, 0.115, 0.08);
      k.iball('gloss', 0xb83b4c, cx, 1.23, ss, 0.055, 0.055, 0.055);
    }
    k.ibox('satin', 0xf1dde1, xCounter, 1.05, s - 1.72, 0.4, 0.26, 0.3);
    k.ibox('matte', 0xb75367, xCounter - 0.16, 1.15, s - 1.72, 0.03, 0.1, 0.24);
    k.ibox('matte', 0xf6edf0, xCounter, 1.18, s - 1.72, 0.36, 0.015, 0.26);
  }

  // ------------------------------------------- right row: makers, barber, flexible
  {
    const s = 6.45, width = 7.7, cols = bayFrame(1, s, width, true, 'WEMBLEY PARK MAKERS GALLERY & WORKSHOP', 'GALLERY · CERAMICS · PRINTMAKING · WORKSHOPS', 0x7c6444);
    const { xBack, xCounter } = cols;
    const goods = [0xb7542f, 0x4f7da5, 0x6e9b5a, 0xd9a441, 0xd8c3a0, 0x7a4a34, 0xd46a86, 0x8b6f94, 0xe7e0d2];
    for (let row = 0; row < 3; row++) {
      for (let i = 0; i < 15; i++) {
        const ss = s - 3.3 + i * 0.47;
        const c = goods[(i + row * 2) % goods.length];
        if ((i + row) % 4 === 0) {
          k.icyl('satin', c, xBack - 0.04, 1.34 + row * 0.5, ss, 0.09, 0.22);
          k.icyl('satin', 0xefe8da, xBack - 0.04, 1.47 + row * 0.5, ss, 0.11, 0.05);
        } else if ((i + row) % 4 === 1) {
          k.ibox('satin', c, xBack - 0.03, 1.4 + row * 0.5, ss, 0.26, 0.32, 0.34, (i % 3 - 1) * 0.09);
          k.ibox('matte', 0xf1ebdf, xBack - 0.17, 1.4 + row * 0.5, ss, 0.015, 0.24, 0.26);
          k.ibox('satin', goods[(i + 1) % goods.length], xBack - 0.18, 1.4 + row * 0.5, ss, 0.01, 0.15, 0.18);
        } else {
          k.ibox('glow', 0xffe7c0, xBack - 0.03, 1.34 + row * 0.5, ss, 0.2, 0.26, 0.26);
          k.ibox('satin', 0x2a2d2e, xBack - 0.13, 1.34 + row * 0.5, ss, 0.025, 0.3, 0.3);
        }
      }
    }
    for (let i = 0; i < 12; i++) {
      const ss = s - 3.0 + i * 0.52;
      if (i % 3 === 0) {
        k.icyl('satin', goods[i % goods.length], xCounter, 1.14, ss, 0.1, 0.3);
      } else if (i % 3 === 1) {
        k.ibox('satin', 0xd9c8ac, xCounter, 1.08, ss, 0.28, 0.18, 0.34, 0.12);
        k.ibox('satin', goods[(i + 4) % goods.length], xCounter, 1.18, ss, 0.24, 0.03, 0.3, 0.12);
      } else {
        k.ibox('satin', 0x4c3c31, xCounter, 1.12, ss, 0.3, 0.26, 0.32);
        k.icyl('satin', 0xe2d8c6, xCounter, 1.31, ss, 0.08, 0.12);
      }
    }
    const benchX = 4.45, benchS = s - 2.55;
    k.ibox('satin', 0x9e7c52, benchX, 0.78, benchS, 1.45, 0.07, 2.0);
    for (const dx of [-0.55, 0.55]) for (const ds of [-0.8, 0.8]) k.ibox('satin', 0x2e2d2b, benchX + dx, 0.38, benchS + ds, 0.08, 0.76, 0.08);
    k.ibox('satin', 0xede7dc, benchX, 0.85, benchS - 0.42, 0.62, 0.055, 0.72);
    k.icyl('satin', 0xd9c7a7, benchX - 0.1, 0.95, benchS - 0.42, 0.14, 0.13);
    k.icyl('satin', 0x997c5b, benchX + 0.14, 0.98, benchS - 0.35, 0.075, 0.2);
    for (let i = 0; i < 4; i++) k.icyl('satin', [0xc76c49, 0x648a98, 0xd6ad55, 0x7c9b68][i], benchX - 0.4 + i * 0.25, 0.9, benchS + 0.36, 0.1, 0.16);
    for (const ds of [-0.55, 0.45]) {
      stool(k, benchX - 0.95, benchS + ds, 0x8d6d46, 0.46, 0x25292b, 0.2);
      k.solid(benchX - 0.95, benchS + ds, 0.26, 0.26);
    }
    k.solid(benchX, benchS, 0.82, 1.06);
    for (let i = 0; i < 7; i++) {
      k.ibox('satin', 0x2a2e30, benchX - 0.42 + (i % 4) * 0.26, 1.38 + Math.floor(i / 4) * 0.26, benchS + 0.99, 0.045, 0.18 + (i % 3) * 0.08, 0.04);
    }
    k.ibox('satin', 0x3f3328, benchX, 1.64, benchS + 0.99, 1.2, 0.44, 0.06);
  }
  {
    const s = 13.4, width = 4.3, cols = bayFrame(1, s, width, true, 'LONDON BEARD COMPANY', 'BARBER · GROOMING · BEARD CARE', 0x273b46);
    const { xBack, xCounter } = cols;
    k.ibox('satin', 0x2e3d45, xBack - 0.06, 1.72, s, 0.08, 1.15, 1.7);
    k.icyl('satin', 0xd7e7ee, xBack - 0.12, 1.72, s, 0.44, 0.02, 0, 0, Math.PI / 2);
    for (let i = 0; i < 8; i++) {
      const a = i / 8 * Math.PI * 2;
      k.iball('glow', 0xffe3ae, xBack - 0.13, 1.72 + Math.cos(a) * 0.54, s + Math.sin(a) * 0.54, 0.08, 0.08, 0.08);
    }
    const bx = xCounter - 0.15, bs = s + 0.55;
    k.icyl('metal', 0xc2c7ca, bx, 0.35, bs, 0.09, 0.5);
    k.icyl('metal', 0x8a9196, bx, 0.08, bs, 0.34, 0.12);
    k.ibox('fabric', 0x4c2b25, bx, 0.68, bs, 0.62, 0.16, 0.62);
    k.ibox('fabric', 0x4c2b25, bx - 0.23, 1.07, bs, 0.16, 0.72, 0.6);
    k.ibox('metal', 0xc2c7ca, bx - 0.3, 1.62, bs, 0.05, 0.06, 0.38);
    for (const ds of [-0.37, 0.37]) {
      k.ibox('metal', 0xc2c7ca, bx - 0.06, 0.98, bs + ds, 0.54, 0.05, 0.07);
      k.ibox('satin', 0x30211d, bx - 0.28, 0.98, bs + ds, 0.07, 0.44, 0.07);
    }
    k.ibox('metal', 0xc2c7ca, bx + 0.03, 0.5, bs, 0.52, 0.055, 0.56);
    k.solid(bx, bs, 0.6, 0.7);
    for (let i = 0; i < 7; i++) {
      const ss = s - 1.35 + i * 0.42;
      if (i % 3 === 0) {
        k.icyl('gloss', [0x2e2622, 0xb07a3b, 0x4f3528][i % 3], xCounter, 1.15, ss, 0.055, 0.27);
        k.icyl('metal', 0xcab687, xCounter, 1.3, ss, 0.03, 0.06);
      } else if (i % 3 === 1) {
        k.icyl('satin', 0x36302c, xCounter, 1.09, ss, 0.085, 0.13);
        k.ibox('fabric', 0xd2b788, xCounter, 1.22, ss, 0.16, 0.08, 0.12);
      } else {
        k.ibox('satin', 0xd6c4a4, xCounter, 1.1, ss, 0.24, 0.1, 0.32, 0.1);
        k.ibox('satin', 0x2a2a2a, xCounter, 1.16, ss, 0.2, 0.04, 0.27, 0.1);
      }
    }
    const px = xCounter - 0.1, ps = s + width / 2 - 0.28;
    k.icyl('gloss', 0xf1eee6, px, 1.92, ps, 0.075, 0.92);
    for (let i = 0; i < 7; i++) k.icyl('satin', i % 3 === 0 ? 0xc0392b : i % 3 === 1 ? 0x274c9a : 0xf1eee6, px, 1.52 + i * 0.13, ps, 0.078, 0.07);
    k.icyl('metal', 0xc3c8cb, px, 2.4, ps, 0.1, 0.08);
    k.icyl('metal', 0xc3c8cb, px, 1.44, ps, 0.1, 0.08);
  }
  for (const [idx, s] of [[0, 18.0], [1, 22.6]]) {
    const cols = bayFrame(1, s, 4.3, false, 'FLEXIBLE UNIT · UNCONFIRMED', idx === 0 ? 'MODULAR BAY · OCCUPIER NOT FOUND' : 'MODULAR BAY · LATE-2019 USE UNVERIFIED', 0x8a7c66);
    const { xBack, xCounter } = cols;
    k.ibox('satin', 0xe9e3d6, xBack - 0.02, 1.3, s, 0.18, 1.5, 3.5);
    for (let i = 0; i < 4; i++) k.ibox('satin', 0xd7d1c4, xCounter, 1.03 + i * 0.015, s - 1.25 + i * 0.82, 0.2, 0.12, 0.5);
    k.ibox('satin', 0x2f3432, xCounter - 0.06, 1.12, s + 0.2, 0.24, 0.22, 0.36);
    const qTex = canvasTexture(256, 256, (g, cw, ch) => {
      g.fillStyle = '#222623'; g.fillRect(0, 0, cw, ch);
      g.strokeStyle = '#e8e1d1'; g.lineWidth = 5; g.strokeRect(8, 8, cw - 16, ch - 16);
      g.fillStyle = '#f0a63c'; g.beginPath(); g.arc(cw / 2, ch * 0.42, 62, 0, Math.PI * 2); g.fill();
      fitText(g, '?', cw / 2, ch * 0.42 + 4, 92, 100, '#22180a', 900);
      fitText(g, 'WHO’S HERE?', cw / 2, ch * 0.82, cw - 40, 28, '#f3ecdc', 800);
    });
    k.sign(qTex, xCounter - 0.34, 1.92, s, 0.62, 0.62, -Math.PI / 2);
    k.ibox('matte', 0x1c211f, xCounter - 0.31, 1.92, s, 0.06, 0.7, 0.7);
  }

  // ------------------------------------------- details and lighting
  for (const s of [3.2, 6.4, 9.8, 13.2, 16.8, 20.2, 23.4]) {
    for (const x of [-2.6, 2.6]) {
      k.ibox('matte', 0x202421, x, (h + 2.72) / 2, s, 0.018, Math.max(0.1, h - 2.72), 0.018);
      k.icone('matte', 0x355b49, x, 2.66, s, 0.19, 0.24);
      k.icyl('glow', 0xffe2b1, x, 2.53, s, 0.14, 0.025);
    }
  }
  // A long, low planter bench at the centre rear for resting and workshops.
  {
    const s = 24.1;
    k.ibox('satin', 0x7c6040, 0, 0.22, s, 4.6, 0.44, 0.7);
    k.ibox('satin', 0x9a7a52, 0, 0.46, s, 4.8, 0.07, 0.84);
    k.ibox('satin', 0x2f3b34, 0, 0.56, s - 0.13, 4.1, 0.16, 0.34);
    for (let i = 0; i < 11; i++) k.icyl('satin', [0x517a56, 0x638c62, 0x426a48, 0xd9a441][i % 4], -1.8 + i * 0.36, 0.68, s - 0.13, 0.11, 0.18 + (i % 3) * 0.05);
    k.solid(0, s, 2.42, 0.46);
  }
  wallSign(k, (g, cw, ch) => {
    g.fillStyle = '#222623'; g.fillRect(0, 0, cw, ch);
    g.fillStyle = '#f0a63c'; g.fillRect(0, 0, cw, 8);
    fitText(g, 'OPEN TUE–SAT 10–7 · SUN 11–5', cw / 2, ch * 0.42, cw - 46, 36, '#f3ecdc', 800);
    fitText(g, '27–29 OLYMPIC WAY · FIRST PHASE LAUNCHED 4 JULY 2019', cw / 2, ch * 0.76, cw - 70, 20, '#c9b687', 700);
  }, 0, 2.36, d - 0.2, 4.8, 0.36, 0);
  for (const side of [-1, 1]) k.ibox('satin', 0x343a34, side * (w / 2 - 0.02), 0.075, d / 2, 0.04, 0.15, d);
  for (const s of [4.8, 8.4, 12.0, 15.6, 19.2, 22.8]) {
    k.ibox('matte', 0x222624, 0, h - 0.26, s, 0.1, 0.06, 2.4);
    for (const ds of [-0.8, 0, 0.8]) {
      k.icone('matte', 0x2a2f2b, 0, h - 0.35, s + ds, 0.1, 0.18);
      k.icyl('glow', 0xffe2b0, 0, h - 0.45, s + ds, 0.08, 0.02);
    }
  }
  k.lamp(0xffe3bd, 15, 13, 0, 3.1, 5.4);
  k.lamp(0xffe3bd, 15, 13, 0, 3.1, 13.4);
  k.lamp(0xffe3bd, 15, 13, 0, 3.1, 21.0);

  return finishRoom(base);
}
