// Stepped pyramid (ziggurat): N horizontal tiers, each smaller and centered.
// Good for representing hierarchical security zones or abstraction levels.

import { pointsStr } from '@stack/utils/isometric.js';
import { createSVGElement } from '@stack/renderer/svg.js';
import { deriveFaceColors } from '@stack/utils/color.js';

export function renderPyramid(layer, isoCtx) {
  const { W, D, z, H } = isoCtx;
  const steps     = layer.steps     ?? 5;
  const taperFrac = layer.taperFrac ?? 0.30; // how much W to shave per side at the top step

  const { stroke } = deriveFaceColors(layer.color ?? '#ffffff');
  const FILL = '#2B2B2B';
  const sAttrs = { fill: FILL, stroke, 'stroke-width': '1.2', 'stroke-linejoin': 'round' };

  const g = createSVGElement('g', { id: `layer-${layer.id}`, class: 'layer layer--pyramid' });

  const stepH    = H / steps;
  const maxTaper = W * taperFrac; // total inset at the topmost step

  // Render bottom→top so higher steps paint over lower ones.
  for (let s = 0; s < steps; s++) {
    const t  = steps > 1 ? s * maxTaper / (steps - 1) : 0;
    const x0 = t, x1 = W - t;
    const y0 = t, y1 = D - t;
    const z0 = z + s * stepH;
    const z1 = z0 + stepH;

    // Standard three-face order: right, left, top.
    g.appendChild(createSVGElement('polygon', {
      points: pointsStr([[x1,y0,z1],[x1,y1,z1],[x1,y1,z0],[x1,y0,z0]]),
      ...sAttrs,
    }));
    g.appendChild(createSVGElement('polygon', {
      points: pointsStr([[x0,y1,z1],[x1,y1,z1],[x1,y1,z0],[x0,y1,z0]]),
      ...sAttrs,
    }));
    g.appendChild(createSVGElement('polygon', {
      points: pointsStr([[x0,y0,z1],[x1,y0,z1],[x1,y1,z1],[x0,y1,z1]]),
      ...sAttrs,
    }));
  }

  return g;
}
