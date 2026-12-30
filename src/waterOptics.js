import * as THREE from 'three';

// Shared analytic water optics for LDN19 (WebGL2 / Three.js r185):
// - Shared multi-band Gerstner macro waves (vertex + fragment + CPU query)
// - Footprint-filtered capillary/wind normal bands with slope-variance widening
// - Analytic concentric raindrop ripples (reused by rivers, lakes, and puddles)
// - Analytic Kelvin vessel/bird wakes
// - Waterline-clipped planar mirror reflection with overscan guard band
// - Side-aware dielectric Fresnel, refracted bed with Beer-Lambert absorption,
//   and sun-shadowed bed caustics

export const MAX_WAKES = 8;

const TAU = Math.PI * 2;
const GRAVITY = 9.81;
const SURFACE_TENSION = 7.4e-5; // water-air capillary dispersion term (sigma / rho)

function makeBand(dx, dz, amplitude, wavelength, steepness) {
  const len = Math.hypot(dx, dz) || 1;
  const k = TAU / wavelength;
  const omega = Math.sqrt(GRAVITY * k + SURFACE_TENSION * k * k * k);
  return {
    dx: dx / len,
    dz: dz / len,
    amplitude,
    wavelength,
    steepness,
    k,
    omega
  };
}

export const WATER_PRESETS = {
  thames: {
    macro: [
      makeBand(0.92, -0.39, 0.055, 11.5, 0.34),
      makeBand(0.68, 0.73, 0.038, 7.4, 0.30),
      makeBand(-0.55, 0.83, 0.026, 4.8, 0.26),
      makeBand(0.98, 0.18, 0.018, 3.1, 0.22)
    ],
    micro: [
      makeBand(0.85, -0.52, 0.010, 1.55, 0.18),
      makeBand(0.32, 0.95, 0.007, 1.05, 0.16),
      makeBand(-0.74, 0.67, 0.005, 0.68, 0.15),
      makeBand(0.94, 0.33, 0.0032, 0.42, 0.14),
      makeBand(-0.41, -0.91, 0.0019, 0.24, 0.12),
      makeBand(0.61, -0.79, 0.0011, 0.13, 0.10)
    ],
    shoreFade: 3.5,
    flow: [0.35, -0.09],
    bedDepthMin: 0.32,
    bedDepthMax: 8.5,
    bedShelf: 14.0,
    absorption: [0.76, 0.45, 0.48],
    scatter: [0.068, 0.105, 0.098],
    bedTint: [0.16, 0.15, 0.12],
    causticStrength: 0.55,
    foamThreshold: 0.42,
    shoreFoamWidth: 2.2,
    baseRoughness: 0.022,
    reflDistort: 0.042
  },
  lake: {
    macro: [
      makeBand(0.84, 0.54, 0.016, 5.2, 0.24),
      makeBand(-0.42, 0.91, 0.011, 3.4, 0.22),
      makeBand(0.55, -0.83, 0.008, 2.1, 0.20),
      makeBand(-0.91, -0.41, 0.005, 1.35, 0.18)
    ],
    micro: [
      makeBand(0.79, 0.61, 0.0042, 0.85, 0.14),
      makeBand(-0.56, 0.83, 0.0028, 0.54, 0.13),
      makeBand(0.92, -0.39, 0.0019, 0.34, 0.12),
      makeBand(-0.28, -0.96, 0.0012, 0.21, 0.11),
      makeBand(0.64, -0.77, 0.00075, 0.13, 0.10),
      makeBand(-0.88, 0.47, 0.00045, 0.085, 0.09)
    ],
    shoreFade: 1.8,
    flow: [0.02, 0.01],
    bedDepthMin: 0.12,
    bedDepthMax: 2.25,
    bedShelf: 8.5,
    absorption: [0.58, 0.30, 0.34],
    scatter: [0.045, 0.092, 0.082],
    bedTint: [0.22, 0.20, 0.15],
    causticStrength: 0.85,
    foamThreshold: 0.74,
    shoreFoamWidth: 0.28,
    baseRoughness: 0.014,
    reflDistort: 0.032
  },
  dock: {
    // Sheltered Isle of Dogs dock basin: calmer macro swells than the tidal Thames,
    // crisp architectural sky/tower reflections, deep slate-teal water column.
    macro: [
      makeBand(0.95, -0.31, 0.014, 6.4, 0.22),
      makeBand(-0.34, 0.94, 0.010, 4.1, 0.20),
      makeBand(0.62, 0.78, 0.007, 2.7, 0.18),
      makeBand(-0.88, -0.47, 0.0045, 1.7, 0.16)
    ],
    micro: [
      makeBand(0.91, 0.41, 0.0045, 0.95, 0.14),
      makeBand(-0.48, 0.88, 0.0031, 0.58, 0.13),
      makeBand(0.84, -0.54, 0.0020, 0.36, 0.12),
      makeBand(-0.22, -0.97, 0.0013, 0.22, 0.11),
      makeBand(0.58, -0.81, 0.0008, 0.14, 0.10),
      makeBand(-0.86, 0.51, 0.0005, 0.09, 0.09)
    ],
    shoreFade: 1.6,
    flow: [0.018, 0.004],
    bedDepthMin: 1.35,
    bedDepthMax: 6.2,
    bedShelf: 5.5,
    absorption: [0.72, 0.43, 0.41],
    scatter: [0.036, 0.072, 0.084],
    bedTint: [0.10, 0.12, 0.13],
    causticStrength: 0.35,
    foamThreshold: 0.78,
    shoreFoamWidth: 0.35,
    baseRoughness: 0.012,
    reflDistort: 0.026
  },
  brook: {
    // Shallow channelized London tributary (Wealdstone Brook): clear pebble/silt bed,
    // lively capillary ripples advecting downstream, chromatic sun caustics in shallows.
    macro: [
      makeBand(-0.72, -0.69, 0.0085, 2.2, 0.22),
      makeBand(0.45, -0.89, 0.0062, 1.45, 0.20),
      makeBand(-0.92, 0.39, 0.0042, 0.95, 0.18),
      makeBand(0.28, -0.96, 0.0030, 0.62, 0.16)
    ],
    micro: [
      makeBand(-0.68, -0.73, 0.0038, 0.52, 0.16),
      makeBand(0.55, -0.83, 0.0026, 0.34, 0.15),
      makeBand(-0.91, -0.41, 0.0018, 0.22, 0.14),
      makeBand(0.22, -0.97, 0.0012, 0.14, 0.12),
      makeBand(-0.49, 0.87, 0.0008, 0.09, 0.10),
      makeBand(0.84, -0.54, 0.0005, 0.06, 0.09)
    ],
    shoreFade: 0.75,
    flow: [-0.46, -0.58],
    bedDepthMin: 0.08,
    bedDepthMax: 0.68,
    bedShelf: 1.5,
    absorption: [0.68, 0.42, 0.46],
    scatter: [0.055, 0.096, 0.084],
    bedTint: [0.25, 0.22, 0.16],
    causticStrength: 1.05,
    foamThreshold: 0.72,
    shoreFoamWidth: 0.22,
    baseRoughness: 0.015,
    reflDistort: 0.022
  }
};

// Shared CPU evaluation of the macro Gerstner wave bundle so boats and birds
// heave, pitch, and roll on the exact geometric waves rendered by the GPU.
export function sampleWaveCPU(preset, worldX, worldZ, time, ampScale = 1, shoreDist = 10) {
  const shoreDamp = Math.max(0, Math.min(1, shoreDist / preset.shoreFade));
  const damp = shoreDamp * shoreDamp * (3 - 2 * shoreDamp) * ampScale;
  let dx = 0, dy = 0, dz = 0;
  let nx = 0, ny = 0, nz = 0;
  for (const w of preset.macro) {
    const a = w.amplitude * damp;
    if (a <= 1e-6) continue;
    const phase = w.k * (w.dx * worldX + w.dz * worldZ) - w.omega * time;
    const s = Math.sin(phase);
    const c = Math.cos(phase);
    dx += w.dx * w.steepness * a * c;
    dz += w.dz * w.steepness * a * c;
    dy += a * s;
    const ka = w.k * a;
    nx += w.dx * ka * s;
    ny += w.steepness * ka * c;
    nz += w.dz * ka * s;
  }
  const rx = -nx, ry = 1 - ny, rz = -nz;
  const invL = 1 / Math.hypot(rx, ry, rz);
  return {
    dx,
    dy,
    dz,
    normalX: rx * invL,
    normalY: ry * invL,
    normalZ: rz * invL
  };
}

// Shared analytic concentric raindrop impact ripples in world XZ.
// Footprint-filtered via pixel world derivatives so distant water/puddles never alias.
export const RAIN_RIPPLES_GLSL = /* glsl */ `
vec2 waterHash22(vec2 p) {
  vec3 p3 = fract(vec3(p.xyx) * vec3(0.1031, 0.1030, 0.0973));
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.xx + p3.yz) * p3.zy);
}

float waterHash12(vec2 p) {
  vec3 p3 = fract(vec3(p.xyx) * 0.1031);
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.x + p3.y) * p3.z);
}

vec2 evalRainRippleLayer(vec2 xz, float time, float cellSize, float layerSeed, float footprint) {
  vec2 p = xz / cellSize;
  vec2 id = floor(p);
  vec2 slope = vec2(0.0);
  float filterMask = 1.0 - smoothstep(0.04, cellSize * 0.45, footprint);
  if (filterMask <= 0.001) return slope;

  for (int oy = -1; oy <= 1; oy++) {
    for (int ox = -1; ox <= 1; ox++) {
      vec2 cell = id + vec2(float(ox), float(oy));
      vec2 rnd = waterHash22(cell + layerSeed);
      float phase = waterHash12(cell * 1.37 + layerSeed * 7.13);
      float rate = 0.95 + 0.55 * rnd.x;
      float t = fract(time * rate + phase);
      vec2 center = (cell + 0.2 + 0.6 * rnd) * cellSize;
      vec2 delta = xz - center;
      float d = length(delta);
      float maxR = cellSize * (0.42 + 0.22 * rnd.y);
      float r = t * maxR;
      float band = d - r;
      if (abs(band) < cellSize * 0.28 && d > 0.002) {
        float freq = 34.0 / cellSize;
        float env = exp(-band * band * (55.0 / (cellSize * cellSize)));
        float life = smoothstep(0.0, 0.09, t) * (1.0 - smoothstep(0.28, 1.0, t));
        float dWave = cos(band * freq) * env * life;
        slope += (delta / d) * dWave * 0.16;
      }
    }
  }
  return slope * filterMask;
}

vec2 sampleRainRipples(vec2 xz, float time, float rain, float footprint) {
  if (rain <= 0.005) return vec2(0.0);
  // Second layer rotated to break axis alignment across wide surfaces.
  mat2 rot = mat2(0.836, -0.548, 0.548, 0.836);
  vec2 s0 = evalRainRippleLayer(xz, time, 0.72, 11.3, footprint);
  vec2 s1 = rot * evalRainRippleLayer(transpose(rot) * xz, time * 1.08 + 3.7, 0.44, 47.9, footprint);
  return (s0 + s1 * 0.8) * rain;
}
`;

const WATER_VERTEX = /* glsl */ `
attribute float aShoreDist;

uniform float uTime;
uniform float uShoreFade;
uniform float uMacroAmpScale;
uniform vec4 uMacroWaves[4];   // dx, dz, amplitude, wavelength
uniform vec4 uMacroParams[4];  // steepness, k, omega, 0

varying vec3 vWorldPos;
varying vec3 vObjNormal;
varying float vShoreDist;
varying float vMacroCrest;

#include <common>
#include <fog_pars_vertex>
#include <shadowmap_pars_vertex>

void main() {
  vShoreDist = aShoreDist;
  vec4 localPos = vec4(position, 1.0);
  vec4 worldBase = modelMatrix * localPos;
  vec2 xz = worldBase.xz;

  // Damp macro displacement cleanly toward zero at banks and bridge piers, and
  // taper beyond ~450 m so horizon triangles stay smooth without subpixel shimmer.
  float shoreDamp = smoothstep(0.0, max(uShoreFade, 0.1), max(0.0, aShoreDist));
  float camDist = length(cameraPosition.xz - xz);
  float distDamp = 1.0 - smoothstep(260.0, 720.0, camDist);
  float damp = shoreDamp * distDamp * uMacroAmpScale;

  vec3 disp = vec3(0.0);
  vec3 accN = vec3(0.0);
  float crest = 0.0;

  for (int i = 0; i < 4; i++) {
    vec2 d = uMacroWaves[i].xy;
    float a = uMacroWaves[i].z * damp;
    float q = uMacroParams[i].x;
    float k = uMacroParams[i].y;
    float w = uMacroParams[i].z;
    float phase = k * dot(d, xz) - w * uTime;
    float s = sin(phase);
    float c = cos(phase);
    disp.x += d.x * q * a * c;
    disp.z += d.y * q * a * c;
    disp.y += a * s;
    float ka = k * a;
    accN.x += d.x * ka * s;
    accN.y += q * ka * c;
    accN.z += d.y * ka * s;
    crest += max(0.0, s) * ka;
  }

  vec4 worldPosition = vec4(worldBase.xyz + disp, 1.0);
  vWorldPos = worldPosition.xyz;
  vMacroCrest = crest;

  vec3 worldNormal = normalize(vec3(-accN.x, max(0.2, 1.0 - accN.y), -accN.z));
  vObjNormal = worldNormal;
  vec3 objectNormal = normalize((vec4(worldNormal, 0.0) * modelMatrix).xyz);
  vec3 transformedNormal = normalMatrix * objectNormal;

  vec4 mvPosition = viewMatrix * worldPosition;
  gl_Position = projectionMatrix * mvPosition;

  #include <fog_vertex>
  #include <shadowmap_vertex>
}
`;

const WATER_FRAGMENT = /* glsl */ `
uniform float uTime;
uniform float uWaterY;
uniform float uShoreFade;
uniform float uMacroAmpScale;
uniform float uMicroAmpScale;
uniform float uRain;
uniform float uSnow;
uniform float uIce;
uniform float uWind;
uniform float uEvening;
uniform float uHasPlanar;
uniform float uPlanarDistort;
uniform float uBaseRoughness;
uniform float uCausticStrength;
uniform float uFoamThreshold;
uniform float uShoreFoamWidth;
uniform float uBedDepthMin;
uniform float uBedDepthMax;
uniform float uBedShelf;

uniform vec2 uFlow;
uniform vec3 uSunDir;
uniform vec3 uSunColor;
uniform float uSunIntensity;
uniform vec3 uSkyZenith;
uniform vec3 uSkyHorizon;
uniform vec3 uAbsorption;
uniform vec3 uScatterColor;
uniform vec3 uBedTint;

uniform vec4 uMacroWaves[4];
uniform vec4 uMacroParams[4];
uniform vec4 uMicroWaves[6];
uniform vec4 uMicroParams[6];

uniform vec4 uWakePosDir[${MAX_WAKES}]; // worldX, worldZ, dirX, dirZ
uniform vec4 uWakeParam[${MAX_WAKES}];  // speed, halfBeam, lengthScale, strength

uniform sampler2D tPlanarReflect;
uniform mat4 uReflectVP;

// River bridge pier footprints in world space for pier-collar foam / damping.
uniform int uPierCount;
uniform vec4 uPierBoxes[16]; // centerX, centerZ, halfW, halfD (axis-aligned or rotated)
uniform vec2 uPierAxis[16];  // cos(ry), sin(ry)

varying vec3 vWorldPos;
varying vec3 vObjNormal;
varying float vShoreDist;
varying float vMacroCrest;

#include <common>
#include <packing>
#include <fog_pars_fragment>
#include <lights_pars_begin>
#include <shadowmap_pars_fragment>

#if defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS > 0
  uniform mat4 directionalShadowMatrix[ NUM_DIR_LIGHT_SHADOWS ];
#endif

${RAIN_RIPPLES_GLSL}

float waterNoise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(waterHash12(i), waterHash12(i + vec2(1.0, 0.0)), u.x),
    mix(waterHash12(i + vec2(0.0, 1.0)), waterHash12(i + vec2(1.0, 1.0)), u.x),
    u.y
  );
}

float waterFbm(vec2 p) {
  float v = 0.0;
  float a = 0.5;
  for (int i = 0; i < 4; i++) {
    v += a * waterNoise(p);
    p = p * 2.07 + vec2(13.7, 29.3);
    a *= 0.5;
  }
  return v;
}

float pierDistance(vec2 xz) {
  float dMin = 999.0;
  for (int i = 0; i < 16; i++) {
    if (i >= uPierCount) break;
    vec2 rel = xz - uPierBoxes[i].xy;
    vec2 cs = uPierAxis[i];
    vec2 local = vec2(rel.x * cs.x - rel.y * cs.y, rel.x * cs.y + rel.y * cs.x);
    vec2 q = abs(local) - uPierBoxes[i].zw;
    float d = length(max(q, 0.0)) + min(max(q.x, q.y), 0.0);
    dMin = min(dMin, d);
  }
  return dMin;
}

vec3 evalAnalyticSky(vec3 dir, vec3 sunDir, vec3 sunCol, float sunInt, vec3 zenith, vec3 horizon, float evening) {
  float e = clamp(dir.y, 0.0, 1.0);
  vec3 c = mix(horizon, zenith, pow(e, 0.52));
  // Subtle horizon air glow and sun/moon aureole matching skyTexture/nightSkyTexture.
  float mu = max(dot(normalize(dir), sunDir), 0.0);
  float glowPow = evening > 0.5 ? 28.0 : 12.0;
  c += sunCol * (0.08 * sunInt * pow(mu, glowPow));
  return c;
}

float sideFresnel(float cosTheta, float eta) {
  float f0 = (1.0 - eta) / (1.0 + eta);
  f0 = f0 * f0;
  return f0 + (1.0 - f0) * pow(1.0 - clamp(cosTheta, 0.0, 1.0), 5.0);
}

void main() {
  if (vShoreDist < -0.02) discard;

  vec2 xz = vWorldPos.xz;
  float pierD = uPierCount > 0 ? pierDistance(xz) : 999.0;
  float edgeDist = min(max(0.0, vShoreDist), max(0.0, pierD));
  float shoreDamp = smoothstep(0.0, max(uShoreFade, 0.1), edgeDist);
  float snowCalm = 1.0 - 0.55 * smoothstep(0.1, 0.9, uSnow);

  vec3 viewVec = cameraPosition - vWorldPos;
  float viewDist = length(viewVec);
  vec3 V = viewVec / max(viewDist, 1e-4);

  // Pixel footprint in world XZ metres for strict band-limiting of micro-waves & ripples.
  float footprint = max(length(dFdx(xz)), length(dFdy(xz)));
  footprint = max(footprint, viewDist * 0.0008);

  // 1. Re-evaluate shared macro waves + add derivative-filtered micro capillary waves.
  float macroDamp = shoreDamp * (1.0 - smoothstep(260.0, 720.0, viewDist)) * uMacroAmpScale * snowCalm;
  vec3 accN = vec3(0.0);
  float macroSlopeEnergy = 0.0;
  float curvature = 0.0;

  for (int i = 0; i < 4; i++) {
    vec2 d = uMacroWaves[i].xy;
    float a = uMacroWaves[i].z * macroDamp;
    float q = uMacroParams[i].x;
    float k = uMacroParams[i].y;
    float w = uMacroParams[i].z;
    float phase = k * dot(d, xz) - w * uTime;
    float s = sin(phase);
    float c = cos(phase);
    float ka = k * a;
    accN.x += d.x * ka * s;
    accN.y += q * ka * c;
    accN.z += d.y * ka * s;
    macroSlopeEnergy += ka * max(0.0, s);
    curvature += k * ka * s;
  }

  float microScale = (0.45 + 0.55 * shoreDamp) * uMicroAmpScale * (0.65 + 0.35 * uWind + 0.45 * uRain) * snowCalm;
  float unresolvedVar = 0.0;
  vec2 advectedXZ = xz - uFlow * uTime;

  for (int i = 0; i < 6; i++) {
    vec2 d = uMicroWaves[i].xy;
    float a = uMicroWaves[i].z * microScale;
    float q = uMicroParams[i].x;
    float k = uMicroParams[i].y;
    float w = uMicroParams[i].z;
    float atten = 1.0 - smoothstep(0.0, 1.35, footprint * k);
    float ka = k * a;
    unresolvedVar += 0.5 * ka * ka * (1.0 - atten);
    if (atten > 0.002) {
      float phase = k * dot(d, advectedXZ) - w * uTime;
      float s = sin(phase);
      float c = cos(phase);
      float kaEff = ka * atten;
      accN.x += d.x * kaEff * s;
      accN.y += q * kaEff * c;
      accN.z += d.y * kaEff * s;
      curvature += k * kaEff * s;
    }
  }

  // 2. Analytic Kelvin wakes from moving boats / swans / ducks.
  vec2 wakeSlope = vec2(0.0);
  float wakeFoam = 0.0;
  for (int i = 0; i < ${MAX_WAKES}; i++) {
    float strength = uWakeParam[i].w;
    if (strength <= 0.001) continue;
    vec2 pos = uWakePosDir[i].xy;
    vec2 fwd = uWakePosDir[i].zw;
    vec2 right = vec2(-fwd.y, fwd.x);
    vec2 rel = xz - pos;
    float along = dot(rel, -fwd);
    float across = dot(rel, right);
    float halfBeam = uWakeParam[i].y;
    float maxLen = uWakeParam[i].z;
    if (along > -halfBeam * 0.6 && along < maxLen) {
      float wedgeHalf = halfBeam * 0.72 + max(0.0, along) * 0.36;
      float absAcross = abs(across);
      if (absAcross < wedgeHalf + halfBeam * 1.4) {
        float uAlong = clamp(along / maxLen, 0.0, 1.0);
        float armDist = absAcross - wedgeHalf;
        float armEnv = exp(-armDist * armDist / max(0.35, halfBeam * halfBeam * (0.45 + 1.8 * uAlong)));
        float axialFade = smoothstep(-halfBeam * 0.5, halfBeam * 0.5, along) * (1.0 - smoothstep(0.35, 1.0, uAlong));
        float waveK = 2.8 / max(0.4, halfBeam * 0.35);
        float wakeAtten = 1.0 - smoothstep(0.0, 1.4, footprint * waveK);
        float speed = uWakeParam[i].x;
        float phase = waveK * (absAcross * 0.88 - along * 0.45) - speed * 1.6 * uTime;
        float dPhase = cos(phase) * armEnv * axialFade * strength * wakeAtten;
        vec2 gradDir = normalize(right * sign(across) * 0.88 - fwd * 0.45);
        wakeSlope += gradDir * dPhase * 0.24;
        // Stern foam trail behind craft.
        float sternW = halfBeam * (0.55 + 0.75 * uAlong);
        float sternMask = exp(-(across * across) / max(0.15, sternW * sternW)) * (1.0 - smoothstep(0.08, 0.65, uAlong)) * smoothstep(-halfBeam * 0.2, halfBeam * 0.4, along);
        wakeFoam += (sternMask * 0.75 + max(0.0, sin(phase)) * armEnv * axialFade * 0.45) * strength;
      }
    }
  }
  accN.x -= wakeSlope.x;
  accN.z -= wakeSlope.y;

  // 3. Raindrop concentric ripples across the water surface.
  vec2 rainSlope = sampleRainRipples(xz, uTime, uRain, footprint);
  accN.x -= rainSlope.x * 1.85;
  accN.z -= rainSlope.y * 1.85;

  vec3 N = normalize(vec3(-accN.x, max(0.25, 1.0 - accN.y), -accN.z));

  // Classify camera medium cleanly (air -> water vs underwater fallback).
  bool aboveWater = cameraPosition.y >= uWaterY;
  float eta = aboveWater ? (1.0 / 1.333) : 1.333;
  float ndv = abs(dot(N, V));
  if (ndv < 0.02) {
    N = normalize(N + V * (0.02 - ndv));
    ndv = abs(dot(N, V));
  }
  float F = sideFresnel(ndv, eta);

  // 4. Real directional sun shadow at surface and refracted bed.
  float surfaceShadow = 1.0;
  #if defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS > 0
    if (directionalLightShadows[0].shadowIntensity > 0.0 && viewDist < 95.0) {
      #ifdef LDN_CSM
      surfaceShadow = cityShadow(vWorldPos, N, -(viewMatrix * vec4(vWorldPos, 1.)).z, vDirectionalShadowCoord[0]);
      #else
      surfaceShadow = getShadow(
        directionalShadowMap[0],
        directionalLightShadows[0].shadowMapSize,
        directionalLightShadows[0].shadowIntensity,
        directionalLightShadows[0].shadowBias,
        directionalLightShadows[0].shadowRadius,
        vDirectionalShadowCoord[0]
      );
      #endif
    }
  #endif

  // 5. Fallback bathymetric depth, refracted bed, Beer-Lambert absorption & shadowed caustics.
  float depthRatio = smoothstep(0.0, uBedShelf, edgeDist);
  float bedDepth = mix(uBedDepthMin, uBedDepthMax, depthRatio);
  vec3 T = refract(-V, N, eta);
  if (length(T) < 0.001) T = -V;
  float pathLen = bedDepth / max(abs(T.y), 0.18);
  vec2 bedXZ = xz + T.xz * pathLen;

  // Procedural submerged river/lake bed (gravel, cobbles, silt bands).
  float bedNoise = waterFbm(bedXZ * 0.38);
  float pebbleGrain = waterNoise(bedXZ * 4.5);
  vec3 bedAlbedo = uBedTint * (0.68 + 0.52 * bedNoise + 0.16 * (pebbleGrain - 0.5));

  // Sun shadow at the refracted bed position so caustics never glow inside shadows.
  float bedShadow = surfaceShadow;
  #if defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS > 0
    if (directionalLightShadows[0].shadowIntensity > 0.0 && viewDist < 95.0) {
      vec3 bedWorld = vec3(bedXZ.x, vWorldPos.y - bedDepth, bedXZ.y);
      vec4 bedShadowCoord = directionalShadowMatrix[0] * vec4(bedWorld, 1.0);
      #ifdef LDN_CSM
      bedShadow = cityShadow(bedWorld, vec3(0., 1., 0.), -(viewMatrix * vec4(bedWorld, 1.)).z, bedShadowCoord);
      #else
      bedShadow = getShadow(
        directionalShadowMap[0],
        directionalLightShadows[0].shadowMapSize,
        directionalLightShadows[0].shadowIntensity,
        directionalLightShadows[0].shadowBias,
        directionalLightShadows[0].shadowRadius,
        bedShadowCoord
      );
      #endif
    }
  #endif

  // Caustics derived from shared surface wave curvature with shallow chromatic RGB dispersion,
  // softened by the sun's angular radius (~0.265 deg = 0.004625 rad * depth) and masked by bedShadow.
  float sunBlurRadius = 0.004625 * bedDepth;
  float causticBlur = 1.0 / (1.0 + sunBlurRadius * 18.0);
  float dispShift = 0.065 * causticBlur * smoothstep(2.6, 0.15, bedDepth);
  float focusR = clamp(1.0 + (curvature + dispShift * 0.45) * 0.36 * causticBlur, 0.25, 2.8);
  float focusG = clamp(1.0 + curvature * 0.36 * causticBlur, 0.25, 2.8);
  float focusB = clamp(1.0 + (curvature - dispShift * 0.45) * 0.36 * causticBlur, 0.25, 2.8);
  vec3 causticRGB = vec3(
    pow(max(0.0, focusR - 0.92), 1.6),
    pow(max(0.0, focusG - 0.92), 1.6),
    pow(max(0.0, focusB - 0.92), 1.6)
  ) * uCausticStrength;
  float causticDepthFade = exp(-bedDepth * 0.85) * (1.0 - smoothstep(45.0, 140.0, viewDist));
  float sunElev = max(uSunDir.y, 0.05);
  vec3 bedDirect = uSunColor * (uSunIntensity * 0.24 * sunElev * bedShadow) * (vec3(1.0) + causticRGB * causticDepthFade * 2.35);
  vec3 bedAmbient = mix(uSkyHorizon, uSkyZenith, 0.35) * 0.22;
  vec3 bedLit = bedAlbedo * (bedDirect + bedAmbient);

  // Explicit Beer-Lambert transmittance + flow-advected turbidity eddies.
  vec3 transmittance = exp(-uAbsorption * pathLen);
  float eddy = 0.80 + 0.38 * waterFbm(xz * 0.065 - uFlow * uTime * 0.45);
  float depthColorShift = mix(1.0, eddy, smoothstep(0.5, 4.0, bedDepth));
  vec3 bodyInscatter = uScatterColor * depthColorShift * (mix(uSkyHorizon, uSkyZenith, 0.45) * 0.54 + uSunColor * uSunIntensity * 0.085 * sunElev * (0.35 + 0.65 * surfaceShadow));
  vec3 transmittedBody = bedLit * transmittance + bodyInscatter * (vec3(1.0) - transmittance);

  // 6. Planar mirror reflection blended smoothly into analytic sky at guard edge.
  vec3 R = reflect(-V, N);
  R.y = abs(R.y);
  vec3 analyticRefl = evalAnalyticSky(R, uSunDir, uSunColor, uSunIntensity, uSkyZenith, uSkyHorizon, uEvening);

  vec3 reflectionColor = analyticRefl;
  if (uHasPlanar > 0.5 && aboveWater) {
    vec4 reflClipFlat = uReflectVP * vec4(vWorldPos, 1.0);
    if (reflClipFlat.w > 0.01) {
      vec2 baseUV = reflClipFlat.xy / reflClipFlat.w * 0.5 + 0.5;
      vec3 flatRefl = reflect(-V, vec3(0.0, 1.0, 0.0));
      vec3 waveRefl = reflect(-V, N);
      waveRefl.y = max(waveRefl.y, 0.02);
      float distAtten = 1.0 - smoothstep(140.0, 620.0, viewDist);
      float wavePull = (0.35 + 0.65 * shoreDamp) * (0.35 + 0.65 * distAtten);
      vec3 deltaRefl = (waveRefl - flatRefl) * (uPlanarDistort * 18.0 * clamp(viewDist * 0.04, 0.5, 4.0) * wavePull);
      vec4 reflClip = uReflectVP * vec4(vWorldPos + vec3(deltaRefl.x, 0.0, deltaRefl.z), 1.0);
      vec2 rawUV = reflClip.w > 0.01 ? (reflClip.xy / reflClip.w * 0.5 + 0.5) : baseUV;
      vec2 offsetUV = rawUV - baseUV;
      float offsetLen = length(offsetUV);
      if (offsetLen > 0.055) offsetUV *= 0.055 / offsetLen;
      vec2 reflUV = baseUV + offsetUV;
      float edgeMargin = min(min(reflUV.x, 1.0 - reflUV.x), min(reflUV.y, 1.0 - reflUV.y));
      float valid = smoothstep(0.004, 0.065, edgeMargin);
      if (valid > 0.001) {
        vec3 planar = texture2D(tPlanarReflect, clamp(reflUV, vec2(0.002), vec2(0.998))).rgb;
        reflectionColor = mix(analyticRefl, planar, valid);
      }
    }
  }

  // 7. Sun / Moon Beckmann glint with Cox-Munk & derivative slope-variance widening (prevents horizon aliasing).
  float horizonVar = smoothstep(110.0, 620.0, viewDist) * 0.014;
  float a2 = min(.95, max(1e-4, uBaseRoughness * uBaseRoughness + 0.92 * unresolvedVar + horizonVar + 0.25 * (dot(dFdx(N),dFdx(N)) + dot(dFdy(N),dFdy(N))) + uRain * 0.006));
  vec3 H = normalize(V + uSunDir);
  float nh = max(dot(N, H), 0.0);
  float nl = max(dot(N, uSunDir), 0.0);
  float c2 = max(nh * nh, 1e-4);
  float tan2 = (1.0 - c2) / c2;
  float D = exp(-tan2 / a2) / (3.14159265 * a2 * c2 * c2);
  float vis = 0.5 / (nl * sqrt(ndv * ndv * (1.0 - a2) + a2) + ndv * sqrt(nl * nl * (1.0 - a2) + a2) + 1e-4);
  float Fh = sideFresnel(max(dot(H, V), 0.0), eta);
  vec3 sunGlint = uSunColor * (uSunIntensity * 0.72 * surfaceShadow * min(D * vis * Fh * nl, 16.0));

  // Subsurface crest scatter under forward-lit wave crests.
  vec3 sssHalf = normalize(-uSunDir + N * 0.48);
  float crestScatter = pow(max(0.0, dot(V, sssHalf)), 3.2) * smoothstep(0.01, 0.14, macroSlopeEnergy + vMacroCrest * 0.25) * surfaceShadow;
  vec3 crestGlow = uScatterColor * uSunColor * (uSunIntensity * 0.42 * crestScatter * (1.0 - smoothstep(120.0, 420.0, viewDist)));

  // Energy-conserving Fresnel blend.
  vec3 waterColor = mix(transmittedBody, reflectionColor, F) + sunGlint + crestGlow;

  // 8. Causal foam: derived from shared wave crest metric + shore/pier contact + boat wakes + flow windrows.
  float shoreBand = smoothstep(0.02, 0.14, edgeDist) * (1.0 - smoothstep(0.14, uShoreFoamWidth, edgeDist));
  float shoreContact = shoreBand * (0.22 + 0.55 * macroSlopeEnergy + 0.20 * uWind) * smoothstep(0.015, 0.045, uMacroWaves[0].z);
  vec2 flowDirN = normalize(uFlow + vec2(1e-4, 0.0));
  vec2 flowPerp = vec2(-flowDirN.y, flowDirN.x);
  float windrow = smoothstep(0.58, 0.86, waterFbm(vec2(dot(xz, flowDirN) * 0.12 - uTime * 0.08, dot(xz, flowPerp) * 1.35))) * 0.16 * smoothstep(0.7, 1.4, uWind);
  float crestMetric = macroSlopeEnergy * 1.15 + vMacroCrest * 0.45 + shoreContact + wakeFoam + windrow;
  float foamNoise = waterFbm(xz * 0.85 - uFlow * uTime * 0.65) * 0.65 + waterNoise(xz * 3.4 + uTime * 0.2) * 0.35;
  float foam = smoothstep(uFoamThreshold, uFoamThreshold + 0.42, crestMetric * (0.45 + 0.85 * foamNoise));
  foam *= (1.0 - smoothstep(180.0, 650.0, viewDist));
  foam *= 1.0 - 0.85 * smoothstep(0.1, 0.8, uSnow);
  vec3 foamLit = mix(vec3(0.55, 0.62, 0.68), vec3(0.92, 0.95, 0.97), 0.5 + 0.5 * surfaceShadow)
    * (mix(uSkyHorizon, vec3(1.0), 0.35) * (uEvening > 0.5 ? 0.35 : 0.85) + uSunColor * uSunIntensity * 0.14 * surfaceShadow);
  waterColor = mix(waterColor, foamLit, clamp(foam * 0.78, 0.0, 0.85));
  // Subtle shoreline meniscus shadowing where shallow water meets the turf/masonry bank.
  waterColor *= mix(0.76, 1.0, smoothstep(0.0, 0.18, edgeDist));

  // Winter shoreline ice skim when ground freeze/ice accumulates on calm park lake.
  if (uIce > 0.15) {
    float iceNoise = waterFbm(xz * 0.55);
    float iceBand = (1.0 - smoothstep(0.3, 4.2 * uIce, edgeDist)) * smoothstep(0.32, 0.68, iceNoise + uIce * 0.35);
    vec3 iceCol = mix(vec3(0.58, 0.68, 0.76), vec3(0.82, 0.88, 0.94), surfaceShadow) * (uEvening > 0.5 ? 0.42 : 0.9);
    waterColor = mix(waterColor, iceCol, clamp(iceBand * 0.68, 0.0, 0.72));
  }

  // Smooth meniscus alpha right at the outer 4 cm shoreline border to kiss banks cleanly.
  float edgeAlpha = smoothstep(0.0, 0.05, vShoreDist);
  gl_FragColor = vec4(max(waterColor, vec3(0.0)), edgeAlpha);

  #include <fog_fragment>
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}
`;

export function createWaterMaterial(preset, {
  waterY = 0,
  pierCount = 0,
  pierBoxes = null,
  pierAxis = null
} = {}) {
  const macroWaves = preset.macro.map(w => new THREE.Vector4(w.dx, w.dz, w.amplitude, w.wavelength));
  const macroParams = preset.macro.map(w => new THREE.Vector4(w.steepness, w.k, w.omega, 0));
  const microWaves = preset.micro.map(w => new THREE.Vector4(w.dx, w.dz, w.amplitude, w.wavelength));
  const microParams = preset.micro.map(w => new THREE.Vector4(w.steepness, w.k, w.omega, 0));
  const wakePosDir = Array.from({ length: MAX_WAKES }, () => new THREE.Vector4());
  // Vector4 defaults w to one, which would activate every unused wake.
  const wakeParam = Array.from({ length: MAX_WAKES }, () => new THREE.Vector4(0,0,0,0));
  const pBoxes = Array.from({ length: 16 }, (_, i) => pierBoxes?.[i] ?? new THREE.Vector4());
  const pAxis = Array.from({ length: 16 }, (_, i) => pierAxis?.[i] ?? new THREE.Vector2(1, 0));

  const customUniforms = {
    uTime: { value: 0 },
    uWaterY: { value: waterY },
    uShoreFade: { value: preset.shoreFade },
    uMacroAmpScale: { value: 1 },
    uMicroAmpScale: { value: 1 },
    uRain: { value: 0 },
    uSnow: { value: 0 },
    uIce: { value: 0 },
    uWind: { value: 1 },
    uEvening: { value: 0 },
    uHasPlanar: { value: 0 },
    uPlanarDistort: { value: preset.reflDistort },
    uBaseRoughness: { value: preset.baseRoughness },
    uCausticStrength: { value: preset.causticStrength },
    uFoamThreshold: { value: preset.foamThreshold },
    uShoreFoamWidth: { value: preset.shoreFoamWidth },
    uBedDepthMin: { value: preset.bedDepthMin },
    uBedDepthMax: { value: preset.bedDepthMax },
    uBedShelf: { value: preset.bedShelf },
    uFlow: { value: new THREE.Vector2(...preset.flow) },
    uSunDir: { value: new THREE.Vector3(0.5, 0.4, 0.7).normalize() },
    uSunColor: { value: new THREE.Color(0xffdfba) },
    uSunIntensity: { value: 3.25 },
    uSkyZenith: { value: new THREE.Color(0x2867a4) },
    uSkyHorizon: { value: new THREE.Color(0xc5d3dc) },
    uAbsorption: { value: new THREE.Vector3(...preset.absorption) },
    uScatterColor: { value: new THREE.Vector3(...preset.scatter) },
    uBedTint: { value: new THREE.Vector3(...preset.bedTint) },
    uMacroWaves: { value: macroWaves },
    uMacroParams: { value: macroParams },
    uMicroWaves: { value: microWaves },
    uMicroParams: { value: microParams },
    uWakePosDir: { value: wakePosDir },
    uWakeParam: { value: wakeParam },
    tPlanarReflect: { value: null },
    uReflectVP: { value: new THREE.Matrix4() },
    uPierCount: { value: pierCount },
    uPierBoxes: { value: pBoxes },
    uPierAxis: { value: pAxis }
  };

  const material = new THREE.ShaderMaterial({
    name: 'water-optics-surface',
    uniforms: THREE.UniformsUtils.merge([
      THREE.UniformsLib.fog,
      THREE.UniformsLib.lights,
      customUniforms
    ]),
    vertexShader: WATER_VERTEX,
    fragmentShader: WATER_FRAGMENT,
    lights: true,
    fog: true,
    transparent: false,
    depthWrite: true,
    side: THREE.FrontSide
  });

  material.userData.sync = (time, envState, reflector) => {
    const u = material.uniforms;
    u.uTime.value = time;
    if (envState) {
      u.uSunDir.value.copy(envState.sunDir);
      u.uSunColor.value.copy(envState.sunColor);
      u.uSunIntensity.value = envState.sunIntensity;
      u.uSkyZenith.value.copy(envState.skyZenith);
      u.uSkyHorizon.value.copy(envState.skyHorizon);
      u.uRain.value = envState.rain;
      u.uSnow.value = envState.snow;
      u.uIce.value = envState.ice;
      u.uWind.value = envState.wind;
      u.uEvening.value = envState.evening ? 1 : 0;
    }
    if (reflector?.active) {
      u.uHasPlanar.value = 1;
      u.tPlanarReflect.value = reflector.texture;
      u.uReflectVP.value.copy(reflector.viewProjection);
    } else {
      u.uHasPlanar.value = 0;
    }
  };

  return material;
}

// Waterline-clipped planar mirror reflection using Lengyel's oblique near-plane
// clipping and an 18% FOV overscan guard band to prevent border-clamp stripes.
export function createPlanarReflector(renderer, {
  waterY = 0,
  guardScale = 1.18,
  maxSize = 768
} = {}) {
  if (!renderer) return null;

  const isWebGPU = !!renderer.isWebGPURenderer;

  // WebGL path: check half-float support for higher-precision reflections.
  const canHalfFloat = !isWebGPU && renderer.capabilities?.isWebGL2 && (
    renderer.extensions?.has('EXT_color_buffer_float') ||
    renderer.extensions?.has('EXT_color_buffer_half_float')
  );

  // WebGPU uses the base RenderTarget; WebGL uses WebGLRenderTarget.
  const target = isWebGPU
    ? new THREE.RenderTarget(512, 512, {
        type: THREE.HalfFloatType,
        minFilter: THREE.LinearFilter,
        magFilter: THREE.LinearFilter,
        depthBuffer: true,
        stencilBuffer: false,
        generateMipmaps: false
      })
    : new THREE.WebGLRenderTarget(512, 512, {
        type: canHalfFloat ? THREE.HalfFloatType : THREE.UnsignedByteType,
        minFilter: THREE.LinearFilter,
        magFilter: THREE.LinearFilter,
        depthBuffer: true,
        stencilBuffer: false,
        generateMipmaps: false
      });

  const virtualCam = new THREE.PerspectiveCamera();
  const plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -waterY + 0.04);
  const clipPlane = new THREE.Vector4();
  const q = new THREE.Vector4();
  const camPos = new THREE.Vector3();
  const lookDir = new THREE.Vector3();
  const targetPos = new THREE.Vector3();
  const upVec = new THREE.Vector3();
  const drawSize = new THREE.Vector2();
  const viewProjection = new THREE.Matrix4();
  let curW = 0, curH = 0, resScale = 0.45, active = false;

  function ensureSize(scaleFactor) {
    renderer.getDrawingBufferSize(drawSize);
    if (!drawSize.x || !drawSize.y) return false;
    const w = Math.max(64, Math.min(maxSize, Math.round(drawSize.x * scaleFactor)));
    const h = Math.max(64, Math.min(maxSize, Math.round(drawSize.y * scaleFactor)));
    if (w !== curW || h !== curH) {
      curW = w;
      curH = h;
      target.setSize(w, h);
    }
    return true;
  }

  function render(scene, camera, waterMesh, hiddenObjects = [], quality = null) {
    active = false;
    if (!camera || camera.position.y <= waterY + 0.04) return false;

    resScale = quality?.mobile || quality?.preference === 'performance'
      ? 0.28
      : quality?.preference === 'cinematic' ? 0.55 : 0.42;
    if (!ensureSize(resScale)) return false;

    camera.updateMatrixWorld();
    camPos.setFromMatrixPosition(camera.matrixWorld);
    lookDir.set(0, 0, -1).transformDirection(camera.matrixWorld);
    upVec.set(0, 1, 0).transformDirection(camera.matrixWorld);

    // Mirror camera position, look target, and up vector across y = waterY.
    targetPos.copy(camPos).add(lookDir);
    virtualCam.position.set(camPos.x, 2 * waterY - camPos.y, camPos.z);
    targetPos.set(targetPos.x, 2 * waterY - targetPos.y, targetPos.z);
    virtualCam.up.set(upVec.x, -upVec.y, upVec.z);

    // Expand FOV slightly for an overscan guard band so wave-perturbed lookups stay inside bounds.
    const halfFovRad = THREE.MathUtils.degToRad(camera.fov * 0.5);
    virtualCam.fov = THREE.MathUtils.radToDeg(2 * Math.atan(Math.tan(halfFovRad) * guardScale));
    virtualCam.aspect = camera.aspect;
    virtualCam.near = Math.max(0.25, camera.near);
    virtualCam.far = camera.far;
    virtualCam.layers.mask = camera.layers.mask;
    virtualCam.lookAt(targetPos);
    virtualCam.updateMatrixWorld();
    virtualCam.updateProjectionMatrix();

    // Apply Lengyel oblique near-plane clipping at y = waterY - 0.04 in view space.
    // WebGPU uses [0,1] clip depth; WebGL uses [-1,1]. The q-corner and row-3
    // replacement differ between the two conventions.
    plane.set(new THREE.Vector3(0, 1, 0), -waterY + 0.04);
    plane.applyMatrix4(virtualCam.matrixWorldInverse);
    clipPlane.set(plane.normal.x, plane.normal.y, plane.normal.z, plane.constant);
    const proj = virtualCam.projectionMatrix;
    if (isWebGPU) {
      // WebGPU / reversed-Z [0,1]: the near corner in clip space maps z=0.
      q.x = (Math.sign(clipPlane.x) + proj.elements[8]) / proj.elements[0];
      q.y = (Math.sign(clipPlane.y) + proj.elements[9]) / proj.elements[5];
      q.z = -1.0;
      q.w = proj.elements[10] / proj.elements[14];
      const dotCQ = clipPlane.dot(q);
      if (Math.abs(dotCQ) > 1e-4) {
        clipPlane.multiplyScalar(1.0 / dotCQ);
        proj.elements[2] = clipPlane.x;
        proj.elements[6] = clipPlane.y;
        proj.elements[10] = clipPlane.z;
        proj.elements[14] = clipPlane.w;
      }
    } else {
      // OpenGL [-1,1] clip depth (original Lengyel formulation).
      q.x = (Math.sign(clipPlane.x) + proj.elements[8]) / proj.elements[0];
      q.y = (Math.sign(clipPlane.y) + proj.elements[9]) / proj.elements[5];
      q.z = -1.0;
      q.w = (1.0 + proj.elements[10]) / proj.elements[14];
      const dotCQ = clipPlane.dot(q);
      if (Math.abs(dotCQ) > 1e-4) {
        clipPlane.multiplyScalar(2.0 / dotCQ);
        proj.elements[2] = clipPlane.x;
        proj.elements[6] = clipPlane.y;
        proj.elements[10] = clipPlane.z + 1.0;
        proj.elements[14] = clipPlane.w;
      }
    }

    viewProjection.multiplyMatrices(proj, virtualCam.matrixWorldInverse);

    const prevTarget = renderer.getRenderTarget();
    const prevAutoUpdate = renderer.shadowMap?.autoUpdate ?? false;
    const prevWaterVis = waterMesh ? waterMesh.visible : false;
    const prevHidden = hiddenObjects.map(o => o ? o.visible : false);

    if (waterMesh) waterMesh.visible = false;
    for (const o of hiddenObjects) if (o) o.visible = false;
    if (renderer.shadowMap) renderer.shadowMap.autoUpdate = false;

    try {
      renderer.setRenderTarget(target);
      renderer.clear();
      renderer.render(scene, virtualCam);
      active = true;
    } finally {
      renderer.setRenderTarget(prevTarget);
      if (renderer.shadowMap) renderer.shadowMap.autoUpdate = prevAutoUpdate;
      if (waterMesh) waterMesh.visible = prevWaterVis;
      for (let i = 0; i < hiddenObjects.length; i++) {
        if (hiddenObjects[i]) hiddenObjects[i].visible = prevHidden[i];
      }
    }
    return true;
  }

  return {
    get texture() { return target.texture; },
    get viewProjection() { return viewProjection; },
    get active() { return active; },
    reset() { active = false; },
    render,
    dispose() { target.dispose(); }
  };
}
