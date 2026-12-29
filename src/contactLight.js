import { bakerStreetAt } from './bakerPlan.js';
import { atWharf } from './wharfPlan.js';
import { riverside } from './thamesPlan.js';
// History alpha stores radial distance / far. Reproject the current receiver
// into that camera, rejecting disocclusions before gathering nearby surfaces.
const contactShader = /* glsl */`
uniform bool showMaterial;
uniform sampler2D contactDepth;
uniform mat4 contactVP, contactInverse;
uniform vec3 contactEye;
uniform vec4 contactParams; // far, radius, strength, vertical projection scale
float contactVisibility(vec3 viewPoint, vec3 viewNormal) {
  if (contactParams.z <= 0.0 || -viewPoint.z > 48.0) return 1.0;
  vec3 world = cameraPosition + viewPoint * mat3(viewMatrix);
  vec4 clip = contactVP * vec4(world, 1.);
  if (clip.w <= .05) return 1.;
  vec2 uv = clip.xy / clip.w * .5 + .5;
  if (any(greaterThan(abs(uv-.5), vec2(.499)))) return 1.;
  float dist = distance(world, contactEye);
  float radius = contactParams.y;
  ivec2 size = textureSize(contactDepth, 0);
  float stored = texelFetch(contactDepth, ivec2(uv*vec2(size)), 0).a * contactParams.x;
  float trust = 1. - smoothstep(.025,.12,abs(stored-dist));
  if (trust <= 0.) return 1.;
  vec3 normalWS = viewNormal * mat3(viewMatrix);
  float span = radius * contactParams.w * .5 * float(size.y) / clip.w;
  float occ = 0.;
  for(int i=0;i<8;i++){
    float angle = float(i)*2.399963;
    vec2 offset = vec2(cos(angle),sin(angle)) * span * (.09+.108*float(i));
    ivec2 pixel = ivec2(floor(uv*vec2(size)+offset));
    if(any(lessThan(pixel,ivec2(0))) || any(greaterThanEqual(pixel,size))) continue;
    float d = texelFetch(contactDepth,pixel,0).a * contactParams.x;
    if(abs(d-dist)>radius) continue;
    vec2 ndc = (vec2(pixel)+.5)/vec2(size)*2.-1.;
    vec4 point = contactInverse * vec4(ndc,0.,1.);
    vec3 delta = normalize(point.xyz-point.w*contactEye)*d + (contactEye-world);
    float r = length(delta);
    occ += max(0.,(dot(normalWS,delta)-.004-dist*.0005)/max(.01,r)-.06)
         * (1.-smoothstep(.15*radius,radius,r));
  }
  return 1.-min(.62,occ*contactParams.z/8.)*trust*(1.-smoothstep(22.,48.,dist));
}`;

export function createContactLight(THREE) {
  const uniforms = {
    showMaterial:{value:false},contactDepth: {value:null}, contactVP:{value:new THREE.Matrix4()},
    contactInverse:{value:new THREE.Matrix4()}, contactEye:{value:new THREE.Vector3()},
    contactParams:{value:new THREE.Vector4(1,1,0,1)}
  };
  const bound = new Map();
  let root, destination, needsBind = true;
  function bind(obj) {
    for (const mat of Array.isArray(obj.material) ? obj.material : [obj.material]) {
      if (!mat?.isMeshStandardMaterial || mat.transparent || mat.emissiveMap ||
          mat.emissive.getHex() || /water|puddle|glass|sky/i.test(mat.name) || bound.has(mat)) continue;
      const compile = mat.onBeforeCompile, key = mat.customProgramCacheKey;
      const base = key.call(mat);
      bound.set(mat, {onBeforeCompile:compile, customProgramCacheKey:key});
      const forget=()=>{bound.delete(mat);mat.removeEventListener('dispose',forget);Object.assign(mat,{onBeforeCompile:compile,customProgramCacheKey:key});};
      mat.addEventListener('dispose',forget);
      mat.customProgramCacheKey = () => base + '-contact1';
      mat.onBeforeCompile = function(shader,renderer) {
        compile.call(this,shader,renderer);
        Object.assign(shader.uniforms,uniforms);
        shader.fragmentShader = contactShader + '\n' + shader.fragmentShader.replace('#include <opaque_fragment>',`
          if(showMaterial)outgoingLight=diffuseColor.rgb;
          #include <opaque_fragment>`).replace('#include <aomap_fragment>' , `
          #include <aomap_fragment>
          float visibilityAO = contactVisibility(-vViewPosition, normalize(cross(dFdx(vViewPosition),dFdy(vViewPosition))));
          reflectedLight.indirectDiffuse *= visibilityAO;
          reflectedLight.indirectSpecular *= visibilityAO;`);
      };
      mat.needsUpdate = true;
    }
  }
  return {
    refresh() { needsBind = true; },
    materialView(active){uniforms.showMaterial.value=active;},
    begin(scene, history, vp, eye, camera) {
      const current=scene.userData.environment;
      const cx = camera.position.x, cs = -camera.position.z;
      const districtBits = (bakerStreetAt(cx, cs) ? 1 : 0)
        | (atWharf(cs) ? 2 : 0)
        | (riverside(cx, cs) ? 4 : 0)
        | (current?.covered ? 8 : 0);
      const key=`${current?.destination||current?.zone||''}:${districtBits}:${current?.cellGen||0}`;
      if (root !== scene || key!==destination || needsBind) {
        scene.traverseVisible(bind); root=scene; destination=key; needsBind=false;
      }
      uniforms.contactDepth.value = history;
      uniforms.contactVP.value.copy(vp);
      uniforms.contactInverse.value.copy(vp).invert();
      uniforms.contactEye.value.copy(eye);
      const indoor = scene.userData.closeInterior;
      uniforms.contactParams.value.set(camera.far, indoor ? .4 : .8,
        history ? (indoor ? .85 : 1.65) : 0, camera.projectionMatrix.elements[5]);
    },
    end() {
      uniforms.contactParams.value.z = 0;
      uniforms.contactDepth.value = null;
    },
    dispose() {
      for (const [mat, hooks] of bound) Object.assign(mat, hooks).needsUpdate = true;
      bound.clear();
    }
  };
}
