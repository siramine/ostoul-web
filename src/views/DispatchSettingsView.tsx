import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Button } from '../components/ui/Button';
import { PageHeader } from '../components/ui/PageHeader';
import styles from './views.module.css';

export interface DispatchSettingsData {
  detourAlertEnabled: boolean;
  detourCorridorRadiusM: number;
  detourMinMinutes: number;
  routeCostPerKm: number;
}

export interface DispatchSettingsViewProps {
  initial: DispatchSettingsData | null;
  loading?: boolean;
  busy?: boolean;
  error?: string | null;
  allowWrite?: boolean;
  onSave: (payload: DispatchSettingsData) => void | Promise<void>;
}

export function DispatchSettingsView({
  initial,
  loading,
  busy,
  error,
  allowWrite = false,
  onSave,
}: DispatchSettingsViewProps) {
  const { t } = useTranslation();
  const [detourAlertEnabled, setDetourAlertEnabled] = useState(false);
  const [detourCorridorRadiusM, setDetourCorridorRadiusM] = useState(300);
  const [detourMinMinutes, setDetourMinMinutes] = useState(5);
  const [routeCostPerKm, setRouteCostPerKm] = useState(0);
  const [localError, setLocalError] = useState<string | null>(null);

  useEffect(() => {
    if (!initial) return;
    setDetourAlertEnabled(Boolean(initial.detourAlertEnabled));
    setDetourCorridorRadiusM(Number(initial.detourCorridorRadiusM) || 300);
    setDetourMinMinutes(Number(initial.detourMinMinutes) || 5);
    setRouteCostPerKm(Number(initial.routeCostPerKm) || 0);
    setLocalError(null);
  }, [initial]);

  const handleSave = () => {
    setLocalError(null);
    if (detourCorridorRadiusM < 50 || detourCorridorRadiusM > 5000) {
      setLocalError(t('dispatchSettings.invalidCorridor'));
      return;
    }
    if (detourMinMinutes < 1 || detourMinMinutes > 120) {
      setLocalError(t('dispatchSettings.invalidMinutes'));
      return;
    }
    if (routeCostPerKm < 0) {
      setLocalError(t('dispatchSettings.invalidCost'));
      return;
    }
    void onSave({
      detourAlertEnabled,
      detourCorridorRadiusM,
      detourMinMinutes,
      routeCostPerKm,
    });
  };

  if (loading && !initial) {
    return (
      <div className={styles.pageFull}>
        <PageHeader
          title={t('dispatchSettings.title')}
          subtitle={t('dispatchSettings.subtitle')}
        />
        <p className={styles.muted}>{t('dispatchSettings.loading')}</p>
      </div>
    );
  }

  return (
    <div className={styles.pageFull}>
      <PageHeader
        title={t('dispatchSettings.title')}
        subtitle={t('dispatchSettings.subtitle')}
        actions={
          allowWrite ? (
            <Button variant="primary" disabled={busy} onClick={handleSave}>
              {busy ? t('dispatchSettings.saving') : t('dispatchSettings.save')}
            </Button>
          ) : undefined
        }
      />

      {(error || localError) && (
        <p className={styles.bannerWarn} role="alert">
          {localError || error}
        </p>
      )}

      <section className={styles.panel}>
        <h2 className={styles.panelTitle}>{t('dispatchSettings.detourTitle')}</h2>
        <p className={styles.muted}>{t('dispatchSettings.detourHint')}</p>
        <div
          style={{
            display: 'grid',
            gap: 12,
            gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
            marginTop: 12,
          }}
        >
          <label className={styles.muted} style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
            <input
              type="checkbox"
              checked={detourAlertEnabled}
              disabled={!allowWrite || busy}
              onChange={(e) => setDetourAlertEnabled(e.target.checked)}
            />
            {t('dispatchSettings.detourEnabled')}
          </label>
          <label className={styles.muted}>
            {t('dispatchSettings.corridorM')}
            <input
              className={styles.search}
              type="number"
              min={50}
              max={5000}
              value={detourCorridorRadiusM}
              disabled={!allowWrite || busy}
              onChange={(e) => setDetourCorridorRadiusM(Number(e.target.value))}
            />
          </label>
          <label className={styles.muted}>
            {t('dispatchSettings.minMinutes')}
            <input
              className={styles.search}
              type="number"
              min={1}
              max={120}
              value={detourMinMinutes}
              disabled={!allowWrite || busy}
              onChange={(e) => setDetourMinMinutes(Number(e.target.value))}
            />
          </label>
        </div>
      </section>

      <section className={styles.panel} style={{ marginTop: 16 }}>
        <h2 className={styles.panelTitle}>{t('dispatchSettings.costTitle')}</h2>
        <p className={styles.muted}>{t('dispatchSettings.costHint')}</p>
        <label className={styles.muted} style={{ display: 'block', marginTop: 12, maxWidth: 280 }}>
          {t('dispatchSettings.routeCostPerKm')}
          <input
            className={styles.search}
            type="number"
            min={0}
            step={0.01}
            value={routeCostPerKm}
            disabled={!allowWrite || busy}
            onChange={(e) => setRouteCostPerKm(Number(e.target.value))}
          />
        </label>
      </section>
    </div>
  );
}
