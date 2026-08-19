import { useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { PlanUpgradeEmpty } from '../components/billing/PlanUpgradeEmpty';
import { EmptyState } from '../components/ui/EmptyState';
import { StatusPill } from '../components/ui/Badge';
import styles from './views.module.css';

export interface InstallChecklistStep {
  id: string;
  title: string;
  status: string;
  manual?: boolean;
  note?: string;
  photoKeys?: string[];
  completedAt?: string;
}

export interface InstallSignals {
  presence?: string;
  deviceState?: string;
  extPower?: boolean | null;
  ignition?: boolean | null;
  lat?: number | null;
  lng?: number | null;
  lastPositionAt?: string;
  lastMessageAt?: string;
  batteryPct?: number | null;
  gsmSignal?: number | null;
}

export interface InstallSessionRow {
  id: string;
  deviceId: string;
  vehicleId?: string;
  status: string;
  deviceImei?: string;
  vehiclePlate?: string;
  notes?: string;
  hasReport?: boolean;
  createdAt?: string;
  startedAt?: string;
  finishedAt?: string;
  checklist: InstallChecklistStep[];
  signals?: InstallSignals | null;
}

export interface InstallDeviceOption {
  id: string;
  label: string;
}

export interface InstallVehicleOption {
  id: string;
  label: string;
}

export interface InstallViewProps {
  loading?: boolean;
  planRequired?: boolean;
  sessions: InstallSessionRow[];
  session: InstallSessionRow | null;
  devices: InstallDeviceOption[];
  vehicles: InstallVehicleOption[];
  onOpenBilling?: () => void;
  onSelectSession?: (id: string | null) => void;
  onCreate?: (deviceId: string, vehicleId?: string) => void;
  onStart?: () => void;
  onRefreshSignals?: () => void;
  onConfirmStep?: (stepId: string, opts?: { vehicleId?: string; note?: string; status?: string }) => void;
  onUploadPhoto?: (file: File) => void;
  onComplete?: (result: 'passed' | 'failed') => void;
  onOpenReport?: () => void;
}

function fmtBool(v: boolean | null | undefined): string {
  if (v === true) return 'On';
  if (v === false) return 'Off';
  return '—';
}

function statusTone(status: string): { color: string; bg: string } {
  if (status === 'passed' || status === 'online') {
    return { color: 'var(--green)', bg: 'var(--green-subtle)' };
  }
  if (status === 'failed' || status === 'offline') {
    return { color: 'var(--red)', bg: 'var(--red-subtle)' };
  }
  if (status === 'in_progress' || status === 'stale' || status === 'manual') {
    return { color: 'var(--amber)', bg: 'var(--amber-subtle)' };
  }
  return { color: 'var(--muted)', bg: 'var(--surface-2)' };
}

const SIGNAL_STEPS = new Set(['comms', 'gps', 'ext_power', 'ignition']);

export function InstallView({
  loading,
  planRequired,
  sessions,
  session,
  devices,
  vehicles,
  onOpenBilling,
  onSelectSession,
  onCreate,
  onStart,
  onRefreshSignals,
  onConfirmStep,
  onUploadPhoto,
  onComplete,
  onOpenReport,
}: InstallViewProps) {
  const { t } = useTranslation();
  const photoInput = useRef<HTMLInputElement>(null);
  const deviceSelect = useRef<HTMLSelectElement>(null);
  const vehicleSelect = useRef<HTMLSelectElement>(null);

  if (planRequired) {
    return (
      <div className={styles.page}>
        <div className={styles.pageHead}>
          <div>
            <h1 className={styles.pageTitle}>{t('install.title')}</h1>
            <p className={styles.pageSub}>{t('install.subtitle')}</p>
          </div>
        </div>
        <PlanUpgradeEmpty
          title={t('install.planRequired')}
          hint={t('install.planHint')}
          entitlement="install_workflow"
          onOpenBilling={onOpenBilling}
        />
      </div>
    );
  }

  if (session) {
    const sig = session.signals;
    const done = session.status === 'passed' || session.status === 'failed';
    const tone = statusTone(session.status);
    return (
      <div className={styles.page}>
        <div className={styles.pageHead}>
          <div>
            <button type="button" className={styles.linkBtn} onClick={() => onSelectSession?.(null)}>
              {t('install.back')}
            </button>
            <h1 className={styles.pageTitle}>{t('install.sessionTitle')}</h1>
            <p className={styles.pageSub}>
              {session.deviceImei || session.deviceId}
              {session.vehiclePlate ? ` · ${session.vehiclePlate}` : ''}
            </p>
          </div>
          <StatusPill label={session.status} color={tone.color} background={tone.bg} />
        </div>

        {sig ? (
          <div className={styles.installSignals}>
            <div>
              <span className={styles.statLabel}>{t('install.presence')}</span>
              <strong>{sig.presence || '—'}</strong>
            </div>
            <div>
              <span className={styles.statLabel}>{t('install.extPower')}</span>
              <strong>{fmtBool(sig.extPower)}</strong>
            </div>
            <div>
              <span className={styles.statLabel}>{t('install.ignition')}</span>
              <strong>{fmtBool(sig.ignition)}</strong>
            </div>
            <div>
              <span className={styles.statLabel}>{t('install.gps')}</span>
              <strong>
                {sig.lat != null && sig.lng != null ? `${sig.lat.toFixed(4)}, ${sig.lng.toFixed(4)}` : '—'}
              </strong>
            </div>
            {onRefreshSignals && !done ? (
              <button type="button" className={styles.installTouchBtn} onClick={onRefreshSignals}>
                {t('install.refreshSignals')}
              </button>
            ) : null}
          </div>
        ) : null}

        {session.status === 'draft' && onStart ? (
          <button type="button" className={styles.installPrimaryBtn} onClick={onStart}>
            {t('install.start')}
          </button>
        ) : null}

        <ul className={styles.installStepList}>
          {(session.checklist || []).map((step) => {
            const st = statusTone(step.status);
            const canAct =
              !done &&
              session.status === 'in_progress' &&
              step.status === 'pending' &&
              step.id !== 'result';
            return (
              <li key={step.id} className={styles.installStepItem} data-status={step.status}>
                <div className={styles.installStepMain}>
                  <strong>{step.title}</strong>
                  <StatusPill
                    label={step.manual ? `${step.status} · manual` : step.status}
                    color={st.color}
                    background={st.bg}
                  />
                </div>
                {step.note ? <p className={styles.pageSub}>{step.note}</p> : null}
                {step.id === 'photos' && step.photoKeys?.length ? (
                  <p className={styles.pageSub}>
                    {t('install.photoCount', { count: step.photoKeys.length })}
                  </p>
                ) : null}
                {canAct ? (
                  <div className={styles.installStepActions}>
                    {step.id === 'vehicle' ? (
                      <>
                        <select
                          className={styles.installSelect}
                          defaultValue={session.vehicleId || ''}
                          aria-label={t('install.selectVehicle')}
                          onChange={(e) => {
                            const vid = e.target.value;
                            if (vid) onConfirmStep?.(step.id, { vehicleId: vid });
                          }}
                        >
                          <option value="">{t('install.selectVehicle')}</option>
                          {vehicles.map((v) => (
                            <option key={v.id} value={v.id}>
                              {v.label}
                            </option>
                          ))}
                        </select>
                      </>
                    ) : null}
                    {step.id === 'photos' ? (
                      <>
                        <button
                          type="button"
                          className={styles.installTouchBtn}
                          onClick={() => photoInput.current?.click()}
                        >
                          {t('install.addPhoto')}
                        </button>
                        <input
                          ref={photoInput}
                          type="file"
                          accept="image/*"
                          capture="environment"
                          hidden
                          onChange={(e) => {
                            const f = e.target.files?.[0];
                            if (f) onUploadPhoto?.(f);
                            e.target.value = '';
                          }}
                        />
                      </>
                    ) : null}
                    {step.id === 'assign' || step.id === 'imei' || step.id === 'notes' ? (
                      <button
                        type="button"
                        className={styles.installTouchBtn}
                        onClick={() => onConfirmStep?.(step.id)}
                      >
                        {t('install.confirm')}
                      </button>
                    ) : null}
                    {SIGNAL_STEPS.has(step.id) ? (
                      <button
                        type="button"
                        className={styles.installTouchBtn}
                        onClick={() => onConfirmStep?.(step.id, { status: 'manual', note: 'manual confirm' })}
                      >
                        {t('install.manualConfirm')}
                      </button>
                    ) : null}
                  </div>
                ) : null}
              </li>
            );
          })}
        </ul>

        {!done && session.status === 'in_progress' ? (
          <div className={styles.installFinishRow}>
            <button
              type="button"
              className={styles.installPrimaryBtn}
              onClick={() => onComplete?.('passed')}
            >
              {t('install.pass')}
            </button>
            <button
              type="button"
              className={`${styles.installTouchBtn} ${styles.installDangerBtn}`}
              onClick={() => onComplete?.('failed')}
            >
              {t('install.fail')}
            </button>
          </div>
        ) : null}

        {session.hasReport && onOpenReport ? (
          <button type="button" className={styles.installTouchBtn} onClick={onOpenReport}>
            {t('install.openReport')}
          </button>
        ) : null}
      </div>
    );
  }

  return (
    <div className={styles.page}>
      <div className={styles.pageHead}>
        <div>
          <h1 className={styles.pageTitle}>{t('install.title')}</h1>
          <p className={styles.pageSub}>{t('install.subtitle')}</p>
        </div>
      </div>

      <div className={styles.installCreateCard}>
        <select ref={deviceSelect} className={styles.installSelect} aria-label={t('install.selectDevice')}>
          <option value="">{t('install.selectDevice')}</option>
          {devices.map((d) => (
            <option key={d.id} value={d.id}>
              {d.label}
            </option>
          ))}
        </select>
        <select ref={vehicleSelect} className={styles.installSelect} aria-label={t('install.selectVehicle')}>
          <option value="">{t('install.selectVehicleOptional')}</option>
          {vehicles.map((v) => (
            <option key={v.id} value={v.id}>
              {v.label}
            </option>
          ))}
        </select>
        <button
          type="button"
          className={styles.installPrimaryBtn}
          onClick={() => {
            const deviceId = deviceSelect.current?.value || '';
            const vehicleId = vehicleSelect.current?.value || undefined;
            if (deviceId) onCreate?.(deviceId, vehicleId);
          }}
        >
          {t('install.create')}
        </button>
      </div>

      {loading ? <p className={styles.pageSub}>{t('install.loading')}</p> : null}

      {!loading && sessions.length === 0 ? (
        <EmptyState title={t('install.empty')} hint={t('install.emptyHint')} />
      ) : (
        <ul className={styles.installStepList}>
          {sessions.map((s) => {
            const tone = statusTone(s.status);
            return (
              <li key={s.id} className={styles.installStepItem}>
                <button
                  type="button"
                  className={styles.installSessionBtn}
                  onClick={() => onSelectSession?.(s.id)}
                >
                  <div className={styles.installStepMain}>
                    <strong>
                      {s.deviceImei || s.deviceId}
                      {s.vehiclePlate ? ` · ${s.vehiclePlate}` : ''}
                    </strong>
                    <StatusPill label={s.status} color={tone.color} background={tone.bg} />
                  </div>
                  <span className={styles.pageSub}>{s.id}</span>
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
