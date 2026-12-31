import {suiteReturn} from './suiteReturn.js';

import { finishWalls,groundFittings } from './roomFinishes.js';
import { roomActivity } from './roomActivity.js';
import { createInteriorPopulation } from './interiorPopulation.js';
import { buildArena } from './venue.js';
import { SURVEY } from './coords.js';
import { buildTroubadour } from './troubadourRoom.js';
import { groceryDoors, pavement } from './groceryPlan.js';
import * as THREE from 'three';
import { hotelFront } from './hospitality.js';
import { InteriorKit } from './interiorKit.js';
import { ROOM_TOURS, buildStudentRoom } from './studentRooms.js';
import { buildCourtyard, COURTYARD_PROFILES } from './courtyards.js';
import { MARKET_SPECS, buildMarketRoom } from './marketRooms.js';
import { OUTLET_UNITS, OUTLET_FRONT, OUTLET_PORTAL } from './outletPlan.js';
import { PUBLIC_ROOMS, nearbyAccess, campusLevel } from './publicAccessPlan.js';
import { buildPublicRoom } from './publicRooms.js';
import { buildOutletRoom } from './outletInteriors.js';
import { buildStationHall } from './stationHall.js';
import { buildReception } from './receptionRooms.js';
import { buildAmbika } from './campus.js';
import { buildWestminsterFoyer, buildWestminsterRoom } from './westminsterRoom.js';
import { BAKER, M35_RAMP } from './bakerPlan.js';
import { RAFFLES_COURTYARD_DOORS } from './rafflesBuilding.js';
import { RETAIL_PARK_DOORS } from './retailParkPlan.js';
import { RIVER_DOORS } from './approachPlan.js';

export const TOURS = { ...ROOM_TOURS };

// Each property uses local metres from the entrance, x across and s inward.

export const DOORS = [
  { id: 'troubadour', x: SURVEY.troubadour.x, s: 218.8, radius: 2.6, label: 'Troubadour Wembley Park Theatre', address: '3 Fulton Road · HA9 0SP', theatre: true },
  { id: 'station', x: 0, s: -1.3, radius: 3.2, label: 'Wembley Park station' },
  { id: 'station-bridge', x: 0, s: -12.3, radius: 3.4, label: 'Wembley Park station (Bridge Road)', address: 'Bridge Road · Step-free', stationBridge: true },
  { id: 'westminster', x: BAKER.uniDoorX, s: BAKER.uniFront - 0.9, radius: 3.2, label: 'University of Westminster', address: '35 Marylebone Road', campus: true },
  { id: 'felda', x: -139.7, s: 155, radius: 3.0, label: 'Felda House', address: '575 North End Road' },
  { id: 'scape', x: -113.3, s: 225, radius: 3.0, label: 'Scape Wembley', address: 'Fulton Road' },
  { id: 'raffles', x: 293, s: 581.6, radius: 3.0, label: 'Raffles House', address: '6 Lakeside Way' },
  // Late-2019 Olympic Way markets, hotel and convenience shops (MARKETS.md).
  { id: 'boxpark', x: 15.9, s: 269.7, radius: 3.4, label: 'BOXPARK Wembley', address: 'Olympic Way · HA9 0JT', shop: true },
  { id: 'market', x: -15.9, s: 356, radius: 3.0, label: 'Wembley Park Market', address: '27–29 Olympic Way', shop: true },
  { id: 'novotel', x: -23.35, s: hotelFront.hotel, radius: 3.0, label: 'Novotel London Wembley', address: '5 Olympic Way · HA9 0NP', shop: true },
  { id: 'butlers', x: -24.4, s: hotelFront.grocery, radius: 2.8, label: 'Butlers Fine Foods', address: '9 Olympic Way', shop: true },
  ...groceryDoors,
  // Stadium Retail Park: Lidl Unit 3 and McDonald's (STADIUM_RETAIL_PARK.md).
  ...RETAIL_PARK_DOORS,
  // Jubilee street-approach public interiors (docs/LONDON_REFERENCE_PACK.md).
  ...RIVER_DOORS,
  {id:'wembley-arena',x:SURVEY.ovoArena.x+3.6,s:538,radius:2.7,label:'The SSE Arena, Wembley',address:'Arena Square · Public foyer',theatre:true},
  {id:'outlet-arcade',x:OUTLET_PORTAL.x,s:OUTLET_FRONT-1.1,radius:2.7,label:'London Designer Outlet',address:'Main arcade · Cinema',outlet:true},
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
  troubadour: {
    name: 'Troubadour Wembley Park Theatre', tag: 'FOYER · 3 FULTON ROAD',
    origin: [7400, 0], width: 18, depth: 13, height: 4.6, rot: 0,
    floor: 'granite', floorTint: 0x918378, wall: 0x332732, lit: 18,
    representative: true, note: 'Foyer dimensions and layout estimated · Original illustrative posters'
  },
  station: {
    name: 'Wembley Park', tag: 'TICKET HALL',
    origin: [2400, 0], width: 25, depth: 15, height: 5.4, rot: Math.PI,
    floor: 'granite', floorTint: 0x9fa1a0, wall: 0xe4e2dc, accent: 0x123c91,
    bridgeExit: { x: -8.4, s: 1.18, radius: 2.35, label: 'Exit to Bridge Road (A4089) · Step-free street' },
    lit: 26, train: true
  },
  westminster: {
    name: 'University of Westminster', tag: '35 MARYLEBONE RD · GROUND FOYER · EST.',
    origin: [7000, 0], width: 24, depth: 18, height: 4.6, rot: 0,
    entryX: 0, entryS: 1.1, entryYaw: 0, lit: 18, representative: true,
    // The podium roof underside is 7 m, independent of the 4.6 m lobby ceiling.
    courtyard: { width: 32, depth: 16, space: 'Learning Platform', shelter: [7000,-26,16,8], coverHeight: 7, campus: true },
    stairs: { x: -3.4, s: 16, radius: 1.65, target: 'ambika', label: 'Stairs to Ambika P3', arrivalS: 2 },
    lift: { x: 0, s: 15.6, radius: 2.55, target: 'westminster-studio', label: 'Take lift to 4F/5F Architecture Studio', arrivalX: 0, arrivalS: 1.6, arrivalYaw: 0 },
    note: 'Estimated layout. Rear lifts to studios, left stairs to P3, glass doors to garden.'
  },
  'westminster-studio': {
    name: 'University of Westminster', tag: 'MARYLEBONE CAMPUS · 4F/5F ARCHITECTURE STUDIO · EST.',
    origin: [7200, 0], width: 108, depth: 18, height: 8.4, rot: 0,
    entryX: 0, entryS: 1.6, entryYaw: 0, lit: 18, representative: true,
    lift: { x: 0, s: 1.5, radius: 2.8, target: 'westminster', label: 'Take lift to Ground Foyer (M35)', arrivalX: 0, arrivalS: 13.8, arrivalYaw: Math.PI },
    note: 'Estimated six-bay studio. Stairs on the left, fabrication lab on the right.'
  },
  ambika: {
    name: 'Ambika P3', tag: 'P3 · REPRESENTATIVE EXHIBITION · EST.',
    stairs: { x:-3.4, s:2, radius:1.65, target:'westminster', label:'Stairs to M35', arrivalX:-3.4, arrivalS:15.5, arrivalYaw:Math.PI },
    origin: [8000, 0], width: 26, depth: 50, height: 12, rot: 0,
    entryS: 2, representative: true, lit: 16,
    lift: { x: 0, s: 1.5, radius: 2.5, target: 'westminster', label: 'Up to M35 foyer', arrivalX: -3.4, arrivalS: 14.5, arrivalYaw: Math.PI },
    note: 'Estimated testing hall with an illustrative installation.'
  },
  felda: {
    name: 'Felda House', tag: 'RECEPTION',
    origin: [2600, 0], width: 16, depth: 11, height: 3.5, rot: -Math.PI / 2,
    floor: 'stone', floorTint: 0xd6cfc2, wall: 0xf1ece2, accent: 0x75695d,
    deskX: -2.4, deskS: 5.72, deskLength: 4.4,
    courtyard: COURTYARD_PROFILES.felda, lit: 18
  },
  scape: {
    name: 'Scape Wembley', tag: 'RECEPTION',
    origin: [2800, 0], width: 19, depth: 12, height: 4.8, rot: 0,
    floor: 'wood-floor', floorTint: 0xd8bd91, wall: 0xf0ede7, accent: 0x343b3d,
    deskX: 5.5, deskS: 4.55, deskLength: 4.2,
    courtyard: COURTYARD_PROFILES.scape, lit: 24
  },
  raffles: {
    name: 'Raffles House', tag: 'RECEPTION · ESTIMATE',
    origin: [3200, 0], width: 11, depth: 6.3, height: 2.85, rot: 0,
    floor: 'stone', floorTint: 0x696963, wall: 0xa5b9b3, accent: 0x4a7a2e,
    entryX: .25, entryS: .86, entryYaw: -.34, entryPitch: -.066, pace: 2.32,
    courtyard: COURTYARD_PROFILES.raffles, lit: 8
  }
};

for (const id of ['westminster','westminster-studio','ambika']) {
  Object.assign(SPECS[id].lift,{group:'campus',label:'Choose campus floor'});
}
SPECS['westminster-studio'].lifts=[{x:0,s:15.65,y:3.6,radius:2.35,group:'campus',label:'5F · Choose campus floor'}];
SPECS.westminster.note='Estimated layout · Rear lifts to all levels, left stairs to P3, glass doors to Learning Platform.';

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

/// Builds one room into its group and returns the obstacles it contains,
/// expressed as [x0, x1, s0, s1] in the room's local frame.
function buildRoom(id, surfaces) {
  const spec = SPECS[id];
  const S = surfaces.materials;
  const { width: w, depth: d, height: h } = spec;
  const group = new THREE.Group();
  const batch = new InteriorKit(surfaces);
  const obstacles = [];
  group.position.set(spec.origin[0], 0, spec.origin[1]);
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
  const ceiling = new THREE.MeshStandardMaterial({ color: 0xf2efe8, roughness: 0.95, envMapIntensity: 0.25 });
  const dark = new THREE.MeshStandardMaterial({ color: 0x24282c, roughness: 0.55, metalness: 0.3 });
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

  if (id === 'station') buildStationHall({ group, spec, S, solid });
  else buildReception(id, { group, spec, S, solid });

  if (spec.courtyard) {
    const courtyard = buildCourtyard(id, S, { width: w, depth: d, height: h });
    if (courtyard) {
      group.add(courtyard.group);
      group.userData.setCourtNight = courtyard.setNight;
      obstacles.push(...courtyard.obstacles);
    }
  }

  if(id!=='station') finishWalls(batch,spec);
  batch.flush(group);
  const room={group,obstacles,spec};
  if(id!=='station') groundFittings(room);
  return room;
}

// ---------------------------------------------------------------- manager

/// Owns the rooms and the player's position inside one.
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
    const light = this.daylight = new THREE.DirectionalLight(0xfff0d7, 1.8);
    light.castShadow = true;
    light.shadow.mapSize.set(1536, 1024);
    light.shadow.autoUpdate = false;
    light.shadow.bias = -.00012;
    light.shadow.radius = 3;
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

  // The furniture and window geometry are static. Only the displayed room
  // needs a shadow map. Re-parent and refit the same light on each room cut.
  showRoom(room) {
    const {group,spec} = room;
    if (room !== this.occupied) {
      this.activity?.dispose();
      this.occupied = room;
      this.activity = roomActivity(this.activeId, room, this.campusVisit);
      this.activity?.update(0,this.x,this.s,this.mobile);
      this.elapsed = 0;
    }
    group.visible = true;
    if (!group.userData.daylight) return;
    this.courtLight = false;
    const sun = this.daylight;
    group.add(sun, sun.target);
    const { width, height, depth, suite, apartment, bounds } = spec;
    if (apartment && bounds) {
      const spanX = bounds.maxX - bounds.minX;
      const spanS = bounds.maxS - bounds.minS;
      const midX = (bounds.minX + bounds.maxX) / 2;
      const midS = (bounds.minS + bounds.maxS) / 2;
      sun.target.position.set(midX, height * .35, -midS);
      sun.position.copy(sun.target.position);
      sun.position.x += 4.2;
      sun.position.y += 9.5;
      sun.position.z -= 16;
      sun.intensity = 2.05;
      const halfW = spanX * .55 + 1.5;
      const halfH = spanS * .55 + 2.5;
      const { camera } = sun.shadow;
      Object.assign(camera, { left: -halfW, right: halfW, bottom: -halfH, top: halfH, near: .1, far: 44 });
      camera.updateProjectionMatrix();
      sun.shadow.mapSize.set(this.mobile ? 1024 : 2048, 1024);
      sun.shadow.normalBias = .012;
      sun.shadow.needsUpdate = true;
      return;
    }
    sun.shadow.mapSize.set(this.mobile ? 1024 : 1536, 1024);
    sun.target.position.set(0, height * .37, -depth * .5);
    sun.position.copy(sun.target.position);
    sun.position.x += suite ? 1.63 : -3.4;
    sun.position.y += suite ? 5.9 : 6.7;
    sun.position.z += suite ? -10 : 14;
    sun.intensity = suite ? 2 : 2.45;
    const halfW = width * .54 + depth * .13;
    const halfH = height * .61 + depth * .29;
    const { camera } = sun.shadow;
    Object.assign(camera, { left: -halfW, right: halfW, bottom: -halfH, top: halfH, near: .1, far: 32 });
    camera.updateProjectionMatrix();
    sun.shadow.normalBias = suite ? .008 : .019;
    sun.shadow.needsUpdate = true;
  }

  update(dt) {
    this.active?.people?.update(dt, this.x, this.s);
  }

  dispose() {
    this.activity?.dispose();
    this.daylight.dispose();
  }

  room(id) {
    if (!this.rooms.has(id)) {
      const built = PUBLIC_ROOMS[id] ? buildPublicRoom(id,this.surfaces,PUBLIC_ROOMS[id])
        : id === 'greenwich' ? buildArena(this.surfaces)
        : id === 'troubadour' ? buildTroubadour(this.surfaces, SPECS[id])
        : id === 'ambika' ? buildAmbika(this.surfaces, SPECS[id])
        : id === 'westminster' ? buildWestminsterFoyer(this.surfaces, SPECS[id])
        : id === 'westminster-studio' ? buildWestminsterRoom(this.surfaces, SPECS[id])
        : SPECS[id]?.outlet ? buildOutletRoom(id, this.surfaces, SPECS[id])
        : MARKET_SPECS[id] ? buildMarketRoom(id, this.surfaces) : buildRoom(id, this.surfaces);
      built.group.visible = false;
      built.people = createInteriorPopulation(id, built.group);
      if (this.festive) this.festive.attachTo(built.group, 'interior',{id,spec:built.spec});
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
      if (this.festive) this.festive.attachTo(built.group, 'suite',{id,spec:built.spec});
      this.root.add(built.group);
      this.suites.set(id, built);
    }
    return this.suites.get(id);
  }

  setFestive(festive) {
    this.festive = festive;
    for (const [id,room] of [...this.rooms,...this.suites]) festive.attachTo(room.group,room.spec.suite?'suite':'interior',{id,spec:room.spec});
  }

  // Refit once at the podium threshold. The courtyard is static, so
  // changing cloud cover only varies intensity, never rebuilds the map.
  localLighting(evening, mode) {
    const { spec, group } = this.active;
    const { userData } = group;
    userData.setCourtNight?.(evening);
    if (userData.taskLights) for (const light of userData.taskLights) light.intensity=evening?2.45:.72;
    if (userData.views && userData.evening !== evening) {
      userData.evening = evening;
      for (const mat of userData.views) mat.color.setHex(evening ? 0x384e78 : 0xffffff);
    }
    if (!userData.daylight) return;
    const sun = this.daylight;
    if (spec.suite) {
      sun.intensity = evening ? .08 : 2 * (mode.sun ?? 1);
      return;
    }
    if (!this.inCourtyard) {
      if (this.courtLight) this.showRoom(this.active);
      sun.intensity = evening ? .32 : 2.45 * (mode.sun ?? 1);
      return;
    }
    if (!this.courtLight) {
      this.courtLight = true;
      const cw = spec.courtyard.width, cd = spec.courtyard.depth;
      sun.target.position.set(0, 2, -spec.depth - cd / 2);
      sun.position.copy(sun.target.position);
      sun.position.x += cw * .45 + 6;
      sun.position.y += 38;
      sun.position.z += 10;
      const halfX = Math.max(14, cw * .65 + 4);
      const halfZ = Math.max(14, cd * .62 + 4);
      const { camera } = sun.shadow;
      Object.assign(camera, { left: -halfX, right: halfX, bottom: -halfZ, top: halfZ, near: .1, far: 84 });
      camera.updateProjectionMatrix();
      sun.shadow.mapSize.setScalar(this.mobile ? 1024 : 2048);
      sun.shadow.normalBias = .042;
      sun.shadow.needsUpdate = true;
      group.updateMatrixWorld(true);
    }
    sun.intensity = evening ? .32 : 3.18 * (mode.sun ?? 1);
  }

  get nearBed() {
    const beds = this.active?.spec.beds || (this.active?.spec.bed ? [this.active.spec.bed] : []);
    if (!beds.length) return false;
    // A partition can be closer than the interaction radius. Reject a
    // bedside prompt if a solid wall separates the player and mattress.
    for (const b of beds) {
      const x = Math.max(b.x - b.halfX, Math.min(this.x, b.x + b.halfX));
      const s = Math.max(b.s - b.halfS, Math.min(this.s, b.s + b.halfS));
      if (Math.hypot(x - this.x, s - this.s) >= .78) continue;
      let clear = true;
      for (const other of this.active.obstacles) {
        if (other === b) continue;
        for (let step = 1; step <= 20; step++) {
          const a = this.x + (x - this.x) * step / 20 - other.x;
          const c = this.s + (s - this.s) * step / 20 - other.s;
          if (Math.abs(a * other.cos + c * other.sin) < other.halfX &&
              Math.abs(c * other.cos - a * other.sin) < other.halfS) { clear = false; break; }
        }
        if (!clear) break;
      }
      if (clear) return true;
    }
    return false;
  }

  get campusStop(){
    const spec=this.active?.spec;
    return spec?.lift?.group==='campus'?campusLevel(this.activeId,spec.stairwell?0:this.floorY):null;
  }

  get currentZone() {
    if(this.active?.spec.lift?.group==='campus'){
      if(this.inCourtyard)return this.active.spec.courtyard.space;
      return this.active.zoneAt?.(this.x,this.s,this.floorY)??this.campusStop?.name??'Gallery stairs';
    }
    const zones = this.active?.spec.zones;
    if (!zones) return null;
    for (const z of zones) {
      if (this.x >= z.minX && this.x <= z.maxX && this.s >= z.minS && this.s <= z.maxS) return z.name;
    }
    return this.active.spec.tourTitle || this.active.spec.name;
  }

  get roomTours() {
    return TOURS[this.activeId] || null;
  }

  get roomTour() {
    return this.roomTours?.[0].id ?? null;
  }

  get nearLift() {
    if(!this.active||this.inCourtyard)return null;
    return nearbyAccess(this.active.spec,this.x,this.s,this.floorY);
  }

  takeLift(lift = this.nearLift) {
    if (!lift?.target || !this.active) return null;
    const next = this.room(lift.target);
    this.active.group.visible = false;
    this.floorY = lift.arrivalFloor ?? 0;
    this.active = next;
    this.activeId = lift.target;
    this.rot = next.spec.rot;
    this.origin.copy(next.group.position);
    this.x = lift.arrivalX ?? next.spec.entryX ?? 0;
    this.s = lift.arrivalS ?? next.spec.entryS ?? 1.1;
    this.atTrain = false;
    this.showRoom(next);
    return (lift.arrivalYaw ?? next.spec.entryYaw ?? 0) - this.rot;
  }

  get nearBridgeExit() {
    const be = this.active?.spec.bridgeExit;
    if (!be || this.inCourtyard) return null;
    return Math.hypot(this.x - be.x, this.s - be.s) < be.radius ? be : null;
  }

  get nearCourtyardDoor() {
    if (this.activeId !== 'raffles' || !this.inCourtyard) return null;
    for (const d of RAFFLES_COURTYARD_DOORS) {
      if (Math.hypot(this.x - d.x, this.s - d.s) < d.radius) return d;
    }
    return null;
  }

  /// True once the visitor has crossed the glazed rear threshold of a
  /// residence reception into that property's courtyard.
  get inCourtyard() {
    const spec = this.active?.spec;
    return !!(spec && !spec.suite && spec.courtyard && this.s > spec.depth + 0.1);
  }

  enterSuite(id, courtDoor, view) {
    if ((this.inCourtyard && !courtDoor) || !this.active || this.active.spec.suite || !this.roomTours?.some(tour => tour.id === id)) return null;
    const suite = this.suite(id);
    if (!suite) return null;
    this.parentLobby = this.active;
    this.parentId = this.activeId;
    this.parentPose = suiteReturn(this, courtDoor, view);
    this.active.group.visible = false;
    this.active = suite;
    this.activeId = id;
    this.rot = suite.spec.rot || 0;
    this.origin.copy(suite.group.position);
    const entry = suite.spec.entry;
    this.x = entry.x;
    this.s = entry.s;
    this.atTrain = false;
    this.showRoom(suite);
    return entry.yaw - this.rot;
  }

  leaveSuite() {
    if (!this.active?.spec.suite || !this.parentLobby) return null;
    const pose = this.parentPose;
    this.active.group.visible = false;
    this.active = this.parentLobby;
    this.activeId = this.parentId;
    this.showRoom(this.active);
    this.parentLobby = null;
    this.parentId = null;
    this.origin.copy(this.active.group.position);
    this.x = pose.x;
    this.s = pose.s;
    this.parentPose = null;
    this.rot = this.active.spec.rot;
    this.atTrain = false;
    return pose;
  }

  leaveToBridgeRoad() {
    this.cancel();
    for (const object of this.street) object.visible = true;
    return { x: 0, s: -13.5, yaw: Math.PI };
  }

  /// The door the player is standing at, or null.
  nearDoor(x, s) {
    for (const door of DOORS) {
      // The M35 landing continues into a recessed doorway behind the fascia.
      if (door.campus && s >= M35_RAMP.landing && s <= M35_RAMP.end &&
          Math.abs(x - door.x) < M35_RAMP.halfWidth) return door;
      if (Math.hypot(x - door.x, s - door.s) < door.radius) return door;
    }
    return null;
  }

  enter(id, x, s, yaw, landing) {
    const fromBridge = id === 'station-bridge';
    const roomId = fromBridge ? 'station' : id;
    const room = this.room(roomId);
    this.streetPose = fromBridge ? { x: 0, s: -13.5, yaw: Math.PI } : { x, s, yaw };
    this.floorY = 0;
    this.active = room;
    this.activeId = roomId;
    this.parentLobby = null;
    this.parentId = null;
    this.parentPose = null;
    this.rot = room.spec.rot;
    this.origin.copy(room.group.position);
    // Local forward is +s, so stand just inside the door and face in.
    this.x = fromBridge ? -8.4 : (landing?.arrivalX ?? room.spec.entryX ?? 0);
    this.s = fromBridge ? 1.55 : (landing?.arrivalS ?? room.spec.entryS ?? 1.1);
    this.floorY = landing?.arrivalFloor ?? 0;
    this.atTrain = false;
    for (const object of this.street) object.visible = false;
    this.showRoom(room);
    return (landing?.arrivalYaw ?? room.spec.entryYaw ?? 0) - this.rot;
  }

  /// Hides the room without returning to the street, for the descent to the
  /// platforms where the Underground's own scene takes over.
  cancel() {
    // The daylight rig belongs to the displayed room only. A hidden cached
    // flat must never retain the rig on a subsequent train or street visit.
    this.activity?.dispose();
    this.activity = this.occupied = null;
    this.daylight.removeFromParent();
    this.daylight.target.removeFromParent();
    if (this.active) this.active.group.visible = false;
    this.active = null;
    this.activeId = null;
    this.parentLobby = null;
    this.parentId = null;
    this.parentPose = null;
    this.atTrain = false;
    this.streetPose = null;
  }

  leave() {
    const pose = this.streetPose, spec = this.active?.spec, wasStation = this.activeId === 'station';
    // Leaving Wembley Park Station through the South Olympic Way portal always
    // emerges on the raised Olympic Way stairs landing (Bridge Road uses its own E portal).
    if (pose && wasStation && pose.s < -5) {
      Object.assign(pose, { x: 0, s: 0, yaw: 0 });
    }
    // The Local's exit-only doors are at the opposite end of the frontage.
    if (pose && spec?.exitX != null) {
      Object.assign(pose, pavement(spec, spec.exitX), { yaw: Math.PI - spec.rot });
    }
    this.cancel();
    for (const object of this.street) object.visible = true;
    return pose;
  }

  /// Moves inside the room. `a` strafes, `b` walks forward, `yaw` is the camera's
  /// world heading; the returned position is in the room's own frame.
  move(dt, a, b, yaw, speed) {
    if (!this.active) return null;
    const spec = this.active.spec;
    this.elapsed += dt;
    this.activity?.update(dt,this.x,this.s,this.mobile);
    const visuals = this.active.group.userData;
    visuals.showLights?.(dt,this.elapsed,this.matchDay,this.mobile,this.s);
    visuals.breeze?.(this.elapsed);
    const heading = yaw + this.rot;
    const fx = Math.sin(heading), fz = Math.cos(heading);
    const length = Math.hypot(a, b);
    const step = speed * dt / Math.max(1, length);
    const dx = (a * fz + b * fx) * step;
    const ds = (b * fz - a * fx) * step;
    if (spec.suite) {
      const moved = this.active.updateDoors?.(dt, this);
      if (moved && this.daylight) this.daylight.shadow.needsUpdate = true;
      if (length) this.walkSuite(dx, ds);
      return this.cameraPosition();
    }
    const belt=this.active.beltAt?.(this.x,this.s)??0;
    this.walkRoom(dx,ds+belt*dt);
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
      if (this.active.floorAt) this.floorY = this.active.floorAt(this.x, this.s, this.floorY);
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
      if (this.active.floorAt) {
        const y = this.active.floorAt(x,s,this.floorY);
        if (!Number.isFinite(y) || Math.abs(y-this.floorY) > .09) return false;
        // The studio gallery and escalators pass over ground-floor fittings.
        // Enclosed campus flights have their own footprint: walls and landing
        // stops apply at every height, including the raised half-flight.
        if (y > 0 && !spec.stairwell) return true;
      }
      return !this.blocked(x, s);
    }
    if (s <= 0.6 || s >= spec.depth + court.depth - 0.35) return false;
    const limitX = s <= spec.depth + 0.02 ? spec.width / 2 - margin : court.width / 2 - margin;
    if (Math.abs(x) > limitX) return false;
    return !this.blocked(x, s);
  }

  get nearFlatExit() {
    const exit = this.active?.spec.flatExit;
    return !!exit && Math.abs(this.s - exit.s) < .54 && this.x < exit.x + .46;
  }

  get localDoor() {
    return this.active?.nearestDoor?.(this.x, this.s, 1.1) ?? null;
  }

  // Substep even a sprint so thin jambs and shower glass cannot be skipped.
  walkSuite(dx, ds) {
    const { width, depth, bounds } = this.active.spec;
    const radius = .165;
    const minX = (bounds ? bounds.minX : -width / 2) + radius;
    const maxX = (bounds ? bounds.maxX : width / 2) - radius;
    const minS = (bounds ? bounds.minS : .07) + radius;
    const maxS = (bounds ? bounds.maxS : depth) - radius;
    const count = Math.max(1, Math.ceil(Math.hypot(dx, ds) / .055));
    for (let i = 0; i < count; i++) {
      let x = this.x + dx / count, s = this.s + ds / count;
      for (let pass = 0; pass < 3; pass++) {
        x = Math.max(minX, Math.min(maxX, x));
        s = Math.max(minS, Math.min(maxS, s));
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
      this.x = Math.max(minX, Math.min(maxX, x));
      this.s = Math.max(minS, Math.min(maxS, s));
    }
  }

  blocked(x, s) {
    if(this.festive?.blocks(this.active.group,x,s,this.x,this.s))return true;
    for (const [x0, x1, s0, s1] of this.active.obstacles) {
      if (x > x0 && x < x1 && s > s0 && s < s1) return true;
    }
    return false;
  }

  cameraPosition() {
    const cos = Math.cos(this.rot), sin = Math.sin(this.rot);
    return {
      x: this.origin.x + this.x * cos - this.s * sin,
      y: this.floorY,
      z: this.origin.z - this.x * sin - this.s * cos
    };
  }
}
