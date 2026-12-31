import * as THREE from 'three';
import { westArrival } from './precinctPlan.js';
import {buildBus} from './busModel.js';
import {buildUKCar} from './traffic.js';
import {cinematicBusPose, createCinematicInterior, CINEMATIC_BUS_SHOT_SECONDS} from './cinematicBus.js';
import {InteriorKit} from './interiorKit.js';
import {roundelSign, wayfinding, label} from './westScenery.js';

// Only the journey lives here. Walking always uses the same district as
// the station exit, including the map, floor levels and return stands.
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
  const k = new InteriorKit(scene.surfaces || {materials:{}});
  const mat=(key,hex)=>scene.surfaces?.materials?.[key] || plain(key,hex);
  const M={
    brick:mat('brick-red',0x8d4a3c), buff:mat('brick-buff',0xa4957b),
    render:mat('render',0xd8d5cb), grey:mat('brick-grey',0x7d7f7c),
    concrete:mat('concrete',0xa9a8a2), granite:mat('granite',0x4a4c4d),
    paving:mat('paving',0x9a968c), asphalt:mat('asphalt',0x36393c),
    glassDark:mat('glass-dark',0x35434d), dark:mat('metal-dark',0x3d4245),
    planting:mat('planting',0x71804f)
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
  function lamp(x, s, h = 5.4, y = 0) {
    k.icyl('metal', 0x646a6d, x, y + h / 2, s, .085, h);
    k.ibox('metal', 0x646a6d, x, y + h, s, .34, .22, .34);
    k.ibox('glow', 0xfff1cf, x, y + h - .06, s, .5, .1, .5);
  }
  return {k,M,slab,lamp,sign:k.sign.bind(k)};
}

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
  }
  start({area, mode, cinematic = false}, returning = false) {
    this.close();
    const g = this.scene;
    if(mode<0) return g.teleportTo(westArrival(area,mode).id);
    this.area = area;
    this.mode = mode;
    this.returning = returning;
    this.cinematic = !!cinematic && mode === 1;
    this.cinematicShot = 0;
    const key = area + ':' + mode + (this.cinematic ? ':cinematic' : '');
    if (!this.cache.has(key)) {
      const chunk = corridor(g, area, !mode, this.cinematic, mode === 1 ? (area ? '482' : '182') : mode === 2 ? 'taxi' : '');
      chunk.group.position.x = origin;
      g.root.add(chunk.group);
      this.cache.set(key, chunk);
    }
    this.active = this.cache.get(key);
    this.active.group.visible = true;
    const vehicleKey = this.cinematic ? 3 : mode + area*4;
    this.vehicle = this.vehicles[vehicleKey] ??= this.cinematic
      ? buildBus('18', 'Euston')
      : mode === 0 ? train(!area) : mode === 1 ? buildBus(area ? '482' : '182', area ? 'Southall Broadway' : 'Wembley Park') : buildUKCar('taxi', 0x101010);
    this.vehicle.visible = true;
    this.active.group.add(this.vehicle);
    for (const v of this.vehicles) if (v) v.visible = v === this.vehicle;
    if (this.cinematic) {
      if (!this.cinematicInterior) this.cinematicInterior = createCinematicInterior();
      this.active.group.add(this.cinematicInterior);
      this.cinematicInterior.visible = false;
    }
    this.distance = 0;
    this.next = 0;
    this.hold = 0;
    this.speed = 0;
    this.alt = false;
    g.release();
    g.game.cameraHistory.cut();
    g.x = origin;
    g.s = 0;
    g.y = g.v = 0;
    g.yaw = 0;
    g.pitch = -.23;
    for (const el of [g.bikeButton, g.scooterButton, g.carButton, g.liftButton, g.tip, g.scooterReadout]) if (el) el.hidden = true;
    g.bar.hidden = false;
    if (g.pad) g.pad.hidden = false;
    this.update(0, 0, 0);
  }
  action() {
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
    return;
  }
}
