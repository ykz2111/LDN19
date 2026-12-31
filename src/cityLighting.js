import * as THREE from 'three';
import { createContactLight } from './contactLight.js';
import { CityShadow } from './cityShadows.js';
import { createIrradianceGrid } from './irradianceGrid.js';

// WebGL2 owner of C2.2: the three-cascade sun atlas, the directional
// irradiance grid (GI) and the screen-space horizon / bent-normal buffer that
// contactLight samples. The grid and horizon buffers are refreshed in resolve()
// after the scene depth is available; materials sample last frame's horizon
// (depth-weighted in the shader, so disocclusions reject cleanly).
export function isCityOutdoorZone(zone) {
  return zone === 'street' || zone === 'pitch' || zone === 'precinct';
}

export function createCityUniforms() {
  return {
    cityGrid: { value: null },
    gridOrigin: { value: new THREE.Vector3() },
    gridStep: { value: new THREE.Vector3(1, 1, 1) },
    gridSize: { value: new THREE.Vector3(17, 9, 17) },
    cityHorizons: { value: null },
    cityPixel: { value: new THREE.Vector2(1, 1) },
    cityEnabled: { value: false },
    showMaterial: { value: false },
    cityView: { value: 0 },
    citySplits: { value: new THREE.Vector3() },
    cityBias: { value: new THREE.Vector3() },
    cityMatrices: { value: [new THREE.Matrix4(), new THREE.Matrix4(), new THREE.Matrix4()] }
  };
}

const QUAD_VERTEX = /* glsl */`
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = vec4(position.xy, 0.0, 1.0);
}`;

// Screen-space GTAO-lite with a bent normal. The buffer stores:
//   RG = octahedral view-space bent normal (z > 0, so no fold is needed)
//   B  = weighted horizon visibility (0 = fully occluded, 1 = open)
//   A  = positive view-space depth in metres
const HORIZON_FRAGMENT = /* glsl */`
uniform sampler2D tDepth;
uniform mat4 uInverseProjection;
uniform vec2 uTexel;
uniform vec2 uResolution;
uniform float uRadius;
uniform float uStrength;
uniform float uNearFade;
uniform float uFarFade;
varying vec2 vUv;

vec3 viewPos(vec2 uv, float depth) {
  vec4 p = uInverseProjection * vec4(uv * 2.0 - 1.0, depth * 2.0 - 1.0, 1.0);
  return p.xyz / p.w;
}
float hash12(vec2 p) {
  vec3 p3 = fract(vec3(p.xyx) * 0.1031);
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.x + p3.y) * p3.z);
}
vec2 octEncode(vec3 n) {
  n /= (abs(n.x) + abs(n.y) + abs(n.z) + 1e-5);
  return n.xy;
}
void main() {
  float depth0 = texture2D(tDepth, vUv).x;
  if (depth0 >= 0.99999) {
    gl_FragColor = vec4(0.0, 0.0, 1.0, 0.0);
    return;
  }
  vec3 P = viewPos(vUv, depth0);
  float dist = max(-P.z, 0.15);
  float dR = texture2D(tDepth, vUv + vec2(uTexel.x, 0.0)).x;
  float dL = texture2D(tDepth, vUv - vec2(uTexel.x, 0.0)).x;
  float dU = texture2D(tDepth, vUv + vec2(0.0, uTexel.y)).x;
  float dD = texture2D(tDepth, vUv - vec2(0.0, uTexel.y)).x;
  // Minimum-depth-difference derivative prevents edge-straddling normal flips & foreground halos.
  vec3 dxP = abs(dR - depth0) < abs(depth0 - dL)
    ? (dR < 0.99999 ? viewPos(vUv + vec2(uTexel.x, 0.0), dR) - P : P - viewPos(vUv - vec2(uTexel.x, 0.0), dL))
    : (dL < 0.99999 ? P - viewPos(vUv - vec2(uTexel.x, 0.0), dL) : viewPos(vUv + vec2(uTexel.x, 0.0), dR) - P);
  vec3 dyP = abs(dU - depth0) < abs(depth0 - dD)
    ? (dU < 0.99999 ? viewPos(vUv + vec2(0.0, uTexel.y), dU) - P : P - viewPos(vUv - vec2(0.0, uTexel.y), dD))
    : (dD < 0.99999 ? P - viewPos(vUv - vec2(0.0, uTexel.y), dD) : viewPos(vUv + vec2(0.0, uTexel.y), dU) - P);
  vec3 n = cross(dxP, dyP);
  float nl = length(n);
  n = nl > 1e-7 ? n / nl : vec3(0.0, 0.0, 1.0);
  if (n.z < 0.0) n = -n;

  float px = 1.0 / max(abs(uInverseProjection[0][0]), 1e-5);
  float py = 1.0 / max(abs(uInverseProjection[1][1]), 1e-5);
  vec2 radUV = vec2(px, py) * uRadius * 0.5 / dist;
  float jitter = hash12(gl_FragCoord.xy) * 6.2831853 / 8.0;
  float occ = 0.0;
  vec3 bend = vec3(0.0);
  for (int i = 0; i < 8; i++) {
    float a = jitter + float(i) * 0.7853982;
    vec2 dir = vec2(cos(a), sin(a)) * radUV;
    float maxSin = 0.0;
    vec3 best = vec3(0.0);
    for (int j = 1; j <= 5; j++) {
      float t = float(j) * 0.2;
      vec2 uv2 = vUv + dir * t;
      if (any(lessThan(uv2, vec2(0.0))) || any(greaterThan(uv2, vec2(1.0)))) break;
      float d2 = texture2D(tDepth, uv2).x;
      if (d2 >= 0.99999) continue;
      vec3 S = viewPos(uv2, d2);
      vec3 delta = S - P;
      float len = length(delta);
      if (len < 0.03 || len > uRadius * 1.5) continue;
      float sinEl = dot(delta, n) / len;
      if (sinEl <= 0.02) continue;
      float thicknessWeight = exp(-max(0.0, abs(delta.z) - 0.85) * 0.55);
      float falloff = (1.0 - smoothstep(uRadius * 0.45, uRadius * 1.35, len)) * thicknessWeight;
      float c = sinEl * falloff;
      if (c > maxSin) {
        maxSin = c;
        vec3 tanDir = delta - n * (sinEl * len);
        float tl = length(tanDir);
        best = tl > 1e-5 ? tanDir / tl : vec3(0.0);
      }
    }
    occ += maxSin;
    bend += best * maxSin;
  }
  float visibility = clamp(1.0 - (occ / 8.0) * uStrength, 0.0, 1.0);
  visibility = mix(1.0, visibility, 1.0 - smoothstep(uNearFade, uFarFade, dist));
  vec3 bent = n - bend * 0.8;
  bent.z = max(bent.z, 0.08);
  bent = normalize(bent);
  gl_FragColor = vec4(octEncode(bent), visibility, dist);
}`;

export function createCityLighting(renderer) {
  const uniforms = createCityUniforms();
  const contacts = createContactLight(uniforms);
  const grid = createIrradianceGrid();
  uniforms.cityGrid.value = grid.texture;
  uniforms.gridOrigin.value = grid.origin;
  uniforms.gridStep.value = grid.step;
  uniforms.gridSize.value = grid.size;

  const quadGeometry = new THREE.PlaneGeometry(2, 2);
  const quadScene = new THREE.Scene();
  const quadCamera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const quadMesh = new THREE.Mesh(quadGeometry, null);
  quadMesh.frustumCulled = false;
  quadScene.add(quadMesh);
  const horizonTarget = new THREE.WebGLRenderTarget(1, 1, {
    type: THREE.HalfFloatType,
    minFilter: THREE.LinearFilter,
    magFilter: THREE.LinearFilter,
    depthBuffer: false,
    stencilBuffer: false,
    generateMipmaps: false
  });
  horizonTarget.texture.name = 'CityHorizons';
  uniforms.cityHorizons.value = horizonTarget.texture;
  const horizonMaterial = new THREE.ShaderMaterial({
    name: 'CityHorizon',
    uniforms: {
      tDepth: { value: null },
      uInverseProjection: { value: new THREE.Matrix4() },
      uTexel: { value: new THREE.Vector2(1, 1) },
      uResolution: { value: new THREE.Vector2(1, 1) },
      uRadius: { value: 1.1 },
      uStrength: { value: 1.35 },
      uNearFade: { value: 26 },
      uFarFade: { value: 48 }
    },
    vertexShader: QUAD_VERTEX,
    fragmentShader: HORIZON_FRAGMENT,
    depthTest: false,
    depthWrite: false,
    toneMapped: false
  });

  const cityShadow = new CityShadow();
  const originalShadows = new WeakMap();
  const splits = new THREE.Vector3();
  let root = null;
  let sun = null;
  let horizonReady = false;
  let horizonKey = '';
  let pendingHorizon = false;
  let horizonFrame = 0;
  let lastGridTime = -Infinity;
  let lastGridKey = '';
  const previousCamera = new THREE.Vector3();
  const previousQuaternion = new THREE.Quaternion();
  let hasPreviousCamera = false;
  const zero = new THREE.Vector3();

  function tileSize(profile) {
    const base = profile?.shadow ?? 2048;
    return Math.min(1024, Math.max(512, Math.round(base * 0.5)));
  }

  function installShadow(light, profile) {
    if (!originalShadows.has(light)) originalShadows.set(light, light.shadow);
    if (light.shadow === cityShadow) return;
    const original = light.shadow;
    cityShadow.bias = original.bias;
    cityShadow.normalBias = original.normalBias;
    cityShadow.radius = original.radius;
    cityShadow.intensity = original.intensity;
    cityShadow.blurSamples = original.blurSamples;
    cityShadow.mapType = original.mapType;
    cityShadow.autoUpdate = original.autoUpdate;
    cityShadow.needsUpdate = true;
    const tile = tileSize(profile);
    if (cityShadow.mapSize.x !== tile) {
      cityShadow.mapSize.set(tile, tile);
      cityShadow.map?.dispose();
      cityShadow.map = null;
    }
    light.shadow = cityShadow;
  }

  function begin(scene, camera, profile) {
    if (root !== scene) {
      root = scene;
      sun = scene.children.find(object => object.isDirectionalLight) ?? null;
      horizonReady = false;
      horizonKey = '';
      hasPreviousCamera = false;
      lastGridTime = -Infinity;
      lastGridKey = '';
    }
    contacts.begin(scene, camera);
    const env = scene.userData.environment;
    const zone = env?.zone;
    const outdoor = isCityOutdoorZone(zone);
    const active = Boolean(outdoor && sun && sun.visible && sun.castShadow && !scene.userData.closeInterior);
    cityShadow.maxFar = zone === 'precinct' ? 120 : 196;
    cityShadow.lightMargin = zone === 'precinct' ? 48 : 180;
    const detailed = Boolean(profile && !profile.mobile && profile.preference !== 'performance' && profile.level < 2);

    if (sun) installShadow(sun, profile);

    const key = `${scene.uuid}:${env?.precinct || env?.destination || zone || ''}:${env?.covered ? 1 : 0}:${env?.cellGen || 0}:${scene.userData.closeInterior ? 1 : 0}`;
    if (key !== horizonKey) {
      horizonKey = key;
      horizonReady = false;
    }
    if (hasPreviousCamera &&
        (previousCamera.distanceToSquared(camera.position) > 6.25 ||
         previousQuaternion.angleTo(camera.quaternion) > 0.3)) {
      horizonReady = false;
    }
    previousCamera.copy(camera.position);
    previousQuaternion.copy(camera.quaternion);
    hasPreviousCamera = true;

    if (active && sun) {
      const far = Math.min(cityShadow.maxFar, camera.far);
      splits.set(0.085 * far, 0.31 * far, far);
      uniforms.citySplits.value.copy(splits);
      uniforms.cityBias.value.copy(cityShadow.normalOffsets);
      uniforms.cityMatrices.value = cityShadow.matrices;
      scene.userData.cityShadow = cityShadow;
    } else {
      uniforms.citySplits.value.copy(zero);
      uniforms.cityBias.value.copy(zero);
      uniforms.cityMatrices.value = cityShadow.matrices;
      scene.userData.cityShadow = null;
    }

    let gridReady = false;
    if (active && detailed) {
      const now = typeof performance !== 'undefined' ? performance.now() : Date.now();
      const gridKey = `${scene.uuid}:${zone}:${env?.precinct || env?.destination || ''}:${env?.evening ? 1 : 0}:${env?.cellGen || 0}`;
      // The CPU grid bake walks every visible triangle. A slower cadence keeps
      // the world's bounce light fresh without a rebuild hitch every few steps.
      if (lastGridTime === -Infinity || now - lastGridTime > 700 || gridKey !== lastGridKey) {
        grid.update(scene, camera);
        lastGridTime = now;
        lastGridKey = gridKey;
      }
      gridReady = true;
      // The horizon buffer is sampled from the previous frame's copy anyway, so
      // rendering it at 30 Hz halves its 40-tap cost with no visible change.
      pendingHorizon = !horizonReady || (horizonFrame++ & 1) === 0;
    } else {
      pendingHorizon = false;
      horizonReady = false;
    }
    uniforms.cityEnabled.value = Boolean(active && detailed && gridReady && horizonReady);
    uniforms.cityGrid.value = grid.texture;
    uniforms.gridOrigin.value = grid.origin;
    uniforms.gridStep.value = grid.step;
    uniforms.gridSize.value = grid.size;
  }

  function resolve(scene, camera, sceneTarget) {
    const width = sceneTarget?.width ?? 0;
    const height = sceneTarget?.height ?? 0;
    if (width < 2 || height < 2 || !sceneTarget.depthTexture) return sceneTarget?.texture ?? null;
    const hw = Math.max(1, Math.ceil(width / 2));
    const hh = Math.max(1, Math.ceil(height / 2));
    if (horizonTarget.width !== hw || horizonTarget.height !== hh) horizonTarget.setSize(hw, hh);
    uniforms.cityPixel.value.set(1 / width, 1 / height);
    if (!pendingHorizon) return sceneTarget.texture;

    const previousTarget = renderer.getRenderTarget();
    const material = horizonMaterial;
    material.uniforms.tDepth.value = sceneTarget.depthTexture;
    material.uniforms.uInverseProjection.value.copy(camera.projectionMatrixInverse);
    material.uniforms.uTexel.value.set(1 / width, 1 / height);
    material.uniforms.uResolution.value.set(hw, hh);
    quadMesh.material = material;
    const previousAutoClear = renderer.autoClear;
    renderer.autoClear = false;
    renderer.setRenderTarget(horizonTarget);
    try {
      renderer.render(quadScene, quadCamera);
    } finally {
      renderer.setRenderTarget(previousTarget);
      renderer.autoClear = previousAutoClear;
    }
    horizonReady = true;
    pendingHorizon = false;
    return sceneTarget.texture;
  }

  function materialView(name) {
    if (typeof name === 'string') {
      uniforms.showMaterial.value = name === 'materials';
      uniforms.cityView.value = name === 'city-ao' ? 1
        : name === 'city-bent' ? 2
        : name === 'city-gi' ? 3
        : name === 'city-cascade' ? 4 : 0;
    } else {
      uniforms.showMaterial.value = Boolean(name);
    }
  }

  return {
    begin,
    resolve,
    end() {},
    refresh() {
      contacts.refresh();
      lastGridTime = -Infinity;
    },
    materialView,
    uniforms,
    get diagnostics() {
      return {
        active: uniforms.cityEnabled.value,
        gridReady: grid.step.lengthSq() > 0,
        horizonReady,
        gridSize: grid.size.toArray(),
        split: splits.toArray()
      };
    },
    dispose() {
      contacts.dispose();
      grid.dispose();
      horizonTarget.dispose();
      horizonMaterial.dispose();
      quadGeometry.dispose();
      if (sun && originalShadows.has(sun)) {
        sun.shadow = originalShadows.get(sun);
      }
      cityShadow.map?.dispose();
      cityShadow.map = null;
    }
  };
}
