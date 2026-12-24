import * as THREE from 'three';

// A cloth's base colour shows through the same irregular fibres on its face
// and folds. The material and its mipmaps belong to the cached room.
export function cloth(k, colour, pattern) {
  const mat = k.print(256, 256, g => {
    g.fillStyle = colour; g.fillRect(0, 0, 256, 256);
    pattern?.(g);
    let seed = 197;
    const rand = () => (seed = seed * 16807 % 2147483647) / 2147483647;
    for (let i = 0; i < 14500; i++) {
      g.fillStyle = rand() > .5 ? '#fffde919' : '#10051411';
      g.fillRect(rand() * 256, rand() * 256, .84, 1 + 3 * rand());
    }
  });
  mat.map.wrapS = mat.map.wrapT = THREE.RepeatWrapping;
  mat.roughness = .92;
  mat.side = THREE.DoubleSide;
  return mat;
}

// Two fabric skins meet in a pinched seam. Local front is towards the foot
// of the bed: +s for Felda, -x for Scape. Displace the stitching at the top
// of a cushion to suggest a thumb crease rather than using a rigid bevel.
export function pillow(k, fabric, x, y, s, w, h, depth, yaw, lean, crease = 0) {
  const co = Math.cos(yaw), si = Math.sin(yaw);
  for (const side of [-1, 1]) k.patch(fabric, 28, 20, (u, t) => {
    const a = 2 * u - 1, b = 2 * t - 1;
    const fill = Math.pow(Math.max(0, (1 - a * a) * (1 - b * b)), .48);
    const pinch = crease * Math.exp(-a * a * 16) * t ** 5;
    const horizontal = a * (w * .5 - .018 * (1 - b * b));
    const vertical = b * (h * .5 - .016 * (1 - a * a)) - pinch;
    const ripple = Math.sin(22 * a + b * 4) * .013 * b ** 4 + .004 * Math.cos(15 * b + a);
    const out = side * fill * depth / 2 - lean * vertical - pinch * .55 + ripple;
    return [x + co * horizontal - si * out, y + vertical, s + si * horizontal + co * out,
      .76 + .25 * fill + .1 * b - 2 * pinch, u, t];
  });
}

// Original miniature prints, used both on the felt boards and on the open
// book. These stand in for the personal photographs in the reference rooms.
export function postcards(k) {
  return ['#92c4d2', '#f9b083', '#b6d2cf'].map((sky, n) => k.print(128, 96, g => {
    g.fillStyle = '#fffefa'; g.fillRect(0, 0, 128, 96);
    g.fillStyle = sky; g.fillRect(5, 5, 118, 86);
    g.fillStyle = '#fff2bf'; g.beginPath(); g.arc(45 + 22 * n, 25, 11, 0, Math.PI * 2); g.fill();
    for (let i = 0; i < 9; i++) {
      const x = 5 + i * 13, y = 24 + 31 * Math.abs(Math.sin(i * 4 + n * 5));
      g.fillStyle = ['#763e35', '#325667', '#dcc28e', '#905343'][(i + n) % 4]; g.fillRect(x, y, 13, 75 - y);
      g.fillStyle = '#ffeabe';
      for (let j = y + 3; j < 72; j += 8) { g.fillRect(x + 2, j, 3, 5); g.fillRect(x + 7, j, 3, 5); }
    }
    g.fillStyle = n === 2 ? '#6d7f44' : '#394352'; g.fillRect(5, 74, 118, 17);
    g.fillStyle = n === 1 ? '#facc3f' : '#c53b26'; g.fillRect(27 + n * 18, 60, 33, 18);
    g.fillStyle = '#2c3742'; g.fillRect(29 + n * 18, 63, 29, 6);
  }));
}

// Connect any two plan points with a panel. Collision and the visible leaf
// use exactly the same handedness and angle, even on the angled pod.
export function run(k, mat, x0, s0, x1, s1, y, h, depth, block = false) {
  const yaw = Math.atan2(s1 - s0, x1 - x0), length = Math.hypot(x1 - x0, s1 - s0);
  const x = (x0 + x1) / 2, s = (s0 + s1) / 2;
  k.box(mat, x, y, s, length, h, depth, yaw);
  if (block) k.solid(x, s, length, depth, yaw);
}
