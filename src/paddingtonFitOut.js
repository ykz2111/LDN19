// Fixed scenery beyond the concourse. Keep the platform tops at walking
// height and sink the apparent track bed by lowering the stock instead.
export function paddingtonFitOut(api,k) {
  const P=Math.PI;
  for (const [x,w,side] of [[-24.85,6.3,-1],[-13.5,9.6,0],[0,10.6,0],[13.5,9.6,0],[24.85,6.3,1]]) {
    k.ibox('matte',0xaaa79f,x,.015,77.25,w,.03,37.5);
    for(const d of [-1,1]) if(d!==side) {
      k.ibox('satin',0xe2c43c,x+d*(w/2-.45),.039,77.25,.13,.01,37.5);
      k.ibox('matte',0xd6d2c8,x+d*(w/2-.15),.039,77.25,.27,.01,37.5);
    }
  }
  for(const tx of [-20,-7,7,20]) {
    api.solid(tx,77.25,1.7,18.75);
    k.ibox('matte',0x4c4842,tx,.01,77.25,3.4,.02,37.5);
    for(let s=59;s<96;s+=.65) k.ibox('matte',0x3c342c,tx,.05,s,2.4,.08,.2);
    for(const d of [-.717,.717]) k.ibox('metal',0x65686a,tx+d,.09,77.25,.07,.14,37.5);
    k.ibox('metal',0x8b1e1a,tx,.78,59.15,2.5,.36,.25);
    for(const d of [-1,1]) {
      k.irod('metal',0x31343a,tx+d,0,59.1,tx+d,.9,59.1,.09);
      k.irod('metal',0x31343a,tx+d,.78,59.1,tx+d,0,60.4,.06);
      k.icyl('metal',0x141619,tx+d*.91,.78,58.95,.16,.2,P/2);
    }
    if(tx===7) continue; // One clear road between the occupied platforms.
    const paint=tx<0?0x123f39:0x34374b;
    k.ibox('satin',paint,tx,1.84,78,2.7,2.96,32);
    k.ibox('metal',0x1c2228,tx,3.4,78,2.55,.22,32);
    k.ibox('satin',paint,tx,1.67,61.86,2.58,2.85,1.5);
    k.ibox('gloss',0x152838,tx,2.22,60.9,2.36,1.23,.54);
    k.ibox('satin',0xe8b928,tx,1.08,60.72,2.35,1.22,1);
    k.ibox('metal',0x2a2c30,tx,.49,60.18,.32,.25,.38);
    for(const d of [-1,1]) {
      k.icyl('glow',0xfff6d8,tx+d*.86,1.16,60.2,.11,.08,P/2);
      k.icyl('glow',0xff2424,tx+d*.57,1.16,60.2,.065,.08,P/2);
      k.irod('metal',0x090d10,tx+d*.48,1.76,60.61,tx+d*.12,2.59,60.61,.024);
      for(let i=0;i<10;i++)
        k.ibox('gloss',0x152838,tx+d*1.36,2.13,64+i*3,.04,.94,2.16);
      for(const s of [65.5,77.5,89.5]) {
        k.ibox('satin',0xabaeb1,tx+d*1.38,1.58,s,.05,2.32,1.16);
        k.ibox('gloss',0x172531,tx+d*1.42,2.1,s,.04,.85,.77);
      }
      for(const s of [64,73,82,91]) for(const ds of [-.75,.75])
        k.icyl('metal',0x25272a,tx+d*1.05,.44,s+ds,.33,.23,0,0,P/2);
    }
    k.ibox('metal',0x1a1c1e,tx,.39,78,2.1,.48,30);
  }
  // Suspended concourse clock above the departure board.
  k.icyl('gloss',0xf3efe4,0,7.3,45,.92,.1,P/2);
  k.icyl('metal',0xc4a45a,0,7.3,45.08,1,.1,P/2);
  for(let i=0;i<12;i++){
    const a=i*P/6;
    k.ibox('matte',0x1a1814,Math.sin(a)*.78,7.3+Math.cos(a)*.78,44.93,.058,i%3?.07:.15,.02);
  }
  k.irod('matte',0x1a1814,0,7.3,44.9,.45,7.63,44.9,.034);
  k.irod('matte',0x1a1814,0,7.3,44.9,-.15,7.94,44.9,.024);
  for(const d of [-1,1]) {
    k.irod('metal',0x9aa2aa,d*.32,24.6,45,d*.32,8.2,45,.04);
    k.irod('metal',0x9aa2aa,d*4,24.45,45,d*4,6,45,.05);
  }
}
