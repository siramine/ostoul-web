import { useEffect, useId, useState, type FormEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { ApiError, api, setSession } from '../lib/api/client';
import { Button } from '../components/ui/Button';
import { LegalFooter } from './LegalPage';
import styles from './views.module.css';

export type AuthActionMode = 'verify' | 'reset' | 'forgot' | 'accept-invite';

export interface AuthActionPageProps {
  mode: AuthActionMode;
}

function OstoulMark() {
  return (
    <div className={styles.loginMark} aria-hidden>
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9">
        <circle cx="12" cy="12" r="7" />
        <circle cx="12" cy="12" r="2.4" fill="currentColor" stroke="none" />
        <path d="M12 5V2.4" />
      </svg>
    </div>
  );
}

function tokenFromSearch(): string {
  return new URLSearchParams(window.location.search).get('token')?.trim() || '';
}

export function matchAuthPath(pathname: string): AuthActionMode | null {
  const path = pathname.replace(/\/$/, '') || '/';
  if (path === '/auth/forgot') return 'forgot';
  if (path === '/auth/verify') return 'verify';
  if (path === '/auth/reset') return 'reset';
  if (path === '/auth/accept-invite') return 'accept-invite';
  return null;
}

export function AuthActionPage({ mode }: AuthActionPageProps) {
  const { t } = useTranslation();
  const emailId = useId();
  const passwordId = useId();
  const confirmId = useId();
  const nameId = useId();
  const token = tokenFromSearch();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [name, setName] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [verifyState, setVerifyState] = useState<'pending' | 'done' | 'failed'>(
    mode === 'verify' ? 'pending' : 'done',
  );

  useEffect(() => {
    if (mode !== 'verify') return;
    if (!token) {
      setVerifyState('failed');
      setError(t('auth.verify.missingToken'));
      return;
    }
    let cancelled = false;
    setBusy(true);
    void (async () => {
      try {
        await api.verifyEmail({ token });
        if (!cancelled) {
          setVerifyState('done');
          setSuccess(t('auth.verify.success'));
        }
      } catch (err) {
        if (cancelled) return;
        setVerifyState('failed');
        setError(
          err instanceof ApiError
            ? err.message
            : err instanceof Error
              ? err.message
              : t('auth.verify.failed'),
        );
      } finally {
        if (!cancelled) setBusy(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [mode, token, t]);

  const handleForgot = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);
    setBusy(true);
    try {
      await api.forgotPassword({ email: email.trim() });
      setSuccess(t('auth.forgot.sent'));
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : err instanceof Error
            ? err.message
            : t('auth.forgot.failed'),
      );
    } finally {
      setBusy(false);
    }
  };

  const handleReset = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);
    if (!token) {
      setError(t('auth.reset.missingToken'));
      return;
    }
    if (password.length < 12) {
      setError(t('auth.passwordHint'));
      return;
    }
    if (password !== confirmPassword) {
      setError(t('auth.reset.mismatch'));
      return;
    }
    setBusy(true);
    try {
      await api.resetPassword({ token, newPassword: password });
      setSuccess(t('auth.reset.success'));
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : err instanceof Error
            ? err.message
            : t('auth.reset.failed'),
      );
    } finally {
      setBusy(false);
    }
  };

  const handleAcceptInvite = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);
    if (!token) {
      setError(t('auth.invite.missingToken'));
      return;
    }
    if (password.length < 12) {
      setError(t('auth.passwordHint'));
      return;
    }
    if (password !== confirmPassword) {
      setError(t('auth.reset.mismatch'));
      return;
    }
    setBusy(true);
    try {
      const login = await api.acceptInvite({
        token,
        name: name.trim(),
        password,
      });
      if (!login.accessToken || !login.user.tenantId) {
        throw new ApiError(403, t('auth.failed'), 'forbidden');
      }
      setSession(
        login.accessToken,
        login.user.tenantId,
        login.user.email,
        login.refreshToken,
      );
      window.location.assign('/');
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : err instanceof Error
            ? err.message
            : t('auth.invite.failed'),
      );
      setBusy(false);
    }
  };

  const titleKey =
    mode === 'verify'
      ? 'auth.verify.title'
      : mode === 'reset'
        ? 'auth.reset.title'
        : mode === 'forgot'
          ? 'auth.forgot.title'
          : 'auth.invite.title';

  const leadKey =
    mode === 'verify'
      ? verifyState === 'pending'
        ? 'auth.verify.leadPending'
        : verifyState === 'done'
          ? 'auth.verify.leadDone'
          : 'auth.verify.leadFailed'
      : mode === 'reset'
        ? 'auth.reset.lead'
        : mode === 'forgot'
          ? 'auth.forgot.lead'
          : 'auth.invite.lead';

  return (
    <div className={styles.loginPage}>
      <div className={styles.loginPanel}>
        <div className={styles.loginBrand}>
          <OstoulMark />
          <div>
            <h1 className={styles.loginTitle}>Ostoul</h1>
            <p className={styles.loginSubtitle}>{t('auth.subtitle')}</p>
          </div>
        </div>
        <h2 className={styles.loginLead}>{t(titleKey)}</h2>
        <p className={styles.loginHint}>{t(leadKey)}</p>

        {mode === 'verify' ? (
          <>
            {busy && verifyState === 'pending' ? (
              <p className={styles.loginHint}>{t('auth.verify.working')}</p>
            ) : null}
            {success ? (
              <p className={styles.loginSuccess} role="status">
                {success}
              </p>
            ) : null}
            {error ? (
              <p className={styles.loginError} role="alert">
                {error}
              </p>
            ) : null}
            <Button
              type="button"
              variant="primary"
              className={styles.loginSubmit}
              onClick={() => {
                window.location.assign('/');
              }}
            >
              {t('auth.backToSignIn')}
            </Button>
          </>
        ) : null}

        {mode === 'forgot' ? (
          <form className={styles.loginForm} onSubmit={(e) => void handleForgot(e)}>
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
            {error ? (
              <p className={styles.loginError} role="alert">
                {error}
              </p>
            ) : null}
            {success ? (
              <p className={styles.loginSuccess} role="status">
                {success}
              </p>
            ) : null}
            <Button
              type="submit"
              variant="primary"
              className={styles.loginSubmit}
              disabled={busy}
            >
              {busy ? t('auth.forgot.sending') : t('auth.forgot.submit')}
            </Button>
            <Button
              type="button"
              variant="ghost"
              className={styles.loginSubmit}
              disabled={busy}
              onClick={() => {
                window.location.assign('/');
              }}
            >
              {t('auth.backToSignIn')}
            </Button>
          </form>
        ) : null}

        {mode === 'reset' ? (
          <form className={styles.loginForm} onSubmit={(e) => void handleReset(e)}>
            <label className={styles.loginLabel} htmlFor={passwordId}>
              {t('auth.reset.newPassword')}
            </label>
            <input
              id={passwordId}
              className={styles.loginInput}
              type="password"
              autoComplete="new-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              minLength={12}
              disabled={busy || Boolean(success)}
            />
            <label className={styles.loginLabel} htmlFor={confirmId}>
              {t('auth.reset.confirmPassword')}
            </label>
            <input
              id={confirmId}
              className={styles.loginInput}
              type="password"
              autoComplete="new-password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              required
              minLength={12}
              disabled={busy || Boolean(success)}
            />
            <p className={styles.loginHint}>{t('auth.passwordHint')}</p>
            {error ? (
              <p className={styles.loginError} role="alert">
                {error}
              </p>
            ) : null}
            {success ? (
              <p className={styles.loginSuccess} role="status">
                {success}
              </p>
            ) : null}
            <Button
              type="submit"
              variant="primary"
              className={styles.loginSubmit}
              disabled={busy || Boolean(success)}
            >
              {busy ? t('auth.reset.submitting') : t('auth.reset.submit')}
            </Button>
            <Button
              type="button"
              variant="ghost"
              className={styles.loginSubmit}
              disabled={busy}
              onClick={() => {
                window.location.assign('/');
              }}
            >
              {t('auth.backToSignIn')}
            </Button>
          </form>
        ) : null}

        {mode === 'accept-invite' ? (
          <form className={styles.loginForm} onSubmit={(e) => void handleAcceptInvite(e)}>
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
            <label className={styles.loginLabel} htmlFor={passwordId}>
              {t('auth.password')}
            </label>
            <input
              id={passwordId}
              className={styles.loginInput}
              type="password"
              autoComplete="new-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              minLength={12}
              disabled={busy}
            />
            <label className={styles.loginLabel} htmlFor={confirmId}>
              {t('auth.reset.confirmPassword')}
            </label>
            <input
              id={confirmId}
              className={styles.loginInput}
              type="password"
              autoComplete="new-password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              required
              minLength={12}
              disabled={busy}
            />
            <p className={styles.loginHint}>{t('auth.passwordHint')}</p>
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
              {busy ? t('auth.invite.submitting') : t('auth.invite.submit')}
            </Button>
          </form>
        ) : null}
        <LegalFooter />
      </div>
    </div>
  );
}
