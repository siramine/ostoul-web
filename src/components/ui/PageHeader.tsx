import type { ReactNode } from 'react';
import styles from '../../views/views.module.css';

export interface PageHeaderProps {
  title: ReactNode;
  subtitle?: ReactNode;
  actions?: ReactNode;
  className?: string;
}

export function PageHeader({ title, subtitle, actions, className }: PageHeaderProps) {
  return (
    <div className={[styles.listPageHeader, className].filter(Boolean).join(' ')}>
      <div className={styles.listHeaderRow}>
        <div className={styles.listHeaderText}>
          <h1 className={styles.pageTitleSm}>{title}</h1>
          {subtitle ? <p className={styles.subtitleSm}>{subtitle}</p> : null}
        </div>
        {actions ? <div className={styles.pageActions}>{actions}</div> : null}
      </div>
    </div>
  );
}
