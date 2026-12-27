import { basin, mirror, toilet, shower } from './roomBathrooms.js';
import { cloth, duvet, pillow } from './tourDetails.js';
import { loungeChair, pedestal, cup, downlight } from './hospitality.js';

// Accor lists a 27 m² Superior Queen. Proportions and wet-room offsets
// are estimates. The wardrobe and bathroom leave an aisle beside the bed.
export const superiorQueen = {
  id: 'novotel-superior-queen', name: 'Novotel · Superior Queen', tourTitle: 'Superior Queen',
  hotel: true, detail: '27 m² · Queen bed', tag: 'NOVOTEL · WEMBLEY',
  note: '27 m² · Estimated layout', representative: true,
  origin: 4600, width: 4, depth: 6.75, height: 2.62, door: .64, window: -.47, windowWidth: 2.36,
  entry: { x: .7, s: 1.34, yaw: -.19, pitch: -.11, eye: 1.48 },
  fit(k, spec) {
    const { m, box, rounded, lamp, solid, panel, patch, rod, disc } = k;
    const h = spec.height;
    box(m.tile,-.95,.002,1.19,2.1,.009,2.38);
    for(const [x,s,w,d] of [[-.95,2.35,2.1,.1],[.05,.24,.1,.48],[.05,1.9,.1,.86]]){
      box(m.tile,x,h/2,s,w,h,d);
      solid(x,s,w,d);
    }
    box(m.white,.05,2.36,.98,.12,.52,1);
    basin(k,-1.98,.65,-1);
    mirror(k,-1.956,1.53,.65,.95,.8,Math.PI/2,true);
    shower(k,-1.43,1.81,1.04,.93,true);
    toilet(k,-.49,1.955);
    box(m.steel,-.49,1.04,2.287,.23,.16,.02);
    lamp(-.86,2.1,1.1,3.8,0xffefdd,3.7);
    box(m.oak,1.72,1.16,1.34,.55,2.32,2.24);
    solid(1.72,1.34,.55,2.24);
    for(const s of [1.3,1.38]) rod(m.chrome,1.406,.9,s,1.406,1.48,s,.011);

    const linen=cloth(k,'#fbfaf6'), x=-.82, s=4.05;
    k.bed(x,s,2.04,1.65);
    k.shadow(x,s,2.83,2.27);
    rounded(0x584f4b,x,.19,s,2.01,.36,1.58,.04);
    rounded(linen,x,.452,s,2.02,.224,1.61,.07);
    duvet(k,linen,x+.11,.63,s,1.78,1.94,-Math.PI/2,.27);
    const headboard=k.print(1024,512,(g,w,h)=>{
      g.fillStyle='#504144';g.fillRect(0,0,w,h);
      for(let j=0;j<20;j++)for(let i=0;i<42;i++){
        g.strokeStyle=(i+j)%3?'#a48e79':'#786764';
        g.beginPath();g.arc(i*26,j*28,17,0,Math.PI*2);g.stroke();
      }
    });
    box(0x3e3736,-1.948,.85,s,.1,1.7,3.09);
    panel(headboard,-1.895,.86,s,3.05,1.65,Math.PI/2);
    for(const side of [-1,1]){
      pillow(k,linen,-1.672,.805,s+side*.39,.78,.453,.235,-Math.PI/2,.42,.019);
      pillow(k,linen,-1.477,.71,s+side*.39,.74,.36,.25,-Math.PI/2,.82);
      const z=s+side*1.126;
      box(m.oak,-1.67,.483,z,.46,.095,.47);
      solid(-1.67,z,.46,.47);
      rod(m.chrome,-1.867,1.058,z,-1.64,1.058,z,.013);
      disc(m.light,-1.64,1.21,z,.107,.316);
    }
    for(const [a,b] of [[-2,-1.45],[.26,2]]){
      const cream=cloth(k,'#cabeb1'),blue=cloth(k,'#00738b');
      for(const edge of [false,true])patch(edge?blue:cream,96,12,(u,v)=>{
        const left=a<0?b-.095:a;
        const px=edge?left+.095*u:a+(b-a)*u;
        const wave=Math.cos(px*36+v*.49);
        return [px,.022+v*2.52,6.51+wave*.066-(edge?.016:0),.88-.18*wave];
      });
    }
    box(m.oak,1.71,.746,4.89,.58,.065,2.89);
    solid(1.71,4.89,.58,2.89);
    box(m.dark,1.946,1.47,4.21,.087,.73,1.24);
    mirror(k,1.95,1.506,5.64,1.25,.84,-Math.PI/2,false);
    cup(k,1.59,.78,4.79,m.gloss);
    loungeChair(k,1.06,5.69,-Math.PI/2,cloth(k,'#243045'));
    loungeChair(k,-1.39,6.03,.86,cloth(k,'#8e9296'),1.23,.16);
    pedestal(k,-.71,5.806,.249,.46,m.dark,m.chrome);
    for(const [a,b] of [[.7,1.35],[-.81,1.05],[.79,4.17]])downlight(k,a,b,h);
    lamp(-1.4,1.42,4.94,1.25,0xffcb82,2.75);
  }
};
