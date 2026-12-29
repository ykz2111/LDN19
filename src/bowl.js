import * as THREE from 'three';
import {STADIUM_CX as X,STADIUM_CS as S,STADIUM_RX as RX,STADIUM_RS as RS} from './coords.js';

// A folded seat shell extruded across its width. The silhouette stays in
// exactly the same place when the platform and support cease to be visible.
function shell(detail){
  const pos=[],idx=[],uv=[];
  const profile=[[.31,.23],[.25,.17],[.04,.17],[-.03,.22],[-.08,.64],[-.06,.7]];
  for(const [z,y] of profile){
    for(const side of [-1,1]){
      pos.push(side*(y>.67?.194:.225),y,z);
      uv.push((side+1)/2,y);
    }
    const i=pos.length/3-2;
    if(i>0)idx.push(i-2,i-1,i,i,i-1,i+1);
  }
  if(detail){
    const i=pos.length/3;
    pos.push(-.06,-.05,.08,.06,-.05,.08,-.06,.2,.08,.06,.2,.08);
    uv.push(0,0,1,0,0,1,1,1);
    idx.push(i,i+1,i+2,i+1,i+3,i+2);
  }
  const geo=new THREE.BufferGeometry();
  geo.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
  geo.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
  geo.setIndex(idx);geo.computeVertexNormals();
  return geo;
}

function supporters(clock){
  const material=new THREE.MeshBasicMaterial({side:THREE.DoubleSide});
  material.onBeforeCompile=shader=>{
    shader.uniforms.seconds=clock;
    shader.vertexShader='uniform float seconds; varying float seed;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      seed=fract(instanceMatrix[3].x*5.623+instanceMatrix[3].z*2.761);
      float wave=pow(max(0.,cos(seconds*.52+instanceMatrix[3].x*.046)),12.);
      float cheer=wave*(.31+.085*sin(seconds*11.+seed*39.));
      transformed.y+=uv.y*(cheer+.095*seed+.021*sin(seconds*3.+seed*80.));
      transformed.x+=uv.y*.035*sin(seconds*2.+seed*32.);
    `);
    shader.fragmentShader='varying float seed;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      vec2 p=vec2(abs(vUv.x-.5),vUv.y);
      bool head=length((p-vec2(0.,.84))*vec2(4.4,7.))<1.;
      bool body=p.y<.64+.1*smoothstep(.03,.25,.47-p.x)&&p.x<.46;
      bool scarf=seed>.88 && p.y>.94;
      if(!(head||body||scarf)) discard;
      if(head) diffuseColor.rgb=p.y>.895?vec3(.034):mix(vec3(.12,.06,.035),vec3(.8,.49,.33),seed);
      if(scarf||abs(p.y-.665)<.025)diffuseColor.rgb=mix(vec3(.72,.02,.055),vec3(.84),step(.5,fract(p.x*7.)));
      diffuseColor.rgb*=.57+.39*p.y;
    `);
  };
  material.defines={USE_UV:1};
  return material;
}

export function buildBowl(parent,tiers){
  const clock={value:0},crowdMat=supporters(clock);
  const crowdShape=new THREE.PlaneGeometry(.53,1.31).translate(0,.8,.19);
  const seats=new THREE.MeshStandardMaterial({roughness:.51,side:THREE.DoubleSide});
  const distant=new THREE.MeshBasicMaterial({side:THREE.DoubleSide});
  const shapes=[shell(true),shell(false),new THREE.PlaneGeometry(.45,.55).translate(0,.42,0),
    new THREE.PlaneGeometry(.45,.42).translate(0,.43,0)];
  for(const g of shapes)g.computeBoundingSphere();
  crowdShape.computeBoundingSphere();
  const pose=new THREE.Object3D(), tint=new THREE.Color();
  const palette=[0xef2634,0xc41d36,0xe34933,0x263244,0x324760,0x213035,0xf6e8df,0xe4d8c3,0x676772,0x5169a1];
  const sections=[];
  let seed=1531;
  const random=()=>((seed=seed*16807%2147483647)/2147483647);
  for(let n=0;n<16;n++){
    const section=new THREE.Group(),angle=(n+.5)*Math.PI/8;
    const points=[];
    for(const {inR,outR,y0,y1} of tiers){
      const rows=Math.floor((outR-inR)*RS/.85);
      for(let j=0;j<rows;j++){
        const t=(j+.5)/rows,r=inR+(outR-inR)*t;
        const count=Math.floor(Math.PI*(RX+RS)*r/(.55*16));
        for(let i=0;i<count;i++){
          const a=(n+(i+.5)/count)*Math.PI/8;
          if(Math.abs(Math.sin(a*16))<.17 || (j<4&&Math.abs(Math.sin(a*8))<.23))continue;
          points.push([a,r,y0+(y1-y0)*t]);
        }
      }
    }
    // Only one shell mesh per section. Exchange geometry without uploading
    // new instance transforms or creating a draw call per row.
    const rows=new THREE.InstancedMesh(shapes[0],seats,points.length);
    const fans=new THREE.InstancedMesh(crowdShape,crowdMat,points.length);
    fans.name='Wembley supporters';
    let filled=0;
    points.forEach(([a,r,y],i)=>{
      pose.position.set(X+RX*r*Math.cos(a),y,-S-RS*r*Math.sin(a));
      pose.rotation.y=a-Math.PI/2;
      pose.updateMatrix();
      rows.setMatrixAt(i,pose.matrix);
      rows.setColorAt(i,tint.setHex(0xec2337).multiplyScalar(.72+.28*random()));
      if(random()>.94)return;
      fans.setMatrixAt(filled,pose.matrix);
      fans.setColorAt(filled++,tint.setHex(palette[Math.floor(random()*palette.length)]));
    });
    fans.count=filled;
    rows.instanceMatrix.needsUpdate=true;
    if(rows.instanceColor)rows.instanceColor.needsUpdate=true;
    fans.instanceMatrix.needsUpdate=true;
    if(fans.instanceColor)fans.instanceColor.needsUpdate=true;
    rows.computeBoundingSphere();
    fans.computeBoundingSphere();
    section.add(rows,fans);parent.add(section);
    sections.push({rows,fans,x:X+RX*.61*Math.cos(angle),z:-S-RS*.61*Math.sin(angle),level:3});
  }
  return {
    update(camera,q,match,time,light){
      clock.value=time;
      seats.emissive.setRGB(.28*light,.006*light,.009*light);
      distant.color.setScalar(.32+.68*light);
      crowdMat.color.setScalar(.43+.61*light);
      for(const block of sections){
        const {rows,fans,x,z}=block;
        const size=q.detail*camera.zoom/(Math.tan(camera.fov*Math.PI/360)*Math.max(1,Math.hypot(x-camera.position.x,z-camera.position.z)));
        let index=0;
        for(const cut of [.033,.024,.016])if(size<cut*(index<block.level?1.06:.94))index++;
        rows.geometry=shapes[index];
        rows.material=index<2?seats:distant;
        rows.visible=!match||index<2;
        fans.visible=match;
        block.level=index;
      }
    },
    dispose(){for(const geo of shapes)geo.dispose();crowdShape.dispose();seats.dispose();distant.dispose();crowdMat.dispose();}
  };
}
