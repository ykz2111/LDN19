import * as THREE from 'three';
import { SURVEY, terrainY, minFootprintY } from './coords.js';
import { metricBoxes } from './surfaceBoxes.js';

function pushBox(list, x, y0, s, w, h, d, ry = 0, color = 0xffffff) {
  const m = new THREE.Matrix4();
  if (ry) m.makeRotationY(ry);
  m.scale(new THREE.Vector3(w, h, d));
  m.setPosition(x, y0 + h * 0.5, -s);
  list.push([m, new THREE.Color(color)]);
}

function addBatch(group, geo, mat, entries, cast = true, receive = true, metric = false) {
  if (!entries.length) return;
  if (metric) {
    const m = metricBoxes(geo, mat, entries);
    m.castShadow = cast;
    m.receiveShadow = receive;
    group.add(m);
    return;
  }
  const mesh = new THREE.InstancedMesh(geo, mat, entries.length);
  entries.forEach(([m], i) => mesh.setMatrixAt(i, m));
  mesh.instanceMatrix.needsUpdate = true;
  mesh.castShadow = cast;
  mesh.receiveShadow = receive;
  group.add(mesh);
}

// Landmark West Precinct architecture & plazas:
//  - OVO Arena Wembley (1934 Owen Williams Art Deco Grade II hall + stepped fin roof + plaza colonnade)
//  - Arena Square & Square of Fame (linking Spanish Steps at x=77.24 westward past Civic Centre to Arena)
//  - Hilton London Wembley (10-storey bronze terracotta & glazed tower at Lakeside Way)
//  - White Horse Bridge (curved steel tubular arch crossing Chiltern tracks SW of Stadium)
export function addWestPrecinct({ root, textures, registerNight }) {
  const group = new THREE.Group();
  group.name = 'westPrecinct';
  const unitBox = new THREE.BoxGeometry(1, 1, 1);
  const mats = textures.materials;

  const limestoneMat = mats['render-ivory'];
  const buffBrickMat = mats['brick-buff'];
  const terracottaMat = new THREE.MeshStandardMaterial({
    color: 0x7b5643, roughness: 0.68, metalness: 0.08
  });
  const glassMat = mats.glass;
  const darkMetalMat = mats['metal-dark'];
  const brightMetalMat = mats['metal-bright'];
  const graniteMat = mats.granite;
  const copperMat = new THREE.MeshStandardMaterial({ color: 0x8d7258, roughness: 0.45, metalness: 0.65 });
  const neonMat = new THREE.MeshStandardMaterial({
    color: 0xd93829, emissive: 0xff3b2f, emissiveIntensity: 0.35, roughness: 0.35
  });

  const stoneM = [], buffM = [], terraM = [], glassM = [], darkM = [], brightM = [], granM = [];

  // ------------------------------------------------ 1. Arena Square & Square of Fame (s = 532..608, x = 76..268)
  // Bridges Spanish Steps arrival (x = 77.24, s = 604) cleanly west to OVO Arena & Hilton forecourt.
  const plazaTiles = [
    [130, 588, 108, 44],   // East Arena Square meeting Spanish Steps & Engineers Way
    [224, 560, 88, 70],    // Square of Fame foreground in front of OVO Arena south entrance
    [275, 585, 52, 46]     // Hilton / Lakeside Way forecourt apron
  ];
  for (const [px, ps, pw, pd] of plazaTiles) {
    const floorY = terrainY(px, ps);
    const botY = floorY - 0.8;
    pushBox(granM, px, botY, ps, pw, floorY - botY, pd);
  }
  // Square of Fame circular bronze plaque amphitheater medallions & granite seating rings
  const fameX = 234, fameS = 562;
  const fameY = terrainY(fameX, fameS);
  const fameDisc = new THREE.Mesh(new THREE.CylinderGeometry(11.5, 11.8, 0.22, 32), graniteMat);
  fameDisc.position.set(fameX, fameY - 0.05, -fameS);
  fameDisc.receiveShadow = true;
  group.add(fameDisc);
  // 12 flush bronze handprint celebrity plaques inlaid around the Square of Fame ring
  const plaqueGeo = new THREE.BoxGeometry(1.15, 0.04, 0.82);
  const plaques = new THREE.InstancedMesh(plaqueGeo, copperMat, 12);
  const dummy = new THREE.Object3D();
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    const rx = fameX + Math.cos(a) * 8.4, rs = fameS + Math.sin(a) * 8.4;
    dummy.position.set(rx, terrainY(rx, rs) + 0.065, -rs);
    dummy.rotation.set(0, -a + Math.PI / 2, 0);
    dummy.updateMatrix();
    plaques.setMatrixAt(i, dummy.matrix);
  }
  plaques.instanceMatrix.setUsage(THREE.StaticDrawUsage);
  plaques.receiveShadow = true;
  group.add(plaques);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const px = fameX + Math.cos(a) * 14.5;
    const ps = fameS + Math.sin(a) * 14.5;
    const py = terrainY(px, ps);
    pushBox(stoneM, px, py - 0.2, ps, 3.2, 0.65, 1.1, -a);
  }
  // Illuminated event wayfinding monoliths & brushed-steel loggia stanchions
  // flanking Arena Square clear of the central walking axes and foyer door.
  const totemGlows = [];
  for (const tx of [206, 264]) {
    const ts = 543.5, ty = terrainY(tx, ts);
    pushBox(darkM, tx, ty - 0.1, ts, 1.25, 3.6, 0.42);
    const panelGlow = new THREE.Mesh(
      new THREE.BoxGeometry(1.02, 2.35, 0.46),
      new THREE.MeshStandardMaterial({ color: 0x1b3248, emissive: 0x3b84c4, emissiveIntensity: 0.45, roughness: 0.3 })
    );
    panelGlow.position.set(tx, ty + 1.92, -ts);
    group.add(panelGlow);
    totemGlows.push(panelGlow);
  }
  for (const sx of [-16, -12, -8, 12, 16, 20]) {
    const qx = SURVEY.ovoArena.x + sx, qs = 537.1, qy = terrainY(qx, qs);
    pushBox(brightM, qx, qy, qs, 0.09, 0.96, 0.09);
  }

  // ------------------------------------------------ 2. OVO Arena Wembley (SURVEY.ovoArena = 238.1, 535.2)
  // Front portico sits at s = 532, deep hall extends north to s = 446 (86 m D x 74 m W x 23 m H).
  const arenaX = SURVEY.ovoArena.x;
  const arenaCenterS = 490;
  const arenaBase = minFootprintY([
    [arenaX - 38, 446], [arenaX + 38, 446], [arenaX + 38, 534], [arenaX - 38, 534]
  ], 0.9);
  const arenaRoofBase = terrainY(arenaX, arenaCenterS);

  // Main Portland-limestone & buff brick concert hall volume
  pushBox(buffM, arenaX, arenaBase, arenaCenterS, 72, (arenaRoofBase + 19.5) - arenaBase, 84);
  // 8 monumental Owen Williams tapered transverse concrete/stone arched roof ribs
  for (let r = 0; r < 8; r++) {
    const rs = 452 + r * 10.6;
    pushBox(stoneM, arenaX, arenaRoofBase + 19.2, rs, 74.2, 3.8, 1.9);
    // Clerestory recessed glazing strips between structural bays
    if (r < 7) {
      pushBox(glassM, arenaX - 36.1, arenaRoofBase + 11.5, rs + 5.3, 0.5, 5.2, 8.2);
      pushBox(glassM, arenaX + 36.1, arenaRoofBase + 11.5, rs + 5.3, 0.5, 5.2, 8.2);
    }
  }
  // Pitched saw-tooth barrel roof deck over the structural trusses
  pushBox(darkM, arenaX, arenaRoofBase + 19.4, arenaCenterS, 68, 2.6, 82);

  // South Art Deco Entrance Loggia & Marquee canopy opening onto Arena Square (s = 532..538)
  const porticoY = terrainY(arenaX, 534);
  pushBox(stoneM, arenaX, arenaBase, 532.5, 58, (porticoY + 14.2) - arenaBase, 6.5);
  pushBox(glassM, arenaX, porticoY + 0.1, 535.6, 42, 7.4, 0.7);
  // 7 fluted vertical limestone fins framing the glazed foyer doors
  for (let i = -3; i <= 3; i++) {
    pushBox(stoneM, arenaX + i * 7.2, arenaBase, 536.2, 1.35, (porticoY + 15.8) - arenaBase, 2.2);
  }
  // Projecting illuminated OVO Arena marquee canopy & crimson letter fascia
  pushBox(darkM, arenaX, porticoY + 6.8, 538.4, 44, 1.15, 5.2);
  const arenaNeon = new THREE.Mesh(new THREE.BoxGeometry(28, 0.45, 0.3), neonMat);
  arenaNeon.position.set(arenaX, porticoY + 7.45, -541.05);
  group.add(arenaNeon);

  // ------------------------------------------------ 3. Hilton London Wembley (SURVEY.hilton = 270.6, 575.2)
  // 10-storey terracotta/bronze hotel overlooking Arena Square & Lakeside Way (x = 279..323, s = 537..571).
  // Clears OVO Arena east/west corridor and sits cleanly north of Raffles House (s >= 583.2).
  const hilX = 301.0;
  const hilS = 554.0;
  const hilBase = minFootprintY([
    [hilX - 23, hilS - 18], [hilX + 23, hilS - 18], [hilX + 23, hilS + 18], [hilX - 23, hilS + 18]
  ], 0.9);
  const hilGround = terrainY(hilX, hilS);
  // Double-height glazed atrium lobby podium opening South onto Lakeside Way
  pushBox(stoneM, hilX, hilBase, hilS, 44, (hilGround + 7.8) - hilBase, 34);
  pushBox(glassM, hilX, hilGround + 0.1, hilS + 17.05, 40, 6.8, 0.35);
  pushBox(glassM, hilX - 22.05, hilGround + 0.1, hilS, 0.35, 6.8, 28);
  // Entrance canopy facing Arena Square (-x) & Lakeside Way (+s)
  pushBox(darkM, hilX - 24.4, hilGround + 4.4, hilS + 6, 4.8, 0.45, 11.5);
  // Upper 8 floors (total 10 storeys -> +34 m): articulated terracotta piers & floor ribbon glazing
  pushBox(terraM, hilX, hilGround + 7.8, hilS, 41, 25.8, 30);
  for (let f = 0; f < 8; f++) {
    const fy = hilGround + 8.6 + f * 3.15;
    pushBox(glassM, hilX, fy, hilS, 41.3, 1.95, 30.3);
  }
  // Vertical terracotta facade fins & setback rooftop penthouses
  for (let fx = -16; fx <= 16; fx += 6.4) {
    pushBox(terraM, hilX + fx, hilGround + 7.8, hilS - 15.15, 0.9, 26.2, 0.55);
    pushBox(terraM, hilX + fx, hilGround + 7.8, hilS + 15.15, 0.9, 26.2, 0.55);
  }
  pushBox(darkM, hilX, hilGround + 33.6, hilS, 28, 3.2, 18);

  // ------------------------------------------------ 4. White Horse Bridge (SURVEY.whiteHorseBridge = 413.8, 897.9)
  // Iconic SW helical approach ramps + white steel arch crossing the railway south of LDO.
  const whX = SURVEY.whiteHorseBridge.x;
  const whS = SURVEY.whiteHorseBridge.s;
  const whY = terrainY(whX, whS);
  const deckGeo = new THREE.BoxGeometry(8.5, 0.9, 86);
  const deck = new THREE.Mesh(deckGeo, brightMetalMat);
  deck.position.set(whX, whY + 7.4, -whS);
  deck.rotation.y = 0.52;
  deck.castShadow = true;
  group.add(deck);
  // White steel bridge bowstring ribs & hangers
  const whCurvePts = [];
  for (let i = 0; i <= 16; i++) {
    const u = (i / 16) * 2 - 1;
    const localS = u * 40;
    const archY = whY + 7.6 + 13.5 * (1 - u * u);
    const cosR = Math.cos(0.52), sinR = Math.sin(0.52);
    whCurvePts.push(new THREE.Vector3(whX - localS * sinR, archY, -(whS + localS * cosR)));
  }
  const whArch = new THREE.Mesh(
    new THREE.TubeGeometry(new THREE.CatmullRomCurve3(whCurvePts), 32, 0.55, 8, false),
    new THREE.MeshStandardMaterial({ color: 0xf1f3f5, roughness: 0.35, metalness: 0.65 })
  );
  whArch.castShadow = true;
  group.add(whArch);
  // North/south cylindrical concrete approach pylons anchored into ground
  for (const dir of [-1, 1]) {
    const ax = whX - dir * 42 * Math.sin(0.52);
    const as = whS + dir * 42 * Math.cos(0.52);
    const ay = terrainY(ax, as) - 1.2;
    const pylon = new THREE.Mesh(new THREE.CylinderGeometry(3.2, 3.6, whY + 7.8 - ay, 14), mats.concrete);
    pylon.position.set(ax, ay + (whY + 7.8 - ay) * 0.5, -as);
    group.add(pylon);
  }

  // Emit batched groups (mineral faces use physical metre UVs + Poly Haven POM relief)
  addBatch(group, unitBox, mats.stone, stoneM, true, true, true);
  addBatch(group, unitBox, buffBrickMat, buffM, true, true, true);
  addBatch(group, unitBox, terracottaMat, terraM);
  addBatch(group, unitBox, glassMat, glassM, false, true);
  addBatch(group, unitBox, darkMetalMat, darkM);
  addBatch(group, unitBox, brightMetalMat, brightM);
  addBatch(group, unitBox, graniteMat, granM, false, true, true);

  registerNight?.((night) => {
    arenaNeon.material.emissiveIntensity = night ? 2.2 : 0.35;
    for (const g of totemGlows) g.material.emissiveIntensity = night ? 1.65 : 0.45;
  });

  root.add(group);
  return { group };
}
