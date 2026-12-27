import * as THREE from 'three';
import { ROOM_TOURS, buildStudentRoom } from './studentRooms.js';
import { buildCourtyard, COURTYARD_PROFILES } from './courtyards.js';
import { MARKET_SPECS, buildMarketRoom } from './marketRooms.js';
import { OUTLET_UNITS, OUTLET_FRONT } from './outletPlan.js';
import { buildOutletRoom } from './outletInteriors.js';
import { buildStationHall } from './stationHall.js';
import { buildReception } from './receptionRooms.js';

// Interiors for the five buildings on the walk, each built from the entrance
// inward in its own local frame: x across the frontage, s into the building.
//
// The rooms follow what the operators and TfL publish about these buildings —
// Wembley Park's ticket hall and gateline, Felda House's reception with its
// parcel lockers, Scape's co-working lounge, Grand Felda's double-height lobby
// beside the leisure centre, and Raffles House's reception under its iQ
// branding — with every dimension an estimate from photographs rather than a
// survey. See RESIDENCES.md for how the exteriors were sourced.

export const DOORS = [
  { id: 'station', x: 0, s: -1.3, radius: 3.2, label: 'Wembley Park station' },
  { id: 'felda', x: -139.7, s: 155, radius: 3.0, label: 'Felda House', address: '575 North End Road' },
  { id: 'scape', x: -113.3, s: 225, radius: 3.0, label: 'Scape Wembley' },
  { id: 'grand', x: 253.8, s: 264.1, radius: 3.2, label: 'Grand Felda House', address: '2 Empire Way' },
  { id: 'raffles', x: 293, s: 581.6, radius: 3.0, label: 'Raffles House' },
  // Late-2019 Olympic Way markets, hotel and convenience shops (MARKETS.md).
  { id: 'boxpark', x: 15.9, s: 269.7, radius: 3.4, label: 'BOXPARK Wembley', address: '18 Olympic Way', shop: true },
  { id: 'market', x: -15.9, s: 356, radius: 3.0, label: 'Wembley Park Market', address: '27–29 Olympic Way', shop: true },
  { id: 'novotel', x: -24.4, s: 195.5, radius: 3.0, label: 'Novotel London Wembley', address: '5 Olympic Way', shop: true },
  { id: 'butlers', x: -24.4, s: 214.6, radius: 2.8, label: 'Butlers Fine Foods', address: '9 Olympic Way', shop: true },
  { id: 'sainsburys', x: 101, s: 467.3, radius: 3.4, label: "Sainsbury's Local", address: 'Engineers Way', shop: true },
  { id: 'tesco', x: 166.6, s: 615, radius: 3.0, label: 'Tesco Express', address: '20 Wembley Park Blvd', shop: true },
  // London Designer Outlet's late-2019 first row. Each door stands on the
  // forecourt just in front of its own modelled shopfront (see OUTLET.md).
  ...OUTLET_UNITS.map(unit => ({
    id: unit.id, x: unit.doorX, s: OUTLET_FRONT - 0.85, radius: 2.7,
    label: unit.brand, address: `Unit ${unit.unit}`, outlet: true
  }))
];

// θ turns the room's local -z into the direction of travel at the door, so a
// room is entered facing "in" whichever way its frontage runs.
const SPECS = {
  station: {
    name: 'Wembley Park', tag: 'TICKET HALL',
    width: 25, depth: 15, height: 5.4, rot: Math.PI,
    floor: 'granite', floorTint: 0x9fa1a0, wall: 0xe4e2dc, accent: 0x123c91,
    lit: 26, train: true
  },
  felda: {
    name: 'Felda House', tag: 'RECEPTION',
    width: 16, depth: 11, height: 3.5, rot: -Math.PI / 2,
    floor: 'stone', floorTint: 0xd6cfc2, wall: 0xf1ece2, accent: 0x75695d,
    deskX: -2.4, deskS: 5.72, deskLength: 4.4,
    courtyard: COURTYARD_PROFILES.felda, lit: 18
  },
  scape: {
    name: 'Scape Wembley', tag: 'RECEPTION',
    width: 19, depth: 12, height: 4.8, rot: 0,
    floor: 'wood-floor', floorTint: 0xd8bd91, wall: 0xf0ede7, accent: 0x343b3d,
    deskX: 5.5, deskS: 4.55, deskLength: 4.2,
    courtyard: COURTYARD_PROFILES.scape, lit: 24
  },
  grand: {
    name: 'Grand Felda House', tag: 'RECEPTION',
    width: 21, depth: 15, height: 6.4, rot: 0.9626,
    floor: 'granite', floorTint: 0xb0aca4, wall: 0xe9e2d7, accent: 0xc96427,
    deskX: 4.5, deskS: 7.5, deskLength: 5.4,
    courtyard: COURTYARD_PROFILES.grand, lit: 26
  },
  raffles: {
    name: 'Raffles House', tag: 'RECEPTION',
    width: 19, depth: 11, height: 3.8, rot: 0,
    floor: 'stone', floorTint: 0xc9c6be, wall: 0xefefe9, accent: 0x4a7a2e,
    deskX: -2.8, deskS: 5.39, deskLength: 4.2,
    courtyard: COURTYARD_PROFILES.raffles, lit: 20
  }
};

// Outlet units are walkable rooms too, but single-level and explicitly
// representative: no dimensioned 2019 unit plan was found (see OUTLET.md).
for (const [index, unit] of OUTLET_UNITS.entries()) {
  SPECS[unit.id] = {
    name: unit.brand, tag: 'LONDON DESIGNER OUTLET · EST.', unitNumber: unit.unit,
    width: unit.interior.width, depth: unit.interior.depth, height: unit.interior.height,
    rot: 0, origin: [3400 + index * 200, 0], floor: unit.interior.floor, floorTint: unit.interior.floorTint,
    wall: unit.interior.wall, accent: unit.accent, lit: unit.interior.lit,
    doorHalf: unit.doorWidth / 2, outlet: true, representative: true, note: unit.note
  };
}

const ORIGINS = [
  [2400, 0], [2600, 0], [2800, 0], [3000, 0], [3200, 0],
  ...OUTLET_UNITS.map((_, i) => [3400 + i * 200, 0])
];

// ---------------------------------------------------------------- helpers

function canvasTexture(width, height, draw) {
  const element = document.createElement('canvas');
  element.width = width;
  element.height = height;
  draw(element.getContext('2d'), width, height);
  const map = new THREE.CanvasTexture(element);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;
  return map;
}

/// Merged boxes carrying UVs in metres, one mesh per material.
function batcher() {
  const groups = new Map();
  function push(target, cx, cy, cz, w, h, d) {
    const hx = w / 2, hy = h / 2, hz = d / 2;
    const faces = [
      [[1, 0, 0], [0, 0, -1], [0, 1, 0], d, h, [hx, 0, 0]],
      [[-1, 0, 0], [0, 0, 1], [0, 1, 0], d, h, [-hx, 0, 0]],
      [[0, 1, 0], [1, 0, 0], [0, 0, -1], w, d, [0, hy, 0]],
      [[0, -1, 0], [1, 0, 0], [0, 0, 1], w, d, [0, -hy, 0]],
      [[0, 0, 1], [1, 0, 0], [0, 1, 0], w, h, [0, 0, hz]],
      [[0, 0, -1], [-1, 0, 0], [0, 1, 0], w, h, [0, 0, -hz]]
    ];
    for (const [n, ua, va, us, vs, off] of faces) {
      const base = target.positions.length / 3;
      for (const [su, sv] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
        target.positions.push(
          cx + off[0] + ua[0] * su * us / 2 + va[0] * sv * vs / 2,
          cy + off[1] + ua[1] * su * us / 2 + va[1] * sv * vs / 2,
          cz + off[2] + ua[2] * su * us / 2 + va[2] * sv * vs / 2
        );
        target.normals.push(n[0], n[1], n[2]);
        target.uvs.push((su + 1) / 2 * us, (sv + 1) / 2 * vs);
      }
      target.indices.push(base, base + 1, base + 2, base, base + 2, base + 3);
    }
  }
  return {
    /// x across the frontage, y up, s into the room.
    box(material, x, y, s, w, h, d) {
      let target = groups.get(material.uuid);
      if (!target) groups.set(material.uuid, target = { material, positions: [], normals: [], uvs: [], indices: [] });
      push(target, x, y, -s, w, h, d);
    },
    cylinder(material, x, y, s, radius, height) {
      this.box(material, x, y, s, radius * 1.6, height, radius * 1.6);
    },
    flush(parent) {
      for (const data of groups.values()) {
        const geometry = new THREE.BufferGeometry();
        geometry.setAttribute('position', new THREE.Float32BufferAttribute(data.positions, 3));
        geometry.setAttribute('normal', new THREE.Float32BufferAttribute(data.normals, 3));
        geometry.setAttribute('uv', new THREE.Float32BufferAttribute(data.uvs, 2));
        geometry.setIndex(data.indices);
        geometry.computeBoundingSphere();
        parent.add(new THREE.Mesh(geometry, data.material));
      }
      groups.clear();
    }
  };
}

/// A sign face as an unlit plane, so lettering stays legible whatever the room's
/// lighting does.
function signFace(parent, texture, x, y, s, w, h, facing = 0) {
  const mesh = new THREE.Mesh(
    new THREE.PlaneGeometry(w, h),
    new THREE.MeshBasicMaterial({ map: texture, toneMapped: false })
  );
  mesh.position.set(x, y, -s);
  mesh.rotation.y = facing;
  parent.add(mesh);
  return mesh;
}

function textTexture(width, height, draw) {
  return canvasTexture(width, height, (g, w, h) => draw(g, w, h));
}

// ---------------------------------------------------------------- rooms

/// Builds one room into its group and returns the obstacles it contains,
/// expressed as [x0, x1, s0, s1] in the room's local frame.
function buildRoom(id, surfaces) {
  const spec = SPECS[id];
  const S = surfaces.materials;
  const { width: w, depth: d, height: h } = spec;
  const group = new THREE.Group();
  const batch = batcher();
  const obstacles = [];
  const index = Object.keys(SPECS).indexOf(id);
  group.position.set(ORIGINS[index][0], 0, ORIGINS[index][1]);
  group.rotation.y = spec.rot;

  function solid(x, s, halfX, halfS) {
    obstacles.push([x - halfX, x + halfX, s - halfS, s + halfS]);
  }

  // Surfaces. Interior finishes are their own materials so a lobby's pale
  // plaster does not recolour anything on the street outside. Each keeps the
  // street material's normal and roughness maps — a polished lobby floor and a
  // painted wall both catch the light unevenly, and a flat colour reads as
  // plastic next to the paving outside.
  const floorSource = S[spec.floor];
  const floor = new THREE.MeshStandardMaterial({
    map: floorSource.map, normalMap: floorSource.normalMap, roughnessMap: floorSource.roughnessMap,
    aoMap: floorSource.aoMap, aoMapIntensity: .65, dithering: true,
    color: spec.floorTint, roughness: 0.68, metalness: 0, envMapIntensity: 0.7,
    normalScale: new THREE.Vector2(0.45, 0.45)
  });
  const wall = new THREE.MeshStandardMaterial({
    map: S.render.map, normalMap: S.render.normalMap,
    aoMap: S.render.aoMap, aoMapIntensity: .65, dithering: true,
    color: spec.wall, roughness: 0.92, metalness: 0, envMapIntensity: 0.35,
    normalScale: new THREE.Vector2(0.3, 0.3)
  });
  const accent = new THREE.MeshStandardMaterial({ color: spec.accent, roughness: 0.55, metalness: 0.1 });
  const ceiling = new THREE.MeshStandardMaterial({ color: 0xf2efe8, roughness: 0.95, envMapIntensity: 0.25 });
  const dark = new THREE.MeshStandardMaterial({ color: 0x24282c, roughness: 0.55, metalness: 0.3 });
  const oak = new THREE.MeshStandardMaterial({
    map: S.timber.map, normalMap: S.timber.normalMap, color: 0xbfa480,
    roughness: 0.55, metalness: 0.02, envMapIntensity: 0.4
  });
  const fabric = new THREE.MeshStandardMaterial({
    color: id === 'scape' ? 0x087f7a : id === 'felda' ? 0x596d62 : 0x68716a,
    roughness: 0.95
  });
  const glass = S.glass;

  // Shell: floor, ceiling, three walls, and a glazed frontage around the door.
  batch.box(floor, 0, -0.05, d / 2, w, 0.1, d);
  batch.box(ceiling, 0, h + 0.05, d / 2, w, 0.1, d);
  // Residence rear walls are replaced by a framed, walk-through glass threshold
  // in the courtyard module; the station keeps its original solid back wall.
  if (!spec.courtyard) batch.box(wall, 0, h / 2, d + 0.1, w + 0.4, h, 0.2);
  batch.box(wall, -(w / 2 + 0.1), h / 2, d / 2, 0.2, h, d);
  batch.box(wall, w / 2 + 0.1, h / 2, d / 2, 0.2, h, d);
  const doorHalf = spec.doorHalf ?? 1.75;
  for (const side of [-1, 1]) {
    const segW = w / 2 - doorHalf;
    const cx = side * (doorHalf + segW / 2);
    batch.box(wall, cx, 0.45, 0.1, segW, 0.9, 0.2);
    batch.box(glass, cx, 1.8, 0.1, segW, 1.8, 0.08);
    batch.box(wall, cx, (2.7 + h) / 2, 0.1, segW, h - 2.7, 0.2);
    // Mullion at the glazed panel's outer end.
    batch.box(dark, side * (w / 2 - 0.12), 1.8, 0.1, 0.1, 1.8, 0.14);
  }
  batch.box(wall, 0, (2.7 + h) / 2, 0.1, doorHalf * 2, h - 2.7, 0.2);
  batch.box(dark, 0, 2.74, 0.1, doorHalf * 2, 0.09, 0.22);

  // A warm room light provides visibility without inventing a generic ceiling
  // fixture layout that the available property references do not establish.
  const lamp = new THREE.PointLight(0xfff2dd, spec.lit, Math.max(w, d) * 1.7, 2);
  lamp.position.set(0, h - 0.9, -d * 0.5);
  group.add(lamp);

  // A shared vocabulary of fittings, then the room's own character.
  function desk(s, offset = 0, length = 4.4) {
    const top = new THREE.MeshStandardMaterial({ color: 0xf4f1e9, roughness: 0.38, metalness: 0.04 });
    batch.box(oak, offset, 0.47, s, length, 0.86, 0.82);
    batch.box(top, offset, 0.93, s, length + 0.14, 0.08, 0.96);
    batch.box(accent, offset, 0.48, s - 0.43, length * 0.84, 0.53, 0.055);
    batch.box(dark, offset + length * 0.24, 1.2, s + 0.1, 0.55, 0.32, 0.12);
    batch.box(S['metal-bright'], offset - length * 0.39, 0.48, s - 0.47, 0.045, 0.42, 0.04);
    solid(offset, s + 0.08, length / 2 + 0.12, 0.52);
  }
  function sofa(x, s, facing) {
    batch.box(fabric, x, 0.22, s, 1.9, 0.44, 0.82);
    batch.box(fabric, x, 0.62, s + facing * 0.3, 1.9, 0.5, 0.22);
    for (const side of [-1, 1]) batch.box(fabric, x + side * 0.88, 0.42, s, 0.16, 0.5, 0.82);
    solid(x, s, 1.0, 0.5);
  }
  function coffeeTable(x, s) {
    batch.box(oak, x, 0.38, s, 1.1, 0.06, 0.6);
    for (const dx of [-0.45, 0.45]) for (const ds of [-0.22, 0.22]) {
      batch.box(dark, x + dx, 0.18, s + ds, 0.05, 0.36, 0.05);
    }
    solid(x, s, 0.6, 0.35);
  }
  function planter(x, s, radius = 0.34) {
    batch.box(dark, x, 0.28, s, radius * 2, 0.56, radius * 2);
    batch.box(new THREE.MeshStandardMaterial({ map: S.leaf.map, color: 0xa8bb90, roughness: 0.9 }),
      x, 0.86, s, radius * 2.3, 1.2, radius * 2.3);
    solid(x, s, radius + 0.1, radius + 0.1);
  }
  function lifts(x, s, count = 2) {
    for (let i = 0; i < count; i++) {
      const cx = x + (i - (count - 1) / 2) * 1.5;
      batch.box(S['metal-bright'], cx, 1.15, s, 1.24, 2.3, 0.12);
      batch.box(dark, cx, 1.15, s - 0.08, 1.36, 2.42, 0.08);
      batch.box(dark, cx + 0.72, 1.15, s - 0.12, 0.12, 0.24, 0.06);
    }
    // The call plate and its two buttons.
    batch.box(S['metal'], x + 0.95, 1.2, s - 0.14, 0.14, 0.3, 0.05);
    signFace(group, textTexture(128, 96, (g, cw, ch) => {
      g.fillStyle = '#1d2329';
      g.fillRect(0, 0, cw, ch);
      g.fillStyle = '#dfe6ea';
      g.beginPath();
      g.moveTo(cw / 2, 12);
      g.lineTo(cw - 26, 40);
      g.lineTo(26, 40);
      g.closePath();
      g.fill();
      g.beginPath();
      g.moveTo(cw / 2, ch - 12);
      g.lineTo(cw - 26, ch - 40);
      g.lineTo(26, ch - 40);
      g.closePath();
      g.fill();
    }), x + 0.95, 1.72, s - 0.16, 0.16, 0.12);
    solid(x, s + 0.1, count * 0.85, 0.22);
  }
  function lockers(x, s, cols, rows, material) {
    for (let i = 0; i < cols; i++) {
      for (let j = 0; j < rows; j++) {
        batch.box(material, x + (i - (cols - 1) / 2) * 0.42, 0.35 + j * 0.42, s, 0.4, 0.4, 0.42);
        batch.box(dark, x + (i - (cols - 1) / 2) * 0.42, 0.55 + j * 0.42, s - 0.22, 0.2, 0.05, 0.03);
      }
    }
    solid(x, s, cols * 0.22, 0.3);
  }

  if (spec.outlet) {
    // Outlet units are built whole by buildOutletRoom() and never reach here.
  } else if (id === 'station' || id === 'felda' || id === 'scape' || id === 'grand' || id === 'raffles') {
    // The station hall and residence receptions live in their own detailed
    // building modules; they add their obstacles through solid().
    if (id === 'station') buildStationHall({ group, spec, S, solid });
    else buildReception(id, { group, spec, S, solid });
  } else if (false) {
    // TfL roundel and the station name over the gateline.
    const roundel = textTexture(512, 256, (g, cw, ch) => {
      g.fillStyle = '#1c3f94';
      g.fillRect(0, 0, cw, ch);
      g.strokeStyle = '#e1251b';
      g.lineWidth = 20;
      g.beginPath();
      g.arc(cw / 2, ch / 2, 88, 0, 6.28);
      g.stroke();
      g.fillStyle = '#1c3f94';
      g.fillRect(60, ch / 2 - 26, cw - 120, 52);
      g.fillStyle = '#ffffff';
      g.font = 'bold 44px Arial';
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.fillText('WEMBLEY PARK', cw / 2, ch / 2 + 2);
    });
    signFace(group, roundel, 0, 3.5, d - 0.05, 6, 3);
    // Two ticket machines against the left wall.
    for (const s of [3.4, 4.9]) {
      batch.box(accent, -w / 2 + 0.55, 0.95, s, 0.7, 1.9, 1.1);
      batch.box(dark, -w / 2 + 0.9, 1.35, s, 0.06, 0.5, 0.62);
      batch.box(S['metal-bright'], -w / 2 + 0.55, 0.55, s - 0.62, 0.5, 0.16, 0.1);
      solid(-w / 2 + 0.55, s, 0.45, 0.65);
    }
    // Gateline: five units with a reader on each, and a wide aisle.
    for (let i = -2; i <= 2; i++) {
      const x = i * 2.6;
      batch.box(S['metal'], x, 0.55, 6.4, 0.34, 1.1, 1.5);
      batch.box(dark, x, 1.12, 6.4, 0.4, 0.06, 1.55);
      batch.box(accent, x, 1.18, 5.85, 0.3, 0.06, 0.22);
      batch.box(new THREE.MeshStandardMaterial({ color: 0x3ecf72, emissive: 0x2fbf63, emissiveIntensity: 1.6, roughness: 0.5 }),
        x, 1.18, 6.05, 0.24, 0.05, 0.14);
      solid(x, 6.4, 0.3, 0.85);
    }
    // Departure boards hanging over the concourse.
    const board = textTexture(768, 256, (g, cw, ch) => {
      g.fillStyle = '#0a1016';
      g.fillRect(0, 0, cw, ch);
      g.fillStyle = '#ffb53c';
      g.font = 'bold 30px Arial';
      g.fillText('JUBILEE', 24, 52);
      g.fillText('METROPOLITAN', 24, 100);
      g.fillStyle = '#ffd27a';
      g.font = '28px Arial';
      g.fillText('Northbound   2 min', 300, 52);
      g.fillText('Northbound   4 min', 300, 100);
      g.fillStyle = '#c9d6de';
      g.font = '22px Arial';
      g.fillText('Platform 4 · Change for the Metropolitan', 24, 150);
      g.fillText('WEMBLEY PARK', 24, 208);
      g.fillStyle = '#e1251b';
      g.fillRect(cw - 190, 176, 150, 8);
    });
    for (const side of [-1, 1]) {
      batch.box(dark, side * 5.4, 3.28, 3.4, 3.6, 1.1, 0.16);
      signFace(group, board, side * 5.4, 3.28, 3.3, 3.4, 1.0);
      batch.box(dark, side * 5.4, 3.9, 3.4, 0.06, 0.5, 0.06);
    }
    // Way out over the door, and the descent to the platforms at the back.
    signFace(group, textTexture(512, 128, (g, cw, ch) => {
      g.fillStyle = '#f5c518';
      g.fillRect(0, 0, cw, ch);
      g.fillStyle = '#101418';
      g.font = 'bold 58px Arial';
      g.textAlign = 'center';
      g.fillText('WAY OUT  ↗', cw / 2, ch - 38);
    }), 0, 2.98, 0.26, 3.2, 0.8, Math.PI);

    // Escalator throat: a dark opening with a balustrade and the platform sign.
    batch.box(dark, 0, 1.9, d - 0.02, 7.2, 3.8, 0.3);
    batch.box(S['metal-bright'], -3.7, 0.55, d - 1.6, 0.16, 1.1, 3.2);
    batch.box(S['metal-bright'], 3.7, 0.55, d - 1.6, 0.16, 1.1, 3.2);
    signFace(group, textTexture(512, 128, (g, cw, ch) => {
      g.fillStyle = '#123c91';
      g.fillRect(0, 0, cw, ch);
      g.fillStyle = '#ffffff';
      g.font = 'bold 52px Arial';
      g.textAlign = 'center';
      g.fillText('PLATFORMS  ↓', cw / 2, ch - 40);
    }), 0, 3.55, d - 0.2, 3.4, 0.85);
    // Seats along the right wall.
    for (let i = 0; i < 3; i++) {
      const s = 3 + i * 1.4;
      batch.box(S['metal-bright'], w / 2 - 0.75, 0.42, s, 0.55, 0.06, 1.2);
      batch.box(S['metal'], w / 2 - 0.62, 0.21, s, 0.08, 0.42, 0.9);
      solid(w / 2 - 0.75, s, 0.35, 0.7);
    }
  } else {
    // Reception walls and furnishings use the dated property identity where
    // available; exact 2019 interior plans and finish schedules were not found.
    const nameplate = textTexture(768, 256, (g, cw, ch) => {
      const backgrounds = { felda: '#302a25', scape: '#f1eee8', grand: '#292725', raffles: '#565b4f' };
      const inks = { felda: '#efe7dc', scape: '#252b2d', grand: '#eee7dc', raffles: '#e9e5d9' };
      const names = { felda: 'FELDA HOUSE', scape: 'scape', grand: 'GRAND FELDA HOUSE', raffles: 'iQ  ·  RAFFLES HOUSE' };
      g.fillStyle = backgrounds[id];
      g.fillRect(0, 0, cw, ch);
      g.fillStyle = inks[id];
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.font = id === 'scape' ? 'bold 142px Arial' : id === 'raffles' ? 'bold 54px Arial' : 'bold 58px Arial';
      g.fillText(names[id], cw / 2, ch / 2);
      if (id === 'felda') {
        g.font = '28px Arial';
        g.fillStyle = '#c6b9a8';
        g.fillText('575 NORTH END ROAD', cw / 2, ch * 0.79);
      }
    });
    const portalX = spec.courtyard.portalX;
    const brandX = -Math.sign(portalX || 1) * Math.min(4.3, w * 0.29);
    signFace(group, nameplate, brandX, h - 1.15, d - 0.02, Math.min(6.4, w * 0.45), 1.65);

    desk(spec.deskS, spec.deskX, spec.deskLength);
    if (id === 'felda') {
      // A side-offset desk, locker bank and separate lift-side waiting pocket.
      lifts(w / 2 - 1.4, d * 0.72, 2);
      sofa(-w * 0.28, d * 0.24, 1);
      coffeeTable(-w * 0.28, d * 0.38);
      lockers(-w / 2 + 1.1, d * 0.28, 4, 4,
        new THREE.MeshStandardMaterial({ color: 0x39424a, roughness: 0.6, metalness: 0.35 }));
      signFace(group, textTexture(256, 96, (g, cw, ch) => {
        g.fillStyle = '#1f262c';
        g.fillRect(0, 0, cw, ch);
        g.fillStyle = '#e8e4da';
        g.font = 'bold 34px Arial';
        g.textAlign = 'center';
        g.fillText('PARCELS', cw / 2, ch - 34);
      }), -w / 2 + 1.1, 2.05, d * 0.28 - 0.24, 1.6, 0.42);
    }

    if (id === 'scape') {
      // Shared-space context rather than a claim about the exact 2019 fit-out.
      sofa(-w * 0.34, d * 0.28, 1);
      coffeeTable(-w * 0.34, d * 0.4);
      for (const [x, s] of [[-w * 0.3, d * 0.63], [w * 0.28, d * 0.63]]) {
        batch.box(oak, x, 0.74, s, 2.4, 0.06, 1.1);
        for (const dx of [-1, 1]) for (const ds of [-0.42, 0.42]) {
          batch.box(dark, x + dx, 0.37, s + ds, 0.07, 0.74, 0.07);
        }
        for (let i = 0; i < 3; i++) {
          for (const ds of [-0.85, 0.85]) {
            batch.box(fabric, x - 0.75 + i * 0.75, 0.44, s + ds, 0.4, 0.06, 0.4);
            batch.box(S['metal'], x - 0.75 + i * 0.75, 0.22, s + ds, 0.34, 0.44, 0.05);
          }
        }
        solid(x, s, 1.3, 0.75);
      }
    }

    if (id === 'grand') {
      // The documented podium context is carried into a tall, uncluttered arrival.
      sofa(-w * 0.32, d * 0.25, 1);
      coffeeTable(-w * 0.32, d * 0.37);
      batch.box(accent, -w / 2 + 0.18, 2.1, d * 0.42, 0.12, 2.45, 5.1);
      batch.box(S['metal-bright'], -w / 2 + 0.29, 2.1, d * 0.42, 0.04, 2.45, 5.1);
      // Double-height lobby, mezzanine edge and the leisure-centre-side screen.
      batch.box(wall, 0, 3.5, d - 2.4, w - 1.2, 0.34, 4.4);
      batch.box(S.glass, 0, 4.0, d - 4.55, w - 1.2, 0.9, 0.06);
      batch.box(S['metal-bright'], 0, 4.5, d - 4.55, w - 1.2, 0.08, 0.14);
      batch.box(S.glass, w / 2 - 0.15, 2.2, d * 0.62, 0.08, 4.4, 5);
      signFace(group, textTexture(640, 128, (g, cw, ch) => {
        g.fillStyle = '#34494d';
        g.fillRect(0, 0, cw, ch);
        g.fillStyle = '#ffffff';
        g.font = 'bold 40px Arial';
        g.textAlign = 'center';
        g.fillText('WEMBLEY LEISURE CENTRE', cw / 2, ch - 44);
      }), w / 2 - 0.22, 3.4, d * 0.62, 3.6, 0.72, -Math.PI / 2);
    }

    if (id === 'raffles') {
      // Restrained timber, stone and olive cues keep this distinct from the
      // later Sterling Court refit; their exact 2019 placement is unverified.
      sofa(-w * 0.28, d * 0.25, 1);
      coffeeTable(-w * 0.28, d * 0.38);
      batch.box(accent, -w / 2 + 0.16, 1.55, d * 0.54, 0.1, 2.3, 4.2);
      batch.box(S['metal-bright'], -w / 2 + 0.25, 1.55, d * 0.54, 0.035, 2.3, 4.2);
    }
  }

  if (spec.courtyard) {
    const courtyard = buildCourtyard(id, S, { width: w, depth: d, height: h });
    if (courtyard) {
      group.add(courtyard.group);
      obstacles.push(...courtyard.obstacles);
    }
  }

  batch.flush(group);
  return { group, obstacles, spec };
}

// ---------------------------------------------------------------- manager

/// Owns the five rooms and the player's position inside one.
export class Interiors {
  constructor(root, surfaces, tube) {
    this.root = root;
    this.surfaces = surfaces;
    this.tube = tube || null;
    // Street geometry is hidden while a room is open and restored on exit.
    // The world's lighting context supplies the indoor background and bounce.
    this.street = root.children.filter(o => !o.isLight && o.geometry?.type !== 'SphereGeometry');
    this.rooms = new Map();
    this.suites = new Map();
    this.active = null;
    this.activeId = null;
    this.parentLobby = null;
    this.parentId = null;
    this.parentPose = null;
    this.x = 0;
    this.s = 0;
    this.rot = 0;
    this.origin = new THREE.Vector3();
    this.streetPose = null;
    this.atTrain = false;
  }

  room(id) {
    if (!this.rooms.has(id)) {
      const built = SPECS[id]?.outlet ? buildOutletRoom(id, this.surfaces, SPECS[id])
        : MARKET_SPECS[id] ? buildMarketRoom(id, this.surfaces) : buildRoom(id, this.surfaces);
      built.group.visible = false;
      this.root.add(built.group);
      this.rooms.set(id, built);
    }
    return this.rooms.get(id);
  }

  suite(id) {
    if (!this.suites.has(id)) {
      const built = buildStudentRoom(id, this.surfaces);
      if (!built) return null;
      built.group.visible = false;
      this.root.add(built.group);
      this.suites.set(id, built);
    }
    return this.suites.get(id);
  }

  get roomTours() {
    return ROOM_TOURS[this.activeId] || null;
  }

  get roomTour() {
    return this.roomTours?.[0].id ?? null;
  }

  /// True once the visitor has crossed the glazed rear threshold of a
  /// residence reception into that property's courtyard.
  get inCourtyard() {
    const spec = this.active?.spec;
    return !!(spec && !spec.suite && spec.courtyard && this.s > spec.depth + 0.1);
  }

  enterSuite(id) {
    if (this.inCourtyard || !this.active || this.active.spec.suite || !this.roomTours?.some(tour => tour.id === id)) return null;
    const suite = this.suite(id);
    if (!suite) return null;
    this.parentLobby = this.active;
    this.parentId = this.activeId;
    this.parentPose = { x: this.x, s: this.s };
    this.active.group.visible = false;
    this.active = suite;
    this.activeId = id;
    this.rot = suite.spec.rot || 0;
    this.origin.copy(suite.group.position);
    const entry = suite.spec.entry;
    this.x = entry.x;
    this.s = entry.s;
    this.atTrain = false;
    suite.group.visible = true;
    return entry.yaw - this.rot;
  }

  leaveSuite() {
    if (!this.active?.spec.suite || !this.parentLobby) return null;
    this.active.group.visible = false;
    this.active = this.parentLobby;
    this.activeId = this.parentId;
    this.active.group.visible = true;
    this.parentLobby = null;
    this.parentId = null;
    this.origin.copy(this.active.group.position);
    this.x = this.parentPose.x;
    this.s = this.parentPose.s;
    this.parentPose = null;
    this.rot = this.active.spec.rot;
    this.atTrain = false;
    return -this.rot;
  }

  /// The door the player is standing at, or null.
  nearDoor(x, s) {
    for (const door of DOORS) {
      if (Math.hypot(x - door.x, s - door.s) < door.radius) return door;
    }
    return null;
  }

  enter(id, x, s, yaw) {
    const room = this.room(id);
    this.streetPose = { x, s, yaw };
    this.active = room;
    this.activeId = id;
    this.parentLobby = null;
    this.parentId = null;
    this.parentPose = null;
    this.rot = room.spec.rot;
    this.origin.copy(room.group.position);
    // Local forward is +s, so stand just inside the door and face in.
    this.x = room.spec.entryX ?? 0;
    this.s = 1.1;
    this.atTrain = false;
    for (const object of this.street) object.visible = false;
    room.group.visible = true;
    return -this.rot;
  }

  /// Hides the room without returning to the street, for the descent to the
  /// platforms where the Underground's own scene takes over.
  cancel() {
    if (this.active) this.active.group.visible = false;
    this.active = null;
    this.activeId = null;
    this.parentLobby = null;
    this.parentId = null;
    this.parentPose = null;
    this.atTrain = false;
  }

  leave() {
    if (this.active) this.active.group.visible = false;
    this.active = null;
    this.activeId = null;
    this.parentLobby = null;
    this.parentId = null;
    this.parentPose = null;
    this.atTrain = false;
    for (const object of this.street) object.visible = true;
    return this.streetPose;
  }

  /// Moves inside the room. `a` strafes, `b` walks forward, `yaw` is the camera's
  /// world heading; the returned position is in the room's own frame.
  move(dt, a, b, yaw, speed) {
    if (!this.active) return null;
    const spec = this.active.spec;
    const heading = yaw + this.rot;
    const fx = Math.sin(heading), fz = Math.cos(heading);
    const length = Math.hypot(a, b);
    const step = speed * dt / Math.max(1, length);
    const dx = (a * fz + b * fx) * step;
    const ds = (b * fz - a * fx) * step;
    if (spec.suite) {
      if (length) this.walkSuite(dx, ds);
      return this.cameraPosition();
    }
    this.walkRoom(dx, ds);
    this.atTrain = !!spec.train && Math.abs(this.x) < 3.1 && this.s > spec.depth - 1.6;
    return this.cameraPosition();
  }

  /// Lobby rooms and courtyards use axis-separated sliding over small steps so
  /// a fast walk cannot skip the glazing mullions or the narrow rear threshold.
  walkRoom(dx, ds) {
    const count = Math.max(1, Math.ceil(Math.hypot(dx, ds) / 0.06));
    for (let i = 0; i < count; i++) {
      const nx = this.x + dx / count;
      if (this.walkable(nx, this.s)) this.x = nx;
      const ns = this.s + ds / count;
      if (this.walkable(this.x, ns)) this.s = ns;
    }
  }

  /// The lobby footprint stays as built; a residence court extends it through
  /// the portal and narrows the lateral limit to its own boundary.
  walkable(x, s) {
    const spec = this.active.spec, court = spec.courtyard;
    const margin = 0.5;
    if (!court) {
      const limitX = spec.width / 2 - margin;
      if (Math.abs(x) > limitX || s <= 0.6 || s >= spec.depth - 0.4) return false;
      return !this.blocked(x, s);
    }
    if (s <= 0.6 || s >= spec.depth + court.depth - 0.35) return false;
    const limitX = s <= spec.depth + 0.02 ? spec.width / 2 - margin : court.width / 2 - margin;
    if (Math.abs(x) > limitX) return false;
    return !this.blocked(x, s);
  }

  // Unlike the concourses, these rooms have angled doors and tight returns.
  // Substep even a sprint so thin jambs and shower glass cannot be skipped.
  walkSuite(dx, ds) {
    const { width, depth } = this.active.spec;
    const radius = .165, limit = width / 2 - radius;
    const count = Math.max(1, Math.ceil(Math.hypot(dx, ds) / .055));
    for (let i = 0; i < count; i++) {
      let x = this.x + dx / count, s = this.s + ds / count;
      for (let pass = 0; pass < 3; pass++) {
        x = Math.max(-limit, Math.min(limit, x));
        s = Math.max(.07 + radius, Math.min(depth - radius, s));
        for (const b of this.active.obstacles) {
          // Circle to closest point on an oriented footprint, in its own axes.
          const u = (x - b.x) * b.cos + (s - b.s) * b.sin;
          const v = (s - b.s) * b.cos - (x - b.x) * b.sin;
          const a = u - Math.max(-b.halfX, Math.min(b.halfX, u));
          const c = v - Math.max(-b.halfS, Math.min(b.halfS, v));
          const distance2 = a * a + c * c;
          if (distance2 >= radius * radius || !distance2) continue;
          const push = radius / Math.sqrt(distance2) - 1;
          x += (a * b.cos - c * b.sin) * push;
          s += (a * b.sin + c * b.cos) * push;
        }
      }
      this.x = Math.max(-limit, Math.min(limit, x));
      this.s = Math.max(.07 + radius, Math.min(depth - radius, s));
    }
  }

  blocked(x, s) {
    for (const [x0, x1, s0, s1] of this.active.obstacles) {
      if (x > x0 && x < x1 && s > s0 && s < s1) return true;
    }
    return false;
  }

  cameraPosition() {
    const cos = Math.cos(this.rot), sin = Math.sin(this.rot);
    return {
      x: this.origin.x + this.x * cos - this.s * sin,
      y: 0,
      z: this.origin.z - this.x * sin - this.s * cos
    };
  }
}
