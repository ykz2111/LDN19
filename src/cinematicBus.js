import * as THREE from 'three';

// Shot positions are in the bus frame: forward is -Z and the upper-deck floor
// is at 2.65 m. Keeping the plan pure makes shot timing deterministic and
// seekable when the journey is paused or resumed.
export const CINEMATIC_BUS_SHOT_SECONDS = 8;

export function cinematicBusPose(time) {
  const t = Math.max(0, Number.isFinite(time) ? time : 0);
  const shot = Math.floor(t / CINEMATIC_BUS_SHOT_SECONDS) % 4;
  const phase = (t % CINEMATIC_BUS_SHOT_SECONDS) / CINEMATIC_BUS_SHOT_SECONDS;
  const drift = Math.sin(t * .37) * .018;
  if (shot === 0) return {
    kind: 'onboard', label: 'Upper deck · forward', fov: 38 + phase * 2,
    position: { x: drift, y: 3.28, z: 1.65 }, target: { x: drift * .4, y: 3.12, z: -22 }, roll: drift * .22
  };
  if (shot === 1) return {
    kind: 'onboard', label: 'Upper deck · side window', fov: 34,
    position: { x: 1.02, y: 3.30, z: .65 }, target: { x: 18, y: 2.7, z: -4 + phase * 5 }, roll: -.012 + drift * .2
  };
  if (shot === 2) return {
    kind: 'exterior', label: 'London double-decker · chase', fov: 32 + phase * 3,
    position: { x: 8.5 - phase * 2.5, y: 4.9, z: 10.5 }, target: { x: 0, y: 2.15, z: -1 }, roll: 0
  };
  return {
    kind: 'onboard', label: 'Upper deck · landmarks', fov: 29 + phase * 2,
    position: { x: -.72, y: 3.34, z: -.4 }, target: { x: -10, y: 3.0, z: -20 }, roll: .014 + drift * .2
  };
}

export function createCinematicInterior() {
  const group = new THREE.Group();
  group.name = 'Double-decker upper-deck interior';
  const cream = new THREE.MeshStandardMaterial({ color: 0xd8d0bd, roughness: .82 });
  const red = new THREE.MeshStandardMaterial({ color: 0x8f1724, roughness: .62 });
  const dark = new THREE.MeshStandardMaterial({ color: 0x20272c, roughness: .72 });
  const metal = new THREE.MeshStandardMaterial({ color: 0xaab3b5, metalness: .65, roughness: .28 });
  const glow = new THREE.MeshBasicMaterial({ color: 0xffe4b0, toneMapped: false });
  const unitBox = new THREE.BoxGeometry(1, 1, 1);
  const batches = new Map();
  function box(material, x, y, z, w, h, d) {
    if (!batches.has(material)) batches.set(material, []);
    batches.get(material).push([x, y, z, w, h, d]);
  }
  box(cream, 0, 2.62, 0, 2.28, .12, 9.4);
  box(cream, 0, 4.25, 0, 2.28, .10, 9.4);
  for (const side of [-1, 1]) {
    box(red, side * 1.16, 2.93, 0, .12, .52, 9.4);
    for (let z = -4.2; z <= 4.2; z += 1.4) {
      box(dark, side * 1.17, 3.52, z, .10, 1.22, .09);
      box(metal, side * 1.08, 3.72, z, .055, .055, 1.35);
    }
    box(metal, side * 1.08, 3.72, 0, .055, .055, 9.1);
    for (const z of [-2.7, -.2, 2.3]) {
      box(red, side * .57, 2.91, z, .72, .18, .72);
      box(red, side * .57, 3.23, z + .30, .72, .72, .14);
      box(dark, side * .57, 2.73, z, .62, .12, .62);
    }
  }
  for (const x of [-1.12, 1.12]) box(dark, x, 3.48, -4.72, .12, 1.55, .14);
  box(dark, 0, 4.20, -4.72, 2.35, .14, .14);
  box(dark, 0, 2.78, -4.72, 2.35, .14, .14);
  box(glow, 0, 4.12, -4.60, 1.55, .18, .05);
  for (const z of [-3.2, 0, 3.2]) box(glow, 0, 4.16, z, 1.25, .045, .32);
  const matrix = new THREE.Matrix4();
  const position = new THREE.Vector3();
  const scale = new THREE.Vector3();
  const rotation = new THREE.Quaternion();
  for (const [material, items] of batches) {
    const mesh = new THREE.InstancedMesh(unitBox, material, items.length);
    items.forEach(([x, y, z, w, h, d], index) => {
      matrix.compose(position.set(x, y, z), rotation, scale.set(w, h, d));
      mesh.setMatrixAt(index, matrix);
    });
    mesh.instanceMatrix.setUsage(THREE.StaticDrawUsage);
    mesh.computeBoundingSphere();
    group.add(mesh);
  }
  return group;
}
