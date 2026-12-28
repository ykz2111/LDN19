import * as THREE from 'three';

const warm = new THREE.Color(0xffd18a);

function makeLights() {
  const group = new THREE.Group();
  const wire = new THREE.MeshStandardMaterial({ color: 0x42534a, roughness: .8 });
  const bulbDay = new THREE.MeshStandardMaterial({ color: 0xb69a70, emissive: 0x3c2c14, emissiveIntensity: .12, roughness: .32, metalness: .4 });
  const bulbNight = new THREE.MeshStandardMaterial({ color: 0xffe6ad, emissive: warm, emissiveIntensity: 1.8, roughness: .25 });
  const strand = new THREE.Group();
  const curve = new THREE.CatmullRomCurve3(Array.from({length:25},(_,i)=>new THREE.Vector3(-2+i/6, 2.45-Math.sin(i/24*Math.PI)*.34, -.1)));
  strand.add(new THREE.Mesh(new THREE.TubeGeometry(curve,48,.018,5,false),wire));
  for(let i=0;i<25;i++){
    const p=curve.getPoint(i/24), bulb=new THREE.Mesh(new THREE.SphereGeometry(.055,8,6),bulbDay);
    bulb.position.copy(p); bulb.userData.day=bulbDay; bulb.userData.night=bulbNight; strand.add(bulb);
  }
  group.add(strand);
  return group;
}

function tree() {
  const group = new THREE.Group();
  const green = new THREE.MeshStandardMaterial({color:0x174b3a,roughness:.9});
  const red = new THREE.MeshStandardMaterial({color:0x9a2c2d,roughness:.5});
  for(let i=0;i<3;i++){
    const cone=new THREE.Mesh(new THREE.ConeGeometry(1.05-i*.25,1.55,9),green);
    cone.position.y=.9+i*.72; group.add(cone);
  }
  const trunk=new THREE.Mesh(new THREE.CylinderGeometry(.13,.18,.55,8),new THREE.MeshStandardMaterial({color:0x64462f})); trunk.position.y=.28; group.add(trunk);
  for(let i=0;i<9;i++){
    const a=i*2.4, y=.75+(i%4)*.43;
    const ball=new THREE.Mesh(new THREE.SphereGeometry(.075,8,6),red); ball.position.set(Math.cos(a)*(.8-(i%3)*.13),y,Math.sin(a)*(.8-(i%3)*.13));group.add(ball);
  }
  return group;
}

export function createFestive() {
  let enabled=false, built=false;
  const groups=[];
  function setEnabled(on){ enabled=!!on; for(const g of groups)g.visible=enabled; }
  function attachTo(parent, kind='street'){
    if(!parent)return null;
    const g=new THREE.Group();g.name=`festive-${kind}`;g.visible=enabled;
    const scale=kind==='suite'?.55:1;
    const garland=makeLights();garland.scale.setScalar(scale);g.add(garland);
    const t=tree();t.position.set(kind==='street'?0:1.55,0,kind==='street'?0:-2);t.scale.setScalar(scale);g.add(t);
    parent.add(g);groups.push(g);built=true;return g;
  }
  function update(dt,evening){
    for(const g of groups)g.traverse(o=>{if(o.isMesh&&o.userData.day){o.material=evening?o.userData.night:o.userData.day;}});
  }
  return {setEnabled,attachTo,update,get enabled(){return enabled},get built(){return built}};
}
