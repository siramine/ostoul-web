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

export interface JobTemplateEditorOption {
  id: string;
  label: string;
}

export interface JobTemplateEditorInitial {
  name?: string;
  customerName?: string;
  priority?: string;
  notes?: string;
  branchId?: string;
  requiredPayloadKg?: number | string;
  requiredLicenseClass?: string;
  active?: boolean;
  stops?: JobStopDraft[];
}

export interface JobTemplateEditorViewProps {
  mode: 'create' | 'edit';
  templateId?: string;
  initial?: JobTemplateEditorInitial | null;
  loading?: boolean;
  busy?: boolean;
  error?: string | null;
  branches?: JobTemplateEditorOption[];
  onCancel: () => void;
  onSave: (payload: {
    name: string;
    customerName: string;
    priority: string;
    notes: string;
    branchId: string;
    requiredPayloadKg: number | undefined;
    requiredLicenseClass: string;
    active: boolean;
    stops: JobStopDraft[];
  }) => void | Promise<void>;
}

const PRIORITIES = ['Low', 'Medium', 'High', 'Critical'] as const;

export function JobTemplateEditorView({
  mode,
  initial,
  loading,
  busy,
  error,
  branches = [],
  onCancel,
  onSave,
}: JobTemplateEditorViewProps) {
  const { t } = useTranslation();
  const [name, setName] = useState('');
  const [customerName, setCustomerName] = useState('');
  const [priority, setPriority] = useState('Medium');
  const [notes, setNotes] = useState('');
  const [branchId, setBranchId] = useState('');
  const [requiredPayloadKg, setRequiredPayloadKg] = useState('');
  const [requiredLicenseClass, setRequiredLicenseClass] = useState('');
  const [active, setActive] = useState(true);
  const [stops, setStops] = useState<JobStopDraft[]>(defaultJobStops);
  const [selectedKey, setSelectedKey] = useState<string | null>(null);
  const [dirty, setDirty] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);

  useEffect(() => {
    if (loading) return;
    if (!initial && mode === 'create') {
      const seeded = defaultJobStops();
      setName('');
      setCustomerName('');
      setPriority('Medium');
      setNotes('');
      setBranchId('');
      setRequiredPayloadKg('');
      setRequiredLicenseClass('');
      setActive(true);
      setStops(seeded);
      setSelectedKey(seeded[0]?.key ?? null);
      setDirty(false);
      return;
    }
    if (!initial) return;
    setName(initial.name || '');
    setCustomerName(initial.customerName || '');
    setPriority(initial.priority || 'Medium');
    setNotes(initial.notes || '');
    setBranchId(initial.branchId || '');
    setRequiredPayloadKg(
      initial.requiredPayloadKg != null && initial.requiredPayloadKg !== ''
        ? String(initial.requiredPayloadKg)
        : '',
    );
    setRequiredLicenseClass(initial.requiredLicenseClass || '');
    setActive(initial.active !== false);
    const nextStops =
      initial.stops && initial.stops.length > 0
        ? initial.stops.map((s) => ({
            ...s,
            key: s.key || s.id || newStopKey(),
            status: s.status || 'pending',
          }))
        : defaultJobStops();
    setStops(nextStops);
    setSelectedKey(nextStops[0]?.key ?? null);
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
    if (stops.length <= 1) {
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
    updateStop(selectedKey, { lat, lng });
  };

  const handleCancel = () => {
    if (dirty && !window.confirm(t('jobTemplates.editor.discardConfirm'))) return;
    onCancel();
  };

  const handleSave = () => {
    setLocalError(null);
    const trimmedName = name.trim();
    if (!trimmedName) {
      setLocalError(t('jobTemplates.editor.nameRequired'));
      return;
    }
    const pinned = stops.filter(
      (s) => s.lat != null && s.lng != null && Number.isFinite(s.lat) && Number.isFinite(s.lng),
    );
    if (pinned.length < 1) {
      setLocalError(t('jobs.editor.needCoords'));
      return;
    }
    const kgRaw = requiredPayloadKg.trim();
    const kg = kgRaw ? Number(kgRaw) : undefined;
    if (kgRaw && (!Number.isFinite(kg) || (kg as number) < 0)) {
      setLocalError(t('jobTemplates.editor.invalidPayload'));
      return;
    }
    void onSave({
      name: trimmedName,
      customerName: customerName.trim(),
      priority,
      notes: notes.trim(),
      branchId: branchId.trim(),
      requiredPayloadKg: kg,
      requiredLicenseClass: requiredLicenseClass.trim(),
      active,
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
            ← {t('jobTemplates.editor.back')}
          </button>
          <h1 className={styles.pageTitle}>
            {mode === 'create'
              ? t('jobTemplates.editor.createTitle')
              : t('jobTemplates.editor.editTitle')}
          </h1>
          <p className={styles.pageSub}>{t('jobTemplates.editor.subtitle')}</p>
        </div>
        <div className={styles.pageActions}>
          <Button type="button" variant="secondary" disabled={busy} onClick={handleCancel}>
            {t('jobTemplates.editor.cancel')}
          </Button>
          <Button type="button" disabled={busy} onClick={handleSave}>
            {busy ? t('jobTemplates.editor.saving') : t('jobTemplates.editor.save')}
          </Button>
        </div>
      </div>

      {(error || localError) && (
        <div className={styles.bannerWarn}>{error || localError}</div>
      )}

      <section className={styles.panel}>
        <h2 className={styles.panelTitle}>{t('jobTemplates.editor.details')}</h2>
        <div className={styles.editorFormGrid}>
          <label className={styles.editorField}>
            <span>{t('jobTemplates.editor.name')}</span>
            <input
              className={styles.input}
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                markDirty();
              }}
              required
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
            <span>
              {t('jobs.editor.customer')}
              <span className={styles.editorOptional}>{t('jobs.editor.optional')}</span>
            </span>
            <input
              className={styles.input}
              value={customerName}
              onChange={(e) => {
                setCustomerName(e.target.value);
                markDirty();
              }}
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
              {t('jobTemplates.editor.branch')}
              <span className={styles.editorOptional}>{t('jobs.editor.optional')}</span>
            </span>
            <select
              className={styles.select}
              value={branchId}
              disabled={busy}
              onChange={(e) => {
                setBranchId(e.target.value);
                markDirty();
              }}
            >
              <option value="">{t('jobTemplates.editor.noBranch')}</option>
              {branches.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.label}
                </option>
              ))}
            </select>
          </label>
          <label className={styles.editorField}>
            <span>{t('jobTemplates.editor.active')}</span>
            <select
              className={styles.select}
              value={active ? 'true' : 'false'}
              disabled={busy}
              onChange={(e) => {
                setActive(e.target.value === 'true');
                markDirty();
              }}
            >
              <option value="true">{t('common.yes')}</option>
              <option value="false">{t('common.no')}</option>
            </select>
          </label>
          <label className={styles.editorField}>
            <span>
              {t('jobTemplates.editor.payloadKg')}
              <span className={styles.editorOptional}>{t('jobs.editor.optional')}</span>
            </span>
            <input
              className={styles.input}
              type="number"
              min={0}
              step="any"
              value={requiredPayloadKg}
              onChange={(e) => {
                setRequiredPayloadKg(e.target.value);
                markDirty();
              }}
            />
          </label>
          <label className={styles.editorField}>
            <span>
              {t('jobTemplates.editor.licenseClass')}
              <span className={styles.editorOptional}>{t('jobs.editor.optional')}</span>
            </span>
            <input
              className={styles.input}
              value={requiredLicenseClass}
              placeholder={t('jobTemplates.editor.licenseHint')}
              onChange={(e) => {
                setRequiredLicenseClass(e.target.value);
                markDirty();
              }}
            />
          </label>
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
