import * as T from 'three';

// A two-metre bay, measured along the frontage, up from B1 and out
// towards the aisle. Keep the centre bay free for paired entrance doors.
export const finishes = {
  BOOKS: [0x663727,0x354548], FLORIST: [0x245649,0x89aa8a],
  'CAFÉ': [0x813428,0xd39865], TAILOR: [0x24364a,0x977257],
  DELI: [0x94452c,0xebe0be], OPTICIANS: [0x18546a,0xc0dce1],
  JEWELLERY: [0x312438,0x432940]
};
export function displayKit(batch,box) {
  const brass=0xedbc70, ivory=0xffedd2, black=0x20232b;
  const enamel=new T.MeshStandardMaterial({roughness:.36});
  const metal=new T.MeshStandardMaterial({roughness:.24,metalness:.68});
  const glow=new T.MeshBasicMaterial({color:0xffe6bb});
  const petal=new T.SphereGeometry(1,6,4);
  const ring=new T.TorusGeometry(1,.095,6,24);
  const ball=new T.SphereGeometry(1,10,7);
  const drum=new T.CylinderGeometry(1,1,1,16);
  const profile=points=>new T.LatheGeometry(points.map(([r,y])=>new T.Vector2(r,y)),16);
  const bust=profile([[0,0],[.7,0],[.62,.12],[1,.54],[.98,.65],[.42,.84],[.38,1],[0,1]]);
  const cup=profile([[0,0],[.57,0],[.95,.72],[1,1],[.91,1],[.86,.75],[0,.75]]);
  const shade=profile([[0,0],[1,0],[.94,.27],[.23,.86],[.2,1],[0,1]]);
  return (shop,u,v,a,b,j,hero)=>{
    const [frame]=finishes[shop];
    const part=(geo,t,h,d,w,height,depth,color,material=enamel)=>{
      batch.add(geo,material,u+b*t-a*d,h-5,v+a*t-b*d,w,height,depth,0,
        Math.atan2(-a,b),0,color,false);
    };
    const slab=(t,h,d,w,height,depth,color,lit=false)=>
      box(u+b*t-a*d,h-5,v+a*t-b*d,a?depth:w,height,b?depth:w,color,lit);
    const pendant=(t,h,r)=>{
      part(drum,t,(3.56+h+.24)/2,.64,.012,3.56-h-.24,.012,black);
      part(shade,t,h,.64,r,.24,r,frame,metal);
      part(ball,t,h-.035,.64,.08,.08,.08,ivory,glow);
      part(drum,t,h-.01,.64,r*.89,.019,r*.89,ivory,glow);
    };
    // Stagger the merchandise between the four bays of a shop.
    const variant=(j+4)/2;
    slab(-.94,1.8,.21,.10,3.6,.18,frame);
    slab(.94,1.8,.21,.10,3.6,.18,frame);
    slab(0,3.55,.31,1.78,.09,.38,frame);
    slab(0,3.49,.38,1.62,.03,.13,ivory,true);
    if(!j){
      slab(0,1.69,.2,1.78,3.38,.08,0x24383e);
      for(const side of [-1,1]){
        slab(side*.43,1.78,.25,.78,2.95,.03,0x46606a);
        slab(side*.12,1.25,.32,.045,.78,.12,brass);
      }
      return;
    }
    if(shop==='FLORIST'){
      if(!hero){
        part(drum,0,.29,.58,.25,.58,.25,0x967359,metal);
        part(cup,0,.58,.58,.34,.54,.34,ivory);
      }
      for(let k=-3;k<=3;k++){
        const h=1.21+.18*Math.cos(k*.76)+.09*Math.sin(variant+k);
        const t=k*.137;
        const tint=[0xf88067,0xffcb76,0xb02e57,0xffeee0][(k+3+variant)%4];
        part(ball,t*.65,h-.21,.57,.17,.24,.14,0x326643);
        for(let n=0;n<5;n++){
          const angle=n*2*Math.PI/5;
          part(petal,t+.077*Math.cos(angle),h+.077*Math.sin(angle),.65,.071,.074,.081,tint);
        }
        part(ball,t,h,.72,.05,.05,.045,0xffcc66);
      }
      for(const side of [-1,1]){
        const count=5+((variant+side+2)%4);
        part(drum,side*.69,3.47-count*.07,.4,.016,count*.14,.016,0x456938);
        for(let n=0;n<count;n++)
          part(petal,side*(.69+.065*(n%2?1:-1)),3.39-n*.14,.4,.099,.149,.055,n%2?0x456938:0x78914d);
      }
    }else if(shop==='TAILOR'){
      for(const t of [-.75,.75]) slab(t,3.13,.62,.03,.75,.03,brass);
      if(!hero)slab(0,2.75,.62,1.54,.05,.05,brass);
      slab(.25,2.54,.62,.024,.42,.024,brass);
      slab(.25,2.35,.62,.46,.045,.045,brass);
      if(!hero){
        part(bust,.25,1.52,.62,.33,.84,.18,j<0?0x3c4454:0x773933);
        for(const t of [-.06,.56])part(ball,t,1.88,.62,.09,.36,.115,black);
      }
      slab(.25,2.19,.748,.17,.32,.03,ivory);
      slab(.25,2.13,.776,.051,.37,.03,0x9b3440);
      if(!hero)for(let k=0;k<4;k++)slab(-.56,.065+.13*k,.55,.49,.13,.5,k%2?ivory:frame);
    }else if(shop==='BOOKS'){
      slab(0,.29,.46,1.77,.58,.58,frame);
      for(let row=0;row<5;row++){
        const y=.61+row*.48;
        slab(0,y,.46,1.77,.06,.58,frame);
        for(let k=0;k<11;k++){
          const h=.24+.05*((k*3+row+variant)%4);
          const t=(k-5)*.151;
          slab(t,y+.03+h/2,.45,.14,h,.38,[0xa53a32,0xc78c43,0x40655d,ivory,0x334363][(k+row*2+variant)%5]);
          slab(t,y+.105,.646,.11,.025,.014,brass);
        }
      }
    }else if(shop==='CAFÉ'){
      pendant(0,2.45+.12*(variant%2),.31);
      slab(0,.52,.52,1.72,1.04,.65,0x773f31);
      for(let n=-6;n<=6;n++)slab(n*.128,.52,.86,.066,1.04,.045,0xb3764e);
      slab(0,1.09,.55,1.78,.1,.79,ivory);
      for(const t of [-.48,.41]){
        part(drum,t,1.16,.54,.28,.04,.28,ivory);
        part(cup,t,1.18,.54,.21,.28,.21,ivory);
        part(drum,t,1.414,.54,.18,.012,.18,0x542a19);
        part(ring,t+.22,1.32,.54,.086,.093,.09,ivory);
      }
    }else if(shop==='DELI'){
      for(let n=-4;n<=4;n++)slab(n*.19,3.15,.42,.19,.53,.52,n%2?ivory:frame);
      slab(0,.47,.54,1.75,.94,.72,frame);
      for(const side of [-1,1])slab(side*.82,1.24,.5,.055,.6,.54,0x9a5829);
      for(let row=0;row<2;row++){
        const h=.98+row*.54;
        slab(0,h,.53,1.76,.08,.75,ivory);
        for(let k=-2;k<=2;k++)
          part(ball,k*.33,h+.16,.56,.154,.12,.32,row?0xcb772c:0xedb34b);
        slab(0,h+.1,.9,1.76,.14,.035,0x9a5829);
      }
    }else if(shop==='OPTICIANS'){
      for(let row=0;row<3;row++){
        const y=1.08+row*.6;
        slab(0,y-.21,.36,1.73,.038,.39,ivory);
        for(const t of [-.44,.44]){
          const c=(row+variant)%3===1?0xa64a24:black;
          for(const side of [-1,1]){
            part(ring,t+side*.17,y,.51,.144,row===1?.085:.123,.14,c);
            slab(t+side*.305,y+.025,.334,.021,.022,.36,c);
          }
          slab(t,y+.03,.51,.071,.022,.024,c);
          slab(t,y-.069,.48,.034,.25,.042,ivory);
        }
      }
    }else if(shop==='JEWELLERY'){
      pendant(0,2.72,.17);
      for(const t of [-.53,0,.53]){
        const y=t?1:1.28;
        part(drum,t,y/2,.57,.245,y,.245,frame);
        part(drum,t,y+.025,.57,.25,.05,.25,brass,metal);
        part(bust,t,y+.05,.57,.23,.55,.175,ivory);
        part(ring,t,y+.42,.727,.125,.146,.13,brass,metal);
        part(ball,t,y+.25,.74,.05,.068,.04,[0x129b92,0xab2844,0x3556aa][variant%3],metal);
      }
    }
  };
}
