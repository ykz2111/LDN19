// STREET-02 · Royal Mail pillar post box (Type K)
// STREET-03 · Bus shelter, utility cabinets
// Instanced via the furniture batch system. Coordinates are (x, s) in world space.
import {
  revolve, roundedBox, box, buildGroup, cleanMesh, smoothShade,
  BEVEL, SMOOTH, translate
} from './procedural-mesh.js';
import * as THREE from 'three';

// ── STREET-02 · Pillar post box ──────────────────────────────────────────
// Type K cylindrical pillar box: 1.37 m tall, 0.51 m body diameter.
// Revolved profile with dome, flared plinth, aperture slot.
const postBoxCache = { geometry: null, material: null };

export function postBoxPrototype() {
  if (postBoxCache.geometry) return postBoxCache;

  const materials = {
    red: new THREE.MeshStandardMaterial({ color: 0xc8102e, roughness: .68, metalness: .08 }),
    black: new THREE.MeshStandardMaterial({ color: 0x1a1a1a, roughness: .82, metalness: .04 }),
  };

  // Main body: revolved profile from base to dome apex
  const bodyProfile = [
    [0, 0], [.280, 0], [.280, .04], [.265, .06],
    [.255, .16], [.255, 1.24], [.262, 1.28], [.270, 1.32],
    [.260, 1.38], [.220, 1.44], [.140, 1.48], [0, 1.50],
  ];
  const body = revolve(bodyProfile, 24, { smooth: 42 });

  // Plinth ring (darker)
  const plinthProfile = [
    [.255, -.005], [.285, -.005], [.285, .06], [.265, .06],
    [.265, .16], [.255, .16],
  ];
  const plinth = revolve(plinthProfile, 24, { smooth: 40, capStart: false, capEnd: false });

  // Top band ring
  const bandProfile = [[.256, 1.26], [.264, 1.26], [.264, 1.30], [.256, 1.30]];
  const band = revolve(bandProfile, 24, { smooth: 40, capStart: false, capEnd: false });

  const group = buildGroup({
    red: [body],
    black: [plinth, band],
  }, materials, { name: 'postbox' });

  // Flatten to a single merged geometry for instancing
  const merged = new THREE.BufferGeometry();
  const positions = [], normals = [], uvs = [];
  group.traverse(child => {
    if (!child.isMesh) return;
    const geo = child.geometry;
    const pos = geo.attributes.position;
    const nrm = geo.attributes.normal;
    const uv = geo.attributes.uv;
    const col = child.material.color;
    for (let i = 0; i < pos.count; i++) {
      positions.push(pos.getX(i), pos.getY(i), pos.getZ(i));
      normals.push(nrm.getX(i), nrm.getY(i), nrm.getZ(i));
      uvs.push(uv ? uv.getX(i) : 0, uv ? uv.getY(i) : 0);
    }
  });
  merged.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  merged.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  merged.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));

  postBoxCache.geometry = merged;
  postBoxCache.material = materials.red;
  return postBoxCache;
}

// ── STREET-03 · Bus shelter ──────────────────────────────────────────────
// TfL-style bus shelter: 4.2 m long, 1.5 m deep, 2.5 m tall.
// Glass panels on three sides, steel frame, bench inside.
const shelterCache = { geometry: null, material: null };

export function busShelterPrototype() {
  if (shelterCache.geometry) return shelterCache;

  const frame = new THREE.MeshStandardMaterial({ color: 0x2a3040, roughness: .45, metalness: .65 });

  // Four corner posts
  const parts = [];
  for (const x of [-.6, .6]) {
    for (const z of [-2.1, 2.1]) {
      const post = roundedBox([x-.04, z-.04, 0, x+.04, z+.04, 2.5], BEVEL.hardware, 1);
      parts.push(post);
    }
  }
  // Roof slab
  parts.push(roundedBox([-.72, -2.2, 2.46, .72, 2.2, 2.54], BEVEL.panel, 1));
  // Bench
  parts.push(roundedBox([.3, -1.8, .42, .55, 1.8, .48], BEVEL.panel, 1));

  const group = buildGroup({ frame: parts }, { frame }, { name: 'bus-shelter' });

  // Flatten for instancing
  const positions = [], norms = [], uv = [];
  group.traverse(child => {
    if (!child.isMesh) return;
    const geo = child.geometry;
    for (let i = 0; i < geo.attributes.position.count; i++) {
      positions.push(geo.attributes.position.getX(i), geo.attributes.position.getY(i), geo.attributes.position.getZ(i));
      norms.push(geo.attributes.normal.getX(i), geo.attributes.normal.getY(i), geo.attributes.normal.getZ(i));
      uv.push(0, 0);
    }
  });
  const merged = new THREE.BufferGeometry();
  merged.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  merged.setAttribute('normal', new THREE.Float32BufferAttribute(norms, 3));
  merged.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));

  shelterCache.geometry = merged;
  shelterCache.material = frame;
  return shelterCache;
}

// ── Placement data ───────────────────────────────────────────────────────
// (x, s, yaw) in world coordinates. s is positive southward.
export const POST_BOX_LOCATIONS = [
  { x: -18.5, s: 38, yaw: Math.PI / 2 },       // North End Road near station
  { x: -148, s: 168, yaw: 0 },                   // Albion Way near Felda
  { x: 14.2, s: 268, yaw: -Math.PI / 2 },        // Olympic Way near BOXPARK
  { x: 72, s: 472, yaw: Math.PI },                // Engineers Way
  { x: -30, s: 2586, yaw: Math.PI / 2 },          // Marylebone Road south pavement
];

export const BUS_SHELTER_LOCATIONS = [
  { x: -26, s: -14, yaw: Math.PI / 2 },          // Bridge Road westbound
  { x: 26, s: -14, yaw: -Math.PI / 2 },           // Bridge Road eastbound
  { x: -52, s: 2546, yaw: 0 },                    // Baker Street northbound
  { x: 24, s: 2589, yaw: Math.PI },               // Marylebone Road eastbound
];
