import * as THREE from 'three';

// Merge fixed fittings in parent space, keeping articulated subgroups independent.
// Material identity matters: brake/indicator paint changes per vehicle.
export function batchFittings(parent) {
  const slots=new Map();
  for (const mesh of parent.children) {
    if (!mesh.isMesh || mesh.userData.moving || mesh.isInstancedMesh || mesh.children.length) continue;
    if (!slots.has(mesh.material)) slots.set(mesh.material,[]);
    slots.get(mesh.material).push(mesh);
  }
  for(const [material,parts] of slots) {
    if(parts.length<2) continue;
    const points=[], normals=[], uv=[], indices=[];
    const v=new THREE.Vector3(), n=new THREE.Matrix3();
    for(const mesh of parts) {
      mesh.updateMatrix();
      n.getNormalMatrix(mesh.matrix);
      const {geometry:g}=mesh, {position,normal,uv:tex}=g.attributes;
      const base=points.length/3;
      for(let i=0;i<position.count;i++){
        v.fromBufferAttribute(position,i).applyMatrix4(mesh.matrix);
        points.push(v.x,v.y,v.z);
        v.fromBufferAttribute(normal,i).applyNormalMatrix(n);
        normals.push(v.x,v.y,v.z);
        uv.push(tex?.getX(i)??0,tex?.getY(i)??0);
      }
      if(g.index) for(const j of g.index.array) indices.push(base+j);
      else for(let j=0;j<position.count;j++) indices.push(base+j);
      parent.remove(mesh);
    }
    const geometry=new THREE.BufferGeometry();
    geometry.setAttribute('position',new THREE.Float32BufferAttribute(points,3));
    geometry.setAttribute('normal',new THREE.Float32BufferAttribute(normals,3));
    geometry.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
    geometry.setIndex(indices);
    const mesh=new THREE.Mesh(geometry,material);
    mesh.receiveShadow=true;
    parent.add(mesh);
  }
}

export function brakeCable(parent,material,...points) {
  const path=new THREE.CatmullRomCurve3(points.map(([x,y,z])=>new THREE.Vector3(x,y,z)));
  parent.add(new THREE.Mesh(new THREE.TubeGeometry(path,15,.006,5,false),material));
}

// Camera-space hand controls. Roll and braking compression follow the current
// input, vibration follows tyre distance and dies away immediately at rest.
export function steerCockpit(bar,steer,speed,brake,spin,dt,height) {
  const gain=-Math.expm1(-12*dt);
  const ride=Math.min(speed*.22,1);
  bar.rotation.y+=(-steer*.27-bar.rotation.y)*gain;
  bar.rotation.z+=(-steer*ride*.105-bar.rotation.z)*gain;
  bar.rotation.x+=(brake*ride*.058-bar.rotation.x)*gain;
  bar.position.y=height+ride*(.003*Math.sin(spin*1.6)+.002*Math.sin(spin*.77)-brake*.012);
}

// A single, vertex-coloured draw call for a distant silhouette.
export function silhouette(fittings) {
  const parent=new THREE.Group(), paint=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.48,metalness:.18});
  const colours=[],tint=new THREE.Color();
  for(const [geometry,colour,x,y,z] of fittings){
    const part=new THREE.Mesh(geometry,paint);
    part.position.set(x,y,z);
    tint.setHex(colour);
    for(let i=0;i<geometry.attributes.position.count;i++) colours.push(tint.r,tint.g,tint.b);
    parent.add(part);
  }
  batchFittings(parent);
  const mesh=parent.children[0];
  mesh.geometry.setAttribute('color',new THREE.Float32BufferAttribute(colours,3));
  return mesh;
}
