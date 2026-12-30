import * as THREE from 'three';
import { terrainY, minFootprintY, STADIUM_CX, STADIUM_CS } from './coords.js';

// Non-linear coordinate warp concentrates vertex density (~4.5 m - 10 m) in the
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

export function addTerrain({ root, textures }) {
  const group = new THREE.Group();
  group.name = 'wembleyTerrain';

  // --------------------------------------------------- Continuous heightfield
  // Centered at (x = 40, s = 420) so dense cells cover station -> Stadium -> LDO
  // while outer cells span [-1810..+1890, -1430..+2270].
  const N = 136;
  const centerX = 40;
  const centerS = 420;
  const halfSpan = 1850;
  const count = (N + 1) * (N + 1);
  const pos = new Float32Array(count * 3);
  const uv = new Float32Array(count * 2);
  const col = new Float32Array(count * 3);

  const urbanDark = new THREE.Color(0x52555a);
  const urbanPlaza = new THREE.Color(0x64686d);
  const parkGrass = new THREE.Color(0x4b633c);
  const hillGrass = new THREE.Color(0x4f6840);
  const ballastSlate = new THREE.Color(0x43464b);
  const cTmp = new THREE.Color();

  for (let j = 0; j <= N; j++) {
    const v = (j / N) * 2 - 1;
    const s = centerS + warpCoord(v, halfSpan, 0.26);
    for (let i = 0; i <= N; i++) {
      const u = (i / N) * 2 - 1;
      const x = centerX + warpCoord(u, halfSpan, 0.26);
      const y = s>1530 && x>-680 && x<380 ? -3 : terrainY(x, s);
      const idx = j * (N + 1) + i;
      pos[idx * 3] = x;
      pos[idx * 3 + 1] = y;
      pos[idx * 3 + 2] = -s;
      uv[idx * 2] = x * 0.04;
      uv[idx * 2 + 1] = s * 0.04;

      const dist = Math.hypot(x - 40, s - 420);
      const inCutting = s < -18 && Math.abs(x - (-0.19 * Math.max(0, -s))) < 34;
      const dp = (dist - 880) / 360;
      const inPark = Math.exp(-(dp * dp));
      if (inCutting) {
        cTmp.copy(ballastSlate);
      } else if (dist < 490) {
        const plazaMix = Math.max(0, 1 - Math.abs(x) / 90);
        cTmp.copy(urbanDark).lerp(urbanPlaza, plazaMix * 0.45);
      } else {
        const hillMix = Math.min(1, Math.max(0, (y - 6) / 28));
        const greenMix = Math.min(1, (dist - 490) / 320);
        cTmp.copy(urbanDark).lerp(parkGrass, greenMix * (0.55 + 0.35 * inPark)).lerp(hillGrass, hillMix * 0.7);
      }
      col[idx * 3] = cTmp.r;
      col[idx * 3 + 1] = cTmp.g;
      col[idx * 3 + 2] = cTmp.b;
    }
  }

  const indices = new Uint32Array(N * N * 6);
  let k = 0;
  for (let j = 0; j < N; j++) {
    for (let i = 0; i < N; i++) {
      const a = j * (N + 1) + i;
      const b = a + 1;
      const c = a + (N + 1);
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
  const terrainMesh = new THREE.Mesh(geo, groundMat);
  terrainMesh.receiveShadow = true;
  group.add(terrainMesh);

  // Continue the heightfield north of the playable Wembley basin so Barn Hill
  // reads as a distant skyline rather than an expansion of the walkable district.
  const northRows = 32;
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

      const dist = Math.hypot(x - 40, s - 420);
      const dp = (dist - 880) / 360;
      const inPark = Math.exp(-(dp * dp));
      const hillMix = Math.min(1, Math.max(0, (y - 6) / 28));
      const greenMix = Math.min(1, (dist - 490) / 320);
      cTmp.copy(urbanDark).lerp(parkGrass, greenMix * (0.55 + 0.35 * inPark)).lerp(hillGrass, hillMix * 0.7);
      northCol[idx * 3] = cTmp.r;
      northCol[idx * 3 + 1] = cTmp.g;
      northCol[idx * 3 + 2] = cTmp.b;
    }
  }
  const northIndices = new Uint32Array(N * northRows * 6);
  let northK = 0;
  for (let j = 0; j < northRows; j++) {
    for (let i = 0; i < N; i++) {
      const a = j * (N + 1) + i, b = a + 1, c = a + N + 1, d = c + 1;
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
  for (let i=0; i<=N; i++) {
    const k = 3*(N*(N+1)+i);
    const apronY=pos[k]>-500 && pos[k]<180 ? -3 : -.24;
    seam.push(pos[k],pos[k+1],pos[k+2], pos[k],apronY,-2355, pos[k],-.24,-3200);
    for (let j=0; i<N && j<2; j++) {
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
