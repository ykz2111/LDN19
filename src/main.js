// Entry point: the renderer, the camera and the frame loop, and nothing else.
// Gameplay lives in scenes under src/scenes/.

import * as THREE from 'three';
import { SceneManager } from './scene.js';
import { BootScene } from './scenes/BootScene.js';
import { themeColor } from './theme.js';
import { preloadWembleyTextures } from './photoSurfaces.js';
import { createSpawnSetup } from './spawnSetup.js';

import { initCityTextures } from './cityTextures.js';
import { preloadHeroModels } from './heroProps.js';

const stage = document.getElementById('stage');

// The temporal pipeline renders the world into its own 4x MSAA target, so an
// antialiased canvas would pay for a second multisample buffer that only ever
// receives one full-screen quad. Plain canvas; the target still antialiases.
const options = { antialias: false, powerPreference: 'high-performance' };
const backend = new URLSearchParams(location.search).get('backend');
async function createRenderer() {
  // WebGL2 is the responsive default; WebGPU remains an explicit option while
  // the native pipeline is validated across devices.
  if (backend === 'webgpu' && navigator.gpu) {
    try {
      const { createNativeRenderer } = await import('./nativeRenderer.js');
      return await createNativeRenderer(options);
    } catch (error) {
      console.warn('WebGPU initialization failed; using WebGL2', error);
    }
  }
  return new THREE.WebGLRenderer(options);
}
let renderer = null;
try {
  renderer = await createRenderer();
} catch {
  document.getElementById('arrival')?.remove();
  const fallback = document.createElement('div');
  fallback.className = 'webgl-fallback';
  fallback.setAttribute('role', 'alert');
  fallback.textContent = '3D graphics could not start. Enable WebGL in your browser and reload the game.';
  document.getElementById('hud').replaceChildren(fallback);
}

if (renderer) {
  // The arrival overlay becomes the spawn set-up: the place to start, the time
  // of day, the season and the weather are chosen while the city loads.
  const setup = createSpawnSetup({ search: location.search });
  initCityTextures(renderer);
  await Promise.all([preloadWembleyTextures(), preloadHeroModels(renderer)]);

  // Phones report a device pixel ratio of 3, which means rendering nine times the
  // pixels for a difference nobody can see and a frame rate everybody can. The
  // scene manager lowers this further if the frame budget is missed and restores
  // it when there is headroom, so this is a ceiling rather than a fixed size.
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  // The active furnished room shares one static daylight shadow map.
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.setClearColor(themeColor('--bg'));
  // AgX rolls bright daylight into the display range without ACES's stronger
  // colour shifts. Apply this transform once in the output pass. The world eases exposure at indoor/night transitions.
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.AgXToneMapping;
  renderer.toneMappingExposure = 1;
  stage.appendChild(renderer.domElement);

  const camera = new THREE.PerspectiveCamera(60, 1, 0.1, 500);
  camera.position.set(0, 3, 7);
  camera.lookAt(0, 0, 0);

  setup.loaded();
  const spawn = await setup.ready();
  setup.setStatus('Building London…');
  // One painted frame of the status before the world is built in a single task.
  await new Promise(resolve => setTimeout(resolve, 32));

  // On window so the running game can be inspected from outside the module graph.
  window.game = new SceneManager(renderer, camera, stage);
  window.game.start(BootScene, spawn);
  setup.close();
  document.getElementById('arrival')?.remove();
  window.game.run();

  const phoneModel=new URLSearchParams(location.search).get('phoneCheck');
  if(phoneModel) import('../tools/phone.mjs').then(m=>m.install(window.game,phoneModel));
}
