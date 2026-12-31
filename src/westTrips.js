import * as THREE from 'three';
import {createCharacter} from './characters.js';
import {buildBus} from './busModel.js';
import {buildUKCar} from './traffic.js';
import {cinematicBusPose, createCinematicInterior, CINEMATIC_BUS_SHOT_SECONDS} from './cinematicBus.js';
import {InteriorKit, canvasTexture, fitText, drawRoundel} from './interiorKit.js';
import {
  roofShellMesh, glowSheet, foliage, waterSurface,
  roundelSign, wordmark, flightBoard, wayfinding, poster, label
} from './westScenery.js';

// Two west-London sites reached from Wembley Park: the Metropolitan station,
// park and University of Westminster Harrow Campus at Northwick Park, and
// Heathrow Terminal 5. Both are built from the project's own material library
// through the interior kit, so brick courses, paving joints, terrazzo and
// glazing keep their real scale, and each site still costs a handful of draw
// calls. Interior planning is an estimated reading of published plans, never a
// survey; every room and route says so on the way through.

const names = ['Northwick Park', 'Heathrow Terminal 5'];
const modes = ['Tube', 'Bus', 'Black cab'];
export const westStops = [
  ...names.flatMap((name, area) => ['Walk', ...modes].map((kind, i) => ({
    id: `west-${area}-${i}`, area, mode: i - 1, kind, type: 'west', group: 'WEST LONDON · ' + name,
    name: area && i === 2 ? 'Heathrow Terminal 5 · Bus 482 from Southall Broadway' : name + ' · ' + (i ? kind + ' from Wembley Park' : area ? 'Arrivals & departures' : 'Station, park & Harrow Campus'),
    keywords: area ? 'airport LHR Piccadilly taxi' : 'northwich Westminster university Metropolitan taxi'
  }))),
  {id:'west-cinematic-bus',area:1,mode:1,cinematic:true,kind:'Cinematic bus',type:'west',group:'LONDON · DOUBLE-DECKER',name:'Route 18 upper deck · Marylebone to Euston',keywords:'route 18 double decker bus upper deck cinematic Marylebone Baker Street Regents Park Euston'}
];

const origin = 32000;

const FALLBACK = new Map();
function plain(key, hex) {
  let material = FALLBACK.get(key);
  if (!material) {
    material = new THREE.MeshStandardMaterial({color: hex, roughness: .82, metalness: .04, envMapIntensity: .5});
    FALLBACK.set(key, material);
  }
  return material;
}

// ------------------------------------------------------------------ site kit
// Wraps the shared interior kit with the handful of conveniences these sites
// need: metred slabs and walls, collision rectangles in the street footprint,
// and a cast of locals that walk their own short beat.
function site(scene) {
  const surfaces = scene.surfaces;
  const materials = surfaces?.materials || {};
  const k = new InteriorKit(surfaces || {materials: {}});
  const people = [];
  let seed = 41;
  const rand = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  const mat = (key, hex) => materials[key] || plain(key, hex);

  const M = {
    brick: mat('brick-red', 0x8d4a3c),
    buff: mat('brick-buff', 0xa4957b),
    grey: mat('brick-grey', 0x7d7f7c),
    stone: mat('stone', 0xb8b2a4),
    granite: mat('granite', 0x4a4c4d),
    concrete: mat('concrete', 0xa9a8a2),
    render: mat('render', 0xd8d5cb),
    ivory: mat('render-ivory', 0xe4e0d3),
    panel: mat('panel-grey', 0x6f7376),
    paving: mat('paving', 0x9a968c),
    ketley: mat('ketley-paving', 0x877f70),
    asphalt: mat('asphalt', 0x36393c),
    timber: mat('timber', 0x9a7449),
    wood: mat('wood-floor', 0x9c7a54),
    carpet: mat('carpet', 0x6b6f6a),
    glass: mat('glass', 0x7d94a0),
    glassDark: mat('glass-dark', 0x35434d),
    metal: mat('metal', 0x9aa0a3),
    dark: mat('metal-dark', 0x3d4245),
    bright: mat('metal-bright', 0xc9ced2),
    paint: mat('paint', 0xffffff),
    matte: mat('paint-matte', 0xf2efe6),
    banding: mat('banding', 0xd9d4c8),
    planting: mat('planting', 0x71804f)
  };

  function block(material, x0, x1, s0, s1, y0, y1) {
    if (!material) return;
    const w = Math.abs(x1 - x0), d = Math.abs(s1 - s0), h = Math.abs(y1 - y0);
    if (w < 1e-4 || d < 1e-4 || h < 1e-4) return;
    k.box(material, (x0 + x1) / 2, (y0 + y1) / 2, (s0 + s1) / 2, w, h, d);
  }
  function slab(material, x0, x1, s0, s1, top = .02, thick = .24) {
    block(material, x0, x1, s0, s1, top - thick, top);
  }
  function wall(x0, x1, s0, s1) {
    k.solid((x0 + x1) / 2, (s0 + s1) / 2, Math.abs(x1 - x0) / 2, Math.abs(s1 - s0) / 2);
  }
  // An open-fronted volume: four sides with door gaps left where the plan
  // needs them, so the player can walk in without a corridor of invisible mass.
  function room({x0, x1, s0, s1, h, floor, front = null, door = null, skin = M.ivory, thickness = .22}) {
    if (floor) slab(floor, x0, x1, s0, s1, .02, .22);
    block(skin, x0, x0 + thickness, s0, s1, 0, h); wall(x0, x0 + thickness, s0, s1);
    block(skin, x1 - thickness, x1, s0, s1, 0, h); wall(x1 - thickness, x1, s0, s1);
    block(skin, x0, x1, s1 - thickness, s1, 0, h); wall(x0, x1, s1 - thickness, s1);
    const face = front || skin;
    if (door) {
      block(face, x0, door[0], s0, s0 + thickness, 0, h); wall(x0, door[0], s0, s0 + thickness);
      block(face, door[1], x1, s0, s0 + thickness, 0, h); wall(door[1], x1, s0, s0 + thickness);
      block(M.dark, door[0], door[1], s0, s0 + thickness, h - .4, h);
    } else {
      block(face, x0, x1, s0, s0 + thickness, 0, h); wall(x0, x1, s0, s0 + thickness);
    }
    // Ceiling with a shallow coffer, so the room reads as enclosed from inside.
    block(M.matte, x0, x1, s0, s1, h, h + .3);
  }
  function ceilingStrips(x0, x1, s0, s1, y, rows = 3) {
    for (let i = 0; i < rows; i++) {
      const s = s0 + (s1 - s0) * (i + .5) / rows;
      k.ibox('glow', 0xfff3d8, (x0 + x1) / 2, y, s, (x1 - x0) * .86, .06, .16);
    }
  }
  function person(role, x, s, line, options = {}) {
    const actor = createCharacter(role, rand);
    actor.group.position.set(x, 0, -s);
    actor.group.rotation.y = Math.PI - (options.yaw ?? Math.PI);
    k.group.add(actor.group);
    people.push({actor, x, s, line, range: options.range ?? 0, patrol: options.patrol ?? null, yaw: options.yaw ?? Math.PI});
    return actor;
  }
  function sign(tex, x, y, s, w, h, ry = 0, options) {
    return k.sign(tex, x, y, s, w, h, ry, options);
  }
  function bench(x, s, ry = 0) {
    const cos = Math.cos(ry), sin = Math.sin(ry);
    for (let i = 0; i < 3; i++) {
      k.box(M.timber, x + sin * (i - 1) * .17, .46, s + cos * (i - 1) * .17, 1.85, .06, .14, ry);
    }
    for (const side of [-1, 1]) {
      const px = x + cos * side * .78, ps = s - sin * side * .78;
      k.ibox('metal', 0x4c5154, px, .23, ps, .08, .46, .5, ry);
    }
    k.solid(x, s, Math.abs(cos) * 1 + Math.abs(sin) * .45, Math.abs(sin) * 1 + Math.abs(cos) * .45);
  }
  function bin(x, s) {
    k.icyl('metal', 0x393f42, x, .48, s, .24, .96);
    k.ibox('satin', 0x1c2226, x, .99, s, .5, .06, .5);
  }
  function lamp(x, s, h = 5.4, y = 0) {
    k.icyl('metal', 0x646a6d, x, y + h / 2, s, .085, h);
    k.ibox('metal', 0x646a6d, x, y + h, s, .34, .22, .34);
    k.ibox('glow', 0xfff1cf, x, y + h - .06, s, .5, .1, .5);
  }
  function railing(x0, x1, s0, s1, h = 1.1, gap = 1.8) {
    const along = (x1 - x0) >= (s1 - s0);
    const a0 = along ? x0 : s0, a1 = along ? x1 : s1;
    for (let a = a0; a <= a1; a += gap) {
      if (along) k.icyl('metal', 0x30383a, a, h / 2, s0, .035, h);
      else k.icyl('metal', 0x30383a, x0, h / 2, a, .035, h);
    }
    if (along) k.ibox('metal', 0x30383a, (x0 + x1) / 2, h, s0, x1 - x0, .06, .06);
    else k.ibox('metal', 0x30383a, x0, h, (s0 + s1) / 2, .06, .06, s1 - s0);
  }
  function roadMark(x0, x1, s, dashed = false, colour = 0xe9e4d8) {
    if (dashed) {
      for (let x = x0; x < x1; x += 4) k.ibox('satin', colour, x + 1, .035, s, 2, .02, .16);
    } else k.ibox('satin', colour, (x0 + x1) / 2, .035, s, x1 - x0, .02, .16);
  }
  function finish(pickups = []) {
    const group = k.flush();
    return {
      group, people, pickups,
      walls: k.obstacles.map(([x0, x1, s0, s1]) => [(x0 + x1) / 2, (s0 + s1) / 2, (x1 - x0) / 2, (s1 - s0) / 2])
    };
  }
  return {k, M, mat, block, slab, wall, room, ceilingStrips, person, sign, bench, bin, lamp, railing, roadMark, rand, finish, group: k.group};
}

// ------------------------------------------------------- Northwick Park site
// The Metropolitan station and its forecourt, the park with its pond and
// woodland edge, and the Harrow Campus teaching wing behind the park.

function northwickPark(scene) {
  const t = site(scene);
  const {k, M} = t;

  // ---- grounds ------------------------------------------------------------
  t.slab(M.asphalt, -58, 58, -22, 22, 0, .3);          // forecourt apron
  t.slab(M.ketley, -58, 58, -8, 22, .07, .12);         // station paving
  t.slab(M.asphalt, -58, 58, -22, -8, .02, .06);       // bus and taxi carriageway
  t.roadMark(-56, 12, -15.4, true);
  t.roadMark(14, 56, -15.4, true);
  for (const s of [-21.4, -8.6]) k.ibox('satin', 0xd8d2c4, 0, .045, s, 116, .03, .18);

  // Kerbs and a granite band at the station threshold.
  for (const s of [-8, 22]) k.box(M.granite, 0, .09, s, 116, .18, .3);
  k.box(M.granite, -39, .09, 20, 1.2, .18, 16);

  // ---- station ---------------------------------------------------------------
  // 1930s Metropolitan ticket hall: London stock brick, a stone band, a
  // projecting canopy and the roundel pylon on the forecourt corner.
  t.room({x0: -39, x1: -21, s0: 2.5, s1: 15.5, h: 6.8, floor: M.ketley,
    front: M.glassDark, skin: M.brick, door: [-33.2, -26.8]});
  k.box(M.stone, -30, 6.95, 9, 18.4, .3, 13.4);
  k.box(M.banding, -30, 3.25, 9, 18.6, .22, 13.6);
  // Glazed screen with bronze mullions on the forecourt side.
  for (let x = -38; x <= -22; x += 2) k.box(M.glassDark, x, 2.4, 2.5, 1.9, 3.4, .18);
  for (let x = -39; x <= -21; x += 2) k.ibox('metal', 0x5b4a34, x, 2.4, 2.44, .14, 3.7, .2);
  k.ibox('metal', 0x5b4a34, -30, 4.26, 2.44, 18, .16, .26);
  k.box(M.dark, -33.2, -26.8, 2.44, 6.6, 2.9, .16);     // door opening
  k.ibox('satin', 0x2a2f31, -30, 2.4, .12, 6.4, .12, .12);
  // Canopy over the doors, on two posts.
  k.box(M.concrete, -30, 3.9, 1.6, 13, .28, 5.4);
  for (const x of [-35.6, -24.4]) k.icyl('metal', 0x4d5355, x, 1.9, 3.6, .12, 3.8);
  k.ibox('glow', 0xfff1cf, -30, 3.82, 1.6, 9, .08, .5);
  t.sign(roundelSign('NORTHWICK PARK'), -30, 3.34, 2.62, 5.2, 2.2);
  // Roundel pylon on the corner, double-sided.
  k.icyl('metal', 0xc8cccd, -21.6, 1.6, 1.8, .12, 3.2);
  t.sign(roundelSign('NORTHWICK PARK'), -21.6, 3.9, 1.68, 3.2, 1.35);
  t.sign(roundelSign('NORTHWICK PARK'), -21.6, 3.9, 1.92, 3.2, 1.35, Math.PI);
  // Platform canopy beyond the hall, entered through the barrier line.
  k.box(M.concrete, -30, 4.6, 12, 17.4, .24, 6.4);
  for (const x of [-37.4, -22.6]) k.icyl('metal', 0x4d5355, x, 2.3, 13.6, .1, 4.6);
  k.ibox('glow', 0xfff1cf, -30, 4.46, 12, 15, .06, 5.6);
  k.ibox('satin', 0xa0141c, -30, .55, 15.2, 16, .9, .2);

  // Ticket machines, barriers, departure board inside the hall.
  for (const x of [-37.4, -35.6, -33.8]) {
    k.ibox('satin', 0x27313a, x, .85, 12.2, .9, 1.5, .55);
    k.ibox('glow', 0x2f7fbf, x, 1.28, 11.93, .6, .5, .02);
  }
  for (const x of [-32, -29.6, -27.2, -24.8]) {
    k.ibox('metal', 0x8f9498, x, .55, 9.4, .09, 1.1, 1.6);
    k.ibox('satin', 0x9f1d20, x, .92, 9.38, .12, .1, .3);
  }
  t.sign(flightBoard([
    ['03:44', 'Baker Street', 'Metropolitan', '#f4c542'],
    ['03:52', 'Uxbridge', 'Metropolitan · Platform 2', '#9fb1c4']
  ], {header: 'METROPOLITAN LINE', bg: '#101a26', ratio: 3.4}), -30, 4.6, 4.2, 8.4, 2.4);

  // ---- bus and taxi stands ---------------------------------------------------
  // The shelter is glazed, steel-framed and lit, with the local route list.
  k.box(M.concrete, -22, .06, 9.5, 14, .16, 3.4);
  for (const x of [-28.6, -15.4]) k.ibox('metal', 0x50565a, x, 1.4, 7.6, .12, 2.8, .12);
  k.box(M.glass, -22, 1.4, 8.9, 13.4, 2.4, .1);
  k.ibox('metal', 0x50565a, -22, 2.86, 9.2, 14.2, .16, 3.6);
  k.ibox('glow', 0xfff1cf, -22, 2.76, 9.2, 11, .06, 1.2);
  t.sign(roundelSign('BUS 182  286', {bg: '#0f1c66', paper: '#f4f2ea'}), -22, 2.1, 8.82, 4.6, 1.9, Math.PI);
  t.bench(-24.4, 9.0, Math.PI / 2);
  k.ibox('satin', 0x1f4d8f, -22, .55, 10.6, 3.4, 1.1, .14);
  k.ibox('satin', 0xf3f0e4, -22, .8, 10.62, 3, .3, .06);
  // Taxi rank: a black cab on the stand and the rank plate.
  const cab = buildUKCar('taxi', 0x121416);
  cab.rotation.y = -Math.PI / 2;
  cab.position.set(20, .04, 17.4);
  k.group.add(cab);
  k.icyl('metal', 0x34393c, 13.4, 1.6, 12, .06, 3.2);
  t.sign(wayfinding('Black cab rank', {bg: '#1d2226', arrow: '↓', mode: 'TAXI', ratio: 5.4}), 13.4, 3.5, 12, 2.4, .8, Math.PI);
  t.lamp(-44, 6); t.lamp(-12, 6); t.lamp(30, 6);
  for (const s of [-2, 12]) t.lamp(46, s, 5.2);

  // ---- park ------------------------------------------------------------------
  t.slab(M.planting, -58, 58, 22, 56, .06, .2);          // mown grass
  t.slab(M.paving, -6.2, 6.2, 22, 56, .1, .12);          // main path
  t.slab(M.paving, -6.2, 34, 34, 38, .1, .12);           // path to the pond
  t.slab(M.paving, -56, -6.2, 38, 41, .1, .12);          // west walk
  for (const s of [22.4, 55.6]) k.box(M.granite, 0, .12, s, 12.8, .2, .3);
  t.railing(-58, -48, 24, 24, 1.1, 1.7);
  // The pond, its stone edge, reeds and a small jetty.
  const pond = waterSurface({cx: 24, cs: 32, width: 26, depth: 15, y: .055});
  k.group.add(pond);
  k.box(M.granite, 24, .04, 32.4, 28, .12, 17);
  k.box(M.granite, 24, .05, 32, 26.4, .1, 15.4);
  for (const [x, s, r] of [[12, 26, 3.2], [36, 40, 2.4], [16, 40, 2.1]]) {
    k.push('matte', 0x5f6a45, 'ball', x, .05, s, r, .12, r);
  }
  for (let i = 0; i < 44; i++) {
    const a = i * 2.39 + .4, r = 6.6 + (i % 5) * .42;
    const x = 24 + Math.cos(a) * (r + 4.4), s = 32 + Math.sin(a) * (r * .8 + 3.4);
    if (Math.abs(x - 24) > 11.4 || Math.abs(s - 32) > 6.4) continue;
    k.icyl('matte', 0x4f6136, x, .34 + (i % 3) * .08, s, .035, .7 + (i % 4) * .2, .12 * Math.cos(a), a, .12);
  }
  k.box(M.timber, 15, .24, 32, 2.6, .12, 4.2);           // jetty
  for (const s of [28.2, 30.4, 32.6, 34.8, 37]) t.bench(-11.4, s, -Math.PI / 2);
  t.bench(32.8, 24.6, Math.PI);
  t.bin(-9.4, 30); t.bin(30.6, 38.4);
  t.lamp(-4, 27, 4.3); t.lamp(6, 43, 4.3); t.lamp(-30, 46, 4.3);
  // Playground corner behind the trees, and the park notice board.
  k.box(M.concrete, -40, .12, 47, 12, .2, 8);
  for (const x of [-35, -31.4]) k.icyl('metal', 0x2b7b6b, x, 1.4, 47.6, .08, 2.8);
  k.ibox('metal', 0x2b7b6b, -33.2, 2.9, 47.6, 4.2, .1, .1);
  k.ibox('satin', 0xd44a2f, -35, .9, 49.4, 1.4, .1, .5);
  t.sign(wordmark('NORTHWICK PARK', {sub: 'London Borough of Harrow · open dawn to dusk', bg: '#1d4b34', ink: '#f3efe3', ratio: 3.2}), -24, 1.9, 45, 3.4, 1.06, Math.PI);
  k.icyl('metal', 0x3d4346, -24, .9, 45.1, .07, 1.8);
  // Trees: the avenue along the path, the woodland edge and the pond bank.
  const trees = [];
  for (let s = 25; s <= 53; s += 4.2) {
    trees.push({x: -9.4, s, height: 8.4 + (s % 3) * .7, tone: 0x4d6b3c});
    trees.push({x: 9.8, s: s + 1.7, height: 7.6 + (s % 4) * .8, tone: 0x3f5f36});
  }
  for (let i = 0; i < 26; i++) {
    const x = -54 + (i % 9) * 3.4 + (i % 3) * 1.1, s = 44 + Math.floor(i / 9) * 3.4 + (i % 5) * .4;
    trees.push({x, s, height: 6.4 + (i % 5) * 1.1, tone: [0x34543a, 0x587a45, 0x2f4b35][i % 3]});
  }
  for (let i = 0; i < 9; i++) trees.push({x: 34 + (i % 3) * 3.2, s: 24 + Math.floor(i / 3) * 4.4 + i * .4, height: 7 + (i % 3) * 1.2});
  k.group.add(foliage(trees));

  // ---- Harrow Campus ---------------------------------------------------------
  // A 1990s conversion of the Kodak works: buff brick wings, stone bands,
  // a full-height glazed hall and sawtooth studio roofs behind.
  t.slab(M.paving, -40, 40, 52, 58, .1, .12);            // campus forecourt
  // Upper storeys bridge the entrance; ground bays flank the glazed doors.
  t.block(M.buff, -34, 34, 56.2, 58.2, 4.6, 10.8);
  t.block(M.buff, -34, -9, 56.2, 58.2, 0, 4.6);
  t.block(M.buff, 9, 34, 56.2, 58.2, 0, 4.6);
  t.block(M.stone, -34, 34, 55.9, 56.2, 4.3, 4.9);
  t.block(M.stone, -34, 34, 55.9, 56.2, 9.0, 9.35);
  k.box(M.stone, 0, .6, 55.7, 68.6, 1.2, .45);            // plinth
  // Entrance screen: glazing either side of the doors, fins between panes.
  t.block(M.glass, -9, -2.4, 56.4, 56.5, 0, 4.5);
  t.block(M.glass, 2.4, 9, 56.4, 56.5, 0, 4.5);
  for (let x = -9; x <= 9; x += 1.4) k.ibox('metal', 0x9ea3a4, x, 2.25, 56.35, .1, 4.5, .2);
  k.ibox('metal', 0x9ea3a4, 0, 4.5, 56.35, 18.4, .2, .3);
  k.ibox('glow', 0xfff4da, 0, 4.38, 56.7, 3.6, .08, 1.6); // entrance downlight
  t.sign(wordmark('UNIVERSITY OF WESTMINSTER', {sub: 'Harrow Campus · Watford Road', bg: '#26181f', ink: '#f3efe6', accent: '#b0782f', ratio: 4.4}), 0, 9.9, 55.86, 15.6, 3.6);
  t.sign(wayfinding('Library & study', {bg: '#3d2540', arrow: '←', mode: '1F', ratio: 5.6}), -18, 2.9, 55.88, 5.6, 1);
  t.sign(wayfinding('Media & production', {bg: '#3d2540', arrow: '→', mode: '1F', ratio: 5.6}), 18, 2.9, 55.88, 5.6, 1);
  t.sign(wayfinding('Park & pond', {bg: '#1d4b34', arrow: '↓', mode: 'PARK', ratio: 5.6}), 0, 1.6, 55.88, 3.4, .7, Math.PI);

  // ---- campus interior -------------------------------------------------------
  const h = 4.35;
  t.room({x0: -34, x1: 34, s0: 58, s1: 90, h, floor: M.wood, front: M.glass, skin: M.ivory, door: [-2.4, 2.4]});
  k.box(M.timber, 0, h, 74, 67, .1, 32);                 // timber-lined ceiling
  for (let x = -33; x <= 33; x += 1.6) k.box(M.buff, x, h - .06, 74, .12, .18, 32);
  t.ceilingStrips(-32, 32, 60, 88, h - .12, 5);
  // Reception and its back wall of lettering.
  t.sign(wordmark('HARROW', {sub: 'Reception · Visitors sign in here', bg: '#26181f', ink: '#f6f1e4', accent: '#b0782f', ratio: 4.2}), 0, 2.6, 70.2, 9, 2.16);
  k.box(M.timber, 0, .86, 72.4, 7.4, .12, 1.1);
  for (let x = -3.4; x <= 3.4; x += 1.7) k.ibox('metal', 0x2d2a28, x, .43, 73.2, .12, .86, .12);
  k.ibox('satin', 0xe8e2d4, 0, 1.2, 72.4, .9, .06, .6);
  t.wall(-3.9, 3.9, 71.9, 72.9);
  // Library: three shelving ranges, reading tables, a quiet bay behind glass.
  const lib = {x0: -32, x1: -8, s0: 62, s1: 84};
  t.wall(lib.x1, lib.x1 + .22, lib.s0, lib.s1);
  k.box(M.glass, lib.x1, 2.2, (lib.s0 + lib.s1) / 2, .12, 4.4, lib.s1 - lib.s0 - 12);
  k.box(M.dark, lib.x1, 1.1, 78.4, .12, 2.2, 4.4);
  for (const s of [66, 70.4, 74.8, 79.2]) {
    for (const side of [-1, 1]) {
      k.box(M.timber, -20 + side * 1.2, 1.05, s, 2.2, 2.1, .7);
      for (let b = 0; b < 4; b++) {
        for (let x = -21.1; x <= -18.9; x += .32) {
          k.ibox('matte', [0x6a3239, 0x2b4b5e, 0x4d5a33, 0xd8cfb4, 0x8c5a2f][(b + Math.round(x)) & 3],
            x, .28 + b * .5, s, .28, .38, .5);
        }
      }
    }
    t.wall(-22.2, -17.8, s - .4, s + .4);
  }
  for (const [x, s] of [[-27, 71], [-13.6, 76], [-27, 80]]) {
    k.box(M.timber, x, .74, s, 2.6, .06, 1.2);
    for (const dx of [-1, 1]) for (const ds of [-.4, .4]) k.ibox('metal', 0x2c2f31, x + dx, .37, s + ds, .06, .74, .06);
    for (const ds of [-.6, .6]) k.ibox('satin', 0x3f4a44, x, .42, s + ds, .46, .06, .42);
  }
  t.sign(wayfinding('QUIET STUDY', {bg: '#3d2540', arrow: '←', mode: '1F', ratio: 5.4}), -13, 2.6, 68, 4.4, .82, Math.PI / 2);
  // Media studio: green screen, camera on a tripod, control desk and lamp grid.
  const med = {x0: 9, x1: 32, s0: 62, s1: 76};
  t.wall(med.x0, med.x0 + .22, med.s0, med.s1);
  k.box(M.glass, med.x0, 2.2, 71, .12, 4.4, 4.4);
  k.ibox('matte', 0x2f6b3f, 26, 2.1, 74.6, 10, 4.2, .12);
  k.ibox('matte', 0x2f6b3f, 26, .09, 74.4, 10, .18, 3.4);
  k.ibox('glow', 0xfff8e4, 26, 4.2, 68, 8, .08, .14);
  for (const x of [12, 17, 22]) k.ibox('glow', 0xfff6dc, x, 4.2, 67, .12, .08, 5.4);
  k.ibox('metal', 0x2a2d2f, 14, .85, 71, .1, 1.7, .1);
  k.ibox('satin', 0x11171a, 14, 1.86, 71, .42, .34, .5);
  k.ibox('metal', 0x2a2d2f, 17, .78, 66.4, .08, 1.56, .08);
  k.box(M.timber, 24, .78, 66, 4.2, .08, 1.2);          // edit desk
  for (const x of [22.6, 25.4]) k.ibox('satin', 0x1d2326, x, 1.1, 66, 1.5, .9, .5);
  t.sign(wayfinding('STUDIO 2', {bg: '#3d2540', arrow: '→', mode: 'LIVE', ratio: 5.4}), 21, 2.9, 62.2, 4, .74, Math.PI);
  // Café and common room at the back, with the crit wall beyond.
  k.box(M.timber, -22, 1.05, 87.4, 16, .1, .8);
  for (const x of [-29, -26, -23, -20, -17]) { k.icyl('metal', 0x2b2e2f, x, .43, 86.2, .04, .86); }
  for (const [x, s] of [[-27, 83], [-21, 84], [-24, 80.4]]) {
    k.icyl('metal', 0x2b2e2f, x, .38, s, .05, .76);
    k.icyl('satin', 0x8d6b4a, x, .78, s, .48, .05);
  }
  t.sign(poster('CRIT', 'Review wall · pin work before 10:00'), 4, 2.2, 88.6, 2.4, 1.5);
  t.sign(poster('HARROW', 'Studios open till 21:00'), 7, 2.2, 88.6, 2.4, 1.5);
  // Upper storeys read from outside: window bands and the sawtooth studio roof.
  for (const x of Array.from({length: 19}, (_, i) => -30 + i * 3.2)) {
    k.box(M.glassDark, x, 6.6, 55.94, 2.2, 1.5, .16);
    k.ibox('metal', 0x8d9294, x, 5.75, 55.9, 2.6, .12, .3);
  }
  for (let i = 0; i < 6; i++) {
    const x = -30 + i * 12;
    k.ibox('satin', 0xb9bcbb, x, 10.6, 78, 12, .18, 26);
    k.box(M.glassDark, x, 12.9, 78, 10, 4.4, 24);
  }
  t.bin(-6, 58.4);
  t.lamp(-14, 55, 4.6); t.lamp(14, 55, 4.6);

  // ---- locals ----------------------------------------------------------------
  t.person('steward', -30, 5.2, 'Station staff · Stand behind the yellow line, please.');
  t.person('tourist', -14.6, 4.2, 'Visitor · Is this the way to Baker Street?', {yaw: -Math.PI / 2});
  t.person('shopper', -22, 11.4, 'Waiting for the 182 into Wembley.');
  t.person('student', 0, 30, 'Student · The pond is past the turn — the campus is beyond.');
  t.person('jogger', 24, 40.6, 'Runner · Two laps of the pond before lectures.', {patrol: {x0: 12, x1: 38, s0: 39, s1: 25}});
  t.person('parent', 18, 40.2, 'Parent · Watch the ducks, stay back from the edge.', {yaw: Math.PI});
  t.person('student', -2, 46, 'Student · We are recording in the right wing today.', {patrol: {x0: -3, x1: 3, s0: 44, s1: 54}});
  t.person('teacher', -1.4, 74, 'Reception · Library left, media studio right.', {yaw: Math.PI});
  t.person('student', -13.4, 72.6, 'Study bay · I am here until my print dries.', {yaw: Math.PI / 2});
  t.person('student', 18, 68, 'Film student · Stand clear of the green screen.');
  t.person('employee', -24, 85, 'Café · Last hot food at four.');

  return t.finish([
    {x: -30, s: 3.6, mode: 0, label: 'Metropolitan line · Baker Street'},
    {x: -22, s: 10.6, mode: 1, label: 'Bus 182 · Wembley Park'},
    {x: 13.6, s: 12, mode: 2, label: 'Black cab rank · Wembley Park'}
  ]);
}


// ---------------------------------------------------------- Heathrow Terminal 5
// The 2008 single-span terminal: a wave roof over one hall, landside
// check-in islands, an arrivals wing with its baggage belts, and the airside
// lounge looking out at a parked long-haul aircraft.

function terminal5(scene) {
  const t = site(scene);
  const {k, M} = t;

  // ---- forecourt and apron -----------------------------------------------
  t.slab(M.asphalt, -64, 64, -26, 22, 0, .3);
  t.slab(M.ketley, -64, 64, -8, 22, .07, .12);
  t.slab(M.asphalt, -64, 64, -26, -8, .02, .06);
  t.roadMark(-62, -6, -16.2, true);
  t.roadMark(6, 62, -16.2, true);
  for (const s of [-25.4, -8.6]) k.ibox('satin', 0xd8d2c4, 0, .045, s, 124, .03, .18);
  for (const s of [-8, 22]) k.box(M.granite, 0, .09, s, 124, .2, .3);

  // ---- the hall shell ------------------------------------------------------
  const roof = roofShellMesh(scene.surfaces, {width: 98, depth: 54, base: 15.2, rise: 3.6, bays: 5, fall: 1.1});
  roof.position.z = -22;
  roof.name = 't5-roof';
  k.group.add(roof);
  // Spine beam on the crown and the clerestory strips each fold carries.
  k.ibox('metal', 0xc4c9cb, 0, 18.7, 49, .7, .5, 54);
  for (let i = -4; i <= 4; i++) {
    if (!i) continue;
    const x = i * 9.8;
    k.box(M.glassDark, x, 15.2, 49, 3.4, 1.6, 52);
    k.ibox('metal', 0xb4b9bb, x, 14.2, 49, 3.8, .26, 53);
  }
  // Glazed side walls, mullion by mullion.
  for (const side of [-1, 1]) {
    k.box(M.glass, side * 48.2, 7, 49, .16, 14, 54);
    for (let s = 22; s <= 76; s += 3) k.ibox('metal', 0xb4b9bb, side * 48.2, 7, s, .2, 14, .22);
    k.ibox('metal', 0xb4b9bb, side * 48.2, 14, 49, .26, .3, 54);
  }
  // Frontage: three glazed bays, the central doors and the canopy over them.
  for (const [x0, x1] of [[-48, -35], [-23, -9], [9, 48]]) {
    k.box(M.glass, (x0 + x1) / 2, 7, 21.94, x1 - x0, 14, .12);
  }
  for (let x = -48; x <= 48; x += 3) k.ibox('metal', 0xb4b9bb, x, 7, 21.82, .2, 14, .24);
  k.ibox('metal', 0xb4b9bb, 0, 7.2, 21.8, 98, .26, .3);
  k.box(M.bright, 0, 14.5, 20.2, 100, .3, 3.8);
  k.ibox('glow', 0xf3f6ff, 0, 14.28, 20.4, 92, .06, 2.4);
  for (const x of [-9, 9]) k.ibox('metal', 0xb4b9bb, x, 7, 21.7, .34, 14, .34);
  k.ibox('metal', 0xb4b9bb, 0, 13.4, 21.7, 18.6, .32, .3);
  t.sign(wordmark('HEATHROW', {sub: 'Terminal 5', bg: '#0a2a5e', ink: '#f4f1e6', accent: '#c8102e', ratio: 4.2}), 0, 11.2, 21.6, 20, 4.76);
  t.sign(wayfinding('Departures', {bg: '#0a2a5e', arrow: '↑', mode: 'LEVEL 3', ratio: 5.6}), -13.4, 3.1, 21.6, 6.4, 1.14);
  t.sign(wayfinding('Arrivals', {bg: '#0a2a5e', arrow: '↓', mode: 'GROUND', ratio: 5.6}), 13.4, 3.1, 21.6, 6.4, 1.14);

  // Floor, then the shafts of daylight the folded roof lets fall.
  t.slab(M.stone, -48, 48, 22, 76, .02, .24);
  for (const [x, s, w] of [[-29, 34, 12], [0, 44, 16], [29, 34, 12], [-18, 62, 10], [18, 62, 10]]) {
    k.group.add(glowSheet(scene.surfaces, {x, y: .06, s, w, h: w * .9, rx: -Math.PI / 2, opacity: .16}));
  }

  // ---- arrivals wing -------------------------------------------------------
  for (const s of [31, 42]) {
    k.ibox('satin', 0x22282c, -34, .52, s, 18, .16, 3.2);
    for (const x of [-43, -25]) k.ibox('satin', 0x22282c, x, .52, s - 1.1, .2, .16, 5.4);
    k.ibox('metal', 0x8a9094, -34, .64, s + 1.7, 18, .14, .2);
    k.ibox('metal', 0x8a9094, -34, .64, s - 1.7, 18, .14, .2);
    k.ibox('satin', 0x1b1f23, -34, .68, s, 16.4, .05, 2.6);
    for (let x = -40; x <= -28; x += 2.4) k.ibox('satin', 0xd9d5c8, x, .72, s, .9, .02, .3);
    k.ibox('metal', 0x8a9094, -34, 3.9, s, .18, .2, 3.4);
    t.sign(label(s === 31 ? 'BELT 3' : 'BELT 4', {bg: '#101a26', ink: '#f4c542', ratio: 4}), -34, 3.9, s, 2.2, .55, .0);
  }
  t.sign(wordmark('ARRIVALS', {sub: 'Meeting point · Baggage reclaim', bg: '#102a1c', ink: '#f4f1e6', ratio: 4.2}), -34, 3.2, 27.4, 8.4, 2);
  t.sign(wayfinding('Taxis · Buses · Underground', {bg: '#11161a', arrow: '←', mode: 'EXIT', ratio: 5.4}), -34, 2.1, 24, 9.4, 1.74, Math.PI);
  for (const [x, s] of [[-44, 37], [-24, 37], [-44, 47], [-24, 47]]) {
    k.ibox('satin', 0x2c3438, x, .44, s, 1.5, .1, 4);
    for (const side of [-1, 1]) k.ibox('metal', 0x53595c, x + side * .5, .22, s, .08, .44, 3.9);
  }
  // Heathrow's arrivals guidance: belt screens, free trolleys and airline
  // enquiry desks. https://www.heathrow.com/arrivals/baggage-reclaim
  t.sign(flightBoard([
    ['BA 101', 'Belt 3', 'On time', '#f4c542', '#9fb1c4'],
    ['BA 233', 'Belt 4', 'On time', '#f4c542', '#9fb1c4'],
    ['VS 008', 'Belt 5', 'Delayed', '#f4c542', '#e05a4a']
  ], {header: 'BAGGAGE RECLAIM  ·  BELT INFORMATION', bg: '#0d141c', ratio: 2.9}), -34, 3.2, 49, 8.4, 2.9);
  for (const x of [-44, -24]) {
    k.ibox('metal', 0x8e979d, x, .48, 51, .65, .96, .55);
    k.ibox('satin', 0x353d42, x, .98, 51, .7, .08, .6);
    k.solid(x, 51, .36, .32);
  }
  t.sign(label('FREE TROLLEYS  ·  AIRLINE ENQUIRIES', {bg: '#102a1c', ink: '#f4f1e6', ratio: 5.2}), -34, 2.1, 53, 8.4, 1.1, Math.PI);

  // ---- check-in islands ------------------------------------------------------
  for (const s of [34, 40, 46]) {
    for (const x of [-2, 12, 26]) {
      k.box(M.stone, x, .92, s, 11, 1.84, 3.2);
      k.ibox('satin', 0x2a3035, x, 1.02, s, 11, .12, 1.2);
      for (let dx = -4.2; dx <= 4.2; dx += 1.4) {
        k.ibox('glow', 0x7ec8f2, x + dx, 1.42, s - 1.2, .7, .5, .06);
        k.ibox('metal', 0x8f9498, x + dx, 1.24, s - 1.2, .1, .5, .16);
      }
      k.ibox('satin', 0x20262b, x, .62, s + 2.5, 10.2, .6, .9);
      for (let dx = -4.4; dx <= 4.4; dx += .8) k.ibox('satin', 0x3a4247, x + dx, .94, s + 2.5, .28, .05, .7);
      k.ibox('metal', 0x9297a0, x, 3.1, s, .5, .2, 2.2);
      t.sign(label('CHECK-IN  ' + (x === -2 ? 'A' : x === 12 ? 'B' : 'C'), {bg: '#0a2a5e', ink: '#f4f1e6', ratio: 3.4}), x, 3.1, s + .1, 2.6, .76);
      k.solid(x, s, 5.5, 2.6);
    }
  }
  t.sign(flightBoard([
    ['12:15', 'Madrid', 'On time', '#f4c542', '#9fb1c4'],
    ['12:40', 'Glasgow', 'Boarding', '#7edc9a', '#9fb1c4'],
    ['13:05', 'Dublin', 'On time', '#f4c542', '#9fb1c4'],
    ['13:30', 'New York', 'Delayed 20 min', '#f4c542', '#e05a4a']
  ], {header: 'DEPARTURES  ·  TERMINAL 5', bg: '#0d141c', ratio: 2.9}), 0, 5.4, 30, 15, 5.17);
  k.ibox('metal', 0x9297a0, 0, 8.2, 31, 15.6, .16, 2.2);
  k.ibox('metal', 0x9297a0, 0, 8.2, 31, .3, 3.2, 2.2);

  // ---- security and the airside lounge --------------------------------------
  for (const [x0, x1] of [[-46, -13], [13, 46]]) {
    k.box(M.glass, (x0 + x1) / 2, 2.3, 54, x1 - x0, 4.6, .14);
    for (let x = x0; x <= x1; x += 2.4) k.ibox('metal', 0xb4b9bb, x, 2.3, 53.92, .16, 4.6, .2);
  }
  for (const x of [-10, -6.2, -2.4, 2.4, 6.2, 10]) {
    k.ibox('metal', 0x8f9498, x, .6, 54, .12, 1.2, 2.4);
    k.ibox('satin', 0x20262b, x, 1.32, 54, .34, .24, .42);
  }
  t.sign(wayfinding('Security · Passengers only', {bg: '#7a1520', arrow: '→', mode: 'T5', ratio: 5.4}), 0, 3.5, 53.8, 7.4, 1.37, Math.PI);
  // Family facilities are after security; baby-changing is available on both
  // sides. https://www.heathrow.com/at-the-airport/travelling-with-children
  t.sign(wayfinding('Stay & Play · baby changing', {bg: '#493057', arrow: '↓', mode: 'AFTER SECURITY', ratio: 5.4}), 0, 3.1, 57, 7.4, 1.3, Math.PI);
  for (const x of [-2, 0, 2]) {
    k.ibox('fabric', x === 0 ? 0x7a9b68 : 0x9b7ca8, x, .35, 61, 1.2, .7, 1.2);
    k.solid(x, 61, .62, .62);
  }
  t.bench(0, 65, 0);
  t.sign(label('BABY CHANGING  ·  FAMILY TOILETS', {bg: '#493057', ink: '#f4f1e6', ratio: 5.2}), 20, 2.4, 26, 6.4, 1.0, Math.PI);
  k.ibox('satin', 0xd5d8d9, 20, .55, 25, 4.8, 1.1, .8);
  t.sign(label('ASSISTANCE  ·  STEP-FREE ROUTES', {bg: '#1f5a8a', ink: '#f4f1e6', ratio: 5.2}), 20, 2.2, 24.55, 5.6, 1.0, 0);
  k.solid(20, 25, 2.4, .45);
  // Seating clusters and the two concessions that front the gates.
  for (const s of [59, 63, 67]) {
    for (const x of [-32, -14, 14, 32]) {
      k.ibox('satin', 0x2e3a44, x, .46, s, 4.4, .12, 1.1);
      k.ibox('satin', 0x2e3a44, x, .46, s + 1.5, 4.4, .12, 1.1);
      k.ibox('metal', 0x7d8489, x, .22, s, 4.2, .44, .16);
      k.solid(x, s + .7, 2.3, 1.6);
    }
  }
  k.box(M.glass, 38, 2.6, 64, .14, 5.2, 15);
  k.box(M.timber, 38, .95, 56, .8, .12, 6);
  t.sign(wordmark('T5  ·  WORLD DUTY FREE', {sub: 'Fragrance · Wine · Books', bg: '#241a2c', ink: '#f2eede', accent: '#b0782f', ratio: 4.4}), 38, 3.4, 60, 7.4, 1.68, -Math.PI / 2);
  k.box(M.timber, -38, 1.05, 62, 14, .12, .8);
  for (const x of [-43, -39, -35, -31]) { k.icyl('metal', 0x2b2e2f, x, .43, 63, .04, .86); }
  for (const [x, s] of [[-42, 59], [-36, 59], [-42, 66], [-36, 66]]) {
    k.icyl('metal', 0x2b2e2f, x, .38, s, .05, .76);
    k.icyl('satin', 0x8d6b4a, x, .78, s, .52, .05);
  }
  t.sign(wayfinding('Café · Departure lounge', {bg: '#102a1c', arrow: '←', mode: 'T5', ratio: 5.2}), -38, 3.2, 58.2, 6.4, 1.23, Math.PI);
  // Gates along the glazed edge, and the aircraft waiting beyond it.
  for (const [x, gate] of [[-34, 'A1'], [-11, 'A3'], [11, 'A5'], [34, 'A7']]) {
    k.box(M.timber, x, .9, 73, 4.2, .14, 1.1);
    k.ibox('metal', 0x8f9498, x, 1.24, 74.4, 3.4, .3, .3);
    t.sign(label(gate, {bg: '#0a2a5e', ink: '#f4f1e6', ratio: 2.2}), x, 3, 72.4, 1.5, .68);
    k.solid(x, 73, 2.2, .8);
  }
  k.box(M.glass, 0, 7, 76, 96, 14, .14);
  for (let x = -47; x <= 47; x += 3.2) k.ibox('metal', 0xb4b9bb, x, 7, 76.1, .2, 14, .22);
  // Apron, aircraft and the jet bridge.
  t.slab(M.asphalt, -64, 64, 76, 118, .0, .3);
  k.icyl('satin', 0xf1f2ef, 8, 4.6, 96, 2.6, 34, 0, 0, Math.PI / 2);
  k.ibox('satin', 0xe4e6e4, 8, 4.6, 88, 3.4, .6, 15);
  k.ibox('satin', 0xe4e6e4, 8, 6.4, 88, .5, 3.6, 2.4);
  k.icyl('metal', 0x6f757a, -6, 3.4, 96, 1.5, 5, 0, 0, Math.PI / 2);
  k.icyl('metal', 0x6f757a, -6, 2.1, 100, .9, .9);
  k.ibox('metal', 0x8f9498, -8, 3.4, 100, .3, 3.4, .3);
  k.ibox('metal', 0xb4b9bb, 0, 3.4, 76.4, 3, 3.2, 8);

  // ---- bus and taxi stands --------------------------------------------------
  k.box(M.concrete, -34, .06, 9, 16, .16, 3.4);
  for (const x of [-41, -27]) k.ibox('metal', 0x50565a, x, 1.4, 6.4, .12, 2.8, .12);
  k.box(M.glass, -34, 1.4, 7.8, 15.4, 2.4, .1);
  k.ibox('metal', 0x50565a, -34, 2.9, 8.2, 16.2, .16, 3.6);
  k.ibox('glow', 0xfff1cf, -34, 2.8, 8.2, 12, .06, 1.2);
  t.sign(roundelSign('482   490', {bg: '#0f1c66', paper: '#f4f2ea'}), -34, 2.1, 7.72, 4.8, 1.98, Math.PI);
  t.bench(-38, 8, Math.PI / 2);
  const waiting = buildBus('482', 'Southall Broadway');
  waiting.rotation.y = -Math.PI / 2;
  waiting.position.set(-30, .04, 4.4);
  k.group.add(waiting);
  k.icyl('metal', 0x34393c, 26, 1.6, 4, .06, 3.2);
  t.sign(wayfinding('Black cab rank', {bg: '#1d2226', arrow: '↓', mode: 'TAXI', ratio: 5.4}), 26, 3.5, 4, 2.4, .8, Math.PI);
  const cab = buildUKCar('taxi', 0x101214);
  cab.rotation.y = Math.PI / 2;
  cab.position.set(22, .04, 1.4);
  k.group.add(cab);
  // Underground station entrance on the forecourt.
  k.icyl('metal', 0xc8cccd, -49.4, 1.6, 4, .12, 3.2);
  t.sign(roundelSign('HEATHROW T5'), -49.4, 3.9, 3.88, 3.2, 1.35);
  t.sign(roundelSign('HEATHROW T5'), -49.4, 3.9, 4.12, 3.2, 1.35, Math.PI);
  k.box(M.stone, -49.4, .09, 5.6, 3.4, .18, 2.4);
  t.lamp(-56, 12); t.lamp(-14, 12); t.lamp(30, 12); t.lamp(54, 12);

  // ---- locals ----------------------------------------------------------------
  t.person('employee', -2, 32, 'Agent · Passport ready for bag drop, please.', {yaw: 0});
  t.person('steward', 0, 52.2, 'Security · Public access ends at this line.');
  t.person('parent', -34, 26.4, 'Family · We are meeting the flight from Rome.', {yaw: -Math.PI / 2});
  t.person('tourist', 21, 30, 'Traveller · Where is the Piccadilly line from here?', {yaw: Math.PI});
  t.person('employee', -37, 61, 'Café · Last hot food before security.');
  t.person('tourist', 12, 69.6, 'Passenger · Gate A5 boards in twenty minutes.', {yaw: Math.PI});
  for (const [x, s] of [[-24, 37.6], [-12, 43.6], [16, 31], [30, 43]]) t.person('tourist', x, s, 'Passenger · The boards are behind check-in.', {yaw: Math.PI});

  return t.finish([
    {x: -30, s: 6, mode: 0, label: 'Piccadilly line · Green Park'},
    {x: -34, s: 3, mode: 1, label: 'Bus 482 · Southall Broadway'},
    {x: 26, s: 3, mode: 2, label: 'Black cab rank · Wembley Park'}
  ]);
}


// ------------------------------------------------------------- the road and rail
// The journeys out west are compressed but built as real corridors: ballast,
// rails and catenary for the Tube, a carriageway with pavements, lamps and
// front gardens for the bus and the cab. Each call has a lit platform or a
// stop flag so the route readout matches what passes the window.
// Cinematic calls follow TfL route 18 towards Euston:
// https://tfl.gov.uk/bus/route/18/ . The 482 calls are selected from TfL's
// Southall Broadway → Heathrow Terminal 5 sequence: https://tfl.gov.uk/bus/route/482/ .
// Both corridors are compressed, not surveys.
function corridor(scene, area, rail, cinematic = false, service = '') {
  const t = site(scene);
  const {k, M} = t;
  const calls = cinematic
    ? ['Marylebone Station', 'Old Marylebone Town Hall', 'Baker Street Station', 'Harley Street', 'Regent’s Park Station', 'Great Portland St / Euston Rd', 'Warren Street Station', 'Euston Square Station', 'Euston Station']
    : rail
    ? (area ? ['Green Park', 'Hammersmith', 'Hounslow West', 'Heathrow Terminals 2 & 3'] : ['Preston Road'])
    : service === '482'
    ? ['Southall Broadway', 'Park Avenue', 'Southall Station', 'The Green', 'King Street', 'Hounslow West Station', 'Hatton Cross Station', 'Heathrow Terminal 4', 'Heathrow Terminal 5']
    : area ? ['Hanger Lane', 'Southall', 'Hayes', 'Bath Road', 'Western Perimeter Road'] : ['Preston Road', 'Kenton', 'Watford Road'];
  const length = (calls.length + 1) * (rail ? 220 : 350);
  const s0 = -60, s1 = length + 80, mid = (s0 + s1) / 2, span = s1 - s0;

  t.slab(M.planting, -170, 170, s0, s1, 0, .3);
  if (rail) {
    t.slab(M.asphalt, -7, 7, s0, s1, -.02, .3);
    for (const x of [-2.7, -1.3, 1.3, 2.7]) k.ibox('metal', 0xb8bcba, x, .17, mid, .1, .14, span);
    for (let s = s0; s < s1; s += .68) k.ibox('satin', 0x6b5a45, 0, .07, s, 3.1, .15, .3);
    for (let s = s0; s < s1; s += 18) {
      for (const side of [-1, 1]) {
        k.icyl('metal', 0x5f6669, side * 5.2, 3.6, s, .1, 7.2);
        k.ibox('metal', 0x5f6669, side * 2.7, 7.1, s, 5, .16, .16);
      }
      k.ibox('metal', 0x3f4548, 0, 6.2, s, .06, .06, 18);
    }
    // Tunnel lengths between the open cuttings, the way the Piccadilly line
    // runs once it leaves the streets.
    if (area) {
      for (let s = 240; s < length - 160; s += 440) {
        for (const side of [-1, 1]) k.box(M.concrete, side * 7.4, 3.4, s + 70, .5, 6.8, 140);
        k.box(M.concrete, 0, 6.9, s + 70, 14.6, .6, 140);
        for (let d = -60; d <= 60; d += 20) for (const side of [-1, 1]) k.ibox('glow', 0xfff0c8, side * 6.9, 6.4, s + 70 + d, .3, .1, 1.6);
      }
    }
    calls.forEach((name, i) => {
      const s = (i + 1) * length / (calls.length + 1);
      for (const side of [-1, 1]) {
        t.slab(M.paving, side > 0 ? 4.2 : -9.2, side > 0 ? 9.2 : -4.2, s - 40, s + 40, .58, .62);
        k.box(M.concrete, side * 6.7, 4.4, s, 5.2, .22, 78);
        for (let d = -36; d <= 36; d += 9) k.icyl('metal', 0x4d5355, side * 6.7, 2.2, s + d, .09, 4.4);
        k.ibox('glow', 0xfff1cf, side * 6.7, 4.28, s, 4.4, .06, 74);
        for (const d of [-24, 0, 24]) {
          k.icyl('metal', 0x30383a, side * 5.6, 1.5, s + d, .05, 1.9);
          t.sign(roundelSign(name), side * 5.6, 2.6, s + d - side * .03, 2.6, 1.1);
        }
      }
      k.box(M.concrete, 0, 3.2, s + 46, 12.6, 6.4, 3.2);
      t.sign(roundelSign(name, {paper: '#f4f2ea'}), 0, 4.6, s + 44.4, 6.4, 2.7, Math.PI);
      t.lamp(-11, s + 10); t.lamp(11, s - 10);
    });
  } else {
    t.slab(M.asphalt, -13, 13, s0, s1, 0, .3);
    t.slab(M.paving, -19, -13, s0, s1, .1, .12);
    t.slab(M.paving, 13, 19, s0, s1, .1, .12);
    for (const s of [s0 + .3, s1 - .3]) k.ibox('satin', 0xd8d2c4, 0, .05, s, 26, .03, .2);
    for (let s = s0; s < s1; s += 6) k.ibox('satin', 0xe9e4d6, 0, .045, s, .18, .02, 2.6);
    for (const x of [-12.9, 12.9]) k.box(M.granite, x, .09, mid, .3, .18, span);
    for (let s = s0 + 20; s < s1; s += 40) {
      t.lamp(-16.6, s, 6.2); t.lamp(16.6, s + 20, 6.2);
      k.box(M.planting, -22, .45, s, 4, .7, 6);
    }
    // Semi-detached frontages, a parade of shops and the odd office block.
    let n = 0;
    for (let s = s0 + 30; s < s1 - 30; s += 16) {
      for (const side of [-1, 1]) {
        n++;
        const w = 7 + (n % 3) * 1.4, h = 6.4 + (n % 4) * 1.6;
        k.box([M.brick, M.buff, M.render, M.grey][n % 4], side * 27, h / 2, s, w, h, 11);
        k.box(M.brick, side * 27, h + .1, s, w * .96, .3, 10.6);
        for (let y = 1.4; y < h - 1; y += 2.6) {
          for (const d of [-3.2, 0, 3.2]) k.box(M.glassDark, side * (27 - w / 2) - side * .05, y, s + d, .14, 1.4, 2);
        }
        if (n % 3 === 0) {
          k.box(M.dark, side * (27 - w / 2) - side * .05, 1.5, s, .2, 3, 9);
          t.sign(label(['CAFÉ', 'LAUNDERETTE', 'NEWS', 'BAKERY'][n % 4], {bg: '#1d2a33', ink: '#f2ead6', ratio: 4}),
            side * (27 - w / 2) - side * .16, 3.2, s, 3.4, .85, side > 0 ? -Math.PI / 2 : Math.PI / 2);
        }
      }
    }
    calls.forEach((name, i) => {
      const s = (i + 1) * length / (calls.length + 1);
      for (const side of [-1, 1]) {
        k.box(M.concrete, side * 16.4, .06, s + side * 4, 6.6, .16, 3);
        for (const d of [-3, 3]) k.icyl('metal', 0x4d5355, side * 16.4, 1.45, s + side * 4 + d, .07, 2.9);
        k.ibox('metal', 0x4d5355, side * 16.4, 3.1, s + side * 4, 7, .16, 3.6);
        k.ibox('glow', 0xfff1cf, side * 16.4, 2.94, s + side * 4, 5.6, .06, 1.2);
        t.sign(roundelSign(name, {paper: '#f4f2ea'}), side * 16.4, 2.2, s + side * 4 - side * .06, 4, 1.7, side > 0 ? -Math.PI / 2 : Math.PI / 2);
        t.sign(wayfinding(name, {bg: '#175648', arrow: '→', mode: 'BUS', ratio: 5.4}), side * 16.4, 2.2, s + side * 4 + side * .06, 4, .74, side > 0 ? Math.PI / 2 : -Math.PI / 2);
      }
    });
  }
  return {...t.finish(), length, calls};
}

function train() {
  const group = new THREE.Group();
  const body = new THREE.MeshStandardMaterial({color: 0xe9e6da, roughness: .44, metalness: .18, envMapIntensity: .9});
  const band = new THREE.MeshStandardMaterial({color: 0x1d2b52, roughness: .38, metalness: .2, envMapIntensity: .9});
  const pane = new THREE.MeshStandardMaterial({color: 0x25333c, roughness: .12, metalness: .55, envMapIntensity: 1.2});
  const shell = new THREE.Mesh(new THREE.BoxGeometry(2.9, 3.1, 17.6), body);
  shell.position.y = 1.74;
  group.add(shell);
  const stripe = new THREE.Mesh(new THREE.BoxGeometry(2.94, 1.15, 17.62), band);
  stripe.position.y = 1.0;
  group.add(stripe);
  for (const s of [-6.2, -2.1, 2.1, 6.2]) {
    const window = new THREE.Mesh(new THREE.BoxGeometry(2.92, 1.1, 1.5), pane);
    window.position.set(0, 2.5, -s);
    group.add(window);
  }
  for (const s of [-8.3, 8.3]) {
    const cab = new THREE.Mesh(new THREE.BoxGeometry(2.86, 2.4, .8), pane);
    cab.position.set(0, 2.1, -s);
    group.add(cab);
  }
  for (const s of [-5.4, 5.4]) {
    const bogie = new THREE.Mesh(new THREE.BoxGeometry(2.4, .7, 2.6), band);
    bogie.position.set(0, .42, -s);
    group.add(bogie);
  }
  return group;
}

// ------------------------------------------------------------------- controller

export class WestTrips {
  constructor(scene) {
    this.scene = scene;
    this.cache = new Map();
    this.vehicles = [];
    this.time = 0;
    this.cinematic = false;
    this.cinematicShot = 0;
    this.cinematicInterior = null;
  }
  close() {
    if (this.active) this.active.group.visible = false;
    if (this.cinematicInterior) this.cinematicInterior.visible = false;
    if (this.vehicle) this.vehicle.visible = true;
    if (this.cinematic) {
      const cam = this.scene.game.camera;
      cam.fov = this.scene._baseFov || 52;
      cam.updateProjectionMatrix();
    }
    this.cinematic = false;
    this.active = null;
    this.near = null;
  }
  start({area, mode, cinematic = false}, returning = false) {
    this.close();
    const g = this.scene;
    this.area = area;
    this.mode = mode;
    this.returning = returning;
    this.cinematic = !!cinematic && mode === 1;
    this.cinematicShot = 0;
    const key = area + ':' + mode + (this.cinematic ? ':cinematic' : '');
    if (!this.cache.has(key)) {
      const chunk = mode < 0 ? (area ? terminal5(g) : northwickPark(g)) : corridor(g, area, !mode, this.cinematic, mode === 1 ? '482' : mode === 2 ? 'taxi' : '');
      chunk.group.position.x = origin;
      g.root.add(chunk.group);
      this.cache.set(key, chunk);
    }
    this.active = this.cache.get(key);
    this.active.group.visible = true;
    if (mode >= 0) {
      const vehicleKey = this.cinematic ? 3 : mode;
      this.vehicle = this.vehicles[vehicleKey] ??= this.cinematic
        ? buildBus('18', 'Euston')
        : mode === 0 ? train() : mode === 1 ? buildBus(area ? '482' : '182', area ? 'Southall Broadway' : 'Wembley Park') : buildUKCar('taxi', 0x101010);
      this.vehicle.visible = true;
      this.active.group.add(this.vehicle);
      for (const v of this.vehicles) if (v) v.visible = v === this.vehicle;
      if (this.cinematic) {
        if (!this.cinematicInterior) this.cinematicInterior = createCinematicInterior();
        this.active.group.add(this.cinematicInterior);
        this.cinematicInterior.visible = false;
      }
    }
    this.distance = 0;
    this.next = 0;
    this.hold = 0;
    this.speed = 0;
    this.alt = false;
    this.bounds = area ? {x: 48, s0: -6, s1: 74} : {x: 44, s0: -6, s1: 90};
    g.release();
    g.game.cameraHistory.cut();
    g.x = origin + (mode < 0 ? (area ? -10 : -27) : 0);
    g.s = mode < 0 ? (area ? 9 : 9) : 0;
    g.y = g.v = 0;
    g.yaw = 0;
    g.pitch = mode < 0 ? 0 : -.23;
    for (const el of [g.bikeButton, g.scooterButton, g.carButton, g.liftButton, g.tip, g.scooterReadout]) if (el) el.hidden = true;
    g.bar.hidden = false;
    if (g.pad) g.pad.hidden = false;
    this.update(0, 0, 0);
  }
  action() {
    if (this.mode < 0) {
      if (this.near) this.start({area: this.area, mode: this.near.mode}, true);
      return;
    }
    if (this.hold) { this.hold = 0; return; }
    if (this.cinematic) {
      this.cinematicShot = (this.cinematicShot + 1) % 4;
      return;
    }
    this.alt = !this.alt;
  }
  prompt(message, action) {
    const g = this.scene;
    g.prompt.hidden = !message;
    g.prompt.textContent = (action && !g.touch ? 'F · ' : '') + message;
    if (g.doorButton) {
      g.doorButton.hidden = !action;
      if (action) g.doorButton.setAttribute('aria-label', message);
    }
  }
  zone(x, s) {
    if (!this.area) {
      if (s < 18) return x < -18 ? 'Metropolitan station' : s < 2 ? 'Bus & taxi rank' : 'Station forecourt';
      if (s < 56) return Math.hypot(x - 24, (s - 32) * 1.4) < 14 ? 'Park pond' : s > 44 ? 'Woodland edge' : 'Northwick Park';
      if (s < 59) return 'Harrow Campus forecourt';
      if (x < -8) return 'Library & quiet study';
      if (x > 8) return 'Media & production';
      return s > 80 ? 'Café & common room' : 'Harrow Campus reception';
    }
    if (s < 22) return x < -34 ? 'Bus stand 482 · 490' : x > 16 ? 'Black cab rank' : 'Terminal 5 forecourt';
    if (x < -16 && s < 52) return 'Arrivals & baggage reclaim';
    if (s < 32) return 'Departures hall';
    if (s < 54) return 'Check-in islands';
    return 'Airside lounge & gates';
  }
  cinematicCamera(cam) {
    const pose = cinematicBusPose(this.time + this.cinematicShot * CINEMATIC_BUS_SHOT_SECONDS);
    const vehicle = this.vehicle;
    const yaw = vehicle.rotation.y;
    const cos = Math.cos(yaw), sin = Math.sin(yaw);
    const rotate = point => ({
      x: point.x * cos + point.z * sin,
      y: point.y,
      z: -point.x * sin + point.z * cos
    });
    const offset = rotate(pose.position), targetOffset = rotate(pose.target);
    cam.position.set(vehicle.position.x + offset.x, vehicle.position.y + offset.y, vehicle.position.z + offset.z);
    cam.lookAt(vehicle.position.x + targetOffset.x, vehicle.position.y + targetOffset.y, vehicle.position.z + targetOffset.z);
    cam.rotateZ(pose.roll);
    cam.fov = pose.fov;
    cam.updateProjectionMatrix();
    vehicle.visible = pose.kind === 'exterior';
    if (this.cinematicInterior) {
      this.cinematicInterior.visible = pose.kind === 'onboard';
      this.cinematicInterior.position.copy(vehicle.position);
      this.cinematicInterior.rotation.copy(vehicle.rotation);
    }
    return pose;
  }
  update(dt, a, b) {
    const g = this.scene, cam = g.game.camera, chunk = this.active;
    if (!chunk) return;
    this.time += dt;
    if (this.mode >= 0) {
      const {length, calls} = chunk, dir = this.returning ? -1 : 1, rail = this.mode === 0;
      const stop = (this.next + 1) * length / (calls.length + 1);
      if (this.hold) this.hold = Math.max(0, this.hold - dt);
      else {
        const target = (rail ? 24 : this.mode === 1 ? 14 : 19) * (1 + Math.max(0, b) * .8);
        this.speed += (target - this.speed) * (1 - Math.exp(-dt * 2));
        this.distance += this.speed * dt;
        if (this.distance >= length) {
          if (this.returning) return g.teleportTo('street-station');
          if (this.cinematic) return g.teleportTo('street-baker');
          const mode = this.mode;
          this.start({area: this.area, mode: -1});
          // Arrive beside the stand the journey used, facing the buildings.
          const drop = this.area
            ? [[-30, 14], [-34, 7], [26, 7]]
            : [[-30, 16], [-22, 10], [14, 14]];
          g.x = origin + drop[mode][0];
          g.s = drop[mode][1];
          g.yaw = 0;
          return;
        }
        if (this.distance >= stop) {
          this.next++;
          if (this.mode !== 2) {
            this.distance = stop;
            this.hold = rail && this.area && calls[this.returning ? calls.length - this.next : this.next - 1] === 'Green Park' ? Infinity : 3;
            this.speed = 0;
          }
        }
      }
      g.s = this.returning ? length - this.distance : this.distance;
      g.x = origin - 2 * dir;
      this.vehicle.position.set(-2 * dir, rail ? .2 : 0, -g.s);
      this.vehicle.rotation.y = dir < 0 ? Math.PI : 0;
      g.yaw += a * dt;
      let cinematicPose = null;
      if (this.cinematic) {
        cinematicPose = this.cinematicCamera(cam);
      } else {
        const angle = g.yaw + (dir < 0 ? Math.PI : 0);
        const r = this.alt ? 0 : rail ? 16 : this.mode === 1 ? 14 : 8;
        cam.position.set(g.x - r * Math.sin(angle), this.alt ? (rail ? 3.7 : this.mode === 1 ? 4.7 : 2.1) : rail ? 5 : 6, -g.s + r * Math.cos(angle));
        cam.rotation.set(g.pitch, -angle, 0, 'YXZ');
      }
      const idx = this.next - (this.hold ? 1 : 0);
      const call = calls[this.returning ? calls.length - 1 - idx : idx] || (this.returning ? 'Wembley Park' : this.cinematic ? 'Euston Station' : names[this.area]);
      const line = rail ? (this.area ? ((this.returning ? g.s <= 220 : g.s < 220) ? 'Jubilee' : 'Piccadilly') : 'Metropolitan') : modes[this.mode];
      g.showRoute(this.cinematic ? 'Route 18 · Upper deck' : line + ' · Compressed route', (this.hold ? 'At ' : 'Next · ') + call, Math.floor(100 * this.distance / length) + '%');
      this.prompt(this.hold === Infinity ? 'Change at Green Park' : this.hold ? 'Continue' : this.cinematic ? cinematicPose.label + ' · Change view' : 'Change view · Forward speeds up, back slows', true);
      return;
    }

    // ---- first-person walk ----------------------------------------------------
    let x = g.x - origin, s = g.s;
    const speed = dt * (g.sprinting ? 8 : 4.7) / Math.max(1, Math.hypot(a, b)), u = Math.sin(g.yaw), v = Math.cos(g.yaw);
    const bd = this.bounds;
    const clear = (X, S) => Math.abs(X) < bd.x && S > bd.s0 && S < bd.s1 &&
      !chunk.walls.some(([p, q, w, d]) => Math.abs(X - p) < w + .28 && Math.abs(S - q) < d + .28);
    const dx = (a * v + b * u) * speed, ds = (b * v - a * u) * speed;
    if (clear(x + dx, s)) x += dx;
    if (clear(x, s + ds)) s += ds;
    g.stepAudio(Math.hypot(g.x - origin - x, g.s - s), g.sprinting);
    g.x = origin + x;
    g.s = s;
    cam.position.set(g.x, 1.69, -s);
    cam.rotation.set(g.pitch, -g.yaw, 0, 'YXZ');

    let message = '';
    const t = this.time;
    for (const person of chunk.people) {
      const {actor} = person, pos = actor.group.position;
      let swing = 0;
      if (person.range) {
        pos.x = person.x + person.range * Math.sin(t * .3);
        actor.group.rotation.y = Math.PI - Math.sign(Math.cos(t * .3)) * Math.PI / 2;
        swing = Math.sin(t * 6.4) * .5;
      } else if (person.patrol) {
        const {x0, x1, s0: ps0, s1: ps1} = person.patrol;
        const len = Math.max(1, Math.hypot(x1 - x0, ps1 - ps0));
        const phase = (t * 1.1 / len) % 2, back = phase > 1;
        const k2 = back ? 2 - phase : phase;
        person.x = x0 + (x1 - x0) * k2;
        const ss = ps0 + (ps1 - ps0) * k2;
        pos.x = person.x;
        pos.z = -ss;
        person.s = ss;
        const yaw = Math.atan2((back ? -1 : 1) * (x1 - x0), (back ? -1 : 1) * (ps1 - ps0));
        actor.group.rotation.y = Math.PI - yaw;
        swing = Math.sin(t * 6.6) * .48;
      } else {
        pos.y = 0;
        actor.group.rotation.y = Math.PI - person.yaw;
        if (actor.parts?.head) actor.parts.head.rotation.y = Math.sin(t * .7 + person.x) * .16;
      }
      if (actor.parts?.leftLeg) {
        actor.parts.leftLeg.rotation.x = swing;
        actor.parts.rightLeg.rotation.x = -swing;
        if (actor.parts.leftArm) {
          actor.parts.leftArm.rotation.x = -swing * .8;
          actor.parts.rightArm.rotation.x = swing * .8;
        }
      }
      if (Math.hypot(x - pos.x, s - (person.patrol ? person.s : person.s)) < 2.6) message = person.line;
    }

    // The three ways home. Stand on the pad nearest the mode you want.
    let near = null;
    for (const pad of chunk.pickups || []) {
      if (Math.hypot(x - pad.x, s - pad.s) < 3.6) { near = pad; break; }
    }
    this.near = near;
    this.prompt(near ? near.label + ' · return to Wembley Park' : message || 'G · change destination', !!near);
    g.showRoute(names[this.area], this.zone(x, s), 'Estimated layout');
  }
}
