import * as THREE from 'three';
import { roomKit } from './roomKit.js';
import { cloth, pillow } from './tourDetails.js';
import { loungeChair, downlight } from './hospitality.js';
import { bindSeasonalFoliageShader, bindSeasonalTurfShader } from './vegetation.js';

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
  for(let j=0;j<21;j++)for(let i=0;i<13;i++){
    const x=-5.5+i*.92-(j%2)*.46, a=Math.max(x,-5.5),b=Math.min(x+.917,5.5);
    if(b>a)box([0x686668,0x6a686b,0x727070,0x626164][(i+j*3)%4],(a+b)/2,.003,j*.30+.15,b-a,.006,.297);
  }
  install(k,group,solid);
}

// ---------------- SHARED COURTYARD REALISM HELPERS ----------------

export function realCourtyardTrees(group, k, locations, seedStart = 77) {
  const leaf = new THREE.PlaneGeometry(1, 1, 2, 2);
  const p = leaf.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const y = p.getY(i);
    p.setXYZ(i, p.getX(i) * (y === 0 ? 1 : .08), y, .24 * Math.abs(y) + .18 * Math.abs(p.getX(i)));
  }
  leaf.computeVertexNormals();
  const branchCount = 26, leavesPerBranch = 68;
  const leafMat = bindSeasonalFoliageShader(new THREE.MeshStandardMaterial({
    roughness: 0.78, side: THREE.DoubleSide, name: 'foliage-courtyard-tree'
  }), { hasAnchor: false, kind: 'leaf', baseAlphaTest: 0 });
  const leaves = new THREE.InstancedMesh(leaf, leafMat, locations.length * branchCount * leavesPerBranch);
  const cherryCount = locations.filter((loc) => (loc[4] ?? (loc[2] < 3 ? 'cherry' : 'green')) === 'cherry').length;
  const blossoms = cherryCount
    ? new THREE.InstancedMesh(
        leaf,
        bindSeasonalFoliageShader(new THREE.MeshStandardMaterial({
          roughness: 0.65, side: THREE.DoubleSide, name: 'foliage-courtyard-blossom'
        }), { hasAnchor: false, kind: 'blossom', baseAlphaTest: 0 }),
        cherryCount * branchCount * 28
      )
    : null;
  const o = new THREE.Object3D(), tint = new THREE.Color();
  let index = 0, blossomIdx = 0, seed = seedStart;
  const random = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  for (const [x, s, h, baseY = 0.31, kind = h < 3 ? 'cherry' : 'green'] of locations) {
    const isBirch = kind === 'birch', isCherry = kind === 'cherry';
    const barkMain = isBirch ? 0xcfc9bc : isCherry ? 0x5c473e : 0x625042;
    const barkSub = isBirch ? 0xbfb8aa : 0x5d4b3f;
    k.rod(barkMain, x, baseY - 0.04, s, x, baseY + 0.24, s, 0.042 * h, 0.025 * h, 14);
    const midX = x + (random() - 0.5) * 0.08 * h, midS = s + (random() - 0.5) * 0.08 * h;
    k.rod(barkMain, x, baseY + 0.15, s, midX, baseY + h * 0.48, midS, 0.025 * h, 0.017 * h, 14);
    k.rod(barkMain, midX, baseY + h * 0.46, midS, x + 0.04, baseY + h * 0.80, s, 0.017 * h, 0.006 * h, 12);
    k.shadow(x, s, h * 0.96, h * 0.96, 0.032);
    for (let i = 0; i < branchCount; i++) {
      const a = i * 2.39996 + random() * 0.25;
      const frac = i / branchCount;
      const r = h * (0.16 + 0.155 * random()) * (1 - 0.48 * frac);
      const px = x + Math.sin(a) * r, z = s + Math.cos(a) * r, y = baseY + h * (0.48 + 0.42 * frac);
      const attachY = Math.max(baseY + h * 0.36, y - h * 0.22);
      k.rod(barkSub, x, attachY, s, px, y, z, 0.010 * h, 0.004 * h, 8);
      // Secondary bare winter twig spurs on every courtyard branch
      const tx = px + Math.sin(a + 0.9) * h * 0.08, tz = z + Math.cos(a + 0.9) * h * 0.08;
      k.rod(barkSub, px, y, z, tx, y + h * 0.06, tz, 0.0045 * h, 0.002 * h, 6);
      for (let j = 0; j < leavesPerBranch; j++) {
        o.position.set(
          px + (random() - 0.5) * h * 0.22,
          y + (random() - 0.5) * h * 0.16,
          -(z + (random() - 0.5) * h * 0.22)
        );
        o.rotation.set(random() * 3.14, random() * 6.28, random() * 6.28);
        const scale = h * (isBirch ? 0.033 : 0.040 + 0.028 * random());
        o.scale.set(scale * (isBirch ? 0.65 : 0.56), scale, scale);
        o.updateMatrix();
        leaves.setMatrixAt(index, o.matrix);
        const val = 0.76 + random() * 0.28;
        tint.setRGB(val, val * 1.02, val * 0.96);
        leaves.setColorAt(index++, tint);
      }
      if (isCherry && blossoms) {
        for (let b = 0; b < 28; b++) {
          o.position.set(
            px + (random() - 0.5) * h * 0.24,
            y + (random() - 0.5) * h * 0.18,
            -(z + (random() - 0.5) * h * 0.24)
          );
          o.rotation.set(random() * 3.14, random() * 6.28, random() * 6.28);
          const bs = h * (0.042 + 0.024 * random());
          o.scale.set(bs * 0.82, bs, bs);
          o.updateMatrix();
          blossoms.setMatrixAt(blossomIdx, o.matrix);
          tint.setHSL(0.955 + 0.035 * random(), 0.48 + random() * 0.18, 0.72 + random() * 0.22);
          blossoms.setColorAt(blossomIdx++, tint);
        }
      }
    }
  }
  leaves.instanceMatrix.setUsage(THREE.StaticDrawUsage);
  if (leaves.instanceColor) leaves.instanceColor.setUsage(THREE.StaticDrawUsage);
  leaves.castShadow = true;
  leaves.receiveShadow = true;
  group.add(leaves);
  if (blossoms) {
    blossoms.count = blossomIdx;
    blossoms.instanceMatrix.setUsage(THREE.StaticDrawUsage);
    if (blossoms.instanceColor) blossoms.instanceColor.setUsage(THREE.StaticDrawUsage);
    blossoms.castShadow = true;
    blossoms.receiveShadow = true;
    group.add(blossoms);
  }
}

export function planterBotanicals(group, beds, seedStart = 313) {
  const blade = new THREE.PlaneGeometry(0.032, 0.42, 1, 3);
  const bp = blade.attributes.position;
  for (let i = 0; i < bp.count; i++) {
    const y = bp.getY(i) + 0.21;
    const t = y / 0.42;
    bp.setXYZ(i, bp.getX(i) * (1 - 0.85 * t * t), y, t * t * 0.14);
  }
  blade.computeVertexNormals();
  let totalBlades = 0, totalBlooms = 0, totalTwigs = 0;
  for (const b of beds) {
    totalBlades += b.tufts * 11;
    totalBlooms += b.blooms || 0;
    totalTwigs += Math.max(4, Math.round(b.tufts * 0.8));
  }
  const grassMesh = new THREE.InstancedMesh(blade, bindSeasonalTurfShader(new THREE.MeshStandardMaterial({
    roughness: 0.78, side: THREE.DoubleSide, name: 'courtyard-bed-grass'
  }), { isBlades: true }), Math.max(1, totalBlades));
  const stemGeo = new THREE.CylinderGeometry(0.006, 0.008, 0.34, 6);
  const woodyTwigGeo = new THREE.CylinderGeometry(0.004, 0.011, 0.52, 6);
  woodyTwigGeo.translate(0, 0.26, 0);
  const woodyTwigs = new THREE.InstancedMesh(woodyTwigGeo, new THREE.MeshStandardMaterial({
    color: 0x5c4736, roughness: 0.92, name: 'bark-bed-twig'
  }), Math.max(1, totalTwigs));
  const bloomGeo = new THREE.CircleGeometry(0.048, 7);
  const stems = totalBlooms ? new THREE.InstancedMesh(stemGeo, bindSeasonalFoliageShader(new THREE.MeshStandardMaterial({
    color: 0x3b6136, roughness: 0.85, name: 'courtyard-flower-stems'
  }), { hasAnchor: false, kind: 'summerBloom', baseAlphaTest: 0 }), totalBlooms) : null;
  const blooms = totalBlooms ? new THREE.InstancedMesh(bloomGeo, bindSeasonalFoliageShader(new THREE.MeshStandardMaterial({
    roughness: 0.65, side: THREE.DoubleSide, name: 'courtyard-flower-heads'
  }), { hasAnchor: false, kind: 'summerBloom', baseAlphaTest: 0 }), totalBlooms) : null;

  let seed = seedStart, gi = 0, bi = 0, ti = 0;
  const rand = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  const dummy = new THREE.Object3D(), col = new THREE.Color();
  const palette = [0xd95f90, 0xf0bdd3, 0xe88fb0, 0xf5f1eb, 0xb896d4];

  for (const b of beds) {
    const { cx, cs, w, d, y, tufts, blooms: nBlooms = 0, round = false, radius = 0.8 } = b;
    const nTwigs = Math.max(4, Math.round(tufts * 0.8));
    for (let tw = 0; tw < nTwigs; tw++) {
      let px, ps;
      if (round) {
        const a = tw * 2.39996 + 0.3, r = Math.sqrt((tw + 0.5) / nTwigs) * radius * 0.88;
        px = cx + Math.cos(a) * r; ps = cs + Math.sin(a) * r;
      } else {
        px = cx + (rand() - 0.5) * Math.max(0.15, w - 0.28);
        ps = cs + (rand() - 0.5) * Math.max(0.15, d - 0.28);
      }
      dummy.position.set(px, y - 0.02, -ps);
      dummy.rotation.set((rand() - 0.5) * 0.72, rand() * Math.PI * 2, (rand() - 0.5) * 0.72);
      dummy.scale.setScalar(0.7 + rand() * 0.65);
      dummy.updateMatrix();
      woodyTwigs.setMatrixAt(ti++, dummy.matrix);
    }
    for (let t = 0; t < tufts; t++) {
      let px, ps;
      if (round) {
        const a = t * 2.39996 + rand() * 0.4, r = Math.sqrt((t + 0.5) / tufts) * radius;
        px = cx + Math.cos(a) * r; ps = cs + Math.sin(a) * r;
      } else {
        px = cx + (rand() - 0.5) * (w - 0.24);
        ps = cs + (rand() - 0.5) * (d - 0.24);
      }
      const tuftH = 0.72 + rand() * 0.78;
      for (let j = 0; j < 11; j++) {
        dummy.position.set(px + (rand() - 0.5) * 0.09, y, -(ps + (rand() - 0.5) * 0.09));
        dummy.rotation.set(0.15 + rand() * 0.55, rand() * Math.PI * 2, 0);
        dummy.scale.set(0.85 + rand() * 0.5, tuftH * (0.75 + rand() * 0.5), 1);
        dummy.updateMatrix();
        grassMesh.setMatrixAt(gi, dummy.matrix);
        col.setHSL(0.24 + rand() * 0.08, 0.42 + rand() * 0.16, 0.22 + rand() * 0.20);
        grassMesh.setColorAt(gi++, col);
      }
    }
    for (let f = 0; f < nBlooms; f++) {
      let px, ps;
      if (round) {
        const a = rand() * Math.PI * 2, r = Math.sqrt(rand()) * radius;
        px = cx + Math.cos(a) * r; ps = cs + Math.sin(a) * r;
      } else {
        px = cx + (rand() - 0.5) * (w - 0.22);
        ps = cs + (rand() - 0.5) * (d - 0.22);
      }
      const h = 0.26 + rand() * 0.18;
      dummy.position.set(px, y + h / 2, -ps);
      dummy.rotation.set((rand() - 0.5) * 0.25, rand() * 6.28, (rand() - 0.5) * 0.25);
      dummy.scale.set(1, h / 0.34, 1);
      dummy.updateMatrix();
      stems.setMatrixAt(bi, dummy.matrix);
      dummy.position.set(px, y + h + 0.02, -ps);
      dummy.rotation.set(-Math.PI / 2 + (rand() - 0.5) * 0.55, rand() * 6.28, 0);
      const sc = 0.8 + rand() * 0.7;
      dummy.scale.set(sc, sc, sc);
      dummy.updateMatrix();
      blooms.setMatrixAt(bi, dummy.matrix);
      col.setHex(palette[(f + Math.floor(rand() * palette.length)) % palette.length]);
      blooms.setColorAt(bi++, col);
    }
  }
  grassMesh.instanceMatrix.setUsage(THREE.StaticDrawUsage);
  if (grassMesh.instanceColor) grassMesh.instanceColor.setUsage(THREE.StaticDrawUsage);
  grassMesh.castShadow = true;
  grassMesh.receiveShadow = true;
  woodyTwigs.count = ti;
  woodyTwigs.instanceMatrix.setUsage(THREE.StaticDrawUsage);
  woodyTwigs.castShadow = true;
  woodyTwigs.receiveShadow = true;
  group.add(grassMesh, woodyTwigs);
  if (stems && blooms) {
    stems.instanceMatrix.setUsage(THREE.StaticDrawUsage);
    blooms.instanceMatrix.setUsage(THREE.StaticDrawUsage);
    if (blooms.instanceColor) blooms.instanceColor.setUsage(THREE.StaticDrawUsage);
    group.add(stems, blooms);
  }
}

export function festoonString(k, p0, p1, sag = 0.55, bulbCount = 12) {
  const pts = [];
  for (let i = 0; i <= 16; i++) {
    const t = i / 16;
    pts.push([
      p0[0] + (p1[0] - p0[0]) * t,
      p0[1] + (p1[1] - p0[1]) * t - sag * 4 * t * (1 - t),
      p0[2] + (p1[2] - p0[2]) * t
    ]);
  }
  k.tube(0x1f2326, pts, 0.008, 24, 6);
  const bulbMat = k.m.light.clone();
  bulbMat.color.setHex(0xffe1a6);
  for (let i = 1; i < bulbCount; i++) {
    const t = i / bulbCount;
    const x = p0[0] + (p1[0] - p0[0]) * t;
    const y = p0[1] + (p1[1] - p0[1]) * t - sag * 4 * t * (1 - t);
    const s = p0[2] + (p1[2] - p0[2]) * t;
    k.rod(0x23272b, x, y, s, x, y - 0.055, s, 0.006);
    k.oval(bulbMat, x, y - 0.092, s, 0.064, 0.078, 0.064);
  }
}

export function festoonPole(k, x, s, height = 3.85) {
  const { box, rod, disc, m } = k;
  box(0x232a30, x, 0.02, s, 0.24, 0.04, 0.24);
  for (const ax of [-0.08, 0.08]) for (const az of [-0.08, 0.08]) {
    disc(m.steel, x + ax, 0.042, s + az, 0.012, 0.014);
  }
  rod(0x262d34, x, 0.04, s, x, height, s, 0.042, 0.032, 16);
  disc(0x1d2329, x, height + 0.02, s, 0.044, 0.04);
  k.solid(x, s, 0.26, 0.26);
}

export function courtyardBollard(k, x, s) {
  const { disc, rod, m } = k;
  disc(0x232a30, x, 0.015, s, 0.11, 0.03);
  rod(0x2a3138, x, 0.03, s, x, 0.72, s, 0.065, 0.065, 20);
  rod(m.light, x, 0.72, s, x, 0.80, s, 0.058, 0.058, 20);
  disc(0x262d33, x, 0.825, s, 0.072, 0.05);
  k.solid(x, s, 0.18, 0.18);
}

export function recyclingBin(k, x, s, yaw = 0) {
  const { box, rounded } = k;
  rounded(0x3a4046, x, 0.46, s, 0.76, 0.90, 0.42, 0.03, yaw);
  box(0x22262a, x, 0.915, s, 0.74, 0.035, 0.40, yaw);
  const co = Math.cos(yaw), si = Math.sin(yaw);
  for (const [side, col] of [[-1, 0x2c6e46], [1, 0x32363b]]) {
    const ox = x + co * side * 0.18, os = s + si * side * 0.18;
    box(col, ox, 0.82, os, 0.26, 0.14, 0.44, yaw);
    box(0x16191c, ox, 0.78, os, 0.20, 0.09, 0.45, yaw);
  }
  k.solid(x, s, 0.80, 0.46, yaw);
}

export function drainChannel(k, x, s, len, alongS = false) {
  const w = alongS ? 0.14 : len, d = alongS ? len : 0.14;
  k.box(0x3b4045, x, 0.008, s, w, 0.012, d);
  const count = Math.floor(len / 0.14);
  for (let i = 0; i < count; i++) {
    const t = -len / 2 + (i + 0.5) * (len / count);
    k.box(0x1b1e21, alongS ? x : x + t, 0.015, alongS ? s + t : s,
      alongS ? 0.09 : 0.04, 0.004, alongS ? 0.04 : 0.09);
  }
}

export function downpipe(k, x, s, height) {
  k.rod(0x2a3036, x, 0.05, s, x, height, s, 0.046, 0.046, 12);
  for (let y = 1.2; y < height - 0.5; y += 2.6) {
    k.disc(0x20252a, x, y, s, 0.058, 0.05);
  }
  k.box(0x23282e, x, 0.12, s, 0.11, 0.16, 0.11);
}

export function slattedBench(k, x, s, len = 2.0, yaw = 0, backrest = true) {
  const { box, rounded } = k;
  const co = Math.cos(yaw), si = Math.sin(yaw);
  const at = (u, v) => [x + co * u - si * v, s + si * u + co * v];
  for (let i = -2; i <= 2; i++) {
    const [sx, ss] = at(0, i * 0.095);
    rounded(0xc7955e, sx, 0.46, ss, len, 0.042, 0.072, 0.01, yaw);
  }
  if (backrest) {
    for (let i = 0; i < 3; i++) {
      const [bx, bs] = at(0, -0.26);
      rounded(0xc7955e, bx, 0.62 + i * 0.11, bs, len, 0.075, 0.042, 0.01, yaw);
    }
  }
  for (const dx of [-len * 0.4, 0, len * 0.4]) {
    const [lx, ls] = at(dx, 0);
    box(0x242a30, lx, 0.22, ls, 0.06, 0.44, 0.48, yaw);
    if (backrest && Math.abs(dx) > 0.1) {
      const [px, ps] = at(dx, -0.24);
      box(0x242a30, px, 0.64, ps, 0.05, 0.46, 0.05, yaw);
    }
  }
  k.shadow(x, s, len + 0.4, 0.9);
  k.solid(x, s, len, 0.56, yaw);
}

// Complete Felda courtyard high-craft details: real branched trees,
// grasses/flowers, festoon lights, lounge bench, café table, bollards, bins, drain & downpipes
export function feldaGarden(group, S, obstacles, start, end, halfW) {
  const k = fittings(S);
  const { box, rod, disc, rounded, solid, m } = k;
  const cx = 0.1, cs = start + 5.05;

  // Upgraded circular tree planter drum: recessed dark plinth, chamfered cap, LED glow, armrests
  disc(0x242a30, cx, 0.05, cs, 1.06, 0.10);
  disc(0xbebbb3, cx, 0.59, cs, 1.18, 0.05);
  disc(0x4a3b2e, cx, 0.618, cs, 1.02, 0.02);
  // Sleek tubular brushed-steel armrest dividers around the circular bench
  for (let i = 0; i < 4; i++) {
    const a = i * Math.PI / 2;
    const ca = Math.cos(a), sa = Math.sin(a);
    const r0 = 1.44, r1 = 1.90;
    rod(m.chrome, cx + ca * r0, 0.49, cs + sa * r0, cx + ca * r0, 0.65, cs + sa * r0, 0.015);
    rod(m.chrome, cx + ca * r1, 0.49, cs + sa * r1, cx + ca * r1, 0.65, cs + sa * r1, 0.015);
    rod(m.chrome, cx + ca * r0, 0.65, cs + sa * r0, cx + ca * r1, 0.65, cs + sa * r1, 0.016);
  }
  // Subtle warm under-bench LED ring dots
  for (let i = 0; i < 16; i++) {
    const a = i * Math.PI / 8;
    disc(m.light, cx + Math.cos(a) * 1.48, 0.415, cs + Math.sin(a) * 1.48, 0.032, 0.014);
  }

  // Real branched courtyard specimen tree + secondary silver birch
  realCourtyardTrees(group, k, [
    [cx, cs, 4.15, 0.60, 'green'],
    [halfW - 1.35, start + 7.85, 3.85, 0.58, 'birch']
  ], 139);

  // Corten-bronze/graphite secondary planter on right side
  box(0x3a3e42, halfW - 1.35, 0.29, start + 7.85, 1.65, 0.58, 1.65);
  box(0xb5b2ab, halfW - 1.35, 0.59, start + 7.85, 1.73, 0.036, 1.73);
  box(0x4a3b2e, halfW - 1.35, 0.612, start + 7.85, 1.48, 0.02, 1.48);
  solid(halfW - 1.35, start + 7.85, 1.75, 1.75);

  // Living wall organic foliage sprays (replaces spheres with real curved leaf clusters!)
  const lwLeaf = new THREE.PlaneGeometry(0.16, 0.24, 1, 2);
  const lp = lwLeaf.attributes.position;
  for (let i = 0; i < lp.count; i++) {
    const y = lp.getY(i);
    lp.setXYZ(i, lp.getX(i) * (1 - 0.55 * Math.abs(y) / 0.12), y, 0.04 * (1 - Math.abs(y) / 0.12));
  }
  lwLeaf.computeVertexNormals();
  // Climbing woody vine stems across the Felda living wall so bare winter
  // reveals authentic woody climbers on the trellis.
  for (let v = 0; v < 18; v++) {
    const vx0 = -4.2 + (v / 17) * 8.4;
    const vx1 = vx0 + Math.sin(v * 1.9) * 0.48;
    const vx2 = vx1 + Math.cos(v * 2.7) * 0.52;
    rod(0x574434, vx0, 0.42, end - 0.31, vx1, 2.05, end - 0.31, 0.018, 0.011, 8);
    rod(0x574434, vx1, 2.02, end - 0.31, vx2, 3.55, end - 0.31, 0.011, 0.005, 6);
  }
  const lwCount = 1400;
  const lwMesh = new THREE.InstancedMesh(lwLeaf, bindSeasonalFoliageShader(new THREE.MeshStandardMaterial({
    roughness: 0.78, side: THREE.DoubleSide, name: 'foliage-living-wall'
  }), { hasAnchor: false, kind: 'leaf', baseAlphaTest: 0 }), lwCount);
  const lo = new THREE.Object3D(), lc = new THREE.Color();
  let lseed = 907;
  const lrand = () => (lseed = lseed * 16807 % 2147483647) / 2147483647;
  for (let i = 0; i < lwCount; i++) {
    const lx = (lrand() - 0.5) * 8.95;
    const ly = 0.48 + lrand() * 3.18;
    const lz = end - 0.29 - lrand() * 0.14;
    lo.position.set(lx, ly, -lz);
    lo.rotation.set(-0.35 + (lrand() - 0.5) * 1.0, (lrand() - 0.5) * 1.2, (lrand() - 0.5) * 1.4);
    const sc = 0.65 + lrand() * 0.95;
    lo.scale.set(sc, sc, sc);
    lo.updateMatrix();
    lwMesh.setMatrixAt(i, lo.matrix);
    const lv = 0.74 + lrand() * 0.30;
    lc.setRGB(lv, lv * 1.02, lv * 0.95);
    lwMesh.setColorAt(i, lc);
  }
  lwMesh.instanceMatrix.setUsage(THREE.StaticDrawUsage);
  if (lwMesh.instanceColor) lwMesh.instanceColor.setUsage(THREE.StaticDrawUsage);
  lwMesh.castShadow = true;
  lwMesh.receiveShadow = true;
  group.add(lwMesh);

  // Lush ornamental grasses & stemmed flowers in all planters
  planterBotanicals(group, [
    { cx, cs, y: 0.62, tufts: 24, blooms: 16, round: true, radius: 0.92 },
    { cx: -halfW + 0.62, cs: start + 8.4, w: 0.72, d: 1.65, y: 0.64, tufts: 14, blooms: 12 },
    { cx: halfW - 1.35, cs: start + 7.85, w: 1.38, d: 1.38, y: 0.62, tufts: 18, blooms: 14 },
    { cx: 0, cs: end - 0.36, w: 8.6, d: 0.38, y: 0.41, tufts: 28, blooms: 18 }
  ], 613);

  // Living wall graze light bar & stone trough lip
  box(0x282f35, 0, 3.79, end - 0.28, 9.28, 0.07, 0.24);
  box(m.light, 0, 3.75, end - 0.34, 8.9, 0.014, 0.04);
  box(0xb5b2ab, 0, 0.41, end - 0.34, 9.52, 0.04, 0.58);

  // Lounge bench + small café table with cups in sunlit corner
  slattedBench(k, -3.55, start + 2.45, 2.15, Math.PI / 2, true);
  disc(0x262d34, -2.55, 0.018, start + 2.45, 0.26, 0.036);
  rod(0x262d34, -2.55, 0.03, start + 2.45, -2.55, 0.71, start + 2.45, 0.03);
  disc(0xc7955e, -2.55, 0.73, start + 2.45, 0.38, 0.038);
  disc(0xf2ece1, -2.44, 0.79, start + 2.38, 0.04, 0.092);
  disc(0x466c61, -2.64, 0.79, start + 2.54, 0.04, 0.092);
  solid(-2.55, start + 2.45, 0.80, 0.80);

  // Warm festoon string lights crisscrossing between the upper courtyard facades
  festoonString(k, [-halfW + 0.1, 4.15, start + 2.2], [halfW - 0.1, 4.15, start + 2.2], 0.58, 14);
  festoonString(k, [-halfW + 0.1, 4.15, start + 5.8], [halfW - 0.1, 4.15, start + 5.8], 0.58, 14);
  festoonString(k, [-halfW + 0.1, 4.15, start + 2.2], [halfW - 0.1, 4.15, start + 8.6], 0.72, 16);
  festoonString(k, [halfW - 0.1, 4.15, start + 2.2], [-halfW + 0.1, 4.15, start + 8.6], 0.72, 16);
  k.lamp(0, 3.6, start + 5.2, 13.5, 0xffd79e, 18);

  // Bollards, dual-stream recycling bin, drainage slot channel & corner downpipes
  courtyardBollard(k, 2.25, start + 2.45);
  courtyardBollard(k, -2.45, start + 7.65);
  courtyardBollard(k, 3.15, start + 8.05);
  recyclingBin(k, halfW - 0.72, start + 1.45, Math.PI / 2);
  drainChannel(k, 0, start + 0.95, 11.8, false);
  for (const side of [-1, 1]) {
    downpipe(k, side * (halfW - 0.14), start + 0.28, 9.5);
    downpipe(k, side * (halfW - 0.14), end - 0.28, 9.5);
  }

  install(k, group, (x, s, a, b) => obstacles.push([x - a, x + a, s - b, s + b]));
}

function outdoorTableSet(k, x, s) {
  const { box, rounded, rod } = k;
  const len = 1.95;
  for (const ax of [-0.72, 0.72]) {
    box(0x252b31, x + ax, 0.018, s, 0.10, 0.036, 1.56);
    box(0x252b31, x + ax, 0.42, s, 0.065, 0.06, 1.54);
    for (const bs of [-0.62, 0.62]) {
      rod(0x252b31, x + ax, 0.036, s + bs, x + ax, 0.43, s + bs, 0.03);
    }
    for (const ts of [-0.26, 0.26]) {
      rod(0x252b31, x + ax, 0.43, s + ts, x + ax, 0.74, s + ts, 0.028);
    }
  }
  for (let i = -3; i <= 3; i++) {
    rounded(0xba8450, x, 0.755, s + i * 0.105, len, 0.044, 0.088, 0.012);
  }
  for (const side of [-1, 1]) {
    for (let i = -1; i <= 1; i++) {
      rounded(0xba8450, x, 0.455, s + side * 0.68 + i * 0.095, len, 0.042, 0.082, 0.012);
    }
  }
  k.shadow(x, s, 2.55, 2.15);
  k.solid(x, s, len + 0.08, 1.82);
}

function tennis(k, x, s) {
  const { box, rounded, patch, panel, rod, disc, m } = k;
  const white=0xeeeede;
  const enamel=m.gloss.clone();
  enamel.side=THREE.DoubleSide;
  rounded(white,x,.721,s,1.525,.101,2.74,.026);
  box(0x5d82a3,x,.778,s,1.51,.012,2.72);
  for(const a of [-1,1]){
    box(white,x+a*.744,.785,s,.014,.003,2.718);
    box(white,x,.785,s+a*1.35,1.51,.003,.016);
    box(m.steel,x+a*.791,.836,s,.02,.22,.03);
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
  // Two ping-pong paddles & a white ball resting on the table
  for (const [dx, dz, col, yaw] of [[-0.42, 0.88, 0xb82e2a, 0.4], [0.38, -0.78, 0x1e2024, -0.8]]) {
    disc(col, x + dx, 0.793, s + dz, 0.082, 0.012);
    rod(0xcba170, x + dx, 0.792, s + dz, x + dx + Math.cos(yaw) * 0.14, 0.792, s + dz + Math.sin(yaw) * 0.14, 0.013);
  }
  k.oval(0xfafaf5, x + 0.14, 0.804, s + 0.45, 0.042, 0.042, 0.042);
  k.shadow(x,s,3.55,4.32,.031);
  k.solid(x,s,1.6,2.74);
}

function shelter(k,x,s) {
  const { box, rod, rounded, m }=k;
  const frame=0x263645;
  for(const i of [-1.5,-.5,.5,1.5]){
    const z=s+i*1.36;
    box(0xc7d2d7,x,2.436,z,1.88,.085,.064);
    for(const a of [-1,1]){
      const px=x+a*.894;
      box(0x1f2830,px,0.018,z,.19,.036,.19);
      box(frame,px,1.219,z,.071,2.438,.069);
      k.solid(px,z,.12,.12);
      for(const y of [.218,1.26,2.315])rod(m.chrome,px-.051,y,z,px+.05,y,z,.014);
    }
  }
  for(const i of [-1,0,1]){
    box(m.gloss,x,2.496,s+i*1.36,1.877,.035,1.355);
    box(m.glass,x+.91,1.327,s+i*1.36,.018,2.133,1.314);
  }
  box(frame,x-.92,2.49,s,.09,.07,4.16);
  downpipe(k,x-.94,s-2.06,2.48);
  box(m.light,x+.05,2.415,s,.06,.018,3.65);
  for (let bi = -2; bi <= 2; bi++) {
    rounded(0xc4905a, x + 0.44 + bi * 0.095, 0.45, s, 0.08, 0.042, 3.15, 0.01);
  }
  for (const bz of [-1.25, 0, 1.25]) {
    box(0x252c33, x + 0.44, 0.22, s + bz, 0.46, 0.44, 0.06);
  }
  k.solid(x+.91,s,.022,4.12);
  for(const a of [-1,1]){
    box(m.glass,x,1.322,s+a*2.039,1.788,2.15,.016);
    k.solid(x,s+a*2.039,1.77,.018);
  }
  for(let i=-5;i<=5;i++)box(0x84949d,x+.924,1.2+i*.041,s,.006,.008,4.08);
  k.shadow(x,s,3.1,5.67);
}

function cycleRack(k, x, s) {
  const { box, rod, ring } = k;
  for (let i = 0; i < 4; i++) {
    const z = s + (i - 1.5) * 0.78;
    rod(0x2f353a, x - 0.36, 0.02, z, x - 0.36, 0.76, z, 0.022);
    rod(0x2f353a, x + 0.36, 0.02, z, x + 0.36, 0.76, z, 0.022);
    rod(0x2f353a, x - 0.36, 0.76, z, x + 0.36, 0.76, z, 0.022);
  }
  for (const [idx, col] of [[0, 0x26547c], [2, 0x9b3b30]]) {
    const z = s + (idx - 1.5) * 0.78 + 0.14;
    for (const wx of [-0.46, 0.46]) ring(0x1e2024, x + wx, 0.34, z, 0.33, 0.024, 0, 0);
    rod(col, x - 0.46, 0.34, z, x - 0.08, 0.34, z, 0.018);
    rod(col, x - 0.08, 0.34, z, x + 0.28, 0.74, z, 0.02);
    rod(col, x - 0.46, 0.34, z, x - 0.18, 0.78, z, 0.016);
    rod(col, x - 0.18, 0.78, z, x + 0.28, 0.74, z, 0.018);
    rod(col, x + 0.46, 0.34, z, x + 0.25, 0.88, z, 0.016);
    rod(0x232629, x + 0.25, 0.88, z - 0.24, x + 0.25, 0.88, z + 0.24, 0.014);
    box(0x222528, x - 0.19, 0.84, z, 0.22, 0.04, 0.11);
  }
  k.solid(x, s, 1.15, 3.2);
}

// Procedural blue powder-coated steel laser-cut London & Wembley cityscape
// screen and glass-and-steel courtyard pergola (iQ Sterling Court P2-2).
function cityscapeScreenMaterial(k) {
  const mat = k.print(1024, 512, (g, w, h) => {
    g.fillStyle = '#1b5f9e';
    g.fillRect(0, 0, w, h);
    // Solid outer laser-cut mounting frame
    g.globalCompositeOperation = 'destination-out';
    // Upper sky band cut away above the London skyline silhouette, bridged by
    // fine laser-cut vertical retention ribs so steel never floats visually.
    g.fillRect(36, 36, w - 72, 236);
    g.globalCompositeOperation = 'source-over';
    g.fillStyle = '#1b5f9e';
    // Vertical retention filigree ribs across the open sky band
    for (let rx = 64; rx < w - 48; rx += 44) g.fillRect(rx, 36, 4, 240);
    // Wembley Stadium arch spanning left horizon
    g.lineWidth = 13;
    g.strokeStyle = '#1b5f9e';
    g.beginPath();
    g.arc(178, 305, 132, Math.PI * 1.12, Math.PI * 1.88);
    g.stroke();
    g.fillRect(58, 236, 240, 44);
    // Elizabeth Tower (Big Ben)
    g.fillRect(318, 128, 42, 152);
    g.beginPath();
    g.moveTo(314, 128); g.lineTo(339, 76); g.lineTo(364, 128);
    g.closePath(); g.fill();
    // London Eye wheel & A-frame
    g.lineWidth = 10;
    g.beginPath(); g.arc(462, 186, 76, 0, Math.PI * 2); g.stroke();
    g.lineWidth = 4;
    for (let a = 0; a < 12; a++) {
      const ang = (a / 12) * Math.PI * 2;
      g.beginPath();
      g.moveTo(462, 186);
      g.lineTo(462 + Math.cos(ang) * 76, 186 + Math.sin(ang) * 76);
      g.stroke();
    }
    g.lineWidth = 9;
    g.beginPath(); g.moveTo(418, 276); g.lineTo(462, 186); g.lineTo(506, 276); g.stroke();
    // St Paul's dome
    g.beginPath(); g.arc(604, 224, 52, Math.PI, 0); g.fill();
    g.fillRect(548, 222, 112, 56);
    g.fillRect(596, 146, 16, 30);
    // 30 St Mary Axe (Gherkin)
    g.beginPath();
    g.ellipse(716, 214, 34, 86, 0, Math.PI, 0);
    g.fill();
    g.fillRect(682, 212, 68, 66);
    // The Shard tapered spire
    g.beginPath();
    g.moveTo(796, 276); g.lineTo(824, 62); g.lineTo(836, 84); g.lineTo(858, 276);
    g.closePath(); g.fill();
    // One Canada Square + pyramid cap
    g.fillRect(888, 134, 72, 144);
    g.beginPath();
    g.moveTo(888, 134); g.lineTo(924, 96); g.lineTo(960, 134);
    g.closePath(); g.fill();

    // Laser-cut window perforations punched out of the lower skyline mass
    g.globalCompositeOperation = 'destination-out';
    // Clock dial on Elizabeth Tower
    g.beginPath(); g.arc(339, 154, 11, 0, Math.PI * 2); g.fill();
    // Stadium bowl slots
    for (let sx = 76; sx <= 276; sx += 24) g.fillRect(sx, 250, 13, 18);
    // City window matrix across lower skyline plinth
    for (let row = 0; row < 6; row++) {
      for (let col = 0; col < 28; col++) {
        if ((row * 5 + col * 3) % 4 === 0) continue;
        g.fillRect(56 + col * 33, 294 + row * 28, 18, 16);
      }
    }
    // Gherkin diamond lattice cutouts
    for (let gy = 156; gy <= 248; gy += 22) {
      for (let gx = 696; gx <= 732; gx += 18) g.fillRect(gx, gy, 9, 11);
    }
    // Canary Wharf tower window strips
    for (let cy = 148; cy <= 256; cy += 18) {
      g.fillRect(900, cy, 18, 9);
      g.fillRect(930, cy, 18, 9);
    }
  });
  mat.alphaTest = 0.45;
  mat.side = THREE.DoubleSide;
  mat.roughness = 0.38;
  mat.metalness = 0.45;
  return mat;
}

function addCityscapeScreenBay(k, screenMat, x, s, width, yaw = Math.PI / 2) {
  const { box, panel, m } = k;
  const blueFrame = 0x164c82;
  const darkBase = 0x222930;
  const alongS = Math.abs(Math.sin(yaw)) > 0.7;
  const spanX = alongS ? 0.09 : width;
  const spanS = alongS ? width : 0.09;
  // Steel posts & plinth shoes
  for (const dir of [-1, 1]) {
    const px = x + (alongS ? 0 : dir * (width / 2 + 0.04));
    const ps = s + (alongS ? dir * (width / 2 + 0.04) : 0);
    box(darkBase, px, 0.025, ps, 0.16, 0.05, 0.16);
    box(blueFrame, px, 1.16, ps, 0.075, 2.28, 0.075);
  }
  box(blueFrame, x, 2.28, s, spanX, 0.065, spanS);
  box(blueFrame, x, 0.18, s, spanX, 0.055, spanS);
  panel(screenMat, x, 1.23, s, width - 0.04, 2.04, yaw);
  // Subtle warm uplight grazing bar at screen foot
  box(m.light, x, 0.14, s, alongS ? 0.025 : width * 0.86, 0.016, alongS ? width * 0.86 : 0.025);
  k.solid(x, s, alongS ? 0.14 : width / 2 + 0.08, alongS ? width / 2 + 0.08 : 0.14);
}

function buildSterlingPergola(k, screenMat, start) {
  const { box, rod, m } = k;
  const steel = 0x242d35;
  const trim = 0x36434e;
  const halfX = 4.22;
  // Post rows leave a full 6.0 m unobstructed cross-corridor at s = start + 20.0 (26.3)
  // for the Block A (west) and Block B (east) glazed wing entrances.
  const postOffsets = [16.4, 22.8, 29.2];
  const s0 = start + postOffsets[0] - 0.45;
  const s1 = start + postOffsets[2] + 0.45;
  const spanS = s1 - s0;
  const midS = (s0 + s1) / 2;
  const topY = 3.04;

  for (const off of postOffsets) {
    const ps = start + off;
    for (const side of [-1, 1]) {
      const px = side * halfX;
      box(0x1b2127, px, 0.024, ps, 0.24, 0.048, 0.24);
      box(steel, px, topY / 2, ps, 0.13, topY, 0.13);
      // Architectural corner gusset brackets
      rod(trim, px, topY - 0.46, ps, px - side * 0.42, topY - 0.06, ps, 0.022);
      k.solid(px, ps, 0.16, 0.16);
    }
    // Primary transverse portal I-beam
    box(steel, 0, topY + 0.08, ps, halfX * 2 + 0.32, 0.16, 0.13);
  }

  // Longitudinal edge girders & intermediate glass-support purlins
  for (const side of [-1, 1]) {
    box(steel, side * halfX, topY + 0.08, midS, 0.14, 0.16, spanS);
  }
  for (const px of [-2.8, -1.4, 0, 1.4, 2.8]) {
    box(trim, px, topY + 0.15, midS, 0.06, 0.08, spanS - 0.12);
  }

  // Transverse secondary rafters, ceramic-frit glass roof panels & warm LED soffit strips
  for (let rs = s0 + 0.55; rs <= s1 - 0.45; rs += 1.12) {
    box(trim, 0, topY + 0.18, rs, halfX * 2 + 0.1, 0.055, 0.055);
  }
  for (let bi = 0; bi < 2; bi++) {
    const bayS0 = start + postOffsets[bi];
    const bayS1 = start + postOffsets[bi + 1];
    const bayMid = (bayS0 + bayS1) / 2;
    const bayLen = bayS1 - bayS0 - 0.16;
    for (const gx of [-3.5, -2.1, -0.7, 0.7, 2.1, 3.5]) {
      box(m.glass, gx, topY + 0.215, bayMid, 1.32, 0.024, bayLen);
    }
    // Integrated warm linear soffit LED channels along inner beams
    for (const lx of [-2.8, 2.8]) {
      box(m.light, lx, topY + 0.095, bayMid, 0.036, 0.018, bayLen * 0.9);
    }
  }
  k.shadow(0, midS, halfX * 2 + 0.8, spanS + 0.6, 0.026);

  // Paired blue laser-cut London cityscape privacy/wind screens integrated into
  // the north & south outer bays of the pergola, plus a signature screen bay
  // framing the east lawn terrace on arrival from reception.
  for (const side of [-1, 1]) {
    addCityscapeScreenBay(k, screenMat, side * halfX, start + 17.55, 1.95, Math.PI / 2);
    addCityscapeScreenBay(k, screenMat, side * halfX, start + 28.05, 1.95, Math.PI / 2);
  }
  addCityscapeScreenBay(k, screenMat, 5.46, start + 7.82, 3.2, Math.PI / 2);
}

export function rafflesGarden(group, S, obstacles, start) {
  const k=fittings(S), { box, solid, m }=k;
  tennis(k,1.54,start+7.61);
  shelter(k,-2.36,start+7.96);
  const screenMat = cityscapeScreenMaterial(k);
  buildSterlingPergola(k, screenMat, start);

  const locations=[
    [-2.35,start+5.25,1.92,0.48,'cherry'],
    [-2.36,start+10.66,2.15,0.48,'cherry']
  ];
  const botanicalBeds = [];
  for(const t of [9,20,31]){
    for(const side of [-1,1])locations.push([side*6.92,start+t,5.44+(t%3)*.51,0.44,'green']);
    const s=start+t;
    for(const side of [-1,1]){
      const x=side*6.92;
      box(0x3f4547,x,.219,s,2.32,.432,5.84);
      box(0xb5b2ab,x,.442,s,2.40,.034,5.92);
      box(0x4a3b2e,x,.462,s,1.68,.024,5.3);
      box(m.light,x+side*(-0.96),0.41,s,0.02,0.022,5.4);
      for(const a of [-1,1]){
        for(let i=0;i<6;i++)box(0xb3724d,x+a*1.181,.083+i*.066,s,.064,.057,5.88);
        for(let i=0;i<4;i++)box(0xcf8b5a,x+a*(.833+.1*i),.46,s,.095,.049,5.884);
      }
      botanicalBeds.push({ cx: x, cs: s, w: 1.5, d: 5.0, y: 0.47, tufts: 24, blooms: 28 });
      solid(x,s,2.41,5.86);
    }
  }
  for(const [x,s] of locations.slice(0,2)){
    box(0x374658,x,.243,s,.762,.485,.763);
    box(0xb5b2ab,x,.492,s,.82,.03,.82);
    box(0x473b32,x,.508,s,.702,.014,.708);
    botanicalBeds.push({ cx: x, cs: s, w: 0.62, d: 0.62, y: 0.51, tufts: 9, blooms: 10 });
    solid(x,s,.762,.763);
  }
  for (const side of [-1, 1]) {
    for (let i = 0; i < 4; i++) {
      const len = (i === 1 || i === 2) ? 7.6 : 9.2;
      const cs = start + 5 + i * 10 + (i === 1 ? -0.85 : i === 2 ? 0.85 : 0);
      botanicalBeds.push({ cx: side * 11.62, cs, w: 1.08, d: len, y: 0.46, tufts: 28, blooms: 38 });
    }
  }

  realCourtyardTrees(group,k,locations,77);
  planterBotanicals(group, botanicalBeds, 401);

  for(const z of [18.5, 26.8, 34.0]){
    for(const x of [-2.85, 2.85]){
      outdoorTableSet(k, x, start + z);
    }
  }
  k.disc(0xf2ece1, -2.55, 0.825, start + 18.35, 0.042, 0.105);
  k.disc(0x3a6440, -2.35, 0.825, start + 18.52, 0.042, 0.105);
  box(0xe2d6be, -2.75, 0.785, start + 18.58, 0.28, 0.018, 0.21, 0.24);

  const poles = [
    [-4.6, start + 15.2], [4.6, start + 15.2],
    [-4.6, start + 26.5], [4.6, start + 26.5],
    [-4.6, start + 36.8], [4.6, start + 36.8]
  ];
  for (const [px, ps] of poles) festoonPole(k, px, ps, 3.85);
  festoonString(k, [-4.6, 3.75, start + 15.2], [4.6, 3.75, start + 15.2], 0.52, 12);
  festoonString(k, [-4.6, 3.75, start + 26.5], [4.6, 3.75, start + 26.5], 0.52, 12);
  festoonString(k, [-4.6, 3.75, start + 36.8], [4.6, 3.75, start + 36.8], 0.52, 12);
  festoonString(k, [-4.6, 3.75, start + 15.2], [4.6, 3.75, start + 26.5], 0.68, 14);
  festoonString(k, [4.6, 3.75, start + 15.2], [-4.6, 3.75, start + 26.5], 0.68, 14);
  festoonString(k, [-4.6, 3.75, start + 26.5], [4.6, 3.75, start + 36.8], 0.65, 14);
  festoonString(k, [4.6, 3.75, start + 26.5], [-4.6, 3.75, start + 36.8], 0.65, 14);

  k.lamp(0, 3.4, start + 22, 15.0, 0xffd599, 22);
  k.lamp(0, 3.4, start + 33, 15.0, 0xffd599, 22);

  for (const z of [4.2, 13.8, 22.8, 31.8]) {
    courtyardBollard(k, -5.25, start + z);
    courtyardBollard(k, 5.25, start + z);
  }
  recyclingBin(k, -4.65, start + 2.4, Math.PI / 2);
  recyclingBin(k, 9.2, start + 37.8, 0);
  cycleRack(k, -8.8, start + 36.8);
  drainChannel(k, 0, start + 13.2, 11.4, false);
  drainChannel(k, 0, start + 38.4, 21.0, false);

  for (const side of [-1, 1]) {
    downpipe(k, side * 12.2, start + 0.35, 22.8);
    downpipe(k, side * 12.2, start + 39.6, 22.8);
  }

  install(k,group,(x,s,a,b)=>obstacles.push([x-a,x+a,s-b,s+b]));
}
