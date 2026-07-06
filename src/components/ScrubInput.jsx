import { useState, useRef, useEffect } from 'react';

export function ScrubInput({ label, value, onChange, min = -Infinity, max = Infinity, step = 1 }) {
  const [editing, setEditing] = useState(false);
  const [editValue, setEditValue] = useState('');
  const inputRef = useRef(null);

  // Cancel editing mode whenever the value prop changes externally (e.g. a different layer
  // is selected). Without this, stale editValue gets committed against the new layer on blur.
  useEffect(() => {
    setEditing(false);
    setEditValue('');
  }, [value]);

  useEffect(() => {
    if (editing && inputRef.current) {
      inputRef.current.focus();
      inputRef.current.select();
    }
  }, [editing]);

  function snap(v) {
    return Math.round(v / step) * step;
  }

  function clamp(v) {
    return Math.min(max, Math.max(min, v));
  }

  function commit(v) {
    return clamp(snap(v));
  }

  function handleLabelMouseDown(e) {
    if (e.button !== 0) return;
    e.preventDefault();
    const startX = e.clientX;
    const startVal = value;
    document.body.style.userSelect = 'none';

    function onMouseMove(e) {
      onChange(commit(startVal + (e.clientX - startX) * step));
    }

    function onMouseUp() {
      document.body.style.userSelect = '';
      window.removeEventListener('mousemove', onMouseMove);
      window.removeEventListener('mouseup', onMouseUp);
    }

    window.addEventListener('mousemove', onMouseMove);
    window.addEventListener('mouseup', onMouseUp);
  }

  function commitEdit(raw) {
    const parsed = parseFloat(raw);
    if (!isNaN(parsed)) onChange(commit(parsed));
    setEditing(false);
  }

  return (
    <div style={{
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'space-between',
      padding: '6px 14px',
      borderBottom: '1px solid #232323',
    }}>
      <span
        onMouseDown={handleLabelMouseDown}
        style={{ color: '#898989', fontSize: 12, cursor: 'ew-resize', userSelect: 'none' }}
      >
        {label}
      </span>

      {editing ? (
        <input
          ref={inputRef}
          value={editValue}
          onChange={e => setEditValue(e.target.value)}
          onBlur={() => commitEdit(editValue)}
          onKeyDown={e => {
            if (e.key === 'Enter') commitEdit(editValue);
            if (e.key === 'Escape') setEditing(false);
          }}
          style={{
            background: 'transparent',
            border: 'none',
            borderBottom: '1px solid #3ecf8e',
            color: '#ededed',
            fontSize: 13,
            fontFamily: 'monospace',
            width: 52,
            textAlign: 'right',
            outline: 'none',
            padding: '0 2px',
          }}
        />
      ) : (
        <span
          onClick={() => { setEditing(true); setEditValue(String(value)); }}
          style={{
            color: '#ededed',
            fontSize: 13,
            fontFamily: 'monospace',
            minWidth: 32,
            textAlign: 'right',
            cursor: 'text',
          }}
        >
          {value}
        </span>
      )}
    </div>
  );
}
