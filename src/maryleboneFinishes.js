import * as THREE from 'three';
import { canvasTexture } from './interiorKit.js';

// Fixed seeds keep wear and aggregate stable between visits.
function sequence(seed) {
  return () => (seed = Math.imul(1664525, seed) + 1013904223 >>> 0) / 4294967296;
}

export function campusFinish(terrazzo = false) {
  const rand = sequence(35);
  const map = canvasTexture(1024, 1024, (g, n) => {
    g.fillStyle = terrazzo ? '#dedad0' : '#f9f9f9';
    g.fillRect(0, 0, n, n);
    const chips = ['#aca99f','#fdfbf4','#8d8780','#c7b598','#eeeae2'];
    for (let i=0; i<42000; i++) {
      const x=rand()*n, y=rand()*n, r=terrazzo ? .5+rand()**3*4 : .8;
      g.fillStyle = terrazzo ? chips[i%chips.length] : '#dedede';
      g.beginPath();
      g.moveTo(x-r,y);
      g.lineTo(x,y-r*rand());
      g.lineTo(x+r,y-r*.2);
      g.lineTo(x+r*.4,y+r);
      g.fill();
    }
    g.fillStyle = terrazzo ? '#968f82' : '#e5e5e5';
    for (let i=0; i<n; i+=256) {
      g.fillRect(i,0,2,n);
      if (terrazzo) g.fillRect(0,i,n,2);
    }
  });
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.repeat.setScalar(1/3.2);
  return map;
}

// One district-wide layer of weathering over the existing scans. Project in
// metres so adjacent boxes share stains even where their base UVs restart.
export function districtWear() {
  const rand = sequence(221);
  const map = canvasTexture(512,512,(g,n) => {
    g.fillStyle = 'white';
    g.fillRect(0,0,n,n);
    for (let i=0; i<900; i++) {
      const x=rand()*n, y=rand()*n, r=2+rand()**4*60;
      for (const u of [x, x<n/2 ? x+n : x-n]) {
        for (const v of [y, y<n/2 ? y+n : y-n]) {
          if (u < -r || u > n+r || v < -r || v > n+r) continue;
          const stain=g.createRadialGradient(u,v,0,u,v,r);
          stain.addColorStop(0,'rgba(0,0,0,.17)');
          stain.addColorStop(1,'rgba(0,0,0,0)');
          g.fillStyle=stain;
          g.fillRect(u-r,v-r,2*r,2*r);
        }
      }
    }
  });
  map.colorSpace = THREE.NoColorSpace;
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.channel = 1;
  map.repeat.setScalar(1/13);
  return (mesh, original) => {
    const {position:p, normal:n} = mesh.geometry.attributes;
    const uv = new Float32Array(p.count*2);
    for (let i=0; i<p.count; i++) {
      uv[i*2] = Math.abs(n.getX(i))>.7 ? p.getZ(i) : p.getX(i);
      uv[i*2+1] = Math.abs(n.getY(i))>.7 ? p.getZ(i) : p.getY(i);
    }
    mesh.geometry.setAttribute('uv1', new THREE.BufferAttribute(uv,2));
    const source = mesh.material;
    mesh.material = source.clone();
    original.userData.bindRelief?.(mesh.material);
    mesh.material.aoMap = map;
  };
}
