import * as THREE from 'three';

// Static pixels use depth reprojection directly in the resolve. Only redraw
// moving opaque batches, using the beauty pass's visibility and depth. RG is
// previous minus current UV, B is previous radial depth and A is coverage.
export function createMotionVectors(renderer) {
  const target = new THREE.WebGLRenderTarget(1, 1, {
    type: THREE.HalfFloatType, depthBuffer: false,
    minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter
  });
  const moving = new THREE.Scene();
  const records = new WeakMap();
  const uniforms = {
    previousVP: { value: new THREE.Matrix4() }, previousEye: { value: new THREE.Vector3() },
    previousModel: { value: new THREE.Matrix4() }, previousInstances: { value: null },
    depth: { value: null }, jitter: { value: new THREE.Vector2() }, farPlane: { value: 1 }
  };
  const material = new THREE.ShaderMaterial({
    name: 'Object velocity', uniforms, side: THREE.DoubleSide, depthTest: false, depthWrite: false,
    vertexShader: `
      uniform mat4 previousVP, previousModel;
      uniform sampler2D previousInstances;
      varying vec4 oldClip;
      varying vec3 oldWorld;
      void main(){
        vec4 p=vec4(position,1.), old=p;
        #ifdef USE_INSTANCING
          p=instanceMatrix*p;
          int x=(gl_InstanceID%256)*4, y=gl_InstanceID/256;
          old=mat4(texelFetch(previousInstances,ivec2(x,y),0),
                   texelFetch(previousInstances,ivec2(x+1,y),0),
                   texelFetch(previousInstances,ivec2(x+2,y),0),
                   texelFetch(previousInstances,ivec2(x+3,y),0))*old;
        #endif
        oldWorld=(previousModel*old).xyz;
        oldClip=previousVP*vec4(oldWorld,1.);
        gl_Position=projectionMatrix*modelViewMatrix*p;
      }`,
    fragmentShader: `
      uniform sampler2D depth;
      uniform vec2 jitter;
      uniform vec3 previousEye;
      uniform float farPlane;
      varying vec4 oldClip;
      varying vec3 oldWorld;
      void main(){
        float z=texelFetch(depth,ivec2(gl_FragCoord.xy),0).r;
        if(abs(z-gl_FragCoord.z)>max(0.0000006,0.5*fwidth(gl_FragCoord.z)) || oldClip.w<=0.) discard;
        vec2 uv=gl_FragCoord.xy/vec2(textureSize(depth,0))+jitter*.5;
        gl_FragColor=vec4(oldClip.xy/oldClip.w*.5+.5-uv,distance(oldWorld,previousEye)/farPlane,1.);
      }`
  });
  let frame = 0;
  const clear = new THREE.Color();
  const pending = [];
  function capture(object, record) {
    record.model.copy(object.matrixWorld);
    record.count = object.count;
    if (object.isInstancedMesh && record.version !== object.instanceMatrix.version) {
      const attribute = object.instanceMatrix;
      record.version = attribute.version;
      if (record.instances?.length !== attribute.array.length) record.instances = attribute.array.slice();
      else record.instances.set(attribute.array);
    }
  }
  function track(object, valid) {
    if (!object.isMesh || object.isSkinnedMesh || object.isBatchedMesh) return;
    let r = records.get(object);
    if (!r) {
      r = { model: new THREE.Matrix4(), last: -1 };
      records.set(object, r);
      if (object.isInstancedMesh) object.addEventListener('dispose', () => r.texture?.dispose());
    }
    if (r.last === frame) return; // multiple material groups
    const consecutive = valid && r.last === frame - 1;
    r.last = frame;
    if (!consecutive) { capture(object, r); return; }
    if (r.model.equals(object.matrixWorld) && r.version === object.instanceMatrix?.version && r.count === object.count) return;
    if (!r.proxy) {
      const proxy = r.proxy = new THREE.Mesh(object.geometry, material);
      proxy.matrixAutoUpdate = proxy.matrixWorldAutoUpdate = proxy.frustumCulled = false;
      proxy.onBeforeRender = () => {
        uniforms.previousModel.value = r.model;
        uniforms.previousInstances.value = r.texture;
        material.uniformsNeedUpdate = true;
      };
      if (object.isInstancedMesh) {
        proxy.isInstancedMesh = true;
        proxy.instanceColor = proxy.morphTexture = null;
        object.addEventListener('dispose', () => proxy.dispatchEvent({type:'dispose'}));
      }
    }
    const proxy = r.proxy;
    proxy.geometry = object.geometry;
    proxy.matrixWorld.copy(object.matrixWorld);
    if (object.isInstancedMesh) {
      const rows = Math.ceil(r.instances.length / 4096);
      if (r.texture?.image.height !== rows) {
        r.texture?.dispose();
        r.texture = new THREE.DataTexture(new Float32Array(rows * 4096), 1024, rows, THREE.RGBAFormat, THREE.FloatType);
      }
      r.texture.image.data.set(r.instances);
      r.texture.needsUpdate = true;
      proxy.instanceMatrix = object.instanceMatrix;
      proxy.count = Math.min(object.count, r.count ?? object.count);
    }
    pending.push(object);
    moving.add(proxy);
  }
  return {
    render(scene, camera, source, prevVP, eye, jitter, valid) {
      frame++;
      for (const {object} of renderer.renderLists.get(scene, 0).opaque) track(object, valid);
      target.setSize(source.width, source.height);
      uniforms.previousVP.value = prevVP;
      uniforms.previousEye.value = eye;
      uniforms.jitter.value = jitter;
      uniforms.farPlane.value = camera.far;
      uniforms.depth.value = source.depthTexture;
      renderer.getClearColor(clear);
      const alpha = renderer.getClearAlpha();
      renderer.setClearColor(0, 0);
      renderer.setRenderTarget(target);
      try { renderer.render(moving, camera); }
      finally {
        renderer.setClearColor(clear, alpha);
        moving.clear();
        for (const object of pending) capture(object, records.get(object));
        pending.length = 0;
      }
      return target.texture;
    },
    dispose() { material.dispose(); target.dispose(); }
  };
}
