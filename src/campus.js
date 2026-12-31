import { groundFittings } from './roomFinishes.js';
import { transitFinish } from './photoSurfaces.js';
import * as THREE from 'three';
import { InteriorKit, canvasTexture, fitText } from './interiorKit.js';
import { campusModel } from '../assets/meshes/campus.js';
import { STYLE_FAMILIES } from './palette.js';
import { bindSeasonalFoliageShader } from './vegetation.js';

const campusFloor = () => transitFinish('concrete_floor_02', 0xaaa79c, 0xdce9ff, 2, .75);

export function plaque(kit, title, x, y, s, width, yaw = 0, accent = '#f6c936') {
  const map = canvasTexture(768, 108, (g, w, h) => {
    g.fillStyle = '#122339';
    g.fillRect(0, 0, w, h);
    g.fillStyle = accent;
    g.fillRect(0, h - 8, w, 8);
    fitText(g, title, w / 2, 50, w - 54, 54, '#ffffff', 800);
  });
  kit.sign(map, x, y, s, width, width * .14, yaw);
}

// A sheltered extension of M35. Both glazed screens have real openings.
export function podium(kit, spec, concrete, glass, group) {
  // Fold each leaf around a ridged midrib, then instance in small rosettes.
  const blade=new THREE.BufferGeometry();
  blade.setAttribute('position',new THREE.Float32BufferAttribute([
    0,0,0, -.38,.37,.09, .38,.37,.09, 0,.4,.18,
    -.28,.81,.21,.28,.81,.21, 0,.78,.28, 0,.95,.58
  ],3));
  blade.setIndex([0,2,3,0,3,1,1,3,6,1,6,4,3,2,5,3,5,6,4,6,7,6,5,7]);
  blade.computeVertexNormals();
  const shrubLeafMat = bindSeasonalFoliageShader(new THREE.MeshStandardMaterial({
    roughness:.74,side:THREE.DoubleSide,name:'foliage-campus-shrub'
  }), { hasAnchor: false, kind: 'leaf', baseAlphaTest: 0 });
  const leaves=new THREE.InstancedMesh(blade,shrubLeafMat,4*5*8*12);
  const pose=new THREE.Object3D();
  let idx=0;
  function shrubs(x,s,scale) {
    for(let j=0;j<8;j++){
      const a=j*2.4+x;
      const bx=x+.43*Math.cos(a), bs=s+.62*Math.sin(a), height=(.85+.22*(j%4))*scale;
      kit.irod('matte',0x564633,x,.69,s,bx,height,bs,.018);
      for(let i=0;i<12;i++){
        const f=.53+.47*i/11;
        pose.position.set(x+(bx-x)*f,.69+(height-.69)*f,-s+(s-bs)*f);
        pose.rotation.set(1.02-.069*i,a+i*2.4,.15*Math.cos(i),'YXZ');
        const size=.49+.13*Math.cos(x+i);
        pose.scale.set(.31*size,size,size);
        pose.updateMatrix();
        leaves.setMatrixAt(idx,pose.matrix);
        leaves.setColorAt(idx++,new THREE.Color([0xd6ddd2,0xe5ece0,0xedf2e8,0xf6f8f2][(i+j)%4]));
      }
    }
  }
  group.add(leaves);
  group.userData.breeze = t => {
    leaves.position.x=.015*Math.sin(t*1.35);
    leaves.position.z=.009*Math.sin(t*.85);
  };
  const { depth: start, courtyard } = spec;
  const end = start + courtyard.depth, half = courtyard.width / 2;
  const mid = (start + end) / 2;
  kit.box(campusFloor(), 0, -.1, mid, half * 2, .2, courtyard.depth);
  kit.box(concrete, 0, 3.5, end, half*2, 7, .3);
  kit.box(concrete, 0, 7.12, mid, half*2, .24, courtyard.depth);
  for (const side of [-1,1]) {
    const x = side*half;
    kit.box(concrete, x, 3.5, mid, .32, 7, courtyard.depth);
    kit.box(concrete, side*(half+12)/2, 3.5, start, half-12, 7, .3);
    for (let s = start+2; s < end; s += 4) {
      kit.box(concrete, x-side*.38, 3.5, s, .5, 7, .6);
      kit.solid(x-side*.38, s, .42, .5);
      kit.ibox('glow', 0xd4e7ef, x-side*.18, 3.9, s+2, .08, 3.6, 3.3);
      if (side > 0) {
        kit.box(concrete, 0, 6.78, s, half*2, .44, .42);
        kit.ibox('glow', 0xfff6dc, 0, 6.53, s, 9, .06, .16);
      }
    }
    const cx = side*9.5;
    kit.box(concrete, cx, 1.65, start, 5, .76, .2);
    kit.box(glass, cx, 2.85, start, 5, 1.64, .06);
    kit.box(concrete, cx, .64, start, 5, 1.28, .2);
    kit.solid(cx, start, 2.68, .26);
    kit.ibox('metal', 0x343b40, side*7, 1.8, start, .09, 3.6, .18);
    plaque(kit, 'Learning Platform ↑', side*5.8, 3.15, start-.1, 2.25);
    plaque(kit, 'M35  ·  Reception ↑', side*5.8, 3.15, start+.2, 2.25, Math.PI);
    plaque(kit, side > 0 ? 'Chiltern wing →' : '← Luxborough wing', side*8, 2.65, end-.18, 5);
    for (const s of [start+5, start+11]) {
      const px = side*8;
      kit.box(concrete, px, .34, s, 7, .68, 2);
      kit.ibox('matte', 0x423930, px, .69, s, 6.65, .04, 1.65);
      for (let i=-2; i<=2; i++) shrubs(px+i*1.25, s, 1.45 + .22*(i%2));
      kit.solid(px, s, 3.72, 1.22);
      for (const dx of [-1.6,1.6]) kit.ibox('metal', 0x3f454a, px+dx, .22, s-1.42, .15, .44, .55);
      for (let i=0; i<4; i++) kit.ibox('satin', 0xa9774c, px, .47, s-1.65+i*.145, 4.2, .07, .13);
      kit.solid(px, s-1.44, 2.25, .48);
    }
  }
  kit.box(concrete, 0, 5.8, start, 24, 2.4, .25);
  kit.box(concrete, 0, 2.25, start+.3, 9.2, 4.5, .4);
  kit.solid(0, start, 4.75, .72);
  for (let x=-14; x<=14; x+=2) {
    kit.ibox('satin', 0x647b83, x, 4.9, end-.18, 1.84, 2.65, .06);
    kit.ibox('metal', 0x343e45, x, 4.9, end-.23, .07, 2.65, .08);
  }
  // Shared work bays occupy the sheltered outer edges; the middle remains an
  // uninterrupted route from both rear openings to the exhibition wall.
  plaque(kit,'LEARNING PLATFORM  /  OPEN STUDY',0,2.6,end-.18,9);
  for(const side of [-1,1])for(const offset of [4,10]){
    const x=side*13.4,s=start+offset;
    kit.ibox('satin',0xcfa778,x,.77,s,2.1,.07,2.9);
    for(const delta of [-1,1])kit.ibox('metal',0x425059,x,.38,s+delta,1.7,.76,.08);
    kit.solid(x,s,1.22,1.64);
    kit.ibox('matte',0xf3efe4,x,.82,s,1.2,.025,.86);
    for(let i=0;i<5;i++)kit.ibox('matte',0xddd2bb,x-.46+i*.23,.88+i*.04,s,.18,.1+i*.08,.32);
  }
  leaves.count=idx;
  for(let x=-15;x<=15;x+=3)kit.ibox('satin',0x8e8d88,x,.002,mid,.011,.004,courtyard.depth);
  for(const side of [-1,1]){
    for(let z=start+.6;z<end;z+=.2)kit.ibox('metal',0x424642,side*3.84,.002,z,.13,.004,.046);
  }
  kit.lamp(0xffefd6, 46, 22, 0, 5.8, mid);
}

export function fabricationLab(kit,studio=true) {
  const glass = new THREE.MeshStandardMaterial({ color:0x9bd2e2, transparent:true, opacity:.22, depthWrite:false });
  const steel = 0x36434a, orange = 0xf6811e;
  // Only 4F has this screen. P1 has its own wall on the workshop boundary.
  if(studio){
    for (const [s,d] of [[2,4],[12.5,11]]) {
      kit.box(glass, 14, 1.63, s, .07, 3.26, d);
      kit.solid(14, s, .24, d/2+.18);
      for (let z=s-d/2; z<s+d/2; z+=2) kit.ibox('metal', steel, 14, 1.63, z, .1, 3.26, .09);
    }
    kit.ibox('satin', steel, 14, 3, 5.5, .14, .52, 3.2);
    plaque(kit, 'CAT  /  FABRICATION LAB', 13.91, 3, 5.5, 3.1, -Math.PI/2);
  }
  for (const [x,s,label] of [[18,9,'CNC ROUTER'],[24,9,'LASER CUTTER'],[21,14,'ROBOTIC FABRICATION']]) {
    kit.ibox('satin', steel, x, .38, s, 3.6, .76, 2.1);
    kit.ibox('metal', 0x97a4ad, x, .8, s, 3.7, .08, 2.2);
    kit.solid(x,s,2,1.27);
    plaque(kit, label, x, .46, s-1.07, 2.4);
    if (s === 14) {
      campusModel(kit.group,'robotArm',x,.84,s);
    } else {
      for (let i=0; i<13; i++) kit.ibox('metal', 0x849098,x-1.5+i*.25,.87,s,.22,.06,1.88);
      for (const side of [-1,1]) {
        kit.ibox('satin', 0xebece7,x+side*1.62,1.2,s,.24,.72,2);
        kit.ibox('metal', steel,x+side*1.46,1.34,s,.12,.58,.34);
      }
      kit.ibox('satin', x===18 ? 0x368a9a : orange,x,1.62,s,3.16,.22,.29);
      kit.icyl('metal', steel,x-.45,1.31,s,.115,.63);
      if (x===24) {
        kit.box(glass,x,1.81,s,3.41,.06,2);
        for (const dz of [-.97,.97]) kit.box(glass,x,1.32,s+dz,3.42,.96,.04);
      }
    }
  }
}

export function buildAmbika(surfaces, spec) {
  const group = new THREE.Group(), kit = new InteriorKit(surfaces);
  group.name = 'Ambika P3';
  group.position.set(spec.origin[0],0,spec.origin[1]);
  const { width:w, depth:d, height:h } = spec;
  const concrete = surfaces.materials.concrete.clone();
  concrete.vertexColors = false;
  concrete.color.setHex(0xaaa79c);
  concrete.userData.roomFinish = 'paint';
  const slab = (...args) => kit.box(concrete,...args);
  const steel = 0x343939, yellow = 0xe7a329;
  for (const s of [-.2,d+.2]) slab(0,h/2,s,w,h,.4);
  slab(0,h+.2,d/2,w,.4,d);
  // Only the surrounding strips receive a floor. Two guarded test pits go below datum.
  for (const [x,width] of [[0,10],[-10.5,5],[10.5,5]]) kit.box(campusFloor(),x,-.15,d/2,width,.3,d);
  for (const side of [-1,1]) {
    slab(side*(w/2+.2),h/2,d/2,.4,h,d);
    for (let y=.55;y<h;y+=.55) kit.ibox('matte',0x77746b,side*12.98,y,d/2,.04,.021,d);
    const x = side*6.5;
    for (const [s,len] of [[8,16],[37,26]]) kit.box(campusFloor(),x,-.15,s,3,.3,len);
    slab(x,-1.62,20,3,.24,8);
    for (const a of [-1,1]) {
      slab(x+a*1.46,-.9,20,.08,1.2,8);
      slab(x,-.9,20+a*3.96,3,1.2,.08);
      for (const y of [.5,1]) {
        kit.irod('satin',yellow,x+a*1.53,y,16,x+a*1.53,y,24,.035);
        kit.irod('satin',yellow,x-1.53,y,20+a*4,x+1.53,y,20+a*4,.035);
      }
      for (let s=16;s<=24;s+=2) kit.icyl('satin',yellow,x+a*1.53,.5,s,.04,1);
    }
    kit.solid(x,20,1.78,4.27);
    for (let s=2; s<d; s+=6.5) {
      slab(side*11.4, h/2, s, 1.1,h,1.4);
      slab(side*10.86, 8.5, s, 1.55,1,1.4);
      kit.solid(side*11.4,s,.81,.94);
      if (side>0) slab(0,h-.6,s,22,1.2,1.25);
    }
    kit.ibox('metal',steel,side*10.45,9.3,d/2,.65,.6,d);
    kit.ibox('metal',0x888e8d,side*10.45,9.69,d/2,.13,.18,d);
  }
  for (const s of [12,35]) {
    for (const dz of [-.75,.75]) kit.ibox('satin',yellow,0,10.18,s+dz,21.5,.8,.42);
    kit.ibox('metal',steel,2,10.27,s,2,1,2);
    for (const dx of [-.19,.19]) kit.irod('metal',steel,2+dx,10,s,2+dx,6.6,s,.027);
    kit.iring('metal',steel,2,6.4,s,.24,1,0);
  }
  for (let s=5;s<d;s+=8) {
    for (const x of [-7,7]) kit.irod('metal',steel,x,h,s,x,8,s,.035);
    kit.ibox('metal',steel,0,8,s,15,.14,.24);
    for (let x=-6;x<=6;x+=3) {
      kit.icyl('metal',steel,x,7.77,s,.21,.4);
      kit.icyl('glow',0xffe6bd,x,7.55,s,.18,.045);
    }
  }
  // Original walk-through installation. Successive portals twist around a clear aisle.
  for (let i=0;i<19;i++) {
    const s=13+i*1.5, b=2.6+.85*Math.cos(i*.38), top=4.2+1.3*Math.sin(i*.38);
    for (const sign of [-1,1]) {
      kit.ibox('satin', i%3 ? 0xcf5127 : 0xe3b288,sign*b,top/2,s,.15,top,.18);
      kit.solid(sign*b,s,.27,.25);
    }
    kit.ibox('satin',0xf17743,0,top+.08,s,2*b+.15,.16,.18);
  }
  // Thread-like vanes hang along the outer edges of the portal sequence.
  // Their undersides stay above head height even where the roof dips.
  for (const side of [-1,1]){
    for(let i=0;i<62;i++){
      const z=11+i*.5, px=side*(4.1+.44*Math.cos(i*.23)), drop=2+1.24*Math.sin(i*.27);
      kit.irod('metal',steel,px,10.96,z,px,7,z,.009);
      kit.ibox('satin',i%3===0?0xc0ad73:0x455b60,px,7-drop/2,z,.085,drop,.47,i*.19);
    }
    for(let s=5;s<d;s+=8){
      kit.irod('matte',steel,side*7,8.2,s,side*9.67,9.43,s,.038);
      kit.icyl('metal',0x404547,side*7,8.22,s,.081,.43);
    }
  }
  for (const s of [7,20,34,46]) kit.lamp(0xffdfb8,90,19,0,6.6,s);
  kit.ibox('matte',steel,0,1.45,.08,3.2,2.9,.16);
  const ochre=STYLE_FAMILIES.institutional1960s.portalSteel;
  for(const side of [-1,1]){
    kit.ibox('metal',0x90999e,side*.65,1.13,.19,1.27,2.26,.05);
    kit.ibox('satin',ochre,-3.4+side*.86,1.32,.19,.12,2.64,.18);
  }
  kit.ibox('matte',steel,-3.4,1.27,.1,1.66,2.54,.18);
  kit.ibox('satin',ochre,-3.4,2.66,.19,1.84,.12,.18);
  plaque(kit,'↑ M35  /  STAIRS',-3.4,2.33,.24,1.55,Math.PI);
  plaque(kit,'P3   /   CAMPUS LIFTS',0,2.56,.23,3,Math.PI);
  plaque(kit,'AMBIKA P3    /    REPRESENTATIVE EXHIBITION',0,3.3,d-.04,12);
  kit.ibox('satin',steel,-3.3,1.36,6,3.8,2.72,.12);
  kit.solid(-3.3,6,2.1,.24);
  plaque(kit,'P3   /   FIELD STUDIES',-3.3,1.91,5.92,3.55);
  plaque(kit,'Illustrative installation  ·  01',-3.3,1.3,5.92,3.55);
  group.add(kit.group);
  kit.flush(group);
  const room={group,spec,obstacles:kit.obstacles};
  groundFittings(room);
  return room;
}
