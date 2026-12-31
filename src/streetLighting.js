import { bakerStreetAt } from './bakerPlan.js';
import * as THREE from 'three';
import { MAP_ROADS, dist2, streetAt } from './streets.js';
import { groundAt } from './coords.js';
import { BAKER } from './bakerPlan.js';
import { bakerBlocked } from './bakerStreet.js';
import { blocked } from './residences.js';

// Anchor columns to kerbs and path margins. Measure pitch along the whole
// polyline so bends and short sections don't acquire clusters of lamps.
export function addStreetLighting(scene, lamps, walls) {
  const posts = [];
  const roads = [...MAP_ROADS];
  const b = BAKER;
  for (const x of [b.bakerX,b.allsopX,b.chilternStX,b.luxboroughX,b.nottinghamX]) {
    const north = x === b.allsopX || x === b.bakerX;
    if (north) roads.push(['Marylebone', x === b.bakerX ? 12.4 : 10, [[x,b.s0],[x,2549]]]);
    if (x !== b.allsopX) roads.push(['Marylebone', x === b.bakerX ? 12.4 : 10, [[x,2587],[x,b.s1]]]);
  }
  const spans = roads.map(([name,width,points,r]) => points.slice(1).map(([ex,es],i) => {
    const [x,s] = points[i], len = Math.hypot(ex-x,es-s);
    return {name,width,r,x,s,len,u:(ex-x)/len,v:(es-s)/len};
  }));
  const traffic = spans.flat().filter(e => e.width);
  function post(x,s,h,dx,ds,steps=false) {
    const y = groundAt(x,s);
    if (!steps) {
      if (bakerStreetAt(x,s) ? bakerBlocked(x,s) : blocked(x,s)) return;
      if (walls.some(([l,r,a,b]) => x>l-.35 && x<r+.35 && s>a-.35 && s<b+.35)) return;
      if (traffic.some(e => dist2(e,x,s)<(e.width/2+.24)**2)) return;
      if (lamps.some(([lx,ls]) => (lx-x)**2+(ls-s)**2 < 7**2)) return;
    }
    const reach = Math.hypot(dx,ds);
    posts.push({x,s,y,h,reach,angle:Math.atan2(ds,dx)});
    lamps.push([x+dx,s+ds,y,y+h,h<6 ? 0xffc28a : 0xffe6c6,steps,Math.atan2(ds,dx)]);
    walls.push([x-.21,x+.21,s-.21,s+.21]);
  }
  for (const road of spans) {
    let next = 9, side = 1;
    for (const e of road) {
      const offset = e.width ? e.width/2+.85 : Math.min(7,(e.r ?? 6.4)-1.4);
      const arm = e.width ? 1.65 : .55;
      for (;next<e.len;next+=e.width ? 21 : 16) {
        const x = e.x+next*e.u, s = e.s+next*e.v;
        for (const sign of [side,-side]) {
          const nx = sign*e.v, ns = -sign*e.u;
          const px = x+nx*offset, ps = s+ns*offset;
          if (e.name!=='Marylebone' && !streetAt(px,ps)) continue;
          if (Math.abs(px)<18 && ps>0 && ps<570) continue;
          if (e.name==='Bridge Road' && !e.width) continue;
          const count = posts.length;
          post(px,ps,e.width ? 7.6 : 4.6,-nx*arm,-ns*arm);
          if (posts.length>count) break;
        }
        side *= -1;
      }
      next -= e.len;
    }
  }
  for (const side of [-1,1]) {
    for (const s of [0,12.05]) post(side*11.1,s,5.3,-side*.9,0,true);
    for (const s of [44,74,103,134,165,197,229,262,292,322,352,382,412,442,474,514,556]) {
      post(side*9.15,s,4.8,-side*.58,0);
    }
    for (const s of [581,595,609,623]) post(side*18.6,s,6.8,-side*1.5,0,true);
    post(side*5.7+b.stationDoorX,2542,4.5,0,.55);
    post(side*6+b.uniDoorX,2593,4.5,0,-.55);
  }

  // Plaza perimeter and the stadium landing, leaving the crowd route clear.
  for (const x of [89,109,129,150,170,191,212]) {
    const s = x<156 ? 573 : 572-(x-156)*.094;
    for (const side of [-1,1]) post(x,s+side*9,5.4,0,-side*.65);
  }
  for (const x of [-60,-40,-20,20,40,60]) post(x,630,7,0,1.2,true);
  const steel = new THREE.MeshStandardMaterial({color:0x495362,metalness:.48,roughness:.43});
  const column = new THREE.InstancedMesh(new THREE.CylinderGeometry(.065,.115,1,10),steel,posts.length);
  const fittings = new THREE.InstancedMesh(new THREE.BoxGeometry(),steel,posts.length*5);
  const t = new THREE.Object3D();
  posts.forEach(({x,s,y,h,reach,angle},i) => {
    function part(mesh,index,along,up,w,height,d) {
      t.position.set(x+along*Math.cos(angle),y+up,-s-along*Math.sin(angle));
      t.rotation.y=angle;
      t.scale.set(w,height,d);
      t.updateMatrix();
      mesh.setMatrixAt(index,t.matrix);
    }
    part(column,i,0,h/2,1,h+.36,1);
    const k=i*5;
    part(fittings,k,0,.22,.29,.58,.29);
    part(fittings,k+1,reach/2,h+.12,reach,.095,.105);
    part(fittings,k+2,reach,h+.11,.63,.15,.37);
    // Mast collar and recessed rim around the night diffuser.
    part(fittings,k+3,0,h+.075,.19,.24,.19);
    part(fittings,k+4,reach,h+.028,.59,.041,.33);
  });
  column.name='street-light-columns';
  fittings.name='street-light-fittings';
  scene.add(column,fittings);
}

// Low-cost spill beyond the real-time lights. Keep the same ground offset
// across each patch, fading out at steps and retaining walls.
export function pavementSpill(lamps, material) {
  const positions=[], colours=[], indices=[];
  const n=12, tint=new THREE.Color();
  for (const [x,s,base,y,colour=0xffebcc,skip] of lamps) {
    if (skip) continue;
    const height=y-base;
    if(height<=0)continue;
    const size=Math.min(37,height*3.9);
    tint.setHex(height>10 ? 0xffead5 : colour);
    if(height>10)tint.multiplyScalar(.48);
    const origin=groundAt(x,s);
    for (let j=0;j<=n;j++) for (let i=0;i<=n;i++) {
      const px=x+(i/n-.5)*size, ps=s+(j/n-.5)*size;
      const delta=groundAt(px,ps)-origin;
      // Bake the cosine and inverse-square falloff into this sloping grid.
      // Do not project the lamp's star-shaped lens flare onto the pavement.
      const d2=(px-x)**2+(ps-s)**2;
      const edge=THREE.MathUtils.smoothstep(4*d2/(size*size),.34,1);
      const gain=(1-THREE.MathUtils.smoothstep(Math.abs(delta),.45,1.1))
        * (1-edge) / (1+d2/(height*height))**1.5;
      const a=positions.length/3, b=a+n+1;
      positions.push(px,base+.075+Math.min(.95,delta),-ps);
      colours.push(tint.r*gain,tint.g*gain,tint.b*gain);
      if (i<n && j<n) indices.push(a,a+1,b,b,a+1,b+1);
    }
  }
  const geo=new THREE.BufferGeometry();
  geo.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
  geo.setAttribute('color',new THREE.Float32BufferAttribute(colours,3));
  geo.setIndex(indices);
  material.vertexColors=true;
  const mesh=new THREE.Mesh(geo,material);
  mesh.name='night-pavement-spill';
  mesh.renderOrder=3;
  return mesh;
}

// Reuse the lantern pool at fixed points on the B1 strip lights. Fade to
// zero at the first unassigned fixture to avoid pops at aisle junctions.
export function mallLighting(tiles,origin) {
  const anchors=tiles.flatMap(([x,s])=>[-3,3].map(offset=>({x:x+offset,z:-origin-s,d:0})));
  return (lights,camera,blend)=>{
    for(const a of anchors)a.d=(a.x-camera.position.x)**2+(a.z-camera.position.z)**2;
    anchors.sort((a,b)=>a.d-b.d);
    const edge=Math.min(225,anchors[lights.length]?.d??225);
    lights.forEach((light,i)=>{
      const a=anchors[i];
      light.color.setHex(0xffdfb8);
      light.position.set(a.x,-.62,a.z);
      light.distance=8;
      light.intensity=blend*14*(1-THREE.MathUtils.smoothstep(a.d,edge*.35,edge));
    });
  };
}
