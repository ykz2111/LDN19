import assert from 'node:assert/strict';
import { test } from 'node:test';
import { registerHooks } from 'node:module';

registerHooks({ resolve(id, ctx, next) {
  return next(id === 'three' ? new URL('../vendor/three/three.module.min.js', import.meta.url).href : id, ctx);
} });

// Static imports would run before the browser import map equivalent above.
const { Scene, PerspectiveCamera } = await import('three');
const { createSkyLife } = await import('../src/skyLife.js');
const { worldEcology } = await import('../src/ecology.js');

function setup(t) {
  const scene = new Scene();
  const camera = new PerspectiveCamera();
  const sky = createSkyLife(scene);
  t.after(() => sky.dispose());
  return { scene, camera, ...sky };
}

test('the flock and six aircraft have finite geometry and bounds', t => {
  const { scene, group } = setup(t);
  assert.equal(scene.getObjectByName('SkyLife'), group);
  const flock = group.getObjectByName('Sky birds');
  assert.ok(flock.isInstancedMesh);
  assert.equal(flock.instanceMatrix.count, 14 + 9 + 18);
  assert.equal(group.children.filter(child => child.isGroup).length, 6);
  group.traverse(object => {
    if (!object.isMesh) return;
    const geometry = object.geometry;
    for (const name of ['position', 'normal']) {
      assert.ok(geometry.getAttribute(name).array.every(Number.isFinite), name);
    }
    geometry.computeBoundingSphere();
    const radius = geometry.boundingSphere.radius;
    assert.ok(Number.isFinite(radius) && radius > 0);
  });
});

test('the visible flock follows seasonal bird activity', t => {
  const saved = worldEcology.snapshot();
  t.after(() => worldEcology.restore(saved));
  const { group, update, camera } = setup(t);
  const flock = group.getObjectByName('Sky birds');
  function count(season) {
    worldEcology.settle(season);
    update(1 / 60, camera, true);
    const expected = [14, 9, 18].reduce((n, size) => n + Math.round(size * worldEcology.birdActivity), 0);
    assert.equal(flock.count, expected);
    assert.ok(flock.instanceMatrix.array.every(Number.isFinite));
    assert.ok(Number.isFinite(flock.boundingSphere.radius));
    return flock.count;
  }
  const winter = count('christmas');
  assert.ok(count('summer') > winter);
  assert.equal(count('christmas'), winter);
});

test('helicopters move and their rotors turn independently of their bodies', t => {
  const { group, camera, update } = setup(t);
  update(1 / 60, camera, true);
  const helicopters = group.children.filter(child => child.isGroup && child.children.length === 2);
  assert.equal(helicopters.length, 2);
  const [helicopter] = helicopters;
  const [body, rotor] = helicopter.children;
  const start = helicopter.position.clone();
  const orientation = body.quaternion.clone();
  const angle = rotor.rotation.y;
  update(0.1, camera, true);
  assert.ok(helicopter.visible && helicopter.position.distanceTo(start) > 0);
  assert.ok(body.quaternion.equals(orientation));
  assert.notEqual(rotor.rotation.y, angle);
});

test('sky life is visible only outdoors', t => {
  const { group, update, camera } = setup(t);
  update(1 / 60, camera, true);
  assert.equal(group.visible, true);
  update(1 / 60, camera, false);
  assert.equal(group.visible, false);
});

test('dispose removes the sky group from its parent scene', () => {
  const scene = new Scene();
  const { group, dispose } = createSkyLife(scene);
  assert.equal(group.parent, scene);
  dispose();
  assert.equal(group.parent, null);
  assert.equal(scene.children.length, 0);
});
