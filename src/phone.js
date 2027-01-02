import * as THREE from 'three';
import {addButton} from './hud.js';
import {registerIcons} from './icons.js';
import {haptic} from './haptics.js';
import {sound,soundGraph} from './sounds.js';
import {radioPhone,radioPhoneActive,radioPhoneStation} from './radio.js';
import {createPhoneRoll,canvasBlob} from './phoneRoll.js';
import {createPhoneApps} from './phoneApps.js';
import {PHONE_WIDTH,PHONE_HEIGHT,filterPixel,clockLabel} from './phonePlan.js';
import {Minimap} from './minimap.js';

// A world-independent second pass: neither the grading nor the camera capture
// includes the held phone. Its face remains raycastable in the same pass.
export class InHandPhone {
  constructor(scene) {
    this.scene=scene;this.game=scene.game;this.screen=document.createElement('canvas');
    this.screen.width=PHONE_WIDTH;this.screen.height=PHONE_HEIGHT;
    this.texture=new THREE.CanvasTexture(this.screen);
    this.texture.colorSpace=THREE.SRGBColorSpace;
    this.texture.minFilter=THREE.LinearMipmapLinearFilter;
    this.texture.anisotropy=Math.min(4,this.game.renderer.capabilities?.getMaxAnisotropy?.()||1);
    this.overlay=new THREE.Scene();this.overlay.add(new THREE.AmbientLight(0xffffff,2));
    const light=new THREE.DirectionalLight(0xffeddb,2.1);light.position.set(-1,2,4);this.overlay.add(light);
    this.camera=new THREE.OrthographicCamera(-1,1,1,-1,.1,10);this.camera.position.z=3;
    this.device=new THREE.Group();this.overlay.add(this.device);
    const casing=new THREE.MeshStandardMaterial({color:0x171f2a,metalness:.6,roughness:.27});
    const edge=new THREE.MeshStandardMaterial({color:0x4b5563,metalness:.75,roughness:.25});
    const skin=new THREE.MeshStandardMaterial({color:0xb97856,roughness:.92});
    const sleeve=new THREE.MeshStandardMaterial({color:0x213a5b,roughness:.93});
    const add=(geometry,material,x,y,z)=>{const mesh=new THREE.Mesh(geometry,material);mesh.position.set(x,y,z);this.device.add(mesh);return mesh;};
    const rounded=(w,h,depth,r)=>{
      const x=-w/2,y=-h/2,shape=new THREE.Shape();
      shape.moveTo(x+r,y);shape.lineTo(x+w-r,y);shape.quadraticCurveTo(x+w,y,x+w,y+r);
      shape.lineTo(x+w,y+h-r);shape.quadraticCurveTo(x+w,y+h,x+w-r,y+h);
      shape.lineTo(x+r,y+h);shape.quadraticCurveTo(x,y+h,x,y+h-r);
      shape.lineTo(x,y+r);shape.quadraticCurveTo(x,y,x+r,y);
      const geometry=new THREE.ExtrudeGeometry(shape,{depth,bevelEnabled:true,bevelThickness:.004,bevelSize:.004,bevelSegments:2,curveSegments:5});
      geometry.translate(0,0,-depth/2);return geometry;
    };
    add(rounded(.61,1.38,.072,.054),edge,0,0,0);
    add(rounded(.588,1.357,.077,.049),casing,0,0,.002);
    this.face=add(new THREE.PlaneGeometry(.54,1.18),new THREE.MeshBasicMaterial({map:this.texture,toneMapped:false,side:THREE.FrontSide}),0,-.013,.051);
    add(new THREE.BoxGeometry(.095,.008,.002),edge,0,.645,.052);
    add(new THREE.BoxGeometry(.008,.11,.015),edge,.31,.28,0);
    // Low-poly first-person glove/hand follows the handset as it rises.
    const arm=add(new THREE.CylinderGeometry(.13,.16,.60,8),sleeve,.31,-.94,-.11);arm.rotation.z=-.42;
    const palm=add(new THREE.SphereGeometry(.14,8,6),skin,.25,-.67,.04);palm.scale.set(.85,1.3,.55);
    const thumb=add(new THREE.CylinderGeometry(.058,.073,.33,7),skin,.274,-.43,.082);thumb.rotation.z=.36;
    this.ray=new THREE.Raycaster();this.ndc=new THREE.Vector2();this.visible=false;this.raise=0;this.seconds=0;this.dirty=true;
    this.view=document.createElement('canvas');this.view.width=240;this.view.height=420;
    this.roll=createPhoneRoll();
    this.map=new Minimap(document.createElement('div'),scene.walls);
    this.mapZone=null;this.mapClock=0;
    this.apps=createPhoneApps(this);
    this.rollReady=this.roll.load().then(()=>{this.dirty=true;});
    registerIcons(['smartphone']);
    this.button=addButton({icon:'smartphone',label:'Pull out smartphone',className:'hud-button phone-toggle',onPress:()=>this.toggle()});
    this.button.setAttribute('aria-keyshortcuts','H');
    this.pointer=null;this.viewPending=false;this.shotPending=false;this.disposed=false;
  }
  get available(){const s=this.scene;return !s.done&&!s.sleeping&&!s.paused&&!s.west?.active&&!s.tube?.loungeOpen&&!s.bicycle.mounted&&!s.scooters.mounted&&!s.traffic.mounted;}
  toggle(){if(this.visible)this.hide();else if(this.available){this.visible=true;this.button.setAttribute('aria-label','Put away smartphone');this.button.setAttribute('aria-pressed','true');this.dirty=true;haptic('tick');}}
  hide(){if(!this.visible)return;this.visible=false;this.pointer=null;this.apps.home();this.setZoom(1);this.button.setAttribute('aria-label','Pull out smartphone');this.button.setAttribute('aria-pressed','false');}
  setZoom(value){const camera=this.game.camera;if(camera.zoom===value)return;camera.zoom=value;camera.updateProjectionMatrix();this.game.cameraHistory.cut();}
  click(){sound('click');haptic('tick');}
  async shutter(filter){
    if(this.shotPending||!this.visible)return;
    this.shotPending=true;this.apps.flash();haptic('shutter');
    const graph=soundGraph();if(graph){const audio=graph.audio,t=audio.currentTime;
      const oscillator=audio.createOscillator(),gain=audio.createGain();oscillator.type='square';oscillator.frequency.setValueAtTime(1900,t);oscillator.frequency.exponentialRampToValueAtTime(480,t+.055);
      gain.gain.setValueAtTime(.035,t);gain.gain.exponentialRampToValueAtTime(.001,t+.06);oscillator.connect(gain);gain.connect(graph.buses.get('ui')||graph.masterGain);oscillator.start(t);oscillator.stop(t+.061);
    }
    if(!this.game.grabFrame({maxEdge:1600,then:async canvas=>{
      try{
        if(this.disposed||!canvas) return;
        if(filter!=='Original'){
          const ctx=canvas.getContext('2d',{willReadFrequently:true}),pixels=ctx.getImageData(0,0,canvas.width,canvas.height);
          for(let i=0;i<pixels.data.length;i+=4){const rgb=filterPixel(filter,pixels.data[i],pixels.data[i+1],pixels.data[i+2]);pixels.data[i]=rgb[0];pixels.data[i+1]=rgb[1];pixels.data[i+2]=rgb[2];}
          ctx.putImageData(pixels,0,0);
        }
        const thumb=document.createElement('canvas');thumb.width=168;thumb.height=Math.round(168*canvas.height/canvas.width);
        thumb.getContext('2d').drawImage(canvas,0,0,thumb.width,thumb.height);
        const [blob,small]=await Promise.all([canvasBlob(canvas),canvasBlob(thumb)]);
        if(!blob||!small||this.disposed)return;
        const date=this.scene.tuesday?.active?`Tue 12 Nov 2019 · ${this.scene.tuesday.time}`:clockLabel(this.seconds);
        const item={id:Date.now()*1000+Math.floor(Math.random()*1000),blob,thumb:small,date,filter,place:this.scene.bar?.querySelector('strong')?.textContent||'London'};
        await this.rollReady;
        if(this.disposed)return;
        await this.roll.add(item);this.dirty=true;
      }catch(error){console.warn('Phone photo could not be saved',error);}
      finally{this.shotPending=false;}
    }}))this.shotPending=false;
  }
  requestView(){if(this.viewPending||!this.visible)return;this.viewPending=true;
    if(!this.game.grabFrame({canvas:this.view,maxEdge:420,then:canvas=>{
      this.viewPending=false;if(canvas&&!this.disposed)this.dirty=true;
    }}))this.viewPending=false;
  }
  toggleRadio(){radioPhone(!radioPhoneActive());this.dirty=true;}
  tuneRadio(id){radioPhoneStation(id);this.dirty=true;}
  resize(width,height){const aspect=width/height;this.camera.left=-aspect;this.camera.right=aspect;this.camera.top=1;this.camera.bottom=-1;this.camera.updateProjectionMatrix();
    this.device.position.x=Math.max(0,Math.min(aspect-.33,aspect*.42));
  }
  update(dt){this.seconds+=dt;
    if(this.visible&&!this.available)this.hide();
    this.button.hidden=!!(this.scene.done||this.scene.sleeping||this.scene.west?.active||this.scene.tube?.loungeOpen||this.scene.bicycle.mounted||this.scene.scooters.mounted||this.scene.traffic.mounted);
    this.raise+=(Number(this.visible)-this.raise)*Math.min(1,dt*11);
    this.device.visible=this.raise>.01;
    this.device.position.y=-.12-(1-this.raise)*1.7+(this.visible&&this.raise>.99?Math.sin(this.seconds*1.7)*.003:0);
    if(this.visible){
      if(this.app==='Maps'){
        const local=this.scene.localMap;
        this.mapClock+=dt;
        if(this.mapZone!==local.zone){this.mapZone=local.zone;const data=local.mapData;this.map.district(data.zone,data.streets,data.water,data.stops);this.mapClock=.1;}
        if(this.mapClock>=.1){this.mapClock=0;this.map.update(local.player,local.route,null);this.dirty=true;}
      }
      this.apps.update(dt);
    }
  }
  renderOverlay(renderer){if(!this.device.visible)return;
    // The post-process pass already produced the final world frame.
    const clear=renderer.autoClear;renderer.autoClear=false;renderer.setRenderTarget(null);renderer.clearDepth();renderer.render(this.overlay,this.camera);renderer.autoClear=clear;
  }
  coordinates(event){
    if(!this.visible||this.raise<.9)return null;
    const rect=this.game.renderer.domElement.getBoundingClientRect();
    this.ndc.set((event.clientX-rect.left)/rect.width*2-1,1-(event.clientY-rect.top)/rect.height*2);
    this.device.updateMatrixWorld(true);this.ray.setFromCamera(this.ndc,this.camera);
    const hit=this.ray.intersectObject(this.face,false)[0];
    return hit?{x:hit.uv.x*PHONE_WIDTH,y:(1-hit.uv.y)*PHONE_HEIGHT}:null;
  }
  pointerDown(event){const pos=this.coordinates(event);if(!pos)return false;
    if(this.pointer)return true;
    this.pointer={id:event.pointerId,x:pos.x,y:pos.y};event.preventDefault();this.game.renderer.domElement.setPointerCapture(event.pointerId);return true;
  }
  pointerUp(event){if(this.pointer?.id!==event.pointerId)return false;
    const start=this.pointer;this.pointer=null;const end=this.coordinates(event)||start;
    if(Math.hypot(end.x-start.x,end.y-start.y)>28)this.apps.swipe(end.x-start.x,end.y-start.y);
    else this.apps.tap(end.x,end.y);
    event.preventDefault();return true;
  }
  key(event){if(!this.visible)return false;
    if(event.code==='KeyH'){this.hide();return true;}
    if(event.code==='KeyW'||event.code==='KeyA'||event.code==='KeyS'||event.code==='KeyD'||event.code.startsWith('Shift'))return false;
    return this.apps.key(event);
  }
  dispose(){this.disposed=true;this.hide();this.button.remove();this.apps.dispose();this.roll.dispose();
    this.overlay.traverse(object=>{object.geometry?.dispose();if(object.material){const items=Array.isArray(object.material)?object.material:[object.material];items.forEach(item=>item.dispose());}});
    this.texture.dispose();this.overlay.clear();
  }
}
