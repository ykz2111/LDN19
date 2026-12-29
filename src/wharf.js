import * as T from 'three';
import {origin,gates,towers,trees,tiles,clocks} from './wharfPlan.js';

export function buildWharf(){
  const group=new T.Group(), blocks=[], lights=[];
  group.position.z=-origin;
  const steel=0x465964, silver=0xb6c4ca, glass=0x39647b, stone=0xbcb7aa, gold=0xffdb94;
  function box(x,y,z,w,h,d,color,lit=false){
    (lit?lights:blocks).push([x,y,-z,w,h,d,color]);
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
  // Split the deck around each escalator well.
  function deck(l,r,n,s){box((l+r)/2,-.18,(n+s)/2,r-l,.36,s-n,stone)}
  deck(-180,180,-110,-35);deck(-180,180,-22,55);deck(-180,180,68,113);
  for(const z of [-40,50]){
    let left=-180;
    for(const x of gates.filter(g=>g[1]===z).map(g=>g[0]).sort((a,b)=>a-b)){
      deck(left,x-3,z+5,z+18);left=x+3;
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
    box(x,H/2,z,w,H,d,h===235?0x798f99:glass);
    for(let i=4;i<H;i+=4){
      box(x,i,z,w+.45,.47,d+.45,silver);
      for(let j=-18;j<18;j+=3)if((i*7+j*11+200)%17<4)
        box(x+j,i-1.6,z+d/2+.03,2.7,2,.05,gold,true);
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
    box(x,3,z+d/2+1,17,6,2,steel);sign(name,x,4.4,z+d/2+2.03,13,true);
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
  for(const [r,h,y,color] of [[5,.5,.25,silver],[4.65,.08,.51,glass],[.65,2,1.5,silver],[2,.15,2.5,glass]]){
    const basin=new T.Mesh(new T.CylinderGeometry(r,r,h,40),new T.MeshStandardMaterial({color}));
    basin.position.set(91,y,52);group.add(basin);
  }
  for(let x=40;x<=172;x+=22){
    box(x,9,-157,21.9,18,13,0x985e43);
    for(let i=-8;i<=8;i+=4)for(let y=2;y<18;y+=4)
      box(x+i,y,-150.4,2.2,2.8,.3,steel);
  }
  for(const [x,z,label] of [[36,38,'Reuters Plaza'],[-104,37,'Jubilee Park'],[91,-59,'Cabot Square'],
    [-80,-56,'Canada Square'],[110,-149,'West India Quay'],[0,111,'South Dock']]){
    box(x,1,z,.16,2,.16,steel);
    sign(label,x,2,z+.12,6,true);sign(label,x,2,z-.12,6);
  }
  for(const [x,z,label] of [[-40,41,'Canada Place ↑'],[-40,-32,'Cabot Place →'],[-40,-20,'Jubilee Place ↑']]){
    sign(label,x,-1.34,z,7,z!==-20);
  }
  for(const [x,z] of trees){
    box(x,.012,z,17,.02,15,0x647848);box(x,2,z,.54,4,.54,0x604734);
    const crown=new T.Mesh(new T.DodecahedronGeometry(3.2),new T.MeshStandardMaterial({color:x%2?0xa6662e:0x787634,flatShading:true}));
    crown.position.set(x,5,-z);group.add(crown);
  }
  for(const [x,z,name] of gates){
    const shell=new T.Mesh(new T.CylinderGeometry(5,5,14,32,1,true,0,Math.PI),
      new T.MeshStandardMaterial({color:0x8bc4db,transparent:true,opacity:.38,side:T.DoubleSide}));
    shell.rotation.order='ZXY';shell.rotation.z=Math.PI/2;shell.rotation.x=Math.PI/2;
    shell.position.set(x,1,-z-11.5);group.add(shell);
    for(let i=5;i<=18;i+=2){
      const rib=new T.Mesh(new T.TorusGeometry(5,.12,6,24,Math.PI),new T.MeshStandardMaterial({color:silver}));
      rib.position.set(x,1,-z-i);group.add(rib);
    }
    for(const k of [-1,1]){
      box(x+k*5,.5,z+11.5,.25,1,14,steel);
      box(x+k*3,-2.5,z+11.5,.12,5,13,steel);
    }
    for(let i=0;i<50;i++){
      const y=-5+(i+1)/10;
      box(x,y-.1,z+5.125+i/4,5.9,.2,.25,i%2?steel:silver);
      for(const k of [-1,1])box(x+k*2.9,y+.5,z+5.125+i/4,.2,1,.25,silver);
    }
    box(x+6,-.6,z+7,3,8.8,3,steel);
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
  const shops=['BOOKS','FLORIST','CAFÉ','TAILOR','DELI','OPTICIANS','JEWELLERY'];
  for(const [x,z] of tiles){
    for(let i=-4;i<=4;i+=2){
      box(x+i,-4.999,z,.022,.002,10,0x948679);
      box(x,-4.999,z+i,10,.002,.022,0x948679);
    }
    for(const k of [-1,1])box(x+k*2.7,-4.996,z,.09,.003,10,0x76614c);
    box(x,-5.1,z,10,.2,10,0xddd4c4);
    for(const k of [-1,1])box(x+3*k,-.45,z,.34,.08,10,0xffefd0,true);
    for(const [a,b] of [[1,0],[-1,0],[0,1],[0,-1]]){
      if(tiles.some(([u,v])=>u===x+a*10&&v===z+b*10))continue;
      const gate=b===1&&gates.some(([u,v])=>x===u&&z===v);
      if(!gate && (x!==0||z!==50)){
        const index=Math.abs(x/10+z/10+2*a+b)%shops.length;
        const fascia=sign(shops[index],x+a*4.76,-.94,z+b*4.76,5,b===-1);
        if(a)fascia.rotation.y=-a*Math.PI/2;
      }
      for(let j=-4;j<=4;j+=2){
        if(gate&&j>=-2)continue;
        const u=x+a*5+b*j,v=z+b*5+a*j;
        box(u,-2.7,v,a?.12:2,4.6,b?.12:2,steel);
        box(u-a*.1,-3,v-b*.1,a?.1:1.88,3,b?.1:1.88,j%4?0x6792a0:0xc2986c);
        if(x===0&&z===50){
          box(u-a*.18,-2.72,v-b*.18,a?.18:1.9,4.4,b?.18:1.9,0x939fa1);
          continue;
        }
        if(j && !gate){
          for(let row=0;row<3;row++){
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
  for(const [items,mat] of [[blocks,new T.MeshStandardMaterial()],[lights,new T.MeshBasicMaterial()]]){
    const batch=new T.InstancedMesh(new T.BoxGeometry(),mat,items.length);
    items.forEach(([x,y,z,w,h,d,c],i)=>{
      batch.setMatrixAt(i,new T.Matrix4().makeScale(w,h,d).setPosition(x,y,z));
      batch.setColorAt(i,new T.Color(c));
    });
    batch.receiveShadow=true;group.add(batch);
  }
  return group;
}
