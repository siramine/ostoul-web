import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { isNavGroupExpanded, NAV_GROUP_PREFS_KEY, NAV_GROUPS, parseNavGroupPrefs, toggleNavGroupPref, VERTICAL_NAV_GROUPS } from '../../data/nav';
import type { AppView } from '../../data/types';
import { hasNavEntitlement } from '../../lib/billing/navEntitlements';
import type { OrgChromeMode } from '../../lib/driverScope';
import { Icon } from '../../lib/icons';
import { canAccessNavGroup, canAccessNavItem, canAdmin } from '../../lib/rbac';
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
  groupBadges?: Partial<Record<string, { label: string; tone?: 'critical' | 'warn' }>>;
  orgChrome?: OrgChromeMode;
}

function navBadgeClass(tone?: 'critical' | 'warn'): string {
  if (tone === 'critical') return styles.navBadgeCritical;
  if (tone === 'warn') return styles.navBadgeWarn;
  return '';
}

function readGroupPrefs(): Record<string, boolean> {
  try {
    return parseNavGroupPrefs(localStorage.getItem(NAV_GROUP_PREFS_KEY));
  } catch {
    return {};
  }
}

export function Sidebar({
  activeView,
  onNavigate,
  onOrgClick,
  onSettingsClick,
  onCloseNav,
  orgName = 'Atlas Transport',
  orgMeta,
  orgInitials = 'AT',
  userName = 'Amine Kaabouch',
  userRole = 'Dispatcher',
  userRoles,
  entitlements,
  userInitials = 'IR',
  badges,
  groupBadges,
  orgChrome = 'switcher',
}: SidebarProps) {
  const { t } = useTranslation();
  const roles = userRoles?.length ? userRoles : userRole ? [userRole] : [];
  const showVerticalHint = canAdmin(roles);
  const [groupPrefs, setGroupPrefs] = useState<Record<string, boolean>>(readGroupPrefs);
  const go = (view: string) => {
    onNavigate(view);
    onCloseNav?.();
  };
  const toggleGroup = (group: string) => {
    setGroupPrefs((prev) => {
      const next = toggleNavGroupPref(group, prev);
      try {
        localStorage.setItem(NAV_GROUP_PREFS_KEY, JSON.stringify(next));
      } catch {
        /* ignore quota / private mode */
      }
      return next;
    });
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
        {orgChrome !== 'hidden' ? (
          orgChrome === 'switcher' ? (
            <button type="button" className={styles.orgBtn} onClick={onOrgClick}>
              <div className={styles.orgAvatar}>{orgInitials}</div>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div className={styles.orgName}>{orgName}</div>
                {orgMeta ? <div className={styles.orgMeta}>{orgMeta}</div> : null}
              </div>
              <Icon name="chevron-down" size={15} style={{ color: 'var(--muted)', flex: 'none' }} />
            </button>
          ) : (
            <div className={styles.orgStatic}>
              <div className={styles.orgAvatar}>{orgInitials}</div>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div className={styles.orgName}>{orgName}</div>
                {orgMeta ? <div className={styles.orgMeta}>{orgMeta}</div> : null}
              </div>
            </div>
          )
        ) : null}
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
          const expanded = isNavGroupExpanded(group.group, groupPrefs);
          const sectionLabel = t(`nav.section.${groupKey}`, { defaultValue: group.group });
          const showHint =
            showVerticalHint && !expanded && VERTICAL_NAV_GROUPS.has(group.group);
          return (
            <div key={group.group} className={styles.navGroup}>
              <button
                type="button"
                className={styles.navGroupToggle}
                aria-expanded={expanded}
                onClick={() => toggleGroup(group.group)}
              >
                <span className={styles.navGroupToggleStart}>
                  <span className={styles.navGroupLabel}>{sectionLabel}</span>
                  {groupBadges?.[group.group]?.label ? (
                    <span className={navBadgeClass(groupBadges[group.group]?.tone)}>
                      {groupBadges[group.group]?.label}
                    </span>
                  ) : null}
                </span>
                <Icon
                  name={expanded ? 'chevron-down' : 'chevron-right'}
                  size={13}
                  className={styles.navGroupChevron}
                  aria-hidden
                />
              </button>
              {showHint ? (
                <p className={styles.navVerticalHint}>{t('nav.verticalHint')}</p>
              ) : null}
              {expanded
                ? items.map((item) => {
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
                  })
                : null}
            </div>
          );
        })}
      </nav>
      <div className={styles.sidebarFooter}>
        <button type="button" className={styles.userBtn} onClick={onSettingsClick}>
          <div className={styles.userAvatar}>{userInitials}</div>
          <div className={styles.userMeta}>
            <div className={styles.userName}>{userName}</div>
            <div className={styles.userRole}>{userRole}</div>
          </div>
          <Icon name="settings" size={16} style={{ color: 'var(--muted)', flex: 'none' }} />
        </button>
      </div>
    </aside>
  );
}
