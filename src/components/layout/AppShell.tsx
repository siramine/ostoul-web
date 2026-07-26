import type { ReactNode } from 'react';
import styles from './layout.module.css';

export interface AppShellProps {
  sidebar: ReactNode;
  topbar: ReactNode;
  children: ReactNode;
  overlays?: ReactNode;
}

export function AppShell({ sidebar, topbar, children, overlays }: AppShellProps) {
  return (
    <div className={styles.shell}>
      {sidebar}
      <div className={styles.mainColumn}>
        {topbar}
        <main id="om-main" className={styles.mainContent}>{children}</main>
      </div>
      {overlays ? <div className={styles.overlays}>{overlays}</div> : null}
    </div>
  );
}
