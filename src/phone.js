import * as THREE from 'three';
import {addButton,addText,hide,label} from './hud.js';
import {registerIcons} from './icons.js';
import {haptic} from './haptics.js';
import {soundGraph} from './sounds.js';
import {radioPhoneReset} from './radio.js';
import {createPhoneRoll,canvasBlob} from './phoneRoll.js';
import {createPhoneApps} from './phoneApps.js';
import {PHONE_WIDTH,PHONE_HEIGHT,filterPixels,clockLabel,phoneLayout,screenDensity} from './phonePlan.js';
import {forecasts} from './forecasts.js';

function outline(w,h,r){
  const shape=new THREE.Shape(),x=-w/2,y=-h/2;
  shape.moveTo(x+r,y);shape.lineTo(x+w-r,y);shape.quadraticCurveTo(x+w,y,x+w,y+r);
  shape.lineTo(x+w,y+h-r);shape.quadraticCurveTo(x+w,y+h,x+w-r,y+h);
  shape.lineTo(x+r,y+h);shape.quadraticCurveTo(x,y+h,x,y+h-r);
  shape.lineTo(x,y+r);shape.quadraticCurveTo(x,y,x+r,y);
  return shape;
}
function rounded(w,h,depth,r){
  const geometry=new THREE.ExtrudeGeometry(outline(w,h,r),{depth,bevelEnabled:true,bevelThickness:.003,bevelSize:.003,bevelSegments:2,curveSegments:5});
  return geometry.translate(0,0,-depth/2);
}
function handset(device,texture){
  const casing=new THREE.MeshStandardMaterial({color:0x101821,metalness:.28,roughness:.36});
  const edge=new THREE.MeshStandardMaterial({color:0x8497a7,metalness:.48,roughness:.33});
  const skin=new THREE.MeshStandardMaterial({color:0xb97856,roughness:.92});
  const sleeve=new THREE.MeshStandardMaterial({color:0x213a5b,roughness:.93});
  function add(geometry,material,x,y,z){
    const mesh=new THREE.Mesh(geometry,material);mesh.position.set(x,y,z);device.add(mesh);return mesh;
  }
  add(rounded(.604,1.281,.065,.065),edge,0,0,0);
  add(rounded(.593,1.27,.018,.062),casing,0,0,.035);
  const glass=new THREE.ShapeGeometry(outline(.56,1.18,.042),8);
  const uv=glass.attributes.uv;
  for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)/.56+.5,uv.getY(i)/1.18+.5);
  const face=add(glass,new THREE.MeshBasicMaterial({map:texture,toneMapped:false}),0,0,.05);
  // Brushed side keys and earpiece share a single submission.
  const trim=new THREE.InstancedMesh(rounded(.009,.077,.014,.004),edge,4);
  const key=new THREE.Object3D();
  [[.306,.235,1.6],[-.306,.307,1],[-.306,.199,1],[0,.614,1.18]].forEach(([x,y,length],i)=>{
    key.position.set(x,y,i===3?.048:0);key.scale.set(i===3?.52:1,length,1);
    key.rotation.z=i===3?Math.PI/2:0;key.updateMatrix();trim.setMatrixAt(i,key.matrix);
  });
  device.add(trim);
  const arm=add(new THREE.CylinderGeometry(.13,.16,1.32,10),sleeve,.49,-1.15,-.11);arm.rotation.z=.36;
  const palm=add(new THREE.SphereGeometry(.14,12,8),skin,.285,-.57,-.09);palm.scale.set(.92,1.45,.65);
  const thumb=add(new THREE.CapsuleGeometry(.054,.22,4,10),skin,.344,-.409,.049);thumb.rotation.z=-.12;
  return face;
}

// A still London dusk illustration, not a second render of the world. Text
// and controls live on the DOM glass so they stay sharp at any world scale.
function drawWallpaper(canvas,scene,image){
  const ctx=canvas.getContext('2d',{alpha:false}),w=PHONE_WIDTH,h=PHONE_HEIGHT;
  ctx.setTransform(canvas.width/w,0,0,canvas.height/h,0,0);
  if(image?.naturalWidth){
    const scale=Math.max(w/image.naturalWidth,h/image.naturalHeight);
    const width=image.naturalWidth*scale,height=image.naturalHeight*scale;
    ctx.drawImage(image,(w-width)/2,(h-height)/2,width,height);
    return;
  }
  const wet=forecasts[scene.weatherIndex]?.wet;
  const sky=ctx.createLinearGradient(0,0,0,h);
  sky.addColorStop(0,scene.evening?'#08162d':'#164563');
  sky.addColorStop(.31,scene.evening?'#585377':wet?'#75899b':'#7397ad');
  sky.addColorStop(.48,scene.evening?'#d27872':wet?'#b8bbb9':'#ffc798');
  sky.addColorStop(.55,'#335469');sky.addColorStop(1,'#081827');
  ctx.fillStyle=sky;ctx.fillRect(0,0,w,h);
  ctx.fillStyle='#ffdeaa';ctx.beginPath();ctx.arc(103,308,34,0,Math.PI*2);ctx.fill();
  for(let i=0;i<26;i++){
    ctx.fillStyle='#455972';ctx.fillRect(i*15,382-i*23%56,16,63);
  }
  ctx.fillStyle='#142e46';ctx.strokeStyle='#142e46';
  ctx.lineWidth=4;ctx.beginPath();ctx.arc(74,338,59,0,Math.PI*2);ctx.stroke();
  for(let i=0;i<24;i++){
    const angle=Math.PI*i/12,x=74+60*Math.cos(angle),y=338+60*Math.sin(angle);
    ctx.lineWidth=.85;ctx.beginPath();ctx.moveTo(74,338);ctx.lineTo(x,y);ctx.stroke();ctx.fillRect(x-2,y-2,5,5);
  }
  ctx.fill(new Path2D('M50 413 L74 327 L100 413 H92 L74 351 L58 413Z M223 409 L223 288 H226 L234 238 L242 288 H245 V409Z M227 263 L234 217 L241 263Z'));
  ctx.fillRect(220,289,28,5);ctx.fillRect(220,325,28,5);
  for(let i=0;i<18;i++)ctx.fillRect(i*21,397-i*17%35,22,44);
  ctx.fillStyle='#ffda91';ctx.beginPath();ctx.arc(234,309,9,0,Math.PI*2);ctx.fill();
  for(let i=0;i<38;i++)ctx.fillRect(i*11,392+(i%3)*7,3,4);
  ctx.fillStyle='#24435a';ctx.fillRect(0,420,w,42);
  ctx.fillStyle='#efaa8388';for(let i=0;i<16;i++)ctx.fillRect(77+i*7%40,421+i*2,36-i,1);
}

function applyLook(canvas,filter){
  if(!canvas)throw new Error('No world frame');
  if(filter==='Original')return;
  const ctx=canvas.getContext('2d',{willReadFrequently:true});
  const pixels=ctx.getImageData(0,0,canvas.width,canvas.height);
  filterPixels(filter,pixels.data);ctx.putImageData(pixels,0,0);
}
function shutterSound(){
  const graph=soundGraph();if(!graph)return;
  const audio=graph.audio,t=audio.currentTime,oscillator=audio.createOscillator(),gain=audio.createGain();
  oscillator.type='square';oscillator.frequency.setValueAtTime(1900,t);oscillator.frequency.exponentialRampToValueAtTime(480,t+.055);
  gain.gain.setValueAtTime(.035,t);gain.gain.exponentialRampToValueAtTime(.001,t+.06);
  oscillator.connect(gain);gain.connect(graph.buses.get('ui')||graph.masterGain);oscillator.start(t);oscillator.stop(t+.061);
}

export class InHandPhone {
  constructor(scene){
    this.scene=scene;this.game=scene.game;this.screen=document.createElement('canvas');
    this.overlay=new THREE.Scene();this.overlay.add(new THREE.AmbientLight(0xffffff,2));
    const light=new THREE.DirectionalLight(0xffeddb,2.1);light.position.set(-1,2,4);this.overlay.add(light);
    this.camera=new THREE.OrthographicCamera(0,1,1,0,.1,2000);this.camera.position.z=1000;
    this.device=new THREE.Group();this.overlay.add(this.device);
    this.face=handset(this.device,null);
    this.visible=false;this.seconds=0;this.disposed=false;this.session=0;
    this.view=document.createElement('canvas');this.viewPending=false;this.shotPending=false;
    this.roll=createPhoneRoll();
    registerIcons(['smartphone']);
    this.button=addButton({icon:'smartphone',label:'Pull out smartphone',className:'hud-button phone-toggle',onPress:()=>this.toggle()});
    this.button.setAttribute('aria-keyshortcuts','H');this.button.setAttribute('aria-pressed','false');
    this.button.title='Smartphone · H';
    this.glass=addText('');this.glass.className='phone-glass';this.glass.hidden=true;
    this.glass.setAttribute('role','region');this.glass.setAttribute('aria-label','Smartphone');
    this.glass.tabIndex=-1;
    this.apps=createPhoneApps(this);
    this.rollReady=this.roll.load().then(()=>{if(!this.disposed)this.apps.rollChanged();});
  }
  get available(){
    const s=this.scene;
    return !this.disposed&&!s.sleeping&&!s.paused&&!s.west?.active&&!s.underpass?.active&&
      s.tube?.mode==='street'&&!s.tube.loungeOpen&&!s.bicycle.mounted&&!s.scooters.mounted&&!s.traffic.mounted;
  }
  toggle(){
    if(this.visible)return this.hide();
    if(!this.available)return;
    this.visible=true;this.session++;
    for(const code of ['ArrowUp','ArrowDown','ArrowLeft','ArrowRight'])this.scene.keys.delete(code);
    label(this.button,'Put away smartphone');this.button.setAttribute('aria-pressed','true');
    this.glass.hidden=false;this.raise=this.scene.reducedMotion.matches?1:0;
    this.resize(this.game.stage.clientWidth,this.game.stage.clientHeight);
    this.apps.open('Home');haptic('tick');
  }
  hide(){
    if(!this.visible)return;
    this.visible=false;this.glass.hidden=true;this.device.visible=false;this.raise=0;
    this.apps.reset();radioPhoneReset();this.setZoom(1);
    label(this.button,'Pull out smartphone');this.button.setAttribute('aria-pressed','false');
    // A modal can freeze the canvas before another gameplay tick. Force the
    // manager to replace the composited handset with one clean world frame.
    this.game.redraw=true;
  }
  setZoom(value){
    const camera=this.game.camera;if(camera.zoom===value)return;
    camera.zoom=value;camera.updateProjectionMatrix();this.game.cameraHistory.cut();
  }
  async shutter(filter){
    if(this.shotPending||!this.visible||this.app!=='Camera')return;
    const session=this.session;
    const date=this.scene.tuesday?.active?`Tue 12 Nov 2019 · ${this.scene.tuesday.time}`:clockLabel(this.seconds);
    const place=this.scene.bar?.querySelector('strong')?.textContent||'London';
    this.shotPending=true;this.apps.flash();haptic('shutter');
    let notice='Photo not saved';
    try{
      try{shutterSound();}catch{/* Muted or unavailable Web Audio must not block capture. */}
      this.shot??=document.createElement('canvas');this.thumb??=document.createElement('canvas');
      const canvas=await new Promise(resolve=>{
        const cancelled=()=>!this.visible||this.session!==session||this.app!=='Camera';
        if(!this.game.grabFrame({canvas:this.shot,maxEdge:1600,then:resolve,cancelled}))resolve(null);
      });
      if(this.disposed)return;
      applyLook(canvas,filter);
      const thumb=this.thumb;
      thumb.width=168;thumb.height=Math.max(1,Math.round(168*canvas.height/canvas.width));
      thumb.getContext('2d').drawImage(canvas,0,0,thumb.width,thumb.height);
      const [blob,small]=await Promise.all([canvasBlob(canvas),canvasBlob(thumb)]);
      await this.rollReady;
      if(this.disposed)return;
      const id=Math.max(Date.now()*1000+Math.floor(Math.random()*1000),(this.roll.photos.at(-1)?.id||0)+1);
      await this.roll.add({id,blob,thumb:small,date,filter,place});
      if(this.disposed)return;
      this.apps.rollChanged();notice=this.roll.persistent?'Saved to Photos':'Saved for this visit only';
    }catch{/* The app stays usable if frame readback, storage or encoding fails. */}
    finally{
      this.shotPending=false;
      if(this.visible&&session===this.session)this.apps.notify(notice);
    }
  }
  requestView(){
    if(this.viewPending||!this.visible||this.app!=='Camera'||this.shotPending)return;
    this.viewPending=true;
    const session=this.session;
    const cancelled=()=>!this.visible||session!==this.session||this.app!=='Camera';
    const profile=this.game.quality.profile;
    const maxEdge=profile.level>=2?208:profile.mobile?256:336;
    if(!this.game.grabFrame({canvas:this.view,maxEdge,cancelled,then:canvas=>{
      this.viewPending=false;if(cancelled())return;
      try{applyLook(canvas,this.apps.filter);this.apps.preview(true);}
      catch{this.apps.preview(false);}
    }}))this.viewPending=false;
  }
  resize(width,height){
    if(!this.visible||!width||!height)return;
    const style=getComputedStyle(this.glass.parentElement);
    this.frame=phoneLayout(width,height,{left:parseFloat(style.paddingLeft),right:parseFloat(style.paddingRight),
      top:parseFloat(style.paddingTop),bottom:parseFloat(style.paddingBottom)});
    const f=this.frame;
    Object.assign(this.glass.style,{left:f.x+'px',top:f.y+'px',width:f.width+'px',height:f.height+'px'});
    this.glass.classList.toggle('compact',f.height<390);
    this.camera.right=width;this.camera.top=height;this.camera.updateProjectionMatrix();
    this.device.scale.set(f.width/.56,f.height/1.18,f.width/.56);
    this.device.position.x=f.x+f.width/2;this.device.visible=true;
    this.pose();this.syncTexture();
  }
  pose(){
    const f=this.frame,offset=Math.round((this.camera.top-f.y+30)*(1-this.raise)**3);
    this.device.position.y=this.camera.top-f.y-f.height/2-offset;
    this.glass.style.transform=offset?`translateY(${offset}px)`:'none';
  }
  syncTexture(){
    this.profile=this.game.quality.profile;
    const density=screenDensity(this.profile,this.game.renderer.getPixelRatio());
    const width=Math.round(PHONE_WIDTH*density),height=Math.round(PHONE_HEIGHT*density);
    if(this.texture&&this.screen.width===width&&this.screen.height===height)return;
    this.texture?.dispose();this.screen.width=width;this.screen.height=height;
    this.texture=new THREE.CanvasTexture(this.screen);this.texture.colorSpace=THREE.SRGBColorSpace;
    this.texture.minFilter=THREE.LinearMipmapLinearFilter;this.face.material.map=this.texture;
    this.wallpaperDirty=true;
  }
  update(dt){
    this.seconds+=dt;
    const available=this.available;
    hide(this.button,!available);
    if(!available)this.hide();
    if(!this.visible)return;
    if(this.raise<1){this.raise=Math.min(1,this.raise+dt*5);this.pose();}
    if(this.profile!==this.game.quality.profile)this.syncTexture();
    this.apps.update(dt);
    if(this.wallpaperDirty&&this.app==='Home'){
      drawWallpaper(this.screen,this.scene,this.apps.wallpaper);
      this.texture.needsUpdate=true;this.wallpaperDirty=false;
    }
  }
  renderOverlay(renderer){
    if(!this.visible)return;
    const clear=renderer.autoClear;
    try{renderer.autoClear=false;renderer.setRenderTarget(null);renderer.clearDepth();renderer.render(this.overlay,this.camera);}
    finally{renderer.autoClear=clear;}
  }
  key(event){return this.apps.key(event);}
  dispose(){
    this.disposed=true;this.hide();this.button.remove();this.apps.dispose();this.glass.remove();this.roll.dispose();
    this.overlay.traverse(object=>{if(object.isInstancedMesh)object.dispose();object.geometry?.dispose();object.material?.dispose();});
    this.texture?.dispose();this.overlay.clear();
  }
}
