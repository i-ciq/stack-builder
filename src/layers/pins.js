// Pins layer: a thin slab with a grid of vertical pin lines rising (or falling) from its surface.

import { pointsStr, isoProject } from '../utils/isometric.js';
import { createSVGElement } from '../renderer/svg.js';
import { deriveFaceColors } from '../utils/color.js';

function getPinLength(c, r, cols, rows, layer) {
  const ph = layer.pinHeight;
  if (layer.lengthMode === 'even') return ph;

  if (layer.lengthMode === 'random') {
    // Murmur3-style finalizer: avalanches bits so nearby (c, r, seed) inputs
    // produce fully uncorrelated outputs — unlike a single LCG step from a
    // weakly-mixed seed where adjacent pins differed by < 0.5% of range.
    let s = (layer.seed * 2246822519 + c * 374761393 + r * 2654435761) | 0;
    s = Math.imul(s ^ (s >>> 16), 0x85ebca6b);
    s = Math.imul(s ^ (s >>> 13), 0xc2b2ae35);
    s = s ^ (s >>> 16);
    return Math.max(0.5, ((s >>> 0) / 0xffffffff) * ph);
  }

  if (layer.lengthMode === 'wave') {
    const t = cols > 1 ? c / (cols - 1) : 0.5;
    return Math.max(0.3, ph * (0.5 + 0.5 * Math.sin(t * Math.PI * 2)));
  }

  if (layer.lengthMode === 'center-out') {
    const cx = (cols - 1) / 2, cy = (rows - 1) / 2;
    const dist = Math.hypot(c - cx, r - cy);
    const maxD = Math.hypot(cx, cy) || 1;
    return Math.max(0.3, ph * (dist / maxD));
  }

  return ph;
}

// isoCtx: { W, D, z, H }
export function renderPins(layer, isoCtx) {
  const { W, D, z } = isoCtx;
  const { stroke: pinStroke } = deriveFaceColors(layer.color ?? '#ffffff');

  const slabH   = layer.slabHeight ?? 1;
  const cols    = Math.round(Math.sqrt(layer.gridSize ?? 16));
  const rows    = cols;
  const spacing = W / cols;
  const baseZ   = z + slabH;

  const g = createSVGElement('g', {
    id: `layer-${layer.id}`,
    class: 'layer layer--pins',
  });

  // --- Slab ---
  const sw = String(layer.strokeWidth ?? 1);
  const slabAttrs  = { 'stroke-width': sw, 'stroke-linejoin': 'round', stroke: pinStroke };

  const FACE_FILL = layer.fillColor ?? '#2B2B2B';
  const zTop = z + slabH;
  g.appendChild(createSVGElement('polygon', {
    points: pointsStr([[W,0,zTop],[W,D,zTop],[W,D,z],[W,0,z]]),
    fill: FACE_FILL, ...slabAttrs,
  }));
  g.appendChild(createSVGElement('polygon', {
    points: pointsStr([[0,D,zTop],[W,D,zTop],[W,D,z],[0,D,z]]),
    fill: FACE_FILL, ...slabAttrs,
  }));
  g.appendChild(createSVGElement('polygon', {
    points: pointsStr([[0,0,zTop],[W,0,zTop],[W,D,zTop],[0,D,zTop]]),
    fill: FACE_FILL, ...slabAttrs,
  }));

  if (layer.lengthMode === 'flat') return g;

  // --- Pins ---
  const pins = [];
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const px  = (c + 0.5) * spacing;
      const py  = (r + 0.5) * spacing;
      const len = getPinLength(c, r, cols, rows, layer);
      const tipZ = layer.direction === 'down' ? baseZ - len : baseZ + len;
      pins.push({ px, py, tipZ });
    }
  }

  // Back-to-front painter's order.
  pins.sort((a, b) => (a.px + a.py) - (b.px + b.py));

  for (const { px, py, tipZ } of pins) {
    const base = isoProject(px, py, baseZ);
    const tip  = isoProject(px, py, tipZ);

    g.appendChild(createSVGElement('line', {
      x1: base.sx, y1: base.sy,
      x2: tip.sx,  y2: tip.sy,
      stroke: pinStroke,
      'stroke-width': String((layer.strokeWidth ?? 1) * 1.5),
      'stroke-linecap': 'round',
    }));
    g.appendChild(createSVGElement('circle', {
      cx: tip.sx, cy: tip.sy, r: String(layer.pinHeadSize ?? 3),
      fill: pinStroke,
    }));
  }

  return g;
}
