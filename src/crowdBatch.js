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
    const mesh = new THREE.InstancedMesh(pool.geometry, pool.material, pool.entries.length);
    mesh.castShadow = false;
    mesh.frustumCulled = false;
    mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    mesh.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(pool.entries.length * 3), 3);
    mesh.instanceColor.setUsage(THREE.DynamicDrawUsage);
    root.add(mesh);
    batches.push({ mesh, entries: pool.entries });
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
      for (const { mesh, entries } of batches) {
        let count = 0;
        for (const { source, entity, color } of entries) {
          if (!entity.active) continue;
          matrix.multiplyMatrices(rootInverse, source.matrixWorld);
          mesh.setMatrixAt(count, matrix);
          mesh.setColorAt(count, color);
          count++;
        }
        mesh.count = count;
        mesh.visible = count > 0;
        if (count) {
          mesh.instanceMatrix.needsUpdate = true;
          mesh.instanceColor.needsUpdate = true;
        }
      }
    }
  };
}
