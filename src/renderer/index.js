// Orchestrates full-stack render.
// Iterates layers bottom-up, calls the correct base-type renderer,
// and assembles the final SVG tree inside the provided SVG element.

import { ISO } from '../utils/isometric.js';
import { createSVGElement, clearChildren } from './svg.js';
import { renderSolidBlock } from '../layers/solid-block.js';
import { renderNodes } from '../layers/nodes.js';
import { renderWave } from '../layers/wave.js';
import { renderPins } from '../layers/pins.js';
import { renderFrame } from '../layers/frame.js';
import { renderFlat }  from '../layers/flat.js';
import { renderHub }        from '../layers/hub.js';
import { renderContainers } from '../layers/containers.js';
import { renderTerrain }    from '../layers/terrain.js';
import { renderHubSpoke }   from '../layers/hubspoke.js';
import { applyModifiers } from '../utils/modifiers.js';

const LAYER_RENDERERS = {
  'solid-block': renderSolidBlock,
  'nodes':       renderNodes,
  'wave':        renderWave,
  'pins':        renderPins,
  'frame':       renderFrame,
  'flat':        renderFlat,
  'hub':         renderHub,
  'containers':  renderContainers,
  'terrain':     renderTerrain,
  'hubspoke':    renderHubSpoke,
};

const CANVAS_PAD = 160;

// Computes SVG canvas dimensions and the stack origin from the stack's actual
// screen-space bounding box, so the canvas always fits the content exactly.
function computeLayout(W, D, totalH) {
  const hw = ISO.TILE_W / 2;
  const hh = ISO.TILE_H / 2;
  const minSx = -D * hw;
  const maxSx =  W * hw;
  const minSy = -totalH * ISO.ELEV;
  const maxSy =  (W + D) * hh;
  return {
    svgW: Math.ceil(maxSx - minSx + 2 * CANVAS_PAD),
    svgH: Math.ceil(maxSy - minSy + 2 * CANVAS_PAD),
    ox:   CANVAS_PAD - minSx,
    oy:   CANVAS_PAD - minSy,
  };
}

// config: { W?, D?, layerH? }
export function renderStack(layers, svgEl, config = {}) {
  const {
    W      = 6,
    D      = 6,
    layerH = 2,
  } = config;

  const totalH = Math.max(1, layers.reduce((acc, l) => acc + (l.gap ?? 0) + (l.height ?? layerH), 0));
  clearChildren(svgEl);

  const { svgW, svgH, ox, oy } = computeLayout(W, D, totalH);
  svgEl.setAttribute('width',  svgW);
  svgEl.setAttribute('height', svgH);

  const root = createSVGElement('g', {
    id: 'stack-root',
    transform: `translate(${ox},${oy})`,
  });

  // Pre-pass: record each layer's z start so modifiers can reference adjacent layers.
  const zStarts = [];
  { let zAcc = 0; for (const layer of layers) { zAcc += layer.gap ?? 0; zStarts.push(zAcc); zAcc += layer.height ?? layerH; } }

  let currentZ = 0;
  for (let i = 0; i < layers.length; i++) {
    const layer = layers[i];
    const renderer = LAYER_RENDERERS[layer.type];
    currentZ += layer.gap ?? 0;

    if (!renderer) { currentZ += layerH; continue; }
    const H = layer.height ?? layerH;
    if (layer.visible === false) { currentZ += H; continue; }

    const isoCtx = {
      W, D, z: currentZ, H,
      belowSurfaceZ: i > 0 ? zStarts[i - 1] + (layers[i - 1].slabHeight ?? 0) : null,
      aboveSurfaceZ: i < layers.length - 1 ? zStarts[i + 1] : null,
    };
    const baseEl = renderer(layer, isoCtx);
    if (!baseEl) { currentZ += H; continue; }

    const { before, after } = applyModifiers(layer, isoCtx);

    const layerGroup = createSVGElement('g', { id: `layer-group-${layer.id}` });
    before.forEach(el => layerGroup.appendChild(el));
    layerGroup.appendChild(baseEl);
    after.forEach(el => layerGroup.appendChild(el));

    const hasNodeFills = layer.nodeFillVisible !== undefined;
    if (layer.fillVisible === false) {
      layerGroup.querySelectorAll('*:not(clipPath *)').forEach(el => {
        if (hasNodeFills && el.closest('.node-cube')) return;
        const f = el.getAttribute('fill');
        if (f && f !== 'none') el.setAttribute('fill', 'none');
      });
    }
    if (layer.nodeFillVisible === false) {
      layerGroup.querySelectorAll('.node-cube *').forEach(el => {
        const f = el.getAttribute('fill');
        if (f && f !== 'none') el.setAttribute('fill', 'none');
      });
    }
    if (layer.strokeVisible === false) {
      layerGroup.querySelectorAll('*').forEach(el => {
        const s = el.getAttribute('stroke');
        if (s && s !== 'none') el.setAttribute('stroke', 'none');
      });
    }

    root.appendChild(layerGroup);

    currentZ += H;
  }

  svgEl.appendChild(root);
}
