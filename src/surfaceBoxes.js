import * as THREE from 'three';

// Mineral surfaces need metre-scaled UVs, not one stretched tile per box.
// Window gradients and small metal fittings still use cheap instancing.
const TINTED = new WeakMap();
const METRIC = new Set([
  'paving', 'ketley-paving', 'banding', 'granite', 'asphalt', 'stone', 'concrete',
  'brick-red', 'brick-buff', 'brick-grey',
  'render', 'render-ivory', 'panel-grey', 'wood-floor'
]);

export function isMetricSurface(key) {
  return METRIC.has(key);
}

/// Bake static boxes into one mesh, preserving tint, normals and physical UVs.
/// Entries are [matrix, colour]; the optional surface key is ignored here.
export function metricBoxes(unit, material, entries) {
  const positions = [], normals = [], uvs = [], colors = [], indices = [];
  const p = new THREE.Vector3(), n = new THREE.Vector3();
  const normal = new THREE.Matrix3(), tint = new THREE.Color();
  const white = new THREE.Color(1, 1, 1);
  const a = unit.attributes;
  for (const [matrix, color] of entries) {
    const offset = positions.length / 3, e = matrix.elements;
    const sx = Math.hypot(e[0], e[1], e[2]);
    const sy = Math.hypot(e[4], e[5], e[6]);
    const sz = Math.hypot(e[8], e[9], e[10]);
    normal.getNormalMatrix(matrix);
    tint.set(color);
    if (material.userData.photo) tint.lerp(white, 0.7);
    for (let i = 0; i < a.position.count; i++) {
      p.fromBufferAttribute(a.position, i).applyMatrix4(matrix);
      n.fromBufferAttribute(a.normal, i).applyNormalMatrix(normal);
      positions.push(p.x, p.y, p.z);
      normals.push(n.x, n.y, n.z);
      colors.push(tint.r, tint.g, tint.b);
      const u = Math.abs(a.normal.getX(i)) > .5 ? sz : sx;
      const v = Math.abs(a.normal.getY(i)) > .5 ? sz : sy;
      uvs.push(a.uv.getX(i) * u, a.uv.getY(i) * v);
    }
    for (const index of unit.index.array) indices.push(offset + index);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geometry.setIndex(indices);
  geometry.computeBoundingSphere();
  // Do not turn vertexColors on for the shared source: its extruded walls and
  // other users may have no colour attribute, which would render them black.
  let tinted = TINTED.get(material);
  if (!tinted) {
    tinted = material.clone();
    tinted.vertexColors = true;
    material.userData.bindRelief?.(tinted);
    TINTED.set(material, tinted);
  }
  return new THREE.Mesh(geometry, tinted);
}


/// Soft, static grounding along mapped walls. Vertex alpha fades the strip
/// onto the paving; it is ambient contact, not a directional cast shadow.
export function groundContacts(rings, elevation = null) {
  const positions = [], colors = [], indices = [];
  const yAt = typeof elevation === 'function' ? elevation : (() => 0);
  for (const ring of rings) for (let i = 0; i < ring.length; i++) {
    const [x, s] = ring[i], [a, b] = ring[(i + 1) % ring.length];
    const length = Math.hypot(a - x, b - s);
    if (!length) continue;
    const ox = (b - s) / length * 1.1, oz = (a - x) / length * 1.1;
    const offset = positions.length / 3;
    const y0 = yAt(x, s) + .042;
    const y1 = yAt(a, b) + .042;
    const y2 = yAt(a + ox, b - oz) + .042;
    const y3 = yAt(x + ox, s - oz) + .042;
    positions.push(x, y0, -s, a, y1, -b, a + ox, y2, -b + oz, x + ox, y3, -s + oz);
    colors.push(1, 1, 1, .2, 1, 1, 1, .2, 1, 1, 1, 0, 1, 1, 1, 0);
    indices.push(offset, offset + 2, offset + 1, offset, offset + 3, offset + 2);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 4));
  geometry.setIndex(indices);
  geometry.computeBoundingSphere();
  const mesh = new THREE.Mesh(geometry, new THREE.MeshBasicMaterial({
    color: 0x141b24, vertexColors: true, transparent: true, depthWrite: false,
    polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1
  }));
  mesh.renderOrder = 1;
  return mesh;
}
