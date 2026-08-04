import type { ReactNode } from 'react';
import type { IconName } from '../../lib/icons';
import { Icon } from '../../lib/icons';
import styles from './ui.module.css';

export interface EmptyStateProps {
  title: ReactNode;
  hint?: ReactNode;
  icon?: IconName;
  action?: ReactNode;
  className?: string;
}

export function EmptyState({ title, hint, icon, action, className }: EmptyStateProps) {
  return (
    <div className={[styles.empty, className].filter(Boolean).join(' ')}>
      {icon ? (
        <div className={styles.emptyIcon} aria-hidden>
          <Icon name={icon} size={22} />
        </div>
      ) : null}
      <p className={styles.emptyTitle}>{title}</p>
      {hint ? <p className={styles.emptyHint}>{hint}</p> : null}
      {action ? <div className={styles.emptyAction}>{action}</div> : null}
    </div>
  );
}
