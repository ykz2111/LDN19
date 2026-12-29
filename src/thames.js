import * as T from 'three';
import {south,north,spans,lifts,deck,landing} from './thamesPlan.js';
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
  mesh(new T.PlaneGeometry(w,w/6.86),x,y,z,new T.MeshBasicMaterial({map})).rotation.y=angle;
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
    if(spans.some(k=>Math.hypot(a-bank[k][0],b-bank[k][1])<17))continue;
    box(a,5.7,b,.12,1.3,.12,iron);
    beam([a,6.25,b],[a+(u-x)/count,6.25,b+(v-z)/count],.09,.09,iron);
   }
   for(let j=0;j<4;j++){
    const a=x+(u-x)*j/4,b=z+(v-z)*j/4,h=17+((i*37+j*17)%32);
    facade(a+(i<6?side*175:0),b+side*(i<6?90:180),48,h,42,j%2?brick:stone);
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
  const w=i===8?8:18,c=i===0?0x548973:i===17?blue:iron;
  const p=(t,r,h)=>[x+t*dx+r*dz/L,deck(i,L,t)+h,z+t*dz-r*dx/L];
  const ts=[landing/L,1/3.25,1-1/3.25,1-landing/L];
  for(let k=1;k<ts.length;k++){
   const a=ts[k-1],b=ts[k];
   beam(p(a,0,-.5),p(b,0,-.5),w,1,0x797b7a);
   if(k!==2)beam(p(k===1?0:b,0,-.51),p(k===1?a:1,0,-.51),w,1,0x797b7a);
   for(const r of [-w/2,w/2]){
    beam(p(a,r,1.2),p(b,r,1.2),.16,.16,c);
    beam(p(a,r,-.3),p(b,r,-.3),.4,.85,c);
    const count=Math.ceil((b-a)*L/2);
    for(let j=0;j<count;j++)box(...p(a+(b-a)*j/count,r,.6),.11,1.2,.11,c);
   }
  }
  const ry=Math.atan2(dx,dz);
  for(const t of i===17?[.376,.624]:[.16,.34,.66,.84]){
   const [a,y,b]=p(t,0,-1);
   box(a,y/2-1,b,w+1,y+2,5,stone,ry);
   pierBoxes.push(new T.Vector4(-11000-a,-6800-b,(w+1)*.5,2.5));
   pierAxis.push(new T.Vector2(Math.cos(ry),Math.sin(ry)));
  }
 }
 // Westminster
 facade(-65,162,66,28,234,0xb99865);
 for(let i=0;i<20;i++)box(-31,20,52+i*11,3,33,1.8,gold);
 facade(-258,99,51,28,96,stone);
 for(const x of [-274,-242]){
  facade(x,48,15,62,15,stone);
  for(const a of [-6,6])for(const b of [-6,6])round(x+a,71,48+b,1.4,10,stone,0,4);
 }
 box(-34,36,46,12,68,12,0xb18a54);
 for(const a of [-1,1]){
  for(let i=-5;i<=5;i++){
   for(const axis of [0,1]){
    const x=-34+(axis?i:6.06*a),z=46+(axis?6.06*a:i);
    box(x,31,z,axis?.54:.14,46,axis?.14:.54,0x614d3c);
    box(x,31,z,axis?.15:.26,46,axis?.26:.15,gold);
   }
  }
  for(const b of [-1,1]){
   box(-34+6*a,37,46+6*b,.9,67,.9,gold);
   round(-34+6*a,72,46+6*b,.72,5,iron,0,4);
  }
 }
 for(const y of [8,19,30,41,52,55,67,69])box(-34,y,46,13.4,.62,13.4,gold);
 for(let i=0;i<20;i++)for(let j=0;j<4;j++)for(let k=0;k<3;k++){
  box(-31.8,10+j*5.7,55+i*11+k*2,1.1,4,1.35,iron);
 }
 for(const [h,r,t,c] of [[5,10,6,iron],[9,6,5,gold],[17.3,6,0,iron]]){
  const y=h===5?72.5:h===9?79.5:92.65;
  round(-34,y,46,r,h,c,t,4).rotation.y=Math.PI/4;
 }
 for(let a=0;a<4;a++){
  const theta=a*Math.PI/2,dx=Math.sin(theta),dz=Math.cos(theta);
  const dial=mesh(new T.CircleGeometry(3.5,48),-34+dx*6.6,61,46+dz*6.6,white);
  dial.rotation.y=theta;
  const rim=mesh(new T.TorusGeometry(3.64,.24,8,48),-34+dx*6.6,61,46+dz*6.6,gold);
  rim.rotation.y=theta;
  for(let j=0;j<12;j++){
   const t=j*Math.PI/6;
   box(-34+dx*6.65+dz*3*Math.sin(t),61+3*Math.cos(t),46+dz*6.65-dx*3*Math.sin(t),.13,.6,.1,iron,theta,0,-t);
  }
  box(-34+dx*6.7,62.35,46+dz*6.7,.17,2.7,.1,iron,theta);
  box(-34+dx*6.7+dz,61,46+dz*6.7-dx,2,.2,.1,iron,theta);
 }
 facade(-55,-27,46,20,26,stone);panel(-55,9,-13.6,'WESTMINSTER',0,14);
 box(-170,5.04,-35,115,.08,72,0x658153);
 facade(445,-95,65,27,135,stone);
 const wheel=mesh(new T.TorusGeometry(60,1,8,112),380,75,-290,white);
 wheel.rotation.y=Math.PI/2;
 for(let j=0;j<32;j++){
  const t=j*Math.PI/16,y=75+60*Math.sin(t),z=-290+60*Math.cos(t);
  beam([380,75,-290],[380,y,z],.17,.17,white);
  const pod=mesh(new T.SphereGeometry(1,12,8),380,y,z,0x89b2bc);pod.scale.set(4,2,2);
  mesh(new T.SphereGeometry(0.28,8,6),380,y,z,lit);
 }
 for(const z of [-320,-260])beam([437,4,z],[380,75,-290],3,3,white);
 facade(695,-544,110,24,80,0xb4aea2);
 for(let i=0;i<9;i++){
  const x=620+i*5,z=-607-i*3;
  box(x,5.55,z,4,1,1.5,brick);
  for(let j=0;j<12;j++)box(x-1.8+j*.32,6.15,z,.29,.2,1.1,[gold,iron,white,brick][j%4]);
 }
 panel(640,8,-621,'SOUTHBANK BOOK MARKET',Math.PI,12);
 facade(1780,-814,155,37,96,0x947460);facade(1780,-851,13,99,14,0x87674e);
 panel(1762,12,-862.5,'TATE MODERN',Math.PI,16);
 round(2050,12,-788,21,16,white);round(2050,22,-788,24,5,0xb38a51,17);
 for(let j=0;j<20;j++)box(2050+21*Math.sin(j*Math.PI/10),12,-788+21*Math.cos(j*Math.PI/10),.5,16,.5,iron);
 facade(2660,-764,26,41,40,stone);
 for(let i=0;i<8;i++){
  box(2590+i*6,10,-744,5.8,1,32,i%2?white:0x38724f);
  for(const z of [-730,-758])box(2590+i*6,7.5,z,.35,5,.35,iron);
 }
 panel(2610,10,-761,'BOROUGH MARKET',Math.PI,16);
 facade(2835,-787,110,15,42,iron);panel(2810,10,-808.4,'LONDON BRIDGE',Math.PI,18);
 for(const [x,z,side] of [[-55,-14,1],[2810,-808,-1]]){
  box(x,6.6,z+.23*side,10,3.2,.25,0x102333);
  for(const a of [-5,-2.5,0,2.5,5])box(x+a,6.6,z+.44*side,.22,3.2,.23,white);
  box(x,8.2,z+1.5*side,12,.18,3.1,iron);
  mesh(new T.TorusGeometry(1.05,.25,8,36),x,11.3,z+.8*side,0xd22939);
  panel(x,11.3,z+1.15*side,'UNDERGROUND',side===1?0:Math.PI,3.7);
 }
 // Waterloo (Southbank) & Southwark (Bankside) Jubilee line entrance totems beside the promenade.
 for(const [x,z,label,ry] of [[427,-290,'WATERLOO · JUBILEE',-Math.PI/2],[1790,-898,'SOUTHWARK · JUBILEE',Math.PI]]){
  box(x,7.2,z,.24,4.4,.24,iron);
  mesh(new T.TorusGeometry(.78,.18,8,32),x,9.9,z,0xd22939).rotation.y=ry;
  panel(x+Math.sin(ry)*.26,9.9,z+Math.cos(ry)*.26,label,ry,4.6);
 }
 for(let j=0;j<4;j++)round(2870+j*6,155,-715+j*4,36,300+j*3,0x80a1b1,1,4);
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
  pierCount:pierBoxes.length,
  pierBoxes,
  pierAxis
 });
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
   if(envState)lastEnv=envState;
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
   if(!reflector||!district.visible)return;
   reflector.render(scene,camera,waterMesh,hiddenObjects,quality);
   water.userData.sync(time.value,lastEnv,reflector);
  },
  dispose(){
   reflector?.dispose();
  }
 };
}
