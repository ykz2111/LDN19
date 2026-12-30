export const BOBBY_MOORE_MOSAIC_PALETTE = Object.freeze([
  '#18344b',
  '#265874',
  '#3b8c91',
  '#9bbab0',
  '#d3ad5b',
  '#e5e0d1'
]);

export function createBobbyMooreMosaic(columns = 128, rows = 28) {
  const tiles = new Uint8Array(columns * rows);

  for (let row = 0; row < rows; row++) {
    const v = rows > 1 ? row / (rows - 1) : 0;
    for (let column = 0; column < columns; column++) {
      const u = columns > 1 ? column / (columns - 1) : 0;
      const sweep = 0.5 + 0.5 * Math.sin(u * Math.PI * 4 + Math.sin(v * Math.PI * 2) * 0.78);
      const crossing = 0.5 + 0.5 * Math.sin(u * Math.PI * 7 - v * Math.PI * 1.7);
      let colour = sweep > 0.82 ? 5 : sweep > 0.61 ? 3 : sweep > 0.39 ? 2 : sweep > 0.18 ? 1 : 0;
      if (Math.abs(crossing - 0.5) < 0.055) colour = 4;
      tiles[row * columns + column] = colour;
    }
  }

  return { columns, rows, tiles };
}
