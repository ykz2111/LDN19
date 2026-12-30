import { canvasTexture, fitText, drawRoundel } from './interiorKit.js';

// Original late-2019 London Underground vertical poster campaigns, cross-track
// digital billboards, carriage coving car-cards, Poems on the Underground,
// licensed busking pitch mats, and free commuter paper stands.
export const TUBE_CAMPAIGNS = [
  { top: 'WEST END THEATRE', main: 'MIDNIGHT AT THE LYCEUM', foot: 'NIGHTLY 19:30  •  COVENT GARDEN', bg: '#2c1020', ink: '#f8df9c', accent: '#c9384a', motif: 'curtain' },
  { top: 'LIVE AT THE O₂', main: 'PENINSULA NIGHTS', foot: 'NORTH GREENWICH  •  JUBILEE LINE', bg: '#0b1838', ink: '#f0f8ff', accent: '#28c6e8', motif: 'dome' },
  { top: 'TATE MODERN', main: 'LIGHT & CONCRETE', foot: 'SOUTHWARK  •  FREE ENTRY', bg: '#ebe5d8', ink: '#181e26', accent: '#d15035', motif: 'blocks' },
  { top: 'BOROUGH MARKET', main: 'AUTUMN HARVEST', foot: 'LONDON BRIDGE  •  WED–SAT', bg: '#1e3528', ink: '#f5e7c9', accent: '#e59a3c', motif: 'arch' },
  { top: 'WEMBLEY STADIUM', main: 'UNDER THE ARCH', foot: 'WEMBLEY PARK  •  STEP-FREE ACCESS', bg: '#132744', ink: '#ffffff', accent: '#e03344', motif: 'archGlow' },
  { top: 'CANARY WHARF ARTS', main: 'WINTER LIGHTS', foot: 'REUTERS PLAZA  •  DUSK TILL 22:00', bg: '#102230', ink: '#ffe5a6', accent: '#42b8c9', motif: 'rings' },
  { top: 'AMBIKA P3  ·  NW1', main: 'BUILT FOR LONDON', foot: 'BAKER STREET  •  35 MARYLEBONE RD', bg: '#38303b', ink: '#f4ece1', accent: '#e6a64c', motif: 'rays' },
  { top: 'FIRST TRAIN ROASTERS', main: 'ZONE 1 ESPRESSO', foot: 'BAKER STREET  •  LONDON BRIDGE', bg: '#2e1e17', ink: '#f7e5c6', accent: '#cf7d46', motif: 'cup' },
  { top: 'BY UNDERGROUND', main: "REGENT'S PARK", foot: 'ALIGHT AT BAKER STREET', bg: '#e6dcc5', ink: '#1a3629', accent: '#3d7d52', motif: 'wave' },
  { top: 'MIND THE STORY', main: 'LONDON PODCASTS', foot: 'LISTEN OFFLINE ON THE TUBE', bg: '#1c2345', ink: '#fff2d6', accent: '#f06c5b', motif: 'sound' },
  { top: 'SOUTHBANK CENTRE', main: 'RIVERSIDE BOOKS', foot: 'WATERLOO  •  DAILY UNDER THE BRIDGE', bg: '#283645', ink: '#f9eeda', accent: '#e8b948', motif: 'books' },
  { top: 'TRAVEL BETTER TOGETHER', main: 'OFFER THIS SEAT', foot: 'NOT EVERY CONDITION IS VISIBLE', bg: '#0f2d5e', ink: '#ffffff', accent: '#f4c531', motif: 'badge' }
];

export const DIGITAL_BILLBOARDS = [
  { kicker: 'LIVE AT THE O₂ · NORTH GREENWICH', title: 'AUTUMN ARENA SEASON · DOORS 18:30', sub: 'DIRECT ON THE JUBILEE LINE · EVERY 3 MINS', bg: '#0a1936', bar: '#19b6e6', ink: '#ffffff', gold: '#ffda78' },
  { kicker: 'POEMS ON THE UNDERGROUND · 2019', title: '“Silver doors part beneath the Thames—a lantern city hums above.”', sub: 'NEW AUTUMN ANTHOLOGY ON BOARD EVERY TRAIN', bg: '#f6efe0', bar: '#132c54', ink: '#16263d', gold: '#9b0058' },
  { kicker: 'CANARY WHARF · JUBILEE PLACE & CABOT SQUARE', title: 'EVENING DINING, BOOKS & PUBLIC ART', sub: 'ALIGHT AT CANARY WHARF · ESCALATORS TO REUTERS PLAZA', bg: '#102937', bar: '#00a4a7', ink: '#f6f2e9', gold: '#f3cf7a' },
  { kicker: 'THAMES WALK · WESTMINSTER TO TOWER BRIDGE', title: 'SEVEN BRIDGES, TWO BANKS, ONE CONTINUOUS WALK', sub: 'EXIT AT WESTMINSTER, WATERLOO, SOUTHWARK OR LONDON BRIDGE', bg: '#1a2436', bar: '#d4503a', ink: '#ffffff', gold: '#ffd67a' }
];

function drawMotif(g, p, w, h) {
  g.save();
  g.fillStyle = p.accent;
  g.strokeStyle = p.accent;
  if (p.motif === 'curtain') {
    for (let i = 0; i < 6; i++) {
      g.fillStyle = i % 2 ? p.accent : '#6d1728';
      g.beginPath();
      g.ellipse(60 + i * 78, 355, 58, 220, 0, 0, Math.PI * 2);
      g.fill();
    }
    g.fillStyle = p.ink;
    g.beginPath(); g.arc(256, 350, 62, 0, Math.PI * 2); g.fill();
  } else if (p.motif === 'dome') {
    g.beginPath(); g.arc(256, 460, 175, Math.PI, 0); g.lineWidth = 14; g.stroke();
    g.strokeStyle = '#ffd65c'; g.lineWidth = 8;
    for (const dx of [-130, -55, 55, 130]) {
      g.beginPath(); g.moveTo(256 + dx * .75, 455); g.lineTo(256 + dx * 1.15, 200); g.stroke();
    }
  } else if (p.motif === 'blocks') {
    g.fillRect(68, 210, 140, 290);
    g.fillStyle = '#243448'; g.fillRect(228, 250, 215, 120);
    g.fillStyle = '#b99c6b'; g.fillRect(228, 390, 130, 110);
  } else if (p.motif === 'arch') {
    for (let i = 0; i < 3; i++) {
      g.lineWidth = 18;
      g.beginPath(); g.arc(110 + i * 145, 420, 62, Math.PI, 0); g.stroke();
    }
    g.fillStyle = '#f5e7c9';
    for (let i = 0; i < 5; i++) { g.beginPath(); g.arc(96 + i * 80, 455, 20, 0, Math.PI * 2); g.fill(); }
  } else if (p.motif === 'archGlow') {
    g.lineWidth = 22;
    g.beginPath(); g.arc(256, 470, 195, Math.PI * 1.08, Math.PI * 1.92); g.stroke();
    g.strokeStyle = '#ffffff'; g.lineWidth = 6;
    g.beginPath(); g.arc(256, 470, 195, Math.PI * 1.12, Math.PI * 1.88); g.stroke();
  } else if (p.motif === 'rings') {
    for (let i = 0; i < 7; i++) {
      g.beginPath(); g.arc(256, 355, 32 + i * 26, 0, Math.PI * 2);
      g.lineWidth = i % 2 ? 9 : 3; g.stroke();
    }
  } else if (p.motif === 'rays') {
    for (let i = 0; i < 8; i++) {
      g.save(); g.translate(256, 355); g.rotate(i * Math.PI / 8);
      g.fillRect(-16, -210, 32, 420); g.restore();
    }
  } else if (p.motif === 'cup') {
    g.fillRect(156, 290, 200, 165);
    g.lineWidth = 20;
    g.beginPath(); g.arc(356, 368, 46, -Math.PI / 2, Math.PI / 2); g.stroke();
    g.strokeStyle = p.ink; g.lineWidth = 8;
    for (const dx of [-40, 0, 40]) {
      g.beginPath(); g.moveTo(256 + dx, 270); g.quadraticCurveTo(238 + dx, 232, 266 + dx, 196); g.stroke();
    }
  } else if (p.motif === 'wave') {
    g.lineWidth = 68;
    g.beginPath(); g.moveTo(-20, 460); g.bezierCurveTo(150, 210, 330, 520, 535, 250); g.stroke();
    g.fillStyle = '#c45b3e';
    g.beginPath(); g.arc(365, 265, 48, 0, Math.PI * 2); g.fill();
  } else if (p.motif === 'sound') {
    for (let i = 0; i < 9; i++) {
      const bh = 60 + ((i * 53) % 190);
      g.fillRect(72 + i * 42, 360 - bh / 2, 24, bh);
    }
  } else if (p.motif === 'books') {
    const cols = ['#e8b948', '#d45842', '#64a296', '#c599d4', '#eef1e6'];
    for (let i = 0; i < 5; i++) {
      g.fillStyle = cols[i];
      g.fillRect(88 + i * 68, 220 + (i % 2) * 32, 54, 270 - (i % 2) * 32);
    }
  } else {
    g.beginPath(); g.arc(256, 355, 132, 0, Math.PI * 2); g.fill();
    g.fillStyle = p.bg; g.beginPath(); g.arc(256, 355, 76, 0, Math.PI * 2); g.fill();
    g.fillStyle = p.ink; g.fillRect(102, 335, 308, 40);
  }
  // Small lino-print details drawn over the original silhouettes. These are
  // baked into the shared posters, not geometry repeated at every station.
  g.strokeStyle = p.ink; g.fillStyle = p.ink; g.lineWidth = 3;
  if (p.motif === 'archGlow') {
    // Wembley: a lattice arch and its fan of roof stays.
    for (let i = 0; i < 21; i++) {
      const a = Math.PI * (1.09 + i * .039);
      g.beginPath(); g.moveTo(256 + 186 * Math.cos(a), 470 + 186 * Math.sin(a));
      g.lineTo(256 + 204 * Math.cos(a + .055), 470 + 204 * Math.sin(a + .055)); g.stroke();
      if (i % 3 === 0) { g.beginPath(); g.moveTo(256 + 187 * Math.cos(a), 470 + 187 * Math.sin(a)); g.lineTo(105 + i * 15, 452); g.stroke(); }
    }
    g.fillRect(60, 452, 392, 11);
  } else if (p.motif === 'blocks') {
    // Bankside Power Station chimney and the turbine hall's tall lights.
    g.fillStyle = '#794b40'; g.fillRect(268, 163, 29, 206);
    g.fillStyle = p.ink; g.fillRect(265, 160, 35, 7);
    for (let x = 80; x < 198; x += 14) g.fillRect(x, 284, 5, 144);
  } else if (p.motif === 'arch') {
    // Riveted roof trusses over the Borough Market stalls.
    for (let i = 0; i < 3; i++) {
      const cx = 110 + i * 145;
      g.strokeRect(cx - 60, 418, 120, 6);
      for (let j = -2; j <= 2; j++) { g.beginPath(); g.moveTo(cx + j * 20, 417); g.lineTo(cx, 362); g.stroke(); }
    }
  } else if (p.motif === 'dome') {
    // Guy cables on the Greenwich peninsula's yellow masts.
    for (const dx of [-130, -55, 55, 130]) {
      for (const foot of [-36, 36]) { g.beginPath(); g.moveTo(256 + dx * 1.15, 205); g.lineTo(256 + dx * .75 + foot, 424); g.stroke(); }
    }
  }
  g.restore();
}

let cachedPosters = null;
export function tubePosterTextures() {
  if (cachedPosters) return cachedPosters;
  cachedPosters = TUBE_CAMPAIGNS.map(p => canvasTexture(512, 768, (g, w, h) => {
    g.fillStyle = p.bg; g.fillRect(0, 0, w, h);
    drawMotif(g, p, w, h);
    g.fillStyle = p.bg;
    g.fillRect(22, 22, w - 44, 132);
    g.fillRect(22, 558, w - 44, 184);
    fitText(g, p.top, 256, 86, 444, 38, p.ink, 800);
    fitText(g, p.main, 256, 622, 448, 52, p.ink, 900);
    fitText(g, p.foot, 256, 696, 444, 24, p.accent, 700);
    g.strokeStyle = p.ink; g.lineWidth = 4; g.strokeRect(18, 18, w - 36, h - 36);
  }));
  return cachedPosters;
}

let cachedScreens = null;
export function tubeBillboardTextures() {
  if (cachedScreens) return cachedScreens;
  cachedScreens = DIGITAL_BILLBOARDS.map(b => canvasTexture(1024, 384, (g, w, h) => {
    g.fillStyle = b.bg; g.fillRect(0, 0, w, h);
    g.fillStyle = b.bar; g.fillRect(0, 0, w, 24); g.fillRect(0, h - 18, w, 18);
    drawRoundel(g, 92, 194, 48);
    fitText(g, b.kicker, 184, 96, w - 220, 32, b.gold, 800, 'left');
    fitText(g, b.title, 184, 194, w - 220, 48, b.ink, 900, 'left');
    fitText(g, b.sub, 184, 290, w - 220, 28, b.gold, 700, 'left');
    g.strokeStyle = 'rgba(255,255,255,0.25)'; g.lineWidth = 4;
    g.strokeRect(16, 36, w - 32, h - 66);
  }));
  return cachedScreens;
}

// Panoramic car-card strips mounted along the upper coving inside Tube carriages.
const cachedCarCards = new Map();
export function carriageAdStripTexture(variant = 0) {
  if (cachedCarCards.has(variant)) return cachedCarCards.get(variant);
  const cards = variant === 0
    ? [
        { bg: '#f6efe0', bar: '#132c54', ink: '#17263a', title: 'POEMS ON THE UNDERGROUND', body: '“Past tiled arches and river mud, the silver carriage hums us home.”', foot: 'Jubilee Line · Autumn 2019' },
        { bg: '#0c1d3e', bar: '#20c4e8', ink: '#ffffff', title: 'LIVE AT THE O₂ TONIGHT', body: 'Direct on the Jubilee line · Alight at North Greenwich', foot: 'Peninsula Square · Doors 18:30' },
        { bg: '#2c1020', bar: '#e8b648', ink: '#fff4d8', title: 'WEST END AUTUMN SEASON', body: 'Matinees & evening shows · Short walk from Green Park', foot: 'Book at station kiosks' }
      ]
    : [
        { bg: '#1e3528', bar: '#e59a3c', ink: '#f8edd2', title: 'BOROUGH MARKET · LONDON BRIDGE', body: 'Artisan bread, roast coffee & warm pies steps from the station', foot: 'Exit at London Bridge' },
        { bg: '#0f2d5e', bar: '#f4c531', ink: '#ffffff', title: 'MIND THE MUSIC · BUSKERS', body: 'TfL licensed musicians perform daily across Zone 1 & JLE stations', foot: 'Tap E near a pitch to tip' },
        { bg: '#f4ece1', bar: '#9b0058', ink: '#1b2434', title: 'TUBE TRIVIA & COMMUTER LOUNGE', body: 'Press K inside any train or station for music, poems & London trivia', foot: 'Jubilee & Metropolitan Lines' }
      ];
  const tex = canvasTexture(1536, 192, (g, w, h) => {
    g.fillStyle = '#dde1e6'; g.fillRect(0, 0, w, h);
    const pad = 14, cw = (w - pad * 4) / 3;
    cards.forEach((c, i) => {
      const x = pad + i * (cw + pad);
      g.fillStyle = c.bg; g.fillRect(x, 10, cw, h - 20);
      g.fillStyle = c.bar; g.fillRect(x, 10, cw, 16);
      fitText(g, c.title, x + 22, 54, cw - 44, 24, c.bar === '#132c54' ? '#132c54' : c.bar, 800, 'left');
      fitText(g, c.body, x + 22, 106, cw - 44, 22, c.ink, 600, 'left');
      fitText(g, c.foot, x + 22, 152, cw - 44, 18, c.ink, 700, 'left');
      g.strokeStyle = 'rgba(0,0,0,0.18)'; g.lineWidth = 2; g.strokeRect(x, 10, cw, h - 20);
    });
  });
  cachedCarCards.set(variant, tex);
  return tex;
}

let cachedPitchTex = null;
export function buskerPitchTexture() {
  if (cachedPitchTex) return cachedPitchTex;
  cachedPitchTex = canvasTexture(512, 512, (g, w, h) => {
    g.clearRect(0, 0, w, h);
    g.save();
    g.beginPath(); g.arc(256, 256, 242, 0, Math.PI * 2);
    g.fillStyle = '#122b52'; g.fill();
    g.lineWidth = 22; g.strokeStyle = '#dc241f'; g.stroke();
    g.beginPath(); g.arc(256, 256, 174, 0, Math.PI * 2);
    g.fillStyle = '#f5f1e6'; g.fill();
    g.fillStyle = '#0f2d68'; g.fillRect(36, 212, 440, 88);
    fitText(g, 'BUSKING PITCH', 256, 258, 412, 44, '#ffffff', 900);
    fitText(g, 'LONDON UNDERGROUND', 256, 146, 310, 24, '#122b52', 800);
    fitText(g, 'LICENSED PERFORMER', 256, 366, 310, 24, '#122b52', 800);
    g.restore();
  });
  return cachedPitchTex;
}

let cachedPaperTex = null;
export function newspaperBinTexture() {
  if (cachedPaperTex) return cachedPaperTex;
  cachedPaperTex = canvasTexture(256, 384, (g, w, h) => {
    g.fillStyle = '#123663'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#f2c230'; g.fillRect(14, 16, w - 28, 72);
    fitText(g, 'EVENING', 128, 42, 210, 28, '#10243f', 900);
    fitText(g, 'TUBE · FREE', 128, 70, 210, 24, '#10243f', 800);
    g.fillStyle = '#f4efe2'; g.fillRect(26, 114, w - 52, 170);
    fitText(g, 'JUBILEE LINE', 128, 150, 184, 24, '#122436', 900);
    fitText(g, 'WEST END TO', 128, 186, 184, 20, '#304050', 700);
    fitText(g, 'THE O₂ TONIGHT', 128, 214, 184, 22, '#9b0058', 800);
    for (let y = 242; y <= 268; y += 12) {
      g.fillStyle = '#8b9094'; g.fillRect(40, y, 176, 5);
    }
    fitText(g, 'PLEASE TAKE ONE', 128, 336, 210, 22, '#ffffff', 800);
  });
  return cachedPaperTex;
}
