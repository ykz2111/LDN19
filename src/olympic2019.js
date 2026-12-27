import { buildGrocerFronts } from './grocerFronts.js';
import * as THREE from 'three';
import { terrainY, minFootprintY } from './coords.js';
import { isMetricSurface, metricBoxes, groundContacts } from './surfaceBoxes.js';

// Late-2019 Olympic Way frontages alongside the promenade walk:
// BOXPARK Wembley (18 Olympic Way), Wembley Park Market (27–29 Olympic Way),
// Butlers at 9 Olympic Way, and Sainsbury's Local in Brent Civic Centre.
// Upgraded with real architectural container & masonry depth, recessed shopfront
// reveals, pilaster piers, entablatures, and metric Poly Haven relief UVs.

export function marketWalk(x, s) {
  if (x > 10.3 && x < 16.02 && s > 261.8 && s < 278.2) return true;
  if (x > -16.28 && x < -10.3 && s > 347.8 && s < 364.2) return true;
  return false;
}

function canvasTexture(width, height, draw) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  draw(canvas.getContext('2d'), width, height);
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;
  return map;
}

function fitText(g, value, x, y, maxWidth, size, colour, weight = 800) {
  let s = size;
  g.fillStyle = colour;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.font = `${weight} ${s}px Arial`;
  while (g.measureText(value).width > maxWidth && s > 8) {
    s -= 1;
    g.font = `${weight} ${s}px Arial`;
  }
  g.fillText(value, x, y);
}

function plane(root, texture, x, y, s, width, height, rotation = 0) {
  const mesh = new THREE.Mesh(
    new THREE.PlaneGeometry(width, height),
    new THREE.MeshBasicMaterial({ map: texture, toneMapped: false })
  );
  mesh.position.set(x, y, -s);
  mesh.rotation.y = rotation;
  root.add(mesh);
  return mesh;
}

function shopWindow(top, bottom, rows, colours, title, titleSize = 22) {
  return canvasTexture(512, 256, (g, w, h) => {
    const grad = g.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, top);
    grad.addColorStop(1, bottom);
    g.fillStyle = grad;
    g.fillRect(0, 0, w, h);
    for (let r = 0; r < rows; r++) {
      const y = 70 + r * ((h - 92) / rows);
      g.fillStyle = 'rgba(22,24,26,.55)';
      g.fillRect(18, y, w - 36, 6);
      for (let i = 0; i < 9; i++) {
        const bw = 26 + ((i * 13 + r * 7) % 20);
        const bh = 24 + ((i * 5 + r * 3) % 26);
        g.fillStyle = colours[(i + r * 3) % colours.length];
        g.fillRect(30 + i * 51, y - bh, bw, bh);
      }
    }
    g.fillStyle = 'rgba(14,16,18,.35)';
    g.fillRect(0, 0, 14, h);
    g.fillRect(w - 14, 0, 14, h);
    if (title) {
      g.fillStyle = 'rgba(10,12,14,.72)';
      g.fillRect(0, 0, w, 40);
      fitText(g, title, w / 2, 21, w - 26, titleSize, '#f4efe2');
    }
  });
}

function glazedDoor(top, bottom, accent, topLine = '') {
  return canvasTexture(512, 384, (g, w, h) => {
    const grad = g.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, top);
    grad.addColorStop(1, bottom);
    g.fillStyle = grad;
    g.fillRect(0, 0, w, h);
    g.strokeStyle = accent;
    g.lineWidth = 16;
    g.strokeRect(8, 8, w - 16, h - 16);
    g.beginPath();
    g.moveTo(w / 2, 8);
    g.lineTo(w / 2, h - 8);
    g.stroke();
    g.strokeStyle = 'rgba(230,235,240,.75)';
    g.lineWidth = 7;
    for (const x of [w / 2 - 22, w / 2 + 22]) {
      g.beginPath();
      g.moveTo(x, h * 0.42);
      g.lineTo(x, h * 0.68);
      g.stroke();
    }
    if (topLine) {
      g.fillStyle = 'rgba(12,14,16,.55)';
      g.fillRect(0, 16, w, 46);
      fitText(g, topLine, w / 2, 39, w - 60, 26, '#f6f1e4');
    }
  });
}

export function buildOlympic2019(root, surfaces, walls) {
  const S = surfaces.materials;
  const unit = new THREE.BoxGeometry(1, 1, 1);
  const batches = new Map();

  function box(key, colour, x, y, s, w, h, d) {
    let list = batches.get(key);
    if (!list) batches.set(key, list = []);
    const matrix = new THREE.Matrix4().makeScale(w, h, d).setPosition(x, y, -s);
    list.push([matrix, new THREE.Color(colour)]);
  }

  function flush() {
    for (const [key, list] of batches) {
      const material = S[key] || S.paint;
      if (isMetricSurface(key)) {
        const m = metricBoxes(unit, material, list);
        m.castShadow = true;
        m.receiveShadow = true;
        root.add(m);
        continue;
      }
      const mesh = new THREE.InstancedMesh(unit, material, list.length);
      list.forEach(([matrix, colour], i) => {
        mesh.setMatrixAt(i, matrix);
        mesh.setColorAt(i, colour);
      });
      mesh.instanceMatrix.setUsage(THREE.StaticDrawUsage);
      if (mesh.instanceColor) mesh.instanceColor.setUsage(THREE.StaticDrawUsage);
      mesh.castShadow = key !== 'glass' && !key.startsWith('window-');
      mesh.receiveShadow = !key.startsWith('window-');
      mesh.computeBoundingSphere();
      root.add(mesh);
    }
    batches.clear();
  }

  // ------------------------------------------------------------ BOXPARK WEMBLEY
  // Articulated stacked corrugated shipping-container hall (x = 16.4..74.8 -> 58.4 m span,
  // enclosing the 58 m interior food hall envelope cleanly; s = 236.2..303.0).
  const bp = { x0: 16.4, x1: 74.8, s0: 236.2, s1: 303.0, h: 9.2, door: 269.7 };
  const bpY = terrainY(bp.x0, bp.door);
  const bpSub = minFootprintY([[bp.x0, bp.s0], [bp.x1, bp.s0], [bp.x1, bp.s1], [bp.x0, bp.s1]], 0.9);
  const bpTop = bpY + bp.h;
  const bpMidX = (bp.x0 + bp.x1) * 0.5;
  const bpMidS = (bp.s0 + bp.s1) * 0.5;
  const bpW = bp.x1 - bp.x0;
  const bpD = bp.s1 - bp.s0;

  // Concrete / granite sub-grade plinth & recessed core volume
  box('granite', 0x52565c, bpMidX, (bpSub + bpY + 0.36) * 0.5, bpMidS, bpW + 0.24, (bpY + 0.36) - bpSub, bpD + 0.24);
  box('metal-dark', 0x22272c, bpMidX + 0.45, (bpY + 0.36 + bpTop - 0.3) * 0.5, bpMidS, bpW - 0.9, (bpTop - 0.3) - (bpY + 0.36), bpD - 0.9);

  // Stacked shipping-container bays along Olympic Way frontage (x = bp.x0)
  const containerMod = 3.05;
  const portalHalf = 6.2;
  for (let s = bp.s0 + containerMod * 0.5; s <= bp.s1 - containerMod * 0.4; s += containerMod) {
    const inPortal = Math.abs(s - bp.door) < portalHalf;
    // Ground-tier container (y = 0.36..3.30) & second-tier container (y = 3.42..6.26) & upper terrace container (y = 6.38..9.05)
    const tiers = inPortal
      ? [[6.42, 9.05, false]]
      : [
          [0.36, 3.28, Math.abs(s - bp.door) < 16.5],
          [3.40, 6.26, ((Math.round(s) % 3) === 0)],
          [6.38, 9.05, Math.abs(s - bp.door) < 19.5]
        ];
    for (const [y0, y1, glazed] of tiers) {
      const ch = y1 - y0;
      const cy = bpY + (y0 + y1) * 0.5;
      // Container corner posts & top/bottom ISO rails
      box('metal-dark', 0x161a1e, bp.x0 + 0.28, bpY + y0 + 0.08, s, 0.64, 0.16, containerMod - 0.08);
      box('metal-dark', 0x161a1e, bp.x0 + 0.28, bpY + y1 - 0.08, s, 0.64, 0.16, containerMod - 0.08);
      for (const side of [-1, 1]) {
        box('metal', 0x343a41, bp.x0 + 0.24, cy, s + side * (containerMod * 0.5 - 0.11), 0.68, ch, 0.18);
      }
      if (glazed) {
        // Recessed container terrace / street-food unit window bay + guardrail
        box('glass-dark', 0x5c7382, bp.x0 + 0.42, cy, s, 0.08, ch - 0.36, containerMod - 0.48);
        box('window-warm', 0xffffff, bp.x0 + 0.45, cy - 0.05, s, 0.03, ch - 0.56, containerMod - 0.66);
        if (y0 > 3.0) {
          box('metal-bright', 0x9aa3ab, bp.x0 - 0.02, bpY + y0 + 1.02, s, 0.06, 0.06, containerMod - 0.32);
          for (let p = -1; p <= 1; p++) {
            box('metal-dark', 0x20252a, bp.x0 - 0.02, bpY + y0 + 0.52, s + p * 0.86, 0.05, 0.96, 0.05);
          }
        }
      } else {
        // Corrugated container steel wall + 5 vertical trapezoidal ribs
        box('metal-dark', 0x2a2f35, bp.x0 + 0.26, cy, s, 0.52, ch - 0.32, containerMod - 0.44);
        for (let r = -2; r <= 2; r++) {
          box('metal', 0x3b4148, bp.x0 - 0.02, cy, s + r * 0.48, 0.09, ch - 0.36, 0.13);
        }
      }
    }
  }

  // Fulton Road north return container bays (s = bp.s0, facing north toward station)
  for (let x = bp.x0 + 2.4; x <= bp.x1 - 2.0; x += 3.6) {
    for (const [y0, y1] of [[0.36, 3.28], [3.40, 6.26], [6.38, 9.05]]) {
      const cy = bpY + (y0 + y1) * 0.5, ch = y1 - y0;
      box('metal-dark', 0x282d33, x, cy, bp.s0 + 0.25, 3.32, ch - 0.24, 0.52);
      for (let r = -2; r <= 2; r++) {
        box('metal', 0x3a4047, x + r * 0.58, cy, bp.s0 - 0.03, 0.14, ch - 0.34, 0.09);
      }
    }
  }

  // Projecting roof coping frame & monumental Olympic Way entrance gantry portal
  box('metal-dark', 0x14171a, bpMidX, bpTop + 0.18, bpMidS, bpW + 0.36, 0.36, bpD + 0.36);
  for (const side of [-1, 1]) {
    box('metal-dark', 0x111418, bp.x0 - 0.32, bpY + 3.2, bp.door + side * (portalHalf - 0.35), 0.92, 6.4, 0.72);
  }
  box('metal-dark', 0x111418, bp.x0 - 0.36, bpY + 5.15, bp.door, 1.04, 0.52, portalHalf * 2 + 0.2);
  box('metal-dark', 0x0e1113, bp.x0 + 0.12, bpY + 2.45, bp.door, 0.24, 4.9, 8.4);

  plane(root, glazedDoor('#3a2a1c', '#c78b4b', '#101316', 'BOXPARK WEMBLEY'),
    bp.x0 - 0.04, bpY + 2.25, bp.door, 7.5, 4.2, -Math.PI / 2);
  plane(root, canvasTexture(1024, 256, (g, w, h) => {
    g.fillStyle = '#0b0d0f';
    g.fillRect(0, 0, w, h);
    fitText(g, 'BOXPARK', w / 2, h * 0.44, w - 60, 148, '#ffffff', 900);
    fitText(g, 'WEMBLEY', w / 2, h * 0.83, w - 240, 46, '#c7c9cb', 700);
  }), bp.x0 - 0.34, bpY + 6.25, bp.door, 11.4, 2.35, -Math.PI / 2);
  plane(root, canvasTexture(1024, 64, (g, w, h) => {
    g.fillStyle = '#131a20';
    g.fillRect(0, 0, w, h);
    const palette = ['#e4572e', '#f2a541', '#2f8f83', '#3a6ea5', '#b23a48', '#7a9e43'];
    for (let i = 0; i < 26; i++) {
      g.fillStyle = palette[i % palette.length];
      g.globalAlpha = 0.5 + ((i * 37) % 5) * 0.08;
      g.fillRect(i * (w / 26) + 3, 6, w / 26 - 6, h - 12);
    }
    g.globalAlpha = 1;
    g.fillStyle = 'rgba(9,11,13,.72)';
    g.fillRect(w * 0.2, 6, w * 0.6, h - 12);
    fitText(g, 'FOOD  ·  DRINK  ·  EVENTS  ·  FAN ZONE', w / 2, h / 2 + 1, w * 0.57, 30, '#f4f0e6');
  }), bp.x0 - 0.28, bpY + 8.15, bp.door, 30, 1.2, -Math.PI / 2);
  plane(root, canvasTexture(512, 80, (g, w, h) => {
    g.fillStyle = '#111518';
    g.fillRect(0, 0, w, h);
    g.strokeStyle = '#5c656d';
    g.lineWidth = 4;
    g.strokeRect(5, 5, w - 10, h - 10);
    fitText(g, '18  OLYMPIC  WAY', w / 2, h / 2 + 2, w - 60, 40, '#e9e4d8', 700);
  }), bp.x0 - 0.34, bpY + 3.35, bp.door + 5.85, 2.5, 0.42, -Math.PI / 2);
  walls.push([bp.x0, bp.x1, bp.s0, bp.s1]);

  // ------------------------------------------------- WEMBLEY PARK MARKET (27-29 Olympic Way)
  // Full-thickness red-brick & Portland-stone retail podium mass bridging x = -27.2..-16.45
  // seamlessly back into 27 Olympic Way, with deep recessed shopfront bays and cornice.
  const mkt = { x: -16.45, backX: -27.2, s0: 348.2, s1: 363.8, door: 356.0 };
  const mktY = terrainY(mkt.x, mkt.door);
  const mktSub = minFootprintY([[mkt.backX, mkt.s0], [mkt.x, mkt.s0], [mkt.x, mkt.s1], [mkt.backX, mkt.s1]], 0.85);
  const mktMidX = (mkt.x + mkt.backX) * 0.5;
  const mktW = mkt.x - mkt.backX;
  const mktD = mkt.s1 - mkt.s0;
  const podH = 4.65;

  // Sub-grade granite foundation + full-depth red-brick podium shell + upper residential connector storey
  box('granite', 0x62656a, mktMidX, (mktSub + mktY + 0.45) * 0.5, mkt.door, mktW, (mktY + 0.45) - mktSub, mktD);
  box('brick-red', 0xffffff, mktMidX - 0.22, mktY + podH * 0.5 + 0.15, mkt.door, mktW - 0.44, podH - 0.15, mktD - 0.1);
  // Upper 2-storey buff-brick residential link wing (y = 4.65..11.1 m) set back 0.8 m behind the market fascia
  box('brick-buff', 0xffffff, mktMidX - 0.5, mktY + 7.9, mkt.door, mktW - 1.0, 6.4, mktD - 0.4);
  box('stone', 0xf2ece0, mktMidX - 0.45, mktY + 11.2, mkt.door, mktW - 0.8, 0.32, mktD - 0.2);
  for (const fy of [6.3, 9.4]) {
    for (const ws of [350.4, 354.1, 357.9, 361.6]) {
      box('stone', 0xece6da, mkt.x - 0.88, mktY + fy - 1.02, ws, 0.28, 0.12, 1.95);
      box('metal-dark', 0x23282c, mkt.x - 1.04, mktY + fy, ws, 0.12, 1.92, 1.82);
      box('glass', 0x7e95a2, mkt.x - 1.08, mktY + fy, ws, 0.06, 1.78, 1.68);
    }
  }

  // Ground-floor Portland stone & dark cast-metal shopfront colonnade along x = -16.45
  box('stone', 0xeae2d3, mkt.x - 0.18, mktY + 4.32, mkt.door, 0.56, 0.58, mktD + 0.18);
  box('metal-dark', 0x1e2422, mkt.x - 0.14, mktY + 3.56, mkt.door, 0.44, 0.94, mktD);
  for (const ps of [348.55, 351.55, 354.35, 357.65, 360.45, 363.45]) {
    box('stone', 0xe6dfd0, mkt.x - 0.12, mktY + 2.05, ps, 0.46, 4.1, 0.44);
    box('metal-dark', 0x222725, mkt.x + 0.11, mktY + 1.85, ps, 0.08, 3.3, 0.20);
  }
  const marketWindow = shopWindow('#4a3320', '#e2b06a', 3, ['#caa26a', '#8f6b45', '#a8c08d', '#d8c3a0', '#b7734b'], 'WEMBLEY PARK MARKET', 20);
  for (const s of [350.05, 352.95, 359.05, 361.95]) {
    box('granite', 0x3b3f42, mkt.x - 0.1, mktY + 0.26, s, 0.36, 0.52, 2.5);
    plane(root, marketWindow, mkt.x + 0.04, mktY + 1.78, s, 2.38, 2.52, Math.PI / 2);
  }
  plane(root, glazedDoor('#4a3320', '#d8a05c', '#1d2422'), mkt.x + 0.05, mktY + 1.56, mkt.door, 2.75, 2.92, Math.PI / 2);
  plane(root, canvasTexture(1024, 128, (g, w, h) => {
    g.fillStyle = '#f1ead9';
    g.fillRect(0, 0, w, h);
    g.strokeStyle = '#232826';
    g.lineWidth = 8;
    g.strokeRect(4, 4, w - 8, h - 8);
    fitText(g, 'WEMBLEY PARK MARKET', w / 2, h * 0.4, w - 70, 62, '#1e2321', 800);
    fitText(g, '27–29 OLYMPIC WAY', w / 2, h * 0.8, w - 200, 25, '#5a5f58', 700);
  }), mkt.x + 0.11, mktY + 3.56, mkt.door, 12.6, 0.78, Math.PI / 2);
  plane(root, canvasTexture(512, 72, (g, w, h) => {
    g.fillStyle = '#1f2422';
    g.fillRect(0, 0, w, h);
    fitText(g, 'TUE–SAT 10–7  ·  SUN 11–5', w / 2, h / 2 + 1, w - 40, 30, '#f0e7d3', 700);
  }), mkt.x + 0.12, mktY + 2.95, 360.45, 2.8, 0.38, Math.PI / 2);
  walls.push([-44, -16.55, 348.2, 363.8]);

  // ------------------------------------------------- BUTLERS (9 Olympic Way, south end of hotel block)
  const but = { s: 214.9, x: -24.72 };
  const butY = terrainY(but.x, but.s);
  box('paint-matte', 0x1d3029, -24.84, butY + 3.18, but.s, 0.28, 0.82, 9.4);
  box('stone', 0xded7c8, -24.82, butY + 3.66, but.s, 0.36, 0.16, 9.6);
  plane(root, canvasTexture(1024, 128, (g, w, h) => {
    g.fillStyle = '#1d3029';
    g.fillRect(0, 0, w, h);
    fitText(g, 'BUTLERS', w * 0.27, h * 0.42, w * 0.36, 58, '#f0e6cf', 800);
    fitText(g, 'FINE FOODS & PROVISIONS', w * 0.7, h * 0.45, w * 0.5, 34, '#d9c9a3', 700);
    fitText(g, '9  OLYMPIC  WAY', w / 2, h * 0.85, w * 0.5, 19, '#b7ad93', 600);
  }), -24.69, butY + 3.18, but.s, 8.9, 0.60, Math.PI / 2);
  const groceryWindow = shopWindow('#33402f', '#d5b77d', 3, ['#d9a441', '#b8493a', '#6e9b5a', '#e4d7b8', '#4f7da5'], '', 20);
  plane(root, groceryWindow, -24.82, butY + 1.7, 211.4, 2.6, 2.2, Math.PI / 2);
  plane(root, groceryWindow, -24.82, butY + 1.7, 218.3, 2.6, 2.2, Math.PI / 2);
  plane(root, glazedDoor('#2f3a2a', '#cfae74', '#15231d', 'OPEN'), -24.8, butY + 1.55, 214.7, 1.9, 2.7, Math.PI / 2);
  for (const s of [210.0, 213.55, 215.85, 219.6]) {
    box('metal-dark', 0x1c2a26, -24.72, butY + 1.55, s, 0.20, 2.95, 0.22);
  }
  box('metal-dark', 0x1c2a26, -24.71, butY + 2.98, 214.7, 0.18, 0.16, 2.5);

  root.add(groundContacts([
    [[bp.x0, bp.s0], [bp.x1, bp.s0], [bp.x1, bp.s1], [bp.x0, bp.s1]],
    [[mkt.backX, mkt.s0], [mkt.x, mkt.s0], [mkt.x, mkt.s1], [mkt.backX, mkt.s1]]
  ], terrainY));

  buildGrocerFronts(root, surfaces, walls);
  flush();
}
