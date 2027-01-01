import * as THREE from 'three';

// Sweep a rebated moulding over an elliptical arch, not a filled semicircle.
// Local XY is the elevation; +Z is the face. The same spring line at both
// detail levels keeps the moulding attached to its pier as the camera moves.
function crown(radius,rise,band,depth,steps,profile) {
  const xyz=[], indices=[], n=profile.length;
  for(let i=0;i<=steps;i++) {
    const angle=Math.PI*i/steps, c=Math.cos(angle), s=Math.sin(angle);
    const length=Math.hypot(rise*c,radius*s), nx=rise*c/length, ny=radius*s/length;
    for(let j=0;j<n;j++) {
      const [r,z]=profile[j];
      xyz.push(radius*c+nx*band*r,rise*s+ny*band*r,z*depth);
      if(i===steps)continue;
      const a=i*n+j, b=i*n+(j+1)%n;
      indices.push(a,a+n,b,b,a+n,b+n);
    }
  }
  const g=new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.Float32BufferAttribute(xyz,3));
  g.setIndex(indices);g.computeVertexNormals();g.computeBoundingSphere();return g;
}
const fine=[[1,-.4],[1,.28],[.92,.52],[.68,.56],[.62,.92],[.45,1],[.24,.94],[.17,.64],[-.18,.56],[-.42,.8],[-.67,.82],[-.86,.68],[-1,.35],[-1,-.4]];
const coarse=[[1,-.4],[1,.56],[0,1],[-1,.56],[-1,-.4]];

// Each short row owns its GPU resources and draws once at either distance.
// Inputs use parent-local THREE coordinates, not walking-plan s values.
export function arcade(parent,name,centres,{radius,rise,band,depth,colour,yaw=0,range=48,metalness=.04}) {
  const lod=new THREE.LOD();lod.name=name;
  for(const [x,y,z] of centres){lod.position.x+=x;lod.position.y+=y;lod.position.z+=z;}
  lod.position.divideScalar(centres.length);
  const mat=new THREE.MeshStandardMaterial({color:colour,roughness:metalness > .25 ? .43 : .78,metalness});
  const transform=new THREE.Object3D();transform.rotation.y=yaw;
  for(const [steps,section,distance] of [[48,fine,0],[12,coarse,range]]) {
    const batch=new THREE.InstancedMesh(crown(radius,rise,band,depth,steps,section),mat,centres.length);
    centres.forEach(([x,y,z],i)=>{transform.position.set(x,y,z).sub(lod.position);transform.updateMatrix();batch.setMatrixAt(i,transform.matrix);});
    batch.instanceMatrix.setUsage(THREE.StaticDrawUsage);batch.instanceMatrix.needsUpdate=true;
    batch.computeBoundingSphere();batch.receiveShadow=true;batch.visible=distance===0;
    lod.addLevel(batch,distance,.12);
  }
  parent.add(lod);return lod;
}
