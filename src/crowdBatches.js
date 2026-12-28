import * as THREE from 'three';

// Two tiles in a shared monochrome atlas. UVs on the batch, not the source
// model, select brushed fur or jersey. No per-person texture allocations.
let atlas;
function clothAtlas() {
  if (atlas) return atlas;
  const bytes = new Uint8Array(128*64*4);
  for (let y=0;y<64;y++) for (let x=0;x<128;x++) {
    const n = (y*128+x)*4;
    const value = x < 64
      ? 202+23*Math.sin((x+y%2)*Math.PI/2)+16*Math.cos(y*Math.PI)
      : 200+26*Math.sin(x*5+.09*y)+24*Math.cos(x*13+y*.28);
    bytes[n]=bytes[n+1]=bytes[n+2]=value;
    bytes[n+3]=255;
  }
  atlas = new THREE.DataTexture(bytes,128,64);
  atlas.generateMipmaps=true;
  atlas.minFilter=THREE.LinearMipmapLinearFilter;
  atlas.magFilter=THREE.LinearFilter;
  atlas.needsUpdate=true;
  return atlas;
}

// Pose skeletons in root space and submit their parts together. Group
// visibility matters too (e.g. a folded umbrella and its shaft).
export function crowdBatches(root) {
  const rigs = root.children.slice();
  const buckets = new Map();
  const box = new THREE.BoxGeometry(), round = new THREE.SphereGeometry(1,9,7);
  const actors = rigs.map(rig => {
    root.remove(rig);
    const parts = [];
    rig.traverse(object => {
      if (!object.isMesh) return;
      const {geometry, material} = object, {fabric}=object.userData;
      let template=geometry, scale=null;
      const params=geometry.parameters;
      if (geometry.type==='BoxGeometry') {
        template=box;
        scale=new THREE.Vector3(params.width,params.height,params.depth);
      } else if (geometry.type==='SphereGeometry' && !fabric) {
        template=round;
        scale=new THREE.Vector3().setScalar(params.radius);
      }
      const key=fabric || template;
      let bucket = buckets.get(key);
      if (!bucket) {
        const surface = material.clone();
        surface.color.set(0xffffff);
        if (fabric) {
          template=template.clone();
          const uv=template.attributes.uv;
          for(let i=0;i<uv.count;i++) uv.setX(i,.02+.46*uv.getX(i)+(fabric==='fur'?.5:0));
          surface.map=clothAtlas();
        }
        bucket = {geometry:template, surface, owned: template!==geometry, capacity:0, shadows:false};
        buckets.set(key, bucket);
      }
      bucket.capacity++;
      bucket.shadows ||= object.castShadow;
      parts.push({object, bucket, scale, cutoff:object.userData.range ** 2 || Infinity});
    });
    return {rig, parts};
  });
  const batches = [], matrix = new THREE.Matrix4();
  for (const entry of buckets.values()) {
    const mesh = entry.mesh = new THREE.InstancedMesh(entry.geometry,entry.surface,entry.capacity);
    mesh.userData.ownsGeometry=entry.owned;
    mesh.castShadow = entry.shadows;
    mesh.receiveShadow = true;
    mesh.frustumCulled = false;
    mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    mesh.setColorAt(0,entry.surface.color);
    mesh.instanceColor.setUsage(THREE.DynamicDrawUsage);
    mesh.count = 0;
    batches.push(mesh);
    root.add(mesh);
  }
  return camera => {
    for (const batch of batches) batch.count = 0;
    for (const {rig,parts} of actors) {
      if (!rig.visible || rig.userData.lod>=2) continue;
      const p=rig.position;
      const d2=camera?(p.x-camera.x)**2+(p.z-camera.z)**2:1;
      if (d2 < .42**2) continue;
      rig.updateMatrixWorld(true);
      for (const {object, bucket, scale, cutoff} of parts) {
        if (d2 > cutoff || !object.visible) continue;
        let ancestor=object.parent;
        while(ancestor!==rig && ancestor.visible) ancestor=ancestor.parent;
        if(!ancestor.visible)continue;
        const batch=bucket.mesh;
        const i=batch.count++;
        batch.setMatrixAt(i,scale ? matrix.copy(object.matrixWorld).scale(scale) : object.matrixWorld);
        batch.setColorAt(i,object.material.color);
      }
    }
    for (const mesh of batches) {
      mesh.visible = mesh.count > 0;
      if (!mesh.visible) continue;
      for(const attribute of [mesh.instanceMatrix,mesh.instanceColor]){
        attribute.clearUpdateRanges();
        attribute.addUpdateRange(0,mesh.count*attribute.itemSize);
        attribute.needsUpdate=true;
      }
    }
  };
}

// A single draw for distant figures using the same body proportions,
// colours and stride as the near rigs. No skeleton traversal at this tier.
export function distantCrowd(root,capacity) {
  const batch=new THREE.InstancedMesh(new THREE.BoxGeometry(),new THREE.MeshStandardMaterial({roughness:.88}),capacity*6);
  batch.userData.ownsGeometry=true;
  batch.name='Distant pedestrians';
  batch.frustumCulled=false;
  batch.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  batch.setColorAt(0,new THREE.Color());
  batch.instanceColor.setUsage(THREE.DynamicDrawUsage);
  root.add(batch);
  const colour=new THREE.Color(), part=new THREE.Object3D();
  const world=new THREE.Matrix4();
  function add(tint,x,y,w,h,d,pitch=0){
    part.position.set(x,y,0);
    part.scale.set(w,h,d);
    part.rotation.x=pitch;
    part.updateMatrix();
    const i=batch.count++;
    batch.setMatrixAt(i,world.multiply(part.matrix));
    batch.setColorAt(i,colour.setHex(tint));
    world.copy(base);
  }
  const base=new THREE.Matrix4();
  return agents=>{
    batch.count=0;
    for(const a of agents){
      const g=a.char.group;
      if(!g.visible || g.userData.lod<2)continue;
      const {skin,hair,topColor,pantsColor}=g.userData.palette;
      g.updateMatrix();
      world.copy(g.matrix);
      base.copy(g.matrix);
      add(topColor,0,1.12,.43,.57,.235);
      add(skin,0,1.55,.18,.23,.19);
      if(g.userData.lod===3) add(pantsColor,0,.43,.263,.86,.148);
      else {
        add(hair,0,1.641,.212,.114,.21);
        const swing=.22*Math.sin(a.phase)*a.stride;
        add(pantsColor,-.09,.427,.118,.854,.133,swing);
        add(pantsColor,.09,.427,.118,.854,.133,-swing);
      }
    }
    batch.visible=batch.count>0;
    if(batch.visible){
      batch.instanceMatrix.needsUpdate=true;
      batch.instanceColor.needsUpdate=true;
    }
  };
}
