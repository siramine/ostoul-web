import { useCallback, useEffect, useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Button } from '../components/ui/Button';
import { EmptyState } from '../components/ui/EmptyState';
import { Panel } from '../components/ui/Panel';
import { SearchInput } from '../components/ui/SearchInput';
import { ToggleSwitch } from '../components/ui/ToggleSwitch';
import { Icon } from '../lib/icons';
import { api } from '../lib/api/client';
import styles from './views.module.css';

export interface FieldServiceProofTemplatesViewProps {
  planRequired?: boolean;
  onOpenBilling?: () => void;
  onOpenProofPacks?: () => void;
}

type Template = {
  id: string;
  name: string;
  locale?: string;
  isDefault?: boolean;
  includeBranding?: boolean;
  includeCustomer?: boolean;
  includeReference?: boolean;
  includePriority?: boolean;
  includePodNotes?: boolean;
  includePodGeo?: boolean;
  includeSummaryPdf?: boolean;
};

const emptyForm = {
  name: '',
  locale: 'en',
  isDefault: false,
  includeBranding: true,
  includeCustomer: true,
  includeReference: true,
  includePriority: false,
  includePodNotes: true,
  includePodGeo: false,
  includeSummaryPdf: true,
};

function formFromRow(row: Template) {
  return {
    name: row.name || '',
    locale: row.locale || 'en',
    isDefault: Boolean(row.isDefault),
    includeBranding: row.includeBranding !== false,
    includeCustomer: row.includeCustomer !== false,
    includeReference: row.includeReference !== false,
    includePriority: Boolean(row.includePriority),
    includePodNotes: row.includePodNotes !== false,
    includePodGeo: Boolean(row.includePodGeo),
    includeSummaryPdf: row.includeSummaryPdf !== false,
  };
}

function SettingsRow({
  title,
  control,
  stacked,
}: {
  title: string;
  control: ReactNode;
  stacked?: boolean;
}) {
  return (
    <div className={[styles.settingsRow, stacked ? styles.settingsRowStack : ''].filter(Boolean).join(' ')}>
      <div className={styles.settingsRowLabel}>
        <span className={styles.settingsRowTitle}>{title}</span>
      </div>
      <div
        className={[
          styles.settingsRowControl,
          stacked ? styles.settingsRowControlGrow : '',
        ]
          .filter(Boolean)
          .join(' ')}
      >
        {control}
      </div>
    </div>
  );
}

export function FieldServiceProofTemplatesView({
  planRequired,
  onOpenBilling,
  onOpenProofPacks,
}: FieldServiceProofTemplatesViewProps) {
  const { t } = useTranslation();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [items, setItems] = useState<Template[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [query, setQuery] = useState('');
  const [creating, setCreating] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState(emptyForm);

  const load = useCallback(async () => {
    if (planRequired) {
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const res = await api.listProofPackTemplates();
      const list = (res.items || []) as Template[];
      setItems(list);
      setSelectedId((prev) => {
        const next =
          prev && list.some((x) => x.id === prev) ? prev : list[0]?.id ?? null;
        const row = next ? list.find((x) => x.id === next) : null;
        if (row) setForm(formFromRow(row));
        return next;
      });
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
      setItems([]);
    } finally {
      setLoading(false);
    }
  }, [planRequired]);

  useEffect(() => {
    void load();
  }, [load]);

  const selected = items.find((p) => p.id === selectedId) ?? null;
  const q = query.toLowerCase().trim();
  const filtered = items.filter((p) => {
    if (!q) return true;
    return [p.name, p.locale].join(' ').toLowerCase().includes(q);
  });

  const startCreate = () => {
    setCreating(true);
    setSelectedId(null);
    setForm(emptyForm);
  };

  const create = async () => {
    if (!form.name.trim()) return;
    setSaving(true);
    setError(null);
    try {
      const created = (await api.createProofPackTemplate({
        name: form.name.trim(),
        locale: form.locale,
        isDefault: form.isDefault,
        includeBranding: form.includeBranding,
        includeCustomer: form.includeCustomer,
        includeReference: form.includeReference,
        includePriority: form.includePriority,
        includePodNotes: form.includePodNotes,
        includePodGeo: form.includePodGeo,
        includeSummaryPdf: form.includeSummaryPdf,
      })) as Template;
      setCreating(false);
      setSelectedId(created.id);
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setSaving(false);
    }
  };

  const save = async () => {
    if (!selectedId || !form.name.trim()) return;
    setSaving(true);
    setError(null);
    try {
      await api.patchProofPackTemplate(selectedId, {
        name: form.name.trim(),
        locale: form.locale,
        isDefault: form.isDefault,
        includeBranding: form.includeBranding,
        includeCustomer: form.includeCustomer,
        includeReference: form.includeReference,
        includePriority: form.includePriority,
        includePodNotes: form.includePodNotes,
        includePodGeo: form.includePodGeo,
        includeSummaryPdf: form.includeSummaryPdf,
      });
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setSaving(false);
    }
  };

  const remove = async () => {
    if (!selectedId) return;
    setSaving(true);
    setError(null);
    try {
      await api.deleteProofPackTemplate(selectedId);
      setSelectedId(null);
      setCreating(false);
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setSaving(false);
    }
  };

  const formFields = (
    <div className={styles.settingsDetailForm}>
      <div className={styles.settingsRows}>
        <SettingsRow
          stacked
          title={t('fieldService.name')}
          control={
            <input
              className={styles.input}
              value={form.name}
              onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
            />
          }
        />
        <SettingsRow
          title={t('fieldService.templateLocale')}
          control={
            <select
              className={styles.select}
              value={form.locale}
              onChange={(e) => setForm((f) => ({ ...f, locale: e.target.value }))}
            >
              <option value="en">English</option>
              <option value="fr">Français</option>
              <option value="ar">العربية</option>
            </select>
          }
        />
        <SettingsRow
          title={t('fieldService.templateDefault')}
          control={
            <ToggleSwitch
              checked={form.isDefault}
              onChange={(on) => setForm((f) => ({ ...f, isDefault: on }))}
              aria-label={t('fieldService.templateDefault')}
            />
          }
        />
        {(
          [
            ['includeBranding', t('fieldService.includeBranding')],
            ['includeCustomer', t('fieldService.includeCustomer')],
            ['includeReference', t('fieldService.includeReference')],
            ['includePriority', t('fieldService.includePriority')],
            ['includePodNotes', t('fieldService.includePodNotes')],
            ['includePodGeo', t('fieldService.includePodGeo')],
            ['includeSummaryPdf', t('fieldService.includeSummaryPdf')],
          ] as const
        ).map(([key, label]) => (
          <SettingsRow
            key={key}
            title={label}
            control={
              <ToggleSwitch
                checked={Boolean(form[key])}
                onChange={(on) => setForm((f) => ({ ...f, [key]: on }))}
                aria-label={label}
              />
            }
          />
        ))}
      </div>
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 14 }}>
        {creating ? (
          <>
            <Button variant="primary" disabled={saving || !form.name.trim()} onClick={() => void create()}>
              {saving ? t('fieldService.saving') : t('fieldService.create')}
            </Button>
            <Button
              variant="secondary"
              disabled={saving}
              onClick={() => {
                setCreating(false);
                const first = items[0];
                setSelectedId(first?.id ?? null);
                if (first) setForm(formFromRow(first));
              }}
            >
              {t('fieldService.cancel')}
            </Button>
          </>
        ) : (
          <>
            <Button variant="primary" disabled={saving || !form.name.trim()} onClick={() => void save()}>
              {saving ? t('fieldService.saving') : t('fieldService.save', { defaultValue: 'Save' })}
            </Button>
            <Button variant="ghost" disabled={saving} onClick={() => void remove()}>
              {t('common.delete', { defaultValue: 'Delete' })}
            </Button>
          </>
        )}
      </div>
    </div>
  );

  if (planRequired) {
    return (
      <div className={styles.pageFull}>
        <div className={styles.listPageHeader}>
          <h1 className={styles.pageTitleSm}>{t('fieldService.templatesTitle')}</h1>
          <p className={styles.subtitleSm}>{t('fieldService.templatesSubtitle')}</p>
        </div>
        <div className={styles.jobsBody}>
          <EmptyState
            title={t('fieldService.planRequired')}
            hint={t('fieldService.planRequiredHint')}
            icon="scroll-text"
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

  if (!loading && items.length === 0 && !creating && !query.trim()) {
    return (
      <div className={styles.pageFull}>
        <div className={styles.listPageHeader}>
          <h1 className={styles.pageTitleSm}>{t('fieldService.templatesTitle')}</h1>
          <p className={styles.subtitleSm}>{t('fieldService.templatesSubtitle')}</p>
        </div>
        <div className={styles.jobsBody}>
          {error ? <p className={styles.bannerWarn}>{error}</p> : null}
          <EmptyState
            title={t('fieldService.emptyTemplates')}
            hint={t('fieldService.emptyTemplatesHint')}
            icon="scroll-text"
            action={
              <Button variant="primary" onClick={startCreate}>
                {t('fieldService.newTemplate')}
              </Button>
            }
          />
          {onOpenProofPacks ? (
            <div style={{ marginTop: 12 }}>
              <Button variant="ghost" onClick={onOpenProofPacks}>
                {t('fieldService.backToProofPacks')}
              </Button>
            </div>
          ) : null}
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
            <h1 className={styles.pageTitleSm}>{t('fieldService.templatesTitle')}</h1>
            <p className={styles.subtitleSm}>
              {t('fieldService.templatesCount', { count: items.length })}
            </p>
          </div>
          <div style={{ display: 'flex', gap: 8 }}>
            {onOpenProofPacks ? (
              <Button variant="secondary" onClick={onOpenProofPacks}>
                {t('fieldService.backToProofPacks')}
              </Button>
            ) : null}
            <Button variant="primary" onClick={startCreate} disabled={creating}>
              <Icon name="plus" size={14} style={{ marginRight: 7 }} />
              {t('fieldService.newTemplate')}
            </Button>
          </div>
        </div>
        <div className={styles.listToolbar}>
          <SearchInput
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t('fieldService.searchTemplates')}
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
              {t('fieldService.templateList', { count: filtered.length })}
            </span>
          </div>
          <div className={styles.sitesListScroll}>
            {loading ? (
              <div className={styles.sitesListEmpty}>{t('fieldService.loading')}</div>
            ) : filtered.length === 0 && !creating ? (
              <div className={styles.sitesListEmpty}>{t('fieldService.emptyTemplates')}</div>
            ) : (
              filtered.map((row) => {
                const active = !creating && row.id === selectedId;
                return (
                  <button
                    key={row.id}
                    type="button"
                    className={[styles.sitesListRow, active ? styles.sitesListRowActive : '']
                      .filter(Boolean)
                      .join(' ')}
                    onClick={() => {
                      setCreating(false);
                      setSelectedId(row.id);
                      setForm(formFromRow(row));
                    }}
                    disabled={creating}
                  >
                    <span className={styles.sitesListIcon}>
                      <Icon name="scroll-text" size={16} />
                    </span>
                    <div className={styles.sitesListBody}>
                      <div className={styles.sitesListTitle}>{row.name}</div>
                      <div className={styles.sitesListSub}>
                        {row.locale || 'en'}
                        {row.isDefault ? ` · ${t('fieldService.templateDefault')}` : ''}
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
            <Panel title={t('fieldService.newTemplate')} className={styles.sitesDetailPanel}>
              {formFields}
            </Panel>
          ) : selected ? (
            <Panel title={selected.name} className={styles.sitesDetailPanel}>
              {formFields}
            </Panel>
          ) : (
            <div className={styles.jobsBody}>
              <EmptyState
                title={t('fieldService.selectTemplate')}
                hint={t('fieldService.selectTemplateHint')}
                icon="scroll-text"
              />
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
