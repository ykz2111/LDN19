import * as THREE from 'three';
import { attachRelief, configurePhotoAnisotropy, photoFinish } from './photoSurfaces.js';
import { setCanvasAnisotropy } from './interiorKit.js';
import { readPreference } from './quality.js';
import { createRoomMaps } from './windowRooms.js';

export const promenadeTextureSize = (mobile, preference, maxSize) =>
  mobile ? 512 : preference === 'cinematic' && maxSize >= 4096 ? 4096 : 1024;

// Surfaces for the city.
//
// Wembley mineral faces use CC0 Poly Haven scans (assets/textures/wembley)
// when those files have loaded. Everything else is still drawn into a canvas
// at start-up and paired with a normal and roughness map from the same height
// field, so a missing download does not blank the street.

/// Deterministic pseudo-random source. The world rebuilds identically on every
/// tap of Replay, so the grain must not change between runs.
function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/// Tileable value noise on a periodic lattice. Sampling the lattice modulo its
/// size is what keeps the left and right edges of a texture seamless.
function lattice(size, seed) {
  const random = rng(seed);
  const grid = new Float32Array(size * size);
  for (let i = 0; i < grid.length; i++) grid[i] = random();
  return (x, y) => {
    const xi = Math.floor(x), yi = Math.floor(y);
    const fx = x - xi, fy = y - yi;
    const sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy);
    const at = (i, j) => grid[(((j % size) + size) % size) * size + (((i % size) + size) % size)];
    const a = at(xi, yi), b = at(xi + 1, yi), c = at(xi, yi + 1), d = at(xi + 1, yi + 1);
    return (a + (b - a) * sx) + ((c + (d - c) * sx) - (a + (b - a) * sx)) * sy;
  };
}

/// Fractal sum of tileable noise, normalised to 0..1.
function fbm(size, seed, octaves = 4) {
  const layers = [];
  for (let i = 0; i < octaves; i++) layers.push(lattice(Math.max(2, size >> i), seed + i * 97));
  return (x, y) => {
    let value = 0, total = 0;
    for (let i = 0; i < layers.length; i++) {
      const scale = 2 ** i;
      const weight = 1 / scale;
      value += layers[i](x * scale, y * scale) * weight;
      total += weight;
    }
    return total ? value / total : 0.5;
  };
}

/// Authored resolution, as a multiplier on every tile size. createSurfaces()
/// lowers it on a touch device before any canvas is drawn, so a phone pays for
/// the smaller bitmap instead of drawing 1024 px and then discarding most of it.
let RES = 1;
// Raised from the 4x default to the renderer's own limit once the device is
// known, so paving and sky horizons stay sharp at grazing angles.
let MAX_ANISO = 4;

function tile(px) {
  return Math.max(64, Math.round(px * RES));
}

function canvas(size, height = size) {
  const element = document.createElement('canvas');
  element.width = size;
  element.height = height;
  return element;
}

function texture(element, repeat = 1, srgb = true) {
  const map = new THREE.CanvasTexture(element);
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(repeat, repeat);
  if (srgb) map.colorSpace = THREE.SRGBColorSpace;
  // Mipmaps and a trilinear filter: a paving joint forty metres away then reads
  // as a joint instead of a crawling band of aliasing, which is the single
  // clearest difference between a render and a photograph.
  map.generateMipmaps = true;
  map.minFilter = THREE.LinearMipmapLinearFilter;
  map.magFilter = THREE.LinearFilter;
  map.anisotropy = MAX_ANISO;
  return map;
}

/// A soft, low-frequency blotch. A few dozen of these give a wall or a floor the
/// uneven tone of a real surface without a per-pixel noise loop, which at 1024 px
/// would cost more than the rest of the texture budget together.
function blotch(ctx, size, count, seed, { dark = 0.1, light = 0.07, min = 0.03, max = 0.16 } = {}) {
  const random = rng(seed);
  for (let i = 0; i < count; i++) {
    const x = random() * size, y = random() * size;
    const r = size * (min + random() * (max - min));
    const gradient = ctx.createRadialGradient(x, y, 0, x, y, r);
    const shade = 0.4 + random() * 0.6;
    gradient.addColorStop(0, random() < 0.58
      ? `rgba(16,16,14,${(dark * shade).toFixed(4)})`
      : `rgba(255,251,242,${(light * shade).toFixed(4)})`);
    gradient.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = gradient;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, 6.2832);
    ctx.fill();
  }
}

/// A normal map from a height field. Sobel gradients on the red channel: eight
/// samples average the canvas's 8-bit quantisation out, so a sawn stone face has
/// a gentle relief rather than a dither pattern, and joints stay crisp.
function normalMap(element, strength = 2) {
  const { width, height } = element;
  const source = element.getContext('2d').getImageData(0, 0, width, height).data;
  const out = canvas(width, height);
  const target = out.getContext('2d');
  const image = target.createImageData(width, height);
  const data = image.data;
  const stride = width * 4;
  // Raw 0..255 samples throughout and one scale factor, rather than a divide
  // per tap: at a megapixel a tile this loop runs six times before the world
  // appears, so the arithmetic has to stay out of the way.
  const scale = strength / 255;
  for (let y = 0; y < height; y++) {
    const up = (y === 0 ? height - 1 : y - 1) * stride;
    const mid = y * stride;
    const down = (y === height - 1 ? 0 : y + 1) * stride;
    for (let x = 0; x < width; x++) {
      const x4 = x * 4;
      const l4 = x === 0 ? (width - 1) * 4 : x4 - 4;
      const r4 = x === width - 1 ? 0 : x4 + 4;
      const tl = source[up + l4], tc = source[up + x4], tr = source[up + r4];
      const ml = source[mid + l4], mr = source[mid + r4];
      const bl = source[down + l4], bc = source[down + x4], br = source[down + r4];
      const dx = ((tr + 2 * mr + br) - (tl + 2 * ml + bl)) * 0.25 * scale;
      const dy = ((bl + 2 * bc + br) - (tl + 2 * tc + tr)) * 0.25 * scale;
      const length = Math.hypot(dx, dy, 1);
      const i = mid + x4;
      // Canvas x points right and y points down; UV v points up. Only the
      // horizontal derivative is negated for an OpenGL tangent-space normal.
      data[i] = ((-dx / length) * 0.5 + 0.5) * 255;
      data[i + 1] = ((dy / length) * 0.5 + 0.5) * 255;
      data[i + 2] = ((1 / length) * 0.5 + 0.5) * 255;
      data[i + 3] = 255;
    }
  }
  target.putImageData(image, 0, 0);
  return texture(out, 1, false);
}

/// Pack cavity occlusion in red and roughness in green. Three samples those
/// channels independently, so recesses gain depth without an extra bitmap or
/// screen-space AO pass. This is surface relief, not inter-object occlusion.
function roughnessFrom(relief, albedo) {
  const size = tile(256);
  const source = canvas(size);
  const sourceContext = source.getContext('2d');
  sourceContext.drawImage(relief, 0, 0, size, size);
  const height = sourceContext.getImageData(0, 0, size, size).data;
  let tone = null;
  if (albedo) {
    const toneCanvas = canvas(size);
    const toneContext = toneCanvas.getContext('2d');
    toneContext.drawImage(albedo, 0, 0, size, size);
    tone = toneContext.getImageData(0, 0, size, size).data;
  }
  const out = canvas(size);
  const target = out.getContext('2d');
  const image = target.createImageData(size, size);
  const random = rng(211);
  const at = (x, y) => height[(((y + size) % size) * size + (x + size) % size) * 4];
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const i = (y * size + x) * 4, up = height[i] / 255;
    const grime = 1 - up;
    const dirt = tone ? 1 - tone[i] / 255 : .35;
    const nearby = (at(x - 2, y) + at(x + 2, y) + at(x, y - 2) + at(x, y + 2)) / 1020;
    const cavity = Math.max(0, nearby - up);
    image.data[i] = 255 * (1 - Math.min(.38, cavity * 1.45));
    image.data[i + 1] = Math.max(0, Math.min(255, 202 + grime * 34 + dirt * 12 + (random() - .5) * 9));
    image.data[i + 2] = 255;
    image.data[i + 3] = 255;
  }
  target.putImageData(image, 0, 0);
  // r185 supports aoMap on channel 0: no missing uv1/uv2 attribute on the batches.
  return texture(out, 1, false);
}

/// A smaller copy of a canvas, for maps whose detail survives the reduction.
function reduced(element, max) {
  if (element.width <= max) return element;
  const out = canvas(max, Math.max(8, Math.round(element.height * max / element.width)));
  out.getContext('2d').drawImage(element, 0, 0, out.width, out.height);
  return out;
}

/// Draws a full-canvas base and returns the 2D context plus a height canvas that
/// the caller paints into. Both are returned so a caller can build albedo and
/// relief from one description of the surface.
function surface(size) {
  const albedo = canvas(size);
  const height = canvas(size);
  return { albedo, height, a: albedo.getContext('2d'), h: height.getContext('2d') };
}

function grain(ctx, size, count, alpha, seed, light = false) {
  const random = rng(seed);
  ctx.fillStyle = light ? `rgba(255,255,255,${alpha})` : `rgba(24,22,20,${alpha})`;
  for (let i = 0; i < count; i++) {
    const x = random() * size, y = random() * size, w = 0.6 + random() * 1.6;
    ctx.fillRect(x, y, w, w);
  }
}

// ---------------------------------------------------------------- paving

/// Granite flag paving as laid along Olympic Way: 600 × 900 mm slabs in running
/// bond, sawn finish, dark joint, per-slab tone drift from the quarry.
function pavingTexture(columns = 6, rows = 4) {
  const size = tile(1024), { albedo, height, a, h } = surface(size);
  const cw = size / columns, ch = size / rows;
  // Three millimetres over a 3.6 m tile; wide black outlines made the flags
  // look miniature. Antialiased subpixel joints survive through the mip chain.
  const joint = Math.max(.18, size * .003 / 3.6 / 2);
  const lip = Math.max(.25, size * .0005);
  a.fillStyle = '#68696a';
  a.fillRect(0, 0, size, size);
  h.fillStyle = '#383838';
  h.fillRect(0, 0, size, size);
  for (let row = 0; row < rows; row++) {
    const offset = (row % 2) * cw * .5;
    for (let col = -1; col < columns; col++) {
      const random = rng(11 + row * 179 + ((col + columns) % columns) * 43);
      const x = col * cw + offset, y = row * ch;
      const tone = 148 + Math.round(random() * 38), warm = random() * 7;
      a.fillStyle = `rgb(${tone + warm},${tone + 1},${tone - 2})`;
      a.fillRect(x + joint, y + joint, cw - joint * 2, ch - joint * 2);
      const face = 188 - Math.round(random() * 24);
      h.fillStyle = `rgb(${face},${face},${face})`;
      h.fillRect(x + joint, y + joint, cw - joint * 2, ch - joint * 2);
      a.strokeStyle = 'rgba(26,28,31,.24)';
      a.lineWidth = lip;
      a.strokeRect(x + joint + lip, y + joint + lip, cw - joint * 2 - lip * 2, ch - joint * 2 - lip * 2);
      a.strokeStyle = 'rgba(255,255,250,.11)';
      a.lineWidth = Math.max(.25, lip * .6);
      a.beginPath();
      a.moveTo(x + joint + lip * 2, y + ch - joint - lip * 2);
      a.lineTo(x + joint + lip * 2, y + joint + lip * 2);
      a.lineTo(x + cw - joint - lip * 2, y + joint + lip * 2);
      a.stroke();
      for (let i = 0; i < 46; i++) {
        const px = x + joint + random() * (cw - joint * 2), py = y + joint + random() * (ch - joint * 2);
        a.fillStyle = random() < .5 ? 'rgba(66,68,74,.26)' : 'rgba(245,245,240,.22)';
        a.fillRect(px, py, 1 + random() * 2, 1 + random() * 2);
        h.fillStyle = random() < .5 ? 'rgba(255,255,255,.20)' : 'rgba(0,0,0,.20)';
        h.fillRect(px, py, 1 + random() * 2, 1 + random() * 2);
      }
    }
  }
  blotch(a, size, 46, 4, { dark: .13, light: .08, min: .05, max: .2 });
  grain(a, size, 26000, .045, 4);
  grain(a, size, 9000, .03, 9, true);
  return { albedo, height, metres: 3.6 };
}

/// Ketley Staffordshire blue clay pavers (200 x 100 mm in 45-deg herringbone)
/// as laid along Olympic Way from the station ramp to Samovar Space.
function ketleyPavingTexture(size) {
  const { albedo, height, a, h } = surface(size);
  const metres = 2.4;
  // Rotating the grid by 45° sends each 2.4 m tile translation to
  // (16, ±16) half bricks. The two-unit by one-unit bond stays periodic.
  const bh = size / (16 * Math.SQRT2), bw = 2 * bh;
  a.fillStyle = '#24272d';
  a.fillRect(0, 0, size, size);
  h.fillStyle = '#262626';
  h.fillRect(0, 0, size, size);

  a.save();
  h.save();
  const drawBrick = (ctxA, ctxH, x, y, w, d, seedIdx) => {
    const r = rng(seedIdx);
    const blue = 58 + Math.round(r() * 24);
    const brindle = r() < 0.16 ? 12 : 0;
    const red = blue - 4 + brindle;
    const green = blue - 2 + Math.round(brindle * 0.4);
    const bv = blue + 8;
    const j = Math.max(1.1, size * 0.0022);
    ctxA.fillStyle = `rgb(${red},${green},${bv})`;
    ctxA.fillRect(x + j, y + j, w - j * 2, d - j * 2);
    const hv = 172 + Math.round(r() * 34);
    ctxH.fillStyle = `rgb(${hv},${hv},${hv})`;
    ctxH.fillRect(x + j, y + j, w - j * 2, d - j * 2);
    // Subtle kiln sheen & chamfer along top-left arris
    ctxA.strokeStyle = 'rgba(175,186,204,0.12)';
    ctxA.lineWidth = Math.max(0.5, j * 0.6);
    ctxA.strokeRect(x + j * 1.4, y + j * 1.4, w - j * 2.8, d - j * 2.8);
  };

  a.rotate(Math.PI/4);
  h.rotate(Math.PI/4);
  for (let row=-18;row<18;row++) for (let col=-2;col<34;col++) {
    // Residues 0–1 are a horizontal brick. 3–2 form the vertical one.
    const bond=(col-row)&3;
    const seed=1+((col+row)&31)*37+((col-row)&31);
    if (bond===0) drawBrick(a,h,col*bh,row*bh,bw,bh,seed);
    if (bond===3) drawBrick(a,h,col*bh,row*bh,bh,bw,seed);
  }
  a.restore();
  h.restore();
  blotch(a, size, 32, 19, { dark: 0.14, light: 0.08, min: 0.04, max: 0.18 });
  grain(a, size, 24000, 0.06, 17);
  return { albedo, height, metres };
}

/// The lighter 300 mm banding that runs across the promenade every few metres.
function bandingTexture() {
  const size = tile(512), { albedo, height, a, h } = surface(size);
  a.fillStyle = '#b9b6ae';
  a.fillRect(0, 0, size, size);
  h.fillStyle = '#b0b0b0';
  h.fillRect(0, 0, size, size);
  for (let i = 0; i < 2; i++) {
    a.fillStyle = i ? '#b2b0a8' : '#c2bfb6';
    a.fillRect(0, i * size / 2 + 2, size, size / 2 - 4);
    h.fillStyle = i ? '#9a9a9a' : '#c4c4c4';
    h.fillRect(0, i * size / 2 + 2, size, size / 2 - 4);
  }
  blotch(a, size, 14, 22, { dark: 0.09, light: 0.07 });
  grain(a, size, 12000, 0.05, 21);
  return { albedo, height };
}

function asphaltTexture() {
  const size = tile(512), { albedo, height, a, h } = surface(size);
  const random = rng(31);
  a.fillStyle = '#3b3d41';
  a.fillRect(0, 0, size, size);
  h.fillStyle = '#808080';
  h.fillRect(0, 0, size, size);
  // Aggregate: chippings of three grades, each sitting in the bitumen at its own
  // height, so a low sun picks out the surface.
  for (let i = 0; i < 26000; i++) {
    const x = random() * size, y = random() * size, r = 0.6 + random() * 2.1;
    const light = random();
    a.fillStyle = light < 0.35 ? 'rgba(122,124,128,.5)' : light < 0.7 ? 'rgba(22,24,26,.6)' : 'rgba(164,161,155,.32)';
    a.fillRect(x, y, r, r);
    h.fillStyle = light < 0.5 ? '#b4b4b4' : '#565656';
    h.fillRect(x, y, r, r);
  }
  // Patched repairs and the darker line where tyres have polished the grain.
  blotch(a, size, 18, 33, { dark: 0.14, light: 0.05, min: 0.08, max: 0.24 });
  grain(a, size, 16000, 0.05, 37, true);
  return { albedo, height, metres: 1 };
}

// ---------------------------------------------------------------- masonry

/// London stock brickwork: a 225 × 75 mm module, including 10 mm mortar.
/// Four bricks by twelve courses fill 900 mm without a fractional course at
/// the texture boundary. Nominal material dimensions, not a building survey.
function brickTexture({ base, variance, mortar, soot = 0.06, seed = 5, mix = null }) {
  const size = tile(1024), { albedo, height, a, h } = surface(size);
  const brickW = size / 4, brickH = size / 12, joint = size * .005 / .9;
  a.fillStyle = mortar;
  a.fillRect(0, 0, size, size);
  h.fillStyle = '#545454';
  h.fillRect(0, 0, size, size);
  for (let row = 0; row < 12; row++) {
    const y = row * brickH, offset = (row % 2) * brickW * .5;
    for (let col = -1; col < 4; col++) {
      const x = col * brickW + offset;
      // Both halves of a brick crossing the wrap share a colour and relief.
      const random = rng(seed + row * 977 + ((col + 4) % 4) * 131);
      const shade = 1 + (random() - .5) * variance;
      const tone = mix && random() < mix.chance ? mix.base : base;
      a.fillStyle = `rgb(${Math.round(tone[0] * shade)},${Math.round(tone[1] * shade)},${Math.round(tone[2] * shade)})`;
      a.fillRect(x + joint, y + joint, brickW - joint * 2, brickH - joint * 2);
      const face = 198 - Math.round(random() * 20);
      h.fillStyle = `rgb(${face},${face},${face})`;
      h.fillRect(x + joint, y + joint, brickW - joint * 2, brickH - joint * 2);
      a.fillStyle = 'rgba(30,26,22,.16)';
      a.fillRect(x + joint, y + brickH - joint - 1, brickW - joint * 2, 1);
      a.fillStyle = 'rgba(255,250,240,.08)';
      a.fillRect(x + joint, y + joint, brickW - joint * 2, 1);
    }
  }
  blotch(a, size, 34, seed + 3, { dark: .13, light: .09, min: .02, max: .09 });
  blotch(h, size, 26, seed + 4, { dark: .1, light: .08, min: .02, max: .08 });
  a.fillStyle = `rgba(38,34,30,${soot})`;
  a.fillRect(0, 0, size, size * .06);
  grain(a, size, 26000, .05, seed + 12);
  return { albedo, height, metres: .9 };
}

/// Rendered and painted stucco, the finish on the interwar blocks beside the
/// boulevard. Slight trowel ripple, hairline cracks, damp streaks under sills.
function renderTexture(base, seed = 7) {
  const size = tile(512), { albedo, height, a, h } = surface(size);
  const random = rng(seed);
  a.fillStyle = `rgb(${base[0]},${base[1]},${base[2]})`;
  a.fillRect(0, 0, size, size);
  h.fillStyle = '#808080';
  h.fillRect(0, 0, size, size);
  // Trowel work: overlapping soft passes, some lighter, some shadowed.
  blotch(a, size, 90, seed + 1, { dark: 0.09, light: 0.1, min: 0.01, max: 0.06 });
  blotch(h, size, 70, seed + 2, { dark: 0.14, light: 0.12, min: 0.01, max: 0.05 });
  // Damp streaks below the sills and the odd hairline crack.
  for (let i = 0; i < 9; i++) {
    const x = random() * size, width = size * (0.01 + random() * 0.03);
    const gradient = a.createLinearGradient(x, 0, x + width, 0);
    gradient.addColorStop(0, 'rgba(74,70,62,0)');
    gradient.addColorStop(0.5, `rgba(74,70,62,${0.05 + random() * 0.07})`);
    gradient.addColorStop(1, 'rgba(74,70,62,0)');
    a.fillStyle = gradient;
    a.fillRect(x, 0, width, size * (0.35 + random() * 0.5));
  }
  for (let i = 0; i < 16; i++) {
    a.strokeStyle = 'rgba(70,66,60,.16)';
    a.lineWidth = Math.max(0.6, size * 0.0022);
    a.beginPath();
    const x = random() * size, y = random() * size;
    a.moveTo(x, y);
    a.lineTo(x + (random() - 0.5) * size * 0.12, y + random() * size * 0.16);
    a.stroke();
  }
  grain(a, size, 16000, 0.045, seed + 5);
  grain(a, size, 9000, 0.04, seed + 6, true);
  return { albedo, height };
}

function concreteTexture(seed = 13) {
  return renderTexture([150, 150, 148], seed);
}

/// Portland stone: fine, pale, warm-grey, used for kerbs, copings and the
/// stadium's outer wall.
function stoneTexture() {
  const size = tile(512), { albedo, height, a, h } = surface(size);
  const random = rng(17);
  a.fillStyle = '#cfc9bb';
  a.fillRect(0, 0, size, size);
  h.fillStyle = '#808080';
  h.fillRect(0, 0, size, size);
  for (let i = 0; i < 26000; i++) {
    const x = random() * size, y = random() * size;
    a.fillStyle = random() < 0.5 ? 'rgba(255,255,248,.30)' : 'rgba(108,104,94,.22)';
    a.fillRect(x, y, 1 + random(), 1 + random());
  }
  // Bedding planes drift across the block in broad bands.
  blotch(a, size, 26, 19, { dark: 0.07, light: 0.08, min: 0.06, max: 0.26 });
  blotch(h, size, 20, 21, { dark: 0.09, light: 0.08, min: 0.05, max: 0.22 });
  grain(a, size, 14000, 0.035, 23);
  return { albedo, height };
}

// ---------------------------------------------------------------- glass, metal, timber

/// Opaque distant glazing represents a dark interior behind a dielectric pane.
/// Reflections come from the environment, not painted blue/white streaks that
/// stay frozen when the player turns or the sky switches to evening.
function glassTexture() {
  const size = tile(512), element = canvas(size), g = element.getContext('2d');
  const room = g.createLinearGradient(0, 0, 0, size);
  room.addColorStop(0, '#41454a');
  room.addColorStop(.55, '#303338');
  room.addColorStop(1, '#24272b');
  g.fillStyle = room;
  g.fillRect(0, 0, size, size);
  g.fillStyle = 'rgba(202,194,179,.20)';
  g.fillRect(0, size * .29, size, size * .17);
  for (let y = size * .3; y < size * .46; y += size * .009) {
    g.fillStyle = 'rgba(30,28,26,.17)';
    g.fillRect(0, y, size, 1);
  }
  const reveal = g.createLinearGradient(0, 0, 0, size * .09);
  reveal.addColorStop(0, 'rgba(12,17,22,.55)');
  reveal.addColorStop(1, 'rgba(12,17,22,0)');
  g.fillStyle = reveal;
  g.fillRect(0, 0, size, size * .09);
  const side = Math.max(1, size * .005);
  g.fillStyle = 'rgba(18,23,28,.32)';
  g.fillRect(0, 0, side, size);
  g.fillRect(size - side, 0, side, size);
  return { albedo: element };
}

function metalTexture(base, seed = 41) {
  const size = tile(512), { albedo, height, a, h } = surface(size);
  const random = rng(seed);
  a.fillStyle = base;
  a.fillRect(0, 0, size, size);
  h.fillStyle = '#808080';
  h.fillRect(0, 0, size, size);
  // Brushed grain, near-vertical.
  for (let i = 0; i < 7000; i++) {
    const x = random() * size, y = random() * size, len = size * (0.02 + random() * 0.14);
    a.fillStyle = random() < 0.5 ? 'rgba(255,255,255,.06)' : 'rgba(0,0,0,.09)';
    a.fillRect(x, y, 0.8, len);
    h.fillStyle = random() < 0.5 ? '#8a8a8a' : '#767676';
    h.fillRect(x, y, 0.8, len);
  }
  // A faint broad drift so a long panel is not one flat tone.
  blotch(a, size, 12, seed + 2, { dark: 0.05, light: 0.05, min: 0.1, max: 0.3 });
  return { albedo, height };
}

/// Satin grey-metal rainscreen cassettes: one panel per tile, lightly brushed,
/// with a shadowed joint and a lit arris. Felda House's March 2019 Street View
/// shows this cladding in place of brick on the tower and the chamfered corner.
function panelTexture() {
  const size = tile(1024), { albedo, height, a, h } = surface(size);
  const random = rng(59), joint = Math.max(3, Math.round(size * 0.012));
  a.fillStyle = '#928d87';
  a.fillRect(0, 0, size, size);
  h.fillStyle = '#c4c4c4';
  h.fillRect(0, 0, size, size);
  for (let i = 0; i < 9000; i++) {
    const x = random() * size, y = random() * size, len = size * (0.02 + random() * 0.1);
    a.fillStyle = random() < 0.5 ? 'rgba(255,252,246,.05)' : 'rgba(34,32,30,.055)';
    a.fillRect(x, y, 0.8, len);
  }
  blotch(a, size, 12, 61, { dark: 0.05, light: 0.06, min: 0.12, max: 0.38 });
  grain(a, size, 12000, 0.035, 63);
  a.fillStyle = 'rgba(42,40,38,.92)';
  a.fillRect(0, 0, size, joint);
  a.fillRect(0, 0, joint, size);
  a.fillStyle = 'rgba(255,250,242,.22)';
  a.fillRect(joint, joint, size - joint, 2);
  a.fillRect(joint, joint, 2, size - joint);
  h.fillStyle = '#2a2a2a';
  h.fillRect(0, 0, size, joint);
  h.fillRect(0, 0, joint, size);
  h.fillStyle = '#f2f2f2';
  h.fillRect(joint, joint, size - joint, 3);
  h.fillRect(joint, joint, 3, size - joint);
  return { albedo, height };
}

/// Oiled oak: the bench slats and the entrance doors of every residence.
function timberTexture() {
  const size = tile(512), { albedo, height, a, h } = surface(size);
  const random = rng(47);
  a.fillStyle = '#7a5334';
  a.fillRect(0, 0, size, size);
  h.fillStyle = '#808080';
  h.fillRect(0, 0, size, size);
  for (let i = 0; i < 190; i++) {
    const y = random() * size;
    const dark = random() < 0.55;
    a.strokeStyle = dark ? `rgba(52,33,18,${0.1 + random() * 0.22})` : `rgba(196,150,102,${0.08 + random() * 0.16})`;
    a.lineWidth = 0.6 + random() * size * 0.004;
    a.beginPath();
    a.moveTo(0, y);
    for (let x = 0; x <= size; x += size / 32) a.lineTo(x, y + Math.sin((x + i) * 0.05) * size * 0.006);
    a.stroke();
  }
  // A single knot: the one feature that tells the eye this is wood.
  const kx = size * (0.25 + random() * 0.5), ky = size * (0.2 + random() * 0.6);
  for (let i = 6; i > 0; i--) {
    a.strokeStyle = `rgba(58,36,18,${0.10 + i * 0.03})`;
    a.lineWidth = 1;
    a.beginPath();
    a.ellipse(kx, ky, i * size * 0.008, i * size * 0.004, 0, 0, 6.28);
    a.stroke();
  }
  return { albedo, height };
}

// 500 mm honed aggregate, four tiles per repeat. Limestone chips sit flush
// with the binder; the joint, not every chip, breaks the reflected highlight.
function honedStoneTexture() {
  const size = tile(1024), {albedo,height,a,h} = surface(size);
  const random = rng(768), step = size / 4, seam = size * .0017;
  a.fillStyle = '#afa99f'; a.fillRect(0,0,size,size);
  h.fillStyle = '#696969'; h.fillRect(0,0,size,size);
  for (let i=0;i<4;i++) for (let j=0;j<4;j++) {
    const value = 220 + Math.floor(12 * random());
    a.fillStyle = `rgb(${value+3},${value+1},${value-3})`;
    h.fillStyle = '#bcbcbc';
    for (const ctx of [a,h]) ctx.fillRect(i*step+seam/2,j*step+seam/2,step-seam,step-seam);
  }
  blotch(a,size,88,54,{dark:.044,light:.061,min:.023,max:.135});
  const chips = ['#8375696c','#fffcf8c0','#b9ac9688','#544b4755','#fbfaf0c0'];
  for (let i=0;i<19000*RES;i++) {
    const x=random()*size, y=random()*size, r=(.45+random()**3*3)*RES;
    a.fillStyle=chips[i%chips.length];
    if (r<1.3) a.fillRect(x,y,r,1.3*r);
    else {
      a.beginPath(); a.moveTo(x-r,y-r*.46); a.lineTo(x+r*.75,y-r);
      a.lineTo(x+r,y+.36*r); a.lineTo(x,y+r); a.closePath(); a.fill();
    }
  }
  grain(a,size,16000,.055,913,true);
  return {albedo,height,metres:2};
}

// One small linear, mipmapped swatch shared by all rooms. Red is a fine
// stipple, green a woven warp/weft and blue a beaded exterior pane.
function interiorGrain() {
  const size=256, element=canvas(size), g=element.getContext('2d');
  const pixels=g.createImageData(size,size), data=pixels.data, random=rng(317);
  for (let y=0;y<size;y++) for (let x=0;x<size;x++) {
    const k=4*(y*size+x);
    data[k]=random()*255;
    const over=((x>>2)^(y>>2))&1;
    const strand=(over?x:y)&3;
    data[k+1]=[62,168,192,87][strand]+(random()-.5)*68;
    data[k+3]=255;
  }
  // Wrap small lenses across the tile. The bright lower crescent catches sky.
  for (let i=0;i<340;i++) {
    const x=Math.floor(random()*size), y=Math.floor(random()*size);
    const r=.55+random()**4*1.95, elongation=1+random()**5*2.7;
    for(let b=-Math.ceil(r*elongation);b<=r;b++) for(let a=-3;a<=3;a++) {
      const dy=b<0?b/elongation:b;
      const q=(a*a+dy*dy)/(r*r);
      if(q>1)continue;
      const k=4*(((y+b+size)%size)*size+(x+a+size)%size)+2;
      data[k]=Math.max(data[k],(1-q)*86+Math.max(0,dy/r)*177);
    }
  }
  g.putImageData(pixels,0,0);
  const map=texture(element,1,false);
  map.anisotropy=Math.min(4,MAX_ANISO);
  return map;
}

/// Pale timber-effect room flooring: narrow boards, fine grain and recessed seams.
function woodFloorTexture() {
  const size = tile(1024), { albedo, height, a, h } = surface(size);
  const random = rng(83), board = size / 5;
  const seam = Math.max(1, size * .0016);
  a.fillStyle = '#a89375';
  a.fillRect(0, 0, size, size);
  h.fillStyle = '#6f6f6f';
  h.fillRect(0, 0, size, size);
  for (let col = 0; col < 5; col++) {
    const shade = Math.round(176 + random() * 26);
    a.fillStyle = `rgb(${shade},${Math.round(shade * 0.91)},${Math.round(shade * 0.78)})`;
    a.fillRect(col * board + seam, 0, board - seam, size);
    h.fillStyle = '#b8b8b8';
    h.fillRect(col * board + seam, 0, board - seam, size);
    // Fibres follow the length of the board. Let growth lines bend around
    // an eye in the grain, returning to the same x at the repeat boundary.
    const eye = board * (.24 + random() * .52), centre = .25 + random() * .5;
    for (let i = 0; i < 145; i++) {
      const u = random(), x = col * board + board * u, drift = 4*u*(1-u);
      const shade = random() < .48;
      a.strokeStyle = shade ? 'rgba(83,48,20,.14)' : 'rgba(255,248,213,.19)';
      a.lineWidth = (.55 + random() ** 3 * 3.2) * RES;
      h.strokeStyle = shade ? '#65656533' : '#dadada44'; h.lineWidth = a.lineWidth;
      a.beginPath(); h.beginPath();
      for(let j=0;j<=32;j++) {
        const t=j/32, dx=u*board-eye, dy=(t-centre)*9;
        const lens=dx*.68*Math.exp(-dy*dy-48*(dx/board)**2);
        const ripple=board*(.026*Math.sin(t*6.283+col)+.009*Math.sin(t*18.85+u*5));
        const px=x+drift*(lens+ripple);
        a.lineTo(px,t*size);
        if(i%4===0) h.lineTo(px,t*size);
      }
      a.stroke(); if(i%4===0) h.stroke();
    }
    const joint = size * (.13 + ((col * .37) % .75));
    a.fillStyle = 'rgba(80,64,48,.42)';
    a.fillRect(col*board+seam,joint,board-seam*2,seam);
    h.fillStyle = '#575757';
    h.fillRect(col*board+seam,joint,board-seam*2,seam);
    a.fillStyle = 'rgba(83,67,52,.30)';
    a.fillRect(col * board, 0, seam, size);
    h.fillStyle = '#4f4f4f';
    h.fillRect(col * board, 0, seam, size);
    // A soft occluded band on each side of the seam.
    const edge = a.createLinearGradient(col * board, 0, col * board + seam * 8, 0);
    edge.addColorStop(0, 'rgba(40,32,24,.20)');
    edge.addColorStop(1, 'rgba(40,32,24,0)');
    a.fillStyle = edge;
    a.fillRect(col * board, 0, seam * 8, size);
  }
  blotch(a, size, 22, 85, { dark: 0.06, light: 0.07, min: 0.05, max: 0.2 });
  return { albedo, height };
}

/// Dense low-pile carpet with a quiet speckled fibre, matching the room tours.
function carpetTexture() {
  const size = tile(512), { albedo, height, a, h } = surface(size);
  const random = rng(89);
  a.fillStyle = '#85847f';
  a.fillRect(0, 0, size, size);
  h.fillStyle = '#808080';
  h.fillRect(0, 0, size, size);
  for (let i = 0; i < 42000; i++) {
    const x = random() * size, y = random() * size;
    const tone = random();
    a.fillStyle = tone < 0.5 ? 'rgba(42,43,42,.16)' : 'rgba(245,244,238,.18)';
    a.fillRect(x, y, 1, 1 + random() * 3);
    h.fillStyle = tone < 0.5 ? '#686868' : '#999999';
    h.fillRect(x, y, 1, 1 + random() * 3);
  }
  blotch(a, size, 18, 91, { dark: 0.06, light: 0.06, min: 0.08, max: 0.3 });
  return { albedo, height };
}

/// Neutral ceramic wall/floor tile with visible grout, kept subtle at room scale.
function bathroomTileTexture() {
  const size = tile(512), { albedo, height, a, h } = surface(size);
  const grout = Math.max(2, size * 0.006);
  a.fillStyle = '#b7b4ad';
  a.fillRect(0, 0, size, size);
  h.fillStyle = '#585858';
  h.fillRect(0, 0, size, size);
  const tileSize = size / 4;
  for (let row = 0; row < 4; row++) for (let col = 0; col < 4; col++) {
    const tone = 236 + ((row * 7 + col * 11) % 10);
    const x = col * tileSize + grout, y = row * tileSize + grout;
    a.fillStyle = `rgb(${tone},${tone - 1},${tone - 5})`;
    a.fillRect(x, y, tileSize - grout * 2, tileSize - grout * 2);
    h.fillStyle = '#b9b9b9';
    h.fillRect(x, y, tileSize - grout * 2, tileSize - grout * 2);
    // Glazed edge: a bright arris and a shadow in the grout beside it.
    a.strokeStyle = 'rgba(255,255,255,.28)';
    a.lineWidth = Math.max(1, grout * 0.5);
    a.beginPath();
    a.moveTo(x + 1, y + tileSize - grout * 2);
    a.lineTo(x + 1, y + 1);
    a.lineTo(x + tileSize - grout * 2, y + 1);
    a.stroke();
  }
  const random = rng(93);
  for (let i = 0; i < 10; i++) {
    const x = random() * size, y = random() * size;
    const gradient = a.createRadialGradient(x, y, 0, x, y, size * 0.06);
    gradient.addColorStop(0, 'rgba(160,168,164,.10)');
    gradient.addColorStop(1, 'rgba(160,168,164,0)');
    a.fillStyle = gradient;
    a.fillRect(x - size * 0.06, y - size * 0.06, size * 0.12, size * 0.12);
  }
  return { albedo, height };
}

/// The black-and-white checked duvet visible in the Felda House Bronze Studio scan.
function checkedBeddingTexture() {
  const size = tile(512), { albedo, height, a, h } = surface(size);
  const cell = size / 8;
  for (let row = 0; row < 8; row++) for (let col = 0; col < 8; col++) {
    const light = (row + col) % 2 === 0;
    a.fillStyle = light ? '#e8e7e1' : '#292b2d';
    a.fillRect(col * cell, row * cell, cell, cell);
    // A check is printed into the cloth, not a series of raised blocks.
    h.fillStyle = '#808080';
    h.fillRect(col * cell, row * cell, cell, cell);
  }
  // The weave, and the soft creases where the duvet has been folded back.
  grain(a, size, 14000, 0.035, 97, true);
  blotch(a, size, 14, 99, { dark: 0.09, light: 0.05, min: 0.08, max: 0.26 });
  return { albedo, height };
}

function blueFabricTexture() {
  const size = tile(512), { albedo, height, a, h } = surface(size);
  a.fillStyle = '#426d91';
  a.fillRect(0, 0, size, size);
  h.fillStyle = '#808080';
  h.fillRect(0, 0, size, size);
  // A woven hopsack: fine vertical and horizontal threads over the base tone.
  const random = rng(101);
  for (let i = 0; i < 2600; i++) {
    const y = random() * size;
    a.fillStyle = random() < 0.5 ? 'rgba(255,255,255,.045)' : 'rgba(10,26,40,.06)';
    a.fillRect(0, y, size, 1);
  }
  for (let i = 0; i < 2600; i++) {
    const x = random() * size;
    a.fillStyle = random() < 0.5 ? 'rgba(255,255,255,.04)' : 'rgba(10,26,40,.05)';
    a.fillRect(x, 0, 1, size);
  }
  grain(a, size, 18000, 0.045, 101);
  grain(a, size, 9000, 0.055, 103, true);
  blotch(a, size, 10, 105, { dark: 0.06, light: 0.05 });
  return { albedo, height };
}

/// Foliage for the tree canopies and the planting beds: a dark leaf mass with a
/// lighter fleck, tiled at a couple of metres.
function leafTexture() {
  const size = tile(512), { albedo, height, a, h } = surface(size);
  const random = rng(53);
  a.fillStyle = '#2d4520';
  a.fillRect(0, 0, size, size);
  h.fillStyle = '#606060';
  h.fillRect(0, 0, size, size);
  for (let i = 0; i < 9000; i++) {
    const x = random() * size, y = random() * size, r = 2 + random() * 10;
    a.fillStyle = `rgba(${70 + random() * 70},${96 + random() * 66},${44 + random() * 40},${0.3 + random() * 0.5})`;
    a.beginPath();
    a.ellipse(x, y, r, r * 0.62, random() * 3.14, 0, 6.28);
    a.fill();
    h.fillStyle = random() < 0.5 ? '#c0c0c0' : '#404040';
    h.fillRect(x, y, r, r);
  }
  return { albedo, height };
}

/// Broad damp patches for the promenade, laid over the paving as a translucent
/// layer. A 3.6 m tile repeated four hundred times down the boulevard reads as
/// wallpaper however good the tile is; this puts a 64 m drift of wet and dry
/// stone over the whole of it for one draw call. The dampness is carried in the
/// alpha channel so the result does not depend on any colour conversion.
function dampTexture() {
  const size = tile(512);
  const element = canvas(size);
  const g = element.getContext('2d');
  const noise = fbm(64, 307, 4);
  const image = g.createImageData(size, size);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const n = noise(x / size * 64, y / size * 64);
      // Dry stone most of the way, a few darker patches where water sits: the
      // threshold keeps half the promenade reading as dry.
      const alpha = Math.min(42, Math.max(0, (n - 0.5) * 180));
      const i = (y * size + x) * 4;
      image.data[i] = image.data[i + 1] = image.data[i + 2] = 20;
      image.data[i + 3] = alpha;
    }
  }
  g.putImageData(image, 0, 0);
  return element;
}

/// A soft radial white glow: the pool under a street lamp, the halo around an
/// illuminated sign, the bloom off a lit window at night. Clamped rather than
/// repeated, so its edge never bleeds into the next quad.
function glowTexture() {
  const size = tile(256);
  const element = canvas(size);
  const g = element.getContext('2d');
  const gradient = g.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  gradient.addColorStop(0, 'rgba(255,255,255,1)');
  gradient.addColorStop(0.22, 'rgba(255,255,255,.62)');
  gradient.addColorStop(0.55, 'rgba(255,255,255,.18)');
  gradient.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gradient;
  g.fillRect(0, 0, size, size);
  const map = new THREE.CanvasTexture(element);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = map.wrapT = THREE.ClampToEdgeWrapping;
  return map;
}

/// A soft radial alpha card: the contact shadow under every piece of furniture,
/// and the fallback for a canopy seen from far away.
function blotTexture(inner = 0.62, outer = 1) {
  const size = 128, element = canvas(size);
  const g = element.getContext('2d');
  const gradient = g.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  gradient.addColorStop(0, `rgba(0,0,0,${inner})`);
  gradient.addColorStop(0.55, `rgba(0,0,0,${inner * 0.55})`);
  gradient.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = gradient;
  g.fillRect(0, 0, size, size);
  return element;
}

/// Scale the gradient with each cloud, not just its outline. Otherwise a
/// flattened ellipse cuts off a still-opaque circular gradient at a hard rim.
/// Copies across longitude keep a cloud bank continuous at the panorama seam.
function skyCloud(g, x, y, radius, flatten, stops, width) {
  for (const offset of [-width, 0, width]) {
    if (x + offset + radius < 0 || x + offset - radius > width) continue;
    g.save();
    g.translate(x + offset, y);
    g.scale(1, flatten);
    const gradient = g.createRadialGradient(0, 0, 0, 0, 0, radius);
    for (const [at, color] of stops) gradient.addColorStop(at, color);
    g.fillStyle = gradient;
    g.fillRect(-radius, -radius, radius * 2, radius * 2);
    g.restore();
  }
}

/// An equirectangular London sky: high blue, a bank of cumulus on the horizon,
/// and a warm sun disc placed where the directional light sits.
function skyTexture(sunAzimuth, sunElevation, includeSun = true) {
  const width = tile(2048), height = Math.round(width / 2), element = canvas(width, height);
  const g = element.getContext('2d');
  const sky = g.createLinearGradient(0, 0, 0, height);
  sky.addColorStop(0, '#1c5c9c');
  sky.addColorStop(0.28, '#4a90ca');
  sky.addColorStop(0.43, '#8cbcdc');
  sky.addColorStop(0.5, '#cfdde3');
  sky.addColorStop(0.56, '#b9c3c4');
  sky.addColorStop(1, '#6f7472');
  g.fillStyle = sky;
  g.fillRect(0, 0, width, height);

  // Cirrus first: long, thin, high streaks that give the sky a direction.
  const random = rng(71);
  g.lineCap = 'round';
  for (let i = 0; i < 60; i++) {
    const y = height * (0.08 + random() * 0.3);
    const x = random() * width;
    const len = width * (0.04 + random() * 0.14);
    g.strokeStyle = `rgba(255,255,255,${0.05 + random() * 0.09})`;
    g.lineWidth = height * (0.002 + random() * 0.008);
    g.beginPath();
    g.moveTo(x, y);
    g.bezierCurveTo(x + len * 0.3, y - height * 0.02, x + len * 0.7, y + height * 0.015, x + len, y);
    g.stroke();
  }

  // Cloud deck: many soft ellipses in horizontal runs, denser toward the
  // horizon, where a London sky usually carries its weather.
  for (let i = 0; i < 420; i++) {
    const y = height * (0.2 + Math.pow(random(), 0.6) * 0.31);
    const x = random() * width;
    const r = width * (0.012 + random() * 0.07);
    const flatten = 0.28 + random() * 0.3;
    const shade = 0.5 + random() * 0.5;
    skyCloud(g, x, y, r, flatten, [
      [0, `rgba(255,255,255,${(.30 * shade).toFixed(3)})`],
      [.55, `rgba(238,242,246,${(.20 * shade).toFixed(3)})`],
      [1, 'rgba(226,232,238,0)']
    ], width);
  }
  // Underlit cloud bases.
  for (let i = 0; i < 110; i++) {
    const x = random() * width, y = height * (0.34 + random() * 0.16), r = width * (0.02 + random() * 0.08);
    skyCloud(g, x, y, r, .26, [
      [0, 'rgba(150,158,166,.20)'], [1, 'rgba(150,158,166,0)']
    ], width);
  }

  // Haze: the horizon band that makes a city sit in its air rather than on a
  // backdrop, and the thing a fog colour has to agree with.
  const haze = g.createLinearGradient(0, height * 0.43, 0, height * 0.56);
  haze.addColorStop(0, 'rgba(214,224,230,0)');
  haze.addColorStop(0.62, 'rgba(214,224,230,.42)');
  haze.addColorStop(1, 'rgba(190,200,206,.12)');
  g.fillStyle = haze;
  g.fillRect(0, height * 0.43, width, height * 0.14);

  if (includeSun) {
    // Inverse of r185's equirectUv(direction). The old azimuth fraction put the
    // painted sun somewhere other than the actual light and its reflections.
    const sunX = ((.75 - sunAzimuth / (Math.PI * 2)) % 1 + 1) % 1 * width;
    const sunY = (.5 - sunElevation / Math.PI) * height;
    const glowRadius = width * .012;
    const glow = g.createRadialGradient(sunX, sunY, 0, sunX, sunY, glowRadius);
    glow.addColorStop(0, 'rgba(255,248,226,.28)');
    glow.addColorStop(.2, 'rgba(255,244,222,.08)');
    glow.addColorStop(1, 'rgba(255,238,206,0)');
    g.fillStyle = glow;
    g.fillRect(0, 0, width, height);
    // Approximately 0.53 degrees across. Longitude stretches toward the poles,
    // so compensate horizontally to keep the rendered disc circular.
    const radius = .00465;
    g.fillStyle = '#fffdf4';
    g.beginPath();
    g.ellipse(sunX, sunY, Math.max(.6, width * radius / (Math.PI * 2 * Math.cos(sunElevation))),
      Math.max(.6, height * radius / Math.PI), 0, 0, Math.PI * 2);
    g.fill();
  }

  const map = texture(element, 1);
  map.mapping = THREE.EquirectangularReflectionMapping;
  map.wrapT = THREE.ClampToEdgeWrapping;
  return map;
}

/// An equirectangular night sky over Wembley. No true black: the sodium glow of
/// the surrounding city lifts the horizon into a warm brown haze, the cloud deck
/// is lit from beneath by it, and the zenith stays a deep blue with a scatter of
/// stars between the weather.
function nightSkyTexture(moonAzimuth, moonElevation, includeMoon = true, snow = false) {
  const width = tile(2048), height = Math.round(width / 2), element = canvas(width, height);
  const g = element.getContext('2d');
  const sky = g.createLinearGradient(0, 0, 0, height);
  sky.addColorStop(0, snow ? '#030914' : '#04070f');
  sky.addColorStop(0.3, snow ? '#07162a' : '#08111f');
  sky.addColorStop(0.42, snow ? '#102642' : '#111f33');
  sky.addColorStop(0.48, snow ? '#263a50' : '#26303f');
  sky.addColorStop(0.505, snow ? '#303846' : '#4a3a2c');
  sky.addColorStop(0.56, '#1d1b1b');
  sky.addColorStop(1, '#0a0a0c');
  g.fillStyle = sky;
  g.fillRect(0, 0, width, height);

  const random = rng(409);
  // Stars, thinning out toward the haze of the horizon.
  for (let i = 0; i < (snow ? 720 : 500); i++) {
    const y = height * Math.pow(random(), 1.4) * 0.4;
    const x = random() * width;
    const brightness = (0.12 + random() * (snow ? .66 : .5)) * (1 - y / (height * 0.42));
    g.fillStyle = `rgba(226,236,255,${brightness.toFixed(3)})`;
    g.fillRect(x, y, random() < 0.15 ? 2 : 1, random() < 0.15 ? 2 : 1);
  }

  // The cloud deck, orange-lit underneath by the streets and the stadium.
  for (let i = 0; i < 240; i++) {
    const x = random() * width;
    const y = height * (0.24 + Math.pow(random(), 0.7) * 0.26);
    const r = width * (0.015 + random() * 0.075);
    const warm = .4 + (y / height - .24) * 2.2;
    skyCloud(g, x, y, r, .24 + random() * .22, [
      [0, `rgba(96,84,72,${(.10 + warm * .12).toFixed(3)})`],
      [.6, `rgba(66,60,56,${(.08 + warm * .06).toFixed(3)})`],
      [1, 'rgba(40,44,52,0)']
    ], width);
  }

  // The glow of the city along the horizon.
  const haze = g.createLinearGradient(0, height * 0.44, 0, height * 0.53);
  haze.addColorStop(0, 'rgba(120,84,48,0)');
  haze.addColorStop(0.7, snow ? 'rgba(102,128,160,.20)' : 'rgba(150,98,52,.30)');
  haze.addColorStop(1, snow ? 'rgba(68,88,116,.10)' : 'rgba(84,62,44,.12)');
  g.fillStyle = haze;
  g.fillRect(0, height * 0.44, width, height * 0.09);

  if (includeMoon) {
    // Match the moonlight direction with a roughly half-degree moon, rather
    // than the oversized disc and broad halo of the earlier sky card.
    const moonX = ((.75 - moonAzimuth / (Math.PI * 2)) % 1 + 1) % 1 * width;
    const moonY = (.5 - moonElevation / Math.PI) * height;
    const halo = g.createRadialGradient(moonX, moonY, 0, moonX, moonY, width * .035);
    halo.addColorStop(0, 'rgba(226,236,255,.38)');
    halo.addColorStop(.18, 'rgba(200,216,244,.10)');
    halo.addColorStop(1, 'rgba(180,200,235,0)');
    g.fillStyle = halo;
    g.fillRect(0, 0, width, height);
    const radius = .0045;
    g.fillStyle = '#f0f5ff';
    g.beginPath();
    g.ellipse(moonX, moonY, Math.max(.6, width * radius / (Math.PI * 2 * Math.cos(moonElevation))),
      Math.max(.6, height * radius / Math.PI), 0, 0, Math.PI * 2);
    g.fill();
  }

  const map = texture(element, 1);
  map.mapping = THREE.EquirectangularReflectionMapping;
  map.wrapT = THREE.ClampToEdgeWrapping;
  return map;
}

// ---------------------------------------------------------------- library

/// Builds the material set once for a scene. Every caller shares these
/// instances, so the hundreds of boxes in the world sort into a couple of dozen
/// draw calls, and a restart disposes them exactly once through the scene graph.
export function createSurfaces(renderer) {
  const anisotropy = Math.min(16, renderer.isWebGPURenderer ?
    renderer.getMaxAnisotropy() : renderer.capabilities.getMaxAnisotropy());
  configurePhotoAnisotropy(anisotropy);
  MAX_ANISO = Math.max(4, anisotropy);
  setCanvasAnisotropy(anisotropy);
  // A phone pays for every texel twice: once in memory and once per sample. The
  // pattern survives half resolution at arm's length, so a touch device draws
  // every tile at half size — a quarter of the pixels to move, a quarter of the
  // memory, and the same paving underfoot.
  const lite = window.matchMedia?.('(any-pointer: coarse)').matches ?? false;
  RES = lite ? 0.5 : 1;
  const materials = {};
  const textures = [];

  function pair(surfaceData, { repeat = 1, normal = 2.2, rough = true, anisotropyScale = 1 } = {}) {
    // A structural tile carries its authored physical size; only pane/fabric
    // artwork uses the caller's UV repeat. All maps keep the same transform.
    const map = texture(surfaceData.albedo, surfaceData.metres ? 1 / surfaceData.metres : repeat);
    map.anisotropy = Math.max(1, Math.round(anisotropy * anisotropyScale));
    textures.push(map);
    let normalMapTex = null, roughnessMap = null;
    if (surfaceData.height) {
      // Data stays linear; trilinear filtering keeps distant relief from crawling.
      normalMapTex = normalMap(reduced(surfaceData.height, tile(512)), normal);
      normalMapTex.repeat.copy(map.repeat);
      normalMapTex.anisotropy = map.anisotropy;
      textures.push(normalMapTex);
    }
    if (rough && surfaceData.height) {
      roughnessMap = roughnessFrom(surfaceData.height, surfaceData.albedo);
      roughnessMap.repeat.copy(map.repeat);
      roughnessMap.anisotropy = map.anisotropy;
      textures.push(roughnessMap);
    }
    return { map, normalMap: normalMapTex, roughnessMap, aoMap: roughnessMap, aoMapIntensity: .65 };
  }

  function register(key, definition) {
    materials[key] = new THREE.MeshStandardMaterial({ dithering: true, ...definition });
    return materials[key];
  }

  // A scanned finish replaces the canvas when the download loaded. The scan
  // keeps its own colour; vertex tints in the metric batch are pulled toward
  // white so they grade the photograph instead of burying it.
  function scanned(key, fallback, options, definition) {
    const photo = photoFinish(key);
    const material = register(key, {
      ...(photo ? photo.maps : pair(fallback(), options)),
      ...definition,
      ...(photo ? { normalScale: new THREE.Vector2(1, 1), roughness: definition.roughness ?? 0.9 } : {})
    });
    if (photo) attachRelief(material, photo);
    return material;
  }

  // Structural batches carry metre UVs. Tiles declare their physical extent,
  // so a 40 m wall has the same brick courses as a 4 m wall, and a long road
  // no longer stretches a handful of aggregate samples over its whole length.
  let flags;
  const pavingData = () => flags ??= pavingTexture();
  // Six 600 mm flags across, four 900 mm flags down, unless a 1.8 m scan loaded.
  // The main floor assigns its plane-wide repeat in way.js.
  scanned('paving', pavingData, { normal: 2.6 }, {
    color: 0xe4e7ea, roughness: .9, metalness: 0, envMapIntensity: .62
  });
  scanned('paving-floor', pavingData, { normal: 2.8 }, {
    color: 0xe4e7ea, roughness: .9, metalness: 0, envMapIntensity: .62
  });
  const ketleySize = promenadeTextureSize(lite, readPreference('quality'), renderer.capabilities?.maxTextureSize ?? 0);
  register('ketley-paving', {
    ...pair(ketleyPavingTexture(ketleySize), { normal: 2.8, anisotropyScale: 1 }),
    color: 0xffffff, roughness: 0.78, metalness: 0.04, envMapIntensity: 0.75
  });

  const banding = pair(bandingTexture(), { repeat: 2, normal: 1.6 });
  register('banding', { ...banding, roughness: 0.82, metalness: 0.02, envMapIntensity: 0.45 });

  scanned('asphalt', asphaltTexture, { repeat: 6, normal: 1.4 }, {
    color: 0xffffff, roughness: 0.94, metalness: 0.0, envMapIntensity: 0.45
  });

  scanned('granite', pavingData, { repeat: 3, normal: 2.0 }, {
    color: 0xd5d6d2, roughness: 0.72, metalness: 0.03, envMapIntensity: 0.62
  });

  const brickRed = () => brickTexture({ base: [126, 74, 58], variance: 0.34, mortar: '#a9a49a', seed: 5 });
  scanned('brick-red', brickRed, { repeat: 1, normal: 3.0 }, {
    color: 0xffffff, roughness: 0.9, metalness: 0.0, envMapIntensity: 0.4
  });
  const brickBuff = () => brickTexture({ base: [178, 150, 110], variance: 0.26, mortar: '#bdb6a8', seed: 8 });
  scanned('brick-buff', brickBuff, { repeat: 1, normal: 2.8 }, {
    color: 0xffffff, roughness: 0.9, metalness: 0.0, envMapIntensity: 0.4
  });
  const brickGrey = () => brickTexture({ base: [136, 130, 122], variance: 0.2, mortar: '#a7a29a', seed: 14 });
  scanned('brick-grey', brickGrey, { repeat: 1, normal: 2.6 }, {
    color: 0xffffff, roughness: 0.9, metalness: 0.0, envMapIntensity: 0.4
  });


  // Felda House's grey rainscreen panels, one cassette every 1.39 m.
  scanned('panel-grey', () => panelTexture(), { repeat: 0.72, normal: 1.3 }, {
    color: 0xffffff, roughness: 0.62, metalness: 0.08, envMapIntensity: 0.7
  });

  scanned('render', () => renderTexture([204, 195, 178], 7), { repeat: 1, normal: 1.1 }, {
    color: 0xffffff, roughness: 0.88, metalness: 0.0, envMapIntensity: 0.42
  });
  scanned('render-ivory', () => renderTexture([226, 223, 214], 9), { repeat: 1, normal: 0.9 }, {
    color: 0xf6f3ec, roughness: 0.78, metalness: 0.0, envMapIntensity: 0.5
  });

  scanned('concrete', () => concreteTexture(13), { repeat: 1, normal: 1.2 }, {
    color: 0xffffff, roughness: 0.86, metalness: 0.0, envMapIntensity: 0.42
  });
  scanned('stone', () => stoneTexture(), { repeat: 1, normal: 1.5 }, {
    color: 0xffffff, roughness: 0.78, metalness: 0.02, envMapIntensity: 0.5
  });

  const steel = pair(metalTexture('#4c525a', 41), { repeat: 1, normal: 0.6, anisotropyScale: 0.5 });
  register('metal', { ...steel, roughness: 0.42, metalness: 0.85, envMapIntensity: 1.1 });

  const darkSteel = pair(metalTexture('#23272c', 43), { repeat: 1, normal: 0.6, anisotropyScale: 0.5 });
  register('metal-dark', { ...darkSteel, roughness: 0.36, metalness: 0.9, envMapIntensity: 1.25 });

  const brushed = pair(metalTexture('#9aa1a8', 45), { repeat: 1, normal: 0.5, anisotropyScale: 0.5 });
  register('metal-bright', { ...brushed, roughness: 0.28, metalness: 1.0, envMapIntensity: 1.4 });

  // Compiled windows have a UV rectangle per opening. Do not feed this atlas
  // to generic shopfronts or the LED strips sharing the old window slots.
  const rooms = createRoomMaps(lite, anisotropy);
  textures.push(rooms.day, rooms.night);
  const pane = { map: rooms.day, vertexColors: true, roughness: .12, metalness: 0 };
  register('room-glass', { ...pane, name: 'room-glass' });
  for (const [name, emissive] of [['room-window-warm', 0xffe6c6], ['room-window-cool', 0xc6deff]]) {
    register(name, { ...pane, name, emissive, emissiveMap: rooms.night,
      emissiveIntensity: 0, visible: false, polygonOffset: true, polygonOffsetUnits: -1 });
  }

  const glass = pair(glassTexture(), { repeat: 1, normal: 0, rough: false });
  register('glass', {
    ...glass, roughness: .085, metalness: 0, envMapIntensity: 1.7, color: 0xffffff
  });

  // Keep the shopfront's transform independent while sharing its source canvas.
  // Glass is a dielectric, not chrome: view-dependent reflection stays subtle.
  const interior = new THREE.CanvasTexture(glass.map.image);
  interior.wrapS = interior.wrapT = THREE.RepeatWrapping;
  interior.colorSpace = THREE.SRGBColorSpace;
  interior.anisotropy = glass.map.anisotropy;
  textures.push(interior);
  register('glass-dark', {
    map: interior, roughness: .14, metalness: 0, envMapIntensity: .85, color: 0x73787c
  });

  const oak = pair(timberTexture(), { repeat: 1, normal: 1.0 });
  register('timber', { ...oak, roughness: 0.62, metalness: 0.02, envMapIntensity: 0.45 });

  // Only allocate the indoor finish when entering a tiled space. The same
  // canvas-backed maps are reused by the shell builders and Jubilee Place.
  Object.defineProperty(materials, 'honed-stone', { configurable: true, get() {
    const stone = new THREE.MeshStandardMaterial({ ...pair(honedStoneTexture(), { normal: 1.15 }),
      color: 0xffffff, roughness: .44, metalness: 0, envMapIntensity: .82, dithering: true });
    Object.defineProperty(materials, 'honed-stone', { value: stone, enumerable: true });
    return stone;
  }});
  const woodFloor = pair(woodFloorTexture(), { repeat: 1, normal: 1.2 });
  register('wood-floor', { ...woodFloor, color: 0xffffff, roughness: 0.68, metalness: 0.0, envMapIntensity: 0.35 });

  const carpet = pair(carpetTexture(), { repeat: 2, normal: 0.9 });
  register('carpet', { ...carpet, color: 0xffffff, roughness: 0.98, metalness: 0.0, envMapIntensity: 0.25 });

  const bathroomTile = pair(bathroomTileTexture(), { repeat: 1, normal: 1.2 });
  register('bathroom-tile', { ...bathroomTile, color: 0xffffff, roughness: 0.54, metalness: 0.0, envMapIntensity: 0.4 });

  const checkedBedding = pair(checkedBeddingTexture(), { repeat: 1, normal: 0.6 });
  register('checked-bedding', { ...checkedBedding, color: 0xffffff, roughness: 0.98, metalness: 0.0, envMapIntensity: 0.2 });

  const blueFabric = pair(blueFabricTexture(), { repeat: 1, normal: 0.7 });
  register('blue-fabric', { ...blueFabric, color: 0xffffff, roughness: 0.98, metalness: 0.0, envMapIntensity: 0.18 });

  const leaf = pair(leafTexture(), { repeat: 2, normal: 1.4 });
  register('leaf', { ...leaf, roughness: 0.85, metalness: 0.0, envMapIntensity: 0.35 });

  const grass = pair(leafTexture(), { repeat: 2, normal: 1.0 });
  register('planting', { ...grass, color: 0x9fae86, roughness: 0.9, metalness: 0.0, envMapIntensity: 0.3 });

  // Flat-coloured detail: window reveals, sign faces, paint, rubber. No map, so
  // a batch of them costs one draw call and no texture fetch.
  register('paint', { color: 0xffffff, roughness: 0.6, metalness: 0.05, envMapIntensity: 0.9 });
  register('paint-matte', { color: 0xffffff, roughness: 0.92, metalness: 0.0, envMapIntensity: 0.4 });

  // The lit pane behind a window at night. Invisible by day — zero opacity — and
  // switched on by the evening setting, which is why it lives in the shared
  // material set beside the glass it sits in front of.
  register('window-warm', {
    color: 0x241d15, emissive: 0xffc98a, emissiveIntensity: 0, visible: false,
    transparent: true, opacity: 0, depthWrite: false, roughness: 0.9
  });
  register('window-cool', {
    color: 0x1b2027, emissive: 0xbcd6ff, emissiveIntensity: 0, visible: false,
    transparent: true, opacity: 0, depthWrite: false, roughness: 0.9
  });

  const contact = texture(blotTexture(), 1);
  textures.push(contact);
  const contactMaterial = new THREE.MeshBasicMaterial({
    map: contact, transparent: true, depthWrite: false, opacity: 0.28,
    color: 0x0a1018, blending: THREE.NormalBlending, polygonOffset: true, polygonOffsetFactor: -2
  });

  // The damp layer over the promenade: a soft, dark, translucent patch that
  // settles the flags, the joints and the banding into one surface rather than
  // leaving a repeated tile running to the horizon.
  const damp = texture(dampTexture(), 1, false);
  damp.repeat.set(2.4 / 64, 2.4 / 64);
  textures.push(damp);
  const dampMaterial = new THREE.MeshBasicMaterial({
    map: damp, transparent: true, depthWrite: false, opacity: 0.18,
    blending: THREE.NormalBlending, toneMapped: false
  });

  const env = createEnvironment(renderer);
  // The night environment is built the first time somebody asks for evening,
  // not at start-up: a second prefiltered sky is a real cost, and most visits to
  // the promenade happen in daylight. Local reflection probes are likewise baked
  // lazily per environment identity, with mobile/performance profiles sharing
  // compact cached probes.
  let nightEnv = null, snowNightEnv = null;
  const probeTargets = new Map();
  function nightEnvironment(snow = false) {
    if (snow) {
      if (!snowNightEnv) snowNightEnv = createEnvironment(renderer, true, true);
      return snowNightEnv;
    }
    if (!nightEnv) nightEnv = createEnvironment(renderer, true);
    return nightEnv;
  }
  function indoorEnvironment(kind = 'residence', cachedOnly = false) {
    const key = cachedOnly
      ? (kind === 'tube' || kind === 'ambika' || kind === 'stadium-match' ? 'tube' : kind === 'hotel' ? 'hotel' : 'residence')
      : kind;
    if (!probeTargets.has(key)) {
      probeTargets.set(key, createLocalProbe(renderer, key));
    }
    return probeTargets.get(key).texture;
  }

  const glow = glowTexture(), roomGrain = interiorGrain();
  textures.push(glow, roomGrain);
  // The concrete scan is a shade darker than Olympic Way's pale flags.
  for (const key of ['paving', 'paving-floor']) {
    const color = materials[key].color;
    color.r = 1.28;
    color.g = 1.3;
    color.b = 1.32;
  }

  return {
    materials,
    contactMaterial,
    dampMaterial,
    glow, roomGrain,
    /// The prefiltered sky. `scene.environment` wants the render target's
    /// texture; the target itself is released in dispose().
    environment: env.target.texture,
    sky: env.sky,
    sunDirection: env.sunDirection,
    nightEnvironment,
    indoorEnvironment,
    /// Everything created outside the scene graph is released here. The manager
    /// disposes the scene graph's own materials and the canvases they hold; the
    /// prefiltered sky is a render target and has to be freed by hand.
    dispose() {
      for (const t of textures) t.dispose();
      // Some source finishes are used only through the metric batch's shared
      // vertex-colour clone, so they are not reachable by graph disposal.
      for (const material of Object.values(materials)) material.dispose();
      env.sky.dispose();
      env.target.dispose();
      env.pmrem.dispose();
      for (const target of probeTargets.values()) target.dispose();
      probeTargets.clear();
      if (nightEnv) {
        nightEnv.sky.dispose();
        nightEnv.target.dispose();
        nightEnv.pmrem.dispose();
        nightEnv = null;
      }
      if (snowNightEnv) {
        snowNightEnv.sky.dispose();
        snowNightEnv.target.dispose();
        snowNightEnv.pmrem.dispose();
        snowNightEnv = null;
      }
    }
  };
}

const PROBE_SPECS = {
  residence: {
    bg: 0xaaa49a, shell: 0xbeb9b0, floor: 0x80766b,
    ceiling: [1.06, 1.01, .94],
    // Segmented glazing, a dark reveal and two warm practicals give the
    // metalwork recognisable reflection lines rather than one flat rectangle.
    cards: [
      [6.8, 3.9, 0, .35, -7.94, 0, [.13, .11, .095]],
      [2.26, 3.4, -1.87, .35, -7.89, 0, [2.75, 3.21, 3.8]],
      [3.56, 3.4, 1.22, .35, -7.89, 0, [3.48, 3.86, 4.5]],
      [.82, 2.5, 1.6, 2.88, 3.1, Math.PI/2, [4.1, 3.25, 2.32]],
      [1.15, 2.15, -5.87, .58, 2.3, Math.PI/2, [2.15, 1.55, .91]]
    ]
  },
  tube: {
    bg: 0x202630, shell: 0x2e3540, floor: 0x5c5850,
    ceiling: [0.35, 0.4, 0.48],
    cards: [
      [1.1, 14, -2.2, 2.85, 0, Math.PI / 2, [3.8, 4.05, 4.35]],
      [1.1, 14, 2.2, 2.85, 0, Math.PI / 2, [3.8, 4.05, 4.35]],
      [4.2, 1.2, -5.8, 0.4, 0, Math.PI / 2, [1.4, 0.35, 0.48]],
      [4.2, 1.2, 5.8, 0.4, 0, -Math.PI / 2, [0.32, 0.62, 1.35]]
    ]
  },
  campus: {
    bg: 0xb3b5ae, shell: 0xc8c6bc, floor: 0x998e6e,
    ceiling: [1.45, 1.42, 1.32],
    cards: [
      [9.5, 2.8, 0, 1.1, -7.9, 0, [3.5, 3.85, 4.3]],
      [9.5, 2.2, -5.9, 1.2, 0, Math.PI / 2, [2.6, 2.9, 3.3]],
      [2.4, 11, 0, 2.92, 0, Math.PI / 2, [2.2, 1.95, 1.55]]
    ]
  },
  ambika: {
    bg: 0x262726, shell: 0x3b3c39, floor: 0x454440,
    ceiling: [0.28, 0.27, 0.26],
    cards: [
      [3.2, 9.0, 0, 2.9, 0, Math.PI / 2, [3.2, 2.55, 1.75]],
      [2.4, 3.6, -5.8, 0.6, -2.0, Math.PI / 2, [1.8, 0.95, 0.45]],
      [2.4, 3.6, 5.8, 0.6, 2.0, -Math.PI / 2, [1.6, 1.25, 0.72]]
    ]
  },
  hotel: {
    bg: 0x5c4f45, shell: 0x746457, floor: 0x473b33,
    ceiling: [1.55, 1.22, 0.86],
    cards: [
      [5.4, 2.8, 0, 0.3, -7.9, 0, [2.4, 2.05, 1.65]],
      [3.2, 2.2, -5.8, 0.5, 1.5, Math.PI / 2, [3.1, 2.25, 1.35]],
      [3.2, 2.2, 5.8, 0.5, -1.5, -Math.PI / 2, [2.8, 2.0, 1.2]]
    ]
  },
  retail: {
    bg: 0xbab9b4, shell: 0xd0cfca, floor: 0x86847f,
    ceiling: [2.15, 2.12, 2.04],
    cards: [
      [7.4, 3.4, 0, 0.4, -7.9, 0, [3.6, 3.7, 3.85]],
      [6.0, 2.4, -5.85, 0.3, 0, Math.PI / 2, [2.8, 2.7, 2.5]],
      [6.0, 2.4, 5.85, 0.3, 0, -Math.PI / 2, [2.8, 2.7, 2.5]]
    ]
  },
  'stadium-match': {
    bg: 0x182232, shell: 0x561922, floor: 0x214d26,
    ceiling: [0.42, 0.56, 0.82],
    cards: [
      [7.5, 1.1, 0, 2.4, -7.8, 0, [5.2, 5.15, 4.95]],
      [7.5, 1.1, 0, 2.4, 7.8, Math.PI, [5.2, 5.15, 4.95]],
      [7.5, 1.1, -5.8, 2.3, 0, Math.PI / 2, [4.6, 4.65, 4.8]],
      [7.5, 1.1, 5.8, 2.3, 0, -Math.PI / 2, [4.6, 4.65, 4.8]]
    ]
  }
};

/// Environment-specific local reflection probe. Baked once on first entry,
/// giving architectural steel, glass, polished stone, and carriage windows
/// local-looking reflections without six cube-camera renders per frame.
function createLocalProbe(renderer, kind = 'residence') {
  const spec = PROBE_SPECS[kind] || PROBE_SPECS.residence;
  const room = new THREE.Scene();
  room.background = new THREE.Color(spec.bg);
  const shell = new THREE.Mesh(new THREE.BoxGeometry(12, 6, 16),
    new THREE.MeshBasicMaterial({ color: spec.shell, side: THREE.BackSide }));
  room.add(shell);
  const ceiling = new THREE.Mesh(new THREE.PlaneGeometry(8, 12),
    new THREE.MeshBasicMaterial({ color: new THREE.Color().setRGB(...spec.ceiling) }));
  ceiling.rotation.x = Math.PI / 2;
  ceiling.position.y = 2.95;
  room.add(ceiling);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(12, 16),
    new THREE.MeshBasicMaterial({ color: spec.floor }));
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = -2.95;
  room.add(floor);
  for (const [w, h, x, y, z, ry, rgb] of spec.cards) {
    const card = new THREE.Mesh(new THREE.PlaneGeometry(w, h),
      new THREE.MeshBasicMaterial({ color: new THREE.Color().setRGB(...rgb), side: THREE.DoubleSide }));
    card.position.set(x, y, z);
    if (Math.abs(y) > 2.75 && ry === Math.PI / 2) card.rotation.x = Math.PI / 2;
    else card.rotation.y = ry;
    room.add(card);
  }
  const pmrem = new (renderer.EnvironmentGenerator ?? THREE.PMREMGenerator)(renderer);
  const size = window.matchMedia?.('(any-pointer: coarse)').matches ? 128 : 256;
  const target = pmrem.fromScene(room, .035, .1, 30, { size });
  pmrem.dispose();
  room.traverse(object => {
    object.geometry?.dispose();
    object.material?.dispose();
  });
  room.clear();
  return target;
}

/// The scene's lighting environment: one equirectangular sky, prefiltered into
/// a roughness-aware specular map. Glass and metal then reflect a real sky and
/// a real ground instead of a flat colour, and every standard material picks up
/// a physically plausible ambient term.
function createEnvironment(renderer, night = false, snow = false) {
  // Early-November afternoon daylight over Wembley (~13:45 GMT, 51.56° N):
  // ~17.1° elevation from the south-south-west (+X west, -Z south). At night
  // the moon stands high in the south-east and city glow lifts the horizon.
  const azimuth = night ? Math.PI * 1.28 : Math.PI * 0.78;
  const elevation = night ? Math.PI * 0.4 : Math.PI * 0.095;
  const sky = night ? nightSkyTexture(azimuth, elevation, true, snow) : skyTexture(azimuth, elevation, true);
  // Strip the bright sun/moon disc before PMREM prefiltering so IBL provides
  // sky-fill only and never acts as a shadowless second directional sun.
  const envSky = night ? nightSkyTexture(azimuth, elevation, false, snow) : skyTexture(azimuth, elevation, false);
  const pmrem = new (renderer.EnvironmentGenerator ?? THREE.PMREMGenerator)(renderer);
  if (!renderer.isWebGPURenderer) pmrem.compileEquirectangularShader();
  const target = pmrem.fromEquirectangular(envSky);
  envSky.dispose();
  const sunDirection = new THREE.Vector3(
    Math.cos(elevation) * Math.sin(azimuth),
    Math.sin(elevation),
    Math.cos(elevation) * Math.cos(azimuth)
  ).normalize();
  return { texture: target.texture, target, pmrem, sky, sunDirection };
}
