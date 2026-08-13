import type { ReactNode } from 'react';
import styles from './layout.module.css';

export interface AppShellProps {
  sidebar: ReactNode;
  topbar: ReactNode;
  children: ReactNode;
  overlays?: ReactNode;
  banner?: ReactNode;
  navOpen?: boolean;
  onNavClose?: () => void;
}

export function AppShell({
  sidebar,
  topbar,
  children,
  overlays,
  banner,
  navOpen = false,
  onNavClose,
}: AppShellProps) {
  return (
    <div className={[styles.shell, navOpen ? styles.shellNavOpen : ''].filter(Boolean).join(' ')}>
      <div
        className={[styles.navBackdrop, navOpen ? styles.navBackdropVisible : ''].filter(Boolean).join(' ')}
        onClick={onNavClose}
        aria-hidden={!navOpen}
      />
      {sidebar}
      <div className={styles.mainColumn}>
        {topbar}
        {banner}
        <main id="om-main" className={styles.mainContent}>
          {children}
        </main>
      </div>
      {overlays ? <div className={styles.overlays}>{overlays}</div> : null}
    </div>
  );
}
