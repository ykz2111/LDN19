import * as THREE from 'three';

// Four by four small views through the glass. The lower half is domestic,
// the upper half commercial. The material still gets its reflections from
// the scene. The atlas contains only what is behind the reflective surface.
const gutter = 1 / 16;
const rectangles = Array.from({length: 16}, (_, i) => {
  const u = ((i % 4) + gutter) / 4, v = ((i >> 2) + gutter) / 4;
  const span = (1 - 2 * gutter) / 4;
  return [[u, v], [u + span, v], [u + span, v + span], [u, v + span]];
});

export function roomUV(seed, office = false) {
  // Mix the high bits too: adjacent floors often differ by an entire block of bays.
  const variation = Math.imul(seed ^ (seed >>> 16), 0x9e3779b1) >>> 29;
  return rectangles[(office ? 8 : 0) + variation];
}

const blindHeights = [.97, .59, .84, .39, .73, .95, .19, .62];
const clamp = x => Math.min(1, Math.max(0, x));

// Bake both states together so a blind, curtain or desk stays put at dusk.
// Pixel coordinates follow DataTexture's bottom-up convention. Edge texels
// extend into the gutter on all sides before the driver builds the mip chain.
export function createRoomMaps(lite, anisotropy) {
  const tile = lite ? 64 : 128, size = 4 * tile;
  const day = new Uint8ClampedArray(size * size * 4);
  const night = new Uint8ClampedArray(day.length);
  const local = i => clamp(((i + .5) / tile - gutter) / (1 - 2 * gutter));
  for (let cell = 0; cell < 16; cell++) {
    const office = cell >= 8, style = cell % 8;
    const lamp = .29 + (style % 3) * .19;
    const blind = blindHeights[style];
    const cool = office && (style === 0 || style === 3 || style === 5);
    for (let j = 0; j < tile; j++) {
      const y = local(j), row = (cell >> 2) * tile + j;
      for (let i = 0; i < tile; i++) {
        const x = local(i), p = 4 * (row * size + (cell % 4) * tile + i);
        const edge = Math.min(x, 1 - x);
        const wall = Math.min(edge, y, 1 - y);
        const lightX = Math.abs(x - lamp);
        const spill = 1 / (1 + 12 * lightX * lightX + 6 * (y - .66) ** 2);
        let base = 41 + 32 * y, lit = 91 + 113 * spill;
        // Splayed reveals and ceiling: the top return catches the light.
        if (edge < .115) { base *= .64; lit *= x < .5 ? .52 : .72; }
        if (y > .79 && edge > (1 - y) * .55) {
          base = 49 + 21 * spill;
          lit = 134 + 83 * spill;
        }
        if (office) {
          // Recessed strip, a partition, desk and unlit monitor in silhouette.
          if (y > .855 && y < .896 && lightX < .22) { base = 139; lit = 255; }
          if (Math.abs(x - (.19 + .56 * (style % 2))) < .022) { base *= .51; lit *= .4; }
          if (y < .205 || (style % 3 !== 2 && lightX < .12 && y > .218 && y < .39) ||
              (lightX < .02 && y < .24)) { base *= .48; lit *= .19; }
          if (y > blind) {
            const slat = Math.cos(2 * Math.PI * 24 * y);
            base = 116 + 13 * slat + style * 3;
            lit = 117 + 55 * spill + 23 * slat;
          }
          if (Math.abs(y - blind) < .014) { base *= .57; lit *= .4; }
        } else {
          // Pendant, a low cabinet and the edge of a framed print.
          if (lightX < .006 && y > .7) { base = 23; lit = 65; }
          if (y > .62 && y < .72 && lightX < .074 + (.72 - y) * .44) {
            base = 110; lit = y < .65 ? 255 : 220;
          }
          if (y < .14 || (y < .31 && x < .41)) { base *= .59; lit *= .25; }
          if (x > .63 && x < .82 && y > .33 && y < .55) { base *= .68; lit *= .63; }
          const hem = .09 + .24 * (1 - blind) + .038 * Math.sin(4 * y + style);
          if (x < hem || x > 1 - hem * 1.2 || style === 6) {
            const fold = Math.sin(73 * x + Math.sin(5 * y + style)) + .33 * Math.sin(132 * x);
            base = 106 + 19 * fold + 22 * y;
            lit = (style === 6 ? 122 : 78) + 32 * fold + 57 * spill;
          }
        }
        const shade = (.42 + .58 * clamp(wall * 13)) * (.68 + .32 * clamp((1 - y) * 5));
        base *= shade;
        lit *= shade * (.82 + .06 * (style % 4));
        day[p] = base * (office ? .76 : .94);
        day[p + 1] = base;
        day[p + 2] = base * (office ? 1.13 : 1.04);
        night[p] = lit * (cool ? .76 : 1);
        night[p + 1] = lit * (cool ? .93 : .94);
        night[p + 2] = lit * (cool ? 1.15 : .82);
        day[p + 3] = night[p + 3] = 255;
      }
    }
  }
  function map(data, name) {
    const texture = new THREE.DataTexture(new Uint8Array(data.buffer), size, size);
    texture.name = name;
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.magFilter = THREE.LinearFilter;
    texture.minFilter = THREE.LinearMipmapLinearFilter;
    texture.anisotropy = Math.min(4, anisotropy);
    texture.generateMipmaps = true;
    texture.needsUpdate = true;
    return texture;
  }
  return {day: map(day, 'Room interiors'), night: map(night, 'Room lighting')};
}
