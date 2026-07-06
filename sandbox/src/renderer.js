// Minimal stack renderer for sandbox — mirrors the logic in @stack/renderer/index.js
// but registers only the experimental layer types.

import { ISO } from '@stack/utils/isometric.js';
import { createSVGElement, clearChildren } from '@stack/renderer/svg.js';
import { renderPyramid } from './layers/pyramid.js';
import { renderWave }    from './layers/wave.js';
import { renderArch }    from './layers/arch.js';
import { renderPins }    from '@stack/layers/pins.js';

const RENDERERS = {
  pyramid: renderPyramid,
  wave:    renderWave,
  arch:    renderArch,
  pins:    renderPins,
};

function computeOrigin(W, D, totalH, svgW, svgH) {
  const hw = ISO.TILE_W / 2;
  const hh = ISO.TILE_H / 2;
  return {
    x: svgW / 2 - (-D * hw + W * hw) / 2,
    y: svgH / 2 - ((-totalH * ISO.ELEV) + (W + D) * hh) / 2,
  };
}

export function renderSandboxStack(layers, svgEl, config = {}) {
  const { W = 6, D = 6, svgW = 600, svgH = 400 } = config;
  const totalH = layers.reduce((acc, l) => acc + (l.gap ?? 0) + (l.height ?? 2), 0);

  clearChildren(svgEl);
  const origin = computeOrigin(W, D, totalH, svgW, svgH);
  const root = createSVGElement('g', {
    id: 'stack-root',
    transform: `translate(${origin.x},${origin.y})`,
  });

  let currentZ = 0;
  for (const layer of layers) {
    currentZ += layer.gap ?? 0;
    const renderer = RENDERERS[layer.type];
    const H = layer.height ?? 2;
    if (renderer) {
      const el = renderer(layer, { W, D, z: currentZ, H });
      if (el) root.appendChild(el);
    }
    currentZ += H;
  }

  svgEl.appendChild(root);
}
