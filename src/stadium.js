import { buildBowl } from './bowl.js';
import * as THREE from 'three';

// Scratch colour for the evening glow-hoop pulse in update(): hoisted so the
// hot loop reuses one object instead of allocating a new Colour every frame.
const glowTint = new THREE.Color();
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
import {
  cleanMesh, revolve, roundedBoxMesh, toGeometry, tubeAlong, circle
} from './procedural-mesh.js';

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
  c.width = 2240; c.height = 1480;
  const ctx = c.getContext('2d');
  // Mowing stripes across the 105 m length
  const bands = 18;
  for (let i = 0; i < bands; i++) {
    ctx.fillStyle = i % 2 ? '#2f6a31' : '#357437';
    ctx.fillRect((i / bands) * c.width, 0, c.width / bands + 1, c.height);
  }
  ctx.strokeStyle = 'rgba(242, 245, 242, 0.92)';
  ctx.lineWidth = 2.4;
  const m = 70;
  const pw = c.width - m * 2, ph = 1360;
  ctx.strokeRect(m, 60, pw, ph);
  // Halfway line & center circle
  ctx.beginPath();
  ctx.moveTo(c.width / 2, 60);
  ctx.lineTo(c.width / 2, 60 + ph);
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
  // Subtle goalmouth & centre wear + dashed technical-area boxes on south touchline
  for (const gx of [m + goalW * 0.65, c.width / 2, m + pw - goalW * 0.65]) {
    const wear = ctx.createRadialGradient(gx, c.height / 2, 6, gx, c.height / 2, gx === c.width / 2 ? 120 : 95);
    wear.addColorStop(0, 'rgba(68, 86, 46, 0.24)');
    wear.addColorStop(1, 'rgba(68, 86, 46, 0)');
    ctx.fillStyle = wear;
    ctx.fillRect(gx - 130, c.height / 2 - 130, 260, 260);
  }
  ctx.save();
  ctx.setLineDash([10, 8]);
  ctx.lineWidth = 2;
  for (const sx of [-1, 1]) {
    const tx = c.width / 2 + sx * 270 - 95;
    ctx.strokeRect(tx, 60 + ph + 8, 190, 44);
  }
  ctx.restore();

  ctx.fillStyle = ctx.strokeStyle;
  for(const sign of [-1,1]){
    const x = c.width/2 + sign * (52.5-11)*20;
    ctx.beginPath();
    ctx.arc(x,c.height/2,2.4,0,Math.PI*2);
    ctx.fill();
    const theta = sign>0 ? Math.PI : 0;
    const arc = Math.acos(5.5/9.15);
    ctx.beginPath();
    ctx.arc(x,c.height/2,183,theta-arc,theta+arc);
    ctx.stroke();
  }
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
  const archNightGlowMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.0, toneMapped: false });
  const fasciaEmissiveMat = new THREE.MeshStandardMaterial({
    color: 0xc22026, emissive: 0xd61c24, emissiveIntensity: 0.25, roughness: 0.4, metalness: 0.1
  });
  const concourseGlassMat = new THREE.MeshStandardMaterial({
    color: 0x9ab4c7, roughness: 0.09, metalness: 0.12, transparent: true, opacity: 0.48, envMapIntensity: 1.55
  });
  const concourseCoreMat = new THREE.MeshStandardMaterial({
    color: 0xd9cfc0, emissive: 0xffc47d, emissiveIntensity: 0.16, roughness: 0.74, metalness: 0.05
  });
  const suiteGlowMat = new THREE.MeshStandardMaterial({
    color: 0x3b2d24, emissive: 0xffca86, emissiveIntensity: 0.28, roughness: 0.32, metalness: 0.18
  });
  const translucentRoofMat = new THREE.MeshStandardMaterial({
    color: 0xe8eff5, emissive: 0xd7e6f5, emissiveIntensity: 0.14, roughness: 0.28, metalness: 0.08,
    transparent: true, opacity: 0.72, side: THREE.DoubleSide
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
  // Start west of the stair flight and its cheek wall, not over the treads.
  pushBox(granMatrices, 34.9, PODIUM_TOP_Y - 0.85, 611, 26.2, 0.85, 38);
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
  // Sculpted anatomical bronze figure on tiered beveled Portland stone & granite plinth
  const bm = new THREE.Group();
  bm.position.set(SURVEY.bobbyMoore.x, PODIUM_TOP_Y, -SURVEY.bobbyMoore.s);
  const bmPlinth1 = new THREE.Mesh(toGeometry(cleanMesh(roundedBoxMesh([-1.7, -1.7, 0, 1.7, 1.7, 0.9], 0.08, 2))), graniteMat);
  const bmPlinth2 = new THREE.Mesh(toGeometry(cleanMesh(roundedBoxMesh([-1.15, -1.15, 0.88, 1.15, 1.15, 3.1], 0.05, 2))), concreteMat);
  const bmCap = new THREE.Mesh(toGeometry(cleanMesh(roundedBoxMesh([-1.28, -1.28, 3.08, 1.28, 1.28, 3.36], 0.055, 2))), graniteMat);

  const legGeo = toGeometry(cleanMesh(revolve([
    [0, 0], [0.15, 0], [0.16, 0.14], [0.13, 0.42], [0.17, 0.72], [0.22, 0.98], [0, 1.02]
  ], 18, { smooth: 44 })));
  const bmLegL = new THREE.Mesh(legGeo, bronzeMat);
  bmLegL.position.set(-0.22, 3.36, 0.05);
  bmLegL.rotation.x = 0.08;
  const bmLegR = new THREE.Mesh(legGeo, bronzeMat);
  bmLegR.position.set(0.22, 3.36, -0.05);
  bmLegR.rotation.x = -0.10;
  const bmBootGeo = toGeometry(cleanMesh(roundedBoxMesh([-0.14, -0.22, 0, 0.14, 0.18, 0.16], 0.045, 2)));
  const bmBootL = new THREE.Mesh(bmBootGeo, bronzeMat);
  bmBootL.position.set(-0.22, 3.35, 0.12);
  const bmBootR = new THREE.Mesh(bmBootGeo, bronzeMat);
  bmBootR.position.set(0.22, 3.35, -0.02);

  const torsoGeo = toGeometry(cleanMesh(revolve([
    [0, 0], [0.39, 0], [0.43, 0.18], [0.36, 0.48], [0.42, 0.92], [0.47, 1.18], [0.34, 1.38], [0.18, 1.46], [0, 1.48]
  ], 24, { smooth: 44 })));
  const bmTorso = new THREE.Mesh(torsoGeo, bronzeMat);
  bmTorso.position.set(0, 4.12, 0);
  bmTorso.scale.set(1.16, 1.0, 0.78);

  const headGeo = toGeometry(cleanMesh(revolve([
    [0, 0], [0.18, 0.02], [0.23, 0.14], [0.24, 0.30], [0.22, 0.44], [0.13, 0.54], [0, 0.56]
  ], 22, { smooth: 45 })));
  const bmHead = new THREE.Mesh(headGeo, bronzeMat);
  bmHead.position.set(0, 5.42, 0.02);

  const armSculpt = toGeometry(cleanMesh(tubeAlong([
    [0, 0, 0], [0.06, -0.18, -0.34], [0.10, -0.44, -0.68]
  ], circle(0.115, 10), { cap: true })));
  const bmArmL = new THREE.Mesh(armSculpt, bronzeMat);
  bmArmL.position.set(-0.54, 5.26, 0.02);
  bmArmL.scale.x = -1;
  const bmArmR = new THREE.Mesh(armSculpt, bronzeMat);
  bmArmR.position.set(0.54, 5.26, 0.02);
  bmArmR.rotation.x = -0.35;

  const bmBall = new THREE.Mesh(new THREE.IcosahedronGeometry(0.22, 2), bronzeMat);
  bmBall.position.set(0.32, 3.56, 0.34);
  const plaqueCanvas = document.createElement('canvas');
  plaqueCanvas.width = 512; plaqueCanvas.height = 160;
  const pg = plaqueCanvas.getContext('2d');
  pg.fillStyle = '#3a2d20'; pg.fillRect(0, 0, 512, 160);
  pg.strokeStyle = '#b9935a'; pg.lineWidth = 6; pg.strokeRect(10, 10, 492, 140);
  pg.fillStyle = '#e7c996'; pg.textAlign = 'center'; pg.font = 'bold 36px Georgia';
  pg.fillText('BOBBY MOORE OBE', 256, 68);
  pg.font = '24px Georgia'; pg.fillText('ENGLAND CAPTAIN · 1941 – 1993', 256, 114);
  const bmPlaqueTex = new THREE.CanvasTexture(plaqueCanvas);
  bmPlaqueTex.colorSpace = THREE.SRGBColorSpace;
  const bmPlaque = new THREE.Mesh(
    new THREE.PlaneGeometry(1.45, 0.46),
    new THREE.MeshStandardMaterial({ map: bmPlaqueTex, roughness: 0.42, metalness: 0.62 })
  );
  bmPlaque.position.set(0, 2.15, 1.16);
  [bmPlinth1, bmPlinth2, bmCap, bmTorso, bmLegL, bmLegR, bmBootL, bmBootR, bmHead, bmArmL, bmArmR, bmBall, bmPlaque].forEach(m => {
    m.castShadow = true;
    m.receiveShadow = true;
    bm.add(m);
  });
  group.add(bm);

  // Podium & Olympic Steps event masts with animated Everyday / Match Day banners
  const bannerGeo = new THREE.PlaneGeometry(0.95, 3.2);
  bannerGeo.translate(0.52, 0, 0);
  const podiumBannerEveryday = new THREE.MeshStandardMaterial({
    color: 0x1e3557, emissive: 0x102038, emissiveIntensity: 0.2, roughness: 0.68, side: THREE.DoubleSide
  });
  const podiumBannerMatch = new THREE.MeshStandardMaterial({
    color: 0xd61e28, emissive: 0x9e111a, emissiveIntensity: 0.38, roughness: 0.58, side: THREE.DoubleSide
  });
  const podiumBanners = [];
  for (const [mx, ms] of [
    [-19.2, 584], [19.2, 584], [-19.2, 608], [19.2, 608],
    [-34, 628], [34, 628], [-52, 632], [52, 632]
  ]) {
    const my = ms < 623 ? baseY + ((ms - OLYMPIC_STEPS.sStart) / OLYMPIC_STEPS.run) * OLYMPIC_STEPS.riseTotal : PODIUM_TOP_Y;
    pushBox(darkMatrices, mx, my, ms, 0.14, 7.6, 0.14);
    for (const side of [-1, 1]) {
      const bMesh = new THREE.Mesh(bannerGeo, podiumBannerEveryday);
      bMesh.position.set(mx, my + 5.4, -ms);
      bMesh.rotation.y = side > 0 ? 0 : Math.PI;
      group.add(bMesh);
      podiumBanners.push({ mesh: bMesh, baseYaw: bMesh.rotation.y, seed: mx * 0.13 + ms * 0.07 });
    }
  }
  // Recessed warm step & podium balustrade light strips
  const stepLedMat = new THREE.MeshStandardMaterial({
    color: 0xffe8c2, emissive: 0xffcf86, emissiveIntensity: 0.2, roughness: 0.3
  });
  const stepLedMatrices = [];
  for (let seg = 0; seg < 6; seg++) {
    const sm = OLYMPIC_STEPS.sStart + (seg + 0.5) * (OLYMPIC_STEPS.run / 6);
    const sy = baseY + (seg + 0.5) * (OLYMPIC_STEPS.riseTotal / 6) + 0.45;
    for (const side of [-1, 1]) {
      stepLedMatrices.push(new THREE.Matrix4().makeTranslation(side * 19.85, sy, -sm));
    }
  }
  for (let lx = -60; lx <= 60; lx += 15) {
    if (Math.abs(lx) < 12) continue;
    stepLedMatrices.push(new THREE.Matrix4().makeTranslation(lx, PODIUM_TOP_Y + 0.06, -625.2));
  }
  group.add(instanced(new THREE.BoxGeometry(0.14, 0.08, 4.2), stepLedMat, stepLedMatrices, false, false));

  // ------------------------------------------------ 5. Wembley Stadium Open Bowl, Turf, Louvers & Roof
  const interiorGroup = new THREE.Group();
  interiorGroup.name = 'wembleyInterior';
  group.add(interiorGroup);
  // Sunken pitch (-4.0 m, 105 x 68 m turf surrounded by perimeter apron to lower tier)
  const turfDeck = new THREE.Mesh(
    new THREE.PlaneGeometry(212, 168),
    new THREE.MeshStandardMaterial({ color: 0x3b4046, roughness: 0.92, metalness: 0.0 })
  );
  turfDeck.rotation.x = -Math.PI / 2;
  turfDeck.position.set(STADIUM_CX, -4.02, -STADIUM_CS);
  turfDeck.receiveShadow = true;
  interiorGroup.add(turfDeck);

  const pitchMat = new THREE.MeshStandardMaterial({ map: pitchCanvasTexture(), roughness: 0.88, metalness: 0.0 });
  const pitch = new THREE.Mesh(new THREE.PlaneGeometry(112, 74), pitchMat);
  pitch.rotation.x = -Math.PI / 2;
  pitch.position.set(STADIUM_CX, -3.98, -STADIUM_CS);
  pitch.receiveShadow = true;
  interiorGroup.add(pitch);
  const frames = [];
  for(const sign of [-1,1]){
    const x = STADIUM_CX+sign*52.5;
    for(const side of [-1,1]){
      const s = STADIUM_CS+side*3.72;
      pushBox(frames,x,-3.98,s,.12,2.44,.12);
      pushBox(frames,x+sign,-3.98,s,2,.07,.07);
    }
    pushBox(frames,x,-1.54,STADIUM_CS,.12,.12,7.56);
    pushBox(frames,x+sign*2,-3.98,STADIUM_CS,.07,.07,7.5);
  }
  interiorGroup.add(instanced(unitBox,new THREE.MeshStandardMaterial({color:0xffffff}),frames));

  // Goal netting (subtle woven mesh behind, above and beside each goal frame)
  const netCanvas = document.createElement('canvas');
  netCanvas.width = netCanvas.height = 64;
  const nctx = netCanvas.getContext('2d');
  nctx.strokeStyle = 'rgba(235, 240, 245, 0.78)';
  nctx.lineWidth = 2;
  for (let i = 0; i <= 64; i += 8) {
    nctx.beginPath(); nctx.moveTo(i, 0); nctx.lineTo(i, 64); nctx.stroke();
    nctx.beginPath(); nctx.moveTo(0, i); nctx.lineTo(64, i); nctx.stroke();
  }
  const netTex = new THREE.CanvasTexture(netCanvas);
  netTex.colorSpace = THREE.SRGBColorSpace;
  netTex.wrapS = netTex.wrapT = THREE.RepeatWrapping;
  netTex.repeat.set(14, 6);
  const netMat = new THREE.MeshStandardMaterial({
    map: netTex, transparent: true, opacity: 0.42, roughness: 0.9,
    side: THREE.DoubleSide, depthWrite: false
  });
  for (const sign of [-1, 1]) {
    const gx = STADIUM_CX + sign * 52.5;
    const back = new THREE.Mesh(new THREE.PlaneGeometry(7.5, 2.44), netMat);
    back.position.set(gx + sign * 2.0, -2.76, -STADIUM_CS);
    back.rotation.y = Math.PI / 2;
    const roof = new THREE.Mesh(new THREE.PlaneGeometry(2.0, 7.5), netMat);
    roof.position.set(gx + sign * 1.0, -1.54, -STADIUM_CS);
    roof.rotation.x = -Math.PI / 2;
    interiorGroup.add(back, roof);
    for (const side of [-1, 1]) {
      const sideNet = new THREE.Mesh(new THREE.PlaneGeometry(2.0, 2.44), netMat);
      sideNet.position.set(gx + sign * 1.0, -2.76, -(STADIUM_CS + side * 3.72));
      interiorGroup.add(sideNet);
    }
  }

  // Corner flags + team dugouts & technical area (batched poles & dugout benches)
  const flagGeo = new THREE.PlaneGeometry(0.42, 0.28);
  flagGeo.translate(0.21, 0, 0);
  const flagMat = new THREE.MeshStandardMaterial({ color: 0xd92027, roughness: 0.65, side: THREE.DoubleSide });
  const poleGeo = new THREE.CylinderGeometry(0.025, 0.025, 1.5, 8);
  const poleMatrices = [];
  const cornerFlags = [];
  for (const sx of [-1, 1]) {
    for (const ss of [-1, 1]) {
      const fx = STADIUM_CX + sx * 52.5, fs = STADIUM_CS + ss * 34.0;
      poleMatrices.push(new THREE.Matrix4().makeTranslation(fx, -3.98 + 0.75, -fs));
      const flag = new THREE.Mesh(flagGeo, flagMat);
      flag.position.set(fx, -3.98 + 1.35, -fs);
      interiorGroup.add(flag);
      cornerFlags.push(flag);
    }
  }
  interiorGroup.add(instanced(poleGeo, new THREE.MeshStandardMaterial({ color: 0xf4f4f0, roughness: 0.4 }), poleMatrices, false, false));

  const dugoutBenchMat = new THREE.MeshStandardMaterial({ color: 0xc21e25, roughness: 0.55 });
  const benchMatrices = [];
  for (const sx of [-1, 1]) {
    const dx = STADIUM_CX + sx * 13.5, ds = STADIUM_CS + 38.4;
    pushBox(darkMatrices, dx, -3.98, ds + 1.1, 8.8, 0.2, 2.2);
    pushBox(darkMatrices, dx, -3.78, ds + 2.05, 8.8, 2.05, 0.12);
    pushBox(glassMatrices, dx, -2.0, ds + 0.9, 8.8, 0.25, 2.3);
    for (let k = 0; k < 8; k++) {
      benchMatrices.push(new THREE.Matrix4().makeTranslation(dx - 3.5 + k * 1.0, -3.45, -(ds + 1.45)));
    }
  }
  interiorGroup.add(instanced(new THREE.BoxGeometry(0.55, 0.5, 0.52), dugoutBenchMat, benchMatrices, false, true));
  // Broadcast TV camera platforms along the touchline
  const camRigMatrices = [];
  for (const cx of [-22, 0, 22]) {
    camRigMatrices.push(new THREE.Matrix4().makeTranslation(STADIUM_CX + cx, -3.35, -(STADIUM_CS - 36.1)));
    camRigMatrices.push(new THREE.Matrix4().makeScale(0.45, 0.36, 0.65).setPosition(STADIUM_CX + cx, -2.55, -(STADIUM_CS - 36.1)));
  }
  interiorGroup.add(instanced(new THREE.BoxGeometry(1.1, 1.2, 0.9), darkMetalMat, camRigMatrices, false, true));

  // Digital perimeter LED ribbon & two giant roof-hung stadium screens
  function makeBoardTexture(matchday, screen = false) {
    const c = document.createElement('canvas');
    c.width = screen ? 1024 : 1024;
    c.height = screen ? 512 : 128;
    const g = c.getContext('2d');
    g.fillStyle = matchday ? '#10192b' : '#131d2c';
    g.fillRect(0, 0, c.width, c.height);
    if (screen) {
      g.fillStyle = matchday ? '#b81420' : '#1d3659';
      g.fillRect(0, 0, c.width, 96);
      g.fillStyle = '#ffffff';
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.font = 'bold 48px Arial';
      g.fillText(matchday ? 'WEMBLEY STADIUM · MATCH DAY' : 'WEMBLEY STADIUM · LONDON', c.width / 2, 48);
      g.font = matchday ? 'bold 116px Arial' : '600 54px Arial';
      g.fillStyle = matchday ? '#ffe39a' : '#dce6f2';
      g.fillText(matchday ? 'ENG  2  -  1  FRA' : 'NATIONAL STADIUM · EST. 2007', c.width / 2, 265);
      g.font = '600 36px Arial';
      g.fillStyle = '#9ec0e6';
      g.fillText(matchday ? '78:14   ·   ATTENDANCE 89,420' : 'ARCH SPAN 315 M   ·   CAPACITY 90,000', c.width / 2, 410);
    } else {
      g.fillStyle = matchday ? '#d61c24' : '#254064';
      g.fillRect(0, 14, c.width, c.height - 28);
      g.fillStyle = '#ffffff';
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.font = 'bold 42px Arial';
      g.fillText(matchday ? 'WEMBLEY · MATCH DAY · LONDON 2019' : 'WEMBLEY STADIUM · CONNECTED BY LONDON', c.width / 2, c.height / 2, 920);
    }
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.wrapS = THREE.RepeatWrapping;
    if (!screen) t.repeat.set(6, 1);
    return t;
  }
  const ledTexEveryday = makeBoardTexture(false, false);
  const ledTexMatch = makeBoardTexture(true, false);
  const screenTexEveryday = makeBoardTexture(false, true);
  const screenTexMatch = makeBoardTexture(true, true);
  const ledMat = new THREE.MeshStandardMaterial({
    map: ledTexEveryday, emissiveMap: ledTexEveryday, emissive: 0xffffff, emissiveIntensity: 0.45, roughness: 0.35
  });
  const screenMat = new THREE.MeshStandardMaterial({
    map: screenTexEveryday, emissiveMap: screenTexEveryday, emissive: 0xffffff, emissiveIntensity: 0.55, roughness: 0.25
  });
  for (const ss of [-1, 1]) {
    const b = new THREE.Mesh(new THREE.BoxGeometry(110, 0.92, 0.16), ledMat);
    b.position.set(STADIUM_CX, -3.52, -(STADIUM_CS + ss * 37.2));
    interiorGroup.add(b);
  }
  for (const sx of [-1, 1]) {
    const b = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.92, 72), ledMat);
    b.position.set(STADIUM_CX + sx * 56.2, -3.52, -STADIUM_CS);
    interiorGroup.add(b);
    const scr = new THREE.Mesh(new THREE.BoxGeometry(1.2, 10.5, 21.0), screenMat);
    scr.position.set(STADIUM_CX + sx * 86, 40.5, -STADIUM_CS);
    interiorGroup.add(scr);
  }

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
    interiorGroup.add(tierMesh);
  }

  const bowl = buildBowl(interiorGroup, tiers);

  // Club Wembley glazed hospitality box rings (between tiers 1-2 and 2-3), tier balustrades & vomitory tunnels
  for (const [r, y0, y1] of [[0.63, 7.5, 9.2], [0.78, 18.0, 21.0]]) {
    const suites = new THREE.Mesh(ellipticalTierGeometry({
      rxIn0: STADIUM_RX * (r - 0.006), rsIn0: STADIUM_RS * (r - 0.006), yIn0: y0,
      rxIn1: STADIUM_RX * (r - 0.006), rsIn1: STADIUM_RS * (r - 0.006), yIn1: y1,
      rxOut0: STADIUM_RX * (r + 0.014), rsOut0: STADIUM_RS * (r + 0.014), yOut0: y0,
      rxOut1: STADIUM_RX * (r + 0.014), rsOut1: STADIUM_RS * (r + 0.014), yOut1: y1,
      segs: 72
    }), suiteGlowMat);
    interiorGroup.add(suites);
    const balustrade = new THREE.Mesh(ellipticalTierGeometry({
      rxIn0: STADIUM_RX * (r + 0.01), rsIn0: STADIUM_RS * (r + 0.01), yIn0: y1,
      rxIn1: STADIUM_RX * (r + 0.01), rsIn1: STADIUM_RS * (r + 0.01), yIn1: y1 + 0.9,
      rxOut0: STADIUM_RX * (r + 0.014), rsOut0: STADIUM_RS * (r + 0.014), yOut0: y1,
      rxOut1: STADIUM_RX * (r + 0.014), rsOut1: STADIUM_RS * (r + 0.014), yOut1: y1 + 0.9,
      segs: 72
    }), concourseGlassMat);
    interiorGroup.add(balustrade);
  }
  const vomitoryMatrices = [];
  for (let n = 0; n < 16; n++) {
    const a = n * Math.PI / 8;
    for (const [r, y] of [[0.52, 2.2], [0.70, 13.4], [0.85, 29.0]]) {
      const vx = STADIUM_CX + STADIUM_RX * r * Math.cos(a);
      const vs = STADIUM_CS + STADIUM_RS * r * Math.sin(a);
      vomitoryMatrices.push(new THREE.Matrix4().makeRotationY(-a + Math.PI / 2).setPosition(vx, y, -vs));
    }
  }
  interiorGroup.add(instanced(new THREE.BoxGeometry(3.4, 2.6, 2.2), darkMetalMat, vomitoryMatrices, false, false));

  // Internal illuminated concourse core + floor slabs visible through outer glazed facade
  const concourseCore = new THREE.Mesh(ellipticalTierGeometry({
    rxIn0: STADIUM_RX - 5.2, rsIn0: STADIUM_RS - 5.2, yIn0: PODIUM_TOP_Y + 0.2,
    rxIn1: STADIUM_RX - 5.2, rsIn1: STADIUM_RS - 5.2, yIn1: 27.5,
    rxOut0: STADIUM_RX - 3.6, rsOut0: STADIUM_RS - 3.6, yOut0: PODIUM_TOP_Y + 0.2,
    rxOut1: STADIUM_RX - 3.6, rsOut1: STADIUM_RS - 3.6, yOut1: 27.5,
    segs: 64
  }), concourseCoreMat);
  group.add(concourseCore);
  for (const slabY of [16.4, 22.0, 27.2]) {
    group.add(new THREE.Mesh(ellipticalTierGeometry({
      rxIn0: STADIUM_RX - 4.0, rsIn0: STADIUM_RS - 4.0, yIn0: slabY,
      rxIn1: STADIUM_RX - 4.0, rsIn1: STADIUM_RS - 4.0, yIn1: slabY + 0.48,
      rxOut0: STADIUM_RX - 0.75, rsOut0: STADIUM_RS - 0.75, yOut0: slabY,
      rxOut1: STADIUM_RX - 0.75, rsOut1: STADIUM_RS - 0.75, yOut1: slabY + 0.48,
      segs: 64
    }), concreteMat));
  }

  // Outer Stadium glazed concourses (Levels 1, 2, 5) + layered louvered facade envelope + diagrid Y-fins
  const concourseGlass = new THREE.Mesh(ellipticalTierGeometry({
    rxIn0: STADIUM_RX - 1.1, rsIn0: STADIUM_RS - 1.1, yIn0: PODIUM_TOP_Y,
    rxIn1: STADIUM_RX - 1.1, rsIn1: STADIUM_RS - 1.1, yIn1: 27.6,
    rxOut0: STADIUM_RX - 0.6, rsOut0: STADIUM_RS - 0.6, yOut0: PODIUM_TOP_Y,
    rxOut1: STADIUM_RX - 0.6, rsOut1: STADIUM_RS - 0.6, yOut1: 27.6,
    segs: 72
  }), concourseGlassMat);
  group.add(concourseGlass);

  // Iconic upper acoustic louver belt (y = 31.5..48.0 m) + layered horizontal aluminium louver blades + glowing red eaves band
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
  for (let band = 0; band < 6; band++) {
    const f = (band + 0.5) / 6;
    const ly = 31.8 + f * 15.6;
    const flare = f * 2.5;
    group.add(new THREE.Mesh(ellipticalTierGeometry({
      rxIn0: STADIUM_RX + flare - 0.2, rsIn0: STADIUM_RS + flare - 0.2, yIn0: ly,
      rxIn1: STADIUM_RX + flare - 0.2, rsIn1: STADIUM_RS + flare - 0.2, yIn1: ly + 0.34,
      rxOut0: STADIUM_RX + flare + 0.62, rsOut0: STADIUM_RS + flare + 0.62, yOut0: ly - 0.14,
      rxOut1: STADIUM_RX + flare + 0.62, rsOut1: STADIUM_RS + flare + 0.62, yOut1: ly + 0.22,
      segs: 72
    }), brightMetalMat));
  }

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

  // Sliding-aperture Stadium roof canopy + translucent inner sky-band + radial steel roof trusses & catwalk
  const roofRing = new THREE.Mesh(ellipticalTierGeometry({
    rxIn0: STADIUM_RX * 0.48, rsIn0: STADIUM_RS * 0.42, yIn0: 47.6,
    rxIn1: STADIUM_RX * 0.48, rsIn1: STADIUM_RS * 0.42, yIn1: 49.4,
    rxOut0: STADIUM_RX + 3.5, rsOut0: STADIUM_RS + 3.5, yOut0: 46.8,
    rxOut1: STADIUM_RX + 3.5, rsOut1: STADIUM_RS + 3.5, yOut1: 48.8,
    segs: 72
  }), roofCladMat);
  roofRing.castShadow = true;
  roofRing.receiveShadow = true;
  group.add(roofRing);
  const translucentRing = new THREE.Mesh(ellipticalTierGeometry({
    rxIn0: STADIUM_RX * 0.37, rsIn0: STADIUM_RS * 0.32, yIn0: 47.8,
    rxIn1: STADIUM_RX * 0.37, rsIn1: STADIUM_RS * 0.32, yIn1: 48.4,
    rxOut0: STADIUM_RX * 0.48, rsOut0: STADIUM_RS * 0.42, yOut0: 47.6,
    rxOut1: STADIUM_RX * 0.48, rsOut1: STADIUM_RS * 0.42, yOut1: 48.6,
    segs: 72
  }), translucentRoofMat);
  interiorGroup.add(translucentRing);
  const roofTrussMatrices = [];
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * Math.PI * 2;
    const r0x = STADIUM_RX * 0.37, r0s = STADIUM_RS * 0.32;
    const r1x = STADIUM_RX * 0.98, r1s = STADIUM_RS * 0.98;
    const x0 = STADIUM_CX + r0x * Math.cos(a), s0 = STADIUM_CS + r0s * Math.sin(a);
    const x1 = STADIUM_CX + r1x * Math.cos(a), s1 = STADIUM_CS + r1s * Math.sin(a);
    const span = Math.hypot(x1 - x0, s1 - s0);
    const yaw = Math.atan2(-(s1 - s0), x1 - x0);
    const m = new THREE.Matrix4()
      .makeRotationY(yaw)
      .scale(new THREE.Vector3(span, 1.35, 0.55))
      .setPosition((x0 + x1) * 0.5, 46.8, -(s0 + s1) * 0.5);
    roofTrussMatrices.push(m);
  }
  interiorGroup.add(instanced(unitBox, archSteelMat, roofTrussMatrices, false, false));
  // Maintenance catwalk gantry along the inner roof oculus
  interiorGroup.add(new THREE.Mesh(ellipticalTierGeometry({
    rxIn0: STADIUM_RX * 0.375, rsIn0: STADIUM_RS * 0.325, yIn0: 45.9,
    rxIn1: STADIUM_RX * 0.375, rsIn1: STADIUM_RS * 0.325, yIn1: 46.3,
    rxOut0: STADIUM_RX * 0.395, rsOut0: STADIUM_RS * 0.345, yOut0: 45.9,
    rxOut1: STADIUM_RX * 0.395, rsOut1: STADIUM_RS * 0.345, yOut1: 46.3,
    segs: 64
  }), darkMetalMat));

  // ------------------------------------------------ 6. Wembley Arch (315 m span, 133 m apex, 22 deg north tilt)
  // Real triangular-cross-section 7.4 m dia tubular steel space-frame arch
  // leaning 22 deg north (-s -> +z in Three.js) across the north stand.
  const archHalfSpan = 157.5; // 315 m total span
  const tilt = (22 * Math.PI) / 180;
  const segments = 42; // 41 interior structural diaphragms between abutments
  const chordRadius = 0.62;
  const trussRadius = 3.7 - chordRadius;
  // The target is the outer crown after tilting, not the unrotated rise.
  const archApexAboveGround = (133 - 4 - 3.7) / Math.cos(tilt);

  const chordPts = [[], [], []];
  for (let i = 0; i <= segments; i++) {
    const u = (i / segments) * 2 - 1; // -1 .. +1
    const baseH = archApexAboveGround * (1 - Math.pow(Math.abs(u), 2.08));
    const ax = STADIUM_CX + u * archHalfSpan;
    const ay = Math.max(-0.5, baseH) * Math.cos(tilt);
    const as = STADIUM_CS - 6 - Math.max(-0.5, baseH) * Math.sin(tilt);
    const gradient=-2.08*archApexAboveGround*Math.sign(u)*Math.abs(u)**1.08;
    const tangent=new THREE.Vector3(archHalfSpan,gradient*Math.cos(tilt),gradient*Math.sin(tilt)).normalize();
    const vertical=new THREE.Vector3(0,1,0);
    vertical.addScaledVector(tangent,-vertical.dot(tangent)).normalize();
    const side=new THREE.Vector3().crossVectors(tangent,vertical);
    for(let k=0;k<3;k++){
      const angle=k*2*Math.PI/3;
      chordPts[k].push(new THREE.Vector3(ax,ay,-as)
        .addScaledVector(vertical,trussRadius*Math.cos(angle))
        .addScaledVector(side,trussRadius*Math.sin(angle)));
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
  const hoopGeo = new THREE.TorusGeometry(3.50, 0.20, 8, 24);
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
    if (i > 0) {
      tmpDir.subVectors(chordPts[0][i],chordPts[1][i]).cross(new THREE.Vector3().subVectors(chordPts[0][i],chordPts[2][i])).normalize();
      tmpQ.setFromUnitVectors(new THREE.Vector3(0, 0, 1), tmpDir);
      const center = chordPts[0][i].clone().add(chordPts[1][i]).add(chordPts[2][i]).multiplyScalar(1 / 3);
      hoopMatrices.push(new THREE.Matrix4().compose(center, tmpQ, tmpScale.set(1, 1, 1)));
    }
  }
  group.add(instanced(strutGeo, archSteelMat, strutMatrices, true, false));
  const rings=instanced(hoopGeo,archSteelMat,hoopMatrices,true,false);
  rings.name='Wembley arch · structural diaphragms';
  group.add(rings);
  const glowHoops = instanced(new THREE.TorusGeometry(3.50,.205,8,24), archNightGlowMat, hoopMatrices, false, false);
  if (glowHoops) {
    const initTint = new THREE.Color(3.2, 2.95, 3.8);
    for (let i = 0; i < glowHoops.count; i++) glowHoops.setColorAt(i, initTint);
    if (glowHoops.instanceColor) glowHoops.instanceColor.needsUpdate = true;
    group.add(glowHoops);
  }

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

  // Roof floodlight banks around the inner aperture & north podium entrance signage
  const floodMat = new THREE.MeshStandardMaterial({
    color: 0xeaf2ff, emissive: 0xfff5e4, emissiveIntensity: 0.35, roughness: 0.2
  });
  const floodMatrices = [];
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    const fx = STADIUM_CX + STADIUM_RX * 0.44 * Math.cos(a);
    const fs = STADIUM_CS + STADIUM_RS * 0.38 * Math.sin(a);
    const m = new THREE.Matrix4().makeRotationY(-a + Math.PI / 2).setPosition(fx, 47.2, -fs);
    floodMatrices.push(m);
  }
  const floodBanks = instanced(new THREE.BoxGeometry(7.2, 1.15, 0.75), floodMat, floodMatrices, false, false);
  if (floodBanks) group.add(floodBanks);

  const pitchFloods = [-1, 1].map(sx => {
    const light = new THREE.PointLight(0xfff5e4, 0, 210, 1.4);
    light.position.set(STADIUM_CX + sx * 42, 42, -STADIUM_CS);
    group.add(light);
    return light;
  });

  // North concourse entrance canopy lettering & turnstile pods (s = 656)
  const headerCanvas = document.createElement('canvas');
  headerCanvas.width = 1024; headerCanvas.height = 160;
  const hg = headerCanvas.getContext('2d');
  hg.fillStyle = '#141e2e'; hg.fillRect(0, 0, 1024, 160);
  hg.fillStyle = '#d61c24'; hg.fillRect(0, 0, 1024, 14);
  hg.fillStyle = '#ffffff'; hg.textAlign = 'center'; hg.textBaseline = 'middle';
  hg.font = 'bold 58px Arial';
  hg.fillText('W E M B L E Y   S T A D I U M', 512, 88, 920);
  const headerTex = new THREE.CanvasTexture(headerCanvas);
  headerTex.colorSpace = THREE.SRGBColorSpace;
  const headerSign = new THREE.Mesh(
    new THREE.PlaneGeometry(24, 3.6),
    new THREE.MeshStandardMaterial({ map: headerTex, emissiveMap: headerTex, emissive: 0xffffff, emissiveIntensity: 0.25, roughness: 0.4 })
  );
  headerSign.position.set(0, PODIUM_TOP_Y + 6.4, -654.2);
  group.add(headerSign);
  pushBox(darkMatrices, 0, PODIUM_TOP_Y + 4.4, 654.5, 25.0, 4.0, 0.5);
  pushBox(darkMatrices, 0, PODIUM_TOP_Y + 4.15, 652.8, 25.2, 0.32, 3.8);
  for (const tx of [-18, -12, -6, 6, 12, 18]) {
    pushBox(darkMatrices, tx, PODIUM_TOP_Y, 652.0, 0.34, 1.15, 1.45);
    pushBox(brightMatrices, tx, PODIUM_TOP_Y + 0.55, 651.2, 0.52, 0.14, 0.22);
    pushBox(glassMatrices, tx + (tx < 0 ? 1.4 : -1.4), PODIUM_TOP_Y + 0.08, 652.1, 1.1, 1.72, 0.08);
    pushBox(brightMatrices, tx, PODIUM_TOP_Y + 4.1, 652.4, 1.6, 0.05, 0.35);
  }
  // Glazed concourse entrance doors behind the north turnstile line
  for (const gx of [-14.5, -8.5, 0, 8.5, 14.5]) {
    pushBox(darkMatrices, gx, PODIUM_TOP_Y, 654.6, 3.6, 3.9, 0.24);
    pushBox(glassMatrices, gx, PODIUM_TOP_Y + 0.12, 654.45, 3.1, 3.45, 0.08);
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
    headerSign.material.emissiveIntensity = night ? 0.95 : 0.25;
    stepLedMat.emissiveIntensity = night ? 1.75 : 0.15;
  });

  root.add(group);
  let mode='everyday', elapsed=0, quality={detail:1};
  function syncModeMaterials(match) {
    const lt = match ? ledTexMatch : ledTexEveryday;
    const st = match ? screenTexMatch : screenTexEveryday;
    if (ledMat.map !== lt) {
      ledMat.map = ledMat.emissiveMap = lt;
      ledMat.needsUpdate = true;
    }
    if (screenMat.map !== st) {
      screenMat.map = screenMat.emissiveMap = st;
      screenMat.needsUpdate = true;
    }
    ledMat.emissiveIntensity = match ? 1.15 : 0.35;
    screenMat.emissiveIntensity = match ? 1.25 : 0.45;
    const bannerMat = match ? podiumBannerMatch : podiumBannerEveryday;
    for (const b of podiumBanners) b.mesh.material = bannerMat;
  }
  return { group, get mode(){return mode;},
    setMode(value){mode=value;syncModeMaterials(mode==='matchday');},
    setQuality(q){quality=q||{detail:1};},
    reset(){elapsed=0;},
    dispose(){
      elapsed=0;
      bowl.dispose();
      netTex.dispose();
      bmPlaqueTex.dispose();
      ledTexEveryday.dispose();
      ledTexMatch.dispose();
      screenTexEveryday.dispose();
      screenTexMatch.dispose();
      headerTex.dispose();
    },
    update(dt,camera,env){
      elapsed+=Math.min(.1,dt);
      const phase=(elapsed%52)/26;
      const run=THREE.MathUtils.smoothstep(phase>1?2-phase:phase,.10,.9);
      cabin.position.set(0,baseY+2+(.105+.79*run)*OLYMPIC_STEPS.riseTotal,
        -OLYMPIC_STEPS.sStart-(.105+.79*run)*OLYMPIC_STEPS.run);
      const match=mode==='matchday';
      syncModeMaterials(match);
      const wetness = Math.max(env?.rain || 0, env?.film || 0);
      pitchMat.roughness = 0.88 - 0.32 * wetness;
      pitchMat.color.setScalar(1.0 - 0.18 * wetness);
      concourseCoreMat.emissiveIntensity = env?.evening ? (match ? 1.75 : 1.15) : (match ? 0.36 : 0.16);
      suiteGlowMat.emissiveIntensity = env?.evening ? (match ? 2.1 : 0.95) : (match ? 0.65 : 0.25);
      translucentRoofMat.emissiveIntensity = env?.evening ? (match ? 0.85 : 0.25) : 0.14;
      const windAmp = (match ? 0.22 : 0.08) * (env?.wind || 1);
      const windFreq = match ? 3.2 : 1.6;
      for (const b of podiumBanners) {
        b.mesh.rotation.y = b.baseYaw + windAmp * Math.sin(elapsed * windFreq + b.seed);
      }
      const nearBowl = env?.zone === 'pitch' || Math.hypot(camera.position.x - STADIUM_CX, camera.position.z + STADIUM_CS) < 175;
      interiorGroup.visible = nearBowl;
      if (nearBowl) {
        const lightLevel = env?.evening ? (match ? 0.88 : 0.44) : 1.0;
        bowl.update(camera, quality, match, elapsed, lightLevel);
        for (let i = 0; i < cornerFlags.length; i++) {
          cornerFlags[i].rotation.y = (match ? 0.38 : 0.16) * (env?.wind || 1) * Math.sin(elapsed * (match ? 4.2 : 2.1) + i * 1.4);
        }
        if (match) {
          ledTexMatch.offset.x = (elapsed * 0.04) % 1;
        }
      }
      floodMat.emissiveIntensity = match ? (env?.evening ? 4.6 : 1.9) : (env?.evening ? 0.9 : 0.35);
      const floodPower = env?.zone === 'pitch' && (env?.evening || match) ? (env?.evening && match ? 780 : 310) : 0;
      for (const fl of pitchFloods) fl.intensity = floodPower;
      if(env?.evening && glowHoops){
        for(let i=0;i<glowHoops.count;i++){
          const red=match?Math.pow(.5+.5*Math.cos(i*.52-elapsed*1.35),2):0;
          glowHoops.setColorAt(i,glowTint.setRGB(3.2,2.95-red*2.9,3.8-red*3.68));
        }
        glowHoops.instanceColor.needsUpdate=true;
      }
    }
  };
}
