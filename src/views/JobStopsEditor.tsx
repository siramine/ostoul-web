import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { Button } from '../components/ui/Button';
import { LocationMap, type LocationMapPoint } from './LocationMap';
import styles from './views.module.css';

export type JobStopKind = 'pickup' | 'delivery' | 'waypoint';

export interface JobStopDraft {
  key: string;
  id?: string;
  kind: JobStopKind;
  address: string;
  lat?: number;
  lng?: number;
  status?: string;
}

export interface JobStopsEditorProps {
  stops: JobStopDraft[];
  selectedKey: string | null;
  busy?: boolean;
  onSelect: (key: string) => void;
  onChange: (key: string, patch: Partial<JobStopDraft>) => void;
  onAdd: () => void;
  onRemove: (key: string) => void;
  onMove: (key: string, dir: -1 | 1) => void;
  onMapClick: (lat: number, lng: number) => void;
  isEditable?: (status?: string) => boolean;
}

function defaultEditable(status?: string): boolean {
  const s = (status || 'pending').toLowerCase();
  return s === 'pending' || s === '';
}

export function JobStopsEditor({
  stops,
  selectedKey,
  busy,
  onSelect,
  onChange,
  onAdd,
  onRemove,
  onMove,
  onMapClick,
  isEditable = defaultEditable,
}: JobStopsEditorProps) {
  const { t } = useTranslation();
  const selected = stops.find((s) => s.key === selectedKey) || null;
  const selectedEditable = selected ? isEditable(selected.status) : false;

  const mapPoints: LocationMapPoint[] = useMemo(
    () =>
      stops
        .filter((s) => s.lat != null && s.lng != null && Number.isFinite(s.lat) && Number.isFinite(s.lng))
        .map((s) => ({ id: s.key, lat: s.lat!, lng: s.lng! })),
    [stops],
  );

  return (
    <section className={`${styles.panel} ${styles.jobMapPanel}`}>
      <div className={styles.jobMapHead}>
        <h2 className={styles.panelTitle}>{t('jobs.editor.stops')}</h2>
        <div className={styles.pageActions}>
          <Button type="button" variant="secondary" disabled={busy} onClick={onAdd}>
            {t('jobs.editor.addStop')}
          </Button>
        </div>
      </div>
      <p className={styles.muted}>{t('jobs.editor.stopsHint')}</p>

      <div className={styles.editorStopsLayout}>
        <ul className={styles.editorStopList}>
          {stops.map((s, idx) => {
            const editable = isEditable(s.status);
            const active = s.key === selectedKey;
            return (
              <li
                key={s.key}
                className={`${styles.editorStopCard}${active ? ` ${styles.editorStopCardActive}` : ''}`}
              >
                <button
                  type="button"
                  className={styles.linkBtn}
                  style={{ fontWeight: 600 }}
                  onClick={() => onSelect(s.key)}
                >
                  #{idx + 1} · {t(`jobs.editor.kind.${s.kind}`)}
                  {!editable ? ` · ${s.status || ''}` : ''}
                </button>
                <div className={styles.editorStopFields}>
                  <label className={styles.editorField}>
                    <span>{t('jobs.editor.kindLabel')}</span>
                    <select
                      className={styles.select}
                      value={s.kind}
                      disabled={!editable || busy}
                      onChange={(e) =>
                        onChange(s.key, { kind: e.target.value as JobStopKind })
                      }
                    >
                      <option value="pickup">{t('jobs.editor.kind.pickup')}</option>
                      <option value="delivery">{t('jobs.editor.kind.delivery')}</option>
                      <option value="waypoint">{t('jobs.editor.kind.waypoint')}</option>
                    </select>
                  </label>
                  <label className={styles.editorField}>
                    <span>{t('jobs.editor.address')}</span>
                    <input
                      className={styles.input}
                      value={s.address}
                      disabled={!editable || busy}
                      placeholder={t('jobs.editor.addressPlaceholder')}
                      onChange={(e) => onChange(s.key, { address: e.target.value })}
                      onFocus={() => onSelect(s.key)}
                    />
                  </label>
                  <span className={styles.muted}>
                    {s.lat != null && s.lng != null
                      ? `${s.lat.toFixed(5)}, ${s.lng.toFixed(5)}`
                      : t('jobs.editor.notPinned')}
                  </span>
                  <div className={styles.editorStopActions}>
                    <Button
                      type="button"
                      variant="secondary"
                      disabled={!editable || busy || idx === 0}
                      onClick={() => onMove(s.key, -1)}
                    >
                      {t('jobs.editor.moveUp')}
                    </Button>
                    <Button
                      type="button"
                      variant="secondary"
                      disabled={!editable || busy || idx === stops.length - 1}
                      onClick={() => onMove(s.key, 1)}
                    >
                      {t('jobs.editor.moveDown')}
                    </Button>
                    <Button
                      type="button"
                      variant="secondary"
                      disabled={!editable || busy}
                      onClick={() => onRemove(s.key)}
                    >
                      {t('jobs.editor.removeStop')}
                    </Button>
                  </div>
                </div>
              </li>
            );
          })}
        </ul>

        <div>
          <p className={styles.muted} style={{ marginBottom: 8 }}>
            {selectedEditable
              ? t('jobs.editor.mapPlaceHint')
              : selected
                ? t('jobs.editor.mapReadOnly')
                : t('jobs.editor.mapSelectStop')}
          </p>
          <div className={styles.jobMapCanvas}>
            <LocationMap
              height="100%"
              className={styles.jobMap}
              points={mapPoints}
              drawMode={selectedEditable ? 'point' : undefined}
              onDrawClick={selectedEditable ? onMapClick : undefined}
              fitPadding={56}
              renderPoint={(point) => {
                const stop = stops.find((s) => s.key === point.id);
                const label =
                  stop?.kind === 'pickup'
                    ? 'P'
                    : stop?.kind === 'delivery'
                      ? 'D'
                      : String(stops.findIndex((s) => s.key === point.id) + 1);
                return (
                  <div
                    className={
                      stop?.kind === 'pickup'
                        ? styles.jobMapPinPickup
                        : stop?.kind === 'delivery'
                          ? styles.jobMapPinDelivery
                          : styles.jobMapPinOther
                    }
                    title={stop?.address || stop?.kind}
                  >
                    <span>{label}</span>
                  </div>
                );
              }}
            />
          </div>
        </div>
      </div>
    </section>
  );
}

export function newStopKey(): string {
  return `local-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

export function defaultJobStops(): JobStopDraft[] {
  return [
    { key: newStopKey(), kind: 'pickup', address: '', status: 'pending' },
    { key: newStopKey(), kind: 'delivery', address: '', status: 'pending' },
  ];
}

export function isPendingStop(status?: string): boolean {
  return defaultEditable(status);
}
