import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Button } from '../components/ui/Button';
import {
  JobStopsEditor,
  defaultJobStops,
  isPendingStop,
  newStopKey,
  type JobStopDraft,
} from './JobStopsEditor';
import styles from './views.module.css';

export type JobEditorStopKind = JobStopDraft['kind'];
export type JobEditorStop = JobStopDraft;

export interface JobEditorInitial {
  reference?: string;
  customerName?: string;
  priority?: string;
  notes?: string;
  vehicleId?: string;
  driverId?: string;
  stops?: JobEditorStop[];
}

export interface JobEditorOption {
  id: string;
  label: string;
}

export interface JobEditorViewProps {
  mode: 'create' | 'edit';
  jobId?: string;
  initial?: JobEditorInitial | null;
  loading?: boolean;
  busy?: boolean;
  error?: string | null;
  vehicles?: JobEditorOption[];
  drivers?: JobEditorOption[];
  vehicleDriverById?: Record<string, string>;
  onCancel: () => void;
  onSave: (payload: {
    reference: string;
    customerName: string;
    priority: string;
    notes: string;
    vehicleId: string;
    driverId: string;
    stops: JobEditorStop[];
  }) => void | Promise<void>;
}

const PRIORITIES = ['Low', 'Medium', 'High', 'Critical'] as const;

export function JobEditorView({
  mode,
  initial,
  loading,
  busy,
  error,
  vehicles = [],
  drivers = [],
  vehicleDriverById = {},
  onCancel,
  onSave,
}: JobEditorViewProps) {
  const { t } = useTranslation();
  const [reference, setReference] = useState('');
  const [customerName, setCustomerName] = useState('');
  const [priority, setPriority] = useState('Medium');
  const [notes, setNotes] = useState('');
  const [vehicleId, setVehicleId] = useState('');
  const [driverId, setDriverId] = useState('');
  const [stops, setStops] = useState<JobStopDraft[]>(defaultJobStops);
  const [selectedKey, setSelectedKey] = useState<string | null>(null);
  const [dirty, setDirty] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);

  useEffect(() => {
    if (loading) return;
    if (!initial && mode === 'create') {
      const seeded = defaultJobStops();
      setReference('');
      setCustomerName('');
      setPriority('Medium');
      setNotes('');
      setVehicleId('');
      setDriverId('');
      setStops(seeded);
      setSelectedKey(seeded[0]?.key ?? null);
      setDirty(false);
      return;
    }
    if (!initial) return;
    setReference(initial.reference || '');
    setCustomerName(initial.customerName || '');
    setPriority(initial.priority || 'Medium');
    setNotes(initial.notes || '');
    setVehicleId(initial.vehicleId || '');
    setDriverId(initial.driverId || '');
    const nextStops =
      initial.stops && initial.stops.length > 0
        ? initial.stops.map((s) => ({
            ...s,
            key: s.key || s.id || newStopKey(),
          }))
        : defaultJobStops();
    setStops(nextStops);
    setSelectedKey(
      nextStops.find((s) => isPendingStop(s.status))?.key ?? nextStops[0]?.key ?? null,
    );
    setDirty(false);
  }, [initial, loading, mode]);

  useEffect(() => {
    const onBeforeUnload = (e: BeforeUnloadEvent) => {
      if (!dirty || busy) return;
      e.preventDefault();
      e.returnValue = '';
    };
    window.addEventListener('beforeunload', onBeforeUnload);
    return () => window.removeEventListener('beforeunload', onBeforeUnload);
  }, [dirty, busy]);

  const markDirty = () => setDirty(true);

  const updateStop = (key: string, patch: Partial<JobStopDraft>) => {
    setStops((prev) => prev.map((s) => (s.key === key ? { ...s, ...patch } : s)));
    markDirty();
  };

  const addStop = () => {
    const stop: JobStopDraft = {
      key: newStopKey(),
      kind: 'waypoint',
      address: '',
      status: 'pending',
    };
    setStops((prev) => [...prev, stop]);
    setSelectedKey(stop.key);
    markDirty();
  };

  const removeStop = (key: string) => {
    const target = stops.find((s) => s.key === key);
    if (!target || !isPendingStop(target.status)) return;
    if (stops.filter((s) => isPendingStop(s.status)).length <= 1) {
      setLocalError(t('jobs.editor.minOneStop'));
      return;
    }
    setLocalError(null);
    setStops((prev) => prev.filter((s) => s.key !== key));
    if (selectedKey === key) setSelectedKey(null);
    markDirty();
  };

  const moveStop = (key: string, dir: -1 | 1) => {
    setStops((prev) => {
      const idx = prev.findIndex((s) => s.key === key);
      if (idx < 0) return prev;
      const nextIdx = idx + dir;
      if (nextIdx < 0 || nextIdx >= prev.length) return prev;
      if (!isPendingStop(prev[idx].status) || !isPendingStop(prev[nextIdx].status)) {
        return prev;
      }
      const copy = [...prev];
      const tmp = copy[idx];
      copy[idx] = copy[nextIdx];
      copy[nextIdx] = tmp;
      return copy;
    });
    markDirty();
  };

  const onMapClick = (lat: number, lng: number) => {
    if (!selectedKey) return;
    const selected = stops.find((s) => s.key === selectedKey);
    if (!selected || !isPendingStop(selected.status)) return;
    updateStop(selected.key, { lat, lng });
  };

  const handleCancel = () => {
    if (dirty && !window.confirm(t('jobs.editor.discardConfirm'))) return;
    onCancel();
  };

  const handleSave = () => {
    setLocalError(null);
    const name = customerName.trim();
    if (!name) {
      setLocalError(t('jobs.editor.customerRequired'));
      return;
    }
    const pinned = stops.filter(
      (s) => s.lat != null && s.lng != null && Number.isFinite(s.lat) && Number.isFinite(s.lng),
    );
    if (pinned.length < 1) {
      setLocalError(t('jobs.editor.needCoords'));
      return;
    }
    void onSave({
      reference: reference.trim(),
      customerName: name,
      priority,
      notes: notes.trim(),
      vehicleId: vehicleId.trim(),
      driverId: driverId.trim(),
      stops,
    });
  };

  if (loading) {
    return (
      <div className={styles.page}>
        <p className={styles.muted}>{t('common.loading')}</p>
      </div>
    );
  }

  return (
    <div className={styles.page}>
      <div className={styles.pageHead}>
        <div>
          <button type="button" className={styles.linkBack} onClick={handleCancel}>
            ← {t('jobs.editor.back')}
          </button>
          <h1 className={styles.pageTitle}>
            {mode === 'create' ? t('jobs.editor.createTitle') : t('jobs.editor.editTitle')}
          </h1>
          <p className={styles.pageSub}>{t('jobs.editor.subtitle')}</p>
        </div>
        <div className={styles.pageActions}>
          <Button type="button" variant="secondary" disabled={busy} onClick={handleCancel}>
            {t('jobs.editor.cancel')}
          </Button>
          <Button type="button" disabled={busy} onClick={handleSave}>
            {busy ? t('jobs.editor.saving') : t('jobs.editor.save')}
          </Button>
        </div>
      </div>

      {(error || localError) && (
        <div className={styles.bannerWarn}>{error || localError}</div>
      )}

      <section className={styles.panel}>
        <h2 className={styles.panelTitle}>{t('jobs.editor.details')}</h2>
        <div className={styles.editorFormGrid}>
          <label className={styles.editorField}>
            <span>
              {t('jobs.editor.reference')}
              <span className={styles.editorOptional}>{t('jobs.editor.optional')}</span>
            </span>
            <input
              className={styles.input}
              value={reference}
              onChange={(e) => {
                setReference(e.target.value);
                markDirty();
              }}
              placeholder={t('jobs.editor.referenceHint')}
            />
          </label>
          <label className={styles.editorField}>
            <span>{t('jobs.editor.priority')}</span>
            <select
              className={styles.select}
              value={priority}
              onChange={(e) => {
                setPriority(e.target.value);
                markDirty();
              }}
            >
              {PRIORITIES.map((p) => (
                <option key={p} value={p}>
                  {p}
                </option>
              ))}
            </select>
          </label>
          <label className={`${styles.editorField} ${styles.editorFieldWide}`}>
            <span>{t('jobs.editor.customer')}</span>
            <input
              className={styles.input}
              value={customerName}
              onChange={(e) => {
                setCustomerName(e.target.value);
                markDirty();
              }}
              required
            />
          </label>
          <label className={`${styles.editorField} ${styles.editorFieldWide}`}>
            <span>
              {t('jobs.editor.notes')}
              <span className={styles.editorOptional}>{t('jobs.editor.optional')}</span>
            </span>
            <textarea
              className={styles.input}
              value={notes}
              rows={3}
              onChange={(e) => {
                setNotes(e.target.value);
                markDirty();
              }}
            />
          </label>
          <label className={styles.editorField}>
            <span>
              {t('jobs.editor.vehicle')}
              <span className={styles.editorOptional}>{t('jobs.editor.optional')}</span>
            </span>
            <select
              className={styles.select}
              value={vehicleId}
              disabled={busy}
              onChange={(e) => {
                const next = e.target.value;
                setVehicleId(next);
                const linked = next ? vehicleDriverById[next] : '';
                if (linked) setDriverId(linked);
                markDirty();
              }}
            >
              <option value="">{t('jobs.editor.unassigned')}</option>
              {vehicles.map((v) => (
                <option key={v.id} value={v.id}>
                  {v.label}
                </option>
              ))}
            </select>
          </label>
          <label className={styles.editorField}>
            <span>
              {t('jobs.editor.driver')}
              <span className={styles.editorOptional}>{t('jobs.editor.optional')}</span>
            </span>
            <select
              className={styles.select}
              value={driverId}
              disabled={busy}
              onChange={(e) => {
                setDriverId(e.target.value);
                markDirty();
              }}
            >
              <option value="">{t('jobs.editor.unassigned')}</option>
              {drivers.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.label}
                </option>
              ))}
            </select>
          </label>
          <p className={`${styles.muted} ${styles.editorFieldWide}`} style={{ margin: 0 }}>
            {t('jobs.editor.assignHint')}
          </p>
        </div>
      </section>

      <JobStopsEditor
        stops={stops}
        selectedKey={selectedKey}
        busy={busy}
        onSelect={setSelectedKey}
        onChange={updateStop}
        onAdd={addStop}
        onRemove={removeStop}
        onMove={moveStop}
        onMapClick={onMapClick}
        isEditable={isPendingStop}
      />
    </div>
  );
}
