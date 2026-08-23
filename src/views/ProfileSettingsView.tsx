import { useCallback, useEffect, useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Button } from '../components/ui/Button';
import { PageHeader } from '../components/ui/PageHeader';
import { SegmentedControl } from '../components/ui/SegmentedControl';
import { ToggleSwitch } from '../components/ui/ToggleSwitch';
import { api, ApiError } from '../lib/api/client';
import {
  getStoredLocale,
  isAppLocale,
  setAppLocale,
  type AppLocale,
} from '../i18n';
import {
  commitOrgCurrency,
  currencySelectOptions,
  getStoredCurrency,
  isCurrencyCode,
  resolveOrgCurrency,
  setStoredCurrency,
} from '../lib/currency';
import {
  listMapStyleOptions,
  readStoredMapStyleId,
  setStoredMapStyleId,
  type MapStyleId,
} from '../lib/map/config';
import {
  subscribeWebPush,
  unsubscribeWebPush,
  webPushSupported,
} from '../lib/webpush';
import type { Density, ThemeMode } from '../data/types';
import styles from './views.module.css';

export interface ProfileSettingsViewProps {
  theme: ThemeMode;
  density: Density;
  accountLabel?: string;
  notifyEmail: boolean;
  notifyWebPush: boolean;
  emailProvider: boolean;
  webPushProvider: boolean;
  allowAdmin?: boolean;
  orgName?: string;
  onTheme: (theme: ThemeMode) => void;
  onDensity: (density: Density) => void;
  onNotificationPrefs: (prefs: { email: boolean; webpush: boolean }) => void;
  onOrgCurrency?: (currency: string) => void;
  onPrompt: (opts: {
    title: string;
    message?: string;
    placeholder?: string;
    confirmLabel?: string;
  }) => Promise<string | null>;
  onToast: (toast: {
    tone: 'success' | 'danger' | 'info';
    title: string;
    msg: string;
  }) => void;
  onLogout: () => void | Promise<void>;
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

export function ProfileSettingsView({
  theme,
  density,
  accountLabel,
  notifyEmail,
  notifyWebPush,
  emailProvider,
  webPushProvider,
  allowAdmin,
  orgName,
  onTheme,
  onDensity,
  onNotificationPrefs,
  onOrgCurrency,
  onPrompt,
  onToast,
  onLogout,
}: ProfileSettingsViewProps) {
  const { t } = useTranslation();
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [themeVal, setThemeVal] = useState<ThemeMode>(theme);
  const [densityVal, setDensityVal] = useState<Density>(density);
  const [locale, setLocale] = useState<AppLocale>(getStoredLocale());
  const [currency, setCurrency] = useState(getStoredCurrency());
  const [mapStyle, setMapStyle] = useState<MapStyleId>(readStoredMapStyleId());
  const [emailOn, setEmailOn] = useState(notifyEmail);
  const [pushOn, setPushOn] = useState(notifyWebPush);
  const [mfaEnabled, setMfaEnabled] = useState(false);
  const [mfaRequired, setMfaRequired] = useState(false);
  const [vapidPublicKey, setVapidPublicKey] = useState('');
  const [mfaAction, setMfaAction] = useState<'keep' | 'enroll' | 'disable'>('keep');
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [afterSave, setAfterSave] = useState<'save' | 'logout'>('save');

  const mapOpts = listMapStyleOptions().map((o) => ({
    value: o.id,
    label: t(`map.styles.${o.labelKey}`),
  }));

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [orgs, me] = await Promise.all([
        api.listOrgs().catch(() => ({ items: [] as Awaited<ReturnType<typeof api.listOrgs>>['items'] })),
        api.me().catch(() => null),
      ]);
      const tid =
        me && typeof me === 'object' && 'tenantId' in me
          ? String((me as { tenantId?: string }).tenantId || '')
          : '';
      const match =
        (orgs.items || []).find((o) => String(o.id) === tid) || (orgs.items || [])[0] || null;
      if (match) {
        setCurrency(resolveOrgCurrency(String(match.currency || '')));
        setMfaRequired(Boolean(match.mfaRequired));
      }
      if (me) {
        setMfaEnabled(Boolean((me as { mfaEnabled?: boolean }).mfaEnabled));
        setVapidPublicKey(String((me as { vapidPublicKey?: string }).vapidPublicKey || ''));
      }
      setThemeVal(theme);
      setDensityVal(density);
      setLocale(getStoredLocale());
      setMapStyle(readStoredMapStyleId());
      setEmailOn(notifyEmail);
      setPushOn(notifyWebPush);
      setMfaAction('keep');
      setCurrentPassword('');
      setNewPassword('');
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setLoading(false);
    }
  }, [theme, density, notifyEmail, notifyWebPush]);

  useEffect(() => {
    void load();
  }, [load]);

  const handleSave = async () => {
    setBusy(true);
    setError(null);
    try {
      onTheme(themeVal);
      onDensity(densityVal);

      if (isCurrencyCode(currency)) {
        if (allowAdmin && orgName) {
          const updated = await api.patchOrg({
            name: orgName,
            currency,
            ...(allowAdmin ? { mfaRequired } : {}),
          });
          const next = updated.currency || currency;
          commitOrgCurrency(isCurrencyCode(next) ? next : currency);
          onOrgCurrency?.(isCurrencyCode(next) ? next : currency);
        } else if (allowAdmin) {
          commitOrgCurrency(currency);
          onOrgCurrency?.(currency);
        } else {
          setStoredCurrency(currency);
        }
      }

      if (
        mapStyle === 'bright' ||
        mapStyle === 'liberty' ||
        mapStyle === 'positron' ||
        mapStyle === 'dark' ||
        mapStyle === 'fiord' ||
        mapStyle === 'custom'
      ) {
        setStoredMapStyleId(mapStyle);
      }

      if (isAppLocale(locale)) {
        await setAppLocale(locale);
        await api.patchLocale(locale).catch(() => undefined);
      }

      const hadPush = notifyWebPush;
      if (emailOn !== notifyEmail || pushOn !== hadPush) {
        const prefs = await api.updateNotificationPrefs({
          email: emailOn,
          webpush: pushOn,
        });
        onNotificationPrefs({
          email: Boolean(prefs.email),
          webpush: Boolean(prefs.webpush),
        });
      }

      if (pushOn && webPushProvider) {
        if (!webPushSupported()) {
          onToast({
            tone: 'danger',
            title: t('profileSettings.push'),
            msg: t('profileSettings.pushUnsupported'),
          });
        } else {
          try {
            await subscribeWebPush(vapidPublicKey);
          } catch (e) {
            onToast({
              tone: 'danger',
              title: t('profileSettings.push'),
              msg: e instanceof Error ? e.message : t('profileSettings.pushFailed'),
            });
          }
        }
      } else if (!pushOn && hadPush) {
        try {
          await unsubscribeWebPush();
        } catch {
          /* ignore */
        }
      }

      if (currentPassword || newPassword) {
        if (!currentPassword || !newPassword) {
          throw new Error(t('auth.changePassword.bothRequired'));
        }
        if (newPassword.length < 12) {
          throw new Error(t('auth.passwordHint'));
        }
        await api.changePassword({ currentPassword, newPassword });
        onToast({
          tone: 'success',
          title: t('auth.changePassword.title'),
          msg: t('auth.changePassword.success'),
        });
        setCurrentPassword('');
        setNewPassword('');
      }

      if (mfaAction === 'enroll') {
        const setup = await api.mfaTotpSetup();
        const code = await onPrompt({
          title: t('auth.mfa.enrollLead'),
          message: `${t('auth.mfa.scanOrEnter')}\n${setup.secret}`,
          placeholder: t('auth.mfa.code'),
          confirmLabel: t('auth.mfa.verify'),
        });
        if (!code) {
          setBusy(false);
          return;
        }
        const confirmed = await api.mfaTotpConfirm(code.trim());
        const codes = confirmed.backupCodes?.join(', ') || '';
        onToast({
          tone: 'success',
          title: t('auth.mfa.enabled'),
          msg: codes ? `${t('auth.mfa.backupHint')} ${codes}` : t('auth.mfa.enabled'),
        });
        setMfaEnabled(true);
        setMfaAction('keep');
      } else if (mfaAction === 'disable') {
        if (!currentPassword) {
          throw new Error(t('auth.mfa.disableNeedPassword'));
        }
        await api.mfaTotpDisable({ password: currentPassword });
        onToast({
          tone: 'success',
          title: t('auth.mfa.disabled'),
          msg: t('auth.mfa.disabledMsg'),
        });
        setMfaEnabled(false);
        setMfaAction('keep');
        setCurrentPassword('');
      }

      if (afterSave === 'logout') {
        await onLogout();
        return;
      }

      onToast({
        tone: 'success',
        title: t('profileSettings.saved'),
        msg: t('profileSettings.savedMsg'),
      });
      await load();
    } catch (e) {
      const msg =
        e instanceof ApiError ? e.message : e instanceof Error ? e.message : String(e);
      setError(msg);
      onToast({ tone: 'danger', title: t('profileSettings.saveFailed'), msg });
    } finally {
      setBusy(false);
    }
  };

  if (loading) {
    return (
      <div className={styles.pageFull}>
        <PageHeader title={t('profileSettings.title')} subtitle={t('profileSettings.subtitle')} />
        <div className={styles.jobsBody}>
          <p className={styles.muted}>{t('profileSettings.loading')}</p>
        </div>
      </div>
    );
  }

  return (
    <div className={styles.pageFull}>
      <PageHeader
        title={t('profileSettings.title')}
        subtitle={
          accountLabel
            ? t('profileSettings.signedInAs', { account: accountLabel })
            : t('profileSettings.subtitle')
        }
        actions={
          <Button variant="primary" disabled={busy} onClick={() => void handleSave()}>
            {busy ? t('profileSettings.saving') : t('profileSettings.save')}
          </Button>
        }
      />
      <div className={styles.jobsBody}>
        <div className={styles.settingsNarrow}>
          {error ? (
            <p className={styles.bannerWarn} role="alert">
              {error}
            </p>
          ) : null}

          <section className={styles.settingsSection}>
            <div className={styles.settingsSectionHead}>
              <h2 className={styles.settingsSectionTitle}>{t('profileSettings.appearance')}</h2>
            </div>
            <div className={styles.settingsRows}>
              <SettingsRow
                title={t('profileSettings.theme')}
                control={
                  <SegmentedControl
                    aria-label={t('profileSettings.theme')}
                    value={themeVal}
                    onChange={(v) => setThemeVal(v)}
                    options={[
                      { value: 'light', label: t('profileSettings.themeLight') },
                      { value: 'dark', label: t('profileSettings.themeDark') },
                    ]}
                  />
                }
              />
              <SettingsRow
                title={t('profileSettings.density')}
                control={
                  <SegmentedControl
                    aria-label={t('profileSettings.density')}
                    value={densityVal}
                    onChange={(v) => setDensityVal(v)}
                    options={[
                      {
                        value: 'operational',
                        label: t('profileSettings.densityOperational'),
                      },
                      { value: 'calm', label: t('profileSettings.densityCalm') },
                    ]}
                  />
                }
              />
              <SettingsRow
                title={t('profileSettings.language')}
                control={
                  <select
                    className={styles.select}
                    value={locale}
                    disabled={busy}
                    onChange={(e) => setLocale(e.target.value as AppLocale)}
                  >
                    <option value="en">English</option>
                    <option value="fr">Français</option>
                    <option value="ar">العربية</option>
                  </select>
                }
              />
              <SettingsRow
                title={t('profileSettings.mapStyle')}
                control={
                  <select
                    className={styles.select}
                    value={mapStyle}
                    disabled={busy}
                    onChange={(e) => setMapStyle(e.target.value as MapStyleId)}
                  >
                    {mapOpts.map((o) => (
                      <option key={o.value} value={o.value}>
                        {o.label}
                      </option>
                    ))}
                  </select>
                }
              />
              <SettingsRow
                title={t('profileSettings.currency')}
                hint={
                  allowAdmin
                    ? undefined
                    : t('profileSettings.currencyLocalHint', {
                        defaultValue: 'Local display preference until an admin sets org currency.',
                      })
                }
                control={
                  <select
                    className={styles.select}
                    value={currency}
                    disabled={busy}
                    onChange={(e) => setCurrency(e.target.value)}
                  >
                    {currencySelectOptions().map((o) => (
                      <option key={o.value} value={o.value}>
                        {o.label}
                      </option>
                    ))}
                  </select>
                }
              />
            </div>
          </section>

          <section className={styles.settingsSection}>
            <div className={styles.settingsSectionHead}>
              <h2 className={styles.settingsSectionTitle}>{t('profileSettings.notifications')}</h2>
            </div>
            <div className={styles.settingsRows}>
              <SettingsRow
                title={t('profileSettings.email')}
                hint={
                  emailProvider
                    ? undefined
                    : t('profileSettings.emailOnNoSmtp')
                }
                control={
                  <ToggleSwitch
                    checked={emailOn}
                    disabled={busy}
                    onChange={setEmailOn}
                    aria-label={t('profileSettings.email')}
                  />
                }
              />
              <SettingsRow
                title={t('profileSettings.push')}
                hint={
                  webPushProvider
                    ? undefined
                    : t('profileSettings.pushOnNoVapid')
                }
                control={
                  <ToggleSwitch
                    checked={pushOn}
                    disabled={busy}
                    onChange={setPushOn}
                    aria-label={t('profileSettings.push')}
                  />
                }
              />
            </div>
          </section>

          <section className={styles.settingsSection}>
            <div className={styles.settingsSectionHead}>
              <h2 className={styles.settingsSectionTitle}>{t('profileSettings.security')}</h2>
            </div>
            <div className={styles.settingsRows}>
              <SettingsRow
                title={t('profileSettings.mfa')}
                hint={
                  mfaEnabled
                    ? t('profileSettings.mfaKeepOn')
                    : t('profileSettings.mfaKeepOff')
                }
                control={
                  <select
                    className={styles.select}
                    value={mfaAction}
                    disabled={busy}
                    onChange={(e) =>
                      setMfaAction(e.target.value as 'keep' | 'enroll' | 'disable')
                    }
                  >
                    {mfaEnabled ? (
                      <>
                        <option value="keep">{t('profileSettings.mfaKeepOn')}</option>
                        <option value="disable">{t('profileSettings.mfaDisable')}</option>
                      </>
                    ) : (
                      <>
                        <option value="keep">{t('profileSettings.mfaKeepOff')}</option>
                        <option value="enroll">{t('profileSettings.mfaEnroll')}</option>
                      </>
                    )}
                  </select>
                }
              />
              {allowAdmin ? (
                <SettingsRow
                  title={t('profileSettings.mfaRequired')}
                  hint={
                    mfaRequired
                      ? t('profileSettings.mfaRequiredAll')
                      : t('profileSettings.mfaOptional')
                  }
                  control={
                    <ToggleSwitch
                      checked={mfaRequired}
                      disabled={busy}
                      onChange={setMfaRequired}
                      aria-label={t('profileSettings.mfaRequired')}
                    />
                  }
                />
              ) : null}
              <SettingsRow
                stacked
                title={t('profileSettings.currentPassword')}
                hint={t('profileSettings.passwordKeep')}
                control={
                  <input
                    className={styles.input}
                    type="password"
                    autoComplete="current-password"
                    value={currentPassword}
                    disabled={busy}
                    onChange={(e) => setCurrentPassword(e.target.value)}
                  />
                }
              />
              <SettingsRow
                stacked
                title={t('profileSettings.newPassword')}
                hint={t('auth.passwordHint')}
                control={
                  <input
                    className={styles.input}
                    type="password"
                    autoComplete="new-password"
                    value={newPassword}
                    disabled={busy}
                    onChange={(e) => setNewPassword(e.target.value)}
                  />
                }
              />
              <SettingsRow
                title={t('profileSettings.afterSave')}
                control={
                  <select
                    className={styles.select}
                    value={afterSave}
                    disabled={busy}
                    onChange={(e) => setAfterSave(e.target.value as 'save' | 'logout')}
                  >
                    <option value="save">{t('profileSettings.keepSession')}</option>
                    <option value="logout">{t('profileSettings.signOut')}</option>
                  </select>
                }
              />
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
