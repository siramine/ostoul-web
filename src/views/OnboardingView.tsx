import { useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { EmptyState } from '../components/ui/EmptyState';
import { PageHeader } from '../components/ui/PageHeader';
import { StatusPill } from '../components/ui/Badge';
import { RowActions, type RowAction } from '../components/ui/RowActions';
import styles from './views.module.css';

export interface OnboardingStepRow {
  id: string;
  title: string;
  optional?: boolean;
  status: string;
  blockedReason?: string;
}

export interface OnboardingSummaryMetrics {
  completed: number;
  dismissed: number;
  pending: number;
  blocked: number;
  total: number;
  percentComplete: number;
  updatedAt?: string;
}

export interface OnboardingViewProps {
  loading?: boolean;
  ready?: boolean;
  completedCount?: number;
  totalCount?: number;
  summary?: OnboardingSummaryMetrics | null;
  steps: OnboardingStepRow[];
  onComplete?: (id: string) => void;
  onDismiss?: (id: string) => void;
  onGoTo?: (id: string) => void;
  onDownloadTemplate?: (entity: 'vehicles' | 'drivers') => void;
  onImportCSV?: (entity: 'vehicles' | 'drivers', file: File) => void;
}

const STEP_VIEWS: Record<string, string> = {
  // org_profile opens the org editor from App (not a nav view)
  add_vehicles: 'vehicles',
  add_drivers: 'drivers',
  register_devices: 'devices',
  assign_devices: 'devices',
  verify_positions: 'map',
  alert_rules: 'alerts',
  sites_geofences: 'sites',
  invite_users: 'users',
  configure_reports: 'reports',
  go_live: 'overview',
};

export function onboardingStepTargetView(stepId: string): string | null {
  return STEP_VIEWS[stepId] || null;
}

export function OnboardingView({
  loading,
  ready,
  completedCount = 0,
  totalCount = 0,
  summary,
  steps,
  onComplete,
  onDismiss,
  onGoTo,
  onDownloadTemplate,
  onImportCSV,
}: OnboardingViewProps) {
  const { t } = useTranslation();
  const vehicleInput = useRef<HTMLInputElement>(null);
  const driverInput = useRef<HTMLInputElement>(null);

  return (
    <div className={styles.pageFull}>
      <PageHeader
        title={t('onboarding.title')}
        subtitle={t('onboarding.subtitle')}
        actions={
          <StatusPill
            label={ready ? t('onboarding.ready') : `${completedCount}/${totalCount}`}
            color={ready ? 'var(--green)' : 'var(--amber)'}
            background={ready ? 'var(--green-subtle)' : 'var(--amber-subtle)'}
          />
        }
      />
      <div className={styles.jobsBody}>
      {summary ? (
        <div className={styles.onboardingMetrics} role="status">
          <div className={styles.onboardingMetricsLead}>
            <strong>{t('onboarding.metrics.percent', { percent: summary.percentComplete })}</strong>
            {summary.updatedAt ? (
              <span className={styles.muted}>
                {t('onboarding.metrics.updated', {
                  when: new Date(summary.updatedAt).toLocaleString(),
                })}
              </span>
            ) : null}
          </div>
          <div className={styles.onboardingMetricsGrid}>
            <span>{t('onboarding.metrics.completed', { count: summary.completed })}</span>
            <span>{t('onboarding.metrics.dismissed', { count: summary.dismissed })}</span>
            <span>{t('onboarding.metrics.pending', { count: summary.pending })}</span>
            {summary.blocked > 0 ? (
              <span>{t('onboarding.metrics.blocked', { count: summary.blocked })}</span>
            ) : null}
          </div>
        </div>
      ) : null}
      <div className={styles.pageActions} style={{ marginBottom: 16, gap: 8, flexWrap: 'wrap' }}>
        {onDownloadTemplate ? (
          <>
            <button type="button" className={styles.linkBtn} onClick={() => onDownloadTemplate('vehicles')}>
              {t('onboarding.templateVehicles')}
            </button>
            <button type="button" className={styles.linkBtn} onClick={() => onDownloadTemplate('drivers')}>
              {t('onboarding.templateDrivers')}
            </button>
          </>
        ) : null}
        {onImportCSV ? (
          <>
            <button type="button" className={styles.linkBtn} onClick={() => vehicleInput.current?.click()}>
              {t('onboarding.importVehicles')}
            </button>
            <button type="button" className={styles.linkBtn} onClick={() => driverInput.current?.click()}>
              {t('onboarding.importDrivers')}
            </button>
            <input
              ref={vehicleInput}
              type="file"
              accept=".csv,text/csv"
              hidden
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) onImportCSV('vehicles', f);
                e.target.value = '';
              }}
            />
            <input
              ref={driverInput}
              type="file"
              accept=".csv,text/csv"
              hidden
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) onImportCSV('drivers', f);
                e.target.value = '';
              }}
            />
          </>
        ) : null}
      </div>

      {loading ? (
        <ul className={styles.skeletonList} aria-busy="true">
          {Array.from({ length: 4 }, (_, i) => (
            <li key={i} className={styles.skeletonListItem}>
              <div className={styles.skeletonLine} style={{ width: '50%' }} />
              <div className={styles.skeletonLine} style={{ width: '70%' }} />
            </li>
          ))}
        </ul>
      ) : steps.length === 0 ? (
        <EmptyState title={t('onboarding.empty')} icon="list-checks" />
      ) : (
        <ul className={styles.exceptionList}>
          {steps.map((s) => {
            const title = t(`onboarding.steps.${s.id}`, { defaultValue: s.title });
            return (
              <li
                key={s.id}
                className={styles.exceptionItem}
                data-severity={s.status === 'blocked' ? 'warning' : undefined}
              >
                <div>
                  <strong>{title}</strong>
                  <div className={styles.muted}>
                    {t(`onboarding.status.${s.status}`, { defaultValue: s.status })}
                    {s.optional ? ` · ${t('onboarding.optional')}` : ''}
                    {s.blockedReason ? ` · ${s.blockedReason}` : ''}
                  </div>
                </div>
                <div className={styles.stopActions}>
                  {(() => {
                    const actions: RowAction[] = [];
                    if (onGoTo && onboardingStepTargetView(s.id)) {
                      actions.push({
                        id: 'goto',
                        label: t('onboarding.goTo'),
                        icon: 'arrow-right',
                        tone: 'accent',
                        onClick: () => onGoTo(s.id),
                      });
                    }
                    if (
                      s.status !== 'complete' &&
                      s.status !== 'dismissed' &&
                      s.status !== 'blocked' &&
                      onComplete
                    ) {
                      actions.push({
                        id: 'complete',
                        label: t('onboarding.complete'),
                        icon: 'check',
                        tone: 'success',
                        onClick: () => onComplete(s.id),
                      });
                    }
                    if (
                      s.optional &&
                      s.status !== 'dismissed' &&
                      s.status !== 'complete' &&
                      onDismiss
                    ) {
                      actions.push({
                        id: 'dismiss',
                        label: t('onboarding.dismiss'),
                        icon: 'x',
                        onClick: () => onDismiss(s.id),
                      });
                    }
                    return actions.length > 0 ? <RowActions actions={actions} /> : null;
                  })()}
                </div>
              </li>
            );
          })}
        </ul>
      )}
      </div>
    </div>
  );
}
