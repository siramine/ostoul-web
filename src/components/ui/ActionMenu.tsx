import { useEffect, useId, useRef, useState, type ReactNode } from 'react';
import type { IconName } from '../../lib/icons';
import { Icon } from '../../lib/icons';
import { Button } from './Button';
import { IconButton } from './IconButton';
import styles from './ui.module.css';

export interface ActionMenuItem {
  id: string;
  label: string;
  onSelect: () => void;
  icon?: IconName;
  checked?: boolean;
  danger?: boolean;
  disabled?: boolean;
}

export interface ActionMenuProps {
  label: string;
  items: ActionMenuItem[];
  icon?: IconName;
  /** button = secondary Button; icon = IconButton with ellipsis */
  trigger?: 'button' | 'icon';
  /** Smaller icon trigger for table rows / dense toolbars. */
  compact?: boolean;
  align?: 'left' | 'right';
  children?: ReactNode;
}

export function ActionMenu({
  label,
  items,
  icon = 'chevron-down',
  trigger = 'button',
  compact = false,
  align = 'left',
  children,
}: ActionMenuProps) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const menuId = useId();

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
      {trigger === 'icon' ? (
        compact ? (
          <button
            type="button"
            title={label}
            aria-label={label}
            aria-haspopup="menu"
            aria-expanded={open}
            aria-controls={menuId}
            className={[styles.rowActionBtn, styles.rowActionSm, styles.rowActionNeutral].join(
              ' ',
            )}
            onClick={() => setOpen((o) => !o)}
          >
            {children ?? <Icon name="ellipsis" size={14} />}
          </button>
        ) : (
          <IconButton
            label={label}
            aria-haspopup="menu"
            aria-expanded={open}
            aria-controls={menuId}
            onClick={() => setOpen((o) => !o)}
          >
            {children ?? <Icon name="ellipsis" size={16} />}
          </IconButton>
        )
      ) : (
        <Button
          variant="secondary"
          aria-haspopup="menu"
          aria-expanded={open}
          aria-controls={menuId}
          onClick={() => setOpen((o) => !o)}
        >
          {children ?? (
            <>
              <Icon name={icon} size={13} style={{ marginRight: 6 }} />
              {label}
              <Icon
                name="chevron-down"
                size={12}
                style={{ marginLeft: 4, opacity: 0.6 }}
              />
            </>
          )}
        </Button>
      )}
      {open ? (
        <ul
          id={menuId}
          role="menu"
          className={[
            styles.filterMenuPanel,
            align === 'right' ? styles.actionMenuRight : '',
          ]
            .filter(Boolean)
            .join(' ')}
        >
          {items.length === 0 ? (
            <li>
              <span className={styles.filterMenuItem} style={{ opacity: 0.6 }}>
                No actions
              </span>
            </li>
          ) : (
            items.map((item) => (
              <li key={item.id} role="none">
                <button
                  type="button"
                  role="menuitem"
                  disabled={item.disabled}
                  className={[
                    styles.filterMenuItem,
                    item.danger ? styles.actionMenuDanger : '',
                  ]
                    .filter(Boolean)
                    .join(' ')}
                  onClick={() => {
                    if (item.disabled) return;
                    item.onSelect();
                    setOpen(false);
                  }}
                >
                  <span className={styles.filterMenuItemLabel}>
                    {item.icon ? (
                      <Icon
                        name={item.icon}
                        size={14}
                        className={styles.filterMenuItemIcon}
                      />
                    ) : null}
                    {item.label}
                  </span>
                  {item.checked != null ? (
                    item.checked ? (
                      <Icon name="check" size={12} />
                    ) : (
                      <span style={{ width: 12 }} />
                    )
                  ) : null}
                </button>
              </li>
            ))
          )}
        </ul>
      ) : null}
    </div>
  );
}
