import * as THREE from 'three';
import { roomKit } from './roomKit.js';
import { cloth, pillow } from './tourDetails.js';
import { loungeChair, downlight } from './hospitality.js';

// Current Sterling Court gallery. The room and court share a local frame,
// with the glass doors beside the sofa as the connection to the podium.
function fittings(S) {
  return roomKit({ origin: 0 }, { materials: S });
}

function install(k, parent, solid) {
  const { group, obstacles } = k.flush();
  parent.add(group);
  for (const b of obstacles) {
    const a = Math.abs(b.cos), c = Math.abs(b.sin);
    solid(b.x, b.s, b.halfX*a + b.halfS*c + .16, b.halfS*a + b.halfX*c + .16);
  }
}

function counter(k) {
  const { m, box, patch, rod, disc, rounded } = k;
  const pearl = m.gloss.clone();
  pearl.side = THREE.DoubleSide;
  const curve = new THREE.CatmullRomCurve3([
    [-3.88,5.69],[-4.07,5.24],[-3.97,4.7],[-3.33,4.32],[-2.2,4.19],
    [-1.52,4.29],[-.91,4.56],[-.29,4.69],[.13,4.7]
  ].map(([x,s])=>new THREE.Vector3(x,0,s)));
  const at = (u,y,inset) => {
    const p = curve.getPointAt(u), n = curve.getTangentAt(u);
    return [p.x-inset*n.z,y,p.z+inset*n.x,.88+.12*y,u*4,y];
  };
  // Rolled, S-shaped front with a continuous counter and recessed steel toe.
  patch(pearl,120,8,(u,v)=>at(u,.068+v*1.082,0));
  patch(m.steel,120,1,(u,v)=>at(u,v*.07,.04));
  patch(m.oak,120,2,(u,v)=>at(u,1.15,.49*v));
  patch(pearl,120,3,(u,v)=>at(1-u,.07+1.08*v,.49));
  box(m.white,.107,.608,4.94,.04,1.08,.487);
  for(let i=0;i<32;i++){
    const [x,,s]=at(i/31,0,.24);
    k.solid(x,s,.51,.51);
    if(i%4===0)k.shadow(x,s,1.73,1.25);
  }
  for(const x of [-2.7,-1.16]){
    const s=x<-2?4.92:5.16;
    box(0x44332a,x,.758,s,1.3,.056,.61);
    rod(m.dark,x,.78,s,x,1.03,s,.025);
    rounded(0x242529,x,1.03,s,.49,.287,.041,.018);
    rounded(0x282731,x,.83,5.788,.48,.614,.086,.041);
    rounded(0x343338,x,.52,5.62,.48,.096,.44,.038);
  }
  disc(0xd0ad7b,-3.39,1.205,4.61,.057,.116,.039);
  for(let j=0;j<7;j++)rod(0xbd8e5d,-3.39,1.25,4.61,-3.39+.083*Math.sin(j),1.44,4.61+.046*Math.cos(j),.0025);
  for(let j=0;j<4;j++)box([0xb59ad3,0xf5bdc4,0xc0b8d2,0xe9c59a][j],-3.1+j*.029,1.218,4.59+j*.033,.164,.127+j*.021,.023,.12);
  const badge=k.print(256,256,g=>{
    g.fillStyle='#edb3c2';g.beginPath();g.arc(128,128,127,0,Math.PI*2);g.fill();
    g.textAlign='center';g.fillStyle='#641c47';g.font='900 43px Arial';
    ['BEST','RETURN','YET'].forEach((line,i)=>g.fillText(line,128,94+i*41));
  });
  badge.transparent=true;
  k.panel(badge,-.404,.904,4.634,.285,.285,-.13);
}

function pendants(k) {
  const { m, rod, disc, lathe } = k;
  const copper = m.chrome.clone();
  copper.color.setHex(0xf6a060);
  copper.metalness=.65;
  const rim=[];
  for(let i=0;i<80;i++){
    const a=i*Math.PI/40;
    rim.push([-1.975+2.42*Math.cos(a),2.839,4.885+.817*Math.sin(a)+.21*Math.cos(2*a)]);
  }
  k.tube(0x665954,rim,.008,160,6,true);
  for(const [x,s] of [[-3.45,4.68],[-1.95,4.37],[-.44,4.86]]){
    disc(copper,x,2.822,s,.138,.034);
    for(let i=0;i<4;i++){
      const px=x+.10*Math.cos(1.57*i), z=s+.1*Math.sin(1.57*i);
      const y=2.394-.145*i;
      rod(0x362620,px,y,z,px,2.82,z,.004);
      lathe(copper,px,y,z,[[.066,0],[.069,.005],[.069,.024],[.063,.044],[.046,.065],[.019,.073],[.013,.09],[0,.09]]);
      disc(m.light,px,y,z,.064,.006);
    }
  }
  k.lamp(-1.9,2.26,4.76,6.6,0xffcd8d,4.7);
}

export function rafflesReception({ group, spec, S, solid }) {
  const k = fittings(S);
  const { m, box, panel, disc, rod, rounded, ring, print } = k;
  const sea = 0xa5b9b3, h=spec.height;
  group.userData.daylight=true;
  // Close the wall behind the desk. The right-hand return is glazed.
  box(sea,-1.55,h/2,6.224,7.9,h,.18);
  box(0x5c5954,-1.55,.059,6.125,7.9,.118,.016);
  solid(-1.55,6.28,3.98,.31);
  const wood=m.oak.clone();
  wood.color.setHex(0xd49249);
  for(let i=0;i<3;i++)box(wood,-2.36+i*.684,1.42,6.093,.68,2.84,.077);
  for(const x of [-4.56,-2.769,-.587])box(0xf4eee2,x,1.421,6.079,.12,2.84,.075);
  const logo=print(768,768,g=>{
    g.fillStyle='#353632';g.fillRect(0,0,768,768);
    g.strokeStyle='#7cff8b';g.shadowColor='#12ff68';g.lineWidth=7;
    g.font='bold 378px Arial';g.textAlign='center';
    for(const blur of [65,22,6]){
      g.shadowBlur=blur;
      g.beginPath();g.arc(384,384,294,0,Math.PI*2);g.stroke();
      g.strokeText('iQ',384,502);
    }
  },true);
  panel(logo,-3.622,2.012,6.04,1.431,1.431);
  k.lamp(-3.64,2.52,5.853,.51,0x55ff67,1.08);
  rod(m.oak,-.068,2.033,6.11,-.068,2.033,6.038,.251,.251,64);
  rod(m.white,-.068,2.033,6.036,-.068,2.033,6.028,.234,.234,64);
  for(const [dx,dy] of [[-.063,.137],[.17,-.062]])rod(0x373635,-.068,2.033,6.022,dx-.068,2.033+dy,6.022,.007);
  counter(k);
  pendants(k);
  // Velvet sofa with piped green cushions, and the window waiting area.
  const velvet=cloth(k,'#526176'), sage=cloth(k,'#17896d');
  for(const x of [.58,2.09])for(const s of [5.238,5.921])disc(0xb58947,x,.085,s,.019,.17);
  rounded(velvet,1.33,.217,5.59,1.79,.154,.82,.057);
  rounded(velvet,1.33,.544,5.93,1.79,.557,.186,.078);
  for(const x of [.795,1.33,1.865]){
    rounded(velvet,x,.36,5.533,.524,.156,.736,.066);
    pillow(k,sage,x,.615,5.752,.484,.443,.224,Math.PI+.14,.29,.068);
  }
  k.shadow(1.33,5.61,2.7,1.63);
  k.solid(1.33,5.61,1.82,.81);
  const stone=cloth(k,'#c2b9ae');
  for(const [x,yaw] of [[-4.81,1.99],[-3.37,-2.1]])loungeChair(k,x,1.02,yaw,stone,1.12,.08,0x292a2a);
  disc(m.oak,-4.084,.491,1.446,.307,.034);
  for(let i=0;i<22;i++){
    const a=i*Math.PI/11;
    rod(m.dark,-4.084+.26*Math.cos(a),.012,1.446+.26*Math.sin(a),-4.084+.187*Math.cos(a),.48,1.446+.187*Math.sin(a),.005);
  }
  ring(m.dark,-4.084,.012,1.446,.26,.009,0,Math.PI/2);
  k.solid(-4.084,1.446,.59,.59);
  for(const x of [-4.6,-1.5,1.41,4.2]) for(const s of [1.32,3.23,5.649])downlight(k,x,s,h,.088);
  for(const x of [2.4,2.85,4.75,5.35])box(m.steel,x,1.27,6.38,.074,2.54,.114);
  for(const x of [-4.87,1.32]){
    box(m.white,x,1.79,6.057,.742,.851,.055);
    box(0xe4ded3,x,1.79,6.02,.656,.766,.028);
    box(0x49506a,x-.12,1.79,5.994,.283,.58,.025);
    box(0xcca178,x+.137,1.755,5.99,.224,.247,.026);
  }
  // Slate planks with tight grout lines, alternating the joints by half a tile.
  for(let j=0;j<21;j++)for(let i=0;i<13;i++){
    const x=-5.5+i*.92-(j%2)*.46, a=Math.max(x,-5.5),b=Math.min(x+.917,5.5);
    if(b>a)box([0x686668,0x6a686b,0x727070,0x626164][(i+j*3)%4],(a+b)/2,.003,j*.30+.15,b-a,.006,.297);
  }
  install(k,group,solid);
}

function tennis(k, x, s) {
  const { box, rounded, patch, panel, m } = k;
  const white=0xeeeede;
  const enamel=m.gloss.clone();
  enamel.side=THREE.DoubleSide;
  rounded(white,x,.721,s,1.525,.101,2.74,.026);
  box(0x7794ad,x,.778,s,1.51,.012,2.72);
  for(const a of [-1,1]){
    box(white,x+a*.744,.785,s,.014,.003,2.718);
    box(white,x,.785,s+a*1.35,1.51,.003,.016);
    box(m.steel,x+a*.791,.836,s,.02,.22,.03);
    // Moulded arch supports, curved at the ends under the playing surface.
    patch(enamel,48,6,(u,v)=>{
      const theta=(u-.5)*a*2.35;
      return [x+.655*Math.sin(theta),.026+v*.652,s+a*(.53+.313*Math.cos(theta)),.63+v*.35];
    });
  }
  box(white,x,.785,s,.007,.002,2.72);
  for(const a of [-1,1])box(white,x+a*.634,.542,s,.063,.24,1.38);
  const net=k.print(1024,128,(g,w,h)=>{
    g.fillStyle='#f0eee3';g.fillRect(0,0,w,h);
    g.globalCompositeOperation='destination-out';
    for(let i=0;i<78;i++)for(let j=0;j<7;j++){
      g.beginPath();g.arc(13+i*12.85+j%2*4,22+j*14,4.7,0,Math.PI*2);g.fill();
    }
  });
  net.alphaTest=.45; net.side=THREE.DoubleSide;
  panel(net,x,.865,s,1.595,.158);
  k.shadow(x,s,3.55,4.32,.031);
  k.solid(x,s,1.6,2.74);
}

function shelter(k,x,s) {
  const { box, rod, m }=k;
  const frame=0x263645;
  for(const i of [-1.5,-.5,.5,1.5]){
    const z=s+i*1.36;
    box(0xc7d2d7,x,2.436,z,1.88,.085,.064);
    for(const a of [-1,1]){
      const px=x+a*.894;
      box(frame,px,1.219,z,.071,2.438,.069);
      k.solid(px,z,.085,.085);
      for(const y of [.218,1.26,2.315])rod(m.chrome,px-.051,y,z,px+.05,y,z,.014);
    }
  }
  for(const i of [-1,0,1]){
    box(m.gloss,x,2.496,s+i*1.36,1.877,.035,1.355);
    box(m.glass,x+.91,1.327,s+i*1.36,.018,2.133,1.314);
  }
  k.solid(x+.91,s,.022,4.12);
  for(const a of [-1,1]){
    box(m.glass,x,1.322,s+a*2.039,1.788,2.15,.016);
    k.solid(x,s+a*2.039,1.77,.018);
  }
  for(let i=-5;i<=5;i++)box(0x84949d,x+.924,1.2+i*.041,s,.006,.008,4.08);
  k.shadow(x,s,3.1,5.67);
}

// Branches and individual bent leaves break up the tree outlines at eye
// level. A single instanced leaf mesh covers the whole podium.
function trees(group,k,locations) {
  const leaf = new THREE.PlaneGeometry(1,1,2,2);
  const p=leaf.attributes.position;
  for(let i=0;i<p.count;i++){
    const y=p.getY(i);
    p.setXYZ(i,p.getX(i)*(y===0?1:.08),y,.24*Math.abs(y)+.18*Math.abs(p.getX(i)));
  }
  leaf.computeVertexNormals();
  const leaves = new THREE.InstancedMesh(leaf,new THREE.MeshStandardMaterial({
    roughness:.83,side:THREE.DoubleSide
  }),locations.length*24*64);
  const o = new THREE.Object3D(), tint=new THREE.Color();
  let index=0,seed=77;
  const random=()=> (seed=seed*16807%2147483647)/2147483647;
  for(const [x,s,h] of locations){
    const small=h<3;
    k.rod(0x695345,x,.31,s,x+.04,h*.84,s,.024*h,.006*h,18);
    k.shadow(x,s,h*.9,h*.9,.032);
    for(let i=0;i<24;i++){
      const a=i*2.4, r=h*(.155+.149*random())*(1-.5*i/24);
      const px=x+Math.sin(a)*r, z=s+Math.cos(a)*r,y=h*(.54+.4*i/24);
      k.rod(0x655246,x,y-h*.221,s,px,y,z,.011*h,.006,9);
      for(let j=0;j<64;j++){
        o.position.set(px+(random()-.5)*h*.227,y+(random()-.5)*h*.166,-z+(random()-.5)*h*.218);
        o.rotation.set(random()*3,random()*6,random()*6);
        const scale=h*(.038+.029*random());
        o.scale.set(scale*.57,scale,scale);
        o.updateMatrix();
        leaves.setMatrixAt(index,o.matrix);
        tint.setHSL((small?.96:.219)+.062*random(),.57,.14+random()*.227);
        leaves.setColorAt(index++,tint);
      }
    }
  }
  group.add(leaves);
}

export function rafflesGarden(group, S, obstacles, start) {
  const k=fittings(S), { m, box, solid }=k;
  tennis(k,1.54,start+7.61);
  shelter(k,-2.36,start+7.96);
  const locations=[[-2.35,start+5.25,1.86],[-2.36,start+10.66,2.11]];
  for(const t of [9,20,31]){
    for(const side of [-1,1])locations.push([side*6.92,start+t,5.44+(t%3)*.51]);
    const s=start+t;
    for(const side of [-1,1]){
      const x=side*6.92;
      box(0x424746,x,.219,s,2.32,.432,5.84);
      box(0x524535,x,.437,s,1.68,.041,5.3);
      for(const a of [-1,1]){
        for(let i=0;i<6;i++)box(0xb3724d,x+a*1.181,.083+i*.066,s,.064,.057,5.88);
        for(let i=0;i<4;i++)box(0xcf8b5a,x+a*(.833+.1*i),.46,s,.095,.049,5.884);
      }
      solid(x,s,2.41,5.86);
    }
  }
  for(const [x,s] of locations.slice(0,2)){
    box(0x374658,x,.243,s,.762,.485,.763);
    box(0x473b32,x,.488,s,.702,.014,.708);
    solid(x,s,.762,.763);
  }
  trees(group,k,locations);
  for(const z of [18.5,28.5,34]){
    for(const x of [-2.57,2.57]){
      const s=start+z;
      box(0xae5946,x,.768,s,1.83,.061,.75);
      for(const a of [-1,1]){
        box(0xb6594b,x,.434,s+.73*a,1.83,.07,.29);
        for(const b of [-1,1])k.rod(0x4a4643,x+a*.68,.03,s+b*.72,x+a*.68,.738,s+b*.213,.044);
      }
      solid(x,s,1.84,1.76);
      k.shadow(x,s,3.2,2.8);
    }
  }
  install(k,group,(x,s,a,b)=>obstacles.push([x-a,x+a,s-b,s+b]));
}

