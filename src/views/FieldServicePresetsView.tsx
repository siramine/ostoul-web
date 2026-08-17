import { useCallback, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Button } from '../components/ui/Button';
import { EmptyState } from '../components/ui/EmptyState';
import { Panel } from '../components/ui/Panel';
import { SearchInput } from '../components/ui/SearchInput';
import { Icon } from '../lib/icons';
import { api } from '../lib/api/client';
import styles from './views.module.css';

export interface FieldServicePresetsViewProps {
  planRequired?: boolean;
  onOpenBilling?: () => void;
}

type Preset = {
  id: string;
  name: string;
  industry?: string;
  customerName?: string;
  priority?: string;
  notes?: string;
  branchId?: string;
  slaHours?: number;
  defaultWindowMinutes?: number;
  active?: boolean;
  stops?: { seq?: number; kind?: string; address?: string }[];
};

export function FieldServicePresetsView({
  planRequired,
  onOpenBilling,
}: FieldServicePresetsViewProps) {
  const { t } = useTranslation();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [presets, setPresets] = useState<Preset[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [query, setQuery] = useState('');
  const [creating, setCreating] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    name: '',
    industry: '',
    customerName: '',
    priority: 'Medium',
    slaHours: '4',
    defaultWindowMinutes: '60',
    notes: '',
  });

  const load = useCallback(async () => {
    if (planRequired) {
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const res = await api.listFieldServicePresets();
      const items = (res.items || []) as Preset[];
      setPresets(items);
      setSelectedId((prev) => prev ?? items[0]?.id ?? null);
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
      setPresets([]);
    } finally {
      setLoading(false);
    }
  }, [planRequired]);

  useEffect(() => {
    void load();
  }, [load]);

  const selected = presets.find((p) => p.id === selectedId) ?? null;
  const q = query.toLowerCase().trim();
  const filtered = presets.filter((p) => {
    if (!q) return true;
    return [p.name, p.industry, p.customerName].join(' ').toLowerCase().includes(q);
  });

  const startCreate = () => {
    setCreating(true);
    setSelectedId(null);
    setForm({
      name: '',
      industry: '',
      customerName: '',
      priority: 'Medium',
      slaHours: '4',
      defaultWindowMinutes: '60',
      notes: '',
    });
  };

  const create = async () => {
    if (!form.name.trim()) return;
    setSaving(true);
    setError(null);
    try {
      const created = (await api.createFieldServicePreset({
        name: form.name.trim(),
        industry: form.industry.trim(),
        customerName: form.customerName.trim(),
        priority: form.priority.trim() || 'Medium',
        notes: form.notes.trim(),
        slaHours: Number(form.slaHours) || 0,
        defaultWindowMinutes: Number(form.defaultWindowMinutes) || 0,
      })) as Preset;
      setCreating(false);
      setSelectedId(created.id);
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setSaving(false);
    }
  };

  if (planRequired) {
    return (
      <div className={styles.pageFull}>
        <div className={styles.listPageHeader}>
          <h1 className={styles.pageTitleSm}>{t('fieldService.presetsTitle')}</h1>
          <p className={styles.subtitleSm}>{t('fieldService.subtitle')}</p>
        </div>
        <div className={styles.jobsBody}>
          <EmptyState
            title={t('fieldService.planRequired')}
            hint={t('fieldService.planRequiredHint')}
            icon="clipboard-list"
            action={
              onOpenBilling ? (
                <Button variant="primary" onClick={onOpenBilling}>
                  {t('fieldService.openBilling')}
                </Button>
              ) : null
            }
          />
        </div>
      </div>
    );
  }

  if (!loading && presets.length === 0 && !creating && !query.trim()) {
    return (
      <div className={styles.pageFull}>
        <div className={styles.listPageHeader}>
          <h1 className={styles.pageTitleSm}>{t('fieldService.presetsTitle')}</h1>
          <p className={styles.subtitleSm}>{t('fieldService.subtitle')}</p>
        </div>
        <div className={styles.jobsBody}>
          {error ? <p className={styles.bannerWarn}>{error}</p> : null}
          <EmptyState
            title={t('fieldService.emptyPresets')}
            hint={t('fieldService.emptyPresetsHint')}
            icon="clipboard-list"
            action={
              <Button variant="primary" onClick={startCreate}>
                {t('fieldService.newPreset')}
              </Button>
            }
          />
        </div>
      </div>
    );
  }

  return (
    <div className={styles.pageFull}>
      <div className={styles.listPageHeader}>
        <div
          style={{
            display: 'flex',
            alignItems: 'flex-start',
            justifyContent: 'space-between',
            gap: 16,
            flexWrap: 'wrap',
          }}
        >
          <div>
            <h1 className={styles.pageTitleSm}>{t('fieldService.presetsTitle')}</h1>
            <p className={styles.subtitleSm}>
              {t('fieldService.presetsSubtitle', { count: presets.length })}
            </p>
          </div>
          <Button variant="primary" onClick={startCreate} disabled={creating}>
            <Icon name="plus" size={14} style={{ marginRight: 7 }} />
            {t('fieldService.newPreset')}
          </Button>
        </div>
        <div className={styles.listToolbar}>
          <SearchInput
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t('fieldService.searchPresets')}
            wrapperClassName={styles.listSearch}
          />
          <Button variant="secondary" onClick={() => void load()}>
            {t('fieldService.refresh')}
          </Button>
        </div>
      </div>

      {error ? <p className={styles.bannerWarn}>{error}</p> : null}

      <div className={styles.sitesLayout}>
        <div className={styles.sitesList}>
          <div className={styles.sitesListHead}>
            <span className={styles.sectionTitle}>
              {t('fieldService.presetList', { count: filtered.length })}
            </span>
          </div>
          <div className={styles.sitesListScroll}>
            {loading ? (
              <div className={styles.sitesListEmpty}>{t('fieldService.loading')}</div>
            ) : filtered.length === 0 && !creating ? (
              <div className={styles.sitesListEmpty}>{t('fieldService.emptyPresets')}</div>
            ) : (
              filtered.map((p) => {
                const active = !creating && p.id === selectedId;
                return (
                  <button
                    key={p.id}
                    type="button"
                    className={[styles.sitesListRow, active ? styles.sitesListRowActive : '']
                      .filter(Boolean)
                      .join(' ')}
                    onClick={() => {
                      setCreating(false);
                      setSelectedId(p.id);
                    }}
                    disabled={creating}
                  >
                    <span className={styles.sitesListIcon}>
                      <Icon name="clipboard-list" size={16} />
                    </span>
                    <div className={styles.sitesListBody}>
                      <div className={styles.sitesListTitle}>{p.name}</div>
                      <div className={styles.sitesListSub}>
                        {p.industry || t('fieldService.noIndustry')}
                        {p.slaHours
                          ? ` · ${t('fieldService.slaHoursShort', { hours: p.slaHours })}`
                          : ''}
                      </div>
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </div>

        <div className={styles.sitesMapPane}>
          {creating ? (
            <Panel title={t('fieldService.newPreset')} className={styles.sitesDetailPanel}>
              <div className={styles.inlineFormGrid}>
                <label className={styles.ccField}>
                  <span className={styles.ccFieldLabel}>{t('fieldService.name')}</span>
                  <input
                    className={styles.select}
                    value={form.name}
                    onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                  />
                </label>
                <label className={styles.ccField}>
                  <span className={styles.ccFieldLabel}>{t('fieldService.industry')}</span>
                  <input
                    className={styles.select}
                    value={form.industry}
                    onChange={(e) => setForm((f) => ({ ...f, industry: e.target.value }))}
                    placeholder="hvac, parcel, pharma…"
                  />
                </label>
                <label className={styles.ccField}>
                  <span className={styles.ccFieldLabel}>{t('fieldService.customerName')}</span>
                  <input
                    className={styles.select}
                    value={form.customerName}
                    onChange={(e) => setForm((f) => ({ ...f, customerName: e.target.value }))}
                  />
                </label>
                <label className={styles.ccField}>
                  <span className={styles.ccFieldLabel}>{t('fieldService.priority')}</span>
                  <select
                    className={styles.select}
                    value={form.priority}
                    onChange={(e) => setForm((f) => ({ ...f, priority: e.target.value }))}
                  >
                    <option value="Low">{t('jobs.priorityLow', { defaultValue: 'Low' })}</option>
                    <option value="Medium">{t('jobs.priorityMedium', { defaultValue: 'Medium' })}</option>
                    <option value="High">{t('jobs.priorityHigh', { defaultValue: 'High' })}</option>
                    <option value="Urgent">{t('jobs.priorityUrgent', { defaultValue: 'Urgent' })}</option>
                  </select>
                </label>
                <label className={styles.ccField}>
                  <span className={styles.ccFieldLabel}>{t('fieldService.slaHours')}</span>
                  <input
                    type="number"
                    min={0}
                    className={styles.select}
                    value={form.slaHours}
                    onChange={(e) => setForm((f) => ({ ...f, slaHours: e.target.value }))}
                  />
                </label>
                <label className={styles.ccField}>
                  <span className={styles.ccFieldLabel}>{t('fieldService.windowMinutes')}</span>
                  <input
                    type="number"
                    min={0}
                    className={styles.select}
                    value={form.defaultWindowMinutes}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, defaultWindowMinutes: e.target.value }))
                    }
                  />
                </label>
                <label className={styles.ccField}>
                  <span className={styles.ccFieldLabel}>{t('fieldService.notes')}</span>
                  <textarea
                    className={styles.select}
                    rows={3}
                    value={form.notes}
                    onChange={(e) => setForm((f) => ({ ...f, notes: e.target.value }))}
                  />
                </label>
                <div className={styles.inlineFormActions}>
                  <Button variant="secondary" onClick={() => setCreating(false)} disabled={saving}>
                    {t('fieldService.cancel')}
                  </Button>
                  <Button variant="primary" onClick={() => void create()} disabled={saving}>
                    {saving ? t('fieldService.saving') : t('fieldService.create')}
                  </Button>
                </div>
              </div>
            </Panel>
          ) : selected ? (
            <Panel title={selected.name} className={styles.sitesDetailPanel}>
              <p className={styles.muted}>
                {[
                  selected.industry,
                  selected.priority,
                  selected.active === false ? t('fieldService.inactive') : null,
                ]
                  .filter(Boolean)
                  .join(' · ') || '—'}
              </p>
              <div className={styles.kvGrid}>
                <div className={styles.kvRow}>
                  <span className={styles.kvKey}>{t('fieldService.customerName')}</span>
                  <span className={styles.kvVal}>{selected.customerName || '—'}</span>
                </div>
                <div className={styles.kvRow}>
                  <span className={styles.kvKey}>{t('fieldService.slaHours')}</span>
                  <span className={styles.kvVal}>{selected.slaHours ?? 0}</span>
                </div>
                <div className={styles.kvRow}>
                  <span className={styles.kvKey}>{t('fieldService.windowMinutes')}</span>
                  <span className={styles.kvVal}>{selected.defaultWindowMinutes ?? 0}</span>
                </div>
                <div className={styles.kvRow}>
                  <span className={styles.kvKey}>{t('fieldService.stops')}</span>
                  <span className={styles.kvVal}>{selected.stops?.length ?? 0}</span>
                </div>
                <div className={styles.kvRow}>
                  <span className={styles.kvKey}>{t('fieldService.notes')}</span>
                  <span className={styles.kvVal}>{selected.notes || '—'}</span>
                </div>
              </div>
            </Panel>
          ) : (
            <div className={styles.jobsBody}>
              <EmptyState
                title={t('fieldService.selectPreset')}
                hint={t('fieldService.emptyPresetsHint')}
                icon="clipboard-list"
              />
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
