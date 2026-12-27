import { buildGrocerFronts } from './grocerFronts.js';
import * as THREE from 'three';

// Late-2019 Olympic Way frontages added alongside the existing walk:
// BOXPARK Wembley (18 Olympic Way), Wembley Park Market (27–29 Olympic Way),
// Butlers at 9 Olympic Way, Sainsbury's Local in
// Brent Civic Centre, and Tesco Express on Wembley Park Boulevard. Sources, dates and
// confidence are recorded in MARKETS.md. Every position is a playable estimate
// from OSM outlines and published areas rather than a measured survey.

/// Extra pavement zones that the street grid does not cover: the BOXPARK
/// forecourt through the promenade rail, and the market forecourt.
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

/// A warm shop window painted as a canvas: shelves of vague stock behind glass.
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

/// Dark glazed entrance doors with warm light beyond and steel pull bars.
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

  // Same instancing pattern as the residences: every plain box is merged into
  // one InstancedMesh per surface key and keeps its own tint.
  function box(key, colour, x, y, s, w, h, d) {
    let list = batches.get(key);
    if (!list) batches.set(key, list = []);
    const matrix = new THREE.Matrix4().makeScale(w, h, d).setPosition(x, y, -s);
    list.push([matrix, new THREE.Color(colour)]);
  }
  function flush() {
    for (const [key, list] of batches) {
      const mesh = new THREE.InstancedMesh(unit, S[key] || S.paint, list.length);
      list.forEach(([matrix, colour], i) => {
        mesh.setMatrixAt(i, matrix);
        mesh.setColorAt(i, colour);
      });
      mesh.instanceMatrix.setUsage(THREE.StaticDrawUsage);
      if (mesh.instanceColor) mesh.instanceColor.setUsage(THREE.StaticDrawUsage);
      mesh.computeBoundingSphere();
      root.add(mesh);
    }
    batches.clear();
  }

  // ------------------------------------------------------------ BOXPARK
  // OSM way 852414438 (2026 revision): footprint x 16.4–64.5, s 236.2–303.0,
  // height 9 m, two levels. Main entrance on Olympic Way at s≈269.7.
  const bp = { x0: 16.4, x1: 64.5, s0: 236.2, s1: 303.0, h: 9.0, door: 269.7 };
  box('metal-dark', 0x2b3035, (bp.x0 + bp.x1) / 2, bp.h / 2, (bp.s0 + bp.s1) / 2, bp.x1 - bp.x0, bp.h, bp.s1 - bp.s0);
  box('paint-matte', 0x121417, (bp.x0 + bp.x1) / 2, bp.h + 0.17, (bp.s0 + bp.s1) / 2, bp.x1 - bp.x0 + 0.22, 0.34, bp.s1 - bp.s0 + 0.22);
  // Ribbed metal cladding along the promenade face and the return walls.
  for (let s = bp.s0 + 2.0; s < bp.s1 - 1.0; s += 3.1) {
    box('metal', 0x40464d, bp.x0 - 0.06, 4.35, s, 0.12, 8.1, 0.26);
  }
  box('metal', 0x4a5058, bp.x0 - 0.07, 4.35, (bp.s0 + bp.s1) / 2, 0.14, 0.22, bp.s1 - bp.s0 - 0.6);
  // Entrance portal, 7.8 m wide, with a recessed glazed front.
  box('metal-dark', 0x0e1113, bp.x0 - 0.18, 2.3, bp.door, 0.36, 4.6, 8.0);
  box('paint-matte', 0x0a0c0e, bp.x0 - 0.42, 2.4, bp.door - 4.05, 0.5, 4.8, 0.34);
  box('paint-matte', 0x0a0c0e, bp.x0 - 0.42, 2.4, bp.door + 4.05, 0.5, 4.8, 0.34);
  box('paint-matte', 0x0a0c0e, bp.x0 - 0.42, 4.86, bp.door, 0.5, 0.28, 8.44);
  plane(root, glazedDoor('#3a2a1c', '#c78b4b', '#101316', 'BOXPARK WEMBLEY'),
    bp.x0 - 0.37, 2.2, bp.door, 7.3, 4.1, -Math.PI / 2);
  // Brand wordmark and the wide LED band above the entrance (static artwork).
  plane(root, canvasTexture(1024, 256, (g, w, h) => {
    g.fillStyle = '#0b0d0f';
    g.fillRect(0, 0, w, h);
    fitText(g, 'BOXPARK', w / 2, h * 0.44, w - 60, 148, '#ffffff', 900);
    fitText(g, 'WEMBLEY', w / 2, h * 0.83, w - 240, 46, '#c7c9cb', 700);
  }), bp.x0 - 0.3, 6.1, bp.door, 11.4, 2.4, -Math.PI / 2);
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
  }), bp.x0 - 0.28, 7.95, bp.door, 30, 1.25, -Math.PI / 2);
  // Address plate beside the door.
  plane(root, canvasTexture(512, 80, (g, w, h) => {
    g.fillStyle = '#111518';
    g.fillRect(0, 0, w, h);
    g.strokeStyle = '#5c656d';
    g.lineWidth = 4;
    g.strokeRect(5, 5, w - 10, h - 10);
    fitText(g, '18  OLYMPIC  WAY', w / 2, h / 2 + 2, w - 60, 40, '#e9e4d8', 700);
  }), bp.x0 - 0.3, 3.35, bp.door + 5.6, 2.6, 0.42, -Math.PI / 2);
  walls.push([bp.x0, bp.x1, bp.s0, bp.s1]);

  // ------------------------------------------------- Wembley Park Market
  // Street frontage for the 371 m² unit at 27–29 Olympic Way, set into the
  // east-side block (existing frontage line x≈-16.5) with a cream shopfront.
  const mkt = { x: -16.45, s0: 348.6, s1: 363.4, door: 356.0 };
  box('paint-matte', 0xe9e0ce, mkt.x, 1.88, mkt.door, 0.3, 3.7, 14.8);
  box('paint-matte', 0x1f2422, mkt.x, 3.62, mkt.door, 0.34, 0.22, 14.8);
  box('paint-matte', 0x1f2422, mkt.x - 0.04, 0.2, mkt.door, 0.36, 0.34, 14.8);
  for (const s of [349.0, 351.6, 354.3, 357.7, 360.4, 363.0]) {
    box('paint-matte', 0x232826, mkt.x + 0.17, 1.86, s, 0.1, 3.3, 0.16);
  }
  // Windows painted with timber stalls and warm pendant light.
  const marketWindow = shopWindow('#4a3320', '#e2b06a', 3, ['#caa26a', '#8f6b45', '#a8c08d', '#d8c3a0', '#b7734b'], 'WEMBLEY PARK MARKET', 20);
  for (const s of [350.3, 352.9, 359.1, 361.7]) {
    plane(root, marketWindow, mkt.x + 0.16, 1.78, s, 2.3, 2.5, Math.PI / 2);
  }
  plane(root, glazedDoor('#4a3320', '#d8a05c', '#1d2422'), mkt.x + 0.17, 1.55, mkt.door, 2.6, 2.85, Math.PI / 2);
  // Fascia name board, address and verified July 2019 opening hours.
  plane(root, canvasTexture(1024, 128, (g, w, h) => {
    g.fillStyle = '#f1ead9';
    g.fillRect(0, 0, w, h);
    g.strokeStyle = '#232826';
    g.lineWidth = 8;
    g.strokeRect(4, 4, w - 8, h - 8);
    fitText(g, 'WEMBLEY PARK MARKET', w / 2, h * 0.4, w - 70, 62, '#1e2321', 800);
    fitText(g, '27–29 OLYMPIC WAY', w / 2, h * 0.8, w - 200, 25, '#5a5f58', 700);
  }), mkt.x + 0.2, 3.24, mkt.door, 12.2, 0.78, Math.PI / 2);
  plane(root, canvasTexture(512, 72, (g, w, h) => {
    g.fillStyle = '#1f2422';
    g.fillRect(0, 0, w, h);
    fitText(g, 'TUE–SAT 10–7  ·  SUN 11–5', w / 2, h / 2 + 1, w - 40, 30, '#f0e7d3', 700);
  }), mkt.x + 0.2, 2.92, 360.3, 2.9, 0.4, Math.PI / 2);
  walls.push([-44, -16.55, 348.4, 363.6]);

  // Butlers on the southern end of the hotel block (see hotelFront.js).
  const but = { s: 214.9, x: -24.72 };
  box('paint-matte', 0x1d3029, -24.86, 3.15, but.s, 0.24, 0.74, 9.2);
  plane(root, canvasTexture(1024, 128, (g, w, h) => {
    g.fillStyle = '#1d3029';
    g.fillRect(0, 0, w, h);
    fitText(g, 'BUTLERS', w * 0.27, h * 0.42, w * 0.36, 58, '#f0e6cf', 800);
    fitText(g, 'FINE FOODS & PROVISIONS', w * 0.7, h * 0.45, w * 0.5, 34, '#d9c9a3', 700);
    fitText(g, '9  OLYMPIC  WAY', w / 2, h * 0.85, w * 0.5, 19, '#b7ad93', 600);
  }), but.x, 3.15, but.s, 8.8, 0.58, Math.PI / 2);
  const groceryWindow = shopWindow('#33402f', '#d5b77d', 3, ['#d9a441', '#b8493a', '#6e9b5a', '#e4d7b8', '#4f7da5'], '', 20);
  plane(root, groceryWindow, -24.82, 1.7, 211.4, 2.6, 2.2, Math.PI / 2);
  plane(root, groceryWindow, -24.82, 1.7, 218.3, 2.6, 2.2, Math.PI / 2);
  plane(root, glazedDoor('#2f3a2a', '#cfae74', '#15231d', 'OPEN'), -24.8, 1.55, 214.7, 1.9, 2.7, Math.PI / 2);
  for (const s of [213.55, 215.85]) box('metal-dark', 0x1c2a26, -24.71, 1.55, s, 0.16, 2.85, 0.18);
  box('metal-dark', 0x1c2a26, -24.71, 2.98, 214.7, 0.16, 0.16, 2.4);

  buildGrocerFronts(root, surfaces, walls);
  flush();
}
