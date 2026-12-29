import {forecasts} from '../weather.js';
import {SEASONS,DEFAULT_SEASON,resolveSeason} from '../seasons.js';
import {createSeasonalDecorations} from '../seasonalDecorations.js';
import {createSeasonalAudio} from '../seasonalAudio.js';
import {Scene} from '../scene.js';
import {addText,addButton,clearHUD,pulse} from '../hud.js';
import {haptic} from '../haptics.js';
import {registerIcons} from '../icons.js';
import {Tube} from '../tube.js';
import {Interiors,DOORS,TOURS} from '../interiors.js';
import {COURTYARD_PROFILES} from '../courtyards.js';
import {tourMenu} from '../tourMenu.js';
import {build} from '../way.js';
import {
 groundAt as surveyedGroundAt, inStadiumPodium, OLYMPIC_STEPS, SPANISH_STEPS,
 STATION_STEPS_END, STADIUM_CX, STADIUM_CS, STADIUM_RX, STADIUM_RS
} from '../coords.js';
import {streetAt} from '../streets.js';
import {residenceAt,blocked} from '../residences.js';
import {Bicycle} from '../bicycle.js';
import {ScooterFleet} from '../scooter.js';
import {LocalMap} from '../navigation.js';
import {TeleportMenu} from '../teleport.js';
import {marketWalk} from '../olympic2019.js';
import {BAKER,bakerStreetAt,bakerPlace,bakerBlocked} from '../bakerStreet.js';
import {sound, soundStop, soundUnlock, soundAttachListener, soundTick, soundPosition, soundAmbient, soundStopAmbient} from '../sounds.js';
import {radioLocation, radioPlayback, radioUnlock, radioTick, radioDispose} from '../radio.js';
import {WorldPopulation} from '../population.js';
import {clearCharacterCaches} from '../characters.js';
const time=t=>`${String(Math.floor(t/60)).padStart(2,'0')}:${(t%60).toFixed(1).padStart(4,'0')}`;
const BIKE_CORNERS=[[-1,-1],[1,-1],[-1,1],[1,1],[0,0]];
export class BootScene extends Scene {
 create(){
  const world=build(this.root,this.game.renderer);this.world=world;
  this.walls=world.walls.slice();this.furniture=world.furniture;this.surfaces=world.surfaces;
   
  this.game.camera.far=4200;
  soundAttachListener(this.game.camera);
   this.bicycle=new Bicycle(this.root,this.game.camera);
   // Shared e-scooters date from June 2021. They stay in the live world by decision;
   // the street, buildings and shops around them remain the early-November 2019 scene.
   this.scooters=new ScooterFleet(this.root,this.game.camera);
   this.population=new WorldPopulation(this.root,{canWalk:(x,s)=>this.allowed(x,s)});
   this.bicycleCanRide=(x,s,yaw)=>this.rideAllowed(x,s,yaw,.42,1.05);
    this.scooterCanRide=(x,s,yaw)=>this.rideAllowed(x,s,yaw,.25,.62);
   
  registerIcons(['rotate-ccw','footprints','arrow-up','door-open','log-out','zap','bike','bed-double','cooking-pot','moon','sun','message-circle',...forecasts.map(f=>f.icon),...SEASONS.map(season=>season.icon)]);
  const touch=matchMedia('(any-pointer: coarse)').matches;
  this.touch=touch;
  this.bar=addText('');this.bar.className='route';this.bar.innerHTML='<small>WEMBLEY PARK</small><strong>Olympic Way</strong><b></b><section><i></i><span></span></section>';
  this.tip=addText(touch?'Use the stick to walk · Drag to look':'WASD to walk · Shift to run · Drag to look');this.tip.className='tip';
  this.prompt=addText('');this.prompt.className='prompt';this.prompt.hidden=true;
  this.npcSpeech=addText('');this.npcSpeech.className='npc-speech';this.npcSpeech.hidden=true;this.npcSpeechTimer=0;
   this.scooterReadout=addText('');this.scooterReadout.className='scooter-speed';this.scooterReadout.innerHTML='<small>SHARED E-SCOOTER</small><strong>0</strong><span>km/h</span>';this.scooterReadout.hidden=true;
  this.result=addText('');this.result.className='result';
  this.buttons=['rotate-ccw','footprints'].map((icon,i)=>addButton({icon,label:i?'Explore freely':'Replay',className:'hud-button result-action',onPress:()=>this.choose(i),style:{position:'absolute',top:'55%',left:`calc(50% + ${i?27:-91}px)`,backgroundColor:i?'#315373':'#dc214f'}}));
  this.keys=new Set();this.walkA=0;this.walkB=0;this.ctrl=new AbortController();const on=(el,n,f)=>el.addEventListener(n,f,{signal:this.ctrl.signal});
  on(window,'pointerdown',radioUnlock);on(window,'click',radioUnlock);
  on(window,'keydown',e=>{
   soundUnlock();radioUnlock();
   if(this.sleeping){e.preventDefault();return}
   if(this.teleport?.isOpen){
    if(e.code==='KeyG'||e.code==='Escape'){e.preventDefault();if(!e.repeat)this.setTeleportOpen(false);return}
    if(e.code==='ArrowDown'||e.code==='ArrowRight'){e.preventDefault();if(!e.repeat)this.teleport.step(1);return}
    if(e.code==='ArrowUp'||e.code==='ArrowLeft'){e.preventDefault();if(!e.repeat)this.teleport.step(-1);return}
    if(e.code==='Enter'||e.code==='Space'){e.preventDefault();if(!e.repeat)this.teleport.confirm();return}
    return;
   }
   if(this.localMap?.isOpen){
    if(e.code==='KeyG'){e.preventDefault();if(!e.repeat)this.setTeleportOpen(true);return}
    if(e.code==='KeyM'||e.code==='Escape'){e.preventDefault();if(!e.repeat)this.setMapOpen(false);return}
    if(/^Digit[0-9]$/.test(e.code)){e.preventDefault();if(!e.repeat)this.localMap.selectIndex(e.code==='Digit0'?9:Number(e.code.slice(-1))-1);return}
    return;
   }
   if(e.code==='KeyG'){e.preventDefault();if(!e.repeat)this.setTeleportOpen(true);return}
   if(e.code==='KeyQ'&&this.interiors?.roomTours?.[1]){
    e.preventDefault();if(!e.repeat)this.enterAccommodationRoom(this.interiors.roomTours[1].id);return;
   }
   if((e.code==='Enter'||e.code==='Space')&&this.tourMenu?.contains(e.target)){
    e.preventDefault();if(!e.repeat)e.target.click();return;
   }
   if(e.code==='KeyM'){e.preventDefault();if(!e.repeat)this.setMapOpen(true);return}
   if(e.code==='KeyC'){e.preventDefault();if(!e.repeat)this.cycleWeather();return}
   if(e.code==='KeyX'){e.preventDefault();if(!e.repeat)this.cycleSeason();return}
   if(e.code==='KeyZ'){e.preventDefault();if(!e.repeat)this.sleep();return}
   if(e.code==='KeyN'){e.preventDefault();if(!e.repeat)this.toggleEvening();return}
   if(!/^(Key[WASDFREVB]|Arrow\w+|Enter|Space|ShiftLeft|ShiftRight)$/.test(e.code))return;e.preventDefault();
   if(e.code==='KeyF'){if(!e.repeat)this.interact();return}
   if(e.code==='KeyB'){if(!e.repeat&&!this.done)this.toggleBicycle();return}
   if(e.code==='KeyV'){if(!e.repeat&&!this.done)this.toggleScooter();return}
   if(e.code==='KeyE'&&!e.repeat&&this.interiors?.roomTour){this.enterAccommodationRoom();return}
   if(this.done&&!e.repeat)this.choose(e.code==='KeyE'?1:0);else this.keys.add(e.code)});
  on(window,'keyup',e=>this.keys.delete(e.code));on(window,'blur',()=>this.release());
   on(document,'visibilitychange',()=>{if(document.hidden)this.release()});
  const canvas=this.game.renderer.domElement;
  on(canvas,'pointerdown',e=>{soundUnlock();if(this.look!=null||this.done)return;canvas.setPointerCapture(e.pointerId);this.look=e.pointerId;this.lx=e.clientX;this.ly=e.clientY});
  on(canvas,'pointermove',e=>{if(e.pointerId!==this.look)return;this.yaw+=(e.clientX-this.lx)*.006;this.pitch=Math.max(-1.35,Math.min(1.35,this.pitch-(e.clientY-this.ly)*.005));this.lx=e.clientX;this.ly=e.clientY});
  on(canvas,'lostpointercapture',()=>this.look=null);
  if(touch){const pad=this.pad=addText('');pad.className='pad';pad.innerHTML='<div></div>';
   const move=e=>{if(this.id!==e.pointerId)return;let r=pad.getBoundingClientRect(),a=e.clientX-r.left-60,b=r.top+60-e.clientY,l=Math.max(40,Math.hypot(a,b));this.ax=a/l;this.az=b/l;pad.firstChild.style.transform=`translate(${40*this.ax}px,${-40*this.az}px)`};
   on(pad,'pointerdown',e=>{if(this.id!=null)return;this.id=e.pointerId;pad.setPointerCapture(this.id);move(e)});on(pad,'pointermove',move);on(pad,'lostpointercapture',()=>this.center());
   // Sprint under the thumb that steers, the door action where a thumb reaches
   // on the other side.
   this.sprintButton=addButton({icon:'zap',label:'Run',className:'hud-button sprint-toggle',onPress:()=>this.padSprint=true,onRelease:()=>this.padSprint=false,style:{position:'absolute',bottom:'calc(env(safe-area-inset-bottom) + 158px)',width:'60px',height:'60px',backgroundColor:'#0b20418c'}});
   this.doorButton=addButton({icon:'door-open',label:'Go through the door',className:'hud-button context-action',onPress:()=>this.interact(),style:{position:'absolute',left:'calc(50% + 4px)',bottom:'calc(env(safe-area-inset-bottom) + 26px)',width:'60px',height:'60px',backgroundColor:'#0b2041d9'}});
    this.bikeButton=addButton({icon:'bike',label:'Mount bicycle',onPress:()=>this.toggleBicycle(),style:{position:'absolute',right:'22px',bottom:'calc(env(safe-area-inset-bottom) + 98px)',backgroundColor:'#dc214f',boxShadow:'0 5px 16px #091d3970'}});
    this.bikeButton.hidden=true;
     this.scooterButton=addButton({icon:'zap',label:'Mount shared e-scooter',onPress:()=>this.toggleScooter(),style:{position:'absolute',right:'22px',bottom:'calc(env(safe-area-inset-bottom) + 98px)',backgroundColor:'#9acb2c',boxShadow:'0 5px 16px #091d3970'}});
     this.scooterButton.hidden=true;
   this.doorButton.hidden=true;
  }
  this.evening=false;
  this.timeButton=addButton({icon:'moon',label:'Switch to evening',className:'hud-button time-toggle',onPress:()=>this.toggleEvening()});
  this.weatherIndex=0;
   this.season=DEFAULT_SEASON;this.seasonCycleIndex=-1;
   this.seasonDecorations=createSeasonalDecorations(this.root);this.seasonDecorations.setSeason(this.season);
   this.seasonAudio=createSeasonalAudio(this.season);
   this.seasonButton=addButton({className:'hud-button season-toggle',label:'Change season',onPress:()=>this.cycleSeason()});
  this.weatherButton=addButton({className:'hud-button weather-toggle',label:'Change weather',onPress:()=>this.cycleWeather()});
  this.sleepButton=addButton({className:'hud-button sleep-toggle',icon:'bed-double',label:'Sleep',onPress:()=>this.sleep()});
  this.sleepButton.hidden=true;
  this.sleepButton.setAttribute('aria-keyshortcuts','Z');
  this.weatherButton.setAttribute('aria-keyshortcuts','C');
   this.seasonButton.setAttribute('aria-keyshortcuts','X');
  for(const button of [this.sleepButton,this.weatherButton,this.seasonButton])on(button,'click',e=>{
    if(e.detail)return;
    if(button===this.sleepButton)this.sleep();else if(button===this.weatherButton)this.cycleWeather();else this.cycleSeason();
   });
  this.weatherLabel();this.seasonLabel();
  this.restScreen=addText('');this.restScreen.className='rest-screen';this.restScreen.hidden=true;
  this.restScreen.setAttribute('role','status');
  this.best=Infinity;this.bob=0;this.choose(0);this._lastAmbient=null;
this.foot=0;this.tube=new Tube(this,on);this.tube.street.push(this.bicycle.rack,this.bicycle.bike,...this.scooters.items.map(item=>item.group));this.interiors=new Interiors(this.root,this.surfaces,this.tube);this.localMap=new LocalMap(this.bicycle,open=>this.setMapOpen(open));this.teleport=new TeleportMenu(this.teleportDestinations(),touch,open=>this.setTeleportOpen(open),(id,destination)=>this.teleportTo(id,destination));
 }
 center(){this.ax=this.az=0;this.id=null;if(this.pad)this.pad.firstChild.style.transform='none'}
 release(){this.center();this.keys.clear();this.walkA=this.walkB=0;this.look=null;this.padSprint=false}
  setMapOpen(open){if(!this.localMap||open===this.localMap.isOpen)return;if(open){this.release();haptic('tick')}this.localMap.setOpen(open)}
  setTeleportOpen(open){if(!this.teleport||open===this.teleport.isOpen)return;if(open){if(this.localMap?.isOpen)this.setMapOpen(false);this.release();haptic('tick')}this.teleport.setOpen(open)}
  teleportDestinations(){
   const door=id=>DOORS.find(item=>item.id===id);
   const list=[
    {id:'street-station',group:'STREET & LANDMARKS',kind:'Station',name:'Wembley Park station',type:'street',x:0,s:0,yaw:0},
    {id:'street-olympic',group:'STREET & LANDMARKS',kind:'Street',name:'Olympic Way',type:'street',x:0,s:230,yaw:0},
    {id:'street-stadium',group:'STREET & LANDMARKS',kind:'Landmark',name:'Wembley Stadium podium',type:'street',x:0,s:626,yaw:0},
    {id:'street-steps',group:'STREET & LANDMARKS',kind:'Landmark',name:'Spanish Steps',type:'street',x:58,s:604,yaw:-Math.PI/2},
    {id:'street-arena',group:'STREET & LANDMARKS',kind:'Landmark',name:'Arena Square & OVO Arena',type:'street',x:224,s:562,yaw:Math.PI/2},
    {id:'street-ldo',group:'STREET & LANDMARKS',kind:'Retail',name:'London Designer Outlet',type:'street',x:382.5,s:663,yaw:0},
    {id:'street-baker',group:'MARYLEBONE & BAKER STREET',kind:'Station',name:'Baker Street station & Chiltern Ct',type:'street',x:18,s:2544,yaw:Math.PI},
    {id:'street-westminster',group:'MARYLEBONE & BAKER STREET',kind:'Campus',name:'University of Westminster (35 Marylebone Rd)',type:'street',x:24,s:2592,yaw:0}
   ];
   for(const [id,profile] of Object.entries(COURTYARD_PROFILES)){
    const {label}=door(id);
    list.push({id:`${id}-reception`,group:'RESIDENCES & COURTYARDS',kind:'Reception',name:`${label} reception`,type:'reception',building:id,door:door(id)});
    list.push({id:`${id}-court`,group:'RESIDENCES & COURTYARDS',kind:'Courtyard',name:`${label} ${profile.space}`,type:'courtyard',building:id,court:id,door:door(id),turn:id==='felda'?-0.78:id==='raffles'?-.365:0});
   }
   for(const [building,tours] of Object.entries(TOURS)){
    for(const tour of tours){
     list.push({id:tour.id,group:'ROOM TOURS',kind:tour.studio?'Studio':tour.hotel?'Hotel':'En-suite',name:tour.name,type:'suite',building,door:door(building)});
    }
   }
   // Every other walkable interior is reachable in one step from the map-pin
   // directory as well as on foot: station ticket hall, market halls, hotel,
   // shops and the outlet row.
   const interiorKinds={station:'Station',westminster:'Campus',boxpark:'Food hall',market:'Market',novotel:'Hotel',butlers:'Shop',sainsburys:'Shop'};
   for(const id of Object.keys(interiorKinds)){
    const item=door(id);if(!item)continue;
    list.push({id:`${id}-interior`,group:'STATION, MARKETS & SHOPS',kind:interiorKinds[id]||'Interior',name:item.label,type:'interior',building:id,door:item});
   }
   for(const item of DOORS.filter(entry=>entry.outlet)){
    list.push({id:`${item.id}-interior`,group:'LONDON DESIGNER OUTLET · 2019',kind:item.address,name:item.label,type:'interior',building:item.id,door:item});
   }
   return list;
  }
  /// Teleport to a street point, a reception or one of the open courtyards. Any
  /// current mode (building, tour, ride, train or finished walk) is unwound first
  /// so the destination always starts from a clean walking state.
  teleportTo(id,destination=this.teleport?.destination(id)){
   if(!destination||this.sleeping)return false;
   sound('teleport');
   if(this.npcSpeech)this.npcSpeech.hidden=true;
   this.release();
   if(this.teleport?.isOpen)this.teleport.setOpen(false);
   if(this.localMap?.isOpen)this.setMapOpen(false);
   if(this.done){this.done=false;this.result.hidden=true;this.buttons.forEach(b=>b.hidden=true);if(this.pad)this.pad.hidden=false;this.tip.hidden=!!this.free}
   if(this.bicycle?.mounted)this.toggleBicycle();
   if(this.scooters?.mounted)this.toggleScooter();
   if(this.tube?.mode!=='street')this.tube.exitToStreet();
   if(this.interiors?.active)this.leaveBuilding();
   this.game.postfx?.reset();
   if(destination.type==='street'){
    this.x=destination.x;this.s=destination.s;this.y=this.groundAt(this.x,this.s);this.v=0;
    this.yaw=destination.yaw||0;this.pitch=0.02;this.bob=0;this.release();
    return true;
   }
   if(!destination.door)return false;
   this.x=destination.door.x;this.s=destination.door.s;this.y=0;this.v=0;this.yaw=0;this.pitch=0.02;
   soundPosition('doorOpen',destination.door.x,destination.door.s,0);
   this.enterBuilding(destination.building);
   if(this.interiors.streetPose)this.interiors.streetPose.yaw=Math.PI-this.interiors.rot;
   if(destination.type==='suite')return this.enterAccommodationRoom(destination.id);
   if(destination.type==='courtyard'){
    const I=this.interiors,spec=I.active.spec;
    I.x=spec.courtyard.portalX;I.s=spec.depth+1.15;
    this.yaw=-I.rot+(destination.turn||0);this.pitch=id==='raffles-court'?-.115:-.04;
    if(this.tourMenu)this.tourMenu.hidden=true;
   }
   this.release();
   return true;
  }
  /// Day and evening on the street and in the open residence courtyards. N or the
  /// moon button turns the sky over; enclosed interiors and the Underground keep
  /// their own lighting, so the switch is only live outdoors.
  toggleEvening(){if(this.tube?.mode!=='street')return false;if(this.interiors?.active&&!this.interiors.inCourtyard)return false;sound('evening');this.setEvening(!this.evening);return true}
  setEvening(on){
   this.evening=!!on;this.world?.setEvening(this.evening);
   if(this.timeButton){
    this.timeButton.style.backgroundImage=`var(--icon-${this.evening?'sun':'moon'})`;
    this.timeButton.setAttribute('aria-label',this.evening?'Switch to daytime':'Switch to evening');
   }
   this.syncNight();
  }
  weatherLabel(){
   const mode=forecasts[this.weatherIndex],button=this.weatherButton;
   button.textContent=mode.label;
   button.style.backgroundImage=`var(--icon-${mode.icon})`;
   button.title=`${mode.label} · C to change weather`;
   button.setAttribute('aria-label',button.title);
  }
  cycleWeather(){
   if(this.tube.mode!=='street'||(this.interiors.active&&!this.interiors.inCourtyard))return;
   this.weatherIndex=(this.weatherIndex+1)%forecasts.length;
   this.world.setWeather(forecasts[this.weatherIndex]);
   sound('weather');
   this.weatherLabel();this.seasonLabel();
   this.game.postfx?.reset();
  }
  seasonLabel(){
   const mode=SEASONS.find(entry=>entry.id===this.season)||SEASONS[1],button=this.seasonButton;
   if(!button)return;
   button.textContent=mode.label;
   button.style.backgroundImage=`var(--icon-${mode.icon})`;
   button.title=`${mode.label} · X to change season`;
   button.setAttribute('aria-label',button.title);
  }
  cycleSeason(){
   if(this.tube?.mode!=='street'||(this.interiors?.active&&!this.interiors.inCourtyard))return false;
   this.seasonCycleIndex=(this.seasonCycleIndex+1)%SEASONS.length;
   const requested=SEASONS[this.seasonCycleIndex].id;
   const id=resolveSeason(requested,this.seasonDecorations.available);
   const mode=SEASONS.find(entry=>entry.id===id)||SEASONS[1];
   this.season=id;
   this.seasonDecorations.setSeason(id);
   this.world.setSeason(id);
   const forecastIndex=forecasts.findIndex(entry=>entry.label===mode.forecast);
   if(forecastIndex>=0){this.weatherIndex=forecastIndex;this.world.setWeather(forecasts[forecastIndex]);this.weatherLabel();}
   this.seasonAudio.select(id);
   this.seasonLabel();
   this.game.postfx?.reset();
   return true;
  }
  sleep(){
   if(this.sleeping||!this.interiors.nearBed||this.teleport.isOpen||this.localMap.isOpen)return;
   sound('sleep');
   this.release();
   this.sleeping={elapsed:0,evening:!this.evening};
   this.restScreen.hidden=false;
   this.restScreen.style.opacity='0';
   this.restScreen.textContent=this.evening?'Sleeping until morning…':'Sleeping until evening…';
  }
  updateSleep(dt){
   const rest=this.sleeping;
   rest.elapsed+=dt;
   const t=rest.elapsed;
   this.restScreen.style.opacity=String(Math.max(0,Math.min(1,t*3,(1.8-t)*2)));
   if(t>=.65&&rest.evening!==this.evening){
    this.setEvening(rest.evening);
    this.restScreen.textContent=rest.evening?'Good evening':'Good morning';
    this.game.postfx?.reset();
   }
   if(t>=1.8){
    sound('wake');
    this.sleeping=null;
    this.restScreen.hidden=true;
    this.release();
   }
  }
  syncNight(){
   if(!this.world)return;
   const street=!this.interiors?.active&&this.tube?.mode==='street';
   const court=!!this.interiors?.inCourtyard&&this.tube?.mode==='street';
   // The instanced street lamps sit on the Wembley street layout, not at the
   // distant staged interior origins; the court gets the sky/moon lighting only.
   this.world.setNightVisible(this.evening&&street);
   if(this.timeButton)this.timeButton.hidden=!(street||court);
   this.weatherButton.hidden=!(street||court);
   this.seasonButton.hidden=!(street||court);
   this.sleepButton.hidden=!this.interiors?.nearBed;
   if(!this.sleepButton.hidden){
    const text=(this.touch?'':'Z · ')+(this.evening?'Sleep until morning':'Sleep until evening');
    this.sleepButton.textContent=text;
    this.sleepButton.setAttribute('aria-label',text);
   }
  }
  syncNavigation(){
   if(!this.localMap||!this.bar)return;
   this.localMap.update(this.x,this.s,this.yaw);
   const guide=this.localMap.guidance;if(!guide)return;
   const section=this.bar.querySelector('section'),title=this.bar.querySelector('strong');
   this.bar.querySelector('small').textContent='NAVIGATION';
   title.textContent=guide.name;title.style.fontSize=guide.name.length>15?'clamp(14px,4.7vw,20px)':'';
   this.bar.querySelector('b').textContent=`${Math.ceil(guide.distance)} m`;
   section.hidden=false;section.firstChild.style.transform=`rotate(${guide.arrowRotation}deg)`;
   section.lastChild.textContent='Local street route';
  }
 choose(free){this.release();this.done=false;this.free=free;this.result.hidden=true;this.buttons.forEach(b=>b.hidden=true);if(this.npcSpeech)this.npcSpeech.hidden=true;if(this.pad)this.pad.hidden=false;this.tip.hidden=!!free;
  if(this.interiors&&this.interiors.active)this.leaveBuilding();
  if(!free){this.x=0;this.s=0;this.y=5;this.v=this.yaw=this.t=this.cp=0;this.pitch=.055}
 }
 /// Pressing the action control: through a door, out of a room, or down to the
 /// platforms from the ticket hall.
 interact(){
   if(this.bicycle.mounted||this.scooters.mounted)return;
  if(this.done)return;
  if(this.interiors.active?.spec.suite){this.leaveAccommodationRoom();return}
   if(this.interiors.active){this.leaveBuilding();return}
  const door=this.interiors.nearDoor(this.x,this.s);
  if(door){soundPosition('doorOpen',door.x,door.s,0);this.enterBuilding(door.id);return;}
  const npc=this.population?.nearestAgent(this.x,this.s,2.4);
  if(npc)this.askPopulation(npc);
 }
  askPopulation(agent=this.population?.nearestAgent(this.x,this.s,2.4)){
   if(!agent||this.interiors?.active||this.bicycle.mounted||this.scooters.mounted)return false;
   const info=this.population.askDirections(agent,{x:this.x,s:this.s,yaw:this.yaw});
   if(!info)return false;
   soundPosition('click',agent.x,agent.s,1.5);
   if(this.npcSpeech){this.npcSpeech.hidden=false;this.npcSpeech.innerHTML=info.html;this.npcSpeechTimer=9;}
   this.prompt.hidden=true;
   return true;
  }
 toggleBicycle(){
   if(this.done||this.scooters.mounted)return false;
   this.release();
   if(this.bicycle.mounted){
    soundPosition('dismount',this.bicycle.x,this.bicycle.s,0);
    const ground=this.groundAt(this.bicycle.x,this.bicycle.s);
    const pose=this.bicycle.dismount(ground,(x,s)=>this.allowed(x,s));
    this.x=pose.x;this.s=pose.s;this.y=this.groundAt(this.x,this.s);this.v=0;this.yaw=pose.yaw;this.bob=0;this.pitch=.055;
    this.tip.textContent=this.touch?'Use the stick to walk · Drag to look':'WASD to walk · Shift to run · Drag to look';
    this.tip.hidden=this.free||this.t>4;
    return true;
   }
   if(this.interiors?.active||!this.bicycle.near(this.x,this.s))return false;
   soundPosition('mount',this.x,this.s,0);
   const pose=this.bicycle.mount();
   this.x=pose.x;this.s=pose.s;this.y=this.groundAt(this.x,this.s);this.v=0;this.yaw=pose.yaw;this.bob=0;this.pitch=.055;
   this.tip.textContent=this.touch?'Stick up pedal · back brake · left/right steer · release to coast':'W pedal · S brake · A/D steer · release to coast · B dismount';
   this.tip.hidden=false;
   return true;
  }
  enterAccommodationRoom(id=this.interiors?.roomTour){
   if(this.done||this.bicycle.mounted||this.scooters.mounted||this.localMap?.isOpen||!id||this.interiors?.inCourtyard)return false;
   const yaw=this.interiors.enterSuite(id);if(yaw==null)return false;
   this.lobbyView={yaw:this.yaw,pitch:this.pitch};
   if(this.tourMenu)this.tourMenu.hidden=true;
   this.yaw=yaw;this.pitch=this.interiors.active.spec.entry.pitch;this.bob=0;this.release();
   this.bar.classList.add('suite');this.tip.classList.add('suite');
   this.bar.classList.toggle('representative',!!this.interiors.active.spec.representative);
   this.resetView();
   this.prompt.hidden=true;this.tip.hidden=false;
   this.tip.textContent=this.touch?'Walk to the bed to sleep':'Walk to the bed to sleep · F returns to reception';
   this.setPrompt(true);return true;
  }
  leaveAccommodationRoom(){
   const yaw=this.interiors.leaveSuite();if(yaw==null)return false;
   this.bar.classList.remove('suite','representative');this.tip.classList.remove('suite');
   this.resetView();
   this.yaw=this.lobbyView?.yaw??yaw;this.pitch=this.lobbyView?.pitch??.02;this.lobbyView=null;
   this.bob=0;this.release();
   if(this.tourMenu)this.tourMenu.hidden=false;
   this.prompt.hidden=true;
   this.setPrompt(true);return true;
  }
  toggleScooter(){
   if(this.done||this.bicycle.mounted)return false;
   this.release();
   if(this.scooters.mounted){
    soundPosition('dismount',this.scooters.x,this.scooters.s,0);
    const pose=this.scooters.dismount(this.groundAt(this.scooters.x,this.scooters.s),(x,s)=>this.allowed(x,s));
    this.x=pose.x;this.s=pose.s;this.y=this.groundAt(this.x,this.s);this.v=0;this.yaw=pose.yaw;this.bob=0;this.pitch=0.055;
    this.tip.textContent=this.touch?'Use the stick to walk · Drag to look':'WASD to walk · Shift to run · Drag to look';
    this.tip.hidden=this.free||this.t>4;return true;
   }
   if(this.interiors?.active||!this.scooters.near(this.x,this.s))return false;
   soundPosition('mount',this.x,this.s,0);
   const pose=this.scooters.mount(this.x,this.s);if(!pose)return false;
   this.x=pose.x;this.s=pose.s;this.y=this.groundAt(this.x,this.s);this.v=0;this.yaw=pose.yaw;this.bob=0;this.pitch=0.055;
   this.tip.textContent=this.touch?'Stick up throttle · down brake · left/right steer · scooter button dismount':'W throttle · S brake · A/D steer · release to coast · V dismount';
   this.tip.hidden=false;return true;
  }
  enterBuilding(id){
   if(this.npcSpeech)this.npcSpeech.hidden=true;
   if(this.bikeButton)this.bikeButton.hidden=true;
   if(this.scooterButton)this.scooterButton.hidden=true;
  this.yaw=this.interiors.enter(id,this.x,this.s,this.yaw);
  const tours=this.interiors.roomTours;
  this.tourMenu=tours?.length?tourMenu(tours,this.touch,roomId=>this.enterAccommodationRoom(roomId)):null;
  this.pitch=this.interiors.active.spec.entryPitch??0.02;this.bob=0;this.release();
  this.resetView();
  this.tube.actions.forEach(a=>a.hidden=true);
  if(this.pad)this.pad.hidden=false;
  this.tip.hidden=true;
  this.prompt.hidden=true;
  this.setPrompt(true);
 }
 leaveBuilding(){
  this.tourMenu?.remove();this.tourMenu=null;this.lobbyView=null;
  const pose=this.interiors.leave();
  if(pose)soundPosition('doorClose',pose.x,pose.s,0);else sound('doorClose');
  this.tip.classList.remove('suite');
  this.resetView();
   if(this.scooterButton)this.scooterButton.hidden=true;
   if(this.scooterReadout)this.scooterReadout.hidden=true;
  if(pose){this.x=pose.x;this.s=pose.s;this.yaw=pose.yaw;this.v=0;this.y=this.groundAt(this.x,this.s)}
  this.setPrompt(false);
  this.bar.hidden=false;this.tip.hidden=!!this.free;
  this.bar.classList.remove('suite','representative');
  this.tip.textContent=this.touch?'Use the stick to walk · Drag to look':'WASD to walk · Shift to run · Drag to look';
  if(this.pad)this.pad.hidden=false;
  if(this.doorButton)this.doorButton.hidden=true;
  this.prompt.hidden=true;this.prompt.textContent='';
  this.tube.actions.forEach(a=>a.hidden=true);
  this.tube.update(0,0,0);
 }
 /// The stairs and lifts at the back of the ticket hall hand over to the Underground.
 descend(){
  this.interiors.cancel();
  this.tube.show();
  this.tube.act(0);
  if(this.doorButton)this.doorButton.hidden=true;
  this.prompt.hidden=true;this.prompt.textContent='';
 }
 setPrompt(inside){
  if(this.doorButton){
   this.doorButton.hidden=false;
   this.doorButton.style.backgroundImage=`var(--icon-${inside?'log-out':'door-open'})`;
   this.doorButton.setAttribute('aria-label',inside?(this.interiors?.active?.spec.suite?'Return to reception':'Leave building'):'Go through the door');
  }
 }
 resetView(){
  this.resize(this.game.stage.clientWidth,this.game.stage.clientHeight);
  this.game.postfx?.reset();
 }
 resize(w,h){
  const c=this.game.camera, touring=this.interiors?.active?.spec.suite;
  // Architectural perspective (52 deg vertical desktop, 68 deg mobile) avoids peripheral stretching
  c.fov=touring?(w<h?84:68):(w<h?68:52);
  c.near=touring?.045:.1;
  c.updateProjectionMatrix();
 }
 allowed(x,s){
  if(bakerStreetAt(x,s)){
   if(bakerBlocked(x,s))return false;
   if(this.bicycle?.blocks(x,s)||this.scooters?.blocks(x,s))return false;
   for(const [a,b,c,d] of this.walls)if(x>a&&x<b&&s>c&&s<d)return false;
   return true;
  }
  const stationDeck=s>=-8&&s<=STATION_STEPS_END&&Math.abs(x)<=22;
  const promenade=s>=16&&s<=OLYMPIC_STEPS.sStart+0.5&&Math.abs(x)<=16.5;
  const samovar=s>=474&&s<=OLYMPIC_STEPS.sStart+0.5&&Math.abs(x)<=36;
  const olympicSteps=s>=OLYMPIC_STEPS.sStart&&s<=OLYMPIC_STEPS.sEnd+0.5&&Math.abs(x)<=OLYMPIC_STEPS.halfW&&Math.abs(x)>=1.55;
  const stadiumApron=inStadiumPodium(x,s)&&(s<668||Math.hypot((x-STADIUM_CX)/(STADIUM_RX-2),(s-STADIUM_CS)/(STADIUM_RS-2))>=1.0);
  const spanish=x>=SPANISH_STEPS.xTop-0.5&&x<=SPANISH_STEPS.xBottom+0.5&&Math.abs(s-SPANISH_STEPS.sCenter)<=SPANISH_STEPS.halfWidth-0.25;
  const novotelWalk=s>=153&&s<=229&&x>=-25.1&&x< -15.5;
  const market=marketWalk(x,s);
  const main=stationDeck||promenade||samovar||olympicSteps||stadiumApron||spanish;
  if(!main&&!novotelWalk&&!market&&(!streetAt(x,s)||blocked(x,s)))return false;
  if(this.bicycle?.blocks(x,s)||this.scooters?.blocks(x,s))return false;
  for(const [a,b,c,d] of this.walls)if(x>a&&x<b&&s>c&&s<d)return false;
  return true
 }
 groundAt(x,s){
  return surveyedGroundAt(x,s);
 }
  rideAllowed(x,s,yaw,halfWidth=.42,halfLength=1.05){
   const ex=Math.abs(Math.cos(yaw))*halfWidth+Math.abs(Math.sin(yaw))*halfLength;
   const es=Math.abs(Math.sin(yaw))*halfWidth+Math.abs(Math.cos(yaw))*halfLength;
   
   let low=Infinity,high=-Infinity;
   for(const [ox,os] of BIKE_CORNERS){
    const px=x+ox*ex,ps=s+os*es;
    if(!this.allowed(px,ps))return false;
    const ground=this.groundAt(px,ps);low=Math.min(low,ground);high=Math.max(high,ground);
   }
   if(high-low>.08)return false;
   for(const [a,b,c,d] of this.walls)if(x+ex>a&&x-ex<b&&s+es>c&&s-es<d)return false;
   return true
  }
  update(dt){
   const streetMode=!this.interiors?.active&&this.tube?.mode==='street';
   this.population?.update(dt,this.game.camera.position,streetMode?this:null);
   this.interiors?.update(dt);
   if(this.npcSpeechTimer>0){this.npcSpeechTimer-=dt;if(this.npcSpeechTimer<=0&&this.npcSpeech)this.npcSpeech.hidden=true;}
   soundTick();
   if(this.sleeping)this.updateSleep(dt);
   this.syncNight();
   const room=this.interiors?.active;
   const courtView=!!room&&!room.spec.suite&&this.interiors.inCourtyard;
   const lightContext=room?(room.spec.suite?'suite':courtView?'courtyard':'lobby'):this.tube?.mode==='street'?'street':this.tube?.mode==='platform'?'platform':'train';
   if(lightContext!==this._lastAmbient){this._lastAmbient=lightContext;soundAmbient(lightContext);}
   const radio=radioLocation({roomId:this.interiors?.activeId,spec:room?.spec,inCourtyard:this.interiors?.inCourtyard,tubeMode:this.tube?.mode});
   const radioKey=radio?.key||null;
   if(radioKey!==(this._lastRadio||null)){this._lastRadio=radioKey;radioPlayback(radio);}
   radioTick(dt,room?this.interiors.x:0,room?this.interiors.s:0);
   this.world.updateLighting(dt,lightContext,room?.spec.rot||0,!!room?.group.userData.daylight,
    courtView?0:this.y,courtView?room.spec.courtyard.shelter:[0,6,23,7],this.game.camera);
   this.seasonAudio.update(dt,streetMode||courtView);
   this.seasonDecorations.update(dt,this.game.camera,this.y||0,streetMode||courtView);
    if(room)this.interiors.localLighting(this.evening,forecasts[this.weatherIndex]);
   if(this.sleeping)return;
   if(this.teleport?.isOpen)return;if(this.localMap?.isOpen){this.localMap.update(this.x,this.s,this.yaw);return}if(this.done){this.syncNavigation();return}
  const key=(a,b)=>+(this.keys.has(a)||this.keys.has(b));let a=this.ax+key('KeyD','ArrowRight')-key('KeyA','ArrowLeft'),b=this.az+key('KeyW','ArrowUp')-key('KeyS','ArrowDown');
   const inputLength=Math.hypot(a,b);if(inputLength>1){a/=inputLength;b/=inputLength}
   if(this.bicycle.mounted||this.scooters.mounted){this.walkA=this.walkB=0}else{const ease=1-Math.exp(-dt*14);this.walkA+=(a-this.walkA)*ease;this.walkB+=(b-this.walkB)*ease;a=this.walkA;b=this.walkB}
  const running=this.keys.has('ShiftLeft')||this.keys.has('ShiftRight')||this.padSprint;
  const inside=!!this.interiors.active;
  if(!inside&&this.tube.update(dt,a,b))return;
  let cam=this.game.camera;
  if(inside){
   // Match the tour tripod height and slow to a walking pace in the narrow aisles.
   const spec=this.interiors.active.spec;
   const position=this.interiors.move(dt,a,b,this.yaw,(spec.pace??(spec.tourTitle?1.48:3.2))*(running?1.5:1));
   cam.position.set(position.x,spec.entry?.eye??1.66,position.z);
   cam.rotation.set(this.pitch,-this.yaw,0,'YXZ');
   this.bob=0;
   if(this.interiors.atTrain){this.descend();return}
   this.bar.hidden=false;
   this.bar.classList.toggle('representative',!!spec.representative&&!spec.suite);
   this.bar.querySelector('small').textContent=spec.tag;
   const title=this.bar.querySelector('strong');
   title.textContent=spec.tourTitle||spec.name;
   title.style.fontSize=spec.tourTitle?'clamp(14px,4.2vw,17px)':spec.name.length>15?'clamp(14px,4.7vw,20px)':'';
   this.bar.querySelector('b').textContent=this.free?'Free walk':time(this.t);
   this.bar.querySelector('section').hidden=true;
   const atDescent=!!spec.train&&Math.abs(this.interiors.x)<3.1&&this.interiors.s>spec.depth-2.6;
   const inCourt=!spec.suite&&this.interiors.inCourtyard;
   this.prompt.hidden=!atDescent;
   this.prompt.textContent=atDescent?'Take the stairs or lifts down to the platforms':'';
   if(this.tourMenu&&!spec.suite)this.tourMenu.hidden=inCourt;
   if(inCourt){
    const court=spec.courtyard;
    this.bar.querySelector('small').textContent='RESIDENT COURTYARD · ESTIMATE';
    title.textContent=`${spec.name} ${court.space||'courtyard'}`;
    title.style.fontSize='clamp(14px,4.5vw,19px)';
    this.bar.querySelector('b').textContent=`Est. ${court.width.toFixed(1)} × ${court.depth.toFixed(1)} m`;
    this.tip.textContent=this.touch?'':'F · Return to the street';
    this.tip.hidden=this.touch;
   }else{
    if(!spec.suite){
     if(this.tourMenu)this.tip.textContent=this.touch?'':'F · Leave building';
     else this.tip.textContent=this.touch?'Walk around · exit button steps outside':'Walk around · F steps outside';
    }
    this.tip.hidden=!!this.tourMenu&&!spec.suite&&this.touch;
    if(spec.suite)this.tip.hidden=this.touch&&this.interiors.nearBed;
   }
   if(this.pad)this.pad.hidden=false;
   if(this.scooterButton)this.scooterButton.hidden=true;
   if(this.scooterReadout)this.scooterReadout.hidden=true;
   if(this.doorButton){
    this.doorButton.hidden=false;
    this.doorButton.style.backgroundImage='var(--icon-log-out)';
    this.doorButton.setAttribute('aria-label',spec.suite?'Return to reception':inCourt?'Return to the street':'Leave building');
   }
   // A selected street route must not replace the room or courtyard disclosure.
   if(inCourt)return;
   if(spec.tourTitle||spec.representative)this.bar.querySelector('b').textContent=spec.note;
   else this.syncNavigation();
   this.syncBarPulse();
   return;
  }
  let x=this.x,s=this.s;
  const isSpanish=(px,ps)=>px>=SPANISH_STEPS.xTop&&px<=SPANISH_STEPS.xBottom&&Math.abs(ps-SPANISH_STEPS.sCenter)<=SPANISH_STEPS.halfWidth;
  let spanish=isSpanish(x,s);
   if(this.scooters.mounted){
    this.scooters.update(dt,Math.max(0,b),Math.max(0,-b),a,this.yaw,this.scooterCanRide);
    this.x=this.scooters.x;this.s=this.scooters.s;this.y=this.groundAt(this.x,this.s);this.yaw=this.scooters.yaw;this.v=0;this.bob=0;
    x=this.x;s=this.s;spanish=isSpanish(x,s);
    if(!this.free&&(Math.abs(a)+Math.abs(b)>.08||this.t))this.t+=dt;
    cam.position.set(x,this.y+1.45,-s);cam.rotation.set(this.pitch,-this.yaw,-this.scooters.steer*0.018,'YXZ');
    this.furniture.update(cam);
   }else{
   if(this.bicycle.mounted){
    this.bicycle.update(dt,b,Math.max(0,-b),a,this.yaw,this.bicycleCanRide);
    this.x=this.bicycle.x;this.s=this.bicycle.s;this.y=this.groundAt(this.x,this.s);this.yaw=this.bicycle.yaw;this.v=0;this.bob=0;
    x=this.x;s=this.s;spanish=isSpanish(x,s);
    if(!this.free&&(Math.abs(a)+Math.abs(b)>.08||this.t))this.t+=dt;
    cam.position.set(x,this.y+1.58,-s);cam.rotation.set(this.pitch,-this.yaw,-this.bicycle.steer*0.024,'YXZ');
    this.furniture.update(cam);
   }else{
   let l=Math.hypot(a,b),speed=4.2*dt*(running?1.5:1)/Math.max(1,l),u=Math.sin(this.yaw),v=Math.cos(this.yaw);
  if(!this.free&&(l||this.t))this.t+=dt;
  const oldX=this.x,oldS=this.s;
  let nx=this.x+(a*v+b*u)*speed;if(this.allowed(nx,this.s))this.x=nx;
  let ns=this.s+(b*v-a*u)*speed;if(this.allowed(this.x,ns))this.s=ns;
  x=this.x;s=this.s;spanish=isSpanish(x,s);
  const ground=this.groundAt(x,s);
  if(this.y<=ground+.2){this.y=ground;this.v=0}else{this.v-=18*dt;this.y+=this.v*dt;if(this.y<=ground){this.y=ground;this.v=0}}
  // A short stride bob when walking, a longer and quicker one at a run.
  const pace=Math.hypot(this.x-oldX,this.s-oldS)>0.0002?1:0;
  if(pace)this.bob+=dt*(running?9.2:7.5);
  if(pace){this.foot=(this.foot||0)+dt;const step=running?0.34:0.46;if(this.foot>=step){this.foot-=step;sound(running?'footstepRun':'footstepWalk');}}
  cam.position.set(x,this.y+1.68+Math.sin(this.bob)*(running?0.045:0.028)*pace,-s);
  cam.rotation.set(this.pitch,-this.yaw,0,'YXZ');
  this.furniture.update(cam);
  }
   x=this.x;s=this.s;spanish=isSpanish(x,s);
   if(!this.free){if(!this.cp&&Math.abs(x)<=16.5&&s>=230&&s<245)this.cp=1;if(this.cp===1&&Math.abs(x)<=22&&s>=OLYMPIC_STEPS.sStart){this.cp=2}
   if(this.cp===2&&((spanish&&x>=SPANISH_STEPS.xBottom-1.5)||(inStadiumPodium(x,s)&&s>=OLYMPIC_STEPS.sEnd))){this.cp=3;this.done=true;sound('complete');haptic('impact');this.release();this.best=Math.min(this.best,this.t);this.result.hidden=false;this.result.innerHTML=`<small>3 / 3 · WEMBLEY STADIUM &amp; SPANISH STEPS</small><h2>Walk complete</h2>${time(this.t)} · Best ${time(this.best)}<p>Replay (R)　　　　 Explore (E)</p>`;this.buttons.forEach(b=>b.hidden=false);if(this.pad)this.pad.hidden=true}
  }
  // The door prompt: what is beside you, and whether F would open it.
  }
   const door=this.interiors.nearDoor(x,s);
  if(door&&!this.bicycle.mounted&&!this.scooters.mounted){
   this.prompt.hidden=false;
   const place=door.address?`${door.label} · ${door.address}`:door.label;
   const compactLabel=door.label.replace(/ Underground platforms?$/,' station');
   const compactView=this.game.stage.clientWidth<=300||this.game.stage.clientWidth>this.game.stage.clientHeight;
   this.prompt.textContent=this.touch?(compactView?'Enter station':`Enter ${compactLabel}`):`Enter ${place}  ·  F`;
   if(this.doorButton){this.doorButton.hidden=false;this.doorButton.style.backgroundImage='var(--icon-door-open)';this.doorButton.setAttribute('aria-label',`Enter ${door.label}`)}
  }else{
   this.prompt.hidden=true;
   if(this.doorButton)this.doorButton.hidden=true;
  }
  this.bar.hidden=false;
  this.tip.hidden=this.free||this.t>4;
  if(!this.bicycle.mounted&&!this.scooters.mounted&&this.bicycle.near(x,s)){
    this.prompt.hidden=false;this.prompt.textContent=this.touch?'Mount the bicycle':'Press B to mount the bicycle';
    if(this.doorButton)this.doorButton.hidden=true;
   }
   if(this.bikeButton){
    const mounted=this.bicycle.mounted,label=mounted?'Dismount bicycle':'Mount bicycle';
    this.bikeButton.hidden=this.scooters.mounted||(!mounted&&(!!this.scooters.near(x,s)||!this.bicycle.near(x,s)));
    this.bikeButton.style.backgroundImage=`var(--icon-${mounted?'log-out':'bike'})`;
    this.bikeButton.setAttribute('aria-label',label);
   }
   const scooterNear=!!this.scooters.near(x,s);
   if(scooterNear&&!this.scooters.mounted){
    this.prompt.hidden=false;this.prompt.textContent=this.touch?'Mount the shared e-scooter':'Press V to mount the e-scooter';
    if(this.doorButton)this.doorButton.hidden=true;
   }
   if(this.scooterButton){
    const mounted=this.scooters.mounted;
    this.scooterButton.hidden=!mounted&&!scooterNear;
    this.scooterButton.style.backgroundImage=`var(--icon-${mounted?'log-out':'zap'})`;
    this.scooterButton.setAttribute('aria-label',mounted?'Dismount e-scooter':'Mount shared e-scooter');
   }
   if(this.bicycle.mounted||this.scooters.mounted)this.tip.hidden=false;
   if(!door&&!this.bicycle.mounted&&!this.scooters.mounted&&!this.bicycle.near(x,s)&&!scooterNear){
    const npc=this.population?.nearestAgent(x,s,2.4);
    if(npc){
     this.prompt.hidden=false;this.prompt.textContent=this.touch?'Ask for directions':'Ask for directions  ·  F';
     if(this.doorButton){this.doorButton.hidden=false;this.doorButton.style.backgroundImage='var(--icon-message-circle)';this.doorButton.setAttribute('aria-label','Ask for directions');}
    }
   }
   this.bar.hidden=!!this.scooters.mounted;
   if(this.scooterReadout){this.scooterReadout.hidden=!this.scooters.mounted;if(this.scooters.mounted)this.scooterReadout.innerHTML=`<small>SHARED E-SCOOTER</small><strong>${(this.scooters.speed*3.6).toFixed(0)}</strong><span>km/h</span>`;}
   const bar=this.bar;bar.querySelector('b').textContent=this.free?'Free walk':time(this.t);
  if(bakerStreetAt(x,s)){
   const bLoc=bakerPlace(x,s)||'Marylebone Road';
   bar.querySelector('small').textContent=bLoc==='University of Westminster'?'35 MARYLEBONE ROAD · NW1':'CITY OF WESTMINSTER · ZONE 1';
   const bTitle=bar.querySelector('strong');bTitle.textContent=bLoc;
   bTitle.style.fontSize=bLoc.length>15?'clamp(14px,4.7vw,20px)':'';
   bar.querySelector('section').hidden=true;
   this.syncBarPulse();
   return;
  }
  const street=Math.abs(x)>16.5&&!spanish&&!inStadiumPodium(x,s)?streetAt(x,s):'';
  const outlet=street==='London Designer Outlet';
  const hall=street&&!outlet?residenceAt(x,s):'';
  const onOlympicSteps=s>=OLYMPIC_STEPS.sStart&&s<=OLYMPIC_STEPS.sEnd&&Math.abs(x)<=OLYMPIC_STEPS.halfW;
  const onPodium=inStadiumPodium(x,s);
  bar.querySelector('small').textContent=outlet?'LONDON DESIGNER OUTLET':hall?street.toUpperCase():street?'WEMBLEY PARK':spanish?'SPANISH STEPS':onPodium?'WEMBLEY STADIUM':onOlympicSteps?'OLYMPIC STEPS':'WEMBLEY PARK';
  const location=hall||street||(spanish?'Spanish Steps':onPodium?'Stadium Concourse':onOlympicSteps?'Olympic Steps':'Olympic Way');
  const title=bar.querySelector('strong');title.textContent=location;
  title.style.fontSize=location.length>15?'clamp(14px,4.7vw,20px)':'';
  let section=bar.querySelector('section');section.hidden=!!this.free||this.done||!!street;
  let turn=this.cp===2&&s>=594&&s<=630,dx=turn?SPANISH_STEPS.xBottom-x:0,ds=this.cp===0?230-s:this.cp===1?OLYMPIC_STEPS.sStart-s:turn?0:SPANISH_STEPS.sCenter-s;
  section.firstChild.style.transform=`rotate(${Math.atan2(dx,ds)-this.yaw}rad)`;
  section.lastChild.textContent=`${this.cp+1}/3   ${['Fulton Road','Olympic Steps','Spanish Steps / Podium'][this.cp]} · ${Math.ceil(Math.hypot(dx,ds))} m`;
   this.syncNavigation();
   if(hall==='Felda House'){
    bar.querySelector('small').textContent='575 NORTH END ROAD';
   }
   this.syncBarPulse();
 }
 /// Nudges the route title only when its place name actually changes, so the
 /// readout reacts to a new street or room without pulsing on every frame.
 syncBarPulse(){
  if(!this.bar||this.bar.hidden)return;
  const smallEl=this._barSmall||(this._barSmall=this.bar.querySelector('small'));
  const titleEl=this._barTitle||(this._barTitle=this.bar.querySelector('strong'));
  const key=`${smallEl?.textContent||''}|${titleEl?.textContent||''}`;
  if(this._barKey!==undefined&&this._barKey!==key)pulse(titleEl,{scale:1.05});
  this._barKey=key;
 }
 dispose(){this.ctrl.abort();this.population?.dispose();soundStopAmbient();soundStop();radioDispose();this.interiors?.dispose();this.teleport?.dispose();this.localMap?.dispose();this.bicycle?.dispose();this.scooters?.dispose();this.seasonAudio?.dispose();clearHUD();if(this.surfaces)this.surfaces.dispose();clearCharacterCaches()}
}
