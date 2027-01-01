// Harrow-on-the-Hill (HA1) — November 2019 playable precinct.
//
// Four zones from docs/HARROW_ON_THE_HILL.md:
//   1. 1938-48 LPTB brick elevated booking hall (x -14..14, s -15..-2)
//   2. College Road forecourt + Harrow Bus Station (s -2..32)
//   3. St Anns Road pedestrian shopping precinct + Katie's Statue (s 32..76)
//   4. St Anns Shopping Centre rotunda + skylit atrium (s 76..108)
//
// All textures/materials/geometries are created fresh inside this call so
// releaseKit() can dispose everything when the precinct is unloaded. Nothing
// here is cached at module scope.

import * as THREE from 'three';
import { canvasTexture, fitText, drawRoundel, plant, roundTable, stool } from './interiorKit.js';
import { buildBus } from './busModel.js';

const PI = Math.PI;

// ---------------------------------------------------------------------------
// Procedural canvas artwork. Each factory returns a fresh CanvasTexture; the
// caller owns disposal through releaseKit().
// ---------------------------------------------------------------------------

function shade(hex, amt) {
  const n = typeof hex === 'number' ? hex : parseInt(String(hex).replace('#', ''), 16);
  let r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255;
  r = Math.max(0, Math.min(255, Math.round(r + amt)));
  g = Math.max(0, Math.min(255, Math.round(g + amt)));
  b = Math.max(0, Math.min(255, Math.round(b + amt)));
  return `rgb(${r},${g},${b})`;
}

// Running-bond brick. One canvas tile represents `tileW` x `tileH` metres so
// the metre-based InteriorKit UVs keep a constant brick size on every wall.
function brickTexture(base, mortar, tileW = 2, tileH = 1, bricksX = 8, courses = 13) {
  const tex = canvasTexture(512, 256, (g, w, h) => {
    g.fillStyle = mortar;
    g.fillRect(0, 0, w, h);
    const bw = w / bricksX, bh = h / courses;
    for (let r = 0; r < courses; r++) {
      const off = (r % 2) ? -bw / 2 : 0;
      for (let c = -1; c <= bricksX; c++) {
        const x = c * bw + off, y = r * bh;
        const v = ((c * 13 + r * 7) % 17) - 8;
        g.fillStyle = shade(base, v * 2.2);
        g.fillRect(x + 1.6, y + 1.6, bw - 3.2, bh - 3.2);
        g.fillStyle = 'rgba(255,255,255,0.05)';
        g.fillRect(x + 1.6, y + 1.6, bw - 3.2, 2.2);
        g.fillStyle = 'rgba(0,0,0,0.10)';
        g.fillRect(x + 1.6, y + bh - 3.4, bw - 3.2, 1.8);
      }
    }
  });
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(1 / tileW, 1 / tileH);
  return tex;
}

// Red + buff running-bond brick pavers (St Anns Road). One 512 tile covers
// 2 m x 2 m, so each paver reads ~0.50 x 0.25 m in the metre UVs.
function promenadeTexture() {
  const tex = canvasTexture(512, 512, (g, w, h) => {
    g.fillStyle = '#c3b294'; // mortar
    g.fillRect(0, 0, w, h);
    const bw = 128, bh = 64;
    for (let row = 0; row < 8; row++) {
      const off = (row % 2) ? -bw / 2 : 0;
      for (let col = -1; col < 5; col++) {
        const x = col * bw + off, y = row * bh;
        // Mostly muted reds with an occasional buff paver.
        const buff = ((col * 7 + row * 3) % 9) === 0;
        const v = ((col * 11 + row * 5) % 13) - 6;
        g.fillStyle = buff ? shade(0xc7b48e, v * 2) : shade(0x9d4f3d, v * 2.4);
        g.fillRect(x + 2.5, y + 2.5, bw - 5, bh - 5);
        g.fillStyle = 'rgba(255,255,255,0.05)';
        g.fillRect(x + 2.5, y + 2.5, bw - 5, 5);
        g.fillStyle = 'rgba(0,0,0,0.10)';
        g.fillRect(x + 2.5, y + bh - 7, bw - 5, 4.5);
      }
    }
  });
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(0.5, 0.5);
  return tex;
}

function terrazzoTexture() {
  const tex = canvasTexture(512, 512, (g, w, h) => {
    g.fillStyle = '#cfc9bd';
    g.fillRect(0, 0, w, h);
    const chips = ['#f6f3ec', '#e7e1d4', '#b9b2a4', '#8f887c', '#c9b89a', '#a86a52'];
    let seed = 9137;
    const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
    for (let i = 0; i < 4200; i++) {
      g.fillStyle = chips[(rnd() * chips.length) | 0];
      const r = 0.8 + rnd() * 2.4;
      g.fillRect(rnd() * w, rnd() * h, r, r);
    }
    g.strokeStyle = 'rgba(120,112,98,0.55)';
    g.lineWidth = 3;
    for (let i = 0; i <= 4; i++) {
      g.beginPath(); g.moveTo(i * 128, 0); g.lineTo(i * 128, h); g.stroke();
      g.beginPath(); g.moveTo(0, i * 128); g.lineTo(w, i * 128); g.stroke();
    }
  });
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(0.25, 0.25); // one tile = 4 m
  return tex;
}

function asphaltTexture() {
  const tex = canvasTexture(256, 256, (g, w, h) => {
    g.fillStyle = '#3c3f42';
    g.fillRect(0, 0, w, h);
    let seed = 4242;
    const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
    for (let i = 0; i < 5200; i++) {
      const v = 40 + (rnd() * 70) | 0;
      g.fillStyle = `rgba(${v},${v + 2},${v + 4},0.5)`;
      g.fillRect(rnd() * w, rnd() * h, 1.4, 1.4);
    }
  });
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(0.25, 0.25);
  return tex;
}

function concreteTexture(base = '#b3ada0') {
  const tex = canvasTexture(256, 256, (g, w, h) => {
    g.fillStyle = base;
    g.fillRect(0, 0, w, h);
    let seed = 771;
    const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
    for (let i = 0; i < 1600; i++) {
      g.fillStyle = rnd() > 0.5 ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.06)';
      g.fillRect(rnd() * w, rnd() * h, 2, 2);
    }
    g.strokeStyle = 'rgba(90,84,74,0.4)';
    g.lineWidth = 2;
    g.strokeRect(1, 1, w - 2, h - 2);
  });
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(0.5, 0.5);
  return tex;
}

// --- Sign artwork ----------------------------------------------------------

function stationFasciaTexture() {
  return canvasTexture(1280, 280, (g, w, h) => {
    g.fillStyle = '#10233f'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#9b0058'; g.fillRect(0, h - 18, w, 18);
    drawRoundel(g, 120, h / 2 - 6, 78, 'UNDERGROUND');
    fitText(g, 'HARROW-ON-THE-HILL', 250, 104, w - 290, 92, '#ffffff', 800, 'left');
    fitText(g, 'Metropolitan Line  ·  Chiltern Railways', 252, 196, w - 300, 40, '#ffd583', 700, 'left');
    g.fillStyle = '#7fb4dd';
    g.fillRect(w - 250, 60, 150, 10);
    g.fillStyle = '#c9d6e2';
    fitText(g, 'ZONE 5', w - 175, 110, 150, 34, '#c9d6e2', 800);
    fitText(g, 'NATIONAL RAIL', w - 175, 150, 170, 24, '#9fb4c8', 700);
  });
}

function departuresTexture() {
  const rows = [
    ['MET', 'Baker Street', 'via Wembley Park', '3 min', 'On time'],
    ['MET', 'Aldgate', 'City branch', '8 min', 'On time'],
    ['MET', 'Uxbridge', 'via Rayners Lane', '12 min', 'On time'],
    ['MET', 'Amersham', 'all stations', '19 min', 'On time'],
    ['CHILT', 'London Marylebone', 'fast service', '6 min', 'Boarding'],
    ['CHILT', 'Aylesbury', 'via Rickmansworth', '15 min', 'On time']
  ];
  return canvasTexture(1280, 360, (g, w, h) => {
    g.fillStyle = '#0a0f16'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#13294b'; g.fillRect(0, 0, w, 52);
    g.fillStyle = '#9b0058'; g.fillRect(0, 52, w, 5);
    fitText(g, 'DEPARTURES', 28, 27, 360, 30, '#ffffff', 800, 'left');
    fitText(g, 'HARROW-ON-THE-HILL', w - 28, 27, 430, 24, '#9fc0e0', 700, 'right');
    // Column headings.
    fitText(g, 'SERVICE', 70, 74, 120, 16, '#7f97ad', 700);
    fitText(g, 'DESTINATION', 150, 74, 360, 16, '#7f97ad', 700, 'left');
    fitText(g, 'DETAIL', 560, 74, 300, 16, '#7f97ad', 700, 'left');
    fitText(g, 'DUE', 980, 74, 120, 16, '#7f97ad', 700);
    fitText(g, 'STATUS', w - 24, 74, 180, 16, '#7f97ad', 700, 'right');
    const top = 88, rh = 44;
    rows.forEach((r, i) => {
      const y = top + i * rh;
      g.fillStyle = i % 2 ? '#111a26' : '#0d1520';
      g.fillRect(0, y, w, rh - 4);
      const met = r[0] === 'MET';
      g.fillStyle = met ? '#9b0058' : '#1b5fa8';
      g.fillRect(20, y + 6, 86, rh - 16);
      fitText(g, r[0], 63, y + rh / 2 - 2, 80, 22, '#ffffff', 800);
      fitText(g, r[1], 124, y + rh / 2 - 2, 420, 25, '#ffffff', 800, 'left');
      fitText(g, r[2], 560, y + rh / 2 - 2, 360, 19, '#93a9bf', 600, 'left');
      fitText(g, r[3], 980, y + rh / 2 - 2, 120, 24, '#ffcf5c', 800);
      fitText(g, r[4], w - 24, y + rh / 2 - 2, 190, 20, r[4] === 'Boarding' ? '#7ee08a' : '#a9c4dc', 700, 'right');
    });
  });
}

function hoardingTexture() {
  return canvasTexture(1024, 300, (g, w, h) => {
    g.fillStyle = '#0b2a8f'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#9b0058'; g.fillRect(0, 0, 26, h);
    g.fillStyle = '#ffffff';
    g.fillRect(60, 54, 120, 120);
    g.fillStyle = '#0b2a8f';
    g.beginPath(); g.arc(120, 114, 42, 0, PI * 2); g.fill();
    g.fillStyle = '#e1251b';
    g.lineWidth = 12; g.beginPath(); g.arc(120, 114, 46, 0, PI * 2); g.stroke();
    fitText(g, 'STEP-FREE ACCESS WORKS', 220, 92, w - 260, 58, '#ffffff', 800, 'left');
    fitText(g, 'IN PROGRESS', 222, 158, 500, 44, '#ffd52e', 800, 'left');
    fitText(g, 'New lifts planned for this station  ·  Booking hall & stairs remain open', 222, 214, w - 260, 28, '#cfe0ff', 600, 'left');
    fitText(g, 'Thank you for your patience', 222, 252, w - 260, 24, '#9fb8ef', 600, 'left');
  });
}

function standFlagTexture(letter, routes) {
  return canvasTexture(300, 420, (g, w, h) => {
    g.fillStyle = '#c8102e'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#ffffff'; g.fillRect(0, 0, w, 120);
    fitText(g, letter, w / 2, 62, 110, 84, '#c8102e', 900);
    fitText(g, 'STAND', w / 2, 104, 160, 26, '#7a0c1c', 800);
    g.fillStyle = '#ffffff';
    routes.forEach((r, i) => fitText(g, r, w / 2, 175 + i * 58, w - 40, 44, '#ffffff', 800));
    g.fillStyle = '#ffd52e'; g.fillRect(0, h - 26, w, 26);
  });
}

function countdownTexture() {
  return canvasTexture(560, 760, (g, w, h) => {
    g.fillStyle = '#101820'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#c8102e'; g.fillRect(0, 0, w, 92);
    fitText(g, 'HARROW BUS STATION', w / 2, 40, w - 40, 38, '#ffffff', 800);
    fitText(g, 'COUNTdown  ·  LIVE DEPARTURES', w / 2, 74, w - 40, 22, '#ffd9d9', 700);
    const rows = [
      ['A', '182', 'Brent Cross', '2 min'],
      ['B', '140', 'Heathrow Central', '5 min'],
      ['C', 'H18', 'Harrow Weald', '7 min'],
      ['C', 'H19', 'Kenton', '9 min'],
      ['D', '258', 'Golders Green', '12 min']
    ];
    rows.forEach((r, i) => {
      const y = 120 + i * 118;
      g.fillStyle = i % 2 ? '#1b2733' : '#141e28';
      g.fillRect(20, y, w - 40, 104);
      g.fillStyle = '#c8102e'; g.fillRect(20, y, 64, 104);
      fitText(g, r[0], 52, y + 52, 50, 44, '#fff', 900);
      fitText(g, r[1], 110, y + 34, 130, 40, '#ffd52e', 800, 'left');
      fitText(g, r[2], 110, y + 74, 280, 26, '#e8eef4', 600, 'left');
      fitText(g, r[3], w - 40, y + 52, 120, 34, '#7ee08a', 800, 'right');
    });
  });
}

function shopFasciaTexture(name, trade, bg, ink = '#fff4dd') {
  return canvasTexture(640, 150, (g, w, h) => {
    g.fillStyle = bg; g.fillRect(0, 0, w, h);
    g.fillStyle = 'rgba(255,255,255,0.10)'; g.fillRect(0, 0, w, 10);
    fitText(g, name, w / 2, 62, w - 48, 52, ink, 800);
    fitText(g, trade, w / 2, 116, w - 60, 26, 'rgba(255,244,221,0.85)', 600);
  });
}

function plaqueTexture() {
  return canvasTexture(512, 300, (g, w, h) => {
    g.fillStyle = '#2c2620'; g.fillRect(0, 0, w, h);
    g.strokeStyle = '#c7a25a'; g.lineWidth = 8; g.strokeRect(14, 14, w - 28, h - 28);
    fitText(g, 'KATIE’S STATUE', w / 2, 78, w - 70, 46, '#e7c987', 800);
    fitText(g, 'The Skipping Girl', w / 2, 132, w - 70, 32, '#f0e2c0', 700);
    fitText(g, 'Bronze, 1987  ·  James Butler RA', w / 2, 182, w - 70, 26, '#cdbb91', 600);
    fitText(g, 'Presented to the people of Harrow', w / 2, 226, w - 70, 24, '#b6a478', 500);
  });
}

function centreFasciaTexture() {
  return canvasTexture(1280, 300, (g, w, h) => {
    g.fillStyle = '#7a2f24'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#c9a24b'; g.fillRect(0, 0, w, 14); g.fillRect(0, h - 14, w, 14);
    fitText(g, 'ST ANNS SHOPPING CENTRE', w / 2, 112, w - 120, 84, '#f6e7c4', 800);
    fitText(g, 'ESTIMATED VISITOR LAYOUT  ·  NOVEMBER 2019', w / 2, 200, w - 120, 34, '#e6c98f', 700);
    fitText(g, 'St Anns Road, Harrow HA1', w / 2, 248, w - 120, 26, '#d8bd86', 500);
  });
}

function directoryTexture() {
  return canvasTexture(520, 1040, (g, w, h) => {
    g.fillStyle = '#1d2b33'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#c9a24b'; g.fillRect(0, 0, w, 110);
    fitText(g, 'ST ANNS', w / 2, 48, w - 40, 46, '#1d2b33', 900);
    fitText(g, 'DIRECTORY  ·  GROUND FLOOR', w / 2, 88, w - 40, 24, '#3a2c12', 800);
    const cats = [
      ['01', 'Fashion', 'High street brands'],
      ['02', 'Books & News', 'Bestsellers & magazines'],
      ['03', 'Bakery & Café', 'Fresh bakes & coffee'],
      ['04', 'Pharmacy', 'NHS prescriptions'],
      ['05', 'Optician', 'Eye tests & frames'],
      ['06', 'Cards & Gifts', 'Flowers & kiosk'],
      ['07', 'Food Hall', 'Snacks & treats'],
      ['WC', 'Facilities', 'Baby change · accessible']
    ];
    cats.forEach((c, i) => {
      const y = 140 + i * 108;
      g.fillStyle = i % 2 ? '#24363f' : '#20303a';
      g.fillRect(24, y, w - 48, 94);
      g.fillStyle = '#c9a24b';
      fitText(g, c[0], 78, y + 47, 90, 40, '#c9a24b', 900);
      fitText(g, c[1], 140, y + 34, w - 180, 32, '#f2ead8', 800, 'left');
      fitText(g, c[2], 140, y + 68, w - 180, 22, '#9fb6c0', 500, 'left');
    });
    fitText(g, 'YOU ARE HERE  ·  MAIN ATRIUM', w / 2, h - 34, w - 40, 24, '#7ee08a', 800);
  });
}

function cafeTexture() {
  return canvasTexture(640, 180, (g, w, h) => {
    g.fillStyle = '#27403a'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#d8b36a'; g.fillRect(0, 0, w, 12);
    fitText(g, 'ST ANNS COFFEE HOUSE', w / 2, 74, w - 48, 48, '#f6e7c4', 800);
    fitText(g, 'Espresso  ·  Bakery  ·  Seating', w / 2, 128, w - 60, 28, '#cfe0d2', 600);
  });
}

function streetNameTexture(name, sub) {
  return canvasTexture(640, 180, (g, w, h) => {
    g.fillStyle = '#1c3a5f'; g.fillRect(0, 0, w, h);
    g.strokeStyle = '#9fc0e0'; g.lineWidth = 6; g.strokeRect(10, 10, w - 20, h - 20);
    fitText(g, name, w / 2, sub ? 70 : 92, w - 60, 56, '#ffffff', 800);
    if (sub) fitText(g, sub, w / 2, 132, w - 60, 26, '#bcd4ee', 600);
  });
}

function taxiTexture() {
  return canvasTexture(300, 160, (g, w, h) => {
    g.fillStyle = '#f2c200'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#111';
    fitText(g, 'TAXI', w / 2, 62, w - 30, 64, '#111111', 900);
    fitText(g, 'BLACK CAB RANK', w / 2, 124, w - 30, 26, '#111111', 800);
  });
}

function telephoneTexture() {
  return canvasTexture(256, 128, (g, w, h) => {
    g.fillStyle = '#7a0c1c'; g.fillRect(0, 0, w, h);
    fitText(g, 'TELEPHONE', w / 2, h / 2 + 2, w - 24, 40, '#ffffff', 800);
  });
}

function kioskTexture() {
  return canvasTexture(512, 256, (g, w, h) => {
    g.fillStyle = '#2f5d3a'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#f2e6c8'; g.fillRect(0, 0, w, 56);
    fitText(g, 'FLOWERS  ·  NEWS', w / 2, 30, w - 30, 34, '#2f5d3a', 900);
    const blooms = ['#e85d75', '#f2c14e', '#e8833a', '#c77dff', '#f6f0d8'];
    for (let i = 0; i < 14; i++) {
      const x = 40 + (i % 7) * 70, y = 110 + Math.floor(i / 7) * 70;
      g.fillStyle = '#3c7a4a'; g.fillRect(x - 3, y, 6, 46);
      g.fillStyle = blooms[i % blooms.length];
      g.beginPath(); g.arc(x, y - 6, 16, 0, PI * 2); g.fill();
      g.fillStyle = '#f6e08a'; g.beginPath(); g.arc(x, y - 6, 6, 0, PI * 2); g.fill();
    }
  });
}

// ---------------------------------------------------------------------------
// Builder
// ---------------------------------------------------------------------------

export function buildHarrowOnTheHill(api, k) {
  // ---- Materials (fresh per build) ---------------------------------------
  const hallBrick = new THREE.MeshStandardMaterial({ map: brickTexture(0xb98a5e, '#e3d6bd', 2, 1, 8, 13), roughness: .92 });
  const redBrick = new THREE.MeshStandardMaterial({ map: brickTexture(0x9c4632, '#d8c3a8', 2, 1, 8, 13), roughness: .9 });
  const darkRedBrick = new THREE.MeshStandardMaterial({ map: brickTexture(0x7e3527, '#cbb79c', 2, 1, 8, 13), roughness: .92 });
  const atriumBrick = new THREE.MeshStandardMaterial({ map: brickTexture(0xa85a40, '#e0d2ba', 2, 1, 8, 13), roughness: .88 });
  const pavingMat = new THREE.MeshStandardMaterial({ map: promenadeTexture(), roughness: .95 });
  const terrazzoMat = new THREE.MeshStandardMaterial({ map: terrazzoTexture(), roughness: .42, metalness: .02 });
  const asphaltMat = new THREE.MeshStandardMaterial({ map: asphaltTexture(), roughness: .98 });
  const concreteMat = new THREE.MeshStandardMaterial({ map: concreteTexture('#b4aea1'), roughness: .9 });
  const stoneMat = new THREE.MeshStandardMaterial({ color: 0xd8cbb0, roughness: .8 });
  const glassRoofMat = new THREE.MeshStandardMaterial({
    color: 0xbcd9e6, transparent: true, opacity: .3, roughness: .08, metalness: .15,
    side: THREE.DoubleSide, depthWrite: false
  });

  // ---- Small construction helpers ----------------------------------------
  const slab = (x0, x1, s0, s1, mat, y = .014, h = .028) =>
    k.box(mat, (x0 + x1) / 2, y, (s0 + s1) / 2, x1 - x0, h, s1 - s0);

  // Wall running along X at fixed s, optional gap centred on gapX.
  function wallS(s, x0, x1, h, mat, gapX = null, gapW = 0, thick = .5) {
    const segs = gapX == null ? [[x0, x1]]
      : [[x0, gapX - gapW / 2], [gapX + gapW / 2, x1]];
    for (const [a, b] of segs) {
      if (b - a <= .05) continue;
      const cx = (a + b) / 2, len = b - a;
      k.box(mat, cx, h / 2, s, len, h, thick);
      api.solid(cx, s, len / 2, thick / 2);
    }
  }
  // Wall running along S at fixed x, optional gap centred on gapS.
  function wallX(x, s0, s1, h, mat, gapS = null, gapW = 0, thick = .5) {
    const segs = gapS == null ? [[s0, s1]]
      : [[s0, gapS - gapW / 2], [gapS + gapW / 2, s1]];
    for (const [a, b] of segs) {
      if (b - a <= .05) continue;
      const cs = (a + b) / 2, len = b - a;
      k.box(mat, x, h / 2, cs, thick, h, len);
      api.solid(x, cs, thick / 2, len / 2);
    }
  }

  function bench(x, s, ry = 0) {
    k.ibox('satin', 0x8a6a45, x, .46, s, 1.9, .1, .5, ry);
    k.ibox('satin', 0x8a6a45, x, .8, s + .22, 1.9, .44, .1, ry);
    for (const dx of [-.75, .75]) {
      const [lx, ls] = k.at(x, s, ry, dx, 0);
      k.ibox('metal', 0x333b40, lx, .23, ls, .1, .46, .42, ry);
    }
    k.solidAt(x, s, ry, 1.0, .34);
  }

  function lampStandard(x, s, h = 4.6) {
    k.icyl('metal', 0x2c3338, x, h / 2, s, .085, h);
    k.icyl('metal', 0x20262a, x, .18, s, .2, .36);
    k.ibox('glow', 0xfff0c8, x, h + .05, s, .42, .12, .42);
    k.icyl('metal', 0x2c3338, x, h - .02, s, .16, .12);
    api.solid(x, s, .16, .16);
    api.light(x, s, h, 0xfff0c8);
  }

  function planeTree(x, s, scale = 1) {
    // Low square brick planter.
    k.ibox('matte', 0x9c5a40, x, .26, s, 1.5 * scale, .52, 1.5 * scale);
    k.ibox('matte', 0x4a3a2c, x, .5, s, 1.24 * scale, .08, 1.24 * scale);
    k.icyl('matte', 0x5d4632, x, 1.5 * scale, s, .16 * scale, 2.1 * scale);
    k.iball('matte', 0x46703c, x, 3.1 * scale, s, 2.5 * scale, 2.7 * scale, 2.5 * scale);
    k.iball('matte', 0x548048, x + .45 * scale, 3.85 * scale, s - .35 * scale, 1.7 * scale, 1.8 * scale, 1.7 * scale);
    api.solid(x, s, .72 * scale, .72 * scale);
  }

  // London black cab, length along local s before rotation.
  function cab(x, s, ry = PI / 2) {
    const P = (finish, c, lx, y, ls, w, h, d) => {
      const [wx, ws] = k.at(x, s, ry, lx, ls);
      k.ibox(finish, c, wx, y, ws, w, h, d, ry);
    };
    P('gloss', 0x14161a, 0, .62, 0, 1.82, .72, 4.3);
    P('gloss', 0x14161a, 0, 1.24, -.25, 1.7, .62, 2.5);
    P('gloss', 0x2a3a44, 0, 1.28, -.25, 1.56, .5, 2.3);
    P('gloss', 0x14161a, 0, 1.6, -.25, 1.66, .12, 2.4);
    P('glow', 0xffe9b8, -.6, .8, 2.12, .34, .16, .06);
    P('glow', 0xffe9b8, .6, .8, 2.12, .34, .16, .06);
    P('gloss', 0xb52421, -.62, .82, -2.12, .26, .28, .05);
    P('gloss', 0xb52421, .62, .82, -2.12, .26, .28, .05);
    P('glow', 0xf2c200, 0, 1.72, .55, .5, .18, .28);
    for (const sx of [-.86, .86]) for (const ls of [-1.4, 1.4]) {
      const [wx, ws] = k.at(x, s, ry, sx, ls);
      k.icyl('matte', 0x17191c, wx, .36, ws, .34, .2, 0, ry, PI / 2);
      k.icyl('metal', 0x9aa0a4, wx, .36, ws, .17, .21, 0, ry, PI / 2);
    }
    // Rotated 90°: long axis lies along world X.
    api.solid(x, s, 2.25, 1.0);
  }

  // ===========================================================================
  // GROUND — continuous base plus tiled finishes (no overlapping equal heights)
  // ===========================================================================
  k.ibox('matte', 0x6c7069, 0, -.25, 48, 96, .5, 128);           // base, top y=0
  slab(-48, 48, -2, 6, concreteMat, .012, .024);                 // station forecourt
  slab(-48, 48, 6, 15, asphaltMat, .008, .02);                   // College Road carriageway
  slab(-48, 48, 15, 32, concreteMat, .014, .024);                 // south forecourt / plaza
  slab(-44, -12, 8, 28, concreteMat, .016, .03);                  // bus station apron (raised)
  slab(-12, 12, 32, 76, pavingMat, .016, .026);                  // St Anns promenade
  slab(-24, 24, 76, 108, terrazzoMat, .016, .026);                // atrium terrazzo

  // Kerb lines around the carriageway (visual only; crossings stay open).
  for (const s of [6, 15]) k.ibox('satin', 0xcfc9bb, 0, .07, s, 96, .14, .22);
  // Bus apron raised kerb on its east and south edges.
  k.ibox('satin', 0xcfc9bb, -12.1, .09, 18, .22, .18, 20);
  k.ibox('satin', 0xcfc9bb, -28, .09, 28.1, 32, .18, .22);

  // Zebra crossings: bars long along s (crossing direction), repeated along x.
  function zebra(xc, s0, s1) {
    for (let i = -3; i <= 3; i++) {
      k.ibox('satin', 0xf2efe4, xc + i * .82, .032, (s0 + s1) / 2, .46, .018, s1 - s0 - .8);
    }
    // Belisha beacon poles + amber globes.
    for (const zs of [s0 - .5, s1 + .5]) {
      k.icyl('metal', 0x2b2f33, xc - 3.1, 1.3, zs, .06, 2.6);
      k.icyl('glow', 0xffb13b, xc - 3.1, 2.72, zs, .16, .22);
      k.icyl('metal', 0x2b2f33, xc + 3.1, 1.3, zs, .06, 2.6);
      k.icyl('glow', 0xffb13b, xc + 3.1, 2.72, zs, .16, .22);
    }
  }
  zebra(0, 6.4, 14.6);
  zebra(-9.5, 6.4, 14.6);

  // ===========================================================================
  // ZONE 1 — 1938-48 LPTB BOOKING HALL  (x -14..14, s -15..-2, h 5.4)
  // ===========================================================================
  const HH = 5.4;
  // Hall floor finish (runs under the front wall to meet the forecourt).
  slab(-13.8, 13.8, -14.8, -1.8, terrazzoMat, .02, .02);

  // Side walls (solid brick) and front wall with the 6.4 m central doorway.
  wallX(-14, -15, -2, HH, hallBrick);
  wallX(14, -15, -2, HH, hallBrick);
  wallS(-2, -14, 14, HH, hallBrick, 0, 6.4);
  // Rear wall: brick plinth + head, tall glazing band between.
  k.box(hallBrick, 0, .45, -15, 28, .9, .5);
  k.box(hallBrick, 0, 5.05, -15, 28, .7, .5);
  api.solid(0, -15, 14, .25);
  // Rear glazing + metal mullions (visual; collision is the wall above).
  k.ibox('gloss', 0x2c4654, 0, 2.85, -14.72, 27.4, 3.7, .08);
  for (let x = -13; x <= 13; x += 2.15) {
    k.ibox('metal', 0x39424a, x, 2.85, -14.66, .1, 3.8, .12);
  }
  for (const y of [1.05, 2.85, 4.65]) k.ibox('metal', 0x39424a, 0, y, -14.66, 27.4, .1, .12);

  // Hall roof slab, parapet and rear retaining edge (visual only).
  k.ibox('matte', 0x6e6256, 0, HH + .12, -8.5, 28.8, .24, 13.8);
  k.ibox('satin', 0xcbb894, 0, HH + .36, -15.1, 28.6, .34, .3);
  k.ibox('satin', 0xcbb894, -14.1, HH + .36, -8.5, .3, .34, 13.4);
  k.ibox('satin', 0xcbb894, 14.1, HH + .36, -8.5, .3, .34, 13.4);
  // Light soffit so the booking hall reads warm rather than a dark lid.
  k.ibox('satin', 0xefe7d6, 0, HH - .12, -8.5, 27.4, .1, 12.6);

  // Open entrance: stone jambs and a lintel. No collision is added across the
  // 6.4 m gap, so the walking route stays open.
  for (const jx of [-3.25, 3.25]) k.ibox('satin', 0xd8cbb0, jx, 1.5, -2.0, .22, 3.0, .5);
  k.ibox('satin', 0xd8cbb0, 0, 3.18, -2.0, 6.7, .24, .5);
  // Brick infill above the opening (visual only; the doorway collision gap is
  // full height, so no solid is registered here).
  k.box(hallBrick, 0, 4.38, -2.0, 6.4, 2.04, .5);

  // Flat concrete canopy over the south entrance (visual only; no extra rain
  // zone — the contract's station roof is the booking hall itself).
  k.ibox('satin', 0xb9b6ad, 0, 3.62, -.3, 15, .24, 3.6);
  k.ibox('metal', 0x6f7478, 0, 3.47, -.3, 15.2, .08, 3.7);
  for (const cx of [-6.4, 6.4]) {
    k.icyl('metal', 0x565d63, cx, 1.72, 1.2, .13, 3.44);
    api.solid(cx, 1.2, .16, .16);
  }
  // Entrance fascia + roundel high on the wall, facing the forecourt (+s).
  k.sign(stationFasciaTexture(), 0, 4.62, -1.72, 9.2, 2.0, PI);
  k.sign(streetNameTexture('COLLEGE ROAD', 'Harrow-on-the-Hill Station'), -10.7, 3.3, -1.7, 3.3, .93, PI);

  // Gateline: four pods flanking a clear x -2.2..2.2 central lane.
  const gateXs = [-4.6, -3.2, 3.2, 4.6];
  for (const gx of gateXs) {
    k.ibox('metal', 0x4a535b, gx, .5, -5.7, .42, 1.0, 1.7);
    k.ibox('satin', 0x232a30, gx, 1.06, -5.7, .46, .16, 1.74);
    k.ibox('glow', 0x7fe0a0, gx, 1.16, -5.1, .3, .08, .2);
    k.ibox('gloss', 0x1d2b33, gx, 1.32, -6.1, .34, .34, .08);
    // Flap doors (glass) angled toward the lane.
    const dir = gx < 0 ? 1 : -1;
    k.ibox('gloss', 0x9fd0e0, gx + dir * .28, .82, -5.7, .04, .62, 1.2);
    api.solid(gx, -5.7, .26, .88);
  }
  // Gateline end barriers tying pods to side furniture, never crossing centre.
  for (const [a, b] of [[-13.6, -4.9], [-2.95, -2.55], [2.55, 2.95], [4.9, 13.6]]) {
    const cx = (a + b) / 2, len = b - a;
    if (len <= .1) continue;
    k.ibox('metal', 0x565f66, cx, .82, -5.7, len, .08, .08);
    k.ibox('metal', 0x565f66, cx, .45, -5.7, len, .06, .06);
    for (let x = a + .3; x < b; x += 1.1) k.icyl('metal', 0x565f66, x, .55, -5.7, .04, 1.1);
    api.solid(cx, -5.7, len / 2, .08);
  }
  k.sign(shopFasciaTexture('TICKETS', 'Oyster · Contactless · Paper', '#13294b'), -3.9, 2.0, -4.78, 2.6, .62, 0);
  k.sign(shopFasciaTexture('GATELINE', 'Touch in · Touch out', '#13294b'), 3.9, 2.0, -4.78, 2.6, .62, 0);

  // Self-service ticket machines against both side walls.
  for (const side of [-1, 1]) {
    const mx = side * 13.35;
    for (const ms of [-9.6, -8.0]) {
      k.ibox('satin', 0x39424b, mx, .85, ms, .62, 1.7, .78);
      k.ibox('gloss', 0x16242e, mx - side * .02, 1.32, ms, .5, .5, .05);
      k.ibox('glow', 0x8fd0ff, mx - side * .04, 1.34, ms + .02, .36, .3, .03);
      k.ibox('metal', 0x9aa4ac, mx - side * .2, .95, ms + .3, .12, .1, .2);
      api.solid(mx, ms, .34, .42);
    }
  }

  // Staffed glass booth (east rear).
  k.ibox('satin', 0x2c3a42, 10.6, .5, -12, 4.2, 1.0, 3.0);
  k.ibox('gloss', 0x9fc2d0, 10.6, 1.85, -12, 4.0, 1.7, 2.8);
  k.ibox('metal', 0x39424a, 10.6, 2.75, -12, 4.2, .14, 3.0);
  for (const bx of [8.6, 12.6]) k.ibox('metal', 0x39424a, bx, 1.85, -12, .1, 1.8, 2.9);
  k.ibox('satin', 0xd8cbb0, 10.6, 1.02, -10.55, 4.0, .08, .5);
  k.sign(shopFasciaTexture('TICKETS & INFORMATION', 'Staffed booth', '#1f4d6b'), 10.6, 2.98, -10.3, 3.6, .62, PI);
  api.solid(10.6, -12, 2.1, 1.5);

  // Coffee / news kiosk (west rear).
  k.ibox('satin', 0x5a3d2c, -10.8, .5, -12.4, 4.2, 1.0, 2.4);
  k.ibox('satin', 0x8a5a34, -10.8, 1.04, -12.4, 4.3, .1, 2.5);
  k.ibox('gloss', 0x2a2018, -10.8, 1.7, -13.5, 4.0, 1.2, .1);
  for (let i = 0; i < 6; i++) k.ibox('satin', [0xc94f4f, 0x3f6ea8, 0xe0c14e, 0x4f8a5b][i % 4], -12.4 + i * .62, 1.5, -13.42, .4, .5, .06);
  k.sign(shopFasciaTexture('COFFEE & NEWS', 'Espresso · Pastries · Papers', '#5a3020'), -10.8, 2.5, -11.02, 3.8, .66, PI);
  api.solid(-10.8, -12.4, 2.15, 1.25);

  // Hanging double-sided departures board over the exit lane, readable from
  // the landing and the gateline.
  const depTex = departuresTexture();
  k.ibox('metal', 0x141a20, 0, 3.75, -4.7, 7.2, 2.05, .16);
  // -s face (toward landing/gates) uses ry=0; +s face uses ry=PI.
  k.sign(depTex, 0, 3.75, -4.79, 7.0, 1.97, 0);
  k.sign(depTex, 0, 3.75, -4.61, 7.0, 1.97, PI);
  for (const rx of [-3.2, 3.2]) k.irod('metal', 0x3a4248, rx, 5.35, -4.7, rx, 4.8, -4.7, .03);

  // Step-free works hoarding in the south-east forecourt corner (fenced).
  k.ibox('satin', 0x0b2a8f, -8.4, 1.25, 1.4, 3.6, 2.5, .16);
  k.sign(hoardingTexture(), -8.4, 1.35, 1.5, 3.5, 1.02, 0);
  api.solid(-8.4, 1.4, 1.8, .1);
  for (const px of [-10.3, -6.5]) {
    k.icyl('metal', 0x8b949c, px, 1.3, 1.4, .06, 2.6);
    api.solid(px, 1.4, .08, .08);
  }
  // Return fence panel running back toward the station wall.
  k.ibox('satin', 0x0b2a8f, -10.2, 1.0, .1, .14, 2.0, 2.6);
  for (const pz of [-1.1, 1.3]) k.icyl('metal', 0x8b949c, -10.2, 1.0, pz, .05, 2.0);
  api.solid(-10.2, .1, .08, 1.3);

  // Warm hall lighting: two rows of luminous strips, three real point lights.
  for (const lz of [-11.6, -5.2]) for (const lx of [-8.5, 0, 8.5]) {
    k.ibox('glow', 0xfff0d2, lx, 5.2, lz, 1.5, .06, .32);
  }
  for (const lx of [-8, 0, 8]) k.lamp(0xffe6bd, 16, 16, lx, 4.8, -8.4);

  // ===========================================================================
  // ZONE 2 — COLLEGE ROAD, BUS STATION & EAST FORECOURT  (s -2..32)
  // ===========================================================================

  // ---- Harrow Bus Station canopy (roof zone registered below) --------------
  // Cantilevered steel-and-glass island canopy: steel perimeter frame,
  // transparent glass infill and a visible purlin grid underneath.
  k.box(glassRoofMat, -28, 4.74, 18, 27.8, .05, 15.8);
  k.ibox('metal', 0x46525b, -28, 4.72, 9.95, 28.4, .36, .26);
  k.ibox('metal', 0x46525b, -28, 4.72, 26.05, 28.4, .36, .26);
  k.ibox('metal', 0x46525b, -42.05, 4.72, 18, .26, .36, 16.4);
  k.ibox('metal', 0x46525b, -13.95, 4.72, 18, .26, .36, 16.4);
  // Red fascia boards on the two long edges.
  k.ibox('satin', 0xc8102e, -28, 4.42, 9.82, 28.2, .42, .1);
  k.ibox('satin', 0xc8102e, -28, 4.42, 26.18, 28.2, .42, .1);
  for (let x = -41; x <= -15; x += 2.2) k.ibox('metal', 0x5a666e, x, 4.55, 18, .1, .16, 15.8);
  for (let s = 11; s <= 25; s += 2.3) k.ibox('metal', 0x5a666e, -28, 4.57, s, 27.6, .14, .1);
  // Canopy columns kept clear of the s=18 passenger aisle and the pin.
  for (const [cx, cs] of [[-40.4, 11.6], [-40.4, 24.4], [-15.7, 11.6], [-15.7, 24.4]]) {
    k.icyl('metal', 0x6b767e, cx, 2.3, cs, .16, 4.6);
    k.icyl('metal', 0x4a545b, cx, .12, cs, .26, .24);
    api.solid(cx, cs, .22, .22);
  }
  // Hanging stand flags A-D (no floor collision).
  const flags = [
    ['A', ['182', 'BRENT CROSS'], 11.4],
    ['B', ['140', 'HEATHROW'], 15.9],
    ['C', ['H18', 'H19'], 20.4],
    ['D', ['258'], 24.9]
  ];
  for (const [letter, routes, fs] of flags) {
    const flagTex = standFlagTexture(letter, routes);
    // West face reads from the bus aisle, east face from the forecourt.
    k.sign(flagTex, -16.66, 3.55, fs, 1.25, 1.75, -PI / 2);
    k.sign(flagTex, -16.54, 3.55, fs, 1.25, 1.75, PI / 2);
    k.irod('metal', 0x4a545b, -16.6, 4.6, fs, -16.6, 4.42, fs, .025);
  }
  // Countdown totem at the apron entry (east edge), clear of the s=18 aisle.
  k.ibox('metal', 0x20282e, -12.9, 1.5, 20.7, .9, 3.0, .5);
  k.sign(countdownTexture(), -12.9, 1.7, 20.42, .82, 1.12, 0);
  k.icyl('metal', 0x39424a, -12.9, .1, 20.7, .34, .2);
  api.solid(-12.9, 20.7, .42, .3);
  // Bus station name board on the canopy east fascia.
  k.sign(shopFasciaTexture('HARROW BUS STATION', 'Stands A–D  ·  Countdown', '#c8102e'), -14.2, 4.0, 18, 5.2, .8, -PI / 2);

  // Two parked double-deckers, footprints well clear of pin (-24,18). Their
  // east-facing fronts sit down the aisle the pin's yaw looks along.
  for (const [bx, bs, route, dest] of [
    [-25, 12, '182', 'Brent Cross'],
    [-25, 24, '140', 'Heathrow Central']
  ]) {
    const bus = buildBus(route, dest);
    bus.rotation.y = -PI / 2; // west stand: length along X, front toward +X
    bus.position.set(bx, .04, -bs);
    k.group.add(bus);
    api.solid(bx, bs, 5.7, 1.43);
  }
  // Passenger bench at the quiet west end of the island.
  bench(-38, 18, PI / 2);
  // Litter bin.
  k.icyl('metal', 0x3a4448, -34.5, .45, 18, .28, .9);
  api.solid(-34.5, 18, .3, .3);

  // ---- East forecourt: taxi rank, heritage street furniture ---------------
  // Black cab rank parallel to College Road's south kerb.
  for (const tx of [12, 16.4, 20.8]) cab(tx, 16.6, PI / 2);
  k.icyl('metal', 0x2b2f33, 8.4, 1.5, 15.4, .07, 3);
  k.sign(taxiTexture(), 8.4, 2.7, 15.4, 1.5, .8, PI);
  api.solid(8.4, 15.4, .1, .1);

  // Heritage red K6 telephone box.
  const k6x = 8.7, k6s = 24.4;
  k.ibox('satin', 0xb3202a, k6x, 1.35, k6s, .95, 2.7, .95);
  k.ibox('gloss', 0x243844, k6x, 1.4, k6s + .49, .66, 1.7, .04);
  k.ibox('gloss', 0x243844, k6x, 1.4, k6s - .49, .66, 1.7, .04);
  k.ibox('gloss', 0x243844, k6x + .49, 1.4, k6s, .04, 1.7, .66);
  k.ibox('satin', 0x8e1820, k6x, 2.78, k6s, 1.02, .18, 1.02);
  k.icone('satin', 0xb3202a, k6x, 2.98, k6s, .62, .34);
  // TELEPHONE plates on the west (toward the path) and north faces.
  k.sign(telephoneTexture(), k6x - .5, 2.42, k6s, .62, .28, -PI / 2);
  k.sign(telephoneTexture(), k6x, 2.42, k6s - .5, .62, .28, 0);
  api.solid(k6x, k6s, .5, .5);

  // Royal Mail Type K pillar box.
  const px = 11.0, ps = 21.6;
  k.icyl('satin', 0xb3202a, px, .75, ps, .34, 1.5);
  k.icone('satin', 0x9c1b24, px, 1.62, ps, .36, .3);
  // Slot and POST plate face north toward the forecourt path.
  k.ibox('gloss', 0x1c1c1c, px, 1.18, ps - .33, .34, .1, .04);
  k.sign(shopFasciaTexture('POST', 'Royal Mail', '#9c1b24'), px, 1.42, ps - .36, .42, .24, 0);
  api.solid(px, ps, .36, .36);

  // Forecourt lamps and a bench, all clear of pin (6,22).
  lampStandard(7.5, 4.2, 5.2);
  lampStandard(24, 4.2, 5.2);
  lampStandard(7.5, 29, 5.2);
  lampStandard(24, 29, 5.2);
  bench(15.5, 27.5, 0);

  // ---- 1930s-1980s east College Road commercial wall (no post-2019 towers)
  // Main mass x 29..46, frontage at x ~26, s 4..30, 3-4 storeys.
  k.box(redBrick, 37.5, 6.5, 17, 17, 13, 26);
  k.box(stoneMat, 28.9, 6.5, 17, .6, 13, 26);
  api.solid(36, 17, 10, 13); // x 26..46, s 4..30
  // Ground-floor shopfronts facing west (-X).
  const crTrades = [
    ['NEWSAGENT', 'Papers · Magazines', '#274060'],
    ['CAFÉ', 'Coffee · Snacks', '#5a3020'],
    ['ESTATE AGENTS', 'Sales · Lettings', '#2f4a3a']
  ];
  for (let i = 0; i < 3; i++) {
    const cs = 8.5 + i * 8.5;
    k.ibox('gloss', 0x223340, 28.55, 1.5, cs, .1, 2.6, 7.4);
    k.ibox('satin', 0xd8cbb0, 28.5, .35, cs, .16, .7, 7.6);
    k.sign(shopFasciaTexture(crTrades[i][0], crTrades[i][1], crTrades[i][2]), 28.42, 3.2, cs, 7.2, .8, -PI / 2);
    for (const dz of [-2.4, 0, 2.4]) k.ibox('metal', 0x8a7a55, 28.48, 1.5, cs + dz, .12, 2.6, .08);
  }
  // Upper-floor sash windows.
  for (const wy of [5.2, 8.2, 11.0]) for (let s = 6.5; s <= 28; s += 3.4) {
    k.ibox('gloss', 0x2c4250, 28.52, wy, s, .1, 1.7, 1.7);
    k.ibox('satin', 0xe4dcc8, 28.46, wy - .95, s, .16, .12, 1.9);
    k.ibox('satin', 0xe4dcc8, 28.46, wy + .95, s, .16, .12, 1.9);
  }
  // Cornice and parapet.
  k.ibox('satin', 0xd8cbb0, 28.7, 12.9, 17, .9, .35, 26.4);
  k.ibox('matte', 0x8a3f2e, 37.5, 13.2, 17, 17.2, .5, 26.2);

  // ---- Distant Harrow Hill wooded ridge + St Mary's spire (non-walkable) --
  // Sunken tracks behind the rear wall.
  k.ibox('matte', 0x6b5d4f, 0, -1.1, -15.7, 32, 2.2, .5); // retaining wall
  k.ibox('matte', 0x33363a, 0, -2.3, -24, 60, .4, 20);
  for (const tz of [-19, -23, -27]) {
    k.ibox('metal', 0x7c8288, 0, -1.95, tz, 56, .12, .12);
    for (let x = -27; x <= 27; x += 1.4) k.ibox('matte', 0x4a4038, x, -2.12, tz, .22, .1, 1.5);
  }
  // A waiting Chiltern-style train in the cutting (visual only).
  k.ibox('satin', 0xdfe3e6, 6, -1.0, -23, 22, 2.4, 2.6);
  k.ibox('gloss', 0x2a3a44, 6, -.5, -21.66, 21, .9, .08);
  k.ibox('satin', 0x1b5fa8, 6, -1.7, -21.6, 22, .5, .1);
  // Wooded ridge: low rolling masses topped with many conifers.
  k.iball('matte', 0x46603c, -20, 1.4, -47, 52, 6, 16);
  k.iball('matte', 0x517044, 12, 1.8, -51, 56, 7, 18);
  k.iball('matte', 0x3c5534, 36, 1.3, -45, 32, 5.5, 14);
  for (let i = 0; i < 46; i++) {
    const tx = -46 + (i * 2.17) % 92;
    const ts = -39 - ((i * 3.91) % 16);
    const h = 5.5 + (i % 5) * 1.1;
    k.icone('matte', i % 2 ? 0x3f5c38 : 0x4c6b41, tx, h / 2 + .6, ts, 1.3 + (i % 3) * .35, h);
  }
  // St Mary's Church tower + slender lead spire on the skyline.
  k.ibox('matte', 0x8d8578, 16, 6, -52, 4.4, 12, 4.4);
  k.ibox('gloss', 0x2c3338, 16, 9.5, -49.7, 1.1, 2.2, .1);
  k.icone('metal', 0x5a6068, 16, 15.5, -52, 2.5, 8);
  k.irod('metal', 0x444a50, 16, 19.4, -52, 16, 21.2, -52, .06);

  // ===========================================================================
  // ZONE 3 — ST ANNS ROAD PEDESTRIAN PRECINCT  (s 32..76)
  // ===========================================================================
  // Street name at the College Road / St Anns junction.
  k.icyl('metal', 0x2c3338, -11.2, 1.5, 33.5, .07, 3);
  k.sign(streetNameTexture('ST ANNS ROAD', 'Pedestrian precinct'), -11.2, 2.7, 33.5, 3.2, .9, PI / 2);

  // Plane trees in brick planters, kept outside the x -3..3 central spine.
  planeTree(-9.2, 38, 1.05);
  planeTree(9.4, 42, 1.0);
  planeTree(-9.2, 53, 1.1);
  planeTree(9.4, 61, 1.05);
  planeTree(-9.2, 68, 1.0);
  planeTree(9.4, 70, .95);

  // Benches and dark-steel lamp standards.
  bench(-10.2, 44, PI / 2);
  bench(10.2, 50, -PI / 2);
  bench(-10.2, 62, PI / 2);
  bench(10.2, 66, -PI / 2);
  for (const [lx, ls] of [[-10.6, 36], [10.6, 38], [-10.6, 58], [10.6, 58], [-10.6, 72], [10.6, 73]]) {
    lampStandard(lx, ls, 4.4);
  }

  // Offset octagonal flower / news kiosk at (-5.5, 46).
  const kx = -5.6, ks = 46;
  k.icyl('satin', 0x2f5d3a, kx, 1.25, ks, 1.85, 2.5, 0, PI / 8);
  k.icyl('satin', 0x244a2e, kx, 2.62, ks, 1.95, .24, 0, PI / 8);
  k.icone('satin', 0x3a7048, kx, 3.05, ks, 2.0, .8, 0, PI / 8);
  k.icyl('metal', 0x2c3338, kx, 3.5, ks, .12, .5);
  k.ibox('glow', 0xfff0c8, kx, 3.72, ks, .5, .12, .5);
  // Kiosk serving hatch + artwork facing the central path (+X side). The
  // octagonal body radius is 1.85, so these sit just proud of its east face.
  const kioskTex = kioskTexture();
  k.ibox('gloss', 0x1d2b22, kx + 1.82, 1.5, ks, .08, 1.1, 2.2);
  k.sign(kioskTex, kx + 1.98, 2.4, ks, 1.9, .95, PI / 2);
  // Second fascia on the north face toward the College Road junction.
  k.sign(kioskTex, kx, 2.42, ks - 1.92, 1.9, .95, 0);
  k.ibox('satin', 0xc9b48e, kx + 1.75, .92, ks, .4, .1, 2.3);
  api.solid(kx, ks, 1.7, 1.7);

  // ---- Katie's Statue (4.2, 56): bronze skipping girl on granite plinth ---
  const sx = 4.2, ss = 56;
  k.ibox('matte', 0x77716a, sx, .18, ss, 1.9, .36, 1.9);
  k.ibox('matte', 0x6a655e, sx, .62, ss, 1.5, .52, 1.5);
  k.ibox('satin', 0x8a847a, sx, .92, ss, 1.62, .1, 1.62);
  api.solid(sx, ss, .8, .8);
  // Plaque on the west face toward the path.
  k.sign(plaqueTexture(), sx - .82, .62, ss, 1.1, .64, -PI / 2);
  // Bronze figure (stylised), facing west (-X) so the rope reads from the path.
  const bronze = 0x9a7438;
  // Legs.
  k.irod('metal', bronze, sx - .12, .97, ss, sx - .16, 1.55, ss + .05, .07);
  k.irod('metal', bronze, sx + .12, .97, ss, sx + .18, 1.55, ss - .06, .07);
  // Skirt / torso.
  k.icone('metal', bronze, sx, 1.72, ss, .3, .5);
  k.ibox('metal', bronze, sx, 2.05, ss, .42, .5, .26);
  // Head + hair bun.
  k.iball('metal', bronze, sx, 2.48, ss, .3, .34, .3);
  k.iball('metal', 0x7c5c2a, sx + .02, 2.62, ss - .12, .2, .2, .2);
  // Arms raised/out to hold the rope.
  k.irod('metal', bronze, sx - .2, 2.2, ss, sx - .55, 2.42, ss, .055);
  k.irod('metal', bronze, sx + .2, 2.2, ss, sx + .55, 2.42, ss, .055);
  k.iball('metal', bronze, sx - .57, 2.43, ss, .12, .12, .12);
  k.iball('metal', bronze, sx + .57, 2.43, ss, .12, .12, .12);
  // Arched skipping rope in the x-y plane at s = 56, from hand to hand over head.
  const ropePts = [];
  for (let i = 0; i <= 18; i++) {
    const t = i / 18;
    const rx = sx - .57 + 1.14 * t;
    // Parabolic arch peaking above the head.
    const ry = 2.43 + Math.sin(t * PI) * 1.35;
    ropePts.push([rx, ry, ss]);
  }
  for (let i = 0; i < ropePts.length - 1; i++) {
    const a = ropePts[i], b = ropePts[i + 1];
    k.irod('metal', 0x6e5226, a[0], a[1], a[2], b[0], b[1], b[2], .028);
  }

  // ---- Victorian / Edwardian retail parades both sides (s 34..74) --------
  const trades = [
    ['PAGE & SONS', 'Booksellers', '#3a2c20', 0x8a5a34],
    ['GOLDEN CRUST', 'Bakery', '#7a4a1e', 0xc98a3e],
    ['SINGH & CO', 'Pharmacy', '#1f5a44', 0x3f8a66],
    ['MENSWEAR', 'Tailors · Alterations', '#2c3a5a', 0x4a5a8a],
    ['VISION OPTICIANS', 'Eye tests · Frames', '#243a4a', 0x4a7a9a],
    ['THE CORNER CAFÉ', 'Tea · Coffee · Lunch', '#5a2f28', 0xa85a44]
  ];

  function parade(side) {
    const frontX = side * 12;          // street face
    const massCx = side * 25;          // block centre
    const signRy = side < 0 ? PI / 2 : -PI / 2;
    // Main 2-3 storey mass x 12..38 (or -38..-12), s 34..74.
    k.box(redBrick, massCx, 4.6, 54, 26, 9.2, 40);
    // Stone ground-floor base and cornice.
    k.box(stoneMat, frontX + side * .1, 1.7, 54, .5, 3.4, 40);
    k.ibox('satin', 0xd8cbb0, frontX - side * .05, 3.5, 54, .5, .28, 40.2);
    k.ibox('satin', 0xd8cbb0, frontX - side * .05, 9.1, 54, .6, .34, 40.4);
    // Collision for the whole parade block.
    api.solid(massCx, 54, 13, 20);

    const bay = 40 / trades.length;
    trades.forEach((tr, i) => {
      const cs = 34 + bay * (i + .5);
      const [name, trade, bg, goods] = tr;
      // Recessed display window + door.
      k.ibox('gloss', 0x20323c, frontX - side * .12, 1.55, cs, .12, 2.5, bay - .5);
      k.ibox('satin', 0x2a2118, frontX - side * .2, .32, cs, .2, .64, bay - .5);
      // Window mullions.
      for (const dz of [-bay * .28, 0, bay * .28]) {
        k.ibox('metal', 0x8a7a55, frontX - side * .2, 1.55, cs + dz, .1, 2.5, .08);
      }
      // Door at one edge of the bay.
      k.ibox('gloss', 0x2c4250, frontX - side * .22, 1.25, cs + bay * .36, .1, 2.3, .8);
      k.ibox('metal', 0xc7a24b, frontX - side * .28, 1.2, cs + bay * .36, .06, .1, .06);
      // Merchandise shelves + goods inside the window.
      for (const sy of [.85, 1.55, 2.2]) {
        k.ibox('metal', 0x7a6a48, frontX - side * .5, sy, cs, .3, .05, bay - .9);
        for (let n = 0; n < 7; n++) {
          const gz = cs - (bay - 1.4) / 2 + n * ((bay - 1.4) / 6);
          const hh = .22 + ((n + i) % 4) * .12;
          k.ibox('satin', goods, frontX - side * .42, sy + hh / 2 + .03, gz, .22, hh, .3);
        }
      }
      // Fascia sign.
      k.sign(shopFasciaTexture(name, trade, bg), frontX - side * .32, 3.05, cs, bay - .35, .78, signRy);
      // Upper sash windows (two floors).
      for (const wy of [5.0, 7.4]) {
        k.ibox('gloss', 0x2c4250, frontX - side * .12, wy, cs, .1, 1.7, 1.5);
        k.ibox('satin', 0xe6ddc8, frontX - side * .2, wy - .9, cs, .14, .12, 1.7);
        k.ibox('satin', 0xe6ddc8, frontX - side * .2, wy + .9, cs, .14, .12, 1.7);
        k.ibox('satin', 0xe6ddc8, frontX - side * .2, wy, cs, .14, 1.7, .08);
      }
    });
    // Chimney stacks along the roof.
    for (const cs of [40, 52, 64, 72]) {
      k.ibox('matte', 0x7e3527, massCx, 9.9, cs, 1.1, 1.6, 1.1);
      k.ibox('satin', 0xd8cbb0, massCx, 10.75, cs, 1.3, .2, 1.3);
    }
  }
  parade(-1);
  parade(1);

  // ===========================================================================
  // ZONE 4 — ST ANNS SHOPPING CENTRE ROTUNDA + ATRIUM  (s 76..108, h 8.5)
  // ===========================================================================
  const AH = 8.5;
  // North portal wall with 7 m central opening; side + rear walls.
  wallS(76, -24, 24, AH, atriumBrick, 0, 7);
  wallX(-24, 76, 108, AH, atriumBrick);
  wallX(24, 76, 108, AH, atriumBrick);
  wallS(108, -24, 24, AH, atriumBrick);

  // Stepped brick-and-glass portal piers framing the 7 m opening.
  for (const side of [-1, 1]) {
    const px = side * 4.5;
    k.ibox('matte', 0x8a4632, px, 2.6, 76, 1.5, 5.2, 1.2);
    k.ibox('satin', 0xd8cbb0, px, .3, 76, 1.75, .6, 1.4);
    k.ibox('gloss', 0x2c4654, px, 2.7, 75.36, .72, 2.7, .08);
    k.ibox('satin', 0xc9a24b, px, 5.25, 76, 1.7, .22, 1.4);
    // Stepped set-backs climbing above the fascia line.
    k.ibox('matte', 0x9c5038, px, 5.85, 76, 1.2, 1.0, 1.1);
    k.ibox('matte', 0xa85a40, px, 6.5, 76, .9, .8, .95);
  }
  // Stone entablature over the glazed entrance (visual only; no collision
  // across the doorway).
  k.ibox('satin', 0xd8cbb0, 0, 3.45, 76, 7.4, .5, .7);
  k.ibox('gloss', 0x2c4654, 0, 2.55, 75.96, 6.6, 1.3, .08);
  for (let mx = -2.7; mx <= 2.7; mx += 1.35) k.ibox('metal', 0x8a7a55, mx, 2.55, 75.9, .07, 1.3, .1);
  // Two-sided centre fascia.
  const centreTex = centreFasciaTexture();
  k.sign(centreTex, 0, 4.95, 75.58, 8.6, 2.0, 0);
  k.sign(centreTex, 0, 4.95, 76.42, 8.6, 2.0, PI);
  // Octagonal glazed medallion high on the portal (axis along s).
  k.icyl('gloss', 0x2c4654, 0, 7.15, 75.72, 1.02, .12, PI / 2);
  k.iring('metal', 0xc9a24b, 0, 7.15, 75.64, 1.08, 1, 0);
  k.irod('metal', 0xc9a24b, -.9, 7.15, 75.6, .9, 7.15, 75.6, .03);
  k.irod('metal', 0xc9a24b, 0, 6.25, 75.6, 0, 8.05, 75.6, .03);

  // Perimeter ring beam + flat soffit over the side shop zones.
  k.ibox('metal', 0x5a4a38, 0, 8.35, 76, 48, .3, .4);
  k.ibox('metal', 0x5a4a38, 0, 8.35, 108, 48, .3, .4);
  k.ibox('satin', 0xe7ddc8, -18.5, 8.3, 92, 11, .18, 32);
  k.ibox('satin', 0xe7ddc8, 18.5, 8.3, 92, 11, .18, 32);
  for (const side of [-1, 1]) for (let s = 80; s < 108; s += 4) {
    k.ibox('glow', 0xffe9c4, side * 18.5, 8.18, s, 6, .05, .3);
  }
  // Stepped brick gables closing the triangle above both end walls.
  for (const gs of [76, 108]) {
    k.ibox('matte', 0x9c5038, 0, 8.82, gs, 19, .64, .5);
    k.ibox('matte', 0xa85a40, 0, 9.4, gs, 9.5, .56, .5);
  }

  // Pitched glazed skylight over the central hall (x -13..13, ridge y 9.8).
  const eaveY = 8.4, ridgeY = 9.9, halfSpan = 13;
  const rise = ridgeY - eaveY;
  const slopeLen = Math.hypot(halfSpan, rise);
  const alpha = Math.atan2(rise, halfSpan);
  for (const side of [-1, 1]) {
    const geo = new THREE.BoxGeometry(slopeLen, .06, 28);
    const pane = new THREE.Mesh(geo, glassRoofMat);
    pane.position.set(side * halfSpan / 2, (eaveY + ridgeY) / 2, -92);
    pane.rotation.z = side < 0 ? alpha : -alpha;
    k.group.add(pane);
  }
  // Steel ribs + purlins.
  for (let s = 78; s <= 106; s += 4) {
    k.irod('metal', 0x4a545b, -13, eaveY, s, 0, ridgeY, s, .09);
    k.irod('metal', 0x4a545b, 0, ridgeY, s, 13, eaveY, s, .09);
  }
  k.irod('metal', 0x39424a, 0, ridgeY, 78, 0, ridgeY, 106, .12);
  k.irod('metal', 0x39424a, -13, eaveY, 78, -13, eaveY, 106, .1);
  k.irod('metal', 0x39424a, 13, eaveY, 78, 13, eaveY, 106, .1);
  for (const side of [-1, 1]) {
    const mx = side * 6.5, my = (eaveY + ridgeY) / 2;
    k.irod('metal', 0x5a666e, mx, my, 78, mx, my, 106, .06);
  }
  // Warm pendant lights along the ridge.
  for (const ls of [82, 90, 98, 104]) {
    k.irod('metal', 0x39424a, 0, ridgeY - .1, ls, 0, 8.0, ls, .02);
    k.iball('glow', 0xffe2ac, 0, 7.85, ls, .5, .55, .5);
    k.lamp(0xffd9a0, 16, 17, 0, 7.6, ls);
  }

  // Directory monolith offset at (-4.8, 84).
  k.ibox('metal', 0x142028, -4.8, 1.25, 84, 1.25, 2.5, .5);
  k.ibox('satin', 0xc9a24b, -4.8, .08, 84, 1.5, .16, .7);
  const dirTex = directoryTexture();
  // -s face greets visitors entering from St Anns Road; +s face serves the hall.
  k.sign(dirTex, -4.8, 1.35, 83.72, 1.12, 2.24, 0);
  k.sign(dirTex, -4.8, 1.35, 84.28, 1.12, 2.24, PI);
  api.solid(-4.8, 84, .62, .28);

  // Planters.
  plant(k, -15, 83, 1.5);
  plant(k, 15, 83, 1.5);
  plant(k, -15, 100, 1.4);
  plant(k, 15, 100, 1.4);

  // Café servery + seating pod around (8, 90).
  k.ibox('satin', 0x27403a, 8.6, .55, 93.2, 4.6, 1.1, 1.3);
  k.ibox('satin', 0xd8b36a, 8.6, 1.13, 93.2, 4.7, .1, 1.4);
  k.ibox('glow', 0xffe6b8, 8.6, 1.0, 92.5, 4.3, .05, .08);
  k.sign(cafeTexture(), 8.6, 2.5, 92.5, 3.6, 1.0, 0);
  api.solid(8.6, 93.2, 2.35, .7);
  // Back-bar shelving against the east shop block.
  k.ibox('satin', 0x3a2c20, 12.6, 1.4, 93.2, .5, 2.6, 3.4);
  for (const sy of [.8, 1.5, 2.2]) k.ibox('satin', 0xc9a24b, 12.3, sy, 93.2, .12, .05, 3.2);
  for (const [tx, ts] of [[6.9, 89.4], [10.4, 89.6]]) {
    roundTable(k, tx, ts, .55, .74, 0xc9a24b);
    stool(k, tx - .8, ts, 0x325148);
    stool(k, tx + .8, ts, 0x325148);
    stool(k, tx, ts + .8, 0x325148);
  }

  // Lit display shopfronts along east, west and south walls.
  function atriumShops(side) {
    const fx = side * 20.4;                 // display front plane
    const signRy = side < 0 ? PI / 2 : -PI / 2;
    const names = [
      ['FASHION', 'New season', '#3a2c4a'],
      ['BEAUTY', 'Cosmetics', '#6a2f4a'],
      ['HOME', 'Gifts & interiors', '#2f4a44'],
      ['JEWELLERY', 'Watches & gifts', '#5a4a1e']
    ];
    const start = 80, end = 104, bay = (end - start) / names.length;
    // Continuous display plinth / shop block collision.
    api.solid(side * 22.2, 92, 1.8, 14);
    names.forEach((n, i) => {
      const cs = start + bay * (i + .5);
      // Low front stall and an open metal shopfront frame. The merchandise
      // sits near the front against a dark lit backing so it reads from the
      // atrium (opaque glass would hide the shelves).
      k.ibox('satin', 0xd8cbb0, side * 20.5, .32, cs, .5, .64, bay - .3);
      for (const dz of [-(bay - .2) / 2, (bay - .2) / 2])
        k.ibox('metal', 0x8a7a55, side * 20.42, 1.7, cs + dz, .1, 2.9, .1);
      k.ibox('metal', 0x8a7a55, side * 20.42, 3.05, cs, .1, .12, bay - .2);
      k.sign(shopFasciaTexture(n[0], n[1], n[2]), fx - side * .12, 3.5, cs, bay - .4, .7, signRy);
      // Dark interior backing + warm lit panel at the rear.
      k.ibox('matte', 0x1c262c, side * 23.35, 1.7, cs, .12, 3.0, bay - .3);
      k.ibox('glow', 0xffe6bd, side * 23.2, 2.3, cs, .06, 1.9, bay - .7);
      // Shelves + merchandise near the shopfront.
      for (const sy of [.95, 1.6, 2.25]) {
        k.ibox('metal', 0x8a7a55, side * 21.25, sy, cs, .55, .05, bay - .8);
        for (let j = 0; j < 5; j++) {
          const gz = cs - (bay - 1.2) / 2 + j * ((bay - 1.2) / 4);
          k.ibox('satin', [0xc94f6a, 0x4f7ac9, 0xe0c14e, 0x4fae7a][(i + j) % 4],
            side * 21.15, sy + .2, gz, .3, .34, .28);
        }
      }
    });
  }
  atriumShops(-1);
  atriumShops(1);

  // South-wall shops (face -s toward the hall).
  const southNames = [
    ['FOOD HALL', 'Treats to go', '#5a3a1e'],
    ['BOOKS & CARDS', 'Bestsellers', '#2c3a5a'],
    ['PHARMACY', 'NHS services', '#1f5a44']
  ];
  api.solid(0, 105.4, 20, 2.6);
  southNames.forEach((n, i) => {
    const cx = -13.4 + i * 13.4;
    // Low front counter + open metal frame (merchandise is forward of the
    // dark lit backing so the displays read from the atrium).
    k.ibox('satin', 0xd8cbb0, cx, .32, 103.0, 12.6, .64, .5);
    for (const dx of [-6.2, 6.2]) k.ibox('metal', 0x8a7a55, cx + dx, 1.7, 102.9, .1, 2.9, .1);
    k.ibox('metal', 0x8a7a55, cx, 3.05, 102.9, 12.5, .12, .1);
    k.sign(shopFasciaTexture(n[0], n[1], n[2]), cx, 3.5, 102.72, 11.6, .72, 0);
    // Dark rear backing + warm lit panel.
    k.ibox('matte', 0x1c262c, cx, 1.7, 107.0, 12.6, 3.0, .12);
    k.ibox('glow', 0xffe6bd, cx, 2.3, 106.85, 11.8, 1.9, .06);
    // Shelves + goods near the shopfront.
    for (const sy of [.95, 1.6, 2.25]) {
      k.ibox('metal', 0x8a7a55, cx, sy, 103.7, 11.4, .05, .55);
      for (let j = 0; j < 8; j++) {
        const gx = cx - 5 + j * 1.4;
        k.ibox('satin', [0xc94f6a, 0x4f7ac9, 0xe0c14e][(i + j) % 3], gx, sy + .2, 103.6, .34, .34, .3);
      }
    }
  });

  // A pair of atrium benches kept to the west side, clear of the central loop.
  bench(-11, 92, PI / 2);
  bench(-11, 98, PI / 2);

  // ---- Rain / audio cover zones (exact contract from the spec) ------------
  api.roof(-14, 14, -15, -2, 'station');
  api.roof(-42, -14, 10, 26, 'station');
  api.roof(-24, 24, 76, 108, 'hall');
}
