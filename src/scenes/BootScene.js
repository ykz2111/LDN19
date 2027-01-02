import {WestTrips} from '../westTrips.js';
import {InHandPhone} from '../phone.js';
import {teleportDestinations} from '../destinations.js';
import {normalizeSpawn} from '../spawnConfig.js';

import { television } from '../television.js';

import {buildThames} from '../thames.js';
import {riverside, floor as riverFloor, lift as riverLift, riverPlace} from '../thamesPlan.js';
import {atWharf,mallStops,surfaceStops,walkable,floor,wharfAction,beltSpeed,gates as wharfGates,origin as wharfOrigin} from '../wharfPlan.js';
import {buildWharf} from '../wharf.js';
import {presentation} from '../presentation.js';
import {tuesdayMode} from '../tuesday.js';
import { stepWalker, stickAxes, WallIndex } from '../physics.js';
import { Shopping, SHOPS } from '../shopping.js';
import { shoppingMenu } from '../shoppingMenu.js';
import { WembleyWalk, walkTime as time } from '../wembleyWalk.js';
import { readPreference, savePreference } from '../quality.js';
import {forecasts} from '../weather.js';
import {SEASONS,DEFAULT_SEASON,resolveSeason} from '../seasons.js';
import { worldEcology, SLEEP_HALF_DAY_SECONDS, SLEEP_REAL_SECONDS } from '../ecology.js';
import {createSeasonalDecorations} from '../seasonalDecorations.js';
import {createSeasonalAudio} from '../seasonalAudio.js';
import {Scene} from '../scene.js';
import {addText,addButton,clearHUD,addToast,hide,label,text,routeReadout,pulse} from '../hud.js';
import {registerIcons} from '../icons.js';
import {Tube, nearbyStation} from '../tube.js';
import {JUB_STOPS, WEMBLEY_INDEX, NORTH_GREENWICH_INDEX} from '../railPlan.js';
import {levelDirectory} from '../levelDirectory.js';
import {Interiors,DOORS,TOURS} from '../interiors.js';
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
import {retailParkWalk,inRetailPark,retailParkPlace,RETAIL_LABEL} from '../retailParkPlan.js';
import {BAKER,bakerStreetAt,bakerPlace,bakerBlocked} from '../bakerStreet.js';
import {BakerUnderpass,subwayEntry} from '../bakerUnderpass.js';
import {brookBlockedAt} from '../brookPlan.js';
import {soundDispose, sound, soundUnlock, soundAttachListener, soundTick, soundPosition, soundAmbient, soundWindowMix, soundLoop, soundUpdate, soundStop, soundFootstep} from '../sounds.js';
import {radioContext, radioPlayback, radioUnlock, radioDispose, radioCycle, radioUpdate, radioStation, radioSpeaker, radioPhoneActive} from '../radio.js';
import {venueMusicPlace, venueMusicPlay, venueMusicStop, venueMusicHear, venueMusicUnlock, venueMusicDispose, speakersFor, roomSpeakerWorld, VENUE_LABEL} from '../venueMusic.js';
import {silenceTubeAudio} from '../tubeAudio.js';
import {haptic} from '../haptics.js';
import {WorldPopulation} from '../population.js';
import {createProceduralVfx} from '../vfx.js';
import {createSkyLife} from '../skyLife.js';
import {classifyPlace,belowDeck} from '../place.js';
import {createFestive} from '../festive.js';
import {NpcChatter} from '../npcChatter.js';
import {parkAt, parkFloor, paths as parkPaths, nearLine} from '../regentsPlan.js';
const walkTip = touch => touch ? 'Stick to walk · Tap ⚡ to sprint · Drag to look' : 'WASD to walk · Shift toggles sprint · Drag to look';
const BIKE_CORNERS=[[-1,-1],[1,-1],[-1,1],[1,1],[0,0]];
export class BootScene extends Scene {
 /// The optional second argument is the spawn set-up's pick from the load
 /// screen (see src/spawnConfig.js); without it the visit starts as before.
 constructor(game,spawn=null){
  super(game);
  this.spawn=spawn;
 }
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
   this.wallIndex=new WallIndex(this.walls);
   this.population=new WorldPopulation(this.root,this.wallIndex);
   this.vfx=createProceduralVfx(this.root,(x,s)=>this.groundAt(x,s));
   this.skyLife=createSkyLife(this.root);
   this.bicycleCanRide=(x,s,yaw)=>this.rideAllowed(x,s,yaw,.42,1.05);
    this.scooterCanRide=(x,s,yaw)=>this.rideAllowed(x,s,yaw,.25,.62);
   
  registerIcons(['rotate-ccw','footprints','arrow-up','door-open','log-out','zap','bike','car-front','bed-double','cooking-pot','moon','sun','gift','radio',...SEASONS.map(season=>season.icon),...forecasts.map(f=>f.icon)]);
  const touch=matchMedia('(any-pointer: coarse)').matches;
  this.touch=touch;
  const readout=routeReadout();
  this.bar=readout.bar;this.showRoute=readout.show;
  this.showRoute('WEMBLEY PARK','Olympic Way',time(0));
  this.tip=addText(walkTip(touch));this.tip.className='tip';
  this.reducedMotion=matchMedia('(prefers-reduced-motion: reduce)');
  this.prompt=addText('');this.prompt.className='prompt';this.prompt.hidden=true;
   this.scooterReadout=addText('');this.scooterReadout.className='scooter-speed';this.scooterReadout.innerHTML='<small>SHARED E-SCOOTER</small><strong>0</strong><span>km/h</span>';this.scooterReadout.hidden=true;
  this.result=addText('');this.result.className='result';
  this.buttons=['rotate-ccw','footprints'].map((icon,i)=>addButton({icon,className:`hud-button finish-action ${i?'finish-action--explore':'finish-action--replay'}`,label:i?'Explore freely':'Replay',onPress:()=>this.choose(i)}));
  this.keys=new Set();this.ctrl=new AbortController();const on=(el,n,f)=>el.addEventListener(n,f,{signal:this.ctrl.signal});
  on(window,'keydown',()=>{radioUnlock();venueMusicUnlock();});
  on(window,'pointerdown',()=>{radioUnlock();venueMusicUnlock();});
  on(window,'click',()=>{radioUnlock();venueMusicUnlock();});
  on(window,'keydown',e=>{
   soundUnlock();
   if(this.sleeping){e.preventDefault();return}
   if(e.defaultPrevented||e.target?.isContentEditable||/^(INPUT|TEXTAREA|SELECT)$/.test(e.target?.tagName||''))return;
   if(e.code==='KeyH'&&!e.altKey&&!e.ctrlKey&&!e.metaKey&&this.phone?.available){
    e.preventDefault();if(!e.repeat)this.phone.toggle();return;
   }
   if(this.phone?.visible && this.phone.key(e)){e.preventDefault();return;}
   if((e.code==='Enter'||e.code==='Space')&&e.target instanceof HTMLButtonElement){
    if(e.repeat)e.preventDefault();
    return;
   }
   if(this.levelMenu){this.levelMenu.key(e);return;}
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
    if(e.code==='Delete'||e.code==='Backspace'){e.preventDefault();if(!e.repeat)this.localMap.clearRoute();return}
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
   if(e.code==='Escape'&&!this.done){e.preventDefault();if(!e.repeat)this.presentation.open();return}
   if(e.code==='KeyG'){e.preventDefault();if(!e.repeat)this.setTeleportOpen(true);return}
   if(this.done){
    if(['KeyR','KeyE','Enter','Space'].includes(e.code)){e.preventDefault();if(!e.repeat)this.choose(e.code==='KeyE'?1:0)}
    return;
   }
   if(e.code==='KeyI'&&!e.altKey&&!e.ctrlKey&&!e.metaKey){e.preventDefault();if(!e.repeat)this.shopping.open();return}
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
   if(e.code==='KeyX'){e.preventDefault();if(!e.repeat)this.cycleSeason();return}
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
    if(this.interiors?.nearLift){this.usePublicAccess();return;}
   }
   if(!e.repeat)this.keys.add(e.code)});
  on(window,'keyup',e=>this.keys.delete(e.code));on(window,'blur',()=>this.release());
   on(document,'visibilitychange',()=>{if(document.hidden){this.release();this.npcChatter?.stop();this.radioToast?.hide();}});
  const canvas=this.game.renderer.domElement;
  on(canvas,'pointerdown',e=>{soundUnlock();if(this.look!=null||this.paused||this.sleeping)return;canvas.setPointerCapture(e.pointerId);this.look=e.pointerId;this.lx=e.clientX;this.ly=e.clientY});
  on(canvas,'pointermove',e=>{if(e.pointerId!==this.look)return;this.yaw+=(e.clientX-this.lx)*.006;this.pitch=Math.max(-1.35,Math.min(1.35,this.pitch-(e.clientY-this.ly)*.005));this.lx=e.clientX;this.ly=e.clientY});
  const endPointer=['pointerup','pointercancel','lostpointercapture'];
  for(const type of endPointer)on(canvas,type,e=>{if(e.pointerId===this.look)this.look=null});
  if(touch){const pad=this.pad=addText('');pad.className='pad';pad.innerHTML='<div></div>';
   const move=e=>{
    if(this.id!==e.pointerId)return;
    const r=pad.getBoundingClientRect(),radius=Math.min(r.width,r.height)/3;
    [this.ax,this.az]=stickAxes(e.clientX-r.left-r.width/2,r.top+r.height/2-e.clientY,radius);
    pad.firstChild.style.transform=`translate(${radius*this.ax}px,${-radius*this.az}px)`;
   };
   on(pad,'pointerdown',e=>{if(this.id!=null)return;this.id=e.pointerId;pad.setPointerCapture(this.id);move(e)});
   on(pad,'pointermove',move);
   for(const type of endPointer)on(pad,type,e=>{if(e.pointerId===this.id)this.center()});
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
   else this.usePublicAccess();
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
  this.season=DEFAULT_SEASON;
  this.seasonDecorations=createSeasonalDecorations(this.root);
  this.seasonDecorations.setSeason(this.season);
  this.seasonAudio=createSeasonalAudio(this.season);
  this.seasonButton=addButton({className:'hud-button season-toggle',label:'Change season',onPress:()=>this.cycleSeason()});
  this.seasonButton.setAttribute('aria-keyshortcuts','X');
  this.seasonLabel();
  this.weatherButton=addButton({className:'hud-button weather-toggle',label:'Change weather',onPress:()=>this.cycleWeather()});
  this.festive=createFestive();
  this.festive.decorateLamps(world.festiveWorld,this.furniture.lamps);
  for(const s of [18,118,244,426,548]){
   const span=this.festive.attachTo(world.festiveWorld,'street');
   span.position.set(0,this.groundAt(0,s),-s);
  }
  for(const [x,s,scale] of [[23,535,1.26],[10.2,47,.89],[BAKER.uniDoorX+7.65,BAKER.uniFront-4.95,.65]]){
   const tree=this.festive.attachTo(world.festiveWorld,'tree',{scale});
   tree.position.set(x,this.groundAt(x,s),-s);
  }
  this.radioButton=addButton({icon:'radio',label:'Tune radio',className:'hud-button radio-toggle',onPress:()=>this.cycleRadio()});
  this.radioButton.setAttribute('aria-keyshortcuts','T');
  this.radioButton.hidden=true;
  this.festive.attachTo(world.festiveWorld,'m35').position.set(BAKER.uniDoorX,0,-BAKER.uniFront);
  this.festiveButton=addButton({icon:'gift',className:'hud-button festive-toggle',label:'Christmas decorations off',onPress:()=>{
   this.selectSeason(this.festive.enabled?DEFAULT_SEASON:'christmas');
  }});
  this.sleepButton=addButton({className:'hud-button sleep-toggle',icon:'bed-double',label:'Sleep',onPress:()=>this.sleep()});
  this.sleepButton.hidden=true;
  this.sleepButton.setAttribute('aria-keyshortcuts','Z');
  this.weatherButton.setAttribute('aria-keyshortcuts','C');
  this.weatherLabel();
  this.restScreen=addText('');this.restScreen.className='rest-screen';this.restScreen.hidden=true;
  this.restScreen.setAttribute('role','status');
  this.foot=this.bob=this.bobWeight=0;this._baseFov=52;this._fovOffset=0;this._trauma=0;this._feelTime=0;
  this._lastAmbient=null;this._lastRadio=null;this._radioContext=null;this.currentFootSurface='pavement';
  this.captionToast=addToast();
  this.radioToast=addToast({className:'caption-toast radio-caption'});
  this.npcChatter=new NpcChatter({camera:this.game.camera,onCaption:opts=>this.captionToast.show(opts),onClear:()=>this.captionToast.hide()});
  this.walk=new WembleyWalk(readPreference('walk.splits'),value=>savePreference('walk.splits',value));
  this.groceries=new Shopping(readPreference('shopping.v1'),value=>savePreference('shopping.v1',value));
  this.choose(0);
  this.tube=new Tube(this,on);
  this.tube.street.push(this.bicycle.rack,this.bicycle.bike,...this.scooters.items.map(item=>item.group));
  this.interiors=new Interiors(this.root,this.surfaces,this.tube);
  this.interiors.mobile=this.game.quality.profile.mobile;
  this.interiors.setFestive(this.festive);
  this.localMap=new LocalMap(this.bicycle,open=>this.setMapOpen(open),touch,this.walls);
  this.destinations=teleportDestinations();
  this.teleport=new TeleportMenu(this.destinations,touch,open=>this.setTeleportOpen(open),(id,destination)=>this.teleportTo(id,destination));
  this.shopping=shoppingMenu(this);
  this.tuesday=tuesdayMode(this);
  this.presentation=presentation(this);
  this.phone=new InHandPhone(this);
  this.restoreSleepSave();
  this.shopping.sync(true);
  this.applySpawnChoice(this.spawn,this.restoredRoom);
 }
 restoreSleepSave(){
  this.restoredRoom=false;
  let saved;try{saved=JSON.parse(localStorage.getItem('ldn19.sleep')||'null')}catch{return}
  if(!saved||!Number.isInteger(saved.weatherIndex)||saved.weatherIndex<0||saved.weatherIndex>=forecasts.length||!saved.suiteId||!saved.buildingId||!Number.isFinite(saved.pose?.x)||!Number.isFinite(saved.pose?.s))return;
  const door=DOORS.find(item=>item.id===saved.buildingId);
  if(!door||!TOURS[saved.buildingId]?.some(room=>room.id===saved.suiteId))return;
  try{
   this.weatherIndex=saved.weatherIndex;this.world.setWeather(forecasts[this.weatherIndex]);this.weatherLabel();
   this.season=this.seasonDecorations.setSeason(saved.season??(saved.festive?'christmas':DEFAULT_SEASON));
   if(saved.ecology)worldEcology.restore(saved.ecology);
   else worldEcology.setTargetSeason(this.season);
   this.seasonAudio.dispose();this.seasonAudio=createSeasonalAudio(this.season);this.seasonLabel();
   this.setFestive(this.season==='christmas'||!!forecasts[this.weatherIndex].snow);
   this.setEvening(!!saved.evening);this.world.restoreWeatherCoverage(saved.coverage);
   // A restored room must return to its own street, not the station spawn.
   this.x=door.x;this.s=door.s;this.y=this.groundAt(this.x,this.s);
   this.walk.practice=true;
   this.enterBuilding(saved.buildingId);
   if(!this.enterAccommodationRoom(saved.suiteId)){this.leaveBuilding();return}
   this.interiors.x=saved.pose.x;this.interiors.s=saved.pose.s;this.yaw=saved.pose.yaw||0;this.pitch=saved.pose.pitch||0;
   this.resetView();this.syncNight();
   this.restoredRoom=true;
  }catch{this.leaveBuilding?.()}
 }
 setFestive(on){
  this.festive.setEnabled(on);this.festive.update(0,this.evening);
  this.festiveButton.setAttribute('aria-pressed',String(!!on));
  this.festiveButton.setAttribute('aria-label','Christmas decorations');
  this.festiveButton.title=on?'Christmas decorations on':'Christmas decorations off';
 }
 center(){this.ax=this.az=0;this.id=null;if(this.pad)this.pad.firstChild.style.transform='none'}
 release(){
  // Shared by travel, directories, vehicle changes, doors and focus loss.
  this.phone?.hide();
  const canvas=this.game?.renderer?.domElement;
  if(this.id!=null&&this.pad?.hasPointerCapture(this.id))this.pad.releasePointerCapture(this.id);
  if(this.look!=null&&canvas?.hasPointerCapture(this.look))canvas.releasePointerCapture(this.look);
  this.center();this.keys.clear();this.look=null;this.walker=null;
 }
 setSprint(on){
  this.sprinting=!!on;
  this.sprintButton?.setAttribute('aria-pressed',String(this.sprinting));
  this.showSprint();
 }
 showSprint(){
  const mode=this.tube?.mode;
  const walking=(mode==='street'||mode==='platform'||mode==='heritage'||mode==='precinct')&&
   !this.done&&!this.sleeping&&!this.bicycle.mounted&&!this.scooters.mounted&&!this.traffic.mounted;
  hide(this.sprintButton,!walking);
  hide(this.sprintBadge,!walking||!this.sprinting);
 }
  setMapOpen(open){if(!this.localMap||open===this.localMap.isOpen)return;if(open){this.phone?.hide();this.release();haptic('tick')}this.localMap.setOpen(open)}
  setTeleportOpen(open){if(!this.teleport||open===this.teleport.isOpen)return;if(open){this.phone?.hide();if(this.localMap?.isOpen)this.setMapOpen(false);this.release();haptic('tick')}this.teleport.setOpen(open)}
  /// The load screen's spawn pick: a place from the shared travel directory
  /// plus the time of day, season and weather the visit opens in. Applied
  /// after the sleep save so an explicit choice always wins over an old room.
  applySpawnChoice(request,restored=false){
   if(!request)return false;
   const pick=normalizeSpawn(request,this.destinations);
   if(!pick.spawnId)return false;
   this.selectSeason(pick.season);
   this.weatherIndex=pick.weatherIndex;
   this.world.setWeather(forecasts[this.weatherIndex]);
   this.setFestive(this.season==='christmas'||!!forecasts[this.weatherIndex].snow);
   this.weatherLabel();
   this.setEvening(pick.evening);
   // A fresh station choice starts a ranked walk even if an old sleep save
   // briefly restored a room. Unwind that room, then reset the walk clock.
   if(pick.spawnId==='street-station'){
    if(restored){
     if(!this.teleportTo(pick.spawnId,pick.destination))return false;
     this.choose(0);
    }
    return true;
   }
   if(this.teleportTo(pick.spawnId,pick.destination))return true;
   return this.teleportTo('street-station',this.teleport.destination('street-station'));
  }
  /// Teleport to a street point, a reception or one of the open courtyards. Any
  /// current mode (building, tour, ride, train or finished walk) is unwound first
  /// so the destination always starts from a clean walking state.
  teleportTo(id,destination=this.teleport?.destination(id)){
   if(!destination||this.sleeping)return false;
   this.phone?.hide();
   this.npcChatter?.stop();this.foot=0;
   if(this.shopping?.dialog.open)this.shopping.dialog.close();
   sound('teleport');
   this.release();
   if(this.teleport?.isOpen)this.teleport.setOpen(false);
   if(this.localMap?.isOpen)this.setMapOpen(false);
   if(this.done)this.choose(1);
   this.walk.practice=true;
   if(this.bicycle?.mounted)this.toggleBicycle();
   if(this.scooters?.mounted)this.toggleScooter();
   if(this.traffic?.mounted)this.toggleCar();
   if(this.tube?.mode!=='street')this.tube.exitToStreet();
   if(this.interiors?.active)this.leaveBuilding();
   this.game.cameraHistory.cut();
   this.underpass?.close();
   this.west?.close();
   if(destination.type==='underpass'){
    this.underpass??=new BakerUnderpass(this);
    this.underpass.start(destination.entry||'chiltern');
    return true;
   }
   if(destination.type==='west'){
    this.west??=new WestTrips(this);
    this.west.start(destination,!!destination.returning);
    return true;
   }
   if(destination.type==='precinct'){
    if(!this.tube.enterAt(destination.stop))return false;
    return this.tube.enterPrecinct(destination.precinct,destination);
   }
   if(destination.type==='venue'){
    this.enterBuilding(destination.id);
    return true;
   }
   if(destination.type==='street'){
    this.upperBridge=false;this.x=destination.x;this.s=destination.s;this.y=atWharf(this.s)?0:this.groundAt(this.x,this.s);this.v=0;
    this.yaw=destination.yaw||0;this.pitch=0.02;this.bob=0;this.release();
    // District culling and streaming run before the walking camera tick. Seed
    // them at the arrival point, not at the last frame's street or interior.
    this.game.camera.position.set(this.x,this.y+1.68,-this.s);
    this.tube.update(0,0,0);
    return true;
   }
   if(!destination.door)return false;
   this.x=destination.door.x;this.s=destination.door.s;this.y=0;this.v=0;this.yaw=0;this.pitch=0.02;
   soundPosition('doorOpen',destination.door.x,destination.door.s,0);
   this.enterBuilding(destination.building,destination.landing);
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
  syncVenueMusic(place){
   if(!place||radioPhoneActive()){
    if(this._venueId!=null)venueMusicStop();
    this._venueId=null;return;
   }
   if(place.id!==this._venueId){
    this._venueId=place.id;
    venueMusicPlay(place.id);
    this.radioToast.show({kicker:'Speakers',text:VENUE_LABEL,duration:3200});
   }
   const speakers=place.kind==='room'?this.roomSpeakerWorld():speakersFor(place.id);
   const ear=this.interiors.active?this.interiors.cameraPosition():{x:this.x,y:this.y,z:-this.s};
   if(this.interiors.active)ear.y+=(this.interiors.active.spec.entry?.eye??1.66);
   else ear.y+=1.68;
   venueMusicHear(ear,speakers,{duck:this.npcChatter?.playing?.4:1,paused:document.hidden||!!this.sleeping});
  }
  roomSpeakerWorld(){
   const room=this.interiors.active, locals=room?.group.userData.venueSpeakers;
   if(!locals)return [];
   return locals.map(local=>roomSpeakerWorld(this.interiors.origin,this.interiors.rot,this.interiors.floorY,local));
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
   if(this.west?.active)return this.west.ambience();
   const mode=this.tube?.mode;
   if(mode&&mode!=='street'){
    if(mode==='precinct'){
     const zone=this.tube.placeZone || 'street';
     const place=this.tube.place?.id;
     if(zone==='street'&&place?.startsWith('heathrow'))return 'airport';
     if(place==='paddington')return 'rail-shed';
     if(place==='northwick'&&(zone==='park'||zone==='courtyard'))return 'campus';
     return zone;
    }
    if(mode==='platform'||mode==='heritage'||mode==='board')return 'platform';
    return mode==='exit'?'platform':'train';
   }
   if(room){
    const spec=room.spec,id=this.interiors.activeId;
    if(this.interiors.inCourtyard)return 'courtyard';
    if(spec.amenity)return 'student';
    if(spec.suite)return 'suite';
    if(id==='greenwich'||spec.kind==='arena')return 'o2';
    if(id==='station'||spec.train)return 'station';
    if(id==='troubadour'||spec.kind==='cinema'||id==='wembley-arena')return 'theatre';
    if(id==='ambika')return 'gallery';
    if(spec.kind==='library')return 'library';
    if(spec.kind==='food'||id==='mcdonalds'||id==='outlet-wagamama'||id==='outlet-prezzo'||id==='outlet-treatz')return 'dining';
    if(id?.startsWith('westminster'))return 'student';
    if(id==='boxpark')return 'boxpark';
    if(id==='market')return 'market';
    if(id==='novotel')return 'hotel';
    if(spec.outlet||spec.kind==='shops')return 'outlet';
    if(id==='butlers'||id==='sainsburys'||id==='quadrant'||id==='lidl')return 'retail';
    return 'hall';
   }
   if(onRiver)return 'thames';
   if(onPitchNow)return 'pitch';
   if(atWharf(this.s))return this.y<-1?'wharf-mall':'wharf';
   if(bakerStreetAt(this.x,this.s)&&parkAt(this.x,this.s))return 'park';
   if(this.x>185&&this.x<300&&this.s>520&&this.s<610)return 'arena';
   if(streetName==='London Designer Outlet')return 'outlet-avenue';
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
   const spec=room?.spec;
   if(spec?.floor?.includes('wood')||spec?.amenity)return 'wood';
   if(room){
    const {x,s,activeId}=this.interiors;
    if(spec.floorBreak!=null)return x<spec.floorBreak?'tile':'wood';
    if(spec.hotel)return x<.10&&s<2.38?'tile':'wood';
    if(activeId==='scape-bronze-studio'&&s<2.018&&x<-.015+Math.min(0,.455-s)*.313)return 'tile';
    if(spec.bath&&s>=0&&Math.abs(x)<=spec.width/2){
     if(s<spec.bath.end&&(spec.bronze?x<spec.bath.partition:x>spec.bath.partition))return 'tile';
     if(spec.bronze)return s<spec.bath.end?'wood':'carpet';
    }
    if(spec.carpet&&!(this.interiors.currentZone||'').includes('Kitchen'))return 'carpet';
   }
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
   this.game.cameraHistory.cut();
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
   this.setFestive(this.season==='christmas'||!!forecasts[this.weatherIndex].snow);
   const next=forecasts[this.weatherIndex];
   sound(next.wet?'rainSwell':next.snow?'windSwell':'weather');
   this.weatherLabel();
   this.game.cameraHistory.cut();
  }
  seasonLabel(){
   const mode=SEASONS.find(entry=>entry.id===this.season)||SEASONS.find(entry=>entry.id===DEFAULT_SEASON);
   const button=this.seasonButton;
   if(!button||!mode)return;
   button.textContent=mode.label;
   button.style.backgroundImage=`var(--icon-${mode.icon})`;
   button.title=this.touch?`${mode.label} · Tap to change season`:`${mode.label} · X to change season`;
   button.setAttribute('aria-label',button.title);
  }
  cycleSeason(){
   if(this.tube?.mode!=='street'||(this.interiors?.active&&!this.interiors.inCourtyard))return false;
   const current=SEASONS.findIndex(entry=>entry.id===this.season);
   return this.selectSeason(SEASONS[(current+1)%SEASONS.length].id);
  }
  selectSeason(requested){
   const id=resolveSeason(requested,this.seasonDecorations.available);
   const mode=SEASONS.find(entry=>entry.id===id)||SEASONS.find(entry=>entry.id===DEFAULT_SEASON);
   this.season=id;
   worldEcology.setTargetSeason(id);
   this.seasonDecorations.setSeason(id);
   this.setFestive(id==='christmas');
   const forecastIndex=forecasts.findIndex(entry=>entry.label===mode.forecast);
   if(forecastIndex>=0){
    this.weatherIndex=forecastIndex;
    this.world.setWeather(forecasts[forecastIndex]);
    this.weatherLabel();
   }
   this.seasonAudio.select(id);
   this.seasonLabel();
   this.game.cameraHistory.cut();
   return true;
  }
  sleep(){
   if(this.sleeping||!this.interiors.nearBed||this.teleport.isOpen||this.localMap.isOpen)return;
   this.phone?.hide();
   this.npcChatter.stop();
   // Preserve the active visit context before transitioning into rest.
   sound('sleep');
   try{localStorage.setItem('ldn19.sleep',JSON.stringify({suiteId:this.interiors.activeId,buildingId:this.interiors.parentId,pose:{x:this.interiors.x,s:this.interiors.s,yaw:this.yaw,pitch:this.pitch},weatherIndex:this.weatherIndex,season:this.season,evening:this.evening,festive:this.festive.enabled,ecology:worldEcology.snapshot(),coverage:this.world.groundWeather.snapshot()}))}catch{}
   this.release();
   this.sleeping={elapsed:0,evening:!this.evening};
   this.restScreen.hidden=false;
   this.restScreen.style.opacity='0';
   this.restScreen.textContent=this.evening?'Sleeping until morning…':'Sleeping until evening…';
  }
  updateSleep(dt){
   const rest=this.sleeping;
   const sleepDt=Math.min(Math.max(0,dt),Math.max(0,SLEEP_REAL_SECONDS-rest.elapsed));
   const forecast=forecasts[this.weatherIndex];
   worldEcology.advance(sleepDt*SLEEP_HALF_DAY_SECONDS/SLEEP_REAL_SECONDS,{snow:!!forecast.snow||this.festive.enabled,wet:!!forecast.wet});
   rest.elapsed+=sleepDt;
   const t=rest.elapsed;
   this.restScreen.style.opacity=String(Math.max(0,Math.min(1,t*3,(1.8-t)*2)));
   if(t>=.65&&rest.evening!==this.evening){
    this.setEvening(rest.evening);
    const toppedUp=!rest.evening&&this.groceries.morning();
    this.restScreen.textContent=rest.evening?'Good evening':toppedUp?'Good morning · Grocery budget refilled':'Good morning';
   }
   if(t>=SLEEP_REAL_SECONDS-1e-9){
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
   this.world.setNightVisible(this.evening&&street&&!belowDeck(this.s,this.y));
   hide(this.timeButton,!(street||court));
   hide(this.weatherButton,!(street||court));
   hide(this.seasonButton,!(street||court));
   hide(this.sleepButton,!this.interiors?.nearBed);
   this.localMap?.toggleButton.classList.toggle('indoors',!street);
   this.shopping?.sync();
   if(!this.sleepButton.hidden){
    const caption=(this.touch?'':'Z · ')+(this.evening?'Sleep until morning':'Sleep until evening');
    text(this.sleepButton,caption);
    label(this.sleepButton,caption);
   }
  }
  syncNavigation(){
   const map=this.localMap;
   map.update(this.x,this.s,this.yaw,false,this.y);
   const guide=map.guidance;
   const checkpoint=!map.zone&&!map.destination&&!this.free&&!this.done ? this.walk.target(this.x,this.s) : null;
   map.minimap.update(map.player,map.route,checkpoint);
   if(guide)this.showRoute('NAVIGATION',guide.name,`${Math.ceil(guide.distance)} m`,guide.distance<2?'Arrived':'Local street route',guide.arrowRotation*Math.PI/180);
   return !!guide;
  }
 get t(){return this.walk.elapsed}
 get cp(){return this.walk.cp}
 get best(){return this.walk.best?.[2]??Infinity}
 choose(free){
  this.phone?.hide();
  this.west?.close();
  this.world.stadium.reset();this.release();this.done=false;this.setSprint(false);
  this.free=free;this.result.hidden=true;this.buttons.forEach(b=>b.hidden=true);
  if(this.pad)this.pad.hidden=false;
  if(this.interiors?.active)this.leaveBuilding();
  this.tip.hidden=!!free;this.tip.textContent=walkTip(this.touch);
  this.foot=this.bob=this.bobWeight=0;
  if(!free){
   this.walk.reset();
   this.localMap?.clearRoute();
   this.x=0;this.s=0;this.y=5;this.v=this.yaw=0;this.pitch=.055;
   this.game.cameraHistory.cut();
  }
 }
 finishWalk(){
  this.phone?.hide();
  const run=this.walk;
  this.done=true;this.release();sound('complete');haptic('impact');
  const record=run.practice||!run.best?'Practice · Not ranked':run.newBest?'Personal best':`Best ${time(this.best)}`;
  const splits=run.names.map((name,i)=>`<li><span>${name}</span><b>${time(run.splits[i])}</b><em>${run.delta(i)}</em></li>`).join('');
  this.result.innerHTML=`<small>WEMBLEY PARK · 3 / 3</small><h2>Walk complete</h2>
   <div>${record}</div><ol class="walk-splits">${splits}</ol><div class="finish-controls"></div>`;
  const controls=this.result.querySelector('.finish-controls');
  this.buttons.forEach((button,i)=>{
   button.hidden=false;
   const caption=document.createElement('span');
   caption.textContent=(i?'Explore':'Replay')+(this.touch?'':i?' (E)':' (R)');
   controls.append(button,caption);
  });
  this.result.hidden=false;
  if(this.pad)this.pad.hidden=true;
  this.buttons[0].focus({preventScroll:true});
 }
 /// Pressing the action control: through a door, out of a room, or down to the
 /// platforms from the ticket hall.
 estateAction(){
   const access=atWharf(this.s)&&wharfAction(this.x,this.s,this.y);
   if(access)return access;
   const entry=subwayEntry(this.x,this.s);
   if(entry)return {label:entry==='station'?'subway to University of Westminster':'subway to Baker Street station',entry};
   const tubeStop=nearbyStation(this);
   if(tubeStop!=null&&tubeStop!==WEMBLEY_INDEX)return {label:JUB_STOPS[tubeStop]+' · Underground platforms',tubeStop};
 }
 interact(){
  this.phone?.hide();
  if(this.west?.active)return this.west.action();
  if(this.underpass?.active)return this.underpass.action();
  if(this.bicycle.mounted||this.scooters.mounted||this.traffic.mounted||this.done)return;
   if(this.tuesday?.handleAction())return;
  if(riverLift(this.x,this.s,this.upperBridge)&&!this.interiors.active){
   this.upperBridge=!this.upperBridge;
   this.x=this.x<-14580?-14584:-14576;
   this.s=this.s<6020?5989:6051;
   this.y=this.groundAt(this.x,this.s);this.v=0;this.walker=null;
   this.yaw=this.s<6020?0:Math.PI;
   this.liftAudio();this.game.cameraHistory.cut();this.game.postfx?.reset();return;
  }
  if(!this.interiors.active&&this.tube.mode==='street'){
    const action=this.estateAction();
    if(action){
      if(action.entry){
       this.underpass??=new BakerUnderpass(this);
       this.underpass.start(action.entry);
       return;
      }
      if(action.tubeStop!=null)return this.tube.enterAt(action.tubeStop);
      if(action.dest)return this.teleportTo(action.dest);
      const changedFloor=action.y!==this.y;
      Object.assign(this,{x:action.x,s:action.s,y:action.y,v:0,walker:null,yaw:Math.PI});
      if(changedFloor)this.liftAudio();
      this.game.cameraHistory.cut();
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
 usePublicAccess(){
  this.phone?.hide();
  const access=this.interiors?.nearLift;
  if(!access||this.levelMenu)return false;
  if(!access.group)return this.takeWestminsterLift(access);
  this.release();
  this.levelMenu=levelDirectory(access.group,this.liftButton,this.touch,
    stop=>this.takeWestminsterLift(stop),()=>{this.levelMenu=null;this.release();},this.interiors.campusStop?.id);
  return true;
 }
 takeWestminsterLift(lift=this.interiors?.nearLift){
  if(!lift||this.done||this.bicycle.mounted||this.scooters.mounted||this.traffic.mounted)return false;
  const stairs=lift.stair || lift===this.interiors.active.spec.stairs;
  const yaw=this.interiors.takeLift(lift);
  if(yaw==null)return false;
  if(lift.door)sound('doorInterior');
  else if(stairs)soundFootstep('tile');
  else this.liftAudio();
  this.foot=0;this.yaw=yaw;this.pitch=lift.arrivalPitch??.02;this.bob=0;this.release();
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
    this.tip.textContent=walkTip(this.touch);
    this.tip.hidden=this.free||this.t>4;
    return true;
   }
   if(this.tube?.mode!=='street'||this.interiors?.active||!this.bicycle.near(this.x,this.s))return false;
   soundPosition('mount',this.x,this.s,0);
   const pose=this.bicycle.mount();
   if(pose)soundLoop('bikeFreewheel','bike','sfx',0.001);
   this.walk.practice=true;
   this.x=pose.x;this.s=pose.s;this.y=this.groundAt(this.x,this.s);this.v=0;this.yaw=pose.yaw;this.bob=0;this.pitch=.055;
   this.tip.textContent=this.touch?'Stick up pedal · back brake · left/right steer · release to coast':'W pedal · S brake · A/D steer · release to coast · B dismount';
   this.tip.hidden=false;
   return true;
  }
  enterAccommodationRoom(id=this.interiors?.roomTour,courtDoor=null){
   if(this.done||this.bicycle.mounted||this.scooters.mounted||this.traffic.mounted||this.localMap?.isOpen||!id||(this.interiors?.inCourtyard&&!courtDoor))return false;
   this.phone?.hide();
   const yaw=this.interiors.enterSuite(id,courtDoor,{yaw:this.yaw,pitch:this.pitch});if(yaw==null)return false;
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
   this.phone?.hide();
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
   this.phone?.hide();
   const pose=this.interiors.leaveSuite();if(!pose)return false;
   this.suiteReturn.hidden=true;
   sound('doorInterior');
   const toCourt=this._fromCourtDoor;this._fromCourtDoor=false;
   this.bar.classList.remove('suite','representative');this.tip.classList.remove('suite');
   this.resetView();
   this.yaw=pose.yaw;this.pitch=pose.pitch;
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
 }
 toggleScooter(){
   if(this.done||this.bicycle.mounted||this.traffic.mounted)return false;
   this.release();
   if(this.scooters.mounted){
    soundStop('scooter',0.18);
    soundPosition('dismountScooter',this.scooters.x,this.scooters.s,0);
    const pose=this.scooters.dismount(this.groundAt(this.scooters.x,this.scooters.s),(x,s)=>this.allowed(x,s));
    this.x=pose.x;this.s=pose.s;this.y=this.groundAt(this.x,this.s);this.v=0;this.yaw=pose.yaw;this.bob=0;this.pitch=0.055;
    this.tip.textContent=walkTip(this.touch);
    this.tip.hidden=this.free||this.t>4;return true;
   }
   if(this.tube?.mode!=='street'||this.interiors?.active||!this.scooters.near(this.x,this.s))return false;
   soundPosition('mountScooter',this.x,this.s,0);
   const pose=this.scooters.mount(this.x,this.s);if(!pose)return false;
   soundLoop('scooterWhirr','scooter','sfx',0.001);
   this.walk.practice=true;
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
    this.tip.textContent=walkTip(this.touch);
    this.tip.hidden=this.free||this.t>4;
    return true;
   }
   const car=this.traffic.mount(this.x,this.s);if(!car)return false;
   this.walk.practice=true;
   soundPosition('carDoor',car.x,car.s,0);
   soundLoop('carIdle','car','sfx',0.001);
   this.x=car.x;this.s=car.s;this.y=this.groundAt(car.x,car.s);this.yaw=car.yaw;this.pitch=-.17;this.v=0;
   this.tip.textContent=this.touch?'Stick up accelerate · down brake/reverse · left/right steer · car button exit':'W accelerate · S brake/reverse · A/D steer · R exit car';
   this.tip.hidden=false;return true;
  }
  enterBuilding(id,landing){
  this.phone?.hide();
   this._greenwichReturnToTube=false;
   sound(this.doorSoundFor(id));
   if(this.bikeButton)this.bikeButton.hidden=true;
   if(this.scooterButton)this.scooterButton.hidden=true;
   if(this.carButton)this.carButton.hidden=true;
  this.yaw=this.interiors.enter(id,this.x,this.s,this.yaw,landing);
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
  this.phone?.hide();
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
  this.tip.textContent=walkTip(this.touch);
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
  this.game.cameraHistory.cut();
 }
 resize(w,h){
  this.phone?.resize(w,h);
  const c=this.game.camera, touring=this.interiors?.active?.spec.suite;
  // Architectural perspective (52 deg vertical desktop, 68 deg mobile) avoids peripheral stretching
  this._baseFov=touring?(w<h?84:68):(w<h?68:52);
  c.fov=this._baseFov+(this.reducedMotion?.matches?0:(this._fovOffset??0));
  c.near=touring?.045:.1;
  c.updateProjectionMatrix();
 }
 allowed(x,s){
  if(this.festive?.blocks(this.world.festiveWorld,x,s,this.x,this.s))return false;
  if(brookBlockedAt(x,s))return false;
  if(riverside(x,s))return riverFloor(x,s,this.upperBridge)!==null;
  if(atWharf(s))return walkable(x,s,this.y);
  if(bakerStreetAt(x,s)){
   if(bakerBlocked(x,s))return false;
   if(this.bicycle?.blocks(x,s)||this.scooters?.blocks(x,s))return false;
   if(this.wallIndex.blocks(x,s))return false;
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
  const retail=retailParkWalk(x,s);
  const theatreWalk=Math.abs(x-SURVEY.troubadour.x)<=9.8&&s>=218.4&&s<=230;
  const main=onPitch(x,s)||theatreWalk||stationDeck||bridgeRoadDeck||promenade||samovar||olympicSteps||stadiumApron||spanish;
  if(!main&&!retail&&!novotelWalk&&!market&&(!streetAt(x,s)||blocked(x,s)))return false;
  if(this.bicycle?.blocks(x,s)||this.scooters?.blocks(x,s))return false;
  if(this.wallIndex.blocks(x,s))return false;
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
   return !this.wallIndex.blocks(x,s,ex,es);
  }
  setQuality(profile){
    this.world.setQuality(profile);
    this.population.setQuality?.(profile);
    this.interiors.mobile=profile.mobile;
  }
  get paused(){
   return !!(this.done || this.presentation?.dialog.open || this.tuesday?.isOpen || this.shopping?.dialog.open || this.localMap?.isOpen || this.teleport?.isOpen || this.levelMenu);
  }
  update(dt){
   if(this.paused)return;
    this.phone?.update(dt);
    this.tuesday?.update(dt);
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
   // Continuous multi-day phenology: foliage, turf and the fauna guilds evolve
   // with the shared ecology state every frame, responding to snow and rain.
   // A sleep cycle spans half an in-game day, so sleeping stretches game time.
   if(!this.sleeping)worldEcology.advance(dt,{snow:winter,wet:!!forecast.wet});
   this.traffic.setWeather?.(rainFactor,this.evening);
   this.scooters.setWeather?.(rainFactor,this.evening);
   this.bicycle.setWeather?.(rainFactor,this.evening);
   if(winter!==this.lastWinter){this.population.setWinter?.(winter);this.lastWinter=winter;}
   const {room,courtView,plaza,lightContext,zone,inEstate,covered,mallBlend,
     outdoor,seasonalOutdoors,shelter,coverHeight}=classifyPlace(this);
   this.vfx?.update(dt,this.game.camera.position,{rain:rainFactor,puddles:this.world.groundWeather.puddles.value,winter,evening:this.evening,outdoor});
   this.skyLife?.update(dt,this.game.camera,outdoor);
   soundTick(dt);
   radioUpdate(dt);
   if(this.sleeping)this.updateSleep(dt);
   this.syncNight();
   this.festive?.update(dt,this.evening);
   this.interiors?.update(dt);
   this.seasonAudio?.update(dt,seasonalOutdoors);
   this.seasonDecorations?.update(dt,this.game.camera,courtView?0:this.y||0,
     seasonalOutdoors&&!winter&&!room?.spec.courtyard?.campus,shelter,coverHeight,rainFactor,this.evening);
   this.population.group.visible=zone==='street';
   if(this.population.group.visible)this.population.update(dt,this.game.camera.position,rainFactor,this.traffic.items,this.game.camera,inEstate?this.y:0,this.estate?.elapsed??0);
   const env=this.root.userData.environment??={};this.root.userData.environment=env;
   env.zone=zone;env.covered=covered;env.mallBlend=mallBlend;env.evening=this.evening;
   env.precinct=this.tube.mode==='precinct'?this.tube.precId:'';
   env.precinctLamps=this.tube.place?.lamps;
   env.film=this.world.groundWeather.film.value;env.rain=rainFactor;env.winter=winter;
   env.wind=forecast.wet?1.7:forecast.snow?.72:1;env.mode=this.stadiumMode;
   env.quality=this.game.quality.profile;env.destination=this.interiors.activeId;env.coverHeight=coverHeight;
   env.ecology=worldEcology;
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
    this.game.cameraHistory.cut();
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
   const windowed=!!room?.lighting?.windowed&&!courtView&&this.tube.mode==='street';
   const ambientKey=`${soundZone}|${weather||''}|${this.evening?1:0}|${windowed?1:0}`;
   this.currentSoundZone=soundZone;
   this.currentFootSurface=this.surfaceForZone(soundZone,room);
   if(ambientKey!==this._lastAmbient){this._lastAmbient=ambientKey;soundAmbient({zone:soundZone,weather,evening:this.evening,windowed});}
   if(windowed)soundWindowMix(room.lighting.windowAt(this.interiors.x,this.interiors.s));
   const roomId=this.interiors.activeId;
   const venue=venueMusicPlace({roomId,spec:room?.spec,inCourtyard:courtView,tubeMode:this.tube.mode,street:streetName,mall:atWharf(this.s)&&this.y<-1});
   const radio=venue?null:radioContext({roomId,spec:room?.spec,inCourtyard:courtView,tubeMode:this.tube.mode,street:streetName});
   this._radioContext=radio;
   this.syncVenueMusic(venue);
   const radioKey=radio?(roomId||radio):null;
   if(radioKey!==this._lastRadio){
    const origin=this.interiors?.origin;
    radioSpeaker(radio&&origin?{x:origin.x+1.6,y:1.15,z:origin.z,range:14}:null);
    this._lastRadio=radioKey;radioPlayback(radio,radioKey);
    this.radioLabel(radioStation(radio));
    if(!radio && !venue)this.radioToast.hide();
   }
   const menuOpen=!!(this.teleport.isOpen||this.localMap.isOpen||this.tube.loungeOpen||this.presentation?.dialog.open||this.done);
   hide(this.radioButton,!radio||menuOpen||!!this.sleeping);
   const mounted=this.bicycle.mounted||this.scooters.mounted||this.traffic.mounted;
   this.tv??=television(this.game.camera,this.ctrl.signal);
   const watching=this.tv(dt,room?.group,menuOpen||mounted||this.sleeping||courtView,{weather:forecast,evening:this.evening});
   const canFindVoice=!watching&&!menuOpen&&!mounted&&!this.npcChatter.playing&&this.npcChatter.cooldown<=dt;
   const near=canFindVoice&&this.population.group.visible?this.population.nearbyVoices(this.x,this.s,12,this.y):[];
   const anchor=canFindVoice&&room&&!courtView?this.interiors.activity?.nearbyVoice(this.interiors.x,this.interiors.s,this.interiors.floorY):null;
   this.npcChatter.update(dt,{x:this.x,s:this.s,y:this.y,zone:soundZone,
    place:roomId||soundZone,sleeping:!!this.sleeping,menuOpen,
    weather:forecast,evening:this.evening,
    disableWorld:this.tube.mode!=='street'||mounted,nearby:near,anchor});
   if(courtView && !room.weatherBound){
    this.world.bindWeather(room.group.getObjectByName(this.interiors.activeId+'-resident-courtyard'));
    this.game.postfx?.refreshContacts?.();
    this.game.cameraHistory.cut();
    room.weatherBound=true;
   }
   this.world.updateLighting(dt,lightContext,room?.spec.rot||0,!!room?.group.userData.daylight,
    courtView?0:this.y,shelter,this.game.camera,this.festive.enabled);
   if(room)this.interiors.localLighting(this.evening,forecasts[this.weatherIndex]);
   if(this.sleeping)return;
   if(room || this.tube?.mode!=='street' || this.traffic.mounted || this.scooters.mounted || this.bicycle.mounted)this.walker=null;
  const key=(a,b)=>+(this.keys.has(a)||this.keys.has(b));
  const a=Math.max(-1,Math.min(1,this.ax+key('KeyD','ArrowRight')-key('KeyA','ArrowLeft')));
  const b=Math.max(-1,Math.min(1,this.az+key('KeyW','ArrowUp')-key('KeyS','ArrowDown')));
  this.traffic.update(dt,Math.max(0,b),Math.max(0,-b),a,{x:this.x,s:this.s,car:this.traffic.mounted});
  this.updateVehicleAudio();
  if(this.teleport?.isOpen)return;if(this.localMap?.isOpen){this.localMap.update(this.x,this.s,this.yaw,false,this.y);return}if(this.done){this.syncNavigation();return}
  const running=this.sprinting;
  const inside=!!this.interiors.active;
  if(this.west?.active)return this.west.update(dt,a,b);
  if(this.underpass?.active)return this.underpass.update(dt,a,b);
  if(!inside&&this.tube.update(dt,a,b)){this.walk.practice=true;return}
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
   hide(this.bar,false);
   const zone=this.interiors.currentZone;
   const title=spec.id==='greenwich'?(plaza?'The O2 · Entrance':this.interiors.s<121?'Entertainment Avenue':'The O2 Arena'):zone||spec.tourTitle||spec.name;
   const atDescent=!!spec.train&&Math.abs(this.interiors.x)<3.1&&this.interiors.s>spec.depth-2.6;
   const inCourt=!spec.suite&&this.interiors.inCourtyard;
   const courtDoor=inCourt?this.interiors.nearCourtyardDoor:null;
   const bridgeExit=!atDescent&&!inCourt?this.interiors.nearBridgeExit:null;
   const lift=!atDescent&&!inCourt&&!bridgeExit?this.interiors.nearLift:null;
   const specialAction=courtDoor?{label:`Enter ${courtDoor.block} · ${courtDoor.title}`}:bridgeExit||lift;
   hide(this.liftButton,!specialAction);
   if(specialAction)label(this.liftButton,specialAction.label);
   if(this.tourMenu&&!spec.suite)hide(this.tourMenu,inCourt);
   this.bar.classList.toggle('representative',!!spec.representative||!!inCourt);
   // Street coordinates stop at the entrance. Keep the route for the return
   // but don't give turn instructions based on the outdoor pose indoors.
   if(inCourt){
    const court=spec.courtyard;
    this.showRoute(court.campus?'G · MARYLEBONE CAMPUS · EST.':'RESIDENT COURTYARD · ESTIMATE',
     court.campus?court.space:`${spec.name} ${court.space||'courtyard'}`,court.campus?'Open study · Side doors to M35':`Est. ${court.width.toFixed(1)} × ${court.depth.toFixed(1)} m`);
    text(this.tip,this.touch?'':'F · Return to the street');
    hide(this.tip,this.touch);
   }else{
    const floor=this.interiors.campusStop;
    if(floor){
      const onStairs=spec.stairwell?.flightAt(this.interiors.x,this.interiors.s);
      const hint=onStairs?'Use the door at the half-landing':
        spec.lecture && this.interiors.s>spec.lecture.front?'Lifts and stairs beyond the seminars':floor.hint;
      this.showRoute(floor.tag,title,hint);
     }
    else this.showRoute(spec.tag,title,spec.tourTitle||spec.representative?spec.note:this.free?'Free walk':time(this.t));
    if(!spec.suite){
     if(spec.id==='greenwich')text(this.tip,this.interiors.s<=18
       ?(this.touch?'Tap Tube icon for North Greenwich · door button returns':'T · North Greenwich platforms  ·  F · Return')
       :(this.touch?'Return via the door button':'F · Return to previous location'));
     else if(SHOPS[this.interiors.activeId])text(this.tip,this.touch?'Tap the basket to shop':'I · Shop for food    F · Leave');
     else if(this.tourMenu)text(this.tip,this.touch?'':'F · Leave building');
     else text(this.tip,this.touch?'Walk around · exit button steps outside':'Walk around · F steps outside');
    }
    hide(this.tip,this.touch&&(spec.suite?this.interiors.nearBed:!!this.tourMenu));
   }
   hide(this.pad,false);
   hide(this.bikeButton,true);hide(this.scooterButton,true);hide(this.carButton,true);
   hide(this.scooterReadout,true);
   const atExit=this.interiors.nearFlatExit;
   const leaf=atExit?null:this.interiors.localDoor;
   const target=leaf?.name.startsWith('en-suite-')?'bathroom':leaf?'Room '+leaf.name.split('-').at(-1):'';
   const action=leaf?(leaf.open?'Close ':'Open ')+target:atExit?'Exit flat':null;
   const hint=action||specialAction?.label;
   hide(this.prompt,!hint&&!atDescent);
   text(this.prompt,hint?(this.touch?hint:`E · ${hint}`):atDescent?'Take the stairs or lifts down to the platforms':'');
   if(spec.flatExit && !action){
    text(this.tip,this.interiors.s<0?'Follow the signs for the kitchen or exit':'Walk through the open door into the hall');
    hide(this.tip,!zone?.includes('Room A')||this.interiors.nearBed);
   }
   if(this.doorButton){
    hide(this.doorButton,!!spec.suite&&!action);
    const icon=leaf?'var(--icon-door-open)':'var(--icon-log-out)';
    if(this.doorButton.style.backgroundImage!==icon)this.doorButton.style.backgroundImage=icon;
    label(this.doorButton,action||(inCourt?'Return to the street':'Leave building'));
   }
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
     cam.position.set(x,this.y+1.45,-s);cam.rotation.set(this.pitch,-this.yaw,0,'YXZ');
    this.furniture.update(cam);
   }else{
   if(this.bicycle.mounted){
    this.bicycle.update(dt,b,Math.max(0,-b),a,this.yaw,this.bicycleCanRide);
    this.x=this.bicycle.x;this.s=this.bicycle.s;this.y=this.groundAt(this.x,this.s);this.yaw=this.bicycle.yaw;this.v=0;this.bob=0;
    x=this.x;s=this.s;spanish=isSpanish(x,s);
     cam.position.set(x,this.y+1.58,-s);cam.rotation.set(this.pitch,-this.yaw,0,'YXZ');
    this.furniture.update(cam);
   }else{
   const l=Math.hypot(a,b),speed=(this.localMap.zone===true&&this.localMap.realPace?1.4:5)*(running?1.6:1)/Math.max(1,l),u=Math.sin(this.yaw),v=Math.cos(this.yaw);
   const oldX=this.x,oldS=this.s;
   const prevV=this.v;
   if(!this.walker || this.walker.x!==x || this.walker.s!==s)
    this.walker={x,s,vx:0,vs:0};
   Object.assign(this.walker,{y:this.y,v:this.v});
   stepWalker(this.walker,dt,(a*v+b*u)*speed,(b*v-a*u)*speed+(atWharf(s)?beltSpeed(x,s):0),
    covered?0:this.world.groundWeather.slip,(px,ps)=>this.moveAllowed(px,ps),(px,ps)=>this.groundAt(px,ps));
   ({x:this.x,s:this.s,y:this.y,v:this.v}=this.walker);
   x=this.x;s=this.s;spanish=isSpanish(x,s);
   if(prevV<-1.8 && this.v===0){
    this._trauma=Math.min(.32,this._trauma+Math.min(.28,-prevV*.055));
    haptic('tick');
   }
   this._trauma=Math.max(0,this._trauma-dt*2.4);
   this._feelTime+=dt;
   // Ease the camera to rest, and don't play full-speed steps for a slight
   // thumb movement or when carried along by an escalator.
   const stride=l?Math.min(dt,Math.hypot(x-oldX,s-oldS)/(speed*Math.max(1,l))):0;
   const weight=dt>0?stride/dt:0;
   this.bobWeight+=(weight-this.bobWeight)*(1-Math.exp(-dt*17));
   this.bob+=stride*(running?13.5:9.2);
   this.foot+=stride;
   const step=running ? .4 : .55;
   if(stride&&this.foot>=step){this.foot-=step;soundFootstep(this.currentFootSurface,running)}
   const noMotion=this.reducedMotion.matches;
   const targetFov=noMotion?0:(running&&weight>.2?3.2:0);
   if(Math.abs(targetFov-this._fovOffset)>.01){
    this._fovOffset+=(targetFov-this._fovOffset)*(1-Math.exp(-dt*8));
    cam.fov=this._baseFov+this._fovOffset;
    cam.updateProjectionMatrix();
   }
   const shake=noMotion?0:this._trauma*this._trauma;
   const bob=noMotion?0:Math.sin(this.bob)*(running ? .038 : .024)*this.bobWeight-shake*.045;
   const roll=noMotion?0:Math.cos(this.bob*.5)*(running?.0032:.0015)*this.bobWeight+shake*.008*Math.sin(this._feelTime*28);
   cam.position.set(x,this.y+1.68+bob,-s);
  cam.rotation.set(this.pitch+shake*.01*Math.cos(this._feelTime*23),-this.yaw,roll,'YXZ');
  this.furniture.update(cam);
  }
  }
  if(!this.free&&!onRiver&&!inEstate&&!bakerStreetAt(x,s)&&!this.traffic.mounted&&!this.bicycle.mounted&&!this.scooters.mounted){
   if(this.walk.advance(dt,!!(a||b),x,s)){
    if(this.cp===3)return this.finishWalk();
    haptic('tick');
    pulse(this.bar,{scale:1.03,duration:220});
   }
  }
  // The door prompt: what is beside you, and whether F would open it.
   const car=this.traffic.mounted, scooter=this.scooters.mounted, bike=this.bicycle.mounted;
   const riding=car||scooter||bike;
   const carNear=!riding && this.traffic.near(x,s);
   const scooterNear=!riding && !carNear && this.scooters.near(x,s);
   const bikeNear=!riding && !carNear && !scooterNear && this.bicycle.near(x,s);
   const door=riding||carNear||scooterNear||bikeNear?null:
    riverLift(x,s,this.upperBridge)??this.estateAction()??(onPitch(x,s)?{label:'Wembley Stadium podium'}:
    Math.abs(x)<7&&Math.abs(s-655)<4?{label:'Wembley Stadium pitch'}:this.interiors.nearDoor(x,s));
   let prompt='';
   if(carNear)prompt=this.touch?'Drive the car':'R · Drive the car';
   else if(scooterNear)prompt=this.touch?'Mount the shared e-scooter':'V · Mount the e-scooter';
   else if(bikeNear)prompt=this.touch?'Mount the bicycle':'B · Mount the bicycle';
   else if(door){
    const place=door.address?`${door.label} · ${door.address}`:door.label;
    prompt=this.touch?`Enter ${place}`:`F · Enter ${place}`;
    if(this.doorButton){
     if(this.doorButton.style.backgroundImage!=='var(--icon-door-open)')this.doorButton.style.backgroundImage='var(--icon-door-open)';
     label(this.doorButton,`Enter ${door.label}`);
    }
   }
   text(this.prompt,prompt);
   const wasHidden = this.prompt.hidden;
   hide(this.prompt,!prompt);
   if(wasHidden && prompt) pulse(this.prompt,{scale:1.035,duration:200});
   hide(this.doorButton,!door);hide(this.liftButton,true);
   hide(this.tip,!riding&&(this.free||this.t>4));
   this.rideControl(this.bikeButton,bikeNear,bike,'bike','Mount bicycle','Dismount bicycle');
   this.rideControl(this.scooterButton,scooterNear,scooter,'zap','Mount shared e-scooter','Dismount e-scooter');
   this.rideControl(this.carButton,carNear,car,'car-front','Drive car','Exit car');
   hide(this.bar,car||scooter);
   const speed=this.scooterReadout;
   hide(speed,!scooter&&!car);
   if(car||scooter){
    text(speed.children[0],car?'UK CAR':'SHARED E-SCOOTER');
    text(speed.children[1],(car?Math.abs(this.traffic.speed*2.23694):this.scooters.speed*3.6).toFixed(0));
    text(speed.children[2],car?'mph':'km/h');
   }
   if(this.syncNavigation()||car||scooter)return;
   const stat=this.free?'Free walk':time(this.t);
  if(atWharf(s)){
   const nearby=this.y<-4?mallStops:surfaceStops;
   const nearest=nearby.reduce((a,b)=>Math.hypot(x-a.x,s-a.s)<Math.hypot(x-b.x,s-b.s)?a:b);
   return this.showRoute(this.y<-4?'CANARY WHARF · B1':'ISLE OF DOGS · E14',nearest.name,stat);
  }
  if(this.localMap.zone==='river')return this.showRoute('THAMES WALK · CENTRAL LONDON',this.upperBridge?'Glass walkways':riverPlace(x,s),stat);
  if(this.localMap.zone===true){
   const place=bakerPlace(x,s)||'Marylebone Road';
   return this.showRoute(place==='University of Westminster'?'35 MARYLEBONE ROAD · NW1':'CITY OF WESTMINSTER · ZONE 1',place,this.localMap.realPace?'1.4 m/s':stat);
  }
  const street=Math.abs(x)>16.5&&!spanish&&!inStadiumPodium(x,s)?streetAt(x,s):'';
  const outlet=street==='London Designer Outlet';
  const hall=street&&!outlet?residenceAt(x,s):'';
  const onOlympicSteps=s>=OLYMPIC_STEPS.sStart&&s<=OLYMPIC_STEPS.sEnd&&Math.abs(x)<=OLYMPIC_STEPS.halfW;
  const onPodium=inStadiumPodium(x,s);
  const inPark=!street&&inRetailPark(x,s);
  const area=inPark?RETAIL_LABEL:hall==='Felda House'?'575 NORTH END ROAD':outlet?'LONDON DESIGNER OUTLET':hall?street.toUpperCase():onPodium?'WEMBLEY STADIUM':'WEMBLEY PARK';
  const location=inPark?retailParkPlace(x,s):onPitch(x,s)?'Stadium Pitch':hall||street||(spanish?'Spanish Steps':onPodium?'Stadium Concourse':onOlympicSteps?'Olympic Steps':'Olympic Way');
  const target=this.free||street?null:this.walk.target(x,s);
  if(!target)return this.showRoute(area,location,stat);
  const dx=target.x-x,ds=target.s-s;
  const side=this.cp>0&&s>=OLYMPIC_STEPS.sStart-6&&s<OLYMPIC_STEPS.sEnd&&Math.abs(x)<2.2;
  const instruction=`${this.cp+1}/3   ${side?'Side stairs':target.name} · ${Math.ceil(side?Math.abs(dx):Math.hypot(dx,ds))} m`;
  const split=this.cp-1, justPassed=split>=0&&!this.walk.practice&&this.t-this.walk.splits[split]<3.2;
  const heading=justPassed?`SPLIT ${this.cp} · ${time(this.walk.splits[split])} ${this.walk.delta(split)}`:this.walk.practice&&area==='WEMBLEY PARK'?'WEMBLEY · PRACTICE':area;
  this.showRoute(heading,location,stat,instruction,Math.atan2(dx,side?0:ds)-this.yaw);
 }
 rideControl(button,near,mounted,icon,enter,exit){
  if(!button)return;
  hide(button,!mounted&&!near);
  if(!button.hidden && button.rideActive!==!!mounted){
   button.rideActive=!!mounted;
   button.style.backgroundImage=`var(--icon-${mounted?'log-out':icon})`;
   label(button,mounted?exit:enter);
  }
 }
 renderOverlay(renderer){this.phone?.renderOverlay(renderer);}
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
 dispose(){this.phone?.dispose();this.npcChatter?.dispose();this.captionToast?.dispose();this.radioToast?.dispose();venueMusicDispose();silenceTubeAudio();this.shopping?.dispose();this.tuesday?.dispose();this.presentation?.dispose();this.thames?.dispose();this.estate?.dispose?.();this.world?.dispose?.();this.world?.stadium.dispose();radioDispose();soundDispose();this.seasonAudio?.dispose();this.ctrl.abort();this.interiors?.dispose();this.teleport?.dispose();this.localMap?.dispose();this.bicycle?.dispose();this.scooters?.dispose();this.skyLife?.dispose();clearHUD();if(this.surfaces)this.surfaces.dispose()}
}
