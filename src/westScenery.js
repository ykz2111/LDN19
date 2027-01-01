import * as THREE from 'three';
import {canvasTexture, fitText, drawRoundel} from './interiorKit.js';

// Shared scenery for the west-London sites: the authored roof shells, foliage,
// water and sign artwork the three districts reuse. Everything here is built
// once per site and shares the existing material set, so a park, a station and
// a terminal still cost only a handful of draw calls.

// ---------------------------------------------------------------- roof shells

/// A vaulted roof sheet over an x-wide, s-deep hall. `bays` folds the section
/// into a wave, the way the Terminal 5 shell lifts between its spine beams.
export function roofShell({width, depth, bays = 1, base = 14, rise = 2.6, fall = 0, glaze = 0}) {
  const xs = 48, ss = 6;
  const positions = [], normals = [], uvs = [], indices = [];
  const height = x => {
    const u = x / (width / 2);
    // A cosine fold keeps the ridges smooth; the square root only trims the
    // outermost half bay so the edge meets the glazing line.
    return base + rise * (bays === 1 ? Math.cos(u * Math.PI / 2) : .5 + .5 * Math.cos(u * Math.PI * bays));
  };
  for (let j = 0; j <= ss; j++) {
    const s = depth * j / ss;
    const sag = fall * (1 - Math.cos(Math.PI * j / ss)) / 2;
    for (let i = 0; i <= xs; i++) {
      const x = -width / 2 + width * i / xs;
      positions.push(x, height(x) - sag, -s);
      uvs.push(x, s);
    }
  }
  for (let j = 0; j < ss; j++) {
    for (let i = 0; i < xs; i++) {
      const a = j * (xs + 1) + i, b = a + 1, c = a + xs + 1, d = c + 1;
      indices.push(a, c, b, b, c, d);
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  geometry.computeBoundingSphere();
  return geometry;
}

/// Ceiling soffit for a hall: white steel above, with the folded underside
/// and glazed clerestory strips the terminal lighting plan relies on.
export function roofShellMesh(surfaces, options) {
  const material = new THREE.MeshStandardMaterial({
    color: 0xf1f2ee, roughness: .58, metalness: .16, envMapIntensity: .85,
    side: THREE.DoubleSide, dithering: true
  });
  const mesh = new THREE.Mesh(roofShell(options), material);
  return mesh;
}

/// A thin, additive sheet used for daylight shafts and lamp pools. One
/// texture, one draw call per site; it never writes depth.
export function glowSheet(surfaces, {x = 0, y = 2, s = 0, w = 6, h = 8, rotation = 0, rx = 0, colour = 0xfff3d8, opacity = .22}) {
  const map = surfaces?.glow ?? null;
  const material = new THREE.MeshBasicMaterial({
    map, color: colour, transparent: true, opacity, depthWrite: false,
    blending: THREE.AdditiveBlending, toneMapped: false, fog: false, side: THREE.DoubleSide
  });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), material);
  mesh.position.set(x, y, -s);
  mesh.rotation.set(rx, rotation, 0, 'YXZ');
  return mesh;
}

// -------------------------------------------------------------------- foliage

const CROWN_TONES = [0x3f6440, 0x4d7146, 0x35543a, 0x597b4a, 0x2f4a35, 0x6a7f45];

/// Trunks and crowns in two instanced batches. `items` carry position, height
/// and a rotation seed so a stand of trees never repeats its silhouette.
export function foliage(items = [], {trunk = 0x5a4535, crownScale = 1} = {}) {
  const group = new THREE.Group();
  if (!items.length) return group;
  const trunkMesh = new THREE.InstancedMesh(
    new THREE.CylinderGeometry(.5, .82, 1, 7, 1),
    new THREE.MeshStandardMaterial({color: trunk, roughness: .94, metalness: 0, envMapIntensity: .3}),
    items.length
  );
  const crownMesh = new THREE.InstancedMesh(
    new THREE.IcosahedronGeometry(1, 1),
    new THREE.MeshStandardMaterial({color: 0xffffff, roughness: .93, metalness: 0, flatShading: true, envMapIntensity: .35}),
    items.length * 3
  );
  const dummy = new THREE.Object3D(), colour = new THREE.Color();
  let crown = 0;
  items.forEach((item, i) => {
    const h = item.height ?? 7, lean = ((i % 7) - 3) * .022;
    dummy.position.set(item.x, h / 2, -(item.s));
    dummy.rotation.set(lean, (i % 11) * .57, lean * .7);
    dummy.scale.set(.46 + h * .028, h, .46 + h * .028);
    dummy.updateMatrix();
    trunkMesh.setMatrixAt(i, dummy.matrix);
    for (let b = 0; b < 3; b++) {
      const a = b * 2.2 + i * 1.7;
      const r = crownScale * h * (b === 0 ? .34 : .26);
      dummy.position.set(
        item.x + Math.cos(a) * h * .07 * b,
        h * (b === 0 ? .78 : .62) + Math.sin(a) * .6,
        -item.s + Math.sin(a) * h * .06 * b
      );
      dummy.rotation.set(a * .3, a, a * .2);
      dummy.scale.set(r * 1.25, r, r * 1.2);
      dummy.updateMatrix();
      crownMesh.setMatrixAt(crown, dummy.matrix);
      colour.setHex(item.tone ?? CROWN_TONES[(i + b) % CROWN_TONES.length]);
      crownMesh.setColorAt(crown, colour);
      crown++;
    }
  });
  for (const mesh of [trunkMesh, crownMesh]) {
    mesh.instanceMatrix.setUsage(THREE.StaticDrawUsage);
    if (mesh.instanceColor) mesh.instanceColor.setUsage(THREE.StaticDrawUsage);
    mesh.computeBoundingSphere();
    group.add(mesh);
  }
  return group;
}

// ---------------------------------------------------------------------- water

/// Still water with an environment response: the pond at Northwick Park, and
/// the shallow troughs along the footpath that catch the same sky.
export function waterSurface({cx, cs, width, depth, y = .04, colour = 0x39463f, roughness = .08}) {
  const material = new THREE.MeshStandardMaterial({
    color: colour, roughness, metalness: .32, envMapIntensity: 1.35, dithering: true
  });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(width, depth, 1, 1), material);
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.set(cx, y, -cs);
  mesh.name = 'west-water';
  return mesh;
}

// --------------------------------------------------------------- sign artwork

const SANS = 'Arial, "Helvetica Neue", sans-serif';

/// TfL roundel on a pylon or a station fascia.
export function roundelSign(name, {width = 5, height = 2.1, bg = '#0f1c66', paper = '#f4f2ea'} = {}) {
  return canvasTexture(768, 320, (g, w, h) => {
    g.fillStyle = paper;
    g.fillRect(0, 0, w, h);
    drawRoundel(g, w / 2, h / 2, h * .34, name, bg);
  });
}

/// A fascia wordmark: terminal names, campus titles, operators.
export function wordmark(text, {sub = '', bg = '#1d2b4d', ink = '#f4f2ea', accent = null, ratio = 4} = {}) {
  return canvasTexture(1024, 1024 / ratio, (g, w, h) => {
    g.fillStyle = bg;
    g.fillRect(0, 0, w, h);
    if (accent) {
      g.fillStyle = accent;
      g.fillRect(0, h - Math.max(4, h * .06), w, Math.max(4, h * .06));
    }
    fitText(g, text, w / 2, sub ? h * .42 : h * .5, w * .9, Math.round(h * (sub ? .4 : .52)), ink, 700);
    if (sub) fitText(g, sub, w / 2, h * .74, w * .86, Math.round(h * .19), ink === '#f4f2ea' ? '#c9d3e0' : ink, 500);
  });
}

/// A live-looking departures or arrivals board, rows of [time, place, state].
export function flightBoard(rows, {header = 'DEPARTURES', bg = '#101620', ink = '#e8eef6', ratio = 3.2} = {}) {
  return canvasTexture(1024, 1024 / ratio, (g, w, h) => {
    g.fillStyle = bg;
    g.fillRect(0, 0, w, h);
    g.fillStyle = '#f4c542';
    fitText(g, header, 34, 46, w * .55, 34, '#f4c542', 700, 'left');
    g.fillStyle = '#33414f';
    g.fillRect(34, 72, w - 68, 3);
    rows.forEach((row, i) => {
      const y = 118 + i * 78;
      fitText(g, row[0], 34, y, 150, 34, row[3] ?? '#f4c542', 700, 'left');
      fitText(g, row[1], 210, y, w * .46, 34, ink, 600, 'left');
      fitText(g, row[2], w - 34, y, w * .3, 30, row[4] ?? '#9fb1c4', 600, 'right');
    });
  });
}

/// A wayfinding band: arrow, destination and mode, in the terminal's own
/// signage grammar rather than a plain caption.
export function wayfinding(text, {bg = '#0b3b78', ink = '#ffffff', arrow = '→', mode = '', ratio = 6} = {}) {
  return canvasTexture(1024, 1024 / ratio, (g, w, h) => {
    g.fillStyle = bg;
    g.fillRect(0, 0, w, h);
    g.fillStyle = ink;
    g.fillRect(0, h - Math.max(3, h * .05), w, Math.max(3, h * .05));
    if (arrow) fitText(g, arrow, 38, h * .48, 110, Math.round(h * .62), ink, 700, 'left');
    const left=arrow?165:42;
    fitText(g,text,left,h*.47,w-left-(mode?w*.32:40),Math.round(h*.44),ink,700,'left');
    if (mode) fitText(g, mode, w - 34, h * .48, w * .26, Math.round(h * .3), ink, 500, 'right');
  });
}

/// A printed poster or a studio call sheet, for the campus and station walls.
export function poster(title, sub, {bg = '#e7e5dc', ink = '#1d2f45', accent = '#a4392f', ratio = 1.6} = {}) {
  return canvasTexture(640, 640 / ratio, (g, w, h) => {
    g.fillStyle = bg;
    g.fillRect(0, 0, w, h);
    g.fillStyle = accent;
    g.fillRect(28, 28, 10, h - 56);
    fitText(g, title, 58, h * .3, w * .8, Math.round(h * .2), ink, 800, 'left');
    fitText(g, sub, 58, h * .52, w * .8, Math.round(h * .1), '#41556b', 500, 'left');
    g.fillStyle = '#b9b6aa';
    g.fillRect(58, h * .62, w * .7, 3);
    fitText(g, 'HARROW   /   ARTS & MEDIA', 58, h * .76, w * .8, Math.round(h * .075), '#516075', 700, 'left');
  });
}

/// A plain deck of small wayfinding lines (plinth captions, room names).
export function label(text, {bg = '#132a3d', ink = '#f2f1e8', ratio = 5} = {}) {
  return canvasTexture(512, 512 / ratio, (g, w, h) => {
    g.fillStyle = bg;
    g.fillRect(0, 0, w, h);
    fitText(g, text, w / 2, h / 2, w * .92, Math.round(h * .42), ink, 700);
  });
}

/// A framed notice, park board or room directory: a heading and a short list.
export function board(title, lines = [], {bg = '#1d4b34', ink = '#f3efe3', accent = '#f0c75e', ratio = 1.45} = {}) {
  return canvasTexture(768, Math.round(768 / ratio), (g, w, h) => {
    g.fillStyle = bg;
    g.fillRect(0, 0, w, h);
    g.fillStyle = accent;
    g.fillRect(0, 0, w, Math.max(6, h * .028));
    g.fillRect(36, h * .19, w - 72, 3);
    fitText(g, title, 36, h * .12, w - 72, Math.round(h * .082), ink, 800, 'left');
    const rows = Math.max(1, lines.length), top = h * .25, step = (h * .69) / rows;
    lines.forEach((line, i) => {
      fitText(g, line, 38, top + step * (i + .42), w - 76,
        Math.round(Math.min(h * .062, step * .62)), ink, 600, 'left');
    });
  });
}

/// A concourse clock: black bezel, white dial, 10:09 hands and a small label.
export function clockFace(labelText = '', {bg = '#f6f3ea', ink = '#1d2630', bezel = '#1b2026'} = {}) {
  return canvasTexture(256, 256, (g, w, h) => {
    const r = w * .43, cx = w / 2, cy = h / 2;
    g.fillStyle = bezel;
    g.beginPath(); g.arc(cx, cy, r + 9, 0, Math.PI * 2); g.fill();
    g.fillStyle = bg;
    g.beginPath(); g.arc(cx, cy, r, 0, Math.PI * 2); g.fill();
    for (let i = 0; i < 12; i++) {
      const a = i * Math.PI / 6;
      g.strokeStyle = ink;
      g.lineWidth = i % 3 === 0 ? 6 : 3;
      g.beginPath();
      g.moveTo(cx + Math.sin(a) * r * .8, cy - Math.cos(a) * r * .8);
      g.lineTo(cx + Math.sin(a) * r * .92, cy - Math.cos(a) * r * .92);
      g.stroke();
    }
    g.strokeStyle = ink; g.lineCap = 'round';
    g.lineWidth = 7;
    g.beginPath(); g.moveTo(cx, cy);
    g.lineTo(cx + Math.sin(-Math.PI * 1.2) * r * .46, cy - Math.cos(-Math.PI * 1.2) * r * .46);
    g.stroke();
    g.lineWidth = 4;
    g.beginPath(); g.moveTo(cx, cy);
    g.lineTo(cx + Math.sin(Math.PI * .1) * r * .7, cy - Math.cos(Math.PI * .1) * r * .7);
    g.stroke();
    g.fillStyle = ink; g.beginPath(); g.arc(cx, cy, 6, 0, Math.PI * 2); g.fill();
    if (labelText) fitText(g, labelText, cx, cy + r * .56, r * 1.15, 19, ink, 700);
  });
}

export const SIGNS = {SANS};

