// Estimated extensions to the M35 public rooms. Keep the existing room's
// finish batches, level colours, teaching furniture and accessible spine.
import {plaque} from './campus.js';
import {canvasTexture,fitText} from './interiorKit.js';
import {ceilingLight} from './roomBase.js';
import {campusModel} from '../assets/meshes/campus.js';

const navy=0x1e3549, oak=0xc6aa7c;

export function campusStairs({kit:k,spec,h},level){
  const {start,landing,end,risers,s,half}=spec.stairwell;
  const going=(landing-start)/risers, span=end-start;
  // At the lift exit the portrait camera sees 2.45 m across this board.
  const down=spec.links.find(link=>link.side<0), up=spec.links.find(link=>link.side>0);
  const directions=[down&&`← ${down.code}`,'STAIRS',up&&`${up.code} →`].filter(Boolean).join('   ');
  for(const x of [-.9,.9])k.irod('metal',navy,x,h,6,x,3.15,6,.018);
  k.ibox('matte',0x122339,0,2.87,6,2.28,.72,.11);
  plaque(k,level.label,0,3.04,5.93,2.24,0,level.accent);
  plaque(k,directions,0,2.7,5.93,2.24,0,level.accent);
  plaque(k,level.code+'   /   LIFTS ↑',0,2.87,6.07,2.24,Math.PI,level.accent);
  for(const {side,y,code,accent} of spec.links){
    const low=Math.min(0,y)-.2, mid=side*(end+start)/2;
    const yaw=-side*Math.PI/2;
    // Full-height cheeks close off the void, including below the upper slab.
    for(const edge of [-1,1]){
      const wallS=s+edge*(half+.08), railS=s+edge*(half-.13);
      k.ibox('matte',0xd6d5ca,mid,(h+low)/2,wallS,span,h-low,.16);
      k.solid(mid,wallS,span/2+.18,.36);
      k.ibox('satin',navy,side*start,h/2,wallS,.15,h,.2);
      k.ibox('satin',accent,side*(start-.08),1.4,wallS,.018,2.8,.07);
      // Wall-mounted rail, horizontal return and brackets, all on the same pitch.
      k.irod('satin',oak,side*start,.96,railS,side*landing,y+.96,railS,.044);
      k.irod('satin',oak,side*landing,y+.96,railS,side*(end-.18),y+.96,railS,.044);
      for(const x of [start,(start+landing)/2,landing,end-.2]){
        const height=.96+y*Math.min(1,(x-start)/(landing-start));
        k.irod('metal',navy,side*x,height,railS,side*x,height-.08,wallS,.03);
      }
    }
    k.ibox('matte',navy,side*start,(h+2.75)/2,s,.16,h-2.75,2*half);
    plaque(k,`STAIRS  /  ${side>0?'UP':'DOWN'} TO ${code}`,side*(start-.09),2.95,s,1.8,yaw,accent);
    plaque(k,`${level.code}  /  LIFTS`,side*(start+.09),2.95,s,1.8,-yaw,level.accent);
    ceilingLight(k,side*(start+1.6),s,h-.1,.18,1.8);

    // Centre each tread on the smooth walking slope; the first and last
    // half-goings meet the two flat floors. Maximum height error: half a riser.
    for(let n=0;n<=risers;n++){
      const a=start+Math.max(0,n-.5)*going;
      const b=n===risers?end:start+(n+.5)*going;
      const top=y*n/risers;
      if(n || side<0)k.ibox('matte',0x66747c,side*(a+b)/2,(top+low)/2,s,b-a,top-low,half*2);
      if((side>0 && n>0)||(side<0 && n<risers)){
        const nose=side>0?a:-b;
        k.ibox('satin',0xf0dfad,nose+.026,top+.006,s,.052,.012,half*2-.08);
      }
    }
    // The signed door is the only way through. Arrivals are on the flat,
    // outside the return prompt, not pressed against a wall or on a riser.
    k.ibox('matte',0x425569,side*(end+.1),(h+low)/2,s,.2,h-low,2*half+.32);
    k.solid(side*end,s,.46,half+.32);
    for(const edge of [-1,1]){
      k.ibox('satin',navy,side*(end-.03),y+1.02,s+edge*.49,.06,2.04,.96);
      k.ibox('metal',0xafb9be,side*(end-.07),y+.14,s+edge*.49,.02,.23,.94);
      k.irod('metal',0xc3c6c3,side*(end-.1),y+.83,s+edge*.12,side*(end-.1),y+1.2,s+edge*.12,.028);
    }
    plaque(k,`CONTINUE  /  ${code}`,side*(end-.08),y+1.57,s,1.76,yaw,accent);
  }
}

// An original section sketch for the teaching wall, paired with the same
// physical study model visitors encounter in the foyer, not a surveyed plan.
function sectionSlide(){
  return canvasTexture(896,448,(g,w,h)=>{
    g.fillStyle='#e7e8de';g.fillRect(0,0,w,h);
    g.fillStyle='#17334c';g.fillRect(0,0,w,76);
    fitText(g,'ARCHITECTURE    /    MARYLEBONE',36,39,660,30,'#acd4fa',700,'left');
    fitText(g,'01',w-38,39,80,30,'#ffffff',700,'right');
    fitText(g,'Building in section',36,138,760,58,'#17334c',800,'left');
    g.fillStyle='#a75436';g.fillRect(40,361,816,9);
    for(let i=0;i<5;i++){
      const top=i===2?216:263;
      g.fillStyle=i===2?'#aacadd':'#c6d6d7';g.fillRect(73+i*150,top,148,348-top);
      g.fillStyle='#29465a';g.fillRect(64+i*150,top-8,161,9);
      g.fillRect(76+i*150,top,8,361-top);
    }
    g.fillStyle='#29465a';g.fillRect(815,263,8,98);g.fillRect(56,306,783,8);
    g.fillStyle='#a75436';g.beginPath();g.moveTo(350,361);g.lineTo(457,306);g.lineTo(350,306);g.fill();
  });
}

export function lectureRoom(base,level,campusSpace,seat,table){
  const {kit:k,group,w,d,h,spec}=base;
  const {front,halfWidth,doorHalf}=spec.lecture;
  const walls=[];
  for(const side of [-1,1]){
    walls.push([side*(w/2+doorHalf)/2,front,w/2-doorHalf,.18,h],
      [side*halfWidth,(front+d)/2,.18,d-front,h]);
    k.ibox('satin',navy,side*doorHalf,1.25,front,.12,2.5,.28);
    k.ibox('satin',level.accent,side*doorHalf,1.25,front-.15,.05,2.5,.024);
    // Fixed writing ledges, four paired banks, a level centre aisle and
    // clear perimeter aisles. Each bank has one continuous solid footprint.
    const x=side*3.3;
    for(const s of [33.9,35.65,37.4,39.15]){
      for(let j=-2;j<=2;j++)seat(k,x+j*.82,s,0,true);
      k.ibox('satin',oak,x,.76,s+.53,4.14,.055,.46);
      for(const dx of [-1.77,0,1.77])k.ibox('metal',navy,x+dx,.37,s+.53,.06,.74,.34);
      k.solid(x,s+.21,2.22,.72);
    }
    for(const s of [34.5,38,41.5])ceilingLight(k,x,s,h-.18,3,.2);
    // Timber acoustic lining flanks the teaching wall.
    k.ibox('matte',navy,side*5.05,2.1,d-.055,3.8,h,.11);
    for(let j=0;j<20;j++)k.ibox('satin',oak,side*(3.28+j*.185),2.1,d-.15,.122,h-.16,.08);
  }
  campusSpace('campus-lecture-room',walls);
  k.ibox('matte',navy,0,(h+2.5)/2,front,2*doorHalf,h-2.5,.28);
  k.ibox('satin',level.accent,0,.008,front,doorHalf*2,.016,.28);
  plaque(k,'3F  /  LECTURE ROOM',0,2.92,front-.16,3.12,0,level.accent);
  plaque(k,'LIFTS & STAIRS  ↑',0,2.92,front+.16,3.12,Math.PI,level.accent);
  k.ibox('matte',navy,0,2.22,d-.1,5.84,2.98,.2);
  const screen=k.sign(sectionSlide(),0,2.22,d-.22,5.6,2.8);
  screen.name='campus-lecture-screen';
  table(k,-3.3,41.75);
  campusModel(group,'maquette',-3.3,.793,41.75,.92);
}
