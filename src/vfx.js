import * as THREE from 'three';
import { groundAt } from './coords.js';
import { isUnderOverheadShelter } from './districtCells.js';

// Pooled procedural VFX system:
// 1. Rain splash ripple rings on wet ground (normalized lifetime curve).
// 2. Winter/evening atmospheric sparkle motes around the player.
// Zero per-frame allocations; all instances live in pre-allocated pools.
export function createProceduralVfx(scene, groundHeight = groundAt) {
  const group = new THREE.Group();
  group.name = 'ProceduralVfx';
  scene.add(group);

  // --- 1. Pooled rain micro-splash flecks on wet surfaces ---
  const RIPPLE_COUNT = 64;
  const rippleGeo = new THREE.RingGeometry(0.015, 0.032, 12);
  rippleGeo.rotateX(-Math.PI / 2);
  const rippleMat = new THREE.MeshBasicMaterial({
    color: 0xcfe4f7,
    transparent: true,
    opacity: 0.2,
    depthWrite: false,
    blending: THREE.NormalBlending,
  });
  const rippleMesh = new THREE.InstancedMesh(rippleGeo, rippleMat, RIPPLE_COUNT);
  rippleMesh.name = 'RainRipples';
  rippleMesh.frustumCulled = false;
  rippleMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  group.add(rippleMesh);

  const rActive = new Uint8Array(RIPPLE_COUNT);
  const rAge = new Float32Array(RIPPLE_COUNT);
  const rLife = new Float32Array(RIPPLE_COUNT);
  const rX = new Float32Array(RIPPLE_COUNT);
  const rY = new Float32Array(RIPPLE_COUNT);
  const rZ = new Float32Array(RIPPLE_COUNT);
  let rCursor = 0;

  // --- 2. Pooled winter/evening atmospheric motes ---
  const MOTE_COUNT = 72;
  const moteGeo = new THREE.OctahedronGeometry(0.025, 0);
  const moteMat = new THREE.MeshBasicMaterial({
    color: 0xffe4b8,
    transparent: true,
    opacity: 0.65,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const moteMesh = new THREE.InstancedMesh(moteGeo, moteMat, MOTE_COUNT);
  moteMesh.name = 'AtmosphericMotes';
  moteMesh.frustumCulled = false;
  moteMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  group.add(moteMesh);

  const mActive = new Uint8Array(MOTE_COUNT);
  const mAge = new Float32Array(MOTE_COUNT);
  const mLife = new Float32Array(MOTE_COUNT);
  const mX = new Float32Array(MOTE_COUNT);
  const mY = new Float32Array(MOTE_COUNT);
  const mZ = new Float32Array(MOTE_COUNT);
  const mVy = new Float32Array(MOTE_COUNT);
  let mCursor = 0;

  const dummy = new THREE.Object3D();
  let spawnAccum = 0;
  let moteAccum = 0;
  let seed = 1337;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };

  function spawnRipple(x, z) {
    const s = -z;
    const y = groundHeight(x, s) + 0.018;
    if (isUnderOverheadShelter(x, y, s)) return;
    const idx = rCursor;
    rCursor = (rCursor + 1) % RIPPLE_COUNT;
    rActive[idx] = 1;
    rAge[idx] = 0;
    rLife[idx] = 0.28 + rand() * 0.22;
    rX[idx] = x;
    rY[idx] = y;
    rZ[idx] = z;
  }

  function spawnMote(x, y, z) {
    if (isUnderOverheadShelter(x, y, -z)) return;
    const idx = mCursor;
    mCursor = (mCursor + 1) % MOTE_COUNT;
    mActive[idx] = 1;
    mAge[idx] = 0;
    mLife[idx] = 1.6 + rand() * 1.4;
    mX[idx] = x;
    mY[idx] = y;
    mZ[idx] = z;
    mVy[idx] = 0.18 + rand() * 0.22;
  }

  function update(dt, playerPos, { rain = 0, puddles = 0, winter = false, evening = false, outdoor = true } = {}) {
    group.visible = outdoor;
    if (!outdoor || !playerPos) return;

    const stepDt = Math.min(dt, 0.05);

    // Subtle ground-splash flecks only where rain strikes wet outdoor ground.
    if (rain > 0.05 && puddles > 0.08) {
      spawnAccum += stepDt * rain * 24;
      while (spawnAccum >= 1) {
        spawnAccum -= 1;
        const angle = rand() * Math.PI * 2;
        const radius = 1.0 + rand() * 12.0;
        spawnRipple(playerPos.x + Math.cos(angle) * radius, playerPos.z + Math.sin(angle) * radius);
      }
    } else {
      spawnAccum = 0;
    }

    // Update ripple pool with normalized lifetime curve
    for (let i = 0; i < RIPPLE_COUNT; i++) {
      if (!rActive[i]) {
        dummy.scale.setScalar(0);
        dummy.updateMatrix();
        rippleMesh.setMatrixAt(i, dummy.matrix);
        continue;
      }
      rAge[i] += stepDt;
      const u = rAge[i] / rLife[i];
      if (u >= 1) {
        rActive[i] = 0;
        dummy.scale.setScalar(0);
      } else {
        const s = 0.6 + u * 1.4;
        const fade = Math.sin(u * Math.PI);
        dummy.position.set(rX[i], rY[i], rZ[i]);
        dummy.scale.set(s * fade, 1, s * fade);
      }
      dummy.updateMatrix();
      rippleMesh.setMatrixAt(i, dummy.matrix);
    }
    rippleMesh.instanceMatrix.needsUpdate = true;

    // Spawn atmospheric motes in winter or evening
    const moteRate = (winter ? 10 : 0) + (evening ? 12 : 0);
    if (moteRate > 0) {
      moteAccum += stepDt * moteRate;
      while (moteAccum >= 1) {
        moteAccum -= 1;
        const angle = rand() * Math.PI * 2;
        const radius = 1.5 + rand() * 14.0;
        spawnMote(
          playerPos.x + Math.cos(angle) * radius,
          playerPos.y - 0.5 + rand() * 3.5,
          playerPos.z + Math.sin(angle) * radius
        );
      }
    } else {
      moteAccum = 0;
    }

    for (let i = 0; i < MOTE_COUNT; i++) {
      if (!mActive[i]) {
        dummy.scale.setScalar(0);
        dummy.updateMatrix();
        moteMesh.setMatrixAt(i, dummy.matrix);
        continue;
      }
      mAge[i] += stepDt;
      const u = mAge[i] / mLife[i];
      if (u >= 1) {
        mActive[i] = 0;
        dummy.scale.setScalar(0);
      } else {
        mY[i] += mVy[i] * stepDt;
        const bell = Math.sin(u * Math.PI);
        dummy.position.set(mX[i], mY[i], mZ[i]);
        dummy.scale.setScalar(bell);
      }
      dummy.updateMatrix();
      moteMesh.setMatrixAt(i, dummy.matrix);
    }
    moteMesh.instanceMatrix.needsUpdate = true;
  }

  function dispose() {
    rippleGeo.dispose();
    rippleMat.dispose();
    moteGeo.dispose();
    moteMat.dispose();
    group.removeFromParent();
  }

  return { group, update, dispose };
}
