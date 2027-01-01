import * as T from 'three';
import {
  APPROACH_BUILDINGS, APPROACH_PATHS, APPROACH_SPACES, APPROACH_ENTRANCES
} from './approachPlan.js';
import { streets } from './thamesPlan.js';

// Station portals for these four approaches are built here, with their
// TfL-listed entrance markers, instead of the generic facade loop in thames.js.
export const APPROACH_STATION_IDS = new Set(['bond', 'green-park', 'bermondsey', 'canada-water']);

const TAU = Math.PI * 2;
const centroidOf = poly => {
  let x = 0, z = 0;
  for (const [e, n] of poly) { x += e; z += n; }
  return [x / poly.length, z / poly.length];
};
const edgesOf = poly => poly.map((a, i) => [a, poly[(i + 1) % poly.length]]);
const edgeFrame = (a, b) => {
  const de = b[0] - a[0], dn = b[1] - a[1], L = Math.hypot(de, dn) || 1;
  return { de, dn, L, ux: de / L, uz: dn / L, ry: Math.atan2(de, dn) };
};
const insetPoly = (poly, factor) => {
  const [cx, cz] = centroidOf(poly);
  return poly.map(([e, n]) => [cx + (e - cx) * factor, cz + (n - cz) * factor]);
};
function insidePoly(e, n, poly) {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [ei, ni] = poly[i], [ej, nj] = poly[j];
    if ((ni > n) !== (nj > n) && e < (ej - ei) * (n - ni) / (nj - ni) + ei) inside = !inside;
  }
  return inside;
}
function nearestOnPoly(poly, target) {
  let best = null;
  for (const [a, b] of edgesOf(poly)) {
    const dx = b[0] - a[0], dz = b[1] - a[1], L2 = dx * dx + dz * dz || 1;
    const t = Math.max(0, Math.min(1, ((target[0] - a[0]) * dx + (target[1] - a[1]) * dz) / L2));
    const p = [a[0] + dx * t, a[1] + dz * t];
    const d = Math.hypot(p[0] - target[0], p[1] - target[1]);
    if (!best || d < best.d) {
      const L = Math.sqrt(L2);
      best = { d, p, ux: dx / L, uz: dz / L, ry: Math.atan2(dx, dz) };
    }
  }
  const [ce, cn] = centroidOf(poly);
  let nx = best.p[0] - ce, nz = best.p[1] - cn;
  const len = Math.hypot(nx, nz) || 1;
  nx /= len; nz /= len;
  // Snap the outward normal to the edge side facing away from the centroid.
  const side = nx * best.ux + nz * best.uz;
  if (Math.abs(side) < 0.2) {
    const perp = [best.uz, -best.ux];
    if (perp[0] * nx + perp[1] * nz < 0) { perp[0] *= -1; perp[1] *= -1; }
    nx = perp[0]; nz = perp[1];
  }
  return { ...best, nx, nz, angle: Math.atan2(nx, nz) };
}

function segmentDistance(e, n, a, b) {
  const dx = b[0] - a[0], dz = b[1] - a[1], L2 = dx * dx + dz * dz;
  const t = L2 ? Math.max(0, Math.min(1, ((e - a[0]) * dx + (n - a[1]) * dz) / L2)) : 0;
  return Math.hypot(e - (a[0] + dx * t), n - (a[1] + dz * t));
}

export function buildApproachGeometry(ctx) {
  const { district, box, panel, mesh, lit } = ctx;
  const walkLines = [
    ...streets.map(st => ({ points: st.points, width: st.width ?? 6 })),
    ...APPROACH_PATHS.map(p => ({ points: p.points, width: p.width }))
  ];
  const walkSegments = [];
  for (const line of walkLines) for (let i = 1; i < line.points.length; i++) {
    walkSegments.push([line.points[i - 1], line.points[i], line.width]);
  }
  const pathClearance = (e, n) => {
    let d = Infinity;
    for (const [a, b, width] of walkSegments) d = Math.min(d, segmentDistance(e, n, a, b) - width);
    return d;
  };

  const materials = {
    stone: new T.MeshStandardMaterial({ color: 0xd2c6b0, roughness: 0.86, metalness: 0.03, side: T.DoubleSide }),
    pale: new T.MeshStandardMaterial({ color: 0xcfc4ad, roughness: 0.84, metalness: 0.04, side: T.DoubleSide }),
    brick: new T.MeshStandardMaterial({ color: 0x86574a, roughness: 0.9, metalness: 0.02, side: T.DoubleSide }),
    slate: new T.MeshStandardMaterial({ color: 0x4f5f5c, roughness: 0.7, metalness: 0.12, side: T.DoubleSide }),
    bronze: new T.MeshStandardMaterial({ color: 0x9b876b, roughness: 0.4, metalness: 0.48, side: T.DoubleSide }),
    seam: new T.MeshStandardMaterial({ color: 0x5d5142, roughness: 0.5, metalness: 0.4, side: T.DoubleSide }),
    glass: new T.MeshStandardMaterial({ color: 0x5f8394, roughness: 0.2, metalness: 0.28, transparent: true, opacity: 0.62 }),
    concrete: new T.MeshStandardMaterial({ color: 0x9aa09f, roughness: 0.92, metalness: 0.02, side: T.DoubleSide }),
    lawn: new T.MeshStandardMaterial({ color: 0x55754a, roughness: 0.96, metalness: 0 }),
    water: new T.MeshStandardMaterial({ color: 0x3a6474, roughness: 0.28, metalness: 0.12 }),
    bark: new T.MeshStandardMaterial({ color: 0x5a4736, roughness: 0.95 }),
    leaf: new T.MeshStandardMaterial({ color: 0x486b3c, roughness: 0.92 }),
    gold: new T.MeshStandardMaterial({ color: 0xc7a35c, roughness: 0.4, metalness: 0.55 }),
    red: new T.MeshStandardMaterial({ color: 0xb8322c, roughness: 0.55, metalness: 0.1 }),
    darkGlass: new T.MeshStandardMaterial({ color: 0x2a3d4b, roughness: 0.25, metalness: 0.3 }),
    pole: new T.MeshStandardMaterial({ color: 0x303a41, roughness: 0.55, metalness: 0.45 })
  };

  function flatMesh(geo, x, y, z, material) {
    const m = new T.Mesh(geo, material);
    m.position.set(x, y, z);
    district.add(m);
    return m;
  }
  function lawnPlane(x, z, w, d, material, ry = 0) {
    const m = flatMesh(new T.PlaneGeometry(w, d), x, 5.018, z, material);
    m.rotation.set(-Math.PI / 2, 0, ry);
    return m;
  }
  function lawnEllipse(x, z, rx, rz, material) {
    const m = flatMesh(new T.CircleGeometry(1, 40), x, 5.02, z, material);
    m.rotation.x = -Math.PI / 2;
    m.scale.set(rx, rz, 1);
    return m;
  }
  function prism(poly, height, material, baseY = 5) {
    const shape = new T.Shape();
    poly.forEach(([e, n], i) => i ? shape.lineTo(e, -n) : shape.moveTo(e, -n));
    shape.closePath();
    const geo = new T.ExtrudeGeometry(shape, { depth: height, bevelEnabled: false });
    geo.rotateX(-Math.PI / 2);
    const m = new T.Mesh(geo, material);
    m.position.set(0, baseY, 0);
    m.castShadow = true; m.receiveShadow = true;
    district.add(m);
    return m;
  }

  function facadePattern(poly, options) {
    const {
      baseY = 5, rows = [], trim, trimColour = 0xcbbda3, trimHeight = 0.45,
      bay = 3.6, winH = 1.5, winW = 1.25, winColour = 0x34495a,
      groundArcade = false, arcadeColour = 0x5a4c3d
    } = options;
    const height = options.height ?? 12;
    for (const [a, b] of edgesOf(poly)) {
      const f = edgeFrame(a, b);
      if (f.L < 4) continue;
      const cx = (a[0] + b[0]) / 2, cz = (a[1] + b[1]) / 2;
      if (trim) {
        box(cx, baseY + height + 0.16, cz, 0.42, trimHeight, f.L + 0.2, trimColour, f.ry);
        box(cx, baseY + 3.35, cz, 0.3, 0.28, f.L + 0.1, trimColour, f.ry);
      }
      if (groundArcade) {
        const count = Math.max(1, Math.floor(f.L / 5.2));
        for (let i = 0; i < count; i++) {
          const t = (i + 0.5) / count * f.L;
          box(a[0] + f.ux * t, baseY + 2.1, a[1] + f.uz * t, 0.16, 3.5, 2.4, arcadeColour, f.ry);
        }
      }
      for (const rowY of rows) {
        const count = Math.max(1, Math.floor((f.L - 1.2) / bay));
        const spacing = f.L / count;
        const w = Math.min(winW, spacing * 0.5);
        for (let i = 0; i < count; i++) {
          const t = (i + 0.5) * spacing;
          box(a[0] + f.ux * t, baseY + rowY, a[1] + f.uz * t, 0.16, winH, w, winColour, f.ry);
        }
      }
    }
  }

  function facadeSign(text, poly, target, y, width, f = null) {
    const face = f ?? nearestOnPoly(poly, target);
    panel(face.p[0] + face.nx * 0.34, y, face.p[1] + face.nz * 0.34, text, face.angle, width);
    return face;
  }

  function entranceDoor(face, y, height, width, colour) {
    box(face.p[0] + face.nx * 0.14, y, face.p[1] + face.nz * 0.14, 0.22, height, width, colour, face.ry);
  }

  // ---- Paving for the added approach streets and paths ------------------
  const pathColours = { arcade: 0x8d806f, forecourt: 0xa39f95, plaza: 0x999790, path: 0xb3ac99, terrace: 0x9a978e };
  for (const street of streets) {
    if (street.fabric !== false) continue;
    const half = street.width ?? 6;
    for (let i = 1; i < street.points.length; i++) {
      const a = street.points[i - 1], b = street.points[i];
      const f = edgeFrame(a, b);
      if (f.L < 0.4) continue;
      box((a[0] + b[0]) / 2, 4.997, (a[1] + b[1]) / 2, half * 2 + 1.2, 0.076, f.L + 0.08, 0x93938d, f.ry);
    }
  }
  for (const path of APPROACH_PATHS) {
    for (let i = 1; i < path.points.length; i++) {
      const a = path.points[i - 1], b = path.points[i];
      const f = edgeFrame(a, b);
      if (f.L < 0.4) continue;
      const colour = pathColours[path.kind] ?? 0x999790;
      box((a[0] + b[0]) / 2, 4.997, (a[1] + b[1]) / 2, path.width * 2, 0.076, f.L + 0.08, colour, f.ry);
      if (path.kind !== 'arcade') {
        for (const side of [-1, 1]) {
          const ox = a[1] - b[1], oz = b[0] - a[0];
          const inv = 1 / f.L;
          const lat = side * (path.width - 0.16);
          box((a[0] + b[0]) / 2 + ox * inv * lat, 4.995, (a[1] + b[1]) / 2 + oz * inv * lat,
            0.3, 0.09, f.L + 0.08, 0xc8bca4, f.ry);
        }
      }
    }
  }

  // ---- Parks, water and trees -------------------------------------------
  const trees = [];
  for (const space of APPROACH_SPACES) {
    if (space.plane) {
      const p = space.plane;
      lawnPlane(p.centre[0], p.centre[1], p.w, p.d, new T.MeshStandardMaterial({ color: p.colour, roughness: 0.97 }));
    }
    if (space.lake) {
      const l = space.lake;
      const m = lawnEllipse(l.centre[0], l.centre[1], l.rx, l.rz, new T.MeshStandardMaterial({ color: l.colour, roughness: 0.3, metalness: 0.1 }));
      m.position.y = 5.024;
    }
    if (space.ellipses) for (const e of space.ellipses) {
      const m = lawnEllipse(e.centre[0], e.centre[1], e.rx, e.rz, new T.MeshStandardMaterial({ color: e.colour, roughness: space.kind === 'water' ? 0.3 : 0.97, metalness: space.kind === 'water' ? 0.1 : 0 }));
      m.position.y = space.kind === 'water' ? 5.024 : 5.02;
    }
    if (space.bridge) {
      const { a, b, width } = space.bridge;
      const f = edgeFrame(a, b);
      const deck = flatMesh(new T.BoxGeometry(width, 0.16, f.L), (a[0] + b[0]) / 2, 5.08, (a[1] + b[1]) / 2, materials.stone);
      deck.rotation.y = f.ry;
      for (const side of [-1, 1]) {
        const ox = a[1] - b[1], oz = b[0] - a[0], inv = 1 / f.L;
        for (const t of [-0.42, 0, 0.42]) {
          flatMesh(new T.BoxGeometry(0.18, 1.05, 0.18),
            (a[0] + b[0]) / 2 + ox * inv * side * (width / 2 - 0.22) + f.ux * t * f.L, 5.6,
            (a[1] + b[1]) / 2 + oz * inv * side * (width / 2 - 0.22) + f.uz * t * f.L, materials.pole);
        }
        const rail = flatMesh(new T.BoxGeometry(0.1, 0.1, f.L), (a[0] + b[0]) / 2 + ox * inv * side * (width / 2 - 0.22), 6.1,
          (a[1] + b[1]) / 2 + oz * inv * side * (width / 2 - 0.22), materials.pole);
        rail.rotation.y = f.ry;
      }
    }
    if (space.railing) {
      const { from, to, gap } = space.railing;
      const a = from[0], b = to[0], n = from[1];
      for (const [start, end] of [[a, gap[0]], [gap[1], b]]) {
        const len = end - start;
        if (len < 1) continue;
        box((start + end) / 2, 5.55, n, len, 0.12, 0.12, 0x26333c, 0);
        box((start + end) / 2, 5.95, n, len, 0.1, 0.1, 0x26333c, 0);
        for (let x = start + 1; x < end; x += 2.4) box(x, 5.72, n, 0.14, 1.35, 0.14, 0x26333c, 0);
      }
      for (const x of [gap[0], gap[1] - 1.2]) {
        box(x + 0.6, 5.95, from[1], 1.2, 1.8, 1.2, 0xc9bda5, 0);
      }
    }
    if (space.trees) for (const t of space.trees) {
      if (pathClearance(t[0], t[1]) > 3.6) trees.push(t);
    }
  }

  // Trunks and canopies in two instanced meshes; no tree sits on a walkway.
  if (trees.length) {
    const trunkGeo = new T.CylinderGeometry(0.22, 0.34, 3.6, 6);
    const canopyGeo = new T.SphereGeometry(1, 9, 7);
    const trunks = new T.InstancedMesh(trunkGeo, materials.bark, trees.length);
    const canopies = new T.InstancedMesh(canopyGeo, materials.leaf, trees.length);
    const dummy = new T.Object3D();
    const colour = new T.Color();
    trees.forEach(([e, n], i) => {
      dummy.position.set(e, 5 + 1.8, n);
      dummy.rotation.set(0, (i * 2.399) % TAU, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      trunks.setMatrixAt(i, dummy.matrix);
      const s = 2.5 + ((i * 37) % 9) * 0.11;
      dummy.position.set(e + ((i * 13) % 5 - 2) * 0.18, 5 + 4.4 + s * 0.55, n + ((i * 7) % 5 - 2) * 0.18);
      dummy.rotation.set(0, i * 1.3, 0);
      dummy.scale.set(s, s * 0.9, s);
      dummy.updateMatrix();
      canopies.setMatrixAt(i, dummy.matrix);
      canopies.setColorAt(i, colour.setHSL(0.27 + (i % 5) * 0.008, 0.28, 0.27 + (i % 3) * 0.025));
    });
    trunks.instanceMatrix.setUsage(T.StaticDrawUsage);
    canopies.instanceMatrix.setUsage(T.StaticDrawUsage);
    trunks.computeBoundingSphere(); canopies.computeBoundingSphere();
    trunks.name = 'approach-tree-trunks'; canopies.name = 'approach-tree-canopies';
    if (canopies.instanceColor) canopies.instanceColor.needsUpdate = true;
    district.add(trunks, canopies);
  }

  // ---- Supported landmark buildings -------------------------------------
  for (const building of APPROACH_BUILDINGS) {
    if (building.kind === 'arcade') continue;
    if (building.kind === 'library') continue;
    if (building.kind === 'bus') continue;
    if (building.kind === 'park-pavilion') continue;
    const poly = building.polygon;
    if (!poly) continue;
    const height = building.height;
    switch (building.kind) {
      case 'ritz': {
        prism(poly, 20, materials.stone, 5);
        prism(insetPoly(poly, 0.84), building.roof, materials.slate, 25);
        prism(insetPoly(poly, 0.7), 2.1, materials.slate, 25 + building.roof);
        facadePattern(poly, {
          height: 20, trim: true, trimColour: 0xdcd2bf, groundArcade: true, arcadeColour: 0x4e4a44,
          rows: [4.0, 8.2, 12.4, 16.6], bay: 3.5, winH: 1.75, winW: 1.15, winColour: 0x31424f
        });
        const face = facadeSign('THE RITZ · 1906 · GRADE II*', poly, [-1215,-674], 11.8, 11);
        entranceDoor(face, 6.7, 3.9, 2.8, 0x2c3942);
        for (const side of [-1, 1]) {
          box(face.p[0] + face.ux * side * 3.5 + face.nx * 0.32, 6.8, face.p[1] + face.uz * side * 3.5 + face.nz * 0.32,
            0.32, 4.2, 1.7, 0xd8cdb6, face.ry);
        }
        break;
      }
      case 'royal-academy': {
        const main = building.id === 'royal-academy';
        prism(poly, height, materials.pale, 5);
        prism(insetPoly(poly, 0.93), 1.2, materials.stone, 5 + height);
        facadePattern(poly, {
          height, trim: true, trimColour: 0xdcd1bd,
          rows: main ? [4.8, 11.8] : [4.4, 9.4], bay: 4.2, winH: main ? 2.2 : 1.7, winW: 1.35, winColour: 0x374a57
        });
        for (const [a, b] of edgesOf(poly)) {
          const f = edgeFrame(a, b);
          if (f.L < 16) continue;
          const count = Math.max(2, Math.floor(f.L / 6.2));
          for (let i = 0; i <= count; i++) {
            const t = i / count * f.L;
            box(a[0] + f.ux * t, 5 + 7.8, a[1] + f.uz * t, 0.5, 8.2, 0.55, 0xd7cbb5, f.ry);
          }
        }
        if (main) {
          const face = nearestOnPoly(poly, [-1068,-858]);
          for (const off of [-2.5, -0.85, 0.85, 2.5]) {
            box(face.p[0] + face.ux * off + face.nx * 0.5, 5 + 5.1, face.p[1] + face.uz * off + face.nz * 0.5,
              0.68, 9.4, 0.68, 0xd8ccb7, face.ry);
          }
          box(face.p[0] + face.nx * 0.5, 5 + 10.2, face.p[1] + face.nz * 0.5, 0.8, 0.7, 6.4, 0xd8ccb7, face.ry);
          box(face.p[0] + face.nx * 0.5, 5 + 11.3, face.p[1] + face.nz * 0.5, 0.9, 1.6, 6.9, 0xd0c3ab, face.ry);
          entranceDoor(face, 5 + 2.1, 4.0, 2.7, 0x2d3a42);
          panel(face.p[0] + face.nx * 0.2, 5 + 8.7, face.p[1] + face.nz * 0.2, 'ROYAL ACADEMY OF ARTS', face.angle, 8.4);
        }
        break;
      }
      case 'fortnum': {
        prism(poly, height, materials.pale, 5);
        prism(insetPoly(poly, 0.9), 1.4, materials.slate, 5 + height);
        facadePattern(poly, {
          height, trim: true, trimColour: 0xd8cfbc,
          rows: [4.1, 8.1, 12.1, 16.1], bay: 3.5, winH: 1.65, winW: 1.2, winColour: 0x334653
        });
        const face = facadeSign('FORTNUM & MASON · 181 PICCADILLY', poly, [-982,-820], 10.2, 13);
        box(face.p[0] + face.nx * 0.3, 6.8, face.p[1] + face.nz * 0.3, 0.34, 3.9, 15.5, 0x3f5b4b, face.ry);
        for (const off of [-5.4, -1.8, 1.8, 5.4]) {
          box(face.p[0] + face.ux * off + face.nx * 0.46, 6.6, face.p[1] + face.uz * off + face.nz * 0.46,
            0.12, 2.8, 2.5, 0x6d8b91, face.ry);
        }
        entranceDoor(face, 6.4, 3.4, 2.4, 0x24343d);
        // The famous clock and gilt crest above the entrance.
        const clock = flatMesh(new T.CircleGeometry(1.05, 24), face.p[0] + face.nx * 0.56, 5 + 8.1, face.p[1] + face.nz * 0.56, materials.gold);
        clock.rotation.y = face.angle;
        const dial = flatMesh(new T.CircleGeometry(0.82, 24), face.p[0] + face.nx * 0.62, 5 + 8.1, face.p[1] + face.nz * 0.62, materials.darkGlass);
        dial.rotation.y = face.angle;
        break;
      }
      case 'church': {
        prism(poly, height, materials.brick, 5);
        facadePattern(poly, {
          height, trim: true, trimColour: 0xc9bda7, trimHeight: 0.55,
          rows: [4.8, 8.9], bay: 4.6, winH: 2.9, winW: 1.4, winColour: 0x2f4c5b
        });
        const face = nearestOnPoly(poly, [-872,-848]);
        entranceDoor(face, 5 + 2.0, 3.6, 2.4, 0x3a2b24);
        for (const off of [-3.1, 3.1]) {
          box(face.p[0] + face.ux * off + face.nx * 0.42, 5 + 3.6, face.p[1] + face.uz * off + face.nz * 0.42,
            0.62, 7.2, 0.62, 0xd1c6b0, face.ry);
        }
        box(face.p[0] + face.nx * 0.42, 5 + 7.4, face.p[1] + face.nz * 0.42, 0.8, 0.65, 7.4, 0xd1c6b0, face.ry);
        panel(face.p[0] + face.nx * 0.74, 5 + 8.55, face.p[1] + face.nz * 0.74, 'ST JAMES’S CHURCH · PICCADILLY · 1684', face.angle, 10.5);
        // West tower and rebuilt spire, set inside the listed footprint.
        const tc = [-872, -829];
        box(tc[0], 5 + 11, tc[1], 6.4, 22, 6.4, 0x8d5849, 0);
        box(tc[0], 5 + 22.3, tc[1], 6.9, 0.6, 6.9, 0xcabfa9, 0);
        box(tc[0], 5 + 24, tc[1], 6.4, 2.7, 6.4, 0xcabfa9, 0);
        for (let level = 0; level < 3; level++) {
          for (const side of [-1, 1]) {
            box(tc[0] + side * 3.22, 5 + 6 + level * 5.2, tc[1], 0.14, 2.6, 1.3, 0x2c4350, 0);
            box(tc[0], 5 + 6 + level * 5.2, tc[1] + side * 3.22, 1.3, 2.6, 0.14, 0x2c4350, 0);
          }
        }
        const spire = flatMesh(new T.ConeGeometry(3.4, 8.4, 4), tc[0], 5 + 29.5, tc[1], materials.slate);
        spire.rotation.y = Math.PI / 4;
        break;
      }
      case 'handel': {
        prism(poly, height, materials.brick, 5);
        prism(insetPoly(poly, 0.88), 1.6, materials.slate, 5 + height);
        facadePattern(poly, {
          height, trim: true, trimColour: 0xcabda4,
          rows: [3.6, 6.9, 10.2], bay: 3.2, winH: 1.55, winW: 1.05, winColour: 0x2e414d
        });
        const face = facadeSign('HANDEL & HENDRIX HOUSE · 25 BROOK STREET', poly, [-1517,-1318], 5 + 4.9, 9);
        entranceDoor(face, 5 + 2.05, 3.5, 1.9, 0x322722);
        const plaqueDisc = flatMesh(new T.CircleGeometry(0.4, 18), face.p[0] + face.nx * 0.2, 5 + 4.15, face.p[1] + face.nz * 0.2, materials.red);
        plaqueDisc.rotation.y = face.angle;
        for (const off of [-2.4, 0, 2.4]) box(face.p[0] + face.ux * off, 5 + height + 2.4, face.p[1] + face.uz * off, 0.34, 0.8, 0.34, 0xc5b79f, face.ry);
        break;
      }
    }
  }

  // ---- Burlington Arcade: walk-through covered corridor -----------------
  {
    const arcade = APPROACH_BUILDINGS.find(b => b.kind === 'arcade');
    const [a, b] = arcade.corridor;
    const f = edgeFrame(a, b);
    const half = arcade.width / 2;
    const H = arcade.height;
    const rows = Math.max(1, Math.floor(f.L / 5.6));
    for (const side of [-1, 1]) {
      const ox = f.uz, oz = -f.ux; // left normal in (e,n)
      for (let i = 0; i < rows; i++) {
        const t = (i + 0.5) / rows * f.L;
        const cx = a[0] + f.ux * t + ox * side * (half + 0.35);
        const cz = a[1] + f.uz * t + oz * side * (half + 0.35);
        // Shop pier and glazed shop window for each bay.
        box(cx, 5 + 4.75, cz, 0.7, 9.5, 1.4, 0xd3c7b0, f.ry);
        box(cx - ox * side * 0.28, 5 + 5.1, cz - oz * side * 0.28, 0.22, 5.1, 3.9, 0x3d5663, f.ry);
        box(cx - ox * side * 0.42, 5 + 8.15, cz - oz * side * 0.42, 0.16, 1.6, 3.9, 0x6f8f9c, f.ry);
        box(cx - ox * side * 0.44, 5 + 3.9, cz - oz * side * 0.44, 0.18, 0.55, 4.1, 0x1f3541, f.ry);
        // Display objects behind the glass (no tenant names or brands).
        box(cx + ox * side * 0.1, 5 + 1.65, cz + oz * side * 0.1, 0.8, 0.9, 1.1, [0x9b6a4a, 0x587a70, 0xcaa96c][i % 3], f.ry);
      }
      // Upper storey wall and cornice.
      const wx = a[0] + f.ux * f.L / 2 + ox * side * (half + 0.55);
      const wz = a[1] + f.uz * f.L / 2 + oz * side * (half + 0.55);
      box(wx, 5 + 8.1, wz, 0.5, 2.6, f.L, 0xd8ccb6, f.ry);
      box(wx - ox * side * 0.22, 5 + 8.2, wz - oz * side * 0.22, 0.12, 1.25, f.L - 1.2, 0x39505d, f.ry);
      // Glazed tent roof: central ridge on iron arches, skylight panels glow.
      const archCount = Math.max(2, Math.floor(f.L / 7.2));
      for (let i = 0; i <= archCount; i++) {
        const t = i / archCount * f.L;
        const px = a[0] + f.ux * t, pz = a[1] + f.uz * t;
        for (const sgn of [-1, 1]) {
          box(px + ox * sgn * (half - 0.15), 5 + H - 0.5, pz + oz * sgn * (half - 0.15), 0.16, 0.16, 0.16, 0x2f3c42, 0);
          const rib = flatMesh(new T.BoxGeometry(0.16, 0.16, Math.hypot(half, 3.2)), px + ox * sgn * half * 0.5, 5 + H - 0.1, pz + oz * sgn * half * 0.5, materials.pole);
          rib.rotation.set(0, f.ry, sgn * 0.5);
        }
      }
      for (const sgn of [-1, 1]) {
        const rx = a[0] + f.ux * f.L / 2 + ox * sgn * half * 0.52;
        const rz = a[1] + f.uz * f.L / 2 + oz * sgn * half * 0.52;
        const roof = flatMesh(new T.BoxGeometry(half * 1.14, 0.12, f.L), rx, 5 + H + 0.2, rz, materials.glass);
        roof.rotation.set(0, f.ry, 0);
      }
      box(a[0] + f.ux * f.L / 2, 5 + H + 0.95, a[1] + f.uz * f.L / 2, 0.22, 0.22, f.L, 0x2f3c42, f.ry);
      const [ce, cn] = centroidOf([a, b]);
      // Portal arches at both ends.
      for (const [end, yaw] of [[a, f.ry + Math.PI], [b, f.ry]]) {
        box(end[0], 5 + H - 0.65, end[1], half * 2 + 1.0, 1.3, 0.65, 0xd5c9b2, yaw);
        box(end[0], 5 + 3.0, end[1], 0.8, 6.0, 0.5, 0xdccfb8, yaw);
      }
    }
    const top = mesh(new T.PlaneGeometry(6.2, 2.2), (a[0] + b[0]) / 2, 5 + H + 1.35, (a[1] + b[1]) / 2, materials.glass);
    top.rotation.set(-Math.PI / 2, 0, 0);
    const signNorth = panel(-1072, 5 + H - 0.65, -787.4, 'BURLINGTON ARCADE · 1819', Math.PI, 8.5);
    const signSouth = panel(-1167, 5 + H - 0.65, -938.6, 'BURLINGTON ARCADE · EST. ELEVATION', 0, 8.5);
    signNorth.name = 'Burlington Arcade north sign';
    signSouth.name = 'Burlington Arcade south sign';
  }

  // ---- Canada Water Library (inverted pyramid) --------------------------
  {
    const lib = APPROACH_BUILDINGS.find(b => b.kind === 'library');
    const centre = [5202, 398];
    const H = lib.height;
    const baseHalf = 17, topHalf = 22;
    const r = half => half * Math.SQRT2;
    const body = flatMesh(new T.CylinderGeometry(r(topHalf), r(baseHalf), H, 4, 1, false), centre[0], 5 + H / 2, centre[1], materials.bronze);
    body.rotation.y = Math.PI / 4;
    body.name = 'Canada Water Library inverted pyramid';
    const rim = flatMesh(new T.CylinderGeometry(r(topHalf + 0.35), r(topHalf + 0.1), 0.5, 4, 1, false), centre[0], 5 + H + 0.2, centre[1], materials.seam);
    rim.rotation.y = Math.PI / 4;
    for (const t of [0.32, 0.62]) {
      const hf = baseHalf + (topHalf - baseHalf) * t;
      const band = flatMesh(new T.CylinderGeometry(r(hf + 0.05), r(hf + 0.05), 0.22, 4, 1, false), centre[0], 5 + H * t, centre[1], materials.seam);
      band.rotation.y = Math.PI / 4;
    }
    const glazing = flatMesh(new T.CylinderGeometry(r(topHalf * 0.985), r(topHalf * 0.9), 2.4, 4, 1, false), centre[0], 5 + H - 3.2, centre[1], materials.darkGlass);
    glazing.rotation.y = Math.PI / 4;
    // Ground entrance on the Surrey Quays Road frontage.
    box(5184.4, 5 + 2.35, 397, 0.35, 4.5, 10.5, 0x2c404c, 0);
    box(5184.1, 5 + 4.65, 397, 0.5, 0.32, 12.4, 0x5a4f41, 0);
    panel(5183.7, 5 + 5.65, 397, 'CANADA WATER LIBRARY · 2011', -Math.PI / 2, 10.5);
    panel(5202, 5 + H * 0.62 + 0.1, 376.2, 'EST. ELEVATION · SOUTHWARK RECORD', Math.PI, 7.4);
    // Low steps/plinth strip along the west frontage, outside the walkway.
    box(5187.2, 5.02, 399, 3.2, 0.08, 26, 0xaaa69b, 0);
  }

  // ---- Canada Water bus station concourse and canopy --------------------
  {
    const bus = APPROACH_BUILDINGS.find(b => b.kind === 'bus');
    const [[e0, n0], [e1], [, n1]] = [bus.polygon[0], bus.polygon[1], bus.polygon[3]];
    const cx = (e0 + e1) / 2, cz = (n0 + n1) / 2, w = e1 - e0, d = n1 - n0;
    prism(bus.polygon, bus.height, materials.concrete, 5);
    box(e1 + 0.03, 5 + 2.4, cz, 0.16, 2.2, d - 4, 0x3e5663, 0);
    panel(e1 + 0.22, 5 + 3.5, cz, 'CANADA WATER BUS STATION', Math.PI / 2, 9);
    // Open canopy over the interchange forecourt (underside above 2.1 m).
    box(5146, 5 + 4.55, 355, 44, 0.34, 100, 0x8f9a9c, 0);
    box(5146, 5 + 4.32, 355, 42.4, 0.1, 98, 0xb7c5c8, 0);
    for (const [pe, pn] of [[5128,312],[5128,400],[5164,310],[5164,400]]) {
      flatMesh(new T.CylinderGeometry(0.18, 0.22, 4.3, 8), pe, 5 + 2.15, pn, materials.concrete);
    }
  }

  // ---- Southwark Park: 1884 Bandstand, Ada Salter Garden & Pavilion -----
  {
    // 1884 Victorian octagonal iron-and-timber bandstand (west of bandstand walk)
    const bx = 4582, bz = 404;
    const plinth = flatMesh(new T.CylinderGeometry(6.2, 6.5, 0.95, 8), bx, 5 + 0.475, bz, materials.brick);
    plinth.name = 'Southwark Park 1884 Bandstand plinth';
    flatMesh(new T.CylinderGeometry(6.45, 6.45, 0.14, 8), bx, 5 + 0.98, bz, materials.stone);
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * TAU + Math.PI / 8;
      const cx = bx + Math.cos(a) * 5.35, cz = bz + Math.sin(a) * 5.35;
      flatMesh(new T.CylinderGeometry(0.11, 0.14, 3.6, 8), cx, 5 + 2.82, cz, materials.pole);
      // Wrought-iron balustrade segments (leave east step entry open at i === 0)
      const nextA = ((i + 1) / 8) * TAU + Math.PI / 8;
      if (i !== 7) {
        const mx = bx + (Math.cos(a) + Math.cos(nextA)) * 2.67;
        const mz = bz + (Math.sin(a) + Math.sin(nextA)) * 2.67;
        const ry = Math.atan2(Math.cos(nextA) - Math.cos(a), Math.sin(nextA) - Math.sin(a));
        box(mx, 5 + 1.48, mz, 0.08, 0.86, 4.1, 0x26333c, ry);
      }
    }
    const eaves = flatMesh(new T.CylinderGeometry(6.7, 6.9, 0.28, 8), bx, 5 + 4.68, bz, materials.bronze);
    eaves.name = 'Southwark Park Bandstand eaves';
    const roofLower = flatMesh(new T.ConeGeometry(6.85, 2.35, 8), bx, 5 + 5.95, bz, materials.slate);
    roofLower.rotation.y = Math.PI / 8;
    const lantern = flatMesh(new T.CylinderGeometry(1.45, 1.65, 1.05, 8), bx, 5 + 7.35, bz, materials.pole);
    lantern.rotation.y = Math.PI / 8;
    flatMesh(new T.ConeGeometry(1.75, 1.4, 8), bx, 5 + 8.45, bz, materials.slate).rotation.y = Math.PI / 8;
    flatMesh(new T.CylinderGeometry(0.04, 0.06, 1.5, 6), bx, 5 + 9.6, bz, materials.gold);
    panel(bx + 6.6, 5 + 1.55, bz, 'BANDSTAND · 1884', Math.PI / 2, 4.4);

    // Ada Salter Rose & Herbaceous Garden beds (west of north garden loop)
    const gx = 4588, gz = 354;
    box(gx, 5 + 0.18, gz, 16, 0.32, 18, 0xb9ae99, 0);
    for (const [dx, dz, col] of [[-4.2, -4.6, 0xb93b5e], [4.2, -4.6, 0xd88b3a], [-4.2, 4.6, 0xc94a72], [4.2, 4.6, 0x8f56a3]]) {
      box(gx + dx, 5 + 0.42, gz + dz, 5.4, 0.28, 6.2, 0x45683d, 0);
      box(gx + dx, 5 + 0.62, gz + dz, 4.4, 0.18, 5.0, col, 0);
    }
    // Timber rose pergola arch framing the garden view
    for (const dz of [-2.2, 2.2]) {
      for (const dx of [-1.6, 1.6]) box(gx + 8.2 + dx, 5 + 1.4, gz + dz, 0.18, 2.8, 0.18, 0x6f5138, 0);
      box(gx + 8.2, 5 + 2.88, gz + dz, 3.8, 0.18, 0.22, 0x6f5138, 0);
    }
    panel(gx + 8.4, 5 + 3.25, gz, 'ADA SALTER GARDEN', Math.PI / 2, 5.2);

    // Southwark Park Pavilion: Café & Lake Gallery (4691..4717, 344..374)
    const pav = APPROACH_BUILDINGS.find(b => b.kind === 'park-pavilion');
    if (pav) {
      prism(pav.polygon, pav.height, materials.brick, 5);
      // Warm larch timber upper cladding & overhanging zinc roof
      box(4704, 5 + 4.55, 359, 26.4, 3.1, 30.4, 0x9b744d, 0);
      box(4703.2, 5 + 6.32, 359, 29.2, 0.32, 32.4, 0x495658, 0);
      // Full-height west terrace & south lakeside glazing
      box(4690.88, 5 + 2.25, 359, 0.18, 3.9, 22.0, 0x365261, 0);
      box(4704, 5 + 2.25, 374.12, 20.0, 3.9, 0.18, 0x365261, 0);
      // Entrance doors facing the forecourt at (4691, 358)
      box(4690.75, 5 + 2.05, 358, 0.26, 3.6, 3.2, 0x26353d, 0);
      panel(4690.5, 5 + 5.15, 358, 'SOUTHWARK PARK PAVILION · CAFÉ & GALLERY', -Math.PI / 2, 11.5);
      // Lakeside jetty balustrade overlooking the boating lake
      box(4704, 5 + 0.15, 389, 14, 0.24, 4.2, 0x8f7456, 0);
      box(4704, 5 + 0.95, 391, 14, 0.1, 0.1, 0x2f3c42, 0);
    }
  }

  // ---- Station portals, TfL entrance markers and signs ------------------
  const signAt = (text, e, n, y, angle, width) => panel(e, y, n, text, angle, width);
  {
    const b = APPROACH_ENTRANCES.bond;
    signAt('BOND STREET · CENTRAL & JUBILEE', -1789, 5 + 3.4, -1446, Math.PI / 2, 9.5);
    for (const ent of b.open) {
      flatMesh(new T.CylinderGeometry(0.06, 0.07, 2.5, 6), ent.at[0] + 0.55, 5 + 1.25, ent.at[1] + 0.55, materials.pole);
      const disc = flatMesh(new T.TorusGeometry(0.43, 0.1, 6, 18), ent.at[0] + 0.55, 5 + 2.75, ent.at[1] + 0.55, materials.red);
      disc.rotation.y = Math.PI / 4;
      box(ent.at[0] + 0.55, 5 + 2.75, ent.at[1] + 0.55, 0.86, 0.24, 0.1, 0x1e4f9c, Math.PI / 4);
    }
  }
  {
    const g = APPROACH_ENTRANCES['green-park'];
    signAt('GREEN PARK · JUBILEE · PICCADILLY · VICTORIA', -1332, 5 + 3.6, -604, -0.5, 11);
    box(-1316, 5 + 4.55, -604, 18, 0.3, 7.5, 0xcdd5d2, 0.2);
    for (const ent of g.open) {
      flatMesh(new T.CylinderGeometry(0.06, 0.07, 2.5, 6), ent.at[0] + 0.45, 5 + 1.25, ent.at[1] + 0.45, materials.pole);
      const disc = flatMesh(new T.TorusGeometry(0.43, 0.1, 6, 18), ent.at[0] + 0.45, 5 + 2.75, ent.at[1] + 0.45, materials.red);
      disc.rotation.y = -0.4;
    }
    for (const [pe, pn] of [[-1324,-610],[-1307,-599]]) flatMesh(new T.CylinderGeometry(0.12, 0.14, 4.4, 6), pe, 5 + 2.2, pn, materials.pole);
  }
  {
    // Bermondsey: Ian Ritchie's daylight concrete pavilion with glazed lift tower.
    box(4198, 5 + 3.2, 371, 28, 6.4, 34, 0x9aa0a0, 0);
    box(4198, 5 + 6.55, 371, 29, 0.35, 35, 0x89908f, 0);
    box(4198, 5 + 2.1, 353.8, 21, 4.0, 0.4, 0x354c5a, 0);
    panel(4198, 5 + 4.9, 353.5, 'BERMONDSEY · JUBILEE LINE · 1999', Math.PI, 11);
    const lift = flatMesh(new T.BoxGeometry(4.2, 12.2, 4.2), 4209.5, 5 + 6.1, 372, materials.glass);
    lift.name = 'Bermondsey glazed lift tower';
    for (const y of [8.6, 11.4, 14.2]) box(4209.5, y, 372, 4.5, 0.24, 4.5, 0x38454c, 0);
    box(4198, 5 + 4.35, 347, 26, 0.3, 9.0, 0xb8c3c4, 0);
    for (const pe of [4186, 4210]) flatMesh(new T.CylinderGeometry(0.13, 0.15, 4.3, 6), pe, 5 + 2.15, 342.8, materials.pole);
    flatMesh(new T.CylinderGeometry(0.06, 0.07, 2.5, 6), 4194.5, 5 + 1.25, 346.5, materials.pole);
    flatMesh(new T.TorusGeometry(0.43, 0.1, 6, 18), 4194.5, 5 + 2.75, 346.5, materials.red).rotation.y = 0.6;
  }
  {
    const c = APPROACH_ENTRANCES['canada-water'];
    signAt('CANADA WATER · JUBILEE · OVERGROUND', 5130, 5 + 4.95, 359, -Math.PI / 2, 10.5);
    for (const ent of c.open) {
      if (ent.integrated) {
        signAt('STATION ENTRANCE · INSIDE LIBRARY', 5183.7, 5 + 3.55, 410, -Math.PI / 2, 7.5);
        continue;
      }
      flatMesh(new T.CylinderGeometry(0.06, 0.07, 2.5, 6), ent.at[0] + 1.4, 5 + 1.25, ent.at[1] + 1.2, materials.pole);
      const disc = flatMesh(new T.TorusGeometry(0.43, 0.1, 6, 18), ent.at[0] + 1.4, 5 + 2.75, ent.at[1] + 1.2, materials.red);
      disc.rotation.y = 0.6;
    }
  }

  // ---- Illustrative background blocks -----------------------------------
  // These are deliberately unsupported filler volumes (estimated massing).
  // They stay clear of every walkable corridor and supported footprint.
  const protectedRects = [];
  for (const space of APPROACH_SPACES) {
    if (space.plane) {
      const p = space.plane;
      protectedRects.push([p.centre[0] - p.w / 2, p.centre[0] + p.w / 2, p.centre[1] - p.d / 2, p.centre[1] + p.d / 2]);
    }
    if (space.ellipses) for (const e of space.ellipses) {
      protectedRects.push([e.centre[0] - e.rx, e.centre[0] + e.rx, e.centre[1] - e.rz, e.centre[1] + e.rz]);
    }
  }
  const placed = [];
  const palette = [0xc9bda8, 0xb7a58f, 0x9f8e7c, 0xc4b6a2, 0xa78978, 0x8f9a9d];
  const rectOverlap = (a, b, pad = 0) => !(a[1] + pad < b[0] || a[0] - pad > b[1] || a[3] + pad < b[2] || a[2] - pad > b[3]);
  function cornerClear(e, n, margin) {
    if (pathClearance(e, n) < margin) return false;
    for (const b of APPROACH_BUILDINGS) if (b.polygon && insidePoly(e, n, b.polygon)) return false;
    return true;
  }
  function addIllustrativeBlock(cx, cz, w, h, d, ry, colour) {
    const corners = [[-1,-1],[1,-1],[1,1],[-1,1],[0,-1],[1,0],[0,1],[-1,0]].map(([sx, sz]) => {
      const lx = sx * w / 2, lz = sz * d / 2;
      return [cx + lx * Math.cos(ry) + lz * Math.sin(ry), cz - lx * Math.sin(ry) + lz * Math.cos(ry)];
    });
    if (!corners.every(([e, n]) => cornerClear(e, n, 2.0))) return false;
    const box2 = [Math.min(...corners.map(c => c[0])) - 1, Math.max(...corners.map(c => c[0])) + 1,
      Math.min(...corners.map(c => c[1])) - 1, Math.max(...corners.map(c => c[1])) + 1];
    for (const r of protectedRects) if (rectOverlap(box2, r, 1)) return false;
    for (const p of placed) if (rectOverlap(box2, p, 2)) return false;
    placed.push(box2);
    box(cx, 5 + h / 2, cz, w, h, d, colour, ry);
    box(cx, 5 + h + 0.25, cz, w + 0.5, 0.5, d + 0.5, 0xbfb39f, ry);
    const rows = Math.max(1, Math.floor((h - 3.5) / 3.8));
    for (let k = 0; k < rows; k++) {
      box(cx, 8.1 + k * 3.6, cz, w * 0.84, 1.35, d + 0.16, 0x4b5d68, ry);
      box(cx, 8.1 + k * 3.6, cz, w + 0.16, 1.35, d * 0.84, 0x4b5d68, ry);
    }
    return true;
  }
  let blockIndex = 0;
  for (const street of streets) {
    if (street.fabric !== false) continue;
    const halfWidth = street.width ?? 6;
    for (let i = 1; i < street.points.length; i++) {
      const a = street.points[i - 1], b = street.points[i];
      const f = edgeFrame(a, b);
      if (f.L < 34) continue;
      const count = Math.floor(f.L / 44);
      for (let k = 0; k < count; k++) {
        const t = (k + 0.5) / count * f.L;
        for (const side of [-1, 1]) {
          const depth = 13 + ((blockIndex + k + (side > 0 ? 2 : 0)) % 3) * 2.5;
          const width = 27 + ((blockIndex + k) % 3) * 4;
          const lateral = halfWidth + 4.2 + depth / 2;
          const ox = f.uz, oz = -f.ux;
          const cx = a[0] + f.ux * t + ox * side * lateral;
          const cz = a[1] + f.uz * t + oz * side * lateral;
          const h = 11 + ((blockIndex + k + (side > 0 ? 1 : 0)) % 4) * 3.2;
          if (addIllustrativeBlock(cx, cz, width, h, depth, f.ry + Math.PI / 2, palette[(blockIndex + k + (side > 0 ? 1 : 0)) % palette.length])) {
            blockIndex++;
          }
        }
      }
    }
  }
}
