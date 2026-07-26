import type { Toast, ToastTone } from '../../data/types';
import { Icon, type IconName } from '../../lib/icons';
import styles from './overlays.module.css';

const TOAST_ICON: Record<ToastTone, IconName> = {
  success: 'check',
  danger: 'triangle-alert',
  warning: 'triangle-alert',
  info: 'info',
};

const TOAST_CLASS: Record<ToastTone, string> = {
  success: styles.toastSuccess,
  danger: styles.toastDanger,
  warning: styles.toastWarning,
  info: styles.toastInfo,
};

export interface ToastStackProps {
  toasts: Toast[];
}

export function ToastStack({ toasts }: ToastStackProps) {
  if (toasts.length === 0) return null;

  return (
    <div className={styles.toastStack} aria-live="polite">
      {toasts.map((t, i) => (
        <div
          key={t.id ?? i}
          className={[styles.toast, TOAST_CLASS[t.tone]].filter(Boolean).join(' ')}
        >
          <Icon name={TOAST_ICON[t.tone]} size={17} style={{ flex: 'none', color: 'var(--text-2)' }} />
          <div style={{ minWidth: 0 }}>
            <div className={styles.toastTitle}>{t.title}</div>
            {t.msg ? <div className={styles.toastMsg}>{t.msg}</div> : null}
          </div>
        </div>
      ))}
    </div>
  );
}
