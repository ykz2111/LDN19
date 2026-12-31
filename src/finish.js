// The WebGL lens consumes resolved, scene-linear HDR. Only the presentation
// quad sees AgX and sRGB; neither glare nor adaptation feeds back into TAA.
import * as THREE from 'three';

const VIEWS = ['final', 'lighting', 'history', 'bloom', 'linear', 'materials', 'pregrade', 'meter', 'weights', 'clipping', 'city-ao', 'city-bent', 'city-gi', 'city-cascade'];
const VERTEX = /* glsl */`
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = vec4(position.xy, 0., 1.);
}`;

// Four bilinear taps cover a 4x4 source footprint. Extract before averaging
// so a small practical doesn't disappear into its surroundings. Limit extreme
// emitters by a scalar, not a per-channel clamp that turns coloured lamps white.
const HIGHLIGHTS = /* glsl */`
uniform sampler2D tColor;
uniform vec2 uStep;
uniform float uThreshold;
varying vec2 vUv;
vec3 tap(vec2 offset) {
  vec3 c = texture2D(tColor, vUv + offset).rgb;
  if (uThreshold == 0.) return c;
  float peak = max(c.r, max(c.g, c.b));
  return c * (smoothstep(uThreshold, uThreshold * 2., peak) * (20. / max(20., peak)));
}
void main() {
  vec3 sum = tap(uStep) + tap(-uStep) + tap(vec2(uStep.x, -uStep.y)) + tap(vec2(-uStep.x, uStep.y));
  if (uThreshold > 0.) {
    // Taper at the *outer* overscan edge, not the visible frame boundary.
    vec2 edge = min(vUv, 1. - vUv);
    sum *= smoothstep(0., .018, min(edge.x, edge.y));
  } else {
    sum = sum * .5 + tap(vec2(0.)) * 2.;
  }
  gl_FragColor = vec4(sum * .25, 1.);
}`;

const LENS = /* glsl */`
uniform sampler2D tColor, tNear, tMid, tFar, tVeil;
uniform float uGlow, uGuard;
uniform vec2 uRadius;
uniform bool uWide;
varying vec2 vUv;
const vec3 REC709 = vec3(.2126, .7152, .0722);
vec3 glare(vec2 uv) {
  if (uGlow == 0.) return vec3(0.);
  vec2 dx = vec2(uRadius.x, 0.), dy = vec2(0., uRadius.y);
  vec3 tight = (texture2D(tNear, uv + dx).rgb + texture2D(tNear, uv - dx).rgb
              + texture2D(tNear, uv + dy).rgb + texture2D(tNear, uv - dy).rgb) * .25;
  vec3 halo = texture2D(tMid, uv).rgb;
  if (uWide) {
    vec2 sx = vec2(uRadius.x * 7.5, 0.);
    vec3 streak = (texture2D(tMid, uv + sx).rgb + texture2D(tMid, uv - sx).rgb) * .5;
    halo = .48 * halo + .29 * texture2D(tFar, uv).rgb + .15 * texture2D(tVeil, uv).rgb + .14 * streak * vec3(1.05, .95, .86);
  }
  return mix(tight, halo, .53) * uGlow;
}`;

// Sample the visible crop, not the HUD or guard band. Encode stops in R so
// the shadows retain precision even with portable asynchronous RGBA8 reads.
const METER = LENS + /* glsl */`
void main() {
  vec2 uv = (vUv - .5) / uGuard + .5;
  float y = dot(texture2D(tColor, uv).rgb + glare(uv), REC709);
  float stops = log2(max(y, 1. / 1024.));
  float centre = 1. - .8 * smoothstep(.015, .42, dot(vUv - .5, vUv - .5));
  float weight = centre * mix(.12, 1., smoothstep(-10., -6., stops))
                        * mix(1., .2, smoothstep(0., 3., stops));
  gl_FragColor = vec4((stops + 10.) / 15., weight, 0., 1.);
}`;

// The inspection tool reuses this prefix and can append AgX itself when
// rendering to a half-float target (where Three disables tone mapping).
const LINEAR_OUTPUT = LENS + /* glsl */`
uniform sampler2D tRaw, tHistory, tMeter;
uniform highp sampler3D tFilm;
uniform vec2 uTexel;
uniform vec3 uBalance;
uniform float uSharpen, uGrade, uContrast;
uniform int uView;
void main() {
  vec2 uv = (vUv - .5) / uGuard + .5;
  vec2 dx = vec2(uTexel.x, 0.), dy = vec2(0., uTexel.y);
  vec3 c = texture2D(tColor, uv).rgb;
  vec3 n = texture2D(tColor, uv + dy).rgb;
  vec3 s = texture2D(tColor, uv - dy).rgb;
  vec3 e = texture2D(tColor, uv + dx).rgb;
  vec3 w = texture2D(tColor, uv - dx).rgb;
  vec3 lo = min(c, min(min(n, s), min(e, w)));
  vec3 hi = max(c, max(max(n, s), max(e, w)));
  c = clamp(c + (4. * c - n - s - e - w) * uSharpen * .17, lo, hi);
  vec3 glow = glare(uv);
  c += glow;
  // Contrast pivots about middle grey in scene light, never after AgX.
  c *= pow(max(dot(c, REC709), .001) / .18, uContrast - 1.);
  if (uView == 1) c = texture2D(tRaw, uv).rgb;
  if (uView == 2) c = texture2D(tHistory, uv).rgb;
  if (uView == 3) c = glow;
  if (uView == 4) c = c / (1. + c);
  if (uView == 5) c = texture2D(tColor, uv).rgb;
  if (uView == 7) c = vec3(texture2D(tMeter, vUv).r);
  if (uView == 8) c = vec3(texture2D(tMeter, vUv).g);
  if (uView >= 10) c = texture2D(tColor, uv).rgb;
  gl_FragColor = vec4(max(c, vec3(0.)), 1.);
`;
const OUTPUT = LINEAR_OUTPUT + /* glsl */`
  if (uView != 4 && uView != 5 && uView != 7 && uView != 8 && uView < 10) {
    #include <tonemapping_fragment>
  }
  if (uView == 0 || uView == 9) {
    vec3 display = gl_FragColor.rgb;
    vec3 balanced = display + display * (1. - display) * uBalance;
    float lumaD = dot(balanced, REC709);
    // Gentle cinema curve: warm sunlit highlights, cool slate shadow shadows without sepia wash.
    vec3 splitTone = balanced * mix(vec3(.965, .992, 1.035), vec3(1.030, 1.0, .945), smoothstep(.10, .70, lumaD));
    vec3 film = texture(tFilm, (clamp(splitTone, 0., 1.) * 31. + .5) / 32.).rgb;
    film = mix(film, film * film * (3. - 2. * film), .14);
    film *= 1. - .065 * smoothstep(.12, .55, dot(vUv - .5, vUv - .5));
    gl_FragColor.rgb = mix(display, film, uGrade);
  }
  #include <colorspace_fragment>
  if (uView == 9 && max(gl_FragColor.r, max(gl_FragColor.g, gl_FragColor.b)) >= .98) {
    gl_FragColor.rgb = vec3(1., 0., .45);
  }
  float noise = fract(52.982 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715))));
  gl_FragColor.rgb += vec3((noise - .5) / 255.);
}`;

// Display-linear film stock. Lift muted colour more than already vivid hues;
// scale the chroma vector about the neutral axis only as far as gamut allows.
function filmStock() {
  const size = 32;
  const data = new Uint16Array(size ** 3 * 4);
  const half = THREE.DataUtils.toHalfFloat;
  const smooth = THREE.MathUtils.smoothstep;
  let i = 0;
  for (let b = 0; b < size; b++) for (let g = 0; g < size; g++) for (let r = 0; r < size; r++) {
    const y = (.2126 * r + .7152 * g + .0722 * b) / 31;
    const hi = Math.max(r, g, b) / 31, lo = Math.min(r, g, b) / 31;
    const vibrance = .16 * smooth(y, .01, .16) * (1 - smooth(y, .52, .9)) * (1 - smooth(hi - lo, .23, .82));
    const gain = Math.min(vibrance, (1 - hi) / Math.max(.001, hi - y), lo / Math.max(.001, y - lo));
    data[i++] = half(r / 31 + (r / 31 - y) * gain);
    data[i++] = half(g / 31 + (g / 31 - y) * gain);
    data[i++] = half(b / 31 + (b / 31 - y) * gain);
    data[i++] = half(1);
  }
  const lut = new THREE.Data3DTexture(data, size, size, size);
  lut.type = THREE.HalfFloatType;
  lut.minFilter = lut.magFilter = THREE.LinearFilter;
  lut.needsUpdate = true;
  return lut;
}

const RETAIL = new Set(['boxpark', 'market', 'butlers', 'sainsburys', 'station']);
function whiteBalance(out, env, interior) {
  const dest = env?.destination || '';
  if (env?.zone === 'train' || env?.zone === 'platform') return out.set(-.044, .020, .064);
  if (dest === 'ambika') return out.set(.030, .006, -.020);
  if (dest.startsWith('westminster')) return out.set(.024, .014, .006);
  if (dest.startsWith('novotel') || dest === 'troubadour' || dest === 'greenwich') return out.set(.072, .014, -.058);
  if (dest.startsWith('outlet-') || RETAIL.has(dest)) return out.set(.026, .012, -.016);
  if (interior) return out.set(.058, .010, -.046);
  if (env?.zone === 'pitch') return env.evening ? out.set(-.022, .014, .068) : out.set(.018, .016, -.008);
  return env?.evening ? out.set(-.037, .002, .089) : out.set(.016, .008, -.014);
}

function pass(name, uniforms, fragmentShader, toneMapped = false) {
  return new THREE.ShaderMaterial({name, uniforms, vertexShader: VERTEX, fragmentShader,
    depthTest: false, depthWrite: false, toneMapped});
}

// Both backends supply a 64x36 RGBA8 meter (R: -10..+5 stops, G: weight).
// The world owns the day/night anchor. Trim it in stops, bounded so a dark
// street stays dark. The iris contracts faster than it opens.
export function createGrade(renderer, readMeter) {
  const settings = {adaptation: .24, compensation: 0, contrast: 1.025, grade: .85};
  const d = {luminance: null, targetEV: 0, eyeEV: 0, exposure: 1, pending: false};
  const balance = new THREE.Vector3();
  const lut = filmStock();
  let untilMeter = 0;

  async function measure() {
    d.pending = true;
    try {
      const pixels = await readMeter();
      let sum = 0, weight = 0;
      for (let i = 0; i < pixels.length; i += 4) {
        sum += pixels[i] * pixels[i + 1];
        weight += pixels[i + 1];
      }
      if (weight) d.luminance = 2 ** (sum / weight * (15 / 255) - 10);
    } finally {
      d.pending = false;
    }
  }

  function update(scene, dt, view = 0) {
    const {environment, closeInterior} = scene.userData;
    whiteBalance(balance, environment, closeInterior);
    if (view === 5) return; // Albedo is not a light measurement.
    untilMeter -= dt;
    if ((settings.adaptation || view === 7 || view === 8) && !d.pending && untilMeter <= 0) {
      void measure();
      // Each meter readback stalls the pipeline until the GPU answers. Eye
      // adaptation is slow (tau 0.26-1.05 s), so four reads a second are enough.
      untilMeter = .3;
    }
    if (settings.adaptation && d.luminance) {
      const grey = d.luminance * renderer.toneMappingExposure;
      d.targetEV = THREE.MathUtils.clamp(Math.log2(.18 / grey) * settings.adaptation, -.5, .55);
      const tau = d.targetEV < d.eyeEV ? .26 : 1.05;
      d.eyeEV += (d.targetEV - d.eyeEV) * -Math.expm1(-dt / tau);
    } else {
      d.eyeEV = d.targetEV = 0;
    }
    d.exposure = renderer.toneMappingExposure * 2 ** (settings.compensation + d.eyeEV);
  }

  return {settings, diagnostics: d, balance, lut, update, refresh() { untilMeter = 0; }};
}

export function createFinish(renderer, quadScene, quadCamera, quadMesh) {
  const grade = createGrade(renderer, readMeter);
  const {settings, diagnostics} = grade;
  settings.bloom = 1;
  settings.threshold = 1.7;
  const levels = [];
  const meter = new THREE.WebGLRenderTarget(64, 36, {depthBuffer: false,
    minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter});
  const pixels = new Uint8Array(meter.width * meter.height * 4);
  const highlights = pass('Veiling glare', {
    tColor: {value: null}, uStep: {value: new THREE.Vector2()}, uThreshold: {value: 0}
  }, HIGHLIGHTS);
  const lens = {
    tColor: {value: null}, tNear: {value: null}, tMid: {value: null}, tFar: {value: null}, tVeil: {value: null},
    uRadius: {value: new THREE.Vector2()}, uWide: {value: false}, uGlow: {value: 0}, uGuard: {value: 1}
  };
  const exposureMeter = pass('Exposure meter', lens, METER);
  const out = {...lens,
    tRaw: {value: null}, tHistory: {value: null}, tFilm: {value: grade.lut}, tMeter: {value: meter.texture},
    uTexel: {value: new THREE.Vector2()}, uSharpen: {value: 0}, uView: {value: 0},
    uBalance: {value: grade.balance}, uGrade: {value: 0}, uContrast: {value: 1},
    toneMappingExposure: {value: 1}
  };
  const output = pass('WembleyOutput', out, OUTPUT, true);

  function draw(material, target) {
    quadMesh.material = material;
    renderer.setRenderTarget(target);
    renderer.render(quadScene, quadCamera);
  }

  function glare(state, evening) {
    const count = settings.bloom && state.bloom ? (state.bloom === 2 ? 4 : 2) : 0;
    while (levels.length > count) levels.pop().dispose();
    diagnostics.levels = count;
    out.uGlow.value = count ? settings.bloom * (evening ? .135 : .065) : 0;
    out.uWide.value = count === 4;
    const u = highlights.uniforms;
    let w = state.outW, h = state.outH;
    // Keep the blur footprint close to the same angle across display sizes.
    const spread = THREE.MathUtils.clamp(Math.min(w, h) / 720, .8, 1.8);
    for (let i = 0; i < count; i++) {
      u.tColor.value = i ? levels[i - 1].texture : out.tColor.value;
      u.uThreshold.value = i ? 0 : settings.threshold;
      const step = i ? 1.25 * spread : 1;
      u.uStep.value.set(step / w, step / h);
      const reduction = i ? 2 : 4;
      w = Math.ceil(w / reduction);
      h = Math.ceil(h / reduction);
      levels[i] ??= new THREE.WebGLRenderTarget(w, h, {type: THREE.HalfFloatType, depthBuffer: false});
      levels[i].setSize(w, h);
      draw(highlights, levels[i]);
    }
    if (count) out.uRadius.value.set(.72 * spread / levels[0].width, .72 * spread / levels[0].height);
    out.tNear.value = levels[0]?.texture ?? null;
    out.tMid.value = levels[1]?.texture ?? null;
    out.tFar.value = levels[2]?.texture ?? null;
    out.tVeil.value = levels[3]?.texture ?? null;
  }

  async function readMeter() {
    draw(exposureMeter, meter);
    try {
      return await renderer.readRenderTargetPixelsAsync(meter, 0, 0, meter.width, meter.height, pixels);
    } catch (error) {
      // A lost context invalidates pending GPU fences. Keep the last reading.
      if (!renderer.getContext().isContextLost()) throw error;
      return pixels;
    }
  }

  function render(scene, state, dt) {
    const {environment, closeInterior} = scene.userData;
    out.tColor.value = state.historyWrite.texture;
    out.tHistory.value = state.hasHistory ? state.historyRead.texture : out.tColor.value;
    out.tRaw.value = state.sceneTarget.texture;
    out.uGuard.value = state.guard;
    out.uTexel.value.set(1 / state.outW, 1 / state.outH);
    out.uSharpen.value = closeInterior ? .18 + (1 - state.scale) * .32 : .45 + (1 - state.scale) * .55;
    out.uGrade.value = settings.grade;
    out.uContrast.value = settings.contrast;
    glare(state, environment?.evening);
    grade.update(scene, dt, out.uView.value);
    out.toneMappingExposure.value = diagnostics.exposure;
    draw(output, null);
  }

  return {
    views: VIEWS, linearOutput: LINEAR_OUTPUT, settings, diagnostics, render,
    setView(name) {
      out.uView.value = Math.max(0, VIEWS.indexOf(name));
      grade.refresh();
    },
    dispose() {
      for (const level of levels) level.dispose();
      meter.dispose();
      out.tFilm.value.dispose();
      highlights.dispose();
      exposureMeter.dispose();
      output.dispose();
    }
  };
}
