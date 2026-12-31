import * as THREE from 'three';
import { InteriorKit, canvasTexture, fitText } from './interiorKit.js';
import { hotelFront } from './hospitality.js';
import { terrainY, minFootprintY } from './coords.js';

// © OpenStreetMap contributors, ODbL. Simplified relation 12937134 in the
// street grid. The 2017 photos show staggered projecting boxes and horizontal
// strips of copper-brown cladding. Facade divisions are visual estimates.
const outline = [
  [-43.21, 158.33], [-39.16, 158.45], [-25, 158.68], [-25.01, 189.51],
  [-25.08, 223.47], [-42.61, 206.05], [-43.12, 172.65], [-43.26, 160.71]
];
const charcoal = 0x28282a;
const west = Math.PI / 2;

function cladding() {
  const map = canvasTexture(512, 512, (g, w, h) => {
    let n = 30107;
    const random = () => (n = (n * 16807) % 2147483647) / 2147483647;
    const palette = ['#b56346', '#a35440', '#955040', '#b86b4a', '#8e4935', '#b67755', '#a85b43'];
    g.fillStyle = '#542f25'; g.fillRect(0, 0, w, h);
    for (let j = 0; j < 20; j++) {
      const y = j * h / 20;
      g.fillStyle = palette[Math.floor(palette.length * random())]; g.fillRect(0, y + 1, w, h / 20 - 1.77);
      g.fillStyle = '#ffcb9b48'; g.fillRect(0, y + 1, w, 1.1);
      for (let i = 0; i < 220; i++) {
        g.fillStyle = i % 2 ? '#f4c0950c' : '#461c0c14';
        g.fillRect(w * random(), y + 1 + 23 * random(), 2 + 72 * random(), 1);
      }
    }
  });
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(.21, .24);
  map.anisotropy = 8;
  return new THREE.MeshStandardMaterial({ map, roughness: .67, envMapIntensity: .54 });
}

function letters(k, name, x, y, s, w, h, face = west, bg = null, weight = 600) {
  const map = canvasTexture(1024, 192, (g, cw, ch) => {
    if (bg) { g.fillStyle = bg; g.fillRect(0, 0, cw, ch); }
    g.shadowColor = '#1b120ca6'; g.shadowBlur = 7; g.shadowOffsetY = 6;
    fitText(g, name, cw / 2, ch / 2, cw - 47, 135, '#fffdf5', weight);
  });
  const sign = k.sign(map, x, y, s, w, h, face, { transparent: !bg });
  if (!bg) sign.material.depthWrite = false;
}

export function buildHotelFront(scene, surfaces, walls) {
  const k = new InteriorKit(surfaces);
  const S = surfaces.materials;
  k.group.name = 'Novotel London Wembley · 5–9 Olympic Way';
  const yFloor = terrainY(-25, 190);
  k.group.position.set(0, yFloor, 0);
  scene.add(k.group);
  const shape = new THREE.Shape(outline.map(([x, s]) => new THREE.Vector2(x, s)));
  const body = new THREE.ExtrudeGeometry(shape, { depth: 31.32, bevelEnabled: false });
  body.rotateX(-west);
  body.translate(0, 4.68, 0);
  const { position, uv, normal } = body.attributes;
  for (let i = 0; i < position.count; i++) {
    if (Math.abs(normal.getY(i)) < .5) {
      uv.setXY(i, position.getX(i) * normal.getZ(i) - position.getZ(i) * normal.getX(i), position.getY(i));
    }
  }
  k.group.add(new THREE.Mesh(body, cladding()));
  // Foundation skirt down below slope at south Fulton edge
  const foundation = new THREE.ExtrudeGeometry(shape, { depth: 6.2, bevelEnabled: false });
  foundation.rotateX(-west);
  foundation.translate(0, -1.5, 0);
  k.group.add(new THREE.Mesh(foundation, S['metal-dark']));
  // Real 19-storey (57 m) oval residential tower behind the Novotel wing
  k.icyl('panel-grey', 0xb6bec4, -36.5, 45.5, 178.0, 9.8, 22.5);
  k.icyl('glass-dark', 0x5d7686, -36.5, 45.5, 178.0, 9.95, 18.0);
  // Estimated upper-storey divisions: continuous slab edges and glazing bars
  // wrap the drum so the side elevation still reads from Fulton Road.
  for (let floor = 0; floor <= 6; floor++) {
    k.icyl('panel-grey', 0x9ca7ac, -36.5, 36.5 + floor * 3, 178, 10.1, .48);
  }
  for (let bay = 0; bay < 24; bay++) {
    const a = bay * Math.PI / 12;
    k.ibox('metal', 0x849399, -36.5 + 9.91 * Math.sin(a), 45.5,
      178 - 9.91 * Math.cos(a), bay % 3 === 0 ? .42 : .18, 18, .24, a);
  }
  walls.push([-43.58, -24.68, 158.01, 223.79]);

  walls.push([-25, -23.62, hotelFront.hotel - 1.36, hotelFront.hotel + 1.36]);

  const panes = [0x608092, 0x466775, 0x365466, 0x7d969c, 0x425968].map(colour => {
    const m = S.glass.clone();
    m.color.setHex(colour); m.envMapIntensity = 1.48;
    return m;
  });
  function elevation(a, b, count, projecting) {
    const [x0, s0] = a, dx = b[0] - x0, ds = b[1] - s0;
    const length = Math.hypot(dx, ds), step = length / count, yaw = Math.atan2(ds, dx);
    const cos = dx / length, sin = ds / length;
    function slat(mat, t, y, depth, width, height, d) {
      const x = x0 + t * cos + depth * sin, s = s0 + t * sin - depth * cos;
      if (typeof mat === 'number') k.ibox('satin', mat, x, y, s, width, height, d, yaw);
      else k.box(mat, x, y, s, width, height, d, yaw);
    }
    slat(charcoal, length / 2, 35.92, .033, length, .157, .14);
    for (let i = 0; i < count; i++) {
      const t = (i + .5) * step;
      slat(0x513933, i * step + .025, 20.31, .038, .046, 31.06, .077);
      for (let j = 0; j < 10; j++) {
        const y = 6.255 + j * 3.023;
        const seed = i * 31 + j * 23 + i * j;
        const out = projecting && (i + 2 * j + Math.floor(i / 6)) % 5 < 2;
        const depth = out ? .59 : .137, w = step * (projecting ? .635 : .53);
        const trim = out ? 0xb67850 : charcoal;
        slat(0x332927, t, y - .045, .059, w + .189, 2.562, .114);
        slat(charcoal, t, y, depth * .51, w + .077, 2.47, depth);
        slat(panes[seed % 5], t, y, depth + .026, w - .103, 2.284, .032);
        for (const sign of [-1, 1]) {
          slat(trim, t + sign * (w * .5), y, depth * .53, .099, 2.573, depth + .16);
          slat(trim, t, y + sign * 1.238, depth * .53, w + .097, .099, depth + .16);
        }
        slat(charcoal, t, y - .3, depth + .066, w, .069, .057);
        slat(charcoal, t + .106 * w, y + .43, depth + .065, .064, 1.41, .063);
        if (seed % 7 < 4) {
          slat(S[seed % 3 ? 'window-warm' : 'window-cool'], t, y, depth + .052, w - .18, 2.155, .012);
        }
      }
    }
  }
  elevation(outline[2], outline[4], 24, true);
  elevation(outline[4], outline[5], 9, true);
  elevation(outline[0], outline[2], 6, false);
  for (const [a, b] of [[outline[0], outline[2]], [outline[4], outline[5]], [outline[5], outline[7]]]) {
    const yaw = Math.atan2(b[1] - a[1], b[0] - a[0]);
    const length = Math.hypot(b[1] - a[1], b[0] - a[0]);
    k.ibox('satin', charcoal, (a[0] + b[0]) / 2, 2.35, (a[1] + b[1]) / 2, length, 4.7, .14, yaw);
  }
  letters(k, 'N O V O T E L', -34.42, 34.93, 215.46, 13.1, 1.774, -2.358);
  for (const s of [161.03, 220.94]) {
    k.ibox('satin', 0x112544, -23.76, 12.21, s, 1.339, 4.56, .26);
    for (const side of [-1, 1]) {
      const blade = canvasTexture(256, 768, g => {
        g.fillStyle = '#132f54'; g.fillRect(0, 0, 256, 768);
        g.save(); g.translate(128, 361); g.rotate(-west);
        fitText(g, 'N O V O T E L', 0, 0, 626, 108, '#fffdf6', 600); g.restore();
        fitText(g, 'H O T E L S', 128, 714, 173, 35, '#f5ad75', 700);
      });
      k.sign(blade, -23.76, 12.21, s + side * .14, 1.36, 4.56, side < 0 ? 0 : Math.PI);
    }
    for (const y of [10.394, 14.13]) k.ibox('metal', 0x363534, -24.737, y, s, .656, .121, .128);
  }
  shopfront(k);
  k.flush();
}

function shopfront(k) {
  const { hotel, cafe, glassX: x } = hotelFront;
  const glass = new THREE.MeshStandardMaterial({
    roughness: .12, color: 0x91aab3, envMapIntensity: 1.5, transparent: true,
    opacity: .31, depthWrite: false, metalness: .11
  });
  const box = (color, dx, y, s, depth, h, w, finish = 'satin') =>
    k.ibox(finish, color, x + dx, y, s, depth, h, w);
  // A shallow, visible layer behind the curtain wall gives the seats, desks
  // and lights actual parallax on approach. Full rooms load across the doors.
  box(0x342f2b, -2.19, 2.16, 190, .12, 4.32, 62.49);
  box(0xc3ac91, -1.11, .049, 190.44, 2.18, .09, 63.53);
  box(0x444447, .05, 4.292, 191.06, .39, .846, 64.8);
  box(0x232424, .073, 3.87, 191.06, .41, .132, 64.8);
  box(0x272829, .043, 2.706, 191.06, .161, .084, 64.8);
  for (const [a, b, bays] of [[158.77, hotel - 1.36, 5], [hotel + 1.36, 188, 7],
    [188, cafe - 1.04, 2], [cafe + 1.04, 198, 2], [198, 210, 6], [210, 223.26, 6]]) {
    const w = (b - a) / bays;
    for (let i = 0; i < bays; i++) {
      const s = a + w * (i + .5);
      box(charcoal, .093, 1.937, s - w / 2, .19, 3.875, .077);
      box(0x515352, .02, .112, s, .142, .225, w);
      k.box(glass, x + .036, 1.999, s, .037, 3.71, w - .04);
      box(0x221f1c, -1.18, 3.38, s, .034, 1.18, .037);
      k.icyl('glow', 0xffd294, x - 1.18, 2.741, s, .161, .176);
      if (a === 198 || a === 210 || a === 158.77) {
        box(0x4a4b4b, -.916, 1.931, s, .064, 3.752, w);
        continue;
      }
      const upholstery = s < 188 ? 0x28646d : 0x9c4348;
      box(upholstery, -1.267, .465, s + .48, .637, .151, .503);
      box(upholstery, -1.273, .729, s + .73, .652, .512, .085);
      k.icyl('satin', 0xe7d7bc, x - 1.18, .731, s - .213, .33, .054);
      k.icyl('satin', charcoal, x - 1.18, .404, s - .213, .061, .632);
      for (const sign of [-1, 1]) box(charcoal, -1.247, .266, s + .48 + sign * .15, .55, .341, .031);
    }
  }
  // Lettering and drum entrance at 5, with a separate street door at 7.
  letters(k, 'N O V O T E L', x + .265, 4.297, hotel, 5.053, .889);
  letters(k, 'G O U R M E T   B A R', x + .195, 3.304, 181.15, 8.594, 1.256, west, null, 400);
  for (const side of [-1, 1]) {
    box(charcoal, .111, 1.355, hotel + side * 1.355, .25, 2.716, .12);
    box(charcoal, .13, 1.36, cafe + side * 1.015, .212, 2.72, .127);
    box(0xdbdad4, .216, 1.21, cafe + side * .182, .065, .941, .039, 'metal');
    k.box(glass, x + .125, 1.372, cafe + side * .491, .046, 2.709, .955);
    box(charcoal, .166, 1.357, cafe + side * .029, .091, 2.69, .043);
  }
  k.icyl('satin', 0x1e2224, x, 2.786, hotel, 1.415, .15);
  k.icyl('glow', 0xffe6bc, x, 2.697, hotel, 1.279, .042);
  k.icyl('metal', 0xa39c89, x, 1.339, hotel, .062, 2.68);
  for (let j = 0; j < 4; j++) {
    const yaw = .663 + j * west, dx = Math.cos(yaw), ds = Math.sin(yaw);
    k.box(glass, x + .633 * dx, 1.34, hotel + .633 * ds, 1.235, 2.653, .022, yaw);
    box(charcoal, 1.25 * dx, 1.35, hotel + 1.25 * ds, .056, 2.677, .056);
  }
  const wine = '#8b1736';
  for (const s of [188, 198]) box(0x97233e, .13, 1.796, s, .24, 3.523, .239);
  box(0x8c1f3a, .098, 3.234, 193, .355, 1.047, 10.1);
  letters(k, 'C O S T A   C O F F E E', x + .29, 3.236, 193, 9.91, .986, west, wine, 800);
  const disc = canvasTexture(384, 384, (g, w, h) => {
    g.fillStyle = wine; g.beginPath(); g.arc(192, 192, 188, 0, Math.PI * 2); g.fill();
    g.strokeStyle = '#fff4d9'; g.lineWidth = 6; g.beginPath(); g.arc(192, 192, 174, 0, Math.PI * 2); g.stroke();
    fitText(g, 'COSTA', w / 2, h * .442, 280, 98, '#fff7df', 800);
    fitText(g, 'C O F F E E', w / 2, h * .658, 216, 43, '#fff7df', 700);
  });
  box(charcoal, .456, 3.279, 188.34, .859, .093, .099);
  k.icyl('satin', 0x72152f, x + .956, 3.276, 188.34, .493, .11, west);
  for (const i of [-1, 1]) k.sign(disc, x + .956, 3.276, 188.34 + i * .058, 1, 1, i < 0 ? 0 : Math.PI, { transparent: true });
}
