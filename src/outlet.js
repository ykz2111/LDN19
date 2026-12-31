import * as THREE from 'three';
import { groundContacts, isMetricSurface, metricBoxes } from './surfaceBoxes.js';
import { terrainY, minFootprintY } from './coords.js';
import {
  OUTLET_FRONT, OUTLET_BACK, OUTLET_X0, OUTLET_X1, OUTLET_GROUND_H, OUTLET_TERRACE_H,
  OUTLET_UPPER_H, OUTLET_PORTAL, OUTLET_UNITS, OUTLET_TERRACE_SIGN
} from './outletPlan.js';
import { registerWorldSpeakers } from './venueMusic.js';

// Real-world aligned London Designer Outlet (3-storey open-air shopping centre
// + 9-screen Cineworld at Wembley Park Boulevard, ~330..426 m W, 668..724 m S).
// Preserves all four walkable first-row units and signage cleanly seated on terrain.
export function buildOutlet(scene, paint, S) {
  const F = OUTLET_FRONT, X0 = OUTLET_X0, X1 = OUTLET_X1;
  const G = OUTLET_GROUND_H, TERR = OUTLET_TERRACE_H, TOP = OUTLET_UPPER_H;
  const groundY = terrainY((X0 + X1) * 0.5, F);
  const subY = minFootprintY([[X0, F], [X1, F], [X1, OUTLET_BACK], [X0, OUTLET_BACK]], 0.85) - groundY;
  const cube = new THREE.BoxGeometry(), rows = [], walls = [];

  function push(x, y, s, w, h, d, color, key = 'paint') {
    const matrix = new THREE.Matrix4().set(w, 0, 0, x, 0, h, 0, groundY + y, 0, 0, d, -s, 0, 0, 0, 1);
    rows.push([matrix, color, key]);
  }
  function flush() {
    if (!rows.length) return;
    const groups = new Map();
    for (const entry of rows) {
      let list = groups.get(entry[2]);
      if (!list) groups.set(entry[2], list = []);
      list.push(entry);
    }
    for (const [key, list] of groups) {
      if (S[key] && isMetricSurface(key)) {
        scene.add(metricBoxes(cube, S[key], list));
        continue;
      }
      const mesh = new THREE.InstancedMesh(cube, S[key] || S.paint, list.length);
      list.forEach(([matrix, color], i) => {
        mesh.setMatrixAt(i, matrix);
        mesh.setColorAt(i, new THREE.Color(color));
      });
      mesh.instanceMatrix.setUsage(THREE.StaticDrawUsage);
      if (mesh.instanceColor) mesh.instanceColor.setUsage(THREE.StaticDrawUsage);
      mesh.computeBoundingSphere();
      scene.add(mesh);
    }
    rows.length = 0;
  }

  function block(x0, x1, y0, y1, front, depth, color, key = 'paint') {
    push((x0 + x1) / 2, (y0 + y1) / 2, front + depth / 2, x1 - x0, y1 - y0, depth, color, key);
  }

  function signTexture(w, h, text, bg, fg, font = 'bold 74px Arial') {
    const W = Math.max(256, Math.min(1024, Math.round(128 * w / h)));
    return paint(W, 128, g => {
      g.fillStyle = bg; g.fillRect(0, 0, W, 128);
      g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.font = font; g.fillText(text, W / 2, 68, W * 0.92);
    });
  }

  function signPlane(texture, x, y, s, w, h, ry = 0) {
    const material = new THREE.MeshBasicMaterial({ map: texture, side: ry ? THREE.DoubleSide : THREE.FrontSide });
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), material);
    mesh.position.set(x, groundY + y, -s);
    mesh.rotation.y = ry;
    scene.add(mesh);
    return mesh;
  }

  function label(x, y, s, w, h, text, bg, fg, ry = 0, font) {
    return signPlane(signTexture(w, h, text, bg, fg, font), x, y, s, w, h, ry);
  }

  function verticalTexture(text, bg, fg) {
    return paint(128, 512, g => {
      g.fillStyle = bg; g.fillRect(0, 0, 128, 512);
      g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.font = 'bold 52px Arial';
      const chars = [...text.toUpperCase()];
      const step = 480 / chars.length;
      chars.forEach((ch, i) => g.fillText(ch, 64, 22 + step * (i + 0.5), 112));
    });
  }

  // ------------------------------------------------------------ real LDO 3-storey retail massing + Cineworld
  // Ground + Level 1 open-air restaurant terrace + Level 2 cinema / flagship retail deck
  const depth = OUTLET_BACK - F;
  block(X0, X1, subY, G, F + 0.25, depth - 0.25, 0x2a2d31, 'paint-matte');
  block(X0, X1, G, TERR, F + 0.62, depth - 0.62, 0x23272c, 'paint-matte');
  block(X0 + 1.5, X1 - 1.5, TERR, TOP, F + 0.4, depth - 2.0, 0x8b6a56, 'brick-red');
  block(X0 + 1.5, X1 - 1.5, TOP, TOP + 0.45, F + 0.34, depth - 1.8, 0x4b5158, 'metal-dark');

  // 9-screen Cineworld upper box perched behind Level 2 (south half s = 694..724)
  block(X0 + 12, X1 - 8, TOP, TOP + 4.4, F + 26, depth - 26, 0x24282e, 'metal-dark');
  block(X0 + 14, X1 - 10, TOP + 1.1, TOP + 3.2, F + 25.8, 0.3, 0xd82b2b, 'paint');
  label((X0 + X1) * 0.5 + 2, TOP + 2.2, F + 25.55, 16, 1.35, 'CINEWORLD · 9 SCREENS', '#1a1e24', '#ffd33b');

  // Glazed upper retail arcade galleries along Level 2
  const glassTints = [0x8fa4b2, 0x7b909d, 0xa3b6c0, 0x6f8593, 0x93a8b4, 0x869ba7];
  for (let i = 0; i < 16; i++) {
    const cx = X0 + 5.8 * (i + 0.7);
    if (cx + 2.2 > X1) break;
    block(cx - 2.1, cx + 2.1, TERR + 0.4, TOP - 0.7, F + 0.28, 0.16, glassTints[i % glassTints.length], 'glass');
    block(cx - 2.25, cx + 2.25, TERR + 0.35, TERR + 0.48, F + 0.22, 0.22, 0x1c2125, 'metal-dark');
    if (i % 2 === 0) block(cx - 1.8, cx + 1.8, TERR + 0.8, TOP - 1.1, F + 0.25, 0.04, 0xffffff, i % 4 ? 'window-warm' : 'window-cool');
  }

  // Sloping forecourt apron linking OUTLET_PATH (s = 663) neatly to unit doors (s = F)
  block(X0 - 4, X1 + 4, subY, 0.02, F - 7, 7.6, 0xd5d6d2, 'granite');

  // ------------------------------------------------------------ ground row
  const boundaries = [OUTLET_UNITS[0].x0, ...OUTLET_UNITS.map(u => u.x1)];
  for (const bx of boundaries) block(bx - 0.3, bx + 0.3, 0, G, F - 0.28, 0.72, 0x22272c, 'metal-dark');

  function bays(x0, x1, target = 3.1) {
    const span = x1 - x0;
    if (span < 0.45) return [];
    const count = Math.max(1, Math.round(span / target));
    const step = span / count;
    return Array.from({ length: count }, (_, i) => [x0 + i * step, x0 + (i + 1) * step]);
  }

  function shopWindow(a, b, tint, seed) {
    const mid = (a + b) * 0.5, span = b - a;
    block(a, b, 0, 0.45, F - 0.1, 0.28, 0x2a2e32, 'paint-matte');
    // Recessed display bay behind glass: back wall, warm soffit glow, plinths & merchandise/mannequins
    block(a + 0.08, b - 0.08, 0.45, 3.35, F + 0.92, 0.12, seed % 2 ? 0xe7e1d6 : 0x343940, 'paint-matte');
    block(a + 0.18, b - 0.18, 3.22, 3.32, F + 0.25, 0.45, 0xffe4b8, 'window-warm');
    if (span > 1.4) {
      const palette = [0x9d2b32, 0x264368, 0xd8c3a5, 0x3d5c4c, 0xe8a838];
      block(a + 0.24, b - 0.24, 0.45, 0.88, F + 0.22, 0.52, 0xd8d4c8, 'paint-matte');
      for (const off of span > 2.4 ? [-0.52, 0, 0.52] : [-0.32, 0.32]) {
        const mx = mid + off;
        const garment = palette[(seed + Math.round((off + 1) * 3)) % palette.length];
        block(mx - 0.18, mx + 0.18, 0.88, 1.82, F + 0.38, 0.22, garment, 'paint-matte');
        block(mx - 0.08, mx + 0.08, 1.82, 2.04, F + 0.42, 0.16, 0xdcd7ce, 'paint-matte');
      }
    }
    block(a + 0.04, b - 0.04, 0.45, 3.42, F, 0.08, tint, 'glass');
    block(a, b, 2.86, 2.96, F - 0.07, 0.16, 0x1a1f23, 'metal-dark');
    block(a - 0.055, a + 0.055, 0.45, 3.42, F - 0.1, 0.22, 0x1a1f23, 'metal-dark');
    block(b - 0.055, b + 0.055, 0.45, 3.42, F - 0.1, 0.22, 0x1a1f23, 'metal-dark');
  }

  function entranceBay(u) {
    const ox0 = u.doorX - u.doorWidth / 2, ox1 = u.doorX + u.doorWidth / 2;
    const frame = 0x171b1f;
    block(ox0 - 0.16, ox0, 0, 3.42, F - 0.14, 0.56, frame, 'metal-dark');
    block(ox1, ox1 + 0.16, 0, 3.42, F - 0.14, 0.56, frame, 'metal-dark');
    block(ox0, ox1, 3.02, 3.42, F - 0.14, 0.56, frame, 'metal-dark');
    block(ox0, ox1, 0, 0.07, F - 0.06, 0.55, 0x2a2e32, 'paint-matte');
    const mid = u.doorX;
    for (const [a, b] of [[ox0 + 0.04, mid - 0.03], [mid + 0.03, ox1 - 0.04]]) {
      block(a, b, 0.07, 3.0, F + 0.36, 0.07, 0x93a8b4, 'glass');
      block(a + 0.08, b - 0.08, 1.03, 1.11, F + 0.3, 0.06, 0xc2c8cd, 'metal-bright');
    }
    block(mid - 0.035, mid + 0.035, 0.07, 3.0, F + 0.32, 0.12, frame, 'metal-dark');
    block(ox0, ox0 + 0.05, 0.07, 3.0, F + 0.32, 0.1, frame, 'metal-dark');
    block(ox1 - 0.05, ox1, 0.07, 3.0, F + 0.32, 0.1, frame, 'metal-dark');
  }

  let baySeed = 0;
  for (const u of OUTLET_UNITS) {
    const ox0 = u.doorX - u.doorWidth / 2, ox1 = u.doorX + u.doorWidth / 2;
    const inner0 = u.x0 + 0.3, inner1 = u.x1 - 0.3;
    for (const [a, b] of [...bays(inner0, ox0 - 0.2), ...bays(ox1 + 0.2, inner1)]) {
      shopWindow(a, b, glassTints[(baySeed++) % glassTints.length], baySeed);
    }
    block(ox0 - 0.2, ox1 + 0.2, 0, 0.12, F - 0.16, 0.7, 0x33383d, 'paint-matte');
    entranceBay(u);

    block(u.x0 + 0.06, u.x1 - 0.06, G - 0.95, G, F - 0.16, 0.62, u.fascia, 'paint-matte');
    block(u.x0 + 0.06, u.x1 - 0.06, G - 1.03, G - 0.95, F - 0.21, 0.72, 0x8d949a, 'metal-bright');
    const cx = (u.x0 + u.x1) / 2;
    label(cx, G - 0.49, F - 0.2, Math.min(u.x1 - u.x0 - 2.6, 8.6), 0.62, u.sign, u.signBg, u.signFg,
      0, u.sign === u.sign.toLowerCase() ? 'bold 72px Arial' : 'bold 70px Arial');
  }

  // ------------------------------------------------------ outlet entrance
  const portal = OUTLET_PORTAL;
  const p0 = portal.x - portal.opening / 2, p1 = portal.x + portal.opening / 2;
  const pLeft = portal.x - 5.5, pRight = portal.x + 5.5;
  for (const [a, b] of [[pLeft + 0.2, p0 - 0.25], [p1 + 0.25, pRight - 0.2]]) {
    block(a, b, 0, 0.45, F - 0.1, 0.3, 0x2a2e32, 'paint-matte');
    block(a + 0.05, b - 0.05, 0.45, 3.3, F, 0.08, 0x93a8b4, 'glass');
    block(a, b, 2.86, 2.96, F - 0.07, 0.16, 0x1a1f23, 'metal-dark');
  }
  block(pLeft, pLeft + 0.4, 0, G, F - 0.34, 0.9, 0x191d21, 'metal-dark');
  block(pRight - 0.4, pRight, 0, G, F - 0.34, 0.9, 0x191d21, 'metal-dark');
  block(pLeft, pRight, 3.42, G, F - 0.4, 1.0, 0x181c20, 'metal-dark');
  block(p0 - 0.16, p0, 0, 3.42, F - 0.3, 0.82, 0x191d21, 'metal-dark');
  block(p1, p1 + 0.16, 0, 3.42, F - 0.3, 0.82, 0x191d21, 'metal-dark');
  block(p0 - 0.3, p1 + 0.3, 0, 0.09, F - 0.12, 0.75, 0x30353a, 'paint-matte');
  block(p0, p1, 0.09, portal.height, F + 0.5, 0.08, 0x8ea3b0, 'glass');
  for (let i = 0; i <= 4; i++) {
    const mx = p0 + (p1 - p0) * i / 4;
    block(mx - 0.055, mx + 0.055, 0.09, portal.height, F + 0.42, 0.22, 0x171b1f, 'metal-dark');
  }
  block(p0, p1, 0.98, 1.09, F + 0.38, 0.09, 0xc2c8cd, 'metal-bright');
  block(p0 - 0.1, p1 + 0.1, portal.height, 3.42, F + 0.34, 0.36, 0x171b1f, 'metal-dark');
  // Door pulls and a brass threshold read at the pedestrian approach under the shaded canopy.
  for (const dx of [-0.62, 0.62]) block(portal.x + dx - 0.03, portal.x + dx + 0.03, 0.95, 1.7, F + 0.33, 0.06, 0xc2c8cd, 'metal-bright');
  block(p0 + 0.18, p1 - 0.18, 0.09, 0.13, F - 0.44, 0.18, 0xbf9a5e, 'paint');
  label(portal.x, G - 0.5, F - 0.44, 9.6, 0.68, portal.sign, '#14181c', '#ffffff');
  label(X0 - 0.08, 3.05, F + 6.2, 6.4, 0.6, portal.sign, '#14181c', '#ffffff', -Math.PI / 2);

  // Warm canopy downlights and jamb strips lift the recessed portal out of the
  // shade, so the entrance threshold stays legible in forward daylight too.
  const portalGlow = new THREE.MeshBasicMaterial({ color: 0xffe4b2, toneMapped: false });
  const speakerMat = new THREE.MeshStandardMaterial({ color: 0x1b2126, roughness: 0.62, metalness: 0.28 });
  const outletSpeakers = [];
  for (const x of [portal.x - 9, portal.x + 9]) {
    const s = F - 1.35, y = groundY + 3.2;
    const cab = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.18, 0.32), speakerMat);
    cab.position.set(x, y, -s);
    cab.name = 'venue-speaker';
    scene.add(cab);
    outletSpeakers.push({ x, y, z: -s });
  }
  registerWorldSpeakers('outlet-street', outletSpeakers);
  for (const gx of [-3.4, 0, 3.4]) {
    const soffit = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.04, 0.3), portalGlow);
    soffit.position.set(portal.x + gx, groundY + G - 0.015, -(F - 1.5));
    scene.add(soffit);
  }
  for (const side of [-1, 1]) {
    const jamb = new THREE.Mesh(new THREE.BoxGeometry(0.1, 3.0, 0.04), portalGlow);
    jamb.position.set(portal.x + side * (portal.opening / 2 + 0.08), groundY + 1.82, -(F - 0.34));
    scene.add(jamb);
  }

  // Entrance canopy
  block(pLeft - 0.2, pRight + 0.2, G, G + 0.17, F - 2.6, 3.1, 0x22272c, 'metal-dark');
  block(pLeft - 0.2, pRight + 0.2, G - 0.05, G + 0.02, F - 2.63, 0.06, 0xb0b7bd, 'metal-bright');
  for (const px of [pLeft + 0.45, pRight - 0.45]) {
    block(px - 0.09, px + 0.09, 0, G, F - 2.5, 0.18, 0x2a3035, 'metal');
    walls.push([px - 0.16, px + 0.16, F - 2.62, F - 2.3]);
  }

  // ------------------------------------------------------ first-floor restaurant terrace
  block(X0, X1, G, G + 0.2, F - 0.58, 12.4, 0x292d31, 'metal-dark');
  block(X0 + 0.5, X1 - 0.5, G + 0.2, G + 1.38, F - 0.52, 0.05, 0xa7bac4, 'glass');
  block(X0 + 0.5, X1 - 0.5, G + 1.38, G + 1.46, F - 0.57, 0.1, 0xa6adb3, 'metal-bright');
  for (let px = X0 + 0.5; px <= X1 - 0.4; px += 5.9) block(px - 0.07, px + 0.07, G + 0.2, G + 1.42, F - 0.54, 0.1, 0x272c31, 'metal-dark');
  let tSeed = 0;
  for (const [a, b] of bays(X0 + 0.6, X1 - 0.6, 3.5)) {
    block(a + 0.05, b - 0.05, G + 0.2, TERR - 0.5, F + 0.36, 0.08, glassTints[(tSeed++) % glassTints.length], 'glass');
    block(a - 0.06, a + 0.06, G + 0.2, TERR - 0.5, F + 0.28, 0.22, 0x1c2125, 'metal-dark');
    if (tSeed % 2 === 0) block(a + 0.4, b - 0.4, G + 0.7, TERR - 0.95, F + 0.33, 0.03, 0xffffff, tSeed % 4 === 0 ? 'window-warm' : 'window-cool');
  }
  block(X0, X1, TERR - 0.5, TERR, F + 0.12, 12.1, 0x24282c, 'metal-dark');

  const terrace = OUTLET_TERRACE_SIGN;
  block(terrace.x - terrace.width / 2 - 0.15, terrace.x + terrace.width / 2 + 0.15,
    terrace.y - terrace.height / 2 - 0.12, terrace.y + terrace.height / 2 + 0.12, F + 0.27, 0.12, 0x0f1a29, 'paint-matte');
  const terraceSign = paint(1024, 96, g => {
    g.fillStyle = '#111c2b'; g.fillRect(0, 0, 1024, 96);
    g.textBaseline = 'middle'; g.font = 'bold 58px Arial';
    g.fillStyle = '#45a6dd'; g.textAlign = 'left'; g.fillText(terrace.text[0], 26, 50);
    g.fillStyle = '#ffd23f'; g.textAlign = 'right'; g.fillText(terrace.text[1], 1000, 50);
  });
  signPlane(terraceSign, terrace.x, terrace.y, F + 0.2, terrace.width, terrace.height);

  // Open-air multi-level retail street & Cabana Unit 67a terrace activation:
  // Outdoor parasols, Rio turquoise/marigold tables & planters along the Level 1/2
  // terrace deck, plus upper pedestrian skybridges & visible glazed lift core.
  for (const tx of [358, 363.5, 369, 374.5]) {
    block(tx - 0.65, tx + 0.65, G + 0.2, G + 0.96, F - 0.05, 0.9, 0xd89c4a, 'paint');
    block(tx - 0.06, tx + 0.06, G + 0.96, G + 2.55, F + 0.35, 0.12, 0x242a30, 'metal-dark');
    block(tx - 1.25, tx + 1.25, G + 2.55, G + 2.72, F - 0.35, 1.8, tx % 2 ? 0x2186b5 : 0xe5ad2b, 'paint');
  }
  for (const px of [354.5, 378.0, 389.5]) {
    block(px - 0.7, px + 0.7, G + 0.2, G + 0.78, F - 0.18, 0.65, 0x353c42, 'metal-dark');
    block(px - 0.58, px + 0.58, G + 0.78, G + 1.32, F - 0.14, 0.52, 0x457044, 'paint-matte');
  }
  // Open-air arcade skybridges & glazed vertical lift tower above the main portal
  block(portal.x - 3.6, portal.x + 3.6, TERR - 0.35, TERR + 0.15, F - 0.35, 5.2, 0x30373f, 'metal-dark');
  block(portal.x - 3.5, portal.x + 3.5, TERR + 0.15, TERR + 1.28, F - 0.32, 0.08, 0x9bb3bf, 'glass');
  block(portal.x + 6.4, portal.x + 10.2, G + 0.2, TOP + 1.8, F - 0.15, 3.4, 0x7d97a6, 'glass');
  for (const ly of [G + 0.2, TERR, TOP, TOP + 1.75]) {
    block(portal.x + 6.3, portal.x + 10.3, ly, ly + 0.22, F - 0.2, 3.5, 0x1e242a, 'metal-dark');
  }
  label(portal.x + 8.3, TOP + 1.1, F - 0.24, 3.6, 0.52, 'LIFTS 0–4', '#14181c', '#ffd33b');

  // ---------------------------------------------- vertical brand blade signs
  const finX = pLeft - 0.35;
  block(finX - 0.17, finX + 0.17, 9.6, 15.8, F - 1.15, 1.2, 0x171b1f, 'metal-dark');
  for (const [text, y, h] of [['WAGAMAMA', 14.0, 3.0], ['PREZZO', 11.0, 2.5]]) {
    const texture = verticalTexture(text, '#1b1f1e', '#ffffff');
    signPlane(texture, finX - 0.19, y, F - 0.55, 1.0, h, -Math.PI / 2);
    signPlane(texture, finX + 0.19, y, F - 0.55, 1.0, h, Math.PI / 2);
  }

  // ------------------------------------------------------- approach totem
  const totemX = X0 - 3.5, totemS = F - 7.5;
  block(totemX - 0.6, totemX + 0.6, 0, 0.18, totemS - 0.15, 0.4, 0x23282d, 'paint-matte');
  block(totemX - 0.55, totemX + 0.55, 0.18, 3.15, totemS - 0.15, 0.28, 0x1a1f24, 'metal-dark');
  const totemMap = paint(256, 560, g => {
    g.fillStyle = '#14181c'; g.fillRect(0, 0, 256, 560);
    g.fillStyle = '#f2c53d'; g.fillRect(0, 0, 256, 12);
    g.fillStyle = '#ffffff'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.font = 'bold 30px Arial';
    ['LONDON', 'DESIGNER', 'OUTLET'].forEach((line, i) => g.fillText(line, 128, 66 + i * 36, 232));
    g.fillStyle = '#f2c53d'; g.font = 'bold 14px Arial';
    g.fillText('SHOPS · DINING', 128, 190, 232);
    g.fillStyle = '#c9d2d8'; g.font = 'bold 21px Arial';
    ['WAGAMAMA', 'PREZZO', 'GAP OUTLET', 'TREATZ', 'CABANA · L2', 'CINEWORLD · L4'].forEach((line, i) => g.fillText(line, 128, 236 + i * 38, 232));
    g.fillStyle = '#7f8c94'; g.font = '13px Arial';
    g.fillText('WEMBLEY PARK BLVD', 128, 486, 236);
    g.fillStyle = '#f2c53d'; g.fillRect(28, 512, 200, 3);
    g.fillStyle = '#9fb0ba'; g.font = 'bold 14px Arial';
    g.fillText('WEMBLEY PARK', 128, 534, 232);
  });
  signPlane(totemMap, totemX, 2.1, totemS - 0.16, 1.0, 2.2);
  walls.push([totemX - 0.68, totemX + 0.68, totemS - 0.2, totemS + 0.32]);

  flush();
  scene.add(groundContacts([[[X0, F], [X1, F], [X1, OUTLET_BACK], [X0, OUTLET_BACK]]], terrainY));
  return { walls };
}
