import * as THREE from 'three';

// Shared furnishing kit for the walkable interiors. Textured surfaces are
// merged per material with metre UVs; the hundreds of small, solid-coloured
// fittings (cushions, books, bottles, rails, leaves) are instanced by finish
// and shape so a detailed lobby still costs only a handful of draw calls.
// Room coordinates: x across the frontage, y up, s into the building.

// Anisotropic filtering for every sign, label and artwork canvas. The
// renderer's real capability is injected once from createSurfaces(), so a
// phone with a low limit is not asked to sample 8x, and a desktop gets the
// sharpest angle it can afford.
let canvasAnisotropy = 4;
export function setCanvasAnisotropy(value) {
  canvasAnisotropy = Math.max(1, Math.min(16, Math.round(value) || 4));
}

export function canvasTexture(width, height, draw) {
  const element = document.createElement('canvas');
  element.width = width;
  element.height = height;
  draw(element.getContext('2d'), width, height);
  const map = new THREE.CanvasTexture(element);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = canvasAnisotropy;
  map.generateMipmaps = true;
  map.minFilter = THREE.LinearMipmapLinearFilter;
  map.magFilter = THREE.LinearFilter;
  return map;
}

export function fitText(g, value, x, y, maxWidth, size, colour, weight = 700, align = 'center') {
  let s = size;
  g.font = `${weight} ${s}px Arial`;
  while (g.measureText(value).width > maxWidth && s > 7) {
    s -= 1;
    g.font = `${weight} ${s}px Arial`;
  }
  g.fillStyle = colour;
  g.textAlign = align;
  g.textBaseline = 'middle';
  g.fillText(value, x, y);
}

export function drawRoundel(g, cx, cy, r, name = '', bg = '#1c3f94') {
  g.save();
  g.lineWidth = Math.max(3, r * 0.22);
  g.strokeStyle = '#e1251b';
  g.beginPath();
  g.arc(cx, cy, r, 0, Math.PI * 2);
  g.stroke();
  g.fillStyle = bg;
  g.fillRect(cx - r * 1.75, cy - r * 0.3, r * 3.5, r * 0.6);
  if (name) fitText(g, name, cx, cy + 1, r * 3.2, Math.round(r * 0.56), '#ffffff', 800);
  g.restore();
}

const FACE_LIST = [
  [[1, 0, 0], [0, 0, -1], [0, 1, 0], 'd', 'h'],
  [[-1, 0, 0], [0, 0, 1], [0, 1, 0], 'd', 'h'],
  [[0, 1, 0], [1, 0, 0], [0, 0, -1], 'w', 'd'],
  [[0, -1, 0], [1, 0, 0], [0, 0, 1], 'w', 'd'],
  [[0, 0, 1], [1, 0, 0], [0, 1, 0], 'w', 'h'],
  [[0, 0, -1], [-1, 0, 0], [0, 1, 0], 'w', 'h']
];

const FINISH_DEF = {
  matte: { roughness: 0.86, metalness: 0.02, envMapIntensity: 0.35 },
  satin: { roughness: 0.48, metalness: 0.05, envMapIntensity: 0.65 },
  gloss: { roughness: 0.2, metalness: 0.08, envMapIntensity: 0.95 },
  metal: { roughness: 0.3, metalness: 0.86, envMapIntensity: 1.15 },
  fabric: { roughness: 0.96, metalness: 0, envMapIntensity: 0.15 }
};

export class InteriorKit {
  constructor(surfaces, palette = {}) {
    this.S = surfaces?.materials || {};
    this.group = new THREE.Group();
    this.obstacles = [];
    this.merged = new Map();
    this.inst = new Map();
    this.shapes = {
      box: new THREE.BoxGeometry(1, 1, 1),
      cyl: new THREE.CylinderGeometry(0.5, 0.5, 1, 14, 1),
      cone: new THREE.ConeGeometry(0.5, 1, 16, 1),
      ball: new THREE.SphereGeometry(0.5, 14, 10),
      torus: new THREE.TorusGeometry(0.5, 0.06, 8, 24)
    };
    this.materials = {
      matte: new THREE.MeshStandardMaterial({ color: 0xffffff, dithering: true, ...FINISH_DEF.matte }),
      satin: new THREE.MeshStandardMaterial({ color: 0xffffff, dithering: true, ...FINISH_DEF.satin }),
      gloss: new THREE.MeshStandardMaterial({ color: 0xffffff, dithering: true, ...FINISH_DEF.gloss }),
      metal: new THREE.MeshStandardMaterial({ color: 0xffffff, dithering: true, ...FINISH_DEF.metal }),
      fabric: new THREE.MeshStandardMaterial({ color: 0xffffff, dithering: true, ...FINISH_DEF.fabric }),
      glow: new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false })
    };
    // These are kit-local. Only the walkable interiors bind their light plans;
    // the same kit also serves unmodified rail and street batches.
    for (const [finish, mat] of Object.entries(this.materials)) mat.userData.roomFinish = finish;
    this.palette = palette;
    this._color = new THREE.Color();
    this._v = new THREE.Vector3();
    this._q = new THREE.Quaternion();
    this._e = new THREE.Euler();
    this._m = new THREE.Matrix4();
    this._s = new THREE.Vector3();
    this._up = new THREE.Vector3(0, 1, 0);
    this._dir = new THREE.Vector3();
  }

  // ---------------------------------------------------------- textured merge

  /// Merged box with UVs in metres, matching the room shell's batches.
  /// `ry` rotates around the vertical axis in the same sense as THREE's Y rotation.
  box(material, x, y, s, w, h, d, ry = 0) {
    if (!material) return;
    const key = material.uuid;
    let target = this.merged.get(key);
    if (!target) {
      target = { material, positions: [], normals: [], uvs: [], indices: [] };
      this.merged.set(key, target);
    }
    const cos = Math.cos(ry), sin = Math.sin(ry);
    const cx = x, cy = y, cz = -s;
    const half = { w: w / 2, h: h / 2, d: d / 2 };
    const rot = (v) => [v[0] * cos + v[2] * sin, v[1], -v[0] * sin + v[2] * cos];
    for (const [n, ua, va, usKey, vsKey] of FACE_LIST) {
      const us = half[usKey] * 2, vs = half[vsKey] * 2;
      const nr = rot(n), uar = rot(ua), vr = rot(va);
      const off = rot([n[0] * half.w, n[1] * half.h, n[2] * half.d]);
      const base = target.positions.length / 3;
      for (const [su, sv] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
        const lx = off[0] + uar[0] * su * us / 2 + vr[0] * sv * vs / 2;
        const ly = off[1] + uar[1] * su * us / 2 + vr[1] * sv * vs / 2;
        const lz = off[2] + uar[2] * su * us / 2 + vr[2] * sv * vs / 2;
        target.positions.push(cx + lx, cy + ly, cz + lz);
        target.normals.push(nr[0], nr[1], nr[2]);
        target.uvs.push((su + 1) / 2 * us, (sv + 1) / 2 * vs);
      }
      target.indices.push(base, base + 1, base + 2, base, base + 2, base + 3);
    }
  }

  // ------------------------------------------------------------- instancing

  push(finish, colour, shape, x, y, s, sx, sy, sz, rx = 0, ry = 0, rz = 0) {
    let list = this.inst.get(finish);
    if (!list) this.inst.set(finish, list = []);
    this._e.set(rx, ry, rz, 'YXZ');
    this._q.setFromEuler(this._e);
    this._m.compose(this._v.set(x, y, -s), this._q, this._s.set(sx, sy, sz));
    list.push({ shape, matrix: this._m.clone(), color: new THREE.Color(colour) });
  }

  /// Centred box. w along x, h up, d along s before `ry` is applied.
  ibox(finish, colour, x, y, s, w, h, d, ry = 0) {
    this.push(finish, colour, 'box', x, y, s, w, h, d, 0, ry, 0);
  }

  /// Upright cylinder centred at y.
  icyl(finish, colour, x, y, s, radius, height, rx = 0, ry = 0, rz = 0) {
    this.push(finish, colour, 'cyl', x, y, s, radius * 2, height, radius * 2, rx, ry, rz);
  }

  /// Cone with its base at y - height/2 and apex at y + height/2.
  icone(finish, colour, x, y, s, radius, height, rx = 0, ry = 0, rz = 0) {
    this.push(finish, colour, 'cone', x, y, s, radius * 2, height, radius * 2, rx, ry, rz);
  }

  /// Ellipsoid by full diameters.
  iball(finish, colour, x, y, s, w, h, d) {
    this.push(finish, colour, 'ball', x, y, s, w, h, d);
  }

  /// Torus whose major radius is r or (rx, rz) scaled; horizontal by default.
  iring(finish, colour, x, y, s, radius, heightScale = 1, rx = Math.PI / 2, ry = 0, rz = 0) {
    this.push(finish, colour, 'torus', x, y, s, radius * 2, radius * 2 * heightScale, radius * 2, rx, ry, rz);
  }

  /// Cylinder rod between two room points.
  irod(finish, colour, x1, y1, s1, x2, y2, s2, radius) {
    const dx = x2 - x1, dy = y2 - y1, ds = s2 - s1;
    const len = Math.hypot(dx, dy, ds);
    if (len < 1e-5) return;
    // Render-space axis; room s maps to -z.
    this._dir.set(dx / len, dy / len, -ds / len);
    this._q.setFromUnitVectors(this._up, this._dir);
    let list = this.inst.get(finish);
    if (!list) this.inst.set(finish, list = []);
    this._m.compose(this._v.set((x1 + x2) / 2, (y1 + y2) / 2, -(s1 + s2) / 2), this._q,
      this._s.set(radius * 2, len, radius * 2));
    list.push({ shape: 'cyl', matrix: this._m.clone(), color: new THREE.Color(colour) });
  }

  /// Point on a local furniture frame rotated by ry around its own centre.
  at(x, s, ry, lx, ls) {
    const cos = Math.cos(ry), sin = Math.sin(ry);
    return [x + lx * cos - ls * sin, s + lx * sin + ls * cos];
  }

  // ---------------------------------------------------------------- surfaces

  sign(texture, x, y, s, w, h, ry = 0, options = {}) {
    const material = new THREE.MeshBasicMaterial({
      map: texture, toneMapped: false, side: options.double ? THREE.DoubleSide : THREE.FrontSide,
      transparent: !!options.transparent, opacity: options.opacity ?? 1
    });
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), material);
    mesh.position.set(x, y, -s);
    mesh.rotation.set(options.rx || 0, ry, options.rz || 0, 'YXZ');
    this.group.add(mesh);
    return mesh;
  }

  /// Horizontal printed decal (rug, mat, floor inlay).
  decal(materialOrTexture, x, s, w, d, y = 0.012, ry = 0, options = {}) {
    let material = materialOrTexture;
    if (materialOrTexture?.isTexture) {
      material = new THREE.MeshStandardMaterial({
        map: materialOrTexture, roughness: options.roughness ?? 0.95, metalness: 0,
        transparent: !!options.transparent, opacity: options.opacity ?? 1,
        polygonOffset: true, polygonOffsetFactor: -1, side: THREE.DoubleSide
      });
    }
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, d), material);
    mesh.rotation.set(-Math.PI / 2, 0, ry, 'YXZ');
    mesh.position.set(x, y, -s);
    this.group.add(mesh);
    return mesh;
  }

  lamp(colour, intensity, distance, x, y, s) {
    const light = new THREE.PointLight(colour, intensity, distance, 2);
    light.position.set(x, y, -s);
    this.group.add(light);
    return light;
  }

  solid(x, s, halfX, halfS) {
    this.obstacles.push([x - halfX, x + halfX, s - halfS, s + halfS]);
  }

  /// Axis-aligned obstacle for a piece whose centre is (x, s), local footprint
  /// halfX × halfS, rotated by ry.
  solidAt(x, s, ry, halfX, halfS) {
    const cos = Math.abs(Math.cos(ry)), sin = Math.abs(Math.sin(ry));
    this.solid(x, s, halfX * cos + halfS * sin, halfX * sin + halfS * cos);
  }

  flush(parent = this.group) {
    for (const data of this.merged.values()) {
      const geometry = new THREE.BufferGeometry();
      geometry.setAttribute('position', new THREE.Float32BufferAttribute(data.positions, 3));
      geometry.setAttribute('normal', new THREE.Float32BufferAttribute(data.normals, 3));
      geometry.setAttribute('uv', new THREE.Float32BufferAttribute(data.uvs, 2));
      geometry.setIndex(data.indices);
      geometry.computeBoundingSphere();
      parent.add(new THREE.Mesh(geometry, data.material));
    }
    this.merged.clear();
    for (const [finish, items] of this.inst) {
      const material = this.materials[finish] || this.materials.matte;
      for (const shape of Object.keys(this.shapes)) {
        const subset = items.filter(item => item.shape === shape);
        if (!subset.length) continue;
        const mesh = new THREE.InstancedMesh(this.shapes[shape], material, subset.length);
        subset.forEach((item, i) => {
          mesh.setMatrixAt(i, item.matrix);
          mesh.setColorAt(i, item.color);
        });
        mesh.instanceMatrix.setUsage(THREE.StaticDrawUsage);
        if (mesh.instanceColor) mesh.instanceColor.setUsage(THREE.StaticDrawUsage);
        mesh.computeBoundingSphere();
        parent.add(mesh);
      }
    }
    this.inst.clear();
    return parent;
  }
}

// ------------------------------------------------------------- shared props
// These take an InteriorKit and build directly into its instance buffers.

/// Build a set of local boxes for a piece of furniture using its rotated frame.
export function propBox(kit, finish, colour, x, s, ry, lx, y, ls, w, h, d, localRy = 0) {
  const [wx, ws] = kit.at(x, s, ry, lx, ls);
  kit.ibox(finish, colour, wx, y, ws, w, h, d, ry + localRy);
}

/// Upholstered armchair. Local front faces -s before rotation.
export function armchair(kit, x, s, colour, ry = 0, frame = 0xcfc8ba, leg = 0x403a34) {
  const P = (finish, c, lx, y, ls, w, h, d, lr = 0) => propBox(kit, finish, c, x, s, ry, lx, y, ls, w, h, d, lr);
  P('fabric', colour, 0, 0.43, 0, 0.78, 0.14, 0.74);
  P('fabric', colour, 0, 0.76, 0.31, 0.78, 0.6, 0.14);
  for (const side of [-1, 1]) {
    P('fabric', colour, side * 0.37, 0.57, 0.02, 0.14, 0.42, 0.72);
    P('satin', frame, side * 0.37, 0.7, 0.02, 0.15, 0.035, 0.74);
    propBox(kit, 'metal', leg, x, s, ry, side * 0.32, 0.18, 0.27, 0.035, 0.36, 0.035, 0);
  }
  for (const side of [-1, 1]) propBox(kit, 'metal', leg, x, s, ry, side * 0.32, 0.18, -0.27, 0.035, 0.36, 0.035, 0);
  kit.solidAt(x, s, ry, 0.45, 0.45);
}

/// Two- or three-seat sofa. Local front faces -s before rotation.
export function sofa(kit, x, s, colour, ry = 0, width = 2.1, leg = 0x3a3530) {
  const P = (finish, c, lx, y, ls, w, h, d, lr = 0) => propBox(kit, finish, c, x, s, ry, lx, y, ls, w, h, d, lr);
  const seats = Math.max(2, Math.round(width / 0.95));
  const seatW = (width - 0.22) / seats;
  for (let i = 0; i < seats; i++) {
    const lx = -width / 2 + 0.11 + seatW * (i + 0.5);
    P('fabric', colour, lx, 0.44, -0.02, seatW - 0.025, 0.15, 0.7);
    P('fabric', colour, lx, 0.78, 0.35, seatW - 0.025, 0.55, 0.18);
  }
  P('fabric', colour, 0, 0.38, 0, width, 0.26, 0.86);
  for (const side of [-1, 1]) {
    P('fabric', colour, side * (width / 2 - 0.075), 0.58, 0.02, 0.15, 0.5, 0.86);
    P('satin', 0x2c2824, side * (width / 2 - 0.075), 0.855, 0.02, 0.16, 0.035, 0.88);
  }
  for (const lx of [-width / 2 + 0.16, width / 2 - 0.16]) {
    for (const ls of [-0.32, 0.32]) propBox(kit, 'metal', leg, x, s, ry, lx, 0.11, ls, 0.045, 0.22, 0.045);
  }
  // A pair of scatter cushions.
  for (const side of [-1, 1]) {
    P('fabric', side < 0 ? 0xd9cfbf : 0x8a7a68, side * (width / 2 - 0.38), 0.66, 0.22, 0.38, 0.38, 0.14, side * 0.12);
  }
  kit.solidAt(x, s, ry, width / 2 + 0.02, 0.48);
}

/// Low occasional table, local axes width × depth.
export function coffeeTable(kit, x, s, width, depth, ry = 0, top = 0xbfa378, frame = 0x2e2a26, height = 0.4) {
  const P = (finish, c, lx, y, ls, w, h, d) => propBox(kit, finish, c, x, s, ry, lx, y, ls, w, h, d);
  P('satin', top, 0, height, 0, width, 0.055, depth);
  for (const lx of [-width / 2 + 0.08, width / 2 - 0.08]) {
    for (const ls of [-depth / 2 + 0.08, depth / 2 - 0.08]) {
      P('metal', frame, lx, height / 2 - 0.02, ls, 0.045, height - 0.05, 0.045);
    }
  }
  kit.solidAt(x, s, ry, width / 2 + 0.04, depth / 2 + 0.04);
}

/// Round pedestal table.
export function roundTable(kit, x, s, radius, height, top = 0xbfa378, frame = 0x2e2a26, finish = 'satin') {
  kit.icyl(finish, top, x, height, s, radius, 0.05);
  kit.icyl('metal', frame, x, height / 2, s, 0.045, height - 0.05);
  kit.icyl('metal', frame, x, 0.025, s, Math.min(0.34, radius * 0.62), 0.05);
  kit.solid(x, s, radius + 0.05, radius + 0.05);
}

/// Tall stool with a round seat.
export function stool(kit, x, s, seatColour, height = 0.74, frame = 0xd8d4cc, radius = 0.18) {
  kit.icyl('fabric', seatColour, x, height, s, radius, 0.07);
  for (let i = 0; i < 4; i++) {
    const a = i * Math.PI / 2 + Math.PI / 4;
    kit.irod('metal', frame, x + Math.cos(a) * radius * 0.7, height - 0.03, s + Math.sin(a) * radius * 0.7,
      x + Math.cos(a) * radius * 1.05, 0.02, s + Math.sin(a) * radius * 1.05, 0.018);
  }
  kit.iring('metal', frame, x, height * 0.36, s, radius * 0.8, 1, Math.PI / 2);
}

/// Potted plant: a tapered ceramic pot, woody stem and broad instanced leaves.
export function plant(kit, x, s, scale = 1, potColour = 0x3d4544, leafColours = [0x3f6a44, 0x4f7d4f, 0x31563a]) {
  const potH = 0.52 * scale, potR = 0.25 * scale;
  kit.icyl('satin', potColour, x, potH / 2, s, potR, potH);
  kit.icyl('matte', 0x25201b, x, potH + 0.01, s, potR * 0.86, 0.035);
  const stems = 7;
  for (let i = 0; i < stems; i++) {
    const a = i * 2.399 + 0.4, lean = 0.28 + 0.1 * (i % 3), stemH = (0.6 + 0.25 * (i % 4)) * scale;
    const bx = x + Math.cos(a) * lean * scale, bs = s + Math.sin(a) * lean * scale;
    kit.irod('matte', 0x51402f, x, potH + 0.02, s, bx, potH + stemH, bs, 0.017 * scale);
    const leafColour = leafColours[i % leafColours.length];
    const lx = bx + Math.cos(a) * 0.18 * scale, ls = bs + Math.sin(a) * 0.18 * scale;
    kit.iball('satin', leafColour, lx, potH + stemH + 0.06 * scale, ls, 0.62 * scale, 0.24 * scale, 0.42 * scale);
    kit.iball('satin', leafColour, bx - Math.sin(a) * 0.16 * scale, potH + stemH - 0.12 * scale, bs + Math.cos(a) * 0.16 * scale,
      0.44 * scale, 0.19 * scale, 0.34 * scale);
  }
  kit.solid(x, s, potR + 0.08, potR + 0.08);
}

/// Round paper lantern hanging from the ceiling.
export function lantern(kit, x, s, ceiling, y, diameter, colour = 0xfff0d5, cord = 0x8a7f70) {
  kit.ibox('matte', cord, x, (ceiling + y + diameter * 0.44) / 2, s, 0.018, Math.max(0.05, ceiling - y - diameter * 0.44), 0.018);
  kit.iball('glow', colour, x, y, s, diameter, diameter * 0.94, diameter);
  // Two subtle ribs so the globe reads as a pleated shade, not a bare bulb.
  kit.iring('matte', 0xc9b99f, x, y, s, diameter * 0.5, 1.0, 0, 0, 0);
  kit.iring('matte', 0xc9b99f, x, y, s, diameter * 0.36, 1.0, 0, 0, 0);
}

/// Small black track spot mounted on a column or wall, with a warm lens.
export function spot(kit, x, y, s, aimX = 0, aimS = 0) {
  kit.ibox('matte', 0x1b1d20, x, y, s, 0.12, 0.16, 0.12);
  kit.icone('glow', 0xffe3ae, x + aimX, y - 0.09, s + aimS, 0.055, 0.1, 0, 0, 0);
}

/// Wall-mounted flat screen inside a dark bezel. `draw` paints the screen.
export function tvScreen(kit, x, y, s, w, h, ry, draw, bezel = 0x15181b) {
  const [bx, bs] = [x, s];
  kit.ibox('matte', bezel, bx, y, bs, ry === 0 || Math.abs(ry) === Math.PI ? w + 0.1 : 0.08, h + 0.1,
    ry === 0 || Math.abs(ry) === Math.PI ? 0.08 : w + 0.1);
  const texture = canvasTexture(Math.round(512 * Math.min(2, w / h)), 512, (g, cw, ch) => draw(g, cw, ch));
  const offs = 0.048;
  texture.userData.television = true;
  if (Math.abs(ry) < 0.01) kit.sign(texture, bx, y, bs - offs, w, h, 0);
  else if (Math.abs(Math.abs(ry) - Math.PI) < 0.01) kit.sign(texture, bx, y, bs + offs, w, h, Math.PI);
  else if (ry > 0) kit.sign(texture, bx + offs, y, bs, w, h, Math.PI / 2);
  else kit.sign(texture, bx - offs, y, bs, w, h, -Math.PI / 2);
}

/// Simple two-door lift bank set into a wall, facing local -s before rotation.
export function liftBank(kit, x, s, ry, doors, accent = 0x8f979e, label = '') {
  const width = doors * 1.32 + 0.3;
  const P = (finish, c, lx, y, ls, w, h, d) => propBox(kit, finish, c, x, s, ry, lx, y, ls, w, h, d);
  P('matte', 0x1d2125, 0, 1.27, 0.02, width, 2.54, 0.18);
  for (let i = 0; i < doors; i++) {
    const lx = (i - (doors - 1) / 2) * 1.32;
    P('satin', 0xb9bdc0, lx - 0.3, 1.18, -0.1, 0.58, 2.22, 0.05);
    P('satin', 0xc3c7ca, lx + 0.3, 1.18, -0.1, 0.58, 2.22, 0.05);
    P('matte', 0x2a2e32, lx, 1.18, -0.135, 0.025, 2.2, 0.025);
    P('glow', 0xffc04a, lx, 2.44, -0.16, 0.5, 0.08, 0.03);
    P('matte', 0x17191c, lx, 2.44, -0.11, 0.62, 0.16, 0.05);
  }
  const px = (doors - 1) / 2 * 1.32 + 0.94;
  P('metal', 0x8f979e, px, 1.2, -0.12, 0.13, 0.34, 0.045);
  P('glow', accent, px, 1.27, -0.15, 0.06, 0.06, 0.02);
  P('glow', 0xd7dce0, px, 1.13, -0.15, 0.06, 0.06, 0.02);
  if (label) {
    const tex = canvasTexture(512, 96, (g, cw, ch) => {
      g.fillStyle = '#22272b'; g.fillRect(0, 0, cw, ch);
      fitText(g, label, cw / 2, ch / 2 + 1, cw - 40, 36, '#e4e8e9', 700);
    });
    const [sx, ss] = kit.at(x, s, ry, 0, -0.19);
    const off = 0.1;
    const rx = sx + (ry > 0 ? off : ry < 0 ? -off : 0), rs = ss + (Math.abs(ry) < 0.1 ? -off : Math.abs(ry) > 3 ? off : 0);
    kit.sign(tex, rx, 2.72, rs, width * 0.82, 0.32, ry);
  }
  kit.solidAt(x, s, ry, width / 2, 0.28);
}

/// Parcel locker bank. Local front faces -s before rotation. Returns nothing;
/// the caller's wall and clearance stay untouched apart from the obstacle.
export function parcelLockers(kit, x, s, ry, columns = 5, rows = 6, accent = 0x39424a, accentLight = 0xe8b34a) {
  const cellW = 0.46, cellH = 0.36, width = columns * cellW + 0.28, height = rows * cellH + 0.42;
  const P = (finish, c, lx, y, ls, w, h, d) => propBox(kit, finish, c, x, s, ry, lx, y, ls, w, h, d);
  P('matte', 0x22272b, 0, height / 2 + 0.08, 0, width, height + 0.16, 0.52);
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < columns; c++) {
      const lx = (c - (columns - 1) / 2) * cellW;
      const y = 0.42 + r * cellH + cellH / 2;
      const tint = (r + c) % 4 === 0 ? 0x3c474f : (r + c) % 3 === 0 ? accent : accentLight;
      P('satin', tint, lx, y, -0.275, cellW - 0.035, cellH - 0.035, 0.035);
      P('metal', 0xc7ccd0, lx + 0.15, y, -0.3, 0.035, 0.1, 0.025);
      P('matte', 0x181b1e, lx - 0.13, y + 0.11, -0.296, 0.06, 0.028, 0.012);
    }
  }
  // Touchscreen kiosk on the right edge of the bank.
  P('satin', 0x111418, width / 2 - 0.02, 1.32, -0.31, 0.24, 0.36, 0.05);
  P('glow', accentLight, width / 2 - 0.02, 1.32, -0.34, 0.18, 0.26, 0.016);
  P('glow', 0x3fd07a, width / 2 - 0.02, 1.55, -0.34, 0.1, 0.03, 0.014);
  kit.solidAt(x, s, ry, width / 2 + 0.05, 0.34);
}
