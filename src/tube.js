import { InterchangeRun } from './interchange.js';
import { BAKER_ENTRIES, bakerStreetAt, nearBakerEntry } from './bakerPlan.js';
import { addText, addButton } from './hud.js';
import { registerIcons } from './icons.js';
import { announcement } from './announcements.js';
import { traction, soundUnlock, playPA, silencePA, sound } from './sounds.js';
import { buildWorld } from './railway.js';
import { passengerGroup } from './railPassengers.js';
import { buildCar } from './rollingStock.js';
import { JUB_STOPS, BAKER_INDEX, FINCHLEY, nextStop, legSeconds, stationS,
  islandX, trackX, platform, PITCH, DOORS } from './railPlan.js';

const clamp = (x,lo,hi) => Math.min(hi,Math.max(lo,x));
const ease = t => .5-.5*Math.cos(Math.PI*clamp(t,0,1));
const keys = ['KeyT','KeyC','KeyX','KeyH'];
const doorway = DOORS[2];
const riding = p => p.bicycle?.mounted || p.scooters?.mounted || p.traffic?.mounted;

export class Tube {
  constructor(p,on) {
    this.p=p;
    this.street=p.root.children.filter(o=>!o.isLight && o.geometry?.type!=='SphereGeometry');
    this.mode='street';
    this.stop=0;
    this.back=this.met=false;
    const icons=['train-front','arrow-left-right','log-out','landmark'];
    registerIcons(icons);
    this.info=addText('',{
      top:'calc(env(safe-area-inset-top) + 18px)',left:'50%',transform:'translateX(-50%)',
      background:'#0b2041ee',color:'white',padding:'12px 20px',borderRadius:'16px',
      textAlign:'center',pointerEvents:'none'
    });
    this.info.classList.add('tube-info');
    this.run=new InterchangeRun();
    this.info.innerHTML='<div aria-live="polite"></div><div class="rail-meter"><i></i></div><div class="rail-goal" role="status"></div><button type="button" class="rail-run" aria-keyshortcuts="J"></button>';
    [this.message,this.meter,this.goal,this.runButton]=this.info.children;
    this.runButton.addEventListener('click',()=>this.toggleRun());
    this.actions=icons.map((icon,i)=>{
      const button=addButton({icon,label:icon,onPress:()=>this.act(i),className:'hud-button tube-action',
        style:{position:'absolute',right:'20px',bottom:'calc(env(safe-area-inset-bottom) + '+(26+i*64)+'px)',
          width:'54px',height:'54px',backgroundColor:i===0?'#ce1743':'#213551'}});
      button.setAttribute('aria-keyshortcuts',keys[i].slice(-1));
      return button;
    });
    on(window,'keydown',e=>{
      if (p.teleport?.isOpen || p.localMap?.isOpen || p.interiors?.active || p.sleeping) return;
      if (e.code==='KeyJ' && !e.repeat && !this.runButton.hidden) this.toggleRun();
      const i=keys.indexOf(e.code);
      if (i>=0 && !e.repeat && !this.actions[i].hidden) this.act(i);
    });
    this.show();
  }

  get home() { return this.stop===0; }
  get baker() { return this.stop===BAKER_INDEX; }
  get interchange() { return this.home || this.baker || this.stop===FINCHLEY; }
  get destinationIndex() { return this.back?0:BAKER_INDEX; }
  get nextStationIndex() { return nextStop(this.stop,this.met,this.back); }
  get currentPlatform() { return platform(this.stop,this.met,this.back); }
  get side() { return (this.met?1:-1)*(this.back?-1:1); }
  get line() { return this.met?'Metropolitan':'Jubilee'; }
  get onPlatform() { return ['platform','heritage','exit'].includes(this.mode); }

  toggleRun() {
    if (this.mode==='street' || this.runButton.hidden) return;
    if (this.run.active) this.run.reset();
    else this.run.start(this);
    this.show();
  }

  setMatchDay(active) { this.matchDay=!!active; }

  buildRailway() {
    this.layers=buildWorld();
    this.world=this.layers.world;
    this.passengers=passengerGroup(this.layers.common);
    this.railTime=0;
    this.festiveGroup=this.p.festive?.attachTo(this.world,'tube');
    this.stock=[buildCar(false),buildCar(true)];
    this.world.add(...this.stock.map(t=>t.car));
    this.p.root.add(this.world);
  }

  show() {
    const p=this.p,m=this.mode,street=m==='street',platform=m==='platform',arrived=m==='arrived';
    const heritage=m==='heritage',exiting=m==='exit';
    const terminal=platform && this.stop===this.destinationIndex;
    const next=JUB_STOPS[this.nextStationIndex];
    const change=this.interchange?'Change line':'Reverse';
    const transfer=this.run.active && this.stop===FINCHLEY &&
      (arrived || (platform && this.run.firstLine===this.met));
    const streetName=bakerStreetAt(p.x,p.s)?'Baker Street':'Wembley Park';
    const labels=[
      street?'Enter '+streetName+' platforms':platform?(terminal?'Board return':'Board'):arrived?(this.continuous?'Continue':'Alight'):'',
      platform?change:arrived&&this.continuous?'Alight':'',
      exiting?'Skip to street':heritage||platform&&(this.home||this.baker)?'Exit':'',
      heritage?'Return':platform&&this.baker?'Visit 5–6':''
    ];
    this.actions.forEach((action,i)=>{
      action.hidden=!labels[i];
      action.classList.toggle('rail-target',this.run.active && (platform||arrived) && i===(transfer?1:0));
      action.setAttribute('aria-label',labels[i]);
      action.title=labels[i];
    });
    this.info.hidden=street;
    p.bar.hidden=!street;
    if (p.pad) p.pad.hidden=!(street||platform||heritage||m==='ride'||arrived);
    p.showSprint?.();
    if (street) { this.run.reset(); this.runButton.hidden=true; return; }
    const {common,met,jub,archive,exit}=this.layers;
    common.visible=!(heritage||exiting);
    met.visible=common.visible&&this.met;
    jub.visible=common.visible&&!this.met;
    archive.visible=heritage;
    exit.visible=exiting;
    // Both trains flank the same direction island at Finchley Road.
    this.stock.forEach((t,i)=>{
      const selected=i===Number(this.met);
      const waiting=this.stop===FINCHLEY && m!=='ride';
      t.car.visible=common.visible && (selected || waiting);
      if (t.car.visible) {
        const text=selected && m==='ride' ? 'Next stop: '+next
          : selected && (arrived || m==='leave' || terminal) ? 'This is '+JUB_STOPS[this.stop]
          : 'To '+JUB_STOPS[this.destinationIndex];
        t.setMessage(text);
      }
      if (waiting && !selected) {
        t.car.position.set(trackX(!!i,this.back),0,-stationS(FINCHLEY));
        t.lamp.position.z=-doorway;
        this.setDoors(t.doors,-this.side,1);
      }
    });
    const {car,doors,lamp}=this.stock[Number(this.met)];
    Object.assign(this,{car,doors,lamp});
    const actions=labels.map((text,i)=>text?(p.touch?'':keys[i].slice(-1)+' ')+text:'').filter(Boolean).join(' · ');
    const title=this.line+' · '+JUB_STOPS[this.stop];
    const direction=this.back?'Northbound':'Southbound';
    const message={
      platform:[title,'Platform '+this.currentPlatform+' · '+(terminal?'Arrivals':direction+' → '+next)],
      board:[this.line,'Boarding for '+JUB_STOPS[this.destinationIndex]],
      close:[title,'Doors closing'],
      ride:[this.line+'  /  '+(this.met?'S8':'1996 Stock'),'Next stop · '+next],
      arrived:[title,'Platform '+this.currentPlatform+(this.continuous?' · Next '+next:' · End of route')],
      leave:[title,'Stepping onto platform '+this.currentPlatform],
      heritage:['Baker Street · Platforms 5–6','1863 vaults · Circle / Hammersmith & City'],
      exit:['Baker Street · Way out','Marylebone Road']
    }[m];
    this.message.textContent=[...message,actions].filter(Boolean).join('\n');
    this.meter.hidden=m!=='ride';
    this.meter.firstChild.style.transform='scaleX(0)';
    this.meter.style.backgroundColor=this.met?'#742448':'#526272';
    this.goal.textContent=this.run.hint(this);
    this.runButton.hidden=!this.run.active && !(platform && (this.home||this.baker));
    this.updateClock();
  }

  updateClock() {
    if (this.runButton.hidden) return;
    const label=(this.p.touch?'':'J · ')+(this.run.active ? this.run.elapsed.toFixed(1)+' s · Cancel run' : 'Start interchange run');
    if (this.runButton.textContent!==label) this.runButton.textContent=label;
  }

  phase(mode) {
    const camera=this.p.game.camera;
    if (this.mode==='street' && mode!=='street') {
      this.streetFar=camera.far;
      camera.far=350;
      camera.updateProjectionMatrix();
    } else if (mode==='street' && this.streetFar) {
      camera.far=this.streetFar;
      camera.updateProjectionMatrix();
    }
    if (mode==='board' || (mode==='close' && this.mode==='arrived')) this.run.board(this);
    if (mode==='platform' && this.mode==='leave') this.run.alight(this);
    if (mode==='board') playPA(['doors']);
    else if (mode==='ride') playPA(announcement(this.met,this.nextStationIndex,false),.26);
    else if (mode==='arrived') playPA(announcement(this.met,this.stop,true));
    else if (mode==='heritage') playPA(['gap']);
    else if (mode==='street' || mode==='exit' || (mode==='platform' && this.mode!=='leave')) silencePA();
    this.mode=mode;
    this.elapsed=0;
    this.p.release();
    this.show();
  }

  // `viaHall` is the player-facing exit from a Wembley Park platform: up the
  // stairs or lift into the ticket hall, through the gateline and out. Scripted
  // resets (teleports, the verification harness) keep the direct return.
  exitToStreet(viaHall=false) {
    const p=this.p;
    traction(false,0);
    if (this.world) this.world.visible=false;
    this.street.forEach(o=>o.visible=true);
    if (this.baker) {
      p.free=1;
      p.x=BAKER_ENTRIES[0].x;
      p.s=BAKER_ENTRIES[0].s;
    } else {
      p.x=0; p.s=0;
    }
    p.y=p.groundAt(p.x,p.s); p.v=0;
    p.yaw=0; p.pitch=.055;
    this.phase('street');
    p.game.postfx?.reset();
    this.update(0,0,0);
    if (viaHall && !this.baker) p.arriveInStationHall?.();
  }

  stand(arriving=false) {
    // Stay on the arrival island until a return service is requested.
    if (!arriving && (this.home||this.baker)) this.back=this.baker;
    this.continuous=false;
    this.local=doorway;
    this.x=0; this.s=arriving?doorway:-3;
    this.p.pitch=.055;
    this.p.yaw=this.side*.45;
    this.phase('platform');
    this.p.game.postfx?.reset();
  }

  act(i) {
    const p=this.p;
    if (this.actions[i]?.hidden || p.done || p.interiors?.active) return;
    soundUnlock();
    if (this.mode==='street') {
      if (i!==0 || riding(p)) return;
      if (!this.world) this.buildRailway();
      this.street.forEach(o=>o.visible=false);
      this.world.visible=true;
      for (const el of [p.tip,p.prompt,p.doorButton,p.bikeButton,p.scooterButton]) if(el) el.hidden=true;
      this.met=bakerStreetAt(p.x,p.s);
      this.back=this.met;
      this.stop=this.met?BAKER_INDEX:0;
      this.stand();
    } else if (i===2) {
      if (!this.baker || this.mode==='exit') return this.exitToStreet(true);
      p.yaw=0; p.pitch=.34;
      this.phase('exit');
      p.game.postfx?.reset();
    } else if (i===3) {
      if (this.mode==='heritage') return this.stand(true);
      this.x=0; this.s=-4;
      p.yaw=.28; p.pitch=.23;
      this.phase('heritage');
      p.game.postfx?.reset();
    } else if (this.mode==='platform') {
      if (i===1) {
        if (this.interchange) this.met=!this.met;
        else this.back=!this.back;
        this.stand();
      } else {
        if (this.stop===this.destinationIndex) this.stand();
        this.continuous=true;
        p.pitch=-.04; p.yaw=this.side*1.35;
        this.phase('board');
      }
    } else if (this.mode==='arrived') {
      if (i===0 && this.continuous) this.phase('close');
      else {
        this.fromSeat=this.local;
        p.pitch=0; p.yaw=-this.side*Math.PI/2;
        this.phase('leave');
      }
    }
  }

  walk(dt,a,b,heritage) {
    const speed=dt*(this.p.sprinting?5.12:3.2)/Math.max(1,Math.hypot(a,b)), yaw=this.p.yaw;
    const x=clamp(this.x+speed*(a*Math.cos(yaw)+b*Math.sin(yaw)),-2.05,2.05);
    const s=clamp(this.s+speed*(b*Math.cos(yaw)-a*Math.sin(yaw)),-35,35);
    const blocked=(u,v)=>{
      if (!heritage && (this.stop<=FINCHLEY || this.met)) {
        if (Math.abs(u-.65)<.31 && Math.abs(v-4-8*Math.round((v-4)/8))<.32) return true;
        if (Math.abs(u)<.3 && (Math.abs(v+16)<1.9||Math.abs(v-28)<1.9)) return true;
      }
      return Math.abs(u-.85)<.5 && (Math.abs(v+22)<1.15 || Math.abs(v-14)<1.15 ||
        Math.abs(v-21)<.5 || Math.abs(v+31)<.5);
    };
    const movedX=this.x, movedS=this.s;
    if (!blocked(x,this.s)) this.x=x;
    if (!blocked(this.x,s)) this.s=s;
    this.walked=(this.walked||0)+Math.hypot(movedX-this.x,movedS-this.s);
    if (this.walked>=1.38) { this.walked=0; sound('footstepWalk'); }
  }

  setDoors(doors,side,open) {
    for(const door of doors) {
      const slide=door.side===-side ? .735*open : 0;
      for(const leaf of door.leaves) leaf.mesh.position.z=leaf.baseZ+leaf.dir*slide;
    }
  }

  update(dt,a,b) {
    const p=this.p, m=this.mode;
    if (m==='street') {
      const baker=nearBakerEntry(p.x,p.s);
      const action=this.actions[0];
      const hidden=p.done || !!p.interiors?.active || riding(p) || (p.s>7&&!baker);
      if (!hidden && action.hidden) {
        action.title='Enter '+(baker?'Baker Street':'Wembley Park')+' platforms';
        action.setAttribute('aria-label',action.title);
      }
      action.hidden=!!hidden;
      return false;
    }
    if (this.run.active) { this.run.elapsed+=dt; this.updateClock(); }
    this.elapsed+=dt;
    this.railTime+=Math.min(.1,dt);
    const t=this.elapsed,c=p.game.camera, track=trackX(this.met,this.back), centre=islandX(this.back);
    let s=stationS(this.stop), x=track, local=this.local, open=1;
    let velocity=0,accel=0;
    if (m==='exit') {
      const distance=-2+23*ease(t/5);
      c.position.set(0,1.56+clamp(distance,0,15.36)*.5,-distance);
      c.rotation.set(.39*(1-ease((distance-12)/6)),-p.yaw,0,'YXZ');
      if (t>=5) this.exitToStreet();
      return true;
    }
    if (m==='platform'||m==='heritage') {
      this.walk(dt,a,b,m==='heritage');
      x=centre+this.x; local=this.s;
      if (m==='heritage') {
        c.position.set(this.x,1.56,-local);
        c.rotation.set(p.pitch,-p.yaw,0,'YXZ');
        return true;
      }
    } else if (m==='board') {
      x=centre+this.x*(1-ease(t))+(track-centre)*ease(t-1);
      local=this.s+(doorway-this.s)*ease(t);
      if(t>=2) this.phase('close');
    } else if (m==='close') {
      open=1-ease(t/.75);
      if(t>=.75) {
        p.yaw=this.side*1.08; p.pitch=0;
        this.phase('ride');
      }
    } else if (m==='ride') {
      const next=this.nextStationIndex, f=clamp(t/legSeconds(this.stop,next,this.met),0,1);
      this.meter.firstChild.style.transform='scaleX('+ease(f)+')';
      s+=(stationS(next)-s)*ease(f);
      velocity=Math.sin(Math.PI*f);
      accel=(this.back?-1:1)*Math.sin(2*Math.PI*f);
      open=0;
      traction(this.met,f===1?0:Math.sin(Math.PI*f));
      if (f===1) {
        this.stop=next;
        this.continuous=next!==this.destinationIndex;
        p.yaw=-this.side*1.4;
        this.phase('arrived');
      }
    } else if (m==='arrived') open=ease(t/.65);
    else if (m==='leave') {
      local=this.fromSeat+(doorway-this.fromSeat)*ease(t);
      x=track+(centre-track)*ease(t-1);
      if(t>=2) {
        this.stand(true);
        return this.update(0,0,0);
      }
    }
    if (m==='ride'||m==='arrived') {
      const speed=dt*2.7/Math.max(1,Math.hypot(a,b));
      const ds=speed*(b*Math.cos(p.yaw)-a*Math.sin(p.yaw));
      this.local=local=clamp(local+ds,this.met?-3.5*PITCH-9:-9,this.met?3.5*PITCH+9:9);
    }
    this.car.position.set(track,0,-s);
    this.lamp.position.z=-this.local;
    this.setDoors(this.doors,this.side,open);
    c.position.set(x,1.56,-s-local);
    c.rotation.set(p.pitch,-p.yaw,0,'YXZ');

    const shade=ease((s+local-stationS(FINCHLEY)-70)/38);
    const time=this.railTime, back=this.back, matchDay=this.matchDay;
    for (const stock of this.stock) if(stock.car.visible) {
      const current=stock.car===this.car;
      stock.animate({camera:c,time,back,matchDay,s:-stock.car.position.z,local,
        velocity:current?velocity:0,accel:current?accel:0,shade,closing:current&&m==='close',open:current?open:1});
    }
    const nearest=Math.round(s/stationS(1)), platformS=stationS(nearest);
    const {root}=this.passengers;
    root.visible=Math.abs(platformS-s)<74;
    if(root.visible){
      root.position.set(centre,0,-platformS);
      root.rotation.y=this.side>0?0:Math.PI;
      this.passengers.update(c,time,matchDay&&nearest===0,0,m==='leave'?1-ease(t/2):open);
    }
    return true;
  }
}
