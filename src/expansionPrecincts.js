import { arcade } from './districtArcades.js';

import { paddingtonFitOut } from './paddingtonFitOut.js';
import { cinemaFitOut } from './cinemaFitOut.js';
import { buildHarrowOnTheHill } from './harrowOnTheHill.js';
import { buildSouthall } from './southallPrecinct.js';
import { buildBus } from './busModel.js';
import { dressDistrict, floorContacts } from './districtInteriors.js';
import { trolley, checkInCounter } from './transportFixtures.js';
import { roofShellMesh, label } from './westScenery.js';
import * as THREE from 'three';
import { InteriorKit, canvasTexture, fitText, drawRoundel, parcelLockers, sofa, coffeeTable, armchair, liftBank, plant, roundTable, stool, lantern } from './interiorKit.js';
import { districtPlan, makeWalkPlan } from './precinctPlan.js';
import { releaseKit } from './expansionKit.js';
import { Thresholds } from './thresholds.js';
import { exhibition } from './harrowRooms.js';

// ---------------------------------------------------------------------------
// Precinct kit: compact walkable public places attached to the new stations.
// Shells register their own obstacles, floor transitions and rain cover in
// local metres. Only the current stop's precinct owns a live group.
// ---------------------------------------------------------------------------

function boardTexture(title, sub, stripe = '#132949', ink = '#ffffff') {
  return canvasTexture(768, 180, (g, w, h) => {
    g.fillStyle = '#132949'; g.fillRect(0, 0, w, h);
    g.fillStyle = stripe; g.fillRect(0, 0, w, 10);
    if(/underground|piccadilly|bakerloo|metropolitan|oxford circus/i.test(title+' '+sub)) drawRoundel(g,90,94,42);
    else {
      g.fillStyle='#ffcb48';
      g.fillRect(56,58,72,72);
      fitText(g,'↑',92,88,60,55,'#142131',700);
    }
    fitText(g, title, 178, sub ? 68 : 95, w - 200, 61, ink, 800, 'left');
    if (sub) fitText(g, sub, 178, 133, w - 198, 34, '#ffd583', 700, 'left');
  });
}

function departuresTexture(title, rows, stripe = '#132949') {
  return canvasTexture(768, 65+rows.length*44, (g, w, h) => {
    g.fillStyle = '#0b1118'; g.fillRect(0, 0, w, h);
    g.fillStyle = stripe; g.fillRect(0, 0, w, 42);
    fitText(g, title, 24, 22, w - 48, 28, '#ffffff', 800, 'left');
    rows.forEach((row, i) => {
      const y = 74 + i * 44;
      fitText(g, row[0], 24, y, 96, 24, '#ffd57a', 800, 'left');
      fitText(g, row[1], 130, y, 280, 24, '#ffffff', 700, 'left');
      fitText(g, row[2], 430, y, 110, 24, '#ffb63d', 700, 'left');
      fitText(g, row[3], 550, y, 194, 22, '#a8c6dd', 700, 'left');
    });
  });
}

function sign(k, title, sub, x, y, s, w, h, ry = 0, stripe) {
  return k.sign(boardTexture(title, sub, stripe), x, y, s, w, h, ry);
}

function wallX(api, k, x, s0, s1, h, colour, gapS = null, gapW = 0) {
  const segs = gapS == null ? [[s0, s1]] : [[s0, gapS - gapW / 2], [gapS + gapW / 2, s1]];
  for (const [a, b] of segs) {
    if (b - a <= .05) continue;
    const cs = (a + b) / 2, len = b - a;
    k.ibox('matte', colour, x, h / 2, cs, .42, h, len);
    api.solid(x, cs, .21, len / 2);
  }
}

function wallS(api, k, s, x0, x1, h, colour, gapX = null, gapW = 0) {
  const segs = gapX == null ? [[x0, x1]] : [[x0, gapX - gapW / 2], [gapX + gapW / 2, x1]];
  for (const [a, b] of segs) {
    if (b - a <= .05) continue;
    const cx = (a + b) / 2, len = b - a;
    k.ibox('matte', colour, cx, h / 2, s, len, h, .42);
    api.solid(cx, s, len / 2, .21);
  }
}

// A walk-in room: floor, four walls with one doorway, optional roof.
// A four-metre repeat with staggered stone flecks, narrow grout and
// expansion joints. InteriorKit supplies metre UVs on all merged faces.
function terrazzo(k,x,s,w,d,colour) {
  const map=canvasTexture(512,512,g=>{
    g.fillStyle='#adaaa6';g.fillRect(0,0,512,512);
    for(let i=0;i<64;i++) {
      g.fillStyle=['#faf9f7','#eeefed','#f6f5f2','#f4f4f1'][(i*7+(i>>3))%4];
      g.fillRect(i%8*64,Math.floor(i/8)*64,63,63);
    }
    let seed=217;
    const random=()=> (seed=seed*16807%2147483647)/2147483647;
    for(let n=0;n<5500;n++) {
      g.fillStyle=n%2?'#73625433':'#ffffffaa';
      g.fillRect(random()*512,random()*512,1+random()*2,1.5);
    }
    g.fillStyle='#888987';g.fillRect(0,0,512,2);g.fillRect(0,0,2,512);
  });
  map.wrapS=map.wrapT=THREE.RepeatWrapping;
  map.repeat.set(.25,.25);
  k.box(new THREE.MeshStandardMaterial({map,color:colour,roughness:.43}),x,.012,s,w,.024,d);
}

function shell(api, k, o) {
  const { x0, x1, s0, s1, h, wall } = o;
  const cx = (x0 + x1) / 2, cs = (s0 + s1) / 2, w = x1 - x0, d = s1 - s0;
  const door = o.door || 'n', gapW = o.gapW ?? 5;
  const floor = o.floor ?? 0x9c9890;
  if(api.id.startsWith('heathrow') || api.id==='paddington') terrazzo(k,cx,cs,w-.3,d-.3,floor);
  else {
    // Northwick paving continues beneath the frontages.
    const floorH=api.doors ? .05 : .024;
    k.ibox('satin',floor,cx,floorH/2,cs,w-.3,floorH,d-.3);
  }
  if (o.roof !== false) k.ibox('matte', o.roofColour ?? 0x555b60, cx, h + .08, cs, w + .4, .16, d + .4);
  // The rail directory uses different local coordinates from the west walk.
  // Put the moving panels at these actual openings, including raised decks.
  function face(edge,at,a,b,centre,gap) {
    const side=edge==='e'||edge==='w';
    if(!api.doors || edge!==door) {
      (side?wallX:wallS)(api,k,at,a,b,h,wall,centre,gap);return;
    }
    const base=o.level??0, top=Math.min(h-.25,base+(api.id==='heathrow-t5'?10.5:2.79));
    const opening=Math.min(gap,api.id==='heathrow-t5'?3.8:2.64), bottom=base+.58;
    const band=(lo,hi,y0,y1)=>{
      if(y1<=y0)return;
      const p=(lo+hi)/2;
      k.ibox('matte',wall,side?at:p,(y0+y1)/2,side?p:at,side ? .42 : hi-lo,y1-y0,side?hi-lo:.42);
    };
    for (const [lo,hi] of [[a,centre-opening/2],[centre+opening/2,b]]) {
      const p=(lo+hi)/2, span=hi-lo;
      if(span<.001)continue;
      api.solid(side?at:p,side?p:at,side ? .21 : span/2,side?span/2:.21);
      band(lo,hi,0,bottom);
      api.doors.window(side?at:p,side?p:at,span,bottom,top,side);
    }
    band(a,b,top,h);
    band(centre-opening/2,centre+opening/2,0,base);
    const x=side?at:centre, s=side?centre:at;
    api.doors.add(o.threshold??'Entrance',x,s,opening,2.38,side,base);
    api.doors.sheet(x,s,opening,base+2.55,top,side);
  }
  face('n',s0+.21,x0,x1,door==='n'?(o.doorX??cx):null,gapW);
  face('s',s1-.21,x0,x1,door==='s'||o.through?(o.doorX??cx):null,gapW);
  face('w',x0+.21,s0,s1,door==='w'?(o.doorS??cs):o.westDoor,o.westWidth??gapW);
  face('e',x1-.21,s0,s1,door==='e'?(o.doorS??cs):null,gapW);
  if (o.roof !== false) {
    api.roof(x0,x1,s0,s1, o.zone || 'hall');
    // Dropped illumination strips also make the door threshold readable at dusk.
    for (let x=x0+3; x<x1-1; x+=6) for (let s=s0+3; s<s1-1; s+=6) {
      k.ibox('glow',0xfff0d7,x,h-.1,s,.17,.07,3.8);
    }
  }
  return { cx, cs, w, d, h };
}

function ground(k, x0, x1, s0, s1, colour = 0x6f746f) {
  k.ibox('matte', colour, (x0 + x1) / 2, -.25, (s0 + s1) / 2, x1 - x0, .5, s1 - s0);
}

function slab(k, x0, x1, s0, s1, colour, y = .014, h = .028) {
  k.ibox('matte', colour, (x0 + x1) / 2, y, (s0 + s1) / 2, x1 - x0, h, s1 - s0);
}

function tree(api, k, x, s, scale = 1, leaf = 0x3f6b3a) {
  k.icyl('matte', 0x5a4535, x, 1.3 * scale, s, .17 * scale, 2.6 * scale);
  k.iball('matte', leaf, x, 3.35 * scale, s, 2.7 * scale, 3.1 * scale, 2.7 * scale);
  k.iball('matte', leaf === 0x3f6b3a ? 0x4d7c45 : leaf, x + .5 * scale, 4.1 * scale, s - .4 * scale, 1.8 * scale, 2 * scale, 1.8 * scale);
  api.solid(x, s, .38 * scale, .38 * scale);
}

function bench(api, k, x, s, ry = 0) {
  k.ibox('satin', 0x82694d, x, .46, s, 1.9, .1, .48, ry);
  k.ibox('satin', 0x82694d, x, .78, s + .2, 1.9, .42, .1, ry);
  k.ibox('metal', 0x353d42, x - .75, .23, s, .1, .46, .44, ry);
  k.ibox('metal', 0x353d42, x + .75, .23, s, .1, .46, .44, ry);
  api.solid(x, s, 1.0, .32);
}

function lampPost(api, k, x, s, h = 6) {
  k.icyl('metal', 0x2f363b, x, h / 2, s, .09, h);
  k.ibox('glow', 0xfff0c4, x, h + .02, s, .38, .09, .38);
  api.solid(x, s, .2, .2);
  api.light(x, s, h);
}

function hedge(api, k, x, s, w, d, colour = 0x456b42) {
  k.ibox('matte', colour, x, .62, s, w, 1.24, d);
  api.solid(x, s, w / 2, d / 2);
}

function busStand(api,k,x,s,route,destination) {
  const bus=buildBus(route,destination);
  bus.rotation.y=Math.sign(x)*Math.PI/2;
  bus.position.set(x,.04,-s);
  k.group.add(bus);
  api.solid(x,s,bus.userData.bodyLength/2+.1,1.43);
}

function car(api,k,x,s,colour) {
  const along=api.id==='paddington'||api.id.startsWith('heathrow');
  const yaw=along?Math.PI/2:0;
  const panel=(finish,c,u,y,v,w,h,d)=>{
    const [a,b]=k.at(x,s,yaw,u,v);
    k.ibox(finish,c,a,y,b,w,h,d,yaw);
  };
  panel('gloss',colour,0,.68,0,1.84,.77,4.35);
  panel('gloss',0x293941,0,1.28,-.26,1.72,.64,2.77);
  panel('gloss',colour,0,1.66,-.26,1.78,.14,2.83);
  for(const side of [-1,1]) {
    for(const v of [-1.6,-.26,1.09]) panel('metal',colour,side*.86,1.29,v,.08,.66,.095);
    for(const v of [-1.39,1.39]) {
      const [u,d]=k.at(x,s,yaw,side*.9,v);
      k.icyl('matte',0x191c23,u,.365,d,.34,.19,0,yaw,Math.PI/2);
      k.icyl('metal',0x919599,u,.365,d,.18,.2,0,yaw,Math.PI/2);
    }
    panel('glow',0xffefcf,side*.67,.85,2.19,.32,.17,.055);
    panel('gloss',0xb52421,side*.73,.83,-2.19,.24,.31,.05);
    panel('metal',0x879597,0,.48,side*2.18,1.86,.13,.09);
    panel('satin',side>0?0xf9f8ee:0xe1b531,0,.7,side*2.19,.52,.13,.03);
  }
  if(along) panel('glow',0xffb93c,0,1.82,.81,.47,.16,.17);
  api.solid(x,s,along?2.23:1,along?1:2.23);
}

function checkinIslands(api, k, x, s0, rows, colour = '#1f2c38', heading = 'DEPARTURES') {
  for(const side of [-1,1]) {
    const u=x+side*2.66;
    for(const d of [-4.6,-2.7,-.85]) {
      k.icyl('metal',0x49525b,u,.49,s0+d,.035,.94);
      k.icyl('metal',0x44484e,u,.056,s0+d,.17,.065);
    }
    k.ibox('fabric',0x583572,u,.9,s0-2.72,.035,.09,3.75);
    api.solid(u,s0-2.72,.17,2.05);
  }
  const rowsText = [
    ['HR 204', 'NEW YORK JFK', '07:40', 'Check-in open'],
    ['HR 118', 'DUBAI', '08:05', 'Check-in open'],
    ['HR 362', 'SINGAPORE', '08:25', 'Go to gate'],
    ['HR 447', 'TORONTO', '08:50', 'Check-in open'],
    ['HR 509', 'CAPE TOWN', '09:15', 'On time']
  ];
  k.ibox('matte', 0x1a222c, x, 3.05, s0 - 2.4, 6.4, 1.7, .18);
  for (const side of [-1, 1]) k.sign(departuresTexture(heading, rowsText, colour), x, 3.05, s0 - 2.4 + side * .11, 6.1, 1.5, side > 0 ? Math.PI : 0);
  // Freestanding departure displays have twin stanchions beside the belts.
  for(const dir of [-1,1]) {
    const u=x+dir*3.08;
    k.icyl('metal',0x49515c,u,1.13,s0-2.4,.064,2.26);
    k.solid(u,s0-2.4,.064,.064);
  }
  for (let r = 0; r < rows; r++) {
    const s = s0 + r * 5.2;
    checkInCounter(k,x,s,5.6);
    sign(k, 'CHECK-IN', '', x, .56, s-.515, 2.2, .44);
  }
}

function facadeWindows(k, x0, x1, s, face, rows, cols, hStart, hGap, colour = 0x2c3a46) {
  const w = Math.abs(x1 - x0), dx = (x1 - x0) / cols, ry = face === 'n' ? 0 : Math.PI;
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
    const wx = x0 + dx * (c + .5);
    k.ibox('gloss', colour, wx, hStart + r * hGap, s, Math.max(.6, Math.abs(dx) * .52), hGap * .52, .06, ry);
  }
}

// Build a fitted level without giving its materials to another scene. Shared
// footprints let a corridor continue through adjoining staged floors.
function onLevel(k,y,fit) {
  const deck=new InteriorKit();
  fit(deck);
  const group=deck.flush();group.position.y=y;k.group.add(group);
  k.obstacles.push(...deck.obstacles);
}
function stairs(api,k,x,s,width,length,base,rise) {
  const steps=Math.ceil(Math.abs(rise)/.17);
  for(let i=0;i<steps;i++) {
    const h=(i+1)*rise/steps;
    k.ibox('satin',i%2?0xb7ab97:0xc2b6a1,x,base+h-.11,s+(i+.5)*length/steps,width,.22,length/steps+.012);
  }
  for (const u of [x-width/2,x+width/2]){
    api.solid(u,s+length/2,.095,length/2);
    k.irod('metal',0x828789,u,base+1,s,u,base+rise+1,s+length,.055);
    for(let i=0;i<=6;i++)k.icyl('metal',0x858b8a,u,base+.5+rise*i/6,s+length*i/6,.035,1);
  }
  api.surface(x-width/2,x+width/2,s,s+length,(_,v)=>base+rise*(v-s)/length);
}

// ---------------------------------------------------------------- Northwick
function buildNorthwick(api, k) {
  ground(k, -76, 76, -16, 172, 0x6e746c);

  // Northwick Avenue forecourt and station building on Northwick Avenue.
  slab(k, -26, 26, -16, 16, 0x9a9a94);
  shell(api,k,{x0:-9,x1:9,s0:-14,s1:-5,h:4.2,wall:0xc9c0ad,floor:0x8f8b84,door:'s',doorX:0,gapW:6,zone:'station'});
  sign(k,'NORTHWICK PARK','Metropolitan line  ·  Zone 4',0,5.6,-4.95,7.6,1.8,Math.PI,'#9b0058');
  k.ibox('satin', 0x9b0058, 0, 4.55, -4.6, 12, .28, 2.4);
  k.ibox('metal', 0x3a4248, 0, 2.22, -13.75, 4.6, 4.1, .12);
  sign(k,'TRAINS','Metropolitan line',0,3.1,-13.46,4.2,.95,Math.PI,'#efc230');
  for (const x of [-5,-3,3,5]) {
    k.ibox('metal',0x596271,x,.54,-9,.45,1.08,1.9);
    k.ibox('glow',0x84cd88,x,1.11,-9,.32,.06,.36);
    api.solid(x,-9,.24,1);
  }
  // Ceramic courses and window reveals continue from the entrance through
  // the station, keeping the open middle lanes in the existing barrier line.
  for(const dir of [-1,1]){
    const u=dir*8.74;
    k.ibox('gloss',0xe8dfce,u,1.27,-9.5,.1,2.46,8.5);
    for(const h of [.22,1.8,2.45])k.ibox('satin',0x773955,u-dir*.065,h,-9.5,.045,.095,8.5);
    for(let d=-13.36;d< -5.3;d+=.64)k.ibox('matte',0xc1b9a6,u-dir*.057,1.22,d,.02,2.18,.013);
    for(let j=0;j<4;j++){
      const x=dir*(3.92+j*1.24);
      k.ibox('satin',0xbbac97,x,2.54,-4.76,1.18,1.36,.18);
      k.ibox('gloss',0x506365,x,2.56,-4.64,.96,1.09,.08);
      k.ibox('metal',0x776b5e,x,2.71,-4.58,.99,.055,.05);
    }
  }
  sign(k,'HARROW CAMPUS   →','←   Pryors Path   ·   The Fairway',0,2.82,-5.64,5.6,1.1);
  // The kiosk is on the island, not on Northwick Avenue.
  api.solid(-22,2,.06,.06);
  // Bus stop and bins on the avenue.
  k.icyl('metal', 0x49545e, -22, 1.5, 2, .06, 3);
  sign(k, 'H18  H19', 'Bus stop', -21.9, 2.6, 2.2, 1.5, .7, Math.PI / 2, '#d22b2b');
  bench(api, k, -17, 4, 0);

  for(const [x,s,text] of [[-19,15,'182 · University of Westminster'],[16,4,'TAXIS']]) {
    k.icyl('metal',0x3c474c,x,1.6,s,.08,3.2);
    api.solid(x,s,.08,.08);
    sign(k,text,'Wembley Park',x,3,s-.1,4,1);
  }
  // Watford Road.
  slab(k, -76, 76, 16, 26, 0x3e4246, -.02, .04);
  slab(k, -76, 76, 16, 17, 0x9c9c96, .03, .02);
  slab(k, -76, 76, 25, 26, 0x9c9c96, .03, .02);
  k.ibox('satin', 0xf1efe6, -8, .031, 18, .35, .02, 3.6);
  for (const x of [-8, 0, 8]) k.ibox('satin', 0xf1efe6, x, .031, 21, 4.4, .02, .35);

  // Harrow campus: quad, The Forum, library, blocks, gallery and sports hall.
  slab(k, -48, 70, 26, 90, 0x777f6d);
  slab(k, -10, 36, 48, 84, 0x5d8a50);                    // quad lawn
  slab(k, -10, 36, 64, 68, 0xb3aa97);                    // cross path
  slab(k, 12, 16, 26, 90, 0xb3aa97);                     // main path to Forum
  shell(api, k, { x0: -8, x1: 18, s0: 26, s1: 46, h: 5.2, wall: 0xcfc6b8, floor: 0xb9b4a9, door: 'n', doorX: 14, gapW: 5 });
  api.roof(-8,18,26,46,'dining');
  sign(k, 'THE FORUM', 'Reception  ·  The Street  ·  Café', 14, 5.9, 25.8, 8.4, 1.9, 0, '#5c4a86');
  k.ibox('satin', 0x7d7a74, 4, .56, 36, 7, 1.12, 1.4);      // reception desk
  api.solid(4, 36, 3.5, .7);
  sign(k, 'THE STREET', 'Café  /  Student services', 4, 2.7, 35.2, 4.8, 1.05, 0);
  for(let i=0;i<66;i++)k.ibox('satin',i%3?0xb28462:0xbf9a76,.6+i*.104,.54,35.27,.072,.91,.084);
  for(const x of [-4,0,4,8])lantern(k,x,34.8,5.2,3.2,.51);
  for (const [cx, cs] of [[-2, 41], [9, 41]]) {
    k.ibox('satin', 0xd9d2c5, cx, .74, cs, 1.8, .07, .9);
    k.ibox('metal', 0x333c44, cx, .37, cs, .09, .74, .74);
  }
  shell(api, k, { x0: -48, x1: -16, s0: 34, s1: 62, h: 9.5, wall: 0xa87153, floor: 0x8a8780, door: 'e', doorS: 52, gapW: 5 });
  api.roof(-48,-16,34,62,'library');
  sign(k, 'HARROW LIBRARY', '& Student Centre', -16.3, 9.9, 52, 8, 1.8, Math.PI / 2, '#4c3a70');
  for (const rs of [40, 46, 56, 61]) {
    k.ibox('satin', 0x8b6a45, -33, 1.5, rs, 14, 3, .7);
    api.solid(-33, rs, 7, .45);
  }
  shell(api, k, { x0: 40, x1: 64, s0: 30, s1: 58, h: 10.5, wall: 0xb98e72, floor: 0x969089, door: 'w', doorS: 46, gapW: 5 });
  sign(k, 'MARIA HEWLETT', 'A Block', 39.7, 10.9, 46, 8, 1.8, -Math.PI / 2, '#5c4a86');
  // Ground-floor broadcast suite. Leave the west approach open for
  // a clear view past the pedestals into the cyclorama.
  sign(k,'BROADCAST STUDIO','Harrow Campus',39.72,3.5,46,5.8,1.13,-Math.PI/2,'#633462');
  k.ibox('matte',0x387652,61,2.4,46,.18,4.8,12);
  k.ibox('matte',0x387652,58,.045,46,6,.05,12);
  api.solid(61,46,.09,6);
  for(const s of [42,50]) {
    k.icyl('metal',0x23252b,51,.74,s,.085,1.45);
    k.ibox('matte',0x24262b,51,1.53,s,.72,.4,.42);
    k.icyl('metal',0x181b1c,51.48,1.53,s,.17,.34,0,0,Math.PI/2);
    k.ibox('glow',0x97bacc,50.63,1.53,s,.03,.27,.33);
    for(let j=0;j<3;j++) k.irod('metal',0x3f454b,51,.97,s,51+.55*Math.cos(j*2.094),.04,s+.55*Math.sin(j*2.094),.043);
    api.solid(51,s,.65,.56);
  }
  for(const x of [49,54,59]) {
    k.irod('metal',0x343639,x,5.7,31,x,5.7,57,.08);
    for(const s of [41,46,51]) {
      k.ibox('matte',0x333333,x,5.52,s,.84,.32,.6);
      k.ibox('glow',0xfff3dc,x,5.35,s,.78,.03,.54);
    }
  }
  k.lamp(0xfff3d9,14,11,56,4.95,46);
  shell(api, k, { x0: 18, x1: 38, s0: 52, s1: 68, h: 5.2, wall: 0xd9d2c4, floor: 0xb7b2a7, door: 'n', doorX: 28, gapW: 5 });
  api.roof(18,38,52,68,'gallery');
  sign(k, 'LONDON GALLERY WEST', 'Free entry', 28, 5.9, 51.8, 8.4, 1.9, 0, '#34465c');
  for (const gx of [23, 29, 34]) {
    k.ibox('satin', 0xf1ece2, gx, 1.8, 60, 3.2, 2.2, .18);
    k.sign(exhibition('Editions','London Gallery West',gx),gx,1.8,59.88,1.94,1.94);
    api.solid(gx, 60, 1.7, .2);
  }
  shell(api, k, { x0: 40, x1: 68, s0: 66, s1: 90, h: 8, wall: 0xbfb6a6, floor: 0x9a8f7a, door: 'w', doorS: 78, gapW: 6 });
  sign(k, 'HARROW SPORTS HALL', 'Building S', 39.7, 8.4, 78, 8.2, 1.8, -Math.PI / 2, '#3d6b52');
  for (const tx of [-2,4,24,30]) tree(api,k,tx,tx<10?52:78,1.05);
  shell(api,k,{x0:-35,x1:-17,s0:69,s1:85,door:'e',doorS:77,h:6,wall:0xab7558,zone:'student'});
  sign(k,'STUDENTS’ UNION','E Block',-16.72,3.75,77,6,1.4,Math.PI/2,'#5c4a86');
  sofa(k,-26,83,0x50736a); roundTable(k,-26,80,1,.75);
  for(const x of [-28,-24])stool(k,x,80,0x966347,.47);
  for(const s of [40,46,56,61]) for(let x=-39;x<-26;x+=.42) for(let j=0;j<4;j++) {
    const shade=[0x863e33,0x385771,0x57574b,0x9b8064][(Math.floor(x*8)+j+500)%4];
    k.ibox('matte',shade,x,.42+j*.64,s-.37,.36,.53,.06);
  }
  for(const s of [41,48,57]) {
    coffeeTable(k,-21,s,3,1,0,0x987754,0x424443,.76);
    for(const dx of [-.9,.9])stool(k,-21+dx,s-1,0x4c5860,.45);
  }
  for(const x of [-2,9]){api.solid(x,41,.96,.52);stool(k,x,42,0x77588a,.48);}
  for(const [a,b,s] of [[-48,-16,33.94],[40,64,29.94],[40,68,65.94]])facadeWindows(k,a,b,s,'n',2,9,3,3);
  for(const x of [-22,-10])api.doors.add('Changing room',x,154,2.4,2.25,true);
  api.doors.add('Laundry',51,107,2,2.21);
  for(const i of [1,2])api.doors.add(i===1?'Shared kitchen':'Study bedroom',58,106+i*20,2.4,2.23,true,i*3);
  api.doors.add('En suite',63,148,1.35,2.2,false,6);
  // Representative perimeter masses: campus stops at the hospital boundary.
  for(const [x,s,w,d,h] of [[-64,57,20,50,24],[-68,36,13,22,32],[50,-11,48,10,12],[-48,-10,48,10,15]]) {
    k.ibox('matte',0xb7af9c,x,h/2,s,w,h,d); api.solid(x,s,w/2,d/2);
    facadeWindows(k,x-w/2,x+w/2,s+d/2+.03,'s',Math.floor(h/3)-1,Math.floor(w/2),3,3);
  }
  sign(k,'NORTHWICK PARK HOSPITAL','Watford Road',-53.92,5,50,10,2,Math.PI/2);
  sign(k,'HARROW CAMPUS','Watford Road · The Forum  →',-3,2.4,25.64,6,1.35,0,'#57468b');
  for(const s of [8,29,59,86,111,135])lampPost(api,k,-10.25,s);
  for(const x of [19,37,44,55,67])lampPost(api,k,x,94);
  for(const s of [2,35,60,78,101,123,151])tree(api,k,-50,s,1.6,0x89733e);
  for(let i=0;i<26;i++)tree(api,k,-73,86+i*2.7,1.55+i%5*.21,i%2?0x877044:0x627048);
  for (const bs of [54, 60, 72, 78]) bench(api, k, 8, bs);

  // Northwick Park (Brent): Pryors Path, the brook, fields and pavilion.
  slab(k, -76, 40, 90, 154, 0x5f8a51);                   // parkland
  slab(k, -14, -11, 8, 150, 0xb8ad95);                   // Pryors Path
  slab(k, -14, -11, 22, 28, 0xb8ad95);                   // crossing Watford Road
  // Brook runs beside (not through) the library. Two crossing decks leave
  // the playing fields accessible from the station side of Pryors Path.
  slab(k, -40,-37,65,155,0x3f6d7a,.04,.026);
  slab(k,-39.4,-37.6,65,155,0x6fa3b3,.05,.024);
  for(const [a,b] of [[65,95],[99,132],[136,155]])api.solid(-38.5,(a+b)/2,1.52,(b-a)/2);
  for(const s of [97,134]){
    slab(k,-42,-35,s-2,s+2,0xa48d6e,.08,.08);
    for(const d of [-1.94,1.94]) {
      k.ibox('metal',0x444c43,-38.5,1.05,s+d,6.6,.09,.08);
      api.solid(-38.5,s+d,3.3,.06);
      for(const x of [-41.6,-38.5,-35.4])k.icyl('metal',0x444c43,x,.56,s+d,.05,1);
    }
  }
  for (const [x0, x1, s0, s1] of [[-68, -44, 94, 120], [-68, -44, 124, 150], [-2, 22, 94, 118]]) {
    slab(k, x0, x1, s0, s1, 0x4e8046);
    k.ibox('satin', 0xf1efe6, (x0 + x1) / 2, .03, s0 + 3, x1 - x0 - 4, .02, .22);
    k.ibox('satin', 0xf1efe6, (x0 + x1) / 2, .03, s1 - 3, x1 - x0 - 4, .02, .22);
  }
  slab(k, 8, 24, 122, 136, 0xb9b28c);                    // cricket square
  for (let x = -70; x <= 36; x += 16) tree(api, k, x, 98 + ((x + 70) % 5) * 9, .95 + ((x + 70) % 3) * .12);
  for (let s = 114; s <= 150; s += 18) tree(api, k, 30, s, 1.05);
  // Pavilion: central hall and 24 changing rooms, brick, circa 1950.
  shell(api, k, { x0: -28, x1: -4, s0: 148, s1: 164, h: 4.6, wall: 0x9c5b45, floor: 0x8f8a80, door: 'n', doorX: -16, gapW: 6, roofColour: 0x6c4a3c });
  sign(k, 'NORTHWICK PARK PAVILION', 'Sports hall  ·  Changing rooms  ·  Reception', -16, 5.3, 147.8, 9, 2, 0, '#7a2f2f');
  for(const x of [-22,-10]) {
    wallX(api,k,x,148.5,163.5,3.5,0xd7cfb9,154,2.4);
    for(const s of [150,159,161])bench(api,k,x+(x===-22?-2.6:2.6),s);
    sign(k,'CHANGING',x===-22?'Rooms 1 – 12':'Rooms 13 – 24',x,2.8,153.4,2.8,.7);
  }
  slab(k, -70,-42,139,148,0x44494d,.04,.03);                // Fairway car park
  for(let x=-68;x<=-42;x+=4) k.ibox('satin',0xe4e0d2,x,.065,143,.12,.02,8);
  // Play and exercise are on the field side of the hall boundary.
  slab(k,7,26,138,154,0x8c7f68,.04,.024);
  for(const [x,col] of [[10,0xc9594a],[16,0xd9b23f],[22,0x4f86bd]]) {
    k.icyl('satin',col,x,1.1,144,.7,2.2);
    k.icone('satin',0xd2c7ae,x,2.85,144,.9,1.3);api.solid(x,144,.75,.75);
  }
  k.ibox('satin',0x4c8e63,16,1.2,149,4.8,.16,1.1,.32);api.solid(16,149,2.6,1.4);
  slab(k,26,38,132,147,0x6c7f6a,.04,.024);
  for(let x=28;x<=36;x+=4) {
    k.icyl('metal',0x343c42,x,.9,138,.08,1.8);
    k.ibox('metal',0x343c42,x,1.8,138,2.6,.1,.1);api.solid(x,138,1.3,.2);
  }
  // The Fairway along the southern edge.
  slab(k, -76, 76, 164, 170, 0x3e4246, -.02, .04);

  // Harrow Hall on the east side of campus: brick and sage pavilions, white
  // steel canopies and a purple/blue glazed link.
  slab(k, 42, 72, 92, 156, 0x777f6d);
  for (let i = 0; i < 3; i++) {
    const s0 = 100 + i * 20, s1 = s0 + 13;
    const y=i*3;
    shell(api,k,{x0:46,x1:66,s0,s1,h:9.3,wall:0x9b6448,floor:0x8c8880,door:'n',through:i<2,doorX:56,gapW:4.4,roofColour:0x50575c,zone:'student',level:y,threshold:['Harrow Hall','Kitchen level','Study level'][i]});
    for(const x of [50,62]) for(let j=0;j<3;j++) {
      if(j===i)continue;
      k.ibox('matte',0x8f9d7f,x,1.65+j*3,s0-.02,7.8,2.66,.16);
      facadeWindows(k,x-3.5,x+3.5,s0-.12,'n',1,3,1.65+j*3,3);
    }
    k.ibox('satin',0xf0f0ea,56,y+2.94,s0-1.6,8.4,.1,3.2);
    if(!i)for(const x of [52,60]){ k.icyl('metal',0xdfe2e2,x,1.45,s0-3,.09,2.9);api.solid(x,s0-3,.1,.1); }
    sign(k,'HARROW HALL',['Reception  ·  Lawns  ·  Link','First floor  ·  Kitchen','Second floor  ·  Rooms'][i],56,y+2.48,s0-.54,4.3,.75,0,'#5b4a86');
    k.ibox('satin',0xa59c90,56,y-.052,s0+6.5,19.5,.15,12.9);
    if(i<2) k.ibox('matte',0xeee9df,56,y+2.93,s0+6.5,19.5,.14,12.9);
    for(let d=2;d<13;d+=3)k.ibox('glow',0xffeed9,56,y+2.81,s0+d,1.15,.048,.22);
    api.surface(46,66,s0,s1,()=>y);
  }
  // Glazed link between pavilions.
  for (const ls of [113,133]) {
    const y=ls===113?0:3;
    stairs(api,k,56,ls,4.4,7,y,3);
    api.roof(53.8,58.2,ls,ls+7,'student');
    for(let d=0;d<7;d++) {
      const level=y+(d+.5)*3/7;
      for(const x of [53.8,58.2]) {
        api.doors.sheet(x,ls+d+.5,1,level-.24,level+3.08,true);
        k.ibox('metal',0xe0e4eb,x,level+1.4,ls+d,.12,3.38,.09);
      }
      k.ibox('satin',0x8278ad,56,level+3,ls+d+.5,4.5,.15,1.04);
    }
  }
  slab(k, 44, 68, 96, 98, 0x5d8a50);
  bench(api, k, 44, 116); bench(api, k, 44, 138);
  tree(api, k, 40, 96, .9); tree(api, k, 40, 120, .95); tree(api, k, 40, 146, 1);
  // Harrow Hall lobby interior: reception desk and noticeboard on the first block.
  k.ibox('satin',0x7d7a74,50,.56,105,4,1.12,1.2);api.solid(50,105,2,.6);
  sign(k,'RECEPTION','Harrow Hall · Security',50,2.1,104.2,3.7,.85,0,'#5b4a86');
  sign(k,'NOTICE BOARD','Residents',46.55,1.7,103,2.4,.9,Math.PI/2,'#4a6b8a');
  parcelLockers(k,49,101.1,Math.PI,6,4,0x516a70);
  wallS(api,k,107,46.4,53.8,2.8,0xe6e1d7,51,2);
  sign(k,'LAUNDRY','Wash · Dry',51,2.3,106.76,2,.54);
  for(const x of [48,49.4,50.8,52.2]){
    k.ibox('satin',0xe4e4dc,x,.59,111.7,1.21,1.18,1.15);
    k.icyl('metal',0x3e4547,x,.54,111.08,.38,.1,Math.PI/2);
    k.icyl('gloss',0x638497,x,.54,111,.29,.08,Math.PI/2);
    k.ibox('glow',0x68d3ae,x+.33,1.04,111.07,.23,.09,.05);api.solid(x,111.7,.63,.7);
  }
  api.roof(46.4,53.8,107,112.6,'hall');
  sofa(k,62,107.8,0x536e71,0,3.2);armchair(k,64,104,0x826369,Math.PI);
  coffeeTable(k,62,106.5,1.7,.86);plant(k,64.7,109.8);
  sign(k,'COMMON ROOM','Residents',62,2.25,102,3.4,.68,Math.PI);
  for(let i=0;i<3;i++){
    onLevel(k,3*i,deck=>{
      const s=100+20*i;
      liftBank(deck,51,s+2,Math.PI,1,0x666a81,['1 · Kitchen','2 · Rooms','G · Reception'][i]);
      if(!i)return;
      for(const x of [54,58]){
        wallX(api,deck,x,s+.45,s+12.5,2.85,0xe4ded3,s+6,2.4);
        for(const d of [4,10]){
          deck.ibox('matte',0x846147,x+(x===54?.24:-.24),1.08,s+d,.08,2.16,1.14);
          deck.ibox('glow',0x9debb3,x+(x===54?.3:-.3),1.4,s+d+.39,.05,.1,.09);
          sign(deck,String(i*100+(x===54?1:2)+(d===4?0:2)),'',x+(x===54?.295:-.295),1.76,s+d,.65,.25,x===54?Math.PI/2:-Math.PI/2);
        }
      }
      if(i===1){
        sign(deck,'KITCHEN','Shared dining',57.76,2.4,s+6,2.4,.65,-Math.PI/2);
        deck.ibox('satin',0xbdb6a4,64.8,.46,s+6,1.05,.92,9);
        deck.ibox('satin',0x46484c,64.8,.97,s+6,1.1,.08,9.1);api.solid(64.8,s+6,.6,4.6);
        for(const d of [3,5,7,9])deck.ibox('satin',0xe5e2ce,65.16,1.96,s+d,.72,.74,1.92);
        coffeeTable(deck,61.7,s+6,2.5,1.5,0,0xb99772,0x3b4147,.75);
        for(const d of [4.6,7.4])for(const x of [61,62.4])stool(deck,x,s+d,0x5c806b,.46);
      } else {
        sign(deck,'STUDY BEDROOM','En suite',57.76,2.4,s+6,2.4,.65,-Math.PI/2);
        deck.ibox('matte',0x775c44,63.8,.23,s+3,1.6,.46,3.45);
        deck.ibox('fabric',0xb2c5ca,63.8,.56,s+3,1.6,.22,3.42);
        deck.ibox('fabric',0xf6efde,63.8,.75,s+1.77,1.25,.17,.62);api.solid(63.8,s+3,.83,1.75);
        coffeeTable(deck,60.7,s+2,2.35,.85,0,0xba9467,0x383d46,.75);armchair(deck,60.7,s+3,0x556786);
        wallS(api,deck,s+8,61.4,65.55,2.8,0xf5efe4,63,1.35);
        wallX(api,deck,61.4,s+8,s+12.5,2.8,0xf5efe4);
        deck.ibox('satin',0xf0f1ec,64,.1,s+11,1.7,.2,1.7);
        deck.ibox('gloss',0x8da4a6,64.4,1.65,s+12.4,1.15,1.3,.06);
        deck.ibox('satin',0xf5f2e7,62.28,.8,s+11.9,1.1,.22,.85);api.solid(62.28,s+11.9,.6,.48);
      }
    });
    api.lift(51,103+20*i,51,103+20*((i+1)%3),['Lift · Kitchen','Lift · Rooms','Lift · Reception'][i]);
  }
}

// ---------------------------------------------------------------- Regent St
function buildRegent(api, k) {
  // Open the ground only under the lower-ground wing, not across the street.
  for(const [a,b,c,d] of [[-21,32,-148,131],[-38,-21,-148,43],[-38,-21,65,131],[-38,-37,43,65]])ground(k,a,b,c,d,0x8e8c85);
  // The staged walk is ~193 metres along the street axis. Successive short
  // bays bend the southern sightline towards the Circus and keep the path open.
  for(let i=0;i<16;i++) {
    const s=-142+i*8, center=4*Math.sin(Math.PI*i/16), tilt=-Math.atan(Math.PI*.03125*Math.cos(Math.PI*i/16));
    k.ibox('matte',0x44484a,center,.02,s,7,.04,8.35,tilt);
    k.ibox('satin',0xeee7d9,center,.052,s,.12,.02,3.8,tilt);
    for (const dir of [-1,1]) {
      k.ibox('satin',0xbfb8a7,center+dir*3.7,.04,s,.41,.09,8.35,tilt);
      if(i===2 || i===9)continue;
      const x=center+dir*16,face=x-dir*6.95;
      k.ibox('matte',i%3?0xcfc1a6:0xdbccba,x,9.5,s,14,19,8.18,tilt);
      api.solid(x,s,7.36,4.2);
      for(const h of [3.9,8,17.6,19])k.ibox('satin',0xe8dfce,face-dir*.14,h,s,.62,.34,8.25,tilt);
      for(const d of [-2.6,0,2.6]) {
        const u=face-dir*.32-d*Math.sin(tilt);
        for(const y of [2,6,10,13,16]) k.ibox('gloss',0x364252,u,y,s+d,.14,y===2?3:1.75,1.84,tilt);
        k.ibox('satin',0xede4d3,u-dir*.14,9.8,s+d+1.15,.42,11.6,.24,tilt);
      }
      if(i%3===0)lampPost(api,k,center+dir*6.9,s);
    }
  }
  slab(k,-37,32,-129,-121,0x404547,.053,.025);
  for(let i=-6;i<=6;i++)k.ibox('satin',0xf3ebd8,i,.076,-125,.52,.02,6);
  sign(k,'LITTLE TITCHFIELD STREET','W1',11,3.4,77.5,6,1);
  slab(k,5,32,73,77,0x46494a);
  slab(k, -3.4, 3.4, -10, 128, 0x3b3f43, .012, .024);     // Regent Street carriageway
  slab(k, -4.2, -3.4, -10, 128, 0xa9a69e, .02, .04);
  slab(k, 3.4, 4.2, -10, 128, 0xa9a69e, .02, .04);
  slab(k, -22, 22, 8, 14, 0x3b3f43, .012, .024);          // Oxford Circus crossing
  for (const x of [-6, 6]) {
    slab(k, x - 2.2, x + 2.2, 9, 13, 0x8e8c85, .03, .03);
    for (let i = 0; i < 5; i++) k.ibox('satin', 0xf1efe6, x - 1.8 + i * .9, .05, 9, .42, .02, 4);
  }

  // Portland-stone terraces either side of the street (Nash quadrant).
  const rows = [
    [-21, -9, -4, 32, 18, 0xcabda6], [-21, -9, 80, 122, 16, 0xd0c4ae],
    [9, 21, -4, 34, 17, 0xc6b9a2], [9, 21, 42, 72, 19, 0xcfc2ab], [9, 21, 78, 122, 15, 0xc4b7a0]
  ];
  for (const [x0, x1, s0, s1, h, col] of rows) {
    k.ibox('matte', col, (x0 + x1) / 2, h / 2, (s0 + s1) / 2, x1 - x0, h, s1 - s0);
    api.solid((x0 + x1) / 2, (s0 + s1) / 2, (x1 - x0) / 2, (s1 - s0) / 2);
    const faceX = x0 < 0 ? x1 + .03 : x0 - .03;
    const dir=x0<0?1:-1;
    // Continuous plinths, recessed display panes and brass glazing bars.
    // These are scenery on the solid frontage, not additional shop doors.
    const bays=Math.max(1,Math.floor((s1-s0)/4.2)), pitch=(s1-s0)/bays;
    for(let i=0;i<bays;i++){
      const c=s0+(i+.5)*pitch;
      k.ibox('satin',0x343b37,faceX+dir*.09,1.64,c,.16,3.15,pitch-.22);
      k.ibox('gloss',i%3?0x536465:0x4c5550,faceX+dir*.19,1.62,c,.055,2.43,pitch-.57);
      for(const j of [-1,0,1])k.ibox('metal',0x84755c,faceX+dir*.234,1.65,c+j*(pitch-.56)*.49,.044,2.51,.045);
      k.ibox('satin',0xd6cbb7,faceX+dir*.13,2,c+pitch*.5,.34,4,.27);
      k.ibox('satin',0xe8dfce,faceX+dir*.17,3.29,c,.41,.13,pitch);
    }
    for (let y = 4.5; y < h - 1; y += 3.4) for (let s = s0 + 2.4; s < s1 - 1; s += 3.1) {
      k.ibox('gloss', 0x2f3d4a, faceX, y, s, .08, 1.7, 1.35);
    }
    k.ibox('satin', 0xe0d6c2, faceX, 3.3, (s0 + s1) / 2, .12, .32, s1 - s0);
  }

  // 309 Regent Street: pale stone Beaux-Arts frontage, giant first-floor arches.
  const b = { x0: -21, x1: -9, s0: 36, s1: 74, h: 20, wall: 0xd8cebb };
  shell(api, k, { ...b, floor: 0xc9c5ba, door: 'e', doorS: 55, gapW: 5, westDoor:47,westWidth:3.6,roofColour: 0x5b6166 });
  k.ibox('satin',0xeee7d9,-15,6.8,55,11.8,.22,37.2);
  k.ibox('metal',0x795335,-8.7,3.22,55,.24,.68,5.4);
  sign(k,'309   ·   REGENT STREET','',-8.55,3.2,55,4.9,.55,Math.PI/2,'#947345');
  for (const s of [47,51,55])lantern(k,-14.5,s,6.65,3.6,.63);
  api.roof(-20.6,-9.4,58.4,73.6,'theatre');
  for (const u of [-20.48,-9.52])for(let s=37;s<46.5;s+=.9)k.ibox('satin',0x845d39,u,1.55,s,.13,3.1,.86);
  wallS(api,k,46.4,-20.4,-9.6,4.7,0x865939,-13.6,3.1);
  sofa(k,-18.7,37.3,0x376459,Math.PI,2.4);
  coffeeTable(k,-18.6,40.4,1.8,.82,0,0x9b7455);
  k.ibox('satin',0x866446,-18.1,.54,50.2,3.9,1.08,1.05);api.solid(-18.1,50.2,2,.56);
  for (const x of [-16.7,-18.1,-19.5])stool(k,x,51.15,0x5b7264,.73);
  // Side annex: separate top landing, enclosed stair and walk-in basement.
  api.roof(-37,-21,43,65,'dining');
  api.solid(-31.5,49.5,5.5,6.5);api.solid(-21.46,52.5,.49,3.5);
  slab(k,-26,-21,43,49,0xd3cabc,-.04,.1);
  k.ibox('matte',0xb8a991,-29,3.76,54,16,.22,22);
  stairs(api,k,-24,49,4,7,0,-3);
  api.surface(-37,-21,56,65,()=>-3);
  onLevel(k,-3,deck=>{
    slab(deck,-37,-21,56,65,0x937861,-.06,.16);
    wallS(api,deck,43,-37,-21,7,0xd6cdb9);
    wallS(api,deck,65,-37,-21,7,0xd6cdb9);
    wallX(api,deck,-37,43,65,7,0x8c938f);
    wallX(api,deck,-26,43,56,7,0x416460);
    wallS(api,deck,56,-37,-26,7,0x416460);
    wallX(api,deck,-21,56,65,3,0xd9cfb5);
    wallX(api,deck,-22,49,56,7,0xd9cfb5);
    sign(deck,'THE DEEP END','Lower ground · Café',-30,2.45,64.7,6,1,0,'#2c5c63');
    for(const x of [-34,-30]) {roundTable(deck,x,58.5,.84,.74);stool(deck,x,59.8,0x526962,.5);}
    sofa(deck,-29,63.5,0x376459,0,3.6);
    liftBank(deck,-34,64.4,0,1,0x727d7b,'Ground floor');
  });
  liftBank(k,-24,43.6,Math.PI,1,0x727d7b,'The Deep End');
  api.lift(-24,45.1,-34,63,'Lift · The Deep End');api.lift(-34,63,-24,45.1,'Lift · Foyer');
  // Model the architrave proud of each glazed bay. The street door falls
  // between the middle pair; nothing projects into its clear opening.
  arcade(k.group,'309 Regent Street · moulded stone windows',
    [40,46,52,58,64,70].map(s=>[-8.63,6.8,-s]),
    {radius:1.55,rise:1.55,band:.18,depth:.19,colour:0xe6dcc8,yaw:Math.PI/2});
  for (let s = 40; s <= 70; s += 6) {
    k.ibox('satin', 0xf1eade, -8.86, 4.9, s, .14, 3.8, 3.6);
    k.ibox('gloss', 0x33414d, -8.76, 4.5, s, .1, 2.9, 2.5);
    k.icyl('satin', 0xf1eade, -8.86, 6.8, s, 1.8, .14, 0, 0, Math.PI / 2);
    k.icyl('gloss', 0x33414d, -8.76, 6.8, s, 1.25, .1, 0, 0, Math.PI / 2);
  }
  for (let y = 9.5; y < 19; y += 3.3) for (let s = 39; s < 73; s += 3.4) {
    if (s > 52 && s < 58) continue;
    k.ibox('gloss', 0x2f3d4a, -8.88, y, s, .08, 1.8, 1.4);
  }
  k.ibox('satin', 0xe6dcc7, -8.8, 8.4, 55, .2, .5, 38);
  for (const s of [37.2, 54.9, 57.4, 72.8]) k.ibox('satin', 0xece4d2, -8.8, 10.4, s, .26, 6.2, 1.1);
  sign(k, 'UNIVERSITY OF WESTMINSTER', '309 REGENT STREET', -8.6, 11.6, 55, 10, 2.1, Math.PI / 2, '#3a3f66');
  // Regent Street Cinema marquee.
  k.ibox('satin', 0x742632, -8.2, 3.5, 69, 1.4, .8, 6);
  sign(k, 'REGENT STREET CINEMA', 'Screen dark  ·  1896', -7.48, 3.5, 69, 5.6, .76, Math.PI / 2, '#8c2332');
  // Interior: marble foyer, Fyvie Hall oak, cinema auditorium, Deep End café.
  slab(k, -20.5, -9.5, 36.5, 73.5, 0xd9d5cc, .03, .035);
  wallX(api, k, -17.5, 36.6, 46.4, 5, 0x8a5c34, 41.5, 3.6);       // Fyvie Hall screen wall
  k.ibox('satin', 0x5f7482, -14.5, 2.2, 36.9, 5.6, 3.2, .3);
  k.ibox('satin', 0x8e6236, -15.4, .78, 41.5, 5.4, .12, 1.5);
  for (const dx of [-18.2, -12.6]) k.ibox('satin', 0x8e6236, dx, .39, 41.5, .22, .78, 1.3);
  api.solid(-15.4, 41.5, 2.8, .85);
  // Rail-and-stile oak panelling and ceiling coffers stop at the wing wall;
  // the existing centre aisle and opening are unchanged.
  for(const u of [-20.36,-9.64]){
    for(const h of [.31,1.15,2.64])k.ibox('satin',0x60452f,u,h,41.55,.09,.11,8.9);
    for(let d=37.42;d<46;d+=1.15)k.ibox('satin',0xac835b,u,1.51,d,.1,2.26,.072);
  }
  for(const d of [38.3,40.5,42.7,44.9]){
    k.ibox('satin',0xb6a487,-14.92,6.57,d,11.25,.25,.23);
    k.ibox('satin',0xe4d9c6,-14.92,6.43,d,11.33,.065,.3);
  }
  sign(k,'FYVIE HALL','Oak panelled hall',-13.6,3.3,46.67,4.4,1.1,Math.PI,'#6c4a2c');
  sign(k,'← THE DEEP END','Café · Lower ground',-17.8,2.4,48.95,3.6,.85,Math.PI,'#2c5c63');
  k.ibox('satin', 0xa9a39a, -18, .56, 58, 3.8, 1.12, 1.1);
  api.solid(-18, 58, 1.9, .55);
  sign(k, 'THE HIDEAWAY', 'Student space', -16, 3.0, 37.4, 4.2, 1.0, 0, '#5c4a86');
  sign(k, 'GALLERY COFFEE SHOP', 'Counter', -18.4, 3.0, 49.5, 4.2, 1.0, 0, '#6c4a2c');
  // Cinema auditorium at the rear.
  wallS(api, k, 58.4, -20.4, -9.6, 6.5, 0x6f2a33, -13.4, 3.4);
  k.ibox('matte', 0x898581, -14.92, 3.4, 73.2, 9, 4.6, .16);

  for (let r = 0; r < 5; r++) for (const cx of [-19.1, -16.6, -14.1]) {
    const s=61+r*2.4;
    for(const dx of [-.38,.38]) {
      k.ibox('metal',0x272428,cx+dx,.23,s,.46,.46,.46);
      k.ibox('fabric',0x872e3f,cx+dx,.485,s,.68,.15,.62);
      k.ibox('fabric',0x672031,cx+dx,.83,s-.32,.68,.86,.16);
      k.ibox('satin',0x3a2528,cx+dx+.36,.635,s,.07,.095,.64);
    }
    api.solid(cx,s-.04,.78,.36);
  }
  cinemaFitOut(k);
  sign(k, 'Way out  →', 'Regent Street', -9.8, 2.6, 55, 3.4, .8, -Math.PI / 2, '#efc230');

  // Oxford Circus corner furniture and street name.
  k.ibox('satin',0x1d3f78,0,1.45,-141,5.4,2.9,2.2);
  k.ibox('satin',0x1d3f78,0,3.05,-141,6,.35,2.6);
  api.solid(0,-141,3,1.4);
  sign(k,'OXFORD CIRCUS','Bakerloo · Central · Victoria',0,3.05,-139.65,5.6,1.4,Math.PI,'#b36305');
  sign(k,'REGENT STREET','309 · University of Westminster ↑',0,3.76,-131,6.4,1.32);
  for(const x of [-3.1,3.1])k.icyl('metal',0x3e4543,x,1.85,-131,.07,3.7);
  for(const x of [-3.1,3.1]) api.solid(x,-131,.07,.07);
  api.solid(16,-3,.07,.07);
  k.icyl('metal', 0x3b444b, 16, 2.2, -3, .07, 4.4);
  sign(k, 'REGENT STREET', 'W1', 16, 4.4, -3, 3.8, .9, 0);
  for (const s of [8, 30, 52, 74, 96, 118]) for (const x of [-7.4, 7.4]) lampPost(api, k, x, s);
  for (const [x, s, col] of [[-1.5, 22, 0xb02a28], [1.4, 86, 0x1d2226], [-1.4, 112, 0x22262b]]) car(api, k, x, s, col);
  bench(api, k, 7.4, 34); bench(api, k, -7.4, 66); bench(api, k, 7.4, 96);
  tree(api, k, 7.6, 46, .85); tree(api, k, -7.6, 88, .85);
}

// ---------------------------------------------------------------- Cavendish
function buildCavendish(api, k) {
  ground(k,-48,121,-108,90,0x8c8a83);
  slab(k,-30,-22,-108,-10,0x3d4145);
  slab(k,50,121,10,19,0x3d4145);
  slab(k,74,81,-108,90,0x414549);
  // The approach is compact. In this frame +x is east and +s is south.
  for(const s of [-86,-60,-34]) {
    for(const x of [-41,-8,44,114]) {
      k.ibox('matte',0xbcad98,x,7.5,s,14,15,21);api.solid(x,s,7,10.5);
      facadeWindows(k,x-7,x+7,s-10.54,'n',4,5,2,3.4);
      for(let d=-8;d<=8;d+=3)for(const y of [3,6,9,12])for(const side of [-1,1])k.ibox('gloss',0x344452,x+side*7.03,y,s+d,.09,1.65,1.4);
    }
    lampPost(api,k,-19,s);
  }
  sign(k,'HANSON STREET POLYCLINIC','Entrance not open',37.94,3.2,32,6.6,1,-Math.PI/2,'#1c5f81');
  slab(k, -48, 50, 10, 19, 0x3d4145, .012, .024);         // New Cavendish Street
  slab(k, -30, -22, -10, 90, 0x3d4145, .012, .024);       // Great Portland Street
  slab(k, -48, 50, 18.2, 19, 0xa9a69e, .02, .04);
  slab(k, -48, 50, 10, 10.8, 0xa9a69e, .02, .04);
  // Great Portland Street station entrance at the landing.
  k.ibox('satin',0x9b0058,-26,3.2,-101,9,.32,4.2);
  sign(k,'GREAT PORTLAND STREET','Metropolitan line  ·  City branch',-26,3.9,-98.8,7.2,1.6,Math.PI,'#9b0058');
  for(const x of [-30,-22]){k.icyl('metal',0x3a4148,x,1.6,-99,.14,3.2);api.solid(x,-99,.16,.16);}
  k.ibox('matte',0x30363c,-26,.55,-103,5,1.1,2);
  api.solid(-26,-103,2.5,1.1);

  // 115 New Cavendish Street: ribbed precast fins, bronze spandrels, ribbon glazing.
  const campus = { x0: -6, x1: 34, s0: 22, s1: 58, h: 13, wall: 0xb9b2a4 };
  shell(api, k, { ...campus, floor: 0x9a958c, door: 'n', doorX: 14, gapW: 6, roofColour: 0x555b60 });
  for (let x = -5.4; x <= 33.6; x += 1.3) {
    if (x > 10.6 && x < 17.4) continue;
    k.ibox('satin', 0xd6d1c6, x, 6.6, 21.8, .24, 12.5, .52);
  }
  for (const y of [4.0, 8.4]) k.ibox('satin', 0x8a6a48, 14, y, 21.85, 39.6, .55, .28);
  for(const y of [6.2,10.4])k.ibox('gloss',0x334450,14,y,21.82,39.4,2.2,.1);
  for(const x of [2.2,25.8])k.ibox('gloss',0x334450,x,2.1,21.82,16.3,2.2,.1);
  k.ibox('metal',0x977559,14,3.48,21,7,.21,2.7);
  sign(k, 'UNIVERSITY OF WESTMINSTER', 'CAVENDISH CAMPUS  ·  115 NEW CAVENDISH STREET', 14, 12.4, 21.6, 11.5, 2.3, 0, '#3a3f66');
  // Interior.
  k.ibox('satin', 0x7d7a74, 14, .56, 27, 6.4, 1.12, 1.2);
  api.solid(14, 27, 3.2, .6);
  sign(k, 'STUDENT CENTRE', 'Reception  ·  Registry', 14, 2.8, 25.4, 5.2, 1.2, 0, '#5c4a86');
  // A continuous upper deck, guarded on all sides except the stair opening.
  stairs(api,k,0,34,4,7,0,3.4);
  api.surface(-6,11,41,58,()=>3.4);
  api.roof(-6,11,41,58,'library');api.roof(16,31,35,55,'dining');
  k.ibox('satin',0xa8967d,2.5,3.3,49.5,17,.2,17);
  wallX(api,k,11,41,58,4.5,0xa18a6c);
  wallS(api,k,41,-5.7,11,4.5,0x95764e,0,4);
  onLevel(k,3.4,deck=>{
    for (const rs of [44,48,52,55.5]) {
      deck.ibox('satin',0x8b6a45,0,1.3,rs,8,2.6,.7);api.solid(0,rs,4,.45);
      for(let i=0;i<24;i++)for(let r=0;r<4;r++)deck.ibox('matte',[0x6a8454,0x8b482c,0x566589,0x83627a][(r+i)%4],-3.78+i*.33,.48+r*.56,rs-.36,.28,.48,.06);
    }
    for(const s of [46,51]){coffeeTable(deck,8,s,3,1.25,0,0xbb976c,0x414b51,.76);stool(deck,8,s+1.2,0x516a70,.47);}
    liftBank(deck,8,56.9,0,1,0x887568,'G · Student Centre');
  });
  liftBank(k,8,40.4,0,1,0x887568,'1 · Library');
  api.lift(8,38.9,8,55.4,'Lift · Library');api.lift(8,55.4,8,38.9,'Lift · Student Centre');
  sign(k,'LIBRARY','Learning resources',1,5.88,41,6.2,1.4,0,'#3a557a');
  for (const [tx, ts] of [[20, 40], [26, 40], [20, 48], [26, 48]]) {
    k.ibox('satin', 0xcbb896, tx, .74, ts, 3, .08, 1.4);
    k.ibox('metal', 0x353f48, tx, .37, ts, .12, .74, 1.1);
    api.solid(tx, ts, 1.5, .7);
    for(const side of [-1,1]) for(const dx of [-.86,.86]) stool(k,tx+dx,ts+side*1.04,0x5e7972,.46);
    k.icyl('metal',0x454545,tx,4.7,ts,.02,4.4);
    k.icone('satin',0xb16a36,tx,2.49,ts,.36,.38);
    k.icyl('glow',0xffe3af,tx,2.3,ts,.33,.035);
  }
  sign(k, 'THE HIVE', 'Restaurant  ·  Student social space', 23, 3.4, 45, 7, 1.4, 0, '#b36305');

  // BT Tower at true scale: shaft, banded drum, upper shaft and antenna mast.
  // Relative to the 115 entrance: 79 m east, 82 m north (bearing 044°).
  const cx=93,cs=-60;
  k.ibox('matte',0x8b9094,cx,4.5,cs,23,9,16);
  api.solid(cx,cs,11.5,8);
  for(let x=84;x<=103;x+=3)k.ibox('gloss',0x37434e,x,2.4,cs+8.05,2.45,3.2,.08);
  k.icyl('satin', 0xbfc4c8, cx, 56, cs, 6, 110);
  for (const y of [24, 58, 92]) k.icyl('metal', 0x7f868b, cx, y, cs, 6.2, 1.4);
  for (let a = 0; a < 12; a++) {
    const ang = a / 12 * Math.PI * 2;
    k.ibox('satin', 0xaab0b5, cx + Math.cos(ang) * 6.05, 56, cs + Math.sin(ang) * 6.05, .35, 108, .35);
  }
  k.icyl('satin', 0xc9ced1, cx, 118, cs, 8, 14);
  k.icyl('gloss', 0x5d707c, cx, 118, cs, 8.08, 2.2);
  k.icyl('satin', 0xbdc2c6, cx, 140, cs, 4.2, 30);
  k.icyl('metal', 0x9aa1a6, cx, 172, cs, .9, 34);
  k.icyl('glow',0xd62b2b,cx,188.6,cs,.32,.8);
  for(const y of [112,115,121,124,138,150]) k.icyl('metal',0x5a6774,cx,y,cs,y<126?8.27:4.53,.47);
  k.icyl('glow',0x88ccca,cx,122,cs,8.1,.57);
  sign(k,'BT TOWER','60 Cleveland Street  ·  189 m',cx,5.2,cs+8.15,7,1.5,Math.PI,'#5c4a86');

  // Street wall opposite and local enclosure.
  for (const [x0, x1, s0, s1, h, col] of [[-48, -32, -6, 46, 15, 0xb2a694], [-48, -32, 54, 90, 13, 0xaea290], [38, 50, 20, 62, 12, 0xb4a997]]) {
    k.ibox('matte', col, (x0 + x1) / 2, h / 2, (s0 + s1) / 2, x1 - x0, h, s1 - s0);
    api.solid((x0 + x1) / 2, (s0 + s1) / 2, (x1 - x0) / 2, (s1 - s0) / 2);
  }
  k.icyl('metal', 0x3b444b, -27, 2.2, 4, .07, 4.4);
  sign(k, 'NEW CAVENDISH STREET', 'W1', -27, 4.4, 4, 4.2, .9, 0);
  for (const s of [2, 24, 46, 68]) { lampPost(api, k, -31, s); lampPost(api, k, 37, s); }
  for (const [x, s, col] of [[-26, 32, 0x1d2226], [-26, 70, 0x7c1d22]]) car(api, k, x, s, col);
  bench(api, k, 6, 4); bench(api, k, 30, 4);
  tree(api, k, -36, 20, .9); tree(api, k, 42, 50, .9);
}

// ---------------------------------------------------------------- Paddington
function buildPaddington(api, k) {
  ground(k, -38, 38, -10, 96, 0x89877f);
  slab(k, -38, 38, 12, 20, 0x3d4145, .012, .024);          // Praed Street
  slab(k, -38, 38, 20, 21, 0xaaa79f, .02, .04);
  slab(k, -38, 38, 11, 12, 0xaaa79f, .02, .04);

  // Brunel's train shed: a glazed roof slice behind the arched facade.
  shell(api, k, { x0:-34,x1:34,s0:26,s1:40,h:15,wall:0xded3bd,floor:0x8f8a80,door:'n',through:true,doorX:0,gapW:8,roof:false });
  k.ibox('gloss',0x839da9,0,15,33,68,.22,14);
  api.roof(-34,34,26,40,'station');api.roof(-28,28,40,96,'station');
  for(let s=40;s<=96;s+=4)for(let i=0;i<16;i++){
    const a=i*Math.PI/16,b=(i+1)*Math.PI/16;
    k.irod('metal',0x536474,28*Math.cos(a),15+9.6*Math.sin(a),s,28*Math.cos(b),15+9.6*Math.sin(b),s,.18);
  }
  for(const x of [-27.8,27.8]) for(let s=40;s<=96;s+=8){k.icyl('metal',0x506273,x,7.5,s,.25,15);api.solid(x,s,.25,.25);}
  for(let i=0;i<16;i++) {
    const a=i*Math.PI/16,b=(i+1)*Math.PI/16;
    const x=28*Math.cos(a),u=28*Math.cos(b), y=15+9.6*Math.sin(a),v=15+9.6*Math.sin(b);
    k.push('gloss',0x93a7b0,'box',(x+u)/2,(y+v)/2+.24,68,Math.hypot(u-x,v-y)+.04,.14,56,0,0,Math.atan2(v-y,u-x));
    k.irod('metal',0x51616d,x,y,40,x,y,96,.14);
  }
  for (const x of [-26, -13, 0, 13, 26]) {
    api.solid(x,95.8,.25,.25);
    const height=15+9.6*Math.sqrt(1-(x/28)**2);
    k.ibox('metal',0x4f5b62,x,height/2,95.8,.5,height,.5);
  }
  for(const side of [-1,1]) {
    for(let s=41.4;s<96;s+=2.8) k.ibox('gloss',0x586673,side*27.9,7.5,s,.1,15,2.8);
    api.solid(side*27.9,68,.1,28);
  }
  for(let x=-27.5;x<28;x++){
    const h=15+9.6*Math.sqrt(1-(x/28)**2);
    k.ibox('gloss',0x465564,x,h/2,95.98,1,h,.12);
  }
  api.solid(0,95.98,28,.06);
  paddingtonFitOut(api,k);
  k.ibox('gloss', 0x566c79, -21, 6.2, 25.86, 11, 9.4, .12);
  k.ibox('gloss', 0x566c79, 21, 6.2, 25.86, 11, 9.4, .12);
  for (const x of [-30, -13.5, -6.5, 6.5, 13.5, 30]) k.ibox('satin', 0xf0eadc, x, 7.6, 25.7, 1.2, 15, .6);
  k.ibox('satin', 0xf0eadc, 0, 13.6, 25.6, 56, .7, .5);
  sign(k, 'PADDINGTON', 'Heathrow Express  ·  TfL Rail  ·  Bakerloo line', 0, 16.2, 25.4, 13.5, 2.6, 0, '#6c1d45');
  k.ibox('matte', 0x1a222c, 0, 4.8, 45, 11, 2.6, .22);
  const rows = [
    ['HEx', 'HEATHROW T2 & 3', '15', 'On time'],
    ['HEx', 'HEATHROW T5', '15', 'On time'],
    ['TfL', 'HEATHROW T2 & 3', '30', 'On time'],
    ['TfL', 'HEATHROW T4', '30', 'On time'],
    ['GW', 'READING', '12', 'Platform 9']
  ];
  for (const side of [-1, 1]) k.sign(departuresTexture('DEPARTURES', rows), 0, 4.8, 45 + side * .13, 10.4, 2.3, side > 0 ? Math.PI : 0);
  for (const [sx, ss, label, sub, col] of [
    [-22, 22, 'HEATHROW EXPRESS', 'Non-stop to Terminals 2 & 3 and 5', '#6c1d45'],
    [22, 22, 'TfL RAIL', 'Local trains to Heathrow', '#6950a1'],
    [0, 34, 'UNDERGROUND', 'Bakerloo line  ·  Praed Street', '#b36305']
  ]) {
    k.ibox('matte', 0x1a222c, sx, 3.4, ss, 8.2, 1.5, .2);
    sign(k, label, sub, sx, 3.4, ss - .12, 8, 1.4, 0, col);
    for(const side of [-1,1]) api.solid(sx+side*3.7,ss,.06,.06);
    k.icyl('metal', 0x4a545c, sx - 3.7, 1.4, ss, .06, 2.8);
    k.icyl('metal', 0x4a545c, sx + 3.7, 1.4, ss, .06, 2.8);
  }
  // Concourse furniture and wayfinding at the open train shed passage.
  for (const bx of [-14, 14]) for (const bs of [34, 54]) bench(api, k, bx, bs);
  for (const tx of [-8.4, -6.6]) {
    k.ibox('satin', 0x20395a, tx, 1.15, 29, .95, 1.9, .6);
    k.ibox('glow', 0x7fb5e0, tx, 1.5, 28.68, .6, .42, .04);
    api.solid(tx, 29, .55, .35);
  }
  sign(k,'HEATHROW TRAINS  ↑','Express · TfL Rail · Change at Central for T4 or T5',0,3.8,39.46,7,1.34,0,'#6950a1');
  sign(k,'BAKERLOO LINE  ↑','Underground · Exit to Praed Street',0,3.8,40.46,7,1.34,Math.PI,'#b36305');
  // Kerb and taxi rank on Praed Street.
  for (const [x, s] of [[-20, 16], [-14, 16], [18, 16], [24, 16]]) car(api, k, x, s, 0x1d2226);
  api.solid(-35,10,.07,.07);
  k.icyl('metal', 0x3b444b, -35, 2.2, 10, .07, 4.4);
  sign(k, 'PADDINGTON STATION', 'Praed Street  ·  W2', -35, 4.4, 10, 4.4, .9, 0);
  for (const s of [4, 22, 28]) { lampPost(api, k, -35, s); lampPost(api, k, 35, s); }
  for (const [x0, x1, s0, s1, h, col] of [[-38, -30, 24, 40, 14, 0xb5a996], [30, 38, 24, 40, 14, 0xb5a996]]) {
    k.ibox('matte', col, (x0 + x1) / 2, h / 2, (s0 + s1) / 2, x1 - x0, h, s1 - s0);
    api.solid((x0 + x1) / 2, (s0 + s1) / 2, (x1 - x0) / 2, (s1 - s0) / 2);
  }
}

// ---------------------------------------------------------------- Heathrow T2 & T3
function buildHeathrowCentral(api, k) {
  ground(k, -48, 48, -12, 96, 0x8c8e8b);
  slab(k, -48, 48, 16, 22, 0x3d4145, .012, .024);
  slab(k, 0, 10, -12, 92, 0x9c9b95, .02, .035);            // central walkway
  // Central bus station concourse and canopy.
  k.ibox('satin', 0xd5d8d9, 0, 5.2, -3, 22, .22, 18);
  for (const x of [-10, -3.4, 3.4, 10]) for (const s of [-10.5, 5.5]) {
    k.icyl('metal', 0x56616a, x, 2.6, s, .16, 5.2);
    api.solid(x, s, .2, .2);
  }
  sign(k, 'HEATHROW', 'TERMINALS 2 & 3  ·  CENTRAL BUS STATION', 0, 6.1, -10, 12, 2.3, 0, '#6950a1');
  bench(api, k, -6, -1); bench(api, k, 6, -1);
  k.ibox('satin', 0xd6d9db, 0, 1.05, 1.5, 5.6, 2.1, .9);
  sign(k, 'INFORMATION', 'Terms 2 & 3', 0, 2.6, 1.05, 4.6, 1.0, 0, '#1f5a8a');
  api.solid(0, 1.5, 2.9, .5);
  // Red buses at the stands.
  busStand(api,k,-17,8,'','Heathrow Central');
  busStand(api,k,17,8,'','Heathrow Central');

  // Terminal 2 (Queen's Terminal, 2014) — west side.
  const t2 = { x0: -46, x1: -10, s0: 24, s1: 82, h: 14, wall: 0xd8d5cd };
  shell(api, k, { ...t2, floor: 0xb9b6ad, door: 'e', doorS: 38, gapW: 7, roofColour: 0x5c646a });
  sign(k, 'TERMINAL 2', "QUEEN'S TERMINAL  ·  DEPARTURES  ·  ARRIVALS", -9.6, 11.2, 52, 11, 2.4, Math.PI / 2, '#6950a1');
  for (let s=28;s<=78;s+=6) if(Math.abs(s-38)>5.7) k.ibox('gloss',0x364a59,-9.72,5.2,s,.12,7.2,4.4);
  sign(k,'T2  ←','Departures & arrivals',-9.48,3.6,38,5.8,1,Math.PI/2,'#6950a1');
  api.solid(-28,30,12,.5);
  k.ibox('satin', 0xcbd0d3, -28, 1.4, 30, 24, 2.6, .7);
  k.ibox('gloss', 0x6d9bbb, -28, 1.4, 29.6, 22, 1.8, .1);
  sign(k, 'T2   DEPARTURES', 'Check-in  ·  Security  ·  Flight information', -28, 2.7, 29.2, 9, 1.6, 0, '#6950a1');
  checkinIslands(api, k, -28, 36, 3, '#6950a1', 'TERMINAL 2 DEPARTURES');
  securityCheckpoint(api, k, -28, 52);
  baggageServices(api, k, -28, 62);
  // Arrivals hall with baggage reclaim belts.
  for (const bx of [-37, -21]) {
    k.ibox('satin', 0x3d454b, bx, .55, 70, 12, 1.1, 1.8);
    k.ibox('matte', 0x22262a, bx, 1.12, 70, 12.4, .1, .5);
    k.ibox('matte', 0x2b3035, bx, .9, 68.9, 10, .5, .3);
    api.solid(bx, 70, 6.2, 1.1);
  }
  sign(k, 'ARRIVALS', 'Baggage reclaim 5  ·  Way out  ↑', -29, 3.4, 66, 8.4, 1.6, 0, '#2c7d55');
  sign(k, 'TRAINS  /  UNDERGROUND', 'Piccadilly line  ·  TfL Rail  ·  Heathrow Express', -28, 3.2, 47, 9.4, 1.5, 0, '#6c1d45');

  // Terminal 3 (1961, Oceanic) — east side.
  const t3 = { x0: 10, x1: 46, s0: 24, s1: 82, h: 12.5, wall: 0xc3c7c8 };
  shell(api, k, { ...t3, floor: 0xb3b0a8, door: 'w', doorS: 38, gapW: 7, roofColour: 0x545c63 });
  sign(k, 'TERMINAL 3', 'DEPARTURES  ·  ARRIVALS  ·  Central bus station', 9.6, 10.1, 52, 11, 2.4, -Math.PI / 2, '#2f6f5e');
  for(let s=28;s<=78;s+=6) if(Math.abs(s-38)>5.7) k.ibox('gloss',0x364a59,9.72,5.0,s,.12,6.6,4.4);
  sign(k,'→  T3','Departures & arrivals',9.48,3.6,38,5.8,1,-Math.PI/2,'#2f6f5e');
  api.solid(28,30,12,.5);
  k.ibox('satin', 0xcfd2d2, 28, 1.4, 30, 24, 2.6, .7);
  k.ibox('gloss', 0x6d9bbb, 28, 1.4, 29.6, 22, 1.8, .1);
  sign(k, 'T3   DEPARTURES', 'Check-in  ·  Security  ·  Flight information', 28, 2.7, 29.2, 9, 1.6, 0, '#2f6f5e');
  checkinIslands(api, k, 28, 36, 3, '#2f6f5e', 'TERMINAL 3 DEPARTURES');
  securityCheckpoint(api, k, 28, 52);
  baggageServices(api, k, 28, 62);
  for (const bx of [21, 37]) {
    k.ibox('satin', 0x3d454b, bx, .55, 70, 12, 1.1, 1.8);
    k.ibox('matte', 0x22262a, bx, 1.12, 70, 12.4, .1, .5);
    k.ibox('matte', 0x2b3035, bx, .9, 68.9, 10, .5, .3);
    api.solid(bx, 70, 6.2, 1.1);
  }
  sign(k, 'ARRIVALS', 'Baggage reclaim  ·  Way out  ↑', 29, 3.4, 66, 8.4, 1.6, 0, '#2c7d55');
  sign(k, 'WAY OUT', 'Trains  ·  Buses  ·  Taxis', 28, 3.2, 46, 8.4, 1.5, 0, '#efc230');

  // Plaza furniture between the terminals and along the central walkway.
  for (const s of [28, 44, 60, 76]) for (const x of [-7, 7]) lampPost(api, k, x, s, 5.4);
  for (const s of [-10, 12, 30, 52, 74]) bench(api, k, 0, s, 0);
  for (const [tx, ts] of [[-4, 58], [4, 58], [-4, 82], [4, 82]]) {
    k.ibox('metal', 0x8e979d, tx, .7, ts, .9, 1.4, .7);
    api.solid(tx, ts, .5, .4);
  }
  for(const x of [-22,22])tree(api,k,x,14,.8,0x4a6f4a);
  api.roof(-11,11,-12,6,'station');
  for(const x of [-6.4,6.4]) {
    k.ibox('satin',0x394659,x,1.13,-6,6,.24,1.05);api.solid(x,-6,3,.54);
    for(const d of [-2.7,0,2.7])k.icyl('metal',0x68747a,x+d,.56,-6,.065,1.12);
  }
  sign(k,'←  TERMINAL 2         TERMINAL 3  →','Landside walkway · Arrivals and departures',0,3.84,6.5,9.8,1.42,0,'#6950a1');
  sign(k,'TRAINS   ↑','Tube · TfL Rail · Express · Free train transfers',0,3.84,6.6,9.8,1.42,Math.PI,'#003688');
  familyFacilities(api, k, 0, 60, true);
  passengerAssistance(api, k, 0, 12);
}

// ---------------------------------------------------------------- Heathrow T5
function buildHeathrowT5(api, k) {
  ground(k, -44, 44, -12, 96, 0x8c8e8c);
  slab(k, -44, 44, 8, 16, 0x3d4145, .012, .024);
  slab(k, -44, 44, 16, 18, 0xa9a7a0, .02, .04);
  for (const [x, s] of [[-26, 12], [-10, 12], [16, 12]]) car(api, k, x, s, 0x1e2226);
  busStand(api,k,28,12,'482','Southall Broadway');
  sign(k,'482  ·  490','Southall  /  Richmond',28,3.35,13.54,5.6,1.08,Math.PI,'#b92737');
  sign(k,'TAXIS','Black cabs',-10,3.25,15,4,1.05,Math.PI);
  for(const x of [-12,-8,24,32]) {
    k.icyl('metal',0x65727a,x,1.9,14.4,.09,3.8);
    api.solid(x,14.4,.09,.09);
  }
  for(const x of [-10,28]) k.ibox('metal',0xb2b6b9,x,3.85,15.2,x<0?5:10,.15,2.6);
  // Terminal 5: landside departures and arrivals under one roof span.
  const t5 = { x0: -36, x1: 36, s0: 18, s1: 88, h: 16, wall: 0xd9dde0 };
  shell(api, k, { ...t5, floor: 0xb9b6ae, door: 'n', doorX: 0, gapW: 9, roof: false });
  sign(k, 'TERMINAL 5', 'HEATHROW  ·  DEPARTURES  ·  ARRIVALS  ·  Heathrow Express', 0, 12.6, 17.6, 15, 2.8, 0, '#6c1d45');
  api.roof(-36,36,18,88,'hall');
  const roof = roofShellMesh(null,{width:72,depth:70,base:16,rise:4});
  roof.position.z=-18;
  k.group.add(roof);
  // A single clear span, perimeter forks and paired luminous soffit rails.
  const crown = x => 16 + 4*Math.cos(x*Math.PI/72);
  for (let s=21;s<88;s+=8) {
    for(let x=-36;x<36;x+=4) {
      k.irod('metal',0x9eaab2,x,crown(x)-.19,s,x+4,crown(x+4)-.19,s,.18);
    }
    for(const dir of [-1,1]) {
      const x=dir*34;
      k.icyl('satin',0xcfd3d5,x,6,s,.36,12);
      api.solid(x,s,.36,.36);
      for(const u of [dir*35,dir*29]) k.irod('metal',0x8999a4,x,12,s,u,crown(u)-.19,s,.2);
    }
  }
  for(let x=-30;x<=30;x+=6) {
    k.ibox('metal',0xacb8bf,x,crown(x)-.52,53,.42,.3,70);
    k.ibox('glow',0xfff7e7,x,crown(x)-.69,53,.21,.045,69);
    if(x) k.ibox('satin',0x758790,x,5.5,18.12,.16,10.5,.28);
  }
  for(const s of [18,88]) for(let x=-35;x<=35;x+=2) {
    const rise=crown(x)-16;
    k.ibox('gloss',0x465b68,x,16+rise/2,s,2,rise,.14);
  }
  k.ibox('matte', 0x1a222c, 0, 5.2, 30, 12, 3.0, .22);
  const rows = [
    ['HR 101', 'NEW YORK JFK', '09:10', 'Check-in open'],
    ['HR 233', 'LOS ANGELES', '09:35', 'Check-in open'],
    ['HR 308', 'DUBAI', '10:05', 'On time'],
    ['HR 412', 'HONG KONG', '10:40', 'Check-in open'],
    ['HR 559', 'JOHANNESBURG', '11:15', 'On time']
  ];
  for (const side of [-1, 1]) k.sign(departuresTexture('TERMINAL 5 · DEPARTURES', rows, '#6c1d45'), 0, 5.2, 30 + side * .13, 11.4, 2.7, side > 0 ? Math.PI : 0);
  checkinIslands(api, k, -19, 38, 3, '#6c1d45', 'TERMINAL 5 DEPARTURES');
  checkinIslands(api, k, 19, 38, 3, '#6c1d45', 'TERMINAL 5 DEPARTURES');
  securityCheckpoint(api, k, 0, 54);
  baggageServices(api, k, -27, 66);
  baggageServices(api, k, 27, 66);
  familyFacilities(api, k, 15, 60, true);
  passengerAssistance(api, k, -10, 24);
  for(const side of [-1,1]) {
    const x=side*9;
    k.ibox('metal',0x626967,x,.027,46,.18,.005,54);
    for(const s of [33,44]) {
      const u=side*10.4;
      k.ibox('metal',0x545a63,u,.36,s,1,.14,5.6);
      for(const d of [-2,2]) k.ibox('metal',0x71777d,u,.19,s+d,1.2,.36,.15);
      for(let i=-3;i<=3;i++) {
        const v=s+i*.76;
        k.ibox('fabric',0x33394d,u,.46,v,1.22,.11,.69);
        k.ibox('fabric',0x353c52,u,.83,v,.14,.76,.69);
        for(const dir of [-1,1]) {
          k.irod('metal',0xb6b8bf,u,.73,v+.35,u+.49*dir,.73,v+.35,.033);
          k.irod('metal',0xb6b8bf,u+.49*dir,.73,v+.35,u+.49*dir,.45,v+.35,.033);
        }
      }
      api.solid(u,s,.63,2.8);
    }
    for(let s=25;s<74;s+=6) {
      k.ibox('gloss',0x465b68,side*35.5,8,s,.1,14.7,5.88);
      k.ibox('metal',0xbac7cd,side*35.4,8,s-3,.14,16,.16);
    }
    for(let d=0;d<6;d++) k.ibox('gloss',0x526372,side*(3+6*d),9,87.51,5.85,13,.1);
    k.irod('metal',0x525960,side*5,6.6,30,side*5,19.65,30,.065);
  }
  k.lamp(0xffedcd,24,16,0,6.6,29);
  // Central arrivals and baggage belts.
  sign(k, 'ARRIVALS', 'Baggage reclaim  ·  Way out  ↑', -10, 3.1, 68, 8.6, 1.6, 0, '#2c7d55');
  for (const [bx, bs] of [[-18, 78], [2, 78], [22, 78]]) {
    k.ibox('satin', 0x3d454b, bx, .55, bs, 14, 1.1, 1.9);
    k.ibox('matte', 0x22262a, bx, 1.13, bs, 14.4, .1, .5);
    k.ibox('matte', 0x2b3035, bx, .9, bs - 1.15, 12, .5, .3);
    api.solid(bx, bs, 7.2, 1.15);
  }
  sign(k, 'HEATHROW EXPRESS', 'To London Paddington  ·  Platforms below', -24, 3.6, 60, 8.4, 1.6, 0, '#6c1d45');
  sign(k, 'PICCADILLY LINE', 'Heathrow Terminal 5 Underground station', 24, 3.6, 60, 8.4, 1.6, 0, '#003688');
  sign(k,'UNDERGROUND  ·  EXPRESS','Trains via Central',0,3.3,19.22,7,1.26,Math.PI,'#6c1d45');
  sign(k,'T5 · HEATHROW','Underground · Express',0,3.4,-10,8,1.45,0,'#6c1d45');
  api.solid(32,34,.62,9);api.solid(-32,36,.62,8);
  // Landside shopfronts are scenery, not airside access.
  k.ibox('satin', 0x9d6f4b, 32, 1.6, 34, 1.2, 3.2, 18);
  sign(k, 'CAFÉ', 'Landside', 31.3, 3.4, 34, 4.4, 1.1, -Math.PI / 2, '#7a4b28');
  k.ibox('satin', 0x355a78, -32, 1.6, 36, 1.2, 3.2, 16);
  sign(k, 'NEWS & TRAVEL', 'Books  ·  essentials', -31.3, 3.4, 36, 4.8, 1.1, Math.PI / 2, '#1f4666');
  for (const bx of [-24, -6, 6, 24]) bench(api, k, bx, 22);
  for(const z of [4.1,7.8,10.5])k.ibox('metal',0x929fa4,0,z,18.2,71.8,.11,.21);
  for (const side of [-1,1]) for(const s of [29,49,69]){
    const x=side*16;
    k.irod('satin',0xb7c4c6,x,crown(x),s,x,6.4,s,.041);
    k.ibox('metal',0x4f6168,x,6.3,s,12.4,.28,.47);
    k.ibox('glow',0xffeed6,x,6.14,s,12.1,.073,.38);
  }
  ground(k,-105,105,-56,-12,0x73787b);
  for(let i=0;i<8;i++) {
    const x=-49+14*i;
    k.ibox('satin',0x848786,x,4.4,-34,14,8.8,10);
    for(const y of [2.4,5.1,8.5])k.ibox('satin',0x374858,x,y,-28.9,13.4,1.3,.28);
  }
  for(const x of [-12,12])lampPost(api,k,x,17.5,5.2);
}

// ---------------------------------------------------------------- Heathrow T4
function buildHeathrowT4(api, k) {
  ground(k, -38, 38, -12, 82, 0x8c8e8c);
  slab(k, -38, 38, 8, 16, 0x3d4145, .012, .024);
  slab(k, -38, 38, 16, 18, 0xa9a7a0, .02, .04);
  for (const [x, s] of [[-22, 12], [-12, 12], [20, 12]]) car(api, k, x, s, 0x1e2226);

  const t4 = { x0: -32, x1: 32, s0: 18, s1: 70, h: 11.5, wall: 0xcdd0d3 };
  shell(api, k, { ...t4, floor: 0xb5b2aa, door: 'n', doorX: 0, gapW: 8, roofColour: 0x545c63 });
  sign(k, 'TERMINAL 4', 'DEPARTURES  ·  ARRIVALS  ·  Piccadilly line  ·  TfL Rail', 0, 9.7, 17.6, 15, 2.6, 0, '#1f5a8a');
  for(let x=-24;x<=24;x+=8)if(x!==0)k.ibox('gloss',0x3b4f5d,x,5,17.84,5.4,6.2,.12);
  sign(k,'UNDERGROUND  ·  TfL RAIL','Trains to Central and Paddington',0,3.3,19.22,7,1.26,Math.PI,'#6950a1');
  sign(k,'T4  ·  HEATHROW','Underground  ·  TfL Rail',0,3.1,-10,8,1.45,0,'#003688');
  k.ibox('satin', 0xcfd3d5, 0, 11.2, 44, 60, .25, 48);
  k.ibox('matte', 0x1a222c, 0, 5.0, 25, 9, 2.3, .2);
  const rows = [
    ['HR 612', 'AMSTERDAM', '11:20', 'Check-in open'],
    ['HR 744', 'PARIS CDG', '11:45', 'Check-in open'],
    ['HR 821', 'MADRID', '12:10', 'On time'],
    ['HR 903', 'ROME', '12:35', 'On time']
  ];
  for (const side of [-1, 1]) k.sign(departuresTexture('TERMINAL 4 · DEPARTURES', rows, '#1f5a8a'), 0, 5.0, 25 + side * .13, 8.6, 2.1, side > 0 ? Math.PI : 0);
  checkinIslands(api, k, 0, 32, 2, '#1f5a8a', 'TERMINAL 4 DEPARTURES');
  securityCheckpoint(api, k, 0, 48);
  baggageServices(api, k, -20, 56);
  baggageServices(api, k, 20, 56);
  familyFacilities(api, k, -20, 50, true);
  passengerAssistance(api, k, -8, 24);
  sign(k, 'ARRIVALS', 'Baggage reclaim  ·  Way out  ↑', 9, 3.14, 58, 8.2, 1.5, 0, '#2c7d55');
  for (const bx of [-18, 4]) {
    k.ibox('satin', 0x3d454b, bx, .55, 64, 14, 1.1, 1.9);
    k.ibox('matte', 0x22262a, bx, 1.13, 64, 14.4, .1, .5);
    k.ibox('matte', 0x2b3035, bx, .9, 62.85, 12, .5, .3);
    api.solid(bx, 64, 7.2, 1.15);
  }
  sign(k, 'TfL RAIL', 'Free transfer train  ·  Terminals 2 & 3', -22, 3.6, 40, 7.2, 1.4, 0, '#6950a1');
  sign(k, 'PICCADILLY LOOP', 'Heathrow Terminals 2 & 3  ·  one-way', 22, 3.6, 40, 7.6, 1.4, 0, '#003688');
  for (const bx of [-18, 0, 18]) bench(api, k, bx, 22);
  for (const lx of [-10, 10]) lampPost(api, k, lx, 21, 5);
}

// A continuous landside boundary across each terminal: the baggage equipment
// beyond the meeting rail is deliberately visible but cannot be walked into.
function arrivalsRail(api,k,x0,x1,s,end) {
  const w=x1-x0,cx=(x0+x1)/2;
  api.solid(cx,(s+end)/2,w/2,(end-s)/2);
  for(const y of [.35,1.08])k.ibox('metal',0x828c98,cx,y,s,w,.065,.09);
  for(let x=x0;x<x1;x+=1.8)k.icyl('metal',0x7d8893,x,.54,s,.045,1.08);
  k.ibox('satin',0xe8c347,cx,.056,s-.6,w,.016,.095);
  sign(k,'ARRIVALS','Meeting point · No public access beyond the rail',cx,2.55,s-.12,6.5,1.22,0,'#2c7d55');
}

// Passenger facilities follow Heathrow's published arrivals and family-guide
// information: belt screens, free trolleys, airline enquiries, security,
// baby-changing and post-security Stay & Play. Layout remains illustrative.
function baggageServices(api, k, x, s) {
  const rows = [
    ['BA 101', 'BELT 3', 'On time', ''],
    ['BA 233', 'BELT 4', 'On time', ''],
    ['VS 008', 'BELT 5', 'Delayed', '']
  ];
  k.ibox('matte', 0x1a222c, x, 2.7, s, 5.8, 1.5, .18);
  for (const side of [-1, 1]) {
    k.sign(departuresTexture('BAGGAGE INFORMATION', rows, '#2c7d55'), x, 2.7, s + side * .11, 5.5, 1.35, side > 0 ? Math.PI : 0);
  }
  for (const dx of [-2.2, 0, 2.2]) trolley(k,x+dx,s+2.2);
  sign(k, 'FREE BAGGAGE TROLLEYS', 'Airline enquiries · lost property', x, 2.65, s + 3.1, 5.4, 1.0, 0, '#2c7d55');
}

function securityCheckpoint(api, k, x, s) {
  for (const dx of [-3.6, 0, 3.6]) {
    for (const side of [-1, 1]) {
      k.ibox('metal', 0x8f9498, x + dx + side * .65, 1.1, s, .16, 2.2, 1.8);
      api.solid(x + dx + side * .65, s, .12, 1.0);
    }
    k.ibox('satin', 0x20262b, x + dx, .12, s, 1.1, .12, 2.4);
    k.ibox('glow', 0x7ec8f2, x + dx, 2.28, s - .92, .55, .16, .06);
  }
  sign(k, 'SECURITY', 'Passengers only · follow lane signs', x, 3.0, s - 1.3, 7.2, 1.2, 0, '#7a1520');
}

function familyFacilities(api, k, x, s, airside = false) {
  sign(k, airside ? 'STAY & PLAY' : 'FAMILY FACILITIES',
    airside ? 'After security · soft play · seats nearby' : 'Baby changing · family toilets · step-free routes',
    x, 2.8, s, 6.4, 1.2, 0, '#7a4b8a');
  for (const dx of [-1.8, 0, 1.8]) {
    k.ibox('fabric', dx === 0 ? 0x7a9b68 : 0x9b7ca8, x + dx, .35, s + 1.5, 1.2, .7, 1.2);
    api.solid(x + dx, s + 1.5, .62, .62);
  }
  bench(api, k, x, s + 3.2, 0);
  sign(k, 'BABY CHANGING', 'Family toilets · look for the baby-care symbol', x, 1.8, s - 1.4, 4.8, .9, Math.PI, '#7a4b8a');
}

function passengerAssistance(api, k, x, s) {
  k.ibox('satin', 0xd5d8d9, x, .55, s, 4.8, 1.1, .8);
  sign(k, 'ASSISTANCE', 'Step-free routes · accessible lifts · luggage help', x, 2.2, s - .45, 5.6, 1.0, 0, '#1f5a8a');
  api.solid(x, s, 2.4, .45);
  for (const dx of [-1.5, 1.5]) {
    k.ibox('metal', 0x8f9498, x + dx, 1.25, s + .1, .28, .42, .18);
    k.ibox('glow', 0x7ec8f2, x + dx, 1.28, s - .01, .16, .18, .03);
  }
}

const BUILDERS = {
  northwick:buildNorthwick, regent:buildRegent, cavendish:buildCavendish, paddington:buildPaddington,
  'heathrow-central':buildHeathrowCentral, 'heathrow-t5':buildHeathrowT5, 'heathrow-t4':buildHeathrowT4,
  harrow:buildHarrowOnTheHill, southall:buildSouthall
};

// Historic England 1392067 describes the seven and six shop bays under
// South Kensington's glazed vault. Units here are illustrative displays.
function shopWalk(api,k,arcade) {
  const end=arcade?44:38, length=end-18, mid=(end+18)/2;
  const frame=arcade?0x29443f:0x45495a;
  const trades=['Flowers','Books','Coffee','Bakery','News','Travel','Gifts'];
  api.roof(-5,5,18,end,'hall');
  terrazzo(k,0,mid,10,length,arcade?0xd4c8aa:0xb4b6ba);
  for(const side of [-1,1]) {
    const count=arcade?(side<0?7:6):4, bay=length/count;
    k.ibox('matte',arcade?0xa35e45:0xbeb9ac,side*14.5,6,mid,19,12,length);
    api.solid(side*14.5,mid,9.5,length/2);
    facadeWindows(k,side<0?-24:5,side<0?-5:24,17.92,'n',3,6,4,2.7);
    k.ibox('metal',frame,side*4.74,4.36,mid,.5,.32,length);
    k.ibox('satin',frame,side*3.65,.04,mid,.18,.012,length);
    for(let i=0;i<count;i++) {
      const s=18+bay*(i+.5), j=(i+(side>0?3:0))%trades.length;
      const paint=[0x304a42,0x743c31,0x343038,0x765030][j%4];
      k.ibox('gloss',0x213035,side*4.93,2,s,.16,3.8,bay-.12);
      k.ibox('satin',paint,side*4.67,.37,s,.58,.74,bay);
      k.ibox('satin',paint,side*4.67,3.7,s,.58,.88,bay);
      k.ibox('glow',0xffe6b2,side*4.62,3.23,s,.3,.05,bay-.16);
      k.sign(label(trades[j],{bg:'#243431',ink:'#ffe7ac',ratio:5}),side*4.36,3.73,s,bay*.83,.55,-side*Math.PI/2);
      for(const d of [-.47,0,.47]) k.ibox('metal',frame,side*4.42,2,s+bay*d,.16,4,.09);
      for(const y of [.76,1.52]) {
        k.ibox('metal',0xab8753,side*4.62,y,s,.46,.05,bay-.12);
        for(let n=0;n<10;n++) {
          const h=.19+.095*((n+3*i+j)%5);
          k.ibox('satin',[0x945344,0x42626b,0x9c854a,0xe6d6ad][(j+n)%4],side*4.66,y+h/2+.03,s+(n-4.5)*bay*.087,.26,h,bay*.063);
        }
      }
      api.solid(side*4.67,s,.33,bay/2);
    }
  }
  if(arcade) {
    // Radial glazing bars and continuous sheets spanning between ribs.
    const steps=20, point=i=>[4.8*Math.cos(i*Math.PI/steps),4.45+4.8*Math.sin(i*Math.PI/steps)];
    for(let i=0;i<steps;i++) {
      const [x,y]=point(i),[u,v]=point(i+1);
      const angle=Math.atan2(v-y,u-x);
      k.push('gloss',0xb6ccd0,'box',(x+u)/2,(y+v)/2,mid,Math.hypot(u-x,v-y)+.01,.07,length,0,0,angle);
      k.irod('metal',frame,x,y-.08,18,x,y-.08,end,.046);
      for(let d=18;d<=end;d+=3.25) k.irod('metal',frame,x,y-.14,d,u,v-.14,d,.1);
    }
    for(let s=21.25;s<44;s+=6.5) {
      k.icyl('metal',frame,0,7,s,.035,4.4);
      k.push('glow',0xffebbc,'ball',0,4.74,s,.62,.7,.62);
    }
    k.lamp(0xffedcd,7,10,0,4.35,27.75);
  } else {
    k.ibox('matte',0xd1cdc3,0,5.3,mid,10,.3,length);
    for(let d=19;d<end;d+=2) k.ibox('glow',0xfff5df,0,5.1,d,8,.06,.24);
  }
  sign(k,arcade?'SOUTH KENSINGTON':'BROADWAY',(arcade?'Station arcade   ·   Thurloe Street ↑':'Shopping centre   ·   Buses ↑'),0,3.54,17.92,7.8,1.23);
  sign(k,arcade?'PELHAM STREET':'UNDERGROUND','Way out ↑',0,3.54,end,6.4,1.17,Math.PI);
}

function buildLanding(api,k) {
  const arcade=api.id==='south-kensington';
  ground(k,-24,24,-12,60,0x928e85);
  slab(k,-24,24,8,16,0x41464a);
  for(const s of [-10,57]) {
    k.ibox('matte',arcade?0xa35e45:0xc9c5b9,0,7,s,48,14,6);
    api.solid(0,s,24,3);
    facadeWindows(k,-24,24,s+(s<0?3.04:-3.04),'n',3,14,5,3);
  }
  k.ibox('metal',0x163657,0,3.8,-5.7,12,.23,3.6);
  sign(k,api.name.toUpperCase(),api.pins[1].name,0,3.05,-3.82,8,1.15,Math.PI,'#003688');
  for(const x of [-18,-11,11,18])lampPost(api,k,x,6);
  bench(api,k,-8,3);bench(api,k,8,3);
  shopWalk(api,k,arcade);
  if(arcade) {
    slab(k,-24,24,48,52,0x44484c);
    for(const x of [-16,-9,9,16])tree(api,k,x,46,1.1);
  } else {
    busStand(api,k,-11,42,'','Hammersmith');
    busStand(api,k,11,50,'','Hammersmith');
    // Lower bus station islands and pedestrian link across the stands.
    slab(k,-24,24,40,52,0x45474a);
    for(const side of [-1,1]) {
      const x=side*12;
      slab(k,x-9,x+9,44,48,0xb9b6aa,.09,.15);
      for(const u of [x-6,x+6]) {
        k.icyl('metal',0x35485a,u,1.8,46,.115,3.6);
        api.solid(u,46,.115,.115);
      }
      k.ibox('satin',0x626e79,x,3.6,46,16,.22,4);
      k.ibox('glow',0xffeed9,x,3.47,46,14,.04,.32);
      sign(k,'BUS STATION',side<0?'Boarding':'Alighting',x,2.65,44,5,1.05,0,'#cf2435');
      bench(api,k,x,46);
    }
    for(let s=40;s<52;s+=1.05) k.ibox('satin',0xebe4d3,0,.045,s,4,.02,.5);
  }
  for(let i=-3;i<=3;i++) {
    const x=i*6.6;
    k.ibox('satin',arcade?0x293f3c:0x354352,x,1.85,53.87,6.53,3.7,.3);
    k.ibox('gloss',0x223342,x,1.55,53.68,6.1,2.39,.14);
    for(const dx of [-2,-1,1,2]) {
      k.ibox('metal',0x958054,x+dx,1.51,53.585,.067,2.53,.1);
      k.ibox('glow',0xffe6be,x+dx,2.57,53.548,.89,.06,.12);
    }
    k.sign(label(['Books','Café','News','Bakery','Coffee','Travel','Flowers'][i+3],{bg:'#24322f',ink:'#ecd8b2'}),x,3.21,53.7,4.2,.78);
    api.solid(x,53.78,3.28,.25);
  }
  for(const side of [-1,1]) for(const [a,b] of [[-7,18],[arcade?44:38,54]]) {
    k.ibox('metal',0x343e44,side*23.75,1,(a+b)/2,.1,.1,b-a);
    for(let d=a;d<=b;d+=2) k.icyl('metal',0x343e44,side*23.75,.5,d,.05,1);
    api.solid(side*23.75,(a+b)/2,.05,(b-a)/2);
  }
}

export function buildPrecincts() {
  const world = new THREE.Group();
  world.name = 'ExpansionPrecincts';
  let active=null;
  return { world, get active(){return active;}, show(id) {
    if (active?.id===id) return active;
    if (active) {
      for(const kiosk of active.kiosks) {
        if(kiosk.details) {
          kiosk.screen.material.map=kiosk.home;
          kiosk.details.dispose();
        }
      }
      releaseKit(active.group);
    }
    active=null;
    const def=districtPlan[id];
    if(!def)return null;
    const k=new InteriorKit(), api=makeWalkPlan(def,k);
    if(id==='northwick'||id==='heathrow-t5')api.doors=new Thresholds(k);
    (BUILDERS[id] || buildLanding)(api,k);
    api.doors?.finish();
    if(id==='heathrow-central') {
      arrivalsRail(api,k,-46,-10,67,82);arrivalsRail(api,k,10,46,67,82);
    } else if(id==='heathrow-t4') arrivalsRail(api,k,-32,32,61,70);
    else if(id==='heathrow-t5') arrivalsRail(api,k,-36,36,74,88);
    dressDistrict(api,k);
    api.finish();
    floorContacts(api,k);
    const group=k.flush(); // Includes sign planes, not just the instanced solids.
    group.name='Precinct · '+id;
    group.position.set(def.origin.x,0,-def.origin.s);
    world.add(group);
    active={...api,group};
    return active;
  }};
}
