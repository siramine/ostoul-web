import styles from './OstoulMark.module.css';

export interface OstoulMarkProps {
  size?: number;
  className?: string;
}

export function OstoulMark({ size = 42, className }: OstoulMarkProps) {
  return (
    <img
      src="/ostoul-logo.png"
      alt=""
      width={size}
      height={size}
      className={[styles.mark, className].filter(Boolean).join(' ')}
      draggable={false}
      aria-hidden
    />
  );
}
