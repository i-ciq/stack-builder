// Wave / terrain: cols×rows grid of bars at varying heights driven by sin/cos.

import { pointsStr } from '../utils/isometric.js';
import { createSVGElement } from '../renderer/svg.js';
import { deriveFaceColors } from '../utils/color.js';

export function renderWave(layer, isoCtx) {
  const { W, D, z, H } = isoCtx;
  const cols = layer.cols ?? 6;
  const rows = layer.rows ?? 6;
  const freq = layer.freq ?? 1.5;

  const { stroke } = deriveFaceColors(layer.color ?? '#ffffff');
  const FILL  = layer.fillColor ?? '#2B2B2B';
  const GAP   = 0.05;
  const sAttrs = { fill: FILL, stroke, 'stroke-width': String(layer.strokeWidth ?? 1), 'stroke-linejoin': 'round' };

  const g = createSVGElement('g', { id: `layer-${layer.id}`, class: 'layer layer--wave' });

  const cellW = W / cols;
  const cellD = D / rows;

  const cells = [];
  for (let row = 0; row < rows; row++) {
    for (let col = 0; col < cols; col++) {
      const u = col / Math.max(cols - 1, 1);
      const v = row / Math.max(rows - 1, 1);
      const t = (Math.sin(u * Math.PI * 2 * freq) + Math.cos(v * Math.PI * 2 * freq)) * 0.5;
      const cellH = Math.max(0.15, H * (0.35 + 0.35 * (t + 1) * 0.5));
      cells.push({ col, row, cellH });
    }
  }

  // Painter's order: ascending (col + row) = back-to-front diagonal.
  cells.sort((a, b) => (a.col + a.row) - (b.col + b.row));

  for (const { col, row, cellH } of cells) {
    const x0   = col * cellW + GAP;
    const x1   = (col + 1) * cellW - GAP;
    const y0   = row * cellD + GAP;
    const y1   = (row + 1) * cellD - GAP;
    const zTop = z + cellH;

    g.appendChild(createSVGElement('polygon', {
      points: pointsStr([[x1,y0,zTop],[x1,y1,zTop],[x1,y1,z],[x1,y0,z]]),
      ...sAttrs,
    }));
    g.appendChild(createSVGElement('polygon', {
      points: pointsStr([[x0,y1,zTop],[x1,y1,zTop],[x1,y1,z],[x0,y1,z]]),
      ...sAttrs,
    }));
    g.appendChild(createSVGElement('polygon', {
      points: pointsStr([[x0,y0,zTop],[x1,y0,zTop],[x1,y1,zTop],[x0,y1,zTop]]),
      ...sAttrs,
    }));
  }

  return g;
}
