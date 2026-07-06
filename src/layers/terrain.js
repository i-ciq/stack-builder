// Mountain range terrain: a continuous quad-mesh surface rendered in isometric
// projection with slope-based hillshading. The heightmap drives a (cols+1)×(rows+1)
// vertex grid; adjacent vertices form quads sorted in painter's order. Vertical
// skirts along the right (x=W) and front (y=D) edges close the solid form.

import { pointsStr } from '../utils/isometric.js';
import { createSVGElement } from '../renderer/svg.js';
import { deriveFaceColors } from '../utils/color.js';

const TAU = Math.PI * 2;

function hash(n) {
  n = Math.imul(n ^ (n >>> 16), 0x45d9f3b);
  n = Math.imul(n ^ (n >>> 16), 0x45d9f3b);
  return ((n ^ (n >>> 16)) >>> 0) / 0xffffffff;
}

function phases(seed, count) {
  return Array.from({ length: count }, (_, i) => hash(seed * 1000 + i) * TAU);
}

// Returns a normalized height in [0, 1].
// amplitude=0 → flat plateau at 0.5; amplitude=1 → full dynamic range.
function heightAt(u, v, freq, amplitude, style, seed) {
  const p = phases(seed, 8);
  let raw;

  if (style === 'rocky') {
    // Ridged multifractal: `1 − |sin(x)|` produces sharp upward peaks at
    // zero-crossings, mimicking jagged rock spires and ridgelines.
    const ridge = x => 1 - Math.abs(Math.sin(x));
    raw  =        ridge(u * Math.PI * freq * 2.0 + p[0]) * ridge(v * Math.PI * freq * 1.4 + p[1]);
    raw += 0.45 * ridge((u * 0.6 + v * 0.85) * Math.PI * freq * 3.2 + p[2]);
    raw += 0.20 * ridge(u * Math.PI * freq * 5.1 + p[3]) * ridge(v * Math.PI * freq * 4.3 + p[4]);
    raw += 0.08 * ridge((u + v * 0.5) * Math.PI * freq * 7.6 + p[5]);
    // Max possible ≈ 1.73; power < 1 widens the peaks slightly.
    raw = Math.pow(Math.min(1, raw / 1.73), 0.65);
  } else {
    // Smooth: weighted sine/cosine octaves; weights sum to 1 so raw ∈ [0, 1].
    raw  = 0.50 * (Math.sin(u * TAU * freq + p[0]) + 1) / 2;
    raw += 0.25 * (Math.cos(v * TAU * freq * 0.70 + p[1]) + 1) / 2;
    raw += 0.15 * (Math.sin((u * 0.6 + v * 0.9) * TAU * freq * 1.5 + p[2]) + 1) / 2;
    raw += 0.10 * (Math.cos((u + v) * Math.PI * freq * 2.3 + p[3]) + 1) / 2;
  }

  return Math.max(0.02, 0.5 + (raw - 0.5) * amplitude);
}

// Multiply a hex fill color's RGB channels by a shade factor (hillshading).
function applyShade(hex, factor) {
  const n = parseInt(hex.replace('#', ''), 16);
  const r = (n >> 16) & 0xff;
  const g = (n >> 8)  & 0xff;
  const b =  n        & 0xff;
  const c = v => Math.round(Math.min(255, Math.max(0, v * factor)));
  return `rgb(${c(r)},${c(g)},${c(b)})`;
}

export function renderTerrain(layer, isoCtx) {
  const { W, D, z, H } = isoCtx;
  const cols      = layer.cols       ?? 14;
  const rows      = layer.rows       ?? 14;
  const amplitude = layer.amplitude  ?? 0.70;
  const style     = layer.style      ?? 'smooth';
  const freq      = layer.freq       ?? 1.0;
  const seed      = layer.seed       ?? 1;
  const slabH     = layer.slabHeight ?? 0.30;

  const { stroke } = deriveFaceColors(layer.color ?? '#ffffff');
  const FILL      = layer.fillColor  ?? '#2B2B2B';
  const SW        = String(layer.strokeWidth ?? 1);
  const gridStroke = layer.gridColor ?? stroke;

  const g = createSVGElement('g', { id: `layer-${layer.id}`, class: 'layer layer--terrain' });

  const zSlab   = z + slabH;
  const colMaxH = Math.max(0, H - slabH);
  const cellW   = W / cols;
  const cellD   = D / rows;

  // Build (rows+1) × (cols+1) vertex heightmap — one vertex per grid corner.
  const verts = [];
  for (let r = 0; r <= rows; r++) {
    verts[r] = [];
    for (let c = 0; c <= cols; c++) {
      verts[r][c] = heightAt(c / cols, r / rows, freq, amplitude, style, seed);
    }
  }

  // World-space z for vertex at grid position (c, r).
  const vz = (c, r) => zSlab + verts[r][c] * colMaxH;

  // All drawable elements share a painter's sort key = avg tile (x + y).
  // This interleaves surface quads and edge skirts in correct back-to-front order.
  const elems = [];

  // ── Surface quads ─────────────────────────────────────────────────────────
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const x0 = c * cellW, x1 = (c + 1) * cellW;
      const y0 = r * cellD, y1 = (r + 1) * cellD;

      // Pre-compute corner z values so the closure captures scalars, not indices.
      const z00 = vz(c, r),     z10 = vz(c + 1, r);
      const z11 = vz(c + 1, r + 1), z01 = vz(c, r + 1);

      // Slope-based hillshade: light arrives from +x / −y (northwest in tile space).
      // dzdx > 0 means east face is brighter; dzdy > 0 means north face is darker.
      const h00 = verts[r][c], h10 = verts[r][c + 1];
      const h11 = verts[r + 1][c + 1], h01 = verts[r + 1][c];
      const dzdx = ((h10 + h11) - (h00 + h01)) * 0.5 * colMaxH / (cellW || 1);
      const dzdy = ((h01 + h11) - (h00 + h10)) * 0.5 * colMaxH / (cellD || 1);
      const shade = Math.max(0.30, Math.min(1.65, 0.85 + dzdx * 0.65 - dzdy * 0.32));

      elems.push({
        key: (c + 0.5) * cellW + (r + 0.5) * cellD,
        draw() {
          g.appendChild(createSVGElement('polygon', {
            points: pointsStr([[x0, y0, z00], [x1, y0, z10], [x1, y1, z11], [x0, y1, z01]]),
            fill: applyShade(FILL, shade),
            stroke: gridStroke,
            'stroke-width': SW,
            'stroke-linejoin': 'round',
          }));
        },
      });
    }
  }

  // ── Sort and draw surface quads ───────────────────────────────────────────
  elems.sort((a, b) => a.key - b.key);
  elems.forEach(e => e.draw());

  // ── Right face (x = W): single polygon so only the perimeter gets a stroke ─
  // Profile: bottom-back → bottom-front → terrain top profile (front→back) → close.
  const rightPts = [
    [W, 0, z],
    [W, D, z],
    ...Array.from({ length: rows + 1 }, (_, i) => [W, (rows - i) * cellD, vz(cols, rows - i)]),
  ];
  g.appendChild(createSVGElement('polygon', {
    points: pointsStr(rightPts),
    fill: applyShade(FILL, 0.72),
    stroke,
    'stroke-width': SW,
    'stroke-linejoin': 'round',
  }));

  // ── Front face (y = D): single polygon, same principle ────────────────────
  const frontPts = [
    [0, D, z],
    [W, D, z],
    ...Array.from({ length: cols + 1 }, (_, i) => [W - i * cellW, D, vz(cols - i, rows)]),
  ];
  g.appendChild(createSVGElement('polygon', {
    points: pointsStr(frontPts),
    fill: applyShade(FILL, 0.86),
    stroke,
    'stroke-width': SW,
    'stroke-linejoin': 'round',
  }));

  return g;
}
