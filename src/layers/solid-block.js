import { pointsStr } from '../utils/isometric.js';
import { createSVGElement } from '../renderer/svg.js';
import { deriveFaceColors } from '../utils/color.js';



// isoCtx: { W, D, z, H }
export function renderSolidBlock(layer, isoCtx) {
  const { W, D, z, H } = isoCtx;
  const slices     = layer.slices     ?? 1;
  const sections   = layer.sections   ?? 1;
  const sectionsY  = layer.sectionsY  ?? 1;
  const sliceGap   = layer.sliceGap   ?? 0.15;
  const sectionGapX = layer.sectionGapX ?? 0.10;
  const sectionGapY = layer.sectionGapY ?? 0.10;
  const { stroke } = deriveFaceColors(layer.color ?? '#ffffff');
  const FACE_FILL  = layer.fillColor ?? '#2B2B2B';
  const STROKE_W   = String(layer.strokeWidth ?? 1);

  const slab_h = (H - sliceGap    * (slices    - 1)) / slices;
  const col_w  = (W - sectionGapX * (sections  - 1)) / sections;
  const col_d  = (D - sectionGapY * (sectionsY - 1)) / sectionsY;

  const g = createSVGElement('g', {
    id: `layer-${layer.id}`,
    class: 'layer layer--solid-block',
  });

  // j: slabs bottom→top. k: rows back→front (k=0 first). i: columns back→front (i=0 first).
  for (let j = 0; j < slices; j++) {
    const z0 = z + j * (slab_h + sliceGap);
    const z1 = z0 + slab_h;

    for (let k = 0; k < sectionsY; k++) {
      const y0 = k * (col_d + sectionGapY);
      const y1 = y0 + col_d;

      for (let i = 0; i < sections; i++) {
        const x0 = i * (col_w + sectionGapX);
        const x1 = x0 + col_w;

        // Painter's order: right face first (behind), left face, top on top.

        // Front-right face (x = x1)
        g.appendChild(createSVGElement('polygon', {
          points: pointsStr([[x1,y0,z1],[x1,y1,z1],[x1,y1,z0],[x1,y0,z0]]),
          fill: FACE_FILL, stroke,
          'stroke-width': STROKE_W, 'stroke-linejoin': 'round',
        }));

        // Front-left face (y = y1)
        g.appendChild(createSVGElement('polygon', {
          points: pointsStr([[x0,y1,z1],[x1,y1,z1],[x1,y1,z0],[x0,y1,z0]]),
          fill: FACE_FILL, stroke,
          'stroke-width': STROKE_W, 'stroke-linejoin': 'round',
        }));

        // Top face
        g.appendChild(createSVGElement('polygon', {
          points: pointsStr([[x0,y0,z1],[x1,y0,z1],[x1,y1,z1],[x0,y1,z1]]),
          fill: FACE_FILL, stroke,
          'stroke-width': STROKE_W, 'stroke-linejoin': 'round',
        }));
      }
    }
  }

  return g;
}
