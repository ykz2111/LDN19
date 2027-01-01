// Adapted from Grok's auditorium design to fit the 6.7 m soffit and the
// existing open aisle. The screen sits just in front of the stepped surround.
export function cinemaFitOut(k) {
  const red=0x79192a, gold=0xc39a52, wine=0x3a1019, ivory=0xffdb9c;
  for(const [w,h,s,colour,finish,d] of [
    [11.2,6.52,73.45,gold,'satin',.19],
    [10.4,6.26,73.34,red,'gloss',.14],
    [9.56,5.21,73.25,gold,'metal',.06]
  ]) k.ibox(finish,colour,-14.92,3.35,s,w,h,d);
  k.ibox('fabric',red,-14.92,6.24,73.05,10.7,.76,.38);
  for(let i=0;i<4;i++) k.ibox('satin',gold,-14.92,5.88+i*.13,72.84,9.25-i*.35,.055,.11);
  k.ibox('gloss',wine,-14.92,.26,72.49,10.65,.44,1.28);
  k.ibox('satin',gold,-14.92,.5,71.88,10.64,.04,.12);
  for(let i=0;i<9;i++) k.icyl('glow',ivory,-18.92+i,.54,71.9,.038,.028);
  k.solid(-14.92,72.63,5.36,.81);

  for(const dir of [-1,1]) {
    const x=-15+dir*5.39;
    for(let i=0;i<6;i++) k.icyl('fabric',i%2?wine:red,-14.92+dir*(4.59+i*.136),3.49,72.85,.115,6.04);
    k.icyl('satin',gold,-14.92+dir*4.52,3.38,72.72,.046,5.76);
    k.ibox('fabric',wine,x,3.35,66.1,.12,6.6,14.55);
    k.solid(x,66.1,.06,7.27);
    for(const h of [.21,1.36,5.56,6.3]) k.ibox('metal',gold,x-dir*.07,h,66.1,.08,.048,14.55);
    for(let i=0;i<6;i++) {
      const s=60.16+i*2.15;
      k.ibox('fabric',red,x-dir*.077,3.52,s,.07,3.8,1.91);
      k.icyl('satin',gold,x-dir*.12,3.4,s-.98,.035,6.3);
      k.ibox('satin',gold,x-dir*.139,2.9,s,.08,1.12,.36);
      k.ibox('glow',ivory,x-dir*.203,2.92,s,.104,.96,.21);
      for(const h of [2.4,3.44]) k.ibox('metal',gold,x-dir*.2,h,s,.16,.08,.32);
    }
    const jamb=-13.4+dir*1.73;
    k.ibox('satin',gold,jamb,1.39,58.74,.11,2.74,.12);
    k.ibox('satin',gold,-11.05+dir*.49,.082,65.34,.045,.028,12.86);
  }
  k.ibox('fabric',0x20161a,-15,.058,66.1,10.85,.016,14.65);
  k.ibox('fabric',0x50202a,-11.05,.072,65.34,1.02,.022,12.86);
  for(let i=0;i<9;i++) k.icyl('glow',ivory,-11.05,.093,60.1+i*1.38,.035,.018);
  for(let i=0;i<3;i++) k.ibox('satin',gold,-13.4,2.76+i*.15,58.74,3.6-i*.54,.075,.16);
  for(let i=0;i<5;i++) for(let j=0;j<4;j++) {
    const x=-19.4+i*2.2,s=60.5+j*3.22;
    k.ibox('satin',gold,x,6.58,s,2.16,.06,2.99);
    k.ibox('matte',0x33262b,x,6.52,s,2.07,.08,2.89);
    k.icyl('glow',ivory,x,6.46,s,.11,.035);
  }
  k.icyl('satin',gold,-15,6.22,66.1,.84,.12);
  k.icyl('glow',ivory,-15,6.13,66.1,.61,.077);
  k.lamp(0xffcd86,8,10,-15,5.88,66.1);
}
