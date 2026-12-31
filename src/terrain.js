import * as THREE from 'three';
import { terrainY, groundAt, minFootprintY, STADIUM_CX, STADIUM_CS } from './coords.js';
import { WEALDSTONE_BROOK, brookCrossingAt, distanceToPolyline } from './brookPlan.js';
import { beveledPrismMesh, join, loft, scaleMesh, toGeometry, translate, smoothShade, flatShade } from './procedural-mesh.js';

// Non-linear coordinate warp concentrates vertex density (~3.8 m - 9 m) in the
// station/Olympic Way/Stadium core while stretching smoothly out to +/- 1850 m
// to close the horizon without sky leaks or hard plane edges.
function warpCoord(u, maxHalfSpan, linearWeight = 0.24) {
  const a = Math.abs(u);
  const w = linearWeight * a + (1 - linearWeight) * Math.pow(a, 2.15);
  return Math.sign(u) * w * maxHalfSpan;
}

function seeded(i) {
  const n = Math.sin(i * 12.9898 + 78.233) * 43758.5453;
  return n - Math.floor(n);
}

// Compute terrain vertex colour with urban core, meadow patina, hill grass, and limestone/clay slope wash.
function fillTerrainVertexColor(outColor, x, y, s, slopeHint, palettes) {
  const { urbanDark, urbanPlaza, parkGrass, hillGrass, meadowGold, screeStone, ballastSlate } = palettes;
  const dist = Math.hypot(x - 40, s - 420);
  const inCutting = s < -18 && Math.abs(x - (-0.19 * Math.max(0, -s))) < 34;
  const dp = (dist - 880) / 360;
  const inPark = Math.exp(-(dp * dp));
  if (inCutting) {
    outColor.copy(ballastSlate).lerp(screeStone, Math.min(0.45, slopeHint * 0.9));
    return;
  }
  if (dist < 490) {
    const plazaMix = Math.max(0, 1 - Math.abs(x) / 90);
    outColor.copy(urbanDark).lerp(urbanPlaza, plazaMix * 0.45);
    return;
  }
  const hillMix = Math.min(1, Math.max(0, (y - 5) / 28));
  const greenMix = Math.min(1, (dist - 490) / 320);
  const patch = 0.5 + 0.5 * Math.sin(x * 0.011 + 0.7 * Math.cos(s * 0.009));
  outColor.copy(urbanDark)
    .lerp(parkGrass, greenMix * (0.58 + 0.34 * inPark))
    .lerp(hillGrass, hillMix * 0.72)
    .lerp(meadowGold, hillMix * patch * 0.22);
  if (slopeHint > 0.14) {
    outColor.lerp(screeStone, Math.min(0.55, (slopeHint - 0.14) * 1.45));
  }
}

// Causal 3-scale terrain shader driven by world coordinates, normal slope, bedding strata,
// and brook/cutting dampness. Preserves Three.js chunk boundaries so contactLight.js hooks cleanly.
function enhanceTerrainMaterial(mat) {
  const baseKey = mat.customProgramCacheKey ? mat.customProgramCacheKey() : '';
  mat.customProgramCacheKey = () => `${baseKey}|terrain-fields-v1`;
  mat.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vTerrainWorld;\nvarying vec3 vTerrainWorldN;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvec4 _twPos = modelMatrix * vec4(transformed, 1.0);\nvTerrainWorld = _twPos.xyz;\nvTerrainWorldN = normalize(mat3(modelMatrix) * objectNormal);');

    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>
varying vec3 vTerrainWorld;
varying vec3 vTerrainWorldN;
float _tHash(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}
float _tNoise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(_tHash(i), _tHash(i + vec2(1.0, 0.0)), f.x),
    mix(_tHash(i + vec2(0.0, 1.0)), _tHash(i + vec2(1.0, 1.0)), f.x),
    f.y
  );
}
float _tFbm(vec2 p) {
  float a = 0.55, v = 0.0;
  for (int i = 0; i < 3; i++) {
    v += a * _tNoise(p);
    p = p * 2.07 + vec2(13.1, 7.7);
    a *= 0.48;
  }
  return v;
}`)
      .replace('#include <color_fragment>', `#include <color_fragment>
  float _tDist = length(vTerrainWorld - cameraPosition);
  float _tNearFade = 1.0 - smoothstep(22.0, 120.0, _tDist);
  float _tMidFade = 1.0 - smoothstep(260.0, 1600.0, _tDist);
  vec2 _tXZ = vTerrainWorld.xz;
  vec2 _tWarp = vec2(_tNoise(_tXZ * 0.008), _tNoise(_tXZ * 0.008 + 19.3));
  float _tMacro = _tFbm(_tXZ * 0.009 + _tWarp * 0.65);
  float _tMeso = _tFbm(_tXZ * 0.065 + _tWarp * 0.35);
  float _tDetail = _tNoise(_tXZ * 0.42);
  float _tSlope = 1.0 - clamp(vTerrainWorldN.y, 0.0, 1.0);
  float _tSteep = smoothstep(0.09, 0.36, _tSlope);
  // Sedimentary chalk/ragstone bedding along hills & rail cutting
  float _tStrata = 0.5 + 0.5 * sin(vTerrainWorld.y * 1.55 + _tMacro * 4.2 + _tXZ.x * 0.014);
  float _tBasinRadial = length(_tXZ - vec2(40.0, -420.0));
  float _tGreenMask = smoothstep(460.0, 740.0, _tBasinRadial);
  // Meadow tint modulation (clover, drier ochre grass crests, damp valley soil)
  vec3 _tMeadow = mix(vec3(0.18, 0.25, 0.14), vec3(0.32, 0.34, 0.19), _tMacro * 0.72 + _tMeso * 0.28);
  vec3 _tScree = mix(vec3(0.34, 0.32, 0.28), vec3(0.50, 0.47, 0.40), _tStrata * 0.65 + _tMeso * 0.35);
  diffuseColor.rgb *= mix(0.92, 1.08, mix(0.5, _tMacro, _tMidFade));
  diffuseColor.rgb = mix(diffuseColor.rgb, _tMeadow, _tGreenMask * 0.42 * _tMidFade);
  diffuseColor.rgb = mix(diffuseColor.rgb, _tScree, _tSteep * (0.35 + 0.45 * _tMidFade));
  diffuseColor.rgb *= mix(0.94, 1.06, mix(0.5, _tDetail, _tNearFade));`)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
  float _rMeso = _tFbm(vTerrainWorld.xz * 0.065);
  float _rSlope = smoothstep(0.10, 0.38, 1.0 - clamp(vTerrainWorldN.y, 0.0, 1.0));
  roughnessFactor = clamp(mix(roughnessFactor, mix(0.96, 0.80, _rMeso), 0.35) - _rSlope * 0.08, 0.68, 0.99);`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
  float _nFade = (1.0 - smoothstep(14.0, 82.0, length(vTerrainWorld - cameraPosition))) * 0.24;
  if (_nFade > 0.01) {
    float _h0 = _tFbm(vTerrainWorld.xz * 0.32);
    float _hx = _tFbm((vTerrainWorld.xz + vec2(0.45, 0.0)) * 0.32);
    float _hz = _tFbm((vTerrainWorld.xz + vec2(0.0, 0.45)) * 0.32);
    vec3 _gradW = normalize(vec3((_h0 - _hx) * _nFade, 1.0, (_h0 - _hz) * _nFade));
    vec3 _pertV = normalize(mat3(viewMatrix) * _gradW);
    normal = normalize(mix(normal, _pertV, 0.38));
  }`);
  };
}

// Jointed stratified limestone/ragstone outcrop built from chamfered bedding ledges.
function buildJointedOutcropGeometry(seed = 1) {
  const tiers = [];
  const tierCount = 3;
  let zBot = -0.35;
  for (let t = 0; t < tierCount; t++) {
    const vertsCount = 7 + (t % 2);
    const poly = [];
    const rx = (1.1 - t * 0.24) * (0.85 + seeded(seed + t * 17) * 0.35);
    const ry = (0.82 - t * 0.16) * (0.82 + seeded(seed + t * 23) * 0.38);
    const twist = (seeded(seed + t * 31) - 0.5) * 0.55;
    for (let i = 0; i < vertsCount; i++) {
      const a = (i / vertsCount) * Math.PI * 2 + twist;
      const radMod = 0.72 + seeded(seed * 19 + t * 41 + i * 7) * 0.48;
      poly.push([
        Math.cos(a) * rx * radMod,
        Math.sin(a) * ry * radMod
      ]);
    }
    const h = 0.48 + seeded(seed + t * 11) * 0.36;
    const slab = beveledPrismMesh(poly, zBot, zBot + h, 0.045, 0.08, 1);
    translate(slab, [(seeded(seed + t * 53) - 0.5) * 0.28, (seeded(seed + t * 59) - 0.5) * 0.22, 0]);
    tiers.push(slab);
    zBot += h * 0.78;
  }
  const combined = join(tiers);
  flatShade(combined);
  return toGeometry(combined, 0.5);
}

// Articulated multi-tier hillside woodland ridge cluster (structured trunk + stepped oak canopy lobes).
function buildWoodlandClusterGeometry() {
  const parts = [];
  const trunk = loft([
    [[-0.35, -0.35, 0], [0.35, -0.35, 0], [0.35, 0.35, 0], [-0.35, 0.35, 0]],
    [[-0.22, -0.22, 3.2], [0.22, -0.22, 3.2], [0.22, 0.22, 3.2], [-0.22, 0.22, 3.2]]
  ], { closeU: false, closeV: true, capStart: true, capEnd: true });
  parts.push(trunk);

  const offsets = [
    [0, 0, 3.2, 2.5, 2.2, 1.0],
    [-1.4, 0.7, 2.7, 1.8, 1.6, 0.85],
    [1.35, -0.55, 2.9, 1.9, 1.7, 0.9],
    [0.2, 1.25, 3.4, 1.7, 1.5, 0.85],
    [0, 0, 4.7, 1.55, 1.45, 0.75]
  ];
  for (let i = 0; i < offsets.length; i++) {
    const [ox, oy, oz, rxy, h, squash] = offsets[i];
    const poly = [];
    for (let k = 0; k < 7; k++) {
      const a = (k / 7) * Math.PI * 2 + i * 0.37;
      const rad = rxy * (0.86 + 0.24 * Math.sin(k * 2.3 + i));
      poly.push([Math.cos(a) * rad, Math.sin(a) * rad * squash]);
    }
    const crown = beveledPrismMesh(poly, oz, oz + h, h * 0.28, rxy * 0.22, 2);
    translate(crown, [ox, oy, 0]);
    parts.push(crown);
  }
  const tree = join(parts);
  smoothShade(tree, 42);
  scaleMesh(tree, 1.35);
  return toGeometry(tree, 0.25);
}

export function addTerrain({ root, textures }) {
  const group = new THREE.Group();
  group.name = 'wembleyTerrain';

  // --------------------------------------------------- Continuous heightfield
  // Centered at (x = 40, s = 420) so dense cells cover station -> Stadium -> LDO
  // while outer cells span [-1810..+1890, -1430..+2270].
  const N = 152;
  const centerX = 40;
  const centerS = 420;
  const halfSpan = 1850;
  // Retain the horizon grid, but resolve narrow cuts and the stair foot locally.
  const axis = (center, extra) => [...new Set([
    ...Array.from({length:N+1},(_,i)=>center+warpCoord(i/N*2-1,halfSpan,.26)),
    ...extra
  ])].sort((a,b)=>a-b);
  const range = (a,b,step) => Array.from({length:Math.round((b-a)/step)+1},(_,i)=>a+i*step);
  const xs=axis(centerX,[...range(-12,12,2),...range(70,225,1)]);
  const ss=axis(centerS,[...range(-48,76,1),...range(0,20,.25)]);
  const nx=xs.length, ns=ss.length;
  const count = nx * ns;
  const pos = new Float32Array(count * 3);
  const uv = new Float32Array(count * 2);
  const col = new Float32Array(count * 3);

  const palettes = {
    urbanDark: new THREE.Color(0x52555a),
    urbanPlaza: new THREE.Color(0x64686d),
    parkGrass: new THREE.Color(0x4b633c),
    hillGrass: new THREE.Color(0x4f6840),
    meadowGold: new THREE.Color(0x6f7345),
    screeStone: new THREE.Color(0x7d7668),
    ballastSlate: new THREE.Color(0x43464b)
  };
  const cTmp = new THREE.Color();

  for (let j = 0; j < ns; j++) {
    const s = ss[j];
    for (let i = 0; i < nx; i++) {
      const x = xs[i];
      let y = s > 1530 && x > -680 && x < 380 ? -3 : terrainY(x, s);
      if(s>=0 && s<=20 && Math.abs(x)<=12)y=Math.min(y,groundAt(x,s)-.16);
      // A one-cell shoulder prevents interpolation from bridging the wet ribbon.
      if(distanceToPolyline(x,s,WEALDSTONE_BROOK.points)<3)
        y=Math.min(y,WEALDSTONE_BROOK.waterY-.24);
      const idx = j * nx + i;
      pos[idx * 3] = x;
      pos[idx * 3 + 1] = y;
      pos[idx * 3 + 2] = -s;
      uv[idx * 2] = x * 0.04;
      uv[idx * 2 + 1] = s * 0.04;

      const gx = (terrainY(x + 2.5, s) - terrainY(x - 2.5, s)) * 0.2;
      const gs = (terrainY(x, s + 2.5) - terrainY(x, s - 2.5)) * 0.2;
      const slopeHint = Math.min(1, Math.hypot(gx, gs));
      fillTerrainVertexColor(cTmp, x, y, s, slopeHint, palettes);
      col[idx * 3] = cTmp.r;
      col[idx * 3 + 1] = cTmp.g;
      col[idx * 3 + 2] = cTmp.b;
    }
  }

  const indices = new Uint32Array((nx-1) * (ns-1) * 6);
  let k = 0;
  for (let j = 0; j < ns-1; j++) {
    for (let i = 0; i < nx-1; i++) {
      const a = j * nx + i;
      const b = a + 1;
      const c = a + nx;
      const d = c + 1;
      // Front face up (+Y) with world x = +u, world z = -s (-v)
      indices[k++] = a; indices[k++] = b; indices[k++] = c;
      indices[k++] = b; indices[k++] = d; indices[k++] = c;
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  geo.setIndex(new THREE.BufferAttribute(indices, 1));
  geo.computeVertexNormals();

  const groundMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    vertexColors: true,
    roughness: 0.94,
    metalness: 0.0
  });
  enhanceTerrainMaterial(groundMat);
  const terrainMesh = new THREE.Mesh(geo, groundMat);
  terrainMesh.receiveShadow = true;
  group.add(terrainMesh);

  // Continue the heightfield north of the playable Wembley basin so Barn Hill
  // reads as a distant skyline rather than an expansion of the walkable district.
  const northRows = 36;
  const northReach = 720;
  const northCount = (N + 1) * (northRows + 1);
  const northPos = new Float32Array(northCount * 3);
  const northUv = new Float32Array(northCount * 2);
  const northCol = new Float32Array(northCount * 3);
  for (let j = 0; j <= northRows; j++) {
    const s = centerS - halfSpan - northReach + (j / northRows) * northReach;
    for (let i = 0; i <= N; i++) {
      const u = (i / N) * 2 - 1;
      const x = centerX + warpCoord(u, halfSpan, 0.26);
      const y = terrainY(x, s);
      const idx = j * (N + 1) + i;
      northPos[idx * 3] = x;
      northPos[idx * 3 + 1] = y;
      northPos[idx * 3 + 2] = -s;
      northUv[idx * 2] = x * 0.04;
      northUv[idx * 2 + 1] = s * 0.04;

      const gx = (terrainY(x + 6, s) - terrainY(x - 6, s)) / 12;
      const gs = (terrainY(x, s + 6) - terrainY(x, s - 6)) / 12;
      fillTerrainVertexColor(cTmp, x, y, s, Math.min(1, Math.hypot(gx, gs)), palettes);
      northCol[idx * 3] = cTmp.r;
      northCol[idx * 3 + 1] = cTmp.g;
      northCol[idx * 3 + 2] = cTmp.b;
    }
  }
  const northIndices = new Uint32Array(N * northRows * 6);
  let northK = 0;
  for (let j = 0; j < northRows; j++) {
    for (let i = 0; i < N; i++) {
      const a = j * (N+1) + i, b = a + 1, c = a + N + 1, d = c + 1;
      northIndices[northK++] = a; northIndices[northK++] = b; northIndices[northK++] = c;
      northIndices[northK++] = b; northIndices[northK++] = d; northIndices[northK++] = c;
    }
  }
  const northGeo = new THREE.BufferGeometry();
  northGeo.setAttribute('position', new THREE.BufferAttribute(northPos, 3));
  northGeo.setAttribute('uv', new THREE.BufferAttribute(northUv, 2));
  northGeo.setAttribute('color', new THREE.BufferAttribute(northCol, 3));
  northGeo.setIndex(new THREE.BufferAttribute(northIndices, 1));
  northGeo.computeVertexNormals();
  const northMesh = new THREE.Mesh(northGeo, groundMat);
  northMesh.name = 'northern hill backdrop';
  northMesh.receiveShadow = true;
  group.add(northMesh);

  // ----------------------------- Seamless outer horizon closure skirts (North, West, East)
  // Stitched directly onto the perimeter edges so high views never show sky leaking below ridges,
  // while stopping before Zone 1 / Thames / Wharf to the south (s > 2270).
  const skirtSteps = 8;
  const skirtSpan = 2400;
  const addSkirtBand = (name, samples, outwardFn) => {
    const segs = samples.length - 1;
    const pArr = new Float32Array((segs + 1) * (skirtSteps + 1) * 3);
    const uArr = new Float32Array((segs + 1) * (skirtSteps + 1) * 2);
    const cArr = new Float32Array((segs + 1) * (skirtSteps + 1) * 3);
    const iArr = new Uint32Array(segs * skirtSteps * 6);
    for (let i = 0; i <= segs; i++) {
      const [bx, by, bs] = samples[i];
      for (let r = 0; r <= skirtSteps; r++) {
        const t = r / skirtSteps;
        const [x, s] = outwardFn(bx, bs, t);
        const swell = (22 + 16 * Math.sin(x * 0.0014) * Math.cos(s * 0.0013)) * Math.pow(t, 0.85);
        const y = r === 0 ? by : by * (1 - t * 0.65) + swell;
        const idx = r * (segs + 1) + i;
        pArr[idx * 3] = x;
        pArr[idx * 3 + 1] = y;
        pArr[idx * 3 + 2] = -s;
        uArr[idx * 2] = x * 0.04;
        uArr[idx * 2 + 1] = s * 0.04;
        cTmp.copy(palettes.parkGrass).lerp(palettes.hillGrass, 0.5 + 0.5 * t);
        cArr[idx * 3] = cTmp.r;
        cArr[idx * 3 + 1] = cTmp.g;
        cArr[idx * 3 + 2] = cTmp.b;
      }
    }
    let idxK = 0;
    for (let r = 0; r < skirtSteps; r++) {
      for (let i = 0; i < segs; i++) {
        const a = r * (segs + 1) + i, b = a + 1, c = a + segs + 1, d = c + 1;
        iArr[idxK++] = a; iArr[idxK++] = c; iArr[idxK++] = b;
        iArr[idxK++] = b; iArr[idxK++] = c; iArr[idxK++] = d;
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pArr, 3));
    g.setAttribute('uv', new THREE.BufferAttribute(uArr, 2));
    g.setAttribute('color', new THREE.BufferAttribute(cArr, 3));
    g.setIndex(new THREE.BufferAttribute(iArr, 1));
    g.computeVertexNormals();
    const mesh = new THREE.Mesh(g, groundMat);
    mesh.name = name;
    group.add(mesh);
  };

  // Northern edge (southmost row of northMesh: j = 0, facing -s outward)
  const northEdge = [];
  for (let i = 0; i <= N; i++) {
    northEdge.push([northPos[i * 3], northPos[i * 3 + 1], -northPos[i * 3 + 2]]);
  }
  addSkirtBand('horizon skirt north', northEdge, (bx, bs, t) => [
    bx * (1 + 1.15 * t),
    bs - t * skirtSpan
  ]);

  // East edge (i = 0, -x outward) from far north to main grid south
  const eastEdge = [];
  for (let j = 0; j < northRows; j++) {
    const idx = j * (N + 1);
    eastEdge.push([northPos[idx * 3], northPos[idx * 3 + 1], -northPos[idx * 3 + 2]]);
  }
  for (let j = 0; j < ns; j++) {
    const idx = j * nx;
    eastEdge.push([pos[idx * 3], pos[idx * 3 + 1], -pos[idx * 3 + 2]]);
  }
  eastEdge.reverse();
  addSkirtBand('horizon skirt east', eastEdge, (bx, bs, t) => [
    bx - t * skirtSpan,
    bs * (1 + 0.35 * t * (bs < 1500 ? 1 : 0))
  ]);

  // West edge (i = N, +x outward)
  const westEdge = [];
  for (let j = 0; j < northRows; j++) {
    const idx = j * (N + 1) + N;
    westEdge.push([northPos[idx * 3], northPos[idx * 3 + 1], -northPos[idx * 3 + 2]]);
  }
  for (let j = 0; j < ns; j++) {
    const idx = j * nx + nx-1;
    westEdge.push([pos[idx * 3], pos[idx * 3 + 1], -pos[idx * 3 + 2]]);
  }
  addSkirtBand('horizon skirt west', westEdge, (bx, bs, t) => [
    bx + t * skirtSpan,
    bs * (1 + 0.35 * t * (bs < 1500 ? 1 : 0))
  ]);

  // ----------------------------- Jointed limestone/claystone outcrops & talus ledges
  // Adds geological bedding & rocky contrast along Wealdstone Brook banks (south of Bridge Rd),
  // railway cutting wall footings, and northern hill escarpments.
  const outcropGeoA = buildJointedOutcropGeometry(7);
  const outcropGeoB = buildJointedOutcropGeometry(19);
  const rockMat = new THREE.MeshStandardMaterial({
    color: 0x7a756b,
    roughness: 0.90,
    metalness: 0.04
  });
  const rockTransforms = [];
  const pushRock = (x, s, sx, sy, sz, rotY, yBias = -0.08) => {
    rockTransforms.push({ x, y: terrainY(x, s) + yBias, s, sx, sy, sz, rotY });
  };
  // Brook outer banks south of Bridge Road (strictly outside waterWidth * 0.5 + 0.45 m)
  const brookPts = WEALDSTONE_BROOK.points;
  for (let i = 1; i < brookPts.length; i++) {
    const [ax, as] = brookPts[i - 1], [bx, bs] = brookPts[i];
    const len = Math.hypot(bx - ax, bs - as) || 1;
    const nx = -(bs - as) / len, ns = (bx - ax) / len;
    for (let step = 0.2; step <= 0.85; step += 0.32) {
      const px = ax + (bx - ax) * step;
      const ps = as + (bs - as) * step;
      if (ps <= -5 || brookCrossingAt(px, ps)) continue;
      for (const side of [-1, 1]) {
        if (seeded(Math.round((px + ps) * 3) + side * 7) < 0.35) continue;
        const offset = 2.65 + seeded(Math.round(px * 11 + ps * 5 + side)) * 0.85;
        const rx = px + nx * side * offset;
        const rs = ps + ns * side * offset;
        pushRock(
          rx, rs,
          0.65 + seeded(i * 13 + step * 7) * 0.55,
          0.42 + seeded(i * 17 + side) * 0.34,
          0.60 + seeded(i * 29 + step * 11) * 0.5,
          Math.atan2(bx - ax, -(bs - as)) + seeded(i + side * 5) * 0.8,
          -0.16
        );
      }
    }
  }
  // Railway cutting embankment toe boulders (outside 26.5 m brick wall base)
  for (let r = 0; r < 14; r++) {
    const s = -36 - r * 12;
    const trackCenter = -0.19 * Math.max(0, -s);
    const side = r % 2 === 0 ? 1 : -1;
    const x = trackCenter + side * (28.8 + seeded(r * 7) * 4.5);
    pushRock(x, s, 1.3 + seeded(r * 13) * 1.1, 0.75 + seeded(r * 5) * 0.55, 1.15, seeded(r * 19) * Math.PI);
  }
  // Barn Hill & Harrow escarpment crags
  for (let r = 0; r < 10; r++) {
    const rx = (r % 2 === 0 ? -210 : 1240) + (seeded(r * 31) - 0.5) * 260;
    const rs = (r % 2 === 0 ? -1510 : -490) + (seeded(r * 37) - 0.5) * 220;
    pushRock(rx, rs, 2.8 + seeded(r * 11) * 2.4, 1.3 + seeded(r * 13) * 1.1, 2.4, seeded(r * 23) * Math.PI, -0.35);
  }

  const rockDummy = new THREE.Object3D();
  const rockTint = new THREE.Color();
  const rockShades = [0x7d776d, 0x6b675f, 0x8a8376, 0x62655d];
  const rocksA = new THREE.InstancedMesh(outcropGeoA, rockMat, Math.ceil(rockTransforms.length / 2));
  const rocksB = new THREE.InstancedMesh(outcropGeoB, rockMat, Math.floor(rockTransforms.length / 2));
  rocksA.receiveShadow = rocksB.receiveShadow = true;
  rocksA.castShadow = rocksB.castShadow = true;
  let ia = 0, ib = 0;
  rockTransforms.forEach((rt, idx) => {
    rockDummy.position.set(rt.x, rt.y, -rt.s);
    rockDummy.rotation.set(0, rt.rotY, 0);
    rockDummy.scale.set(rt.sx, rt.sy, rt.sz);
    rockDummy.updateMatrix();
    rockTint.setHex(rockShades[idx % rockShades.length]);
    if (idx % 2 === 0) {
      rocksA.setMatrixAt(ia, rockDummy.matrix);
      rocksA.setColorAt(ia++, rockTint);
    } else {
      rocksB.setMatrixAt(ib, rockDummy.matrix);
      rocksB.setColorAt(ib++, rockTint);
    }
  });
  rocksA.instanceMatrix.needsUpdate = true;
  if (rocksA.instanceColor) rocksA.instanceColor.needsUpdate = true;
  rocksB.instanceMatrix.needsUpdate = true;
  if (rocksB.instanceColor) rocksB.instanceColor.needsUpdate = true;
  group.add(rocksA, rocksB);

  // ----------------------------- Far hillside woodland ridge clusters (Barn Hill & Harrow)
  const woodlandGeo = buildWoodlandClusterGeometry();
  const woodlandMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.90,
    metalness: 0.02
  });
  const woodPts = [];
  for (let i = 0; i < 64; i++) {
    const cluster = i < 36 ? { cx: -240, cs: -1560, rx: 320, rs: 260 } : { cx: 1360, cs: -520, rx: 420, rs: 340 };
    const ang = seeded(i * 17 + 3) * Math.PI * 2;
    const rad = Math.sqrt(seeded(i * 23 + 9));
    const wx = cluster.cx + Math.cos(ang) * cluster.rx * rad;
    const ws = cluster.cs + Math.sin(ang) * cluster.rs * rad;
    const wy = terrainY(wx, ws) - 0.6;
    const sc = 1.6 + seeded(i * 29) * 1.9;
    woodPts.push({ wx, wy, ws, sc, rot: seeded(i * 41) * Math.PI * 2 });
  }
  const woodlandMesh = new THREE.InstancedMesh(woodlandGeo, woodlandMat, woodPts.length);
  woodlandMesh.receiveShadow = true;
  const woodTint = new THREE.Color();
  const foliagePalette = [0x3d5530, 0x486238, 0x5d6738, 0x6f6037, 0x364b2c];
  woodPts.forEach((wp, idx) => {
    rockDummy.position.set(wp.wx, wp.wy, -wp.ws);
    rockDummy.rotation.set(0, wp.rot, 0);
    rockDummy.scale.set(wp.sc, wp.sc * (0.85 + seeded(idx * 7) * 0.35), wp.sc);
    rockDummy.updateMatrix();
    woodlandMesh.setMatrixAt(idx, rockDummy.matrix);
    woodTint.setHex(foliagePalette[idx % foliagePalette.length]);
    woodlandMesh.setColorAt(idx, woodTint);
  });
  woodlandMesh.instanceMatrix.needsUpdate = true;
  if (woodlandMesh.instanceColor) woodlandMesh.instanceColor.needsUpdate = true;
  group.add(woodlandMesh);

  // ----------------------------- Railway cutting brick retaining walls (north of Bridge Rd)
  const wallMap = textures?.materials?.['brick-grey']?.map?.clone();
  wallMap?.repeat.set(80, 3);
  const wallBrickMat = new THREE.MeshStandardMaterial({
    color: 0x6b5c52,
    map: wallMap ?? null,
    roughness: 0.9,
    metalness: 0.0
  });
  const copingMat = new THREE.MeshStandardMaterial({
    color: 0x9ca0a4,
    roughness: 0.85,
    metalness: 0.05
  });
  for (const side of [-1, 1]) {
    const wallLen = 195;
    const xStart = side * 26.5;
    const xEnd = xStart - 0.19 * wallLen;
    const sStart = -18;
    const sEnd = sStart - wallLen;
    const dx = xEnd - xStart;
    const ds = sEnd - sStart;
    const len = Math.hypot(dx, ds);
    const angle = Math.atan2(dx, -ds);
    const midX = (xStart + xEnd) * 0.5;
    const midS = (sStart + sEnd) * 0.5;

    const wall = new THREE.Mesh(new THREE.BoxGeometry(1.1, 7.2, len), wallBrickMat);
    wall.position.set(midX, 1.5, -midS);
    wall.rotation.y = angle;
    wall.castShadow = true;
    wall.receiveShadow = true;
    group.add(wall);

    const coping = new THREE.Mesh(new THREE.BoxGeometry(1.32, 0.32, len), copingMat);
    coping.position.set(midX, 5.2, -midS);
    coping.rotation.y = angle;
    group.add(coping);
  }

  // ------------------------------ Suburban Brent/Neasden/Wembley Central context ring
  // Instanced low-rise London brick terraces & light-industrial blocks in the
  // 520 m - 1480 m belt so the skyline has authentic urban continuation in all directions.
  const suburbGeo = new THREE.BoxGeometry(1, 1, 1);
  // Six vertices define a longitudinal ridge with two hipped ends.
  const roofShell = new THREE.BufferGeometry();
  roofShell.setAttribute('position', new THREE.Float32BufferAttribute([
    -.5,0,.5, .5,0,.5, .5,0,-.5, -.5,0,-.5, -.32,1,0, .32,1,0
  ], 3));
  roofShell.setIndex([0,1,5, 0,5,4, 1,2,5, 2,3,4, 2,4,5, 3,0,4, 0,3,2, 0,2,1]);
  const roofGeo = roofShell.toNonIndexed();
  roofGeo.computeVertexNormals();
  const suburbWallMat = new THREE.MeshStandardMaterial({
    color: 0xc2b7aa,
    roughness: 0.86,
    metalness: 0.04
  });
  const suburbRoofMat = new THREE.MeshStandardMaterial({
    color: 0x5c534e,
    roughness: 0.88,
    metalness: 0.08
  });

  const placements = [];
  for (let i = 0; i < 190; i++) {
    const a = (i / 190) * Math.PI * 2 + (seeded(i * 3 + 1) - 0.5) * 0.05;
    const r = 560 + seeded(i * 3 + 2) * 860;
    const x = Math.cos(a) * r;
    const s = 410 + Math.sin(a) * r;
    // Keep clear of Wembley Stadium envelope and NW rail cutting
    if (Math.hypot(x - STADIUM_CX, s - STADIUM_CS) < 260) continue;
    if (s < -12 && Math.abs(x - (-0.19 * Math.max(0, -s))) < 62) continue;
    const w = 18 + seeded(i * 5 + 1) * 32;
    const d = 14 + seeded(i * 5 + 2) * 26;
    const h = 8.5 + seeded(i * 5 + 3) * (r < 780 ? 22 : 12);
    const rot = a + (seeded(i * 5 + 4) - 0.5) * 0.4;
    const footprint = [[-1,-1],[1,-1],[1,1],[-1,1]].map(([u,v]) => [
      x + .5*(u*w*Math.cos(rot) + v*d*Math.sin(rot)),
      s + .5*(u*w*Math.sin(rot) - v*d*Math.cos(rot))
    ]);
    const y = Math.min(terrainY(x,s)-1.2, minFootprintY(footprint,1.2));
    placements.push({x,y,s,w,h:h + terrainY(x,s)-1.2-y,d,rot});
  }

  const dummy = new THREE.Object3D();
  const blocks = new THREE.InstancedMesh(suburbGeo, suburbWallMat, placements.length);
  const roofs = new THREE.InstancedMesh(roofGeo, suburbRoofMat, placements.length);
  blocks.receiveShadow = true;
  const wallTint = new THREE.Color();
  const palette = [0x9f8b7d, 0xb6a99c, 0x878d93, 0x7a685d, 0xc3bbb0];
  placements.forEach((p, idx) => {
    dummy.position.set(p.x, p.y + p.h * 0.5, -p.s);
    dummy.rotation.set(0, p.rot, 0);
    dummy.scale.set(p.w, p.h, p.d);
    dummy.updateMatrix();
    blocks.setMatrixAt(idx, dummy.matrix);
    wallTint.setHex(palette[idx % palette.length]);
    blocks.setColorAt(idx, wallTint);

    const roofH = Math.min(4.2, p.d * 0.25);
    dummy.position.set(p.x, p.y + p.h - .04, -p.s);
    dummy.scale.set(p.w * 1.02, roofH, p.d * 1.02);
    dummy.updateMatrix();
    roofs.setMatrixAt(idx, dummy.matrix);
  });
  blocks.instanceMatrix.needsUpdate = true;
  if (blocks.instanceColor) blocks.instanceColor.needsUpdate = true;
  roofs.instanceMatrix.needsUpdate = true;
  group.add(blocks, roofs);

  // Marylebone / Baker Street urban ground apron (s = 2380..2800, south of main 2270 m grid)
  const bakerGround = new THREE.Mesh(
    // Cut back the north-west corner under the park. The old apron
    // crossed the submerged southern arm of the Boating Lake.
    new THREE.ShapeGeometry(new THREE.Shape([
      [-260,-170],[-75,-170],[-75,-230],[260,-230],[260,230],[-260,230]
    ].map(([x,y])=>new THREE.Vector2(x,y)))),
    new THREE.MeshStandardMaterial({ color: 0x55585e, roughness: 0.94, metalness: 0.0 })
  );
  bakerGround.rotation.x = -Math.PI / 2;
  bakerGround.position.set(35, -0.04, -2585);
  bakerGround.receiveShadow = true;
  group.add(bakerGround);

  // Join the exact last row to a lower apron extending beneath Zone 1.
  const seam = [], faces = [];
  for (let i=0; i<nx; i++) {
    const k = 3*((ns-1)*nx+i);
    const apronY=pos[k]>-500 && pos[k]<180 ? -3 : -.24;
    seam.push(pos[k],pos[k+1],pos[k+2], pos[k],apronY,-2355, pos[k],-.24,-3200);
    for (let j=0; i<nx-1 && j<2; j++) {
      const a = i*3+j;
      faces.push(a,a+3,a+1, a+3,a+4,a+1);
    }
  }
  const apron = new THREE.BufferGeometry();
  apron.setAttribute('position',new THREE.Float32BufferAttribute(seam,3));
  apron.setIndex(faces);
  apron.computeVertexNormals();
  group.add(new THREE.Mesh(apron,bakerGround.material));

  root.add(group);
  return {
    group,
    terrainMesh,
    bounds: { centerX, centerS, halfSpan }
  };
}
