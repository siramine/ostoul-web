import { useCallback, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Button } from '../components/ui/Button';
import { EmptyState } from '../components/ui/EmptyState';
import { Panel } from '../components/ui/Panel';
import { SearchInput } from '../components/ui/SearchInput';
import { Icon } from '../lib/icons';
import { api } from '../lib/api/client';
import styles from './views.module.css';

export interface WasteContractsViewProps {
  planRequired?: boolean;
  onOpenBilling?: () => void;
}

type Contract = {
  id: string;
  name: string;
  municipality?: string;
  code?: string;
  reportingPeriod?: string;
  slaNotes?: string;
  startsOn?: string;
  endsOn?: string;
  active?: boolean;
  notes?: string;
};

function dateOnly(v?: string): string {
  if (!v) return '';
  return v.slice(0, 10);
}

export function WasteContractsView({ planRequired, onOpenBilling }: WasteContractsViewProps) {
  const { t } = useTranslation();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [contracts, setContracts] = useState<Contract[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [query, setQuery] = useState('');
  const [creating, setCreating] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    name: '',
    municipality: '',
    code: '',
    reportingPeriod: 'monthly',
    slaNotes: '',
    startsOn: '',
    endsOn: '',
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
      const res = await api.listWasteContracts();
      const items = (res.items || []) as Contract[];
      setContracts(items);
      setSelectedId((prev) => prev ?? items[0]?.id ?? null);
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
      setContracts([]);
    } finally {
      setLoading(false);
    }
  }, [planRequired]);

  useEffect(() => {
    void load();
  }, [load]);

  const selected = contracts.find((c) => c.id === selectedId) ?? null;
  const q = query.toLowerCase().trim();
  const filtered = contracts.filter((c) => {
    if (!q) return true;
    return [c.name, c.municipality, c.code].join(' ').toLowerCase().includes(q);
  });

  const startCreate = () => {
    setCreating(true);
    setSelectedId(null);
    setForm({
      name: '',
      municipality: '',
      code: '',
      reportingPeriod: 'monthly',
      slaNotes: '',
      startsOn: '',
      endsOn: '',
      notes: '',
    });
  };

  const create = async () => {
    if (!form.name.trim()) return;
    setSaving(true);
    setError(null);
    try {
      const created = (await api.createWasteContract({
        name: form.name.trim(),
        municipality: form.municipality.trim(),
        code: form.code.trim(),
        reportingPeriod: form.reportingPeriod,
        slaNotes: form.slaNotes.trim(),
        startsOn: form.startsOn.trim() || undefined,
        endsOn: form.endsOn.trim() || undefined,
        notes: form.notes.trim(),
      })) as Contract;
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
          <h1 className={styles.pageTitleSm}>{t('waste.contractsTitle')}</h1>
          <p className={styles.subtitleSm}>{t('waste.subtitle')}</p>
        </div>
        <div className={styles.jobsBody}>
          <EmptyState
            title={t('waste.planRequired')}
            hint={t('waste.planRequiredHint')}
            icon="clipboard-list"
            action={
              onOpenBilling ? (
                <Button variant="primary" onClick={onOpenBilling}>
                  {t('waste.openBilling')}
                </Button>
              ) : null
            }
          />
        </div>
      </div>
    );
  }

  if (!loading && contracts.length === 0 && !creating && !query.trim()) {
    return (
      <div className={styles.pageFull}>
        <div className={styles.listPageHeader}>
          <h1 className={styles.pageTitleSm}>{t('waste.contractsTitle')}</h1>
          <p className={styles.subtitleSm}>{t('waste.subtitle')}</p>
        </div>
        <div className={styles.jobsBody}>
          {error ? <p className={styles.bannerWarn}>{error}</p> : null}
          <EmptyState
            title={t('waste.emptyContracts')}
            hint={t('waste.emptyContractsHint')}
            icon="clipboard-list"
            action={
              <Button variant="primary" onClick={startCreate}>
                {t('waste.newContract')}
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
            <h1 className={styles.pageTitleSm}>{t('waste.contractsTitle')}</h1>
            <p className={styles.subtitleSm}>
              {t('waste.contractsSubtitle', { count: contracts.length })}
            </p>
          </div>
          <Button variant="primary" onClick={startCreate} disabled={creating}>
            <Icon name="plus" size={14} style={{ marginRight: 7 }} />
            {t('waste.newContract')}
          </Button>
        </div>
        <div className={styles.listToolbar}>
          <SearchInput
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t('waste.searchContracts')}
            wrapperClassName={styles.listSearch}
          />
          <Button variant="secondary" onClick={() => void load()}>
            {t('waste.refresh')}
          </Button>
        </div>
      </div>

      {error ? <p className={styles.bannerWarn}>{error}</p> : null}

      <div className={styles.sitesLayout}>
        <div className={styles.sitesList}>
          <div className={styles.sitesListHead}>
            <span className={styles.sectionTitle}>
              {t('waste.contractList', { count: filtered.length })}
            </span>
          </div>
          <div className={styles.sitesListScroll}>
            {loading ? (
              <div className={styles.sitesListEmpty}>{t('waste.loading')}</div>
            ) : filtered.length === 0 && !creating ? (
              <div className={styles.sitesListEmpty}>{t('waste.emptyContracts')}</div>
            ) : (
              filtered.map((c) => {
                const active = !creating && c.id === selectedId;
                return (
                  <button
                    key={c.id}
                    type="button"
                    className={[styles.sitesListRow, active ? styles.sitesListRowActive : '']
                      .filter(Boolean)
                      .join(' ')}
                    onClick={() => {
                      setCreating(false);
                      setSelectedId(c.id);
                    }}
                    disabled={creating}
                  >
                    <span className={styles.sitesListIcon}>
                      <Icon name="clipboard-list" size={16} />
                    </span>
                    <div className={styles.sitesListBody}>
                      <div className={styles.sitesListTitle}>{c.name}</div>
                      <div className={styles.sitesListSub}>
                        {[c.municipality, c.code, c.reportingPeriod].filter(Boolean).join(' · ')}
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
            <Panel title={t('waste.newContract')} className={styles.sitesDetailPanel}>
              <div className={styles.inlineFormGrid}>
                <label className={styles.ccField}>
                  <span className={styles.ccFieldLabel}>{t('waste.name')}</span>
                  <input
                    className={styles.select}
                    value={form.name}
                    onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                  />
                </label>
                <label className={styles.ccField}>
                  <span className={styles.ccFieldLabel}>{t('waste.municipality')}</span>
                  <input
                    className={styles.select}
                    value={form.municipality}
                    onChange={(e) => setForm((f) => ({ ...f, municipality: e.target.value }))}
                  />
                </label>
                <label className={styles.ccField}>
                  <span className={styles.ccFieldLabel}>{t('waste.code')}</span>
                  <input
                    className={styles.select}
                    value={form.code}
                    onChange={(e) => setForm((f) => ({ ...f, code: e.target.value }))}
                  />
                </label>
                <label className={styles.ccField}>
                  <span className={styles.ccFieldLabel}>{t('waste.reportingPeriod')}</span>
                  <select
                    className={styles.select}
                    value={form.reportingPeriod}
                    onChange={(e) => setForm((f) => ({ ...f, reportingPeriod: e.target.value }))}
                  >
                    <option value="weekly">{t('waste.period.weekly')}</option>
                    <option value="monthly">{t('waste.period.monthly')}</option>
                    <option value="quarterly">{t('waste.period.quarterly')}</option>
                  </select>
                </label>
                <label className={styles.ccField}>
                  <span className={styles.ccFieldLabel}>{t('waste.startsOn')}</span>
                  <input
                    type="date"
                    className={styles.select}
                    value={form.startsOn}
                    onChange={(e) => setForm((f) => ({ ...f, startsOn: e.target.value }))}
                  />
                </label>
                <label className={styles.ccField}>
                  <span className={styles.ccFieldLabel}>{t('waste.endsOn')}</span>
                  <input
                    type="date"
                    className={styles.select}
                    value={form.endsOn}
                    onChange={(e) => setForm((f) => ({ ...f, endsOn: e.target.value }))}
                  />
                </label>
                <label className={styles.ccField}>
                  <span className={styles.ccFieldLabel}>{t('waste.slaNotes')}</span>
                  <textarea
                    className={styles.select}
                    rows={2}
                    value={form.slaNotes}
                    onChange={(e) => setForm((f) => ({ ...f, slaNotes: e.target.value }))}
                  />
                </label>
                <label className={styles.ccField}>
                  <span className={styles.ccFieldLabel}>{t('waste.notes')}</span>
                  <textarea
                    className={styles.select}
                    rows={2}
                    value={form.notes}
                    onChange={(e) => setForm((f) => ({ ...f, notes: e.target.value }))}
                  />
                </label>
                <div className={styles.inlineFormActions}>
                  <Button variant="primary" onClick={() => void create()} disabled={saving || !form.name.trim()}>
                    {saving ? t('waste.saving') : t('waste.create')}
                  </Button>
                  <Button
                    variant="secondary"
                    onClick={() => {
                      setCreating(false);
                      setSelectedId(contracts[0]?.id ?? null);
                    }}
                  >
                    {t('waste.cancel')}
                  </Button>
                </div>
              </div>
            </Panel>
          ) : selected ? (
            <Panel title={selected.name} className={styles.sitesDetailPanel}>
              <div className={styles.ccToolbar} style={{ flexDirection: 'column', alignItems: 'stretch' }}>
                <p className={styles.muted}>
                  {[selected.municipality, selected.code].filter(Boolean).join(' · ') ||
                    t('waste.noMunicipality')}
                </p>
                <p>
                  <strong>{t('waste.reportingPeriod')}:</strong> {selected.reportingPeriod || 'monthly'}
                </p>
                {(selected.startsOn || selected.endsOn) && (
                  <p>
                    <strong>{t('waste.periodRange')}:</strong>{' '}
                    {[dateOnly(selected.startsOn), dateOnly(selected.endsOn)].filter(Boolean).join(' → ') ||
                      '—'}
                  </p>
                )}
                {selected.slaNotes ? (
                  <p>
                    <strong>{t('waste.slaNotes')}:</strong> {selected.slaNotes}
                  </p>
                ) : null}
                {selected.notes ? <p className={styles.muted}>{selected.notes}</p> : null}
                {selected.active === false ? (
                  <p className={styles.bannerWarn}>{t('waste.inactive')}</p>
                ) : null}
              </div>
            </Panel>
          ) : (
            <div className={styles.sitesListEmpty}>{t('waste.selectContract')}</div>
          )}
        </div>
      </div>
    </div>
  );
}
