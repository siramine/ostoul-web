import { useEffect, useId, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { IconName } from '../../lib/icons';
import { Icon } from '../../lib/icons';
import { Kbd } from '../ui/Kbd';
import styles from './overlays.module.css';

export interface CommandResult {
  label: string;
  section: string;
  icon: IconName;
  onSelect: () => void;
}

export interface CommandPaletteProps {
  open: boolean;
  query: string;
  onQueryChange: (q: string) => void;
  results: CommandResult[];
  onClose: () => void;
  empty?: boolean;
}

export function CommandPalette({
  open,
  query,
  onQueryChange,
  results,
  onClose,
  empty,
}: CommandPaletteProps) {
  const { t } = useTranslation();
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const itemRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const listboxId = useId();
  const [activeIndex, setActiveIndex] = useState(0);
  const showEmpty = empty || results.length === 0;

  useEffect(() => {
    if (!open) return;
    setActiveIndex(0);
    const focusTimer = window.setTimeout(() => inputRef.current?.focus(), 20);
    return () => clearTimeout(focusTimer);
  }, [open]);

  useEffect(() => {
    setActiveIndex(0);
  }, [query, results]);

  useEffect(() => {
    if (!open || showEmpty) return;
    const clamped = Math.min(activeIndex, Math.max(0, results.length - 1));
    if (clamped !== activeIndex) {
      setActiveIndex(clamped);
      return;
    }
    itemRefs.current[clamped]?.scrollIntoView({ block: 'nearest' });
  }, [activeIndex, open, results.length, showEmpty]);

  if (!open) return null;

  const activeId =
    !showEmpty && results[activeIndex]
      ? `${listboxId}-opt-${activeIndex}`
      : undefined;

  const moveActive = (delta: number) => {
    if (showEmpty || results.length === 0) return;
    setActiveIndex((i) => {
      const next = (i + delta + results.length) % results.length;
      return next;
    });
  };

  const selectActive = () => {
    if (showEmpty) return;
    results[activeIndex]?.onSelect();
  };

  return (
    <div className={styles.backdrop} onClick={onClose} role="presentation">
      <div
        className={styles.palette}
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal
        aria-label={t('cmdk.label', { defaultValue: 'Command palette' })}
      >
        <div className={styles.paletteInputRow}>
          <Icon name="search" size={18} style={{ color: 'var(--muted)', flex: 'none' }} />
          <input
            ref={inputRef}
            className={styles.paletteInput}
            value={query}
            onChange={(e) => onQueryChange(e.target.value)}
            placeholder={t('cmdk.placeholder', {
              defaultValue: 'Search screens, vehicles, actions…',
            })}
            role="combobox"
            aria-expanded
            aria-controls={listboxId}
            aria-activedescendant={activeId}
            aria-autocomplete="list"
            onKeyDown={(e) => {
              if (e.key === 'ArrowDown') {
                e.preventDefault();
                moveActive(1);
              } else if (e.key === 'ArrowUp') {
                e.preventDefault();
                moveActive(-1);
              } else if (e.key === 'Enter') {
                e.preventDefault();
                selectActive();
              } else if (e.key === 'Home' && results.length > 0) {
                e.preventDefault();
                setActiveIndex(0);
              } else if (e.key === 'End' && results.length > 0) {
                e.preventDefault();
                setActiveIndex(results.length - 1);
              }
            }}
          />
          <Kbd>{t('cmdk.esc', { defaultValue: 'Esc' })}</Kbd>
        </div>
        <div
          id={listboxId}
          ref={listRef}
          className={styles.paletteResults}
          role="listbox"
          aria-label={t('cmdk.results', { defaultValue: 'Results' })}
        >
          {showEmpty ? (
            <div className={styles.paletteEmpty}>
              {t('cmdk.empty', { defaultValue: 'No matches for “{{query}}”', query })}
            </div>
          ) : (
            results.map((r, i) => (
              <button
                key={`${r.section}-${r.label}`}
                id={`${listboxId}-opt-${i}`}
                ref={(el) => {
                  itemRefs.current[i] = el;
                }}
                type="button"
                role="option"
                aria-selected={i === activeIndex}
                className={[
                  styles.paletteItem,
                  i === activeIndex ? styles.paletteItemActive : '',
                ]
                  .filter(Boolean)
                  .join(' ')}
                onClick={r.onSelect}
                onMouseEnter={() => setActiveIndex(i)}
              >
                <Icon name={r.icon} size={17} style={{ color: 'var(--text-2)' }} />
                <span className={styles.paletteItemLabel}>{r.label}</span>
                <span className={styles.paletteSection}>{r.section}</span>
              </button>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
