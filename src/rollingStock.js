import { passengerGroup } from './railPassengers.js';
import { moquette, rubber } from './railFinishes.js';
import { carriageAdStripTexture } from './tubeAds.js';
import * as THREE from 'three';
import { InteriorKit, canvasTexture, fitText } from './interiorKit.js';
import {
  DOORS, DOOR_HALF, WALLS, HALF_CAR, PITCH, service, carOffset,
  WEMBLEY_INDEX, FINCHLEY, BAKER_INDEX, BOND_INDEX, GREEN_PARK_INDEX,
  WESTMINSTER_INDEX, WATERLOO_INDEX, SOUTHWARK_INDEX, LONDON_BRIDGE_INDEX, CANADA_WATER_INDEX,
  CANARY_WHARF_INDEX, NORTH_GREENWICH_INDEX
} from './railPlan.js';

// Continuous hollow roof section. Modern S8 shoulders roll into the bodyside
// lower than the shallow 1996 eaves. Roof carries AC plant and cable troughs.
function roof(width, height, radius) {
  const shape = new THREE.Shape();
  const x = width / 2 - radius, y = height - radius;
  shape.moveTo(-width / 2, y);
  shape.absarc(-x, y, radius, Math.PI, Math.PI / 2, true);
  shape.lineTo(x, height);
  shape.absarc(x, y, radius, Math.PI / 2, 0, true);
  shape.lineTo(width / 2 - .055, y);
  shape.absarc(x, y, radius - .055, 0, Math.PI / 2, false);
  shape.lineTo(-x, height - .055);
  shape.absarc(-x, y, radius - .055, Math.PI / 2, Math.PI, false);
  shape.closePath();
  const geometry = new THREE.ExtrudeGeometry(shape, { depth: 2 * HALF_CAR, bevelEnabled: false, curveSegments: 12 });
  geometry.translate(0, 0, -HALF_CAR);
  return geometry;
}

const INTERCHANGE_DOTS = new Map([
  [WEMBLEY_INDEX, ['#9b0058']],
  [FINCHLEY, ['#9b0058']],
  [BAKER_INDEX, ['#9b0058', '#894e24', '#ffd329']],
  [BOND_INDEX, ['#dc241f']],
  [GREEN_PARK_INDEX, ['#003688', '#0098d4']],
  [WESTMINSTER_INDEX, ['#ffd329', '#00782a']],
  [WATERLOO_INDEX, ['#894e24', '#1a1a1a', '#76d0bd']],
  [LONDON_BRIDGE_INDEX, ['#1a1a1a']],
  [CANADA_WATER_INDEX, ['#ee7c0e']],
  [CANARY_WHARF_INDEX, ['#00a4a7']],
  [NORTH_GREENWICH_INDEX, ['#1246a6']]
]);

// Route map strip above windows with per-station tell-tale LEDs.
function routeMap(met) {
  const stops = service(met);
  if (met) {
    return canvasTexture(1536, 178, (g, w, h) => {
      g.fillStyle = '#fffcf6'; g.fillRect(0, 0, w, h);
      g.fillStyle = '#9b0058'; g.fillRect(0, 0, w, 64);
      fitText(g, 'Metropolitan   /   S8 Stock', 32, 33, w - 64, 42, 'white', 800, 'left');
      g.fillRect(90, 95, w - 180, 10);
      stops.forEach((name, i) => {
        const x = 90 + (w - 180) * i / (stops.length - 1);
        g.beginPath(); g.arc(x, 100, 12, 0, Math.PI * 2); g.fillStyle = 'white'; g.fill();
        g.lineWidth = 5; g.strokeStyle = '#202e47'; g.stroke();
        fitText(g, name, x, 144, 240, 26, '#16263d', 700);
      });
    });
  }
  // Full 20-station Wembley Park ↔ North Greenwich Jubilee car-line diagram
  // with staggered station labels and TfL interchange colour dots.
  return canvasTexture(2048, 256, (g, w, h) => {
    g.fillStyle = '#fffcf6'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#7b858f'; g.fillRect(0, 0, w, 58);
    fitText(g, 'Jubilee   /   1996 Stock   ·   Wembley Park ↔ North Greenwich', 28, 30, w - 56, 34, 'white', 800, 'left');
    const lineY = 152;
    g.fillStyle = '#7b858f';
    g.fillRect(62, lineY - 5, w - 124, 10);
    stops.forEach((name, i) => {
      const x = 62 + (w - 124) * i / (stops.length - 1);
      const dots = INTERCHANGE_DOTS.get(i);
      const above = i % 2 === 0;
      g.beginPath(); g.arc(x, lineY, dots ? 10 : 7, 0, Math.PI * 2);
      g.fillStyle = 'white'; g.fill();
      g.lineWidth = dots ? 4 : 3; g.strokeStyle = '#182840'; g.stroke();
      const labelY = above ? 106 : 206;
      g.strokeStyle = '#aab3bc'; g.lineWidth = 2;
      g.beginPath(); g.moveTo(x, lineY + (above ? -11 : 11)); g.lineTo(x, labelY + (above ? 14 : -14)); g.stroke();
      fitText(g, name, x, labelY, 178, 21, '#16263d', dots ? 800 : 600);
      if (dots) {
        dots.forEach((col, j) => {
          const dx = x + (j - (dots.length - 1) / 2) * 14;
          g.beginPath(); g.arc(dx, above ? 80 : 232, 5, 0, Math.PI * 2);
          g.fillStyle = col; g.fill();
        });
      }
    });
  });
}

// Four moving groups per consist, one for each side and slide direction.
// Modern plug doors: leaf slides outside the jamb, rubber seal, wider aperture.
function slidingDoors(car, count, half, glass) {
  const doors = [];
  for (const side of [-1, 1]) {
    const leaves = [];
    for (const dir of [-1, 1]) {
      const k = new InteriorKit();
      for (let i = 0; i < count; i++) for (const centre of DOORS) {
        const s = carOffset(i, count) + centre - dir * .36;
        const x = side * (half + .024);
        // Outer door leaf (stainless, wider plug) + rubber seal line.
        k.ibox('gloss', 0xc91429, x, 1.31, s, .045, .94, .084);
        k.ibox('gloss', 0xc91429, x, .43, s, .045, .82, .72);
        k.ibox('gloss', 0xc91429, x, 1.86, s, .045, .16, .72);
        k.ibox('matte', 0x181919, x, .01, s, .05, .02, .72);
        k.box(glass, x, 1.31, s, .016, .94, .552);
        // Rubber perimeter seal around the aperture.
        k.ibox('matte', 0x0b0b0b, x, 1.31, s + .282, .017, .95, .028);
        k.ibox('matte', 0x0b0b0b, x, 1.31, s - .282, .017, .95, .028);
        k.ibox('matte', 0x0b0b0b, x, 2.24, s, .017, .03, .62);
        k.ibox('matte', 0x0b0b0b, x, .39, s, .017, .03, .62);
        for (const edge of [-1, 1]) {
          k.ibox('matte', 0x241e24, x, 1.31, s + edge * .272, .049, .95, .032);
          k.ibox('matte', 0x241e24, x, 1.31 + edge * .46, s, .049, .032, .55);
        }
        // Recessed call button, card recess, open/close icons and kick guard.
        for (const face of [-1, 1]) {
          k.icyl('matte', 0x152139, x + face * .024, .77, s + dir * .24, .054, .012, 0, 0, Math.PI / 2);
          k.icyl('glow', 0xffd75a, x + face * .032, .77, s + dir * .24, .035, .01, 0, 0, Math.PI / 2);
        }
        k.ibox('metal', 0x96a1a8, x, .105, s, .052, .11, .68);
        k.ibox('matte', 0x241e24, x, .97, s + dir * .352, .051, 1.94, .016);
        // Door open / close indicator LEDs above the aperture, on both faces.
        for (const face of [-1, 1]) {
          k.icyl('glow', 0x22c55e, x + face * .032, 1.92, s + dir * .2, .03, .03, 0, 0, Math.PI / 2);
          k.icyl('glow', 0xef4444, x + face * .032, 1.92, s + dir * .2 + .09, .03, .03, 0, 0, Math.PI / 2);
        }
      }
      const mesh = k.flush();
      car.add(mesh);
      leaves.push({ mesh, dir, baseZ: 0 });
    }
    doors.push({ side, leaves });
  }
  return doors;
}

// Ceiling, walls, seats, poles and interior fittings shared by every module.
function moduleFittings(k, width, height, met, fabric, covingAds, strip) {
  const shell = 0xe7e9e9, navy = 0x20385a;
  // --- Ceiling: LED panel strips, inspection seams, AC grilles, CCTV domes ---
  for (let n = -9; n <= 9; n++) {
    k.ibox('satin', 0x9ea5ae, 0, height - .06, n, .92, .012, .014);
    for (const side of [-1, 1]) {
      k.ibox('satin', 0x858c90, side * .57, height - .069, n, .245, .023, .94);
      if (!met) for (let j = 0; j < 3; j++)
        k.ibox('matte', 0x667077, side * (.21 + j * .04), height - .067, n, .021, .018, .86);
    }
    // LED ceiling light panel (emissive, warmer than old fluorescent).
    if (n % 3 === 0) {
      k.ibox('glow', 0xfff3e0, 0, height - .085, n, .62, .02, .55);
      k.ibox('satin', 0xb9c0c6, 0, height - .065, n, .7, .012, .7);
    }
  }
  // Roof-mounted AC package (modern S8 / 2009 Stock carry plant up top).
  for (const side of [-1, 1]) {
    for (let n = -6; n <= 6; n += 4) {
      const x = side * (width / 2 - .42);
      k.ibox('satin', 0x7d848a, x, height + .34, n, .78, .3, .72);
      k.ibox('matte', 0x4b5258, x, height + .62, n, .78, .05, .72);
      k.ibox('matte', 0x3a4046, x, height + .66, n, .78, .04, .7);
      // Grille slats on the AC face.
      for (let g = 0; g < 5; g++) k.ibox('matte', 0x2c3238, x, height + .35, n + (g - 2) * .14, .76, .01, .06);
    }
  }
  // CCTV dome cameras on ceiling corners.
  for (const side of [-1, 1]) for (let n of [-7, 7]) {
    k.icyl('matte', 0x1a1f26, side * (width / 2 - .24), height - .14, n, .055, .032, 0, 0, Math.PI * 2);
    k.ibox('gloss', 0x0d1117, side * (width / 2 - .24), height - .165, n, .028, .028, .028);
  }
  // --- Walls: grab rails, seat frames, kick plates ---
  for (const side of [-1, 1]) {
    for (const [a, b] of WALLS) {
      const x = side * width / 2, z = (a + b) / 2;
      k.ibox('satin', 0x124079, x, .87, z, .086, .07, b - a);
      k.ibox('metal', 0x9da2a4, x, .195, z, .086, .026, b - a);
      for (const edge of [a + .024, b - .024]) {
        k.ibox('matte', 0x202429, x, .91, edge, .09, 1.65, .018);
      }
      if (b - a > 2 && (!met || Math.abs(z) < 2)) {
        const count = Math.floor((b - a - .25) / .46), pitch = (b - a - .25) / count;
        for (let i = 0; i < count; i++) {
          const ss = z + (i - (count - 1) / 2) * pitch;
          k.icyl('fabric', i === 0 ? 0x407bbc : 0x21395f, x - side * .60, .475, ss, .061, pitch - .016, Math.PI / 2);
          k.ibox('fabric', 0x142440, x - side * .59, .387, ss, .06, .025, pitch - .015);
        }
      }
      // Vertical grab pole by each door aperture.
      k.irod('metal', 0x969da4, x, 1.02, a + .25, x, 1.95, a + .25, .022);
      k.irod('metal', 0x969da4, x, 1.02, b - .25, x, 1.95, b - .25, .022);
    }
    for (const s of DOORS) {
      k.ibox('satin', 0xedcd4f, side * (width / 2 - .31), .004, s, .02, .008, 1.34);
      for (const n of [-1, 1]) k.ibox('metal', 0x777e81, side * (width / 2 - .1 + n * .03), .017, s, .017, .007, 1.42);
      k.ibox('matte', 0x32363b, side * (width / 2 - .48), .002, s, .32, .004, 1.26);
      // Destination LED blind above each door aperture.
      k.ibox('matte', 0x0a0a0a, side * (width / 2 - .18), 2.02, s, .28, .14, DOOR_HALF * 1.9);
    }
    k.ibox('metal', 0x5e676a, side * .52, height + .04, 0, .14, .08, 18.3);
    for (const s of [-7, 0, 7]) k.ibox('satin', 0x818a93, side * .26, height + .094, s, .42, .18, 1.23);
    // Horizontal grab rail along each side wall at standing height.
    k.irod('metal', 0x969da4, side * (width / 2 - .34), 1.62, -8.6, side * (width / 2 - .34), 1.62, 8.6, .018);
  }
  // --- Seating ---
  // Priority seats (blue, by doors) and standard transverse bench seats.
  for (const side of [-1, 1]) {
    for (const [a, b] of WALLS) {
      const len = b - a, mid = (a + b) / 2;
      k.ibox('satin', navy, x(side), .46, mid, .08, .92, len);
      k.ibox('satin', shell, x(side), .965, mid, .08, .09, len);
      for (const s of [a + .075, b - .075]) k.ibox('satin', shell, x(side), 1.36, s, .08, .70, .15);
      k.box(0x7fbed0, x(side), 1.36, mid, .04, .7, len - .3);
      for (const y of [1.01, 1.71]) k.ibox('matte', 0x202731, x(side), y, mid, .092, .045, len - .27);
      for (const z of [a + .15, b - .15, mid]) k.ibox('matte', 0x202731, x(side), 1.36, z, .092, .71, .043);
      k.ibox('metal', 0xabb7bb, side * (width / 2 - .094), .98, mid, .06, .02, len - .28);
      k.ibox('metal', 0x788087, x(side), .06, mid, .094, .1, len);
      if (met) k.ibox('satin', shell, x(side), 1.98, mid, .08, .54, len);
      k.ibox('satin', met ? 0x9b0058 : 0x7b858f, side * (width / 2 - .085), 1.66, mid, .015, .07, len);
      // Car-card ad strips & Poems on the Underground above windows.
      if (len > 2.4) {
        const adTex = covingAds[(side > 0 ? 0 : 1) ^ (mid > 0 ? 1 : 0)];
        const adX = side * (width / 2 - (met ? .09 : .17));
        const adY = met ? 2.02 : 1.88;
        const adLen = met ? len - .98 : len - .44;
        k.sign(adTex, adX, adY, mid, adLen, .23, -side * Math.PI / 2,
          met ? {} : { rx: .44 });
      }
      // Priority seating by doors + standard bench along the wall.
      if (met && Math.abs(mid) > 4 && Math.abs(mid) < 7) {
        // Paired transverse seats facing each other on both sides of the aisle.
        for (const dir of [-1, 1]) for (const dx of [.65, 1.1]) {
          const s = mid + .81 * dir;
          const priority = Math.abs(mid) > 5.5;
          k.ibox('matte', priority ? 0x1e40af : navy, side * dx, .23, s, .37, .46, .39);
          k.box(fabric, side * dx, .49, s, .43, .105, .48);
          k.box(fabric, side * dx, .82, s + dir * .24, .43, .66, .095);
          k.ibox('satin', 0x9b0058, side * dx, 1.14, s + dir * .24, .43, .045, .11);
          if (priority) k.ibox('glow', 0x22c55e, side * dx, .22, s, .38, .02, .4);
        }
      } else {
        const perch = !met && len < 2, n = Math.floor((len - .25) / .46), pitch = (len - .25) / n;
        const seatX = side * (width / 2 - (perch ? .23 : .36));
        k.ibox('satin', navy, seatX, .215, mid, perch ? .21 : .48, .43, len - .22);
        for (let j = 0; j < n; j++) {
          const s = mid + (j - (n - 1) / 2) * pitch;
          k.box(fabric, seatX, perch ? .65 : .48, s, perch ? .26 : .53, perch ? .44 : .12, pitch - .012);
          k.box(fabric, side * (width / 2 - .155), .75, s, .125, .51, pitch - .015);
          if (!perch && j > 0) k.irod('metal', 0xadb4b5, seatX - side * .21, .65, s - pitch / 2, seatX + side * .17, .65, s - pitch / 2, .017);
        }
      }
      for (const s of [a + .12, b - .12]) k.icyl('gloss', 0x9b0058, side * (width / 2 - .54), .99, s, .022, 1.98);
    }
    for (const s of DOORS) {
      k.ibox('satin', 0xe8c458, side * (width / 2 - .14), .008, s, .25, .016, DOOR_HALF * 2);
      if (met) k.ibox('satin', shell, x(side), 2.095, s, .08, .31, DOOR_HALF * 2);
      else k.ibox('satin', shell, side * (width / 2 - .105), 1.96, s, .08, .04, DOOR_HALF * 2);
      if (met) k.sign(strip, side * (width / 2 - .09), 2.09, s, 2.25, .25, -side * Math.PI / 2);
    }
    k.irod('gloss', 0x9b0058, side * (width / 2 - .54), 1.98, -9.6, side * (width / 2 - .54), 1.98, 9.6, .024);
    for (let s = -9; s < 10; s += 1.5) {
      k.irod('metal', 0x969da4, side * (width / 2 - .54), 1.98, s, side * (width / 2 - .54), height - .06, s, .014);
      k.iring('gloss', 0x9b0058, side * (width / 2 - .54), 1.9, s, .074, 1, 0, Math.PI / 2);
    }
    for (let s = -8; s <= 8; s += 2) {
      k.ibox('glow', met ? 0xecfaff : 0xfff3d9, side * .57, height - .073, s, .17, .036, 1.85);
      if (met) for (let j = 0; j < 4; j++) k.ibox('matte', 0x7d8891, side * (.14 + j * .06), height - .063, s, .034, .016, 1.9);
    }
  }
  // Central aisle high-traffic wear runner + non-slip contrast strip.
  k.ibox('matte', 0x383c41, 0, .002, 0, .58, .003, 17.4);
  k.ibox('matte', 0x141414, 0, .003, 0, .62, .002, 17.6);
  // Standing-area grab poles at aisle centre.
  for (let s = -7; s <= 7; s += 3.5) {
    k.irod('metal', 0x969da4, 0, .92, s, 0, 1.98, s, .026);
    k.irod('metal', 0x969da4, .24, 1.45, s, .24, 1.45, s + .34, .016);
  }
  function x(side) { return side * width / 2; }
}

// End walls: cabs with destination displays and gangway connectors.
function endWall(k, dir, cab, met, width, height, radius, display, lamps) {
  const s = dir * (HALF_CAR - .06);
  const lintel = met ? 2.12 : 1.7;
  const shell = 0xe7e9e9;
  for (const side of [-1, 1]) k.ibox('satin', cab ? 0xbe1a28 : shell, side * (width / 2 + .52) / 2, lintel / 2, s, width - 1.04, lintel, .12);
  k.ibox('satin', cab ? 0xbe1a28 : shell, 0, (lintel + height - .055) / 2, s, width - 2 * radius, height - lintel - .055, .12);
  if (!met || cab) {
    k.ibox('satin', cab ? 0xb42529 : 0x63707b, 0, lintel / 2, s, 1.04, lintel, .12);
    k.ibox('gloss', 0x182938, 0, 1.3, s - dir * .068, .66, .69, .018);
    k.ibox('metal', 0xbfc4c8, .35, .92, s - dir * .09, .057, .29, .05);
    if (cab) {
      k.ibox('gloss', 0x172734, 0, 1.41, s + dir * .07, width - .4, .77, .03);
      k.sign(display, 0, height - .18, s + dir * .08, 1.75, .194, dir > 0 ? Math.PI : 0);
      for (const x of [-.85, .85]) {
        k.ibox('matte', 0x151e2a, x, .53, s + dir * .067, .41, .29, .05);
        k.box(lamps[dir > 0 ? 1 : 0], x, .53, s + dir * .1, .28, .155, .018);
      }
    }
  } else {
    // Gangway concertina connector between S8 cars (walk-through).
    k.ibox('matte', 0x141414, 0, (height - .1) / 2, s, width - 1.4, height - .2, .22);
    k.ibox('rubber', 0x0b0b0b, 0, height - .14, s, width - 1.2, .1, .18);
    for (let g = -6; g <= 6; g += 1.5) {
      k.ibox('satin', 0x5a626a, g * .18, height - .14, s, .14, .06, .14);
    }
  }
}

export function buildCar(met) {
  const width = met ? 2.92 : 2.63, half = width / 2, height = met ? 2.48 : 2.2;
  const radius = met ? .23 : .49, rail = met ? 0x9b0058 : 0xe9b52a;
  const count = met ? 8 : 7, car = new THREE.Group();
  car.name = met ? 'Metropolitan S8' : 'Jubilee 1996';
  car.userData = { width, count, gangway: met, transverse: met };
  const kit = new InteriorKit(), shell = 0xe7e9e9, navy = 0x20385a;
  const glass = new THREE.MeshStandardMaterial({ color: 0x7fbed0, roughness: .08, metalness: .02, transparent: true, opacity: .22, depthWrite: false });
  const roofMesh = new THREE.Mesh(roof(width, height, radius), new THREE.MeshStandardMaterial({ color: shell, roughness: .7 }));
  const doors = slidingDoors(car, count, half, glass);
  const strip = routeMap(met);
  const covingAds = [carriageAdStripTexture(0), carriageAdStripTexture(1)];
  const length = 2 * HALF_CAR;
  const fabric = moquette(met);
  // One shared passenger information display per consist end.
  const display = canvasTexture(640, 72, () => {});
  function setMessage(text) {
    if (display.name === text) return;
    display.name = text;
    const g = display.image.getContext('2d');
    g.fillStyle = '#141717';
    g.fillRect(0, 0, 640, 72);
    fitText(g, text, 320, 38, 612, 48, '#ffb43c');
    display.needsUpdate = true;
  }
  for (const dir of [-1, 1]) {
    const y = height - .17;
    kit.ibox('matte', 0x25292e, 0, y, dir * 6.6, 1.34, .19, .12);
    kit.sign(display, 0, y, dir * 6.535, 1.28, .144, dir > 0 ? 0 : Math.PI);
  }
  // Interior destination blind above doors: updated per-stop by train.js.
  const blindEl = document.createElement('canvas');
  blindEl.width = 512;
  blindEl.height = 128;
  const blindCtx = blindEl.getContext('2d');
  const blind = new THREE.CanvasTexture(blindEl);
  blind.colorSpace = THREE.SRGBColorSpace;
  blind.anisotropy = 4;
  blind.minFilter = THREE.LinearFilter;
  blind.magFilter = THREE.LinearFilter;
  const blindMat = new THREE.MeshBasicMaterial({ map: blind, transparent: true });
  function setBlind(text) {
    const g = blindCtx;
    g.fillStyle = '#0a0a0a';
    g.fillRect(0, 0, blindEl.width, blindEl.height);
    g.fillStyle = '#ff9d00';
    g.fillRect(0, 0, blindEl.width, 6);
    g.fillRect(0, blindEl.height - 6, blindEl.width, 6);
    fitText(g, text, blindEl.width / 2, blindEl.height / 2, blindEl.width - 40, 40, '#ff9d00', 900, 'center');
    blind.needsUpdate = true;
  }
  // Blind meshes mounted above each door aperture (both sides).
  const blindMeshes = [];
  for (const side of [-1, 1]) {
    for (let i = 0; i < count; i++) for (const centre of DOORS) {
      const s = carOffset(i, count) + centre;
      const mesh = new THREE.Mesh(new THREE.PlaneGeometry(.26, .12), blindMat);
      mesh.position.set(side * (half - .02), 2.04, s);
      mesh.rotation.y = side * Math.PI / 2;
      car.add(mesh);
      blindMeshes.push(mesh);
    }
  }
  kit.box(rubber(), 0, -.055, 0, width, .11, length);
  kit.ibox('matte', 0x282e34, 0, -.38, 0, width - .42, .54, length - .2);
  const wheels = new THREE.Group();
  let axles = new InteriorKit();
  for (const s of [-7, 7]) {
    kit.ibox('metal', 0x373f44, 0, -.55, s, 1.93, .18, 2.52);
    for (const dir of [-1, 1]) {
      const axle = s + dir * .94;
      for (const side of [-1, 1]) {
        axles.icyl('metal', 0x464d53, side * .72, 0, 0, .31, .15, 0, 0, Math.PI / 2);
        axles.icyl('metal', 0x869098, side * .808, 0, 0, .18, .04, 0, 0, Math.PI / 2);
        axles.ibox('metal', 0x333f49, side * .834, 0, 0, .018, .32, .045);
        for (let band = 0; band < 4; band++) kit.ibox('metal', 0x282f32, side * .96, -.41 - band * .067, axle, .21, .045, .27);
      }
      const pair = axles.flush();
      pair.position.set(0, -.62, -axle);
      wheels.add(pair);
      axles = new InteriorKit();
    }
  }
  moduleFittings(kit, width, height, met, fabric, covingAds, strip);

  function endWallFn(k, dir, cab) { endWall(k, dir, cab, met, width, height, radius, display, lamps); }
  const module = kit.flush();
  module.add(roofMesh, wheels);
  const marker = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const bars = new InteriorKit();
  for (const side of [-1, 1]) for (const s of DOORS)
    bars.box(marker, side * (half - .048), met ? 1.962 : 1.923, s, .16, .03, .45);
  module.add(bars.flush());
  const lamps = [0, 1].map(() => new THREE.MeshBasicMaterial());
  const rims = [];

  const links = new InteriorKit();
  for (let i = 0; i < count; i++) {
    const offset = carOffset(i, count);
    const body = module.clone();
    body.name = 'Car ' + (i + 1);
    body.position.z = -offset;
    car.add(body);
    rims.push(...body.children[module.children.indexOf(wheels)].children);
    if (i === 0 || i === count - 1) {
      const cabKit = new InteriorKit();
      endWallFn(cabKit, i === 0 ? -1 : 1, true);
      body.add(cabKit.flush());
    }
    if (i < count - 1) links.ibox('metal', 0x555c60, 0, -.35, offset + PITCH / 2, .27, .25, .6);
    if (met && i < count - 1) {
      const s = offset + PITCH / 2;
      links.ibox('matte', 0x44484a, 0, -.04, s, 1.15, .08, .6);
      links.ibox('matte', 0x494e54, 0, 2.18, s, 1.15, .08, .6);
      for (const side of [-1, 1]) for (let j = 0; j < 10; j++) {
        links.ibox('matte', j % 2 ? 0x30363c : 0x646a71, side * .56, 1.09, s - .27 + j * .06, .08, 2.18, .06);
      }
    }
    if (!met) for (const dir of [-1, 1]) {
      if ((i === 0 && dir < 0) || (i === count - 1 && dir > 0)) continue;
      const end = new InteriorKit();
      endWallFn(end, dir, false);
      body.add(end.flush());
    }
  }
  car.add(links.flush());
  const lamp = new THREE.PointLight(0xfff5e1, 4, 9, 2);
  lamp.position.set(0, 1.97, -2.5);
  car.add(lamp);
  const passengers = passengerGroup(car, car);
  const clear = new THREE.Color(0x84b0c1), tunnel = new THREE.Color(0x283844);
  function animate({ camera, time, s, back, velocity, accel, shade, closing, open, matchDay, local }) {
    car.rotation.z = .004 * velocity * Math.sin(.28 * s);
    car.position.y = velocity * (.006 * Math.sin(.75 * s) + .0018 * Math.sin(2.4 * s));
    for (const axle of rims) axle.rotation.x = -s / .31;
    const pulse = .5 + .5 * Math.cos((s + local) * 2 * Math.PI / (met ? 8 : 9));
    glass.color.copy(clear).lerp(tunnel, shade);
    glass.opacity = .17 + .17 * shade;
    glass.emissive.setHex(0xb5d0e6);
    glass.emissiveIntensity = shade * (.02 + .13 * pulse);
    lamp.intensity = 3.7 + shade * (1.6 + pulse * .5);
    marker.color.setHex(closing ? 0xff6419 : open > .05 ? 0x4bd490 : 0x252229)
      .multiplyScalar(closing ? 1.55 + .9 * Math.sin(time * 21) : 1);
    lamps[back ? 0 : 1].color.setHex(0xfaf1d9).multiplyScalar(2.8);
    lamps[back ? 1 : 0].color.setHex(0xff291c);
    passengers.update(camera, time, matchDay, .06 * accel + .015 * velocity * Math.cos(s * .25), 0);
  }
  return { car, doors, lamp, setMessage, setBlind, blindMeshes, blind, animate };
}
