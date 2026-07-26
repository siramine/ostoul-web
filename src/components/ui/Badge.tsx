import type { CSSProperties, ReactNode } from 'react';
import styles from './ui.module.css';

export interface BadgeProps {
  children: ReactNode;
  color: string;
  background: string;
  dot?: boolean;
  className?: string;
}

export function Badge({
  children,
  color,
  background,
  dot = false,
  className,
}: BadgeProps) {
  return (
    <span
      className={[styles.badge, className].filter(Boolean).join(' ')}
      style={{ color, background }}
    >
      {dot ? (
        <span className={styles.badgeDot} style={{ background: color }} />
      ) : null}
      {children}
    </span>
  );
}

export interface StatusPillProps {
  label: string;
  color: string;
  background: string;
  dotColor?: string;
  className?: string;
}

export function StatusPill({
  label,
  color,
  background,
  dotColor,
  className,
}: StatusPillProps) {
  const dot = dotColor ?? color;
  return (
    <span
      className={[styles.statusPill, className].filter(Boolean).join(' ')}
      style={{ color, background }}
    >
      <span className={styles.badgeDot} style={{ background: dot }} />
      {label}
    </span>
  );
}

export function badgeStyle(
  color: string,
  background: string,
  _dot = true,
): CSSProperties {
  void _dot;
  return {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '5px',
    height: '21px',
    padding: '0 8px',
    borderRadius: '6px',
    fontSize: '11px',
    fontWeight: 600,
    color,
    background,
    whiteSpace: 'nowrap',
  };
}
