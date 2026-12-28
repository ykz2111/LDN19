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
// Hi-vis vest, navy uniform, cap with TfL badge, radio, lanyard.
export function createStaffCharacter(rng = Math.random) {
  const materials = {
    skin: cachedMat(0xe8b896, .72),
    navy: cachedMat(0x1e2d4a, .82),
    hivis: cachedMat(0xe8e020, .62),
    black: cachedMat(0x1a1a1a, .82),
    silver: cachedMat(0xb0b5ba, .32, .62),
  };

  // Head
  const headProfile = [
    [0, .04], [.06, .04], [.10, .06], [.125, .10], [.128, .14],
    [.125, .18], [.11, .22], [.06, .24], [0, .25],
  ];
  const head = revolve(headProfile, 14, { smooth: 45 });
  translate(head, [0, 0, 1.44]);

  // Cap
  const capProfile = [[0, 0], [.138, 0], [.138, .05], [.135, .06], [0, .06]];
  const cap = revolve(capProfile, 14, { smooth: 40 });
  translate(cap, [0, 0, 1.62]);

  // Torso
  const torso = roundedBox([-.18, -.10, .86, .18, .10, 1.38], BEVEL.carcass, 2);

  // Hi-vis vest
  const vest = roundedBox([-.19, -.005, .90, .19, .115, 1.32], BEVEL.panel, 1);

  // Reflective bands
  const band1 = roundedBox([-.195, .005, 1.04, .195, .012, 1.075], BEVEL.hardware, 1);
  const band2 = roundedBox([-.195, .005, 1.18, .195, .012, 1.215], BEVEL.hardware, 1);

  // Arms
  const armParts = [];
  for (const side of [-1, 1]) {
    const armProfile = [[0, 0], [.052, 0], [.054, .24], [.048, .48], [0, .48]];
    const arm = revolve(armProfile, 8, { smooth: 42 });
    translate(arm, [side * .235, 0, .90]);
    armParts.push(arm);
  }

  // Legs
  const legParts = [];
  for (const side of [-1, 1]) {
    const legProfile = [[0, 0], [.068, 0], [.070, .39], [.055, .78], [0, .78]];
    const leg = revolve(legProfile, 8, { smooth: 42 });
    translate(leg, [side * .105, 0, .08]);
    legParts.push(leg);
  }

  // Shoes
  const shoeParts = [];
  for (const side of [-1, 1]) {
    shoeParts.push(roundedBox([side * .105 - .055, -.11, 0, side * .105 + .055, .11, .08], BEVEL.panel, 1));
  }

  // Hands
  const handParts = [];
  for (const side of [-1, 1]) {
    const handProfile = [[0, 0], [.035, 0], [.045, .03], [.045, .06], [.035, .09], [0, .09]];
    const hand = revolve(handProfile, 8, { smooth: 45 });
    translate(hand, [side * .235, 0, .86]);
    handParts.push(hand);
  }

  // Radio on shoulder
  const radio = roundedBox([.18, .02, 1.28, .22, .08, 1.38], BEVEL.hardware, 1);

  const group = buildGroup({
    skin: [head, ...handParts],
    navy: [torso, cap, ...armParts, ...legParts],
    hivis: [vest],
    silver: [band1, band2],
    black: [...shoeParts, radio],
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
    const tyre = revolve(tyreProfile, 20, { smooth: 42 });
    translate(tyre, [side * .32, 0, .30]);
    wheelParts.push(tyre);
    // Hub
    const hubProfile = [[0, 0], [.03, 0], [.03, .04], [0, .04]];
    const hub = revolve(hubProfile, 10, { smooth: 40 });
    translate(hub, [side * .32, 0, .33]);
    wheelParts.push(hub);
  }

  // Casters
  for (const side of [-1, 1]) {
    const casterProfile = [[0, 0], [.02, 0], [.065, .01], [.065, .03], [.02, .04], [0, .04]];
    const caster = revolve(casterProfile, 12, { smooth: 42 });
    translate(caster, [side * .22, -.38, .08]);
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
    const thigh = revolve(thighProfile, 8, { smooth: 42 });
    translate(thigh, [side * .1, -.18, .52]);
    legParts.push(thigh);
  }

  const group = buildGroup({
    rubber: wheelParts.filter((_, i) => i % 3 === 0),
    chrome: [...wheelParts.filter((_, i) => i % 3 !== 0), ...frameParts],
    black: [seat, back],
    skin: [head],
    shirt: [torso],
    pants: legParts,
  }, materials, { name: 'wheelchair-user' });

  return { group, scale: 1.0 };
}
