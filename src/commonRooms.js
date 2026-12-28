import { roomKit } from './roomKit.js';

// Operator gallery furnishings. The links between photographed spaces and
// their dimensions are playable estimates, not measured building plans.
function amenities(id, name, title, detail, origin) {
  return {id, name:name+' · '+title, tourTitle:title, tag:name.toUpperCase(),
    detail, origin, suite:true, amenity:true, representative:true, note:'Estimated layout',
    width:10, depth:13, height:3.2, entry:{x:0,s:1,yaw:0,pitch:-.06,eye:1.6}};
}
export const feldaCommon=amenities('felda-common','Felda House','Study lounge & post room','Table football · Study · Laundry',11000);
export const scapeCommon=amenities('scape-common','Scape Wembley','Games lounge & cinema','Table tennis · Screening room',11100);

export function buildCommonRoom(spec,surfaces) {
  const k=roomKit({...spec},surfaces);
  const {box,rounded,rod,disc,oval,solid,shadow,print,panel,lamp,m}=k;
  const scape=spec.id===scapeCommon.id;
  const dark=0x23212a, orange=0xf76a20, oak=0xb99c7e;
  const block=(mat,x,s,w,d,h)=>{
    box(mat,x,h/2,s,w,h,d);
    solid(x,s,w,d);
  };
  box(m.oak,0,-.055,6.5,10,.11,13);
  box(0xece7df,0,3.25,6.5,10,.1,13);
  for(const x of [-5.05,5.05]) box(0xeae6df,x,1.6,6.5,.1,3.2,13);
  for(const s of [-.05,13.05]) box(0xf6f5f1,0,1.6,s,10,3.2,.1);
  // A central opening joins the lounge to its quieter rear rooms.
  for(const side of [-1,1]) block(scape?dark:oak,side*3,7,4,.16,3.2);
  box(scape?dark:oak,0,2.77,7,2,.86,.16);
  for(const s of [1.6,4.7,9,11.6]){
    lamp(0,2.87,s,scape&&s>7?2:8,0xffeee0,8);
    box(m.white,0,3.16,s,1.15,.06,.36);
  }
  const glazing=print(512,512,g=>{
    const sky=g.createLinearGradient(0,0,0,512);
    sky.addColorStop(0,'#d0e3f0'); sky.addColorStop(1,'#faf6e9');
    g.fillStyle=sky; g.fillRect(0,0,512,512);
    for(let i=0;i<8;i++){
      g.fillStyle=i%2?'#b8b2a8':'#a2aab3';
      const y=180+60*Math.sin(i*37);
      g.fillRect(i*64,y,64,360);
      g.fillStyle='#84949e';
      for(let j=0;j<7;j++) g.fillRect(64*i+10,y+12+j*45,38,28);
    }
  },true);
  for(let i=0;i<5;i++){
    panel(glazing,-4.97,1.58,.72+1.36*i,1.31,2.94,Math.PI/2);
    box(dark,-4.95,1.6,1.36*i,.08,3.2,.05);
  }
  function table(x,s,w,d,top) {
    solid(x,s,w,d);
    shadow(x,s,w+.35,d+.35);
    box(top,x,.76,s,w,.06,d);
    for(const a of [-1,1]) for(const b of [-1,1])
      box(m.steel,x+a*(w/2-.08),.37,s+b*(d/2-.08),.055,.74,.055);
  }
  function chair(x,s,mat){
    shadow(x,s,1.1,1);
    solid(x,s,.86,.85);
    rounded(mat,x,.28,s,.84,.48,.8,.09);
    rounded(mat,x,.69,s-.34,.86,.79,.19,.08,0,0,-.09);
    for(const a of [-1,1]) rounded(mat,x+a*.38,.52,s,.12,.32,.82,.055);
  }
  if(scape){
    for(let i=0;i<8;i++){
      const s=3.1+i*.52;
      box(dark,0,3.17,s,10,.055,.15);
      box(dark,4.97,1.6,s,.055,3.2,.15);
    }
    for(let i=0;i<9;i++){
      const s=.72+i*.65, y=2.38+.25*Math.sin(i*8);
      rod(dark,-3,y,s,-3,3.2,s,.008);
      if(i%3===0) disc(0xb52a22,-3,y,s,.25,.42,.045);
      else oval(0xffdda3,-3,y,s,.38,.38,.38);
    }
    table(-1.85,3.7,1.525,2.74,0x297659);
    box(0xfafafa,-1.85,.795,3.7,.018,.008,2.74);
    box(dark,-1.85,.872,3.7,1.76,.154,.014);
    box(m.white,-1.85,.95,3.7,1.76,.015,.018);
    oval(orange,-1.52,.818,3.03,.05,.05,.05);
    for(let i=0;i<4;i++)chair(1.7+i*.89,3.9,0xa53d54);
    box(0x443463,0,.009,10,10,.018,5.9);
    for(const side of [-1,1])for(let i=0;i<54;i++)
      box(i%2?0x352543:0x241e34,side*4.96,1.6,7.1+i*.11,.08,3.2,.108);
    box(dark,0,1.68,12.93,5.18,2.74,.10);
    box(0xede8de,0,1.68,12.86,5,2.56,.04);
    box(dark,0,2.96,8.75,.65,.38,.54);
    for(const side of [-1,1])for(let i=0;i<3;i++)
      chair(side*(1.15+i*.9),8.83,0x524c49);
    for(const x of [-3.6,3.6]){
      oval(0xbf3227,x,.33,11,1.28,.72,1.04);
      solid(x,11,1.2,1);
    }
  }else{
    box(orange,-2.62,.009,3.6,4.7,.018,6.4);
    for(let i=0;i<3;i++) chair(-3.92+i*1.04,1.9,[0x136b87,0x165878,0xddd4bc][i]);
    disc(m.white,-2.82,.48,3.22,.67,.06);
    disc(dark,-2.82,.22,3.22,.18,.44);
    solid(-2.82,3.22,1.28,1.28);
    for(const x of [-1.6,-2.38])disc(orange,x,.22,4.18,.32,.44,.26);
    for(let i=0;i<6;i++) box(oak,-4.85+i*.74,1.55,5.45,.055,3.1,.38);
    for(let i=0;i<6;i++) box(oak,-3, .15+i*.57,5.45,3.76,.045,.38);
    solid(-3,5.45,3.76,.38);
    box(dark,-3,1.47,5.22,2.12,1.24,.095);
    table(2.6,3.55,1.06,1.67,0x49794c);
    for(const side of [-1,1]) box(oak,2.6+side*.54,.84,3.55,.055,.23,1.76);
    for(let i=0;i<8;i++){
      const s=2.86+i*.195;
      rod(m.chrome,1.73,.91,s,3.47,.91,s,.014);
      for(const x of [2.28,2.6,2.92])disc(i%2?0xd33023:0x24457e,x,.89,s,.034,.16);
    }
    table(4.62,3.6,.68,5.4,oak);
    for(const s of [1.5,2.8,4.1,5.4])disc(orange,3.88,.27,s,.25,.54);
    block(0xf2eee6,0,11,.12,4,3.2);
    const mail=print(1024,1024,g=>{
      g.fillStyle='#653515';g.fillRect(0,0,1024,1024);
      g.font='bold 14px sans-serif';
      for(let i=0;i<12;i++)for(let j=0;j<6;j++){
        const x=171*j,y=i*85;
        g.fillStyle='#ee7213';g.fillRect(x,y,168,82);
        g.fillStyle='#422311';g.fillRect(x+12,y+10,140,5);
        g.fillStyle='white';g.fillRect(x+52,y+37,55,22);
        g.fillStyle='#292732';g.fillText(String(501+i*6+j),x+64,y+53);
        g.fillRect(x+136,y+41,9,11);
      }
    });
    for(const x of [-4.94,-.12]) panel(mail,x,1.57,10.96,3.78,1.94,x< -1?Math.PI/2:-Math.PI/2);
    const sign=print(512,128,g=>{
      g.fillStyle='#fff7e9';g.fillRect(0,0,512,128);
      g.font='bold 80px sans-serif';g.fillStyle='#db611e';g.fillText('Post Room',44,92);
    });
    panel(sign,-2.5,2.28,12.97,2.6,.65);
    for(let i=0;i<4;i++){
      const x=1.28+i*.86;
      block(m.white,x,12.4,.82,.89,1.05);
      box(dark,x,.93,11.94,.72,.12,.05);
      oval(m.steel,x,.49,11.93,.62,.62,.09);
      oval(dark,x,.49,11.89,.51,.51,.08);
    }
  }
  const built=k.flush();
  (built.group.userData.views ??= []).push(glazing);
  return built;
}
