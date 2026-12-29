// Baker Street set-pieces that the street block was missing, built from the
// Wembley Park / Baker Street research baseline (docs/world-audit.md):
//   · the 221B Sherlock Holmes frontage on the north arm of Baker Street
//   · Madame Tussauds facing 35 Marylebone Road across the crossing
//   · the Holmes statue on the pavement outside the station
//   · 55 Baker Street closing the view south down Baker Street
//   · a background mansion terrace so that view does not end in empty apron
// All geometry, lettering and surfacing here is original; the references are
// consulted as photographs, never redistributed as textures.

import * as THREE from 'three';
import { isMetricSurface, metricBoxes } from './surfaceBoxes.js';
import { STYLE_FAMILIES, PALETTE } from './palette.js';

const GEORGIAN = STYLE_FAMILIES.maryleboneGeorgian;
const PORTLAND = STYLE_FAMILIES.portlandStone;
const FACETED = STYLE_FAMILIES.facetedOffice2000s;

// The Baker Street staged block runs x -70..140, s 2480..2690. South of the
// playable edge (s 2690) these set-pieces continue the vista without adding
// walkable ground, so no collision or route logic changes with them.

function makeCanvas(width, height, draw) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  draw(canvas.getContext('2d'), width, height);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

function fitText(g, text, x, y, maxW, size, color, weight = 800, family = 'Arial') {
  let sz = size;
  g.fillStyle = color;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.font = `${weight} ${sz}px ${family}`;
  while (g.measureText(text).width > maxW && sz > 8) {
    sz -= 1;
    g.font = `${weight} ${sz}px ${family}`;
  }
  g.fillText(text, x, y);
}

/// 55 Baker Street's wrap: silver metal bands alternating with graphite glazing
/// over a diagonal mullion grid. Drawn once into a canvas, then repeated across
/// each face so the crystalline read costs one material instead of a lattice of
/// several hundred thin boxes.
function facetedWrapTexture() {
  const texture = makeCanvas(512, 512, (g, w, h) => {
    g.fillStyle = '#2a2f35';
    g.fillRect(0, 0, w, h);
    const sheen = g.createLinearGradient(0, 0, w, h);
    sheen.addColorStop(0, 'rgba(150,175,192,0.34)');
    sheen.addColorStop(0.42, 'rgba(38,46,54,0.06)');
    sheen.addColorStop(0.78, 'rgba(158,180,196,0.22)');
    sheen.addColorStop(1, 'rgba(30,36,42,0.1)');
    g.fillStyle = sheen;
    g.fillRect(0, 0, w, h);
    for (let x = 0; x < w; x += 128) {
      g.fillStyle = '#b8bcc0';
      g.fillRect(x, 0, 40, h);
      g.fillStyle = 'rgba(255,255,255,0.34)';
      g.fillRect(x + 3, 0, 5, h);
      g.fillStyle = 'rgba(18,22,26,0.34)';
      g.fillRect(x + 35, 0, 5, h);
    }
    g.strokeStyle = 'rgba(198,203,208,0.6)';
    g.lineWidth = 4;
    for (let k = -h; k < w + h; k += 128) {
      g.beginPath();
      g.moveTo(k, 0);
      g.lineTo(k + h, h);
      g.stroke();
      g.beginPath();
      g.moveTo(k, h);
      g.lineTo(k + h, 0);
      g.stroke();
    }
    g.strokeStyle = 'rgba(16,19,23,0.72)';
    g.lineWidth = 6;
    for (let y = 0; y <= h; y += h / 6) {
      g.beginPath();
      g.moveTo(0, y);
      g.lineTo(w, y);
      g.stroke();
    }
  });
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  // Roughly one silver band every three metres across the face.
  texture.repeat.set(3.4, 1);
  return texture;
}

export function addBakerLandmarks(scene, S, walls) {
  const group = new THREE.Group();
  group.name = 'bakerStreetLandmarks';

  const blocks = [];
  const obj = new THREE.Object3D();
  const blockColour = new THREE.Color();

  function put(colour, key) {
    obj.updateMatrix();
    blocks.push([obj.matrix.clone(), blockColour.clone().setHex(colour), key]);
  }

  function box(x, y, s, w, h, d, colour = 0xffffff, key = 'paint', solid = false) {
    obj.position.set(x, y, -s);
    obj.scale.set(w, h, d);
    obj.rotation.set(0, 0, 0);
    put(colour, key);
    if (solid) walls.push([x - w / 2 - 0.26, x + w / 2 + 0.26, s - d / 2 - 0.26, s + d / 2 + 0.26]);
  }

  function signPlane(texture, x, y, s, w, h, ry = 0) {
    const mesh = new THREE.Mesh(
      new THREE.PlaneGeometry(w, h),
      new THREE.MeshBasicMaterial({ map: texture })
    );
    mesh.position.set(x, y, -s);
    mesh.rotation.y = ry;
    group.add(mesh);
    return mesh;
  }

  // A Georgian sash bay on a wall whose outward normal runs along x. `outward`
  // is -1 for a west-facing frontage, so every projection is `faceX - offset`.
  function sash(faceX, outward, y, s, w = 1.25, h = 1.9, opts = {}) {
    const at = (v) => faceX + outward * v;
    const frame = opts.frame ?? GEORGIAN.stone;
    const glass = opts.glass ?? 0x6f838f;
    box(at(0.05), y, s, 0.06, h, w, glass, 'glass');
    box(at(0.13), y + h / 2 + 0.09, s, 0.2, 0.18, w + 0.3, frame, 'stone');
    box(at(0.16), y - h / 2 - 0.08, s, 0.26, 0.14, w + 0.34, frame, 'stone');
    for (const side of [-1, 1]) {
      box(at(0.13), y, s + side * (w / 2 + 0.08), 0.18, h + 0.16, 0.16, frame, 'stone');
    }
    // Six-over-six sash bars, a few centimetres proud of the glazing.
    box(at(0.1), y, s, 0.04, 0.045, w, 0xf4f1e9, 'paint-matte');
    box(at(0.1), y, s, 0.04, h, 0.04, 0xf4f1e9, 'paint-matte');
    if (opts.warm) box(at(0.09), y, s, 0.02, h * 0.86, w * 0.9, 0xffffff, 'window-warm');
  }

  // ------------------------------------------------ 1. 221B Baker Street row
  // Three narrow Georgian townhouses fronting the north arm across x = 88, set
  // between the Marylebone Road corner and the station's north block. Numbers
  // rise northwards in reality, so the museum sits at the northern end of the row.
  const row = { face: 88, back: 104, s0: 2482, s1: 2508, unit: 8.6 };
  box(86.2, 0.04, 2517.5, 3.6, 0.05, 71, 0xffffff, 'paving');
  for (let unit = 0; unit < 3; unit++) {
    const s0 = row.s0 + unit * row.unit;
    const s1 = s0 + row.unit;
    const mid = (s0 + s1) / 2;
    const museum = unit === 0;
    box(row.face + 8, 8.2, mid, 16, 16.4, row.unit, 0x7d5744, 'brick-red');
    // Dark painted ground storey, and the stone band that separates it from
    // the brick above.
    box(row.face + 8, 2.1, mid, 16.3, 4.2, row.unit + 0.04, museum ? 0x231b16 : 0x2c231d, 'paint-matte');
    box(row.face + 8, 4.35, mid, 16.36, 0.34, row.unit + 0.08, GEORGIAN.stone, 'stone');
    // Cornice, parapet and chimney stacks behind it.
    box(row.face + 8, 16.5, mid, 16.36, 0.3, row.unit + 0.06, GEORGIAN.stone, 'stone');
    box(row.face + 8, 16.95, mid, 16.2, 0.62, row.unit + 0.02, 0x76503f, 'brick-red');
    box(row.face + 9.4, 17.55, mid - 1.6, 1.5, 1.7, 1.15, 0x6b4a3a, 'brick-red');
    box(row.face + 9.4, 17.55, mid + 2.1, 1.5, 1.7, 1.15, 0x6b4a3a, 'brick-red');
    // Ground-floor shopfront glazing, then the four upper floors.
    box(87.82, 2.5, mid, 0.05, 2.5, row.unit - 2.6, 0x25404d, 'glass-dark');
    if (museum) box(87.775, 2.2, mid + 1.7, 0.01, 1.9, 1.5, 0xffffff, 'window-warm');
    const floors = [
      { y: 5.95, h: 1.95, w: 1.22 },
      { y: 9.35, h: 1.85, w: 1.18 },
      { y: 12.75, h: 1.7, w: 1.14 },
      { y: 15.45, h: 1.25, w: 1.05 }
    ];
    for (const floor of floors) {
      for (const side of [-1, 1]) {
        sash(row.face, -1, floor.y, mid + side * 2.15, floor.w, floor.h, {
          warm: museum && side === 1
        });
      }
    }
    // Ground-floor doorway and its stone step.
    box(87.81, 1.32, mid - (museum ? 2.2 : 0), 0.06, 2.64, 1.35, museum ? 0x120f0d : 0x2b2119, 'paint-matte');
    box(row.face - 0.22, 0.08, mid - (museum ? 2.2 : 0), 0.5, 0.16, 1.8, GEORGIAN.stone, 'stone');
    if (museum) {
      // Black iron railings across the lightwell, stopping at the door steps.
      const railS = (t) => mid - 1.35 + t;
      for (let t = -3.9; t <= 3.9; t += 0.19) {
        if (Math.abs(t - -0.85) < 0.9) continue;
        box(row.face - 0.86, 0.62, railS(t), 0.035, 1.24, 0.035, GEORGIAN.iron, 'metal-dark');
      }
      box(row.face - 0.86, 1.22, mid, 0.05, 0.06, row.unit - 0.6, GEORGIAN.iron, 'metal-dark');
      box(row.face - 0.86, 0.18, mid, 0.05, 0.05, row.unit - 0.6, GEORGIAN.iron, 'metal-dark');
      // Entrance hood, so the door reads as a small projecting porch.
      box(row.face - 0.62, 2.95, mid - 2.2, 1.1, 0.16, 2.15, 0x241d18, 'paint-matte');
      for (const side of [-1, 1]) {
        box(row.face - 1.1, 1.45, mid - 2.2 + side * 1.0, 0.1, 2.9, 0.1, 0x241d18, 'metal-dark');
      }
      // Museum fascia in black with a gilt line, as the frontage carries it.
      const fascia = makeCanvas(1024, 128, (g, w, h) => {
        g.fillStyle = '#161412';
        g.fillRect(0, 0, w, h);
        g.fillStyle = '#b9965c';
        g.fillRect(0, h - 7, w, 7);
        fitText(g, 'SHERLOCK HOLMES MUSEUM', w / 2, h * 0.44, w - 80, 54, '#d9c08a', 700, 'Georgia');
      });
      box(87.8, 3.62, mid - 2.2, 0.1, 0.62, 6.2, 0x161412, 'paint-matte');
      signPlane(fascia, 87.73, 3.62, mid - 2.2, 6.05, 0.56, -Math.PI / 2);
      const plaque = makeCanvas(256, 128, (g, w, h) => {
        g.fillStyle = '#f1ece0';
        g.fillRect(0, 0, w, h);
        g.strokeStyle = '#2a2723';
        g.lineWidth = 5;
        g.strokeRect(6, 6, w - 12, h - 12);
        fitText(g, '221B', w / 2, h * 0.52, w - 30, 62, '#191715', 800, 'Georgia');
      });
      signPlane(plaque, 87.72, 2.98, mid - 2.2, 0.92, 0.46, -Math.PI / 2);
      // The blue lamp that marks a Grade II listed townhouse.
      const lampGlass = new THREE.Mesh(
        new THREE.SphereGeometry(0.15, 28, 20),
        new THREE.MeshStandardMaterial({
          color: 0x27509c,
          emissive: 0x1d4bb0,
          emissiveIntensity: 1.6,
          roughness: 0.25,
          metalness: 0.1
        })
      );
      lampGlass.position.set(row.face - 0.38, 3.15, -(mid + 0.6));
      group.add(lampGlass);
      box(row.face - 0.25, 3.15, mid + 0.6, 0.3, 0.1, 0.1, 0x1b1b1b, 'metal-dark');
    }
  }
  walls.push([row.face, row.back, row.s0, row.s1]);

  // ------------------------------------------------ 2. Madame Tussauds
  // On the north side of Marylebone Road, east of Baker Street, facing the
  // University of Westminster across the crossing. Black-and-gold fascia,
  // glazed portal and the canopy over the pavement.
  const tussauds = { x: 110, s: 2540.4, w: 21 };
  box(tussauds.x, 2.75, 2540.45, tussauds.w, 5.5, 0.22, 0x1c1216, 'paint-matte');
  for (let i = -2; i <= 2; i++) {
    const bx = tussauds.x + i * 3.7;
    box(bx, 2.5, 2540.62, 2.9, 4.3, 0.06, 0x2b333a, 'glass-dark');
    box(bx, 2.3, 2540.585, 2.5, 3.5, 0.01, 0xffffff, 'window-warm');
    for (const side of [-1, 1]) box(bx + side * 1.55, 2.5, 2540.62, 0.16, 4.4, 0.14, 0x0f0f11, 'metal-dark');
    box(bx, 4.72, 2540.62, 3.0, 0.16, 0.14, 0x0f0f11, 'metal-dark');
  }
  // Canopy: a steel frame carrying glass, projecting over the pavement.
  box(tussauds.x, 5.0, 2542.6, tussauds.w + 1.6, 0.16, 4.4, 0x23262b, 'metal-dark');
  box(tussauds.x, 5.11, 2542.6, tussauds.w + 1.2, 0.04, 4.0, 0x8ea4b0, 'glass');
  for (const px of [tussauds.x - 9.4, tussauds.x + 9.4]) {
    box(px, 2.4, 2544.4, 0.16, 4.8, 0.16, 0x23262b, 'metal-dark', true);
  }
  const tussaudsFascia = makeCanvas(1024, 160, (g, w, h) => {
    g.fillStyle = '#0c0b0d';
    g.fillRect(0, 0, w, h);
    g.fillStyle = '#b9965c';
    g.fillRect(0, 12, w, 4);
    g.fillRect(0, h - 16, w, 4);
    fitText(g, 'MADAME TUSSAUDS', w / 2, h * 0.46, w - 70, 62, '#d8b979', 700, 'Georgia');
    fitText(g, 'LONDON  ·  MARYLEBONE ROAD', w / 2, h * 0.8, w - 140, 26, '#c8b08a', 600, 'Georgia');
  });
  box(tussauds.x, 6.5, 2540.45, tussauds.w + 1.2, 1.75, 0.18, 0x0c0b0d, 'paint-matte');
  signPlane(tussaudsFascia, tussauds.x, 6.5, 2540.58, tussauds.w + 0.6, 1.5, Math.PI);
  // Two red banners on the fascia posts.
  const bannerTex = makeCanvas(128, 512, (g, w, h) => {
    g.fillStyle = '#9c1521';
    g.fillRect(0, 0, w, h);
    g.fillStyle = '#e8dcc2';
    g.fillRect(0, 14, w, 6);
    fitText(g, 'WAX', w / 2, h * 0.42, w - 22, 34, '#f3ebda', 900);
    fitText(g, 'MUSEUM', w / 2, h * 0.52, w - 22, 30, '#f3ebda', 900);
  });
  for (const bx of [tussauds.x - 10.6, tussauds.x + 10.6]) {
    signPlane(bannerTex, bx, 3.6, 2540.68, 0.78, 3.2, Math.PI);
  }
  // Ticket window and queue rail on the pavement.
  const boothX = tussauds.x - 6.4;
  box(boothX, 1.12, 2543.1, 1.5, 2.24, 0.5, 0x27342e, 'paint-matte', true);
  box(boothX, 1.59, 2543.36, 1.33, 0.93, 0.045, 0x78959a, 'glass');
  for (const dx of [-0.67, -0.31, 0.31, 0.67]) {
    box(boothX + dx, 1.6, 2543.39, 0.035, 0.94, 0.035, 0xa58451, 'metal-bright');
  }
  for (const dx of [-0.46, 0, 0.46]) {
    box(boothX + dx, 0.55, 2543.36, 0.41, 0.73, 0.045, 0x504537, 'paint-matte');
    box(boothX + dx, 0.55, 2543.39, 0.35, 0.65, 0.034, 0x24352e, 'paint-matte');
  }
  box(boothX, 1.06, 2543.41, 1.54, 0.065, 0.25, 0xac8952, 'metal-bright');
  box(boothX, 1.19, 2543.39, 0.55, 0.085, 0.03, 0x141815, 'metal-dark');
  box(boothX, 2.26, 2543.1, 1.62, 0.08, 0.64, 0x26312b, 'paint-matte');
  const boothSign = makeCanvas(512, 64, (g, w, h) => {
    g.fillStyle = '#26372e'; g.fillRect(0, 0, w, h);
    g.strokeStyle = '#a58955'; g.lineWidth = 3; g.strokeRect(4, 4, w - 8, h - 8);
    fitText(g, 'T I C K E T S', w / 2, h / 2, w - 50, 36, '#dfcca1', 700, 'Georgia');
  });
  signPlane(boothSign, boothX, 2.145, 2543.36, 1.3, 0.165, Math.PI);
  for (let i = 0; i < 6; i++) {
    box(tussauds.x - 3.6 + i * 1.7, 0.5, 2545.2, 0.06, 1.0, 0.06, 0xc4c8cc, 'metal-bright');
  }

  // ------------------------------------------------ 3. 55 Baker Street
  // Beyond the playable edge, closing the view south: the retained 1960s slab
  // in pale stone ribbons at the base, the 2008 silver-and-graphite wrap above
  // it, and the crystalline cap over the old roofline.
  box(78, 0.018, 2727, 12.4, 0.036, 74, 0x6b7075, 'asphalt');
  for (const side of [-1, 1]) {
    box(78 + side * 6.35, 0.045, 2727, 0.3, 0.055, 74, 0xffffff, 'stone');
  }
  box(68.2, 0.032, 2727, 6.6, 0.044, 74, 0xffffff, 'paving');
  box(86.25, 0.032, 2727, 3.5, 0.044, 74, 0xffffff, 'paving');
  box(113, 14, 2727, 50, 28, 42, 0x8f9398, 'stone');
  // Retained slab: pale spandrel bands over dark ribbon glazing.
  for (let y = 0.9; y < 11; y += 3.1) {
    box(87.86, y + 0.75, 2727, 0.34, 1.5, 42, FACETED.retainedStone, 'stone');
    box(87.96, y + 2.1, 2727, 0.08, 1.15, 42, FACETED.retainedRibbon, 'glass-dark');
  }
  box(87.7, 11.1, 2727, 0.7, 0.4, 42.4, FACETED.silver, 'metal-bright');
  // Wrap on the two faces the player can see, drawn from one shared canvas.
  const wrap = facetedWrapTexture();
  const wrapMaterial = new THREE.MeshStandardMaterial({
    map: wrap,
    color: 0xffffff,
    roughness: 0.32,
    metalness: 0.62,
    envMapIntensity: 1.25
  });
  const westFace = new THREE.Mesh(new THREE.PlaneGeometry(42, 17.6), wrapMaterial);
  westFace.position.set(87.8, 20, -2727);
  westFace.rotation.y = -Math.PI / 2;
  group.add(westFace);
  const northFace = new THREE.Mesh(new THREE.PlaneGeometry(50, 17.6), wrapMaterial.clone());
  northFace.material.map = wrap;
  northFace.position.set(113, 20, -2706);
  group.add(northFace);
  // Crystalline roof cap, faceted with flat shading, stepping in twice.
  const capMaterial = new THREE.MeshStandardMaterial({
    color: 0x3d444e,
    roughness: 0.22,
    metalness: 0.78,
    envMapIntensity: 1.4,
    flatShading: true
  });
  const capLower = new THREE.Mesh(new THREE.CylinderGeometry(9, 21, 6.4, 8, 1, false), capMaterial);
  capLower.position.set(113, 31.2, -2727);
  capLower.rotation.y = Math.PI / 8;
  group.add(capLower);
  const capUpper = new THREE.Mesh(new THREE.CylinderGeometry(2.6, 9, 4.2, 8, 1, false), capMaterial);
  capUpper.position.set(113, 36.5, -2727);
  capUpper.rotation.y = Math.PI / 8;
  group.add(capUpper);

  // ------------------------------------------------ 4. Background mansion terrace
  // Red-brick Marylebone mansion block on the west side of the south arm, so
  // 55 Baker Street is read against the street it belongs to rather than sky.
  box(36, 12.5, 2722, 56, 25, 44, 0x74503f, 'brick-red');
  box(36, 1.6, 2722, 56.4, 3.2, 44.4, 0xc7bfae, 'stone');
  box(36, 25.2, 2722, 56.2, 0.7, 44.2, GEORGIAN.stone, 'stone');
  for (let f = 0; f < 5; f++) {
    const y = 4.9 + f * 3.9;
    for (let c = 0; c < 9; c++) {
      const s = 2704 + c * 4.6;
      sash(64, 1, y, s, 1.35, 1.9, { warm: (f + c) % 4 === 0 });
    }
  }
  // The return facing the approach was a blank gable. Projecting red-brick
  // bays and pale sill bands catch the light before the side sashes are visible.
  for (let bay = 0; bay < 7; bay++) {
    const bx = 13.2 + bay * 7.6;
    box(bx, 12.5, 2700, 4.9, 24.7, 1.4, 0x965944, 'brick-red');
    for (let floor = 0; floor < 6; floor++) {
      const y = 2.45 + floor * 3.95;
      box(bx, y - 1.18, 2699.29, 5.1, 0.21, 0.44, GEORGIAN.stone, 'stone');
      for (const dx of [-1.22, 1.22]) {
        box(bx + dx, y, 2699.28, 1.63, 2.18, 0.15, 0xaca99c, 'stone');
        box(bx + dx, y, 2699.18, 1.41, 1.94, 0.075, (floor + bay) % 4 ? 0x47535b : 0x837464, 'glass');
        box(bx + dx, y + 0.19, 2699.13, 1.43, 0.075, 0.055, 0xd7d1bc, 'paint-matte');
      }
    }
  }
  // Sloping slate sides, not a second rectangular storey.
  const roof = new THREE.Mesh(new THREE.CylinderGeometry(1, 1.18, 4.2, 4, 1, false, Math.PI / 4), (S['paint-matte'] || S.paint).clone());
  roof.material.color.setHex(PORTLAND.slate);
  roof.scale.set(33.3, 1, 26.1);
  roof.position.set(36, 27.6, -2722);
  group.add(roof);
  for (const s of [2708, 2721, 2734]) box(36, 30.2, s, 2.2, 2.0, 1.2, 0x6b4a3a, 'brick-red');

  // ------------------------------------------------ 5. Holmes statue
  // On the pavement outside the station's Marylebone Road entrance, on its
  // plinth, cast bronze and facing the road. Lathe and sphere profiles at high
  // tessellation, since no scanned statue mesh is available to the project.
  const statue = { x: 32, s: 2546.6 };
  box(statue.x, 0.08, statue.s, 1.9, 0.16, 1.9, PORTLAND.stone, 'stone', true);
  box(statue.x, 0.75, statue.s, 1.32, 1.42, 1.32, 0xd3cdbf, 'stone');
  box(statue.x, 1.5, statue.s, 1.5, 0.14, 1.5, 0xbdb7a8, 'stone');
  const plaqueTex = makeCanvas(256, 128, (g, w, h) => {
    g.fillStyle = '#2f3a2e';
    g.fillRect(0, 0, w, h);
    g.strokeStyle = '#8d9a72';
    g.lineWidth = 5;
    g.strokeRect(8, 8, w - 16, h - 16);
    fitText(g, 'SHERLOCK HOLMES', w / 2, h * 0.42, w - 26, 27, '#d6cfa4', 700, 'Georgia');
    fitText(g, '1854 — 1891', w / 2, h * 0.72, w - 40, 20, '#bfc39a', 600, 'Georgia');
  });
  signPlane(plaqueTex, statue.x, 0.95, statue.s - 0.69, 0.9, 0.45, Math.PI);

  const bronze = new THREE.MeshStandardMaterial({
    color: PALETTE.bronzeDark,
    roughness: 0.42,
    metalness: 0.68,
    envMapIntensity: 1.15
  });
  const figure = new THREE.Group();
  figure.position.set(statue.x, 1.57, -statue.s);
  figure.rotation.y = Math.PI;
  // Coat: a flared lathe from hem to shoulders.
  const coat = new THREE.Mesh(
    new THREE.LatheGeometry([
      new THREE.Vector2(0.29, 0.0),
      new THREE.Vector2(0.34, 0.1),
      new THREE.Vector2(0.31, 0.55),
      new THREE.Vector2(0.27, 0.98),
      new THREE.Vector2(0.24, 1.16),
      new THREE.Vector2(0.17, 1.24)
    ], 48),
    bronze
  );
  figure.add(coat);
  // Shoulders, neck, head.
  const shoulders = new THREE.Mesh(new THREE.SphereGeometry(0.26, 40, 26), bronze);
  shoulders.scale.set(1.55, 0.78, 0.9);
  shoulders.position.y = 1.25;
  figure.add(shoulders);
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.1, 0.16, 28), bronze);
  neck.position.y = 1.38;
  figure.add(neck);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.135, 40, 30), bronze);
  head.scale.set(0.92, 1.06, 0.97);
  head.position.y = 1.55;
  figure.add(head);
  // Deerstalker cap: crown, brim and the two tied ear flaps.
  const crown = new THREE.Mesh(
    new THREE.SphereGeometry(0.148, 36, 18, 0, Math.PI * 2, 0, Math.PI * 0.55),
    bronze
  );
  crown.position.y = 1.58;
  figure.add(crown);
  const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.17, 0.024, 36), bronze);
  brim.position.y = 1.585;
  figure.add(brim);
  for (const side of [-1, 1]) {
    const flap = new THREE.Mesh(new THREE.SphereGeometry(0.06, 20, 14), bronze);
    flap.scale.set(0.5, 1.25, 0.85);
    flap.position.set(side * 0.13, 1.5, 0);
    figure.add(flap);
  }
  // Arms held down, the right hand carrying the magnifying glass.
  for (const side of [-1, 1]) {
    const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.075, 0.62, 22), bronze);
    arm.position.set(side * 0.245, 0.98, 0);
    arm.rotation.z = side * 0.16;
    figure.add(arm);
    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.072, 24, 16), bronze);
    hand.position.set(side * 0.31, 0.68, 0.02);
    figure.add(hand);
  }
  const lens = new THREE.Mesh(new THREE.TorusGeometry(0.115, 0.019, 14, 40), bronze);
  lens.position.set(0.31, 0.6, 0.13);
  figure.add(lens);
  const glass = new THREE.Mesh(
    new THREE.CircleGeometry(0.105, 32),
    new THREE.MeshStandardMaterial({ color: 0x9fb9c6, transparent: true, opacity: 0.28, roughness: 0.1, metalness: 0.2 })
  );
  glass.position.set(0.31, 0.6, 0.13);
  figure.add(glass);
  // Boots below the coat hem.
  for (const side of [-1, 1]) {
    const boot = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.12, 0.3), bronze);
    boot.position.set(side * 0.1, 0.03, 0.06);
    figure.add(boot);
  }
  group.add(figure);

  // ------------------------------------------------ 6. Marylebone Circus blade
  const circusTex = makeCanvas(512, 160, (g, w, h) => {
    g.fillStyle = '#f6f5f0';
    g.fillRect(0, 0, w, h);
    g.strokeStyle = '#1d242c';
    g.lineWidth = 8;
    g.strokeRect(6, 6, w - 12, h - 12);
    fitText(g, 'MARYLEBONE CIRCUS', w / 2, h * 0.38, w - 44, 42, '#14181d', 900);
    fitText(g, 'BAKER STREET · NW1', w / 2, h * 0.76, w - 52, 28, '#c9261d', 800);
  });
  box(90, 1.68, 2549, 0.11, 3.36, 0.11, 0x232b34, 'metal-dark', true);
  box(90, 2.82, 2549, 2.85, 0.86, 0.12, 0x14263b, 'metal-dark');
  signPlane(circusTex, 90, 2.82, 2549 + 0.07, 2.75, 0.78, Math.PI);
  signPlane(circusTex, 90, 2.82, 2549 - 0.07, 2.75, 0.78, 0);

  // ------------------------------------------------ Batch the boxes
  const unit = new THREE.BoxGeometry(1, 1, 1);
  const grouped = new Map();
  for (const [matrix, colour, key] of blocks) {
    let list = grouped.get(key);
    if (!list) grouped.set(key, (list = []));
    list.push([matrix, colour]);
  }
  for (const [key, entries] of grouped) {
    const material = S[key] || S.paint;
    if (isMetricSurface(key)) {
      const mesh = metricBoxes(unit, material, entries);
      mesh.castShadow = key !== 'paving' && key !== 'asphalt';
      mesh.receiveShadow = true;
      group.add(mesh);
      continue;
    }
    const mesh = new THREE.InstancedMesh(unit, material, entries.length);
    entries.forEach(([matrix, colour], i) => {
      mesh.setMatrixAt(i, matrix);
      mesh.setColorAt(i, colour);
    });
    mesh.instanceMatrix.setUsage(THREE.StaticDrawUsage);
    if (mesh.instanceColor) mesh.instanceColor.setUsage(THREE.StaticDrawUsage);
    mesh.castShadow = key !== 'glass';
    mesh.receiveShadow = true;
    mesh.computeBoundingSphere();
    group.add(mesh);
  }
  unit.dispose();

  // The statue and the signs cast a shadow onto the pavement; the wrap planes
  // and cap do not need to receive one.
  figure.traverse((child) => {
    if (child.isMesh) {
      child.castShadow = true;
      child.receiveShadow = true;
    }
  });

  scene.add(group);
  return { group };
}
