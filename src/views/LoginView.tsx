import { useEffect, useId, useState, type FormEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { ApiError, EmailVerificationRequiredError, api } from '../lib/api/client';
import {
  isAllowedReturnPath,
  stashReturnUrl,
} from '../lib/auth/returnUrl';
import { isAllowedExternalRedirect } from '../lib/security/redirectHosts';
import { Button } from '../components/ui/Button';
import { LegalFooter } from './LegalPage';
import styles from './views.module.css';

export interface LoginViewProps {
  onLogin: (email: string, password: string) => Promise<void>;
  onSignup?: (input: {
    orgName: string;
    email: string;
    name: string;
    password: string;
    acceptTerms: boolean;
  }) => Promise<void>;
  onSsoComplete?: (code: string, state: string) => Promise<void>;
}

type Mode = 'login' | 'signup';

export function LoginView({ onLogin, onSignup, onSsoComplete }: LoginViewProps) {
  const { t } = useTranslation();
  const emailId = useId();
  const passwordId = useId();
  const orgId = useId();
  const nameId = useId();
  const termsId = useId();
  const [mode, setMode] = useState<Mode>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [orgName, setOrgName] = useState('');
  const [name, setName] = useState('');
  const [acceptTerms, setAcceptTerms] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pendingVerificationEmail, setPendingVerificationEmail] = useState<string | null>(
    null,
  );
  const [resendBusy, setResendBusy] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [ssoBusy, setSsoBusy] = useState(false);

  useEffect(() => {
    const pathWithSearch = `${window.location.pathname}${window.location.search}`;
    const params = new URLSearchParams(window.location.search);
    const hasSsoParams = Boolean(params.get('code') && params.get('state'));
    const isBareRoot =
      window.location.pathname === '/' || window.location.pathname === '';
    if (isAllowedReturnPath(pathWithSearch) && !(isBareRoot && hasSsoParams)) {
      stashReturnUrl(pathWithSearch);
    }
  }, []);

  useEffect(() => {
    if (!onSsoComplete) return;
    const params = new URLSearchParams(window.location.search);
    const code = params.get('code');
    const state = params.get('state');
    if (!code || !state) return;
    let cancelled = false;
    setSsoBusy(true);
    void (async () => {
      try {
        await onSsoComplete(code, state);
        const url = new URL(window.location.href);
        url.searchParams.delete('code');
        url.searchParams.delete('state');
        url.searchParams.delete('session_state');
        url.searchParams.delete('iss');
        window.history.replaceState({}, '', url.pathname + url.search);
      } catch (err) {
        if (cancelled) return;
        const msg =
          err instanceof ApiError
            ? err.message
            : err instanceof Error
              ? err.message
              : t('auth.failed');
        setError(msg);
      } finally {
        if (!cancelled) setSsoBusy(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [onSsoComplete, t]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setPendingVerificationEmail(null);
    setSubmitting(true);
    try {
      if (mode === 'signup') {
        if (!onSignup) {
          setError(t('auth.signupUnavailable'));
          return;
        }
        if (!acceptTerms) {
          setError(t('auth.acceptTermsRequired'));
          return;
        }
        await onSignup({
          orgName: orgName.trim(),
          email: email.trim(),
          name: name.trim(),
          password,
          acceptTerms: true,
        });
      } else {
        await onLogin(email.trim(), password);
      }
    } catch (err) {
      if (err instanceof EmailVerificationRequiredError) {
        setPendingVerificationEmail(err.email);
        setMode('login');
        return;
      }
      const msg =
        err instanceof ApiError
          ? err.message
          : err instanceof Error
            ? err.message
            : mode === 'signup'
              ? t('auth.signupFailed')
              : t('auth.failed');
      setError(msg);
    } finally {
      setSubmitting(false);
    }
  };

  const handleResendVerification = async () => {
    if (!pendingVerificationEmail) return;
    setError(null);
    setResendBusy(true);
    try {
      await api.resendVerification({ email: pendingVerificationEmail });
      setError(null);
    } catch (err) {
      const msg =
        err instanceof ApiError
          ? err.message
          : err instanceof Error
            ? err.message
            : t('auth.verify.resendFailed');
      setError(msg);
    } finally {
      setResendBusy(false);
    }
  };

  const handleSso = async () => {
    setError(null);
    const trimmed = email.trim();
    if (!trimmed) {
      setError(t('auth.ssoNeedEmail'));
      return;
    }
    setSsoBusy(true);
    try {
      const disc = await api.ssoDiscover(trimmed);
      if (!disc.found) {
        setError(t('auth.ssoNotFound'));
        return;
      }
      const pathWithSearch = `${window.location.pathname}${window.location.search}`;
      if (isAllowedReturnPath(pathWithSearch)) {
        stashReturnUrl(pathWithSearch);
      }
      const redirectUri = `${window.location.origin}/`;
      const start = await api.ssoStart({
        email: trimmed,
        connectionId: disc.connectionId,
        redirectUri,
      });
      if (!isAllowedExternalRedirect(start.authorizeUrl, 'sso')) {
        setError(t('auth.ssoRedirectBlocked'));
        return;
      }
      window.location.assign(start.authorizeUrl);
    } catch (err) {
      const msg =
        err instanceof ApiError
          ? err.message
          : err instanceof Error
            ? err.message
            : t('auth.ssoStartFailed');
      setError(msg);
      setSsoBusy(false);
    }
  };

  const busy = submitting || ssoBusy || resendBusy;
  const canSignup = Boolean(onSignup);

  return (
    <div className={styles.loginPage}>
      <div className={styles.loginPanel}>
        <div className={styles.loginBrand}>
          <div className={styles.loginMark} aria-hidden>
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9">
              <circle cx="12" cy="12" r="7" />
              <circle cx="12" cy="12" r="2.4" fill="currentColor" stroke="none" />
              <path d="M12 5V2.4" />
            </svg>
          </div>
          <div>
            <h1 className={styles.loginTitle}>Ostoul</h1>
            <p className={styles.loginSubtitle}>{t('auth.subtitle')}</p>
          </div>
        </div>
        <p className={styles.loginLead}>
          {pendingVerificationEmail
            ? t('auth.verify.checkEmail')
            : mode === 'signup'
              ? t('auth.signupLead')
              : t('auth.lead')}
        </p>
        {pendingVerificationEmail ? (
          <>
            <p className={styles.loginSuccess} role="status">
              {t('auth.verify.checkEmailDetail', { email: pendingVerificationEmail })}
            </p>
            <Button
              type="button"
              variant="ghost"
              className={styles.loginSubmit}
              disabled={busy}
              onClick={() => void handleResendVerification()}
            >
              {resendBusy ? t('auth.verify.resending') : t('auth.verify.resend')}
            </Button>
            <p className={styles.loginSwitch}>
              <button
                type="button"
                className={styles.loginSwitchBtn}
                disabled={busy}
                onClick={() => {
                  setPendingVerificationEmail(null);
                  setError(null);
                }}
              >
                {t('auth.backToSignIn')}
              </button>
            </p>
          </>
        ) : (
        <form className={styles.loginForm} onSubmit={(e) => void handleSubmit(e)}>
          {mode === 'signup' ? (
            <>
              <label className={styles.loginLabel} htmlFor={orgId}>
                {t('auth.orgName')}
              </label>
              <input
                id={orgId}
                className={styles.loginInput}
                type="text"
                autoComplete="organization"
                value={orgName}
                onChange={(e) => setOrgName(e.target.value)}
                required
                disabled={busy}
              />
              <label className={styles.loginLabel} htmlFor={nameId}>
                {t('auth.fullName')}
              </label>
              <input
                id={nameId}
                className={styles.loginInput}
                type="text"
                autoComplete="name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
                disabled={busy}
              />
            </>
          ) : null}
          <label className={styles.loginLabel} htmlFor={emailId}>
            {t('auth.email')}
          </label>
          <input
            id={emailId}
            className={styles.loginInput}
            type="email"
            autoComplete="username"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            disabled={busy}
          />
          <label className={styles.loginLabel} htmlFor={passwordId}>
            {t('auth.password')}
          </label>
          <input
            id={passwordId}
            className={styles.loginInput}
            type="password"
            autoComplete={mode === 'signup' ? 'new-password' : 'current-password'}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            minLength={mode === 'signup' ? 12 : undefined}
            disabled={busy}
          />
          {mode === 'signup' ? (
            <p className={styles.loginHint}>{t('auth.passwordHint')}</p>
          ) : null}
          {mode === 'signup' ? (
            <label className={styles.loginConsent} htmlFor={termsId}>
              <input
                id={termsId}
                type="checkbox"
                checked={acceptTerms}
                onChange={(e) => setAcceptTerms(e.target.checked)}
                required
                disabled={busy}
              />
              <span>
                {t('auth.acceptTermsBefore')}{' '}
                <a className={styles.legalInlineLink} href="/legal/terms" target="_blank" rel="noreferrer">
                  {t('legal.termsLink')}
                </a>{' '}
                {t('auth.acceptTermsMiddle')}{' '}
                <a className={styles.legalInlineLink} href="/legal/privacy" target="_blank" rel="noreferrer">
                  {t('legal.privacyLink')}
                </a>
                {t('auth.acceptTermsAfter')}
              </span>
            </label>
          ) : null}
          {mode === 'login' ? (
            <p className={styles.loginSwitch}>
              <a className={styles.loginSwitchBtn} href="/auth/forgot">
                {t('auth.forgot.link')}
              </a>
            </p>
          ) : null}
          {error ? (
            <p className={styles.loginError} role="alert">
              {error}
            </p>
          ) : null}
          <Button
            type="submit"
            variant="primary"
            className={styles.loginSubmit}
            disabled={busy}
          >
            {mode === 'signup'
              ? submitting
                ? t('auth.creatingAccount')
                : t('auth.createAccount')
              : submitting
                ? t('auth.signingIn')
                : t('auth.login')}
          </Button>
          {mode === 'login' ? (
            <Button
              type="button"
              variant="ghost"
              className={styles.loginSubmit}
              disabled={busy}
              onClick={() => void handleSso()}
            >
              {ssoBusy ? t('auth.ssoBusy') : t('auth.sso')}
            </Button>
          ) : null}
        </form>
        )}
        {canSignup && !pendingVerificationEmail ? (
          <p className={styles.loginSwitch}>
            {mode === 'login' ? (
              <>
                {t('auth.noAccount')}{' '}
                <button
                  type="button"
                  className={styles.loginSwitchBtn}
                  disabled={busy}
                  onClick={() => {
                    setMode('signup');
                    setAcceptTerms(false);
                    setError(null);
                  }}
                >
                  {t('auth.createAccount')}
                </button>
              </>
            ) : (
              <>
                {t('auth.haveAccount')}{' '}
                <button
                  type="button"
                  className={styles.loginSwitchBtn}
                  disabled={busy}
                  onClick={() => {
                    setMode('login');
                    setError(null);
                  }}
                >
                  {t('auth.login')}
                </button>
              </>
            )}
          </p>
        ) : null}
        <LegalFooter />
      </div>
    </div>
  );
}
