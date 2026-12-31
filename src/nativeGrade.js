// WebGPU final stage: white balance, exposure with asymmetric eye adaptation
// driven by a 64x36 luminance meter readback, contrast and a light film grade.
// The RenderPipeline applies AgX and sRGB after this node.
import * as THREE from 'three/webgpu';
import {
  float, vec3, vec4, uniform, uv, luminance, log2, max, min, mix, pow, smoothstep,
  clamp
} from 'three/tsl';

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

export function nativeGrade(renderer, film) {
  const settings = { adaptation: .24, compensation: 0, contrast: 1.025, grade: .85 };
  const diagnostics = { luminance: null, targetEV: 0, eyeEV: 0, exposure: 1, pending: false, levels: 1 };
  const exposure = uniform(1);
  const balance = uniform(new THREE.Vector3());
  const contrast = uniform(settings.contrast);
  let untilMeter = 0;

  // Meter pass: 64x36 RGBA8 luminance samples of the film target.
  const meter = new THREE.RenderTarget(64, 36, {
    depthBuffer: false, generateMipmaps: false,
    minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter
  });
  const pixels = new Uint8Array(64 * 36 * 4);
  const meterScene = new THREE.Scene();
  const meterCamera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const meterMaterial = new THREE.MeshBasicNodeMaterial({ depthTest: false, depthWrite: false });
  const meterUV = uv();
  const filmRgb = film.sample(meterUV).rgb;
  const y = luminance(filmRgb);
  const stops = log2(max(y, float(1 / 1024)));
  const d0 = meterUV.sub(0.5);
  const centre = float(1.0).sub(smoothstep(0.015, 0.42, d0.dot(d0)).mul(0.8));
  const weight = centre
    .mul(mix(0.12, 1.0, smoothstep(-10.0, -6.0, stops)))
    .mul(mix(1.0, 0.2, smoothstep(0.0, 3.0, stops)));
  meterMaterial.colorNode = vec4(stops.add(10.0).div(15.0), weight, 0.0, 1.0);
  const meterMesh = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), meterMaterial);
  meterMesh.frustumCulled = false;
  meterScene.add(meterMesh);
  let meterBroken = false;

  // Scene-linear colour grade before AgX. Contrast pivots about middle grey,
  // with subtle filmic warm highlights / cool shadows instead of a global tint.
  const c = film.sample(uv()).rgb;
  const gradeStrength = uniform(settings.grade);
  const balanced = c.add(c.mul(vec3(1.0, 1.0, 1.0).sub(c).mul(balance.mul(2.0))));
  const exposed = balanced.mul(exposure);
  const graded = exposed.mul(pow(max(luminance(exposed), 0.001).div(0.18), contrast.sub(1.0)));
  const gradedY = luminance(graded);
  const warmHigh = graded.mul(mix(vec3(0.985, 1.0, 1.025), vec3(1.038, 1.0, 0.928), smoothstep(0.12, 0.72, gradedY)));
  const coolShadow = mix(warmHigh, warmHigh.mul(vec3(0.92, 0.985, 1.08)), float(1.0).sub(smoothstep(0.0, 0.34, gradedY)).mul(0.55));
  const splitGraded = mix(graded, coolShadow, gradeStrength);
  const splitY = luminance(splitGraded);
  const outRgb = mix(vec3(splitY), splitGraded, 1.09);
  const color = vec4(max(outRgb, 0.0), 1.0);

  async function measure() {
    if (meterBroken) return;
    diagnostics.pending = true;
    try {
      const previous = renderer.getRenderTarget();
      renderer.setRenderTarget(meter);
      renderer.render(meterScene, meterCamera);
      renderer.setRenderTarget(previous);
      const data = await renderer.readRenderTargetPixelsAsync(meter, 0, 0, 64, 36);
      const result = data || pixels;
      let sum = 0;
      let total = 0;
      for (let i = 0; i < result.length; i += 4) {
        sum += result[i] * result[i + 1];
        total += result[i + 1];
      }
      if (total > 0) diagnostics.luminance = 2 ** ((sum / total) * (15 / 255) - 10);
    } catch (error) {
      meterBroken = true;
      console.warn('WebGPU eye adaptation meter unavailable', error);
    } finally {
      diagnostics.pending = false;
    }
  }

  function update(scene, dt) {
    const frameDt = Number.isFinite(dt) && dt > 0 ? dt : 1 / 60;
    const { environment, closeInterior } = scene.userData;
    whiteBalance(balance.value, environment, closeInterior);
    contrast.value = settings.contrast;
    untilMeter -= frameDt;
    if (settings.adaptation && !meterBroken && !diagnostics.pending && untilMeter <= 0) {
      void measure();
      untilMeter = 0.15;
    }
    if (settings.adaptation && diagnostics.luminance) {
      const grey = diagnostics.luminance * renderer.toneMappingExposure;
      diagnostics.targetEV = THREE.MathUtils.clamp(
        Math.log2(0.18 / grey) * settings.adaptation, -0.5, 0.55);
      const tau = diagnostics.targetEV < diagnostics.eyeEV ? 0.26 : 1.05;
      diagnostics.eyeEV += (diagnostics.targetEV - diagnostics.eyeEV) * -Math.expm1(-frameDt / tau);
    } else {
      diagnostics.eyeEV = diagnostics.targetEV = 0;
    }
    const factor = 2 ** (settings.compensation + diagnostics.eyeEV);
    exposure.value = factor;
    diagnostics.exposure = renderer.toneMappingExposure * factor;
  }

  return {
    color,
    settings,
    diagnostics,
    update,
    dispose() {
      meter.dispose();
      meterMaterial.dispose();
      meterMesh.geometry.dispose();
    }
  };
}
