import { isoProject } from '../utils/isometric.js';
import { createSVGElement } from '../renderer/svg.js';
import { deriveFaceColors } from '../utils/color.js';

// Renders a single flat isometric diamond at layer z.
// No height, no vertical edges — just the top-face polygon with optional inner grid lines.
export function renderPlane(layer, isoCtx) {
  const { W, D, z } = isoCtx;
  const { stroke }   = deriveFaceColors(layer.color ?? '#404560');
  const sw           = layer.strokeWidth   ?? 1;
  const fillColor    = layer.fillColor     ?? '#ffffff';
  const fillOpacity  = layer.fillOpacity   ?? 0.02;
  const strokeOpacity  = layer.strokeOpacity  ?? 0.9;
  const gridDivisions  = Math.round(layer.gridDivisions ?? 2);
  const gridColor      = layer.gridColor      ?? '#303050';
  const gridOpacity    = layer.gridOpacity    ?? 0.4;
  const gridStrokeWidth = layer.gridStrokeWidth ?? 0.4;

  const g = createSVGElement('g', { id: `layer-${layer.id}`, class: 'layer layer--plane' });

  // Top-face corners
  const c0 = isoProject(0, 0, z);
  const c1 = isoProject(W, 0, z);
  const c2 = isoProject(W, D, z);
  const c3 = isoProject(0, D, z);
  const pts = `${c0.sx},${c0.sy} ${c1.sx},${c1.sy} ${c2.sx},${c2.sy} ${c3.sx},${c3.sy}`;

  const poly = createSVGElement('polygon', {
    points: pts,
    fill: fillColor,
    'fill-opacity': String(fillOpacity),
    stroke,
    'stroke-width': String(sw),
    'stroke-opacity': String(strokeOpacity),
    'stroke-linejoin': 'round',
  });
  g.appendChild(poly);

  if (gridDivisions > 0) {
    const stepX = W / (gridDivisions + 1);
    const stepY = D / (gridDivisions + 1);

    for (let i = 1; i <= gridDivisions; i++) {
      // Lines parallel to the Y axis (constant x, varying y)
      const a0 = isoProject(stepX * i, 0, z);
      const a1 = isoProject(stepX * i, D, z);
      g.appendChild(createSVGElement('line', {
        x1: String(a0.sx), y1: String(a0.sy),
        x2: String(a1.sx), y2: String(a1.sy),
        stroke: gridColor,
        'stroke-width': String(gridStrokeWidth),
        'stroke-opacity': String(gridOpacity),
      }));

      // Lines parallel to the X axis (constant y, varying x)
      const b0 = isoProject(0, stepY * i, z);
      const b1 = isoProject(W, stepY * i, z);
      g.appendChild(createSVGElement('line', {
        x1: String(b0.sx), y1: String(b0.sy),
        x2: String(b1.sx), y2: String(b1.sy),
        stroke: gridColor,
        'stroke-width': String(gridStrokeWidth),
        'stroke-opacity': String(gridOpacity),
      }));
    }
  }

  return g;
}
