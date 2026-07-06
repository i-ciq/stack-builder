import { useRef, useEffect, useState } from 'react';
import { renderStack } from '../renderer/index.js';

const ZOOM_STEP      = 0.25;
const ZOOM_MIN       = 0.25;
const ZOOM_MAX       = 3.0;
const DRAG_THRESHOLD = 4; // px before a mousedown+move becomes a drag (suppresses click)

export function Preview({ layers, onLayerClick }) {
  const svgRef        = useRef(null);
  const containerRef  = useRef(null);
  const [zoom, setZoom]     = useState(1.0);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const offsetRef     = useRef({ x: 0, y: 0 });
  const dragRef       = useRef(null);
  const hasDraggedRef = useRef(false);

  // Render SVG. No click listeners added here — delegation handles that below.
  useEffect(() => {
    const svg = svgRef.current;
    if (!svg || !layers) return;
    renderStack(layers, svg, { W: 6, D: 6, layerH: 2 });
    if (onLayerClick) {
      for (const layer of layers) {
        const el = svg.querySelector(`#layer-group-${layer.id}`);
        if (el) el.style.cursor = 'pointer';
      }
    }
  }, [layers, onLayerClick]);

  // Single delegated click listener on the SVG root. Walks up from e.target to find
  // the nearest layer-group ancestor, so any element inside a layer group selects it —
  // including elements of layers that are lower in the SVG z-order.
  useEffect(() => {
    const svg = svgRef.current;
    if (!svg || !onLayerClick) return;
    function handleClick(e) {
      if (hasDraggedRef.current) return;
      let el = e.target;
      while (el && el !== svg) {
        if (el.id?.startsWith('layer-group-')) {
          onLayerClick(el.id.slice('layer-group-'.length));
          return;
        }
        el = el.parentElement;
      }
    }
    svg.addEventListener('click', handleClick);
    return () => svg.removeEventListener('click', handleClick);
  }, [onLayerClick]);

  // Non-passive wheel listener so preventDefault() suppresses page scroll.
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const onWheel = (e) => {
      e.preventDefault();
      setZoom(prev => Math.min(ZOOM_MAX, Math.max(ZOOM_MIN, prev - e.deltaY * 0.003)));
    };
    el.addEventListener('wheel', onWheel, { passive: false });
    return () => el.removeEventListener('wheel', onWheel);
  }, []);

  // Pan: click-drag to reposition. Tracks whether the mouse moved enough to be
  // a drag (DRAG_THRESHOLD px) so hasDraggedRef suppresses the subsequent click.
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    function onMouseDown(e) {
      if (e.button !== 0) return;
      if (e.target.closest('button')) return;
      hasDraggedRef.current = false;
      dragRef.current = {
        startX:    e.clientX,
        startY:    e.clientY,
        startOffX: offsetRef.current.x,
        startOffY: offsetRef.current.y,
      };
      document.body.style.cursor     = 'grabbing';
      document.body.style.userSelect = 'none';
    }

    function onMouseMove(e) {
      if (!dragRef.current) return;
      const dx = e.clientX - dragRef.current.startX;
      const dy = e.clientY - dragRef.current.startY;
      if (Math.abs(dx) > DRAG_THRESHOLD || Math.abs(dy) > DRAG_THRESHOLD) {
        hasDraggedRef.current = true;
      }
      const newOff = {
        x: dragRef.current.startOffX + dx,
        y: dragRef.current.startOffY + dy,
      };
      offsetRef.current = newOff;
      setOffset(newOff);
    }

    function onMouseUp() {
      if (!dragRef.current) return;
      dragRef.current = null;
      document.body.style.cursor     = '';
      document.body.style.userSelect = '';
    }

    el.addEventListener('mousedown', onMouseDown);
    document.addEventListener('mousemove', onMouseMove);
    document.addEventListener('mouseup',   onMouseUp);
    return () => {
      el.removeEventListener('mousedown', onMouseDown);
      document.removeEventListener('mousemove', onMouseMove);
      document.removeEventListener('mouseup',   onMouseUp);
    };
  }, []);

  function adjustZoom(delta) {
    setZoom(prev => Math.min(ZOOM_MAX, Math.max(ZOOM_MIN, prev + delta)));
  }

  function makeSVGClone() {
    const clone = svgRef.current.cloneNode(true);
    clone.removeAttribute('style');
    clone.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
    const bg = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
    bg.setAttribute('width',  '100%');
    bg.setAttribute('height', '100%');
    bg.setAttribute('fill',   '#0d0d0d');
    clone.insertBefore(bg, clone.firstChild);
    return clone;
  }

  function exportSVG() {
    const clone  = makeSVGClone();
    const svgStr = new XMLSerializer().serializeToString(clone);
    const blob   = new Blob([svgStr], { type: 'image/svg+xml' });
    const url    = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = 'stack-diagram.svg'; a.click();
    URL.revokeObjectURL(url);
  }

  function exportPNG() {
    const svg    = svgRef.current;
    const svgW   = parseInt(svg.getAttribute('width'),  10);
    const svgH   = parseInt(svg.getAttribute('height'), 10);
    const clone  = makeSVGClone();
    const svgStr = new XMLSerializer().serializeToString(clone);
    const blob   = new Blob([svgStr], { type: 'image/svg+xml;charset=utf-8' });
    const url    = URL.createObjectURL(blob);
    const img    = new Image();
    img.onload = () => {
      const scale  = 2;
      const canvas = document.createElement('canvas');
      canvas.width  = svgW * scale;
      canvas.height = svgH * scale;
      const ctx = canvas.getContext('2d');
      ctx.scale(scale, scale);
      ctx.drawImage(img, 0, 0);
      URL.revokeObjectURL(url);
      const a = document.createElement('a');
      a.href = canvas.toDataURL('image/png');
      a.download = 'stack-diagram.png'; a.click();
    };
    img.src = url;
  }

  const btnStyle = {
    background: 'transparent',
    border: '1px solid #3e3e3e',
    color: '#a0a0a0',
    borderRadius: 6,
    padding: '4px 10px',
    cursor: 'pointer',
    fontSize: 12,
    lineHeight: 1,
  };

  return (
    <div
      ref={containerRef}
      style={{
        position: 'relative',
        background: '#0d0d0d',
        width: '100%',
        height: '100%',
        overflow: 'hidden',
        cursor: 'grab',
      }}
    >
      <div style={{
        position: 'absolute',
        top: '50%',
        left: '50%',
        transform: `translate(calc(-50% + ${offset.x}px), calc(-50% + ${offset.y}px)) scale(${zoom})`,
        transformOrigin: 'center center',
      }}>
        <svg ref={svgRef} style={{ display: 'block', background: '#0d0d0d' }} />
      </div>

      <div style={{
        position: 'absolute',
        top: 14, left: 14,
        color: '#3e3e3e',
        fontSize: 13,
        fontWeight: 600,
        letterSpacing: '0.06em',
        textTransform: 'uppercase',
        userSelect: 'none',
        pointerEvents: 'none',
      }}>
        Stack Builder 3000
      </div>

      <div style={{
        position: 'absolute',
        top: 12, right: 12,
        display: 'flex',
        alignItems: 'center',
        gap: 6,
      }}>
        <button onClick={exportSVG} style={btnStyle}>SVG</button>
        <button onClick={exportPNG} style={btnStyle}>PNG</button>
        <div style={{ width: 1, height: 14, background: '#2e2e2e', margin: '0 2px' }} />
        <button onClick={() => adjustZoom(-ZOOM_STEP)} style={btnStyle}>−</button>
        <span style={{ color: '#505050', fontSize: 12, minWidth: 44, textAlign: 'center' }}>
          {Math.round(zoom * 100)}%
        </span>
        <button onClick={() => adjustZoom(ZOOM_STEP)} style={btnStyle}>+</button>
      </div>
    </div>
  );
}
