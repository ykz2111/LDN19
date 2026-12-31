import { makeWalkPlan } from './precinctPlan.js';
import { staffKiosk } from './transportFixtures.js';
import * as THREE from 'three';
import { InteriorKit, canvasTexture, fitText, drawRoundel } from './interiorKit.js';
import { stationName, stationS, LINES, STATION_META, NORTHWICK_INDEX, PLATFORM_LENGTH, STATION_SPACING, stationExit } from './railPlan.js';
import { releaseKit } from './expansionKit.js';

// One shared island, with its boarding edges always open at x = ±2.5.
// A train on either track is centred 4 m from the island centre.
function nameBoard(title, sub, stripe) {
  return canvasTexture(640, 148, (g, w, h) => {
    g.fillStyle = '#102444'; g.fillRect(0,0,w,h);
    g.fillStyle = stripe; g.fillRect(0,0,w,10);
    drawRoundel(g,70,80,34);
    fitText(g,title,146,58,w-166,48,'#ffffff',800,'left');
    fitText(g,sub,146,110,w-166,27,'#ffd583',700,'left');
  });
}

function trackBed(k, start, end, mainline) {
  const mid=(start+end)/2, len=end-start;
  k.ibox('matte',0x534c46,0,-1.34,mid,24,.35,len);
  for (const dir of [-1,1]) {
    const x=dir*4;
    k.ibox('matte',0x423e39,x,-1.14,mid,3.54,.18,len);
    for (const dx of [-.72,.72]) k.ibox('metal',0x929a9e,x+dx,-.965,mid,.096,.11,len);
    if(!mainline) for(const dx of [0,dir*1.23]) {
      k.ibox('metal',0x595c5e,x+dx,-.88,mid,.13,.12,len);
    }
    for(let s=start;s<end;s+=1.2) k.ibox('matte',0x65594f,x,-1.035,s,2.7,.1,.24);
    k.ibox('matte',0x786052,dir*10,1.3,mid,.6,5.1,len);
  }
}

// Some services skip a chainage slot (notably the direct T5 service
// bypassing Terminal 4). Join underground station boxes across that gap.
function tunnelLinks(k,line) {
  const calls=line.indices;
  for(let i=1;i<calls.length;i++) {
    const a=calls[i-1], b=calls[i];
    if([a,b].some(stop=>STATION_META[stop].railStyle!=='deep')) continue;
    const start=stationS(a,line.id)+PLATFORM_LENGTH/2;
    const end=stationS(b,line.id)-PLATFORM_LENGTH/2;
    const length=end-start, mid=(start+end)/2;
    if(length<=0) continue;
    k.ibox('matte',0x373a3d,0,4.35,mid,12.4,.22,length);
    for(const side of [-1,1]) {
      k.ibox('matte',0x39383a,side*6.1,1.6,mid,.3,5.4,length);
      k.ibox('matte',0x292a2c,side*1.98,1.6,mid,.22,5.4,length);
      for(const y of [.24,.46,.68]) k.ibox('metal',0x171b1e,side*5.86,y,mid,.09,.09,length);
      for(let d=start+5;d<end;d+=10) {
        k.ibox('metal',0x606167,side*5.89,1.6,d,.12,5.35,.17);
        k.ibox('glow',0xffedca,side*5.8,2.4,d,.09,.14,.64);
      }
    }
  }
}

function island(stop, line) {
  const k = new InteriorKit();
  const meta=STATION_META[stop], deep=meta.railStyle==='deep';
  const h=meta.railStyle==='mainline'?5.4:4.25, accent=meta.accent;
  const board=nameBoard(stationName(stop).toUpperCase(),meta.sub,line.colour);
  const exit=stationExit(stop);
  const way=exit ? nameBoard('Way out   ↑',exit.exitLabel,'#edc03d') : board;
  const length=PLATFORM_LENGTH;
  const calls=line.indices, idx=calls.indexOf(stop);
  const closed = i => STATION_META[calls[i]]?.railStyle==='deep';
  const lo=closed(idx-1)?-length/2:-STATION_SPACING/2;
  const hi=closed(idx+1)?length/2:STATION_SPACING/2;
  k.ibox('matte',0xaaa79e,0,-.55,0,5,1.1,length);
  for (const side of [-1,1]) {
    k.ibox('satin',0xf3eddd,side*2.37,.012,0,.25,.02,length);
    k.ibox('satin',0xe8b82b,side*2.07,.014,0,.18,.02,length);
    if(deep) {
      // Tiled retaining wall is BEHIND the train, never between doors and island.
      k.ibox('satin',0xe6e1d4,side*6.1,1.6,(lo+hi)/2,.3,5.4,hi-lo);
      k.ibox('satin',accent,side*5.92,2.45,0,.06,.36,length);
      for(let d=-80;d<=80;d+=4) k.ibox('matte',0xaba9a4,side*5.94,1,d,.05,4,.038);
      for(const d of [-48,-14,18,53]) k.sign(board,side*5.85,1.6,d,4.2,.98,-side*Math.PI/2);
    } else {
      k.ibox('metal',accent,side*2.87,h-.12,0,.17,.34,128);
      for(let d=-62;d<=62;d+=8) k.irod('metal',0x536273,0,h-.68,d,side*2.7,h,d,.06);
    }
  }
  k.ibox('matte',deep?0x3e454c:0xcac9c4,0,h+.1,deep?(lo+hi)/2:0,deep?12.4:5.8,.22,deep?hi-lo:128);
  for (let d=-60;d<=60;d+=12) {
    for(const dir of [-1,1]) k.ibox('glow',0xfff3d9,dir*1.35,h-.06,d,.18,.05,5.4);
    if (Math.abs(d)>36) {
      k.icyl('metal',0x4c585e,0,h/2,d,.12,h);
      k.solid(0,d,.12,.12);
    }
  }
  for (const d of [-52,-9,12,52]) {
    k.ibox('metal',0x132745,0,2.92,d,4.1,.94,.13);
    for(const side of [-1,1]) k.sign(d===12 ? way : board,0,2.92,d+side*.075,4,.92,side<0 ? 0 : Math.PI);
    for(const x of [-1.6,1.6]) k.icyl('metal',0x546168,x,(3.4+h)/2,d,.028,h-3.4);
  }
  for(const dir of [-1,1]) {
    const end=dir*(length/2-.14);
    for(const x of [-2,-1,0,1,2]) k.icyl('metal',0x3e4547,x,.61,end,.042,1.22);
    for(const y of [.35,.8,1.2]) k.ibox('metal',0x555859,0,y,end,4.12,.06,.062);
    k.solid(0,end,2.1,.05);
    const s=dir*31;
    for(const d of [-.93,.93]) k.ibox('metal',0x3a4247,0,.24,s+d,.58,.48,.12);
    for(let i=-1;i<=1;i++) {
      k.ibox('satin',accent,0,.49,s+i*.8,.85,.1,.76);
      k.ibox('metal',0x555b61,0,.77,s+i*.8,.09,.55,.76);
    }
    k.solid(0,s,.43,1.18);
  }
  if(stop===NORTHWICK_INDEX) {
    staffKiosk(k,-1,20);
  }
  const group=k.flush();
  const plan=makeWalkPlan({bounds:[-3,3,-length/2,length/2]},k);
  plan.finish();
  group.userData.plan=plan;
  group.name='Island · '+stationName(stop);
  group.position.z=-stationS(stop,line.id);
  return group;
}

export function buildExtraRail() {
  const world = new THREE.Group(), live=new Map();
  world.name='ExpansionRail';
  let current=null;
  return { world, blocked(stop,x,s) {
    return !live.get(stop)?.userData.plan.walkable(x,s);
  }, approach(stop,x,s,door) {
    return live.get(stop)?.userData.plan.route(x,s,0,door) || [];
  }, setActive(id,s) {
    if(id!==current) {
      for(const child of [...world.children]) releaseKit(child);
      live.clear(); current=id;
      if(!id) return;
      const line=LINES[id], kit=new InteriorKit();
      trackBed(kit,stationS(line.northTerminus,id)-220,stationS(line.southTerminus,id)+220,STATION_META[line.northTerminus].railStyle==='mainline');
      tunnelLinks(kit,line);
      world.add(kit.flush());
    }
    if(!current) return;
    const line=LINES[id];
    const sequence=id==='metFast'?LINES.metAll.indices:line.indices;
    for (const stop of sequence) {
      const distance=Math.abs(stationS(stop,id)-s);
      if (!live.has(stop) && distance<455) {
        const node=island(stop,line);
        world.add(node); live.set(stop,node);
      } else if(live.has(stop) && distance>510) {
        releaseKit(live.get(stop)); live.delete(stop);
      }
    }
  }};
}
