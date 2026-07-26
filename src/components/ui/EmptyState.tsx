import type { ReactNode } from 'react';
import styles from './ui.module.css';

export interface EmptyStateProps {
  title: ReactNode;
  hint?: ReactNode;
  className?: string;
}

export function EmptyState({ title, hint, className }: EmptyStateProps) {
  return (
    <div className={[styles.empty, className].filter(Boolean).join(' ')}>
      <p className={styles.emptyTitle}>{title}</p>
      {hint ? <p className={styles.emptyHint}>{hint}</p> : null}
    </div>
  );
}
