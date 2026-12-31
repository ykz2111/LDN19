import * as THREE from 'three';
import { SURVEY, terrainY, minFootprintY } from './coords.js';
import { groundContacts } from './surfaceBoxes.js';
import {
  streetTreePrototypes,
  shrubPrototypes,
  createBarkMaterial,
  createShrubBarkMaterial,
  createFoliageMaterial,
  createBlossomMaterial,
  bindSeasonalTurfShader
} from './vegetation.js';
import {
  districtImpostor,
  createArchitecturePlan,
  compileArchitecturePlan,
  emitCompiledArchitecture
} from './proceduralArchitecture.js';

// Surrounding real-world contemporary Wembley Park developments compiled through
// the $threejs-procedural-architecture grammar & material-slot mesh writer:
//  - Real bay quantization (~3.25 m), exposed-edge subtraction on L/U/courtyard blocks,
//    unified corner piers, 0.30-0.44 m recessed window reveals, stone drip sills & lintels,
//    cantilevered precast balconies, double-height shopfront colonnade podiums,
//    stepped upper setbacks with soffits & coped parapets, and rooftop plant.
//  - True physical world-metre UVs across all slots so Poly Haven CC0 brick, stone,
//    granite, concrete, and rainscreen scans render with crisp parallax occlusion.
export function addDistrictBuildings({ root, textures }) {
  const group = new THREE.Group();
  group.name = 'wembleyDistrictBuildings';
  const S = textures.materials;
  const blocks=[];
  const shell=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.78});
  const contactRings = [];

  function addProceduralBlock(spec) {
    const hw = spec.width * 0.5;
    const hd = spec.depth * 0.5;
    const ring = [
      [spec.x - hw, spec.s - hd],
      [spec.x + hw, spec.s - hd],
      [spec.x + hw, spec.s + hd],
      [spec.x - hw, spec.s + hd]
    ];
    const baseY = minFootprintY(ring, 0.9);
    const groundY = terrainY(spec.x, spec.s);
    const awayFromPromenade = Math.abs(spec.x);
    const wembleyModern = [1301, 1502, 1601, 1701, 2004].includes(spec.seed) ? {
      archetype: 'wembley-modern-residential',
      wallSlot: 'render-ivory',
      secondaryWallSlot: 'panel-grey',
      podiumSlot: 'metal-dark',
      trimSlot: 'render-ivory',
      frameSlot: 'metal-dark'
    } : {};
    const plan = createArchitecturePlan({
      detailLevel: awayFromPromenade > 145 ? 'mid' : 'hero',
      ...spec,
      ...wembleyModern,
      groundY,
      baseY
    });
    const near=new THREE.Group();
    emitCompiledArchitecture(near,S,compileArchitecturePlan(plan).writer);
    const levels=[near,...[1,2,3].map(i=>districtImpostor(plan,S,i,shell))];
    for(const mesh of levels){group.add(mesh);mesh.visible=false;}
    blocks.push({levels,x:spec.x,s:spec.s,r:Math.hypot(hw,hd),level:-1});
    contactRings.push(ring);
  }

  // --------------------------------------------------- 1. Troubadour Wembley Park Theatre (3 Fulton Rd)
  addProceduralBlock({
    seed: 1101,
    x: SURVEY.troubadour.x,
    s: 196,
    width: 46,
    depth: 44,
    ry: Math.PI, // Front glazed foyer faces South (+s) onto Fulton Road
    podiumFloors: 1,
    podiumFloorHeight: 5.8,
    floors: 4,
    floorHeight: 3.9,
    crownFloors: 1,
    crownFloorHeight: 4.8,
    archetype: 'industrial-theatre',
    footprintStyle: 'rectangle',
    wallSlot: 'metal-dark',
    secondaryWallSlot: 'brick-red',
    podiumSlot: 'metal-dark',
    trimSlot: 'metal-bright',
    setback: 2.2,
    crownSetback: 8.5,
    balconyDensity: 0,
    roofEquipmentDensity: 0.65,
    entrancePortal: { side: 'front', centerU: 0, width: 12.4, depth: 3.2, height: 4.9 }
  });

  // --------------------------------------------------- 2. Wembley Park Gate / 27 Olympic Way & Landsby North
  // West block sits behind Wembley Park Market (x = -46, s = 356, clear of walk-in x = -16.45)
  addProceduralBlock({
    seed: 1201,
    x: -46,
    s: 356,
    width: 56,
    depth: 36,
    ry: Math.PI / 2, // Front faces East (+X) onto Olympic Way
    podiumFloors: 2,
    podiumFloorHeight: 3.95,
    floors: 12,
    floorHeight: 3.12,
    crownFloors: 1,
    archetype: 'wembley-brick-residential',
    footprintStyle: 'u-shape',
    wallSlot: 'brick-buff',
    podiumSlot: 'brick-red',
    trimSlot: 'stone',
    setback: 1.5,
    crownSetback: 2.8,
    balconyDensity: 0.42
  });

  // Landsby North-West Wing (flanking Olympic Way west side at x = +64, s = 332)
  addProceduralBlock({
    seed: 1202,
    x: 64,
    s: 332,
    width: 44,
    depth: 34,
    ry: -Math.PI / 2, // Front faces East (-X) toward Olympic Way
    podiumFloors: 2,
    podiumFloorHeight: 4.0,
    floors: 14,
    floorHeight: 3.12,
    crownFloors: 1,
    archetype: 'wembley-brick-residential',
    footprintStyle: 'l-shape',
    wallSlot: 'brick-red',
    podiumSlot: 'stone',
    trimSlot: 'stone',
    setback: 1.6,
    crownSetback: 2.6,
    balconyDensity: 0.46
  });

  // --------------------------------------------------- 3. Landsby South & Elvin Gardens (NW07/08)
  addProceduralBlock({
    seed: 1301,
    x: 62,
    s: 384,
    width: 38,
    depth: 34,
    ry: -Math.PI / 2,
    podiumFloors: 2,
    podiumFloorHeight: 4.0,
    floors: 16,
    floorHeight: 3.1,
    crownFloors: 1,
    archetype: 'wembley-brick-residential',
    footprintStyle: 'l-shape',
    wallSlot: 'brick-buff',
    podiumSlot: 'stone',
    trimSlot: 'stone',
    setback: 1.5,
    crownSetback: 2.5,
    balconyDensity: 0.45
  });

  addProceduralBlock({
    seed: 1302,
    x: 112,
    s: 340,
    width: 34,
    depth: 36,
    ry: 0,
    podiumFloors: 2,
    podiumFloorHeight: 3.9,
    floors: 17,
    floorHeight: 3.1,
    crownFloors: 1,
    archetype: 'wembley-brick-residential',
    footprintStyle: 'rectangle',
    wallSlot: 'brick-red',
    podiumSlot: 'granite',
    trimSlot: 'stone',
    setback: 1.7,
    crownSetback: 2.8,
    balconyDensity: 0.40
  });

  // --------------------------------------------------- 4. Elvin Gardens Park Lawn, Trees & Bushes
  {
    const ex = 114, es = 372, ey = terrainY(ex, es);
    const elvinLawnMat = bindSeasonalTurfShader(S.planting.clone(), { isBlades: false });
    elvinLawnMat.name = 'elvin-gardens-lawn';
    const lawn = new THREE.Mesh(new THREE.BoxGeometry(44, 0.56, 26), elvinLawnMat);
    lawn.position.set(ex, ey - 0.12, -es);
    lawn.receiveShadow = true;
    group.add(lawn);

    const trees = streetTreePrototypes(4);
    const bushes = shrubPrototypes(4);
    const bark = createBarkMaterial();
    const shrubBark = createShrubBarkMaterial();
    const foliagePalmate = createFoliageMaterial('palmate');
    const foliageOvate = createFoliageMaterial('ovate');
    const blossom = createBlossomMaterial();
    const pose = new THREE.Object3D();
    const treePlacements = [[-14, -7], [14, -7], [-13, 7], [13, 7]];
    treePlacements.forEach(([dx, ds], idx) => {
      const proto = trees[idx % trees.length];
      pose.position.set(ex + dx, ey + 0.16, -(es + ds));
      pose.rotation.set(0, idx * 2.1, 0);
      pose.scale.setScalar(0.88 + idx * 0.05);
      pose.updateMatrix();
      for (const [geo, mat] of [
        [proto.woodGeo, bark],
        [proto.leafGeo, proto.foliage === 'ovate' ? foliageOvate : foliagePalmate],
        ...(proto.blossomGeo ? [[proto.blossomGeo, blossom]] : [])
      ]) {
        const mesh = new THREE.Mesh(geo, mat);
        mesh.applyMatrix4(pose.matrix);
        mesh.castShadow = true;
        mesh.receiveShadow = true;
        group.add(mesh);
      }
    });
    const bushPlacements = [[-18, 0], [18, 0], [-7, -9], [7, -9], [-7, 9], [7, 9], [0, -8], [0, 8]];
    bushPlacements.forEach(([dx, ds], idx) => {
      const proto = bushes[idx % bushes.length];
      pose.position.set(ex + dx, ey + 0.16, -(es + ds));
      pose.rotation.set(0, idx * 2.39996, 0);
      pose.scale.setScalar(0.86 + (idx % 3) * 0.12);
      pose.updateMatrix();
      for (const [geo, mat] of [
        [proto.woodGeo, shrubBark],
        [proto.leafGeo, foliageOvate],
        ...(proto.blossomGeo ? [[proto.blossomGeo, blossom]] : [])
      ]) {
        const mesh = new THREE.Mesh(geo, mat);
        mesh.applyMatrix4(pose.matrix);
        mesh.castShadow = true;
        mesh.receiveShadow = true;
        group.add(mesh);
      }
    });
  }

  // --------------------------------------------------- 5. Alto (NW06, Fulton Rd & Empire Way)
  addProceduralBlock({
    seed: 1501,
    x: 222,
    s: 382,
    width: 28,
    depth: 28,
    podiumFloors: 2,
    podiumFloorHeight: 4.1,
    floors: 19,
    floorHeight: 3.1,
    crownFloors: 1,
    archetype: 'wembley-panel-tower',
    footprintStyle: 'rectangle',
    wallSlot: 'panel-grey',
    podiumSlot: 'stone',
    trimSlot: 'metal-bright',
    setback: 1.4,
    crownSetback: 2.4,
    balconyDensity: 0.35
  });

  addProceduralBlock({
    seed: 1502,
    x: 186,
    s: 356,
    width: 28,
    depth: 34,
    podiumFloors: 2,
    floors: 12,
    crownFloors: 1,
    archetype: 'wembley-brick-residential',
    footprintStyle: 'l-shape',
    wallSlot: 'brick-grey',
    podiumSlot: 'granite',
    trimSlot: 'stone',
    balconyDensity: 0.35
  });

  // --------------------------------------------------- 6. Emerald Gardens (NW01 courtyard trio)
  addProceduralBlock({
    seed: 1601,
    x: 294,
    s: 448,
    width: 36,
    depth: 36,
    podiumFloors: 2,
    floors: 16,
    crownFloors: 1,
    archetype: 'wembley-brick-residential',
    footprintStyle: 'courtyard-block',
    wallSlot: 'render-ivory',
    podiumSlot: 'stone',
    trimSlot: 'stone',
    balconyDensity: 0.36
  });

  addProceduralBlock({
    seed: 1602,
    x: 342,
    s: 468,
    width: 32,
    depth: 34,
    podiumFloors: 2,
    floors: 12,
    crownFloors: 1,
    archetype: 'wembley-brick-residential',
    footprintStyle: 'rectangle',
    wallSlot: 'brick-buff',
    podiumSlot: 'stone',
    trimSlot: 'stone',
    balconyDensity: 0.32
  });

  addProceduralBlock({
    seed: 1603,
    x: 292,
    s: 400,
    width: 34,
    depth: 32,
    podiumFloors: 2,
    floors: 10,
    crownFloors: 1,
    archetype: 'wembley-brick-residential',
    footprintStyle: 'l-shape',
    wallSlot: 'brick-red',
    podiumSlot: 'granite',
    trimSlot: 'stone',
    balconyDensity: 0.32
  });

  // --------------------------------------------------- 7. Madison (E01/E02, prominent east of Olympic Way / Samovar Space!)
  addProceduralBlock({
    seed: 1701,
    x: -88,
    s: 558,
    width: 42,
    depth: 44,
    ry: Math.PI / 2, // Front faces West (+X) directly across Samovar Space & Olympic Way!
    podiumFloors: 2,
    podiumFloorHeight: 4.15,
    floors: 15,
    floorHeight: 3.12,
    crownFloors: 1,
    archetype: 'wembley-brick-residential',
    footprintStyle: 'courtyard-block',
    shaftFootprintStyle: 'l-shape',
    wallSlot: 'brick-buff',
    podiumSlot: 'stone',
    trimSlot: 'stone',
    setback: 1.8,
    crownSetback: 3.0,
    balconyDensity: 0.48
  });

  addProceduralBlock({
    seed: 1702,
    x: -88,
    s: 492,
    width: 38,
    depth: 40,
    ry: Math.PI / 2, // Front faces West (+X) onto Olympic Way & Engineers Way!
    podiumFloors: 2,
    podiumFloorHeight: 4.1,
    floors: 13,
    floorHeight: 3.12,
    crownFloors: 1,
    archetype: 'wembley-brick-residential',
    footprintStyle: 'l-shape',
    wallSlot: 'brick-red',
    podiumSlot: 'stone',
    trimSlot: 'stone',
    setback: 1.6,
    crownSetback: 2.6,
    balconyDensity: 0.44
  });

  // --------------------------------------------------- 8. Canada Gardens (E03, tall brick towers east of Samovar)
  addProceduralBlock({
    seed: 1801,
    x: -165,
    s: 454,
    width: 26,
    depth: 28,
    ry: Math.PI / 2,
    podiumFloors: 2,
    floors: 24,
    crownFloors: 1,
    archetype: 'wembley-brick-residential',
    footprintStyle: 'rectangle',
    wallSlot: 'brick-red',
    podiumSlot: 'stone',
    trimSlot: 'stone',
    setback: 1.5,
    crownSetback: 2.4,
    balconyDensity: 0.36
  });

  addProceduralBlock({
    seed: 1802,
    x: -222,
    s: 478,
    width: 28,
    depth: 28,
    podiumFloors: 2,
    floors: 21,
    crownFloors: 1,
    archetype: 'wembley-brick-residential',
    footprintStyle: 'rectangle',
    wallSlot: 'brick-buff',
    podiumSlot: 'granite',
    trimSlot: 'stone',
    balconyDensity: 0.34
  });

  addProceduralBlock({
    seed: 1803,
    x: -175,
    s: 526,
    width: 28,
    depth: 30,
    podiumFloors: 2,
    floors: 18,
    crownFloors: 1,
    archetype: 'wembley-brick-residential',
    footprintStyle: 'l-shape',
    wallSlot: 'brick-grey',
    podiumSlot: 'stone',
    trimSlot: 'stone',
    balconyDensity: 0.34
  });

  addProceduralBlock({
    seed: 1804,
    x: -230,
    s: 540,
    width: 30,
    depth: 28,
    podiumFloors: 2,
    floors: 14,
    crownFloors: 1,
    archetype: 'wembley-brick-residential',
    footprintStyle: 'rectangle',
    wallSlot: 'brick-red',
    podiumSlot: 'stone',
    trimSlot: 'stone',
    balconyDensity: 0.30
  });

  // --------------------------------------------------- 9. The Robinson (E05, SE near Stadium)
  addProceduralBlock({
    seed: 1901,
    x: -164,
    s: 616,
    width: 32,
    depth: 32,
    ry: Math.PI / 2,
    podiumFloors: 2,
    floors: 20,
    crownFloors: 1,
    archetype: 'wembley-brick-residential',
    footprintStyle: 'l-shape',
    wallSlot: 'brick-buff',
    podiumSlot: 'stone',
    trimSlot: 'stone',
    balconyDensity: 0.38
  });

  addProceduralBlock({
    seed: 1902,
    x: -214,
    s: 636,
    width: 36,
    depth: 30,
    podiumFloors: 2,
    floors: 12,
    crownFloors: 1,
    archetype: 'wembley-brick-residential',
    footprintStyle: 'rectangle',
    wallSlot: 'brick-red',
    podiumSlot: 'granite',
    trimSlot: 'stone',
    balconyDensity: 0.30
  });

  // --------------------------------------------------- 10. Fulton Rd & Bridge Rd Northern Gateway Blocks
  // The Stadium Retail Park (Lidl, JD Sports, Currys PC World, McDonald's and
  // the customer car park) replaces the former generic block at x 88, s 176;
  // it is built by src/retailPark.js from OSM footprints.
  addProceduralBlock({
    seed: 2002,
    x: 160,
    s: 142,
    width: 34,
    depth: 26,
    podiumFloors: 2,
    floors: 13,
    crownFloors: 1,
    archetype: 'wembley-panel-tower',
    footprintStyle: 'rectangle',
    wallSlot: 'brick-grey',
    podiumSlot: 'granite',
    trimSlot: 'stone',
    balconyDensity: 0.32
  });

  addProceduralBlock({
    seed: 2003,
    x: -108,
    s: 68,
    width: 42,
    depth: 30,
    ry: 0,
    podiumFloors: 2,
    floors: 12,
    crownFloors: 1,
    archetype: 'wembley-brick-residential',
    footprintStyle: 'l-shape',
    wallSlot: 'brick-red',
    podiumSlot: 'stone',
    trimSlot: 'stone',
    balconyDensity: 0.38
  });

  addProceduralBlock({
    seed: 2004,
    x: 96,
    s: 52,
    width: 46,
    depth: 20,
    ry: 0,
    podiumFloors: 2,
    floors: 9,
    crownFloors: 1,
    archetype: 'wembley-brick-residential',
    footprintStyle: 'u-shape',
    wallSlot: 'brick-buff',
    podiumSlot: 'stone',
    trimSlot: 'stone',
    balconyDensity: 0.36
  });


  group.add(groundContacts(contactRings, terrainY));

  root.add(group);
  function update(camera,quality){
    const focal=quality.detail*camera.zoom/Math.tan(camera.fov*Math.PI/360);
    for(const block of blocks){
      const {x,s,r,level,levels}=block;
      const size=focal/Math.max(1,Math.hypot(camera.position.x-x,camera.position.z+s)-r);
      const thresholds=[.018,.007,.003];
      let next=0;
      while(next<3 && size<thresholds[next]*(level>next?1.08:.92))next++;
      if(next===level)continue;
      if(level>=0)levels[level].visible=false;
      levels[next].visible=true;
      block.level=next;
    }
  }
  return {group,update};
}
