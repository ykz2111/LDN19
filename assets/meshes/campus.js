// Authored Marylebone exhibits. All dimensions in metres from the support
// plane. A template is shared by the workshops on both sides of the lift.
import * as THREE from 'three';
import {casing,detailKit,point,tube} from './detail.js';

const finish=(roughness,metalness)=>new THREE.MeshStandardMaterial({roughness,metalness,vertexColors:true});
const metal=finish(.27,.75),paint=finish(.34,.17),matte=finish(.81,.02);
const coal=0x202c34,steel=0xc6cece,ivory=0xf5ebd6,orange=0xe86a1d;
const half=Math.PI/2,turn=Math.PI*2;
const cube=new THREE.BoxGeometry(1,1,1),round=new THREE.CylinderGeometry(1,1,1,32);
function fittings(name){
  const {part,finish}=detailKit(name);
  return {part,finish,
    box:(m,c,x,y,z,w,h,d)=>part(cube,m,c,x,y,z,0,0,0,w,h,d),
    disk:(m,c,x,y,z,r,h,rx=0)=>part(round,m,c,x,y,z,rx,0,0,r,h,r),
    casework:(m,c,x,y,z,w,h,d,r)=>part(casing(w,h,d,r),m,c,x,y,z),
    hose:(c,r,points,m=metal)=>part(tube(points.map(a=>point(...a)),r,42,12),m,c)
  };
}

function maquette(){
  const {box,casework,part,finish}=fittings('M35 section model');
  casework(matte,0x765540,0,.03,0,1.98,.06,.87,.012);
  casework(matte,0xe2c895,0,.068,0,1.94,.016,.84,.005);
  // Podium cut away to reveal the piers, atrium and stair strings.
  for(const x of [-.61,0,.61]){
    const levels=x===0?6:4, width=.57;
    for(let i=0;i<levels;i++){
      const y=.08+i*.098;
      box(matte,ivory,x,y,0,width,.013,.47);
      box(paint,0x446963,x,y+.05,-.09,.51,.086,.14);
      for(const side of [-1,1]){
        box(matte,0xc0ad8e,x+side*.24,y+.05,.09,.021,.09,.17);
        for(let j=0;j<7;j++)box(metal,0xb69363,x+side*(.06+j*.028),y+.05,.208,.006,.09,.032);
        const post=new THREE.CylinderGeometry(.008,.009,.093,16);
        for(let j=-2;j<=2;j++)part(post,matte,ivory,x+j*.113,y+.05,side*.174);
      }
      for(let j=0;j<9;j++)box(matte,0xe7d2ac,x,y+.013+j*.01,.03+.018*(i%2?8-j:j),.072,.009,.018);
    }
    box(matte,ivory,x,.08+levels*.098,0,.59,.015,.49);
    for(let j=0;j<10;j++)box(matte,0x698565,x-.217+j*.048,.099+levels*.098,-.066,.042,.024,.195);
  }
  for(let i=0;i<5;i++)box(matte,ivory,0,.079+i*.009,.36-i*.02,.64,.009,.022);
  const crown=new THREE.IcosahedronGeometry(.044,2);
  for(const side of [-1,1])for(let i=0;i<4;i++){
    const x=side*(.48+i*.137),h=.12+.027*Math.sin(i*4+side);
    part(new THREE.CylinderGeometry(.005,.007,h,12),matte,0x685037,x,.078+h/2,.32);
    for(const delta of [-.022,.022])part(crown,matte,delta>0?0x71855a:0x556f53,x+delta,h+.064+delta,.32);
  }
  return finish();
}

function robotArm(){
  const {part,disk,hose,casework,finish}=fittings('CAT robot arm');
  const bolt=new THREE.CylinderGeometry(.013,.013,.014,6);
  for(const [r,y,h,c] of [[.42,.045,.09,coal],[.36,.127,.074,steel],[.31,.2,.08,coal],[.29,.266,.052,orange]])disk(metal,c,.31,y,0,r,h);
  for(let i=0;i<14;i++)part(bolt,metal,steel,.31+.392*Math.cos(i*turn/14),.097,.392*Math.sin(i*turn/14));
  const joints=[[.31,.43,.237],[.75,1.51,.19],[-.42,1.23,.153],[-.84,.85,.107]];
  for(let n=0;n<joints.length;n++){
    const [x,y,r]=joints[n];
    if(n){
      const [ax,ay]=joints[n-1], length=Math.hypot(ax-x,ay-y);
      const angle=Math.atan2(y-ay,x-ax);
      part(casing(length,r*1.65,r*1.6,r*.41,6),paint,orange,(x+ax)/2,(y+ay)/2,0,0,0,angle);
      for(const side of [-1,1])part(casing(length*.51,r*.38,.026,.012),paint,0xa54214,(x+ax)/2,(y+ay)/2,side*r*.8,0,0,angle);
    }
    disk(paint,orange,x,y,0,r,.51-n*.065,half);
    for(const side of [-1,1]){
      const z=side*(.26-n*.0325);
      disk(metal,coal,x,y,z,r*.82,.045,half);
      disk(metal,steel,x,y,z+side*.025,r*.68,.021,half);
      disk(paint,0x36434d,x,y,z+side*.04,r*.49,.02,half);
      for(let i=0;i<8;i++)part(bolt,metal,coal,x+r*.593*Math.cos(i*turn/8),y+r*.593*Math.sin(i*turn/8),z+side*.04,half,0,0,.68);
    }
  }
  casework(paint,orange,.31,.36,0,.49,.28,.4,.06);
  for(let i=0;i<3;i++)hose(i===1?0x3c4748:coal,.029,[[.54,.18,-.21],[.98,.71,-.19],[1,1.68,-.08],[.63,1.84,.076*i],[0,1.66,.08*i],[-.63,1.46,0],[-.84,.9,-.05]],matte);
  for(const [r,y,h,c] of [[.118,.67,.17,steel],[.122,.585,.05,coal],[.092,.47,.18,steel],[.067,.34,.08,coal],[.018,.22,.17,steel]])disk(metal,c,-.84,y,0,r,h);
  for(let i=0;i<7;i++)disk(metal,0x656e76,-.84,.423+i*.019,0,.097,.007);
  disk(matte,0xc6a174,-.84,.056,0,.34,.11);
  return finish();
}

function plotter(){
  const {part,casework,box,disk,hose,finish}=fittings('Plan plotter');
  for(const x of [-.7,.7]){
    casework(paint,coal,x,.53,0,.099,.89,.16,.022);
    casework(metal,0x5f6b6d,x,.145,0,.13,.084,.82,.024);
    for(const z of [-.33,.33]){
      part(round,matte,0x171b23,x,.064,z,0,0,half,.064,.071,.064);
      part(round,metal,steel,x,.064,z,0,0,half,.033,.075,.033);
    }
    hose(0x677780,.016,[[x,.66,0],[x,.25,.23],[x,.28,.53],[x,.65,.59]]);
  }
  box(metal,0x3c5056,0,.35,-.04,1.38,.13,.086);
  casework(paint,0xcdd4d0,0,1.036,0,1.96,.432,.75,.071);
  casework(paint,coal,0,1.08,.21,1.55,.29,.39,.042);
  casework(paint,0x456372,0,1.218,.015,1.49,.083,.615,.024);
  box(matte,0x111515,0,.973,.403,1.48,.05,.024);
  for(let j=0;j<18;j++)disk(matte,coal,-.71+j*.083,1.008,.41,.026,.032,half);
  for(let j=0;j<9;j++)box(matte,coal,-.867,.923+j*.021,.376,.102,.008,.008);
  casework(paint,coal,.867,1.123,.387,.146,.114,.044,.014);
  box(paint,0x66c7c7,.867,1.127,.412,.12,.069,.004);
  for(let i=0;i<3;i++)disk(paint,i===2?0xa4cf7a:steel,.815+.05*i,1.022,.38,.015,.02,half);
  // The drawing curls over the rollers into the hanging canvas cradle.
  for(const cloth of [false,true]){
    const path=new THREE.CatmullRomCurve3((cloth?[[0,.72,.01],[0,.28,.17],[0,.27,.48],[0,.64,.59]]:
      [[0,.97,.4],[0,.94,.46],[0,.72,.5],[0,.41,.41]]).map(v=>point(...v)));
    const sheet=new THREE.PlaneGeometry(1,1,1,32),a=sheet.attributes.position;
    for(let j=0;j<=32;j++){
      const p=path.getPoint(j/32),w=cloth?.69:.56;
      a.setXYZ(j*2,-w,p.y,p.z);a.setXYZ(j*2+1,w,p.y,p.z);
    }
    sheet.computeVertexNormals();part(sheet,matte,cloth?0x344047:ivory);
    if(!cloth)for(let i=0;i<10;i++){
      const p=path.getPoint(.44+i*.046);
      box(matte,0x3a6680,-.17,p.y,p.z+.003,.55+(i%3)*.06,.003,.003);
    }
  }
  return finish();
}

function espresso(){
  const {part,box,disk,hose,casework,finish}=fittings('Café espresso machine');
  const red=0x871928;
  for(const x of [-.39,.39])for(const z of [-.23,.23])disk(matte,coal,x,.025,z,.04,.05);
  casework(paint,red,0,.086,0,.95,.094,.63,.03);
  casework(paint,red,0,.305,-.18,.92,.44,.28,.048);
  casework(paint,red,0,.477,-.034,.97,.196,.53,.05);
  casework(metal,steel,0,.47,.23,.907,.146,.041,.016);
  box(metal,coal,0,.137,.138,.86,.011,.303);
  for(let j=0;j<46;j++)box(metal,steel,-.412+j*.0183,.147,.14,.009,.009,.29);
  for(const side of [-1,1]){
    const x=side*.185;
    for(const [y,r,h,c] of [[.369,.086,.045,coal],[.327,.074,.044,steel],[.301,.078,.015,coal],[.28,.052,.03,steel],[.259,.024,.016,coal]])disk(metal,c,x,y,.126,r,h);
    disk(metal,steel,x,.3,.22,.017,.127,half);disk(matte,coal,x,.3,.327,.023,.163,half);
    for(let i=-2;i<=2;i++)disk(paint,i?coal:0xffae51,x+.044*i,.475,.256,.016,.019,half);
    disk(matte,coal,side*.38,.468,.268,.044,.056,half);
    hose(steel,.009,[[side*.38,.399,.18],[side*.38,.35,.19],[side*.32,.252,.24],[side*.33,.164,.24]]);
    for(const z of [-.24,.163])disk(metal,steel,side*.422,.605,z,.009,.085);
    hose(steel,.008,[[side*.422,.591,-.24],[side*.422,.65,-.23],[side*.422,.65,.145],[side*.422,.59,.163]]);
  }
  for(let j=0;j<3;j++)disk(metal,[coal,steel,ivory][j],0,.47,.26+j*.008,[.058,.053,.045][j],.012,half);
  part(cube,matte,coal,0,.48,.285,0,0,-.7,.004,.046,.006);
  for(let j=-3;j<=3;j++){
    const cup=new THREE.LatheGeometry([[0,0],[.041,0],[.042,.006],[.041,.009],[.037,.04],[.028,.06],[.024,.062],[0,.062]].map(v=>new THREE.Vector2(...v)),28);
    part(cup,paint,ivory,.102*j,.575,-.08);
    part(new THREE.TorusGeometry(.016,.004,8,18),paint,ivory,.102*j,.604,-.043,0,half);
  }
  return finish();
}

const builders={maquette,robotArm,plotter,espresso};
const templates=new Map();
export function campusModel(parent,id,x,y,s,scale=1,yaw=0){
  if(!templates.has(id))templates.set(id,builders[id]());
  const model=templates.get(id).clone(true);
  model.position.set(x,y,-s);model.scale.setScalar(scale);model.rotation.y=yaw;
  parent.add(model);return model;
}
