// The plans put the wet cells on opposite sides. Both open directly off the
// entrance aisle; the floor, threshold and door stops share one set of extents.
export function fitBathroom(k, spec) {
  const { box, rod, disc, lamp, solid, m } = k;
  const { partition: p, end, opening: [a, b] } = spec.bath;
  const { width, height: h, bronze } = spec;
  const sign = bronze ? -1 : 1;
  const wall = sign * width / 2, centre = (wall + p) / 2, w = Math.abs(wall - p);
  const finish = bronze ? m.tile : m.gloss;
  const base = bronze ? 0xddd8cd : 0xb80810;
  box(base, centre, .001, end / 2, w, .006, end);
  box(finish, wall - sign * .019, h / 2, end / 2, .038, h, end);
  box(finish, centre, h / 2, .023, w, h, .046);
  // Stop the shower back at the diagonal wardrobe, clear of the main aisle.
  const backWidth = bronze ? w : .785;
  const backX = wall - sign * backWidth / 2;
  box(finish, backX, h / 2, end - .05, backWidth, h, .09);
  box(m.white, backX, h / 2, end - .005, backWidth, h, .01);
  solid(backX, end - .05, backWidth, .10);
  if (!bronze) {
    // The red resilient floor turns up the white pod walls, not a tiled tray.
    box(base, wall - .044, .044, end / 2, .014, .08, end);
    box(base, centre, .044, .049, w, .08, .014);
  }
  const section = (start, stop) => {
    const s = (start + stop) / 2;
    box(m.white, p, h / 2, s, .082, h, stop - start);
    box(finish, p + sign * .042, h / 2, s, .008, h, stop - start);
    solid(p, s, .10, stop - start);
  };
  section(0, a);
  if (bronze) section(b, end);
  // Scape's shower side is the angled wardrobe return, not a second square wall.
  const mid = (a + b) / 2;
  box(m.white, p, (h + 2.07) / 2, mid, .096, h - 2.07, b - a);
  for (const s of [a, b]) {
    box(0xe4e1da, p, 1.05, s, .145, 2.10, .057);
    solid(p, s, .145, .057);
  }
  box(m.white, p, 2.07, mid, .145, .057, b - a);
  box(m.steel, p, .006, mid, .117, .011, b - a - .04);
  box(m.steel, p - sign * .01, 1.02, a + .031, .026, .111, .007);
  box(0x5d4938, p - sign * .01, 1.02, a + .035, .014, .049, .004);
  if (bronze) {
    // White return alongside the folded screen, in the unscanned corner.
    box(m.tile, -.498, h / 2, 1.82, .52, h, 1.03);
    solid(-.498, 1.82, .52, 1.03);
    box(m.gloss, p + .074, 1.015, b + .435, .044, 2.03, .862);
    rod(m.chrome, p + .09, 1, b + .79, p + .16, 1, b + .79, .017);
    rod(m.chrome, p + .16, 1, b + .79, p + .16, 1, b + .671, .012);
    solid(p + .08, b + .435, .067, .88);
    bronzeBathroom(k, h);
  } else {
    // Open mirrored leaf: leave a continuous way round the free edge from
    // both the front door and the study. Use the same angle for collision.
    const x0 = -.371, s0 = .665, x1 = p - .02, s1 = a;
    // The hinges are by the entrance: approach the opening from the study end.
    const angle = Math.atan2(s1 - s0, x1 - x0), length = Math.hypot(x1 - x0, s1 - s0);
    // The door is swung out. Run the vinyl right to the opening, including
    // the space behind the leaf, with no upright blue tile strip at the jamb.
    box(base, p + .087, .003, mid, .157, .004, b - a - .04);
    const x = (x0 + x1) / 2, s = (s0 + s1) / 2;
    box(m.gloss, x, 1.023, s, length, 2.024, .039, angle);
    solid(x, s, length, .044, angle);
    box(0xb1c4c6, x + .021, 1.022, s + .011, length - .124, 1.914, .006, angle);
    for (const side of [-1, 1]) {
      const cx = x0 + .027 + side * .019, cs = s0 - .049 + side * .01;
      k.oval(m.steel, cx, 1, cs, .048, .132, .013, angle);
      k.oval(m.dark, cx + side * .004, 1, cs + side * .002, .033, .115, .014, angle);
    }
    scapeBathroom(k);
  }
  const lights = bronze ? [1.01] : [.51, 1.48];
  for (const s of lights) {
    disc(m.steel, centre, h - .008, s, .091, .012);
    disc(m.light, centre, h - .016, s, .082, .008);
  }
  lamp(centre, h - .33, .84, bronze ? 1.86 : 1.5, bronze ? 0xfff0d8 : 0xe7f7ff, 2.55);
}

// Soft, fixed reflections of the opposite return and screen, rather than a
// second scene render in each mirror. Placed on the cabinet, not on the wall.
export function mirror(k, x, y, s, w, h, yaw, tiled) {
  const surface = k.print(256, 256, (ctx, W, H) => {
    const g = ctx.createLinearGradient(0, 0, W, H);
    g.addColorStop(0, '#a7b3b4'); g.addColorStop(.58, '#eeeae3'); g.addColorStop(1, '#bcc8c6');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    if (tiled) {
      ctx.fillStyle = '#aaa699';
      for (let i = 1; i < 6; i++) ctx.fillRect(0, 50 * i, W, 1);
      for (let i = 1; i < 4; i++) ctx.fillRect(i * 84, 0, 1, H);
    }
    ctx.fillStyle = tiled ? '#e5e3d88c' : '#90bcbc8c';
    ctx.fillRect(143, 82, 113, 174);
    for (const u of [142, 189, 241]) {
      ctx.fillStyle = '#889695'; ctx.fillRect(u, 80, 5, 176);
      ctx.fillStyle = '#eef5f1'; ctx.fillRect(u + 1, 80, 2, 176);
    }
    ctx.fillStyle = '#ffffffce'; ctx.fillRect(143, 80, 113, 3);
    ctx.beginPath(); ctx.ellipse(69, 34, 24, 9, -.1, 0, Math.PI * 2); ctx.fill();
  }, true);
  k.panel(surface, x, y, s, w, h, yaw);
}

// Basin axes: local u runs across the vanity, v projects out into the room.
export function basin(k, x, s, side) {
  const { m, box, rounded, rod, oval, disc, solid, shadow } = k;
  const yaw = Number(side) * Math.PI / 2;
  const pos = (u, v) => side ? [x - side * v, s + side * u] : [x + u, s + v];
  const slab = (mat, u, v, y, w, h, d, r) => {
    const [cx, cs] = pos(u, v);
    rounded(mat, cx, y, cs, w, h, d, r, yaw);
  };
  const [cx, cs] = pos(0, .204);
  solid(cx, cs, .535, .408, yaw);
  shadow(cx, cs, .72, .68, .012);
  // Recessed bowl, trap, tap and a tumbler in the corner of the ledge.
  slab(0xe0e2dd, 0, .2, .754, .481, .115, .357, .055);
  slab(m.gloss, 0, .068, .822, .526, .081, .134, .026);
  slab(m.gloss, 0, .373, .817, .51, .082, .055, .026);
  for (const u of [-.236, .236]) slab(m.gloss, u, .215, .819, .055, .081, .344, .026);
  disc(m.steel, cx, .81, cs, .023, .004);
  rod(m.chrome, cx, .73, cs, cx, .48, cs, .024);
  rod(m.chrome, cx, .5, cs, x, .5, s, .019);
  const [tx, ts] = pos(0, .079);
  disc(m.chrome, tx, .923, ts, .025, .134);
  rod(m.chrome, tx, .95, ts, cx, .932, cs, .016);
  slab(m.chrome, 0, .11, .987, .044, .012, .089, .005);
  const [cupX, cupS] = pos(-.145, .064);
  disc(side ? 0xb5b6a9 : 0xe0a522, cupX, .913, cupS, .034, .10, .038);
  disc(0x747369, cupX, .963, cupS, .031, .003);
  if (!side) for (let i = 0; i < 5; i++) {
    const angle = i * Math.PI * .4;
    box(m.white, cupX + .035 * Math.sin(angle), .914, cupS - .035 * Math.cos(angle), .017, .098, .004, angle);
  }
  oval(m.dark, tx, .82, ts, .014, .008, .015);
}

export function toilet(k, x, s) {
  const { m, rounded, shadow, solid } = k;
  shadow(x, s, .64, .83, .012);
  rounded(0xdedfdc, x, .178, s - .044, .302, .352, .395, .095);
  rounded(m.gloss, x, .308, s, .385, .209, .538, .092);
  rounded(0x838682, x, .408, s, .36, .021, .512, .01);
  rounded(m.gloss, x, .436, s, .377, .041, .528, .019);
  solid(x, s, .385, .54);
}

export function shower(k, x, s, w, d, bronze) {
  const { m, box, rod, ring, disc, solid } = k;
  const front = s - d / 2, end = s + d / 2, back = end - .052;
  const lip = bronze ? .072 : .019;
  if (bronze) {
    box(m.gloss, x, .035, s, w, .057, d);
    box(0xe2e1da, x, .063, s, w - .075, .006, d - .084);
  }
  disc(m.steel, x - .24, lip, end - .13, .045, .007);
  for (const side of [-1, 1]) box(m.chrome, x + side * (w / 2 - .016), 1.032, front, .032, 2.025, .037);
  for (const y of [lip, 2.045]) box(m.chrome, x, y, front, w, .028, .036);
  // Clear folding front at Felda, pale aqua enclosure at Scape.
  if (bronze) {
    for (const side of [-1, 1]) {
      box(m.glass, x + side * w * .245, 1.06, front + .027, w * .475, 1.942, .006, -.115 * side);
    }
    box(m.chrome, x, 1.056, front + .05, .016, 1.94, .017);
    for (const y of [.35, 1.76]) box(m.steel, x, y, front + .039, .05, .06, .016);
  } else {
    box(m.glass, x, 1.04, front, w - .04, 2, .005);
    box(0xc5e6e5, x, 1.07, end, w, 2.14, .013);
  }
  const hx = x + w * .33;
  for (const y of [.89, 1.075]) rod(m.chrome, hx, y, front, hx, y, front - .06, .009);
  rod(m.chrome, hx, .89, front - .06, hx, 1.075, front - .06, .011);
  solid(x, s, w, d + .022);
  rod(m.chrome, x - .151, 1, back, x + .151, 1, back, .028);
  rod(m.chrome, x - .075, 1.07, back, x - .075, 1.92, back, .012);
  for (const y of [1.09, 1.9]) rod(m.chrome, x - .075, y, back, x - .075, y, end, .022);
  rod(m.chrome, x - .075, 1.59, back, x - .075, 1.78, back - .088, .017);
  rod(m.chrome, x - .075, 1.78, back - .08, x - .075, 1.754, back - .115, .057);
  const hose = t => [x + .099 - .174 * t, 1 + .59 * t - .71 * Math.sin(t * Math.PI), back - .067 * Math.sin(t * Math.PI)];
  for (let i = 0; i < 15; i++) rod(m.chrome, ...hose(i / 15), ...hose((i + 1) / 15), .007);
  if (!bronze) {
    rod(m.chrome, x, 2.02, end, x, 2.02, end - .281, .012);
    disc(m.chrome, x, 2.002, end - .281, .089, .022);
    ring(m.steel, x, 1.99, end - .281, .07, .006, 0, Math.PI / 2);
  }
}

function bronzeBathroom(k, h) {
  const { m, box, rod, rounded, solid } = k;
  box(m.tile, -1.34, h / 2, .215, .68, h, .34);
  solid(-1.34, .215, .68, .34);
  basin(k, -.639, .047, false);
  box(m.steel, -.639, 1.521, .097, .625, .835, .098);
  mirror(k, -.639, 1.521, .148, .581, .80, Math.PI, true);
  box(m.glass, -.639, 1.09, .168, .608, .015, .18);
  box(m.white, -.963, 1.157, .064, .059, .113, .026);
  toilet(k, -1.334, .649);
  for (const s of [.77, 1.362]) rod(m.chrome, -1.589, .658, s, -1.589, 1.507, s, .017);
  for (let i = 0; i < 19; i++) {
    const y = .68 + .04 * i + (i > 12 ? .046 : 0) + (i > 15 ? .035 : 0);
    rod(m.chrome, -1.589, y, .777, -1.589, y, 1.36, .012);
  }
  rounded(0xe7af0c, -1.539, 1.083, 1.126, .056, .468, .264, .025);
  box(0xc78e00, -1.508, .876, 1.126, .008, .014, .252);
  shower(k, -1.205, 1.866, .878, .816, true);
}

function scapeBathroom(k) {
  const { m, box, rod, patch } = k;
  basin(k, .926, .938, true);
  mirror(k, .92, 1.508, .936, .53, .641, -Math.PI / 2, false);
  toilet(k, .547, .311);
  box(m.gloss, .491, 1.727, .114, .852, 1.177, .134);
  mirror(k, .491, 1.727, .183, .833, 1.154, Math.PI, false);
  box(m.chrome, .491, 1.727, .186, .006, 1.154, .006);
  rod(m.chrome, .56, .985, .046, .56, .985, .062, .037);
  rod(0xe8eae8, .56, .985, .063, .56, .985, .065, .027);
  // Gathered blue-grey hand towel between the two pieces of sanitaryware.
  patch(0x546480, 32, 12, (u, t) => {
    const spread = .017 + (1 - t) * .153, fold = Math.sin(u * 23);
    return [.874 - .023 * fold * (1 - t), .496 + .66 * t + .025 * fold * (1 - t),
      .5 - (u - .5) * 2 * spread, .84 + .14 * fold];
  });
  shower(k, .555, 1.608, .72, .686, false);
}
