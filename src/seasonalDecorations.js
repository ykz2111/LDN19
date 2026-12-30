import * as THREE from 'three';
import { SEASON_ORDER, resolveSeason } from './seasons.js';
import { worldEcology } from './ecology.js';

// Airborne drifting autumn/winter-dieback leaves and spring blossom petals.
// Particle density follows the continuous phenology state (leafFall / petalFall)
// rather than flipping instantaneously on season click: no petals fall while
// spring branches are still bare wood, and falling leaves surge as winter kills
// the canopy before stopping once the trees are completely bare.
function randomSource(seed) {
  let state = seed >>> 0;
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

function leafGeometry() {
  const shape = new THREE.Shape();
  shape.moveTo(0, -0.5);
  shape.quadraticCurveTo(0.36, -0.12, 0, 0.52);
  shape.quadraticCurveTo(-0.36, -0.12, 0, -0.5);
  return new THREE.ShapeGeometry(shape, 8);
}

function petalGeometry() {
  const shape = new THREE.Shape();
  shape.moveTo(0, -0.45);
  shape.bezierCurveTo(0.23, -0.2, 0.21, 0.2, 0, 0.5);
  shape.bezierCurveTo(-0.21, 0.2, -0.23, -0.2, 0, -0.45);
  return new THREE.ShapeGeometry(shape, 8);
}

function particleField(parent, count, geometry, palette, seed, baseSize, fallRate) {
  const random = randomSource(seed);
  const material = new THREE.MeshBasicMaterial({
    color: 0xffffff,
    side: THREE.DoubleSide,
    transparent: true,
    opacity: 0.9,
    depthWrite: false
  });
  const mesh = new THREE.InstancedMesh(geometry, material, count);
  mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  mesh.frustumCulled = false;
  const items = [];
  const dummy = new THREE.Object3D();
  const tint = new THREE.Color();
  for (let i = 0; i < count; i++) {
    items.push({
      x: (random() - 0.5) * 18,
      z: (random() - 0.5) * 18,
      height: 0.55 + random() * 7.2,
      angle: random() * Math.PI * 2,
      spin: (random() - 0.5) * 2.8,
      size: 0.62 + random() * 0.75,
      fall: fallRate * (0.65 + random() * 0.7),
      drift: (random() - 0.5) * 0.55
    });
    tint.setHex(palette[i % palette.length]);
    mesh.setColorAt(i, tint);
  }
  if (mesh.instanceColor) {
    mesh.instanceColor.setUsage(THREE.StaticDrawUsage);
    mesh.instanceColor.needsUpdate = true;
  }
  mesh.computeBoundingSphere();
  parent.add(mesh);
  return { mesh, items, random, dummy, baseSize, maxCount: count };
}

function updateField(field, dt, camera, ground, elapsed, intensity, petals = false) {
  const { mesh, items, random, dummy, baseSize, maxCount } = field;
  const activeCount = Math.max(0, Math.min(maxCount, Math.round(maxCount * intensity)));
  mesh.count = activeCount;
  mesh.material.opacity = Math.min(0.9, 0.35 + 0.55 * intensity);
  const cameraPosition = camera.position;
  for (let i = 0; i < activeCount; i++) {
    const item = items[i];
    item.height -= dt * item.fall;
    item.x += dt * (item.drift + Math.sin(elapsed * 0.6 + item.angle) * (petals ? 0.13 : 0.2));
    item.z += dt * Math.cos(elapsed * 0.45 + item.angle) * (petals ? 0.11 : 0.16);
    if (item.height < 0.24 || Math.abs(item.x) > 10 || Math.abs(item.z) > 10) {
      item.x = (random() - 0.5) * 18;
      item.z = (random() - 0.5) * 18;
      item.height = 4.2 + random() * 4.5;
      item.angle = random() * Math.PI * 2;
      item.spin = (random() - 0.5) * 2.8;
    }
    dummy.position.set(cameraPosition.x + item.x, ground + item.height, cameraPosition.z + item.z);
    dummy.rotation.set(item.angle + elapsed * 0.15, item.spin + elapsed * 0.12, item.angle + item.spin * elapsed);
    dummy.scale.setScalar(baseSize * item.size);
    dummy.updateMatrix();
    mesh.setMatrixAt(i, dummy.matrix);
  }
  mesh.instanceMatrix.needsUpdate = true;
}

export function createSeasonalDecorations(scene, ecology = worldEcology) {
  const root = new THREE.Group();
  root.name = 'seasonalDecorations';
  scene.add(root);
  // Leaf size: a full-size unit shape scaled by baseSize × size. These tuned
  // values keep leaves a few centimetres across; larger cards read as flat
  // banners, and as edge-on slivers when they settle near the ground.
  const autumn = particleField(root, 74, leafGeometry(), [0xb84b2e, 0xd28a36, 0x9d672c, 0xc7a34c, 0x6e4f31], 419, 0.19, 0.72);
  const spring = particleField(root, 62, petalGeometry(), [0xf3b6ca, 0xffdce5, 0xfff0db, 0xe7a8c1], 814, 0.14, 0.52);
  autumn.mesh.visible = false;
  spring.mesh.visible = false;

  let season = 'autumn';
  let elapsed = 0;
  function setSeason(next) {
    season = resolveSeason(next, SEASON_ORDER);
    return season;
  }
  function update(dt, camera, ground, outdoors) {
    elapsed += dt;
    const eco = ecology?.state;
    const leafIntensity = eco ? eco.leafFall : (season === 'autumn' ? 0.6 : 0);
    const petalIntensity = eco ? eco.petalFall : (season === 'spring' ? 0.7 : 0);
    const showAutumn = outdoors && leafIntensity > 0.03;
    const showSpring = outdoors && petalIntensity > 0.03;
    autumn.mesh.visible = showAutumn;
    spring.mesh.visible = showSpring;
    if (!outdoors || !camera) return;
    if (showAutumn) updateField(autumn, dt, camera, ground, elapsed, leafIntensity, false);
    if (showSpring) updateField(spring, dt, camera, ground, elapsed, petalIntensity, true);
  }
  return { available: SEASON_ORDER, setSeason, update };
}
