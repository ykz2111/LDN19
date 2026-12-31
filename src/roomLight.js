import * as THREE from 'three';

// A plan in local metres. R/G = warm/neutral pools, B = sky access,
// A = the smaller luminous apertures seen in polished horizontal surfaces.
// Stamp only the affected texels, once per cached interior, not per frame.
function lightPlan(spec, mobile) {
  const {minX = -spec.width / 2, maxX = spec.width / 2, minS = 0, maxS = spec.depth} = spec.bounds || {};
  const w = maxX - minX, d = maxS - minS;
  const cap = mobile ? 128 : 256;
  const resolution = Math.min(mobile ? 10 : 16, cap / Math.max(w, d));
  const width = Math.min(cap, Math.ceil(w * resolution)), height = Math.min(cap, Math.ceil(d * resolution));
  const data = new Uint8Array(4 * width * height);
  const sx = width / w, sy = height / d;
  const field = new THREE.DataTexture(data, width, height);
  field.name = 'Interior light plan';
  field.magFilter = THREE.LinearFilter;
  field.minFilter = THREE.LinearMipmapLinearFilter;
  field.generateMipmaps = true;
  field.needsUpdate = true;
  function pool(x, s, rx, rs, channel, strength) {
    const u = (x - minX) * sx, v = (s - minS) * sy;
    const a = Math.max(1.4, rx * sx), b = Math.max(1.4, rs * sy);
    const endX = Math.min(width, Math.ceil(u + a)), endY = Math.min(height, Math.ceil(v + b));
    for (let j = Math.max(0, Math.floor(v - b)); j < endY; j++) {
      const dy = (j + .5 - v) / b;
      for (let i = Math.max(0, Math.floor(u - a)); i < endX; i++) {
        const dx = (i + .5 - u) / a;
        const f = Math.max(0, 1 - dx * dx - dy * dy);
        const k = (j * width + i) * 4 + channel;
        // Bounded overlap: a row of close downlights must not clip to white.
        data[k] += Math.round((255 - data[k]) * strength * f * f);
      }
    }
  }
  function windowAt(x, s) {
    const i = Math.floor((x - minX) * sx), j = Math.floor((s - minS) * sy);
    if (i < 0 || j < 0 || i >= width || j >= height) return 0;
    return data[(j * width + i) * 4 + 2] / 255;
  }
  return {field, pool, windowAt, bounds: new THREE.Vector4(minX, minS, w, d)};
}

// Keep the PBR material, its normal/roughness maps, environment, renderer
// colour management and the city's contact-light hook. Never patch a street
// material: only the two furnishing kits and the shell opt in their own copies.
const vertex = /* glsl */`
  #include <project_vertex>
  vec4 roomVertex = vec4(transformed, 1.0);
  #ifdef USE_INSTANCING
    roomVertex = instanceMatrix * roomVertex;
  #endif
  vRoom = ((roomInverse * modelMatrix) * roomVertex).xyz;`;

const detail = /* glsl */`
  #include <normal_fragment_maps>
  vec3 roomN = mat3(roomInverse) * (normal * mat3(viewMatrix));
  vec3 roomEye = normalize(vViewPosition + vec3(1e-6));
  float roomFresnel = 1.0 - clamp(dot(roomEye, normal), 0.0, 1.0);
  vec3 faceAxis = abs(roomN);
  vec2 roomUV = faceAxis.y > max(faceAxis.x,faceAxis.z) ? vRoom.xz :
                (faceAxis.x > faceAxis.z ? vRoom.zy : vRoom.xy);
  vec2 fibres = texture2D(roomGrain,roomUV * roomFinish.xy).rg - 0.5;
  float fleck = mix(fibres.r, fibres.g, roomFinish.w) * roomFinish.z;
  roughnessFactor = clamp(roughnessFactor + fleck * .62, .08, 1.0);
  diffuseColor.rgb *= 1.0 + fleck;`;

const lighting = /* glsl */`
  vec2 planPos = vec2(vRoom.x,-vRoom.z) - roomBounds.xy;
  vec2 planUV = planPos / roomBounds.zw;
  vec4 pools = texture2D(roomField, planUV);
  // Don't occlude a wall with itself. Darken the adjoining wall and the
  // return at the skirting/cornice; keep the directional light independent.
  vec2 edge = min(planPos, roomBounds.zw - planPos);
  float vertical = min(vRoom.y, roomHeight - vRoom.y);
  vec3 corners = vec3(edge.x, vertical, edge.y) + .62 * faceAxis * faceAxis;
  float gap = max(0.0, min(corners.x, min(corners.y, corners.z)));
  float cavity = .64 + .21 * smoothstep(0.0, .13, gap) + .15 * smoothstep(0.0, .56, gap);
  float upward = clamp(roomN.y * .45 + .62, .0, 1.0);
  vec3 lampTint = vec3(1.0,.71,.44) * pools.r + vec3(.83,.91,1.0) * pools.g;
  vec3 bounced = lampTint * roomState.y * (.12 + .15 * upward)
               + vec3(.28,.35,.43) * roomState.x * pools.b;
  bounced += vec3(.075,.049,.028) * (1.0 - upward) * (1.0 - smoothstep(.0,1.45,vRoom.y));
  reflectedLight.indirectDiffuse = cavity * (reflectedLight.indirectDiffuse * .82 + diffuseColor.rgb * (1.0 - metalnessFactor) * bounced);
  reflectedLight.indirectSpecular *= mix(1.0, cavity, material.roughness);
  // Soft grazing response of yarn, not clearcoat.
  reflectedLight.indirectSpecular += roomFinish.w * .068 * roomFresnel * roomFresnel *
    (vec3(.32) + material.diffuseColor) * cavity;
  // Intersect a reflected eye ray with the fixture plane. The image moves
  // past the viewer, unlike a light streak painted on a floor texture.
  if (roomN.y > .75 && material.roughness < .62) {
    vec3 ray = mat3(roomInverse) * (reflect(-roomEye, normal) * mat3(viewMatrix));
    vec2 hit = (planPos + vec2(ray.x,-ray.z) * max(.0,roomHeight-vRoom.y) / max(ray.y,.06)) / roomBounds.zw;
    vec2 margin = min(hit, 1.0-hit) * roomBounds.zw;
    float visible = smoothstep(.0,.32,min(margin.x, margin.y)) * smoothstep(.06,.18,ray.y);
    vec4 reflected = textureLod(roomField, hit, material.roughness * 3.2);
    vec3 lamp = mix(vec3(1.,.79,.56),vec3(.9,.95,1.),smoothstep(.0,.4,reflected.g));
    float sheen = (1.0 - smoothstep(.14,.62,material.roughness)) * (.19 + .56 * roomFresnel);
    reflectedLight.indirectSpecular += lamp * (reflected.a * roomState.y * visible * sheen);
  }
  #include <aomap_fragment>`;

const glazing = /* glsl */`
  #include <normal_fragment_maps>
  float facing = abs(dot(normal,normalize(vViewPosition + vec3(1e-6))));
  float rim = pow(max(.0001,1.0-facing),4.0);
  vec2 pane = vec2(vRoom.x + vRoom.z,vRoom.y);
  float drops = texture2D(roomGrain,pane * vec2(2.3,1.85)).b * roomState.z * roomFinish.x;
  roughnessFactor = .095 + .22 * drops;
  diffuseColor.a = min(.76, opacity + .48 * rim + .42 * drops);
  totalEmissiveRadiance += vec3(.62,.79,.87) * (.13 * rim + .63 * drops) * (.25 + roomState.x);`;

function bind(material, uniforms) {
  const role = material.userData.roomFinish;
  const glass = role === 'window' || role === 'glass';
  const finish = new THREE.Vector4(1.1, 1.1, material.map ? .065 : .105, 0);
  if (glass) finish.x = role === 'window' ? 1 : 0;
  else if (role === 'fabric') finish.set(2.2, 2.2, .28, 1);
  else if (role === 'metal') finish.set(.12, 3.7, .23, 0);
  else if (role === 'gloss') finish.set(.85, .85, .045, 0);
  const base = material.customProgramCacheKey();
  const compile = material.onBeforeCompile;
  material.customProgramCacheKey = () => base + (glass ? '-room-pane' : '-room-pbr');
  material.onBeforeCompile = function(shader, renderer) {
    compile.call(this, shader, renderer);
    Object.assign(shader.uniforms, uniforms, {roomFinish: {value: finish}});
    const shared = 'uniform mat4 roomInverse; varying vec3 vRoom;\n';
    shader.vertexShader = shared + shader.vertexShader.replace('#include <project_vertex>', vertex);
    shader.fragmentShader = shared + `uniform sampler2D roomField, roomGrain;
      uniform vec4 roomBounds, roomFinish;
      uniform vec3 roomState;
      uniform float roomHeight;\n` + shader.fragmentShader.replace('#include <normal_fragment_maps>', glass ? glazing : detail);
    if (!glass) shader.fragmentShader = shader.fragmentShader.replace('#include <aomap_fragment>', lighting);
  };
}

export function createRoomLight({group, spec}, grain, mobile) {
  const plan = lightPlan(spec, mobile);
  const {pool, field, bounds} = plan;
  const state = new THREE.Vector3(1, 1, 0);
  group.updateMatrixWorld(true);
  const inverse = group.matrixWorld.clone().invert();
  const uniforms = {
    roomInverse: {value: inverse}, roomField: {value: field}, roomBounds: {value: bounds},
    roomHeight: {value: spec.height}, roomState: {value: state}, roomGrain: {value: grain}
  };
  const materials = new Set(), lights = [];
  const frame = new THREE.Matrix4(), matrix = new THREE.Matrix4(), colour = new THREE.Color();
  const spot = new THREE.Vector3(), span = new THREE.Vector3();
  let windowed = false;
  function daylight(x, s, w, reach) {
    pool(x, s, w, reach, 2, 1);
    windowed = true;
  }
  function fixture(x, s, w, d, warm) {
    const radius = Math.min(4, spec.height * .64);
    pool(x, s, radius + w * .52, radius + d * .52, warm ? 0 : 1, .61);
    pool(x, s, .23 + w * .64, .23 + d * .64, 3, .92);
  }
  group.traverse(object => {
    if (object.isPointLight) {
      spot.setFromMatrixPosition(object.matrixWorld).applyMatrix4(inverse);
      if (object.userData.windowFill) {
        daylight(spot.x, -spot.z, 1.78, 3.4);
        lights.push([object, object.intensity, true]);
      } else if (object.parent === group && !group.userData.taskLights?.includes(object)) {
        const radius = Math.min(5, object.distance * .52);
        pool(spot.x, -spot.z, radius, radius, object.color.r > object.color.b ? 0 : 1, .38);
        lights.push([object, object.intensity, false]);
      }
    }
    const mat = object.material;
    if (Array.isArray(mat)) {
      for (const part of mat) if (part?.isMeshStandardMaterial && part.userData.roomFinish) materials.add(part);
    } else if (mat?.isMeshStandardMaterial && mat.userData.roomFinish) materials.add(mat);
    for (const [x, s, w, side] of object.userData.windowBays || []) {
      spot.set(x, 0, -s).applyMatrix4(object.matrixWorld).applyMatrix4(inverse);
      daylight(spot.x, -spot.z, side ? 3.5 : w * .65 + .54, side ? w * .65 + .54 : 3.5);
    }
    if (object.userData.downlights) {
      for (const [x, y, s, r] of object.userData.downlights) {
        spot.set(x, y, -s).applyMatrix4(object.matrixWorld).applyMatrix4(inverse);
        fixture(spot.x, -spot.z, 2 * r, 2 * r, true);
      }
    }
    // Use real instanced battens and pendant bulbs, not signs and LEDs.
    if (!object.isInstancedMesh || mat?.userData?.roomFinish !== 'glow') return;
    frame.multiplyMatrices(inverse, object.matrixWorld);
    object.instanceColor.needsUpdate = true;
    for (let i = 0; i < object.count; i++) {
      object.getMatrixAt(i, matrix);
      matrix.premultiply(frame);
      spot.setFromMatrixPosition(matrix);
      if (spot.y < 1.88 || spot.y > spec.height + .1) continue;
      span.setFromMatrixScale(matrix);
      if (span.y > .55 || span.x * span.z < .008) continue;
      object.getColorAt(i, colour);
      if (colour.r < .57 || colour.g < .38 || colour.b < .18) continue;
      const e = matrix.elements;
      fixture(spot.x, -spot.z, Math.abs(e[0])+Math.abs(e[8]), Math.abs(e[2])+Math.abs(e[10]), colour.b < .81 * colour.r);
      // Let genuine lamps read brighter than white trim. Leave signs and
      // indicators alone even though they share the same glow material.
      object.setColorAt(i, colour.multiplyScalar(2.35));
    }
  });
  if (group.userData.glazedFront) daylight(0, 0, spec.width * .86, Math.min(6, spec.height * 1.38));
  if (spec.courtyard) daylight(0, spec.depth, spec.width * .76, 4.3);
  if (group.userData.glazedRear) daylight(0, spec.depth, spec.width, 6.4);
  if (spec.amenity && group.userData.views) daylight(-spec.width / 2, 3.5, 3.6, 5.2);
  if (spec.suite && group.userData.views && !windowed) daylight(spec.window || 0, spec.depth, spec.width * .8, 3.7);
  for (const material of materials) bind(material, uniforms);
  let wasEvening, lastSun, lastWet;
  return {
    windowed, windowAt: plan.windowAt,
    update(evening, mode) {
      const sun = mode.sun ?? 1;
      if (wasEvening === evening && lastSun === sun && lastWet === mode.wet) return;
      wasEvening = evening; lastSun = sun; lastWet = mode.wet;
      state.set(evening ? .075 : .46 + .54 * sun, evening ? 1.24 : 1, mode.wet ? 1 : 0);
      for (const [light, power, sky] of lights) light.intensity = power * (sky ? state.x : state.y);
      for (const view of group.userData.views || []) {
        if (view.userData.drawEvening) view.userData.drawEvening(evening);
        else view.color.setHex(evening ? 0x384e78 : 0xffffff);
        if (!evening) view.color.setRGB(.68 + .52 * sun, .77 + .46 * sun, .86 + .4 * sun);
      }
    },
    dispose() { field.dispose(); }
  };
}
