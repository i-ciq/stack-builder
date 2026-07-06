import { useState } from 'react';
import { PRESETS } from '../layers/presets.js';
import { ScrubInput } from './ScrubInput.jsx';
import { Toggle } from './Toggle.jsx';

// Column count for a square node grid — used to bound the Clusters scrub.
function nodeCols(count) { return Math.round(Math.sqrt(count ?? 9)); }

function getPresetName(layer) {
  for (const preset of PRESETS) {
    const d = preset.layer();
    if (d.type !== layer.type) continue;
    if (layer.type === 'solid-block' &&
        d.slices === layer.slices &&
        d.sections === layer.sections &&
        d.sectionsY === layer.sectionsY) return preset.name;
    if (layer.type === 'nodes' &&
        d.count === layer.count &&
        d.modifiers.grouping.enabled === layer.modifiers.grouping.enabled) return preset.name;
    if (layer.type === 'wave')  return preset.name;
    if (layer.type === 'pins')  return preset.name;
    if (layer.type === 'frame') return preset.name;
    if (layer.type === 'flat')       return preset.name;
    if (layer.type === 'hub')        return preset.name;
    if (layer.type === 'containers') return preset.name;
    if (layer.type === 'terrain')    return preset.name;
    if (layer.type === 'hubspoke')   return preset.name;
  }
  return PRESETS.find(p => p.layer().type === layer.type)?.name ?? PRESETS[0].name;
}

export function LayerEditor({ layer, onUpdate, onTypeChange }) {
  if (!layer) {
    return (
      <div style={{ padding: '16px 14px', color: '#505050', fontSize: 13 }}>
        Select a layer to edit
      </div>
    );
  }

  const isSolidBlock  = layer.type === 'solid-block';
  const isNodes       = layer.type === 'nodes';
  const isWave        = layer.type === 'wave';
  const isPins        = layer.type === 'pins';
  const isFrame       = layer.type === 'frame';
  const isFlat        = layer.type === 'flat';
  const isHub         = layer.type === 'hub';
  const isContainers  = layer.type === 'containers';
  const isTerrain     = layer.type === 'terrain';
  const isHubSpoke    = layer.type === 'hubspoke';

  return (
    <div>
      {/* ── Identity ── */}
      <div style={{ paddingTop: 4 }}>
        <Field label="Name" wide>
          <input
            type="text"
            value={layer.name}
            onChange={e => onUpdate({ name: e.target.value })}
            style={inputStyle}
          />
        </Field>
        <Field label="Type">
          <select
            value={getPresetName(layer)}
            onChange={e => onTypeChange(e.target.value)}
            style={inputStyle}
          >
            {PRESETS.map(p => (
              <option key={p.name} value={p.name}>{p.name}</option>
            ))}
          </select>
        </Field>
      </div>

      {/* ── Appearance ── */}
      <Divider />
      <SectionHeader>Appearance</SectionHeader>

      {/* Stroke */}
      <ToggleRow label="Stroke" checked={layer.strokeVisible !== false} onChange={v => onUpdate({ strokeVisible: v })} />
      {layer.strokeVisible !== false && (
        <>
          <ColorField label="Stroke Color" value={layer.color ?? '#ffffff'} onChange={v => onUpdate({ color: v })} />
          <ScrubInput label="Stroke Weight" value={layer.strokeWidth ?? 1} onChange={v => onUpdate({ strokeWidth: v })} min={0} max={6} step={0.25} />
        </>
      )}

      {/* Fill — not applicable to frame/containers (wireframe-only types) */}
      {!isFrame && !isContainers && (
        <>
          <ToggleRow label="Fill" checked={layer.fillVisible !== false} onChange={v => onUpdate({ fillVisible: v })} />
          {layer.fillVisible !== false && (
            <ColorField label="Fill Color" value={layer.fillColor ?? '#2B2B2B'} onChange={v => onUpdate({ fillColor: v })} />
          )}
        </>
      )}

      {/* Node Fill — layers with individual node cubes */}
      {(isNodes || isHub || isHubSpoke) && (
        <ToggleRow label="Node Fill" checked={layer.nodeFillVisible !== false} onChange={v => onUpdate({ nodeFillVisible: v })} />
      )}

      {/* Line style — frame and containers only */}
      {(isFrame || isContainers) && (
        <Field label="Lines">
          <select value={layer.lineStyle ?? 'dashed'} onChange={e => onUpdate({ lineStyle: e.target.value })} style={inputStyle}>
            <option value="solid">Solid</option>
            <option value="dashed">Dashed</option>
          </select>
        </Field>
      )}

      {/* Edge outline — flat only */}
      {isFlat && (
        <ToggleRow label="Edge" checked={layer.showEdge === true} onChange={v => onUpdate({ showEdge: v })} />
      )}

      {/* Grid line color — terrain only */}
      {isTerrain && (
        <ColorField label="Grid Color" value={layer.gridColor ?? '#ffffff'} onChange={v => onUpdate({ gridColor: v })} />
      )}

      {/* ── Layout ── */}
      <Divider />
      <SectionHeader>Layout</SectionHeader>
      {!isPins && !isFlat && (
        <ScrubInput
          label="Thickness"
          value={layer.height ?? 2}
          onChange={v => onUpdate({ height: v })}
          min={0} step={0.5}
        />
      )}
      <ScrubInput
        label="Gap"
        value={layer.gap ?? 0}
        onChange={v => onUpdate({ gap: v })}
        min={-20} step={0.5}
      />

      {/* ── Block structure ── */}
      {isSolidBlock && (
        <>
          <Divider />
          <SectionHeader>Block</SectionHeader>
          <ScrubInput label="Slices" value={layer.slices} onChange={v => onUpdate({ slices: v })} min={1} step={1} />
          {layer.slices > 1 && (
            <ScrubInput label="Slice Gap" value={layer.sliceGap ?? 0.15} onChange={v => onUpdate({ sliceGap: v })} min={0} step={0.05} />
          )}
          <ScrubInput label="Cols" value={layer.sections} onChange={v => onUpdate({ sections: v })} min={1} step={1} />
          {layer.sections > 1 && (
            <ScrubInput label="Col Gap" value={layer.sectionGapX ?? 0.10} onChange={v => onUpdate({ sectionGapX: v })} min={0} step={0.05} />
          )}
          <ScrubInput label="Rows" value={layer.sectionsY ?? 1} onChange={v => onUpdate({ sectionsY: v })} min={1} step={1} />
          {(layer.sectionsY ?? 1) > 1 && (
            <ScrubInput label="Row Gap" value={layer.sectionGapY ?? 0.10} onChange={v => onUpdate({ sectionGapY: v })} min={0} step={0.05} />
          )}
        </>
      )}

      {/* ── Wave structure ── */}
      {isWave && (
        <>
          <Divider />
          <SectionHeader>Wave</SectionHeader>
          <ScrubInput label="Cols"      value={layer.cols  ?? 6}   onChange={v => onUpdate({ cols:  Math.round(v) })} min={2} max={16} step={1} />
          <ScrubInput label="Rows"      value={layer.rows  ?? 6}   onChange={v => onUpdate({ rows:  Math.round(v) })} min={2} max={16} step={1} />
          <ScrubInput label="Frequency" value={layer.freq  ?? 1.5} onChange={v => onUpdate({ freq:  v })} min={0} max={4} step={0.1} />
        </>
      )}

      {/* ── Nodes structure ── */}
      {isNodes && (
        <>
          <Divider />
          <SectionHeader>Nodes</SectionHeader>
          <Field label="Count">
            <select
              value={layer.count ?? 9}
              onChange={e => {
                const count = Number(e.target.value);
                const max = nodeCols(count);
                const numGroups = Math.min(layer.modifiers?.grouping?.numGroups ?? 1, max);
                onUpdate({ count, modifiers: { ...layer.modifiers, grouping: { ...layer.modifiers?.grouping, numGroups } } });
              }}
              style={inputStyle}
            >
              <option value={4}>4  (2 × 2)</option>
              <option value={9}>9  (3 × 3)</option>
              <option value={16}>16  (4 × 4)</option>
              <option value={25}>25  (5 × 5)</option>
              <option value={36}>36  (6 × 6)</option>
            </select>
          </Field>
          {layer.modifiers?.grouping?.enabled && (
            <ScrubInput
              label="Clusters"
              value={layer.modifiers?.grouping?.numGroups ?? 1}
              onChange={v => {
                const numGroups = Math.max(1, Math.min(Math.round(v), nodeCols(layer.count)));
                onUpdate({ modifiers: { ...layer.modifiers, grouping: { ...layer.modifiers?.grouping, numGroups } } });
              }}
              min={1}
              max={nodeCols(layer.count)}
              step={1}
            />
          )}
          <ColorField
            label="Node Fill"
            value={layer.nodeFillColor ?? layer.fillColor ?? '#2B2B2B'}
            onChange={v => onUpdate({ nodeFillColor: v })}
          />
          <ScrubInput label="Node Size" value={layer.nodeSize ?? 0.75} onChange={v => onUpdate({ nodeSize: v })} min={0.3} max={1.0} step={0.05} />
        </>
      )}

      {/* ── Pins structure ── */}
      {isPins && (
        <>
          <Divider />
          <SectionHeader>Pins</SectionHeader>
          <Field label="Grid">
            <select value={layer.gridSize ?? 16} onChange={e => onUpdate({ gridSize: Number(e.target.value) })} style={inputStyle}>
              <option value={4}>2 × 2</option>
              <option value={9}>3 × 3</option>
              <option value={16}>4 × 4</option>
              <option value={25}>5 × 5</option>
              <option value={36}>6 × 6</option>
              <option value={49}>7 × 7</option>
              <option value={64}>8 × 8</option>
              <option value={81}>9 × 9</option>
              <option value={100}>10 × 10</option>
            </select>
          </Field>
          <Field label="Length">
            <select value={layer.lengthMode ?? 'even'} onChange={e => onUpdate({ lengthMode: e.target.value })} style={inputStyle}>
              <option value="flat">Flat</option>
              <option value="even">Even</option>
              <option value="random">Random</option>
              <option value="wave">Wave</option>
              <option value="center-out">Center out</option>
            </select>
          </Field>
          {layer.lengthMode === 'random' && (
            <div style={{ padding: '4px 14px', display: 'flex', alignItems: 'center', gap: 8 }}>
              <div style={{ flex: 1 }}>
                <ScrubInput label="Seed" value={layer.seed ?? 1} onChange={v => onUpdate({ seed: Math.round(v) })} min={1} step={1} />
              </div>
              <button
                onClick={() => onUpdate({ seed: Math.ceil(Math.random() * 99999) })}
                style={{
                  marginTop: 2,
                  background: 'transparent',
                  border: '1px solid #3e3e3e',
                  color: '#898989',
                  borderRadius: 6,
                  padding: '3px 8px',
                  cursor: 'pointer',
                  fontSize: 12,
                  whiteSpace: 'nowrap',
                  flexShrink: 0,
                }}
              >
                ↺ New
              </button>
            </div>
          )}
          {layer.lengthMode !== 'flat' && (
            <>
              <Field label="Direction">
                <select value={layer.direction ?? 'up'} onChange={e => onUpdate({ direction: e.target.value })} style={inputStyle}>
                  <option value="up">Up</option>
                  <option value="down">Down</option>
                </select>
              </Field>
              <ScrubInput label="Pin Thickness"   value={layer.pinHeight   ?? 4} onChange={v => onUpdate({ pinHeight:   v })} min={0} step={0.5} />
              <ScrubInput label="Head Size"    value={layer.pinHeadSize ?? 3} onChange={v => onUpdate({ pinHeadSize: v })} min={0} max={12} step={0.5} />
            </>
          )}
          <ScrubInput label="Slab Thickness" value={layer.slabHeight ?? 1} onChange={v => onUpdate({ slabHeight: v })} min={0} step={0.1} />
        </>
      )}
      {/* ── Hub structure ── */}
      {isHub && (
        <>
          <Divider />
          <SectionHeader>Hub</SectionHeader>
          <ScrubInput label="Cols"      value={layer.cols      ?? 3}    onChange={v => onUpdate({ cols:      Math.round(v) })} min={1} max={8}    step={1}    />
          <ScrubInput label="Rows"      value={layer.rows      ?? 3}    onChange={v => onUpdate({ rows:      Math.round(v) })} min={1} max={8}    step={1}    />
          <ScrubInput label="Node Size" value={layer.nodeSize  ?? 0.65} onChange={v => onUpdate({ nodeSize:  v })}             min={0.2} max={0.95} step={0.05} />
          <div style={{
            padding: '5px 14px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            borderBottom: '1px solid #232323',
          }}>
            <span style={{ color: '#898989', fontSize: 12 }}>Hub</span>
            <Toggle
              checked={layer.showHub !== false}
              onChange={v => onUpdate({ showHub: v })}
            />
          </div>
          {layer.showHub !== false && (
            <>
              <Field label="Position">
                <select value={layer.hubPos ?? 'center'} onChange={e => onUpdate({ hubPos: e.target.value })} style={inputStyle}>
                  <option value="center">Center</option>
                  <option value="back">Back corner</option>
                </select>
              </Field>
              <ColorField
                label="Hub Fill"
                value={layer.hubFillColor ?? '#2B2B2B'}
                onChange={v => onUpdate({ hubFillColor: v })}
              />
            </>
          )}
          <ScrubInput label="Slab Thickness" value={layer.slabHeight ?? 0.4} onChange={v => onUpdate({ slabHeight: v })} min={0} max={3} step={0.1} />
        </>
      )}

      {/* ── Flat structure ── */}
      {isFlat && (() => {
        const pat = layer.pattern ?? 'grid';
        const hasRows = !['radial', 'concentric'].includes(pat);
        const hasLines = pat !== 'checkerboard';
        const colLabel = pat === 'radial' ? 'Count' : pat === 'concentric' ? 'Rings' : 'Cols';
        return (
          <>
            <Divider />
            <SectionHeader>Flat</SectionHeader>
            <ToggleRow label="Pattern Fill" checked={layer.showFill !== false} onChange={v => onUpdate({ showFill: v })} />
            {layer.showFill !== false && (
              <ScrubInput label="Fill Opacity" value={layer.fillOpacity ?? 1} onChange={v => onUpdate({ fillOpacity: v })} min={0} max={1} step={0.01} />
            )}
            <Field label="Pattern">
              <select value={pat} onChange={e => onUpdate({ pattern: e.target.value })} style={inputStyle}>
                <option value="grid">Grid</option>
                <option value="dots">Dots</option>
                <option value="stripes">Stripes</option>
                <option value="triangles">Triangles</option>
                <option value="checkerboard">Checkerboard</option>
                <option value="radial">Radial</option>
                <option value="concentric">Concentric</option>
              </select>
            </Field>
            {hasLines && (
              <Field label="Lines">
                <select value={layer.lineStyle ?? 'solid'} onChange={e => onUpdate({ lineStyle: e.target.value })} style={inputStyle}>
                  <option value="solid">Solid</option>
                  <option value="dashed">Dashed</option>
                </select>
              </Field>
            )}
            <ScrubInput
              label={colLabel}
              value={layer.patternCols ?? 6}
              onChange={v => onUpdate({ patternCols: Math.round(v) })}
              min={1} max={24} step={1}
            />
            {hasRows && (
              <ScrubInput
                label="Rows"
                value={layer.patternRows ?? 6}
                onChange={v => onUpdate({ patternRows: Math.round(v) })}
                min={1} max={24} step={1}
              />
            )}
            {pat === 'dots' && (
              <ScrubInput
                label="Dot Size"
                value={layer.dotSize ?? 0.15}
                onChange={v => onUpdate({ dotSize: v })}
                min={0.05} max={0.5} step={0.05}
              />
            )}
            {(pat === 'grid' || pat === 'triangles' || pat === 'stripes') && (
              <>
                <ToggleRow label="Intersection Dots" checked={layer.intersectionDots === true} onChange={v => onUpdate({ intersectionDots: v })} />
                {layer.intersectionDots && (
                  <ScrubInput
                    label="Dot Size"
                    value={layer.intersectionDotSize ?? 0.08}
                    onChange={v => onUpdate({ intersectionDotSize: v })}
                    min={0.02} max={0.4} step={0.01}
                  />
                )}
              </>
            )}
          </>
        );
      })()}

      {/* ── Containers structure ── */}
      {isContainers && (
        <>
          <Divider />
          <SectionHeader>Containers</SectionHeader>
          <Field label="Count">
            <select value={layer.count ?? 3} onChange={e => onUpdate({ count: Number(e.target.value) })} style={inputStyle}>
              <option value={1}>1</option>
              <option value={2}>2</option>
              <option value={3}>3</option>
              <option value={4}>4</option>
              <option value={6}>6</option>
            </select>
          </Field>
          <Field label="Arrangement">
            <select value={layer.axis ?? 'x'} onChange={e => onUpdate({ axis: e.target.value })} style={inputStyle}>
              <option value="x">X axis</option>
              <option value="y">Y axis</option>
              <option value="grid">Grid</option>
            </select>
          </Field>
        </>
      )}

      {/* ── Terrain structure ── */}
      {isTerrain && (
        <>
          <Divider />
          <SectionHeader>Terrain</SectionHeader>
          <ScrubInput label="Cols"     value={layer.cols ?? 14}      onChange={v => onUpdate({ cols: Math.round(v) })} min={2} max={24} step={1} />
          <ScrubInput label="Rows"     value={layer.rows ?? 14}      onChange={v => onUpdate({ rows: Math.round(v) })} min={2} max={24} step={1} />
          <ScrubInput label="Severity" value={layer.amplitude ?? 0.70} onChange={v => onUpdate({ amplitude: v })}     min={0} max={1}  step={0.05} />
          <Field label="Style">
            <select value={layer.style ?? 'smooth'} onChange={e => onUpdate({ style: e.target.value })} style={inputStyle}>
              <option value="smooth">Smooth</option>
              <option value="rocky">Rocky</option>
            </select>
          </Field>
          <ScrubInput label="Frequency" value={layer.freq ?? 1.0} onChange={v => onUpdate({ freq: v })} min={0.5} max={4} step={0.1} />
          <div style={{ padding: '4px 14px', display: 'flex', alignItems: 'center', gap: 8 }}>
            <div style={{ flex: 1 }}>
              <ScrubInput label="Seed" value={layer.seed ?? 1} onChange={v => onUpdate({ seed: Math.round(v) })} min={1} step={1} />
            </div>
            <button
              onClick={() => onUpdate({ seed: Math.ceil(Math.random() * 99999) })}
              style={{
                marginTop: 2,
                background: 'transparent',
                border: '1px solid #3e3e3e',
                color: '#898989',
                borderRadius: 6,
                padding: '3px 8px',
                cursor: 'pointer',
                fontSize: 12,
                whiteSpace: 'nowrap',
                flexShrink: 0,
              }}
            >
              ↺ New
            </button>
          </div>
          <ScrubInput label="Slab Thickness" value={layer.slabHeight ?? 0.30} onChange={v => onUpdate({ slabHeight: v })} min={0} max={2} step={0.1} />
        </>
      )}

      {/* ── Fuzzball structure ── */}
      {isHubSpoke && (
        <>
          <Divider />
          <SectionHeader>Fuzzball</SectionHeader>
          <Field label="Spokes">
            <select value={layer.spokeCount ?? 6} onChange={e => onUpdate({ spokeCount: Number(e.target.value) })} style={inputStyle}>
              <option value={4}>4</option>
              <option value={6}>6</option>
              <option value={8}>8</option>
            </select>
          </Field>
          <ScrubInput label="Spoke Radius" value={layer.spokeRadius ?? 9}    onChange={v => onUpdate({ spokeRadius: v })} min={2}   max={14}  step={0.1}  />
          <ScrubInput label="Cube Size"   value={layer.cubeSize   ?? 0.7}  onChange={v => onUpdate({ cubeSize:   v })} min={0.3}  max={1.2}  step={0.05} />
          <ToggleRow  label="Show Dots"    checked={layer.showDots !== false} onChange={v => onUpdate({ showDots: v })} />
        </>
      )}

      {/* ── Connections ── */}
      <Divider />
      <SectionHeader>Connections</SectionHeader>
      <div style={{
        padding: '5px 14px',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        borderBottom: '1px solid #232323',
      }}>
        <span style={{ color: '#898989', fontSize: 12 }}>Enable</span>
        <Toggle
          checked={layer.connections?.enabled === true}
          onChange={v => onUpdate({ connections: { ...(layer.connections ?? {}), enabled: v } })}
        />
      </div>
      {layer.connections?.enabled && (
        <>
          <Field label="Style">
            <select
              value={layer.connections?.style ?? 'stem+drop'}
              onChange={e => onUpdate({ connections: { ...(layer.connections ?? {}), style: e.target.value } })}
              style={inputStyle}
            >
              <option value="stem+drop">Stem + Drop</option>
              <option value="stem+curve">Stem + Curve</option>
              <option value="curve">Curve</option>
              <option value="drop">Drop</option>
              <option value="dot">Dots only</option>
            </select>
          </Field>
          <Field label="Lines">
            <select
              value={layer.connections?.lineStyle ?? 'solid'}
              onChange={e => onUpdate({ connections: { ...(layer.connections ?? {}), lineStyle: e.target.value } })}
              style={inputStyle}
            >
              <option value="solid">Solid</option>
              <option value="dashed">Dashed</option>
            </select>
          </Field>
          <Field label="Source">
            <select
              value={layer.connections?.source ?? 'auto'}
              onChange={e => onUpdate({ connections: { ...(layer.connections ?? {}), source: e.target.value } })}
              style={inputStyle}
            >
              <option value="auto">Auto</option>
              <option value="corners">Corners</option>
              <option value="center">Center</option>
            </select>
          </Field>
          <div style={{
            padding: '5px 14px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            borderBottom: '1px solid #232323',
          }}>
            <span style={{ color: '#898989', fontSize: 12 }}>Intersection dot</span>
            <Toggle
              checked={layer.connections?.showIntersectionDot !== false}
              onChange={v => onUpdate({ connections: { ...(layer.connections ?? {}), showIntersectionDot: v } })}
            />
          </div>
          <div style={{
            padding: '5px 14px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            borderBottom: '1px solid #232323',
          }}>
            <span style={{ color: '#898989', fontSize: 12 }}>Landing dot</span>
            <Toggle
              checked={layer.connections?.showLandingDot !== false}
              onChange={v => onUpdate({ connections: { ...(layer.connections ?? {}), showLandingDot: v } })}
            />
          </div>
        </>
      )}

    </div>
  );
}

const inputStyle = {
  background: '#0f0f0f',
  border: '1px solid #2e2e2e',
  color: '#ededed',
  borderRadius: 6,
  padding: '6px 10px',
  fontSize: 13,
  width: '100%',
  boxSizing: 'border-box',
  outline: 'none',
};

function normalizeHex(raw) {
  const s = raw.trim().replace(/^#/, '');
  if (/^[0-9a-fA-F]{6}$/.test(s)) return '#' + s.toLowerCase();
  if (/^[0-9a-fA-F]{3}$/.test(s)) return '#' + s.split('').map(c => c + c).join('').toLowerCase();
  return null;
}

function ColorField({ label, value, onChange }) {
  const [draft, setDraft] = useState(null); // null = not editing

  function handleTextChange(raw) {
    setDraft(raw);
    const norm = normalizeHex(raw);
    if (norm) onChange(norm);
  }

  function handleBlur() {
    setDraft(null);
  }

  return (
    <div style={{
      padding: '5px 14px',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'space-between',
      borderBottom: '1px solid #232323',
    }}>
      <span style={{ color: '#898989', fontSize: 12 }}>{label}</span>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
        <input
          type="text"
          value={draft ?? value}
          onChange={e => handleTextChange(e.target.value)}
          onFocus={e => setDraft(e.target.value)}
          onBlur={handleBlur}
          onKeyDown={e => { if (e.key === 'Enter') e.target.blur(); }}
          style={{
            width: 68,
            background: 'none',
            border: 'none',
            borderBottom: '1px solid #3e3e3e',
            color: '#ededed',
            fontSize: 11,
            fontFamily: 'monospace',
            textAlign: 'right',
            padding: '1px 0',
            outline: 'none',
          }}
        />
        <input
          type="color"
          value={value}
          onChange={e => { setDraft(null); onChange(e.target.value); }}
          style={{
            width: 24,
            height: 24,
            padding: 2,
            border: '1px solid #3e3e3e',
            borderRadius: 4,
            cursor: 'pointer',
            background: '#0f0f0f',
          }}
        />
      </div>
    </div>
  );
}

function SectionHeader({ children }) {
  return (
    <div style={{
      padding: '10px 14px 5px',
      color: '#898989',
      fontSize: 11,
      textTransform: 'uppercase',
      letterSpacing: '0.08em',
      fontWeight: 500,
    }}>
      {children}
    </div>
  );
}

function Field({ label, children, wide = false }) {
  return (
    <div style={{
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'space-between',
      padding: '6px 14px',
      borderBottom: '1px solid #232323',
    }}>
      <span style={{ color: '#898989', fontSize: 12, flexShrink: 0 }}>{label}</span>
      <div style={wide ? { flex: 1, marginLeft: 12 } : { width: 140 }}>
        {children}
      </div>
    </div>
  );
}

function Divider() {
  return <div style={{ borderTop: '1px solid #2e2e2e', margin: '10px 0' }} />;
}

function ToggleRow({ label, checked, onChange }) {
  return (
    <div style={{
      padding: '5px 14px',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'space-between',
      borderBottom: '1px solid #232323',
    }}>
      <span style={{ color: '#898989', fontSize: 12 }}>{label}</span>
      <Toggle checked={checked} onChange={onChange} />
    </div>
  );
}
