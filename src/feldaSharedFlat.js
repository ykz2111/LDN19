// Estimated shared kitchen and dining annexe for the five-bed upper-floor flat.
// The private bedroom and bathroom stay in their existing, source-led envelope.
export function buildFeldaSharedFlat(k, spec) {
  const { box, rounded, rod, disc, solid, lamp, m } = k;
  const half = spec.privateWidth / 2;
  const outer = spec.walkBounds.xMax;
  const depth = spec.privateDepth;
  const width = outer - half;
  const center = half + width / 2;
  const doorStart = 4.38, doorEnd = 5.30, doorMid = (doorStart + doorEnd) / 2;
  const height = spec.height;

  // Timber-look floor, outer plaster walls, ceiling and the shared-flat entry.
  box(m.oak, center, 0.003, depth / 2, width, 0.018, depth);
  box(m.white, outer + 0.06, height / 2, depth / 2, 0.12, height, depth);
  box(m.white, center, height / 2, depth + 0.06, width, height, 0.12);
  box(m.white, center, height + 0.025, depth / 2, width, 0.05, depth);
  const entryLeft = 2.79, entryRight = 3.78;
  box(m.white, (half + entryLeft) / 2, height / 2, -0.06, entryLeft - half, height, 0.12);
  box(m.white, (entryRight + outer) / 2, height / 2, -0.06, outer - entryRight, height, 0.12);
  box(m.white, (entryLeft + entryRight) / 2, (height + 2.08) / 2, -0.06,
    entryRight - entryLeft, height - 2.08, 0.12);
  for (const x of [entryLeft, entryRight]) box(m.white, x, 1.04, -0.06, 0.07, 2.08, 0.12);
  box(m.white, (entryLeft + entryRight) / 2, 1.04, -0.11,
    entryRight - entryLeft - 0.08, 2.02, 0.035);
  rod(m.chrome, entryRight - 0.15, 1.02, -0.085, entryRight - 0.15, 1.02, -0.03, 0.012);

  // Open side doorway from the player's private room into the shared kitchen.
  for (const s of [doorStart, doorEnd]) box(m.white, half, 1.045, s, 0.09, 2.09, 0.09);
  box(m.white, half, 2.12, doorMid, 0.09, 0.06, doorEnd - doorStart);
  box(m.white, half + 0.43, 1.035, doorMid, 0.84, 2.03, 0.04);
  rod(metalTrim(m), half + 0.12, 1.02, doorMid - 0.16,
    half + 0.12, 1.02, doorMid - 0.08, 0.012);

  // A glazed garden-facing window and its slim metal reveal.
  box(m.chrome, outer - 0.075, 1.51, 2.68, 0.055, 1.42, 2.06);
  box(m.glass, outer - 0.11, 1.51, 2.68, 0.025, 1.28, 1.91);
  for (const s of [1.67, 3.69]) box(m.chrome, outer - 0.065, 1.51, s, 0.075, 1.42, 0.06);
  box(m.chrome, outer - 0.065, 0.79, 2.68, 0.075, 0.055, 2.08);
  box(m.chrome, outer - 0.065, 2.23, 2.68, 0.075, 0.055, 2.08);

  // Tall cold-storage cabinet, fitted base units, worktop and upper cupboards.
  const fridgeX = outer - 0.75;
  rounded(m.gloss, fridgeX, 1.02, 0.77, 0.71, 1.96, 0.82, 0.035);
  box(m.steel, fridgeX - 0.12, 1.04, 0.78, 0.025, 1.74, 0.018);
  box(m.white, fridgeX - 0.35, 1.04, 1.86, 0.86, 0.88, 3.35);
  box(m.gloss, fridgeX - 0.35, 1.51, 1.86, 0.87, 0.055, 3.39);
  box(m.white, fridgeX - 0.35, 1.96, 2.11, 0.84, 0.65, 2.86);
  for (const s of [2.54, 3.39, 4.24]) {
    box(m.white, fridgeX - 0.80, 0.47, s, 0.018, 0.72, 0.77);
    rod(m.chrome, fridgeX - 0.81, 0.47, s - 0.23, fridgeX - 0.81, 0.47, s + 0.23, 0.009);
  }
  box(m.steel, fridgeX - 0.35, 0.91, 1.86, 0.93, 0.09, 3.52);

  // Recessed sink, chrome tap, induction hob and two quiet ceramic rings.
  rounded(m.dark, fridgeX - 0.35, 0.965, 2.74, 0.52, 0.026, 0.72, 0.06);
  rounded(m.steel, fridgeX - 0.35, 0.98, 2.74, 0.37, 0.014, 0.54, 0.05);
  rod(m.chrome, fridgeX - 0.35, 1.00, 2.45, fridgeX - 0.35, 1.20, 2.45, 0.018);
  rod(m.chrome, fridgeX - 0.35, 1.20, 2.45, fridgeX - 0.20, 1.20, 2.58, 0.018);
  box(m.dark, fridgeX - 0.35, 0.966, 4.05, 0.56, 0.025, 0.63);
  for (const x of [fridgeX - 0.51, fridgeX - 0.19]) for (const s of [3.88, 4.21]) {
    disc(m.steel, x, 0.985, s, 0.095, 0.014);
  }
  for (const s of [2.52, 3.34, 4.17]) {
    box(m.chrome, fridgeX - 0.35, 2.00, s, 0.78, 0.045, 0.045);
    for (const x of [fridgeX - 0.69, fridgeX - 0.02]) {
      box(m.steel, x, 1.72, s, 0.045, 0.52, 0.62);
      box(m.chrome, x - 0.02, 1.71, s + 0.18, 0.012, 0.24, 0.012);
    }
  }

  // Shared dining table, four chairs and a compact two-seat lounge bench.
  box(m.oak, 3.08, 0.76, 2.12, 1.42, 0.09, 1.18);
  for (const x of [2.52, 3.64]) for (const s of [1.68, 2.56]) {
    box(m.dark, x, 0.37, s, 0.055, 0.72, 0.055);
    box(m.dark, x, 0.45, s, 0.43, 0.08, 0.43);
    box(m.teal, x, 0.76, s - 0.18, 0.43, 0.58, 0.08);
    solid(x, s, 0.5, 0.5);
  }
  solid(3.08, 2.12, 0.78, 0.67);
  box(m.dark, 2.76, 0.34, 4.56, 1.82, 0.28, 0.77);
  rounded(m.teal, 2.76, 0.63, 4.56, 1.84, 0.34, 0.79, 0.08);
  box(m.teal, 2.76, 0.98, 4.88, 1.84, 0.66, 0.16);
  for (const x of [2.08, 3.44]) box(m.dark, x, 0.18, 4.53, 0.07, 0.36, 0.07);
  solid(2.76, 4.55, 1.03, 0.56);

  // Work, dining and lounge zones remain separated by a clear route from the
  // en-suite doorway; soft practical light keeps the annex readable.
  box(m.white, 3.18, 1.22, 0.24, 0.5, 0.1, 0.16);
  disc(m.light, 3.18, height - 0.05, 2.75, 0.16, 0.024);
  lamp(3.25, height - 0.43, 2.72, 3.1, 0xfff0d9, 3.6);

  // Keep the actual doorway open in the collision map while retaining the
  // adjoining wall segments and the kitchen's fixed furniture footprints.
  solid(-spec.privateWidth / 2, depth / 2, 0.12, depth);
  solid(half, doorStart / 2, 0.12, doorStart);
  solid(half, (doorEnd + depth) / 2, 0.12, depth - doorEnd);
  solid(outer, depth / 2, 0.12, depth);
  solid(fridgeX - 0.35, 1.86, 0.96, 3.8);
  solid(fridgeX, 0.77, 0.88, 1.0);
}

function metalTrim(materials) {
  return materials.steel;
}
