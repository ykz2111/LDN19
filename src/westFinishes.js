import * as THREE from 'three';
import {canvasTexture} from './interiorKit.js';

// Soft contact, wall washes and bounced light share one falloff. Draw them in
// two batches, so an extra table or fixture doesn't require another lamp.
function falloff() {
  return canvasTexture(96,96,g=>{
    const ramp=g.createRadialGradient(48,48,0,48,48,48);
    ramp.addColorStop(0,'rgba(255,255,255,1)');
    ramp.addColorStop(.4,'rgba(255,255,255,.7)');
    ramp.addColorStop(.75,'rgba(255,255,255,.17)');
    ramp.addColorStop(1,'rgba(255,255,255,0)');
    g.fillStyle=ramp;g.fillRect(0,0,96,96);
  });
}

export function washes(k) {
  if(!k.materials.penumbra){
    k.shapes.patch=new THREE.PlaneGeometry(1,1);
    const map=falloff();
    const opts={map,transparent:true,depthWrite:false,toneMapped:false};
    k.materials.penumbra=new THREE.MeshBasicMaterial({...opts,opacity:.46});
    k.materials.bounce=new THREE.MeshBasicMaterial({...opts,opacity:.14,blending:THREE.AdditiveBlending});
  }
  return {
    shade(x,s,w,d,y=.046) { k.push('penumbra',0x1b1411,'patch',x,y,s,w,d,1,-Math.PI/2); },
    light(x,s,w,d,y=.044,colour=0xffdb9c) { k.push('bounce',colour,'patch',x,y,s,w,d,1,-Math.PI/2); },
    wall(x,y,s,w,h,angle=0,colour=0xffe6be){ k.push('bounce',colour,'patch',x,y,s,w,h,1,0,angle); }
  };
}

// Honed stone; 4x4 stagger-free flags per repeat. Metre UVs in InteriorKit.
// The two bright edges of each grout line catch light at walking height.
export function flags(tint=0xf6eee0) {
  let seed=3271;
  const r=()=> (seed=seed*16807%2147483647)/2147483647;
  const map=canvasTexture(512,512,g=>{
    g.fillStyle='#777b7a'; g.fillRect(0,0,512,512);
    for(let i=0;i<16;i++) {
      const x=i%4*128,y=Math.floor(i/4)*128,c=180+Math.round(r()*21);
      g.fillStyle=`rgb(${c+4},${c+3},${c})`;g.fillRect(x+1,y+1,127,127);
      g.fillStyle='#fff9e854'; g.fillRect(x+1,y+1,127,1);g.fillRect(x+1,y+1,1,127);
      for(let j=0;j<800;j++){
        g.fillStyle=j%3?'#3c475314':'#fff8e739';
        g.fillRect(x+2+r()*124,y+2+r()*124,.5+r()*1.9,.45+r()*1.6);
      }
    }
  });
  map.wrapS=map.wrapT=THREE.RepeatWrapping;map.repeat.set(.3125,.3125);
  return new THREE.MeshStandardMaterial({map,color:tint,roughness:.36,metalness:.035,envMapIntensity:.7});
}

// All the west sites share the exterior environment. Retain the outdoor sky
// and keep two fixed pools live near the observer, with smooth falloff across
// the edge of each pool. Neither light follows the player's head.
export function fixture(k,x,y,s,r=9,power=32,colour=0xffe1b5){
  (k.group.userData.fixtures??=[]).push({x,y,s,r,power,colour});
}
export function interiorLight(group,roofs,origin) {
  const pool=group.userData.fixtures || [];
  for(const {mask:[x,z,hw,hd],height} of roofs) {
    if(height>10)continue;
    pool.push({x:x-origin,y:height-.5,s:-z,r:Math.min(11,hw+hd),power:32,colour:0xffe6bd});
  }
  const lamps=[0,1].map(()=>{
    const light=new THREE.PointLight(0xffe4c4,0,9,2);
    group.add(light);
    return light;
  });
  return (x,s,night,dt)=>{
    let first=null,second=null,score1=0,score2=0;
    for(const f of pool) {
      const score=1-((f.x-x)**2+(f.s-s)**2)/(f.r*f.r);
      if(score>score1){second=first; score2=score1; first=f; score1=score;}
      else if(score>score2){second=f; score2=score;}
    }
    // Preserve assignments across a nearest-neighbour swap.
    if((first && lamps[1].userData.source===first) || (second && lamps[0].userData.source===second)) lamps.reverse();
    for(let i=0;i<2;i++){
      const lamp=lamps[i],f=i?second:first;
      if(lamp.userData.source!==f){
        lamp.intensity*=Math.exp(-15*dt);
        if(lamp.intensity>.2)continue;
        lamp.userData.source=f;
        if(f) {lamp.position.set(f.x,f.y,-f.s);lamp.distance=f.r;lamp.color.setHex(f.colour);}
      }
      const target=f?f.power*Math.min(1,(i?score2:score1)*2)*(night?1.35:1):0;
      lamp.intensity+=(target-lamp.intensity)*(dt?1-Math.exp(-7*dt):1);
    }
  };
}
