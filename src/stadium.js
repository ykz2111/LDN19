import * as THREE from 'three';
import {
  OLYMPIC_STEPS,
  OLYMPIC_FLIGHT_TREAD,
  OLYMPIC_FLIGHT_STEPS,
  OLYMPIC_FLIGHT_LEN,
  OLYMPIC_LANDING_LEN,
  PODIUM_TOP_Y,
  SPANISH_STEPS,
  STADIUM_CX,
  STADIUM_CS,
  STADIUM_RX,
  STADIUM_RS,
  SURVEY,
  terrainY
} from './coords.js';

// Push a box with Y-bottom at y0 and height h, center (x, s) -> Three.js (x, y, -s)
function pushBox(target, x, y0, s, w, h, d, ry = 0) {
  const m = new THREE.Matrix4();
  if (ry) {
    m.makeRotationY(ry);
    m.scale(new THREE.Vector3(w, h, d));
    m.setPosition(x, y0 + h * 0.5, -s);
  } else {
    m.makeScale(w, h, d);
    m.setPosition(x, y0 + h * 0.5, -s);
  }
  target.push(m);
}

function instanced(geo, mat, matrices, castShadow = true, receiveShadow = true) {
  if (!matrices.length) return null;
  const mesh = new THREE.InstancedMesh(geo, mat, matrices.length);
  matrices.forEach((m, i) => mesh.setMatrixAt(i, m));
  mesh.instanceMatrix.needsUpdate = true;
  mesh.castShadow = castShadow;
  mesh.receiveShadow = receiveShadow;
  return mesh;
}

// Create a stadium-ellipse ring frustum (outer rx/rs at y0->y1, inner rx/rs at y0->y1)
function ellipticalTierGeometry({ rxIn0, rsIn0, yIn0, rxIn1, rsIn1, yIn1, rxOut0, rsOut0, yOut0, rxOut1, rsOut1, yOut1, segs = 72 }) {
  // Builds an extruded closed annular cross-section around the stadium ellipse
  // Profile vertices (u = radial fraction in/out, y): inner-bot, inner-top, outer-top, outer-bot
  const pos = [], uvs = [], idx = [];
  const cx = STADIUM_CX, cs = STADIUM_CS;
  for (let i = 0; i <= segs; i++) {
    const a = (i / segs) * Math.PI * 2;
    const ca = Math.cos(a), sa = Math.sin(a);
    const pts = [
      [cx + rxIn0 * ca, yIn0, -(cs + rsIn0 * sa)],
      [cx + rxIn1 * ca, yIn1, -(cs + rsIn1 * sa)],
      [cx + rxOut1 * ca, yOut1, -(cs + rsOut1 * sa)],
      [cx + rxOut0 * ca, yOut0, -(cs + rsOut0 * sa)]
    ];
    for (let k = 0; k < 4; k++) {
      pos.push(pts[k][0], pts[k][1], pts[k][2]);
      uvs.push(i / segs * 12, k * 0.25);
    }
  }
  for (let i = 0; i < segs; i++) {
    const a = i * 4, b = (i + 1) * 4;
    for (let k = 0; k < 4; k++) {
      const k1 = (k + 1) % 4;
      idx.push(a + k, b + k1, b + k, a + k, a + k1, b + k1);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

// Create the real pitched emerald turf texture cleanly
function pitchCanvasTexture() {
  const c = document.createElement('canvas');
  c.width = 1024; c.height = 680;
  const ctx = c.getContext('2d');
  // Mowing stripes across the 105 m length
  const bands = 18;
  for (let i = 0; i < bands; i++) {
    ctx.fillStyle = i % 2 ? '#2f6a31' : '#357437';
    ctx.fillRect((i / bands) * c.width, 0, c.width / bands + 1, c.height);
  }
  ctx.strokeStyle = 'rgba(242, 245, 242, 0.92)';
  ctx.lineWidth = 5;
  const m = 48;
  const pw = c.width - m * 2, ph = c.height - m * 2;
  ctx.strokeRect(m, m, pw, ph);
  // Halfway line & center circle
  ctx.beginPath();
  ctx.moveTo(c.width / 2, m);
  ctx.lineTo(c.width / 2, m + ph);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(c.width / 2, c.height / 2, ph * 0.135, 0, Math.PI * 2);
  ctx.stroke();
  // Penalty boxes
  const boxW = pw * 0.157, boxH = ph * 0.59, goalW = pw * 0.052, goalH = ph * 0.27;
  ctx.strokeRect(m, (c.height - boxH) / 2, boxW, boxH);
  ctx.strokeRect(m + pw - boxW, (c.height - boxH) / 2, boxW, boxH);
  ctx.strokeRect(m, (c.height - goalH) / 2, goalW, goalH);
  ctx.strokeRect(m + pw - goalW, (c.height - goalH) / 2, goalW, goalH);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

export function addStadium({ root, textures, registerNight }) {
  const group = new THREE.Group();
  group.name = 'wembleyStadium';
  const unitBox = new THREE.BoxGeometry(1, 1, 1);

  const mats = textures.materials;
  const graniteMat = mats.granite;
  const concreteMat = mats.concrete;
  const darkMetalMat = mats['metal-dark'];
  const brightMetalMat = mats['metal-bright'];
  const glassMat = mats.glass;
  const seatRedMat = new THREE.MeshStandardMaterial({ color: 0xa61d24, roughness: 0.72, metalness: 0.05 });
  const roofCladMat = new THREE.MeshStandardMaterial({ color: 0xd9dde2, roughness: 0.52, metalness: 0.35, side: THREE.DoubleSide });
  const louverMat = new THREE.MeshStandardMaterial({ color: 0xbcc4cc, roughness: 0.42, metalness: 0.28, envMapIntensity: 1.0 });
  const bronzeMat = new THREE.MeshStandardMaterial({ color: 0x5c4732, roughness: 0.38, metalness: 0.78 });
  const cableMat = new THREE.MeshStandardMaterial({ color: 0x8d959e, roughness: 0.4, metalness: 0.85 });
  const oculusMat = new THREE.MeshStandardMaterial({ color: 0x9ab8cb, roughness: 0.14, metalness: 0.1, envMapIntensity: 1.3 });
  const archSteelMat = new THREE.MeshStandardMaterial({ color: 0xe6eaef, roughness: 0.32, metalness: 0.72, envMapIntensity: 1.15 });
  const archNightGlowMat = new THREE.MeshBasicMaterial({ color: 0xffd7c2, transparent: true, opacity: 0.0 });
  const fasciaEmissiveMat = new THREE.MeshStandardMaterial({
    color: 0xc22026, emissive: 0xd61c24, emissiveIntensity: 0.25, roughness: 0.4, metalness: 0.1
  });

  const granMatrices = [];
  const concMatrices = [];
  const darkMatrices = [];
  const brightMatrices = [];
  const glassMatrices = [];

  const baseY = terrainY(0, OLYMPIC_STEPS.sStart); // 0.5 m
  const stride = OLYMPIC_FLIGHT_LEN + OLYMPIC_LANDING_LEN;
  const stepRise = OLYMPIC_STEPS.riseTotal / OLYMPIC_STEPS.steps;

  // ------------------------------------------------ 1. Olympic Steps (40 m wide, s=574..624)
  for (let f = 0; f < OLYMPIC_STEPS.flights; f++) {
    const fStart = OLYMPIC_STEPS.sStart + f * stride;
    for (let k = 0; k < OLYMPIC_FLIGHT_STEPS; k++) {
      const idx = f * OLYMPIC_FLIGHT_STEPS + k;
      const topY = baseY + (idx + 1) * stepRise;
      const sMid = fStart + (k + 0.5) * OLYMPIC_FLIGHT_TREAD;
      const botY = terrainY(0, sMid) - 0.5;
      // Split left and right of central funicular lift slot (|x| >= 1.55)
      for (const side of [-1, 1]) {
        pushBox(granMatrices, side * 10.775, botY, sMid, 18.45, topY - botY, OLYMPIC_FLIGHT_TREAD + 0.04);
      }
    }
    if (f < OLYMPIC_STEPS.flights - 1) {
      const lTopY = baseY + (f + 1) * OLYMPIC_FLIGHT_STEPS * stepRise;
      const lStart = fStart + OLYMPIC_FLIGHT_LEN;
      const lMid = lStart + OLYMPIC_LANDING_LEN * 0.5;
      const botY = terrainY(0, lMid) - 0.5;
      for (const side of [-1, 1]) {
        pushBox(granMatrices, side * 10.775, botY, lMid, 18.45, lTopY - botY, OLYMPIC_LANDING_LEN + 0.04);
      }
    }
  }

  // Olympic Steps flanking cheek walls (seated into terrain), handrails & inclinator lift
  const midOlympicS = (OLYMPIC_STEPS.sStart + OLYMPIC_STEPS.sEnd) * 0.5;
  const olympicSlopeAngle = Math.atan2(OLYMPIC_STEPS.riseTotal, OLYMPIC_STEPS.run);
  const olympicDiagLen = Math.hypot(OLYMPIC_STEPS.run, OLYMPIC_STEPS.riseTotal);
  for (const side of [-1, 1]) {
    // Stepped cheek retaining wall up both outer edges (x = +-20.9)
    for (let seg = 0; seg < 6; seg++) {
      const s0 = OLYMPIC_STEPS.sStart + seg * (OLYMPIC_STEPS.run / 6);
      const sMid = s0 + OLYMPIC_STEPS.run / 12;
      const wTop = baseY + (seg + 1) * (OLYMPIC_STEPS.riseTotal / 6) + 1.05;
      const wBot = terrainY(side * 20.9, sMid) - 0.65;
      pushBox(concMatrices, side * 20.9, wBot, sMid, 1.8, wTop - wBot, OLYMPIC_STEPS.run / 6 + 0.15);
    }
    // Handrail strings at x = +-1.65 (beside inclinator), +-10.8, +-19.6
    for (const rx of [side * 1.65, side * 10.8, side * 19.6]) {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.07, olympicDiagLen), brightMetalMat);
      rail.position.set(rx, baseY + OLYMPIC_STEPS.riseTotal * 0.5 + 0.96, -midOlympicS);
      rail.rotation.x = olympicSlopeAngle;
      rail.castShadow = true;
      group.add(rail);
      for (let p = 0; p <= 8; p++) {
        const ps = OLYMPIC_STEPS.sStart + (p / 8) * OLYMPIC_STEPS.run;
        const py = baseY + (p / 8) * OLYMPIC_STEPS.riseTotal;
        pushBox(brightMatrices, rx, py, ps, 0.06, 0.96, 0.06);
      }
    }
  }
  // Inclined diagonal lift guideway & parked glass car halfway up
  const guideway = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.55, olympicDiagLen), darkMetalMat);
  guideway.position.set(0, baseY + OLYMPIC_STEPS.riseTotal * 0.5 + 0.15, -midOlympicS);
  guideway.rotation.x = olympicSlopeAngle;
  guideway.castShadow = true;
  group.add(guideway);
  pushBox(glassMatrices, 0, baseY + 0.1, OLYMPIC_STEPS.sStart + 2.2, 2.8, 3.1, 3.8);
  pushBox(glassMatrices, 0, PODIUM_TOP_Y, OLYMPIC_STEPS.sEnd - 2.2, 2.8, 3.1, 3.8);
  const cabin = new THREE.Mesh(new THREE.BoxGeometry(2.3, 2.35, 3.0), glassMat);
  cabin.position.set(0, baseY + OLYMPIC_STEPS.riseTotal * 0.42 + 1.5, -(OLYMPIC_STEPS.sStart + 21));
  cabin.rotation.x = olympicSlopeAngle;
  cabin.castShadow = true;
  group.add(cabin);

  // ----------------------------- 2. Stadium Undercroft, Lift Towers, Skylights & Podium Apron
  // North Olympic Landing elevated deck (s = 624..665, x = -72..+72, slab y = 10.1..10.9)
  pushBox(granMatrices, 0, PODIUM_TOP_Y - 0.85, 644.5, 144, 0.85, 41);
  // West Podium Apron connecting cleanly to Spanish Steps top (x = 48)
  pushBox(granMatrices, 12, PODIUM_TOP_Y - 0.85, 611, 72, 0.85, 38);
  // Undercroft flank decks & structural colonnade piers along s = 612..662
  for (let px = -66; px <= 66; px += 16.5) {
    for (const ps of [624, 639, 654]) {
      if (Math.abs(px) < 19 && ps === 624) continue; // Keep Olympic Steps head clear
      const py = terrainY(px, ps) - 0.65;
      pushBox(concMatrices, px, py, ps, 1.35, PODIUM_TOP_Y - 0.8 - py, 1.35);
    }
  }
  // 4 cylindrical glass & steel lift towers flanking the rear Olympic Steps terraces (s=598, 616)
  for (const side of [-1, 1]) {
    for (const ts of [596, 616]) {
      const tx = side * 24.5;
      const tb = terrainY(tx, ts) - 0.5;
      const shaft = new THREE.Mesh(new THREE.CylinderGeometry(2.1, 2.1, PODIUM_TOP_Y + 3.4 - tb, 16), glassMat);
      shaft.position.set(tx, tb + (PODIUM_TOP_Y + 3.4 - tb) * 0.5, -ts);
      shaft.castShadow = true;
      group.add(shaft);
      const cap = new THREE.Mesh(new THREE.CylinderGeometry(2.3, 2.3, 0.35, 16), brightMetalMat);
      cap.position.set(tx, PODIUM_TOP_Y + 3.5, -ts);
      group.add(cap);
    }
  }
  // 36 circular podium skylights in 2 grids flanking Olympic Landing undercroft
  const oculusGeo = new THREE.CylinderGeometry(1.1, 1.1, 0.24, 16);
  const oculusMatrices = [];
  for (const side of [-1, 1]) {
    for (let gx = 0; gx < 6; gx++) {
      for (let gz = 0; gz < 3; gz++) {
        const m = new THREE.Matrix4().makeTranslation(side * (28 + gx * 6.5), PODIUM_TOP_Y + 0.04, -(632 + gz * 8.5));
        oculusMatrices.push(m);
      }
    }
  }
  group.add(instanced(oculusGeo, oculusMat, oculusMatrices, false, true));

  // Surrounding 360-degree Stadium Podium Deck ring (y = 10.9 outer rim, solid retaining skirt)
  group.add(new THREE.Mesh(ellipticalTierGeometry({
    rxIn0: STADIUM_RX - 2, rsIn0: STADIUM_RS - 2, yIn0: -0.6,
    rxIn1: STADIUM_RX - 2, rsIn1: STADIUM_RS - 2, yIn1: PODIUM_TOP_Y,
    rxOut0: STADIUM_RX + 24, rsOut0: STADIUM_RS + 24, yOut0: -0.6,
    rxOut1: STADIUM_RX + 24, rsOut1: STADIUM_RS + 24, yOut1: PODIUM_TOP_Y,
    segs: 72
  }), granMatrices.length ? graniteMat : concreteMat));

  // ------------------------------------------------ 3. Spanish Steps (x = 48..77.24, s = 604 +- 9)
  const spTopY = PODIUM_TOP_Y;
  const spBotY = terrainY(SPANISH_STEPS.xBottom, SPANISH_STEPS.sCenter);
  const spRise = (spTopY - spBotY) / 58;
  let spCursor = SPANISH_STEPS.xTop, spCount = 0;
  for (let f = 0; f < SPANISH_STEPS.flights; f++) {
    const n = SPANISH_STEPS.stepsPerFlight[f];
    for (let k = 0; k < n; k++) {
      const topY = spTopY - (spCount + k + 1) * spRise;
      const xMid = spCursor + (k + 0.5) * SPANISH_STEPS.tread;
      const botY = terrainY(xMid, SPANISH_STEPS.sCenter) - 0.55;
      pushBox(granMatrices, xMid, botY, SPANISH_STEPS.sCenter, SPANISH_STEPS.tread + 0.03, topY - botY, SPANISH_STEPS.halfWidth * 2);
    }
    spCursor += n * SPANISH_STEPS.tread;
    spCount += n;
    if (f < SPANISH_STEPS.flights - 1) {
      const lTopY = spTopY - spCount * spRise;
      const lMid = spCursor + SPANISH_STEPS.landing * 0.5;
      const botY = terrainY(lMid, SPANISH_STEPS.sCenter) - 0.55;
      pushBox(granMatrices, lMid, botY, SPANISH_STEPS.sCenter, SPANISH_STEPS.landing + 0.04, lTopY - botY, SPANISH_STEPS.halfWidth * 2);
      spCursor += SPANISH_STEPS.landing;
    }
  }
  const spRun = SPANISH_STEPS.run;
  const spSlope = Math.atan2(spTopY - spBotY, spRun);
  const spDiag = Math.hypot(spRun, spTopY - spBotY);
  const spMidX = (SPANISH_STEPS.xTop + SPANISH_STEPS.xBottom) * 0.5;
  for (const rz of [SPANISH_STEPS.sCenter - SPANISH_STEPS.halfWidth - 0.45, SPANISH_STEPS.sCenter, SPANISH_STEPS.sCenter + SPANISH_STEPS.halfWidth + 0.45]) {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(spDiag, 0.07, 0.08), brightMetalMat);
    rail.position.set(spMidX, (spTopY + spBotY) * 0.5 + 0.96, -rz);
    rail.rotation.z = -spSlope;
    group.add(rail);
  }
  // Stepped side cheek walls for Spanish Steps
  for (const side of [-1, 1]) {
    const sz = SPANISH_STEPS.sCenter + side * (SPANISH_STEPS.halfWidth + 0.75);
    for (let seg = 0; seg < 4; seg++) {
      const sx = SPANISH_STEPS.xTop + (seg + 0.5) * (spRun / 4);
      const topY = spTopY - seg * ((spTopY - spBotY) / 4) + 0.95;
      const botY = terrainY(sx, sz) - 0.6;
      pushBox(concMatrices, sx, botY, sz, spRun / 4 + 0.15, topY - botY, 1.5);
    }
  }

  // ------------------------------------------------ 4. Bobby Moore Bronze Statue (6.1 m at (6.9, 628.6))
  const bm = new THREE.Group();
  bm.position.set(SURVEY.bobbyMoore.x, PODIUM_TOP_Y, -SURVEY.bobbyMoore.s);
  const bmPlinth1 = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.9, 3.4), graniteMat);
  bmPlinth1.position.y = 0.45;
  const bmPlinth2 = new THREE.Mesh(new THREE.BoxGeometry(2.3, 2.2, 2.3), concreteMat);
  bmPlinth2.position.y = 2.0;
  const bmCap = new THREE.Mesh(new THREE.BoxGeometry(2.55, 0.25, 2.55), graniteMat);
  bmCap.position.y = 3.22;
  const bmTorso = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.38, 1.45, 14), bronzeMat);
  bmTorso.position.y = 4.55;
  const bmLegs = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.44, 0.95, 12), bronzeMat);
  bmLegs.position.y = 3.72;
  const bmHead = new THREE.Mesh(new THREE.SphereGeometry(0.29, 14, 12), bronzeMat);
  bmHead.position.y = 5.58;
  const bmArmL = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.1, 0.95, 8), bronzeMat);
  bmArmL.position.set(-0.56, 4.7, 0.12);
  bmArmL.rotation.z = 0.32;
  const bmArmR = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.1, 0.95, 8), bronzeMat);
  bmArmR.position.set(0.56, 4.7, 0.12);
  bmArmR.rotation.z = -0.32;
  [bmPlinth1, bmPlinth2, bmCap, bmTorso, bmLegs, bmHead, bmArmL, bmArmR].forEach(m => {
    m.castShadow = true;
    m.receiveShadow = true;
    bm.add(m);
  });
  group.add(bm);

  // ------------------------------------------------ 5. Wembley Stadium Open Bowl, Turf, Louvers & Roof
  // Sunken pitch (-4.0 m, 105 x 68 m turf surrounded by perimeter apron to lower tier)
  const turfDeck = new THREE.Mesh(
    new THREE.PlaneGeometry(212, 168),
    new THREE.MeshStandardMaterial({ color: 0x3b4046, roughness: 0.92, metalness: 0.0 })
  );
  turfDeck.rotation.x = -Math.PI / 2;
  turfDeck.position.set(STADIUM_CX, -4.02, -STADIUM_CS);
  turfDeck.receiveShadow = true;
  group.add(turfDeck);

  const pitch = new THREE.Mesh(
    new THREE.PlaneGeometry(112, 74),
    new THREE.MeshStandardMaterial({ map: pitchCanvasTexture(), roughness: 0.88, metalness: 0.0 })
  );
  pitch.rotation.x = -Math.PI / 2;
  pitch.position.set(STADIUM_CX, -3.98, -STADIUM_CS);
  pitch.receiveShadow = true;
  group.add(pitch);

  // 3 raked crimson seating tiers rising continuously from pitchwall (-3 m) to roof rim (42 m)
  const tiers = [
    { inR: 0.44, outR: 0.62, y0: -2.6, y1: 7.5 },
    { inR: 0.64, outR: 0.77, y0: 9.2, y1: 18.0 },
    { inR: 0.79, outR: 0.96, y0: 21.0, y1: 42.0 }
  ];
  for (const t of tiers) {
    const tierMesh = new THREE.Mesh(ellipticalTierGeometry({
      rxIn0: STADIUM_RX * t.inR, rsIn0: STADIUM_RS * t.inR, yIn0: t.y0 - 0.8,
      rxIn1: STADIUM_RX * t.inR, rsIn1: STADIUM_RS * t.inR, yIn1: t.y0,
      rxOut0: STADIUM_RX * t.outR, rsOut0: STADIUM_RS * t.outR, yOut0: t.y0 - 0.8,
      rxOut1: STADIUM_RX * t.outR, rsOut1: STADIUM_RS * t.outR, yOut1: t.y1,
      segs: 72
    }), seatRedMat);
    tierMesh.castShadow = true;
    tierMesh.receiveShadow = true;
    group.add(tierMesh);
  }

  // Outer Stadium glazed concourses (Levels 1, 2, 5) + louvered facade envelope + diagrid Y-fins
  const concourseGlass = new THREE.Mesh(ellipticalTierGeometry({
    rxIn0: STADIUM_RX - 3, rsIn0: STADIUM_RS - 3, yIn0: PODIUM_TOP_Y,
    rxIn1: STADIUM_RX - 3, rsIn1: STADIUM_RS - 3, yIn1: 31.5,
    rxOut0: STADIUM_RX - 0.6, rsOut0: STADIUM_RS - 0.6, yOut0: PODIUM_TOP_Y,
    rxOut1: STADIUM_RX - 0.6, rsOut1: STADIUM_RS - 0.6, yOut1: 31.5,
    segs: 72
  }), glassMat);
  concourseGlass.castShadow = true;
  group.add(concourseGlass);

  // Iconic upper acoustic louver belt (y = 31.5..48.0 m) + glowing red eaves band
  const louverBelt = new THREE.Mesh(ellipticalTierGeometry({
    rxIn0: STADIUM_RX - 4, rsIn0: STADIUM_RS - 4, yIn0: 31.5,
    rxIn1: STADIUM_RX - 1.5, rsIn1: STADIUM_RS - 1.5, yIn1: 48.0,
    rxOut0: STADIUM_RX, rsOut0: STADIUM_RS, yOut0: 31.5,
    rxOut1: STADIUM_RX + 2.5, rsOut1: STADIUM_RS + 2.5, yOut1: 48.0,
    segs: 72
  }), louverMat);
  louverBelt.castShadow = true;
  louverBelt.receiveShadow = true;
  group.add(louverBelt);

  const friezeBand = new THREE.Mesh(ellipticalTierGeometry({
    rxIn0: STADIUM_RX - 0.8, rsIn0: STADIUM_RS - 0.8, yIn0: 27.6,
    rxIn1: STADIUM_RX - 0.8, rsIn1: STADIUM_RS - 0.8, yIn1: 29.8,
    rxOut0: STADIUM_RX + 0.5, rsOut0: STADIUM_RS + 0.5, yOut0: 27.6,
    rxOut1: STADIUM_RX + 0.5, rsOut1: STADIUM_RS + 0.5, yOut1: 29.8,
    segs: 72
  }), fasciaEmissiveMat);
  group.add(friezeBand);

  // 48 perimeter steel Y-columns cradling the concourse & louver wall
  const colGeo = new THREE.BoxGeometry(0.95, 37.5, 1.45);
  const colMatrices = [];
  for (let i = 0; i < 48; i++) {
    const a = (i / 48) * Math.PI * 2;
    const x = STADIUM_CX + (STADIUM_RX + 1.2) * Math.cos(a);
    const s = STADIUM_CS + (STADIUM_RS + 1.2) * Math.sin(a);
    const m = new THREE.Matrix4()
      .makeRotationY(-a + Math.PI / 2)
      .setPosition(x, PODIUM_TOP_Y + 18.5, -s);
    colMatrices.push(m);
  }
  group.add(instanced(colGeo, archSteelMat, colMatrices, true, true));

  // Sliding-aperture Stadium roof canopy (leaves pitch rectangle open above center/north)
  const roofRing = new THREE.Mesh(ellipticalTierGeometry({
    rxIn0: STADIUM_RX * 0.42, rsIn0: STADIUM_RS * 0.36, yIn0: 47.6,
    rxIn1: STADIUM_RX * 0.42, rsIn1: STADIUM_RS * 0.36, yIn1: 49.4,
    rxOut0: STADIUM_RX + 3.5, rsOut0: STADIUM_RS + 3.5, yOut0: 46.8,
    rxOut1: STADIUM_RX + 3.5, rsOut1: STADIUM_RS + 3.5, yOut1: 48.8,
    segs: 72
  }), roofCladMat);
  roofRing.castShadow = true;
  roofRing.receiveShadow = true;
  group.add(roofRing);

  // ------------------------------------------------ 6. Wembley Arch (315 m span, 133 m apex, 22 deg north tilt)
  // Real triangular-cross-section 7.4 m dia tubular steel space-frame arch
  // leaning 22 deg north (-s -> +z in Three.js) across the north stand.
  const archHalfSpan = 157.5; // 315 m total span
  const archApexAboveGround = 129.0; // 133 m above -4 m pitch
  const tilt = (22 * Math.PI) / 180;
  const segments = 56;
  const chordRadius = 0.62;
  const trussRadius = 3.7; // 7.4 m outer diameter

  const chordPts = [[], [], []];
  for (let i = 0; i <= segments; i++) {
    const u = (i / segments) * 2 - 1; // -1 .. +1
    const baseH = archApexAboveGround * (1 - Math.pow(Math.abs(u), 2.08));
    const ax = STADIUM_CX + u * archHalfSpan;
    const ay = Math.max(-0.5, baseH) * Math.cos(tilt);
    const as = STADIUM_CS - 6 - Math.max(-0.5, baseH) * Math.sin(tilt);
    // Tangent along arch curve -> triangular 3-chord offsets around centerline
    const nx = -u * 0.25;
    const ny = Math.cos(tilt), ns = -Math.sin(tilt);
    const offsets = [
      [0, trussRadius * 0.92, -trussRadius * 0.35],
      [-trussRadius * 0.25 * (1 - Math.abs(u) * 0.4), -trussRadius * 0.55, trussRadius * 0.72],
      [trussRadius * 0.25 * (1 - Math.abs(u) * 0.4), -trussRadius * 0.55, trussRadius * 0.72]
    ];
    for (let k = 0; k < 3; k++) {
      chordPts[k].push(new THREE.Vector3(ax + offsets[k][0] + nx * 0.1, Math.max(0.5, ay + offsets[k][1]), -(as + offsets[k][2] + ns * 0.05)));
    }
  }
  for (let k = 0; k < 3; k++) {
    const curve = new THREE.CatmullRomCurve3(chordPts[k]);
    const tube = new THREE.Mesh(new THREE.TubeGeometry(curve, 64, chordRadius, 8, false), archSteelMat);
    tube.castShadow = true;
    group.add(tube);
  }
  // Diagonal Warren web struts & night emissive ring rings along the 7.4 m truss
  const strutGeo = new THREE.CylinderGeometry(0.28, 0.28, 1, 6);
  const strutMatrices = [];
  const hoopMatrices = [];
  const upVec = new THREE.Vector3(0, 1, 0);
  const tmpDir = new THREE.Vector3(), tmpQ = new THREE.Quaternion(), tmpScale = new THREE.Vector3();
  const hoopGeo = new THREE.TorusGeometry(3.85, 0.36, 6, 16);
  for (let i = 0; i < segments; i++) {
    for (let k = 0; k < 3; k++) {
      const kNext = (k + 1) % 3;
      const pairs = [
        [chordPts[k][i], chordPts[kNext][i]],
        [chordPts[k][i], chordPts[kNext][i + 1]]
      ];
      for (const [p0, p1] of pairs) {
        tmpDir.subVectors(p1, p0);
        const len = tmpDir.length();
        if (len < 0.05) continue;
        tmpQ.setFromUnitVectors(upVec, tmpDir.normalize());
        const m = new THREE.Matrix4().compose(
          p0.clone().add(p1).multiplyScalar(0.5),
          tmpQ,
          tmpScale.set(1, len, 1)
        );
        strutMatrices.push(m);
      }
    }
    if (i > 2 && i < segments - 2 && i % 2 === 0) {
      const p0 = chordPts[0][i], p1 = chordPts[0][i + 1];
      tmpDir.subVectors(p1, p0).normalize();
      tmpQ.setFromUnitVectors(new THREE.Vector3(0, 0, 1), tmpDir);
      const center = chordPts[0][i].clone().add(chordPts[1][i]).add(chordPts[2][i]).multiplyScalar(1 / 3);
      hoopMatrices.push(new THREE.Matrix4().compose(center, tmpQ, tmpScale.set(1, 1, 1)));
    }
  }
  group.add(instanced(strutGeo, archSteelMat, strutMatrices, true, false));
  const glowHoops = instanced(hoopGeo, archNightGlowMat, hoopMatrices, false, false);
  group.add(glowHoops);

  // Forestay suspension cables anchoring northern roof edge to the Arch
  const cableGeo = new THREE.CylinderGeometry(0.11, 0.11, 1, 5);
  const cableMatrices = [];
  for (let i = 6; i <= segments - 6; i += 2) {
    const pArch = chordPts[1][i];
    const u = (i / segments) * 2 - 1;
    const roofX = STADIUM_CX + u * 116;
    const roofS = STADIUM_CS - 64;
    const pRoof = new THREE.Vector3(roofX, 48.8, -roofS);
    tmpDir.subVectors(pArch, pRoof);
    const len = tmpDir.length();
    tmpQ.setFromUnitVectors(upVec, tmpDir.normalize());
    cableMatrices.push(new THREE.Matrix4().compose(pRoof.clone().add(pArch).multiplyScalar(0.5), tmpQ, tmpScale.set(1, len, 1)));
  }
  group.add(instanced(cableGeo, cableMat, cableMatrices, false, false));

  // East & West concrete arch thrust abutments down into terrain
  for (const side of [-1, 1]) {
    const ax = STADIUM_CX + side * archHalfSpan;
    const ay = terrainY(ax, STADIUM_CS - 6) - 1.5;
    pushBox(concMatrices, ax, ay, STADIUM_CS - 6, 9.5, 8.5 - ay, 14.0);
  }

  // Emit batched static structural meshes
  const batches = [
    [granMatrices, graniteMat],
    [concMatrices, concreteMat],
    [darkMatrices, darkMetalMat],
    [brightMatrices, brightMetalMat],
    [glassMatrices, glassMat]
  ];
  for (const [matrices, mat] of batches) {
    const m = instanced(unitBox, mat, matrices, true, true);
    if (m) group.add(m);
  }

  registerNight?.((night) => {
    fasciaEmissiveMat.emissiveIntensity = night ? 2.4 : 0.25;
    archNightGlowMat.opacity = night ? 0.92 : 0.0;
    archSteelMat.emissive?.setHex?.(night ? 0x261d22 : 0x000000);
    archSteelMat.emissiveIntensity = night ? 0.45 : 0.0;
  });

  root.add(group);
  return { group };
}
