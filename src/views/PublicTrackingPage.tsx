import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { OstoulMark } from '../components/brand/OstoulMark';
import { EmptyState } from '../components/ui/EmptyState';
import { api, ApiError } from '../lib/api/client';
import { setAppLocale, type AppLocale, isAppLocale, hasStoredLocale } from '../i18n';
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
  customerName?: string;
  status: string;
  delayNotice?: string;
  etaEarliest?: string;
  etaLatest?: string;
  stops: PublicStop[];
  vehicle?: { lat: number; lng: number; updatedAt?: string };
  /** OSRM free-flow [[lng,lat],…] snapped to link precision. */
  routeGeometry?: [number, number][];
  routeSource?: string;
  freeFlow?: boolean;
  podAvailable?: boolean;
  expiresAt: string;
  localeDefault?: string;
  branding?: {
    reportHeader?: string;
    reportFooter?: string;
    hasLogo?: boolean;
    logoUrl?: string;
  };
}

const POLL_BASE_MS = 20_000;
const POLL_MAX_MS = 120_000;

const LOCALES: { id: AppLocale; label: string }[] = [
  { id: 'en', label: 'EN' },
  { id: 'fr', label: 'FR' },
  { id: 'ar', label: 'AR' },
];

export function fmtTrackTime(iso: string | undefined, locale: string): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  const lang = locale.startsWith('ar') ? 'ar' : locale.startsWith('fr') ? 'fr' : 'en';
  return d.toLocaleString(lang);
}

export function trackJobStatusLabel(
  status: string,
  t: (key: string, opts?: { defaultValue?: string }) => string,
): string {
  const key = `tracking.status.${status}`;
  return t(key, { defaultValue: status.replace(/_/g, ' ') });
}

export function trackStopKindLabel(
  kind: string,
  t: (key: string, opts?: { defaultValue?: string }) => string,
): string {
  const key = `tracking.stopKind.${kind}`;
  return t(key, { defaultValue: kind.replace(/_/g, ' ') });
}

export function trackStopStatusLabel(
  status: string,
  t: (key: string, opts?: { defaultValue?: string }) => string,
): string {
  const key = `tracking.stopStatus.${status}`;
  return t(key, { defaultValue: status.replace(/_/g, ' ') });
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

function PublicTrackLangSwitch({
  language,
  onChange,
}: {
  language: string;
  onChange: (locale: AppLocale) => void;
}) {
  const current = isAppLocale(language) ? language : 'en';
  return (
    <div className={styles.publicTrackLang} role="group" aria-label="Language">
      {LOCALES.map((loc) => (
        <button
          key={loc.id}
          type="button"
          className={
            current === loc.id
              ? `${styles.publicTrackLangBtn} ${styles.publicTrackLangBtnActive}`
              : styles.publicTrackLangBtn
          }
          onClick={() => onChange(loc.id)}
        >
          {loc.label}
        </button>
      ))}
    </div>
  );
}

export function PublicTrackingPage({ token }: PublicTrackingPageProps) {
  const { t, i18n } = useTranslation();
  const [view, setView] = useState<PublicView | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const failStreak = useRef(0);
  const timerRef = useRef<number | null>(null);
  const viewRef = useRef<PublicView | null>(null);

  const fmt = (iso?: string) => fmtTrackTime(iso, i18n.language);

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
        if (
          !hasStoredLocale() &&
          data.localeDefault &&
          isAppLocale(data.localeDefault) &&
          i18n.language !== data.localeDefault
        ) {
          await setAppLocale(data.localeDefault);
        }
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

  const logoSrc = view?.branding?.hasLogo ? api.publicTrackLogoURL(token) : null;

  const brandHeader = (
    <div className={styles.publicTrackHeader}>
      <div className={styles.loginBrand}>
        {logoSrc ? (
          <img
            src={logoSrc}
            alt=""
            className={styles.publicTrackLogo}
            width={40}
            height={40}
          />
        ) : (
          <OstoulMark size={40} />
        )}
        <div>
          <h1 className={styles.loginTitle}>{view?.tenantName || 'Ostoul'}</h1>
          <p className={styles.loginSubtitle}>
            {view?.branding?.reportHeader || t('tracking.title')}
          </p>
        </div>
      </div>
      <PublicTrackLangSwitch
        language={i18n.language}
        onChange={(locale) => {
          void setAppLocale(locale);
        }}
      />
    </div>
  );

  if (loading) {
    return (
      <div className={styles.publicTrackPage}>
        <div className={styles.publicTrackPanel}>
          {brandHeader}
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
          {brandHeader}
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

  const route =
    Array.isArray(view.routeGeometry) && view.routeGeometry.length >= 2
      ? view.routeGeometry.filter(
          (c): c is [number, number] =>
            Array.isArray(c) && c.length >= 2 && Number.isFinite(c[0]) && Number.isFinite(c[1]),
        )
      : undefined;
  const hasRoute = !!route && route.length >= 2;
  const hasVehicle =
    !!view.vehicle && Number.isFinite(view.vehicle.lat) && Number.isFinite(view.vehicle.lng);
  const showMap = hasVehicle || hasRoute;

  return (
    <div className={styles.publicTrackPage}>
      <div className={styles.publicTrackPanel}>
        {brandHeader}
        {error ? (
          <p className={styles.loginError} role="status">
            {t('tracking.refreshError', { message: error })}
          </p>
        ) : null}
        <h2 className={styles.pageTitleSm}>{view.reference || view.customerName || view.tenantName}</h2>
        <p className={styles.pageSub}>
          {[view.customerName, trackJobStatusLabel(view.status, t)].filter(Boolean).join(' · ')}
        </p>
        {view.delayNotice ? (
          <p className={styles.publicTrackDelay}>{view.delayNotice}</p>
        ) : null}
        {(view.etaEarliest || view.etaLatest) && (
          <p className={styles.muted}>
            {t('tracking.eta')}: {fmt(view.etaEarliest)} – {fmt(view.etaLatest)}
          </p>
        )}
        {showMap ? (
          <div className={styles.publicTrackMapBlock}>
            <p className={styles.muted}>
              {hasVehicle ? t('tracking.location') : t('tracking.route')}
              {hasVehicle && view.vehicle?.updatedAt
                ? ` · ${t('tracking.locationUpdated', { time: fmt(view.vehicle.updatedAt) })}`
                : ''}
            </p>
            {hasRoute || view.freeFlow ? (
              <p className={styles.muted}>{t('tracking.freeFlowRoute')}</p>
            ) : null}
            <LocationMap
              height={240}
              className={styles.publicTrackMap}
              route={hasRoute ? route : undefined}
              points={
                hasVehicle && view.vehicle
                  ? [{ id: 'vehicle', lat: view.vehicle.lat, lng: view.vehicle.lng }]
                  : []
              }
              zones={
                hasVehicle && view.vehicle
                  ? [
                      {
                        id: 'approx',
                        lat: view.vehicle.lat,
                        lng: view.vehicle.lng,
                        shape: 'circle',
                        radiusM: 200,
                        active: true,
                      },
                    ]
                  : []
              }
              selectedId={hasVehicle ? 'vehicle' : null}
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
                  #{s.seq} {trackStopKindLabel(s.kind, t)}
                </strong>
                <div className={styles.muted}>
                  {s.address || '—'} · {trackStopStatusLabel(s.status, t)}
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
        {view.branding?.reportFooter ? (
          <p className={styles.publicTrackBrandFooter}>{view.branding.reportFooter}</p>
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
