// WebGPU lighting stage: three-cascade sun shadows (CSMShadowNode) and
// screen-space ground-truth ambient occlusion with depth-derived normals.
import * as THREE from 'three/webgpu';
import { CSMShadowNode } from 'three/addons/csm/CSMShadowNode.js';
import { ao } from 'three/addons/tsl/display/GTAONode.js';
import { screenUV, vec4, mix, float } from 'three/tsl';

export function nativeLighting(renderer, world, scene, camera) {
  const output = world.getTextureNode('output');
  let csm = null;
  let light = null;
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

  let color = output;
  try {
    const depthNode = world.getTextureNode('depth');
    aoPass = ao(depthNode, null, camera);
    aoPass.resolutionScale = 0.5;
    aoPass.samples.value = 8;
    aoPass.radius.value = 0.35;
    aoPass.thickness.value = 1;
    const aoSample = aoPass.getTextureNode().sample(screenUV).r;
    const occlusion = mix(float(1.0), aoSample, float(0.85));
    color = vec4(output.rgb.mul(occlusion), output.a);
  } catch (error) {
    console.warn('WebGPU GTAO unavailable', error);
    aoPass = null;
  }

  return {
    color,
    update(profile) {
      if (aoPass) {
        const low = profile?.mobile || profile?.preference === 'performance' || profile?.level >= 2;
        aoPass.resolutionScale = low ? 0.35 : 0.5;
        aoPass.samples.value = low ? 4 : 8;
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
      csm = null;
      aoPass = null;
    }
  };
}
