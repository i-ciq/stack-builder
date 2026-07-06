// Containers layer: N independent wireframe boxes arranged on the footprint.
// Each box renders 12 edges with a back-to-front opacity gradient, matching
// the frame layer's visual language at a smaller scale.

import { isoProject } from '../utils/isometric.js';
import { createSVGElement } from '../renderer/svg.js';
import { deriveFaceColors } from '../utils/color.js';

const INSET = 0.15;
const GAP   = 0.28;

function computeBoxes(count, axis, W, D) {
  const boxes = [];
  if (axis === 'y') {
    const boxD = (D - 2 * INSET - (count - 1) * GAP) / count;
    for (let i = 0; i < count; i++) {
      const y0 = INSET + i * (boxD + GAP);
      boxes.push({ x0: INSET, x1: W - INSET, y0, y1: y0 + boxD });
    }
  } else if (axis === 'grid') {
    const cols = count <= 4 ? 2 : 3;
    const rows = Math.ceil(count / cols);
    const boxW = (W - 2 * INSET - (cols - 1) * GAP) / cols;
    const boxD = (D - 2 * INSET - (rows - 1) * GAP) / rows;
    let n = 0;
    outer: for (let j = 0; j < rows; j++) {
      for (let i = 0; i < cols; i++) {
        if (n >= count) break outer;
        const x0 = INSET + i * (boxW + GAP);
        const y0 = INSET + j * (boxD + GAP);
        boxes.push({ x0, x1: x0 + boxW, y0, y1: y0 + boxD });
        n++;
      }
    }
  } else { // 'x' (default)
    const boxW = (W - 2 * INSET - (count - 1) * GAP) / count;
    for (let i = 0; i < count; i++) {
      const x0 = INSET + i * (boxW + GAP);
      boxes.push({ x0, x1: x0 + boxW, y0: INSET, y1: D - INSET });
    }
  }
  return boxes;
}

// isoCtx: { W, D, z, H }
export function renderContainers(layer, isoCtx) {
  const { W, D, z, H } = isoCtx;
  const zT = z + H;

  const { stroke } = deriveFaceColors(layer.color ?? '#ffffff');
  const sw   = String(layer.strokeWidth ?? 1.5);
  const dash = (layer.lineStyle ?? 'dashed') === 'dashed' ? '4 3' : null;

  const g = createSVGElement('g', { id: `layer-${layer.id}`, class: 'layer layer--containers' });

  const boxes = computeBoxes(layer.count ?? 3, layer.axis ?? 'x', W, D);
  boxes.sort((a, b) => (a.x0 + a.y0) - (b.x0 + b.y0));

  for (const { x0, x1, y0, y1 } of boxes) {
    const minD  = x0 + y0;
    const range = (x1 + y1) - minD || 1;

    function gradOp(avgDepth) {
      return 0.15 + ((avgDepth - minD) / range) * 0.85;
    }

    function edge(ax, ay, az, bx, by, bz, opacity) {
      const a = isoProject(ax, ay, az);
      const b = isoProject(bx, by, bz);
      const attrs = {
        stroke, 'stroke-width': sw,
        opacity: String(+Math.min(1, opacity).toFixed(3)),
        'stroke-linecap': 'round',
      };
      if (dash) attrs['stroke-dasharray'] = dash;
      g.appendChild(createSVGElement('line', { x1: a.sx, y1: a.sy, x2: b.sx, y2: b.sy, ...attrs }));
    }

    // Mid-depths for the four horizontal edges (avg of their two corner depths)
    const dXlo = (x0 + x1) / 2 + y0; // x0y0→x1y0  and top equivalent
    const dYhi = x1 + (y0 + y1) / 2; // x1y0→x1y1  and top equivalent
    const dXhi = (x0 + x1) / 2 + y1; // x1y1→x0y1  and top equivalent
    const dYlo = x0 + (y0 + y1) / 2; // x0y1→x0y0  and top equivalent

    // Bottom edges — gradient opacity × 0.3
    edge(x0, y0, z,  x1, y0, z,  gradOp(dXlo) * 0.3);
    edge(x1, y0, z,  x1, y1, z,  gradOp(dYhi) * 0.3);
    edge(x1, y1, z,  x0, y1, z,  gradOp(dXhi) * 0.3);
    edge(x0, y1, z,  x0, y0, z,  gradOp(dYlo) * 0.3);

    // Vertical edges — opacity from corner depth
    edge(x0, y0, z,  x0, y0, zT, gradOp(x0 + y0));
    edge(x1, y0, z,  x1, y0, zT, gradOp(x1 + y0));
    edge(x1, y1, z,  x1, y1, zT, gradOp(x1 + y1));
    edge(x0, y1, z,  x0, y1, zT, gradOp(x0 + y1));

    // Top edges — full gradient opacity
    edge(x0, y0, zT, x1, y0, zT, gradOp(dXlo));
    edge(x1, y0, zT, x1, y1, zT, gradOp(dYhi));
    edge(x1, y1, zT, x0, y1, zT, gradOp(dXhi));
    edge(x0, y1, zT, x0, y0, zT, gradOp(dYlo));
  }

  return g;
}
