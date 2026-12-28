// O2-01 / O2-02 · The O2 dome exterior and entrance
// Revolved membrane, 12 yellow masts with finials, swept tension cables.
// Used by venue.js for the North Greenwich quick-travel area.
import * as THREE from 'three';
import {
  revolve, roundedBox, tubeAlong, circle, buildGroup,
  translate, smoothShade, BEVEL
} from './procedural-mesh.js';

// Build the O2 dome exterior at game scale.
// The real dome spans 365 m; at game scale this is compressed to fit
// the venue.js staging origin at 12500.
export function buildO2Exterior(scale = 1) {
  const materials = {
    membrane: new THREE.MeshStandardMaterial({ color: 0xf0ece4, roughness: .72, metalness: .05 }),
    yellow: new THREE.MeshStandardMaterial({ color: 0xf5c518, roughness: .42, metalness: .38 }),
    steel: new THREE.MeshStandardMaterial({ color: 0x8a8e92, roughness: .38, metalness: .65 }),
    dark: new THREE.MeshStandardMaterial({ color: 0x2a2a2a, roughness: .82 }),
  };

  // Dome membrane: revolved catenary-like profile
  // Radius ~30 m, height ~10 m at game scale
  const R = 30 * scale, H = 10 * scale;
  const domeProfile = [];
  const segs = 32;
  for (let i = 0; i <= segs; i++) {
    const t = i / segs;
    const r = R * Math.cos(t * Math.PI * .42);
    const z = H * Math.sin(t * Math.PI * .42);
    domeProfile.push([r, z]);
  }
  domeProfile.push([0, domeProfile[domeProfile.length - 1][1] + .1 * scale]);
  const dome = revolve(domeProfile, 48, { smooth: 45 });

  // 12 yellow masts
  const mastParts = [], cableParts = [];
  const mastR = 27 * scale, mastH = 32 * scale;
  for (let i = 0; i < 12; i++) {
    const angle = (i / 12) * Math.PI * 2;
    const mx = Math.cos(angle) * mastR;
    const my = Math.sin(angle) * mastR;

    // Tapered mast column
    const mastProfile = [
      [0, 0], [.35 * scale, 0], [.35 * scale, .2 * scale],
      [.30 * scale, mastH * .96], [.22 * scale, mastH], [0, mastH],
    ];
    const mast = revolve(mastProfile, 10, { smooth: 42 });
    translate(mast, [mx, my, 0]);
    mastParts.push(mast);

    // Finial sphere
    const finialProfile = [
      [0, 0], [.5 * scale, 0], [.6 * scale, .2 * scale],
      [.6 * scale, .5 * scale], [.5 * scale, .7 * scale], [0, .7 * scale],
    ];
    const finial = revolve(finialProfile, 10, { smooth: 45 });
    translate(finial, [mx, my, mastH - .2 * scale]);
    mastParts.push(finial);

    // Tension cables
    const cableProfile = circle(.04 * scale, 4);
    // Outer cable to dome edge
    const outerX = Math.cos(angle) * R * .98;
    const outerY = Math.sin(angle) * R * .98;
    cableParts.push(tubeAlong(
      [[mx, my, mastH], [outerX, outerY, H * .3]],
      cableProfile, { cap: true }
    ));
    // Inner cable to dome centre
    const innerR = 6 * scale;
    const innerX = Math.cos(angle) * innerR;
    const innerY = Math.sin(angle) * innerR;
    cableParts.push(tubeAlong(
      [[mx, my, mastH], [innerX, innerY, H * .7]],
      cableProfile, { cap: true }
    ));
  }

  // Ground disc
  const groundProfile = [[0, 0], [R * 1.1, 0], [R * 1.1, .1 * scale], [0, .1 * scale]];
  const ground = revolve(groundProfile, 48, { smooth: 40 });

  return buildGroup({
    membrane: [dome],
    yellow: mastParts,
    steel: cableParts,
    dark: [ground],
  }, materials, { name: 'o2-exterior' });
}
