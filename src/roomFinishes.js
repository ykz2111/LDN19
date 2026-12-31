import * as THREE from 'three';

// Both shell builders own their materials. Only the textures are shared;
// don't copy the street's weather or parallax hooks into an interior.
export function interiorShell(S, spec, ceilingTint) {
  const timber = spec.floor === 'wood-floor';
  const floorSource = (timber ? S['wood-floor'] : S['honed-stone']) || S[spec.floor] || S.granite;
  function surface(source, color, roughness, normal, envMapIntensity, role, extra = {}) {
    const mat = new THREE.MeshPhysicalMaterial({
      color, roughness, envMapIntensity, dithering: true,
      map: source?.map ?? null, normalMap: source?.normalMap ?? null,
      roughnessMap: source?.roughnessMap ?? null, aoMap: source?.aoMap ?? null,
      normalScale: new THREE.Vector2(normal,normal), aoMapIntensity: .65,
      ...extra
    });
    mat.userData.roomFinish = role;
    return mat;
  }
  return {
    floor: surface(floorSource,spec.floorTint,timber ? .55 : .44,timber ? .38 : .32,.88,'floor',
      { clearcoat: timber ? .26 : .38, clearcoatRoughness: timber ? .42 : .26 }),
    wall: surface(S.render,spec.wall,.96,.18,.38,'paint',{ diffuseRoughness: .38 }),
    ceiling: surface(null,ceilingTint,.94,0,.24,'paint',{ diffuseRoughness: .32 })
  };
}

// These strips live in the room's existing finish batches. Never cross a door,
// a shop window or a bridge exit. Switch plates face inward.
export function finishWalls(kit,{width:w,depth:d,height:h,accent}) {
  for(const side of [-1,1]) {
    const x=side*w/2;
    kit.ibox('satin',0x584f44,x-side*.014,.068,d/2,.031,.136,d);
    kit.ibox('metal',0x848286,x-side*.023,.141,d/2,.016,.009,d);
    kit.ibox('matte',0x453e39,x-side*.038,h-.044,d/2,.076,.091,d);
    kit.ibox('satin',accent??0xaaa79c,x-side*.046,h-.081,d/2,.087,.031,d);
    for(let s=.84;s<d-.48;s+=4.5) {
      kit.ibox('satin',0xddd8cd,x-side*.012,.37,s,.023,.092,.153);
      for(const ds of [-.034,.034])for(const offset of [-.012,.012])
        kit.ibox('matte',0x292c2e,x-side*.025,.365,s+ds+offset,.006,.014,.006);
      if (s>.9) continue;
      kit.ibox('satin',0xe8e5db,x-side*.013,1.08,s,.028,.106,.106);
      kit.ibox('matte',0x444540,x-side*.028,1.08,s,.01,.062,.032);
    }
  }
  // Fire alarm and passive return air slots in the ceiling, in metre units.
  for(let z=2.1;z<d;z+=6.4){
    kit.icyl('satin',0xc6c5bd,.73,h-.032,z,.093,.07);
    kit.icyl('glow',0xff4845,.73,h-.07,z,.008,.01);
    kit.ibox('matte',0x3f4543,-w*.22,h-.016,z,.76,.032,.42);
    for(let i=-3;i<=3;i++)kit.ibox('satin',0xccc8be,-w*.22,h-.041,z+i*.06,.74,.025,.026);
  }
}

// Baked grounding below static furniture. A single instanced batch works
// even when postprocessing is disabled. Skip large walls, floor plates,
// doorway zones and custom suites with their own baked contact shading.
export function groundFittings({group,obstacles,spec}) {
  if(spec.suite || spec.id==='greenwich') return;
  const items=obstacles.filter(b=>{
    if(!Array.isArray(b)) return false;
    const [x0,x1,z0,z1]=b;
    return x1-x0>.26 && z1-z0>.26 && Math.max(x1-x0,z1-z0)<6 &&
      Math.min(x1-x0,z1-z0)<2.2 && z0>=0 && z1<=spec.depth;
  });
  if(!items.length) return;
  const canvas=document.createElement('canvas');
  canvas.width=canvas.height=64;
  const ctx=canvas.getContext('2d');
  for(let j=0;j<20;j++){
    ctx.fillStyle='rgba(10,8,7,.046)';
    ctx.fillRect(j,j,64-2*j,64-2*j);
  }
  const map=new THREE.CanvasTexture(canvas);
  map.colorSpace=THREE.SRGBColorSpace;
  const shade=new THREE.MeshBasicMaterial({map,transparent:true,opacity:.38,depthWrite:false,
    polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1});
  const shadows=new THREE.InstancedMesh(new THREE.PlaneGeometry(),shade,items.length);
  const transform=new THREE.Object3D();
  transform.rotation.x=-Math.PI*.5;
  items.forEach(([a,b,c,d],i)=>{
    transform.position.set((a+b)*.5,.003,-(c+d)*.5);
    transform.scale.set(b-a+.3,d-c+.3,1);
    transform.updateMatrix();
    shadows.setMatrixAt(i,transform.matrix);
  });
  shadows.name='Ground contact';
  group.add(shadows);
}
