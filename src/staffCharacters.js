// PERSON-03 · Station staff, steward, reception staff, cleaner, courier, supporters
// PERSON-04 · Wheelchair user, cane user, pushchair, suitcase, umbrella, backpack
// Extends the existing characters.js factory with new roles.
import * as THREE from 'three';
import {
  revolve, roundedBox, tubeAlong, circle, buildGroup,
  translate, smoothShade, BEVEL
} from './procedural-mesh.js';

const geoCache = new Map();
const matCache = new Map();

function cachedMat(color, roughness = .78, metalness = .04) {
  const key = `${color}:${roughness}:${metalness}`;
  if (!matCache.has(key)) matCache.set(key, new THREE.MeshStandardMaterial({ color, roughness, metalness }));
  return matCache.get(key);
}

// ── PERSON-03 · Station staff ────────────────────────────────────────────
// Sculpted anatomical station staff in TfL navy uniform, contoured hi-vis vest,
// wrapped reflective bands, shoulder cuffs, peaked cap and shoulder radio.
export function createStaffCharacter(rng = Math.random) {
  const materials = {
    skin: cachedMat(0xe8b896, .72),
    navy: cachedMat(0x1e2d4a, .82),
    hivis: cachedMat(0xd4d022, .62),
    black: cachedMat(0x1a1a1a, .78),
    silver: cachedMat(0xc4ccd2, .26, .72),
  };

  // Sculpted head & neck
  const headProfile = [
    [0, 0], [.058, .01], [.066, .06], [.102, .11], [.122, .16],
    [.124, .21], [.112, .26], [.068, .29], [0, .30],
  ];
  const head = revolve(headProfile, 16, { smooth: 45 });
  translate(head, [0, 0, 1.38]);

  // Crown + curved front cap visor
  const capProfile = [[0, 0], [.128, 0], [.132, .055], [.105, .092], [0, .10]];
  const cap = revolve(capProfile, 16, { smooth: 42 });
  translate(cap, [0, 0, 1.59]);
  const peak = roundedBox([-.095, .06, 1.585, .095, .175, 1.602], BEVEL.hardware, 2);

  // Tapered chest + hip core & contoured hi-vis vest wrapping smoothly around waist/chest
  const torsoProfile = [
    [0, .82], [.148, .84], [.172, .94], [.162, 1.12], [.188, 1.30], [.155, 1.40], [.068, 1.43], [0, 1.43]
  ];
  const torso = revolve(torsoProfile, 18, { smooth: 42 });
  const vestProfile = [
    [.160, .89], [.182, .94], [.174, 1.12], [.196, 1.29], [.158, 1.36], [.138, 1.36]
  ];
  const vest = revolve(vestProfile, 18, { smooth: 42, capStart: false, capEnd: false });
  for (const m of [torso, vest]) {
    for (const v of m.verts) { v[1] *= 0.68; }
  }

  // Wrap-around reflective torso tapes
  const band1 = revolve([[.178, 1.00], [.183, 1.00], [.180, 1.04], [.175, 1.04]], 18, { smooth: 40, capStart: false, capEnd: false });
  const band2 = revolve([[.188, 1.16], [.195, 1.16], [.198, 1.20], [.191, 1.20]], 18, { smooth: 40, capStart: false, capEnd: false });
  for (const m of [band1, band2]) for (const v of m.verts) { v[1] *= 0.68; }

  // Angled relaxed arms (shoulder -> elbow -> cuff) & tapered hands
  const armParts = [];
  const handParts = [];
  for (const side of [-1, 1]) {
    armParts.push(tubeAlong([
      [side * .188, 0, 1.34], [side * .232, .015, 1.11], [side * .218, .055, .89]
    ], circle(.048, 9), { cap: true }));
    const hand = revolve([[0, 0], [.032, .01], [.040, .04], [.036, .08], [0, .095]], 9, { smooth: 44 });
    translate(hand, [side * .218, .055, .80]);
    handParts.push(hand);
  }

  // Tapered trousers (hip -> knee -> ankle) & contoured Derby shoes
  const legParts = [];
  const shoeParts = [];
  for (const side of [-1, 1]) {
    const leg = revolve([[0, 0], [.054, 0], [.062, .38], [.076, .78], [0, .79]], 12, { smooth: 42 });
    translate(leg, [side * .102, 0, .06]);
    legParts.push(leg);
    shoeParts.push(roundedBox([side * .102 - .048, -.08, 0, side * .102 + .048, .125, .068], .02, 2));
  }

  // Shoulder radio + lapel antenna
  const radio = roundedBox([.165, .02, 1.23, .205, .075, 1.33], BEVEL.hardware, 1);
  const aerial = tubeAlong([[.185, .048, 1.33], [.192, .048, 1.43]], circle(.005, 6), { cap: true });

  const group = buildGroup({
    skin: [head, ...handParts],
    navy: [torso, cap, peak, ...armParts, ...legParts],
    hivis: [vest],
    silver: [band1, band2],
    black: [...shoeParts, radio, aerial],
  }, materials, { name: 'station-staff' });

  return { group, scale: .94 + rng() * .08 };
}

// ── PERSON-04 · Wheelchair user ──────────────────────────────────────────
// Self-propelled chair with large rear wheels, push rims, casters.
export function createWheelchairUser(rng = Math.random) {
  const materials = {
    skin: cachedMat(0xd49a6a, .72),
    shirt: cachedMat(0x2563eb, .75),
    pants: cachedMat(0x1f2937, .82),
    black: cachedMat(0x1a1a1a, .82),
    chrome: cachedMat(0xb8c0c5, .25, .82),
    rubber: cachedMat(0x2a2a2a, .90, .02),
  };

  // Rear wheels
  const wheelParts = [];
  const tyreProfile = [
    [0, 0], [.05, 0], [.05, .02],
    [.26, .02], [.28, .03], [.28, .07], [.26, .08],
    [.05, .08], [.05, .10], [0, .10],
  ];
  for (const side of [-1, 1]) {
    const tyre = revolve(tyreProfile, 20, { smooth: 42, axis: "x" });
    translate(tyre, [side * .32 - .05, 0, .28]);
    wheelParts.push(tyre);
    // Hub
    const hubProfile = [[0, 0], [.03, 0], [.03, .04], [0, .04]];
    const hub = revolve(hubProfile, 10, { smooth: 40, axis: "x" });
    translate(hub, [side * .32 - .02, 0, .28]);
    wheelParts.push(hub);
  }

  // Casters
  for (const side of [-1, 1]) {
    const casterProfile = [[0, 0], [.02, 0], [.065, .01], [.065, .03], [.02, .04], [0, .04]];
    const caster = revolve(casterProfile, 12, { smooth: 42, axis: "x" });
    translate(caster, [side * .22 - .02, -.38, .065]);
    wheelParts.push(caster);
  }

  // Frame tubes
  const frameParts = [];
  for (const side of [-1, 1]) {
    const sideRail = tubeAlong(
      [[side * .28, 0, .48], [side * .28, -.08, .50], [side * .28, .14, .96]],
      circle(.012, 6), { cap: true }
    );
    frameParts.push(sideRail);
  }

  // Seat and back
  const seat = roundedBox([-.24, -.21, .46, .24, .21, .51], BEVEL.panel, 2);
  const back = roundedBox([-.24, .16, .55, .24, .20, .93], BEVEL.panel, 2);

  // Person: head, torso
  const headProfile = [
    [0, .02], [.06, .02], [.10, .05], [.115, .09], [.115, .14],
    [.10, .18], [.06, .21], [0, .22],
  ];
  const head = revolve(headProfile, 12, { smooth: 45 });
  translate(head, [0, .08, .86]);

  const torso = roundedBox([-.16, -.09, .56, .16, .09, .84], BEVEL.carcass, 2);
  translate(torso, [0, .06, 0]);

  // Legs on seat
  const legParts = [];
  for (const side of [-1, 1]) {
    const thighProfile = [[0, 0], [.06, 0], [.06, .32], [0, .32]];
    const thigh = revolve(thighProfile, 8, { smooth: 42, axis: "y" });
    translate(thigh, [side * .1, -.32, .55]);
    legParts.push(thigh);
    legParts.push(tubeAlong([[side * .1, -.32, .55], [side * .1, -.36, .18]], circle(.055, 8), {cap:true}));
  }

  const group = buildGroup({
    rubber: [wheelParts[0], wheelParts[2], wheelParts[4], wheelParts[5]],
    chrome: [wheelParts[1], wheelParts[3], ...frameParts],
    black: [seat, back],
    skin: [head],
    shirt: [torso],
    pants: legParts,
  }, materials, { name: 'wheelchair-user' });

  return { group, scale: 1.0 };
}
