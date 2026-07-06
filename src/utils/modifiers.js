// Modifier logic applied on top of base layer geometry.
// applyModifiers returns { before, after } — SVG elements to insert behind and in front
// of the base layer group respectively. Called by renderer/index.js per layer.
// Grouping and connection lines are only applicable to 'nodes' layers; silent no-op otherwise.

import { ISO, isoProject, pointsStr } from './isometric.js';
import { createSVGElement } from '../renderer/svg.js';
import { deriveFaceColors } from './color.js';
import { getNodePositions } from '../layers/nodes.js';

const CONTAINER_PAD = 0.2;

// ─── Grouping ─────────────────────────────────────────────────────────────────
// Draws an isometric box outline (or solid box) around each column-major group of nodes.

function buildGroupContainers(layer, isoCtx) {
  const { W, D, z } = isoCtx;
  const { positions, cols, rows, nodeSize, cubeH, innerGapX, innerGapD } = getNodePositions(layer, isoCtx, CONTAINER_PAD);
  const { numGroups = 1 } = layer.modifiers.grouping;
  const { stroke } = deriveFaceColors(layer.color ?? '#ffffff');

  const pad_z = CONTAINER_PAD * ISO.TILE_W / (2 * ISO.ELEV);
  const zBase = z;
  const cTop  = z + cubeH + pad_z;

  // Distribute columns into numGroups evenly, column-major order.
  const groups = new Map();
  for (const p of positions) {
    const gIdx = Math.min(Math.floor(p.col * numGroups / cols), numGroups - 1);
    if (!groups.has(gIdx)) groups.set(gIdx, []);
    groups.get(gIdx).push(p);
  }

  // Sort groups back-to-front: smaller average (nx+ny) = further back = drawn first.
  const sortedGroups = [...groups.values()].sort((a, b) => {
    const avg = ms => ms.reduce((s, p) => s + p.nx + p.nW / 2 + p.ny + p.nD / 2, 0) / ms.length;
    return avg(a) - avg(b);
  });

  // Two-pass emission: all fills first, then all strokes.
  // Interleaving (fill_0, edges_0, fill_1, edges_1...) causes front container fills to
  // cover back container strokes in screen space, hiding the internal dividing lines.
  // Emitting all fills before any strokes ensures no fill can occlude a stroke.
  // Nodes render on top via the base layer; opaque node faces cover interior strokes naturally.
  const fills  = [];
  const edgesAll = [];

  const lineAttrs = { stroke, 'stroke-width': String(layer.strokeWidth ?? 1), 'stroke-linecap': 'round' };
  const ln = (ax, ay, az, bx, by, bz) => {
    const a = isoProject(ax, ay, az), b = isoProject(bx, by, bz);
    return createSVGElement('line', { x1: a.sx, y1: a.sy, x2: b.sx, y2: b.sy, ...lineAttrs });
  };

  // Container bounds: expand each group's node bounding box by CONTAINER_PAD on all sides.
  // With CONTAINER_PAD = inset, the outer edges naturally land on exactly [0,W]×[0,D], and
  // the inter-group gap equals (innerGapX - 2×CONTAINER_PAD) which is positive at this pad size.
  const groupBounds = sortedGroups.map(members => ({
    x0: Math.max(0, Math.min(...members.map(p => p.nx))        - CONTAINER_PAD),
    x1: Math.min(W, Math.max(...members.map(p => p.nx + p.nW)) + CONTAINER_PAD),
    y0: 0,
    y1: D,
  }));

  for (let gi = 0; gi < sortedGroups.length; gi++) {
    const members = sortedGroups[gi];
    if (!members.length) continue;
    const isFront = gi === sortedGroups.length - 1;

    const { x0, x1, y0, y1 } = groupBounds[gi];

    const rightPts = pointsStr([[x1,y0,cTop],[x1,y1,cTop],[x1,y1,zBase],[x1,y0,zBase]]);
    const leftPts  = pointsStr([[x0,y1,cTop],[x1,y1,cTop],[x1,y1,zBase],[x0,y1,zBase]]);
    const topPts   = pointsStr([[x0,y0,cTop],[x1,y0,cTop],[x1,y1,cTop],[x0,y1,cTop]]);

    const gFill = createSVGElement('g', { class: 'group-container-fill' });
    for (const pts of [rightPts, leftPts, topPts]) {
      gFill.appendChild(createSVGElement('polygon', { points: pts, fill: layer.fillColor ?? '#2B2B2B', stroke: 'none' }));
    }
    fills.push(gFill);

    const gEdges = createSVGElement('g', { class: 'group-container-edges' });
    gEdges.appendChild(ln(x1,y0,cTop,  x1,y1,cTop));   // right-top ridge
    gEdges.appendChild(ln(x1,y1,cTop,  x1,y1,zBase));  // inner corner vertical
    if (isFront) {
      gEdges.appendChild(ln(x1,y1,zBase, x1,y0,zBase)); // right face bottom full
      gEdges.appendChild(ln(x1,y0,zBase, x1,y0,cTop));  // right face back vertical (full)
    } else {
      // Clip right face bottom / back vertical at the screen position of the adjacent container's
      // left edge. When containers are adjacent (gap === 0) these faces are fully hidden.
      const gap = groupBounds[gi + 1].x0 - x1;
      if (gap > 0) {
        const yClip = y1 - gap;
        gEdges.appendChild(ln(x1,y1,zBase, x1,yClip,zBase)); // right face bottom clipped
        const zClip = cTop - gap * ISO.TILE_H / ISO.ELEV;
        if (zClip < cTop) gEdges.appendChild(ln(x1,y0,zClip, x1,y0,cTop)); // right face back vertical clipped
      }
    }
    gEdges.appendChild(ln(x0,y1,cTop,  x1,y1,cTop));   // left-top front
    gEdges.appendChild(ln(x0,y1,cTop,  x0,y1,zBase));  // left face outer vertical
    gEdges.appendChild(ln(x0,y1,zBase, x1,y1,zBase));  // left face bottom
    gEdges.appendChild(ln(x0,y0,cTop,  x1,y0,cTop));   // top back
    gEdges.appendChild(ln(x0,y0,cTop,  x0,y1,cTop));   // top left
    edgesAll.push(gEdges);
  }

  return { before: fills, after: edgesAll };
}

// ─── Connection Lines ─────────────────────────────────────────────────────────
// Draws lines between node top-face centers (grid-adjacent lattice) or group centers.

function buildConnectionLines(layer, isoCtx) {
  const { z, H } = isoCtx;
  const { positions, cols } = getNodePositions(layer, isoCtx);
  const { target = 'nodes', style = 'solid', thickness = 1 } = layer.modifiers.connectionLines;
  const colors = deriveFaceColors(layer.color ?? '#ffffff');

  const lineAttrs = {
    stroke: colors.stroke,
    'stroke-width': String(thickness),
    'stroke-linecap': 'round',
  };
  if (style === 'dashed') lineAttrs['stroke-dasharray'] = '4 4';

  // Projects the center of a node's top face to screen coordinates.
  const topCenter = (p) => isoProject(p.nx + p.nW / 2, p.ny + p.nD / 2, z + H);

  const elements = [];

  if (target === 'nodes') {
    // Grid-adjacent lattice: each node connects right and below to its neighbors.
    const byPos = new Map(positions.map(p => [`${p.col},${p.row}`, p]));

    for (const p of positions) {
      const right = byPos.get(`${p.col + 1},${p.row}`);
      if (right) {
        const a = topCenter(p), b = topCenter(right);
        elements.push(createSVGElement('line', { x1: a.sx, y1: a.sy, x2: b.sx, y2: b.sy, ...lineAttrs }));
      }
      const below = byPos.get(`${p.col},${p.row + 1}`);
      if (below) {
        const a = topCenter(p), b = topCenter(below);
        elements.push(createSVGElement('line', { x1: a.sx, y1: a.sy, x2: b.sx, y2: b.sy, ...lineAttrs }));
      }
    }
  } else if (target === 'groups') {
    // Connect sequential group centers. numGroups from the grouping config.
    const numGroups = layer.modifiers?.grouping?.numGroups ?? 1;
    const sums = new Map();

    for (const p of positions) {
      const gIdx = Math.min(Math.floor(p.col * numGroups / cols), numGroups - 1);
      if (!sums.has(gIdx)) sums.set(gIdx, { x: 0, y: 0, n: 0 });
      const s = sums.get(gIdx);
      s.x += p.nx + p.nW / 2;
      s.y += p.ny + p.nD / 2;
      s.n++;
    }

    const centers = [...sums.entries()]
      .sort((a, b) => a[0] - b[0])
      .map(([, s]) => isoProject(s.x / s.n, s.y / s.n, z + H));

    for (let i = 0; i < centers.length - 1; i++) {
      const a = centers[i], b = centers[i + 1];
      elements.push(createSVGElement('line', { x1: a.sx, y1: a.sy, x2: b.sx, y2: b.sy, ...lineAttrs }));
    }
  }

  return elements;
}

// ─── Drop Connections ─────────────────────────────────────────────────────────
// Draws inter-layer connection lines from this layer's source points down to the
// surface of the layer below. Source points depend on layer type when source='auto'.

function pinLength(c, r, cols, rows, layer) {
  const ph = layer.pinHeight ?? 4;
  if (layer.lengthMode === 'random') {
    let s = ((layer.seed ?? 1) * 2246822519 + c * 374761393 + r * 2654435761) | 0;
    s = Math.imul(s ^ (s >>> 16), 0x85ebca6b);
    s = Math.imul(s ^ (s >>> 13), 0xc2b2ae35);
    s = s ^ (s >>> 16);
    return Math.max(0.5, ((s >>> 0) / 0xffffffff) * ph);
  }
  if (layer.lengthMode === 'wave') {
    const t = cols > 1 ? c / (cols - 1) : 0.5;
    return Math.max(0.3, ph * (0.5 + 0.5 * Math.sin(t * Math.PI * 2)));
  }
  if (layer.lengthMode === 'center-out') {
    const cx = (cols - 1) / 2, cy = (rows - 1) / 2;
    const dist = Math.hypot(c - cx, r - cy);
    const maxD = Math.hypot(cx, cy) || 1;
    return Math.max(0.3, ph * (dist / maxD));
  }
  return ph;
}

function computeAutoSources(layer, isoCtx) {
  const { W, D, z, H } = isoCtx;

  if (layer.type === 'nodes') {
    const { positions } = getNodePositions(layer, isoCtx);
    return positions.map(p => ({ gx: p.nx + p.nW / 2, gy: p.ny + p.nD / 2, srcZ: z + H }));
  }

  if (layer.type === 'hub') {
    const cols = layer.cols ?? 3;
    const rows = layer.rows ?? 3;
    const pts = [];
    for (let r = 0; r < rows; r++)
      for (let c = 0; c < cols; c++)
        pts.push({ gx: (c + 0.5) * W / cols, gy: (r + 0.5) * D / rows, srcZ: z + H });
    return pts;
  }

  if (layer.type === 'wave') {
    const cols = layer.cols ?? 6;
    const rows = layer.rows ?? 6;
    const freq = layer.freq ?? 1.5;
    const pts = [];
    for (let row = 0; row < rows; row++) {
      for (let col = 0; col < cols; col++) {
        const u = col / Math.max(cols - 1, 1);
        const v = row / Math.max(rows - 1, 1);
        const t = (Math.sin(u * Math.PI * 2 * freq) + Math.cos(v * Math.PI * 2 * freq)) * 0.5;
        const cellH = Math.max(0.15, H * (0.35 + 0.35 * (t + 1) * 0.5));
        pts.push({ gx: (col + 0.5) * W / cols, gy: (row + 0.5) * D / rows, srcZ: z + cellH });
      }
    }
    return pts;
  }

  if (layer.type === 'pins') {
    const slabH = layer.slabHeight ?? 1;
    const cols  = Math.round(Math.sqrt(layer.gridSize ?? 16));
    const rows  = cols;
    const spacing = W / cols;
    const baseZ = z + slabH;
    const pts = [];
    if (layer.lengthMode === 'flat') {
      for (let r = 0; r < rows; r++)
        for (let c = 0; c < cols; c++)
          pts.push({ gx: (c + 0.5) * spacing, gy: (r + 0.5) * spacing, srcZ: baseZ });
    } else {
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const len = pinLength(c, r, cols, rows, layer);
          const tipZ = (layer.direction ?? 'up') === 'down' ? baseZ - len : baseZ + len;
          pts.push({ gx: (c + 0.5) * spacing, gy: (r + 0.5) * spacing, srcZ: tipZ });
        }
      }
    }
    return pts;
  }

  if (layer.type === 'containers') {
    const INSET = 0.15, GAP = 0.28;
    const count = layer.count ?? 3;
    const axis  = layer.axis ?? 'x';
    const pts   = [];
    if (axis === 'y') {
      const boxD = (D - 2 * INSET - (count - 1) * GAP) / count;
      for (let i = 0; i < count; i++) {
        const y0 = INSET + i * (boxD + GAP);
        pts.push({ gx: W / 2, gy: y0 + boxD / 2, srcZ: z + H });
      }
    } else if (axis === 'grid') {
      const gCols = count <= 4 ? 2 : 3;
      const gRows = Math.ceil(count / gCols);
      const boxW  = (W - 2 * INSET - (gCols - 1) * GAP) / gCols;
      const boxD  = (D - 2 * INSET - (gRows - 1) * GAP) / gRows;
      let n = 0;
      outer: for (let j = 0; j < gRows; j++) {
        for (let i = 0; i < gCols; i++) {
          if (n >= count) break outer;
          const x0 = INSET + i * (boxW + GAP);
          const y0 = INSET + j * (boxD + GAP);
          pts.push({ gx: x0 + boxW / 2, gy: y0 + boxD / 2, srcZ: z + H });
          n++;
        }
      }
    } else {
      const boxW = (W - 2 * INSET - (count - 1) * GAP) / count;
      for (let i = 0; i < count; i++) {
        const x0 = INSET + i * (boxW + GAP);
        pts.push({ gx: x0 + boxW / 2, gy: D / 2, srcZ: z + H });
      }
    }
    return pts;
  }

  // Fallback (solid-block, frame, flat, etc.): evenly-spaced 3×3 grid
  const pts = [];
  for (let r = 0; r < 3; r++)
    for (let c = 0; c < 3; c++)
      pts.push({ gx: (c + 0.5) * W / 3, gy: (r + 0.5) * D / 3, srcZ: z + H });
  return pts;
}

function computeConnectionSources(layer, isoCtx) {
  const { W, D, z, H } = isoCtx;
  const source = layer.connections?.source ?? 'auto';
  if (source === 'corners') {
    return [[0,0],[W,0],[W,D],[0,D]].map(([gx,gy]) => ({ gx, gy, srcZ: z + H }));
  }
  if (source === 'center') {
    return [{ gx: W / 2, gy: D / 2, srcZ: z + H }];
  }
  return computeAutoSources(layer, isoCtx);
}

function buildDropConnections(layer, isoCtx) {
  const { W, D, belowSurfaceZ } = isoCtx;
  if (belowSurfaceZ == null) return [];

  const conn   = layer.connections;
  const { stroke } = deriveFaceColors(layer.color ?? '#ffffff');
  const sw     = layer.strokeWidth ?? 1;
  const style  = conn.style ?? 'stem+drop';
  const dashed = (conn.lineStyle ?? 'solid') === 'dashed';

  const elements = [];

  computeConnectionSources(layer, isoCtx).forEach(({ gx, gy, srcZ }, pointIndex) => {
    const targetZ = belowSurfaceZ;
    if (srcZ <= targetZ) return;

    const midZ = (srcZ + targetZ) / 2;
    const op   = Math.min(1, Math.max(0, 0.3 + ((gx + gy) / (W + D)) * 0.45));

    const lineAttrs = {
      stroke,
      'stroke-width': String(sw),
      'stroke-linecap': 'round',
      opacity: String(op.toFixed(3)),
    };
    if (dashed) lineAttrs['stroke-dasharray'] = '3 4';

    const src = isoProject(gx, gy, srcZ);
    const tgt = isoProject(gx, gy, targetZ);
    const mid = isoProject(gx, gy, midZ);

    if (style !== 'dot') {
      if (style === 'stem+drop' || style === 'stem+curve') {
        const stemTip = isoProject(gx, gy, srcZ + 0.5);
        elements.push(createSVGElement('line', {
          x1: src.sx, y1: src.sy, x2: stemTip.sx, y2: stemTip.sy, ...lineAttrs,
        }));
      }
      if (style === 'drop' || style === 'stem+drop') {
        elements.push(createSVGElement('line', {
          x1: src.sx, y1: src.sy, x2: tgt.sx, y2: tgt.sy, ...lineAttrs,
        }));
      } else {
        const lerp  = (a, b, t) => a + (b - a) * t;
        const offset = pointIndex % 2 === 0 ? 0.5 : -0.5;
        const cp1 = isoProject(gx + offset, gy, lerp(srcZ, targetZ, 0.33));
        const cp2 = isoProject(gx + offset, gy, lerp(srcZ, targetZ, 0.67));
        elements.push(createSVGElement('path', {
          d: `M ${src.sx} ${src.sy} C ${cp1.sx} ${cp1.sy} ${cp2.sx} ${cp2.sy} ${tgt.sx} ${tgt.sy}`,
          fill: 'none',
          ...lineAttrs,
        }));
      }
    }

    // Source dot (at stem tip for stem styles, else at srcZ)
    elements.push(createSVGElement('circle', {
      cx: src.sx, cy: src.sy, r: '2.5',
      fill: stroke,
      opacity: String(Math.min(1, op + 0.2).toFixed(3)),
    }));

    if (conn.showIntersectionDot !== false) {
      elements.push(createSVGElement('circle', {
        cx: mid.sx, cy: mid.sy, r: '5', fill: stroke, opacity: '0.15',
      }));
      elements.push(createSVGElement('circle', {
        cx: mid.sx, cy: mid.sy, r: '2.5', fill: stroke, opacity: String(op.toFixed(3)),
      }));
    }

    if (conn.showLandingDot !== false) {
      elements.push(createSVGElement('circle', {
        cx: tgt.sx, cy: tgt.sy, r: '6', fill: stroke, opacity: '0.12',
      }));
      elements.push(createSVGElement('circle', {
        cx: tgt.sx, cy: tgt.sy, r: '3', fill: stroke, opacity: String(op.toFixed(3)),
      }));
    }
  });

  return elements;
}

// ─── Public API ───────────────────────────────────────────────────────────────

// Returns SVG elements to be inserted around the base layer group.
// before: drawn behind the base layer (container fills — nodes paint over naturally)
// after:  drawn in front of the base layer (container strokes + lines)
export function applyModifiers(layer, isoCtx) {
  const before = [];
  const after  = [];
  const mods   = layer.modifiers ?? {};

  if (mods.grouping?.enabled && layer.type === 'nodes') {
    const { before: cBefore, after: cAfter } = buildGroupContainers(layer, isoCtx);
    before.push(...cBefore);
    after.push(...cAfter);
  }

  if (mods.connectionLines?.enabled && layer.type === 'nodes') {
    after.push(...buildConnectionLines(layer, isoCtx));
  }

  if (layer.connections?.enabled) {
    before.push(...buildDropConnections(layer, isoCtx));
  }

  return { before, after };
}
