import {riverside} from './thamesPlan.js';
import { bakerStreetAt } from './bakerPlan.js';
import { buildPark } from './regentsPark.js';
import {atWharf, origin as wharfOrigin, tiles as mallTiles, podiumLights} from "./wharfPlan.js";
import * as THREE from 'three';
import { addTheatreEntrance } from './troubadourRoom.js';
import { createWeather, forecasts } from './weather.js';
import {setLeafWind} from './vegetation.js';
import { configureRelief, setPhotoSun } from './photoSurfaces.js';
import { buildResidences } from './residences.js';
import { buildOutlet } from './outlet.js';
import { buildOlympic2019 } from './olympic2019.js';
import { buildRetailPark } from './retailPark.js';
import { buildHotelFront } from './hotelFront.js';
import { addStreetLighting, pavementSpill, mallLighting } from './streetLighting.js';
import { buildSnowOverlay } from './snowCaps.js';
import { buildFurniture } from './furniture.js';
import { createSurfaces } from './textures.js';
import { isMetricSurface, metricBoxes, groundContacts } from './surfaceBoxes.js';
import {
  STATION_TREAD,
  STATION_RISE,
  STATION_FLIGHT_STEPS,
  STATION_FLIGHT_LENGTH,
  STATION_LANDING,
  SURVEY, STATION_STEPS_END, stationStairsY,
  terrainY
} from './coords.js';
import { addTerrain } from './terrain.js';
import { addWealdstoneBrook } from './brook.js';
import { addStadium } from './stadium.js';
import { addWestPrecinct } from './westPrecinct.js';
import { addDistrictBuildings } from './buildings.js';
import { buildBakerStreetScene } from './bakerStreet.js';
import { addBakerLandmarks } from './bakerLandmarks.js';
import { BOBBY_MOORE_MOSAIC_PALETTE, createBobbyMooreMosaic } from './bobbyMooreBridge.js';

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
      idx.push(a, b, c, b, d, c);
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
  const sun = new THREE.DirectionalLight(0xffdfba, 3.25);
  const sunDirection = surfaces.sunDirection.clone().normalize();
  sun.position.copy(sunDirection).multiplyScalar(140);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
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
    light.name = 'street-lantern';
    scene.add(light);
    return light;
  });
  const shadowFocus = new THREE.Vector3();

  scene.fog = new THREE.FogExp2(0xc5d3dc, 0.00044);

  const night = new THREE.Group();
  night.name = 'night';
  night.visible = false;
  scene.add(night);

  const nightCallbacks = [];
  const registerNight = (fn) => nightCallbacks.push(fn);

  const glowMap = surfaces.glow;
  const bulbMaterial = new THREE.MeshBasicMaterial({ color: new THREE.Color(0xffffff).multiplyScalar(3.6), toneMapped: false });
  const poolMaterial = new THREE.MeshBasicMaterial({
    color: 0xffffff, transparent: true, opacity: .16, depthWrite: false,
    blending: THREE.AdditiveBlending, toneMapped: false, fog: false
  });
  const haloMaterial = new THREE.MeshBasicMaterial({
    map: glowMap, color: 0xbcd4ff, transparent: true, opacity: 0.45, depthWrite: false,
    blending: THREE.AdditiveBlending, toneMapped: false, fog: false, side: THREE.DoubleSide
  });
  const lampHaloMaterial = new THREE.MeshBasicMaterial({
    map: glowMap, color: 0xffdfb5, transparent: true, opacity: 0.24, depthWrite: false,
    blending: THREE.AdditiveBlending, toneMapped: false, fog: false, side: THREE.DoubleSide
  });

  const maxAniso = Math.min(8, renderer.capabilities?.getMaxAnisotropy?.() || 8);
  function paint(w, h, draw) {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    draw(c.getContext('2d'));
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = maxAniso;
    return t;
  }

  scene.background = surfaces.sky;

  const wembleyStatic = new THREE.Group();
  wembleyStatic.name = 'wembleyStreetscape';
  scene.add(wembleyStatic);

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
    const map = paint(1024, 192, g => {
      g.fillStyle = color;
      g.fillRect(0, 0, 1024, 192);
      g.fillStyle = 'white';
      g.font = '900 108px Arial';
      g.textAlign = 'center';
      g.fillText(text, 512, 134, 956);
    });
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map }));
    m.position.set(x, y, -s);
    if (back) m.rotation.y = Math.PI;
    wembleyStatic.add(m);
    const halo = new THREE.Mesh(new THREE.PlaneGeometry(w * 1.55, h * 2.6), haloMaterial);
    halo.position.set(x, y, -s + (back ? 0.05 : -0.05));
    if (back) halo.rotation.y = Math.PI;
    night.add(halo);
  }
  function artPanel(x, y, s, w, h, cw, ch, draw, back = false, cutout = false) {
    const map = paint(cw, ch, draw);
    const mat = new THREE.MeshBasicMaterial({
      map,
      ...(cutout ? { transparent: true, alphaTest: 0.35 } : {})
    });
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
    m.position.set(x, y, -s);
    if (back) m.rotation.y = Math.PI;
    wembleyStatic.add(m);
    return m;
  }

  // ------------------------------------------------ Major World Layers
  addTerrain({ root: scene, textures: surfaces });
  const brook = addWealdstoneBrook({ root: wembleyStatic, surfaces });
  const stadium=addStadium({ root: scene, textures: surfaces, registerNight });
  addWestPrecinct({ root: wembleyStatic, textures: surfaces, registerNight });
  const arenaX=SURVEY.ovoArena.x, arenaY=terrainY(arenaX,534);
  walls.push([arenaX-36.5,arenaX+36.5,447.5,536.1]);
  for(let i=-3;i<=3;i++)walls.push([arenaX+i*7.2-1,arenaX+i*7.2+1,534.8,537.5]);
  sign(arenaX,arenaY+6.97,541.12,23,.72,'THE SSE ARENA, WEMBLEY','#7f2332',true);
  sign(arenaX+3.6,arenaY+3.15,536.14,5.3,.57,'FOYER   /   BOX OFFICE','#142847',true);
  const district=addDistrictBuildings({ root: scene, textures: surfaces, registerNight });

  buildResidences(wembleyStatic, paint, S);
  const outlet = buildOutlet(wembleyStatic, paint, S);
  walls.push(...outlet.walls);
  buildHotelFront(wembleyStatic, surfaces, walls);
  buildOlympic2019(wembleyStatic, surfaces, walls);
  buildRetailPark(wembleyStatic, surfaces, walls);
  addTheatreEntrance(wembleyStatic, surfaces, walls);

  // ------------------------------------------------ Olympic Way Promenade & Samovar Space
  // Open 33 m wide Staffordshire blue clay Ketley herringbone promenade following terrainY
  const ketleyMat = S['ketley-paving'];
  // This strip already expresses UVs in tiles. Keep the weather-responsive
  // source material and apply the 2.4 m conversion only once.
  for (const slot of ['map','normalMap','roughnessMap','aoMap']) ketleyMat[slot].repeat.set(1,1);
  const olympicProm = new THREE.Mesh(drapedStripGeometry(16.5, 17, 575, 5, 2.4, 0.015), ketleyMat);
  olympicProm.name = "Olympic Way paving";
  olympicProm.receiveShadow = true;
  wembleyStatic.add(olympicProm);

  // Expanded Samovar Space plaza apron connecting Olympic Way head (s = 474..575) laterally
  const samovarPlaza = new THREE.Mesh(drapedStripGeometry(74, 474, 622, 6, 1, 0.008), S.granite);
  samovarPlaza.name = 'Samovar plaza';
  samovarPlaza.receiveShadow = true;
  wembleyStatic.add(samovarPlaza);

  // Staged Bobby Moore Bridge crossing at the foot of the station stairs.
  // The actual upper road is represented separately behind the station.
  box(0,5.48,30,39,.76,16,0xacaba6,'concrete');
  box(0,5.06,30,37.3,.12,15.1,0x35424b,'metal-dark');
  for(let rib=0;rib<7;rib++){
    const s=23.4+rib*2.2;
    box(0,4.98,s,36.8,.16,.18,0x879098,'metal-bright');
  }
  for(const x of [-7.5,0,7.5])box(x,4.96,30,.075,.035,14.4,0xffefd7,'window-warm');

  const mosaicPattern=createBobbyMooreMosaic(128,28);
  const bridgeMosaic=paint(2048,448,g=>{
    const tileW=2048/mosaicPattern.columns,tileH=448/mosaicPattern.rows;
    g.fillStyle='#172630';g.fillRect(0,0,2048,448);
    for(let row=0;row<mosaicPattern.rows;row++){
      for(let column=0;column<mosaicPattern.columns;column++){
        const x=column*tileW,y=row*tileH;
        g.fillStyle=BOBBY_MOORE_MOSAIC_PALETTE[mosaicPattern.tiles[row*mosaicPattern.columns+column]];
        g.fillRect(x+0.8,y+0.8,tileW-1.6,tileH-1.6);
        g.fillStyle='rgba(255,255,255,.14)';g.fillRect(x+2,y+2,tileW-4,1.3);
        g.fillStyle='rgba(8,18,26,.24)';g.fillRect(x+2,y+tileH-2.4,tileW-4,1.2);
      }
    }
    g.fillStyle='rgba(12,25,34,.46)';
    for(let column=16;column<mosaicPattern.columns;column+=16)g.fillRect(column*tileW-0.8,0,1.6,448);
  });
  const bridgeMosaicMaterial=new THREE.MeshStandardMaterial({
    map:bridgeMosaic,roughness:.72,metalness:.015,side:THREE.DoubleSide
  });
  bridgeMosaicMaterial.name='bobby-moore-original-ceramic-mosaic';

  for(const side of [-1,1]){
    box(side*16.9,2.4,30,.8,5.6,16,0xe6e1d7,'stone',true);
    box(side*16.9,.02,30,1.14,.36,16.25,0x72787a,'granite');
    box(side*16.9,4.82,30,1.08,.32,16.18,0xd3cbbb,'stone');
    box(side*16.9,5.03,30,1.12,.12,16.12,0x45535d,'metal-dark');
    box(side*16.4,.56,30,.16,.18,15.55,0xd0c8b9,'stone');
    box(side*16.4,4.78,30,.16,.18,15.55,0xd0c8b9,'stone');

    const mosaic=new THREE.Mesh(new THREE.PlaneGeometry(15.35,3.98),bridgeMosaicMaterial);
    mosaic.name=`Bobby Moore Bridge ${side<0?'west':'east'} original tilework`;
    mosaic.position.set(side*16.39,2.67,-30);
    mosaic.rotation.y=-side*Math.PI/2;
    if(side<0)mosaic.scale.x=-1;
    wembleyStatic.add(mosaic);

    for(const s of [22.38,37.62]){
      box(side*16.39,2.67,s,.14,4.18,.18,0x707b80,'metal-bright');
    }
    box(side*11,5.04,30,.24,.1,15.8,0xffefd7,'window-warm');
    box(0,6.42,30+side*7.9,39,1.12,.18,0x535960,'metal-dark');
    box(0,7.02,30+side*7.9,39.3,.14,.24,0xd3cbbb,'stone');
    box(0,5.98,30+side*7.9,39.1,.10,.22,0xb39a69,'metal-bright');
    for(const x of [-15,-11.25,-7.5,-3.75,0,3.75,7.5,11.25,15]){
      box(x,6.42,30+side*7.94,.045,.88,.04,0x78838a,'metal-bright');
    }
    const signS=30+side*8.14;
    box(0,5.51,30+side*7.94,14.8,.84,.24,0x29343b,'metal-dark');
    box(0,5.51,30+side*8.07,14.36,.68,.10,0xb39a69,'metal-bright');
    sign(0,5.51,signS,14,.62,'BOBBY MOORE BRIDGE','#173c61',side>0);
  }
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
  box(0, 6.85, -2.46, 4.6, 2.9, 0.08, 0x182b38, 'glass-dark');
  for (const x of [-2.35, 0, 2.35]) box(x, 6.85, -2.36, 0.12, 3.05, 0.08, metal, 'metal');
  // Put the rails and handles on the public side of the glass.
  for (const y of [5.36, 7.84, 8.34]) box(0, y, -2.35, 4.8, .10, .1, metal, 'metal');
  for (const x of [-.22, .22]) box(x, 6.35, -2.26, .055, .66, .08, white, 'metal');
  sign(0, 7.24, -2.29, 1.65, .25, 'Ticket hall', '#123c91', true);
  walls.push([-24, 24, -11, -2]);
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
  wembleyStatic.add(canopyRoof);
  for (const cx of [-19, 19]) {
    for (const s of [-11, -2.5]) box(cx, 4.7, s, 0.28, 9.4, 0.28, metal, 'metal');
  }
  const turret = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 2.5, 24, 48), S['render-ivory']);
  turret.position.set(20.5, 12, -2.0);
  wembleyStatic.add(turret);
  const turretBase = new THREE.Mesh(new THREE.CylinderGeometry(3, 3.4, 1.6, 48), S.stone);
  turretBase.position.set(20.5, terrainY(20.5, -2) - 0.1, -2.0);
  wembleyStatic.add(turretBase);

  // ------------------------------------------------ Bridge Road (A4089) Street Above the Station & Tracks
  // Full overbridge deck (y = 5.0 m) carrying Bridge Road carriageway & granite pavements
  box(0, 4.58, -18.2, 340, 0.84, 16.6, 0x6b7075, 'asphalt');
  // South & north raised granite pavements along Bridge Road
  box(0, 5.03, -11.9, 340, 0.10, 2.8, 0xcacdd2, 'paving');
  box(0, 5.03, -24.1, 340, 0.10, 3.2, 0xcacdd2, 'paving');
  // Side pavements connecting Bridge Road past the station east & west wings to the Olympic Way landing
  for (const sx of [-26.8, 26.8]) {
    box(sx, 5.03, -5.2, 5.4, 0.10, 14.8, 0xcacdd2, 'paving');
  }
  // Visible boundaries for the raised overbridge: a low brick parapet along
  // the southern deck edge outside the station frontage and side openings,
  // plus steel balustrades at the south end and cutting edge of both side
  // pavements. Previously the walkable limit sat on open-looking ground.
  for (const [a, b] of [[-165, -29.5], [29.5, 165]]) {
    box((a + b) / 2, 5.58, -10.18, b - a, 1.10, 0.16, 0x8d4e3f, 'brick-red');
    box((a + b) / 2, 6.20, -10.18, b - a + 0.12, 0.14, 0.44, 0xdad4c7, 'stone');
    beam(V(a, 6.44, -10.18), V(b, 6.44, -10.18), 0.05, 0x9aa3ab, 'metal-bright');
    walls.push([a, b, -10.34, -10.02]);
  }
  for (const side of [-1, 1]) {
    const sx = side * 26.8;
    // South end of the side pavement (s = 2.2): balustrade across the walk.
    box(sx, 5.58, 2.22, 5.44, 1.06, 0.10, 0x3a4955, 'metal-dark');
    box(sx, 6.14, 2.22, 5.44, 0.08, 0.14, 0xb8c1c7, 'metal-bright');
    walls.push([Math.min(side * 24.1, side * 29.5), Math.max(side * 24.1, side * 29.5), 2.12, 2.34]);
    // Cutting-side rail along the outer edge and the short inner rail beside
    // the stair void south of the station facade.
    box(side * 29.56, 5.58, -5.2, 0.09, 1.04, 14.8, 0x3a4955, 'metal-dark');
    box(side * 29.56, 6.12, -5.2, 0.13, 0.07, 14.8, 0xb8c1c7, 'metal-bright');
    walls.push([Math.min(side * 29.5, side * 29.7), Math.max(side * 29.5, side * 29.7), -12.6, 2.2]);
    box(side * 24.16, 5.58, -0.4, 0.09, 1.04, 5.2, 0x3a4955, 'metal-dark');
    walls.push([Math.min(side * 24.1, side * 24.3), Math.max(side * 24.1, side * 24.3), -3.0, 2.2]);
  }

  // Main Bridge Road (A4089) Step-Free Station Frontage (north face at s = -11.0, facing -s)
  // Iconic red-brick & Portland-stone Charles Holden / 2006 booking-hall facade
  box(0, 8.6, -10.95, 47.6, 7.2, 0.35, 0x9c5544, 'brick-red');
  box(0, 5.45, -11.08, 47.8, 0.9, 0.32, 0x7c8085, 'granite');
  box(0, 12.15, -11.12, 48.2, 0.44, 0.52, 0xded8cc, 'stone');
  // Central double-height glazed booking-hall portal & cantilevered London Underground canopy
  box(0, 7.05, -11.12, 13.4, 4.1, 0.10, 0x1e3242, 'glass-dark');
  artPanel(0, 6.95, -11.19, 13.0, 3.85, 1024, 320, g => {
    const gr = g.createLinearGradient(0, 0, 0, 320);
    gr.addColorStop(0, '#4f6d82');
    gr.addColorStop(0.35, '#dfcfa8');
    gr.addColorStop(1, '#9f9480');
    g.fillStyle = gr; g.fillRect(0, 0, 1024, 320);
    // Warm ceiling strip lights & ticket hall interior glimpse behind glazing
    g.fillStyle = '#fff7df';
    for (let lx = 90; lx < 950; lx += 210) g.fillRect(lx, 26, 128, 16);
    g.fillStyle = '#0d2e63'; g.fillRect(70, 118, 260, 42);
    g.fillStyle = '#f5c518'; g.fillRect(390, 106, 244, 48);
    g.fillStyle = '#182028'; g.font = 'bold 24px Arial'; g.textAlign = 'center';
    g.fillText('TICKETS & GATELINE', 512, 138);
    // Glazed door transoms & subtle reflections
    g.fillStyle = 'rgba(255,255,255,0.16)';
    g.beginPath(); g.moveTo(180, 0); g.lineTo(290, 0); g.lineTo(170, 320); g.lineTo(60, 320); g.fill();
    g.beginPath(); g.moveTo(680, 0); g.lineTo(790, 0); g.lineTo(670, 320); g.lineTo(560, 320); g.fill();
  }, false);
  for (const mx of [-6.6, -4.4, -2.2, 0, 2.2, 4.4, 6.6]) {
    box(mx, 7.05, -11.22, 0.11, 4.1, 0.12, metal, 'metal');
  }
  for (const hx of [-0.24, 0.24]) box(hx, 6.15, -11.30, 0.06, 0.72, 0.09, white, 'metal');
  // Yellow tactile blister strip at step-free Bridge Road threshold
  box(0, 5.085, -11.85, 5.6, 0.018, 0.52, 0xe3b92b, 'paint-matte');
  // Cantilevered Bridge Road canopy, blue Underground fascia & iconic London Underground Roundel
  box(0, 8.65, -12.15, 16.4, 0.48, 2.2, 0x123c91, 'metal-dark');
  box(0, 8.38, -12.15, 15.8, 0.06, 1.9, 0xfff0cf, 'window-warm');
  sign(0, 8.68, -13.28, 14.8, 0.44, 'WEMBLEY PARK STATION  ·  STEP-FREE ACCESS', '#123c91', false);
  artPanel(0, 10.45, -11.22, 9.6, 2.1, 1024, 224, g => {
    g.clearRect(0, 0, 1024, 224);
    // Classic red Underground circle + royal-blue bar roundel mounted directly on red brickwork
    const cx = 512;
    g.beginPath(); g.arc(cx, 112, 88, 0, Math.PI * 2); g.fillStyle = '#dc241f'; g.fill();
    g.beginPath(); g.arc(cx, 112, 54, 0, Math.PI * 2); g.fillStyle = '#f5f1e8'; g.fill();
    g.fillStyle = '#0019a8'; g.fillRect(cx - 114, 90, 228, 44);
    g.fillStyle = '#ffffff'; g.font = 'bold 26px Arial'; g.textAlign = 'center';
    g.fillText('WEMBLEY PARK', cx, 121);
    g.fillStyle = '#102d54'; g.fillRect(36, 74, 290, 76); g.fillRect(698, 74, 290, 76);
    g.strokeStyle = '#d8d2c5'; g.lineWidth = 4; g.strokeRect(38, 76, 286, 72); g.strokeRect(700, 76, 286, 72);
    g.fillStyle = '#ffffff'; g.font = 'bold 28px Arial'; g.textAlign = 'center';
    g.fillText('UNDERGROUND', 181, 122);
    g.fillText('ZONE 4 · LIFT', 843, 122);
  }, false, true);
  // Station retail units embedded in the Bridge Road frontage (coffee & newsagent)
  for (const [rx, labelTxt, bgCol, warmA, warmB] of [
    [-14.2, 'STATION COFFEE & BAKERY', '#3b241c', '#f8dfb6', '#8a5536'],
    [14.2, 'BRIDGE NEWS & CONVENIENCE', '#183652', '#eef4fa', '#2d5c88']
  ]) {
    box(rx, 6.65, -11.12, 7.8, 3.1, 0.10, 0x263947, 'glass-dark');
    artPanel(rx, 6.58, -11.19, 7.4, 2.75, 512, 224, g => {
      const gr = g.createLinearGradient(0, 0, 0, 224);
      gr.addColorStop(0, warmA); gr.addColorStop(1, '#cbbca6');
      g.fillStyle = gr; g.fillRect(0, 0, 512, 224);
      g.fillStyle = warmB; g.fillRect(36, 118, 210, 88); g.fillRect(280, 96, 190, 110);
      g.fillStyle = '#fff9e6'; g.fillRect(70, 22, 130, 14); g.fillRect(310, 22, 130, 14);
      g.fillStyle = '#26323a'; for (const mx of [170, 340]) g.fillRect(mx, 0, 10, 224);
    }, false);
    box(rx, 8.28, -11.22, 8.0, 0.56, 0.24, 0x222830, 'metal-dark');
    sign(rx, 8.28, -11.36, 7.7, 0.44, labelTxt, bgCol, false);
  }

  // Pelican / Zebra pedestrian crossing on Bridge Road outside the station entrance
  for (let z = -22.0; z <= -13.2; z += 1.1) {
    box(-8.5, 5.055, z, 2.4, 0.016, 0.52, 0xf2f0e8, 'paint-matte');
  }
  const belishaMat = new THREE.MeshBasicMaterial({ color: 0xffb31a });
  const belishaGeo = new THREE.SphereGeometry(0.20, 16, 12);
  for (const bz of [-12.8, -22.5]) {
    for (let seg = 0; seg < 6; seg++) {
      box(-10.1, 5.30 + seg * 0.48, bz, 0.11, 0.48, 0.11, seg % 2 ? 0xf5f5f0 : 0x1a1d20, 'paint-matte');
    }
    const globe = new THREE.Mesh(belishaGeo, belishaMat);
    globe.position.set(-10.1, 8.12, -bz);
    wembleyStatic.add(globe);
  }

  // Brick & Portland-stone railway bridge parapet overlooking the 6-track cutting (x = -46..+30, s = -25.7)
  // Low enough (1.22 m solid + steel rail at 1.48 m) so pedestrians at 1.66 m eye level look down onto the platforms & trains!
  box(-8, 5.62, -25.75, 78, 1.24, 0.46, 0x8d4e3f, 'brick-red');
  box(-8, 6.28, -25.75, 78.4, 0.14, 0.58, 0xdad4c7, 'stone');
  beam(V(-46.8, 6.52, -25.75), V(30.8, 6.52, -25.75), 0.055, 0x9aa3ab, 'metal-bright');
  for (let px = -46; px <= 30; px += 3.8) {
    box(px, 6.40, -25.75, 0.06, 0.26, 0.06, metal, 'metal');
  }
  walls.push([-48, 31, -26.25, -25.35]);

  // Opposite Bridge Road Street Parade (north side s = -26.5, flanking the railway bridge)
  // East parade: Premier Inn Wembley Park & local shops (x = -118..-50)
  box(-84, 11.4, -31.8, 66, 13.0, 11.2, 0x9e5947, 'brick-red');
  box(-84, 6.8, -26.1, 65.4, 3.5, 0.25, 0x233442, 'glass-dark');
  box(-66, 8.8, -25.95, 22, 0.78, 0.28, 0x4b1e52, 'paint-matte');
  sign(-66, 8.8, -25.78, 20.5, 0.58, 'PREMIER INN  ·  WEMBLEY PARK', '#4b1e52', true);
  sign(-96, 8.5, -25.88, 11.5, 0.52, 'COSTA COFFEE', '#5c1926', true);
  sign(-110, 8.5, -25.88, 10.5, 0.52, 'GREGGS', '#00558f', true);
  for (let wx = -114; wx <= -54; wx += 4.0) {
    box(wx, 6.55, -25.96, 2.8, 2.4, 0.04, 0xffe4b5, 'window-warm');
    for (const wy of [9.8, 12.8, 15.8]) {
      box(wx, wy, -26.12, 1.8, 1.8, 0.08, 0x7d92a0, 'glass');
    }
  }
  walls.push([-118, -50, -37.5, -25.6]);

  // West parade across Bridge Road (x = 33..105): Bridge Road local shops & apartments
  box(69, 10.6, -31.8, 70, 11.4, 11.0, 0xb48c72, 'brick-buff');
  box(69, 6.8, -26.1, 69.2, 3.5, 0.25, 0x233442, 'glass-dark');
  sign(45, 8.5, -25.88, 13.5, 0.52, 'WEMBLEY EXPRESS  ·  GROCER', '#1c5a36', true);
  sign(64, 8.5, -25.88, 12.5, 0.52, 'BRIDGE PHARMACY', '#146860', true);
  sign(84, 8.5, -25.88, 14.5, 0.52, 'PARK TRATTORIA & CAFE', '#6e2620', true);
  for (let wx = 37; wx <= 101; wx += 4.2) {
    box(wx, 6.55, -25.96, 2.9, 2.4, 0.04, 0xffe4b5, 'window-warm');
    for (const wy of [9.8, 12.8]) {
      box(wx, wy, -26.12, 1.9, 1.8, 0.08, 0x7d92a0, 'glass');
    }
  }
  walls.push([33, 105, -37.5, -25.6]);

  // Two TfL Red London Bus Shelters & Stop Flags on Bridge Road (Routes 83, 182, 206, 223, 297)
  for (const [bx, bs, faceNorth, stopCode, routes] of [
    [-25.5, -12.3, true, 'STOP M', '83  182  223  N83'],
    [18.5, -23.6, false, 'STOP N', '83  182  206  297']
  ]) {
    const dir = faceNorth ? -1 : 1;
    box(bx, 7.55, bs, 4.4, 0.10, 1.45, 0x262d34, 'metal-dark');
    box(bx, 6.28, bs - dir * 0.66, 4.2, 2.44, 0.05, 0x89a4b5, 'glass');
    for (const px of [-2.05, 0, 2.05]) box(bx + px, 6.28, bs - dir * 0.66, 0.08, 2.48, 0.08, 0x262d34, 'metal-dark');
    box(bx, 5.52, bs - dir * 0.42, 3.2, 0.08, 0.36, 0xc8242b, 'paint');
    // TfL Bus Stop Totem Post
    const tx = bx + (faceNorth ? -2.85 : 2.85);
    box(tx, 6.65, bs + dir * 0.35, 0.09, 3.2, 0.09, 0x7a8288, 'metal-bright');
    box(tx, 7.95, bs + dir * 0.35, 0.48, 0.62, 0.08, 0xd8222a, 'paint');
    sign(tx, 8.06, bs + dir * (0.40), 0.44, 0.22, stopCode, '#d8222a', !faceNorth);
    sign(tx, 7.78, bs + dir * (0.40), 0.44, 0.20, routes, '#142642', !faceNorth);
    walls.push([bx - 2.25, bx + 2.25, bs - 0.78, bs + 0.78]);
  }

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
  for(const side of [-1,1]){
    const x=side*(stairWidth/2-.08);
    for(let i=0;i<36;i++){
      const s=(i+.5)*STATION_STEPS_END/36;
      const y=stationStairsY(s);
      box(x,y-.05,s,.22,.38,STATION_STEPS_END/36+.01,0x93929a,'granite');
    }
    for(const s of [-.6,STATION_STEPS_END+.35]){
      for(let j=0;j<5;j++)box(side*5.56,stationStairsY(s)+.012,s+j*.065,10.96,.024,.027,0xaea698,'stone');
    }
  }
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
  // Stone copings give the stair's existing walkable width a visible edge.
  for (const side of [-1, 1]) {
    for (let s0 = 0; s0 < STATION_STEPS_END; s0 += 1.9) {
      const s1 = Math.min(STATION_STEPS_END, s0 + 1.9), sMid = (s0 + s1) / 2;
      const yTop = stationStairsY(sMid) + 0.92;
      const yBase = Math.max(0, terrainY(side * 12.2, sMid) - 0.35);
      box(side * 11.42, (yTop + yBase) / 2, sMid, 0.34, Math.max(0.3, yTop - yBase), s1 - s0 + 0.02, 0xc8c7c1, 'granite');
      box(side * 11.42, yTop + 0.04, sMid, 0.5, 0.1, s1 - s0 + 0.04, 0xdad4c7, 'stone');
    }
    walls.push([Math.min(side * 11.2, side * 11.6), Math.max(side * 11.2, side * 11.6), 0, STATION_STEPS_END]);
  }

  // ------------------------------------------------ Street Furniture, Baker Street & Night Lamps
  const furniture = buildFurniture(wembleyStatic, surfaces);
  walls.push(...furniture.walls);

  const bakerStreet = buildBakerStreetScene(scene, surfaces);
  addBakerLandmarks(bakerStreet.group, S, walls);
  const park=buildPark(bakerStreet.group, furniture.lamps, renderer);
  walls.push(...bakerStreet.walls);
  furniture.lamps.push(...bakerStreet.lamps);
  addStreetLighting(scene, furniture.lamps, walls);
  // Shielded wall lights on the ticket hall, BOXPARK container seams
  // and the underside of the outlet canopy.
  function wallLamp(x,s,y,across=false) {
    box(x,y+.13,s,across?.72:.52,.13,across?.52:.72,0x444955,'metal-dark');
    furniture.lamps.push([x,s,terrainY(x,s),y,0xffdbac,true]);
  }
  for (const x of [-9,-3,3,9]) wallLamp(x,-2.29,8.43);
  for (const s of [239.25,248.4,257.55,263.65,275.85,281.95,291.1,300.25])
    wallLamp(16.09,s,terrainY(16.4,269.7)+3.19,true);
  for (const x of [379.5,382.5,385.5]) wallLamp(x,666.1,terrainY(378,668)+4.27);
  for (const x of [18.8,29.6,40.4,51.2,62,72.8])
    wallLamp(x,235.98,terrainY(16.4,269.7)+3.06);
  const festiveWorld = new THREE.Group(); festiveWorld.name = 'festive-world'; scene.add(festiveWorld);
  const snowOverlay = buildSnowOverlay(terrainY);
  scene.add(snowOverlay);

  if (furniture.lamps.length) {
    const quad = new THREE.PlaneGeometry(1, 1);
    const matrix = new THREE.Matrix4();
    const across = new THREE.Matrix4().makeRotationY(Math.PI / 2);
    const bulbs = new THREE.InstancedMesh(new THREE.BoxGeometry(), bulbMaterial, furniture.lamps.length);
    bulbs.name='street-light-diffusers';
    night.add(pavementSpill(furniture.lamps,poolMaterial));
    const halos = new THREE.InstancedMesh(quad, lampHaloMaterial, furniture.lamps.length * 2);
    halos.renderOrder = 4;
    halos.name='street-light-halos';
    const lensSize = new THREE.Vector3();
    furniture.lamps.forEach(([x,s,y0,headY,tint=0xffd5a5,,angle=0],i) => {
      const mast=headY-y0>10;
      const colour = new THREE.Color(mast?0xffead5:tint);
      bulbs.setColorAt(i,colour);
      halos.setColorAt(2*i,colour);
      halos.setColorAt(2*i+1,colour);
      // A frosted underside just inside the steel lip. The long axis follows
      // the arm, so side streets don't show the lamp sticking out sideways.
      lensSize.set(mast ? .72 : .51, .072, mast ? .19 : .27);
      bulbs.setMatrixAt(i, matrix.makeRotationY(angle).scale(lensSize).setPosition(x,headY,-s));
      const diameter=mast?1.95:1.55;
      halos.setMatrixAt(i*2,matrix.makeScale(diameter,diameter,1).setPosition(x,headY,-s));
      halos.setMatrixAt(i*2+1,matrix.makeTranslation(x,headY,-s).multiply(across).scale(lensSize.set(diameter,diameter,1)));
    });
    for (const mesh of [bulbs, halos]) {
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
  scene.traverse((object) => {
    const materials = Array.isArray(object.material) ? object.material : [object.material];
    for (const material of materials) {
      if (!material?.isMeshStandardMaterial || !/bark|foliage|palmate|ovate/i.test(material.name)) continue;
      if (material.userData.snowCapBound) continue;
      material.userData.snowCapBound = true;
      const previous = material.onBeforeCompile;
      const prevKey = material.customProgramCacheKey;
      material.onBeforeCompile = (shader, renderer) => {
        previous?.(shader, renderer);
        shader.uniforms.pomSnowCap = weather.coverage;
        shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nuniform float pomSnowCap;\nvarying float vSnowCap;');
        shader.vertexShader = shader.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
          #ifdef USE_INSTANCING
            vec3 capNormal = normalize(mat3(modelMatrix) * mat3(instanceMatrix) * normal);
          #else
            vec3 capNormal = normalize(mat3(modelMatrix) * normal);
          #endif
          vSnowCap = smoothstep(.48,.82,capNormal.y);
          transformed += normal * vSnowCap * pomSnowCap * .045;`);
        shader.fragmentShader = shader.fragmentShader.replace('#include <common>', '#include <common>\nuniform float pomSnowCap;\nvarying float vSnowCap;');
        shader.fragmentShader = shader.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb = mix(diffuseColor.rgb, vec3(.79,.85,.92), vSnowCap * pomSnowCap);');
        shader.fragmentShader = shader.fragmentShader.replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix(roughnessFactor, .84, vSnowCap * pomSnowCap);');
      };
      material.customProgramCacheKey = () => `${prevKey ? prevKey.call(material) : material.name}-snow-cap-v1`;
      material.needsUpdate = true;
    }
  });
  let mode = forecasts[0];
  function setWeather(next) {
    mode = next;
    lightContext = null;
  }
  let windowLight = false;
  function aimSun(direction) {
    sunDirection.copy(direction).normalize();
  }
  function placeSun(camera) {
    if (camera) shadowFocus.copy(camera.position);
    else shadowFocus.set(4, 1.6, -430);
    shadowFocus.y = riverside(shadowFocus.x, -shadowFocus.z)
      ? Math.min(Math.max((camera ? camera.position.y : 5) - 2.0, 1.5), 6.0)
      : terrainY(shadowFocus.x, -shadowFocus.z) + 1.4;
    const texel = 76 / sun.shadow.mapSize.x;
    shadowFocus.x = Math.round(shadowFocus.x / texel) * texel;
    shadowFocus.z = Math.round(shadowFocus.z / texel) * texel;
    sun.target.position.copy(shadowFocus);
    sun.position.copy(shadowFocus).addScaledVector(sunDirection, 140);
    sun.target.updateMatrixWorld();
  }
  // The eighth nearest emitter defines the fade boundary. Equal-distance
  // lights reach zero before exchanging slots, including at intersections.
  const emitters = furniture.lamps.map(([x,s,base,y,color=0xffd5a5]) => {
    const h = y-base;
    // Keep the high Olympic Way masts cooler and quieter than the
    // pedestrian lanterns so their long throws don't flatten the street.
    return {x,s,y,color:h>10 ? 0xffead5 : color,range:h*1.55+9,power:h*h*(h>10 ? .78 : 2.55)+10,d:0};
  });
  for(const {x,s,y,front} of podiumLights){
    emitters.push({x,s:s+wharfOrigin,y,color:front?0xffca91:0xffdfb8,
      range:front?15:11,power:front?64:38,d:0});
  }
  const closest = [];
  const lightMall=mallLighting(mallTiles,wharfOrigin);
  function placeLanterns(camera, on, snowNight = false) {
    closest.length = 0;
    const env = scene.userData.environment;
    const lamps = env?.zone === 'precinct' && env.precinctLamps?.length ? env.precinctLamps : emitters;
    if (on && camera) {
      for (const lamp of lamps) {
        const d = (lamp.x-camera.position.x)**2 + (lamp.s+camera.position.z)**2;
        if (d > 48**2) continue;
        lamp.d = d;
        let i = closest.length;
        while (i && closest[i-1].d > d) i--;
        if (i > lanterns.length) continue;
        closest.splice(i,0,lamp);
        if (closest.length > lanterns.length+1) closest.pop();
      }
    }
    const edge = closest[lanterns.length]?.d ?? 48**2;
    lanterns.forEach((light,i) => {
      const lamp = closest[i];
      if (!lamp) { light.intensity=0; return; }
      light.color.setHex(lamp.color);
      light.distance = lamp.range;
      light.position.set(lamp.x,lamp.y-.28,-lamp.s);
      light.intensity = lamp.power * (snowNight ? .84 : 1)
        * (1-THREE.MathUtils.smoothstep(lamp.d,edge*.65,edge));
    });
  }
  // Reuse the street light pool under the two platform strip lights. Fixed
  // anchors fade out before recycling so walking never drags a highlight.
  function platformLights(camera) {
    const {x,z} = camera.position;
    const centre = Math.abs(x)<2.5 ? 0 : Math.sign(x)*6;
    const heritage = centre===0;
    for (let i=0;i<lanterns.length;i++) {
      const light=lanterns[i];
      const bay=Math.round(z/5)+i-3;
      light.position.set(centre+(bay%2 ? 1 : -1)*(heritage?4:1.55),heritage?4.8:3.85,bay*5);
      light.color.setHex(heritage ? 0xffc785 : 0xfff6df);
      light.distance=11;
      light.intensity=(heritage?56:33)*(1-THREE.MathUtils.smoothstep(Math.abs(z-bay*5),9,12.5));
    }
  }
  function probeIdentity(place, env) {
    if (place === 'wharf-b1') return 'retail';
    const dest = env?.destination || '';
    if (place === 'platform' || place === 'train') return 'tube';
    if (place === 'lobby' || place === 'suite') {
      if (dest === 'ambika') return 'ambika';
      if (dest.startsWith('westminster')) return 'campus';
      if (dest.startsWith('novotel') || dest.startsWith('wembley-arena') || ['troubadour', 'greenwich', 'boxpark', 'outlet-cinema', 'outlet-prezzo', 'outlet-wagamama'].includes(dest)) return 'hotel';
      if (dest.startsWith('outlet-') || ['market', 'butlers', 'sainsburys', 'quadrant', 'station', 'lidl', 'mcdonalds'].includes(dest)) return 'retail';
      if (evening) return 'hotel';
      return 'residence';
    }
    if (env?.zone === 'pitch' && (evening || env?.mode === 'matchday')) return 'stadium-match';
    return 'outdoor';
  }
  const waterEnv = {
    sunDir: new THREE.Vector3().copy(sunDirection),
    sunColor: new THREE.Color().copy(sun.color),
    sunIntensity: sun.intensity,
    skyZenith: new THREE.Color(0x2665a4),
    skyHorizon: new THREE.Color(0xc5d3dc),
    rain: 0,
    snow: 0,
    ice: 0,
    wind: 1,
    evening: false
  };
  const retailSky=new THREE.Color(0xfffaf2),retailGround=new THREE.Color(0x8e8980),retailAmbient=new THREE.Color(0xfffbf4);
  function updateLighting(dt, place = 'street', rotation = 0, daylight = false, ground = 0, shelter, camera = null, winter = false) {
    const hadSnow = weather.coverage.value > .12;
    const env = scene.userData.environment;
    const blend=place==='street' ? (env?.mallBlend ?? (env?.covered?1:0)) : 0;
    if (blend===1) place='wharf-b1';
    const exposurePlace = place === 'wharf-b1' || (place==='street' && env?.covered) ? 'covered' : place;
    weather.update(dt, mode, exposurePlace, evening, ground, shelter, winter, env?.coverHeight);
    snowOverlay.visible = exposurePlace === 'street' && weather.coverage.value > .18;
    if (evening && hadSnow !== (weather.coverage.value > .12)) lightContext = null;
    const probe = probeIdentity(place, env);
    const lowCache = !!(env?.quality?.mobile || env?.quality?.preference === 'performance');
    setLeafWind(weather.clock.value,lowCache?0:env?.wind??1);
    const contextKey = `${place}:${probe}:${evening}:${mode.wet}:${mode.fog}:${lowCache}`;
    if (contextKey !== lightContext || rotation !== lightRotation || windowLight !== daylight) {
      windowLight = daylight;
      lightContext = contextKey;
      lightRotation = rotation;
      const inside = place === 'wharf-b1' || place === 'lobby' || place === 'suite' || place === 'train' || place === 'platform';
      const courtyard = place === 'courtyard';
      scene.userData.closeInterior = place === 'wharf-b1' || place === 'suite' || place === 'lobby';
      sun.visible = !inside && !(courtyard && daylight);
      scene.environmentRotation.y = inside ? rotation + (place === 'lobby' ? Math.PI : 0) : 0;
      if (inside) {
        scene.environment = surfaces.indoorEnvironment(probe, lowCache);
        scene.environmentIntensity = place==='platform' ? .46 : place==='train' ? .62
          : probe==='ambika' ? .48 : probe==='hotel' ? .78 : probe==='retail' ? .86
          : daylight ? .54 : .92;
        scene.background = indoorBackdrop;
        scene.fog = null;
        if (probe === 'tube') {
          hemi.color.setHex(0xe8f2ff);
          hemi.groundColor.setHex(0x635f58);
          hemi.intensity = place === 'train' ? 0.36 : 0.40;
          ambient.color.setHex(0xeef5ff);
          ambient.intensity = 0.045;
          targetExposure = place === 'train' ? 1.15 : 1.10;
        } else if (probe === 'ambika') {
          hemi.color.setHex(0xffe6c4);
          hemi.groundColor.setHex(0x524e48);
          hemi.intensity = 0.30;
          ambient.color.setHex(0xffe8cc);
          ambient.intensity = 0.035;
          targetExposure = 1.16;
        } else if (probe === 'campus') {
          hemi.color.setHex(0xf4f7fb);
          hemi.groundColor.setHex(0x9e9584);
          hemi.intensity = 0.44;
          ambient.color.setHex(0xf8f9fb);
          ambient.intensity = 0.048;
          targetExposure = 1.10;
        } else if (probe === 'hotel') {
          hemi.color.setHex(0xffe6c4);
          hemi.groundColor.setHex(0x7c6858);
          hemi.intensity = 0.40;
          ambient.color.setHex(0xffebd1);
          ambient.intensity = 0.052;
          targetExposure = 1.16;
        } else if (probe === 'retail') {
          hemi.color.setHex(0xfffaf2);
          hemi.groundColor.setHex(0x8e8980);
          hemi.intensity = 0.46;
          ambient.color.setHex(0xfffbf4);
          ambient.intensity = 0.055;
          targetExposure = 1.10;
        } else {
          hemi.color.setHex(0xfff4e3);
          hemi.groundColor.setHex(0x9e9589);
          hemi.intensity = 0.42;
          ambient.color.setHex(0xfff8ef);
          ambient.intensity = 0.05;
          targetExposure = place === 'suite' ? 1.18 : 1.12;
        }
        if (daylight && (mode.wet || mode.fog || evening)) {
          // Cooler overcast window bounce, warmer practicals after dusk.
          hemi.color.lerp(new THREE.Color(evening?0xffd5a4:0xd9e6f4),.42);
          hemi.intensity *= evening?.72:.88;
          scene.environmentIntensity *= evening?.84:.94;
        }
        night.visible = false;
      } else {
        const nightEnv = evening ? surfaces.nightEnvironment(mode.snow || weather.coverage.value > .12) : null;
        if (courtyard) night.visible = false;
        scene.background = evening ? nightEnv.sky : surfaces.sky;
        const floodlitBowl = probe === 'stadium-match' && (evening || !lowCache);
        scene.environment = floodlitBowl
          ? surfaces.indoorEnvironment('stadium-match', lowCache)
          : (evening ? nightEnv.target.texture : surfaces.environment);
        scene.environmentIntensity = floodlitBowl ? 0.62 : (evening ? 0.42 : mode.wet || mode.snow ? .42 : .34);
        scene.fog = streetFog;
        if (evening) {
          const matchPitch = env?.zone === 'pitch' && env?.mode === 'matchday';
          sun.color.setHex(matchPitch ? 0xeef3ff : 0x9eb4d8);
          sun.intensity = matchPitch ? 1.45 : 0.2;
          aimSun(nightEnv.sunDirection);
          hemi.color.setHex(matchPitch ? 0xc8d8f0 : 0x859ec4);
          hemi.groundColor.setHex(matchPitch ? 0x3b5838 : 0x967760);
          hemi.intensity = matchPitch ? 0.62 : 0.42;
          ambient.color.setHex(0x9baccc);
          ambient.intensity = matchPitch ? 0.14 : 0.095;
          streetFog.color.setHex(0x1a2636);
          streetFog.density = 0.00068;
          targetExposure = matchPitch ? 1.12 : 1.22;
        } else {
          sun.color.setHex(0xffdfba);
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
    }
    // Re-evaluate the outdoor baseline on the ramp so reversing direction
    // produces the same lighting. Swap probes at zero specular weight.
    if(blend>0 && blend<1){
      lightContext=null;
      const outside=1-THREE.MathUtils.smoothstep(blend,0,.65);
      sun.intensity*=outside;
      sun.visible=outside>0;
      hemi.intensity=THREE.MathUtils.lerp(hemi.intensity,.46,blend)+.28*4*blend*(1-blend);
      hemi.color.lerp(retailSky,blend);
      hemi.groundColor.lerp(retailGround,blend);
      ambient.intensity=THREE.MathUtils.lerp(ambient.intensity,.055,blend);
      ambient.color.lerp(retailAmbient,blend);
      targetExposure=THREE.MathUtils.lerp(targetExposure,1.10,blend);
      if(blend<.5) scene.environmentIntensity*=1-2*blend;
      else {
        scene.environment=surfaces.indoorEnvironment('retail',lowCache);
        scene.environmentIntensity=.86*(2*blend-1);
      }
      streetFog.density*=1-blend;
    }
    sun.castShadow = sun.visible && !evening;
    sun.shadow.intensity = mode.wet ? 0.36 : 0.89;
    placeSun(camera);
    if (place==='platform' && camera) platformLights(camera);
    else if(blend>0 && camera) lightMall(lanterns,camera,blend);
    else placeLanterns(camera, evening && place === 'street', evening && (mode.snow || weather.coverage.value > .12));
    weather.syncPrecipitation(camera, evening && place==='street' && blend===0 ? lanterns : null);
    poolMaterial.opacity = .16 + .045*weather.history.film.value - .07*weather.coverage.value;
    lampHaloMaterial.opacity = mode.snow ? .19 : mode.wet ? .17 : .125;

    if (!blend && evening && (mode.snow || weather.coverage.value > .12)) {
      streetFog.color.setHex(0x26374d);
      streetFog.density = Math.max(streetFog.density, .00086);
      hemi.groundColor.setHex(0x8c9fb4);
    }
    setPhotoSun(sunDirection);
    waterEnv.sunDir.copy(sunDirection);
    waterEnv.sunColor.copy(sun.color);
    waterEnv.sunIntensity = sun.visible ? sun.intensity : 0;
    waterEnv.skyHorizon.copy(streetFog.color);
    waterEnv.skyZenith.setHex(mode.fog ? mode.sky : (evening ? 0x07101f : 0x2665a4));
    if (evening && mode.fog) waterEnv.skyZenith.multiplyScalar(0.068);
    waterEnv.rain = mode.wet ? 1 : 0;
    waterEnv.snow = weather.coverage.value;
    waterEnv.ice = weather.history.ice.value;
    waterEnv.wind = env?.wind ?? (mode.wet ? 1.7 : mode.snow ? 0.72 : 1.0);
    waterEnv.evening = evening;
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
    for (const [key, strength] of [['window-warm', 1.15], ['window-cool', 0.9],
      ['room-window-warm', 1.6], ['room-window-cool', 1.25]]) {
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
      wembleyStatic.add(metricBoxes(unit, material, entries));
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
    wembleyStatic.add(mesh);
  }

  const noCast = new Set([S.glass, S['glass-dark'], S['window-warm'], S['window-cool'],
    S['room-glass'], S['room-window-warm'], S['room-window-cool']]);
  scene.traverse((obj3d) => {
    if (!obj3d.isMesh || !obj3d.material?.isMeshStandardMaterial) return;
    obj3d.receiveShadow = true;
    obj3d.castShadow = obj3d !== olympicProm && obj3d !== samovarPlaza && !noCast.has(obj3d.material);
  });
  olympicProm.castShadow = false;
  samovarPlaza.castShadow = false;
  updateLighting(0);

  let frame=0, lastZone='';
  // The pitch is enclosed. Keep the sky, weather and lights while excluding
  // both street districts from the colour and shadow passes.
  for(const node of [stadium.group,...weather.skyObjects,sun,hemi,ambient,...lanterns])
    node.traverse(o=>o.layers.enable(2));
  function updateView(dt,camera,env){
    const {quality,zone}=env;
    camera.layers.set(zone==='pitch'?2:0);
    if(zone==='street'||zone==='pitch'){
      const estate=atWharf(-camera.position.z);
      const baker=bakerStreetAt(camera.position.x,-camera.position.z);
      const river=riverside(camera.position.x,-camera.position.z);
      const showWembley=!estate&&!river&&!baker&&zone!=='pitch';
      bakerStreet.group.visible=baker;
      const prevParkGen = park.generation;
      park.update(dt,camera,baker,env,waterEnv);
      if (park.generation !== prevParkGen) weather.bind(bakerStreet.group);
      env.cellGen = (park.generation || 0) + (env.wharfCellGen || 0) + (env.thamesCellGen || 0);
      wembleyStatic.visible=showWembley;
      if (showWembley) brook.userData.update?.(dt, waterEnv);
      district.group.visible=showWembley;
      stadium.group.visible=!estate&&!river&&!baker;
      if(district.group.visible)district.update(camera,quality);
      if(!estate&&!river&&!baker)stadium.update(dt,camera,env);
    }
    sun.shadow.autoUpdate=false;
    // Lazy Wharf construction, returning from B1, and precinct entry all
    // invalidate the map so the atlas refits to the live casters.
    const shadowZone=zone==='street'&&atWharf(-camera.position.z)
      ? (env.covered?'wharf-b1':'wharf')
      : (zone==='precinct' ? `precinct:${env.precinct || ''}` : zone);
    sun.shadow.needsUpdate=lastZone!==shadowZone||frame++%quality.shadowInterval===0;
    lastZone=shadowZone;
  }
  const reflectionHidden = weather.skyObjects.slice(1);
  function renderParkReflection(camera, env, extraHidden = []) {
    if (!bakerStreet.group.visible) return;
    park.renderReflection(scene, camera, true, [...reflectionHidden, ...extraHidden], env?.quality);
  }
  function setQuality(q){
    configureRelief(q);
    // The three-cascade sun atlas splits one map across three tiles, so each
    // tile uses half the single-map resolution (capped at 1024 to bound memory).
    const shadowTile = sun.shadow.isCityShadow
      ? Math.min(1024, Math.max(512, Math.round(q.shadow*.5)))
      : q.shadow;
    if(sun.shadow.mapSize.x!==shadowTile){
      sun.shadow.map?.dispose();
      sun.shadow.map=null;
      sun.shadow.mapSize.set(shadowTile,shadowTile);
      sun.shadow.normalBias = Math.min(.075,1.55*76/q.shadow);
      sun.shadow.radius = q.shadow/1536;
      sun.shadow.needsUpdate=true;
    }
    stadium.setQuality(q);
    furniture.setQuality?.(q);
  }
  return { stadium,updateView,renderParkReflection,reflectionHidden,waterEnv,setQuality,walls, furniture, surfaces, festiveWorld, bindWeather:weather.bind, groundWeather:weather.history, weatherCoverage:weather.coverage, restoreWeatherCoverage:weather.restoreCoverage, setEvening, setWeather, setNightVisible, updateLighting, dispose(){ park.dispose?.(); } };
}
