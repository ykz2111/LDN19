// The ventilation light is left at North End Road, right at Fulton Road.
// Keep the blind, frit, gaskets, aluminium sash and outer reveal at different
// depths: all are visible from oblique positions beside the bed.
export function tourWindow(k, spec) {
  const { box, rod, panel, print, m } = k;
  const { depth: d, width, height: h, window: x, windowWidth: w, studio } = spec;
  const left = x - w / 2, right = x + w / 2;
  const sill = studio ? .19 : .025, top = h - (studio ? .32 : .095);
  const y = (top + sill) / 2, height = top - sill;
  const frame = studio ? 0x684432 : 0x615044, gasket = 0x292620;
  const split = x + (studio ? .14 : -.24), rail = studio ? 1.02 : .91;
  const a = studio ? split : left, b = studio ? right : split;
  for (const [x0, x1] of [[-width / 2, left], [right, width / 2]]) {
    box(m.white, (x0 + x1) / 2, h / 2, d + .125, x1 - x0, h, .25);
  }
  for (const [y0, y1] of [[0, sill], [top, h]]) {
    box(m.white, x, (y0 + y1) / 2, d + .125, w, y1 - y0, .25);
  }
  for (const post of [left + .03, right - .03, split]) {
    box(gasket, post, y, d + .144, .078, height, .028);
    box(frame, post, y, d + .098, .062, height, .095);
    box(0x887869, post - .027, y, d + .048, .004, height, .006);
  }
  for (const edge of [sill + .032, top - .032]) box(frame, x, edge, d + .096, w, .064, .093);
  const vent = (a + b) / 2, pane = b - a - .084;
  box(frame, vent, rail, d + .09, pane + .035, .064, .099);
  for (const edge of [rail + .044, top - .061]) box(frame, vent, edge, d + .049, pane, .044, .044);
  for (const post of [a + .049, b - .049]) {
    box(frame, post, (rail + top) / 2, d + .046, .044, top - rail - .064, .044);
  }
  // Punched privacy screen. Mipmaps resolve fine holes into a soft haze at a distance.
  const screen = print(256, 512, g => {
    g.fillStyle = '#e9e9e3';
    for (let j = 0; j < 128; j++) for (let i = 0; i < 64; i++) {
      g.beginPath(); g.arc(i * 4 + 1 + (j % 2) * 2, j * 4 + 2, 1.42, 0, 2 * Math.PI); g.fill();
    }
  }, true);
  screen.transparent = true;
  screen.depthWrite = false;
  panel(screen, vent, (rail + top) / 2, d + .115, pane, top - rail - .10);
  if (studio) {
    box(0xdce9ec, x, (sill + rail) / 2 - .022, d + .157, w - .09, rail - sill - .052, .009);
  } else panel(screen, vent, (sill + rail) / 2, d + .115, pane, rail - sill - .08);
  panel(m.glass, x, y, d + .152, w - .10, height - .10);
  const dir = studio ? 1 : -1, handle = split + dir * .051;
  box(m.steel, handle, 1.266, d + .026, .033, .117, .018);
  rod(m.chrome, handle, 1.28, d + .021, handle, 1.28, d - .034, .012);
  rod(m.steel, handle, 1.28, d - .034, handle + (studio ? .105 : 0), studio ? 1.28 : 1.16, d - .034, .011);
  for (const j of [rail + .101, top - .12]) {
    const hinge = studio ? b - .028 : a + .028;
    rod(m.steel, hinge, j, d + .032, hinge, j + .054, d + .032, .007);
  }
  const roll = studio ? 0xce0d19 : m.white;
  box(m.white, x, top + .038, d - .022, w + .127, .088, .067);
  rod(roll, left - .044, top + .013, d - .074, right + .044, top + .013, d - .074, .031, .031, 24);
  if (!studio) {
    const shade = print(128, 128, g => {
      const gradient = g.createLinearGradient(0, 0, 0, 128);
      gradient.addColorStop(0, '#9a968c'); gradient.addColorStop(.21, '#d6d3ca'); gradient.addColorStop(1, '#efede6');
      g.fillStyle = gradient; g.fillRect(0, 0, 128, 128);
      g.fillStyle = '#776f6010'; for (let i = 0; i < 128; i += 2) g.fillRect(0, i, 128, 1);
    });
    panel(shade, x, top - .315, d - .063, w + .062, .632);
    box(0xddd9d2, x, top - .631, d - .063, w + .07, .018, .013);
  }
  for (const dx of [.051, .067]) rod(m.steel, right + dx, top, d - .067, right + dx, 1.31, d - .067, .002);
  k.oval(m.white, right + .059, 1.31, d - .067, .021, .051, .012);

  // Distant terraces and a separate nearer elevation give the view parallax.
  // The camera never leaves the room; there are no exterior scene dependencies.
  const distant = print(1024, 512, skyline, true);
  panel(distant, x, 1.36, d + 6, 48, 24);
  const facade = print(512, 512, (g, W, H) => elevation(g, W, H, studio), true);
  if (studio) panel(facade, 2.71, -.98, d + 2.52, 4.8, 4.42);
  else panel(facade, -.39, 1, d + 2.23, 3.72, 4.72);
}

function skyline(g, W, H) {
  let seed = 431;
  const rand = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  const sky = g.createLinearGradient(0, 88, 0, H);
  sky.addColorStop(0, '#b8d5ea'); sky.addColorStop(.47, '#fbfcfc');
  sky.addColorStop(.48, '#bac6c6'); sky.addColorStop(1, '#726e69');
  g.fillStyle = sky; g.fillRect(0, 0, W, H);
  for (let i = 0; i < 85; i++) {
    const x = rand() * W, y = 116 + rand() * 137;
    const haze = g.createRadialGradient(x, y, 0, x, y, 57);
    haze.addColorStop(0, '#ffffff36'); haze.addColorStop(1, '#ffffff00');
    g.fillStyle = haze; g.fillRect(x - 58, y - 58, 116, 116);
  }
  for (let row = 0; row < 32; row++) {
    const size = 3 + .8 * row;
    for (let x = 0; x < W; x += size + rand() * 4) {
      const y = 288 + row * row * .248 - rand() * size;
      if (rand() > .52) {
        g.fillStyle = ['#73856b', '#a2a06e', '#92a179', '#647f74'][Math.floor(rand() * 4)];
        g.beginPath(); g.arc(x, y, size * .72, 0, 2 * Math.PI); g.fill();
      } else {
        g.fillStyle = '#ded7ca'; g.fillRect(x, y, size, size * .82);
        g.fillStyle = rand() > .4 ? '#9a7264' : '#65676b'; g.fillRect(x - .5, y, size + 1, size * .36);
        g.fillStyle = '#6f7980'; g.fillRect(x + 1, y + size * .49, size * .2, size * .24);
      }
    }
  }
  g.fillStyle = '#faffff60'; g.fillRect(0, 255, W, H - 255);
}

function elevation(g, W, H, brick) {
  g.fillStyle = brick ? '#bea694' : '#cdd5d4'; g.fillRect(0, 0, W, H);
  for (let i = 0; i < 8; i++) {
    const x = i * 64;
    if (!brick) {
      g.fillStyle = i % 3 ? '#cbdcde' : '#8db7bd'; g.fillRect(x, 0, 23, H);
    }
    for (let j = 0; j < 10; j++) {
      const y = j * 54;
      g.fillStyle = '#887e75'; g.fillRect(x + 20, y, 34, 39);
      g.fillStyle = ['#9ca8a9', '#7c9097', '#b6c8c9', '#799599'][(j * 17 + i * 5 + i * j) % 4];
      g.fillRect(x + 22, y + 3, 32, 36);
      g.fillStyle = '#e9e7e1'; g.fillRect(x + 34, y + 3, 2, 36);
      if (brick || i % 3 === 1) {
        g.fillStyle = '#625f5f'; g.fillRect(x + 7, y + 39, 53, 6);
        for (let n = 0; n < 9; n++) g.fillRect(x + 9 + n * 6, y + 23, 1.3, 16);
        g.fillRect(x + 7, y + 22, 53, 2);
      } else {
        g.fillStyle = '#f6f7f4'; g.fillRect(x, y + 41, 64, 5);
      }
    }
  }
  g.fillStyle = '#faffff66'; g.fillRect(0, 0, W, H);
}
