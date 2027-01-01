import * as THREE from 'three';
import {westArrival} from './precinctPlan.js';
import {cinematicBusPose, createCinematicInterior, CINEMATIC_BUS_SHOT_SECONDS} from './cinematicBus.js';
import {createCharacter} from './characters.js';
import {Thresholds} from './thresholds.js';
import {sound} from './sounds.js';
import {haptic} from './haptics.js';
import {fitStation, fitPavilion, fitCampus, hallCluster, horizon, exhibition} from './harrowRooms.js';
import {fitTerminal} from './terminalRooms.js';
import {interiorLight} from './westFinishes.js';
import {buildBus} from './busModel.js';
import {buildUKCar} from './traffic.js';
import {InteriorKit, roundTable, stool, plant} from './interiorKit.js';
import {
  roofShellMesh, foliage,
  roundelSign, wordmark, flightBoard, wayfinding, poster, label, board
} from './westScenery.js';
import { staffKiosk } from './transportFixtures.js';
import { pitch, cricketSquare, playground, outdoorGym, noticeBoard, fountain, tiltedGlass, airliner } from './westDetails.js';

// Two west-London sites reached from Wembley Park: the Metropolitan station,
// park and University of Westminster Harrow Campus at Northwick Park, and
// Heathrow Terminal 5. Both are built from the project's own material library
// through the interior kit, so brick courses, paving joints, terrazzo and
// glazing keep their real scale, and each site still costs a handful of draw
// calls. Interior planning is an estimated reading of published plans, never a
// survey; every room and route says so on the way through.

// Direct walks use the detailed sites. Transport arrivals share the rail
// district's map, accessible levels and return stands.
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

function site(scene) {
  const surfaces = scene.surfaces;
  const materials = surfaces?.materials || {};
  const k = new InteriorKit(surfaces || {materials: {}});
  const people = [], roofs = [];
  const doors = new Thresholds(k);
  function roof(x0,x1,s0,s1,height,zone='hall') {
    roofs.push({mask:[origin+(x0+x1)/2,-(s0+s1)/2,(x1-x0)/2,(s1-s0)/2],height,zone});
  }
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
  // One shell, one threshold: the same opening drives the frame and the
  // static wall collision. No opaque backer behind the fixed lights.
  function room({x0,x1,s0,s1,h,floor,door,skin=M.ivory,title,zone,accent,sill=.55,head=3.12}) {
    const [a,b]=door, mid=(a+b)/2, glassY=Math.min(head,h-.18), doorH=Math.min(2.62,glassY-.23);
    roof(x0,x1,s0,s1,h,zone);
    slab(floor,x0,x1,s0,s1,.02,.22);
    for (const x of [x0,x1-.22]) {
      block(skin,x,x+.22,s0,s1,0,h); wall(x,x+.22,s0,s1);
    }
    block(skin,x0,x1,s1-.22,s1,0,h); wall(x0,x1,s1-.22,s1);
    for(const [lo,hi] of [[x0,a],[b,x1]]) {
      wall(lo,hi,s0,s0+.22);
      block(skin,lo,hi,s0,s0+.22,0,sill);
      block(skin,lo,hi,s0,s0+.22,glassY,h);
      doors.window((lo+hi)/2,s0+.11,hi-lo,sill,glassY);
      block(M.stone,lo,hi,s0-.08,s0+.32,sill-.085,sill);
    }
    block(skin,a,b,s0,s0+.22,glassY,h);
    doors.sheet(mid,s0+.11,b-a,doorH+.16,glassY);
    doors.add(title,mid,s0+.11,b-a,doorH,false,0,accent);
    block(M.matte,x0,x1,s0,s1,h,h+.24);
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
  function clearGlass(x0,x1,s0,s1,y0,y1) {
    const w=Math.abs(x1-x0), d=Math.abs(s1-s0);
    doors.sheet((x0+x1)/2,(s0+s1)/2,Math.max(w,d),y0,y1,d>w);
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
  function finish(pickups = [], animated = []) {
    doors.finish();
    const group = k.flush();
    const lighting = roofs.length ? interiorLight(group,roofs,origin) : null;
    return {
      group, people, pickups, animated, doors, roofs, lighting,
      walls: k.obstacles.map(([x0, x1, s0, s1]) => [(x0 + x1) / 2, (s0 + s1) / 2, (x1 - x0) / 2, (s1 - s0) / 2])
    };
  }
  return {k, M, doors, roof, mat, block, slab, wall, room, ceilingStrips, person, sign, clearGlass, bench, bin, lamp, railing, roadMark, rand, finish, group: k.group};
}

// ------------------------------------------------------- Northwick Park site
// Park & playing fields at Northwick Park, and the Harrow Campus teaching wing: the 1995 redevelopment of the Northwick Park college campus.

function northwickPark(scene) {
  const t = site(scene);
  const {k, M} = t;

  // ---- grounds ------------------------------------------------------------
  t.slab(M.asphalt, -76, 76, -22, 22, 0, .3);          // forecourt apron
  t.slab(M.ketley, -76, 76, -8, 22, .009, .12);         // station paving
  t.slab(M.asphalt, -76, 76, -22, -8, .02, .06);       // bus and taxi carriageway
  t.roadMark(-74, 12, -15.4, true);
  t.roadMark(14, 74, -15.4, true);
  for (const s of [-21.4, -8.6]) k.ibox('satin', 0xd8d2c4, 0, .045, s, 152, .03, .18);

  // Kerbs and a granite band at the station threshold.
  for (const s of [-8, 22]) k.box(M.granite, 0, .09, s, 152, .18, .3);
  k.box(M.granite, -39, .09, 20, 1.2, .18, 16);

  // ---- station ---------------------------------------------------------------
  // 1930s Metropolitan ticket hall: London stock brick, a stone band, a
  // projecting canopy and the roundel pylon on the forecourt corner.
  t.room({x0:-39,x1:-21,s0:2.5,s1:15.5,h:6.8,floor:M.granite,
    skin:M.brick,door:[-31.6,-28.4],title:'Ticket hall',zone:'station',accent:0x892754});
  k.box(M.stone,-30,7.1,9,18.4,.3,13.4);
  k.box(M.banding,-30,3.25,2.38,18.6,.22,.34);
  fitStation(t);
  // The rain canopy has a folded fascia, drainage at its ends and a run of
  // steel ribs above the existing doors, rather than a bare concrete slab.
  k.ibox('metal',0x515e5c,-30,3.96,-1.13,13.18,.34,.15);
  for(let i=0;i<9;i++)k.ibox('metal',0x61706e,-35.85+i*1.46,3.71,1.58,.075,.13,5.22);
  for(const u of [-36.29,-23.71])k.ibox('metal',0x56625e,u,3.94,1.6,.12,.27,5.44);
  // Canopy over the doors, on two posts.
  k.box(M.concrete, -30, 3.9, 1.6, 13, .28, 5.4);
  for (const x of [-35.6, -24.4]) k.icyl('metal', 0x4d5355, x, 1.9, 3.6, .12, 3.8);
  k.ibox('glow', 0xfff1cf, -30, 3.82, 1.6, 9, .08, .5);
  t.sign(roundelSign('NORTHWICK PARK'), -30, 3.28, 2.17, 3.14, 1.27);
  // Roundel pylon on the corner, double-sided.
  k.icyl('metal', 0xc8cccd, -21.6, 1.6, 1.8, .12, 3.2);
  t.sign(roundelSign('NORTHWICK PARK'), -21.6, 3.9, 1.68, 3.2, 1.35);
  t.sign(roundelSign('NORTHWICK PARK'), -21.6, 3.9, 1.92, 3.2, 1.35, Math.PI);
  t.sign(wayfinding('Harrow Campus',{bg:'#22413c',mode:'PARK',arrow:'→'}),-24.8,2.06,2.28,3.78,.65);
  t.sign(wayfinding('Harrow Campus   /   Playing fields',{bg:'#22413c',mode:'PARK',arrow:'↑'}),0,3.22,17.4,7.1,1.04);
  for(const x of [-3.34,3.34])k.icyl('metal',0x4f6163,x,1.6,17.52,.045,3.2);
  // Platform canopy beyond the hall, entered through the barrier line.
  k.box(M.concrete, -30, 4.6, 12, 17.4, .24, 6.4);
  for (const x of [-37.4, -22.6]) k.icyl('metal', 0x4d5355, x, 2.3, 13.6, .1, 4.6);
  // The listed Grade II K8 is an island-platform object, not a street-side kiosk.
  staffKiosk(k, -27.1, 14.4);
  // The station canopy stays over the island; the kiosk sits clear of its posts.
  for(const s of [10.1,12.3,14.4])k.ibox('glow',0xfff1cf,-30,4.46,s,15,.06,.17);
  k.ibox('satin', 0xa0141c, -30, .55, 15.2, 16, .9, .2);
  const stationBoard = board('NORTHWICK PARK', [
    'Metropolitan line · Zone 4',
    'Northbound · Harrow-on-the-Hill',
    'Southbound · Baker Street / Aldgate',
    'Please mind the platform edge'
  ], {bg: '#6d123f', ratio: 1.35});
  noticeBoard(k, stationBoard, {x: -21.34, s: 6.8, ry: -Math.PI / 2, w: 4.2, h: 2.3, posts: false, solid: false});

  // Ticket machines, barriers and station information.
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
  // The old stop overlapped the ticket barriers inside the station.
  k.box(M.concrete,-13,.04,9.5,12,.1,3.4);
  t.doors.window(-13,10.6,11.4,.18,2.76);
  t.wall(-18.7,-7.3,10.5,10.7);
  k.ibox('metal',0x50565a,-13,2.86,9.2,12,.16,3.6);
  k.ibox('glow',0xfff1cf,-13,2.76,9.2,10,.06,.14);
  t.sign(roundelSign('H18   H19'),-13,2.1,10.46,2.6,1.1);
  t.bench(-16,9.9); t.bench(-10,9.9);
  // Taxi rank: a black cab on the stand and the rank plate.
  const cab = buildUKCar('taxi', 0x121416);
  cab.rotation.y = -Math.PI / 2;
  cab.position.set(20, .04, -17.4);
  k.group.add(cab);
  k.icyl('metal', 0x34393c, 13.4, 1.6, 12, .06, 3.2);
  t.sign(wayfinding('Black cab rank', {bg: '#1d2226', arrow: '↓', mode: 'TAXI', ratio: 5.4}), 13.4, 3.5, 12, 2.4, .8, Math.PI);
  t.lamp(-44, 6); t.lamp(-12, 6); t.lamp(30, 6);
  for (const s of [-2, 12]) t.lamp(46, s, 5.2);

  // Keep the landscape below the finished floors, road and playing lines.
  t.slab(M.planting,-80,80,22,178,-.012,.2);
  t.slab(M.paving,-6.2,6.2,52,56.2,.084,.12);
  // Watford Road crosses the walk between the park and the Harrow campus.
  t.slab(M.asphalt, -76, 76, 46, 52, .01, .08);
  t.slab(M.paving, -76, 76, 44.8, 46, .075, .12);
  t.slab(M.paving, -76, 76, 52, 54, .075, .12);
  // Full-size white-lined playing fields, cricket squares and a separate
  // accessible community play/gym corner, all clear of the north-south path.
  t.slab(M.paving, -6.2, 6.2, 22, 45, .1, .12);          // main path
  for (const s of [22.4, 44.4]) k.box(M.granite, 0, .12, s, 12.8, .2, .3);
  t.railing(-58, -48, 24, 24, 1.1, 1.7);
  // Northwick Park is a playing-field park in Brent, not a pond garden. The
  // compressed plan keeps representative pitches, a cricket square, a 1950s
  // pavilion with its own car park, plus play and outdoor exercise areas.
  pitch(k, {x0: 9, x1: 33, s0: 26, s1: 44});
  pitch(k, {x0: 35, x1: 57, s0: 26, s1: 44});
  cricketSquare(k, {x: 34.1, s0: 27, s1: 43, width: 2.2});
  playground(k, {x: -48, s: 27});
  outdoorGym(k, {x: -48, s: 39});
  for (const s of [28.4, 35.4, 42.4]) t.bench(-8.7, s, Math.PI / 2);
  t.bench(7.3, 28.2, Math.PI);
  t.bin(-7.6, 30); t.bin(7.4, 33.4);
  t.lamp(-6.9, 27, 4.3); t.lamp(6.9, 43, 4.3); t.lamp(-30, 43, 4.3);
  // Community pavilion: a single-storey 1950s brick hall with changing wings.
  t.room({x0:-30,x1:-12,s0:25,s1:35,h:4.4,floor:M.wood,
    skin:M.brick,door:[-21.25,-18.75],title:'Pavilion',zone:'hall',accent:0x3c7259,sill:.91,head:2.9});
  fitPavilion(t);
  k.ibox('satin', 0x4f5559, -21, 4.62, 30, 19.2, .24, 11.2);
  t.sign(wordmark('NORTHWICK PARK PAVILION', {sub: 'Sports hall · changing rooms · 1950', bg: '#6b2e25', ink: '#f2eadc', ratio: 5}),
    -21, 3.7, 24.94, 12.2, 1.65);
  k.ibox('glow', 0xfff2d5, -21, 2.9, 24.88, 10.4, .08, .18);
  // Dedicated car park behind the pavilion, entered from Watford Road.
  t.slab(M.asphalt, -30, -12, 37, 45, .04, .08);
  for (const x of [-28.5, -13.5]) {
    k.icyl('metal', 0x30383a, x, .65, 39, .05, 1.3);
    k.ibox('satin', 0x30383a, x, 1.3, 39, .15, .12, 1.1);
    k.icyl('metal', 0x30383a, x, .65, 43.5, .05, 1.3);
    k.ibox('satin', 0x30383a, x, 1.3, 43.5, .15, .12, 1.1);
  }
  const parked = buildUKCar('saloon', 0x33475d);
  parked.rotation.y = Math.PI / 2;
  parked.position.set(-21, .09, -40.2);
  k.group.add(parked);
  const pavilionBoard = board('PAVILION', ['Sports green · hall hire', 'Changing rooms · 24 rooms', 'Parking and public paths'],
    {bg: '#6b2e25', ratio: 1.35});
  noticeBoard(k, pavilionBoard, {x: -11.86, s: 30, ry: Math.PI / 2, w: 3.2, h: 1.75, posts: false, solid: false});
  // Park noticeboard gives orientation and the real mix of facilities.
  const parkBoard = board('NORTHWICK PARK', [
    'London Borough of Brent · playing fields',
    'Football · cricket · Gaelic games',
    'Flying areas · softball · 9-hole golf',
    'Pavilion · changing rooms · car park'
  ], {bg: '#31543c', ratio: 1.25});
  noticeBoard(k, parkBoard, {x: -8.7, s: 22.7, ry: 0, w: 4.2, h: 2.7});
  k.icyl('metal', 0x34393c, -17, 1.6, 24.4, .06, 3.2);
  // Trees frame the playing fields and line the path without blocking sightlines.
  const trees = [];
  for (let s = 24.5; s <= 43; s += 4.6) {
    trees.push({x: -10.6, s, height: 8.2 + (s % 3) * .7, tone: 0x4d6b3c});
    trees.push({x: 8.2, s: s + 1.8, height: 7.4 + (s % 4) * .8, tone: 0x3f5f36});
  }
  for (let s = 23.5; s <= 44; s += 5.2) {
    trees.push({x: -56.8, s, height: 6.8 + (s % 5) * .9, tone: [0x34543a, 0x587a45, 0x2f4b35][Math.round(s) % 3]});
    trees.push({x: 56.8, s, height: 7.1 + (s % 4) * .8, tone: 0x3a5c3a});
  }
  for (const x of [12, 20, 28, 36, 44, 52]) trees.push({x, s: 44.3, height: 6.4 + (x % 5) * .4, tone: 0x3a5538});
  k.group.add(foliage(trees));

  // Watford Road streetscape: double yellow lines, zebra crossing and the
  // University of Westminster (stop BB) shelter with real TfL routes.
  for (const s of [46.35, 46.65, 51.35, 51.65]) k.ibox('satin', 0xe6c23b, 0, .065, s, 150, .012, .1);
  for (let x = -74; x < 74; x += 7) k.ibox('satin', 0xece7d9, x, .064, 49, 2.6, .012, .16);
  for (let i = 0; i < 7; i++) k.ibox('satin', 0xf6f3e9, 0, .068, 46.6 + i * .78, 5.6, .012, .38);
  for (const x of [-3.9, 3.9]) {
    k.icyl('metal', 0x2e3336, x, 1.35, 45.3, .06, 2.7);
    k.icyl('glow', 0xf5a623, x, 2.78, 45.3, .17, .24);
    k.ibox('satin', 0x1f2427, x, .05, 45.2, .2, .1, .5);
  }
  // North-side stop: H18 / H19 at Northwick Park station is modelled on the forecourt.
  k.icyl('metal', 0x3a4246, -26, 1.4, 45.4, .055, 2.8);
  t.sign(roundelSign('H18  H19', {bg: '#0f1c66', paper: '#f4f2ea'}), -26, 2.65, 45.3, 1.5, .8, Math.PI);
  // South-side shelter: 182, 483 and N18 (University of Westminster, stop BB).
  k.box(M.concrete, 18, .07, 53.2, 14, .14, 2.1);
  for (const x of [11.6, 24.4]) k.ibox('metal', 0x50565a, x, 1.4, 53.6, .1, 2.7, .1);
  t.doors.window(18,54.1,12.6,.3,2.6);
  t.wall(11.7,24.3,54.06,54.14);
  k.ibox('metal', 0x50565a, 18, 2.86, 53.8, 14, .14, 2.4);
  k.ibox('glow', 0xfff1cf, 18, 2.76, 53.8, 11, .05, .9);
  t.sign(roundelSign('182  483  N18', {bg: '#0f1c66', paper: '#f4f2ea'}), 18, 2.08, 52.92, 4.2, 1.72, Math.PI);
  t.sign(wayfinding('University of Westminster', {bg: '#175648', arrow: '←', mode: 'STOP BB', ratio: 5.6}), 18, 1.28, 52.92, 4.4, .8, Math.PI);
  t.bench(21.5, 53.2, Math.PI / 2);
  // A 182 passes the campus stop, running between Brent Cross and Harrow Weald.
  const passing = buildBus('182', 'Harrow Weald');
  passing.rotation.y = Math.PI / 2;
  passing.position.set(-24, .02, -49.6);
  k.group.add(passing);
  const passingCar = buildUKCar('saloon', 0x8e979d);
  passingCar.rotation.y = -Math.PI / 2;
  passingCar.position.set(22, .02, -49.4);
  k.group.add(passingCar);

  // ---- Harrow Campus ---------------------------------------------------------
  // The present Harrow campus was formally reopened after redevelopment in
  // 1995; its documented college predecessor began on this site in 1954 and
  // opened in 1961. The exact visible arrangement remains an estimated model.
  t.slab(M.paving,-40,40,54,56.2,.012,.12);            // campus forecourt
  // Upper storeys bridge the entrance; ground bays flank the glazed doors.
  t.block(M.buff, -34, 34, 56.2, 94.2, 4.6, 11.4);
  // Reveal and cap both terminate at the jambs. Each bay is one sheet;
  // the old solid brick backing and the second inner glass wall are gone.
  for(const side of [-1,1]) {
    for (const [a,b,sill] of [[1.6,8,.15],[8,34,.86]]) {
      const x=side*(a+b)/2, w=b-a;
      t.wall(x-w/2,x+w/2,56.2,56.65);
      k.box(M.buff,x,sill/2,56.43,w,sill,.46);
      k.box(M.stone,x,sill-.05,56.4,w,.105,.65);
      t.doors.window(x,56.45,w,sill,3.54,false,2.4);
      k.box(M.buff,x,3.955,56.43,w,.83,.46);
    }
    k.box(M.ivory,side*33.89,2.18,57.55,.22,4.36,2.4);
    t.wall(side*33.78,side*34,56.2,58.8);
  }
  t.block(M.stone, -34, 34, 55.9, 56.2, 4.3, 4.9);
  t.block(M.stone, -34, 34, 55.9, 56.2, 8.9, 9.3);
  t.block(M.stone, -34, 34, 55.9, 56.2, 11.1, 11.45);
  t.doors.add('Harrow Campus',0,56.45,3.2,2.72,false,0,0xb8236e);
  t.doors.sheet(0,56.45,3.2,2.88,4.3);
  k.ibox('metal', 0x9ea3a4, 0, 4.5, 56.35, 18.4, .2, .3);
  k.ibox('glow', 0xfff4da, 0, 4.38, 56.7, 3.6, .08, 1.6); // entrance downlight
  // University of Westminster brand uses royal blue and fuchsia; signage and
  // colours follow the institution rather than an arbitrary purple/gold set.
  t.sign(wordmark('UNIVERSITY OF WESTMINSTER', {sub: 'Harrow Campus · Watford Road · Media, Arts & Design', bg: '#1b2452', ink: '#f4f1e8', accent: '#c2187a', ratio: 5}), 0, 7.7, 55.86, 18, 3.6);
  t.sign(wayfinding('London Gallery West · Library',{bg:'#1b2452',arrow:'←',mode:'THE STREET'}),-18,3.91,55.88,5.3,.73);
  t.sign(wayfinding('Reception · The Forum',{bg:'#1b2452',arrow:'→',mode:'THE STREET'}),18,3.91,55.88,5.3,.73);
  t.sign(wayfinding('Watford Road', {bg: '#1d4b34', arrow: '↑', mode: 'BUS 182 483 N18', ratio: 5.8}), 0, 3.38, 56.75, 4.4, .76,Math.PI);

  // The teaching wing's main floor shares the path datum. The three Hall
  // pavilions beyond it each have a walk-in ground floor on this route.
  const h = 4.35;
  t.roof(-34,34,56.45,94,h,'student');
  t.slab(M.wood,-34,34,56.2,94,.02,.22);
  t.block(M.matte,-34,34,56.2,94,h,h+.24);
  for(const x of [-33.89,33.89]) {
    t.wall(x-.11,x+.11,58.7,94);
    k.box(M.ivory,x,h/2,68.45,.22,h,19.5);
    k.box(M.ivory,x,.44,86.1,.22,.88,15.8);
    k.box(M.ivory,x,3.92,86.1,.22,.86,15.8);
    t.doors.window(x,86.1,15.8,.88,3.5,true);
    k.box(M.timber,x,.87,86.1,.44,.08,15.8);
  }
  t.wall(-34,34,93.78,94);
  for(const side of [-1,1]) k.box(M.ivory,side*20,h/2,93.89,28,h,.22);
  t.doors.window(0,93.89,12,.14,4.32,false,2.4);
  k.box(M.granite,0,.07,93.89,12,.14,.25);
  fitCampus(t);
  // Garden paths link three representative slices of student accommodation.
  hallCluster(t);
  horizon(t);
  noticeBoard(k, board('HARROW HALL', ['24-hour reception & security', 'En-suite cluster units · shared kitchens',
    'Laundry (Circuit app) · large TV common room', 'Bicycle storage · car park · landscaped lawns'],
    {bg: '#3e513f', ink: '#f4f1e6', accent: '#c9a35a', ratio: 1.45}), {x: 45.5, s: 91, ry: 0, w: 3.5, h: 1.95});
  for(const px of [57,58,59,60,61,62])k.iring('metal',0x687a7e,px,.5,101,.38,1,0);
  for (const s of [96, 104, 112, 120, 128, 136]) t.lamp(72, s, 4.2);
  // The forum and The Street frontage: an original 1995 campus entrance with
  // the gallery on the left, library beyond and the Forum café to the right.
  t.sign(wordmark('THE STREET', {sub: 'Reception · London Gallery West ← · Library ↑ · Forum →', bg: '#1b2452', ink: '#f4f1e8', accent: '#c2187a', ratio: 5.2}), 0, 5.0, 55.9, 14, 1.65);
  // "The Street" runs straight from the Watford Road entrance: reception on
  // the right, London Gallery West to the left, the Harrow Library & Student
  // Centre behind it, Smoke Radio/Smoke TV and The Forum café on the right.
  // Room positions and sizes are representative, not a survey drawing.
  k.box(M.timber,0,h,75,15.8,.1,37.5);
  for(let i=-22;i<=22;i++) k.box(M.timber,i*.34,h-.09,75,.078,.16,37.5);
  for(const x of [-5.25,-2.53,2.53,5.25])for(const s of [61,70,79,88])
    k.ibox('glow',0xfff0d7,x,h-.18,s,.073,.04,7.8);
  t.slab(M.ketley, -7.6, 7.6, 58.4, 93.6, .03, .012);
  // Hanging wayfinding over the entrance.
  t.sign(wordmark('THE STREET', {sub: 'Reception · London Gallery West ← · Library ↑ · The Forum →', bg: '#1b2452', ink: '#f4f1e8', accent: '#c2187a', ratio: 5.2}), 0, 3.72, 62.6, 9.6, 1.84);
  // Reception desk and visitors' sign-in point.
  k.box(M.timber, 4.4, .92, 68.6, 4.8, .12, 1.1);
  k.ibox('satin', 0xe8e2d4, 4.4, 1.08, 68.6, 4.4, .08, .9);
  for (const x of [2.45, 6.35]) k.ibox('metal', 0x2d2a28, x, .45, 69.0, .12, .88, .12);
  k.ibox('satin', 0x151a1e, 4.4, 1.44, 69.05, 1.5, .55, .08);
  t.wall(2, 6.8, 68.1, 69.1);
  k.ibox('matte',0x1b2452,4.4,2.72,72.3,6.8,1.8,.08);
  t.sign(wordmark('HARROW', {sub:'Reception · The Street · Visitors sign in',bg:'#1b2452',ink:'#f6f1e4',accent:'#c2187a',ratio:4.2}),4.4,2.72,72.19,6.6,1.6);
  // Campus directory board in the corridor.
  noticeBoard(k, board('HARROW CAMPUS', [
    'London Gallery West · left past reception',
    'Harrow Library & Student Centre · ahead',
    'Smoke Radio / Smoke TV · right',
    'The Forum refectory & café · rear right',
    'Students’ Union · E Block',
    'Multi-faith room · F Block'
  ], {bg: '#1b2452', ratio: 1.35}), {x: 7.82, s: 66.4, ry: -Math.PI / 2, w: 3.4, h: 2.3, posts: false, solid: false});
  t.bench(-6.4, 65.2, Math.PI / 2);
  t.bin(-6.8, 67.2);

  // London Gallery West: the main gallery is just inside the main entrance to
  // the left, past reception. Works shown are original abstract canvases.
  t.block(M.ivory,-8,-7.8,56.5,68.5,0,h); t.wall(-8,-7.8,56.5,68.5);
  t.block(M.ivory, -8, -7.8, 72.5, 78, 0, 4.5); t.wall(-8, -7.8, 72.5, 78);
  k.box(M.matte, -7.9, 3.95, 70.5, .22, 1.1, 4);
  t.block(M.ivory, -34, -8, 78, 78.2, 0, 4.5); t.wall(-34, -8, 78, 78.2);
  const artFrames = [
    [-33.64, 2.3, 62.5, 2.6, 1.9, Math.PI / 2, 'A2', 'Mixed media'],
    [-33.64, 2.3, 67.0, 2.2, 2.4, Math.PI / 2, 'Sound', 'Four channels'],
    [-33.64, 2.3, 72.0, 2.6, 1.9, Math.PI / 2, 'Film', 'Loop 12 min'],
    [-33.64, 2.2, 76.0, 2.0, 2.0, Math.PI / 2, 'Print', 'Screenprint'],
    [-8.06, 2.3, 64.0, 2.2, 1.7, -Math.PI / 2, 'Design', 'Type specimen'],
    [-8.06, 2.3, 67.0, 1.8, 2.2, -Math.PI / 2, 'Photo', 'Harrow at dusk'],
    [-8.06, 2.3, 75.2, 2.4, 1.8, -Math.PI / 2, 'Moving image', 'Single screen']
  ];
  for (const [fx, fy, fs, fw, fh, fry, title, sub] of artFrames) {
    k.ibox('satin', 0x15181a, fx + (fry > 0 ? -.03 : .03), fy, fs, .08, fh + .16, fw + .16);
    t.sign(exhibition(title,sub,Math.floor(fs*2)),fx + (fry>0?.02:-.02),fy,fs,fw,fh,fry);
  }
  for (const [sx, ss, kind] of [[-24, 63.2, 1], [-20, 68.2, 2], [-25, 73.6, 3]]) {
    k.ibox('matte', 0xf1ede4, sx, .5, ss, 1.1, 1.0, 1.1);
    if (kind === 1) k.icone('satin', 0x3f6f8e, sx, 1.55, ss, .38, 1.1);
    else if (kind === 2) k.iball('satin', 0xc2574e, sx, 1.42, ss, .74, .86, .74);
    else k.iring('satin', 0x353e46, sx, 1.48, ss, .45, 1, 0);
    k.solid(sx, ss, .62, .62);
  }
  k.ibox('metal', 0x2e3336, -20, 4.22, 63.2, 22, .08, .12);
  for (const lx of [-29, -24, -19, -14]) {
    k.ibox('satin', 0x1f2225, lx, 4.12, 63.2, .12, .16, .12);
    k.ibox('glow', 0xffe6b8, lx, 4.0, 63.2, .1, .08, 1.0);
  }
  t.sign(wayfinding('LONDON GALLERY WEST', {bg: '#1b2452', arrow: '←', mode: 'FREE', ratio: 5.4}), -7.72, 3.5, 70.5, 4.8, .92, Math.PI / 2);
  t.sign(wayfinding('Project Space', {bg: '#1b2452', arrow: '↑', mode: 'GALLERY', ratio: 5.4}), -7.72, 2.75, 74.6, 3.6, .7, Math.PI / 2);
  t.bench(-16, 61.2, Math.PI);

  // Harrow Library & Student Centre: stacks perpendicular to the entry, study
  // tables, self-service kiosks and a quiet reading room.
  t.block(M.ivory, -8, -7.8, 78.2, 83, 0, 4.5); t.wall(-8, -7.8, 78.2, 83);
  t.block(M.ivory, -8, -7.8, 87, 94, 0, 4.5); t.wall(-8, -7.8, 87, 94);
  k.box(M.matte, -7.9, 3.95, 85, .22, 1.1, 4);
  for (const sx of [-29, -25, -21, -17]) {
    k.box(M.timber, sx, 1.02, 86.5, .74, 2.0, 10.6);
    t.wall(sx - .37, sx + .37, 81.2, 91.8);
    for (let b = 0; b < 4; b++) for (let d = 0; d < 16; d++) {
      const col = [0x6a3239, 0x2b4b5e, 0x4d5a33, 0xd8cfb4, 0x8c5a2f][(b + d + sx) & 3];
      if ((b + d + Math.round(sx)) % 3) k.ibox('matte', col, sx + .395, .3 + b * .5, 81.9 + d * .62, .06, .36, .5);
      if ((b + d * 2 + Math.round(sx)) % 4) k.ibox('matte', col, sx - .395, .3 + b * .5, 81.9 + d * .62, .06, .36, .5);
    }
  }
  for (const [tx, ts] of [[-12.6, 82.6], [-12.6, 90.2]]) {
    k.box(M.timber, tx, .74, ts, 2.4, .06, 1.1);
    k.ibox('metal', 0x2c2f31, tx - 1, .37, ts - .4, .06, .74, .06);
    k.ibox('metal', 0x2c2f31, tx + 1, .37, ts - .4, .06, .74, .06);
    k.ibox('metal', 0x2c2f31, tx - 1, .37, ts + .4, .06, .74, .06);
    k.ibox('metal', 0x2c2f31, tx + 1, .37, ts + .4, .06, .74, .06);
    for (const ds of [-.68, .68]) k.ibox('satin', 0x3f4a44, tx, .43, ts + ds, .5, .06, .44);
    k.solid(tx, ts, 1.3, .7);
  }
  k.box(M.timber, -9.6, .76, 90.8, 1.1, .07, 2.6);
  for (const ds of [-.8, .8]) {
    k.ibox('satin', 0x1b2328, -9.6, 1.04, 90.8 + ds, .82, .5, .1);
    k.ibox('glow', 0x8cc8e0, -9.6, 1.05, 90.8 + ds - .06, .7, .4, .02);
    k.ibox('satin', 0x2c3a3f, -9.6, .45, 90.8 + ds + .45, .48, .08, .48);
  }
  k.solid(-9.6, 90.8, .62, 1.3);
  k.ibox('satin', 0x2a3034, -9.2, .65, 82.4, .6, 1.25, .5);
  k.ibox('glow', 0x7fbfe0, -9.2, 1.12, 82.14, .38, .3, .02);
  k.solid(-9.2, 82.4, .35, .3);
  k.ibox('satin', 0x353a3d, -10.4, .42, 88.4, .9, .82, .7);
  k.ibox('glow', 0xcfe6ea, -10.4, .84, 88.4, .8, .03, .6);
  t.wall(-10.9, -9.9, 88.05, 88.75);
  t.sign(wayfinding('HARROW LIBRARY', {bg: '#3a2a5e', arrow: '←', mode: 'STUDENT CENTRE', ratio: 5.6}), -7.72, 3.5, 85, 5.4, .94, Math.PI / 2);
  t.sign(wayfinding('QUIET STUDY', {bg: '#3a2a5e', arrow: '↑', mode: 'SILENT', ratio: 5.6}), -21, 2.6, 93.66, 4.4, .78, 0);
  t.sign(poster('HARROW LIBRARY', 'Opening hours · Mon–Sun'), -30, 2.6, 93.66, 2.4, 1.5);
  t.sign(poster('STUDY ROOMS', 'Book a group room online'), -14.8, 2.6, 93.66, 2.4, 1.5);

  // Smoke Radio and Smoke TV: student media studios behind glazed viewing walls.
  for(const [a,b] of [[56.5,60.7],[62.9,74.1],[76.3,78]]) {
    t.wall(7.96,8.08,a,b);
    t.doors.window(8.02,(a+b)/2,b-a,.08,h,true);
  }
  t.block(M.ivory, 8.2, 34, 69.2, 69.5, 0, 4.5); t.wall(8.16, 34, 69.2, 69.5);
  // Radio studio.
  k.box(M.timber, 12.4, .86, 64.6, 1.5, .1, 4.6);
  k.ibox('satin', 0x20262b, 12.4, 1.02, 64.6, 1.2, .22, 4.2);
  for (let i = 0; i < 8; i++) k.ibox('glow', i % 3 ? 0x62d3a0 : 0xf0b34a, 11.86, 1.1, 62.8 + i * .5, .04, .06, .3);
  for (const ds of [-1.4, 1.4]) {
    k.ibox('satin', 0x151a1e, 11.2, 1.44, 64.6 + ds, .62, .52, .16);
    k.ibox('glow', 0x7ec8f2, 11.19, 1.44, 64.6 + ds, .05, .4, .5);
    k.ibox('satin', 0x151a1e, 13.4, 1.28, 64.6 + ds, 1.2, .06, .5);
  }
  k.irod('metal', 0x3a4146, 15.2, .02, 62.8, 15.2, 1.7, 62.8, .045);
  k.irod('metal', 0x3a4146, 15.2, 1.7, 62.8, 13.8, 1.55, 63.9, .04);
  k.icyl('metal', 0x22272b, 13.65, 1.5, 64.05, .09, .25, 0, 0, Math.PI / 2);
  k.ibox('glow', 0xff4a3a, 8.2, 3.96, 65.2, .18, .18, .58);
  t.sign(label('ON AIR',{bg:'#7a121b',ink:'#fff5ea',ratio:3.2}),7.84,2.85,65.2,1.6,.47,-Math.PI/2);
  for (let i = 0; i < 6; i++) for (let j = 0; j < 3; j++) k.ibox('matte', 0x2e3438, 32.8, 1.2 + j * .62, 61.4 + i * .62, .12, .5, .52);
  k.box(M.timber, 28, .7, 67.8, 4, .08, 1.2);
  for (let i = 0; i < 14; i++) k.ibox('matte', [0x7b2f2f, 0x2f4e66, 0xc9b27e, 0x3f5a44][i & 3], 26.4 + i * .26, .78, 67.8, .22, .1, 1.05);
  plant(k, 10.3, 60.2, .9);
  t.sign(wayfinding('SMOKE RADIO', {bg: '#1b2452', arrow: '', mode: 'ON AIR', ratio: 5.2}), 7.88, 3.5, 65.2, 4.6, .88, -Math.PI / 2);
  t.sign(wayfinding('SMOKE TV', {bg: '#1b2452', arrow: '', mode: 'STUDIO 2', ratio: 5.2}), 7.88, 3.5, 73.8, 4.6, .88, -Math.PI / 2);
  // Television studio with green screen, cameras, lighting and edit bay.
  k.ibox('matte', 0x2f6b3f, 31.6, 2.1, 73.8, .14, 4.0, 7.4);
  k.ibox('matte', 0x2f6b3f, 29.2, .1, 73.8, 4.8, .16, 7.4);
  for (const s of [71, 73.8, 76.6]) k.ibox('glow', 0xfff6de, 13.6, 4.12, s, 7.8, .06, .14);
  for (const x of [10, 12.4, 14.8]) k.ibox('glow', 0xfff6dc, x, 4.12, 70.2, .12, .06, 6.8);
  k.icyl('metal', 0x262b2e, 15.4, .82, 73.4, .05, 1.64);
  k.ibox('satin', 0x11171a, 15.4, 1.76, 73.4, .44, .36, .56);
  k.irod('metal', 0x262b2e, 15.4, 1.64, 73.4, 15.0, 1.36, 73.4, .03);
  k.icyl('metal', 0x262b2e, 12.8, .82, 71.4, .05, 1.64);
  k.ibox('satin', 0x11171a, 12.8, 1.76, 71.4, .44, .36, .56);
  k.box(M.timber, 24.2, .78, 71.6, 4.2, .08, 1.2);
  for (const x of [22.8, 25.6]) {
    k.ibox('satin', 0x151a1e, x, 1.12, 71.6, 1.5, .9, .5);
    k.ibox('glow', 0x7ec8f2, x, 1.14, 71.33, 1.34, .74, .02);
  }
  for (const x of [22.6, 25.4]) {
    k.ibox('satin', 0x22282b, x, .48, 70.3, .52, .07, .52);
    k.ibox('metal', 0x4f575c, x, .24, 70.3, .06, .46, .05);
  }
  k.ibox('matte', 0x4b3e2e, 21.4, 2.9, 78.0, 4.4, 2.6, .12);
  t.sign(poster('SMOKE TV', 'Studio 2 · Live'), 21.4, 2.95, 77.92, 3.2, 2.0);
  plant(k, 10.2, 76.8, .8);

  // The Forum: Harrow's large shared refectory and social space, with the
  // café servery, loose tables and stepped seating popular with students.
  t.block(M.ivory, 8, 8.16, 78, 83.6, 0, 4.5); t.wall(8, 8.16, 78, 83.6);
  t.block(M.ivory, 8, 8.16, 87.6, 94, 0, 4.5); t.wall(8, 8.16, 87.6, 94);
  k.box(M.matte, 7.9, 3.95, 85.6, .24, 1.1, 4);
  t.block(M.ivory, 8, 34, 79.9, 80.2, 0, 4.5); t.wall(8, 34, 79.9, 80.2);
  k.box(M.timber, 21, 1.04, 91.5, 19.6, .16, 1.5);
  k.ibox('satin', 0xd6cfbd, 21, .52, 91.5, 19.6, 1.0, 1.5);
  for (const x of [13, 17, 21, 25, 29]) {
    k.ibox('glow', 0xffc873, x, 1.14, 91.2, 1.8, .05, .5);
    k.ibox('metal', 0x8f9498, x, 1.12, 90.72, 2.2, .04, .06);
  }
  t.clearGlass(12.4,29.6,90.88,90.96,1.26,1.7);
  for (const x of [12, 27.5]) {
    k.ibox('satin', 0x151a1e, x, 1.52, 91.2, .9, .6, .5);
    k.ibox('glow', 0xa6d8f0, x, 1.52, 90.94, .72, .42, .02);
  }
  k.ibox('satin', 0x3d4448, 16.2, 1.38, 91.4, .8, .7, .55);
  k.ibox('glow', 0xff4a3a, 16.2, 1.68, 91.1, .42, .08, .02);
  t.wall(11, 31.2, 90.6, 92.4);
  for (const [mx, title, sub] of [[14.4, 'COFFEE', 'Espresso · filter'], [21, 'HOT FOOD', 'Today’s menu'], [27.6, 'COLD', 'Salads · snacks']]) {
    t.sign(board(title, [sub, 'Snap account or card', 'Allergens at the till'], {bg: '#1b2452', ink: '#f4f1e8', accent: '#c2187a', ratio: 1.25}), mx, 3.0, 93.66, 4.6, 2.1);
  }
  // Loose furniture.
  for (const [tx, ts, tw, td, ry] of [[13.6, 84.4, 2.4, 1.05, 0], [18.2, 88.2, 2.4, 1.05, 0], [24.0, 84.0, 2.2, 1.05, .5], [15.4, 81.8, 2.0, .95, 0]]) {
    k.box(M.timber, tx, .74, ts, tw, .06, td, ry);
    for (const dx of [-1, 1]) k.ibox('metal', 0x2a2e31, tx + dx * (tw / 2 - .2), .36, ts, .07, .72, td * .7, ry);
    k.solid(tx, ts, tw / 2 + .15, td / 2 + .45);
    for (const side of [-1, 1]) for (const dx of [-.5, .5]) {
      const cxs = tx + dx * (tw / 2) * Math.cos(ry) + side * (td / 2 + .42) * Math.sin(ry);
      const css = ts + dx * (tw / 2) * Math.sin(ry) - side * (td / 2 + .42) * Math.cos(ry);
      k.ibox('satin', 0x3d4c42, cxs, .44, css, .44, .06, .42, ry);
      k.ibox('satin', 0x3d4c42, cxs, .72, css + side * .18, .42, .5, .05, ry);
      for (const lx of [-.16, .16]) for (const ls of [-.14, .14]) k.ibox('metal', 0x252a2d, cxs + lx, .22, css + ls, .035, .44, .035);
    }
  }
  roundTable(k, 20.6, 82.2, .62, .74);
  for (const a of [.3, 2.5, 4.6]) stool(k, 20.6 + Math.cos(a) * .95, 82.2 + Math.sin(a) * .95, 0x5b7e69, .46);
  roundTable(k, 23.8, 88, .62, .74);
  for (const a of [.3, 2.5, 4.6]) stool(k, 23.8 + Math.cos(a) * .95, 88 + Math.sin(a) * .95, 0x5b7e69, .46);
  // Stepped timber seating with soft beanbags against the east wall.
  for (let i = 0; i < 4; i++) {
    k.box(M.timber,27.6+i*.85,.24+i*.22,85.4,.85,.44+i*.44,7);
    k.ibox('satin',0x664c35,27.16+i*.85,.43+i*.44,85.4,.03,.065,7);
    k.ibox('matte', 0xc71b76, 27.6 + i * .85, .48 + i * .44, 82.7, 1.0, .12, .9);
    k.ibox('matte', 0x2b4c7c, 27.6 + i * .85, .48 + i * .44, 86.2, 1.0, .12, .9);
    k.iball('fabric', i % 2 ? 0x2f6f8f : 0xc71b76, 27.6 + i * .85, .72 + i * .44, 84.4, .82, .62, .8);
  }
  t.wall(27.05,30.6,81.85,88.95);
  plant(k, 32.4, 89.2, 1.2);
  t.sign(wordmark('THE FORUM', {sub: 'Refectory · Forum Café', bg: '#1b2452', ink: '#f4f1e8', accent: '#c2187a', ratio: 4.4}), 21, 3.2, 80.32, 6.8, 1.5, Math.PI);
  t.sign(wayfinding('THE FORUM', {bg: '#1b2452', arrow: '→', mode: 'REFECTORY', ratio: 5.6}), 7.86, 3.5, 85.6, 5.2, .9, -Math.PI / 2);
  t.sign(poster('HARROW','Studios open till 21:00'),-6.92,2.4,93.66,1.6,1.4);
  t.sign(poster('CRIT','Review wall · pin work before 10:00'),6.92,2.4,93.66,1.6,1.4);
  t.bin(-6.4, 88.4);
  // Upper storeys: two teaching floors behind deep stone floor bands, glazed
  // only outside the central wordmark bay, under a pitched standing-seam roof
  // with rooflights. There is no evidence for a sawtooth roof here.
  for (const y of [6.25, 10.25]) {
    for (const x of Array.from({length: 19}, (_, i) => -30 + i * 3.3)) {
      if (Math.abs(x) < 12.5) continue;
      k.box(M.glassDark, x, y, 56.12, 2.3, 1.5, .12);
      k.ibox('metal', 0x8d9294, x - 1.22, y, 56.05, .1, 1.62, .24);
    }
    k.ibox('metal', 0x8d9294, 0, y + .79, 56.01, 69, .1, .26);
    k.ibox('metal', 0x8d9294, 0, y - .79, 56.01, 69, .1, .26);
  }
  for (const side of [-1,1]) for (let x=10.6;x<34;x+=5.2)
    k.box(M.buff,side*x,2.23,56.19,.25,4.46,.38);
  const roofRise = 2.6, roofHalf = 18, roofAng = Math.atan2(roofRise, roofHalf);
  k.push('satin', 0x565b60, 'box', 0, 12.7, 67, 69.6, .28, 19.0, roofAng, 0, 0);
  k.push('satin', 0x565b60, 'box', 0, 12.7, 85, 69.6, .28, 19.0, -roofAng, 0, 0);
  k.ibox('satin', 0x4a4f54, 0, 14.06, 76, 69.8, .16, .62);
  for (const x of [-24, -8, 8, 24]) {
    k.push('gloss', 0x334a57, 'box', x, 12.8, 67, 9.6, .07, 2.7, roofAng, 0, 0);
    k.push('gloss', 0x334a57, 'box', x, 12.8, 85, 9.6, .07, 2.7, -roofAng, 0, 0);
  }
  for (const x of [-31, 31]) {
    k.ibox('satin', 0x8b9094, x, 12.0, 84.8, 2.2, 1.5, 2.4);
    k.ibox('metal', 0x5f676c, x, 12.85, 84.8, 1.4, .3, 1.4);
  }
  t.sign(wordmark('HARROW CAMPUS', {sub: 'Redeveloped and formally reopened in 1995', bg: '#3b3f46', ink: '#f2efe6', ratio: 5.2}), -27, 4.95, 56.06, 8.6, 1.65);
  // Campus totem, cycle stands and pedestrian lighting on the forecourt.
  k.icyl('metal', 0x4a5155, -13.5, 1.65, 55.5, .07, 3.3);
  t.sign(wordmark('HARROW', {sub: 'University of Westminster', bg: '#1b2452', ink: '#f4f1e8', accent: '#c2187a', ratio: 4.6}), -13.5, 3.15, 55.42, 2.6, 1.1);
  for (const x of [13, 15.4, 17.8, 20.2]) k.iring('metal', 0x687a7e, x, .5, 55.3, .38, 1, 0);
  t.bin(-7.4, 55.2);
  t.lamp(-22, 55, 4.6); t.lamp(22, 55, 4.6);

  // ---- locals ----------------------------------------------------------------
  t.person('steward', -28.15, 6.6, 'Station staff · Stand behind the yellow line, please.', {yaw: -Math.PI / 2});
  t.person('tourist', -14.6, 4.2, 'Visitor · Is this the way to Baker Street?', {yaw: -Math.PI / 2});
  t.person('shopper', -12.6, 9, 'Waiting for the H18.');
  t.person('student', 2, 31, 'Student · The playing fields are right — the campus is across Watford Road.');
  t.person('jogger', 24, 40.6, 'Runner · Two laps of the pitches before lectures.', {patrol: {x0: 8, x1: 30, s0: 25, s1: 43}});
  t.person('parent', -42.6, 31.8, 'Parent · The playground is beside the pavilion.', {yaw: Math.PI / 2});
  t.person('student', 5.4, 44.8, 'Student · The Harrow campus is straight across Watford Road.', {yaw: 0});
  t.person('student', 14.8, 53.2, 'Student · The 182 goes straight to Wembley Park.', {yaw: Math.PI});
  t.person('teacher', 4.4, 70.1, 'Reception · The Street · Visitors sign in here.', {yaw: 0});
  t.person('student', -18, 71.4, 'Gallery assistant · London Gallery West is free entry.', {yaw: Math.PI / 2});
  t.person('student', -13.4, 86.4, 'Library · The reading room and study tables are open.', {yaw: Math.PI / 2});
  t.person('student', 4, 64.4, 'Film student · Smoke TV is recording in Studio 2 today.', {yaw: -Math.PI / 2});
  t.person('student', 10.6, 82.4, 'Student · The beanbags on the steps go quickly.', {yaw: 0});
  t.person('employee', 20, 92.6, 'Forum Café · Last hot food at four.', {yaw: Math.PI});
  t.person('student', 4.6, 88.2, 'Student · The Forum café takes cards and meal plans.', {yaw: Math.PI});

  return t.finish([
    {x: -35.5, s: 5.4, mode: 0, label: 'Metropolitan line · Baker Street'},
    {x: 14.4, s: 53.2, mode: 1, label: 'Bus 182 · Wembley Park'},
    {x: 15.8, s: 14.5, mode: 2, label: 'Black cab rank · Wembley Park'}
  ]);
}


// ---------------------------------------------------------- Heathrow Terminal 5
// Terminal 5A, opened 27 March 2008: a single-span undulating roof over four
// storeys, a 6.5-degree inward-leaning glass facade, a separate frontal
// building and courtyard (bus/taxi below, car park above), arrivals on the
// ground level, departures on level 3 with check-in zones A-J, and security
// beyond which the public cannot pass. Levels are compressed onto one deck.

function terminal5(scene) {
  const t = site(scene);
  const {k, M} = t;
  const animated = [];

  // ---- forecourt, frontal building and courtyard --------------------------
  t.slab(M.asphalt, -64, 64, -30, 22, 0, .3);
  t.slab(M.asphalt, -64, 64, -30, -8, .02, .06);          // perimeter road
  t.slab(M.ketley, -64, 64, -8, 22, .07, .12);            // courtyard paving
  t.slab(M.paving, -64, 64, -8.8, -8, .09, .12);
  for (const s of [-29.4, -8.6]) k.ibox('satin', 0xd8d2c4, 0, .045, s, 126, .03, .18);
  t.roadMark(-62, -6, -20, true); t.roadMark(6, 62, -20, true);
  k.box(M.granite,0,.09,-8,124,.2,.3);
  // Six-level frontal building: bus station and taxi rank at ground level,
  // four short-stay car park decks above and a drop-off roof terrace. It is
  // separated from the main terminal by the courtyard, as at T5.
  for (const side of [-1, 1]) {
    const x0 = side < 0 ? -52 : 22, x1 = side < 0 ? -22 : 52;
    const cx = (x0 + x1) / 2, w = x1 - x0;
    for (const y of [3.3, 6.4, 9.5, 12.6, 15.4]) k.box(M.concrete, cx, y, -2.2, w, .34, 11.2);
    for (const px of [x0, x1]) k.box(M.concrete, px, 7.7, -2.2, .36, 15.4, 11.2);
    for (let x = x0 + .6; x <= x1 - .6; x += 5.8) {
      for (const s of [-5.6, 1.2]) {
        k.icyl('matte', 0x9e9e98, x, 7.7, s, .36, 15.4);
        k.solid(x, s, .38, .38);
      }
    }
    for (const y of [4.85, 7.95, 11.05, 14.15]) {
      k.ibox('metal', 0x8f979b, cx, y, 3.36, w, .42, .14);
      for (let x = x0 + 2.5; x < x1 - 1; x += 6.4) k.ibox('gloss', 0x364653, x, y + .27, 3.42, 4.4, 2.0, .12);
    }
    k.ibox('satin', 0xe0ddd4, cx, 15.62, 3.4, w, .12, .2);
    for (let i = 0; i < 6; i++) {
      const carColour = [0x8c1f24, 0x3c4c5e, 0xd7d5cf, 0x23272a, 0x5d6e62][(i + (side > 0 ? 2 : 0)) % 5];
      k.ibox('satin', carColour, x0 + 5 + i * 5.2, 3.98 + (i % 4) * 3.1, -.4, 3.6, .95, 1.7);
    }
    k.ibox('satin', side < 0 ? 0x1f4d8f : 0x1c2228, cx, 3.3, 4.8, Math.min(10, w - 8), .9, .16);
  }
  t.sign(wayfinding('Bus & coach station', {bg: '#0f1c66', arrow: '←', mode: 'LEVEL 0', ratio: 5.6}), -37, 3.9, 3.52, 6.4, 1.1, Math.PI);
  t.sign(wayfinding('Car park · Levels 1–4', {bg: '#1d2226', arrow: '↑', mode: 'T5', ratio: 5.6}), 37, 3.9, 3.52, 6.4, 1.1, Math.PI);
  t.sign(wayfinding('Taxi rank · Drop-off', {bg: '#1d2226', arrow: '→', mode: 'LEVEL 0', ratio: 5.6}), 37, 2.5, 4.6, 6.4, 1.1, 0);
  // Covered ground walkways and glazed skybridges at Level 5 link the frontal
  // building to the main terminal across the courtyard.
  for (const side of [-1, 1]) {
    const bx = side * 31.5;
    k.box(M.concrete, bx, 4.1, 12.6, 5.2, .26, 19.4);
    for (const s of [4.4, 12.4, 20.6]) for (const dx of [-2.2, 2.2]) k.icyl('metal', 0x565e62, bx + dx, 2.0, s, .11, 4.0);
    k.ibox('glow', 0xfff1cf, bx, 3.92, 12.7, 3.6, .06, 16);
    k.ibox('metal', 0xb4b9bb, bx, 13.4, 12.6, 4.6, .3, 19.4);
    for(const dx of [-2.05,2.05])t.doors.sheet(bx+dx,12.6,18.8,13.6,16.4,true);
    for (let s = 3.4; s <= 21.6; s += 2.6) k.ibox('metal', 0xb0b6b9, bx - 2.14, 15.0, s, .12, 2.9, .14);
    k.ibox('glow', 0xe9f6ff, bx, 16.46, 12.6, 3.4, .08, 18.6);
  }
  // Courtyard: the dancing fountain and 40 London planes in a grove.
  const fountainBob = fountain(k, {x: 0, s: 12, radius: 3.2});
  if (fountainBob) animated.push(fountainBob);
  const planes = [];
  for (let i = 0; i < 40; i++) {
    const col = i % 10, row = Math.floor(i / 10);
    const px = -27 + col * 6 + ((row % 2) * 1.6 - .8);
    const ps = 4.2 + row * 4.4 + ((i % 3) - 1) * .45;
    if (Math.hypot(px, ps - 12) < 5.2 || (Math.abs(px) < 5 && ps > 18.4)) continue;
    planes.push({x: px, s: ps, height: 8.6 + (i % 4) * .8, tone: [0x6d7c4f, 0x7f8754, 0x5e7147][i % 3]});
  }
  for (const [px, ps] of [[-29, 6], [29, 6], [-29.5, 17.5], [29.5, 17.5], [-31, 11.5], [31, 11.5],
    [-7.5, 4.4], [7.5, 4.4], [-9, 20.4], [9, 20.4], [-20, 12], [20, 12]]) {
    if (planes.length >= 40) break;
    planes.push({x: px, s: ps, height: 8.8 + (planes.length % 3) * .7, tone: [0x6d7c4f, 0x7f8754, 0x5e7147][planes.length % 3]});
  }
  // Keep the walk from the courtyard to the sliding portals unobstructed.
  for(const p of planes) {
    if(Math.abs(p.x-10)<1.9&&p.s>10)p.x+=p.x<10?-2.4:2.4;
    k.solid(p.x,p.s,.35,.35);
  }
  k.group.add(foliage(planes, {trunk: 0x8e8d76, crownScale: .92}));
  for (const x of [-24, 24]) k.box(M.granite, x, .12, 13, 10, .2, 8);
  for (const s of [5.2, 12.6, 19.6]) for (const x of [-12, 12]) {
    k.ibox('satin', 0x6d6254, x, .47, s, 1.8, .07, .5);
    k.ibox('satin', 0x51493f, x, .75, s + .24, 1.8, .38, .08);
    k.solid(x, s, .95, .35);
  }
  t.bin(-9, 20.4); t.bin(9, 20.4);
  for (const x of [-42, -18, 18, 42]) t.lamp(x, 19.5, 5.4);

  // ---- terminal shell: six roof sections, leaning glazing -----------------
  const roof = roofShellMesh(scene.surfaces, {width: 98, depth: 56, bays: 6, base: 18.2, rise: 4.4, fall: 1.4});
  roof.position.z = -22;
  roof.name = 't5-roof';
  k.group.add(roof);
  // Steel ribs and tension webs follow the roof profile in fitTerminal().
  // Side walls: steel mullions on a 3 m module with a mid transom.
  for (const side of [-1, 1]) {
    t.doors.sheet(side*48.2,50,56,.04,21.1,true);
    for (let s = 22; s <= 78; s += 3) k.ibox('metal', 0xb4b9bb, side * 48.2, 8.8, s, .22, 17.4, .22);
    k.ibox('metal', 0xb4b9bb, side * 48.2, 8.9, 50, .3, .28, 56);
    k.ibox('metal', 0xb4b9bb, side * 48.2, 17.4, 50, .34, .34, 56);
  }
  // Frontage glazing leans in 6.5 degrees. Four bays leave the Arrivals and
  // Departures door openings clear; steel mullions and transoms follow.
  const lean = 6.5 * Math.PI / 180, frontH = 16.4, leanOut = Math.tan(lean) * frontH;
  for (const [x0, x1] of [[-48.2,-40],[-30,-12],[-12,4],[16,48.2]]) {
    tiltedGlass(k,t.doors.glass,x0,x1,22,frontH,lean);
    for (let x = Math.max(x0, -46); x <= Math.min(x1, 46) + .01; x += 2.15) {
      k.irod('metal', 0xb4b9bb, x, 0, 22, x, frontH, 22 + leanOut, .09);
    }
    for (const y of [5.4, 10.9, 16.2]) {
      k.ibox('metal', 0xb4b9bb, (x0 + x1) / 2, y, 22 + Math.tan(lean) * y, x1 - x0, .22, .24);
    }
  }
  k.box(M.bright, 0, 17.4, 20.0, 99, .34, 4.2);
  k.ibox('glow', 0xf3f6ff, 0, 17.16, 20.3, 92, .07, 2.8);
  for (const x of [-40, -30, 4, 16]) k.ibox('metal', 0xb4b9bb, x, 8.2, 21.55, .42, 16.4, .46);
  t.sign(wordmark('HEATHROW', {sub: 'Terminal 5', bg: '#0a2a5e', ink: '#f4f1e6', accent: '#c8102e', ratio: 4.2}), 0, 19.4, 19.85, 20, 4.76);
  t.sign(wordmark('ARRIVALS', {sub: 'Ground level · Baggage reclaim · Trains · Buses · Taxis', bg: '#102a1c', ink: '#f4f1e6', accent: '#2c7d55', ratio: 5}), -35, 5.2, 21.86, 9.4, 1.9);
  t.sign(wordmark('DEPARTURES', {sub: 'Level 3 · Check-in zones A–J · British Airways · Iberia', bg: '#0a2a5e', ink: '#f4f1e6', accent: '#c8102e', ratio: 5}), 10, 5.2, 21.86, 11.4, 2.3);
  for (const [x0, x1] of [[-40, -30], [4, 16]]) {
    const x=(x0+x1)/2;
    tiltedGlass(k,t.doors.glass,x0,x1,22,frontH,lean,4.1);
    t.doors.add(x<0?'Arrivals':'Departures',x,22.1,3.8,2.95,false,0,0x263967);
    t.doors.sheet(x,22.1,3.8,3.12,4.1);
    for(const [a,b] of [[x0,x-1.9],[x+1.9,x1]]) {
      t.doors.window((a+b)/2,22.1,b-a,.08,4.1);
      t.wall(a,b,21.88,22.33);
    }
    k.ibox('metal', 0xb4b9bb, (x0 + x1) / 2, 4.1, 21.72, x1 - x0 + 1.4, .28, .5);
    k.ibox('glow', 0xfff4da, (x0 + x1) / 2, 3.92, 21.9, x1 - x0 - 1.6, .06, .24);
    for (const x of [x0 + .25, x1 - .25]) k.icyl('metal', 0xb4b9bb, x, 2.05, 21.72, .09, 4.1);
  }
  // Floor, then shafts of daylight falling through the roof folds.
  t.slab(M.stone, -48, 48, 22, 78, .02, .24);
  t.roof(-48.2,48.2,22.1,78,17,'station');
  fitTerminal(t);

  // ---- arrivals hall (ground level) ---------------------------------------
  t.wall(-48, -47.4, 21.8, 78); t.wall(47.4, 48, 21.8, 78);
  t.wall(-47.8, -40, 21.8, 22.4); t.wall(-30, 4, 21.8, 22.4); t.wall(16, 47.8, 21.8, 22.4);
  // Landside connection between check-in and meeting hall; no need to go
  // back out to the plaza. Keep both restricted zones sealed at the rear.
  for(const [a,b] of [[22.2,25.9],[31.1,52.2]]) {
    t.block(M.ivory,-8.2,-7.8,a,b,0,8.4); t.wall(-8.2,-7.8,a,b);
  }
  t.block(M.ivory,-8.2,-7.8,25.9,31.1,3.65,8.4);
  t.wall(-8.2,-7.8,52.2,54.1);
  t.block(M.ivory, -47.8, -8.2, 51.8, 52.2, 0, 9);
  t.wall(-47.8, -8.2, 51.6, 52.2);
  // Two baggage carousels are visible behind the meeting-point glass rail;
  // the public stops at the rail (Arrivals is landside, the belts are not).
  let beltNo = 0;
  for (const belt of [46.7, 49.9]) {
    beltNo++;
    const x0 = -41, x1 = -17, cx = (x0 + x1) / 2, len = x1 - x0;
    for (const ds of [-.65, .65]) {
      k.ibox('satin', 0x2a2f33, cx, .56, belt + ds, len, .24, .58);
      k.ibox('metal', 0x8a9398, cx, .66, belt + ds * 1.1, len, .12, .08);
    }
    for (const ex of [x0, x1]) {
      k.icyl('satin', 0x2a2f33, ex, .56, belt, 1.15, .24);
      k.icyl('metal', 0x8a9398, ex, .68, belt, 1.2, .12);
    }
    for (let x = x0 + 1; x < x1; x += 1.5) k.ibox('matte', 0x3d454a, x, .7, belt - .65, 1.3, .03, .5);
    for (let i = 0; i < 9; i++) {
      const bx = x0 + 3 + i * 2.4;
      k.ibox('satin', [0x394b63, 0x7b2d3a, 0x2f3f33, 0xc9b68f][i & 3], bx, .88, belt + ((i % 3) - 1) * .35, .62, .36, .44, (i % 3 - 1) * .2);
    }
    for (const ex of [x0 + 2, x1 - 2]) k.icyl('metal', 0x8f979b, ex, 2.2, belt, .06, 4.4);
    t.sign(label('BELT ' + (4 + beltNo) + '  ·  BAGGAGE RECLAIM', {bg: '#101a26', ink: '#f4c542', ratio: 4.6}), cx, 4.25, belt - .06, 5.6, 1.2, 0);
  }
  t.clearGlass(-46, -10, 42.94, 43.04, .3, 3.5);
  k.ibox('metal', 0x8f979b, -28, 1.06, 43, 36.4, .08, .1);
  for (let x = -46; x <= -10; x += 2.4) k.icyl('metal', 0x7d8589, x, .53, 43, .04, 1.06);
  t.wall(-48,-8,42.8,43.2);
  for(const x of [-47,-9])k.box(M.metal,x,.86,43,2,1.72,.24);
  t.sign(label('MEETING POINT', {bg: '#102a1c', ink: '#f4f1e6', ratio: 5}), -28, 2.55, 42.84, 5.4, 1.08, 0);
  t.sign(wordmark('ARRIVALS', {sub: 'Ground level · Meeting point · Baggage reclaim', bg: '#102a1c', ink: '#f4f1e6', accent: '#2c7d55', ratio: 4.8}), -28, 5.2, 42.82, 11.5, 2.4);
  // Stairs beneath an ETFE-lit portal down to Heathrow Express and the
  // Piccadilly line (the station is directly beneath the terminal).
  k.box(M.dark, -42.8, .03, 28.2, 6.4, .06, 7.0);
  for (let i = 0; i < 8; i++) k.ibox('satin', 0x6a7277, -42.8, .48 - i * .14, 26.2 + i * .75, 5.4, .12, .72);
  for (const dx of [-2.75, 2.75]) {
    t.clearGlass(-42.8 + dx - .04, -42.8 + dx + .04, 24.8, 31.8, .2, 1.1);
    k.ibox('metal', 0x9aa2a6, -42.8 + dx, 1.12, 28.3, .08, .08, 7.2);
  }
  t.wall(-46.2, -39.4, 24.6, 31.9);
  for (const dx of [-3.4, 3.4]) k.ibox('metal', 0x3e474c, -42.8 + dx, 2.4, 32, .32, 4.8, .32);
  k.ibox('metal', 0x3e474c, -42.8, 4.72, 32, 7.1, .32, .34);
  t.sign(roundelSign('HEATHROW T5'), -42.8, 3.95, 31.82, 3.4, 1.3);
  t.sign(wordmark('TRAINS', {sub: 'Heathrow Express · Piccadilly line · Way down', bg: '#0f1c66', ink: '#f4f1e6', ratio: 4.8}), -42.8, 2.55, 31.82, 5.4, 1.35);
  // Arrivals information desk, café counter and airport seating.
  k.box(M.timber, -25, .88, 26.4, 4.6, .12, 1.1);
  k.ibox('satin', 0xd8d2c2, -25, .5, 26.4, 4.8, .9, 1.3);
  k.ibox('glow', 0x8ec6e2, -25, 1.22, 26.1, 1.3, .45, .05);
  t.wall(-27.4, -22.6, 25.7, 27.1);
  t.sign(wordmark('INFORMATION', {sub: 'Terminal 5 · Arrivals', bg: '#102a1c', ink: '#f4f1e6', accent: '#2c7d55', ratio: 4.6}), -25, 3.4, 26.0, 5.0, 1.2);
  k.box(M.timber, -46.8, .92, 38, 1.2, .12, 8.4);
  k.ibox('satin', 0xd0c9b9, -46.8, .46, 38, 1.3, .9, 8.6);
  for (const s of [35.5, 38, 40.5]) {
    k.ibox('satin', 0x161b1f, -46.8, 1.28, s, .72, .68, 1.9);
    k.ibox('glow', 0xffd792, -46.34, 1.38, s, .05, .36, 1.4);
    k.ibox('metal', 0x8f9498, -47.1, 1.15, s, .4, .08, 2.0);
  }
  t.wall(-47.5, -46.1, 33.6, 42.4);
  t.sign(wordmark('ARRIVALS CAFÉ', {sub: 'Coffee · sandwiches · snacks', bg: '#3a2b21', ink: '#f4efe4', ratio: 4.8}), -46.12, 3.0, 38, 5.4, 1.25, Math.PI / 2);
  for (const s of [34.8, 37.8]) {
    for (let x = -31; x <= -19; x += 2.4) {
      k.ibox('satin', 0x2f3d46, x + .55, .46, s, 1.08, .1, .52);
      k.ibox('satin', 0x2f3d46, x + .55, .8, s + .23, 1.08, .6, .08);
      k.ibox('metal', 0x7d8489, x + .55, .22, s, 1.04, .44, .12);
    }
    k.solid(-25, s + .1, 6.2, .45);
  }
  // Flight arrivals board fixed to the hall partition.
  const arrivalsRows = [
    ['10:05', 'New York JFK', 'Landed · Belt 5', '#7edc9a'],
    ['10:20', 'Dubai', 'Landed · Belt 6', '#7edc9a'],
    ['10:45', 'Glasgow', 'At carousel', '#f4c542'],
    ['11:10', 'Madrid', 'On time', '#9fb1c4'],
    ['11:35', 'Hong Kong', 'In flight', '#9fb1c4']
  ];
  k.ibox('matte', 0x10161d, -8.26, 4.7, 37, .16, 4.7, 9.4);
  t.sign(flightBoard(arrivalsRows, {header: 'ARRIVALS  ·  TERMINAL 5', bg: '#0d141c', ratio: 1.95}), -8.36, 4.7, 37, 9, 4.6, -Math.PI / 2);
  t.sign(wayfinding('Way out   ·   Trains & taxis',{bg:'#ffd234',ink:'#171819',mode:'T5',arrow:'↑'}),-35,3.72,23.4,6.8,1.08,Math.PI);
  for (const [s, labelText] of [[30.6, 'Baggage reclaim  ·  Belts 5–6'], [38.5, 'Trains  ↓  Heathrow Express · Piccadilly line'], [44.4, 'Way out  ↑  Buses · Taxis · RailAir']]) {
    t.sign(wayfinding(labelText, {bg: '#102a1c', arrow: '', mode: 'T5', ratio: 5.6}), -28, 3.5, s, 9.5, 1.5, 0);
  }

  // ---- departures hall (level 3) -----------------------------------------
  const deps = [
    ['08:10', 'New York JFK', 'Boarding', '#7edc9a'],
    ['08:30', 'Glasgow', 'Final call', '#f4c542'],
    ['08:55', 'Madrid', 'On time', '#f4c542'],
    ['09:20', 'Dubai', 'On time', '#f4c542'],
    ['09:45', 'Hong Kong', 'Delayed 15 min', '#e05a4a'],
    ['10:15', 'Los Angeles', 'On time', '#f4c542']
  ];
  // British Airways and Iberia are the terminal's airlines.
  t.sign(wordmark('BRITISH AIRWAYS', {sub: 'Check-in zones A–J · Iberia also checks in here', bg: '#1b2a5e', ink: '#f4f1e6', accent: '#c8102e', ratio: 5}), -7.78, 6.4, 28.5, 9.8, 2.05, Math.PI / 2);
  t.sign(wayfinding('Iberia',{bg:'#1b2a5e',arrow:'→',mode:'CHECK-IN',ratio:5.4}),-7.75,3.1,34,4.4,.8,Math.PI/2);
  // Self-service check-in kiosks against the front wall.
  for (const x of [-6, -4.2, -2.4, -.6, 1.2]) {
    k.ibox('satin', 0x22292e, x, .78, 23.2, .72, 1.56, .5);
    k.ibox('glow',0x6ebfe8,x,1.18,23.46,.52,.52,.02);
  }
  t.wall(-6.5, 1.7, 22.8, 23.6);
  // Five check-in islands carry zones A-J; bag belts, screens and desks.
  const zoneLabels = ['A – B', 'C – D', 'E – F', 'G – H', 'I – J'];
  for (let i = 0; i < 5; i++) {
    const ix = 0 + i * 9.4, cs = 39;
    k.box(M.stone, ix, .44, cs, 5.4, .88, 13.2);
    k.ibox('satin', 0x20262b, ix, .94, cs, 5.9, .12, 13.6);
    for (const side of [-1, 1]) {
      k.ibox('satin', 0x2c3338, ix + side * 2.55, 1.04, cs, 1.1, .1, 12.8);
      k.ibox('satin', 0x14191d, ix + side * 2.22, 1.12, cs, .62, .06, 12.0);
      for (let d = -5.2; d <= 5.2; d += 2.08) {
        k.ibox('satin', 0x1b2226, ix + side * 2.98, 1.42, cs + d, .08, .58, .7);
        k.ibox('glow', 0x7ec8f2, ix + side * 3.02, 1.44, cs + d, .02, .42, .52);
        k.ibox('metal', 0x8f9498, ix + side * 3.04, 1.15, cs + d, .12, .12, .86);
      }
    }
    k.ibox('metal', 0x9297a0, ix, 6.2, cs, .4, .28, 13.4);
    for (const side of [-1, 1]) k.ibox('metal', 0x9297a0, ix + side * 2.7, 6.2, cs, .16, .3, 13.4);
    for (const s of [cs - 6.85, cs + 6.85]) {
      k.ibox('metal', 0x9297a0, ix, 4.9, s, 5.4, .18, .22);
      t.sign(label('CHECK-IN  ' + zoneLabels[i], {bg: '#0a2a5e', ink: '#f4f1e6', ratio: 4}), ix, 4.55, s - .14, 5.0, 1.05, 0);
      t.sign(label('CHECK-IN  ' + zoneLabels[i], {bg: '#0a2a5e', ink: '#f4f1e6', ratio: 4}), ix, 4.55, s + .08, 5.0, 1.05, Math.PI);
    }
    t.wall(ix - 3.05, ix + 3.05, cs - 6.8, cs + 6.8);
  }
  // Giant flight information wall between the doors and check-in.
  const boardTex = flightBoard(deps, {header: 'DEPARTURES  ·  TERMINAL 5  ·  BRITISH AIRWAYS', bg: '#0d141c', ratio: 1.85});
  k.ibox('metal', 0x9297a0, 19.5, 8.9, 28, 12.8, .22, 2.0);
  t.sign(boardTex, 19.5, 8.9, 27.62, 12, 6.5, 0);
  t.sign(boardTex, 19.5, 8.9, 28.38, 12, 6.5, Math.PI);
  for (const dx of [-5.9, 5.9]) k.irod('metal', 0x6b7378, 19.5 + dx, 12.1, 28, 19.5 + dx, 19.4, 28, .07);
  t.sign(wayfinding('Way out   ·   Buses & taxis',{bg:'#ffd234',ink:'#171819',mode:'T5',arrow:'↑'}),10,3.72,23.4,6.8,1.08,Math.PI);
  // Landside shops on the east wall.
  for (const [s0, s1, title, sub] of [[25.5, 34.5, 'CAFÉ', 'Coffee · bakery · hot food'], [36.8, 43.6, 'NEWS & TRAVEL', 'Books · magazines · essentials'], [46.2, 51.6, 'PHARMACY', 'Health · travel goods']]) {
    const cm = (s0 + s1) / 2, len = s1 - s0;
    k.box(M.timber, 46.85, .88, cm, 1.2, .12, len - .6);
    k.ibox('satin', 0xd6cfbd, 46.85, .45, cm, 1.35, .88, len - .6);
    k.ibox('satin', 0x161b1f, 47.1, 1.24, cm, .5, .62, len - 2.4);
    k.ibox('glow', 0xffe2a8, 46.42, 1.5, cm, .05, .08, len - 2.8);
    k.ibox('matte', 0x1b2452, 47.2, 3.3, cm, .18, 1.5, len);
    t.sign(wordmark(title, {sub, bg: '#101826', ink: '#f4f1e8', accent: '#c8102e', ratio: 4.2}), 47.09, 3.3, cm, len - 1.2, 1.3, -Math.PI / 2);
    t.wall(46.3, 47.5, s0, s1);
  }

  // ---- security checkpoint and airside beyond glass -----------------------
  // Security is the public boundary: eight lanes, body scanners, trays and a
  // glazed wall through which the airside lounge, shops and gates are visible.
  t.clearGlass(-7.6, 47.4, 53.95, 54.05, .05, 5.6);
  for (let x = -7.4; x <= 47.4; x += 3.4) k.ibox('metal', 0xb4b9bb, x, 2.85, 53.9, .18, 5.6, .22);
  k.ibox('metal', 0xb4b9bb, 20, 5.65, 53.9, 55.2, .22, .26);
  k.ibox('metal', 0xb4b9bb, 20, .12, 53.9, 55.2, .24, .3);
  t.wall(-8, 48, 53.8, 54.3);
  for (let i = 0; i < 8; i++) {
    const sx = -4.4 + i * 6.4;
    k.ibox('metal', 0x8f9498, sx, .78, 52.8, .14, 1.56, 2.6);
    k.ibox('satin', 0x20262b, sx, 1.6, 52.8, .42, .3, .46);
    k.ibox('glow', 0x62d3a0, sx, 1.82, 52.56, .3, .08, .02);
    k.ibox('satin', 0x3a4247, sx + 2.4, .52, 52.2, 1.4, .16, .9);
    for (let t2 = 0; t2 < 4; t2++) k.ibox('satin', 0x6d777d, sx + 1.9 + t2 * .3, .64, 52.2, .24, .05, .62);
    k.solid(sx, 52.8, .32, 1.25);
  }
  t.sign(wordmark('SECURITY', {sub: 'Passengers with a boarding pass only · Passport and boarding pass ready', bg: '#7a1520', ink: '#f4f1e6', accent: '#c8102e', ratio: 5.2}), 20, 4.35, 53.72, 13.5, 2.6);
  t.sign(wayfinding('Security', {bg: '#7a1520', arrow: '↑', mode: 'PASSENGERS ONLY', ratio: 5.8}), 20, 6.85, 53.72, 9.6, 1.55);
  // Airside beyond the glass: World Duty Free, café, seating, lounges,
  // Transit to the B and C gates, and gates A1-A23 (A4 and A10 coach gates).
  t.slab(M.carpet, -8, 47.8, 54.3, 78, .075, .1);
  // World Duty Free storefront on the east side.
  k.ibox('matte', 0x181522, 34, 2.2, 58.6, 15, 4.4, .4);
  t.sign(wordmark('WORLD DUTY FREE', {sub: 'Fragrance · Skincare · Spirits · Confectionery', bg: '#181522', ink: '#f3ead6', accent: '#b98a3e', ratio: 5}), 34, 3.35, 58.34, 11.6, 2.6);
  for (let x = 27.5; x <= 40.5; x += 2.1) {
    k.ibox('satin', 0x2a2233, x, 1.05, 57.3, 1.6, 1.9, .7);
    for (let j = 0; j < 4; j++) k.ibox('gloss', [0xd6a64a, 0x9c3b4a, 0x3c6e8f, 0xe6dfd0][j], x, .5 + j * .45, 56.93, 1.16, .3, .04);
    k.ibox('glow', 0xffe3b0, x, 2.32, 57.0, 1.3, .06, .1);
  }
  t.sign(wayfinding('World Duty Free', {bg: '#181522', arrow: '→', mode: 'AIRSIDE', ratio: 5.6}), 47.0, 5.4, 60, 7.4, 1.3, -Math.PI / 2);
  // Airside café on the west side.
  k.box(M.timber, 1.4, .92, 58.6, 11, .12, 1.1);
  k.ibox('satin', 0xd0c9b9, 1.4, .46, 58.6, 11.2, .9, 1.3);
  for (const x of [-2.4, 1.4, 5.2]) {
    k.ibox('satin', 0x1b2328, x, 1.25, 58.2, 2.4, .66, .5);
    k.ibox('glow', 0xffd792, x, 1.34, 57.92, 1.8, .34, .04);
  }
  t.sign(wordmark('CAFÉ · DEPARTURE LOUNGE', {sub: 'Coffee · hot food · seating', bg: '#3a2b21', ink: '#f4efe4', ratio: 5}), 1.4, 3.3, 56.8, 8.6, 1.9);
  // Seating clusters in the airside lounge.
  for (const s of [64.5, 69.0]) for (const x of [8, 18, 28]) {
    k.ibox('satin', 0x2c3a44, x, .46, s, 4.6, .1, 1.05);
    k.ibox('satin', 0x2c3a44, x, .8, s + .46, 4.6, .58, .08);
    k.ibox('metal', 0x7d8489, x, .22, s, 4.4, .44, .14);
  }
  // Two British Airways lounge galleries on the upper levels.
  for (const [x, s, labelText] of [[-3.2, 70, 'BRITISH AIRWAYS LOUNGE'], [41.2, 71, 'BRITISH AIRWAYS LOUNGE']]) {
    k.ibox('satin', 0x6b6258, x, 6.55, s, 8.0, .26, 12.0);
    t.clearGlass(x - 3.95, x + 3.95, s - 5.9, s - 5.8, 6.7, 7.75);
    k.ibox('metal', 0xb0b6b9, x, 7.72, s - 5.82, 8.1, .1, .1);
    for (const dx of [-3.6, 3.6]) k.icyl('metal', 0x7d8489, x + dx, 3.3, s - 5.2, .14, 6.5);
    t.sign(wordmark(labelText, {sub: 'Level 4 · Eligible passengers', bg: '#1b2a5e', ink: '#f4f1e6', accent: '#c8102e', ratio: 5}), x, 8.25, s - 5.8, 6.2, 1.3);
  }
  // Transit (APM) to gates B32-B48 and C52-C66, down from this concourse.
  k.box(M.dark, 4, .08, 74.2, 7.2, .08, 5.2);
  for (const dx of [-3.5, 3.5]) {
    t.clearGlass(4 + dx - .05, 4 + dx + .05, 71.6, 76.8, .3, 1.2);
    k.ibox('metal', 0x9aa2a6, 4 + dx, 1.22, 74.2, .09, .08, 5.4);
  }
  for (let i = 0; i < 8; i++) k.ibox('satin', 0x6a7277, 4, .46 - i * .14, 72.0 + i * .62, 6.0, .12, .6);
  t.sign(wordmark('TRANSIT', {sub: 'B32–B48 · C52–C66 · Way down', bg: '#101826', ink: '#f4f1e6', ratio: 5}), 4, 4.3, 77.2, 5.6, 1.3);
  // Gates along the far glazed wall, A1-A23 (A4 and A10 are coach gates).
  for (const [x, gate] of [[12, 'A1'], [19, 'A4 · COACH'], [26, 'A10 · COACH'], [33, 'A16'], [40, 'A23']]) {
    k.box(M.timber, x, .88, 76.0, 3.6, .12, 1.0);
    k.ibox('metal', 0x8f9498, x, 1.16, 76.6, 3.0, .26, .24);
    k.ibox('glow', 0x7ec8f2, x, 1.42, 76.1, 1.4, .42, .04);
    t.sign(label('GATE ' + gate, {bg: '#0a2a5e', ink: '#f4f1e6', ratio: 4.4}), x, 3.3, 75.6, 2.6, .85);
  }
  t.sign(wayfinding('Gates A1 – A23', {bg: '#0a2a5e', arrow: '↓', mode: 'TRANSIT · B & C', ratio: 5.8}), 26, 5.9, 77.6, 9.4, 1.55);
  // Rear glazing, looking onto the apron and the aircraft.
  t.clearGlass(-48.2,48.2,77.94,78.06,.05,17.2);
  for (let x = -47; x <= 47; x += 3.2) k.ibox('metal', 0xb4b9bb, x, 8.8, 78.12, .22, 17.2, .24);
  k.ibox('metal', 0xb4b9bb, 0, 8.8, 78.12, 95, .26, .28);
  for (const x of [-20, 0, 20]) k.ibox('metal', 0xb4b9bb, x, 8.8, 78.12, .34, 17.2, .34);
  // Apron, BA long-haul aircraft, jet bridge and ground equipment.
  t.slab(M.asphalt, -64, 64, 78, 138, 0, .3);
  for (let x = -60; x <= 60; x += 8) k.ibox('satin', 0xe6c23b, x, .04, 90, 4.4, .012, .16);
  k.ibox('satin', 0xe6c23b, 12, .04, 106, .18, .012, 30);
  const plane = airliner();
  plane.group.scale.setScalar(.62);
  plane.group.rotation.y = Math.PI;
  plane.group.position.set(12, 6.06 * .62, -104);
  k.group.add(plane.group);
  animated.push(plane.update);
  // Jet bridge from the terminal to the aircraft's forward door.
  // The boarding tunnel tracks alongside the nose, then turns inboard to L1.
  k.ibox('satin',0xe2e4e1,8.35,3.98,84.8,2.4,2.55,13.6);
  for(const x of [7.13,9.57])k.ibox('gloss',0x27343d,x,4.14,84.8,.085,1.0,11.8);
  k.ibox('metal',0x7d8489,8.35,1.4,89.6,.38,2.8,.48);
  k.ibox('metal',0x8f9498,8.81,3.98,91.6,3.25,2.55,2.24);
  t.sign(label('A1', {bg: '#0a2a5e', ink: '#f4f1e6', ratio: 2.4}), 12, 5.3, 78.4, 1.8, .76);
  // Ground service equipment and a few cones.
  k.ibox('satin', 0xe0b72f, -9, 1.1, 86.4, 3.8, 1.5, 2.0);
  k.ibox('satin', 0x242b31, -9, 1.7, 87.2, 2.2, 1.2, 1.2);
  for (const dx of [-1.4, 1.4]) for (const ds of [-.7, .9]) k.icyl('matte', 0x17191c, -9 + dx, .36, 86.4 + ds, .34, .72, 0, 0, Math.PI / 2);
  for (let i = 0; i < 5; i++) {
    k.ibox('satin', 0xa9b0b4, -13, .7, 89 + i * 2.2, 1.2, 1.0, 1.9);
    k.icyl('matte', 0x17191c, -13.55, .22, 89 + i * 2.2, .22, .14, 0, 0, Math.PI / 2);
  }
  for (const [cx, cs] of [[2, 87], [4, 89], [22, 84], [25, 86], [7, 96]]) {
    k.icone('satin', 0xe2622b, cx, .32, cs, .22, .64);
    k.ibox('matte', 0xf2efe6, cx, .38, cs, .3, .09, .29);
  }

  // ---- bus, coach and taxi interchange under the frontal building ----------
  for (const [x0, x1] of [[-50, -24], [24, 50]]) {
    k.box(M.granite, (x0 + x1) / 2, .05, -2.2, x1 - x0, .14, 10.6);
    for (let x = x0 + 2; x < x1 - 1; x += 5.2) k.ibox('satin', 0xe6e2d4, x, .13, -2.2, .14, .02, 9.0);
  }
  // Stands for the local routes: 350, 423, 482, 490 and night route N9.
  const bus1 = buildBus('482', 'Southall');
  bus1.position.set(-42.7, .1, 2.2);
  k.group.add(bus1);
  const bus2 = buildBus('350', 'Hayes');
  bus2.position.set(-36.9, .1, 2.2);
  k.group.add(bus2);
  for (const [x, s, title, sub] of [[-46.2, 3.62, 'Bus · 350 423', 'Hayes · Hounslow'],
    [-36.0, 3.62, 'Bus · 482 490 N9', 'Southall · Richmond · Night']]) {
    k.icyl('metal', 0x4b5357, x, 1.5, s - .01, .06, 3.0);
    t.sign(roundelSign(title.split(' · ')[1] || 'T5', {bg: '#0f1c66', paper: '#f4f2ea'}), x, 2.62, s - .08, 2.5, .95, Math.PI);
    t.sign(board(title, [sub, 'London Buses'], {bg: '#0f1c66', ink: '#f4f1e6', ratio: 2.4}), x, 1.72, s - .08, 2.4, .9, Math.PI);
  }
  t.sign(board('BUS & COACH STATION', ['London Buses · 350 423 482 490 N9', 'RailAir coaches to Reading and Woking',
    'Long-distance coaches · National Express', 'Taxis on the east side of the courtyard'], {bg: '#0f1c66', ink: '#f4e9c8', accent: '#e1251b', ratio: 1.5}),
    -27.2, 1.82, 3.5, 4.2, 2.05, Math.PI);
  t.bench(-29.5, 1.2, Math.PI);
  // Taxi rank under the east wing: three black cabs in the queue.
  for (const [tx, ts] of [[30.5, .4], [36.6, 1.2], [42.7, .2]]) {
    const cab = buildUKCar('taxi', 0x101214);
    cab.position.set(tx, .1, -ts);
    k.group.add(cab);
  }
  t.sign(wayfinding('Taxi rank', {bg: '#1d2226', arrow: '↓', mode: 'BLACK CABS', ratio: 5.6}), 36, 3.6, 3.5, 6.6, 1.15, Math.PI);
  t.sign(board('TAXI RANK', ['Black cabs only · Rank marshals on duty', 'Buses & coaches in the west wing',
    'Heathrow Express & Piccadilly line below'], {bg: '#1d2226', ink: '#f2ead6', accent: '#f0c75e', ratio: 1.5}),
    36.2, 1.72, 3.5, 4.0, 2.0, Math.PI);
  for (const x of [30.5, 36.5, 42.5]) k.icyl('metal', 0x34393c, x, .5, 3.05, .05, 1.0);
  k.ibox('metal', 0x6b7378, 36.5, 1.0, 3.05, 12.4, .06, .06);
  // Transport roundel pylon on the plaza by the Arrivals entrance.
  k.icyl('metal', 0xbfc4c6, -22, 1.9, 20.8, .12, 3.8);
  t.sign(roundelSign('HEATHROW T5'), -22, 4.15, 20.7, 3.4, 1.45);
  t.sign(roundelSign('HEATHROW T5'), -22, 4.15, 20.9, 3.4, 1.45, Math.PI);
  t.sign(wordmark('HEATHROW EXPRESS', {sub: 'Paddington in 21 minutes · Underground Piccadilly line', bg: '#5c1633', ink: '#f4f1e6', ratio: 4.8}),
    -22, 2.35, 20.72, 3.6, 1.25);
  t.lamp(-14, 12); t.lamp(30, 12);

  // ---- locals ----------------------------------------------------------------
  t.person('employee', 4.7, 35.2, 'Agent · Passport and boarding pass ready for bag drop, please.', {yaw: -Math.PI / 2});
  t.person('steward', 20, 51.3, 'Security · Passengers only beyond this line.', {yaw: Math.PI});
  t.person('parent', -25.6, 40.4, 'Family · We are meeting the flight from New York at Belt 5.', {yaw: 0});
  t.person('tourist', 15.6, 26.8, 'Traveller · Which check-in zone is British Airways?', {yaw: Math.PI});
  t.person('tourist', -30.4, 29.6, 'Traveller · The Piccadilly line entrance is by Arrivals.', {yaw: -Math.PI / 2});
  t.person('employee', 43.4, 28.6, 'Café · Last hot food before security.', {yaw: Math.PI / 2});
  t.person('tourist', 28, 30.4, 'Passenger · The departure boards are above check-in.', {yaw: Math.PI});
  t.person('couple', 20.4, 61.4, 'Passenger · Gate A16 boards in twenty minutes.', {yaw: 0});
  t.person('employee', -34.6, 3.1, 'Bus driver · 350 to Hayes, boarding now.', {yaw: Math.PI});
  t.person('employee', 36.4, 2.4, 'Taxi marshal · Black cabs leave from this rank.', {yaw: 0});
  t.person('tourist', -41.4, 33.2, 'Traveller · The trains are a short walk down from Arrivals.', {yaw: Math.PI / 2});

  return t.finish([
    {x: -34, s: 33, mode: 0, label: 'Piccadilly line · Green Park'},
    {x: -39.8, s: -1.2, mode: 1, label: 'Bus 482 · Southall'},
    {x: 32.3, s: 2.8, mode: 2, label: 'Black cab rank · Wembley Park'}
  ], animated);
}


// ------------------------------------------------------------- the road and rail
// The journeys out west are compressed but built as real corridors: ballast,
// rails and catenary for the Tube, a carriageway with pavements, lamps and
// front gardens for the bus and the cab. Each call has a lit platform or a
// stop flag so the route readout matches what passes the window.
function corridor(scene, area, rail, cinematic = false, service = '') {
  const t = site(scene);
  const {k, M} = t;
  const calls = cinematic
    ? ['Marylebone Station', 'Old Marylebone Town Hall', 'Baker Street Station', 'Harley Street', 'Regent’s Park Station', 'Great Portland St / Euston Rd', 'Warren Street Station', 'Euston Square Station', 'Euston Station']
    : rail
    ? (area ? ['Green Park', 'Hammersmith', 'Hounslow West', 'Heathrow Terminals 2 & 3'] : ['Preston Road'])
    : service === '482'
    ? ['Southall Broadway', 'Park Avenue', 'Southall Station', 'The Green', 'King Street', 'Hounslow West Station', 'Hatton Cross Station', 'Heathrow Terminal 4', 'Heathrow Terminal 5']
    : area ? ['Hanger Lane', 'Southall', 'Hayes', 'Bath Road', 'Western Perimeter Road'] : service==='182' ? ['Sudbury Court Road','The Green','Northwick Park Hospital'] : ['Preston Road', 'Kenton', 'Watford Road'];
  const length = (calls.length + 1) * (rail ? 220 : 350);
  const s0 = -60, s1 = length + 80, mid = (s0 + s1) / 2, span = s1 - s0;

  t.slab(M.planting, -170, 170, s0, s1, 0, .3);
  if (rail) {
    t.slab(M.asphalt, -7, 7, s0, s1, -.02, .3);
    for (const x of [-2.7, -1.3, 1.3, 2.7]) k.ibox('metal', 0xb8bcba, x, .17, mid, .1, .14, span);
    for (const x of [-2,2]) {
      for(let s=s0;s<s1;s+=.72) k.ibox('satin',0x6b5a45,x,.065,s,3.1,.12,.24);
      for(const dx of [0,Math.sign(x)*1.24]) k.ibox('metal',0x73787b,x+dx,.22,mid,.115,.12,span);
    }
    // Green Park to the Barons Court portal, then the Heathrow approach.
    if(area) for(const [a,b] of [[85,385],[610,s1]]) {
      const centre=(a+b)/2;
      for(const side of [-1,1]) {
        k.box(M.concrete,side*9.5,3.4,centre,.5,6.8,b-a);
        for(let d=a+4;d<b;d+=12) k.ibox('glow',0xfff0c8,side*9.18,5,d,.13,.14,1.6);
      }
      k.box(M.concrete,0,6.9,centre,19,.6,b-a);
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
      k.box(M.concrete, 0, 6.15, s + 46, 19, .8, 3.2);
      t.sign(roundelSign(name, {paper: '#f4f2ea'}), 0, 5.85, s + 44.35, 4, 1.4);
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
  return {group:k.flush(), length, calls};
}

// Lightweight exterior for the chase camera. The full interactive
// interiors belong to rollingStock.js.
function train(met) {
  const k=new InteriorKit(), half=met?1.46:1.315, h=met?3.55:3.13;
  const red=0xc12738, navy=0x172b52, glass=0x213644;
  k.ibox('satin',0xe8e8e4,0,h/2+.24,0,2*half,h-.66,17.6);
  k.ibox('satin',navy,0,.92,0,2*half+.02,.82,17.64);
  k.icyl('satin',0xa8acae,0,h-.51,0,.45,17.6,Math.PI/2);
  k.ibox('metal',0xb7bdbe,0,h-.22,0,2*half-.42,.38,17.6);
  for(const dir of [-1,1]) {
    for(let i=0;i<5;i++) {
      const s=i*3.5-7;
      k.ibox('gloss',glass,dir*(half+.014),h-.98,s, .032,.91,1.92);
      if(i===4) continue;
      for(const d of [-.36,.36]) {
        k.ibox('satin',red,dir*(half+.02),h/2+.12,s+1.75+d,.05,h-.82,.695);
        k.ibox('gloss',glass,dir*(half+.052),h-.98,s+1.75+d,.024,.88,.51);
      }
    }
    k.ibox('satin',red,0,h/2+.15,dir*8.83,2*half-.03,h-.62,.23);
    k.ibox('gloss',glass,0,h-1,dir*8.96,2*half-.37,1.06,.07);
    k.ibox('metal',navy,0,.36,dir*5.7,2.25,.44,2.65);
    for(const side of [-1,1]) {
      k.icyl('glow',dir>0?0xfff4d8:0xff3020,side*.88,1.03,dir*9.04,.105,.09,Math.PI/2);
      k.icyl('matte',0x27282b,0,.32,dir*5.7+side*.88,.29,2.34,0,0,Math.PI/2);
    }
  }
  return k.flush();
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
    if(this.active) {
      this.active.group.visible=false;
      this.active.doors?.reset();
      this.prompt('',false);
    }
    this.near=null;
    if (this.cinematicInterior) this.cinematicInterior.visible = false;
    if (this.vehicle) this.vehicle.visible = true;
    if (this.cinematic) {
      const cam = this.scene.game.camera;
      cam.fov = this.scene._baseFov || 52;
      cam.updateProjectionMatrix();
    }
    this.cinematic = false;
    this.active = null;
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
      const chunk = mode < 0 ? (area ? terminal5(g) : northwickPark(g))
        : corridor(g, area, !mode, this.cinematic, mode === 1 ? (area ? '482' : '182') : mode === 2 ? 'taxi' : '');
      chunk.group.position.x = origin;
      g.root.add(chunk.group);
      this.cache.set(key, chunk);
    }
    this.active = this.cache.get(key);
    this.active.group.visible = true;
    if (mode >= 0) {
      const vehicleKey = this.cinematic ? 3 : mode + area*4;
      this.vehicle = this.vehicles[vehicleKey] ??= this.cinematic
        ? buildBus('18', 'Euston')
        : mode === 0 ? train(!area) : mode === 1 ? buildBus(area ? '482' : '182', area ? 'Southall Broadway' : 'Wembley Park') : buildUKCar('taxi', 0x101010);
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
    this.bounds = area ? {x: 48, s0: -6, s1: 58} : {x: 76, s0: -6, s1: 172};
    g.release();
    g.game.cameraHistory.cut();
    g.x = origin + (mode < 0 ? (area ? 10 : -30) : 0);
    g.s = mode < 0 ? (area ? 17.9 : -2.1) : 0;
    g.y = g.v = 0;
    g.yaw = 0;
    g.pitch = mode < 0 ? 0 : -.23;
    for (const el of [g.bikeButton, g.scooterButton, g.carButton, g.liftButton, g.tip, g.scooterReadout]) if (el) el.hidden = true;
    g.bar.hidden = false;
    if (g.pad) g.pad.hidden = false;
    this.update(0, 0, 0);
  }
  roofAt(x,s) {
    if (!this.active?.roofs) return null;
    let distance=12.5, nearest=null;
    for (const roof of this.active.roofs) {
      const [cx,cz,w,d]=roof.mask;
      const delta=Math.max(Math.abs(x-cx)-w,Math.abs(s+cz)-d);
      if(delta<distance){ nearest=roof; distance=delta; }
    }
    if(nearest)nearest.inside=distance<=0;
    return nearest;
  }
  ambience() {
    if(this.mode>=0)return this.mode===0?'train':'street';
    const {x,s}=this.scene, roof=this.roofAt(x,s);
    if(!roof?.inside)return !this.area&&s>22&&s<45?'park':'street';
    if(roof.zone==='student' && x<origin+34){
      if(x<origin-8)return s<78?'gallery':'library';
      if(x>origin+8&&s>80)return 'dining';
    }
    return roof.zone;
  }
  action() {
    if (this.mode < 0) {
      if(this.active.doors.near) {
        if(this.active.doors.activate()) { sound('liftDoorOpen'); haptic('doorCatch'); }
        return;
      }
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
      if(action) {
        g.doorButton.setAttribute('aria-label',message);
        g.doorButton.style.backgroundImage='var(--icon-door-open)';
      }
    }
  }
  zone(x, s) {
    if (!this.area) {
      if(s<22)return x>-39&&x<-21&&s>2.5&&s<15.5?'Northwick Park · Ticket hall':s>6&&s<18?'Bus & taxi rank':'Station forecourt';
      if(x>-30&&x<-12&&s>=25&&s<=35)return 'Pavilion · Sports hall';
      if (s < 45) {
        if (x > 8) return 'Northwick Park playing fields';
        if (x < -38) return 'Play area & outdoor gym';
        if (x < -12 && s < 46) return 'Pavilion & car park';
        return 'Northwick Park';
      }
      if (s < 54) return 'Watford Road · stop BB';
      if (s < 56) return 'Harrow Campus forecourt';
      if (x>43&&x<55&&s>94&&s<104)return 'Harrow Hall · Reception & laundry';
      if (x>52&&x<64&&s>111&&s<121)return 'Harrow Hall · Shared kitchen';
      if (x>43&&x<55&&s>128&&s<138)return 'Harrow Hall · Study bedroom';
      if(Math.abs(x)>=34 || s>94)return x>36?'Harrow Hall grounds':'Harrow Campus · Lawns';
      if (x < -8) return s < 78 ? 'London Gallery West' : 'Harrow Library & Student Centre';
      if (x > 8) return s < 78 ? 'Smoke Radio & Smoke TV' : 'The Forum · Refectory';
      return s > 80 ? 'The Street · The Forum' : 'The Street · Reception';
    }
    if (s < 4) return x < 0 ? 'Bus & coach station' : 'Taxi rank';
    if (s < 22) return 'Courtyard · fountain & planes';
    if (s < 54) {
      if (x < -8) return s > 43 ? 'Arrivals · Baggage reclaim' : 'Arrivals · Meeting point';
      if (x > 46) return 'Departures · Shops';
      return s < 32 ? 'Departures hall' : 'Check-in zones A–J';
    }
    return 'Airside · Security boundary & gates';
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
    cam.position.set(origin + vehicle.position.x + offset.x, vehicle.position.y + offset.y, vehicle.position.z + offset.z);
    cam.lookAt(origin + vehicle.position.x + targetOffset.x, vehicle.position.y + targetOffset.y, vehicle.position.z + targetOffset.z);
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
    if (this.mode < 0) return this.walk(dt,a,b);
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
        return g.teleportTo(westArrival(this.area,this.mode).id);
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
  }

  walk(dt,a,b) {
    const g=this.scene, cam=g.game.camera, chunk=this.active;
    let x = g.x - origin, s = g.s;
    const speed = dt * (g.sprinting ? 7 : 3.35) / Math.max(1,Math.hypot(a,b)), u=Math.sin(g.yaw), v=Math.cos(g.yaw);
    const bd=this.bounds;
    const door=chunk.doors.update(dt,x,s);
    const clear=(X,S)=>Math.abs(X)<bd.x && S>bd.s0 && S<bd.s1 && !chunk.doors.blocks(X,S) &&
      !chunk.walls.some(([p,q,w,d])=>Math.abs(X-p)<w+.28 && Math.abs(S-q)<d+.28);
    const steps=Math.max(1,Math.ceil(speed/.16));
    const dx=(a*v+b*u)*speed/steps,ds=(b*v-a*u)*speed/steps;
    for(let i=0;i<steps;i++) {
      if(dx && clear(x+dx,s))x+=dx;
      if(ds && clear(x,s+ds))s+=ds;
    }
    chunk.lighting(x,s,g.evening,dt);
    g.stepAudio(Math.hypot(g.x - origin - x, g.s - s), g.sprinting);
    g.x = origin + x;
    g.s = s;
    cam.position.set(g.x, 1.69, -s);
    cam.rotation.set(g.pitch, -g.yaw, 0, 'YXZ');

    let message = '';
    const t = this.time;
    if (chunk.animated) for (const tick of chunk.animated) tick(t, dt);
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
      const dist2=(x-pos.x)**2+(s+pos.z)**2;
      // Do not submit every articulated person in the campus when the
      // visitor is at the station. Hysteresis avoids thrashing at the edge.
      actor.group.visible=dist2<(actor.group.visible?55*55:50*50);
      if(dist2<2.6*2.6)message=person.line;
    }

    // The three ways home. Stand on the pad nearest the mode you want.
    let near = null;
    for (const pad of chunk.pickups || []) {
      if (Math.hypot(x - pad.x, s - pad.s) < 3.6) { near = pad; break; }
    }
    this.near=door?null:near;
    if(door)this.prompt(door.open?'Walk through · '+door.label:'Open doors · '+door.label,!door.open);
    else this.prompt(near?near.label+' · return to Wembley Park':message,!!near);
    g.showRoute(names[this.area], this.zone(x, s), 'Estimated layout');
  }
}
