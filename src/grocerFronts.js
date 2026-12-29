import * as THREE from 'three';
import { InteriorKit, canvasTexture, fitText } from './interiorKit.js';
import { groceries } from './groceryPlan.js';
import { terrainY } from './coords.js';

function board(text, background, colour, sub='') {
  return canvasTexture(768,256,(g,w,h)=>{
    g.fillStyle=background;g.fillRect(0,0,w,h);
    fitText(g,text,w/2,sub?86:131,w-55,sub?96:138,colour,750);
    if(sub)fitText(g,sub,w/2,183,w-42,66,'white',500);
  });
}

function express() {
  return canvasTexture(1024,256,(g,w,h)=>{
    g.fillStyle='#fffef9'; g.fillRect(0,0,w,h);
    fitText(g,'TESCO',262,105,446,133,'#c92929',900);
    g.font='italic bold 144px Georgia';g.fillStyle='#164481';
    g.textBaseline='middle';g.fillText('express',741,130,471);
    g.transform(1,0,-.7,1,0,0);
    for(let i=0;i<5;i++) g.fillRect(180+i*90,185,69,21);
  });
}

// A shallow, real display behind the glass retains parallax as you pass.
function display(k,spec,glass) {
  const local=spec.id==='sainsburys';
  const w=spec.width, h=local?2.7:4.7;
  k.ibox('matte',0x2e3332,0,2.4,1.64,w,4.8,.12);
  for(let i=0;i<w-1;i++){
    const x=i-w/2+.92;
    if (Math.abs(x-spec.entryX)<1.76 || Math.abs(x-spec.exitX)<1.42) continue;
    k.ibox('matte',0x505150,x,1.02,1.36,.98,2.04,.38);
    for(let j=0;j<5;j++){
      const y=.18+.355*j;
      k.ibox('satin',0xeee2cb,x,y,1.25,1,.04,.65);
      for(let f=0;f<6;f++){
        const colours=[0xab3034,0xe6b54d,0xc0daa1,0xf2d6a5,0x6a8b47,0xd66c3b,0x227e86];
        k.ibox('satin',colours[(i*3+j*4+Math.floor(f/3))%7],x+f*.156-.389,y+.153,1.067,.142,.263,.173);
      }
    }
    if(i%3===0)k.ibox('glow',0xffefa8,x,2.525,.96,2.6,.034,.075);
  }
  k.box(glass,0,h/2,.016,w,h,.025);
  const bays=local?14:8;
  for(let i=0;i<=bays;i++)k.ibox('metal',0x343338,w*(i/bays-.5),h/2,-.032,.067,h,.096);
  for(const z of [spec.entryX,spec.exitX]){
    if(z==null)continue;
    k.ibox('matte',0x252327,z,1.258,1.508,2.38,2.516,.074);
    for(const a of [-1,1]){
      k.ibox('glow',0xffedd0,z,.075+2.035*(a+1)/2,1.45,1.636,.03,.021);
      k.ibox('metal',0x24242b,z+1.115*a,1.265,-.117,.089,2.53,.145);
      k.ibox('metal',0x333336,z+.844*a,1.265,-.113,.041,2.53,.049);
      k.box(glass,z+.977*a,1.248,-.106,.269,2.496,.01);
    }
    for(let j=-7;j<=7;j++)k.iball('satin',0xf3eddd,z+j*.144,1.16,-.144,.046,.046,.014);
    const entering=z===spec.entryX;
    k.sign(board(entering?'Entry':'Exit only',entering?'#28834d':'#ac3132','#ffffff'),z,1.25,-.155,.511,.162);
    k.ibox('metal',0x232326,z,2.518,-.125,2.34,.106,.141);
    k.ibox('matte',0x28272a,z,.022,-.224,2.25,.04,.428);
  }
}

function civic(k,spec,walls) {
  // Brent Civic Centre (Hopkins Architects): Exhibition Way east elevation
  // hosting Sainsbury's Local + two stepped 12-storey flanking wings + iconic
  // 9-storey circular timber-finned Council Chamber rotunda & tension-glass atrium.
  const S=k.S;
  k.box(S['render-ivory'],-11.98,10.2,48.02,68.6,23.6,92.56);
  k.box(S['render-ivory'],-11.98,-0.8,48.02,69.0,1.6,93.0);
  // 12-storey northern & southern architectural studio wings framing central atrium
  k.box(S['brick-buff'],-22.0,29.0,16.0,46.0,15.5,27.0);
  k.box(S['brick-buff'],-22.0,29.0,78.0,46.0,15.5,27.0);
  // Translucent sky-lit central atrium roof spanning between the north & south wings (~30 m high)
  k.box(S['glass-dark'],-24.0,28.8,47.0,40.0,1.8,35.0);
  // Iconic 9-storey circular timber-finned Council Chamber drum (radius 18.2 m, height 34 m)
  k.icyl('timber',0xa87d56,-34.0,17.0,47.5,18.2,34.0);
  k.icyl('glass-dark',0x6c808e,-34.0,19.5,47.5,18.45,14.5);
  for(let a=0;a<24;a++){
    const th=(a/24)*Math.PI*2;
    k.ibox('timber',0xb4865c,-34.0+Math.cos(th)*18.55,17.5,47.5+Math.sin(th)*18.55,0.22,31.0,0.48,-th);
  }
  k.box(S['glass-dark'],-11.98,13.19,1,68.6,17.6,1.98);
  for(let t=-45.7;t<22;t+=1.46)k.ibox('satin',0xac825b,t,13.18,-.173,.138,17.55,.47);
  for(let i=0;i<5;i++)k.ibox('satin',0x858985,-11.98,4.52+i*4.25,-.06,68.6,.14,.68);
  for(const [x,w] of [[-30.65,31.29],[18.68,7.36]])k.box(S.glass,x,2.206,.88,w,4.41,1.74);
  for(let y=6.9;y<21;y+=4.13)k.box(S['glass-dark'],-46.36,y,48, .15,2.36,91);
  for(let z=2;z<94;z+=2.9)k.ibox('satin',0xac895f,-46.5,13.3,z,.29,17.21,.164);
  k.ibox('matte',0x3c343d,0,3.54,.013,30,1.76,.165);
  k.sign(board("Sainsbury's",'#3c343d','#ffb22b','Local'),spec.entryX,3.47,-.104,3.24,1.39);
  k.sign(board('Argos','#dc4327','#ffffff'),-8.401,3.636,-.098,2.244,.961);
  k.sign(board('Exit only','#3c343d','#ffffff'),spec.exitX,3.241,-.102,2.09,.651);
  k.sign(board("Sainsbury's Local",'#3c343d','#ffb22b'),1,3.48,-.104,6.1,1.39);
  const atm=-13.737;
  k.ibox('satin',0xf9941d,atm,1.331,-.047,2.467,2.662,.185);
  k.sign(board("Sainsbury’s Bank",'#f99316','#ffffff','Free cash withdrawals'),atm,2.087,-.146,1.99,.686);
  k.ibox('metal',0xc2bdb2,atm,1.168,-.181,.846,1.014,.146);
  k.ibox('satin',0x192331,atm,1.174,-.265,.689,.72,.066);
  k.ibox('glow',0x689fa8,atm-.043,1.288,-.305,.371,.21,.03);
  k.ibox('metal',0x8c939a,atm,.962,-.319,.561,.068,.186);
  walls.push([77.99,172.6,399.1,468]);
}

// February 2026 Béton / Tesco Express frontage. Not called: the live street is early November 2019.
function beton(k,spec) {
  const S=k.S;
  // 45 m street wall from the north corner to the end of unit 3, with foundation skirt into Samovar slope.
  k.box(S['brick-grey'],-15.27,18.2,17.4,45.05,39.6,31.3);
  k.box(S['brick-grey'],-15.27,21.36,.881,45.05,33.32,1.756);
  k.box(S['glass-dark'],-22.55,2.337,.892,30.591,4.67,1.772);
  for(let j=0;j<11;j++)for(let i=0;i<15;i++){
    const x=5.75-i*3,y=6.349+j*3;
    k.ibox('metal',0x433e3e,x,y,-.066,1.87,2.43,.152);
    k.box(S.glass,x,y,-.155,1.712,2.24,.043);
    k.ibox('metal',0x222326,x-.279,y,-.186,.066,2.26,.051);
    k.ibox('satin',0x615f5d,x,y-1.189,-.212,1.83,.083,.315);
  }
  for(let i=0;i<=9;i++)k.box(S['brick-grey'],6.959-i*4.95,2.37,-.087,.684,4.74,.47);
  for(let j=0;j<9;j++)k.ibox('metal',0x353639,0,4.062+j*.068,-.06,14.4,.046,.082);
  k.ibox('satin',0xe8e5e2,spec.entryX,3.268,-.165,3.647,1.026,.137);
  const sign=express();
  k.sign(sign,spec.entryX,3.268,-.243,3.615,.995);
  k.ibox('satin',0x225ab5,6.93,3.575,-.628,.121,1.12,.99);
  for(const a of [-1,1])k.sign(sign,6.93+.064*a,3.575,-.628,.99,.47,a*Math.PI/2);
  k.sign(board('itsu','#282323','#f8e6e5'),-13.11,3.51,-.103,3.08,.914);
}

export function buildGrocerFronts(root,surfaces,walls) {
  const glass=new THREE.MeshStandardMaterial({color:0xb4d0d5,roughness:.09,metalness:.45,
    transparent:true,opacity:.32,depthWrite:false,envMapIntensity:1.35});
  for(const spec of Object.values(groceries)){
    const k=new InteriorKit(surfaces);
    k.group.position.set(spec.face[0],terrainY(spec.face[0],spec.face[1]),-spec.face[1]);
    k.group.rotation.y=spec.rot;
    k.group.name=spec.name;
    display(k,spec,glass);
    if(spec.id==='quadrant'){
      const [x,s]=spec.face;
      k.box(k.S['brick-red'],0,10,9,24,22,14.6);
      k.box(k.S['brick-buff'],0,12.85,1,24,16.3,1.9);
      for(let j=0;j<5;j++)for(let i=-3;i<=3;i++){
        k.box(k.S['glass-dark'],i*3.1,6.3+j*3,-.03,1.9,1.82,.16);
        k.ibox('metal',0x44484a,i*3.1,6.3+j*3,-.13,.05,1.82,.08);
      }
      k.ibox('satin',0x164481,0,3.8,-.12,spec.width,1.8,.22);
      k.sign(express(),spec.entryX,3.8,-.25,4.7,1.18);
      k.sign(board('QUADRANT COURT','#164481','#ffffff'),-2.7,3.8,-.25,5.8,1.18);
      walls.push([x-12.3,x+12.3,s-16.6,s+.35]);
    }else civic(k,spec,walls);
    root.add(k.flush());
  }
}
