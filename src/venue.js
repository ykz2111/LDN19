import { venueLighting } from './venueLighting.js';
import * as THREE from 'three';
import { roomKit } from './roomKit.js';

// Backrests share a draw call. Leave radial gangways and vomitories clear.
export function seating(parent,cx,cs,rx,rs,tiers,colour,entry=false) {
  const transforms=[];
  const pose=new THREE.Object3D();
  for(const {inR,outR,y0,y1} of tiers){
    const rows=Math.floor((outR-inR)*Math.min(rx,rs)/.85);
    for(let j=0;j<rows;j++){
      const t=(j+.5)/rows,r=inR+(outR-inR)*t;
      const count=Math.floor(Math.PI*(rx+rs)*r/.55);
      for(let i=0;i<count;i++){
        const a=i/count*Math.PI*2;
        if(entry && Math.sin(a)<0 && Math.abs(Math.cos(a))<.18) continue;
        if(Math.abs(Math.sin(a*16))<.17 || (j<4&&Math.abs(Math.sin(a*8))<.23))continue;
        pose.position.set(cx+rx*r*Math.cos(a),y0+(y1-y0)*t+.34,-cs-rs*r*Math.sin(a));
        pose.rotation.y=a+Math.PI/2;
        pose.updateMatrix();
        transforms.push(pose.matrix.clone());
      }
    }
  }
  const seats=new THREE.InstancedMesh(new THREE.BoxGeometry(.46,.51,.10),
    new THREE.MeshStandardMaterial({color:colour,roughness:.7}),transforms.length);
  transforms.forEach((matrix,i)=>seats.setMatrixAt(i,matrix));
  parent.add(seats);
  return seats;
}

// Two units a side open onto the avenue. Positions match the fascia titles.
export const AVENUE_UNITS = [
  {id:'o2-lounge',side:-1,s:79,label:'Enter Lounge'},
  {id:'o2-grill',side:-1,s:97,label:'Enter Grill'},
  {id:'o2-coffee',side:1,s:79,label:'Enter Coffee'},
  {id:'o2-dining',side:1,s:97,label:'Enter Dining'}
];
export const AVENUE_DOOR_X = 6.2;

// North Greenwich is a separate quick-travel area. Dimensions of the
// entrance, internal avenue and stage are estimates. Dome span is 365 m.
export function buildArena(surfaces){
  const spec={id:'greenwich',name:'The O2',tag:'NORTH GREENWICH · ESTIMATE',
    width:60,depth:183,height:52,origin:12500,rot:0,entryS:2,entryPitch:.16,pace:5.2};
  const k=roomKit(spec,surfaces);
  const {group,box,rod,panel,print,m,disc}=k;
  const obstacles=[];
  const steel=0x343e50, blue=0x083b87, gold=0xf5bd1a;
  function wall(x,s,w,d,h,colour){
    box(colour,x,h/2,s,w,h,d);
    obstacles.push([x-w/2-.26,x+w/2+.26,s-d/2-.26,s+d/2+.26]);
  }
  function sign(text,x,y,s,w,h,bg='#072e72'){
    const texture=print(1024,256,g=>{
      g.fillStyle=bg;g.fillRect(0,0,1024,256);
      g.textAlign='center';g.textBaseline='middle';g.fillStyle='white';
      g.font='bold 166px Arial';g.fillText(text,512,134,932);
    },true);
    panel(texture,x,y,s,w,h);
  }
  const centre=246;
  const roof=new THREE.Mesh(new THREE.LatheGeometry(Array.from({length:33},(_,i)=>{
    const t=i/32;
    return new THREE.Vector2(182.5*t,52-42*t*t);
  }),144),new THREE.MeshStandardMaterial({
    color:0xf5f2ea,side:THREE.DoubleSide,roughness:0.78,metalness:0.04,name:'o2-membrane'
  }));
  roof.position.z=-centre;
  group.add(roof);
  box(0x92979e,0,-.12,140,500,.24,520);
  for(let i=0;i<12;i++){
    const a=2*Math.PI*(i+.5)/12;
    const point=(r,y,angle=a)=>[r*Math.sin(angle),y,centre-r*Math.cos(angle)];
    const top=point(120,100);
    rod(gold,...point(92,0),...top,1.4,.78,12);
    for(const delta of [-.19,0,.19]){
      rod(m.steel,...top,...point(182,10,a+delta),.096);
      rod(m.steel,...top,...point(64,47,a+delta),.09);
    }
  }
  // Glazed entrance and sheltered pedestrian avenue.
  for(const side of [-1,1]){
    wall(side*58,63,106,2,11,0x59748b);
    for(let i=0;i<34;i++)box(steel,side*(5+3*i),5.5,61.92,.17,11,.2);
    for(let i=0;i<7;i++){
      const s=9+i*7;
      wall(side*13,s,.19,.19,7,steel);
      rod(m.white,side*13,7,s,side*11,7,s,.065);
      box(m.white,side*11,6.95,s,.58,.12,.43);
      wall(side*20,s,5,4,.65,0x434a48);
      k.oval(0x437244,side*20,1.08,s,5,1.3,4);
    }
    for(let i=0;i<6;i++){
      const s=70+i*9;
      wall(side*20,s,22,8.95,9,i%2?steel:0x735542);
      const open=AVENUE_UNITS.some(unit=>unit.side===side&&unit.s===s);
      for(let j=-3;j<=3;j++){
        if(open&&Math.abs(j)<=1)continue;
        box(j%2?0x38536b:0x95816f,side*8.95,2.4,s+j,.15,4.7,.92);
      }
      if(open){
        for(const j of [-1.7,1.7])box(steel,side*8.9,1.55,s+j,.14,3.1,.14);
        box(gold,side*8.88,3.15,s,.16,.12,3.5);
      }
      box(i%2?gold:blue,side*8.85,5.25,s,.4,.84,8.9);
    }
    wall(side*18,120,28,2,15,steel);
  }
  box(m.white,0,9,59,46,.55,10);
  sign('The O₂',0,10.8,53.9,13,4);
  sign('ARENA',0,6,118.92,9,2);
  // North Greenwich Underground (Jubilee line) station entrance pavilion on Peninsula Square.
  // Placed clear of the s >= 9 lampposts/planters and the central avenue.
  {
    const sx = -14.2, ss = 4.4;
    wall(sx - 2.2, ss, 1.1, 5.4, 5.0, 0x164191);
    box(0x2054b5, sx - 1.55, 2.4, ss, .18, 4.4, 5.0);
    box(steel, sx + .3, 4.75, ss, 5.2, .36, 5.6);
    box(m.glass, sx + .3, 4.97, ss, 4.8, .08, 5.2);
    for (const dz of [-2.3, 2.3]) {
      rod(0x1b4ca8, sx + 2.3, 0, ss + dz, sx + 1.6, 4.7, ss + dz, .18);
      obstacles.push([sx + 1.9, sx + 2.7, ss + dz - .35, ss + dz + .35]);
    }
    box(0x102336, sx - 1.5, 1.7, ss, .22, 3.2, 3.4);
    box(m.light, sx + .3, 4.52, ss, 3.8, .07, 4.2);
    const ngSign = print(1024, 256, g => {
      g.fillStyle = '#0e2854'; g.fillRect(0, 0, 1024, 256);
      g.fillStyle = '#7b858f'; g.fillRect(0, 0, 1024, 18);
      g.beginPath(); g.arc(130, 134, 68, 0, Math.PI * 2); g.lineWidth = 22; g.strokeStyle = '#dc241f'; g.stroke();
      g.fillStyle = '#0019a8'; g.fillRect(34, 110, 192, 48);
      g.fillStyle = '#ffffff'; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.font = 'bold 24px Arial'; g.fillText('UNDERGROUND', 130, 135, 178);
      g.textAlign = 'left';
      g.font = 'bold 72px Arial'; g.fillText('NORTH GREENWICH', 258, 104, 730);
      g.fillStyle = '#ffd670'; g.font = 'bold 42px Arial';
      g.fillText('JUBILEE LINE  ·  PLATFORMS ↓', 258, 184, 730);
    }, true);
    panel(ngSign, sx + 2.95, 4.75, ss, 5.4, 1.35, Math.PI / 2);
    panel(ngSign, sx + .3, 4.75, ss + 2.85, 4.8, 1.2, 0);
  }
  // East bus standing row on Peninsula Square. Posts collide; the canopy is
  // overhead, leaving the dome door and the Jubilee pavilion clear.
  for(const bx of [17.5,25.5]){
    for(const ds of [-1.7,1.7])wall(bx,3.9+ds,.14,.14,3.2,steel);
    box(steel,bx+1.6,3.15,3.9,3.4,.1,3.8);
    box(m.glass,bx+1.6,1.5,2.25,3.1,1.4,.06);
    box(0x102336,bx-.1,2.35,3.9,.08,1.5,.5);
  }
  sign('BUSES',21.6,3.45,3.9,4.2,.7,'#102336');
  for(let s=68;s<119;s+=6){
    box(steel,0,9.5,s,19,.26,.34);
    for(const x of [-6,0,6])box(m.white,x,9.29,s,3,.12,.35);
  }
  // The lower entry is cut out of both seating banks.
  const tiers=[{inR:.51,outR:.74,y0:.2,y1:10},{inR:.76,outR:.99,y0:12,y1:23}];
  const cy=159;
  for(const t of tiers){
    const bank=new THREE.Mesh(new THREE.CylinderGeometry(66*t.outR,66*t.inR,t.y1-t.y0,112,1,true,.18,Math.PI*2-.36),
      new THREE.MeshStandardMaterial({color:0x18202c,side:THREE.DoubleSide}));
    bank.scale.z=1.15;
    bank.position.set(0,(t.y1+t.y0)/2,-cy);
    group.add(bank);
  }
  seating(group,0,cy,66,75.9,tiers,0x255391,true);
  box(0x343746,0,.001,159,70,.002,79);
  box(0x191b25,0,26,172,105,1,106);
  wall(0,190,42,13,1.5,0x171820);
  box(steel,0,8,194,41,13,.4);
  sign('The O₂',0,8,193.7,25,10,'#143565');
  for(const x of [-19,19]){
    box(m.steel,x,10,184,1,20,1);
    for(let j=0;j<7;j++)box(0x151720,x*.9,13-j*.67,184,1.4,.6,.92);
  }
  for(let i=0;i<20;i++)box(m.white,-19+i*2,18,184,.45,.35,.55);
  // Keep the walkable area inside the raked stands.
  for(let s=121;s<184;s++){
    const half= Math.max(3.6,32*Math.sqrt(Math.max(0,1-((s-cy)/37)**2)));
    obstacles.push([-32,-half,s-.01,s+1.01],[half,32,s-.01,s+1.01]);
  }
  // The trade fronts continue behind a brass reveal and a lit clerestory.
  for (const side of [-1,1]) {
    const titles=['DINING','LOUNGE','KITCHEN','GRILL','COFFEE','BAR'];
    for(let i=0;i<6;i++) {
      const s=70+i*9;
      const name=print(512,96,g=>{
        g.fillStyle='#1f2c3f'; g.fillRect(0,0,512,96);
        g.fillStyle='#f8efd5';g.textAlign='center';g.font='600 64px Arial';
        g.fillText(titles[(i+(side>0?3:0))%6],256,70);
      },true);
      panel(name,side*8.59,5.25,s,4.4,.78,-side*Math.PI/2);
      box(m.light,side*8.62,4.68,s,.11,.08,8.85);
      const open=AVENUE_UNITS.some(unit=>unit.side===side&&unit.s===s);
      for(let j=-4;j<=4;j++) {
        if(open&&Math.abs(j)<=1)continue;
        box(m.steel,side*8.76,2.4,s+j,.15,4.8,.074);
        box(m.glass,side*8.81,2.4,s+j,.035,4.68,.92);
      }
    }
    const tx=side*8;
    wall(tx,58,4,1.82,1.07,blue);
    box(m.steel,tx,1.11,58,4.17,.094,1.93);
    for(const dx of [-1.84,0,1.84])box(steel,tx+dx,2.12,57.29,.12,2,.14);
    box(m.glass,tx,2.24,57.29,3.8,1.75,.05);
    box(blue,tx,3.27,57.29,4.2,.7,.21);
    sign('TICKETS',tx,3.27,57.16,3.8,.59);
    for(const x of [tx-1.6,tx+1.6]){
      for(let j=0;j<4;j++) {
        const s=50+j*1.8;
        disc(m.steel,x,.03,s,.23,.06);
        obstacles.push([x-.31,x+.31,s-.3,s+(j<3?1.8:.3)]);
        rod(m.steel,x,0,s,x,.95,s,.043);
        if(j<3)box(blue,x,.81,s+.9,.04,.12,1.8);
      }
    }
    // Suspended stage ladders and side screens.
    for(const dx of [-.54,.54])rod(m.steel,side*19+dx,1.5,183.3,side*19+dx,20,183.3,.09);
    for(let i=0;i<15;i++)rod(m.steel,side*19-.54,1.5+i*1.18,183.3,side*19+.54,2.68+i*1.18,183.3,.063);
    for(let i=0;i<9;i++){
      box(i%2?blue:0x28b7db,side*(14+i*.34),8.4,193.3,.24,10+Math.cos(i)*2,.36);
    }
    for(let j=0;j<12;j++)box(m.light,side*(.4+j*1.57),1.25,183.46,1.22,.048,.12);
    for(let i=0;i<8;i++){
      const a=side*(.38+i*.36);
      box(steel,49.5*Math.sin(a),11,cy-56.9*Math.cos(a),18,2,.65,a);
      box(blue,49.02*Math.sin(a),11.23,cy-56.38*Math.cos(a),17.84,.93,.14,a);
    }
  }
  for(const y of [16.87,17.74])rod(m.steel,-19,y,184,19,y,184,.11);
  for(let i=0;i<36;i++)rod(m.steel,-19+i*1.05,16.87,184,-17.95+i*1.05,17.74,184,.065);
  for(const x of [-15,-9,-3,3,9,15])disc(steel,x,16.5,184,.28,.62);
  venueLighting(group,true,[-15,-9,-3,3,9,15].map(x=>[x,16.17,184]),0x55caff);
  const built=k.flush();
  group.userData.daylight=false;
  spec.links=AVENUE_UNITS.map(unit=>({
    x:unit.side*AVENUE_DOOR_X,s:unit.s,radius:1.6,target:unit.id,
    arrivalX:0,arrivalS:2.2,arrivalYaw:0,door:true,label:unit.label
  }));
  return {...built,obstacles};
}
