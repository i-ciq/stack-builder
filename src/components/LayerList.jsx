import { useState } from 'react';

export function LayerList({ layers, selectedId, onSelect, onAdd, onDelete, onReorder, onToggleVisible, canUndo, onUndo }) {
  const [dragOverIdx, setDragOverIdx] = useState(null);

  // List is displayed in reverse (top of list = top of stack).
  // Visual index 0 = last array element. Convert: realIdx = N-1-visualIdx.
  const toReal = visualIdx => layers.length - 1 - visualIdx;

  function handleDragStart(e, visualIdx) {
    e.dataTransfer.effectAllowed = 'move';
    e.dataTransfer.setData('text/plain', String(toReal(visualIdx)));
  }

  function handleDragOver(e, visualIdx) {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
    if (dragOverIdx !== visualIdx) setDragOverIdx(visualIdx);
  }

  function handleDrop(e, toVisualIdx) {
    e.preventDefault();
    const fromRealIdx = parseInt(e.dataTransfer.getData('text/plain'), 10);
    const toRealIdx = toReal(toVisualIdx);
    setDragOverIdx(null);
    if (!isNaN(fromRealIdx) && fromRealIdx !== toRealIdx) onReorder(fromRealIdx, toRealIdx);
  }

  function handleDragEnd() {
    setDragOverIdx(null);
  }

  return (
    <div>
      <div style={{
        padding: '14px 14px 10px',
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        borderBottom: '1px solid #2e2e2e',
      }}>
        <span style={{
          color: '#898989',
          fontSize: 11,
          textTransform: 'uppercase',
          letterSpacing: '0.08em',
          fontWeight: 500,
        }}>
          Layers
        </span>
        <div style={{ display: 'flex', gap: 6 }}>
          <button
            onClick={onUndo}
            disabled={!canUndo}
            title="Undo (⌘Z)"
            style={{
              background: 'transparent',
              color: canUndo ? '#a0a0a0' : '#3e3e3e',
              border: '1px solid #3e3e3e',
              borderRadius: 6,
              padding: '3px 8px',
              cursor: canUndo ? 'pointer' : 'default',
              fontSize: 12,
            }}
            onMouseEnter={e => { if (canUndo) e.currentTarget.style.borderColor = '#505050'; }}
            onMouseLeave={e => { e.currentTarget.style.borderColor = '#3e3e3e'; }}
          >
            ↩
          </button>
          <button
            onClick={onAdd}
            style={{
              background: 'transparent',
              color: '#ededed',
              border: '1px solid #3e3e3e',
              borderRadius: 6,
              padding: '3px 10px',
              cursor: 'pointer',
              fontSize: 12,
            }}
            onMouseEnter={e => { e.currentTarget.style.borderColor = '#505050'; }}
            onMouseLeave={e => { e.currentTarget.style.borderColor = '#3e3e3e'; }}
          >
            + Add
          </button>
        </div>
      </div>

      <div>
        {[...layers].reverse().map((layer, visualIdx) => (
          <LayerRow
            key={layer.id}
            layer={layer}
            selected={layer.id === selectedId}
            dragOver={dragOverIdx === visualIdx}
            onSelect={() => onSelect(layer.id)}
            onDelete={e => { e.stopPropagation(); onDelete(layer.id); }}
            onToggleVisible={e => { e.stopPropagation(); onToggleVisible(layer.id); }}
            onDragStart={e => handleDragStart(e, visualIdx)}
            onDragOver={e => handleDragOver(e, visualIdx)}
            onDrop={e => handleDrop(e, visualIdx)}
            onDragEnd={handleDragEnd}
          />
        ))}
      </div>
    </div>
  );
}

function LayerRow({ layer, selected, dragOver, onSelect, onDelete, onToggleVisible, onDragStart, onDragOver, onDrop, onDragEnd }) {
  const visible = layer.visible !== false;

  return (
    <div
      draggable
      onClick={onSelect}
      onDragStart={onDragStart}
      onDragOver={onDragOver}
      onDrop={onDrop}
      onDragEnd={onDragEnd}
      style={{
        display: 'flex',
        alignItems: 'center',
        padding: '7px 12px',
        gap: 8,
        cursor: 'pointer',
        background: selected ? '#232323' : 'transparent',
        borderTop: dragOver ? '2px solid #3ecf8e' : '2px solid transparent',
        borderLeft: selected ? '2px solid #3ecf8e' : '2px solid transparent',
        boxSizing: 'border-box',
        opacity: visible ? 1 : 0.4,
      }}
      onMouseEnter={e => { if (!selected) e.currentTarget.style.background = '#1c1c1c'; }}
      onMouseLeave={e => { if (!selected) e.currentTarget.style.background = 'transparent'; }}
    >
      <span style={{
        color: '#505050',
        fontSize: 14,
        cursor: 'grab',
        flexShrink: 0,
        userSelect: 'none',
        lineHeight: 1,
      }}>
        ⠿
      </span>
      <span style={{
        width: 9,
        height: 9,
        borderRadius: '50%',
        background: layer.color,
        flexShrink: 0,
        display: 'inline-block',
        boxShadow: `0 0 0 1px rgba(255,255,255,0.1)`,
      }} />
      <div style={{ flex: 1, overflow: 'hidden', display: 'flex', flexDirection: 'column', gap: 1 }}>
        <span style={{ color: '#ededed', fontSize: 13, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
          {layer.name}
        </span>
        <span style={{ color: '#505050', fontSize: 11 }}>
          {layer.type}
        </span>
      </div>
      <button
        onClick={onToggleVisible}
        title={visible ? 'Hide layer' : 'Show layer'}
        style={{
          background: 'none',
          border: 'none',
          color: visible ? '#505050' : '#3e3e3e',
          cursor: 'pointer',
          fontSize: 12,
          padding: '0 2px',
          lineHeight: 1,
          fontFamily: 'monospace',
        }}
        onMouseEnter={e => { e.currentTarget.style.color = '#898989'; }}
        onMouseLeave={e => { e.currentTarget.style.color = visible ? '#505050' : '#3e3e3e'; }}
      >
        {visible ? '◉' : '○'}
      </button>
      <button
        onClick={onDelete}
        style={{
          background: 'none',
          border: 'none',
          color: '#505050',
          cursor: 'pointer',
          fontSize: 14,
          padding: '0 2px',
          lineHeight: 1,
        }}
        onMouseEnter={e => { e.currentTarget.style.color = '#ef4444'; }}
        onMouseLeave={e => { e.currentTarget.style.color = '#505050'; }}
      >
        ×
      </button>
    </div>
  );
}
