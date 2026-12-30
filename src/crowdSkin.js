import * as THREE from 'three';
import { jacket } from '../assets/meshes/city.js';
import { textileMap, textileRelief } from '../assets/meshes/textiles.js';

// Metres in each limb's upper-joint frame. The rings straddling a joint are
// shared by both segments; there is no rigid cap between thigh and shin.
function sleeve(rows, sides) {
  const profile = rows.map(([y, r]) => new THREE.Vector2(r, y));
  return new THREE.LatheGeometry(profile, sides);
}
const leg = sleeve([
  [-.799,.046],[-.792,.054],[-.77,.055],[-.75,.051],[-.58,.063],
  [-.463,.056],[-.426,.061],[-.402,.066],[-.378,.066],[-.34,.067],
  [-.18,.076],[-.046,.082],[.012,.077],[.04,.054]
], 10);
const arm = sleeve([
  [-.468,.039],[-.457,.043],[-.43,.045],[-.413,.042],[-.329,.05],
  [-.276,.048],[-.247,.052],[-.218,.052],[-.15,.053],[-.043,.065],
  [.004,.061],[.037,.044],[.049,.021],[.051,0]
], 9);
const patterns = new Map();
function pattern(shape, fabric) {
  const key = shape.id + ':' + fabric;
  if (!patterns.has(key)) {
    const uv = shape.attributes.uv.clone();
    const map = textileMap({ attributes: { uv } }, fabric);
    patterns.set(key, { uv, map });
  }
  return patterns.get(key);
}

// A single native bone texture per crowd works with both WebGL's skinning
// chunks and WebGPU's current/previous bone fetches. Joints are already in
// batch space; the carriage or district transform must only be applied once.
export function crowdSkin(root, rigs) {
  const shapes = [jacket, leg, leg, arm, arm];
  const vertices = shapes.reduce((n, shape) => n + shape.attributes.position.count, 0);
  const indices = shapes.reduce((n, shape) => n + shape.index.count, 0);
  const geometry = new THREE.BufferGeometry();
  function channel(key, size, Type = Float32Array) {
    const attr = new THREE.BufferAttribute(new Type(rigs.length * vertices * size), size);
    geometry.setAttribute(key, attr);
    return attr;
  }
  const position = channel('position', 3), normal = channel('normal', 3);
  const color = channel('color', 3), uv = channel('uv', 2);
  const joints = channel('skinIndex', 4, Uint16Array), weights = channel('skinWeight', 4);
  const bones = [], inverses = [], tint = new THREE.Color();
  let vertex = 0;
  function panel(shape, fabric, hex, upper, lower, jointY, width = 1, long = false) {
    const base = bones.length;
    bones.push(upper, lower);
    inverses.push(new THREE.Matrix4(), new THREE.Matrix4().makeTranslation(0, -jointY, 0));
    const { position: p, normal: n } = shape.attributes;
    uv.array.set(pattern(shape, fabric).uv.array, vertex * 2);
    tint.setHex(hex);
    for (let k = 0; k < p.count; k++, vertex++) {
      const y = p.getY(k);
      const coat = shape === jacket;
      const weight = 1 - THREE.MathUtils.smoothstep(y, coat ? .01 : jointY - .057, coat ? jointY : jointY + .057);
      const flare = long ? 1 + .115 * weight : 1;
      position.setXYZ(vertex, p.getX(k) * width * flare, y - (long ? .117 * weight : 0), p.getZ(k) * flare);
      normal.setXYZ(vertex, n.getX(k) / width, n.getY(k), n.getZ(k));
      color.setXYZ(vertex, tint.r, tint.g, tint.b);
      joints.setXY(vertex, base, base + 1);
      weights.setXY(vertex, 1 - weight, weight);
    }
  }
  for (const rig of rigs) {
    const { torso, hem, leftLeg, rightLeg, leftArm, rightArm, fabric, width, long } = rig.garment;
    const { topColor, pantsColor } = rig.userData.palette;
    panel(jacket, fabric, topColor, torso, hem, hem.position.y, width, long);
    for (const hip of [leftLeg, rightLeg]) panel(leg, 'twill', pantsColor, hip, hip.knee, hip.knee.position.y);
    for (const shoulder of [leftArm, rightArm]) panel(arm, fabric, topColor, shoulder, shoulder.elbow, shoulder.elbow.position.y);
  }
  // Keep vertex and bone slots stable even as people enter/leave. Only
  // replace the index runs if the visible subset actually changed.
  const template = new Uint16Array(indices);
  let start = 0, offset = 0;
  for (const shape of shapes) {
    for (const i of shape.index.array) template[start++] = offset + i;
    offset += shape.attributes.position.count;
  }
  const Index = vertex >= 65535 ? Uint32Array : Uint16Array;
  const index = new THREE.BufferAttribute(new Index(indices * rigs.length), 1).setUsage(THREE.DynamicDrawUsage);
  geometry.setIndex(index);
  geometry.setDrawRange(0, 0);
  const surface = new THREE.MeshStandardMaterial({
    map: pattern(leg, 'twill').map,
    bumpMap: textileRelief(),
    bumpScale: 0.014,
    vertexColors: true,
    roughness: .82
  });
  const mesh = new THREE.SkinnedMesh(geometry, surface);
  mesh.name = 'Crowd · tailored garments';
  mesh.userData.ownsGeometry = true;
  mesh.frustumCulled = false;
  mesh.castShadow = mesh.receiveShadow = true;
  mesh.bindMode = THREE.DetachedBindMode;
  mesh.bind(new THREE.Skeleton(bones, inverses), new THREE.Matrix4());
  geometry.addEventListener('dispose', () => mesh.skeleton.dispose());
  root.add(mesh);
  const slots = new Int32Array(rigs.length).fill(-1);
  return () => {
    let active = 0, dirty = false;
    for (let i = 0; i < rigs.length; i++) {
      if (!rigs[i].garment.visible) continue;
      if (slots[active] !== i) {
        dirty = true;
        slots[active] = i;
        const first = active * indices, base = i * vertices;
        for (let k = 0; k < indices; k++) index.array[first + k] = base + template[k];
      }
      active++;
    }
    if (dirty) {
      index.clearUpdateRanges();
      index.addUpdateRange(0, active * indices);
      index.needsUpdate = true;
    }
    geometry.setDrawRange(0, active * indices);
    mesh.visible = active > 0;
  };
}
