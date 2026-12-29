import * as T from 'three';
import {origin,gates,towers,trees,tiles,clocks} from './wharfPlan.js';
import {streetTreePrototypes,createFoliageMaterial,createBarkMaterial} from './vegetation.js';
import {createCharacter} from './characters.js';
import {metricBoxes} from './surfaceBoxes.js';

export function buildWharf(surfaces=null){
  const S=surfaces?.materials??{};
  const group=new T.Group(), blocks=[], structure=[], lights=[], towerWindows=[], streetPaving=[], mallPaving=[], details=new T.Group();
  let towerWindowBatch=null;
  group.name='Canary Wharf';
  details.name='Canary Wharf sculpted detail';group.add(details);
  group.position.z=-origin;
  const steel=0x465964, silver=0xb6c4ca, glass=0x39647b, stone=0xbcb7aa, gold=0xffdb94;
  function box(x,y,z,w,h,d,color,lit=false){
    (lit?lights:blocks).push([x,y,-z,w,h,d,color]);
  }
  function towerBox(x,y,z,w,h,d,color){
    towerWindows.push([x,y,-z,w,h,d,color]);
  }
  // One extra draw per pass for opaque architecture. Keep detail and glass out
  // of this shadow batch and use the actual split deck to preserve the wells.
  function structuralBox(x,y,z,w,h,d,color){
    structure.push([x,y,-z,w,h,d,color]);
  }
  function pavingBox(list,x,y,z,w,h,d,color){
    list.push([new T.Matrix4().makeScale(w,h,d).setPosition(x,y,-z),color]);
  }
  function sign(text,x,y,z,w,back=false){
    const c=document.createElement('canvas');c.width=768;c.height=96;
    const ctx=c.getContext('2d');
    ctx.fillStyle='#102842';ctx.fillRect(0,0,768,96);
    ctx.fillStyle='#fff6df';ctx.font='bold 54px sans-serif';ctx.textAlign='center';
    ctx.fillText(text,384,67,732);
    const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;
    const mesh=new T.Mesh(new T.PlaneGeometry(w,w/8),new T.MeshBasicMaterial({map}));
    mesh.position.set(x,y,-z);mesh.rotation.y=back?Math.PI:0;group.add(mesh);return mesh;
  }
  const mat=(color,roughness=.65,metalness=0,extra={})=>new T.MeshStandardMaterial({color,roughness,metalness,...extra});
  function mesh(geo,material,x,y,z,opts={}){
    const m=new T.Mesh(geo,material);m.position.set(x,y,-z);m.castShadow=opts.castShadow??true;m.receiveShadow=true;details.add(m);return m;
  }
  const pavingMaterial=S.paving??mat(0xffffff,.86),mallPavingMaterial=S.granite??S.paving??mat(0xffffff,.82);
  const towerWindowMaterial=S['window-warm']??new T.MeshBasicMaterial({color:gold});
  const tailorWarm=mat(0x6b4a32,.48,0,{emissive:0xffc98a,emissiveIntensity:.22}),
    tailorFabric=mat(0x273b4a,.82),mirror=mat(0x9fb5bd,.08,.75,{envMapIntensity:1.2}),
    floristWrap=mat(0xe7d9bd,.75,0,{transparent:true,opacity:.58,side:T.DoubleSide,depthWrite:false}),
    wetStone=mat(0x53656b,.18,.08);
  const bronze=mat(0x65584b,.3,.78),warmMetal=mat(0xb9a77f,.25,.8),darkStone=mat(0x465451,.88),
    leafMats=[0x526d42,0x687a48,0x77865a,0x9a8b5a].map(c=>mat(c,.82)),
    planterMat=mat(0xaaa79a,.72),bark=createBarkMaterial(),
    foliage={palmate:createFoliageMaterial('palmate'),ovate:createFoliageMaterial('ovate')};
  // Dense, grown London planes give Jubilee Park a mature canopy silhouette.
  const treePrototypes=streetTreePrototypes(8);
  const treePlacements=[];
  for(const [x,z] of [[-144,82],[-128,83],[-112,81],[-96,84],[-82,91],[-124,105],[-100,104],[-76,104],
    [35,87],[57,88],[80,88],[104,88],[128,88],[151,87],[45,101],[70,102],[98,102],[127,101]]){
    if(Math.hypot(x,z-50)<23)continue;
    const variant=(Math.abs(Math.round(x*3+z))%treePrototypes.length),proto=treePrototypes[variant];
    const o=new T.Object3D();o.position.set(x,.04,-z);o.rotation.y=(x*17+z*9)*.017;o.scale.setScalar(.9+((Math.abs(x+z)%6)*.035));o.updateMatrix();
    treePlacements.push({proto,matrix:o.matrix.clone()});
  }
  const buckets=new Map();
  for(const item of treePlacements){const key=item.proto;if(!buckets.has(key))buckets.set(key,[]);buckets.get(key).push(item.matrix);}
  for(const [proto,matrices] of buckets){
    for(const [geo,material] of [[proto.woodGeo,bark],[proto.leafGeo,foliage[proto.foliage]]]){
      const batch=new T.InstancedMesh(geo,material,matrices.length);matrices.forEach((m,i)=>batch.setMatrixAt(i,m));
      batch.instanceMatrix.setUsage(T.StaticDrawUsage);batch.castShadow=true;batch.receiveShadow=true;batch.computeBoundingSphere();details.add(batch);
    }
  }
  // Raised beds have softened stone edges, dark soil and layered ornamental grasses.
  const grasses=new T.InstancedMesh(new T.ConeGeometry(.14,1.35,7,2),new T.MeshStandardMaterial({color:0xffffff,roughness:.72,vertexColors:true}),720);
  let grassIndex=0;
  for(const [cx,cz,w,d] of [[-121,91,57,20],[-148,91,12,24],[68,91,66,19],[145,91,26,20]]){
    const bed=mesh(new T.BoxGeometry(w,.62,d,4,1,2),planterMat,cx,.32,cz);bed.geometry.computeVertexNormals();
    mesh(new T.BoxGeometry(w-1.3,.12,d-1.3),darkStone,cx,.68,cz,{castShadow:false});
    for(let i=0;i<36;i++){
      const px=cx-w*.44+((i*37)%101)/101*w*.88,pz=cz-d*.4+((i*61)%97)/97*d*.8;
      for(let j=0;j<3;j++){
        const n=grassIndex++,height=.55+(i*j%7)*.105,o=new T.Object3D();o.position.set(px+(j-1)*.18,.79+height*.48,-pz);
        o.rotation.set((j-1)*.12,((i*7+j*3)%11)*.4,(j-1)*.3);o.scale.set(.55,height,.55);o.updateMatrix();grasses.setMatrixAt(n,o.matrix);
        grasses.setColorAt(n,new T.Color(leafMats[(i+j)%leafMats.length].color));
      }
    }
  }
  grasses.count=grassIndex;grasses.castShadow=true;details.add(grasses);
  mesh(new T.CylinderGeometry(3.9,4.35,.48,64,3),darkStone,45,.24,42);
  const bronzeFoot=mesh(new T.TorusGeometry(3.45,.16,14,96),warmMetal,45,.52,42);bronzeFoot.rotation.x=Math.PI/2;
  // A sculptural, ribbon-like public-art gesture built from a refined tubular curve.
  const gesturePts=[];
  for(let i=0;i<=120;i++){
    const t=i/120, a=t*Math.PI*3.2;
    gesturePts.push(new T.Vector3(Math.cos(a)*(2.1-.85*t),.75+t*8.2,-Math.sin(a)*(2.1-.85*t)));
  }
  const gesturePath=new T.CatmullRomCurve3(gesturePts,false,'centripetal');
  mesh(new T.TubeGeometry(gesturePath,240,.29,16,false),bronze,45,.75,42);
  for(const [x,z] of [[-151,52],[-131,59],[-111,52],[111,52],[131,59],[151,52]]){
    mesh(new T.CylinderGeometry(.24,.34,.46,24),darkStone,x,.23,z);
    const bollard=mesh(new T.CylinderGeometry(.17,.24,1.05,24,3),warmMetal,x,.98,z);
    mesh(new T.SphereGeometry(.18,24,16),mat(0xe4cda0,.24,.46,{emissive:0x5b3e18,emissiveIntensity:.13}),x,1.53,z);
    // Fine collar and machined base rings catch the low evening light.
    for(const yy of [.57,1.39]){const ring=mesh(new T.TorusGeometry(yy===.57?.23:.175,.035,10,32),bronze,x,yy,z);ring.rotation.x=Math.PI/2;}
    bollard.geometry.computeVertexNormals();
  }
  const benchWood=mat(0x594534,.48),benchFrame=mat(0x34434a,.32,.72);
  for(const [x,z,rot] of [[-125,76,0],[-94,76,0],[58,76,0],[89,76,0],[119,76,0],[-144,101,Math.PI/2]]){
    const seat=new T.Group();seat.position.set(x,0,-z);seat.rotation.y=rot;details.add(seat);
    const legGeo=new T.BoxGeometry(.14,.72,.72),leg1=new T.Mesh(legGeo,benchFrame),leg2=new T.Mesh(legGeo,benchFrame);
    leg1.position.set(-1.16,.37,0);leg2.position.set(1.16,.37,0);seat.add(leg1,leg2);
    for(let i=0;i<5;i++){const slat=new T.Mesh(new T.BoxGeometry(.52,.13,2.7),benchWood);slat.rotation.y=Math.PI/2;slat.position.set(0,.68+i*.155,(i-2)*.49);seat.add(slat);}
    const back=new T.Mesh(new T.BoxGeometry(.5,.82,2.78),benchFrame);back.position.set(0,1.58,-.52);seat.add(back);
    for(let i=0;i<4;i++){const slat=new T.Mesh(new T.BoxGeometry(.18,.1,2.62),benchWood);slat.rotation.y=Math.PI/2;slat.position.set(0,1.28+i*.19,-.78);seat.add(slat);}
    seat.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true;}});
  }
  // Split the deck around each escalator well.
  function deck(l,r,n,s){pavingBox(streetPaving,(l+r)/2,-.18,(n+s)/2,r-l,.36,s-n,stone)}
  deck(-180,180,-110,-35);deck(-180,180,-22,55);deck(-180,180,68,113);
  for(const z of [-40,50]){
    let left=-180;
    for(const x of gates.filter(g=>g[1]===z).map(g=>g[0]).sort((a,b)=>a-b)){
      deck(left,x-3,z+5,z+18);left=x+3;
      // The final tread reaches street height half a metre before the well ends.
      deck(x-3,x+3,z+17.5,z+18);
    }
    deck(left,180,z+5,z+18);
  }
  deck(-180,180,-160,-134);deck(105,115,-134,-110);
  for(let i=-176;i<=176;i+=4){
    for(const [n,s] of [[-110,-35],[-22,55],[68,113]])
      box(i,.002,(n+s)/2,.035,.003,s-n,0x928e85);
  }
  for(let z=-110;z<=112;z+=4)if(z<-35||z>-22&&z<55||z>68)
    box(0,.002,z,360,.003,.035,0x928e85);
  for(const z of [-122,137]){
    box(0,-1,z,430,.3,z<0?24:48,0x23566b);
    for(let i=0;i<130;i++)box(i*71%360-180,-.84,z+i*37%21-10,2+i%8,.02,.09,0x67929c);
  }
  for(const z of [-134,-110,113])for(let x=-179;x<180;x+=3){
    if(z<0&&Math.abs(x-110)<6)continue;
    box(x,.55,z,.09,1.1,.09,steel);box(x,1.1,z,3,.08,.08,silver);
  }
  for(const [x,z,w,d,h,name] of towers){
    const roof=h===235?28:0,H=h-roof;
    structuralBox(x,H/2,z,w,H,d,h===235?0x798f99:glass);
    for(let i=4;i<H;i+=4){
      box(x,i,z,w+.45,.47,d+.45,silver);
      for(let j=-18;j<18;j+=3)if((i*7+j*11+200)%17<4)
        towerBox(x+j,i-1.6,z+d/2+.03,2.7,2,.05,gold);
    }
    for(const k of [-1,1])for(let i=-18;i<=18;i+=3){
      box(x+i,H/2,z+k*d/2,.22,H,.45,silver);
      box(x+k*w/2,H/2,z+i,.45,H,.22,silver);
    }
    if(roof){
      const top=new T.Mesh(new T.ConeGeometry(w/Math.SQRT2,roof,4),new T.MeshStandardMaterial({color:silver}));
      top.rotation.y=Math.PI/4;top.position.set(x,H+roof/2,-z);group.add(top);
      box(x,h,z,.85,1,.85,0xff3322,true);
    }
    structuralBox(x,3,z+d/2+1,17,6,2,steel);sign(name,x,4.4,z+d/2+2.03,13,true);
  }
  // Reuters Plaza, Cabot Square and the converted dock warehouses.
  for(const [x,z] of clocks){
    box(x,2,z,.17,4,.17,steel);
    for(const k of [-1,1]){
      const face=new T.Mesh(new T.CircleGeometry(.73,32),new T.MeshBasicMaterial({color:0xfff9df}));
      face.rotation.y=k<0?Math.PI:0;
      face.position.set(x,4,-z+k*.1);group.add(face);
      box(x,4.27,z-k*.13,.05,.54,.035,steel);
      box(x+.19,4,z-k*.13,.38,.07,.035,steel);
    }
  }
  const fountainX=91,fountainS=-52;
  for(const [r,h,y,color] of [[5,.5,.25,silver],[4.65,.08,.51,glass],[.65,2,1.5,silver],[2,.15,2.5,glass]]){
    const basin=new T.Mesh(new T.CylinderGeometry(r,r,h,40),new T.MeshStandardMaterial({color}));
    basin.position.set(fountainX,y,-fountainS);group.add(basin);
  }
  for(let x=40;x<=172;x+=22){
    structuralBox(x,9,-157,21.9,18,13,0x985e43);
    for(let i=-8;i<=8;i+=4)for(let y=2;y<18;y+=4)
      box(x+i,y,-150.4,2.2,2.8,.3,steel);
  }
  for(const [x,z,label] of [[36,38,'Reuters Plaza'],[-104,37,'Jubilee Park'],[91,-59,'Cabot Square'],
    [-80,-56,'Canada Square'],[110,-149,'West India Quay'],[0,111,'South Dock']]){
    box(x,1,z,.16,2,.16,steel);
    sign(label,x,2,z+.12,6,true);sign(label,x,2,z-.12,6);
  }
  // Two bridges turn the dock edges into traversable looking public spaces.
  for(const [x,z,w] of [[-42,-122,48],[73,137,72]]){
    const bridge=mesh(new T.BoxGeometry(w,.62,5.4,32,1,7),mat(0xb9b7ac,.52,.08),x,-.3,z);
    bridge.geometry.computeVertexNormals();
    for(const side of [-1,1]){
      const railCurve=new T.CatmullRomCurve3([
        new T.Vector3(x-w/2,-.25,-z+side*2.7),new T.Vector3(x-w*.35,.7,-z+side*2.7),
        new T.Vector3(x-w*.15,1,-z+side*2.7),new T.Vector3(x,1.08,-z+side*2.7),
        new T.Vector3(x+w*.15,1,-z+side*2.7),new T.Vector3(x+w*.35,.7,-z+side*2.7),
        new T.Vector3(x+w/2,-.25,-z+side*2.7)
      ]);
      mesh(new T.TubeGeometry(railCurve,88,.055,10,false),warmMetal,0,0,0);
      for(let i=0;i<=Math.floor(w/2);i++){
        const px=x-w/2+i*2,pier=mesh(new T.CylinderGeometry(.035,.045,.58,10),benchFrame,px,.05,z+side*2.7);
        pier.castShadow=false;
      }
    }
    for(let i=0;i<Math.floor(w/2);i++)box(x-w/2+i*2,-.01,z,.035,.01,4.2,0x596260);
  }
  // A legible, occupied lobby frontage for One Canada Square.
  const lobby=mesh(new T.BoxGeometry(15.6,5.8,.34,40,12,1),mat(0x193246,.22,.38,{transparent:true,opacity:.66}),0,3,-5+22.18);
  lobby.name='One Canada Square glazed entrance';
  for(const x of [-7.2,-4.8,-2.4,0,2.4,4.8,7.2]){
    box(x,3,-5+22.38,.075,5.25,.12,0xb0bec2);
    box(x,5.64,-5+22.39,2.28,.07,.12,0x92a6ad);
  }
  box(0,.35,-5+22.42,15.2,.7,.5,0x746e60);
  sign('ONE CANADA SQUARE',0,5.12,-5+22.48,10);
  for(const x of [-4.3,4.3]){
    for(const h of [1.35,2.7]){
      const light=mesh(new T.BoxGeometry(1.25,.045,.035),new T.MeshBasicMaterial({color:0xffe6b3}),x,h,-5+22.5,{castShadow:false});
      light.material.toneMapped=false;
    }
    const planter=mesh(new T.BoxGeometry(2.4,.74,1.05,3,1,2),planterMat,x,.38,-5+20.4);
    planter.geometry.computeVertexNormals();
    for(let j=0;j<9;j++){
      const plant=mesh(new T.SphereGeometry(.24,14,10),leafMats[j%leafMats.length],x-1+j*.25,1.08,-5+20.4+((j%3)-1)*.27);
      plant.scale.set(.65,1.5,.75);
    }
  }
  // Stone paving, brass inlays and understated pool light rings at Cabot Square.
  for(let i=0;i<4;i++){
    const ring=mesh(new T.TorusGeometry(5.5+i*1.35,.055,10,128),warmMetal,fountainX,.09,fountainS);
    ring.rotation.x=Math.PI/2;
  }
  for(let i=0;i<64;i++){
    const a=i/64*Math.PI*2,x=fountainX+Math.cos(a)*7.15,z=fountainS+Math.sin(a)*7.15;
    const lamp=mesh(new T.SphereGeometry(.075,16,10),new T.MeshBasicMaterial({color:0xc2e8ef}),x,.14,z,{castShadow:false});
    lamp.material.toneMapped=false;
  }
  // Recessed linear lights beneath dock-edge benches and bridge landings.
  for(const z of [-134,113])for(const x of [-160,-140,-120,-100,-80,80,100,120,140,160]){
    const strip=mesh(new T.BoxGeometry(1.8,.035,.12),new T.MeshBasicMaterial({color:0xb8dbe2}),x,.18,z);
    strip.material.toneMapped=false;
  }
  const weather={film:0,puddles:0,snow:0,evening:false,rain:0};
  const wetPaving=new T.MeshStandardMaterial({color:0xbcb7aa,roughness:.72,metalness:.04});
  const puddleMat=new T.MeshStandardMaterial({color:0x738a91,roughness:.12,metalness:.3,transparent:true,opacity:.36});
  const snowMat=new T.MeshStandardMaterial({color:0xf0f4f3,roughness:.92});
  const reflectiveAreas=[];
  for(const [x,z,w,d] of [[0,18,38,7],[-42,48,36,3],[36,50,24,7],[-104,50,28,8],[fountainX,fountainS,22,22],[0,-40,35,7]]){
    const puddle=mesh(new T.CircleGeometry(1,48),puddleMat,x,.035,z,{castShadow:false});puddle.rotation.x=-Math.PI/2;
    puddle.scale.set(w*.5,d*.5,1);
    const slick=mesh(new T.PlaneGeometry(w,d,20,8),wetPaving,x,.012,z,{castShadow:false});slick.rotation.x=-Math.PI/2;
    const snow=mesh(new T.PlaneGeometry(w,d,1,1),snowMat,x,.042,z,{castShadow:false});snow.rotation.x=-Math.PI/2;
    reflectiveAreas.push({puddle,slick,snow,rx:w*.5,rz:d*.5,phase:x*1.17+z*.43});
  }
  for(let i=0;i<4;i++){
    const ripple=mesh(new T.TorusGeometry(1,.018,6,64),new T.MeshBasicMaterial({color:0xd9eef3,transparent:true,opacity:.28}),fountainX,.62,fountainS,{castShadow:false});
    ripple.rotation.x=Math.PI/2;reflectiveAreas.push({ripple,phase:i*Math.PI*.5});
  }
  const puddleLights=[
    new T.PointLight(0xffd5a0,0,25,2),new T.PointLight(0x9ccce8,0,27,2)
  ];
  puddleLights[0].position.set(0,4,-25);puddleLights[1].position.set(-104,4,-45);
  details.add(...puddleLights);
  let leafSnow=null;
  function updateWeather(state={}){
    weather.film=T.MathUtils.clamp(state.film??state.rain??0,0,1);
    weather.puddles=T.MathUtils.clamp(state.puddles??weather.film*.35,0,1);
    weather.snow=T.MathUtils.clamp(state.snow??0,0,1);weather.evening=!!state.evening;
    weather.rain=T.MathUtils.clamp(state.rain??0,0,1);
    const wet=weather.film,snow=weather.snow,night=weather.evening;
    if(towerWindowBatch)towerWindowBatch.visible=night;
    wetPaving.roughness=T.MathUtils.lerp(.76,.19,wet);wetPaving.metalness=.025+wet*.18;
    wetPaving.color.setRGB(.74-.08*wet,.72-.04*wet,.67+.08*wet);
    puddleMat.opacity=.08+weather.puddles*.54;puddleMat.roughness=.3-weather.puddles*.23;
    snowMat.opacity=.12+snow*.88;snowMat.transparent=snow<.05;
    for(const [i,area] of reflectiveAreas.entries()){
      if(area.ripple){const a=(performance.now()*.00072+area.phase)%(Math.PI*2),scale=.22+(a/Math.PI/2)*1.35;
        area.ripple.scale.setScalar(scale);area.ripple.material.opacity=weather.rain*.2*(1-a/Math.PI/2);continue;}
      area.puddle.material=puddleMat;area.puddle.visible=weather.puddles>.025;
      area.slick.material=wetPaving;area.slick.visible=wet>.025;
      area.snow.material=snowMat;area.snow.visible=snow>.06;
      area.puddle.scale.set(area.rx*(1+Math.sin(performance.now()*.00045+area.phase)*weather.rain*.018),
        area.rz*(1+Math.cos(performance.now()*.00037+area.phase)*weather.rain*.022),1);
      area.snow.material.opacity=.2+snow*.8;
    }
    const glint=(night?.7:.16)+wet*.9;
    puddleLights[0].intensity=glint;puddleLights[1].intensity=glint*.7;
    const nowSnow=weather.snow>.06;
    if(nowSnow!==leafSnow){
      leafSnow=nowSnow;
      for(const child of details.children)if(child.isInstancedMesh){
        const tree=treePrototypes.find(p=>p.leafGeo===child.geometry);
        if(tree)child.material=nowSnow?snowLeaf:foliage[tree.foliage];
      }
    }
    return weather;
  }
  const snowLeaf=foliage.palmate.clone();snowLeaf.color.set(0xdce5e6);snowLeaf.roughness=.9;
  for(const [x,z,label] of [[-40,41,'Canada Place ↑'],[-40,-32,'Cabot Place →'],[-40,-20,'Jubilee Place ↑']]){
    sign(label,x,-1.34,z,7,z!==-20);
  }
  for(const [x,z] of trees){
    box(x,.012,z,17,.02,15,0x647848);box(x,2,z,.54,4,.54,0x604734);
    const crown=new T.Mesh(new T.DodecahedronGeometry(3.2),new T.MeshStandardMaterial({color:x%2?0xa6662e:0x787634,flatShading:true}));
    crown.position.set(x,5,-z);group.add(crown);
  }
  const ribOffsets=[5,7,9,11,13,15,17];
  const ribs=new T.InstancedMesh(new T.TorusGeometry(5,.12,6,24,Math.PI),
    new T.MeshStandardMaterial({color:silver}),gates.length*ribOffsets.length);
  ribs.name='Wharf canopy ribs';
  ribs.castShadow=ribs.receiveShadow=true;
  group.add(ribs);
  let ribIndex=0;
  for(const [x,z,name] of gates){
    const shell=new T.Mesh(new T.CylinderGeometry(5,5,14,32,1,true,0,Math.PI),
      new T.MeshStandardMaterial({color:0x8bc4db,transparent:true,opacity:.38,side:T.DoubleSide}));
    shell.rotation.order='ZXY';shell.rotation.z=Math.PI/2;shell.rotation.x=Math.PI/2;
    shell.position.set(x,1,-z-11.5);group.add(shell);
    for(const offset of ribOffsets)
      ribs.setMatrixAt(ribIndex++,new T.Matrix4().makeTranslation(x,1,-z-offset));
    for(const k of [-1,1]){
      box(x+k*5,.5,z+11.5,.25,1,14,steel);
      box(x+k*3,-2.5,z+11.5,.12,5,13,steel);
    }
    for(let i=0;i<50;i++){
      const y=-5+(i+1)/10;
      box(x,y-.1,z+5.125+i/4,5.9,.2,.25,i%2?steel:silver);
      for(const k of [-1,1])box(x+k*2.9,y+.5,z+5.125+i/4,.2,1,.25,silver);
    }
    structuralBox(x+6,-.6,z+7,3,8.8,3,steel);
    for(const y of [0,-5]){
      for(const k of [-1,1])box(x+6+k*.56,y+1.25,z+5.46,1.07,2.5,.08,silver);
      sign('LIFT',x+6,y+2.85,z+5.4,2.6);
    }
    sign(name+'  ·  ↓',x,4.35,z+18.6,6,true);
    sign(name+'  ·  Way out ↑',x,-1.7,z+4.9,7);
    if(!x){
      const ring=new T.Mesh(new T.TorusGeometry(.92,.2,10,40),new T.MeshBasicMaterial({color:0xd32332}));
      ring.position.set(x-6,3,-z-19);group.add(ring);
      box(x-6,1.5,z+19,.14,3,.14,steel);
      sign('UNDERGROUND',x-6,3,z+19.23,3.1,true);
      sign('Jubilee line',x,3.54,z+18.6,6,true);
    }
  }
  function floristDisplay(u,v,a){
    const px=u-a*.58,pz=v;
    const stonePatch=mesh(new T.BoxGeometry(.86,.018,.86),wetStone,px,-4.985,pz,{castShadow:false});
    stonePatch.name='Wharf florist wet stone';
    box(px,-4.72,pz,.42,.45,.42,0x59666a);
    box(px,-4.48,pz,.46,.06,.46,0xa7b0aa);
    for(let k=-1;k<=1;k++){
      const fx=px+k*.055,fz=pz+k*.13;
      box(fx,-4.25,fz,.055,.5,.055,0x4f7048);
      box(fx,-3.98,fz,.16,.14,.16,[0xa44230,0xeed494,0x9b5b86][Math.abs(k+1)]);
      const wrap=mesh(new T.CylinderGeometry(.11,.2,.46,8,1,true),floristWrap,fx,-4.18,fz,{castShadow:false});
      wrap.name='Wharf florist wrapping';
    }
  }
  function tailorDisplay(u,v,a){
    const px=u-a*.62,pz=v;
    const rail=mesh(new T.CylinderGeometry(.025,.025,1.5,8),warmMetal,px,-2.25,pz,{castShadow:false});
    rail.name='Wharf tailor rail';rail.rotation.x=Math.PI/2;
    const jacket=mesh(new T.BoxGeometry(.22,.72,.42),tailorFabric,px,-3.02,pz+.25);
    jacket.name='Wharf tailor jacket';
    mesh(new T.BoxGeometry(.18,.58,.16),tailorFabric,px,-3.12,pz-.02);
    mesh(new T.BoxGeometry(.18,.58,.16),tailorFabric,px,-3.12,pz+.52);
    box(px,-4.55,pz-.55,.5,.8,.5,0x6b4a32);
    box(px,-4.12,pz-.55,.56,.08,.56,0xb9a77f);
    const fitting=mesh(new T.PlaneGeometry(.62,1.55),mirror,px-a*.18,-3.55,pz-.62,{castShadow:false});
    fitting.name='Wharf fitting mirror';fitting.rotation.y=a*Math.PI/2;
  }
  const shops=['BOOKS','FLORIST','CAFÉ','TAILOR','DELI','OPTICIANS','JEWELLERY'];
  for(const [x,z] of tiles){
    for(let i=-4;i<=4;i+=2){
      box(x+i,-4.999,z,.022,.002,10,0x948679);
      box(x,-4.999,z+i,10,.002,.022,0x948679);
    }
    for(const k of [-1,1])box(x+k*2.7,-4.996,z,.09,.003,10,0x76614c);
    pavingBox(mallPaving,x,-5.1,z,10,.2,10,0xddd4c4);
    for(const k of [-1,1])box(x+3*k,-.45,z,.34,.08,10,0xffefd0,true);
    for(const [a,b] of [[1,0],[-1,0],[0,1],[0,-1]]){
      if(tiles.some(([u,v])=>u===x+a*10&&v===z+b*10))continue;
      const gate=b===1&&gates.some(([u,v])=>x===u&&z===v);
      const index=Math.abs(x/10+z/10+2*a+b)%shops.length,shop=shops[index];
      const florist=x===-40&&z===30&&a===1,tailor=x===-40&&z===30&&a===-1;
      if(!gate && (x!==0||z!==50)){
        const fascia=sign(shop,x+a*4.76,-.94,z+b*4.76,5,b===-1);
        if(a)fascia.rotation.y=-a*Math.PI/2;
      }
      for(let j=-4;j<=4;j+=2){
        if(gate&&j>=-2)continue;
        const u=x+a*5+b*j,v=z+b*5+a*j;
        box(u,-2.7,v,a?.12:2,4.6,b?.12:2,steel);
        if(tailor){
          const pane=mesh(new T.BoxGeometry(a ? .1 : 1.88,3,b ? .1 : 1.88),tailorWarm,u-a*.1,-3,v,{castShadow:false});
          pane.name='Wharf tailor warm window';
        }else box(u-a*.1,-3,v-b*.1,a?.1:1.88,3,b?.1:1.88,j%4?0x6792a0:0xc2986c);
        if(x===0&&z===50){
          box(u-a*.18,-2.72,v-b*.18,a?.18:1.9,4.4,b?.18:1.9,0x939fa1);
          continue;
        }
        if(j && !gate){
          if(florist)floristDisplay(u,v,a);
          else if(tailor)tailorDisplay(u,v,a);
          else for(let row=0;row<3;row++){
            const h=-4.06+row*.74;
            box(u-a*.23,h,v-b*.23,a?.29:1.88,.07,b?.29:1.88,silver);
            for(let k=-2;k<=2;k++){
              const height=.18+Math.abs(x+z+k*5+j+row)%4*.085;
              const tint=[0xa44230,0xeed494,0x345368,0x55715d][Math.abs(row+j+k)%4];
              box(u-a*.24+b*k*.31,h+height/2,v-b*.24+a*k*.31,.22,height,.22,tint);
            }
          }
        }
        box(u-a*.14,-1.34,v-b*.14,a?.12:2,.13,b?.12:2,gold,true);
      }
    }
  }
  for(let i=-3;i<=3;i+=2){
    box(i,-4.45,47.5,.4,1.1,1.7,silver);
    box(i,-3.86,47.5,.42,.12,1.73,steel);
    box(i,-3.77,48,.25,.06,.25,0xf5c23b,true);
    box(i,-2.7,45.45,.52,4.6,.6,steel);
  }
  sign('Jubilee   ·   Baker Street',0,-1.45,46,7,true);
  const opaque=new T.MeshStandardMaterial();
  for(const [items,mat] of [[structure,opaque],[blocks,opaque],[lights,new T.MeshBasicMaterial()]]){
    const batch=new T.InstancedMesh(new T.BoxGeometry(),mat,items.length);
    items.forEach(([x,y,z,w,h,d,c],i)=>{
      batch.setMatrixAt(i,new T.Matrix4().makeScale(w,h,d).setPosition(x,y,z));
      batch.setColorAt(i,new T.Color(c));
    });
    batch.castShadow=items===structure;
    if(batch.castShadow)batch.name='Wharf structure';
    batch.receiveShadow=true;group.add(batch);
  }
  const unit=new T.BoxGeometry();
  const streetPavingMesh=metricBoxes(unit,pavingMaterial,streetPaving);
  streetPavingMesh.name='Wharf street paving';streetPavingMesh.castShadow=true;streetPavingMesh.receiveShadow=true;group.add(streetPavingMesh);
  const mallPavingMesh=metricBoxes(unit,mallPavingMaterial,mallPaving);
  mallPavingMesh.name='Wharf mall paving';mallPavingMesh.castShadow=false;mallPavingMesh.receiveShadow=true;group.add(mallPavingMesh);
  unit.dispose();
  if(towerWindows.length){
    towerWindowBatch=new T.InstancedMesh(new T.BoxGeometry(),towerWindowMaterial,towerWindows.length);
    towerWindows.forEach(([x,y,z,w,h,d],i)=>towerWindowBatch.setMatrixAt(i,new T.Matrix4().makeScale(w,h,d).setPosition(x,y,z)));
    towerWindowBatch.instanceMatrix.setUsage(T.StaticDrawUsage);towerWindowBatch.computeBoundingSphere();
    towerWindowBatch.name='Wharf tower windows';towerWindowBatch.castShadow=false;towerWindowBatch.receiveShadow=false;towerWindowBatch.visible=false;group.add(towerWindowBatch);
  }
  const people=[];
  const rng=(()=>{let seed=20191119;return()=>{seed=(Math.imul(seed,1664525)+1013904223)|0;return(seed>>>0)/4294967296;};})();
  const crowdSpots=[
    [-112,62,'employee',Math.PI],[-106,62,'employee',Math.PI],[-78,61,'tourist',0],[-73,61,'tourist',0],
    [35,66,'student',Math.PI],[39,67,'student',Math.PI],[65,58,'employee',-Math.PI/2],[-135,77,'parent',.3],
    [122,66,'tourist',Math.PI],[126,66,'tourist',Math.PI],[-55,-35,'employee',0],[82,-27,'tourist',Math.PI]
  ];
  for(let i=0;i<crowdSpots.length;i++){
    const [x,z,role,yaw]=crowdSpots[i],actor=createCharacter(role,rng,{outdoor:true});
    actor.group.position.set(x,0,-z);actor.group.rotation.y=yaw;
    actor.group.userData.wharfActor={phase:rng()*Math.PI*2,walk:i%3!==0,homeX:x,homeZ:z,range:.55+rng()*1.1,speed:.22+rng()*.42};
    details.add(actor.group);people.push(actor.group);
  }
  let crowdTime=0;
  function update(dt=0,state={}){
    const weatherNow=updateWeather(state);crowdTime+=Math.min(.08,dt);
    for(const person of people){
      const a=person.userData.wharfActor;if(!a.walk)continue;
      a.phase+=dt*a.speed;const along=Math.sin(a.phase)*a.range,across=Math.cos(a.phase*.63)*.22;
      person.position.x=a.homeX+along;person.position.z=-(a.homeZ+across);
      person.rotation.y=Math.atan2(Math.cos(a.phase)*a.range*.5,-Math.sin(a.phase*.63)*.14)+Math.PI/2;
      person.children.forEach((part,index)=>{if(index===0&&part.isGroup)part.rotation.y=Math.sin(crowdTime*.72+a.phase)*.12;});
    }
    return weatherNow;
  }
  return {group,update,updateWeather,details,people};
}
