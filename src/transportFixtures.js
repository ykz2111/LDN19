import { canvasTexture, fitText } from './interiorKit.js';

// Measurements in local metres. Keep contact geometry in the same kit as the
// visible parts so both the district planner and West Trips inherit it.
export function trolley(k, x, s) {
  const steel = 0xbac6cb, rubber = 0x262b30;
  for (const dir of [-1, 1]) {
    const u = x + dir * .255;
    k.irod('metal', steel, u, .19, s-.46, u, .19, s+.46, .025);
    k.irod('metal', steel, u, .19, s-.21, u, 1.03, s-.48, .024);
    for (const d of [-.36, .36]) {
      k.icyl('matte', rubber, u, .105, s+d, .085, .052, 0, 0, Math.PI/2);
      k.icyl('metal', steel, u, .105, s+d, .043, .06, 0, 0, Math.PI/2);
    }
    for (const h of [.67,.83]) k.irod('metal', steel, u,h,s-.41,u,h,s+.07,.014);
  }
  for (let i=0;i<7;i++) k.ibox('metal',steel,x,.19,s-.39+i*.13,.5,.028,.052);
  k.ibox('metal',steel,x,.66,s-.16,.52,.025,.46);
  for (const d of [-.39,.06]) k.ibox('satin',0x513568,x,.75,s+d,.52,.17,.025);
  k.irod('matte',rubber,x-.29,1.03,s-.48,x+.29,1.03,s-.48,.033);
  k.solid(x,s,.3,.51);
}

// Historic England list entry 1485378. White Mark 1 with a solid rear
// panel, three single lights and two Private panels facing the tracks.
export function staffKiosk(k, x, s) {
  const enamel=0xeeeae0, frame=0x787e81;
  k.ibox('metal',frame,x,.045,s,.96,.09,.96);
  k.ibox('satin',enamel,x,1.15,s+.44,.92,2.2,.06);
  k.ibox('satin',enamel,x,2.29,s,1,.16,1);
  k.push('satin',enamel,'ball',x,2.36,s,.97,.15,.97);
  const plate=canvasTexture(320,80,(g,w,h)=>{
    g.fillStyle='#fffae8'; g.fillRect(0,0,w,h);
    fitText(g,'Private',w/2,h/2,w-24,54,'#242932',700,'center');
  });
  for (const dir of [-1,1]) {
    for(const d of [-.41,.41]) k.ibox('satin',enamel,x+dir*.41,1.15,s+d,.11,2.2,.11);
    k.sign(plate,x+dir*.482,2.1,s,.7,.175,dir*Math.PI/2);
  }
  for (const dir of [-1,0,1]) {
    const side=dir!==0, u=x+dir*.435, v=side?s:s-.435, yaw=side?Math.PI/2:0;
    k.ibox('satin',enamel,u,.18,v,.76,.22,.07,yaw);
    k.ibox('satin',enamel,u,2.1,v,.76,.23,.09,yaw);
    k.ibox('metal',frame,u,1.14,v,.75,1.71,.045,yaw);
    k.ibox('gloss',0x465e69,u,1.14,v,.68,1.64,.05,yaw);
  }
  // Raised glazing beads, door hinges and the thin flange below the Mark 1
  // roof catch light at eye level without filling the three single lights.
  k.ibox('satin',0xd6d2c8,x,2.24,s,1.015,.035,1.015);
  for(const dir of [-1,1]){
    for(const offset of [-.35,.35])k.ibox('metal',frame,x+dir*.465,1.14,s+offset,.025,1.68,.026);
    k.ibox('metal',frame,x+dir*.35,1.14,s-.468,.026,1.68,.025);
  }
  for(const h of [.46,1.86])k.icyl('metal',frame,x-.38,h,s-.478,.021,.12);
  k.irod('metal',frame,x+.32,.94,s-.5,x+.32,1.25,s-.5,.021);
  k.solid(x,s,.48,.5);
}

export function checkInCounter(k,x,s,width) {
  const half=width/2, steel=0xadb6bb;
  k.ibox('matte',0x343b42,x,.11,s,width-.14,.18,.92);
  k.ibox('satin',0xd6d9d9,x,.56,s,width,.78,1);
  k.ibox('metal',steel,x,.98,s,width+.08,.075,1.1);
  k.ibox('glow',0xffe6bc,x,.9,s-.51,width-.1,.027,.02);
  for(const dir of [-1,1]) {
    const u=x+dir*half*.52;
    k.icyl('metal',steel,u,1.17,s,.036,.34);
    k.ibox('matte',0x192331,u,1.4,s,.69,.42,.09);
    k.ibox('glow',0x40709a,u,1.4,s+.049,.62,.35,.01);
    k.ibox('matte',0x242936,u,1.035,s+.32,.47,.03,.17);
  }
  k.ibox('metal',steel,x,2.26,s,width,.12,.48);
  k.ibox('glow',0xfff3da,x,2.19,s,width-.12,.022,.29);
  for(const dir of [-1,1]) k.icyl('metal',steel,x+dir*(half-.1),1.6,s,.04,1.24);
  k.solid(x,s,half+.04,.55);
}
