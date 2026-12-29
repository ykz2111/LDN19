import assert from 'node:assert/strict';
import {registerHooks} from 'node:module';

registerHooks({resolve(id,ctx,next){
  return next(id==='three'?new URL('../vendor/three/three.module.min.js',import.meta.url).href:id,ctx);
}});
const T=await import('three');
const {attachRelief,setPhotoDiagnostic}=await import('../src/photoSurfaces.js');
const material=new T.MeshStandardMaterial();
attachRelief(material,{id:1,height:new T.Texture(),pom:.04});
const shader={uniforms:{},fragmentShader:T.ShaderLib.standard.fragmentShader};
material.onBeforeCompile(shader);
const frag=shader.fragmentShader;
for(const channel of ['map','normalMap','roughnessMap'])
  assert(frag.includes(`textureGrad( ${channel}, pomUv, pomDu1, pomDu2 )`));
assert(frag.indexOf('dFdx(vMapUv)')<frag.indexOf('if (pomAway'));
assert(!/texture(?:2D)?\(\s*pomHeight/.test(frag));
for(const uv of ['pomCoord','pomUv','pomShadowUv'])
  assert(frag.includes(`textureLod(pomHeight, ${uv}, pomLod)`));
assert.match(frag,/getDirectionalLightInfo\( directionalLight, directLight \);\s*if \(dot\(directLight.direction, pomSunView\).*directLight.color \*= pomShadow;/);
assert.equal(frag.match(/\*= pomShadow/g).length,1);
assert(!/reflectedLight\.\w+ \*= pomShadow/.test(frag));
for(const [index,mode] of ['off','height','final-uv','hit-miss','normal','coverage','self-shadow'].entries()){
  setPhotoDiagnostic(mode);
  assert.equal(shader.uniforms.pomDiagnostic.value,index);
}
setPhotoDiagnostic();
assert.equal(shader.uniforms.pomDiagnostic.value,0);
console.log('Photo relief sampling, directional light and diagnostics passed');
