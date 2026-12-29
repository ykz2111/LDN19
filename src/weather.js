import { createGroundWeather } from './groundWeather.js';
import { createOutdoorFinish } from './outdoorFinish.js';
import * as THREE from 'three';

export const forecasts = [
  { label: 'Clear', icon: 'cloud-sun' },
  { label: 'Overcast', icon: 'cloudy', fog: .0029, horizon: 0xb3c2ca, sky: 0x8293a5, sun: .26 },
  { label: 'Rain', icon: 'cloud-rain', fog: .0026, horizon: 0x8b9eae, sky: 0x4d6278, sun: .16, wet: true },
  { label: 'Fog', icon: 'cloud-fog', fog: .016, horizon: 0xc6cece, sky: 0xc0caca, sun: .1 },
  { label: 'Snow', icon: 'snowflake', fog: .0075, horizon: 0xd7dfe6, sky: 0x9aabba, sun: .22, snow: true }
];

// Directional cloud cover over a moving observer. Two wind speeds keep the
// lower layer moving against the brighter high cloud. No sky texture uploads.
function cloudDeck(clock, wind) {
  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false,
    uniforms: { clock, wind, cloudHeight: {value:900}, zenith: {value:new THREE.Color()}, horizon: {value:new THREE.Color()} },
    vertexShader: `
      varying vec3 ray;
      void main(){
        ray = position;
        gl_Position = projectionMatrix * vec4(mat3(viewMatrix) * position, 1.);
        gl_Position.z = gl_Position.w;
      }`,
    fragmentShader: `
      varying vec3 ray;
      uniform vec3 zenith, horizon;
      uniform float clock, cloudHeight;
      uniform vec2 wind;
      float hash(vec2 p){
        vec3 a = fract(p.xyx * vec3(.1031,.103,.0973));
        a += dot(a,a.yzx+33.33);
        return fract((a.x+a.y)*a.z);
      }
      float noise(vec2 p){
        vec2 i=floor(p), f=fract(p);
        f=f*f*(3.-2.*f);
        return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),
                   mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);
      }
      void main(){
        vec3 v=normalize(ray);
        float planeHeight=max(cloudHeight-cameraPosition.y,1.);
        // One noise cell is 180 m, so the world-space projection keeps cloud
        // masses readable instead of turning each metre into a noise sample.
        vec2 p=(cameraPosition.xz+v.xz*planeHeight/max(v.y,.035))/180.;
        float footprint=max(length(dFdx(p)),length(dFdy(p)));
        vec2 lowP=p+wind*clock*.018;
        vec2 highP=p+vec2(-wind.y,wind.x)*clock*.009;
        float f0=1.-smoothstep(.35,1.4,footprint);
        float f1=1.-smoothstep(.35,1.4,footprint*2.15);
        float f2=1.-smoothstep(.35,1.4,footprint*4.4);
        float f3=1.-smoothstep(.35,1.4,footprint*9.1);
        float w0=.51*f0,w1=.26*f1,w2=.15*f2,w3=.08*f3;
        float weight=w0+w1+w2+w3;
        float n=(noise(lowP)*w0+noise(lowP*2.15)*w1+noise(highP*4.4)*w2+noise(highP*9.1)*w3)/max(weight,.001);
        n=mix(.5,n,smoothstep(.001,.08,weight));
        float horizonFade=smoothstep(0.,.53,v.y);
        gl_FragColor=vec4(mix(horizon,zenith*(.62+n*.96),horizonFade),1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`
  });
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 16), mat);
  mesh.frustumCulled = false;
  mesh.renderOrder = -10;
  return mesh;
}

// Wrap a world-space volume around the camera. Each streak has a single
// seed so the two ends recycle together, even across a teleport.
function precipitation(clock, snow) {
  const points = [], ends = [];
  let seed = 891;
  const rand = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  for (let i=0; i<(snow ? 4200 : 3600); i++) {
    const x=rand()*24, y=rand()*14, z=rand()*24;
    points.push(x,y,z);
    ends.push(0);
    if (!snow) { points.push(x,y,z); ends.push(.13+rand()*.16); }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position',new THREE.Float32BufferAttribute(points,3));
  geo.setAttribute('tail',new THREE.Float32BufferAttribute(ends,1));
  const mat = new THREE.ShaderMaterial({
    uniforms:{clock, wind:{value:new THREE.Vector2(.42,.91)}, ground:{value:0}, shade:{value:1}, shelterHeight:{value:1e6}, shelter:{value:new THREE.Vector4()}},
    transparent:true, depthWrite:false, defines:snow?{FLAKES:1}:{},
    vertexShader:`
      attribute float tail;
      uniform float clock, ground, shade, shelterHeight;
      uniform vec2 wind;
      uniform vec4 shelter;
      varying float opacity;
      void main(){
        vec3 p=position;
        #ifdef FLAKES
          float grain=fract(position.x*37.31+position.z*71.27);
          float drift=sin(clock*.65+position.y*.25);
          p+=vec3(wind.x*.62,-.52-grain*.94,wind.y*.62)*clock;
          p.x+=drift*(1.15-grain*.65);
          p.y+=.13*sin(clock*1.9+position.x);
          p.x+=sin(clock*1.55+p.z)*.37;
          p.z+=cos(clock*1.2+position.x)*.23;
        #else
          p+=vec3(2.4,-12.,.9)*clock;
        #endif
        vec3 span=vec3(24.,14.,24.);
        vec3 offset=mod(p-cameraPosition+span*.5,span)-span*.5;
        offset+=tail*vec3(-.2,1.,-.075);
        vec3 world=offset+cameraPosition;
        vec4 eye=vec4(mat3(viewMatrix)*offset,1.);
        float d=length(offset);
        opacity=shade*smoothstep(.35,1.8,d)*(1.-smoothstep(7.,12.,d))*step(ground,world.y);
        if(all(lessThan(abs(world.xz-shelter.xy),shelter.zw)) && world.y<shelterHeight) opacity=0.;
        gl_Position=projectionMatrix*eye;
        #ifdef FLAKES
          gl_PointSize=clamp((6.+grain*14.)/max(.1,-eye.z),1.1,10.);
          opacity*=.68+.32*grain;
        #endif
      }`,
    fragmentShader:`
      varying float opacity;
      void main(){
        #ifdef FLAKES
          gl_FragColor=vec4(1.,.99,1.,opacity*(1.-smoothstep(.15,.5,length(gl_PointCoord-.5)))*.88);
        #else
          gl_FragColor=vec4(.7,.82,.95,opacity*.31);
        #endif
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`
  });
  const mesh = snow ? new THREE.Points(geo,mat) : new THREE.LineSegments(geo,mat);
  mesh.frustumCulled = false;
  mesh.renderOrder = 4;
  return mesh;
}

// Wind lifts fallen leaves between the trees. Rain replaces them with
// expanding splash rings. One instanced draw on the level street surface.
function groundMotion(clock) {
  const geo=new THREE.PlaneGeometry(1,1);
  const mat=new THREE.ShaderMaterial({
    uniforms:{clock, rain:{value:false}, evening:{value:false}, groundY:{value:0}},
    side:THREE.DoubleSide, transparent:true, depthWrite:false,
    vertexShader:`
      uniform float clock, groundY;
      uniform bool rain;
      varying vec2 coord;
      varying float fade, seed;
      void main(){
        coord=uv-.5;
        seed=fract(float(gl_InstanceID)*.618034);
        float speed=.6+seed;
        vec2 p=instanceMatrix[3].xz;
        float age=fract(clock*speed*2.35+seed);
        if(!rain) p+=vec2(clock*.85*speed,clock*.27+sin(clock*speed));
        vec2 d=mod(p-cameraPosition.xz+9.,18.)-9.;
        float gust=max(0.,sin(clock*2.+p.y)) * max(0.,cos(p.x));
        vec3 world=vec3(d.x,groundY+.032,d.y);
        world.xz+=cameraPosition.xz;
        fade=1.-smoothstep(5.,9.,length(d));
        if(rain){
          world.xz+=coord*(.03+.188*age);
          fade*=.37*(1.-age);
        }else{
          world.y+=gust*.48;
          float a=p.x*3.+clock*gust;
          vec2 offset=coord*vec2(.127,.068);
          world.xz+=mat2(cos(a),-sin(a),sin(a),cos(a))*offset;
          world.y+=offset.y*gust;
        }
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
  const mesh=new THREE.InstancedMesh(geo,mat,318);
  const transform=new THREE.Matrix4();
  for(let i=0;i<318;i++){
    mesh.setMatrixAt(i,transform.makeTranslation(18*((i*.754878)%1),0,18*((i*.56984)%1)));
  }
  mesh.frustumCulled=false;
  mesh.renderOrder=3;
  return mesh;
}


export function createWeather(scene, surfaces, shadows) {
  const clock={value:0}, rainActive={value:0}, wind={value:new THREE.Vector2(.42,.91)}, history=createGroundWeather(), coverage=history.snow;
  const deck=cloudDeck(clock,wind), rain=precipitation(clock,false), snow=precipitation(clock,true);
  const motion=groundMotion(clock);
  scene.add(deck,rain,snow,motion);
  deck.visible=rain.visible=snow.visible=motion.visible=false;
  const finish=createOutdoorFinish(history,surfaces.materials,rainActive,clock);
  finish.bind(scene);
  function light(mode,evening,fog,sun,hemi) {
    deck.visible=!!mode.fog;
    if (shadows) shadows.visible=!evening&&!mode.fog;
    if(!mode.fog)return;
    const u=deck.material.uniforms;
    fog.color.setHex(mode.horizon);
    if(evening) fog.color.lerp(new THREE.Color(0x243249),.968);
    fog.density=mode.fog;
    u.horizon.value.copy(fog.color);
    u.zenith.value.setHex(mode.sky).multiplyScalar(evening?.068:1);
    sun.intensity*=mode.sun;
    if (mode.wet && !evening) sun.color.setHex(0xd7e2ec);
    hemi.intensity=evening?.28:mode.wet?.4:.48;
    scene.environmentIntensity=evening?.42:mode.wet?.82:.5;
  }
  function update(dt,mode,place,evening,ground,shelter,winter,coverHeight=1e6){
    const outdoors=place==='street'||place==='courtyard';
    history.advance(dt,mode,evening,winter);
    rainActive.value=outdoors&&mode.wet?1:0;
    finish.update(outdoors,shelter,coverHeight);
    // Shader puddle ripples replace flat-plane rain ring quads; keep autumn leaves.
    motion.visible=place==='street'&&!mode.snow&&!mode.wet&&Math.abs(ground)<6.5;
    motion.count=48;
    motion.material.uniforms.rain.value=false;
    motion.material.uniforms.evening.value=evening;
    motion.material.uniforms.groundY.value=ground;
    clock.value+=dt;
    deck.visible=outdoors&&!!mode.fog;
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
