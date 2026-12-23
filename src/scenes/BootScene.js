import {Scene} from '../scene.js';
import {addText,addButton,clearHUD} from '../hud.js';
import {registerIcons} from '../icons.js';
import {Tube} from '../tube.js';
import {build} from '../way.js';
import {streetAt} from '../streets.js';
import {residenceAt,blocked} from '../residences.js';
const time=t=>`${String(Math.floor(t/60)).padStart(2,'0')}:${(t%60).toFixed(1).padStart(4,'0')}`;
export class BootScene extends Scene {
 create(){
  const world=build(this.root,this.game.renderer);
  this.walls=world.walls.slice();this.furniture=world.furniture;this.surfaces=world.surfaces;
  this.game.camera.far=3200;
  registerIcons(['rotate-ccw','footprints','arrow-up']);
  const touch=matchMedia('(any-pointer: coarse)').matches;
  this.bar=addText('');this.bar.className='route';this.bar.innerHTML='<small>WEMBLEY PARK</small><strong>Olympic Way</strong><b></b><section><i></i><span></span></section>';
  this.tip=addText(touch?'Use the stick to walk · Drag to look':'WASD to walk · Drag to look');this.tip.className='tip';
  this.result=addText('');this.result.className='result';
  this.buttons=['rotate-ccw','footprints'].map((icon,i)=>addButton({icon,label:i?'Explore freely':'Replay',onPress:()=>this.choose(i),style:{position:'absolute',top:'55%',left:`calc(50% + ${i?27:-91}px)`,backgroundColor:i?'#315373':'#dc214f'}}));
  this.keys=new Set();this.ctrl=new AbortController();const on=(el,n,f)=>el.addEventListener(n,f,{signal:this.ctrl.signal});
  on(window,'keydown',e=>{if(!/^(Key[WASDRE]|Arrow\w+|Enter|Space)$/.test(e.code))return;e.preventDefault();if(this.done&&!e.repeat)this.choose(e.code==='KeyE'?1:0);else this.keys.add(e.code)});
  on(window,'keyup',e=>this.keys.delete(e.code));on(window,'blur',()=>this.release());
  const canvas=this.game.renderer.domElement;
  on(canvas,'pointerdown',e=>{if(this.look!=null||this.done)return;canvas.setPointerCapture(e.pointerId);this.look=e.pointerId;this.lx=e.clientX;this.ly=e.clientY});
  on(canvas,'pointermove',e=>{if(e.pointerId!==this.look)return;this.yaw+=(e.clientX-this.lx)*.006;this.pitch=Math.max(-1.35,Math.min(1.35,this.pitch-(e.clientY-this.ly)*.005));this.lx=e.clientX;this.ly=e.clientY});
  on(canvas,'lostpointercapture',()=>this.look=null);
  if(touch){const pad=this.pad=addText('');pad.className='pad';pad.innerHTML='<div></div>';
   const move=e=>{if(this.id!==e.pointerId)return;let r=pad.getBoundingClientRect(),a=e.clientX-r.left-60,b=r.top+60-e.clientY,l=Math.max(40,Math.hypot(a,b));this.ax=a/l;this.az=b/l;pad.firstChild.style.transform=`translate(${40*this.ax}px,${-40*this.az}px)`};
   on(pad,'pointerdown',e=>{if(this.id!=null)return;this.id=e.pointerId;pad.setPointerCapture(this.id);move(e)});on(pad,'pointermove',move);on(pad,'lostpointercapture',()=>this.center());
  }
  this.best=Infinity;this.choose(0);this.tube=new Tube(this,on);
 }
 center(){this.ax=this.az=0;this.id=null;if(this.pad)this.pad.firstChild.style.transform='none'}
 release(){this.center();this.keys.clear();this.look=null}
 choose(free){this.release();this.done=false;this.free=free;this.result.hidden=true;this.buttons.forEach(b=>b.hidden=true);if(this.pad)this.pad.hidden=false;this.tip.hidden=!!free;
  if(!free){this.x=this.s=this.y=this.v=this.yaw=this.t=this.cp=0;this.pitch=.055}
 }
 resize(w,h){let c=this.game.camera;c.fov=w<h?74:61;c.updateProjectionMatrix()}
 allowed(x,s){
  const main=s>=-2&&s<=548.4&&x>=-19.5&&x<=149&&(s>=489||Math.abs(x)<=10.4)&&(x<=19.5||s>=524)&&(x<=35.5||Math.abs(s-536)<=6.35);
  if(!main&&(!streetAt(x,s)||blocked(x,s)))return false;
  return !this.walls.some(([a,b,c,d])=>x>a&&x<b&&s>c&&s<d)
 }
 update(dt){if(this.done)return;
  const key=(a,b)=>+(this.keys.has(a)||this.keys.has(b));let a=this.ax+key('KeyD','ArrowRight')-key('KeyA','ArrowLeft'),b=this.az+key('KeyW','ArrowUp')-key('KeyS','ArrowDown');
  if(this.tube.update(dt,a,b))return;
  let l=Math.hypot(a,b),speed=5*dt/Math.max(1,l),u=Math.sin(this.yaw),v=Math.cos(this.yaw);
  if(!this.free&&(l||this.t))this.t+=dt;
  let nx=this.x+(a*v+b*u)*speed;if(this.allowed(nx,this.s))this.x=nx;
  let ns=this.s+(b*v-a*u)*speed;if(this.allowed(this.x,ns))this.s=ns;
  const {x,s}=this,q=Math.max(0,s-495),steps=Math.floor(q/7)*12+Math.min(12,1+Math.floor(q%7/.4));
  const spanish=x>=36&&x<=129.5&&Math.abs(s-536)<=6.35;
  const ground=spanish?Math.max(0,8-Math.floor((x-36)/1.6)*8/58):s>=495&&x<36?Math.min(8,steps/6):0;
  this.v-=18*dt;this.y+=this.v*dt;if(this.y<=ground){this.y=ground;this.v=0}
  let cam=this.game.camera;cam.position.set(x,this.y+1.68,-s);cam.rotation.set(this.pitch,-this.yaw,0,'YXZ');
  this.furniture.update(cam);
  if(!this.free){if(!this.cp&&Math.abs(x)<=10.4&&s>=230&&s<240)this.cp=1;if(this.cp===1&&Math.abs(x)<20&&s>=532)this.cp=2;
   if(this.cp===2&&spanish&&x>=129){this.cp=3;this.done=true;this.release();this.best=Math.min(this.best,this.t);this.result.hidden=false;this.result.innerHTML=`<small>3 / 3 · SPANISH STEPS</small><h2>Walk complete</h2>${time(this.t)} · Best ${time(this.best)}<p>Replay (R)　　　　 Explore (E)</p>`;this.buttons.forEach(b=>b.hidden=false);if(this.pad)this.pad.hidden=true}
  }
  this.tip.hidden=this.free||this.t>4;
  const bar=this.bar;bar.querySelector('b').textContent=this.free?'Free walk':time(this.t);
  const street=Math.abs(x)>10.4&&!spanish?streetAt(x,s):'';
  const hall=street?residenceAt(x,s):'';
  bar.querySelector('small').textContent=hall?street.toUpperCase():street?'WEMBLEY PARK':spanish?'SPANISH STEPS':s>494?'STADIUM':'WEMBLEY PARK';
  const location=hall||street||(spanish?'Spanish Steps':s>494?'Olympic Steps':'Olympic Way');
  const title=bar.querySelector('strong');title.textContent=location;
  title.style.fontSize=location.length>15?'clamp(14px,4.7vw,20px)':'';
  let section=bar.querySelector('section');section.hidden=!!this.free||this.done||!!street;
  let turn=this.cp===2&&s>=530&&s<=542,dx=turn?129-x:0,ds=this.cp===0?230-s:this.cp===1?532-s:turn?0:536-s;
  section.firstChild.style.transform=`rotate(${Math.atan2(dx,ds)-this.yaw}rad)`;
  section.lastChild.textContent=`${this.cp+1}/3   ${['Fulton Road','Olympic Steps','Spanish Steps'][this.cp]} · ${Math.ceil(Math.hypot(dx,ds))} m`;
 }
 dispose(){this.ctrl.abort();clearHUD();if(this.surfaces)this.surfaces.dispose()}
}
