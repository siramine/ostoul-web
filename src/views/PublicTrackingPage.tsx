import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { api } from '../lib/api/client';
import { LocationMap } from './LocationMap';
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

function fmt(iso?: string) {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleString();
}

export function PublicTrackingPage({ token }: PublicTrackingPageProps) {
  const { t } = useTranslation();
  const [view, setView] = useState<PublicView | null>(null);
  const [error, setError] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      try {
        const data = (await api.publicTrack(token)) as unknown as PublicView;
        if (!cancelled) {
          setView(data);
          setError(false);
        }
      } catch {
        if (!cancelled) setError(true);
      } finally {
        if (!cancelled) setLoading(false);
      }
    };
    void load();
    const id = window.setInterval(() => void load(), 20000);
    return () => {
      cancelled = true;
      window.clearInterval(id);
    };
  }, [token]);

  if (loading) {
    return (
      <div className={styles.loginPage}>
        <p className={styles.muted}>{t('common.loading')}</p>
      </div>
    );
  }

  if (error || !view) {
    return (
      <div className={styles.loginPage}>
        <div className={styles.loginPanel}>
          <h1 className={styles.pageTitle}>{t('tracking.title')}</h1>
          <p className={styles.pageSub}>{t('tracking.expired')}</p>
        </div>
      </div>
    );
  }

  return (
    <div className={styles.loginPage}>
      <div className={styles.loginPanel} style={{ maxWidth: 640, width: '100%' }}>
        <div className={styles.loginBrand}>
          <strong>{view.tenantName || 'Ostoul'}</strong>
          <span>{t('tracking.title')}</span>
        </div>
        <h1 className={styles.pageTitleSm}>{view.reference || view.customerName}</h1>
        <p className={styles.pageSub}>
          {view.customerName} · {view.status}
        </p>
        {view.delayNotice ? (
          <p style={{ color: 'var(--amber)', marginTop: 8 }}>{view.delayNotice}</p>
        ) : null}
        {(view.etaEarliest || view.etaLatest) && (
          <p className={styles.muted} style={{ marginTop: 8 }}>
            {t('tracking.eta')}: {fmt(view.etaEarliest)} – {fmt(view.etaLatest)}
          </p>
        )}
        {view.vehicle &&
        Number.isFinite(view.vehicle.lat) &&
        Number.isFinite(view.vehicle.lng) ? (
          <div className={styles.publicTrackMapBlock}>
            <p className={styles.muted} style={{ marginBottom: 8 }}>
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
        <h2 className={styles.sectionTitle} style={{ marginTop: 20 }}>
          {t('tracking.stops')}
        </h2>
        <ul className={styles.exceptionList}>
          {(view.stops || []).map((s) => (
            <li key={s.seq} className={styles.exceptionItem}>
              <div>
                <strong>
                  #{s.seq} {s.kind}
                </strong>
                <div className={styles.muted}>
                  {s.address || '—'} · {s.status}
                  {s.etaAt ? ` · ETA ${fmt(s.etaAt)}` : ''}
                </div>
              </div>
            </li>
          ))}
        </ul>
        {view.podAvailable ? (
          <div style={{ marginTop: 16, display: 'flex', gap: 8 }}>
            <a className={styles.linkBtn} href={api.publicTrackPodURL(token, 'photo')}>
              POD photo
            </a>
            <a className={styles.linkBtn} href={api.publicTrackPodURL(token, 'signature')}>
              Signature
            </a>
          </div>
        ) : null}
      </div>
    </div>
  );
}

export function isPublicTrackingPath(pathname: string): string | null {
  const m = pathname.match(/^\/t\/([^/]+)\/?$/);
  return m?.[1] ? decodeURIComponent(m[1]) : null;
}
