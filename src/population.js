import * as THREE from 'three';
import { createCharacter, createPet } from './characters.js';
import { groundAt } from './coords.js';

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
      [[-54, 2549], [66, 2549], [66, 2546], [-54, 2546]], // North pavement (Station / Chiltern Ct / Tussauds)
      [[-64, 2589], [22, 2589], [22, 2586], [-64, 2586]], // South pavement (35 Marylebone Rd)
      [[-24, 2549], [-24, 2589], [18, 2589], [18, 2549]]  // Pedestrian crossings & Marylebone pavements
    ],
    spots: [
      [14, 2545], [22, 2545], [-28, 2591], [-20, 2591]
    ]
  }
};

export class WorldPopulation {
  constructor(root) {
    this.root = root;
    this.group = new THREE.Group();
    this.group.name = 'WorldPopulation';
    this.root.add(this.group);

    this.agents = [];
    this.pets = [];
    this.rng = mulberry32(20191105);

    this._populate();
  }

  _spawnWalker(role, loop, speed, opts = {}) {
    const rng = this.rng;
    const char = createCharacter(role, rng, opts);
    const startIdx = Math.floor(rng() * loop.length);
    const nextIdx = (startIdx + 1) % loop.length;
    const t = rng();
    const x = THREE.MathUtils.lerp(loop[startIdx][0], loop[nextIdx][0], t) + (rng() - 0.5) * 1.4;
    const s = THREE.MathUtils.lerp(loop[startIdx][1], loop[nextIdx][1], t) + (rng() - 0.5) * 1.4;
    const yaw = Math.atan2(loop[nextIdx][0] - x, -(loop[nextIdx][1] - s));

    char.group.position.set(x, groundAt(x, s), -s);
    char.group.rotation.y = yaw;
    this.group.add(char.group);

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
      idleTimer: 0
    };
    this.agents.push(agent);
    return agent;
  }

  _spawnIdle(role, spot, yaw = null, opts = {}) {
    const rng = this.rng;
    const char = createCharacter(role, rng, opts);
    const x = spot[0] + (rng() - 0.5) * 2.2;
    const s = spot[1] + (rng() - 0.5) * 2.2;
    const facing = yaw ?? rng() * Math.PI * 2;

    char.group.position.set(x, groundAt(x, s), -s);
    char.group.rotation.y = facing;
    this.group.add(char.group);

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
    const b = createCharacter('couple', this.rng);
    const cos = Math.cos(a.yaw);
    const sin = Math.sin(a.yaw);
    const px = a.x - cos * 0.65 - sin * 0.05;
    const ps = a.s - sin * 0.65 + cos * 0.05;
    b.group.position.set(px, groundAt(px, ps), -ps);
    b.group.rotation.y = a.yaw;
    this.group.add(b.group);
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

  _spawnParentWithChild(loop, speed) {
    const parent = this._spawnWalker('parent', loop, speed);
    const childChar = createCharacter('parent', this.rng, { child: true });
    const cos = Math.cos(parent.yaw);
    const sin = Math.sin(parent.yaw);
    const cx = parent.x - cos * (-0.58) - sin * 0.12;
    const cs = parent.s - sin * (-0.58) + cos * 0.12;
    childChar.group.position.set(cx, groundAt(cx, cs), -cs);
    childChar.group.rotation.y = parent.yaw;
    this.group.add(childChar.group);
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
      phase: parent.phase + 1.1
    };
    this.agents.push(child);
  }

  _spawnPet(kind, owner = null, spot = null) {
    const pet = createPet(kind, this.rng);
    const x = owner ? owner.x + 0.6 : spot[0] + (this.rng() - 0.5) * 2.5;
    const s = owner ? owner.s + 0.3 : spot[1] + (this.rng() - 0.5) * 2.5;
    const yaw = owner ? owner.yaw : this.rng() * Math.PI * 2;
    pet.group.position.set(x, groundAt(x, s), -s);
    pet.group.rotation.y = yaw;
    this.group.add(pet.group);

    this.pets.push({
      pet,
      owner,
      x,
      s,
      yaw,
      phase: this.rng() * Math.PI * 2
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
      this._spawnIdle('student', spot);
      this._spawnIdle('student', spot);
    }
    this._spawnPet('cat', null, ZONES.studentAccom.spots[0]);
    this._spawnPet('cat', null, ZONES.studentAccom.spots[2]);

    // 4. Cafes & Markets (BOXPARK, Wembley Park Market, Novotel/Butlers)
    for (const spot of ZONES.cafesAndMarkets.spots) {
      this._spawnIdle('student', spot);
      this._spawnIdle(this.rng() > 0.5 ? 'employee' : 'teacher', spot);
    }
    this._spawnPet('cat', null, ZONES.cafesAndMarkets.spots[1]);
    this._spawnPet('dog', null, ZONES.cafesAndMarkets.spots[3]);

    // 5. Uni & Stadium Concourse (students, teachers, couples)
    for (let i = 0; i < 10; i++) {
      this._spawnWalker('student', ZONES.uniAndStadium.loops[i % 2], 1.22);
    }
    for (let i = 0; i < 6; i++) {
      this._spawnWalker('teacher', ZONES.uniAndStadium.loops[i % 2], 1.12);
    }
    for (const spot of ZONES.uniAndStadium.spots) {
      this._spawnIdle('teacher', spot);
      this._spawnIdle('student', spot);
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
      [[94,2465],[94,2410],[74,2410],[74,2465]]
    ]) {
      for (let i = 0; i < 4; i++) this._spawnWalker('tourist', loop, 1.08);
    }
    for (const spot of [[96,2431],[96,2435],[-45,2544],[-49,2544],[10,2545]]) {
      this._spawnIdle('tourist', spot);
    }
    for (const spot of ZONES.bakerAndWestminster.spots) {
      this._spawnIdle('student', spot);
      this._spawnIdle('employee', spot);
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
      head.rotation.y = Math.sin(phase * 0.25) * 0.12;
    } else {
      // Gentle idle breathing & weight shift
      leftLeg.rotation.x = THREE.MathUtils.lerp(leftLeg.rotation.x, 0, Math.min(1, dt * 6));
      rightLeg.rotation.x = THREE.MathUtils.lerp(rightLeg.rotation.x, 0, Math.min(1, dt * 6));
      leftArm.rotation.x = Math.sin(phase * 0.5) * 0.04;
      rightArm.rotation.x = -Math.sin(phase * 0.5) * 0.04;
      torso.position.y = 0.86 + Math.sin(phase) * 0.008;
      head.rotation.y = Math.sin(phase * 0.35) * 0.28;
    }
  }

  update(dt, cameraPos = null) {
    const stepDt = Math.min(dt, 0.05);

    for (const a of this.agents) {
      // Distance culling for animation detail (Three.js world z = -s)
      if (cameraPos) {
        const dx = a.x - cameraPos.x;
        const dz = -a.s - cameraPos.z;
        // Leaders are updated first. Cull the pair together so a follower
        // cannot freeze outside the radius as the leader walks back in.
        a.char.group.visible = a.leader ? a.leader.char.group.visible : dx * dx + dz * dz <= 260 * 260;
        if (!a.char.group.visible) continue;
      }

      if (a.mode === 'walk') {
        const target = a.loop[a.targetIdx];
        const dx = target[0] - a.x;
        const ds = target[1] - a.s;
        const dist = Math.hypot(dx, ds);

        if (dist < 1.2) {
          a.targetIdx = (a.targetIdx + 1) % a.loop.length;
        } else {
          const vx = (dx / dist) * a.speed;
          const vs = (ds / dist) * a.speed;
          a.x += vx * stepDt;
          a.s += vs * stepDt;
          const desiredYaw = Math.atan2(dx, -ds);
          let diff = desiredYaw - a.yaw;
          while (diff > Math.PI) diff -= Math.PI * 2;
          while (diff < -Math.PI) diff += Math.PI * 2;
          a.yaw += diff * Math.min(1, stepDt * 6);
        }

        a.phase += stepDt * a.speed * 5.2;
        a.char.group.position.set(a.x, groundAt(a.x, a.s), -a.s);
        a.char.group.rotation.y = a.yaw;
        this._animateHuman(a.char, a.phase, true, stepDt);
      } else if (a.mode === 'follow' && a.leader) {
        const L = a.leader;
        const cos = Math.cos(L.yaw);
        const sin = Math.sin(L.yaw);
        const tx = L.x - cos * a.offsetRight - sin * a.offsetBack;
        const ts = L.s - sin * a.offsetRight + cos * a.offsetBack;
        a.x = THREE.MathUtils.lerp(a.x, tx, Math.min(1, stepDt * 5));
        a.s = THREE.MathUtils.lerp(a.s, ts, Math.min(1, stepDt * 5));
        a.yaw = L.yaw;
        a.phase += stepDt * L.speed * 5.2;
        a.char.group.position.set(a.x, groundAt(a.x, a.s), -a.s);
        a.char.group.rotation.y = a.yaw;
        this._animateHuman(a.char, a.phase, L.mode === 'walk', stepDt);
      } else {
        a.phase += stepDt * 1.8;
        this._animateHuman(a.char, a.phase, false, stepDt);
      }
    }

    for (const p of this.pets) {
      if (cameraPos) {
        const dx = p.x - cameraPos.x;
        const dz = -p.s - cameraPos.z;
        p.pet.group.visible = dx * dx + dz * dz <= 180 * 180;
        // A dog still follows its moving owner beyond the shorter pet radius.
        if (!p.pet.group.visible && !p.owner?.char.group.visible) continue;
      }

      const { tail, legs } = p.pet.parts;
      if (p.owner) {
        const o = p.owner;
        const cos = Math.cos(o.yaw);
        const sin = Math.sin(o.yaw);
        const tx = o.x - cos * 0.65 + sin * 0.45;
        const ts = o.s - sin * 0.65 - cos * 0.45;
        p.x = THREE.MathUtils.lerp(p.x, tx, Math.min(1, stepDt * 5));
        p.s = THREE.MathUtils.lerp(p.s, ts, Math.min(1, stepDt * 5));
        p.yaw = o.yaw;
        p.phase += stepDt * 9.5;

        const trot = Math.sin(p.phase) * 0.55;
        legs[0].rotation.x = trot;
        legs[1].rotation.x = -trot;
        legs[2].rotation.x = -trot;
        legs[3].rotation.x = trot;
        tail.rotation.y = Math.sin(p.phase * 1.6) * 0.45;

        p.pet.group.position.set(p.x, groundAt(p.x, p.s), -p.s);
        p.pet.group.rotation.y = p.yaw;
      } else {
        // Idle pet (cat/dog) wagging tail
        p.phase += stepDt * 2.5;
        tail.rotation.y = Math.sin(p.phase) * 0.3;
      }
    }
  }
}
