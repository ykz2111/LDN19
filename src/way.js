import * as THREE from 'three';
import {buildResidences} from './residences.js';
// Metres south from the station forecourt, west positive x. Approximate alignment:
// © OpenStreetMap contributors (openstreetmap.org/copyright), way 287131757,
// relation 12942437; wembleypark.com/olympicsteps/ and Yellow 25 guide.
// Original geometry and canvas artwork; visual refs Commons Olympic Way 2024-04-15,
// At London 2025 820 and Harry Styles LoT-16623 Olympic Steps. Turn simplified.
export function build(scene){
 const sun=new THREE.DirectionalLight(0xffefd4,2.1); sun.position.set(6,8,3);
 scene.add(sun,new THREE.HemisphereLight(0xe4f3ff,0xd4c0af,1.85));
 scene.fog=new THREE.FogExp2(0xcce3f3,.00105);
 function paint(w,h,draw){const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'));const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;return t}
 const sky=paint(4,512,g=>{let a=g.createLinearGradient(0,0,0,256);a.addColorStop(0,'#1461b1');a.addColorStop(.7,'#57acf1');a.addColorStop(1,'#daefff');g.fillStyle=a;g.fillRect(0,0,4,512)});
 scene.add(new THREE.Mesh(new THREE.SphereGeometry(990,48,32),new THREE.MeshBasicMaterial({map:sky,side:THREE.BackSide,fog:false})));
 const blocks=[],walls=[],obj=new THREE.Object3D(),white=0xfafcff,metal=0x465368;
 function put(color){obj.updateMatrix();blocks.push([obj.matrix.clone(),new THREE.Color(color)])}
 function box(x,y,s,w,h,d,c,solid=false){obj.position.set(x,y,-s);obj.scale.set(w,h,d);obj.rotation.set(0,0,0);put(c);if(solid)walls.push([x-w/2-.32,x+w/2+.32,s-d/2-.32,s+d/2+.32])}
 const V=(x,y,s)=>new THREE.Vector3(x,y,-s);
 function beam(a,b,r,c){obj.position.lerpVectors(a,b,.5);obj.lookAt(b);obj.scale.set(r,r,a.distanceTo(b)+r*.35);put(c)}
 function sign(x,y,s,w,h,text,color='#142847',back=false){const map=paint(512,128,g=>{g.fillStyle=color;g.fillRect(0,0,512,128);g.fillStyle='white';g.font='900 74px Arial';g.textAlign='center';g.fillText(text,256,91,468)});const m=new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({map}));m.position.set(x,y,-s);if(back)m.rotation.y=Math.PI;scene.add(m)}
 const paving=paint(512,512,g=>{g.fillStyle='#888991';g.fillRect(0,0,512,512);for(let i=0;i<16;i++)for(let j=-1;j<8;j++){let v=177+Math.floor(Math.random()*29);g.fillStyle=`rgb(${v+5},${v+3},${v})`;g.fillRect(j*64+i%2*32,i*32,63,31)}for(let i=0;i<45000;i++){g.fillStyle='rgba(40,40,60,.09)';g.fillRect(Math.random()*512,Math.random()*512,1,1)}});
 paving.wrapS=paving.wrapT=THREE.RepeatWrapping;paving.repeat.set(100,100);paving.anisotropy=8;
 buildResidences(scene,paint);
 const floor=new THREE.Mesh(new THREE.PlaneGeometry(800,800),new THREE.MeshStandardMaterial({map:paving}));floor.rotation.x=-Math.PI/2;floor.position.set(0,0,-300);scene.add(floor);
 box(0,6,-6,48,12,6,0xbfa28a);box(0,2,-2.8,24,4,.4,metal);sign(0,4,-2.5,11,1.3,'WEMBLEY PARK','#123c91',true);
 for(let k of [-1,1]){
  box(k*7,.009,244,.36,.016,495,0x737886);
  for(let i=0;i<10;i++){
   if(k<0&&i===0)continue;
   const reduced=i===4||i===5||k<0&&i===1;
   const s=22+i*46+(reduced?(i===4?-5:5):0),h=18+((i*7+k+4)%6)*4,x=k*30;
   const depth=reduced?30:41,extent=reduced?12:18;
   box(x,h/2,s,26,h,depth,[0xc78968,0xe5cfaf,0x857578,0xdac6b6][(i+k+1)%4]);
   box(k*16.8,2,s,.5,4,depth,0x25394a);box(k*16.5,4,s,1.5,.4,depth,white);
   for(let j=-extent;j<=extent;j+=3){box(k*16.4,2,s+j,.3,4,.16,metal);for(let y=6;y<h-1;y+=3.2){box(k*16.94,y,s+j,.2,2.28,1.86,(j+y)%4>2?0x52768d:0x314757);box(k*16.8,y-1.2,s+j,.5,.13,2,white)}}
  }
  for(let s=16;s<466;s+=20){if(Math.abs(s-230)<10)continue;
   const x=k*9;box(x,5,s,.18,10,.18,metal,true);box(x,9.7,s,4,.09,.1,metal);
   for(let j of [-1,1]){let u=x+j*.98;box(u,7.3,s,1.65,4.6,.04,0xc11446);sign(u,8.4,s-.03,1.63,.65,'WEMBLEY','#bc1241');box(u,5.55,s-.04,1.64,.24,.02,0xff884e)}
   beam(V(x,.03,s),V(x-6,.03,s+3),.055,0x848692);
  }
  const rails=k<0?[[-3,12],[36,220],[240,487]]:[[-3,220],[240,464],[484,487]];
  for(const [a,b] of rails)box(k*11,.52,(a+b)/2,.5,1.04,b-a,0xadb4bd,true);
  for(let s of [224,236]){for(let i=1;i<10;i+=2){box(k*i,.45,s,.18,.9,.18,metal,true);box(k*i,.76,s,.2,.11,.2,white)}box(k*8,1.6,s,.2,3.2,.2,metal,true);box(k*8,2.9,s,.52,1,.42,0x171f2a);box(k*8,2.68,s-.23,.24,.24,.05,0x2dfa89)}
 }
 box(-45,.01,474,90,.02,8,0x505560);
 for(let s of [225,230,235])box(0,.03,s,20,.02,1,s===230?0xb7b9b9:0xe6bf73);
 for(let x=-10;x<=10;x+=2)for(let s of [226,234])box(x,.031,s,.5,.01,.13,white);
 // Four flights with level landings, then a westbound terrace and 58 descending treads.
 const rise=8/48;
 for(let i=0;i<48;i++){let s=495+Math.floor(i/12)*7+i%12*.4,y=(i+1)*rise,d=i%12===11?2.6:.4;box(0,y/2,s+d/2,40,y,d,0xcacdd2);box(0,y,s+.03,40,.015,.065,white)}
 for(let x of [-19,-10,-4,4,10,19])for(let i=0;i<4;i++){let s=495+i*7,y=2*i;beam(V(x,y+1,s),V(x,y+3,s+4.8),.085,metal);box(x,y+.5,s,.09,1,.09,metal);box(x,y+2.5,s+4.8,.09,1,.09,metal);walls.push([x-.38,x+.38,s-.32,s+5.12])}
 box(8,4,536,56,8,26,0xb5bbc3);box(8,8.55,549,56,1.1,.4,metal);box(28,8.55,523,16,1.1,.4,metal);
 for(let i=0;i<58;i++){let y=8-i*8/58,x=36+i*1.6;box(x+.8,y/2,536,1.6,y,14,0xffbe24+i*300);for(let k of [-1,1]){box(x+.8,y/2+.24,536+k*9,1.6,y+.48,4,0x64933d);box(x+.8,y+.5,536+k*6.8,.08,1,.08,metal);box(x+.8,y+1,536+k*6.8,1.6,.08,.08,metal)}}
 // Leave the boulevard open beside the foot of the Spanish Steps.
 box(163,9,507,20,18,42,0xc4b9ad);
 // Stadium curtain wall, roof truss and 315 m lattice span.
 box(0,25,640,304,50,154,0x396484);
 for(let x=-152;x<=152;x+=2)box(x,25,562.8,.16,50,.5,0xbecfdb);
 for(let y=4;y<50;y+=3)box(0,y,562.6,304,.18,.4,0xaac0cb);
 box(0,19,562,304,6,1,0x164078);sign(0,19,561.4,42,6,'W E M B L E Y');
 for(let y of [48,55])box(0,y,565,310,1,19,white);
 for(let x=-150;x<150;x+=6)beam(V(x,48,556),V(x+6,55,556),.55,white);
 function arch(i,j){const a=Math.PI*i/96,b=Math.PI*j/2;return V(157.5*Math.cos(a),8+133*Math.sin(a)+3.5*Math.cos(b),635-54*Math.sin(a)+3.5*Math.sin(b))}
 for(let i=0;i<96;i++){for(let j=0;j<4;j++){beam(arch(i,j),arch(i+1,j),.95,white);beam(arch(i,j),arch(i+1,j+1),.51,white)}if(i%3===0)beam(arch(i,2),V(145*Math.cos(i*Math.PI/96),55,558),.22,white)}
 const mesh=new THREE.InstancedMesh(new THREE.BoxGeometry(),new THREE.MeshStandardMaterial(),blocks.length);blocks.forEach(([m,c],i)=>{mesh.setMatrixAt(i,m);mesh.setColorAt(i,c)});scene.add(mesh);return walls;
}
