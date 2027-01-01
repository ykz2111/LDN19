import * as THREE from 'three';
import { canvasTexture, fitText, lantern } from './interiorKit.js';
import { buildBus } from './busModel.js';

// ===========================================================================
// Southall (UB1 / UB2) — November 2019 baseline.
// Pre-Elizabeth-line brick road-bridge booking hall, Bus 482, the 1937
// Himalaya Palace bazaar, Punjabi high-street parades and Manor House Green.
//
// Coordinate contract (docs/SOUTHALL.md):
//   x  = transverse metres (-x west / bus stand & green, +x east / palace)
//   s  = forward metres out of the station along South Road (renderer z=-s)
//   y  = height; GWML cutting tracks sit near y = -5.
// Every texture / material / geometry is created inside buildSouthall so the
// precinct disposal path (releaseKit) owns and frees all GPU resources.
// ===========================================================================

const TFL_RAIL = '#6950a1';
const INK = '#241a14';

// ---------------------------------------------------------------------------
// Small canvas painters. Each returns a fresh CanvasTexture for this build.
// ---------------------------------------------------------------------------

function bilingualBoardTexture() {
  return canvasTexture(1280, 320, (g, w, h) => {
    g.fillStyle = '#f6f2e7';
    g.fillRect(0, 0, w, h);
    g.fillStyle = TFL_RAIL;
    g.fillRect(0, 0, w, 66);
    g.fillStyle = '#ffffff';
    g.font = '800 34px Arial';
    g.textAlign = 'left';
    g.textBaseline = 'middle';
    g.fillText('TfL RAIL', 40, 34);
    g.textAlign = 'right';
    g.fillText('GREAT WESTERN MAIN LINE  ·  ZONE 4', w - 40, 34);
    // Decorative roundel bar.
    g.fillStyle = '#e1251b';
    g.beginPath(); g.arc(92, 178, 52, 0, Math.PI * 2); g.strokeStyle = '#e1251b'; g.lineWidth = 16; g.stroke();
    g.fillStyle = TFL_RAIL;
    g.fillRect(40, 160, 104, 36);
    fitText(g, 'SOUTHALL  ·  ਸਾਊਥਾਲ', w / 2 + 30, 168, w - 280, 118, '#1d1a17', 800);
    fitText(g, 'South Road  ·  The Green  ·  Himalaya Palace', w / 2 + 30, 268, w - 200, 38, '#5b5347', 600);
    g.strokeStyle = '#c9bfa9'; g.lineWidth = 6; g.strokeRect(6, 6, w - 12, h - 12);
  });
}

function nameboardTexture() {
  return canvasTexture(900, 220, (g, w, h) => {
    g.fillStyle = '#1d2b45'; g.fillRect(0, 0, w, h);
    g.fillStyle = TFL_RAIL; g.fillRect(0, h - 18, w, 18);
    fitText(g, 'SOUTHALL', w / 2, 78, w - 80, 78, '#ffffff', 800);
    fitText(g, 'ਸਾਊਥਾਲ  ·  TfL Rail', w / 2, 160, w - 80, 44, '#e7d9ff', 700);
  });
}

function departuresTexture() {
  const rows = [
    ['14:02', 'London Paddington', '3', 'On time'],
    ['14:09', 'Ealing Broadway', '2', 'On time'],
    ['14:16', 'Heathrow Terminals 2 & 3', '4', 'On time'],
    ['14:24', 'Heathrow Terminal 4', '4', 'On time'],
    ['14:31', 'Reading', '1', 'Delayed']
  ];
  return canvasTexture(900, 560, (g, w, h) => {
    g.fillStyle = '#0a0f16'; g.fillRect(0, 0, w, h);
    g.fillStyle = TFL_RAIL; g.fillRect(0, 0, w, 64);
    fitText(g, 'DEPARTURES  ·  SOUTHALL', 28, 33, w - 56, 34, '#ffffff', 800, 'left');
    g.fillStyle = '#131c28'; g.fillRect(0, 64, w, 44);
    fitText(g, 'TIME', 28, 86, 120, 24, '#8fa6bd', 700, 'left');
    fitText(g, 'DESTINATION', 168, 86, 420, 24, '#8fa6bd', 700, 'left');
    fitText(g, 'PLAT', 640, 86, 80, 24, '#8fa6bd', 700, 'left');
    fitText(g, 'STATUS', 730, 86, 150, 24, '#8fa6bd', 700, 'left');
    rows.forEach((r, i) => {
      const y = 132 + i * 82;
      g.fillStyle = i % 2 ? '#0e1620' : '#0b121b'; g.fillRect(0, y - 30, w, 74);
      fitText(g, r[0], 28, y + 6, 130, 34, '#ffd57a', 800, 'left');
      fitText(g, r[1], 168, y + 6, 450, 32, '#f3f6fa', 700, 'left');
      fitText(g, r[2], 648, y + 6, 60, 32, '#9fd0ff', 800, 'left');
      fitText(g, r[3], 730, y + 6, 160, 28, r[3] === 'Delayed' ? '#ff8a6b' : '#7fe0a8', 700, 'left');
    });
  });
}

function busFlagTexture() {
  return canvasTexture(560, 760, (g, w, h) => {
    g.fillStyle = '#ffffff'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#d22630'; g.fillRect(0, 0, w, 150);
    fitText(g, 'BUS STOP', w / 2, 58, w - 60, 52, '#ffffff', 800);
    fitText(g, 'SOUTHALL · THE GREEN', w / 2, 116, w - 40, 28, '#ffe9b0', 700);
    g.fillStyle = '#123b7a';
    g.beginPath(); g.arc(92, 232, 46, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#ffffff'; g.fillRect(40, 220, 104, 24);
    fitText(g, '482', 92, 234, 90, 34, '#ffffff', 800);
    fitText(g, 'Heathrow Terminal 5', 168, 232, w - 190, 40, '#16233a', 800, 'left');
    const routes = [
      ['482', 'Heathrow Terminal 5 via Southall Broadway'],
      ['105', 'Heathrow Central via Hayes'],
      ['120', 'Hounslow · Northolt'],
      ['195', 'Southall · Brentford'],
      ['E5', 'Perivale · Greenford Broadway']
    ];
    routes.forEach(([num, dest], i) => {
      const y = 320 + i * 82;
      g.fillStyle = i === 0 ? '#fdecec' : '#f3f5f8'; g.fillRect(28, y - 34, w - 56, 68);
      g.fillStyle = '#d22630'; g.fillRect(28, y - 34, 92, 68);
      fitText(g, num, 74, y + 2, 84, 34, '#ffffff', 800);
      fitText(g, dest, 138, y + 2, w - 180, 27, '#1d2733', 700, 'left');
    });
    g.fillStyle = '#6b7280';
    fitText(g, 'TfL  ·  November 2019  ·  Countdown live', w / 2, h - 28, w - 40, 24, '#5b6470', 600);
  });
}

function countdownTexture() {
  return canvasTexture(640, 180, (g, w, h) => {
    g.fillStyle = '#120d04'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#ffb43c'; g.fillRect(0, 0, 14, h);
    fitText(g, '482  HEATHROW T5', 40, 52, w - 80, 44, '#ffc861', 800, 'left');
    fitText(g, 'DUE 3 MIN   ·   105  12 MIN', 40, 124, w - 80, 38, '#ff9d2e', 700, 'left');
  });
}

function hoardingTexture() {
  return canvasTexture(1024, 300, (g, w, h) => {
    g.fillStyle = '#2b2350'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#f4c430'; g.fillRect(0, 0, w, 26);
    g.fillStyle = '#f4c430'; g.fillRect(0, h - 26, w, 26);
    fitText(g, 'CROSSRAIL  ·  SOUTHALL STATION UPGRADE', w / 2, 92, w - 80, 58, '#ffffff', 800);
    fitText(g, 'WORKS IN PROGRESS  ·  NEW TICKET HALL & STEP-FREE ACCESS', w / 2, 172, w - 80, 38, '#d9cdf7', 700);
    fitText(g, 'Please use the historic booking hall on South Road  ·  2019', w / 2, 238, w - 80, 32, '#f4c430', 700);
  });
}

function palaceMarqueeTexture() {
  return canvasTexture(1400, 240, (g, w, h) => {
    g.fillStyle = '#7d1420'; g.fillRect(0, 0, w, h);
    g.strokeStyle = '#e8c15a'; g.lineWidth = 14; g.strokeRect(10, 10, w - 20, h - 20);
    g.strokeStyle = '#a9792f'; g.lineWidth = 4; g.strokeRect(30, 30, w - 60, h - 60);
    // Art Deco sunburst.
    g.strokeStyle = 'rgba(232,193,90,0.55)'; g.lineWidth = 4;
    for (let i = 0; i <= 16; i++) {
      const a = Math.PI + (i / 16) * Math.PI;
      g.beginPath();
      g.moveTo(w / 2, h + 40);
      g.lineTo(w / 2 + Math.cos(a) * 760, h + 40 + Math.sin(a) * 300);
      g.stroke();
    }
    fitText(g, 'THE HIMALAYA PALACE', w / 2, 96, w - 120, 92, '#f6d77a', 800);
    fitText(g, '1937  ·  GEORGE COLES  ·  GRADE II LISTED', w / 2, 182, w - 120, 40, '#ffe9b8', 700);
  });
}

function bazaarSignTexture() {
  return canvasTexture(1000, 200, (g, w, h) => {
    g.fillStyle = '#f3e2bd'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#9c1f2e'; g.fillRect(0, 0, w, 16); g.fillRect(0, h - 16, w, 16);
    fitText(g, 'BAZAAR & ARCADE', w / 2, 78, w - 80, 64, '#8a1a26', 800);
    fitText(g, 'ASIAN MARKET HALL  ·  ESTIMATED VISITOR LAYOUT', w / 2, 150, w - 80, 34, '#6b4a1e', 700);
  });
}

function heritageTexture() {
  return canvasTexture(720, 560, (g, w, h) => {
    g.fillStyle = '#20342c'; g.fillRect(0, 0, w, h);
    g.strokeStyle = '#c9a85a'; g.lineWidth = 10; g.strokeRect(14, 14, w - 28, h - 28);
    fitText(g, 'SOUTHALL MANOR HOUSE', w / 2, 70, w - 70, 46, '#f0d98c', 800);
    fitText(g, '1587  ·  GRADE II* LISTED', w / 2, 126, w - 70, 32, '#cfe0d2', 700);
    g.fillStyle = '#e9e2cf';
    const lines = [
      'A late-Elizabethan close-studded',
      'timber-framed manor house set in',
      'public grounds on The Green.',
      '',
      'The jettied upper storey, tall brick',
      'chimney stacks and steep gabled',
      'roofs survive from 1587.',
      '',
      'Exterior view only. Please respect',
      'the grounds and neighbours.'
    ];
    lines.forEach((t, i) => fitText(g, t, 56, 190 + i * 34, w - 112, 27, '#e9e2cf', 500, 'left'));
  });
}

function fingerTexture() {
  return canvasTexture(640, 760, (g, w, h) => {
    g.fillStyle = '#f4efe1'; g.fillRect(0, 0, w, h);
    g.strokeStyle = '#3a3328'; g.lineWidth = 8; g.strokeRect(8, 8, w - 16, h - 16);
    const rows = [
      ['←', 'Southall Broadway', 'Uxbridge Road', '#1d3a6b'],
      ['❖', 'Manor House Green', '1587 Manor House', '#2f5d43'],
      ['↓', 'Southall Station', 'TfL Rail · Bus 482', TFL_RAIL]
    ];
    rows.forEach(([arrow, title, sub, col], i) => {
      const y = 40 + i * 236;
      g.fillStyle = col;
      // Finger board with arrow end.
      g.beginPath();
      g.moveTo(40, y);
      g.lineTo(w - 70, y);
      g.lineTo(w - 30, y + 78);
      g.lineTo(w - 70, y + 156);
      g.lineTo(40, y + 156);
      g.closePath();
      g.fill();
      fitText(g, arrow, 92, y + 80, 90, 78, '#ffffff', 800);
      fitText(g, title, 160, y + 58, w - 250, 40, '#ffffff', 800, 'left');
      fitText(g, sub, 160, y + 112, w - 250, 28, '#e7e2d2', 600, 'left');
    });
  });
}

// Painted shop-window scenes -------------------------------------------------

function windowTexture(kind) {
  return canvasTexture(768, 512, (g, w, h) => {
    // Warm interior backdrop.
    const bg = {
      sweets: '#3a1d12', jewellery: '#141826', sari: '#2a1230', produce: '#243018'
    }[kind] || '#222';
    g.fillStyle = bg; g.fillRect(0, 0, w, h);
    // Ceiling glow.
    g.fillStyle = 'rgba(255,214,150,0.28)'; g.fillRect(0, 0, w, 70);
    g.fillStyle = '#ffd98a';
    for (let x = 60; x < w; x += 150) { g.beginPath(); g.arc(x, 40, 12, 0, Math.PI * 2); g.fill(); }

    if (kind === 'sweets') {
      // Shelves with trays of orange & gold sweets, jalebi spirals.
      for (let r = 0; r < 3; r++) {
        const y = 150 + r * 118;
        g.fillStyle = '#5a3826'; g.fillRect(40, y + 78, w - 80, 16);
        for (let i = 0; i < 6; i++) {
          const x = 78 + i * 112;
          g.fillStyle = '#c98a3a'; g.fillRect(x, y + 30, 86, 50);
          g.fillStyle = '#f2a93b';
          for (let j = 0; j < 5; j++) { g.beginPath(); g.arc(x + 14 + (j % 3) * 28, y + 48 + Math.floor(j / 3) * 18, 9, 0, Math.PI * 2); g.fill(); }
          g.strokeStyle = '#e07b1e'; g.lineWidth = 5;
          for (let s = 0; s < 2; s++) { g.beginPath(); g.arc(x + 43, y + 55, 12 + s * 7, 0.3, Math.PI * 1.7); g.stroke(); }
        }
      }
      fitText(g, 'FRESH JALEBI · MITHAI DAILY', w / 2, h - 26, w - 60, 30, '#ffd98a', 800);
    } else if (kind === 'jewellery') {
      // Glass vitrines with gold and gems.
      for (let c = 0; c < 3; c++) {
        const x = 70 + c * 230;
        g.fillStyle = '#20263c'; g.fillRect(x, 150, 190, 250);
        g.strokeStyle = '#d8b25a'; g.lineWidth = 6; g.strokeRect(x, 150, 190, 250);
        g.strokeStyle = '#f0d27a'; g.lineWidth = 5;
        g.beginPath(); g.arc(x + 95, 230, 46, 0.2, Math.PI - 0.2); g.stroke();
        for (let i = 0; i < 7; i++) {
          g.fillStyle = ['#e63950', '#39c6e6', '#5be08a', '#f4e06b'][i % 4];
          g.beginPath(); g.arc(x + 55 + i * 14, 250 + (i % 2) * 26, 7, 0, Math.PI * 2); g.fill();
        }
        g.fillStyle = '#d8b25a'; g.fillRect(x + 30, 330, 130, 10);
      }
      fitText(g, 'GOLD · DIAMOND · BRIDAL SETS', w / 2, h - 26, w - 60, 30, '#f0d27a', 800);
    } else if (kind === 'sari') {
      // Vertical draped silk bolts in vivid colours with gold borders.
      const cols = ['#e8841c', '#c81e5b', '#13a3a3', '#c2183f', '#d9a521', '#7b2ff7'];
      cols.forEach((col, i) => {
        const x = 56 + i * 116;
        g.fillStyle = col; g.fillRect(x, 110, 86, 330);
        g.fillStyle = 'rgba(0,0,0,0.18)';
        for (let f = 0; f < 5; f++) g.fillRect(x + 8 + f * 16, 110, 6, 330);
        g.fillStyle = '#f4d77a'; g.fillRect(x, 110, 86, 16); g.fillRect(x, 424, 86, 16);
        g.strokeStyle = '#ffe9a8'; g.lineWidth = 3;
        for (let p = 0; p < 4; p++) { g.beginPath(); g.moveTo(x + 10, 150 + p * 70); g.quadraticCurveTo(x + 43, 175 + p * 70, x + 76, 150 + p * 70); g.stroke(); }
      });
      fitText(g, 'SILK · SARIS · DUPATTAS · BRIDAL', w / 2, h - 26, w - 60, 30, '#ffd9ec', 800);
    } else {
      // Greengrocer crates of mangoes, tomatoes, greens and spices.
      for (let r = 0; r < 2; r++) for (let c = 0; c < 4; c++) {
        const x = 56 + c * 172, y = 170 + r * 150;
        g.fillStyle = '#8a5a2b'; g.fillRect(x, y + 56, 150, 70);
        g.strokeStyle = '#5e3c1a'; g.lineWidth = 5;
        for (let s = 1; s < 4; s++) { g.beginPath(); g.moveTo(x + s * 37, y + 56); g.lineTo(x + s * 37, y + 126); g.stroke(); }
        const fruit = ['#ff9f1c', '#e23b2e', '#7bbf3a', '#f4c430'][(r * 4 + c) % 4];
        for (let j = 0; j < 9; j++) { g.fillStyle = fruit; g.beginPath(); g.arc(x + 24 + (j % 3) * 44, y + 44 + Math.floor(j / 3) * 24, 15, 0, Math.PI * 2); g.fill(); }
      }
      fitText(g, 'MANGOES · SPICES · FRESH PRODUCE', w / 2, h - 24, w - 60, 30, '#d8f0a0', 800);
    }
    // Glass reflection streak.
    g.fillStyle = 'rgba(255,255,255,0.10)';
    g.beginPath(); g.moveTo(0, 0); g.lineTo(180, 0); g.lineTo(60, h); g.lineTo(0, h); g.closePath(); g.fill();
  });
}

function fasciaTexture(title, sub, bg, ink = '#ffffff') {
  return canvasTexture(1024, 220, (g, w, h) => {
    g.fillStyle = bg; g.fillRect(0, 0, w, h);
    g.fillStyle = 'rgba(255,255,255,0.16)'; g.fillRect(0, 0, w, 18);
    g.strokeStyle = 'rgba(0,0,0,0.35)'; g.lineWidth = 10; g.strokeRect(5, 5, w - 10, h - 10);
    fitText(g, title, w / 2, sub ? 84 : 112, w - 70, title.length > 22 ? 52 : 68, ink, 800);
    if (sub) fitText(g, sub, w / 2, 168, w - 70, 34, ink === '#ffffff' ? '#ffe9b8' : '#5b4310', 700);
  });
}

function floorInlayTexture() {
  return canvasTexture(1024, 1024, (g, w, h) => {
    g.fillStyle = '#caa878'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#b98a55';
    for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) {
      if ((x + y) % 2 === 0) g.fillRect(x * 128, y * 128, 128, 128);
    }
    g.strokeStyle = '#7c2a20'; g.lineWidth = 26; g.strokeRect(40, 40, w - 80, h - 80);
    g.strokeStyle = '#e8c15a'; g.lineWidth = 10; g.strokeRect(78, 78, w - 156, h - 156);
    // Central mandala.
    const cx = w / 2, cy = h / 2;
    for (let r = 300; r > 60; r -= 48) {
      g.strokeStyle = r % 96 === 0 ? '#9c1f2e' : '#1f7a6d';
      g.lineWidth = 16;
      g.beginPath(); g.arc(cx, cy, r, 0, Math.PI * 2); g.stroke();
    }
    for (let i = 0; i < 16; i++) {
      const a = i * Math.PI / 8;
      g.fillStyle = i % 2 ? '#e8c15a' : '#9c1f2e';
      g.beginPath();
      g.ellipse(cx + Math.cos(a) * 180, cy + Math.sin(a) * 180, 46, 22, a, 0, Math.PI * 2);
      g.fill();
    }
    g.fillStyle = '#7c2a20'; g.beginPath(); g.arc(cx, cy, 70, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#e8c15a'; g.beginPath(); g.arc(cx, cy, 40, 0, Math.PI * 2); g.fill();
  });
}

// ---------------------------------------------------------------------------
// Geometry helpers (all register their own collision where appropriate).
// ---------------------------------------------------------------------------

function wallX(api, k, x, s0, s1, h, colour, opts = {}) {
  const { gapS = null, gapW = 0, thick = 0.42 } = opts;
  const segs = gapS == null ? [[s0, s1]] : [[s0, gapS - gapW / 2], [gapS + gapW / 2, s1]];
  for (const [a, b] of segs) {
    if (b - a <= 0.05) continue;
    const cs = (a + b) / 2, len = b - a;
    k.ibox('matte', colour, x, h / 2, cs, thick, h, len);
    api.solid(x, cs, thick / 2, len / 2);
  }
}

function wallS(api, k, s, x0, x1, h, colour, opts = {}) {
  const { gapX = null, gapW = 0, thick = 0.42 } = opts;
  const segs = gapX == null ? [[x0, x1]] : [[x0, gapX - gapW / 2], [gapX + gapW / 2, x1]];
  for (const [a, b] of segs) {
    if (b - a <= 0.05) continue;
    const cx = (a + b) / 2, len = b - a;
    k.ibox('matte', colour, cx, h / 2, s, len, h, thick);
    api.solid(cx, s, len / 2, thick / 2);
  }
}

function localTree(api, k, x, s, scale = 1) {
  k.icyl('matte', 0x5a4535, x, 1.3 * scale, s, 0.18 * scale, 2.6 * scale);
  k.iball('matte', 0x3c6b39, x, 3.3 * scale, s, 2.8 * scale, 3.1 * scale, 2.8 * scale);
  k.iball('matte', 0x4d7c45, x + 0.5 * scale, 4.1 * scale, s - 0.4 * scale, 1.9 * scale, 2.0 * scale, 1.9 * scale);
  k.iball('matte', 0x35602f, x - 0.55 * scale, 3.9 * scale, s + 0.45 * scale, 1.7 * scale, 1.8 * scale, 1.7 * scale);
  api.solid(x, s, 0.4 * scale, 0.4 * scale);
}

function localBench(api, k, x, s, ry = 0) {
  const [ux, us] = [Math.cos(ry), Math.sin(ry)];
  k.ibox('satin', 0x8a6a48, x, 0.46, s, 1.9, 0.1, 0.5, ry);
  k.ibox('satin', 0x8a6a48, x - us * 0.22, 0.8, s + ux * 0.22, 1.9, 0.42, 0.1, ry);
  for (const d of [-0.75, 0.75]) {
    const lx = x + ux * d, ls = s + us * d;
    k.ibox('metal', 0x353d42, lx, 0.23, ls, 0.1, 0.46, 0.44, ry);
  }
  // Rotated footprint: half-length 1.0 along local x, half-depth .34.
  const hx = 1.0 * Math.abs(Math.cos(ry)) + 0.34 * Math.abs(Math.sin(ry));
  const hs = 1.0 * Math.abs(Math.sin(ry)) + 0.34 * Math.abs(Math.cos(ry));
  api.solid(x, s, hx, hs);
}

function lampPost(api, k, x, s, h = 5.0) {
  k.icyl('metal', 0x2c3338, x, h / 2, s, 0.085, h);
  k.icyl('metal', 0x2c3338, x, 0.18, s, 0.2, 0.36);
  k.ibox('glow', 0xffe9bd, x, h + 0.05, s, 0.42, 0.12, 0.42);
  k.icone('metal', 0x23282c, x, h + 0.22, s, 0.3, 0.22);
  api.solid(x, s, 0.14, 0.14);
  api.light(x, s, h, 0xffe9bd);
}

// A closed triangular-prism roof with its ridge running along x (gables at
// the x ends). Baked directly into room coordinates (renderer z = -s).
function prismRoof(k, cx, y0, cs, w, d, rise, colour) {
  const hw = w / 2, hd = d / 2;
  const A = [cx - hw, y0, cs - hd], B = [cx + hw, y0, cs - hd];
  const C = [cx + hw, y0, cs + hd], D = [cx - hw, y0, cs + hd];
  const R1 = [cx - hw, y0 + rise, cs], R2 = [cx + hw, y0 + rise, cs];
  const tris = [
    [A, B, R2], [A, R2, R1],
    [D, R1, R2], [D, R2, C],
    [A, R1, D], [B, C, R2]
  ];
  const pos = [];
  for (const t of tris) for (const p of t) pos.push(p[0], p[1], -p[2]);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.computeVertexNormals();
  const mesh = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({
    color: colour, roughness: 0.82, metalness: 0.03, side: THREE.DoubleSide
  }));
  k.group.add(mesh);
  k.ibox('satin', 0x2c241d, cx, y0 + rise + 0.05, cs, w + 0.35, 0.16, 0.24);
  return mesh;
}

// ===========================================================================
// ZONE 1 — Brick road-bridge booking hall + GWML cutting + Crossrail hoarding
// ===========================================================================

function buildRailCutting(api, k, x0, x1) {
  const cx = (x0 + x1) / 2, w = x1 - x0;
  // Sunken ballast bed, top at y = -5.0.
  k.ibox('matte', 0x5b544b, cx, -5.2, -9, w, 0.4, 10.4);
  k.ibox('matte', 0x4a443d, cx, -5.02, -9, w, 0.06, 10.0);
  const trackS = [-12.6, -10.2, -7.8, -5.4];
  for (const tc of trackS) {
    for (let x = x0 + 0.5; x < x1 - 0.3; x += 0.72) {
      k.ibox('matte', 0x3a2d22, x, -4.9, tc, 0.22, 0.12, 2.0);
    }
    for (const g of [-0.72, 0.72]) {
      k.ibox('metal', 0x9aa0a4, cx, -4.76, tc + g, w, 0.13, 0.085);
      k.ibox('metal', 0x6c7175, cx, -4.84, tc + g, w, 0.05, 0.16);
    }
  }
  // Overhead line stanchions, cross-spans and contact wires.
  for (let x = x0 + 2.2; x < x1 - 1; x += 8.5) {
    k.icyl('metal', 0x394047, x, -3.2, -13.5, 0.09, 3.7);
    k.irod('metal', 0x394047, x, -1.55, -13.5, x, -1.55, -4.6, 0.06);
    k.irod('metal', 0x525a61, x, -1.7, -13.5, x, -1.7, -4.6, 0.03);
  }
  for (const tc of trackS) {
    k.irod('metal', 0x4a5055, x0 + 0.4, -2.25, tc, x1 - 0.4, -2.25, tc, 0.018);
  }
  // Brick parapet walls with stone coping around the exposed span.
  const parapet = (px, ps, pw, pd) => {
    k.ibox('matte', 0x83503a, px, 0.55, ps, pw, 1.1, pd);
    k.ibox('satin', 0xcfc2aa, px, 1.14, ps, pw + 0.12, 0.14, pd + 0.12);
  };
  parapet(cx, -4, w, 0.5);          // street-side parapet (the named run)
  parapet(cx, -14, w, 0.5);         // rear retaining parapet
  parapet(x0, -9, 0.5, 10);
  parapet(x1, -9, 0.5, 10);
  // Collision: the whole sunken span is un-walkable, plus explicit parapets.
  api.solid(cx, -9, w / 2, 5);
  api.solid(cx, -4, w / 2, 0.25);
}

function buildStation(api, k) {
  const brick = 0x87503a, brickDark = 0x6f402c, stone = 0xd2c6ae;

  // Bridge deck / booking hall floor.
  k.ibox('satin', 0xb7ad9c, 0, 0.012, -8, 25.6, 0.024, 13.6);
  // Paved entrance forecourt flowing onto South Road.
  k.ibox('satin', 0xbab4a4, 0, 0.02, 1, 28, 0.04, 4);

  // Brick shell with the 6 m south/forward entrance gap.
  wallS(api, k, -15, -13, 13, 4.8, brick);
  wallS(api, k, -1, -13, 13, 4.8, brick, { gapX: 0, gapW: 6.0 });
  wallX(api, k, -13, -15, -1, 4.8, brick);
  wallX(api, k, 13, -15, -1, 4.8, brick);

  // Brick course banding, plinth and cornice (visual only).
  for (const y of [0.55, 4.35]) {
    k.ibox('satin', stone, 0, y, -15.02, 26.2, 0.18, 0.5);
    k.ibox('satin', stone, 0, y, -0.98, 26.2, 0.18, 0.5);
    k.ibox('satin', stone, -13.02, y, -8, 0.5, 0.18, 14.2);
    k.ibox('satin', stone, 13.02, y, -8, 0.5, 0.18, 14.2);
  }
  // Entrance lintel + bilingual exterior fascia (faces +s / South Road).
  k.ibox('matte', brickDark, 0, 4.05, -1, 6.6, 1.5, 0.5);
  k.sign(bilingualBoardTexture(), 0, 4.12, -0.68, 9.4, 2.35, Math.PI);
  // Interior rear nameboard + departures (stacked with a clear gap).
  k.sign(nameboardTexture(), 0, 4.12, -14.68, 5.0, 1.22, Math.PI);
  k.ibox('matte', 0x141a22, 0, 2.42, -14.72, 6.9, 1.86, 0.12);
  k.sign(departuresTexture(), 0, 2.42, -14.64, 6.6, 1.74, Math.PI);

  // Ceiling, roof slab and warm light strips.
  k.ibox('satin', 0xe6dcc8, 0, 4.62, -8, 25.4, 0.1, 13.4);
  k.ibox('matte', 0x4d4a45, 0, 4.95, -8, 26.6, 0.3, 14.6);
  for (const x of [-8, 0, 8]) {
    k.ibox('glow', 0xfff0d2, x, 4.55, -8, 0.22, 0.06, 9.5);
    k.lamp(0xffe6bd, 16, 13, x, 4.3, -8);
  }
  api.roof(-13, 13, -15, -1, 'station');

  // Structural columns kept clear of the central aisle.
  for (const [cx, cs] of [[-10.2, -12.4], [10.2, -12.4], [-10.2, -3.2], [10.2, -3.2]]) {
    k.ibox('satin', stone, cx, 2.3, cs, 0.5, 4.6, 0.5);
    k.ibox('metal', 0x4a4640, cx, 0.18, cs, 0.62, 0.36, 0.62);
    api.solid(cx, cs, 0.3, 0.3);
  }

  // Oyster / contactless gateline at s ~= -5.2. Central lane x -2.2..2.2
  // stays completely open; the two banks sit outside that aisle.
  for (const side of [-1, 1]) {
    const cx = side * 4.35;
    k.ibox('metal', 0x9aa3a8, cx, 0.5, -5.2, 3.9, 1.0, 1.1);
    k.ibox('satin', 0x2b3338, cx, 1.02, -5.2, 3.9, 0.12, 1.12);
    api.solid(cx, -5.2, 1.95, 0.55);
    for (const dx of [-1.3, 0, 1.3]) {
      const px = cx + dx;
      k.ibox('metal', 0x6f7a80, px, 0.55, -5.2, 0.22, 1.1, 0.9);
      k.ibox('glow', 0x54e0c0, px, 1.16, -5.45, 0.16, 0.08, 0.16);
      k.ibox('gloss', 0x16242c, px, 1.28, -5.2, 0.3, 0.18, 0.28);
    }
    // Glass gate flaps (visual only; the bank solid carries collision).
    for (const dx of [-0.65, 0.65]) {
      k.ibox('gloss', 0x9fd6e0, cx + dx, 0.85, -4.72, 0.06, 0.7, 0.5);
    }
  }
  // Floor lane arrows through the gateline.
  for (const s of [-7.4, -6.4, -3.6, -2.6]) {
    k.ibox('glow', 0x39c98a, 0, 0.035, s, 0.5, 0.012, 0.9);
  }

  // Ticket machines along the east wall.
  for (const ms of [-6.6, -9.6]) {
    k.ibox('satin', 0x26313a, 12.15, 0.95, ms, 0.62, 1.9, 0.85);
    k.ibox('gloss', 0x101820, 11.82, 1.35, ms, 0.05, 0.7, 0.6);
    k.ibox('glow', 0x6fd0ff, 11.79, 1.5, ms, 0.03, 0.34, 0.42);
    k.ibox('metal', 0x8b949b, 11.8, 0.55, ms + 0.3, 0.05, 0.08, 0.2);
    api.solid(12.15, ms, 0.34, 0.46);
  }
  // Staffed ticket window on the west wall.
  k.ibox('satin', 0x5a4636, -12.25, 0.5, -11, 0.7, 1.0, 2.6);
  k.ibox('gloss', 0x243844, -12.62, 1.55, -11, 0.06, 1.1, 2.4);
  k.ibox('metal', 0xc7b27a, -12.58, 2.12, -11, 0.08, 0.1, 2.5);
  k.sign(fasciaTexture('TICKETS', 'STAFFED OFFICE', '#5a3a22'), -12.66, 2.75, -11, 2.3, 0.62, Math.PI / 2);
  api.solid(-12.25, -11, 0.42, 1.35);

  // Station clock on the rear wall.
  k.icyl('gloss', 0xf3efe2, -7.6, 3.5, -14.62, 0.5, 0.08, Math.PI / 2);
  k.icyl('metal', 0x8a6a2f, -7.6, 3.5, -14.56, 0.56, 0.06, Math.PI / 2);
  k.irod('matte', 0x1a1814, -7.6, 3.5, -14.5, -7.6, 3.82, -14.5, 0.02);
  k.irod('matte', 0x1a1814, -7.6, 3.5, -14.5, -7.38, 3.5, -14.5, 0.016);

  // ---- Crossrail works hoarding compound (east side, pre-2021) -----------
  const hx0 = 15, hx1 = 26, hs0 = -12, hs1 = -2;
  k.ibox('matte', 0x6b675f, 20.5, 0.02, -7, 11, 0.04, 10);
  // Perimeter hoarding panels.
  const hoard = hoardingTexture();
  for (const [px, ps, pw, pd, ry] of [
    [20.5, -2, 11, 0.18, 0], [20.5, -12, 11, 0.18, Math.PI],
    [15, -7, 0.18, 10, Math.PI / 2], [26, -7, 0.18, 10, -Math.PI / 2]
  ]) {
    k.ibox('satin', 0x3a3168, px, 1.25, ps, pw, 2.5, pd, ry);
  }
  k.sign(hoard, 20.5, 1.5, -1.88, 9.6, 1.5, 0);
  k.sign(hoard, 14.88, 1.5, -7, 8.4, 1.4, Math.PI / 2);
  // Site cabin + materials.
  k.ibox('satin', 0xd8d2c2, 22.5, 1.2, -9.5, 4.2, 2.4, 2.6);
  k.ibox('gloss', 0x2b3a48, 22.5, 1.5, -8.18, 3.6, 0.9, 0.06);
  k.ibox('metal', 0x4a5055, 18, 0.5, -10.5, 2.4, 1.0, 1.4);
  for (let i = 0; i < 4; i++) k.icyl('metal', 0xb58a3a, 17.2 + i * 0.5, 0.35, -5, 0.18, 0.7);
  api.solid(20.5, -7, 5.5, 5);

  // Exposed GWML cuttings on both sides of the bridge.
  buildRailCutting(api, k, -42, -14);
  buildRailCutting(api, k, 27, 42);
  // East bridge abutment / decked works span between hall and open cutting.
  k.ibox('matte', 0x7a4a34, 20.5, -2.2, -9, 13, 4.4, 10);
  api.solid(20.5, -9, 6.5, 5);
}

// ===========================================================================
// ZONE 2 — The Green, Bus 482 stand, shelter, zebra, cab bay & café
// ===========================================================================

function buildBusInterchange(api, k) {
  // Carriageway, kerbs and generous pavements.
  k.ibox('matte', 0x3b3e42, 0, 0.006, 57, 20, 0.012, 110);          // s 2..112
  k.ibox('matte', 0xb4b0a6, -11, 0.02, 57, 2, 0.04, 110);
  k.ibox('matte', 0xb4b0a6, 11, 0.02, 57, 2, 0.04, 110);
  k.ibox('satin', 0x9c988e, -20, 0.02, 18, 16, 0.04, 16);           // west bus apron
  k.ibox('satin', 0x9c988e, 19, 0.02, 18, 12, 0.04, 14);           // east cab forecourt
  // Kerb stones.
  for (const sx of [-10, 10]) k.ibox('satin', 0xcac5b8, sx, 0.07, 57, 0.18, 0.14, 110);

  // Centre dashed line (kept clear of the zebra).
  for (let s = 4; s < 110; s += 4) {
    if (s > 24 && s < 31) continue;
    k.ibox('satin', 0xe7e2d2, 0, 0.02, s, 0.12, 0.012, 1.8);
  }
  // Zebra crossing at s ~= 27.5.
  for (let i = 0; i < 5; i++) {
    k.ibox('satin', 0xf2efe4, 0, 0.028, 25.4 + i * 1.15, 18.4, 0.014, 0.62);
  }
  for (const sx of [-9.4, 9.4]) {
    k.ibox('glow', 0xffd34d, sx, 0.03, 27.6, 0.3, 0.012, 4.6);
  }

  // ---- Bus 482 parked parallel to South Road (length along s) -------------
  const bus = buildBus('482', 'Heathrow Terminal 5');
  bus.rotation.y = 0;
  bus.position.set(-26, 0.04, -18);
  k.group.add(bus);
  const busHalfL = (bus.userData.bodyLength || 11.2) / 2 + 0.1;
  api.solid(-26, 18, 1.43, busHalfL);

  // ---- Glazed TfL shelter (roof cover region per contract) ----------------
  api.roof(-24, -14, 13, 23, 'station');
  // Rear glazed wall + frame on the west side, long axis along s.
  k.ibox('gloss', 0x9fc4d2, -23.5, 1.35, 18, 0.08, 2.5, 8.4);
  for (const zs of [13.8, 16.6, 19.4, 22.2]) {
    k.ibox('metal', 0x37424a, -23.5, 1.35, zs, 0.12, 2.6, 0.12);
  }
  k.ibox('metal', 0x37424a, -23.5, 2.62, 18, 0.14, 0.14, 8.6);
  // Canopy roof and front posts (east edge open toward the pin).
  k.ibox('satin', 0x2f3a42, -21.9, 2.72, 18, 3.8, 0.16, 9.2);
  k.ibox('glow', 0xfff0cf, -21.9, 2.62, 18, 3.4, 0.05, 8.6);
  for (const ps of [14, 22]) {
    k.icyl('metal', 0x37424a, -20.1, 1.3, ps, 0.07, 2.6);
    api.solid(-20.1, ps, 0.1, 0.1);
  }
  // Bench along the rear glazing.
  k.ibox('satin', 0x8a6a48, -22.7, 0.46, 18, 0.5, 0.1, 5.4);
  k.ibox('satin', 0x8a6a48, -23.0, 0.8, 18, 0.1, 0.42, 5.4);
  for (const bs of [15.8, 20.2]) k.ibox('metal', 0x353d42, -22.7, 0.23, bs, 0.4, 0.46, 0.12);
  api.solid(-22.7, 18, 0.32, 2.8);

  // Stop flag + Countdown.
  k.icyl('metal', 0x2c3338, -19.8, 1.7, 18, 0.07, 3.4);
  k.sign(busFlagTexture(), -19.8, 2.55, 18, 1.25, 1.7, Math.PI / 2);
  k.sign(countdownTexture(), -20.0, 2.0, 15.2, 1.7, 0.48, Math.PI / 2);
  api.solid(-19.8, 18, 0.12, 0.12);

  // ---- East kerb: black cab bay + bakery/café -----------------------------
  // Cab bay markings.
  k.ibox('satin', 0xd8b53a, 16, 0.026, 18, 3.4, 0.012, 0.12);
  k.ibox('satin', 0xd8b53a, 16, 0.026, 13.4, 3.4, 0.012, 0.12);
  k.ibox('satin', 0xd8b53a, 14.4, 0.026, 18, 0.12, 0.012, 9.2);
  k.ibox('satin', 0xd8b53a, 17.6, 0.026, 18, 0.12, 0.012, 9.2);
  // Simple black cab, length along s.
  k.ibox('gloss', 0x14161a, 16, 0.62, 18, 1.78, 0.72, 4.3);
  k.ibox('gloss', 0x101318, 16, 1.28, 17.7, 1.66, 0.62, 2.3);
  k.ibox('gloss', 0x2a3a44, 16, 1.3, 16.7, 1.5, 0.42, 0.08);
  k.ibox('gloss', 0x2a3a44, 16, 1.3, 18.7, 1.5, 0.42, 0.08);
  k.ibox('glow', 0xffd34d, 16, 1.66, 17.7, 0.5, 0.16, 0.28);
  for (const wx of [-0.82, 0.82]) for (const ws of [-1.4, 1.4]) {
    k.icyl('matte', 0x15171a, 16 + wx, 0.34, 18 + ws, 0.33, 0.2, 0, 0, Math.PI / 2);
  }
  k.ibox('glow', 0xfff2cf, 16, 0.7, 15.82, 0.5, 0.18, 0.06);
  api.solid(16, 18, 0.95, 2.25);
  k.icyl('metal', 0x2c3338, 13.2, 1.25, 22.5, 0.07, 2.5);
  k.sign(fasciaTexture('BLACK CABS', 'RANK', '#1c1c20'), 13.2, 2.6, 22.5, 2.6, 0.66, -Math.PI / 2);
  api.solid(13.2, 22.5, 0.12, 0.12);

  // Bakery / café shopfront block x 18..28, s 12..26.
  k.ibox('matte', 0xcbb79a, 23, 2.6, 19, 10, 5.2, 14);
  k.ibox('matte', 0x8a5a3c, 23, 0.3, 19, 10.2, 0.6, 14.2);
  k.ibox('gloss', 0x2c3a44, 17.92, 1.5, 19, 0.1, 2.2, 11.5);
  k.sign(fasciaTexture('SOUTH ROAD BAKERY', 'COFFEE · BREAD · CAKES', '#7a4a28'), 17.84, 3.5, 19, 9.6, 1.0, -Math.PI / 2);
  k.ibox('satin', 0x6e4326, 17.5, 2.7, 19, 1.1, 0.16, 12);
  k.ibox('glow', 0xffd98a, 17.4, 2.55, 19, 0.1, 0.06, 11);
  for (const ws of [15, 19, 23]) {
    k.ibox('gloss', 0x33485a, 17.9, 4.5, ws, 0.1, 1.3, 2.4);
  }
  api.solid(23, 19, 5, 7);

  // A couple of pavement benches and a litter bin away from the pin.
  localBench(api, k, -12.4, 8, Math.PI / 2);
  k.icyl('metal', 0x3a4248, 12.6, 0.45, 8, 0.28, 0.9);
  api.solid(12.6, 8, 0.3, 0.3);
}

// ===========================================================================
// ZONE 3 — The Himalaya Palace (1937) pagoda landmark & walk-in bazaar
// ===========================================================================

function bazaarStall(api, k, x, s, axis, colours) {
  // axis 'x' = counter long along x (north/south rows); 's' = east row.
  if (axis === 'x') {
    k.ibox('satin', colours.wood, x, 0.5, s, 3.3, 1.0, 1.15);
    k.ibox('fabric', colours.cloth, x, 1.04, s, 3.4, 0.12, 1.25);
    k.ibox('fabric', colours.drape, x, 1.7, s + (s < 46 ? -0.55 : 0.55), 3.4, 1.5, 0.1);
    for (let i = -1; i <= 1; i++) {
      k.ibox('satin', colours.goods[i + 1], x + i * 0.95, 1.2, s, 0.7, 0.28, 0.7);
    }
    api.solid(x, s, 1.6, 0.6);
  } else {
    k.ibox('satin', colours.wood, x, 0.5, s, 1.15, 1.0, 3.3);
    k.ibox('fabric', colours.cloth, x, 1.04, s, 1.25, 0.12, 3.4);
    k.ibox('fabric', colours.drape, x + (x < 25 ? -0.55 : 0.55), 1.7, s, 0.1, 1.5, 3.4);
    for (let i = -1; i <= 1; i++) {
      k.ibox('satin', colours.goods[i + 1], x, 1.2, s + i * 0.95, 0.7, 0.28, 0.7);
    }
    api.solid(x, s, 0.6, 1.6);
  }
}

function buildHimalaya(api, k) {
  const cream = 0xefe2c6, scarlet = 0xa31f2b, gold = 0xd8b25a, emerald = 0x1f6b4f;

  // Hall floor + ornamental inlay.
  k.ibox('satin', 0xc7ad82, 25, 0.012, 46, 24.4, 0.024, 22.4);
  k.decal(floorInlayTexture(), 25, 46, 22.5, 20.5, 0.03);

  // Perimeter walls with the 6.4 m west entrance gap at s = 46.
  wallX(api, k, 12, 34, 58, 7.0, cream, { gapS: 46, gapW: 6.4 });
  wallX(api, k, 38, 34, 58, 7.0, cream);
  wallS(api, k, 34, 12, 38, 7.0, cream);
  wallS(api, k, 58, 12, 38, 7.0, cream);
  // Indoor bazaar rain/audio cover (zone contract for pin (20,46)).
  api.roof(12, 38, 34, 58, 'hall');

  // Cream upper mass with scarlet/gold fluted pilasters on the west front.
  k.ibox('matte', cream, 25, 7.4, 46, 26.4, 0.8, 24.4);
  for (const ps of [36, 39, 41.2, 50.8, 53, 56]) {
    k.ibox('satin', scarlet, 11.78, 3.5, ps, 0.34, 7.0, 0.5);
    k.ibox('metal', gold, 11.58, 3.5, ps, 0.08, 6.6, 0.12);
    k.ibox('satin', gold, 11.78, 6.9, ps, 0.5, 0.3, 0.7);
    k.ibox('satin', gold, 11.78, 0.35, ps, 0.5, 0.3, 0.7);
  }
  // West façade windows (upper) with gold frames.
  for (const ws of [37.5, 44, 48, 54.5]) {
    if (ws > 42.4 && ws < 49.6) continue;
    k.ibox('gloss', 0x27404c, 11.8, 4.6, ws, 0.1, 1.7, 1.7);
    k.ibox('metal', gold, 11.72, 4.6, ws, 0.06, 1.8, 0.08);
    k.ibox('metal', gold, 11.72, 4.6, ws, 0.06, 0.08, 1.8);
  }

  // Entrance portal: slim jambs and two glass leaves folded open along the
  // wall, so the 6.4 m gap reads as a clear, walk-in opening (no collision).
  for (const es of [42.9, 49.1]) {
    k.ibox('metal', gold, 12, 1.5, es, 0.16, 3.0, 0.16);
  }
  k.ibox('metal', gold, 12, 3.0, 46, 0.18, 0.18, 6.4);
  for (const [leafS, dir] of [[42.2, -1], [49.8, 1]]) {
    k.ibox('gloss', 0x9fd0da, 12.32, 1.45, leafS, 0.06, 2.7, 1.5);
    k.ibox('metal', gold, 12.3, 1.45, leafS + dir * 0.72, 0.08, 2.7, 0.06);
  }
  // Red carpet runner down the central promenade.
  k.decal(carpetTexture(), 21, 46, 17, 3.2, 0.045);

  // Marquee + bazaar sign on the west front (faces -x / South Road).
  k.ibox('satin', scarlet, 11.35, 4.85, 46, 1.7, 0.4, 12.8);
  k.ibox('metal', gold, 10.5, 4.62, 46, 0.12, 0.12, 12.9);
  k.sign(palaceMarqueeTexture(), 10.42, 5.55, 46, 12.2, 1.9, -Math.PI / 2);
  k.sign(bazaarSignTexture(), 11.62, 3.55, 46, 6.4, 1.28, -Math.PI / 2);

  // Tiered emerald pagoda eaves with gold trim and upturned corners.
  const tiers = [
    [25, 7.55, 46, 28.5, 26.5, 0.55],
    [25, 8.85, 46, 22.5, 20.5, 0.5],
    [25, 10.05, 46, 16, 14, 0.45]
  ];
  for (const [tx, ty, ts, tw, td, th] of tiers) {
    k.ibox('satin', emerald, tx, ty, ts, tw, th, td);
    k.ibox('metal', gold, tx, ty - th / 2 - 0.05, ts, tw + 0.3, 0.12, td + 0.3);
    k.ibox('satin', 0x15503c, tx, ty + th / 2 + 0.06, ts, tw - 1.2, 0.12, td - 1.2);
    // Upturned corner finials.
    for (const dx of [-1, 1]) for (const ds of [-1, 1]) {
      const cxp = tx + dx * tw / 2, csp = ts + ds * td / 2;
      k.irod('satin', emerald, cxp, ty + 0.2, csp, cxp + dx * 0.7, ty + 0.85, csp + ds * 0.7, 0.09);
      k.icone('metal', gold, cxp + dx * 0.72, ty + 0.95, csp + ds * 0.72, 0.16, 0.4);
    }
  }
  k.icyl('metal', gold, 25, 10.7, 46, 0.12, 1.1);
  k.icone('satin', emerald, 25, 11.45, 46, 0.5, 0.9);
  k.iball('metal', gold, 25, 12.0, 46, 0.3, 0.3, 0.3);

  // Ceiling + warm lanterns over the promenade.
  k.ibox('matte', 0x5a2a22, 25, 6.35, 46, 24, 0.18, 22);
  for (const lx of [16, 22, 28, 33]) for (const ls of [42.5, 49.5]) {
    lantern(k, lx, ls, 6.3, 5.1, 0.62, 0xc8283a);
  }
  k.lamp(0xffb066, 20, 15, 20, 5.4, 46);
  k.lamp(0xffb066, 20, 15, 31, 5.4, 46);

  // ---- Bazaar stalls lining south, north and east walls -------------------
  const silk = { wood: 0x6e4a28, cloth: 0xe8841c, drape: 0xc2183f, goods: [0x13a3a3, 0xd9a521, 0x7b2ff7] };
  const jewel = { wood: 0x3a2f22, cloth: 0x20263c, drape: 0xd8b25a, goods: [0xe63950, 0x39c6e6, 0x5be08a] };
  const sweet = { wood: 0x6b3f22, cloth: 0xc98a3a, drape: 0x9c1f2e, goods: [0xf2a93b, 0xe07b1e, 0xf6d77a] };
  const brass = { wood: 0x4a3a22, cloth: 0x8a6a2f, drape: 0xb08d3e, goods: [0xd8b25a, 0xc98a3a, 0xf0d27a] };
  // South row (s ~ 37).
  [16, 20, 24, 28, 32].forEach((x, i) => bazaarStall(api, k, x, 37.2, 'x', [silk, sweet, jewel, silk, brass][i]));
  // North row (s ~ 55).
  [16, 20, 24, 28, 32].forEach((x, i) => bazaarStall(api, k, x, 54.8, 'x', [jewel, silk, brass, sweet, silk][i]));
  // East row (x ~ 35.4).
  [40, 43.5, 47, 50.5, 54].forEach((s, i) => bazaarStall(api, k, 35.3, s, 's', [brass, jewel, silk, sweet, brass][i]));

  // Glass jewellery / brass vitrines flanking the promenade (outside s43..49).
  for (const [vx, vs] of [[23.5, 40.4], [23.5, 51.6], [16.5, 40.4], [16.5, 51.6]]) {
    k.ibox('metal', gold, vx, 0.5, vs, 1.7, 1.0, 1.1);
    k.ibox('gloss', 0x22303c, vx, 1.15, vs, 1.6, 0.5, 1.0);
    k.ibox('glow', 0xffe2a8, vx, 1.42, vs, 1.4, 0.05, 0.8);
    for (let i = -1; i <= 1; i++) k.iball('metal', gold, vx + i * 0.45, 1.2, vs, 0.16, 0.16, 0.16);
    api.solid(vx, vs, 0.85, 0.55);
  }

  // Hanging silk bolts on the north/south walls for vertical colour.
  for (const wx of [15, 19, 23, 27, 31, 35]) {
    k.ibox('fabric', [0xe8841c, 0xc81e5b, 0x13a3a3, 0xc2183f, 0xd9a521, 0x7b2ff7][(wx + 100) % 6],
      wx, 3.4, 34.7, 0.9, 2.6, 0.12);
    k.ibox('fabric', [0x13a3a3, 0xd9a521, 0x7b2ff7, 0xe8841c, 0xc81e5b, 0xc2183f][(wx + 101) % 6],
      wx, 3.4, 57.3, 0.9, 2.6, 0.12);
  }
}

// Small carpet texture kept local to the bazaar runner.
function carpetTexture() {
  return canvasTexture(512, 128, (g, w, h) => {
    g.fillStyle = '#8c1622'; g.fillRect(0, 0, w, h);
    g.strokeStyle = '#e8c15a'; g.lineWidth = 10; g.strokeRect(8, 8, w - 16, h - 16);
    for (let x = 40; x < w; x += 64) {
      g.fillStyle = '#e8c15a';
      g.beginPath(); g.arc(x, h / 2, 14, 0, Math.PI * 2); g.fill();
    }
  });
}

// ===========================================================================
// ZONE 4 — South Road / King Street high-street parades
// ===========================================================================

function shopUnit(api, k, side, s0, s1, kind, title, sub, bg, awning) {
  const len = s1 - s0, mid = (s0 + s1) / 2;
  const front = side * 12;
  const signRy = side < 0 ? Math.PI / 2 : -Math.PI / 2;
  const signX = side * 11.9;
  // Ground-floor wall is set back to |x| = 13; the lit window sits just in
  // front of it and the counter stands in the jettied arcade.
  const winX = side * 12.9;

  // Window backdrop + painted display.
  k.ibox('gloss', 0x1d2a33, side * 12.98, 1.5, mid, 0.08, 2.2, len - 0.7);
  k.sign(windowTexture(kind), winX, 1.5, mid, len - 0.9, 2.0, signRy);
  // Fascia.
  k.sign(fasciaTexture(title, sub, bg), signX, 3.45, mid, len - 0.5, 0.92, signRy);
  // Striped awning built from alternating strips, projecting over pavement.
  const strips = Math.max(6, Math.round(len / 0.55));
  for (let i = 0; i < strips; i++) {
    const ss = s0 + 0.3 + (i + 0.5) * (len - 0.6) / strips;
    const sw = (len - 0.6) / strips;
    k.ibox('fabric', i % 2 ? awning : 0xf2e6c8, side * 11.35, 2.72, ss, 1.35, 0.1, sw + 0.02);
  }
  k.ibox('fabric', awning, side * 10.72, 2.5, mid, 0.1, 0.34, len - 0.5);
  // Counter + 3D goods in the arcade, inside the collision line.
  const cx = side * 12.2;
  k.ibox('satin', 0x5a4028, cx, 0.45, mid, 0.7, 0.9, len - 1.4);
  if (kind === 'sweets') {
    for (let i = 0; i < 5; i++) {
      const ss = mid - len * 0.32 + i * len * 0.16;
      k.ibox('satin', 0xc98a3a, cx, 0.98, ss, 0.55, 0.16, 0.7);
      for (let j = 0; j < 3; j++) k.iball('gloss', [0xf2a93b, 0xe07b1e, 0xf6d77a][j], cx, 1.12, ss - 0.2 + j * 0.2, 0.16, 0.12, 0.16);
    }
  } else if (kind === 'jewellery') {
    for (let i = 0; i < 4; i++) {
      const ss = mid - len * 0.3 + i * len * 0.2;
      k.ibox('gloss', 0x1a2030, cx, 1.0, ss, 0.5, 0.12, 0.8);
      k.iball('metal', 0xf0d27a, cx, 1.14, ss, 0.14, 0.1, 0.14);
    }
  } else if (kind === 'sari') {
    for (let i = 0; i < 6; i++) {
      const ss = mid - len * 0.38 + i * len * 0.15;
      k.ibox('fabric', [0xe8841c, 0xc81e5b, 0x13a3a3, 0xc2183f, 0xd9a521, 0x7b2ff7][i],
        cx, 1.5, ss, 0.34, 1.5, 0.5);
    }
  } else {
    // Greengrocer crates with colourful produce.
    for (let i = 0; i < 4; i++) {
      const ss = mid - len * 0.32 + i * len * 0.21;
      k.ibox('satin', 0x8a5a2b, cx, 0.72, ss, 0.62, 0.44, 0.8);
      for (let j = 0; j < 5; j++) {
        k.iball('gloss', [0xff9f1c, 0xe23b2e, 0x7bbf3a, 0xf4c430][(i + j) % 4],
          cx, 1.0, ss - 0.24 + (j % 3) * 0.24, 0.18, 0.18, 0.18);
      }
    }
  }
  // Upper residential windows.
  for (let i = 0; i < 3; i++) {
    const ws = s0 + len * (i + 1) / 4;
    k.ibox('gloss', 0x2c3e4a, front - side * 0.06, 5.6, ws, 0.1, 1.5, 1.7);
    k.ibox('satin', 0xd8cfb8, front - side * 0.12, 5.6, ws, 0.06, 1.6, 0.08);
    k.ibox('satin', 0xd8cfb8, front - side * 0.12, 5.6, ws, 0.06, 0.08, 1.8);
  }
}

function buildParade(api, k, side) {
  const west = side < 0;
  const s0 = west ? 34 : 60, s1 = west ? 74 : 108;
  const outerX = west ? -36 : 36;
  const frontX = west ? -12 : 12;
  const midS = (s0 + s1) / 2, lenS = s1 - s0;
  const cx = (outerX + frontX) / 2, depth = Math.abs(outerX - frontX);

  // Whole parade is one blocked building footprint; collision includes a
  // shallow 0.6 m display projection to |x| = 11.4 so crates stay in the solid.
  const colFront = west ? -11.4 : 11.4;
  api.solid((outerX + colFront) / 2, midS, Math.abs(outerX - colFront) / 2, lenS / 2);

  // Massing: recessed ground-floor body (front at |x| = 13) with the upper
  // floors jettied to the |x| = 12 street line.
  k.ibox('matte', west ? 0xb98a68 : 0xc79a72, side * 24.5, 1.5, midS, 23, 3.0, lenS);
  k.ibox('matte', west ? 0x9c6b4e : 0xb07d58, cx, 5.7, midS, depth, 5.4, lenS);
  // Parapet + cornice.
  k.ibox('satin', 0xe0d4ba, cx, 8.5, midS, depth + 0.3, 0.3, lenS + 0.3);
  k.ibox('matte', 0x6e4a34, cx, 8.85, midS, depth + 0.1, 0.5, lenS + 0.1);
  // Party piers at unit boundaries.
  const bounds = west ? [34, 44, 54, 64, 74] : [60, 72, 84, 96, 108];
  for (const bs of bounds) {
    k.ibox('satin', 0xe6dcc4, frontX, 1.6, bs, 0.5, 3.2, 0.5);
  }

  if (west) {
    shopUnit(api, k, side, 34, 44, 'sweets', 'PUNJABI MITHAI', '& JALEBI SWEET CENTRE', '#9c4a1e', 0xd98a2b);
    shopUnit(api, k, side, 44, 54, 'jewellery', 'GOLD & BRIDAL', 'JEWELLERS', '#7a5a17', 0xc9a227);
    shopUnit(api, k, side, 54, 64, 'sari', 'SARI & SILK', 'EMPORIUM', '#7a1f4d', 0xc81e5b);
    shopUnit(api, k, side, 64, 74, 'produce', 'GREENGROCER', 'MANGOES · SPICES', '#3f6b2a', 0x5e9c3a);
  } else {
    shopUnit(api, k, side, 60, 72, 'sari', 'SARI PALACE', 'SILK & BRIDAL WEAR', '#7a1f4d', 0xc81e5b);
    shopUnit(api, k, side, 72, 84, 'jewellery', 'GOLD JEWELLERS', 'BRIDAL · DIAMOND', '#7a5a17', 0xc9a227);
    shopUnit(api, k, side, 84, 96, 'sweets', 'MITHAI & JALEBI', 'SWEET CENTRE', '#9c4a1e', 0xd98a2b);
    shopUnit(api, k, side, 96, 108, 'produce', 'KING STREET PRODUCE', 'SPICES · MANGOES', '#3f6b2a', 0x5e9c3a);
  }
}

function buildStreetFurniture(api, k) {
  // Ornate lamps along both pavements.
  for (const s of [8, 20, 33, 46, 58, 70, 82, 94, 106]) {
    lampPost(api, k, -10.7, s, 4.8);
    lampPost(api, k, 10.7, s + 2, 4.8);
  }
  // Festive autumn / Diwali garlands high overhead (lowest point >= 5.6 m).
  // Where the west side is the open Green (s > 74), a slim pole carries the
  // west end instead of a shop façade.
  for (const gs of [38, 50, 62, 74, 86, 98]) {
    const yEnd = 6.5, yMid = 5.75;
    const xL = gs <= 74 ? -12 : -14;
    if (xL < -13) {
      k.icyl('metal', 0x3a3328, xL, yEnd / 2, gs, 0.07, yEnd);
      api.solid(xL, gs, 0.12, 0.12);
    }
    k.irod('metal', 0x4a3a2a, xL, yEnd, gs, 0, yMid, gs, 0.025);
    k.irod('metal', 0x4a3a2a, 0, yMid, gs, 12, yEnd, gs, 0.025);
    for (let i = 0; i <= 16; i++) {
      const t = i / 16;
      const x = xL + (12 - xL) * t;
      const y = yEnd - (yEnd - yMid) * 4 * t * (1 - t);
      k.iball('glow', [0xffb347, 0xff5a5a, 0xffd76b, 0x6fe0c0][i % 4], x, y - 0.12, gs, 0.16, 0.16, 0.16);
      if (i % 2 === 0) k.icone('fabric', [0xc2183f, 0xe8841c, 0x13a3a3][(i / 2) % 3], x, y - 0.42, gs, 0.12, 0.3);
    }
  }
}

// ===========================================================================
// ZONE 5 — Manor House Green, Tudor manor exterior & Broadway approach
// ===========================================================================

function buildManor(api, k) {
  // Lawn and paths.
  k.ibox('matte', 0x4f7a3c, -26, 0.0, 94, 32, 0.04, 32);           // x -42..-10, s 78..110
  k.ibox('satin', 0xc9c2b0, -19.5, 0.03, 90, 17, 0.05, 2.4);       // east-west path to door
  k.ibox('satin', 0xc9c2b0, -26, 0.03, 82, 2.2, 0.05, 8);           // south loop
  k.ibox('satin', 0xc9c2b0, -26, 0.03, 102, 2.2, 0.05, 12);         // north loop
  k.ibox('satin', 0xc9c2b0, -12, 0.03, 94, 2.2, 0.05, 30);          // east perimeter path

  // Manor footprint collision (exterior-only monument).
  api.solid(-35, 92, 7.6, 7.6);

  // Stone plinth + white render volumes.
  k.ibox('matte', 0x9a9384, -35, 0.4, 92, 12.6, 0.8, 14.6);
  k.ibox('matte', 0xf1ead8, -35, 1.95, 92, 11.8, 2.5, 13.8);
  k.ibox('matte', 0xf6efdd, -35, 4.35, 92, 12.4, 2.5, 14.4);        // jettied upper floor

  // Close-studded oak frame on the east (green-facing) elevation.
  const eastUpperX = -28.72, eastGroundX = -29.02;
  for (let z = 85.4; z <= 98.6; z += 0.55) {
    k.ibox('matte', 0x241a12, eastUpperX, 4.35, z, 0.14, 2.3, 0.1);
  }
  for (const y of [3.2, 4.35, 5.5]) k.ibox('matte', 0x241a12, eastUpperX, y, 92, 0.14, 0.16, 13.6);
  for (let z = 85.6; z <= 98.4; z += 0.7) {
    k.ibox('matte', 0x2c2016, eastGroundX, 1.95, z, 0.12, 2.3, 0.1);
  }
  for (const y of [0.85, 3.05]) k.ibox('matte', 0x2c2016, eastGroundX, y, 92, 0.12, 0.16, 13.4);
  // Diagonal braces.
  for (const [z0, z1] of [[86, 88.4], [89.6, 92], [93.2, 95.6], [96.4, 98.4]]) {
    k.irod('matte', 0x241a12, eastUpperX + 0.02, 3.3, z0, eastUpperX + 0.02, 5.4, z1, 0.06);
  }

  // Leaded windows + door on the east front.
  for (const wz of [88, 96]) {
    k.ibox('gloss', 0x263842, eastUpperX + 0.04, 4.4, wz, 0.08, 1.35, 1.2);
    k.ibox('matte', 0x241a12, eastUpperX + 0.09, 4.4, wz, 0.06, 1.4, 0.08);
    k.ibox('matte', 0x241a12, eastUpperX + 0.09, 4.4, wz, 0.06, 0.08, 1.25);
    k.ibox('gloss', 0x2c404c, eastGroundX + 0.04, 1.8, wz, 0.08, 1.2, 1.1);
  }
  k.ibox('matte', 0x3a2415, eastGroundX + 0.05, 1.2, 92, 0.1, 2.3, 1.3);
  k.ibox('metal', 0xc9a24a, eastGroundX + 0.12, 1.2, 92.4, 0.06, 0.12, 0.12);
  k.ibox('satin', 0x8d8574, -28.2, 0.12, 92, 1.4, 0.24, 1.8);

  // Steep gabled roof (ridge along x, east gable faces the green).
  prismRoof(k, -35, 5.6, 92, 13.2, 15.2, 3.4, 0x43342b);
  // Decorative bargeboards on the east gable.
  k.irod('satin', 0x241a12, -28.3, 5.6, 84.4, -28.3, 9.0, 92, 0.09);
  k.irod('satin', 0x241a12, -28.3, 5.6, 99.6, -28.3, 9.0, 92, 0.09);
  k.ibox('matte', 0x241a12, -28.28, 6.4, 92, 0.1, 1.4, 1.6);

  // Tall red-brick Tudor chimney stacks with pots.
  for (const [cx, cs, h] of [[-38.5, 88, 3.4], [-32, 96, 3.0], [-35, 99, 2.6]]) {
    k.ibox('matte', 0x7a3b2e, cx, 7.4, cs, 1.1, h, 1.1);
    for (let y = 6.2; y < 8.8; y += 0.5) k.ibox('matte', 0x5e2c22, cx, y, cs, 1.14, 0.06, 1.14);
    for (const dx of [-0.25, 0.25]) k.icyl('matte', 0xc9b89a, cx + dx, 9.3, cs, 0.16, 0.7);
  }

  // Grounds: mature plane trees, benches and heritage board.
  localTree(api, k, -39, 81, 1.25);
  localTree(api, k, -13, 80.5, 1.1);
  localTree(api, k, -40, 104.5, 1.35);
  localTree(api, k, -13.5, 105, 1.15);
  localTree(api, k, -27, 106.5, 1.0);
  localBench(api, k, -15, 84, 0);
  localBench(api, k, -15, 97, Math.PI);
  localBench(api, k, -30, 103.5, Math.PI / 2);

  // Heritage noticeboard beside the path.
  k.icyl('metal', 0x3a4238, -23.4, 1.1, 86.4, 0.07, 2.2);
  k.icyl('metal', 0x3a4238, -21.6, 1.1, 86.4, 0.07, 2.2);
  k.sign(heritageTexture(), -22.5, 1.55, 86.4, 2.3, 1.8, Math.PI / 2);
  api.solid(-22.5, 86.4, 1.2, 0.18);
}

function buildBroadway(api, k) {
  // Bilingual fingerpost near pin (2,106), offset so the pin stays clear.
  k.icyl('metal', 0x2c3338, 4.6, 1.6, 104.4, 0.09, 3.2);
  k.icyl('metal', 0x2c3338, 4.6, 0.15, 104.4, 0.22, 0.3);
  const finger = fingerTexture();
  k.sign(finger, 4.6, 2.35, 104.46, 1.7, 2.0, 0);
  k.sign(finger, 4.6, 2.35, 104.34, 1.7, 2.0, Math.PI);
  api.solid(4.6, 104.4, 0.16, 0.16);

  // Closing street-wall corner blocks at s ~= 113, leaving the central road.
  for (const side of [-1, 1]) {
    const cx = side < 0 ? -26.5 : 26.5;
    k.ibox('matte', side < 0 ? 0xb08a68 : 0xa87f5e, cx, 5.5, 112.5, 35, 11, 7);
    k.ibox('satin', 0xe0d4ba, cx, 11.1, 112.5, 35.4, 0.3, 7.4);
    k.ibox('matte', 0x6e4a34, cx, 0.4, 112.5, 35.2, 0.8, 7.2);
    // South-facing shopfronts toward the approach pin.
    const faceS = 108.95;
    for (let i = 0; i < 4; i++) {
      const wx = cx - 12 + i * 8;
      k.ibox('gloss', 0x2c3e4a, wx, 1.7, faceS, 5.4, 2.4, 0.1);
      k.ibox('satin', 0x3a2c20, wx, 3.2, faceS - 0.02, 5.6, 0.5, 0.12);
      for (let r = 0; r < 2; r++) for (let c = 0; c < 3; c++) {
        k.ibox('gloss', 0x33485a, wx - 1.8 + c * 1.8, 5.2 + r * 2.2, faceS, 1.1, 1.4, 0.1);
      }
    }
    k.sign(fasciaTexture(side < 0 ? 'SOUTHALL BROADWAY' : 'UXBRIDGE ROAD',
      'SHOPPING · MARKET · STATION', '#243b6b'), cx, 3.6, 108.86, 12, 1.0, 0);
    api.solid(cx, 112.5, 17.5, 3.5);
  }
}

// ===========================================================================
// Entry point
// ===========================================================================

export function buildSouthall(api, k) {
  // Continuous base ground (top y = 0) assembled around the sunken cutting
  // holes so the GWML tracks read as a real cutting rather than painted floor.
  k.ibox('matte', 0x7d8078, 0, -0.25, 50, 28, 0.5, 132);        // central strip x -14..14
  k.ibox('matte', 0x74786f, -29, -0.25, 56, 30, 0.5, 120);      // west s -4..116
  k.ibox('matte', 0x74786f, 29, -0.25, 56, 30, 0.5, 120);       // east s -4..116
  k.ibox('matte', 0x6c7068, -29, -0.25, -15, 30, 0.5, 2);        // west rear strip
  k.ibox('matte', 0x6c7068, 20.5, -0.25, -9, 13, 0.5, 14);       // east works deck
  k.ibox('matte', 0x6c7068, 34.5, -0.25, -15, 15, 0.5, 2);       // east rear strip
  k.ibox('matte', 0x6c7068, -43, -0.25, -9, 2, 0.5, 10);         // west outer embankment
  k.ibox('matte', 0x6c7068, 43, -0.25, -9, 2, 0.5, 10);         // east outer embankment

  buildStation(api, k);
  buildBusInterchange(api, k);
  buildHimalaya(api, k);
  buildParade(api, k, -1);
  buildParade(api, k, 1);
  buildStreetFurniture(api, k);
  buildManor(api, k);
  buildBroadway(api, k);
}
