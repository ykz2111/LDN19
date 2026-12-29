// Photographed Wembley surfaces. CC0 Poly Haven scans in assets/textures/wembley.
// Relief is unbounded tiled parallax occlusion: a view-ray march in the
// tangent frame, one marched UV shared by colour, normal and roughness, a
// height-derived self-shadow on direct light only. Flat flags and wall faces
// do not need silhouette clipping.

import * as THREE from 'three';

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
      const [map, normalMap, roughnessMap, height] = await Promise.all([
        diffuse,
        loadImage(`${base}_nor.jpg`, DATA),
        loadImage(`${base}_rough.jpg`, DATA),
        loadImage(`${base}_disp.jpg`, DATA)
      ]);
      files.set(name, { map, normalMap, roughnessMap, height });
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
  Promise.all(['diff', 'nor_gl', 'rough'].map(async suffix => {
    const texture = await loadImage(base + suffix + '_1k.jpg', suffix === 'diff' ? THREE.SRGBColorSpace : DATA);
    if (lite) {
      const canvas = document.createElement('canvas');
      canvas.width = canvas.height = 512;
      canvas.getContext('2d').drawImage(texture.image, 0, 0, 512, 512);
      texture.image = canvas;
      texture.anisotropy = 4;
    }
    texture.repeat.setScalar(1 / metres);
    return texture;
  })).then(([map, normalMap, roughnessMap]) => {
    material.setValues({ map, normalMap, roughnessMap, color: tint, roughness: 1 });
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

function cloneMap(source, repeat) {
  const map = source.clone();
  map.repeat.set(repeat, repeat);
  map.needsUpdate = true;
  return map;
}

/// Independent repeats per material. Null when the scans did not load.
export function photoFinish(key) {
  const set = SETS[key];
  if (!set) return null;
  const pack = files.get(set.file);
  if (!pack) return null;
  const repeat = 1 / set.metres;
  return {
    id: set.id,
    pom: set.pom,
    metres: set.metres,
    maps: {
      map: cloneMap(pack.map, repeat),
      normalMap: cloneMap(pack.normalMap, repeat),
      roughnessMap: cloneMap(pack.roughnessMap, repeat)
    },
    height: pack.height
  };
}

const RELIEF = /* glsl */`
uniform sampler2D pomHeight;
uniform float pomScale;
uniform float pomId;
uniform vec3 pomSun;
vec4 pomFetch(sampler2D atlas, vec2 coord) {
  #if __VERSION__ >= 300
    return texture(atlas, coord);
  #else
    return texture2D(atlas, coord);
  #endif
}
`;

function injectRelief(shader, finish) {
  shader.uniforms.pomHeight = { value: finish.height };
  shader.uniforms.pomScale = { value: finish.pom };
  shader.uniforms.pomId = { value: finish.id };
  shader.uniforms.pomSun = { value: sunWorld };

  shader.fragmentShader = shader.fragmentShader
    .replace('#include <common>', `#include <common>\n${RELIEF}`)
    .replace('#include <map_fragment>', `
      vec2 pomUv = vMapUv;
      float pomShadow = 1.0;
      {
        float pomAway = length(vViewPosition);
        if (pomAway < 42.0) {
          vec3 pomDp1 = dFdx(vViewPosition);
          vec3 pomDp2 = dFdy(vViewPosition);
          vec2 pomDu1 = dFdx(vMapUv);
          vec2 pomDu2 = dFdy(vMapUv);
          float pomDet = pomDu1.x * pomDu2.y - pomDu1.y * pomDu2.x;
          if (abs(pomDet) > 1e-5) {
            vec3 pomT = normalize(pomDp1 * pomDu2.y - pomDp2 * pomDu1.y);
            vec3 pomB = normalize(pomDp2 * pomDu1.x - pomDp1 * pomDu2.x);
            vec3 pomN = normalize(cross(pomDp1, pomDp2));
            if (dot(pomN, normalize(vNormal)) < 0.0) pomN = -pomN;
            vec3 pomView = normalize(vViewPosition);
            vec3 pomV = normalize(vec3(dot(pomView, pomT), dot(pomView, pomB), dot(pomView, pomN)));
            float pomFade = 1.0 - smoothstep(14.0, 38.0, pomAway);
            float pomLayers = mix(20.0, 8.0, clamp(abs(pomV.z), 0.0, 1.0));
            float pomLayer = 1.0 / pomLayers;
            vec2 pomDelta = pomV.xy / max(abs(pomV.z), 0.08) * pomScale * pomFade / pomLayers;
            vec2 pomCoord = vMapUv;
            float pomRay = 0.0;
            vec2 pomPrev = pomCoord;
            float pomPrevH = 0.0;
            for (int pomI = 0; pomI < 20; pomI++) {
              if (float(pomI) >= pomLayers) break;
              float pomH = 1.0 - pomFetch(pomHeight, pomCoord).r;
              if (pomRay >= pomH) {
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
            vec3 pomSunView = normalize((viewMatrix * vec4(pomSun, 0.0)).xyz);
            vec3 pomLight = normalize(vec3(dot(pomSunView, pomT), dot(pomSunView, pomB), dot(pomSunView, pomN)));
            if (pomLight.z > 0.05 && pomFade > 0.02) {
              float pomRise = pomFetch(pomHeight, pomUv).r + 0.035;
              float pomStepH = (1.0 - pomRise) / 12.0;
              vec2 pomStep = pomLight.xy / max(pomLight.z, 0.12) * pomScale * pomStepH;
              vec2 pomShadowUv = pomUv;
              float pomOcc = 0.0;
              float pomNear = 1.0;
              for (int pomS = 0; pomS < 12; pomS++) {
                pomShadowUv += pomStep;
                pomRise += pomStepH;
                pomNear -= 1.0 / 12.0;
                pomOcc = max(pomOcc, (pomFetch(pomHeight, pomShadowUv).r - pomRise) * pomNear);
              }
              float pomHit = clamp(1.0 - pomOcc * 7.0, 0.45, 1.0);
              pomShadow = mix(1.0, pomHit, 0.7 * pomFade * clamp(pomLight.z * 8.0, 0.0, 1.0));
            }
          }
        }
      }
      #ifdef USE_MAP
        vec4 sampledDiffuseColor = texture2D( map, pomUv );
        #ifdef DECODE_VIDEO_TEXTURE
          sampledDiffuseColor = sRGBTransferEOTF( sampledDiffuseColor );
        #endif
        diffuseColor *= sampledDiffuseColor;
      #endif`)
    .replace('#include <roughnessmap_fragment>', `
      float roughnessFactor = roughness;
      #ifdef USE_ROUGHNESSMAP
        roughnessFactor *= texture2D( roughnessMap, pomUv ).g;
      #endif`)
    .replace('#include <normal_fragment_maps>', `
      #ifdef USE_NORMALMAP_OBJECTSPACE
        normal = texture2D( normalMap, pomUv ).xyz * 2.0 - 1.0;
        #ifdef FLIP_SIDED
          normal = - normal;
        #endif
        #ifdef DOUBLE_SIDED
          normal = normal * faceDirection;
        #endif
        normal = normalize( normalMatrix * normal );
      #elif defined( USE_NORMALMAP_TANGENTSPACE )
        vec3 mapN = texture2D( normalMap, pomUv ).xyz * 2.0 - 1.0;
        mapN.xy *= normalScale;
        normal = normalize( tbn * mapN );
      #elif defined( USE_BUMPMAP )
        normal = perturbNormalArb( - vViewPosition, normal, dHdxy_fwd(), faceDirection );
      #endif
      `)
    .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
      reflectedLight.directDiffuse *= pomShadow;
      reflectedLight.directSpecular *= pomShadow;`);
}

export function attachRelief(material, finish) {
  const bind = (target) => {
    target.userData.photo = true;
    target.onBeforeCompile = (shader) => injectRelief(shader, finish);
    target.customProgramCacheKey = () => `wembley-pom-${finish.id}`;
    target.needsUpdate = true;
  };
  bind(material);
  material.userData.bindRelief = bind;
}

export function setPhotoSun(direction) {
  sunWorld.copy(direction).normalize();
}
