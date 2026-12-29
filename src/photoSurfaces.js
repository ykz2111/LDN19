// Photographed Wembley surfaces. CC0 Poly Haven scans in assets/textures/wembley.
// Relief is unbounded tiled parallax occlusion: a view-ray march in the
// tangent frame, one marched UV shared by colour, normal and roughness, a
// height-derived self-shadow on the sun only. Flat flags and wall faces
// do not need silhouette clipping.

import * as THREE from 'three';

import { cloneCityMap, loadCityScan } from './cityTextures.js';
const DATA = THREE.NoColorSpace;
const HIGH_RES_DIFFUSE = new Set(['asphalt', 'brick_red', 'brick_buff', 'panels']);

const SETS = {
  paving: { file: 'paving', metres: 1.8, pom: 0.04, id: 1 },
  'paving-floor': { file: 'paving', metres: 1.8, pom: 0.04, id: 2 },
  asphalt: { file: 'asphalt', metres: 3, pom: 0.016, id: 3 },
  'brick-red': { file: 'brick_red', metres: 1.4, pom: 0.042, id: 4 },
  'brick-buff': { file: 'brick_buff', metres: 2, pom: 0.038, id: 5 },
  'brick-grey': { file: 'brick_grey', metres: 2, pom: 0.034, id: 6 },
  render: { file: 'render', metres: 2, pom: 0.012, id: 7 },
  'render-ivory': { file: 'render', metres: 2, pom: 0.01, id: 8 },
  concrete: { file: 'concrete', metres: 1.5, pom: 0.018, id: 9 },
  granite: { file: 'concrete', metres: 1.5, pom: 0.01, id: 10 },
  stone: { file: 'stone', metres: 3, pom: 0.036, id: 11 },
  'panel-grey': { file: 'panels', metres: 8, pom: 0.026, id: 12 }
};

const files = new Map();

const sunWorld = new THREE.Vector3(0.2, 0.6, 0.4);

function loadImage(url, colorSpace) {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => {
      const map = new THREE.Texture(image);
      map.wrapS = map.wrapT = THREE.RepeatWrapping;
      map.colorSpace = colorSpace;
      map.anisotropy = 8;
      map.minFilter = THREE.LinearMipmapLinearFilter;
      map.magFilter = THREE.LinearFilter;
      map.generateMipmaps = true;
      map.needsUpdate = true;
      resolve(map);
    };
    image.onerror = () => reject(new Error(url));
    image.src = url;
  });
}

export async function preloadWembleyTextures() {
  const names = [...new Set(Object.values(SETS).map((set) => set.file))];
  const coarsePointer = window.matchMedia?.('(any-pointer: coarse)').matches ?? false;
  await Promise.all(names.map(async (name) => {
    const base = `assets/textures/wembley/${name}`;
    const diffuse = HIGH_RES_DIFFUSE.has(name) && !coarsePointer
      ? loadImage(`assets/textures/wembley/2k/${name}_diff.jpg`, THREE.SRGBColorSpace)
        .catch(() => loadImage(`${base}_diff.jpg`, THREE.SRGBColorSpace))
      : loadImage(`${base}_diff.jpg`, THREE.SRGBColorSpace);
    try {
      const pack = await loadCityScan(name, async () => {
        const [map, normalMap, roughnessMap, height] = await Promise.all([
          diffuse,
          loadImage(`${base}_nor.jpg`, DATA),
          loadImage(`${base}_rough.jpg`, DATA),
          loadImage(`${base}_disp.jpg`, DATA)
        ]);
        return { map, normalMap, roughnessMap, height };
      });
      files.set(name, pack);
    } catch (error) {
      console.warn('Using authored tile for', name, error);
    }
  }));
}

// Only fetch station and campus finishes on first use. A failed map leaves
// that finish in its fallback colour, without a partially mapped material.
const transit = new Map();
export function transitFinish(name, fallback, tint, metres = 2, relief = 1) {
  if (transit.has(name)) return transit.get(name);
  const material = new THREE.MeshStandardMaterial({ color: fallback, roughness: .86, name });
  transit.set(name, material);
  const base = `assets/textures/transit/${name}_`;
  const lite = window.matchMedia('(any-pointer: coarse)').matches;
  loadCityScan(name, async () => {
    const [map, normalMap, roughnessMap] = await Promise.all(['diff', 'nor_gl', 'rough'].map(async suffix => {
      const texture = await loadImage(base + suffix + '_1k.jpg', suffix === 'diff' ? THREE.SRGBColorSpace : DATA);
      if (lite) {
        const canvas = document.createElement('canvas');
        canvas.width = canvas.height = 512;
        canvas.getContext('2d').drawImage(texture.image, 0, 0, 512, 512);
        texture.image = canvas;
        texture.anisotropy = 4;
      }
      return texture;
    }));
    return { map, normalMap, roughnessMap };
  }).then(pack => {
    for (const texture of Object.values(pack)) texture.repeat.setScalar(1 / metres);
    material.setValues({ ...materialMaps(pack), color: tint, roughness: 1 });
    material.normalScale.setScalar(relief);
    material.needsUpdate = true;
  }).catch(error => console.warn('Using solid finish for', name, error));
  return material;
}

export function pavingTileMetres() {
  return files.has('paving') ? SETS.paving.metres : 3.6;
}

export function configurePhotoAnisotropy(max) {
  const amount = Math.max(1, Math.min(16, max));
  for (const pack of files.values()) {
    for (const map of Object.values(pack)) map.anisotropy = amount;
  }
}

function materialMaps({ map, normalMap, roughnessMap, orm }) {
  return orm
    ? { map, normalMap, aoMap: orm, roughnessMap: orm, metalnessMap: orm, metalness: 1 }
    : { map, normalMap, roughnessMap };
}

/// Independent repeats per material. Null when the scans did not load.
export function photoFinish(key) {
  const set = SETS[key];
  if (!set) return null;
  const pack = files.get(set.file);
  if (!pack) return null;
  const repeat = 1 / set.metres;
  const orm = pack.orm && cloneCityMap(pack.orm, repeat);
  return {
    id: set.id,
    pom: set.pom,
    metres: set.metres,
    maps: materialMaps({
      map: cloneCityMap(pack.map, repeat),
      normalMap: cloneCityMap(pack.normalMap, repeat),
      roughnessMap: orm || cloneCityMap(pack.roughnessMap, repeat),
      orm
    }),
    packed: !!orm,
    height: orm || pack.height
  };
}

const diagnostics = ['off', 'height', 'final-uv', 'hit-miss', 'normal', 'coverage', 'self-shadow'];
const reliefRange={value:38};
export function configureRelief(profile) {
  reliefRange.value=profile.mobile || profile.preference==='performance' ? 0
    : profile.level>=2 ? 18 : profile.preference==='cinematic' ? 52 : 38;
}
const diagnostic = { value: 0 };

export function setPhotoDiagnostic(mode = 'off') {
  const index = diagnostics.indexOf(mode);
  if (index < 0) throw new RangeError(`Unknown photo diagnostic: ${mode}`);
  diagnostic.value = index;
}

// Patch only the directional loop, before Three applies the shadow map and BRDF.
const directionalInfo = 'getDirectionalLightInfo( directionalLight, directLight );';
const reliefLights = THREE.ShaderChunk.lights_fragment_begin.replace(directionalInfo, `
  ${directionalInfo}
  if (dot(directLight.direction, pomSunView) > 0.99999) directLight.color *= pomShadow;
`);

const RELIEF = /* glsl */`
uniform sampler2D pomHeight;
uniform float pomScale, pomRange;
uniform int pomDiagnostic;
uniform vec3 pomSun;
`;

function injectRelief(shader, finish, sharedAO) {
  const heightChannel = finish.packed ? 'a' : 'r';
  shader.uniforms.pomHeight = { value: finish.height };
  shader.uniforms.pomRange = reliefRange;
  shader.uniforms.pomScale = { value: finish.pom };
  shader.uniforms.pomDiagnostic = diagnostic;
  shader.uniforms.pomSun = { value: sunWorld };

  shader.fragmentShader = shader.fragmentShader
    .replace('#include <common>', `#include <common>\n${RELIEF}`)
    .replace('#include <map_fragment>', `
      // Capture the undisturbed footprint before any divergent control flow.
      vec2 pomDu1 = dFdx(vMapUv);
      vec2 pomDu2 = dFdy(vMapUv);
      vec3 pomDp1 = dFdx(vViewPosition);
      vec3 pomDp2 = dFdy(vViewPosition);
      vec2 pomSize = vec2(textureSize(pomHeight, 0));
      vec2 pomDx = pomDu1 * pomSize, pomDy = pomDu2 * pomSize;
      float pomLod = 0.5 * log2(max(1.0, max(dot(pomDx,pomDx), dot(pomDy,pomDy))));
      vec3 pomSunView = normalize(mat3(viewMatrix) * pomSun);
      vec2 pomUv = vMapUv;
      float pomShadow = 1.0;
      float pomCoverage = 0.0;
      bool pomIntersected = false;
      {
        float pomAway = length(vViewPosition);
        if (pomAway < pomRange) {
          float pomDet = pomDu1.x * pomDu2.y - pomDu1.y * pomDu2.x;
          if (abs(pomDet) > 1e-5) {
            vec3 pomT = normalize(pomDp1 * pomDu2.y - pomDp2 * pomDu1.y);
            vec3 pomB = normalize(pomDp2 * pomDu1.x - pomDp1 * pomDu2.x);
            vec3 pomN = normalize(cross(pomDp1, pomDp2));
            if (dot(pomN, normalize(vNormal)) < 0.0) pomN = -pomN;
            vec3 pomView = normalize(vViewPosition);
            vec3 pomV = normalize(vec3(dot(pomView, pomT), dot(pomView, pomB), dot(pomView, pomN)));
            float pomFade = 1.0 - smoothstep(.37*pomRange, pomRange, pomAway);
            pomCoverage = pomFade;
            float pomLayers = mix(20.0, 8.0, clamp(abs(pomV.z), 0.0, 1.0));
            float pomLayer = 1.0 / pomLayers;
            vec2 pomDelta = pomV.xy / max(abs(pomV.z), 0.08) * pomScale * pomFade / pomLayers;
            vec2 pomCoord = vMapUv;
            float pomRay = 0.0;
            vec2 pomPrev = pomCoord;
            float pomPrevH = 0.0;
            for (int pomI = 0; pomI < 20; pomI++) {
              if (float(pomI) >= pomLayers) break;
              float pomH = 1.0 - textureLod(pomHeight, pomCoord, pomLod).${heightChannel};
              if (pomRay >= pomH) {
                pomIntersected = true;
                float pomA = pomRay - pomH;
                float pomBn = (pomRay - pomLayer) - pomPrevH;
                pomCoord = mix(pomCoord, pomPrev, clamp(pomA / max(pomA - pomBn, 1e-4), 0.0, 1.0));
                break;
              }
              pomPrev = pomCoord;
              pomPrevH = pomH;
              pomCoord -= pomDelta;
              pomRay += pomLayer;
            }
            pomUv = pomCoord;
            vec3 pomLight = normalize(vec3(dot(pomSunView, pomT), dot(pomSunView, pomB), dot(pomSunView, pomN)));
            if (pomLight.z > 0.05 && pomFade > 0.02) {
              float pomRise = textureLod(pomHeight, pomUv, pomLod).${heightChannel} + 0.035;
              float pomStepH = (1.0 - pomRise) / 12.0;
              vec2 pomStep = pomLight.xy / max(pomLight.z, 0.12) * pomScale * pomStepH;
              vec2 pomShadowUv = pomUv;
              float pomOcc = 0.0;
              float pomNear = 1.0;
              for (int pomS = 0; pomS < 12; pomS++) {
                pomShadowUv += pomStep;
                pomRise += pomStepH;
                pomNear -= 1.0 / 12.0;
                pomOcc = max(pomOcc, (textureLod(pomHeight, pomShadowUv, pomLod).${heightChannel} - pomRise) * pomNear);
              }
              float pomHit = clamp(1.0 - pomOcc * 7.0, 0.45, 1.0);
              pomShadow = mix(1.0, pomHit, 0.7 * pomFade * clamp(pomLight.z * 8.0, 0.0, 1.0));
            }
          }
        }
      }
      #ifdef USE_MAP
        vec4 sampledDiffuseColor = textureGrad( map, pomUv, pomDu1, pomDu2 );
        #ifdef DECODE_VIDEO_TEXTURE
          sampledDiffuseColor = sRGBTransferEOTF( sampledDiffuseColor );
        #endif
        diffuseColor *= sampledDiffuseColor;
        ${!finish.packed && finish.id >= 4 && finish.id <= 6 ? `
        // Occlude mortar recesses only inside the resolved relief range.
        if(pomCoverage>0.) diffuseColor.rgb *= 1.0 - .17 * pomCoverage *
          (1.0 - smoothstep(.08,.44,textureGrad(pomHeight,pomUv,pomDu1,pomDu2).r));` : ''}
      #endif`)
    .replace('#include <roughnessmap_fragment>', `
      float roughnessFactor = roughness;
      #ifdef USE_ROUGHNESSMAP
        vec4 pomData = textureGrad( roughnessMap, pomUv, pomDu1, pomDu2 );
        roughnessFactor *= pomData.g;
      #endif`)
    .replace('#include <metalnessmap_fragment>', finish.packed
      ? 'float metalnessFactor = metalness * pomData.b;'
      : '#include <metalnessmap_fragment>')
    // District wear may override aoMap with a separate world-projected UV set.
    .replace('#include <aomap_fragment>', sharedAO
      ? THREE.ShaderChunk.aomap_fragment.replace('texture2D( aoMap, vAoMapUv )', 'pomData')
      : '#include <aomap_fragment>')
    .replace('#include <normal_fragment_maps>', `
      #ifdef USE_NORMALMAP_OBJECTSPACE
        normal = textureGrad( normalMap, pomUv, pomDu1, pomDu2 ).xyz * 2.0 - 1.0;
        #ifdef FLIP_SIDED
          normal = - normal;
        #endif
        #ifdef DOUBLE_SIDED
          normal = normal * faceDirection;
        #endif
        normal = normalize( normalMatrix * normal );
      #elif defined( USE_NORMALMAP_TANGENTSPACE )
        vec3 mapN = textureGrad( normalMap, pomUv, pomDu1, pomDu2 ).xyz * 2.0 - 1.0;
        mapN.xy *= normalScale;
        normal = normalize( tbn * mapN );
      #elif defined( USE_BUMPMAP )
        normal = perturbNormalArb( - vViewPosition, normal, dHdxy_fwd(), faceDirection );
      #endif
      `)
    .replace('#include <lights_fragment_begin>', reliefLights)
    .replace('#include <opaque_fragment>', `
      #include <opaque_fragment>
      if (pomDiagnostic != 0) {
        vec3 debugColor = vec3(pomShadow);
        if (pomDiagnostic == 1) debugColor = vec3(textureLod(pomHeight, pomUv, pomLod).${heightChannel});
        if (pomDiagnostic == 2) debugColor = vec3(fract(pomUv), 0.0);
        if (pomDiagnostic == 3) debugColor = pomCoverage == 0.0 ? vec3(0.0)
          : (pomIntersected ? vec3(0,1,0) : vec3(1,0,0));
        if (pomDiagnostic == 4) debugColor = normal * 0.5 + 0.5;
        // Tiled faces have no cutouts. Show active relief including distance fade.
        if (pomDiagnostic == 5) debugColor = vec3(pomCoverage);
        gl_FragColor = vec4(debugColor, 1.0);
        return;
      }`);
}

export function attachRelief(material, finish) {
  const bind = (target) => {
    target.userData.photo = true;
    if (finish.packed) target.metalness = 1;
    const sharedAO = () => finish.packed && target.aoMap === target.roughnessMap;
    target.onBeforeCompile = (shader) => injectRelief(shader, finish, sharedAO());
    target.customProgramCacheKey = () => `wembley-pom-${finish.id}-${finish.packed}-${sharedAO()}`;
    target.needsUpdate = true;
  };
  bind(material);
  material.userData.bindRelief = bind;
}

export function setPhotoSun(direction) {
  sunWorld.copy(direction).normalize();
}
