import { isoProject, ISO } from '../utils/isometric.js';
import { createSVGElement } from '../renderer/svg.js';
import { deriveFaceColors } from '../utils/color.js';

function mk(tag, attrs, parent) {
  const el = createSVGElement(tag, attrs);
  if (parent) parent.appendChild(el);
  return el;
}

function pg(pts, fill, fo, stroke, sw, so, parent) {
  return mk('polygon', {
    points: pts.map(([x, y]) => `${x.toFixed(2)},${y.toFixed(2)}`).join(' '),
    fill, 'fill-opacity': fo,
    stroke, 'stroke-width': sw, 'stroke-opacity': so,
    'stroke-linejoin': 'round',
  }, parent);
}

function ln(x1, y1, x2, y2, stroke, sw, so, dasharray, parent) {
  const el = mk('line', {
    x1: x1.toFixed(2), y1: y1.toFixed(2),
    x2: x2.toFixed(2), y2: y2.toFixed(2),
    stroke, 'stroke-width': sw, 'stroke-opacity': so,
    'stroke-linecap': 'round',
  }, parent);
  if (dasharray) el.setAttribute('stroke-dasharray', dasharray);
  return el;
}

function circ(cx, cy, r, fill, fo, parent) {
  return mk('circle', {
    cx: cx.toFixed(2), cy: cy.toFixed(2), r,
    fill, 'fill-opacity': fo,
  }, parent);
}

function drawMiniCube(wx, wy, wz, s, h, fill, stroke, sw, toScreen, parent) {
  const cubeGroup = mk('g', { class: 'node-cube' }, parent);
  const p = (x, y, z) => toScreen(x, y, z);
  const BLb = p(wx,     wy + s, wz);
  const BRb = p(wx + s, wy + s, wz);
  const TRb = p(wx + s, wy,     wz);
  const BLt = p(wx,     wy + s, wz + h);
  const BRt = p(wx + s, wy + s, wz + h);
  const TRt = p(wx + s, wy,     wz + h);
  const TLt = p(wx,     wy,     wz + h);
  pg([BLb, BRb, BRt, BLt], fill, 1.00, stroke, sw, 0.90, cubeGroup);
  pg([BRb, TRb, TRt, BRt], fill, 0.75, stroke, sw, 0.90, cubeGroup);
  pg([BLt, BRt, TRt, TLt], fill, 0.55, stroke, sw, 1.00, cubeGroup);
}

// Draws the full W×D hub slab — identical face set and opacity to solid-block
function drawHubSlab(z0, z1, w, d, fill, stroke, sw, toScreen, parent) {
  const p = (x, y, z) => toScreen(x, y, z);
  // Right face (x=w), Front face (y=d), Top face — no back faces, matching solid-block
  pg([p(w,0,z1), p(w,d,z1), p(w,d,z0), p(w,0,z0)], fill, 1, stroke, sw, 1, parent);
  pg([p(0,d,z1), p(w,d,z1), p(w,d,z0), p(0,d,z0)], fill, 1, stroke, sw, 1, parent);
  pg([p(0,0,z1), p(w,0,z1), p(w,d,z1), p(0,d,z1)], fill, 1, stroke, sw, 1, parent);
}

export function renderHubSpoke(layer, isoCtx) {
  const { W, D, z: baseZ, H } = isoCtx;
  const {
    spokeCount  = 6,
    cubeSize    = 0.7,
    spokeRadius = 9,
    fillColor   = '#2B2B2B',
    strokeWidth = 1.2,
    showDots    = true,
  } = layer;

  const { stroke } = deriveFaceColors(layer.color ?? '#ffffff');

  const g = createSVGElement('g', { id: `layer-${layer.id}`, class: 'layer layer--hubspoke' });

  const toScreen = (x, y, z) => {
    const { sx, sy } = isoProject(x, y, z);
    return [sx, sy];
  };

  const hubCX = W / 2;
  const hubCY = D / 2;

  const TW = ISO.TILE_W, TH = ISO.TILE_H;

  const effectiveHeight = H;
  const slabBaseZ = baseZ;
  const slabTopZ  = baseZ + effectiveHeight;
  const cubeTopZ  = slabTopZ;

  // Equal screen-space radius for all spokes (geometric mean of tile half-widths).
  const R = spokeRadius * Math.sqrt((TW / 2) * (TH / 2));

  const endpoints = [];
  for (let i = 0; i < spokeCount; i++) {
    const theta = (i / spokeCount) * 2 * Math.PI - Math.PI / 2;
    // Circular (not elliptical) screen-space distribution → equal spoke length
    const sdx = Math.cos(theta) * R;
    const sdy = Math.sin(theta) * R;
    const dx = (sdx / (TW / 2) + sdy / (TH / 2)) / 2;
    const dy = (sdy / (TH / 2) - sdx / (TW / 2)) / 2;
    endpoints.push({ wx: hubCX + dx, wy: hubCY + dy });
  }

  const sorted = [...endpoints].sort((a, b) => (a.wx + a.wy) - (b.wx + b.wy));
  const slabFrontDepth = W + D;

  // 1. Back mini cubes (behind the hub slab in painter's order)
  for (const { wx, wy } of sorted) {
    if (wx + wy > slabFrontDepth) continue;
    drawMiniCube(wx - cubeSize / 2, wy - cubeSize / 2, slabBaseZ, cubeSize, effectiveHeight, fillColor, stroke, strokeWidth, toScreen, g);
    if (showDots) {
      const [dx, dy] = toScreen(wx, wy, cubeTopZ);
      circ(dx, dy, 3.5, stroke, 0.95, g);
      circ(dx, dy, 7,   stroke, 0.10, g);
      circ(dx, dy, 14,  stroke, 0.04, g);
    }
  }

  // 2. Hub slab — full W×D footprint
  drawHubSlab(slabBaseZ, slabTopZ, W, D, fillColor, stroke, strokeWidth, toScreen, g);

  // 3. Spokes from slab top center to cube top-face center
  const [hsx, hsy] = toScreen(hubCX, hubCY, slabTopZ);
  for (const { wx, wy } of endpoints) {
    const [esx, esy] = toScreen(wx, wy, cubeTopZ);
    ln(hsx, hsy, esx, esy, stroke, strokeWidth * 0.8, 0.55, '3 5', g);
  }

  // 4. Front mini cubes (in front of hub slab)
  for (const { wx, wy } of sorted) {
    if (wx + wy <= slabFrontDepth) continue;
    drawMiniCube(wx - cubeSize / 2, wy - cubeSize / 2, slabBaseZ, cubeSize, effectiveHeight, fillColor, stroke, strokeWidth, toScreen, g);
    if (showDots) {
      const [dx, dy] = toScreen(wx, wy, cubeTopZ);
      circ(dx, dy, 3.5, stroke, 0.95, g);
      circ(dx, dy, 7,   stroke, 0.10, g);
      circ(dx, dy, 14,  stroke, 0.04, g);
    }
  }

  // 5. Hub center dot + glow
  if (showDots) {
    const [hx, hy] = toScreen(hubCX, hubCY, slabTopZ);
    circ(hx, hy, 5,  stroke, 1.00, g);
    circ(hx, hy, 10, stroke, 0.14, g);
    circ(hx, hy, 20, stroke, 0.05, g);
  }

  return g;
}
