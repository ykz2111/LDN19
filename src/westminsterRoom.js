import { fabricationLab, plaque, podium } from './campus.js';
import * as THREE from 'three';
import {
  InteriorKit, canvasTexture, fitText, propBox
} from './interiorKit.js';

// Ground-floor Marylebone Campus foyer & podium (35 Marylebone Road, M35).
// Visitors enter from Marylebone Road at ground level before taking the lifts
// or stairs up to the refurbished 4F/5F Architecture Studios. Dimensions and
// layout are representative estimates informed by campus access descriptions.
export function buildWestminsterFoyer(surfaces, spec) {
  const S = surfaces.materials;
  const group = new THREE.Group();
  group.name = 'westminsterMaryleboneFoyer';
  group.position.set(spec.origin[0], 0, spec.origin[1]);
  group.rotation.y = spec.rot || 0;
  group.userData.daylight = true;

  const kit = new InteriorKit(S);
  const { width: w, depth: d, height: h } = spec;
  const rearS = d + 0.1;
  const sideX = w / 2 + 0.1;

  const floor = new THREE.MeshStandardMaterial({
    map: S.stone.map, normalMap: S.stone.normalMap, roughnessMap: S.stone.roughnessMap,
    color: 0xd6d2c9, roughness: 0.62, metalness: 0.02, envMapIntensity: 0.55
  });
  const wall = S.render.clone();
  wall.color.setHex(0xf1eee6);
  wall.vertexColors = false;
  wall.roughness = 0.88;
  const concrete = S.concrete.clone();
  concrete.color.setHex(0xc9c6bd);
  concrete.vertexColors = false;
  concrete.roughness = 0.9;
  const glass = S.glass.clone();
  glass.vertexColors = false;

  // Terrazzo/stone floor and coffered GLC/LCC concrete ceiling slab.
  kit.box(floor, 0, -0.05, d / 2, w, 0.1, d);
  kit.box(concrete, 0, h + 0.05, d / 2, w, 0.1, d);
  for (let x = -w / 2 + 1.5; x < w / 2; x += 3.0) {
    kit.ibox('matte', 0xb3b0a7, x, h - 0.14, d / 2, 0.24, 0.28, d);
  }
  for (let s = 1.5; s < d; s += 3.0) {
    kit.ibox('matte', 0xa8a59c, 0, h - 0.2, s, w, 0.2, 0.24);
  }

  // Front Marylebone Road glazing around automatic entrance doors.
  const doorHalf = 2.0;
  for (const side of [-1, 1]) {
    const segW = w / 2 - doorHalf;
    const cx = side * (doorHalf + segW / 2);
    kit.box(wall, cx, 0.25, 0.1, segW, 0.5, 0.2);
    kit.box(glass, cx, 2.05, 0.1, segW, 3.1, 0.08);
    kit.box(wall, cx, (3.6 + h) / 2, 0.1, segW, h - 3.6, 0.2);
    kit.ibox('satin', 0x454d53, side * (w / 2 - 0.12), 2.1, 0.12, 0.1, 4.2, 0.18);
  }
  kit.box(wall, 0, (3.6 + h) / 2, 0.1, doorHalf * 2, h - 3.6, 0.2);
  kit.ibox('satin', 0x454d53, 0, 3.55, 0.12, doorHalf * 2 + 0.16, 0.1, 0.2);
  for (const side of [-1, 1]) kit.ibox('satin', 0x454d53, side * doorHalf, 1.8, 0.12, 0.1, 3.6, 0.2);

  // Side walls with exposed structural concrete piers.
  for (const side of [-1, 1]) {
    kit.box(wall, side * sideX, h / 2, d / 2, 0.2, h, d);
    for (let s = 2.0; s <= d - 1.5; s += 4.5) {
      kit.box(concrete, side * (w / 2 - 0.2), h / 2, s, 0.4, h, 0.52);
    }
  }

  // Rear wall: glazed courtyard view flanking the central lift core to 4F/5F Studios.
  const coreHalf = 4.6;
  for (const side of [-1,1]) {
    kit.box(concrete, side*8.3, (3.7+h)/2, rearS, 7.4, h-3.7, .2);
  }
  kit.box(concrete, 0, h/2, rearS, coreHalf*2, h, .24);
  podium(kit, spec, concrete, glass);

  // Entrance mat and recessed ceiling luminaire grid.
  const matTex = canvasTexture(512, 192, (g, cw, ch) => {
    g.fillStyle = '#252b31'; g.fillRect(0, 0, cw, ch);
    g.strokeStyle = '#c8a24a'; g.lineWidth = 5; g.strokeRect(10, 10, cw - 20, ch - 20);
    fitText(g, 'UNIVERSITY OF WESTMINSTER', cw / 2, ch * 0.42, cw - 60, 32, '#f4f2ec', 800);
    fitText(g, '35 MARYLEBONE ROAD · M35 FOYER', cw / 2, ch * 0.74, cw - 80, 22, '#cbd6e2', 700);
  });
  kit.decal(matTex, 0, 1.35, 3.4, 1.25, 0.012, 0);

  for (const s of [3.2, 8.2, 13.4]) {
    for (const x of [-6.5, 0, 6.5]) {
      kit.ibox('metal', 0x3f464c, x, h - 0.34, s, 2.8, 0.06, 0.32);
      kit.ibox('glow', 0xfff5e4, x, h - 0.38, s, 2.6, 0.025, 0.2);
    }
  }

  // Main low-profile accessible reception desk (left of central aisle).
  const deskX = -5.6, deskS = 6.2;
  kit.ibox('satin', 0x0f2747, deskX, 0.5, deskS, 4.6, 1.0, 0.92);
  kit.ibox('satin', 0xf2efe7, deskX, 1.03, deskS, 4.7, 0.07, 1.04);
  kit.ibox('satin', 0xd6b15c, deskX + 1.5, 0.42, deskS - 0.12, 1.45, 0.78, 0.76);
  kit.ibox('satin', 0xf2efe7, deskX + 1.5, 0.82, deskS - 0.08, 1.52, 0.05, 0.84);
  kit.solid(deskX, deskS, 2.45, 0.62);
  const deskSign = canvasTexture(512, 128, (g, cw, ch) => {
    g.fillStyle = '#0f2747'; g.fillRect(0, 0, cw, ch);
    g.fillStyle = '#c8a24a'; g.fillRect(0, ch - 8, cw, 8);
    fitText(g, 'MARYLEBONE RECEPTION · M35', cw / 2, ch * 0.48, cw - 40, 34, '#ffffff', 800);
  });
  kit.sign(deskSign, deskX - 0.6, 0.58, deskS - 0.47, 2.7, 0.55, 0);

  // Speedgates / card-access barriers (accessible centre gate left open).
  const gateXs = [-2.5, -1.35, 1.35, 2.5];
  const gateS = 9.4;
  for (const gx of gateXs) {
    kit.ibox('metal', 0xadb4ba, gx, 0.5, gateS, 0.22, 1.0, 1.36);
    kit.ibox('matte', 0x20262c, gx, 1.02, gateS, 0.24, 0.04, 1.4);
    kit.ibox('glow', 0x45cc7c, gx, 1.05, gateS - 0.48, 0.12, 0.015, 0.16);
    kit.solid(gx, gateS, 0.15, 0.72);
  }
  for (const x of [-1.925, 1.925]) {
    kit.box(glass, x, 0.65, gateS, 0.82, 0.62, 0.03);
    kit.solid(x, gateS, 0.46, 0.16);
  }

  // Architectural vitrine & campus directory wall on the right side.
  kit.ibox('satin', 0xf3f0e8, 8.2, 0.52, 6.2, 2.4, 1.04, 1.15);
  kit.box(glass, 8.2, 1.48, 6.2, 2.25, 0.86, 1.02);
  kit.ibox('satin', 0xdecbb0, 8.2, 1.12, 6.2, 1.7, 0.14, 0.75);
  kit.solid(8.2, 6.2, 1.3, 0.68);

  const dirBoard = canvasTexture(768, 512, (g, cw, ch) => {
    g.fillStyle = '#112238'; g.fillRect(0, 0, cw, ch);
    g.fillStyle = '#c8a24a'; g.fillRect(0, 0, cw, 16);
    fitText(g, 'MARYLEBONE CAMPUS · DIRECTORY', cw / 2, 58, cw - 60, 36, '#ffffff', 900);
    const levels = [
      ['4F – 5F', 'Architecture & Cities Studios · Fabrication Lab', '#f2c400'],
      ['1F – 3F', 'Westminster Business School · Lecture Theatres', '#89b4e3'],
      ['GF · M35', 'Main Reception · Library · Podium Courtyard', '#dbe6f2'],
      ['LG · B1', 'Ambika P3 Subterranean Exhibition Hall (1,300 m²)', '#e09f5a']
    ];
    levels.forEach(([lvl, title, badge], idx) => {
      const y = 128 + idx * 88;
      g.fillStyle = '#193252'; g.fillRect(34, y, cw - 68, 68);
      g.fillStyle = badge; g.fillRect(34, y, 128, 68);
      fitText(g, lvl, 98, y + 35, 112, 26, '#0d1927', 900);
      fitText(g, title, 182, y + 35, cw - 230, 22, '#f5f7fa', 700, 'left');
    });
  });
  kit.sign(dirBoard, 11.78, 2.1, 6.2, 3.2, 2.1, -Math.PI / 2);

  // Seating bench beside right glazing.
  for (const bx of [7.2, 9.8]) {
    kit.ibox('satin', 0x6f5944, bx, 0.44, 12.6, 1.9, 0.08, 0.56);
    for (const lx of [-0.75, 0.75]) kit.ibox('metal', 0x2f353b, bx + lx, 0.22, 12.6, 0.08, 0.44, 0.48);
    kit.solid(bx, 12.6, 1.0, 0.34);
  }

  // Lift lobby & stair core at rear center (target for 4F/5F Architecture Studio).
  for (let i = -1; i <= 1; i++) {
    const lx = i * 1.55;
    kit.ibox('metal', 0xb7bdc2, lx - 0.32, 1.15, rearS - 0.22, 0.6, 2.22, 0.06);
    kit.ibox('metal', 0xc2c7cb, lx + 0.32, 1.15, rearS - 0.22, 0.6, 2.22, 0.06);
    kit.ibox('matte', 0x24282e, lx, 1.15, rearS - 0.25, 0.03, 2.22, 0.04);
    kit.ibox('matte', 0x161c22, lx, 2.42, rearS - 0.23, 0.7, 0.2, 0.06);
    kit.ibox('glow', 0xffcb5c, lx, 2.42, rearS - 0.27, 0.36, 0.08, 0.02);
  }
  kit.solid(0, rearS - 0.35, 2.6, 0.35);

  kit.ibox('satin',0x373f47,-3.4,1.22,rearS-.2,1.6,2.44,.14);
  kit.ibox('metal',0xaaaeb1,-3,1.1,rearS-.3,.55,.055,.06);
  plaque(kit,'↓  B1  /  AMBIKA P3',-3.4,2.67,rearS-.26,2,0,'#ef8251');
  const liftHeader = canvasTexture(1024, 160, (g, cw, ch) => {
    g.fillStyle = '#0f2747'; g.fillRect(0, 0, cw, ch);
    g.fillStyle = '#f2c400'; g.fillRect(0, ch - 12, cw, 12);
    fitText(g, 'LIFTS & STAIRS  ↑  4F / 5F ARCHITECTURE STUDIOS', cw / 2, ch * 0.46, cw - 60, 40, '#ffffff', 900);
    fitText(g, 'Gallery stairs on left  ·  CAT Lab on right', cw / 2, ch * 0.80, cw - 80, 22, '#cbd8ea', 700);
  });
  kit.sign(liftHeader, 0, 3.12, rearS - 0.26, 5.4, 0.84, 0);

  kit.lamp(0xfff4e2, 14, 22, 0, h - 0.6, d * 0.45);
  group.add(kit.group);
  kit.flush(group);

  return { group, obstacles: kit.obstacles.slice(), spec };
}

// Marylebone Campus 4F/5F architecture-studio section (1966–70 GLC complex,
// 2015 Jestico + Whiles open-plan refurbishment). A shared stair profile connects both levels. Dimensions and positions are estimates.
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

  // Entrance lift/stair lobby wall with a clear central doorway and glazed side lights.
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
  kit.ibox('matte', 0x384353,0,2,.1,3.55,4,.16);
  for (const side of [-1,1]) {
    kit.ibox('metal',0x989d9e,side*.73,1.35,.2,1.44,2.7,.1);
    kit.ibox('glow',0xffd200,side*1.6,1.3,.24,.14,.08,.04);
  }
  const returnSign = canvasTexture(512, 96, (g, cw, ch) => {
    g.fillStyle = '#0f2747'; g.fillRect(0, 0, cw, ch);
    fitText(g, 'LIFT ↓ GROUND FOYER (M35) · E', cw / 2, ch / 2 + 1, cw - 36, 26, '#f2c400', 800);
  });
  kit.sign(returnSign, 0, 3.45, 0.24, 3.4, 0.56, Math.PI);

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

  // Cut the guard and terminate its rails at the stair strings.
  const stairX = -10.2, half = 1.15, start = 5.5, run = galleryFront-start;
  for (const [left,right] of [[-w/2,stairX-half],[stairX+half,w/2]]) {
    const x = (left+right)/2;
    kit.ibox('satin',0xf0efe9,x,galleryY+.2,galleryFront,right-left,.4,.14);
    kit.box(glass,x,galleryY+.74,galleryFront,right-left,.68,.04);
    kit.ibox('metal',0x777d80,x,galleryY+1.1,galleryFront,right-left,.06,.09);
    for (let px=left;px<right;px+=2.4) kit.ibox('metal',0x777d80,px,galleryY+.74,galleryFront,.04,.68,.06);
  }
  const steps = 20;
  for (let i=0;i<steps;i++) {
    const y = galleryY*(i+1)/steps, s = start+run*(i+.5)/steps;
    kit.ibox('matte',0xd4d1c8,stairX,y/2,s,half*2,y,run/steps);
    kit.ibox('satin',0x353934,stairX,y+.005,s-.12,half*2,.01,.05);
  }
  for (const side of [-1,1]) {
    const x = stairX+side*half;
    kit.irod('metal',0x777d80,x,1.1,start,x,galleryY+1.1,galleryFront,.032);
    for (let i=0;i<=steps;i+=4) kit.icyl('metal',0x777d80,x,galleryY*i/steps+.55,start+run*i/steps,.024,1.1);
  }
  // The same x/s footprint has two floors. The previous elevation selects
  // the deck only after crossing the upper landing, in either direction.
  function floorAt(x,s,previous) {
    const dx = Math.abs(x-stairX);
    if (s >= start && s < galleryFront) {
      if (Math.abs(dx-half) < .19) return NaN;
      if (dx < half) return (s-start)*galleryY/run;
    }
    if (s >= galleryFront && previous > galleryY-.1) {
      if (s < galleryFront+.25 && dx > half-.19) return NaN;
      if (s>16.6 && Math.abs(Math.abs(x)%18-9)<.4) return NaN;
      if (s>15.5 && s<17.3 && galleryDesks.some(cx=>Math.abs(x-cx)<1.86)) return NaN;
      if (Math.abs(s-13.6)<.92 && Math.abs(Math.abs(x)-7.5)<1.6) return NaN;
      return galleryY;
    }
    if (s>=galleryFront && s<galleryFront+.25 && dx<half+.2) return NaN;
    return 0;
  }
  plaque(kit, '5F  ↑  COMPUTER GALLERY', stairX, galleryY+.23, d-.2, 4.4);
  fabricationLab(kit);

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
  for (const [x, s] of [[-5.3, 3.65], [5.3, 3.65], [-5.3, 8.2], [5.3, 8.2]]) {
    table(x, s);
    chair(x - 1.05, s - 1.05, 0, Math.PI, 0xd85b28);
    chair(x + 1.05, s + 1.05, 0, 0, 0xd85b28);
  }
  for (const x of [-10.4, 10.4]) {
    for (const s of (x < 0 ? [2.8] : [3.2, 7.2])) computerDesk(x, s, 0, x < 0 ? Math.PI / 2 : -Math.PI / 2);
  }
  const galleryDesks = [-49,-43,-38,-32,-24,-18,-13,-7,0,7,13,18,24,32,38,43,49];
  for (const x of galleryDesks) computerDesk(x, 16.4, galleryY, 0);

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
  partition(-8.4, 7.65, Math.PI / 2, 3.6);
  partition(8.7, 7.65, Math.PI / 2, 3.6);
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
  kit.sign(drawing, -8.28, 1.55, 7.65, 3.4, 2.3, Math.PI / 2);
  kit.sign(drawing, 8.58, 1.55, 7.65, 3.4, 2.3, -Math.PI / 2);
  kit.sign(drawing, -3.8, 1.55, 9.62, 2.9, 2.3, 0);
  kit.sign(drawing, 3.8, 1.55, 9.62, 2.9, 2.3, 0);

  // Six repeated structural bays along a continuous studio floor.
  const bay = w/6;
  for (let i=0;i<6;i++) {
    const x = (i-2.5)*bay;
    kit.box(concrete,x,h-.55,d/2,.32,.5,d);
    for (const y of [galleryY-.36,h-.84]) {
      kit.ibox('glow',0xfff8de,x,y,y>galleryY?6:14.5,.18,.04,y>galleryY?11:5);
    }
    for (const s of [2,17]) {
      kit.box(concrete,x, h/2,s,.38,h,.38);
      kit.solid(x,s,.4,.4);
    }
    plaque(kit,'STUDIO   /   0'+(i+1),x,4.24,d-.17,4.3);
    if (Math.abs(x)<12) continue;
    for (const dx of [-5,0,5]) {
      if (x===27 && dx<0) continue;
      const tx=x+dx;
      for (const s of [3.1,10.5,14.4]) {
        if (x===27 && dx===0 && s===10.5) continue;
        table(tx,s);
        chair(tx-1,s-1,0,Math.PI,0xd85b28);
        kit.ibox('satin',0xd8bc90,tx,.85,s,2.6,.06,.94);
        for (let j=0;j<7;j++) {
          const height=.14+((j+i)%4)*.11;
          kit.ibox('matte',0xf3eddf,tx-1+j*.33,.88+height/2,s+.13*Math.sin(j),.25,height,.42);
        }
      }
      if (x!==27) {
        partition(tx,8.5,0,3.2);
        kit.sign(drawing,tx,1.5,8.41,2.9,2.2);
      }
    }
  }

  // Tiered crit seating faces the projection wall. Leave a central aisle.
  for (let row=0; row<4; row++) {
    const s = 13+row*1.1, rise=(4-row)*.15;
    for (const side of [-1,1]) {
      kit.ibox('matte',0x655a4d,side*3.8,rise/2,s,5.4,rise,1.1);
      kit.solid(side*3.8,s,2.85,.64);
      for (let i=0;i<6;i++) chair(side*(1.6+i*.88),s,rise,Math.PI);
    }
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
    fitText(g, 'MARYLEBONE CAMPUS · 4F/5F ARCHITECTURE STUDIOS', cw / 2, 142, cw - 100, 30, '#4c5862', 700);
    fitText(g, 'REPRESENTATIVE SECTION · DIMENSIONS ESTIMATED', cw / 2, 202, cw - 100, 22, '#8a6a32', 700);
  });
  kit.sign(sign, 0, 7.72, rearS - 0.14, 10.5, 0.82, 0);

  kit.lamp(0xfff2df, 14, 20, 0, h - 0.8, d * 0.35);
  kit.lamp(0xfff2df, 12, 17, 0, galleryY - 0.65, 14.5);
  kit.lamp(0xfff2df, 10, 16, 0, galleryY + 2.2, 16);
  group.add(kit.group);
  kit.flush(group);

  return { group, floorAt, obstacles: kit.obstacles.slice(), spec };
}
