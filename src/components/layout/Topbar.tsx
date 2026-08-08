import { useEffect, useId, useMemo, useRef, useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import type { Density, ThemeMode } from '../../data/types';
import { Icon } from '../../lib/icons';
import { IconButton } from '../ui/IconButton';
import { Kbd } from '../ui/Kbd';
import styles from './layout.module.css';

export interface BreadcrumbItem {
  label: string;
  onClick?: () => void;
  active?: boolean;
}

export interface AccountMenuItem {
  id: string;
  label: string;
  onSelect: () => void;
  danger?: boolean;
}

export interface TopbarProps {
  breadcrumbs: BreadcrumbItem[];
  density: Density;
  theme: ThemeMode;
  onOpenCommandPalette: () => void;
  onToggleDensity: () => void;
  onToggleTheme: () => void;
  onNotifications?: () => void;
  onHelp?: () => void;
  /** @deprecated Prefer accountMenuItems for a proper account menu. */
  onAvatarClick?: () => void;
  accountMenuItems?: AccountMenuItem[];
  onNavToggle?: () => void;
  notificationCount?: number;
  notificationPanel?: ReactNode;
  avatarInitials?: string;
  connected?: boolean;
  searchPlaceholder?: string;
}

const DENSITY_LABEL_EN: Record<Density, string> = {
  calm: 'Calm',
  operational: 'Operational',
};

function isApplePlatform(): boolean {
  if (typeof navigator === 'undefined') return false;
  const uaData = (navigator as Navigator & { userAgentData?: { platform?: string } }).userAgentData;
  const platform = uaData?.platform || navigator.platform || '';
  return /Mac|iPhone|iPad|iPod/i.test(platform);
}

export function Topbar({
  breadcrumbs,
  density,
  theme,
  onOpenCommandPalette,
  onToggleDensity,
  onToggleTheme,
  onNotifications,
  onHelp,
  onAvatarClick,
  accountMenuItems,
  onNavToggle,
  notificationCount = 0,
  notificationPanel,
  avatarInitials = 'IR',
  connected = true,
  searchPlaceholder,
}: TopbarProps) {
  const { t } = useTranslation();
  const shortcutLabel = useMemo(() => (isApplePlatform() ? '⌘K' : 'Ctrl+K'), []);
  const placeholder =
    searchPlaceholder ??
    t('topbar.searchPlaceholder', { defaultValue: 'Search fleet, drivers, devices…' });
  const [accountOpen, setAccountOpen] = useState(false);
  const accountRef = useRef<HTMLDivElement>(null);
  const accountMenuId = useId();
  const hasAccountMenu = (accountMenuItems?.length ?? 0) > 0;

  useEffect(() => {
    if (!accountOpen) return;
    const onDoc = (e: MouseEvent) => {
      if (!accountRef.current?.contains(e.target as Node)) setAccountOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setAccountOpen(false);
    };
    document.addEventListener('mousedown', onDoc);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDoc);
      document.removeEventListener('keydown', onKey);
    };
  }, [accountOpen]);

  return (
    <header className={styles.topbar}>
      {onNavToggle ? (
        <button
          type="button"
          className={styles.navMenuBtn}
          onClick={onNavToggle}
          aria-label={t('topbar.openNav', { defaultValue: 'Open navigation' })}
        >
          <Icon name="panel-left" size={17} />
        </button>
      ) : null}
      <div className={styles.crumbs}>
        {breadcrumbs.map((cr, i) => (
          <span key={`${cr.label}-${i}`} style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
            {i > 0 ? (
              <span className={styles.crumbSep}>
                <Icon name="chevron-right" size={14} />
              </span>
            ) : null}
            {cr.active || !cr.onClick ? (
              <span className={[styles.crumbBtn, styles.crumbActive].join(' ')}>{cr.label}</span>
            ) : (
              <button type="button" className={styles.crumbBtn} onClick={cr.onClick}>
                {cr.label}
              </button>
            )}
          </span>
        ))}
      </div>
      <button type="button" className={styles.cmdkTrigger} onClick={onOpenCommandPalette}>
        <Icon name="search" size={15} />
        <span className={styles.cmdkPlaceholder}>{placeholder}</span>
        <Kbd>{shortcutLabel}</Kbd>
      </button>
      <div className={styles.topbarSpacer} />
      <button
        type="button"
        className={styles.densityBtn}
        onClick={onToggleDensity}
        title={t('topbar.toggleDensity', { defaultValue: 'Toggle density' })}
        aria-label={t('topbar.toggleDensity', { defaultValue: 'Toggle density' })}
      >
        <Icon name="sliders-horizontal" size={15} />
        <span className={styles.hideMd}>
          {t(`topbar.density.${density}`, { defaultValue: DENSITY_LABEL_EN[density] })}
        </span>
      </button>
      <IconButton
        label={
          theme === 'dark'
            ? t('topbar.switchToLight', { defaultValue: 'Switch to light theme' })
            : t('topbar.switchToDark', { defaultValue: 'Switch to dark theme' })
        }
        onClick={onToggleTheme}
      >
        <Icon name={theme === 'dark' ? 'sun' : 'moon'} size={17} />
      </IconButton>
      {connected ? (
        <div className={styles.connectedPill}>
          <span className={styles.statusDotWrap}>
            <span className={styles.statusDot} />
            <span className={styles.statusPing} />
          </span>
          <span className={[styles.connectedLabel, styles.hideMd].join(' ')}>
            {t('topbar.connected', { defaultValue: 'Connected' })}
          </span>
        </div>
      ) : null}
      <div className={styles.notifAnchor}>
        <IconButton
          label={t('topbar.notifications', { defaultValue: 'Notifications' })}
          className={styles.notifBtn}
          onClick={onNotifications}
        >
          <Icon name="bell" size={17} />
          {notificationCount > 0 ? (
            <span className={styles.notifBadge}>{notificationCount}</span>
          ) : null}
        </IconButton>
        {notificationPanel}
      </div>
      <IconButton label={t('topbar.help', { defaultValue: 'Help' })} onClick={onHelp}>
        <Icon name="circle-help" size={17} />
      </IconButton>
      {hasAccountMenu ? (
        <div className={styles.accountMenu} ref={accountRef}>
          <button
            type="button"
            className={styles.avatarBtn}
            onClick={() => setAccountOpen((o) => !o)}
            title={t('topbar.account', { defaultValue: 'Account' })}
            aria-label={t('topbar.account', { defaultValue: 'Account' })}
            aria-haspopup="menu"
            aria-expanded={accountOpen}
            aria-controls={accountMenuId}
          >
            {avatarInitials}
          </button>
          {accountOpen ? (
            <ul id={accountMenuId} role="menu" className={styles.accountMenuPanel}>
              {accountMenuItems!.map((item) => (
                <li key={item.id} role="none">
                  <button
                    type="button"
                    role="menuitem"
                    className={[
                      styles.accountMenuItem,
                      item.danger ? styles.accountMenuItemDanger : '',
                    ]
                      .filter(Boolean)
                      .join(' ')}
                    onClick={() => {
                      item.onSelect();
                      setAccountOpen(false);
                    }}
                  >
                    {item.label}
                  </button>
                </li>
              ))}
            </ul>
          ) : null}
        </div>
      ) : (
        <button
          type="button"
          className={styles.avatarBtn}
          onClick={onAvatarClick}
          title={t('topbar.account', { defaultValue: 'Account' })}
          aria-label={t('topbar.account', { defaultValue: 'Account' })}
        >
          {avatarInitials}
        </button>
      )}
    </header>
  );
}
