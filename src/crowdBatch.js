import * as THREE from 'three';

/// Render the procedural crowd with one instanced batch per geometry and finish.
/// The source meshes remain hidden as lightweight pose nodes for the existing
/// articulated animation; only nearby actors are compacted into each batch.
export function createCrowdBatches(root, agents, pets) {
  const pools = new Map();
  const finishMaterials = new Map();
  const batches = [];
  const actorGroups = new Set();

  function collect(character, entity) {
    actorGroups.add(character.group);
    character.group.traverse(object => {
      if (!object.isMesh || !object.geometry || !object.material?.isMeshStandardMaterial) return;

      const sourceMaterial = object.material;
      const finish = `${sourceMaterial.roughness}:${sourceMaterial.metalness}`;
      const key = `${object.geometry.uuid}:${finish}`;
      let pool = pools.get(key);
      if (!pool) {
        let material = finishMaterials.get(finish);
        if (!material) {
          material = new THREE.MeshStandardMaterial({
            color: 0xffffff,
            roughness: sourceMaterial.roughness,
            metalness: sourceMaterial.metalness
          });
          finishMaterials.set(finish, material);
        }
        pool = { geometry: object.geometry, material, entries: [] };
        pools.set(key, pool);
      }

      pool.entries.push({
        source: object,
        entity,
        color: sourceMaterial.color.clone()
      });
      object.visible = false;
    });
  }

  for (const agent of agents) collect(agent.char, agent);
  for (const pet of pets) collect(pet.pet, pet);

  for (const pool of pools.values()) {
    const colors = new Float32Array(pool.entries.length * 3);
    pool.entries.forEach((entry, i) => {
      const c = entry.color;
      colors[i * 3] = c.r;
      colors[i * 3 + 1] = c.g;
      colors[i * 3 + 2] = c.b;
    });
    const mesh = new THREE.InstancedMesh(pool.geometry, pool.material, pool.entries.length);
    mesh.castShadow = false;
    mesh.frustumCulled = false;
    mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    mesh.instanceColor = new THREE.InstancedBufferAttribute(colors, 3);
    mesh.instanceColor.setUsage(THREE.DynamicDrawUsage);
    root.add(mesh);
    batches.push({ mesh, entries: pool.entries, flags: new Uint8Array(pool.entries.length) });
  }

  const matrix = new THREE.Matrix4();
  const rootInverse = new THREE.Matrix4();
  return {
    sync() {
      root.updateWorldMatrix(true, false);
      rootInverse.copy(root.matrixWorld).invert();
      for (const group of actorGroups) {
        if (group.visible) group.updateWorldMatrix(false, true);
      }
      for (const { mesh, entries, flags } of batches) {
        let colorsChanged = false;
        for (let i = 0; i < entries.length; i++) {
          const on = entries[i].entity.active ? 1 : 0;
          if (flags[i] !== on) {
            flags[i] = on;
            colorsChanged = true;
          }
        }
        let count = 0;
        for (let i = 0; i < entries.length; i++) {
          const { source, entity, color } = entries[i];
          if (!entity.active) continue;
          matrix.multiplyMatrices(rootInverse, source.matrixWorld);
          mesh.setMatrixAt(count, matrix);
          if (colorsChanged) mesh.setColorAt(count, color);
          count++;
        }
        mesh.count = count;
        mesh.visible = count > 0;
        if (count) {
          mesh.instanceMatrix.needsUpdate = true;
          if (colorsChanged) mesh.instanceColor.needsUpdate = true;
        }
      }
    }
  };
}
