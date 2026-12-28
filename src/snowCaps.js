// SNOW-01 · Snow caps, kerb drifts, slush, compacted footsteps, ice patches
// Applied as a weather overlay when forecasts[].snow is true.
// Uses the geometry quality kit for beveled snow volumes.
import * as THREE from 'three';
import { roundedBox, revolve, buildGroup, translate, BEVEL } from './procedural-mesh.js';

const snowMat = new THREE.MeshStandardMaterial({ color: 0xf0f4f8, roughness: .90 });
const slushMat = new THREE.MeshStandardMaterial({ color: 0xd8dce0, roughness: .92 });

// Generate snow cap geometry for a flat rectangular surface.
// Returns a MeshData (z-up) that can be placed with translate().
export function snowCap(w, d, thickness = .08) {
  return roundedBox([-w / 2, -d / 2, 0, w / 2, d / 2, thickness], BEVEL.hardware, 1);
}

// Generate a snow drift along an edge (thicker ridge).
export function snowDrift(length, width = .12, height = .14) {
  return roundedBox([-length / 2, -width / 2, 0, length / 2, width / 2, height], BEVEL.hardware, 1);
}

// Generate a revolved snow cap for a cylindrical object (bollard, lamp top).
export function snowDomeCap(radius, height = .06) {
  const profile = [[0, 0], [radius, 0], [radius * .9, height * .6], [radius * .5, height * .9], [0, height]];
  return revolve(profile, 12, { smooth: 45 });
}

// Build a complete snow overlay group for the Wembley streetscape.
// Called once when snow weather is activated; hidden when cleared.
export function buildSnowOverlay(terrainY) {
  const parts = [];

  // Segmented kerb snow ridges along Olympic Way so every span follows terrainY
  for (const x of [-16, 16]) {
    for (let s0 = 30; s0 < 540; s0 += 30) {
      const s1 = Math.min(540, s0 + 30);
      const mid = (s0 + s1) / 2;
      const drift = snowDrift(.35, s1 - s0, .06);
      translate(drift, [x, -mid, terrainY(x, mid) + .14]);
      parts.push(drift);
    }
  }

  // Bollard snow caps aligned to actual furniture.js bollards
  const bollardPositions = [
    [-6.6, 17], [-4.4, 17], [-2.2, 17], [2.2, 17], [4.4, 17], [6.6, 17],
    [-16.9, 222], [-14.5, 222], [14.5, 222], [16.9, 222],
    [-16.9, 238], [-14.5, 238], [14.5, 238], [16.9, 238]
  ];
  for (const [x, s] of bollardPositions) {
    const cap = snowDomeCap(.1);
    translate(cap, [x, -s, terrainY(x, s) + .99]);
    parts.push(cap);
  }

  // Slush patches on pavements
  const slushParts = [];
  const slushPositions = [
    [8, 120, 1.2, 1.8], [-8, 280, 1.5, 2.0], [12, 400, 1.0, 1.5],
  ];
  for (const [x, s, w, d] of slushPositions) {
    const patch = roundedBox([-w / 2, -d / 2, 0, w / 2, d / 2, .03], BEVEL.hardware, 1);
    translate(patch, [x, -s, terrainY(x, s) + .01]);
    slushParts.push(patch);
  }

  const snowGroup = buildGroup({ snow: parts }, { snow: snowMat }, { name: 'snow-caps' });
  const slushGroup = buildGroup({ slush: slushParts }, { slush: slushMat }, { name: 'slush-patches' });

  const root = new THREE.Group();
  root.name = 'snow-overlay';
  root.add(snowGroup, slushGroup);
  root.visible = false;
  return root;
}
