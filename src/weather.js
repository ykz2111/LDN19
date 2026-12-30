import { createGroundWeather } from './groundWeather.js';
import { createOutdoorFinish } from './outdoorFinish.js';
import { createSky } from './atmosphere.js';
import { worldEcology } from './ecology.js';
import * as THREE from 'three';

export const forecasts = [
  { label: 'Clear', icon: 'cloud-sun', cloudCover:.42, towers:.65, precipitation:0 },
  { label: 'Overcast', icon: 'cloudy', fog:.0029, horizon:0xb3c2ca, sky:0x8293a5, sun:.26, cloudCover:.85, towers:.28, precipitation:.36 },
  { label: 'Rain', icon: 'cloud-rain', fog:.0026, horizon:0x8b9eae, sky:0x4d6278, sun:.16, wet:true, cloudCover:.95, towers:.83, precipitation:1 },
  { label: 'Fog', icon: 'cloud-fog', fog:.016, horizon:0xc6cece, sky:0xc0caca, sun:.1, cloudCover:.93, towers:.08, precipitation:.24 },
  { label: 'Snow', icon: 'snowflake', fog:.0075, horizon:0xd7dfe6, sky:0x9aabba, sun:.22, snow:true, cloudCover:.88, towers:.35, precipitation:.41 }
];

// Wrap a world-space volume around the camera. Each streak has a single
// seed so the two ends recycle together, even across a teleport.
function precipitation(clock, snow) {
  const points = [], ends = [];
  let seed = 891;
  const rand = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  for (let i=0; i<(snow ? 4200 : 3600); i++) {
    const x=rand()*24, y=rand()*14, z=rand()*24;
    points.push(x,y,z);
    if (!snow) { points.push(x,y,z); ends.push(0,.13+rand()*.16); }
  }
  // WebGPU point primitives cannot exceed one pixel. Use camera-facing
  // instanced flakes in both renderers, including the same soft edge.
  const geo = snow ? new THREE.InstancedBufferGeometry().copy(new THREE.PlaneGeometry(1,1)) : new THREE.BufferGeometry();
  if(snow){
    geo.setAttribute('fallSeed',new THREE.InstancedBufferAttribute(new Float32Array(points),3));
    geo.instanceCount=points.length/3;
  }else{
    geo.setAttribute('position',new THREE.Float32BufferAttribute(points,3));
    geo.setAttribute('tail',new THREE.Float32BufferAttribute(ends,1));
  }
  const mat = new THREE.ShaderMaterial({
    name:snow?'LondonSnow':'LondonRain',
    uniforms:{clock, wind:{value:new THREE.Vector2(.42,.91)}, ground:{value:0}, shade:{value:1}, shelterHeight:{value:1e6}, shelter:{value:new THREE.Vector4()}},
    transparent:true, depthWrite:false, defines:snow?{FLAKES:1}:{},
    vertexShader:`
      #ifdef FLAKES
        attribute vec3 fallSeed;
        varying vec2 flakeUV;
      #else
        attribute float tail;
      #endif
      uniform float clock, ground, shade, shelterHeight;
      uniform vec2 wind;
      uniform vec4 shelter;
      varying float opacity;
      void main(){
        #ifdef FLAKES
          vec3 p=fallSeed;
          float grain=fract(p.x*37.31+p.z*71.27);
          float drift=sin(clock*.65+p.y*.25);
          p+=vec3(wind.x*.62,-.52-grain*.94,wind.y*.62)*clock;
          p.x+=drift*(1.15-grain*.65);
          p.y+=.13*sin(clock*1.9+position.x);
          p.x+=sin(clock*1.55+p.z)*.37;
          p.z+=cos(clock*1.2+position.x)*.23;
        #else
          vec3 p=position+vec3(2.4,-12.,.9)*clock;
        #endif
        vec3 span=vec3(24.,14.,24.);
        vec3 offset=mod(p-cameraPosition+span*.5,span)-span*.5;
        #ifndef FLAKES
          offset+=tail*vec3(-.2,1.,-.075);
        #endif
        vec3 world=offset+cameraPosition;
        vec4 eye=vec4(mat3(viewMatrix)*offset,1.);
        float d=length(offset);
        opacity=shade*smoothstep(.35,1.8,d)*(1.-smoothstep(7.,12.,d))*step(ground,world.y);
        if(all(lessThan(abs(world.xz-shelter.xy),shelter.zw)) && world.y<shelterHeight) opacity=0.;
        #ifdef FLAKES
          eye.xy+=position.xy*(.008+grain*.022);
          flakeUV=uv;
          opacity*=.68+.32*grain;
        #endif
        gl_Position=projectionMatrix*eye;
      }`,
    fragmentShader:`
      varying float opacity;
      #ifdef FLAKES
        varying vec2 flakeUV;
      #endif
      void main(){
        #ifdef FLAKES
          gl_FragColor=vec4(1.,.99,1.,opacity*(1.-smoothstep(.15,.5,length(flakeUV-.5)))*.88);
        #else
          gl_FragColor=vec4(.7,.82,.95,opacity*.31);
        #endif
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`
  });
  const mesh = snow ? new THREE.Mesh(geo,mat) : new THREE.LineSegments(geo,mat);
  mesh.frustumCulled = false;
  mesh.renderOrder = 4;
  return mesh;
}

// Wind lifts fallen leaves between the trees. The wet-surface shader owns ripples.
function groundMotion(clock) {
  const geo=new THREE.PlaneGeometry(1,1);
  const mat=new THREE.ShaderMaterial({
    name:'LondonLeaves',
    uniforms:{clock, evening:{value:false}, groundY:{value:0}},
    side:THREE.DoubleSide, transparent:true, depthWrite:false,
    vertexShader:`
      uniform float clock, groundY;
      varying vec2 coord;
      varying float fade, seed;
      void main(){
        coord=uv-.5;
        seed=fract(float(gl_InstanceID)*.618034);
        float speed=.6+seed;
        vec2 p=instanceMatrix[3].xz;
        p+=vec2(clock*.85*speed,clock*.27+sin(clock*speed));
        vec2 d=mod(p-cameraPosition.xz+9.,18.)-9.;
        float gust=max(0.,sin(clock*2.+p.y)) * max(0.,cos(p.x));
        vec3 world=vec3(d.x,groundY+.032,d.y);
        world.xz+=cameraPosition.xz;
        fade=1.-smoothstep(5.,9.,length(d));
        world.y+=gust*.48;
        float a=p.x*3.+clock*gust;
        vec2 offset=coord*vec2(.127,.068);
        world.xz+=mat2(cos(a),-sin(a),sin(a),cos(a))*offset;
        world.y+=offset.y*gust;
        gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
      }`,
    fragmentShader:`
      varying vec2 coord;
      varying float fade, seed;
      uniform bool rain, evening;
      void main(){
        float r=length(coord);
        vec3 tint;
        float a;
        if(rain){
          tint=vec3(.78,.89,.99);
          a=1.-smoothstep(.012,.085,abs(r-.395));
        }else{
          float width=.38*(1.-4.*coord.x*coord.x);
          a=1.-smoothstep(width-.02,width+.02,abs(coord.y));
          tint=mix(vec3(.17,.05,.016),vec3(.67,.295,.042),seed);
          if(coord.y<.0)tint*=.72;
        }
        gl_FragColor=vec4(tint*(evening?.47:1.),a*fade);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`
  });
  const mesh=new THREE.InstancedMesh(geo,mat,48);
  const transform=new THREE.Matrix4();
  for(let i=0;i<mesh.count;i++){
    mesh.setMatrixAt(i,transform.makeTranslation(18*((i*.754878)%1),0,18*((i*.56984)%1)));
  }
  mesh.frustumCulled=false;
  mesh.renderOrder=3;
  return mesh;
}


export function createWeather(scene, surfaces, shadows) {
  const clock={value:0}, rainActive={value:0}, wind={value:new THREE.Vector2(.42,.91)}, history=createGroundWeather(), coverage=history.snow;
  const sky=createSky(scene), deck=sky.mesh, rain=precipitation(clock,false), snow=precipitation(clock,true);
  const motion=groundMotion(clock);
  scene.add(deck,rain,snow,motion);
  deck.visible=rain.visible=snow.visible=motion.visible=false;
  const finish=createOutdoorFinish(history,surfaces.materials,rainActive,clock);
  finish.bind(scene);
  function light(mode,evening,fog,sun,hemi) {
    if (shadows) shadows.visible=!evening&&!mode.fog;
    if(mode.fog){
      fog.color.setHex(mode.horizon);
      if(evening) fog.color.lerp(new THREE.Color(0x243249),.968);
      fog.density=mode.fog;
      sun.intensity*=mode.sun;
      if (mode.wet && !evening) sun.color.setHex(0xd7e2ec);
      hemi.intensity=evening?.28:mode.wet?.4:.48;
      scene.environmentIntensity=evening?.42:mode.wet?.82:.5;
    }
    const direction=evening?surfaces.nightEnvironment(mode.snow||coverage.value>.12).sunDirection:surfaces.sunDirection;
    sky.light(mode,evening,fog,direction);
  }
  function update(dt,mode,place,evening,ground,shelter,winter,coverHeight=1e6){
    const outdoors=place==='street'||place==='courtyard';
    history.advance(dt,mode,evening,winter);
    rainActive.value=outdoors&&mode.wet?1:0;
    finish.update(outdoors,shelter,coverHeight);
    // Shader puddle ripples replace flat-plane rain ring quads; wind-blown ground
    // leaves follow active ecological leaf-shedding rather than appearing in summer or bare winter.
    motion.visible=place==='street'&&!mode.snow&&!mode.wet&&Math.abs(ground)<6.5&&worldEcology.state.leafFall>0.04;
    motion.material.uniforms.evening.value=evening;
    motion.material.uniforms.groundY.value=ground;
    clock.value+=dt;
    const env=scene.userData.environment, profile=env?.quality;
    const low=profile?.mobile||profile?.preference==='performance'||profile?.level>=2;
    sky.uniforms.steps.value=env?.fullQuality?64:low?16:32;
    sky.uniforms.inspection.value=env?.atmosphereView??0;
    sky.uniforms.drift.value.addScaledVector(wind.value,dt*6*(env?.wind??1));
    deck.visible=outdoors||place==='covered'&&env?.mallBlend<1;
    rain.visible=outdoors&&!!mode.wet;
    snow.visible=outdoors&&!!mode.snow;
    if(!rain.visible&&!snow.visible)return;
    const u=(rain.visible?rain:snow).material.uniforms;
    u.ground.value=ground;
    u.shade.value=evening?.67:1;
    u.wind.value.copy(wind.value);
    u.shelterHeight.value=coverHeight;
    if(shelter)u.shelter.value.set(...shelter);
    else u.shelter.value.set(0,0,0,0);
  }
  return {skyObjects:[deck,rain,snow],light,update,coverage,clock,wind,history,bind:finish.bind,restoreCoverage:history.restore};
}
