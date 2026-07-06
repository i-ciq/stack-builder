import { useState, useEffect } from 'react';
import { LayerList } from './components/LayerList.jsx';
import { Preview } from './components/Preview.jsx';
import { LayerEditor } from './components/LayerEditor.jsx';
import {
  createSolidBlockLayer,
  createNodesLayer,
  createContainersLayer,
  createFrameLayer,
  createHubSpokeLayer,
} from './layers/factory.js';
import { PRESETS } from './layers/presets.js';

const HISTORY_LIMIT = 100;

export default function App() {
  const [state, setState] = useState({
    layers: [
      createSolidBlockLayer({
        id: 'rlc-pro',
        name: 'RLC Pro',
        height: 2.5,
        slices: 2,
        sliceGap: 0.12,
        sections: 1,
        sectionsY: 1,
        fillColor: '#0f1f35',
        color: '#60a5fa',
        strokeWidth: 1.2,
        gap: 0,
      }),
      createSolidBlockLayer({
        id: 'rlc-variants',
        name: 'RLC Pro Hardened · AI',
        height: 2,
        slices: 1,
        sections: 2,
        sectionGapX: 0.2,
        sectionsY: 1,
        fillColor: '#1a1040',
        color: '#a78bfa',
        strokeWidth: 1,
        gap: 0.4,
      }),
      createNodesLayer({
        id: 'warewulf',
        name: 'Warewulf Pro',
        count: 16,
        nodeSize: 0.7,
        height: 2.5,
        fillColor: '#1e1408',
        nodeFillColor: '#2e2010',
        color: '#fb923c',
        strokeWidth: 1,
        gap: 0.4,
        modifiers: {
          grouping: { enabled: false, numGroups: 3 },
          connectionLines: { enabled: false, target: 'nodes', style: 'solid', thickness: 1 },
        },
      }),
      createContainersLayer({
        id: 'apptainer',
        name: 'Apptainer',
        count: 4,
        axis: 'grid',
        height: 3,
        color: '#34d399',
        strokeWidth: 1.5,
        lineStyle: 'dashed',
        gap: 0.4,
      }),
      createFrameLayer({
        id: 'ascender',
        name: 'Ascender Pro',
        height: 4,
        color: '#fbbf24',
        strokeWidth: 1,
        lineStyle: 'dashed',
        gap: 0.4,
      }),
      createHubSpokeLayer({
        id: 'fuzzball',
        name: 'Fuzzball',
        height: 1.5,
        spokeCount: 8,
        spokeRadius: 9,
        cubeSize: 0.65,
        showDots: true,
        fillColor: '#1f0f20',
        color: '#f472b6',
        strokeWidth: 1.2,
        gap: 0.5,
      }),
    ],
    past: [],
  });
  const [selectedLayerId, setSelectedLayerId] = useState(null);

  const { layers, past } = state;

  // Push current layers onto the past stack and set new layers.
  function commit(newLayers) {
    setState(s => ({
      past: [...s.past.slice(-(HISTORY_LIMIT - 1)), s.layers],
      layers: newLayers,
    }));
  }

  // Functional setState means undo is stable — safe to use in a [] effect.
  function undo() {
    setState(s => {
      if (s.past.length === 0) return s;
      return { past: s.past.slice(0, -1), layers: s.past[s.past.length - 1] };
    });
  }

  useEffect(() => {
    function onKeyDown(e) {
      if ((e.metaKey || e.ctrlKey) && e.key === 'z' && !e.shiftKey) {
        e.preventDefault();
        undo();
      }
    }
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, []);

  function addLayer() {
    const newLayer = createSolidBlockLayer({ name: `Layer ${layers.length + 1}` });
    commit([...layers, newLayer]);
    setSelectedLayerId(newLayer.id);
  }

  function deleteLayer(id) {
    const idx = layers.findIndex(l => l.id === id);
    const next = layers.filter(l => l.id !== id);
    if (id === selectedLayerId) {
      setSelectedLayerId(next.length === 0 ? null : next[Math.max(0, idx - 1)].id);
    }
    let counter = 1;
    commit(next.map(l =>
      /^Layer \d+$/.test(l.name) ? { ...l, name: `Layer ${counter++}` } : (counter++, l)
    ));
  }

  function updateLayer(id, patch) {
    commit(layers.map(l => l.id === id ? { ...l, ...patch } : l));
  }

  function toggleLayerVisible(id) {
    commit(layers.map(l => l.id === id ? { ...l, visible: l.visible === false ? true : false } : l));
  }

  function reorderLayers(fromIdx, toIdx) {
    const next = [...layers];
    const [moved] = next.splice(fromIdx, 1);
    next.splice(toIdx, 0, moved);
    commit(next);
  }

  function applyPreset(id, presetName) {
    const preset = PRESETS.find(p => p.name === presetName);
    if (!preset) return;
    commit(layers.map(l => l.id !== id ? l : { ...preset.layer(), id: l.id, name: l.name }));
  }

  const selectedLayer = layers.find(l => l.id === selectedLayerId) ?? null;

  return (
    <div style={{ display: 'flex', height: '100vh', overflow: 'hidden', background: '#0f0f0f' }}>

      <div style={{ flex: 1, height: '100vh', overflow: 'hidden' }}>
        <Preview layers={layers} onLayerClick={setSelectedLayerId} />
      </div>

      <div style={{
        width: 300,
        flexShrink: 0,
        height: '100vh',
        overflowY: 'auto',
        background: '#171717',
        borderLeft: '1px solid #2e2e2e',
        display: 'flex',
        flexDirection: 'column',
      }}>
        <LayerList
          layers={layers}
          selectedId={selectedLayerId}
          onSelect={setSelectedLayerId}
          onAdd={addLayer}
          onDelete={deleteLayer}
          onToggleVisible={toggleLayerVisible}
          onReorder={reorderLayers}
          canUndo={past.length > 0}
          onUndo={undo}
        />
        <div style={{ borderTop: '1px solid #2e2e2e' }} />
        <LayerEditor
          layer={selectedLayer}
          onUpdate={patch => updateLayer(selectedLayerId, patch)}
          onTypeChange={presetName => applyPreset(selectedLayerId, presetName)}
        />
      </div>

    </div>
  );
}
