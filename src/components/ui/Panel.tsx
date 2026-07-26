import type { ReactNode } from 'react';
import styles from './ui.module.css';

export interface PanelProps {
  title?: ReactNode;
  action?: ReactNode;
  header?: ReactNode;
  children: ReactNode;
  className?: string;
  bodyClassName?: string;
  noBodyPadding?: boolean;
}

export function Panel({
  title,
  action,
  header,
  children,
  className,
  bodyClassName,
  noBodyPadding = false,
}: PanelProps) {
  const showHeader = header ?? title ?? action;

  return (
    <section className={[styles.panel, className].filter(Boolean).join(' ')}>
      {showHeader ? (
        <div className={styles.panelHeader}>
          {header ?? (
            <>
              {title ? (
                typeof title === 'string' ? (
                  <h2 className={styles.panelTitle}>{title}</h2>
                ) : (
                  title
                )
              ) : (
                <span />
              )}
              {action}
            </>
          )}
        </div>
      ) : null}
      <div
        className={[
          noBodyPadding ? undefined : styles.panelBody,
          bodyClassName,
        ]
          .filter(Boolean)
          .join(' ')}
      >
        {children}
      </div>
    </section>
  );
}
