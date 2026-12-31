// BUS-01 · London red double-decker (New Routemaster style)
// Lofted body shell, revolved wheels, canvas destination display.
// 11.2 m long, 2.55 m wide, 4.38 m tall. Right-hand drive.
// Spawned by traffic.js on routes with dated evidence.
import * as THREE from 'three';
import {
  revolve, loft, roundedBox, roundedBoxMesh, cleanMesh, tubeAlong, circle, buildGroup, smoothShade,
  translate, BEVEL, toGeometry
} from './procedural-mesh.js';
import { batchFittings, silhouette } from './vehicleKit.js';

// z-up section: [x, zAlongLength, yHeight] -> Three.js [x, yHeight, zAlongLength]
function busSection(z, w, sillY, beltY, roofY) {
  const hw = w / 2, pts = [], n = 20;
  for (let i = 0; i <= n; i++) {
    const u = i / n, t = u <= .5 ? u * 2 : (1 - u) * 2;
    const side = u <= .5 ? 1 : -1;
    let x, y;
    if (t < .15) { const p = t / .15; x = side * hw * (.7 + .28 * p); y = sillY + .02 * p; }
    else if (t < .4) { const p = (t - .15) / .25; x = side * hw * (.98 + .01 * Math.sin(p * Math.PI)); y = sillY + p * (beltY - sillY) * .5; }
    else if (t < .6) { const p = (t - .4) / .2; x = side * hw * (1 - .02 * p); y = beltY + p * (roofY - beltY) * .4; }
    else if (t < .8) { const p = (t - .6) / .2; x = side * hw * (.98 - .16 * p); y = roofY + p * .04; }
    else { const p = (t - .8) / .2; x = side * hw * (.82 - .82 * p * p); y = roofY + .04 * (1 - (2 * p - 1) ** 2) * .4; }
    pts.push([x, z, y]);
  }
  return pts.reverse();
}

function distantBus(L, W, H2) {
  const wheel = new THREE.CylinderGeometry(.44, .44, .24, 14).rotateZ(Math.PI / 2);
  const body = toGeometry(cleanMesh(roundedBoxMesh([-W / 2, -L / 2, .38, W / 2, L / 2, H2], .18, 2)));
  const glassLow = toGeometry(cleanMesh(roundedBoxMesh([-(W / 2 + .012), -L * .45, 1.05, W / 2 + .012, L * .45, 1.9], .06, 1)));
  const glassHigh = toGeometry(cleanMesh(roundedBoxMesh([-(W / 2 + .012), -L * .43, 3.0, W / 2 + .012, L * .43, 3.9], .06, 1)));
  const lens = toGeometry(cleanMesh(roundedBoxMesh([-.18, -.04, -.08, .18, .04, .08], .025, 1)));
  return silhouette([
    [body, 0xc8102e, 0, 0, 0],
    [glassLow, 0x223843, 0, 0, 0],
    [glassHigh, 0x223843, 0, 0, 0],
    ...[-3.2, 3.6].flatMap(z => [-1, 1].map(side => [wheel, 0x151515, side * 1.15, .44, z])),
    ...[-1, 1].flatMap(side => [
      [lens, 0xf5ebca, side * .85, .82, -L / 2],
      [lens, 0xdf3030, side * .85, .82, L / 2]
    ])
  ]);
}

export function buildBus(route = '18', destination = 'Baker Street') {
  const L = 11.2, W = 2.55, H1 = 2.65, H2 = 4.38, hL = L / 2;

  const paint = new THREE.MeshPhysicalMaterial({
    color: 0xc8102e, metalness: .22, roughness: .34, clearcoat: .6, clearcoatRoughness: .2
  });
  const glass = new THREE.MeshPhysicalMaterial({
    color: 0x3a5a6a, metalness: .15, roughness: .08,
    transparent: true, opacity: .5, side: THREE.DoubleSide, depthWrite: false
  });
  const dark = new THREE.MeshStandardMaterial({ color: 0x1c1c1c, roughness: .82 });
  const trim = new THREE.MeshStandardMaterial({ color: 0x252c31, metalness: .4, roughness: .36 });
  const chrome = new THREE.MeshStandardMaterial({ color: 0xb8c0c5, roughness: .28, metalness: .82 });
  const rubber = new THREE.MeshStandardMaterial({ color: 0x171a1c, roughness: .92 });
  const lamp = new THREE.MeshStandardMaterial({ color: 0xe8eadc, emissive: 0xfff6df, emissiveIntensity: .03, roughness: .12 });
  const tail = new THREE.MeshStandardMaterial({ color: 0xa01618, emissive: 0xff1616, emissiveIntensity: .02, roughness: .18 });
  const signals = [
    new THREE.MeshStandardMaterial({ color: 0xf29925, emissive: 0xff7d19, emissiveIntensity: 0 }),
    new THREE.MeshStandardMaterial({ color: 0xf29925, emissive: 0xff7d19, emissiveIntensity: 0 })
  ];
  const instrument = new THREE.MeshStandardMaterial({ color: 0x86bdd5, emissive: 0x58a0e2, emissiveIntensity: 0 });
  const materials = { red: paint, dark, chrome, rubber, glass };

  // Lower & upper deck shells
  const lowerBody = loft([
    busSection(-hL, W * .92, .36, .9, H1 - .08),
    busSection(-hL + .3, W * .98, .32, .88, H1 - .04),
    busSection(-hL + 1.5, W, .30, .86, H1),
    busSection(0, W, .30, .86, H1),
    busSection(hL - 1.5, W, .30, .86, H1),
    busSection(hL - .3, W * .98, .32, .88, H1 - .04),
    busSection(hL, W * .92, .36, .9, H1 - .08),
  ], { closeV: true, capStart: true, capEnd: true });
  smoothShade(lowerBody, 38);

  const upperBody = loft([
    busSection(-hL + .25, W * .94, H1, H1 + .5, H2 - .06),
    busSection(-hL + 1.2, W * .98, H1, H1 + .48, H2),
    busSection(0, W, H1, H1 + .46, H2 + .02),
    busSection(hL - 1.2, W * .98, H1, H1 + .48, H2),
    busSection(hL - .4, W * .94, H1, H1 + .5, H2 - .06),
  ], { closeV: true, capStart: true, capEnd: true });
  smoothShade(upperBody, 38);

  // Window panels, dark ceramic surrounds, rear upper window & recessed wheel arches
  const windowParts = [];
  const darkParts = [];
  const interiorGlow = new THREE.MeshStandardMaterial({
    color: 0xf4ead5, emissive: 0xffe2ad, emissiveIntensity: 0.35, roughness: 0.75
  });
  const glowParts = [];
  const hW = W / 2;
  for (const side of [-1, 1]) {
    // Dark continuous glazing band surrounds (lower & upper deck)
    darkParts.push(roundedBox([side * (hW - .015), -hL + .72, .92, side * (hW + .018), hL - .52, 2.02], BEVEL.hardware, 1));
    darkParts.push(roundedBox([side * (hW - .015), -hL + .88, H1 + .29, side * (hW + .018), hL - .58, H1 + 1.41], BEVEL.hardware, 1));
    // Sculpted dark wheel-well recesses
    for (const wz of [-3.2, 3.6]) {
      darkParts.push(roundedBox([side * (hW - .22), wz - .56, .24, side * (hW + .022), wz + .56, .92], BEVEL.hardware, 1));
    }
    for (let i = 0; i < 6; i++) {
      const z = -hL + 1.2 + i * 1.55;
      windowParts.push(roundedBox([side * (hW - .02), z - .54, .98, side * (hW + .026), z + .54, 1.96], BEVEL.hardware, 1));
    }
    for (let i = 0; i < 6; i++) {
      const z = -hL + 1.35 + i * 1.55;
      windowParts.push(roundedBox([side * (hW - .02), z - .54, H1 + .35, side * (hW + .026), z + .54, H1 + 1.35], BEVEL.hardware, 1));
    }
  }
  // Front lower & upper windscreens + dark gaskets
  darkParts.push(roundedBox([-(hW - .18), -hL - .025, .86, hW - .18, -hL + .02, H1 - .12], BEVEL.hardware, 1));
  windowParts.push(roundedBox([-(hW - .24), -hL - .03, .95, hW - .24, -hL + .03, H1 - .18], BEVEL.hardware, 1));
  darkParts.push(roundedBox([-(hW - .20), -hL + .21, H1 + .26, hW - .20, -hL + .27, H2 - .14], BEVEL.hardware, 1));
  windowParts.push(roundedBox([-(hW - .26), -hL + .20, H1 + .32, hW - .26, -hL + .28, H2 - .45], BEVEL.hardware, 1));
  // Rear upper window, dark surround & lower engine vents
  darkParts.push(roundedBox([-(hW - .24), hL - .38, H1 + .34, hW - .24, hL - .33, H2 - .28], BEVEL.hardware, 1));
  windowParts.push(roundedBox([-(hW - .30), hL - .39, H1 + .40, hW - .30, hL - .32, H2 - .52], BEVEL.hardware, 1));
  darkParts.push(roundedBox([-(hW - .28), hL - .02, .42, hW - .28, hL + .025, 1.15], BEVEL.hardware, 1));
  // Warm interior ceiling lighting strips visible through upper/lower windows
  glowParts.push(roundedBox([-.65, -hL + 1.2, H1 - .14, .65, hL - 1.2, H1 - .08], BEVEL.hardware, 1));
  glowParts.push(roundedBox([-.65, -hL + 1.4, H2 - .18, .65, hL - 1.4, H2 - .12], BEVEL.hardware, 1));

  const chassis = buildGroup({
    red: [lowerBody, upperBody],
    dark: darkParts,
    glass: windowParts,
    glow: glowParts
  }, { ...materials, glow: interiorGlow }, { name: 'Suspended body' });

  // Front & rear destination displays + UK registration plates
  const displayCanvas = document.createElement('canvas');
  displayCanvas.width = 512; displayCanvas.height = 96;
  const ctx = displayCanvas.getContext('2d');
  ctx.fillStyle = '#111'; ctx.fillRect(0, 0, 512, 96);
  ctx.fillStyle = '#ffb43c'; ctx.font = 'bold 42px monospace'; ctx.textAlign = 'center';
  ctx.fillText(`${route}  ${destination.toUpperCase()}`, 256, 60);
  const displayMap = new THREE.CanvasTexture(displayCanvas);
  displayMap.colorSpace = THREE.SRGBColorSpace;
  const displayMat = new THREE.MeshBasicMaterial({ map: displayMap, toneMapped: false });
  const display = new THREE.Mesh(new THREE.PlaneGeometry(1.76, .34), displayMat);
  display.position.set(0, H2 - .30, -hL + .195);
  display.rotation.y = Math.PI;
  const rearDisplay = new THREE.Mesh(new THREE.PlaneGeometry(1.15, .26), displayMat);
  rearDisplay.position.set(0, H2 - .38, hL - .315);
  chassis.add(display, rearDisplay);

  for (const [pz, front] of [[-hL - .03, true], [hL + .03, false]]) {
    const pc = document.createElement('canvas');
    pc.width = 256; pc.height = 64;
    const pg = pc.getContext('2d');
    pg.fillStyle = front ? '#f5f5ee' : '#f1cb2b'; pg.fillRect(0, 0, 256, 64);
    pg.fillStyle = '#18191b'; pg.font = 'bold 34px monospace'; pg.textAlign = 'center';
    pg.fillText(`LTZ 1${route.padEnd(3, '9').slice(0, 3)}`, 128, 44);
    const pt = new THREE.CanvasTexture(pc);
    pt.colorSpace = THREE.SRGBColorSpace;
    const plate = new THREE.Mesh(new THREE.PlaneGeometry(.62, .15), new THREE.MeshBasicMaterial({ map: pt }));
    plate.position.set(0, .48, pz);
    plate.rotation.y = front ? Math.PI : 0;
    chassis.add(plate);
  }

  // Contoured headlights, tail lights, indicators, contoured mirrors, wipers & steering
  const lensGeo = toGeometry(cleanMesh(roundedBoxMesh([-.17, -.02, -.08, .17, .02, .08], .018, 2)));
  const indGeo = toGeometry(cleanMesh(roundedBoxMesh([-.045, -.02, -.08, .045, .02, .08], .012, 2)));
  const mirrorGeo = toGeometry(cleanMesh(roundedBoxMesh([-.06, -.045, -.14, .06, .045, .14], .028, 2)));
  const stalkGeo = toGeometry(cleanMesh(tubeAlong([[0, 0, 0], [.10, -.04, .06]], circle(.014, 6), { cap: true })));
  const wipers = [];
  for (const side of [-1, 1]) {
    const hl = new THREE.Mesh(lensGeo, lamp);
    hl.position.set(side * .86, .78, -hL - .02);
    const tl = new THREE.Mesh(lensGeo, tail);
    tl.position.set(side * .86, .78, hL + .02);
    const ind = new THREE.Mesh(indGeo, signals[side > 0 ? 1 : 0]);
    ind.position.set(side * 1.06, .78, -hL - .02);
    const rearInd = new THREE.Mesh(indGeo, signals[side > 0 ? 1 : 0]);
    rearInd.position.set(side * 1.06, .78, hL + .02);
    const mirror = new THREE.Mesh(mirrorGeo, trim);
    mirror.position.set(side * (hW + .12), 1.95, -hL + .22);
    const stalk = new THREE.Mesh(stalkGeo, trim);
    stalk.position.set(side * hW, 1.90, -hL + .18);
    if (side < 0) stalk.scale.x = -1;
    const wiperPivot = new THREE.Group();
    wiperPivot.position.set(side * .42, .96, -hL - .035);
    const blade = new THREE.Mesh(new THREE.BoxGeometry(.025, .62, .02).translate(0, .31, 0), trim);
    wiperPivot.add(blade);
    wipers.push(blade);
    chassis.add(hl, tl, ind, rearInd, mirror, stalk, wiperPivot);
  }
  const driver = new THREE.Group();
  const seatMat = new THREE.MeshStandardMaterial({ color: 0x262b30, roughness: .9 });
  const skinMat = new THREE.MeshStandardMaterial({ color: 0xbe8560, roughness: .75 });
  const torso = new THREE.Mesh(new THREE.BoxGeometry(.36, .42, .22), seatMat);
  torso.position.set(.62, 1.35, -hL + .85);
  const head = new THREE.Mesh(new THREE.SphereGeometry(.11, 10, 8), skinMat);
  head.position.set(.62, 1.66, -hL + .85);
  driver.add(torso, head);
  chassis.add(driver);

  const steering = new THREE.Mesh(new THREE.TorusGeometry(.19, .02, 8, 20), trim);
  steering.position.set(.62, 1.38, -hL + .55);
  steering.rotation.x = -.6;
  steering.userData.moving = true;
  chassis.add(steering);
  batchFittings(driver);
  batchFittings(chassis);

  // Spinning deep-dish revolved wheel assemblies (rotated around X)
  const bus = new THREE.Group();
  bus.name = `London Bus ${route}`;
  bus.add(chassis);
  const wheels = [], frontWheels = [];
  const tyreGeo = toGeometry(cleanMesh(revolve([
    [.23, -.12], [.42, -.12], [.45, -.09], [.45, .09], [.42, .12], [.23, .12]
  ], 28, { axis: 'x', smooth: 42 })));
  const hubGeo = toGeometry(cleanMesh(revolve([
    [0, -.09], [.235, -.09], [.235, -.05], [.16, -.03], [.16, .06], [.22, .08], [.22, .11], [0, .11]
  ], 20, { axis: 'x', smooth: 38 })));
  for (const wz of [-3.2, 3.6]) {
    for (const side of [-1, 1]) {
      const wheel = new THREE.Group();
      wheel.position.set(side * 1.15, .44, wz);
      wheel.rotation.order = 'YXZ';
      const tyre = new THREE.Mesh(tyreGeo, rubber);
      const hub = new THREE.Mesh(hubGeo, chrome);
      if (side < 0) hub.scale.x = -1;
      wheel.add(tyre, hub);
      bus.add(wheel);
      wheels.push(wheel);
      if (wz < 0) frontWheels.push(wheel);
    }
  }

  const spray = new THREE.Group();
  const mist = new THREE.MeshBasicMaterial({ color: 0xc2c9cc, transparent: true, depthWrite: false });
  const droplet = new THREE.SphereGeometry(1, 5, 4);
  for (const side of [-1, 1]) for (let n = 0; n < 14; n++) {
    const p = new THREE.Mesh(droplet, mist);
    p.position.set(side * (1.16 + .12 * Math.sin(n * 1.7)), .16 + .12 * Math.cos(n * 3), 3.9 + n * .07);
    p.scale.set(.045, .042, .14);
    spray.add(p);
  }
  batchFittings(spray);
  spray.visible = false;
  bus.add(spray);

  const lod = new THREE.LOD();
  lod.name = bus.name;
  lod.addLevel(bus, 0);
  lod.addLevel(distantBus(L, W, H2), 46, .15);
  lod.addLevel(new THREE.Group(), 196, .12);
  lod.userData = {
    bodyLength: L, track: 2.3, paint, lamp, tail, glass, signals, wipers,
    driver, hood: chassis, steering, instrument, spray, mist, wheels, frontWheels
  };
  return lod;
}
