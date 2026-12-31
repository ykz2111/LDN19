import * as THREE from 'three';

// One directional light, three viewports in its depth atlas. r188 calls
// updateMatrices once, then culls casters against each getFrustum(i).
export class CityShadow extends THREE.LightShadow {
  constructor() {
    super(new THREE.OrthographicCamera());
    this.isCityShadow = true;
    this.cameras = [this.camera, new THREE.OrthographicCamera(), new THREE.OrthographicCamera()];
    this.frustums = [new THREE.Frustum(), new THREE.Frustum(), new THREE.Frustum()];
    this.matrices = [this.matrix, new THREE.Matrix4(), new THREE.Matrix4()];
    this.splits = new THREE.Vector3();
    this.normalOffsets = new THREE.Vector3();
    this._frameExtents.set(3, 1);
    this._viewportCount = 3;
    this._viewports.push(new THREE.Vector4(), new THREE.Vector4());
    this.basis = new THREE.Matrix4();
    this.viewToLight = new THREE.Matrix4();
    this.center = new THREE.Vector3();
    this.direction = new THREE.Vector3();
    this.up = new THREE.Vector3();
    this.maxFar = 196;
    this.lightMargin = 180;
  }
  getCamera(index = 0) { return this.cameras[index]; }
  getFrustum(index = 0) { return this.frustums[index]; }

  updateMatrices(light, view) {
    const {basis, viewToLight, direction, center, up} = this;
    direction.setFromMatrixPosition(light.matrixWorld).sub(center.setFromMatrixPosition(light.target.matrixWorld)).normalize();
    if (Math.abs(direction.y) > .99) up.set(0, 0, 1);
    else up.set(0, 1, 0);
    basis.lookAt(direction, center.set(0, 0, 0), up);
    viewToLight.copy(basis).transpose().multiply(view.matrixWorld);
    const far = Math.min(this.maxFar, view.far);
    this.splits.set(.085 * far, .31 * far, far);
    const p = view.projectionMatrix.elements;
    // Use the effective guard-band FOV but not the subpixel jitter offsets.
    const diagonal = Math.hypot(1 / p[0], 1 / p[5]);
    const resolution = this.mapSize.x - 6;
    for (let i = 0; i < 3; i++) {
      const start = i ? .85 * this.splits.getComponent(i - 1) : view.near;
      const end = this.splits.getComponent(i);
      const mid = (start + end) / 2;
      const radius = Math.ceil(Math.hypot(end * diagonal, end - mid) * 1.01 * 8) / 8;
      const texel = 2 * radius / resolution;
      const inset = 3 / this.mapSize.x;
      const viewport = this._viewports[i].set(i + inset, inset, 1 - 2 * inset, 1 - 2 * inset);
      center.set(0, 0, -mid).applyMatrix4(viewToLight);
      center.x = Math.round(center.x / texel) * texel;
      center.y = Math.round(center.y / texel) * texel;
      // Allow tall upstream buildings outside the receiver frustum to cast.
      const margin = this.lightMargin;
      center.z += radius + margin;
      const cam = this.cameras[i];
      cam.position.copy(center).applyMatrix4(basis);
      cam.quaternion.setFromRotationMatrix(basis);
      cam.left = cam.bottom = -radius;
      cam.right = cam.top = radius;
      cam.near = .1;
      cam.far = 2 * radius + margin + .1;
      cam._reversedDepth = this.camera.reversedDepth;
      cam.updateProjectionMatrix();
      cam.updateMatrixWorld();
      this._updateMatrix(cam, this.matrices[i], this.frustums[i], viewport);
      this.normalOffsets.setComponent(i, .75 * texel);
    }
  }
}

// The projection matrices include the atlas tile transform. The scene's
// original directional shadow remains in use for interiors/forward draws.
export const cityShadowGLSL = /* glsl */`
#if defined(USE_SHADOWMAP) && NUM_DIR_LIGHT_SHADOWS > 0
uniform vec3 citySplits, cityBias;
uniform mat4 cityMatrices[3];
float cityShadow(vec3 world, vec3 worldN, float depth, vec4 singleCoord) {
  DirectionalLightShadow sun = directionalLightShadows[0];
  if (citySplits.x <= 0.) return getShadow(directionalShadowMap[0], sun.shadowMapSize,
    sun.shadowIntensity, sun.shadowBias, sun.shadowRadius, singleCoord);
  float result = 1.;
  for (int i = 2; i >= 0; --i) {
    float end = citySplits[i];
    float start = i == 0 ? 0. : citySplits[max(0, i-1)] * .85;
    if (depth >= start && depth < end) {
      vec4 coord = cityMatrices[i] * vec4(world + worldN * cityBias[i], 1.);
      float sampleShadow = getShadow(directionalShadowMap[0], sun.shadowMapSize * vec2(3., 1.),
        sun.shadowIntensity, sun.shadowBias, sun.shadowRadius, coord);
      result = mix(sampleShadow, result, smoothstep(.85 * end, end, depth));
    }
  }
  return result;
}
#endif
`;
