import * as THREE from 'three';
import {addButton,addText,text} from './hud.js';
import {registerIcons} from './icons.js';
import {WORLD_EXCHANGES} from './npcChatter.js';

const exchangeById=new Map(WORLD_EXCHANGES.map(exchange=>[exchange.id,exchange]));
const episode=(id,visual)=>exchangeById.get(id).lines.map(line=>({...line,visual}));

export const TELEVISION_CHANNELS=[
 {id:'travel',title:'Wembley Park Weather & Travel',visual:'weather',clips:[
  {speaker:'Alice',text:'Wembley Park Travel Radio. Roads are moving steadily on Olympic Way, with a little drizzle due later.',clip:'assets/audio/radio/travel/dj-01.mp3',visual:'weather'},
  {speaker:'Daniel',text:"You're on Wembley Park Travel Radio. Check your platform, mind the gap, and have a good journey.",clip:'assets/audio/radio/travel/dj-02.mp3',visual:'weather'}
 ]},
 {id:'wembley',title:'Wembley Event Desk',visual:'event',clips:[
  ...episode('olympic-arena','event'),...episode('stadium','event')
 ]},
 {id:'london-life',title:'Everyday London',visual:'river',clips:[
  ...episode('thames-walk','river'),...episode('market','market'),...episode('regents-park','park')
 ]}
];

const rect=(g,color,x,y,w,h)=>{g.fillStyle=color;g.fillRect(x,y,w,h);};
function skyline(g,time,night){
 const ground=night?'#1e3042':'#566d70';
 for(let i=0;i<19;i++){
  const x=i*36-4,h=34+(i*47%76),y=240-h;
  rect(g,ground,x,y,31,h);
  if(night)for(let row=0;row<4;row++)for(let col=0;col<2;col++)
   if((i+row+col)%3!==0)rect(g,'#f3c979',x+6+col*12,y+8+row*13,5,5);
 }
 rect(g,'#263d48',0,240,640,12);
 if(time>0){
  g.fillStyle=night?'#f1dfae':'#f8e1aa';
  g.beginPath();g.arc(520,104,night?20:27,0,Math.PI*2);g.fill();
 }
}
function weatherMarks(g,time,weather){
 if(weather?.wet){
  g.strokeStyle='#d8edfa99';g.lineWidth=2;
  for(let i=0;i<45;i++){
   const x=(i*83+time*115)%660-10,y=(i*47+time*165)%280;
   g.beginPath();g.moveTo(x,y);g.lineTo(x-5,y+14);g.stroke();
  }
 }else if(weather?.snow){
  g.fillStyle='#f5fbffcc';
  for(let i=0;i<36;i++){
   const x=(i*97+time*22)%660-10,y=(i*61+time*37)%285;
   g.beginPath();g.arc(x,y,1.5+i%3*.55,0,Math.PI*2);g.fill();
  }
 }else if(weather?.fog){
  rect(g,'#dce4e3aa',0,180,640,95);
 }
}
function weatherScene(g,time,context){
 const weather=context.weather||{};
 const sky=context.evening?'#182c49':weather.snow?'#adbdca':weather.wet?'#77899a':'#77b2cd';
 rect(g,sky,0,0,640,290);skyline(g,time,!!context.evening);
 rect(g,'#236a7b',0,252,640,54);
 for(let i=0;i<12;i++)rect(g,'#8ab8bb44',i*58,261+(i%3)*9,42,2);
 weatherMarks(g,time,weather);
 rect(g,'#102537',18,73,216,54);
 g.fillStyle='#fff';g.font='800 13px system-ui';g.fillText('WEMBLEY PARK · CONDITIONS',30,95);
 g.font='700 23px system-ui';g.fillText(weather.label||'Clear',30,119);
}
function eventScene(g,time,context){
 const night=context.evening;
 rect(g,night?'#121d38':'#55768e',0,0,640,306);
 skyline(g,time,night);
 rect(g,night?'#6a2438':'#8c3947',0,194,640,72);
 rect(g,'#d9d0c3',30,226,580,61);
 rect(g,'#a3988f',30,226,580,9);
 for(let row=0;row<3;row++)for(let i=0;i<28;i++){
  const color=['#e5c9a2','#425a74','#b94656','#d8e0dd'][(i+row*3)%4];
  rect(g,color,40+i*20,241+row*14,8,7);
 }
 g.strokeStyle='#efe7d5';g.lineWidth=10;g.beginPath();g.moveTo(130,229);g.quadraticCurveTo(319,3,510,229);g.stroke();
 g.strokeStyle='#e9d9c3';g.lineWidth=2;g.beginPath();g.moveTo(320,57);g.lineTo(320,230);g.stroke();
 for(let i=0;i<8;i++){
  const x=72+i*72;rect(night?'#ffd78a':'#f5e2b4',x,208,3,27);
 }
 weatherMarks(g,time,context.weather);
}
function riverScene(g,time,context){
 const night=context.evening;
 rect(g,night?'#182b45':'#8dc4d6',0,0,640,258);skyline(g,time,night);
 rect(g,'#317b8a',0,248,640,58);
 g.fillStyle='#d8c8a9';g.lineWidth=9;g.beginPath();g.moveTo(22,250);g.quadraticCurveTo(320,147,618,250);g.stroke();
 g.strokeStyle='#76685c';g.lineWidth=3;g.beginPath();g.moveTo(22,250);g.quadraticCurveTo(320,147,618,250);g.stroke();
 const x=(time*40+90)%760-100;
 rect(g,'#f4ead3',x,264,105,14);rect(g,'#d7473d',x-8,278,121,9);
 for(let i=0;i<9;i++)rect(g,'#c1e0df55',i*75,286+(i%2)*7,48,2);
 weatherMarks(g,time,context.weather);
}
function marketScene(g,time,context){
 rect(g,context.evening?'#22243a':'#b9cbd0',0,0,640,306);
 rect(g,'#56666a',0,94,640,212);
 for(let i=0;i<7;i++){
  const x=22+i*88;
  rect(g,'#ded6c5',x,165,74,112);
  rect(g,i%2?'#bf4e43':'#d58c36',x-3,146,80,25);
  rect(g,'#554b44',x+6,186,61,5);
  for(let j=0;j<4;j++){
   g.fillStyle=['#d94f3f','#e2af49','#6d9c62','#bb6954'][(i+j)%4];
   g.beginPath();g.arc(x+13+j*14,214+(j%2)*6,5,0,Math.PI*2);g.fill();
  }
 }
 weatherMarks(g,time,context.weather);
}
function parkScene(g,time,context){
 rect(g,context.evening?'#263347':'#9ec3c0',0,0,640,306);
 rect(g,'#83aa78',0,152,640,154);
 for(let i=0;i<10;i++){
  const x=i*72+20,y=145+(i%3)*11;
  g.fillStyle=i%2?'#355d49':'#426d4e';g.beginPath();g.arc(x,y,24+(i%3)*4,0,Math.PI*2);g.fill();
  rect(g,'#685744',x-4,y+16,8,47);
 }
 rect(g,'#4b91a0',0,254,640,52);
 weatherMarks(g,time,context.weather);
}
function paint(map,show,clip,time,context,currentTime,duration){
 const canvas=map?.image,g=canvas?.getContext?.('2d');
 if(!g||!canvas.width||!canvas.height)return;
 g.save();g.setTransform(canvas.width/640,0,0,canvas.height/360,0,0);
 const scene=clip?.visual||show.visual;
 if(scene==='weather')weatherScene(g,time,context);
 else if(scene==='event')eventScene(g,time,context);
 else if(scene==='market')marketScene(g,time,context);
 else if(scene==='park')parkScene(g,time,context);
 else riverScene(g,time,context);
 rect(g,'#0d192beF',0,0,640,48);rect(g,'#0d192beF',0,306,640,54);
 g.fillStyle='#fff';g.textAlign='left';g.font='800 18px system-ui';g.fillText(show.title.toUpperCase(),20,31,450);
 g.textAlign='right';g.fillStyle='#f2ca78';g.font='700 11px system-ui';g.fillText(context.evening?'EVENING EDITION':'DAY EDITION',619,30);
 g.textAlign='left';g.fillStyle='#e9eef0';g.font='700 11px system-ui';g.fillText(clip?clip.speaker.toUpperCase():'LOCAL PROGRAMME',20,337);
 const ratio=duration>0?Math.max(0,Math.min(1,currentTime/duration)):0;
 rect(g,'#e3b75f',0,299,640*ratio,5);
 g.restore();map.needsUpdate=true;
}

export function television(camera,signal){
 registerIcons(['play','pause','chevron-left','chevron-right']);
 const p=new THREE.Vector3(),normal=new THREE.Vector3(),delta=new THREE.Vector3();
 const audio=new Audio();audio.preload='none';audio.volume=.62;
 let group,screens=[],active=null,playing=false,channel=0,lineIndex=-1,finished=false,lastFrame=-1,lastContext='';
 const caption=addText('',{bottom:'calc(108px + env(safe-area-inset-bottom))',left:'50%',transform:'translateX(-50%)',maxWidth:'min(88vw,640px)'});
 caption.classList.add('tv-caption');caption.setAttribute('role','status');caption.setAttribute('aria-live','polite');caption.hidden=true;
 const button=(icon,label,left,onPress)=>addButton({icon,label,className:'hud-button tv-control',onPress,style:{bottom:'calc(28px + env(safe-area-inset-bottom))',left,width:'52px',height:'52px'},});
 const previous=button('chevron-left','Previous television channel [','calc(50% - 94px)',()=>changeChannel(-1));
 const toggle=button('play','Play television','calc(50% - 26px)',()=>setPlaying(!playing));
 const next=button('chevron-right','Next television channel ]','calc(50% + 42px)',()=>changeChannel(1));
 previous.hidden=toggle.hidden=next.hidden=true;
 const currentShow=()=>TELEVISION_CHANNELS[channel];
 const currentClip=()=>currentShow().clips[lineIndex]||null;
 function syncControls(){
  toggle.style.backgroundImage=`var(--icon-${playing?'pause':'play'})`;
  const label=playing?'Pause television':'Play television';
  toggle.setAttribute('aria-label',label);toggle.title=label;
 }
 function syncCaption(){
  const clip=currentClip();
  caption.hidden=!active||!clip;
  if(clip)text(caption,`${clip.speaker} · ${clip.text}`);
 }
 let playRequest=0;
 function startAudio(){
  const request=++playRequest;
  playing=true;syncControls();syncCaption();
  const result=audio.play();
  result?.catch?.(()=>{
   if(request!==playRequest||!playing)return;
   playing=false;syncControls();
  });
 }
 function selectLine(index,autoPlay){
  const clip=currentShow().clips[index];
  if(!clip)return;
  audio.pause();lineIndex=index;finished=false;lastFrame=-1;
  audio.src=clip.clip;audio.currentTime=0;audio.load();
  syncCaption();
  if(autoPlay)startAudio();else{playing=false;syncControls();}
 }
 function setPlaying(value){
  if(value){
   if(!active)return;
   if(finished||lineIndex<0)selectLine(0,false);
   startAudio();
  }else{
   playing=false;audio.pause();syncControls();syncCaption();
  }
 }
 function changeChannel(step){
  channel=(channel+step+TELEVISION_CHANNELS.length)%TELEVISION_CHANNELS.length;
  lineIndex=-1;finished=false;lastFrame=-1;lastContext='';
  if(active)selectLine(0,true);
 }
 audio.addEventListener('ended',()=>{
  if(!playing)return;
  if(lineIndex+1<currentShow().clips.length)selectLine(lineIndex+1,true);
  else{playing=false;finished=true;syncControls();syncCaption();}
 });
 const onKeyDown=event=>{
  if(event.defaultPrevented||!active||event.repeat||event.metaKey||event.ctrlKey)return;
  if(event.target?.closest?.('button')&&(event.code==='Space'||event.code==='Enter'))return;
  if(event.code==='BracketLeft')changeChannel(-1);
  else if(event.code==='BracketRight')changeChannel(1);
  else if(event.code==='Space'||event.code==='KeyP')setPlaying(!playing);
  else return;
  event.preventDefault();
 };
 const onVisibility=()=>{if(document.hidden)setPlaying(false);};
 window.addEventListener('keydown',onKeyDown,{signal});
 document.addEventListener('visibilitychange',onVisibility,{signal});
 const cleanup=()=>{
  setPlaying(false);audio.removeAttribute('src');audio.load();
  previous.remove();toggle.remove();next.remove();caption.remove();
 };
 signal.addEventListener('abort',cleanup,{once:true});
 return (dt,room,blocked,context={})=>{
  if(group!==room){group=room;screens=[];group?.traverse(o=>{if(o.material?.map?.userData?.television)screens.push(o);});}
  let found=null,best=36;
  if(!blocked)for(const mesh of screens){
   mesh.getWorldPosition(p);delta.subVectors(camera.position,p);
   const d=delta.lengthSq();if(d>=best||mesh.getWorldDirection(normal).dot(delta)<=0)continue;
   p.project(camera);if(Math.abs(p.x)<1&&Math.abs(p.y)<1&&Math.abs(p.z)<1){found=mesh;best=d;}
  }
  if(active!==found){
   active=found;lastFrame=-1;lastContext='';
   previous.hidden=toggle.hidden=next.hidden=!active;
   if(!active)setPlaying(false);else syncCaption();
  }
  if(!active){caption.hidden=true;return false;}
  syncCaption();
  const frame=Math.floor(Math.max(0,audio.currentTime||0)*8);
  const contextKey=`${context.weather?.label||''}|${context.weather?.wet?1:0}|${context.weather?.snow?1:0}|${context.evening?1:0}`;
  if(frame!==lastFrame||contextKey!==lastContext){
   lastFrame=frame;lastContext=contextKey;
   paint(active.material.map,currentShow(),currentClip(),frame/8,context,audio.currentTime||0,Number.isFinite(audio.duration)?audio.duration:0);
  }
  return true;
 };
}
