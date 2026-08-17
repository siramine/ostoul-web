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
  showDensity?: boolean;
  showCommandHint?: boolean;
}

const DENSITY_LABEL_EN: Record<Density, string> = {
  calm: 'Calm',
  operational: 'Operational',
};

const DENSITY_HINT_STORAGE_KEY = 'ostoul_density_hint_seen';

export function readDensityHintSeen(storage: Storage | undefined = getStorage()): boolean {
  if (!storage) return true;
  try {
    return storage.getItem(DENSITY_HINT_STORAGE_KEY) === '1';
  } catch {
    return true;
  }
}

export function markDensityHintSeen(storage: Storage | undefined = getStorage()): void {
  if (!storage) return;
  try {
    storage.setItem(DENSITY_HINT_STORAGE_KEY, '1');
  } catch {
    /* ignore quota / private mode */
  }
}

function getStorage(): Storage | undefined {
  if (typeof window === 'undefined') return undefined;
  try {
    return window.localStorage;
  } catch {
    return undefined;
  }
}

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
  showDensity = true,
  showCommandHint = true,
}: TopbarProps) {
  const { t } = useTranslation();
  const shortcutLabel = useMemo(() => (isApplePlatform() ? '⌘K' : 'Ctrl+K'), []);
  const placeholder =
    searchPlaceholder ??
    t('topbar.searchPlaceholder', { defaultValue: 'Search fleet, drivers, devices…' });
  const [accountOpen, setAccountOpen] = useState(false);
  const [densityHintOpen, setDensityHintOpen] = useState(false);
  const accountRef = useRef<HTMLDivElement>(null);
  const densityRef = useRef<HTMLDivElement>(null);
  const accountMenuId = useId();
  const densityHintId = useId();
  const hasAccountMenu = (accountMenuItems?.length ?? 0) > 0;
  const densityModeLabel = t(`topbar.density.${density}`, {
    defaultValue: DENSITY_LABEL_EN[density],
  });
  const densityTitle = t('topbar.densityTooltip', {
    mode: densityModeLabel,
    defaultValue:
      'Row density — Operational (compact) or Calm (spacious). Currently {{mode}}. Not connection status.',
  });

  useEffect(() => {
    if (!showDensity) return;
    if (!readDensityHintSeen()) setDensityHintOpen(true);
  }, [showDensity]);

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

  useEffect(() => {
    if (!densityHintOpen) return;
    const onDoc = (e: MouseEvent) => {
      if (!densityRef.current?.contains(e.target as Node)) {
        markDensityHintSeen();
        setDensityHintOpen(false);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        markDensityHintSeen();
        setDensityHintOpen(false);
      }
    };
    document.addEventListener('mousedown', onDoc);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDoc);
      document.removeEventListener('keydown', onKey);
    };
  }, [densityHintOpen]);

  const dismissDensityHint = () => {
    markDensityHintSeen();
    setDensityHintOpen(false);
  };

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
        {showCommandHint ? <Kbd>{shortcutLabel}</Kbd> : null}
      </button>
      <div className={styles.topbarSpacer} />
      {showDensity ? (
        <div className={styles.densityWrap} ref={densityRef}>
          <button
            type="button"
            className={styles.densityBtn}
            onClick={() => {
              dismissDensityHint();
              onToggleDensity();
            }}
            title={densityTitle}
            aria-label={densityTitle}
            aria-describedby={densityHintOpen ? densityHintId : undefined}
          >
            <Icon name="sliders-horizontal" size={15} />
            <span className={styles.hideMd}>{densityModeLabel}</span>
          </button>
          {densityHintOpen ? (
            <div
              id={densityHintId}
              className={styles.densityHint}
              role="status"
              onClick={dismissDensityHint}
            >
              {t('topbar.densityFirstUse', {
                defaultValue:
                  'Operational vs Calm changes row spacing — not connection health.',
              })}
            </div>
          ) : null}
        </div>
      ) : null}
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
