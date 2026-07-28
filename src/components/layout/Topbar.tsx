import type { ReactNode } from 'react';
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

export interface TopbarProps {
  breadcrumbs: BreadcrumbItem[];
  density: Density;
  theme: ThemeMode;
  onOpenCommandPalette: () => void;
  onToggleDensity: () => void;
  onToggleTheme: () => void;
  onNotifications?: () => void;
  onHelp?: () => void;
  onAvatarClick?: () => void;
  notificationCount?: number;
  notificationPanel?: ReactNode;
  avatarInitials?: string;
  connected?: boolean;
  searchPlaceholder?: string;
}

const DENSITY_LABEL: Record<Density, string> = {
  calm: 'Calm',
  operational: 'Operational',
};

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
  notificationCount = 0,
  notificationPanel,
  avatarInitials = 'IR',
  connected = true,
  searchPlaceholder = 'Search fleet, drivers, devices…',
}: TopbarProps) {
  return (
    <header className={styles.topbar}>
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
        <span className={styles.cmdkPlaceholder}>{searchPlaceholder}</span>
        <Kbd>⌘K</Kbd>
      </button>
      <div className={styles.topbarSpacer} />
      <button
        type="button"
        className={styles.densityBtn}
        onClick={onToggleDensity}
        title="Toggle density"
      >
        <Icon name="sliders-horizontal" size={15} />
        <span className={styles.hideMd}>{DENSITY_LABEL[density]}</span>
      </button>
      <IconButton
        label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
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
          <span className={[styles.connectedLabel, styles.hideMd].join(' ')}>Connected</span>
        </div>
      ) : null}
      <div className={styles.notifAnchor}>
        <IconButton label="Notifications" className={styles.notifBtn} onClick={onNotifications}>
          <Icon name="bell" size={17} />
          {notificationCount > 0 ? (
            <span className={styles.notifBadge}>{notificationCount}</span>
          ) : null}
        </IconButton>
        {notificationPanel}
      </div>
      <IconButton label="Help" onClick={onHelp}>
        <Icon name="circle-help" size={17} />
      </IconButton>
      <button type="button" className={styles.avatarBtn} onClick={onAvatarClick} title="Account">
        {avatarInitials}
      </button>
    </header>
  );
}
