import {face,jacket} from '../assets/meshes/city.js';
import * as THREE from 'three';
import { beveledPrismMesh, cleanMesh, roundedBoxMesh, smoothShade, toGeometry } from './procedural-mesh.js';

// Shared geometry and material caches so 100+ characters & pets stay lightweight.
const geoCache = new Map();
const matCache = new Map();

function boxGeo(w, h, d) {
  const key = `b:${w}:${h}:${d}`;
  if (!geoCache.has(key)) geoCache.set(key, new THREE.BoxGeometry(w, h, d));
  return geoCache.get(key);
}

function cylGeo(rt, rb, h, seg = 8) {
  const key = `c:${rt}:${rb}:${h}:${seg}`;
  if (!geoCache.has(key)) geoCache.set(key, new THREE.CylinderGeometry(rt, rb, h, seg));
  return geoCache.get(key);
}

function shoeMeshGeo() {
  const key = 'sculpt-shoe';
  if (!geoCache.has(key)) {
    const m = cleanMesh(beveledPrismMesh([
      [-0.044, -0.095], [0.044, -0.095], [0.052, 0.045], [0.036, 0.135], [-0.036, 0.135], [-0.052, 0.045]
    ], -0.032, 0.046, 0.018, 0.018, 2));
    smoothShade(m, 44);
    geoCache.set(key, toGeometry(m));
  }
  return geoCache.get(key);
}

function roundedPartGeo(name, w, h, d, r = 0.016) {
  const key = `rb:${name}:${w}:${h}:${d}:${r}`;
  if (!geoCache.has(key)) {
    const m = cleanMesh(roundedBoxMesh([-w / 2, -d / 2, -h / 2, w / 2, d / 2, h / 2], r, 2));
    smoothShade(m, 42);
    geoCache.set(key, toGeometry(m));
  }
  return geoCache.get(key);
}

function sphGeo(r, w = 10, h = 8) {
  const key = `s:${r}:${w}:${h}`;
  if (!geoCache.has(key)) geoCache.set(key, new THREE.SphereGeometry(r, w, h));
  return geoCache.get(key);
}

function mat(color, roughness = 0.78, metalness = 0.04) {
  const key = `${color}:${roughness}:${metalness}`;
  if (!matCache.has(key)) {
    // Standard materials: every NPC colour is its own batch, and physical
    // sheen here multiplies the fragment cost of the whole crowd for a few
    // pixels of fabric rim light.
    matCache.set(key, new THREE.MeshStandardMaterial({ color, roughness, metalness }));
  }
  return matCache.get(key);
}

// Shared small primitives. Their local transforms carry dimensions so differently
// proportioned actors still submit to the same instanced draws.
function detail(parent, geometry, color, x,y,z, w,h,d, range=24) {
  const part = new THREE.Mesh(geometry, mat(color,.8));
  part.position.set(x,y,z);
  part.scale.set(w,h,d);
  part.userData.range = range;
  parent.add(part);
  return part;
}
const oval=(parent,...a)=>detail(parent,sphGeo(1,8,6),...a);
const block=(parent,...a)=>detail(parent,boxGeo(1,1,1),...a);
const taper=(parent,...a)=>detail(parent,cylGeo(1,.82,1,10),...a);

const SKIN_TONES = [0xf5d0b5, 0xe8b896, 0xd49a6a, 0xa86b42, 0x6f4328, 0xf2c6a5];
const HAIR_COLORS = [0x1c1714, 0x3b281e, 0x6b4423, 0xb58545, 0x8c3b23, 0x9aa0a6];
const PANTS_COLORS = [0x1f2937, 0x2c3e50, 0x374151, 0x1e293b, 0x4b5563, 0x3b2f2f];

const ROLE_PALETTES = {
  shopper: [0xad543b,0x356875,0x733e59],
  jogger: [0xced34f,0x376b8a,0x96405c],
  supporter: [0xb12932, 0xeee7d9, 0x79222d, 0x1b2b44],
  steward: [0xced43e, 0xe9a235],
  tourist: [0xb44f29, 0x586546, 0xa98149, 0x456183, 0x683747],
  student: [0x375681, 0x8c2939, 0x496a55, 0x644472, 0xb25b38, 0x357675, 0xc98d36],
  employee: [0x1e293b, 0x334155, 0x1e3a5f, 0x3f3f46, 0x475569, 0x27272a],
  parent: [0x0f766e, 0xb45309, 0x4338ca, 0xbe185d, 0x4d7c0f, 0x6d28d9],
  teacher: [0x78350f, 0x57534e, 0x365314, 0x1e3a8a, 0x7c2d12],
  couple: [0xe11d48, 0x0284c7, 0x7c3aed, 0x059669, 0xd97706, 0x2563eb]
};

function pick(arr, rng) {
  return arr[Math.floor(rng() * arr.length)];
}

/**
 * Builds an articulated procedural human character for a given role.
 * Returns { group, parts: { torso, head, leftArm, rightArm, leftLeg, rightLeg }, scale }.
 */
export function createCharacter(role = 'student', rng = Math.random, opts = {}) {
  const isChild = Boolean(opts.child);
  const scale = isChild ? 0.68 + rng() * 0.08 : 0.94 + rng() * 0.12;

  const skin = pick(SKIN_TONES, rng);
  const hair = pick(HAIR_COLORS, rng);
  const topColor = pick(ROLE_PALETTES[role] || ROLE_PALETTES.student, rng);
  const pantsColor = pick(PANTS_COLORS, rng);
  const shoeColor = rng() > 0.4 ? 0x18181b : 0xe5e7eb;

  const group = new THREE.Group();
  group.scale.setScalar(scale);
  const style = Math.floor(rng()*12);
  group.scale.x *= .90 + style * .019;
  group.scale.z *= .94 + style * .013;
  // Apartment builders position static seated figures by their existing hip
  // children. Only opt-in articulated rigs need a second joint.
  const skinned = opts.outdoor || opts.transit;
  const articulated = skinned || opts.seated;
  group.userData.palette = {skin, hair, topColor, pantsColor};


  // Pelvis / Hips
  const hipY = 0.86;

  // Legs (pivoted at hipY)
  const legGeo = cylGeo(0.068, 0.055, 0.78, 8);
  const shoeGeo = shoeMeshGeo();

  function makeLeg(xOffset) {
    const pivot = new THREE.Bone();
    pivot.position.set(xOffset, hipY, 0);
    if (!skinned) {
      const leg = new THREE.Mesh(legGeo, mat(pantsColor, 0.85));
      leg.position.y = articulated ? -.197 : -.39;
      if (articulated) leg.scale.set(1.16,.54,1.18);
      leg.castShadow = true;
      pivot.add(leg);
    }

    const shoe = new THREE.Mesh(shoeGeo, mat(shoeColor, 0.65));
    shoe.position.set(0, -0.808, 0.042);
    shoe.scale.set(.96, 1.0, 1.04);
    shoe.castShadow = true;
    pivot.add(shoe);
    if (articulated) {
      const knee = pivot.knee = new THREE.Bone();
      pivot.shoe = shoe;
      knee.position.y = -.402;
      pivot.add(knee);
      if (!skinned) {
        oval(knee,pantsColor,0,0,0,.063,.078,.068,43);
        taper(knee,pantsColor,0,-.196,0,.061,.392,.067,70);
      }
      const ankle = pivot.ankle = new THREE.Group();
      ankle.position.y = -.402;
      knee.add(ankle);
      ankle.add(shoe);
      shoe.position.set(0, -0.008, .042);
      oval(ankle,0xb6b8b2,0,-.034,.042,.056,.016,.122,23);
      if (opts.seated) {
        pivot.position.y = 0;
        pivot.rotation.x = -Math.PI/2;
        knee.rotation.x = Math.PI/2;
      }
    }
    return pivot;
  }

  const leftLeg = makeLeg(-0.105);
  const rightLeg = makeLeg(0.105);
  group.add(leftLeg, rightLeg);

  // Torso (pivoted at hipY)
  const torso = new THREE.Bone();
  torso.position.y = opts.seated ? 0 : hipY;
  oval(torso,pantsColor,0,.005,0,.178,.105,.113,55);
  taper(torso,0x303339,0,.016,0,.174,.036,.122);
  block(torso,0x57595a,0,.276,.125,.009,.491,.007,16);
  if (role === 'steward') {
    for (const y of [.14,.27]) taper(torso,0xdedbc8,0,y,0,.208,.05,.143,50);
  }
  group.add(torso);

  const width = .96+.025*(style%4);
  const long = style%3===1 && role!=='jogger' && !opts.seated;
  const fabric = role==='employee'||role==='teacher'?'twill'
    : role==='jogger'||role==='steward'?'shell':'knit';
  let hem;
  if (skinned) {
    hem = new THREE.Bone();
    hem.position.y = .225;
    torso.add(hem);
  } else {
    const chest = new THREE.Mesh(jacket, mat(topColor, 0.8));
    chest.scale.x = width;
    chest.castShadow = true;
    chest.userData.fabric = fabric;
    torso.add(chest);
    if (long) taper(torso,topColor,0,-.041,0,.199,.195,.134,42).rotation.x=Math.PI;
  }
  if (long) {
    for(const side of [-1,1])block(torso,0x363638,side*.12,.123,.093,.076,.013,.012,16).rotation.z=side*.3;
  }

  // Collar / scarf / lanyard detail
  if (role === 'employee' || role === 'teacher') {
    const lapel = new THREE.Mesh(boxGeo(0.12, 0.22, 0.215), mat(0xf8fafc, 0.6));
    lapel.position.set(0, 0.36, 0.005);
    torso.add(lapel);
  }

  // Shoulder yoke and collar conceal the articulation and catch rim light.
  const yoke=new THREE.Mesh(sphGeo(.2),mat(topColor,.82));
  yoke.scale.set(1.13,.53,.62);
  yoke.position.y=.452;
  torso.add(yoke);
  const neck=new THREE.Mesh(cylGeo(.062,.072,.15),mat(skin));
  neck.position.y=.56;
  torso.add(neck);

  // Head
  const head = new THREE.Group();
  head.position.set(0, 0.58, 0);
  torso.add(head);

  const skull = new THREE.Mesh(face, mat(skin, 0.72));
  skull.scale.x=.96+.023*(style%5);
  skull.castShadow = true;
  head.add(skull);

  // Hair / Hat
  const hairCap = new THREE.Mesh(sphGeo(0.132, 10, 8), mat(hair, 0.85));
  hairCap.position.set(0, 0.17, -0.034);
  hairCap.scale.set(.88, .75, .94);
  head.add(hairCap);
  const eyes = [];
  if (isChild) head.scale.setScalar(1.12);
  if (style%4===0) oval(head,hair,0,.202,-.116,.068,.071,.064,32);
  if (style%4===1) {
    for (let k=0;k<8;k++) {
      const a = k*Math.PI/4;
      oval(head,hair,Math.cos(a)*.075,.193+.005*(k%3),Math.sin(a)*.088-.012,.048,.054,.047,20);
    }
  }
  if (style%4===2 && !isChild) {
    oval(head,hair,0,.038,.053,.077,.053,.056,20);
  }
  if (role==='steward') {
    const visor = new THREE.Mesh(roundedPartGeo('visor', .195, .016, .135, .006), mat(0x213040, .72));
    visor.position.set(0, .162, .105);
    head.add(visor);
  }
  function feature(x,y,z,w,h,d,color,range=18) {
    const detail=new THREE.Mesh(sphGeo(.01,7,5),mat(color,.74));
    detail.userData.range=range;
    detail.position.set(x,y,z);
    detail.scale.set(w,h,d);
    head.add(detail);
    return detail;
  }
  for(const side of [-1,1]) {
    feature(side*.104,.097,-.004,1.45,2.55,1.9,skin,30);
    feature(side*.04,.113,.104,1.39,.59,.39,0xd4c7b9,10);
    eyes.push(feature(side*.04,.114,.108,.69,.62,.44,0x352926));
    feature(side*.053,.082,.088,3.8,2.1,1.6,skin,13);
    if(style%4===3) oval(head,hair,side*.091,.132,-.048,.029,.092,.073,20);
    if (role==='student' && style%3===0) {
      feature(side*.123,.108,0,2.1,4.6,4.1,0x242c38);
      feature(side*.11,.17,-.017,1.7,6.6,1.6,0x242c38).rotation.z=side*.16;
    }
    feature(side*.044,.133,.107,1.53,.39,.45,hair);
  }
  feature(0,.086,.117,1.18,1.91,1.26,skin);
  feature(0,.051,.108,2.08,.38,.54,0x894f42);
  if (hair%3===0) feature(0,.075,-.089,10.8,14.4,6.3,hair,50);

  // Arms (pivoted at shoulder)
  const armGeo = cylGeo(.06,.046,.285,9);
  const handGeo = sphGeo(0.045, 7, 6);

  function makeArm(xOffset) {
    const pivot = new THREE.Bone();
    pivot.position.set(xOffset * .91, 0.465, 0);
    const hand = new THREE.Mesh(handGeo, mat(skin, 0.72));
    const elbow = pivot.elbow = new THREE.Bone();
    elbow.position.y = -.247;
    pivot.add(elbow);
    if (!skinned) {
      const arm = new THREE.Mesh(armGeo, mat(topColor, 0.8));
      arm.position.y = -.119;
      arm.castShadow = true;
      pivot.add(arm);
      taper(elbow,topColor,0,-.114,0,.049,.245,.052,65);
      oval(elbow,topColor,0,0,0,.048,.051,.049);
    }
    taper(elbow,0x354151,0,-.217,0,.046,.044,.047);
    hand.position.y = -.262;
    hand.scale.set(.86,1.4,.93);
    elbow.add(hand);
    pivot.hand = hand;
    oval(elbow,skin,-Math.sign(xOffset)*.027,-.26,.034,.016,.035,.015,13);
    if (opts.seated) {
      pivot.rotation.x = -.35;
      elbow.rotation.x = -1;
    }
    return pivot;
  }

  const leftArm = makeArm(-0.235);
  const rightArm = makeArm(0.235);
  torso.add(leftArm, rightArm);

  if (skinned) group.garment = { torso, hem, leftLeg, rightLeg, leftArm, rightArm, fabric, width, long };
  let camera, cup, phone, umbrella, winter, purchase, model, scarfTail;
  // Role-specific props
  if (role === 'student' && !isChild) {
    // Contoured beveled backpack + zipped front pouch
    const packColor = pick([0x1e293b, 0x991b1b, 0x1d4ed8, 0x3f6212], rng);
    const pack = new THREE.Mesh(roundedPartGeo('pack', 0.26, 0.34, 0.14, 0.035), mat(packColor, 0.84));
    pack.position.set(0, 0.28, -0.16);
    pack.castShadow = true;
    torso.add(pack);
    const pocket = new THREE.Mesh(roundedPartGeo('pack-pocket', 0.20, 0.16, 0.045, 0.014), mat(packColor, 0.86));
    pocket.position.set(0, 0.20, -0.235);
    torso.add(pocket);
    for (const side of [-1,1]) {
      block(torso,0x2d3442,.117*side,.353,.096,.033,.345,.034).rotation.z=side*.12;
    }
    if (opts.model) {
      model=new THREE.Group();
      torso.add(model);
      model.position.set(0,.22,.33);
      block(model,0xcba985,0,0,0,.48,.023,.32);
      for(const side of [-1,1]){
        block(model,0xfff3dd,side*.12,.068,0,.14,.12,.19);
        for(let i=0;i<3;i++) block(model,0x586673,side*.12,.046+.027*i,.096,.105,.014,.004);
      }
      block(model,0xe4ddca,0,.103,0,.11,.029,.082);
    } else if (rng() > 0.5) {
      // Coffee cup in right hand
      cup = new THREE.Mesh(cylGeo(0.036, 0.028, 0.11, 8), mat(0xf8fafc, 0.4));
      cup.position.set(0, -.265, .053);
      rightArm.elbow.add(cup);
      taper(cup,0x423e37,0,.055,0,.039,.013,.039);
    }
  } else if (role === 'tourist') {
    camera = new THREE.Mesh(roundedPartGeo('cam', 0.17, 0.11, 0.07, 0.015), mat(0x242729, 0.48));
    camera.position.set(0, 0.28, 0.17);
    const lens = new THREE.Mesh(cylGeo(0.045, 0.045, 0.06, 12), mat(0x435768, 0.2, 0.4));
    lens.rotation.x = Math.PI / 2;
    lens.position.z = 0.05;
    camera.add(lens);
    torso.add(camera);
  } else if (role === 'employee') {
    // Contoured leather briefcase in right hand
    const bag = new THREE.Mesh(roundedPartGeo('briefcase', 0.08, 0.24, 0.32, 0.02), mat(0x27272a, 0.56));
    bag.position.set(0.02, -.39, 0.02);
    bag.castShadow = true;
    rightArm.elbow.add(bag);
  } else if (role === 'teacher') {
    // Folio book under left arm
    const book = new THREE.Mesh(roundedPartGeo('book', 0.06, 0.22, 0.18, 0.01), mat(0x7c2d12, 0.72));
    book.position.set(-0.02, -0.34, 0.06);
    leftArm.add(book);
  } else if (role==='shopper' || (role === 'parent' && !isChild && rng() > 0.5)) {
    // Beveled shopping bag
    const bag = new THREE.Mesh(roundedPartGeo('tote', 0.12, 0.26, 0.24, 0.018), mat(pick([0xd97706, 0x2563eb, 0x16a34a], rng), 0.78));
    bag.position.set(0.055, -.46, 0.02);
    const parcel=new THREE.Group();
    parcel.add(bag);
    if(role==='shopper') purchase=parcel;
    for(const z of [-.045,.045]) block(parcel,0x574639,.046,-.307,z,.01,.095,.01);
    rightArm.elbow.add(parcel);
  }

  if (opts.outdoor) {
    if (!isChild && (role==='student' || role==='couple') && !cup && !model) {
      phone = block(rightArm.elbow,0x12161a,0,-.307,.016,.067,.135,.012);
      block(phone,0x6a8393,0,0,-.51,.91,.89,.1);
    }
    if (style % 3 === 0 && !model && !isChild && role !== 'couple') {
      umbrella = new THREE.Group();
      leftArm.elbow.add(umbrella);
      umbrella.position.y = -.264;
      taper(umbrella,0x34363b,0,.355,0,.008,.87,.008,45);
      const canopy = detail(umbrella,cylGeo(.16,1,1,10),pick(ROLE_PALETTES.tourist,rng),.11,.732,0,.565,.19,.565,70);
      canopy.material = mat(canopy.material.color.getHex(),.83);
      canopy.material.side = THREE.DoubleSide;
      oval(umbrella,0x2c3638,.11,.827,0,.103,.022,.103,45);
      umbrella.visible=false;
    }
    winter = new THREE.Group();
    head.add(winter);
    oval(winter,pantsColor,0,.201,-.017,.12,.099,.128,38);
    taper(winter,pantsColor,0,.177,-.018,.135,.056,.141,36);
    winter.visible=false;
    if (role==='supporter' || style%2===0) {
      const scarf = role==='supporter'?0xcc2937:0x575e6b;
      oval(torso,scarf,0,.54,0,.155,.069,.136,48);
      scarfTail = new THREE.Group();
      torso.add(scarfTail);
      scarfTail.position.set(.082,.52,.139);
      block(scarfTail,scarf,0,-.13,0,.092,.271,.037,48);
      for (const y of [-.235,-.185,-.05]) block(scarfTail,0xebe4d9,0,y,.021,.093,.021,.009);
    }
  }
  return {
    group,
    parts: { torso, head, leftArm, rightArm, leftLeg, rightLeg, eyes, umbrella, winter, camera, cup, phone, model, purchase, hem, scarfTail },
    scale,
    isChild
  };
}

const DOG_COLORS = [0xd4a373, 0x8d5524, 0x2b2d42, 0xe5e5e5, 0xb08968];
const CAT_COLORS = [0xe07a5f, 0x2b2d42, 0x9ca3af, 0xf4a261, 0x3d405b];

/**
 * Builds an articulated procedural pet ('dog' or 'cat').
 */
export function createPet(kind = 'dog', rng = Math.random) {
  const isDog = kind === 'dog';
  const color = pick(isDog ? DOG_COLORS : CAT_COLORS, rng);
  const breed = isDog ? Math.floor(rng() * 3) : 0;
  const s = isDog ? [0.76, 0.98, 1.16][breed] + rng() * 0.14 : 0.65 + rng() * 0.15;

  const group = new THREE.Group();
  group.scale.setScalar(s);

  const bodyY = isDog ? [0.27, 0.32, 0.36][breed] : 0.22;
  const length = isDog ? [0.43, 0.46, 0.50][breed] : .34;
  const width = isDog ? [0.122, 0.118, 0.108][breed] : .086;
  const accent = pick([0xe5ded0,0x48322a,0x251e1a,0xc99b68],rng);
  const body = new THREE.Group();
  body.position.y = bodyY;
  group.add(body);
  const coat = oval(body,color,0,0,0,width,width,length*.61,120);
  coat.castShadow = true;
  coat.userData.fabric = 'fur';
  oval(body,accent,0,-.015,length*.29,width*.94,width*1.1,width,72);
  for (let i=0;i<3;i++) {
    oval(body,accent,0,width*.68,(i-1)*length*.16,width*.79,width*.38,.013+rng()*.019,26);
  }
  const head = new THREE.Group();
  head.position.set(0,width*.9,length*.53);
  body.add(head);
  oval(head,color,0,0,0,width*.92,width*.93,width,100);
  oval(head,accent,0,-width*.26,width*.82,width*.55,width*.44,width*(isDog?.83:.39),45);
  oval(head,0x241d19,0,-width*.15,width*(isDog?1.52:1.16),.021,.015,.022);
  const ears=[], eyes=[];
  const pricked = !isDog || breed === 0;
  for(const side of [-1,1]){
    eyes.push(oval(head,0x241d19,side*width*.42,width*.13,width*.86,.012,.014,.013));
    oval(head,0xeee4cc,side*width*.42,width*.17,width*.96,.004,.004,.004,12);
    const ear = pricked
      ? detail(head,cylGeo(.08,1,1,6),accent,side*(isDog?.058:.048),isDog?.084:.077,-.012,.037,.086,.038,50)
      : oval(head,accent,side*.091,.022,-.025,.032,.086,.057,50);
    ear.rotation.z=-side*.23;
    ears.push(ear);
  }
  const collar = taper(body,isDog?0xa7252a:0x235281,0,width*.45,length*.42,width,.036,width,47);
  collar.rotation.x=.85;
  const tail = new THREE.Group();
  tail.position.set(0,width*.45,-length*.48);
  body.add(tail);
  const links=[];
  let pivot=tail;
  for(let i=0;i<4;i++){
    const link=new THREE.Group();
    if(i)link.position.y=.075;
    pivot.add(link);
    const r=.024-.002*i;
    taper(link,i===3?accent:color,0,.037,0,r,.088,r,55);
    links.push(link);
    pivot=link;
  }
  const legs=[];
  for (const z of [1,-1]) for(const side of [-1,1]){
    const hip=new THREE.Group();
    hip.position.set(side*width*.55,bodyY-.04,z*length*.34);
    const h=hip.position.y-.024;
    taper(hip,color,0,-h/2,0,.026,h,.03,85);
    oval(hip,color,0,-.012,0,width*.49,width*.79,width*.66,65);
    oval(hip,accent,0,-h,.016,.029,.024,.044,43);
    group.add(hip);
    legs.push(hip);
  }
  return {group,parts:{body,head,tail,legs,ears,eyes,links,collar},kind,bodyY};
}
