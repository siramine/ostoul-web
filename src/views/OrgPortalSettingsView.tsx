import { useCallback, useEffect, useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Button } from '../components/ui/Button';
import { PageHeader } from '../components/ui/PageHeader';
import { ToggleSwitch } from '../components/ui/ToggleSwitch';
import { api } from '../lib/api/client';
import styles from './views.module.css';

export interface OrgPortalSettingsViewProps {
  allowAdmin?: boolean;
  brandingEnabled?: boolean;
  portalEnabled?: boolean;
  onOrgUpdated?: (org: { id: string; name: string; plan?: string }) => void;
  onToast: (toast: {
    tone: 'success' | 'danger' | 'info';
    title: string;
    msg: string;
  }) => void;
  onOpenBilling?: () => void;
}

function SettingsRow({
  title,
  hint,
  control,
  stacked,
}: {
  title: string;
  hint?: string;
  control: ReactNode;
  stacked?: boolean;
}) {
  return (
    <div className={[styles.settingsRow, stacked ? styles.settingsRowStack : ''].filter(Boolean).join(' ')}>
      <div className={styles.settingsRowLabel}>
        <span className={styles.settingsRowTitle}>{title}</span>
        {hint ? <span className={styles.settingsRowHint}>{hint}</span> : null}
      </div>
      <div
        className={[
          styles.settingsRowControl,
          stacked ? styles.settingsRowControlGrow : '',
        ]
          .filter(Boolean)
          .join(' ')}
      >
        {control}
      </div>
    </div>
  );
}

export function OrgPortalSettingsView({
  allowAdmin = false,
  brandingEnabled = false,
  portalEnabled = false,
  onOrgUpdated,
  onToast,
  onOpenBilling,
}: OrgPortalSettingsViewProps) {
  const { t } = useTranslation();
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [orgId, setOrgId] = useState('');
  const [plan, setPlan] = useState('');
  const [name, setName] = useState('');
  const [reportHeader, setReportHeader] = useState('');
  const [reportFooter, setReportFooter] = useState('');
  const [hasLogo, setHasLogo] = useState(false);
  const [logoFile, setLogoFile] = useState<File | null>(null);
  const [clearLogo, setClearLogo] = useState(false);

  const [defaultLocale, setDefaultLocale] = useState('en');
  const [visibilityHours, setVisibilityHours] = useState(72);
  const [locationPrecisionM, setLocationPrecisionM] = useState(200);
  const [showPod, setShowPod] = useState(true);
  const [showVehicleApprox, setShowVehicleApprox] = useState(true);
  const [showCustomerName, setShowCustomerName] = useState(true);
  const [showEtaWindow, setShowEtaWindow] = useState(true);

  const disabled = !allowAdmin || busy;

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await api.listOrgs();
      const me = await api.me().catch(() => null);
      const tid =
        me && typeof me === 'object' && 'tenantId' in me
          ? String((me as { tenantId?: string }).tenantId || '')
          : '';
      const match =
        (res.items || []).find((o) => o.id === tid) || (res.items || [])[0] || null;
      if (!match) {
        setError(t('orgSettings.noOrg'));
        return;
      }
      setOrgId(match.id);
      setPlan(match.plan || '');
      setName(match.name || '');
      setReportHeader(match.reportHeader || '');
      setReportFooter(match.reportFooter || '');
      setHasLogo(Boolean(match.hasLogo));
      setLogoFile(null);
      setClearLogo(false);

      if (portalEnabled) {
        try {
          const portal = await api.getPortalSettings();
          setDefaultLocale(portal.defaultLocale || 'en');
          setVisibilityHours(portal.visibilityHours ?? 72);
          setLocationPrecisionM(portal.locationPrecisionM ?? 200);
          setShowPod(portal.showPod !== false);
          setShowVehicleApprox(portal.showVehicleApprox !== false);
          setShowCustomerName(portal.showCustomerName !== false);
          setShowEtaWindow(portal.showEtaWindow !== false);
        } catch {
          /* defaults already set */
        }
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setLoading(false);
    }
  }, [portalEnabled, t]);

  useEffect(() => {
    void load();
  }, [load]);

  const handleSave = async () => {
    if (!allowAdmin) return;
    const trimmed = name.trim();
    if (!trimmed) {
      setError(t('orgSettings.nameRequired'));
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const patchBody: {
        name: string;
        updateBranding?: boolean;
        reportHeader?: string;
        reportFooter?: string;
      } = { name: trimmed };
      if (brandingEnabled) {
        patchBody.updateBranding = true;
        patchBody.reportHeader = reportHeader;
        patchBody.reportFooter = reportFooter;
      }
      const updated = await api.patchOrg(patchBody);
      if (brandingEnabled) {
        if (clearLogo) {
          await api.deleteOrgLogo();
          setHasLogo(false);
        } else if (logoFile) {
          await api.uploadOrgLogo(logoFile);
          setHasLogo(true);
        }
      }
      if (portalEnabled) {
        await api.patchPortalSettings({
          defaultLocale,
          visibilityHours,
          locationPrecisionM,
          showPod,
          showVehicleApprox,
          showCustomerName,
          showEtaWindow,
        });
      }
      onOrgUpdated?.({
        id: updated.id,
        name: updated.name,
        plan: updated.plan ?? plan,
      });
      onToast({
        tone: 'success',
        title: t('orgSettings.saved'),
        msg: t('orgSettings.savedMsg'),
      });
      setLogoFile(null);
      setClearLogo(false);
      await load();
    } catch (e) {
      const msg = e instanceof Error ? e.message : String(e);
      setError(msg);
      onToast({ tone: 'danger', title: t('orgSettings.saveFailed'), msg });
    } finally {
      setBusy(false);
    }
  };

  if (loading) {
    return (
      <div className={styles.pageFull}>
        <PageHeader title={t('orgSettings.title')} subtitle={t('orgSettings.subtitle')} />
        <div className={styles.jobsBody}>
          <p className={styles.muted}>{t('orgSettings.loading')}</p>
        </div>
      </div>
    );
  }

  return (
    <div className={styles.pageFull}>
      <PageHeader
        title={t('orgSettings.title')}
        subtitle={
          orgId
            ? t('orgSettings.subtitleWithId', { id: orgId, plan: plan || '—' })
            : t('orgSettings.subtitle')
        }
        actions={
          allowAdmin ? (
            <Button variant="primary" disabled={busy} onClick={() => void handleSave()}>
              {busy ? t('orgSettings.saving') : t('orgSettings.save')}
            </Button>
          ) : undefined
        }
      />
      <div className={styles.jobsBody}>
        <div className={styles.settingsNarrow}>
          {error ? (
            <p className={styles.bannerWarn} role="alert">
              {error}
            </p>
          ) : null}
          {!allowAdmin ? (
            <p className={styles.muted}>{t('orgSettings.readOnly')}</p>
          ) : null}

          <section className={styles.settingsSection}>
            <div className={styles.settingsSectionHead}>
              <h2 className={styles.settingsSectionTitle}>{t('orgSettings.profile')}</h2>
            </div>
            <div className={styles.settingsRows}>
              <SettingsRow
                stacked
                title={t('orgSettings.name')}
                control={
                  <input
                    className={styles.input}
                    value={name}
                    disabled={disabled}
                    onChange={(e) => setName(e.target.value)}
                  />
                }
              />
            </div>
          </section>

          {brandingEnabled ? (
            <section className={styles.settingsSection}>
              <div className={styles.settingsSectionHead}>
                <h2 className={styles.settingsSectionTitle}>{t('orgSettings.branding')}</h2>
                <p className={styles.settingsSectionHint}>{t('orgSettings.brandingHint')}</p>
              </div>
              <div className={styles.settingsRows}>
                <SettingsRow
                  stacked
                  title={t('orgSettings.reportHeader')}
                  control={
                    <textarea
                      className={styles.input}
                      rows={2}
                      value={reportHeader}
                      disabled={disabled}
                      onChange={(e) => setReportHeader(e.target.value)}
                    />
                  }
                />
                <SettingsRow
                  stacked
                  title={t('orgSettings.reportFooter')}
                  control={
                    <textarea
                      className={styles.input}
                      rows={2}
                      value={reportFooter}
                      disabled={disabled}
                      onChange={(e) => setReportFooter(e.target.value)}
                    />
                  }
                />
                <SettingsRow
                  stacked
                  title={hasLogo ? t('orgSettings.replaceLogo') : t('orgSettings.logo')}
                  hint={
                    logoFile
                      ? logoFile.name
                      : hasLogo
                        ? t('orgSettings.keepLogo')
                        : undefined
                  }
                  control={
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      disabled={disabled || clearLogo}
                      onChange={(e) => setLogoFile(e.target.files?.[0] || null)}
                    />
                  }
                />
                {hasLogo ? (
                  <SettingsRow
                    title={t('orgSettings.removeLogo')}
                    control={
                      <ToggleSwitch
                        checked={clearLogo}
                        disabled={disabled}
                        onChange={(on) => {
                          setClearLogo(on);
                          if (on) setLogoFile(null);
                        }}
                        aria-label={t('orgSettings.removeLogo')}
                      />
                    }
                  />
                ) : null}
              </div>
            </section>
          ) : (
            <section className={styles.settingsSection}>
              <div className={styles.settingsSectionHead}>
                <h2 className={styles.settingsSectionTitle}>{t('orgSettings.branding')}</h2>
                <p className={styles.settingsSectionHint}>{t('orgSettings.brandingPlanHint')}</p>
              </div>
              {onOpenBilling ? (
                <div className={styles.settingsUpgrade}>
                  <Button variant="secondary" onClick={onOpenBilling}>
                    {t('orgSettings.openBilling')}
                  </Button>
                </div>
              ) : null}
            </section>
          )}

          {portalEnabled ? (
            <section className={styles.settingsSection}>
              <div className={styles.settingsSectionHead}>
                <h2 className={styles.settingsSectionTitle}>{t('orgSettings.portal')}</h2>
                <p className={styles.settingsSectionHint}>{t('orgSettings.portalHint')}</p>
              </div>
              <div className={styles.settingsRows}>
                <SettingsRow
                  title={t('orgSettings.portalLocale')}
                  control={
                    <select
                      className={styles.select}
                      value={defaultLocale}
                      disabled={disabled}
                      onChange={(e) => setDefaultLocale(e.target.value)}
                    >
                      <option value="en">English</option>
                      <option value="fr">Français</option>
                      <option value="ar">العربية</option>
                    </select>
                  }
                />
                <SettingsRow
                  title={t('orgSettings.visibilityHours')}
                  control={
                    <input
                      className={styles.input}
                      type="number"
                      min={1}
                      max={336}
                      value={visibilityHours}
                      disabled={disabled}
                      onChange={(e) => setVisibilityHours(Number(e.target.value))}
                    />
                  }
                />
                <SettingsRow
                  title={t('orgSettings.precisionM')}
                  control={
                    <input
                      className={styles.input}
                      type="number"
                      min={50}
                      max={1000}
                      value={locationPrecisionM}
                      disabled={disabled}
                      onChange={(e) => setLocationPrecisionM(Number(e.target.value))}
                    />
                  }
                />
                {(
                  [
                    ['showPod', showPod, setShowPod, 'orgSettings.showPod'],
                    [
                      'showVehicleApprox',
                      showVehicleApprox,
                      setShowVehicleApprox,
                      'orgSettings.showVehicle',
                    ],
                    [
                      'showCustomerName',
                      showCustomerName,
                      setShowCustomerName,
                      'orgSettings.showCustomer',
                    ],
                    ['showEtaWindow', showEtaWindow, setShowEtaWindow, 'orgSettings.showEta'],
                  ] as const
                ).map(([key, val, setVal, labelKey]) => (
                  <SettingsRow
                    key={key}
                    title={t(labelKey)}
                    control={
                      <ToggleSwitch
                        checked={val}
                        disabled={disabled}
                        onChange={setVal}
                        aria-label={t(labelKey)}
                      />
                    }
                  />
                ))}
              </div>
            </section>
          ) : (
            <section className={styles.settingsSection}>
              <div className={styles.settingsSectionHead}>
                <h2 className={styles.settingsSectionTitle}>{t('orgSettings.portal')}</h2>
                <p className={styles.settingsSectionHint}>{t('orgSettings.portalPlanHint')}</p>
              </div>
              {onOpenBilling ? (
                <div className={styles.settingsUpgrade}>
                  <Button variant="secondary" onClick={onOpenBilling}>
                    {t('orgSettings.openBilling')}
                  </Button>
                </div>
              ) : null}
            </section>
          )}
        </div>
      </div>
    </div>
  );
}
