import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import type { AlertRule, AlertSeverity, AlertStatus } from '../data/types';
import type { AlertTab, AlertViewMode } from '../app/state';
import { Icon } from '../lib/icons';
import { alertStatusMeta, sevMeta } from '../lib/meta';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { EmptyState } from '../components/ui/EmptyState';
import { FilterMenu } from '../components/ui/FilterMenu';
import { PageHeader } from '../components/ui/PageHeader';
import { SearchInput } from '../components/ui/SearchInput';
import { SegmentedControl } from '../components/ui/SegmentedControl';
import { ToggleSwitch } from '../components/ui/ToggleSwitch';
import { RowActions, type RowAction } from '../components/ui/RowActions';
import { TablePagination } from '../components/ui/TablePagination';
import { MetaBadge } from './shared';
import styles from './views.module.css';

export type { AlertTab, AlertViewMode };

export interface AlertTabItem {
  id: AlertTab;
  label: string;
  count?: number;
  active: boolean;
  onSelect: () => void;
}

export interface AlertsViewRow {
  id: string;
  sev: AlertSeverity;
  type: string;
  plate: string;
  driver: string;
  location: string;
  time: string;
  assigned: string;
  status: AlertStatus;
  selected: boolean;
  onToggle: (e: React.MouseEvent) => void;
  onOpen: () => void;
}

/** @deprecated Prefer AlertsViewRow */
export type AlertRowModel = AlertsViewRow;

export interface AlertRuleRow {
  rule: AlertRule;
  onToggle: () => void;
  onEdit?: () => void;
  onDelete?: () => void;
}

/** @deprecated Prefer AlertRuleRow */
export type AlertRuleRowModel = AlertRuleRow;

export interface AlertsViewProps {
  alertView: AlertViewMode;
  onAlertViewChange: (mode: AlertViewMode) => void;
  tabs: AlertTabItem[];
  rows: AlertsViewRow[];
  rules: AlertRuleRow[];
  query: string;
  onQueryChange: (q: string) => void;
  selectedCount: number;
  bulkVisible: boolean;
  onAckSelected?: () => void;
  onResolveSelected?: () => void;
  onClearSelection?: () => void;
  onToggleAll?: () => void;
  allSelected?: boolean;
  someSelected?: boolean;
  onExport?: () => void;
  onNewRule?: () => void;
  severityFilter?: AlertSeverity | 'all';
  typeFilter?: string;
  severityOptions?: { value: string; label: string }[];
  typeOptions?: { value: string; label: string }[];
  onSeverityChange?: (value: AlertSeverity | 'all') => void;
  onTypeChange?: (value: string) => void;
  autoRefresh?: boolean;
  onAutoRefreshChange?: (on: boolean) => void;
  empty?: boolean;
  page?: number;
  pageSize?: number;
  total?: number;
  onPageChange?: (page: number) => void;
  onPageSizeChange?: (pageSize: number) => void;
  planRequired?: boolean;
  onOpenBilling?: () => void;
}

function CheckBox({
  checked,
  indeterminate,
  onClick,
}: {
  checked: boolean;
  indeterminate?: boolean;
  onClick: (e: React.MouseEvent) => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      style={{
        width: 16,
        height: 16,
        borderRadius: 4,
        border: `1px solid ${checked || indeterminate ? 'var(--accent)' : 'var(--border-strong)'}`,
        background: checked || indeterminate ? 'var(--accent)' : 'var(--surface)',
        display: 'grid',
        placeItems: 'center',
        color: '#fff',
        flex: 'none',
        cursor: 'pointer',
      }}
    >
      {checked ? <Icon name="check" size={11} /> : indeterminate ? '−' : null}
    </button>
  );
}

export function AlertsView({
  alertView,
  onAlertViewChange,
  tabs,
  rows,
  rules,
  query,
  onQueryChange,
  selectedCount,
  bulkVisible,
  onAckSelected,
  onResolveSelected,
  onClearSelection,
  onToggleAll,
  allSelected = false,
  someSelected = false,
  onExport,
  onNewRule,
  severityFilter = 'all',
  typeFilter = 'all',
  severityOptions = [],
  typeOptions = [],
  onSeverityChange,
  onTypeChange,
  autoRefresh = true,
  onAutoRefreshChange,
  empty,
  page = 1,
  pageSize = 10,
  total = 0,
  onPageChange,
  onPageSizeChange,
  planRequired,
  onOpenBilling,
}: AlertsViewProps) {
  const { t } = useTranslation();
  const summary = useMemo(() => {
    let critical = 0;
    let unassigned = 0;
    for (const r of rows) {
      if (r.sev === 'critical') critical += 1;
      if (!r.assigned || r.assigned === '—') unassigned += 1;
    }
    return { total: rows.length, critical, unassigned };
  }, [rows]);

  if (planRequired) {
    return (
      <div className={styles.pageFull}>
        <PageHeader title={t('alerts.title')} subtitle={t('alerts.subtitle')} />
        <div className={styles.jobsBody}>
          <EmptyState
            title={t('alerts.planRequired')}
            hint={t('alerts.planHint')}
            icon="triangle-alert"
            action={
              onOpenBilling ? (
                <Button variant="primary" onClick={onOpenBilling}>
                  {t('alerts.openBilling')}
                </Button>
              ) : null
            }
          />
        </div>
      </div>
    );
  }
  const isRules = tabs.find((tb) => tb.active)?.id === 'rules';
  const showTable = !isRules && alertView === 'table';
  const showTimeline = !isRules && alertView === 'timeline';
  const showPager = !isRules && onPageChange != null && total > 0;

  return (
    <div className={styles.pageFull}>
      <div className={styles.alertsHeader}>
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
            <h1 className={styles.pageTitleSm}>{t('alerts.title')}</h1>
            <p className={styles.subtitleSm}>{t('alerts.subtitle')}</p>
          </div>
          <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
            <SegmentedControl
              value={alertView}
              onChange={onAlertViewChange}
              options={[
                { value: 'table', label: t('alerts.table') },
                { value: 'timeline', label: t('alerts.timeline') },
              ]}
            />
            <Button variant="secondary" onClick={onExport}>
              <Icon name="download" size={14} style={{ marginRight: 7, color: 'var(--text-2)' }} />
              {t('alerts.export')}
            </Button>
          </div>
        </div>
        <div className={styles.alertTabBar} role="tablist" aria-label={t('alerts.filtersAria')}>
          {tabs.map((tb) => (
            <button
              key={tb.id}
              type="button"
              role="tab"
              aria-selected={tb.active}
              className={[styles.alertTab, tb.active ? styles.alertTabActive : '']
                .filter(Boolean)
                .join(' ')}
              onClick={tb.onSelect}
            >
              {tb.label}
              {tb.count != null && tb.count > 0 ? (
                <span
                  style={{
                    fontSize: 10,
                    fontWeight: 700,
                    padding: '1px 6px',
                    borderRadius: 10,
                    background: tb.active ? 'var(--accent-subtle)' : 'var(--surface-2)',
                    color: tb.active ? 'var(--accent-hover)' : 'var(--muted)',
                  }}
                >
                  {tb.count}
                </span>
              ) : null}
            </button>
          ))}
        </div>
      </div>

      {!isRules && !bulkVisible ? (
        <div className={styles.triageSummaryStrip}>
          <div className={styles.triageSummaryCard}>
            <div className={styles.triageSummaryLabel}>{t('alerts.summary.total')}</div>
            <div className={styles.triageSummaryValue}>{summary.total}</div>
          </div>
          <div className={styles.triageSummaryCard}>
            <div className={styles.triageSummaryLabel}>{t('alerts.summary.critical')}</div>
            <div className={styles.triageSummaryValue}>{summary.critical}</div>
          </div>
          <div className={styles.triageSummaryCard}>
            <div className={styles.triageSummaryLabel}>{t('alerts.summary.unassigned')}</div>
            <div className={styles.triageSummaryValue}>{summary.unassigned}</div>
          </div>
          {summary.unassigned > 0 ? (
            <span className={`${styles.fuelBadge} ${styles.fuelBadgeWatch}`}>
              {t('alerts.summary.assignHint')}
            </span>
          ) : null}
        </div>
      ) : null}

      {!isRules ? (
        <div className={styles.alertsToolbar}>
          {bulkVisible ? (
            <>
              <span style={{ fontSize: '12.5px', fontWeight: 600 }}>
                {t('alerts.selectedCount', { count: selectedCount })}
              </span>
              <Button variant="primary" onClick={onAckSelected}>
                <Icon name="check" size={14} style={{ marginRight: 6 }} />
                {t('alerts.acknowledge')}
              </Button>
              <Button variant="secondary" onClick={onResolveSelected}>
                {t('alerts.resolve')}
              </Button>
              <Button variant="ghost" onClick={onClearSelection}>
                {t('alerts.clear')}
              </Button>
            </>
          ) : (
            <>
              <SearchInput
                value={query}
                onChange={(e) => onQueryChange(e.target.value)}
                placeholder={t('alerts.search')}
                wrapperClassName={styles.alertSearch}
              />
              <FilterMenu
                label={t('alerts.filterSeverity')}
                value={severityFilter === 'all' ? null : severityFilter}
                options={severityOptions}
                onChange={(v) =>
                  onSeverityChange?.((v as AlertSeverity | null) ?? 'all')
                }
              />
              <FilterMenu
                label={t('alerts.filterType')}
                value={typeFilter === 'all' ? null : typeFilter}
                options={typeOptions}
                onChange={(v) => onTypeChange?.(v ?? 'all')}
              />
              <div style={{ flex: 1 }} />
              <span
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 8,
                  fontSize: '11.5px',
                  fontWeight: 600,
                  color: 'var(--text-2)',
                }}
              >
                {autoRefresh ? (
                  <span style={{ position: 'relative', display: 'flex', width: 8, height: 8 }}>
                    <span
                      style={{
                        position: 'absolute',
                        inset: 0,
                        borderRadius: '50%',
                        background: 'var(--green)',
                      }}
                    />
                    <span
                      style={{
                        position: 'absolute',
                        inset: 0,
                        borderRadius: '50%',
                        background: 'var(--green)',
                        animation: 'om-ping 2.4s var(--ease) infinite',
                      }}
                    />
                  </span>
                ) : null}
                {t('alerts.autoRefresh')}
                <ToggleSwitch
                  checked={autoRefresh}
                  onChange={(on) => onAutoRefreshChange?.(on)}
                  aria-label={t('alerts.autoRefreshAria')}
                />
              </span>
            </>
          )}
        </div>
      ) : null}

      {showPager ? (
        <div style={{ padding: '4px 16px 8px', borderBottom: '1px solid var(--border)' }}>
          <TablePagination
            page={page}
            pageSize={pageSize}
            total={total}
            onPageChange={(p) => onPageChange?.(p)}
            onPageSizeChange={onPageSizeChange}
          />
        </div>
      ) : null}

      {showTable ? (
        <div style={{ flex: 1, overflow: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '12.5px' }}>
            <thead>
              <tr>
                <th
                  style={{
                    width: 26,
                    padding: '9px 8px 9px 22px',
                    borderBottom: '1px solid var(--border)',
                    position: 'sticky',
                    top: 0,
                    background: 'var(--surface)',
                    zIndex: 2,
                  }}
                >
                  <CheckBox
                    checked={allSelected}
                    indeterminate={someSelected && !allSelected}
                    onClick={(e) => {
                      e.stopPropagation();
                      onToggleAll?.();
                    }}
                  />
                </th>
                {[
                  t('alerts.col.sev'),
                  t('alerts.col.alert'),
                  t('alerts.col.vehicle'),
                  t('alerts.col.driver'),
                  t('alerts.col.location'),
                  t('alerts.col.triggered'),
                  t('alerts.col.assigned'),
                  t('alerts.col.status'),
                ].map((h) => (
                  <th
                    key={h}
                    style={{
                      padding: '9px 14px',
                      fontSize: 10,
                      fontWeight: 600,
                      letterSpacing: '0.06em',
                      textTransform: 'uppercase',
                      color: 'var(--muted)',
                      borderBottom: '1px solid var(--border)',
                      position: 'sticky',
                      top: 0,
                      background: 'var(--surface)',
                      zIndex: 2,
                      textAlign: 'left',
                    }}
                  >
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => {
                const sm = sevMeta(r.sev);
                const st = alertStatusMeta(r.status);
                const needsAttention =
                  r.sev === 'critical' && (!r.assigned || r.assigned === '—');
                return (
                  <tr
                    key={r.id}
                    onClick={r.onOpen}
                    className={needsAttention ? styles.alertAttentionRow : undefined}
                    style={{
                      cursor: 'pointer',
                      background: r.selected ? 'var(--accent-subtle)' : undefined,
                    }}
                    onMouseEnter={(e) => {
                      if (!r.selected) e.currentTarget.style.background = 'var(--surface-2)';
                    }}
                    onMouseLeave={(e) => {
                      e.currentTarget.style.background = r.selected
                        ? 'var(--accent-subtle)'
                        : '';
                    }}
                  >
                    <td
                      style={{
                        padding: 'var(--pad-y) 8px var(--pad-y) 22px',
                        borderBottom: '1px solid var(--border)',
                      }}
                      onClick={(e) => e.stopPropagation()}
                    >
                      <CheckBox checked={r.selected} onClick={r.onToggle} />
                    </td>
                    <td
                      style={{
                        padding: 'var(--pad-y) 14px',
                        borderBottom: '1px solid var(--border)',
                      }}
                    >
                      <span
                        style={{
                          width: 28,
                          height: 28,
                          borderRadius: 8,
                          display: 'inline-grid',
                          placeItems: 'center',
                          color: sm.color,
                          background: sm.bg,
                        }}
                      >
                        <Icon name={sm.icon} size={14} />
                      </span>
                    </td>
                    <td
                      style={{
                        padding: 'var(--pad-y) 14px',
                        borderBottom: '1px solid var(--border)',
                        fontWeight: 600,
                        whiteSpace: 'nowrap',
                      }}
                    >
                      {r.type}
                    </td>
                    <td
                      style={{
                        padding: 'var(--pad-y) 14px',
                        borderBottom: '1px solid var(--border)',
                        fontVariantNumeric: 'tabular-nums',
                        whiteSpace: 'nowrap',
                      }}
                    >
                      {r.plate}
                    </td>
                    <td
                      style={{
                        padding: 'var(--pad-y) 14px',
                        borderBottom: '1px solid var(--border)',
                        color: 'var(--text-2)',
                        whiteSpace: 'nowrap',
                      }}
                    >
                      {r.driver}
                    </td>
                    <td
                      style={{
                        padding: 'var(--pad-y) 14px',
                        borderBottom: '1px solid var(--border)',
                        color: 'var(--text-2)',
                        whiteSpace: 'nowrap',
                      }}
                    >
                      {r.location}
                    </td>
                    <td
                      style={{
                        padding: 'var(--pad-y) 14px',
                        borderBottom: '1px solid var(--border)',
                        color: 'var(--text-2)',
                        fontVariantNumeric: 'tabular-nums',
                        whiteSpace: 'nowrap',
                      }}
                    >
                      {r.time}
                    </td>
                    <td
                      style={{
                        padding: 'var(--pad-y) 14px',
                        borderBottom: '1px solid var(--border)',
                        whiteSpace: 'nowrap',
                      }}
                    >
                      {needsAttention ? (
                        <span className={`${styles.fuelBadge} ${styles.fuelBadgeWatch}`}>
                          {t('alerts.unassigned')}
                        </span>
                      ) : (
                        <span style={{ color: 'var(--text-2)' }}>{r.assigned || '—'}</span>
                      )}
                    </td>
                    <td
                      style={{
                        padding: 'var(--pad-y) 14px',
                        borderBottom: '1px solid var(--border)',
                      }}
                    >
                      <MetaBadge triple={st} />
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          {empty ? (
            <EmptyState
              title={t('alerts.empty')}
              hint={t('alerts.emptyHint', {
                defaultValue: 'New alerts will appear here when rules fire.',
              })}
              icon="triangle-alert"
            />
          ) : null}
        </div>
      ) : null}

      {showTimeline ? (
        <div style={{ flex: 1, overflow: 'auto', padding: '16px 22px 28px' }}>
          {empty ? (
            <EmptyState
              title={t('alerts.empty')}
              hint={t('alerts.emptyHint', {
                defaultValue: 'New alerts will appear here when rules fire.',
              })}
              icon="triangle-alert"
            />
          ) : (
          <div className={styles.timelineWrap}>
            <div className={styles.timelineRail} aria-hidden />
            {rows.map((r) => {
              const sm = sevMeta(r.sev);
              const st = alertStatusMeta(r.status);
              return (
                <button
                  key={r.id}
                  type="button"
                  onClick={r.onOpen}
                  style={{
                    position: 'relative',
                    width: '100%',
                    display: 'flex',
                    gap: 16,
                    padding: '5px 0',
                    textAlign: 'left',
                    background: 'none',
                    border: 'none',
                    cursor: 'pointer',
                  }}
                >
                  <span
                    style={{
                      position: 'absolute',
                      left: 0,
                      top: 14,
                      width: 11,
                      height: 11,
                      borderRadius: '50%',
                      background: sm.color,
                      boxShadow: '0 0 0 3px var(--canvas)',
                      flex: 'none',
                      zIndex: 1,
                    }}
                  />
                  <div className={styles.timelineCard} style={{ marginLeft: 18 }}>
                    <span
                      style={{
                        width: 36,
                        height: 36,
                        borderRadius: 10,
                        display: 'grid',
                        placeItems: 'center',
                        color: sm.color,
                        background: sm.bg,
                        flex: 'none',
                      }}
                    >
                      <Icon name={sm.icon} size={15} />
                    </span>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ fontSize: 13, fontWeight: 600 }}>{r.type}</div>
                      <div style={{ fontSize: '11.5px', color: 'var(--muted)' }}>
                        {r.plate} · {r.driver} · {r.location}
                      </div>
                    </div>
                    <Badge color={st[1]} background={st[2]} dot>
                      {st[0]}
                    </Badge>
                    <span
                      style={{
                        fontSize: '11.5px',
                        color: 'var(--muted)',
                        fontVariantNumeric: 'tabular-nums',
                        flex: 'none',
                      }}
                    >
                      {r.time}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
          )}
        </div>
      ) : null}

      {isRules ? (
        <div style={{ flex: 1, overflow: 'auto', padding: '18px 22px' }}>
          <div
            style={{
              maxWidth: 900,
              margin: '0 auto',
              background: 'var(--surface)',
              border: '1px solid var(--border)',
              borderRadius: 12,
              overflow: 'hidden',
            }}
          >
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                padding: '13px 16px',
                borderBottom: '1px solid var(--border)',
              }}
            >
              <span className={styles.sectionTitle}>{t('alerts.rules')}</span>
              {onNewRule ? (
                <Button variant="primary" onClick={onNewRule}>
                  <Icon name="plus" size={14} style={{ marginRight: 6 }} />
                  {t('alerts.newRule')}
                </Button>
              ) : null}
            </div>
            {rules.length === 0 ? (
              <EmptyState
                title={t('alerts.emptyRules', {
                  defaultValue: 'No alert rules yet',
                })}
                hint={t('alerts.emptyRulesHint', {
                  defaultValue: 'Create a rule to start receiving alerts.',
                })}
                icon="triangle-alert"
                action={
                  onNewRule ? (
                    <Button variant="primary" onClick={onNewRule}>
                      <Icon name="plus" size={14} style={{ marginRight: 6 }} />
                      {t('alerts.newRule')}
                    </Button>
                  ) : null
                }
              />
            ) : (
              rules.map(({ rule, onToggle, onEdit, onDelete }) => {
              const sm = sevMeta(rule.sev);
              return (
                <div
                  key={rule.name}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 14,
                    padding: '13px 16px',
                    borderBottom: '1px solid var(--border)',
                  }}
                >
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontSize: 13, fontWeight: 600 }}>{rule.name}</div>
                    <div style={{ fontSize: '11.5px', color: 'var(--muted)' }}>
                      {rule.cond} · {rule.scope}
                    </div>
                  </div>
                  <Badge color={sm.color} background={sm.bg} dot>
                    {sm.label}
                  </Badge>
                  {(() => {
                    const actions: RowAction[] = [];
                    if (onEdit) {
                      actions.push({
                        id: 'edit',
                        label: t('alerts.edit'),
                        icon: 'pencil',
                        onClick: onEdit,
                      });
                    }
                    if (onDelete) {
                      actions.push({
                        id: 'delete',
                        label: t('alerts.delete'),
                        icon: 'trash',
                        tone: 'danger',
                        onClick: onDelete,
                      });
                    }
                    return actions.length > 0 ? <RowActions actions={actions} /> : null;
                  })()}
                  <ToggleSwitch
                    checked={rule.active}
                    onChange={() => onToggle()}
                    aria-label={rule.name}
                  />
                </div>
              );
            })
            )}
          </div>
        </div>
      ) : null}
    </div>
  );
}
