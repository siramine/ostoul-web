import {
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
} from 'react';
import { createPortal } from 'react-dom';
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

interface MenuPos {
  top: number;
  left: number;
  minWidth: number;
  openUp: boolean;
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
  const [pos, setPos] = useState<MenuPos | null>(null);
  const rootRef = useRef<HTMLDivElement>(null);
  const panelRef = useRef<HTMLUListElement>(null);
  const menuId = useId();

  useLayoutEffect(() => {
    if (!open || !rootRef.current) {
      setPos(null);
      return;
    }
    const update = () => {
      const triggerEl = rootRef.current;
      if (!triggerEl) return;
      const rect = triggerEl.getBoundingClientRect();
      const panelH = panelRef.current?.offsetHeight ?? 200;
      const gap = 4;
      const spaceBelow = window.innerHeight - rect.bottom - gap;
      const spaceAbove = rect.top - gap;
      const openUp = spaceBelow < panelH && spaceAbove > spaceBelow;
      let left =
        align === 'right' ? rect.right - Math.max(180, rect.width) : rect.left;
      const width = Math.max(180, rect.width);
      left = Math.min(left, window.innerWidth - width - 8);
      left = Math.max(8, left);
      const top = openUp
        ? Math.max(8, rect.top - gap - panelH)
        : rect.bottom + gap;
      setPos({ top, left, minWidth: width, openUp });
    };
    update();
    // Re-measure after paint once panel exists
    const raf = requestAnimationFrame(update);
    window.addEventListener('scroll', update, true);
    window.addEventListener('resize', update);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('scroll', update, true);
      window.removeEventListener('resize', update);
    };
  }, [open, align, items.length]);

  useEffect(() => {
    if (!open) return;
    const onDoc = (e: MouseEvent) => {
      const t = e.target as Node;
      if (rootRef.current?.contains(t)) return;
      if (panelRef.current?.contains(t)) return;
      setOpen(false);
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

  const panelStyle: CSSProperties | undefined = pos
    ? {
        position: 'fixed',
        top: pos.top,
        left: pos.left,
        minWidth: pos.minWidth,
        right: 'auto',
        zIndex: 1000,
      }
    : { visibility: 'hidden' as const };

  const panel = open ? (
    <ul
      id={menuId}
      role="menu"
      ref={panelRef}
      className={[
        styles.filterMenuPanel,
        styles.filterMenuPanelFixed,
        align === 'right' ? styles.actionMenuRight : '',
      ]
        .filter(Boolean)
        .join(' ')}
      style={panelStyle}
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
  ) : null;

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
      {panel ? createPortal(panel, document.body) : null}
    </div>
  );
}
