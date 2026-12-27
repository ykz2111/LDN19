import * as THREE from 'three';
import {buildResidences} from './residences.js';
import {buildOutlet} from './outlet.js';
import {buildOlympic2019} from './olympic2019.js';
import {buildFurniture} from './furniture.js';
import {createSurfaces} from './textures.js';
import {isMetricSurface,metricBoxes,groundContacts} from './surfaceBoxes.js';

const STATION_TREAD = 0.46;
const STATION_RISE = 5 / 36;
const STATION_FLIGHT_STEPS = 12;
const STATION_FLIGHT_LENGTH = STATION_TREAD * STATION_FLIGHT_STEPS;
const STATION_LANDING = 1;

export function stationGround(s) {
  if (s < 0) return 5;
  const flightStride = STATION_FLIGHT_LENGTH + STATION_LANDING;
  const totalLength = STATION_FLIGHT_LENGTH * 3 + STATION_LANDING * 2;
  if (s >= totalLength) return 0;
  const flight = Math.min(2, Math.floor(s / flightStride));
  const local = s - flight * flightStride;
  if (local >= STATION_FLIGHT_LENGTH) return 5 - (flight + 1) * STATION_FLIGHT_STEPS * STATION_RISE;
  const step = Math.min(STATION_FLIGHT_STEPS - 1, Math.floor(local / STATION_TREAD));
  return 5 - (flight * STATION_FLIGHT_STEPS + step + 1) * STATION_RISE;
}

// Metres south from the station forecourt, west positive x. Approximate alignment:
// © OpenStreetMap contributors (openstreetmap.org/copyright), way 287131757,
// relation 12942437; wembleypark.com/olympicsteps/ and Yellow 25 guide.
// Original geometry and canvas artwork; visual refs Commons Olympic Way 2024-04-15,
// At London 2025 820 and Harry Styles LoT-16623 Olympic Steps. Turn simplified.

/// A merged mesh per surface, with UVs measured in metres.
///
/// The large masses of the street are 30 m long and 40 m tall. A BoxGeometry's
/// UVs run 0..1 on every face whatever its size, so a brick map on one stretches
/// its courses out of all proportion. Here the UV is written from the face's own
/// dimensions instead, so one texture unit is one metre whichever way the wall
/// runs, and a merged mesh keeps a whole row of buildings at one draw call.
function slabLibrary(scene, materials) {
  const library = new Map(), footprints = [];
  const _v = new THREE.Vector3();

  function pushBox(target, cx, cy, cz, w, h, d) {
    const hx = w / 2, hy = h / 2, hz = d / 2;
    const faces = [
      [[1, 0, 0], [0, 0, -1], [0, 1, 0], d, h, [hx, 0, 0]],
      [[-1, 0, 0], [0, 0, 1], [0, 1, 0], d, h, [-hx, 0, 0]],
      [[0, 1, 0], [1, 0, 0], [0, 0, -1], w, d, [0, hy, 0]],
      [[0, -1, 0], [1, 0, 0], [0, 0, 1], w, d, [0, -hy, 0]],
      [[0, 0, 1], [1, 0, 0], [0, 1, 0], w, h, [0, 0, hz]],
      [[0, 0, -1], [-1, 0, 0], [0, 1, 0], w, h, [0, 0, -hz]]
    ];
    for (const [n, ua, va, us, vs, off] of faces) {
      const base = target.positions.length / 3;
      for (const [su, sv] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
        _v.set(
          cx + off[0] + ua[0] * su * us / 2 + va[0] * sv * vs / 2,
          cy + off[1] + ua[1] * su * us / 2 + va[1] * sv * vs / 2,
          cz + off[2] + ua[2] * su * us / 2 + va[2] * sv * vs / 2
        );
        target.positions.push(_v.x, _v.y, _v.z);
        target.normals.push(n[0], n[1], n[2]);
        target.uvs.push((su + 1) / 2 * us, (sv + 1) / 2 * vs);
      }
      target.indices.push(base, base + 1, base + 2, base, base + 2, base + 3);
    }
  }

  return {
    add(key, x, y, s, w, h, d) {
      let target = library.get(key);
      if (!target) library.set(key, target = { positions: [], normals: [], uvs: [], indices: [] });
      pushBox(target, x, y, -s, w, h, d);
      if (Math.abs(y - h / 2) < .01 && h > 5 && w > 8 && d > 5) {
        footprints.push([[x - w / 2, s - d / 2], [x + w / 2, s - d / 2],
          [x + w / 2, s + d / 2], [x - w / 2, s + d / 2]]);
      }
    },
    flush() {
      for (const [key, data] of library) {
        const geometry = new THREE.BufferGeometry();
        geometry.setAttribute('position', new THREE.Float32BufferAttribute(data.positions, 3));
        geometry.setAttribute('normal', new THREE.Float32BufferAttribute(data.normals, 3));
        geometry.setAttribute('uv', new THREE.Float32BufferAttribute(data.uvs, 2));
        geometry.setIndex(data.indices);
        geometry.computeBoundingSphere();
        scene.add(new THREE.Mesh(geometry, materials[key] || materials.concrete));
      }
      library.clear();
      if (footprints.length) scene.add(groundContacts(footprints));
      footprints.length = 0;
    }
  };
}

export function build(scene, renderer) {
  const surfaces = createSurfaces(renderer);
  const S = surfaces.materials;
  scene.environment = surfaces.environment;
  scene.environmentIntensity = 1.05;

  // A low late-afternoon London sun from the west-north-west and a sky that
  // carries the weather: one directional light, one weak fill from the sky, and
  // the rest of the ambient term arriving as image-based light through the
  // environment map. Nothing casts a shadow — the sun is fixed, so every
  // shadow in the world is baked once into a contact decal instead.
  const sun = new THREE.DirectionalLight(0xffeedd, 3.35);
  sun.position.copy(surfaces.sunDirection).multiplyScalar(260);
  scene.add(sun);
  const hemi = new THREE.HemisphereLight(0xd2e2f2, 0x8d8578, 0.5);
  scene.add(hemi);
  const ambient = new THREE.AmbientLight(0xffffff, 0.1);
  scene.add(ambient);

  // Thinner air than the old fog: the arch and the stadium roof stay legible
  // from the station forecourt, and the haze that remains matches the sky's own
  // horizon band so the two do not seam.
  // Denser aerial perspective now carries the boulevard haze, with the
  // composite's low ground mist adding the height falloff near the paving.
  scene.fog = new THREE.FogExp2(0xcfdbe2, 0.00125);

  // ---------------------------------------------------------------- evening
  // Everything that exists only after dark hangs off one group: the lit panes
  // belong to the façades, but the bulbs in the lamp heads, the pools they throw
  // on the paving, the haloes round the signs and the floodlit arch are added
  // here and switched on together.
  const night = new THREE.Group();
  night.name = 'night';
  night.visible = false;
  scene.add(night);

  const glowMap = surfaces.glow;
  const bulbMaterial = new THREE.MeshBasicMaterial({ color: 0xfff0cd, toneMapped: false, fog: false });
  const poolMaterial = new THREE.MeshBasicMaterial({
    map: glowMap, color: 0xffd5a5, transparent: true, opacity: 0.24, depthWrite: false,
    blending: THREE.AdditiveBlending, toneMapped: false, fog: false
  });
  const archMaterial = new THREE.MeshBasicMaterial({
    color: new THREE.Color(0xf4f9ff).multiplyScalar(1.9), toneMapped: false
  });
  const haloMaterial = new THREE.MeshBasicMaterial({
    map: glowMap, color: 0xbcd4ff, transparent: true, opacity: 0.45, depthWrite: false,
    blending: THREE.AdditiveBlending, toneMapped: false, fog: false, side: THREE.DoubleSide
  });
  // The warm bloom standing around a lit lantern. Crossed cards rather than a
  // camera-facing sprite, so it costs nothing per frame and still holds from
  // any side of the street.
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

  // An infinite equirectangular background uses the same sampling convention
  // as the reflection map. A UV-mapped sphere mirrored the sun and moved its
  // horizon as the player walked toward its edge.
  scene.background = surfaces.sky;

  const blocks = [], walls = [], obj = new THREE.Object3D(), white = 0xfafcff, metal = 0x465368;
  const slabs = slabLibrary(scene, S);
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
  // The arch is floodlit after dark, so it gets a second set of tubes just clear
  // of the steel, lit from within and hidden by day.
  const litBeams = [];
  function floodlit(a, b, r) {
    obj.position.lerpVectors(a, b, 0.5);
    obj.lookAt(b);
    // A shade proud of the steel it lights and a touch longer, so the glowing
    // skin never z-fights the beam at a joint.
    obj.scale.set(r * 1.08, r * 1.08, a.distanceTo(b) + r * 0.7);
    obj.updateMatrix();
    litBeams.push(obj.matrix.clone());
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
    // The halo that makes the same sign read as illuminated once the light goes.
    const halo = new THREE.Mesh(new THREE.PlaneGeometry(w * 1.55, h * 2.6), haloMaterial);
    halo.position.set(x, y, -s + (back ? 0.05 : -0.05));
    if (back) halo.rotation.y = Math.PI;
    night.add(halo);
  }
  function sideSign(x, y, s, w, h, text) {
    const map = paint(512, 128, g => {
      g.fillStyle = '#173c68';
      g.fillRect(0, 0, 512, 128);
      g.fillStyle = 'white';
      g.font = '900 72px Arial';
      g.textAlign = 'center';
      g.fillText(text, 256, 90, 468);
    });
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map, side: THREE.DoubleSide }));
    mesh.position.set(x, y, -s);
    mesh.rotation.y = Math.PI / 2;
    scene.add(mesh);
  }

  buildResidences(scene, paint, S);
  // The London Designer Outlet's late-2019 first row on the Lakeside Way
  // approach from Wembley Park Boulevard (evidence record: OUTLET.md).
  const outlet = buildOutlet(scene, paint, S);
  walls.push(...outlet.walls);

  // Novotel London Wembley. The outline is the OSM relation 12937134, converted
  // with the same local projection documented in RESIDENCES.md. OSM lists 36 m
  // height and 10 levels; the hotel node notes levels 0, M and 1–10. This is a
  // solid massing pass: façade bays and the entrance sign are visual estimates.
  const novotelOutline = [
    [-43.21, 158.33], [-39.16, 158.45], [-25.00, 158.68], [-25.01, 189.51],
    [-25.08, 223.47], [-42.61, 206.05], [-43.12, 172.65], [-43.26, 160.71]
  ];
  const hotelShape = new THREE.Shape();
  novotelOutline.forEach(([x, s], i) => i ? hotelShape.lineTo(x, s) : hotelShape.moveTo(x, s));
  hotelShape.closePath();
  const hotelGeometry = new THREE.ExtrudeGeometry(hotelShape, { depth: 36, bevelEnabled: false, curveSegments: 32 });
  hotelGeometry.rotateX(-Math.PI / 2);
  const hotel = new THREE.Mesh(hotelGeometry, S['render-ivory']);
  hotel.name = 'Novotel London Wembley massing';
  scene.add(hotel);

  // This world's collision list is axis-aligned. Keep the measured-outline
  // bounds solid, with the same small clearance used by the other street walls.
  const hotelXs = novotelOutline.map(point => point[0]);
  const hotelSs = novotelOutline.map(point => point[1]);
  walls.push([
    Math.min(...hotelXs) - 0.32, Math.max(...hotelXs) + 0.32,
    Math.min(...hotelSs) - 0.32, Math.max(...hotelSs) + 0.32
  ]);

  // Repeated glazing gives the 36 m hotel tower a readable scale from Olympic Way.
  for (let floor = 0; floor < 10; floor++) {
    const y = 5.1 + floor * 3.05;
    for (let bay = 0; bay < 15; bay++) {
      const s = 162.5 + bay * 4.05;
      const tint = [0x5f7886, 0x8299a4, 0x485e6d][(floor * 7 + bay * 3) % 3];
      box(-24.96, y, s, 0.06, 2.26, 2.55, 0x33414c, 'metal-dark');
      box(-24.91, y, s, 0.04, 2.02, 2.28, tint, 'glass');
    }
  }
  for (let bay = 0; bay < 14; bay++) {
    const s = 163 + bay * 4.1;
    box(-24.96, 1.9, s, 0.06, 2.55, 3.3, 0x304653, 'glass-dark');
  }
  box(-24.79, 1.85, 195.5, 0.34, 3.3, 4.2, 0x1e3544, 'glass-dark');
  box(-24.7, 3.65, 195.5, 1.15, 0.22, 7.2, 0x243d50, 'metal-dark');
  sideSign(-24.86, 4.55, 195.5, 5.8, 0.86, 'NOVOTEL');

  // The late-2019 Olympic Way markets and shops: BOXPARK Wembley, Wembley Park
  // Market, the Novotel door and Butlers at 9 Olympic Way, Sainsbury's Local in
  // Brent Civic Centre, and Tesco Express off Lakeside Way (MARKETS.md).
  buildOlympic2019(scene, surfaces, walls);

  // The promenade floor. A 3.6 m tile of six-by-four flags keeps the joints
  // about 600 mm apart at any distance, and anisotropy keeps them from smearing
  // into stripes underfoot.
  const paving = S['paving-floor'];
  paving.map.repeat.set(1600 / 3.6, 1600 / 3.6);
  if (paving.normalMap) paving.normalMap.repeat.copy(paving.map.repeat);
  if (paving.roughnessMap) paving.roughnessMap.repeat.copy(paving.map.repeat);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(1600, 1600), paving);
  floor.rotation.x = -Math.PI / 2;
  floor.position.set(0, 0, -300);
  scene.add(floor);

  // Damp and dry patches over the whole promenade: a 64 m drift of tone that
  // stops the tiled floor repeating visibly all the way to the stadium.
  const damp = new THREE.Mesh(new THREE.PlaneGeometry(1600, 1600), surfaces.dampMaterial);
  damp.rotation.x = -Math.PI / 2;
  damp.position.set(0, 0.0035, -300);
  damp.renderOrder = 2;
  scene.add(damp);

  // Lighter banding courses across the walk, laid every 12 m as in the
  // reference views.
  for (let s = 18; s < 490; s += 12) box(0, 0.008, s, 33, 0.016, 0.62, 0xffffff, 'banding');

  // Wembley Park's raised ticket hall and deep station canopy sit above the
  // broad stair flights that lead down to Olympic Way.
  slabs.add('render', 0, 8.6, -6, 48, 7.2, 6);
  box(0, 5.03, -1.4, 34, 0.08, 2.8, 0xcacdd2, 'granite');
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
  sign(0, 13.05, -6, 25, 1.35, 'WEMBLEY PARK', '#102d54', true);
  slabs.add('render-ivory', 0, 10.2, -6, 46, 0.5, 14);
  for (const cx of [-17, 17]) {
    for (const s of [-10, -2]) box(cx, 4.7, s, 0.24, 9.4, 0.24, metal, 'metal');
  }

  // Three shallow flights, two rest landings, and the dense stainless-steel
  // handrails that make the station staircase recognisable from Olympic Way.
  const stairWidth = 22.4;
  const flightLength = STATION_FLIGHT_LENGTH;
  for (let flight = 0; flight < 3; flight++) {
    const start = flight * (flightLength + STATION_LANDING);
    for (let step = 0; step < STATION_FLIGHT_STEPS; step++) {
      const s = start + step * STATION_TREAD;
      const top = 5 - (flight * STATION_FLIGHT_STEPS + step + 1) * STATION_RISE;
      box(0, top / 2, s + STATION_TREAD / 2, stairWidth, top, STATION_TREAD, 0xc8c7c1, 'granite');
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
      box(0, landingLevel / 2, landingStart + STATION_LANDING / 2, stairWidth, landingLevel, STATION_LANDING, 0xc8c7c1, 'granite');
      box(0, landingLevel + 0.025, landingStart + STATION_LANDING - 0.14, stairWidth - 0.3, 0.035, 0.08, 0xd5cdb7, 'stone');
    }
  }
  const turret = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 2.5, 24, 64), S['render-ivory']);
  turret.position.set(19, 12, -1.8);
  scene.add(turret);
  const turretBase = new THREE.Mesh(new THREE.CylinderGeometry(3, 3.4, 1.2, 64), S.stone);
  turretBase.position.set(19, 0.6, -1.8);
  scene.add(turretBase);

  for (const k of [-1, 1]) {
    box(k * 7, 0.009, 244, 0.36, 0.016, 495, 0x5c6165, 'granite');
    for (let i = 0; i < 10; i++) {
      // The station's west corner turret (x≈19, s≈1.8, 3.4 m base) stands on
      // the first west-side plot, so the first generic block starts at s 47.5.
      if (i === 0) continue;
      // BOXPARK Wembley's shed occupies the west-side plot at s 236.2–303.
      if (k > 0 && (i === 5 || i === 6)) continue;
      // Novotel London Wembley (x −43…−25, s 158…223) stands on the east-side
      // plots i 3–5, so the generic terrace stops clear of its outline.
      if (k < 0 && (i === 3 || i === 4 || i === 5)) continue;
      const westTrim = k > 0 && i === 4;   // ends at s 236, clear of BOXPARK
      const marketTrim = k < 0 && i === 7; // stops at s 347, clear of the market
      const reduced = i === 4 || i === 5 || (k < 0 && i === 1);
      const s = westTrim ? 222 : marketTrim ? 335.25
        : 22 + i * 46 + (reduced ? (i === 4 ? -5 : 5) : 0);
      const h = 18 + ((i * 7 + k + 4) % 6) * 4;
      const x = k * 30;
      const depth = westTrim ? 28 : marketTrim ? 23.5 : reduced ? 30 : 41;
      const extent = marketTrim ? 10 : reduced ? 12 : 18;
      // The blocks lining the boulevard: brick, buff stock and painted render,
      // each keeping the window rhythm of the elevation study.
      const wall = ['brick-buff', 'render', 'brick-red', 'brick-grey'][(i + k + 1 + 4) % 4];
      slabs.add(wall, x, h / 2, s, 26, h, depth);
      // Ground-floor shopfront band: dark metal, a continuous glass line, and
      // a canopy over the pavement.
      box(k * 16.8, 2, s, 0.5, 4, depth, 0x25394a, 'metal-dark');
      box(k * 16.5, 4, s, 1.5, 0.4, depth, white, 'metal-bright');
      box(k * 16.55, 2.1, s, 0.1, 3.4, depth - 1, 0x334a58, 'glass-dark');
      for (let j = -extent; j <= extent; j += 3) {
        box(k * 16.4, 2, s + j, 0.3, 4, 0.16, metal, 'metal');
        for (let y = 6; y < h - 1; y += 3.2) {
          const pane = (j + y) % 4 > 2 ? 0x52768d : 0x314757;
          box(k * 16.94, y, s + j, 0.2, 2.28, 1.86, pane, 'glass');
          // The student rooms above the shopfronts light up after dark.
          if ((Math.round(j + y * 3)) % 5 < 3) box(k * 16.82, y, s + j, 0.03, 2.06, 1.66, 0xffffff, (Math.round(y) % 3) ? 'window-warm' : 'window-cool');
          box(k * 16.8, y - 1.2, s + j, 0.5, 0.13, 2, white, 'stone');
        }
      }
    }
    // The rail line down the promenade, with its posts and panel infill.
    // Openings: Novotel/Butlers approach (east, 186–240), Wembley Park Market
    // (east, 337–365) and BOXPARK's forecourt (west, 261–279).
    const rails = k < 0
      ? [[-3, 12], [36, 186], [240, 337], [365, 487]]
      : [[-3, 220], [240, 261], [279, 464], [484, 487]];
    for (const [a, b] of rails) {
      box(k * 11, 0.52, (a + b) / 2, 0.5, 1.04, b - a, 0xadb4bd, 'metal-bright', true);
      for (let s = a + 2; s < b; s += 2.4) box(k * 11, 0.78, s, 0.56, 0.06, 0.12, 0x7f878f, 'metal');
    }
    for (const s of [224, 236]) {
      for (let i = 1; i < 10; i += 2) {
        box(k * i, 0.45, s, 0.18, 0.9, 0.18, metal, 'metal', true);
        box(k * i, 0.76, s, 0.2, 0.11, 0.2, white, 'paint-matte');
      }
      box(k * 8, 1.6, s, 0.2, 3.2, 0.2, metal, 'metal', true);
      box(k * 8, 2.9, s, 0.52, 1, 0.42, 0x171f2a, 'paint-matte');
      box(k * 8, 2.68, s - 0.23, 0.24, 0.24, 0.05, 0x2dfa89, 'paint-matte');
    }
  }
  // Wembley Park Market's host block. Its cream 27–29 Olympic Way shopfront
  // lives in src/olympic2019.js at x≈−16.45, s 348.6–363.4; the brick mass
  // behind it starts at x=−17 and carries only the upper-storey windows, so
  // no generic pier or canopy can cut through the market frontage.
  const marketH = 34;
  slabs.add('brick-buff', -30, marketH / 2, 356.2, 26, marketH, 16.2);
  for (let y = 6; y < marketH - 1; y += 3.2) {
    for (let s = 349.6; s <= 362.9; s += 3.2) {
      const pane = (s + y) % 4 > 2 ? 0x52768d : 0x314757;
      box(-16.94, y, s, 0.2, 2.28, 1.86, pane, 'glass');
      if ((Math.round(s + y * 3)) % 5 < 3) box(-16.82, y, s, 0.03, 2.06, 1.66, 0xffffff, (Math.round(y) % 3) ? 'window-warm' : 'window-cool');
      box(-16.8, y - 1.2, s, 0.5, 0.13, 2, white, 'stone');
    }
  }
  // The Fulton Road carriageway and its crossings.
  box(-45, 0.01, 474, 90, 0.02, 8, 0x505560, 'asphalt');
  for (const s of [225, 230, 235]) {
    box(0, 0.03, s, 20, 0.02, 1, s === 230 ? 0xb7b9b9 : 0xe6bf73, 'paint-matte');
  }
  for (let x = -10; x <= 10; x += 2) {
    for (const s of [226, 234]) box(x, 0.031, s, 0.5, 0.01, 0.13, white, 'paint-matte');
  }

  // Four flights with level landings, then a westbound terrace and 58
  // descending treads. Granite treads with the nosing picked out in a paler
  // stone.
  const rise = 8 / 48;
  for (let i = 0; i < 48; i++) {
    const s = 495 + Math.floor(i / 12) * 7 + i % 12 * 0.4;
    const y = (i + 1) * rise;
    const d = i % 12 === 11 ? 2.6 : 0.4;
    box(0, y / 2, s + d / 2, 40, y, d, 0xcacdd2, 'granite');
    box(0, y, s + 0.03, 40, 0.015, 0.065, white, 'stone');
  }
  for (const x of [-19, -10, -4, 4, 10, 19]) {
    for (let i = 0; i < 4; i++) {
      const s = 495 + i * 7, y = 2 * i;
      beam(V(x, y + 1, s), V(x, y + 3, s + 4.8), 0.085, metal, 'metal');
      box(x, y + 0.5, s, 0.09, 1, 0.09, metal, 'metal');
      box(x, y + 2.5, s + 4.8, 0.09, 1, 0.09, metal, 'metal');
      walls.push([x - 0.38, x + 0.38, s - 0.32, s + 5.12]);
    }
  }
  slabs.add('concrete', 8, 4, 536, 56, 8, 26);
  box(8, 8.55, 549, 56, 1.1, 0.4, metal, 'metal');
  box(28, 8.55, 523, 16, 1.1, 0.4, metal, 'metal');
  for (let i = 0; i < 58; i++) {
    const y = 8 - i * 8 / 58, x = 36 + i * 1.6;
    box(x + 0.8, y / 2, 536, 1.6, y, 14, 0xd0d2d0, 'granite');
    for (const k of [-1, 1]) {
      box(x + 0.8, y / 2 + 0.24, 536 + k * 9, 1.6, y + 0.48, 4, 0x5d7a45, 'planting');
      box(x + 0.8, y + 0.5, 536 + k * 6.8, 0.08, 1, 0.08, metal, 'metal');
      box(x + 0.8, y + 1, 536 + k * 6.8, 1.6, 0.08, 0.08, metal, 'metal');
    }
  }
  // Leave the boulevard open beside the foot of the Spanish Steps.
  slabs.add('render', 163, 9, 507, 20, 18, 42);

  // Stadium curtain wall, roof truss and 315 m lattice span.
  slabs.add('concrete', 0, 25, 640, 304, 50, 154);
  for (let x = -152; x <= 152; x += 2) box(x, 25, 562.8, 0.16, 50, 0.5, 0xbecfdb, 'metal-bright');
  for (let y = 4; y < 50; y += 3) box(0, y, 562.6, 304, 0.18, 0.4, 0xaac0cb, 'metal-bright');
  box(0, 19, 562, 304, 6, 1, 0x164078, 'metal-dark');
  sign(0, 19, 561.4, 42, 6, 'W E M B L E Y');
  for (const y of [48, 55]) box(0, y, 565, 310, 1, 19, white, 'metal-bright');
  for (let x = -150; x < 150; x += 6) beam(V(x, 48, 556), V(x + 6, 55, 556), 0.55, white, 'metal-bright');
  function arch(i, j) {
    const a = Math.PI * i / 96, b = Math.PI * j / 2;
    return V(157.5 * Math.cos(a), 8 + 133 * Math.sin(a) + 3.5 * Math.cos(b), 635 - 54 * Math.sin(a) + 3.5 * Math.sin(b));
  }
  for (let i = 0; i < 96; i++) {
    for (let j = 0; j < 4; j++) {
      beam(arch(i, j), arch(i + 1, j), 0.95, white, 'metal-bright');
      beam(arch(i, j), arch(i + 1, j + 1), 0.51, white, 'metal-bright');
      floodlit(arch(i, j), arch(i + 1, j), 0.95);
      floodlit(arch(i, j), arch(i + 1, j + 1), 0.51);
    }
    if (i % 3 === 0) beam(arch(i, 2), V(145 * Math.cos(i * Math.PI / 96), 55, 558), 0.22, white, 'metal-bright');
  }
  // The floodlit skin of the arch, instanced with the same matrices as the
  // beams underneath it. One draw call, hidden with the rest of the night group
  // through the day.
  if (litBeams.length) {
    const flood = new THREE.InstancedMesh(new THREE.BoxGeometry(), archMaterial, litBeams.length);
    litBeams.forEach((matrix, i) => flood.setMatrixAt(i, matrix));
    flood.instanceMatrix.setUsage(THREE.StaticDrawUsage);
    flood.computeBoundingSphere();
    night.add(flood);
  }

  // Street furniture: lamps and banners, planting, benches, bins, bollards,
  // wayfinders and the Fulton Road signals, split into blocks that shed detail
  // with distance.
  const furniture = buildFurniture(scene, surfaces);
  walls.push(...furniture.walls);

  // ------------------------------------------------------- lit street lamps
  // Every lamp gets a bulb in its lantern, a warm pool on the paving beneath it
  // and two crossed halo cards around the head. Instanced, three draw calls for
  // the whole boulevard, and all of it lives in the night group.
  if (furniture.lamps.length) {
    const quad = new THREE.PlaneGeometry(1, 1);
    const matrix = new THREE.Matrix4();
    const flat = new THREE.Matrix4().makeRotationX(-Math.PI / 2);
    const across = new THREE.Matrix4().makeRotationY(Math.PI / 2);
    const bulbs = new THREE.InstancedMesh(new THREE.SphereGeometry(0.155, 24, 16), bulbMaterial, furniture.lamps.length);
    const pools = new THREE.InstancedMesh(quad, poolMaterial, furniture.lamps.length);
    const halos = new THREE.InstancedMesh(quad, lampHaloMaterial, furniture.lamps.length * 2);
    pools.renderOrder = 3;
    halos.renderOrder = 4;
    furniture.lamps.forEach(([x, s], i) => {
      bulbs.setMatrixAt(i, matrix.makeTranslation(x, 8.66, -s));
      pools.setMatrixAt(i, matrix.makeTranslation(x, 0.05, -s)
        .multiply(flat).multiply(new THREE.Matrix4().makeScale(22, 22, 1)));
      halos.setMatrixAt(i * 2, matrix.makeTranslation(x, 8.7, -s)
        .multiply(new THREE.Matrix4().makeScale(2.2, 2.2, 1)));
      halos.setMatrixAt(i * 2 + 1, matrix.makeTranslation(x, 8.7, -s)
        .multiply(across).multiply(new THREE.Matrix4().makeScale(2.2, 2.2, 1)));
    });
    for (const mesh of [bulbs, pools, halos]) {
      mesh.instanceMatrix.setUsage(THREE.StaticDrawUsage);
      mesh.computeBoundingSphere();
      night.add(mesh);
    }
  }

  // ---------------------------------------------------------- light contexts
  // Screen-space blur is not a substitute for daylight, local bounce and correct
  // exposure. Keep a single render; only swap prefiltered light when entering a
  // room, an open residence courtyard or a carriage. Fog must not obscure rooms
  // staged kilometres off-street, but returns for an open courtyard.
  const streetFog = scene.fog;
  const indoorBackdrop = new THREE.Color(0xb7c4cc);
  let evening = false, lightContext = null, lightRotation = 0, targetExposure = 1;

  function setNightVisible(visible) {
    night.visible = !!visible;
  }

  function updateLighting(dt, place = 'street', rotation = 0) {
    if (place !== lightContext || rotation !== lightRotation) {
      lightContext = place;
      lightRotation = rotation;
      const inside = place === 'lobby' || place === 'suite' || place === 'train';
      const courtyard = place === 'courtyard';
      sun.visible = !inside;
      scene.environmentRotation.y = inside ? rotation + (place === 'lobby' ? Math.PI : 0) : 0;
      if (inside) {
        scene.environment = surfaces.indoorEnvironment();
        scene.environmentIntensity = place === 'suite' ? .85 : .95;
        scene.background = indoorBackdrop;
        scene.fog = null;
        hemi.color.setHex(0xfff4e3);
        hemi.groundColor.setHex(0x9e9589);
        hemi.intensity = .22;
        ambient.color.setHex(0xfff8ef);
        ambient.intensity = .05;
        targetExposure = place === 'suite' ? 1.18 : 1.12;
        night.visible = false;
      } else {
        const nightEnv = evening ? surfaces.nightEnvironment() : null;
        // A residence courtyard is open to the sky, so it shares the street's
        // daylight or evening environment and fog. The street-lamp group stays
        // hidden because it belongs to the distant Wembley street layout.
        if (courtyard) night.visible = false;
        scene.background = evening ? nightEnv.sky : surfaces.sky;
        scene.environment = evening ? nightEnv.target.texture : surfaces.environment;
        scene.environmentIntensity = evening ? .85 : .9;
        scene.fog = streetFog;
        if (evening) {
          sun.color.setHex(0xadc2e4);
          sun.intensity = .32;
          sun.position.copy(nightEnv.sunDirection).multiplyScalar(260);
          hemi.color.setHex(0x566785);
          hemi.groundColor.setHex(0x79614b);
          hemi.intensity = .32;
          ambient.color.setHex(0x9baccc);
          ambient.intensity = .045;
          streetFog.color.setHex(0x273342);
          streetFog.density = .00165;
          targetExposure = courtyard ? 1.4 : 1.32;
        } else {
          sun.color.setHex(0xfff2e3);
          sun.intensity = place === 'platform' ? 2 : 2.8;
          sun.position.copy(surfaces.sunDirection).multiplyScalar(260);
          hemi.color.setHex(0xd9e6f0);
          hemi.groundColor.setHex(0x999084);
          hemi.intensity = .32;
          ambient.color.setHex(0xffffff);
          ambient.intensity = .045;
          streetFog.color.setHex(0xcfdbe2);
          streetFog.density = .00125;
          targetExposure = courtyard ? 1.02 : 1;
        }
      }
    }
    // Context-based eye adaptation, not a histogram/readPixels stall. Bright
    // recovery is faster; entering a dimmer space takes a little longer.
    const exposure = renderer.toneMappingExposure;
    const rate = targetExposure > exposure ? 1.8 : 4;
    renderer.toneMappingExposure += (targetExposure - exposure) * (1 - Math.exp(-dt * rate));
  }

  function setEvening(on) {
    evening = !!on;
    night.visible = evening;
    if (furniture.shadows) furniture.shadows.visible = !evening;
    for (const [key, strength] of [['window-warm', 1.15], ['window-cool', .9]]) {
      const pane = S[key];
      pane.visible = evening;
      pane.emissiveIntensity = evening ? strength : 0;
      pane.opacity = evening ? 1 : 0;
    }
    lightContext = null;
    updateLighting(0);
  }

  // Everything flat-shaded batches into one InstancedMesh per surface, so the
  // whole estate's mouldings, reveals and posts stay a handful of draw calls.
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

  slabs.flush();
  updateLighting(0);
  return { walls, furniture, surfaces, setEvening, setNightVisible, updateLighting };
}
