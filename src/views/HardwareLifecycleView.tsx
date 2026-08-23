import { useCallback, useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Button } from '../components/ui/Button';
import { DataTable } from '../components/ui/DataTable';
import type { DataTableColumn, DataTableRow } from '../components/ui/DataTable';
import { EmptyState } from '../components/ui/EmptyState';
import { PageHeader } from '../components/ui/PageHeader';
import { Panel } from '../components/ui/Panel';
import { SegmentedControl } from '../components/ui/SegmentedControl';
import { api } from '../lib/api/client';
import styles from './views.module.css';

export interface HardwareLifecycleViewProps {
  planRequired?: boolean;
  onOpenBilling?: () => void;
  onOpenInstall?: () => void;
  onOpenStock?: () => void;
  onOpenRma?: () => void;
  onOpenDevice?: (deviceId: string) => void;
}

type Summary = Awaited<ReturnType<typeof api.getHardwareLifecycleSummary>>;
type SIMAlertRow = {
  simId?: string;
  iccid?: string;
  kind?: string;
  deviceId?: string;
  carrier?: string;
};
type AccessoryRow = {
  id?: string;
  deviceId?: string;
  vehicleId?: string;
  accessoryType?: string;
  label?: string;
  serial?: string;
};

export function HardwareLifecycleView({
  planRequired,
  onOpenBilling,
  onOpenInstall,
  onOpenStock,
  onOpenRma,
  onOpenDevice,
}: HardwareLifecycleViewProps) {
  const { t } = useTranslation();
  const [days, setDays] = useState<7 | 30>(7);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [summary, setSummary] = useState<Summary | null>(null);
  const [simAlerts, setSimAlerts] = useState<SIMAlertRow[]>([]);
  const [accessories, setAccessories] = useState<AccessoryRow[]>([]);
  const [accType, setAccType] = useState('fuel_probe');
  const [accDeviceId, setAccDeviceId] = useState('');
  const [accLabel, setAccLabel] = useState('');
  const [accBusy, setAccBusy] = useState(false);

  const load = useCallback(async () => {
    if (planRequired) {
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const [sum, alerts, accs] = await Promise.all([
        api.getHardwareLifecycleSummary(days),
        api.getHardwareLifecycleSIMAlerts(),
        api.listHardwareLifecycleAccessories(),
      ]);
      setSummary(sum);
      setSimAlerts((alerts.items || []) as SIMAlertRow[]);
      setAccessories((accs.items || []) as AccessoryRow[]);
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
      setSummary(null);
      setSimAlerts([]);
      setAccessories([]);
    } finally {
      setLoading(false);
    }
  }, [planRequired, days]);

  useEffect(() => {
    void load();
  }, [load]);

  const simColumns: DataTableColumn[] = useMemo(
    () => [
      { id: 'iccid', label: t('hardwareLifecycle.iccid') },
      { id: 'kind', label: t('hardwareLifecycle.alertKind') },
      { id: 'device', label: t('hardwareLifecycle.device') },
      { id: 'carrier', label: t('hardwareLifecycle.carrier') },
    ],
    [t],
  );

  const simRows: DataTableRow[] = useMemo(
    () =>
      simAlerts.map((row) => ({
        id: row.simId || row.iccid || Math.random().toString(36),
        onClick: row.deviceId && onOpenDevice ? () => onOpenDevice(row.deviceId!) : undefined,
        cells: {
          iccid: { kind: 'text', value: row.iccid || '—', weight: 600 },
          kind: {
            kind: 'text',
            value: t(`hardwareLifecycle.simKinds.${row.kind || 'other'}`, {
              defaultValue: row.kind || '—',
            }),
          },
          device: { kind: 'text', value: row.deviceId || '—' },
          carrier: { kind: 'text', value: row.carrier || '—' },
        },
      })),
    [simAlerts, onOpenDevice, t],
  );

  const failedColumns: DataTableColumn[] = useMemo(
    () => [
      { id: 'session', label: t('hardwareLifecycle.session') },
      { id: 'device', label: t('hardwareLifecycle.device') },
      { id: 'finished', label: t('hardwareLifecycle.finished') },
    ],
    [t],
  );

  const failedRows: DataTableRow[] = useMemo(
    () =>
      (summary?.topFailedInstalls || []).map((row) => ({
        id: row.sessionId || row.deviceId || '',
        onClick: row.deviceId && onOpenDevice ? () => onOpenDevice(row.deviceId!) : undefined,
        cells: {
          session: { kind: 'text', value: row.sessionId || '—' },
          device: { kind: 'text', value: row.deviceId || '—', weight: 600 },
          finished: {
            kind: 'text',
            value: row.finishedAt ? new Date(row.finishedAt).toLocaleString() : '—',
          },
        },
      })),
    [summary?.topFailedInstalls, onOpenDevice],
  );

  const addAccessory = async () => {
    if (!accDeviceId.trim()) return;
    setAccBusy(true);
    setError(null);
    try {
      await api.createHardwareLifecycleAccessory({
        deviceId: accDeviceId.trim(),
        accessoryType: accType,
        label: accLabel.trim() || undefined,
      });
      setAccDeviceId('');
      setAccLabel('');
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setAccBusy(false);
    }
  };

  if (planRequired) {
    return (
      <div className={styles.pageFull}>
        <PageHeader title={t('hardwareLifecycle.title')} subtitle={t('hardwareLifecycle.subtitle')} />
        <div className={styles.jobsBody}>
          <EmptyState
            title={t('hardwareLifecycle.planRequired')}
            hint={t('hardwareLifecycle.planRequiredHint')}
            icon="box"
            action={
              onOpenBilling ? (
                <Button variant="primary" onClick={onOpenBilling}>
                  {t('hardwareLifecycle.openBilling')}
                </Button>
              ) : undefined
            }
          />
        </div>
      </div>
    );
  }

  const fleet = summary?.fleet;
  const installs = summary?.installs;

  return (
    <div className={styles.pageFull}>
      <PageHeader
        title={t('hardwareLifecycle.title')}
        subtitle={t('hardwareLifecycle.subtitle')}
        actions={
          <div className={styles.listToolbar} style={{ margin: 0 }}>
            {onOpenStock ? (
              <Button variant="ghost" onClick={onOpenStock}>
                {t('hardwareLifecycle.openStock')}
              </Button>
            ) : null}
            {onOpenInstall ? (
              <Button variant="ghost" onClick={onOpenInstall}>
                {t('hardwareLifecycle.openInstall')}
              </Button>
            ) : null}
            {onOpenRma ? (
              <Button variant="ghost" onClick={onOpenRma}>
                {t('hardwareLifecycle.openRma')}
              </Button>
            ) : null}
            <SegmentedControl
              aria-label={t('hardwareLifecycle.range')}
              value={String(days)}
              onChange={(v) => setDays(v === '30' ? 30 : 7)}
              options={[
                { value: '7', label: t('hardwareLifecycle.days7') },
                { value: '30', label: t('hardwareLifecycle.days30') },
              ]}
            />
            <Button variant="secondary" onClick={() => void load()}>
              {t('hardwareLifecycle.refresh')}
            </Button>
          </div>
        }
      />
      <div className={styles.jobsBody}>
        {error ? <p className={styles.bannerWarn}>{error}</p> : null}
        <Panel title={t('hardwareLifecycle.rollupTitle')}>
          <div
            className={styles.statsGrid}
            style={{ gridTemplateColumns: 'repeat(4, minmax(0, 1fr))' }}
          >
            <div className={styles.statCard}>
              <div className={styles.statLabel}>{t('hardwareLifecycle.assignedDevices')}</div>
              <div className={styles.statValueRow}>
                <span className={styles.statValue}>{loading ? '—' : (fleet?.assignedDevices ?? 0)}</span>
              </div>
            </div>
            <div className={styles.statCard}>
              <div className={styles.statLabel}>{t('hardwareLifecycle.online')}</div>
              <div className={styles.statValueRow}>
                <span className={styles.statValue}>{loading ? '—' : (fleet?.online ?? 0)}</span>
              </div>
            </div>
            <div className={styles.statCard}>
              <div className={styles.statLabel}>{t('hardwareLifecycle.staleOffline')}</div>
              <div className={styles.statValueRow}>
                <span className={styles.statValue}>
                  {loading ? '—' : (fleet?.stale ?? 0) + (fleet?.offline ?? 0)}
                </span>
              </div>
            </div>
            <div className={styles.statCard}>
              <div className={styles.statLabel}>{t('hardwareLifecycle.simAlerts')}</div>
              <div className={styles.statValueRow}>
                <span className={styles.statValue}>
                  {loading ? '—' : (summary?.simAlerts?.total ?? 0)}
                </span>
              </div>
            </div>
          </div>
          {installs ? (
            <p className={styles.muted}>
              {t('hardwareLifecycle.installsSummary', {
                days,
                started: installs.started ?? 0,
                passed: installs.passed ?? 0,
                failed: installs.failed ?? 0,
              })}
            </p>
          ) : null}
          {summary?.rma ? (
            <p className={styles.muted}>
              {t('hardwareLifecycle.rmaSummary', {
                open: summary.rma.open ?? 0,
                opened: summary.rma.openedInWindow ?? 0,
              })}
            </p>
          ) : null}
          {summary?.warranty ? (
            <p className={styles.muted}>
              {t('hardwareLifecycle.warrantySummary', {
                active: summary.warranty.active ?? 0,
                expiring: summary.warranty.expiringSoon ?? 0,
              })}
            </p>
          ) : null}
          <p className={styles.mutedNote} style={{ marginBottom: 0 }}>
            {summary?.honesty || t('hardwareLifecycle.honesty')}
          </p>
        </Panel>

        <Panel title={t('hardwareLifecycle.simAlertsTitle')} className={styles.panelPad}>
          <DataTable
            columns={simColumns}
            rows={simRows}
            loading={loading}
            skeletonRows={4}
            emptyState={
              <EmptyState title={t('hardwareLifecycle.noSimAlerts')} icon="activity" />
            }
          />
        </Panel>

        {(summary?.topFailedInstalls?.length ?? 0) > 0 || installs ? (
          <Panel title={t('hardwareLifecycle.failedInstallsTitle')} className={styles.panelPad}>
            <DataTable
              columns={failedColumns}
              rows={failedRows}
              loading={loading}
              skeletonRows={3}
              emptyState={
                <EmptyState title={t('hardwareLifecycle.noFailedInstalls')} icon="hard-hat" />
              }
            />
          </Panel>
        ) : null}

        <Panel title={t('hardwareLifecycle.accessoriesTitle')} className={styles.panelPad}>
          <div className={styles.listToolbar}>
            <label className={styles.ccField}>
              <span className={styles.ccFieldLabel}>{t('hardwareLifecycle.device')}</span>
              <input
                className={styles.search}
                value={accDeviceId}
                onChange={(e) => setAccDeviceId(e.target.value)}
                placeholder={t('hardwareLifecycle.deviceIdPlaceholder')}
              />
            </label>
            <label className={styles.ccField}>
              <span className={styles.ccFieldLabel}>{t('hardwareLifecycle.accessoryType')}</span>
              <select
                className={styles.select}
                value={accType}
                onChange={(e) => setAccType(e.target.value)}
              >
                {[
                  'fuel_probe',
                  'temp_sensor',
                  'door_sensor',
                  'io_expander',
                  'camera',
                  'can_adapter',
                  'other',
                ].map((k) => (
                  <option key={k} value={k}>
                    {t(`hardwareLifecycle.accessoryTypes.${k}`)}
                  </option>
                ))}
              </select>
            </label>
            <label className={styles.ccField}>
              <span className={styles.ccFieldLabel}>{t('hardwareLifecycle.label')}</span>
              <input
                className={styles.search}
                value={accLabel}
                onChange={(e) => setAccLabel(e.target.value)}
              />
            </label>
            <Button variant="primary" disabled={accBusy || !accDeviceId.trim()} onClick={() => void addAccessory()}>
              {t('hardwareLifecycle.addAccessory')}
            </Button>
          </div>
          {accessories.length === 0 ? (
            <EmptyState title={t('hardwareLifecycle.noAccessories')} icon="box" />
          ) : (
            <ul className={styles.exceptionList}>
              {accessories.map((row) => (
                <li key={row.id} className={styles.exceptionItem}>
                  <div>
                    <strong>{row.label || row.accessoryType || row.id}</strong>
                    <div className={styles.muted}>
                      {row.deviceId ? `${t('hardwareLifecycle.device')}: ${row.deviceId}` : ''}
                      {row.serial ? ` · ${row.serial}` : ''}
                    </div>
                  </div>
                  <div className={styles.muted}>
                    {t(`hardwareLifecycle.accessoryTypes.${row.accessoryType || 'other'}`, {
                      defaultValue: row.accessoryType,
                    })}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Panel>
      </div>
    </div>
  );
}
