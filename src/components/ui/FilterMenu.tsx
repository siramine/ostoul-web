import { useEffect, useId, useRef, useState } from 'react';
import { Icon } from '../../lib/icons';
import { Button } from './Button';
import styles from './ui.module.css';

export interface FilterMenuOption {
  value: string;
  label: string;
}

export interface FilterMenuProps {
  label: string;
  value: string | null;
  options: FilterMenuOption[];
  onChange: (value: string | null) => void;
  allLabel?: string;
}

export function FilterMenu({
  label,
  value,
  options,
  onChange,
  allLabel = 'All',
}: FilterMenuProps) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const menuId = useId();
  const active = value != null && value !== '' && value !== 'all';
  const selectedLabel = active
    ? options.find((o) => o.value === value)?.label ?? value
    : null;

  useEffect(() => {
    if (!open) return;
    const onDoc = (e: MouseEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', onDoc);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDoc);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  return (
    <div className={styles.filterMenu} ref={rootRef}>
      <Button
        variant="secondary"
        className={active ? styles.filterMenuActive : undefined}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={menuId}
        onClick={() => setOpen((o) => !o)}
      >
        <Icon name="sliders-horizontal" size={13} style={{ marginRight: 6 }} />
        {selectedLabel ? `${label}: ${selectedLabel}` : label}
        <Icon
          name="chevron-down"
          size={12}
          style={{ marginLeft: 4, opacity: 0.6 }}
        />
      </Button>
      {open ? (
        <ul id={menuId} role="listbox" className={styles.filterMenuPanel}>
          <li role="option" aria-selected={!active}>
            <button
              type="button"
              className={styles.filterMenuItem}
              onClick={() => {
                onChange(null);
                setOpen(false);
              }}
            >
              {allLabel}
              {!active ? <Icon name="check" size={12} /> : null}
            </button>
          </li>
          {options.map((o) => {
            const selected = value === o.value;
            return (
              <li key={o.value} role="option" aria-selected={selected}>
                <button
                  type="button"
                  className={styles.filterMenuItem}
                  onClick={() => {
                    onChange(o.value);
                    setOpen(false);
                  }}
                >
                  {o.label}
                  {selected ? <Icon name="check" size={12} /> : null}
                </button>
              </li>
            );
          })}
        </ul>
      ) : null}
    </div>
  );
}
