import * as THREE from 'three';
import { terrainY } from './coords.js';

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

function makeWheel(parent, z, tireGeometry, rimGeometry, spokeGeometry, hubGeometry, tire, steel) {
  const wheel = new THREE.Group();
  wheel.position.set(0, 0.39, z);

  const tyre = new THREE.Mesh(tireGeometry, tire);
  tyre.rotation.y = Math.PI / 2;
  wheel.add(tyre);
  const rim = new THREE.Mesh(rimGeometry, steel);
  rim.rotation.y = Math.PI / 2;
  wheel.add(rim);

  for (let i = 0; i < 8; i++) {
    const angle = i * Math.PI / 4;
    rod(wheel, spokeGeometry, steel, makePoint(0, 0, 0), makePoint(0, Math.cos(angle) * 0.285, Math.sin(angle) * 0.285), 0.006);
  }

  const hub = new THREE.Mesh(hubGeometry, steel);
  hub.rotation.z = Math.PI / 2;
  wheel.add(hub);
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

    const frame = new THREE.MeshStandardMaterial({ color: 0x9d3428, roughness: 0.48, metalness: 0.42 });
    const tire = new THREE.MeshStandardMaterial({ color: 0x171a1d, roughness: 0.94, metalness: 0.02 });
    const steel = new THREE.MeshStandardMaterial({ color: 0xb8c0c5, roughness: 0.34, metalness: 0.82 });
    const saddle = new THREE.MeshStandardMaterial({ color: 0x202326, roughness: 0.83, metalness: 0.02 });
    const reflector = new THREE.MeshBasicMaterial({ color: 0xffd54a });
    const tube = new THREE.CylinderGeometry(1, 1, 1, 20);
    const tireGeometry = new THREE.TorusGeometry(0.34, 0.045, 16, 48);
    const rimGeometry = new THREE.TorusGeometry(0.292, 0.012, 12, 48);
    const spokeGeometry = new THREE.CylinderGeometry(1, 1, 1, 10);
    const hubGeometry = new THREE.CylinderGeometry(0.05, 0.05, 0.16, 20);
    const seatGeometry = new THREE.BoxGeometry(0.42, 0.09, 0.18);
    const pedalGeometry = new THREE.BoxGeometry(0.22, 0.055, 0.09);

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

    this.bike = new THREE.Group();
    this.bike.position.set(this.x, spawnY, -this.s);
    root.add(this.bike);
    this.frontWheel = makeWheel(this.bike, -0.82, tireGeometry, rimGeometry, spokeGeometry, hubGeometry, tire, steel);
    this.rearWheel = makeWheel(this.bike, 0.72, tireGeometry, rimGeometry, spokeGeometry, hubGeometry, tire, steel);

    const rear = makePoint(0, 0.39, 0.72);
    const bottom = makePoint(0, 0.39, 0.15);
    const seatTop = makePoint(0, 0.91, 0.24);
    const headTop = makePoint(0, 0.99, -0.38);
    const headBottom = makePoint(0, 0.78, -0.42);
    const front = makePoint(0, 0.39, -0.82);
    rod(this.bike, tube, frame, bottom, seatTop, 0.036);
    rod(this.bike, tube, frame, bottom, headBottom, 0.04);
    rod(this.bike, tube, frame, seatTop, headTop, 0.034);
    rod(this.bike, tube, frame, rear, bottom, 0.027);
    rod(this.bike, tube, frame, rear, seatTop, 0.027);
    rod(this.bike, tube, steel, headBottom, headTop, 0.05);
    rod(this.bike, tube, steel, headBottom, front, 0.035);
    rod(this.bike, tube, steel, makePoint(0, 0.9, 0.24), makePoint(0, 1.12, 0.24), 0.035);

    const seat = new THREE.Mesh(seatGeometry, saddle);
    seat.position.set(0, 1.17, 0.24);
    this.bike.add(seat);
    rod(this.bike, tube, steel, headTop, makePoint(0, 1.15, -0.42), 0.035);
    rod(this.bike, tube, steel, makePoint(-0.48, 1.15, -0.42), makePoint(0.48, 1.15, -0.42), 0.028);
    for (const side of [-1, 1]) {
      rod(this.bike, tube, saddle, makePoint(side * 0.34, 1.15, -0.42), makePoint(side * 0.52, 1.15, -0.42), 0.045);
      const pedal = new THREE.Mesh(pedalGeometry, saddle);
      pedal.position.set(side * 0.13, 0.39, 0.15 + side * 0.18);
      this.bike.add(pedal);
    }
    const reflectorMesh = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.06, 0.025), reflector);
    reflectorMesh.position.set(0, 0.39, -1.18);
    this.bike.add(reflectorMesh);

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
    this.handlebars.visible = false;
    this.handlebarResources = [barTube, barMetal, grip];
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
    steer = Math.max(-1, Math.min(1, steer));
    this.steer += (steer - this.steer) * (1 - Math.exp(-dt * 14));

    if (brake > 0.08) this.speed = Math.max(0, this.speed - 9.5 * brake * dt);
    else if (pedal > 0.08) this.speed = Math.min(7.2, this.speed + 3.6 * pedal * dt);
    else this.speed = Math.max(0, this.speed - 0.58 * dt);

    if (this.speed > 0.12) this.yaw += this.steer * dt * (0.3 + this.speed * 0.066);
    this.handlebars.rotation.y = -this.steer * 0.28;
    this.frontWheel.rotation.y = this.steer * 0.34;

    const distance = this.speed * dt;
    const substeps = Math.max(1, Math.ceil(distance / 0.22));
    const step = distance / substeps;
    let travelled = 0;
    for (let i = 0; i < substeps; i++) {
      const nx = this.x + Math.sin(this.yaw) * step;
      const ns = this.s + Math.cos(this.yaw) * step;
      if (canRide(nx, ns, this.yaw)) {
        this.x = nx;
        this.s = ns;
        travelled += step;
        continue;
      }
      const dx = nx - this.x, ds = ns - this.s;
      const canX = canRide(nx, this.s, this.yaw), canS = canRide(this.x, ns, this.yaw);
      if (canX && (!canS || Math.abs(dx) >= Math.abs(ds))) {
        this.x = nx;
        travelled += Math.abs(dx);
      } else if (canS) {
        this.s = ns;
        travelled += Math.abs(ds);
      } else {
        this.speed = 0;
        break;
      }
    }
    this.wheelSpin += travelled / 0.34;
    this.frontWheel.rotation.x = this.wheelSpin;
    this.rearWheel.rotation.x = this.wheelSpin;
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
