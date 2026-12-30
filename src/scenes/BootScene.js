import {buildThames} from '../thames.js';
import {stops as riverStops, riverside, floor as riverFloor, lift as riverLift, riverPlace} from '../thamesPlan.js';
import {atWharf,mallStops,surfaceStops,walkable,floor,wharfAction,beltSpeed,gates as wharfGates,origin as wharfOrigin} from '../wharfPlan.js';
import {buildWharf} from '../wharf.js';
import {presentation} from '../presentation.js';
import { stepWalker } from '../physics.js';
import { BAKER_STOPS } from '../bakerPlan.js';
import {forecasts} from '../weather.js';
import {Scene} from '../scene.js';
import {addText,addButton,clearHUD,addToast} from '../hud.js';
import {registerIcons} from '../icons.js';
import {Tube} from '../tube.js';
import {BAKER_INDEX, WESTMINSTER_INDEX, LONDON_BRIDGE_INDEX, NORTH_GREENWICH_INDEX} from '../railPlan.js';
import {Interiors,DOORS,TOURS} from '../interiors.js';
import {COURTYARD_PROFILES} from '../courtyards.js';
import {tourMenu} from '../tourMenu.js';
import {build} from '../way.js';
import {
 SURVEY, onPitch, groundAt as surveyedGroundAt, inStadiumPodium, OLYMPIC_STEPS, SPANISH_STEPS,
 STATION_STEPS_END, STADIUM_CX, STADIUM_CS, STADIUM_RX, STADIUM_RS
} from '../coords.js';
import {streetAt} from '../streets.js';
import {residenceAt,blocked} from '../residences.js';
import {Bicycle} from '../bicycle.js';
import {ScooterFleet} from '../scooter.js';
import {Traffic} from '../traffic.js';
import {buildStreetPosters} from '../posters.js';
import {LocalMap} from '../navigation.js';
import {TeleportMenu} from '../teleport.js';
import {marketWalk} from '../olympic2019.js';
import {BAKER,bakerStreetAt,bakerPlace,bakerBlocked} from '../bakerStreet.js';
import {soundDispose, sound, soundUnlock, soundAttachListener, soundTick, soundPosition, soundAmbient, soundLoop, soundUpdate, soundStop, soundFootstep} from '../sounds.js';
import {radioContext, radioPlayback, radioUnlock, radioDispose, radioCycle, radioUpdate, radioStation} from '../radio.js';
import {silenceTubeAudio} from '../tubeAudio.js';
import {WorldPopulation} from '../population.js';
import {createProceduralVfx} from '../vfx.js';
import {nearestOverheadShelter} from '../districtCells.js';
import {createFestive} from '../festive.js';
import {NpcChatter} from '../npcChatter.js';
import {parkAt, parkFloor, paths as parkPaths, nearLine} from '../regentsPlan.js';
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
   this.traffic=new Traffic(this.root);
   this.posters=buildStreetPosters(this.root);
   this.population=new WorldPopulation(this.root,this.world.walls);
   this.vfx=createProceduralVfx(this.root,(x,s)=>this.groundAt(x,s));
   this.bicycleCanRide=(x,s,yaw)=>this.rideAllowed(x,s,yaw,.42,1.05);
    this.scooterCanRide=(x,s,yaw)=>this.rideAllowed(x,s,yaw,.25,.62);
   
  registerIcons(['rotate-ccw','footprints','arrow-up','door-open','log-out','zap','bike','car-front','bed-double','cooking-pot','moon','sun','gift','radio',...forecasts.map(f=>f.icon)]);
  const touch=matchMedia('(any-pointer: coarse)').matches;
  this.touch=touch;
  this.bar=addText('');this.bar.className='route';this.bar.innerHTML='<small>WEMBLEY PARK</small><strong>Olympic Way</strong><b></b><section><i></i><span></span></section>';
  this.tip=addText(touch?'Stick to walk · Tap ⚡ to sprint · Drag to look':'WASD to walk · Shift toggles sprint · Drag to look');this.tip.className='tip';
  this.prompt=addText('');this.prompt.className='prompt';this.prompt.hidden=true;
   this.scooterReadout=addText('');this.scooterReadout.className='scooter-speed';this.scooterReadout.innerHTML='<small>SHARED E-SCOOTER</small><strong>0</strong><span>km/h</span>';this.scooterReadout.hidden=true;
  this.result=addText('');this.result.className='result';
  this.buttons=['rotate-ccw','footprints'].map((icon,i)=>addButton({icon,className:`hud-button finish-action ${i?'finish-action--explore':'finish-action--replay'}`,label:i?'Explore freely':'Replay',onPress:()=>this.choose(i)}));
  this.keys=new Set();this.ctrl=new AbortController();const on=(el,n,f)=>el.addEventListener(n,f,{signal:this.ctrl.signal});
  on(window,'keydown',radioUnlock);
  on(window,'pointerdown',radioUnlock);
  on(window,'click',radioUnlock);
  on(window,'keydown',e=>{
   soundUnlock();
   if(this.sleeping){e.preventDefault();return}
   if((e.code==='Enter'||e.code==='Space')&&e.target instanceof HTMLButtonElement){
    if(e.repeat)e.preventDefault();
    return;
   }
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
   if(this.tube?.loungeOpen)return;
   if(e.code==='KeyT'&&this._radioContext){e.preventDefault();if(!e.repeat)this.cycleRadio();return}
   if(e.code==='Escape' && this.interiors?.active?.spec.suite) {
    e.preventDefault();
    if(!e.repeat) this.leaveAccommodationRoom();
    return;
   }
   if(e.code==='KeyG'){e.preventDefault();if(!e.repeat)this.setTeleportOpen(true);return}
   if(this.tube?.mode!=='street'&&['KeyB','KeyV','KeyF','KeyM','KeyR'].includes(e.code))return;
   if(e.code==='KeyQ'&&this.interiors?.roomTours?.[1]&&!this.interiors.inCourtyard&&!this.interiors.active?.spec.suite){
    e.preventDefault();if(!e.repeat)this.enterAccommodationRoom(this.interiors.roomTours[1].id);return;
   }
   if(/^Digit[1-5]$/.test(e.code)&&this.interiors?.roomTours&&!this.interiors.inCourtyard&&!this.interiors.active?.spec.suite){
    const tour=this.interiors.roomTours[Number(e.code.slice(-1))+1];
    if(tour){e.preventDefault();if(!e.repeat)this.enterAccommodationRoom(tour.id);return;}
   }
   if(e.code==='KeyM'){e.preventDefault();if(!e.repeat)this.setMapOpen(true);return}
   if(e.code==='KeyP'&&!e.repeat&&!e.metaKey&&!e.ctrlKey&&this.tube?.mode==='street'&&!this.interiors.active)this.localMap.togglePace();
   if(e.code==='KeyC'&&this.tube?.mode==='street'){e.preventDefault();if(!e.repeat)this.cycleWeather();return}
   if(e.code==='KeyZ'){e.preventDefault();if(!e.repeat)this.sleep();return}
   if(e.code==='KeyN'){e.preventDefault();if(!e.repeat)this.toggleEvening();return}
   if(!/^(Key[WASDFREVB]|Arrow\w+|Enter|Space|ShiftLeft|ShiftRight)$/.test(e.code))return;e.preventDefault();
   if(e.code==='ShiftLeft'||e.code==='ShiftRight'){
    if(!e.repeat&&!e.altKey&&!e.ctrlKey&&!e.metaKey&&!this.done)this.setSprint(!this.sprinting);
    return;
   }
   if(e.code==='KeyF'){if(!e.repeat)this.interact();return}
   if(e.code==='KeyB'){if(!e.repeat&&!this.done)this.toggleBicycle();return}
   if(e.code==='KeyV'){if(!e.repeat&&!this.done)this.toggleScooter();return}
   if(e.code==='KeyR'&&!this.done){e.preventDefault();if(!e.repeat)this.toggleCar();return}
   if(e.code==='KeyE'&&!e.repeat){
    if(this.interiors?.nearFlatExit||this.interiors?.localDoor){this.interact();return;}
    if(this.interiors?.nearCourtyardDoor){this.enterCourtyardWing();return;}
    if(this.interiors?.nearBridgeExit){this.exitToBridgeRoad();return;}
    if(this.interiors?.roomTour&&!this.interiors.inCourtyard){this.enterAccommodationRoom();return;}
    if(this.interiors?.nearLift){this.takeWestminsterLift();return;}
   }
   if(this.done&&!e.repeat)this.choose(e.code==='KeyE'?1:0);else this.keys.add(e.code)});
  on(window,'keyup',e=>this.keys.delete(e.code));on(window,'blur',()=>this.release());
   on(document,'visibilitychange',()=>{if(document.hidden){this.release();this.npcChatter?.stop();this.radioToast?.hide();}});
  const canvas=this.game.renderer.domElement;
  on(canvas,'pointerdown',e=>{soundUnlock();if(this.look!=null||this.done)return;canvas.setPointerCapture(e.pointerId);this.look=e.pointerId;this.lx=e.clientX;this.ly=e.clientY});
  on(canvas,'pointermove',e=>{if(e.pointerId!==this.look)return;this.yaw+=(e.clientX-this.lx)*.006;this.pitch=Math.max(-1.35,Math.min(1.35,this.pitch-(e.clientY-this.ly)*.005));this.lx=e.clientX;this.ly=e.clientY});
  on(canvas,'lostpointercapture',()=>this.look=null);
  if(touch){const pad=this.pad=addText('');pad.className='pad';pad.innerHTML='<div></div>';
   const move=e=>{if(this.id!==e.pointerId)return;let r=pad.getBoundingClientRect(),a=e.clientX-r.left-60,b=r.top+60-e.clientY,l=Math.max(40,Math.hypot(a,b));this.ax=a/l;this.az=b/l;pad.firstChild.style.transform=`translate(${40*this.ax}px,${-40*this.az}px)`};
   on(pad,'pointerdown',e=>{if(this.id!=null)return;this.id=e.pointerId;pad.setPointerCapture(this.id);move(e)});on(pad,'pointermove',move);on(pad,'lostpointercapture',()=>this.center());
   // Sprint under the thumb that steers, the door action where a thumb reaches
   // on the other side.
   this.sprintButton=addButton({className:'hud-button sprint-action',icon:'zap',label:'Sprint',activateOnClick:false,onPress:()=>this.setSprint(!this.sprinting)});
   this.doorButton=addButton({icon:'door-open',className:'hud-button door-action',activateOnClick:true,label:'Go through the door',onPress:()=>this.interact()});
    this.bikeButton=addButton({icon:'bike',label:'Mount bicycle',className:'hud-button vehicle-action bike-action',onPress:()=>this.toggleBicycle()});
    this.bikeButton.hidden=true;
     this.scooterButton=addButton({icon:'zap',label:'Mount shared e-scooter',className:'hud-button vehicle-action scooter-action',onPress:()=>this.toggleScooter()});
     this.scooterButton.hidden=true;
     this.carButton=addButton({icon:'car-front',label:'Drive car',className:'hud-button vehicle-action car-action',onPress:()=>this.toggleCar()});
     this.carButton.hidden=true;
   this.doorButton.hidden=true;
  }
  // Keep the quick return separate from a real door. Walking a few
  // centimetres out of range must never turn a latch tap into a teleport.
  this.suiteReturn=addButton({icon:'log-out',className:'hud-button suite-return',activateOnClick:true,label:'Return to reception',
   onPress:()=>{if(!this.sleeping&&this.interiors?.active?.spec.suite)this.leaveAccommodationRoom()}});
  this.suiteReturn.setAttribute('aria-keyshortcuts','Escape');
  this.suiteReturn.hidden=true;
  this.liftButton=addButton({icon:'arrow-up',label:'Use lift',className:'hud-button vehicle-action lift-action',activateOnClick:true,onPress:()=>{
   if(this.interiors?.nearCourtyardDoor)this.enterCourtyardWing();
   else if(this.interiors?.nearBridgeExit)this.exitToBridgeRoad();
   else this.takeWestminsterLift();
  }});
  this.liftButton.hidden=true;
  this.evening=false;
  if(this.sprintButton)this.sprintButton.setAttribute('aria-keyshortcuts','Shift');
  else {
   this.sprintBadge=addButton({className:'sprint-badge',icon:'zap',label:'Turn off sprint',onPress:()=>this.setSprint(false)});
   this.sprintBadge.textContent='Sprint · Shift';
   this.sprintBadge.hidden=true;
  }
  this.timeButton=addButton({icon:'moon',label:'Switch to evening',className:'hud-button time-toggle',onPress:()=>this.toggleEvening()});
  this.weatherIndex=0;
  this.weatherButton=addButton({className:'hud-button weather-toggle',label:'Change weather',onPress:()=>this.cycleWeather()});
  this.festive=createFestive();
  this.festive.decorateLamps(world.festiveWorld,this.furniture.lamps);
  const festiveLocations=[[0,18],[-3,118],[3,244],[0,470],[8,548]];
  for(let i=0;i<festiveLocations.length;i++){
   const [x,s]=festiveLocations[i];
   const anchor=this.festive.attachTo(world.festiveWorld,'street',{index:i,landmark:i===festiveLocations.length-1});
   anchor.position.set(x,this.groundAt(x,s),-s);
  }
  this.radioButton=addButton({icon:'radio',label:'Tune radio',className:'hud-button radio-toggle',onPress:()=>this.cycleRadio()});
  this.radioButton.setAttribute('aria-keyshortcuts','T');
  this.radioButton.hidden=true;
  this.festiveButton=addButton({icon:'gift',className:'hud-button festive-toggle',label:'Christmas decorations off',onPress:()=>{
   const winter=!this.festive.enabled;
   this.setFestive(winter);
   this.weatherIndex=winter?forecasts.findIndex(mode=>mode.snow):0;
   this.world.setWeather(forecasts[this.weatherIndex]);
   this.weatherLabel();
   this.game.postfx?.reset();
  }});
  this.sleepButton=addButton({className:'hud-button sleep-toggle',icon:'bed-double',label:'Sleep',onPress:()=>this.sleep()});
  this.sleepButton.hidden=true;
  this.sleepButton.setAttribute('aria-keyshortcuts','Z');
  this.weatherButton.setAttribute('aria-keyshortcuts','C');
  this.weatherLabel();
  this.restScreen=addText('');this.restScreen.className='rest-screen';this.restScreen.hidden=true;
  this.restScreen.setAttribute('role','status');
  this.best=Infinity;this.bob=0;this.choose(0);this._lastAmbient=null;this._lastRadio=null;this._radioContext=null;this.currentFootSurface='pavement';
  this.captionToast=addToast();
  this.radioToast=addToast({className:'caption-toast radio-caption'});
  this.npcChatter=new NpcChatter({camera:this.game.camera,onCaption:opts=>this.captionToast.show(opts),onClear:()=>this.captionToast.hide()});
this.foot=0;this.tube=new Tube(this,on);this.tube.street.push(this.bicycle.rack,this.bicycle.bike,...this.scooters.items.map(item=>item.group));this.interiors=new Interiors(this.root,this.surfaces,this.tube);this.interiors.setFestive(this.festive);this.localMap=new LocalMap(this.bicycle,open=>this.setMapOpen(open),touch);this.teleport=new TeleportMenu(this.teleportDestinations(),touch,open=>this.setTeleportOpen(open),(id,destination)=>this.teleportTo(id,destination));
  this.presentation=presentation(this);
  this.restoreSleepSave();
 }
 restoreSleepSave(){
  let saved;try{saved=JSON.parse(localStorage.getItem('ldn19.sleep')||'null')}catch{return}
  if(!saved||!Number.isInteger(saved.weatherIndex)||saved.weatherIndex<0||saved.weatherIndex>=forecasts.length||!saved.suiteId||!saved.buildingId||!Number.isFinite(saved.pose?.x)||!Number.isFinite(saved.pose?.s))return;
  if(!Object.values(TOURS).flat().some(room=>room.id===saved.suiteId)||!DOORS.some(door=>door.id===saved.buildingId))return;
  try{
   this.weatherIndex=saved.weatherIndex;this.world.setWeather(forecasts[this.weatherIndex]);this.weatherLabel();
   this.setEvening(!!saved.evening);this.setFestive(!!forecasts[this.weatherIndex].snow || !!saved.festive);this.world.restoreWeatherCoverage(saved.coverage);
   this.enterBuilding(saved.buildingId);
   if(!this.enterAccommodationRoom(saved.suiteId)){this.leaveBuilding();return}
   this.interiors.x=saved.pose.x;this.interiors.s=saved.pose.s;this.yaw=saved.pose.yaw||0;this.pitch=saved.pose.pitch||0;
   this.resetView();this.syncNight();
  }catch{this.leaveBuilding?.()}
 }
 setFestive(on){this.festive.setEnabled(on);this.festiveButton.setAttribute('aria-label',on?'Christmas decorations on':'Christmas decorations off');this.festiveButton.title=on?'Christmas decorations on':'Christmas decorations off'}
 center(){this.ax=this.az=0;this.id=null;if(this.pad)this.pad.firstChild.style.transform='none'}
 release(){this.center();this.keys.clear();this.look=null}
 setSprint(on){
  this.sprinting=!!on;
  this.sprintButton?.setAttribute('aria-pressed',String(this.sprinting));
  this.showSprint();
 }
 showSprint(){
  const mode=this.tube?.mode;
  const walking=(mode==='street'||mode==='platform'||mode==='heritage')&&
   !this.done&&!this.sleeping&&!this.bicycle.mounted&&!this.scooters.mounted&&!this.traffic.mounted;
  if(this.sprintButton)this.sprintButton.hidden=!walking;
  if(this.sprintBadge)this.sprintBadge.hidden=!walking||!this.sprinting;
 }
  setMapOpen(open){if(!this.localMap||open===this.localMap.isOpen)return;if(open)this.release();this.localMap.setOpen(open)}
  setTeleportOpen(open){if(!this.teleport||open===this.teleport.isOpen)return;if(open){if(this.localMap?.isOpen)this.setMapOpen(false);this.release()}this.teleport.setOpen(open)}
  teleportDestinations(){
   const door=id=>DOORS.find(item=>item.id===id);
   const list=[
    {id:'street-station',group:'STREET & LANDMARKS',kind:'Station',name:'Wembley Park station · Bridge Road',type:'street',x:0,s:0,yaw:0},
    {id:'street-bridge-road',group:'STREET & LANDMARKS',kind:'Street',name:'Bridge Road (above station)',type:'street',x:10,s:-15.5,yaw:Math.PI},
    {id:'street-olympic',group:'STREET & LANDMARKS',kind:'Street',name:'Olympic Way',type:'street',x:0,s:230,yaw:0},
    {id:'stadium-pitch',group:'STREET & LANDMARKS',kind:'Stadium interior',name:'Wembley Stadium · Pitch',type:'street',x:STADIUM_CX,s:STADIUM_CS-32,yaw:0},
    {id:'street-stadium',group:'STREET & LANDMARKS',kind:'Landmark',name:'Wembley Stadium podium',type:'street',x:0,s:626,yaw:0},
    {id:'street-steps',group:'STREET & LANDMARKS',kind:'Landmark',name:'Spanish Steps',type:'street',x:58,s:604,yaw:-Math.PI/2},
    {id:'greenwich',group:'STREET & LANDMARKS',kind:'North Greenwich',name:'The O2 · Peninsula Square',type:'venue'},
    {id:'street-arena',group:'STREET & LANDMARKS',kind:'Landmark',name:'Arena Square & OVO Arena',type:'street',x:224,s:562,yaw:Math.PI/2},
    {id:'street-ldo',group:'STREET & LANDMARKS',kind:'Retail',name:'London Designer Outlet',type:'street',x:365,s:663,yaw:Math.PI},
    ...surfaceStops.map(point=>({...point,type:'street',group:'CANARY WHARF',kind:'Isle of Dogs'})),
    ...riverStops.map(stop=>({...stop,group:'THAMES WALK',kind:stop.type==='station'?'Station entrance':'Landmark',type:'street'})),
    ...BAKER_STOPS.slice(0,-2).map(({id,name,x,s},i)=>({
      id:i===0?'street-baker':i===1?'street-westminster':'street-'+id,
      group:'MARYLEBONE & BAKER STREET',kind:i===0?'Station':i===1?'Campus':'Landmark',
      name,type:'street',x,s,yaw:i===1?0:id==='museum'?Math.PI/2:id==='park'?-2.33:id==='bridge'?.88:Math.PI
    }))
   ];
   for(const [id,profile] of Object.entries(COURTYARD_PROFILES)){
    const {label}=door(id);
    list.push({id:`${id}-reception`,group:'RESIDENCES & COURTYARDS',kind:'Reception',name:`${label} reception`,type:'reception',building:id,door:door(id)});
    list.push({id:`${id}-court`,group:'RESIDENCES & COURTYARDS',kind:'Courtyard',name:`${label} ${profile.space}`,type:'courtyard',building:id,court:id,door:door(id),turn:id==='felda'?-0.78:id==='raffles'?-.365:0});
   }
   for(const [building,tours] of Object.entries(TOURS)){
    for(const tour of tours){
     list.push({id:tour.id,group:'ROOM TOURS',kind:tour.amenity?'Common rooms':tour.studio?'Studio':tour.hotel?'Hotel':'En-suite',name:tour.name,type:'suite',building,door:door(building)});
    }
   }
   // Every other walkable interior is reachable in one step from the map-pin
   // directory as well as on foot: station ticket hall, market halls, hotel,
   // shops and the outlet row.
   const interiorKinds={station:'Station',troubadour:'Theatre',westminster:'Campus · Ground Foyer',boxpark:'Food hall',market:'Market',novotel:'Hotel',butlers:'Shop',sainsburys:'Shop'};
   for(const id of Object.keys(interiorKinds)){
    const item=door(id);if(!item)continue;
    list.push({id:`${id}-interior`,group:'STATION, MARKETS & SHOPS',kind:interiorKinds[id]||'Interior',name:item.label,type:'interior',building:id,door:item});
   }
   if(door('westminster')){
    list.push({id:'ambika-interior',group:'MARYLEBONE & BAKER STREET',kind:'Campus · B1',name:'Ambika P3',type:'interior',building:'ambika',door:door('westminster')});
    list.push({id:'westminster-studio-interior',group:'STATION, MARKETS & SHOPS',kind:'Campus · 4F/5F Studio',name:'University of Westminster Studio',type:'interior',building:'westminster-studio',door:door('westminster')});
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
   this.npcChatter?.stop();this.foot=0;
   sound('teleport');
   this.release();
   if(this.teleport?.isOpen)this.teleport.setOpen(false);
   if(this.localMap?.isOpen)this.setMapOpen(false);
   if(this.done){this.done=false;this.result.hidden=true;this.buttons.forEach(b=>b.hidden=true);if(this.pad)this.pad.hidden=false;this.tip.hidden=!!this.free}
   if(this.bicycle?.mounted)this.toggleBicycle();
   if(this.scooters?.mounted)this.toggleScooter();
   if(this.traffic?.mounted)this.toggleCar();
   if(this.tube?.mode!=='street')this.tube.exitToStreet();
   if(this.interiors?.active)this.leaveBuilding();
   this.game.postfx?.reset();
   if(destination.type==='venue'){
    this.enterBuilding(destination.id);
    return true;
   }
   if(destination.type==='street'){
    this.upperBridge=false;this.x=destination.x;this.s=destination.s;this.y=atWharf(this.s)?0:this.groundAt(this.x,this.s);this.v=0;
    this.yaw=destination.yaw||0;this.pitch=0.02;this.bob=0;this.release();
    this.tube.update(0,0,0);
    return true;
   }
   if(!destination.door)return false;
   this.x=destination.door.x;this.s=destination.door.s;this.y=0;this.v=0;this.yaw=0;this.pitch=0.02;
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
  cycleRadio(){
   if(this.teleport?.isOpen||this.localMap?.isOpen||this.presentation?.dialog.open||this.sleeping)return false;
   const station=radioCycle();
   if(!station)return false;
   this.radioToast.show({kicker:'Radio',text:`Now tuned to ${station.label}`,duration:3200});
   this.radioLabel(station);
   return true;
  }
  radioLabel(station=null){
   const label=station?`Radio: ${station.label}. Tune next station`:'Tune radio';
   this.radioButton.setAttribute('aria-label',label);
   this.radioButton.title=label+(this.touch?'':' · T');
  }
  ambienceZoneFor(room,{onRiver=false,onPitch:onPitchNow=false,streetName=''}={}){
   const mode=this.tube?.mode;
   if(mode&&mode!=='street'){
    if(mode==='platform'||mode==='heritage'||mode==='board')return 'platform';
    return mode==='exit'?'platform':'train';
   }
   if(room){
    const spec=room.spec,id=this.interiors.activeId;
    if(this.interiors.inCourtyard)return 'courtyard';
    if(spec.amenity)return 'hall';
    if(spec.suite)return 'suite';
    if(id==='greenwich')return 'o2';
    if(id==='station'||spec.train)return 'station';
    if(id==='troubadour')return 'theatre';
    if(id==='ambika')return 'gallery';
    if(id==='westminster'||id==='westminster-studio')return 'student';
    if(id==='boxpark')return 'boxpark';
    if(id==='market')return 'market';
    if(id==='novotel')return 'hotel';
    if(spec.outlet)return 'outlet';
    if(id==='butlers'||id==='sainsburys')return 'retail';
    return 'hall';
   }
   if(onRiver)return 'thames';
   if(onPitchNow)return 'pitch';
   if(atWharf(this.s))return this.y<-1?'wharf-mall':'wharf';
   if(bakerStreetAt(this.x,this.s)&&parkAt(this.x,this.s))return 'park';
   if(this.x>185&&this.x<300&&this.s>520&&this.s<610)return 'arena';
   if(streetName==='London Designer Outlet')return 'outlet';
   if(inStadiumPodium(this.x,this.s))return 'stadium';
   return 'street';
  }
  surfaceForZone(zone,room=null){
   if(zone==='thames')return this.upperBridge?'bridge':'pavement';
   if(zone==='park'){
    if(room)return 'gravel';
    if(parkFloor(this.x,this.s)!=null)return 'bridge';
    return parkPaths.some(line=>nearLine(this.x,this.s,line,2))?'gravel':'grass';
   }
   if(zone==='courtyard'||zone==='pitch')return 'grass';
   if(zone==='platform'||zone==='station')return 'station';
   if(zone==='train')return 'train';
   if(zone==='wharf-mall')return 'mall';
   if(room?.spec.floor?.includes('wood'))return 'wood';
   if(zone==='hotel'||room?.spec.hotel)return 'carpet';
   if(zone==='suite')return 'wood';
   if(zone==='outlet')return 'mall';
   return room?'tile':'pavement';
  }
  stepAudio(distance,running,surface=this.currentFootSurface){
   if(distance<=.0003)return;
   const stride=running?2.45:1.55;
   this.foot=(this.foot||0)+distance;
   if(this.foot>=stride){this.foot%=stride;soundFootstep(surface,running);}
  }
  doorSoundFor(id){return id==='troubadour'?'doorHeavy':'doorExterior'}
  liftAudio(){
   for(const cue of ['liftDoorClose','liftMotor','liftDing','liftDoorOpen'])soundStop(cue);
   sound('liftDoorClose','liftDoorClose');
   sound('liftMotor','liftMotor',.25);
   sound('liftDing','liftDing',1.72);
   sound('liftDoorOpen','liftDoorOpen',1.93);
  }
  updateVehicleAudio(){
   if(this.bicycle.mounted){const sp=Math.abs(this.bicycle.speed);soundUpdate('bike',{volume:sp>.1?Math.min(.27,.025+sp*.03):0,playbackRate:.8+sp*.055});}
   if(this.scooters.mounted){const sp=Math.abs(this.scooters.speed);soundUpdate('scooter',{volume:Math.min(.24,.045+sp*.026),playbackRate:.75+sp*.055});}
   if(this.traffic.mounted){const sp=Math.abs(this.traffic.speed);soundUpdate('car',{volume:Math.min(.36,.1+sp*.02),playbackRate:.8+sp*.035});}
   const gate=atWharf(this.s)&&!this.interiors.active&&this.tube.mode==='street'
    ?wharfGates.find(([x,s])=>Math.hypot(this.x-x,this.s-wharfOrigin-s-11)<14):null;
   if(gate!==this._audioEscalator){
    soundStop('escalator',.3);
    this._audioEscalator=null;
    if(gate&&soundLoop('escalatorHum','escalator','sfx',.83,{x:gate[0],y:-1.9,z:-wharfOrigin-gate[1]-11,range:15}))this._audioEscalator=gate;
   }
  }
  /// Day and evening on the street and in the open residence courtyards. N or the
  /// moon button turns the sky over; enclosed interiors and the Underground keep
  /// their own lighting, so the switch is only live outdoors.
  toggleEvening(){if(this.tube?.mode!=='street')return false;if(this.interiors?.active&&!this.interiors.inCourtyard)return false;sound('evening');this.setEvening(!this.evening);return true}
  setEvening(on){
   this.evening=!!on;this.world?.setEvening(this.evening);this.festive?.update(0,this.evening);
   if(this.timeButton){
    this.timeButton.style.backgroundImage=`var(--icon-${this.evening?'sun':'moon'})`;
    this.timeButton.setAttribute('aria-label',this.evening?'Switch to daytime':'Switch to evening');
   }
   this.syncNight();
   this.game.postfx?.reset();
  }
  weatherLabel(){
   const mode=forecasts[this.weatherIndex],button=this.weatherButton;
   button.textContent=mode.label;
   button.style.backgroundImage=`var(--icon-${mode.icon})`;
   button.title=this.touch?`Change weather · ${mode.label}`:`${mode.label} · C to change weather`;
   button.setAttribute('aria-label',button.title);
  }
  cycleWeather(){
   if(this.tube.mode!=='street'||(this.interiors.active&&!this.interiors.inCourtyard))return;
   this.weatherIndex=(this.weatherIndex+1)%forecasts.length;
   this.world.setWeather(forecasts[this.weatherIndex]);
   this.setFestive(!!forecasts[this.weatherIndex].snow);
   const next=forecasts[this.weatherIndex];
   sound(next.wet?'rainSwell':next.snow?'windSwell':'weather');
   this.weatherLabel();
   this.game.postfx?.reset();
  }
  sleep(){
   if(this.sleeping||!this.interiors.nearBed||this.teleport.isOpen||this.localMap.isOpen)return;
   this.npcChatter.stop();
   sound('sleep');
   try{localStorage.setItem('ldn19.sleep',JSON.stringify({suiteId:this.interiors.activeId,buildingId:this.interiors.parentId,pose:{x:this.interiors.x,s:this.interiors.s,yaw:this.yaw,pitch:this.pitch},weatherIndex:this.weatherIndex,evening:this.evening,festive:this.festive.enabled,coverage:this.world.groundWeather.snapshot()}))}catch{}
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
   this.world.setNightVisible(this.evening&&street&&!(atWharf(this.s)&&this.y<-1));
   if(this.timeButton)this.timeButton.hidden=!(street||court);
   this.weatherButton.hidden=!(street||court);
   this.festiveButton.hidden=!(street||court||!!this.interiors?.active||this.tube?.mode!=='street');
   this.sleepButton.hidden=!this.interiors?.nearBed;
   if(!this.sleepButton.hidden){
    const text=(this.touch?'':'Z · ')+(this.evening?'Sleep until morning':'Sleep until evening');
    this.sleepButton.textContent=text;
    this.sleepButton.setAttribute('aria-label',text);
   }
  }
  syncNavigation(){
   if(!this.localMap||!this.bar)return;
   this.localMap.update(this.x,this.s,this.yaw,false,this.y);
   const guide=this.localMap.guidance;if(!guide)return;
   const section=this.bar.querySelector('section'),title=this.bar.querySelector('strong');
   this.bar.querySelector('small').textContent='NAVIGATION';
   title.textContent=guide.name;title.style.fontSize=guide.name.length>15?'clamp(14px,4.7vw,20px)':'';
   this.bar.querySelector('b').textContent=`${Math.ceil(guide.distance)} m`;
   section.hidden=false;section.firstChild.style.transform=`rotate(${guide.arrowRotation}deg)`;
   section.lastChild.textContent='Local street route';
  }
 choose(free){this.world.stadium.reset();this.release();this.done=false;this.setSprint(false);this.free=free;this.result.hidden=true;this.buttons.forEach(b=>b.hidden=true);if(this.pad)this.pad.hidden=false;this.tip.hidden=!!free;
  if(this.interiors&&this.interiors.active)this.leaveBuilding();
  if(!free){this.x=0;this.s=0;this.y=5;this.v=this.yaw=this.t=this.cp=0;this.pitch=.055}
 }
 /// Pressing the action control: through a door, out of a room, or down to the
 /// platforms from the ticket hall.
 estateAction(){
   if(atWharf(this.s))return wharfAction(this.x,this.s,this.y);
   if(Math.hypot(this.x-BAKER_STOPS[0].x,this.s-BAKER_STOPS[0].s)<3)return {label:'Baker Street · Underground platforms',tubeStop:BAKER_INDEX};
   if(riverside(this.x,this.s)&&!this.upperBridge){
     if(Math.hypot(this.x+10945,this.s-6792)<6)return {label:'Westminster · Jubilee platforms',tubeStop:WESTMINSTER_INDEX};
     if(Math.hypot(this.x+13810,this.s-5982)<6)return {label:'London Bridge · Jubilee platforms',tubeStop:LONDON_BRIDGE_INDEX};
   }
 }
 interact(){
  if(this.bicycle.mounted||this.scooters.mounted||this.traffic.mounted||this.done)return;
  if(riverLift(this.x,this.s,this.upperBridge)&&!this.interiors.active){
   this.upperBridge=!this.upperBridge;
   this.x=this.x<-14580?-14584:-14576;
   this.s=this.s<6020?5989:6051;
   this.y=this.groundAt(this.x,this.s);this.v=0;this.walker=null;
   this.yaw=this.s<6020?0:Math.PI;
   this.liftAudio();this.game.postfx?.reset();return;
  }
  if(!this.interiors.active&&this.tube.mode==='street'){
    const action=this.estateAction();
    if(action){
      if(action.tubeStop!=null)return this.tube.enterAt(action.tubeStop);
      if(action.dest)return this.teleportTo(action.dest);
      const changedFloor=action.y!==this.y;
      Object.assign(this,{x:action.x,s:action.s,y:action.y,v:0,walker:null,yaw:Math.PI});
      if(changedFloor)this.liftAudio();
      this.game.postfx?.reset();
      return;
    }
  }
  if(this.interiors.active?.spec.suite){
   if(this.interiors.nearFlatExit){this.leaveAccommodationRoom();return}
   const door=this.interiors.localDoor;
   if(door){
    this.interiors.active.toggleDoor(door);
     sound('doorInterior');
   }else if(!this.interiors.active.spec.flatExit) this.leaveAccommodationRoom();
   return;
  }
   if(this.interiors.active){
    if(this.interiors.activeId==='greenwich'&&this._greenwichReturnToTube){
     this._greenwichReturnToTube=false;
     this.tube.enterAt(NORTH_GREENWICH_INDEX);
     return;
    }
    this.leaveBuilding();
    return;
   }
  if(onPitch(this.x,this.s)){this.teleportTo('street-stadium',this.teleport.destination('street-stadium'));return}
  if(Math.abs(this.x)<7 && Math.abs(this.s-655)<4){this.teleportTo('stadium-pitch',this.teleport.destination('stadium-pitch'));return}
  const door=this.interiors.nearDoor(this.x,this.s);
  if(door)this.enterBuilding(door.id);
 }
 takeWestminsterLift(){
  const lift=this.interiors?.nearLift;
  if(!lift||this.done||this.bicycle.mounted||this.scooters.mounted||this.traffic.mounted)return false;
  const stairs=lift===this.interiors.active.spec.stairs;
  const yaw=this.interiors.takeLift(lift);
  if(yaw==null)return false;
  if(stairs)soundFootstep('tile');
  else this.liftAudio();
  this.foot=0;this.yaw=yaw;this.pitch=0.02;this.bob=0;this.release();
  this.resetView();
  return true;
 }
 toggleBicycle(){
   if(this.done||this.scooters.mounted||this.traffic.mounted)return false;
   this.release();
   if(this.bicycle.mounted){
    soundStop('bike',0.18);
    soundPosition('dismount',this.bicycle.x,this.bicycle.s,0);
    const ground=this.groundAt(this.bicycle.x,this.bicycle.s);
    const pose=this.bicycle.dismount(ground,(x,s)=>this.allowed(x,s));
    this.x=pose.x;this.s=pose.s;this.y=this.groundAt(this.x,this.s);this.v=0;this.yaw=pose.yaw;this.bob=0;this.pitch=.055;
    this.tip.textContent=this.touch?'Stick to walk · Tap ⚡ to sprint · Drag to look':'WASD to walk · Shift toggles sprint · Drag to look';
    this.tip.hidden=this.free||this.t>4;
    return true;
   }
   if(this.tube?.mode!=='street'||this.interiors?.active||!this.bicycle.near(this.x,this.s))return false;
   soundPosition('mount',this.x,this.s,0);
   const pose=this.bicycle.mount();
   if(pose)soundLoop('bikeFreewheel','bike','sfx',0.001);
   this.x=pose.x;this.s=pose.s;this.y=this.groundAt(this.x,this.s);this.v=0;this.yaw=pose.yaw;this.bob=0;this.pitch=.055;
   this.tip.textContent=this.touch?'Stick up pedal · back brake · left/right steer · release to coast':'W pedal · S brake · A/D steer · release to coast · B dismount';
   this.tip.hidden=false;
   return true;
  }
  enterAccommodationRoom(id=this.interiors?.roomTour,courtDoor=null){
   if(this.done||this.bicycle.mounted||this.scooters.mounted||this.traffic.mounted||this.localMap?.isOpen||!id||(this.interiors?.inCourtyard&&!courtDoor))return false;
   const yaw=this.interiors.enterSuite(id,courtDoor);if(yaw==null)return false;
   this.lobbyView=courtDoor?null:{yaw:this.yaw,pitch:this.pitch};
   this._fromCourtDoor=!!courtDoor;
   if(this.tourMenu)this.tourMenu.hidden=true;
   this.yaw=yaw;this.pitch=this.interiors.active.spec.entry.pitch;this.bob=0;this.release();
   this.bar.classList.add('suite');this.tip.classList.add('suite');
   this.bar.classList.toggle('representative',!!this.interiors.active.spec.representative);
   this.resetView();
   this.prompt.hidden=true;this.tip.hidden=false;
   const retLabel=courtDoor?'courtyard':'reception';
   const spec=this.interiors.active.spec;
   this.suiteReturn.hidden=false;
   this.suiteReturn.textContent=(courtDoor?'Courtyard':'Reception')+(this.touch?'':' · Esc');
   this.suiteReturn.setAttribute('aria-label','Return to '+retLabel);
   this.tip.textContent=spec.flatExit?'Walk through the open door to the hallway and kitchen':
    spec.amenity?'Explore the shared spaces':spec.apartment?'Explore the rooms off the hall':'Walk to the bed to sleep';
   if(this.doorButton)this.doorButton.hidden=true;
   return true;
  }
  enterCourtyardWing(door=this.interiors?.nearCourtyardDoor){
   if(!door)return false;
   sound('doorInterior');
   return this.enterAccommodationRoom(door.suiteId,door);
  }
  exitToBridgeRoad(){
   if(!this.interiors?.nearBridgeExit)return false;
   sound('doorInterior');
   this.tourMenu?.remove();this.tourMenu=null;this.lobbyView=null;
   const pose=this.interiors.leaveToBridgeRoad();
   this.tip.classList.remove('suite');
   this.resetView();
   this.x=pose.x;this.s=pose.s;this.yaw=pose.yaw;this.v=0;this.y=this.groundAt(this.x,this.s);
   this.setPrompt(false);
   this.bar.hidden=false;this.tip.hidden=!!this.free;
   this.bar.classList.remove('suite','representative');
   if(this.doorButton)this.doorButton.hidden=true;
   if(this.liftButton)this.liftButton.hidden=true;
   this.prompt.hidden=true;this.prompt.textContent='';
   this.tube.actions.forEach(a=>a.hidden=true);
   this.tube.update(0,0,0);
   return true;
  }
  leaveAccommodationRoom(){
   const yaw=this.interiors.leaveSuite();if(yaw==null)return false;
   this.suiteReturn.hidden=true;
   sound('doorInterior');
   const toCourt=this._fromCourtDoor;this._fromCourtDoor=false;
   this.bar.classList.remove('suite','representative');this.tip.classList.remove('suite');
   this.resetView();
   this.yaw=this.lobbyView?.yaw??yaw;this.pitch=this.lobbyView?.pitch??(toCourt?-.08:.02);this.lobbyView=null;
   this.bob=0;this.release();
   if(this.tourMenu)this.tourMenu.hidden=!!this.interiors.inCourtyard;
   this.prompt.hidden=true;
   this.setPrompt(true);return true;
  }
  /// Platform exit: emerge from the stairs and lifts on the paid side of the
 /// gateline, facing the way out. F (or the exit control) steps out onto the
 /// station landing and the Olympic Way stairs.
 arriveInStationHall(){
  if(this.interiors?.active)return;
  this.x=0;this.s=0;
  this.enterBuilding('station');
  const I=this.interiors;
  I.x=.3;I.s=I.active.spec.depth-4.6;
  this.yaw+=Math.PI;this.pitch=.02;this.bob=0;this.release();
  this.resetView();
 }
 toggleScooter(){
   if(this.done||this.bicycle.mounted||this.traffic.mounted)return false;
   this.release();
   if(this.scooters.mounted){
    soundStop('scooter',0.18);
    soundPosition('dismountScooter',this.scooters.x,this.scooters.s,0);
    const pose=this.scooters.dismount(this.groundAt(this.scooters.x,this.scooters.s),(x,s)=>this.allowed(x,s));
    this.x=pose.x;this.s=pose.s;this.y=this.groundAt(this.x,this.s);this.v=0;this.yaw=pose.yaw;this.bob=0;this.pitch=0.055;
    this.tip.textContent=this.touch?'Stick to walk · Tap ⚡ to sprint · Drag to look':'WASD to walk · Shift toggles sprint · Drag to look';
    this.tip.hidden=this.free||this.t>4;return true;
   }
   if(this.tube?.mode!=='street'||this.interiors?.active||!this.scooters.near(this.x,this.s))return false;
   soundPosition('mountScooter',this.x,this.s,0);
   const pose=this.scooters.mount(this.x,this.s);if(!pose)return false;
   soundLoop('scooterWhirr','scooter','sfx',0.001);
   this.x=pose.x;this.s=pose.s;this.y=this.groundAt(this.x,this.s);this.v=0;this.yaw=pose.yaw;this.bob=0;this.pitch=0.055;
   this.tip.textContent=this.touch?'Stick up throttle · down brake · left/right steer · scooter button dismount':'W throttle · S brake · A/D steer · release to coast · V dismount';
   this.tip.hidden=false;return true;
  }
  toggleCar(){
   if(this.done||this.bicycle.mounted||this.scooters.mounted||this.interiors?.active||this.tube?.mode!=='street')return false;
   this.release();
   if(this.traffic.mounted){
    soundStop('car',0.2);
    soundPosition('carDoor',this.traffic.x,this.traffic.s,0);
    const pose=this.traffic.dismount((x,s)=>this.allowed(x,s));
    this.x=pose.x;this.s=pose.s;this.y=this.groundAt(this.x,this.s);this.yaw=pose.yaw;this.v=0;this.pitch=.055;
    this.tip.textContent=this.touch?'Stick to walk · Tap ⚡ to sprint · Drag to look':'WASD to walk · Shift toggles sprint · Drag to look';
    this.tip.hidden=this.free||this.t>4;
    return true;
   }
   const car=this.traffic.mount(this.x,this.s);if(!car)return false;
   soundPosition('carDoor',car.x,car.s,0);
   soundLoop('carIdle','car','sfx',0.001);
   this.x=car.x;this.s=car.s;this.y=this.groundAt(car.x,car.s);this.yaw=car.yaw;this.pitch=-.17;this.v=0;
   this.tip.textContent=this.touch?'Stick up accelerate · down brake/reverse · left/right steer · car button exit':'W accelerate · S brake/reverse · A/D steer · R exit car';
   this.tip.hidden=false;return true;
  }
  enterBuilding(id){
   this._greenwichReturnToTube=false;
   sound(this.doorSoundFor(id));
   if(this.bikeButton)this.bikeButton.hidden=true;
   if(this.scooterButton)this.scooterButton.hidden=true;
   if(this.carButton)this.carButton.hidden=true;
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
  this._greenwichReturnToTube=false;
  this.suiteReturn.hidden=true;
  this._fromCourtDoor=false;
  const cue=this.doorSoundFor(this.interiors.activeId);
  this.tourMenu?.remove();this.tourMenu=null;this.lobbyView=null;
  const pose=this.interiors.leave();
  if(pose)sound(cue);
  this.foot=0;
  this.tip.classList.remove('suite');
  this.resetView();
   if(this.scooterButton)this.scooterButton.hidden=true;
   if(this.carButton)this.carButton.hidden=true;
   if(this.scooterReadout)this.scooterReadout.hidden=true;
  if(pose){this.x=pose.x;this.s=pose.s;this.yaw=pose.yaw;this.v=0;this.y=this.groundAt(this.x,this.s)}
  this.setPrompt(false);
  this.bar.hidden=false;this.tip.hidden=!!this.free;
  this.bar.classList.remove('suite','representative');
  this.tip.textContent=this.touch?'Stick to walk · Tap ⚡ to sprint · Drag to look':'WASD to walk · Shift toggles sprint · Drag to look';
  if(this.pad)this.pad.hidden=false;
  if(this.doorButton)this.doorButton.hidden=true;
  if(this.liftButton)this.liftButton.hidden=true;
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
  if(this.liftButton)this.liftButton.hidden=true;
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
  if(riverside(x,s))return riverFloor(x,s,this.upperBridge)!==null;
  if(atWharf(s))return walkable(x,s,this.y);
  if(bakerStreetAt(x,s)){
   if(bakerBlocked(x,s))return false;
   if(this.bicycle?.blocks(x,s)||this.scooters?.blocks(x,s))return false;
   for(const [a,b,c,d] of this.walls)if(x>a&&x<b&&s>c&&s<d)return false;
   return true;
  }
  // The podium footprint overlaps the upper flights. Keep the lift shaft
  // blocked even there, leaving the two landing crossings open.
  if(s>OLYMPIC_STEPS.sStart&&s<OLYMPIC_STEPS.sEnd&&Math.abs(x)<1.55)return false;
  const stationDeck=s>=-8&&s<=STATION_STEPS_END&&Math.abs(x)<=(s>0?11.1:22);
  const bridgeRoadDeck=(s>=-25.4&&s<=-11.2&&Math.abs(x)<=165)||(s>=-25.4&&s<=6&&Math.abs(x)>=24.3&&Math.abs(x)<=30.5);
  const promenade=s>=STATION_STEPS_END&&s<=OLYMPIC_STEPS.sStart+0.5&&Math.abs(x)<=16.5;
  const samovar=s>=474&&s<=OLYMPIC_STEPS.sStart+0.5&&Math.abs(x)<=36;
  const olympicSteps=s>=OLYMPIC_STEPS.sStart&&s<=OLYMPIC_STEPS.sEnd+0.5&&Math.abs(x)<=OLYMPIC_STEPS.halfW&&Math.abs(x)>=1.55;
  const stadiumApron=inStadiumPodium(x,s)&&(s<668||Math.hypot((x-STADIUM_CX)/(STADIUM_RX-2),(s-STADIUM_CS)/(STADIUM_RS-2))>=1.0);
  const spanish=x>=SPANISH_STEPS.xTop-0.5&&x<=SPANISH_STEPS.xBottom+0.5&&Math.abs(s-SPANISH_STEPS.sCenter)<=SPANISH_STEPS.halfWidth-0.25;
  const novotelWalk=s>=153&&s<=229&&x>=-25.1&&x< -15.5;
  const market=marketWalk(x,s);
  const theatreWalk=Math.abs(x-SURVEY.troubadour.x)<=9.8&&s>=218.4&&s<=230;
  const main=onPitch(x,s)||theatreWalk||stationDeck||bridgeRoadDeck||promenade||samovar||olympicSteps||stadiumApron||spanish;
  if(!main&&!novotelWalk&&!market&&(!streetAt(x,s)||blocked(x,s)))return false;
  if(this.bicycle?.blocks(x,s)||this.scooters?.blocks(x,s))return false;
  for(const [a,b,c,d] of this.walls)if(x>a&&x<b&&s>c&&s<d)return false;
  return true
 }
 moveAllowed(x,s){return this.allowed(x,s)&&!this.traffic?.blocks(x,s)}
 groundAt(x,s){
  if(atWharf(s))return floor(x,s,this.y);
  return riverside(x,s)?riverFloor(x,s,this.upperBridge)??5:surveyedGroundAt(x,s);
 }
  rideAllowed(x,s,yaw,halfWidth=.42,halfLength=1.05){
   if(this.traffic?.blocks(x,s))return false;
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
  setQuality(profile){
    this.world.setQuality(profile);
    this.population.setQuality?.(profile);
    this.interiors.mobile=profile.mobile;
  }
  update(dt){
   let districtDirty=false;
   const onRiver=riverside(this.x,this.s)&&!this.interiors.active&&this.tube.mode==='street';
   if(onRiver&&!this.thames){
    this.thames=buildThames(this.root,this.game.renderer);
    this.world.bindWeather(this.thames.district);
    districtDirty=true;
   }
   if(this.thames){
    if(this.thames.district.visible!==onRiver)districtDirty=true;
    this.thames.district.visible=onRiver;
   }
   if(onRiver)this.thames.update(dt,this.world.waterEnv);
   else this.upperBridge=false;
   this.showSprint();
   const forecast=forecasts[this.weatherIndex],rainFactor=forecast.wet?1:0;
   const winter=!!forecast.snow||this.festive.enabled;
   this.traffic.setWeather?.(rainFactor,this.evening);
   this.scooters.setWeather?.(rainFactor,this.evening);
   this.bicycle.setWeather?.(rainFactor,this.evening);
   if(winter!==this.lastWinter){this.population.setWinter?.(winter);this.lastWinter=winter;}
   // The mall shares the street scene and its escalators, but has a roof.
   const inEstate=!this.interiors?.active&&this.tube?.mode==='street'&&atWharf(this.s);
   const covered=inEstate&&this.y<-1;
   const depth=inEstate?Math.min(1,Math.max(0,-this.y/4.5)):0;
   const mallBlend=depth*depth*(3-2*depth);
   this.vfx?.update(dt,this.game.camera.position,{rain:rainFactor,puddles:this.world.groundWeather.puddles.value,winter,evening:this.evening,outdoor:!covered&&!this.interiors?.active&&this.tube?.mode==='street'});
   soundTick(dt);
   radioUpdate(dt);
   if(this.sleeping)this.updateSleep(dt);
   this.syncNight();
   this.festive?.update(dt,this.evening);
   const room=this.interiors?.active;
   const courtView=!!room&&!room.spec.suite&&this.interiors.inCourtyard;
   const plaza=this.interiors.activeId==='greenwich'&&this.interiors.s<61;
   const lightContext=plaza?'street':room?(room.spec.suite?'suite':courtView?'courtyard':'lobby'):this.tube?.mode==='street'?'street':this.tube?.onPlatform?'platform':'train';
   const zone=room?(plaza?'plaza':lightContext):lightContext==='street'&&onPitch(this.x,this.s)?'pitch':lightContext;
   this.population.group.visible=zone==='street';
   if(this.population.group.visible)this.population.update(dt,this.game.camera.position,rainFactor,this.traffic.items,this.game.camera,inEstate?this.y:0,this.estate?.elapsed??0);
   const env=this.root.userData.environment??={};
   if(env.zone!==zone||env.covered!==covered)this.game.postfx?.reset();
   const autoShelter=courtView?null:nearestOverheadShelter(this.x,this.s,this.y);
   const shelter=courtView?room.spec.courtyard.shelter:covered?[this.x,-this.s,220,220]:autoShelter.rect;
   // Absolute shelter underside heights in world metres: the station barrel
   // vault is about 12.2 m, Wharf ribs reach 6.1 m, and its B1 deck underside is -0.36 m.
   const coverHeight=courtView?(room.spec.courtyard.coverHeight??1e6):covered?-.36:autoShelter.ceilingY;
   Object.assign(env,{zone,covered,mallBlend,evening:this.evening,film:this.world.groundWeather.film.value,rain:rainFactor,
     winter,wind:forecast.wet?1.7:forecast.snow?.72:1,mode:this.stadiumMode,quality:this.game.quality.profile,
     destination:this.interiors.activeId,coverHeight});
   if(inEstate&&!this.estate){
    this.estate=buildWharf(this.world?.surfaces,this.game.renderer);this.root.add(this.estate.group);
    this.world.bindWeather(this.estate.group);
    districtDirty=true;
   }
   if(this.estate){
    if(this.estate.group.visible!==inEstate)districtDirty=true;
    this.estate.group.visible=inEstate;
    if(inEstate){
     const prevGen=this.estate.generation;
     this.estate.update(dt,{film:this.world.groundWeather.film.value,
      puddles:this.world.groundWeather.puddles.value,snow:this.world.groundWeather.snow.value,
      rain:rainFactor,mallBlend,evening:this.evening},this.world.waterEnv,this.game.camera,true);
     env.wharfCellGen=this.estate.generation;
     if(this.estate.generation!==prevGen){
      this.world.bindWeather(this.estate.group);
      districtDirty=true;
     }
    }else if(env.wharfCellGen){
     this.estate.update(0,{},this.world.waterEnv,this.game.camera,false);
     env.wharfCellGen=this.estate.generation;
    }
   }
   if(districtDirty){
    this.game.postfx?.refreshContacts?.();
    this.game.postfx?.reset();
   }
   this.world.updateView(dt,this.game.camera,env);
   if(zone==='street'||zone==='pitch'){
    const atBaker=bakerStreetAt(this.game.camera.position.x,-this.game.camera.position.z);
    this.posters?.userData.setDistrict?.(atBaker);
    if(!this.bicycle.mounted){
     this.bicycle.rack.visible=!atBaker&&zone!=='pitch';
     this.bicycle.bike.visible=!atBaker&&zone!=='pitch';
    }
   }
   const streetName=!room&&this.tube?.mode==='street'?streetAt(this.x,this.s):'';
   const soundZone=this.ambienceZoneFor(room,{onRiver,onPitch:onPitch(this.x,this.s),streetName});
   const weather=forecast.wet?'rain':forecast.snow?'wind':null;
   const ambientKey=`${soundZone}|${weather||''}|${this.evening?1:0}`;
   this.currentSoundZone=soundZone;
   this.currentFootSurface=this.surfaceForZone(soundZone,room);
   if(ambientKey!==this._lastAmbient){this._lastAmbient=ambientKey;soundAmbient({zone:soundZone,weather,evening:this.evening});}
   const roomId=this.interiors.activeId;
   const radio=radioContext({roomId,spec:room?.spec,inCourtyard:courtView,tubeMode:this.tube.mode,street:streetName});
   this._radioContext=radio;
   const radioKey=radio?(roomId||radio):null;
   if(radioKey!==this._lastRadio){
    this._lastRadio=radioKey;radioPlayback(radio,radioKey);
    this.radioLabel(radioStation());
    if(!radio)this.radioToast.hide();
   }
   const menuOpen=!!(this.teleport.isOpen||this.localMap.isOpen||this.tube.loungeOpen||this.presentation?.dialog.open||this.done);
   this.radioButton.hidden=!radio||menuOpen||!!this.sleeping;
   const mounted=this.bicycle.mounted||this.scooters.mounted||this.traffic.mounted;
   const canFindVoice=!menuOpen&&!mounted&&!this.npcChatter.playing&&this.npcChatter.cooldown<=dt;
   const near=canFindVoice&&this.population.group.visible?this.population.nearbyVoices(this.x,this.s,12,this.y):[];
   const anchor=canFindVoice&&room&&!courtView?this.interiors.activity?.nearbyVoice(this.interiors.x,this.interiors.s,this.interiors.floorY):null;
   this.npcChatter.update(dt,{x:this.x,s:this.s,y:this.y,zone:soundZone,
    place:roomId||soundZone,sleeping:!!this.sleeping,menuOpen,
    disableWorld:this.tube.mode!=='street'||mounted,nearby:near,anchor});
   if(courtView && !room.weatherBound){
    this.world.bindWeather(room.group.getObjectByName(this.interiors.activeId+'-resident-courtyard'));
    this.game.postfx?.refreshContacts?.();
    this.game.postfx?.reset();
    room.weatherBound=true;
   }
   this.world.updateLighting(dt,lightContext,room?.spec.rot||0,!!room?.group.userData.daylight,
    courtView?0:this.y,shelter,this.game.camera,this.festive.enabled);
   if(room)this.interiors.localLighting(this.evening,forecasts[this.weatherIndex]);
   if(this.sleeping)return;
   if(room || this.tube?.mode!=='street' || this.traffic.mounted || this.scooters.mounted || this.bicycle.mounted)this.walker=null;
   const driveKey=(left,right)=>+(this.keys.has(left)||this.keys.has(right));
   const driveA=this.ax+driveKey('KeyD','ArrowRight')-driveKey('KeyA','ArrowLeft');
   const driveB=this.az+driveKey('KeyW','ArrowUp')-driveKey('KeyS','ArrowDown');
   this.traffic.update(dt,Math.max(0,driveB),Math.max(0,-driveB),driveA,{x:this.x,s:this.s,car:this.traffic.mounted});
   this.updateVehicleAudio();
   if(this.teleport?.isOpen)return;if(this.localMap?.isOpen){this.localMap.update(this.x,this.s,this.yaw,false,this.y);return}if(this.done){this.syncNavigation();return}
  const key=(a,b)=>+(this.keys.has(a)||this.keys.has(b));let a=this.ax+key('KeyD','ArrowRight')-key('KeyA','ArrowLeft'),b=this.az+key('KeyW','ArrowUp')-key('KeyS','ArrowDown');
  const running=this.sprinting;
  const inside=!!this.interiors.active;
  if(!inside&&this.tube.update(dt,a,b))return;
  let cam=this.game.camera;
  if(inside){
   // Match the tour tripod height and slow to a walking pace in the narrow aisles.
   const spec=this.interiors.active.spec;
   const prevX=this.interiors.x,prevS=this.interiors.s;
   const position=this.interiors.move(dt,a,b,this.yaw,(spec.pace??(spec.tourTitle?1.48:5))*(running?1.6:1));
   this.stepAudio(Math.hypot(this.interiors.x-prevX,this.interiors.s-prevS),running);
   cam.position.set(position.x,position.y+(spec.entry?.eye??1.66),position.z);
   cam.rotation.set(this.pitch,-this.yaw,0,'YXZ');
   this.bob=0;
   if(spec.id==='greenwich')this.tube.syncVenueEntry(this.interiors.s<=18);
   if(this.interiors.atTrain){this.descend();return}
   this.bar.hidden=false;
   this.bar.classList.toggle('representative',!!spec.representative&&!spec.suite);
   this.bar.querySelector('small').textContent=spec.tag;
   const title=this.bar.querySelector('strong');
   const zone=this.interiors.currentZone;
   title.textContent=spec.id==='greenwich'?(plaza?'The O2 · Entrance':this.interiors.s<121?'Entertainment Avenue':'The O2 Arena'):zone||spec.tourTitle||spec.name;
   title.style.fontSize=spec.tourTitle?'clamp(14px,4.2vw,17px)':spec.name.length>15?'clamp(14px,4.7vw,20px)':'';
   this.bar.querySelector('b').textContent=this.free?'Free walk':time(this.t);
   this.bar.querySelector('section').hidden=true;
   const atDescent=!!spec.train&&Math.abs(this.interiors.x)<3.1&&this.interiors.s>spec.depth-2.6;
   const inCourt=!spec.suite&&this.interiors.inCourtyard;
   const courtDoor=inCourt?this.interiors.nearCourtyardDoor:null;
   const bridgeExit=!atDescent&&!inCourt?this.interiors.nearBridgeExit:null;
   const lift=!atDescent&&!inCourt&&!bridgeExit?this.interiors.nearLift:null;
   const specialAction=courtDoor?{label:`Enter ${courtDoor.block} · ${courtDoor.title}`}:bridgeExit||lift;
   this.prompt.hidden=!atDescent&&!specialAction;
   this.prompt.textContent=atDescent?'Take the stairs or lifts down to the platforms':specialAction?(this.touch?specialAction.label:`${specialAction.label}  ·  E`):'';
   if(this.liftButton){
    this.liftButton.hidden=!specialAction;
    if(specialAction)this.liftButton.setAttribute('aria-label',specialAction.label);
   }
   if(this.tourMenu&&!spec.suite)this.tourMenu.hidden=inCourt;
   if(inCourt){
    const court=spec.courtyard;
    this.bar.querySelector('small').textContent=court.campus?'M35 · PODIUM GARDEN · EST.':'RESIDENT COURTYARD · ESTIMATE';
    title.textContent=court.campus?spec.name:`${spec.name} ${court.space||'courtyard'}`;
    title.style.fontSize='clamp(14px,4.5vw,19px)';
    this.bar.querySelector('b').textContent=`Est. ${court.width.toFixed(1)} × ${court.depth.toFixed(1)} m`;
    this.tip.textContent=this.touch?'':'F · Return to the street';
    this.tip.hidden=this.touch;
   }else{
    if(!spec.suite){
     if(spec.id==='greenwich')this.tip.textContent=this.interiors.s<=18
       ?(this.touch?'Tap Tube icon for North Greenwich · door button returns':'T · North Greenwich platforms  ·  F · Return')
       :(this.touch?'Return via the door button':'F · Return to previous location');
     else if(this.tourMenu)this.tip.textContent=this.touch?'':'F · Leave building';
     else this.tip.textContent=this.touch?'Walk around · exit button steps outside':'Walk around · F steps outside';
    }
    this.tip.hidden=!!this.tourMenu&&!spec.suite&&this.touch;
    if(spec.suite)this.tip.hidden=this.touch&&this.interiors.nearBed;
   }
   if(this.pad)this.pad.hidden=false;
   if(this.scooterButton)this.scooterButton.hidden=true;
   if(this.carButton)this.carButton.hidden=true;
   if(this.scooterReadout)this.scooterReadout.hidden=true;
   const atExit=this.interiors.nearFlatExit;
   const leaf=atExit?null:this.interiors.localDoor;
   const target=leaf?.name.startsWith('en-suite-')?'bathroom':leaf?'Room '+leaf.name.split('-').at(-1):'';
   const action=leaf?(leaf.open?'Close ':'Open ')+target:atExit?'Exit flat':null;
   if(action){
    this.prompt.hidden=false;
    this.prompt.textContent=this.touch?action:action+' · E';
   }
   if(spec.flatExit && !action){
    this.tip.textContent=this.interiors.s<0?'Follow the signs for the kitchen or exit':'Walk through the open door into the hall';
    this.tip.hidden=!zone?.includes('Room A')||this.interiors.nearBed;
   }
   if(this.doorButton){
    this.doorButton.hidden=!!spec.suite&&!action;
    this.doorButton.style.backgroundImage=leaf?'var(--icon-door-open)':'var(--icon-log-out)';
    this.doorButton.setAttribute('aria-label',action||(inCourt?'Return to the street':'Leave building'));
   }
   // A selected street route must not replace the room or courtyard disclosure.
   if(inCourt)return;
   if(spec.tourTitle||spec.representative)this.bar.querySelector('b').textContent=spec.note;
   else this.syncNavigation();
   return;
  }
  let x=this.x,s=this.s;
  const isSpanish=(px,ps)=>px>=SPANISH_STEPS.xTop&&px<=SPANISH_STEPS.xBottom&&Math.abs(ps-SPANISH_STEPS.sCenter)<=SPANISH_STEPS.halfWidth;
  let spanish=isSpanish(x,s);
   if(this.traffic.mounted){
    this.x=this.traffic.x;this.s=this.traffic.s;this.y=this.groundAt(this.x,this.s);this.yaw=this.traffic.yaw;this.v=0;this.bob=0;
    x=this.x;s=this.s;spanish=isSpanish(x,s);
    const chase=6.6;cam.position.set(x-Math.sin(this.yaw)*chase,this.y+2.55,-s+Math.cos(this.yaw)*chase);
    cam.rotation.set(this.pitch,-this.yaw,0,'YXZ');this.furniture.update(cam);
   }else if(this.scooters.mounted){
    this.scooters.update(dt,Math.max(0,b),Math.max(0,-b),a,this.yaw,this.scooterCanRide);
    this.x=this.scooters.x;this.s=this.scooters.s;this.y=this.groundAt(this.x,this.s);this.yaw=this.scooters.yaw;this.v=0;this.bob=0;
    x=this.x;s=this.s;spanish=isSpanish(x,s);
    if(!this.free&&(Math.abs(a)+Math.abs(b)>.08||this.t))this.t+=dt;
    cam.position.set(x,this.y+1.45,-s);cam.rotation.set(this.pitch,-this.yaw,0,'YXZ');
    this.furniture.update(cam);
   }else{
   if(this.bicycle.mounted){
    this.bicycle.update(dt,b,Math.max(0,-b),a,this.yaw,this.bicycleCanRide);
    this.x=this.bicycle.x;this.s=this.bicycle.s;this.y=this.groundAt(this.x,this.s);this.yaw=this.bicycle.yaw;this.v=0;this.bob=0;
    x=this.x;s=this.s;spanish=isSpanish(x,s);
    if(!this.free&&(Math.abs(a)+Math.abs(b)>.08||this.t))this.t+=dt;
    cam.position.set(x,this.y+1.58,-s);cam.rotation.set(this.pitch,-this.yaw,0,'YXZ');
    this.furniture.update(cam);
   }else{
   const l=Math.hypot(a,b),speed=(this.localMap.zone===true&&this.localMap.realPace?1.4:5)*(running?1.6:1)/Math.max(1,l),u=Math.sin(this.yaw),v=Math.cos(this.yaw);
   if(!this.free&&(l||this.t))this.t+=dt;
   const oldX=this.x,oldS=this.s;
   if(!this.walker || this.walker.x!==x || this.walker.s!==s)
    this.walker={x,s,vx:0,vs:0};
   Object.assign(this.walker,{y:this.y,v:this.v});
   stepWalker(this.walker,dt,(a*v+b*u)*speed,(b*v-a*u)*speed+(atWharf(s)?beltSpeed(x,s):0),
    covered?0:this.world.groundWeather.slip,(px,ps)=>this.moveAllowed(px,ps),(px,ps)=>this.groundAt(px,ps));
   ({x:this.x,s:this.s,y:this.y,v:this.v}=this.walker);
   x=this.x;s=this.s;spanish=isSpanish(x,s);
   const ground=this.groundAt(x,s);
  // A short stride bob when walking, a longer and quicker one at a run.
  const moved=Math.hypot(x-oldX,s-oldS);
  const pace=moved>.0002&&(l>.06||!beltSpeed(x,s))?1:0;
  if(pace){this.bob+=dt*(running?13.5:9.2);this.stepAudio(moved,running);}
  cam.position.set(x,this.y+1.68+Math.sin(this.bob)*(running?0.045:0.028)*pace,-s);
  cam.rotation.set(this.pitch,-this.yaw,0,'YXZ');
  this.furniture.update(cam);
  }
   x=this.x;s=this.s;spanish=isSpanish(x,s);
   if(!this.free&&!onRiver&&!inEstate&&!bakerStreetAt(x,s)){
    if(!this.cp&&Math.abs(x)<=16.5&&s>=230&&s<245)this.cp=1;
    if(this.cp===1&&Math.abs(x)<=22&&s>=OLYMPIC_STEPS.sStart)this.cp=2;
   if(this.cp===2&&((spanish&&x>=SPANISH_STEPS.xBottom-1.5)||(inStadiumPodium(x,s)&&s>=OLYMPIC_STEPS.sEnd))){this.cp=3;this.done=true;sound('complete');this.release();this.best=Math.min(this.best,this.t);
    this.result.innerHTML=`<small>3 / 3 · WEMBLEY STADIUM &amp; SPANISH STEPS</small>
     <h2>Walk complete</h2><div>${time(this.t)} · Best ${time(this.best)}</div>
     <div class="finish-controls"></div>`;
    const controls=this.result.querySelector('.finish-controls');
    this.buttons.forEach((button,i)=>{
     button.hidden=false;
     const caption=document.createElement('span');
     caption.textContent=(i?'Explore':'Replay')+(this.touch?'':i?' (E)':' (R)');
     controls.append(button,caption);
    });
    this.result.hidden=false;
    if(this.pad)this.pad.hidden=true}
  }
  // The door prompt: what is beside you, and whether F would open it.
  }
   const door=riverLift(x,s,this.upperBridge)??this.estateAction()??(onPitch(x,s)?{label:'Wembley Stadium podium'}:
    Math.abs(x)<7&&Math.abs(s-655)<4?{label:'Wembley Stadium pitch'}:this.interiors.nearDoor(x,s));
  if(door&&!this.bicycle.mounted&&!this.scooters.mounted&&!this.traffic.mounted){
   this.prompt.hidden=false;
   const place=door.address?`${door.label} · ${door.address}`:door.label;
   this.prompt.textContent=this.touch?`Enter ${place}`:`Enter ${place}  ·  F`;
   if(this.doorButton){this.doorButton.hidden=false;this.doorButton.style.backgroundImage='var(--icon-door-open)';this.doorButton.setAttribute('aria-label',`Enter ${door.label}`)}
  }else{
   this.prompt.hidden=true;
   if(this.doorButton)this.doorButton.hidden=true;
  }
  if(this.liftButton)this.liftButton.hidden=true;
  this.bar.hidden=false;
  this.tip.hidden=this.free||this.t>4;
  if(!this.bicycle.mounted&&!this.scooters.mounted&&!this.traffic.mounted&&this.bicycle.near(x,s)){
    this.prompt.hidden=false;this.prompt.textContent=this.touch?'Mount the bicycle':'Press B to mount the bicycle';
    if(this.doorButton)this.doorButton.hidden=true;
   }
   if(this.bikeButton){
    const mounted=this.bicycle.mounted,label=mounted?'Dismount bicycle':'Mount bicycle';
    this.bikeButton.hidden=this.scooters.mounted||this.traffic.mounted||(!mounted&&(!!this.scooters.near(x,s)||!this.bicycle.near(x,s)));
    this.bikeButton.style.backgroundImage=`var(--icon-${mounted?'log-out':'bike'})`;
    this.bikeButton.setAttribute('aria-label',label);
   }
   const scooterNear=!this.traffic.mounted&&!!this.scooters.near(x,s);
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
   const carNear=!!this.traffic.near(x,s);
   if(carNear&&!this.traffic.mounted){this.prompt.hidden=false;this.prompt.textContent=this.touch?'Drive the car':'Press R to drive the car';if(this.doorButton)this.doorButton.hidden=true;}
   if(this.carButton){this.carButton.hidden=!this.traffic.mounted&&!carNear;this.carButton.style.backgroundImage=`var(--icon-${this.traffic.mounted?'log-out':'car-front'})`;this.carButton.setAttribute('aria-label',this.traffic.mounted?'Exit car':'Drive car');}
   if(this.bicycle.mounted||this.scooters.mounted||this.traffic.mounted)this.tip.hidden=false;
   this.bar.hidden=!!this.scooters.mounted||!!this.traffic.mounted;
   if(this.scooterReadout){this.scooterReadout.hidden=!this.scooters.mounted&&!this.traffic.mounted;if(this.scooters.mounted)this.scooterReadout.innerHTML=`<small>SHARED E-SCOOTER</small><strong>${(this.scooters.speed*3.6).toFixed(0)}</strong><span>km/h</span>`;else if(this.traffic.mounted)this.scooterReadout.innerHTML=`<small>UK CAR</small><strong>${Math.abs(this.traffic.speed*2.23694).toFixed(0)}</strong><span>mph</span>`;}
   const bar=this.bar;bar.querySelector('b').textContent=this.free?'Free walk':time(this.t);
  if(atWharf(s)){
   const nearby=this.y<-4?mallStops:surfaceStops;
   const nearest=nearby.reduce((a,b)=>Math.hypot(x-a.x,s-a.s)<Math.hypot(x-b.x,s-b.s)?a:b);
   bar.querySelector('small').textContent=this.y<-4?'CANARY WHARF · B1':'ISLE OF DOGS · E14';
   bar.querySelector('strong').textContent=nearest.name;
   bar.querySelector('section').hidden=true;
   this.syncNavigation();
   return;
  }
  if(riverside(x,s)||bakerStreetAt(x,s)){
   const bLoc=riverside(x,s)?(this.upperBridge?'Glass walkways':riverPlace(x,s)):bakerPlace(x,s)||'Marylebone Road';
   bar.querySelector('small').textContent=riverside(x,s)?'THAMES WALK · CENTRAL LONDON':bLoc==='University of Westminster'?'35 MARYLEBONE ROAD · NW1':'CITY OF WESTMINSTER · ZONE 1';
   if(this.localMap.zone===true&&this.localMap.realPace)bar.querySelector('b').textContent='1.4 m/s';
   const bTitle=bar.querySelector('strong');bTitle.textContent=bLoc;
   bTitle.style.fontSize=bLoc.length>15?'clamp(14px,4.7vw,20px)':'';
   bar.querySelector('section').hidden=true;
   this.syncNavigation();
   return;
  }
  const street=Math.abs(x)>16.5&&!spanish&&!inStadiumPodium(x,s)?streetAt(x,s):'';
  const outlet=street==='London Designer Outlet';
  const hall=street&&!outlet?residenceAt(x,s):'';
  const onOlympicSteps=s>=OLYMPIC_STEPS.sStart&&s<=OLYMPIC_STEPS.sEnd&&Math.abs(x)<=OLYMPIC_STEPS.halfW;
  const onPodium=inStadiumPodium(x,s);
  bar.querySelector('small').textContent=outlet?'LONDON DESIGNER OUTLET':hall?street.toUpperCase():street?'WEMBLEY PARK':spanish?'SPANISH STEPS':onPodium?'WEMBLEY STADIUM':onOlympicSteps?'OLYMPIC STEPS':'WEMBLEY PARK';
  const location=onPitch(x,s)?'Stadium Pitch':hall||street||(spanish?'Spanish Steps':onPodium?'Stadium Concourse':onOlympicSteps?'Olympic Steps':'Olympic Way');
  const title=bar.querySelector('strong');title.textContent=location;
  title.style.fontSize=location.length>15?'clamp(14px,4.7vw,20px)':'';
  let section=bar.querySelector('section');section.hidden=!!this.free||this.done||!!street;
  const steerSide=this.cp>=1&&s>=OLYMPIC_STEPS.sStart-6&&s<OLYMPIC_STEPS.sEnd&&Math.abs(x)<2.2;
  const dx=steerSide?(x>=0?5.5:-5.5)-x:0;
  const ds=this.cp===0?230-s:this.cp===1?OLYMPIC_STEPS.sStart-s:steerSide?0:OLYMPIC_STEPS.sEnd-s;
  section.firstChild.style.transform=`rotate(${Math.atan2(dx,ds)-this.yaw}rad)`;
  section.lastChild.textContent=`${this.cp+1}/3   ${['Fulton Road','Olympic Steps','Spanish Steps / Podium'][this.cp]} · ${Math.ceil(Math.hypot(dx,ds))} m`;
   this.syncNavigation();
   if(hall==='Felda House'){
    bar.querySelector('small').textContent='575 NORTH END ROAD';
   }
 }
 preRender(renderer,camera){
  const onRiver=riverside(this.x,this.s)&&!this.interiors.active&&this.tube.mode==='street';
  const inEstate=!this.interiors.active&&this.tube.mode==='street'&&atWharf(this.s)&&this.y>=-1;
  const extraHidden=this.vfx?.group?[this.vfx.group]:[];
  if(onRiver&&this.thames){
   this.thames.renderReflection(this.root,camera,[...(this.world?.reflectionHidden??[]),...extraHidden],this.game.quality.profile);
  }else if(inEstate&&this.estate){
   this.estate.renderReflection(this.root,camera,[...(this.world?.reflectionHidden??[]),...extraHidden],this.game.quality.profile);
  }else if(!this.interiors.active&&this.tube.mode==='street'){
   this.world?.renderParkReflection(camera,this.root.userData.environment,extraHidden);
  }
 }
 dispose(){this.npcChatter?.dispose();this.captionToast?.dispose();this.radioToast?.dispose();silenceTubeAudio();this.presentation?.dispose();this.thames?.dispose();this.estate?.dispose?.();this.world?.dispose?.();this.world?.stadium.dispose();radioDispose();soundDispose();this.ctrl.abort();this.interiors?.dispose();this.teleport?.dispose();this.localMap?.dispose();this.bicycle?.dispose();this.scooters?.dispose();clearHUD();if(this.surfaces)this.surfaces.dispose()}
}
