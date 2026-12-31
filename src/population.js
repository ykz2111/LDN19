import { stops as riverStops, walks as riverWalks, floor as riverFloor, onBankPath, riverRoadAt } from './thamesPlan.js';
import { origin, walkable, gates, mallLoops, riderLoop, riderFloor, mallFloor, beltSpeed } from './wharfPlan.js';
import { eastBank, westBank, york, gardenRing } from './regentsPlan.js';
import * as THREE from 'three';
import { createCharacter, createPet } from './characters.js';
import { createStaffCharacter, createWheelchairUser } from './staffCharacters.js';
import { animatePerson, animatePet, leashes } from './crowdMotion.js';
import { crowdBatches, distantCrowd, mallContacts } from './crowdBatches.js';
import { groundAt } from './coords.js';
import { WallIndex } from './physics.js';

function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const RIVER_LANDMARKS = new Set(['river-county','river-eye','river-clock','river-tate','river-globe','river-tower','river-fort']);
const RIVER_MARKETS = new Set(['river-books','river-borough','river-hays','river-hall']);

// Waypoint loops & hangout zones across Wembley Park & Baker Street / Marylebone:
// (x, s) in local world coordinates where Three.js world z = -s and groundAt(x, s) gives exact elevation.
const ZONES = {
  tube: {
    center: [0, 12],
    loops: [
      [[-8, 0], [8, 0], [10, 22], [-10, 22]],
      [[-5, 20], [5, 20], [5, 65], [-5, 65]]
    ]
  },
  olympicWay: {
    center: [0, 250],
    loops: [
      [[-11, 70], [-11, 380], [11, 380], [11, 70]],
      [[-6, 120], [-6, 480], [6, 480], [6, 120]],
      [[-14, 210], [14, 210], [14, 340], [-14, 340]]
    ]
  },
  cafesAndMarkets: {
    center: [0, 310],
    spots: [
      [14, 266], [17, 272], [12, 274], // BOXPARK Wembley
      [-14, 352], [-17, 358], [-12, 360], // Wembley Park Market
      [-21, 165], [-23, 180] // Novotel / Butlers
    ]
  },
  // Stadium Retail Park (Wembley Park Drive): shop frontages, car park aisles
  // and the east strip running back to Olympic Way.
  retailPark: {
    center: [58, 152],
    loops: [
      [[20, 163.6], [100, 163.6], [100, 164.4], [20, 164.4]],   // shop front footway
      [[19.4, 168], [19.4, 218], [20.6, 218], [20.6, 168]],     // east strip by Olympic Way
      [[24, 134.6], [96, 134.6], [96, 133.8], [24, 133.8]]      // car park aisle
    ],
    spots: [
      [95.8, 163.4], [74.4, 165.8], [38.9, 163.4],              // Lidl, JD Sports, Currys
      [117.5, 124.8], [60.5, 163.2]                             // McDonald's, footway
    ]
  },
  studentAccom: {
    center: [-38, 220],
    loops: [
      [[-46, 175], [-30, 175], [-30, 245], [-46, 245]],
      [[32, 190], [48, 190], [48, 260], [32, 260]]
    ],
    spots: [
      [-38, 195], [-34, 215], [38, 220], [42, 235]
    ]
  },
  uniAndStadium: {
    center: [0, 620],
    loops: [
      [[-5.5, 570], [5.5, 570], [5.5, 638], [-5.5, 638]],
      [[-45, 627], [45, 627], [45, 645], [-45, 645]]
    ],
    spots: [
      [-12, 625], [14, 622], [0, 638], [55, 604] // Concourse & Spanish Steps
    ]
  },
  arenaAndLdo: {
    center: [260, 600],
    loops: [
      [[205, 545], [245, 545], [245, 585], [205, 585]], // Arena Square
      [[345, 645], [385, 645], [385, 680], [345, 680]]  // London Designer Outlet
    ]
  },
  bakerAndWestminster: {
    center: [0, 2568],
    loops: [
      [[-74, 2549], [66, 2549], [66, 2546], [-74, 2546]], // North pavement (Station / Chiltern Ct / Tussauds)
      [[-64, 2589], [22, 2589], [22, 2586], [-64, 2586]], // South pavement (35 Marylebone Rd)
      [[-24, 2549], [-24, 2589], [18, 2589], [18, 2549]]  // Pedestrian crossings & Marylebone pavements
    ],
    spots: [
      [14, 2545], [22, 2545], [-28, 2591], [-20, 2591]
    ]
  }
};

export class WorldPopulation {
  constructor(root, walls = []) {
    this.near = [];
    this.setQuality({});
    this.setWinter(false);
    this.obstacles = walls instanceof WallIndex ? walls : new WallIndex(walls);
    this.root = root;
    this.group = new THREE.Group();
    this.group.name = 'WorldPopulation';
    this.root.add(this.group);

    this.agents = [];
    this.pets = [];
    this.rng = mulberry32(20191105);

    this.rigPools = new Map();
    this.cells = new Map();
    this.frustum = new THREE.Frustum();
    this.viewProjection = new THREE.Matrix4();
    this.bounds = new THREE.Sphere(new THREE.Vector3(),2.5);
    this.queue = [];
    this._populate();
    this._buildPools();
    for (const a of this.agents) {
      a.seed=a.phase;
      a.stride=a.mode==='idle'?0:1;
      a.jog=0;
      if(a.leader) a.leader.partner=a;
      const safeX=a.x,safeS=a.s;
      this._clearWalls(a,.2);
      if(a.river&&!this._riverSafe(a.x,a.s,a.riverPath)){a.x=safeX;a.s=safeS;}
      this._syncAgent(a);
      a.initial={x:a.x,s:a.s,yaw:a.yaw,phase:a.phase,targetIdx:a.targetIdx,stride:a.stride};
    }
    for (const p of this.pets) {
      p.seed=p.phase;
      p.gait=0;
      p.homeX=p.x;
      p.homeS=p.s;
      p.initial={x:p.x,s:p.s,yaw:p.yaw,phase:p.phase};
    }
    this.pose = crowdBatches(this.group);
    this.mallContacts=mallContacts(this.group,this.agents);
    this.distant = distantCrowd(this.group,this.agents.length);
    this.leads = leashes(this.group,this.pets.filter(p=>p.owner).length);
    this.setMatchDay(false);
  }

  setMatchDay(enabled) {
    if (this.matchDay !== !!enabled) this.matchTime=0;
    this.matchDay=!!enabled;
    for(const a of this.agents) if(a.event) a.char.group.visible=this.matchDay;
  }

  setQuality({mobile=false,level=0,maxActors=mobile?16:40,detail=mobile?.78:1}) {
    this.maxActors=maxActors;
    this.detail=detail;
    this.radius=level>=4?133:mobile?185:260;
  }

  setWinter(enabled){ this.winter=!!enabled; }

  /// Visible agents on the player's floor, nearest first. y is mouth height.
  nearbyVoices(x, s, radius = 12, floor = null) {
    const found = [];
    for (const a of this.agents) {
      if (!a.char?.group.visible || !Number.isFinite(a.y)) continue;
      if (floor != null && Math.abs(a.y - floor) > 2.4) continue;
      const d2 = (a.x - x) ** 2 + (a.s - s) ** 2;
      if (d2 <= radius * radius) found.push({ x: a.x, y: a.y + 1.55, s: a.s, distance: Math.sqrt(d2) });
    }
    found.sort((a, b) => a.distance - b.distance);
    return found;
  }

  _syncAgent(a) {
    const y = a.groundAt ? a.groundAt(a.x, a.s) : (a.floorY ?? groundAt(a.x, a.s));
    a.y = y;
    a.char.group.position.set(a.x, y, -a.s);
    a.char.group.rotation.y = a.yaw;
  }

  reset() {
    this._simTime=this.matchTime=0;
    this.queue.length=0;
    for(const a of this.agents){
      Object.assign(a,a.initial,{bb:null,jog:0,activity:null,until:0,purchased:false});
      const safeX=a.x,safeS=a.s;
      this._clearWalls(a,.2);
      if(a.river&&!this._riverSafe(a.x,a.s,a.riverPath)){a.x=safeX;a.s=safeS;}
      this._syncAgent(a);
      a.char.group.userData.lod=undefined;
    }
    for(const p of this.pets){
      Object.assign(p,p.initial,{gait:0});
      p.pet.group.position.set(p.x,groundAt(p.x,p.s),-p.s);
      p.pet.group.rotation.y=p.yaw;
    }
    this.update(0);
  }

  dispose() {
    this.group.removeFromParent();
    for(const m of this.group.children) {
      if(m.userData.ownsGeometry)m.geometry.dispose();
      m.material.dispose();
      m.dispose?.();
    }
    this.group.clear();
  }

  _clearWalls(a,padding) {
    const rects=this.obstacles.near(a.x,a.s);
    if(!rects)return;
    for(const [x0,x1,s0,s1] of rects) {
      const xL=a.x-x0+padding, xR=x1+padding-a.x;
      const sL=a.s-s0+padding, sR=s1+padding-a.s;
      const overlap=Math.min(xL,xR,sL,sR);
      if(overlap<=0)continue;
      if(overlap===xL)a.x=x0-padding;
      else if(overlap===xR)a.x=x1+padding;
      else if(overlap===sL)a.s=s0-padding;
      else a.s=s1+padding;
    }
  }

  // Logical walkers retain scale, palette and world transform across LOD
  // changes. Only nearby walkers borrow an articulated copy of their style.
  _character(role,opts={}) {
    const key=role+(opts.child?'Child':opts.model?'Model':'');
    let pool=this.rigPools.get(key);
    if(!pool) this.rigPools.set(key,pool={styles:[],count:0});
    const index=pool.count++%8;
    if(!pool.styles[index]){
      const seed=Math.floor(this.rng()*4294967296);
      const make=()=>createCharacter(role,mulberry32(seed),{...opts,outdoor:true});
      pool.styles.push({make,slots:[make()],users:0});
    }
    const style=pool.styles[index], first=style.slots[0];
    style.users++;
    const group=new THREE.Group();
    group.scale.copy(first.group.scale);
    group.userData.palette=first.group.userData.palette;
    return {style,group,scale:first.scale,isChild:first.isChild};
  }

  _buildPools(){
    for(const pool of this.rigPools.values()) for(const style of pool.styles){
      const capacity=Math.min(style.users, pool.count>=40?4:2);
      while(style.slots.length<capacity)style.slots.push(style.make());
      for(const rig of style.slots) this.group.add(rig.group);
    }
  }

  _riverSafe(x,s,path) {
    return riverFloor(x,s)!==null && onBankPath(x,s,path,2.8) &&
      !riverRoadAt(x,s,.75) && !this.obstacles.blocks(x,s,.2,.2);
  }

  _riverSpawn(loop,startIdx,targetIdx) {
    const a=loop[startIdx],b=loop[targetIdx];
    const dx=b[0]-a[0],ds=b[1]-a[1],length=Math.hypot(dx,ds);
    if(length<.001)return null;
    const nx=-ds/length,ns=dx/length;
    const candidate=(t,offset)=>{
      const x=THREE.MathUtils.lerp(a[0],b[0],t)+nx*offset;
      const s=THREE.MathUtils.lerp(a[1],b[1],t)+ns*offset;
      return this._riverSafe(x,s,loop)?{x,s,yaw:Math.atan2(dx,-ds)}:null;
    };
    for(let i=0;i<24;i++){
      const found=candidate(.08+this.rng()*.84,(this.rng()-.5)*.8);
      if(found)return found;
    }
    for(let i=1;i<20;i++)for(const offset of [0,-.45,.45]){
      const found=candidate(i/20,offset);
      if(found)return found;
    }
    return null;
  }

  _riverContext(points) {
    let nearest=null,distance=Infinity;
    for(const stop of riverStops)for(const [x,s] of [points[0],points.at(-1)]){
      const d=Math.hypot(stop.x-x,stop.s-s);
      if(d<distance){nearest=stop;distance=d;}
    }
    const riverStop=distance<2.5?nearest:null;
    return {
      river:true,
      riverStop,
      riverZone:RIVER_LANDMARKS.has(riverStop?.id)?'landmark':RIVER_MARKETS.has(riverStop?.id)?'market':'quiet'
    };
  }

  _spawnWalker(role, loop, speed, opts = {}) {
    const rng = this.rng;
    const {river=false,riverZone='quiet',riverKind=null,riverStop=null,...characterOpts}=opts;
    const startIdx = Math.floor(rng() * loop.length);
    const nextIdx = (startIdx + 1) % loop.length;
    const riverPosition=river?this._riverSpawn(loop,startIdx,nextIdx):null;
    if(river&&!riverPosition)return null;
    const char = this._character(role,characterOpts);
    const t = rng();
    const x = riverPosition?.x ?? THREE.MathUtils.lerp(loop[startIdx][0], loop[nextIdx][0], t) + (rng() - 0.5) * 1.4;
    const s = riverPosition?.s ?? THREE.MathUtils.lerp(loop[startIdx][1], loop[nextIdx][1], t) + (rng() - 0.5) * 1.4;
    const yaw = riverPosition?.yaw ?? Math.atan2(loop[nextIdx][0] - x, -(loop[nextIdx][1] - s));

    char.group.position.set(x, groundAt(x, s), -s);
    char.group.rotation.y = yaw;


    const agent = {
      char,
      role,
      mode: 'walk',
      loop,
      targetIdx: nextIdx,
      x,
      s,
      yaw,
      speed: speed * (0.88 + rng() * 0.24),
      phase: rng() * Math.PI * 2,
      idleTimer: 0,
      river:!!river,
      riverPath:river?loop:null,
      riverZone,
      riverKind,
      riverStop,
      grip: new THREE.Vector3()
    };
    this.agents.push(agent);
    return agent;
  }

  _spawnIdle(role, spot, yaw = null, opts = {}) {
    const rng = this.rng;
    const char = this._character(role,opts);
    const x = spot[0] + (rng() - 0.5) * 2.2;
    const s = spot[1] + (rng() - 0.5) * 2.2;
    const facing = yaw ?? rng() * Math.PI * 2;

    char.group.position.set(x, groundAt(x, s), -s);
    char.group.rotation.y = facing;


    const agent = {
      char,
      role,
      mode: 'idle',
      x,
      s,
      yaw: facing,
      speed: 0,
      phase: rng() * Math.PI * 2,
      idleTimer: rng() * 10
    };
    this.agents.push(agent);
    return agent;
  }

  _spawnCouple(loop, speed) {
    const a = this._spawnWalker('couple', loop, speed);
    const b = this._character('couple');
    const cos = Math.cos(a.yaw);
    const sin = Math.sin(a.yaw);
    const px = a.x - cos * 0.65 - sin * 0.05;
    const ps = a.s - sin * 0.65 + cos * 0.05;
    b.group.position.set(px, groundAt(px, ps), -ps);
    b.group.rotation.y = a.yaw;

    // Partner walks 0.65m to the right of `a`
    const partner = {
      char: b,
      role: 'couple',
      mode: 'follow',
      leader: a,
      offsetRight: 0.65,
      offsetBack: 0.05,
      x: px,
      s: ps,
      yaw: a.yaw,
      speed: a.speed,
      phase: a.phase + 0.4
    };
    this.agents.push(partner);
  }

  _spawnParentWithChild(loop, speed, riverOpts = null) {
    const parent = this._spawnWalker('parent', loop, speed, riverOpts ?? {});
    if(!parent)return null;
    const childChar = this._character('parent',{child:true});
    const cos = Math.cos(parent.yaw);
    const sin = Math.sin(parent.yaw);
    let cx = parent.x - cos * (-0.58) - sin * 0.12;
    let cs = parent.s - sin * (-0.58) + cos * 0.12;
    if(parent.river && !this._riverSafe(cx,cs,parent.riverPath)){cx=parent.x;cs=parent.s;}
    childChar.group.position.set(cx, groundAt(cx, cs), -cs);
    childChar.group.rotation.y = parent.yaw;

    const child = {
      char: childChar,
      role: 'child',
      mode: 'follow',
      leader: parent,
      offsetRight: -0.58,
      offsetBack: 0.12,
      x: cx,
      s: cs,
      yaw: parent.yaw,
      speed: parent.speed,
      phase: parent.phase + 1.1,
      river:parent.river,
      riverPath:parent.riverPath,
      riverZone:parent.riverZone,
      riverKind:parent.riverKind,
      riverStop:parent.riverStop
    };
    this.agents.push(child);
    return parent;
  }

  _spawnPet(kind, owner = null, spot = null) {
    const pet = createPet(kind, this.rng);
    let x = owner ? owner.x + 0.6 : spot[0] + (this.rng() - 0.5) * 2.5;
    let s = owner ? owner.s + 0.3 : spot[1] + (this.rng() - 0.5) * 2.5;
    const yaw = owner ? owner.yaw : this.rng() * Math.PI * 2;
    if(owner?.river && !this._riverSafe(x,s,owner.riverPath)){x=owner.x;s=owner.s;}
    pet.group.position.set(x, groundAt(x, s), -s);
    pet.group.rotation.y = yaw;
    this.group.add(pet.group);

    this.pets.push({
      pet,
      owner,
      x,
      s,
      yaw,
      phase: this.rng() * Math.PI * 2,
      river:!!owner?.river,
      riverPath:owner?.riverPath??null
    });
  }

  _populate() {
    // 1. Tube & Station commuters (employees & students)
    for (let i = 0; i < 10; i++) {
      this._spawnWalker('employee', ZONES.tube.loops[i % 2], 1.45);
    }
    for (let i = 0; i < 6; i++) {
      this._spawnWalker('student', ZONES.tube.loops[1], 1.3);
    }

    // 2. Olympic Way (buzzing mix: students, employees, couples, parents, dog walkers)
    for (let i = 0; i < 16; i++) {
      this._spawnWalker('student', ZONES.olympicWay.loops[i % 3], 1.25);
    }
    for (let i = 0; i < 10; i++) {
      this._spawnWalker('employee', ZONES.olympicWay.loops[i % 3], 1.4);
    }
    for (let i = 0; i < 5; i++) {
      this._spawnCouple(ZONES.olympicWay.loops[i % 2], 1.05);
    }
    for (let i = 0; i < 4; i++) {
      this._spawnParentWithChild(ZONES.olympicWay.loops[i % 2], 1.0);
    }
    for (let i = 0; i < 4; i++) {
      const owner = this._spawnWalker('student', ZONES.olympicWay.loops[0], 1.15);
      this._spawnPet('dog', owner);
    }

    // 3. Student Accommodation (Scape & residences)
    for (let i = 0; i < 10; i++) {
      this._spawnWalker('student', ZONES.studentAccom.loops[i % 2], 1.2);
    }
    for (const spot of ZONES.studentAccom.spots) {
      this._chat(spot,'student','student');
    }
    this._spawnPet('cat', null, ZONES.studentAccom.spots[0]);
    this._spawnPet('cat', null, ZONES.studentAccom.spots[2]);

    // 4. Cafes & Markets (BOXPARK, Wembley Park Market, Novotel/Butlers)
    for (const spot of ZONES.cafesAndMarkets.spots) {
      this._chat(spot,'student',this.rng() > .5 ? 'employee' : 'teacher');
    }
    this._spawnPet('cat', null, ZONES.cafesAndMarkets.spots[1]);
    this._spawnPet('dog', null, ZONES.cafesAndMarkets.spots[3]);

    // 4b. Stadium Retail Park (Lidl, McDonald's, JD Sports, car park)
    for (let i = 0; i < 4; i++) {
      this._spawnWalker('employee', ZONES.retailPark.loops[i % 3], 1.32);
    }
    for (let i = 0; i < 3; i++) {
      this._spawnCouple(ZONES.retailPark.loops[i % 2], 1.04);
    }
    this._spawnParentWithChild(ZONES.retailPark.loops[0], 1.0);
    for (const [i, spot] of ZONES.retailPark.spots.entries()) {
      this._spawnIdle(['student', 'parent', 'employee', 'tourist', 'student'][i % 5], spot);
    }

    // 5. Uni & Stadium Concourse (students, teachers, couples)
    for (let i = 0; i < 10; i++) {
      this._spawnWalker('student', ZONES.uniAndStadium.loops[i % 2], 1.22);
    }
    for (let i = 0; i < 6; i++) {
      this._spawnWalker('teacher', ZONES.uniAndStadium.loops[i % 2], 1.12);
    }
    for (const spot of ZONES.uniAndStadium.spots) {
      this._chat(spot,'teacher','student');
    }
    this._spawnCouple(ZONES.uniAndStadium.loops[1], 1.0);

    // 6. Arena Square & London Designer Outlet (families, couples, shoppers, dogs)
    for (let i = 0; i < 4; i++) {
      this._spawnParentWithChild(ZONES.arenaAndLdo.loops[i % 2], 1.02);
    }
    for (let i = 0; i < 4; i++) {
      this._spawnCouple(ZONES.arenaAndLdo.loops[i % 2], 1.05);
    }
    for (let i = 0; i < 6; i++) {
      this._spawnWalker('employee', ZONES.arenaAndLdo.loops[i % 2], 1.3);
    }
    const arenaDogOwner = this._spawnWalker('parent', ZONES.arenaAndLdo.loops[0], 1.1);
    this._spawnPet('dog', arenaDogOwner);

    // 7. Baker Street, Marylebone Road & University of Westminster
    for (let i = 0; i < 6; i++) {
      this._spawnWalker('employee', ZONES.bakerAndWestminster.loops[i % 3], 1.38);
    }
    for (let i = 0; i < 6; i++) {
      this._spawnWalker('student', ZONES.bakerAndWestminster.loops[(i + 1) % 3], 1.24);
    }
    for (const loop of [
      [[10,2548],[-86,2548],[-86,2546.5],[10,2546.5]],
      [[74,2548],[74,2465],[94,2465],[94,2548]],
      [[94,2465],[94,2380],[74,2380],[74,2465]]
    ]) {
      for (let i = 0; i < 4; i++) this._spawnWalker('tourist', loop, 1.08);
    }
    for (const spot of [[96,2391],[96,2395],[-65,2544],[-69,2544],[10,2545]]) {
      this._spawnIdle('tourist', spot);
    }
    for (const spot of ZONES.bakerAndWestminster.spots) {
      this._chat(spot,'student','employee');
    }

    for (const loop of [[...eastBank,...york.slice(1),...westBank.slice(0,-1).reverse()],gardenRing.slice(0,-1)]) {
      for (let i=0;i<8;i++) this._spawnWalker('tourist',loop,1.08+i*.055);
    }
    // Camera yaw looks along -Z at zero. Character forward is +Z.
    for(const {x,s,yaw} of riverStops){
      for(const side of [-1,1]){
        const spot=[x+side*2.35*Math.cos(yaw),s-side*2.35*Math.sin(yaw)];
        if(riverFloor(...spot)!==null)this._spawnIdle('tourist',spot,Math.PI-yaw);
      }
    }
    // Walk only the authored bank centerlines; bridges and street approaches
    // are separate routes and are never used as crowd shortcuts.
    for(const {points} of riverWalks.slice(0,2)){
      for(let i=1;i<points.length;i++){
        const segment=[points[i-1],points[i]];
        const context=this._riverContext(segment);
        if(context.riverZone==='landmark'&&(i%2===0||context.riverStop?.id==='river-eye')){
          this._spawnParentWithChild(segment,.94,{...context,riverKind:'family'});
        }else if(context.riverZone==='quiet'&&i%4===0){
          const owner=this._spawnWalker('parent',segment,.96,{...context,riverKind:'dog-walker'});
          if(owner)this._spawnPet('dog',owner);
        }else{
          const jogger=context.riverZone==='quiet'&&i%5===0;
          const role=jogger?'jogger':'tourist';
          this._spawnWalker(role,segment,jogger?2.4:1.06,{...context,riverKind:jogger?'jogger':'sightseer'});
        }
      }
    }
    // Shop-window observers at LDO & Olympic Way, plus landmark photographers
    for (const [role, spot, yaw] of [
      ['parent', [356, 665.8], Math.PI],
      ['couple', [375, 665.8], Math.PI],
      ['student', [-21.6, 206], -Math.PI / 2],
      ['tourist', [4.2, 624.5], Math.PI],
      ['tourist', [15.5, 2547.5], Math.PI]
    ]) {
      const obs = this._spawnIdle(role, spot, yaw);
      obs.x = spot[0]; obs.s = spot[1];
      this._syncAgent(obs);
    }

    for(let i=0;i<6;i++) {
      this._spawnWalker('jogger',gardenRing.slice(0,-1),2.55);
      this._spawnWalker('student',ZONES.bakerAndWestminster.loops[i%2],1.12,{model:true});
      const shopper=this._spawnWalker('shopper',[[359,666],[365,662],[365,666],[370,663],[359,662]],1.03);
      // Start on approach so nobody can arrive at checkout without joining.
      shopper.x=357+i*1.6;
      shopper.s=661;
      shopper.targetIdx=0;
    }
    for(const [x,z] of [[-78,61],[122,66],[-135,77],[35,66]]){
      this._chat([x,origin+z],'tourist','parent');
    }
    // Top landings to office entrances, keeping clear of escalator wells.
    for(const [gate,tower,door] of [[0,0,21],[-70,-76,17]]){
      const lane=gate-10;
      const route=[[gate,origin+73],[lane,origin+73],[lane,origin+38],
        [tower,origin+38],[tower,origin+door],[tower,origin+38],
        [lane,origin+38],[lane,origin+73]];
      for(let i=0;i<7;i++) this._spawnWalker('employee',route,1.52).office=true;
    }

    for(let i=0;i<7;i++) this._spawnWalker('employee',[
      [100,origin-17],[110,origin-17],[110,origin+38],[61,origin+38],
      [61,origin+29],[61,origin+38],[110,origin+38],[110,origin-17]
    ],1.52).office=true;
    // Match visitors share the permanent batches. Changing mode never
    // rebuilds a rig, re-seeds the crowd, or resets everyday route progress.
    for(const spot of [[-5,651],[5,651],[-11,629],[11,629]]) {
      this._spawnIdle('steward',spot,0);
    }
    for(const spot of [[-6,500],[6,523],[-8,565]]) this._spawnIdle('tourist',spot,Math.PI);
    for(let i=0;i<60;i++){
      const side=i%2?1:-1;
      const x=side*(3.25+this.rng()*5.6);
      const start=i<16?2:i<39?78:514;
      const end=i<16?76:i<39?512:642;
      const route=[[x,start],[x,end],[x+side*2,end],[x+side*2,start]];
      const a=this._spawnWalker('supporter',route,1.24);
      a.x=x;
      a.s=start+(end-start)*this.rng();
      a.yaw=Math.PI;
      a.targetIdx=1;
      a.event=true;
      this._syncAgent(a);
    }
    // Even headways keep the two narrow belt lanes clear of overtaking.
    const addLoop=(loop,count,surface,riderGate=null)=>{
      for(let i=0;i<count;i++){
        const role=['employee','student','tourist','parent','couple'][i%5];
        const horizontal=loop[0][1]===loop[1][1];
        const offset=.78*this.rng()-.25;
        const path=riderGate?loop:loop.map(([x,s],k)=>{
          const delta=k<2?-offset:offset;
          return horizontal?[x,s+delta]:[x+delta,s];
        });
        const a=this._spawnWalker(role,path,1.12);
        const leg=i%2?2:0, t=(Math.floor(i/2)+(riderGate?.5:.2+.6*this.rng()))/(count/2);
        a.mode='mall';
        // Riders keep the escalator gate origin so foot IK can find the moving treads.
        a.rider=riderGate ? [riderGate[0],riderGate[1]] : false;
        a.groundAt=surface;
        a.targetIdx=leg+1;
        a.x=THREE.MathUtils.lerp(path[leg][0],path[leg+1][0],t);
        a.s=THREE.MathUtils.lerp(path[leg][1],path[leg+1][1],t);
        a.yaw=Math.atan2(path[leg+1][0]-a.x,a.s-path[leg+1][1]);
        if(riderGate){a.speed=1.12;a.grip=new THREE.Vector3();}
      }
    };
    for(const loop of mallLoops) addLoop(loop,Math.ceil(Math.hypot(
      loop[1][0]-loop[0][0],loop[1][1]-loop[0][1])/16)*2,mallFloor);
    for(const gate of gates) addLoop(riderLoop(gate),4,riderFloor(gate),gate);

    // High-detail TfL station staff and wheelchair commuters along station approaches & plazas
    this.featuredActors = [];
    const addFeatured = group => {
      group.traverse(part => {if(part.isMesh)part.userData.range=100;});
      this.featuredActors.push(group);
      this.group.add(group);
    };
    for (const [sx, ss, yaw] of [[-6.8, 16.5, 0.25], [6.8, 16.5, -0.25], [6.2, 2544.5, Math.PI], [13.5, origin + 58, -0.6]]) {
      const { group, scale } = createStaffCharacter(this.rng);
      group.position.set(sx, groundAt(sx, ss), -ss);
      group.rotation.y = yaw;
      group.scale.multiplyScalar(scale);
      addFeatured(group);
    }
    for (const [wx, ws, yaw] of [[-8.2, 124, Math.PI], [-16, origin + 44, Math.PI * 0.45]]) {
      const { group, scale } = createWheelchairUser(this.rng);
      group.position.set(wx, groundAt(wx, ws), -ws);
      group.rotation.y = yaw;
      group.scale.multiplyScalar(scale);
      addFeatured(group);
    }
  }

  _chat(spot,one,two) {
    const a=this._spawnIdle(one,spot,Math.PI/2);
    const b=this._spawnIdle(two,spot,-Math.PI/2);
    a.x=spot[0]-.58;
    b.x=spot[0]+.58;
    a.s=b.s=spot[1];
    this._syncAgent(a);
    this._syncAgent(b);
    a.partner=b;
    b.partner=a;
  }

  _selectActors(camera,view) {
    if(view){
      view.updateMatrixWorld();
      this.frustum.setFromProjectionMatrix(this.viewProjection.multiplyMatrices(view.projectionMatrix,view.matrixWorldInverse));
    }
    this.near.length=0;
    this.cells.clear();
    for(const pool of this.rigPools.values()) for(const style of pool.styles){
      style.used=0;
      for(const rig of style.slots)rig.group.visible=false;
    }
    for(const a of this.agents){
      const g=a.char.group;
      if (!a.leader && camera) {
        // Fast Manhattan district-band reject skips hypot/grid/frustum for off-district crowds.
        if (Math.abs(a.x - camera.x) > this.radius || Math.abs(a.s + camera.z) > this.radius) {
          g.visible = false;
          continue;
        }
      }
      const d=camera?Math.hypot(a.x-camera.x,a.s+camera.z):0;
      const floorVisible = a.rider || (a.mode==='mall' ? this.viewerY < -.5 : this.viewerY > -4.8);
      g.visible=floorVisible && (!a.event||this.matchDay)&&(a.leader?a.leader.char.group.visible:d<this.radius);
      if(!g.visible)continue;
      const cell=Math.floor(a.x/2)+8192*Math.floor(a.s/2);
      a.nextInCell=this.cells.get(cell);
      this.cells.set(cell,a);
      g.userData.culled=false;
      if(view && d>18){
        this.bounds.center.copy(g.position);
        this.bounds.center.y+=1;
        if(!this.frustum.intersectsSphere(this.bounds)){
          g.userData.culled=true;
          g.userData.lod=3;
          continue;
        }
      }
      // Approximate projected height for a fixed vertical field of view.
      // Keep actors close to a threshold in their previous detail tier.
      const last=g.userData.lod;
      a.distance=d/(this.detail*a.char.scale);
      a.rank=a.distance*(last<=1?.91:1);
      g.userData.lod=a.distance<(last===3?103:116)?2:3;
      if(a.rank<42)this.near.push(a);
    }
    this.near.sort((a,b)=>a.rank-b.rank);
    let count=0;
    for(const a of this.near){
      if(count>=this.maxActors)break;
      const style=a.char.style;
      if(style.used===style.slots.length)continue;
      const slot=style.slots[style.used++];
      a.char.parts=slot.parts;
      a.rig=slot.group;
      a.rig.visible=true;
      count++;
      a.char.group.userData.lod=a.distance<16?0:1;
    }
  }

  _perceive(a, now, playerPos, rainFactor) {
    if (!a.bb) {
      a.bb = {
        nextSense: 0,
        avoidX: 0,
        avoidS: 0,
        playerDist: Infinity,
        rainFactor: 0,
        state: a.mode,
        stateSince: now,
        lastProgressT: now,
        lastDist: Infinity,
      };
    }
    const bb = a.bb;
    bb.rainFactor = rainFactor;
    if (now < bb.nextSense) return bb;
    // Sense at ~8 Hz with per-agent phase stagger to avoid frame spikes.
    bb.nextSense = now + 0.11 + (a.phase % 0.04);

    let ax = 0;
    let as = 0;
    let playerDist = Infinity;
    if (playerPos) {
      const dx = a.x - playerPos.x;
      const ds = a.s - (-playerPos.z);
      const d2 = dx * dx + ds * ds;
      playerDist = Math.sqrt(d2);
      if (playerDist > 0.001 && playerDist < 2.6) {
        const w = (2.6 - playerDist) / 2.6;
        ax += (dx / playerDist) * w * 2.4;
        as += (ds / playerDist) * w * 2.4;
      }
    }
    bb.playerDist = playerDist;

    // Local crowd separation against visible walking/idle neighbours.
    const cell=Math.floor(a.x/2)+8192*Math.floor(a.s/2);
    for(let z=-8192;z<=8192;z+=8192) for(let x=-1;x<=1;x++)
    for(let other=this.cells.get(cell+z+x);other;other=other.nextInCell) {
      if (other === a || other===a.partner) continue;
      if (other.leader === a || a.leader === other) continue;
      const dx = a.x - other.x;
      const ds = a.s - other.s;
      const d2 = dx * dx + ds * ds;
      if (d2 > 0.0001 && d2 < 1.35 * 1.35) {
        const d = Math.sqrt(d2);
        const w = (1.35 - d) / 1.35;
        ax += (dx / d) * w * 1.5;
        as += (ds / d) * w * 1.5;
      }
    }
    // Check the swept lane before stepping off the kerb.
    bb.crossing=false;
    for(const car of this.cars) {
      if(Math.abs(a.s-car.s)>3.4 || Math.abs(a.x-car.x)>14)continue;
      const approach=(a.x-car.x)*Math.sin(car.yaw);
      if(approach < -2 || approach > Math.abs(car.speed)*1.3+2.7)continue;
      const ds=a.s-car.s;
      if (Math.abs(ds)>1.65 && (a.loop[a.targetIdx][1]-car.s)*ds<0) bb.crossing=true;
      else if(Math.abs(ds)<1.65) as+=Math.sign(ds||1)*1.35;
    }
    bb.avoidX = ax;
    bb.avoidS = as;
    return bb;
  }

  _decide(a, bb, now) {
    if (a.mode !== 'walk') return a.mode;
    const minDwell = 0.45;
    if (now - bb.stateSince < minDwell) return bb.state;
    let next = 'walk';
    if (bb.crossing) next='wait';
    else if (bb.playerDist < 1.05) next = 'yield';
    else if (bb.rainFactor > 0.35) next = 'hurry';
    if (next !== bb.state) {
      bb.state = next;
      bb.stateSince = now;
    }
    return bb.state;
  }

  update(dt, cameraPos = null, rainFactor = 0, cars = [], view = null, viewerY = 0, beltTime = null) {
    this.viewerY=viewerY;
    this.cars=cars;
    const stepDt = Math.min(dt, 0.05);
    this._simTime = (this._simTime || 0) + stepDt;
    const now = this._simTime;

    if(this.matchDay)this.matchTime+=stepDt;
    this._selectActors(cameraPos,view);
    for (const a of this.agents) {
      if(!a.char.group.visible)continue;
      const oldX=a.x, oldS=a.s;
      const riding=a.rider && beltSpeed(a.x,a.s)!==0;
      if(a.mode==='mall'){
        const [x,s]=a.loop[a.targetIdx];
        const dx=x-a.x, ds=s-a.s, distance=Math.hypot(dx,ds);
        const travel=Math.min(distance,(riding?Math.abs(beltSpeed(a.x,a.s)):a.speed)*stepDt);
        if(distance>0){
          a.x+=dx*travel/distance;
          a.s+=ds*travel/distance;
          const turn=Math.atan2(dx,-ds)-a.yaw;
          a.yaw+=Math.atan2(Math.sin(turn),Math.cos(turn))*(1-Math.exp(-stepDt*9));
        }
        if(travel===distance)a.targetIdx=(a.targetIdx+1)%a.loop.length;
      } else if (a.mode === 'walk') {
        const bb = this._perceive(a, now, cameraPos, rainFactor);
        const state = this._decide(a, bb, now);
        if(a.event) {
          const exit=this.matchTime>=105;
          a.targetIdx=exit?3:1;
          a.activity=exit?'disperse':'gather';
        }
        let target = a.loop[a.targetIdx];
        if(a.activity==='queue'){
          const place=this.queue.indexOf(a);
          target=[365,666-place*1.35];
        }
        const dx = target[0] - a.x;
        const ds = target[1] - a.s;
        const dist = Math.hypot(dx, ds);

        if(state==='wait' || now<a.until){
          bb.lastProgressT=now;
        } else if (dist < (a.role==='shopper'?.55:1.2)) {
          if(a.role==='shopper'){
            if(a.targetIdx===0){
              a.activity='browse'; a.purchased=false; a.until=now+4; a.yaw=Math.PI;
            }else if(a.targetIdx===1){
              this.queue.push(a); a.activity='queue';
            }else if(a.targetIdx===2){
              a.yaw=Math.PI;
              if(this.queue[0]===a){
                this.queue.shift(); a.activity='collect'; a.purchased=true; a.until=now+1;
              }
            }else a.activity='carry';
          }else if(a.river && a.riverStop && a.riverKind!=='jogger' && rainFactor<.35){
            const stop=a.loop[a.targetIdx];
            if(Math.hypot(stop[0]-a.riverStop.x,stop[1]-a.riverStop.s)<2.5){
              a.activity=a.riverZone==='market'?'market-stop':'viewpoint';
              a.until=now+(a.riverKind==='family'?4.5:a.riverZone==='market'?2.7:3.4);
              a.yaw=Math.PI-a.riverStop.yaw;
            }
          }else if(a.office && (a.targetIdx===0||a.targetIdx===4)){
            a.activity=a.targetIdx===0?'station':'office';
            a.until=now+2.5;
            a.yaw=0;
          }
          if(!a.event && !(a.targetIdx===2 && a.activity==='queue'))
            a.targetIdx = (a.targetIdx + 1) % a.loop.length;
          bb.lastProgressT = now;
          bb.lastDist = Infinity;
        } else {
          // Stuck guard: if no meaningful progress for 2.5s, advance waypoint.
          if (dist < bb.lastDist - 0.25) {
            bb.lastDist = dist;
            bb.lastProgressT = now;
          } else if (now - bb.lastProgressT > 2.5) {
            if(!a.event && a.role!=='shopper') a.targetIdx = (a.targetIdx + 1) % a.loop.length;
            bb.lastProgressT = now;
            bb.lastDist = Infinity;
          }

          const speedMult = state === 'yield' ? 0.2 : state === 'hurry' ? 1.32 : 1.0;
          let riverPace=1;
          if(a.riverKind==='family')riverPace=rainFactor>.35?1.12:.84;
          else if(a.riverKind==='dog-walker')riverPace=rainFactor>.35?1.05:.76;
          else if(a.riverZone==='market')riverPace=rainFactor>.35?1.1:.88;
          const desiredSpeed = a.speed * speedMult * riverPace;
          let vx = (dx / dist) * desiredSpeed + bb.avoidX;
          let vs = (ds / dist) * desiredSpeed + bb.avoidS;
          const vMag = Math.hypot(vx, vs);
          const maxV = desiredSpeed * 1.35;
          if (vMag > maxV && vMag > 0.001) {
            vx = (vx / vMag) * maxV;
            vs = (vs / vMag) * maxV;
          }
          const nextX=a.x+vx*stepDt,nextS=a.s+vs*stepDt;
          if((!a.office || walkable(nextX,nextS,0)) &&
             (!a.river || this._riverSafe(nextX,nextS,a.riverPath))){
            a.x=nextX;
            a.s=nextS;
          }
          if (vMag > 0.12) {
            const desiredYaw = Math.atan2(vx, -vs);
            let diff = desiredYaw - a.yaw;
            while (diff > Math.PI) diff -= Math.PI * 2;
            while (diff < -Math.PI) diff += Math.PI * 2;
            a.yaw += diff * (1-Math.exp(-stepDt*6));
          }
        }

      } else if (a.mode === 'follow' && a.leader) {
        const L = a.leader;
        const cos = Math.cos(L.yaw);
        const sin = Math.sin(L.yaw);
        const tx = L.x - cos * a.offsetRight - sin * a.offsetBack;
        const ts = L.s - sin * a.offsetRight + cos * a.offsetBack;
        const nextX=THREE.MathUtils.lerp(a.x,tx,1-Math.exp(-stepDt*5));
        const nextS=THREE.MathUtils.lerp(a.s,ts,1-Math.exp(-stepDt*5));
        if(!a.river||this._riverSafe(nextX,nextS,a.riverPath)){a.x=nextX;a.s=nextS;}
        a.yaw = L.yaw;
      }
      this._clearWalls(a,.2);
      if(a.river&&!this._riverSafe(a.x,a.s,a.riverPath)){a.x=oldX;a.s=oldS;}
      const ay = a.groundAt ? a.groundAt(a.x, a.s) : (a.floorY ?? groundAt(a.x, a.s));
      a.y = ay;
      a.char.group.position.set(a.x,ay,-a.s);
      a.char.group.rotation.y=a.yaw;
      if(a.char.group.userData.lod<2){
        a.rig.position.copy(a.char.group.position);
        a.rig.rotation.y=a.yaw;
        a.rig.userData.lod=a.char.group.userData.lod;
        if(cameraPos && a.distance<3){
          const angle=Math.atan2(cameraPos.x-a.x,cameraPos.z+a.s)-a.yaw;
          a.gaze=Math.sin(angle)*(1-a.distance/3);
        }else a.gaze=0;
      }
      animatePerson(a,riding?0:Math.hypot(a.x-oldX,a.s-oldS),stepDt,now,a.mode==='mall'?0:rainFactor,this.winter,beltTime??now);
    }

    for (const p of this.pets) {
      const g=p.pet.group;
      const d=cameraPos?Math.hypot(p.x-cameraPos.x,p.s+cameraPos.z):0;
      g.visible=d<64*this.detail && (!p.owner || p.owner.char.group.visible);
      if(!g.visible && !p.owner?.char.group.visible)continue;
      const oldX=p.x, oldS=p.s;
      if(p.owner){
        const o=p.owner;
        const wet=p.river&&(o.bb?.rainFactor??0)>.35;
        const forward=wet ? .31+.1*Math.cos(now*1.41+p.seed) : .51+.23*Math.cos(now*1.41+p.seed);
        const tx=o.x-Math.cos(o.yaw)*.65+Math.sin(o.yaw)*forward;
        const ts=o.s-Math.sin(o.yaw)*.65-Math.cos(o.yaw)*forward;
        p.x=THREE.MathUtils.damp(p.x,tx,5,stepDt);
        p.s=THREE.MathUtils.damp(p.s,ts,5,stepDt);
        this._clearWalls(p,.09);
        const ratio=1.36/Math.hypot(p.x-o.x,p.s-o.s);
        if(ratio<1){
          p.x=o.x+(p.x-o.x)*ratio;
          p.s=o.s+(p.s-o.s)*ratio;
        }
      } else {
        const t=now+p.seed;
        const roam=THREE.MathUtils.smoothstep(Math.sin(t*.36),-.18,.17);
        let vx=(p.homeX+Math.cos(.71*t)*2-p.x)*roam;
        let vs=(p.homeS+Math.sin(.44*t)*2-p.s)*roam;
        const avoid=(x,s,radius)=>{
          const dx=p.x-x,ds=p.s-s;
          if(dx*dx+ds*ds>=radius*radius)return;
          const strength=radius/Math.max(.05,Math.hypot(dx,ds))-1;
          vx+=dx*strength*3;
          vs+=ds*strength*3;
        };
        if(cameraPos)avoid(cameraPos.x,-cameraPos.z,1.3);
        for(const a of this.agents)if(a.char.group.visible)avoid(a.x,a.s,.89);
        for(const car of cars)avoid(car.x,car.s,3.8);
        const factor=stepDt*.92/Math.max(1,Math.hypot(vx,vs));
        p.x+=vx*factor;
        p.s+=vs*factor;
        this._clearWalls(p,.1);
      }
      if(p.river&&!this._riverSafe(p.x,p.s,p.riverPath)){p.x=oldX;p.s=oldS;}
      const dx=p.x-oldX, ds=p.s-oldS;
      if(Math.hypot(dx,ds)>.001){
        const error=Math.atan2(dx,-ds)-p.yaw;
        p.yaw+=Math.atan2(Math.sin(error),Math.cos(error))*(1-Math.exp(-stepDt*8));
      }
      g.position.set(p.x,groundAt(p.x,p.s),-p.s);
      g.rotation.y=p.yaw;
      let lookYaw=0;
      if(cameraPos){
        const cdx=cameraPos.x-p.x, cds=-cameraPos.z-p.s;
        if(cdx*cdx+cds*cds<25){
          const rel=Math.atan2(cdx,-cds)-p.yaw;
          lookYaw=Math.atan2(Math.sin(rel),Math.cos(rel));
        }
      }
      animatePet(p,Math.hypot(dx,ds),stepDt,now,lookYaw);
    }
    for(const rig of this.featuredActors){
      const d2=cameraPos ? (rig.position.x-cameraPos.x)**2+(rig.position.z-cameraPos.z)**2 : 0;
      rig.visible=Math.abs(viewerY-rig.position.y)<3 && d2<100**2;
    }
    this.mallContacts();
    this.pose(cameraPos);
    this.distant(this.agents);
    this.leads(this.pets);
  }
}
