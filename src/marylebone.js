import * as THREE from 'three';
import { BAKER } from './bakerPlan.js';
import { addMaryleboneGrid } from './maryleboneGrid.js';
import { createHeroProp } from './heroProps.js';
import {
  postBoxPrototype,
  phoneBoxPrototype,
  westminsterBollardPrototype,
  telecomCabinetPrototype,
  santanderDockPrototype
} from './streetProps.js';

// The northern blocks meet the Park Road fork. All box
// details feed the street's existing material batches, including the railings.
export function addMaryleboneDetails({ group, box, addBakerBuilding, signPlane, makeBannerCanvas, fitText }) {
  const { stationFront, domeX, waxBlockX } = BAKER;
  const iron = 0x262b30, gold = 0xe7be71, cream = 0xfff5dc, ruby = 0xae1c30;
  const west = Math.PI / 2, east = -west, south = Math.PI;
  function label(x, y, s, w, h, angle, title, sub, bg = '#162d4d', ink = '#fff') {
    const texture = makeBannerCanvas(768, 192, (g, width, height) => {
      g.fillStyle = bg;
      g.fillRect(0, 0, width, height);
      g.strokeStyle = ink;
      g.lineWidth = 4;
      g.strokeRect(9, 9, width - 18, height - 18);
      fitText(g, title, 384, sub ? 67 : 96, 698, sub ? 82 : 115, ink);
      if (sub) fitText(g, sub, 384, 140, 690, 45, ink, 600);
    });
    signPlane(texture, x, y, s, w, h, angle);
  }
  function mesh(geo, mat, x, y, s) {
    const obj = new THREE.Mesh(geo, mat);
    obj.position.set(x, y, -s);
    obj.castShadow = obj.receiveShadow = true;
    group.add(obj);
    return obj;
  }
  function terrace(seed, x, s, width, depth, ry, floors, wallSlot) {
    addBakerBuilding({
      seed, x, s, width, depth, ry, floors, wallSlot,
      bayWidth: 3.25, podiumFloors: 1, podiumFloorHeight: 4.1, floorHeight: 3.25,
      crownFloors: 0, archetype: 'london-terrace', footprintStyle: 'rectangle',
      podiumSlot: 'stone', trimSlot: 'stone', setback: 0.18,
      balconyDensity: 0, roofEquipmentDensity: 0.1
    });
  }
  terrace(3521, 109, 2365.5, 41, 22, east, 5, 'brick-red');
  terrace(3522, 109, 2393, 14, 22, east, 4, 'brick-buff');
  terrace(3523, 109, 2454, 108, 22, east, 5, 'brick-red');
  terrace(3524, 59, 2459, 94, 24, west, 6, 'stone');
  terrace(3527, 59, 2368.5, 87, 24, west, 5, 'brick-buff');
  terrace(3528, 126, 2224.5, 59, 20, east, 5, 'stone');
  terrace(3525, -133, 2633, 74, 28, west, 5, 'brick-red');
  terrace(3526, -115, 2524, 34, 32, south, 6, 'brick-buff');

  // Georgian museum frontage with a narrow black door and flanking shop windows.
  box(97.78, 2, 2393, 0.48, 4, 12.8, 0x214735);
  for (const side of [-1, 1]) {
    const s = 2393 + side * 3.53;
    box(97.62, 1.86, s, 0.04, 2.38, 4.2, 0xffe6c4, 'window-warm');
    box(97.5, 1.86, s, 0.13, 2.45, 4.35, 0x8c9e91, 'glass');
    for (let i = -2; i <= 2; i++) box(97.39, 1.86, s + i, 0.1, 2.5, 0.07, 0x21342c);
    box(97.38, 2.49, s, 0.1, 0.08, 4.44, 0x21342c);
    box(97.31, 0.59, s, 0.48, 0.13, 4.6, cream, 'stone');
    box(97.46, 1.58, 2393 + side * 0.92, 0.36, 3.16, 0.26, cream, 'stone');
  }
  box(97.46, 1.57, 2393, 0.2, 3.12, 1.6, 0x15181b);
  box(97.33, 1.02, 2393, 0.08, 0.1, 0.42, gold);
  label(97.34, 2.35, 2393, 1.18, 0.49, east, '221B', '', '#13191a', '#f8d385');
  label(97.48, 3.6, 2393, 11.6, 0.8, east, 'THE SHERLOCK HOLMES MUSEUM', '', '#163c31', '#f2d89b');

  // The door has a brass knocker, a stone step and a glazed transom.
  box(97.13, 0.12, 2393, 0.73, 0.19, 1.98, cream, 'stone', true);
  box(97.32, 1.67, 2393, 0.08, 0.18, 0.11, gold);
  box(97.33, 2.88, 2393, 0.06, 0.33, 1.51, 0x97aaa7, 'glass');
  for (const s of [2390,2396]) {
    box(97.23, 0.86, s, 0.54, 0.35, 2.65, 0x355135);
    for (let i = -4; i <= 4; i++) {
      box(97.08, 1.04 + Math.cos(i)*0.06, s+i*0.27, 0.16, 0.14, 0.18, i%2 ? 0xb43038 : 0xe9bda1);
    }
  }

  // Recessed shop glazing behind projected fascias, pilasters and canopies.
  for(const [i,title] of ['BAKER STREET BOOKS','THE CORNER CAFÉ','NEWS & TOBACCO','LONDON GIFTS','CHEMIST'].entries()){
    const s=2410+i*13, colour=['#27384a','#773731','#434e42','#33485d','#275244'][i];
    box(97.84,1.7,s,.36,3.4,12.9,Number('0x'+colour.slice(1)));
    for(const side of [-1,1]){
      box(97.72,1.56,s+side*3.48,.04,2.28,4.7,0xffe6c4,'window-warm');
      box(97.62,1.56,s+side*3.48,.14,2.4,4.9,0x839497,'glass');
      for(let j=0;j<4;j++)box(97.5,1.56,s+side*(1+j*1.67),.2,2.55,.09,iron);
      box(97.47,1.6,s+side*6.2,.43,3.2,.34,cream,'stone');
    }
    box(97.55,1.4,s,.26,2.8,1.7,0x242829);
    box(97.32,3.32,s,.76,.83,12.8,iron);
    label(96.92,3.32,s,9,.78,east,title,'',colour,'#fff2d6');
    box(97.14,3.8,s,1.85,.13,12.9,cream,'stone');
  }
  for(const [x,s,title,sub,angle] of [
    [72,2331,'BAKER STREET','Clarence Gate ↑',west],
    [55,2278.5,'CLARENCE GATE','The Regent’s Park',2.45],
    [22,2258,'CLARENCE BRIDGE','Queen Mary’s Gardens',2.45],
    [-320,1999,'QUEEN MARY’S GARDENS','Rose garden',west],
    [-271,2345,'YORK BRIDGE','Baker Street via lakeside',0]
  ]){
    box(x,1.36,s,.11,2.72,.11,iron,'metal-dark',true);
    box(x,2.48,s,2.65,.78,.12,0x214735,'paint',false,angle);
    for(const a of [angle,angle+Math.PI])label(x+.07*Math.sin(a),2.48,s-.07*Math.cos(a),2.62,.76,a,title,sub,'#17352b','#f2dfb6');
  }

  // Two ranks of raised rustication, projecting belvederes and a balustrade.
  for(let i=0;i<15;i++){
    const s=2197.5+3.86*i;
    const projected=i<3 || i>11 || Math.abs(i-7)<2;
    const x=projected?114.52:115.62;
    box(x,3.76,s,.85,.39,3.84,cream,'stone');
    box(x,10.38,s,.74,.34,3.84,cream,'stone');
    box(x,7.06,s,.47,6.32,.5,cream,'stone');
    for(const y of [4.08,10.08])box(x,y,s,.78,.28,.84,cream,'stone');
    for(let j=-3;j<=3;j++)box(x-.42,4.52,s+j*.53,.09,1,.08,iron,'metal-dark');
    box(x-.42,5,s,.1,.085,3.86,iron,'metal-dark');
    if(projected)for(const y of [3.76,10.38])box(115.46,y,s,1.12,.34,3.84,cream,'stone');
  }

  // The former Planetarium drum and a segmented, weathered copper dome.
  const copper = new THREE.MeshStandardMaterial({ color: 0x67a79a, roughness: 0.58, metalness: 0.22, flatShading: true });
  const limestone = new THREE.MeshStandardMaterial({ color: 0xdbceb6, roughness: 0.93 });
  mesh(new THREE.CylinderGeometry(14.8, 14.8, 13, 64), limestone, domeX, 6.5, 2525);
  for (const y of [4.6, 11.9, 12.85]) {
    mesh(new THREE.CylinderGeometry(15.1, 15.1, 0.34, 64), limestone, domeX, y, 2525);
  }
  const cap = new THREE.SphereGeometry(14.85, 96, 24, 0, 2 * Math.PI, 0, Math.PI / 2);
  const pos = cap.attributes.position;
  for (let i = 0; i < pos.count; i += 3) {
    pos.setXYZ(i, pos.getX(i) * 1.012, pos.getY(i), pos.getZ(i) * 1.012);
  }
  cap.computeVertexNormals();
  mesh(cap, copper, domeX, 13, 2525).scale.y = 0.82;
  mesh(new THREE.CylinderGeometry(0.9, 1.3, 0.68, 24), copper, domeX, 25.3, 2525);
  for (let i = -5; i <= 5; i++) {
    const a = i * 0.25;
    box(domeX + 14.78 * Math.sin(a), 8.15, 2525 + 14.78 * Math.cos(a), 2.7, 5.6, 0.24, 0x637980, 'glass', false, -a);
  }
  box(domeX, 3.6, 2540, 13, 1.25, 3.5, ruby);
  label(domeX, 3.6, 2541.77, 12.6, 1.14, south, 'MADAME TUSSAUDS', '4D CINEMA', '#981623');
  for (let x = waxBlockX-27; x <= waxBlockX+27; x += 6) {
    box(x, 6.18, stationFront + 0.36, 0.8, 12.36, 0.89, 0xc58564, 'brick-red');
    box(x, 12.38, stationFront + 0.4, 1.16, 0.42, 1.02, cream, 'stone');
  }
  box(waxBlockX, 12.86, 2540.32, 60, 0.58, 1.38, cream, 'stone');
  // The ticket kiosk, entrance and canopy are fitted once by bakerLandmarks.

  addMaryleboneGrid({ box });
  addStreetFurniture({ box, label, group });
}

function addStreetFurniture({ box, label, group }) {
  const { bakerX, roadS, s0, s1 } = BAKER;
  const steel = 0x30353b, red = 0xd82536, white = 0xf8f5e9, south = Math.PI;
  box(94.1, 0.032, (s0 + 2536) / 2, 7.8, 0.044, 2536 - s0, white, 'paving');
  // Two-way A41 with left-hand traffic. Studs link the footways at crossings.
  for (let s = s0 + 5; s < s1; s += 6) {
    if (Math.abs(s - roadS) > 24) box(bakerX, 0.044, s, 0.11, 0.01, 2.8, white);
  }
  for (const s of [2380,2410,2465,2548,2588]) {
    for (const side of [-1,1]) {
      for (let i = -6; i <= 6; i++) box(bakerX + i, 0.05, s + side * 2, 0.22, 0.014, 0.19, white);
      box(bakerX + side * 6.8, 0.069, s, 1, 0.024, 3.9, 0xe7be74);
    }
  }
  for (const s of [2430,2494,2529,2607]) {
    for (const side of [-1,1]) {
      const x = bakerX + side * 3;
      box(x, 0.047, s, 0.19, 0.01, 3.2, white);
      for (const wing of [-1,1]) {
        box(x + wing * 0.39, 0.048, s - side * 1.08, 0.18, 0.012, 1.38, white, 'paint', false, -wing * side * 0.63);
      }
    }
  }
  for (const x of [18,-24,74,94]) {
    for (const side of [-1,1]) {
      const s = roadS + side * 16;
      box(x + 3.8, 1.83, s, 0.12, 3.66, 0.12, steel, 'metal-dark', true);
      box(x + 3.8, 3.3, s, 0.56, 1, 0.32, steel);
      for (const lamp of [-1,1]) {
        box(x + 3.8, 3.3 + lamp * 0.22, s - side * 0.18, 0.24, 0.24, 0.06, lamp > 0 ? 0x4c2929 : 0x42db9e);
      }
    }
  }
  for (const x of [74,94]) {
    for (const offset of [-2,2]) {
      for (let i = -14; i <= 14; i++) box(x + offset, 0.053, roadS + i, 0.2, 0.012, 0.23, white);
    }
  }

  // Side access and south-side subway both feed the same station simulation.
  box(71.25, 1.87, 2536, 0.54, 3.74, 4.65, 0x172135);
  box(71.84, 3.83, 2536, 1.7, 0.76, 5.1, 0x183665);
  label(72.71, 3.83, 2536, 5, 0.72, Math.PI/2, 'UNDERGROUND', 'BAKER STREET');
  for (const x of [44,48]) {
    box(x, 1.55, 2593, 0.16, 3.1, 0.16, steel, 'metal-dark', true);
    box(x, 0.55, 2595, 0.16, 1.1, 4, steel, 'metal-dark', true);
  }
  box(46, 3.12, 2593, 4.36, 0.82, 0.22, 0x172f56);
  box(46, 0.07, 2595, 3.84, 0.024, 4, 0x171f2b);
  for (let i = 0; i < 7; i++) box(46, 0.09, 2593 + i * 0.4, 3.8, 0.016, 0.05, 0xc7c5b8);
  label(46, 3.12, 2592.88, 4.28, 0.78, 0, 'BAKER STREET', 'SUBWAY   ↓');

  // Nearby services are grouped for wayfinding, not a directional timetable.
  for (const [x,s,dir] of [[-4,2593,-1],[51,2544,1]]) {
    box(x, 2.62, s, 5.1, 0.15, 1.95, red);
    box(x, 2.48, s, 5.1, 0.13, 1.95, steel);
    const rear = s - dir * 0.8;
    box(x, 1.21, rear, 4.84, 2.42, 0.08, 0xb5cbd6, 'glass', true);
    for (const offset of [-2.4,0,2.4]) box(x+offset, 1.22, rear, 0.09, 2.44, 0.14, steel);
    box(x, 0.52, s, 3.8, 0.1, 0.48, red, 'paint', true);
    for (const dx of [-1.6,1.6]) box(x+dx, 0.25, s, 0.1, 0.5, 0.38, steel);
    box(x-3.4, 1.68, s, 0.1, 3.36, 0.1, steel, 'metal-dark', true);
    box(x-3.4, 3.26, s, 1.34, 0.72, 0.12, red);
    for (const face of [-1,1]) label(x-3.4, 3.26, s+face*0.07, 1.31, 0.69, face>0?south:0, 'BUS STOP', 'Baker Street', '#c41832');
    label(x, 1.66, rear + dir*0.06, 3.78, 0.92, dir>0?south:0, 'Baker Street  ·  Nearby buses',
      '13   18   27   74   113   139   189   205   274   453', '#fff', '#182341');
  }
  for (const [x,s] of [[26,2545],[-57,2591],[96,2444]]) {
    box(x, 1.39, s, 1.08, 2.78, 0.18, 0x14283b, 'paint', true);
    box(x, 2.76, s, 1.08, 0.24, 0.2, 0xffc72b);
    for (const face of [-1,1]) {
      const angle = face > 0 ? south : 0;
      label(x, 2.31, s + 0.1*face, 1, 0.45, angle, 'Marylebone', 'Baker Street  ·  NW1');
      label(x, 1.72, s + 0.1*face, 1, 0.55, angle, 'Regent’s Park', s < 2500 ? 'NORTH   1 min' : 'NORTH   3 min');
      label(x, 1.08, s + 0.1*face, 1, 0.55, angle, 'Marylebone Rd', s < 2500 ? 'SOUTH   2 min' : 'Chiltern St   1 min');
    }
  }

  // CC0 Poly Haven heritage street lanterns along Baker Street north footway curb
  for (const ls of [2386, 2404, 2422, 2440]) {
    const lamp = createHeroProp('streetLamp');
    if (lamp) {
      lamp.position.set(90.4, 0.04, -ls);
      lamp.rotation.y = Math.PI / 2;
      group.add(lamp);
    }
  }
  // Cafe sidewalk table set & potted accent outside The Corner Cafe (s = 2423)
  const cafe = createHeroProp('cafeSet');
  if (cafe) {
    cafe.position.set(95.9, 0.04, -2423);
    cafe.rotation.y = -Math.PI / 2;
    group.add(cafe);
  }
  const pot = createHeroProp('pottedPlant');
  if (pot) {
    pot.position.set(96.6, 0.04, -2421.3);
    group.add(pot);
  }
  // Royal Mail Type K pillar boxes on Marylebone Road & Baker Street north arm
  const pb = postBoxPrototype();
  for (const [px, ps, ry] of [[-30, 2586, Math.PI / 2], [95.8, 2400, -Math.PI / 2], [32, 2544, Math.PI]]) {
    const postBox = new THREE.Mesh(pb.geometry, pb.material);
    postBox.position.set(px, 0.04, -ps);
    postBox.rotation.y = ry;
    postBox.castShadow = postBox.receiveShadow = true;
    group.add(postBox);
  }

  // Iconic K6 Red Telephone Kiosks outside 221B Baker Street, Baker St Station & Marylebone Rd
  const k6 = phoneBoxPrototype();
  const k6Coords = [[95.7, 2387.5, -Math.PI / 2], [35.2, 2544.2, 0], [-14.5, 2592.2, Math.PI]];
  const k6ShellInst = new THREE.InstancedMesh(k6.shellGeo, k6.shellMat, k6Coords.length);
  const k6GlassInst = new THREE.InstancedMesh(k6.glassGeo, k6.glassMat, k6Coords.length);
  const propDummy = new THREE.Object3D();
  k6Coords.forEach(([kx, ks, ry], idx) => {
    propDummy.position.set(kx, 0.04, -ks);
    propDummy.rotation.set(0, ry, 0);
    propDummy.scale.set(1, 1, 1);
    propDummy.updateMatrix();
    k6ShellInst.setMatrixAt(idx, propDummy.matrix);
    k6GlassInst.setMatrixAt(idx, propDummy.matrix);
  });
  k6ShellInst.castShadow = k6ShellInst.receiveShadow = true;
  k6ShellInst.instanceMatrix.setUsage(THREE.StaticDrawUsage);
  k6GlassInst.instanceMatrix.setUsage(THREE.StaticDrawUsage);
  k6ShellInst.computeBoundingSphere();
  k6GlassInst.computeBoundingSphere();
  group.add(k6ShellInst, k6GlassInst);

  // City of Westminster cast-iron fluted heritage bollards guarding kerb corners & crossings
  const wb = westminsterBollardPrototype();
  const wbCoords = [
    [77.0, 2551.8], [77.0, 2548.2], [91.0, 2551.8], [91.0, 2548.2],
    [77.0, 2585.2], [77.0, 2588.8], [91.0, 2585.2], [91.0, 2588.8],
    [30.4, 2585.2], [41.6, 2585.2], [-6.6, 2551.5], [4.6, 2551.5],
    [90.8, 2390], [90.8, 2396]
  ];
  const wbInst = new THREE.InstancedMesh(wb.geometry, wb.material, wbCoords.length);
  wbCoords.forEach(([bx, bs], idx) => {
    propDummy.position.set(bx, 0.04, -bs);
    propDummy.rotation.set(0, 0, 0);
    propDummy.scale.set(1, 1, 1);
    propDummy.updateMatrix();
    wbInst.setMatrixAt(idx, propDummy.matrix);
  });
  wbInst.castShadow = wbInst.receiveShadow = true;
  wbInst.instanceMatrix.setUsage(THREE.StaticDrawUsage);
  wbInst.computeBoundingSphere();
  group.add(wbInst);

  // London OpenReach green street cabinets & Santander Cycles red docking row outside Westminster Campus
  const cab = telecomCabinetPrototype();
  for (const [cx, cs, ry] of [[-52, 2593.5, Math.PI], [64, 2543.6, 0]]) {
    const m = new THREE.Mesh(cab.geometry, cab.material);
    m.position.set(cx, 0.04, -cs);
    m.rotation.y = ry;
    m.castShadow = m.receiveShadow = true;
    group.add(m);
  }
  const dock = santanderDockPrototype();
  const dockMesh = new THREE.Mesh(dock.geometry, dock.material);
  dockMesh.position.set(6.5, 0.04, -2592.4);
  dockMesh.rotation.y = -Math.PI / 2;
  dockMesh.castShadow = dockMesh.receiveShadow = true;
  group.add(dockMesh);

  // Westminster white-and-black enamel borough street nameplates mounted directly on corner masonry
  const cornerPlates = [
    [71.06, 2.85, 2547.5, Math.PI / 2, 'BAKER STREET', 'CITY OF WESTMINSTER · NW1'],
    [43.8, 2.85, 2595.88, 0, 'MARYLEBONE ROAD', 'CITY OF WESTMINSTER · NW1'],
    [42.94, 2.85, 2601.5, -Math.PI / 2, 'CHILTERN STREET', 'CITY OF WESTMINSTER · W1'],
    [97.18, 2.85, 2384.2, -Math.PI / 2, 'BAKER STREET', 'CITY OF WESTMINSTER · NW1']
  ];
  for (const [px, py, ps, pry, streetTitle, boroughLine] of cornerPlates) {
    label(px, py, ps, 1.38, 0.42, pry, streetTitle, boroughLine, '#f6f5ef', '#14181e');
  }

  // Double-yellow kerb parking restrictions & zig-zag white pedestrian crossing approaches on Baker St
  for (const side of [-1, 1]) {
    for (const [sA, sB] of [[2372, 2377], [2383, 2407], [2413, 2462], [2468, 2545], [2591, 2684]]) {
      const len = sB - sA, mid = (sA + sB) * 0.5;
      box(BAKER.bakerX + side * 5.75, 0.043, mid, 0.075, 0.008, len, 0xe8bf48, 'paint-matte');
      box(BAKER.bakerX + side * 5.58, 0.043, mid, 0.075, 0.008, len, 0xe8bf48, 'paint-matte');
    }
  }

  // Classic London Belisha Beacon striped posts & glowing amber globes at Baker Street zebra crossings
  const belishaAmber = new THREE.MeshBasicMaterial({ color: 0xffb31a });
  const belishaSphere = new THREE.SphereGeometry(0.18, 14, 10);
  for (const zs of [2380, 2465]) {
    for (const side of [-1, 1]) {
      const bx = BAKER.bakerX + side * 6.55;
      for (let seg = 0; seg < 6; seg++) {
        box(bx, 0.28 + seg * 0.46, zs + side * 2.3, 0.10, 0.46, 0.10, seg % 2 ? 0xf6f6f2 : 0x181b1e, 'paint-matte');
      }
      const globe = new THREE.Mesh(belishaSphere, belishaAmber);
      globe.position.set(bx, 2.96, -(zs + side * 2.3));
      group.add(globe);
    }
  }
}
