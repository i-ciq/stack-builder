// All isometric projection math lives here.
// Import these utilities in layer files — never hardcode projection constants elsewhere.

export const ISO = {
  TILE_W: 80,   // px width of one isometric tile
  TILE_H: 46,   // px height of one isometric tile — TILE_W * tan(30°) ≈ 46.2 gives true 30° isometric
  ELEV:   24,   // px per elevation unit (z-axis step)
};

// Projects grid coords (x, y, z) to SVG screen coords.
// Axis conventions: x → right, y → away from viewer, z → up.
export function isoProject(x, y, z = 0) {
  return {
    sx: (x - y) * (ISO.TILE_W / 2),
    sy: (x + y) * (ISO.TILE_H / 2) - z * ISO.ELEV,
  };
}

// Converts an array of [x, y, z?] tuples to an SVG polygon points string.
// This is the primary helper layer renderers use when building polygons.
export function pointsStr(pts) {
  return pts
    .map(([x, y, z = 0]) => {
      const { sx, sy } = isoProject(x, y, z);
      return `${sx},${sy}`;
    })
    .join(' ');
}

// Returns the four corners of a single isometric tile top face as a points string.
export function isoTilePoints(x, y, z = 0) {
  return pointsStr([
    [x,     y,     z],
    [x + 1, y,     z],
    [x + 1, y + 1, z],
    [x,     y + 1, z],
  ]);
}

// Computes cols/rows for a grid of count nodes, choosing the nearest square layout.
// 9 → {cols:3, rows:3}, 16 → {cols:4, rows:4}, 12 → {cols:3, rows:4}
export function autoGrid(count) {
  const cols = Math.round(Math.sqrt(count));
  const rows = Math.ceil(count / cols);
  return { cols, rows };
}
