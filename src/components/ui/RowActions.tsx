import type { MouseEvent } from 'react';
import { useTranslation } from 'react-i18next';
import type { IconName } from '../../lib/icons';
import { Icon } from '../../lib/icons';
import { ActionMenu, type ActionMenuItem } from './ActionMenu';
import styles from './ui.module.css';

export type RowActionTone = 'neutral' | 'accent' | 'success' | 'warning' | 'danger';

export interface RowAction {
  id: string;
  label: string;
  icon: IconName;
  onClick: () => void;
  tone?: RowActionTone;
  disabled?: boolean;
  /** Prefer keeping this visible when collapsing into a menu (header bars). */
  primary?: boolean;
}

export interface RowActionsProps {
  actions: RowAction[];
  /** Max inline icon buttons before collapsing to a menu. Default 3. */
  maxInline?: number;
  /** Accessible name for the overflow menu trigger. */
  menuLabel?: string;
  className?: string;
  /** Compact icon buttons (default) vs slightly larger toolbar buttons. */
  size?: 'sm' | 'md';
}

const TONE_CLASS: Record<RowActionTone, string> = {
  neutral: styles.rowActionNeutral,
  accent: styles.rowActionAccent,
  success: styles.rowActionSuccess,
  warning: styles.rowActionWarning,
  danger: styles.rowActionDanger,
};

function stopRowClick(e: MouseEvent) {
  e.stopPropagation();
}

export function RowActions({
  actions,
  maxInline = 3,
  menuLabel,
  className,
  size = 'sm',
}: RowActionsProps) {
  const { t } = useTranslation();
  const visible = actions.filter(Boolean);
  if (visible.length === 0) return null;

  const label = menuLabel ?? t('common.actions', { defaultValue: 'Actions' });
  const useMenu = visible.length > maxInline;
  const sizeClass = size === 'sm' ? styles.rowActionSm : styles.rowActionMd;

  if (useMenu) {
    const items: ActionMenuItem[] = visible.map((a) => ({
      id: a.id,
      label: a.label,
      icon: a.icon,
      danger: a.tone === 'danger',
      disabled: a.disabled,
      onSelect: a.onClick,
    }));
    return (
      <div
        className={[styles.rowActions, className].filter(Boolean).join(' ')}
        onClick={stopRowClick}
        onKeyDown={(e) => e.stopPropagation()}
      >
        <ActionMenu label={label} trigger="icon" align="right" compact items={items} />
      </div>
    );
  }

  return (
    <div
      className={[styles.rowActions, className].filter(Boolean).join(' ')}
      onClick={stopRowClick}
      onKeyDown={(e) => e.stopPropagation()}
    >
      {visible.map((a) => {
        const tone = a.tone ?? 'neutral';
        return (
          <button
            key={a.id}
            type="button"
            title={a.label}
            aria-label={a.label}
            disabled={a.disabled}
            className={[styles.rowActionBtn, sizeClass, TONE_CLASS[tone]]
              .filter(Boolean)
              .join(' ')}
            onClick={(e) => {
              stopRowClick(e);
              if (a.disabled) return;
              a.onClick();
            }}
          >
            <Icon name={a.icon} size={size === 'sm' ? 14 : 15} />
          </button>
        );
      })}
    </div>
  );
}
