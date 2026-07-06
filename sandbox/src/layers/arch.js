// Arch / gateway: two pillars + a lintel, hollow interior.
// Good for representing infrastructure boundaries, environments, or network gateways.

import { pointsStr } from '@stack/utils/isometric.js';
import { createSVGElement } from '@stack/renderer/svg.js';
import { deriveFaceColors } from '@stack/utils/color.js';

export function renderArch(layer, isoCtx) {
  const { W, D, z, H } = isoCtx;
  const thickness = layer.thickness ?? 1.0;
  const lintelH   = layer.lintelH   ?? 0.7;

  const { stroke } = deriveFaceColors(layer.color ?? '#ffffff');
  const FILL  = '#2B2B2B';
  const sAttrs = { fill: FILL, stroke, 'stroke-width': '1.2', 'stroke-linejoin': 'round' };

  const g = createSVGElement('g', { id: `layer-${layer.id}`, class: 'layer layer--arch' });

  const pillarH = H - lintelH;

  function block(x0, x1, y0, y1, z0, z1) {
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

  // Paint order: back-left pillar first, then back-right/front-left, then lintel on top.
  // Left pillar (lower x = further back-left in isometric).
  block(0, thickness, 0, D, z, z + pillarH);
  // Right pillar (higher x = more front-right).
  block(W - thickness, W, 0, D, z, z + pillarH);
  // Lintel spans full width, sits on top of pillars.
  block(0, W, 0, D, z + pillarH, z + H);

  return g;
}
