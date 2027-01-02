import {CameraHistory} from './cameraHistory.js';

// The unit of structure, and the scene manager that runs one at a time.
//
// Three.js has no scene lifecycle of its own — it gives you a scene graph and
// a render call, and nothing that says when to build, update or tear down. This
// is that missing piece, kept deliberately small.

import {AdaptiveQuality,readPreference,savePreference} from './quality.js';
import * as THREE from 'three';
import { streamCityTextures } from './cityTextures.js';
import { createPostFX } from './postfx.js';

/// One screen of the game: a menu, a level, a game-over card.
///
/// Subclass it in src/scenes/ and override what you need. `this.root` is a
/// THREE.Scene — add your objects to it and the manager renders it for you.
export class Scene {
  constructor(game) {
    this.game = game;
    this.root = new THREE.Scene();
  }

  /// Build the world. Called once, before the first frame.
  create() {}

  /// Advance the game. `dt` is seconds since the last frame, already capped.
  update(dt) {}

  /// The panel changed size. The camera has already been updated.
  resize(width, height) {}

  /// Release anything create() allocated outside the scene graph — timers,
  /// listeners, HUD elements. Geometries, materials and textures inside
  /// `this.root` are disposed for you.
  dispose() {}
}

/// Owns the renderer, the camera and the frame loop, and runs one Scene.
export class SceneManager {
  constructor(renderer, camera, stage) {
    this.renderer = renderer;
    this.camera = camera;
    this.stage = stage;
    this.clock = new THREE.Timer();
    this.scene = null;
    this._drawSize = new THREE.Vector2();
    // Adaptive-resolution temporal pipeline (AO and upscaling). It
    // returns null when the device cannot render to a half-float target, in
    // which case the loop falls back to the plain forward render.
    this.quality=new AdaptiveQuality(matchMedia('(any-pointer: coarse)').matches,readPreference('quality'));
    this.postfx = renderer.isWebGPURenderer ? renderer.createPipeline() : createPostFX(renderer);
    this.cameraHistory = new CameraHistory(this.postfx);
    this.applyQuality();
    renderer.domElement.addEventListener('webglcontextrestored',()=>{
      this._shaderError=false;
      this.cameraHistory.cut();
      this.resize();
    });
    document.addEventListener('visibilitychange',()=>{
      this.cameraHistory.cut();
      this.clock.reset();
      this.redraw=true;
    });
    // If any shader fails to link, stop using the composite path and fall back
    // to drawing the scene straight to the canvas on the next frame.
    this._shaderError = false;
    renderer.debug.onShaderError = (gl, program, vs, fs) => {
      this._shaderError = true;
      try {
        console.warn('Shader compile failed', gl.getProgramInfoLog(program),
          gl.getShaderInfoLog(vs), gl.getShaderInfoLog(fs));
      } catch {}
    };

    // The panel can be any shape, a phone's or a wide window's, and can change
    // while the game runs, so the canvas follows the element rather than the
    // window.
    this.observer = new ResizeObserver(() => this.resize());
    this.observer.observe(stage);
  }

  /// Replaces the running scene. Pass the class, not an instance.
  start(SceneClass, ...args) {
    if (this.scene) {
      this.scene.dispose();
      disposeSceneGraph(this.scene.root);
    }
    this._grabs = [];
    this.scene = new SceneClass(this, ...args);
    this.scene.create();
    this.applyQuality();
    this.resize();
    this.cameraHistory.cut();
    return this.scene;
  }

  resize() {
    const width = this.stage.clientWidth;
    const height = this.stage.clientHeight;
    if (width === 0 || height === 0) return;

    const cap=this.quality.profile.mobile?1500000:3200000;
    const dpr=Math.min(window.devicePixelRatio,this.quality.profile.pixelRatio,Math.sqrt(cap/(width*height)));
    if(this.renderer.getPixelRatio()!==dpr)this.renderer.setPixelRatio(dpr);
    this.renderer.setSize(width, height, false);
    this.camera.aspect = width / height;
    // Without this the new aspect never reaches the projection matrix and the
    // picture stays stretched.
    this.camera.updateProjectionMatrix();
    if (this.postfx) {
      this.renderer.getDrawingBufferSize(this._drawSize);
      this.postfx.setSize(this._drawSize.x, this._drawSize.y);
    }
    this.redraw = true;
    if (this.scene) this.scene.resize(width, height);
  }

  applyQuality(){
    const profile=this.quality.profile;
    this.appliedProfile=profile;
    this.postfx?.setQuality(profile);
    this.postfx?.setRenderScale(this.quality.scale);
    this.scene?.setQuality?.(profile);
    if(this.scene) streamCityTextures(profile);
  }

  setQuality(name){
    this.quality.select(name);
    savePreference('quality',this.quality.name);
    this.applyQuality();
    this.resize();
    this.scene?.presentation?.sync();
  }

  grabFrame({canvas=null,maxEdge=1600,then,cancelled}) {
    // Consume after world post-processing and before the hand-held overlay.
    this._grabs ??= [];
    if(this._grabs.length>2)return false;
    this._grabs.push({canvas,maxEdge,then,cancelled,scene:this.scene});
    return true;
  }

  run() {
    // The internal 3D resolution adapts the way a dynamic-resolution upscaler
    // does: it steps down when frames run long and recovers once there is
    // headroom. The temporal pass accumulates full-resolution detail back in,
    // so lowering the scale costs sharpness first and frame rate last.
    const post = this.postfx;
    // setAnimationLoop rather than requestAnimationFrame: it pauses when the
    // page is hidden, which rAF does not reliably do in a web view.
    this.renderer.setAnimationLoop(() => {
      // Capped because a backgrounded tab returns one enormous delta, and
      // anything integrating against it teleports through the world.
      this.clock.update();
      // A modal covers a stationary view. Keep the clock current, but don't
      // animate crowds, render reflections or downshift quality behind it.
      // Repaint once after a canvas resize, which clears the drawing buffer.
      const paused = this.scene?.paused;
      if (document.hidden || (paused && !this.redraw && !this._grabs.length)) {
        this.skipSample=true;
        return;
      }
      const elapsed=this.clock.getDelta();
      const skipSample=this.skipSample || this.redraw;
      this.redraw = false;
      const dt = paused ? 0 : Math.min(elapsed, 0.1);
      const active = post && !this._shaderError ? post : null;
      if (this.scene) {
        if (!paused) this.scene.update(dt);
        const transition=this.cameraHistory.pending || this.scene.sleeping || this.scene.paused;
        this.cameraHistory.beforeRender(this.scene.root.userData.environment);
        // Area construction, a camera cut and shader warm-up affect the next
        // timer delta. Never mix that interval into a gameplay window.
        this.skipSample=!!transition;
        this.scene.preRender?.(this.renderer, this.camera);
        if (active) active.render(this.scene.root, this.camera, dt);
        else this.renderer.render(this.scene.root, this.camera);
        if (this._grabs.length) {
          const source=this.renderer.domElement;
          for (const grab of this._grabs.splice(0)) {
            if(grab.scene!==this.scene || paused || grab.cancelled?.()) {grab.then(null);continue;}
            const ratio=Math.min(1,grab.maxEdge/Math.max(source.width,source.height));
            const output=grab.canvas||document.createElement('canvas');
            const width=Math.max(1,Math.round(source.width*ratio)),height=Math.max(1,Math.round(source.height*ratio));
            try {
              if(output.width!==width||output.height!==height){output.width=width;output.height=height;}
              output.getContext('2d',{willReadFrequently:true}).drawImage(source,0,0,width,height);
            } catch {grab.then(null);continue;}
            grab.then(output);
          }
        }
        if (!paused) this.scene.renderOverlay?.(this.renderer,this.camera);
      }

      if (skipSample || this.skipSample) this.quality.resetSamples();
      else if (this.quality.sample(elapsed)) {
        // A scale-only adjustment doesn't change actors, shadows or textures.
        if (this.appliedProfile !== this.quality.profile) this.applyQuality();
        else this.postfx?.setRenderScale(this.quality.scale);
      }
    });
  }
}

/// Frees the GPU memory behind a scene graph.
///
/// Removing a mesh from a scene does not release its geometry or its material —
/// those live on until disposed, and a game that restarts a few times without
/// this will run the device out of memory.
export function disposeSceneGraph(root) {
  root.traverse((object) => {
    if (object.isInstancedMesh) object.dispose();
    if (object.geometry) object.geometry.dispose();

    const materials = Array.isArray(object.material)
      ? object.material
      : object.material ? [object.material] : [];

    for (const material of materials) {
      for (const value of Object.values(material)) {
        if (value && value.isTexture) value.dispose();
      }
      material.dispose();
    }
  });
  root.clear();
}
