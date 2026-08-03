import { useTranslation } from 'react-i18next';
import { EmptyState } from '../components/ui/EmptyState';
import { StatusPill } from '../components/ui/Badge';
import styles from './views.module.css';

export interface OnboardingStepRow {
  id: string;
  title: string;
  optional?: boolean;
  status: string;
  blockedReason?: string;
}

export interface OnboardingViewProps {
  loading?: boolean;
  ready?: boolean;
  completedCount?: number;
  totalCount?: number;
  steps: OnboardingStepRow[];
  onComplete?: (id: string) => void;
  onDismiss?: (id: string) => void;
}

export function OnboardingView({
  loading,
  ready,
  completedCount = 0,
  totalCount = 0,
  steps,
  onComplete,
  onDismiss,
}: OnboardingViewProps) {
  const { t } = useTranslation();
  return (
    <div className={styles.page}>
      <div className={styles.pageHead}>
        <div>
          <h1 className={styles.pageTitle}>{t('onboarding.title')}</h1>
          <p className={styles.pageSub}>{t('onboarding.subtitle')}</p>
        </div>
        <StatusPill
          label={ready ? t('onboarding.ready') : `${completedCount}/${totalCount}`}
          color={ready ? 'var(--green)' : 'var(--amber)'}
          background={ready ? 'var(--green-subtle)' : 'var(--amber-subtle)'}
        />
      </div>
      {loading ? (
        <p className={styles.muted}>{t('common.loading')}</p>
      ) : steps.length === 0 ? (
        <EmptyState title="No onboarding steps" />
      ) : (
        <ul className={styles.exceptionList}>
          {steps.map((s) => (
            <li key={s.id} className={styles.exceptionItem} data-severity={s.status === 'blocked' ? 'warning' : undefined}>
              <div>
                <strong>{s.title}</strong>
                <div className={styles.muted}>
                  {s.status}
                  {s.optional ? ' · optional' : ''}
                  {s.blockedReason ? ` · ${s.blockedReason}` : ''}
                </div>
              </div>
              <div className={styles.stopActions}>
                {s.status !== 'complete' && s.status !== 'dismissed' && s.status !== 'blocked' && onComplete ? (
                  <button type="button" className={styles.linkBtn} onClick={() => onComplete(s.id)}>
                    {t('onboarding.complete')}
                  </button>
                ) : null}
                {s.optional && s.status !== 'dismissed' && s.status !== 'complete' && onDismiss ? (
                  <button type="button" className={styles.linkBtn} onClick={() => onDismiss(s.id)}>
                    {t('onboarding.dismiss')}
                  </button>
                ) : null}
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
