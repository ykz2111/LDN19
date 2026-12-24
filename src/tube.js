import * as THREE from 'three';
const T=THREE;
import {addText,addButton} from './hud.js';
import {registerIcons} from './icons.js';
// TfL StopPoint 940GZZLUWYP. Compressed track distances; platform 4/5 island.
const names=['Wembley Park','Neasden','Dollis Hill','Willesden Green','Kilburn','West Hampstead','Finchley Road'];
const clamp=T.MathUtils.clamp;
function railway(root){
 const world=new T.Group(),car=new T.Group(),doors=[],rows=[];
 root.add(world);world.add(car);world.visible=false;
 const navy=0x142c59,red=0xe42137,white=0xf5f6ef;
 function box(x,y,z,w,h,d,c){rows.push([new T.Matrix4().makeScale(w,h,d).setPosition(x,y,z),c])}
 function flush(parent){const m=new T.InstancedMesh(new T.BoxGeometry(),new T.MeshStandardMaterial(),rows.length);rows.forEach(([a,c],i)=>{m.setMatrixAt(i,a);m.setColorAt(i,new T.Color(c))});parent.add(m);rows.length=0}
 function board(parent,x,y,z,text,side){const c=document.createElement('canvas');c.width=512;c.height=100;const g=c.getContext('2d');g.fillStyle='#102855';g.fillRect(0,0,512,100);g.fillStyle='white';g.font='bold 54px Arial';g.textAlign='center';g.fillText(text,256,69,485);const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;const m=new T.Mesh(new T.PlaneGeometry(3,.59),new T.MeshBasicMaterial({map}));m.rotation.y=side*Math.PI/2;m.position.set(x,y,z);parent.add(m)}
 box(0,-1.2,-420,180,.3,1300,0x646360);
 for(let x of [-18,-14,-4,4,14,18])for(let a of [-.72,.72])box(x+a,-.91,-420,.1,.18,1300,0xacaeb0);
 for(let k of [-1,1]){
  for(let z=150;z>-1030;z-=10){let h=5+Math.abs(z*7%13);box(k*29,h/2-1,z,10,h,9.7,z%30?0xb27558:0xc9baa1);for(let y=2;y<h-1;y+=3)for(let j of [-3,0,3])box(k*23.9,y,z+j,.2,1.6,1.7,0x405265);box(k*21,1,z,.23,4,.23,navy)}
  box(k*5.7,.008,0,.01,.01,.01,white);
 }
 names.forEach((name,i)=>{
  const z=-i*140;
  for(const x of (i===0?[-9,0,9]:[0])){
   box(x,-.52,z,5.1,1,86,0xaaa9a5);box(x,3.8,z,5.6,.24,66,0x49556b);
   for(let j=-30;j<=30;j+=10){box(x,1.85,z+j,.2,3.7,.25,navy);for(let k of [-1,1])board(world,x+k*.14,2,z+j,name.toUpperCase(),k)}
   for(let k of [-1,1]){box(x+k*2.2,0,z,.1,.02,86,0xffcf21);box(x+k*2.54,3.6,z,.1,.21,66,red)}
  }
  box(0,5,z-22,44,2.4,6,0xbcc4cc);box(0,5,z-18.95,44,1,.1,navy);
 });
 flush(world);
 box(0,-.16,0,2.8,.32,29,navy);box(0,2.38,0,2.8,.2,29,white);
 for(let k of [-1,1]){
  box(0,1.16,k*14.45,2.8,2.32,.1,red);box(k*.65,2.26,0,.23,.05,29,0xffffee);
  for(let j=-12;j<=12;j+=6){
   box(k*1.35,.42,j,.1,.84,4.4,white);box(k*1.35,2.09,j,.1,.4,6,white);
   for(let n of [-2,0,2])box(k*1.35,1.36,j+n,.12,1.06,.22,navy);
   box(k*1.07,.43,j,.52,.15,3.8,navy);box(k*1.25,.74,j,.13,.6,3.8,0x345297);
   for(let n of [-1.9,1.9])box(k*.8,1.14,j+n,.05,2.28,.05,0xffbc28);
   if(j<12)for(let n of [-1,1]){
    if(rows.length)flush(car);
    box(0,.44,0,.08,.88,.79,red);box(0,1.82,0,.08,.16,.79,red);for(let e of [-1,1])box(0,1.31,e*.35,.08,.88,.09,red);
    const door=new T.Group();flush(door);car.add(door);doors.push({door,k,n,z:j+3});
   }
  }
 }
 flush(car);return {world,car,doors};
}
export class Tube{
 constructor(p,on){this.p=p;this.street=p.root.children.filter(o=>!o.isLight&&!o.material?.fog===false && o.geometry?.type!=='SphereGeometry');this.mode='street';
 registerIcons(['train-front','arrow-left-right','log-out']);
 this.info=addText('',{top:'calc(env(safe-area-inset-top) + 18px)',left:'50%',transform:'translateX(-50%)',background:'#0b2041ee',color:'white',padding:'12px 20px',borderRadius:'16px',whiteSpace:'pre',textAlign:'center',pointerEvents:'none'});
 this.actions=['train-front','arrow-left-right','log-out'].map((icon,i)=>addButton({icon,label:['Enter station or board','Change platform','Exit'][i],onPress:()=>this.act(i),style:{position:'absolute',right:'20px',bottom:`calc(env(safe-area-inset-bottom) + ${30+i*68}px)`,width:'56px',height:'56px',backgroundColor:['#ce1743','#253c67','#213551'][i]}}));
 on(window,'keydown',e=>{let i=['KeyT','KeyC','KeyX'].indexOf(e.code);if(i>=0&&!e.repeat)this.act(i)});this.show();
 }
 show(){const m=this.mode,street=m==='street',platform=m==='platform',home=!this.stop;
 this.actions[0].hidden=!(street||platform||m==='arrived');this.actions[1].hidden=!platform;this.actions[2].hidden=!platform||!home;
 this.info.hidden=street;this.p.bar.hidden=!street;
 if(this.p.pad)this.p.pad.hidden=!street&&!platform;
 if(street)return;
 const dest=this.back?0:this.met?6:1;
 this.info.textContent=(this.met?'Metropolitan':'Jubilee')+' line · '+(m==='ride'?'Next: '+names[dest]:names[this.stop])+'\n'+(platform?`${home?'Platform '+(this.back?(this.met?2:3):(this.met?5:4)):this.back?'Northbound':'Southbound'} · ${home&&this.back||!home&&!this.back?'Change for return':names[dest]}\nT Board   C Change${home?'   X Exit':''}`:m==='arrived'?'T · Step onto platform':'Drag to look around');
 }
 exitToStreet(){const p=this.p;if(this.world)this.world.visible=false;this.street.forEach(o=>o.visible=true);this.mode='street';p.release();p.yaw=0;p.pitch=.055;this.show()}
 stand(){this.mode='platform';this.p.release();this.p.pitch=-.1;this.p.yaw=this.side*1.38;this.x=0;this.z=3;this.show()}
 get side(){return (this.met?1:-1)*(this.back?-1:1)}
 act(i){if(this.actions[i].hidden||this.p.done)return;const p=this.p;
 if(this.mode==='street'){
  if(!this.world)Object.assign(this,railway(p.root));this.street.forEach(o=>o.visible=false);this.world.visible=true;p.tip.hidden=true;this.met=this.back=false;this.stop=0;this.stand();return;
 }
 if(i===2){this.exitToStreet();return}
 if(i===1){if(!this.stop&&!this.back)this.met=!this.met;else this.back=!this.back;this.stand();return}
 if(this.mode==='platform'&&this.back!==!!this.stop){this.back=!!this.stop;this.stand();return}
 this.mode=this.mode==='arrived'?'leave':'board';this.elapsed=0;p.release();p.pitch=-.12;p.yaw=this.side*(this.mode==='leave'?-1.57:1.57);this.show();
 }
 update(dt,a,b){const p=this.p,m=this.mode;if(m==='street'){this.actions[0].hidden=p.done||p.s>7;return false}
 this.elapsed=(this.elapsed||0)+dt;const t=this.elapsed,k=this.side,c=p.game.camera;
 let z=-140*this.stop,x=k*4,local=3,open=1;
 if(m==='platform'){
 const speed=dt*3/Math.max(1,Math.hypot(a,b));this.x=clamp(this.x+speed*(a*Math.cos(p.yaw)+b*Math.sin(p.yaw)),-2,2);this.z=clamp(this.z+speed*(a*Math.sin(p.yaw)-b*Math.cos(p.yaw)),1,8);x=this.x;local=this.z;
 }else if(m==='board'){
 const f=Math.min(1,t);x=this.x*(1-f)+k*4*clamp(t-1,0,1);local=this.z*(1-f)+3*f;open=clamp(3-t,0,1);
 if(t>=3){this.mode='ride';this.elapsed=0;p.yaw=k*1.05;this.show()}
 }else if(m==='ride'){
 const end=this.back?0:this.met?6:1,f=Math.min(1,t/(this.met?32:12));z+=(-140*end-z)*(.5-.5*Math.cos(Math.PI*f));open=0;
 if(f===1){this.stop=end;this.mode='arrived';this.elapsed=0;p.yaw=-k*1.57;this.show()}
 }else if(m==='arrived')open=Math.min(1,t*1.6);
 else {x*=1-Math.min(1,t);if(t>=1)this.stand()}
 this.car.position.set(k*4,0,z);for(const d of this.doors)d.door.position.set(d.k*1.29,0,d.z+d.n*(.4+(d.k===-k?open*.83:0)));
 c.position.set(x,1.55,z+local);c.rotation.set(p.pitch,-p.yaw,0,'YXZ');return true;
 }
}
