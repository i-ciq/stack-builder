// Frame layer: wireframe cage — all 12 edges of a box, no fills.
// Back edges are faint; front edges are bright. Use for control-plane layers
// that conceptually envelope the rest of the stack.

import { isoProject } from '../utils/isometric.js';
import { createSVGElement } from '../renderer/svg.js';
import { deriveFaceColors } from '../utils/color.js';

// isoCtx: { W, D, z, H }
export function renderFrame(layer, isoCtx) {
  const { W, D, z, H } = isoCtx;
  const zT = z + H;

  const { stroke } = deriveFaceColors(layer.color ?? '#ffffff');
  const sw        = String(layer.strokeWidth ?? 1);
  const lineStyle = layer.lineStyle ?? 'dashed';
  const dash      = lineStyle === 'dashed' ? '4 3' : null;

  const g = createSVGElement('g', { id: `layer-${layer.id}`, class: 'layer layer--frame' });

  function edge(ax, ay, az, bx, by, bz, opacity) {
    const a = isoProject(ax, ay, az);
    const b = isoProject(bx, by, bz);
    const attrs = { stroke, 'stroke-width': sw, opacity: String(opacity), 'stroke-linecap': 'round' };
    if (dash) attrs['stroke-dasharray'] = dash;
    g.appendChild(createSVGElement('line', { x1: a.sx, y1: a.sy, x2: b.sx, y2: b.sy, ...attrs }));
  }

  // Back corner vertical (farthest from viewer: x+y = 0)
  edge(0, 0, z,  0, 0, zT, 0.2);

  // Back horizontal edges (at z and zT)
  edge(0, 0, z,  W, 0, z,  0.2);
  edge(0, 0, z,  0, D, z,  0.2);
  edge(0, 0, zT, W, 0, zT, 0.2);
  edge(0, 0, zT, 0, D, zT, 0.2);

  // Side verticals (mid depth)
  edge(W, 0, z,  W, 0, zT, 0.55);
  edge(0, D, z,  0, D, zT, 0.55);

  // Side horizontals (at z and zT)
  edge(W, 0, z,  W, D, z,  0.55);
  edge(0, D, z,  W, D, z,  0.55);
  edge(W, 0, zT, W, D, zT, 0.55);
  edge(0, D, zT, W, D, zT, 0.55);

  // Front corner vertical (closest to viewer: x+y = W+D)
  edge(W, D, z,  W, D, zT, 1.0);

  return g;
}
