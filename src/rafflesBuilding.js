import * as THREE from 'three';
import { roomKit } from './roomKit.js';
import { cloth, pillow } from './tourDetails.js';
import { mirror } from './roomBathrooms.js';
import { buildStudioUnit } from './accommodationSuites.js';

// Complete interior reproduction of Raffles House (iQ Sterling Court, 6 Lakeside Way):
// Accessible both from Reception Room Tours AND physically from the central
// Courtyard through four glazed architectural block-core entrances:
//   1. Door 1 (West Wing  · Block A): Ground Communal Hub — Gym, Cinema, Games, Study, Laundry & Event Kitchen
//   2. Door 2 (East Wing  · Block B): 5-Bed En-suite Cluster Flat (Bronze, Plus, Silver, Gold, Premium + Shared Kitchen)
//   3. Door 3 (SW Wing    · Block C): Self-Contained Bronze Studio & Silver Studio Corridor
//   4. Door 4 (SE Wing    · Block D): Refurbished Gold Studio, Platinum Studio & Accessible Adapted Studio Corridor

export const RAFFLES_COURTYARD_DOORS = [
  {
    id: 'raffles-court-door-a', suiteId: 'raffles-block-a',
    block: 'BLOCK A', title: 'Amenities · Gym · Cinema · Laundry',
    side: 'west', x: -11.75, s: 26.3, radius: 2.35,
    returnPose: { x: -10.85, s: 26.3, yaw: -Math.PI / 2 }
  },
  {
    id: 'raffles-court-door-b', suiteId: 'raffles-bronze-ensuite',
    block: 'BLOCK B', title: 'En-suite Cluster Flats (Bronze–Gold)',
    side: 'east', x: 11.75, s: 26.3, radius: 2.35,
    returnPose: { x: 10.85, s: 26.3, yaw: Math.PI / 2 }
  },
  {
    id: 'raffles-court-door-c', suiteId: 'raffles-block-c',
    block: 'BLOCK C', title: 'Bronze & Silver Studios',
    side: 'south', x: -5.8, s: 45.4, radius: 2.35,
    returnPose: { x: -5.8, s: 44.5, yaw: Math.PI }
  },
  {
    id: 'raffles-court-door-d', suiteId: 'raffles-block-d',
    block: 'BLOCK D', title: 'Gold, Platinum & Accessible Studios',
    side: 'south', x: 5.8, s: 45.4, radius: 2.35,
    returnPose: { x: 5.8, s: 44.5, yaw: Math.PI }
  }
];

export const RAFFLES_WING_TOURS = [
  {
    id: 'raffles-block-a', studio: false, apartment: true,
    name: 'Raffles House · Block A Communal Hub', tourTitle: 'Block A · Gym, Cinema & Laundry',
    detail: 'Gym · Cinema · Games · Event Kitchen', tag: 'RAFFLES HOUSE · BLOCK A AMENITIES',
    representative: true, note: 'Ground Amenity Wing · Est. 18.0 × 13.0 m',
    width: 18.0, depth: 13.0, height: 3.25, origin: 9800,
    entry: { x: 0, s: 1.15, yaw: 0, pitch: -0.04, eye: 1.56 }
  },
  {
    id: 'raffles-block-c', studio: true, apartment: true,
    name: 'Raffles House · Block C Studios (Bronze & Silver)', tourTitle: 'Block C · Bronze & Silver Studios',
    detail: '2 walkable studios · private kitchens', tag: 'RAFFLES HOUSE · BLOCK C STUDIOS',
    representative: true, note: 'Bronze (19 m²) & Silver (20.6 m²) Studios',
    width: 3.60, depth: 5.50, height: 2.52, origin: 10000,
    entry: { x: -1.80, s: -0.92, yaw: 0.35, pitch: -0.05, eye: 1.46 }
  },
  {
    id: 'raffles-block-d', studio: true, apartment: true,
    name: 'Raffles House · Block D Studios (Gold, Platinum & Accessible)', tourTitle: 'Block D · Gold, Platinum & Accessible',
    detail: '3 walkable studios · island & adapted kitchens', tag: 'RAFFLES HOUSE · BLOCK D STUDIOS',
    representative: true, note: 'Gold (21.8 m²), Platinum (25.4 m²) & Accessible (27.2 m²)',
    width: 4.20, depth: 5.55, height: 2.56, origin: 10200,
    entry: { x: -4.40, s: -0.92, yaw: 0.42, pitch: -0.05, eye: 1.46 }
  }
];

// Renders the 4 architectural glazed block-core entrances onto the Raffles Courtyard walls
export function buildRafflesCourtyardEntrances(group, S, obstacles, start, end, halfW) {
  const k = roomKit({ origin: 0 }, { materials: S });
  const { box, rod, panel, print, m } = k;
  const frame = 0x222830, iqGreen = 0x325e1c;

  for (const door of RAFFLES_COURTYARD_DOORS) {
    const signTex = print(512, 160, (g, W, H) => {
      g.fillStyle = '#1f2523'; g.fillRect(0, 0, W, H);
      g.fillStyle = '#4c8c2b'; g.fillRect(0, 0, 22, H);
      g.fillStyle = '#8be268'; g.font = 'bold 34px Arial'; g.textAlign = 'left';
      g.fillText(`iQ · ${door.block}`, 40, 56);
      g.fillStyle = '#f4f1e8'; g.font = 'bold 26px Arial';
      g.fillText(door.title, 40, 104);
      g.fillStyle = '#b9c7bc'; g.font = '20px Arial';
      g.fillText('RESIDENT KEYCARD ACCESS  ·  PRESS E TO ENTER', 40, 138);
    });

    const lobbyPreview = print(256, 384, (g, W, H) => {
      const gr = g.createLinearGradient(0, 0, 0, H);
      gr.addColorStop(0, '#fff4dc'); gr.addColorStop(1, '#cbbba2');
      g.fillStyle = gr; g.fillRect(0, 0, W, H);
      g.fillStyle = '#325e1c'; g.fillRect(26, 48, 64, 240);
      g.fillStyle = '#8a6b48'; g.fillRect(116, 84, 110, 204);
      g.fillStyle = '#ffffffaa'; g.fillRect(54, 18, 148, 16);
    }, true);

    if (door.side === 'west' || door.side === 'east') {
      const sgn = door.side === 'west' ? -1 : 1;
      const wx = sgn * (halfW - 0.06);
      const yaw = sgn < 0 ? Math.PI / 2 : -Math.PI / 2;
      // Canopy, warm soffit glow, glazed double-door frame, pull handles, illuminated plaque & mat
      box(frame, wx - sgn * 0.48, 2.74, door.s, 1.06, 0.12, 2.72);
      box(m.light, wx - sgn * 0.46, 2.67, door.s, 0.84, 0.02, 2.40);
      box(frame, wx - sgn * 0.05, 1.34, door.s, 0.14, 2.68, 2.34);
      panel(lobbyPreview, wx - sgn * 0.13, 1.30, door.s, 2.08, 2.48, yaw);
      panel(m.glass, wx - sgn * 0.15, 1.30, door.s, 2.10, 2.50, yaw);
      for (const dz of [-1.08, 0, 1.08]) box(frame, wx - sgn * 0.14, 1.32, door.s + dz, 0.08, 2.62, 0.08);
      for (const dz of [-0.14, 0.14]) rod(m.chrome, wx - sgn * 0.22, 0.92, door.s + dz, wx - sgn * 0.22, 1.42, door.s + dz, 0.016);
      box(iqGreen, wx - sgn * 0.08, 1.32, door.s + 1.36, 0.06, 0.24, 0.14);
      panel(signTex, wx - sgn * 0.14, 2.98, door.s, 2.28, 0.52, yaw);
      box(0x2a2d30, wx - sgn * 0.58, 0.012, door.s, 0.95, 0.02, 1.95);
    } else {
      const wz = end - 0.06;
      box(frame, door.x, 2.74, wz - 0.48, 2.72, 0.12, 1.06);
      box(m.light, door.x, 2.67, wz - 0.46, 2.40, 0.02, 0.84);
      box(frame, door.x, 1.34, wz - 0.05, 2.34, 2.68, 0.14);
      panel(lobbyPreview, door.x, 1.30, wz - 0.13, 2.08, 2.48, 0);
      panel(m.glass, door.x, 1.30, wz - 0.15, 2.10, 2.50, 0);
      for (const dx of [-1.08, 0, 1.08]) box(frame, door.x + dx, 1.32, wz - 0.14, 0.08, 2.62, 0.08);
      for (const dx of [-0.14, 0.14]) rod(m.chrome, door.x + dx, 0.92, wz - 0.22, door.x + dx, 1.42, wz - 0.22, 0.016);
      box(iqGreen, door.x + 1.36, 1.32, wz - 0.08, 0.14, 0.24, 0.06);
      panel(signTex, door.x, 2.98, wz - 0.14, 2.28, 0.52, 0);
      box(0x2a2d30, door.x, 0.012, wz - 0.58, 1.95, 0.02, 0.95);
    }
  }
  const flushed = k.flush();
  group.add(flushed.group);
}

// ---------------- BLOCK A: WHOLE GROUND AMENITY WING ----------------
// Includes Central Gallery, Fitness Gym, Cinema Screening Room, Games Lounge,
// Resident Social/Event Kitchen & Coffee Bar, Study Co-working & Circuit Laundry!
function buildRafflesBlockA(baseSpec, surfaces) {
  const spec = { ...baseSpec, suite: true, apartment: true };
  const k = roomKit(spec, surfaces);
  const { box, rounded, rod, disc, ring, oval, panel, patch, print, shadow, solid, lamp, m } = k;
  const w = spec.width, d = spec.depth, h = spec.height;
  const halfW = w / 2;
  spec.bounds = { minX: -halfW + 0.15, maxX: halfW - 0.15, minS: 0.15, maxS: d - 0.15 };
  spec.zones = [
    { name: 'Block A · Residents’ Fitness Gym', minX: -halfW, maxX: -2.2, minS: 0, maxS: 6.4 },
    { name: 'Block A · Cinema & Screening Room', minX: -halfW, maxX: -2.2, minS: 6.4, maxS: d },
    { name: 'Block A · Games & Resident Event Kitchen', minX: 2.2, maxX: halfW, minS: 0, maxS: 6.8 },
    { name: 'Block A · Co-working Study & Laundry', minX: 2.2, maxX: halfW, minS: 6.8, maxS: d },
    { name: 'Block A · Amenity Gallery & Lift Core', minX: -2.2, maxX: 2.2, minS: 0, maxS: d }
  ];

  // Main oak/slate gallery floor + rubber gym mat + dark cinema carpet
  const oak = m.oak.clone(); oak.color.setHex(0xd6dadf);
  patch(oak, 32, 26, (u, t) => [-halfW + u * w, 0, t * d, 0.94, u * 9, t * 7]);
  box(0x282c30, -5.6, 0.008, 3.2, 6.6, 0.014, 6.1); // Rubber gym floor
  box(0x232028, -5.6, 0.008, 9.7, 6.6, 0.014, 6.1); // Dark acoustic cinema carpet
  patch(0xf7f5ef, 20, 18, (u, t) => [-halfW + u * w, h, (1 - t) * d, 0.96]);

  // Outer perimeter walls + courtyard glazed double-door entrance at x = 0, s = 0
  for (const side of [-1, 1]) {
    box(0xf1eee6, side * (halfW + 0.08), h / 2, d / 2, 0.16, h, d);
    solid(side * (halfW + 0.08), d / 2, 0.18, d);
  }
  box(0xf1eee6, 0, h / 2, d + 0.08, w + 0.2, h, 0.16);
  solid(0, d + 0.08, w + 0.2, 0.18);
  box(0xf1eee6, 0, h / 2, -0.08, w + 0.2, h, 0.16);
  solid(0, -0.08, w + 0.2, 0.18);
  // Glazed courtyard exit portal at (0, 0)
  box(0x222830, 0, 1.32, 0.04, 2.2, 2.64, 0.08);
  panel(m.glass, 0, 1.30, 0.09, 2.0, 2.48, Math.PI);
  const exitBanner = print(512, 96, (g, W, H) => {
    g.fillStyle = '#325e1c'; g.fillRect(0, 0, W, H);
    g.fillStyle = '#ffffff'; g.font = 'bold 34px Arial'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText('COURTYARD & RECEPTION  ·  PRESS F', W / 2, H / 2);
  });
  panel(exitBanner, 0, 2.86, 0.06, 2.4, 0.44, Math.PI);

  // Internal zone partitions with wide open archways off the central 4.4 m gallery!
  // Left spine wall x = -2.2 (openings at s in [2.2, 4.2] for Gym and [8.6, 10.6] for Cinema)
  for (const [s0, s1] of [[0, 2.2], [4.2, 8.6], [10.6, d]]) {
    box(0xebe7dd, -2.2, h / 2, (s0 + s1) / 2, 0.14, h, s1 - s0);
    solid(-2.2, (s0 + s1) / 2, 0.16, s1 - s0);
  }
  // Right spine wall x = +2.2 (openings at s in [2.2, 4.4] for Games/Event Kitchen and [8.6, 10.6] for Study/Laundry)
  for (const [s0, s1] of [[0, 2.2], [4.4, 8.6], [10.6, d]]) {
    box(0xebe7dd, 2.2, h / 2, (s0 + s1) / 2, 0.14, h, s1 - s0);
    solid(2.2, (s0 + s1) / 2, 0.16, s1 - s0);
  }
  // Cross walls dividing Gym | Cinema (x = -8.9..-2.2, s = 6.4) & Games/Kitchen | Study/Laundry (x = 2.2..8.9, s = 6.8)
  box(0x343238, -5.55, h / 2, 6.4, 6.7, h, 0.16);
  solid(-5.55, 6.4, 6.7, 0.18);
  box(0xebe7dd, 5.55, h / 2, 6.8, 6.7, h, 0.16);
  solid(5.55, 6.8, 6.7, 0.18);

  // Lift core at far end of central gallery (x = 0, s = 12.8)
  box(0x232a26, 0, 1.45, d - 0.12, 3.4, 2.9, 0.16);
  for (const lx of [-0.78, 0.78]) {
    box(m.steel, lx, 1.16, d - 0.22, 1.10, 2.32, 0.04);
    box(0x1b2024, lx, 1.16, d - 0.245, 0.02, 2.30, 0.01);
  }
  // iQ slatted timber & green feature directory in central gallery
  for (let i = -5; i <= 5; i++) box(0xc9965b, -2.09, 1.5, 6.4 + i * 0.16, 0.05, 2.8, 0.07);
  const dirSign = print(512, 256, (g, W, H) => {
    g.fillStyle = '#1f2821'; g.fillRect(0, 0, W, H);
    g.fillStyle = '#62b838'; g.fillRect(0, 0, W, 12);
    g.fillStyle = '#f4f1e8'; g.font = 'bold 34px Arial'; g.textAlign = 'center';
    g.fillText('iQ STERLING COURT · BLOCK A', W / 2, 54);
    g.font = '24px Arial'; g.fillStyle = '#b9d6ad';
    g.fillText('← Fitness Gym   ·   Event Kitchen & Games →', W / 2, 114);
    g.fillText('← Cinema Lounge ·   Study & Circuit Laundry →', W / 2, 162);
    g.fillText('↑ Upper Floor Lifts (Blocks A–D)', W / 2, 212);
  });
  panel(dirSign, 0, 2.58, d - 0.22, 2.8, 1.35, 0);

  // ---------------- ZONE 1: RESIDENTS' FITNESS GYM (x = -8.9..-2.3, s = 0.2..6.3) ----------------
  // Full-length wall mirror on west wall + 3 treadmills + 2 spin bikes + dumbbell rack
  mirror(k, -halfW + 0.09, 1.45, 3.2, 4.6, 2.1, Math.PI / 2, false);
  for (let i = 0; i < 3; i++) {
    const tz = 1.4 + i * 1.65, tx = -7.2;
    box(0x1b1e22, tx, 0.10, tz, 1.75, 0.16, 0.78);
    box(0x343940, tx + 0.04, 0.19, tz, 1.56, 0.03, 0.56);
    for (const dz of [-0.32, 0.32]) rod(0x282d33, tx - 0.72, 0.16, tz + dz, tx - 0.56, 1.18, tz + dz, 0.03);
    box(0x1e242b, tx - 0.56, 1.24, tz, 0.32, 0.24, 0.72, 0, -0.35);
    box(m.light, tx - 0.52, 1.26, tz, 0.04, 0.14, 0.42);
    solid(tx, tz, 1.82, 0.84);
  }
  // Dumbbell rack & weight bench
  box(0x23272c, -4.2, 0.48, 0.62, 2.2, 0.78, 0.46);
  for (let dbi = 0; dbi < 6; dbi++) {
    disc(0x16181b, -5.05 + dbi * 0.34, 0.88, 0.62, 0.09, 0.22);
  }
  solid(-4.2, 0.62, 2.25, 0.52);
  rounded(0x22262b, -4.3, 0.42, 4.9, 1.25, 0.10, 0.38, 0.03);
  rod(m.steel, -4.7, 0.02, 4.9, -4.7, 0.40, 4.9, 0.03);
  rod(m.steel, -3.9, 0.02, 4.9, -3.9, 0.40, 4.9, 0.03);
  solid(-4.3, 4.9, 1.32, 0.48);

  // ---------------- ZONE 2: CINEMA & SCREENING ROOM (x = -8.9..-2.3, s = 6.5..12.8) ----------------
  // Dark acoustic timber slats + glowing 16:9 cinema projection screen + 2 rows of deep velvet sofas
  const screenTex = print(768, 432, (g, W, H) => {
    const gr = g.createLinearGradient(0, 0, W, H);
    gr.addColorStop(0, '#0d1b2e'); gr.addColorStop(0.55, '#1f4462'); gr.addColorStop(1, '#e09a5c');
    g.fillStyle = gr; g.fillRect(0, 0, W, H);
    g.fillStyle = '#f8f3e6'; g.beginPath(); g.arc(W * 0.68, H * 0.38, 48, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#101c28'; g.fillRect(0, H * 0.72, W, H * 0.28);
    g.fillStyle = '#ffffffcc'; g.font = 'bold 30px Arial'; g.textAlign = 'center';
    g.fillText('iQ MOVIE NIGHT  ·  STERLING CINEMA', W / 2, H * 0.86);
  }, true);
  box(0x111317, -halfW + 0.12, 1.68, 9.65, 0.08, 1.95, 3.45);
  panel(screenTex, -halfW + 0.17, 1.68, 9.65, 3.25, 1.80, Math.PI / 2);
  const cineVelvet = cloth(k, '#2f3d52'), cineGold = cloth(k, '#c99442');
  for (const [sx, liftY] of [[-6.4, 0], [-4.3, 0.12]]) {
    if (liftY) box(0x28252e, sx, liftY / 2, 9.65, 1.5, liftY, 3.4);
    rounded(cineVelvet, sx, liftY + 0.24, 9.65, 0.86, 0.32, 2.85, 0.06);
    rounded(cineVelvet, sx + 0.34, liftY + 0.56, 9.65, 0.20, 0.52, 2.85, 0.06);
    for (const dz of [-0.9, 0, 0.9]) pillow(k, cineGold, sx + 0.18, liftY + 0.56, 9.65 + dz, 0.38, 0.36, 0.16, -Math.PI / 2, 0.2);
    solid(sx, 9.65, 0.92, 2.90);
  }

  // ---------------- ZONE 3: GAMES LOUNGE & RESIDENT EVENT KITCHEN (x = 2.3..8.9, s = 0.2..6.7) ----------------
  // Pool / billiards table with green baize, rails, pockets & balls
  const px = 4.4, ps = 4.6;
  rounded(0x523826, px, 0.76, ps, 1.42, 0.14, 2.48, 0.03);
  box(0x1f6e3c, px, 0.835, ps, 1.22, 0.015, 2.28);
  for (const lx of [-0.52, 0.52]) for (const lz of [-0.98, 0.98]) {
    rod(0x2c221c, px + lx, 0.02, ps + lz, px + lx, 0.72, ps + lz, 0.055, 0.075);
  }
  for (let bi = 0; bi < 6; bi++) {
    oval([0xd93829, 0xe8b923, 0x2258a8, 0xf5f5f0, 0x1b1d20, 0xc95f24][bi],
      px - 0.12 + (bi % 3) * 0.09, 0.865, ps + 0.35 + Math.floor(bi / 3) * 0.09, 0.052, 0.052, 0.052);
  }
  solid(px, ps, 1.48, 2.54);

  // Resident Event & Social Kitchen + Island Bar (along east wall x = halfW, s = 0.6..5.4)
  const kx = halfW - 0.36;
  box(0x363b3e, kx, 0.45, 2.8, 0.62, 0.88, 3.8);
  box(0xe8e4db, kx, 0.90, 2.8, 0.66, 0.046, 3.86);
  box(0x325e1c, halfW - 0.03, 1.20, 2.8, 0.022, 0.56, 3.8);
  rounded(0x14171b, kx, 0.93, 1.8, 0.46, 0.014, 0.54, 0.008);
  for (const dx of [-0.11, 0.11]) for (const dz of [-0.13, 0.13]) ring(0x74787c, kx + dx, 0.938, 1.8 + dz, 0.068, 0.0024, 0, Math.PI / 2);
  box(m.steel, kx - 0.32, 0.46, 1.8, 0.022, 0.64, 0.58);
  rounded(m.steel, kx, 0.93, 2.85, 0.46, 0.014, 0.74, 0.008);
  rod(m.chrome, kx + 0.16, 0.93, 2.85, kx + 0.16, 1.18, 2.85, 0.013);
  // Commercial espresso coffee machine & tall fridge-freezer
  box(m.steel, kx, 1.12, 3.85, 0.42, 0.38, 0.52);
  box(0xc7ccd0, kx, 0.98, 5.1, 0.64, 1.96, 0.70);
  solid(kx, 3.05, 0.70, 4.9);
  // Social Kitchen Island Bar + 3 oak bar stools
  box(0x325e1c, 6.95, 0.48, 2.4, 0.68, 0.94, 2.35);
  rounded(0xe5c596, 6.95, 0.97, 2.4, 0.82, 0.048, 2.45, 0.014);
  for (const sz of [1.55, 2.40, 3.25]) {
    disc(0xd4a46a, 6.22, 0.68, sz, 0.17, 0.05);
    rod(m.dark, 6.22, 0.02, sz, 6.22, 0.66, sz, 0.02);
    solid(6.22, sz, 0.38, 0.38);
  }
  solid(6.95, 2.4, 0.86, 2.48);

  // ---------------- ZONE 4: CO-WORKING STUDY & CIRCUIT LAUNDRY (x = 2.3..8.9, s = 6.9..12.8) ----------------
  // Co-working oak study table + chairs (x = 4.3, s = 8.4)
  rounded(0xe2c295, 4.4, 0.75, 8.4, 1.25, 0.044, 2.1, 0.014);
  for (const lx of [-0.5, 0.5]) for (const lz of [-0.85, 0.85]) rod(m.dark, 4.4 + lx, 0.02, 8.4 + lz, 4.4 + lx, 0.73, 8.4 + lz, 0.02);
  for (const side of [-1, 1]) for (const dz of [-0.55, 0.55]) {
    rounded(cloth(k, '#3a4a40'), 4.4 + side * 0.82, 0.45, 8.4 + dz, 0.40, 0.055, 0.40, 0.02);
    solid(4.4 + side * 0.82, 8.4 + dz, 0.42, 0.42);
  }
  solid(4.4, 8.4, 1.30, 2.14);

  // Circuit Laundry bank along east & rear walls: 5 washers + 5 stacked tumble dryers with glass portholes!
  const laundrySign = print(512, 96, (g, W, H) => {
    g.fillStyle = '#1b4f78'; g.fillRect(0, 0, W, H);
    g.fillStyle = '#ffffff'; g.font = 'bold 34px Arial'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText('CIRCUIT LAUNDRY  ·  WASH & DRY', W / 2, H / 2);
  });
  panel(laundrySign, halfW - 0.06, 2.52, 9.85, 3.6, 0.68, -Math.PI / 2);
  for (let wi = 0; wi < 5; wi++) {
    const wz = 7.75 + wi * 0.92, wx = halfW - 0.42;
    // Lower commercial washer
    box(0xefeee9, wx, 0.46, wz, 0.72, 0.88, 0.82);
    box(0x1b4f78, wx - 0.365, 0.82, wz, 0.015, 0.12, 0.80);
    ring(m.steel, wx - 0.37, 0.42, wz, 0.21, 0.026, Math.PI / 2, 0);
    disc(0x283845, wx - 0.365, 0.42, wz, 0.19, 0.01);
    // Upper stacked dryer
    box(0xefeee9, wx, 1.36, wz, 0.72, 0.88, 0.82);
    box(0xd96b27, wx - 0.365, 1.72, wz, 0.015, 0.12, 0.80);
    ring(m.steel, wx - 0.37, 1.32, wz, 0.21, 0.026, Math.PI / 2, 0);
  }
  solid(halfW - 0.42, 9.6, 0.78, 4.65);

  // Ceiling lights & balanced 6-point illumination across Block A
  for (const lx of [-6.0, 0, 6.0]) for (const lz of [2.4, 6.4, 10.4]) {
    disc(m.light, lx, h - 0.025, lz, 0.18, 0.016);
  }
  lamp(0, h - 0.4, 3.5, 5.0, 0xfff2dc, 9.5);
  lamp(0, h - 0.4, 9.8, 4.5, 0xfff2dc, 9.5);
  lamp(-5.6, h - 0.4, 3.2, 5.2, 0xf0f6ff, 9.0);
  lamp(-5.6, h - 0.5, 9.6, 2.4, 0xffd39c, 8.0);
  lamp(5.8, h - 0.4, 3.2, 5.2, 0xfff0d6, 9.5);
  lamp(5.8, h - 0.4, 9.8, 4.8, 0xf2f7ff, 9.0);

  return k.flush();
}

// ---------------- BLOCK C & BLOCK D: MULTI-STUDIO WINGS ----------------
function buildRafflesStudioWing(baseSpec, surfaces, studios) {
  const spec = { ...baseSpec, suite: true, apartment: true };
  const k = roomKit(spec, surfaces);
  const { box, disc, panel, patch, print, solid, lamp, m } = k;
  const h = spec.height, d = spec.depth, partyT = 0.12, corrMinS = -1.72, wallT = 0.14;

  // Lay studios side-by-side centered around x = 0
  const totalW = studios.reduce((acc, st) => acc + st.w, 0) + partyT * (studios.length - 1);
  let cursor = -totalW / 2;
  const minX = cursor, maxX = totalW / 2;
  spec.bounds = { minX, maxX, minS: corrMinS, maxS: d };
  spec.zones = [{ name: `${studios[0].blockName} · Studio Hallway`, minX, maxX, minS: corrMinS, maxS: 0 }];

  // Corridor floor, ceiling, back wall & courtyard exit door at minX
  const corrFloor = m.oak.clone(); corrFloor.color.setHex(0xcfd4da);
  patch(corrFloor, 28, 8, (u, t) => [minX + u * totalW, 0, corrMinS + t * (corrMinS * -1 - wallT), 0.92, u * 7, t * 2]);
  patch(0xfaf8f3, 20, 6, (u, t) => [minX + u * totalW, h, -wallT - t * (-corrMinS - wallT), 0.95]);
  box(0xf1eee6, 0, h / 2, corrMinS - 0.06, totalW + 0.24, h, 0.12);
  solid(0, corrMinS - 0.06, totalW + 0.24, 0.14);
  for (const side of [-1, 1]) {
    const wx = side < 0 ? minX - 0.06 : maxX + 0.06;
    box(0xf1eee6, wx, h / 2, (corrMinS + d) / 2, 0.12, h, d - corrMinS);
    solid(wx, (corrMinS + d) / 2, 0.14, d - corrMinS);
  }
  // Courtyard / Lift exit door on corridor end wall
  box(0x242a26, minX + 0.03, 1.08, -0.92, 0.05, 2.16, 0.98);
  box(0xd9be96, minX + 0.06, 1.06, -0.92, 0.03, 2.08, 0.90);
  const wingSign = print(512, 128, (g, W, H) => {
    g.fillStyle = '#242e25'; g.fillRect(0, 0, W, H);
    g.fillStyle = '#5bb334'; g.fillRect(0, 0, W, 10);
    g.fillStyle = '#f4f1e8'; g.font = 'bold 30px Arial'; g.textAlign = 'center';
    g.fillText(studios[0].corridorBanner, W / 2, 54);
    g.fillStyle = '#b9d4b2'; g.font = '22px Arial';
    g.fillText('WALK INTO ANY STUDIO  ·  PRESS F FOR COURTYARD', W / 2, 96);
  });
  panel(wingSign, 0, 1.56, corrMinS + 0.02, 2.2, 0.55, Math.PI);

  studios.forEach((st, idx) => {
    const cx = cursor + st.w / 2;
    spec.zones.unshift({
      name: st.zoneTitle, fridgeId: st.label, minX: cursor, maxX: cursor + st.w, minS: 0, maxS: d
    });
    buildStudioUnit(k, spec, {
      cx, w: st.w, d, h, brand: 'raffles', inCorridor: true,
      flatPrefix: st.flatPrefix, roomLabel: st.label, doorAngle: 2.58,
      ...st.opts
    });
    if (idx < studios.length - 1) {
      const px = cursor + st.w + partyT / 2;
      box(0xf0ede4, px, h / 2, d / 2, partyT, h, d);
      solid(px, d / 2, partyT, d);
    }
    disc(m.light, cx, h - 0.024, -0.92, 0.09, 0.014);
    lamp(cx, h - 0.45, d * 0.55, 4.4, 0xeef5ff, 7.2);
    cursor += st.w + partyT;
  });
  lamp(0, h - 0.35, -0.92, 4.2, 0xfff0d6, 10.5);
  return k.flush();
}

export function buildRafflesWing(id, surfaces) {
  const base = RAFFLES_WING_TOURS.find(t => t.id === id);
  if (!base) return null;
  if (id === 'raffles-block-a') return buildRafflesBlockA(base, surfaces);
  if (id === 'raffles-block-c') {
    return buildRafflesStudioWing(base, surfaces, [
      {
        w: 3.45, label: 'C1', flatPrefix: 'C', blockName: 'Block C',
        corridorBanner: 'iQ BLOCK C  ·  BRONZE & SILVER STUDIOS',
        zoneTitle: 'Block C · Bronze Studio (19 m² · Compact Kitchen)',
        opts: {
          kitchenType: 'compact', duvetHex: '#f1e9dc', throwHex: '#5c6b73', cushionHex: '#6c8c74',
          splashHex: 0x3b6346, cabLowHex: 0x45494c, cabHighHex: 0xe6cda6, pinHex: '#6e7570'
        }
      },
      {
        w: 3.75, label: 'C2', flatPrefix: 'C', blockName: 'Block C',
        corridorBanner: 'iQ BLOCK C  ·  BRONZE & SILVER STUDIOS',
        zoneTitle: 'Block C · Silver Studio (20.6 m² · Bar Kitchen)',
        opts: {
          kitchenType: 'galley-bar', duvetHex: '#eef0ec', throwHex: '#2f5e45', cushionHex: '#d49d4b',
          splashHex: 0x2f5e43, cabLowHex: 0xf4f2ec, cabHighHex: 0xe4c698, pinHex: '#4b6b56'
        }
      }
    ]);
  }
  if (id === 'raffles-block-d') {
    return buildRafflesStudioWing(base, surfaces, [
      {
        w: 3.95, label: 'D1', flatPrefix: 'D', blockName: 'Block D',
        corridorBanner: 'iQ BLOCK D  ·  GOLD, PLATINUM & ACCESSIBLE STUDIOS',
        zoneTitle: 'Block D · Gold Studio (21.8 m² · 4-Zone Kitchen & Dining)',
        opts: {
          kitchenType: 'wide-dining', duvetHex: '#f5efe2', throwHex: '#9e7438', cushionHex: '#2f5c44',
          splashHex: 0x325e1c, cabLowHex: 0x383d3b, cabHighHex: 0xe8ca9c, pinHex: '#8c6b39'
        }
      },
      {
        w: 4.58, label: 'D2', flatPrefix: 'D', blockName: 'Block D',
        corridorBanner: 'iQ BLOCK D  ·  GOLD, PLATINUM & ACCESSIBLE STUDIOS',
        zoneTitle: 'Block D · Platinum Studio (25.4 m² · Island Kitchen & Lounge)',
        opts: {
          kitchenType: 'l-island', panoramic: true, duvetHex: '#f3f1eb', throwHex: '#244f3a', cushionHex: '#d9a443',
          splashHex: 0x274f38, cabLowHex: 0x2c3230, cabHighHex: 0xe5c492, pinHex: '#355c45'
        }
      },
      {
        w: 4.90, label: 'D3', flatPrefix: 'D', blockName: 'Block D',
        corridorBanner: 'iQ BLOCK D  ·  GOLD, PLATINUM & ACCESSIBLE STUDIOS',
        zoneTitle: 'Block D · Accessible Studio (27.2 m² · Adapted Kitchen & Wet Room)',
        opts: {
          kitchenType: 'accessible', duvetHex: '#eef2f5', throwHex: '#355b73', cushionHex: '#689675',
          splashHex: 0x386b52, cabLowHex: 0xf2f0ea, cabHighHex: 0xe4c698, pinHex: '#4a6b7c'
        }
      }
    ]);
  }
  return null;
}
