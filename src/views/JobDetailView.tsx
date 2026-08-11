import { useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Button } from '../components/ui/Button';
import { EmptyState } from '../components/ui/EmptyState';
import { RowActions, type RowAction } from '../components/ui/RowActions';
import { api } from '../lib/api/client';
import { formatDateTime } from '../i18n/format';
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
  blockers?: Array<{ code: string; message: string; severity: string }>;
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
  blockers,
}: JobDetailViewProps) {
  const { t, i18n } = useTranslation();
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
          </div>
        </div>
        {mapPoints.length > 0 ? (
          <div className={styles.jobMapCanvas}>
            <LocationMap
              key={mapKey}
              height="100%"
              className={styles.jobMap}
              points={mapPoints}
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
          <h2 className={styles.panelTitle}>{t('jobs.stops')}</h2>
          {stops.length === 0 ? (
            <EmptyState title={t('jobs.noStops')} icon="map-pin" className={styles.sectionEmpty} />
          ) : (
            <ol className={styles.stopList}>
              {stops.map((s) => (
                <li key={s.id} className={styles.stopItem}>
                  <div>
                    <strong>
                      #{s.seq + 1} {s.kind}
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
