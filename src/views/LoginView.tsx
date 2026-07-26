import { useId, useState, type FormEvent } from 'react';
import { ApiError } from '../lib/api/client';
import { Button } from '../components/ui/Button';
import styles from './views.module.css';

export interface LoginViewProps {
  onLogin: (email: string, password: string) => Promise<void>;
}

export function LoginView({ onLogin }: LoginViewProps) {
  const emailId = useId();
  const passwordId = useId();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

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
            : 'Sign-in failed';
      setError(msg);
    } finally {
      setSubmitting(false);
    }
  };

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
            <p className={styles.loginSubtitle}>Fleet Control</p>
          </div>
        </div>
        <p className={styles.loginLead}>Sign in to continue</p>
        <form className={styles.loginForm} onSubmit={(e) => void handleSubmit(e)}>
          <label className={styles.loginLabel} htmlFor={emailId}>
            Email
          </label>
          <input
            id={emailId}
            className={styles.loginInput}
            type="email"
            autoComplete="username"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            disabled={submitting}
          />
          <label className={styles.loginLabel} htmlFor={passwordId}>
            Password
          </label>
          <input
            id={passwordId}
            className={styles.loginInput}
            type="password"
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            disabled={submitting}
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
            disabled={submitting}
          >
            {submitting ? 'Signing in…' : 'Sign in'}
          </Button>
        </form>
      </div>
    </div>
  );
}
