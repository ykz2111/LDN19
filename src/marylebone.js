import * as THREE from 'three';
import { BAKER } from './bakerPlan.js';

// The north extension is compressed to fit the flat Zone 1 apron. All box
// details feed the street's existing material batches, including the railings.
export function addMaryleboneDetails({ group, box, addBakerBuilding, signPlane, makeBannerCanvas, fitText }) {
  const { stationFront } = BAKER;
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
  terrace(3521, 109, 2413, 26, 22, east, 5, 'brick-red');
  terrace(3522, 109, 2433, 14, 22, east, 4, 'brick-buff');
  terrace(3523, 109, 2474, 68, 22, east, 5, 'brick-red');
  terrace(3524, 59, 2459, 94, 24, west, 6, 'stone');
  terrace(3525, -133, 2633, 74, 28, west, 5, 'brick-red');
  terrace(3526, -115, 2524, 34, 32, south, 6, 'brick-buff');

  // Georgian museum frontage with a narrow black door and flanking shop windows.
  box(97.78, 2, 2433, 0.48, 4, 12.8, 0x214735);
  for (const side of [-1, 1]) {
    const s = 2433 + side * 3.53;
    box(97.5, 1.86, s, 0.13, 2.45, 4.35, 0x8c9e91, 'glass');
    for (let i = -2; i <= 2; i++) box(97.39, 1.86, s + i, 0.1, 2.5, 0.07, 0x21342c);
    box(97.38, 2.49, s, 0.1, 0.08, 4.44, 0x21342c);
    box(97.31, 0.59, s, 0.48, 0.13, 4.6, cream, 'stone');
    box(97.46, 1.58, 2433 + side * 0.92, 0.36, 3.16, 0.26, cream, 'stone');
  }
  box(97.46, 1.57, 2433, 0.2, 3.12, 1.6, 0x15181b);
  box(97.33, 1.02, 2433, 0.08, 0.1, 0.42, gold);
  label(97.34, 2.35, 2433, 1.18, 0.49, east, '221B', '', '#13191a', '#f8d385');
  label(97.48, 3.6, 2433, 11.6, 0.8, east, 'THE SHERLOCK HOLMES MUSEUM', '', '#163c31', '#f2d89b');

  // The door has a brass knocker, a stone step and a glazed transom.
  box(97.13, 0.12, 2433, 0.73, 0.19, 1.98, cream, 'stone', true);
  box(97.32, 1.67, 2433, 0.08, 0.18, 0.11, gold);
  box(97.33, 2.88, 2433, 0.06, 0.33, 1.51, 0x97aaa7, 'glass');
  for (const s of [2430,2436]) {
    box(97.23, 0.86, s, 0.54, 0.35, 2.65, 0x355135);
    for (let i = -4; i <= 4; i++) {
      box(97.08, 1.04 + Math.cos(i)*0.06, s+i*0.27, 0.16, 0.14, 0.18, i%2 ? 0xb43038 : 0xe9bda1);
    }
  }

  // Park edge and gated pedestrian approach. Leave the centre walk clear.
  // A planted backdrop screens the much more distant Wembley scene.
  const crown = new THREE.IcosahedronGeometry(1, 5);
  const vertices = crown.attributes.position;
  const colours = [];
  for (let i = 0; i < vertices.count; i++) {
    const x = vertices.getX(i), y = vertices.getY(i), z = vertices.getZ(i);
    const noise = Math.sin(17*x + 11*y) * Math.cos(13*z - 8*y) + 0.6 * Math.sin(33*y - 15*x);
    const r = 1 + 0.13 * noise;
    vertices.setXYZ(i, r*x, r*y, r*z);
    const light = 0.6 + 0.23*y + 0.15*noise;
    colours.push(light, light, light);
  }
  crown.setAttribute('color', new THREE.Float32BufferAttribute(colours, 3));
  crown.computeVertexNormals();
  const grove = new THREE.InstancedMesh(crown,
    new THREE.MeshStandardMaterial({ roughness: 1, vertexColors: true }), 65);
  const shrub = new THREE.Object3D();
  const palette = [0x495934, 0x626f3d, 0x875732, 0x7d7336, 0x3c5637];
  for (let i = 0; i < grove.count; i++) {
    const row = Math.floor(i / 13);
    const x = 25 + i%13 * 8 + Math.sin(i)*2;
    const s = 2369 - row*5 + Math.sin(i)*2;
    const height = row < 2 ? 0.7 : 6 + 3*Math.sin(i);
    if (row >= 2) box(x, height/2, s, 0.54, height, 0.55, 0x524634, 'timber');
    shrub.position.set(x, height, -s);
    shrub.scale.set(6 + Math.cos(i), row < 2 ? 1.65 : 4.8 + Math.sin(i), 4.5);
    shrub.rotation.y = i * 2.4;
    shrub.updateMatrix();
    grove.setMatrixAt(i, shrub.matrix);
    grove.setColorAt(i, new THREE.Color(palette[row < 2 ? 0 : (i*7+row)%palette.length]));
  }
  group.add(grove);
  box(40, 0.025, 2390, 74, 0.05, 40, 0x59744b);
  box(74, 0.038, 2380, 5.2, 0.05, 20, 0xcaba98);
  box(58, 0.039, 2376, 30, 0.05, 4, 0xcaba98);
  for (const x of [68, 80]) {
    box(x, 0.3, 2382, 4, 0.6, 1, 0x4a613b);
  }
  for (const [left, right] of [[6, 71], [77, 78]]) {
    for (const y of [0.35, 1.85]) box((left + right) / 2, y, 2385, right - left, 0.07, 0.08, iron, 'metal-dark');
    for (let x = left; x < right; x += 0.35) box(x, 1.05, 2385, 0.045, 2.1, 0.045, iron, 'metal-dark', true);
  }
  for (const x of [70.8, 77.2]) {
    box(x, 1.6, 2385, 0.94, 3.2, 0.94, cream, 'stone', true);
    box(x, 3.24, 2385, 1.19, 0.21, 1.19, cream, 'stone');
    box(x, 3.53, 2385, 0.68, 0.38, 0.68, iron);
  }
  box(74, 3.05, 2385, 6, 0.7, 0.16, iron);
  label(74, 3.05, 2385.09, 5.8, 0.65, south, 'THE REGENT’S PARK', '', '#183e32', '#ffe1a3');

  // The former Planetarium drum and a segmented, weathered copper dome.
  const copper = new THREE.MeshStandardMaterial({ color: 0x67a79a, roughness: 0.58, metalness: 0.22, flatShading: true });
  const limestone = new THREE.MeshStandardMaterial({ color: 0xdbceb6, roughness: 0.93 });
  mesh(new THREE.CylinderGeometry(14.8, 14.8, 13, 64), limestone, -83, 6.5, 2525);
  for (const y of [4.6, 11.9, 12.85]) {
    mesh(new THREE.CylinderGeometry(15.1, 15.1, 0.34, 64), limestone, -83, y, 2525);
  }
  const cap = new THREE.SphereGeometry(14.85, 96, 24, 0, 2 * Math.PI, 0, Math.PI / 2);
  const pos = cap.attributes.position;
  for (let i = 0; i < pos.count; i += 3) {
    pos.setXYZ(i, pos.getX(i) * 1.012, pos.getY(i), pos.getZ(i) * 1.012);
  }
  cap.computeVertexNormals();
  mesh(cap, copper, -83, 13, 2525).scale.y = 0.82;
  mesh(new THREE.CylinderGeometry(0.9, 1.3, 0.68, 24), copper, -83, 25.3, 2525);
  for (let i = -5; i <= 5; i++) {
    const a = i * 0.25;
    box(-83 + 14.78 * Math.sin(a), 8.15, 2525 + 14.78 * Math.cos(a), 2.7, 5.6, 0.24, 0x637980, 'glass', false, -a);
  }
  box(-83, 3.6, 2540, 13, 1.25, 3.5, ruby);
  label(-83, 3.6, 2541.77, 12.6, 1.14, south, 'MADAME TUSSAUDS', 'PLANETARIUM', '#981623');
  for (let x = -65; x <= -11; x += 6) {
    box(x, 6.18, stationFront + 0.36, 0.8, 12.36, 0.89, 0xc58564, 'brick-red');
    box(x, 12.38, stationFront + 0.4, 1.16, 0.42, 1.02, cream, 'stone');
  }
  box(-38, 12.86, 2540.32, 60, 0.58, 1.38, cream, 'stone');
  box(-47, 4.38, 2541.15, 17.8, 1.68, 3.4, ruby);
  label(-47, 4.38, 2542.87, 17.5, 1.58, south, 'Madame Tussauds', 'L O N D O N', '#b8192f', '#ffecb3');
  for (const x of [-54, -40]) box(x, 1.8, 2542.3, 0.28, 3.6, 0.28, ruby, 'paint', true);

  // Original bronze figure on a stepped plinth facing Marylebone Road.
  const bronze = new THREE.MeshStandardMaterial({ color: 0x514b38, metalness: 0.55, roughness: 0.54 });
  const statueX = 8, statueS = 2545;
  box(statueX, 0.17, statueS, 1.85, 0.34, 1.85, 0x585453, 'granite', true);
  box(statueX, 0.71, statueS, 1.38, 0.78, 1.38, 0x534c48, 'granite');
  label(statueX, 0.71, statueS + 0.7, 1.18, 0.43, south, 'SHERLOCK HOLMES', '1999', '#382e24', '#efd297');
  function bronzePart(geo, x, y, s) {
    return mesh(geo, bronze, statueX + x, y, statueS + s);
  }
  function rod(a, b, r) {
    const vector = new THREE.Vector3(b[0]-a[0], b[1]-a[1], a[2]-b[2]);
    const part = bronzePart(new THREE.CylinderGeometry(r, r, vector.length(), 10),
      (a[0]+b[0])/2, (a[1]+b[1])/2, (a[2]+b[2])/2);
    part.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0), vector.normalize());
  }
  for (const side of [-1,1]) {
    const x = side * 0.17, s = side * 0.14;
    bronzePart(new THREE.SphereGeometry(1,12,8), x, 1.18, s + 0.07).scale.set(0.14,0.1,0.24);
    rod([x,1.18,s],[side * 0.12,2.38,0],0.125);
  }
  const coat = [[0.45,1.65],[0.44,1.73],[0.28,2.48],[0.48,2.61],[0.37,2.94],[0.16,3.06],[0.13,3.19]];
  bronzePart(new THREE.LatheGeometry(coat.map(p => new THREE.Vector2(...p)),24),0,0,0).scale.z = 0.8;
  bronzePart(new THREE.SphereGeometry(1,18,12),0,3.28,0.03).scale.set(0.19,0.26,0.21);
  bronzePart(new THREE.SphereGeometry(1,16,8),0,3.46,0.03).scale.set(0.23,0.14,0.24);
  bronzePart(new THREE.SphereGeometry(1,16,8),0,3.43,0.06).scale.set(0.19,0.03,0.36);
  bronzePart(new THREE.ConeGeometry(0.047,0.12,8),0,3.28,0.21).rotation.x = -west;
  for (const side of [-1,1]) {
    bronzePart(new THREE.SphereGeometry(1,10,8), side*0.18,3.28,0.02).scale.set(0.035,0.065,0.043);
    rod([side*0.028,3.336,0.237],[side*0.122,3.34,0.185],0.014);
    rod([side*0.06,2.6,0.39],[side*0.21,3.01,0.2],0.027);
  }
  bronzePart(new THREE.SphereGeometry(0.104,12,8),0.17,3.02,0.43);
  bronzePart(new THREE.SphereGeometry(0.104,12,8),0.38,2.43,0.32);
  rod([0.32,2.88,0],[0.46,2.42,0.23],0.11);
  rod([0.46,2.42,0.23],[0.17,3.02,0.43],0.095);
  rod([-0.33,2.87,0],[-0.41,2.35,0.2],0.11);
  rod([-0.41,2.35,0.2],[0.38,2.43,0.32],0.09);
  rod([0.02,3.18,0.21],[0.2,3.06,0.49],0.025);
  bronzePart(new THREE.CylinderGeometry(0.08,0.05,0.15,12),0.2,3.11,0.49);

  addStreetFurniture({ box, label });
}

function addStreetFurniture({ box, label }) {
  const { bakerX, roadS, s0, s1 } = BAKER;
  const steel = 0x30353b, red = 0xd82536, white = 0xf8f5e9, south = Math.PI;
  box(94.1, 0.032, (s0 + 2536) / 2, 7.8, 0.044, 2536 - s0, white, 'paving');
  // Two-way A41 with left-hand traffic. Studs link the footways at crossings.
  for (let s = s0 + 5; s < s1; s += 6) {
    if (Math.abs(s - roadS) > 24) box(bakerX, 0.044, s, 0.11, 0.01, 2.8, white);
  }
  for (const s of [2410,2465,2548,2588]) {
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
}
