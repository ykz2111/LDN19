import * as THREE from 'three';
import { canvasTexture, fitText } from './interiorKit.js';
import { terrainY } from './coords.js';

// Original in-world campaigns, dated for the 2019 streetscape. The same artwork
// is reused on several panels so the scene pays for only four canvas textures.
export const CAMPAIGNS = [
  {top:'NIGHT MARKET', main:'WEMBLEY', foot:'FOOD  •  MUSIC  •  FRIDAYS', bg:'#152a42', ink:'#f7d58c', accent:'#e06254'},
  {top:'LONDON IN MOTION', main:'TAKE THE LONG WAY', foot:'EXPLORE YOUR CITY ON FOOT', bg:'#e8d8c0', ink:'#142e42', accent:'#d2543d'},
  {top:'AUTUMN AT THE ARTS', main:'MAKE SPACE', foot:'OPEN STUDIOS  •  NOV 2019', bg:'#442e3d', ink:'#f5e9d8', accent:'#efad61'},
  {top:'CITY SOUNDS', main:'AFTER DARK', foot:'LIVE SESSIONS  •  THIS MONTH', bg:'#123d46', ink:'#fff1d2', accent:'#ef6c59'}
];

export function posterTextures() {
  return CAMPAIGNS.map((p, index) => canvasTexture(512, 768, (g,w,h) => {
    g.fillStyle=p.bg;g.fillRect(0,0,w,h);
    g.fillStyle=p.accent;
    if(index===0){
      for(let i=0;i<8;i++){g.beginPath();g.arc(256,350,28+i*26,0,Math.PI*2);g.strokeStyle=p.accent;g.lineWidth=i%2?8:3;g.stroke();}
    }else if(index===1){
      g.beginPath();g.moveTo(-30,530);g.bezierCurveTo(180,130,320,680,550,230);g.lineWidth=86;g.strokeStyle=p.accent;g.stroke();
    }else if(index===2){
      for(let i=0;i<7;i++){g.save();g.translate(256,345);g.rotate(i*Math.PI/7);g.fillRect(-18,-220,36,440);g.restore();}
    }else{
      for(let i=0;i<5;i++){g.beginPath();g.arc(260,420,48+i*55,Math.PI*1.05,Math.PI*1.95);g.lineWidth=15;g.strokeStyle=p.accent;g.stroke();}
    }
    g.fillStyle=p.bg;g.fillRect(20,20,w-40,135);g.fillRect(20,565,w-40,178);
    fitText(g,p.top,256,89,450,42,p.ink,800);
    fitText(g,p.main,256,625,454,57,p.ink,900);
    fitText(g,p.foot,256,699,450,25,p.ink,700);
    g.strokeStyle=p.ink;g.lineWidth=4;g.strokeRect(17,17,w-34,h-34);
  }));
}

export function buildStreetPosters(root) {
  const group=new THREE.Group();group.name='Street posters and advertising';
  const maps=posterTextures();
  const metal=new THREE.MeshStandardMaterial({color:0x303940,roughness:.48,metalness:.5});
  const glass=new THREE.MeshPhysicalMaterial({color:0xffffff,roughness:.14,metalness:0,transparent:true,opacity:.08,depthWrite:false});
  const frameGeo=new THREE.BoxGeometry(1.46,2.28,.14);
  const artGeo=new THREE.PlaneGeometry(1.31,2.12);
  const panel=(x,s,yaw,index,ground=terrainY(x,s))=>{
    const stand=new THREE.Group();stand.position.set(x,ground,-s);stand.rotation.y=yaw;
    const frame=new THREE.Mesh(frameGeo,metal);frame.position.y=1.54;stand.add(frame);
    for(const side of [-1,1]){
      const art=new THREE.Mesh(artGeo,new THREE.MeshBasicMaterial({map:maps[index%maps.length],side:THREE.FrontSide}));
      art.position.set(0,1.54,side*.078);art.rotation.y=side<0?Math.PI:0;stand.add(art);
      const glazing=new THREE.Mesh(artGeo,glass);glazing.position.set(0,1.54,side*.083);glazing.rotation.y=side<0?Math.PI:0;stand.add(glazing);
    }
    const post=new THREE.Mesh(new THREE.CylinderGeometry(.065,.08,.54,12),metal);post.position.y=.27;stand.add(post);
    group.add(stand);
  };
  // Pavement furniture: setbacks keep the 2.3 m panels off the carriageway.
  [[-21,63,0,0],[-20,180,0,1],[-20,245,0,2],[17,346,0,3],[91,491,0,0],[205,560,0,1],
   [-41,2549,0,2],[-15,2549,0,3],[-45,2589,Math.PI,0],[18,2589,Math.PI,1],[94,2455,Math.PI/2,2]]
    .forEach(([x,s,yaw,index])=>panel(x,s,yaw,index,s>2300?0:terrainY(x,s)));
  root.add(group);
  return group;
}
