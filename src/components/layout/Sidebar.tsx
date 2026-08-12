import { useTranslation } from 'react-i18next';
import { NAV_GROUPS } from '../../data/nav';
import type { AppView } from '../../data/types';
import { hasNavEntitlement } from '../../lib/billing/navEntitlements';
import { Icon } from '../../lib/icons';
import { canAccessNavGroup, canAccessNavItem } from '../../lib/rbac';
import styles from './layout.module.css';

export interface SidebarProps {
  activeView: AppView | string;
  onNavigate: (view: string) => void;
  onOrgClick?: () => void;
  onSettingsClick?: () => void;
  onCloseNav?: () => void;
  orgName?: string;
  orgMeta?: string;
  orgInitials?: string;
  userName?: string;
  userRole?: string;
  userRoles?: string[];
  entitlements?: string[];
  userInitials?: string;
  badges?: Partial<Record<string, { label: string; tone?: 'critical' | 'warn' }>>;
}

function navBadgeClass(tone?: 'critical' | 'warn'): string {
  if (tone === 'critical') return styles.navBadgeCritical;
  if (tone === 'warn') return styles.navBadgeWarn;
  return '';
}

export function Sidebar({
  activeView,
  onNavigate,
  onOrgClick,
  onSettingsClick,
  onCloseNav,
  orgName = 'Atlas Transport',
  orgMeta = 'Casablanca HQ · Enterprise',
  orgInitials = 'AT',
  userName = 'Amine Kaabouch',
  userRole = 'Dispatcher',
  userRoles,
  entitlements,
  userInitials = 'IR',
  badges,
}: SidebarProps) {
  const { t } = useTranslation();
  const roles = userRoles?.length ? userRoles : userRole ? [userRole] : [];
  const go = (view: string) => {
    onNavigate(view);
    onCloseNav?.();
  };
  return (
    <aside className={styles.sidebar}>
      <div className={styles.sidebarBrand}>
        <div className={styles.brandRow}>
          <div className={styles.brandMark} aria-hidden>
            <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="var(--brand-on-accent)" strokeWidth="1.9">
              <circle cx="12" cy="12" r="7" />
              <circle cx="12" cy="12" r="2.4" fill="var(--brand-on-accent)" stroke="none" />
              <path d="M12 5V2.4" />
            </svg>
          </div>
          <div>
            <div className={styles.brandTitle}>Ostoul</div>
            <div className={styles.brandSub}>{t('nav.brandSub', { defaultValue: 'Fleet Control' })}</div>
          </div>
        </div>
        <button type="button" className={styles.orgBtn} onClick={onOrgClick}>
          <div className={styles.orgAvatar}>{orgInitials}</div>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div className={styles.orgName}>{orgName}</div>
            <div className={styles.orgMeta}>{orgMeta}</div>
          </div>
          <Icon name="chevron-down" size={15} style={{ color: 'var(--muted)', flex: 'none' }} />
        </button>
      </div>
      <nav className={styles.sidebarNav} aria-label={t('nav.mainAria')}>
        {NAV_GROUPS.filter((group) => canAccessNavGroup(roles, group.group)).map((group) => {
          const items = group.items.filter(
            (item) =>
              canAccessNavItem(roles, group.group, item.id) &&
              hasNavEntitlement(entitlements, item.id),
          );
          if (items.length === 0) return null;
          const groupKey = group.group.toLowerCase().replace(/[^a-z0-9]+/g, '');
          return (
            <div key={group.group} className={styles.navGroup}>
              <div className={styles.navGroupLabel}>
                {t(`nav.section.${groupKey}`, { defaultValue: group.group })}
              </div>
              {items.map((item) => {
                const active = item.id === activeView;
                const live = badges?.[item.id];
                const badgeLabel = live?.label ?? item.badge;
                const badgeTone = live?.tone ?? item.badgeTone;
                return (
                  <button
                    key={item.id}
                    type="button"
                    className={[styles.navItem, active ? styles.navItemActive : undefined]
                      .filter(Boolean)
                      .join(' ')}
                    onClick={() => go(item.id)}
                  >
                    {active ? <span className={styles.navItemActiveBar} aria-hidden /> : null}
                    <Icon name={item.icon} size={17} />
                    <span className={styles.navItemLabel}>
                      {t(`nav.${item.id}`, { defaultValue: item.label })}
                    </span>
                    {badgeLabel ? (
                      <span className={navBadgeClass(badgeTone)}>{badgeLabel}</span>
                    ) : null}
                  </button>
                );
              })}
            </div>
          );
        })}
      </nav>
      <div className={styles.sidebarFooter}>
        <button type="button" className={styles.userBtn} onClick={onSettingsClick}>
          <div className={styles.userAvatar}>{userInitials}</div>
          <div style={{ flex: 1, minWidth: 0, textAlign: 'left' }}>
            <div className={styles.userName}>{userName}</div>
            <div className={styles.userRole}>{userRole}</div>
          </div>
          <Icon name="settings" size={16} style={{ color: 'var(--muted)', flex: 'none' }} />
        </button>
      </div>
    </aside>
  );
}
