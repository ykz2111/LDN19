import * as THREE from 'three';
import { BAKER, M35_RAMP } from './bakerPlan.js';
import { STYLE_FAMILIES } from './palette.js';

// LCC planning, GLC Architect’s Department, Education Section. Ron Ringshall,
// job architect. Survey of London, South-East Marylebone, ch. 32, pp. 21–22.
// The staged floor heights and ramp profile are gameplay approximations.
export function buildCampusFront(box, slope, group) {
  const { uniFront, uniX0, uniX1, uniDoorX } = BAKER;
  const campus = STYLE_FAMILIES.institutional1960s;
  const concrete = campus.white, steel = 0x455362;
  const floors = [0, 3.65, 7.3, 10.85, 14.4, 17.95, 21.5, 25.05];
  const r = M35_RAMP;
  const top = r.base + r.rise;
  const width = r.halfWidth * 2;
  slope(r.x, r.start, r.base - 0.07, r.landing, top - 0.07, width, 0.14, concrete, 'concrete');
  box(r.x, top / 2, (r.landing+r.end)/2, width, top, r.end-r.landing, concrete, 'concrete');
  for (const side of [-1,1]) {
    const x = r.x + side * r.halfWidth;
    slope(x, r.start, r.base + 0.99, r.landing, top + 0.99, 0.065, 0.07, steel, 'metal');
    for (let i = 0; i <= 4; i++) {
      const t = i / 4;
      box(x, r.base + t*r.rise + 0.49, r.start + t*(r.landing-r.start),
        0.065, 0.99, 0.065, steel, 'metal');
    }
    // A continuous kerb keeps the walking surface and the rails aligned.
    slope(x, r.start, r.base+0.035, r.landing, top+0.035, 0.13, 0.11, concrete, 'concrete');
    box(x, 0.03, (r.start+r.landing)/2, 0.11, 0.05, r.landing-r.start, concrete, 'concrete', true);
    box(x, top+0.99, uniFront-0.5, 0.065, 0.07, 1, steel, 'metal');
  }
  box(uniDoorX, 5.2, uniFront-1.6, 11, 0.3, 3.2, concrete, 'concrete');

  // Recessed strip lights, louvred plenums and the return around the M35 threshold.
  for (const side of [-1,1]) {
    const x=uniDoorX+side*2.7;
    box(x,5.01,uniFront-1.57,.29,.1,2.52,steel,'metal-dark');
    box(x,4.951,uniFront-1.57,.21,.023,2.45,0xffedc4,'window-warm');
    box(uniDoorX+side*2.14,1.85,uniFront+4.41,.12,3,.2,steel,'metal');
    for(let i=0;i<10;i++)box(uniDoorX+side*3.13,3.66+i*.116,uniFront+4.38,1.97,.048,.22,steel,'metal');
  }
  for(let i=-2;i<=2;i++)box(uniDoorX,top+.002,uniFront+3.45+i*.034,width,.005,.014,steel,'metal-dark');

  // The door leaves sit just forward of the recessed glass screen.
  for (const side of [-1,1]) {
    const x = uniDoorX + side*1.05;
    box(x, 1.82, uniFront+4.49, 2.04, 2.8, 0.09, 0x78949d, 'glass');
    box(x, 1.55, uniFront+4.43, 2.04, 0.09, 0.04, 0xd4e5e9);
    box(uniDoorX + side*0.23, 1.59, uniFront+4.37, 0.045, 0.68, 0.12, steel, 'metal');
  }
  box(uniDoorX, 3.34, uniFront+4.48, 4.32, 0.24, 0.25, steel, 'metal-dark');

  // Circulation fins divide the long horizontal bands into four bays.
  const span = uniX1 - uniX0;
  const solarGlass = new THREE.ShaderMaterial({
    uniforms: {
      baseTint: { value: new THREE.Color(campus.tealGlass) },
      rimTint: { value: new THREE.Color(0xd8e8e4) }
    },
    vertexShader: `
      varying vec3 vNormalView;
      varying vec3 vViewDirection;
      varying vec2 vUv;
      void main() {
        vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
        vNormalView = normalize(normalMatrix * normal);
        vViewDirection = normalize(-mvPosition.xyz);
        vUv = uv;
        gl_Position = projectionMatrix * mvPosition;
      }
    `,
    fragmentShader: `
      uniform vec3 baseTint;
      uniform vec3 rimTint;
      varying vec3 vNormalView;
      varying vec3 vViewDirection;
      varying vec2 vUv;
      void main() {
        vec3 n = normalize(vNormalView);
        vec3 viewDir = normalize(vViewDirection);
        float rim = pow(1.0 - clamp(dot(n, viewDir), 0.0, 1.0), 2.6);
        float panelSheen = 0.025 * (0.5 + 0.5 * sin(vUv.x * 44.0));
        vec3 colour = mix(baseTint, rimTint, clamp(rim * 0.36 + panelSheen, 0.0, 0.38));
        gl_FragColor = vec4(colour, 0.10 + 0.16 * rim);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
    transparent: true,
    depthWrite: false,
    side: THREE.FrontSide
  });
  const solarGlassGeometry = new THREE.PlaneGeometry(span - 4.2, 2.55);
  for (const y of floors.slice(2, -1)) {
    const pane = new THREE.Mesh(solarGlassGeometry, solarGlass);
    pane.name = 'M35 solar-glass band';
    pane.position.set(uniDoorX, y + 1.72, -(uniFront - 0.11));
    group.add(pane);
  }
  for (let i = 1; i < 4; i++) {
    const x = uniX0 + i*span/4;
    for (const edge of [-1,1]) {
      box(x + edge*1.14, 16.12, uniFront-1, 0.42, 17.64, 2.6, concrete, 'concrete');
    }
    box(x, 16.12, uniFront-1.5, 1.86, 17.64, 0.14, 0x60727e, 'glass-dark');
  }
  for (const y of floors.slice(2)) {
    const roof = y === floors.at(-1), depth = roof ? 3.15 : 1.76;
    box(uniDoorX, y, uniFront-depth/2, span, roof ? 0.82 : 0.42, depth, concrete, 'concrete');
    if (!roof) {
      box(uniDoorX, y + 1.72, uniFront - 0.08, span - 4.2, 2.55, 0.04, 0xffe6c4, 'window-warm');
      box(uniDoorX, y + 1.72, uniFront - 0.02, span - 4.2, 2.55, 0.05, campus.tealGlass, 'glass');
      // A restrained bronze solar-louvre belt gives the 1960s frontage depth
      // without changing the existing window rhythm or step-free entrance.
      box(uniDoorX, y + 0.28, uniFront - 0.32, span - 3.2, 0.13, 0.46, campus.bronze, 'metal');
      for (let x = uniX0 + 2.4; x < uniX1 - 2.4; x += 0.62) {
        box(x, y + 0.28, uniFront - 0.56, 0.055, 0.30, 0.20, campus.bronze, 'metal');
      }
    }
    for(let x=uniX0+3.25;x<uniX1;x+=3.25){
      box(x,y,uniFront-depth-.012,.018,roof?.81:.41,.019,0x807e76,'metal-dark');
      if(!roof)box(x,y+1.78,uniFront-.26,.071,3.1,.61,steel,'metal');
    }
    for (const offset of [-0.135, 0, 0.135]) {
      box(uniDoorX, y+offset, uniFront-depth, span, 0.013, 0.026, 0x79776e, 'concrete');
    }
  }

  // Paired return flights, intermediate landings and continuous inclined rails.
  // These exterior escapes are scenery. The foyer lift handles floor changes.
  for (const cx of [uniX0+3.5, uniX1-3.5]) {
    const near = uniFront-1.55, far = uniFront-4.25;
    for (const side of [-1,1]) {
      box(cx+side*1.75, 12.53, far, 0.37, 25.06, 0.48, concrete, 'concrete');
    }
    box(cx, 0.12, uniFront-2.85, 3.8, 0.24, 5.7, concrete, 'concrete', true);
    for (let level = 0; level < floors.length-1; level++) {
      const base = floors[level], rise = (floors[level+1]-base)/2;
      box(cx, base+rise-0.11, far-0.68, 3.64, 0.22, 1.36, concrete, 'concrete');
      box(cx, base+rise*2-0.11, near+0.775, 3.64, 0.22, 1.55, concrete, 'concrete');
      for (const side of [-1,1]) {
        const outward = side < 0;
        const x = cx + side*0.81, start = outward ? near : far, end = outward ? far : near;
        const y0 = outward ? base : base+rise;
        slope(x, start, y0-0.11, end, y0+rise-0.11, 1.5, 0.2, concrete, 'concrete');
        for (let i = 0; i < 10; i++) {
          box(x, y0+rise*(i+0.5)/10, start+(end-start)*(i+0.5)/10,
            1.5, rise/10, 0.27, concrete, 'concrete');
        }
        for (const edge of [-0.71,0.71]) {
          slope(x+edge, start, y0+1, end, y0+rise+1, 0.06, 0.07, steel, 'metal-dark');
          for (const t of [0, 0.5, 1]) {
            box(x+edge, y0+rise*t+0.5, start+(end-start)*t, 0.055, 1, 0.055, steel, 'metal-dark');
          }
        }
      }
      box(cx, base+rise+1, far-1.3, 3.56, 0.07, 0.07, steel, 'metal-dark');
      for (const dx of [-1.72,0,1.72]) box(cx+dx, base+rise+0.5, far-1.3, 0.06, 1, 0.06, steel, 'metal-dark');
    }
  }
}
