import * as THREE from 'three';
import { SEASON_ORDER, resolveSeason } from './seasons.js';
import { worldEcology } from './ecology.js';
import { OVERHEAD_SHELTERS } from './districtCells.js';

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

// Select the nearest copy of an 18 m periodic wind field. The camera only
// determines which copy is visible; it never contributes to its velocity.
const wrap = (p, eye) => p - 18 * Math.round((p - eye) / 18);
const smooth = THREE.MathUtils.smoothstep;

function updateField(field, camera, ground, elapsed, intensity, shelter, ceiling, evening) {
  const { mesh, items, dummy, baseSize, maxCount } = field;
  const density = Math.min(1, intensity) * maxCount;
  mesh.count = Math.ceil(density);
  mesh.material.opacity = Math.min(.9, .4 + .55 * intensity);
  mesh.material.color.setScalar(evening ? .22 : 1);
  const eye = camera.position;
  for (let i = 0; i < mesh.count; i++) {
    const item = items[i];
    const phase = elapsed * .95 + item.angle;
    const flutter = Math.sin(phase * 2.3);
    const x = wrap(item.x + (.32 + item.drift) * elapsed + .28 * Math.sin(phase), eye.x);
    const z = wrap(item.z + .54 * elapsed + .34 * Math.cos(phase * .73), eye.z);
    const h = THREE.MathUtils.euclideanModulo(item.height - elapsed * item.fall, 8);
    // Keep an airborne leaf at its release elevation when stepping off a kerb.
    if (item.floor == null || h > item.lastHeight || Math.abs(ground - item.floor) > 1.5) item.floor = ground;
    item.lastHeight = h;
    const y = item.floor + h + .07 * flutter;
    dummy.position.set(x, y, z);
    dummy.rotation.set(1.05 + flutter * .6, phase * .75, item.angle + item.spin * elapsed);
    let weight = Math.min(1, density - i) * smooth(y - ground, .09, .65) * (1 - smooth(h, 6.8, 8));
    weight *= 1 - smooth(Math.max(Math.abs(x - eye.x), Math.abs(z - eye.z)), 7, 9);
    weight *= smooth(dummy.position.distanceToSquared(eye), 1, 5);
    // The nearest roof can change while the particle stays put. Test the
    // entire field against nearby roofs, including both bridge galleries.
    let clearance = shelter ? Math.max(Math.abs(x - shelter[0]) - shelter[2], Math.abs(z - shelter[1]) - shelter[3], y - ceiling) : Infinity;
    for (const roof of OVERHEAD_SHELTERS) {
      if (y < roof.minY || y > roof.ceilingY + .55) continue;
      clearance = Math.min(clearance, Math.max(Math.abs(x - roof.x) - roof.halfW,
        Math.abs(z + roof.s) - roof.halfD, y - roof.ceilingY));
    }
    weight *= smooth(clearance, .07, .55);
    dummy.scale.setScalar(baseSize * item.size * weight);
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
  function update(dt, camera, ground, outdoors, shelter = null, ceiling = 0, rain = 0, evening = false) {
    elapsed += dt;
    const eco = ecology?.state;
    const leafIntensity = eco ? eco.leafFall : (season === 'autumn' ? 0.6 : 0);
    const petalIntensity = eco ? eco.petalFall : (season === 'spring' ? 0.7 : 0);
    const showAutumn = outdoors && leafIntensity > 0.03;
    const showSpring = outdoors && petalIntensity > 0.03;
    autumn.mesh.visible = showAutumn;
    spring.mesh.visible = showSpring;
    if (!outdoors || !camera) return;
    // Wet air carries fewer leaves: rain thins the field without changing its density state.
    if (showAutumn) updateField(autumn, camera, ground, elapsed, leafIntensity * (1 - .35 * Math.min(1, rain)), shelter, ceiling, evening);
    if (showSpring) updateField(spring, camera, ground, elapsed, petalIntensity * (1 - .35 * Math.min(1, rain)), shelter, ceiling, evening);
  }
  return { available: SEASON_ORDER, setSeason, update };
}
