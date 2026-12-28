import * as THREE from 'three';
import { createCharacter, createPet } from './characters.js';
import { groundAt } from './coords.js';
import { createCrowdBatches } from './crowdBatch.js';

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

function wrapAngle(a) {
  while (a > Math.PI) a -= Math.PI * 2;
  while (a < -Math.PI) a += Math.PI * 2;
  return a;
}

function lerpAngle(from, to, t) {
  return from + wrapAngle(to - from) * t;
}

// Walkable waypoint loops & hangout zones across Wembley Park.
// Coordinates are (x, s) in local world metres; groundAt(x, s) gives elevation.
// Every loop follows surveyed streets, the promenade or open concourses so the
// collision predicate never has to teleport an agent through a building.
const ZONES = {
  tube: {
    center: [0, 12],
    loops: [
      // Upper station terrace, down the clear centre lane between the stair
      // handrails, then out onto the promenade.
      [[-8, -4], [8, -4], [8, -1], [0, -0.5], [0, 18], [10, 22], [10, 55], [-10, 55], [-10, 22], [0, 18], [0, -0.5], [-8, -1]],
      [[-6, 22], [6, 22], [6, 110], [-6, 110]]
    ]
  },
  olympicWay: {
    center: [0, 250],
    loops: [
      [[-9.5, 45], [-9.5, 565], [9.5, 565], [9.5, 45]],
      [[-4.5, 60], [-4.5, 555], [4.5, 555], [4.5, 60]],
      [[-10, 200], [10, 200], [10, 250], [-10, 250]]
    ]
  },
  cafesAndMarkets: {
    center: [0, 310],
    spots: [
      [12.5, 266], [13, 271], [12, 275],        // BOXPARK Wembley
      [-12, 352], [-11.5, 358], [-12, 360],     // Wembley Park Market
      [-21, 165], [-23, 180]                    // Novotel / Butlers
    ]
  },
  studentAccom: {
    center: [-140, 190],
    loops: [
      // North End Road -> Albion Way -> Fulton Road -> back along the west side.
      [[-141, 143], [-147, 153], [-149, 168], [-149, 190], [-149, 220], [-150, 232],
       [-154, 232], [-152, 210], [-152, 190], [-153, 170], [-151, 154], [-145, 144]],
      // Fulton Road beside Scape Wembley, out and back on opposite sides.
      [[-150, 229], [-135, 227.5], [-120, 227], [-105, 227.5], [-92, 229.5],
       [-92, 232.5], [-105, 231.5], [-120, 231.5], [-135, 232], [-150, 234]],
      // East Fulton Road, between the residences and Olympic Way.
      [[20, 228], [60, 227], [100, 227], [130, 228], [130, 232], [100, 232], [60, 232], [20, 232]]
    ],
    spots: [
      [-148, 180], [-113.3, 226.5], [-120, 227.5], [-136, 156]
    ]
  },
  uniAndStadium: {
    center: [0, 610],
    loops: [
      // Up Olympic Steps, across the Olympic Landing, and back down.
      [[-8, 568], [-8, 576], [-8, 622], [-20, 628], [20, 628], [8, 622], [8, 576], [8, 568]],
      // Stadium podium concourse.
      [[-40, 630], [40, 630], [55, 640], [55, 655], [-55, 655], [-55, 640]],
      // Spanish Steps.
      [[48, 598], [77, 598], [77, 610], [48, 610]]
    ],
    spots: [
      [-12, 625], [14, 626], [0, 638], [55, 604], [-30, 640], [30, 640]
    ]
  },
  arenaAndLdo: {
    center: [260, 600],
    loops: [
      // Arena Square, parallel paths on either side of the plaza centreline.
      [[92, 571], [150, 569], [190, 565], [220, 562], [255, 568],
       [255, 574], [220, 569], [190, 572], [150, 575], [92, 577]],
      // London Designer Outlet pedestrian approach.
      [[333, 580], [333, 655], [340, 663], [420, 663],
       [420, 659], [341, 659], [339, 580]]
    ],
    spots: [
      [360, 660], [380, 661], [400, 660], [220, 565], [200, 568]
    ]
  },
  bakerStreet: {
    center: [20, 2568],
    loops: [
      // North pavement outside Baker Street station.
      [[-36, 2548], [34, 2548], [34, 2551], [-36, 2551]],
      // South pavement outside the University of Westminster.
      [[-40, 2585], [36, 2585], [36, 2588], [-40, 2588]],
      // Zebra crossing over Marylebone Road.
      [[24, 2546], [24, 2589], [28, 2589], [28, 2546]]
    ],
    spots: [
      [12, 2546], [36, 2546], [8, 2586], [-8, 2586]
    ]
  }
};

// Pedestrians wait briefly before stepping onto these carriageway crossings.
const CROSSINGS = [
  { x0: -17, x1: 17, s0: 222, s1: 238 },       // Fulton Road at Olympic Way
  { x0: 18, x1: 30, s0: 2552, s1: 2584 },      // Marylebone Road crossing
  { x0: -152, x1: -139, s0: 145, s1: 160 }     // North End Road beside Felda House
];

// The two Felda approaches the game can explain to a visitor. Felda House has
// one street door at 575 North End Road; the courtyard entrance is reached
// through that reception.
const FELDA_ENTRANCES = [
  { id: 'felda-reception', name: 'Felda House reception', note: '575 North End Road', x: -139.7, s: 155, sameDoor: false },
  { id: 'felda-courtyard', name: 'Felda House courtyard entrance', note: 'through reception', x: -139.7, s: 155, sameDoor: true }
];

function crossingAt(x, s) {
  for (const c of CROSSINGS) {
    if (x >= c.x0 && x <= c.x1 && s >= c.s0 && s <= c.s1) return true;
  }
  return false;
}

export class WorldPopulation {
  constructor(root, options = {}) {
    this.root = root;
    this.canWalk = typeof options.canWalk === 'function' ? options.canWalk : () => true;
    this.group = new THREE.Group();
    this.group.name = 'WorldPopulation';
    this.root.add(this.group);

    this.agents = [];
    this.pets = [];
    this.rng = mulberry32(20191105);

    this._populate();
    this.crowdBatches = createCrowdBatches(this.group, this.agents, this.pets);
  }

  _valid(x, s) {
    return this.canWalk(x, s);
  }

  _sampleOnLoop(loop) {
    const rng = this.rng;
    for (let attempt = 0; attempt < 12; attempt++) {
      const startIdx = Math.floor(rng() * loop.length);
      const nextIdx = (startIdx + 1) % loop.length;
      const a = loop[startIdx], b = loop[nextIdx];
      const t = rng();
      const x = THREE.MathUtils.lerp(a[0], b[0], t) + (rng() - 0.5) * 1.2;
      const s = THREE.MathUtils.lerp(a[1], b[1], t) + (rng() - 0.5) * 1.2;
      if (!this._valid(x, s)) continue;
      // Also check a little way ahead so an agent does not spawn facing a wall.
      const ax = THREE.MathUtils.lerp(x, b[0], 0.08);
      const as = THREE.MathUtils.lerp(s, b[1], 0.08);
      if (!this._valid(ax, as)) continue;
      return { x, s, targetIdx: nextIdx };
    }
    return null;
  }

  _spawnWalker(role, loop, speed, opts = {}) {
    const sample = this._sampleOnLoop(loop);
    if (!sample) return null;
    const rng = this.rng;
    const char = createCharacter(role, rng, opts);
    const target = loop[sample.targetIdx];
    const yaw = Math.atan2(target[0] - sample.x, -(target[1] - sample.s));

    char.group.position.set(sample.x, groundAt(sample.x, sample.s), -sample.s);
    char.group.rotation.y = yaw;
    this.group.add(char.group);

    const agent = {
      char,
      role,
      mode: 'walk',
      active: true,
      loop,
      targetIdx: sample.targetIdx,
      x: sample.x,
      s: sample.s,
      yaw,
      baseYaw: yaw,
      speed: speed * (0.88 + rng() * 0.24),
      phase: rng() * Math.PI * 2,
      waitTimer: 0,
      crossingWait: 0,
      crossingCooldown: 0,
      moving: false,
      talkTimer: 0,
      talkYaw: yaw,
      guide: !!opts.guide,
      stuck: 0,
      sepX: 0,
      sepS: 0
    };
    this.agents.push(agent);
    return agent;
  }

  _spawnIdle(role, spot, yaw = null, opts = {}) {
    const rng = this.rng;
    let x = spot[0], s = spot[1];
    let found = this._valid(x, s) && this._spotFree(x, s);
    for (let attempt = 0; attempt < 14 && !found; attempt++) {
      const spread = 2.2 + attempt * 0.12;
      x = spot[0] + (rng() - 0.5) * spread;
      s = spot[1] + (rng() - 0.5) * spread;
      found = this._valid(x, s) && this._spotFree(x, s);
    }
    if (!found) return null;

    const char = createCharacter(role, rng, opts);
    const facing = yaw ?? rng() * Math.PI * 2;
    char.group.position.set(x, groundAt(x, s), -s);
    char.group.rotation.y = facing;
    this.group.add(char.group);

    const agent = {
      char,
      role,
      mode: 'idle',
      active: true,
      x,
      s,
      yaw: facing,
      baseYaw: facing,
      speed: 0,
      phase: rng() * Math.PI * 2,
      lookTimer: 2 + rng() * 4,
      waitTimer: 0,
      moving: false,
      talkTimer: 0,
      talkYaw: facing,
      socialCooldown: 2 + rng() * 5,
      guide: !!opts.guide,
      sepX: 0,
      sepS: 0
    };
    this.agents.push(agent);
    return agent;
  }

  _spotFree(x, s) {
    for (const a of this.agents) {
      const dx = a.x - x, ds = a.s - s;
      if (dx * dx + ds * ds < 1.15 * 1.15) return false;
    }
    return true;
  }

  _offsetPoint(origin, yaw, right, back) {
    // Characters face local +z. Rotating that by yaw gives (sin, -cos) in (x, s);
    // their right is local -x, which gives (-cos, -sin) in (x, s), and `back`
    // is the opposite of forward.
    const cos = Math.cos(yaw);
    const sin = Math.sin(yaw);
    return [
      origin.x - cos * right - sin * back,
      origin.s - sin * right + cos * back
    ];
  }

  _spawnCouple(loop, speed) {
    const a = this._spawnWalker('couple', loop, speed);
    if (!a) return;
    const b = createCharacter('couple', this.rng);
    this.group.add(b.group);
    const [x, s] = this._offsetPoint(a, a.yaw, 0.65, 0.05);
    b.group.position.set(x, groundAt(x, s), -s);
    b.group.rotation.y = a.yaw;
    this.agents.push({
      char: b,
      role: 'couple',
      mode: 'follow',
      active: true,
      leader: a,
      offsetRight: 0.65,
      offsetBack: 0.05,
      x,
      s,
      yaw: a.yaw,
      speed: a.speed,
      phase: a.phase + 0.4,
      moving: false,
      talkTimer: 0,
      waitTimer: 0
    });
  }

  _spawnParentWithChild(loop, speed) {
    const parent = this._spawnWalker('parent', loop, speed);
    if (!parent) return;
    const childChar = createCharacter('parent', this.rng, { child: true });
    this.group.add(childChar.group);
    const [x, s] = this._offsetPoint(parent, parent.yaw, -0.58, 0.12);
    childChar.group.position.set(x, groundAt(x, s), -s);
    childChar.group.rotation.y = parent.yaw;
    this.agents.push({
      char: childChar,
      role: 'child',
      mode: 'follow',
      active: true,
      leader: parent,
      offsetRight: -0.58,
      offsetBack: 0.12,
      x,
      s,
      yaw: parent.yaw,
      speed: parent.speed,
      phase: parent.phase + 1.1,
      moving: false,
      talkTimer: 0,
      waitTimer: 0
    });
  }

  _spawnPet(kind, owner = null, spot = null) {
    const pet = createPet(kind, this.rng);
    let x, s;
    if (owner) {
      [x, s] = this._offsetPoint(owner, owner.yaw, 0.65, 0.45);
      if (!this._valid(x, s)) { x = owner.x; s = owner.s; }
    } else {
      x = spot[0] + (this.rng() - 0.5) * 2.5;
      s = spot[1] + (this.rng() - 0.5) * 2.5;
      if (!this._valid(x, s)) { x = spot[0]; s = spot[1]; }
    }
    if (!this._valid(x, s)) return;
    pet.group.position.set(x, groundAt(x, s), -s);
    this.group.add(pet.group);

    this.pets.push({
      pet,
      owner,
      active: true,
      x,
      s,
      yaw: this.rng() * Math.PI * 2,
      phase: this.rng() * Math.PI * 2
    });
  }

  _populate() {
    // 1. Tube & station commuters (employees & students)
    for (let i = 0; i < 10; i++) this._spawnWalker('employee', ZONES.tube.loops[i % 2], 1.45);
    for (let i = 0; i < 7; i++) this._spawnWalker('student', ZONES.tube.loops[1], 1.3);

    // 2. Olympic Way (students, employees, couples, parents, dog walkers)
    for (let i = 0; i < 17; i++) this._spawnWalker('student', ZONES.olympicWay.loops[i % 3], 1.25);
    for (let i = 0; i < 9; i++) this._spawnWalker('employee', ZONES.olympicWay.loops[(i + 1) % 3], 1.4);
    for (let i = 0; i < 5; i++) this._spawnCouple(ZONES.olympicWay.loops[i % 2], 1.05);
    for (let i = 0; i < 4; i++) this._spawnParentWithChild(ZONES.olympicWay.loops[i % 2], 1.0);
    for (let i = 0; i < 4; i++) {
      const owner = this._spawnWalker('student', ZONES.olympicWay.loops[0], 1.15);
      if (owner) this._spawnPet('dog', owner);
    }

    // 3. Student accommodation: North End Road, Albion Way and Fulton Road.
    for (let i = 0; i < 12; i++) this._spawnWalker('student', ZONES.studentAccom.loops[i % ZONES.studentAccom.loops.length], 1.2);
    for (let i = 0; i < 5; i++) this._spawnWalker('employee', ZONES.studentAccom.loops[i % 2], 1.3);
    for (const spot of ZONES.studentAccom.spots) {
      this._spawnIdle('student', spot);
      this._spawnIdle(this.rng() > 0.45 ? 'student' : 'employee', spot);
    }
    // Two guides wait near Felda House and can explain both approaches.
    this._spawnIdle('student', [-143.2, 154.5], 0.2, { guide: true });
    this._spawnIdle('student', [-142.4, 158.2], 0.7, { guide: true });
    this._spawnPet('cat', null, [-147.5, 181]);
    this._spawnPet('cat', null, [-120.5, 227]);

    // 4. Cafes & markets (BOXPARK, Wembley Park Market, Novotel / Butlers)
    for (const spot of ZONES.cafesAndMarkets.spots) {
      this._spawnIdle('student', spot);
      this._spawnIdle(this.rng() > 0.5 ? 'employee' : 'teacher', spot);
    }
    this._spawnPet('cat', null, [12.5, 273]);
    this._spawnPet('dog', null, [-12, 352]);

    // 5. Stadium approach and concourses (students, teachers, couples)
    for (let i = 0; i < 10; i++) this._spawnWalker('student', ZONES.uniAndStadium.loops[i % ZONES.uniAndStadium.loops.length], 1.22);
    for (let i = 0; i < 5; i++) this._spawnWalker('teacher', ZONES.uniAndStadium.loops[(i + 1) % ZONES.uniAndStadium.loops.length], 1.12);
    for (const spot of ZONES.uniAndStadium.spots) {
      this._spawnIdle('teacher', spot);
      this._spawnIdle('student', spot);
    }
    this._spawnCouple(ZONES.uniAndStadium.loops[1], 1.0);

    // 6. Arena Square & London Designer Outlet (families, couples, shoppers, dogs)
    for (let i = 0; i < 4; i++) this._spawnParentWithChild(ZONES.arenaAndLdo.loops[i % 2], 1.02);
    for (let i = 0; i < 4; i++) this._spawnCouple(ZONES.arenaAndLdo.loops[i % 2], 1.05);
    for (let i = 0; i < 6; i++) this._spawnWalker('employee', ZONES.arenaAndLdo.loops[i % 2], 1.3);
    for (const spot of ZONES.arenaAndLdo.spots) {
      this._spawnIdle(this.rng() > 0.4 ? 'student' : 'parent', spot);
    }
    const arenaDogOwner = this._spawnWalker('parent', ZONES.arenaAndLdo.loops[0], 1.1);
    if (arenaDogOwner) this._spawnPet('dog', arenaDogOwner);

    // 7. Baker Street station, Marylebone Road and the university frontage.
    for (let i = 0; i < 6; i++) this._spawnWalker('employee', ZONES.bakerStreet.loops[i % 2], 1.35);
    for (let i = 0; i < 6; i++) this._spawnWalker(i < 3 ? 'student' : 'teacher', ZONES.bakerStreet.loops[(i + 1) % 3], 1.2);
    for (const spot of ZONES.bakerStreet.spots) {
      this._spawnIdle('student', spot);
      this._spawnIdle(this.rng() > 0.5 ? 'student' : 'employee', spot);
    }
  }

  _animateHuman(char, phase, isMoving, dt) {
    const { torso, head, leftArm, rightArm, leftLeg, rightLeg } = char.parts;
    if (isMoving) {
      const swing = Math.sin(phase) * 0.58;
      leftLeg.rotation.x = swing;
      rightLeg.rotation.x = -swing;
      leftArm.rotation.x = -swing * 0.75;
      rightArm.rotation.x = swing * 0.75;
      torso.position.y = 0.86 + Math.abs(Math.cos(phase)) * 0.032;
      torso.rotation.z = Math.sin(phase) * 0.025;
      head.rotation.x = 0;
      head.rotation.y = Math.sin(phase * 0.25) * 0.12;
    } else {
      // Gentle idle breathing & weight shift
      leftLeg.rotation.x = THREE.MathUtils.lerp(leftLeg.rotation.x, 0, Math.min(1, dt * 6));
      rightLeg.rotation.x = THREE.MathUtils.lerp(rightLeg.rotation.x, 0, Math.min(1, dt * 6));
      leftArm.rotation.x = Math.sin(phase * 0.5) * 0.04;
      rightArm.rotation.x = -Math.sin(phase * 0.5) * 0.04;
      torso.position.y = 0.86 + Math.sin(phase) * 0.008;
      torso.rotation.z = 0;
      head.rotation.x = 0;
      head.rotation.y = Math.sin(phase * 0.35) * 0.28;
    }
  }

  _tryStep(agent, nx, ns) {
    if (!this._valid(nx, ns)) return false;
    const fromY = groundAt(agent.x, agent.s);
    const toY = groundAt(nx, ns);
    if (Math.abs(toY - fromY) > 0.9) return false;
    agent.x = nx;
    agent.s = ns;
    return true;
  }

  nearestAgent(x, s, maxDist = 2.4) {
    let best = null;
    let bestD2 = Infinity;
    const limit = maxDist * maxDist;
    for (const a of this.agents) {
      if (!a.active || a.mode === 'follow' || a.role === 'child') continue;
      const dx = a.x - x, ds = a.s - s;
      const d2 = dx * dx + ds * ds;
      if (d2 <= limit && d2 < bestD2) {
        best = a;
        bestD2 = d2;
      }
    }
    return best;
  }

  askDirections(agent, player) {
    if (!agent || !player) return null;
    const dx = player.x - agent.x;
    const ds = player.s - agent.s;
    agent.talkYaw = Math.atan2(dx, -ds);
    agent.talkTimer = 3.4;
    agent.waitTimer = Math.max(agent.waitTimer || 0, 3.4);
    agent.moving = false;

    const describe = (target) => {
      const tx = target.x - player.x, ts = target.s - player.s;
      const dist = Math.max(1, Math.round(Math.hypot(tx, ts)));
      const bearing = Math.atan2(tx, ts);
      const relative = wrapAngle(bearing - (player.yaw || 0));
      const turn = Math.abs(relative) < 0.45 ? 'straight ahead' : relative > 0 ? 'to your right' : 'to your left';
      return { dist, turn };
    };

    const reception = describe(FELDA_ENTRANCES[0]);
    const lines = [
      `${FELDA_ENTRANCES[0].name} — ${FELDA_ENTRANCES[0].note}: ${reception.dist} m, ${reception.turn}.`,
      `${FELDA_ENTRANCES[1].name} — ${FELDA_ENTRANCES[1].note}: same 575 North End Road door, then the glass portal through reception.`
    ];
    const html = `<strong>Directions to Felda House</strong><span>${lines[0]}</span><span>${lines[1]}</span>`;
    return { agent, text: lines.join(' '), html, lines };
  }

  update(dt, cameraPos = null, player = null) {
    const stepDt = Math.min(dt, 0.05);

    // Distance culling. World z is -s, so the camera's z is negative south;
    // comparing against `a.s + cameraPos.z` is the correct s distance.
    for (const a of this.agents) {
      let near = true;
      if (cameraPos) {
        const dx = a.x - cameraPos.x;
        const dz = a.s + cameraPos.z;
        near = dx * dx + dz * dz <= 280 * 280;
      }
      if (near && a.mode === 'follow' && a.leader && !a.leader.active) near = false;
      a.active = near;
      a.char.group.visible = near;
      if (!near) { a.moving = false; continue; }
      if (a.talkTimer > 0) a.talkTimer = Math.max(0, a.talkTimer - stepDt);
      if (a.waitTimer > 0) a.waitTimer = Math.max(0, a.waitTimer - stepDt);
      if (a.crossingCooldown > 0) a.crossingCooldown = Math.max(0, a.crossingCooldown - stepDt);
      if (a.socialCooldown > 0) a.socialCooldown = Math.max(0, a.socialCooldown - stepDt);
    }

    // Cheap neighbour separation pass (about a hundred actors).
    for (let i = 0; i < this.agents.length; i++) {
      const a = this.agents[i];
      a.sepX = 0; a.sepS = 0;
      if (!a.active || a.mode === 'follow' || a.mode === 'idle') continue;
      for (let j = 0; j < this.agents.length; j++) {
        if (i === j) continue;
        const b = this.agents[j];
        if (!b.active || b.mode === 'follow') continue;
        const dx = a.x - b.x, ds = a.s - b.s;
        const d2 = dx * dx + ds * ds;
        if (d2 < 0.0001 || d2 > 1.25 * 1.25) continue;
        const d = Math.sqrt(d2);
        const weight = (1.25 - d) / 1.25;
        a.sepX += (dx / d) * weight;
        a.sepS += (ds / d) * weight;
      }
    }

    // Nearby idle pedestrians occasionally form a short conversation. Both
    // choose the other person's bearing and cool down before socialising again.
    for (let i = 0; i < this.agents.length; i++) {
      const a = this.agents[i];
      if (!a.active || a.mode !== 'idle' || a.talkTimer > 0 || a.socialCooldown > 0 || this.rng() > stepDt * 0.06) continue;
      for (let j = i + 1; j < this.agents.length; j++) {
        const b = this.agents[j];
        if (!b.active || b.mode !== 'idle' || b.talkTimer > 0 || b.socialCooldown > 0) continue;
        const dx = b.x - a.x, ds = b.s - a.s;
        if (dx * dx + ds * ds > 2.6 * 2.6) continue;
        const duration = 1.8 + this.rng() * 1.8;
        a.talkYaw = Math.atan2(dx, -ds);
        b.talkYaw = Math.atan2(-dx, ds);
        a.talkTimer = b.talkTimer = duration;
        a.socialCooldown = b.socialCooldown = 8 + this.rng() * 8;
        break;
      }
    }

    for (const a of this.agents) {
      if (!a.active) continue;
      const char = a.char;

      if (a.talkTimer > 0) {
        a.yaw = lerpAngle(a.yaw, a.talkYaw, Math.min(1, stepDt * 8));
        char.group.rotation.y = a.yaw;
        a.phase += stepDt * 2.2;
        this._animateHuman(char, a.phase, false, stepDt);
        char.parts.head.rotation.x = Math.sin(a.phase * 5) * 0.045;
        char.parts.leftArm.rotation.x = -0.24 + Math.sin(a.phase * 3.2) * 0.16;
        char.parts.rightArm.rotation.x = 0.12 + Math.cos(a.phase * 2.7) * 0.12;
        a.moving = false;
        continue;
      }

      if (a.mode === 'walk') {
        if (a.waitTimer > 0) {
          a.yaw = lerpAngle(a.yaw, a.baseYaw ?? a.yaw, Math.min(1, stepDt * 1.8));
          char.group.rotation.y = a.yaw;
          a.phase += stepDt * 1.8;
          this._animateHuman(char, a.phase, false, stepDt);
          a.moving = false;
          continue;
        }

        const target = a.loop[a.targetIdx];
        let dx = target[0] - a.x;
        let ds = target[1] - a.s;
        const dist = Math.hypot(dx, ds);
        if (dist < 1.2) {
          a.targetIdx = (a.targetIdx + 1) % a.loop.length;
          a.stuck = 0;
          a.moving = false;
          if (this.rng() < 0.2) {
            a.baseYaw = a.yaw + (this.rng() - 0.5) * 0.8;
            a.waitTimer = 0.7 + this.rng() * 1.7;
          }
          continue;
        }
        let dirX = dx / dist;
        let dirS = ds / dist;

        // Steer around the player when approaching from the front.
        if (player) {
          const px = player.x - a.x, ps = player.s - a.s;
          const pd2 = px * px + ps * ps;
          if (pd2 > 0.0001 && pd2 < 2.3 * 2.3) {
            const pd = Math.sqrt(pd2);
            const front = (px * dirX + ps * dirS) / pd;
            if (front > 0.1) {
              const repel = (2.3 - pd) / 2.3;
              dirX -= (px / pd) * repel * 1.25;
              dirS -= (ps / pd) * repel * 1.25;
              dirX += (-ps / pd) * repel * 0.9;
              dirS += (px / pd) * repel * 0.9;
              if (pd < 0.95) a.waitTimer = Math.max(a.waitTimer, 0.25);
            }
          }
        }

        dirX += a.sepX * 0.75;
        dirS += a.sepS * 0.75;
        const len = Math.hypot(dirX, dirS);
        if (len > 0.0001) { dirX /= len; dirS /= len; }

        const step = a.speed * stepDt;
        const nx = a.x + dirX * step;
        const ns = a.s + dirS * step;

        // Pause briefly before stepping onto a carriageway crossing.
        if (a.crossingCooldown <= 0 && !crossingAt(a.x, a.s) && crossingAt(nx, ns)) {
          a.crossingCooldown = 2.5;
          a.crossingWait = 0.75 + this.rng() * 0.95;
          a.waitTimer = a.crossingWait;
          a.phase += stepDt * 1.8;
          this._animateHuman(char, a.phase, false, stepDt);
          a.moving = false;
          continue;
        }

        const ox = a.x, os = a.s;
        let moved = this._tryStep(a, nx, ns);
        if (!moved) moved = this._tryStep(a, a.x + dirX * step, a.s);
        if (!moved) moved = this._tryStep(a, a.x, a.s + dirS * step);

        if (moved) {
          a.stuck = 0;
          a.moving = true;
          const mdx = a.x - ox, mds = a.s - os;
          const md = Math.hypot(mdx, mds);
          if (md > 0.0001) {
            const desiredYaw = Math.atan2(mdx, -mds);
            a.yaw = lerpAngle(a.yaw, desiredYaw, Math.min(1, stepDt * 7));
          }
          a.phase += stepDt * a.speed * 5.2;
        } else {
          a.moving = false;
          a.stuck += stepDt;
          if (a.stuck > 1.1) {
            a.targetIdx = (a.targetIdx + 1) % a.loop.length;
            a.stuck = 0;
          }
          a.phase += stepDt * 1.8;
        }

        char.group.position.set(a.x, groundAt(a.x, a.s), -a.s);
        char.group.rotation.y = a.yaw;
        this._animateHuman(char, a.phase, a.moving, stepDt);
      } else if (a.mode === 'follow' && a.leader) {
        const L = a.leader;
        if (!L.active) { a.moving = false; continue; }
        const [tx, ts] = this._offsetPoint(L, L.yaw, a.offsetRight, a.offsetBack);
        let goalX = tx, goalS = ts;
        if (!this._valid(goalX, goalS)) { goalX = L.x; goalS = L.s; }
        const nx = THREE.MathUtils.lerp(a.x, goalX, Math.min(1, stepDt * 5));
        const ns = THREE.MathUtils.lerp(a.s, goalS, Math.min(1, stepDt * 5));
        if (this._valid(nx, ns)) { a.x = nx; a.s = ns; }
        a.yaw = L.yaw;
        a.moving = !!L.moving && L.talkTimer <= 0 && L.waitTimer <= 0;
        a.phase += stepDt * (a.moving ? L.speed * 5.2 : 1.8);
        char.group.position.set(a.x, groundAt(a.x, a.s), -a.s);
        char.group.rotation.y = a.yaw;
        this._animateHuman(char, a.phase, a.moving, stepDt);
      } else {
        // Idle actor: occasional weight shift / look around.
        if (a.lookTimer !== undefined) {
          a.lookTimer -= stepDt;
          if (a.lookTimer <= 0) {
            a.lookTimer = 2.5 + this.rng() * 4.5;
            a.baseYaw = a.yaw + (this.rng() - 0.5) * 0.7;
          }
          a.yaw = lerpAngle(a.yaw, a.baseYaw, Math.min(1, stepDt * 1.8));
          char.group.rotation.y = a.yaw;
        }
        a.phase += stepDt * 1.8;
        this._animateHuman(char, a.phase, false, stepDt);
        a.moving = false;
      }
    }

    for (const p of this.pets) {
      let near = true;
      if (cameraPos) {
        const dx = p.x - cameraPos.x;
        const dz = p.s + cameraPos.z;
        near = dx * dx + dz * dz <= 190 * 190;
      }
      if (near && p.owner && !p.owner.active) near = false;
      p.active = near;
      p.pet.group.visible = near;
      if (!near) continue;

      const { tail, legs } = p.pet.parts;
      if (p.owner) {
        const o = p.owner;
        let [tx, ts] = this._offsetPoint(o, o.yaw, 0.65, 0.45);
        if (!this._valid(tx, ts)) { tx = o.x; ts = o.s; }
        const nx = THREE.MathUtils.lerp(p.x, tx, Math.min(1, stepDt * 5));
        const ns = THREE.MathUtils.lerp(p.s, ts, Math.min(1, stepDt * 5));
        if (this._valid(nx, ns)) { p.x = nx; p.s = ns; }
        p.yaw = o.yaw;
        const trotting = !!o.moving;
        p.phase += stepDt * (trotting ? 9.5 : 2.5);
        const trot = trotting ? Math.sin(p.phase) * 0.55 : Math.sin(p.phase) * 0.06;
        legs[0].rotation.x = trot;
        legs[1].rotation.x = -trot;
        legs[2].rotation.x = -trot;
        legs[3].rotation.x = trot;
        tail.rotation.y = Math.sin(p.phase * 1.6) * 0.45;

        p.pet.group.position.set(p.x, groundAt(p.x, p.s), -p.s);
        p.pet.group.rotation.y = p.yaw;
      } else {
        p.phase += stepDt * 2.5;
        tail.rotation.y = Math.sin(p.phase) * 0.3;
        for (let i = 0; i < legs.length; i++) legs[i].rotation.x = 0;
      }
    }

    this.crowdBatches.sync();
  }

  dispose() {
    // The scene manager disposes the group's meshes and materials after this;
    // only drop our references so no stale agent survives a scene restart.
    this.agents.length = 0;
    this.pets.length = 0;
  }
}
