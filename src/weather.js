import * as THREE from 'three';
import { groundAt } from './coords.js';

export const forecasts = [
  { label: 'Clear', icon: 'cloud-sun' },
  { label: 'Overcast', icon: 'cloudy', fog: .0029, horizon: 0xb3c2ca, sky: 0x8293a5, sun: .26 },
  { label: 'Rain', icon: 'cloud-rain', fog: .0026, horizon: 0x8b9eae, sky: 0x4d6278, sun: .16, wet: true },
  { label: 'Fog', icon: 'cloud-fog', fog: .016, horizon: 0xc6cece, sky: 0xc0caca, sun: .1 },
  { label: 'Snow', icon: 'snowflake', horizon: 0xd7dfe6, sky: 0x9aabba, sun: .22, snow: true }
];

// Directional cloud cover over a moving observer. Two wind speeds keep the
// lower layer moving against the brighter high cloud. No sky texture uploads.
function cloudDeck(clock) {
  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false,
    uniforms: { clock, zenith: {value:new THREE.Color()}, horizon: {value:new THREE.Color()} },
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
      uniform float clock;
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
        vec2 p=v.xz*1.72/(max(v.y,0.)+.12);
        p.x+=clock*.018;
        float n=noise(p)*.51+noise(p*2.15+clock*.009)*.26+noise(p*4.4)*.15+noise(p*9.1)*.08;
        gl_FragColor=vec4(mix(horizon,zenith*(.62+n*.96),smoothstep(.0,.53,v.y)),1.);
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
  for (let i=0; i<(snow ? 1200 : 3600); i++) {
    const x=rand()*24, y=rand()*14, z=rand()*24;
    points.push(x,y,z);
    ends.push(0);
    if (!snow) { points.push(x,y,z); ends.push(.13+rand()*.16); }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position',new THREE.Float32BufferAttribute(points,3));
  geo.setAttribute('tail',new THREE.Float32BufferAttribute(ends,1));
  const mat = new THREE.ShaderMaterial({
    uniforms:{clock, ground:{value:0}, shade:{value:1}, shelter:{value:new THREE.Vector4()}},
    transparent:true, depthWrite:false, defines:snow?{FLAKES:1}:{},
    vertexShader:`
      attribute float tail;
      uniform float clock, ground, shade;
      uniform vec4 shelter;
      varying float opacity;
      void main(){
        vec3 p=position;
        #ifdef FLAKES
          p+=vec3(.57,-1.23,.14)*clock;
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
        if(all(lessThan(abs(world.xz-shelter.xy),shelter.zw)) && world.y<ground+2.7) opacity=0.;
        gl_Position=projectionMatrix*eye;
        gl_PointSize=clamp(34./max(.1,-eye.z),3.,12.);
      }`,
    fragmentShader:`
      varying float opacity;
      void main(){
        #ifdef FLAKES
          vec2 p=(gl_PointCoord-vec2(.5))*2.;
          float radius=length(p);
          float core=1.-smoothstep(.08,.22,radius);
          float reach=1.-smoothstep(.52,.93,abs(p.x));
          float armA=(1.-smoothstep(.035,.09,abs(p.y)))*reach;
          float diagA=1.-smoothstep(.035,.09,abs(p.y-.577*p.x)/1.155);
          diagA*=1.-smoothstep(.58,.98,abs(p.x)+abs(p.y)*.22);
          float diagB=1.-smoothstep(.035,.09,abs(p.y+.577*p.x)/1.155);
          diagB*=1.-smoothstep(.58,.98,abs(p.x)+abs(p.y)*.22);
          float halo=(1.-smoothstep(.72,1.,radius))*.12;
          float flake=max(core,max(armA,max(diagA,diagB)));
          gl_FragColor=vec4(.9,.97,1.,opacity*min(1.,flake+halo)*.96);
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

function snowAccumulation(scene) {
  const cellSize = 3.6, range = 6, capacity = (range * 2 + 1) ** 2;
  const maxDepth = 0.32, snowfallRate = 0.0012, meltRate = 0.00006;
  const geometry = new THREE.SphereGeometry(1, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2);
  const material = new THREE.MeshStandardMaterial({ color: 0xf0f6fb, roughness: 0.96 });
  const mesh = new THREE.InstancedMesh(geometry, material, capacity);
  mesh.name = 'accumulatedSnow';
  mesh.count = 0;
  mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  mesh.frustumCulled = false;
  mesh.castShadow = false;
  mesh.receiveShadow = false;
  mesh.userData.noWorldShadows = true;
  mesh.renderOrder = 2;
  scene.add(mesh);

  const cells = new Map();
  const transform = new THREE.Object3D();
  function update(dt, outdoors, snowfall, camera, ground, shelter, courtyard) {
    if (!outdoors || !camera) {
      mesh.count = 0;
      return;
    }
    const centerX = Math.floor(camera.position.x / cellSize);
    const centerS = Math.floor(-camera.position.z / cellSize);
    let index = 0;
    for (let ix = centerX - range; ix <= centerX + range; ix++) {
      for (let is = centerS - range; is <= centerS + range; is++) {
        const x = (ix + 0.5) * cellSize;
        const s = (is + 0.5) * cellSize;
        const z = -s;
        const covered = shelter && Math.abs(x - shelter[0]) < shelter[2] && Math.abs(z - shelter[1]) < shelter[3];
        const key = `${ix}:${is}`;
        let cell = cells.get(key);
        if (!cell && snowfall && !covered) {
          const seed = Math.sin(ix * 127.1 + is * 311.7) * 43758.5453;
          cell = { depth: 0.006, spread: 0.92 + (seed - Math.floor(seed)) * 0.14 };
          cells.set(key, cell);
          if (cells.size > 8000) cells.delete(cells.keys().next().value);
        }
        if (!cell) continue;
        if (snowfall && !covered) cell.depth = Math.min(maxDepth, cell.depth + dt * snowfallRate);
        else if (!snowfall) cell.depth = Math.max(0, cell.depth - dt * meltRate);
        if (cell.depth < 0.004 || covered) continue;

        const y = courtyard ? ground : groundAt(x, s);
        const radius = 2.15 * cell.spread + cell.depth * 1.5;
        transform.position.set(x, y + 0.012, z);
        transform.scale.set(radius, cell.depth, radius);
        transform.updateMatrix();
        mesh.setMatrixAt(index++, transform.matrix);
      }
    }
    mesh.count = index;
    mesh.instanceMatrix.needsUpdate = true;
  }
  return { mesh, update };
}


export function createWeather(scene, surfaces, shadows) {
  const clock={value:0}, deck=cloudDeck(clock), rain=precipitation(clock,false), snow=precipitation(clock,true);
  const motion=groundMotion(clock);
  const accumulation=snowAccumulation(scene);
  scene.add(deck,rain,snow,motion);
  deck.visible=rain.visible=snow.visible=motion.visible=false;
  const paving=['ketley-paving','paving-floor','asphalt','paving','banding','granite'].map(key=>{
    const mat=surfaces.materials[key];
    return {mat,color:mat.color.clone(),rough:mat.roughness,env:mat.envMapIntensity};
  });
  const seasonalLight={
    christmas:{sun:.92,sunColor:0xe1eaf3,horizon:0xc3ced8,sky:0x879bab,hemi:.96,environment:.94},
    autumn:{sun:1,sunColor:0xffd2a2,horizon:0xc5d3dc,sky:0x93a7b7,hemi:1,environment:1},
    spring:{sun:1.04,sunColor:0xffe1c1,horizon:0xc5d9d1,sky:0x91b0b5,hemi:1.02,environment:1.02},
    summer:{sun:1.12,sunColor:0xffe6bd,horizon:0xb6cbd2,sky:0x7da8bd,hemi:1.04,environment:1.06}
  };
  let season='autumn';
  function setSeason(next){season=seasonalLight[next]?next:'autumn';}
  function light(mode,evening,fog,sun,hemi) {
    const seasonLight=seasonalLight[season];
    deck.visible=!!mode.fog&&!mode.snow;
    if (shadows) shadows.visible=!evening&&!mode.fog;
    for(const {mat,color,rough,env} of paving){
      mat.color.copy(color).multiplyScalar(mode.wet?.78:mode.snow?1.12:1);
      mat.roughness=mode.wet?.32:rough;
      mat.envMapIntensity=mode.wet?1.35:env;
      if (mat.normalScale) {
        if (!mat.userData.dryNormal) mat.userData.dryNormal = mat.normalScale.clone();
        mat.normalScale.copy(mat.userData.dryNormal).multiplyScalar(mode.wet ? .4 : 1);
      }
    }
    fog.color.setHex(mode.horizon??seasonLight.horizon);
    if(mode.horizon)fog.color.lerp(new THREE.Color(seasonLight.horizon),.12);
    if(evening) fog.color.lerp(new THREE.Color(0x243249),.968);
    fog.density=mode.fog??.00044;
    const u=deck.material.uniforms;
    u.horizon.value.copy(fog.color);
    u.zenith.value.setHex(mode.sky??seasonLight.sky).multiplyScalar(evening?.068:1);
    if(!evening) sun.color.setHex(mode.wet?0xd7e2ec:seasonLight.sunColor);
    sun.intensity*=(mode.sun??1)*seasonLight.sun;
    hemi.intensity=(evening?.28:mode.wet?.4:.48)*seasonLight.hemi;
    scene.environmentIntensity=evening?.42:(mode.wet?.82:.5)*seasonLight.environment;
  }
  function update(dt,mode,place,evening,ground,shelter,camera){
    const outdoors=place==='street'||place==='courtyard';
    const autumnLeaves=season==='autumn'&&!mode.snow;
    motion.visible=place==='street'&&!mode.snow&&(!!mode.wet||autumnLeaves)&&Math.abs(ground)<6.5;
    motion.count=mode.wet?318:autumnLeaves?48:0;
    motion.material.uniforms.rain.value=!!mode.wet;
    motion.material.uniforms.evening.value=evening;
    motion.material.uniforms.groundY.value=ground;
    clock.value+=dt;
    deck.visible=outdoors&&!!mode.fog&&!mode.snow;
    rain.visible=outdoors&&!!mode.wet;
    snow.visible=outdoors&&!!mode.snow;
    accumulation.update(dt,outdoors,!!mode.snow,camera,ground,shelter,place==='courtyard');
    if(!rain.visible&&!snow.visible)return;
    const u=(rain.visible?rain:snow).material.uniforms;
    u.ground.value=ground;
    u.shade.value=evening?.67:1;
    if(shelter)u.shelter.value.set(...shelter);
    else u.shelter.value.set(0,0,0,0);
  }
  return {light,update,setSeason};
}
