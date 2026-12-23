import * as THREE from 'three';

// Procedural physically based surfaces.
//
// No image files ship with the game, and nothing may be downloaded, so every
// brick, slab, pane and brushed panel here is drawn into a canvas at start-up
// and paired with a normal and roughness map derived from the same height
// field. Canvas textures are original artwork; the reference photographs in
// the scratchpad informed proportion and colour, not pixels.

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
  map.anisotropy = 4;
  return map;
}

/// A normal map from a height field. Central differences on the red channel;
/// the slope is scaled by `strength` so a paving joint can read deeper than a
/// painted panel without changing the drawing code.
function normalMap(element, strength = 2) {
  const { width, height } = element;
  const source = element.getContext('2d').getImageData(0, 0, width, height).data;
  const out = canvas(width, height);
  const target = out.getContext('2d');
  const image = target.createImageData(width, height);
  const data = image.data;
  const at = (x, y) => source[(((y + height) % height) * width + ((x + width) % width)) * 4] / 255;
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const dx = (at(x + 1, y) - at(x - 1, y)) * strength;
      const dy = (at(x, y + 1) - at(x, y - 1)) * strength;
      const length = Math.hypot(dx, dy, 1);
      const i = (y * width + x) * 4;
      data[i] = ((dx / length) * 0.5 + 0.5) * 255;
      data[i + 1] = ((dy / length) * 0.5 + 0.5) * 255;
      data[i + 2] = ((1 / length) * 0.5 + 0.5) * 255;
      data[i + 3] = 255;
    }
  }
  target.putImageData(image, 0, 0);
  return texture(out, 1, false);
}

/// Roughness sampled from the base colour at a quarter of its size: the
/// variation is broad, and a small map costs a quarter of the memory.
function roughnessFrom(element) {
  const width = 128, height = 128;
  const source = canvas(width, height);
  const sourceContext = source.getContext('2d');
  sourceContext.drawImage(element, 0, 0, width, height);
  const pixels = sourceContext.getImageData(0, 0, width, height).data;
  const out = canvas(width, height);
  const target = out.getContext('2d');
  const image = target.createImageData(width, height);
  for (let i = 0; i < pixels.length; i += 4) {
    // The map multiplies the material's roughness, so it is drawn near the top
    // of its range and only dips where the surface is polished or wet.
    const value = 140 + pixels[i] * 0.45;
    image.data[i] = image.data[i + 1] = image.data[i + 2] = Math.min(255, value);
    image.data[i + 3] = 255;
  }
  target.putImageData(image, 0, 0);
  return texture(out, 1, false);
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
function pavingTexture() {
  const size = 512, { albedo, height, a, h } = surface(size);
  const random = rng(11);
  const columns = 3, rows = 4;
  const cw = size / columns, ch = size / rows;
  a.fillStyle = '#6e7176';
  a.fillRect(0, 0, size, size);
  h.fillStyle = '#404040';
  h.fillRect(0, 0, size, size);
  for (let row = 0; row < rows; row++) {
    const offset = (row % 2) * cw * 0.5;
    for (let col = -1; col <= columns; col++) {
      const x = col * cw + offset, y = row * ch;
      const tone = 150 + Math.round(random() * 42);
      const warm = random() * 8;
      a.fillStyle = `rgb(${tone + warm},${tone + 1},${tone - 2})`;
      a.fillRect(x + 1.6, y + 1.6, cw - 3.2, ch - 3.2);
      h.fillStyle = `#${(190 - Math.round(random() * 26)).toString(16).padStart(2, '0').repeat(3)}`;
      h.fillRect(x + 1.6, y + 1.6, cw - 3.2, ch - 3.2);
      // Flamed grain and the odd darker mineral fleck.
      for (let i = 0; i < 26; i++) {
        const px = x + 3 + random() * (cw - 6), py = y + 3 + random() * (ch - 6);
        a.fillStyle = random() < 0.5 ? 'rgba(70,72,78,.30)' : 'rgba(245,245,240,.26)';
        a.fillRect(px, py, 1 + random() * 2, 1 + random() * 2);
        h.fillStyle = random() < 0.5 ? 'rgba(255,255,255,.22)' : 'rgba(0,0,0,.22)';
        h.fillRect(px, py, 1 + random() * 2, 1 + random() * 2);
      }
    }
  }
  // A damp, trodden patina at the joints where grime collects.
  grain(a, size, 9000, 0.05, 4);
  grain(a, size, 3000, 0.035, 9, true);
  return { albedo, height };
}

/// The lighter 300 mm banding that runs across the promenade every few metres.
function bandingTexture() {
  const size = 256, { albedo, height, a, h } = surface(size);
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
  grain(a, size, 4000, 0.05, 21);
  return { albedo, height };
}

function asphaltTexture() {
  const size = 256, { albedo, height, a, h } = surface(size);
  const random = rng(31);
  a.fillStyle = '#3b3d41';
  a.fillRect(0, 0, size, size);
  h.fillStyle = '#808080';
  h.fillRect(0, 0, size, size);
  for (let i = 0; i < 12000; i++) {
    const x = random() * size, y = random() * size, r = 0.5 + random() * 1.5;
    const light = random();
    a.fillStyle = light < 0.35 ? 'rgba(120,122,126,.5)' : light < 0.7 ? 'rgba(24,26,28,.6)' : 'rgba(160,158,152,.35)';
    a.fillRect(x, y, r, r);
    h.fillStyle = light < 0.5 ? '#b4b4b4' : '#5a5a5a';
    h.fillRect(x, y, r, r);
  }
  return { albedo, height };
}

// ---------------------------------------------------------------- masonry

/// London stock brickwork: 215 × 65 mm bricks with a 10 mm recessed mortar
/// joint, drawn as a 1 m² tile so ExtrudeGeometry's metre-scaled UVs line up
/// without any per-face work.
function brickTexture({ base, variance, mortar, soot = 0.06, seed = 5 }) {
  const size = 512, { albedo, height, a, h } = surface(size);
  const random = rng(seed);
  // 1 texture unit = 1 m, so 512 px = 1 m: a brick is 110 × 33 px, a course 38 px.
  const brickW = 512 * 0.225, brickH = 512 * 0.075, joint = 512 * 0.011;
  a.fillStyle = mortar;
  a.fillRect(0, 0, size, size);
  h.fillStyle = '#585858';
  h.fillRect(0, 0, size, size);
  for (let row = 0; row * brickH < size; row++) {
    const y = row * brickH;
    const offset = (row % 2) * brickW * 0.5;
    for (let col = -1; col * brickW + offset < size; col++) {
      const x = col * brickW + offset;
      const shade = 1 + (random() - 0.5) * variance;
      a.fillStyle = `rgb(${Math.round(base[0] * shade)},${Math.round(base[1] * shade)},${Math.round(base[2] * shade)})`;
      a.fillRect(x + joint, y + joint, brickW - joint * 2, brickH - joint * 2);
      h.fillStyle = `#${(196 - Math.round(random() * 18)).toString(16).padStart(2, '0').repeat(3)}`;
      h.fillRect(x + joint, y + joint, brickW - joint * 2, brickH - joint * 2);
    }
  }
  // Brick faces are never flat: a soft mottle over the whole field, then grime
  // washing down the wall from above.
  const soft = fbm(64, seed + 3, 3);
  const image = a.getImageData(0, 0, size, size);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const n = soft(x / 8, y / 8) - 0.5;
      const i = (y * size + x) * 4;
      image.data[i] = Math.max(0, Math.min(255, image.data[i] + n * 30));
      image.data[i + 1] = Math.max(0, Math.min(255, image.data[i + 1] + n * 26));
      image.data[i + 2] = Math.max(0, Math.min(255, image.data[i + 2] + n * 22));
    }
  }
  a.putImageData(image, 0, 0);
  a.fillStyle = `rgba(38,34,30,${soot})`;
  a.fillRect(0, 0, size, size * 0.06);
  grain(a, size, 7000, 0.05, seed + 12);
  return { albedo, height };
}

/// Rendered and painted stucco, the finish on the interwar blocks beside the
/// boulevard. Slight trowel ripple, hairline cracks, damp streaks under sills.
function renderTexture(base, seed = 7) {
  const size = 256, { albedo, height, a, h } = surface(size);
  const random = rng(seed);
  const soft = fbm(32, seed + 1, 4);
  const image = a.createImageData(size, size);
  const relief = h.createImageData(size, size);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const n = soft(x / 4, y / 4) - 0.5;
      const fine = (random() - 0.5) * 10;
      const i = (y * size + x) * 4;
      image.data[i] = Math.max(0, Math.min(255, base[0] + n * 26 + fine));
      image.data[i + 1] = Math.max(0, Math.min(255, base[1] + n * 24 + fine));
      image.data[i + 2] = Math.max(0, Math.min(255, base[2] + n * 22 + fine));
      image.data[i + 3] = 255;
      const g = Math.max(0, Math.min(255, 128 + n * 90));
      relief.data[i] = relief.data[i + 1] = relief.data[i + 2] = g;
      relief.data[i + 3] = 255;
    }
  }
  a.putImageData(image, 0, 0);
  h.putImageData(relief, 0, 0);
  for (let i = 0; i < 16; i++) {
    a.strokeStyle = 'rgba(70,66,60,.16)';
    a.lineWidth = 0.6;
    a.beginPath();
    const x = random() * size, y = random() * size;
    a.moveTo(x, y);
    a.lineTo(x + (random() - 0.5) * 30, y + random() * 40);
    a.stroke();
  }
  return { albedo, height };
}

function concreteTexture(seed = 13) {
  return renderTexture([150, 150, 148], seed);
}

/// Portland stone: fine, pale, warm-grey, used for kerbs, copings and the
/// stadium's outer wall.
function stoneTexture() {
  const size = 256, { albedo, height, a, h } = surface(size);
  const random = rng(17);
  const soft = fbm(16, 19, 3);
  a.fillStyle = '#cfc9bb';
  a.fillRect(0, 0, size, size);
  h.fillStyle = '#808080';
  h.fillRect(0, 0, size, size);
  for (let i = 0; i < 9000; i++) {
    const x = random() * size, y = random() * size;
    a.fillStyle = random() < 0.5 ? 'rgba(255,255,248,.30)' : 'rgba(108,104,94,.22)';
    a.fillRect(x, y, 1 + random(), 1 + random());
  }
  const image = a.getImageData(0, 0, size, size);
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const n = (soft(x / 6, y / 6) - 0.5) * 16;
    const i = (y * size + x) * 4;
    image.data[i] += n; image.data[i + 1] += n * 0.97; image.data[i + 2] += n * 0.9;
  }
  a.putImageData(image, 0, 0);
  return { albedo, height };
}

// ---------------------------------------------------------------- glass, metal, timber

/// Window glazing: a sky reflection gradient and the interior blind behind it.
/// Tinted per window by the instance colour, so a façade reads as dozens of
/// separately furnished rooms rather than one repeated pane.
function glassTexture() {
  const size = 256, element = canvas(size);
  const g = element.getContext('2d');
  const sky = g.createLinearGradient(0, 0, 0, size);
  sky.addColorStop(0, '#b9d7ee');
  sky.addColorStop(0.34, '#7fa5c4');
  sky.addColorStop(0.62, '#41586d');
  sky.addColorStop(1, '#26333f');
  g.fillStyle = sky;
  g.fillRect(0, 0, size, size);
  // The pale smear where a building opposite catches in the pane.
  const sheen = g.createLinearGradient(0, size, size, 0);
  sheen.addColorStop(0, 'rgba(255,255,255,0)');
  sheen.addColorStop(0.48, 'rgba(255,255,255,.30)');
  sheen.addColorStop(0.6, 'rgba(255,255,255,.02)');
  g.fillStyle = sheen;
  g.fillRect(0, 0, size, size);
  // Blinds at slightly different heights, as in the reference elevations.
  const random = rng(23);
  g.fillStyle = 'rgba(214,205,188,.5)';
  g.fillRect(0, size * (0.12 + random() * 0.3), size, size * 0.16);
  g.fillStyle = 'rgba(30,44,54,.35)';
  g.fillRect(0, 0, size, 2);
  g.fillRect(0, 0, 2, size);
  g.fillRect(size - 2, 0, 2, size);
  g.fillRect(size / 2 - 1, 0, 2, size);
  return { albedo: element };
}

function metalTexture(base, seed = 41) {
  const size = 256, { albedo, height, a, h } = surface(size);
  const random = rng(seed);
  a.fillStyle = base;
  a.fillRect(0, 0, size, size);
  h.fillStyle = '#808080';
  h.fillRect(0, 0, size, size);
  // Brushed grain, near-vertical.
  for (let i = 0; i < 2600; i++) {
    const x = random() * size, y = random() * size, len = 6 + random() * 40;
    a.fillStyle = random() < 0.5 ? 'rgba(255,255,255,.06)' : 'rgba(0,0,0,.09)';
    a.fillRect(x, y, 0.8, len);
    h.fillStyle = random() < 0.5 ? '#8a8a8a' : '#767676';
    h.fillRect(x, y, 0.8, len);
  }
  return { albedo, height };
}

/// Oiled oak: the bench slats and the entrance doors of every residence.
function timberTexture() {
  const size = 256, { albedo, height, a, h } = surface(size);
  const random = rng(47);
  a.fillStyle = '#7a5334';
  a.fillRect(0, 0, size, size);
  h.fillStyle = '#808080';
  h.fillRect(0, 0, size, size);
  for (let i = 0; i < 90; i++) {
    const y = random() * size;
    const dark = random() < 0.55;
    a.strokeStyle = dark ? `rgba(52,33,18,${0.1 + random() * 0.22})` : `rgba(196,150,102,${0.08 + random() * 0.16})`;
    a.lineWidth = 0.6 + random() * 1.8;
    a.beginPath();
    a.moveTo(0, y);
    for (let x = 0; x <= size; x += 16) a.lineTo(x, y + Math.sin((x + i) * 0.05) * 2.2);
    a.stroke();
  }
  return { albedo, height };
}

/// Pale timber-effect room flooring: narrow boards, fine grain and recessed seams.
function woodFloorTexture() {
  const size = 512, { albedo, height, a, h } = surface(size);
  const random = rng(83), board = size / 4;
  a.fillStyle = '#b8a181';
  a.fillRect(0, 0, size, size);
  h.fillStyle = '#777777';
  h.fillRect(0, 0, size, size);
  for (let col = 0; col < 4; col++) {
    const shade = Math.round(174 + random() * 24);
    a.fillStyle = `rgb(${shade},${Math.round(shade * 0.91)},${Math.round(shade * 0.78)})`;
    a.fillRect(col * board + 2, 2, board - 4, size - 4);
    h.fillStyle = '#b8b8b8';
    h.fillRect(col * board + 2, 2, board - 4, size - 4);
    for (let i = 0; i < 28; i++) {
      const y = random() * size;
      a.strokeStyle = random() < 0.5 ? 'rgba(94,67,42,.12)' : 'rgba(255,246,225,.17)';
      a.lineWidth = 0.6 + random() * 1.1;
      a.beginPath();
      a.moveTo(col * board + 4, y);
      a.bezierCurveTo(col * board + board * 0.3, y - 2, col * board + board * 0.7, y + 2, col * board + board - 4, y);
      a.stroke();
    }
    a.fillStyle = 'rgba(83,67,52,.25)';
    a.fillRect(col * board, 0, 2, size);
    h.fillStyle = '#555555';
    h.fillRect(col * board, 0, 2, size);
  }
  a.fillStyle = 'rgba(87,72,55,.22)';
  a.fillRect(0, 0, size, 2);
  h.fillStyle = '#5c5c5c';
  h.fillRect(0, 0, size, 2);
  return { albedo, height };
}

/// Dense low-pile carpet with a quiet speckled fibre, matching the room tours.
function carpetTexture() {
  const size = 256, { albedo, height, a, h } = surface(size);
  const random = rng(89);
  a.fillStyle = '#85847f';
  a.fillRect(0, 0, size, size);
  h.fillStyle = '#808080';
  h.fillRect(0, 0, size, size);
  for (let i = 0; i < 17000; i++) {
    const x = random() * size, y = random() * size;
    const tone = random();
    a.fillStyle = tone < 0.5 ? 'rgba(42,43,42,.16)' : 'rgba(245,244,238,.18)';
    a.fillRect(x, y, 1, 1 + random() * 2);
    h.fillStyle = tone < 0.5 ? '#686868' : '#999999';
    h.fillRect(x, y, 1, 1 + random() * 2);
  }
  return { albedo, height };
}

/// Neutral ceramic wall/floor tile with visible grout, kept subtle at room scale.
function bathroomTileTexture() {
  const size = 256, { albedo, height, a, h } = surface(size);
  a.fillStyle = '#d0cec7';
  a.fillRect(0, 0, size, size);
  h.fillStyle = '#626262';
  h.fillRect(0, 0, size, size);
  const tile = size / 4;
  for (let row = 0; row < 4; row++) for (let col = 0; col < 4; col++) {
    const tone = 237 + ((row * 7 + col * 11) % 9);
    a.fillStyle = `rgb(${tone},${tone - 1},${tone - 5})`;
    a.fillRect(col * tile + 2, row * tile + 2, tile - 4, tile - 4);
    h.fillStyle = '#b9b9b9';
    h.fillRect(col * tile + 2, row * tile + 2, tile - 4, tile - 4);
  }
  return { albedo, height };
}

/// The black-and-white checked duvet visible in the Felda House Bronze Studio scan.
function checkedBeddingTexture() {
  const size = 256, { albedo, height, a, h } = surface(size);
  const cell = size / 8;
  for (let row = 0; row < 8; row++) for (let col = 0; col < 8; col++) {
    const light = (row + col) % 2 === 0;
    a.fillStyle = light ? '#e8e7e1' : '#292b2d';
    a.fillRect(col * cell, row * cell, cell, cell);
    h.fillStyle = light ? '#a2a2a2' : '#686868';
    h.fillRect(col * cell, row * cell, cell, cell);
  }
  grain(a, size, 3500, 0.035, 97, true);
  return { albedo, height };
}

function blueFabricTexture() {
  const size = 256, { albedo, height, a, h } = surface(size);
  a.fillStyle = '#426d91';
  a.fillRect(0, 0, size, size);
  h.fillStyle = '#808080';
  h.fillRect(0, 0, size, size);
  grain(a, size, 7600, 0.045, 101);
  grain(a, size, 4200, 0.055, 103, true);
  return { albedo, height };
}

/// Foliage for the tree canopies and the planting beds: a dark leaf mass with a
/// lighter fleck, tiled at a couple of metres.
function leafTexture() {
  const size = 256, { albedo, height, a, h } = surface(size);
  const random = rng(53);
  a.fillStyle = '#2d4520';
  a.fillRect(0, 0, size, size);
  h.fillStyle = '#606060';
  h.fillRect(0, 0, size, size);
  for (let i = 0; i < 2400; i++) {
    const x = random() * size, y = random() * size, r = 2 + random() * 5;
    a.fillStyle = `rgba(${70 + random() * 70},${96 + random() * 66},${44 + random() * 40},${0.3 + random() * 0.5})`;
    a.beginPath();
    a.ellipse(x, y, r, r * 0.62, random() * 3.14, 0, 6.28);
    a.fill();
    h.fillStyle = random() < 0.5 ? '#c0c0c0' : '#404040';
    h.fillRect(x, y, r, r);
  }
  return { albedo, height };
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

/// An equirectangular London sky: high blue, a bank of cumulus on the horizon,
/// and a warm sun disc placed where the directional light sits.
function skyTexture(sunAzimuth, sunElevation) {
  const width = 1024, height = 512, element = canvas(width, height);
  const g = element.getContext('2d');
  const sky = g.createLinearGradient(0, 0, 0, height);
  sky.addColorStop(0, '#1f5f9e');
  sky.addColorStop(0.3, '#4e93cc');
  sky.addColorStop(0.45, '#8fbddc');
  sky.addColorStop(0.5, '#cfdde3');
  sky.addColorStop(0.56, '#b9c3c4');
  sky.addColorStop(1, '#6f7472');
  g.fillStyle = sky;
  g.fillRect(0, 0, width, height);

  // Cloud deck: many soft ellipses in horizontal runs, denser toward the
  // horizon, where a London sky usually carries its weather.
  const random = rng(71);
  for (let i = 0; i < 260; i++) {
    const y = height * (0.2 + Math.pow(random(), 0.6) * 0.31);
    const x = random() * width;
    const r = 24 + random() * 110;
    const flatten = 0.28 + random() * 0.3;
    const shade = 0.5 + random() * 0.5;
    const cloud = g.createRadialGradient(x, y, 0, x, y, r);
    cloud.addColorStop(0, `rgba(255,255,255,${0.30 * shade})`);
    cloud.addColorStop(0.55, `rgba(238,242,246,${0.20 * shade})`);
    cloud.addColorStop(1, 'rgba(226,232,238,0)');
    g.fillStyle = cloud;
    g.beginPath();
    g.ellipse(x, y, r, r * flatten, 0, 0, 6.28);
    g.fill();
  }
  // Underlit cloud bases.
  for (let i = 0; i < 70; i++) {
    const x = random() * width, y = height * (0.34 + random() * 0.16), r = 40 + random() * 130;
    const cloud = g.createRadialGradient(x, y, 0, x, y, r);
    cloud.addColorStop(0, 'rgba(150,158,166,.20)');
    cloud.addColorStop(1, 'rgba(150,158,166,0)');
    g.fillStyle = cloud;
    g.beginPath();
    g.ellipse(x, y, r, r * 0.26, 0, 0, 6.28);
    g.fill();
  }

  // Sun disc and its glow, at the light's azimuth and elevation.
  const sunX = ((sunAzimuth / (Math.PI * 2)) % 1 + 1) % 1 * width;
  const sunY = (0.5 - sunElevation / Math.PI) * height;
  const glow = g.createRadialGradient(sunX, sunY, 0, sunX, sunY, 150);
  glow.addColorStop(0, 'rgba(255,248,226,.95)');
  glow.addColorStop(0.08, 'rgba(255,244,214,.55)');
  glow.addColorStop(0.4, 'rgba(255,238,206,.16)');
  glow.addColorStop(1, 'rgba(255,238,206,0)');
  g.fillStyle = glow;
  g.fillRect(0, 0, width, height);
  g.fillStyle = 'rgba(255,253,244,1)';
  g.beginPath();
  g.arc(sunX, sunY, 9, 0, 6.28);
  g.fill();

  const map = texture(element, 1);
  map.mapping = THREE.EquirectangularReflectionMapping;
  return map;
}

// ---------------------------------------------------------------- library

/// Builds the material set once for a scene. Every caller shares these
/// instances, so the hundreds of boxes in the world sort into a couple of dozen
/// draw calls, and a restart disposes them exactly once through the scene graph.
export function createSurfaces(renderer) {
  const anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  // A phone pays for every texel twice: once in memory and once per sample. The
  // pattern survives a 256 px tile at arm's length, so a touch device gets half
  // the resolution and a quarter of the pixels to move, while a desktop keeps
  // the full detail.
  const lite = window.matchMedia?.('(any-pointer: coarse)').matches ?? false;
  function sized(element) {
    if (!lite || element.width <= 256) return element;
    const width = 256;
    const height = Math.max(8, Math.round(width * element.height / element.width));
    const out = canvas(width, height);
    out.getContext('2d').drawImage(element, 0, 0, width, height);
    return out;
  }
  const materials = {};
  const textures = [];

  function pair(surfaceData, { repeat = 1, normal = 2.2, rough = true, anisotropyScale = 1 } = {}) {
    const map = texture(sized(surfaceData.albedo), repeat);
    map.anisotropy = Math.max(1, Math.round(anisotropy * anisotropyScale));
    textures.push(map);
    let normalMapTex = null, roughnessMap = null;
    if (surfaceData.height) {
      normalMapTex = normalMap(sized(surfaceData.height), normal);
      normalMapTex.repeat.set(repeat, repeat);
      normalMapTex.anisotropy = map.anisotropy;
      textures.push(normalMapTex);
    }
    if (rough && surfaceData.albedo) {
      roughnessMap = roughnessFrom(surfaceData.albedo);
      roughnessMap.repeat.set(repeat, repeat);
      textures.push(roughnessMap);
    }
    return { map, normalMap: normalMapTex, roughnessMap };
  }

  function register(key, definition) {
    materials[key] = new THREE.MeshStandardMaterial(definition);
    return materials[key];
  }

  // Every surface is authored as a 1 m or 2.4 m tile so its pattern has a real
  // size. Instanced boxes carry 0..1 UVs whatever their dimensions, so their
  // materials ask for a repeat that brings the tile close to that size across a
  // typical 10 m face; the merged slabs and the promenade floor, whose UVs are
  // already in metres, keep a repeat of 1.
  const pavingData = pavingTexture();
  const paving = pair(pavingData, { repeat: 4, normal: 2.6 });
  register('paving', {
    ...paving, color: 0xffffff, roughness: 0.86, metalness: 0.02, envMapIntensity: 0.55,
    normalScale: new THREE.Vector2(0.5, 0.5)
  });
  // The promenade itself: one 2.4 m tile, repeated to the size of the slab.
  const floorSurface = pair(pavingData, { repeat: 1, normal: 2.8 });
  register('paving-floor', {
    ...floorSurface, color: 0xffffff, roughness: 0.84, metalness: 0.02, envMapIntensity: 0.6,
    normalScale: new THREE.Vector2(0.6, 0.6)
  });

  const banding = pair(bandingTexture(), { repeat: 2, normal: 1.6 });
  register('banding', { ...banding, roughness: 0.82, metalness: 0.02, envMapIntensity: 0.45 });

  const asphalt = pair(asphaltTexture(), { repeat: 6, normal: 1.4 });
  register('asphalt', { ...asphalt, roughness: 0.95, metalness: 0.0, envMapIntensity: 0.3 });

  const granite = pair(pavingData, { repeat: 3, normal: 2.0 });
  register('granite', {
    ...granite, color: 0xd7d7d2, roughness: 0.8, metalness: 0.03, envMapIntensity: 0.5,
    normalScale: new THREE.Vector2(0.4, 0.4)
  });

  const brickRed = pair(brickTexture({ base: [126, 74, 58], variance: 0.34, mortar: '#a9a49a', seed: 5 }), { repeat: 1, normal: 3.0 });
  register('brick-red', { ...brickRed, roughness: 0.9, metalness: 0.0, envMapIntensity: 0.35 });

  const brickBuff = pair(brickTexture({ base: [178, 150, 110], variance: 0.26, mortar: '#bdb6a8', seed: 8 }), { repeat: 1, normal: 2.8 });
  register('brick-buff', { ...brickBuff, roughness: 0.9, metalness: 0.0, envMapIntensity: 0.35 });

  const brickGrey = pair(brickTexture({ base: [136, 130, 122], variance: 0.2, mortar: '#a7a29a', seed: 14 }), { repeat: 1, normal: 2.6 });
  register('brick-grey', { ...brickGrey, roughness: 0.9, metalness: 0.0, envMapIntensity: 0.35 });

  const stucco = pair(renderTexture([204, 195, 178], 7), { repeat: 1, normal: 1.1 });
  register('render', { ...stucco, roughness: 0.88, metalness: 0.0, envMapIntensity: 0.4 });

  const ivory = pair(renderTexture([226, 223, 214], 9), { repeat: 1, normal: 0.9 });
  register('render-ivory', { ...ivory, roughness: 0.72, metalness: 0.02, envMapIntensity: 0.55 });

  const concrete = pair(concreteTexture(13), { repeat: 1, normal: 1.2 });
  register('concrete', { ...concrete, roughness: 0.88, metalness: 0.0, envMapIntensity: 0.4 });

  const portland = pair(stoneTexture(), { repeat: 1, normal: 1.5 });
  register('stone', { ...portland, roughness: 0.74, metalness: 0.02, envMapIntensity: 0.5 });

  const steel = pair(metalTexture('#4c525a', 41), { repeat: 1, normal: 0.6, anisotropyScale: 0.5 });
  register('metal', { ...steel, roughness: 0.42, metalness: 0.85, envMapIntensity: 1.1 });

  const darkSteel = pair(metalTexture('#23272c', 43), { repeat: 1, normal: 0.6, anisotropyScale: 0.5 });
  register('metal-dark', { ...darkSteel, roughness: 0.36, metalness: 0.9, envMapIntensity: 1.25 });

  const brushed = pair(metalTexture('#9aa1a8', 45), { repeat: 1, normal: 0.5, anisotropyScale: 0.5 });
  register('metal-bright', { ...brushed, roughness: 0.28, metalness: 1.0, envMapIntensity: 1.4 });

  const glass = pair(glassTexture(), { repeat: 1, normal: 0, rough: false });
  register('glass', {
    ...glass, roughness: 0.08, metalness: 0.22, envMapIntensity: 1.7, color: 0xffffff
  });

  // Interior glazing, seen through the entrance doors and the shopfronts. A
  // separate CanvasTexture from the same canvas, so its repeat is independent.
  const interior = new THREE.CanvasTexture(glass.map.image);
  interior.wrapS = interior.wrapT = THREE.RepeatWrapping;
  interior.colorSpace = THREE.SRGBColorSpace;
  interior.anisotropy = glass.map.anisotropy;
  textures.push(interior);
  register('glass-dark', {
    map: interior, roughness: 0.12, metalness: 0.3, envMapIntensity: 1.0, color: 0x6d7c88
  });

  const oak = pair(timberTexture(), { repeat: 1, normal: 1.0 });
  register('timber', { ...oak, roughness: 0.62, metalness: 0.02, envMapIntensity: 0.45 });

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

  const contact = texture(blotTexture(), 1);
  textures.push(contact);
  const contactMaterial = new THREE.MeshBasicMaterial({
    map: contact, transparent: true, depthWrite: false, opacity: 0.55,
    color: 0x0a1018, blending: THREE.NormalBlending, polygonOffset: true, polygonOffsetFactor: -2
  });

  const env = createEnvironment(renderer);
  return {
    materials,
    contactMaterial,
    /// The prefiltered sky. `scene.environment` wants the render target's
    /// texture; the target itself is released in dispose().
    environment: env.target.texture,
    sky: env.sky,
    sunDirection: env.sunDirection,
    /// Everything created outside the scene graph is released here. The manager
    /// disposes the scene graph's own materials and the canvases they hold; the
    /// prefiltered sky is a render target and has to be freed by hand.
    dispose() {
      for (const t of textures) t.dispose();
      env.sky.dispose();
      env.target.dispose();
      env.pmrem.dispose();
    }
  };
}

/// The scene's lighting environment: one equirectangular sky, prefiltered into
/// a roughness-aware specular map. Glass and metal then reflect a real sky and
/// a real ground instead of a flat colour, and every standard material picks up
/// a physically plausible ambient term.
function createEnvironment(renderer) {
  const azimuth = Math.PI * 0.62;
  const elevation = Math.PI * 0.19; // about 34°, a low late-afternoon London sun
  const sky = skyTexture(azimuth, elevation);
  const pmrem = new THREE.PMREMGenerator(renderer);
  pmrem.compileEquirectangularShader();
  const target = pmrem.fromEquirectangular(sky);
  const sunDirection = new THREE.Vector3(
    Math.cos(elevation) * Math.sin(azimuth),
    Math.sin(elevation),
    Math.cos(elevation) * Math.cos(azimuth)
  ).normalize();
  return { texture: target.texture, target, pmrem, sky, sunDirection };
}
