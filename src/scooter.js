// Shared e-scooters arrived in Wembley in June 2021. They stay rideable in the
// live world; the streetscape around them is still the early-November 2019 scene.
import * as THREE from 'three';
import { terrainY } from './coords.js';

const UP = new THREE.Vector3(0, 1, 0);
const V = (x, y, z) => new THREE.Vector3(x, y, z);

function rod(parent, geometry, material, a, b, radius) {
  const direction = new THREE.Vector3().subVectors(b, a);
  const mesh = new THREE.Mesh(geometry, material);
  mesh.position.copy(a).add(b).multiplyScalar(0.5);
  mesh.quaternion.setFromUnitVectors(UP, direction.clone().normalize());
  mesh.scale.set(radius, direction.length(), radius);
  parent.add(mesh);
  return mesh;
}

function buildScooter(parent, shared) {
  const group = new THREE.Group();
  const { tube, tyre, hub, deck, green, dark, metal, reflectorMaterial } = shared;
  for (const z of [-0.48, 0.48]) {
    const wheel = new THREE.Group();
    wheel.position.set(0, 0.19, z);
    const tire = new THREE.Mesh(tyre, dark);
    tire.rotation.y = Math.PI / 2;
    wheel.add(tire);
    const axle = new THREE.Mesh(hub, metal);
    axle.rotation.z = Math.PI / 2;
    wheel.add(axle);
    group.add(wheel);
    if (z < 0) group.userData.frontWheel = wheel;
    else group.userData.rearWheel = wheel;
  }

  const platform = new THREE.Mesh(deck, dark);
  platform.position.set(0, 0.29, 0.05);
  group.add(platform);
  const gripTape = new THREE.Mesh(shared.gripGeometry, shared.gripMaterial);
  gripTape.position.set(0, 0.36, 0.05);
  group.add(gripTape);
  rod(group, tube, metal, V(0, 0.27, -0.47), V(0, 1.04, -0.49), 0.035);
  rod(group, tube, green, V(0, 0.32, -0.43), V(0, 0.64, -0.44), 0.065);
  rod(group, tube, metal, V(0, 1.04, -0.49), V(0, 1.12, -0.49), 0.035);
  rod(group, tube, dark, V(-0.34, 1.12, -0.49), V(0.34, 1.12, -0.49), 0.027);
  rod(group, tube, green, V(-0.43, 1.12, -0.49), V(-0.3, 1.12, -0.49), 0.045);
  rod(group, tube, green, V(0.3, 1.12, -0.49), V(0.43, 1.12, -0.49), 0.045);

  const display = new THREE.Mesh(shared.display, dark);
  display.position.set(0, 1.16, -0.49);
  group.add(display);
  const rearLight = new THREE.Mesh(shared.reflectorGeometry, reflectorMaterial);
  rearLight.position.set(0, 0.39, 0.56);
  group.add(rearLight);
  const fender = new THREE.Mesh(shared.fender, green);
  fender.position.set(0, 0.36, -0.47);
  group.add(fender);
  const kickstand = new THREE.Mesh(shared.stand, metal);
  kickstand.position.set(0.12, 0.17, 0.2);
  kickstand.rotation.z = -0.25;
  group.add(kickstand);
  parent.add(group);
  return group;
}

export class ScooterFleet {
  constructor(root, camera) {
    this.root = root;
    this.camera = camera;
    this.items = [];
    this.rider = null;
    this.steer = 0;
    this.wheelSpin = 0;
    this.mounted = false;

    const shared = {
      tube: new THREE.CylinderGeometry(1, 1, 1, 20),
      tyre: new THREE.TorusGeometry(0.16, 0.043, 14, 36),
      hub: new THREE.CylinderGeometry(0.045, 0.045, 0.16, 20),
      deck: new THREE.BoxGeometry(0.28, 0.12, 0.94),
      gripGeometry: new THREE.BoxGeometry(0.22, 0.035, 0.7),
      display: new THREE.BoxGeometry(0.16, 0.06, 0.12),
      reflectorGeometry: new THREE.BoxGeometry(0.12, 0.07, 0.04),
      fender: new THREE.BoxGeometry(0.16, 0.09, 0.28),
      stand: new THREE.BoxGeometry(0.035, 0.32, 0.035),
      green: new THREE.MeshStandardMaterial({ color: 0x9acb2c, roughness: 0.52, metalness: 0.18 }),
      dark: new THREE.MeshStandardMaterial({ color: 0x202528, roughness: 0.82, metalness: 0.12 }),
      metal: new THREE.MeshStandardMaterial({ color: 0x9ba4a8, roughness: 0.3, metalness: 0.82 }),
      reflectorMaterial: new THREE.MeshBasicMaterial({ color: 0xff5045 }),
      gripMaterial: new THREE.MeshStandardMaterial({ color: 0x444a48, roughness: 0.94 })
    };
    // No logos: a restrained shared-mobility silhouette with a lime-green stem accent.
    for (const [x, s, yaw] of [[-5.6, 32, 0], [6.8, 151, Math.PI], [-6.8, 302, 0.12]]) {
      const group = buildScooter(root, shared);
      const item = { group, x, s, yaw, speed: 0 };
      group.position.set(x, terrainY(x, s), -s);
      group.rotation.y = yaw;
      this.items.push(item);
    }

    this.handlebars = new THREE.Group();
    this.handlebars.position.set(0, -0.48, -0.88);
    camera.add(this.handlebars);
    const cockpitTube = new THREE.CylinderGeometry(1, 1, 1, 20);
    const cockpitMetal = new THREE.MeshStandardMaterial({ color: 0x858e91, roughness: 0.35, metalness: 0.72 });
    const cockpitGrip = new THREE.MeshStandardMaterial({ color: 0x24292a, roughness: 0.9 });
    rod(this.handlebars, cockpitTube, cockpitMetal, V(-0.43, 0, 0), V(0.43, 0, 0), 0.027);
    rod(this.handlebars, cockpitTube, cockpitGrip, V(-0.5, 0, 0), V(-0.34, 0, 0), 0.048);
    rod(this.handlebars, cockpitTube, cockpitGrip, V(0.34, 0, 0), V(0.5, 0, 0), 0.048);
    rod(this.handlebars, cockpitTube, cockpitMetal, V(0, 0, 0.03), V(0, -0.32, 0.18), 0.04);
    this.handlebars.visible = false;
  }

  near(x, s) {
    if (this.rider) return null;
    let best = null, distance = 2.5;
    for (const item of this.items) {
      const d = Math.hypot(item.x - x, item.s - s);
      if (d < distance) { distance = d; best = item; }
    }
    return best;
  }

  blocks(x, s) {
    for (const item of this.items) {
      if (item === this.rider) continue;
      const ex = Math.abs(Math.cos(item.yaw)) * 0.26 + Math.abs(Math.sin(item.yaw)) * 0.58;
      const es = Math.abs(Math.sin(item.yaw)) * 0.26 + Math.abs(Math.cos(item.yaw)) * 0.58;
      if (Math.abs(x - item.x) < ex && Math.abs(s - item.s) < es) return true;
    }
    return false;
  }

  mount(x, s) {
    const item = this.near(x, s);
    if (!item) return null;
    this.rider = item;
    this.mounted = true;
    this.steer = 0;
    item.speed = 0;
    item.group.visible = false;
    this.handlebars.visible = true;
    return { x: item.x, s: item.s, yaw: item.yaw };
  }

  dismount(ground, canStand = () => true) {
    if (!this.rider) return null;
    const item = this.rider;
    item.speed = 0;
    item.group.position.set(item.x, ground, -item.s);
    item.group.rotation.y = item.yaw;
    item.group.visible = true;
    this.handlebars.visible = false;
    this.rider = null;
    this.mounted = false;
    const sideX = Math.cos(item.yaw) * 1.1;
    const sideS = -Math.sin(item.yaw) * 1.1;
    for (const side of [1, -1]) {
      const x = item.x + sideX * side, s = item.s + sideS * side;
      if (canStand(x, s)) return { x, s, yaw: item.yaw };
    }
    return { x: item.x, s: item.s, yaw: item.yaw };
  }

  update(dt, throttle, brake, steer, yaw, canRide) {
    if (!this.rider) return;
    const item = this.rider;
    item.yaw = yaw;
    throttle = Math.max(0, Math.min(1, throttle));
    brake = Math.max(0, Math.min(1, brake));
    steer = Math.max(-1, Math.min(1, steer));
    this.steer += (steer - this.steer) * (1 - Math.exp(-dt * 16));

    if (brake > 0.06) item.speed = Math.max(0, item.speed - 9.5 * brake * dt);
    else if (throttle > 0.06) item.speed = Math.min(5.8, item.speed + 3.3 * throttle * dt);
    else item.speed = Math.max(0, item.speed - 0.65 * dt);

    if (item.speed > 0.1) item.yaw += this.steer * dt * (0.28 + item.speed * 0.06);
    this.handlebars.rotation.y = -this.steer * 0.24;
    const distance = item.speed * dt;
    const substeps = Math.max(1, Math.ceil(distance / 0.18));
    const step = distance / substeps;
    let travelled = 0;
    for (let i = 0; i < substeps; i++) {
      const x = item.x + Math.sin(item.yaw) * step;
      const s = item.s + Math.cos(item.yaw) * step;
      if (canRide(x, s, item.yaw)) {
        item.x = x;
        item.s = s;
        travelled += step;
        continue;
      }
      const dx = x - item.x, ds = s - item.s;
      const canX = canRide(x, item.s, item.yaw), canS = canRide(item.x, s, item.yaw);
      if (canX && (!canS || Math.abs(dx) >= Math.abs(ds))) {
        item.x = x;
        travelled += Math.abs(dx);
      } else if (canS) {
        item.s = s;
        travelled += Math.abs(ds);
      } else {
        item.speed = 0;
        break;
      }
    }
    this.wheelSpin += travelled / 0.16;
    for (const wheel of [item.group.userData.frontWheel, item.group.userData.rearWheel]) {
      wheel.rotation.x = this.wheelSpin;
    }
  }

  get x() { return this.rider?.x ?? 0; }
  get s() { return this.rider?.s ?? 0; }
  get yaw() { return this.rider?.yaw ?? 0; }
  get speed() { return this.rider?.speed ?? 0; }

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
