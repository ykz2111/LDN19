import * as THREE from 'three';
import { origin as wharfOrigin, gates as wharfGates } from './wharfPlan.js';
import { BAKER } from './bakerPlan.js';

// Authoritative outdoor overhead canopies and bridge roofs across Greater London.
// Coordinates use world (x, s) in metres where Three.js world z = -s.
// Format: { x, s, halfW, halfD, ceilingY, minY }
export const OVERHEAD_SHELTERS = [
  // Wembley Park Station barrel vault & concourse overbridge (s = -13..+1 -> world z = +6)
  { x: 0, s: -6, halfW: 23, halfD: 7, ceilingY: 12.2, minY: -2 },
  { x: 0, s: 30, halfW: 16.5, halfD: 8, ceilingY: 5.1, minY: -1 },
  { x: 238.05, s: 538.4, halfW: 22, halfD: 2.6, ceilingY: 7.2, minY: -1 },
  // Canary Wharf: four Norman Foster curved glass station canopies
  ...wharfGates.map(([gx, gz]) => ({
    x: gx,
    s: wharfOrigin + gz + 11.5,
    halfW: 5.1,
    halfD: 7.2,
    ceilingY: 6.1,
    minY: -5.5
  })),
  // Canary Wharf: One Canada Square recessed ground-floor foyer soffit
  { x: 0, s: wharfOrigin + 16.5, halfW: 8.0, halfD: 2.6, ceilingY: 5.8, minY: -1 },
  // Marylebone: University of Westminster 35 Marylebone Road recessed M35 soffit (s = 2594.4..2600.5)
  { x: BAKER.uniDoorX, s: BAKER.uniFront + 1.4, halfW: 5.5, halfD: 3.1, ceilingY: 5.2, minY: -1 },
  // Marylebone: Baker Street Station recessed subway entrance portal (s = 2535.8..2540.8)
  { x: BAKER.stationDoorX, s: BAKER.stationFront - 1.7, halfW: 4.2, halfD: 2.5, ceilingY: 4.6, minY: -1 },
  // Marylebone: Chiltern Court elliptical iron & glass residential entrance canopy
  { x: 72.1, s: BAKER.stationFront - 14, halfW: 1.15, halfD: 2.85, ceilingY: 3.48, minY: -1 },
  // Thames Walk: Tower Bridge upper glass-floor covered galleries (east & west lanes)
  { x: -14584, s: 6020, halfW: 2.4, halfD: 26, ceilingY: 45.6, minY: 40.5 },
  { x: -14576, s: 6020, halfW: 2.4, halfD: 26, ceilingY: 45.6, minY: 40.5 }
];

export function isUnderOverheadShelter(x, y, s) {
  for (let i = 0; i < OVERHEAD_SHELTERS.length; i++) {
    const sh = OVERHEAD_SHELTERS[i];
    if (
      y >= sh.minY &&
      y < sh.ceilingY &&
      Math.abs(x - sh.x) <= sh.halfW &&
      Math.abs(s - sh.s) <= sh.halfD
    ) {
      return true;
    }
  }
  return false;
}

// Returns the closest active outdoor shelter tuple [worldX, worldZ, halfW, halfD]
// and its underside ceilingY for weather.js precipitation & outdoorFinish.js dry-patch masking.
export function nearestOverheadShelter(x, s, y = 0) {
  let best = OVERHEAD_SHELTERS[0];
  let bestDistSq = Infinity;
  for (let i = 0; i < OVERHEAD_SHELTERS.length; i++) {
    const sh = OVERHEAD_SHELTERS[i];
    if (y < sh.minY - 3 || y > sh.ceilingY + 6) continue;
    const dx = Math.max(0, Math.abs(x - sh.x) - sh.halfW);
    const ds = Math.max(0, Math.abs(s - sh.s) - sh.halfD);
    const d2 = dx * dx + ds * ds;
    if (d2 < bestDistSq) {
      bestDistSq = d2;
      best = sh;
    }
  }
  return {
    rect: [best.x, -best.s, best.halfW, best.halfD],
    ceilingY: best.ceilingY
  };
}

export function disposeStreamedGroup(group) {
  for (const child of group.children) {
    if (child.isGroup) disposeStreamedGroup(child);
    if (child.isInstancedMesh) child.dispose();
    if (child.userData?.ownsGeometry && child.geometry) child.geometry.dispose();
  }
  group.clear();
}

// Shared 128 m spatial hysteresis cell streamer (modeled on Regent's Park's
// enter = 195 m / leave = 228 m contract). Disposes per-cell instance/owned
// buffers when out of range while keeping shared materials and primitives resident.
export function createCellStreamer({
  root,
  items,
  cellSize = 128,
  enter = 195,
  leave = 228,
  getCoords = (item) => [item.x, item.s],
  buildFar = null,
  buildNear,
  localToWorld = null
}) {
  const cells = new Map();
  let generation = 0;

  for (const item of items) {
    const [ix, is] = getCoords(item);
    const cx = Math.floor(ix / cellSize) * cellSize + cellSize * 0.5;
    const cs = Math.floor(is / cellSize) * cellSize + cellSize * 0.5;
    const key = `${cx}:${cs}`;
    let cell = cells.get(key);
    if (!cell) {
      const [wx, ws] = localToWorld ? localToWorld(cx, cs) : [cx, cs];
      cell = { key, cx, cs, wx, ws, items: [], far: null, detail: null };
      cells.set(key, cell);
    }
    cell.items.push(item);
  }

  if (buildFar) {
    for (const cell of cells.values()) {
      const farGroup = new THREE.Group();
      farGroup.name = `cell-far-${cell.key}`;
      buildFar(farGroup, cell.items, cell);
      if (farGroup.children.length > 0) {
        cell.far = farGroup;
        root.add(farGroup);
      }
    }
  }

  function update(camera, active) {
    let changed = false;
    const camX = camera ? camera.position.x : 0;
    const camS = camera ? -camera.position.z : 0;

    for (const cell of cells.values()) {
      const dist = Math.hypot(cell.wx - camX, cell.ws - camS);
      const near = Boolean(active && camera && dist < (cell.detail ? leave : enter));
      if (cell.far) cell.far.visible = !near;

      if (near && !cell.detail) {
        const detail = new THREE.Group();
        detail.name = `cell-near-${cell.key}`;
        buildNear(detail, cell.items, cell);
        cell.detail = detail;
        root.add(detail);
        changed = true;
      } else if (!near && cell.detail) {
        disposeStreamedGroup(cell.detail);
        root.remove(cell.detail);
        cell.detail = null;
        changed = true;
      }
    }

    if (changed) generation++;
    return changed;
  }

  function dispose() {
    for (const cell of cells.values()) {
      if (cell.detail) {
        disposeStreamedGroup(cell.detail);
        root.remove(cell.detail);
        cell.detail = null;
      }
      if (cell.far) {
        disposeStreamedGroup(cell.far);
        root.remove(cell.far);
        cell.far = null;
      }
    }
  }

  return {
    cells,
    update,
    dispose,
    get generation() {
      return generation;
    }
  };
}
