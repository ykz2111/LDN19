import * as THREE from 'three';

// Local metres. Truss fixtures are static, only the unlit cones and the LED
// board move. Premultiplied intensity falls off across the beam and near its end.
export function venueLighting(group, stage, positions, color) {
  const lighting = new THREE.Group();
  lighting.name = 'Show lighting';
  group.add(lighting);
  const lens = new THREE.MeshBasicMaterial({color,toneMapped:false});
  const disc = new THREE.CylinderGeometry(.13,.13,.06,12);
  const cone = new THREE.CylinderGeometry(.1,1.8,1,24,1,true).translate(0,-.5,0);
  const haze = new THREE.ShaderMaterial({
    uniforms:{ tint:{value:new THREE.Color(color)}, strength:{value:0} },
    vertexShader:`
      varying float range;
      varying vec3 eye;
      varying vec3 n;
      void main(){
        range = uv.y;
        vec4 v = modelViewMatrix * vec4(position,1.);
        gl_Position = projectionMatrix * v;
        n = normalMatrix * normal;
        eye = -v.xyz;
      }`,
    fragmentShader:`
      varying float range;
      varying vec3 eye;
      varying vec3 n;
      uniform vec3 tint;
      uniform float strength;
      void main(){
        float power = abs(dot(normalize(n),normalize(eye))) * range*range;
        gl_FragColor = vec4(tint, power * strength);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
    transparent:true, depthWrite:false, blending:THREE.AdditiveBlending
  });
  const fixtures = positions.map(([x,y,s])=>{
    const beam = new THREE.Mesh(cone,haze);
    beam.position.set(x,y,-s);
    beam.scale.set(stage?1:.4,y,stage?1:.4);
    const bulb = new THREE.Mesh(disc,lens);
    bulb.position.copy(beam.position);
    lighting.add(beam,bulb);
    return beam;
  });
  let power=0;
  group.userData.showLights = (dt,t,event,mobile,s) => {
    lighting.visible = !stage || s>106;
    if (!lighting.visible) return;
    power += ((event ? 1 : .22)-power)*(1-Math.exp(-dt*2));
    haze.uniforms.strength.value = power * (stage?.64:.29);
    lens.color.setHex(color).multiplyScalar(1+power*4);
    for(let i=0;i<fixtures.length;i++){
      const beam=fixtures[i];
      beam.visible = !mobile || !(i%2);
      beam.rotation.x = stage ? -.66-.18*Math.cos(t*.73+i*.52):-.13;
      beam.rotation.z = Math.sin(t*.51+i*.65)*.34*power;
    }
  };
}
