// Temporal super-sampling and screen-space ambient occlusion.
//
// A deliberately small, self-contained pipeline built on the vendored Three.js:
//   1. the world renders into a linear half-float target at an adaptive
//      internal resolution with projection jitter and indirect contact shading;
//   2. a full-resolution accumulation pass reprojects the previous frame
//      (with a disocclusion depth test); scene.fog remains the atmosphere owner;
//   3. an output pass sharpens, applies the renderer's AgX tone map and sRGB
//      transfer, and dithers to the canvas.
// HDR highlights are isolated at quarter resolution before output.

import * as THREE from 'three';

import { createContactLight } from './contactLight.js';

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
      vec2 prevUv = prevClip.xy / prevClip.w * 0.5 + 0.5;
      if (prevUv.x > 0.002 && prevUv.x < 0.998 && prevUv.y > 0.002 && prevUv.y < 0.998) {
        vec4 history = texture2D(tHistory, prevUv);
        float prevStored = history.a * uFar;
        float prevDist = length(world - uPrevCameraPosition);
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
          // Reduce trails on animated meshes which have no velocity attachment.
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

// Tone mapping and output transfer are injected by the renderer's shader
// prefix for a non-raw ShaderMaterial; the chunks below apply both in the
// same order the rest of the game's materials used before this pipeline.
const HIGHLIGHTS = /* glsl */`
uniform sampler2D tColor;
uniform vec2 stepUV;
uniform bool extractLight;
varying vec2 vUv;
vec3 highlight(vec2 offset) {
  vec3 c=texture2D(tColor,vUv+offset*stepUV).rgb;
  float peak=max(c.r,max(c.g,c.b));
  return extractLight ? min(c,vec3(12.))*smoothstep(1.6,3.8,peak) : c;
}
void main() {
  vec3 c=highlight(vec2(0.))*4.;
  c+=highlight(vec2(-1.,1.))+highlight(vec2(1.,1.));
  c+=highlight(vec2(-1.,-1.))+highlight(vec2(1.,-1.));
  gl_FragColor=vec4(c*.125,1.);
}`;

const LINEAR_OUTPUT = /* glsl */`
uniform sampler2D tColor,tBloom,tWide,tHistory,tRaw;
uniform vec2 uResolution;
uniform vec3 uGrade;
uniform float uSharpen,uGuard,uGlow;
uniform int uView;
varying vec2 vUv;
void main(){
  vec2 uv=(vUv-.5)/uGuard+.5;
  vec2 d=1./uResolution;
  vec3 c=texture2D(tColor,uv).rgb;
  vec3 n=texture2D(tColor,uv+vec2(0.,d.y)).rgb;
  vec3 s=texture2D(tColor,uv-vec2(0.,d.y)).rgb;
  vec3 e=texture2D(tColor,uv+vec2(d.x,0.)).rgb;
  vec3 w=texture2D(tColor,uv-vec2(d.x,0.)).rgb;
  vec3 lo=min(c,min(min(n,s),min(e,w)));
  vec3 hi=max(c,max(max(n,s),max(e,w)));
  c=clamp(c+(4.*c-n-s-e-w)*uSharpen*.17,lo,hi);
  vec3 glow=vec3(0.);
  if(uGlow>0.){
    vec2 h=2.8*d;
    glow=texture2D(tBloom,uv+vec2(h.x,0.)).rgb+texture2D(tBloom,uv-vec2(h.x,0.)).rgb;
    glow+=texture2D(tBloom,uv+vec2(0.,h.y)).rgb+texture2D(tBloom,uv-vec2(0.,h.y)).rgb;
    glow=(glow*.16+texture2D(tWide,uv).rgb*.36)*uGlow;
  }
  c+=glow;
  if(uView==1)c=texture2D(tRaw,uv).rgb;
  if(uView==2)c=texture2D(tHistory,uv).rgb;
  if(uView==3)c=glow;
  if(uView==4)c=c/(1.+c); // compressed linear signal for the diagnostic
  gl_FragColor=vec4(max(c,vec3(0.)),1.);
`;
const OUTPUT_FRAGMENT = LINEAR_OUTPUT + /* glsl */`
  if(uView!=4 && uView!=5){
    #include <tonemapping_fragment>
  }
  vec3 sharp=gl_FragColor.rgb;
  if(uView==0){
    // Colour separation fades at both ends of the display range.
    sharp+=sharp*(1.-sharp)*uGrade;
    sharp*=1.-.065*smoothstep(.12,.55,dot(vUv-.5,vUv-.5));
  }
  // Restore muted midtone chroma after AgX, preserving luma and gamut.
  float y = dot(sharp, vec3(.2126,.7152,.0722));
  vec3 chroma = sharp - y;
  float peak = max(sharp.r,max(sharp.g,sharp.b));
  float floorC = min(sharp.r,min(sharp.g,sharp.b));
  float room = min((1.-peak)/max(.001,peak-y),floorC/max(.001,y-floorC));
  float gain = float(uView==0)*.105*smoothstep(.02,.17,y)*(1.-smoothstep(.52,.9,y));
  gl_FragColor = vec4(sharp + chroma*clamp(room,0.,gain), 1.0);
  #include <colorspace_fragment>
  float dither = fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - 0.5;
  gl_FragColor.rgb += vec3(dither / 255.0);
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

  const contacts = createContactLight(THREE);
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

  const highlightMaterial=new THREE.ShaderMaterial({
    uniforms:{tColor:{value:null},stepUV:{value:new THREE.Vector2()},extractLight:{value:true}},
    vertexShader:QUAD_VERTEX,fragmentShader:HIGHLIGHTS,depthTest:false,depthWrite:false,toneMapped:false
  });
  const views=['final','lighting','history','bloom','linear','materials','pregrade'];
  const outputMaterial = new THREE.ShaderMaterial({
    name: 'WembleyOutput',
    uniforms: {
      tColor: { value: null },
      uResolution: { value: new THREE.Vector2(1, 1) },
      uSharpen: { value: 0.5 },
      tBloom:{value:null},tWide:{value:null},tHistory:{value:null},tRaw:{value:null},
      uGlow:{value:0},uGrade:{value:new THREE.Vector3()},uGuard:{value:1},uView:{value:0},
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
    hasHistory: false, frame: 0, bloom:2, samples:4,guard:1.15,
    canvasWidth:0,canvasHeight:0, highlights:null,wide:null
  };

  function disposeGlow(){
    state.highlights?.dispose();state.wide?.dispose();
    state.highlights=state.wide=null;
  }
  function disposeTargets() {
    disposeGlow();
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

  function setQuality(profile){
    const changed=state.bloom!==profile.bloom;
    state.bloom=profile.bloom;
    state.samples=profile.mobile||profile.preference==='performance'||profile.level>=2?0:4;
    state.guard=profile.bloom===2?1.15:1;
    if(changed)disposeGlow();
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
    disposeGlow();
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

    renderer.setRenderTarget(state.sceneTarget);
    contacts.begin(scene, state.hasHistory ? state.historyRead.texture : null,
      prevViewProjection, prevCameraPosition, camera);
    try { renderer.render(scene, camera); } finally { contacts.end(); }

    proj.elements[8] -= ox;
    proj.elements[9] -= oy;

    currentViewProjection.multiplyMatrices(proj, camera.matrixWorldInverse);

    u.tColor.value = state.sceneTarget.texture;
    u.tDepth.value = state.sceneTarget.depthTexture;
    u.tHistory.value = state.historyRead.texture;
    camera.updateProjectionMatrix();
    u.uCameraWorld.value.copy(camera.matrixWorld);
    u.uPrevViewProjection.value.copy(prevViewProjection);
    u.uPrevCameraPosition.value.copy(prevCameraPosition);
    u.uJitter.value.set(ox, oy);
    u.uTexel.value.set(1 / state.rtW, 1 / state.rtH);
    const interior = scene.userData.closeInterior;
    u.uFar.value = camera.far;
    u.uHasHistory.value = state.hasHistory ? 1 : 0;

    quadMesh.material = accumMaterial;
    renderer.setRenderTarget(state.historyWrite);
    renderer.render(quadScene, quadCamera);

    const env=scene.userData.environment;
    const dest=env?.destination||'';
    const tube=env?.zone==='train'||env?.zone==='platform';
    const ambika=dest==='ambika';
    const campus=dest.startsWith('westminster');
    const hotel=dest.startsWith('novotel')||dest==='troubadour'||dest==='greenwich';
    const retail=dest.startsWith('outlet-')||['boxpark','market','butlers','sainsburys','station'].includes(dest);
    const stadium=env?.zone==='pitch';
    const grade=tube?[-.044,.020,.064]
      :ambika?[.030,.006,-.020]
      :campus?[.024,.014,.006]
      :hotel?[.072,.014,-.058]
      :retail?[.026,.012,-.016]
      :interior?[.058,.010,-.046]
      :stadium?(env?.evening?[-.022,.014,.068]:[.018,.016,-.008])
      :env?.evening?[-.037,.002,.089]:[.016,.008,-.014];
    out.uGrade.value.set(...grade);
    out.uGuard.value=state.guard;
    out.tRaw.value=state.sceneTarget.texture;
    out.tHistory.value=state.historyRead.texture;
    out.uGlow.value=state.bloom?(env?.evening?.135:.065):0;
    if(state.bloom){
      const w=Math.ceil(state.outW/4),h=Math.ceil(state.outH/4);
      const light=highlightMaterial.uniforms;
      state.highlights??=createHistoryTarget(w,h);
      quadMesh.material=highlightMaterial;
      light.tColor.value=state.historyWrite.texture;
      light.stepUV.value.set(.31/w,.31/h);
      light.extractLight.value=true;
      renderer.setRenderTarget(state.highlights);
      renderer.render(quadScene,quadCamera);
      if(state.bloom===2){
        state.wide??=createHistoryTarget(Math.ceil(w/3),Math.ceil(h/3));
        light.tColor.value=state.highlights.texture;
        light.stepUV.value.set(1.25/w,1.25/h);
        light.extractLight.value=false;
        renderer.setRenderTarget(state.wide);
        renderer.render(quadScene,quadCamera);
      }
    }
    out.tBloom.value=state.highlights?.texture??null;
    out.tWide.value=state.wide?.texture??out.tBloom.value;
    out.tColor.value = state.historyWrite.texture;
    out.uResolution.value.set(state.outW, state.outH);
    out.uSharpen.value = interior ? .18 + (1 - state.scale) * .32 : .45 + (1 - state.scale) * .55;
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
  }

  const pipeline = {
    views,setQuality,
    // Inspect the resolved frame without advancing jitter or history.
    inspectOutput(read) {
      if (!state.hasHistory) throw Error('Render before inspecting output');
      return read(quadScene,quadCamera,quadMesh,LINEAR_OUTPUT);
    },
    refreshContacts() { contacts.refresh(); },
    setView(name){
      outputMaterial.uniforms.uView.value=Math.max(0,views.indexOf(name));
      contacts.materialView(name==='materials');
      reset();
    },
    get diagnostics(){return {width:state.rtW,height:state.rtH,scale:state.scale,
      samples:state.samples,guard:state.guard,bloom:state.bloom,frames:state.frame};},
    setSize,
    setRenderScale,
    reset,
    render,
    dispose() {
      disposeTargets();
      contacts.dispose();
      quad.dispose();
      accumMaterial.dispose();
      outputMaterial.dispose();
      highlightMaterial.dispose();
    }
  };

  return pipeline;
}
