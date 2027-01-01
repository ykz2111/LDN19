// WebGPU (TSL) counterparts of the WebGL2 sky, precipitation, leaf and beam
// shaders. WebGPURenderer cannot compile GLSL ShaderMaterial instances, so
// nativeRenderer swaps each one for the NodeMaterial built here.
import * as THREE from 'three/webgpu';
import {
  attribute, cameraPosition, cameraProjectionMatrix, cameraViewMatrix, cos, dot,
  exp, float, fract, fwidth, getViewPosition, instanceIndex, length, max, min, mix,
  mod, normalize, positionLocal, pow, screenCoordinate, screenUV, select, sin, smoothstep, sqrt,
  texture, texture3D, uniform, uv, varying, vec2, vec3, vec4, If, Fn, Loop
} from 'three/tsl';
import { cloudBase, cloudDepth, cloudPeriod, rayleigh } from './atmosphereFields.js';
import { atmosphereState } from './atmosphere.js';

const live = (holder, fallback = 0) => uniform(fallback).onRenderUpdate(() => holder.value);
const vectorUniform = holder => uniform(holder.value);

function shelterMask(world, shelter, shelterHeight) {
  const edge = world.xz.sub(shelter.xy).abs().sub(shelter.zw);
  return select(shelter.z.greaterThan(0),smoothstep(.04,.38,max(max(edge.x,edge.y),world.y.sub(shelterHeight))),float(1));
}

function snowNode(source) {
  const u = source.uniforms;
  const clock = live(u.clock);
  const shade = live(u.shade, 1);
  const ground = live(u.ground, 0);
  const shelterHeight = live(u.shelterHeight, 1e6);
  const wind = vectorUniform(u.wind);
  const shelter = vectorUniform(u.shelter);
  const seed = attribute('fallSeed', 'vec3');
  const grain = fract(seed.x.mul(37.31).add(seed.z.mul(71.27)));
  const phase = seed.y.mul(1.83).add(seed.x);
  const drift = sin(clock.mul(.65).add(phase));
  const p = vec3(
    seed.x.add(wind.x.mul(.62).mul(clock))
      .add(drift.mul(float(.87).sub(grain.mul(.48))))
      .add(sin(clock.mul(1.55).add(seed.z)).mul(.27)),
    seed.y.add(float(-.48).sub(grain.mul(.81)).mul(clock))
      .add(sin(clock.mul(1.9).add(phase)).mul(.09)),
    seed.z.add(wind.y.mul(.62).mul(clock))
      .add(cos(clock.mul(1.2).add(phase)).mul(.28))
  );
  const span = vec3(24, 14, 24);
  const offset = mod(p.sub(cameraPosition).add(span.mul(.5)), span).sub(span.mul(.5)).toVar();
  const world = offset.add(cameraPosition).toVar();
  const size = float(.013).add(grain.mul(grain).mul(.032));
  const eye = cameraViewMatrix.mul(vec4(offset, 0)).xyz
    .add(vec3(positionLocal.x.mul(size).mul(drift.mul(.14).add(.86)),positionLocal.y.mul(size),0));
  const d = length(offset);
  const mask = shelterMask(world,shelter,shelterHeight)
    .mul(shelterMask(world,vectorUniform(u.secondRoof),live(u.secondHeight)));
  let wash = float(0);
  for(const anchor of u.lanterns.value){
    const lamp=uniform(anchor), delta=lamp.xyz.sub(world);
    wash=wash.add(lamp.w.mul(smoothstep(-.4,1.2,delta.y)).div(dot(delta,delta).add(2)));
  }
  const lit = float(1).sub(exp(wash.negate()));
  const light = mix(vec3(.48,.62,.84),vec3(1),smoothstep(.67,1,shade)).add(vec3(1.7,.91,.29).mul(lit));
  const opacity = shade.mul(mask).mul(smoothstep(.85,2,d))
    .mul(float(1).sub(smoothstep(7,12,d))).mul(smoothstep(.045,.28,world.y.sub(ground)))
    .mul(float(.55).add(grain.mul(.42)).add(lit.mul(.36)))
    .mul(float(1).sub(smoothstep(5.5,7,offset.y.abs())));
  // Evaluate the soft edge per fragment: at all four vertices it is zero.
  const radial = float(1).sub(smoothstep(.12,.5,length(uv().sub(.5)))).mul(.94);
  const material = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false });
  material.name = 'LondonSnow·node';
  material.vertexNode = cameraProjectionMatrix.mul(vec4(eye,1));
  material.colorNode = varying(light);
  material.opacityNode = varying(opacity).mul(radial);
  return material;
}

function rainNode(source) {
  const u = source.uniforms;
  const clock = live(u.clock);
  const shade = live(u.shade, 1);
  const ground = live(u.ground, 0);
  const shelterHeight = live(u.shelterHeight, 1e6);
  const wind = vectorUniform(u.wind);
  const shelter = vectorUniform(u.shelter);
  const tail = attribute('tail', 'float');
  const p = positionLocal.add(vec3(2.4, -12.0, 0.9).mul(clock));
  const span = vec3(24, 14, 24);
  const rel = mod(p.sub(cameraPosition).add(span.mul(0.5)), span).sub(span.mul(0.5))
    .add(vec3(-0.2, 1.0, -0.075).mul(tail));
  const world = rel.add(cameraPosition).toVar();
  const d = length(rel);
  const eye = cameraViewMatrix.mul(vec4(rel, 0.0)).xyz;
  const clip = cameraProjectionMatrix.mul(vec4(eye, 1.0));
  const mask = shelterMask(world,shelter,shelterHeight)
    .mul(shelterMask(world,vectorUniform(u.secondRoof),live(u.secondHeight)));
  const opacity = shade.mul(mask)
    .mul(smoothstep(.85, 2, d))
    .mul(float(1.0).sub(smoothstep(7.0, 12.0, d)))
    .mul(smoothstep(.045,.28,world.y.sub(ground)))
    .mul(0.31);

  const material = new THREE.LineBasicNodeMaterial({ transparent: true, depthWrite: false });
  material.name = 'LondonRain·node';
  material.vertexNode = clip;
  material.colorNode = vec4(0.7, 0.82, 0.95, 1.0);
  material.opacityNode = varying(opacity);
  return material;
}

function leavesNode(source) {
  const u = source.uniforms;
  const clock = live(u.clock);
  const evening = live(u.evening, 0);
  const groundY = live(u.groundY, 0);
  const idx = float(instanceIndex);
  const seed = fract(idx.mul(0.618034));
  const speed = float(0.6).add(seed);
  const px = idx.mul(0.754878).fract().mul(18.0)
    .add(clock.mul(0.85).mul(speed)).toVar();
  const pz = idx.mul(0.56984).fract().mul(18.0)
    .add(clock.mul(0.27).add(sin(clock.mul(speed)))).toVar();
  const d = mod(vec2(px, pz).sub(cameraPosition.xz).add(9.0), 18.0).sub(9.0).toVar();
  const gust = max(0.0, sin(clock.mul(2.0).add(pz))).mul(max(0.0, cos(px)));
  const coord = uv().sub(0.5).toVar();
  const ang = px.mul(3.0).add(clock.mul(gust));
  const ca = cos(ang), sa = sin(ang);
  const ox = coord.x.mul(0.127).mul(ca).sub(coord.y.mul(0.068).mul(sa)).toVar();
  const oy = coord.x.mul(0.127).mul(sa).add(coord.y.mul(0.068).mul(ca)).toVar();
  const world = vec3(
    d.x.add(cameraPosition.x).add(ox),
    groundY.add(0.032).add(gust.mul(0.48)).add(coord.y.mul(0.068).mul(gust)),
    d.y.add(cameraPosition.z).add(oy)
  ).toVar();
  const clip = cameraProjectionMatrix.mul(cameraViewMatrix.mul(vec4(world, 1.0)));
  const fade = float(1.0).sub(smoothstep(5.0, 9.0, length(d)));
  const width = float(0.38).mul(float(1.0).sub(coord.x.mul(coord.x).mul(4.0))).toVar();
  const alpha = float(1.0).sub(smoothstep(width.sub(0.02), width.add(0.02), coord.y.abs()))
    .mul(fade);
  const tint = mix(vec3(0.17, 0.05, 0.016), vec3(0.67, 0.295, 0.042), seed)
    .mul(float(1.0).sub(evening.mul(0.53)));

  const material = new THREE.MeshBasicNodeMaterial({
    transparent: true, depthWrite: false, side: THREE.DoubleSide
  });
  material.name = 'LondonLeaves·node';
  material.vertexNode = clip;
  material.colorNode = vec4(tint, 1.0);
  material.opacityNode = varying(alpha);
  return material;
}

function skyNode(source) {
  const u = source.uniforms;
  const cloudTex = texture3D(u.cloud.value);
  const skyTex = texture(u.sky.value);
  const sunDir = uniform(u.sunDir.value);
  const sunlight = uniform(u.sunlight.value);
  const horizon = uniform(u.horizon.value);
  const drift = uniform(u.drift.value);
  const cloudLight = uniform(u.cloudLight.value);
  const inspection = live(u.inspection);
  const ray = varying(normalize(positionLocal));
  const material = new THREE.MeshBasicNodeMaterial({ side: THREE.BackSide, depthWrite: false });
  material.name = 'LondonSky·node';
  material.fog = false;
  const dirView = cameraViewMatrix.mul(vec4(positionLocal, 0.0)).xyz;
  const clip = cameraProjectionMatrix.mul(vec4(dirView, 1.0));
  material.vertexNode = vec4(clip.x, clip.y, clip.w, clip.w);

  material.colorNode = Fn(() => {
    const v = normalize(ray).toVar();
    const sun = normalize(sunDir).toVar();
    const chord = length(v.sub(sun)).toVar();
    const mu = dot(v, sun).toVar();
    const skyUV = vec2(chord.mul(0.5), max(v.y, 0.0))
      .mul(vec2(127.0, 63.0)).add(0.5).div(vec2(128.0, 64.0));
    const clearSky = skyTex.sample(skyUV).rgb.toVar();
    const aa = max(0.00001, fwidth(chord).mul(0.5)).toVar();
    const disc = float(1.0).sub(smoothstep(float(0.00463).sub(aa), float(0.00463).add(aa), chord));
    const limb = mix(
      vec3(0.71, 0.61, 0.52), vec3(1.0),
      sqrt(max(0.0, float(1.0).sub(pow(chord.div(0.00463), 2.0))))
    );
    clearSky.addAssign(disc.mul(limb).mul(sunlight).mul(cloudLight.w));
    const entry = max(0.0, float(cloudBase).sub(cameraPosition.y).div(max(v.y, 0.001))).toVar();
    const leave = min(9000.0, float(cloudBase + cloudDepth).sub(cameraPosition.y).div(max(v.y, 0.001))).toVar();
    const radiance = vec3(0.0).toVar();
    const transmission = float(1.0).toVar();
    If(
      v.y.greaterThan(0.0).and(leave.greaterThan(entry)).and(inspection.notEqual(1)),
      () => {
        const ds = leave.sub(entry).div(16.0).toVar();
        const gFwd = float(0.24).div(pow(max(0.08, float(1.52).sub(mu.mul(1.44))), 1.5)).toVar();
        const gBack = float(0.06).div(pow(max(0.25, float(1.16).add(mu.mul(0.72))), 1.5)).toVar();
        const direct = sunlight.mul(cloudLight.y).mul(gFwd.add(gBack).add(0.82)).toVar();
        const jitter = fract(float(52.9829189).mul(fract(dot(screenCoordinate.xy, vec2(0.06711056, 0.00583715))))).toVar();
        Loop(16, ({ i }) => {
          const t = entry.add(float(i).add(jitter).mul(ds)).toVar();
          const p = cameraPosition.add(v.mul(t)).toVar();
          const h = p.y.sub(cloudBase).div(cloudDepth).toVar();
          const st = p.xz.sub(drift.mul(h.mul(0.14).add(1.0))).div(cloudPeriod).toVar();
          const field = cloudTex.sample(vec3(st.x, st.y, h)).rgb.toVar();
          If(field.r.greaterThan(0.002), () => {
            const dens = max(0.0, field.r).toVar();
            const stepT = exp(cloudLight.x.mul(ds).mul(dens).negate()).toVar();
            const powder = float(1.0).sub(float(0.42).mul(exp(cloudLight.x.mul(ds).mul(dens).mul(2.2).negate()))).toVar();
            const silver = pow(max(0.0, mu), 6.0).mul(0.35).mul(float(1.0).sub(smoothstep(0.04, 0.24, dens))).toVar();
            const ambient = cloudLight.z.mul(mix(vec3(0.33, 0.37, 0.45), vec3(0.88, 0.92, 1.0), h)).toVar();
            const src = ambient.add(direct.mul(field.g.add(sqrt(field.g).mul(0.20)).add(silver)).mul(powder)).toVar();
            const haze = exp(float(-0.000105).mul(t)).mul(float(1.0).sub(smoothstep(6700.0, 9000.0, t))).toVar();
            radiance.addAssign(transmission.mul(float(1.0).sub(stepT)).mul(mix(horizon, src, haze)));
            transmission.mulAssign(stepT);
          });
        });
      }
    );
    const out = mix(horizon, radiance.add(transmission.mul(clearSky)), smoothstep(-0.004, 0.026, v.y));
    return vec4(select(inspection.equal(2), vec3(1.0).sub(transmission), out), 1.0);
  })();
  return material;
}

export function weatherNode(source) {
  const name = source?.name || '';
  if (name === 'LondonSky') return skyNode(source);
  if (name === 'LondonSnow' || source?.defines?.FLAKES) return snowNode(source);
  if (name === 'LondonRain') return rainNode(source);
  if (name === 'LondonLeaves') return leavesNode(source);
  const u = source?.uniforms || {};
  const material = new THREE.MeshBasicNodeMaterial({
    transparent: true, depthWrite: false,
    side: source?.side ?? THREE.FrontSide
  });
  material.name = `${name || 'Shader'}·node`;
  const tint = u.tint?.value ?? u.color?.value;
  material.colorNode = tint ? uniform(tint) : vec4(1, 1, 1, 1);
  material.opacityNode = uniform(0.5);
  return material;
}

// Aerial perspective / distance fog composite for the WebGPU backend.
export function nativeAtmosphere(world, scene, camera, color) {
  const depthNode = world.getTextureNode('depth');
  const inverseProjection = uniform(camera.projectionMatrixInverse);
  const cameraWorld = uniform(camera.matrixWorld);
  const density = uniform(0);
  const horizon = uniform(new THREE.Vector3(0.75, 0.8, 0.85));
  const sunDir = uniform(new THREE.Vector3(0.4, 0.5, 0.6));
  const sunlight = uniform(new THREE.Vector3(1.0, 0.9, 0.8));
  const betaR = uniform(rayleigh);
  const strength = uniform(0.4);
  let savedFog = null;
  const sampleDepth = depthNode.sample(screenUV).x;
  const viewPos = getViewPosition(screenUV, sampleDepth, inverseProjection);
  const worldVec = cameraWorld.mul(vec4(viewPos, 0.0)).xyz;
  const dist = length(worldVec);
  const dirW = worldVec.div(max(dist, 0.0001));
  const mu = dot(dirW, normalize(sunDir));
  const height = max(0.0, cameraPosition.y.add(worldVec.y.mul(0.5)));
  const extinction = betaR.mul(0.001).mul(exp(height.div(8000.0).negate())).add(density.mul(exp(height.div(140.0).negate())));
  const transmittance = exp(extinction.mul(dist).negate());
  const phase = float(0.079577 * 0.51).div(pow(max(0.09, float(1.49).sub(mu.mul(1.4))), 1.5));
  const scatterTint = mix(
    horizon.mul(vec3(0.96, 1.0, 1.04)),
    horizon.mul(vec3(1.10, 1.02, 0.91)).add(sunlight.mul(0.022)),
    pow(max(0.0, mu), 3.5)
  );
  const inscatter = vec3(1.0).sub(transmittance).mul(scatterTint.mul(float(0.92).add(mu.mul(mu).mul(0.08))).add(sunlight.mul(phase).mul(strength)));
  const sky = sampleDepth.greaterThanEqual(0.99999);
  const fogged = color.rgb.mul(transmittance).add(inscatter);
  const output = select(sky, color.rgb, fogged);

  function update() {
    const fog = scene.fog;
    const env = scene.userData.environment;
    density.value = fog ? fog.density * 0.78 : 0;
    const state = atmosphereState(scene);
    if (state?.uniforms?.horizon) {
      horizon.value.copy(state.uniforms.horizon.value);
      sunDir.value.copy(state.uniforms.sunDir.value);
      sunlight.value.copy(state.uniforms.sunlight.value);
      strength.value = state.uniforms.cloudLight.value.y * 0.55;
    } else if (fog?.color) {
      horizon.value.set(fog.color.r, fog.color.g, fog.color.b);
    } else if (env?.evening) {
      horizon.value.set(0.055, 0.075, 0.13);
    }
  }
  return {
    color: vec4(output, 1.0),
    update,
    begin() {
      savedFog = scene.fog;
      scene.fog = null;
    },
    end() {
      scene.fog = savedFog;
      savedFog = null;
    },
    dispose() {}
  };
}
