// Only for private InteriorKit batches with no shared city-library resources.
// A sign texture can be used by several planes, and shapes by several finishes.
export function releaseKit(group) {
  const resources = new Set();
  group.removeFromParent();
  group.traverse(o => {
    if (!o.isMesh) return;
    if (o.isInstancedMesh) o.dispose();
    resources.add(o.geometry);
    resources.add(o.material);
    if (o.material.map) resources.add(o.material.map);
  });
  for (const resource of resources) resource.dispose();
}
