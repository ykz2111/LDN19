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

const {qualityProfile,AdaptiveQuality}=await import('../src/quality.js');
const {configureRelief}=await import('../src/photoSurfaces.js');
const {loadCityScan}=await import('../src/cityTextures.js');
assert.equal(await loadCityScan('paving',()=>42),42,'without Worker the JPEG path is used');
const packed = new T.Texture();
const tile = new T.MeshStandardMaterial({aoMap:packed,roughnessMap:packed,metalnessMap:packed});
attachRelief(tile,{id:5,height:packed,packed:true,pom:.04});
function compileTile(){
  const shader={uniforms:{},fragmentShader:T.ShaderLib.standard.fragmentShader};
  tile.onBeforeCompile(shader);
  return shader.fragmentShader;
}
const packedFrag=compileTile();
assert(packedFrag.includes('textureLod(pomHeight, pomCoord, pomLod).a'));
assert(packedFrag.includes('pomData.r') && packedFrag.includes('pomData.g') && packedFrag.includes('pomData.b'));
tile.aoMap=new T.Texture();
assert(compileTile().includes('#include <aomap_fragment>'),'independent district wear must keep its own UVs');
for(const [mobile,name,range] of [[true,'auto',0],[false,'performance',0],[false,'auto',38],[false,'cinematic',52]]){
  configureRelief(qualityProfile(mobile,name));
  assert.equal(shader.uniforms.pomRange.value,range);
}
for(const mobile of [true,false]){
  const controller=new AdaptiveQuality(mobile,'auto');
  const start=controller.scale;
  for(let i=0;i<45;i++) controller.sample(1/(mobile?30:60));
  assert.equal(controller.scale,start);
  // Two sustained slow windows are required before the first downshift.
  for(let i=0;i<45*2;i++) controller.sample(1/20);
  assert(controller.scale<start);
  for(let i=0;i<45*18;i++) controller.sample(1/20);
  assert.equal(controller.scale,controller.profile.minScale);
  assert.equal(controller.profile.level,4);
}
console.log('Texture fallback, relief budgets and adaptive quality checks passed');
