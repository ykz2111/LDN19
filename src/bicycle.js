import * as THREE from 'three';
import { terrainY } from './coords.js';
import { batchFittings, brakeCable, silhouette, steerCockpit } from './vehicleKit.js';

const UP = new THREE.Vector3(0, 1, 0);
const makePoint = (x, y, z) => new THREE.Vector3(x, y, z);

function rod(parent, geometry, material, a, b, radius) {
  const direction = new THREE.Vector3().subVectors(b, a);
  const mesh = new THREE.Mesh(geometry, material);
  mesh.position.copy(a).add(b).multiplyScalar(0.5);
  mesh.quaternion.setFromUnitVectors(UP, direction.clone().normalize());
  mesh.scale.set(radius, direction.length(), radius);
  parent.add(mesh);
  return mesh;
}

function makeWheel(parent, z, tireGeometry, treadGeometry, rimGeometry, spokeGeometry, hubGeometry, discGeometry, tire, treadMat, steel) {
  const wheel = new THREE.Group();
  wheel.position.set(0, 0.39, z);

  const tyre = new THREE.Mesh(tireGeometry, tire);
  tyre.rotation.y = Math.PI / 2;
  wheel.add(tyre);
  for (const gx of [-0.016, 0.016]) {
    const groove = new THREE.Mesh(treadGeometry, treadMat);
    groove.position.x = gx;
    groove.rotation.y = Math.PI / 2;
    wheel.add(groove);
  }
  const rim = new THREE.Mesh(rimGeometry, steel);
  rim.rotation.y = Math.PI / 2;
  wheel.add(rim);

  for (let i = 0; i < 12; i++) {
    const angle = i * Math.PI / 6;
    const side = (i % 2 ? 1 : -1) * 0.032;
    rod(wheel, spokeGeometry, steel, makePoint(side, 0, 0), makePoint(0, Math.cos(angle) * 0.285, Math.sin(angle) * 0.285), 0.005);
  }

  const hub = new THREE.Mesh(hubGeometry, steel);
  hub.rotation.z = Math.PI / 2;
  wheel.add(hub);
  const disc = new THREE.Mesh(discGeometry, steel);
  disc.position.x = -0.048;
  disc.rotation.z = Math.PI / 2;
  wheel.add(disc);
  batchFittings(wheel);
  parent.add(wheel);
  return wheel;
}

export class Bicycle {
  constructor(root, camera) {
    this.root = root;
    this.camera = camera;
    this.rackX = 8.55;
    this.rackS = 34;
    this.x = this.rackX;
    this.s = this.rackS;
    this.yaw = 0;
    this.speed = 0;
    this.steer = 0;
    this.wheelSpin = 0;
    this.mounted = false;

    const frame = new THREE.MeshStandardMaterial({ color: 0x9d3428, roughness: 0.42, metalness: 0.48 });
    const tire = new THREE.MeshStandardMaterial({ color: 0x171a1d, roughness: 0.94, metalness: 0.02 });
    const treadMat = new THREE.MeshStandardMaterial({ color: 0x2a2f34, roughness: 0.96, metalness: 0.02 });
    const steel = new THREE.MeshStandardMaterial({ color: 0xb8c0c5, roughness: 0.3, metalness: 0.85 });
    const darkMetal = new THREE.MeshStandardMaterial({ color: 0x2c3238, roughness: 0.46, metalness: 0.65 });
    const saddle = new THREE.MeshStandardMaterial({ color: 0x202326, roughness: 0.83, metalness: 0.02 });
    const reflector = new THREE.MeshStandardMaterial({ color: 0xffd54a, emissive: 0xfff0c4, emissiveIntensity: 0.3, roughness: 0.25 });
    const tailLampMat = new THREE.MeshStandardMaterial({ color: 0xbb1d24, emissive: 0xff2620, emissiveIntensity: 0.35, roughness: 0.25 });
    this.materials = { frame, tire, reflector, tailLampMat };
    const tube = new THREE.CylinderGeometry(1, 1, 1, 20);
    const tireGeometry = new THREE.TorusGeometry(0.34, 0.045, 16, 48);
    const treadGeometry = new THREE.TorusGeometry(0.384, 0.004, 5, 48);
    const rimGeometry = new THREE.TorusGeometry(0.292, 0.012, 12, 48);
    const spokeGeometry = new THREE.CylinderGeometry(1, 1, 1, 8);
    const hubGeometry = new THREE.CylinderGeometry(0.05, 0.05, 0.14, 20);
    const discGeometry = new THREE.CylinderGeometry(0.095, 0.095, 0.008, 20);
    const seatGeometry = new THREE.BoxGeometry(0.42, 0.09, 0.18);
    const pedalGeometry = new THREE.BoxGeometry(0.22, 0.042, 0.095);

    const spawnY = terrainY(this.rackX, this.rackS);
    this.rack = new THREE.Group();
    this.rack.position.set(this.rackX, spawnY, -this.rackS);
    root.add(this.rack);
    for (const z of [-0.53, 0.53]) {
      for (const x of [-0.42, 0.42]) {
        rod(this.rack, tube, steel, makePoint(x, 0.04, z), makePoint(x, 0.82, z), 0.035);
      }
      rod(this.rack, tube, steel, makePoint(-0.42, 0.82, z), makePoint(0.42, 0.82, z), 0.035);
    }
    rod(this.rack, tube, steel, makePoint(-0.42, 0.04, -0.53), makePoint(-0.42, 0.04, 0.53), 0.035);
    rod(this.rack, tube, steel, makePoint(0.42, 0.04, -0.53), makePoint(0.42, 0.04, 0.53), 0.035);
    // Parked companion bikes at Olympic Way cycle stands (single-draw silhouettes + ground contact)
    const contactMat = new THREE.MeshBasicMaterial({
      color: 0x0b0f14, transparent: true, opacity: 0.26, depthWrite: false
    });
    const contactGeo = new THREE.PlaneGeometry(0.36, 1.92).rotateX(-Math.PI / 2);
    const wheelSil = new THREE.TorusGeometry(0.34, 0.044, 8, 20).rotateY(Math.PI / 2);
    for (const [px, ps, pyaw, pcol] of [[-15.35, 199.2, 0.06, 0x1f4e3d], [14.95, 300.2, -0.08, 0x2b4c6f]]) {
      const parked = silhouette([
        [wheelSil, 0x181b1e, 0, 0.385, -0.78],
        [wheelSil, 0x181b1e, 0, 0.385, 0.72],
        [new THREE.BoxGeometry(0.055, 0.52, 0.065), pcol, 0, 0.66, 0.2],
        [new THREE.BoxGeometry(0.055, 0.055, 0.66), pcol, 0, 0.92, -0.08],
        [new THREE.BoxGeometry(0.055, 0.62, 0.06), pcol, 0, 0.64, -0.22],
        [new THREE.BoxGeometry(0.05, 0.56, 0.05), 0xb0b8be, 0, 0.68, -0.58],
        [new THREE.BoxGeometry(0.62, 0.04, 0.04), 0xb0b8be, 0, 1.1, -0.44],
        [new THREE.BoxGeometry(0.16, 0.07, 0.32), 0x202326, 0, 1.11, 0.22]
      ]);
      const py = terrainY(px, ps);
      parked.position.set(px - this.rackX, py - spawnY, -(ps - this.rackS));
      parked.rotation.y = pyaw;
      parked.rotation.z = 0.045;
      const shade = new THREE.Mesh(contactGeo, contactMat);
      shade.position.set(px - this.rackX, py - spawnY + 0.018, -(ps - this.rackS));
      shade.rotation.y = pyaw;
      this.rack.add(parked, shade);
    }
    batchFittings(this.rack);

    this.bike = new THREE.Group();
    this.bike.position.set(this.x, spawnY, -this.s);
    root.add(this.bike);

    // Front steering assembly (fork, front wheel, handlebars, headlight, mudguard)
    this.frontFork = new THREE.Group();
    this.frontFork.position.set(0, 0, -0.4);
    this.bike.add(this.frontFork);
    this.frontWheel = makeWheel(this.frontFork, -0.42, tireGeometry, treadGeometry, rimGeometry, spokeGeometry, hubGeometry, discGeometry, tire, treadMat, steel);
    const headTop = makePoint(0, 0.99, 0.02);
    const headBottom = makePoint(0, 0.78, -0.02);
    const front = makePoint(0, 0.39, -0.42);
    for (const side of [-1, 1]) {
      rod(this.frontFork, tube, steel, makePoint(side * 0.055, 0.39, -0.42), makePoint(side * 0.038, 0.77, -0.02), 0.021);
      rod(this.frontFork, tube, saddle, makePoint(side * 0.34, 1.15, -0.02), makePoint(side * 0.52, 1.15, -0.02), 0.045);
      rod(this.frontFork, tube, steel, makePoint(side * 0.28, 1.13, -0.04), makePoint(side * 0.42, 1.11, -0.1), 0.012);
    }
    rod(this.frontFork, tube, steel, headTop, makePoint(0, 1.15, -0.02), 0.035);
    rod(this.frontFork, tube, steel, makePoint(-0.48, 1.15, -0.02), makePoint(0.48, 1.15, -0.02), 0.028);
    const reflectorMesh = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.06, 0.04), reflector);
    reflectorMesh.position.set(0, 0.92, -0.12);
    this.frontFork.add(reflectorMesh);
    brakeCable(this.frontFork, saddle, [-0.28, 1.13, -0.04], [-0.05, 0.95, -0.08], [-0.04, 0.74, -0.12]);
    batchFittings(this.frontFork);

    this.rearWheel = makeWheel(this.bike, 0.72, tireGeometry, treadGeometry, rimGeometry, spokeGeometry, hubGeometry, discGeometry, tire, treadMat, steel);

    const rear = makePoint(0, 0.39, 0.72);
    const bottom = makePoint(0, 0.39, 0.15);
    const seatTop = makePoint(0, 0.91, 0.24);
    const frameHeadTop = makePoint(0, 0.99, -0.38);
    const frameHeadBottom = makePoint(0, 0.78, -0.42);
    rod(this.bike, tube, frame, bottom, seatTop, 0.036);
    rod(this.bike, tube, frame, bottom, frameHeadBottom, 0.04);
    rod(this.bike, tube, frame, seatTop, frameHeadTop, 0.034);
    rod(this.bike, tube, frame, rear, bottom, 0.027);
    rod(this.bike, tube, frame, rear, seatTop, 0.027);
    rod(this.bike, tube, steel, frameHeadBottom, frameHeadTop, 0.05);
    rod(this.bike, tube, steel, makePoint(0, 0.9, 0.24), makePoint(0, 1.12, 0.24), 0.035);
    // Weld collars, caliper brakes, chain & rear cassette
    for (const [x, y, z, r] of [[0, 0.39, 0.15, 0.055], [0, 0.91, 0.24, 0.046], [0, 0.98, -0.38, 0.054]]) {
      const collar = new THREE.Mesh(hubGeometry, frame);
      collar.position.set(x, y, z);
      collar.scale.set(r / 0.05, 0.7, r / 0.05);
      this.bike.add(collar);
    }
    const cassette = new THREE.Mesh(discGeometry, darkMetal);
    cassette.position.set(0.06, 0.39, 0.72);
    cassette.rotation.z = Math.PI / 2;
    this.bike.add(cassette);
    rod(this.bike, tube, darkMetal, makePoint(0.065, 0.49, 0.15), makePoint(0.065, 0.44, 0.72), 0.008);
    rod(this.bike, tube, darkMetal, makePoint(0.065, 0.29, 0.15), makePoint(0.065, 0.34, 0.72), 0.008);
    brakeCable(this.bike, saddle, [0.05, 0.98, -0.38], [0.04, 0.93, 0.15], [0.03, 0.72, 0.48]);

    const seat = new THREE.Mesh(new THREE.BoxGeometry(0.17, 0.065, 0.34), saddle);
    seat.position.set(0, 1.16, 0.25);
    this.bike.add(seat);
    const bikeContact = new THREE.Mesh(contactGeo, contactMat);
    bikeContact.position.y = 0.018;
    this.bike.add(bikeContact);
    const tailLight = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.045, 0.035), tailLampMat);
    tailLight.position.set(0, 0.96, 0.34);
    this.bike.add(tailLight);

    // Animated crankset & pedals
    this.crankset = new THREE.Group();
    this.crankset.position.set(0, 0.39, 0.15);
    const chainring = new THREE.Mesh(new THREE.CylinderGeometry(0.105, 0.105, 0.012, 20), darkMetal);
    chainring.position.x = 0.065;
    chainring.rotation.z = Math.PI / 2;
    this.crankset.add(chainring);
    this.pedals = [];
    for (const side of [-1, 1]) {
      rod(this.crankset, tube, steel, makePoint(side * 0.075, 0, 0), makePoint(side * 0.075, 0, side * 0.175), 0.014);
      const pedal = new THREE.Mesh(pedalGeometry, saddle);
      pedal.position.set(side * 0.13, 0, side * 0.175);
      this.crankset.add(pedal);
      this.pedals.push(pedal);
    }
    this.bike.add(this.crankset);
    batchFittings(this.bike);

    // The rider's cockpit is parented to the camera, so it follows the first-person view.
    this.handlebars = new THREE.Group();
    this.handlebars.position.set(0, -0.52, -0.9);
    camera.add(this.handlebars);
    const barMetal = new THREE.MeshStandardMaterial({ color: 0x56616a, roughness: 0.42, metalness: 0.72 });
    const grip = new THREE.MeshStandardMaterial({ color: 0x15191c, roughness: 0.92, metalness: 0.02 });
    const barTube = new THREE.CylinderGeometry(1, 1, 1, 24);
    rod(this.handlebars, barTube, barMetal, makePoint(-0.57, 0, 0), makePoint(0.57, 0, 0), 0.032);
    rod(this.handlebars, barTube, grip, makePoint(-0.62, 0, 0), makePoint(-0.43, 0, 0), 0.055);
    rod(this.handlebars, barTube, grip, makePoint(0.43, 0, 0), makePoint(0.62, 0, 0), 0.055);
    rod(this.handlebars, barTube, barMetal, makePoint(0, -0.015, 0.02), makePoint(0, -0.34, 0.2), 0.045);
    for (const side of [-1, 1]) {
      rod(this.handlebars, barTube, barMetal, makePoint(side * 0.31, -0.015, 0.015), makePoint(side * 0.43, -0.16, 0.08), 0.018);
    }
    brakeCable(this.handlebars, grip, [-0.31, -0.02, 0.02], [-0.1, -0.16, 0.08], [-0.03, -0.34, 0.19]);
    brakeCable(this.handlebars, grip, [0.31, -0.02, 0.02], [0.1, -0.16, 0.08], [0.03, -0.34, 0.19]);
    batchFittings(this.handlebars);
    this.handlebars.visible = false;
    this.handlebarResources = [barTube, barMetal, grip];
  }

  setWeather(rain = 0, evening = false) {
    if (!this.materials) return;
    this.materials.frame.roughness = 0.42 - 0.16 * rain;
    this.materials.reflector.emissiveIntensity = evening || rain > 0.2 ? 2.4 : (this.mounted ? 0.9 : 0.25);
    this.materials.tailLampMat.emissiveIntensity = evening || rain > 0.2 ? 1.8 : 0.35;
  }

  near(x, s) {
    return !this.mounted && Math.hypot(x - this.x, s - this.s) < 2.5;
  }

  blocks(x, s) {
    if (this.mounted) return false;
    const nearRack = Math.abs(x - this.rackX) < 0.54 && Math.abs(s - this.rackS) < 0.76;
    const nearBike = Math.abs(x - this.x) < 0.55 && Math.abs(s - this.s) < 1.18;
    return nearRack || nearBike;
  }

  mount() {
    if (this.mounted) return null;
    this.mounted = true;
    this.speed = 0;
    this.steer = 0;
    this.bike.visible = false;
    this.handlebars.visible = true;
    return { x: this.x, s: this.s, yaw: this.yaw };
  }

  dismount(ground, canStand = () => true) {
    if (!this.mounted) return null;
    this.mounted = false;
    this.speed = 0;
    this.handlebars.visible = false;
    this.bike.position.set(this.x, ground, -this.s);
    this.bike.rotation.y = this.yaw;
    this.bike.visible = true;

    // Step clear of the frame, preferring the rider's right-hand side.
    const sideX = Math.cos(this.yaw) * 1.3;
    const sideS = -Math.sin(this.yaw) * 1.3;
    for (const side of [1, -1]) {
      const x = this.x + sideX * side;
      const s = this.s + sideS * side;
      if (canStand(x, s)) return { x, s, yaw: this.yaw };
    }
    return { x: this.x, s: this.s, yaw: this.yaw };
  }

  update(dt, pedal, brake, steer, yaw, canRide) {
    if (!this.mounted) return;
    this.yaw = yaw;
    pedal = Math.max(0, Math.min(1, pedal));
    brake = Math.max(0, Math.min(1, brake));
    this.steer = Math.max(-1, Math.min(1, steer));

    if (pedal > 0.08) this.speed = Math.min(8, this.speed + 3.2 * pedal * dt);
    else if (brake > 0.08) this.speed = Math.max(0, this.speed - 9 * brake * dt);
    else this.speed = Math.max(0, this.speed - 0.22 * dt);

    if (this.speed > 0.12) this.yaw += this.steer * dt * (0.34 + this.speed * 0.075);
    steerCockpit(this.handlebars, this.steer, this.speed, brake, this.wheelSpin, dt, -0.52);
    this.frontFork.rotation.y = -this.steer * 0.34;
    if (this.materials?.tailLampMat) {
      this.materials.tailLampMat.emissiveIntensity = brake > 0.08 ? 3.0 : 0.45;
    }

    const distance = this.speed * dt;
    const substeps = Math.max(1, Math.ceil(distance / 0.22));
    const step = distance / substeps;
    let travelled = 0;
    for (let i = 0; i < substeps; i++) {
      const nx = this.x + Math.sin(this.yaw) * step;
      const ns = this.s + Math.cos(this.yaw) * step;
      if (!canRide(nx, ns, this.yaw)) {
        this.speed = 0;
        break;
      }
      this.x = nx;
      this.s = ns;
      travelled += step;
    }
    this.wheelSpin += travelled / 0.34;
    this.frontWheel.rotation.x = this.wheelSpin;
    this.rearWheel.rotation.x = this.wheelSpin;
    this.crankset.rotation.x = this.wheelSpin * 0.55;
    for (const pedal of this.pedals) pedal.rotation.x = -this.crankset.rotation.x;
  }

  dispose() {
    this.camera.remove(this.handlebars);
    this.handlebars.traverse(object => {
      object.geometry?.dispose();
      if (object.material) {
        for (const material of Array.isArray(object.material) ? object.material : [object.material]) material.dispose();
      }
    });
  }
}
