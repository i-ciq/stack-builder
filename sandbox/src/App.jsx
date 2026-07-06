import { useRef, useEffect } from 'react';
import { renderSandboxStack } from './renderer.js';

const PIN_BASE = { type: 'pins', color: '#5b9cf6', slabColor: '#1e2235', gridSize: 16, pinHeight: 4, direction: 'up', gap: 0, height: 1 };

const PIN_DEMOS = [
  { title: 'Pins — even',       subtitle: 'All pins the same height',              layers: [{ ...PIN_BASE, id: 'pi1', lengthMode: 'even',       seed: 1 }] },
  { title: 'Pins — random',     subtitle: 'Heights seeded by position + seed',     layers: [{ ...PIN_BASE, id: 'pi2', lengthMode: 'random',     seed: 1 }] },
  { title: 'Pins — wave',       subtitle: 'Sin wave across columns',               layers: [{ ...PIN_BASE, id: 'pi3', lengthMode: 'wave',       seed: 1 }] },
  { title: 'Pins — center-out', subtitle: 'Shortest at center, tallest at edges',  layers: [{ ...PIN_BASE, id: 'pi4', lengthMode: 'center-out', seed: 1 }] },
];

const DEMOS = [
  {
    title: 'Pyramid',
    subtitle: 'Stepped ziggurat — shrinks with each tier',
    layers: [
      { id: 'p1', type: 'pyramid', color: '#a78bfa', height: 4, steps: 5, taperFrac: 0.30, gap: 0 },
    ],
  },
  {
    title: 'Wave',
    subtitle: 'Terrain bars — heights from a sin/cos field',
    layers: [
      { id: 'w1', type: 'wave', color: '#fb923c', height: 3, cols: 7, rows: 7, freq: 1.4, gap: 0 },
    ],
  },
  {
    title: 'Arch',
    subtitle: 'Gateway frame — two pillars + lintel',
    layers: [
      { id: 'a1', type: 'arch', color: '#34d399', height: 4, thickness: 0.9, lintelH: 0.7, gap: 0 },
    ],
  },
];

const COMBINED = [
  { id: 'c-a', type: 'arch',    color: '#34d399', height: 3, thickness: 0.8, lintelH: 0.6, gap: 0   },
  { id: 'c-w', type: 'wave',    color: '#fb923c', height: 2.5, cols: 6, rows: 6, freq: 1.2, gap: 0.8 },
  { id: 'c-p', type: 'pyramid', color: '#a78bfa', height: 3, steps: 4, taperFrac: 0.28,     gap: 0.8 },
];

const SVG_W = 560;
const SVG_H = 360;
const SVG_W_COMBINED = 720;
const SVG_H_COMBINED = 520;

function Demo({ title, subtitle, layers, svgW = SVG_W, svgH = SVG_H }) {
  const ref = useRef(null);
  useEffect(() => {
    if (!ref.current) return;
    renderSandboxStack(layers, ref.current, { W: 6, D: 6, svgW, svgH });
  }, [layers, svgW, svgH]);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
      <div>
        <div style={{ fontSize: 13, fontWeight: 500, color: '#ededed', marginBottom: 2 }}>{title}</div>
        <div style={{ fontSize: 11, color: '#505050' }}>{subtitle}</div>
      </div>
      <svg
        ref={ref}
        width={svgW}
        height={svgH}
        style={{ background: '#0d0d0d', borderRadius: 8, display: 'block', border: '1px solid #232323' }}
      />
    </div>
  );
}

export default function App() {
  return (
    <div style={{ padding: 40, minHeight: '100vh' }}>
      <div style={{ marginBottom: 6 }}>
        <span style={{ fontSize: 15, fontWeight: 600, color: '#ededed' }}>Layer Sandbox</span>
      </div>
      <div style={{ fontSize: 12, color: '#505050', marginBottom: 40 }}>
        Experimental layer types — isolated from the main tool. Edit{' '}
        <code style={{ color: '#898989', fontSize: 11 }}>sandbox/src/layers/</code> to iterate.
      </div>

      <div style={{ fontSize: 12, color: '#898989', marginBottom: 16, textTransform: 'uppercase', letterSpacing: '0.08em' }}>Pins</div>
      <div style={{ display: 'flex', gap: 28, flexWrap: 'wrap', marginBottom: 52 }}>
        {PIN_DEMOS.map(d => (
          <Demo key={d.title} title={d.title} subtitle={d.subtitle} layers={d.layers} />
        ))}
      </div>

      <div style={{ fontSize: 12, color: '#898989', marginBottom: 16, textTransform: 'uppercase', letterSpacing: '0.08em' }}>Previous experiments</div>
      <div style={{ display: 'flex', gap: 28, flexWrap: 'wrap', marginBottom: 52 }}>
        {DEMOS.map(d => (
          <Demo key={d.title} title={d.title} subtitle={d.subtitle} layers={d.layers} />
        ))}
      </div>

      <div style={{ width: 1, height: 1, background: '#2e2e2e', marginBottom: 40 }} />

      <Demo
        title="Combined stack"
        subtitle="Arch → Wave → Pyramid, showing how the types compose"
        layers={COMBINED}
        svgW={SVG_W_COMBINED}
        svgH={SVG_H_COMBINED}
      />
    </div>
  );
}
