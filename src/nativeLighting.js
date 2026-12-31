// WebGPU lighting stage: three-cascade sun shadows (CSMShadowNode) and
// indirect-only screen-space GTAO via depth+normalView prePass + builtinAOContext.
import * as THREE from 'three/webgpu';
import { CSMShadowNode } from 'three/addons/csm/CSMShadowNode.js';
import { ao } from 'three/addons/tsl/display/GTAONode.js';
import {
  pass, mrt, normalView, positionView, screenUV, builtinAOContext,
  smoothstep, mix, float
} from 'three/tsl';

export function nativeLighting(renderer, world, scene, camera) {
  const output = world.getTextureNode('output');
  let csm = null;
  let light = null;
  let prePass = null;
  let aoPass = null;

  const sun = scene.children.find(object => object.isDirectionalLight && object.castShadow)
    ?? scene.children.find(object => object.isDirectionalLight);
  if (sun) {
    light = sun;
    try {
      if (sun.shadow) {
        const tile = Math.min(1024, sun.shadow.mapSize?.x || 1024);
        sun.shadow.mapSize?.set(tile, tile);
      }
      csm = new CSMShadowNode(sun, {
        cascades: 3,
        maxFar: 196,
        mode: 'practical',
        lightMargin: 180
      });
      csm.fade = true;
      sun.shadow.shadowNode = csm;
      sun.castShadow = true;
    } catch (error) {
      console.warn('WebGPU CSM unavailable', error);
      csm = null;
    }
  }

  try {
    prePass = pass(scene, camera);
    prePass.setMRT(mrt({ output: normalView }));
    prePass.transparent = false;

    aoPass = ao(prePass.getTextureNode('depth'), prePass.getTextureNode(), camera);
    aoPass.resolutionScale = 0.5;
    aoPass.samples.value = 12;
    aoPass.radius.value = 1.15;
    aoPass.thickness.value = 0.85;

    // Fade AO smoothly out before far depth quantization (prevents horizon barcodes)
    // and wire into builtinAOContext so direct sun, emissives, and sky remain untouched.
    const farFade = smoothstep(26.0, 56.0, positionView.z.negate());
    const aoSample = mix(aoPass.getTextureNode().sample(screenUV).r, float(1.0), farFade);
    const maskedAO = mix(float(1.0), aoSample, float(0.88));
    world.contextNode = builtinAOContext(maskedAO);
  } catch (error) {
    console.warn('WebGPU GTAO unavailable', error);
    try { prePass?.dispose?.(); } catch {}
    try { aoPass?.dispose?.(); } catch {}
    prePass = null;
    aoPass = null;
  }

  return {
    color: output,
    update(profile, scale = 1) {
      prePass?.setResolutionScale?.(scale);
      if (aoPass) {
        const low = profile?.mobile || profile?.preference === 'performance' || profile?.level >= 2;
        aoPass.resolutionScale = low ? 0.35 : 0.5;
        aoPass.samples.value = low ? 6 : 12;
      }
    },
    dispose() {
      if (light?.shadow) {
        try {
          if (light.shadow.shadowNode === csm) light.shadow.shadowNode = null;
        } catch {}
      }
      try { csm?.dispose(); } catch {}
      try { aoPass?.dispose(); } catch {}
      try { prePass?.dispose?.(); } catch {}
      csm = null;
      aoPass = null;
      prePass = null;
    }
  };
}
