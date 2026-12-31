import * as THREE from 'three';
import { bakerStreetAt } from './bakerPlan.js';
import { atWharf } from './wharfPlan.js';
import { riverside } from './thamesPlan.js';
import { cityShadowGLSL } from './cityShadows.js';

// Read one of each pair of opposite irradiance lobes. Sample at texel
// centres, never across lobe boundaries; fade to the ordinary IBL outside.
const contactShader = /* glsl */`
uniform highp sampler3D cityGrid;
uniform vec3 gridOrigin, gridStep, gridSize;
uniform sampler2D cityHorizons;
uniform vec2 cityPixel;
uniform bool cityEnabled, showMaterial;
uniform int cityView;
vec4 cityIrradiance(vec3 world, vec3 n) {
  vec3 p = (world-gridOrigin)/gridStep + n*.22;
  vec3 edge = min(p, gridSize - 1. - p);
  float weight = smoothstep(0., 2., min(edge.x, min(edge.y, edge.z)));
  if (weight <= 0.) return vec4(0.);
  vec3 uvw = (p+.5)/gridSize;
  vec3 z = (vec3(0., 2., 4.) + step(n, vec3(0.)) + uvw.z) / 6.;
  vec3 w = n*n;
  vec4 bounce = textureLod(cityGrid, vec3(uvw.xy,z.x), 0.)*w.x
              + textureLod(cityGrid, vec3(uvw.xy,z.y), 0.)*w.y
              + textureLod(cityGrid, vec3(uvw.xy,z.z), 0.)*w.z;
  return bounce * vec4(2.,2.,2.,1.) * weight;
}
vec3 cityDecode(vec2 oct) {
  vec3 d = vec3(oct, 1. - abs(oct.x) - abs(oct.y));
  d.xy -= mix(vec2(-1.),vec2(1.),step(vec2(0.),d.xy)) * max(-d.z,0.);
  return normalize(d);
}
vec4 cityVisibility(vec3 n, float depth) {
  if (depth >= 52.) return vec4(n,1.);
  vec2 uv = gl_FragCoord.xy * cityPixel;
  vec2 size = vec2(textureSize(cityHorizons,0));
  vec2 center = floor(uv*size) + .5;
  vec4 sum = vec4(0.);
  float total = 0.;
  for(int j=-1;j<=1;j++) for(int i=-1;i<=1;i++) {
    vec2 delta = vec2(i,j);
    vec4 tap = textureLod(cityHorizons, (center+delta)/size, 0.);
    vec3 bent = cityDecode(tap.xy);
    float aligned = max(0., dot(n,bent));
    vec2 gap = center + delta - uv*size;
    float w = exp(-abs(depth-tap.a)/(.042+.006*depth) - .55*dot(gap,gap));
    w *= aligned*aligned;
    sum += w * vec4(bent,tap.z);
    total += w;
  }
  if (total < .025) return vec4(n,1.);
  return vec4(normalize(sum.xyz), sum.w/total);
}`;

const indirect = /* glsl */`
  vec4 cityAO = vec4(normal,1.);
  vec4 cityGI = vec4(0.);
  if (cityEnabled) {
    cityAO = cityVisibility(normal, vViewPosition.z);
    vec3 world = cameraPosition - vViewPosition * mat3(viewMatrix);
    cityGI = cityIrradiance(world, cityAO.xyz * mat3(viewMatrix));
    reflectedLight.indirectDiffuse = reflectedLight.indirectDiffuse * (1.-cityGI.a)
      + cityGI.rgb * BRDF_Lambert(material.diffuseColor);
    reflectedLight.indirectDiffuse *= cityAO.w;
    reflectedLight.indirectSpecular *= mix(1., cityAO.w, material.roughness);
  }
  #include <aomap_fragment>`;

const inspect = /* glsl */`
  if (showMaterial) outgoingLight = diffuseColor.rgb;
  else if (cityView == 1) outgoingLight = vec3(cityAO.w);
  else if (cityView == 2) outgoingLight = cityAO.xyz*.5+.5;
  else if (cityView == 3) outgoingLight = cityGI.rgb;
  #if defined(USE_SHADOWMAP) && NUM_DIR_LIGHT_SHADOWS > 0
    else if (cityView == 4) {
      vec3 fade = smoothstep(citySplits*.85, citySplits, vec3(vViewPosition.z));
      outgoingLight = vec3(1.-fade.x, fade.x-fade.y, fade.y-fade.z);
    }
  #endif
  #include <opaque_fragment>`;

// Patch the shadow sample, not the lighting loop. Photo relief also extends
// this loop and has already expanded its chunk in onBeforeCompile.
const directionalSample = /getShadow\( directionalShadowMap\[ i \], [^;]*?vDirectionalShadowCoord\[ i \] \)/;
const cascadedSample = `cityShadow(cameraPosition - vViewPosition * mat3(viewMatrix),
  normal * mat3(viewMatrix), vViewPosition.z, vDirectionalShadowCoord[ i ])`;

export function createContactLight(uniforms) {
  const bound = new Map();
  let root, destination, needsBind = true;
  function bindMaterial(mat) {
    const water = mat?.name === 'water-optics-surface';
    if ((!water && !mat?.isMeshStandardMaterial && !mat?.isMeshPhongMaterial && !mat?.isMeshLambertMaterial) || bound.has(mat)) return;
    const receiver = mat.isMeshStandardMaterial && !mat.transparent && !mat.emissiveMap &&
      !mat.emissive.getHex() && !/water|puddle|glass|sky/i.test(mat.name);
    const compile = mat.onBeforeCompile, key = mat.customProgramCacheKey;
    const base = key.call(mat);
    const forget = () => {
      bound.delete(mat);
      mat.removeEventListener('dispose', forget);
      mat.onBeforeCompile = compile;
      mat.customProgramCacheKey = key;
    };
    bound.set(mat, forget);
    mat.addEventListener('dispose', forget);
    mat.customProgramCacheKey = () => base + (receiver ? '-city-light' : '-city-csm');
    mat.onBeforeCompile = function(shader, renderer) {
      compile.call(this, shader, renderer);
      Object.assign(shader.uniforms, uniforms);
      shader.fragmentShader = shader.fragmentShader.replace('#include <shadowmap_pars_fragment>',
        `#include <shadowmap_pars_fragment>\n#define LDN_CSM\n${cityShadowGLSL}`);
      if (!water) shader.fragmentShader = shader.fragmentShader
        .replace('#include <lights_fragment_begin>', THREE.ShaderChunk.lights_fragment_begin)
        .replace(directionalSample, cascadedSample);
      if (receiver) {
        let frag = shader.fragmentShader.replace('#include <opaque_fragment>', inspect);
        if (frag.includes('#include <aomap_fragment>')) {
          frag = frag.replace('#include <aomap_fragment>', indirect);
        } else {
          // Photo relief expands aomap_fragment before this hook runs, so the
          // trailing include in `indirect` must not be expanded a second time.
          const expanded = indirect.replace('  #include <aomap_fragment>', '');
          frag = frag.replace(
            'vec3 outgoingLight = totalDiffuse + totalSpecular + totalEmissiveRadiance;',
            `${expanded}\n  vec3 outgoingLight = totalDiffuse + totalSpecular + totalEmissiveRadiance;`);
        }
        shader.fragmentShader = contactShader + '\n' + frag;
      }
    };
    mat.needsUpdate = true;
  }
  function bind(obj) {
    if (Array.isArray(obj.material)) obj.material.forEach(bindMaterial);
    else if (obj.material) bindMaterial(obj.material);
  }
  return {
    refresh() { needsBind = true; },
    begin(scene, camera) {
      const current = scene.userData.environment;
      const cx = camera.position.x, cs = -camera.position.z;
      const districtBits = (bakerStreetAt(cx, cs) ? 1 : 0)
        | (atWharf(cs) ? 2 : 0)
        | (riverside(cx, cs) ? 4 : 0)
        | (current?.covered ? 8 : 0);
      const key = `${current?.precinct||current?.destination||current?.zone||''}:${districtBits}:${current?.cellGen||0}`;
      if (root !== scene || key !== destination || needsBind) {
        scene.traverseVisible(bind);
        root = scene;
        destination = key;
        needsBind = false;
      }
    },
    dispose() {
      for (const [mat, forget] of bound) {
        forget();
        mat.needsUpdate = true;
      }
    }
  };
}
