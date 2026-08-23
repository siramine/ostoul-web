import { useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Button } from '../components/ui/Button';
import { EmptyState } from '../components/ui/EmptyState';
import { RowActions, type RowAction } from '../components/ui/RowActions';
import { api } from '../lib/api/client';
import { formatDateTime } from '../i18n/format';
import type { AssignmentBlocker, JobRouteIntel } from '../data/types';
import { LocationMap, type LocationMapPoint } from './LocationMap';
import styles from './views.module.css';

export interface JobStopRow {
  id: string;
  seq: number;
  kind: string;
  address: string;
  status: string;
  etaAt?: string;
  windowEnd?: string;
  lat?: number;
  lng?: number;
  hasPod?: boolean;
  photoUrl?: string;
  signatureUrl?: string;
}

export interface JobTimelineEntry {
  id: string;
  type: string;
  at: string;
  actorId?: string;
}

export interface JobAssigneeLocation {
  plate?: string;
  lat: number;
  lng: number;
  color?: string;
  updated?: string;
}

export interface JobDetailViewProps {
  job: {
    id: string;
    reference: string;
    customerName: string;
    priority: string;
    status: string;
    vehicleId?: string;
    driverId?: string;
    vehiclePlate?: string;
    driverName?: string;
    notes?: string;
    assetId?: string;
  };
  stops: JobStopRow[];
  timeline: JobTimelineEntry[];
  messages: Array<{ id: string; body: string; createdAt?: string; direction?: string }>;
  assigneeLocation?: JobAssigneeLocation | null;
  /** OSRM road polyline [lng, lat] when available. */
  routeGeometry?: [number, number][] | null;
  /** COMP-10 dispatch intel from the same route read model. */
  routeIntel?: JobRouteIntel | null;
  allowWrite?: boolean;
  isDriver?: boolean;
  onBack: () => void;
  onAssign?: () => void;
  onStatus?: (status: string) => void;
  onArriveStop?: (stopId: string) => void;
  onCompleteStop?: (stopId: string) => void;
  onSubmitPod?: (stopId: string) => void;
  onSendMessage?: (body: string) => void;
  onAddFuel?: () => void;
  onEdit?: () => void;
  onShowOnMap?: () => void;
  onShareTracking?: () => void;
  onSubmitDvir?: () => void;
  onOpenVehicle?: () => void;
  onOpenDriver?: () => void;
  onOpenAsset?: () => void;
  onTrackingLinksChanged?: () => void;
  trackingLinks?: Array<{
    id: string;
    label?: string;
    expiresAt?: string;
    revokedAt?: string;
    locationPrecisionM?: number;
    visibilityHours?: number;
    urlPath?: string;
  }>;
  onRevokeTrackingLink?: (id: string) => void;
  onCopyTrackingLink?: (url: string) => void;
  /** Share analytics entitlement (tracking_links). */
  trackingAnalyticsEnabled?: boolean;
  blockers?: AssignmentBlocker[];
  onOpenBlockingWorkOrder?: (workOrderId: string) => void;
  /** Cold-chain entitlement: show shipment profile + excursion strip (CC3). */
  coldChainEnabled?: boolean;
  /** Called after optimize apply so parent can reload job detail + route. */
  onStopsReordered?: () => void;
};

type ShipmentProfile = {
  id: string;
  name: string;
  description?: string;
  minTempC?: number;
  maxTempC?: number;
  minHumidityPct?: number;
  maxHumidityPct?: number;
  durationSec?: number;
  jobId?: string;
};

type JobExcursion = {
  id: string;
  channelKey: string;
  status: string;
  minObserved?: number;
  maxObserved?: number;
  startedAt: string;
  endedAt?: string;
};

type JobColdChainPayload = {
  jobId?: string;
  vehicleId?: string;
  from?: string;
  to?: string;
  profile?: ShipmentProfile | null;
  excursions?: JobExcursion[];
};

function asNum(v: unknown): number | undefined {
  return typeof v === 'number' && Number.isFinite(v) ? v : undefined;
}

function fmtSetpoint(min?: number, max?: number, unit = '°C'): string {
  if (min == null && max == null) return '—';
  if (min != null && max != null) return `${min}–${max} ${unit}`;
  if (min != null) return `≥ ${min} ${unit}`;
  return `≤ ${max} ${unit}`;
}

function parseProfile(raw: Record<string, unknown> | null | undefined): ShipmentProfile | null {
  if (!raw || typeof raw !== 'object') return null;
  const id = String(raw.id || '');
  if (!id) return null;
  return {
    id,
    name: String(raw.name || id),
    description: raw.description ? String(raw.description) : undefined,
    minTempC: asNum(raw.minTempC),
    maxTempC: asNum(raw.maxTempC),
    minHumidityPct: asNum(raw.minHumidityPct),
    maxHumidityPct: asNum(raw.maxHumidityPct),
    durationSec: asNum(raw.durationSec),
    jobId: raw.jobId ? String(raw.jobId) : undefined,
  };
}

function parseJobColdChain(raw: Record<string, unknown>): JobColdChainPayload {
  const profileRaw = raw.profile as Record<string, unknown> | null | undefined;
  const excursionsRaw = Array.isArray(raw.excursions) ? raw.excursions : [];
  return {
    jobId: raw.jobId ? String(raw.jobId) : undefined,
    vehicleId: raw.vehicleId ? String(raw.vehicleId) : undefined,
    from: raw.from ? String(raw.from) : undefined,
    to: raw.to ? String(raw.to) : undefined,
    profile: parseProfile(profileRaw),
    excursions: excursionsRaw.map((e) => {
      const row = e as Record<string, unknown>;
      return {
        id: String(row.id || ''),
        channelKey: String(row.channelKey || ''),
        status: String(row.status || ''),
        minObserved: asNum(row.minObserved),
        maxObserved: asNum(row.maxObserved),
        startedAt: String(row.startedAt || ''),
        endedAt: row.endedAt ? String(row.endedAt) : undefined,
      };
    }),
  };
}

function stopPinClass(kind: string): string {
  const k = kind.toLowerCase();
  if (k === 'pickup') return styles.jobMapPinPickup;
  if (k === 'delivery') return styles.jobMapPinDelivery;
  return styles.jobMapPinOther;
}

function stopPinLabel(kind: string, seq: number): string {
  const k = kind.toLowerCase();
  if (k === 'pickup') return 'P';
  if (k === 'delivery') return 'D';
  return String(seq + 1);
}

function PodThumb({ url, label }: { url: string; label: string }) {
  const [src, setSrc] = useState<string | null>(null);
  useEffect(() => {
    let revoked: string | null = null;
    let cancelled = false;
    void api
      .fetchAuthenticatedBlob(url)
      .then((objUrl) => {
        if (cancelled) {
          URL.revokeObjectURL(objUrl);
          return;
        }
        revoked = objUrl;
        setSrc(objUrl);
      })
      .catch(() => {
        if (!cancelled) setSrc(null);
      });
    return () => {
      cancelled = true;
      if (revoked) URL.revokeObjectURL(revoked);
    };
  }, [url]);
  if (!src) {
    return <span className={styles.muted}>{label}</span>;
  }
  return (
    <a href={src} download={`${label}.png`} title={label} className={styles.podThumbLink}>
      <img src={src} alt={label} className={styles.podThumb} />
    </a>
  );
}

export function JobDetailView({
  job,
  stops,
  timeline,
  messages,
  assigneeLocation,
  routeGeometry,
  routeIntel,
  allowWrite,
  isDriver,
  onBack,
  onAssign,
  onStatus,
  onArriveStop,
  onCompleteStop,
  onSubmitPod,
  onSendMessage,
  onAddFuel,
  onEdit,
  onShowOnMap,
  onShareTracking,
  onSubmitDvir,
  onOpenVehicle,
  onOpenDriver,
  onOpenAsset,
  trackingLinks,
  onRevokeTrackingLink,
  onCopyTrackingLink,
  trackingAnalyticsEnabled,
  blockers,
  onOpenBlockingWorkOrder,
  coldChainEnabled,
  onStopsReordered,
}: JobDetailViewProps) {
  const { t, i18n } = useTranslation();
  const [ccStrip, setCcStrip] = useState<JobColdChainPayload | null>(null);
  const [ccTemplates, setCcTemplates] = useState<ShipmentProfile[]>([]);
  const [ccLoading, setCcLoading] = useState(false);
  const [ccBusy, setCcBusy] = useState(false);
  const [ccError, setCcError] = useState<string | null>(null);
  const [ccMode, setCcMode] = useState<'pick' | 'create' | null>(null);
  const [ccPickId, setCcPickId] = useState('');
  const [ccCreateName, setCcCreateName] = useState('');
  const [ccMinTemp, setCcMinTemp] = useState('2');
  const [ccMaxTemp, setCcMaxTemp] = useState('8');
  const [optBusy, setOptBusy] = useState(false);
  const [optError, setOptError] = useState<string | null>(null);
  const [optSuggest, setOptSuggest] = useState<{
    suggestedStopIds: string[];
    savings: { durationS: number; distanceM: number };
  } | null>(null);
  const [jobLinkAnalytics, setJobLinkAnalytics] = useState<
    Array<{
      linkId: string;
      label?: string;
      opens: number;
      lastViewedAt?: string;
    }>
  >([]);
  const [jobAnalyticsLoading, setJobAnalyticsLoading] = useState(false);

  useEffect(() => {
    setOptSuggest(null);
    setOptError(null);
  }, [job.id]);

  useEffect(() => {
    if (!trackingAnalyticsEnabled || !job.id) {
      setJobLinkAnalytics([]);
      setJobAnalyticsLoading(false);
      return;
    }
    let cancelled = false;
    setJobAnalyticsLoading(true);
    void api
      .getJobTrackingLinksAnalytics(job.id)
      .then((res) => {
        if (cancelled) return;
        setJobLinkAnalytics(
          (res.links || [])
            .filter((row) => row.linkId)
            .map((row) => ({
              linkId: row.linkId!,
              label: row.label,
              opens: row.opens ?? 0,
              lastViewedAt: row.lastViewedAt,
            })),
        );
      })
      .catch(() => {
        if (!cancelled) setJobLinkAnalytics([]);
      })
      .finally(() => {
        if (!cancelled) setJobAnalyticsLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [job.id, trackingAnalyticsEnabled, trackingLinks?.length]);

  const stopOrderKey = stops.map((s) => `${s.id}:${s.seq}`).join(',');
  useEffect(() => {
    setOptSuggest(null);
  }, [stopOrderKey]);

  const pendingCoordStops = useMemo(
    () =>
      stops.filter(
        (s) =>
          s.status !== 'completed' &&
          s.status !== 'skipped' &&
          s.status !== 'failed' &&
          s.lat != null &&
          s.lng != null &&
          Number.isFinite(s.lat) &&
          Number.isFinite(s.lng),
      ),
    [stops],
  );

  const runSuggestOrder = async () => {
    setOptBusy(true);
    setOptError(null);
    try {
      const res = await api.optimizeJob(job.id);
      setOptSuggest({
        suggestedStopIds: res.suggestedStopIds || [],
        savings: res.savings || { durationS: 0, distanceM: 0 },
      });
    } catch (e) {
      const msg = e instanceof Error ? e.message : t('jobs.suggestOrderFailed');
      setOptError(msg);
      setOptSuggest(null);
    } finally {
      setOptBusy(false);
    }
  };

  const applySuggestOrder = async () => {
    if (!optSuggest) return;
    setOptBusy(true);
    setOptError(null);
    try {
      const key =
        typeof crypto !== 'undefined' && 'randomUUID' in crypto
          ? crypto.randomUUID()
          : `opt-${Date.now()}`;
      await api.applyJobOptimize(job.id, key);
      setOptSuggest(null);
      onStopsReordered?.();
    } catch (e) {
      const msg = e instanceof Error ? e.message : t('jobs.suggestOrderFailed');
      setOptError(msg);
    } finally {
      setOptBusy(false);
    }
  };

  useEffect(() => {
    if (!coldChainEnabled || !job.id) {
      setCcStrip(null);
      return;
    }
    let cancelled = false;
    setCcLoading(true);
    setCcError(null);
    void api
      .getJobColdChain(job.id)
      .then((raw) => {
        if (cancelled) return;
        setCcStrip(parseJobColdChain(raw as Record<string, unknown>));
      })
      .catch((e) => {
        if (cancelled) return;
        setCcError(e instanceof Error ? e.message : t('coldChain.jobStripLoadFailed'));
        setCcStrip(null);
      })
      .finally(() => {
        if (!cancelled) setCcLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [coldChainEnabled, job.id, t]);

  const reloadCcStrip = async () => {
    const raw = await api.getJobColdChain(job.id);
    setCcStrip(parseJobColdChain(raw as Record<string, unknown>));
  };

  const openAttach = async () => {
    setCcMode('pick');
    setCcError(null);
    try {
      const res = await api.listColdChainShipmentProfiles({ templates: true });
      const items = (res.items || [])
        .map((r) => parseProfile(r))
        .filter((p): p is ShipmentProfile => Boolean(p));
      setCcTemplates(items);
      setCcPickId(items[0]?.id || '');
    } catch (e) {
      setCcError(e instanceof Error ? e.message : t('coldChain.jobStripLoadFailed'));
      setCcTemplates([]);
    }
  };

  const linkSelected = async () => {
    if (!ccPickId) return;
    setCcBusy(true);
    setCcError(null);
    try {
      await api.linkJobColdChainProfile(job.id, { profileId: ccPickId });
      await reloadCcStrip();
      setCcMode(null);
    } catch (e) {
      setCcError(e instanceof Error ? e.message : t('coldChain.linkFailed'));
    } finally {
      setCcBusy(false);
    }
  };

  const createAndLink = async () => {
    const name = ccCreateName.trim();
    const min = Number(ccMinTemp);
    const max = Number(ccMaxTemp);
    if (!name || !Number.isFinite(min) || !Number.isFinite(max)) {
      setCcError(t('coldChain.createValidation'));
      return;
    }
    setCcBusy(true);
    setCcError(null);
    try {
      await api.linkJobColdChainProfile(job.id, {
        name,
        minTempC: min,
        maxTempC: max,
      });
      await reloadCcStrip();
      setCcMode(null);
      setCcCreateName('');
    } catch (e) {
      setCcError(e instanceof Error ? e.message : t('coldChain.linkFailed'));
    } finally {
      setCcBusy(false);
    }
  };

  const mapPoints = useMemo(() => {
    const points: Array<LocationMapPoint & { kind: string; seq: number; label: string }> =
      [];
    for (const s of stops) {
      if (
        typeof s.lat === 'number' &&
        typeof s.lng === 'number' &&
        Number.isFinite(s.lat) &&
        Number.isFinite(s.lng) &&
        !(s.lat === 0 && s.lng === 0)
      ) {
        points.push({
          id: `stop:${s.id}`,
          lat: s.lat,
          lng: s.lng,
          kind: s.kind,
          seq: s.seq,
          label: stopPinLabel(s.kind, s.seq),
        });
      }
    }
    if (
      assigneeLocation &&
      Number.isFinite(assigneeLocation.lat) &&
      Number.isFinite(assigneeLocation.lng)
    ) {
      points.push({
        id: 'assignee',
        lat: assigneeLocation.lat,
        lng: assigneeLocation.lng,
        kind: 'assignee',
        seq: -1,
        label: assigneeLocation.plate || 'V',
      });
    }
    return points;
  }, [stops, assigneeLocation]);

  const mapKey = mapPoints.map((p) => p.id).join('|');
  const hasAssigneeOnMap = mapPoints.some((p) => p.id === 'assignee');
  const stopCountOnMap = mapPoints.filter((p) => p.id.startsWith('stop:')).length;

  return (
    <div className={styles.page}>
      <div className={styles.pageHead}>
        <div>
          <button type="button" className={styles.linkBack} onClick={onBack}>
            ← {t('jobs.back')}
          </button>
          <h1 className={styles.pageTitle}>{job.reference}</h1>
          <p className={styles.pageSub}>
            {job.customerName || t('jobs.noCustomer')} · {job.status.replace('_', ' ')} ·{' '}
            {job.priority}
          </p>
        </div>
        <div className={styles.pageActions}>
          {(() => {
            const actions: RowAction[] = [];
            if (allowWrite && !isDriver && onEdit) {
              actions.push({
                id: 'edit',
                label: t('jobs.edit'),
                icon: 'pencil',
                onClick: onEdit,
              });
            }
            if (allowWrite && !isDriver && onAssign && job.status !== 'completed') {
              actions.push({
                id: 'assign',
                label: t('jobs.assign'),
                icon: 'user-plus',
                onClick: onAssign,
              });
            }
            if (allowWrite && onStatus && job.status === 'assigned') {
              actions.push({
                id: 'start',
                label: t('jobs.start'),
                icon: 'play',
                tone: 'accent',
                primary: true,
                onClick: () => onStatus('in_progress'),
              });
            }
            if (allowWrite && onStatus && job.status === 'in_progress') {
              actions.push({
                id: 'complete',
                label: t('jobs.completeJob'),
                icon: 'check',
                tone: 'success',
                onClick: () => onStatus('completed'),
              });
            }
            if (allowWrite && onAddFuel) {
              actions.push({
                id: 'fuel',
                label: t('jobs.logFuel'),
                icon: 'fuel',
                onClick: onAddFuel,
              });
            }
            if (onShowOnMap) {
              actions.push({
                id: 'map',
                label: t('jobs.showOnMap'),
                icon: 'map',
                onClick: onShowOnMap,
              });
            }
            if (allowWrite && !isDriver && onShareTracking) {
              actions.push({
                id: 'share',
                label: t('tracking.share'),
                icon: 'share-2',
                onClick: onShareTracking,
              });
            }
            if (allowWrite && onSubmitDvir) {
              actions.push({
                id: 'dvir',
                label: t('jobs.preTripDvir'),
                icon: 'clipboard-list',
                onClick: onSubmitDvir,
              });
            }
            return <RowActions actions={actions} size="md" />;
          })()}
        </div>
      </div>

      {(blockers?.length ?? 0) > 0 ? (
        <div className={styles.bannerWarn}>
          <strong>{t('jobs.assignmentNotes')}</strong>
          <ul>
            {blockers!.map((b) => (
              <li key={b.code}>
                [{b.severity}] {b.message}
                {b.workOrderId && onOpenBlockingWorkOrder ? (
                  <>
                    {' '}
                    <button
                      type="button"
                      className={styles.linkBtn}
                      onClick={() => onOpenBlockingWorkOrder(b.workOrderId!)}
                    >
                      {b.workOrderId}
                    </button>
                  </>
                ) : null}
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      <section className={`${styles.panel} ${styles.jobMapPanel}`}>
        <div className={styles.jobMapHead}>
          <h2 className={styles.panelTitle}>{t('jobs.routeMap')}</h2>
          <div className={styles.jobMapLegend}>
            <span className={styles.jobMapLegendItem}>
              <span className={`${styles.jobMapPinPickup} ${styles.jobMapLegendPin}`}>
                <span>P</span>
              </span>
              {t('jobs.pickup')}
            </span>
            <span className={styles.jobMapLegendItem}>
              <span className={`${styles.jobMapPinDelivery} ${styles.jobMapLegendPin}`}>
                <span>D</span>
              </span>
              {t('jobs.delivery')}
            </span>
            <span className={styles.jobMapLegendItem}>
              <span
                className={styles.jobMapAssigneeDot}
                style={{ background: assigneeLocation?.color || 'var(--green)' }}
              />
              {t('jobs.legendAssignee')}
              {assigneeLocation?.plate ? ` · ${assigneeLocation.plate}` : ''}
            </span>
            {routeGeometry && routeGeometry.length >= 2 ? (
              <span className={styles.jobMapLegendItem}>{t('jobs.roadPathFreeFlow')}</span>
            ) : null}
          </div>
        </div>
        {mapPoints.length > 0 ? (
          <div className={styles.jobMapCanvas}>
            <LocationMap
              key={mapKey}
              height="100%"
              className={styles.jobMap}
              points={mapPoints}
              route={routeGeometry && routeGeometry.length >= 2 ? routeGeometry : undefined}
              fitPadding={64}
              renderPoint={(point) => {
                if (point.id === 'assignee') {
                  return (
                    <span
                      className={styles.jobMapAssigneeDot}
                      style={{
                        background: assigneeLocation?.color || 'var(--green)',
                      }}
                      title={
                        assigneeLocation?.plate
                          ? `${t('jobs.legendAssignee')} · ${assigneeLocation.plate}`
                          : t('jobs.legendAssignee')
                      }
                      aria-hidden
                    />
                  );
                }
                const stop = mapPoints.find((p) => p.id === point.id);
                const kind = stop?.kind || 'stop';
                const label = stop?.label || '?';
                return (
                  <div
                    className={stopPinClass(kind)}
                    title={`${kind}${stop?.seq != null && stop.seq >= 0 ? ` #${stop.seq + 1}` : ''}`}
                  >
                    <span>{label}</span>
                  </div>
                );
              }}
            />
          </div>
        ) : (
          <div className={styles.jobMapEmpty}>{t('jobs.noMapPositions')}</div>
        )}
        {mapPoints.length > 0 ? (
          <p className={styles.jobMapFoot}>
            {t('jobs.stopCount', { count: stopCountOnMap })}
            {hasAssigneeOnMap
              ? assigneeLocation?.updated
                ? t('jobs.mapFootAssigneeUpdated', { when: assigneeLocation.updated })
                : t('jobs.mapFootAssigneeLive')
              : job.vehicleId
                ? t('jobs.mapFootNoPosition')
                : t('jobs.mapFootNoVehicle')}
          </p>
        ) : null}
      </section>

      {routeIntel ? (
        <section className={styles.panel} aria-label={t('jobs.intel.title')}>
          <div className={styles.jobMapHead}>
            <h2 className={styles.panelTitle}>{t('jobs.intel.title')}</h2>
          </div>
          <p className={styles.muted}>
            {routeIntel.freeFlow !== false
              ? t('jobs.intel.freeFlowHonesty')
              : t('jobs.intel.freeFlowHonesty')}
            {routeIntel.etaSource
              ? ` · ${t('jobs.intel.etaSource', { source: routeIntel.etaSource })}`
              : ''}
            {routeIntel.distanceM != null && routeIntel.distanceM > 0
              ? ` · ${t('jobs.intel.distance', {
                  km: (routeIntel.distanceM / 1000).toFixed(1),
                  minutes: Math.max(1, Math.round((routeIntel.durationS || 0) / 60)),
                })}`
              : ''}
          </p>
          {routeIntel.options && !routeIntel.options.trafficAwareAvailable ? (
            <p className={styles.muted}>{t('jobs.intel.trafficUnavailable')}</p>
          ) : null}
          {(routeIntel.restrictions || []).filter(
            (r) => r.status === 'warn' || r.status === 'block',
          ).length > 0 ? (
            <ul className={styles.muted} style={{ marginTop: 8 }}>
              {(routeIntel.restrictions || [])
                .filter((r) => r.status === 'warn' || r.status === 'block')
                .map((r) => (
                  <li key={r.code}>
                    {t(`jobs.intel.restriction.${r.code}.${r.status}`, {
                      defaultValue: t('jobs.intel.restrictionFallback', {
                        code: r.code,
                        status: r.status,
                        message: r.message,
                      }),
                    })}
                  </li>
                ))}
            </ul>
          ) : null}
          {(routeIntel.restrictions || []).some(
            (r) =>
              (r.code === 'bridge' || r.code === 'hazmat') && r.status === 'unavailable',
          ) ? (
            <p className={styles.muted}>{t('jobs.intel.bridgeHazmatUnavailable')}</p>
          ) : null}
          {(routeIntel.depots || []).length > 0 ? (
            <div style={{ marginTop: 10 }}>
              <strong>{t('jobs.intel.depots')}</strong>
              <ul className={styles.muted}>
                {(routeIntel.depots || []).slice(0, 5).map((d) => (
                  <li key={d.branchId}>
                    {d.role === 'home' ? t('jobs.intel.depotHome', { name: d.name }) : d.name}
                    {' · '}
                    {t('jobs.intel.depotEta', {
                      minutes: Math.max(1, Math.round(d.durationS / 60)),
                      km: (d.distanceM / 1000).toFixed(1),
                      source: d.etaSource,
                    })}
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
          {routeIntel.profitability &&
          (routeIntel.profitability.status === 'cost_only' ||
            routeIntel.profitability.status === 'margin') ? (
            <p className={styles.muted} style={{ marginTop: 10 }}>
              {routeIntel.profitability.status === 'margin'
                ? t('jobs.intel.profitMargin', {
                    cost: routeIntel.profitability.estimatedCost?.toFixed(0) ?? '—',
                    revenue: routeIntel.profitability.quotedRevenue?.toFixed(0) ?? '—',
                    margin: routeIntel.profitability.margin?.toFixed(0) ?? '—',
                    currency: routeIntel.profitability.currency || 'MAD',
                    km: routeIntel.profitability.distanceKm?.toFixed(1) ?? '—',
                  })
                : t('jobs.intel.profitCost', {
                    cost: routeIntel.profitability.estimatedCost?.toFixed(0) ?? '—',
                    currency: routeIntel.profitability.currency || 'MAD',
                    km: routeIntel.profitability.distanceKm?.toFixed(1) ?? '—',
                  })}
            </p>
          ) : null}
        </section>
      ) : null}

      {coldChainEnabled ? (
        <section className={styles.panel} aria-label={t('coldChain.jobStripTitle')}>
          <div className={styles.jobMapHead}>
            <h2 className={styles.panelTitle}>{t('coldChain.jobStripTitle')}</h2>
            {allowWrite && !isDriver ? (
              <div className={styles.pageActions}>
                <Button type="button" variant="secondary" onClick={() => void openAttach()}>
                  {ccStrip?.profile ? t('coldChain.changeProfile') : t('coldChain.attachProfile')}
                </Button>
              </div>
            ) : null}
          </div>
          {ccLoading ? <p className={styles.muted}>{t('common.loading')}</p> : null}
          {ccError ? <p className={styles.bannerWarn}>{ccError}</p> : null}
          {ccMode === 'pick' ? (
            <div className={styles.inlineForm} style={{ flexWrap: 'wrap', marginBottom: 12 }}>
              {ccTemplates.length > 0 ? (
                <>
                  <select
                    className={styles.search}
                    value={ccPickId}
                    onChange={(e) => setCcPickId(e.target.value)}
                    aria-label={t('coldChain.selectProfile')}
                  >
                    {ccTemplates.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name} ({fmtSetpoint(p.minTempC, p.maxTempC)})
                      </option>
                    ))}
                  </select>
                  <Button type="button" disabled={ccBusy || !ccPickId} onClick={() => void linkSelected()}>
                    {t('coldChain.linkProfile')}
                  </Button>
                </>
              ) : (
                <span className={styles.muted}>{t('coldChain.noTemplates')}</span>
              )}
              <Button
                type="button"
                variant="secondary"
                onClick={() => {
                  setCcMode('create');
                  setCcError(null);
                }}
              >
                {t('coldChain.createProfile')}
              </Button>
              <Button type="button" variant="secondary" onClick={() => setCcMode(null)}>
                {t('common.cancel')}
              </Button>
            </div>
          ) : null}
          {ccMode === 'create' ? (
            <div className={styles.inlineForm} style={{ flexWrap: 'wrap', marginBottom: 12 }}>
              <input
                className={styles.search}
                placeholder={t('coldChain.profileName')}
                value={ccCreateName}
                onChange={(e) => setCcCreateName(e.target.value)}
              />
              <input
                className={styles.search}
                style={{ maxWidth: 96 }}
                type="number"
                step="0.1"
                placeholder={t('coldChain.minTemp')}
                value={ccMinTemp}
                onChange={(e) => setCcMinTemp(e.target.value)}
              />
              <input
                className={styles.search}
                style={{ maxWidth: 96 }}
                type="number"
                step="0.1"
                placeholder={t('coldChain.maxTemp')}
                value={ccMaxTemp}
                onChange={(e) => setCcMaxTemp(e.target.value)}
              />
              <Button type="button" disabled={ccBusy} onClick={() => void createAndLink()}>
                {t('coldChain.createAndLink')}
              </Button>
              <Button type="button" variant="secondary" onClick={() => setCcMode('pick')}>
                {t('common.back')}
              </Button>
            </div>
          ) : null}
          {ccStrip?.profile ? (
            <dl className={styles.dl}>
              <div>
                <dt>{t('coldChain.profile')}</dt>
                <dd>{ccStrip.profile.name}</dd>
              </div>
              <div>
                <dt>{t('coldChain.tempC')}</dt>
                <dd>{fmtSetpoint(ccStrip.profile.minTempC, ccStrip.profile.maxTempC)}</dd>
              </div>
              {ccStrip.profile.minHumidityPct != null || ccStrip.profile.maxHumidityPct != null ? (
                <div>
                  <dt>{t('coldChain.humidity')}</dt>
                  <dd>
                    {fmtSetpoint(
                      ccStrip.profile.minHumidityPct,
                      ccStrip.profile.maxHumidityPct,
                      '%',
                    )}
                  </dd>
                </div>
              ) : null}
              <div>
                <dt>{t('coldChain.jobWindow')}</dt>
                <dd>
                  {ccStrip.from && ccStrip.to
                    ? `${formatDateTime(ccStrip.from, i18n.language)} → ${formatDateTime(ccStrip.to, i18n.language)}`
                    : t('common.emDash')}
                </dd>
              </div>
            </dl>
          ) : !ccLoading && !ccMode ? (
            <EmptyState
              title={t('coldChain.noJobProfile')}
              icon="activity"
              className={styles.sectionEmpty}
            />
          ) : null}
          {ccStrip?.profile ? (
            <div style={{ marginTop: 12 }}>
              <h3 className={styles.panelTitle} style={{ fontSize: '0.95rem' }}>
                {t('coldChain.jobExcursions')}
              </h3>
              {(ccStrip.excursions?.length ?? 0) === 0 ? (
                <p className={styles.muted}>{t('coldChain.noJobExcursions')}</p>
              ) : (
                <ul className={styles.exceptionList}>
                  {(ccStrip.excursions || []).map((ex) => (
                    <li key={ex.id} className={styles.exceptionItem}>
                      <div>
                        <strong>
                          {ex.channelKey} · {ex.status}
                        </strong>
                        <div className={styles.muted}>
                          {ex.startedAt ? formatDateTime(ex.startedAt, i18n.language) : ''}
                          {ex.minObserved != null || ex.maxObserved != null
                            ? ` · ${t('coldChain.observed')}: ${ex.minObserved ?? '—'}–${ex.maxObserved ?? '—'}`
                            : ''}
                        </div>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          ) : null}
        </section>
      ) : null}

      <div className={styles.detailGrid}>
        <section className={styles.panel}>
          <h2 className={styles.panelTitle}>{t('jobs.assignment')}</h2>
          <dl className={styles.dl}>
            <div>
              <dt>{t('jobs.fieldVehicle')}</dt>
              <dd>
                {job.vehiclePlate || job.vehicleId ? (
                  onOpenVehicle ? (
                    <button type="button" className={styles.linkBtn} onClick={onOpenVehicle}>
                      {job.vehiclePlate || job.vehicleId}
                    </button>
                  ) : (
                    job.vehiclePlate || job.vehicleId
                  )
                ) : (
                  t('common.emDash')
                )}
              </dd>
            </div>
            <div>
              <dt>{t('jobs.fieldDriver')}</dt>
              <dd>
                {job.driverName || job.driverId ? (
                  onOpenDriver ? (
                    <button type="button" className={styles.linkBtn} onClick={onOpenDriver}>
                      {job.driverName || job.driverId}
                    </button>
                  ) : (
                    job.driverName || job.driverId
                  )
                ) : (
                  t('common.emDash')
                )}
              </dd>
            </div>
            <div>
              <dt>{t('jobs.fieldTrailer')}</dt>
              <dd>
                {job.assetId ? (
                  onOpenAsset ? (
                    <button type="button" className={styles.linkBtn} onClick={onOpenAsset}>
                      {job.assetId}
                    </button>
                  ) : (
                    job.assetId
                  )
                ) : (
                  t('common.emDash')
                )}
              </dd>
            </div>
            <div>
              <dt>{t('jobs.fieldNotes')}</dt>
              <dd>{job.notes || t('common.emDash')}</dd>
            </div>
          </dl>
        </section>

        <section className={styles.panel}>
          <div className={styles.jobMapHead}>
            <h2 className={styles.panelTitle}>{t('jobs.stops')}</h2>
            {allowWrite &&
            !isDriver &&
            pendingCoordStops.length >= 2 &&
            pendingCoordStops.length <= 12 &&
            job.status !== 'completed' &&
            job.status !== 'cancelled' ? (
              <Button
                type="button"
                variant="secondary"
                disabled={optBusy}
                onClick={() => void runSuggestOrder()}
              >
                {optBusy && !optSuggest ? t('jobs.suggestOrderBusy') : t('jobs.suggestOrder')}
              </Button>
            ) : null}
          </div>
          {optError ? <p className={styles.bannerWarn}>{optError}</p> : null}
          {optSuggest ? (
            <div className={styles.bannerWarn}>
              <p className={styles.muted}>
                {optSuggest.savings.durationS > 1
                  ? t('jobs.suggestOrderSavings', {
                      minutes: Math.max(1, Math.round(optSuggest.savings.durationS / 60)),
                      km: (optSuggest.savings.distanceM / 1000).toFixed(1),
                    })
                  : t('jobs.suggestOrderNoSavings')}
              </p>
              {optSuggest.savings.durationS > 1 ? (
                <div className={styles.pageActions}>
                  <Button
                    type="button"
                    variant="primary"
                    disabled={optBusy}
                    onClick={() => void applySuggestOrder()}
                  >
                    {t('jobs.suggestOrderApply')}
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    disabled={optBusy}
                    onClick={() => setOptSuggest(null)}
                  >
                    {t('jobs.suggestOrderDismiss')}
                  </Button>
                </div>
              ) : (
                <Button type="button" variant="ghost" onClick={() => setOptSuggest(null)}>
                  {t('jobs.suggestOrderDismiss')}
                </Button>
              )}
            </div>
          ) : null}
          {stops.length === 0 ? (
            <EmptyState title={t('jobs.noStops')} icon="map-pin" className={styles.sectionEmpty} />
          ) : (
            <ol className={styles.stopList}>
              {stops.map((s) => (
                <li key={s.id} className={styles.stopItem}>
                  <div>
                    <strong>
                      #{s.seq + 1} {s.kind}
                      {optSuggest && optSuggest.suggestedStopIds.includes(s.id) ? (
                        <span className={styles.muted}>
                          {' '}
                          → #{optSuggest.suggestedStopIds.indexOf(s.id) + 1}
                        </span>
                      ) : null}
                    </strong>
                    <div className={styles.muted}>{s.address || t('jobs.noAddress')}</div>
                    <div className={styles.muted}>
                      {s.status}
                      {s.etaAt
                        ? t('jobs.eta', { when: new Date(s.etaAt).toLocaleString() })
                        : ''}
                      {s.windowEnd
                        ? t('jobs.window', {
                            when: new Date(s.windowEnd).toLocaleString(),
                          })
                        : ''}
                      {s.hasPod ? t('jobs.podOnFile') : ''}
                    </div>
                    {(s.photoUrl || s.signatureUrl) && (
                      <div className={styles.podGallery}>
                        {s.photoUrl ? (
                          <PodThumb url={s.photoUrl} label={t('jobs.photo')} />
                        ) : null}
                        {s.signatureUrl ? (
                          <PodThumb url={s.signatureUrl} label={t('jobs.signature')} />
                        ) : null}
                      </div>
                    )}
                  </div>
                  <div className={styles.stopActions}>
                    {(() => {
                      const actions: RowAction[] = [];
                      if (allowWrite && onArriveStop && s.status === 'pending') {
                        actions.push({
                          id: 'arrive',
                          label: 'Arrive',
                          icon: 'log-in',
                          onClick: () => onArriveStop(s.id),
                        });
                      }
                      if (
                        allowWrite &&
                        onSubmitPod &&
                        s.kind === 'delivery' &&
                        s.status !== 'completed'
                      ) {
                        actions.push({
                          id: 'pod',
                          label: 'POD',
                          icon: 'clipboard-list',
                          tone: 'accent',
                          onClick: () => onSubmitPod(s.id),
                        });
                      }
                      if (
                        allowWrite &&
                        onCompleteStop &&
                        s.kind !== 'delivery' &&
                        s.status !== 'completed' &&
                        s.status !== 'skipped'
                      ) {
                        actions.push({
                          id: 'complete',
                          label: 'Complete',
                          icon: 'check',
                          tone: 'success',
                          onClick: () => onCompleteStop(s.id),
                        });
                      }
                      return actions.length > 0 ? <RowActions actions={actions} /> : null;
                    })()}
                  </div>
                </li>
              ))}
            </ol>
          )}
        </section>

        <section className={styles.panel}>
          <h2 className={styles.panelTitle}>{t('tracking.links')}</h2>
          {(trackingLinks?.length ?? 0) === 0 ? (
            <EmptyState title={t('tracking.empty')} icon="map" className={styles.sectionEmpty} />
          ) : (
            <ul className={styles.exceptionList}>
              {(trackingLinks || []).map((link) => {
                const revoked = Boolean(link.revokedAt);
                const expired =
                  link.expiresAt && new Date(link.expiresAt).getTime() < Date.now();
                const url = link.urlPath
                  ? `${window.location.origin}${link.urlPath}`
                  : undefined;
                return (
                  <li key={link.id} className={styles.exceptionItem}>
                    <div>
                      <strong>{link.label || link.id}</strong>
                      <div className={styles.muted}>
                        {revoked
                          ? t('tracking.revoked')
                          : expired
                            ? t('tracking.expiredStatus')
                            : t('tracking.activeMeta', {
                                m: link.locationPrecisionM ?? 200,
                                h: link.visibilityHours ?? '—',
                              })}
                        {link.expiresAt && !revoked
                          ? ` · ${t('tracking.expires', {
                              when: formatDateTime(link.expiresAt, i18n.language),
                            })}`
                          : ''}
                      </div>
                      {url && !revoked && !expired ? (
                        <div className={styles.muted} style={{ marginTop: 4, wordBreak: 'break-all' }}>
                          {url}
                        </div>
                      ) : null}
                    </div>
                    <div className={styles.stopActions}>
                      {(() => {
                        const actions: RowAction[] = [];
                        if (url && !revoked && !expired) {
                          actions.push({
                            id: 'copy',
                            label: t('tracking.copy'),
                            icon: 'copy',
                            onClick: () => {
                              void navigator.clipboard?.writeText(url).catch(() => undefined);
                              onCopyTrackingLink?.(url);
                            },
                          });
                          actions.push({
                            id: 'open',
                            label: t('tracking.open'),
                            icon: 'external-link',
                            tone: 'accent',
                            onClick: () => window.open(url, '_blank', 'noopener,noreferrer'),
                          });
                        }
                        if (allowWrite && !revoked && !expired && onRevokeTrackingLink) {
                          actions.push({
                            id: 'revoke',
                            label: t('tracking.revoke'),
                            icon: 'ban',
                            tone: 'danger',
                            onClick: () => onRevokeTrackingLink(link.id),
                          });
                        }
                        return actions.length > 0 ? <RowActions actions={actions} /> : null;
                      })()}
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        {trackingAnalyticsEnabled ? (
          <section className={styles.panel}>
            <h2 className={styles.panelTitle}>{t('tracking.shareAnalyticsTitle')}</h2>
            {jobAnalyticsLoading ? (
              <p className={styles.muted}>{t('tracking.shareAnalyticsLoading')}</p>
            ) : jobLinkAnalytics.length === 0 ? (
              <p className={styles.muted}>{t('tracking.shareAnalyticsNoViews')}</p>
            ) : (
              <ul className={styles.exceptionList}>
                {jobLinkAnalytics.map((row) => {
                  const link = (trackingLinks || []).find((l) => l.id === row.linkId);
                  const label = row.label || link?.label || row.linkId;
                  return (
                    <li key={row.linkId} className={styles.exceptionItem}>
                      <div>
                        <strong>{label}</strong>
                        <div className={styles.muted}>
                          {t('tracking.opens', { count: row.opens })}
                          {row.lastViewedAt
                            ? ` · ${t('tracking.shareAnalyticsLastViewed', {
                                when: formatDateTime(row.lastViewedAt, i18n.language),
                              })}`
                            : ` · ${t('tracking.shareAnalyticsNeverViewed')}`}
                        </div>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
            <p className={styles.mutedNote} style={{ marginTop: 10, marginBottom: 0 }}>
              {t('tracking.shareAnalyticsHonesty')}
            </p>
          </section>
        ) : null}

        <section className={styles.panel}>
          <h2 className={styles.panelTitle}>{t('jobs.timeline')}</h2>
          {timeline.length === 0 ? (
            <EmptyState title={t('jobs.noEvents')} icon="activity" className={styles.sectionEmpty} />
          ) : (
            <ul className={styles.timeline}>
              {timeline.map((e) => (
                <li key={e.id}>
                  <span className={styles.muted}>
                    {e.at ? new Date(e.at).toLocaleString() : ''}
                  </span>{' '}
                  {e.type}
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className={styles.panel}>
          <h2 className={styles.panelTitle}>{t('jobs.messages')}</h2>
          {messages.length === 0 ? (
            <EmptyState title={t('jobs.noMessages')} icon="bell" className={styles.sectionEmpty} />
          ) : (
            <ul className={styles.timeline}>
              {messages.map((m) => (
                <li key={m.id}>
                  <span className={styles.muted}>{m.direction || 'to_driver'}</span> {m.body}
                </li>
              ))}
            </ul>
          )}
          {allowWrite && onSendMessage ? (
            <form
              className={styles.inlineForm}
              onSubmit={(e) => {
                e.preventDefault();
                const fd = new FormData(e.currentTarget);
                const body = String(fd.get('body') || '').trim();
                if (body) {
                  onSendMessage(body);
                  e.currentTarget.reset();
                }
              }}
            >
              <input name="body" className={styles.search} placeholder={t('jobs.messagePlaceholder')} />
              <Button type="submit" variant="secondary">
                Send
              </Button>
            </form>
          ) : null}
        </section>
      </div>
    </div>
  );
}
