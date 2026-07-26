import styles from './ui.module.css';

export interface ProgressBarProps {
  pct: number;
  label?: string;
  color?: string;
  className?: string;
}

export function ProgressBar({
  pct,
  label,
  color = 'var(--green)',
  className,
}: ProgressBarProps) {
  const width = Math.max(2, Math.min(100, pct));
  const text = label ?? `${pct}%`;

  return (
    <div className={[styles.progressRow, className].filter(Boolean).join(' ')}>
      <div className={styles.progressTrack}>
        <div
          className={styles.progressFill}
          style={{ width: `${width}%`, background: color }}
        />
      </div>
      <span className={styles.progressLabel}>{text}</span>
    </div>
  );
}
