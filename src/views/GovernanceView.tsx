import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { api } from '../lib/api/client';
import { Button } from '../components/ui/Button';
import { DataTable } from '../components/ui/DataTable';
import type { DataTableColumn, DataTableRow } from '../components/ui/DataTable';
import { EmptyState } from '../components/ui/EmptyState';
import { PageHeader } from '../components/ui/PageHeader';
import { SegmentedControl } from '../components/ui/SegmentedControl';
import styles from './views.module.css';

export type GovernanceTab = 'trust' | 'breakGlass';

type TrustSummary = Awaited<ReturnType<typeof api.getGovernanceTrustSummary>>;
type BreakGlassGrant = Awaited<ReturnType<typeof api.listBreakGlass>>['items'][number];

export interface GovernanceViewProps {
  enabled: boolean;
  allowAdmin?: boolean;
  tab?: GovernanceTab;
  onTabChange?: (tab: GovernanceTab) => void;
  onOpenAudit?: () => void;
}

export function GovernanceView({
  enabled,
  allowAdmin = false,
  tab: tabProp,
  onTabChange,
  onOpenAudit,
}: GovernanceViewProps) {
  const { t } = useTranslation();
  const [tab, setTab] = useState<GovernanceTab>(tabProp ?? 'trust');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [trust, setTrust] = useState<TrustSummary | null>(null);
  const [grants, setGrants] = useState<BreakGlassGrant[]>([]);
  const [users, setUsers] = useState<{ id: string; email: string; name: string }[]>([]);
  const [targetUserId, setTargetUserId] = useState('');
  const [reason, setReason] = useState('');
  const [ttlMinutes, setTtlMinutes] = useState(60);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (tabProp) setTab(tabProp);
  }, [tabProp]);

  const changeTab = (next: GovernanceTab) => {
    setTab(next);
    onTabChange?.(next);
  };

  const reload = async () => {
    if (!enabled) return;
    setLoading(true);
    setError(null);
    try {
      if (tab === 'trust') {
        setTrust(await api.getGovernanceTrustSummary());
      } else {
        const [g, u] = await Promise.all([
          api.listBreakGlass({ status: 'all', limit: 50 }),
          api.listUsers(),
        ]);
        setGrants(g.items || []);
        setUsers(
          (u.items || [])
            .map((row) => ({
              id: String(row.userId || ''),
              email: String(row.email || ''),
              name: String(row.name || ''),
            }))
            .filter((row) => row.id),
        );
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : t('governance.loadFailed'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void reload();
    // eslint-disable-next-line react-hooks/exhaustive-deps -- reload on tab/enabled
  }, [tab, enabled]);

  if (!enabled) {
    return (
      <div className={styles.page}>
        <PageHeader title={t('governance.title')} subtitle={t('governance.subtitle')} />
        <EmptyState
          title={t('governance.planRequired')}
          icon="shield-check"
          className={styles.sectionEmpty}
        />
      </div>
    );
  }

  const grantRows: DataTableRow[] = grants.map((g) => ({
    id: g.id,
    cells: {
      target: { kind: 'text', value: g.targetEmail || g.targetUserId },
      reason: { kind: 'text', value: g.reason },
      status: { kind: 'text', value: g.status },
      expires: {
        kind: 'text',
        value: g.expiresAt ? new Date(g.expiresAt).toLocaleString() : '—',
        mono: true,
      },
      actions:
        g.status === 'active' && allowAdmin
          ? {
              kind: 'actions',
                  actions: [
                    {
                      id: 'revoke',
                      label: t('governance.revoke'),
                      icon: 'ban',
                      onClick: () => {
                        void (async () => {
                          setBusy(true);
                          try {
                            await api.revokeBreakGlass(g.id);
                            await reload();
                          } catch (e) {
                            setError(e instanceof Error ? e.message : t('governance.revokeFailed'));
                          } finally {
                            setBusy(false);
                          }
                        })();
                      },
                    },
                  ],
            }
          : { kind: 'text', value: '—' },
    },
  }));

  const grantCols: DataTableColumn[] = [
    { id: 'target', label: t('governance.colTarget') },
    { id: 'reason', label: t('governance.colReason') },
    { id: 'status', label: t('governance.colStatus') },
    { id: 'expires', label: t('governance.colExpires') },
    { id: 'actions', label: t('governance.colActions'), align: 'right' },
  ];

  return (
    <div className={styles.page}>
      <PageHeader
        title={t('governance.title')}
        subtitle={t('governance.subtitle')}
        actions={
          onOpenAudit ? (
            <Button variant="ghost" onClick={onOpenAudit}>
              {t('governance.openAudit')}
            </Button>
          ) : undefined
        }
      />
      <SegmentedControl
        value={tab}
        onChange={(v) => changeTab(v as GovernanceTab)}
        options={[
          { value: 'trust', label: t('governance.tabTrust') },
          { value: 'breakGlass', label: t('governance.tabBreakGlass') },
        ]}
      />
      {loading ? <p className={styles.mutedNote}>{t('governance.loading')}</p> : null}
      {error ? <p className={styles.mutedNote}>{error}</p> : null}

      {!loading && tab === 'trust' && trust ? (
        <div className={styles.workspacePanel}>
          <p className={styles.mutedNote}>{trust.honesty}</p>
          <div className={styles.statGrid}>
            {[
              {
                label: t('governance.activeBreakGlass'),
                value: trust.breakGlass?.active ?? 0,
              },
              {
                label: t('governance.breakGlass24h'),
                value: trust.breakGlass?.createdLast24h ?? 0,
              },
              {
                label: t('governance.exports24h'),
                value: trust.exports?.createdLast24h ?? 0,
              },
              {
                label: t('governance.immobilizeReq24h'),
                value: trust.immobilize?.requestedLast24h ?? 0,
              },
              {
                label: t('governance.immobilizeAppr24h'),
                value: trust.immobilize?.approvedLast24h ?? 0,
              },
              {
                label: t('governance.audit24h'),
                value: trust.audit?.mutationsLast24h ?? 0,
              },
            ].map((c) => (
              <div key={c.label} className={styles.statCard}>
                <div className={styles.statValue}>{c.value}</div>
                <div className={styles.statLabel}>{c.label}</div>
              </div>
            ))}
          </div>
        </div>
      ) : null}

      {!loading && tab === 'breakGlass' ? (
        <div className={styles.workspacePanel}>
          {allowAdmin ? (
            <form
              className={styles.inlineFormGrid}
              onSubmit={(e) => {
                e.preventDefault();
                if (!targetUserId || !reason.trim()) return;
                void (async () => {
                  setBusy(true);
                  setError(null);
                  try {
                    await api.createBreakGlass({
                      targetUserId,
                      reason: reason.trim(),
                      ttlMinutes,
                    });
                    setReason('');
                    setTargetUserId('');
                    await reload();
                  } catch (err) {
                    setError(err instanceof Error ? err.message : t('governance.createFailed'));
                  } finally {
                    setBusy(false);
                  }
                })();
              }}
            >
              <label className={styles.ccField}>
                <span>{t('governance.targetUser')}</span>
                <select
                  className={styles.select}
                  value={targetUserId}
                  onChange={(ev) => setTargetUserId(ev.target.value)}
                  required
                >
                  <option value="">{t('governance.selectUser')}</option>
                  {users.map((u) => (
                    <option key={u.id} value={u.id}>
                      {u.name ? `${u.name} (${u.email})` : u.email || u.id}
                    </option>
                  ))}
                </select>
              </label>
              <label className={styles.ccField}>
                <span>{t('governance.reason')}</span>
                <input
                  className={styles.input}
                  value={reason}
                  onChange={(ev) => setReason(ev.target.value)}
                  required
                  maxLength={500}
                />
              </label>
              <label className={styles.ccField}>
                <span>{t('governance.ttlMinutes')}</span>
                <input
                  className={styles.input}
                  type="number"
                  min={1}
                  max={480}
                  value={ttlMinutes}
                  onChange={(ev) => setTtlMinutes(Number(ev.target.value) || 60)}
                />
              </label>
              <div className={styles.inlineFormActions}>
                <Button type="submit" disabled={busy || !targetUserId || !reason.trim()}>
                  {t('governance.createGrant')}
                </Button>
              </div>
            </form>
          ) : null}
          {grantRows.length === 0 ? (
            <EmptyState
              title={t('governance.noGrants')}
              icon="shield-check"
              className={styles.sectionEmpty}
            />
          ) : (
            <DataTable columns={grantCols} rows={grantRows} />
          )}
        </div>
      ) : null}
    </div>
  );
}
