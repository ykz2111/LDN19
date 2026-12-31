import * as T from 'three';
import {waterfowl} from './parkBirds.js';
import {plantTree,plantRushes,roseBush} from './parkPlants.js';
import {bindSeasonalTurfShader} from './vegetation.js';
import { lakeLevel, lake, paths, roads, approach, spans, deckHeight, props, fences, garden, inLake, PARK_BOUNDARY_RAILS, parkRailSections } from './regentsPlan.js';
import { createCellStreamer } from './districtCells.js';
import { cleanMesh, revolve, roundedBoxMesh, toGeometry } from './procedural-mesh.js';
import {
  WATER_PRESETS,
  createWaterMaterial,
  createPlanarReflector
} from './waterOptics.js';

const iron=0x203833, stone=0xd4c5a5, gold=0xb48e48;
const point=([x,s],y=0)=>new T.Vector3(x,y,-s);
const polar=(x,s,r,a)=>[x+r*Math.cos(a),s+r*Math.sin(a)];

// Reject dry blocks first, then use a continuous 1.5 m grid across the
// basin. Equal edge subdivisions prevent cracks as the waves move.
function buildLakeGeometry(outline) {
  const segs = [];
  let minX = Infinity, maxX = -Infinity, minS = Infinity, maxS = -Infinity;
  for (let i = 1; i < outline.length; i++) {
    const [ax, as] = outline[i - 1], [bx, bs] = outline[i];
    const dx = bx - ax, ds = bs - as;
    const lenSq = dx * dx + ds * ds;
    if (lenSq < 1e-8) continue;
    segs.push({
      ax, as, dx, ds, invLenSq: 1 / lenSq,
      minX: Math.min(ax, bx), maxX: Math.max(ax, bx),
      minS: Math.min(as, bs), maxS: Math.max(as, bs)
    });
    minX = Math.min(minX, ax, bx); maxX = Math.max(maxX, ax, bx);
    minS = Math.min(minS, as, bs); maxS = Math.max(maxS, as, bs);
  }

  function signedDist(x, s) {
    let minSq = Infinity;
    for (let i = 0; i < segs.length; i++) {
      const seg = segs[i];
      // Cheap axis-aligned lower bound skips distant segments quickly.
      const bx = x < seg.minX ? seg.minX - x : x > seg.maxX ? x - seg.maxX : 0;
      const bs = s < seg.minS ? seg.minS - s : s > seg.maxS ? s - seg.maxS : 0;
      if (bx * bx + bs * bs >= minSq) continue;
      const t = Math.max(0, Math.min(1, ((x - seg.ax) * seg.dx + (s - seg.as) * seg.ds) * seg.invLenSq));
      const dSq = (x - (seg.ax + t * seg.dx)) ** 2 + (s - (seg.as + t * seg.ds)) ** 2;
      if (dSq < minSq) minSq = dSq;
    }
    const d = Math.sqrt(minSq);
    return inLake(x, s) ? d : -d;
  }

  const STEP = 6.0;
  const SUB = 4;
  const SUB_STEP = STEP / SUB;
  const x0 = Math.floor((minX - STEP) / STEP) * STEP;
  const s0 = Math.floor((minS - STEP) / STEP) * STEP;
  const nx = Math.ceil((maxX + STEP - x0) / STEP);
  const ns = Math.ceil((maxS + STEP - s0) / STEP);

  const fineMap = new Map();
  const positions = [];
  const normals = [];
  const shoreDist = [];
  const indices = [];

  function vertIndex(ix, is) {
    const key = is*(nx*SUB+1)+ix;
    const existing = fineMap.get(key);
    if (existing !== undefined) return existing;
    const x = x0 + ix * SUB_STEP;
    const s = s0 + is * SUB_STEP;
    const d = signedDist(x, s);
    const id = shoreDist.length;
    fineMap.set(key, id);
    positions.push(x, lakeLevel, -s);
    normals.push(0, 1, 0);
    shoreDist.push(d);
    return id;
  }

  for (let cj = 0; cj < ns; cj++) {
    for (let ci = 0; ci < nx; ci++) {
      const gx0 = ci * SUB, gs0 = cj * SUB;
      const d00 = signedDist(x0 + gx0 * SUB_STEP, s0 + gs0 * SUB_STEP);
      const d10 = signedDist(x0 + (gx0 + SUB) * SUB_STEP, s0 + gs0 * SUB_STEP);
      const d01 = signedDist(x0 + gx0 * SUB_STEP, s0 + (gs0 + SUB) * SUB_STEP);
      const d11 = signedDist(x0 + (gx0 + SUB) * SUB_STEP, s0 + (gs0 + SUB) * SUB_STEP);
      const dMid = signedDist(x0 + (gx0 + SUB * 0.5) * SUB_STEP, s0 + (gs0 + SUB * 0.5) * SUB_STEP);

      const maxD = Math.max(d00, d10, d01, d11, dMid);
      if (maxD < -2.4) continue;

      for (let sj = 0; sj < SUB; sj++) {
        for (let si = 0; si < SUB; si++) {
          const ix = gx0 + si, is = gs0 + sj;
          const a = vertIndex(ix, is);
          const b = vertIndex(ix + 1, is);
          const c = vertIndex(ix, is + 1);
          const d = vertIndex(ix + 1, is + 1);
          if (Math.max(shoreDist[a], shoreDist[b], shoreDist[c], shoreDist[d]) < -0.5) continue;
          indices.push(a, b, c, b, d, c);
        }
      }
    }
  }

  const geo = new T.BufferGeometry();
  geo.setAttribute('position', new T.Float32BufferAttribute(positions, 3));
  geo.setAttribute('normal', new T.Float32BufferAttribute(normals, 3));
  geo.setAttribute('aShoreDist', new T.Float32BufferAttribute(shoreDist, 1));
  geo.setIndex(indices);
  geo.computeBoundingSphere();
  return geo;
}

// The bank follows the mapped opening. The bed shares the water grid
// and the same depth curve as the optical absorption calculation.
function basin(root,water){
  const {bedDepthMin,bedDepthMax,bedShelf}=WATER_PRESETS.lake;
  const pos=[],uv=[],colors=[],faces=[];
  const sand=new T.Color(0x88734e),silt=new T.Color(0x39362b);
  const p=water.attributes.position, distance=water.attributes.aShoreDist;
  for(let i=0;i<p.count;i++){
    const t=T.MathUtils.smoothstep(distance.getX(i),0,bedShelf);
    const y=lakeLevel-T.MathUtils.lerp(bedDepthMin,bedDepthMax,t);
    pos.push(p.getX(i),y,p.getZ(i));
    uv.push(p.getX(i),-p.getZ(i));
    colors.push(...sand.clone().lerp(silt,t).toArray());
  }
  for(const index of water.index.array)faces.push(index);
  let length=0;
  for(let i=0;i<lake.length;i++){
    const [x,s]=lake[i];
    const d=i?Math.hypot(x-lake[i-1][0],s-lake[i-1][1]):0;
    if(i&&!d)continue;
    length+=d;
    const k=pos.length/3;
    for(const [y,color] of [[.006,0x69723b],[-.056,0x836043],[lakeLevel,0x4d4830],[-.56,0x30291e]]){
      pos.push(x,y,-s);
      uv.push(length,y);
      colors.push(...new T.Color(color).toArray());
    }
    if(i)for(let j=k;j<k+3;j++)faces.push(j-4,j,j+1,j-4,j+1,j-3);
  }
  const geo=new T.BufferGeometry();
  for(const [key,data,n] of [['position',pos,3],['uv',uv,2],['color',colors,3]])
    geo.setAttribute(key,new T.Float32BufferAttribute(data,n));
  geo.setIndex(faces);
  geo.computeVertexNormals();
  const mat=surface(0xffffff,.82,.055);
  mat.side=T.DoubleSide;
  mat.vertexColors=true;
  const mesh=new T.Mesh(geo,mat);
  mesh.name='Regents lake basin';
  mesh.receiveShadow=true;
  root.add(mesh);
}

// One mipmapped height field drives diffuse grain, bump and roughness.
function surface(color, scale, bumpScale) {
  const size=256, bytes=new Uint8Array(size*size*4);
  let seed=391;
  for(let i=0;i<size*size;i++){
    seed=(Math.imul(seed,1664525)+1013904223)>>>0;
    const u=i%size*Math.PI/128,v=Math.floor(i/size)*Math.PI/128;
    const h=.7*seed/4294967296+.15*(1+Math.cos(u*3+Math.sin(v))*Math.sin(v*4));
    bytes.fill(155+97*h,4*i,4*i+3);
    bytes[i*4+3]=255;
  }
  const map=new T.DataTexture(bytes,size,size);
  map.wrapS=map.wrapT=T.RepeatWrapping;
  map.repeat.setScalar(1/scale);
  map.generateMipmaps=true;
  map.minFilter=T.LinearMipmapLinearFilter;
  map.magFilter=T.LinearFilter;
  map.anisotropy=4;
  map.needsUpdate=true;
  return new T.MeshStandardMaterial({color,map,bumpMap:map,bumpScale,roughnessMap:map,roughness:1});
}

function patch(root, outline,y,material) {
  const shape=new T.Shape(outline.map(([x,s])=>new T.Vector2(x,s)));
  shape.holes.push(new T.Path(lake.map(([x,s])=>new T.Vector2(x,s))));
  const mesh=new T.Mesh(new T.ShapeGeometry(shape),material);
  mesh.name='Regents lawn';
  mesh.rotation.x=-Math.PI/2;
  mesh.position.y=y;
  mesh.receiveShadow=true;
  root.add(mesh);
}

// Mitered joins keep the two edges continuous on curved paths.
function strip(root,line,width,y,material) {
  const positions=[],indices=[],uv=[];
  let length=0;
  const dir=i=>point(line[i+1]).sub(point(line[i])).normalize();
  line.forEach((p,i)=>{
    const a=dir(Math.max(0,i-1)),b=dir(Math.min(i,line.length-2));
    const tangent=a.clone().add(b).normalize();
    const half=width*.5/Math.max(.45,tangent.dot(a));
    if(i)length+=point(p).distanceTo(point(line[i-1]));
    for(const side of [-1,1]){
      positions.push(p[0]+side*half*tangent.z,y,-p[1]-side*half*tangent.x);
      uv.push(side*width*.5,length);
    }
    const j=i*2;
    if(i)indices.push(j-2,j,j-1,j,j+1,j-1);
  });
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(positions,3));
  geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  const mesh=new T.Mesh(geo,material);
  mesh.receiveShadow=true;
  root.add(mesh);
}

const cube=new T.BoxGeometry(), crown=new T.IcosahedronGeometry(1,1);
const hardwood=new T.CylinderGeometry(.66,1,1,7);
const parkSlat=toGeometry(cleanMesh(roundedBoxMesh([-.5,-.5,-.5,.5,.5,.5], .16, 1)));
const parkLampPost=toGeometry(cleanMesh(revolve([
  [0,0],[.19,0],[.19,.14],[.15,.72],[.105,.96],[.072,3.92],[.135,4.10],[.165,4.16],[0,4.16]
], 16, { smooth: 42 })));
const parkLanternGlass=toGeometry(cleanMesh(revolve([
  [.12,4.16],[.22,4.56],[.18,4.67],[0,4.67]
], 8, { smooth: 30 })));
const parkLanternHood=toGeometry(cleanMesh(revolve([
  [0,4.66],[.30,4.66],[.25,4.74],[.12,4.82],[.035,4.95],[0,5.02]
], 8, { smooth: 30 })));
const matte=new T.MeshStandardMaterial({roughness:.89});
const metal=new T.MeshStandardMaterial({roughness:.54,metalness:.4});
const glow=new T.MeshStandardMaterial({color:0xffe6b2,emissive:0xffbc66});
function batch(root){
  const groups=new Map(),obj=new T.Object3D();
  function part(geo,mat,pos,w,h,d,color,angle=0){
    obj.position.copy(pos);
    obj.scale.set(w,h,d);
    if(typeof angle==='number')obj.rotation.set(0,angle,0);
    else obj.quaternion.copy(angle);
    obj.updateMatrix();
    const key=geo.uuid+mat.uuid;
    if(!groups.has(key))groups.set(key,{geo,mat,items:[]});
    groups.get(key).items.push([obj.matrix.clone(),new T.Color(color)]);
  }
  function box(x,y,s,w,h,d,color,angle=0,mat=matte){
    part(cube,mat,point([x,s],y),w,h,d,color,angle);
  }
  function beam(a,b,w,h,color,mat=metal,geo=cube){
    const vector=b.clone().sub(a);
    const rotation=new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),vector.clone().normalize());
    part(geo,mat,a.clone().lerp(b,.5),w,vector.length(),h,color,rotation);
  }
  function finish(){
    for(const {geo,mat,items} of groups.values()){
      const mesh=new T.InstancedMesh(geo,mat,items.length);
      items.forEach(([m,c],i)=>{mesh.setMatrixAt(i,m);mesh.setColorAt(i,c)});
      mesh.name=geo.name;
      mesh.castShadow=true;
      mesh.receiveShadow=true;
      root.add(mesh);
    }
  }
  return {part,box,beam,finish};
}

function bridges({box,beam}){
  for(const span of spans){
    const {a,b,width,ramp}=span;
    const origin=point(a),axis=point(b).sub(origin),length=axis.length();
    axis.normalize();
    const right=new T.Vector3(axis.z,0,-axis.x);
    const at=(d,side,y)=>origin.clone().addScaledVector(axis,d).addScaledVector(right,side).setY(deckHeight(span,d/length)+y);
    const ends=[0,ramp,length-ramp,length];
    for(let i=1;i<ends.length;i++){
      const lo=ends[i-1],hi=ends[i],run=hi-lo;
      const n=Math.ceil(run/1.45);
      const start=at(lo,0,0),end=at(hi,0,0),dir=end.clone().sub(start).normalize();
      const up=dir.clone().cross(right);
      const rot=new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(right,up,dir));
      const mid=start.clone().lerp(end,.5).addScaledVector(up,-.11);
      box(mid.x,mid.y,-mid.z,width,.22,start.distanceTo(end)+.01,0x806f5e,rot);
      for(const side of [-1,1]){
        const edge=side*(width/2-.07);
        for(const y of [.14,1.08,1.19])beam(at(lo,edge,y),at(hi,edge,y),.085,.085,y>1.1?gold:iron);
        for(let j=0;j<n;j++){
          const d=lo+run*j/n,e=lo+run*(j+1)/n;
          beam(at(d,edge,0),at(d,edge,1.23),.095,.095,iron);
          // Diagonal flats weave behind the deep load-bearing X braces.
          for(const y of [.14,1.08]){
            beam(at(d,edge,y),at(e,edge,1.22-y),.05,.05,iron);
            if(span!==spans[0])continue;
            for(let k=-2;k<5;k++){
              const u=Math.max(0,k/5),v=Math.min(1,(k+3)/5);
              const joint=f=>at(d+f*(e-d),edge+side*.043,y+(1.22-2*y)*(5*f-k)/3);
              beam(joint(u),joint(v),.022,.022,0x35473d);
            }
          }
        }
      }
    }
    for(const d of [ramp,length-ramp]){
      if(span===spans[0])for(const side of [-1,1]){
        for(const [h,w,rise] of [[.67,.52,1.37],[1.41,.63,.11],[1.51,.49,.09]]){
          const post=at(d,side*width/2,h);
          box(post.x,post.y,-post.z,w,rise,w,stone,Math.atan2(axis.x,axis.z));
        }
      }
      const p=at(d,0,0);
      box(p.x,(p.y-.21-2.6)/2,-p.z,width+.55,p.y-.21+2.6,1.25,stone,Math.atan2(axis.x,axis.z));
    }
  }
}

function gates({box,beam,part}){
  for(const line of fences){
    for(let i=1;i<line.length;i++){
      const a=point(line[i-1]),b=point(line[i]),count=Math.ceil(a.distanceTo(b)/.23);
      for(const y of [.26,1.69])beam(a.clone().setY(y),b.clone().setY(y),.064,.064,iron);
      for(let j=0;j<count;j++){
        const p=a.clone().lerp(b,j/count);
        box(p.x,1,-p.z,.045,2,.045,iron,0,metal);
        part(crown,metal,p.setY(2),.067,.14,.067,gold);
      }
    }
    const [x,s]=line[0];
    for(const [y,w,h] of [[.25,1.36,.5],[1.84,1,2.7],[3.22,1.32,.19],[3.42,1.15,.22]])box(x,y,s,w,h,w,stone,-.72);
    part(crown,matte,point([x,s],3.87),.39,.45,.39,stone);
  }
  // Slim iron pergola around the central rondel.
  for(let i=0;i<48;i++){
    const a=i*Math.PI/24,b=a+Math.PI/24;
    if(i%12===0 || i%12===11)continue;
    for(const r of [39,42]){
      const p=polar(...garden,r,a),q=polar(...garden,r,b);
      beam(point(p),point(p,3.1),.105,.105,iron);
      if(i%12===10)beam(point(q),point(q,3.1),.105,.105,iron);
      beam(point(p,3),point(q,3),.14,.14,iron);
      if(r===39)for(let j=0;j<4;j++){
        const t=a+j*(b-a)/4;
        beam(point(polar(...garden,38.8,t),3.08),point(polar(...garden,42.2,t),3.08),.09,.09,iron);
      }
    }
  }
}

function dress({part,box,beam},items,detail){
  for(const {kind,x,s,angle:a} of items){
    const at=(u,h,v)=>point([x+u*Math.cos(a)-v*Math.sin(a),s+u*Math.sin(a)+v*Math.cos(a)],h);
    if(kind==='tree'){
      plantTree(part,at,a,detail);
    }else if(kind==='reeds'){
      plantRushes(part,at,a);
      for(let j=0;j<4;j++){
        const u=.34*Math.sin(j*3.8),v=.34*Math.cos(j*2.7),h=.61+.24*Math.sin(a+j);
        const tip=at(u*1.35,h,v*1.2);
        beam(at(u,-.28,v),tip,.014,.014,0x90723c,matte,hardwood);
        beam(tip,at(u*1.4,h+.16,v*1.24),.036,.036,0x683e22,matte,hardwood);
      }
    }else if(kind==='rose'){
      box(x,.14,s,4.95,.22,3.8,0x493728,a);
      for(let j=-2;j<=2;j++)for(let k=-1;k<=1;k++){
        const h=.63+.14*Math.sin(x+j+k*3);
        roseBush({part,beam},at,j,k,h,a);
      }
    }else if(kind==='bench'){
      for(const u of [-.8,.8]){
        for(const v of [-.21,.21])beam(at(u,0,v),at(u,.48,v),.08,.08,iron);
        beam(at(u,.4,.21),at(u,1.04,.34),.06,.06,iron);
        beam(at(u,.43,-.26),at(u,.43,.28),.08,.08,iron);
        beam(at(u,.45,-.23),at(u,.64,-.12),.055,.055,iron);
        beam(at(u,.64,-.12),at(u,.64,.25),.055,.055,iron);
      }
      for(let j=0;j<5;j++)for(const back of [false,true]){
        const p=back?at(0,.61+j*.1,.23+j*.021):at(0,.5,-.21+j*.105);
        part(parkSlat,matte,p,2.15,back?.084:.052,back?.052:.09,0x97633b,a);
      }
    }else{
      const base = point([x,s],0);
      part(parkLampPost,metal,base,1,1,1,iron);
      part(parkLanternGlass,glow,base,1,1,1,0xffffff);
      part(parkLanternHood,metal,base,1,1,1,iron);
    }
  }
}

function stream(root,lamps){
  for(const item of props){
    if(item.kind==='lamp')lamps.push([item.x,item.s,0,4.4,0xffd69a,true]);
  }
  // Distant cells share one set of species batches per 384 m block.
  // Repack only on a cell transition, keeping allocated instance buffers.
  const stands=new Map();
  const streamer=createCellStreamer({
    root,
    items: props,
    cellSize: 128,
    enter: 195,
    leave: 228,
    getCoords: item => [item.x, item.s],
    buildNear(detailGroup, cellItems) {
      const writer = batch(detailGroup);
      dress(writer, cellItems, true);
      writer.finish();
    }
  });
  for(const cell of streamer.cells.values()){
    const key=Math.floor(cell.cx/384)+':'+Math.floor(cell.cs/384);
    if(!stands.has(key))stands.set(key,new Map());
    const buckets=stands.get(key);
    const obj=new T.Object3D();
    function part(geo,mat,pos,w,h,d,color,angle){
      if(!buckets.has(geo))buckets.set(geo,{geo,mat,items:[]});
      obj.position.copy(pos);
      obj.rotation.set(0,angle,0);
      obj.scale.set(w,h,d);
      obj.updateMatrix();
      buckets.get(geo).items.push({cell,m:obj.matrix.clone(),color:new T.Color(color)});
    }
    dress({part},cell.items.filter(item=>item.kind==='tree'),false);
  }
  const batches=Array.from(stands.values()).flatMap(b=>Array.from(b.values()));
  for(const b of batches){
    b.mesh=new T.InstancedMesh(b.geo,b.mat,b.items.length);
    b.mesh.name=b.geo.name;
    root.add(b.mesh);
  }
  function repack(){
    for(const {mesh,items} of batches){
      mesh.count=0;
      for(const {cell,m,color} of items){
        if(cell.detail)continue;
        mesh.setMatrixAt(mesh.count,m);
        mesh.setColorAt(mesh.count++,color);
      }
      mesh.visible=mesh.count>0;
      if(mesh.visible){
        mesh.instanceMatrix.needsUpdate=mesh.instanceColor.needsUpdate=true;
        mesh.computeBoundingSphere();
      }
    }
  }
  repack();
  return {
    get generation(){return streamer.generation;},
    update(camera,active){if(streamer.update(camera,active))repack();},
    dispose(){
      streamer.dispose();
      for(const {mesh} of batches){root.remove(mesh);mesh.dispose();}
    }
  };
}

export function buildPark(root,lamps,renderer=null){
  const grass=surface(0x687d42,6,.032);
  // Broad variations in turf colour follow world metres across the UV seams.
  grass.roughnessMap=null;
  grass.onBeforeCompile=shader=>{
    shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',`
      #include <map_fragment>
      vec2 lawn=vMapUv;
      float shade=sin(lawn.x*2.7+sin(lawn.y*1.8))*sin(lawn.y*3.1)
                 +.45*sin(6.7*lawn.x+2.6*lawn.y);
      diffuseColor.rgb*=vec3(1.+.14*shade,1.+.11*shade,1.+.05*shade);
    `);
  };
  bindSeasonalTurfShader(grass,{isBlades:false});
  const gravel=surface(0xd0b890,4,.038), asphalt=surface(0x686865,4,.02);
  patch(root,[[-700,1500],[350,1500],[350,2370],[40,2370],[-56,2470],[-700,2470]],.006,grass);

  const pierBoxes=[], pierAxis=[];
  for(const span of spans){
    const origin=point(span.a), axis=point(span.b).sub(origin), length=axis.length();
    axis.normalize();
    const ry=Math.atan2(axis.x,axis.z);
    for(const d of [span.ramp, length-span.ramp]){
      const p=origin.clone().addScaledVector(axis,d);
      pierBoxes.push(new T.Vector4(p.x,p.z,(span.width+.55)*.5,.625));
      pierAxis.push(new T.Vector2(Math.cos(ry),Math.sin(ry)));
    }
  }

  const reflector=createPlanarReflector(renderer,{waterY:lakeLevel,maxSize:640});
  const waterMat=createWaterMaterial(WATER_PRESETS.lake,{
    waterY:lakeLevel,
    pierCount:pierBoxes.length,
    pierBoxes,
    pierAxis
  });
  waterMat.name='regents-lake-water';
  const lakeMesh=new T.Mesh(buildLakeGeometry(lake),waterMat);
  lakeMesh.name='RegentsBoatingLake';
  lakeMesh.receiveShadow=true;
  lakeMesh.castShadow=false;
  lakeMesh.frustumCulled=false;
  root.add(lakeMesh);
  basin(root,lakeMesh.geometry);

  const fixed=batch(root);
  roads.forEach((road,i)=>{
    const width=i===0?12:9;
    strip(root,road,width+5,.015+i*.001,gravel);
    strip(root,road,width,.024+i*.001,asphalt);
    for(let j=1;j<road.length;j++){
      const a=point(road[j-1]),b=point(road[j]),l=a.distanceTo(b);
      for(let d=2;d<l-2;d+=6){
        const p=a.clone().lerp(b,d/l);
        fixed.box(p.x,.033,-p.z,.12,.008,2.5,0xe6e1cb,Math.atan2(b.x-a.x,b.z-a.z));
      }
    }
  });
  paths.forEach((line,i)=>{
    // Only the bridge decks should cross open water.
    const span=spans.find(({a,b})=>line.includes(a)&&line.includes(b));
    const runs=span?[line.slice(0,line.indexOf(span.a)+1),line.slice(line.indexOf(span.b))]:[line];
    for(const run of runs)if(run.length>1)strip(root,run,i===0?5:3.6,.045+.0008*i,gravel);
  });
  // Cross Outer Circle along the final leg into Clarence Gate.
  const [start,end]=approach.slice(-2).map(p=>point(p));
  const yaw=Math.atan2(start.x-end.x,start.z-end.z);
  const mid=start.clone().lerp(end,.45);
  fixed.box(mid.x,.052,-mid.z,5.25,.006,10.4,0x555554,yaw);
  for(let i=-6;i<=6;i++){
    const p=start.clone().lerp(end,.45+i*.042);
    fixed.box(p.x,.059,-p.z,3.8,.008,.37,0xf5ebcf,yaw);
  }
  bridges(fixed);
  for(const line of PARK_BOUNDARY_RAILS){
    for(const [a,b] of parkRailSections(line)){
      const start=point(a),end=point(b),length=start.distanceTo(end);
      const count=Math.max(1,Math.ceil(length/2.4));
      for(let j=0;j<=count;j++){
        const p=start.clone().lerp(end,j/count);
        fixed.box(p.x,.56,-p.z,.075,1.12,.075,iron);
      }
      fixed.beam(point(a,.32),point(b,.32),.055,.055,iron);
      fixed.beam(point(a,1.02),point(b,1.02),.075,.075,iron);
    }
  }
  gates(fixed);
  fixed.finish();
  const cellStreamer=stream(root,lamps), swim=waterfowl(root,waterMat.uniforms);
  let t=0, lastEnv=null;
  return {
    lakeMesh,
    get generation(){ return cellStreamer.generation; },
    update(dt,camera,active,env,envState=null){
      cellStreamer.update(camera,active);
      if(!active)return;
      t+=dt;
      if(envState)lastEnv=envState;
      swim(t, env?.ecology);
      waterMat.userData.sync(t,lastEnv,reflector);
      glow.emissiveIntensity=env.evening?2:.05;
    },
    renderReflection(scene,camera,active,hiddenObjects,quality){
      if(!reflector||!active)return;
      // Only pay the reflection pass when the camera is near the Boating Lake.
      const distToLake=Math.hypot(camera.position.x+110,camera.position.z+2080);
      if(distToLake>520){reflector.reset();waterMat.userData.sync(t,lastEnv,reflector);return;}
      reflector.render(scene,camera,lakeMesh,hiddenObjects,quality);
      waterMat.userData.sync(t,lastEnv,reflector);
    },
    dispose(){
      cellStreamer.dispose();
      reflector?.dispose();
    }
  };
}
