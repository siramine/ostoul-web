import { useEffect, useRef } from 'react';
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

  useEffect(() => {
    if (open) {
      const t = window.setTimeout(() => inputRef.current?.focus(), 20);
      return () => clearTimeout(t);
    }
  }, [open]);

  if (!open) return null;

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
          />
          <Kbd>{t('cmdk.esc', { defaultValue: 'Esc' })}</Kbd>
        </div>
        <div className={styles.paletteResults}>
          {empty || results.length === 0 ? (
            <div className={styles.paletteEmpty}>
              {t('cmdk.empty', { defaultValue: 'No matches for “{{query}}”', query })}
            </div>
          ) : (
            results.map((r) => (
              <button
                key={`${r.section}-${r.label}`}
                type="button"
                className={styles.paletteItem}
                onClick={r.onSelect}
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
