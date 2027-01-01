import {armchair, coffeeTable, sofa, plant, parcelLockers, lantern, spot, stool, roundTable, canvasTexture, fitText} from './interiorKit.js';
import {board, clockFace, label, foliage, wayfinding} from './westScenery.js';
import {fixture,flags,washes} from './westFinishes.js';

const blue=0x202c50, plum=0x982765, graphite=0x2d3539;
const pi=Math.PI;

// Original screen prints, not photographs or copies of a particular show.
export function exhibition(title,sub,n) {
  return canvasTexture(512,512,g=>{
    const inks=['#df562e','#1c5269','#d5a530','#16463f','#78283d','#497b88'];
    g.fillStyle='#eeeadf';g.fillRect(0,0,512,512);
    g.save();g.beginPath();g.rect(27,25,458,394);g.clip();
    g.fillStyle=inks[n%6];g.fillRect(24,22,462,399);
    g.translate(251,222);g.rotate(n*.675);
    g.fillStyle=inks[(n+3)%6];g.fillRect(-355,-28,710,305);
    g.fillStyle='#efc057';g.beginPath();g.arc(-93,45,113,0,2*pi);g.fill();
    for(let j=0;j<17;j++){
      g.strokeStyle=j%3?'#fff5da':'#1c2432';g.lineWidth=4+j%3;
      g.beginPath();g.arc(114,-47,48+j*10,.15,4.7);g.stroke();
    }
    g.fillStyle='#142838';g.fillRect(-285,46,412,16);
    g.restore();
    fitText(g,title.toUpperCase(),27,459,240,26,'#1a2c39',800,'left');
    fitText(g,sub,483,459,178,16,'#40433f',500,'right');
    g.fillStyle='#292d2f';g.fillRect(27,487,456,2);
  });
}

function entryMat(k,x,s,w,d,y=.032){
  k.ibox('metal',0x8c9393,x,y,s,w+.1,.018,d+.1);
  k.ibox('fabric',graphite,x,y+.01,s,w,.015,d);
  for(let i=0;i<18;i++)k.ibox('satin',0x566162,x,y+.02,s+d*((i+.5)/18-.5),w,.006,.02);
}

function flutes(k,x,s,w,h,base=.1) {
  k.ibox('satin',0x56402e,x,h/2+base,s,w,h,.12);
  const count=Math.floor(w/.095);
  for(let i=0;i<count;i++) k.ibox('satin',[0xad8051,0xc0986c,0xaf8558,0xbd915d][i%4],x+w*((i+.5)/count-.5),h/2+base,s-.073,.067,h,.058);
  k.ibox('glow',0xffda9f,x,h+base-.028,s-.116,w,.021,.02);
  k.ibox('matte',graphite,x,base/2,s,w-.04,base,.086);
}

export function fitStation(t) {
  const {k,M}=t, fx=washes(k);
  t.slab(flags(),-38.76,-21.24,2.7,15.2,.032,.011);
  entryMat(k,-30,3.8,3.55,1.98,.045);
  // Cream tile dados and a Metropolitan mulberry course below the brickwork.
  for(const side of [-1,1]){
    const x=-30+side*8.74;
    k.ibox('satin',0xe8dfc7,x,1.33,9,.09,2.62,12.44);
    for(let i=0;i<12;i++)k.ibox('matte',0xada99d,x-side*.05,.2+i*.2,9,.012,.008,12.44);
    for(let i=0;i<41;i++)k.ibox('matte',0xada99d,x-side*.05,1.3,3+i*.3,.013,2.55,.007);
    for(const y of [.23,2.38,2.58])k.ibox('gloss',0x772642,x-side*.07,y,9,.048,.095,12.44);
    k.box(M.timber,x-side*.07,2.7,9,.14,.12,12.44);
    for(const s of [4,8.25,12.5])k.box(M.stone,x-side*.12,3.3,s,.24,6.6,.4);
  }
  for(const s of [3.8,6.35,8.9]) {
    k.ibox('satin',0xc7c5b7,-30,6.53,s,17.4,.46,.32);
    for(const x of [-35,-30,-25]){
      k.ibox('metal',graphite,x,5.86,s,3.2,.11,.32);
      for(const dx of [-1,1])k.irod('metal',graphite,x+dx,5.89,s,x+dx,6.43,s,.014);
      k.ibox('glow',0xffefd0,x,5.78,s,3.09,.07,.27);
    }
  }
  for(const x of [-32,-29.6,-27.2,-24.8]) {
    k.ibox('metal',0x90989b,x,.53,9.4,.36,1,1.48);
    k.ibox('satin',graphite,x,1.04,9.4,.38,.095,1.51);
    k.icyl('satin',0xf3b638,x,1.1,8.91,.121,.023);
    k.ibox('glow',0x74dc8e,x,.79,8.635,.19,.07,.035);
    k.solid(x,9.4,.19,.8);fx.shade(x,9.4,1.2,3.2);
  }
  for(const x of [-37.4,-35.6,-33.8]) {
    k.solid(x,12.2,.47,.32);
    k.ibox('satin',0xcacfce,x,.61,11.89,.8,.69,.08);
    k.ibox('matte',graphite,x,.66,11.84,.5,.16,.03);
    k.ibox('glow',0xfcbd3f,x,.84,11.83,.24,.036,.035);
  }
  t.sign(label('Tickets   ·   Oyster',{bg:'#172d65'}),-35.6,2.14,12.05,4.85,.62);
  for(const x of [-37.72,-33.5])k.irod('metal',graphite,x,2.42,12.05,x,4.45,12.05,.021);
  t.sign(wayfinding('Way out',{bg:'#121c26',ink:'#ffda56',mode:'',arrow:'↑'}),-30,3.14,3.41,3.48,.61,pi);
  t.sign(clockFace('Metropolitan'),-30,2.82,15.16,1.37,1.37,0,{transparent:true});
  for(const x of [-33.7,-26.3])k.irod('metal',graphite,x,5.72,4.2,x,6.8,4.2,.026);
  fixture(k,-35.4,3.82,10.7,8,35); fx.light(-30,6.4,9,6,.05);
}

export function fitPavilion(t) {
  const {k,M,doors}=t, fx=washes(k);
  entryMat(k,-20,26.06,2.64,1.58);
  // Changing wing with the original brick above painted matchboarding.
  for(const [a,b] of [[25.2,28.6],[30.8,34.8]]) {
    k.box(M.ivory,-24,2.15,(a+b)/2,.18,4.3,b-a);
    t.wall(-24.09,-23.91,a,b);
  }
  k.box(M.ivory,-24,3.46,29.7,.18,1.88,2.2);
  doors.add('Changing room',-24,29.7,2.2,2.32,true);
  t.sign(label('Changing rooms',{bg:'#19574b'}),-23.88,2.94,29.7,2.28,.39,pi/2);
  for(const s of [27,32.8]) {
    t.bench(-28.9,s,pi/2);
    for(let i=0;i<7;i++) {
      const ps=s-.98+i*.32;
      k.ibox('satin',0x3b675a,-29.67,1.67,ps,.08,.23,.32);
      k.irod('metal',0xbdc9bf,-29.62,1.68,ps,-29.51,1.73,ps,.02);
    }
  }
  parcelLockers(k,-26.9,34.45,0,6,4,0x44685d);
  for(const s of [26.9,30,33.1]){
    k.box(M.timber,-21,4.21,s,17.64,.28,.19);
    for(const x of [-27,-21,-15]) {
      k.ibox('satin',0x304f43,x,4,s,2.04,.12,.32);
      k.ibox('glow',0xffedcc,x,3.925,s,1.94,.04,.27);
      fx.light(x,s,6,5);
    }
  }
  k.ibox('satin',0x38594b,-19.35,.67,34.69,9.07,1.33,.16);
  k.box(M.timber,-19.35,1.36,34.64,9.07,.08,.2);
  // Tongue-and-groove boards and a worn boot rail on the back of the
  // sports hall, behind the existing benches rather than across the aisle.
  for(let i=0;i<60;i++)k.ibox('matte',i%5===0?0x516a54:0x304d40,-23.78+i*.15,.68,34.595,.012,1.26,.018);
  k.irod('metal',0x7d847c,-23.8,.17,34.52,-14.9,.17,34.52,.033);
  t.sign(board('MATCH DAY',['09:30   Junior football','11:00   Football · seniors','13:30   Gaelic games','16:00   Hall hire'],{bg:'#1d483e',accent:'#dea755'}),-20,2.39,34.59,2.68,1.77);
  t.sign(clockFace('Brent'),-17.35,2.55,34.59,.92,.92,0,{transparent:true});
  for(const x of [-22.4,-19,-15.65]){ t.bench(x,33.92);fx.shade(x,33.92,3.4,1.25); }
  k.box(M.timber,-13.95,.96,31.9,1.04,.09,5.16);
  k.ibox('satin',0x36554a,-13.93,.48,31.9,.95,.93,5.12);
  k.solid(-13.95,31.9,.55,2.6);
  t.sign(label('TEA   /   COFFEE',{bg:'#274f42'}),-12.31,2.35,31.9,2.45,.49,-pi/2);
  for(const s of [30.4,31.9,33.4])stool(k,-14.92,s,0x5b483c,.7);
  fixture(k,-26.9,3.35,29.6,6,26);
}

function studioEquipment(t){
  const {k,M}=t,fx=washes(k);
  // Sound-isolated return walls, live room beyond the mixing position.
  for(const [a,b] of [[56.6,64.9],[67.1,69.2]]) {
    k.ibox('fabric',0x353c44,19,2.14,(a+b)/2,.18,4.28,b-a);
    t.wall(18.9,19.1,a,b);
  }
  t.doors.add('Live room',19,66,2.2,2.4,true,0,plum);
  k.box(M.timber,19,3.46,66,.2,1.8,2.2);
  for(const x of [18.78,19.22,33.62]) for(let i=0;i<24;i++){
    const s=57.51+i*.285;
    k.ibox('fabric',i%5===0?0x703348:0x2b313c,x,2.1,s,.16,3.55,.254);
    k.ibox('satin',0xb18757,x-.1,2.06,s,.054,3.65,.03);
  }
  k.solid(12.4,64.6,.82,2.36); k.solid(28,67.8,2.08,.64);
  k.solid(15.2,62.8,.24,.22);k.solid(24.2,71.6,2.22,.7);
  fx.shade(12.4,64.6,4,7);fx.shade(24.2,71.6,6,3);
  for(const x of [11.89,12.48])for(let i=0;i<18;i++){
    const s=62.76+i*.21;
    k.ibox('matte',0x0e1219,x,1.137,s,.38,.012,.047);
    k.ibox('satin',0xbab9ad,x+Math.sin(i*3)*.116,1.16,s,.062,.025,.107);
    k.ibox('glow',[0xd25444,0x85e6bd,0x6ba8e3][i%3],x+.23,1.145,s,.043,.018,.097);
  }
  // Braced camera dollies, lens hoods, edit station and lighting truss.
  for(const [x,s] of [[12.8,71.4],[15.4,73.4]]) {
    for(let i=0;i<3;i++)k.irod('metal',0x40434a,x,1.4,s,x+.55*Math.cos(i*2.094),.07,s+.55*Math.sin(i*2.094),.035);
    k.icyl('satin',graphite,x+.31,1.77,s,.15,.37,0,0,pi/2);
    k.icyl('gloss',0x233d56,x+.5,1.77,s,.122,.026,0,0,pi/2);
    k.solid(x,s,.43,.43);fx.shade(x,s,1.7,1.7);
  }
  for(const x of [17,22,27]){
    k.irod('metal',graphite,x,4.09,70,x,4.09,79.8,.05);
    for(const s of [71,74,77]) {
      k.ibox('metal',graphite,x,3.77,s,.48,.48,.53);
      k.ibox('glow',0xffedd8,x+.245,3.74,s,.022,.28,.34);
    }
  }
  k.box(M.carpet,20.78,.024,62.95,25.24,.018,12.39);
  k.box(M.carpet,20.78,.024,74.68,25.24,.018,10.3);
  fixture(k,13.4,3.19,64.9,7,30,0xffcbad);fixture(k,22,3.4,74.7,9,37,0xc2e1ff);
  fixture(k,28,3.6,64.5,8,34);
  t.wall(26.8,31.75,70.08,70.24);
  k.ibox('satin',0x2f6b3f,29.25,1.92,70.16,4.9,3.8,.16);
}

export function fitCampus(t){
  const {k,M,doors}=t,fx=washes(k);
  entryMat(k,0,58.4,4.1,3.46,.052);
  for(const [name,x,s] of [['Gallery',-7.9,70.5],['Library',-7.9,85],['Forum',8.08,85.6],['Radio studio',8.02,61.8],['TV studio',8.02,75.2]]) {
    const width=x>8&&s<78?2.2:2.5;
    doors.add(name,x,s,width,2.48,true,0,plum);
    doors.sheet(x,s,width,2.64,width===2.2?4.3:3.47,true);
    if(width>2.2) for(const side of [-1,1]){
      doors.window(x,s+side*1.625,.75,.07,3.44,true);
      k.solid(x,s+side*1.625,.1,.375);
    }
  }
  // Reception is a wraparound oak counter on a shadow plinth. The room
  // directory has a real backing, and the line to the reading room stays open.
  flutes(k,4.4,68.18,4.71,.86);
  k.ibox('satin',0xece9df,4.4,1.02,68.6,4.93,.08,1.23);
  k.box(M.timber,4.4,1.06,72.38,6.7,2.12,.21);
  k.solid(4.4,72.36,3.38,.13);
  for(const x of [1.13,7.66])k.box(M.timber,x,2.14,72.41,.2,4.28,.27);
  for(const x of [2.78,4.4,6.02])lantern(k,x,68.63,4.18,2.67,.43);
  fx.shade(4.4,68.52,7.22,2.75); fx.light(4.4,67.15,6,3);
  fixture(k,4.4,2.52,67.9,6,26);
  for(const x of [-7.58,7.58]){
    k.box(M.timber,x,.053,75.9,.076,.026,35.6);
    for(const s of [59.3,79.3,92.6]) {
      k.box(M.concrete,x,2.15,s,.43,4.3,.49);k.solid(x,s,.22,.25);
    }
  }
  for(const s of [61.3,76.8,90.8]){
    fx.light(0,s,11,8,.048,0xffedd1);fixture(k,0,3.74,s,10,35);
  }
  for(const x of [-4.3,4.3])plant(k,x,58.2,1.21);
  for(const x of [-3.6,3.6])k.ibox('metal',graphite,x,4.15,62.6,.025,.37,.025);
  // Daylight reading bar, shadowed shelf bases, call numbers and book spines.
  t.slab(M.carpet,-33.7,-8.12,78.25,93.72,.038,.016);
  k.box(M.timber,-33.03,.79,86.05,.81,.065,11.9);k.solid(-33.03,86.05,.44,5.99);
  for(let i=0;i<6;i++) {
    const s=81.16+1.89*i;
    stool(k,-32.24,s,0x375e66,.48);
    k.ibox('metal',graphite,-33.1,.4,s-.82,.63,.77,.1);
    k.ibox('matte',i%2?plum:blue,-33.03,.856,s,.4,.044,.32,.13);
    lantern(k,-33,s,4.34,2.32,.28);
  }
  for(const x of [-29,-25,-21,-17]){
    fx.shade(x,86.5,2.5,14,.054);
    const category=['Art history','Design','Cinema','Media'][Math.round((x+29)/4)];
    t.sign(label(category,{bg:'#352953',ratio:3}),x,1.69,81.165,.68,.22);
    for(let b=0;b<4;b++) {
      k.box(M.timber,x,.105+.5*b,86.5,.87,.058,10.64);
      for(let d=0;d<32;d++){
        const s=81.45+d*.317;
        k.ibox('matte',0xd1c7b1,x,.279+b*.5,s,.844,.22+(b*17+d*13)%9*.012,.029);
        if(d%3===0)k.ibox('matte',0xf0e8d0,x,.2+b*.5,s+.08,.85,.047,.069);
      }
    }
  }
  for(const x of [-31,-27,-23,-19,-15,-11]){
    k.ibox('satin',graphite,x,3.46,86.6,.21,.095,10.5);
    k.ibox('glow',0xfff1de,x,3.4,86.6,.15,.037,10.39);
    for(const s of [82,91])k.irod('metal',graphite,x,3.46,s,x,4.34,s,.015);
    if(x===-31||x===-23||x===-15)fixture(k,x,3.22,86.6,9,34);
  }
  // Concrete floor replaces the wood within the white cube. A second hung
  // exhibition spine breaks up the scale of the space seen through the door.
  t.slab(flags(0xfaf7ef),-33.7,-8.1,56.72,77.96,.034,.013);
  for(const x of [-30,-23,-15,-10]){
    k.ibox('satin',graphite,x,4.09,68,.108,.11,18.3);
    for(const s of [60.2,64.4,68.6,72.8,76.6]) {
      spot(k,x,3.98,s);fx.light(x,s,5.4,5.4,.049,0xffe9bd);
    }
  }
  for(const [x,s] of [[-24,63.2],[-20,68.2],[-25,73.6]])fx.shade(x,s,2.5,2.5,.054);
  for(const x of [-29,-19,-12])fixture(k,x,3.85,68,10,36,0xffedde);
  k.box(M.ivory,-28.3,1.63,69.3,.21,3.26,7.44);k.solid(-28.3,69.3,.12,3.75);
  for(const side of [-1,1])for(let i=0;i<3;i++) {
    const s=66.96+i*2.37;
    t.sign(exhibition('FOLD 0'+(i+1),'Screen print',i+4+side),-28.3+side*.12,1.71,s,1.63,1.83,side*pi/2);
    fx.wall(-28.3+side*.14,2.32,s,2.25,2.8,side*pi/2);
  }
  // Forum counter and pendant group. Preserve the central wheelchair aisle.
  flutes(k,21,90.73,19.5,.92);
  for(const x of [13,17,21,25,29]) {
    k.ibox('metal',0x586365,x,1.45,90.91,.036,.74,.035);
    lantern(k,x,89.87,4.34,2.75,.53);
    fx.light(x,89.91,4,3.2);
  }
  for(const [x,s] of [[13.6,84.4],[18.2,88.2],[24,84],[20.6,82.2],[23.8,88]]){
    fx.shade(x,s,4.6,3.1);lantern(k,x,s,4.34,2.39,.44);
  }
  for(const x of [15,25])fixture(k,x,3.2,86.9,10,38);
  studioEquipment(t);
}


// Harrow Hall's three representative rooms are reached from the same garden.
// These are illustrative cluster plans, not a reconstruction of a specific flat.
export function hallCluster(t){
  const {k,M}=t,fx=washes(k);
  t.slab(M.paving,35,39,54,141,.012,.08);
  for(const [x,s,title,zone] of [[49,94,'Reception & laundry','student'],[58,111,'Kitchen & dining','dining'],[49,128,'Study bedroom','suite']]){
    const floor=zone==='student'?M.granite:zone==='suite'?M.carpet:M.wood;
    t.room({x0:x-6,x1:x+6,s0:s,s1:s+10,h:3.05,floor,skin:M.ivory,door:[x-1.09,x+1.09],title,zone,accent:0x345f4a,sill:.77,head:2.73});
    t.slab(M.paving,39,x+2,s-4,s-1,.012,.1);
    t.slab(M.paving,x-2,x+2,s-1,s,.012,.1);
    k.box(M.buff,x,5.92,s+5,12.02,5.72,10.02);
    k.box(M.stone,x,8.75,s+5,12.4,.15,10.44);
    k.box(M.concrete,x,3.04,s-.88,4.2,.22,1.97);
    k.ibox('glow',0xffedc4,x,2.918,s-.92,2.33,.034,.15);
    for(const side of [-1,1]){
      k.box(M.buff,x+side*5.86,1.54,s,.32,3.08,.57);
      k.box(M.buff,x+side*1.35,1.54,s,.26,3.08,.5);
      for(const y of [4.57,7.23])for(const dx of [2.4,4.62]){
        k.box(M.glassDark,x+side*dx,y,s-.06,1.28,1.52,.1);
        k.box(M.stone,x+side*dx,y-.8,s-.14,1.48,.13,.24);
        k.ibox('metal',0x727b78,x+side*dx,y,s-.131,.07,1.5,.1);
      }
      for(const y of [1.01,2.1])k.ibox('metal',0xb7bdba,x+side*5.71,y,s+4.98,.065,.028,9.3);
      for(const ds of [2.4,5,7.6])k.ibox('glow',0xfff1d8,x+side*2.7,3,s+ds,1.82,.045,.112);
    }
    k.box(M.render,x,5.89,s-.12,2.62,5.48,.21);
    t.sign(label('HARROW HALL   /   '+title,{bg:'#25493c',ratio:5.8}),x,3.64,s-.26,5.9,.94);
    t.sign(label('Way out',{bg:'#19473e',ratio:4}),x,2.75,s+.29,1.24,.29,pi);
    entryMat(k,x,s+.96,2.45,1.45);
    fx.light(x,s+2.25,5,5);fixture(k,x-3.48,2.72,s+4,6,21);fixture(k,x+3.45,2.72,s+5,6,22);
    plant(k,x-4.9,s+1.31,1.08);
  }
  t.sign(wayfinding('Harrow Hall',{bg:'#244a3a',mode:'RECEPTION',arrow:'↑'}),37,2.68,60,4.55,.88);
  for(const x of [34.81,39.19])k.icyl('metal',graphite,x,1.36,60,.049,2.72);
  // Reception with a slatted oak front, post room, laundry and common room.
  flutes(k,45.95,97.33,3.7,.9);
  k.box(M.timber,45.95,1.02,97.7,3.8,.09,1.01);
  k.solid(45.95,97.7,1.94,.53);fx.shade(45.95,97.7,5.6,2.3);
  k.box(M.ivory,46.13,1.55,99.83,6.25,3.1,.14);k.solid(46.13,99.83,3.125,.07);
  t.sign(label('Reception',{bg:'#37574c'}),46,2.18,99.73,3.25,.68);
  t.sign(label('Laundry',{bg:'#37574c'}),48.29,2.45,99.73,1.2,.31);
  parcelLockers(k,43.58,97.67,pi/2,5,5,0x435455);
  for(const x of [44.35,45.49,46.63,47.77]){
    k.ibox('satin',0xe8e8e4,x,.55,103.12,1.08,1.1,1.06);
    k.icyl('metal',graphite,x,.49,102.56,.36,.076,pi/2);
    k.icyl('gloss',0x344c61,x,.49,102.51,.279,.05,pi/2);
    k.ibox('glow',0x9be4bf,x+.24,.97,102.57,.27,.078,.028);
    k.solid(x,103.1,.55,.61);
  }
  sofa(k,52,101.63,0x366960,0,3.05);coffeeTable(k,52,100.3,1.68,.78);
  armchair(k,54.1,99.67,0x99624d,-pi/2); plant(k,54.1,103.05,1.18);
  k.ibox('matte',graphite,52,1.58,96.6,2.6,1.5,.12);
  k.ibox('satin',graphite,52,.52,96.6,.18,1.04,.18); k.solid(52,96.6,1.34,.19);
  t.sign(exhibition('Smoke TV','Harrow Campus',3),52,1.58,96.69,2.5,1.4,pi);
  fx.shade(52,101.44,5,3.8);lantern(k,52,100.4,3.06,2.21,.48);
  // The kitchen has separate sink, preparation and hob runs. Front glass
  // stays clear at seated eye level and looks across the shared garden.
  k.box(M.timber,58,.51,120.1,10.72,.94,1.01);
  k.box(M.stone,58,1.01,120.1,10.8,.077,1.13);
  k.ibox('satin',0x658882,58,1.44,120.71,10.72,.92,.065);
  k.solid(58,120.13,5.4,.58);
  for(let i=0;i<14;i++){
    const x=53.06+i*.76;
    for(const y of [.53,2.19]){
      k.ibox('satin',y>1?0xe1dfd5:0xbca381,x,y,y>1?120.49:119.58,.74,.806,y>1?.46:.048);
      k.ibox('metal',0x657376,x,y+(y>1?-.3:.3),y>1?120.23:119.53,.29,.032,.035);
    }
    k.ibox('glow',0xffe6bc,x,1.758,120.39,.72,.021,.057);
  }
  for(const x of [55.35,60.68]){
    k.ibox('gloss',graphite,x,1.06,119.97,1.08,.025,.66);
    for(const dx of [-.26,.26])for(const ds of [-.15,.15])k.iring('metal',0x9e9c92,x+dx,1.08,119.97+ds,.113);
    k.ibox('gloss',0x353838,x,.55,119.53,1.02,.58,.08);
    k.ibox('metal',0xc2c5bd,x,.78,119.46,.86,.036,.048);
  }
  k.ibox('metal',0x99a3a4,58,1.06,120,1.48,.04,.68);
  k.ibox('satin',0x535f64,58,1.086,120,1.33,.018,.57);
  k.irod('metal',0xc3c5bf,58,1.09,120.36,58,1.54,120.36,.033);
  k.irod('metal',0xc3c5bf,58,1.54,120.36,58,1.5,120,.033);
  for(const x of [55.2,60.8]){
    roundTable(k,x,116.13,.91,.76);lantern(k,x,116.13,3,2.18,.44);
    for(let i=0;i<4;i++)stool(k,x+1.18*Math.cos(i*pi/2),116.13+1.18*Math.sin(i*pi/2),0x466358,.47);
    fx.shade(x,116.13,4.28,4.28);
  }
  // Study room and a private shower pod, with a second study area on the
  // other side of the hall. Sill, workstation and curtain are separate depths.
  k.box(M.ivory,48.08,1.52,134.58,.16,3.04,6.35); k.solid(48.08,134.58,.08,3.175);
  for(const x of [45.42,52.88]){
    k.box(M.timber,x,.755,128.81,2.84,.086,.78);
    k.solid(x,128.81,1.42,.42);
    for(const dx of [-1.22,1.22])k.box(M.timber,x+dx,.38,128.81,.12,.76,.72);
    armchair(k,x,129.87,0x375667,pi);
    for(let i=0;i<12;i++)k.ibox('matte',[0x754254,0xe8dec9,0x536d6d][i%3],x+.5+i*.055,.949,128.63,.042,.3+i%3*.02,.27);
    for(let i=0;i<7;i++)k.ibox('fabric',i%2?0x476965:0x577570,x+1.35+i*.09,1.52,128.44,.105,2.72,.13);
    k.box(M.timber,x,.26,133.22,1.43,.47,2.12);
    k.ibox('fabric',0xe7ded1,x,.58,133.22,1.44,.21,2.11);
    k.ibox('fabric',0x59807b,x,.71,132.98,1.48,.13,1.53);
    k.iball('fabric',0xfff6e8,x,.77,134,1.23,.23,.47);
    for(let i=0;i<6;i++)k.ibox('fabric',0xd3a16d,x,.78,132.36+i*.05,1.5,.026,.021);
    k.solid(x,133.22,.75,1.09);fx.shade(x,133.22,3.48,4.17);
    k.box(M.timber,x,1.12,134.37,1.52,1.24,.1);
    t.sign(exhibition('Fieldwork','2019',Math.floor(x)),x,2.16,134.3,.77,.71);
  }
  k.box(M.ivory,52.07,1.52,134.66,5.86,3.04,.15);k.solid(52.07,134.66,2.93,.075);
  k.box(M.ivory,51.25,1.52,136.24,.17,3.04,3.06);k.solid(51.25,136.24,.085,1.53);
  t.slab(flags(),48.23,51.15,134.81,137.7,.034,.013);
  k.ibox('satin',0xe8e7db,50.43,.13,136.98,1.3,.22,1.32);
  k.ibox('satin',0xf3eddb,49,.78,137.14,1.04,.25,.91); k.solid(49,137.14,.54,.49);
  k.ibox('gloss',0x98afb2,49,1.69,137.67,1.07,1.12,.06);
  k.irod('metal',0xc6ceca,50.49,1,137.61,50.49,2.24,137.61,.024);
  k.icyl('metal',0xc7d4cb,50.49,2.19,137.45,.132,.065);
  t.doors.sheet(50.47,136.27,1.39,.1,2.18);k.solid(50.47,136.27,.68,.052);
  fixture(k,49.34,2.85,136.28,4,16);
}

// Layer the middle distance behind the actual park. Retain the central view
// from The Street to a lawn instead of ending the floor at a blue horizon.
export function horizon(t){
  const {k,M}=t, trees=[];
  t.slab(M.planting,-250,250,-170,280,-.095,.2);
  for(let i=0;i<29;i++) {
    const x=-98+i*7;
    for(const s of [-27-i%3*3,163+i%4*2])trees.push({x,s,height:7+i%6});
  }
  for(let i=0;i<20;i++)for(const side of [-1,1])trees.push({x:side*(69+i%5),s:2+i*7,height:7+i%5});
  for(let i=0;i<12;i++)trees.push({x:-30+i*5.8,s:108+Math.sin(i)*4,height:7+i%4});
  for(const s of [75,85,96,109,123,136])for(const x of [-43,41,66])trees.push({x,s,height:6.8+Math.sin(s)*1.3});
  k.group.add(foliage(trees,{crownScale:.89}));
  for(let i=0;i<17;i++) {
    const x=-96+i*12,h=5.9+i%3*.68;
    k.box(i%2?M.brick:M.buff,x,h/2,-38,11.7,h,9);
    for(const sign of [-1,1]) k.push('satin',0x48515b,'box',x,h+.91,-38+sign*2.4,11.95,.28,5.32,-sign*.4);
    for(const y of [1.8,4.6])for(const dx of [-4,-1.7,1.7,4]) k.box(M.glassDark,x+dx,y,-33.42,1.35,1.42,.13);
  }
  for(const side of [-1,1])for(let i=0;i<8;i++) {
    const x=side*(88+i%3*6),s=16+i*21,h=8+(i*7%5)*2;
    k.box(i%3?M.buff:M.grey,x,h/2,s,13,h,19);
    for(let y=2;y<h-1;y+=3)k.box(M.glassDark,x-side*6.54,y,s,.13,1.25,17.4);
  }
  for(const x of [-6.6,6.6]){
    t.bench(x,99.5,pi); t.lamp(x,103,4.7);
  }
  for(const s of [105,118,131])t.lamp(38.85,s,4.15);
}
