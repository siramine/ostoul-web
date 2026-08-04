import { useEffect, useId, useState, type FormEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { ApiError, api } from '../lib/api/client';
import { Button } from '../components/ui/Button';
import styles from './views.module.css';

export interface LoginViewProps {
  onLogin: (email: string, password: string) => Promise<void>;
  onSsoComplete?: (code: string, state: string) => Promise<void>;
}

export function LoginView({ onLogin, onSsoComplete }: LoginViewProps) {
  const { t } = useTranslation();
  const emailId = useId();
  const passwordId = useId();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [ssoBusy, setSsoBusy] = useState(false);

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
  }, [onSsoComplete]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      await onLogin(email.trim(), password);
    } catch (err) {
      const msg =
        err instanceof ApiError
          ? err.message
          : err instanceof Error
            ? err.message
            : t('auth.failed');
      setError(msg);
    } finally {
      setSubmitting(false);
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
      const redirectUri = `${window.location.origin}/`;
      const start = await api.ssoStart({
        email: trimmed,
        connectionId: disc.connectionId,
        redirectUri,
      });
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

  const busy = submitting || ssoBusy;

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
        <p className={styles.loginLead}>{t('auth.lead')}</p>
        <form className={styles.loginForm} onSubmit={(e) => void handleSubmit(e)}>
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
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            disabled={busy}
          />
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
            {submitting ? t('auth.signingIn') : t('auth.login')}
          </Button>
          <Button
            type="button"
            variant="ghost"
            className={styles.loginSubmit}
            disabled={busy}
            onClick={() => void handleSso()}
          >
            {ssoBusy ? t('auth.ssoBusy') : t('auth.sso')}
          </Button>
        </form>
      </div>
    </div>
  );
}
