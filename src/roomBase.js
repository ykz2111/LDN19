import { finishWalls,groundFittings } from './roomFinishes.js';
import * as THREE from 'three';
import { InteriorKit, canvasTexture, fitText } from './interiorKit.js';

// Shell, floor and frontage shared by the Olympic Way market, hotel, shops and
// the London Designer Outlet interiors. It builds the same room envelope as the
// earlier interiors (frontage door centred at x = 0) but through the detailed
// InteriorKit so the fit-out can concentrate on what visitors see.

export function baseRoom(spec, surfaces, options = {}) {
  const { openingHalf = 1.4, glazed = true, frame = 0x1c2024, matteFrame = false } = options;
  const S = surfaces.materials;
  const kit = new InteriorKit(surfaces);
  kit.group.position.set(spec.origin[0], 0, spec.origin[1]);
  kit.group.rotation.y = spec.rot;
  const w = spec.width, d = spec.depth, h = spec.height;

  const floorSource = S[spec.floor] || S.granite;
  const floor = new THREE.MeshStandardMaterial({
    map: floorSource.map, normalMap: floorSource.normalMap, roughnessMap: floorSource.roughnessMap,
    aoMap: floorSource.aoMap, aoMapIntensity: 0.65, dithering: true,
    color: spec.floorTint, roughness: 0.72, metalness: 0, envMapIntensity: 0.65,
    normalScale: new THREE.Vector2(0.45, 0.45)
  });
  const wall = new THREE.MeshStandardMaterial({
    map: S.render.map, normalMap: S.render.normalMap,
    aoMap: S.render.aoMap, aoMapIntensity: 0.65, dithering: true,
    color: spec.wall, roughness: 0.9, metalness: 0, envMapIntensity: 0.35,
    normalScale: new THREE.Vector2(0.3, 0.3)
  });
  const ceiling = new THREE.MeshStandardMaterial({
    color: options.ceiling ?? 0xe8e4dc, roughness: 0.96, metalness: 0, envMapIntensity: 0.2
  });

  // Split the slab around a descending stair instead of drawing treads
  // underneath an unbroken floor. All strips share the same finish batch.
  if (options.floorOpening) {
    const {x0,x1,s0,s1} = options.floorOpening;
    const slab = (a,b,c,e) => kit.box(floor, (a+b)/2, -.05, (c+e)/2, b-a, .1, e-c);
    slab(-w/2, w/2, 0, s0);
    slab(-w/2, x0, s0, s1);
    slab(x1, w/2, s0, s1);
    slab(-w/2, w/2, s1, d);
  } else kit.box(floor, 0, -0.05, d / 2, w, 0.1, d);
  kit.box(ceiling, 0, h + 0.05, d / 2, w, 0.1, d);
  kit.box(wall, -(w / 2 + 0.1), h / 2, d / 2, 0.2, h, d);
  kit.box(wall, w / 2 + 0.1, h / 2, d / 2, 0.2, h, d);
  kit.box(wall, 0, h / 2, d + 0.1, w + 0.4, h, 0.2);

  finishWalls(kit,spec);
  if (options.customFront) return { kit, group: kit.group, S, w, d, h, spec, floor, wall, ceiling };
  // Frontage: glazed side lights or solid wall panels around the entrance.
  for (const side of [-1, 1]) {
    const span = w / 2 - openingHalf;
    const cx = side * (openingHalf + span / 2);
    if (glazed) {
      kit.box(wall, cx, 0.45, 0.1, span, 0.9, 0.2);
      kit.box(S.glass, cx, 1.8, 0.1, span, 1.8, 0.08);
      kit.box(wall, cx, (2.7 + h) / 2, 0.1, span, h - 2.7, 0.2);
      const bays = Math.max(1, Math.round(span / 2.3));
      for (let i = 0; i <= bays; i++) {
        const x = side * (openingHalf + (span * i) / bays);
        kit.ibox('satin', frame, x, 1.8, 0.15, 0.07, 1.86, 0.14);
      }
      kit.ibox('satin', frame, cx, 2.72, 0.14, span, 0.08, 0.14);
      kit.ibox('satin', frame, cx, 0.92, 0.16, span, 0.06, 0.16);
    } else {
      kit.box(wall, cx, h / 2, 0.1, span, h, 0.2);
      if (span > 2.4) {
        kit.box(S.glass, cx, h - 2.05, 0.17, span - 1.3, 1.2, 0.06);
        kit.ibox('satin', frame, cx, h - 2.72, 0.22, span - 1.1, 0.1, 0.14);
        kit.ibox('satin', frame, cx, h - 1.38, 0.22, span - 1.1, 0.1, 0.14);
      }
    }
  }
  kit.box(wall, 0, (2.7 + h) / 2, 0.1, openingHalf * 2, h - 2.7, 0.2);
  kit.ibox('satin', frame, 0, 2.74, 0.13, openingHalf * 2 + 0.2, 0.1, 0.22);
  for (const side of [-1, 1]) {
    kit.ibox(matteFrame ? 'matte' : 'satin', frame, side * (openingHalf + 0.05), 1.36, 0.14, 0.12, 2.72, 0.2);
  }
  // The door opening itself stays clear; the shell adds no floating handles.
  return { kit, group: kit.group, S, w, d, h, spec, floor, wall, ceiling };
}

export function finishRoom(base) {
  base.kit.flush(base.group);
  const room = { group: base.group, obstacles: base.kit.obstacles, spec: base.spec };
  groundFittings(room);
  return room;
}

/// Entrance mat decal with lettering.
export function doormat(kit, title, sub, accent = '#b08a54', w = 2.3, d = 0.82) {
  const tex = canvasTexture(512, 192, (g, cw, ch) => {
    g.fillStyle = '#23211f'; g.fillRect(0, 0, cw, ch);
    g.strokeStyle = accent; g.lineWidth = 6; g.strokeRect(10, 10, cw - 20, ch - 20);
    fitText(g, title, cw / 2, ch * 0.42, cw - 70, 48, '#f0ebe1', 800);
    fitText(g, sub, cw / 2, ch * 0.74, cw - 100, 22, accent, 700);
  });
  return kit.decal(tex, 0, 1.32, w, d, 0.014, 0, { roughness: 0.97 });
}

/// Warm linear ceiling light with a dark trim, as an instanced fitting.
export function ceilingLight(kit, x, s, y, w, d, colour = 0xfff2dc) {
  kit.ibox('matte', 0x25292c, x, y, s, w + 0.08, 0.07, d + 0.08);
  kit.ibox('glow', colour, x, y - 0.045, s, w, 0.025, d);
}

/// Pendant with a cord, socket and glowing bulb.
export function bulbPendant(kit, x, s, ceilingY, y, colour = 0xffe4ad, radius = 0.065, cord = 0x24262a) {
  const cordLen = Math.max(0.1, ceilingY - y - radius);
  kit.ibox('matte', cord, x, y + radius + cordLen / 2, s, 0.018, cordLen, 0.018);
  kit.icyl('metal', 0x2a2a2a, x, y + radius + 0.035, s, radius * 0.6, 0.09);
  kit.iball('glow', colour, x, y, s, radius * 2.1, radius * 2.4, radius * 2.1);
}

/// Terracotta/ceramic bowl with produce, used on market and shop displays.
export function produce(kit, x, y, s, kind = 0, scale = 1) {
  const colours = [0xd9a033, 0xc9432f, 0x6f9a52, 0xe4c24a, 0x8e3f52, 0x84a344];
  const base = colours[kind % colours.length];
  for (let i = 0; i < 7; i++) {
    const a = i * 2.4, r = (i ? 0.11 : 0) * scale;
    kit.iball('satin', i % 3 === 0 ? colours[(kind + 2) % colours.length] : base,
      x + Math.cos(a) * r, y + 0.055 * scale + (i % 2) * 0.025 * scale, s + Math.sin(a) * r,
      0.105 * scale, 0.095 * scale, 0.105 * scale);
  }
  if (kind % 3 === 1) kit.icyl('matte', 0x4f7a3f, x, y + 0.16 * scale, s, 0.018, 0.1 * scale);
}
