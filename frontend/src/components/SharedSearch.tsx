import React, { useEffect, useMemo, useRef, useState } from 'react';

export type SharedSearchField =
  | { type: 'text'; name: string; label: string; placeholder?: string }
  | { type: 'number'; name: string; label: string; placeholder?: string }
  | { type: 'date'; name: string; label: string }
  | { type: 'checkbox'; name: string; label: string }
  | { type: 'select'; name: string; label: string; options: { value: string; label: string }[] };

export interface SharedSearchProps {
  fields: SharedSearchField[];
  initialValues?: Record<string, any>;
  debounceMs?: number;
  onChange: (values: Record<string, any>) => void;
  showLoading?: boolean;
  loading?: boolean;
  className?: string;
}

const SharedSearch: React.FC<SharedSearchProps> = ({
  fields,
  initialValues,
  debounceMs = 300,
  onChange,
  showLoading,
  loading,
  className,
}) => {
  const [values, setValues] = useState<Record<string, any>>(initialValues || {});
  const timerRef = useRef<number | null>(null);
  const startTimeRef = useRef<number | null>(null);
  const [lastLatency, setLastLatency] = useState<number | null>(null);

  // Debounced emit
  useEffect(() => {
    if (timerRef.current) {
      window.clearTimeout(timerRef.current);
    }
    timerRef.current = window.setTimeout(() => {
      onChange(values);
      startTimeRef.current = performance.now();
    }, debounceMs);
    return () => {
      if (timerRef.current) {
        window.clearTimeout(timerRef.current);
        timerRef.current = null;
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [JSON.stringify(values), debounceMs]);

  // Track latency indicator when loading toggles
  useEffect(() => {
    if (loading === false && startTimeRef.current) {
      setLastLatency(performance.now() - startTimeRef.current);
      startTimeRef.current = null;
    }
  }, [loading]);

  const onFieldChange = (name: string, value: any) => {
    setValues((prev) => ({ ...prev, [name]: value }));
  };

  const renderField = (f: SharedSearchField) => {
    const commonStyle: React.CSSProperties = { flex: 1, minWidth: 160 };
    const value = values[f.name] ?? (f.type === 'checkbox' ? false : '');
    switch (f.type) {
      case 'text':
        return (
          <input
            key={f.name}
            type="text"
            placeholder={f.placeholder || ''}
            value={value}
            onChange={(e) => onFieldChange(f.name, e.target.value)}
            style={commonStyle}
          />
        );
      case 'number':
        return (
          <input
            key={f.name}
            type="number"
            placeholder={f.placeholder || ''}
            value={value}
            onChange={(e) => onFieldChange(f.name, e.target.value ? Number(e.target.value) : '')}
            style={commonStyle}
          />
        );
      case 'date':
        return (
          <input
            key={f.name}
            type="date"
            value={value}
            onChange={(e) => onFieldChange(f.name, e.target.value)}
            style={commonStyle}
          />
        );
      case 'checkbox':
        return (
          <label key={f.name} style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <input
              type="checkbox"
              checked={!!value}
              onChange={(e) => onFieldChange(f.name, e.target.checked)}
            />
            {f.label}
          </label>
        );
      case 'select':
        return (
          <label key={f.name} style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <span>{f.label}</span>
            <select
              value={value || ''}
              onChange={(e) => onFieldChange(f.name, e.target.value)}
              style={{ minWidth: 160 }}
            >
              <option value="">همه</option>
              {f.options.map((opt) => (
                <option key={opt.value} value={opt.value}>{opt.label}</option>
              ))}
            </select>
          </label>
        );
      default:
        return null;
    }
  };

  const containerClass = useMemo(() => className || 'shared-search', [className]);

  return (
    <div className={containerClass}>
      <div style={{ display: 'flex', gap: 12, alignItems: 'center', flexWrap: 'wrap' }}>
        {fields.map((f) => (
          f.type === 'checkbox' ? (
            renderField(f)
          ) : (
            <div key={f.name} style={{ display: 'flex', alignItems: 'center', gap: 6, flex: 1 }}>
              {f.type !== 'text' && f.type !== 'number' && f.type !== 'date' ? null : (
                <span style={{ whiteSpace: 'nowrap' }}>{f.label}</span>
              )}
              {renderField(f)}
            </div>
          )
        ))}
        {showLoading && (
          <div style={{ minWidth: 120, textAlign: 'center' }}>
            {loading ? 'در حال جستجو…' : lastLatency != null ? `${Math.round(lastLatency)}ms` : ''}
          </div>
        )}
      </div>
    </div>
  );
};

export default SharedSearch;

