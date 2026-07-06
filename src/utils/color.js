// Color derivation utilities for layer face shading.
// Given a single base hex color, produces fully opaque fills and a stroke for all three faces.
// All layer renderers import from here — never hardcode face colors in layer files.

function hexToRgb(hex) {
  const h = hex.replace('#', '');
  return [
    parseInt(h.slice(0, 2), 16),
    parseInt(h.slice(2, 4), 16),
    parseInt(h.slice(4, 6), 16),
  ];
}

function rgbToHex(r, g, b) {
  return '#' + [r, g, b]
    .map(v => Math.min(255, Math.round(v)).toString(16).padStart(2, '0'))
    .join('');
}

// Blends hex color toward a target hex by `amount` (0 = original, 1 = target).
function blend(hex, target, amount) {
  const [r1, g1, b1] = hexToRgb(hex);
  const [r2, g2, b2] = hexToRgb(target);
  return rgbToHex(
    r1 + (r2 - r1) * amount,
    g1 + (g2 - g1) * amount,
    b1 + (b2 - b1) * amount,
  );
}

const BG = '#0d0d0d';

// Returns face fills and stroke derived from a single base hex color.
// The stroke is the dominant element — bright, carrying the color.
// Fills are near-black with only a faint tint of the base color; depth comes from
// three slightly different darkness levels, not from saturated fills.
export function deriveFaceColors(baseHex) {
  return {
    top:    blend(BG, baseHex, 0.25),
    left:   blend(BG, baseHex, 0.15),
    right:  blend(BG, baseHex, 0.07),
    stroke: blend(baseHex, '#ffffff', 0.15),
  };
}
