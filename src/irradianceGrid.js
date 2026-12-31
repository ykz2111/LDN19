import * as THREE from 'three';

// Six directional irradiance lobes in one 3D atlas, +X -X +Y -Y +Z -Z.
// RGB: reflected irradiance / 2. A: how much of the distant sky it replaces.
const dims = [17, 9, 17];
const stride = [1, dims[0], dims[0] * dims[1]];
const count = stride[2] * dims[2];
const colorScale = 255 / 2;

export function createIrradianceGrid() {
  const data = new Uint8Array(count * 6 * 4);
  const texture = new THREE.Data3DTexture(data, ...[dims[0], dims[1], 6 * dims[2]]);
  texture.name = 'City bounce / directional irradiance';
  texture.minFilter = texture.magFilter = THREE.LinearFilter;
  const origin = new THREE.Vector3();
  const step = new THREE.Vector3();
  const size = new THREE.Vector3(...dims);
  const bounds = new THREE.Box3();
  const world = new THREE.Matrix4(), local = new THREE.Matrix4(), toGrid = new THREE.Matrix4();
  const sphere = new THREE.Sphere();
  const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3();
  const face = new THREE.Vector3(), edge = new THREE.Vector3();
  const sunDir = new THREE.Vector3(), tint = new THREE.Color(), albedo = new THREE.Color();
  const instanceColor = new THREE.Color();
  let zone, generation, root, night, interior, previousSun = -1, light;

  // Rasterize the major surfaces onto axis-aligned probe rays, not camera
  // pixels. A hit across a grid edge emits towards probes on either side.
  function raster(axis, u, v, material) {
    const au = a.getComponent(u), av = a.getComponent(v);
    const bu = b.getComponent(u), bv = b.getComponent(v);
    const cu = c.getComponent(u), cv = c.getComponent(v);
    const loU = Math.max(0, Math.ceil(Math.min(au, bu, cu)));
    const hiU = Math.min(dims[u] - 1, Math.floor(Math.max(au, bu, cu)));
    const loV = Math.max(0, Math.ceil(Math.min(av, bv, cv)));
    const hiV = Math.min(dims[v] - 1, Math.floor(Math.max(av, bv, cv)));
    const inv = 1 / face.getComponent(axis);
    const da = a.getComponent(axis), db = b.getComponent(axis) - da, dc = c.getComponent(axis) - da;
    for (let j = loV; j <= hiV; j++) for (let i = loU; i <= hiU; i++) {
      const p = ((i - au) * (cv - av) - (j - av) * (cu - au)) * inv;
      const q = ((j - av) * (bu - au) - (i - au) * (bv - av)) * inv;
      if (p < 0 || q < 0 || p + q > 1) continue;
      const k = Math.floor(da + db * p + dc * q);
      if (k < 0 || k >= dims[axis] - 1) continue;
      const index = i * stride[u] + j * stride[v] + k * stride[axis];
      for (let side = 0; side < 2; side++) {
        const ptr = (index + side * stride[axis] + count * (axis * 2 + side)) * 4;
        const cosine = Math.max(0, (2 * side - 1) * sunDir.getComponent(axis));
        const irradiance = (interior ? .38 : night ? .095 : .26) + cosine * previousSun * .32;
        const e = material.emissiveIntensity || 0;
        data[ptr] = Math.min(255, colorScale * (albedo.r * irradiance + material.emissive.r * e));
        data[ptr+1] = Math.min(255, colorScale * (albedo.g * irradiance + material.emissive.g * e));
        data[ptr+2] = Math.min(255, colorScale * (albedo.b * irradiance + material.emissive.b * e));
        data[ptr+3] = 180;
      }
    }
  }

  function project(mesh) {
    const mat = mesh.material;
    if (!mesh.isMesh || mesh.isSkinnedMesh || !mat?.isMeshStandardMaterial || mat.transparent ||
        !mat.visible || mat.alphaTest || mat.metalness > .85 || mesh.instanceMatrix?.usage === THREE.DynamicDrawUsage) return;
    const g = mesh.geometry;
    if (!g.boundingSphere) g.computeBoundingSphere();
    const pos = g.attributes.position, colors = mat.vertexColors && g.attributes.color;
    const indices = g.index?.array;
    const n = indices ? indices.length : pos.count;
    // Small fittings and foliage are below the spatial bandwidth of this grid.
    if (mesh.isInstancedMesh && n > 300) return;
    const instances = mesh.isInstancedMesh ? mesh.count : 1;
    for (let m = 0; m < instances; m++) {
      world.copy(mesh.matrixWorld);
      if (mesh.isInstancedMesh) {
        mesh.getMatrixAt(m, local);
        world.multiply(local);
      }
      sphere.copy(g.boundingSphere).applyMatrix4(world);
      if (sphere.radius < .9 || !bounds.intersectsSphere(sphere)) continue;
      local.multiplyMatrices(toGrid, world);
      tint.copy(mat.color);
      if (mesh.instanceColor) {
        mesh.getColorAt(m, instanceColor);
        tint.multiply(instanceColor);
      }
      for (let i = 0; i < n; i += 3) {
        const first = indices ? indices[i] : i;
        a.fromBufferAttribute(pos, first).applyMatrix4(local);
        b.fromBufferAttribute(pos, indices ? indices[i+1] : i+1).applyMatrix4(local);
        c.fromBufferAttribute(pos, indices ? indices[i+2] : i+2).applyMatrix4(local);
        face.subVectors(b, a).cross(edge.subVectors(c, a));
        const x = Math.abs(face.x), y = Math.abs(face.y), z = Math.abs(face.z);
        if (Math.max(x, y, z) < .14) continue;
        if (colors) albedo.fromBufferAttribute(colors, first).multiply(tint);
        else albedo.copy(tint);
        if (x >= y && x >= z) raster(0, 1, 2, mat);
        else if (y >= z) raster(1, 2, 0, mat);
        else raster(2, 0, 1, mat);
      }
    }
  }

  // Sweep from the first intersection back into free space. Hit confidence
  // decays with ray length and never propagates through a second surface.
  function integrate() {
    for (let lobe = 0; lobe < 6; lobe++) {
      const axis = lobe >> 1, dir = lobe % 2 ? 1 : -1;
      const ds = stride[axis], length = dims[axis];
      const falloff = Math.exp(-step.getComponent(axis) / (interior ? 4 : 9));
      for (let j = 0; j < count; j++) {
        const i = dir === 1 ? j : count - j - 1;
        const coord = Math.floor(i / ds) % length;
        if (coord === (dir === 1 ? 0 : length - 1)) continue;
        const ptr = (count * lobe + i) * 4;
        if (data[ptr+3]) continue;
        const src = ptr - dir * ds * 4;
        for (let k = 0; k < 4; k++) data[ptr+k] = data[src+k] * falloff;
      }
    }
  }

  function update(scene, camera) {
    const env = scene.userData.environment;
    const indoor = !!scene.userData.closeInterior || env?.zone === 'platform' || env?.zone === 'train';
    const key = env?.precinct || env?.destination || env?.zone;
    const pos = camera.position;
    if (root !== scene) light = scene.children.find(o => o.isDirectionalLight);
    const sun = light?.visible ? Math.round(light.intensity * 4) / 4 : 0;
    if (scene === root && key === zone && night === env?.evening && interior === indoor &&
        env?.cellGen === generation && sun === previousSun &&
        Math.abs((pos.x - origin.x) / step.x - 8) < 3 && Math.abs((pos.z - origin.z) / step.z - 8) < 3 &&
        Math.abs((pos.y - origin.y) / step.y - 3) < 2) return;
    root = scene;
    zone = key;
    generation = env?.cellGen;
    night = env?.evening;
    interior = indoor;
    previousSun = sun;
    if (light) sunDir.subVectors(light.position, light.target.position).normalize();
    if (indoor) step.set(1.25, .75, 1.25);
    else step.set(3, 1.5, 3);
    origin.copy(pos).divide(step).round().subScalar(8);
    origin.y += 5.25;
    origin.multiply(step);
    bounds.min.copy(origin);
    bounds.max.copy(size).subScalar(1).multiply(step).add(origin);
    toGrid.makeScale(1 / step.x, 1 / step.y, 1 / step.z);
    toGrid.setPosition(-origin.x / step.x, -origin.y / step.y, -origin.z / step.z);
    data.fill(0);
    scene.updateMatrixWorld();
    scene.traverseVisible(project);
    integrate();
    texture.needsUpdate = true;
  }
  return { texture, size, origin, step, update, dispose() { texture.dispose(); } };
}
