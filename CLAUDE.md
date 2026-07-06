# Stack Diagram Builder

A web-based tool for building isometric stack diagrams that visually represent software product stacks. Layers communicate what a product does through geometry and structure — not just labels.

## Project Purpose

Each stack is a vertical composition of layers. Each layer has a base type and optional visual modifiers. The tool provides a live SVG preview and exports clean SVG and PNG files.

---

## Architecture

### Panel Layout

Two-panel layout. Preview fills the remaining space; the right panel is 300px and scrolls as one unit.

| Panel | Role |
|-------|------|
| Center (flex 1) | Live SVG preview (dynamically sized) with zoom/pan controls and export buttons |
| Right (300px) | Layer list (top) + layer editor (bottom), scroll together |

Layer list displays layers in **reverse order** — newest layer at the top, Layer 1 at the bottom — matching the visual 3D stack orientation. Each row shows the layer name and its type slug below it (`#505050`, 11px).

### Layer Model

Every layer has:
- **Base type** — one of `solid-block`, `nodes`, `wave`, `pins`, `frame`, `flat`, `hub`, `containers`, `terrain`, or `hubspoke`
- **`visible`** — boolean; `false` hides the layer from the preview while preserving its z-space in the stack. Default: `true`
- **`color`** — hex string; stroke is derived from this. Default: `#ffffff`
- **`fillColor`** — hex string; face fill color for all renderers. Default: `#2B2B2B`
- **`strokeWidth`** — stroke weight applied to all faces/edges. Default: `1`
- **`fillVisible`** — boolean; `false` strips all face fills from the rendered layer group except node cube fills on layers that have `nodeFillVisible`. Does not apply to frame/containers (wireframe-only). Default: `true`
- **`nodeFillVisible`** — boolean; present only on `nodes`, `hub`, and `hubspoke` layers. `false` strips fills from all `.node-cube` elements only, independently of `fillVisible`. Allows the slab/background fill to remain while node cubes are wireframe, or vice versa. Default: `true`
- **`strokeVisible`** — boolean; `false` strips all strokes from the rendered layer group. Default: `true`
- **`gap`** — elevation units of empty space above this layer. Default: `0`. **Negative values are allowed** and move the layer's z origin back down.
- **`height`** — elevation units for the layer (not used by pins or flat). Default: `2`
- **`connections`** — inter-layer connection modifier (all layer types):
  - `enabled` — boolean. Default: `false`
  - `style` — `'stem+drop'` | `'stem+curve'` | `'curve'` | `'drop'` | `'dot'`. Default: `'stem+drop'`
  - `lineStyle` — `'solid'` | `'dashed'`. Default: `'solid'`
  - `source` — `'auto'` | `'corners'` | `'center'`. Default: `'auto'`
  - `showIntersectionDot` — boolean; dot + halo at midpoint Z. Default: `true`
  - `showLandingDot` — boolean; dot + halo at target Z. Default: `true`

**solid-block only:**
- **`slices`** — horizontal slabs stacked with gap. Default: `1`
- **`sliceGap`** — elevation units between slabs. Default: `0.15`
- **`sections`** — vertical columns along X axis. Default: `1`
- **`sectionGapX`** — tile units between columns. Default: `0.10`
- **`sectionsY`** — rows along Y (depth) axis. Default: `1`
- **`sectionGapY`** — tile units between rows. Default: `0.10`

**nodes only:**
- **`count`** — total node count (4 | 9 | 16 | 25 | 36); `autoGrid()` computes cols/rows. Default: `9`
- **`nodeSize`** — fraction of each grid cell the node occupies. Default: `0.75`
- **`nodeFillColor`** — hex string; fill color for node cubes specifically. Falls back to `fillColor` if unset. Allows node cubes and grouping containers to have different fills (e.g. `#4A4A4A` nodes inside `#2B2B2B` containers). Default: `#4A4A4A`
- **`combo`** — legacy UI sync label; no longer read by the editor but kept in state for compatibility.
- Modifiers: `grouping` and `connectionLines` (see Modifier System below)

**wave only:**
- **`cols`** — bar columns along X. Default: `6`
- **`rows`** — bar rows along Y. Default: `6`
- **`freq`** — wave cycles across the grid (drives sin/cos height function). Default: `1.5`
- Bar heights: `max(0.15, H * (0.35 + 0.35 * (t+1) * 0.5))` where `t = (sin(u*2π*freq) + cos(v*2π*freq)) * 0.5`
- Painter's order: ascending `(col + row)` diagonal sort

**pins only:**
- **`slabHeight`** — elevation units for the base slab. Default: `1`
- **`gridSize`** — total pin count as a perfect square (4/9/16/25/36/49/64/81/100 → 2×2 through 10×10). Default: `16`
- **`pinHeight`** — max pin length in elevation units. Default: `4`
- **`pinHeadSize`** — radius in screen pixels of the circle at each pin tip. Default: `3`
- **`direction`** — `'up'` | `'down'`. Default: `'up'`
- **`lengthMode`** — `'flat'` | `'even'` | `'random'` | `'wave'` | `'center-out'`. Default: `'even'`
  - `'flat'` — slab only, no pins rendered (early return after slab)
- **`seed`** — integer seed for `'random'` mode; uses murmur3-style hash for full bit avalanche. Default: `1`
- Pin lines use `strokeWidth * 1.5`; slab uses `strokeWidth`

**frame only:**
- **`lineStyle`** — `'solid'` | `'dashed'`. Default: `'dashed'`
- Renders all 12 edges of a box wireframe. Back corner vertical (x+y=0) at opacity 0.2; side edges at 0.55; front corner vertical (x+y=W+D) at 1.0. No fill — purely structural boundary signal.

**flat only:**
- **`height`** — defaults to `0` (no vertical space consumed); can be set > 0. Height control hidden in editor.
- **`pattern`** — `'grid'` | `'dots'` | `'stripes'` | `'triangles'` | `'checkerboard'` | `'radial'` | `'concentric'`. Default: `'grid'`
- **`patternCols`** — column count for grid-based patterns; "Count" for radial (controls line count); "Rings" for concentric. Default: `6`
- **`patternRows`** — row count; hidden for `radial` and `concentric`. Default: `6`
- **`lineStyle`** — `'solid'` | `'dashed'`. Hidden for `checkerboard`. Default: `'solid'`
- **`dotSize`** — fraction of cell size used as dot radius; only for `dots`. Default: `0.15`
- **`showFill`** — boolean; `false` omits the background fill polygon, letting patterns render transparently over layers below. Default: `true`
- **`fillOpacity`** — float 0–1; opacity of the background fill polygon. Default: `1`
- **`showEdge`** — boolean; `true` draws a stroke outline around the rhombus perimeter, on top of fill and pattern. Default: `false`
- **`intersectionDots`** — boolean; `true` renders small filled circles at grid vertex positions `(i×W/cols, j×D/rows)` for `grid`, `triangles`, and `stripes` patterns. Clipped to rhombus. Default: `false`
- **`intersectionDotSize`** — fraction of cell screen-space width used as dot radius; only when `intersectionDots` is true. Default: `0.08`

**Pattern rendering details:**
- `grid` — X-axis lines (constant x) + Y-axis lines (constant y), forming a parallelogram grid
- `stripes` — Y-axis lines only
- `dots` — circles at grid intersections; radius = `dotSize × screen-space cell width`
- `triangles` — grid lines + third family where `x+y = const`, which projects as horizontal screen lines, creating equilateral triangles across the face
- `checkerboard` — alternating cells filled with the stroke color; no line style
- `radial` — lines from center outward at equal angular intervals in screen space; `patternCols * 2` lines
- `concentric` — nested rectangles in grid space (appear as concentric parallelograms in isometric); `patternCols` rings
- All patterns are clipped to the top-face rhombus via a `<clipPath>` scoped to the layer group
- **Intersection dots** — rendered in a second clipped `<g>` after the pattern group; dots placed at all `(i × W/cols, j × D/rows)` vertices for `grid`, `triangles`, and `stripes`; radius = `max(0.5, intersectionDotSize × screen-space cell width)`; fill uses the derived stroke color

**hub only:**
- **`cols`** — grid columns. Default: `3`
- **`rows`** — grid rows. Default: `3`
- **`nodeSize`** — fraction of each grid cell the node cube occupies. Default: `0.65`
- **`slabHeight`** — elevation units for the base slab. Default: `0.4`
- **`hubPos`** — `'center'` | `'back'`. Center: `floor((cols-1)/2)`, `floor((rows-1)/2)`. Back: `(0, 0)`. Default: `'center'`
- **`showHub`** — boolean; `false` renders the hub cell as a regular node (uniform grid). Default: `true`
- **`hubFillColor`** — hex string; fill for the hub cube. Default: `#2B2B2B`
- Renders a three-face slab (full W×D footprint) topped with a `cols×rows` grid of isometric node cubes. Hub cube footprint is 1.15× node footprint; hub cube height is 2.2× node cubeH. All cubes use the visually-cubic `cubeH` formula from `nodes.js`, scaled by `(H/2)`. Painter's order: all cubes (including hub) sorted by ascending cell-center `(x+y)`.
- `hub.js` has a private `hubGeometry()` helper shared by `renderHub` — centralises the geometry math so it isn't duplicated if occluder functions are added later.

**containers only:**
- **`count`** — number of boxes: 1 | 2 | 3 | 4 | 6. Default: `3`
- **`axis`** — `'x'` | `'y'` | `'grid'`. Default: `'x'`
- **`lineStyle`** — `'solid'` | `'dashed'`. Default: `'dashed'`
- **`strokeWidth`** — default `1.5` (slightly heavier than other layer types)
- No `fillColor` — wireframe only, no filled faces.
- Box layout constants: `INSET = 0.15` (tile units from footprint edge), `GAP = 0.28` (tile units between boxes).
  - `axis: 'x'` — N boxes side by side along X, each spanning full D depth
  - `axis: 'y'` — N boxes side by side along Y, each spanning full W width
  - `axis: 'grid'` — `cols = count ≤ 4 ? 2 : 3`, `rows = ceil(count/cols)`; only `count` boxes rendered in row-major order
- Each box renders 12 edges with a back-to-front opacity gradient: `opacity = 0.15 + t*0.85` where `t = (avgCornerDepth - minD) / range`. Bottom edges multiplied by 0.3 (nearly hidden). Boxes sorted by ascending `(x0+y0)` before rendering.

**hubspoke only:**
- **`spokeCount`** — number of radiating spoke arms (4 | 6 | 8). Default: `6`
- **`spokeRadius`** — controls how far spoke endpoints extend; used as `R = spokeRadius × √(TW/2 × TH/2)` screen pixels, giving all spokes equal visual length regardless of angle. Default: `9`
- **`cubeSize`** — footprint size of each spoke-end mini cube in tile units. Default: `0.7`
- **`showDots`** — boolean; renders a dot + two halo circles at each spoke endpoint and at the hub center. Default: `true`
- **`strokeWidth`** — default `1.2` (slightly heavier than other layer types)
- **`height`** — directly controls the visual thickness of the slab and cubes (`effectiveHeight = H`), and is also the z-budget consumed by the layer. Default: `0.5`. Labeled **Thickness** in the editor to distinguish it from the generic z-budget "Height" on other layer types.
- Hub slab spans the full W×D footprint; rendered with the same 3-face approach as solid-block (right face, front face, top face — no back faces). `effectiveHeight = H` — slab and cubes are exactly `H` elevation units tall; `slabBaseZ = baseZ`, `slabTopZ = baseZ + H`. Spokes run from slab top center to cube top-face centers; all spoke endpoints and cube tops share the same z. Painter's order: back endpoint cubes → hub slab → spokes → front endpoint cubes → hub center dot.
- All fills use `layer.fillColor` at full opacity (matching solid-block); strokes derived from `layer.color` via `deriveFaceColors`.

**terrain only:**
- **`cols`** — grid columns (vertex count = cols+1). Default: `14`
- **`rows`** — grid rows (vertex count = rows+1). Default: `14`
- **`amplitude`** — severity of peaks (0 = flat plateau, 1 = full height variation). Default: `0.70`
- **`style`** — `'smooth'` | `'rocky'`. Smooth uses layered sine-wave octaves; rocky uses ridged multifractal (`1 − |sin(x)|`) producing sharp upward peaks. Default: `'smooth'`
- **`freq`** — spatial frequency — how many ridge/valley cycles span the footprint. Default: `1.0`
- **`seed`** — integer seed driving pseudorandom phase offsets for each octave. Default: `1`
- **`slabHeight`** — elevation units for the base slab beneath the terrain surface. Default: `0.30`
- **`gridColor`** — hex string; stroke color for the surface quad grid lines. Defaults to the layer's derived stroke color if unset.
- Rendered as a **continuous quad mesh**: `(cols+1)×(rows+1)` vertex heightmap; adjacent vertices form quads sorted in painter's order. Each quad is slope-shaded (hillshade from +x/−y light direction). Right (x=W) and front (y=D) cliff faces are drawn as single closed polygons so only the outer perimeter gets a stroke — no internal segment lines on the sides.
- Height function (smooth): `raw = 0.50*(sin(u·τ·f+p0)+1)/2 + 0.25*(cos(v·τ·f·0.7+p1)+1)/2 + 0.15*(sin((0.6u+0.9v)·τ·f·1.5+p2)+1)/2 + 0.10*(cos((u+v)·π·f·2.3+p3)+1)/2`; weights sum to 1 so raw ∈ [0,1].
- Height function (rocky): ridged octaves with power-curve sharpening `pow(min(1, sum/1.73), 0.65)`.
- Vertex height: `max(0.02, 0.5 + (raw − 0.5) × amplitude) × (H − slabHeight)` above the slab top.
- Hillshade factor per quad: `clamp(0.30, 1.65, 0.85 + dzdx×0.65 − dzdy×0.32)` applied to `fillColor` channels.
- Cliff face shading: right face 0.72×, front face 0.86×, both with `stroke: none` on interior edges.

**Note on hub + containers occlusion:** SVG-level masking cannot correctly hide container lines that pass behind hub nodes because it operates in 2D screen space without depth information. Proper per-element depth sorting across layers (hub nodes interleaved with container edges) is the correct solution but is not yet implemented. For now, layer ordering in the stack controls what paints on top.

**Modifiers** (`layer.modifiers`) — nodes-only; independently toggled:
- `grouping` — draws isometric container boxes around column-major groups of nodes
- `connectionLines` — draws lines between node top-face centers or group centers

**`connections`** (top-level field, all layer types) — see Layer Model above.

### Layer Visibility

- `layer.visible === false` — renderer skips drawing but still increments `currentZ` by `H`, so layers above stay in place
- Toggle button (`◉` / `○`) in each `LayerRow`; hidden layers dim to 40% opacity in the list
- Visibility changes go through `commit()` and are undoable

### Layer Auto-Naming

- New layers are named `Layer N` (1-indexed, based on current count)
- On delete: layers whose names match `/^Layer \d+$/` are auto-renumbered sequentially. User-renamed layers retain their names but still increment the counter so numbering stays consistent.

### Preset System

`src/layers/presets.js` exports a `PRESETS` array — 13 preset definitions: Slab, Stacked, Grid, Nodes, Wave, Pins, Clusters, Frame, Flat, Hub, Containers, Terrain, Fuzzball. Each preset has `name`, `description`, and `layer()` — a factory function returning a fresh layer object with a new UUID.

The type dropdown in `LayerEditor` shows preset names. Changing the type applies the full preset config (replacing all structural fields) while preserving `id` and `name`.

`getPresetName(layer)` reverse-matches a live layer to a preset by comparing discriminating fields (slices/sections/sectionsY for solid-block; count/grouping.enabled for nodes; first-match for wave/pins/frame/flat/hub/containers) with a fallback to the first preset of the same type.

**Nodes vs Clusters distinction:** Nodes preset has `grouping.enabled: false` and `fillColor: #4A4A4A`. Clusters preset has `grouping.enabled: true` and `fillColor: #2B2B2B`. `getPresetName` uses `modifiers.grouping.enabled` to tell them apart.

### Data Flow

```
UI state (React) → Layer model objects → renderer/index.js
  → base renderer (solid-block.js | nodes.js | wave.js | pins.js | frame.js | flat.js | hub.js | containers.js | terrain.js | hubspoke.js)  → base <g>
  → applyModifiers(layer, isoCtx)                                                                                 → { before[], after[] }
  → assemble: [before] + [base] + [after]                                                                         → layer <g>
  → append to stack root <g>
```

`totalH` is clamped to `Math.max(1, ...)` so negative gaps can't produce a zero-size canvas.

Rendering is purely functional: given a layer object and an isometric projection context, produce SVG elements. No renderer touches UI state.

### Modifier System Architecture

Modifiers are applied **after** the base renderer runs, in `renderer/index.js`. They produce additional SVG elements assembled in correct painter's order.

**API: `applyModifiers(layer, isoCtx) → { before, after }`**

- `before` — elements inserted **behind** the base layer group
- `after` — elements inserted **in front** of the base layer group

Assembly in `renderer/index.js`:
```js
const { before, after } = applyModifiers(layer, isoCtx);
const layerGroup = createSVGElement('g', { id: `layer-group-${layer.id}` });
before.forEach(el => layerGroup.appendChild(el));
layerGroup.appendChild(baseEl);
after.forEach(el => layerGroup.appendChild(el));
// Post-process fill/stroke visibility after full assembly
if (layer.fillVisible === false)   { /* querySelectorAll strips non-none fills, skipping clipPath children */ }
if (layer.strokeVisible === false) { /* querySelectorAll strips non-none strokes */ }
```

**isoCtx** carries two extra fields set by the pre-pass in `renderer/index.js`:
- `belowSurfaceZ` — z-start of layer i−1 + its `slabHeight ?? 0`; `null` for the bottom layer
- `aboveSurfaceZ` — z-start of layer i+1; `null` for the top layer

The pre-pass mirrors the main loop's z-tracking: `zStarts[i] = sum of (gap + H) for all layers before i, plus gap of layer i`.

**Grouping modifier** (`buildGroupContainers`):
- Only applicable to `nodes` layers; silent no-op on others
- Partitions nodes by column-major order: `gIdx = min(floor(col * numGroups / cols), numGroups-1)`
- Three-face isometric box (right face at x=x1, left face at y=y1, top face at z=cTop) around each group
- `CONTAINER_PAD = 0.2` — passed as `inset` to `getNodePositions` and used as padding from node bbox to container wall
- Container x bounds: node bbox ± `CONTAINER_PAD`; outer edges land on `0`/`W` naturally; inter-group gap = `innerGapX - 2×CONTAINER_PAD > 0`
- Container y bounds: always pinned to `[0, D]`
- Container fills use `layer.fillColor`; container edge strokes use `layer.strokeWidth`

**Container geometry:**
- `zBase = z`, `cTop = z + cubeH + pad_z` — containers span the declared node height

**Container paint order — two-pass emission:**

Groups sorted by ascending average `(nx+ny)` (smaller = further back). Output split into two slots:
1. **`before` — fills only** (back-to-front) — `layer.fillColor`, fully opaque, no stroke
2. **Base layer** — nodes render on top of fills
3. **`after` — strokes only** (back-to-front) — edge lines per container, bright stroke, on top of nodes

**Container strokes — edge-based:**
- 8 `<line>` elements per container (front container) or 6 (back containers with adjacent neighbor)
- With equal-division bounds, adjacent containers share a boundary (gap=0): "right face bottom" and "back vertical" are fully hidden and not drawn for non-front containers
- If a gap exists between containers (`gap > 0`): clip right face bottom at y = `y1 - gap`; clip back vertical at z = `cTop - gap * TILE_H / ELEV`
- Edge set: right-top ridge, inner corner vertical, right face bottom (front only / clipped if gap), right face back vertical (front only / clipped if gap), left-top front, left outer vertical, left face bottom, top back, top left

**Node rendering:** all faces use `layer.nodeFillColor ?? layer.fillColor`; stroke derived from `layer.color`; `strokeW` passed via `colors` object to `renderCube` to avoid scope issues. Container fills use `layer.fillColor`, so node cubes and containers can be styled independently.

**Connection lines modifier** (`buildConnectionLines`):
- Only applicable to `nodes` layers
- `target: 'nodes'` → grid-adjacent lattice connecting top-face centers
- `target: 'groups'` → lines between sequential group centers
- `style: 'dashed'` adds `stroke-dasharray="4 4"`
- Line endpoints: `isoProject(nx + nW/2, ny + nD/2, z + H)`

**Drop connections modifier** (`buildDropConnections`):
- Applies to all layer types when `layer.connections.enabled` is `true`; returned in `before` so base geometry paints on top of stems
- Skipped when `isoCtx.belowSurfaceZ` is `null` (no layer below) or `srcZ <= targetZ`
- **Source points** — `connections.source`:
  - `'corners'` → 4 footprint corners at `z + H`
  - `'center'` → single point `(W/2, D/2)` at `z + H`
  - `'auto'` — type-dispatch: `nodes` → node top-centers via `getNodePositions`; `hub` → cols×rows grid; `wave` → each bar top at its computed cellH; `pins` → pin tip positions (or slab grid if `lengthMode === 'flat'`); `containers` → center of each box; everything else → 3×3 even grid at `z + H`
- **Target Z** = `belowSurfaceZ`; **intersection dot Z** = `(srcZ + targetZ) / 2`
- **Styles**: `drop` — vertical line; `stem+drop` — short upward line (srcZ→srcZ+0.5) then drop; `curve` — cubic bezier with lateral control point offset alternating ±0.5 tiles by point index; `stem+curve` — stem then bezier; `dot` — dots only, no lines
- **Opacity** per point: `op = clamp(0.3 + ((gx + gy) / (W + D)) × 0.45)` (back-to-front)
- **Dots**: source dot r=2.5 op+0.2; intersection halo r=5 op=0.15 + dot r=2.5; landing halo r=6 op=0.12 + dot r=3

**`getNodePositions` (nodes.js):**
```js
export function getNodePositions(layer, isoCtx, inset = 0)
  → { positions: [{nx, ny, nW, nD, col, row}], cols, rows, nodeSize, cubeH, innerGapX, innerGapD }
```
- `inset > 0` shrinks the effective tile area by that amount on all four sides
- Outer node faces are flush with the effective area edges; inner-gaps-only formula
- Single-axis single nodes (`cols=1` or `rows=1`) are centered within the effective area
- `cubeH = baseCubeH * (isoCtx.H / 2)` — scales node cube height with layer height (2 = reference unit)
  - `baseCubeH = nodeSize * sqrt((TILE_W/2)² + (TILE_H/2)²) / ELEV` — makes cubes appear visually square
- `innerGapD` uses full available slack (no halving)

### Preview and Export

- **SVG canvas:** dynamically sized — `computeLayout(W, D, totalH)` in `renderer/index.js` derives exact screen-space bounding box and adds `CANVAS_PAD = 160` on all sides. `svgEl.width/height` are set on every render. Dark background `#0d0d0d`. The outer container also uses `#0d0d0d` so no edge is visible when zoomed out.
- **Zoom:** scroll wheel (`deltaY * 0.003`, range 0.25–3.0) and +/− buttons. SVG container uses `position: absolute; top: 50%; left: 50%; transform: translate(calc(-50% + offsetX), calc(-50% + offsetY)) scale(zoom)`.
- **Pan:** click-and-drag on the preview canvas repositions the SVG. `dragRef` stores start position + initial offset; `offsetRef` keeps offset current for stable mousemove handler (no stale closure). `mousemove`/`mouseup` on `document` so drag continues outside the container. `cursor: grab` at rest, `grabbing` during drag.
- **Click-to-select:** single delegated `click` listener on the SVG root walks up from `e.target` via `parentElement` until it finds a `layer-group-{id}` ancestor, then calls `onLayerClick`. Drag detection via `hasDraggedRef` (set when mouse moves > 4px between mousedown and mouseup) suppresses click selection after a pan. Cursor set to `pointer` on each layer group after render.
- **SVG export:** clone SVG node, strip style, add `xmlns`, prepend `<rect fill="#0d0d0d">`, serialize via `XMLSerializer`, download as Blob.
- **PNG export:** same clone pipeline; reads actual SVG `width`/`height` attributes; draws onto offscreen canvas at 2× resolution, download via `canvas.toDataURL`.
- Export and zoom controls are `position: absolute, top: 12, right: 12`. "Stack Builder 3000" watermark at `top: 14, left: 14` — `color: #3e3e3e`, `pointerEvents: none`.

### Undo System

`App.jsx` holds `{ layers, past }` as a single combined state object.

- **`commit(newLayers)`** — functional `setState` that pushes current layers onto `past` (capped at 100 entries) and sets the new layers.
- **`undo()`** — functional `setState` that pops from `past` and restores layers. Uses functional setState so it's never stale; registered once in a `[]` effect.
- **Cmd/Ctrl+Z** — `keydown` listener on `document` calls `undo()`.
- **Undo button** — `↩` in the `LayerList` header, disabled and dimmed when `past` is empty.
- All mutation functions (`addLayer`, `deleteLayer`, `updateLayer`, `reorderLayers`, `applyPreset`, `toggleLayerVisible`) use `commit()` instead of `setLayers()`.

### Animation

GSAP is included as a dependency but no animation features are wired yet. All SVG elements are assigned stable `id` attributes for future GSAP targeting.

---

## Tech Stack

- **React** (via Vite) — UI shell and state management
- **SVG** — rendering target; no canvas
- **GSAP** — animation (future); import from `gsap` package
- **Vanilla JS** — all rendering logic (no React inside renderer)

---

## Folder Structure

```
/src
  /layers
    solid-block.js    # Renders solid isometric block; slices, sections, sectionsY, per-layer gaps
    nodes.js          # Renders grid of isometric mini-cubes; exports getNodePositions()
    wave.js           # Renders cols×rows terrain bars; heights from sin/cos wave function
    pins.js           # Renders thin slab + grid of vertical pin lines with tip circles; flat mode
    frame.js          # Renders 12-edge wireframe cage; opacity gradient back→front
    flat.js           # Renders zero-height surface with clipped pattern overlay (7 pattern types)
    hub.js            # Renders slab + node grid + elevated hub cube; hubGeometry() private helper
    containers.js     # Renders N independent wireframe boxes; back-to-front opacity gradient per box
    terrain.js        # Renders base slab + heightmap columns; smooth (sine octaves) or rocky (ridged) styles
    hubspoke.js       # Renders full W×D hub slab + mini cubes on radiating spokes; screen-space even distribution
    factory.js        # createSolidBlockLayer(), createNodesLayer(), createWaveLayer(), createPinsLayer(),
                      # createFrameLayer(), createFlatLayer(), createHubLayer(), createContainersLayer(),
                      # createTerrainLayer(), createHubSpokeLayer()
    presets.js        # PRESETS array — 13 named preset definitions

  /components
    LayerList.jsx     # Right panel top — reversed layer rows, visibility toggle, drag handle, delete, undo button
    Preview.jsx       # Center — dynamic SVG, viewport-center zoom+pan, click-to-select, SVG/PNG export
    LayerEditor.jsx   # Right panel bottom — Appearance/Layout/Structure sections
    ScrubInput.jsx    # Reusable drag-to-scrub / click-to-type number input
    Toggle.jsx        # Reusable toggle switch (used for grouping, connectionLines, flat showFill/showEdge, hub showHub)

  /renderer
    index.js          # Orchestrates full-stack render; dynamic canvas sizing via computeLayout()
    svg.js            # SVG element creation helpers (createSVGElement, clearChildren, setAttrs)

  /utils
    isometric.js      # isoProject, pointsStr, isoTilePoints, autoGrid, ISO constants
    color.js          # deriveFaceColors — only stroke field used; fills controlled by layer.fillColor
    modifiers.js      # applyModifiers, buildGroupContainers, buildConnectionLines, buildDropConnections

CLAUDE.md
index.html            # Font stack: -apple-system, Inter, Segoe UI, sans-serif; font-family: inherit on inputs
vite.config.js
package.json
```

---

## Code Conventions

- **Strict module separation**: rendering logic never imports React; UI components never do projection math directly.
- **Isometric math lives only in `utils/isometric.js`**.
- **Each layer base type is its own file** in `/src/layers/`. Register new types in `renderer/index.js`.
- **Modifier logic lives in `utils/modifiers.js`**, not inside layer files.
- **SVG helpers live in `renderer/svg.js`**. Never use `document.createElement` for SVG elements.
- Prefer pure functions with explicit parameters over shared mutable state in renderer code.
- `strokeW` must be passed via the `colors` object into `renderCube` — do not reference module-level constants from inside `renderNodes` and expect them to be in scope of `renderCube`.
- When a renderer has non-trivial geometry shared across multiple exported functions, extract it into a private `*Geometry()` helper in the same file (see `hubGeometry()` in `hub.js`).
- Keep CLAUDE.md updated as the project evolves.

---

## Visual Style

Supabase-inspired dark theme (Radix gray scale).

**Color tokens:**
| Token | Value | Usage |
|-------|-------|-------|
| App background | `#0f0f0f` | Outermost shell |
| Panel background | `#171717` | Right sidebar |
| Row hover | `#1c1c1c` | Layer row hover |
| Selected row | `#232323` | Active layer row background |
| Divider | `#2e2e2e` | Borders between sections |
| Input border | `#3e3e3e` | Input/button borders |
| Text primary | `#ededed` | Layer names, input values |
| Text muted | `#898989` | Section headers, field labels |
| Text dimmed | `#505050` | Placeholder, drag handle |
| Accent | `#3ecf8e` | Selected border, scrub input underline |
| Destructive | `#ef4444` | Delete button hover |

**SVG layer fills and strokes:**

- All face fills use `layer.fillColor` (default `#2B2B2B`) — fully user-controlled per layer
- All strokes are derived from `layer.color` via `blend(base, #ffffff, 0.15)` in `color.js`
- All stroke widths use `layer.strokeWidth` (default `1`); pin lines use `strokeWidth * 1.5`
- **Stroke is the dominant visual element** — bright, high-contrast, carries the layer color
- `cubeH` computed for visual cubic appearance, scaled by `(H / 2)`

---

## LayerEditor Structure

Five fixed sections, then one type-specific section:

1. **Identity** (no header) — Name, Type
2. **Appearance** — Stroke toggle + [Stroke Color, Stroke Weight]; Fill toggle + [Fill Color]; type-specific appearance controls
3. **Layout** — Thickness (all types except pins and flat), Gap (min −20, allows negative)
4. **Type section** — Block / Wave / Nodes / Pins / Flat / Hub / Containers / Terrain / Fuzzball
5. **Connections** — Enable (toggle); when on: Style, Lines, Source dropdowns + Intersection dot / Landing dot toggles

**Appearance section — all layers:**
- **Stroke** toggle (`strokeVisible`) — collapses Stroke Color and Stroke Weight when off
- **Stroke Color** (`color`) — shown when stroke is on
- **Stroke Weight** (`strokeWidth`) — shown when stroke is on
- **Fill** toggle (`fillVisible`) — not shown for frame/containers (wireframe-only); collapses Fill Color when off. On nodes/hub/hubspoke, strips all fills except node cube fills (node cubes are controlled by Node Fill independently).
- **Fill Color** (`fillColor`) — shown when fill is on and layer type supports fill
- **Node Fill** toggle (`nodeFillVisible`) — nodes, hub, hubspoke only; strips or restores fills on `.node-cube` elements independently of the main Fill toggle
- **Lines** (solid/dashed `lineStyle`) — frame and containers only; moved here from type section
- **Edge** outline toggle (`showEdge`) — flat only; moved here from Flat section
- **Grid Color** (`gridColor`) — terrain only; controls surface quad stroke color

**Block controls:** Slices, [Slice Gap], Cols (`sections`), [Col Gap], Rows (`sectionsY`), [Row Gap]
**Wave controls:** Cols, Rows, Frequency (`freq`)
**Nodes controls:** Count dropdown (4/9/16/25/36, with grid dimensions shown), [Clusters scrub — visible only when `grouping.enabled`], Node Fill (`nodeFillColor`), Node Size. `nodeCols(count) = Math.round(Math.sqrt(count))` bounds the Clusters scrub max.
**Pins controls:** Grid, Length (Flat/Even/Random/Wave/Center out), [Seed + shuffle if Random], [Direction + Pin Thickness + Head Size if not Flat], Slab Thickness
**Frame controls:** (none — lineStyle moved to Appearance; Frame type section is removed)
**Flat controls:** Pattern Fill toggle (`showFill` — hides background while keeping pattern), [Fill Opacity (`fillOpacity`) — shown when Pattern Fill is on], Pattern (7 options), [Lines (solid/dashed) — hidden for checkerboard], Cols/Count/Rings (`patternCols`), [Rows (`patternRows`) — hidden for radial/concentric], [Dot Size — only for dots], [Intersection Dots toggle (`intersectionDots`) — grid/triangles/stripes only], [Dot Size (`intersectionDotSize`) — when Intersection Dots on]
**Hub controls:** Cols, Rows, Node Size, Hub (toggle), [Position + Hub Fill — hidden when Hub off], Slab Thickness
**Containers controls:** Count (1/2/3/4/6), Arrangement (X axis/Y axis/Grid)
**Terrain controls:** Cols, Rows, Severity (`amplitude`), Style (Smooth/Rocky), Frequency, Seed + shuffle button, Slab Thickness
**Fuzzball controls:** Spokes (4/6/8 dropdown), Spoke Radius, Cube Size, Show Dots (toggle). No separate thickness control — visual thickness is controlled by the **Thickness** field in Layout (maps to `layer.height`), which also determines the z-budget consumed.
**Connections controls:** Enable (toggle), Style (Stem+Drop/Stem+Curve/Curve/Drop/Dots only), Lines (Solid/Dashed), Source (Auto/Corners/Center), Intersection dot (toggle), Landing dot (toggle)

**Min value changes (all allow 0):** Thickness, Stroke Weight, Wave Frequency, Pin Thickness, Slab Thickness, Head Size.

Note: internal field names `sections`/`sectionsY`/`freq` are unchanged; only the UI labels differ (Cols/Rows/Frequency).

**`ToggleRow` component** — shared helper used for all toggle rows in `LayerEditor` (Stroke, Fill, Edge, Hub, etc.). Renders a label-left / toggle-right row with standard `borderBottom: '1px solid #232323'` styling.

**Field component layout:** all fields in `LayerEditor` use an inline row layout (label left, control right) matching `ScrubInput` and `ColorField`. Dropdowns and text inputs sit in a 140px right-side container; the Name input uses `flex: 1` (`wide` prop) to fill the remaining space.

**`ColorField` component** — label-left / [hex text input + color swatch] row. The hex text input is always editable: typing a valid 6-digit or 3-digit hex (with or without `#`) fires `onChange` immediately. On blur the draft resets to the committed value. The color picker swatch fires `onChange` directly and clears any in-flight draft. `normalizeHex()` handles both `#RRGGBB` and `#RGB` shorthand.

---

## ScrubInput Component

`src/components/ScrubInput.jsx` — reusable drag-to-scrub / click-to-type number input used throughout `LayerEditor`.

- **Drag:** mousedown on label captures `startX` and `startVal`; mousemove applies `clamp(snap(startVal + (clientX - startX) * step))`; mouseup cleans up. `body.userSelect = 'none'` during drag.
- **Type:** click value span to enter editing mode; `<input>` with `autoFocus`; Enter/blur commits, Escape cancels. Value is snapped and clamped on commit.
- **snap:** `Math.round(v / step) * step`
- **clamp:** `Math.min(max, Math.max(min, v))`
- **Stale-state reset:** `useEffect(() => { setEditing(false); setEditValue(''); }, [value])` — cancels editing mode whenever the `value` prop changes.
- Layout: flex row, label left (`ew-resize` cursor), value right (monospace). Row has `borderBottom: '1px solid #232323'`.

---

## Isometric Projection

True 30° isometric projection (`TILE_H = TILE_W * tan(30°) ≈ 46`):

```
sx = (x - y) * (TILE_W / 2)
sy = (x + y) * (TILE_H / 2) - z * ELEV
```

Constants in `utils/isometric.js`:
```js
ISO = { TILE_W: 80, TILE_H: 46, ELEV: 24 }
```

Stack defaults: `W = 6, D = 6` (square footprint), `layerH = 2` elevation units per layer.
Canvas is auto-sized by `computeLayout(W, D, totalH)` in `renderer/index.js` with `CANVAS_PAD = 160`.

---

## State Shape

```js
// App.jsx holds { layers, past } as a single combined state object for undo support
{
  layers: [
    {
      id: string,           // stable UUID — also used for GSAP targeting
      name: string,
      type: 'solid-block' | 'nodes' | 'wave' | 'pins' | 'frame' | 'flat' | 'hub' | 'containers' | 'terrain' | 'hubspoke',
      visible: boolean,     // false hides layer from render; z-space still consumed. Default: true
      color: string,        // hex — stroke derived from this. Default: '#ffffff'
      fillColor: string,    // hex — face fill for all renderers. Default: '#2B2B2B'
      strokeWidth: number,  // stroke weight. Default: 1
      fillVisible: boolean, // false = post-process removes all fills after assembly. Default: true
      strokeVisible: boolean, // false = post-process removes all strokes after assembly. Default: true
      gap: number,          // elevation units of empty space above this layer. Negative allowed. Default: 0

      // solid-block only:
      height: number,       // total elevation units. Default: 2
      slices: number,       // horizontal slabs. Default: 1
      sliceGap: number,     // elevation units between slabs. Default: 0.15
      sections: number,     // X-axis columns. Default: 1
      sectionGapX: number,  // tile units between columns. Default: 0.10
      sectionsY: number,    // Y-axis rows. Default: 1
      sectionGapY: number,  // tile units between rows. Default: 0.10

      // nodes only:
      height: number,       // controls cubeH scaling. Default: 2
      count: number,        // total node count (4|9|16|25|36); autoGrid() computes cols/rows. Default: 9
      nodeSize: number,     // fraction of grid cell per node. Default: 0.75
      nodeFillColor: string, // hex — fill for node cubes; falls back to fillColor. Default: '#4A4A4A'
      nodeFillVisible: boolean, // false = strip fills from .node-cube elements; independent of fillVisible. Default: true
      combo: string,        // legacy UI sync label; no longer used by editor. Default: '9 nodes · 3 clusters'
      modifiers: {
        grouping: {
          enabled: bool,
          numGroups: int,
        },
        connectionLines: {
          enabled: bool,
          target: 'nodes' | 'groups',
          style: 'solid' | 'dashed',
          thickness: number,
        },
      },

      // wave only:
      height: number,       // scales bar heights. Default: 3
      cols: number,         // bar columns. Default: 6
      rows: number,         // bar rows. Default: 6
      freq: number,         // wave frequency. Default: 1.5

      // pins only:
      height: number,       // used for currentZ increment. Default: 1
      slabHeight: number,   // elevation units for the base slab. Default: 1
      gridSize: number,     // perfect square (4–100). Default: 16
      pinHeight: number,    // max pin length in elevation units. Default: 4
      pinHeadSize: number,  // radius in screen pixels of pin tip circle. Default: 3
      direction: 'up' | 'down',
      lengthMode: 'flat' | 'even' | 'random' | 'wave' | 'center-out',
      seed: number,         // integer seed for 'random' mode. Default: 1

      // frame only:
      height: number,       // total z budget; sets cage height. Default: 8
      lineStyle: 'solid' | 'dashed', // Default: 'dashed'

      // flat only:
      height: number,       // Default: 0 (no vertical space)
      pattern: 'grid' | 'dots' | 'stripes' | 'triangles' | 'checkerboard' | 'radial' | 'concentric',
      patternCols: number,  // grid cols; line count for radial; ring count for concentric. Default: 6
      patternRows: number,  // grid rows; unused for radial/concentric. Default: 6
      lineStyle: 'solid' | 'dashed', // unused for checkerboard. Default: 'solid'
      dotSize: number,      // dot radius as fraction of cell screen-space width; dots only. Default: 0.15
      showFill: boolean,    // false = transparent background, pattern lines only. Default: true
      fillOpacity: number,  // background fill polygon opacity; 0–1. Default: 1
      showEdge: boolean,    // true = stroke outline around rhombus perimeter. Default: false
      intersectionDots: boolean,    // true = dots at grid vertices for grid/triangles/stripes. Default: false
      intersectionDotSize: number,  // dot radius as fraction of cell screen-space width. Default: 0.08

      // hub only:
      height: number,       // scales cubeH; consumed by currentZ. Default: 3
      cols: number,         // grid columns. Default: 3
      rows: number,         // grid rows. Default: 3
      nodeSize: number,     // fraction of cell per node cube. Default: 0.65
      slabHeight: number,   // elevation units for base slab. Default: 0.4
      hubPos: 'center' | 'back', // Default: 'center'
      showHub: boolean,     // false = hub cell renders as regular node. Default: true
      hubFillColor: string, // hex — fill for hub cube. Default: '#2B2B2B'
      nodeFillVisible: boolean, // false = strip fills from .node-cube elements (all cubes incl. hub). Default: true

      // containers only:
      height: number,       // z budget for box height. Default: 3.5
      count: number,        // number of boxes: 1 | 2 | 3 | 4 | 6. Default: 3
      axis: 'x' | 'y' | 'grid', // box arrangement. Default: 'x'
      lineStyle: 'solid' | 'dashed', // Default: 'dashed'
      // strokeWidth default 1.5 (heavier than other types); no fillColor (wireframe only)

      // terrain only:
      height: number,       // total z budget; peaks reach at most H above layer base. Default: 5
      cols: number,         // quad grid columns (vertex cols = cols+1). Default: 14
      rows: number,         // quad grid rows (vertex rows = rows+1). Default: 14
      amplitude: number,    // peak severity: 0=flat plateau, 1=full dynamic range. Default: 0.70
      style: 'smooth' | 'rocky', // noise style. Default: 'smooth'
      freq: number,         // spatial frequency of ridge/valley cycles. Default: 1.0
      seed: number,         // integer seed for pseudorandom phase offsets. Default: 1
      slabHeight: number,   // elevation units for base slab below terrain surface. Default: 0.30
      gridColor: string,    // hex — stroke color for surface quad edges. Defaults to derived stroke.

      // hubspoke only:
      height: number,       // visual thickness of slab and cubes (effectiveHeight = H); also the z-budget consumed. Labeled "Thickness" in editor. Default: 0.5
      spokeCount: number,   // radiating arms (4 | 6 | 8). Default: 6
      spokeRadius: number,  // screen-space radius base; R = spokeRadius × √(TW/2 × TH/2). Default: 9
      cubeSize: number,     // spoke-end mini cube footprint in tile units. Default: 0.7
      showDots: boolean,    // dot + halo at each endpoint and hub center. Default: true
      nodeFillVisible: boolean, // false = strip fills from .node-cube elements (spoke-end mini cubes). Default: true
      // strokeWidth default 1.2; fillColor and color use standard defaults

      // all layer types:
      connections: {
        enabled: boolean,   // Default: false
        style: 'stem+drop' | 'stem+curve' | 'curve' | 'drop' | 'dot', // Default: 'stem+drop'
        lineStyle: 'solid' | 'dashed', // Default: 'solid'
        source: 'auto' | 'corners' | 'center', // Default: 'auto'
        showIntersectionDot: boolean, // Default: true
        showLandingDot: boolean,      // Default: true
      },
    }
  ],
  past: Array,              // stack of previous layers arrays for undo (capped at 100)
  selectedLayerId: string | null,  // held separately in App.jsx, not in the combined state
}
```

---

## Known Issues / Status (as of 2026-05-05, updated)

- **Two-panel UI live** — right panel (300px) holds `LayerList` + `LayerEditor`. Preview fills remaining space.
- **Layer list reversed** — visual index 0 = last array element. DnD converts via `toReal = N-1-visualIdx`.
- **Drag-to-reorder** — HTML5 DnD in `LayerList`; `dragOverIdx` visual indicator; `onReorder` in `App.jsx`.
- **Dynamic canvas** — SVG sizes itself to content on every render; no fixed dimensions.
- **Immersive background** — preview container background matches SVG fill (`#0d0d0d`); no visible edge at any zoom level.
- **Zoom + Pan** — scroll to zoom (0.25×–3×); click-drag to pan; both anchored to viewport center.
- **Undo** — Cmd/Ctrl+Z and ↩ button; up to 100 steps; covers all layer mutations including visibility toggles.
- **Fill + Stroke color** — per-layer `fillColor` and `color` (stroke source) independently controlled.
- **Stroke weight** — per-layer `strokeWidth` applied across all face types.
- **Pins flat mode** — `lengthMode: 'flat'` renders slab only; Direction, Pin Thickness, and Head Size controls hidden.
- **Nodes/Clusters controls** — Count dropdown (4/9/16/25/36 with grid dimensions) + Clusters scrub (1..nodeCols, only when grouping enabled). `combo` field retained in state for compat but no longer drives the UI.
- **SVG and PNG export** — both live. PNG at 2× resolution of actual SVG dimensions.
- **Click-to-select** — single delegated listener on SVG root; walks up from `e.target` to find `layer-group-{id}`; drag detection (`hasDraggedRef`, threshold 4px) suppresses selection after a pan.
- **ScrubInput** — all number fields in `LayerEditor` use `ScrubInput`.
- **"Stack Builder 3000"** watermark — top-left of preview, `#3e3e3e`, `pointerEvents: none`.
- **Frame layer** — 12-edge wireframe cage with back→front opacity gradient (0.2→1.0); dashed/solid lines; spans any height for use as a control-plane envelope.
- **nodeFillColor** — nodes and cluster containers styled independently per layer.
- **Negative gap** — all layers support negative gap values to overlap with layers below (UI min −20).
- **Min = 0** — Height, Stroke Weight, Wave Frequency, Pin Height, Slab Height all allow 0.
- **Layer visibility** — `visible` field on all layer types; toggle in layer list; hidden layers still consume z-space.
- **Flat layer** — 7 patterns: grid, dots, stripes, triangles, checkerboard, radial, concentric; optional fill (`showFill`) with independent `fillOpacity`; optional edge outline (`showEdge`); optional intersection dots (`intersectionDots` + `intersectionDotSize`) for grid/triangles/stripes; all patterns clipped to rhombus via `<clipPath>`.
- **Hub layer** — slab + node grid + elevated hub cube; `showHub` toggle; `hubPos` (center/back); `hubFillColor` independent of node fill; `hubGeometry()` private helper keeps geometry DRY.
- **Containers layer** — N wireframe boxes (1/2/3/4/6) arranged along X, Y, or grid; back-to-front opacity gradient; dashed/solid lines.
- **Hub + containers occlusion** — not implemented. SVG-level masking was attempted but discarded because 2D screen-space masking cannot distinguish front-facing from back-facing line segments. Correct approach is a per-element depth sort across both layers in a single pass; deferred.
- **orbit, broadcast, mesh removed** — deleted 2026-05-05 to be rebuilt from scratch.
- **Hubspoke (Fuzzball) layer** — full W×D hub slab (3-face solid-block style) with mini isometric cubes at spoke endpoints extending outside the footprint; `spokeCount` (4/6/8), `spokeRadius`, `cubeSize`, `showDots`; spokes use circular screen-space radius `R = spokeRadius × √(TW/2 × TH/2)` so all spokes are equal length; `effectiveHeight = H` (slab and cubes are exactly H units tall, pinned to `baseZ`); Layout field labeled **Thickness** instead of Height; default `height: 0.5`.
- **`connections` modifier** — all layer types; draws stems/lines/curves from layer source points down to the layer below's surface; 5 styles; auto source-point dispatch per type; back-to-front opacity; optional intersection + landing dots.
- **Terrain layer** — continuous quad-mesh surface with hillshading; smooth (sine octaves) or rocky (ridged multifractal); cliff edges rendered as single polygons (no internal segment lines on sides); `gridColor` controls surface quad stroke color independently.
- **`fillVisible` / `strokeVisible`** — global per-layer toggles; post-processed in `renderer/index.js` after full layer group assembly; `fillVisible` skips clipPath children and `.node-cube` elements (on node-bearing layers) so node fill is controlled independently. `nodeFillVisible` — independent toggle on nodes/hub/hubspoke; strips fills from `.node-cube *` only.
- **Pin head size** — `pinHeadSize` field; controls radius of pin tip circle; shown in editor alongside Pin Thickness when not in flat mode. Default: `3`.
- **All height labels renamed Thickness** — Layout "Height" → "Thickness" for all layer types; "Slab Height" → "Slab Thickness"; "Pin Height" → "Pin Thickness"; consistent throughout editor.
- **Appearance section reorganized** — Stroke and Fill are now toggleable; Frame section removed (lineStyle moved to Appearance); Containers Lines moved to Appearance; Flat Edge moved to Appearance; Terrain Grid Color in Appearance. Flat section retains its own Pattern Fill toggle (`showFill`) which controls background transparency independently of the global Fill toggle.
- **LayerEditor field layout unified** — all fields now inline rows (label left, control right); `Field` component uses 140px right container or `flex: 1` for Name.
- **Layer type shown in list** — each `LayerRow` shows the type slug below the name in `#505050`.

---

## Update Log

| Date | Change |
|------|--------|
| 2026-05-04 | Initial CLAUDE.md created; project scaffolded |
| 2026-05-04 | Color system (`utils/color.js`); `renderNodes` implemented (3×3 grid of isometric cubes) |
| 2026-05-04 | Visual style: bright opaque strokes as dominant element; dark fills for depth |
| 2026-05-04 | Modifier system: `applyModifiers` before/after API, `buildGroupContainers`, `buildConnectionLines`, `getNodePositions` extracted from `nodes.js` |
| 2026-05-04 | Node cubes made visually cubic via `cubeH` calculation |
| 2026-05-04 | Container geometry: equal visual padding on all sides; two-pass fill/stroke emission |
| 2026-05-04 | solid-block: added `height`, `slices`, `sections` parameters; `src/layers/factory.js` added |
| 2026-05-04 | Three-panel → two-panel UI; `LayerList`, `LayerEditor` implemented; drag-to-reorder |
| 2026-05-04 | `gap` field added to all layer types; `height` added to nodes; fills flattened to `#2B2B2B`/`#4a4a4a` |
| 2026-05-04 | `sectionsY` added to solid-block; `presets.js` added (5 presets); `ScrubInput` component |
| 2026-05-04 | Click-to-select in SVG preview; SVG and PNG export; viewport-center zoom anchor |
| 2026-05-04 | Per-layer gap controls (`sliceGap`, `sectionGapX`, `sectionGapY`) shown conditionally |
| 2026-05-04 | `wave.js` added: terrain bars, sin/cos height, `freq` param |
| 2026-05-04 | `pins.js` added: slab + pin grid; all length modes; murmur3-style hash for random |
| 2026-05-04 | Dynamic canvas sizing via `computeLayout()` replacing fixed 1400×900 |
| 2026-05-04 | Nodes combo dropdown: replaces separate count scrub + clusters toggle; `combo` field for UI sync |
| 2026-05-04 | `nodeSize` per-layer field; `NODE_FILL` constant removed from nodes.js |
| 2026-05-04 | Immersive background: preview container `#0d0d0d` matches SVG fill |
| 2026-05-04 | Pan: click-drag to reposition SVG; ref-based drag state avoids stale closures |
| 2026-05-04 | Undo system: `{ layers, past }` combined state in `App.jsx`; Cmd+Z; ↩ button in LayerList |
| 2026-05-04 | LayerEditor reorganized: Identity → Appearance → Layout → Structure; consistent across all types |
| 2026-05-04 | UI label renames: Sections→Cols, Sections Y→Rows, Freq→Frequency, Layout→Configuration |
| 2026-05-04 | `fillColor` per-layer field: replaces all hardcoded `#2B2B2B`/`#4a4a4a` in all renderers + modifiers |
| 2026-05-04 | `strokeWidth` per-layer field: replaces all hardcoded stroke widths across all renderers |
| 2026-05-04 | Pins `lengthMode: 'flat'`: slab-only render; Direction/Pin Height controls hidden in editor |
| 2026-05-04 | `strokeW` threaded via `colors` object into `renderCube` — fixes scope bug that caused blank renders with clusters |
| 2026-05-04 | "Stack Builder 3000" watermark added to preview top-left |
| 2026-05-04 | `nodeFillColor` field: node cubes and cluster containers now independently styled |
| 2026-05-04 | Nodes preset default fill `#4A4A4A`; Clusters default fill `#2B2B2B`; `getPresetName` disambiguates via `grouping.enabled` |
| 2026-05-04 | Min = 0 for Height, Stroke Weight, Wave Frequency, Pin Height, Slab Height |
| 2026-05-04 | Negative gap supported in UI (min −20); renderer already handled it; `totalH` clamped to `Math.max(1, ...)` |
| 2026-05-04 | `orbit.js`, `broadcast.js`, `mesh.js` added as first-pass implementations |
| 2026-05-04 | `frame.js` added: 12-edge wireframe cage; back→front opacity gradient; control-plane envelope |
| 2026-05-05 | `orbit.js`, `broadcast.js`, `mesh.js` removed — to be redesigned from scratch |
| 2026-05-05 | `flat.js` added: zero-height surface with 7 clipped pattern types; `showFill` toggle |
| 2026-05-05 | `flat.js`: `showEdge` field — stroke outline around rhombus perimeter |
| 2026-05-05 | `visible` field added to all layer types; visibility toggle (◉/○) in LayerList; hidden layers preserve z-space |
| 2026-05-05 | `hub.js` added: slab + node grid + elevated hub cube; `showHub` toggle; `hubPos` (center/back); `hubFillColor`; `hubGeometry()` private helper |
| 2026-05-05 | `containers.js` added: N wireframe boxes (1–6) along X/Y/grid; back-to-front opacity gradient; count 1 supported |
| 2026-05-05 | Hub + containers occlusion attempted via SVG masking — reverted; 2D mask cannot distinguish front vs back line segments; deferred pending per-element depth-sort architecture |
| 2026-05-05 | `connections` field added to all layer types in `factory.js`; `buildDropConnections` in `modifiers.js`; `belowSurfaceZ`/`aboveSurfaceZ` added to `isoCtx` via pre-pass in `renderer/index.js` |
| 2026-05-05 | Connections editor section added to `LayerEditor` (Enable, Style, Lines, Source, Intersection dot, Landing dot) |
| 2026-05-05 | `LayerEditor` `Field` component unified to inline row layout; layer type slug shown below name in `LayerList` |
| 2026-05-05 | `terrain.js` added: mountain range heightmap on base slab; smooth (sine octaves) and rocky (ridged multifractal) styles; `amplitude`, `freq`, `seed`, `slabHeight` controls |
| 2026-05-05 | terrain rewritten as continuous quad-mesh surface with hillshading; cliff edges use single polygon per face (no interior segment strokes); `gridColor` field for independent surface quad stroke color |
| 2026-05-05 | `fillVisible` + `strokeVisible` added to all layer factories; post-processed via `querySelectorAll` in `renderer/index.js` after layer group assembly |
| 2026-05-05 | Appearance section reorganized: Stroke/Fill now togglable; lineStyle moved from Frame/Containers to Appearance; showEdge moved from Flat to Appearance; gridColor moved from Terrain to Appearance; Frame type section removed |
| 2026-05-05 | Nodes/Clusters controls replaced: combo dropdown removed; separate Count dropdown (with grid dims) + Clusters scrub (bounded by column count); `NODE_COMBOS` constant removed; `nodeCols()` helper added |
| 2026-05-05 | `broadcast.js` added then scrapped — semi-transparent face fills over lines at varying opacities made strokes appear as different colors; fundamental issue with no clean fix |
| 2026-05-05 | `hubspoke.js` added: full W×D hub slab + mini cubes at spoke endpoints outside footprint; screen-space regular polygon inverse-transformed for visually even spoke distribution |
| 2026-05-05 | `createHubSpokeLayer()` added to `factory.js`; Fuzzball preset added to `presets.js`; editor section + `getPresetName` case added in `LayerEditor.jsx` |
| 2026-05-05 | Hubspoke spokes fixed: circular screen-space distribution (`R = spokeRadius × √(TW/2 × TH/2)`) replaces elliptical formula so all spokes are equal length; spoke endpoints at cube top-face z |
| 2026-05-05 | Hubspoke slab rewritten to match solid-block exactly: 3 faces (right, front, top), full fill opacity, no back faces |
| 2026-05-05 | Hubspoke height behavior fixed: single `effectiveHeight = hubHeight × H/3` drives both slab and cube thickness; visual mass centered at `baseZ + H/2` so layer stays fixed on screen as H changes; Cube Height control removed from editor |
| 2026-05-06 | Hubspoke height model reworked: `effectiveHeight = H` directly (slab pinned to `baseZ`, no centering formula); `cubeHeight`/`hubHeight` fields removed; Layout field renamed **Thickness** for hubspoke only; default `height` changed from `3` to `0.5` |
| 2026-05-06 | `nodeFillVisible` added to nodes/hub/hubspoke factories; `fillVisible` pass skips `.node-cube` elements on those layers; `drawMiniCube` in `hubspoke.js` wraps polygons in `<g class="node-cube">`; Node Fill toggle in Appearance section |
| 2026-05-06 | `pinHeadSize` field added to pins factory and renderer; Head Size scrub in Pins editor section |
| 2026-05-06 | All height-related labels renamed Thickness throughout editor: "Height" → "Thickness", "Slab Height" → "Slab Thickness", "Pin Height" → "Pin Thickness" |
| 2026-05-06 | Click-to-select rewritten: single delegated listener on SVG root walks up DOM from `e.target`; explicit drag detection via `hasDraggedRef` (4px threshold) replaces "natural suppression" |
| 2026-05-06 | `ColorField` now renders an editable hex text input alongside the color swatch; fires `onChange` on valid 6-digit or 3-digit hex; `normalizeHex()` helper handles `#RGB` shorthand |
| 2026-05-05 | `flat.js`: `fillOpacity` field — controls background fill polygon opacity (0–1, default 1); `intersectionDots` + `intersectionDotSize` — optional dots at grid vertices for grid/triangles/stripes patterns, clipped to rhombus, radius proportional to screen-space cell width |
