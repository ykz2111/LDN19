// Loaded only when a GPU adapter is available. Keep the same scene graph,
// animation clocks and material uniforms on both backends.
import { WebGPURenderer, PMREMGenerator, RenderPipeline, MeshStandardNodeMaterial,
  MeshBasicNodeMaterial, AdditiveBlending } from 'three/webgpu';
import { pass, mrt, output, velocity, rtt, uniform, vec2, vec3, vec4, uv,
  attribute, cameraPosition, positionWorld, uniformArray, Fn, Loop, If, float,
  cameraViewMatrix, modelWorldMatrix, positionLocal, normalView, positionViewDirection, mix, luminance } from 'three/tsl';
import { traa } from 'three/addons/tsl/display/TRAANode.js';
import { bloom } from 'three/addons/tsl/display/BloomNode.js';
import { nativeAtmosphere, weatherNode } from './weatherNodes.js';
import { nativeLighting } from './nativeLighting.js';
import { nativeGrade } from './nativeGrade.js';

function waterNode(u) {
  const water = new MeshStandardNodeMaterial({roughness:.18,metalness:.28});
  const clock = uniform(0).onRenderUpdate(() => u.uTime.value);
  const world = modelWorldMatrix.mul(vec4(positionLocal,1)).xz;
  const shore = attribute('aShoreDist','float').smoothstep(0,Math.max(.1,u.uShoreFade.value));
  const damp = shore.mul(world.distance(cameraPosition.xz).smoothstep(260,720).oneMinus());
  let displacement = vec3(0), slope = vec2(0);
  for (const [i,wave] of u.uMacroWaves.value.entries()) {
    const {x:q,y:k,z:omega} = u.uMacroParams.value[i];
    const direction = vec2(wave.x,wave.y);
    const phase = world.dot(direction).mul(k).sub(clock.mul(omega));
    const offset = direction.mul(phase.cos()).mul(q * wave.z);
    displacement = displacement.add(vec3(offset.x,phase.sin().mul(wave.z),offset.y));
    slope = slope.add(direction.mul(phase.cos()).mul(k * wave.z));
  }
  water.positionNode = positionLocal.add(displacement.mul(damp));
  const footprint = positionWorld.xz.fwidth().length();
  const rain = uniform(0).onRenderUpdate(() => u.uRain.value);
  const advected = positionWorld.xz.sub(uniform(u.uFlow.value).mul(clock));
  let ripple = vec2(0);
  for (const [i,wave] of u.uMicroWaves.value.entries()) {
    const {y:k,z:omega} = u.uMicroParams.value[i];
    const d = vec2(wave.x,wave.y);
    const attenuation = footprint.mul(k).smoothstep(0,1.35).oneMinus();
    const phase = advected.dot(d).mul(k).sub(clock.mul(omega));
    ripple = ripple.add(d.mul(phase.cos()).mul(k*wave.z).mul(attenuation));
  }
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
        gradient.addAssign(right.mul(x.sign()).mul(phase.cos()).mul(arm).mul(.24));
        foam.addAssign(phase.sin().max(0).mul(arm).mul(.42));
      });
    });
    return vec3(gradient,foam);
  })();
  const total = slope.mul(damp).add(ripple.mul(rain.mul(.45).add(.8))).add(wake.xy);
  water.normalNode = cameraViewMatrix.mul(vec4(total.x.negate(),1,total.y.negate(),0)).xyz.normalize();
  water.colorNode = mix(uniform(u.uScatterColor.value),vec3(.75,.83,.85),wake.z.saturate());
  return water;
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
    if (material?.isShaderMaterial) {
      const source = material;
      if (!converted.has(source)) {
        const node = shaderNode(source);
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
    const glare = bloom(resolved,.08,.54,.8);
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
      lighting.update(profile);
      air.update(dt);
      grade.update(scene,dt);
      air.begin();
      try { pipeline.render(); frames++; } finally { air.end(); }
    },
    dispose() { graph?.dispose(); graph = null; }
  };
}
