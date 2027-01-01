import {canvasTexture,fitText,roundTable,stool} from './interiorKit.js';
import {fixture,flags,washes} from './westFinishes.js';
import {label,wayfinding} from './westScenery.js';

// The roof uses the same eight samples per bay and fore/aft fall as the
// shell. Twin chords, hangers and triangular webs follow those actual folds.
function roofSteel(t) {
  const {k}=t;
  const crown=(i,s)=>20.4+2.2*Math.cos(i*Math.PI/4)-.7*(1-Math.cos(Math.PI*(s-22)/56));
  const silver=0xb9c4c7, blue=0x5c727c;
  for(let row=0;row<7;row++) {
    const s=22+row*56/6;
    for(let i=0;i<48;i++) {
      const a=-49+i*98/48,b=a+98/48,lo=crown(i,s)-.17,hi=crown(i+1,s)-.17;
      k.irod('satin',silver,a,lo,s,b,hi,s,.115);
      k.irod('satin',blue,a,lo-1.05,s,b,hi-1.05,s,.075);
      k.irod('metal',silver,a,lo-(i%2?1.05:0),s,b,hi-(i%2?0:1.05),s,.052);
      if(row===0||row===6) {
        const bottom=row===0?16.4:17.2;
        if(lo>bottom)k.irod('metal',silver,a,bottom,s,a,lo,s,.048);
      }
    }
    for(let i=0;i<=6;i++){
      const x=-49+98*i/6;
      if(row!==6){
        const next=s+56/6;
        k.irod('satin',silver,x,crown(i*8,s)-1.22,s,x,crown(i*8,next)-1.22,next,.125);
      }
    }
  }
  for(const side of [-1,1])for(const s of [24,43,60,76]){
    const x=side*45.18;
    k.icyl('satin',silver,x,4.76,s,.335,9.52);
    k.icyl('metal',blue,x,.37,s,.49,.72);
    if(s<54)k.solid(x,s,.51,.51);
    for(const dx of [-3,2.74])for(const ds of [-1.64,1.64])
      k.irod('satin',silver,x,9.32,s,x+side*dx,dx>0?19.9:16.98,s+ds,.18);
  }
  for(const x of [-40,-30,4,16]) k.irod('metal',silver,x,4.1,22.47,x,16.4,23.87,.086);
  for(const y of [5.4,10.9,16.2]) for(const x of [-35,10]) k.ibox('metal',silver,x,y,22+Math.tan(6.5*Math.PI/180)*y,x<0?10:12,.19,.24);
  k.box(t.M.bright,0,16.68,22.96,96.4,.42,2.07);
}

function checkinScreen(){
  return canvasTexture(384,288,g=>{
    g.fillStyle='#153168';g.fillRect(0,0,384,288);
    g.fillStyle='#edf4fa';g.fillRect(0,0,384,58);
    fitText(g,'BRITISH AIRWAYS',18,29,340,26,'#1c3462',700,'left');
    fitText(g,'Check in',22,112,335,48,'#ffffff',700,'left');
    fitText(g,'Passport or booking reference',22,162,335,21,'#c7e4f6',400,'left');
    g.fillStyle='#2773aa';g.fillRect(20,201,342,58);
    fitText(g,'Self-service   /   T5',190,230,313,24,'#ffffff');
  });
}

export function fitTerminal(t){
  const {k,M}=t, fx=washes(k);
  roofSteel(t);
  // Dark polished margins and light mineral field, sized in metres, not
  // stretched across the whole concourse. Contrast follows the two walks.
  t.slab(flags(0xf4f4ef),-47.98,47.98,22.16,54.1,.035,.012);
  for(const x of [-35,10]) {
    for(const side of [-1,1])k.box(M.granite,x+2.31*side,.043,26.86,.31,.013,9.09);
    k.ibox('fabric',0x37434b,x,.047,23.66,4.08,.021,2.89);
    for(let i=0;i<20;i++)k.ibox('metal',0x657079,x,.061,22.32+i*.14,4.09,.009,.03);
    fx.light(x,28,12,10,.055,0xe3f6ff);
    fixture(k,x,4.8,25.9,13,91,0xfaf2db);
    for(const dx of [-3.02,3.02])k.irod('metal',0x596568,x+dx,4.24,23.4,x+dx,9.75,23.4,.03);
  }
  for(const [x,title,dir] of [[-8.26,'Departures   /   Check-in',-1],[-7.74,'Arrivals   /   Trains',1]])
    t.sign(wayfinding(title,{bg:'#ffda44',ink:'#161d23',arrow:'↑',mode:'T5'}),x,4.07,28.5,4.8,.8,dir*Math.PI/2);
  // Café, seating beams, individual arm rests and foot pads.
  for(const s of [34.8,37.8])for(let i=0;i<6;i++){
    const x=-30.45+i*2.4;
    k.ibox('metal',0x90a1a5,x,.335,s,1.13,.083,.15);
    for(const dx of [-.527,0,.527]){
      k.ibox('metal',0x98a3a5,x+dx,.579,s,.035,.246,.04);
      k.ibox('satin',0x5b6468,x+dx,.713,s,.057,.055,.48);
    }
    fx.shade(x,s,2.1,1.35,.052);
  }
  for(const s of [35.3,38.2,41]){
    roundTable(k,-43,s,.66,.76,0xb38a5e);
    for(const dx of [-.96,.96])stool(k,-43+dx,s,0x94554a,.475);
    fx.shade(-43,s,3.75,2.35,.052);
  }
  for(const x of [-36,-24,-14]){
    fixture(k,x,5.4,36,13,110);
    fx.light(x,40,9,7,.056);
    for(const dx of [-3.8,3.8]){
      k.irod('metal',0x849292,x+dx,6.78,37,x+dx,17,37,.025);
      k.irod('metal',0x849292,x+dx,6.78,37,x+dx,6.78,41,.048);
    }
    k.ibox('satin',0x52636c,x,6.75,37,8.12,.21,.38);
    k.ibox('glow',0xffecd4,x,6.625,37,7.97,.045,.32);
  }
  const screen=checkinScreen();
  for(const x of [-6,-4.2,-2.4,-.6,1.2]) {
    t.sign(screen,x,1.19,23.478,.57,.45,Math.PI);
    k.ibox('metal',0xc6caca,x,.55,23.48,.68,.82,.16);
    k.ibox('satin',0x30333b,x,.84,23.59,.48,.064,.08);
    k.ibox('glow',0x70d1b3,x,.83,23.64,.26,.014,.025);
    k.ibox('metal',0xaab5b6,x,.09,23.3,.87,.104,.83);
    fx.shade(x,23.3,1.55,1.45,.054);
  }
  // Check-in islands read as independent desks along a shared conveyor.
  for(let i=0;i<5;i++) {
    const x=i*9.4;
    k.ibox('satin',0x173468,x,.62,32.36,5.37,.64,.14);
    k.ibox('metal',0xb3bcc3,x,.15,32.29,5.34,.17,.1);
    k.ibox('matte',0x1e2b3c,x,4.53,32.16,5.21,1.19,.115);
    for(const side of [-1,1]){
      const dx=x+side*2.55;
      for(const s of [32.55,39,45.45]) {
        k.icyl('satin',0x9aafb9,dx,3.55,s,.091,5.24);
        k.irod('metal',0xa5a9a8,dx,5.44,s,x,6.21,s,.035);
      }
      k.ibox('glow',0xfff1d6,dx,6.024,39,.134,.04,13.21);
      for(let j=0;j<6;j++) {
        const s=33.8+2.08*j;
        k.ibox('satin',0xd6d7d4,dx,.58,s,.85,1.06,1.01);
        k.ibox('satin',0x263957,dx,1.057,s,1.18,.114,1.19);
        k.ibox('metal',0x85909b,x+side*2.973,1.25,s,.046,.33,.15);
        k.ibox('glow',0x96edcc,x+side*3.033,1.56,s,.025,.026,.34);
        k.ibox('satin',0x101a24,dx,.48,s+.92,1.11,.16,.68);
        for(let l=0;l<6;l++) k.ibox('metal',0x646e76,dx-.47+l*.18,.573,s+.92,.026,.017,.66);
      }
    }
    // Queue rails leave the full cross-aisle and both cart routes open.
    for(const side of [-1,1]){
      const px=x+side*2.4;
      for(const s of [29.4,30.75,32.1]) {
        k.icyl('metal',0x839099,px,.56,s,.045,1.04);
        k.icyl('metal',0x525b65,px,.076,s,.195,.068);
        k.icyl('satin',0x122542,px,1.034,s,.064,.148);
      }
      k.ibox('fabric',0x1f3761,px,1.024,30.75,.024,.085,2.69);
      k.solid(px,30.77,.16,1.48);
    }
    fixture(k,x,5.78,32.3,13,95,0xe9f3ff);
    fx.shade(x,32.73,8.9,3.1,.059);fx.light(x,30.33,7,5,.052,0xfae7ca);
    t.sign(label(String.fromCharCode(65+i*2)+'  /  '+String.fromCharCode(66+i*2),{bg:'#153063',ratio:2}),x,7.24,32.09,3.48,1.62);
    for(const dx of [-1.49,1.49]) k.irod('metal',0x707b84,x+dx,8.04,32.11,x+dx,18.3,32.11,.026);
  }
  for(const x of [5,20,35]) {fx.light(x,49,12,9,.051,0xf4f1de);fixture(k,x,5.5,48.8,13,102);}
  // Service roads and the far airport edge, seen through the flank and gate
  // glazing. Keep the aircraft and its approach unobscured down the centre.
  t.slab(M.asphalt,-235,235,-130,285,-.13,.21);
  for(const side of [-1,1]){
    for(const s of [31,57,83,109,135]){
      const x=side*(87+s%11);
      k.box(M.panel,x,5.99,s,19,12,24);
      k.box(M.bright,x,11.96,s,20,.43,25);
      k.box(M.glassDark,x-side*9.58,7.38,s,.24,2.2,23.7);
      for(let j=-4;j<=4;j++) k.ibox('satin',0x94a2ad,x-side*9.78,5.8,s+j*2.7,.23,11.6,.18);
      t.lamp(58*side,s,8.7);
    }
    for(const dx of [-.16,.16])k.ibox('satin',0xdbc540,side*62+dx,.014,73,.1,.018,108);
    for(let i=0;i<9;i++) {
      const x=side*(7+14*i);
      k.box(M.panel,x,4,-47,13.6,8,14);
      k.box(M.glassDark,x,5.1,-39.91,13.56,1.39,.14);
      k.box(M.metal,x,4.5,162,13.85,9,17);
      k.box(M.glassDark,x,6.1,153.4,13.5,1.22,.15);
    }
  }
}
