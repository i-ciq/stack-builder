// Base type: field of isometric nodes.
// Renders a cols×rows grid of small isometric cubes with clear visible gaps between them.
// Grid dimensions are derived automatically from layer.count via autoGrid().
// No modifier logic here — modifiers are applied by utils/modifiers.js after.

import { pointsStr, autoGrid, ISO } from '../utils/isometric.js';
import { createSVGElement } from '../renderer/svg.js';
import { deriveFaceColors } from '../utils/color.js';

// Renders a single small isometric cube at grid position (nx, ny, nz).
// colors.stroke may be null — when null, faces are rendered with no stroke.
function renderCube(id, nx, ny, nz, nW, nD, nH, colors) {
  const g = createSVGElement('g', { id, class: 'node-cube' });
  const sAttrs = colors.stroke
    ? { stroke: colors.stroke, 'stroke-width': colors.strokeW, 'stroke-linejoin': 'round' }
    : { stroke: 'none' };

  // Painter's order: right face first, then left face, then top.
  g.appendChild(createSVGElement('polygon', {
    points: pointsStr([[nx+nW,ny,nz+nH],[nx+nW,ny+nD,nz+nH],[nx+nW,ny+nD,nz],[nx+nW,ny,nz]]),
    fill: colors.right, ...sAttrs,
  }));

  g.appendChild(createSVGElement('polygon', {
    points: pointsStr([[nx,ny+nD,nz+nH],[nx+nW,ny+nD,nz+nH],[nx+nW,ny+nD,nz],[nx,ny+nD,nz]]),
    fill: colors.left, ...sAttrs,
  }));

  g.appendChild(createSVGElement('polygon', {
    points: pointsStr([[nx,ny,nz+nH],[nx+nW,ny,nz+nH],[nx+nW,ny+nD,nz+nH],[nx,ny+nD,nz+nH]]),
    fill: colors.top, ...sAttrs,
  }));

  return g;
}

// Returns the grid layout and per-node positions for a nodes layer.
// Exported so modifier functions can compute geometry without re-deriving it.
// inset > 0 shrinks the effective tile area by that amount on all four sides,
// keeping nodes inside the container footprint when grouping is active.
// Returns: { positions: [{nx, ny, nW, nD, col, row}], cols, rows, nodeSize, cubeH, innerGapX, innerGapD }
export function getNodePositions(layer, isoCtx, inset = 0) {
  const { W, D } = isoCtx;
  const { cols, rows } = autoGrid(layer.count ?? 9);
  const effectiveW = W - 2 * inset;
  const effectiveD = D - 2 * inset;
  const nodeFill = layer.nodeSize ?? 0.75;
  const nodeSize = Math.min(effectiveW / cols, effectiveD / rows) * nodeFill;

  const innerGapX = cols > 1 ? (effectiveW - cols * nodeSize) / (cols - 1) : 0;
  const innerGapD = rows > 1 ? (effectiveD - rows * nodeSize) / (rows - 1) : 0;
  const xOffset   = cols === 1 ? (effectiveW - nodeSize) / 2 : 0;
  const yOffset   = (effectiveD - rows * nodeSize - (rows > 1 ? (rows - 1) * innerGapD : 0)) / 2;

  // Height for visually cubic nodes: equates the screen-space edge length along z
  // with the edge length along x/y, compensating for ELEV < the x/y edge factor.
  const baseCubeH = nodeSize * Math.sqrt((ISO.TILE_W / 2) ** 2 + (ISO.TILE_H / 2) ** 2) / ISO.ELEV;
  const cubeH = baseCubeH * (isoCtx.H / 2);

  const positions = [];
  for (let row = 0; row < rows; row++) {
    for (let col = 0; col < cols; col++) {
      positions.push({
        nx: inset + xOffset + col * (nodeSize + innerGapX),
        ny: inset + yOffset + row * (nodeSize + innerGapD),
        nW: nodeSize,
        nD: nodeSize,
        col,
        row,
      });
    }
  }
  return { positions, cols, rows, nodeSize, cubeH, innerGapX, innerGapD };
}

// isoCtx: { W, D, z, H }
// layer.count controls grid density; autoGrid() computes cols/rows automatically.
export function renderNodes(layer, isoCtx) {
  const { z } = isoCtx;
  const { stroke } = deriveFaceColors(layer.color ?? '#ffffff');
  const grouped = layer.modifiers?.grouping?.enabled;
  const nodeFill = layer.nodeFillColor ?? layer.fillColor ?? '#2B2B2B';
  const colors = {
    top:     nodeFill,
    left:    nodeFill,
    right:   nodeFill,
    stroke,
    strokeW: String(layer.strokeWidth ?? 1),
  };
  const { positions, cubeH } = getNodePositions(layer, isoCtx, grouped ? 0.2 : 0);

  const g = createSVGElement('g', {
    id: `layer-${layer.id}`,
    class: 'layer layer--nodes',
  });

  // Sort by ascending (nx+ny) for correct painter's order, then render.
  const sorted = [...positions].sort((a, b) => (a.nx + a.ny) - (b.nx + b.ny));
  for (const { nx, ny, nW, nD, col, row } of sorted) {
    g.appendChild(renderCube(`${layer.id}-node-${col}-${row}`, nx, ny, z, nW, nD, cubeH, colors));
  }

  return g;
}
