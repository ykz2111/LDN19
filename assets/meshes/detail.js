// Bake rigid fittings by finish, keeping the detailed silhouettes but not a
// scene node per fastener. Local model coordinates are x, height, z (front +z).
import * as THREE from 'three';

export const point = (x,y,z) => new THREE.Vector3(x,y,z);
export function tube(path,radius,steps=32,sides=8){
  return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(path),steps,radius,sides);
}

// A fillet around all six faces, with unwelded face borders sharing normals.
export function casing(w,h,d,r,steps=4){
  const n=2*steps+1, g=new THREE.BoxGeometry(w,h,d,n,n,n);
  const {position,normal}=g.attributes, corner=new THREE.Vector3(),v=new THREE.Vector3();
  const half=[w/2,h/2,d/2];
  const radius=Math.min(r,...half);
  for(let i=0;i<position.count;i++){
    v.fromBufferAttribute(position,i);
    for(let axis=0;axis<3;axis++){
      const a=v.getComponent(axis), edge=half[axis]-radius;
      const t=Math.max(0,Math.round((Math.abs(a)/half[axis]*n-1)/2))/steps;
      corner.setComponent(axis,Math.sign(a)*edge);
      v.setComponent(axis,Math.sign(a)*t);
    }
    v.normalize();normal.setXYZ(i,v.x,v.y,v.z);
    v.multiplyScalar(radius).add(corner);position.setXYZ(i,v.x,v.y,v.z);
  }
  return g;
}

export function detailKit(name){
  const batches=new Map(), tint=new THREE.Color(), pose=new THREE.Object3D();
  const p=new THREE.Vector3(),v=new THREE.Vector3(),normalMatrix=new THREE.Matrix3();
  function part(geometry,material,colour,x=0,y=0,z=0,rx=0,ry=0,rz=0,sx=1,sy=sx,sz=sx){
    if(!batches.has(material))batches.set(material,{positions:[],normals:[],colors:[],indices:[]});
    const {positions,normals,colors,indices}=batches.get(material);
    const {position,normal}=geometry.attributes, start=positions.length/3;
    tint.set(colour);pose.position.set(x,y,z);pose.rotation.set(rx,ry,rz,'YXZ');
    pose.scale.set(sx,sy,sz);pose.updateMatrix();normalMatrix.getNormalMatrix(pose.matrix);
    for(let i=0;i<position.count;i++){
      p.fromBufferAttribute(position,i).applyMatrix4(pose.matrix);
      v.fromBufferAttribute(normal,i).applyNormalMatrix(normalMatrix);
      positions.push(p.x,p.y,p.z);normals.push(v.x,v.y,v.z);colors.push(tint.r,tint.g,tint.b);
      if(!geometry.index)indices.push(start+i);
    }
    if(geometry.index)for(const i of geometry.index.array)indices.push(start+i);
  }
  function finish(){
    const group=new THREE.Group();group.name=name;
    for(const [material,b] of batches){
      const g=new THREE.BufferGeometry();
      for(const [key,data] of [['position',b.positions],['normal',b.normals],['color',b.colors]])
        g.setAttribute(key,new THREE.Float32BufferAttribute(data,3));
      g.setIndex(b.indices);g.computeBoundingSphere();
      group.add(new THREE.Mesh(g,material));
    }
    batches.clear();return group;
  }
  return {part,finish};
}

export function instances(parent,geometry,material,count,place){
  const mesh=new THREE.InstancedMesh(geometry,material,count),pose=new THREE.Object3D(),tint=new THREE.Color();
  for(let i=0;i<count;i++){
    const color=place(pose,i);
    pose.updateMatrix();mesh.setMatrixAt(i,pose.matrix);
    if(color!=null)mesh.setColorAt(i,tint.set(color));
  }
  mesh.instanceMatrix.setUsage(THREE.StaticDrawUsage);mesh.instanceMatrix.needsUpdate=true;
  if(mesh.instanceColor)mesh.instanceColor.needsUpdate=true;
  mesh.computeBoundingSphere();parent.add(mesh);return mesh;
}
