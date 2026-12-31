import * as THREE from 'three';
import { createCharacter } from './characters.js';
import { crowdBatches } from './crowdBatches.js';

// Poses follow the existing counters and chair centres in local room metres.
// yaw 0 faces the entrance. Last column is the seat surface above the floor.
const half = Math.PI / 2;
const placements = {
  station: [
    ['steward', 6.45, 6.4, -0.35],
    ['employee', 10.9, 9.5, -half],
    ['tourist', 11.45, 9.35, -half, .45],
    ['student', -11.2, 4.05, -half]
  ],
  westminster: [
    ['teacher',-6.92,7.1,0],['student',-5.73,5.08,3],
    ['student',7.4,12.58,0,.49],['student',9.4,12.58,-.38,.49],
    ['student',7.12,21.56,.36,.5],['student',8.24,21.56,-.27,.5],
    ['teacher',-7.3,27.56,.08,.5],['student',-8.5,26.35,2.4]
  ],
  'westminster-studio': [
    ['student',-6.35,2.60,Math.PI,.51],['student',-4.25,4.7,0,.51],
    ['student',4.25,7.15,Math.PI,.51],['teacher',2.52,8.48,2.9],
    ['student',-23,2.1,Math.PI,.51],['student',31,2.1,Math.PI,.51],
    ['student',-33,9.5,Math.PI,.51],['student',44,2.1,Math.PI,.51],
    ['teacher',2.4,17.1,0,0,'lecture'],
    ...[0,1,2,3].flatMap(row=>[-1,1].map(side=>
      ['student',side*(1.6+.88*((row+(side>0?1:0))%4)),13+row*1.1,Math.PI,.51+(4-row)*.15,'listen']))
  ],
  'westminster-library':[['student',-5.5,9.9,0,.56],['student',5.5,16.4,0,.56],['student',-11,27.4,0,.56],['student',9,22.9,0,.56]],
  'westminster-teaching':[['teacher',-10,9.65,0],['student',8,9.3,0,.56]],
  'westminster-food':[['student',10.4,16.2,0,.56],['student',-6,16.2,0,.56],['student',-9,13.8,Math.PI,.56]],
  'westminster-print':[['student',-8,7.6,Math.PI],['teacher',-7.5,18.3,0]],
  'wembley-arena':[['steward',-7,9,0],['employee',10.8,14.3,0]],
  'wembley-arena-bowl':[['steward',-1,8,0],['steward',26,30,-half]],
  'outlet-arcade':[['tourist',4,15,half],['parent',-4,29,-half]],
  'outlet-gallery':[['tourist',-4,8,-half],['student',4,34,half]],
  'outlet-dining':[['student',5,8.3,0,.56],['employee',9,40.5,0]],
  'outlet-cinema-lobby':[
    ['employee',7.4,25.5,0],['parent',7.9,21.9,Math.PI],['student',6.4,21.9,Math.PI],
    ['employee',-10.4,10.6,0],['tourist',-10.1,7.9,Math.PI],['student',-12.6,17.2,half]
  ],
  'outlet-cinema':[['employee',-4,5,0]],
  ambika: [
    ['tourist',-3.3,4.32,3.04],['teacher',5.73,10.6,-2.36],
    ['student',6.55,9.97,-1.34],['tourist',-4.6,28,2.23],
    ['student',-4.62,40.5,1.24]
  ],
  felda:[['teacher',-4.9,6.21,.18],['student',-4.47,4.51,3.22]],
  scape:[['teacher',5.8,5.86,0],['student',6.17,4.02,3.31]],
  raffles:[['teacher',-2.7,5.56,0,.566]],
  'felda-common':[['student',-2.88,1.99,Math.PI,.52],['student',3.88,2.8,half,.54]],
  'scape-common':[['student',1.7,4,Math.PI,.52],['student',2.59,4,-2.98,.52]],
  novotel:[['teacher',-6.74,7.48,0],['tourist',-7.05,5.4,2.78],['parent',-9.78,1.47,0,.45]],
  troubadour:[['teacher',-5.4,6.01,0],['teacher',6.11,5.97,0],['parent',-5.16,3.91,3.06]],
  'outlet-prezzo':[['parent',-5.32,2.95,half,.58],['teacher',-3.33,2.95,-half,.5],['student',4.95,5.2,-half,.5]],
  'outlet-wagamama':[['student',2.3,2.35,Math.PI,.49],['teacher',2.3,3.95,0,.49],['parent',-3.07,6.38,0,.49]],
  'outlet-treatz':[['student',-4.2,2,half,.5],['parent',-2.71,2,-half,.5]],
  boxpark:[['student',3.2,11.84,Math.PI,.49],['parent',3.2,13.56,0,.49],['teacher',5.66,11.84,Math.PI,.49],
    ['student',-5.66,17.64,Math.PI,.49],['student',-5.66,19.36,0,.49]],
  mcdonalds:[['employee',2.6,12.6,Math.PI],['employee',4.8,13.6,0],['student',-6.55,3.2,half,.48],
    ['parent',-5.98,3.2,-half,.44],['parent',-6.55,5.5,half,.48],['student',-5.98,5.5,-half,.44],
    ['student',6.78,3.6,half,.62],['parent',6.78,5.6,half,.62],['teacher',2.7,3.2,-half,.45]],
  greenwich:[['tourist',-6.43,54,-2.89],['student',4.02,46,2.18],['teacher',-6.33,73,-half],
    ['tourist',3.27,85,half],['tourist',-5.97,146,3.06],['parent',-4.98,146.34,-2.53]]
};

// Display-only figures. Omit a pose when aisle geometry changes underneath it.
function shoppers({spec,obstacles}) {
  const people = [];
  for (const [u,v] of [[-.27,.43],[.19,.7],[-.12,.28],[.28,.34],[-.22,.56],[.24,.61]]) {
    const x = u*spec.width, s = v*spec.depth;
    if (obstacles.some(([a,b,c,d])=>x>a-.38&&x<b+.38&&s>c-.38&&s<d+.38)) continue;
    people.push([people.length?'parent':'student',x,s,Math.sign(x)*half]);
    if (people.length===2) break;
  }
  return people;
}

export function roomActivity(id,room,visit) {
  let layout = placements[id] ?? (['sainsburys','quadrant','lidl','outlet-gap','market','butlers'].includes(id) ? shoppers(room) : []);
  if(visit?.room===id){
    // Reserve existing chairs, replacing (not stacking on) their usual occupants.
    layout=layout.filter(([,x,s])=>!visit.friends.some(([fx,fs])=>x===fx && Math.abs(s-fs)<.01));
    visit.friends.forEach(([x,s,yaw],i)=>layout.push(['student',x,s,yaw,.56,'classmate',i]));
  }
  if (!layout.length) return;
  let seed = 43;
  for (const ch of id) seed = (Math.imul(seed,31)+ch.charCodeAt(0))>>>0;
  const random = () => (seed = (Math.imul(seed,1664525)+1013904223)>>>0) / 4294967296;
  const group = new THREE.Group();
  group.name = 'Indoor visitors';
  const poses = layout.map(([role,x,s,yaw,seat,task])=>{
    const actor = createCharacter(role,random,{seated:!!seat});
    actor.group.position.set(x,seat ? seat+.08*actor.scale : 0,-s);
    actor.group.rotation.y = yaw;
    group.add(actor.group);
    return {...actor, task, role, phase:random()*Math.PI*2, seat, x, s};
  });
  const flush = crowdBatches(group);
  room.group.add(group);
  const local = new THREE.Vector3();
  let elapsed=0, last=-1;
  return {
    nearbyVoice(x, s, floor = 0, radius = 12) {
      let best = radius * radius, closest = null;
      for (const actor of poses) {
        if (!actor.group.visible || Math.abs(actor.group.position.y - floor) > 2.4) continue;
        const d2 = (actor.x - x) ** 2 + (actor.s - s) ** 2;
        if (d2 < best) { best = d2; closest = actor; }
      }
      if (!closest) return null;
      const p = closest.group.position.clone();
      p.y += closest.seat ? .85 : 1.53 * closest.scale;
      return group.localToWorld(p);
    },
    update(dt,x,s,mobile) {
      elapsed += dt;
      if (elapsed-last < (mobile ? 1/24 : 1/50) && Math.hypot(x-local.x,s+local.z)<.1) return;
      last = elapsed;
      for (const actor of poses) {
        actor.group.visible = Math.hypot(actor.x-x,actor.s-s) < (mobile ? 24 : 42);
        if (!actor.group.visible) continue;
        const {head, torso, leftArm, rightArm} = actor.parts;
        const t = elapsed + actor.phase;
        // A slow survey of the gallery, short nods elsewhere. Hips and feet stay fixed.
        const nod = Math.sin(t*2.7)*Math.max(0,Math.sin(.83*t));
        head.rotation.y = (id==='ambika' ? .61 : .26)*Math.sin(t*.73);
        head.rotation.x = (actor.seat ? .22 : .035)+.08*nod;
        torso.rotation.x = (actor.seat ? .12 : .012)+.014*Math.sin(t*2.5);
        torso.rotation.y = .061*Math.sin(t*.84);
        leftArm.rotation.x = (actor.seat ? -.36 : -.08) - .07*nod;
        rightArm.rotation.x = (actor.seat ? -.39 : -.15) - .28*Math.max(0,Math.sin(t*1.12));
        if(actor.task==='lecture'){
          rightArm.rotation.z=.55+.3*nod;
          rightArm.rotation.x=-1.24+.52*Math.sin(.82*t);
          head.rotation.y=.48*Math.sin(.82*t);
        }else if(actor.task==='listen'){
          head.rotation.y=Math.atan2(actor.x,18-actor.s)*.75;
          head.rotation.x=-.14+.09*nod;
          torso.rotation.x=.025;
        }else if(actor.role==='student' && actor.seat){
          head.rotation.x=.39+.09*nod;
          rightArm.elbow.rotation.x=-1.13;
          rightArm.rotation.z=.09*Math.sin(t*5);
        }else if(id==='station' && actor.role==='employee'){
          head.rotation.x=-.27+.06*nod;
        }
      }
      flush(local.set(x,0,-s));
    },
    dispose() {
      group.removeFromParent();
      for (const mesh of group.children) {
        mesh.dispose();
        if (mesh.userData.ownsGeometry) mesh.geometry.dispose();
        mesh.material.dispose(); // character geometries belong to the shared factory
      }
    }
  };
}
