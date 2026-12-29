// WebGL2: shaded scene → aerial transport → reactive temporal resolve → film.
import * as THREE from 'three';
import { createMotionVectors } from './motionVectors.js';
import { createCityLighting } from './cityLighting.js';
import { createAtmosphere } from './atmosphere.js';
import { createFinish } from './finish.js';

// Preserve the previous 0.9 history weight at 60 Hz, then make it time-based.
const HISTORY_TAU = -1 / 60 / Math.log(0.9);

const QUAD_VERTEX = /* glsl */`
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = vec4(position.xy, 0.0, 1.0);
}`;

const ACCUM_FRAGMENT = /* glsl */`
uniform sampler2D tColor;
uniform sampler2D tDepth;
uniform sampler2D tMotion;
uniform sampler2D tHistory;
uniform mat4 uInvProjection;
uniform mat4 uCameraWorld;
uniform mat4 uPrevViewProjection;
uniform vec3 uPrevCameraPosition;
uniform vec2 uJitter;
uniform vec2 uTexel;
uniform float uFar;
uniform float uHistoryWeight;
uniform float uHasHistory;
varying vec2 vUv;

vec3 viewPosition(vec2 uv, float depth) {
  vec2 ndc = uv * 2.0 - 1.0 + uJitter;
  vec4 ray = uInvProjection * vec4(ndc, depth * 2.0 - 1.0, 1.0);
  return ray.xyz / ray.w;
}

void main() {
  vec2 uv = vUv;
  vec2 jitterUv = clamp(uv - uJitter * 0.5, vec2(0.0), vec2(1.0));
  float depth = texture2D(tDepth, jitterUv).x;
  vec3 p0 = viewPosition(jitterUv, depth);
  float viewDist = length(p0);
  bool sky = depth >= 0.999999;

  vec3 color = texture2D(tColor, jitterUv).rgb;
  vec3 world = (uCameraWorld * vec4(p0, 1.0)).xyz;

  vec3 result = color;
  if (uHasHistory > 0.5 && !sky) {
    vec4 prevClip = uPrevViewProjection * vec4(world, 1.0);
    if (prevClip.w > 0.0001) {
      vec4 motionSample = texture2D(tMotion, jitterUv);
      vec2 prevUv = motionSample.a > .5 ? uv + motionSample.rg : prevClip.xy / prevClip.w * .5 + .5;
      if (prevUv.x > 0.002 && prevUv.x < 0.998 && prevUv.y > 0.002 && prevUv.y < 0.998) {
        vec4 history = texture2D(tHistory, prevUv);
        float prevStored = history.a * uFar;
        float prevDist = motionSample.a > .5 ? motionSample.b * uFar : length(world - uPrevCameraPosition);
        float delta = abs(prevStored - prevDist) / max(prevDist, 0.25);
        float valid = 1.0 - smoothstep(.004 + .018/max(prevDist,.25), .022 + .05/max(prevDist,.25), delta);
        float motion = distance(prevUv, uv);
        float weight = uHistoryWeight * valid * (1.0 - smoothstep(0.012, 0.055, motion));
        if (weight > 0.002) {
          vec3 raw1 = texture2D(tColor, clamp(jitterUv + vec2(uTexel.x, 0.0), vec2(0.0), vec2(1.0))).rgb;
          vec3 raw2 = texture2D(tColor, clamp(jitterUv - vec2(uTexel.x, 0.0), vec2(0.0), vec2(1.0))).rgb;
          vec3 raw3 = texture2D(tColor, clamp(jitterUv + vec2(0.0, uTexel.y), vec2(0.0), vec2(1.0))).rgb;
          vec3 raw4 = texture2D(tColor, clamp(jitterUv - vec2(0.0, uTexel.y), vec2(0.0), vec2(1.0))).rgb;
          vec3 lo = min(color, min(min(raw1, raw2), min(raw3, raw4)));
          vec3 hi = max(color, max(max(raw1, raw2), max(raw3, raw4)));
          // Reactive rejection for changing reflections, deformation and transparency.
          vec3 diff=abs(color-history.rgb)/(max(color,history.rgb)+.15);
          weight*=1.-.94*smoothstep(.22,.74,max(diff.r,max(diff.g,diff.b)));
          // Reject changes on thin moving silhouettes even inside a broad
          // min/max envelope. Keep the centre inside the variance clip.
          vec3 mean = (color + raw1 + raw2 + raw3 + raw4) * .2;
          vec3 moment = (color*color + raw1*raw1 + raw2*raw2 + raw3*raw3 + raw4*raw4) * .2;
          vec3 radius = 1.25 * sqrt(max(moment-mean*mean,vec3(0.))) + .003;
          vec3 clipped = clamp(history.rgb,max(lo,min(color,mean-radius)),min(hi,max(color,mean+radius)));
          vec3 contrast = (hi-lo)/(hi+.08);
          float edge = max(contrast.r,max(contrast.g,contrast.b));
          weight *= 1.-.72*edge*smoothstep(.055,.33,max(diff.r,max(diff.g,diff.b)));
          result = mix(color, clipped, weight);
        }
      }
    }
  }

  gl_FragColor = vec4(max(result, vec3(0.0)), clamp(viewDist / uFar, 0.0, 1.0));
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

function createSceneTarget(width, height, samples) {
  const target = new THREE.WebGLRenderTarget(width, height, {
    type: THREE.HalfFloatType,
    minFilter: THREE.LinearFilter,
    magFilter: THREE.LinearFilter,
    depthBuffer: true,
    stencilBuffer: false,
    samples: samples,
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

  const lighting = createCityLighting(renderer);
  const atmosphere = createAtmosphere(renderer);
  const motion = createMotionVectors(renderer);
  let profile;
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
      tMotion: { value: null },
      tHistory: { value: null },
      uInvProjection: { value: new THREE.Matrix4() },
      uCameraWorld: { value: new THREE.Matrix4() },
      uPrevViewProjection: { value: new THREE.Matrix4() },
      uPrevCameraPosition: { value: new THREE.Vector3() },
      uJitter: { value: new THREE.Vector2() },
      uTexel: { value: new THREE.Vector2(1, 1) },
      uFar: { value: 3200 },
      uHistoryWeight: { value: 0.9 },
      uHasHistory: { value: 0 }
    },
    vertexShader: QUAD_VERTEX,
    fragmentShader: ACCUM_FRAGMENT,
    depthTest: false,
    depthWrite: false,
    toneMapped: false
  });

  const finish = createFinish(renderer,quadScene,quadCamera,quadMesh);
  const prevViewProjection = new THREE.Matrix4();
  const currentViewProjection = new THREE.Matrix4();
  const prevCameraPosition = new THREE.Vector3();

  const state = {
    outW: 0, outH: 0, scale: 1, rtW: 0, rtH: 0,
    sceneTarget: null, historyA: null, historyB: null,
    historyRead: null, historyWrite: null,
    hasHistory: false, frame: 0, bloom:2, samples:4,guard:1.15,
    canvasWidth:0,canvasHeight:0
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
    if (state.sceneTarget && state.rtW === w && state.rtH === h && state.sceneTarget.samples===state.samples) return;
    if (state.sceneTarget) state.sceneTarget.dispose();
    state.rtW = w;
    state.rtH = h;
    state.sceneTarget = createSceneTarget(w, h,state.samples);
    state.hasHistory = false;
  }

  function setQuality(next){
    profile=next;
    state.bloom=profile.bloom;
    state.samples=profile.mobile||profile.preference==='performance'||profile.level>=2?0:4;
    state.guard=profile.bloom===2?1.15:1;
    if(state.canvasWidth)setSize(state.canvasWidth,state.canvasHeight);
  }
  function setSize(width, height) {
    state.canvasWidth=width;state.canvasHeight=height;
    width*=state.guard;height*=state.guard;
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
    const frameDt = Number.isFinite(dt) && dt > 0 ? dt : 1 / 60;
    u.uHistoryWeight.value = Math.exp(-frameDt / HISTORY_TAU);

    // Sub-pixel jitter for the temporal resolve. The base projection is
    // rebuilt from the camera's own fov/aspect/near/far each frame.
    camera.updateProjectionMatrix();
    const jx = halton(state.frame + 1, 2) - 0.5;
    const jy = halton(state.frame + 1, 3) - 0.5;
    const ox = -2 * jx / state.rtW;
    const oy = -2 * jy / state.rtH;
    const proj = camera.projectionMatrix;
    proj.elements[0]/=state.guard;proj.elements[5]/=state.guard;
    u.uInvProjection.value.copy(proj).invert();
    proj.elements[8] += ox;
    proj.elements[9] += oy;

    camera.projectionMatrixInverse.copy(proj).invert();
    camera.updateMatrixWorld();
    u.uJitter.value.set(ox, oy);
    renderer.setRenderTarget(state.sceneTarget);
    lighting.begin(scene,camera,profile);
    atmosphere.begin(scene,camera,profile);
    try {
      renderer.render(scene, camera);
    } catch (error) {
      lighting.end();
      throw error;
    } finally {
      atmosphere.end(scene);
    }
    u.tMotion.value = motion.render(scene,camera,state.sceneTarget,prevViewProjection,
      prevCameraPosition,u.uJitter.value,state.hasHistory);
    const lit = lighting.resolve(scene,camera,state.sceneTarget,profile);
    u.tColor.value = atmosphere.resolve(scene,camera,state.sceneTarget,lit,profile,frameDt);

    proj.elements[8] -= ox;
    proj.elements[9] -= oy;

    currentViewProjection.multiplyMatrices(proj, camera.matrixWorldInverse);

    u.tDepth.value = state.sceneTarget.depthTexture;
    u.tHistory.value = state.historyRead.texture;
    camera.updateProjectionMatrix();
    u.uCameraWorld.value.copy(camera.matrixWorld);
    u.uPrevViewProjection.value.copy(prevViewProjection);
    u.uPrevCameraPosition.value.copy(prevCameraPosition);
    u.uTexel.value.set(1 / state.rtW, 1 / state.rtH);
    u.uFar.value = camera.far;
    u.uHasHistory.value = state.hasHistory ? 1 : 0;

    quadMesh.material = accumMaterial;
    renderer.setRenderTarget(state.historyWrite);
    renderer.render(quadScene, quadCamera);

    finish.render(scene,state,frameDt);

    const swap = state.historyRead;
    state.historyRead = state.historyWrite;
    state.historyWrite = swap;
    prevViewProjection.copy(currentViewProjection);
    prevCameraPosition.setFromMatrixPosition(camera.matrixWorld);
    state.hasHistory = true;
    state.frame++;
  }

  const pipeline = {
    finish,views:finish.views,setQuality,
    // Inspect the resolved frame without advancing jitter or history.
    inspectOutput(read) {
      if (!state.hasHistory) throw Error('Render before inspecting output');
      return read(quadScene,quadCamera,quadMesh,finish.linearOutput);
    },
    refreshContacts() { lighting.refresh(); },
    setView(name){
      finish.setView(name);
      lighting.materialView(name);
      reset();
    },
    get diagnostics(){return {width:state.rtW,height:state.rtH,scale:state.scale,
      samples:state.samples,guard:state.guard,bloom:state.bloom,frames:state.frame,
      city:lighting.diagnostics};},
    setSize,
    setRenderScale,
    reset,
    render,
    dispose() {
      disposeTargets();
      lighting.dispose();
      atmosphere.dispose();
      motion.dispose();
      finish.dispose();
      quad.dispose();
      accumMaterial.dispose();
    }
  };

  return pipeline;
}
