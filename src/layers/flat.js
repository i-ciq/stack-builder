// Flat layer: a zero-height surface with an optional pattern overlay.
// Patterns are clipped to the isometric top-face rhombus.

import { isoProject } from '../utils/isometric.js';
import { createSVGElement } from '../renderer/svg.js';
import { deriveFaceColors } from '../utils/color.js';

// isoCtx: { W, D, z, H }
export function renderFlat(layer, isoCtx) {
  const { W, D, z } = isoCtx;
  const { stroke }  = deriveFaceColors(layer.color ?? '#ffffff');
  const sw          = layer.strokeWidth ?? 1;
  const pattern     = layer.pattern     ?? 'grid';
  const cols        = Math.max(1, Math.round(layer.patternCols ?? 6));
  const rows        = Math.max(1, Math.round(layer.patternRows ?? 6));
  const lineStyle   = layer.lineStyle   ?? 'solid';
  const fillColor          = layer.fillColor          ?? '#2B2B2B';
  const fillOpacity        = layer.fillOpacity        ?? 1;
  const dotSize            = layer.dotSize            ?? 0.15;
  const intersectionDots   = layer.intersectionDots   === true;
  const intersectionDotSize = layer.intersectionDotSize ?? 0.08;

  const g = createSVGElement('g', { id: `layer-${layer.id}`, class: 'layer layer--flat' });

  // Top-face rhombus corners
  const c0 = isoProject(0, 0, z);
  const c1 = isoProject(W, 0, z);
  const c2 = isoProject(W, D, z);
  const c3 = isoProject(0, D, z);
  const pts = `${c0.sx},${c0.sy} ${c1.sx},${c1.sy} ${c2.sx},${c2.sy} ${c3.sx},${c3.sy}`;

  // Clip path so pattern elements don't bleed outside the rhombus
  const clipId = `flat-clip-${layer.id}`;
  const defs = createSVGElement('defs');
  const clipPath = createSVGElement('clipPath', { id: clipId });
  const clipPoly = createSVGElement('polygon', { points: pts });
  clipPath.appendChild(clipPoly);
  defs.appendChild(clipPath);
  g.appendChild(defs);

  // Background fill (optional)
  if (layer.showFill !== false) {
    g.appendChild(createSVGElement('polygon', {
      points: pts,
      fill: fillColor,
      'fill-opacity': fillOpacity,
      stroke: 'none',
    }));
  }

  // Pattern group — clipped to rhombus
  const patG = createSVGElement('g', { 'clip-path': `url(#${clipId})` });
  const dash = lineStyle === 'dashed' ? '4 3' : null;

  function addLine(x0, y0, x1, y1) {
    const a = isoProject(x0, y0, z);
    const b = isoProject(x1, y1, z);
    const attrs = {
      x1: a.sx, y1: a.sy, x2: b.sx, y2: b.sy,
      stroke,
      'stroke-width': sw,
      'stroke-linecap': 'round',
    };
    if (dash) attrs['stroke-dasharray'] = dash;
    patG.appendChild(createSVGElement('line', attrs));
  }

  // Draw a line already in screen coordinates (used by radial).
  function addScreenLine(sx0, sy0, sx1, sy1) {
    const attrs = {
      x1: sx0, y1: sy0, x2: sx1, y2: sy1,
      stroke,
      'stroke-width': sw,
      'stroke-linecap': 'round',
    };
    if (dash) attrs['stroke-dasharray'] = dash;
    patG.appendChild(createSVGElement('line', attrs));
  }

  // ── Grid ──────────────────────────────────────────────────────────────
  if (pattern === 'grid') {
    for (let i = 0; i <= cols; i++) addLine(i * W / cols, 0,         i * W / cols, D);
    for (let j = 0; j <= rows; j++) addLine(0,            j * D / rows, W,          j * D / rows);
  }

  // ── Stripes ───────────────────────────────────────────────────────────
  if (pattern === 'stripes') {
    for (let j = 0; j <= rows; j++) addLine(0, j * D / rows, W, j * D / rows);
  }

  // ── Dots ──────────────────────────────────────────────────────────────
  if (pattern === 'dots') {
    const p0 = isoProject(0,        0, z);
    const p1 = isoProject(W / cols, 0, z);
    const cellPx = Math.hypot(p1.sx - p0.sx, p1.sy - p0.sy);
    const r = Math.max(1, dotSize * cellPx);
    for (let i = 0; i <= cols; i++) {
      for (let j = 0; j <= rows; j++) {
        const { sx, sy } = isoProject(i * W / cols, j * D / rows, z);
        patG.appendChild(createSVGElement('circle', { cx: sx, cy: sy, r, fill: stroke, stroke: 'none' }));
      }
    }
  }

  // ── Triangles ─────────────────────────────────────────────────────────
  if (pattern === 'triangles') {
    // Grid lines (X and Y directions)
    for (let i = 0; i <= cols; i++) addLine(i * W / cols, 0,            i * W / cols, D);
    for (let j = 0; j <= rows; j++) addLine(0,            j * D / rows, W,            j * D / rows);
    // Third family: x+y = constant → projects as horizontal screen lines.
    const steps = cols + rows;
    const pad   = W + D;
    for (let k = 0; k <= steps; k++) {
      const s = (k / steps) * (W + D);
      addLine(-pad, s + pad, s + pad, -pad);
    }
  }

  // ── Checkerboard ──────────────────────────────────────────────────────
  if (pattern === 'checkerboard') {
    for (let i = 0; i < cols; i++) {
      for (let j = 0; j < rows; j++) {
        if ((i + j) % 2 !== 0) continue;
        const x0 = i       * W / cols;
        const x1 = (i + 1) * W / cols;
        const y0 = j       * D / rows;
        const y1 = (j + 1) * D / rows;
        const p0 = isoProject(x0, y0, z);
        const p1 = isoProject(x1, y0, z);
        const p2 = isoProject(x1, y1, z);
        const p3 = isoProject(x0, y1, z);
        patG.appendChild(createSVGElement('polygon', {
          points: `${p0.sx},${p0.sy} ${p1.sx},${p1.sy} ${p2.sx},${p2.sy} ${p3.sx},${p3.sy}`,
          fill: stroke,
          stroke: 'none',
        }));
      }
    }
  }

  // ── Radial ────────────────────────────────────────────────────────────
  if (pattern === 'radial') {
    const center = isoProject(W / 2, D / 2, z);
    // Diagonal of the rhombus in screen space — use as safe radius
    const corner = isoProject(W, D, z);
    const R = Math.hypot(corner.sx - c0.sx, corner.sy - c0.sy);
    const count = Math.max(3, cols * 2);
    for (let k = 0; k < count; k++) {
      const θ = (k / count) * Math.PI * 2;
      addScreenLine(
        center.sx, center.sy,
        center.sx + R * Math.cos(θ),
        center.sy + R * Math.sin(θ),
      );
    }
  }

  // ── Concentric ────────────────────────────────────────────────────────
  if (pattern === 'concentric') {
    const N = Math.max(1, cols);
    for (let k = 1; k <= N; k++) {
      const s  = k / N;
      const hw = s * W / 2;
      const hd = s * D / 2;
      const cx = W / 2;
      const cy = D / 2;
      // Rectangle in grid space centered at (cx, cy) with half-extents (hw, hd)
      addLine(cx - hw, cy - hd, cx + hw, cy - hd);
      addLine(cx + hw, cy - hd, cx + hw, cy + hd);
      addLine(cx + hw, cy + hd, cx - hw, cy + hd);
      addLine(cx - hw, cy + hd, cx - hw, cy - hd);
    }
  }

  g.appendChild(patG);

  // Intersection dots — small circles at grid vertex positions, clipped to rhombus
  if (intersectionDots && (pattern === 'grid' || pattern === 'triangles' || pattern === 'stripes')) {
    const p0 = isoProject(0,        0, z);
    const p1 = isoProject(W / cols, 0, z);
    const cellPx = Math.hypot(p1.sx - p0.sx, p1.sy - p0.sy);
    const r = Math.max(0.5, intersectionDotSize * cellPx);
    const dotsG = createSVGElement('g', { 'clip-path': `url(#${clipId})` });
    for (let i = 0; i <= cols; i++) {
      for (let j = 0; j <= rows; j++) {
        const { sx, sy } = isoProject(i * W / cols, j * D / rows, z);
        dotsG.appendChild(createSVGElement('circle', { cx: sx, cy: sy, r, fill: stroke, stroke: 'none' }));
      }
    }
    g.appendChild(dotsG);
  }

  // Edge outline — drawn last so it sits on top of fill + pattern
  if (layer.showEdge) {
    g.appendChild(createSVGElement('polygon', {
      points: pts,
      fill: 'none',
      stroke,
      'stroke-width': sw,
      'stroke-linejoin': 'round',
    }));
  }

  return g;
}
