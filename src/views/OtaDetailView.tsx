import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { ProgressRing } from '../lib/charts';
import { Icon } from '../lib/icons';
import {
  DataTable,
  type DataTableColumn,
  type DataTableRow,
} from '../components/ui/DataTable';
import { Button } from '../components/ui/Button';
import { EmptyState } from '../components/ui/EmptyState';
import { Panel } from '../components/ui/Panel';
import styles from './views.module.css';

export interface OtaStat {
  label: string;
  value: string | number;
  color?: string;
}

export interface OtaTimelineEntry {
  label: string;
  sub: string;
  time: string;
}

export interface OtaControlAction {
  id: string;
  label: string;
  variant: 'primary' | 'secondary' | 'danger';
  onClick: () => void;
}

export interface OtaDetailViewProps {
  campaignId: string;
  name: string;
  statusLabel: string;
  statusColor: string;
  statusBackground: string;
  progressPct: number;
  metaLine: string;
  stats: OtaStat[];
  columns: DataTableColumn[];
  rows: DataTableRow[];
  timeline: OtaTimelineEntry[];
  controls: OtaControlAction[];
  onBack: () => void;
  onRetryFailed?: () => void;
  failedCount?: number;
  ringCenter?: ReactNode;
}

export function OtaDetailView({
  campaignId,
  name,
  statusLabel,
  statusColor,
  statusBackground,
  progressPct,
  metaLine,
  stats,
  columns,
  rows,
  timeline,
  controls,
  onBack,
  onRetryFailed,
  failedCount = 0,
  ringCenter,
}: OtaDetailViewProps) {
  const { t } = useTranslation();
  return (
    <div className={styles.pageFull}>
      <div className={styles.detailShellHeaderFlat}>
        <button type="button" className={styles.backBtn} onClick={onBack}>
          <Icon name="chevron-left" size={15} />
          {t('otaDetail.back')}
        </button>
        <div style={{ minWidth: 0, flex: 1 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
            <h1
              style={{
                margin: 0,
                fontFamily: "'Source Serif 4', Georgia, serif",
                fontSize: 20,
                fontWeight: 600,
              }}
            >
              {name}
            </h1>
            <span
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 5,
                height: 22,
                padding: '0 9px',
                borderRadius: 6,
                fontSize: '11.5px',
                fontWeight: 600,
                color: statusColor,
                background: statusBackground,
              }}
            >
              <span
                style={{ width: 6, height: 6, borderRadius: '50%', background: statusColor }}
              />
              {statusLabel}
            </span>
          </div>
          <div
            style={{
              fontSize: 12,
              color: 'var(--text-2)',
              marginTop: 1,
              fontVariantNumeric: 'tabular-nums',
            }}
          >
            {campaignId} · {metaLine}
          </div>
        </div>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          {controls.map((c) => (
            <Button key={c.id} variant={c.variant} onClick={c.onClick}>
              {c.label}
            </Button>
          ))}
        </div>
      </div>

      <div className={styles.detailBody}>
        <div
          style={{
            maxWidth: 1200,
            margin: '0 auto',
            display: 'flex',
            flexDirection: 'column',
            gap: 14,
          }}
        >
          <div
            style={{
              background: 'var(--surface)',
              border: '1px solid var(--border)',
              borderRadius: 12,
              padding: '16px 18px',
              display: 'flex',
              alignItems: 'center',
              gap: 24,
              flexWrap: 'wrap',
            }}
          >
            <div style={{ width: 118, height: 118, position: 'relative', flex: 'none' }}>
              <ProgressRing pct={progressPct} color="var(--accent)" />
              <div
                style={{
                  position: 'absolute',
                  inset: 0,
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                {ringCenter ?? (
                  <>
                    <span className={styles.serifNum} style={{ fontSize: 25 }}>
                      {progressPct}%
                    </span>
                    <span
                      style={{
                        fontSize: 10,
                        color: 'var(--muted)',
                        textTransform: 'uppercase',
                        letterSpacing: '0.06em',
                      }}
                    >
                      Complete
                    </span>
                  </>
                )}
              </div>
            </div>
            <div style={{ flex: 1, minWidth: 260 }}>
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(4, 1fr)',
                  gap: 16,
                }}
              >
                {stats.map((st) => (
                  <div key={st.label}>
                    <div style={{ fontSize: 11, color: 'var(--muted)', marginBottom: 3 }}>
                      {st.label}
                    </div>
                    <div
                      className={styles.serifNum}
                      style={{ fontSize: 22, color: st.color ?? 'var(--text)', lineHeight: 1 }}
                    >
                      {st.value}
                    </div>
                  </div>
                ))}
              </div>
              <div style={{ marginTop: 14, fontSize: 12, color: 'var(--text-2)' }}>{metaLine}</div>
            </div>
          </div>

          <div className={styles.detailGrid2} style={{ gridTemplateColumns: '1.55fr 1fr' }}>
            <Panel
              noBodyPadding
              header={
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    width: '100%',
                    padding: '12px 15px',
                    borderBottom: '1px solid var(--border)',
                  }}
                >
                  <span className={styles.sectionTitle}>{t('otaDetail.deviceRollout')}</span>
                  {onRetryFailed ? (
                    <Button variant="secondary" onClick={onRetryFailed}>
                      <Icon name="rotate-cw" size={13} style={{ marginRight: 6 }} />
                      {failedCount > 0
                        ? t('otaDetail.retryFailedCount', { count: failedCount })
                        : t('otaDetail.retryFailed')}
                    </Button>
                  ) : null}
                </div>
              }
            >
              <DataTable
                columns={columns}
                rows={rows}
                emptyState={
                  <EmptyState
                    title={t('otaDetail.emptyDevices')}
                    hint={t('otaDetail.emptyDevicesHint')}
                  />
                }
              />
            </Panel>

            <Panel title={t('otaDetail.timeline')}>
              <div className={styles.timeline}>
                <div className={styles.timelineLine} aria-hidden />
                {timeline.map((e, i) => (
                  <div key={`${e.label}-${i}`} className={styles.timelineItem}>
                    <span className={styles.timelineDot} aria-hidden />
                    <div style={{ fontSize: '12.5px', fontWeight: 600 }}>{e.label}</div>
                    <div style={{ fontSize: '11.5px', color: 'var(--muted)' }}>
                      {e.sub} · {e.time}
                    </div>
                  </div>
                ))}
              </div>
            </Panel>
          </div>
        </div>
      </div>
    </div>
  );
}
