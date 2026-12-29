// Shared e-scooters arrived in Wembley in June 2021. They stay rideable in the
// live world; the streetscape around them is still the early-November 2019 scene.
import * as THREE from 'three';
import { terrainY } from './coords.js';
import { batchFittings, brakeCable, silhouette, steerCockpit } from './vehicleKit.js';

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
  const { tube, tyre, tread, hub, brakeDisc, deck, green, dark, metal, headLightMat, tailLightMat, reflectorMaterial, amberMat, gripMaterial } = shared;
  const frontFork = new THREE.Group();
  frontFork.position.set(0, 0, -0.48);
  group.add(frontFork);
  group.userData.frontFork = frontFork;

  for (const z of [-0.48, 0.48]) {
    const wheel = new THREE.Group();
    wheel.position.set(0, 0.19, z < 0 ? 0 : z);
    const tire = new THREE.Mesh(tyre, dark);
    tire.rotation.y = Math.PI / 2;
    wheel.add(tire);
    for (const gx of [-0.018, 0.018]) {
      const groove = new THREE.Mesh(tread, gripMaterial);
      groove.position.x = gx;
      groove.rotation.y = Math.PI / 2;
      wheel.add(groove);
    }
    const rim = new THREE.Mesh(shared.rim, metal);
    rim.rotation.y = Math.PI / 2;
    wheel.add(rim);
    const axle = new THREE.Mesh(hub, metal);
    axle.rotation.z = Math.PI / 2;
    wheel.add(axle);
    const rotor = new THREE.Mesh(brakeDisc, metal);
    rotor.position.x = -0.055;
    rotor.rotation.z = Math.PI / 2;
    wheel.add(rotor);
    batchFittings(wheel);
    if (z < 0) {
      frontFork.add(wheel);
      group.userData.frontWheel = wheel;
    } else {
      group.add(wheel);
      group.userData.rearWheel = wheel;
    }
  }

  // Fork legs + front mudguard + folding stem assembly
  for (const side of [-1, 1]) {
    rod(frontFork, tube, dark, V(side * 0.068, 0.19, 0), V(side * 0.052, 0.37, 0.01), 0.014);
    const refl = new THREE.Mesh(shared.sideReflector, amberMat);
    refl.position.set(side * 0.078, 0.27, 0);
    frontFork.add(refl);
  }
  const frontFender = new THREE.Mesh(shared.fender, green);
  frontFender.position.set(0, 0.36, 0.02);
  frontFork.add(frontFender);

  // Steering stem, folding collar latch, handlebars, bell, brake levers & cable
  rod(frontFork, tube, metal, V(0, 0.34, 0.01), V(0, 1.04, -0.01), 0.032);
  rod(frontFork, tube, green, V(0, 0.36, 0.03), V(0, 0.66, 0.02), 0.056);
  const clampCollar = new THREE.Mesh(shared.collar, dark);
  clampCollar.position.set(0, 0.39, 0.03);
  frontFork.add(clampCollar);
  rod(frontFork, tube, metal, V(0, 1.04, -0.01), V(0, 1.12, -0.01), 0.032);
  rod(frontFork, tube, dark, V(-0.34, 1.12, -0.01), V(0.34, 1.12, -0.01), 0.025);
  rod(frontFork, tube, green, V(-0.43, 1.12, -0.01), V(-0.3, 1.12, -0.01), 0.044);
  rod(frontFork, tube, green, V(0.3, 1.12, -0.01), V(0.43, 1.12, -0.01), 0.044);
  for (const side of [-1, 1]) {
    rod(frontFork, tube, metal, V(side * 0.24, 1.10, -0.02), V(side * 0.34, 1.08, -0.06), 0.011);
  }
  brakeCable(frontFork, dark, [-0.24, 1.10, -0.02], [-0.07, 0.96, -0.04], [-0.05, 0.42, 0.03]);

  const headLight = new THREE.Mesh(shared.headLamp, headLightMat);
  headLight.position.set(0, 1.07, -0.048);
  frontFork.add(headLight);
  const display = new THREE.Mesh(shared.display, dark);
  display.position.set(0, 1.16, -0.01);
  frontFork.add(display);
  const batteryBar = new THREE.Mesh(shared.batteryBar, shared.batteryMat);
  batteryBar.position.set(0, 1.192, -0.01);
  frontFork.add(batteryBar);

  // Layered deck with bevelled grip pad, wear rail and rear mudguard
  const chassis = new THREE.Group();
  const platform = new THREE.Mesh(deck, dark);
  platform.position.set(0, 0.27, 0.04);
  chassis.add(platform);
  const deckTrim = new THREE.Mesh(shared.deckTrim, green);
  deckTrim.position.set(0, 0.285, 0.04);
  chassis.add(deckTrim);
  const gripTape = new THREE.Mesh(shared.gripGeometry, gripMaterial);
  gripTape.position.set(0, 0.335, 0.04);
  chassis.add(gripTape);
  rod(chassis, tube, dark, V(0, 0.27, -0.43), V(0, 0.34, -0.47), 0.045);

  const rearFender = new THREE.Mesh(shared.rearFender, dark);
  rearFender.position.set(0, 0.36, 0.49);
  rearFender.rotation.x = 0.25;
  chassis.add(rearFender);
  const rearLight = new THREE.Mesh(shared.reflectorGeometry, tailLightMat);
  rearLight.position.set(0, 0.37, 0.59);
  chassis.add(rearLight);
  const rearReflector = new THREE.Mesh(shared.reflectorGeometry, reflectorMaterial);
  rearReflector.position.set(0, 0.31, 0.59);
  rearReflector.scale.set(0.85, 0.65, 1);
  chassis.add(rearReflector);
  const kickstand = new THREE.Mesh(shared.stand, metal);
  kickstand.position.set(0.12, 0.16, 0.2);
  kickstand.rotation.z = -0.25;
  chassis.add(kickstand);

  batchFittings(chassis);
  batchFittings(frontFork);
  group.add(chassis);
  const lod = new THREE.LOD();
  lod.addLevel(group, 0);
  lod.addLevel(shared.distantMesh.clone(), 34, 0.15);
  lod.addLevel(new THREE.Group(), 145, 0.12);
  lod.userData = group.userData;
  lod.userData.tailLightMat = tailLightMat;
  lod.userData.headLightMat = headLightMat;
  parent.add(lod);
  return lod;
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
      tread: new THREE.TorusGeometry(0.201, 0.004, 5, 36),
      rim: new THREE.TorusGeometry(0.118, 0.011, 8, 28),
      hub: new THREE.CylinderGeometry(0.045, 0.045, 0.16, 20),
      brakeDisc: new THREE.CylinderGeometry(0.088, 0.088, 0.008, 20),
      deck: new THREE.BoxGeometry(0.26, 0.095, 0.92),
      deckTrim: new THREE.BoxGeometry(0.28, 0.032, 0.88),
      collar: new THREE.BoxGeometry(0.11, 0.09, 0.12),
      gripGeometry: new THREE.BoxGeometry(0.22, 0.025, 0.72),
      display: new THREE.BoxGeometry(0.16, 0.055, 0.12),
      batteryBar: new THREE.BoxGeometry(0.09, 0.01, 0.03),
      headLamp: new THREE.BoxGeometry(0.075, 0.045, 0.04),
      reflectorGeometry: new THREE.BoxGeometry(0.11, 0.055, 0.03),
      sideReflector: new THREE.BoxGeometry(0.015, 0.035, 0.065),
      fender: new THREE.BoxGeometry(0.14, 0.075, 0.26),
      rearFender: new THREE.BoxGeometry(0.14, 0.055, 0.28),
      stand: new THREE.BoxGeometry(0.032, 0.3, 0.032),
      green: new THREE.MeshStandardMaterial({ color: 0x9acb2c, roughness: 0.48, metalness: 0.22 }),
      dark: new THREE.MeshStandardMaterial({ color: 0x202528, roughness: 0.76, metalness: 0.16 }),
      metal: new THREE.MeshStandardMaterial({ color: 0x9ba4a8, roughness: 0.3, metalness: 0.82 }),
      headLightMat: new THREE.MeshStandardMaterial({ color: 0xf4f7fa, emissive: 0xfff3d6, emissiveIntensity: 0.25, roughness: 0.18 }),
      tailLightMat: new THREE.MeshStandardMaterial({ color: 0xc22026, emissive: 0xff2b22, emissiveIntensity: 0.3, roughness: 0.25 }),
      reflectorMaterial: new THREE.MeshBasicMaterial({ color: 0xff5045 }),
      amberMat: new THREE.MeshStandardMaterial({ color: 0xe68a1c, roughness: 0.35, metalness: 0.1 }),
      batteryMat: new THREE.MeshBasicMaterial({ color: 0x6ce87a, toneMapped: false }),
      gripMaterial: new THREE.MeshStandardMaterial({ color: 0x353b3a, roughness: 0.94 }),
      distantMesh: silhouette([
        [new THREE.BoxGeometry(0.26, 0.1, 0.94), 0x202528, 0, 0.27, 0.04],
        [new THREE.BoxGeometry(0.06, 0.85, 0.06), 0x9acb2c, 0, 0.7, -0.47],
        [new THREE.BoxGeometry(0.68, 0.05, 0.05), 0x202528, 0, 1.12, -0.48],
        [new THREE.CylinderGeometry(0.19, 0.19, 0.08, 10).rotateZ(Math.PI / 2), 0x1c2023, 0, 0.19, -0.48],
        [new THREE.CylinderGeometry(0.19, 0.19, 0.08, 10).rotateZ(Math.PI / 2), 0x1c2023, 0, 0.19, 0.48]
      ])
    };
    this.shared = shared;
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
    const cockpitAccent = new THREE.MeshStandardMaterial({ color: 0x9acb2c, roughness: 0.45, metalness: 0.2 });
    rod(this.handlebars, cockpitTube, cockpitMetal, V(-0.43, 0, 0), V(0.43, 0, 0), 0.027);
    rod(this.handlebars, cockpitTube, cockpitGrip, V(-0.5, 0, 0), V(-0.34, 0, 0), 0.048);
    rod(this.handlebars, cockpitTube, cockpitGrip, V(0.34, 0, 0), V(0.5, 0, 0), 0.048);
    rod(this.handlebars, cockpitTube, cockpitMetal, V(0, 0, 0.03), V(0, -0.32, 0.18), 0.04);
    for (const side of [-1, 1]) {
      rod(this.handlebars, cockpitTube, cockpitMetal, V(side * 0.28, -0.02, -0.03), V(side * 0.42, -0.03, -0.08), 0.013);
      rod(this.handlebars, cockpitTube, cockpitAccent, V(side * 0.33, 0.02, 0), V(side * 0.35, 0.02, 0), 0.048);
    }
    const stemDisplay = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.045, 0.09), cockpitGrip);
    stemDisplay.position.set(0, 0.04, 0.01);
    const stemLed = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.01, 0.03), shared.batteryMat);
    stemLed.position.set(0, 0.065, 0.01);
    this.handlebars.add(stemDisplay, stemLed);
    brakeCable(this.handlebars, cockpitGrip, [-0.28, -0.02, -0.03], [-0.07, -0.11, 0.03], [-0.03, -0.3, 0.15]);
    brakeCable(this.handlebars, cockpitGrip, [0.28, -0.02, -0.03], [0.07, -0.11, 0.03], [0.03, -0.3, 0.15]);
    batchFittings(this.handlebars);
    this.handlebars.visible = false;
  }

  setWeather(rain = 0, evening = false) {
    if (!this.shared) return;
    this.shared.dark.roughness = 0.76 - 0.25 * rain;
    this.shared.headLightMat.emissiveIntensity = evening || rain > 0.2 ? 2.6 : (this.mounted ? 1.1 : 0.2);
    this.shared.tailLightMat.emissiveIntensity = evening || rain > 0.2 ? 1.8 : 0.3;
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
    this.steer = Math.max(-1, Math.min(1, steer));

    if (brake > 0.06) item.speed = Math.max(0, item.speed - 8.5 * brake * dt);
    else if (throttle > 0.06) item.speed = Math.min(6.3, item.speed + 2.7 * throttle * dt);
    else item.speed = Math.max(0, item.speed - 0.38 * dt);

    if (item.speed > 0.1) item.yaw += this.steer * dt * (0.22 + item.speed * 0.055);
    steerCockpit(this.handlebars, this.steer, item.speed, brake, this.wheelSpin, dt, -0.48);
    if (item.group.userData.frontFork) {
      item.group.userData.frontFork.rotation.y = -this.steer * 0.24;
    }
    if (this.shared?.tailLightMat) {
      this.shared.tailLightMat.emissiveIntensity = brake > 0.06 ? 3.2 : 0.45;
    }
    const distance = item.speed * dt;
    const substeps = Math.max(1, Math.ceil(distance / 0.18));
    const step = distance / substeps;
    let travelled = 0;
    for (let i = 0; i < substeps; i++) {
      const x = item.x + Math.sin(item.yaw) * step;
      const s = item.s + Math.cos(item.yaw) * step;
      if (!canRide(x, s, item.yaw)) { item.speed = 0; break; }
      item.x = x;
      item.s = s;
      travelled += step;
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
