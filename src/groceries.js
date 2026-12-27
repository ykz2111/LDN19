import * as THREE from 'three';
import { roomKit } from './roomKit.js';
import { streetWindow } from './hospitality.js';
import { canvasTexture, fitText } from './interiorKit.js';
import { baseRoom, finishRoom, ceilingLight } from './roomBase.js';

// Reuse one atlas and one indexed mesh per store for the thousands of
// pack faces, shelf-edge tickets and overhead signs. Each pack also has
// a solid body, so the shelves have depth when viewed from the aisle.
const ranges = [
  ['Juice','Mango','Orange','Apple','Smoothie','Pressed'],
  ['Dairy','Whole','Oat','Yogurt','Cream','Butter'],
  ['Lunch','Wrap','Club','Salad','Pasta','Chicken'],
  ['Bakery','Brioche','Rye','Malt','Wholemeal','Rolls'],
  ['Breakfast','Oats','Granola','Wheat','Muesli','Honey'],
  ['Snacks','Sea salt','Chilli','Crisps','Nuts','Popcorn'],
  ['Cupboard','Rice','Penne','Soups','Beans','Tomato'],
  ['Frozen','Peas','Pizza','Ice cream','Fish','Chips'],
  ['Drinks','Lime','Cola','Sparkling','Still','Lemon'],
  ['Home','Fresh','Wash','Clean','Soft','Tissue'],
  ['Dinner','Curry','Pasta','Lasagne','Chilli','Risotto'],
  ['Treats','Cocoa','Chocolate','Cookies','Biscuits','Mint']
];
const colours=[0xba3730,0x307494,0x62783f,0xe29c3e,0x165866,0xb45a7e,0x694376,0x344464];
const hex=n=>'#'+n.toString(16).padStart(6,'0');
function graphics(k,local){
  const pos=[],uv=[],indices=[];
  const accent=local?'#e9610c':'#164b90';
  const labels=['Fresh fruit & veg','Bakery','Drinks','Meal deal','Dairy','Ready meals','Frozen food','Snacks',
    'Self checkout','Pay here','Fast Track','Argos','Pizza counter','Coffee','Household','Exit only',
    'Groceries','Breakfast','Collect here','InPost','Baskets','Chilled food','Confectionery','Thank you'];
  const atlas=canvasTexture(2048,2048,(g,w,h)=>{
    g.fillStyle='#efece5';g.fillRect(0,0,w,h);
    for(let i=0;i<60;i++){
      const cat=Math.floor(i/5), item=i%5;
      g.save();g.translate((i%10)*144,Math.floor(i/10)*216);
      g.fillStyle=hex(colours[(i+cat)%8]);g.fillRect(0,0,144,216);
      const shine=g.createLinearGradient(0,0,144,0);
      shine.addColorStop(0,'#0005');shine.addColorStop(.21,'#fff3');shine.addColorStop(.84,'#fff0');shine.addColorStop(1,'#0004');
      g.fillStyle=shine;g.fillRect(0,0,144,216);
      g.fillStyle='#fff9ea';g.fillRect(5,31,134,48);
      fitText(g,ranges[cat][item+1],72,56,123,27,'#273b3b',800);
      fitText(g,local?"Sainsbury's":'TESCO',72,17,110,15,'#fff8df');
      for(let j=0;j<13;j++){
        const a=j*2.39,b=8*Math.sqrt(j);
        g.fillStyle=['#fff2bb','#e1b977','#ba5e29','#93ad5f'][(j+item)%4];
        g.beginPath();g.ellipse(72+Math.cos(a)*b,132+Math.sin(a)*b,19,13,a,0,6.29);g.fill();
      }
      fitText(g,ranges[cat][0],72,191,119,15,'#fff8df',600);
      g.restore();
    }
    for(let i=0;i<labels.length;i++){
      const x=(i%4)*512, y=1312+Math.floor(i/4)*120;
      const bg=[9,10,11,18].includes(i)?'#d62924':i===19?'#f4cb29':accent;
      g.fillStyle=bg;g.fillRect(x,y,512,120);
      g.fillStyle='#ffffffbc';g.fillRect(x+12,y+108,488,3);
      fitText(g,labels[i],x+256,y+56,461,53,i===19?'#24262b':'#ffffff',750);
    }
    for(let j=0;j<8;j++){
      const x=1450+(j%4)*148,y=Math.floor(j/4)*92;
      g.fillStyle=j%3?'white':'#ffdf23';g.fillRect(x,y,146,91);
      fitText(g,'£'+(1+j%4)+'.'+(j%2?'25':'50'),x+73,y+49,124,44,'#141815');
    }
    g.fillStyle='#e7efef';g.fillRect(1460,200,552,363);
    g.fillStyle=accent;g.fillRect(1460,200,552,62);
    fitText(g,'Welcome',1736,232,500,40,'white');
    fitText(g,'Scan your first item',1736,353,495,38,'#243849');
    g.fillStyle=accent;g.fillRect(1570,451,332,69);
    fitText(g,'Start shopping',1736,483,301,31,'white');
  });
  function face(x,y,s,w,h,angle,u,v,du,dv){
    const base=pos.length/3, a=Math.cos(angle)*w/2,b=Math.sin(angle)*w/2;
    for(const [i,j] of [[-1,-1],[1,-1],[1,1],[-1,1]]){
      pos.push(x+a*i,y+j*h/2,-s-b*i);
      uv.push((u+du*(i+1)/2-2*i)/2048,1-(v+dv*(1-j)/2+2*j)/2048);
    }
    indices.push(base,base+1,base+2,base,base+2,base+3);
  }
  return {
    pack(i,x,y,s,w,h,angle){face(x,y,s,w,h,angle,i%10*144,Math.floor(i/10)*216,144,216);},
    ticket(i,x,y,s,angle){face(x,y,s,.095,.052,angle,1450+i%4*148,Math.floor(i/4)*92,146,91);},
    sign(id,x,y,s,w=1.38,h=.334,angle=0){face(x,y,s,w,h,angle,id%4*512,1312+Math.floor(id/4)*120,512,120);},
    screen(x,y,s,angle){face(x,y,s,.339,.229,angle,1460,200,552,363);},
    flush(){
      const geo=new THREE.BufferGeometry();
      geo.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
      geo.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
      geo.setIndex(indices);geo.computeVertexNormals();
      k.group.add(new THREE.Mesh(geo,new THREE.MeshStandardMaterial({map:atlas,roughness:.48})));
    }
  };
}

function fittings(k,g,local){
  const dark=0x323535, rail=local?0xe36620:0x155299;
  // The same layout drives the mesh and the padded walking obstacles.
  function run(x,from,to,category,{w=1.04,cold=false,wall=0,fruit=false}={}){
    const length=to-from, s=(from+to)/2, h=fruit?1.09:cold?2.08:1.75;
    const bays=Math.max(1,Math.round(length/1.05)), bay=length/bays;
    k.solid(x,s,w/2+.18,length/2+.18);
    k.ibox('matte',dark,x,.1,s,w,.2,length);
    k.ibox('satin',cold?0x424442:0x88847b,x-wall*(w/2-.032),h/2,s,.062,h,length);
    for(const side of wall?[wall]:[-1,1]){
      const angle=side*Math.PI/2, edge=x+side*w/2;
      for(let b=0;b<bays;b++){
        const z=from+(b+.5)*bay;
        const levels=fruit?3:5;
        for(let l=0;l<levels;l++){
          const y=.212+l*((h-.29)/levels),dz=bay/(fruit?3:6), t=category*5+(l+2*b)%5;
          const depth=wall?w:w/2, inset=fruit?l*.048:0;
          k.ibox('satin',fruit?0x3e4337:0xd9d8cd,edge-side*(depth/2+inset/2),y,z,depth-inset,.046,bay-.004);
          k.ibox('matte',cold?dark:rail,edge-side*inset,y+.008,z,.035,.057,bay-.012);
          if(fruit){
            for(let f=0;f<3;f++){
              const az=z+(f-1)*dz;
              k.ibox('matte',0x282e29,edge-side*(.225+inset),y+.08,az,.421,.12,dz-.023);
              for(let n=0;n<6;n++){
                const tone=[0xc43d20,0x84a139,0xe39c27,0xdac24f,0x86a658][(b+l)%5];
                k.iball('satin',tone,edge-side*(inset+.109+.114*(n%3)),y+.149+.023*(n%3),az+(n<3?-.069:.069),.124,.142,.136);
              }
            }
          }else{
            for(let f=0;f<6;f++){
              const i=f<3?t:category*5+(l+2*b+1)%5;
              const ph=(cold?.245:.206)+.021*(i%3),pw=dz*.9,az=z+(f-2.5)*dz;
              const front=edge-side*(cold?.076:.034);
              k.ibox('satin',colours[(i+category)%8],front-side*.116,y+.03+ph/2,az,.232,ph,pw);
              g.pack(i,front+side*.002,y+.03+ph/2,az,pw,ph,angle);
            }
          }
          for(const j of [-.25,.25])g.ticket((b+l)%8,edge+side*(.021-inset),y+.008,z+j*bay,angle);
        }
        if(cold){
          k.ibox('glow',0xfff8dd,edge-side*.095,h-.065,z,.056,.046,bay-.01);
          k.ibox('metal',dark,edge,h/2,z-bay/2,.055,h,.048);
          k.irod('metal',0x393e3d,edge+side*.045,.72,z-.397,edge+side*.045,1.35,z-.397,.015);
          k.box(glass,edge,h*.493,z,.01,h-.237,bay-.058);
        }
      }
    }
    if(!wall){
      for(const z of [from,to])k.ibox('satin',fruit?dark:0xddd8cd,x,h/2,z,w,h,.032);
      const id=[2,4,3,1,17,7,16,6,2,14,5,22][category];
      g.sign(fruit?0:id,x,h-.213,from-.021,w*.974,.277);
      for(let i=0;i<6;i++){
        const y=.163+i*.271;
        if(y+.25>h-.36)break;
        k.ibox('satin',dark,x,y,from-.092,w,.038,.16);
        for(let j=0;j<5;j++)g.pack(category*5+i%5,x+(j-2)*w*.19,y+.12,from-.169,w*.175,.202,0);
      }
    }
  }
  const glass=new THREE.MeshStandardMaterial({color:0xb8cdde,metalness:.2,roughness:.17,
    transparent:true,opacity:.115,depthWrite:false,envMapIntensity:.97});
  function till(x,s,side){
    const yaw=side*Math.PI/2;
    k.solid(x,s,.495,.455);
    k.ibox('satin',0x484b4d,x,.467,s,.573,.934,.589);
    k.ibox('metal',0xb7b9b8,x,.96,s,.664,.058,.642);
    k.ibox('satin',0x15181b,x+.08*side,1.014,s,.22,.076,.298);
    k.ibox('glow',0xe55c4f,x+.08*side,1.055,s,.137,.005,.012);
    k.icyl('metal',dark,x-.171*side,1.177,s,.038,.42);
    k.ibox('satin',dark,x-.103*side,1.315,s,.079,.284,.39);
    g.screen(x-.061*side,1.315,s,yaw);
    k.ibox('satin',0x171d1c,x+.15*side,1.119,s-.223,.12,.19,.113);
    k.ibox('glow',0x62dae1,x+.214*side,1.16,s-.223,.012,.062,.091);
    k.icyl('metal',dark,x-.26*side,1.403,s+.25,.014,.919);
    k.icyl('glow',0x64ed81,x-.26*side,1.887,s+.25,.037,.083);
  }
  return {run,till};
}

function localShop(k,g){
  const {run,till}=fittings(k,g,true);
  // Brent, drawing 4311G01-1 rev A at 1:100. The first pair of runs
  // is split across the cross-aisle. The fourth wraps a plant stair.
  run(-14.59,2.7,19.1,2,{wall:1,w:.77,cold:true});
  for(const [x,category] of [[-11.21,0],[-7.91,1]]){
    run(x,2.69,8.85,category,{fruit:true});
    run(x+.16,10.87,15.92,category,{cold:true});
  }
  run(-4.39,2.72,16.36,10,{w:1.36,cold:true});
  run(-.81,2.58,4.52,5);
  run(-1,7.89,16.36,1,{w:1.32,cold:true});
  k.ibox('matte',0xebe7da,-.83,1.71,6.195,1.19,3.42,3.19);
  k.ibox('satin',0x777776,-.83,1.062,4.586,.929,2.124,.045);
  k.solid(-.83,6.195,.776,1.78);
  run(2.36,3.05,16.36,4);
  run(5.14,3.05,16.36,6);
  run(7.86,3.05,16.23,5);
  run(11.35,11.38,16.36,8,{cold:true,w:1.32});
  run(14.55,8.14,16.1,8,{cold:true,wall:-1,w:.8});
  // Back-wall chillers with separate freezer cabinets to the right.
  for(const [x,w,id] of [[-2.61,10.06,5],[6.06,7.21,6]]){
    k.ibox('satin',0x343737,x,1.09,19.094,w,2.18,1.08);
    k.solid(x,19.073,w/2+.18,.723);
    for(let i=0;i<Math.floor(w);i++){
      const px=x+i-w/2+.54;
      k.ibox('metal',0x151d21,px,1.09,18.525,.96,2.03,.076);
      for(let j=0;j<5;j++)for(let f=-2;f<=2;f++){
        g.pack((id===5?50:35)+(i+j)%5,px+.172*f,.417+j*.343,18.477,.156,.293,0);
      }
      k.ibox('glow',0xfffce4,px,2.012,18.45,.887,.052,.054);
    }
    g.sign(id,x,2.57,18.98,2.48,.55);
  }
  k.ibox('satin',0x554539,-13.019,.564,19.23,3.9,1.128,.807);
  k.solid(-13.019,19.23,2.12,.608);
  g.sign(12,-13,2.48,19.5,2.48,.56);
  k.ibox('satin',0x622435,-9.41,1.068,19.155,.86,2.136,.85);
  k.solid(-9.41,19.155,.594,.659);
  g.sign(13,-9.41,1.83,18.722,.831,.241);
  k.ibox('matte',0x202426,-9.41,1.281,18.707,.59,.63,.064);
  // Three Argos terminals in the public collection bay beyond the aisles.
  const centre=12.43;
  k.ibox('satin',0xeee9e5,centre,1.703,19.614,5.08,3.406,.066);
  g.sign(11,centre,2.76,19.56,2.08,.601);
  g.sign(10,11.14,2.02,19.56,1.67,.418);
  g.sign(9,13.53,2.02,19.56,1.67,.418);
  for(const x of [11.013,12.445,13.878]){
    k.ibox('satin',0xe83423,x,.537,18.728,.528,1.074,.503);
    k.ibox('matte',0x222222,x,1.199,18.59,.41,.288,.133);
    g.screen(x,1.199,18.51,0);
    k.solid(x,18.728,.44,.429);
  }
  // Facing banks along the exit aisle. Six basket tills, two larger lanes,
  // four opposite and the kiosk behind them. Leave a gap behind both banks.
  for(let i=0;i<6;i++)till(10.43,2.02+.796*i,1);
  for(let i=0;i<4;i++)till(12.88,3.61+1.014*i,-1);
  for(const z of [6.94,8.218]){
    till(10.39,z,1);
    k.ibox('metal',0x707877,10.352,.49,z+.407,.847,.982,.35);
  }
  k.ibox('satin',0xcfcfc4,9.78,.612,5.66,.47,1.224,7.12);
  k.solid(9.78,5.66,.39,3.78);
  k.ibox('satin',0x433736,14.61,1.16,4.963,.713,2.32,4.09);
  k.solid(14.61,4.963,.555,2.212);
  for(const x of [10.78,12.58])k.irod('metal',0x47474a,x,2.653,9.18,x,3.42,9.18,.011);
  k.ibox('satin',0x433431,11.686,2.449,9.144,2.47,.56,.052);
  g.sign(8,11.686,2.449,9.18,2.431,.526,Math.PI);
  // Service window alongside the basket tills.
  k.ibox('matte',0x242425,14.213,1.497,4.963,.094,1.109,3.662);
  for(let j=0;j<4;j++)for(let f=0;f<18;f++)
    g.pack(55+(j+f)%5,14.158,1.131+j*.229,3.298+f*.191,.17,.172,-Math.PI/2);
  k.ibox('metal',0xcbc8bb,14.147,.923,4.963,.212,.056,3.77);
  g.sign(15,13.658,2.318,.214,1.88,.411,Math.PI);
  for(const x of [-7.5,0,7.5])for(const s of [7.4,14.95]){
    k.icyl('matte',0xe5e2dc,x,1.71,s,.24,3.42);
    k.solid(x,s,.415,.415);
  }
  baskets(k,g,-8.23,.638);
  k.ibox('matte',0x423e3e,-14.005,1.42,1.088,1.19,2.84,2.17);
  k.solid(-14.005,1.088,.773,1.262);
}

function baskets(k,g,x,s){
  for(let i=0;i<9;i++){
    k.ibox('matte',0x363839,x,.114+i*.072,s,.62,.165,.424);
    k.ibox('satin',0x999c99,x,.181+i*.072,s,.63,.016,.432);
  }
  g.sign(20,x,.481,s+.223,.548,.168,Math.PI);
  k.solid(x,s,.48,.394);
}

function expressShop(k,g){
  const {run,till}=fittings(k,g,false);
  // The approximately 232 m² public area uses the former tenant's
  // published sales area. The post-conversion fixture spacing is inferred.
  run(-6.762,3.63,15.61,10,{w:.929,wall:1,cold:true});
  run(-4.57,5.38,13.73,1,{cold:true});
  run(-2.01,5.38,13.73,6);
  run(.63,5.38,13.73,5);
  run(3.21,5.38,9.67,0,{fruit:true});
  run(3.21,11.22,13.73,3);
  run(6.777,3.69,8.51,2,{w:.88,wall:-1,cold:true});
  run(6.777,8.73,15.61,8,{w:.88,wall:-1,cold:true});
  g.sign(3,7.17,2.413,6.04,2.47,.509,-Math.PI/2);
  g.sign(2,7.17,2.413,12.16,2.47,.509,-Math.PI/2);
  g.sign(1,3.1,2.475,15.962,2.48,.586);
  g.sign(5,-4.737,2.475,15.962,2.48,.586);
  // Baked goods and a frozen cabinet along the back of the unit.
  for(let i=0;i<11;i++){
    const x=(i-5)*1.046, bakery=x>0;
    const h=bakery?1.52:2.06;
    k.ibox('matte',bakery?0xa7724c:0x343a3d,x,h/2,15.596,1.03,h,.772);
    k.solid(x,15.596,.697,.546);
    for(let j=0;j<4;j++){
      const y=.228+j*(h-.26)/4;
      k.ibox('satin',bakery?0xe2c396:0x949e9e,x,y,15.142,1.02,.051,.172);
      for(let f=-2;f<=2;f++){
        if(bakery)k.iball('satin',j%2?0xa25d2a:0xdfa658,x+f*.19,y+.105,15.118,.171,.149,.246);
        else g.pack(35+(j+i)%5,x+f*.186,y+.193,15.198,.176,.295,0);
      }
    }
  }
  for(let i=0;i<4;i++)till(-2.685+i*1.169,1.717,1);
  k.ibox('matte',0x234579,-4.764,.519,1.75,2.28,1.033,.842);
  k.solid(-4.764,1.75,1.32,.594);
  k.ibox('satin',0xf3f2e7,-4.764,1.046,1.75,2.31,.069,.869);
  g.sign(9,-4.77,2.323,1.72,1.86,.391,Math.PI);
  g.sign(8,-.824,2.323,1.72,2.25,.515,Math.PI);
  for(const x of [-5.47,-4.05,-1.7,.05])k.irod('metal',0x545556,x,2.49,1.72,x,3.66,1.72,.012);
  // InPost's Wembley listing places the lockers on the right on entry.
  k.ibox('satin',0x272d2f,6.844,1.081,1.63,.756,2.162,2.67);
  k.solid(6.844,1.63,.565,1.512);
  for(let i=0;i<6;i++)for(let j=0;j<7;j++){
    k.ibox('satin',0xffc42b,6.446,.19+j*.272,.539+i*.44,.054,.26,.427);
  }
  g.sign(19,6.415,2.028,1.633,1.143,.238,-Math.PI/2);
  baskets(k,g,2.478,.688);
}

function frontage(k,spec){
  const h=spec.height,w=spec.width,frame=0x32353a;
  // Independent entrance and exit on the Local's thirty-metre elevation.
  k.ibox('satin',frame,0,(h+2.53)/2,.05,w,h-2.53,.1);
  for(let i=0;i<w;i++){
    const x=i+.5-w/2;
    if(Math.abs(x-spec.entryX)<1.17||Math.abs(x-spec.exitX)<1.1)continue;
    k.ibox('metal',frame,x,1.265,.08,.063,2.53,.12);
  }
  const view=roomKit({origin:0},{materials:k.S});
  streetWindow(view,w,2.54);
  const {group}=view.flush();
  k.group.userData.views=group.userData.views;
  k.group.add(group);
  for(const x of [spec.entryX,spec.exitX]){
    if(x==null) continue;
    k.ibox('matte',0x35383b,x,.018,.734,2.43,.032,1.462);
    for(const a of [-1,1]){
      k.ibox('metal',frame,x+1.116*a,1.272,.128,.077,2.544,.12);
      k.ibox('metal',frame,x+.046*a,1.272,.11,.041,2.544,.055);
    }
  }
}

export function buildGrocery(spec,surfaces){
  const base=baseRoom(spec,surfaces,{customFront:true,ceiling:0xf5f2e8});
  const {kit:k,w,d,h}=base;
  const local=spec.id==='sainsburys',g=graphics(k,local);
  frontage(k,spec);
  if(local)localShop(k,g);
  else expressShop(k,g);
  for(let i=0;i<w/1.2;i++)k.ibox('matte',0xbdbebc,i*1.2-w/2,h-.012,d/2,.016,.021,d);
  for(let z=1.2;z<d;z+=1.2)k.ibox('matte',0xbdbebc,0,h-.012,z,w,.021,.016);
  for(let x=1.47-w/2;x<w/2;x+=2.76)for(let z=1.89;z<d;z+=3.58)ceilingLight(k,x,z,h-.076,.173,2.98,0xfffcf4);
  for(const x of [-w*.253,w*.253])for(const s of [d*.243,d*.741])k.lamp(0xfff8ea,22,12,x,h-.356,s);
  g.flush();
  return finishRoom(base);
}
