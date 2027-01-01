import { arcade } from './districtArcades.js';

import * as T from 'three';
import {south,north,spans,bridges,lifts,deck,landing,streets,stations,shardSite} from './thamesPlan.js';
import {JUB_STOPS} from './railPlan.js';
import {buildApproachGeometry, APPROACH_STATION_IDS} from './approachGeometry.js';
import {postBoxPrototype, phoneBoxPrototype, westminsterBollardPrototype} from './streetProps.js';
import {
  WATER_PRESETS,
  sampleWaveCPU,
  createWaterMaterial,
  createPlanarReflector
} from './waterOptics.js';

function distToSegmentSq(px, pz, ax, az, bx, bz) {
  const dx = bx - ax, dz = bz - az;
  const lenSq = dx * dx + dz * dz;
  if (lenSq <= 1e-8) return (px - ax) ** 2 + (pz - az) ** 2;
  const t = Math.max(0, Math.min(1, ((px - ax) * dx + (pz - az) * dz) / lenSq));
  return (px - (ax + t * dx)) ** 2 + (pz - (az + t * dz)) ** 2;
}

function minShoreDistance(px, pz, northLine, southLine) {
  let minSq = Infinity;
  for (const line of [northLine, southLine]) {
    for (let i = 1; i < line.length; i++) {
      const dSq = distToSegmentSq(px, pz, line[i - 1][0], line[i - 1][1], line[i][0], line[i][1]);
      if (dSq < minSq) minSq = dSq;
    }
  }
  return Math.sqrt(minSq);
}

function makeClockDialTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 512;
  const g = canvas.getContext('2d');
  // Opal glass, with an original radial glazing pattern rather than a
  // photograph. Seams are drawn once; all four dials share the same texture.
  const blue='#163b58';
  g.fillStyle='#eeeedd';g.fillRect(0,0,512,512);
  if(g.beginPath && g.arc && g.stroke && g.lineTo){
    for(const [inner,outer,count] of [[15,53,12],[53,92,24],[92,146,36],[146,209,60],[209,244,60]]){
      g.strokeStyle='#657678';g.lineWidth=1.6;
      for(let j=0;j<count;j++){
        const a=j*2*Math.PI/count,c=Math.cos(a),s=Math.sin(a);
        g.beginPath();g.moveTo(256+inner*c,256+inner*s);g.lineTo(256+outer*c,256+outer*s);g.stroke();
      }
      g.strokeStyle=blue;g.lineWidth=outer>=146?3.5:2;
      g.beginPath();g.arc(256,256,outer,0,Math.PI*2);g.stroke();
    }
    for(let i=0;i<60;i++){
      g.save();g.translate(256,256);g.rotate(i*Math.PI/30);g.fillStyle=blue;
      g.fillRect(-1.7,-242,i%5?3.4:5,i%5?10:21);g.restore();
    }
  }
  g.fillStyle = blue;
  g.font = 'bold 31px Georgia, serif';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  const numerals = ['XII', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'];
  numerals.forEach((value, i) => {
    const a = i * Math.PI / 6;
    g.fillText(value, 256 + Math.sin(a) * 174, 256 - Math.cos(a) * 174);
  });
  // No invented lettering across the opal centre.
  const texture = new T.CanvasTexture(canvas);
  texture.colorSpace = T.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

function makePointedArchGeometry() {
  const shape = new T.Shape();
  shape.moveTo(-0.5, 0);
  shape.lineTo(-0.5, 0.68);
  shape.quadraticCurveTo(-0.46, 0.94, 0, 1);
  shape.quadraticCurveTo(0.46, 0.94, 0.5, 0.68);
  shape.lineTo(0.5, 0);
  shape.closePath();
  return new T.ShapeGeometry(shape, 12);
}

function makeShardGlassTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 512;
  const g = canvas.getContext('2d');
  g.fillStyle = '#526b7a';
  g.fillRect(0, 0, 256, 512);
  for (let y = 0; y < 512; y += 6) {
    g.fillStyle = y % 24 === 0 ? '#a8bdc6' : '#263f50';
    g.fillRect(0, y, 256, y % 24 === 0 ? 2 : 1);
    for (let x = 4; x < 256; x += 18) {
      const tone = (Math.floor(y / 6) * 7 + Math.floor(x / 18) * 11) % 13;
      g.fillStyle = tone < 2 ? '#c1d1d2' : tone < 5 ? '#7892a0' : '#304e60';
      g.fillRect(x, y + 2, 13, 3);
    }
  }
  const texture = new T.CanvasTexture(canvas);
  texture.colorSpace = T.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

function buildShardGeometry() {
  const levels = [
    [[-23, 0, -18], [23, 0, -18], [23, 0, 18], [-23, 0, 18]],
    [[-18, 138, -14], [19, 143, -14], [16, 140, 15], [-17, 136, 15]],
    [[-11, 225, -9], [13, 220, -8], [10, 229, 9], [-12, 223, 10]],
    [[-3, 308.6, -2], [4, 291, -3], [6, 304, 3], [-5, 296, 4]]
  ];
  const positions = [], uvs = [], indices = [];
  for (let level = 0; level < levels.length - 1; level++) {
    for (let side = 0; side < 4; side++) {
      const next = (side + 1) % 4;
      const base = positions.length / 3;
      positions.push(...levels[level][side], ...levels[level][next], ...levels[level + 1][next], ...levels[level + 1][side]);
      uvs.push(0, 0, 1, 0, 1, 1, 0, 1);
      indices.push(base, base + 1, base + 2, base, base + 2, base + 3);
    }
  }
  const geometry = new T.BufferGeometry();
  geometry.setAttribute('position', new T.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('uv', new T.Float32BufferAttribute(uvs, 2));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}

// Build a continuous channel-following river mesh between the north and south
// embankment walls, with dense wave tessellation along the walkable corridor
// and baked shore distance for wave damping, bathymetry, and bank foam.
function buildRiverGeometry(northLine, southLine) {
  const slices = [];
  for (let s = 1; s < northLine.length; s++) {
    const [nx0, nz0] = northLine[s - 1], [nx1, nz1] = northLine[s];
    const [sx0, sz0] = southLine[s - 1], [sx1, sz1] = southLine[s];
    const segLen = Math.max(
      Math.hypot(nx1 - nx0, nz1 - nz0),
      Math.hypot(sx1 - sx0, sz1 - sz0)
    );
    // Dense longitudinal sampling in the Westminster–Tower corridor, coarser in far wings.
    const inCorridor = s >= 2 && s <= northLine.length - 2;
    const step = inCorridor ? 7.5 : 42.0;
    const nSub = Math.max(1, Math.ceil(segLen / step));
    const startK = s === 1 ? 0 : 1;
    for (let k = startK; k <= nSub; k++) {
      const t = k / nSub;
      slices.push([
        [nx0 + (nx1 - nx0) * t, nz0 + (nz1 - nz0) * t],
        [sx0 + (sx1 - sx0) * t, sz0 + (sz1 - sz0) * t]
      ]);
    }
  }

  // Non-uniform transverse spacing concentrates resolution near the shallow banks.
  const vStops = [];
  const acrossSegs = 24;
  for (let i = 0; i <= acrossSegs; i++) {
    const u = i / acrossSegs;
    const warped = 0.5 - 0.5 * Math.cos(u * Math.PI);
    vStops.push(-0.015 + warped * 1.03);
  }

  const cols = vStops.length;
  const rows = slices.length;
  const positions = new Float32Array(rows * cols * 3);
  const normals = new Float32Array(rows * cols * 3);
  const shoreDist = new Float32Array(rows * cols);

  for (let r = 0; r < rows; r++) {
    const [nPt, sPt] = slices[r];
    const dx = sPt[0] - nPt[0], dz = sPt[1] - nPt[1];
    for (let c = 0; c < cols; c++) {
      const v = vStops[c];
      const x = nPt[0] + dx * v;
      const z = nPt[1] + dz * v;
      const idx = r * cols + c;
      positions[idx * 3] = x;
      positions[idx * 3 + 1] = 0;
      positions[idx * 3 + 2] = z;
      normals[idx * 3] = 0;
      normals[idx * 3 + 1] = 1;
      normals[idx * 3 + 2] = 0;
      const inside = v >= 0 && v <= 1;
      shoreDist[idx] = inside ? minShoreDistance(x, z, northLine, southLine) : 0;
    }
  }

  const indices = new Uint32Array((rows - 1) * (cols - 1) * 6);
  let ptr = 0;
  for (let r = 0; r < rows - 1; r++) {
    for (let c = 0; c < cols - 1; c++) {
      const a = r * cols + c;
      const b = a + 1;
      const cIdx = a + cols;
      const d = cIdx + 1;
      // Note: district has rotation.y = PI; in local (+x, +y, +z) across N->S,
      // ensure front face normal points +Y.
      indices[ptr++] = a; indices[ptr++] = b; indices[ptr++] = cIdx;
      indices[ptr++] = b; indices[ptr++] = d; indices[ptr++] = cIdx;
    }
  }

  const geo = new T.BufferGeometry();
  geo.setAttribute('position', new T.BufferAttribute(positions, 3));
  geo.setAttribute('normal', new T.BufferAttribute(normals, 3));
  geo.setAttribute('aShoreDist', new T.BufferAttribute(shoreDist, 1));
  geo.setIndex(new T.BufferAttribute(indices, 1));
  geo.computeBoundingSphere();
  return geo;
}

export function buildThames(root, renderer = null){
 const district=new T.Group();
 district.name='Thames';
 district.position.set(-11000,0,-6800);
 district.rotation.y=Math.PI;
 root.add(district);
 const stone=0xc8b69b,iron=0x293d48,blue=0x438ab1,gold=0xd4a15b,white=0xe8e5d9,brick=0x955643;
 const lit=new T.MeshBasicMaterial({color:0xffdb91,name:'thames-dusk'});
 const batches=new Map(),tmp=new T.Object3D();
 function surfaceSlot(c){
  if(c===iron||c===0x344452||c===0x102333)return 'iron';
  if(c===gold||c===0xb38a51||c===0xd4a15b)return 'gold';
  if(c===brick||c===0x955643||c===0x87674e||c===0x947460)return 'brick';
  if(c===blue||c===0x438ab1)return 'paint';
  if(c===white||c===0xe8e5d9||c===0xe1d6c1||c===0xe0d4bc)return 'paint';
  if(c===stone||c===0xc8b69b||c===0xb99865||c===0xb18a54||c===0x72695e)return 'stone';
  return 'paint';
 }
 function box(x,y,z,w,h,d,c,ry=0,rx=0,rz=0){
  tmp.position.set(x,y,z);tmp.rotation.set(rx,ry,rz,'YXZ');tmp.scale.set(w,h,d);tmp.updateMatrix();
  const id=Math.floor(x/128)+':'+surfaceSlot(c);
  if(!batches.has(id))batches.set(id,[]);
  batches.get(id).push([tmp.matrix.clone(),new T.Color(c)]);
 }
 function mesh(geo,x,y,z,c){
  const m=new T.Mesh(geo,c.isMaterial?c:new T.MeshStandardMaterial({color:c}));
  m.position.set(x,y,z);district.add(m);return m;
 }
 function round(x,y,z,r,h,c,top=r,sides=16){
  return mesh(new T.CylinderGeometry(top,r,h,sides),x,y,z,c);
 }
 function beam(a,b,w,h,c){
  const [x,y,z]=a,dx=b[0]-x,dy=b[1]-y,dz=b[2]-z;
  box(x+dx/2,y+dy/2,z+dz/2,w,h,Math.hypot(dx,dy,dz)+.05,c,Math.atan2(dx,dz),-Math.atan2(dy,Math.hypot(dx,dz)));
 }
 function panel(x,y,z,title,angle=0,w=9){
  const canvas=document.createElement('canvas');canvas.width=768;canvas.height=112;
  const g=canvas.getContext('2d');g.fillStyle='#132e45';g.fillRect(0,0,768,112);
  g.fillStyle='#fff5d8';g.font='bold 62px sans-serif';g.textAlign='center';g.fillText(title,384,77,735);
  const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;
  const m=mesh(new T.PlaneGeometry(w,w/6.86),x,y,z,new T.MeshBasicMaterial({map}));
  m.rotation.y=angle;return m;
 }
 // Subtle stone-flag grain so embankment promenades read cleanly and wet puddles catch contrast.
 function makeEmbankmentMat(){
  const size=128,bytes=new Uint8Array(size*size*4);
  let s=409;
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){
   s=(Math.imul(s,1664525)+1013904223)>>>0;
   const seam=(x%32===0||y%16===0)?.78:1;
   const tone=(.88+.12*(s/4294967296))*seam;
   const i=(y*size+x)*4;
   bytes[i]=Math.round(170*tone);bytes[i+1]=Math.round(158*tone);bytes[i+2]=Math.round(141*tone);bytes[i+3]=255;
  }
  const map=new T.DataTexture(bytes,size,size);
  map.wrapS=map.wrapT=T.RepeatWrapping;map.repeat.setScalar(.22);
  map.colorSpace=T.SRGBColorSpace;map.generateMipmaps=true;
  map.minFilter=T.LinearMipmapLinearFilter;map.magFilter=T.LinearFilter;map.needsUpdate=true;
  return new T.MeshStandardMaterial({color:0xffffff,map,roughness:0.86,name:'thames-embankment'});
 }
 const embankmentMat=makeEmbankmentMat();
 // Follow the bend with continuous retaining walls and buried foundations.
 let northLine=null,southLine=null;
 for(const bank of [north,south]){
  const side=bank===south?1:-1;
  const edge=bank.map(([x,z],i)=>[x+side*(i<4?10:i<6?5:0),z+side*(i<4?2:10)]);
  const shore=bank.map(([x,z],i)=>[2*x-edge[i][0],2*z-edge[i][1]]);
  const outline=[[-600,shore[0][1]+1200],...shore,[5600,shore.at(-1)[1]],[5600,side*3500],[-2500,side*3500]];
  if(side<0)outline[0]=[-110,1200];
  else outline[0]=[180,1200];
  const riverEdge=[outline[0],...shore,[5600,shore.at(-1)[1]],[7200,shore.at(-1)[1]]];
  if(side<0)northLine=[[-220,2400],...riverEdge];
  else southLine=[[120,2400],...riverEdge];
  const shape=new T.Shape(outline.map(([x,z])=>new T.Vector2(x,-z)));
  const groundMesh=mesh(new T.ShapeGeometry(shape),0,5,0,embankmentMat);
  groundMesh.rotation.x=-Math.PI/2;
  groundMesh.receiveShadow=true;
  for(let i=1;i<shore.length;i++){
   const [x,z]=shore[i-1],[u,v]=shore[i];
   beam([x,1,z],[u,1,v],1,8,0x72695e);
   beam([x,5.15,z],[u,5.15,v],1.2,.3,stone);
   const count=Math.ceil(Math.hypot(u-x,v-z)/3);
   for(let j=0;j<count;j++){
    const a=x+(u-x)*j/count,b=z+(v-z)*j/count;
    if(spans.some(k=>Math.hypot(a-bank[k][0],b-bank[k][1])<bridges[k].width/2+13))continue;
    box(a,5.7,b,.12,1.3,.12,iron);
    beam([a,6.25,b],[a+(u-x)/count,6.25,b+(v-z)/count],.09,.09,iron);
   }
   for(let j=0;j<4;j++){
    const a=x+(u-x)*j/4,b=z+(v-z)*j/4,h=17+((i*37+j*17)%32);
    const fx=a+(i<6?side*175:0),fz=b+side*(i<6?90:180);
    // The old waterfront backdrop cut straight through the inland station walks.
    if(side>0 && streets.some(({points})=>points.slice(1).some(([u,v],k)=>
      distToSegmentSq(fx,fz,...points[k],u,v)<48*48)))continue;
    facade(fx,fz,48,h,42,j%2?brick:stone);
   }
  }
 }
 function facade(x,z,w,h,d,c){
  box(x,4+h/2,z,w,h+2,d,c);
  box(x,5+h,z,w+1,.65,d+1,stone);
  for(const sign of [-1,1])for(let y=8;y<h+4;y+=4){
   box(x,y,z+sign*d/2,w-2,2,.22,iron);
   for(let a=-w/2+3;a<w/2;a+=4)box(x+a,y,z+sign*(d/2+.2),.65,2.4,.4,c);
  }
 }
 const pierBoxes=[],pierAxis=[];
 for(const i of spans){
  const [x,z]=north[i],dx=south[i][0]-x,dz=south[i][1]-z,L=Math.hypot(dx,dz);
  const {width:w,piers,arch}=bridges[i];
  const c=arch??(i===17?blue:iron);
  const p=(t,r,h)=>[x+t*dx+r*dz/L,deck(i,L,t)+h,z+t*dz-r*dx/L];
  // Piers set the arch bays, not the walking gradient. Split the deck at
  // the actual slope changes in deck() and leave the two quays unobstructed.
  const ts=[0,landing/L,1/3.25,1-1/3.25,1-landing/L,1];
  for(let k=1;k<ts.length;k++){
   const a=ts[k-1],b=ts[k];
   beam(p(a,0,-.5),p(b,0,-.5),w,1,i===8?0xadb7bc:0x797b7a);
   if(k===1||k===ts.length-1)continue;
   if(i!==8&&i!==17){
    for(const sign of [-1,1])beam(p(a,sign*(w/2-2.6),.015),p(b,sign*(w/2-2.6),.015),.15,.025,white);
    for(let d=a*L;d+3<b*L;d+=8)beam(p(d/L,0,.014),p((d+3)/L,0,.014),.13,.025,white);
   }
   for(const r of [-w/2,w/2]){
    beam(p(a,r,1.2),p(b,r,1.2),.16,.16,c);
    beam(p(a,r,-.3),p(b,r,-.3),.4,.85,c);
    const count=Math.ceil((b-a)*L/2);
    for(let j=0;j<count;j++)box(...p(a+(b-a)*j/count,r,.6),.11,1.2,.11,c);
   }
  }
  // The concrete London Bridge reads as three haunched spans, unlike
  // Westminster Bridge's open iron arches. Thicken the girder at its piers
  // only below the deck, preserving the existing crossing and quay clearance.
  if(i===13){
   for(const r of [-w/2+.38,w/2-.38])for(const t of piers){
    for(const dir of [-1,1])for(let j=0;j<12;j++){
     const u=j/12,v=(j+1)/12;
     beam(p(t+dir*u*.105,r,-.91-1.6*(1-u)**2),p(t+dir*v*.105,r,-.91-1.6*(1-v)**2),.76,.76,0xb1aaa0);
    }
   }
  }
  const bays=[landing/L,...piers,1-landing/L];
  if(arch||i===8)for(let k=1;k<bays.length;k++){
   const a=bays[k-1],b=bays[k];
   for(const r of [-w/2,w/2]){
    let previous;
    for(let j=0;j<=10;j++){
     const u=j/10,t=a+(b-a)*u,curve=Math.sin(Math.PI*u);
     const h=i===8 ? .35-2.35*curve : Math.max(.45-deck(i,L,t),-5.3+4.4*curve);
     const current=p(t,r,h);
     if(previous)beam(previous,current,i===8 ? .14 : .55,i===8 ? .14 : 1.04,c);
     if(j%2===1&&i!==8)beam(current,p(t,r,-.44),.23,.25,c);
     previous=current;
    }
   }
  }
  const ry=Math.atan2(dx,dz);
  for(const t of piers){
   const [a,y,b]=p(t,0,-1);
   box(a,y/2-1,b,w+1,y+2,5,stone,ry);
   if(i===7||i===10)for(const r of [-w/2,w/2]){
    box(...p(t,r,-2),1.6,5.6,2.6,c,ry);
    box(...p(t,r,.86),1.9,.26,2.9,i===10?gold:stone,ry);
   }
   pierBoxes.push(new T.Vector4(-11000-a,-6800-b,(w+1)*.5,2.5));
   pierAxis.push(new T.Vector2(Math.cos(ry),Math.sin(ry)));
  }
 }
 // Westminster
 const palaceX=-65,palaceZ=162,palaceW=66,palaceD=234;
 facade(palaceX,palaceZ,palaceW,28,palaceD,0xb99865);
 for(const side of [-1,1])for(let i=0;i<14;i++){
  const z=palaceZ-palaceD/2+9+i*16.5;
  box(palaceX+side*(palaceW/2+.18),18,z,.5,22,1.1,0xd7c8aa);
  box(palaceX+side*(palaceW/2+.46),17,z,.18,12,3.4,0x344452);
  box(palaceX+side*(palaceW/2+.48),24,z,.19,1,3.8,0xe2d2b0);
 }
 box(palaceX,33.2,palaceZ,palaceW+2,1.4,palaceD+2,0x344452);
 for(let i=0;i<13;i++){
  const z=palaceZ-96+i*16;
  box(palaceX,35.5,z,palaceW+1,3.2,1.4,0xc8b69b);
  box(palaceX,37.4,z,palaceW+2,.28,2.1,0xd8c59d);
 }
 for(let i=0;i<20;i++)box(-31,20,52+i*11,3,33,1.8,gold);
 facade(-258,99,51,28,96,stone);
 for(const x of [-274,-242]){
  facade(x,48,15,62,15,stone);
  for(const a of [-6,6])for(const b of [-6,6])round(x+a,71,48+b,1.4,10,stone,0,4);
 }
 // Elizabeth Tower: 12 m square sandstone shaft, 7 m blue-and-gold dials and an open belfry.
 const clockX=-34,clockZ=46;
 box(clockX,1.8,clockZ,14.4,3.6,14.4,0x8e795b);
 box(clockX,34.8,clockZ,12.2,66,12.2,0xbba77f);
 for(const y of [5,13,21,29,37,45,53,66.8])for(const yaw of [0,Math.PI/2,Math.PI,-Math.PI/2]){
  const nx=Math.sin(yaw),nz=Math.cos(yaw);
  box(clockX+nx*6.14,y,clockZ+nz*6.14,12.4,.36,.52,0xd5c39f,yaw);
 }
 for(const sx of [-1,1])for(const sz of [-1,1]){
  box(clockX+sx*5.72,35,clockZ+sz*5.72,.92,64,.92,0xd9c7a2);
  box(clockX+sx*6.15,68,clockZ+sz*6.15,1.12,2.2,1.12,0x867453);
  box(clockX+sx*5.9,75,clockZ+sz*5.9,.86,13,.86,0xd9c7a2);
 }
 const pointedArch=makePointedArchGeometry();
 const archStone=new T.MeshStandardMaterial({color:0xe2d3b4,roughness:.86,metalness:.02});
 const darkWindow=new T.MeshStandardMaterial({color:0x293d4b,roughness:.42,metalness:.2});
 const bodyWindows=[],belfryWindows=[];
 function recordArch(list,yaw,lateral,y,w,h,front=6.17){
  const nx=Math.sin(yaw),nz=Math.cos(yaw),tx=Math.cos(yaw),tz=-Math.sin(yaw);
  list.push({x:clockX+nx*front+tx*lateral,y,z:clockZ+nz*front+tz*lateral,yaw,w,h});
 }
 for(const yaw of [0,Math.PI/2,Math.PI,-Math.PI/2]){
  for(const y of [8.2,20.5,32.8,45.1])for(const lateral of [-3.6,0,3.6])recordArch(bodyWindows,yaw,lateral,y,2.5,6.1);
  for(const lateral of [-2.15,2.15])recordArch(belfryWindows,yaw,lateral,70,1.85,7.2,6.2);
 }
 function archBatch(records,material,name,scaleX=1,scaleY=1,normalOffset=0,verticalOffset=0){
  const inst=new T.InstancedMesh(pointedArch,material,records.length);
  records.forEach((r,i)=>{
   tmp.position.set(r.x+Math.sin(r.yaw)*normalOffset,r.y+verticalOffset,r.z+Math.cos(r.yaw)*normalOffset);
   tmp.rotation.set(0,r.yaw,0);tmp.scale.set(r.w*scaleX,r.h*scaleY,1);tmp.updateMatrix();
   inst.setMatrixAt(i,tmp.matrix);
  });
  inst.name=name;inst.instanceMatrix.setUsage(T.StaticDrawUsage);inst.computeBoundingSphere();district.add(inst);
  return inst;
 }
 archBatch(bodyWindows,archStone,'Elizabeth Tower carved window surrounds');
 archBatch(bodyWindows,darkWindow,'Elizabeth Tower lancet glazing',.78,.86,.12,.38);
 archBatch(belfryWindows,archStone,'Elizabeth Tower belfry arches');
 archBatch(belfryWindows,darkWindow,'Elizabeth Tower belfry shadow',.72,.83,.14,.42);
 for(const record of bodyWindows){
  const nx=Math.sin(record.yaw),nz=Math.cos(record.yaw),mid=record.y+record.h*.48;
  box(record.x+nx*.17,mid,record.z+nz*.17,.1,record.h*.7,.16,0x8d754f,record.yaw);
  box(record.x+nx*.17,record.y+record.h*.44,record.z+nz*.17,record.w*.78,.13,.16,0x8d754f,record.yaw);
 }
 for(const record of belfryWindows)for(let y=1.5;y<5.7;y+=1.35){
  box(record.x+Math.sin(record.yaw)*.2,record.y+y,record.z+Math.cos(record.yaw)*.2,record.w*.68,.13,.16,0x78684d,record.yaw);
 }
 for(const y of [67.8,82.4])box(clockX,y,clockZ,13.1,.9,13.1,0x8b7654);
 const pinnacleGeo=new T.ConeGeometry(.78,5.4,6);
 const pinnacleMat=new T.MeshStandardMaterial({color:0x8b7654,roughness:.62,metalness:.15});
 const pinnacles=new T.InstancedMesh(pinnacleGeo,pinnacleMat,4);
 for(let i=0;i<4;i++){
  tmp.position.set(clockX+(i%2?1:-1)*5.45,85.1,clockZ+(i<2?-1:1)*5.45);
  tmp.rotation.set(0,0,0);tmp.scale.set(1,1,1);tmp.updateMatrix();pinnacles.setMatrixAt(i,tmp.matrix);
 }
 pinnacles.name='Elizabeth Tower corner pinnacles';pinnacles.instanceMatrix.setUsage(T.StaticDrawUsage);district.add(pinnacles);
 const towerRoof=mesh(new T.ConeGeometry(8.8,14,4),clockX,89.2,clockZ,0x344452);
 towerRoof.rotation.y=Math.PI/4;towerRoof.name='Elizabeth Tower slate spire';

 const dialTexture=makeClockDialTexture();
 const dialMaterial=new T.MeshStandardMaterial({map:dialTexture,emissive:0xfff1d2,emissiveMap:dialTexture,emissiveIntensity:.07,roughness:.46,metalness:.03});
 const dialGold=new T.MeshStandardMaterial({color:0xd8b963,roughness:.34,metalness:.58});
 const dialGeo=new T.CircleGeometry(3.5,64),dialRimGeo=new T.TorusGeometry(3.66,.22,10,64);
 const innerRimGeo=new T.TorusGeometry(3.18,.045,8,64);
 // Lengths include the counterweight. The pivot stays fixed as the hands turn.
 function clockHand(tip,tail,width){
  const shape=new T.Shape();shape.moveTo(0,tip);
  for(const [x,y] of [[-width*.8,tip*.71],[-width*.42,.23],[-width*.85,-tail*.78],[0,-tail],[width*.85,-tail*.78],[width*.42,.23],[width*.8,tip*.71]])shape.lineTo(x,y);
  shape.closePath();return new T.ExtrudeGeometry(shape,{depth:.045,bevelEnabled:true,bevelSegments:2,bevelSize:.014,bevelThickness:.012});
 }
 const hourGeo=clockHand(2.15,.55,.16),minuteGeo=clockHand(3.28,.92,.105);
 const handMaterial=new T.MeshStandardMaterial({color:0x173b58,roughness:.39,metalness:.34});
 const hubGeo=new T.SphereGeometry(.24,12,8);
 const faceSlots=[];
 const dialBatch=new T.InstancedMesh(dialGeo,dialMaterial,4);
 const rimBatch=new T.InstancedMesh(dialRimGeo,dialGold,4);
 const innerRimBatch=new T.InstancedMesh(innerRimGeo,dialGold,4);
 const hubBatch=new T.InstancedMesh(hubGeo,dialGold,4);
 const hourBatch=new T.InstancedMesh(hourGeo,handMaterial,4);
 const minuteBatch=new T.InstancedMesh(minuteGeo,handMaterial,4);
 dialBatch.name='Elizabeth Tower opal clock dials';
 rimBatch.name='Elizabeth Tower brass clock rims';
 innerRimBatch.name='Elizabeth Tower inner clock rings';
 hubBatch.name='Elizabeth Tower clock hubs';
 hourBatch.name='Elizabeth Tower hour hands';minuteBatch.name='Elizabeth Tower minute hands';
 for(let i=0;i<4;i++){
  const yaw=i*Math.PI/2,nx=Math.sin(yaw),nz=Math.cos(yaw);
  const slot={x:clockX+nx*6.22,y:60.8,z:clockZ+nz*6.22,nx,nz,yaw};
  faceSlots.push(slot);
  const rotation=new T.Quaternion().setFromEuler(new T.Euler(0,yaw,0));
  for(const [batch,offset] of [[dialBatch,.05],[rimBatch,.1],[innerRimBatch,.12],[hubBatch,.25]]){
   tmp.position.set(slot.x+nx*offset,slot.y,slot.z+nz*offset);
   tmp.quaternion.copy(rotation);tmp.scale.set(1,1,1);tmp.updateMatrix();batch.setMatrixAt(i,tmp.matrix);
  }
 }
 for(const batch of [dialBatch,rimBatch,innerRimBatch,hubBatch]){
  batch.instanceMatrix.setUsage(T.StaticDrawUsage);batch.instanceMatrix.needsUpdate=true;
  batch.castShadow=false;batch.receiveShadow=true;district.add(batch);
 }
 hourBatch.instanceMatrix.setUsage(T.DynamicDrawUsage);minuteBatch.instanceMatrix.setUsage(T.DynamicDrawUsage);
 hourBatch.castShadow=false;minuteBatch.castShadow=false;district.add(hourBatch,minuteBatch);
 function updateClockHands(seconds){
  const minutePhase=((seconds/60)%60)/60,hourPhase=((seconds/3600)%12)/12;
  for(let i=0;i<faceSlots.length;i++){
   const slot=faceSlots[i];
   tmp.position.set(slot.x+slot.nx*.18,slot.y,slot.z+slot.nz*.18);
   tmp.rotation.set(0,slot.yaw,-hourPhase*Math.PI*2,'YXZ');tmp.scale.set(1,1,1);tmp.updateMatrix();hourBatch.setMatrixAt(i,tmp.matrix);
   tmp.position.set(slot.x+slot.nx*.22,slot.y,slot.z+slot.nz*.22);
   tmp.rotation.set(0,slot.yaw,-minutePhase*Math.PI*2,'YXZ');tmp.scale.set(1,1,1);tmp.updateMatrix();minuteBatch.setMatrixAt(i,tmp.matrix);
  }
  hourBatch.instanceMatrix.needsUpdate=true;minuteBatch.instanceMatrix.needsUpdate=true;
 }
 updateClockHands(16*3600+45*60);
 // Mark the inland approaches with paving, kerbs, side streets and building
 // fronts. The route and walking surface share the same street centre lines.
 // The four Jubilee approaches (fabric:false) are built by approachGeometry
 // from dated records instead of generic slabs.
 for(const street of streets){
  if(street.fabric===false)continue;
  const {points}=street;
  for(let k=1;k<points.length;k++){
   const [x,z]=points[k-1],[u,v]=points[k];
   const dx=u-x,dz=v-z,L=Math.hypot(dx,dz),ry=Math.atan2(dx,dz);
   const at=(d,r,y)=>[x+(dx*d+dz*r)/L,y,z+(dz*d-dx*r)/L];
   beam(at(0,0,4.96),at(L,0,4.96),13,.105,0x93938d);
   for(const sign of [-1,1]){
    beam(at(0,sign*6.2,5.02),at(L,sign*6.2,5.02),.38,.05,stone);
    for(let d=38;d<L-34;d+=40){
     const [a,,b]=at(d,sign*22,0);
     if(streets.some(({points:other})=>other!==points && other.slice(1).some(([p,q],j)=>
      distToSegmentSq(a,b,...other[j],p,q)<28*28)))continue;
     const h=14+((k+Math.floor(d/40)+(sign>0?2:0))%4)*4;
     box(a,5+h/2,b,24,h,39.7,h>19?brick:stone,ry);
     box(a,5+h,b,24.5,.65,40,stone,ry);
     box(...at(d,sign*9.9,7),.4,3.8,38,iron,ry);
     for(let y=10;y<h+4;y+=3.8)box(...at(d,sign*9.9,y),.25,1.9,37,0x435768,ry);
     for(let j=-17;j<=17;j+=4)box(...at(d+j,sign*9.65,5+h/2),.38,h,.48,stone,ry);
    }
   }
  }
 }
 // The four Tube doors use exactly the same forecourts as travel and routing.
 for(const {id,site:[x,s],stop} of stations){
  if(APPROACH_STATION_IDS.has(id))continue;
  const side=id==='westminster'?1:-1,z=s-8*side,angle=side===1?0:Math.PI;
  const w=id==='london'?76:46;
  facade(x,z-13*side,w,id==='waterloo'?22:17,26,id==='southwark'?iron:stone);
  box(x,6.6,z+.23*side,10,3.2,.25,0x102333);
  for(const a of [-5,-2.5,0,2.5,5])box(x+a,6.6,z+.44*side,.22,3.2,.23,white);
  box(x,8.2,z+1.5*side,12,.18,3.1,iron);
  if(id==='london'){
   // A brick viaduct rhythm to either side of the contemporary glazed portal.
   // The centre bay and existing teleport forecourt stay clear.
   const offsets=[-30,-22,-14,14,22,30];
   arcade(district,'London Bridge · viaduct arcade',offsets.map(d=>[x+d,9.3,z+.36*side]),
     {radius:3.47,rise:2.86,band:.28,depth:.3,colour:0xb48066,yaw:angle,range:68});
   for(const d of offsets){
    box(x+d,7.23,z+.18*side,6.6,4.42,.22,0x40525b);
    for(const dir of [-1,1]){
     box(x+d+dir*3.48,7.18,z+.31*side,.61,4.35,.48,brick);
     box(x+d+dir*3.48,9.25,z+.38*side,.77,.23,.55,stone);
    }
    box(x+d,7.17,z+.34*side,.11,4.21,.11,iron);
   }
  }
  mesh(new T.TorusGeometry(1.05,.25,8,36),x,11.3,z+.8*side,0xd22939);
  panel(x,11.3,z+1.15*side,'UNDERGROUND',angle,3.7);
  panel(x,9.1,z+.8*side,JUB_STOPS[stop].toUpperCase(),angle,10);
 }
 buildApproachGeometry({district,box,facade,panel,mesh,round,beam,lit});
 // Authentic Victorian Dolphin Embankment Lamps, K6 Red Telephone Kiosks & Royal Mail Pillar Boxes along the Thames Walk
 {
  const lampPostCoords = [];
  for (const bank of [north, south]) {
   const side = bank === south ? 1 : -1;
   for (let i = 1; i < bank.length; i++) {
    const [x0, z0] = bank[i - 1], [x1, z1] = bank[i];
    const segLen = Math.hypot(x1 - x0, z1 - z0);
    const steps = Math.floor(segLen / 46);
    for (let k = 1; k < steps; k++) {
     const u = k / steps;
     const lx = x0 + (x1 - x0) * u;
     const lz = z0 + (z1 - z0) * u + side * 1.1;
     if (spans.some(si => Math.hypot(lx - bank[si][0], lz - bank[si][1]) < bridges[si].width * 0.5 + 14)) continue;
     lampPostCoords.push([lx, lz]);
    }
   }
  }
  for (const [lx, lz] of lampPostCoords) {
   box(lx, 5.35, lz, 0.34, 0.7, 0.34, iron);
   box(lx, 7.15, lz, 0.14, 3.0, 0.14, iron);
   box(lx, 8.70, lz, 0.36, 0.10, 0.36, gold);
  }
  if (lampPostCoords.length) {
   const globeGeo = new T.SphereGeometry(0.24, 12, 10);
   const globes = new T.InstancedMesh(globeGeo, lit, lampPostCoords.length);
   globes.name = 'Thames embankment dolphin globes';
   lampPostCoords.forEach(([lx, lz], idx) => {
    tmp.position.set(lx, 8.96, lz);
    tmp.rotation.set(0, 0, 0);
    tmp.scale.set(1, 1.15, 1);
    tmp.updateMatrix();
    globes.setMatrixAt(idx, tmp.matrix);
   });
   globes.instanceMatrix.setUsage(T.StaticDrawUsage);
   globes.computeBoundingSphere();
   district.add(globes);
  }

  // K6 Red Telephone Kiosks & Royal Mail Pillar Boxes at Westminster, South Bank, Tate, London Bridge & Tower Bridge approaches
  const k6 = phoneBoxPrototype();
  const pb = postBoxPrototype();
  const wb = westminsterBollardPrototype();
  const k6Sites = [[-18, 22, 0], [415, -185, Math.PI / 2], [1748, -772, Math.PI], [2488, -502, -Math.PI / 2], [3555, -638, Math.PI]];
  const k6Shells = new T.InstancedMesh(k6.shellGeo, k6.shellMat, k6Sites.length);
  const k6Glass = new T.InstancedMesh(k6.glassGeo, k6.glassMat, k6Sites.length);
  k6Sites.forEach(([kx, kz, ry], idx) => {
   tmp.position.set(kx, 5.02, kz);
   tmp.rotation.set(0, ry, 0);
   tmp.scale.set(1, 1, 1);
   tmp.updateMatrix();
   k6Shells.setMatrixAt(idx, tmp.matrix);
   k6Glass.setMatrixAt(idx, tmp.matrix);
  });
  k6Shells.instanceMatrix.setUsage(T.StaticDrawUsage);
  k6Glass.instanceMatrix.setUsage(T.StaticDrawUsage);
  district.add(k6Shells, k6Glass);

  const pbSites = [[-22, 24, 0], [688, -230, Math.PI], [2262, -536, 0], [3550, -640, Math.PI / 2]];
  const pbInst = new T.InstancedMesh(pb.geometry, pb.material, pbSites.length);
  pbSites.forEach(([px, pz, ry], idx) => {
   tmp.position.set(px, 5.02, pz);
   tmp.rotation.set(0, ry, 0);
   tmp.scale.set(1, 1, 1);
   tmp.updateMatrix();
   pbInst.setMatrixAt(idx, tmp.matrix);
  });
  pbInst.instanceMatrix.setUsage(T.StaticDrawUsage);
  district.add(pbInst);

  const wbSites = [[-14, 18], [-10, 18], [410, -180], [410, -176], [2492, -498], [2496, -498]];
  const wbInst = new T.InstancedMesh(wb.geometry, wb.material, wbSites.length);
  wbSites.forEach(([bx, bz], idx) => {
   tmp.position.set(bx, 5.02, bz);
   tmp.rotation.set(0, 0, 0);
   tmp.scale.set(1, 1, 1);
   tmp.updateMatrix();
   wbInst.setMatrixAt(idx, tmp.matrix);
  });
  wbInst.instanceMatrix.setUsage(T.StaticDrawUsage);
  district.add(wbInst);
 }
 box(-170,5.04,-35,115,.08,72,0x658153);
 facade(445,-95,65,27,135,stone);
 const eyeX=380,eyeZ=-290,eyeRadius=67.5;
 const wheel=mesh(new T.TorusGeometry(eyeRadius,1,8,128),eyeX,eyeRadius,eyeZ,white);
 wheel.rotation.y=Math.PI/2;
 const eyePodGeo=new T.SphereGeometry(1,12,8),eyeLightGeo=new T.SphereGeometry(.28,8,6);
 const eyePodMat=new T.MeshStandardMaterial({color:0x89b2bc,roughness:.38,metalness:.14});
 const eyePods=new T.InstancedMesh(eyePodGeo,eyePodMat,32),eyeLights=new T.InstancedMesh(eyeLightGeo,lit,32);
 eyePods.name='London Eye capsules';eyeLights.name='London Eye capsule lights';
 for(let j=0;j<32;j++){
  const t=j*Math.PI/16,y=eyeRadius+eyeRadius*Math.sin(t),z=eyeZ+eyeRadius*Math.cos(t);
  beam([eyeX,eyeRadius,eyeZ],[eyeX,y,z],.17,.17,white);
  tmp.position.set(eyeX,y,z);tmp.rotation.set(0,0,0);tmp.scale.set(4,2,2);tmp.updateMatrix();eyePods.setMatrixAt(j,tmp.matrix);
  tmp.scale.set(1,1,1);tmp.updateMatrix();eyeLights.setMatrixAt(j,tmp.matrix);
 }
 eyePods.instanceMatrix.setUsage(T.StaticDrawUsage);eyeLights.instanceMatrix.setUsage(T.StaticDrawUsage);
 eyePods.castShadow=true;eyePods.receiveShadow=true;eyeLights.castShadow=false;eyeLights.receiveShadow=false;
 district.add(eyePods,eyeLights);
 for(const z of [-320,-260])beam([437,4,z],[eyeX,eyeRadius,eyeZ],3,3,white);
 facade(695,-544,110,24,80,0xb4aea2);
 // Eight book stalls under the Waterloo approach, clear of the riverside path.
 box(638,10.3,-617,48,1.3,25,0xd9d3c3);
 for(const x of [617,659])for(const z of [-607,-626])box(x,7.3,z,1.4,4.6,1.4,stone);
 for(let i=0;i<8;i++){
  const x=621+i*4.8,z=-608-i*2.7;
  box(x,5.55,z,4,1,1.5,brick);
  for(let j=0;j<12;j++)box(x-1.8+j*.32,6.15,z,.29,.2,1.1,[gold,iron,white,brick][j%4]);
 }
 panel(640,8.4,-629.6,'SOUTH BANK BOOK MARKET',Math.PI,12);
 facade(1780,-814,155,37,96,0x947460);facade(1780,-851,13,99,14,0x87674e);
 panel(1762,12,-862.5,'TATE MODERN',Math.PI,16);
 round(2050,12,-788,21,16,white);round(2050,22,-788,24,5,0xb38a51,17);
 for(let j=0;j<20;j++)box(2050+21*Math.sin(j*Math.PI/10),12,-788+21*Math.cos(j*Math.PI/10),.5,16,.5,iron);
 // Borough Market and Southwark Cathedral are west of the station.
 facade(2350,-627,26,41,40,stone);
 for(let i=0;i<8;i++){
  const x=2249+i*6,green=0x345f4c;
  for(const dir of [-1,1]){
   beam([x,11.9,-556],[x,10.1,-556+dir*16],5.92,.17,i%3===0?0xafbbb2:0x829a92);
   for(const dx of [-2.83,0,2.83])beam([x+dx,12,-556],[x+dx,10.2,-556+dir*16],.11,.16,green);
   const z=-556+dir*14;
   box(x,7.56,z,.35,5.12,.35,green);box(x,9.12,z,.52,.13,.52,green);
   for(const dx of [-1,1])beam([x,8.94,z],[x+dx*2.35,10.02,z],.13,.14,green);
  }
  box(x,12.02,-556,5.98,.12,.32,green);
  const stallZ=-558;
  // Only dress bays outside the walking envelope. The path has priority
  // over the staged stall arrangement where it cuts across a market row.
  if(streets.some(({points,width=6})=>points.slice(1).some(([p,q],j)=>distToSegmentSq(x,stallZ,...points[j],p,q)<(width+3)**2)))continue;
  box(x,5.51,stallZ,3.8,1.02,1.45,0x64513c);box(x,6.06,stallZ,4,.13,1.6,0xc3a17b);
  for(let j=0;j<3;j++){
   const bx=x-1.22+j*1.22;
   box(bx,6.18,stallZ,1.1,.19,.91,0x9b7751);
   for(let n=0;n<6;n++)box(bx+(n%3-1)*.27,6.32,stallZ+(Math.floor(n/3)-.5)*.33,.23,.17,.24,[0xaa4235,0xa5ad60,0xe3aa52][(i+j)%3]);
  }
 }
 panel(2270,10,-573,'BOROUGH MARKET',Math.PI,16);
 // London Bridge: the Shard's broken, tapering glass planes own the skyline; shorter office blocks sit behind it.
 const [shardX,shardZ]=shardSite,shardTexture=makeShardGlassTexture();
 box(shardX,5.5,shardZ,54,1,44,0x596a70);
 const shard=new T.Mesh(buildShardGeometry(),new T.MeshStandardMaterial({
  map:shardTexture,color:0xd9e4e6,roughness:.2,metalness:.42,side:T.DoubleSide,name:'shard-faceted-glass'
 }));
 shard.position.set(shardX,6,shardZ);shard.name='The Shard';district.add(shard);
 for(const [x,z,w,d,h,c] of [
  [2870,-682,28,24,112,0x81949d],[2920,-682,31,26,142,0x899da5],
  [2970,-682,26,25,98,0x728a94],[3020,-684,34,29,124,0x91a3a9]
 ])facade(x,z,w,h,d,c);
 for(const x of [2980,3060])facade(x,-750,52,30,80,brick);
 mesh(new T.CylinderGeometry(16,16,80,24,1,true,0,Math.PI),3020,31,-750,new T.MeshStandardMaterial({color:0x95b5bd,side:T.DoubleSide})).rotation.set(Math.PI/2,0,Math.PI/2);
 panel(3020,14,-790,'HAY’S GALLERIA',Math.PI,18);
 for(let j=0;j<10;j++)round(3400,7+j*4.4,-650-j*1.6,24+6*Math.sin(j*.35),4.3,0x7394a1);
 facade(3400,-1060,56,35,52,stone);
 for(const x of [3368,3432])for(const z of [-1090,-1030])round(x,26,z,7,44,stone);
 for(let j=0;j<7;j++)round(3300+j*32,14,-1004,9,20,stone);
 box(3396,12,-1004,192,15,6,stone);
 for(const z of lifts){
  for(const x of [3568,3592]){
   facade(x,z,7,48,17,stone);
   round(x,60,z,6,14,iron,0,4).rotation.y=Math.PI/4;
   for(const level of [12,25,39,48,53])box(x,level,z,8,.55,18,0xe1d6c1);
   for(const side of [-1,1]){
    for(const offset of [-6,-3,0,3,6]){
     box(x+side*3.54,30,z+offset,.18,29,1.45,0x344452);
     for(const y of [20,30,40])box(x+side*3.7,y,z+offset,.35,.55,1.6,white);
    }
    for(const sign of [-1,1]){
     box(x+side*3.45,29,z+sign*7.9,.92,51,1.15,0xe0d4bc);
     round(x+side*3.45,56,z+sign*7.9,1.35,6,iron,0,4);
    }
   }
   const end=z<-780?-905:-655;
   const cable=t=>[x,46-37*(2*t-t*t),z+(end-z)*t];
   for(let j=0;j<20;j++){
    beam(cable(j/20),cable((j+1)/20),1,1,blue);
    const [a,y,b]=cable(j/20);
    const underside=deck(17,250,(b+905)/250)-1.15;
    box(a,(underside+y)/2,b,.18,y-underside,.18,blue);
    beam([x,underside,b],[3580,underside,b],.3,.3,blue);
   }
  }
  box(3580,49,z,20,7,16,stone);
  for(const sign of [-1,1]){
   box(3580,47,z+sign*8,17,.6,.5,white);
   for(let j=-3;j<=3;j++)box(3580+j*2,49,z+sign*8,1,2.4,.2,iron);
  }
  box(3580,41.55,z,17,.9,12,iron);
  for(const side of [-1,1]){
   box(3580,14,z+side*7,17,1.8,.4,iron);
   panel(3580,14,z+side*7.23,'EXHIBITION   •   LIFT',side===1?0:Math.PI);
  }
  const outside=z<-780?-1:1;
  box(3580,43.75,z+outside*5.9,17,3.5,.2,iron);
  panel(3580,43.8,z+outside*5.75,z<-780?'1894   •   TOWER BRIDGE':'2014   •   GLASS FLOORS',outside===1?Math.PI:0,10);
  for(const sign of [-1,1]){
   box(3580+sign*7.9,43.7,z,.3,3.4,11.8,iron);
   panel(3580+sign*7.7,43.75,z,sign===1?'42 m   ABOVE THE THAMES':'33.5 m   ABOVE THE ROAD',-sign*Math.PI/2,8);
  }
 }
 const glass=new T.MeshStandardMaterial({color:0x9de8ef,transparent:true,opacity:.27,depthWrite:false,side:T.DoubleSide});
 for(const x of [3576,3584]){
  mesh(new T.BoxGeometry(4,.09,52),x,41.955,-780,glass);
  box(x,45.6,-780,4.5,.4,52,iron);
  for(const a of [-2,2]){
   box(x+a,42,-780,.25,.5,52,blue);
   box(x+a,43,-780,.1,.1,52,white);
   for(let j=0;j<13;j++){
    box(x+a,43.75,-804+j*4,.2,3.5,.2,blue);
    beam([x+a,42,-806+4*j],[x+a,45.5,-802+4*j],.12,.12,white);
   }
  }
  for(const z of [-799,-761])box(x,41.87,z,4,.25,14,0x64594e);
 }
 for(const x of [3568,3592]){
  box(x,10,-584,1,12,45,brick);
  for(const z of [-594,-580]){
   const a=x+(x<3580?2:-2);
   mesh(new T.TorusGeometry(3,.4,8,36),a,8.5,z,0xb5372d).rotation.y=Math.PI/2;
   for(let j=0;j<6;j++)box(a,8.5,z,.2,6,.22,iron,0,j*Math.PI/6);
  }
 }
 box(3580,16,-584,25,.5,46,iron);box(3580,10,-561,25,12,1,brick);
 panel(3580,14,-608,'ENGINE ROOMS',Math.PI,14);
 for(const z of lifts)for(const x of [3568,3592])for(const side of [-1,1]){
  for(const y of [16,36,50])mesh(new T.BoxGeometry(5,.25,.25),x,y,z+side*8.6,lit);
 }
 for(let i=0;i<10;i++)for(const x of [3572,3588]){
  const z=-890+24*i,y=deck(17,250,(z+905)/250);
  box(x,y+2,z,.14,4,.14,iron);
  mesh(new T.BoxGeometry(.52,.75,.52),x,y+4,z,lit);
 }
 const cube=new T.BoxGeometry();
 const slotMats={
  stone:new T.MeshStandardMaterial({roughness:.86,metalness:.04,name:'thames-stone'}),
  brick:new T.MeshStandardMaterial({roughness:.9,metalness:.02,name:'thames-brick'}),
  iron:new T.MeshStandardMaterial({roughness:.38,metalness:.62,name:'thames-iron'}),
  gold:new T.MeshStandardMaterial({roughness:.42,metalness:.55,name:'thames-gold'}),
  paint:new T.MeshStandardMaterial({roughness:.72,metalness:.08,name:'thames-paint'})
 };
 for(const [id,entries] of batches){
  const slot=id.split(':')[1];
  const m=new T.InstancedMesh(cube,slotMats[slot]||slotMats.paint,entries.length);
  entries.forEach(([matrix,color],i)=>{m.setMatrixAt(i,matrix);m.setColorAt(i,color)});
  m.castShadow=true;m.receiveShadow=true;district.add(m);
 }
 const time={value:0};
 const reflector=createPlanarReflector(renderer,{waterY:0,maxSize:768});
 const water=createWaterMaterial(WATER_PRESETS.thames,{
  waterY:0,
  pierCount:Math.min(16,pierBoxes.length),
  pierBoxes,
  pierAxis
 });
 // Preserve the fixed water budget: the shader handles 16 local pier wakes.
 // Refresh its window only when the camera moves into another river section.
 const pierOrder=pierBoxes.map((_,i)=>i);
 let pierCell;
 function syncPiers(camera){
  const cell=Math.floor(camera.position.x/80);
  if(cell===pierCell)return;
  pierCell=cell;
  const x=(cell+.5)*80;
  pierOrder.sort((a,b)=>Math.abs(pierBoxes[a].x-x)-Math.abs(pierBoxes[b].x-x));
  const u=water.uniforms;
  for(let i=0;i<u.uPierCount.value;i++){
   u.uPierBoxes.value[i]=pierBoxes[pierOrder[i]];
   u.uPierAxis.value[i]=pierAxis[pierOrder[i]];
  }
 }
 water.name='thames-water';
 const waterMesh=mesh(buildRiverGeometry(northLine,southLine),0,0,0,water);
 waterMesh.name='ThamesWater';
 waterMesh.receiveShadow=true;
 waterMesh.castShadow=false;
 waterMesh.frustumCulled=false;

 const path=new T.CatmullRomCurve3(south.map(([x,z],i)=>new T.Vector3((x+north[i][0])/2,0,(z+north[i][1])/2)));
 function hullGeometry(){
  const g=new T.BoxGeometry(1,1,1,1,2,10);
  const pos=g.attributes.position;
  for(let i=0;i<pos.count;i++){
   const z=pos.getZ(i),y=pos.getY(i);
   const taper=1-Math.pow(Math.abs(z)*2,2.15)*0.72;
   pos.setX(pos.getX(i)*Math.max(0.12,taper));
   if(y<0)pos.setY(y*(0.35+0.65*taper));
   if(Math.abs(z)>0.42)pos.setY(pos.getY(i)+0.08);
  }
  g.computeVertexNormals();
  return g;
 }
 const hullGeo=hullGeometry();
 const boats=Array.from({length:6},(_,i)=>{
  const boat=new T.Group();district.add(boat);
  const hullMat=new T.MeshStandardMaterial({
   color:[iron,0x1f3a4d,0x243028,0x3a2a22,0x2c3640,0x1c2c38][i],
   roughness:0.4,metalness:0.22,name:'thames-boat'
  });
  const hull=new T.Mesh(hullGeo,hullMat);
  hull.scale.set(5.4,1.15,22);
  hull.position.y=0.55;
  hull.castShadow=hull.receiveShadow=true;
  boat.add(hull);
  const cabin=new T.Mesh(cube,new T.MeshStandardMaterial({color:white,roughness:0.55,metalness:0.08,name:'thames-cabin'}));
  cabin.position.set(0,1.85,-1.2);cabin.scale.set(4.2,1.55,9.5);
  cabin.castShadow=cabin.receiveShadow=true;boat.add(cabin);
  const glass=new T.Mesh(cube,new T.MeshStandardMaterial({color:0x89b4c4,roughness:0.18,metalness:0.35,name:'thames-cabin-glass'}));
  glass.position.set(0,1.95,-1.2);glass.scale.set(4.28,0.85,9.2);boat.add(glass);
  const funnel=new T.Mesh(new T.CylinderGeometry(0.42,0.48,1.4,12),new T.MeshStandardMaterial({color:i%2?blue:brick,roughness:0.48,metalness:0.2}));
  funnel.position.set(0,2.95,2.4);funnel.castShadow=true;boat.add(funnel);
  return boat;
 });
 const tmpPos=new T.Vector3(),tmpTan=new T.Vector3();
 let lastEnv=null;
 return {
  district,
  waterMesh,
  update(dt,envState=null){
   time.value+=dt;
   const clockSeconds=16*3600+45*60+time.value;
   updateClockHands(clockSeconds);
   if(envState){lastEnv=envState;dialMaterial.emissiveIntensity=envState.evening ? .85 : .07;}
   const u=water.uniforms;
   boats.forEach((boat,i)=>{
    const s=(time.value*.0018+i/6)%1;
    path.getPointAt(s,tmpPos);
    path.getTangentAt(s,tmpTan);
    const wx=-11000-tmpPos.x,wz=-6800-tmpPos.z;
    const tLen=Math.hypot(tmpTan.x,tmpTan.z)||1;
    const fwdX=-tmpTan.x/tLen,fwdZ=-tmpTan.z/tLen;
    const wave=sampleWaveCPU(WATER_PRESETS.thames,wx,wz,time.value,1,24);
    boat.position.set(tmpPos.x,wave.dy*.65,tmpPos.z);
    // Both the path and the hull live in the rotated district's local frame.
    boat.rotation.set(0,Math.atan2(tmpTan.x,tmpTan.z),0);
    const rightX=-fwdZ,rightZ=fwdX;
    const pitch=(fwdX*wave.normalX+fwdZ*wave.normalZ)*.45;
    const roll=(rightX*wave.normalX+rightZ*wave.normalZ)*.55;
    boat.rotateX(pitch);
    boat.rotateZ(roll);
    u.uWakePosDir.value[i].set(wx,wz,fwdX,fwdZ);
    u.uWakeParam.value[i].set(7.5,3.2,52,0.92);
   });
   water.userData.sync(time.value,lastEnv,reflector);
  },
  renderReflection(scene,camera,hiddenObjects,quality){
   syncPiers(camera);
   if(!reflector||!district.visible)return;
   reflector.render(scene,camera,waterMesh,hiddenObjects,quality);
   water.userData.sync(time.value,lastEnv,reflector);
  },
  dispose(){
   reflector?.dispose();
  }
 };
}
