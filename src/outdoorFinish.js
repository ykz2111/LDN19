import * as THREE from 'three';
import { RAIN_RIPPLES_GLSL } from './waterOptics.js';

// A tileable, world-locked height field with two derivative channels. Reuse
// it across all the outdoor surfaces, including untextured instanced props.
function reliefTile() {
  const size=256, pixels=new Uint8Array(size*size*4), heights=new Float32Array(size*size);
  let seed=91412;
  const rand=()=>((seed=seed*16807%2147483647)/2147483647);
  const smooth=x=>x*x*(3-2*x);
  for(const [cells,gain] of [[4,.43],[9,.26],[19,.16],[38,.09],[96,.06]]) {
    const grid=Float32Array.from({length:cells*cells},rand);
    const at=(x,y)=>grid[x%cells+(y%cells)*cells];
    for(let i=0;i<heights.length;i++) {
      const px=i%size*cells/size, py=Math.floor(i/size)*cells/size;
      const x=Math.floor(px), y=Math.floor(py), u=smooth(px-x), v=smooth(py-y);
      const a=at(x,y)*(1-u)+at(x+1,y)*u;
      const b=at(x,y+1)*(1-u)+at(x+1,y+1)*u;
      heights[i]+=(a*(1-v)+b*v)*gain;
    }
  }
  const h=(x,y)=>heights[(x+size)%size+((y+size)%size)*size];
  const byte=v=>Math.round(Math.max(0,Math.min(1,v))*255);
  for(let i=0;i<heights.length;i++){
    const x=i%size,y=Math.floor(i/size);
    pixels[4*i]=byte(heights[i]);
    pixels[4*i+1]=byte(.5+4*(h(x+1,y)-h(x-1,y)));
    pixels[4*i+2]=byte(.5+4*(h(x,y+1)-h(x,y-1)));
    pixels[4*i+3]=byte(rand());
  }
  const map=new THREE.DataTexture(pixels,size,size);
  map.wrapS=map.wrapT=THREE.RepeatWrapping;
  map.generateMipmaps=true;
  map.magFilter=THREE.LinearFilter;
  map.minFilter=THREE.LinearMipmapLinearFilter;
  map.needsUpdate=true;
  return map;
}

const varyings='varying vec3 vSurfacePos; varying float vUpward;';
const surface=/* glsl */`
  // Slope is taken before the normal map. Brick relief must not turn
  // a vertical surface into lots of tiny horizontal snow catchers.
  float catchment = smoothstep(.34,.91,vUpward);
  if (outdoorMask > .0 && catchment > .001) {
    vec2 p = vSurfacePos.xz;
    float underRoof = float(all(lessThan(abs(p-wxShelter.xy),wxShelter.zw))) * (1.-step(wxCeiling,vSurfacePos.y));
    catchment *= 1.-underRoof;
    vec4 wxPatch = texture2D(wxRelief, p*.047);
    vec4 grain = texture2D(wxRelief, vec2(p.x+p.y*.37,p.y-p.x*.37)*.31);
    float field = wxPatch.r*.66 + grain.r*.34;
    float low = smoothstep(.07,.69,wxStanding*.68 + .52 - field);
    float pool = catchment * low * smoothstep(.94,.997,vUpward) * wxStanding;
    float damp = catchment * clamp(wxFilm*(1.55-field)+pool,.0,1.);
    float compact = .0;
    #ifdef WX_WALK
      // Slightly more compacted along the main Wembley walking lines.
      float pathX = abs(p.x+1.6*(wxPatch.r-.5)+.28*(grain.r-.5));
      compact = (1.-smoothstep(.42,2.4,abs(pathX-2.8))) * (.52+.28*grain.r);
    #endif
    // A compacted strip turns to darker, smoother slush before the powder
    // beside it thaws. Keep some exposed paving even in a long snowstorm.
    float depth = wxSnow * (1.-compact) * catchment;
    float powder = smoothstep(.04,.58,depth + 1.16*(field-.5)) * smoothstep(.0,.13,depth);
    float packedSnow = compact * smoothstep(.03,.46,wxSnow*catchment);
    powder *= 1.-.52*packedSnow;
    float frost = min(1.,wxFrost*1.6 + wxSnow*.14)*catchment*(1.-powder);
    float meniscus = smoothstep(.05,.32,pool) * (1.-powder) * (1.-frost*.75);
    float puddleWater = smoothstep(.22,.58,pool) * (1.-powder) * (1.-frost*.75);
    float dampHalo = clamp(damp*(1.+.35*pool),.0,1.);
    float gloss = max(puddleWater, frost*.84);
    float viewDist = length(vViewPosition);
    float close = 1.-smoothstep(4.,24.,viewDist);
    vec3 snowy = mix(vec3(.42,.53,.65),vec3(.88,.93,.98),smoothstep(.24,.76,field));
    snowy *= 1.-.24*packedSnow;
    snowy += (grain.a-.5)*.075*close;
    // Wet porous stone darkens; standing water adds Beer-Lambert film absorption
    // so mirror reflections read cleanly instead of sparkling over brick joints.
    diffuseColor.rgb *= 1.-dampHalo*(.34+.22*pool);
    diffuseColor.rgb *= mix(1.,.46,puddleWater);
    diffuseColor.rgb = mix(diffuseColor.rgb,vec3(.30,.39,.49),frost*.65);
    diffuseColor.rgb = mix(diffuseColor.rgb,snowy,powder*.985);
    roughnessFactor = mix(roughnessFactor, .32 + .18*grain.r, dampHalo);
    roughnessFactor = mix(roughnessFactor, .035 + .072*wxRain + .06*(1.-close), gloss);
    roughnessFactor = mix(roughnessFactor, .86, powder);
    roughnessFactor = mix(roughnessFactor, .38, packedSnow);
    metalnessFactor *= 1.-powder;
    vec2 gradient = (wxPatch.gb-.5)*.38 + (grain.gb-.5)*(.10+close*.20);
    vec3 top = normalize(mat3(viewMatrix)*vec3(-gradient.x,1.,-gradient.y));
    vec2 puddleSlope = vec2(0.0);
    if (meniscus > .02 && viewDist < 42.0) {
      float footprint = max(length(dFdx(p)), length(dFdy(p)));
      puddleSlope += sampleRainRipples(p, wxClock, wxRain * (1.-underRoof), footprint) * 1.35;
      float breezeMask = 1.0 - smoothstep(12.0, 36.0, viewDist);
      puddleSlope += vec2(sin(p.x*2.4+wxClock*1.5), cos(p.y*2.1-wxClock*1.2)) * .007 * breezeMask;
    }
    vec3 puddleNormal = normalize(mat3(viewMatrix)*vec3(-puddleSlope.x, 1.0, -puddleSlope.y));
    normal = normalize(mix(normal, top, max(powder*.85, frost*.72)*smoothstep(.74,.97,vUpward)));
    normal = normalize(mix(normal, puddleNormal, meniscus));
  }
`;

export function createOutdoorFinish(ground, materials, rainUniform = { value: 0 }, clockUniform = { value: 0 }) {
  const uniforms={
    wxSnow:ground.snow,wxFilm:ground.film,wxStanding:ground.puddles,wxFrost:ground.ice,
    wxRain:rainUniform, wxClock:clockUniform,
    wxRelief:{value:reliefTile()}, outdoorMask:{value:0},
    wxShelter:{value:new THREE.Vector4()},wxCeiling:{value:1e6}
  };
  const attached=new WeakSet();
  function bind(root) {
    root?.traverse(object=>{
      if(!object.isMesh) return;
      const list=Array.isArray(object.material)?object.material:[object.material];
      for(const m of list){
        if(!m?.isMeshStandardMaterial || attached.has(m) || m.transparent ||
            m.roughness<.18 || /bark|foliage|palmate|ovate|glass|window-|interior|sky|water|puddle/i.test(m.name))continue;
        attached.add(m);
        const walk=m===materials['ketley-paving']||m.name==='ketley-paving';
        const compile=m.onBeforeCompile, key=m.customProgramCacheKey();
        m.onBeforeCompile=function(shader,renderer){
          compile.call(this,shader,renderer);
          Object.assign(shader.uniforms,uniforms);
          shader.vertexShader=varyings+'\n'+shader.vertexShader.replace('#include <project_vertex>',`
            #include <project_vertex>
            vec4 surfaceLocal=vec4(transformed,1.);
            #ifdef USE_INSTANCING
              surfaceLocal=instanceMatrix*surfaceLocal;
            #endif
            vSurfacePos=(modelMatrix*surfaceLocal).xyz;
            vUpward=inverseTransformDirection(normalize(transformedNormal),viewMatrix).y;
          `);
          shader.fragmentShader=`${varyings}
            uniform float wxSnow,wxFilm,wxStanding,wxFrost,wxRain,wxClock,outdoorMask,wxCeiling;
            uniform vec4 wxShelter;
            uniform sampler2D wxRelief;
            ${RAIN_RIPPLES_GLSL}
            ${walk?'#define WX_WALK':''}
          `+shader.fragmentShader.replace('#include <lights_physical_fragment>',surface+'\n#include <lights_physical_fragment>');
        };
        m.customProgramCacheKey=()=>key+'-outdoor-v4-'+(walk?1:0);
        m.needsUpdate=true;
      }
    });
  }
  function update(outdoors,shelter,coverHeight=1e6){
    uniforms.outdoorMask.value=outdoors && Math.max(ground.snow.value,ground.film.value,ground.ice.value)>.0005?1:0;
    if(shelter)uniforms.wxShelter.value.set(...shelter);
    else uniforms.wxShelter.value.set(0,0,0,0);
    uniforms.wxCeiling.value=coverHeight;
  }
  return {bind,update,dispose:()=>uniforms.wxRelief.value.dispose()};
}
