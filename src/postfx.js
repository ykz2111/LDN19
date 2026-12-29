// Temporal super-sampling, screen-space ambient occlusion and ground mist.
//
// A deliberately small, self-contained pipeline built on the vendored Three.js:
//   1. the world renders into a linear half-float target at an adaptive
//      internal resolution with a sub-pixel projection jitter;
//   2. a full-resolution accumulation pass adds depth-based AO, height mist
//      and reprojects the previous frame (with a disocclusion depth test);
//   3. an output pass sharpens, applies the renderer's AgX tone map and sRGB
//      transfer, and dithers to the canvas.
// No addons, no extra passes, no external files.

import * as THREE from 'three';

const QUAD_VERTEX = /* glsl */`
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = vec4(position.xy, 0.0, 1.0);
}`;

const ACCUM_FRAGMENT = /* glsl */`
uniform sampler2D tColor;
uniform sampler2D tDepth;
uniform sampler2D tHistory;
uniform mat4 uProjection;
uniform mat4 uInvProjection;
uniform mat4 uCameraWorld;
uniform mat4 uPrevViewProjection;
uniform vec3 uPrevCameraPosition;
uniform vec2 uJitter;
uniform vec2 uTexel;
uniform float uFar;
uniform float uAORadius;
uniform float uAOStrength;
uniform float uFrame;
uniform float uHistoryWeight;
uniform float uHasHistory;
uniform vec3 uFogColor;
uniform float uFogDensity;
uniform float uMistHeight;
uniform float uMistStrength;
varying vec2 vUv;

vec3 viewPosition(vec2 uv, float depth) {
  vec2 ndc = uv * 2.0 - 1.0 + uJitter;
  vec4 ray = uInvProjection * vec4(ndc, depth * 2.0 - 1.0, 1.0);
  return ray.xyz / ray.w;
}

vec2 ndcToUv(vec2 ndc) {
  return ndc * 0.5 + 0.5 - uJitter * 0.5;
}

float interleavedNoise(vec2 p) {
  return fract(52.9829189 * fract(dot(p, vec2(0.06711056, 0.00583715))));
}

float occlusion(vec3 p0, vec3 n) {
  vec3 helper = abs(n.y) < 0.95 ? vec3(0.0, 1.0, 0.0) : vec3(1.0, 0.0, 0.0);
  vec3 tangent = normalize(cross(helper, n));
  vec3 bitangent = cross(n, tangent);
  float offset = interleavedNoise(gl_FragCoord.xy + vec2(uFrame * 5.588238, uFrame * 4.712389)) * 6.28318530718;
  float occ = 0.0;
  for (int i = 0; i < 10; i++) {
    float f = (float(i) + 0.5) / 10.0;
    float angle = f * 12.56637061436 + offset;
    float r = sqrt(f);
    vec2 disk = vec2(cos(angle), sin(angle)) * r;
    float dome = 0.25 + 0.75 * sqrt(max(0.0, 1.0 - r * r * 0.9));
    vec3 dir = normalize(tangent * disk.x + bitangent * disk.y + n * dome);
    vec3 samplePos = p0 + dir * uAORadius * (0.3 + 0.7 * r);
    vec4 clip = uProjection * vec4(samplePos, 1.0);
    if (clip.w <= 0.0001) continue;
    vec2 suv = ndcToUv(clip.xy / clip.w);
    if (suv.x < 0.0 || suv.x > 1.0 || suv.y < 0.0 || suv.y > 1.0) continue;
    float sd = texture2D(tDepth, suv).x;
    if (sd >= 0.999999) continue;
    vec3 scenePos = viewPosition(suv, sd);
    float diff = scenePos.z - samplePos.z;
    if (diff > 0.012 && diff < uAORadius * 2.4) {
      float range = abs(scenePos.z - p0.z);
      occ += 1.0 - smoothstep(uAORadius, uAORadius * 2.6, range);
    }
  }
  return occ / 10.0;
}

void main() {
  vec2 uv = vUv;
  vec2 jitterUv = clamp(uv - uJitter * 0.5, vec2(0.0), vec2(1.0));
  float depth = texture2D(tDepth, jitterUv).x;
  vec3 p0 = viewPosition(jitterUv, depth);
  float viewDist = length(p0);
  bool sky = depth >= 0.999999;

  float ao = 1.0;
  if (!sky) {
    vec2 uvR = clamp(jitterUv + vec2(uTexel.x, 0.0), vec2(0.0), vec2(1.0));
    vec2 uvL = clamp(jitterUv - vec2(uTexel.x, 0.0), vec2(0.0), vec2(1.0));
    vec2 uvU = clamp(jitterUv + vec2(0.0, uTexel.y), vec2(0.0), vec2(1.0));
    vec2 uvD = clamp(jitterUv - vec2(0.0, uTexel.y), vec2(0.0), vec2(1.0));
    float dR = texture2D(tDepth, uvR).x;
    float dL = texture2D(tDepth, uvL).x;
    float dU = texture2D(tDepth, uvU).x;
    float dD = texture2D(tDepth, uvD).x;
    bool useR = abs(dR - depth) < abs(dL - depth);
    bool useU = abs(dU - depth) < abs(dD - depth);
    float depthX = useR ? dR : dL;
    float depthY = useU ? dU : dD;
    if (depthX < 0.999999 && depthY < 0.999999) {
      vec3 pX = viewPosition(useR ? uvR : uvL, depthX) - p0;
      vec3 pY = viewPosition(useU ? uvU : uvD, depthY) - p0;
      vec3 dx = useR ? pX : -pX;
      vec3 dy = useU ? pY : -pY;
      vec3 n = cross(dx, dy);
      float len = length(n);
      if (len > 0.0000001) {
        n /= len;
        if (dot(n, -p0) < 0.0) n = -n;
        float fade = 1.0 - smoothstep(70.0, 170.0, viewDist);
        if (fade > 0.001) {
          float occ = occlusion(p0, n);
          ao = 1.0 - min(occ * uAOStrength, 0.78) * fade;
        }
      }
    }
  }

  vec3 color = texture2D(tColor, jitterUv).rgb * ao;
  vec3 world = (uCameraWorld * vec4(p0, 1.0)).xyz;
  if (!sky && uFogDensity > 0.0) {
    float ground = exp(-max(world.y, 0.0) / uMistHeight);
    float mist = 1.0 - exp(-uFogDensity * uMistStrength * ground * viewDist);
    color = mix(color, uFogColor, mist);
  }

  vec3 result = color;
  if (uHasHistory > 0.5 && !sky) {
    vec4 prevClip = uPrevViewProjection * vec4(world, 1.0);
    if (prevClip.w > 0.0001) {
      vec2 prevUv = prevClip.xy / prevClip.w * 0.5 + 0.5;
      if (prevUv.x > 0.002 && prevUv.x < 0.998 && prevUv.y > 0.002 && prevUv.y < 0.998) {
        vec4 history = texture2D(tHistory, prevUv);
        float prevStored = history.a * uFar;
        float prevDist = length(world - uPrevCameraPosition);
        float delta = abs(prevStored - prevDist) / max(prevDist, 0.25);
        float valid = 1.0 - smoothstep(0.02, 0.06, delta);
        float motion = distance(prevUv, uv);
        float weight = uHistoryWeight * valid * (1.0 - smoothstep(0.012, 0.055, motion));
        if (weight > 0.002) {
          vec3 raw1 = texture2D(tColor, clamp(jitterUv + vec2(uTexel.x, 0.0), vec2(0.0), vec2(1.0))).rgb * ao;
          vec3 raw2 = texture2D(tColor, clamp(jitterUv - vec2(uTexel.x, 0.0), vec2(0.0), vec2(1.0))).rgb * ao;
          vec3 raw3 = texture2D(tColor, clamp(jitterUv + vec2(0.0, uTexel.y), vec2(0.0), vec2(1.0))).rgb * ao;
          vec3 raw4 = texture2D(tColor, clamp(jitterUv - vec2(0.0, uTexel.y), vec2(0.0), vec2(1.0))).rgb * ao;
          vec3 lo = min(color, min(min(raw1, raw2), min(raw3, raw4)));
          vec3 hi = max(color, max(max(raw1, raw2), max(raw3, raw4)));
          result = mix(color, clamp(history.rgb, lo, hi), weight);
        }
      }
    }
  }

  gl_FragColor = vec4(max(result, vec3(0.0)), clamp(viewDist / uFar, 0.0, 1.0));
}`;

// Tone mapping and output transfer are injected by the renderer's shader
// prefix for a non-raw ShaderMaterial; the chunks below apply both in the
// same order the rest of the game's materials used before this pipeline.
const OUTPUT_FRAGMENT = /* glsl */`
uniform sampler2D tColor;
uniform vec2 uResolution;
uniform float uSharpen;
uniform float uTime;
uniform float uVignette;
uniform float uGrain;
varying vec2 vUv;
float outputHash(vec2 p) {
  return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453);
}
void main() {
  vec2 texel = 1.0 / uResolution;
  vec3 c = max(texture2D(tColor, vUv).rgb, vec3(0.0));
  vec3 n = max(texture2D(tColor, vUv + vec2(0.0, texel.y)).rgb, vec3(0.0));
  vec3 s = max(texture2D(tColor, vUv - vec2(0.0, texel.y)).rgb, vec3(0.0));
  vec3 e = max(texture2D(tColor, vUv + vec2(texel.x, 0.0)).rgb, vec3(0.0));
  vec3 w = max(texture2D(tColor, vUv - vec2(texel.x, 0.0)).rgb, vec3(0.0));
  gl_FragColor = vec4(c, 1.0);
  #include <tonemapping_fragment>
  vec3 tc = gl_FragColor.rgb;
  gl_FragColor = vec4(n, 1.0);
  #include <tonemapping_fragment>
  vec3 tn = gl_FragColor.rgb;
  gl_FragColor = vec4(s, 1.0);
  #include <tonemapping_fragment>
  vec3 ts = gl_FragColor.rgb;
  gl_FragColor = vec4(e, 1.0);
  #include <tonemapping_fragment>
  vec3 te = gl_FragColor.rgb;
  gl_FragColor = vec4(w, 1.0);
  #include <tonemapping_fragment>
  vec3 tw = gl_FragColor.rgb;
  vec3 lo = min(tc, min(min(tn, ts), min(te, tw)));
  vec3 hi = max(tc, max(max(tn, ts), max(te, tw)));
  vec3 sharp = clamp(tc + (tc * 4.0 - tn - ts - te - tw) * (uSharpen * 0.2), lo, hi);
  // A soft lens vignette: only the far corners fall off, the centre is untouched.
  vec2 frame = vUv - 0.5;
  float corner = smoothstep(0.18, 0.72, dot(frame, frame) * 1.9);
  sharp *= 1.0 - uVignette * corner;
  gl_FragColor = vec4(sharp, 1.0);
  #include <colorspace_fragment>
  float dither = outputHash(gl_FragCoord.xy) - 0.5;
  gl_FragColor.rgb += vec3(dither / 255.0);
  // Fine animated grain in display space, re-seeded every frame.
  float grain = outputHash(gl_FragCoord.xy + vec2(uTime * 61.7, uTime * 37.3)) - 0.5;
  gl_FragColor.rgb += vec3(grain * uGrain);
}`;

function halton(index, base) {
  let f = 1, r = 0;
  while (index > 0) {
    f /= base;
    r += f * (index % base);
    index = Math.floor(index / base);
  }
  return r;
}

function createSceneTarget(width, height) {
  const target = new THREE.WebGLRenderTarget(width, height, {
    type: THREE.HalfFloatType,
    minFilter: THREE.LinearFilter,
    magFilter: THREE.LinearFilter,
    depthBuffer: true,
    stencilBuffer: false,
    samples: 4,
    generateMipmaps: false
  });
  const depth = new THREE.DepthTexture(width, height);
  depth.minFilter = THREE.NearestFilter;
  depth.magFilter = THREE.NearestFilter;
  target.depthTexture = depth;
  return target;
}

function createHistoryTarget(width, height) {
  return new THREE.WebGLRenderTarget(width, height, {
    type: THREE.HalfFloatType,
    minFilter: THREE.LinearFilter,
    magFilter: THREE.LinearFilter,
    depthBuffer: false,
    stencilBuffer: false,
    generateMipmaps: false
  });
}

export function createPostFX(renderer) {
  if (renderer.capabilities.isWebGL2 === false) return null;
  const halfFloat =
    renderer.extensions.has('EXT_color_buffer_float') ||
    renderer.extensions.has('EXT_color_buffer_half_float');
  if (!halfFloat) return null;

  const quad = new THREE.PlaneGeometry(2, 2);
  const quadScene = new THREE.Scene();
  const quadCamera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const quadMesh = new THREE.Mesh(quad, null);
  quadMesh.frustumCulled = false;
  quadScene.add(quadMesh);

  const accumMaterial = new THREE.ShaderMaterial({
    name: 'WembleyAccumulate',
    uniforms: {
      tColor: { value: null },
      tDepth: { value: null },
      tHistory: { value: null },
      uProjection: { value: new THREE.Matrix4() },
      uInvProjection: { value: new THREE.Matrix4() },
      uCameraWorld: { value: new THREE.Matrix4() },
      uPrevViewProjection: { value: new THREE.Matrix4() },
      uPrevCameraPosition: { value: new THREE.Vector3() },
      uJitter: { value: new THREE.Vector2() },
      uTexel: { value: new THREE.Vector2(1, 1) },
      uFar: { value: 3200 },
      uAORadius: { value: 0.8 },
      uAOStrength: { value: 1.15 },
      uFrame: { value: 0 },
      uHistoryWeight: { value: 0.9 },
      uHasHistory: { value: 0 },
      uFogColor: { value: new THREE.Color(0.8, 0.86, 0.9) },
      uFogDensity: { value: 0 },
      uMistHeight: { value: 5.5 },
      uMistStrength: { value: 1.15 }
    },
    vertexShader: QUAD_VERTEX,
    fragmentShader: ACCUM_FRAGMENT,
    depthTest: false,
    depthWrite: false,
    toneMapped: false
  });

  const outputMaterial = new THREE.ShaderMaterial({
    name: 'WembleyOutput',
    uniforms: {
      tColor: { value: null },
      uResolution: { value: new THREE.Vector2(1, 1) },
      uSharpen: { value: 0.5 },
      uTime: { value: 0 },
      uVignette: { value: 0.16 },
      uGrain: { value: 0.02 },
      toneMappingExposure: { value: 1 }
    },
    vertexShader: QUAD_VERTEX,
    fragmentShader: OUTPUT_FRAGMENT,
    depthTest: false,
    depthWrite: false
  });

  const prevViewProjection = new THREE.Matrix4();
  const currentViewProjection = new THREE.Matrix4();
  const prevCameraPosition = new THREE.Vector3();

  const state = {
    outW: 0, outH: 0, scale: 1, rtW: 0, rtH: 0,
    sceneTarget: null, historyA: null, historyB: null,
    historyRead: null, historyWrite: null,
    hasHistory: false, frame: 0, time: 0
  };

  function disposeTargets() {
    if (state.sceneTarget) state.sceneTarget.dispose();
    if (state.historyA) state.historyA.dispose();
    if (state.historyB) state.historyB.dispose();
    state.sceneTarget = state.historyA = state.historyB = null;
  }

  function rebuildSceneTarget() {
    const w = Math.max(1, Math.round(state.outW * state.scale));
    const h = Math.max(1, Math.round(state.outH * state.scale));
    if (state.sceneTarget && state.rtW === w && state.rtH === h) return;
    if (state.sceneTarget) state.sceneTarget.dispose();
    state.rtW = w;
    state.rtH = h;
    state.sceneTarget = createSceneTarget(w, h);
    state.hasHistory = false;
  }

  function setSize(width, height) {
    const w = Math.max(1, Math.round(width));
    const h = Math.max(1, Math.round(height));
    if (state.outW === w && state.outH === h && state.historyA) {
      rebuildSceneTarget();
      return;
    }
    state.outW = w;
    state.outH = h;
    if (state.historyA) state.historyA.dispose();
    if (state.historyB) state.historyB.dispose();
    state.historyA = createHistoryTarget(w, h);
    state.historyB = createHistoryTarget(w, h);
    state.historyRead = state.historyA;
    state.historyWrite = state.historyB;
    rebuildSceneTarget();
    state.hasHistory = false;
  }

  function setRenderScale(scale) {
    const s = Math.max(0.4, Math.min(1, scale));
    if (Math.abs(s - state.scale) < 0.001) return;
    state.scale = s;
    if (state.outW > 0) rebuildSceneTarget();
  }

  function reset() {
    state.hasHistory = false;
    state.frame = 0;
  }

  function render(scene, camera, dt) {
    if (!state.sceneTarget || state.outW < 1) return;
    const u = accumMaterial.uniforms;
    const out = outputMaterial.uniforms;

    // Sub-pixel jitter for the temporal resolve. The base projection is
    // rebuilt from the camera's own fov/aspect/near/far each frame.
    camera.updateProjectionMatrix();
    const jx = halton(state.frame + 1, 2) - 0.5;
    const jy = halton(state.frame + 1, 3) - 0.5;
    const ox = -2 * jx / state.rtW;
    const oy = -2 * jy / state.rtH;
    const proj = camera.projectionMatrix;
    proj.elements[8] += ox;
    proj.elements[9] += oy;

    renderer.setRenderTarget(state.sceneTarget);
    renderer.render(scene, camera);

    proj.elements[8] -= ox;
    proj.elements[9] -= oy;

    currentViewProjection.multiplyMatrices(proj, camera.matrixWorldInverse);

    u.tColor.value = state.sceneTarget.texture;
    u.tDepth.value = state.sceneTarget.depthTexture;
    u.tHistory.value = state.historyRead.texture;
    u.uProjection.value.copy(proj);
    u.uInvProjection.value.copy(camera.projectionMatrixInverse);
    u.uCameraWorld.value.copy(camera.matrixWorld);
    u.uPrevViewProjection.value.copy(prevViewProjection);
    u.uPrevCameraPosition.value.copy(prevCameraPosition);
    u.uJitter.value.set(ox, oy);
    u.uTexel.value.set(1 / state.rtW, 1 / state.rtH);
    u.uFrame.value = state.frame % 16;
    // Metre-scale rooms already carry baked contact falloff. A shorter,
    // weaker kernel keeps fine weave and cabinet grain clear of AO speckle.
    const interior = scene.userData.closeInterior;
    u.uAORadius.value = interior ? .36 : .8;
    u.uAOStrength.value = interior ? .42 : 1.15;
    u.uFar.value = camera.far;
    u.uHasHistory.value = state.hasHistory ? 1 : 0;

    const fog = scene.fog;
    if (fog && fog.isFogExp2) {
      u.uFogDensity.value = fog.density;
      u.uFogColor.value.copy(fog.color);
    } else {
      u.uFogDensity.value = 0;
    }

    quadMesh.material = accumMaterial;
    renderer.setRenderTarget(state.historyWrite);
    renderer.render(quadScene, quadCamera);

    out.tColor.value = state.historyWrite.texture;
    out.uResolution.value.set(state.outW, state.outH);
    out.uSharpen.value = interior ? .18 + (1 - state.scale) * .32 : .45 + (1 - state.scale) * .55;
    out.uTime.value = state.time;
    out.uVignette.value = interior ? .08 : .16;
    out.uGrain.value = interior ? .012 : .02;
    out.toneMappingExposure.value = renderer.toneMappingExposure;

    quadMesh.material = outputMaterial;
    renderer.setRenderTarget(null);
    renderer.render(quadScene, quadCamera);

    const swap = state.historyRead;
    state.historyRead = state.historyWrite;
    state.historyWrite = swap;
    prevViewProjection.copy(currentViewProjection);
    prevCameraPosition.setFromMatrixPosition(camera.matrixWorld);
    state.hasHistory = true;
    state.frame++;
    state.time += dt;
  }

  const pipeline = {
    setSize,
    setRenderScale,
    reset,
    render,
    dispose() {
      disposeTargets();
      quad.dispose();
      accumMaterial.dispose();
      outputMaterial.dispose();
    }
  };

  return pipeline;
}
