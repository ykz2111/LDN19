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

/// Authored resolution, as a multiplier on every tile size. createSurfaces()
/// lowers it on a touch device before any canvas is drawn, so a phone pays for
/// the smaller bitmap instead of drawing 1024 px and then discarding most of it.
let RES = 1;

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
  map.anisotropy = 4;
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
      data[i] = ((dx / length) * 0.5 + 0.5) * 255;
      data[i + 1] = ((dy / length) * 0.5 + 0.5) * 255;
      data[i + 2] = ((1 / length) * 0.5 + 0.5) * 255;
      data[i + 3] = 255;
    }
  }
  target.putImageData(image, 0, 0);
  return texture(out, 1, false);
}

/// Roughness derived from the height field, not the colour: a recessed joint
/// holds grime and grips the sole, while a flag worn smooth by foot traffic
/// takes a faint sheen. The map multiplies the material's roughness, so it is
/// drawn across the top of its range and only dips where the stone is polished.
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
  for (let i = 0; i < height.length; i += 4) {
    const up = height[i] / 255;
    const grime = 1 - up;
    const dirt = tone ? 1 - tone[i] / 255 : 0.35;
    const value = 202 + grime * 34 + dirt * 12 + (random() - 0.5) * 9;
    image.data[i] = image.data[i + 1] = image.data[i + 2] = Math.max(0, Math.min(255, value));
    image.data[i + 3] = 255;
  }
  target.putImageData(image, 0, 0);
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
function pavingTexture(columns = 3, rows = 4) {
  const size = tile(1024), { albedo, height, a, h } = surface(size);
  const random = rng(11);
  const cw = size / columns, ch = size / rows;
  // 3 mm joint at 900 mm, and a lip of shadow where the sawn edge meets it.
  const joint = Math.max(2, size * 0.0034);
  const lip = Math.max(1, size * 0.0035);
  a.fillStyle = '#55585d';
  a.fillRect(0, 0, size, size);
  h.fillStyle = '#383838';
  h.fillRect(0, 0, size, size);
  for (let row = 0; row < rows; row++) {
    const offset = (row % 2) * cw * 0.5;
    for (let col = -1; col <= columns; col++) {
      const x = col * cw + offset, y = row * ch;
      const tone = 148 + Math.round(random() * 38);
      const warm = random() * 9;
      a.fillStyle = `rgb(${tone + warm},${tone + 1},${tone - 2})`;
      a.fillRect(x + joint, y + joint, cw - joint * 2, ch - joint * 2);
      const face = 188 - Math.round(random() * 24);
      h.fillStyle = `rgb(${face},${face},${face})`;
      h.fillRect(x + joint, y + joint, cw - joint * 2, ch - joint * 2);

      // The flag is very slightly domed: shadow inside its edge, a soft light
      // along the top-left arris. This one detail is what stops a tiled floor
      // reading as printed wallpaper.
      a.strokeStyle = 'rgba(26,28,31,.34)';
      a.lineWidth = lip;
      a.strokeRect(x + joint + lip, y + joint + lip, cw - joint * 2 - lip * 2, ch - joint * 2 - lip * 2);
      a.strokeStyle = 'rgba(255,255,250,.13)';
      a.lineWidth = Math.max(1, lip * 0.6);
      a.beginPath();
      a.moveTo(x + joint + lip * 2, y + ch - joint - lip * 2);
      a.lineTo(x + joint + lip * 2, y + joint + lip * 2);
      a.lineTo(x + cw - joint - lip * 2, y + joint + lip * 2);
      a.stroke();

      // Flamed grain, darker mineral flecks and the odd pale quartz.
      for (let i = 0; i < 46; i++) {
        const px = x + joint + random() * (cw - joint * 2), py = y + joint + random() * (ch - joint * 2);
        a.fillStyle = random() < 0.5 ? 'rgba(66,68,74,.26)' : 'rgba(245,245,240,.22)';
        a.fillRect(px, py, 1 + random() * 2, 1 + random() * 2);
        h.fillStyle = random() < 0.5 ? 'rgba(255,255,255,.20)' : 'rgba(0,0,0,.20)';
        h.fillRect(px, py, 1 + random() * 2, 1 + random() * 2);
      }
    }
  }
  // Quarry tone drift and the damp, trodden patina that settles on a pavement.
  blotch(a, size, 46, 4, { dark: 0.13, light: 0.08, min: 0.05, max: 0.2 });
  grain(a, size, 26000, 0.045, 4);
  grain(a, size, 9000, 0.03, 9, true);
  return { albedo, height };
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
  return { albedo, height };
}

// ---------------------------------------------------------------- masonry

/// London stock brickwork: 215 × 65 mm bricks with a 10 mm recessed mortar
/// joint, drawn as a 1 m² tile so ExtrudeGeometry's metre-scaled UVs line up
/// without any per-face work.
function brickTexture({ base, variance, mortar, soot = 0.06, seed = 5 }) {
  const size = tile(1024), { albedo, height, a, h } = surface(size);
  const random = rng(seed);
  // 1 texture unit = 1 m, so 1024 px = 1 m: a brick is 230 × 67 px, a course 77 px.
  const brickW = size * 0.225, brickH = size * 0.075, joint = size * 0.011;
  a.fillStyle = mortar;
  a.fillRect(0, 0, size, size);
  h.fillStyle = '#545454';
  h.fillRect(0, 0, size, size);
  for (let row = 0; row * brickH < size; row++) {
    const y = row * brickH;
    const offset = (row % 2) * brickW * 0.5;
    for (let col = -1; col * brickW + offset < size; col++) {
      const x = col * brickW + offset;
      const shade = 1 + (random() - 0.5) * variance;
      a.fillStyle = `rgb(${Math.round(base[0] * shade)},${Math.round(base[1] * shade)},${Math.round(base[2] * shade)})`;
      a.fillRect(x + joint, y + joint, brickW - joint * 2, brickH - joint * 2);
      const face = 198 - Math.round(random() * 20);
      h.fillStyle = `rgb(${face},${face},${face})`;
      h.fillRect(x + joint, y + joint, brickW - joint * 2, brickH - joint * 2);

      // Each brick is a pressed clay box a few millimetres proud of its mortar,
      // so it carries a shadow under its lower arris and a lit edge above.
      a.fillStyle = 'rgba(30,26,22,.20)';
      a.fillRect(x + joint, y + brickH - joint - 2, brickW - joint * 2, 2);
      a.fillStyle = 'rgba(255,250,240,.10)';
      a.fillRect(x + joint, y + joint, brickW - joint * 2, 1.4);
    }
  }
  // Brick faces are never flat: a soft mottle over the whole field, then grime
  // washing down the wall from above.
  blotch(a, size, 34, seed + 3, { dark: 0.13, light: 0.09, min: 0.02, max: 0.09 });
  blotch(h, size, 26, seed + 4, { dark: 0.1, light: 0.08, min: 0.02, max: 0.08 });
  a.fillStyle = `rgba(38,34,30,${soot})`;
  a.fillRect(0, 0, size, size * 0.06);
  grain(a, size, 26000, 0.05, seed + 12);
  return { albedo, height };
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

/// Window glazing: a sky reflection gradient and the interior blind behind it.
/// Tinted per window by the instance colour, so a façade reads as dozens of
/// separately furnished rooms rather than one repeated pane.
function glassTexture() {
  const size = tile(512), element = canvas(size);
  const g = element.getContext('2d');
  const sky = g.createLinearGradient(0, 0, 0, size);
  sky.addColorStop(0, '#b9d7ee');
  sky.addColorStop(0.34, '#7fa5c4');
  sky.addColorStop(0.62, '#41586d');
  sky.addColorStop(1, '#26333f');
  g.fillStyle = sky;
  g.fillRect(0, 0, size, size);
  // The pale smear where a building opposite catches in the pane, and a second
  // narrower one where the sky is reflected at a steeper angle.
  const sheen = g.createLinearGradient(0, size, size, 0);
  sheen.addColorStop(0, 'rgba(255,255,255,0)');
  sheen.addColorStop(0.48, 'rgba(255,255,255,.30)');
  sheen.addColorStop(0.6, 'rgba(255,255,255,.02)');
  g.fillStyle = sheen;
  g.fillRect(0, 0, size, size);
  const second = g.createLinearGradient(size, 0, size * 0.4, 0);
  second.addColorStop(0, 'rgba(214,230,244,.20)');
  second.addColorStop(0.55, 'rgba(214,230,244,0)');
  g.fillStyle = second;
  g.fillRect(0, 0, size, size);
  // Blinds at slightly different heights, as in the reference elevations.
  const random = rng(23);
  g.fillStyle = 'rgba(214,205,188,.5)';
  g.fillRect(0, size * (0.12 + random() * 0.3), size, size * 0.16);
  // The reveal: the frame casts a soft shadow onto the pane on three sides.
  const reveal = g.createLinearGradient(0, 0, 0, size * 0.09);
  reveal.addColorStop(0, 'rgba(18,28,36,.55)');
  reveal.addColorStop(1, 'rgba(18,28,36,0)');
  g.fillStyle = reveal;
  g.fillRect(0, 0, size, size * 0.09);
  const side = Math.max(2, size * 0.008);
  g.fillStyle = 'rgba(30,44,54,.42)';
  g.fillRect(0, 0, side, size);
  g.fillRect(size - side, 0, side, size);
  g.fillRect(0, 0, size, side);
  g.fillRect(0, size - side, size, side);
  g.fillRect(size / 2 - side * 0.5, 0, side, size);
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

/// Pale timber-effect room flooring: narrow boards, fine grain and recessed seams.
function woodFloorTexture() {
  const size = tile(1024), { albedo, height, a, h } = surface(size);
  const random = rng(83), board = size / 4;
  const seam = Math.max(2, size * 0.0028);
  a.fillStyle = '#a89375';
  a.fillRect(0, 0, size, size);
  h.fillStyle = '#6f6f6f';
  h.fillRect(0, 0, size, size);
  for (let col = 0; col < 4; col++) {
    const shade = Math.round(176 + random() * 26);
    a.fillStyle = `rgb(${shade},${Math.round(shade * 0.91)},${Math.round(shade * 0.78)})`;
    a.fillRect(col * board + seam, seam, board - seam * 2, size - seam * 2);
    h.fillStyle = '#b8b8b8';
    h.fillRect(col * board + seam, seam, board - seam * 2, size - seam * 2);
    for (let i = 0; i < 70; i++) {
      const y = random() * size;
      a.strokeStyle = random() < 0.5 ? 'rgba(94,67,42,.12)' : 'rgba(255,246,225,.17)';
      a.lineWidth = 0.6 + random() * 1.6;
      a.beginPath();
      a.moveTo(col * board + seam * 2, y);
      a.bezierCurveTo(col * board + board * 0.3, y - 3, col * board + board * 0.7, y + 3, col * board + board - seam * 2, y);
      a.stroke();
    }
    // Butt joints across the boards, staggered from column to column, each with
    // the dark line and the tiny bevel a real plank edge shows.
    const joints = 2;
    for (let j = 0; j < joints; j++) {
      const y = ((j + 0.3 + random() * 0.4) / joints) * size + col * size * 0.17;
      const yy = ((y % size) + size) % size;
      a.fillStyle = 'rgba(80,64,48,.42)';
      a.fillRect(col * board + seam, yy, board - seam * 2, seam);
      h.fillStyle = '#575757';
      h.fillRect(col * board + seam, yy, board - seam * 2, seam);
    }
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
  a.fillStyle = 'rgba(87,72,55,.26)';
  a.fillRect(0, 0, size, seam);
  h.fillStyle = '#565656';
  h.fillRect(0, 0, size, seam);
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
    h.fillStyle = light ? '#a2a2a2' : '#686868';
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
      const alpha = Math.min(96, Math.max(0, (n - 0.44) * 260));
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

/// An equirectangular London sky: high blue, a bank of cumulus on the horizon,
/// and a warm sun disc placed where the directional light sits.
function skyTexture(sunAzimuth, sunElevation) {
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
    const cloud = g.createRadialGradient(x, y, 0, x, y, r);
    cloud.addColorStop(0, `rgba(255,255,255,${(0.30 * shade).toFixed(3)})`);
    cloud.addColorStop(0.55, `rgba(238,242,246,${(0.20 * shade).toFixed(3)})`);
    cloud.addColorStop(1, 'rgba(226,232,238,0)');
    g.fillStyle = cloud;
    g.beginPath();
    g.ellipse(x, y, r, r * flatten, 0, 0, 6.28);
    g.fill();
  }
  // Underlit cloud bases.
  for (let i = 0; i < 110; i++) {
    const x = random() * width, y = height * (0.34 + random() * 0.16), r = width * (0.02 + random() * 0.08);
    const cloud = g.createRadialGradient(x, y, 0, x, y, r);
    cloud.addColorStop(0, 'rgba(150,158,166,.20)');
    cloud.addColorStop(1, 'rgba(150,158,166,0)');
    g.fillStyle = cloud;
    g.beginPath();
    g.ellipse(x, y, r, r * 0.26, 0, 0, 6.28);
    g.fill();
  }

  // Haze: the horizon band that makes a city sit in its air rather than on a
  // backdrop, and the thing a fog colour has to agree with.
  const haze = g.createLinearGradient(0, height * 0.43, 0, height * 0.56);
  haze.addColorStop(0, 'rgba(214,224,230,0)');
  haze.addColorStop(0.62, 'rgba(214,224,230,.42)');
  haze.addColorStop(1, 'rgba(190,200,206,.12)');
  g.fillStyle = haze;
  g.fillRect(0, height * 0.43, width, height * 0.14);

  // Sun disc and its glow, at the light's azimuth and elevation.
  const sunX = ((sunAzimuth / (Math.PI * 2)) % 1 + 1) % 1 * width;
  const sunY = (0.5 - sunElevation / Math.PI) * height;
  const glowRadius = width * 0.12;
  const glow = g.createRadialGradient(sunX, sunY, 0, sunX, sunY, glowRadius);
  glow.addColorStop(0, 'rgba(255,248,226,.95)');
  glow.addColorStop(0.08, 'rgba(255,244,214,.55)');
  glow.addColorStop(0.4, 'rgba(255,238,206,.16)');
  glow.addColorStop(1, 'rgba(255,238,206,0)');
  g.fillStyle = glow;
  g.fillRect(0, 0, width, height);
  g.fillStyle = 'rgba(255,253,244,1)';
  g.beginPath();
  g.arc(sunX, sunY, width * 0.007, 0, 6.28);
  g.fill();

  const map = texture(element, 1);
  map.mapping = THREE.EquirectangularReflectionMapping;
  return map;
}

/// An equirectangular night sky over Wembley. No true black: the sodium glow of
/// the surrounding city lifts the horizon into a warm brown haze, the cloud deck
/// is lit from beneath by it, and the zenith stays a deep blue with a scatter of
/// stars between the weather.
function nightSkyTexture(moonAzimuth, moonElevation) {
  const width = tile(2048), height = Math.round(width / 2), element = canvas(width, height);
  const g = element.getContext('2d');
  const sky = g.createLinearGradient(0, 0, 0, height);
  sky.addColorStop(0, '#04070f');
  sky.addColorStop(0.3, '#08111f');
  sky.addColorStop(0.42, '#111f33');
  sky.addColorStop(0.48, '#26303f');
  sky.addColorStop(0.505, '#4a3a2c');
  sky.addColorStop(0.56, '#1d1b1b');
  sky.addColorStop(1, '#0a0a0c');
  g.fillStyle = sky;
  g.fillRect(0, 0, width, height);

  const random = rng(409);
  // Stars, thinning out toward the haze of the horizon.
  for (let i = 0; i < 500; i++) {
    const y = height * Math.pow(random(), 1.4) * 0.4;
    const x = random() * width;
    const brightness = (0.12 + random() * 0.5) * (1 - y / (height * 0.42));
    g.fillStyle = `rgba(226,236,255,${brightness.toFixed(3)})`;
    g.fillRect(x, y, random() < 0.15 ? 2 : 1, random() < 0.15 ? 2 : 1);
  }

  // The cloud deck, orange-lit underneath by the streets and the stadium.
  for (let i = 0; i < 240; i++) {
    const x = random() * width;
    const y = height * (0.24 + Math.pow(random(), 0.7) * 0.26);
    const r = width * (0.015 + random() * 0.075);
    const cloud = g.createRadialGradient(x, y, 0, x, y, r);
    const warm = 0.4 + (y / height - 0.24) * 2.2;
    cloud.addColorStop(0, `rgba(96,84,72,${(0.10 + warm * 0.12).toFixed(3)})`);
    cloud.addColorStop(0.6, `rgba(66,60,56,${(0.08 + warm * 0.06).toFixed(3)})`);
    cloud.addColorStop(1, 'rgba(40,44,52,0)');
    g.fillStyle = cloud;
    g.beginPath();
    g.ellipse(x, y, r, r * (0.24 + random() * 0.22), 0, 0, 6.28);
    g.fill();
  }

  // The glow of the city along the horizon.
  const haze = g.createLinearGradient(0, height * 0.44, 0, height * 0.53);
  haze.addColorStop(0, 'rgba(120,84,48,0)');
  haze.addColorStop(0.7, 'rgba(150,98,52,.30)');
  haze.addColorStop(1, 'rgba(84,62,44,.12)');
  g.fillStyle = haze;
  g.fillRect(0, height * 0.44, width, height * 0.09);

  // The moon, low and cold, with its halo.
  const moonX = ((moonAzimuth / (Math.PI * 2)) % 1 + 1) % 1 * width;
  const moonY = (0.5 - moonElevation / Math.PI) * height;
  const halo = g.createRadialGradient(moonX, moonY, 0, moonX, moonY, width * 0.07);
  halo.addColorStop(0, 'rgba(226,236,255,.55)');
  halo.addColorStop(0.18, 'rgba(200,216,244,.20)');
  halo.addColorStop(1, 'rgba(180,200,235,0)');
  g.fillStyle = halo;
  g.fillRect(0, 0, width, height);
  g.fillStyle = 'rgba(240,245,255,1)';
  g.beginPath();
  g.arc(moonX, moonY, width * 0.0062, 0, 6.28);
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
  const anisotropy = Math.min(16, renderer.capabilities.getMaxAnisotropy());
  // A phone pays for every texel twice: once in memory and once per sample. The
  // pattern survives half resolution at arm's length, so a touch device draws
  // every tile at half size — a quarter of the pixels to move, a quarter of the
  // memory, and the same paving underfoot.
  const lite = window.matchMedia?.('(any-pointer: coarse)').matches ?? false;
  RES = lite ? 0.5 : 1;
  const materials = {};
  const textures = [];

  function pair(surfaceData, { repeat = 1, normal = 2.2, rough = true, anisotropyScale = 1 } = {}) {
    const map = texture(surfaceData.albedo, repeat);
    map.anisotropy = Math.max(1, Math.round(anisotropy * anisotropyScale));
    textures.push(map);
    let normalMapTex = null, roughnessMap = null;
    if (surfaceData.height) {
      // A normal map carries slope, not colour, so it survives being drawn at
      // half the albedo's size: 142 px per metre still holds a 3 mm joint, and
      // the map costs a quarter of the memory.
      normalMapTex = normalMap(reduced(surfaceData.height, 512), normal);
      normalMapTex.repeat.set(repeat, repeat);
      normalMapTex.anisotropy = map.anisotropy;
      textures.push(normalMapTex);
    }
    if (rough && surfaceData.height) {
      roughnessMap = roughnessFrom(surfaceData.height, surfaceData.albedo);
      roughnessMap.repeat.set(repeat, repeat);
      roughnessMap.anisotropy = map.anisotropy;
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
  // The promenade itself: six flags across and four down at their true 600 ×
  // 900 mm proportion, so the tile is 3.6 m square and the eye has forty-eight
  // separately coloured slabs before the pattern comes round again.
  const floorSurface = pair(pavingTexture(6, 4), { repeat: 1, normal: 2.8 });
  register('paving-floor', {
    ...floorSurface, color: 0xffffff, roughness: 0.8, metalness: 0.02, envMapIntensity: 0.72,
    normalScale: new THREE.Vector2(0.7, 0.7)
  });

  const banding = pair(bandingTexture(), { repeat: 2, normal: 1.6 });
  register('banding', { ...banding, roughness: 0.82, metalness: 0.02, envMapIntensity: 0.45 });

  const asphalt = pair(asphaltTexture(), { repeat: 6, normal: 1.4 });
  register('asphalt', { ...asphalt, roughness: 0.95, metalness: 0.0, envMapIntensity: 0.3 });

  const granite = pair(pavingData, { repeat: 3, normal: 2.0 });
  register('granite', {
    ...granite, color: 0xd7d7d2, roughness: 0.72, metalness: 0.03, envMapIntensity: 0.62,
    normalScale: new THREE.Vector2(0.45, 0.45)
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
    ...glass, roughness: 0.045, metalness: 0.18, envMapIntensity: 1.85, color: 0xffffff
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

  // The lit pane behind a window at night. Invisible by day — zero opacity — and
  // switched on by the evening setting, which is why it lives in the shared
  // material set beside the glass it sits in front of.
  register('window-warm', {
    color: 0x241d15, emissive: 0xffc98a, emissiveIntensity: 0,
    transparent: true, opacity: 0, depthWrite: false, roughness: 0.9
  });
  register('window-cool', {
    color: 0x1b2027, emissive: 0xbcd6ff, emissiveIntensity: 0,
    transparent: true, opacity: 0, depthWrite: false, roughness: 0.9
  });

  const contact = texture(blotTexture(), 1);
  textures.push(contact);
  const contactMaterial = new THREE.MeshBasicMaterial({
    map: contact, transparent: true, depthWrite: false, opacity: 0.55,
    color: 0x0a1018, blending: THREE.NormalBlending, polygonOffset: true, polygonOffsetFactor: -2
  });

  // The damp layer over the promenade: a soft, dark, translucent patch that
  // settles the flags, the joints and the banding into one surface rather than
  // leaving a repeated tile running to the horizon.
  const damp = texture(dampTexture(), 1, false);
  damp.repeat.set(1600 / 64, 1600 / 64);
  textures.push(damp);
  const dampMaterial = new THREE.MeshBasicMaterial({
    map: damp, transparent: true, depthWrite: false,
    blending: THREE.NormalBlending, toneMapped: false
  });

  const env = createEnvironment(renderer);
  // The night environment is built the first time somebody asks for evening,
  // not at start-up: a second prefiltered sky is a real cost, and most visits to
  // the promenade happen in daylight.
  let nightEnv = null;
  function nightEnvironment() {
    if (!nightEnv) nightEnv = createEnvironment(renderer, true);
    return nightEnv;
  }

  const glow = glowTexture();
  textures.push(glow);

  return {
    materials,
    contactMaterial,
    dampMaterial,
    glow,
    /// The prefiltered sky. `scene.environment` wants the render target's
    /// texture; the target itself is released in dispose().
    environment: env.target.texture,
    sky: env.sky,
    sunDirection: env.sunDirection,
    nightEnvironment,
    /// Everything created outside the scene graph is released here. The manager
    /// disposes the scene graph's own materials and the canvases they hold; the
    /// prefiltered sky is a render target and has to be freed by hand.
    dispose() {
      for (const t of textures) t.dispose();
      env.sky.dispose();
      env.target.dispose();
      env.pmrem.dispose();
      if (nightEnv) {
        nightEnv.sky.dispose();
        nightEnv.target.dispose();
        nightEnv.pmrem.dispose();
        nightEnv = null;
      }
    }
  };
}

/// The scene's lighting environment: one equirectangular sky, prefiltered into
/// a roughness-aware specular map. Glass and metal then reflect a real sky and
/// a real ground instead of a flat colour, and every standard material picks up
/// a physically plausible ambient term.
function createEnvironment(renderer, night = false) {
  // Daylight from the west-north-west; at night the moon stands high in the
  // south-east and the city glow comes off the horizon instead.
  const azimuth = night ? Math.PI * 1.28 : Math.PI * 0.62;
  const elevation = night ? Math.PI * 0.4 : Math.PI * 0.19;
  const sky = night ? nightSkyTexture(azimuth, elevation) : skyTexture(azimuth, elevation);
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
