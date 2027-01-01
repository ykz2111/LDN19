import test from 'node:test';
import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';

registerHooks({
  resolve(id, ctx, next) {
    return next(
      id === 'three'
        ? new URL('../vendor/three/three.module.min.js', import.meta.url).href
        : id,
      ctx
    );
  }
});

const THREE = await import('three');
const {
  isUnderOverheadShelter,
  nearestOverheadShelter,
  createCellStreamer
} = await import('../src/districtCells.js');
const { createProceduralVfx } = await import('../src/vfx.js');
const { createContactLight } = await import('../src/contactLight.js');

test('overhead shelters cover Wembley, Canary Wharf canopies, Marylebone portals, and Tower Bridge galleries', () => {
  // Wembley station barrel vault (s = -6 -> world z = +6)
  assert.equal(isUnderOverheadShelter(0, 5.2, -6), true);
  assert.deepEqual(nearestOverheadShelter(0, 0, 5).rect, [0, 6, 23, 7]);
  assert.equal(isUnderOverheadShelter(0, 14.0, -6), false);

  // Canary Wharf main Foster canopy (gate [0, 50] -> s = 4061.5)
  assert.equal(isUnderOverheadShelter(0, 0.2, 4061.5), true);
  assert.equal(isUnderOverheadShelter(28, 0.2, 4042), false); // Open Reuters Plaza clocks

  // Westminster M35 recessed soffit & Baker Street station portal
  assert.equal(isUnderOverheadShelter(-24, 0.5, 2597), true);
  assert.equal(isUnderOverheadShelter(18, 0.5, 2539), true);

  // Tower Bridge upper covered glass walkways (y = 42 m), not open road deck (y = 8.5 m)
  assert.equal(isUnderOverheadShelter(-14584, 42.1, 6020), true);
  assert.equal(isUnderOverheadShelter(-14584, 8.5, 6020), false);

  const wharfNear = nearestOverheadShelter(1, 4060, 0);
  assert.equal(wharfNear.ceilingY, 6.1);
  assert.equal(wharfNear.rect[0], 0);
});

test('vfx rain ripples do not spawn on dry stone underneath overhead canopies', () => {
  const scene = new THREE.Scene();
  const vfx = createProceduralVfx(scene, () => 0);
  const ripples = vfx.group.getObjectByName('RainRipples');
  const mat = new THREE.Matrix4();
  const scale = new THREE.Vector3();

  // Stand directly under Canary Wharf canopy at (0, 0, -4061.5) and step rain
  const camUnderCanopy = new THREE.Vector3(0, 1.68, -4061.5);
  for (let i = 0; i < 20; i++) {
    vfx.update(0.05, camUnderCanopy, { rain: 1, puddles: 0.8, outdoor: true });
  }
  for (let i = 0; i < ripples.count; i++) {
    ripples.getMatrixAt(i, mat);
    scale.setFromMatrixScale(mat);
    if (scale.x > 0.001) {
      const rx = mat.elements[12];
      const rs = -mat.elements[14];
      assert.equal(
        isUnderOverheadShelter(rx, 0.018, rs),
        false,
        `Ripple spawned inside shelter at (${rx}, ${rs})`
      );
    }
  }
  vfx.dispose();
});

test('createCellStreamer enforces 195m/228m hysteresis and increments generation on transitions', () => {
  const root = new THREE.Group();
  const items = [
    { x: 10, s: 10 },
    { x: 320, s: 10 }
  ];
  const streamer = createCellStreamer({
    root,
    items,
    cellSize: 128,
    enter: 195,
    leave: 228,
    buildFar(g) {
      g.add(new THREE.Mesh(new THREE.BoxGeometry(), new THREE.MeshBasicMaterial()));
    },
    buildNear(g) {
      const inst = new THREE.InstancedMesh(new THREE.BoxGeometry(), new THREE.MeshBasicMaterial(), 1);
      g.add(inst);
    }
  });

  assert.equal(streamer.generation, 0);
  const cam = new THREE.PerspectiveCamera();
  cam.position.set(64, 1.7, -64);

  // Enter near cell (64, 64)
  assert.equal(streamer.update(cam, true), true);
  assert.equal(streamer.generation, 1);

  // Move inside hysteresis band (distance = 210 m: between 195 and 228 -> stays loaded)
  cam.position.set(64 + 210, 1.7, -64);
  const genAfterHysteresis = streamer.generation;
  streamer.update(cam, true);
  const firstCell = [...streamer.cells.values()][0];
  assert.ok(firstCell.detail !== null, 'Cell should remain resident inside 195..228 m hysteresis band');
  assert.ok(streamer.generation >= genAfterHysteresis);

  // Deactivate district -> unloads all near cells cleanly
  streamer.update(cam, false);
  for (const cell of streamer.cells.values()) {
    assert.equal(cell.detail, null);
    assert.equal(cell.far.visible, true);
  }
  streamer.dispose();
});

test('cell loading respects both hysteresis boundaries without rebuilding stationary detail', t => {
  const root = new THREE.Group();
  const geometry = new THREE.BoxGeometry();
  const material = new THREE.MeshBasicMaterial();
  let builds = 0;
  const streamer = createCellStreamer({
    root,
    items: [{ x: 10, s: 10 }],
    buildFar(g) {
      g.add(new THREE.Mesh(geometry, material));
    },
    buildNear(g) {
      builds++;
      g.add(new THREE.Mesh(geometry, material));
    }
  });
  t.after(() => {
    streamer.dispose();
    geometry.dispose();
    material.dispose();
  });
  const camera = new THREE.PerspectiveCamera();
  const far = root.children[0];

  // The cell centre is (64, 64). Enter is strict: exactly 195 m stays far.
  camera.position.set(259, 1.7, -64);
  assert.equal(streamer.update(camera, true), false);
  assert.equal(builds, 0);
  assert.equal(far.visible, true);

  camera.position.x = 258;
  assert.equal(streamer.update(camera, true), true);
  assert.equal(builds, 1);
  assert.equal(far.visible, false);
  const detail = root.children[1];
  const generation = streamer.generation;
  for (let frame = 0; frame < 60; frame++) {
    assert.equal(streamer.update(camera, true), false);
    assert.equal(root.children[1], detail);
  }
  assert.equal(builds, 1);
  assert.equal(streamer.generation, generation);

  // An existing cell survives the band but unloads at exactly 228 m.
  camera.position.x = 274;
  assert.equal(streamer.update(camera, true), false);
  assert.equal(root.children[1], detail);
  camera.position.x = 292;
  assert.equal(streamer.update(camera, true), true);
  assert.equal(root.children.length, 1);
  assert.equal(far.visible, true);
  assert.equal(streamer.generation, generation + 1);

  // Returning into the band must not immediately allocate the detail again.
  camera.position.x = 274;
  assert.equal(streamer.update(camera, true), false);
  assert.equal(builds, 1);
  camera.position.x = 258;
  assert.equal(streamer.update(camera, true), true);
  assert.equal(builds, 2);
});

test('cell distance uses transformed world coordinates including negative local cells', t => {
  const root = new THREE.Group();
  const geometry = new THREE.BoxGeometry();
  const material = new THREE.MeshBasicMaterial();
  let builds = 0;
  const streamer = createCellStreamer({
    root,
    items: [{ x: -1, s: -1 }],
    localToWorld: (x, s) => [x + 2000, s + 4000],
    buildNear(g) {
      builds++;
      g.add(new THREE.Mesh(geometry, material));
    }
  });
  t.after(() => {
    streamer.dispose();
    geometry.dispose();
    material.dispose();
  });
  const camera = new THREE.PerspectiveCamera();
  camera.position.set(-64, 1.7, 64);
  assert.equal(streamer.update(camera, true), false);
  assert.equal(root.children.length, 0);

  // Local centre (-64, -64) becomes world (1936, 3936); Three.js z is -s.
  camera.position.set(1936, 1.7, -3936);
  assert.equal(streamer.update(camera, true), true);
  assert.equal(builds, 1);
  assert.equal(root.children.length, 1);
  assert.equal(streamer.update(null, true), true);
  assert.equal(root.children.length, 0, 'Losing the camera must release near detail');
});

test('ten district visits release nested instance buffers and owned geometry without disposing shared assets', t => {
  const root = new THREE.Group();
  const sharedGeometry = new THREE.BoxGeometry();
  const sharedTexture = new THREE.Texture();
  const sharedMaterial = new THREE.MeshBasicMaterial({ map: sharedTexture });
  const farGeometry = new THREE.BoxGeometry();
  const releases = { instances: 0, owned: 0, far: 0, sharedGeometry: 0, material: 0, texture: 0 };
  sharedGeometry.addEventListener('dispose', () => releases.sharedGeometry++);
  sharedMaterial.addEventListener('dispose', () => releases.material++);
  sharedTexture.addEventListener('dispose', () => releases.texture++);
  farGeometry.addEventListener('dispose', () => releases.far++);
  let builds = 0;
  const streamer = createCellStreamer({
    root,
    items: [{ x: 10, s: 10 }],
    buildFar(g) {
      const mesh = new THREE.Mesh(farGeometry, sharedMaterial);
      mesh.userData.ownsGeometry = true;
      g.add(mesh);
    },
    buildNear(g) {
      builds++;
      const nested = new THREE.Group();
      const instances = new THREE.InstancedMesh(sharedGeometry, sharedMaterial, 2);
      instances.addEventListener('dispose', () => releases.instances++);
      const ownedGeometry = new THREE.BoxGeometry();
      ownedGeometry.addEventListener('dispose', () => releases.owned++);
      const mesh = new THREE.Mesh(ownedGeometry, sharedMaterial);
      mesh.userData.ownsGeometry = true;
      nested.add(instances, mesh);
      g.add(nested);
    }
  });
  t.after(() => {
    streamer.dispose();
    sharedGeometry.dispose();
    sharedMaterial.dispose();
    sharedTexture.dispose();
  });
  const camera = new THREE.PerspectiveCamera();
  camera.position.set(64, 1.7, -64);
  const far = root.children[0];

  for (let visit = 1; visit <= 10; visit++) {
    assert.equal(streamer.update(camera, true), true);
    assert.equal(builds, visit);
    assert.equal(root.children.length, 2);
    assert.equal(far.visible, false);
    const detail = root.children[1];
    const nested = detail.children[0];
    assert.equal(streamer.update(camera, true), false);
    assert.equal(streamer.update(camera, false), true);
    assert.equal(detail.parent, null);
    assert.equal(detail.children.length, 0);
    assert.equal(nested.children.length, 0);
    assert.equal(root.children.length, 1);
    assert.equal(far.visible, true);
    assert.equal(releases.instances, visit);
    assert.equal(releases.owned, visit);
    assert.equal(releases.far, 0);
    assert.equal(streamer.generation, visit * 2);
  }

  streamer.dispose();
  streamer.dispose();
  assert.equal(root.children.length, 0);
  assert.deepEqual(releases, { instances: 10, owned: 10, far: 1, sharedGeometry: 0, material: 0, texture: 0 });
});

test('contactLight binds newly revealed materials on Canary Wharf, Wharf B1, Thames, and cell transitions', async () => {
  const { createCityUniforms } = await import('../src/cityLighting.js');
  const contacts = createContactLight(createCityUniforms());
  const scene = new THREE.Scene();
  scene.userData.environment = { zone: 'street', covered: false, cellGen: 0 };
  const cam = new THREE.PerspectiveCamera();

  const wembleyMesh = new THREE.Mesh(new THREE.BoxGeometry(), new THREE.MeshStandardMaterial({ name: 'wembley-stone' }));
  scene.add(wembleyMesh);
  cam.position.set(0, 1.7, -200);
  contacts.begin(scene, cam);
  assert.ok(wembleyMesh.material.customProgramCacheKey().includes('-city-light'));

  // Add Canary Wharf mesh while zone stays 'street' and move camera to Wharf (s = 4050 -> z = -4050)
  const wharfMesh = new THREE.Mesh(new THREE.BoxGeometry(), new THREE.MeshStandardMaterial({ name: 'wharf-paving' }));
  scene.add(wharfMesh);
  cam.position.set(0, 1.7, -4050);
  contacts.begin(scene, cam);
  assert.ok(wharfMesh.material.customProgramCacheKey().includes('-city-light'), 'Wharf entry should auto-bind contactLight');

  // Stream a new cell inside Wharf (same district, cellGen increments)
  const cellMesh = new THREE.Mesh(new THREE.BoxGeometry(), new THREE.MeshStandardMaterial({ name: 'wharf-cell-detail' }));
  scene.add(cellMesh);
  scene.userData.environment.cellGen = 1;
  contacts.begin(scene, cam);
  assert.ok(cellMesh.material.customProgramCacheKey().includes('-city-light'), 'Cell generation bump should auto-bind contactLight');

  // Transparent/emissive receivers still get the cascaded shadow variant.
  const glassMesh = new THREE.Mesh(new THREE.BoxGeometry(), new THREE.MeshStandardMaterial({ name: 'glass', transparent: true }));
  scene.add(glassMesh);
  contacts.refresh();
  contacts.begin(scene, cam);
  assert.ok(glassMesh.material.customProgramCacheKey().includes('-city-csm'), 'Non-receiver should get shadow-only variant');

  // Precinct geometry is a new district; the cache key must include precinct id.
  const precinctMesh = new THREE.Mesh(new THREE.BoxGeometry(), new THREE.MeshStandardMaterial({ name: 'harrow-paver' }));
  scene.add(precinctMesh);
  scene.userData.environment = { zone: 'precinct', precinct: 'harrow', covered: false, cellGen: 0 };
  cam.position.set(38100, 1.7, -64500);
  contacts.begin(scene, cam);
  assert.ok(precinctMesh.material.customProgramCacheKey().includes('-city-light'), 'precinct entry should auto-bind contactLight');

  contacts.dispose();
  assert.ok(!wembleyMesh.material.customProgramCacheKey().includes('-city-light'), 'dispose restores original material hooks');
});


test('place distinguishes deck cover, courtyard exposure and plaza lighting', async () => {
  const { classifyPlace } = await import('../src/place.js');
  const player = { x:1, s:4060, y:-1, interiors:{}, tube:{mode:'street'} };
  assert.equal(classifyPlace(player).covered, false);
  player.y = -1.01;
  assert.equal(classifyPlace(player).covered, true);
  assert.equal(classifyPlace(player).outdoor, false);
  assert.equal(classifyPlace(player).seasonalOutdoors, false);
  player.interiors = { active:{spec:{courtyard:{shelter:[1,2,3,4]}}}, inCourtyard:true };
  const court = classifyPlace(player);
  assert.equal(court.seasonalOutdoors, true);
  assert.equal(court.outdoor, false);
  assert.deepEqual(court.shelter,[1,2,3,4]);
  player.interiors = { active:{spec:{}}, activeId:'greenwich', s:60 };
  const plaza = classifyPlace(player);
  assert.equal(plaza.zone,'plaza');
  assert.equal(plaza.lightContext,'street');
});

test('outdoor precincts keep street lights and join the city shadow / GI set', async () => {
  const { classifyPlace } = await import('../src/place.js');
  const { isCityOutdoorZone } = await import('../src/cityLighting.js');
  const player = { x:0, s:10, y:0, interiors:{}, tube:{ mode:'precinct', placeZone:'street' } };
  const outdoor = classifyPlace(player);
  assert.equal(outdoor.zone, 'precinct');
  assert.equal(outdoor.lightContext, 'street');
  assert.equal(outdoor.outdoor, true);
  assert.equal(isCityOutdoorZone(outdoor.zone), true);
  assert.equal(isCityOutdoorZone('street'), true);
  assert.equal(isCityOutdoorZone('pitch'), true);
  player.tube.placeZone = 'station';
  const indoor = classifyPlace(player);
  assert.equal(indoor.zone, 'lobby');
  assert.equal(indoor.lightContext, 'lobby');
  assert.equal(indoor.outdoor, false);
  assert.equal(isCityOutdoorZone(indoor.zone), false);
});



test('seasonal fall stays in world space, outside canopies and clear of the lens', async () => {
  const {createSeasonalDecorations} = await import('../src/seasonalDecorations.js');
  const root = new THREE.Group(), camera = new THREE.PerspectiveCamera();
  camera.position.set(0, 1.68, -4061.5);
  const field = createSeasonalDecorations(root, {state:{leafFall:1, petalFall:1}});
  const meshes = root.children[0].children;
  const matrix = new THREE.Matrix4(), pos = new THREE.Vector3();
  const snapshot = () => meshes.flatMap(mesh => Array.from({length:mesh.count}, (_, i) => {
    mesh.getMatrixAt(i, matrix);
    return pos.setFromMatrixPosition(matrix).clone();
  }));
  field.update(0, camera, 0, true);
  const before = snapshot();
  camera.position.x += .5;
  field.update(0, camera, 0, true);
  const next = snapshot();
  let stable = 0;
  before.forEach((point,i) => {
    if (point.distanceTo(camera.position) < 7) {
      assert(point.distanceTo(next[i]) < .001, 'camera motion must not drag particles');
      stable++;
    }
  });
  assert(stable > 15);
  const {rect, ceilingY} = nearestOverheadShelter(0,4061.5);
  let outside = 0;
  for (let n=0; n<120; n++) {
    field.update(1/30, camera, 0, true, rect, ceilingY);
    for (const mesh of meshes) for (let i=0; i<mesh.count; i++) {
      mesh.getMatrixAt(i, matrix);
      if (matrix.getMaxScaleOnAxis() < .0001) continue;
      pos.setFromMatrixPosition(matrix);
      assert(pos.distanceTo(camera.position) > .75);
      assert(!isUnderOverheadShelter(pos.x, pos.y, -pos.z));
      outside++;
    }
  }
  assert(outside>100);
  field.update(1/60, camera, -5, false);
  assert(meshes.every(mesh=>!mesh.visible));
});



test('drift clears both Tower Bridge galleries, even when the other roof is nearer', async () => {
  const {createSeasonalDecorations} = await import('../src/seasonalDecorations.js');
  const root = new THREE.Group(), camera = new THREE.PerspectiveCamera();
  const field = createSeasonalDecorations(root, {state:{leafFall:1, petalFall:1}});
  const matrix = new THREE.Matrix4(), pos = new THREE.Vector3();
  let visible = 0;
  for (let frame=0; frame<90; frame++) {
    const x = -14582 + frame/22;
    camera.position.set(x,42.68,-6020);
    const {rect,ceilingY} = nearestOverheadShelter(x,6020,41);
    field.update(1/30,camera,41,true,rect,ceilingY);
    for (const mesh of root.children[0].children) for (let i=0;i<mesh.count;i++) {
      mesh.getMatrixAt(i,matrix);
      if (matrix.getMaxScaleOnAxis()<.0001) continue;
      pos.setFromMatrixPosition(matrix);
      assert(!isUnderOverheadShelter(pos.x,pos.y,-pos.z),`leak at ${pos.toArray()}`);
      assert(pos.distanceTo(camera.position)>.75);
      visible++;
    }
  }
  assert(visible>100,'the gap between roofs stays open');
});



test('snow shares the live lamps, clears both roofs and stays out of B1', async () => {
  const {createWeather} = await import('../src/weather.js');
  const weather=createWeather(new THREE.Scene(),{materials:{}});
  const [,rain,snow]=weather.skyObjects;
  const camera=new THREE.PerspectiveCamera();
  camera.position.set(-14580,42.68,-6020);
  const {rect,ceilingY}=nearestOverheadShelter(-14580,6020,41);
  const lamp=new THREE.PointLight(0xffca91,45,14,2);
  lamp.position.set(-14579,44,-6021);
  weather.update(1/60,{snow:true},'street',true,41,rect,true,ceilingY);
  weather.syncPrecipitation(camera,[lamp]);
  const u=snow.material.uniforms;
  assert(snow.visible && !rain.visible);
  assert.equal(snow.geometry.instanceCount,snow.geometry.attributes.fallSeed.count);
  assert.deepEqual(u.shelter.value.toArray(),rect);
  assert.equal(u.secondRoof.value.x,-14576);
  assert.equal(u.secondHeight.value,45.6);
  const anchor=u.lanterns.value[0];
  assert.deepEqual(anchor.toArray().slice(0,3),lamp.position.toArray());
  assert(anchor.w>0 && u.lanterns.value.slice(1).every(p=>p.w===0));
  camera.position.set(0,1.66,-4061.5);
  const gate=nearestOverheadShelter(0,4061.5);
  weather.update(1/60,{snow:true},'street',false,0,gate.rect,true,gate.ceilingY);
  weather.syncPrecipitation(camera,null);
  assert.equal(u.secondRoof.value.z,0);
  assert.equal(anchor.w,0,'daylight must clear light from the last district');
  weather.update(1/60,{snow:true},'covered',true,-5,null,true);
  assert(!snow.visible && !rain.visible);
});



test('street optics align with their arms and pavement light falls off to zero', async () => {
  const {addStreetLighting,pavementSpill}=await import('../src/streetLighting.js');
  const root=new THREE.Group(), lamps=[];
  addStreetLighting(root,lamps,[]);
  const heads=root.getObjectByName('street-light-fittings');
  const m=new THREE.Matrix4(), p=new THREE.Vector3();
  assert(lamps.length>0);
  lamps.forEach(([x,s,,y],i)=>{
    heads.getMatrixAt(i*5+4,m);
    p.setFromMatrixPosition(m);
    assert(Math.hypot(p.x-x,p.y-y-.028,p.z+s)<.001,'light detached from rim');
  });
  const spill=pavementSpill([[0,230,0,4.8,0xffc28a]],new THREE.MeshBasicMaterial());
  const c=spill.geometry.attributes.color, centre=(c.count-1)/2;
  assert(c.array.every(Number.isFinite));
  assert(c.getX(centre)>c.getZ(centre));
  assert(c.getX(centre)>c.getX(centre+2) && c.getX(centre+2)>0);
  assert.equal(c.getX(0),0);
});
