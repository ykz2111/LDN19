import * as THREE from 'three';

// Pipe-model street trees for the Avenue of Champions and Marylebone Road.
// Growth is a queued hierarchy: clear stem, golden-angle scaffold, area-conserving
// child radii, and 8–16 cm alpha-cut leaf cards on the outer twigs. London plane
// bark is the mottled exfoliating cream/olive/grey, not oak furniture grain.

const GOLDEN = 2.399963229728653;

function prng(seed) {
  let s = (seed >>> 0) || 1;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function appendTube(acc, p0, p1, r0, r1, segs, v0, hint) {
  const dir = new THREE.Vector3().subVectors(p1, p0);
  const len = dir.length();
  if (len < 0.015 || r1 < 0.004) return 0;
  dir.multiplyScalar(1 / len);
  let tangent = hint ? hint.clone().cross(dir) : new THREE.Vector3();
  if (tangent.lengthSq() < 1e-6) {
    const up = Math.abs(dir.y) > 0.92 ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 1, 0);
    tangent = up.cross(dir);
  }
  tangent.normalize();
  const bitangent = new THREE.Vector3().crossVectors(dir, tangent).normalize();
  const base = acc.pos.length / 3;
  const uRepeats = Math.max(1, (Math.PI * (r0 + r1)) / 0.42);
  for (let ring = 0; ring < 2; ring++) {
    const p = ring === 0 ? p0 : p1;
    const r = ring === 0 ? r0 : r1;
    const v = (v0 + ring * len) / 0.62;
    for (let i = 0; i <= segs; i++) {
      const a = (i / segs) * Math.PI * 2;
      const ca = Math.cos(a);
      const sa = Math.sin(a);
      const nx = tangent.x * ca + bitangent.x * sa;
      const ny = tangent.y * ca + bitangent.y * sa;
      const nz = tangent.z * ca + bitangent.z * sa;
      acc.pos.push(p.x + nx * r, p.y + ny * r, p.z + nz * r);
      acc.norm.push(nx, ny, nz);
      acc.uv.push((i / segs) * uRepeats, v);
    }
  }
  const stride = segs + 1;
  for (let i = 0; i < segs; i++) {
    const a = base + i;
    const b = a + 1;
    const c = a + stride;
    const d = b + stride;
    acc.idx.push(a, c, b, b, c, d);
  }
  return len;
}

function sampleByY(pts, radii, y) {
  for (let i = 0; i < pts.length - 1; i++) {
    const y0 = pts[i].y;
    const y1 = pts[i + 1].y;
    if (y <= y1 || i === pts.length - 2) {
      const t = THREE.MathUtils.clamp((y - y0) / Math.max(1e-4, y1 - y0), 0, 1);
      return {
        p: pts[i].clone().lerp(pts[i + 1], t),
        r: radii[i] + (radii[i + 1] - radii[i]) * t
      };
    }
  }
  return { p: pts[pts.length - 1].clone(), r: radii[radii.length - 1] };
}

function samplePath(path, t) {
  const max = Math.max(1, path.length - 1);
  const f = THREE.MathUtils.clamp(t, 0, 1) * max;
  const i = Math.min(max - 1, Math.floor(f));
  const u = f - i;
  const dir = path[i + 1].p.clone().sub(path[i].p);
  if (dir.lengthSq() < 1e-8) dir.set(0, 1, 0);
  else dir.normalize();
  return {
    p: path[i].p.clone().lerp(path[i + 1].p, u),
    r: path[i].r + (path[i + 1].r - path[i].r) * u,
    dir
  };
}

function sideAxis(dir, angle) {
  const up = Math.abs(dir.y) > 0.88 ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 1, 0);
  const t = new THREE.Vector3().crossVectors(up, dir).normalize();
  const b = new THREE.Vector3().crossVectors(dir, t);
  return t.multiplyScalar(Math.cos(angle)).addScaledVector(b, Math.sin(angle));
}

function leafTint(hex, rand) {
  const color = new THREE.Color(hex);
  const roll = rand();
  if (roll > 0.86) color.lerp(new THREE.Color(0xb7a15a), 0.42);
  else if (roll < 0.14) color.multiplyScalar(0.7);
  else color.multiplyScalar(0.86 + rand() * 0.22);
  return color;
}

function appendLeafCard(acc, petiole, normal, size, tintHex, rand, skip=false) {
  const n = normal.clone();
  if (n.lengthSq() < 1e-8) n.set(0, 1, 0);
  n.normalize();
  const tip = new THREE.Vector3(0, 1, 0).addScaledVector(n, -0.25);
  tip.add(sideAxis(n, rand() * Math.PI * 2).multiplyScalar(0.18));
  tip.addScaledVector(n, -tip.dot(n));
  if (tip.lengthSq() < 1e-8) tip.set(1, 0, 0);
  tip.normalize();
  const side = new THREE.Vector3().crossVectors(n, tip).normalize();
  const color = leafTint(tintHex, rand);
  const w = size * 0.46;
  const h = size;
  const curl = (rand() - 0.5) * size * 0.16;
  if(skip)return; // Retain identical growth RNG for pruned cards.
  const corners = [
    [-w, 0, 0, 0, 0],
    [w, 0, 0, 1, 0],
    [w * 0.7, h, curl, 1, 1],
    [-w * 0.7, h, curl, 0, 1]
  ];
  const base = acc.pos.length / 3;
  for (const [lx, ly, lz, u, v] of corners) {
    acc.pos.push(
      petiole.x + side.x * lx + tip.x * ly + n.x * lz,
      petiole.y + side.y * lx + tip.y * ly + n.y * lz,
      petiole.z + side.z * lx + tip.z * ly + n.z * lz
    );
    acc.norm.push(n.x, n.y, n.z);
    acc.uv.push(u, v);
    acc.col.push(color.r, color.g, color.b);
  }
  acc.idx.push(base, base + 1, base + 2, base, base + 2, base + 3);
}

function scatterLeaves(acc, path, crownCenter, spec, rand, fromT = 0.22) {
  const stations = 4;
  for (let i = 0; i < stations; i++) {
    const t = fromT + (i / (stations - 1)) * (0.98 - fromT);
    const sample = samplePath(path, t);
    const outward = sample.p.clone().sub(crownCenter);
    if (outward.lengthSq() < 0.01) outward.set(0, 1, 0);
    else outward.normalize();
    const cards = i === stations - 1 ? 3 : 2;
    for (let c = 0; c < cards; c++) {
      const jitter = new THREE.Vector3(rand() - 0.5, rand() * 0.55 + 0.15, rand() - 0.5).normalize();
      const normal = jitter.lerp(outward, 0.48).normalize();
      const petiole = sample.p.clone().addScaledVector(normal, 0.015 + rand() * 0.02);
      const size=spec.leaf * (1.96 + rand() * 0.72);
      appendLeafCard(acc,petiole,normal,spec.far?size*2.35:size,spec.tint,rand,
        spec.far && (i!==2 || c!==0));
    }
  }
}

function extrudeBranch(wood, job, rand) {
  const sections = job.level === 1 ? 3 : 2;
  const path = [{ p: job.p.clone(), r: job.rad, dir: job.dir.clone() }];
  let p = job.p.clone();
  let dir = job.dir.clone();
  let rad = job.rad;
  let hint = new THREE.Vector3(0, 1, 0);
  let v = 0;
  for (let s = 0; s < sections; s++) {
    const step = job.len / sections;
    const side = sideAxis(dir, rand() * Math.PI * 2);
    const lift = job.level >= 3 ? -0.05 : 0.1 + job.level * 0.03;
    dir = dir.clone()
      .addScaledVector(side, (rand() - 0.5) * (job.level === 1 ? 0.16 : 0.28))
      .add(new THREE.Vector3(0, lift, 0))
      .normalize();
    const next = p.clone().addScaledVector(dir, step);
    const nextR = Math.max(0.008, rad * (0.6 + rand() * 0.08));
    const segs = job.level === 1 ? 6 : 5;
    const grown = wood && appendTube(wood, p, next, rad, nextR, segs, v, hint);
    v += grown || step;
    p = next;
    rad = nextR;
    hint = tangentHint(dir);
    path.push({ p: p.clone(), r: rad, dir: dir.clone() });
  }
  return path;
}

function tangentHint(dir) {
  const up = Math.abs(dir.y) > 0.92 ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 1, 0);
  return new THREE.Vector3().crossVectors(up, dir).normalize();
}

const SPECIES = [
  { foliage: 'palmate', trunkH: 4.05, trunkR: 0.26, height: 11.2, boughs: 7, spread: 3.7, leaf: 0.145, tint: 0x6d914c },
  { foliage: 'ovate', trunkH: 3.55, trunkR: 0.15, height: 9.6, boughs: 8, spread: 2.35, leaf: 0.09, tint: 0x5c7c3e },
  { foliage: 'palmate', trunkH: 3.6, trunkR: 0.18, height: 9.2, boughs: 6, spread: 3.05, leaf: 0.11, tint: 0x7d8c46 },
  { foliage: 'ovate', trunkH: 3.8, trunkR: 0.2, height: 10.4, boughs: 6, spread: 3.35, leaf: 0.12, tint: 0x6a8f4e }
];

function toGeometry(acc, withColor) {
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(acc.pos, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(acc.norm, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(acc.uv, 2));
  if (withColor) geo.setAttribute('color', new THREE.Float32BufferAttribute(acc.col, 3));
  geo.setIndex(acc.idx);
  geo.computeBoundingSphere();
  return geo;
}

export function buildTreeVariantGeometries(variantIndex, seed = 17, options = {}) {
  const spec = {...SPECIES[variantIndex % SPECIES.length],...options};
  const rand = prng((seed + variantIndex * 91) >>> 0);
  const wood = { pos: [], norm: [], uv: [], idx: [] };
  const leaves = { pos: [], norm: [], uv: [], col: [], idx: [] };
  const height = spec.height * (0.9 + rand() * 0.16);
  const lean = (rand() - 0.5) * 0.22;
  const leanZ = (rand() - 0.5) * 0.22;
  const trunkTop = spec.trunkH * (0.94 + rand() * 0.08);
  const crownCenter = new THREE.Vector3(lean * 0.6, trunkTop + (height - trunkTop) * 0.42, leanZ * 0.6);

  const pts = [
    new THREE.Vector3(0, -0.16, 0),
    new THREE.Vector3(lean * 0.12, 0.42, leanZ * 0.12),
    new THREE.Vector3(lean * 0.4, trunkTop * 0.58, leanZ * 0.4),
    new THREE.Vector3(lean, trunkTop, leanZ),
    new THREE.Vector3(lean * 1.05, trunkTop + (height - trunkTop) * 0.48, leanZ * 1.05),
    new THREE.Vector3(lean * 0.7, height * 0.93, leanZ * 0.7)
  ];
  const radii = [
    spec.trunkR * 1.62,
    spec.trunkR * 1.18,
    spec.trunkR * 0.94,
    spec.trunkR * 0.58,
    spec.trunkR * 0.24,
    spec.trunkR * 0.06
  ];
  let v = 0;
  let hint = new THREE.Vector3(1, 0, 0);
  for (let i = 0; i < pts.length - 1; i++) {
    v += appendTube(wood, pts[i], pts[i + 1], radii[i], radii[i + 1], 8, v, hint);
    hint = tangentHint(pts[i + 1].clone().sub(pts[i]));
  }
  for (let i = 0; i < 3; i++) {
    const az = i * GOLDEN + 0.4;
    const root = new THREE.Vector3(Math.cos(az) * 0.06, 0.02, Math.sin(az) * 0.06);
    const end = new THREE.Vector3(Math.cos(az) * 0.38, -0.1, Math.sin(az) * 0.38);
    appendTube(wood, root, end, spec.trunkR * 0.26, 0.02, 5, 0, new THREE.Vector3(0, 1, 0));
  }

  const queue = [];
  const n = spec.boughs;
  for (let i = 0; i < n; i++) {
    const yTarget = 3.2 + (i / Math.max(1, n - 1)) * (height * 0.76 - 3.2);
    const attach = sampleByY(pts, radii, yTarget);
    const az = i * GOLDEN + (rand() - 0.5) * 0.2;
    const pitch = 0.2 + rand() * 0.38;
    const dir = new THREE.Vector3(
      Math.cos(az) * Math.cos(pitch),
      Math.sin(pitch),
      Math.sin(az) * Math.cos(pitch)
    ).normalize();
    queue.push({
      p: attach.p.clone().addScaledVector(dir, -attach.r * 0.22),
      dir,
      len: spec.spread * (0.7 + rand() * 0.3),
      rad: Math.max(0.03, attach.r * 0.4),
      level: 1
    });
  }

  let guard = 0;
  while (queue.length && guard++ < 900) {
    const job = queue.shift();
    // Keep RNG consumption identical at both distances. The far tier
    // connects each scaffold with one taper and omits the fine twigs.
    const twig=options.compactTwigs && job.level===3;
    const path = extrudeBranch(options.far || twig ? null : wood, job, rand);
    if(options.far && job.level<3){
      appendTube(wood,job.p,path.at(-1).p,job.rad,path.at(-1).r,5,0);
    }
    if(twig && !options.far){
      appendTube(wood,job.p,path.at(-1).p,job.rad,path.at(-1).r,4,0);
    }
    if (job.level >= 3) {
      scatterLeaves(leaves, path, crownCenter, spec, rand, 0.18);
      continue;
    }
    const kids = job.level === 1 ? 3 : 2;
    for (let k = 0; k < kids; k++) {
      const t = 0.36 + (k / Math.max(1, kids - 1)) * 0.54;
      const sample = samplePath(path, t);
      const side = sideAxis(sample.dir, k * GOLDEN + rand() * 0.4);
      const childDir = sample.dir.clone()
        .addScaledVector(side, (spec.divergence ?? .48) + rand() * 0.32)
        .add(new THREE.Vector3(0, job.level === 1 ? 0.28 + rand() * 0.22 : 0.16 + rand() * 0.28, 0))
        .normalize();
      queue.push({
        p: sample.p.clone().addScaledVector(sample.dir, -sample.r * 0.3),
        dir: childDir,
        len: job.len * (job.level === 1 ? 0.46 + rand() * 0.16 : 0.4 + rand() * 0.16),
        rad: Math.max(0.01, sample.r * Math.sqrt(1 / kids) * 1.08),
        level: job.level + 1
      });
    }
    if (job.level === 2) scatterLeaves(leaves, path, crownCenter, spec, rand, 0.5);
  }

  return {
    woodGeo: toGeometry(wood, false),
    leafGeo: toGeometry(leaves, true),
    foliage: spec.foliage,
    leafCount: leaves.idx.length / 6
  };
}

const prototypes=[];
export function streetTreePrototypes(count = 8) {
  for (let i=prototypes.length;i<count;i++)
    prototypes.push(buildTreeVariantGeometries(i % SPECIES.length,40+i*89));
  return prototypes.slice(0,count);
}

function canvasMap(draw) {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  draw(canvas.getContext('2d'), 256, 256);
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 8;
  map.wrapS = map.wrapT = THREE.ClampToEdgeWrapping;
  map.flipY = true;
  return map;
}

function drawPalmate(g, w, h) {
  g.clearRect(0, 0, w, h);
  g.save();
  g.translate(w * 0.5, h * 0.9);
  g.scale(1, -1);
  const grad = g.createLinearGradient(0, 0, 0, 200);
  grad.addColorStop(0, '#2c5524');
  grad.addColorStop(0.4, '#5a8738');
  grad.addColorStop(1, '#93b25c');
  g.fillStyle = grad;
  const lobe = (angle, len, width) => {
    g.save();
    g.rotate(angle);
    g.beginPath();
    g.moveTo(0, 16);
    g.bezierCurveTo(width, 34, width * 0.72, len * 0.62, 0, len);
    g.bezierCurveTo(-width * 0.72, len * 0.62, -width, 34, 0, 16);
    g.fill();
    g.restore();
  };
  lobe(0, 186, 30);
  lobe(0.58, 148, 26);
  lobe(-0.58, 148, 26);
  lobe(1.12, 108, 20);
  lobe(-1.12, 108, 20);
  g.strokeStyle = 'rgba(36, 62, 24, 0.7)';
  g.lineWidth = 1.7;
  g.lineCap = 'round';
  for (const [angle, len] of [[0, 170], [0.58, 132], [-0.58, 132], [1.12, 92], [-1.12, 92]]) {
    g.beginPath();
    g.moveTo(0, 22);
    g.lineTo(Math.sin(angle) * len * 0.72, 22 + Math.cos(angle) * len * 0.72);
    g.stroke();
  }
  g.strokeStyle = '#3c5c2c';
  g.lineWidth = 3.2;
  g.beginPath();
  g.moveTo(0, 0);
  g.lineTo(0, 28);
  g.stroke();
  g.restore();
}

function drawOvate(g, w, h) {
  g.clearRect(0, 0, w, h);
  g.save();
  g.translate(w * 0.5, h * 0.9);
  g.scale(1, -1);
  const grad = g.createLinearGradient(0, 0, 18, 190);
  grad.addColorStop(0, '#24461e');
  grad.addColorStop(0.55, '#4f7a34');
  grad.addColorStop(1, '#86a84e');
  g.fillStyle = grad;
  g.beginPath();
  g.moveTo(0, 8);
  g.bezierCurveTo(54, 28, 46, 120, 0, 188);
  g.bezierCurveTo(-46, 120, -54, 28, 0, 8);
  g.fill();
  g.strokeStyle = 'rgba(30, 58, 22, 0.65)';
  g.lineWidth = 1.5;
  g.beginPath();
  g.moveTo(0, 18);
  g.lineTo(0, 176);
  g.stroke();
  for (let i = 1; i <= 6; i++) {
    const y = 28 + i * 22;
    g.beginPath();
    g.moveTo(0, y);
    g.lineTo(16 + i, y + 14);
    g.moveTo(0, y);
    g.lineTo(-16 - i, y + 14);
    g.stroke();
  }
  g.strokeStyle = '#3a5a2a';
  g.lineWidth = 3;
  g.beginPath();
  g.moveTo(0, 0);
  g.lineTo(0, 16);
  g.stroke();
  g.restore();
}

const leafWind={value:new THREE.Vector2()};
export function setLeafWind(time,strength){
  leafWind.value.set(time,strength);
}
const foliageCache = new Map();
export function createFoliageMaterial(kind = 'palmate', autumn = false) {
  const key = (kind === 'ovate' ? 'ovate' : 'palmate')+(autumn?'-autumn':'');
  if (foliageCache.has(key)) return foliageCache.get(key);
  // A short spray occupies each card. Overlap the base of each leaf
  // with the stem and retain coverage when distant mip levels merge.
  const leaf=document.createElement('canvas');
  leaf.width=leaf.height=256;
  const draw=kind==='ovate'?drawOvate:drawPalmate;
  draw(leaf.getContext('2d'),256,256);
  if(autumn){
    // Retain the vein relief but leave autumn pigmentation to vertex colours.
    const ctx=leaf.getContext('2d');
    ctx.globalCompositeOperation='source-atop';
    ctx.fillStyle='rgba(255,251,238,.87)';
    ctx.fillRect(0,0,256,256);
  }
  const map=canvasMap(g=>{
    if(autumn)for(let i=0;i<16;i++){
      const side=i%2?1:-1;
      g.save();
      g.translate(128+side*(i%4)*13,235-Math.floor(i/2)*19);
      g.rotate(side*(.4+.88*Math.sin(i*2.4)**2));
      g.drawImage(leaf,-64,-115,128,128);
      g.restore();
    }
    g.strokeStyle='#635828';
    g.lineWidth=4;
    g.beginPath(); g.moveTo(128,256); g.lineTo(128,74); g.stroke();
    for(const [y,angle,size] of [[237,-.95,142],[210,.89,155],[177,-.78,154],
      [155,.73,142],[121,-.41,134],[105,.38,120]]){
      g.save();
      g.translate(128,y);
      g.rotate(angle);
      g.drawImage(leaf,-size*.5,-size*.9,size,size);
      g.restore();
    }
  });
  const material = new THREE.MeshStandardMaterial({
    map,
    alphaTest: 0.29,
    side: THREE.DoubleSide,
    roughness: 0.62,
    metalness: 0,
    vertexColors: true,
    color: 0xffffff,
    envMapIntensity: 0.38
  });
  if(autumn){
    material.emissive.setHex(0x190e03);
    material.emissiveMap=map;
    material.alphaTest=.23;
  }
  material.name = `foliage-${key}`;
  // Diffuse leaf transmission on the shaded underside.
  material.onBeforeCompile = shader => {
    shader.uniforms.leafWind=leafWind;
    shader.vertexShader='uniform vec2 leafWind;\n'+shader.vertexShader.replace('#include <begin_vertex>', `
      #include <begin_vertex>
      // Card v=0 stays attached to the petiole. Phase follows the branch.
      if(leafWind.y>0.0){
        float phase=position.x*1.7+position.z+position.y*.7;
        #ifdef USE_INSTANCING
          phase+=instanceMatrix[3].x*.22+instanceMatrix[3].z*.14;
        #endif
        transformed.xz+=vec2(.014,.007)*leafWind.y*uv.y*sin(phase+leafWind.x*3.2);
      }`);
    shader.fragmentShader = shader.fragmentShader.replace('#include <opaque_fragment>',  `
      if (!gl_FrontFacing) outgoingLight += diffuseColor.rgb * reflectedLight.indirectDiffuse * vec3(.32,.54,.19);
      #include <opaque_fragment>`);
  };
  foliageCache.set(key, material);
  return material;
}

let barkMaterial = null;
export function createBarkMaterial() {
  if (barkMaterial) return barkMaterial;
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const g = canvas.getContext('2d');
  const rand = prng(23);
  g.fillStyle = '#8a7564';
  g.fillRect(0, 0, size, size);
  const patches = ['#e4d7c0', '#c5cba8', '#6a6158', '#b7a48c', '#d8cbb4', '#7d8a68', '#a89078'];
  for (let i = 0; i < 70; i++) {
    g.globalAlpha = 0.5 + rand() * 0.45;
    g.fillStyle = patches[i % patches.length];
    g.beginPath();
    g.ellipse(rand() * size, rand() * size, 22 + rand() * 84, 16 + rand() * 58, rand() * 6.2, 0, Math.PI * 2);
    g.fill();
  }
  g.globalAlpha = 0.4;
  g.strokeStyle = '#3a3028';
  g.lineWidth = 2;
  for (let i = 0; i < 22; i++) {
    g.beginPath();
    let x = rand() * size;
    g.moveTo(x, 0);
    for (let y = 0; y <= size; y += 28) {
      x += (rand() - 0.5) * 16;
      g.lineTo(x, y);
    }
    g.stroke();
  }
  g.globalAlpha = 1;
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.anisotropy = 8;
  barkMaterial = new THREE.MeshStandardMaterial({
    map,
    color: 0xffffff,
    roughness: 0.94,
    metalness: 0,
    envMapIntensity: 0.28
  });
  barkMaterial.name = 'bark';
  return barkMaterial;
}
