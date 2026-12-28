import * as THREE from 'three';
import { createWeather, forecasts } from './weather.js';
import { tickPhotoSurfaces } from './photoSurfaces.js';
import { buildResidences } from './residences.js';
import { buildOutlet } from './outlet.js';
import { buildOlympic2019 } from './olympic2019.js';
import { buildHotelFront } from './hotelFront.js';
import { buildFurniture } from './furniture.js';
import { createSurfaces } from './textures.js';
import { isMetricSurface, metricBoxes, groundContacts } from './surfaceBoxes.js';
import {
  STATION_TREAD,
  STATION_RISE,
  STATION_FLIGHT_STEPS,
  STATION_FLIGHT_LENGTH,
  STATION_LANDING,
  stationStairsY,
  terrainY
} from './coords.js';
import { addTerrain } from './terrain.js';
import { addStadium } from './stadium.js';
import { addWestPrecinct } from './westPrecinct.js';
import { addDistrictBuildings } from './buildings.js';
import { buildBakerStreetScene } from './bakerStreet.js';
import { addBakerLandmarks } from './bakerLandmarks.js';

export function stationGround(s) {
  return stationStairsY(s);
}

// Build a continuous terrain-draped promenade strip mesh with true metre UVs.
function drapedStripGeometry(xHalf, sMin, sMax, stepM = 6, tileMetres = 2.4, yOffset = 0.015) {
  const cols = 4;
  const rows = Math.max(2, Math.ceil((sMax - sMin) / stepM));
  const pos = [], norm = [], uv = [], idx = [];
  for (let j = 0; j <= rows; j++) {
    const s = sMin + (j / rows) * (sMax - sMin);
    for (let i = 0; i <= cols; i++) {
      const x = -xHalf + (i / cols) * (xHalf * 2);
      const y = terrainY(x, s) + yOffset;
      pos.push(x, y, -s);
      norm.push(0, 1, 0);
      uv.push(x / tileMetres, s / tileMetres);
    }
  }
  const stride = cols + 1;
  for (let j = 0; j < rows; j++) {
    for (let i = 0; i < cols; i++) {
      const a = j * stride + i, b = a + 1, c = a + stride, d = c + 1;
      idx.push(a, c, b, b, c, d);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(norm, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

export function build(scene, renderer) {
  const surfaces = createSurfaces(renderer);
  const S = surfaces.materials;
  scene.environment = surfaces.environment;
  scene.environmentIntensity = 0.42;

  // Single authoritative late-afternoon London sun calibrated with sky ratios
  // (diffuse/direct ~0.13-0.16 at 34.2 deg elevation; HDRI sun disc stripped from PMREM).
  const sun = new THREE.DirectionalLight(0xffd2a2, 3.25);
  const sunDirection = surfaces.sunDirection.clone().normalize();
  sun.position.copy(sunDirection).multiplyScalar(140);
  sun.castShadow = true;
  const coarsePointer = window.matchMedia?.('(any-pointer: coarse)').matches ?? false;
  const shadowResolution = coarsePointer ? 1024 : 2048;
  sun.shadow.mapSize.set(shadowResolution, shadowResolution);
  // The outdoor scene is static between broad player movements. Refresh the
  // focused map only when it needs to cover a new area or the lighting changes.
  sun.shadow.autoUpdate = false;
  sun.shadow.camera.near = 6;
  sun.shadow.camera.far = 260;
  sun.shadow.camera.left = -38;
  sun.shadow.camera.right = 38;
  sun.shadow.camera.top = 38;
  sun.shadow.camera.bottom = -38;
  sun.shadow.bias = -0.00012;
  sun.shadow.normalBias = 0.06;
  sun.shadow.intensity = 0.80;
  scene.add(sun, sun.target);

  const hemi = new THREE.HemisphereLight(0x8eb0cc, 0x6a6156, 0.20);
  scene.add(hemi);
  const ambient = new THREE.AmbientLight(0xb7c8dc, 0.015);
  scene.add(ambient);

  const lanterns = Array.from({ length: 7 }, () => {
    const light = new THREE.PointLight(0xffc98a, 0, 22, 2);
    scene.add(light);
    return light;
  });
  const shadowFocus = new THREE.Vector3();
  const shadowCandidate = new THREE.Vector3();
  const shadowRefitDistanceSq = 12 * 12;
  let hasShadowFocus = false;

  scene.fog = new THREE.FogExp2(0xc5d3dc, 0.00044);

  const night = new THREE.Group();
  night.name = 'night';
  night.visible = false;
  scene.add(night);

  const nightCallbacks = [];
  const registerNight = (fn) => nightCallbacks.push(fn);

  const glowMap = surfaces.glow;
  const bulbMaterial = new THREE.MeshBasicMaterial({ color: 0xfff0cd, toneMapped: false, fog: false });
  const poolMaterial = new THREE.MeshBasicMaterial({
    map: glowMap, color: 0xffd5a5, transparent: true, opacity: 0.24, depthWrite: false,
    blending: THREE.AdditiveBlending, toneMapped: false, fog: false
  });
  const haloMaterial = new THREE.MeshBasicMaterial({
    map: glowMap, color: 0xbcd4ff, transparent: true, opacity: 0.45, depthWrite: false,
    blending: THREE.AdditiveBlending, toneMapped: false, fog: false, side: THREE.DoubleSide
  });
  const lampHaloMaterial = new THREE.MeshBasicMaterial({
    map: glowMap, color: 0xffdfb5, transparent: true, opacity: 0.18, depthWrite: false,
    blending: THREE.AdditiveBlending, toneMapped: false, fog: false, side: THREE.DoubleSide
  });

  function paint(w, h, draw) {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    draw(c.getContext('2d'));
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  }

  scene.background = surfaces.sky;

  const blocks = [], walls = [], obj = new THREE.Object3D(), white = 0xfafcff, metal = 0x465368;
  function put(color, key) {
    obj.updateMatrix();
    blocks.push([obj.matrix.clone(), new THREE.Color(color), key]);
  }
  function box(x, y, s, w, h, d, c, key = 'paint', solid = false) {
    obj.position.set(x, y, -s);
    obj.scale.set(w, h, d);
    obj.rotation.set(0, 0, 0);
    put(c, key);
    if (solid) walls.push([x - w / 2 - 0.32, x + w / 2 + 0.32, s - d / 2 - 0.32, s + d / 2 + 0.32]);
  }
  const V = (x, y, s) => new THREE.Vector3(x, y, -s);
  function beam(a, b, r, c, key = 'paint') {
    obj.position.lerpVectors(a, b, 0.5);
    obj.lookAt(b);
    obj.scale.set(r, r, a.distanceTo(b) + r * 0.35);
    put(c, key);
  }
  function sign(x, y, s, w, h, text, color = '#142847', back = false) {
    const map = paint(512, 128, g => {
      g.fillStyle = color;
      g.fillRect(0, 0, 512, 128);
      g.fillStyle = 'white';
      g.font = '900 74px Arial';
      g.textAlign = 'center';
      g.fillText(text, 256, 91, 468);
    });
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map }));
    m.position.set(x, y, -s);
    if (back) m.rotation.y = Math.PI;
    scene.add(m);
    const halo = new THREE.Mesh(new THREE.PlaneGeometry(w * 1.55, h * 2.6), haloMaterial);
    halo.position.set(x, y, -s + (back ? 0.05 : -0.05));
    if (back) halo.rotation.y = Math.PI;
    night.add(halo);
  }

  // ------------------------------------------------ Major World Layers
  addTerrain({ root: scene, textures: surfaces });
  addStadium({ root: scene, textures: surfaces, registerNight });
  addWestPrecinct({ root: scene, textures: surfaces, registerNight });
  addDistrictBuildings({ root: scene, textures: surfaces, registerNight });

  buildResidences(scene, paint, S);
  const outlet = buildOutlet(scene, paint, S);
  walls.push(...outlet.walls);
  buildHotelFront(scene, surfaces, walls);
  buildOlympic2019(scene, surfaces, walls);

  // ------------------------------------------------ Olympic Way Promenade & Samovar Space
  // Open 33 m wide Staffordshire blue clay Ketley herringbone promenade following terrainY
  const ketleyMat = S['ketley-paving'].clone();
  ketleyMat.map = S['ketley-paving'].map.clone();
  ketleyMat.map.repeat.set(1, 1);
  ketleyMat.map.needsUpdate = true;
  if (S['ketley-paving'].normalMap) {
    ketleyMat.normalMap = S['ketley-paving'].normalMap.clone();
    ketleyMat.normalMap.repeat.set(1, 1);
    ketleyMat.normalMap.needsUpdate = true;
  }
  if (S['ketley-paving'].roughnessMap) {
    ketleyMat.roughnessMap = S['ketley-paving'].roughnessMap.clone();
    ketleyMat.roughnessMap.repeat.set(1, 1);
    ketleyMat.roughnessMap.needsUpdate = true;
  }
  const olympicProm = new THREE.Mesh(drapedStripGeometry(16.5, 17, 575, 5, 2.4, 0.015), ketleyMat);
  olympicProm.receiveShadow = true;
  scene.add(olympicProm);
  const dampPromenade = new THREE.Mesh(olympicProm.geometry, surfaces.dampMaterial);
  dampPromenade.renderOrder = 2;
  scene.add(dampPromenade);

  // Expanded Samovar Space plaza apron connecting Olympic Way head (s = 474..575) laterally
  const samovarGraniteMat = S.granite.clone();
  samovarGraniteMat.map = S.granite.map.clone();
  samovarGraniteMat.map.repeat.set(1, 1);
  samovarGraniteMat.map.needsUpdate = true;
  const samovarPlaza = new THREE.Mesh(drapedStripGeometry(74, 474, 622, 6, 3.6, 0.008), samovarGraniteMat);
  samovarPlaza.receiveShadow = true;
  scene.add(samovarPlaza);

  // Light transverse Portuguese granite accent courses across Olympic Way every 12 m
  for (let s = 24; s < 572; s += 12) {
    if (Math.abs(s - 230) < 7) continue;
    const bandY = terrainY(0, s) + 0.024;
    box(0, bandY, s, 33, 0.016, 0.65, 0xffffff, 'banding');
  }

  // Fulton Road crossing beacons & tactile strips along terrainY
  const fultonY = terrainY(0, 230);
  for (const s of [225, 230, 235]) {
    box(0, terrainY(0, s) + 0.032, s, 32, 0.02, 0.9, s === 230 ? 0xb7b9b9 : 0xe6bf73, 'paint-matte');
  }
  for (let x = -14; x <= 14; x += 2) {
    for (const s of [226, 234]) box(x, fultonY + 0.034, s, 0.5, 0.01, 0.13, white, 'paint-matte');
  }

  // ------------------------------------------------ Wembley Park Station 2006 Rebuild & Open-Air Cutting
  // Ticket hall & overbridge concourse at y = 5.0 m spanning Bridge Rd A4089
  box(0, 8.6, -7, 48, 7.2, 8, 0xdedad2, 'render');
  box(0, 5.03, -1.4, 38, 0.12, 3.2, 0xcacdd2, 'granite');
  for (const bx of [-9.2, 9.2]) {
    box(bx, 6.85, -2.58, 6.2, 3.3, 0.1, 0x2c3f4c, 'glass-dark');
    for (let m = -3; m <= 3; m += 1.55) box(bx + m, 6.85, -2.54, 0.1, 3.3, 0.08, metal, 'metal');
    box(bx, 8.55, -2.56, 6.4, 0.16, 0.28, metal, 'metal');
  }
  box(0, 6.85, -2.58, 11.2, 3.3, 0.1, 0x243746, 'glass-dark');
  box(0, 6.85, -2.66, 4.6, 2.9, 0.08, 0x182b38, 'glass-dark');
  for (const x of [-2.35, 0, 2.35]) box(x, 6.85, -2.72, 0.12, 3.05, 0.08, metal, 'metal');
  box(0, 9.55, -2.55, 23, 0.72, 0.32, 0x123c91, 'metal-dark');
  sign(0, 9.55, -2.36, 19, 0.5, 'WEMBLEY PARK STATION', '#123c91', true);
  sign(0, 12.6, -7, 25, 1.35, 'WEMBLEY PARK', '#102d54', true);
  // Sweeping silver auxiliary barrel-vault wave roof over the 2006 hall
  const canopyRoof = new THREE.Mesh(
    new THREE.CylinderGeometry(28, 28, 18, 24, 1, true, Math.PI * 0.22, Math.PI * 0.56),
    S['metal-bright']
  );
  canopyRoof.rotation.set(Math.PI / 2, 0, Math.PI / 2);
  canopyRoof.scale.set(0.35, 1, 1);
  canopyRoof.position.set(0, 1.8, -7);
  canopyRoof.castShadow = true;
  scene.add(canopyRoof);
  for (const cx of [-19, 19]) {
    for (const s of [-11, -2.5]) box(cx, 4.7, s, 0.28, 9.4, 0.28, metal, 'metal');
  }
  const turret = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 2.5, 24, 48), S['render-ivory']);
  turret.position.set(20.5, 12, -2.0);
  scene.add(turret);
  const turretBase = new THREE.Mesh(new THREE.CylinderGeometry(3, 3.4, 1.6, 48), S.stone);
  turretBase.position.set(20.5, terrainY(20.5, -2) - 0.1, -2.0);
  scene.add(turretBase);

  // Bridge Rd overbridge deck flanking left & right of station hall
  box(0, 4.6, -8, 110, 0.85, 16, 0x6b7075, 'asphalt');

  // Open-air Wembley Park Station 3 island platforms & 6 tracks in cutting north of Bridge Rd (y = -1.5 m)
  for (const ix of [-14.2, 0, 14.2]) {
    const platS = -82;
    const platX = ix - 0.19 * 64;
    box(platX, -1.05, platS, 5.1, 0.9, 126, 0x9e9d97, 'stone');
    box(platX, 2.6, platS + 10, 4.2, 0.14, 72, 0xb8c0c8, 'metal-bright');
    for (let k = -24; k <= 36; k += 12) {
      box(platX, 0.8, platS + k, 0.22, 3.5, 0.22, 0x3b4249, 'metal-dark');
    }
  }
  for (const tx of [-18.2, -10.2, -4, 4, 10.2, 18.2]) {
    box(tx - 0.19 * 64, -1.42, -82, 1.5, 0.12, 130, 0x6c7278, 'metal-dark');
  }
  // Parked 6-car train glimpsed from Bridge Rd overpass
  box(-4 - 0.19 * 64, -0.1, -76, 2.75, 2.7, 116, 0xd4d8dc, 'metal-bright');
  box(-4 - 0.19 * 64, -0.9, -76, 2.78, 0.56, 116.2, 0x1e355b, 'paint-matte');

  // Three shallow station approach stair flights (y = 5.0 -> 0.0)
  const stairWidth = 22.4;
  const flightLength = STATION_FLIGHT_LENGTH;
  for (let flight = 0; flight < 3; flight++) {
    const start = flight * (flightLength + STATION_LANDING);
    for (let step = 0; step < STATION_FLIGHT_STEPS; step++) {
      const s = start + step * STATION_TREAD;
      const top = 5 - (flight * STATION_FLIGHT_STEPS + step + 1) * STATION_RISE;
      const base = terrainY(0, s + STATION_TREAD * 0.5) - 0.4;
      box(0, (top + base) * 0.5, s + STATION_TREAD / 2, stairWidth, top - base, STATION_TREAD + 0.03, 0xc8c7c1, 'granite');
      box(0, top + 0.02, s + STATION_TREAD - 0.035, stairWidth, 0.035, 0.07, 0xd5cdb7, 'stone');
    }
    const flightTop = 5 - flight * STATION_FLIGHT_STEPS * STATION_RISE;
    const flightBottom = flightTop - STATION_FLIGHT_STEPS * STATION_RISE;
    for (const x of [-9.6, -6.4, -3.2, 3.2, 6.4, 9.6]) {
      beam(V(x, flightTop + 1.05, start), V(x, flightBottom + 1.05, start + flightLength), 0.075, 0xaeb8bf, 'metal-bright');
      beam(V(x, flightTop + 0.45, start), V(x, flightBottom + 0.45, start + flightLength), 0.045, metal, 'metal');
      for (let post = 0; post <= STATION_FLIGHT_STEPS; post += 2) {
        const y = flightTop - post * STATION_RISE;
        const at = start + post * STATION_TREAD;
        box(x, y + 0.52, at, 0.075, 1.04, 0.075, metal, 'metal');
      }
      walls.push([x - 0.13, x + 0.13, start, start + flightLength]);
    }
    if (flight < 2) {
      const landingStart = start + flightLength;
      const landingLevel = flightBottom;
      const base = terrainY(0, landingStart + STATION_LANDING * 0.5) - 0.4;
      box(0, (landingLevel + base) * 0.5, landingStart + STATION_LANDING / 2, stairWidth, landingLevel - base, STATION_LANDING + 0.04, 0xc8c7c1, 'granite');
      box(0, landingLevel + 0.025, landingStart + STATION_LANDING - 0.14, stairWidth - 0.3, 0.035, 0.08, 0xd5cdb7, 'stone');
    }
  }

  // ------------------------------------------------ Street Furniture, Baker Street & Night Lamps
  const furniture = buildFurniture(scene, surfaces);
  walls.push(...furniture.walls);

  const bakerStreet = buildBakerStreetScene(scene, surfaces);
  walls.push(...bakerStreet.walls);
  furniture.lamps.push(...bakerStreet.lamps);
  // 221B, Madame Tussauds, the Holmes statue and 55 Baker Street fill the
  // frontages the street block left open; see docs/world-audit.md.
  addBakerLandmarks(scene, S, walls);

  if (furniture.lamps.length) {
    const quad = new THREE.PlaneGeometry(1, 1);
    const matrix = new THREE.Matrix4();
    const flat = new THREE.Matrix4().makeRotationX(-Math.PI / 2);
    const across = new THREE.Matrix4().makeRotationY(Math.PI / 2);
    const bulbs = new THREE.InstancedMesh(new THREE.SphereGeometry(0.16, 16, 12), bulbMaterial, furniture.lamps.length);
    const pools = new THREE.InstancedMesh(quad, poolMaterial, furniture.lamps.length);
    const halos = new THREE.InstancedMesh(quad, lampHaloMaterial, furniture.lamps.length * 2);
    pools.renderOrder = 3;
    halos.renderOrder = 4;
    furniture.lamps.forEach(([x, s, y0, headY], i) => {
      bulbs.setMatrixAt(i, matrix.makeTranslation(x, headY, -s));
      pools.setMatrixAt(i, matrix.makeTranslation(x, y0 + 0.05, -s)
        .multiply(flat).multiply(new THREE.Matrix4().makeScale(24, 24, 1)));
      halos.setMatrixAt(i * 2, matrix.makeTranslation(x, headY, -s)
        .multiply(new THREE.Matrix4().makeScale(2.5, 2.5, 1)));
      halos.setMatrixAt(i * 2 + 1, matrix.makeTranslation(x, headY, -s)
        .multiply(across).multiply(new THREE.Matrix4().makeScale(2.5, 2.5, 1)));
    });
    for (const mesh of [bulbs, pools, halos]) {
      mesh.instanceMatrix.setUsage(THREE.StaticDrawUsage);
      mesh.computeBoundingSphere();
      night.add(mesh);
    }
  }

  // ------------------------------------------------ Lighting, Weather & Eye Adaptation
  const streetFog = scene.fog;
  const indoorBackdrop = new THREE.Color(0xb7c4cc);
  let evening = false, lightContext = null, lightRotation = 0, targetExposure = 1;

  function setNightVisible(visible) {
    night.visible = !!visible;
  }

  const weather = createWeather(scene, surfaces, furniture.shadows);
  let mode = forecasts[0];
  function setWeather(next) {
    mode = next;
    surfaces.dampMaterial.opacity = next.wet ? 0.92 : 0.18;
    lightContext = null;
  }
  function setSeason(next) {
    weather.setSeason(next);
    lightContext = null;
  }
  let windowLight = false;
  function aimSun(direction) {
    sunDirection.copy(direction).normalize();
  }
  function placeSun(camera, force = false) {
    if (camera) shadowCandidate.copy(camera.position);
    else shadowCandidate.set(4, 1.6, -430);
    shadowCandidate.y = terrainY(shadowCandidate.x, -shadowCandidate.z) + 1.4;

    const dx = shadowCandidate.x - shadowFocus.x;
    const dz = shadowCandidate.z - shadowFocus.z;
    const dy = shadowCandidate.y - shadowFocus.y;
    if (!hasShadowFocus || force || dx * dx + dz * dz > shadowRefitDistanceSq || Math.abs(dy) > 3) {
      const texel = 76 / sun.shadow.mapSize.x;
      shadowFocus.copy(shadowCandidate);
      shadowFocus.x = Math.round(shadowFocus.x / texel) * texel;
      shadowFocus.z = Math.round(shadowFocus.z / texel) * texel;
      sun.target.position.copy(shadowFocus);
      sun.position.copy(shadowFocus).addScaledVector(sunDirection, 140);
      sun.target.updateMatrixWorld();
      sun.shadow.needsUpdate = true;
      hasShadowFocus = true;
    }
  }
  function placeLanterns(camera, on) {
    if (!on || !camera || !furniture.lamps.length) {
      for (const light of lanterns) light.intensity = 0;
      return;
    }
    const px = camera.position.x, pz = camera.position.z;
    const near = furniture.lamps
      .map(([x, s, y0, headY]) => ({ x, s, y0, headY, d: (x - px) ** 2 + (-s - pz) ** 2 }))
      .sort((a, b) => a.d - b.d)
      .slice(0, lanterns.length);
    lanterns.forEach((light, i) => {
      const lamp = near[i];
      if (!lamp || lamp.d > 2000) { light.intensity = 0; return; }
      light.position.set(lamp.x, lamp.headY - 0.5, -lamp.s);
      light.intensity = 110;
    });
  }
  function updateLighting(dt, place = 'street', rotation = 0, daylight = false, ground = 0, shelter, camera = null) {
    const lightingChanged = place !== lightContext || rotation !== lightRotation || windowLight !== daylight;
    if (lightingChanged) {
      windowLight = daylight;
      lightContext = place;
      lightRotation = rotation;
      const inside = place === 'lobby' || place === 'suite' || place === 'train' || place === 'platform';
      const courtyard = place === 'courtyard';
      scene.userData.closeInterior = place === 'suite' || place === 'lobby';
      sun.visible = !inside && !(courtyard && daylight);
      scene.environmentRotation.y = inside ? rotation + (place === 'lobby' ? Math.PI : 0) : 0;
      if (inside) {
        scene.environment = surfaces.indoorEnvironment();
        scene.environmentIntensity = daylight ? 0.5 : 0.95;
        scene.background = indoorBackdrop;
        scene.fog = null;
        hemi.color.setHex(0xfff4e3);
        hemi.groundColor.setHex(0x9e9589);
        hemi.intensity = 0.22;
        ambient.color.setHex(0xfff8ef);
        ambient.intensity = 0.05;
        targetExposure = place === 'suite' ? 1.18 : 1.12;
        night.visible = false;
      } else {
        const nightEnv = evening ? surfaces.nightEnvironment() : null;
        if (courtyard) night.visible = false;
        scene.background = evening ? nightEnv.sky : surfaces.sky;
        scene.environment = evening ? nightEnv.target.texture : surfaces.environment;
        scene.environmentIntensity = evening ? 0.42 : 0.42;
        scene.fog = streetFog;
        if (evening) {
          sun.color.setHex(0x9eb4d8);
          sun.intensity = 0.2;
          aimSun(nightEnv.sunDirection);
          hemi.color.setHex(0x3d4e68);
          hemi.groundColor.setHex(0x5c4636);
          hemi.intensity = 0.22;
          ambient.color.setHex(0x9baccc);
          ambient.intensity = 0.04;
          streetFog.color.setHex(0x1a2636);
          streetFog.density = 0.00068;
          targetExposure = 1.22;
        } else {
          sun.color.setHex(0xffd2a2);
          sun.intensity = 3.25;
          aimSun(surfaces.sunDirection);
          hemi.color.setHex(0x8eb0cc);
          hemi.groundColor.setHex(0x6a6156);
          hemi.intensity = 0.20;
          ambient.color.setHex(0xb7c8dc);
          ambient.intensity = 0.015;
          streetFog.color.setHex(0xc5d3dc);
          streetFog.density = 0.00044;
          targetExposure = 1.05;
        }
        weather.light(mode, evening, streetFog, sun, hemi);
      }
      sun.shadow.needsUpdate = true;
    }
    const insideNow = place === 'lobby' || place === 'suite' || place === 'train' || place === 'platform';
    sun.castShadow = sun.visible && !evening && !insideNow;
    sun.shadow.intensity = mode.wet ? 0.36 : 0.80;
    placeSun(camera, lightingChanged);
    placeLanterns(camera, evening && place === 'street');
    const exposedWetness = mode.wet && (place === 'street' || place === 'courtyard') ? 1 : 0;
    tickPhotoSurfaces(dt, sunDirection, exposedWetness);
    weather.update(dt, mode, place, evening, ground, shelter, camera);
    const exposure = renderer.toneMappingExposure;
    const rate = targetExposure > exposure ? 1.8 : 4;
    renderer.toneMappingExposure += (targetExposure - exposure) * (1 - Math.exp(-dt * rate));
  }

  function setEvening(on) {
    evening = !!on;
    night.visible = evening;
    if (furniture.shadows) furniture.shadows.visible = !evening;
    furniture.setNight?.(evening);
    for (const fn of nightCallbacks) fn(evening);
    for (const [key, strength] of [['window-warm', 1.15], ['window-cool', 0.9]]) {
      const pane = S[key];
      pane.visible = evening;
      pane.emissiveIntensity = evening ? strength : 0;
      pane.opacity = evening ? 1 : 0;
    }
    lightContext = null;
    updateLighting(0);
  }

  const grouped = new Map();
  for (const entry of blocks) {
    let list = grouped.get(entry[2]);
    if (!list) grouped.set(entry[2], list = []);
    list.push(entry);
  }
  for (const [key, entries] of grouped) {
    const material = S[key] || S.paint;
    if (isMetricSurface(key)) {
      const unit = new THREE.BoxGeometry();
      scene.add(metricBoxes(unit, material, entries));
      unit.dispose();
      continue;
    }
    const mesh = new THREE.InstancedMesh(new THREE.BoxGeometry(), material, entries.length);
    entries.forEach(([matrix, color], i) => {
      mesh.setMatrixAt(i, matrix);
      mesh.setColorAt(i, color);
    });
    mesh.instanceMatrix.setUsage(THREE.StaticDrawUsage);
    if (mesh.instanceColor) mesh.instanceColor.setUsage(THREE.StaticDrawUsage);
    mesh.computeBoundingSphere();
    scene.add(mesh);
  }

  const noCast = new Set([S.glass, S['glass-dark'], S['window-warm'], S['window-cool']]);
  scene.traverse((obj3d) => {
    if (!obj3d.isMesh || !obj3d.material?.isMeshStandardMaterial || obj3d.userData.noWorldShadows) return;
    obj3d.receiveShadow = true;
    obj3d.castShadow = obj3d !== olympicProm && obj3d !== samovarPlaza && !noCast.has(obj3d.material);
  });
  olympicProm.castShadow = false;
  samovarPlaza.castShadow = false;
  updateLighting(0);

  return { walls, furniture, surfaces, setEvening, setWeather, setSeason, setNightVisible, updateLighting };
}
