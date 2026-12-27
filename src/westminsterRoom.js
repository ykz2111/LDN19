import * as THREE from 'three';
import {
  InteriorKit, canvasTexture, fitText, propBox
} from './interiorKit.js';

// Marylebone Campus architecture-studio section, reconstructed from the
// published Jestico+Whiles and Survey of London photographs. The lower floor
// is walkable; the rear computer gallery is a visual mezzanine, not a surveyed
// or navigable second floor. Dimensions and furniture positions are estimates.
export function buildWestminsterRoom(surfaces, spec) {
  const S = surfaces.materials;
  const group = new THREE.Group();
  group.name = 'westminsterArchitectureStudio';
  group.position.set(spec.origin[0], 0, spec.origin[1]);
  group.rotation.y = spec.rot || 0;
  group.userData.daylight = true;

  const kit = new InteriorKit(S);
  const { width: w, depth: d, height: h } = spec;
  const rearS = d + 0.1;
  const sideX = w / 2 + 0.1;
  const galleryY = 3.6;
  const galleryFront = 11.5;

  const yellowFloor = new THREE.MeshStandardMaterial({
    color: 0xf2c400, roughness: 0.48, metalness: 0, envMapIntensity: 0.45
  });
  const galleryFloor = new THREE.MeshStandardMaterial({
    color: 0xb9b9b4, roughness: 0.72, metalness: 0, envMapIntensity: 0.35
  });
  const wall = S.render.clone();
  wall.color.setHex(0xf3f0e8);
  wall.vertexColors = false;
  wall.roughness = 0.88;
  const concrete = S.concrete.clone();
  concrete.color.setHex(0xd4d1c8);
  concrete.vertexColors = false;
  concrete.roughness = 0.9;
  const glass = S.glass.clone();
  glass.vertexColors = false;

  // Yellow lower studio floor, grey rear gallery, and exposed roof slab.
  kit.box(yellowFloor, 0, -0.05, d / 2, w, 0.1, d);
  kit.box(galleryFloor, 0, galleryY - 0.08, (galleryFront + d) / 2, w, 0.16, d - galleryFront);
  kit.box(concrete, 0, galleryY - 0.2, (galleryFront + d) / 2, w, 0.24, d - galleryFront);
  kit.box(concrete, 0, h + 0.05, d / 2, w, 0.1, d);
  for (let x = -w / 2 + 0.7; x < w / 2; x += 1.4) {
    kit.ibox('matte', 0xb5b2aa, x, h - 0.16, d / 2, 0.14, 0.32, d);
  }
  for (let s = 0.7; s < d; s += 1.4) {
    kit.ibox('matte', 0xaaa79f, 0, h - 0.23, s, w, 0.22, 0.14);
  }

  // Rear glazing is split around the solid critique wall and the gallery band.
  const centralHalf = 4;
  const lowerSideW = w / 2 - centralHalf;
  for (const side of [-1, 1]) {
    const cx = side * (centralHalf + lowerSideW / 2);
    kit.box(glass, cx, 2.0, rearS - 0.11, lowerSideW, 2.5, 0.06);
  }
  kit.box(wall, 0, 1.625, rearS, centralHalf * 2, 3.25, 0.2);
  kit.box(wall, 0, 0.375, rearS, w, 0.75, 0.2);
  kit.box(wall, 0, 3.8, rearS, w, 1.1, 0.2);
  kit.box(glass, 0, 5.775, rearS - 0.11, w - 0.35, 2.85, 0.06);
  kit.box(wall, 0, (7.2 + h) / 2, rearS, w, h - 7.2, 0.2);
  for (let x = -w / 2; x <= w / 2 + 0.01; x += 3.2) {
    kit.ibox('satin', 0x777a78, x, 2.0, rearS - 0.12, 0.12, 2.5, 0.24);
    kit.ibox('satin', 0x777a78, x, 5.775, rearS - 0.12, 0.12, 2.85, 0.24);
  }

  // Side walls retain the tall studio glazing and the gallery's horizontal band.
  for (const side of [-1, 1]) {
    kit.box(wall, side * sideX, 0.375, d / 2, 0.2, 0.75, d);
    kit.box(wall, side * sideX, 3.8, d / 2, 0.2, 1.1, d);
    kit.box(wall, side * sideX, (7.2 + h) / 2, d / 2, 0.2, h - 7.2, d);
    kit.box(glass, side * (w / 2 - 0.02), 2.0, d / 2, 0.06, 2.5, d - 0.35);
    kit.box(glass, side * (w / 2 - 0.02), 5.775, d / 2, 0.06, 2.85, d - 0.35);
    for (let s = 0; s <= d + 0.01; s += 3.5) {
      kit.ibox('satin', 0x777a78, side * (w / 2 - 0.12), 2.0, s, 0.24, 2.5, 0.12);
      kit.ibox('satin', 0x777a78, side * (w / 2 - 0.12), 5.775, s, 0.24, 2.85, 0.12);
    }
  }

  // Entrance frontage with a clear central door and glazed side lights.
  const doorHalf = 1.8;
  for (const side of [-1, 1]) {
    const segW = w / 2 - doorHalf;
    const cx = side * (doorHalf + segW / 2);
    kit.box(wall, cx, 0.4, 0.1, segW, 0.8, 0.2);
    kit.box(glass, cx, 2.35, 0.1, segW, 3.1, 0.08);
    kit.box(wall, cx, (4 + h) / 2, 0.1, segW, h - 4, 0.2);
    kit.ibox('satin', 0x4c5357, side * (w / 2 - 0.12), 2.1, 0.12, 0.1, 4.2, 0.18);
  }
  kit.box(wall, 0, (4 + h) / 2, 0.1, doorHalf * 2, h - 4, 0.2);
  kit.ibox('satin', 0x4c5357, 0, 3.95, 0.12, doorHalf * 2 + 0.15, 0.1, 0.2);
  for (const side of [-1, 1]) {
    kit.ibox('satin', 0x4c5357, side * doorHalf, 2, 0.12, 0.1, 4, 0.2);
  }

  // Procedural city view beyond the glazing; no reference pixels are used.
  const view = canvasTexture(1024, 512, (g, cw, ch) => {
    const sky = g.createLinearGradient(0, 0, 0, ch);
    sky.addColorStop(0, '#b9c9d5');
    sky.addColorStop(1, '#e4e3dc');
    g.fillStyle = sky;
    g.fillRect(0, 0, cw, ch);
    const blocks = [
      [0, 250, 150, 262, '#8d969b'], [130, 190, 180, 322, '#a4a8a7'],
      [290, 280, 130, 232, '#7f8b91'], [405, 155, 210, 357, '#b0b1ac'],
      [595, 230, 145, 282, '#89959a'], [720, 180, 170, 332, '#a2a7a6'],
      [870, 265, 154, 247, '#818e93']
    ];
    for (const [x, y, bw, bh, color] of blocks) {
      g.fillStyle = color;
      g.fillRect(x, y, bw, bh);
      g.fillStyle = 'rgba(238,241,239,0.55)';
      for (let wy = y + 24; wy < ch; wy += 42) {
        for (let wx = x + 18; wx < x + bw - 12; wx += 34) g.fillRect(wx, wy, 15, 19);
      }
    }
    g.fillStyle = '#6f7c80';
    g.fillRect(0, ch - 45, cw, 45);
  });
  kit.sign(view, 0, 4.0, rearS + 0.22, w - 0.8, 6.4, 0);

  // Gallery edge: white solid balustrade, glass upper guard and steel handrail.
  kit.ibox('satin', 0xf0efe9, 0, galleryY + 0.42, galleryFront, w, 0.84, 0.14);
  kit.box(glass, 0, galleryY + 1.25, galleryFront - 0.02, w - 0.2, 0.82, 0.04);
  kit.ibox('metal', 0x777d80, 0, galleryY + 1.7, galleryFront, w, 0.07, 0.09);
  for (let x = -w / 2 + 0.5; x < w / 2; x += 2.4) {
    kit.ibox('metal', 0x777d80, x, galleryY + 1.25, galleryFront, 0.045, 0.9, 0.06);
  }

  // A visual stair connects the lower studio to the gallery section.
  for (let step = 0; step < 12; step++) {
    const y = (step + 1) * (galleryY / 12);
    const s = 9.5 + step * 0.16;
    kit.ibox('matte', 0xd4d1c8, -10.2, y, s, 2.2, 0.16, 0.28);
  }
  for (const x of [-11.35, -9.05]) {
    kit.irod('metal', 0x777d80, x, 1.0, 9.5, x, galleryY + 1.0, 11.5, 0.025);
  }
  kit.solid(-10.2, 10.5, 1.25, 1.25);

  // Exposed cable trays, linear luminaires and hanging yellow power drops.
  for (const s of [2.4, 7, 11.6, 15.5]) {
    kit.ibox('metal', 0x747b7e, 0, h - 0.42, s, w - 0.8, 0.08, 0.18);
  }
  for (const x of [-8, -4, 0, 4, 8]) {
    kit.ibox('metal', 0x4c5357, x, h - 0.48, d / 2, 0.16, 0.1, d - 1);
    kit.ibox('glow', 0xfff8e8, x, h - 0.55, d / 2, 0.07, 0.025, d - 1.2);
  }
  for (const x of [-6, 0, 6]) {
    for (const s of [4, 8.5, 14.5]) {
      const ceiling = s > galleryFront ? galleryY - 0.35 : h - 0.35;
      kit.irod('matte', 0x303438, x, ceiling, s, x, ceiling - 0.55, s, 0.012);
      kit.ibox('gloss', 0xf2c400, x, ceiling - 0.62, s, 0.18, 0.22, 0.14);
    }
  }
  for (const x of [-7, 0, 7]) {
    kit.ibox('metal', 0x4c5357, x, galleryY - 0.42, 14.7, 0.14, 0.09, 5.4);
    kit.ibox('glow', 0xfff8e8, x, galleryY - 0.49, 14.7, 0.065, 0.025, 5.1);
  }

  function table(x, s, baseY = 0, ry = 0) {
    const P = (finish, colour, lx, y, ls, ww, hh, dd) =>
      propBox(kit, finish, colour, x, s, ry, lx, y + baseY, ls, ww, hh, dd);
    P('satin', 0xf4f3ee, 0, 0.78, 0, 3.2, 0.08, 1.25);
    for (const lx of [-1.42, 1.42]) {
      for (const ls of [-0.48, 0.48]) P('metal', 0x555b5e, lx, 0.38, ls, 0.06, 0.76, 0.06);
    }
    if (baseY === 0) kit.solidAt(x, s, ry, 1.65, 0.7);
  }

  function chair(x, s, baseY = 0, ry = 0, colour = 0x174d78) {
    const P = (finish, tint, lx, y, ls, ww, hh, dd) =>
      propBox(kit, finish, tint, x, s, ry, lx, y + baseY, ls, ww, hh, dd);
    P('fabric', colour, 0, 0.46, 0, 0.52, 0.1, 0.52);
    P('fabric', colour, 0, 0.82, 0.23, 0.52, 0.58, 0.1);
    for (const lx of [-0.2, 0.2]) {
      for (const ls of [-0.2, 0.2]) P('metal', 0x353b40, lx, 0.22, ls, 0.035, 0.44, 0.035);
    }
    if (baseY === 0) kit.solidAt(x, s, ry, 0.32, 0.32);
  }

  function computerDesk(x, s, baseY = 0, ry = 0) {
    table(x, s, baseY, ry);
    const P = (finish, colour, lx, y, ls, ww, hh, dd) =>
      propBox(kit, finish, colour, x, s, ry, lx, y + baseY, ls, ww, hh, dd);
    P('matte', 0x20262b, 0, 1.12, 0.18, 0.72, 0.48, 0.08);
    P('glow', 0x78909d, 0, 1.12, 0.13, 0.58, 0.34, 0.015);
    P('satin', 0xd8d9d5, 0, 0.84, -0.18, 0.62, 0.025, 0.22);
    P('matte', 0x252a2e, 0, 0.91, 0.18, 0.08, 0.18, 0.08);
  }

  // Lower studio worktables, orange task chairs and computer desks.
  for (const [x, s] of [[-5.3, 4.5], [5.3, 4.5], [-5.3, 8.2], [5.3, 8.2]]) {
    table(x, s);
    chair(x - 1.05, s - 1.05, 0, Math.PI, 0xd85b28);
    chair(x + 1.05, s + 1.05, 0, 0, 0xd85b28);
  }
  for (const x of [-10.4, 10.4]) {
    for (const s of [3.2, 6.2]) computerDesk(x, s, 0, x < 0 ? Math.PI / 2 : -Math.PI / 2);
  }
  for (const x of [-7, 0, 7]) computerDesk(x, 16.4, galleryY, 0);

  // Large pin-up partitions and original procedural architectural drawings.
  function partition(x, s, ry = 0, width = 3.8) {
    const P = (finish, colour, lx, y, ls, ww, hh, dd) =>
      propBox(kit, finish, colour, x, s, ry, lx, y, ls, ww, hh, dd);
    P('satin', 0xeeeeea, 0, 1.35, 0, width, 2.5, 0.12);
    for (const lx of [-width * 0.4, width * 0.4]) {
      P('metal', 0x555b5e, lx, 0.12, 0, 0.06, 0.24, 0.06);
      P('matte', 0x25292c, lx, 0.04, 0, 0.16, 0.08, 0.16);
    }
    kit.solidAt(x, s, ry, width / 2 + 0.1, 0.25);
  }
  partition(-8.7, 6.7, Math.PI / 2, 4.2);
  partition(8.7, 6.7, Math.PI / 2, 4.2);
  partition(-3.8, 9.7, 0, 3.4);
  partition(3.8, 9.7, 0, 3.4);

  const drawing = canvasTexture(1024, 768, (g, cw, ch) => {
    g.fillStyle = '#f4f1e8';
    g.fillRect(0, 0, cw, ch);
    const cells = 4;
    for (let row = 0; row < 3; row++) {
      for (let col = 0; col < cells; col++) {
        const x = 24 + col * (cw - 48) / cells;
        const y = 24 + row * (ch - 48) / 3;
        const ww = (cw - 48) / cells - 16;
        const hh = (ch - 48) / 3 - 16;
        g.fillStyle = '#fffefa';
        g.fillRect(x, y, ww, hh);
        g.strokeStyle = '#7b8790';
        g.lineWidth = 2;
        for (let i = 0; i < 5; i++) g.strokeRect(x + 12 + i * 8, y + 12 + i * 9, ww - 24 - i * 16, hh - 24 - i * 18);
        g.strokeStyle = '#b28b45';
        g.lineWidth = 3;
        g.beginPath();
        g.moveTo(x + 12, y + hh - 12);
        g.lineTo(x + ww - 12, y + 12);
        g.stroke();
      }
    }
  });
  kit.sign(drawing, -8.58, 1.55, 6.7, 3.5, 2.3, Math.PI / 2);
  kit.sign(drawing, 8.58, 1.55, 6.7, 3.5, 2.3, -Math.PI / 2);
  kit.sign(drawing, -3.8, 1.55, 9.62, 2.9, 2.3, 0);
  kit.sign(drawing, 3.8, 1.55, 9.62, 2.9, 2.3, 0);

  // Blue-chair critique area beneath the gallery, with a projection screen.
  for (const s of [13.0, 14.2, 15.4, 16.6]) {
    for (const x of [-6, -3, 0, 3, 6]) chair(x, s, 0, 0, 0x174d78);
  }
  const projection = canvasTexture(1024, 512, (g, cw, ch) => {
    g.fillStyle = '#e9e7df';
    g.fillRect(0, 0, cw, ch);
    g.strokeStyle = '#8b8172';
    g.lineWidth = 3;
    for (let i = 0; i < 6; i++) {
      g.strokeRect(90 + i * 35, 70 + i * 22, cw - 180 - i * 70, ch - 140 - i * 44);
    }
    fitText(g, 'MARYLEBONE ROAD · SECTION', cw / 2, ch - 42, cw - 100, 28, '#5c5548', 700);
  });
  kit.sign(projection, 0, 2.0, rearS - 0.14, 6.2, 2.15, 0);

  // Gallery café tables and task chairs, visible above the critique area.
  for (const x of [-7.5, 7.5]) {
    kit.icyl('satin', 0xf4f3ee, x, galleryY + 0.78, 13.6, 0.72, 0.06);
    kit.icyl('metal', 0x555b5e, x, galleryY + 0.38, 13.6, 0.05, 0.76);
    chair(x - 1.1, 13.6, galleryY, Math.PI / 2, 0xd85b28);
    chair(x + 1.1, 13.6, galleryY, -Math.PI / 2, 0xd85b28);
  }

  // Architectural model on a white plinth.
  kit.ibox('satin', 0xf5f3ed, 8.4, 0.55, 10.7, 1.1, 1.1, 1.1);
  kit.solid(8.4, 10.7, 0.65, 0.65);
  for (let i = 0; i < 5; i++) {
    kit.irod('metal', 0x9a7845, 7.95 + i * 0.22, 1.12, 10.35,
      8.85 - i * 0.12, 1.65 + (i % 2) * 0.25, 10.95, 0.018);
  }
  kit.ibox('satin', 0xd8c7a5, 8.4, 1.15, 10.7, 1.25, 0.08, 0.85);

  const sign = canvasTexture(1024, 256, (g, cw, ch) => {
    g.fillStyle = '#f4f1e8';
    g.fillRect(0, 0, cw, ch);
    g.fillStyle = '#173b63';
    g.fillRect(0, 0, cw, 12);
    fitText(g, 'UNIVERSITY OF WESTMINSTER', cw / 2, 72, cw - 80, 48, '#173b63', 800);
    fitText(g, 'MARYLEBONE CAMPUS · ARCHITECTURE STUDIOS', cw / 2, 142, cw - 100, 30, '#4c5862', 700);
    fitText(g, 'REPRESENTATIVE SECTION · DIMENSIONS ESTIMATED', cw / 2, 202, cw - 100, 22, '#8a6a32', 700);
  });
  kit.sign(sign, 0, 7.72, rearS - 0.14, 10.5, 0.82, 0);

  kit.lamp(0xfff2df, 14, 20, 0, h - 0.8, d * 0.35);
  kit.lamp(0xfff2df, 12, 17, 0, galleryY - 0.65, 14.5);
  kit.lamp(0xfff2df, 10, 16, 0, galleryY + 2.2, 16);
  group.add(kit.group);
  kit.flush(group);

  return { group, obstacles: kit.obstacles.slice(), spec };
}
