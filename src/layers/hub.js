// Hub layer: a slab base with a grid of isometric node cubes and one elevated hub cube.

import { pointsStr, ISO } from '../utils/isometric.js';
import { createSVGElement } from '../renderer/svg.js';
import { deriveFaceColors } from '../utils/color.js';

// Shared geometry — called by both renderHub and getHubOccluders so the
// projection inputs stay in sync with what is actually drawn.
function hubGeometry(layer, isoCtx) {
  const { W, D, z, H } = isoCtx;
  const cols     = Math.max(1, Math.round(layer.cols ?? 3));
  const rows     = Math.max(1, Math.round(layer.rows ?? 3));
  const nodeFrac = layer.nodeSize   ?? 0.65;
  const slabH    = layer.slabHeight ?? 0.4;
  const cellW    = W / cols;
  const cellD    = D / rows;
  const nodeSize = Math.min(cellW, cellD) * nodeFrac;
  const cubeW    = cellW * nodeFrac;
  const cubeD    = cellD * nodeFrac;
  const baseCubeH = nodeSize * Math.sqrt((ISO.TILE_W / 2) ** 2 + (ISO.TILE_H / 2) ** 2) / ISO.ELEV;
  const cubeH     = baseCubeH * (H / 2);
  const showHub   = layer.showHub !== false;
  const hubC      = layer.hubPos === 'back' ? 0 : Math.floor((cols - 1) / 2);
  const hubR      = layer.hubPos === 'back' ? 0 : Math.floor((rows - 1) / 2);
  return {
    cols, rows, slabH,
    cellW, cellD, cubeW, cubeD, cubeH,
    hubW: cubeW * 1.15, hubD: cubeD * 1.15, hubH: cubeH * 2.2,
    showHub, hubC, hubR,
    baseZ: z + slabH,
  };
}

// Identical cube renderer to nodes.js — three faces in painter's order.
function renderCube(id, nx, ny, nz, nW, nD, nH, colors) {
  const g = createSVGElement('g', { id, class: 'node-cube' });
  const sAttrs = colors.stroke
    ? { stroke: colors.stroke, 'stroke-width': colors.strokeW, 'stroke-linejoin': 'round' }
    : { stroke: 'none' };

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

// isoCtx: { W, D, z, H }
export function renderHub(layer, isoCtx) {
  const { W, D, z } = isoCtx;
  const { stroke } = deriveFaceColors(layer.color ?? '#ffffff');
  const sw = String(layer.strokeWidth ?? 1);

  const {
    cols, rows, slabH, cellW, cellD, cubeW, cubeD, cubeH,
    hubW, hubD, hubH, showHub, hubC, hubR, baseZ,
  } = hubGeometry(layer, isoCtx);

  const fillColor = layer.fillColor    ?? '#2B2B2B';
  const hubFill   = layer.hubFillColor ?? '#2B2B2B';

  const g = createSVGElement('g', { id: `layer-${layer.id}`, class: 'layer layer--hub' });

  // --- Three-face slab spanning full W×D footprint ---
  const slabAttrs = { stroke, 'stroke-width': sw, 'stroke-linejoin': 'round' };
  const zTop = z + slabH;
  g.appendChild(createSVGElement('polygon', {
    points: pointsStr([[W,0,zTop],[W,D,zTop],[W,D,z],[W,0,z]]),
    fill: fillColor, ...slabAttrs,
  }));
  g.appendChild(createSVGElement('polygon', {
    points: pointsStr([[0,D,zTop],[W,D,zTop],[W,D,z],[0,D,z]]),
    fill: fillColor, ...slabAttrs,
  }));
  g.appendChild(createSVGElement('polygon', {
    points: pointsStr([[0,0,zTop],[W,0,zTop],[W,D,zTop],[0,D,zTop]]),
    fill: fillColor, ...slabAttrs,
  }));

  // --- Cube grid ---
  const nodeColors = { top: fillColor, left: fillColor, right: fillColor, stroke, strokeW: sw };
  const hubColors  = { top: hubFill,   left: hubFill,   right: hubFill,  stroke, strokeW: sw };

  const cubes = [];
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const isHub = showHub && c === hubC && r === hubR;
      const nW = isHub ? hubW : cubeW;
      const nD = isHub ? hubD : cubeD;
      const nH = isHub ? hubH : cubeH;
      const nx = c * cellW + (cellW - nW) / 2;
      const ny = r * cellD + (cellD - nD) / 2;
      cubes.push({
        id:      `${layer.id}-${isHub ? 'hub' : `node-${c}-${r}`}`,
        nx, ny, nW, nD, nH,
        colors:  isHub ? hubColors : nodeColors,
        sortKey: (c + 0.5) * cellW + (r + 0.5) * cellD,
      });
    }
  }

  cubes.sort((a, b) => a.sortKey - b.sortKey);
  for (const { id, nx, ny, nW, nD, nH, colors } of cubes) {
    g.appendChild(renderCube(id, nx, ny, baseZ, nW, nD, nH, colors));
  }

  return g;
}

