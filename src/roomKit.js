import * as THREE from 'three';

// Metres, x right and s forward from the entrance. The suites are static:
// bake their fittings (including all the rails, joints and trims) by finish,
// keeping the walking footprints separate from the detail meshes.
export function roomKit(spec, surfaces) {
  const group = new THREE.Group();
  group.name = spec.id;
  group.userData.daylight = true;
  const [x0, z0] = Array.isArray(spec.origin) ? spec.origin : [spec.origin, 0];
  group.position.set(x0, 0, z0);
  group.rotation.y = spec.rot || 0;
  const obstacles = [];
  const doors = [];
  const batches = new Map();
  const unit = new THREE.BoxGeometry();
  const plane = new THREE.PlaneGeometry();
  const ball = new THREE.SphereGeometry(.5, 32, 20);
  const up = new THREE.Vector3(0, 1, 0);
  const tint = new THREE.Color(), v = new THREE.Vector3();
  const transform = new THREE.Matrix4(), normal = new THREE.Matrix3();
  const white = 0xf6f5f0, dark = 0x26272b;

  function finish(color, roughness, metalness = 0, source = null, extra = {}) {
    const role = metalness ? 'metal' : roughness >= .9 ? 'fabric' : roughness <= .3 ? 'gloss' : 'paint';
    const phys = role === 'fabric' || role === 'metal' || role === 'gloss';
    const m = source ? source.clone() : (phys ? new THREE.MeshPhysicalMaterial() : new THREE.MeshStandardMaterial());
    m.color.set(color);
    m.roughness = roughness;
    m.metalness = metalness;
    m.envMapIntensity = metalness ? .98 : .39;
    if (m.normalMap) m.normalScale.setScalar(.32);
    m.vertexColors = true;
    if (!source && phys) {
      if (role === 'fabric') { m.sheen = .65; m.sheenRoughness = .72; }
      else if (role === 'metal') { m.anisotropy = metalness < .75 ? .45 : .15; }
      else if (role === 'gloss') { m.clearcoat = .55; m.clearcoatRoughness = .16; }
    }
    Object.assign(m, extra);
    m.userData.roomFinish = role;
    return m;
  }
  const S = surfaces.materials;
  const paint = finish(0xffffff, .78);
  const m = {
    white, dark, gloss: finish(0xfafaf8, .26), chrome: finish(0xd0d5da, .19, .82),
    steel: finish(0xb2b1ad, .41, .68), oak: finish(0xfff9f1, .7, 0, S['wood-floor']),
    carpet: finish(0xffffff, .98, 0, S.carpet), tile: finish(0xfffcf8, .31, 0, S['bathroom-tile']),
    teal: finish(0x079a9d, .17), check: finish(0xffffff, .94, 0, S['checked-bedding']),
    blue: finish(0xffffff, .94, 0, S['blue-fabric']),
    glass: new THREE.MeshStandardMaterial({ color: 0xb5e1e4, roughness: .12, transparent: true,
      opacity: .21, depthWrite: false, side: THREE.DoubleSide, vertexColors: true }),
    light: new THREE.MeshBasicMaterial({ color: 0xfff9e9, toneMapped: false, vertexColors: true })
  };
  m.glass.userData.roomFinish = 'glass';
  m.window = m.glass.clone();
  m.window.userData.roomFinish = 'window';
  m.window.opacity = .068;
  m.window.envMapIntensity = .84;
  m.window.forceSinglePass = true;
  m.light.color.multiplyScalar(2.15);
  // Reuse the woven material but shift the muted yarn to the Scape cobalt.
  m.blue.color.setRGB(.12, .59, 2.05);
  m.oak.color.setRGB(1.33, 1.26, 1.21);
  m.carpet.color.setRGB(1.49, 1.51, 1.54);

  function put(surface, geo, x, y, s, w = 1, h = 1, d = 1, rotation = null, metric = false) {
    const material = typeof surface === 'number' ? paint : surface;
    tint.set(typeof surface === 'number' ? surface : 0xffffff);
    let b = batches.get(material);
    if (!b) {
      b = { position: [], normal: [], uv: [], color: [], indices: [] };
      batches.set(material, b);
    }
    const offset = b.position.length / 3;
    transform.identity();
    if (rotation) transform.makeRotationFromQuaternion(rotation);
    transform.scale(v.set(w, h, d)).setPosition(x, y, -s);
    normal.getNormalMatrix(transform);
    const a = geo.attributes;
    for (let i = 0; i < a.position.count; i++) {
      v.fromBufferAttribute(a.position, i).applyMatrix4(transform);
      b.position.push(v.x, v.y, v.z);
      v.fromBufferAttribute(a.normal, i).applyNormalMatrix(normal);
      b.normal.push(v.x, v.y, v.z);
      const ao = a.shade ? a.shade.getX(i) : 1;
      b.color.push(tint.r * ao, tint.g * ao, tint.b * ao);
      const u = metric ? (a.normal.getX(i) ? d : w) : 1;
      const t = metric ? (a.normal.getY(i) ? d : h) : 1;
      b.uv.push(a.uv.getX(i) * u, a.uv.getY(i) * t);
    }
    if (geo.index) {
      for (const i of geo.index.array) b.indices.push(offset + i);
    } else {
      for (let i = 0; i < a.position.count; i++) b.indices.push(offset + i);
    }
  }
  function flush() {
    for (const [material, b] of batches) {
      const geo = new THREE.BufferGeometry();
      for (const key of ['position', 'normal', 'uv', 'color']) {
        geo.setAttribute(key, new THREE.Float32BufferAttribute(b[key], key === 'uv' ? 2 : 3));
      }
      geo.setIndex(b.indices);
      geo.computeBoundingSphere();
      const mesh = new THREE.Mesh(geo, material);
      // Backdrops, contact decals, windows and lit signs pass the light.
      mesh.castShadow = mesh.receiveShadow = !!material.isMeshStandardMaterial && !material.transparent;
      group.add(mesh);
    }
    batches.clear();
    group.userData.doors = doors;
    return { group, spec, obstacles, doors, updateDoors, toggleDoor, nearestDoor };
  }
  function rotate(yaw = 0, tilt = 0, pitch = 0) {
    if (!yaw && !tilt && !pitch) return null;
    return new THREE.Quaternion().setFromEuler(new THREE.Euler(pitch, yaw, tilt, 'YXZ'));
  }
  function box(mat, x, y, s, w, h, d, yaw, tilt, pitch) {
    put(mat, unit, x, y, s, w, h, d, rotate(yaw, tilt, pitch), true);
  }
  function oval(mat, x, y, s, w, h, d, yaw, tilt, pitch) {
    put(mat, ball, x, y, s, w, h, d, rotate(yaw, tilt, pitch));
  }
  // Rounded edges on seat shells, china and cushions. Distribute the samples
  // over the fillet, not the flat centre of each face.
  function rounded(mat, x, y, s, w, h, d, radius, yaw, tilt, pitch) {
    const r = Math.min(radius, w / 2, h / 2, d / 2);
    // Odd segment count: the middle quad spans the flat face. Only the
    // three strips on either side turn the normal around the edge.
    const geo = new THREE.BoxGeometry(1, 1, 1, 7, 7, 7);
    const { position: p, normal: n, uv } = geo.attributes;
    const fillet = a => Math.sign(a) * Math.max(0, Math.round(Math.abs(a) * 14) - 1);
    for (let i = 0; i < p.count; i++) {
      const a = p.getX(i), b = p.getY(i), c = p.getZ(i);
      v.set(fillet(a), fillet(b), fillet(c)).normalize();
      const px = Math.sign(a) * (w / 2 - r) + v.x * r;
      const py = Math.sign(b) * (h / 2 - r) + v.y * r;
      const pz = Math.sign(c) * (d / 2 - r) + v.z * r;
      // Project each face in proportion to its real width, not its edge count.
      const u = n.getX(i) ? -n.getX(i)*pz/d : (n.getZ(i) || 1)*px/w;
      uv.setXY(i, u + .5, (n.getY(i) ? -n.getY(i)*pz/d : py/h) + .5);
      n.setXYZ(i, v.x, v.y, v.z);
      p.setXYZ(i, px, py, pz);
    }
    put(mat, geo, x, y, s, 1, 1, 1, rotate(yaw, tilt, pitch));
  }
  function rod(mat, x, y, s, x2, y2, s2, radius, endRadius = radius, sides = 24) {
    const axis = new THREE.Vector3(x2 - x, y2 - y, s - s2);
    const geo = new THREE.CylinderGeometry(endRadius, radius, axis.length(), sides);
    const q = new THREE.Quaternion().setFromUnitVectors(up, axis.normalize());
    put(mat, geo, (x + x2) / 2, (y + y2) / 2, (s + s2) / 2, 1, 1, 1, q);
  }
  function disc(mat, x, y, s, r, h, top = r) {
    if (mat === m.light && r >= .04 && y > 1.55) (group.userData.downlights ??= []).push([x, y, s, r]);
    rod(mat, x, y - h / 2, s, x, y + h / 2, s, r, top, 32);
  }
  function ring(mat, x, y, s, r, thickness, yaw = 0, pitch = 0) {
    put(mat, new THREE.TorusGeometry(r, thickness, 14, 48), x, y, s, 1, 1, 1, rotate(yaw, 0, pitch));
  }
  // Profiles run up the outside and back down the inside of a vessel.
  // Keep the vertex normals across the lip when the radius changes slowly.
  function lathe(mat, x, y, s, profile, segments = 36) {
    const points = profile.map(([radius, height]) => new THREE.Vector2(radius, height));
    put(mat, new THREE.LatheGeometry(points, segments), x, y, s);
  }
  function tube(mat, points, radius, segments = 24, sides = 8, closed = false) {
    const path = new THREE.CatmullRomCurve3(points.map(([x, y, s]) => new THREE.Vector3(x, y, -s)), closed);
    put(mat, new THREE.TubeGeometry(path, segments, radius, sides, closed), 0, 0, 0);
  }
  // A gridded surface with baked soft occlusion. Increasing u then v gives the
  // front face: +x then +s for the floor; +x then +y for the window wall.
  function patch(mat, cols, rows, sample) {
    const geo = new THREE.BufferGeometry();
    const positions = [], uv = [], shade = [], index = [];
    for (let j = 0; j <= rows; j++) for (let i = 0; i <= cols; i++) {
      const u = i / cols, t = j / rows;
      const [x, y, s, brightness = 1, a = u, b = t] = sample(u, t);
      positions.push(x, y, -s);
      uv.push(a, b);
      shade.push(brightness);
      if (i < cols && j < rows) {
        const k = j * (cols + 1) + i, l = k + cols + 1;
        index.push(k, k + 1, l, l, k + 1, l + 1);
      }
    }
    geo.setIndex(index);
    geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    geo.setAttribute('shade', new THREE.Float32BufferAttribute(shade, 1));
    geo.computeVertexNormals();
    put(mat, geo, 0, 0, 0);
  }
  function print(w, h, draw, unlit = false) {
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    draw(canvas.getContext('2d'), w, h);
    const map = new THREE.CanvasTexture(canvas);
    map.colorSpace = THREE.SRGBColorSpace;
    map.anisotropy = 4;
    const material = unlit ? new THREE.MeshBasicMaterial({ toneMapped: false, vertexColors: true }) : finish(0xffffff, .6);
    material.map = map;
    return material;
  }
  function panel(mat, x, y, s, w, h, yaw = 0, pitch = 0) {
    const facingOut = s >= spec.depth || (spec.bounds && x > spec.bounds.maxX);
    if (spec.suite && facingOut && mat === m.glass) {
      mat = m.window;
      (group.userData.windowBays ??= []).push([x, s, w, Math.abs(Math.sin(yaw)) > .5]);
    }
    if (spec.suite && (facingOut || s < -1) && mat.isMeshBasicMaterial && !mat.transparent) {
      const views = group.userData.views ??= [];
      if (!views.includes(mat)) views.push(mat);
    }
    put(mat, plane, x, y, s, w, h, 1, rotate(yaw, 0, pitch));
  }
  const contact = print(64, 64, ctx => {
    const gradient = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
    gradient.addColorStop(0, '#271d19a8');
    gradient.addColorStop(.58, '#271d1958');
    gradient.addColorStop(1, '#271d1900');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, 64, 64);
  }, true);
  contact.transparent = true;
  contact.depthWrite = false;
  function shadow(x, s, w, d, y = .004) {
    panel(contact, x, y, s, w, d, 0, -Math.PI / 2);
  }
  function solid(x, s, w, d, yaw = 0) {
    obstacles.push({ x, s, halfX: w / 2, halfS: d / 2, cos: Math.cos(yaw), sin: Math.sin(yaw) });
  }
  // The sleep interaction uses the exact mattress collision footprint.
  function bed(x, s, w, d) {
    solid(x, s, w, d);
    const entry = obstacles[obstacles.length - 1];
    spec.bed = entry;
    (spec.beds ??= []).push(entry);
  }
  function lamp(x, y, s, power, color, range) {
    const light = new THREE.PointLight(color, power, range, 2);
    light.position.set(x, y, -s);
    group.add(light);
    return light;
  }
  function windowLight(...args) {
    const light = lamp(...args);
    light.userData.windowFill = true;
  }
  // Evaluated once on the floor grid, not per frame. Use a short falloff for
  // the hard contact line and a wider penumbra under the cantilevered tops.
  function floorShade(x, s) {
    let distance = 1;
    for (const b of obstacles) {
      const a = (x - b.x) * b.cos + (s - b.s) * b.sin;
      const c = (s - b.s) * b.cos - (x - b.x) * b.sin;
      const dx = Math.max(0, Math.abs(a) - b.halfX);
      const ds = Math.max(0, Math.abs(c) - b.halfS);
      distance = Math.min(distance, dx * dx + ds * ds);
    }
    return 1 - .24 * Math.exp(-distance * 24) - .29 * Math.exp(-distance * 430);
  }
  function dynamicMaterial(source) {
    const material = typeof source === 'number'
      ? new THREE.MeshStandardMaterial({ color: source, roughness: .72, metalness: .04 })
      : source.clone();
    material.vertexColors = false;
    material.envMapIntensity = material.metalness ? .8 : .38;
    return material;
  }

  // A real hinged door leaf: it sits in the doorway when closed, swings about
  // its hinge, with a matching rotating collider. `dirX`/`dirS` point
  // from the hinge along the closed leaf; `swing` is the signed opening angle.
  function hingedDoor({
    hingeX, hingeS, width, height = 2.05, thickness = .044,
    dirX = 1, dirS = 0, swing = Math.PI / 2, startOpen = false,
    leafMat = m.white, handleMat = m.chrome, mirrorMat = null,
    fireDisc = false, name = 'door'
  } = {}) {
    const closedYaw = Math.atan2(dirS, dirX);
    const pivot = new THREE.Group();
    pivot.name = name;
    pivot.position.set(hingeX, 0, -hingeS);
    pivot.rotation.y = closedYaw + (startOpen ? swing : 0);
    group.add(pivot);

    const leafMaterial = dynamicMaterial(leafMat);
    const leaf = new THREE.Mesh(new THREE.BoxGeometry(width, height, thickness), leafMaterial);
    leaf.position.set(width / 2, height / 2, 0);
    leaf.castShadow = leaf.receiveShadow = true;
    pivot.add(leaf);

    // Hinges on the pivot edge, lever handles on both faces near the free edge.
    const metal = dynamicMaterial(handleMat);
    for (const y of [.27, 1.05, 1.83]) {
      const hinge = new THREE.Mesh(new THREE.CylinderGeometry(.012, .012, .09, 10), metal);
      hinge.position.set(0, y, 0);
      pivot.add(hinge);
    }
    for (const side of [-1, 1]) {
      const plate = new THREE.Mesh(new THREE.BoxGeometry(.045, .17, .012), metal);
      plate.position.set(width - .105, 1.02, side * (thickness / 2 + .008));
      pivot.add(plate);
      const lever = new THREE.Mesh(new THREE.BoxGeometry(.13, .022, .022), metal);
      lever.position.set(width - .155, 1.045, side * (thickness / 2 + .026));
      pivot.add(lever);
    }

    if (mirrorMat) {
      const mirrorMaterial = dynamicMaterial(mirrorMat);
      const mirror = new THREE.Mesh(new THREE.PlaneGeometry(width * .86, height * .9), mirrorMaterial);
      mirror.position.set(width / 2, height / 2, thickness / 2 + .002);
      pivot.add(mirror);
    }

    if (fireDisc) {
      const discMaterial = dynamicMaterial(print(128, 128, (g, W, H) => {
        g.clearRect(0, 0, W, H);
        g.fillStyle = '#1b5fa8'; g.beginPath(); g.arc(64, 64, 58, 0, Math.PI * 2); g.fill();
        g.strokeStyle = '#ffffff'; g.lineWidth = 3; g.beginPath(); g.arc(64, 64, 53, 0, Math.PI * 2); g.stroke();
        g.fillStyle = '#ffffff'; g.textAlign = 'center'; g.textBaseline = 'middle';
        g.font = 'bold 21px Arial';
        g.fillText('FIRE', 64, 38); g.fillText('DOOR', 64, 62); g.fillText('KEEP', 64, 84); g.fillText('SHUT', 64, 104);
      }));
      discMaterial.transparent = true;
      discMaterial.alphaTest = .45;
      discMaterial.depthWrite = false;
      for (const side of [-1, 1]) {
        const sign = new THREE.Mesh(new THREE.PlaneGeometry(.105, .105), discMaterial);
        sign.position.set(width * .62, 1.56, side * (thickness / 2 + .003));
        if (side < 0) sign.rotation.y = Math.PI;
        pivot.add(sign);
      }
    }

    const obstacle = { halfX: width / 2, halfS: thickness / 2 };
    function syncCollider() {
      const yaw = pivot.rotation.y;
      obstacle.cos = Math.cos(yaw);
      obstacle.sin = Math.sin(yaw);
      obstacle.x = hingeX + obstacle.cos * obstacle.halfX;
      obstacle.s = hingeS + obstacle.sin * obstacle.halfX;
    }
    syncCollider();
    obstacles.push(obstacle);

    const door = {
      pivot, hingeX, hingeS, width, height, thickness,
      dirX, dirS, closedYaw, swing, obstacle, syncCollider, name,
      open: !!startOpen,
      target: startOpen ? 1 : 0,
      value: startOpen ? 1 : 0
    };
    obstacle.door = door;
    doors.push(door);
    return door;
  }

  function toggleDoor(door) {
    if (!door) return false;
    door.open = !door.open;
    door.target = door.open ? 1 : 0;
    return door.open;
  }

  function updateDoors(dt, walker) {
    let moved = false;
    for (const door of doors) {
      // Check the swept arc, including at a low frame rate. A blocked door
      // waits for the visitor to step clear instead of pushing them through.
      let remaining = Math.min(1, dt * 3.8);
      while (door.value !== door.target && remaining > 0) {
        const step = Math.min(.035, remaining, Math.abs(door.target - door.value));
        const value = door.value + Math.sign(door.target - door.value) * step;
        const yaw = door.closedYaw + door.swing * value * value * (3 - 2 * value);
        if (walker) {
          const x = walker.x - door.hingeX, s = walker.s - door.hingeS;
          const c = Math.cos(yaw), n = Math.sin(yaw);
          const along = Math.max(0, Math.min(door.width, x*c + s*n));
          if (Math.hypot(x - along*c, s - along*n) < .165 + door.thickness / 2 - 1e-5) break;
        }
        remaining -= step;
        door.value = value;
        door.pivot.rotation.y = yaw;
        door.syncCollider();
        moved = true;
      }
    }
    return moved;
  }

  function nearestDoor(x, s, radius = 1.4) {
    let best = null, bestDistance = radius;
    for (const door of doors) {
      if (door.name.endsWith('-entrance')) continue;
      // Do not offer the bathroom latch from the hallway through a wall.
      if (door.name.startsWith('en-suite-') && s < 0) continue;
      const mx = door.hingeX + door.dirX * door.width / 2;
      const ms = door.hingeS + door.dirS * door.width / 2;
      const distance = Math.hypot(x - mx, s - ms);
      if (distance < bestDistance) {
        bestDistance = distance;
        best = door;
      }
    }
    return best;
  }

  return {
    group, m, box, rounded, rod, disc, ring, oval, lathe, tube, patch, panel, print,
    shadow, solid, bed, lamp, windowLight, floorShade, flush, hingedDoor
  };
}
