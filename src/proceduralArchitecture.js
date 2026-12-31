// Procedural Architecture Grammar & Material-Slot Mesh Compiler for LDN19.
//
// Follows the $threejs-procedural-architecture compilation boundary:
//   BuildingSettings
//     -> createMassTiers()          (tiered footprints + exposed-edge subtraction)
//     -> createKitPlacements()      (bay quantization, reserved zones, role dispatch)
//     -> assertPlanInvariants()     (registry completeness + ownership overlap checks)
//     -> BuildingPlan               (serializable inspectable IR)
//     -> compileArchitecturePlan()  (structural caps + local-frame module builders)
//     -> one BufferGeometry per material slot with true world-metre UVs & outward normals.
//
// All mineral surfaces emit physical world-metre UVs so LDN19's Poly Haven CC0 scans
// and tangent-space parallax occlusion (photoSurfaces.js) tile seamlessly across
// piers, spandrels, return reveals, and setbacks without stretching.

import * as THREE from 'three';
import { roomUV } from './windowRooms.js';

const EPS = 1e-3;
const TINTED_MATERIALS = new WeakMap();

export const MATERIAL_SLOTS = Object.freeze([
  'brick-red',
  'brick-buff',
  'brick-grey',
  'stone',
  'granite',
  'concrete',
  'render',
  'render-ivory',
  'panel-grey',
  'metal-dark',
  'metal',
  'metal-bright',
  'glass',
  'glass-dark',
  'window-warm',
  'window-cool'
]);

const PHOTO_SLOTS = new Set([
  'brick-red', 'brick-buff', 'brick-grey',
  'stone', 'granite', 'concrete',
  'render', 'render-ivory', 'panel-grey'
]);

export function createRandom(seed = 1) {
  let state = (seed >>> 0) || 1;
  const next = () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let v = Math.imul(state ^ (state >>> 15), 1 | state);
    v ^= v + Math.imul(v ^ (v >>> 7), 61 | v);
    return ((v ^ (v >>> 14)) >>> 0) / 4294967296;
  };
  return {
    next,
    range: (min, max) => min + (max - min) * next(),
    int: (min, max) => Math.floor(min + (max - min + 1) * next()),
    chance: (p) => next() < p,
    pick: (arr) => arr[Math.floor(next() * arr.length) % arr.length]
  };
}

function clamp(v, lo, hi) {
  return Math.max(lo, Math.min(hi, v));
}

// ------------------------------------------------ 1. Exposed-Edge Graph
// Subtracts touching sibling footprint rectangles in 1D along each side so
// internal party walls between compound wings or courtyard bars never get façades.
function overlap1D(a0, a1, b0, b1) {
  const a = Math.max(a0, b0);
  const b = Math.min(a1, b1);
  return b - a > 0.02 ? [{ a, b }] : [];
}

function subtractInterval(seg, blocker) {
  if (blocker.b <= seg.a + EPS || blocker.a >= seg.b - EPS) return [seg];
  const out = [];
  if (blocker.a > seg.a + EPS) out.push({ a: seg.a, b: blocker.a });
  if (blocker.b < seg.b - EPS) out.push({ a: blocker.b, b: seg.b });
  return out;
}

function subtractIntervals(source, blockers) {
  let list = source;
  for (const blk of blockers) {
    list = list.flatMap((seg) => subtractInterval(seg, blk));
  }
  return list.filter((seg) => seg.b - seg.a > 0.35);
}

function blockerForSide(rect, other, side) {
  if (side === 'front') {
    const touch = Math.abs((rect.z + rect.depth * 0.5) - (other.z - other.depth * 0.5)) < 0.02;
    return touch ? overlap1D(rect.x - rect.width * 0.5, rect.x + rect.width * 0.5, other.x - other.width * 0.5, other.x + other.width * 0.5) : [];
  }
  if (side === 'back') {
    const touch = Math.abs((rect.z - rect.depth * 0.5) - (other.z + other.depth * 0.5)) < 0.02;
    return touch ? overlap1D(rect.x - rect.width * 0.5, rect.x + rect.width * 0.5, other.x - other.width * 0.5, other.x + other.width * 0.5) : [];
  }
  if (side === 'right') {
    const touch = Math.abs((rect.x + rect.width * 0.5) - (other.x - other.width * 0.5)) < 0.02;
    return touch ? overlap1D(rect.z - rect.depth * 0.5, rect.z + rect.depth * 0.5, other.z - other.depth * 0.5, other.z + other.depth * 0.5) : [];
  }
  const touch = Math.abs((rect.x - rect.width * 0.5) - (other.x + other.width * 0.5)) < 0.02;
  return touch ? overlap1D(rect.z - rect.depth * 0.5, rect.z + rect.depth * 0.5, other.z - other.depth * 0.5, other.z + other.depth * 0.5) : [];
}

export function exposedEdgesFor(rect, allRects) {
  const edges = [];
  for (const side of ['front', 'back', 'right', 'left']) {
    const horiz = side === 'front' || side === 'back';
    const fullMin = horiz ? rect.x - rect.width * 0.5 : rect.z - rect.depth * 0.5;
    const fullMax = horiz ? rect.x + rect.width * 0.5 : rect.z + rect.depth * 0.5;
    const blockers = allRects
      .filter((other) => other !== rect)
      .flatMap((other) => blockerForSide(rect, other, side));
    const segments = subtractIntervals([{ a: fullMin, b: fullMax }], blockers);
    segments.forEach((seg, idx) => {
      const length = seg.b - seg.a;
      const mid = (seg.a + seg.b) * 0.5;
      // Map interval endpoints to the side's local +U direction:
      //   front (+Z): +U is +X  (start = seg.a, end = seg.b)
      //   back  (-Z): +U is -X  (start = seg.b, end = seg.a)
      //   right (+X): +U is -Z  (start = seg.b, end = seg.a)
      //   left  (-X): +U is +Z  (start = seg.a, end = seg.b)
      const positiveU = side === 'front' || side === 'left';
      const minClipped = seg.a > fullMin + 0.02;
      const maxClipped = seg.b < fullMax - 0.02;
      const startClipped = positiveU ? minClipped : maxClipped;
      const endClipped = positiveU ? maxClipped : minClipped;
      const axisOffset = horiz ? mid - rect.x : mid - rect.z;
      const localCenter = positiveU ? axisOffset : -axisOffset;
      edges.push({
        id: `${rect.suffix}-${side}-${idx}`,
        side,
        center: localCenter,
        length,
        rectWidth: rect.width,
        rectDepth: rect.depth,
        x: rect.x,
        z: rect.z,
        isOuterCornerStart: !startClipped,
        isOuterCornerEnd: !endClipped,
        isInnerCornerStart: startClipped,
        isInnerCornerEnd: endClipped
      });
    });
  }
  return edges;
}

function footprintPieces(style, width, depth, bayWidth) {
  const minBar = Math.max(bayWidth * 2.2, 6.8);
  if (style === 'l-shape' && width > minBar * 1.9 && depth > minBar * 1.9) {
    const frontD = Math.max(minBar, depth * 0.56);
    const rearD = depth - frontD;
    const wingW = Math.max(minBar, width * 0.46);
    return [
      { suffix: 'front-bar', width, depth: frontD, x: 0, z: depth * 0.5 - frontD * 0.5 },
      { suffix: 'rear-wing', width: wingW, depth: rearD, x: -width * 0.5 + wingW * 0.5, z: -depth * 0.5 + rearD * 0.5 }
    ];
  }
  if (style === 'u-shape' && width > minBar * 2.8 && depth > minBar * 1.9) {
    const frontD = Math.max(minBar, depth * 0.38);
    const wingD = depth - frontD;
    const wingW = Math.max(minBar, width * 0.28);
    return [
      { suffix: 'front-bar', width, depth: frontD, x: 0, z: depth * 0.5 - frontD * 0.5 },
      { suffix: 'left-wing', width: wingW, depth: wingD, x: -width * 0.5 + wingW * 0.5, z: -depth * 0.5 + wingD * 0.5 },
      { suffix: 'right-wing', width: wingW, depth: wingD, x: width * 0.5 - wingW * 0.5, z: -depth * 0.5 + wingD * 0.5 }
    ];
  }
  if (style === 't-shape' && width > minBar * 2.4 && depth > minBar * 1.9) {
    const crossD = Math.max(minBar, depth * 0.42);
    const stemD = depth - crossD;
    const stemW = Math.max(minBar, width * 0.48);
    return [
      { suffix: 'cross-bar', width, depth: crossD, x: 0, z: depth * 0.5 - crossD * 0.5 },
      { suffix: 'stem', width: stemW, depth: stemD, x: 0, z: -depth * 0.5 + stemD * 0.5 }
    ];
  }
  if (style === 'courtyard-block' && width > minBar * 3.1 && depth > minBar * 3.1) {
    const bar = Math.max(minBar, Math.min(width, depth) * 0.26);
    return [
      { suffix: 'front-bar', width, depth: bar, x: 0, z: depth * 0.5 - bar * 0.5 },
      { suffix: 'back-bar', width, depth: bar, x: 0, z: -depth * 0.5 + bar * 0.5 },
      { suffix: 'left-bar', width: bar, depth: depth - bar * 2, x: -width * 0.5 + bar * 0.5, z: 0 },
      { suffix: 'right-bar', width: bar, depth: depth - bar * 2, x: width * 0.5 - bar * 0.5, z: 0 }
    ];
  }
  return [{ suffix: 'main', width, depth, x: 0, z: 0 }];
}

// ------------------------------------------------ 2. Mass Grammar
export const DEFAULT_BUILDING_SETTINGS = Object.freeze({
  seed: 101,
  x: 0,
  s: 0,
  groundY: 0,
  baseY: -0.9,
  width: 32,
  depth: 28,
  ry: 0,
  bayWidth: 3.25,
  podiumFloors: 2,
  podiumFloorHeight: 4.1,
  floors: 12,
  floorHeight: 3.15,
  crownFloors: 1,
  crownFloorHeight: 3.3,
  archetype: 'wembley-brick-residential', // 'wembley-brick-residential' | 'wembley-modern-residential' | 'wembley-panel-tower' | 'edwardian-mansion' | 'classical-portland-station' | 'modernist-civic-campus' | 'london-terrace' | 'industrial-theatre'
  footprintStyle: 'rectangle',
  shaftFootprintStyle: null,
  wallSlot: 'brick-buff',
  secondaryWallSlot: 'stone',
  podiumSlot: 'stone',
  trimSlot: 'stone',
  frameSlot: 'metal-dark',
  accentSlot: 'metal',
  setback: 1.6,
  crownSetback: 2.4,
  balconyDensity: 0.38,
  roofEquipmentDensity: 0.55,
  detailLevel: 'hero', // 'hero' | 'mid'
  activeSides: null, // Optional Set/array of sides; non-active sides still close cleanly with simpler bays
  entrancePortal: null // Optional { side: 'front', centerU: 0, width: 7.6, depth: 4.4, height: 4.8 }
});

export function createMassTiers(rawSettings) {
  const s = { ...DEFAULT_BUILDING_SETTINGS, ...rawSettings };
  const rand = createRandom(s.seed);
  const tiers = [];

  const podiumH = s.podiumFloors * s.podiumFloorHeight;
  const shaftTotalFloors = Math.max(0, s.floors - s.podiumFloors - s.crownFloors);
  const minSpan = Math.max(s.bayWidth * 3.2, 9.6);

  // Foundation skirt from sloped terrain minimum up to groundY (seamless grade anchor)
  if (s.groundY - s.baseY > 0.04) {
    const skirtPieces = footprintPieces(s.footprintStyle, s.width + 0.16, s.depth + 0.16, s.bayWidth);
    for (const p of skirtPieces) {
      tiers.push({
        name: p.suffix === 'main' ? 'foundation' : `foundation-${p.suffix}`,
        role: 'foundation',
        width: p.width,
        depth: p.depth,
        x: p.x,
        z: p.z,
        y0: s.baseY - s.groundY,
        height: s.groundY - s.baseY,
        floors: 1,
        floorHeight: s.groundY - s.baseY,
        facadeEdges: []
      });
    }
  }

  // Podium tier
  if (s.podiumFloors > 0) {
    const podPieces = footprintPieces(s.footprintStyle, s.width, s.depth, s.bayWidth);
    for (const p of podPieces) {
      tiers.push({
        name: p.suffix === 'main' ? 'podium' : `podium-${p.suffix}`,
        role: 'podium',
        width: p.width,
        depth: p.depth,
        x: p.x,
        z: p.z,
        y0: 0,
        height: podiumH,
        floors: s.podiumFloors,
        floorHeight: s.podiumFloorHeight,
        facadeEdges: exposedEdgesFor(p, podPieces)
      });
    }
  }

  // Shaft tiers (split tall towers >= 11 shaft floors into two stepped slices)
  let yCursor = podiumH;
  if (shaftTotalFloors > 0) {
    const split = shaftTotalFloors >= 11 && s.setback > 0.2
      ? [Math.ceil(shaftTotalFloors * 0.62), shaftTotalFloors - Math.ceil(shaftTotalFloors * 0.62)]
      : [shaftTotalFloors];
    const shaftStyle = s.shaftFootprintStyle || s.footprintStyle;
    split.forEach((sliceFloors, idx) => {
      if (sliceFloors <= 0) return;
      const inset = idx === 0 ? s.setback * 0.45 : s.setback * (1.05 + rand.range(-0.08, 0.12));
      const w = Math.max(minSpan, s.width - inset * 2);
      const d = Math.max(minSpan, s.depth - inset * 2);
      const pieces = footprintPieces(shaftStyle, w, d, s.bayWidth);
      const h = sliceFloors * s.floorHeight;
      for (const p of pieces) {
        tiers.push({
          name: p.suffix === 'main' ? `shaft-${idx + 1}` : `shaft-${idx + 1}-${p.suffix}`,
          role: 'shaft',
          width: p.width,
          depth: p.depth,
          x: p.x,
          z: p.z,
          y0: yCursor,
          height: h,
          floors: sliceFloors,
          floorHeight: s.floorHeight,
          facadeEdges: exposedEdgesFor(p, pieces)
        });
      }
      yCursor += h;
    });
  }

  // Crown tier (never overhangs a compound L/U/T/courtyard shaft!)
  if (s.crownFloors > 0) {
    const inset = s.crownSetback;
    const w = Math.max(minSpan * 0.85, s.width - inset * 2);
    const d = Math.max(minSpan * 0.85, s.depth - inset * 2);
    const crownStyle = s.crownFootprintStyle || s.shaftFootprintStyle || s.footprintStyle;
    const pieces = footprintPieces(crownStyle, w, d, s.bayWidth);
    const h = s.crownFloors * s.crownFloorHeight;
    for (const p of pieces) {
      tiers.push({
        name: p.suffix === 'main' ? 'crown' : `crown-${p.suffix}`,
        role: 'crown',
        width: p.width,
        depth: p.depth,
        x: p.x,
        z: p.z,
        y0: yCursor,
        height: h,
        floors: s.crownFloors,
        floorHeight: s.crownFloorHeight,
        facadeEdges: exposedEdgesFor(p, pieces)
      });
    }
    yCursor += h;
  }

  return tiers;
}

// ------------------------------------------------ 3. Placement Grammar
function cornerPierWidthFor(settings) {
  if (settings.archetype === 'classical-portland-station' || settings.archetype === 'edwardian-mansion') return 0.72;
  if (settings.archetype === 'modernist-civic-campus') return 0.64;
  return 0.48;
}

function createCornerPlacements(settings, tier) {
  if (tier.role === 'foundation') return [];
  const pw = cornerPierWidthFor(settings);
  const placements = [];
  // Build each outer convex corner ONCE on front/back edges with full corner return
  for (const edge of tier.facadeEdges) {
    if (edge.side !== 'front' && edge.side !== 'back') continue;
    for (const [isOuter, sign] of [[edge.isOuterCornerStart, -1], [edge.isOuterCornerEnd, 1]]) {
      if (!isOuter) continue;
      const u = edge.center + sign * (edge.length * 0.5 - pw * 0.5);
      placements.push({
        id: settings.archetype === 'edwardian-mansion' || settings.archetype === 'classical-portland-station'
          ? 'quoin-corner-pier'
          : 'unified-corner-pier',
        tierName: tier.name,
        side: edge.side,
        edgeId: edge.id,
        center: u,
        y: tier.y0,
        width: pw,
        height: tier.height,
        depth: pw,
        floorIndex: -1,
        bayIndex: sign < 0 ? -101 : -102
      });
    }
  }
  return placements;
}

function usableEdgeSpan(settings, edge) {
  const pw = cornerPierWidthFor(settings);
  // Front & back own the corner pier footprint along U; right & left step clear of the pier's depth return
  const trimStart = edge.isOuterCornerStart ? pw : 0;
  const trimEnd = edge.isOuterCornerEnd ? pw : 0;
  const length = edge.length - trimStart - trimEnd;
  const center = edge.center + (trimStart - trimEnd) * 0.5;
  return { center, length: Math.max(0, length) };
}

function choosePodiumBayModule(settings, side, i, count) {
  if (settings.archetype === 'wembley-modern-residential') return 'wembley-modern-podium-bay';
  if (settings.archetype === 'classical-portland-station') return 'rusticated-arch-bay';
  if (settings.archetype === 'edwardian-mansion') {
    return (i === Math.floor(count * 0.5) && side === 'front') ? 'mansion-portal-bay' : 'rusticated-shop-bay';
  }
  if (settings.archetype === 'modernist-civic-campus') return 'civic-colonnade-bay';
  if (settings.archetype === 'curtain-wall-tower') return 'curtain-wall-podium-bay';
  if (settings.archetype === 'industrial-theatre') {
    return side === 'front' ? 'theatre-foyer-bay' : 'industrial-rib-bay';
  }
  if (side === 'back' && i % 3 === 1) return 'service-louvre-bay';
  return 'colonnade-shopfront-bay';
}

function emitPodiumRunBays(out, settings, tier, edge, runU0, runU1, targetBay, indexOffset = 0) {
  const runLen = runU1 - runU0;
  if (runLen < 0.65) return;
  const count = Math.max(1, Math.round(runLen / targetBay));
  const bayW = runLen / count;
  for (let i = 0; i < count; i++) {
    const center = runU0 + (i + 0.5) * bayW;
    const modId = choosePodiumBayModule(settings, edge.side, i + indexOffset, count);
    out.push({
      id: modId,
      tierName: tier.name,
      side: edge.side,
      edgeId: edge.id,
      center,
      y: tier.y0,
      width: bayW,
      height: tier.height,
      depth: 0.55,
      floorIndex: 0,
      bayIndex: indexOffset + i,
      seed: settings.seed + (indexOffset + i) * 37
    });
  }
}

function createPodiumEdgePlacements(settings, tier, edge) {
  const span = usableEdgeSpan(settings, edge);
  if (span.length < 1.2) return [];
  const targetBay = settings.archetype === 'modernist-civic-campus' ? 3.6 : settings.bayWidth;
  const edgeU0 = span.center - span.length * 0.5;
  const edgeU1 = span.center + span.length * 0.5;
  const out = [];

  const portal = settings.entrancePortal;
  const hasPortalHere = portal && portal.side === edge.side &&
    (portal.centerU + portal.width * 0.5 > edgeU0 + 0.4) &&
    (portal.centerU - portal.width * 0.5 < edgeU1 - 0.4);

  if (hasPortalHere) {
    // Exact 3-interval partition [edgeU0, p0] + [p0, p1] + [p1, edgeU1]: zero gaps, zero overlaps!
    const p0 = clamp(portal.centerU - portal.width * 0.5, edgeU0, edgeU1);
    const p1 = clamp(portal.centerU + portal.width * 0.5, p0 + 1.0, edgeU1);
    emitPodiumRunBays(out, settings, tier, edge, edgeU0, p0, targetBay, 0);
    out.push({
      id: 'walkin-recessed-portal',
      tierName: tier.name,
      side: edge.side,
      edgeId: edge.id,
      center: (p0 + p1) * 0.5,
      y: tier.y0,
      width: p1 - p0,
      height: tier.height,
      depth: portal.depth || 4.2,
      floorIndex: 0,
      bayIndex: -50,
      portalHeight: portal.height || Math.min(tier.height - 0.6, 4.8)
    });
    emitPodiumRunBays(out, settings, tier, edge, p1, edgeU1, targetBay, 100);
  } else {
    emitPodiumRunBays(out, settings, tier, edge, edgeU0, edgeU1, targetBay, 0);
  }

  // Podium entablature / belt cornice across the full exposed edge
  out.push({
    id: settings.archetype === 'classical-portland-station' || settings.archetype === 'edwardian-mansion'
      ? 'classical-dentil-cornice'
      : 'podium-fascia-cornice',
    tierName: tier.name,
    side: edge.side,
    edgeId: edge.id,
    center: edge.center,
    y: tier.y0 + tier.height - 0.42,
    width: edge.length,
    height: 0.46,
    depth: 0.42,
    floorIndex: tier.floors,
    bayIndex: -10
  });

  return out;
}

function chooseShaftBayId(settings, side, i, count, floor, floors, rand) {
  if (settings.archetype === 'industrial-theatre') {
    return floor === floors - 1 ? 'clerestory-rib-bay' : 'industrial-rib-bay';
  }
  if (settings.archetype === 'modernist-civic-campus') {
    return 'curtain-fin-bay';
  }
  if (settings.archetype === 'curtain-wall-tower') {
    return 'curtain-wall-bay';
  }
  if (settings.archetype === 'classical-portland-station') {
    return 'classical-stone-window-bay';
  }
  if (settings.archetype === 'edwardian-mansion') {
    const hasJuliette = (floor === 1 || floor === 4) && (i % 2 === 1);
    return hasJuliette ? 'edwardian-juliette-bay' : 'edwardian-sash-bay';
  }
  if (settings.archetype === 'london-terrace') {
    return 'terrace-sash-bay';
  }
  // Contemporary Wembley brick & rainscreen residential towers:
  // Reserve a vertical stairwell / core slot on non-front elevations when wide enough
  if (side === 'back' && count >= 7 && i === Math.floor(count * 0.5)) {
    return 'recessed-core-slot-bay';
  }
  // Projecting balconies in rhythmic architectural stacks (never random noise, never blocking corners)
  const stackCol = (i === 1 || i === count - 2 || (count >= 8 && i === Math.floor(count * 0.5)));
  const allowBalcony = settings.balconyDensity > 0.05 && stackCol && floor > 0 && floor < floors - 1;
  if (allowBalcony && ((floor + (side === 'front' ? 0 : 1)) % 2 === 0 || settings.balconyDensity > 0.45)) {
    return 'projecting-balcony-bay';
  }
  if (settings.archetype === 'wembley-modern-residential') return 'wembley-modern-window-bay';
  if (settings.archetype === 'wembley-panel-tower') {
    return (i + floor) % 4 === 0 ? 'panel-slit-pair-bay' : 'panel-casement-bay';
  }
  return i % 3 === 1 ? 'paired-brick-window-bay' : 'deep-brick-window-bay';
}

function createShaftEdgePlacements(settings, tier, edge, rand) {
  const span = usableEdgeSpan(settings, edge);
  if (span.length < 1.2) return [];
  const targetBay = settings.archetype === 'modernist-civic-campus' ? 3.6 : settings.bayWidth;
  const count = Math.max(1, Math.round(span.length / targetBay));
  const bayW = span.length / count;
  const startU = span.center - span.length * 0.5;
  const out = [];

  for (let f = 0; f < tier.floors; f++) {
    const y = tier.y0 + f * tier.floorHeight;
    for (let i = 0; i < count; i++) {
      const center = startU + (i + 0.5) * bayW;
      const id = chooseShaftBayId(settings, edge.side, i, count, f, tier.floors, rand);
      out.push({
        id,
        tierName: tier.name,
        side: edge.side,
        edgeId: edge.id,
        center,
        y,
        width: bayW,
        height: tier.floorHeight,
        depth: 0.45,
        floorIndex: f,
        bayIndex: i,
        seed: settings.seed + f * 131 + i * 37 + (edge.side.charCodeAt(0) * 17)
      });
    }
    // Expressed precast/stone floor-slab band every 2nd or 3rd storey depending on archetype
    const bandCadence = settings.archetype === 'modernist-civic-campus' ? 1
      : settings.archetype === 'edwardian-mansion' ? 3 : 2;
    if (f > 0 && f % bandCadence === 0) {
      out.push({
        id: 'string-course-band',
        tierName: tier.name,
        side: edge.side,
        edgeId: edge.id,
        center: span.center,
        y: y - 0.11,
        width: span.length,
        height: 0.22,
        depth: 0.24,
        floorIndex: f,
        bayIndex: -20
      });
    }
  }

  // Full-height pilaster fins every 2 or 3 bays for vertical structural rhythm
  const pilasterStep = settings.archetype === 'modernist-civic-campus' ? 1
    : settings.archetype === 'edwardian-mansion' || settings.archetype === 'classical-portland-station' ? 2 : 3;
  for (let i = pilasterStep; i < count; i += pilasterStep) {
    const seamU = startU + i * bayW;
    out.push({
      id: 'expressed-pilaster-fin',
      tierName: tier.name,
      side: edge.side,
      edgeId: edge.id,
      center: seamU,
      y: tier.y0,
      width: settings.archetype === 'modernist-civic-campus' ? 0.34 : 0.42,
      height: tier.height,
      depth: settings.archetype === 'modernist-civic-campus' ? 0.44 : 0.28,
      floorIndex: -1,
      bayIndex: -30 - i
    });
  }

  // Top shaft cornice / parapet coping
  out.push({
    id: settings.archetype === 'edwardian-mansion' || settings.archetype === 'classical-portland-station'
      ? 'classical-dentil-cornice'
      : 'parapet-coping-band',
    tierName: tier.name,
    side: edge.side,
    edgeId: edge.id,
    center: edge.center,
    y: tier.y0 + tier.height - 0.34,
    width: edge.length,
    height: 0.42,
    depth: 0.38,
    floorIndex: tier.floors,
    bayIndex: -40
  });

  return out;
}

function createCrownEdgePlacements(settings, tier, edge) {
  const span = usableEdgeSpan(settings, edge);
  if (span.length < 1.2) return [];
  const count = Math.max(1, Math.round(span.length / settings.bayWidth));
  const bayW = span.length / count;
  const startU = span.center - span.length * 0.5;
  const out = [];

  for (let f = 0; f < tier.floors; f++) {
    const y = tier.y0 + f * tier.floorHeight;
    for (let i = 0; i < count; i++) {
      const center = startU + (i + 0.5) * bayW;
      const id = settings.archetype === 'edwardian-mansion'
        ? 'mansard-attic-bay'
        : settings.archetype === 'classical-portland-station'
          ? 'balustrade-parapet-bay'
          : 'penthouse-clerestory-bay';
      out.push({
        id,
        tierName: tier.name,
        side: edge.side,
        edgeId: edge.id,
        center,
        y,
        width: bayW,
        height: tier.floorHeight,
        depth: 0.38,
        floorIndex: f,
        bayIndex: i,
        seed: settings.seed + 900 + f * 71 + i * 29
      });
    }
  }

  out.push({
    id: 'parapet-coping-band',
    tierName: tier.name,
    side: edge.side,
    edgeId: edge.id,
    center: edge.center,
    y: tier.y0 + tier.height - 0.28,
    width: edge.length,
    height: 0.34,
    depth: 0.32,
    floorIndex: tier.floors,
    bayIndex: -45
  });

  return out;
}

function createRoofPlacements(settings, tiers) {
  const topTiers = tiers.filter((t) => t.role !== 'foundation');
  if (!topTiers.length || settings.roofEquipmentDensity <= 0.05) return [];
  const maxTop = Math.max(...topTiers.map((t) => t.y0 + t.height));
  const highest = topTiers.filter((t) => Math.abs((t.y0 + t.height) - maxTop) < 0.05);
  const out = [];
  highest.forEach((tier, idx) => {
    if (tier.width < 8 || tier.depth < 8) return;
    const y = tier.y0 + tier.height;
    if (settings.roofEquipmentDensity > 0.2) {
      out.push({
        id: 'roof-plant-enclosure',
        tierName: tier.name,
        side: 'roof',
        edgeId: `${tier.name}-roof`,
        center: tier.x - tier.width * 0.16,
        roofZ: tier.z - tier.depth * 0.08,
        y,
        width: Math.min(8.4, tier.width * 0.36),
        height: 2.35,
        depth: Math.min(6.2, tier.depth * 0.34),
        floorIndex: 0,
        bayIndex: idx * 10 + 1
      });
    }
    if (settings.roofEquipmentDensity > 0.5 && tier.width > 16) {
      out.push({
        id: 'hvac-louvre-cluster',
        tierName: tier.name,
        side: 'roof',
        edgeId: `${tier.name}-roof`,
        center: tier.x + tier.width * 0.22,
        roofZ: tier.z + tier.depth * 0.12,
        y,
        width: Math.min(5.6, tier.width * 0.24),
        height: 1.75,
        depth: Math.min(4.4, tier.depth * 0.24),
        floorIndex: 0,
        bayIndex: idx * 10 + 2
      });
    }
  });
  return out;
}

export function createKitPlacements(settings, tiers) {
  const rand = createRandom(settings.seed ^ 0x9e3779b9);
  const placements = [];
  for (const tier of tiers) {
    if (tier.role === 'foundation') continue;
    placements.push(...createCornerPlacements(settings, tier));
    for (const edge of tier.facadeEdges) {
      if (tier.role === 'podium') {
        placements.push(...createPodiumEdgePlacements(settings, tier, edge));
      } else if (tier.role === 'crown') {
        placements.push(...createCrownEdgePlacements(settings, tier, edge));
      } else {
        placements.push(...createShaftEdgePlacements(settings, tier, edge, rand));
      }
    }
  }
  placements.push(...createRoofPlacements(settings, tiers));
  return placements;
}

// ------------------------------------------------ 4. Material-Slot Mesh Writer
export class KitMeshWriter {
  constructor({ reflected = false } = {}) {
    this.reflected = reflected;
    this.buffers = Object.fromEntries(
      MATERIAL_SLOTS.map((slot) => [slot, { positions: [], normals: [], uvs: [], colors: [], indices: [] }])
    );
  }

  // Appends one outward-facing counter-clockwise quad [p0, p1, p2, p3] in world coordinates
  // with continuous physical metre UVs for seamless brick/stone/panel relief mapping.
  appendQuad(slot, pts, rgb = [1, 1, 1], paneUV = null) {
    const buf = this.buffers[slot];
    if (!buf) throw new Error(`Unknown architecture material slot: ${slot}`);
    // A reflected local frame reverses all faces, not just the front pane.
    // Pair-swap before computing normals, retaining the bottom-to-top UV order.
    if (this.reflected) pts = [pts[1], pts[0], pts[3], pts[2]];
    const [p0, p1, p2, p3] = pts;
    const ax = p1[0] - p0[0], ay = p1[1] - p0[1], az = p1[2] - p0[2];
    const bx = p2[0] - p0[0], by = p2[1] - p0[1], bz = p2[2] - p0[2];
    let nx = ay * bz - az * by;
    let ny = az * bx - ax * bz;
    let nz = ax * by - ay * bx;
    const len = Math.hypot(nx, ny, nz);
    if (len < 1e-7) return;
    nx /= len; ny /= len; nz /= len;

    const base = buf.positions.length / 3;
    const horiz = Math.abs(ny) > 0.78;
    let tx = 1, tz = 0;
    if (!horiz) {
      const hLen = Math.hypot(nz, -nx) || 1;
      tx = nz / hLen;
      tz = -nx / hLen;
    }

    // A window takes one view, not one repeat per metre. The main and
    // evening quads share the same selection; broad foyer panes default to office.
    if (!paneUV && (slot === 'glass' || slot.startsWith('window-'))) paneUV = roomUV(0, true);
    for (let i = 0; i < 4; i++) {
      const p = pts[i];
      buf.positions.push(p[0], p[1], p[2]);
      buf.normals.push(nx, ny, nz);
      buf.colors.push(rgb[0], rgb[1], rgb[2]);
      if (paneUV) {
        buf.uvs.push(paneUV[i][0], paneUV[i][1]);
      } else if (horiz) {
        buf.uvs.push(p[0], p[2]);
      } else {
        buf.uvs.push(p[0] * tx + p[2] * tz, p[1]);
      }
    }
    buf.indices.push(base, base + 1, base + 2, base, base + 2, base + 3);
  }

  // Axis-aligned box in local frame transformed through `xf`, with optional face culling mask
  appendLocalBox(slot, xf, min, max, rgb = [1, 1, 1], faces = null) {
    const [x0, y0, z0] = min;
    const [x1, y1, z1] = max;
    if (x1 - x0 < 1e-4 || y1 - y0 < 1e-4 || z1 - z0 < 1e-4) return;
    const on = (f) => !faces || faces.includes(f);
    // Counter-clockwise outward quads in right-handed (u, v, w)
    if (on('front')) this.appendQuad(slot, [[x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]].map(xf), rgb);
    if (on('back'))  this.appendQuad(slot, [[x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0]].map(xf), rgb);
    if (on('right')) this.appendQuad(slot, [[x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1]].map(xf), rgb);
    if (on('left'))  this.appendQuad(slot, [[x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0]].map(xf), rgb);
    if (on('top'))   this.appendQuad(slot, [[x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0]].map(xf), rgb);
    if (on('bottom')) this.appendQuad(slot, [[x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1]].map(xf), rgb);
  }

  appendFrom(other) {
    for (const slot of MATERIAL_SLOTS) {
      const dst = this.buffers[slot];
      const src = other.buffers[slot];
      if (!src.positions.length) continue;
      const offset = dst.positions.length / 3;
      for (let i = 0; i < src.positions.length; i++) dst.positions.push(src.positions[i]);
      for (let i = 0; i < src.normals.length; i++) dst.normals.push(src.normals[i]);
      for (let i = 0; i < src.uvs.length; i++) dst.uvs.push(src.uvs[i]);
      for (let i = 0; i < src.colors.length; i++) dst.colors.push(src.colors[i]);
      for (let i = 0; i < src.indices.length; i++) dst.indices.push(src.indices[i] + offset);
    }
  }

  triangleCount() {
    let total = 0;
    for (const slot of MATERIAL_SLOTS) total += this.buffers[slot].indices.length / 3;
    return total;
  }

  toGeometries() {
    const out = {};
    for (const slot of MATERIAL_SLOTS) {
      const b = this.buffers[slot];
      if (!b.positions.length) {
        out[slot] = null;
        continue;
      }
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(b.positions, 3));
      geo.setAttribute('normal', new THREE.Float32BufferAttribute(b.normals, 3));
      geo.setAttribute('uv', new THREE.Float32BufferAttribute(b.uvs, 2));
      geo.setAttribute('color', new THREE.Float32BufferAttribute(b.colors, 3));
      geo.setIndex(b.indices);
      geo.computeBoundingSphere();
      out[slot] = geo;
    }
    return out;
  }
}

// ------------------------------------------------ 5. Local-to-World Transforms
// Orthonormal right-handed basis (det = +1) on all four sides and any rotation ry.
function makeTierWorldTransform(settings) {
  const cx = settings.x;
  const cy = settings.groundY;
  const cz = -settings.s;
  const cosR = Math.cos(settings.ry || 0);
  const sinR = Math.sin(settings.ry || 0);
  return ([lx, ly, lz]) => [
    cx + lx * cosR + lz * sinR,
    cy + ly,
    cz - lx * sinR + lz * cosR
  ];
}

function makeFacadeTransform(settings, tier, side, centerU, y) {
  const tierXf = makeTierWorldTransform(settings);
  const hx = tier.width * 0.5;
  const hz = tier.depth * 0.5;
  return ([u, v, w]) => {
    if (side === 'front') return tierXf([tier.x + centerU + u, y + v, tier.z + hz + w]);
    if (side === 'back')  return tierXf([tier.x - centerU - u, y + v, tier.z - hz - w]);
    if (side === 'right') return tierXf([tier.x + hx + w, y + v, tier.z - centerU - u]);
    return tierXf([tier.x - hx - w, y + v, tier.z + centerU + u]);
  };
}

function makeRoofTransform(settings, x, y, z) {
  const tierXf = makeTierWorldTransform(settings);
  return ([u, v, w]) => tierXf([x + u, y + v, z + w]);
}

// ------------------------------------------------ 6. Reusable Architectural Primitives
const C_WHITE = [1.0, 1.0, 1.0];
const C_WARM = [1.0, 0.98, 0.94];
const C_CAVITY = [0.84, 0.84, 0.86];
const C_DARK = [0.22, 0.24, 0.27];
const C_BRONZE = [0.46, 0.36, 0.28];
const C_GLASS_A = [0.58, 0.69, 0.75];
const C_GLASS_B = [0.46, 0.57, 0.64];
const C_GLASS_C = [0.66, 0.76, 0.81];

function glassTone(seed) {
  const m = Math.abs(seed) % 3;
  return m === 0 ? C_GLASS_A : m === 1 ? C_GLASS_B : C_GLASS_C;
}

// Builds a genuine masonry wall bay with a cut-through opening, recessed reveal cheeks,
// spandrel, lintel soffit, projecting drip sill, dark frame/mullions, and recessed glazing
// (zero underlying solid wall box, zero coplanar planes).
function buildRecessedApertureBay(ctx, opts) {
  const { writer, xf, width: W, height: H, settings, seed = 1 } = ctx;
  const wallSlot = opts.wallSlot || settings.wallSlot;
  const trimSlot = opts.trimSlot || settings.trimSlot;
  const frameSlot = opts.frameSlot || settings.frameSlot;
  const frameTint = opts.frameTint || C_DARK;
  const revealD = opts.revealDepth ?? 0.30;
  const pierProj = opts.pierProj ?? 0.06;
  const jambL = opts.jambL ?? Math.max(0.32, W * 0.16);
  const jambR = opts.jambR ?? jambL;
  const sillY = opts.sillY ?? 0.82;
  const headY = opts.headY ?? (H - 0.42);
  const splits = settings.detailLevel === 'mid' ? Math.min(1, opts.splits ?? 1) : (opts.splits ?? 2);
  const transomRatio = settings.detailLevel === 'mid' ? 0 : (opts.transomRatio ?? 0.66);
  const hasLintelCourse = opts.hasLintelCourse ?? true;
  const hasSill = opts.hasSill ?? true;

  const x0 = -W * 0.5, x1 = W * 0.5;
  const apX0 = x0 + jambL, apX1 = x1 - jambR;
  const apW = Math.max(0.35, apX1 - apX0);
  const apH = Math.max(0.45, headY - sillY);

  // Left & right structural masonry jambs with inward return reveal cheeks
  writer.appendLocalBox(wallSlot, xf, [x0, 0, -revealD], [apX0, H, pierProj], C_WHITE, ['front', 'right', 'back']);
  writer.appendLocalBox(wallSlot, xf, [apX1, 0, -revealD], [x1, H, pierProj], C_WHITE, ['front', 'left', 'back']);

  // Spandrel below opening
  if (sillY > 0.04) {
    const spandrelSlot = opts.spandrelSlot || wallSlot;
    const spandrelFront = opts.recessedSpandrel ? -0.06 : 0.0;
    writer.appendLocalBox(spandrelSlot, xf, [apX0, 0, -revealD], [apX1, sillY, spandrelFront], opts.recessedSpandrel ? C_CAVITY : C_WHITE, ['front', 'top', 'back']);
  }

  // Lintel / wall head above opening (with downward soffit reveal)
  if (H - headY > 0.04) {
    const lintelH = hasLintelCourse ? Math.min(0.26, (H - headY) * 0.55) : 0;
    if (lintelH > 0.05) {
      writer.appendLocalBox(trimSlot, xf, [apX0, headY, -revealD], [apX1, headY + lintelH, pierProj + 0.03], C_WARM, ['front', 'bottom', 'top']);
      // Projecting weather cap with returned ends seated on the lintel.
      if (settings.detailLevel !== 'mid' && H-headY-lintelH > .11) {
        const seat = headY + lintelH - .008;
        const ear = Math.min(.09, jambL*.4, jambR*.4);
        writer.appendLocalBox(trimSlot, xf,
          [apX0-ear, seat, pierProj-.015], [apX1+ear, seat+.085, pierProj+.145],
          C_WHITE, ['front','top','bottom','left','right']);
      }
      if (H - (headY + lintelH) > 0.03) {
        writer.appendLocalBox(wallSlot, xf, [apX0, headY + lintelH, -revealD], [apX1, H, 0.0], C_WHITE, ['front', 'back']);
      }
    } else {
      writer.appendLocalBox(wallSlot, xf, [apX0, headY, -revealD], [apX1, H, 0.0], C_WHITE, ['front', 'bottom', 'back']);
    }
  }

  // Projecting stone sill with drip overhang (seated proud of spandrel, clear of jamb faces by +2 cm overlap or exact inner span)
  if (hasSill && sillY > 0.12) {
    writer.appendLocalBox(trimSlot, xf, [apX0, sillY - 0.11, -revealD + 0.04], [apX1, sillY, pierProj + 0.11], C_WARM, ['front', 'top', 'bottom', 'left', 'right']);
  }

  // Recessed outer window frame (seated inside reveal at z = -revealD + 0.02 .. -revealD + 0.09)
  const fZ0 = -revealD + 0.01, fZ1 = -revealD + 0.085;
  const fT = 0.065;
  writer.appendLocalBox(frameSlot, xf, [apX0, sillY, fZ0], [apX0 + fT, headY, fZ1], frameTint, ['front', 'right']);
  writer.appendLocalBox(frameSlot, xf, [apX1 - fT, sillY, fZ0], [apX1, headY, fZ1], frameTint, ['front', 'left']);
  writer.appendLocalBox(frameSlot, xf, [apX0 + fT, headY - fT, fZ0], [apX1 - fT, headY, fZ1], frameTint, ['front', 'bottom']);
  writer.appendLocalBox(frameSlot, xf, [apX0 + fT, sillY, fZ0], [apX1 - fT, sillY + fT, fZ1], frameTint, ['front', 'top']);

  // Vertical mullions & horizontal transom
  for (let s = 1; s < splits; s++) {
    const mx = apX0 + (apW * s) / splits;
    writer.appendLocalBox(frameSlot, xf, [mx - 0.028, sillY + fT, fZ0 + 0.01], [mx + 0.028, headY - fT, fZ1 + 0.015], frameTint, ['front', 'left', 'right']);
  }
  if (transomRatio > 0 && apH > 1.1) {
    const ty = sillY + apH * transomRatio;
    writer.appendLocalBox(frameSlot, xf, [apX0 + fT, ty - 0.028, fZ0 + 0.01], [apX1 - fT, ty + 0.028, fZ1 + 0.015], frameTint, ['front', 'top', 'bottom']);
  }

  // Recessed glazing plane + dark interior backing + deterministic evening room light
  const gX0 = apX0 + fT, gX1 = apX1 - fT;
  const gY0 = sillY + fT, gY1 = headY - fT;
  if (gX1 > gX0 + 0.05 && gY1 > gY0 + 0.05) {
    const gZ = -revealD + 0.022;
    const room = roomUV(seed, /office|commercial|theatre/.test(settings.archetype));
    writer.appendQuad('glass', [[gX0, gY0, gZ], [gX1, gY0, gZ], [gX1, gY1, gZ], [gX0, gY1, gZ]].map(xf), glassTone(seed), room);
    const backZ = -revealD - 0.03;
    writer.appendQuad('metal-dark', [[gX0, gY0, backZ], [gX1, gY0, backZ], [gX1, gY1, backZ], [gX0, gY1, backZ]].map(xf), [0.10, 0.12, 0.15]);

    const litHash = ((seed * 1103515245 + 12345) >>> 16) % 11;
    if (litHash < 6 && !opts.noNightGlow) {
      const glowSlot = litHash % 3 === 0 ? 'window-cool' : 'window-warm';
      const eZ = gZ + 0.014;
      writer.appendQuad(glowSlot, [[gX0 + 0.03, gY0 + 0.03, eZ], [gX1 - 0.03, gY0 + 0.03, eZ], [gX1 - 0.03, gY1 - 0.03, eZ], [gX0 + 0.03, gY1 - 0.03, eZ]].map(xf), C_WHITE, room);
    }
  }
}

// ------------------------------------------------ 7. Registered Module Builders
const MODULE_REGISTRY = new Map();
function registerModule(id, builder) {
  MODULE_REGISTRY.set(id, builder);
}

// Unified convex corner piers (built once per outer corner, wrapping both meeting elevations)
registerModule('unified-corner-pier', (ctx) => {
  const { writer, xf, width: W, height: H, settings, tierRole } = ctx;
  const slot = tierRole === 'podium' ? settings.podiumSlot : settings.wallSlot;
  // Local front is +w (z1 = +0.09); extends back by W (+0.09 - W) so it wraps the right/left face cleanly
  writer.appendLocalBox(slot, xf, [-W * 0.5, 0, 0.09 - W], [W * 0.5, H, 0.09], C_WHITE, ['front', 'left', 'right', 'back', 'top']);
});

registerModule('quoin-corner-pier', (ctx) => {
  const { writer, xf, width: W, height: H, settings } = ctx;
  const baseSlot = settings.wallSlot;
  const quoinSlot = settings.trimSlot || 'stone';
  writer.appendLocalBox(baseSlot, xf, [-W * 0.5, 0, 0.08 - W], [W * 0.5, H, 0.08], C_WHITE, ['front', 'left', 'right', 'back', 'top']);
  const courses = Math.max(3, Math.floor(H / 0.95));
  const ch = H / courses;
  for (let c = 0; c < courses; c += 2) {
    const y0 = c * ch + 0.04;
    const y1 = Math.min(H - 0.04, (c + 1) * ch - 0.04);
    writer.appendLocalBox(quoinSlot, xf, [-W * 0.5 - 0.045, y0, 0.125 - W - 0.045], [W * 0.5 + 0.045, y1, 0.125], C_WARM);
  }
});

// Podium modules
registerModule('colonnade-shopfront-bay', (ctx) => {
  const { writer, xf, width: W, height: H, settings, seed } = ctx;
  const podSlot = settings.podiumSlot;
  const pierW = Math.max(0.38, W * 0.15);
  // Granite base stallriser + flanking full-height colonnade piers
  writer.appendLocalBox('granite', xf, [-W * 0.5, 0, -0.36], [W * 0.5, 0.42, 0.16], C_CAVITY, ['front', 'top']);
  buildRecessedApertureBay(ctx, {
    wallSlot: podSlot,
    trimSlot: settings.trimSlot,
    revealDepth: 0.42,
    pierProj: 0.16,
    jambL: pierW,
    jambR: pierW,
    sillY: 0.42,
    headY: H - 0.58,
    splits: 3,
    transomRatio: 0.72,
    hasSill: false,
    hasLintelCourse: true
  });
  // Recessed dark sign fascia strip above shopfront transom
  writer.appendLocalBox('metal-dark', xf, [-W * 0.5 + pierW, H - 1.15, -0.22], [W * 0.5 - pierW, H - 0.62, -0.10], C_DARK, ['front', 'bottom', 'top']);
  if ((seed % 2) === 0) {
    // Subtle mullion fin in bright anodized metal
    writer.appendLocalBox('metal-bright', xf, [-0.03, 0.42, -0.28], [0.03, H - 1.15, -0.16], C_WHITE, ['front', 'left', 'right']);
  }
});

registerModule('civic-colonnade-bay', (ctx) => {
  const { writer, xf, width: W, height: H, settings } = ctx;
  const pierW = 0.44;
  writer.appendLocalBox(settings.podiumSlot || 'concrete', xf, [-W * 0.5, 0, -0.52], [W * 0.5, 0.52, 0.22], C_CAVITY, ['front', 'top']);
  buildRecessedApertureBay(ctx, {
    wallSlot: settings.podiumSlot || 'concrete',
    trimSlot: settings.trimSlot || 'concrete',
    frameSlot: settings.frameSlot || 'metal-dark',
    revealDepth: 0.56,
    pierProj: 0.24,
    jambL: pierW,
    jambR: pierW,
    sillY: 0.52,
    headY: H - 0.68,
    splits: 3,
    transomRatio: 0.62,
    hasSill: false,
    hasLintelCourse: false
  });
});

// Contemporary Wembley podium: dark shop base, deep glazing and a pale cap band.
registerModule('wembley-modern-podium-bay', (ctx) => {
  const { writer, xf, width: W, height: H, settings } = ctx;
  const jamb = Math.max(0.40, W * 0.14);
  writer.appendLocalBox('granite', xf, [-W * 0.5, 0, -0.44], [W * 0.5, 0.42, 0.18], C_CAVITY, ['front', 'top']);
  buildRecessedApertureBay(ctx, {
    wallSlot: settings.podiumSlot || 'metal-dark',
    spandrelSlot: settings.podiumSlot || 'metal-dark',
    trimSlot: settings.trimSlot || 'render-ivory',
    frameSlot: settings.frameSlot || 'metal-dark',
    frameTint: [0.07, 0.11, 0.19],
    revealDepth: 0.62,
    pierProj: 0.20,
    jambL: jamb,
    jambR: jamb,
    sillY: 0.42,
    headY: H - 0.62,
    splits: 3,
    transomRatio: 0.68,
    recessedSpandrel: true,
    hasSill: false,
    hasLintelCourse: false
  });
  writer.appendLocalBox('render-ivory', xf, [-W * 0.5, H - 0.48, 0.12], [W * 0.5, H - 0.30, 0.28], C_WARM, ['front', 'top']);
});

registerModule('rusticated-arch-bay', (ctx) => {
  const { writer, xf, width: W, height: H, settings, seed } = ctx;
  const slot = settings.podiumSlot || 'stone';
  const jamb = Math.max(0.42, W * 0.19);
  writer.appendLocalBox('granite', xf, [-W * 0.5, 0, -0.38], [W * 0.5, 0.55, 0.18], C_CAVITY, ['front', 'top']);
  buildRecessedApertureBay(ctx, {
    wallSlot: slot,
    trimSlot: 'stone',
    revealDepth: 0.40,
    pierProj: 0.14,
    jambL: jamb,
    jambR: jamb,
    sillY: 0.55,
    headY: H - 0.72,
    splits: 3,
    transomRatio: 0.68,
    hasSill: true,
    hasLintelCourse: true
  });
  // Rusticated stone course bands across piers + central keystone over opening
  const bands = Math.max(4, Math.floor((H - 0.8) / 0.58));
  for (let b = 1; b < bands; b++) {
    const by = 0.55 + b * ((H - 1.1) / bands);
    writer.appendLocalBox(slot, xf, [-W * 0.5, by - 0.04, 0.14], [-W * 0.5 + jamb, by + 0.04, 0.21], C_WARM, ['front', 'top', 'bottom', 'right']);
    writer.appendLocalBox(slot, xf, [W * 0.5 - jamb, by - 0.04, 0.14], [W * 0.5, by + 0.04, 0.21], C_WARM, ['front', 'top', 'bottom', 'left']);
  }
  writer.appendLocalBox('stone', xf, [-0.24, H - 0.78, 0.12], [0.24, H - 0.26, 0.26], C_WARM);
  void seed;
});

registerModule('rusticated-shop-bay', (ctx) => {
  const { writer, xf, width: W, height: H } = ctx;
  const jamb = Math.max(0.38, W * 0.17);
  writer.appendLocalBox('granite', xf, [-W * 0.5, 0, -0.34], [W * 0.5, 0.48, 0.14], C_CAVITY, ['front', 'top']);
  buildRecessedApertureBay(ctx, {
    wallSlot: 'stone',
    trimSlot: 'stone',
    revealDepth: 0.36,
    pierProj: 0.12,
    jambL: jamb,
    jambR: jamb,
    sillY: 0.48,
    headY: H - 0.64,
    splits: 2,
    transomRatio: 0.70,
    hasSill: true
  });
});

registerModule('mansion-portal-bay', (ctx) => {
  const { writer, xf, width: W, height: H } = ctx;
  const jamb = Math.max(0.46, W * 0.2);
  buildRecessedApertureBay(ctx, {
    wallSlot: 'stone',
    trimSlot: 'stone',
    revealDepth: 0.68,
    pierProj: 0.22,
    jambL: jamb,
    jambR: jamb,
    sillY: 0.08,
    headY: H - 0.75,
    splits: 2,
    transomRatio: 0.72,
    hasSill: false
  });
  // Projecting entrance canopy & console brackets
  writer.appendLocalBox('stone', xf, [-W * 0.48, H - 0.85, 0.12], [W * 0.48, H - 0.52, 0.78], C_WARM);
  for (const s of [-1, 1]) {
    writer.appendLocalBox('stone', xf, [s * (W * 0.38) - 0.12, H - 1.35, 0.12], [s * (W * 0.38) + 0.12, H - 0.85, 0.56], C_WARM);
  }
});

registerModule('walkin-recessed-portal', (ctx) => {
  const { writer, xf, width: W, height: H, depth: D, settings } = ctx;
  const slot = settings.podiumSlot || 'stone';
  const pH = Math.min(H - 0.55, ctx.placement.portalHeight || 4.8);
  const pierW = 0.52;
  const innerX0 = -W * 0.5 + pierW;
  const innerX1 = W * 0.5 - pierW;
  // Flanking full-depth portal cheek walls, rear closure wall & overhead soffit ceiling + upper masonry spandrel
  writer.appendLocalBox(slot, xf, [-W * 0.5, 0, -D], [innerX0, H, 0.26], C_WHITE, ['front', 'right', 'left']);
  writer.appendLocalBox(slot, xf, [innerX1, 0, -D], [W * 0.5, H, 0.26], C_WHITE, ['front', 'left', 'right']);
  writer.appendLocalBox(slot, xf, [innerX0, pH, -D], [innerX1, H, 0.24], C_WARM, ['front', 'bottom']);
  writer.appendLocalBox('granite', xf, [-W * 0.5, -0.02, -D], [W * 0.5, 0.04, 0.24], C_CAVITY, ['top']);
  // Projecting portal canopy lip
  writer.appendLocalBox('metal-dark', xf, [-W * 0.5 - 0.12, pH - 0.18, 0.18], [W * 0.5 + 0.12, pH + 0.08, 1.05], C_DARK);
  // Opaque vestibule backing + glazed screen at rear of walk-in recess (w = -D + 0.16)
  const backZ = -D + 0.16;
  writer.appendLocalBox('metal-dark', xf, [-W * 0.5, 0, -D - 0.18], [W * 0.5, H, backZ - 0.04], C_DARK, ['front', 'back']);
  writer.appendQuad('glass', [[innerX0 + 0.12, 0.08, backZ], [innerX1 - 0.12, 0.08, backZ], [innerX1 - 0.12, pH - 0.14, backZ], [innerX0 + 0.12, pH - 0.14, backZ]].map(xf), C_GLASS_A);
  for (let m = -1; m <= 1; m++) {
    const mx = m * (innerX1 - innerX0) * 0.28;
    writer.appendLocalBox('metal-bright', xf, [mx - 0.04, 0.08, backZ - 0.02], [mx + 0.04, pH - 0.14, backZ + 0.06], C_WHITE, ['front', 'left', 'right']);
  }
  writer.appendQuad('window-warm', [[innerX0 + 0.25, 0.18, backZ + 0.015], [innerX1 - 0.25, 0.18, backZ + 0.015], [innerX1 - 0.25, pH - 0.35, backZ + 0.015], [innerX0 + 0.25, pH - 0.35, backZ + 0.015]].map(xf), C_WHITE);
});

registerModule('service-louvre-bay', (ctx) => {
  const { writer, xf, width: W, height: H, settings } = ctx;
  const slot = settings.podiumSlot;
  const jamb = Math.max(0.4, W * 0.18);
  writer.appendLocalBox(slot, xf, [-W * 0.5, 0, -0.24], [-W * 0.5 + jamb, H, 0.08], C_WHITE, ['front', 'right']);
  writer.appendLocalBox(slot, xf, [W * 0.5 - jamb, 0, -0.24], [W * 0.5, H, 0.08], C_WHITE, ['front', 'left']);
  writer.appendLocalBox(slot, xf, [-W * 0.5 + jamb, H - 0.7, -0.24], [W * 0.5 - jamb, H, 0.08], C_WHITE, ['front', 'bottom']);
  writer.appendLocalBox('metal-dark', xf, [-W * 0.5 + jamb, 0, -0.22], [W * 0.5 - jamb, H - 0.7, -0.10], C_DARK, ['front']);
  for (let y = 0.35; y < H - 0.85; y += 0.34) {
    writer.appendLocalBox('metal', xf, [-W * 0.5 + jamb + 0.06, y, -0.10], [W * 0.5 - jamb - 0.06, y + 0.09, -0.02], C_CAVITY, ['front', 'top', 'bottom']);
  }
});

registerModule('theatre-foyer-bay', (ctx) => {
  buildRecessedApertureBay(ctx, {
    wallSlot: 'metal-dark',
    trimSlot: 'metal-bright',
    frameSlot: 'metal-bright',
    revealDepth: 0.48,
    pierProj: 0.16,
    jambL: 0.32,
    jambR: 0.32,
    sillY: 0.18,
    headY: ctx.height - 0.55,
    splits: 3,
    transomRatio: 0.68,
    hasSill: false
  });
});

registerModule('industrial-rib-bay', (ctx) => {
  const { writer, xf, width: W, height: H, settings } = ctx;
  const slot = settings.wallSlot || 'metal-dark';
  writer.appendLocalBox(slot, xf, [-W * 0.5, 0, -0.06], [W * 0.5, H, 0.02], C_WHITE, ['front']);
  const ribs = 4;
  for (let r = 0; r < ribs; r++) {
    const rx = -W * 0.5 + (r + 0.5) * (W / ribs);
    writer.appendLocalBox('metal', xf, [rx - 0.06, 0.04, 0.02], [rx + 0.06, H - 0.04, 0.14], C_CAVITY, ['front', 'left', 'right']);
  }
});

registerModule('clerestory-rib-bay', (ctx) => {
  buildRecessedApertureBay(ctx, {
    wallSlot: ctx.settings.secondaryWallSlot || 'brick-red',
    trimSlot: 'metal-dark',
    revealDepth: 0.26,
    pierProj: 0.08,
    jambL: 0.36,
    jambR: 0.36,
    sillY: ctx.height * 0.38,
    headY: ctx.height - 0.32,
    splits: 3,
    transomRatio: 0,
    hasSill: true
  });
});

// Shaft modules
registerModule('deep-brick-window-bay', (ctx) => {
  buildRecessedApertureBay(ctx, {
    revealDepth: 0.32,
    pierProj: 0.08,
    jambL: Math.max(0.42, ctx.width * 0.19),
    jambR: Math.max(0.42, ctx.width * 0.19),
    sillY: 0.76,
    headY: ctx.height - 0.36,
    splits: 2,
    transomRatio: 0.68,
    recessedSpandrel: true
  });
});

registerModule('paired-brick-window-bay', (ctx) => {
  const { writer, xf, width: W, height: H, settings, seed } = ctx;
  const subW = W * 0.5;
  for (const dir of [-1, 1]) {
    const subXf = ([u, v, w]) => xf([dir * subW * 0.5 + u, v, w]);
    buildRecessedApertureBay({ ...ctx, xf: subXf, width: subW, seed: seed + (dir > 0 ? 13 : 0) }, {
      revealDepth: 0.28,
      pierProj: 0.06,
      jambL: Math.max(0.22, subW * 0.17),
      jambR: Math.max(0.22, subW * 0.17),
      sillY: 0.78,
      headY: H - 0.36,
      splits: 1,
      transomRatio: 0.65
    });
  }
  // Expressed brick mullion pier between the paired windows
  writer.appendLocalBox(settings.wallSlot, xf, [-0.11, 0.72, 0.06], [0.11, H - 0.34, 0.16], C_WARM, ['front', 'left', 'right']);
});

registerModule('projecting-balcony-bay', (ctx) => {
  const { writer, xf, width: W, height: H } = ctx;
  // Full-height recessed French door behind balcony
  buildRecessedApertureBay(ctx, {
    revealDepth: 0.36,
    pierProj: 0.08,
    jambL: Math.max(0.36, W * 0.16),
    jambR: Math.max(0.36, W * 0.16),
    sillY: 0.16,
    headY: H - 0.34,
    splits: 2,
    transomRatio: 0.74,
    hasSill: false
  });
  // Cantilevered precast balcony deck + soffit + dark balustrade + glass/picket guard
  const bW = W * 0.43;
  const bD = 1.18;
  writer.appendLocalBox('concrete', xf, [-bW, 0.0, -0.05], [bW, 0.18, bD], C_WARM);
  // Top handrail & corner posts
  const railH = 1.08;
  writer.appendLocalBox('metal-dark', xf, [-bW, railH, bD - 0.07], [bW, railH + 0.06, bD], C_DARK);
  writer.appendLocalBox('metal-dark', xf, [-bW, 0.18, -0.02], [-bW + 0.06, railH, bD], C_DARK, ['left', 'right', 'top']);
  writer.appendLocalBox('metal-dark', xf, [bW - 0.06, 0.18, -0.02], [bW, railH, bD], C_DARK, ['left', 'right', 'top']);
  if (ctx.settings.detailLevel === 'mid') {
    writer.appendLocalBox('glass-dark', xf, [-bW + 0.06, 0.18, bD - 0.05], [bW - 0.06, railH, bD - 0.015], C_DARK, ['front']);
  } else {
    const pickets = Math.max(5, Math.round((bW * 2) / 0.28));
    for (let p = 0; p <= pickets; p++) {
      const px = -bW + 0.05 + (p / pickets) * (bW * 2 - 0.10);
      writer.appendLocalBox('metal-dark', xf, [px - 0.018, 0.18, bD - 0.05], [px + 0.018, railH, bD - 0.015], C_DARK, ['front', 'left', 'right']);
    }
  }
});

registerModule('recessed-core-slot-bay', (ctx) => {
  buildRecessedApertureBay(ctx, {
    revealDepth: 0.44,
    pierProj: 0.10,
    jambL: ctx.width * 0.30,
    jambR: ctx.width * 0.30,
    sillY: 0.35,
    headY: ctx.height - 0.25,
    splits: 1,
    transomRatio: 0.5,
    hasSill: false,
    noNightGlow: false
  });
});

registerModule('panel-casement-bay', (ctx) => {
  buildRecessedApertureBay(ctx, {
    wallSlot: 'panel-grey',
    trimSlot: 'metal-bright',
    revealDepth: 0.24,
    pierProj: 0.05,
    jambL: ctx.width * 0.18,
    jambR: ctx.width * 0.18,
    sillY: 0.74,
    headY: ctx.height - 0.34,
    splits: 2,
    transomRatio: 0.64
  });
});

registerModule('panel-slit-pair-bay', (ctx) => {
  buildRecessedApertureBay(ctx, {
    wallSlot: 'panel-grey',
    trimSlot: 'metal-dark',
    revealDepth: 0.26,
    pierProj: 0.05,
    jambL: ctx.width * 0.31,
    jambR: ctx.width * 0.31,
    sillY: 0.52,
    headY: ctx.height - 0.30,
    splits: 1,
    transomRatio: 0.55
  });
});

// Financial district curtain-wall podium & shaft bays (Canary Wharf estate)
registerModule('curtain-wall-podium-bay', (ctx) => {
  const { writer, xf, width: W, height: H, settings } = ctx;
  const colSlot = settings.podiumSlot || 'granite';
  const trimSlot = settings.trimSlot || 'metal-bright';
  const frameSlot = settings.frameSlot || 'metal-dark';
  const colW = Math.max(0.32, Math.min(0.46, W * 0.11));
  const recess = 1.65;
  // Flanking stone/steel structural columns rising to the podium entablature
  writer.appendLocalBox(colSlot, xf, [-W * 0.5, 0, -recess], [-W * 0.5 + colW, H, 0.18], C_WHITE);
  writer.appendLocalBox(colSlot, xf, [W * 0.5 - colW, 0, -recess], [W * 0.5, H, 0.18], C_WHITE);
  // Deep podium fascia entablature & soffit above the colonnade
  writer.appendLocalBox(colSlot, xf, [-W * 0.5, H - 0.72, -recess], [W * 0.5, H, 0.22], C_WARM);
  writer.appendLocalBox(trimSlot, xf, [-W * 0.5, H - 0.76, 0.14], [W * 0.5, H - 0.66, 0.28], C_WHITE);
  // Recessed lobby floor slab + warm interior wall backdrop behind glazing
  writer.appendLocalBox('granite', xf, [-W * 0.5, 0, -recess - 0.12], [W * 0.5, 0.08, 0.14], C_WARM, ['top']);
  writer.appendLocalBox('window-warm', xf, [-W * 0.5 + colW, 0.12, -recess - 0.06], [W * 0.5 - colW, H - 0.80, -recess + 0.02], C_WARM, ['front']);
  // Recessed curtain-wall glazing + slim projecting aluminium mullions & transom
  const gx0 = -W * 0.5 + colW, gx1 = W * 0.5 - colW;
  writer.appendLocalBox('glass-dark', xf, [gx0, 0.10, -recess + 0.18], [gx1, H - 0.76, -recess + 0.26], C_WHITE, ['front']);
  writer.appendLocalBox(frameSlot, xf, [gx0, H * 0.52, -recess + 0.22], [gx1, H * 0.52 + 0.10, -recess + 0.34], C_DARK);
  const splits = Math.max(2, Math.round((gx1 - gx0) / 1.45));
  for (let i = 1; i < splits; i++) {
    const mx = gx0 + (i / splits) * (gx1 - gx0);
    writer.appendLocalBox(trimSlot, xf, [mx - 0.035, 0.10, -recess + 0.22], [mx + 0.035, H - 0.76, -recess + 0.36], C_WHITE);
  }
});

registerModule('curtain-wall-bay', (ctx) => {
  const { writer, xf, width: W, height: H, settings } = ctx;
  const trimSlot = settings.trimSlot || 'metal-bright';
  const spandrelSlot = settings.wallSlot || 'panel-grey';
  buildRecessedApertureBay(ctx, {
    wallSlot: spandrelSlot,
    spandrelSlot,
    trimSlot,
    frameSlot: settings.frameSlot || 'metal-dark',
    revealDepth: 0.28,
    pierProj: 0.09,
    jambL: 0.14,
    jambR: 0.14,
    sillY: 0.92,
    headY: H - 0.16,
    splits: 2,
    transomRatio: 0.72,
    recessedSpandrel: true,
    hasLintelCourse: false
  });
  // Projecting anodized vertical aluminium cap fin at bay joints
  writer.appendLocalBox(trimSlot, xf, [-W * 0.5, 0, 0.06], [-W * 0.5 + 0.08, H, 0.24], C_WHITE, ['front', 'left', 'right']);
  writer.appendLocalBox(trimSlot, xf, [W * 0.5 - 0.08, 0, 0.06], [W * 0.5, H, 0.24], C_WHITE, ['front', 'left', 'right']);
});

// Modernist civic / university curtain-wall bay (University of Westminster Marylebone Campus)
registerModule('curtain-fin-bay', (ctx) => {
  buildRecessedApertureBay(ctx, {
    wallSlot: ctx.settings.wallSlot || 'concrete',
    spandrelSlot: ctx.settings.spandrelSlot || ctx.settings.wallSlot || 'concrete',
    trimSlot: ctx.settings.trimSlot || 'concrete',
    frameSlot: ctx.settings.frameSlot || 'metal-dark',
    revealDepth: 0.32,
    pierProj: 0.10,
    jambL: 0.24,
    jambR: 0.24,
    sillY: 0.84,
    headY: ctx.height - 0.24,
    splits: 3,
    transomRatio: 0.68,
    recessedSpandrel: true,
    hasLintelCourse: false
  });
});

// Cream-render apartment bay with navy frames, panel spandrels and deep reveals.
registerModule('wembley-modern-window-bay', (ctx) => {
  const { settings, width: W, height: H } = ctx;
  const jamb = Math.max(0.30, W * 0.14);
  buildRecessedApertureBay(ctx, {
    wallSlot: settings.wallSlot || 'render-ivory',
    spandrelSlot: settings.secondaryWallSlot || 'panel-grey',
    trimSlot: settings.trimSlot || 'render-ivory',
    frameSlot: settings.frameSlot || 'metal-dark',
    frameTint: [0.07, 0.11, 0.19],
    revealDepth: 0.42,
    pierProj: 0.12,
    jambL: jamb,
    jambR: jamb,
    sillY: 0.78,
    headY: H - 0.28,
    splits: 2,
    transomRatio: 0.62,
    recessedSpandrel: true,
    hasLintelCourse: false
  });
});

// Classical & Edwardian modules (Baker Street Station, Chiltern Court, Marylebone Terraces)
registerModule('classical-stone-window-bay', (ctx) => {
  const { writer, xf, width: W, height: H } = ctx;
  const jamb = Math.max(0.46, W * 0.21);
  buildRecessedApertureBay(ctx, {
    wallSlot: 'stone',
    trimSlot: 'stone',
    revealDepth: 0.34,
    pierProj: 0.08,
    jambL: jamb,
    jambR: jamb,
    sillY: 0.78,
    headY: H - 0.56,
    splits: 2,
    transomRatio: 0.58
  });
  // Classical moulded architrave hood & pediment cap over window
  const hoodX = W * 0.5 - jamb + 0.12;
  writer.appendLocalBox('stone', xf, [-hoodX, H - 0.56, 0.06], [hoodX, H - 0.36, 0.24], C_WARM);
});

registerModule('edwardian-sash-bay', (ctx) => {
  const { writer, xf, width: W, height: H, settings } = ctx;
  const jamb = Math.max(0.40, W * 0.19);
  buildRecessedApertureBay(ctx, {
    wallSlot: settings.wallSlot || 'brick-buff',
    trimSlot: 'stone',
    frameSlot: 'render-ivory',
    revealDepth: 0.28,
    pierProj: 0.06,
    jambL: jamb,
    jambR: jamb,
    sillY: 0.76,
    headY: H - 0.44,
    splits: 2,
    transomRatio: 0.52
  });
  // Stone keystone centered in brick flat-arch lintel
  writer.appendLocalBox('stone', xf, [-0.14, H - 0.46, 0.04], [0.14, H - 0.14, 0.15], C_WARM);
  void W;
});

registerModule('edwardian-juliette-bay', (ctx) => {
  const { writer, xf, width: W, height: H, settings } = ctx;
  const jamb = Math.max(0.38, W * 0.18);
  buildRecessedApertureBay(ctx, {
    wallSlot: settings.wallSlot || 'brick-buff',
    trimSlot: 'stone',
    frameSlot: 'render-ivory',
    revealDepth: 0.32,
    pierProj: 0.06,
    jambL: jamb,
    jambR: jamb,
    sillY: 0.28,
    headY: H - 0.42,
    splits: 2,
    transomRatio: 0.62
  });
  // Projecting stone balcony corbel sill + wrought-iron Juliette railing
  const bx = W * 0.5 - jamb + 0.08;
  writer.appendLocalBox('stone', xf, [-bx, 0.12, -0.04], [bx, 0.28, 0.32], C_WARM);
  writer.appendLocalBox('metal-dark', xf, [-bx + 0.04, 1.04, 0.24], [bx - 0.04, 1.09, 0.30], C_DARK);
  const bars = 7;
  for (let b = 0; b <= bars; b++) {
    const px = -bx + 0.06 + (b / bars) * (bx * 2 - 0.12);
    writer.appendLocalBox('metal-dark', xf, [px - 0.018, 0.28, 0.25], [px + 0.018, 1.04, 0.29], C_DARK, ['front', 'left', 'right']);
  }
});

registerModule('terrace-sash-bay', (ctx) => {
  buildRecessedApertureBay(ctx, {
    wallSlot: ctx.settings.wallSlot || 'brick-red',
    trimSlot: 'stone',
    frameSlot: 'render-ivory',
    revealDepth: 0.24,
    pierProj: 0.04,
    jambL: Math.max(0.42, ctx.width * 0.22),
    jambR: Math.max(0.42, ctx.width * 0.22),
    sillY: 0.80,
    headY: ctx.height - 0.44,
    splits: 1,
    transomRatio: 0.50
  });
});

// Crown modules
registerModule('penthouse-clerestory-bay', (ctx) => {
  buildRecessedApertureBay(ctx, {
    wallSlot: 'metal-dark',
    trimSlot: 'metal',
    frameSlot: 'metal-dark',
    revealDepth: 0.24,
    pierProj: 0.06,
    jambL: 0.26,
    jambR: 0.26,
    sillY: 0.48,
    headY: ctx.height - 0.36,
    splits: 2,
    transomRatio: 0.65,
    hasLintelCourse: false
  });
});

registerModule('mansard-attic-bay', (ctx) => {
  const { writer, xf, width: W, height: H } = ctx;
  // Sloped dark slate/zinc mansard backing + projecting stone-framed dormer window
  writer.appendLocalBox('metal-dark', xf, [-W * 0.5, 0, -0.32], [W * 0.5, H, -0.06], C_DARK, ['front']);
  const dW = Math.min(W * 0.64, 1.9);
  buildRecessedApertureBay({ ...ctx, width: dW }, {
    wallSlot: 'stone',
    trimSlot: 'stone',
    frameSlot: 'render-ivory',
    revealDepth: 0.22,
    pierProj: 0.16,
    jambL: 0.22,
    jambR: 0.22,
    sillY: 0.36,
    headY: H - 0.42,
    splits: 2,
    transomRatio: 0.55
  });
});

registerModule('balustrade-parapet-bay', (ctx) => {
  const { writer, xf, width: W, height: H } = ctx;
  const topY = Math.min(H, 1.35);
  writer.appendLocalBox('stone', xf, [-W * 0.5, 0, -0.18], [W * 0.5, 0.26, 0.14], C_WARM, ['front', 'top', 'back']);
  writer.appendLocalBox('stone', xf, [-W * 0.5, topY - 0.22, -0.20], [W * 0.5, topY, 0.18], C_WARM, ['front', 'top', 'bottom', 'back']);
  writer.appendLocalBox('stone', xf, [-W * 0.5, 0.26, -0.18], [-W * 0.5 + 0.26, topY - 0.22, 0.14], C_WHITE, ['front', 'right', 'back']);
  writer.appendLocalBox('stone', xf, [W * 0.5 - 0.26, 0.26, -0.18], [W * 0.5, topY - 0.22, 0.14], C_WHITE, ['front', 'left', 'back']);
  const balusters = Math.max(3, Math.round((W - 0.6) / 0.34));
  const span = W - 0.64;
  for (let i = 0; i < balusters; i++) {
    const bx = -span * 0.5 + (i + 0.5) * (span / balusters);
    writer.appendLocalBox('stone', xf, [bx - 0.065, 0.26, -0.08], [bx + 0.065, topY - 0.22, 0.08], C_WARM);
  }
});

// Vertical & horizontal trim modules
registerModule('expressed-pilaster-fin', (ctx) => {
  const { writer, xf, width: W, height: H, depth: D, settings } = ctx;
  const slot = settings.archetype === 'modernist-civic-campus' ? 'stone'
    : settings.archetype === 'edwardian-mansion' || settings.archetype === 'classical-portland-station' ? 'stone'
      : settings.wallSlot;
  // Projecting from w = 0.08..0.08+D so it sits cleanly proud of jambs (+0.06/+0.08) without coplanarity
  writer.appendLocalBox(slot, xf, [-W * 0.5, 0, 0.085], [W * 0.5, H - 0.36, 0.085 + D], C_WARM, ['front', 'left', 'right', 'top', 'bottom']);
});

registerModule('string-course-band', (ctx) => {
  const { writer, xf, width: W, height: H, depth: D, settings } = ctx;
  const slot = settings.trimSlot || 'stone';
  writer.appendLocalBox(slot, xf, [-W * 0.5, 0, 0.09], [W * 0.5, H, 0.09 + D], C_WARM, ['front', 'top', 'bottom']);
});

registerModule('podium-fascia-cornice', (ctx) => {
  const { writer, xf, width: W, height: H, depth: D, settings } = ctx;
  const slot = settings.trimSlot || 'stone';
  writer.appendLocalBox(slot, xf, [-W * 0.5, 0, 0.09], [W * 0.5, H * 0.45, 0.09 + D * 0.65], C_CAVITY, ['front', 'bottom']);
  writer.appendLocalBox(slot, xf, [-W * 0.5 - 0.06, H * 0.45, 0.09], [W * 0.5 + 0.06, H, 0.09 + D], C_WARM, ['front', 'top', 'bottom', 'left', 'right']);
});

registerModule('classical-dentil-cornice', (ctx) => {
  const { writer, xf, width: W, height: H, depth: D } = ctx;
  // Stepped architrave bed + rhythmic dentil blocks + overhanging corona drip cornice
  writer.appendLocalBox('stone', xf, [-W * 0.5, 0, 0.09], [W * 0.5, H * 0.34, 0.09 + D * 0.52], C_WARM, ['front', 'bottom']);
  const dentils = Math.max(6, Math.round(W / 0.44));
  const step = W / dentils;
  for (let i = 0; i < dentils; i++) {
    const dx0 = -W * 0.5 + i * step + step * 0.2;
    const dx1 = -W * 0.5 + (i + 1) * step - step * 0.2;
    writer.appendLocalBox('stone', xf, [dx0, H * 0.34, 0.09 + D * 0.45], [dx1, H * 0.60, 0.09 + D * 0.78], C_CAVITY, ['front', 'left', 'right', 'bottom']);
  }
  writer.appendLocalBox('stone', xf, [-W * 0.5 - 0.08, H * 0.60, 0.09], [W * 0.5 + 0.08, H, 0.09 + D * 1.15], C_WARM, ['front', 'top', 'bottom', 'left', 'right']);
});

registerModule('parapet-coping-band', (ctx) => {
  const { writer, xf, width: W, height: H, depth: D, settings } = ctx;
  const slot = settings.trimSlot || 'stone';
  writer.appendLocalBox(slot, xf, [-W * 0.5 - 0.04, 0, -0.22], [W * 0.5 + 0.04, H, 0.09 + D * 0.65], C_WARM, ['front', 'top', 'bottom', 'left', 'right', 'back']);
});

// Roof equipment modules
registerModule('roof-plant-enclosure', (ctx) => {
  const { writer, xf, width: W, height: H, depth: D } = ctx;
  writer.appendLocalBox('metal', xf, [-W * 0.5, 0, -D * 0.5], [W * 0.5, H, D * 0.5], C_CAVITY, ['front', 'back', 'left', 'right', 'top']);
  for (let y = 0.45; y < H - 0.35; y += 0.38) {
    writer.appendLocalBox('metal-dark', xf, [-W * 0.46, y, D * 0.5], [W * 0.46, y + 0.10, D * 0.5 + 0.06], C_DARK, ['front', 'top', 'bottom']);
    writer.appendLocalBox('metal-dark', xf, [-W * 0.46, y, -D * 0.5 - 0.06], [W * 0.46, y + 0.10, -D * 0.5], C_DARK, ['back', 'top', 'bottom']);
  }
});

registerModule('hvac-louvre-cluster', (ctx) => {
  const { writer, xf, width: W, height: H, depth: D } = ctx;
  writer.appendLocalBox('metal-dark', xf, [-W * 0.5, 0, -D * 0.5], [-0.15, H, D * 0.4], C_DARK, ['front', 'back', 'left', 'right', 'top']);
  writer.appendLocalBox('metal', xf, [0.15, 0, -D * 0.4], [W * 0.5, H * 0.78, D * 0.5], C_CAVITY, ['front', 'back', 'left', 'right', 'top']);
});

// ------------------------------------------------ 8. Structural Closure & Assertions
function appendStructuralClosure(writer, settings, tiers) {
  const tierXf = makeTierWorldTransform(settings);
  for (const tier of tiers) {
    const x0 = tier.x - tier.width * 0.5;
    const x1 = tier.x + tier.width * 0.5;
    const z0 = tier.z - tier.depth * 0.5;
    const z1 = tier.z + tier.depth * 0.5;

    if (tier.role === 'foundation') {
      writer.appendLocalBox('granite', tierXf, [x0, tier.y0, z0], [x1, tier.y0 + tier.height, z1], C_CAVITY, ['front', 'back', 'left', 'right']);
      continue;
    }

    // Upward roof / setback terrace deck (inset slightly below parapet coping so no coplanarity)
    const deckTop = tier.y0 + tier.height - 0.06;
    const deckBot = Math.max(tier.y0 + 0.05, deckTop - 0.18);
    writer.appendLocalBox('concrete', tierXf, [x0 + 0.12, deckBot, z0 + 0.12], [x1 - 0.12, deckTop, z1 - 0.12], C_CAVITY, ['top']);

    // Downward soffit when a tier overhangs below or starts elevated
    if (tier.y0 > 0.05) {
      writer.appendLocalBox(settings.trimSlot || 'stone', tierXf, [x0 + 0.08, tier.y0, z0 + 0.08], [x1 - 0.08, tier.y0 + 0.14, z1 - 0.08], C_CAVITY, ['bottom']);
    }
  }
}

export function assertPlanInvariants(plan) {
  const missingModuleIds = [];
  const duplicateSurfaceOwners = [];
  const seenKeys = new Set();

  for (const p of plan.placements) {
    if (!MODULE_REGISTRY.has(p.id)) {
      if (!missingModuleIds.includes(p.id)) missingModuleIds.push(p.id);
    }
    const key = `${p.tierName}:${p.side}:${p.edgeId}:${p.id}:${p.center.toFixed(2)}:${p.y.toFixed(2)}:${p.width.toFixed(2)}`;
    if (seenKeys.has(key)) duplicateSurfaceOwners.push(key);
    seenKeys.add(key);
  }

  plan.diagnostics = {
    missingModuleIds,
    duplicateSurfaceOwners
  };

  if (missingModuleIds.length > 0) {
    throw new Error(`Procedural architecture missing registered module builders: ${missingModuleIds.join(', ')}`);
  }
  if (duplicateSurfaceOwners.length > 0) {
    throw new Error(`Procedural architecture duplicate surface ownership: ${duplicateSurfaceOwners.slice(0, 5).join(', ')}`);
  }
}

export function createArchitecturePlan(rawSettings) {
  const settings = { ...DEFAULT_BUILDING_SETTINGS, ...rawSettings };
  const tiers = createMassTiers(settings);
  const placements = createKitPlacements(settings, tiers);
  const plan = {
    settings,
    bayWidth: settings.bayWidth,
    floorHeight: settings.floorHeight,
    tiers,
    placements,
    diagnostics: { missingModuleIds: [], duplicateSurfaceOwners: [] }
  };
  assertPlanInvariants(plan);
  return plan;
}

export function compileArchitecturePlan(plan, sharedWriter = null) {
  const writer = sharedWriter || new KitMeshWriter();
  const tierMap = new Map(plan.tiers.map((t) => [t.name, t]));
  appendStructuralClosure(writer, plan.settings, plan.tiers);

  const moduleUsage = {};
  for (const p of plan.placements) {
    moduleUsage[p.id] = (moduleUsage[p.id] || 0) + 1;
    const tier = tierMap.get(p.tierName);
    if (!tier) continue;
    const builder = MODULE_REGISTRY.get(p.id);
    const xf = p.side === 'roof'
      ? makeRoofTransform(plan.settings, p.center, p.y, p.roofZ ?? 0)
      : makeFacadeTransform(plan.settings, tier, p.side, p.center, p.y);
    builder({
      writer,
      xf,
      settings: plan.settings,
      tierRole: tier.role,
      placement: p,
      width: p.width,
      height: p.height,
      depth: p.depth,
      seed: p.seed ?? plan.settings.seed
    });
  }

  return {
    writer,
    plan,
    moduleCount: plan.placements.length,
    moduleUsage,
    triangleCount: sharedWriter ? null : writer.triangleCount()
  };
}

// Material resolver preserving Poly Haven POM relief shaders + vertex color modulation
export function resolveSlotMaterial(S, slot) {
  // Only the compiled kit writes room-atlas UVs. Keep bespoke lobby glass
  // and strip lights (which supply a smaller material map) untouched.
  if (S['room-' + slot]) return S['room-' + slot];
  const base = S[slot] || S.paint;
  if (slot === 'window-warm' || slot === 'window-cool') {
    // Do NOT clone evening window materials because way.js mutates S['window-warm'] / S['window-cool'] directly!
    return base;
  }
  let mat = TINTED_MATERIALS.get(base);
  if (!mat) {
    mat = base.clone();
    mat.vertexColors = true;
    if (PHOTO_SLOTS.has(slot)) {
      base.userData.bindRelief?.(mat);
    }
    TINTED_MATERIALS.set(base, mat);
  }
  return mat;
}

export function emitCompiledArchitecture(parent, S, writer) {
  const geometries = writer.toGeometries();
  const meshes = [];
  const noCastSlots = new Set(['glass', 'glass-dark', 'window-warm', 'window-cool']);
  for (const slot of MATERIAL_SLOTS) {
    const geo = geometries[slot];
    if (!geo) continue;
    const mat = resolveSlotMaterial(S, slot);
    const mesh = new THREE.Mesh(geo, mat);
    mesh.name = `arch:${slot}`;
    mesh.castShadow = !noCastSlots.has(slot);
    mesh.receiveShadow = !slot.startsWith('window-');
    parent.add(mesh);
    meshes.push(mesh);
  }
  return meshes;
}

// Keep the actual stepped mass and footprint at every distance. Far façades
// share a vertex-colour draw and need neither parallax nor individual reveals.
export function districtImpostor(plan, surfaces, level, material) {
  const {settings,tiers}=plan, writer=new KitMeshWriter();
  const xf=makeTierWorldTransform(settings);
  const slot='concrete';
  for(const t of tiers){
    const base=surfaces[t.role==='podium'?settings.podiumSlot:settings.wallSlot];
    const rgb=(base?.color||new THREE.Color(0x998f89)).clone().multiplyScalar(base?.map?.isTexture?.48:.93).toArray();
    const x=t.width/2,z=t.depth/2,h=t.height;
    writer.appendLocalBox(slot,xf,[t.x-x,t.y0,t.z-z],[t.x+x,t.y0+h,t.z+z],rgb);
    if(level===3)continue;
    for(const edge of t.facadeEdges){
      const face=makeFacadeTransform(settings,t,edge.side,edge.center,t.y0);
      const bays=Math.max(1,Math.round(edge.length/settings.bayWidth));
      const n=level===1?bays:1;
      const w=edge.length/n;
      for(let j=0;j<t.floors;j++){
        const y=j*t.floorHeight;
        for(let i=0;i<n;i++){
          const u=-edge.length/2+i*w;
          writer.appendLocalBox(slot,face,[u+w*.16,y+t.floorHeight*.24,.01],
            [u+w*.84,y+t.floorHeight*.85,.12],(i+3*j)%7?[.085,.125,.17]:[.22,.245,.26],['front']);
        }
        // Keep individual occupied rooms at street distances. Never let a
        // whole low-detail ribbon window become a single glowing strip.
        if(!surfaces['room-window-warm'])continue;
        const pitch=edge.length/bays;
        const floorSeed=settings.seed+Math.round(t.y0+y)*137+Math.round(edge.center*31)+edge.side.charCodeAt(0);
        for(let i=0;i<bays;i++){
          const seed=Math.imul(floorSeed+i,0x45d9f3b);
          if(((seed^(seed>>>16))>>>0)%10>=4)continue;
          const u=-edge.length/2+i*pitch, l=u+.18*pitch, r=u+.82*pitch;
          const low=y+t.floorHeight*.26, high=y+t.floorHeight*.83;
          writer.appendQuad('window-warm',[[l,low,.145],[r,low,.145],[r,high,.145],[l,high,.145]].map(face),
            C_WHITE,roomUV(seed,/office|commercial|theatre/.test(settings.archetype)));
        }
      }
    }
  }
  const geo=writer.toGeometries();
  const shell=new THREE.Mesh(geo[slot],material);
  if(geo['window-warm']){
    const panes=new THREE.Mesh(geo['window-warm'],surfaces['room-window-warm']);
    panes.name='Evening rooms';
    shell.add(panes);
  }
  return shell;
}
