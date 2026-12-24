import * as THREE from 'three';
import { groundContacts, isMetricSurface, metricBoxes } from './surfaceBoxes.js';
import {
  OUTLET_FRONT, OUTLET_BACK, OUTLET_X0, OUTLET_X1, OUTLET_GROUND_H, OUTLET_TERRACE_H,
  OUTLET_TOWER_H, OUTLET_PORTAL, OUTLET_UNITS, OUTLET_TERRACE_SIGN
} from './outletPlan.js';

// London Designer Outlet, late 2019: the confirmed arrival row at the foot of
// the tower on the south side of Lakeside Way, reached from Wembley Park
// Boulevard. Lettering, glazing divisions, door widths and panel patterns are
// original procedural approximations of the 19 June 2019 entrance photograph
// and the July 2019 site guide — not measured copies. See OUTLET.md.

export function buildOutlet(scene, paint, S) {
  const F = OUTLET_FRONT, X0 = OUTLET_X0, X1 = OUTLET_X1;
  const G = OUTLET_GROUND_H, TERR = OUTLET_TERRACE_H, TOP = OUTLET_TOWER_H;
  const cube = new THREE.BoxGeometry(), rows = [], walls = [];

  // One merged box per surface key, UVs measured in metres on mineral surfaces.
  function push(x, y, s, w, h, d, color, key = 'paint') {
    const matrix = new THREE.Matrix4().set(w, 0, 0, x, 0, h, 0, y, 0, 0, d, -s, 0, 0, 0, 1);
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

  /// A box from bounds: x0..x1 across the row, y0..y1 up, and a north face at
  /// `front` running `depth` metres south into the building.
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
    mesh.position.set(x, y, -s);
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

  // `streets()` marks this facade line as solid so `streetAt` never claims the
  // interior as walkable paving (see src/streets.js).

  // ------------------------------------------------------------ massing
  // Ground core behind the shopfronts, terrace backdrop and the grey panel
  // tower. The tower height is an estimate; the 2019 photograph shows only its
  // lower storeys.
  block(X0, X1, 0, G, F + 0.25, 11.5, 0x1f2327, 'paint-matte');
  block(X0, X1, G, TERR, F + 0.62, 11.2, 0x1c2024, 'paint-matte');
  block(X0, X1, TERR, TOP, F + 0.22, 11.78, 0xb9bec2, 'panel-grey');
  block(X0, X1, TOP, TOP + 0.45, F + 0.16, 11.9, 0x9da3a8, 'metal');

  // Panel joints and the scattered white-framed square windows of the tower.
  for (let x = X0 + 3.5; x < X1 - 0.4; x += 3.5) block(x - 0.03, x + 0.03, TERR, TOP, F + 0.19, 0.04, 0x7f858a, 'paint-matte');
  const glassTints = [0x8fa4b2, 0x7b909d, 0xa3b6c0, 0x6f8593, 0x93a8b4, 0x869ba7];
  const floorStep = (TOP - TERR) / 6;
  for (let j = 1; j < 6; j++) block(X0, X1, TERR + j * floorStep - 0.025, TERR + j * floorStep + 0.025, F + 0.19, 0.04, 0x7f858a, 'paint-matte');
  for (let i = 0; i < 20; i++) {
    const cx = X0 + 3.5 * (i + 0.5);
    for (let j = 0; j < 6; j++) {
      const seed = i * 7 + j * 13 + 5, wy = TERR + floorStep * (j + 0.5);
      if (seed % 7 === 0) continue;
      block(cx - 0.82, cx + 0.82, wy - 0.92, wy + 0.92, F + 0.17, 0.1, 0xe7e8e5, 'paint');
      block(cx - 0.66, cx + 0.66, wy - 0.76, wy + 0.76, F + 0.13, 0.08, glassTints[seed % glassTints.length], 'glass');
      if (seed % 3 === 1) block(cx - 0.58, cx + 0.58, wy - 0.68, wy + 0.68, F + 0.11, 0.03, 0xffffff, seed % 2 ? 'window-warm' : 'window-cool');
    }
  }
  // East return facing the boulevard approach: the same panel grid wraps round.
  for (let j = 0; j < 6; j++) {
    const wy = TERR + floorStep * (j + 0.5);
    for (let k = 0; k < 3; k++) {
      const seed = 31 + j * 5 + k * 11, sF = 589.7 + k * 3.45;
      if (seed % 5 === 0) continue;
      block(X0 - 0.03, X0, wy - 0.92, wy + 0.92, sF, 1.7, 0xe7e8e5, 'paint');
      block(X0 - 0.07, X0 - 0.03, wy - 0.76, wy + 0.76, sF + 0.13, 1.44, glassTints[seed % glassTints.length], 'glass');
    }
  }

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
    block(a, b, 0, 0.45, F - 0.1, 0.28, 0x2a2e32, 'paint-matte');
    block(a + 0.04, b - 0.04, 0.45, 3.42, F, 0.08, tint, 'glass');
    block(a, b, 2.86, 2.96, F - 0.07, 0.16, 0x1a1f23, 'metal-dark');
    block(a - 0.055, a + 0.055, 0.45, 3.42, F - 0.1, 0.22, 0x1a1f23, 'metal-dark');
    block(b - 0.055, b + 0.055, 0.45, 3.42, F - 0.1, 0.22, 0x1a1f23, 'metal-dark');
    if (seed % 3 === 0) {
      // A difference in level behind the glass: a display plinth catching the light.
      block(a + 0.35, b - 0.35, 0.55, 1.15, F + 0.1, 0.3, 0xd8d4c8, 'paint-matte');
    }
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
    // Threshold strip into the recessed doorway.
    block(ox0 - 0.2, ox1 + 0.2, 0, 0.12, F - 0.16, 0.7, 0x33383d, 'paint-matte');
    entranceBay(u);

    // Fascia band, lip and the shop's own lettering. The signs are original
    // canvas approximations, not copies of the brands' logo files.
    block(u.x0 + 0.06, u.x1 - 0.06, G - 0.95, G, F - 0.16, 0.62, u.fascia, 'paint-matte');
    block(u.x0 + 0.06, u.x1 - 0.06, G - 1.03, G - 0.95, F - 0.21, 0.72, 0x8d949a, 'metal-bright');
    const cx = (u.x0 + u.x1) / 2;
    label(cx, G - 0.49, F - 0.2, Math.min(u.x1 - u.x0 - 2.6, 8.6), 0.62, u.sign, u.signBg, u.signFg,
      0, u.sign === u.sign.toLowerCase() ? 'bold 72px Arial' : 'bold 70px Arial');

    // Red sale posters in the outlet's window bays, as in the 2019 photograph —
    // a 2019 seasonal display, not a permanent fixture of the shopfront.
    if (u.kind === 'shop') {
      for (const px of [u.x0 + 1.9, u.x1 - 1.9]) {
        const poster = paint(256, 384, g => {
          g.fillStyle = '#c8102e'; g.fillRect(0, 0, 256, 384);
          g.fillStyle = '#ffffff'; g.textAlign = 'center'; g.textBaseline = 'middle';
          g.font = 'bold 74px Arial'; g.fillText('SALE', 128, 84);
          g.font = 'bold 40px Arial'; g.fillText('UP TO', 128, 168);
          g.font = 'bold 84px Arial'; g.fillText('50%', 128, 248);
          g.font = 'bold 40px Arial'; g.fillText('OFF', 128, 330);
        });
        signPlane(poster, px, 1.95, F - 0.03, 1.32, 1.95);
      }
    }
  }

  // ------------------------------------------------------ outlet entrance
  const portal = OUTLET_PORTAL;
  const p0 = portal.x - portal.opening / 2, p1 = portal.x + portal.opening / 2;
  const pLeft = portal.x - 5.5, pRight = portal.x + 5.5;
  // Side lights either side of the doors.
  for (const [a, b] of [[pLeft + 0.2, p0 - 0.25], [p1 + 0.25, pRight - 0.2]]) {
    block(a, b, 0, 0.45, F - 0.1, 0.3, 0x2a2e32, 'paint-matte');
    block(a + 0.05, b - 0.05, 0.45, 3.3, F, 0.08, 0x93a8b4, 'glass');
    block(a, b, 2.86, 2.96, F - 0.07, 0.16, 0x1a1f23, 'metal-dark');
  }
  // Portal piers and deep header carrying the centre's name.
  block(pLeft, pLeft + 0.4, 0, G, F - 0.34, 0.9, 0x191d21, 'metal-dark');
  block(pRight - 0.4, pRight, 0, G, F - 0.34, 0.9, 0x191d21, 'metal-dark');
  block(pLeft, pRight, 3.42, G, F - 0.4, 1.0, 0x181c20, 'metal-dark');
  block(p0 - 0.16, p0, 0, 3.42, F - 0.3, 0.82, 0x191d21, 'metal-dark');
  block(p1, p1 + 0.16, 0, 3.42, F - 0.3, 0.82, 0x191d21, 'metal-dark');
  block(p0 - 0.3, p1 + 0.3, 0, 0.09, F - 0.12, 0.75, 0x30353a, 'paint-matte');
  // Recessed mall doors: closed, as the walkable row is the four units.
  block(p0, p1, 0.09, portal.height, F + 0.5, 0.08, 0x8ea3b0, 'glass');
  for (let i = 0; i <= 4; i++) {
    const mx = p0 + (p1 - p0) * i / 4;
    block(mx - 0.055, mx + 0.055, 0.09, portal.height, F + 0.42, 0.22, 0x171b1f, 'metal-dark');
  }
  block(p0, p1, 0.98, 1.09, F + 0.38, 0.09, 0xc2c8cd, 'metal-bright');
  block(p0 - 0.1, p1 + 0.1, portal.height, 3.42, F + 0.34, 0.36, 0x171b1f, 'metal-dark');
  label(portal.x, G - 0.5, F - 0.44, 9.6, 0.68, portal.sign, '#14181c', '#ffffff');
  // East-facing side sign over the boulevard approach.
  label(X0 - 0.08, 3.05, 593.8, 6.4, 0.6, portal.sign, '#14181c', '#ffffff', -Math.PI / 2);

  // Projecting glass-and-metal canopy over the entrance, on two slim posts.
  block(pLeft - 0.2, pRight + 0.2, G, G + 0.17, F - 2.6, 3.1, 0x22272c, 'metal-dark');
  block(pLeft - 0.2, pRight + 0.2, G - 0.05, G + 0.02, F - 2.63, 0.06, 0xb0b7bd, 'metal-bright');
  for (const px of [pLeft + 0.45, pRight - 0.45]) {
    block(px - 0.09, px + 0.09, 0, G, F - 2.5, 0.18, 0x2a3035, 'metal');
    walls.push([px - 0.16, px + 0.16, F - 2.62, F - 2.3]);
  }

  // ------------------------------------------------------ first-floor terrace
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

  // Cabana's first-floor terrace sign, seen above the entrance in June 2019.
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

  // ---------------------------------------------- vertical brand blade signs
  // The 2019 photograph stacks Wagamama above Prezzo on the dark fin just left
  // (east) of the entrance, facing along the boulevard approach.
  const finX = pLeft - 0.35;
  block(finX - 0.17, finX + 0.17, 10.2, 22.4, F - 1.15, 1.2, 0x171b1f, 'metal-dark');
  for (const [text, y, h] of [['WAGAMAMA', 19.1, 5.6], ['PREZZO', 13.2, 4.4]]) {
    const texture = verticalTexture(text, '#1b1f1e', '#ffffff');
    signPlane(texture, finX - 0.19, y, F - 0.55, 1.0, h, -Math.PI / 2);
    signPlane(texture, finX + 0.19, y, F - 0.55, 1.0, h, Math.PI / 2);
  }

  // ------------------------------------------------------- approach totem
  // A slim arrival marker at the eastern end of the forecourt, where the
  // boulevard meets Lakeside Way. It names the four walkable units and carries
  // the estimate label the row is modelled under.
  const totemX = 184.1, totemS = 582.3;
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
    ['WAGAMAMA', 'PREZZO', 'GAP OUTLET', 'TREATZ'].forEach((line, i) => g.fillText(line, 128, 252 + i * 42, 232));
    g.fillStyle = '#7f8c94'; g.font = '13px Arial';
    g.fillText('2019 ROW · EST. DIMENSIONS', 128, 486, 236);
    g.fillStyle = '#f2c53d'; g.fillRect(28, 512, 200, 3);
    g.fillStyle = '#9fb0ba'; g.font = 'bold 14px Arial';
    g.fillText('WEMBLEY PARK', 128, 534, 232);
  });
  signPlane(totemMap, totemX, 2.1, totemS - 0.16, 1.0, 2.2);
  walls.push([totemX - 0.68, totemX + 0.68, totemS - 0.2, totemS + 0.32]);

  flush();
  scene.add(groundContacts([[[X0, F], [X1, F], [X1, OUTLET_BACK], [X0, OUTLET_BACK]]]));
  return { walls };
}
