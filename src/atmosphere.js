import * as THREE from 'three';
import { cloudBase, cloudDepth, cloudPeriod, createAirFields, rayleigh } from './atmosphereFields.js';

// Keep scene references out of serializable userData. The sky is an opaque,
// far-depth draw *after* opaque geometry and *before* rain, glazing and sprites.
// That preserves their coverage in both MSAA and direct-to-canvas rendering.
const skies = new WeakMap();
const skyFragment=/* glsl */`
  precision highp sampler3D;
  varying vec3 ray;
  uniform sampler3D cloud;
  uniform sampler2D sky;
  uniform vec3 sunDir, sunlight, horizon;
  uniform vec2 drift;
  uniform vec4 cloudLight;
  uniform int steps, inspection;
  void main(){
    vec3 v=normalize(ray);
    float chord=length(v-sunDir), mu=dot(v,sunDir);
    vec2 uv=vec2(chord*.5,max(v.y,0.));
    vec3 clearSky=texture2D(sky,(uv*vec2(127.,63.)+.5)/vec2(128.,64.)).rgb;
    float aa=max(.00001,.5*fwidth(chord));
    float disc=1.-smoothstep(.00463-aa,.00463+aa,chord);
    vec3 limb=mix(vec3(.71,.61,.52),vec3(1.),sqrt(max(0.,1.-pow(chord/.00463,2.))));
    clearSky+=disc*limb*sunlight*cloudLight.w;
    float entry=max(0.,(${cloudBase}.-cameraPosition.y)/max(v.y,.001));
    float leave=min(9000.,(${cloudBase+cloudDepth}.-cameraPosition.y)/max(v.y,.001));
    vec3 radiance=vec3(0.);
    float transmission=1.;
    if(v.y>0. && leave>entry && inspection!=1){
      float ds=(leave-entry)/float(steps);
      float gFwd=.24/pow(max(.08,1.52-1.44*mu),1.5);
      float gBack=.06/pow(max(.25,1.16+.72*mu),1.5);
      vec3 direct=sunlight*cloudLight.y*(.82+gFwd+gBack);
      float jitter=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
      for(int i=0;i<steps;i++){
        float t=entry+(float(i)+jitter)*ds;
        vec3 p=cameraPosition+t*v;
        float h=(p.y-${cloudBase}.)/${cloudDepth}.;
        vec2 st=(p.xz-drift*(1.+.14*h))/${cloudPeriod}.;
        vec3 field=textureLod(cloud,vec3(st,h),0.).rgb;
        if(field.r<.002)continue;
        float erosion=0.;
        if(steps>16 && ds<105.){
          float detail=textureLod(cloud,vec3(st*3.1-drift*.00012,h),0.).b;
          erosion=.24*detail*(1.-smoothstep(55.,105.,ds));
        }
        float density=max(0.,field.r-erosion);
        float stepT=exp(-cloudLight.x*ds*density);
        float powder=1.-.42*exp(-cloudLight.x*ds*density*2.2);
        float silver=pow(max(0.,mu),6.)*.35*(1.-smoothstep(.04,.24,density));
        vec3 ambient=cloudLight.z*mix(vec3(.33,.37,.45),vec3(.88,.92,1.),h);
        vec3 source=ambient+direct*(field.g+.20*sqrt(field.g)+silver)*powder;
        float haze=exp(-.000105*t)*(1.-smoothstep(6700.,9000.,t));
        radiance+=transmission*(1.-stepT)*mix(horizon,source,haze);
        transmission*=stepT;
        if(transmission<.008)break;
      }
    }
    vec3 skyColor=mix(horizon,radiance+transmission*clearSky,smoothstep(-.004,.026,v.y));
    gl_FragColor=vec4(inspection==2?vec3(1.-transmission):skyColor,1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }`;

export function createSky(scene) {
  const fields=createAirFields();
  const mat=new THREE.ShaderMaterial({
    name:'LondonSky',side:THREE.BackSide,depthWrite:false,uniforms:fields.uniforms,
    vertexShader:`varying vec3 ray;
      void main(){
        ray=position;
        vec4 clip=projectionMatrix*vec4(mat3(viewMatrix)*ray,1.);
        gl_Position=clip.xyww;
      }`,
    fragmentShader:skyFragment
  });
  const mesh=new THREE.Mesh(new THREE.SphereGeometry(1,32,16),mat);
  mesh.frustumCulled=false;
  mesh.renderOrder=10000;
  mat.addEventListener('dispose',()=>{
    fields.uniforms.cloud.value.dispose();
    fields.uniforms.sky.value.dispose();
  });
  const state={...fields,mesh};
  skies.set(scene,state);
  return state;
}

// Scene.fog still owns forward-only draws and reflections. Suppress it just
// for this world pass, then restore the exact object even if rendering fails.
export function atmosphereState(scene) {
  return skies.get(scene);
}
export function suspendFog(scene) {
  const state=skies.get(scene);
  if(!state)return;
  state.fog=scene.fog;
  scene.fog=null;
}
export function restoreFog(scene) {
  const state=skies.get(scene);
  if(!state)return;
  scene.fog=state.fog;
  state.fog=null;
}

const vertexShader=`varying vec2 vUv;
  void main(){vUv=uv; gl_Position=vec4(position.xy,0.,1.);}`;
const reconstruction=/* glsl */`
  varying vec2 vUv;
  uniform sampler2D tDepth;
  uniform mat4 inverseProjection,cameraWorld;
  vec3 viewPoint(float depth){
    vec4 p=inverseProjection*vec4(vUv*2.-1.,depth*2.-1.,1.);
    return p.xyz/p.w;
  }`;

// Shadowed world-space sample points, not a radial blur of the sun. Sample
// the atlas only while inside its orthographic bounds. Outside it the cloud
// base continues casting into the air column independently of camera motion.
const shaftFragment=reconstruction+/* glsl */`
  precision highp sampler3D;
  precision highp sampler2DShadow;
  uniform sampler3D cloud;
  uniform sampler2DShadow atlas;
  uniform vec3 splits, sunDir;
  uniform mat4 transforms[3];
  uniform vec2 drift;
  uniform float offset;
  float shadow(vec3 p,float z){
    if(z>=splits.z)return 1.;
    int i=z<splits.x?0:(z<splits.y?1:2);
    vec3 uvz=(transforms[i]*vec4(p,1.)).xyz;
    vec3 local=vec3(uvz.x*3.-float(i),uvz.yz);
    if(any(lessThan(local,vec3(0.)))||any(greaterThan(local,vec3(1.))))return 1.;
    float visibility=texture(atlas,uvz-vec3(0.,0.,.00015));
    return mix(visibility,1.,smoothstep(.85*splits.z,splits.z,z));
  }
  void main(){
    float d=texture2D(tDepth,vUv).x;
    vec3 eye=viewPoint(d);
    float distanceToSurface=length(eye);
    if(d>=1.){gl_FragColor=vec4(1.,0.,0.,1.);return;}
    float lengthInAir=min(650.,distanceToSurface);
    vec3 direction=mat3(cameraWorld)*eye/distanceToSurface;
    float jitter=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))+offset);
    float visibility=0.;
    for(int i=0;i<12;i++){
      float t=lengthInAir*(float(i)+jitter)/12.;
      vec3 p=cameraWorld[3].xyz+direction*t;
      vec2 foot=p.xz+sunDir.xz*((${cloudBase}.-p.y)/sunDir.y)-drift;
      float sky=textureLod(cloud,vec3(foot/${cloudPeriod}.,0.),0.).g;
      visibility+=sky*shadow(p,t*(-eye.z/distanceToSurface));
    }
    gl_FragColor=vec4(visibility/12.,distanceToSurface,0.,1.);
  }`;
const compositeFragment=reconstruction+/* glsl */`
  uniform sampler2D tColor, tShafts;
  uniform vec3 sunDir, sunlight, horizon, betaRayleigh;
  uniform float density, strength;
  uniform bool useShafts;
  uniform int inspection;
  float upsample(float distanceToSurface){
    ivec2 size=textureSize(tShafts,0);
    vec2 xy=vUv*vec2(size)-.5;
    ivec2 base=ivec2(floor(xy));
    vec2 f=fract(xy),sum=vec2(0.);
    for(int i=0;i<4;i++){
      ivec2 off=ivec2(i%2,i/2);
      vec2 samplePair=texelFetch(tShafts,clamp(base+off,ivec2(0),size-1),0).rg;
      vec2 w=mix(1.-f,f,vec2(off));
      float dz=(samplePair.y-distanceToSurface)/(.15+.04*distanceToSurface);
      sum+=vec2(samplePair.x,1.)*(w.x*w.y/(1.+dz*dz));
    }
    return sum.x/max(.00001,sum.y);
  }
  void main(){
    vec4 color=texture2D(tColor,vUv);
    float d=texture2D(tDepth,vUv).x;
    if(d>=1.){gl_FragColor=inspection>2?vec4(0.,0.,0.,1.):color;return;}
    vec3 p=mat3(cameraWorld)*viewPoint(d);
    float distanceToSurface=length(p);
    float mu=dot(p/distanceToSurface,sunDir);
    float height=max(0.,cameraWorld[3].y+.5*p.y);
    vec3 extinction=betaRayleigh*.001*exp(-height/8000.)+vec3(density*exp(-height/140.));
    vec3 T=exp(-distanceToSurface*extinction);
    float visibility=useShafts?upsample(distanceToSurface):1.;
    float phase=.079577*.51/pow(max(.09,1.49-1.4*mu),1.5);
    vec3 shafts=visibility*phase*sunlight*strength;
    vec3 scatterTint=mix(horizon*vec3(.96,1.,1.04),horizon*vec3(1.10,1.02,.91)+sunlight*.022,pow(max(0.,mu),3.5));
    vec3 inscatter=(1.-T)*(scatterTint*(.92+.08*mu*mu)+shafts);
    vec3 result=color.rgb*T+inscatter;
    if(inspection==3)result=T;
    if(inspection==4)result=(1.-T)*shafts*12.;
    gl_FragColor=vec4(result,color.a);
  }`;

export function createAtmosphere(renderer) {
  const plane=new THREE.PlaneGeometry(2,2), view=new THREE.OrthographicCamera(-1,1,1,-1,0,1);
  const quad=new THREE.Mesh(plane,null);
  quad.frustumCulled=false;
  const u={
    inverseProjection:{value:new THREE.Matrix4()}, cameraWorld:{value:null},
    tColor:{value:null}, tDepth:{value:null}, tShafts:{value:null}, cloud:{value:null},
    atlas:{value:null}, transforms:{value:null}, splits:{value:null}, drift:{value:null},
    horizon:{value:null}, sunlight:{value:null}, sunDir:{value:null}, betaRayleigh:{value:rayleigh},
    density:{value:0}, strength:{value:0}, offset:{value:0}, useShafts:{value:false}, inspection:{value:0}
  };
  const options={vertexShader, uniforms:u, depthTest:false, depthWrite:false, toneMapped:false};
  const shafts=new THREE.ShaderMaterial({...options,name:'SunVisibility',fragmentShader:shaftFragment});
  const composite=new THREE.ShaderMaterial({...options,name:'AerialPerspective',fragmentShader:compositeFragment});
  const output=new THREE.WebGLRenderTarget(1,1,{type:THREE.HalfFloatType,depthBuffer:false});
  const half=new THREE.WebGLRenderTarget(1,1,{type:THREE.HalfFloatType,depthBuffer:false,format:THREE.RGFormat});
  let shaftFrame=0, shaftTarget=null;
  function resolve(scene,camera,sceneTarget,colorTexture,profile,dt){
    const state=skies.get(scene);
    if(!state||!scene.fog)return colorTexture;
    const sky=state.uniforms;
    const {width,height}=sceneTarget;
    u.tColor.value=colorTexture;
    u.tDepth.value=sceneTarget.depthTexture;
    u.cameraWorld.value=camera.matrixWorld;
    u.inverseProjection.value.copy(camera.projectionMatrix).invert();
    u.sunDir.value=sky.sunDir.value;
    u.sunlight.value=sky.sunlight.value;
    u.horizon.value=sky.horizon.value;
    u.density.value=scene.fog.density*.78;
    u.strength.value=sky.cloudLight.value.y*.55;
    u.inspection.value=sky.inspection.value;
    const csm=scene.userData.cityShadow;
    u.useShafts.value=!!csm?.map?.depthTexture && sky.steps.value>16;
    if(u.useShafts.value){
      u.atlas.value=csm.map.depthTexture;
      u.transforms.value=csm.matrices;
      u.splits.value=csm.splits;
      u.cloud.value=sky.cloud.value;
      u.drift.value=sky.drift.value;
      // God rays are a soft half-resolution buffer; refresh them every second
      // frame and reuse the result between refreshes.
      const refresh=!shaftTarget||(shaftFrame++&1)===0;
      if(refresh){
        u.offset.value=(u.offset.value+dt*23.1)%1;
        half.setSize(Math.ceil(width/2),Math.ceil(height/2));
        quad.material=shafts;
        renderer.setRenderTarget(half);
        renderer.render(quad,view);
        shaftTarget=half.texture;
      }
      u.tShafts.value=shaftTarget;
    }
    output.setSize(width,height);
    quad.material=composite;
    renderer.setRenderTarget(output);
    renderer.render(quad,view);
    return output.texture;
  }
  function dispose(){
    shafts.dispose(); composite.dispose(); plane.dispose(); output.dispose(); half.dispose();
  }
  return {begin:suspendFog,end:restoreFog,resolve,dispose};
}
