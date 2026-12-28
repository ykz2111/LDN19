import * as THREE from 'three';
import { canvasTexture } from './interiorKit.js';
import { transitFinish } from './photoSurfaces.js';

export const ballast = () => transitFinish('gravel_stones', 0x413c3a, 0xddd4cb, 2, 1.35);
export const terrazzo = () => transitFinish('terrazzo_tiles', 0x8c8983, 0xb8d6fb, 2, .65);
export const ceramic = () => transitFinish('long_white_tiles', 0xd1cdc3, 0xf2f6ff, 1.27, .65);
export const rubber = () => transitFinish('rubber_tiles', 0x343a44, 0xffffff, 2, 1.25);

function repeat(texture, metres) {
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.setScalar(1 / metres);
  return texture;
}

// A staggered grid of tactile studs. The highlights follow the platform lamps.
let studs;
export function tactile() {
  if (studs) return studs;
  const height = canvasTexture(256,256,g => {
    g.fillStyle = '#222';
    g.fillRect(0,0,256,256);
    for (let row=0; row<6; row++) for (let col=-1; col<6; col++) {
      const x=(col+.25+(row%2)*.5)*256/6, y=(row+.5)*256/6;
      const relief=g.createRadialGradient(x,y,5,x,y,10);
      relief.addColorStop(0,'white');
      relief.addColorStop(1,'#222');
      g.fillStyle=relief;
      g.fillRect(x-10,y-10,20,20);
    }
  });
  height.colorSpace=THREE.NoColorSpace;
  studs=new THREE.MeshStandardMaterial({name:'Tactile strip',color:0xb0a899,
    roughness:.74,bumpMap:repeat(height,.4),bumpScale:.004});
  return studs;
}

// Original moquette. Weave and geometry share the same 46 cm repeat.
export function moquette(met) {
  const pattern=canvasTexture(512,512,(g,w,h)=>{
    g.fillStyle=met?'#272649':'#142649';
    g.fillRect(0,0,w,h);
    const colours=met?['#85345e','#b3acbc','#47558c','#e78050']:['#527bba','#9ab0c2','#246694','#f2a63b'];
    for(let i=-1;i<=8;i++) for(let j=-1;j<=8;j++) {
      const x=64*i+(j&1)*32, y=64*j;
      g.save();
      g.translate(x,y);
      g.rotate((i+j)%2?Math.PI/2:0);
      g.fillStyle=colours[(i+2*j)&3];
      g.fillRect(-21,-16,34,8);
      g.fillRect(-21,-12,8,24);
      g.fillStyle=colours[(i+j+1)&3];
      g.fillRect(-5,1,24,12);
      g.restore();
    }
    for(let n=0;n<512;n+=4) {
      g.fillStyle='#06132e65';g.fillRect(n,0,2,h);
      g.fillStyle='#f4eddd22';g.fillRect(0,n,w,1);
    }
  });
  return new THREE.MeshStandardMaterial({name:'Moquette',map:repeat(pattern,.46),roughness:.96});
}
