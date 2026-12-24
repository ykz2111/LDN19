import * as THREE from 'three';

// Walkable interiors for the four London Designer Outlet units modelled in the
// first row. No 2019 unit plans or fit-out photographs beyond the shopfronts
// were found, so every dimension is an estimate and every layout is an
// inferred, representative arrangement rather than a measured replica.
// See OUTLET.md for what the sources confirm and what they cannot.

export function furnishOutlet(id, ctx) {
  const { batch, solid, signFace, textTexture, group, S, w, d, h } = ctx;
  const wood = new THREE.MeshStandardMaterial({
    map: S.timber.map, normalMap: S.timber.normalMap, color: 0xc4a77d,
    roughness: 0.58, metalness: 0.02, envMapIntensity: 0.35
  });
  const dark = new THREE.MeshStandardMaterial({ color: 0x22262a, roughness: 0.55, metalness: 0.3 });
  const steel = S['metal-bright'];
  const glow = new THREE.MeshStandardMaterial({ color: 0xfff3da, emissive: 0xffd49a, emissiveIntensity: 1.25, roughness: 0.5 });
  const fabric = color => new THREE.MeshStandardMaterial({ color, roughness: 0.94 });
  const shirts = [fabric(0x3b5a7a), fabric(0xe8e4da), fabric(0xb93a3a), fabric(0x8a7a5a), fabric(0x2c2f33), fabric(0x5a7f6a)];

  function pendant(x, s) {
    batch.box(dark, x, h - 0.24, s, 0.03, 0.48, 0.03);
    batch.box(glow, x, h - 0.58, s, 0.18, 0.32, 0.18);
  }
  function chair(x, s, colour, back = 1) {
    const seat = fabric(colour);
    batch.box(seat, x, 0.45, s, 0.42, 0.06, 0.42);
    batch.box(seat, x, 0.73, s + back * 0.19, 0.42, 0.5, 0.06);
    batch.box(dark, x, 0.215, s, 0.08, 0.43, 0.08);
    batch.box(dark, x, 0.035, s, 0.36, 0.05, 0.36);
  }
  function table(x, s, tw, td, top = 0.74) {
    batch.box(wood, x, top, s, tw, 0.06, td);
    batch.box(dark, x, top / 2, s, Math.min(tw * 0.22, 0.14), top - 0.06, Math.min(td * 0.22, 0.14));
    batch.box(dark, x, 0.03, s, tw * 0.5, 0.05, td * 0.5);
  }
  function board(lines, bg, fg, accent, aspect = 4) {
    const H = 256, W = Math.max(200, Math.min(1024, Math.round(H * aspect)));
    return textTexture(W, H, (g, cw, ch) => {
      g.fillStyle = bg; g.fillRect(0, 0, cw, ch);
      g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillStyle = accent || fg;
      g.font = `bold ${Math.round(ch * 0.29)}px Arial`;
      g.fillText(lines[0], cw / 2, ch * 0.31, cw * 0.9);
      g.fillStyle = fg;
      g.font = `bold ${Math.round(ch * 0.145)}px Arial`;
      lines.slice(1).forEach((line, i) => g.fillText(line, cw / 2, ch * (0.64 + i * 0.19), cw * 0.92));
    });
  }

  if (id === 'outlet-wagamama') {
    const green = fabric(0x4f9440);
    const pale = fabric(0xe6e0d0);
    // Open kitchen and noodle pass along the back wall: an illustrative
    // canteen arrangement, not a measured Wagamama layout.
    batch.box(green, -w / 2 + 0.12, 1.8, d * 0.55, 0.06, 2.8, 3.8);
    batch.box(dark, 0, 0.45, d - 1.15, 8.6, 0.9, 0.85);
    batch.box(steel, 0, 0.93, d - 1.15, 8.8, 0.06, 0.95);
    batch.box(wood, 0, 1.5, d - 0.62, 7.4, 0.06, 0.36);
    batch.box(steel, 0, 2.58, d - 1.05, 7.6, 0.5, 0.95);
    batch.box(dark, 0, 2.31, d - 1.05, 7.2, 0.05, 0.7);
    for (const x of [-2.7, -1.35, 0, 1.35, 2.7]) {
      batch.box(steel, x, 1.11, d - 1.15, 0.34, 0.3, 0.34);
      batch.box(dark, x, 1.29, d - 1.15, 0.38, 0.05, 0.38);
    }
    for (const x of [-3.9, 3.9]) batch.box(pale, x, 1.14, d - 1.15, 0.36, 0.36, 0.36);
    solid(0, d - 1.05, 4.4, 0.62);
    signFace(group, board(['wagamama', 'NOODLES · RAMEN · RICE'], '#1b1f1d', '#e9f2e4', '#8fd27c', 4.6 / 0.52),
      0, 3.05, d - 0.04, 4.6, 0.52);
    signFace(group, board(['wagamama', 'ORDER AT THE PASS'], '#1b1f1d', '#e9f2e4', '#8fd27c', 3.6 / 0.8),
      -w / 2 + 0.09, 2.3, d * 0.42, 3.6, 0.8, Math.PI / 2);

    // Two rows of communal benches either side of a clear central aisle.
    for (const x of [-3.3, 3.3]) {
      for (const s of [3.9, 6.3]) {
        table(x, s, 3.6, 0.95, 0.74);
        for (const side of [-1, 1]) {
          batch.box(wood, x, 0.45, s + side * 0.83, 3.6, 0.07, 0.36);
          batch.box(dark, x - 1.5, 0.21, s + side * 0.83, 0.09, 0.42, 0.3);
          batch.box(dark, x + 1.5, 0.21, s + side * 0.83, 0.09, 0.42, 0.3);
        }
        solid(x, s, 1.95, 1.3);
        pendant(x - 0.9, s); pendant(x + 0.9, s);
      }
    }
    // Condiment station on the right-hand wall beside the entrance.
    batch.box(dark, w / 2 - 0.55, 0.45, 1.95, 0.55, 0.9, 1.1);
    batch.box(wood, w / 2 - 0.55, 0.93, 1.95, 0.62, 0.06, 1.18);
    for (const ds of [-0.3, 0, 0.3]) batch.box(pale, w / 2 - 0.6, 1.1, 1.95 + ds, 0.14, 0.24, 0.14);
    solid(w / 2 - 0.55, 1.95, 0.4, 0.65);
  }

  if (id === 'outlet-prezzo') {
    const burgundy = fabric(0x8c3a3a);
    const cream = fabric(0xd9c6a8);
    const bottles = [fabric(0x3f6b4a), fabric(0x8a5a2b), fabric(0xbfd3dd)];
    // Bar counter and bottle shelves on the back wall.
    batch.box(dark, 0, 0.45, d - 1.05, 6.6, 0.9, 0.8);
    batch.box(wood, 0, 0.93, d - 1.05, 6.8, 0.06, 0.9);
    for (const y of [1.32, 1.82, 2.32]) {
      batch.box(wood, 0, y, d - 0.22, 6.2, 0.05, 0.3);
      for (let i = 0; i < 12; i++) {
        batch.box(bottles[i % 3], -2.75 + i * 0.5, y + 0.18, d - 0.25, 0.13, 0.3, 0.13);
      }
    }
    solid(0, d - 0.95, 3.45, 0.65);
    signFace(group, board(['PREZZO', 'ITALIAN KITCHEN · PASTA · PIZZA'], '#552224', '#f6e9d5', '#e9b46a', 3.3 / 0.72),
      0, 2.98, d - 0.04, 3.3, 0.72);

    // Banquette and two tables down the left wall.
    batch.box(dark, -w / 2 + 0.6, 0.22, 4.9, 0.95, 0.44, 4.2);
    batch.box(burgundy, -w / 2 + 0.6, 0.47, 4.9, 1.0, 0.1, 4.2);
    batch.box(burgundy, -w / 2 + 0.2, 0.9, 4.9, 0.18, 0.86, 4.2);
    solid(-w / 2 + 0.6, 4.9, 0.62, 2.1);
    for (const s of [3.2, 5.9]) {
      table(-3.85, s, 0.9, 0.9, 0.74);
      chair(-2.75, s, 0x7a3030, 1);
      solid(-3.6, s, 1.0, 0.7);
      pendant(-3.85, s);
    }
    // Free-standing covers on the right.
    for (const s of [3.2, 5.8]) {
      table(3.35, s, 1.1, 0.8, 0.74);
      chair(2.35, s, 0x7a3030, 1);
      chair(4.35, s, 0x7a3030, -1);
      solid(3.35, s, 1.45, 0.85);
      pendant(3.35, s);
    }
    // Chalkboard by the entrance and a waiter station opposite the bar.
    signFace(group, textTexture(256, 320, (g, cw, ch) => {
      g.fillStyle = '#1c2420'; g.fillRect(0, 0, cw, ch);
      g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillStyle = '#f2cf87'; g.font = 'bold 42px Arial'; g.fillText('PREZZO', cw / 2, 54, cw * 0.86);
      g.fillStyle = '#e8e3d2'; g.font = 'bold 22px Arial';
      ['TODAY’S', 'SPECIALS', 'PASTA', 'PIZZA', 'DOLCI'].forEach((line, i) =>
        g.fillText(line, cw / 2, 104 + i * 42, cw * 0.86));
    }), w / 2 - 0.07, 1.85, 2.35, 1.2, 1.5, -Math.PI / 2);
    batch.box(wood, -4.55, 0.86, 1.45, 0.7, 0.06, 1.1);
    batch.box(dark, -4.55, 0.42, 1.45, 0.55, 0.84, 0.9);
    batch.box(cream, -4.55, 0.98, 1.45, 0.5, 0.16, 0.5);
    solid(-4.55, 1.45, 0.4, 0.62);
  }

  if (id === 'outlet-gap') {
    const navy = fabric(0x152b52);
    // Three fitting cubicles across the back wall.
    const back = d - 2.2;
    for (const px of [-3.6, -1.2, 1.2, 3.6]) batch.box(shirts[1], px, 1.35, back + 1.05, 0.09, 2.7, 2.1);
    batch.box(shirts[1], 0, 2.7, back + 1.05, 7.3, 0.09, 2.1);
    for (const cx of [-2.4, 0, 2.4]) {
      batch.box(navy, cx - 0.22, 1.35, back + 0.04, 1.55, 2.65, 0.05);
      batch.box(wood, cx, 0.45, back + 1.55, 1.0, 0.08, 0.45);
      batch.box(dark, cx, 0.22, back + 1.55, 0.8, 0.44, 0.08);
    }
    solid(0, back + 1.05, 3.7, 1.1);
    signFace(group, board(['GAP OUTLET', 'DENIM · KIDS · MEN · WOMEN'], '#10233f', '#f5f3ee', '#ffffff', 4.2 / 0.72),
      0, 3.38, d - 0.04, 4.2, 0.72);

    // Hanging rails along both side walls, with folded denim on centre tables.
    for (const side of [-1, 1]) {
      const x = side * (w / 2 - 0.58);
      batch.box(steel, x, 1.7, 5.7, 0.06, 0.06, 4.7);
      batch.box(steel, x, 0.85, 3.4, 0.06, 1.7, 0.06);
      batch.box(steel, x, 0.85, 8.0, 0.06, 1.7, 0.06);
      for (let i = 0; i < 9; i++) batch.box(shirts[(i + (side > 0 ? 2 : 0)) % shirts.length], x, 1.22, 3.65 + i * 0.5, 0.5, 0.88, 0.11);
      solid(x, 5.7, 0.48, 2.5);
    }
    for (const x of [-3.0, 3.0]) {
      for (const s of [4.3, 7.0]) {
        batch.box(wood, x, 0.85, s, 2.1, 0.07, 1.0);
        batch.box(wood, x, 0.3, s, 2.1, 0.05, 1.0);
        batch.box(dark, x - 0.9, 0.44, s, 0.08, 0.8, 0.88);
        batch.box(dark, x + 0.9, 0.44, s, 0.08, 0.8, 0.88);
        for (let i = 0; i < 3; i++) {
          for (let k = 0; k < 4; k++) {
            batch.box(shirts[(i * 2 + k + Math.round(s)) % shirts.length],
              x - 0.62 + i * 0.62, 0.93 + k * 0.062, s, 0.5, 0.055, 0.58);
          }
        }
        solid(x, s, 1.2, 0.65);
      }
    }
    // Cash wrap at the front right and two mannequin plinths by the windows.
    batch.box(navy, 4.45, 0.5, 2.1, 2.4, 1.0, 0.7);
    batch.box(shirts[1], 4.45, 1.03, 2.1, 2.5, 0.05, 0.8);
    batch.box(dark, 3.95, 1.24, 2.1, 0.36, 0.34, 0.3);
    batch.box(glow, 3.95, 1.24, 1.94, 0.24, 0.2, 0.03);
    solid(4.45, 2.1, 1.3, 0.52);
    for (const [px, top] of [[-3.9, 0x3b5a7a], [-5.0, 0xb93a3a]]) {
      batch.box(shirts[1], px, 0.06, 2.15, 0.72, 0.12, 0.72);
      batch.box(dark, px, 0.52, 2.15, 0.16, 0.8, 0.16);
      batch.box(fabric(top), px, 1.18, 2.15, 0.46, 0.58, 0.3);
      batch.box(shirts[1], px, 1.58, 2.15, 0.24, 0.22, 0.24);
      solid(px, 2.15, 0.4, 0.4);
    }
    // Red sale boards on the side walls.
    const sale = textTexture(384, 512, (g, cw, ch) => {
      g.fillStyle = '#c8102e'; g.fillRect(0, 0, cw, ch);
      g.fillStyle = '#ffffff'; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.font = 'bold 88px Arial'; g.fillText('SALE', cw / 2, 110);
      g.font = 'bold 48px Arial'; g.fillText('UP TO', cw / 2, 216);
      g.font = 'bold 104px Arial'; g.fillText('50%', cw / 2, 330);
      g.font = 'bold 48px Arial'; g.fillText('OFF', cw / 2, 432);
    });
    signFace(group, sale, -w / 2 + 0.07, 2.85, 2.6, 1.3, 1.75, Math.PI / 2);
    signFace(group, sale, 5.0, 2.2, d - 0.03, 1.25, 1.7);
    for (const x of [-2.4, 0, 2.4]) {
      batch.box(dark, x, 3.86, 5.4, 1.8, 0.06, 0.14);
      batch.box(glow, x, 3.78, 5.4, 1.4, 0.05, 0.1);
    }
  }

  if (id === 'outlet-treatz') {
    const pink = fabric(0xb21d70);
    const pale = fabric(0xf0d7e2);
    const mint = fabric(0x8ad6c8);
    const cool = new THREE.MeshStandardMaterial({ color: 0xdff2ff, emissive: 0xa8dcff, emissiveIntensity: 0.8, roughness: 0.4 });
    // Dessert counter with a glass display case, waffle irons and toppings.
    batch.box(pink, -1.55, 0.47, d - 1.25, 4.5, 0.94, 0.78);
    batch.box(shirts[1], -1.55, 0.96, d - 1.25, 4.6, 0.06, 0.86);
    batch.box(dark, -2.6, 1.02, d - 1.3, 1.5, 0.06, 0.6);
    batch.box(S.glass, -2.6, 1.32, d - 1.3, 1.5, 0.52, 0.56);
    for (const x of [-0.9, -0.45]) {
      batch.box(steel, x, 1.1, d - 1.25, 0.34, 0.2, 0.42);
      batch.box(dark, x, 1.21, d - 1.25, 0.28, 0.04, 0.36);
    }
    const toppings = [[-3.4, 0xd8549a], [-3.15, 0xf2c53d], [-2.9, 0x8a5a2b], [-0.1, 0x5aa06e], [0.15, 0xd8549a]];
    for (const [x, colour] of toppings) batch.box(fabric(colour), x, 1.04, d - 1.05, 0.2, 0.1, 0.34);
    solid(-1.55, d - 1.25, 2.35, 0.62);
    // Milkshake bar on the right with three stools.
    batch.box(pink, 2.65, 0.5, d - 1.25, 2.7, 1.0, 0.7);
    batch.box(steel, 2.65, 1.02, d - 1.25, 2.8, 0.05, 0.78);
    for (const x of [1.85, 2.65, 3.45]) {
      batch.box(steel, x, 1.22, d - 1.3, 0.24, 0.36, 0.3);
      batch.box(steel, x, 0.22, d - 2.2, 0.08, 0.44, 0.08);
      batch.box(pink, x, 0.47, d - 2.2, 0.36, 0.08, 0.36);
    }
    solid(2.65, d - 1.25, 1.48, 0.56);
    solid(2.65, d - 2.2, 1.1, 0.34);

    // Fridge in the back corner with a lit interior behind glass.
    batch.box(shirts[1], 4.1, 0.95, d - 0.45, 0.95, 1.9, 0.72);
    batch.box(cool, 4.08, 1.0, d - 0.82, 0.68, 1.3, 0.04);
    batch.box(S.glass, 4.08, 1.0, d - 0.86, 0.78, 1.5, 0.05);
    solid(4.1, d - 0.5, 0.52, 0.42);

    signFace(group, board(['treatz', 'WAFFLES · CREPES · MILKSHAKES'], '#8f1460', '#fff4f9', '#ffd23f', 4.0 / 0.74),
      0, 2.72, d - 0.04, 4.0, 0.74);
    signFace(group, board(['TREATZ MENU', 'WAFFLES · CREPES', 'GELATO · MILKSHAKES'], '#1b1f24', '#f4f0ea', '#f28bc2', 2.4 / 0.85),
      -w / 2 + 0.07, 2.0, 4.7, 2.4, 0.85, Math.PI / 2);

    // Booth seating along the right wall and a small table on the left.
    batch.box(dark, w / 2 - 0.55, 0.22, 3.8, 0.7, 0.44, 3.2);
    batch.box(pink, w / 2 - 0.55, 0.47, 3.8, 0.78, 0.1, 3.2);
    batch.box(pink, w / 2 - 0.18, 0.9, 3.8, 0.16, 0.86, 3.2);
    solid(w / 2 - 0.55, 3.8, 0.55, 1.65);
    for (const s of [2.95, 4.65]) {
      table(w / 2 - 1.75, s, 0.78, 0.78, 0.74);
      batch.box(pale, w / 2 - 2.5, 0.45, s, 0.4, 0.06, 0.4);
      batch.box(dark, w / 2 - 2.5, 0.22, s, 0.07, 0.44, 0.07);
      solid(w / 2 - 1.75, s, 0.9, 0.55);
    }
    for (const s of [3.4]) {
      table(-3.45, s, 0.8, 0.8, 0.74);
      chair(-3.45, s - 0.72, 0xd8549a, 1);
      chair(-3.45, s + 0.72, 0xd8549a, -1);
      solid(-3.45, s, 0.62, 1.15);
    }
    pendant(w / 2 - 1.75, 2.95); pendant(w / 2 - 1.75, 4.65); pendant(-3.45, 3.4);
    batch.box(mint, -w / 2 + 0.1, 2.9, 2.0, 0.05, 0.16, 3.0);
  }
}
