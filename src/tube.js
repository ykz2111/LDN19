import { BAKER_ENTRIES, bakerStreetAt, nearBakerEntry } from './bakerPlan.js';
import * as THREE from 'three';
import { addText, addButton } from './hud.js';
import { registerIcons } from './icons.js';
import { InteriorKit, canvasTexture, fitText } from './interiorKit.js';

// Wembley Park's Jubilee and Metropolitan platforms and representative 2019
// S8/1996-stock walk-through carriages. The model is original geometry from TfL's published
// platform arrangement (1 fast Met northbound, 2 local Met northbound,
// 3 Jubilee northbound, 4 Jubilee southbound, 5 local Met southbound,
// 6 fast Met southbound). Stations follow the stopping pattern used by the
// game's journey: Wembley Park, Neasden, Dollis Hill, Willesden Green,
// Kilburn, West Hampstead, Finchley Road and Baker Street. Baker Street has
// ten platforms: Metropolitan 1–4, Circle/Hammersmith & City 5–6, and the
// deep-level Bakerloo/Jubilee platforms 7–10. This ride uses the Metropolitan
// sub-surface island; the station signs identify the other platform groups.

const NAMES = ['Wembley Park', 'Neasden', 'Dollis Hill', 'Willesden Green', 'Kilburn', 'West Hampstead', 'Finchley Road', 'Baker Street'];
const BAKER_INDEX = NAMES.length - 1;
const clamp = THREE.MathUtils.clamp;

// ---------------------------------------------------------------- geometry

const FACE_LIST = [
  [[1, 0, 0], [0, 0, -1], [0, 1, 0]],
  [[-1, 0, 0], [0, 0, 1], [0, 1, 0]],
  [[0, 1, 0], [1, 0, 0], [0, 0, -1]],
  [[0, -1, 0], [1, 0, 0], [0, 0, 1]],
  [[0, 0, 1], [1, 0, 0], [0, 1, 0]],
  [[0, 0, -1], [-1, 0, 0], [0, 1, 0]]
];

/// Merge a handful of boxes into one geometry for the sliding door leaves.
function mergedBoxGeometry(parts) {
  const pos = [], norm = [], idx = [];
  for (const [cx, cy, cz, w, h, d] of parts) {
    const hx = w / 2, hy = h / 2, hz = d / 2;
    for (const [n, ua, va] of FACE_LIST) {
      const us = Math.abs(ua[0]) ? w : Math.abs(ua[2]) ? d : h;
      const vs = Math.abs(va[0]) ? w : Math.abs(va[2]) ? d : h;
      const ox = n[0] * hx, oy = n[1] * hy, oz = n[2] * hz;
      const base = pos.length / 3;
      for (const [su, sv] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
        pos.push(
          cx + ox + ua[0] * su * us / 2 + va[0] * sv * vs / 2,
          cy + oy + ua[1] * su * us / 2 + va[1] * sv * vs / 2,
          cz + oz + ua[2] * su * us / 2 + va[2] * sv * vs / 2
        );
        norm.push(n[0], n[1], n[2]);
      }
      idx.push(base, base + 1, base + 2, base, base + 2, base + 3);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(norm, 3));
  geo.setIndex(idx);
  geo.computeBoundingSphere();
  return geo;
}

function shadeHex(colour, factor) {
  return new THREE.Color(colour).multiplyScalar(factor).getHex();
}

function roundelStation(name, subtitle = '') {
  return canvasTexture(1024, 256, (g, cw, ch) => {
    g.fillStyle = '#102c5c'; g.fillRect(0, 0, cw, ch);
    g.fillStyle = '#e1251b'; g.fillRect(0, 0, cw, 12);
    g.lineWidth = 22; g.strokeStyle = '#e1251b';
    g.beginPath(); g.arc(126, ch / 2, 72, 0, Math.PI * 2); g.stroke();
    g.fillStyle = '#102c5c'; g.fillRect(18, ch / 2 - 23, 216, 46);
    fitText(g, 'UNDERGROUND', 126, ch / 2 + 1, 190, 25, '#ffffff', 800);
    fitText(g, name.toUpperCase(), 268, subtitle ? ch * 0.42 : ch * 0.5, cw - 310, subtitle ? 82 : 92, '#ffffff', 800, 'left');
    if (subtitle) fitText(g, subtitle, 270, ch * 0.76, cw - 360, 30, '#a9c0dd', 700, 'left');
  });
}

function lineStripTexture(line, colour, stations) {
  return canvasTexture(1024, 160, (g, cw, ch) => {
    g.fillStyle = '#f4f2ec'; g.fillRect(0, 0, cw, ch);
    g.fillStyle = colour; g.fillRect(0, 0, cw, 14);
    fitText(g, `${line} line`, 26, 44, 320, 34, '#1a2430', 800, 'left');
    fitText(g, 'Selected stations · schematic', cw - 26, 44, 300, 24, '#445566', 700, 'right');
    const y = 102, left = 60, right = cw - 60, step = (right - left) / (stations.length - 1);
    g.strokeStyle = colour; g.lineWidth = 12; g.lineCap = 'round';
    g.beginPath(); g.moveTo(left, y); g.lineTo(right, y); g.stroke();
    stations.forEach((name, i) => {
      const x = left + i * step, hub = name === 'Wembley Park' || name === 'Baker Street';
      g.fillStyle = '#ffffff'; g.strokeStyle = hub ? '#111827' : colour; g.lineWidth = hub ? 6 : 4;
      g.beginPath(); g.arc(x, y, hub ? 13 : 8, 0, Math.PI * 2); g.fill(); g.stroke();
      g.save(); g.translate(x, y + 26); g.rotate(-0.48);
      fitText(g, name.toUpperCase(), 0, 0, Math.max(54, step * 1.3), hub ? 18 : Math.max(10, Math.min(15, step * 0.2)), hub ? '#111827' : '#3c4854', hub ? 900 : 700, 'left');
      g.restore();
    });
  });
}

function buildWorld(root) {
  const world = new THREE.Group();
  world.name = 'UndergroundWorld';
  const kit = new InteriorKit({ materials: {} });
  const W = (finish, color, x, y, z, w, h, d, ry = 0) => kit.ibox(finish, color, x, y, -z, w, h, d, ry);
  const WC = (finish, color, x, y, z, r, h, rx = 0, ry = 0, rz = 0) => kit.icyl(finish, color, x, y, -z, r, h, rx, ry, rz);
  const WR = (finish, color, x1, y1, z1, x2, y2, z2, r) => kit.irod(finish, color, x1, y1, -z1, x2, y2, -z2, r);
  const WS = (tex, x, y, z, w, h, ry = 0) => kit.sign(tex, x, y, -z, w, h, ry);

  // --------------------------------------------------------------- track bed
  const TRACK_TOP = 42, TRACK_BOTTOM = -1040;
  W('matte', 0x24272a, 0, -0.29, (TRACK_TOP + TRACK_BOTTOM) / 2, 14.4, 0.3, TRACK_TOP - TRACK_BOTTOM);
  for (const side of [-1, 1]) {
    const x = side * 4;
    for (const off of [-0.72, 0.72]) W('metal', 0x8d959b, x + off, -0.035, (TRACK_TOP + TRACK_BOTTOM) / 2, 0.08, 0.11, TRACK_TOP - TRACK_BOTTOM);
    W('satin', 0x7d7d75, x + side * 0.98, -0.015, (TRACK_TOP + TRACK_BOTTOM) / 2, 0.1, 0.1, TRACK_TOP - TRACK_BOTTOM);
    for (let z = TRACK_TOP - 2; z > TRACK_BOTTOM; z -= 1.4) {
      W('matte', 0x39332d, x, -0.135, z, 2.3, 0.07, 0.24);
    }
  }

  // ------------------------------------------------------- tunnel segments
  const HALF_PLATFORM = 43;
  function tunnel(zHi, zLo) {
    const len = zHi - zLo;
    if (len < 1.5) return;
    const mid = (zHi + zLo) / 2;
    W('matte', 0x2d3033, 0, 3.56, mid, 13.7, 0.18, len);
    for (const side of [-1, 1]) {
      const wx = side * 6.78;
      W('matte', 0x48433e, wx, 1.55, mid, 0.36, 3.65, len);
      W('matte', 0x313437, side * 6.56, 2.95, mid, 0.12, 0.16, len);
      W('matte', 0x7a5d36, side * 6.57, 1.9, mid, 0.14, 0.07, len);
      W('matte', 0x2c2e30, side * 6.57, 0.55, mid, 0.16, 0.28, len);
      for (let z = zHi - 0.8; z > zLo + 0.4; z -= 6.6) {
        W('matte', 0x303235, side * 6.56, 1.62, z, 0.13, 3.5, 0.28);
      }
      for (let z = zHi - 4; z > zLo + 1.5; z -= 12) {
        W('matte', 0x1c1e21, side * 6.52, 2.52, z, 0.12, 0.22, 1.5);
        W('glow', side > 0 ? 0xfff0d2 : 0xe7f1ff, side * 6.46, 2.52, z, 0.04, 0.13, 1.28);
      }
    }
  }
  let upper = TRACK_TOP;
  for (let i = 0; i < NAMES.length; i++) {
    const zStop = -140 * i;
    // Wembley Park (index 0) is open-air beneath Bridge Rd rather than in a tube bore;
    // the bore portal starts north/south at -70 m leaving Wembley Park sky-lit.
    if (i > 0) tunnel(upper, zStop + HALF_PLATFORM);
    else tunnel(-70, zStop - 10);
    upper = zStop - HALF_PLATFORM;
  }
  tunnel(upper, TRACK_BOTTOM);

  // ------------------------------------------------------------- stations
  const adverts = [
    ['See more', 'WITH THE TUBE', ['Wembley Park', 'Zone 4 · Jubilee & Metropolitan'], '#0e2d5d', '#f5c518'],
    ['Night Tube', 'FRIDAYS & SATURDAYS', ['Jubilee line', 'All night at weekends'], '#13262f', '#57b6e6'],
    ['Way out', 'WEMBLEY PARK', ['Olympic Way', 'Follow the signs for Wembley Stadium'], '#1a2b22', '#e8b64c'],
    ['Stand clear', 'OF THE PLATFORM EDGE', ['Please take care', 'Lifts available to all platforms'], '#351616', '#e1251b']
  ].map(([title, sub, lines, bg, accent]) => canvasTexture(512, 720, (g, cw, ch) => {
    g.fillStyle = bg; g.fillRect(0, 0, cw, ch);
    g.fillStyle = accent; g.fillRect(0, 0, cw, 16);
    fitText(g, title, cw / 2, 108, cw - 64, 74, '#ffffff', 900);
    fitText(g, sub, cw / 2, 172, cw - 74, 29, accent, 800);
    g.strokeStyle = accent; g.lineWidth = 14; g.beginPath(); g.arc(cw / 2, 372, 112, 0, Math.PI * 2); g.stroke();
    g.lineWidth = 8; g.beginPath(); g.arc(cw / 2, 372, 76, 0, Math.PI * 2); g.stroke();
    fitText(g, lines[0], cw / 2, 566, cw - 70, 36, '#ffffff', 800);
    fitText(g, lines[1], cw / 2, 620, cw - 80, 24, '#c9d6e2', 600);
  }));

  NAMES.forEach((name, index) => {
    const z = -140 * index;
    const isWembley = index === 0;
    const isBaker = index === BAKER_INDEX;
    const wallTint = isWembley ? 0xd8d7d1 : isBaker ? 0xe7dfd2 : 0xd1cfc7;
    const bandTint = isWembley ? 0x1c3c76 : isBaker ? 0x9b0058 : 0x2a4a63;
    // Wembley Park (index === 0) has 3 parallel island platforms (6 tracks), open sky cutting,
    // twin side brick retaining walls, island canopies & transfer footbridge + lift towers.
    if (isWembley) {
      for (const islandX of [-14.2, 0, 14.2]) {
        W('satin', 0xa9a8a2, islandX, -0.3, z - 12, 5.1, 0.6, 134);
        W('matte', 0x7f7d78, islandX, 0.004, z - 12, 5.06, 0.008, 134);
        for (const side of [-1, 1]) {
          W('satin', 0xd9b126, islandX + side * 2.23, 0.012, z - 12, 0.34, 0.02, 132);
        }
        // Butterfly canopy spine & glass/steel glazed canopy roof over each island
        W('satin', 0x9aa2aa, islandX, 3.85, z - 4, 4.1, 0.14, 74);
        for (let pz = -36; pz <= 28; pz += 10.6) {
          W('metal', 0x383e46, islandX, 1.9, z + pz, 0.22, 3.8, 0.22);
        }
      }
      // Extra outer cutting retaining walls & additional running rails for Platforms 1,2 and 5,6
      for (const tx of [-18.2, -10.2, 10.2, 18.2]) {
        for (const off of [-0.72, 0.72]) W('metal', 0x8d959b, tx + off, -0.035, z - 12, 0.08, 0.11, 136);
      }
      for (const wx of [-21.5, 21.5]) {
        W('matte', 0x6b5c52, wx, 2.2, z - 12, 0.8, 5.2, 140);
      }
      // Bridge Rd overbridge / high-level station transfer footbridge & 5 lift towers spanning islands
      W('satin', 0x5c646d, 0, 5.3, z + 18, 43, 0.7, 9.5);
      for (const liftX of [-14.2, -6.5, 0, 6.5, 14.2]) {
        W('satin', 0x8aa1b0, liftX, 2.7, z + 18, 2.2, 5.4, 2.2);
      }
    } else {
      // Enclosed sub-surface/deep-level platforms at Neasden..Baker Street
      W('satin', 0xa9a8a2, 0, -0.3, z, 5.1, 0.6, 86);
      W('matte', 0x7f7d78, 0, 0.004, z, 5.06, 0.008, 86);
      W('matte', 0x26282b, 0, 0.008, z, 0.16, 0.012, 86);
      for (const side of [-1, 1]) {
        W('satin', 0x26282b, side * 2.51, -0.2, z, 0.12, 0.42, 86);
        W('satin', 0xd9b126, side * 2.23, 0.012, z, 0.34, 0.02, 84.5);
        W('matte', 0xf0eee6, side * 2.01, 0.012, z, 0.075, 0.012, 84.5);
        for (let dz = -41.5; dz <= 41.5; dz += 1.12) {
          for (const off of [-0.095, 0.095]) W('matte', 0xb08c1e, side * 2.23 + off, 0.028, z + dz, 0.09, 0.018, 0.42);
        }
      }
      for (const side of [-1, 1]) {
        W('satin', wallTint, side * 6.78, 1.58, z, 0.36, 3.64, 86);
        W('satin', bandTint, side * 6.585, 2.86, z, 0.07, 0.42, 86);
        W('satin', 0x4c5156, side * 6.585, 0.24, z, 0.07, 0.48, 86);
        W('satin', 0x7b8085, side * 6.585, 2.62, z, 0.055, 0.05, 86);
        W('satin', 0x7b8085, side * 6.585, 0.5, z, 0.055, 0.05, 86);
        for (let dz = -40; dz <= 40; dz += 8.0) {
          W('satin', shadeHex(wallTint, 0.92), side * 6.585, 1.58, z + dz, 0.045, 3.0, 0.055);
        }
      }
      W('satin', 0x8e8d88, 0, 3.4, z, 13.0, 0.14, 86);
      W('matte', 0x9b9a94, 0, 3.31, z, 10.6, 0.06, 86);
      for (let dz = -39; dz <= 39; dz += 6.0) {
        W('satin', 0x474d53, 0, 3.22, z + dz, 12.9, 0.26, 0.3);
        for (const x of [-4.2, 0, 4.2]) {
          W('matte', 0x1d2023, x, 3.27, z + dz, 2.4, 0.08, 0.24);
          W('glow', 0xf3f7ff, x, 3.22, z + dz, 2.2, 0.035, 0.16);
        }
      }
      for (let dz = -38; dz <= 38; dz += 8.0) {
        for (const side of [-1, 1]) W('satin', index % 2 ? 0x8ba0b6 : 0x97a9bb, side * 6.6, 2.25, z + dz, 0.025, 0.22, 3.6);
      }
    }

    // Station name and roundel boards.
    const stationTex = roundelStation(name, isWembley ? 'Jubilee & Metropolitan lines · Zone 4'
      : index === NAMES.length - 1 ? 'Bakerloo · Circle · Hammersmith & City · Jubilee · Metropolitan · Zone 1'
      : 'Jubilee line · Metropolitan line connections');
    for (const side of [-1, 1]) {
      for (const dz of [isWembley ? 7 : -8, -27]) {
        WS(stationTex, side * 6.4, 2.08, z + dz, 4.4, 1.1, side > 0 ? -Math.PI / 2 : Math.PI / 2);
      }
      const ad = adverts[(index + (side > 0 ? 1 : 0)) % adverts.length];
      const adZ = z + 19;
      W('matte', 0x181b1f, side * 6.5, 1.48, adZ, 0.1, 2.26, 1.86);
      WS(ad, side * 6.42, 1.48, adZ, 1.68, 2.08, side > 0 ? -Math.PI / 2 : Math.PI / 2);
    }
    if (isBaker) {
      // The island is used by Metropolitan platforms 2 and 3. The other
      // sub-surface and deep-level platforms are identified rather than
      // pretending that this one island represents all ten platforms.
      for (const side of [-1, 1]) {
        const platform = side > 0 ? 3 : 2;
        const direction = side > 0 ? 'SOUTHBOUND · ALDGATE' : 'NORTHBOUND · FINCHLEY ROAD';
        const platformTex = canvasTexture(512, 256, (g, cw, ch) => {
          g.fillStyle = '#102c5c'; g.fillRect(0, 0, cw, ch);
          g.fillStyle = '#9b0058'; g.fillRect(0, 0, cw, 18);
          fitText(g, String(platform), 104, 132, 150, 142, '#ffffff', 900);
          fitText(g, 'METROPOLITAN', 320, 82, 350, 34, '#ffffff', 800);
          fitText(g, direction, 320, 148, 350, 25, '#d9e3f2', 700);
          fitText(g, 'BAKER STREET', 320, 202, 350, 25, '#d9e3f2', 700);
        });
        WS(platformTex, side * 6.42, 1.62, z + 12, 1.45, 1.45, side > 0 ? -Math.PI / 2 : Math.PI / 2);
      }
      const levelsTex = canvasTexture(1024, 256, (g, cw, ch) => {
        g.fillStyle = '#102c5c'; g.fillRect(0, 0, cw, ch);
        g.fillStyle = '#e1251b'; g.fillRect(0, 0, cw, 14);
        fitText(g, 'SUB-SURFACE 1–6  ·  DEEP LEVEL 7–10', cw / 2, 66, cw - 70, 42, '#ffffff', 800);
        fitText(g, 'Circle / H&C 5–6  ·  Bakerloo 8–9  ·  Jubilee 7 & 10', cw / 2, 132, cw - 90, 30, '#d9e3f2', 700);
        fitText(g, 'DEEP-LEVEL ACCESS: ESCALATORS ONLY', cw / 2, 198, cw - 90, 28, '#ffd166', 800);
      });
      WS(levelsTex, 0, 2.08, z - 35, 4.2, 1.05, 0);
    }

    // Double-sided hanging station signs, visible along the platform.
    const hangTex = canvasTexture(1024, 192, (g, cw, ch) => {
      g.fillStyle = '#0e2347'; g.fillRect(0, 0, cw, ch);
      g.fillStyle = '#e1251b'; g.fillRect(0, 0, cw, 12);
      g.lineWidth = 22; g.strokeStyle = '#e1251b'; g.beginPath(); g.arc(118, ch / 2 + 4, 58, 0, Math.PI * 2); g.stroke();
      g.fillStyle = '#0e2347'; g.fillRect(34, ch / 2 - 17, 170, 36);
      fitText(g, 'UNDERGROUND', 118, ch / 2 + 5, 146, 19, '#ffffff', 800);
      fitText(g, name.toUpperCase(), 248, ch * 0.44, cw - 290, 70, '#ffffff', 800, 'left');
      fitText(g, index === NAMES.length - 1 ? 'Zone 1  ·  change for five lines' : 'Jubilee line  ·  Metropolitan line', 250, ch * 0.77, cw - 340, 27, '#b7ccef', 700, 'left');
    });
    for (const dz of [-15, 26]) {
      W('matte', 0x101418, 0, 3.02, z + dz, 4.5, 0.86, 0.08);
      WS(hangTex, 0, 3.02, z + dz + 0.05, 4.36, 0.78, 0);
      WS(hangTex, 0, 3.02, z + dz - 0.05, 4.36, 0.78, Math.PI);
      for (const dx of [-1.8, 1.8]) WR('metal', 0x7a838b, dx, 3.46, z + dz, dx, 3.12, z + dz, 0.02);
    }
    // Departure indicator facing the platform centre.
    const depTex = canvasTexture(768, 256, (g, cw, ch) => {
      g.fillStyle = '#080c11'; g.fillRect(0, 0, cw, ch);
      g.fillStyle = '#111c27'; g.fillRect(0, 0, cw, 46);
      fitText(g, `${name.toUpperCase()} · NEXT TRAINS`, 22, 25, cw - 44, 26, '#ffe6a8', 800, 'left');
      const rows = isWembley
        ? [['4', 'Jubilee', 'Stratford via Neasden', '1 min', '#7b858f'], ['3', 'Jubilee', 'Stanmore via Kingsbury', '2 min', '#7b858f'], ['5', 'Metropolitan', 'Aldgate via Finchley Rd', '3 min', '#9b0058'], ['2', 'Metropolitan', 'Uxbridge / Watford', '4 min', '#9b0058']]
        : index === BAKER_INDEX
          ? [['3', 'Metropolitan', 'Aldgate · southbound', '2 min', '#9b0058'], ['2', 'Metropolitan', 'Uxbridge / Watford · northbound', '4 min', '#9b0058'], ['5', 'Circle / H&C', 'Eastbound', '3 min', '#ffd100'], ['7', 'Jubilee', 'Stratford · southbound', '2 min', '#7b858f']]
          : [['S', 'Southbound', index < BAKER_INDEX ? NAMES[index + 1] : 'Baker Street', '1 min', '#7b858f'], ['N', 'Northbound', index > 0 ? NAMES[index - 1] : 'Kingsbury', '3 min', '#7b858f']];
      rows.forEach(([p, line, dest, wait, colour], i) => {
        const y = 58 + i * 46;
        g.fillStyle = colour; g.fillRect(16, y, 44, 38);
        fitText(g, p, 38, y + 20, 40, 28, '#ffffff', 900);
        fitText(g, line, 74, y + 10, 200, 17, '#9fb0be', 600, 'left');
        fitText(g, dest, 74, y + 28, 360, 23, '#ffffff', 800, 'left');
        fitText(g, wait, cw - 18, y + 20, 86, 24, '#ffd166', 800, 'right');
      });
    });
    W('matte', 0x151a1f, 0, 2.97, z - 7.2, 3.2, 0.88, 0.14);
    WS(depTex, 0, 2.97, z - 7.1, 3.05, 0.8, 0);
    for (const dx of [-1.2, 1.2]) WR('metal', 0x7a838b, dx, 3.34, z - 7.2, dx, 3.07, z - 7.2, 0.02);

    // Perch benches, help point and litter bins.
    for (const side of [-1, 1]) {
      for (const dz of [-33, -19, 19, 33]) {
        const bx = side * 1.68, bz = z + dz;
        for (const d of [-0.52, 0, 0.52]) {
          W('satin', 0x5d6670, bx, 0.44, bz + d, 0.46, 0.055, 0.44);
          W('satin', 0x5d6670, bx + side * 0.19, 0.72, bz + d, 0.065, 0.5, 0.44);
          W('matte', 0x3c434b, bx, 0.22, bz + d, 0.07, 0.44, 0.34);
        }
        WR('metal', 0x9aa3aa, bx + side * 0.13, 0.66, bz - 0.75, bx + side * 0.13, 0.66, bz + 0.75, 0.03);
      }
      W('satin', 0x193d79, side * 1.92, 1.08, z - 11.5, 0.36, 2.16, 0.3);
      W('glow', 0xf5c518, side * 1.92, 2.02, z - 11.34, 0.34, 0.22, 0.04);
      W('glow', 0x5bc9ff, side * 1.92, 1.3, z - 11.32, 0.1, 0.1, 0.04);
      WC('satin', 0x335c61, side * 1.9, 0.46, z + 13.0, 0.23, 0.92);
      W('matte', 0x1b1e20, side * 1.9, 0.95, z + 13.0, 0.5, 0.08, 0.5);
    }
  });

  kit.flush(world);
  world.add(kit.group);
  return { world, kit };
}

// --------------------------------------------------------------------- car

function buildCar() {
  const car = new THREE.Group();
  car.name = 'TubeCarriage';
  const kit = new InteriorKit({ materials: {} });
  const C = (finish, color, x, y, z, w, h, d, ry = 0) => kit.ibox(finish, color, x, y, -z, w, h, d, ry);
  const CC = (finish, color, x, y, z, r, h, rx = 0, ry = 0, rz = 0) => kit.icyl(finish, color, x, y, -z, r, h, rx, ry, rz);
  const CR = (finish, color, x1, y1, z1, x2, y2, z2, r) => kit.irod(finish, color, x1, y1, -z1, x2, y2, -z2, r);
  const CS = (tex, x, y, z, w, h, ry = 0) => kit.sign(tex, x, y, -z, w, h, ry);

  const DOOR_Z = [-10.5, -3.5, 3.5, 10.5], DOOR_HALF = 0.72;
  const bodyWall = 0xd6dadd, lower = 0x1d345a, seatBlue = 0x234b83, seatDark = 0x1a3763, yellow = 0xe5b520;

  // Shell.
  C('matte', 0x2e3339, 0, -0.04, 0, 2.76, 0.08, 28.9);
  C('matte', 0xe6e8e7, 0, 2.42, 0, 2.78, 0.06, 28.9);
  for (const side of [-1, 1]) {
    C('satin', 0xb8c0c6, side * 1.25, 2.33, 0, 0.3, 0.11, 28.9);
    C('satin', 0xd8dcdf, side * 1.46, 2.15, 0, 0.08, 0.54, 28.9);
  }
  for (const x of [-0.62, 0.62]) {
    for (const z of [-12, -8.6, -5.2, -1.8, 1.8, 5.2, 8.6, 12]) {
      C('matte', 0xaeb5ba, x, 2.385, z, 0.26, 0.025, 2.65);
      C('glow', 0xf7fbff, x, 2.365, z, 0.18, 0.022, 2.46);
    }
  }
  for (const z of [-11.5, 0, 11.5]) C('matte', 0x9aa1a6, 0, 2.382, z, 0.5, 0.03, 0.72);

  // Side windows are real glass panes so tunnel lights and platforms move
  // past them during the ride.
  const windowGlass = new THREE.MeshBasicMaterial({
    color: 0x9fc5d8, transparent: true, opacity: 0.2, side: THREE.DoubleSide, depthWrite: false
  });
  const redMat = new THREE.MeshStandardMaterial({ color: 0xc71f2c, roughness: 0.44, metalness: 0.08, envMapIntensity: 0.65 });
  const doorGlassMat = new THREE.MeshStandardMaterial({
    color: 0x2a4458, roughness: 0.08, metalness: 0, transparent: true, opacity: 0.34,
    envMapIntensity: 1.2, depthWrite: false
  });
  const leafRedGeo = mergedBoxGeometry([
    [0, 0.45, 0, 0.045, 0.86, 0.72],
    [0, 1.85, 0, 0.045, 0.14, 0.72],
    [0, 1.34, -0.30, 0.045, 1.06, 0.12],
    [0, 1.34, 0.30, 0.045, 1.06, 0.12]
  ]);
  const leafGlassGeo = new THREE.BoxGeometry(0.018, 1.0, 0.48);
  const leafSealGeo = new THREE.BoxGeometry(0.052, 0.03, 0.72);
  const sealMat = new THREE.MeshStandardMaterial({ color: 0x1a1c1f, roughness: 0.85 });

  const doors = [];
  const regions = [[-14.42, DOOR_Z[0] - DOOR_HALF], [DOOR_Z[0] + DOOR_HALF, DOOR_Z[1] - DOOR_HALF],
    [DOOR_Z[1] + DOOR_HALF, DOOR_Z[2] - DOOR_HALF], [DOOR_Z[2] + DOOR_HALF, DOOR_Z[3] - DOOR_HALF],
    [DOOR_Z[3] + DOOR_HALF, 14.42]];

  for (const side of [-1, 1]) {
    for (const [z0, z1] of regions) {
      const L = z1 - z0, zm = (z0 + z1) / 2;
      C('satin', lower, side * 1.42, 0.44, zm, 0.07, 0.88, L);
      C('satin', seatDark, side * 1.39, 0.06, zm, 0.1, 0.12, L);
      C('satin', bodyWall, side * 1.42, 0.99, zm, 0.085, 0.1, L);
      C('satin', bodyWall, side * 1.42, 2.2, zm, 0.07, 0.32, L);
      C('matte', 0x20252a, side * 1.4, 1.02, zm, 0.085, 0.045, L - 0.14);
      for (const z of [z0 + 0.1, z1 - 0.1]) C('satin', bodyWall, side * 1.42, 1.5, z, 0.085, 2.1, 0.2);
      const pane = new THREE.Mesh(new THREE.PlaneGeometry(L - 0.46, 0.92), windowGlass);
      pane.position.set(side * 1.435, 1.49, zm);
      pane.rotation.y = Math.PI / 2;
      pane.renderOrder = 2;
      car.add(pane);
      const seatL = L - 0.34;
      C('matte', 0x1a222d, side * 1.04, 0.27, zm, 0.68, 0.52, seatL);
      C('satin', 0x182d4f, side * 0.73, 0.43, zm, 0.08, 0.15, seatL);
      const n = Math.max(1, Math.floor((seatL - 0.1) / 0.86));
      const pitch = (seatL - 0.1) / n;
      for (let i = 0; i < n; i++) {
        const z = zm - seatL / 2 + 0.05 + pitch * (i + 0.5);
        const tint = i % 3 === 1 ? 0x274f8a : seatBlue;
        C('fabric', tint, side * 1.02, 0.5, z, 0.64, 0.12, pitch - 0.025);
        C('fabric', i % 4 === 2 ? 0x2c5a9a : tint, side * 1.285, 0.84, z, 0.13, 0.54, pitch - 0.025);
        C('satin', 0x17325a, side * 1.28, 1.13, z, 0.16, 0.055, pitch - 0.025);
        C('satin', 0x5c81b5, side * 1.212, 0.92, z, 0.018, 0.05, pitch * 0.42);
      }
      CR('gloss', yellow, side * 1.22, 1.56, z0 + 0.28, side * 1.22, 1.56, z1 - 0.28, 0.022);
      for (const z of [z0 + 0.24, z1 - 0.24]) CC('gloss', yellow, side * 1.08, 1.21, z, 0.024, 2.42);
      C('matte', 0x242a30, side * 1.41, 1.98, zm, 0.085, 0.05, L - 0.2);
    }
    for (const dz of DOOR_Z) {
      C('satin', bodyWall, side * 1.42, 2.16, dz, 0.075, 0.5, DOOR_HALF * 2 + 0.04);
      C('matte', 0x1f252b, side * 1.4, 2.08, dz, 0.08, 0.06, DOOR_HALF * 2);
      for (const pz of [dz - DOOR_HALF - 0.05, dz + DOOR_HALF + 0.05]) {
        C('satin', bodyWall, side * 1.42, 1.28, pz, 0.09, 2.04, 0.11);
        CC('gloss', yellow, side * 1.09, 1.21, dz + Math.sign(pz - dz) * (DOOR_HALF + 0.07), 0.024, 2.42);
      }
      C('satin', 0xb21f2a, side * 1.16, 0.013, dz, 0.44, 0.022, DOOR_HALF * 2);
      C('matte', 0x1b1d20, side * 1.39, 2.01, dz, 0.06, 0.09, 0.24);
      C('glow', 0x62d889, side * 1.355, 2.01, dz - 0.05, 0.02, 0.035, 0.06);
      C('glow', 0xffc04f, side * 1.355, 2.01, dz + 0.05, 0.02, 0.035, 0.06);
      const entry = { z: dz, side, leaves: [] };
      for (const dir of [-1, 1]) {
        const leaf = new THREE.Group();
        const red = new THREE.Mesh(leafRedGeo, redMat);
        const glass = new THREE.Mesh(leafGlassGeo, doorGlassMat);
        glass.position.set(0, 1.34, 0);
        glass.renderOrder = 1;
        const seal = new THREE.Mesh(leafSealGeo, sealMat);
        seal.position.set(0, 0.03, 0);
        leaf.add(red, glass, seal);
        const baseZ = dz + dir * 0.36;
        leaf.position.set(side * 1.385, 0, baseZ);
        car.add(leaf);
        entry.leaves.push({ mesh: leaf, baseZ, dir });
      }
      doors.push(entry);
    }
  }

  // Ceiling yellow grab rails and hanging hand loops.
  for (const side of [-1, 1]) {
    CR('gloss', yellow, side * 0.88, 2.04, -14.1, side * 0.88, 2.04, 14.1, 0.025);
    for (let z = -13.2; z <= 13.2; z += 1.2) {
      C('gloss', yellow, side * 0.88, 1.93, z, 0.034, 0.16, 0.034);
      C('gloss', yellow, side * 0.88, 1.85, z, 0.15, 0.03, 0.04);
    }
  }

  // Gangway ends and route diagrams.
  const jubileeStrip = lineStripTexture('Jubilee', '#7b858f', ['Wembley Park', 'Neasden', 'Dollis Hill', 'Willesden Green', 'Kilburn', 'West Hampstead', 'Finchley Road', 'Swiss Cottage', "St John's Wood", 'Baker Street', 'Bond Street', 'Stratford']);
  const metStrip = lineStripTexture('Metropolitan', '#9b0058', ['Uxbridge', 'Harrow-on-the-Hill', 'Preston Road', 'Wembley Park', 'Neasden', 'Dollis Hill', 'Willesden Green', 'Kilburn', 'West Hampstead', 'Finchley Road', 'Baker Street', 'Great Portland Street', 'Aldgate']);
  const routeSigns = [];
  for (const end of [-1, 1]) {
    const z = end * 14.42;
    C('satin', 0x1b2535, 0, 1.21, z, 2.76, 2.4, 0.1);
    C('satin', 0x2c394a, 0, 1.12, z - end * 0.06, 0.92, 2.0, 0.06);
    C('satin', 0x263c4f, 0, 1.52, z - end * 0.1, 0.48, 0.8, 0.03);
    C('matte', 0x141b24, 0, 1.12, z - end * 0.1, 0.76, 0.05, 0.03);
    C('gloss', yellow, 0.32, 1.05, z - end * 0.11, 0.035, 0.24, 0.04);
    const lowerSign = CS(end < 0 ? jubileeStrip : metStrip, 0, 1.96, z - end * 0.075, 2.15, 0.34, end < 0 ? 0 : Math.PI);
    const upperSign = CS(end < 0 ? metStrip : jubileeStrip, 0, 2.3, z - end * 0.075, 2.15, 0.34, end < 0 ? 0 : Math.PI);
    routeSigns.push(
      { mesh: lowerSign, line: end < 0 ? 'Jubilee' : 'Metropolitan' },
      { mesh: upperSign, line: end < 0 ? 'Metropolitan' : 'Jubilee' }
    );
    const carNum = canvasTexture(256, 96, (g, cw, ch) => {
      g.fillStyle = '#1a2432'; g.fillRect(0, 0, cw, ch);
      fitText(g, `WALKTHROUGH CAR · ${end < 0 ? 'FRONT' : 'REAR'}`, cw / 2, ch / 2 + 1, cw - 24, 28, '#e8edf2', 800);
    });
    CS(carNum, end < 0 ? -0.78 : 0.78, 2.16, z - end * 0.075, 0.86, 0.3, end < 0 ? 0 : Math.PI);
  }
  for (const side of [-1, 1]) C('satin', 0x7b858f, side * 1.375, 2.34, 0, 0.03, 0.045, 28.4);

  const l1 = new THREE.PointLight(0xfff2df, 7.5, 11.5, 2); l1.position.set(0, 2.08, -7.2); car.add(l1);
  const l2 = new THREE.PointLight(0xfff2df, 7.5, 11.5, 2); l2.position.set(0, 2.08, 7.2); car.add(l2);
  kit.flush(car);
  car.add(kit.group);
  return { car, doors, routeSigns };
}

// -------------------------------------------------------------------- Tube

export class Tube {
  constructor(p, on) {
    this.p = p;
    this.world = null;
    this.car = null;
    this.doors = [];
    this.externalCars = null;
    this.routeSigns = [];
    // Street geometry hidden while the Underground is open and restored when
    // the visitor steps back out. Lights and a sky sphere stay as they are.
    this.street = p.root.children.filter(o => !o.isLight && o.geometry?.type !== 'SphereGeometry');
    this.mode = 'street';
    this.continuous = false;
    registerIcons(['train-front', 'arrow-left-right', 'log-out']);
    this.info = addText('', {
      top: 'calc(env(safe-area-inset-top) + 18px)', left: '50%', transform: 'translateX(-50%)',
      background: '#0b2041ee', color: 'white', padding: '12px 20px', borderRadius: '16px',
      whiteSpace: 'pre', textAlign: 'center', pointerEvents: 'none'
    });
    this.info.classList.add('tube-info');
    this.actions = ['train-front', 'arrow-left-right', 'log-out'].map((icon, i) => addButton({
      icon, label: ['Enter Wembley Park platforms', 'Change platform', 'Exit to the street'][i],
      onPress: () => this.act(i),
      style: {
        position: 'absolute', right: '20px', bottom: `calc(env(safe-area-inset-bottom) + ${30 + i * 68}px)`,
        width: '56px', height: '56px', backgroundColor: ['#ce1743', '#253c67', '#213551'][i]
      }
    }));
    on(window, 'keydown', e => {
      if (this.p.teleport?.isOpen || this.p.localMap?.isOpen) return;
      const i = ['KeyT', 'KeyC', 'KeyX'].indexOf(e.code);
      if (i >= 0 && !e.repeat) this.act(i);
    });
    this.show();
  }

  get side() {
    return (this.met ? 1 : -1) * (this.back ? -1 : 1);
  }

  get home() {
    return !this.stop;
  }

  get destinationIndex() {
    return this.back ? 0 : BAKER_INDEX;
  }

  get nextStationIndex() {
    const end = this.destinationIndex;
    return this.back ? Math.max(end, this.stop - 1) : Math.min(end, this.stop + 1);
  }

  get currentPlatform() {
    if (this.stop === BAKER_INDEX) {
      if (this.met) return this.back ? 2 : 3;
      return this.back ? 10 : 7;
    }
    if (this.home) return this.met ? 5 : 4;
    if (this.back) return this.met ? 2 : 3;
    return this.met ? 5 : 4;
  }

  show() {
    const m = this.mode, street = m === 'street', platform = m === 'platform', arrived = m === 'arrived';
    const home = this.home, atBaker = this.stop === NAMES.length - 1;
    this.actions[0].hidden = !(street || platform || arrived);
    this.actions[1].hidden = !platform;
    this.actions[2].hidden = !(platform && (home || atBaker));
    this.actions[0].setAttribute('aria-label', street ? (bakerStreetAt(this.p.x, this.p.s) ? 'Enter Baker Street Underground platforms' : 'Enter Wembley Park Underground platforms') : arrived ? 'Step onto the platform' : 'Board train');
    this.actions[1].setAttribute('aria-label', platform && home && !this.back ? 'Change line' : 'Change platform / direction');
    this.actions[2].setAttribute('aria-label', atBaker ? 'Exit to Baker Street & Marylebone Road' : 'Exit to the street');
    this.info.hidden = street;
    this.p.bar.hidden = !street;
    if (this.p.pad) this.p.pad.hidden = !street && !platform;
    if (this.p.sprintButton) this.p.sprintButton.hidden = !street;
    if (street) return;
    const hint = key => this.p.touch ? '' : key + ' ';
    const line = this.met ? 'Metropolitan' : 'Jubilee';
    const nextName = NAMES[this.nextStationIndex];
    const destinationName = NAMES[this.destinationIndex];
    if (platform) {
      if (home) {
        this.info.textContent = `${line} line · Southbound\nPlatform ${this.currentPlatform} · Next stop ${nextName}\n${hint('T')}Board · ${hint('C')}Change line · ${hint('X')}Exit`;
      } else if (this.back) {
        this.info.textContent = `${line} line · ${NAMES[this.stop]}\nNorthbound · Platform ${this.currentPlatform} · ${hint('T')}Board to Wembley Park${atBaker ? ` · ${hint('X')}Exit to Marylebone Rd` : ''}\n${hint('C')}Change platform`;
      } else {
        const platformLabel = atBaker
          ? `Platform ${this.currentPlatform} · ${this.met ? 'Metropolitan' : 'Jubilee'} southbound`
          : `${this.currentPlatform === 4 ? 'Jubilee' : 'Metropolitan'} southbound platform`;
        this.info.textContent = `${line} line · ${NAMES[this.stop]}\n${platformLabel} · ${hint('T')}Board return to Wembley Park${atBaker ? ` · ${hint('X')}Exit to Marylebone Rd` : ''}\n${hint('C')}Change platform`;
      }
    } else if (m === 'board') {
      this.info.textContent = `${line} line\nBoarding for ${destinationName}…`;
    } else if (m === 'ride') {
      this.info.textContent = `${line} line\nNext stop: ${nextName}\nDrag to look around`;
    } else if (m === 'arrived') {
      this.info.textContent = `${line} line · ${NAMES[this.stop]}\nArrived · ${this.continuous ? `${hint('T')}Continue to ${nextName}` : `${hint('T')}Step onto platform`}`;
    } else if (m === 'leave') {
      this.info.textContent = `${line} line · ${NAMES[this.stop]}\nStepping onto the platform…`;
    }
  }

  buildRailway() {
    const p = this.p;
    const built = buildWorld(p.root);
    const ride = buildCar();
    // 2019 consists: eight S8 cars on the Metropolitan line and seven
    // 1996-stock cars on the Jubilee line. Only the walkthrough car is detailed.
    const dummyGeo = new THREE.BoxGeometry(2.74, 2.66, 22.8);
    const dummyMat = new THREE.MeshStandardMaterial({ color: 0xd6dadd, roughness: 0.55, metalness: 0.25 });
    const stripeMat = new THREE.MeshStandardMaterial({ color: 0x7b858f, roughness: 0.6 });
    const stripeGeo = new THREE.BoxGeometry(2.78, 0.58, 22.82);
    this.externalStripeMat = stripeMat;
    this.externalCars = [];
    for (let i = 0; i < 7; i++) {
      const ext = new THREE.Group();
      const body = new THREE.Mesh(dummyGeo, dummyMat);
      body.position.y = 1.24;
      const band = new THREE.Mesh(stripeGeo, stripeMat);
      band.position.y = 0.42;
      ext.add(body, band);
      ride.car.add(ext);
      this.externalCars.push(ext);
    }
    built.world.add(ride.car);
    built.world.visible = false;
    p.root.add(built.world);
    this.world = built.world;
    this.car = ride.car;
    this.doors = ride.doors;
    this.routeSigns = ride.routeSigns;
    this.updateConsist();
  }

  updateConsist() {
    if (!this.externalCars) return;
    const cars = this.met ? 8 : 7;
    const mainIndex = Math.floor(cars / 2);
    const slots = Array.from({ length: cars }, (_, i) => i).filter(i => i !== mainIndex);
    this.externalCars.forEach((car, index) => {
      const visible = index < cars - 1;
      car.visible = visible;
      if (visible) car.position.z = (slots[index] - mainIndex) * 26.5;
    });
    this.externalStripeMat?.color.setHex(this.met ? 0x9b0058 : 0x7b858f);
    for (const { mesh, line } of this.routeSigns || []) {
      mesh.visible = (line === 'Metropolitan') === !!this.met;
    }
  }

  exitToStreet() {
    const p = this.p;
    const atBaker = this.stop === NAMES.length - 1;
    if (this.world) this.world.visible = false;
    this.street.forEach(o => o.visible = true);
    this.mode = 'street';
    this.elapsed = 0;
    p.release();
    if (atBaker) {
      p.free = 1;
      p.x = BAKER_ENTRIES[0].x;
      p.s = BAKER_ENTRIES[0].s;
      p.y = p.groundAt(p.x, p.s);
      p.v = 0;
    }
    p.yaw = 0; p.pitch = 0.055;
    this.show();
  }

  stand() {
    // Back at Wembley, the platform reopens as a southbound departure; at an
    // outbound station the next T boards the northbound return.
    this.updateConsist();
    this.continuous = false;
    if (this.stop === 0) this.back = false;
    this.mode = 'platform';
    this.elapsed = 0;
    this.p.release();
    this.p.pitch = -0.1;
    this.p.yaw = this.side * 0.18;
    this.p.game.postfx?.reset();
    this.x = 0; this.z = 3;
    this.show();
  }

  act(i) {
    const p = this.p;
    if (this.actions[i].hidden) return;
    if (p.done && this.mode === 'street') return;
    if (this.mode === 'street') {
      if (i !== 0) return;
      if (!this.world) this.buildRailway();
      const fromBaker = bakerStreetAt(p.x, p.s);
      this.street.forEach(o => o.visible = false);
      this.world.visible = true;
      if (p.tip) p.tip.hidden = true;
      if (p.prompt) p.prompt.hidden = true;
      if (p.doorButton) p.doorButton.hidden = true;
      this.met = fromBaker;
      this.back = fromBaker;
      this.stop = fromBaker ? NAMES.length - 1 : 0;
      this.stand();
      return;
    }
    if (i === 2) { this.exitToStreet(); return; }
    if (i === 1) {
      if (this.mode !== 'platform') return;
      if (!this.stop && !this.back) this.met = !this.met;
      else this.back = !this.back;
      this.stand();
      return;
    }
    // i === 0: board, or step off an arrived train.
    if (this.mode === 'platform') {
      if (this.stop !== 0 && !this.back) this.back = true;
      this.continuous = true;
      this.mode = 'board';
      this.elapsed = 0;
      p.release();
      p.pitch = -0.12;
      p.yaw = this.side * 1.57;
      this.show();
      return;
    }
    if (this.mode === 'arrived') {
      if (this.continuous) {
        this.mode = 'ride';
        this.elapsed = 0;
        p.yaw = this.side * 1.05;
        this.show();
        return;
      }
      this.mode = 'leave';
      this.elapsed = 0;
      p.release();
      p.pitch = -0.12;
      p.yaw = this.side * -1.57;
      this.show();
    }
  }

  update(dt, a, b) {
    const p = this.p, m = this.mode;
    if (m === 'street') {
      const nearBakerSubway = nearBakerEntry(p.x, p.s);
      if (nearBakerSubway && this.actions[0].hidden) this.actions[0].setAttribute('aria-label', 'Enter Baker Street Underground platforms');
      this.actions[0].hidden = p.done || (p.s > 7 && !nearBakerSubway);
      return false;
    }
    this.elapsed = (this.elapsed || 0) + dt;
    const t = this.elapsed, k = this.side, c = p.game.camera;

    if (m === 'platform') {
      const speed = dt * 3.2 / Math.max(1, Math.hypot(a, b));
      this.x = clamp(this.x + speed * (a * Math.cos(p.yaw) + b * Math.sin(p.yaw)), -2.0, 2.0);
      this.z = clamp(this.z + speed * (a * Math.sin(p.yaw) - b * Math.cos(p.yaw)), -38.0, 38.0);
    }

    let z = -140 * this.stop, x = k * 4, local = 3, open = 1;
    if (m === 'platform') {
      x = this.x; local = this.z; open = 1;
    } else if (m === 'board') {
      const f = Math.min(1, t);
      x = this.x * (1 - f) + k * 4 * clamp(t - 1, 0, 1);
      local = this.z * (1 - f) + 3 * f;
      open = clamp(3 - t, 0, 1);
      if (t >= 3) {
        this.mode = 'ride';
        this.elapsed = 0;
        p.yaw = k * 1.05;
        this.show();
      }
    } else if (m === 'ride') {
      const end = this.destinationIndex;
      const next = this.nextStationIndex;
      const duration = this.met ? 5 : 3;
      const f = Math.min(1, t / duration);
      const fromZ = z;
      z = fromZ + (-140 * next - fromZ) * (0.5 - 0.5 * Math.cos(Math.PI * f));
      open = 0;
      if (f === 1) {
        this.stop = next;
        this.continuous = next !== end;
        this.mode = 'arrived';
        this.elapsed = 0;
        p.yaw = -k * 1.57;
        this.show();
      }
    } else if (m === 'arrived') {
      open = Math.min(1, t * 1.6);
    } else if (m === 'leave') {
      x *= 1 - Math.min(1, t);
      open = 1;
      if (t >= 1) {
        this.stand();
        x = this.x; local = this.z; z = -140 * this.stop; open = 1;
      }
    }

    if (this.car) this.car.position.set(k * 4, 0, z);
    const slide = 0.68 * open;
    for (const d of this.doors) {
      const amount = d.side === -k ? slide : 0;
      for (const leaf of d.leaves) leaf.mesh.position.z = leaf.baseZ + leaf.dir * amount;
    }
    c.position.set(x, 1.56, z + local);
    c.rotation.set(p.pitch, -p.yaw, 0, 'YXZ');
    return true;
  }
}
