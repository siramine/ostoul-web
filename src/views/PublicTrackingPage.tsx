import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { EmptyState } from '../components/ui/EmptyState';
import { api, ApiError } from '../lib/api/client';
import { LocationMap } from './LocationMap';
import { LegalFooter } from './LegalPage';
import styles from './views.module.css';

export interface PublicTrackingPageProps {
  token: string;
}

interface PublicStop {
  seq: number;
  kind: string;
  address?: string;
  status: string;
  etaAt?: string;
  windowEnd?: string;
  hasPod?: boolean;
}

interface PublicView {
  tenantName: string;
  reference: string;
  customerName: string;
  status: string;
  delayNotice?: string;
  etaEarliest?: string;
  etaLatest?: string;
  stops: PublicStop[];
  vehicle?: { lat: number; lng: number; updatedAt?: string };
  podAvailable?: boolean;
  expiresAt: string;
}

const POLL_BASE_MS = 20_000;
const POLL_MAX_MS = 120_000;

function fmt(iso?: string) {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleString();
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

function setRobotsNoIndex(enabled: boolean) {
  if (typeof document === 'undefined') return;
  let meta = document.querySelector('meta[name="robots"]');
  if (enabled) {
    if (!meta) {
      meta = document.createElement('meta');
      meta.setAttribute('name', 'robots');
      document.head.appendChild(meta);
    }
    meta.setAttribute('content', 'noindex, nofollow');
  } else if (meta) {
    meta.remove();
  }
}

export function PublicTrackingPage({ token }: PublicTrackingPageProps) {
  const { t } = useTranslation();
  const [view, setView] = useState<PublicView | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const failStreak = useRef(0);
  const timerRef = useRef<number | null>(null);
  const viewRef = useRef<PublicView | null>(null);

  useEffect(() => {
    setRobotsNoIndex(true);
    return () => setRobotsNoIndex(false);
  }, []);

  useEffect(() => {
    let cancelled = false;
    viewRef.current = null;
    setView(null);
    setError(null);
    setLoading(true);
    failStreak.current = 0;

    const clearTimer = () => {
      if (timerRef.current != null) {
        window.clearTimeout(timerRef.current);
        timerRef.current = null;
      }
    };

    const scheduleNext = (delayMs: number) => {
      clearTimer();
      timerRef.current = window.setTimeout(() => {
        void load();
      }, delayMs);
    };

    const load = async () => {
      try {
        const data = (await api.publicTrack(token)) as unknown as PublicView;
        if (cancelled) return;
        viewRef.current = data;
        setView(data);
        setError(null);
        failStreak.current = 0;
        setLoading(false);
        scheduleNext(POLL_BASE_MS);
      } catch (err) {
        if (cancelled) return;
        failStreak.current += 1;
        const msg =
          err instanceof ApiError
            ? err.message
            : err instanceof Error
              ? err.message
              : t('tracking.loadFailed');
        if (!viewRef.current) {
          setView(null);
        }
        setError(msg);
        setLoading(false);
        scheduleNext(publicTrackBackoffMs(failStreak.current));
      }
    };

    void load();
    return () => {
      cancelled = true;
      clearTimer();
    };
  }, [token, t]);

  if (loading) {
    return (
      <div className={styles.publicTrackPage}>
        <div className={styles.publicTrackPanel}>
          <div className={styles.loginBrand}>
            <OstoulMark />
            <div>
              <h1 className={styles.loginTitle}>Ostoul</h1>
              <p className={styles.loginSubtitle}>{t('tracking.title')}</p>
            </div>
          </div>
          <EmptyState title={t('common.loading')} icon="map" />
          <LegalFooter />
        </div>
      </div>
    );
  }

  if (!view) {
    return (
      <div className={styles.publicTrackPage}>
        <div className={styles.publicTrackPanel}>
          <div className={styles.loginBrand}>
            <OstoulMark />
            <div>
              <h1 className={styles.loginTitle}>Ostoul</h1>
              <p className={styles.loginSubtitle}>{t('tracking.title')}</p>
            </div>
          </div>
          <EmptyState
            title={t('tracking.unavailable')}
            hint={error || t('tracking.expired')}
            icon="map-pin"
          />
          <LegalFooter />
        </div>
      </div>
    );
  }

  return (
    <div className={styles.publicTrackPage}>
      <div className={styles.publicTrackPanel}>
        <div className={styles.loginBrand}>
          <OstoulMark />
          <div>
            <h1 className={styles.loginTitle}>{view.tenantName || 'Ostoul'}</h1>
            <p className={styles.loginSubtitle}>{t('tracking.title')}</p>
          </div>
        </div>
        {error ? (
          <p className={styles.loginError} role="status">
            {t('tracking.refreshError', { message: error })}
          </p>
        ) : null}
        <h2 className={styles.pageTitleSm}>{view.reference || view.customerName}</h2>
        <p className={styles.pageSub}>
          {view.customerName} · {view.status}
        </p>
        {view.delayNotice ? (
          <p className={styles.publicTrackDelay}>{view.delayNotice}</p>
        ) : null}
        {(view.etaEarliest || view.etaLatest) && (
          <p className={styles.muted}>
            {t('tracking.eta')}: {fmt(view.etaEarliest)} – {fmt(view.etaLatest)}
          </p>
        )}
        {view.vehicle &&
        Number.isFinite(view.vehicle.lat) &&
        Number.isFinite(view.vehicle.lng) ? (
          <div className={styles.publicTrackMapBlock}>
            <p className={styles.muted}>
              {t('tracking.location')}
              {view.vehicle.updatedAt
                ? ` · ${t('tracking.locationUpdated', { time: fmt(view.vehicle.updatedAt) })}`
                : ''}
            </p>
            <LocationMap
              height={240}
              className={styles.publicTrackMap}
              points={[
                {
                  id: 'vehicle',
                  lat: view.vehicle.lat,
                  lng: view.vehicle.lng,
                },
              ]}
              zones={[
                {
                  id: 'approx',
                  lat: view.vehicle.lat,
                  lng: view.vehicle.lng,
                  shape: 'circle',
                  radiusM: 200,
                  active: true,
                },
              ]}
              selectedId="vehicle"
              renderPoint={() => (
                <span
                  className={styles.entityLocationDot}
                  style={{ background: 'var(--accent, #1a6b4a)' }}
                  aria-hidden
                />
              )}
            />
          </div>
        ) : null}
        <h3 className={styles.sectionTitle}>{t('tracking.stops')}</h3>
        <ul className={styles.exceptionList}>
          {(view.stops || []).map((s) => (
            <li key={s.seq} className={styles.exceptionItem}>
              <div>
                <strong>
                  #{s.seq} {s.kind}
                </strong>
                <div className={styles.muted}>
                  {s.address || '—'} · {s.status}
                  {s.etaAt ? ` · ${t('tracking.eta')} ${fmt(s.etaAt)}` : ''}
                </div>
              </div>
            </li>
          ))}
        </ul>
        {view.podAvailable ? (
          <div className={styles.publicTrackPodLinks}>
            <a className={styles.linkBtn} href={api.publicTrackPodURL(token, 'photo')}>
              {t('tracking.podPhoto')}
            </a>
            <a className={styles.linkBtn} href={api.publicTrackPodURL(token, 'signature')}>
              {t('tracking.podSignature')}
            </a>
          </div>
        ) : null}
        <LegalFooter />
      </div>
    </div>
  );
}

export function isPublicTrackingPath(pathname: string): string | null {
  const m = pathname.match(/^\/t\/([^/]+)\/?$/);
  return m?.[1] ? decodeURIComponent(m[1]) : null;
}

/** Next poll delay after consecutive failures (exported for tests). */
export function publicTrackBackoffMs(failStreak: number): number {
  if (failStreak <= 0) return POLL_BASE_MS;
  return Math.min(POLL_MAX_MS, POLL_BASE_MS * 2 ** Math.min(failStreak - 1, 3));
}
