import * as THREE from 'three';
import { worldEcology } from './ecology.js';

// Ambient sky layer: London birds (seasonal, from the shared ecology), the
// occasional helicopter crossing town and Heathrow passenger aircraft on
// high-altitude transit paths. Everything is procedural so it needs no
// external models, and birds are drawn in instanced batches.

// ---------------------------------------------------------------------------
// Geometry helpers
// ---------------------------------------------------------------------------

// Merge several {geometry, matrix} parts into one BufferGeometry with normals,
// so a whole bird / aircraft can be a single InstancedMesh draw call.
function mergeParts(parts) {
  let total = 0;
  for (const part of parts) total += part.geometry.attributes.position.count;
  const pos = new Float32Array(total * 3);
  const nor = new Float32Array(total * 3);
  const index = [];
  let off = 0;
  let idxOff = 0;
  const scratchV = new THREE.Vector3();
  const scratchN = new THREE.Vector3();
  for (const part of parts) {
    const g = part.geometry;
    const m = part.matrix || new THREE.Matrix4();
    const nm = new THREE.Matrix4().copy(m).invert().transpose();
    const count = g.attributes.position.count;
    for (let i = 0; i < count; i++) {
      scratchV.fromBufferAttribute(g.attributes.position, i).applyMatrix4(m);
      scratchN.fromBufferAttribute(g.attributes.normal, i).applyMatrix4(nm).normalize();
      pos.set([scratchV.x, scratchV.y, scratchV.z], off * 3);
      nor.set([scratchN.x, scratchN.y, scratchN.z], off * 3);
      off++;
    }
    if (g.index) {
      const arr = g.index.array;
      for (let i = 0; i < arr.length; i++) index.push(idxOff + arr[i]);
    } else {
      for (let i = 0; i < count; i++) index.push(idxOff + i);
    }
    idxOff += count;
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  geo.setIndex(index);
  return geo;
}

// A stylised bird in a glide: fuselage, head and two wings in a shallow V.
// Forward is +Z, up is +Y. Used for all three species at different scales.
function birdGeometry() {
  const fuselage = new THREE.SphereGeometry(1, 10, 8);
  const head = new THREE.SphereGeometry(1, 8, 6);
  const wing = new THREE.BoxGeometry(1, 0.05, 0.22);
  const tail = new THREE.BoxGeometry(0.14, 0.14, 0.18);
  const dihedral = new THREE.Matrix4().makeRotationX(0.22);
  return mergeParts([
    { geometry: fuselage, matrix: new THREE.Matrix4().makeScale(0.16, 0.12, 0.42) },
    { geometry: head, matrix: new THREE.Matrix4().makeTranslation(0.34, 0.03, 0).scale(0.13, 0.10, 0.15) },
    {
      geometry: wing,
      matrix: new THREE.Matrix4()
        .makeTranslation(-0.16, 0.05, 0.06)
        .multiply(dihedral)
        .scale(0.85, 1, 1),
    },
    {
      geometry: wing,
      matrix: new THREE.Matrix4()
        .makeTranslation(0.16, 0.05, 0.06)
        .multiply(new THREE.Matrix4().makeRotationX(-0.22))
        .scale(0.85, 1, 1),
    },
    { geometry: tail, matrix: new THREE.Matrix4().makeTranslation(-0.38, 0.04, 0) },
  ]);
}

// ---------------------------------------------------------------------------
// Bird flock
// ---------------------------------------------------------------------------

// Species mix drawn from the ecology guilds (pigeons, gulls, swallows), so the
// sky empties in winter and fills through spring and summer.
const SPECIES = [
  { key: 'pigeons', limit: 14, color: 0x8a8a8a, size: 0.55, height: 14, speed: 0.35 },
  { key: 'gulls', limit: 9, color: 0xeef2f5, size: 0.95, height: 22, speed: 0.5 },
  { key: 'swallows', limit: 18, color: 0x2b3a4a, size: 0.3, height: 30, speed: 0.72 },
];

function buildFlock() {
  const mesh = new THREE.InstancedMesh(birdGeometry(), new THREE.MeshStandardMaterial({ roughness: 0.85 }));
  mesh.name = 'Sky birds';
  mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  mesh.frustumCulled = false;
  const birds = [];
  let index = 0;
  for (const s of SPECIES) {
    for (let i = 0; i < s.limit; i++) {
      birds.push({
        active: false,
        species: s,
        offset: index,
        angle: Math.random() * Math.PI * 2,
        radius: 22 + Math.random() * 40,
        height: s.height + Math.random() * 18,
        speed: s.speed * (0.6 + Math.random() * 0.8),
        phase: Math.random() * Math.PI * 2,
      });
      index++;
    }
  }
  return { mesh, birds };
}

// ---------------------------------------------------------------------------
// Helicopters (occasional London crossings)
// ---------------------------------------------------------------------------

function helicopterGeometry() {
  const body = new THREE.CylinderGeometry(0.25, 0.25, 1.6, 10);
  const cockpit = new THREE.SphereGeometry(1, 8, 6);
  const skid = new THREE.BoxGeometry(1.4, 0.12, 0.28);
  const rotor = new THREE.BoxGeometry(2.6, 0.04, 0.12);
  const mast = new THREE.CylinderGeometry(0.03, 0.03, 0.5, 6);
  const tail = new THREE.BoxGeometry(0.12, 0.12, 0.9);
  const tailRotor = new THREE.BoxGeometry(0.42, 0.42, 0.05);
  return mergeParts([
    { geometry: body, matrix: new THREE.Matrix4().makeTranslation(0, 0.28, 0) },
    { geometry: cockpit, matrix: new THREE.Matrix4().makeTranslation(0.55, 0.42, 0.18).scale(0.35, 0.3, 0.34) },
    { geometry: skid, matrix: new THREE.Matrix4().makeTranslation(-0.62, -0.4, -0.1) },
    { geometry: skid, matrix: new THREE.Matrix4().makeTranslation(0.62, -0.4, -0.1) },
    { geometry: mast, matrix: new THREE.Matrix4().makeTranslation(0, 0.95, 0) },
    { geometry: rotor, matrix: new THREE.Matrix4().makeTranslation(0, 1.18, 0) },
    { geometry: tail, matrix: new THREE.Matrix4().makeTranslation(-0.75, 0.34, 0.42) },
    { geometry: tailRotor, matrix: new THREE.Matrix4().makeTranslation(-0.75, 0.34, 0.92).makeRotationY(Math.PI / 2) },
  ]);
}

function buildHelicopters() {
  const helis = [];
  for (let i = 0; i < HELI_COUNT; i++) {
    const group = new THREE.Group();
    const mesh = new THREE.Mesh(helicopterGeometry(), new THREE.MeshStandardMaterial({ roughness: 0.4 }));
    mesh.castShadow = mesh.receiveShadow = true;
    group.add(mesh);
    helis.push({
      group, mesh,
      active: false, progress: 0, duration: 0, nextAt: 0, pendingGap: 0,
      rotorSpeed: 0,
    });
  }
  return helis;
}

// ---------------------------------------------------------------------------
// Passenger planes (Heathrow arrivals / departures)
// ---------------------------------------------------------------------------

function planeGeometry() {
  const fuselage = new THREE.CylinderGeometry(0.3, 0.3, 3.4, 12);
  const wing = new THREE.BoxGeometry(4.6, 0.14, 0.8);
  const tailFin = new THREE.BoxGeometry(0.14, 0.9, 0.55);
  const tailPlane = new THREE.BoxGeometry(1.5, 0.1, 0.3);
  const engine = new THREE.CylinderGeometry(0.18, 0.18, 0.7, 8);
  return mergeParts([
    { geometry: fuselage, matrix: new THREE.Matrix4().makeRotationY(Math.PI / 2) },
    { geometry: wing, matrix: new THREE.Matrix4().makeTranslation(0, 0.34, 0.05) },
    { geometry: tailFin, matrix: new THREE.Matrix4().makeTranslation(0, 0.8, -1.62) },
    { geometry: tailPlane, matrix: new THREE.Matrix4().makeTranslation(0, 0.28, -1.5).makeRotationX(Math.PI / 2) },
    { geometry: engine, matrix: new THREE.Matrix4().makeTranslation(-1.1, 0.42, 0.28).makeRotationZ(Math.PI / 2) },
    { geometry: engine, matrix: new THREE.Matrix4().makeTranslation(1.1, 0.42, 0.28).makeRotationZ(-Math.PI / 2) },
  ]);
}

function buildPlanes() {
  const planes = [];
  for (let i = 0; i < PLANE_COUNT; i++) {
    const group = new THREE.Group();
    const mesh = new THREE.Mesh(planeGeometry(), new THREE.MeshStandardMaterial({ roughness: 0.35 }));
    mesh.castShadow = mesh.receiveShadow = true;
    group.add(mesh);
    planes.push({
      group, mesh,
      active: false, progress: 0, duration: 0, nextAt: 0, pendingGap: 0,
    });
  }
  return planes;
}

// ---------------------------------------------------------------------------
// Public
// ---------------------------------------------------------------------------

const HELI_COUNT = 2;
const PLANE_COUNT = 4;

// Heathrow transit paths across London skies (world-space, high altitude).
// Each path: start -> end at cruise height; a plane walks progress 0->1 then
// retires and a new one is scheduled after a gap.
const PLANE_PATHS = [
  { start: [-1200, 520, -900], end: [1200, 560, -900], gap: 90 },
  { start: [1100, 480, 700], end: [-1100, 500, 700], gap: 110 },
  { start: [-900, 600, -1250], end: [900, 540, -1250], gap: 100 },
  { start: [950, 460, 1100], end: [-950, 500, 1100], gap: 120 },
];

// Helicopter patrol legs (lower altitude, slower).
const HELI_PATHS = [
  { start: [-700, 150, -600], end: [700, 170, -600], gap: 150 },
  { start: [600, 160, 500], end: [-600, 140, 500], gap: 160 },
];

export function createSkyLife(scene) {
  const group = new THREE.Group();
  group.name = 'SkyLife';
  scene.add(group);

  const flock = buildFlock();
  group.add(flock.mesh);
  const dummy = new THREE.Object3D();
  const target = new THREE.Vector3();

  const helicopters = buildHelicopters();
  for (const h of helicopters) group.add(h.group);

  const planes = buildPlanes();
  for (const p of planes) group.add(p.group);

  let lastTime = 0;

  function updateBirds(dt, camera) {
    const activity = worldEcology.state?.birdActivity ?? 0;
    let index = 0;
    for (const s of SPECIES) {
      const activeLimit = Math.round(s.limit * activity);
      for (let i = 0; i < s.limit; i++, index++) {
        const b = flock.birds[index];
        const active = i < activeLimit;
        b.active = active;
        if (!active) {
          dummy.scale.setScalar(0);
        } else {
          b.angle += dt * b.speed;
          const bob = Math.sin(lastTime * 1.4 + b.phase) * 1.4;
          const x = camera.position.x + Math.cos(b.angle) * b.radius;
          const y = camera.position.y + b.height + bob;
          const z = camera.position.z + Math.sin(b.angle) * b.radius;
          target.set(x - Math.sin(b.angle) * 2, y, z + Math.cos(b.angle) * 2);
          dummy.position.set(x, y, z);
          dummy.lookAt(target);
          dummy.rotateZ(Math.sin(b.angle * 0.5 + b.phase) * 0.18);
          dummy.scale.setScalar(b.species.size);
        }
        dummy.updateMatrix();
        flock.mesh.setMatrixAt(index, dummy.matrix);
      }
    }
    flock.mesh.instanceMatrix.needsUpdate = true;
    flock.mesh.computeBoundingSphere();
  }

  function schedule(actor, path, now) {
    if (actor.active) return;
    if (now < actor.nextAt) return;
    actor.start = path.start;
    actor.end = path.end;
    actor.duration = 0;
    actor.progress = 0;
    actor.active = true;
    actor.pendingGap = path.gap + Math.random() * 40;
    actor.nextAt = now + actor.pendingGap;
  }

  function advanceActor(actor, dt, speed) {
    if (!actor.active) return;
    const start = actor.start;
    const end = actor.end;
    const len = Math.hypot(end[0] - start[0], end[1] - start[1], end[2] - start[2]);
    actor.duration += dt;
    actor.progress = Math.min(1, actor.duration * speed / Math.max(1, len));
    const t = actor.progress;
    const x = start[0] + (end[0] - start[0]) * t;
    const y = start[1] + (end[1] - start[1]) * t;
    const z = start[2] + (end[2] - start[2]) * t;
    actor.group.position.set(x, y, z);
    if (t < 1) {
      const nt = Math.min(1, t + 0.02);
      actor.group.lookAt(
        start[0] + (end[0] - start[0]) * nt,
        start[1] + (end[1] - start[1]) * nt,
        start[2] + (end[2] - start[2]) * nt
      );
    }
    if (actor.progress >= 1) {
      actor.active = false;
      actor.nextAt = 0; // reschedule via pendingGap on next tick
    }
  }

  function updateTraffic(dt, camera) {
    const now = performance.now() * 0.001;
    // Helicopters.
    for (let i = 0; i < helicopters.length; i++) {
      const h = helicopters[i];
      const path = HELI_PATHS[i];
      schedule(h, path, now);
      advanceActor(h, dt, 1.4);
      h.group.visible = h.active;
      if (h.active) {
        h.rotorSpeed = (h.rotorSpeed + dt * 14) % (Math.PI * 2);
        h.mesh.rotation.x = h.rotorSpeed;
        h.mesh.rotation.z = h.rotorSpeed * 0.15;
      }
    }
    // Passenger planes.
    for (let i = 0; i < planes.length; i++) {
      const p = planes[i];
      const path = PLANE_PATHS[i];
      schedule(p, path, now);
      advanceActor(p, dt, 3.6);
      p.group.visible = p.active;
    }
  }

  function update(dt, camera, outdoors = false) {
    if (camera) {
      lastTime += dt;
      updateBirds(dt, camera);
      updateTraffic(dt, camera);
    }
    group.visible = outdoors;
  }

  function dispose() {
    flock.mesh.geometry.dispose();
    flock.mesh.material.dispose();
    for (const h of helicopters) {
      h.mesh.geometry.dispose();
      h.mesh.material.dispose();
    }
    for (const p of planes) {
      p.mesh.geometry.dispose();
      p.mesh.material.dispose();
    }
    group.removeFromParent();
  }

  return { group, update, dispose };
}
