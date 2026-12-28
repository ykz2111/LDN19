import * as THREE from 'three';
import { createCharacter } from './characters.js';
import { crowdBatches } from './crowdBatches.js';
import { DOORS, PITCH, carOffset } from './railPlan.js';

const colours=[0x243b53,0x96474a,0x5d6654,0x462d4b];
const sharedBox=new THREE.BoxGeometry(1,1,1);
function prop(parent,colour,x,y,z,w,h,d){
  const mesh=new THREE.Mesh(sharedBox,new THREE.MeshStandardMaterial({color:colour,roughness:.72}));
  mesh.scale.set(w,h,d);
  mesh.position.set(x,y,z);
  parent.add(mesh);
  return mesh;
}

// All poses and batches use the parent frame (train or island). Changing
// direction or station only moves that frame. No passenger owns door state.
export function passengerGroup(parent,stock=null) {
  const root=new THREE.Group(), riders=[];
  root.name=stock?'Carriage passengers':'Waiting passengers';
  parent.add(root);
  let seed=stock?1603:2019;
  const rng=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  function add(x,s,facing,seated=false,event=false) {
    const index=riders.length;
    const {group,parts,scale}=createCharacter(['employee','tourist','student','parent'][index%4],rng,{seated});
    group.position.set(x,seated?.54+.08*scale:.018,-s);
    group.rotation.y=facing;
    root.add(group);
    const kind=index%5;
    const {torso}=parts;
    // Props live in chest space so leaning, breathing and balance carry them.
    if(kind===1||kind===4) {
      prop(torso,0x15181e,.11,.21,.24,.082,.15,.014).rotation.x=.34;
      prop(torso,0x79a8c1,.11,.216,.233,.072,.126,.015).rotation.x=.34;
    } else if(kind===2) {
      for(const side of [-1,1]){
        const sheet=prop(torso,0xe3decd,side*.098,.18,.27,.206,.265,.009);
        sheet.rotation.set(.28,side*.24,0);
        for(let i=0;i<5;i++){
          const line=prop(torso,i?0x807e76:0x393e47,side*.098,.27-i*.042,.302-i*.012,.16,i?.009:.027,.012);
          line.rotation.copy(sheet.rotation);
        }
      }
    } else if(!seated&&kind===3) {
      prop(group,colours[index%4],.32,.27,.05,.22,.49,.32);
      for(const z of [-.045,.145]) prop(group,0xadb9c4,.32,.665,z,.014,.32,.014);
      prop(group,0x202530,.32,.824,.05,.028,.031,.24);
    }
    if(event){
      prop(torso,0xb61c2b,0,.49,.035,.31,.095,.258);
      prop(torso,0xf5ebdf,.092,.29,.145,.12,.33,.035);
    }
    riders.push({group,parts,kind,x,s,event,seated,phase:rng()*Math.PI*2});
  }
  if(stock){
    const {count,width}=stock.userData;
    for(let i=0;i<count;i++){
      const centre=carOffset(i,count);
      for(const side of [-1,1]) {
        add(side*(width/2-.37),centre+side*.94,-side*Math.PI/2,true);
        add(side*.58,centre+side*3.48,-side*Math.PI/2);
        add(side*(width/2-.37),centre-side*.47,-side*Math.PI/2,true,true);
      }
    }
  } else {
    for(let carriage=-1;carriage<=1;carriage++) for(const door of DOORS){
      const s=carriage*PITCH+door;
      add(1.29,s+.91,Math.PI*.49);
      add(1.32,s-.91,Math.PI*.53,false,true);
      add(.6,s-.74,Math.PI*.48,false,true);
    }
  }
  const draw=crowdBatches(root), viewer=new THREE.Vector3();
  return {root,update(camera,time,matchDay,lean,clearance){
    root.updateWorldMatrix(true,false);
    root.worldToLocal(viewer.copy(camera.position));
    for(const rider of riders) {
      const {parts:p,group:g,kind,s,phase,seated,event}=rider;
      const d=Math.hypot(viewer.x-g.position.x,viewer.z+s);
      g.visible=(!event||matchDay)&&d<32 && d>.47;
      if(!g.visible) continue;
      const beat=time+phase;
      if(!stock){
        const away=(s%5+5)%5>2.5?1:-1;
        g.position.z=-s-away*clearance*.27;
        p.leftLeg.rotation.x=.14*clearance*Math.sin(beat*6);
        p.rightLeg.rotation.x=-p.leftLeg.rotation.x;
      }
      const reading=kind===1||kind===2||kind===4;
      p.head.rotation.y=(reading?.06:.28)*Math.sin(beat*.68);
      p.head.rotation.x=(reading?.36:.02)+.03*Math.sin(beat);
      p.torso.rotation.z=.016*Math.cos(beat*.93)+lean*Math.sin(g.rotation.y)*(seated?.39:1);
      p.torso.rotation.x=-.028+.013*Math.sin(beat*2);
      for(const [arm,side] of [[p.leftArm,-1],[p.rightArm,1]]){
        const active=kind===2||(reading&&side===1);
        arm.rotation.x=active?-.34:seated?-.63:-.06;
        if(arm.elbow) arm.elbow.rotation.x=active?-1.38:seated?-.55:-.09;
      }
    }
    draw(viewer);
  }};
}
