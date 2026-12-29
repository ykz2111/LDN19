import * as THREE from 'three';
import { groundAt } from './coords.js';

const {sin,cos,atan2,PI,min,max}=Math;
const {clamp,smoothstep}=THREE.MathUtils;
const tau=2*PI;
const response=(dt,rate)=>1-Math.exp(-rate*dt);

// The contact half-cycle moves back by exactly the distance travelled.
// Sample each foot independently so a stair can support one shoe at a time.
function placeFoot(actor,hip,phase){
  const u=(phase%tau)/PI;
  const swing=u>1;
  hip.zStep=(swing?-cos(PI*u-PI):1-2*u)*actor.reach*actor.stride;
  const g=actor.char.group;
  const x=hip.position.x*g.scale.x;
  const z=hip.zStep*g.scale.z;
  const floor=(actor.groundAt||groundAt)(actor.x+x*cos(actor.yaw)+z*sin(actor.yaw),
                       actor.s+x*sin(actor.yaw)-z*cos(actor.yaw));
  hip.yStep=.056+clamp((floor-g.position.y)/g.scale.y,-.24,.24);
  if(swing) hip.yStep-=sin(PI*u)*(.105+.044*actor.jog)*actor.stride;
  return hip.yStep+Math.sqrt(.804**2-hip.zStep**2)-.001;
}

function flex(hip,y){
  const rise=y-hip.yStep;
  const bend=Math.acos(clamp(Math.hypot(rise,hip.zStep)/.804,0,1));
  hip.position.y=y;
  hip.rotation.x=-atan2(hip.zStep,rise)-bend;
  hip.knee.rotation.x=2*bend;
  hip.ankle.rotation.x=-hip.rotation.x-2*bend;
}

export function animatePerson(a,travel,dt,now,rain,winter){
  const {group,parts:p}=a.char;
  const speed=travel/max(dt,.0001);
  a.jog+=(smoothstep(speed,1.52,2.1)-a.jog)*response(dt,8);
  a.stride+=(smoothstep(speed,.08,.92)-a.stride)*response(dt,12);
  a.reach=.279+.026*sin(a.seed*3)+a.jog*.073;
  a.phase=(a.phase+travel*tau/(4*a.reach*group.scale.z))%tau;
  if(group.userData.lod>=2)return;

  const t=now+a.seed;
  const {torso,head,leftArm,rightArm,leftLeg,rightLeg}=p;
  const stride=cos(a.phase)*a.stride;
  const height=min(placeFoot(a,leftLeg,a.phase),placeFoot(a,rightLeg,a.phase+PI),
    .848-.053*stride**2+.005*sin(t*2.7));
  flex(leftLeg,height);
  flex(rightLeg,height);
  torso.position.y=height;
  torso.rotation.set(.025+.093*rain+.118*a.jog+.012*sin(t*2.2),-.105*stride,.023*sin(t)+.027*stride);
  const swing=(.37+.08*cos(a.seed))*stride;
  leftArm.rotation.x=swing;
  rightArm.rotation.x=-swing;
  leftArm.elbow.rotation.x=rightArm.elbow.rotation.x=-.13-.71*a.jog;
  leftArm.rotation.z=-.064;
  rightArm.rotation.z=.064;
  const idle=1-a.stride;
  const gesture=idle*smoothstep(sin(t*1.13),-.25,.52);
  head.rotation.x=.082*rain+.027*sin(t*3.1)+.038*gesture;
  head.rotation.y=(.105+.25*idle)*sin(t*.72);
  for(const eye of p.eyes) eye.scale.y=.09+.53*smoothstep(Math.abs((t%3.8)-1.9),.012,.086);
  if(a.partner){
    // Partners turn to listen in staggered beats, without displacing their feet.
    head.rotation.y+=.36*sin(atan2(a.partner.x-a.x,a.s-a.partner.s)-a.yaw)*gesture;
    rightArm.elbow.rotation.x-=.93*gesture;
  }
  if(p.camera){
    p.camera.position.set(0,.28+.388*gesture,.17+.075*gesture);
    leftArm.rotation.x-=.93*gesture;
    rightArm.rotation.x-=.93*gesture;
    leftArm.rotation.z+=.45*gesture;
    rightArm.rotation.z-=.45*gesture;
    leftArm.elbow.rotation.x-=1.52*gesture;
    rightArm.elbow.rotation.x-=1.52*gesture;
    head.rotation.x-=.102*gesture;
  }
  if(p.phone){
    rightArm.rotation.x-=.44*gesture;
    rightArm.rotation.z-=.4*gesture;
    rightArm.elbow.rotation.x-=1.98*gesture;
    p.phone.rotation.x=-rightArm.rotation.x-rightArm.elbow.rotation.x-.28;
    head.rotation.x+=.37*gesture;
  }
  if(p.cup){
    rightArm.rotation.x*=.18;
    rightArm.elbow.rotation.x=-1.24;
    p.cup.rotation.x=-rightArm.rotation.x-rightArm.elbow.rotation.x-torso.rotation.x;
  }
  if(p.winter)p.winter.visible=winter;
  if(p.purchase){
    p.purchase.visible=!!a.purchased;
    rightArm.rotation.x*=.35;
    if(a.activity==='browse')head.rotation.y=.46*sin(1.42*t);
  }
  if(p.model){
    leftArm.rotation.x=rightArm.rotation.x=-.26;
    leftArm.elbow.rotation.x=rightArm.elbow.rotation.x=-1.24;
    head.rotation.x+=.12;
  }
  head.rotation.y+=.75*(a.gaze||0);
  if(p.umbrella){
    p.umbrella.visible=rain>.32;
    if(p.umbrella.visible){
      leftArm.rotation.x=-.29;
      leftArm.elbow.rotation.x=-1.7;
      p.umbrella.rotation.x=-leftArm.rotation.x-leftArm.elbow.rotation.x-torso.rotation.x;
    }
  }
}

export function animatePet(a,travel,dt,now,lookYaw=0){
  const {kind,parts,bodyY,group}=a.pet;
  const {body,head,legs,ears,eyes,links}=parts;
  const cat=kind==='cat';
  const t=now+a.seed;
  a.phase=(a.phase+travel*tau/(group.scale.y*(cat?.417:.664)))%tau;
  const speed=travel/max(dt,.0001);
  const gait=a.gait+=(smoothstep(speed,.03,.38)-a.gait)*response(dt,9);
  const trot=smoothstep(speed,.6,1.35);
  const run=smoothstep(speed,1.35,2.1);
  const rest=1-gait;
  const sitting=rest*smoothstep(sin(.53*t),.31,.86);
  const sniff=rest*smoothstep(-sin(.53*t),.11,.6);
  const stretch=cat?sniff*smoothstep(cos(t*.57),-.23,.54):0;
  body.position.y=bodyY+.016*gait*sin(2*a.phase)-.086*sitting-.044*stretch;
  body.rotation.x=-.4*sitting+.25*stretch+.045*gait*sin(a.phase);
  body.rotation.y=sin(a.phase)*gait*(cat?.138:.065);
  head.rotation.x=.11*sin(t*2.1)+.87*sniff+(cat?.89:.14)*sitting;
  const track=rest*(1-sniff)*clamp(lookYaw,-.62,.62)*.65;
  head.rotation.y=rest*.38*sin(1.7*t)+.18*sniff*sin(t*4)+track;
  if(eyes) for(const eye of eyes) eye.scale.y=.002+.012*smoothstep(Math.abs((t%4.3)-2.15),.015,.09);
  head.position.y=(cat?.077:.106)-(cat?.074:.137)*sniff;
  for(let i=0;i<legs.length;i++){
    const leg=legs[i];
    const front=i<2;
    const pulse=a.phase+(i%2)*(1-run*.8)*PI+(front?0:(.5+trot*.5)*PI);
    const bend=(front?-.67:1.04)*sitting;
    leg.rotation.x=.56*gait*sin(pulse)+bend-(front?.88:0)*stretch;
    // Keep the planted paw down while its opposite leg swings through.
    const lift=max(0,cos(pulse))*.047*gait;
    leg.position.y=.024+(bodyY-.064)*cos(leg.rotation.x)+lift;
    if(cat&&i===0){
      leg.position.y+=.075*sitting;
      leg.rotation.x-=sitting*(1+.17*sin(t*6));
    }
  }
  for(let i=0;i<ears.length;i++) ears[i].rotation.z=(i?1:-1)*(-.23+.28*max(0,sin(t*3.2+i))**12);
  for(let i=0;i<links.length;i++){
    links[i].rotation.x=(i===0?(cat?-.62:-1.21):.22)+.074*sin(t*3-i*.55);
    links[i].rotation.z=(cat?.21:.12+.166*gait)*sin(t*(cat?2.26:7.1)-i*.48);
  }
}

// One dynamic line buffer connects each animated wrist to the moving collar.
export function leashes(root,count){
  const segments=10;
  const geometry=new THREE.BufferGeometry();
  const positions=new THREE.BufferAttribute(new Float32Array(count*segments*6),3);
  positions.setUsage(THREE.DynamicDrawUsage);
  geometry.setAttribute('position',positions);
  const lines=new THREE.LineSegments(geometry,new THREE.LineBasicMaterial({color:0x443630}));
  lines.userData.ownsGeometry=true;
  lines.name='Dog leads';
  lines.frustumCulled=false;
  root.add(lines);
  const start=new THREE.Vector3(),end=new THREE.Vector3(),p=new THREE.Vector3();
  return pets=>{
    let n=0;
    for(const a of pets){
      if(!a.owner || !a.pet.group.visible || !a.owner.char.group.visible ||
          a.owner.char.group.userData.lod>=2)continue;
      a.owner.char.parts.leftArm.hand.getWorldPosition(start);
      a.pet.parts.collar.getWorldPosition(end);
      const slack=clamp(.65-start.distanceTo(end)*.37,.024,.22);
      for(let i=0;i<=segments;i++){
        const fraction=i/segments;
        p.lerpVectors(start,end,fraction);
        p.y-=slack*4*fraction*(1-fraction);
        if(i>0)positions.setXYZ(n++,p.x,p.y,p.z);
        if(i<segments)positions.setXYZ(n++,p.x,p.y,p.z);
      }
    }
    geometry.setDrawRange(0,n);
    lines.visible=n>0;
    if(n)positions.needsUpdate=true;
  };
}
