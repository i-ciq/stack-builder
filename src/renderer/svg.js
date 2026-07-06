// SVG element creation helpers.
// All SVG DOM construction goes through these functions — never use document.createElement for SVG.

const NS = 'http://www.w3.org/2000/svg';

export function createSVGElement(tag, attrs = {}) {
  const el = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(attrs)) {
    el.setAttribute(k, v);
  }
  return el;
}

// Sets multiple attributes on an existing element.
export function setAttrs(el, attrs) {
  for (const [k, v] of Object.entries(attrs)) {
    el.setAttribute(k, v);
  }
  return el;
}

// Removes all children of an element (used to clear the SVG before a re-render).
export function clearChildren(el) {
  while (el.firstChild) el.removeChild(el.firstChild);
}

// Creates an <svg> root element. Used when building a standalone export SVG.
export function createSVGRoot(width, height) {
  return createSVGElement('svg', {
    xmlns: NS,
    width,
    height,
    viewBox: `0 0 ${width} ${height}`,
  });
}
