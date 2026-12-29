import * as T from 'three';
import { lake, paths, roads, approach, spans, deckHeight, props, fences, garden, inLake } from './regentsPlan.js';
import {
  WATER_PRESETS,
  sampleWaveCPU,
  createWaterMaterial,
  createPlanarReflector
} from './waterOptics.js';

const iron=0x203833, stone=0xd4c5a5, gold=0xb48e48;
const point=([x,s],y=0)=>new T.Vector3(x,y,-s);
const polar=(x,s,r,a)=>[x+r*Math.cos(a),s+r*Math.sin(a)];

// Build an adaptive quadtree lake surface mesh clipped smoothly to the
// Boating Lake shoreline with exact signed shore distance per vertex.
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
    const key = ix + ':' + is;
    const existing = fineMap.get(key);
    if (existing !== undefined) return existing;
    const x = x0 + ix * SUB_STEP;
    const s = s0 + is * SUB_STEP;
    const d = signedDist(x, s);
    const id = shoreDist.length;
    fineMap.set(key, id);
    positions.push(x, 0.031, -s);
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

      const minAbs = Math.min(Math.abs(d00), Math.abs(d10), Math.abs(d01), Math.abs(d11), Math.abs(dMid));
      const allInsideDeep = d00 >= 5.2 && d10 >= 5.2 && d01 >= 5.2 && d11 >= 5.2 && minAbs >= 5.2;

      if (allInsideDeep) {
        const a = vertIndex(gx0, gs0);
        const b = vertIndex(gx0 + SUB, gs0);
        const c = vertIndex(gx0, gs0 + SUB);
        const d = vertIndex(gx0 + SUB, gs0 + SUB);
        indices.push(a, b, c, b, d, c);
      } else {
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
  }

  const geo = new T.BufferGeometry();
  geo.setAttribute('position', new T.Float32BufferAttribute(positions, 3));
  geo.setAttribute('normal', new T.Float32BufferAttribute(normals, 3));
  geo.setAttribute('aShoreDist', new T.Float32BufferAttribute(shoreDist, 1));
  geo.setIndex(indices);
  geo.computeBoundingSphere();
  return geo;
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
  const mesh=new T.Mesh(new T.ShapeGeometry(shape),material);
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
// Break the regular geodesic silhouette of the canopy without splitting seams.
const canopy=crown.clone();
const vertices=canopy.attributes.position;
for(let i=0;i<vertices.count;i++){
  const p=new T.Vector3().fromBufferAttribute(vertices,i);
  p.multiplyScalar(1+.21*Math.sin(p.x*17+p.y*13+p.z*23));
  vertices.setXYZ(i,p.x,p.y,p.z);
}
canopy.computeVertexNormals();
const hardwood=new T.CylinderGeometry(.66,1,1,7);
const matte=new T.MeshStandardMaterial({roughness:.89});
const leaves=new T.MeshStandardMaterial({roughness:1,flatShading:true});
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
      mesh.castShadow=mesh.receiveShadow=true;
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
      box(p.x,p.y*.5-.16,-p.z,width+.55,p.y-.1,1.25,stone,Math.atan2(axis.x,axis.z));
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
      const h=7+5*a/6.28, bark=0x5c5143;
      const tint=[0x916229,0x73713a,0x9d762e,0x524f29,0x99512c][Math.floor(a*7)%5];
      beam(at(0,0,0),at(.24,h*.7,0),.32,.32,bark,matte,hardwood);
      if(!detail){
        if(a>1)part(canopy,leaves,at(0,h,0),4,4.2,4,tint,a);
        continue;
      }
      for(let j=0;j<7;j++){
        const b=2.4*j,u=Math.cos(b),v=Math.sin(b);
        const tip=at(u*2,h*(.7+.05*j),v*2);
        beam(at(0,h*(.29+.047*j),0),tip,.145,.145,bark,matte,hardwood);
        for(let k=-1;k<=1;k++){
          const twig=at(u*3-k*v,h*(.93+.05*j),v*3+k*u);
          beam(tip,twig,.052,.052,bark,matte,hardwood);
          if(a>1 && k!==0) part(canopy,leaves,twig,1.9,2.1,1.65,new T.Color(tint).multiplyScalar(.68+j*.095),b+k);
        }
      }
      for(let j=0;j<24;j++){
        const p=at(4*Math.sin(j*3.1+a),.062,4*Math.cos(j*2.7));
        box(p.x,p.y,-p.z,.15,.008,.075,tint,j);
      }
    }else if(kind==='reeds'){
      for(let j=0;j<14;j++){
        const u=.42*Math.sin(j*3.8),v=.42*Math.cos(j*2.7);
        beam(at(u,.02,v),at(u*1.5,.48+.27*Math.sin(a+j),v*1.4),.026,.018,j%3?0x927342:0x53602f,matte);
      }
    }else if(kind==='rose'){
      box(x,.14,s,4.95,.22,3.8,0x493728,a);
      for(let j=-2;j<=2;j++)for(let k=-1;k<=1;k++){
        const h=.63+.14*Math.sin(x+j+k*3);
        part(crown,leaves,at(j,h,k),.61,h,.54,0x47532c,a+j);
        for(let l=0;l<3;l++)part(crown,leaves,at(j+.31*Math.cos(l*2),h*1.89,k+.31*Math.sin(l*2)),.09,.1,.09,a>3?0xab3737:0xd69b85);
      }
    }else if(kind==='bench'){
      for(const u of [-.8,.8]){
        for(const v of [-.21,.21])beam(at(u,0,v),at(u,.48,v),.08,.08,iron);
        beam(at(u,.4,.21),at(u,1.04,.34),.06,.06,iron);
        beam(at(u,.43,-.26),at(u,.43,.28),.08,.08,iron);
      }
      for(let j=0;j<5;j++)for(const back of [false,true]){
        const p=back?at(0,.61+j*.1,.23+j*.021):at(0,.5,-.21+j*.105);
        box(p.x,p.y,-p.z,2.15,back?.084:.052,back?.052:.09,0x97633b,a);
      }
    }else{
      box(x,2.15,s,.13,4.3,.13,iron,0,metal);
      box(x,.41,s,.28,.82,.28,iron);
      box(x,4.42,s,.36,.53,.36,0xffffff,0,glow);
      box(x,4.72,s,.56,.11,.56,iron);
      part(crown,metal,at(0,4.83,0),.32,.23,.32,iron);
    }
  }
}

function stream(root,lamps){
  const cells=new Map();
  for(const item of props){
    const x=Math.floor(item.x/128)*128+64,s=Math.floor(item.s/128)*128+64;
    const key=x+':'+s;
    if(!cells.has(key))cells.set(key,{x,s,items:[],far:new T.Group()});
    const cell=cells.get(key);
    cell.items.push(item);
    if(item.kind==='lamp')lamps.push([item.x,item.s,0,4.4,0xffd69a,true]);
  }
  for(const cell of cells.values()){
    const writer=batch(cell.far);
    dress(writer,cell.items.filter(p=>p.kind==='tree'),false);
    writer.finish();
    root.add(cell.far);
  }
  return (camera,active)=>{
    for(const cell of cells.values()){
      const distance=Math.hypot(cell.x-camera.position.x,cell.s+camera.position.z);
      const near=active && distance<(cell.detail?228:195);
      cell.far.visible=!near;
      if(near && !cell.detail){
        cell.detail=new T.Group();
        const writer=batch(cell.detail);
        dress(writer,cell.items,true);
        writer.finish();
        root.add(cell.detail);
      }else if(!near && cell.detail){
        for(const m of cell.detail.children)m.dispose();
        root.remove(cell.detail);
        cell.detail=null;
      }
    }
  };
}

function flock(root){
  const birds=[];
  for(const [x,s] of [[-11,2282],[-16,2286],[-10,2275],[-95,2370],[-100,2373],[-25,2305],[-272,2382]]){
    const bird=new T.Group(),writer=batch(bird);
    const swan=birds.length%3===0;
    const body=swan?0xe6e1d3:0x806344;
    const oval=(x,y,w,h,d,color)=>writer.part(crown,matte,new T.Vector3(x,y,0),w,h,d,color);
    oval(0,.11,.42,.18,.2,body);
    oval(-.1,.2,.29,.12,.21,swan?body:0x6a6b60);
    if(swan)for(let i=0;i<8;i++)oval(.3-.065*Math.sin(i*.65),.23+i*.064,.077,.096,.073,body);
    const h=swan?.73:.34;
    oval(.36,h,.125,.11,.11,swan?body:0x194638);
    oval(.51,h-.026,.11,.035,.055,0xe29b37);
    writer.finish();
    bird.scale.setScalar(swan?1.18:.78);
    root.add(bird);
    birds.push({bird,x,s,swan});
  }
  return (t,waterUniforms)=>{
    birds.forEach(({bird,x,s,swan},i)=>{
      const a=t*.17+i*2.4;
      const bx=x+1.1*Math.cos(a),wz=-s+Math.sin(a);
      const wave=sampleWaveCPU(WATER_PRESETS.lake,bx,wz,t,1,5);
      bird.position.set(bx,.031+wave.dy+.006*Math.sin(t*3+i),wz);
      const vx=-1.1*Math.sin(a),vz=Math.cos(a),vLen=Math.hypot(vx,vz)||1;
      const fwdX=vx/vLen,fwdZ=vz/vLen;
      bird.rotation.set(.035*Math.cos(t*2+i)+wave.normalZ*.25,-a-Math.PI/2,.04*Math.sin(t*2+i)-wave.normalX*.25);
      if(waterUniforms){
        waterUniforms.uWakePosDir.value[i].set(bx,wz,fwdX,fwdZ);
        waterUniforms.uWakeParam.value[i].set(.95,swan?.34:.24,swan?5.2:3.6,swan?.58:.42);
      }
    });
  };
}

export function buildPark(root,lamps,renderer=null){
  const grass=surface(0x697b43,9,.055);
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

  const reflector=createPlanarReflector(renderer,{waterY:.031,maxSize:640});
  const waterMat=createWaterMaterial(WATER_PRESETS.lake,{
    waterY:.031,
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
  paths.forEach((line,i)=>strip(root,line,i===0?5:3.6,.045+.0008*i,gravel));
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
  gates(fixed);
  fixed.finish();
  const updateCells=stream(root,lamps), swim=flock(root);
  let t=0, lastEnv=null;
  return {
    lakeMesh,
    update(dt,camera,active,env,envState=null){
      updateCells(camera,active);
      if(!active)return;
      t+=dt;
      if(envState)lastEnv=envState;
      swim(t,waterMat.uniforms);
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
      reflector?.dispose();
    }
  };
}
