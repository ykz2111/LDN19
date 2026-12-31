// Loaded only when a GPU adapter is available. Keep the same scene graph,
// animation clocks and material uniforms on both backends.
import * as THREE from 'three';
import { WebGPURenderer, PMREMGenerator, RenderPipeline, MeshStandardNodeMaterial,
  MeshBasicNodeMaterial, AdditiveBlending } from 'three/webgpu';
import { pass, mrt, output, velocity, rtt, uniform, texture, varying, instanceIndex, vec2, vec3, vec4, uv,
  attribute, cameraPosition, positionWorld, uniformArray, Fn, Loop, If, float,
  cameraViewMatrix, modelWorldMatrix, positionLocal, normalView, positionViewDirection,
  mix, luminance, pow, max, min, dot, reflect, clamp, normalize, abs, exp, smoothstep,
  floor, fract, sin, cos, refract, sign, sqrt, step, select, length } from 'three/tsl';
import { traa } from 'three/addons/tsl/display/TRAANode.js';
import { bloom } from 'three/addons/tsl/display/BloomNode.js';
import { nativeAtmosphere, weatherNode } from './weatherNodes.js';
import { nativeLighting } from './nativeLighting.js';
import { nativeGrade } from './nativeGrade.js';
import { worldEcology } from './ecology.js';

function waterNode(u) {
  const water = new MeshStandardNodeMaterial({roughness:.18,metalness:.28});
  const clock = uniform(0).onRenderUpdate(() => u.uTime.value);
  const world = modelWorldMatrix.mul(vec4(positionLocal,1)).xz;
  const rawShoreDist = attribute('aShoreDist','float');
  const shore = rawShoreDist.smoothstep(0,Math.max(.1,u.uShoreFade.value));
  const camDistXZ = world.distance(cameraPosition.xz);
  const distDamp = camDistXZ.smoothstep(260,720).oneMinus();
  const damp = shore.mul(distDamp);

  // ── Weather uniforms (needed early for wave damping) ──
  const rain = uniform(0).onRenderUpdate(() => u.uRain.value);
  const snow = uniform(0).onRenderUpdate(() => u.uSnow.value);
  const ice = uniform(0).onRenderUpdate(() => u.uIce.value);
  const wind = uniform(1).onRenderUpdate(() => u.uWind.value);
  const evening = uniform(0).onRenderUpdate(() => u.uEvening.value);
  const macroAmpScale = uniform(1).onRenderUpdate(() => u.uMacroAmpScale.value);
  const snowCalm = float(1).sub(snow.mul(0.55).smoothstep(0.1, 0.9));

  // ── Macro Gerstner waves (vertex displacement + fragment slope) ──
  let displacement = vec3(0), slope = vec2(0), macroCrest = float(0), curvature = float(0);
  for (const [i,wave] of u.uMacroWaves.value.entries()) {
    const {x:q,y:k,z:omega} = u.uMacroParams.value[i];
    const direction = vec2(wave.x,wave.y);
    const phase = world.dot(direction).mul(k).sub(clock.mul(omega));
    const s = sin(phase), c = cos(phase);
    const a = float(wave.z);
    displacement = displacement.add(vec3(direction.x.mul(q*wave.z).mul(c), a.mul(s), direction.y.mul(q*wave.z).mul(c)));
    const ka = float(k * wave.z);
    slope = slope.add(direction.mul(ka).mul(c));
    macroCrest = macroCrest.add(max(0, s).mul(ka));
    curvature = curvature.add(float(k).mul(ka).mul(s));
  }
  water.positionNode = positionLocal.add(displacement.mul(damp).mul(macroAmpScale));

  // ── Micro capillary waves (footprint-filtered) ──
  const footprint = positionWorld.xz.fwidth().length().max(camDistXZ.mul(0.0008));
  const microScale = float(0.45).add(shore.mul(0.55)).mul(rain.mul(0.45).add(0.65).add(wind.mul(0.35))).mul(snowCalm);
  const advected = positionWorld.xz.sub(uniform(u.uFlow.value).mul(clock));
  let ripple = vec2(0), unresolvedVar = float(0);
  for (const [i,wave] of u.uMicroWaves.value.entries()) {
    const {y:k,z:omega} = u.uMicroParams.value[i];
    const d = vec2(wave.x,wave.y);
    const atten = footprint.mul(k).smoothstep(0,1.35).oneMinus();
    const ka = float(k * wave.z);
    unresolvedVar = unresolvedVar.add(ka.mul(ka).mul(0.5).mul(float(1).sub(atten)));
    const phase = advected.dot(d).mul(k).sub(clock.mul(omega));
    const kaEff = ka.mul(atten);
    ripple = ripple.add(d.mul(phase.cos()).mul(kaEff));
    curvature = curvature.add(float(k).mul(kaEff).mul(sin(phase)));
  }

  // ── Kelvin wakes (boats / swans / ducks) ──
  const sources = uniformArray(u.uWakePosDir.value), wakes = uniformArray(u.uWakeParam.value);
  const wake = Fn(() => {
    const gradient = vec2(0).toVar(), foam = float(0).toVar();
    Loop(u.uWakeParam.value.length,({i}) => {
      const p = wakes.element(i), boat = sources.element(i);
      If(p.w.greaterThan(.001),() => {
        const relative = positionWorld.xz.sub(boat.xy);
        const right = vec2(boat.w.negate(),boat.z);
        const x = relative.dot(right), z = relative.dot(boat.zw).negate();
        const edge = x.abs().sub(p.y.mul(.72)).sub(z.mul(.36));
        const trail = z.smoothstep(0,p.y).mul(z.div(p.z).smoothstep(.35,1).oneMinus()).mul(p.w);
        const arm = edge.div(p.y).pow2().negate().exp().mul(trail);
        const phase = edge.mul(2.8).sub(p.x.mul(clock).mul(1.6));
        const wakeAtten = footprint.mul(2.8).smoothstep(0,1.4).oneMinus();
        gradient.addAssign(right.mul(x.sign()).mul(phase.cos()).mul(arm).mul(.24).mul(wakeAtten));
        // Stern foam trail behind craft.
        const sternW = p.y.mul(float(0.55).add(float(0.75).mul(z.div(p.z).clamp(0,1))));
        const sternMask = x.mul(x).div(max(0.15, sternW.mul(sternW))).negate().exp()
          .mul(z.div(p.z).smoothstep(0.08,0.65).oneMinus())
          .mul(z.smoothstep(p.y.mul(-0.2), p.y.mul(0.4)));
        foam.addAssign(sternMask.mul(0.75).add(sin(phase).max(0).mul(arm).mul(0.45)).mul(p.w));
      });
    });
    return vec3(gradient,foam);
  })();

  // ── Compose world-space normal ──
  const macroDamp = damp.mul(macroAmpScale).mul(snowCalm);
  const total = slope.mul(macroDamp).add(ripple.mul(microScale)).add(wake.xy);
  const worldNormal = vec3(total.x.negate(), max(0.25, float(1.0).sub(total.y.abs())), total.y.negate()).normalize();
  water.normalNode = cameraViewMatrix.mul(vec4(worldNormal, 0)).xyz.normalize();

  // ── View geometry ──
  const viewVecW = cameraPosition.sub(positionWorld);
  const viewDistW = viewVecW.length();
  const V = viewVecW.div(max(viewDistW, 0.001));
  const ndv = clamp(abs(dot(worldNormal, V)), 0.02, 1.0);

  // ── Dielectric Fresnel (η = 1/1.333) ──
  const eta = float(1.0 / 1.333);
  const f0 = float((1.0 - 1.0/1.333) / (1.0 + 1.0/1.333));
  const f0sq = f0.mul(f0);
  const fresnel = f0sq.add(float(1).sub(f0sq).mul(pow(float(1).sub(ndv), 5)));

  // ── Analytic sky reflection ──
  const reflDir = reflect(V.negate(), worldNormal);
  const reflDirUp = vec3(reflDir.x, abs(reflDir.y), reflDir.z);
  const reflElev = clamp(reflDirUp.y, 0.0, 1.0);
  const skyHorizon = uniform(u.uSkyHorizon.value);
  const skyZenith = uniform(u.uSkyZenith.value);
  const sunDir = uniform(u.uSunDir.value);
  const sunCol = uniform(u.uSunColor.value);
  const sunInt = uniform(2.5).onRenderUpdate(() => u.uSunIntensity.value);
  const analyticSky = mix(skyHorizon, skyZenith, pow(reflElev, 0.52));
  // Sun aureole in reflection
  const mu = max(0, dot(normalize(reflDirUp), normalize(sunDir)));
  const glowPow = select(evening.greaterThan(0.5), float(28), float(12));
  const reflSky = analyticSky.add(sunCol.mul(sunInt.mul(0.08)).mul(pow(mu, glowPow)));

  // ── Planar mirror reflection (when available) ──
  // Create a 1x1 placeholder; swap to the reflector's render-target texture
  // each frame inside the hasPlanar onRenderUpdate (which fires every frame).
  const placeholderTex = new THREE.DataTexture(new Uint8Array([128,128,128,255]),1,1);
  placeholderTex.needsUpdate = true;
  const planarTexNode = texture(placeholderTex);
  const hasPlanar = uniform(0).onRenderUpdate(() => {
    const t = u.tPlanarReflect.value;
    if (t && planarTexNode.value !== t) planarTexNode.value = t;
    return u.uHasPlanar.value;
  });
  const reflVP = uniform(u.uReflectVP.value);
  const planarDistort = uniform(u.uPlanarDistort.value);

  const reflectionColor = Fn(() => {
    const result = reflSky.toVar();
    If(hasPlanar.greaterThan(0.5), () => {
      const flatPos = vec4(positionWorld, 1);
      const reflClipFlat = reflVP.mul(flatPos);
      If(reflClipFlat.w.greaterThan(0.01), () => {
        const baseUV = reflClipFlat.xy.div(reflClipFlat.w).mul(0.5).add(0.5);
        const flatRefl = reflect(V.negate(), vec3(0,1,0));
        const waveRefl = reflect(V.negate(), worldNormal);
        const waveReflUp = vec3(waveRefl.x, max(waveRefl.y, 0.02), waveRefl.z);
        const wavePull = float(0.35).add(shore.mul(0.65)).mul(float(0.35).add(distDamp.mul(0.65)));
        const deltaRefl = waveReflUp.sub(flatRefl).mul(planarDistort.mul(18).mul(clamp(viewDistW.mul(0.04),0.5,4)).mul(wavePull));
        const offsetPos = vec4(positionWorld.add(vec3(deltaRefl.x, 0, deltaRefl.z)), 1);
        const reflClip = reflVP.mul(offsetPos);
        const rawUV = select(reflClip.w.greaterThan(0.01), reflClip.xy.div(reflClip.w).mul(0.5).add(0.5), baseUV);
        const offsetUV = rawUV.sub(baseUV);
        const offsetLen = length(offsetUV);
        const clampedOffset = select(offsetLen.greaterThan(0.055), offsetUV.mul(float(0.055).div(offsetLen)), offsetUV);
        const reflUV = baseUV.add(clampedOffset);
        const edgeMargin = min(min(reflUV.x, float(1).sub(reflUV.x)), min(reflUV.y, float(1).sub(reflUV.y)));
        const valid = edgeMargin.smoothstep(0.004, 0.065);
        const planarSample = planarTexNode.sample(clamp(reflUV, vec2(0.002), vec2(0.998)));
        result.assign(mix(reflSky, planarSample.rgb, valid));
      });
    });
    return result;
  })();

  // ── Beer-Lambert absorption + refracted bed ──
  const absorption = uniform(u.uAbsorption.value);
  const scatterColor = uniform(u.uScatterColor.value);
  const bedTint = uniform(u.uBedTint.value);
  const bedDepthMin = uniform(u.uBedDepthMin.value);
  const bedDepthMax = uniform(u.uBedDepthMax.value);
  const bedShelf = uniform(u.uBedShelf.value);
  const causticStrength = uniform(u.uCausticStrength.value);

  const edgeDist = max(0, rawShoreDist);
  const depthRatio = edgeDist.div(bedShelf).smoothstep(0, 1);
  const bedDepth = mix(bedDepthMin, bedDepthMax, depthRatio);
  const T_refract = refract(V.negate(), worldNormal, eta);
  const pathLen = bedDepth.div(max(abs(T_refract.y), 0.18));
  const bedXZ = positionWorld.xz.add(T_refract.xz.mul(pathLen));

  // Procedural bed (value noise gravel/silt)
  const bedP = bedXZ.mul(0.38);
  const bedI = floor(bedP);
  const bedF = fract(bedP);
  const bedU = bedF.mul(bedF).mul(float(3).sub(bedF.mul(2)));
  // Inline hash for bed noise
  const bedH = (p2) => {
    const p3 = fract(vec3(p2.x, p2.y, p2.x).mul(0.1031));
    return fract(p3.x.add(p3.y).mul(p3.z.add(33.33)));
  };
  const bedNoise = mix(
    mix(bedH(bedI), bedH(bedI.add(vec2(1,0))), bedU.x),
    mix(bedH(bedI.add(vec2(0,1))), bedH(bedI.add(vec2(1,1))), bedU.x),
    bedU.y
  );
  const bedAlbedo = bedTint.mul(float(0.68).add(bedNoise.mul(0.52)));

  // Caustics from wave curvature (chromatic dispersion)
  const sunBlurRadius = float(0.004625).mul(bedDepth);
  const causticBlur = float(1).div(float(1).add(sunBlurRadius.mul(18)));
  const dispShift = float(0.065).mul(causticBlur).mul(bedDepth.smoothstep(2.6, 0.15));
  const focusR = clamp(float(1).add(curvature.add(dispShift.mul(0.45)).mul(0.36).mul(causticBlur)), 0.25, 2.8);
  const focusG = clamp(float(1).add(curvature.mul(0.36).mul(causticBlur)), 0.25, 2.8);
  const focusB = clamp(float(1).add(curvature.sub(dispShift.mul(0.45)).mul(0.36).mul(causticBlur)), 0.25, 2.8);
  const causticRGB = vec3(
    pow(max(0, focusR.sub(0.92)), 1.6),
    pow(max(0, focusG.sub(0.92)), 1.6),
    pow(max(0, focusB.sub(0.92)), 1.6)
  ).mul(causticStrength);
  const causticDepthFade = exp(bedDepth.mul(-0.85)).mul(viewDistW.smoothstep(45, 140).oneMinus());
  const sunElev = max(sunDir.y, 0.05);
  const bedDirect = sunCol.mul(sunInt.mul(0.24).mul(sunElev)).mul(vec3(1).add(causticRGB.mul(causticDepthFade.mul(2.35))));
  const bedAmbient = mix(skyHorizon, skyZenith, 0.35).mul(0.22);
  const bedLit = bedAlbedo.mul(bedDirect.add(bedAmbient));

  // Beer-Lambert transmittance
  const transmittance = exp(absorption.negate().mul(pathLen));
  const bodyInscatter = scatterColor.mul(mix(skyHorizon, skyZenith, 0.45).mul(0.54).add(sunCol.mul(sunInt.mul(0.085).mul(sunElev))));
  const transmittedBody = bedLit.mul(transmittance).add(bodyInscatter.mul(vec3(1).sub(transmittance)));

  // ── Beckmann sun glint with slope-variance widening ──
  const horizonVar = viewDistW.smoothstep(110, 620).mul(0.014);
  const baseRoughness = uniform(u.uBaseRoughness.value);
  const dNx = worldNormal.fwidth();
  const screenVar = dot(dNx, dNx).mul(0.25);
  const a2 = clamp(baseRoughness.mul(baseRoughness).add(unresolvedVar.mul(0.92)).add(horizonVar).add(screenVar).add(rain.mul(0.006)), 0.0001, 0.95);
  const H = normalize(V.add(normalize(sunDir)));
  const nh = max(dot(worldNormal, H), 0);
  const nl = max(dot(worldNormal, normalize(sunDir)), 0);
  const c2 = max(nh.mul(nh), 0.0001);
  const tan2 = float(1).sub(c2).div(c2);
  const D = exp(tan2.negate().div(a2)).div(float(Math.PI).mul(a2).mul(c2).mul(c2));
  const vis = float(0.5).div(
    nl.mul(sqrt(ndv.mul(ndv).mul(float(1).sub(a2)).add(a2)))
    .add(ndv.mul(sqrt(nl.mul(nl).mul(float(1).sub(a2)).add(a2))))
    .add(0.0001)
  );
  const Fh = f0sq.add(float(1).sub(f0sq).mul(pow(float(1).sub(max(dot(H, V), 0)), 5)));
  const sunGlint = sunCol.mul(sunInt.mul(0.72)).mul(min(D.mul(vis).mul(Fh).mul(nl), 16));

  // ── Subsurface crest scatter ──
  const sssHalf = normalize(sunDir.negate().add(worldNormal.mul(0.48)));
  const crestScatter = pow(max(0, dot(V, sssHalf)), 3.2)
    .mul(macroCrest.mul(0.25).add(macroCrest).smoothstep(0.01, 0.14));
  const crestGlow = scatterColor.mul(sunCol).mul(sunInt.mul(0.42).mul(crestScatter))
    .mul(viewDistW.smoothstep(120, 420).oneMinus());

  // ── Fresnel blend ──
  const waterColor = mix(transmittedBody, reflectionColor, fresnel).add(sunGlint).add(crestGlow);

  // ── Shore foam + wake foam ──
  const foamThreshold = uniform(u.uFoamThreshold.value);
  const shoreFoamWidth = uniform(u.uShoreFoamWidth.value);
  const shoreBand = edgeDist.smoothstep(0.02, 0.14).mul(edgeDist.smoothstep(shoreFoamWidth, 0.14));
  const shoreContact = shoreBand.mul(float(0.22).add(macroCrest.mul(0.55)).add(wind.mul(0.20)));
  const crestMetric = macroCrest.mul(1.15).add(shoreContact).add(wake.z);
  // Simple noise for foam breakup
  const foamP = positionWorld.xz.mul(0.85);
  const foamI = floor(foamP);
  const foamF = fract(foamP);
  const foamU = foamF.mul(foamF).mul(float(3).sub(foamF.mul(2)));
  const foamNoise = mix(
    mix(bedH(foamI), bedH(foamI.add(vec2(1,0))), foamU.x),
    mix(bedH(foamI.add(vec2(0,1))), bedH(foamI.add(vec2(1,1))), foamU.x),
    foamU.y
  );
  const foam = crestMetric.mul(float(0.45).add(foamNoise.mul(0.85))).sub(foamThreshold).div(0.42).smoothstep(0, 1)
    .mul(viewDistW.smoothstep(180, 650).oneMinus())
    .mul(float(1).sub(snow.mul(0.85).smoothstep(0.1, 0.8)));
  const foamLit = mix(vec3(0.55, 0.62, 0.68), vec3(0.92, 0.95, 0.97), 0.5)
    .mul(mix(skyHorizon, vec3(1), 0.35).mul(select(evening.greaterThan(0.5), float(0.35), float(0.85)))
    .add(sunCol.mul(sunInt.mul(0.14))));
  const foamed = mix(waterColor, foamLit, clamp(foam.mul(0.78), 0, 0.85));

  // ── Shoreline meniscus shadowing ──
  const meniscus = mix(0.76, 1.0, edgeDist.smoothstep(0, 0.18));
  const shadedWater = foamed.mul(meniscus);

  // ── Winter ice skim ──
  const iceCol = mix(vec3(0.58, 0.68, 0.76), vec3(0.82, 0.88, 0.94), 0.5)
    .mul(select(evening.greaterThan(0.5), float(0.42), float(0.9)));
  const iceNoise = bedH(positionWorld.xz.mul(0.55));
  const iceBand = edgeDist.smoothstep(ice.mul(4.2), 0.3).mul(iceNoise.add(ice.mul(0.35)).smoothstep(0.32, 0.68));
  const iced = mix(shadedWater, iceCol, select(ice.greaterThan(0.15), clamp(iceBand.mul(0.68), 0, 0.72), float(0)));

  // ── Smooth shoreline alpha ──
  const edgeAlpha = rawShoreDist.smoothstep(0, 0.05);

  water.colorNode = max(iced, vec3(0));
  water.opacityNode = edgeAlpha;
  water.transparent = false;
  water.depthWrite = true;
  return water;
}

function seasonalFoliageNode(source) {
  const kind = source.userData.seasonalKind;
  const uEco = worldEcology.uniforms;
  const canopy = uniform(0).onRenderUpdate(() => uEco.uCanopy.value);
  const freshness = uniform(0).onRenderUpdate(() => uEco.uFreshness.value);
  const senescence = uniform(0).onRenderUpdate(() => uEco.uSenescence.value);
  const mat = new MeshStandardNodeMaterial({
    map: source.map || null,
    roughness: source.roughness ?? 0.66,
    metalness: 0,
    side: source.side,
    vertexColors: !!source.vertexColors,
    alphaTest: source.alphaTest || 0
  });
  mat.alphaTestNode = uniform(0).onRenderUpdate(() => source.alphaTest || 0);
  // Supplying colorNode bypasses the standard map path. Preserve both the
  // silhouette alpha and the neutral vein texture when adding seasonal pigment.
  const texel=source.map ? texture(source.map) : vec4(1);
  mat.opacityNode=texel.a.mul(uniform(0).onRenderUpdate(()=>source.opacity));
  mat.colorNode=texel.rgb.mul(uniform(source.color));
  const growing=uniform(0).onRenderUpdate(()=>uEco.uGrowing.value);
  const hasAnchor=!!source.userData.seasonalHasAnchor;
  const anchor=hasAnchor ? attribute('aLeafAnchor','vec4') : vec4(0,0,0,.35);
  const rank=anchor.w;
  const amount=kind==='blossom' ? uniform(0).onRenderUpdate(()=>uEco.uBlossom.value)
    : kind==='summerBloom' ? uniform(0).onRenderUpdate(()=>uEco.uSummerBloom.value) : canopy;
  const buds=amount.sub(rank.mul(.42)).div(.44).clamp(0,1);
  const mature=amount.smoothstep(rank.sub(.03),rank.add(.07));
  const size=kind==='leaf' ? mix(mature,buds,growing) : buds;
  const wind=uniform(source.userData.seasonalWind.value).onRenderUpdate(()=>source.userData.seasonalWind.value);
  const phase=positionLocal.x.mul(1.7).add(positionLocal.z).add(positionLocal.y.mul(.7));
  const flex=hasAnchor ? uv().y : positionLocal.sub(anchor.xyz).length().mul(2.5).clamp(0,1);
  const sway=phase.add(wind.x.mul(3.2)).sin().mul(wind.y).mul(flex).mul(size);
  mat.positionNode=mix(anchor.xyz,positionLocal,size).add(vec3(sway.mul(.014),0,sway.mul(.007)));
  if (kind === 'leaf') {
    const seed = varying(modelWorldMatrix.element(3).x.add(instanceIndex.toFloat().mul(12.9898)).sin().mul(43758.5453).fract());
    const summer = mix(vec3(0.20, 0.40, 0.14), vec3(0.35, 0.54, 0.21), seed);
    const spring = mix(vec3(0.44, 0.71, 0.23), vec3(0.60, 0.80, 0.30), seed);
    const autumn = mix(vec3(0.83, 0.60, 0.20), vec3(0.78, 0.34, 0.15), seed);
    const frost = vec3(0.40, 0.29, 0.18);
    const dead = canopy.smoothstep(0.06, 0.52).oneMinus().mul(senescence);
    const pigment = mix(mix(summer, spring, freshness), mix(autumn, frost, dead), senescence).mul(1.38);
    mat.colorNode = texel.rgb.mul(pigment);
  }
  return mat;
}

function shaderNode(source) {
  const u = source.uniforms;
  if (u.uMacroWaves) return waterNode(u);
  if (u.strength && u.tint) {
    const beam = new MeshBasicNodeMaterial({transparent:true,depthWrite:false,blending:AdditiveBlending});
    beam.colorNode = uniform(u.tint.value);
    beam.opacityNode = normalView.dot(positionViewDirection).abs().mul(uv().y.pow2())
      .mul(uniform(0).onRenderUpdate(() => u.strength.value));
    return beam;
  }
  return weatherNode(source);
}

export async function createNativeRenderer(options) {
  const renderer = new WebGPURenderer({...options,antialias:false});
  await renderer.init();
  if (!renderer.backend.isWebGPUBackend) {
    renderer.dispose();
    throw new Error('No native GPU adapter');
  }
  renderer.EnvironmentGenerator = PMREMGenerator;
  renderer.createPipeline = () => createPipeline(renderer);
  const converted = new WeakMap();
  // Override renderObject itself rather than setRenderObjectFunction: the TSL
  // RTT/TAA/GTAO passes temporarily clear the render-object hook while a nested
  // PassNode renders the scene, which would otherwise leak raw ShaderMaterials
  // into the NodeBuilder.
  const renderObject = renderer.renderObject.bind(renderer);
  renderer.renderObject = function(object,scene,camera,geometry,material,group,lights,clip,id) {
    if (material?.isShaderMaterial || material?.userData?.seasonalKind) {
      const source = material;
      if (!converted.has(source)) {
        const node = source.userData.seasonalKind ? seasonalFoliageNode(source) : shaderNode(source);
        if (!node) throw new Error(`Missing node material: ${source.name}`);
        converted.set(source,node);
        source.addEventListener('dispose',() => node.dispose());
      }
      material = converted.get(source);
    }
    return renderObject(object,scene,camera,geometry,material,group,lights,clip,id);
  };
  return renderer;
}

function createPipeline(renderer) {
  let graph, profile, scale = 1, frames = 0, view = 'final';
  function build(scene,camera) {
    const world = pass(scene,camera,{samples:0});
    world.setMRT(mrt({output,velocity}));
    const vectors = world.getTextureNode('velocity');
    const lighting = nativeLighting(renderer,world,scene,camera);
    const air = nativeAtmosphere(world,scene,camera,lighting.color);
    const beauty = rtt(vec4(air.color.rgb,1));
    const temporal = traa(beauty,world.getTextureNode('depth'),vectors,camera);
    // Reject history on changing emission, glass and subpixel highlights even
    // when the surface and its motion vector have not moved.
    const now = beauty.rgb, history = temporal.rgb;
    const change = luminance(now.sub(history).abs()).div(luminance(now).add(.12));
    const resolved = mix(history,now,change.smoothstep(.15,.65));
    const glare = bloom(resolved,.08,.54,1.7);
    const film = rtt(vec4(resolved.add(glare.rgb),1));
    const grade = nativeGrade(renderer,film);
    const outputs = {final:grade.color,lighting:world.getTextureNode('output'),history:temporal,
      velocity:vec3(vectors.xy.abs().mul(30),0),bloom:glare,pregrade:resolved};
    const pipeline = new RenderPipeline(renderer,outputs[view]);
    pipeline.outputColorTransform = view === 'final';
    return {scene,camera,world,beauty,temporal,lighting,air,grade,glare,pipeline,outputs,
      dispose() {
        for (const pass of [pipeline,grade,film,glare,temporal,beauty,lighting,world]) pass.dispose();
      }};
  }
  function reset() {
    frames = 0;
    graph?.temporal.setSize(1,1);
  }
  const views = ['final','lighting','history','velocity','bloom','pregrade'];
  return {
    views, reset,
    get finish() { return graph?.grade; },
    setView(name) {
      view = views.includes(name) ? name : 'final';
      if (graph) {
        graph.pipeline.outputNode = graph.outputs[view];
        graph.pipeline.outputColorTransform = view === 'final';
        graph.pipeline.needsUpdate = true;
      }
      reset();
    },
    setQuality(next) { profile = next; },
    setRenderScale(next) { scale = next; },
    setSize: reset, // PassNode and RTTNode follow the physical drawing buffer.
    get diagnostics() { return {backend:'webgpu',frames,scale,view,bloom:profile.bloom,
      width:graph?.world.renderTarget.width,height:graph?.world.renderTarget.height}; },
    render(scene,camera,dt) {
      if (graph?.scene !== scene || graph.camera !== camera) {
        graph?.dispose();
        graph = build(scene,camera);
      }
      const {world,beauty,lighting,air,grade,glare,pipeline} = graph;
      world.setResolutionScale(scale);
      beauty.setResolutionScale(scale);
      glare.strength.value = profile.bloom ? (scene.userData.environment?.evening ? .13 : .065) : 0;
      lighting.update(profile, scale);
      air.update(dt);
      grade.update(scene,dt);
      air.begin();
      try { pipeline.render(); frames++; } finally { air.end(); }
    },
    dispose() { graph?.dispose(); graph = null; }
  };
}
