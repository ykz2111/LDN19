import * as THREE from 'three';
import { canvasTexture } from './interiorKit.js';

// Authored west-London fittings: the listed K8 kiosk on Northwick Park's
// island platform, park pitches and play equipment, the Terminal 5 fountain
// and a British Airways long-haul aircraft. Everything is original geometry
// sharing a small material/geometry cache so a site still costs few draws.

// ---------------------------------------------------------------- K8 kiosk

/// The Grade II listed K8 telephone kiosk (Mark 2) on Northwick Park's island
/// platform: square cast-iron red box, glazed sides and shallow domed crown.
export function kioskK8(k, x, s, ry = 0) {
  const w = .94, h = 2.42, red = 0xb3201c;
  const cos = Math.cos(ry), sin = Math.sin(ry);
  const part = (finish, colour, lx, y, ls, ww, hh, dd) => {
    k.ibox(finish, colour, x + lx * cos - ls * sin, y, s + lx * sin + ls * cos, ww, hh, dd, ry);
  };
  part('matte', 0x2c2a27, 0, .05, 0, w + .12, .1, w + .12);
  k.icone('satin', red, x, h + .26, s, .55, .24);
  k.icyl('glow', 0xffecbf, x, h + .21, s, .33, .035);
  part('satin', red, 0, h + .075, 0, w + .1, .15, w + .1);
  for (const side of [-1, 1]) {
    part('satin', red, side * (w / 2 - .055), h / 2 + .06, 0, .11, h, .11);
    part('satin', red, 0, h / 2 + .06, side * (w / 2 - .055), .11, h, .11);
  }
  for (const side of [-1, 1]) {
    part('satin', red, side * (w / 2 - .025), 1.32, 0, .065, .46, w - .08);
    part('satin', red, side * (w / 2 - .025), .33, 0, .065, .44, w - .08);
    part('gloss', 0x27343d, side * (w / 2 - .025), 1.06, 0, .045, 1.04, w - .16);
    if (side > 0) {
      part('gloss', 0x27343d, 0, 1.06, side * (w / 2 - .025), w - .16, 1.04, .045);
    } else {
      part('satin', red, 0, 1.1, side * (w / 2 - .02), w - .08, 1.04, .06);
      part('gloss', 0x27343d, 0, 1.22, side * (w / 2 - .002), w - .3, .74, .03);
      part('metal', 0xb8bec0, .24, 1.0, side * (w / 2 + .02), .035, .24, .04);
      part('satin', red, 0, h - .05, side * (w / 2 - .025), w - .08, .36, .065);
    }
  }
  k.solid(x, s, .57, .57);
}

// ---------------------------------------------------------------- park pitches

/// White line markings and goal frames for a mown grass pitch (either
/// orientation; the longer side is the touchline).
export function pitch(k, { x0, x1, s0, s1, colour = 0xf1efe5, y = .052, goals = true }) {
  const w = x1 - x0, d = s1 - s0, cx = (x0 + x1) / 2, cs = (s0 + s1) / 2;
  const stroke = (x, s, lw, ld) => k.ibox('matte', colour, x, y, s, lw, .018, ld);
  const lw = .16;
  stroke(cx, s0 + lw / 2, w, lw);
  stroke(cx, s1 - lw / 2, w, lw);
  stroke(x0 + lw / 2, cs, lw, d);
  stroke(x1 - lw / 2, cs, lw, d);
  const alongX = w >= d;
  const half = (alongX ? d : w) * .5;
  const ceil = Math.min(2.4, half * .34);
  if (alongX) {
    stroke(cx, cs, lw, d);
    k.iring('matte', colour, cx, y + .006, cs, ceil, 1);
    for (const side of [-1, 1]) {
      const ex = side < 0 ? x0 : x1, dir = side < 0 ? 1 : -1;
      const gx = ex + dir * Math.min(3.4, w * .2);
      stroke(gx, cs, lw, d * .56);
      for (const ds of [-1, 1]) stroke(ex + dir * Math.min(1.7, w * .1), cs + ds * d * .28, Math.min(3.4, w * .2), lw);
      if (goals) goal(k, ex + dir * .18, cs, 'x', dir, colour);
    }
  } else {
    stroke(cx, cs, w, lw);
    k.iring('matte', colour, cx, y + .006, cs, ceil, 1);
    for (const side of [-1, 1]) {
      const es = side < 0 ? s0 : s1, dir = side < 0 ? 1 : -1;
      const gs = es + dir * Math.min(3.4, d * .2);
      stroke(cx, gs, w * .56, lw);
      for (const dx of [-1, 1]) stroke(cx + dx * w * .28, es + dir * Math.min(1.7, d * .1), lw, Math.min(3.4, d * .2));
      if (goals) goal(k, cx, es + dir * .18, 's', dir, colour);
    }
  }
}

function goal(k, x, s, axis, dir, colour) {
  const metal = 0xe9ece8, half = 1.05, h = 1.35, r = .052;
  if (axis === 'x') {
    for (const ds of [-half, half]) k.icyl('metal', metal, x, h / 2, s + ds, r, h);
    k.irod('metal', metal, x, h, s - half, x, h, s + half, r);
    k.irod('matte', colour, x + dir * .9, .06, s - half, x + dir * .9, .06, s + half, .03);
  } else {
    for (const dx of [-half, half]) k.icyl('metal', metal, x + dx, h / 2, s, r, h);
    k.irod('metal', metal, x - half, h, s, x + half, h, s, r);
    k.irod('matte', colour, x - half, .06, s + dir * .9, x + half, .06, s + dir * .9, .03);
  }
}

/// A rolled cricket square with creases, stumps and bails.
export function cricketSquare(k, { x, s0, s1, width = 2.4, y = .055 }) {
  const cs = (s0 + s1) / 2, d = s1 - s0;
  k.ibox('matte', 0xd7c49b, x, y - .012, cs, width, .024, d);
  for (const e of [s0 + 1.1, s1 - 1.1]) {
    k.ibox('matte', 0xf6f3e9, x, y + .01, e, width - .18, .012, .06);
    for (const dx of [-.16, 0, .16]) k.icyl('satin', 0xe8d8b2, x + dx, y + .36, e, .025, .72);
    k.ibox('satin', 0xd8c59c, x + .1, y + .74, e, .18, .018, .024);
  }
}

/// Play area: safety surface, swing frame, slide tower, see-saw and springers.
export function playground(k, { x, s }) {
  k.ibox('matte', 0x6c5b73, x, .035, s, 9, .05, 7.5);
  const post = 0x2f6f6a, red = 0xd44a2f, yellow = 0xf0b432, blue = 0x3f77b5;
  // swing set
  const sx = x - 2.4, sy = 2.35;
  for (const dx of [-1.9, 0, 1.9]) {
    k.icyl('metal', post, sx + dx, sy / 2, s, .065, sy);
    if (dx !== 0) {
      k.irod('metal', post, sx + dx, sy, s, sx + dx, .05, s + (dx < 0 ? -.9 : .9), .045);
      k.irod('metal', post, sx + dx, sy, s, sx + dx, .05, s - (dx < 0 ? -.9 : .9), .045);
    }
  }
  k.irod('metal', post, sx - 1.9, sy, s, sx + 1.9, sy, s, .065);
  for (const dx of [-.75, .75]) {
    for (const side of [-1, 1]) k.irod('metal', 0x5a6166, sx + dx + side * .24, sy, s, sx + dx + side * .24, .58, s, .016);
    k.ibox('satin', 0x24292c, sx + dx, .56, s, .52, .05, .22);
  }
  // slide tower
  const tx = x + 2.1, top = 1.35;
  for (const dx of [-.75, .75]) for (const ds of [-.75, .75]) k.icyl('metal', post, tx + dx, top / 2, s + ds, .055, top);
  k.ibox('satin', 0xd8d2c4, tx, top, s, 1.7, .1, 1.7);
  k.icone('satin', red, tx, top + .95, s, 1.25, .8);
  for (const side of [-1, 1]) k.ibox('satin', 0xf1ede0, tx + side * .75, top + .45, s, .07, .8, 1.5);
  k.ibox('satin', 0xf1ede0, tx, top + .45, s + .75, 1.5, .8, .07);
  // ladders and chute (tilted plank to the east)
  for (const ds of [-.45, .45]) k.irod('metal', 0xb7bcc0, tx - .72, top, s + ds, tx - 1.35, .05, s + ds, .04);
  for (let i = 1; i < 5; i++) k.irod('satin', yellow, tx - .72 - i * .15, top - i * .27, s - .45, tx - .72 - i * .15, top - i * .27, s + .45, .03);
  k.push('satin', yellow, 'box', tx + 2.05, .64, s + .25, 2.8, .1, .78, 0, 0, -.32);
  for (const ds of [-.32, .32]) k.irod('metal', 0x8a9196, tx + 1.0, .56, s + .25 + ds, tx + 3.05, .04, s + .25 + ds, .035);
  // see-saw and two springers
  k.icyl('metal', 0x4b5358, x - .4, .28, s + 2.9, .18, .56);
  k.push('satin', blue, 'box', x - .4, .62, s + 2.9, 3.4, .07, .34, 0, .35, .08);
  for (const dx of [-1.45, 1.45]) k.irod('metal', 0x444b50, x - .4 + dx, .52, s + 2.9 + dx * .12, x - .4 + dx, .95, s + 2.9 + dx * .12, .03);
  for (const [dx, c] of [[1.4, red], [2.5, yellow]]) {
    k.icyl('metal', 0x4e565a, x + dx, .2, s + 2.9, .09, .4);
    k.iball('satin', c, x + dx, .54, s + 2.9, .72, .44, .86);
    k.iball('satin', 0xf2ede2, x + dx + .22, .68, s + 2.9 + .26, .32, .3, .32);
    k.irod('metal', 0x4e565a, x + dx - .26, .66, s + 2.9 - .2, x + dx - .26, .94, s + 2.9 - .34, .022);
    k.irod('metal', 0x4e565a, x + dx + .26, .66, s + 2.9 - .2, x + dx + .26, .94, s + 2.9 - .34, .022);
    k.irod('metal', 0x4e565a, x + dx - .26, .94, s + 2.9 - .34, x + dx + .26, .94, s + 2.9 - .34, .022);
  }
  k.solid(x - 1.3, s, 1.7, 1.0);
  k.solid(x + 1.8, s, 1.2, 1.0);
  k.solid(x, s + 2.9, 2.1, .55);
}

/// Outdoor gym stations: pull-up frame, parallel bars, air walker, sit-up bench.
export function outdoorGym(k, { x, s }) {
  k.ibox('matte', 0x5b6657, x, .03, s, 9, .045, 6.4);
  const steel = 0x4f5e66, accent = [0x379c7d, 0xe98f2d, 0x3f77b5];
  // pull-up frame
  for (const dx of [-1.9, 1.9]) k.icyl('metal', steel, x - 2.4 + dx, 1.2, s - 1.7, .06, 2.4);
  k.irod('metal', steel, x - 4.3, 2.4, s - 1.7, x - .5, 2.4, s - 1.7, .055);
  k.irod('metal', accent[0], x - 3.3, 2.4, s - 1.7, x - 2.4, 2.4, s - 1.7, .075);
  k.irod('metal', accent[0], x - 1.5, 2.4, s - 1.7, x - .6, 2.4, s - 1.7, .075);
  // parallel bars
  for (const ds of [-.65, .65]) {
    for (const dx of [-1.4, 1.4]) k.icyl('metal', steel, x + dx, .68, s + ds, .045, 1.36);
    k.irod('metal', accent[1], x - 1.4, 1.36, s + ds, x + 1.4, 1.36, s + ds, .05);
  }
  // air walker
  k.icyl('metal', steel, x + 2.9, 1.05, s - .6, .075, 2.1);
  k.irod('metal', steel, x + 2.9, 2.1, s - .6, x + 2.0, 2.1, s - .6, .05);
  k.irod('metal', steel, x + 2.9, 2.1, s - .6, x + 3.8, 2.1, s - .6, .05);
  for (const dx of [-.5, .5]) {
    k.irod('metal', accent[2], x + 2.9 + dx, 2.05, s - .6, x + 2.9 + dx, .45, s - .6, .04);
    k.ibox('satin', 0x2a3033, x + 2.9 + dx, .42, s - .6, .58, .06, .28);
  }
  // sit-up bench
  k.push('satin', accent[1], 'box', x - 2.3, .56, s + 1.7, 2.1, .1, .56, 0, .2, -.18);
  for (const dx of [-1.1, 1.1]) k.icyl('metal', steel, x - 2.3 + dx, .34, s + 1.7 + dx * .18, .04, .68);
  k.irod('metal', steel, x - 3.1, .9, s + 1.4, x - 1.5, .9, s + 1.4, .04);
  k.solid(x - 2.4, s - 1.7, 2.0, .45);
  k.solid(x, s, 1.7, .95);
  k.solid(x + 2.9, s - .6, .65, .45);
  k.solid(x - 2.3, s + 1.7, 1.15, .45);
}

// ---------------------------------------------------------------- notice boards

/// Framed notice board on two metal posts. `ry` follows the sign convention:
/// 0 faces the approach (-s), PI faces +s, +-PI/2 face east/west.
export function noticeBoard(k, texture, { x, s, ry = 0, w = 3.2, h = 1.7, posts = true, double = false, solid = true }) {
  const dxFront = Math.sin(ry) * .065, dsFront = -Math.cos(ry) * .065;
  if (posts) {
    for (const side of [-1, 1]) {
      const px = x + side * (w / 2 - .18) * Math.cos(ry);
      const ps = s + side * (w / 2 - .18) * Math.sin(ry);
      k.icyl('metal', 0x41494d, px, (h + 1.0) / 2, ps, .055, h + 1.0);
    }
  }
  k.ibox('satin', 0x252b2e, x, 1.14, s, w + .16, h + .18, .085, ry);
  k.sign(texture, x + dxFront, 1.14, s + dsFront, w, h, ry);
  if (double) k.sign(texture, x - dxFront, 1.14, s - dsFront, w, h, ry + Math.PI);
  if (solid) k.solidAt(x, s, ry, w / 2 + .05, .18);
}

// ---------------------------------------------------------------- fountain

let jetGeo = null, jetCone = null, jetMat = null;

/// Dancing fountain: stone basin, centre bowl and a ring of animated jets.
/// Returns a small update(t) callback, or null when a shared jet material is
/// restored from another call (only one fountain is built per cached site).
export function fountain(k, { x, s, radius = 3.4 }) {
  k.icyl('matte', 0xb3b0a4, x, .24, s, radius, .48);
  k.iring('matte', 0x8f8d84, x, .55, s, radius, 1);
  k.icyl('gloss', 0x527e90, x, .515, s, radius - .3, .05);
  k.icyl('matte', 0xb3b0a4, x, .82, s, .95, .52);
  k.icyl('gloss', 0x70a0b0, x, 1.1, s, .76, .04);
  k.icyl('metal', 0x6d7579, x, 1.28, s, .12, .36);
  jetGeo ??= new THREE.CylinderGeometry(.016, .05, 1, 7, 1);
  jetCone ??= new THREE.ConeGeometry(.82, 1, 18, 1, true);
  jetMat ??= new THREE.MeshBasicMaterial({
    color: 0xd8eff8, transparent: true, opacity: .55, depthWrite: false,
    side: THREE.DoubleSide, toneMapped: false, fog: false
  });
  const jets = [];
  const add = (dx, ds, h, cone = false) => {
    const mesh = new THREE.Mesh(cone ? jetCone : jetGeo, jetMat);
    mesh.position.set(x + dx, 1.46 + h / 2, -(s + ds));
    mesh.scale.set(cone ? 1 : 1, h, cone ? 1 : 1);
    mesh.userData = { base: h, phase: jets.length * .77, floor: 1.46 };
    mesh.name = 'fountain jet';
    k.group.add(mesh);
    jets.push(mesh);
  };
  add(0, 0, 2.5);
  for (let i = 0; i < 8; i++) {
    const a = i * Math.PI / 4 + .2;
    add(Math.cos(a) * 1.03, Math.sin(a) * 1.03, .95 + (i % 3) * .22);
  }
  add(0, 0, 1.55, true);
  k.solid(x, s, radius * .82, radius * .82);
  return (t) => {
    for (const j of jets) {
      const swell = .84 + .16 * Math.sin(t * 1.9 + j.userData.phase) + .04 * Math.sin(t * 5.1 + j.userData.phase * 2);
      j.scale.y = j.userData.base * swell;
      j.position.y = j.userData.floor + j.scale.y / 2;
    }
  };
}

// ---------------------------------------------------------------- glazing

/// A glass panel leaning in at `tilt` radians from vertical (Terminal 5's
/// facades lean 6.5 degrees). The base sits on line s and the head moves +s.
export function tiltedGlass(k, material, x0, x1, s, h, tilt = 6.5 * Math.PI / 180, sill = 0) {
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(x1 - x0, (h-sill)/Math.cos(tilt)), material);
  const mid = (h+sill)/2;
  mesh.position.set((x0 + x1) / 2, mid, -s - mid * Math.tan(tilt));
  mesh.rotation.x = -tilt;
  mesh.name = 'tilted glazing';
  k.group.add(mesh);
  return mesh;
}

// ---------------------------------------------------------------- airliner

let air = null;

function liveryTexture() {
  return canvasTexture(512, 512, (g, w, h) => {
    const cx = w / 2, cy = h / 2;
    g.clearRect(0, 0, w, h);
    // Red, white and blue speedmarque ribbons.
    g.lineCap = 'butt';
    const band = (colour, y0, y1, skewTop, skewBottom) => {
      g.fillStyle = colour;
      g.beginPath();
      g.moveTo(40, y0 - 90); g.lineTo(40, y1 - 90); g.lineTo(430, y1 + 130); g.lineTo(430, y0 + 130);
      g.closePath(); g.fill();
    };
    g.save();
    g.beginPath(); g.rect(0, 0, w, h); g.clip();
    band('#c8102e', 250, 320, 0, 0);
    g.fillStyle = '#ffffff'; g.beginPath();
    g.moveTo(30, 196); g.quadraticCurveTo(260, 220, 470, 396); g.lineTo(470, 420);
    g.quadraticCurveTo(260, 250, 30, 222); g.closePath(); g.fill();
    g.fillStyle = '#1b3f94'; g.beginPath();
    g.moveTo(30, 168); g.quadraticCurveTo(260, 190, 470, 360); g.lineTo(470, 392);
    g.quadraticCurveTo(260, 222, 30, 196); g.closePath(); g.fill();
    g.restore();
  });
}

function titleTexture() {
  return canvasTexture(1024, 128, (g, w, h) => {
    g.clearRect(0, 0, w, h);
    g.font = '800 74px Arial';
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillStyle = '#1b2f6b';
    g.fillText('BRITISH AIRWAYS', w / 2, h / 2 + 3);
  });
}

function buildAirShared() {
  if (air) return air;
  const mat = (color, roughness = .42, metalness = .2, extra = {}) =>
    new THREE.MeshStandardMaterial({ color, roughness, metalness, envMapIntensity: .95, dithering: true, ...extra });
  const materials = {
    white: mat(0xf1efe8, .38, .16),
    belly: mat(0x1b2f6b, .4, .18, { side: THREE.DoubleSide }),
    blue: mat(0x1b3f94, .4, .2),
    red: mat(0xc8102e, .45, .12),
    tail: mat(0x16285c, .36, .22, { side: THREE.DoubleSide }),
    wing: mat(0xd3d8dc, .44, .42, { side: THREE.DoubleSide }),
    dark: mat(0x18222b, .35, .3),
    tire: mat(0x15181a, .9, .02),
    grey: mat(0x8d969c, .46, .5),
    intake: mat(0x2b333a, .5, .40, { side: THREE.DoubleSide })
  };
  const fus = new THREE.CylinderGeometry(2.55, 2.55, 52, 26, 1);
  fus.rotateX(Math.PI / 2);
  const nose = new THREE.ConeGeometry(2.55, 10, 26, 1);
  nose.rotateX(-Math.PI / 2);
  const tailCone = new THREE.ConeGeometry(2.55, 13, 26, 1);
  tailCone.rotateX(Math.PI / 2);
  const lower = new THREE.CylinderGeometry(2.58, 2.58, 47, 26, 1, true, -Math.PI / 2, Math.PI);
  lower.rotateX(Math.PI / 2);
  const wingShape = new THREE.Shape();
  wingShape.moveTo(0, 4.2); wingShape.lineTo(28, -8.6); wingShape.lineTo(28, -12.6); wingShape.lineTo(0, -6.2);
  wingShape.closePath();
  const wingGeo = new THREE.ExtrudeGeometry(wingShape, { depth: .5, bevelEnabled: false });
  wingGeo.rotateX(-Math.PI / 2);
  wingGeo.translate(0, -.25, 0);
  const wingLeft = wingGeo.clone();
  wingLeft.scale(-1, 1, 1);
  const finShape = new THREE.Shape();
  finShape.moveTo(3.8, 0); finShape.lineTo(-4.6, 0); finShape.lineTo(-6.2, 8.2); finShape.lineTo(-3.9, 8.2);
  finShape.closePath();
  const finGeo = new THREE.ExtrudeGeometry(finShape, { depth: .5, bevelEnabled: false });
  finGeo.translate(0, 0, -.25);
  finGeo.rotateY(Math.PI / 2);
  const nacelle = new THREE.CylinderGeometry(.95, .88, 5.4, 18, 1);
  nacelle.rotateX(Math.PI / 2);
  const inlet = new THREE.CylinderGeometry(1.02, 1.02, .38, 18, 1, true);
  inlet.rotateX(Math.PI / 2);
  const exhaust = new THREE.ConeGeometry(.62, 1.5, 16, 1);
  exhaust.rotateX(Math.PI / 2);
  const wheel = new THREE.CylinderGeometry(.66, .66, .38, 16, 1);
  wheel.rotateZ(Math.PI / 2);
  const hub = new THREE.CylinderGeometry(.26, .26, .4, 12, 1);
  hub.rotateZ(Math.PI / 2);
  const strut = new THREE.CylinderGeometry(.12, .12, 1, 10, 1);
  const winGeo = new THREE.BoxGeometry(.05, .3, .46);
  const engineGeo = { nacelle, inlet, exhaust };
  air = { materials, fus, nose, tailCone, lower, wingGeo, wingLeft, finGeo, engineGeo, wheel, hub, strut, winGeo,
    livery: liveryTexture(), title: titleTexture() };
  return air;
}

function liveryMat(texture) {
  return new THREE.MeshBasicMaterial({ map: texture, transparent: true, depthWrite: false, polygonOffset: true,
    polygonOffsetFactor: -2, toneMapped: true });
}

/// A grounded British Airways long-haul jet (original geometry). Returns
/// { group, update } with the group's origin at the fuselage centre; nose
/// points along local -Z, wheels meet local y = -6.06.
export function airliner() {
  const s = buildAirShared();
  const m = s.materials;
  const g = new THREE.Group();
  g.name = 'British Airways long-haul aircraft';
  const add = (geo, material, x, y, z, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) => {
    const mesh = new THREE.Mesh(geo, material);
    mesh.position.set(x, y, z);
    mesh.rotation.set(rx, ry, rz);
    mesh.scale.set(sx, sy, sz);
    g.add(mesh);
    return mesh;
  };
  add(s.fus, m.white, 0, 0, 2);
  add(s.nose, m.white, 0, 0, -29);
  add(s.tailCone, m.white, 0, 0, 34.5);
  add(s.lower, m.belly, 0, 0, 2);
  // cockpit windows
  for (const side of [-1, 1]) {
    add(new THREE.BoxGeometry(.95, .5, .12), m.dark, side * 1.05, .85, -28.5, 0, side * .42, 0);
    add(new THREE.BoxGeometry(.05, .24, 24), m.blue, side * 2.565, -.2, 2);
  }
  // cabin windows and doors in two instanced batches
  const windows = new THREE.InstancedMesh(s.winGeo, m.dark, 76);
  const dummy = new THREE.Object3D();
  let n = 0;
  for (const side of [-1, 1]) {
    for (let i = 0; i < 38; i++) {
      dummy.position.set(side * 2.555, .92, -21 + i * 1.26);
      dummy.rotation.set(0, 0, 0);
      dummy.updateMatrix();
      windows.setMatrixAt(n++, dummy.matrix);
    }
  }
  windows.instanceMatrix.setUsage(THREE.StaticDrawUsage);
  windows.computeBoundingSphere();
  g.add(windows);
  for (const side of [-1, 1]) for (const z of [-20, -8, 5, 17, 27]) {
    add(new THREE.BoxGeometry(.06, 1.62, .84), m.white, side * 2.56, .5, z);
    add(new THREE.BoxGeometry(.065, .06, .7), m.grey, side * 2.58, .5, z);
  }
  // wings and winglets
  // All heights in this group are relative to the centre of the fuselage,
  // not the apron. The old wing root was over a metre above the cabin roof.
  const wingY=-1.24, engineY=wingY-1.6;
  add(s.wingGeo,m.wing,0,wingY,0);
  add(s.wingLeft,m.wing,0,wingY,0);
  for (const side of [-1, 1]) {
    add(new THREE.BoxGeometry(.16, 2.3, 1.5), m.blue, side * 28, wingY+1.05, 11.1, 0, 0, side * -.2);
  }
  // tailplane
  add(s.wingGeo, m.wing, 0, .64, 33.4, 0, 0, 0, .42, .42, .52);
  add(s.wingLeft, m.wing, 0, .64, 33.4, 0, 0, 0, .42, .42, .52);
  // fin
  add(s.finGeo, m.tail, 0, .48, 33);
  const livery = liveryMat(s.livery), title = liveryMat(s.title);
  for (const side of [-1, 1]) {
    const f = new THREE.Mesh(new THREE.PlaneGeometry(3.3, 5.0), livery);
    f.position.set(side * .27, 5.17, 36.1);
    f.rotation.y = side * Math.PI / 2;
    g.add(f);
    const t = new THREE.Mesh(new THREE.PlaneGeometry(12, 1.5), title);
    t.position.set(side * 2.64, .5, -7.2);
    t.rotation.y = side * Math.PI / 2;
    g.add(t);
  }
  // four engines under the wings, with pylons and fan faces
  for (const side of [-1, 1]) for (const ex of [8.8, 16.4]) {
    const lead = -4.2 + 12.8 * (Math.abs(ex) / 28);
    const ez = lead + 2.75;
    add(s.engineGeo.nacelle, m.white, side * ex, engineY, ez);
    add(s.engineGeo.inlet, m.intake, side * ex, engineY, ez - 2.62);
    add(s.engineGeo.exhaust, m.grey, side * ex, engineY, ez + 3.25);
    add(new THREE.CylinderGeometry(.74, .74, .08, 16), m.dark, side * ex, engineY, ez - 2.55, Math.PI / 2, 0, 0);
    add(new THREE.BoxGeometry(.42, 1.15, 2.4), m.grey, side * ex, wingY-.51, ez - .2);
  }
  // landing gear: nose and two main bogies
  add(s.strut, m.grey, 0, -3.95, -21.5, 0, 0, 0, 1, 3.3, 1);
  for (const side of [-1, 1]) add(s.wheel, m.tire, side * .36, -5.36, -21.5);
  for (const side of [-1, 1]) add(s.hub, m.grey, side * .36, -5.36, -21.5);
  for (const side of [-1, 1]) {
    add(s.strut, m.grey, side * 4.1, -3.3, 2.2, 0, 0, 0, 1.5, 4.12, 1.5);
    for (const dz of [-1.05, 1.05]) for (const sx of [-.42, .42]) {
      add(s.wheel, m.tire, side * 4.1 + sx, -5.36, 2.2 + dz);
      add(s.hub, m.grey, side * 4.1 + sx, -5.36, 2.2 + dz);
    }
  }
  // blinking beacons and steady navigation lights
  const beaconMat = new THREE.MeshBasicMaterial({ color: 0xff2a1a, toneMapped: false });
  const beacon1 = add(new THREE.SphereGeometry(.13, 8, 6), beaconMat, 0, 2.72, -6);
  const beacon2 = add(new THREE.SphereGeometry(.13, 8, 6), beaconMat, 0, 2.72, 18);
  add(new THREE.SphereGeometry(.12, 8, 6), new THREE.MeshBasicMaterial({ color: 0x29d36b, toneMapped: false }), 27.9, wingY+.3, 11.2);
  add(new THREE.SphereGeometry(.12, 8, 6), new THREE.MeshBasicMaterial({ color: 0xff3a2a, toneMapped: false }), -27.9, wingY+.3, 11.2);
  add(new THREE.SphereGeometry(.12, 8, 6), new THREE.MeshBasicMaterial({ color: 0xfff5dd, toneMapped: false }), 0, 2.9, 40.4);
  return {
    group: g,
    update(t) {
      const phase = (t * .9) % 1;
      const on = phase < .1 || (phase > .18 && phase < .24);
      beacon1.visible = beacon2.visible = on;
    }
  };
}
