import { useCallback, useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { AppDialog, type AppDialogOptions } from '../components/overlays/AppDialog';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { DataTable } from '../components/ui/DataTable';
import type { DataTableColumn, DataTableRow } from '../components/ui/DataTable';
import { EmptyState } from '../components/ui/EmptyState';
import { PageHeader } from '../components/ui/PageHeader';
import { SearchInput } from '../components/ui/SearchInput';
import { rentalAgreementStatusMeta } from '../data/domains';
import type { RentalCustomer } from '../data/domains';
import { api } from '../lib/api/client';
import { filterRentalCustomers, fmtAvgScore } from '../lib/rentalHistory';
import styles from './views.module.css';

export interface RentalCustomerHistoryViewProps {
  planRequired?: boolean;
  onOpenBilling?: () => void;
  customers: RentalCustomer[];
  selectedId?: string;
  loading?: boolean;
  allowWrite?: boolean;
  allowAdmin?: boolean;
  onOpenCustomer?: (c: RentalCustomer) => void;
  onBack?: () => void;
  onOpenCustomers?: () => void;
}

type History = {
  customer?: { id?: string; name?: string; blacklisted?: boolean };
  stats?: {
    reviewCount?: number;
    completedAgreementCount?: number;
    avgPunctuality?: number;
    avgCleanliness?: number;
    avgCommunication?: number;
    avgVehicleRespect?: number;
    avgOverall?: number;
  };
  recentAgreements?: Array<{
    id?: string;
    status?: string;
    vehicleId?: string;
    startAt?: string;
    endAt?: string;
    hasReturn?: boolean;
    hasReview?: boolean;
  }>;
  recentReviews?: Array<{
    id?: string;
    agreementId?: string;
    vehicleId?: string;
    punctuality?: number;
    cleanliness?: number;
    communication?: number;
    vehicleRespect?: number;
    overallScore?: number;
    comment?: string;
    visibility?: string;
    createdAt?: string;
  }>;
};

function fmtWhen(iso?: string) {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString();
}

function yesNoMeta(
  yes: boolean,
  yesLabel: string,
  noLabel: string,
): [string, string, string] {
  return yes
    ? [yesLabel, 'var(--green)', 'var(--green-subtle)']
    : [noLabel, 'var(--muted)', 'var(--surface-2)'];
}

export function RentalCustomerHistoryView({
  planRequired,
  onOpenBilling,
  customers,
  selectedId,
  loading,
  allowWrite,
  allowAdmin,
  onOpenCustomer,
  onBack,
  onOpenCustomers,
}: RentalCustomerHistoryViewProps) {
  const { t } = useTranslation();
  const [customerId, setCustomerId] = useState(selectedId || '');
  const [query, setQuery] = useState('');
  const [data, setData] = useState<History | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [dialog, setDialog] = useState<AppDialogOptions | null>(null);
  const [pendingReviewId, setPendingReviewId] = useState<string | null>(null);
  const [pendingVisibility, setPendingVisibility] = useState<'visible' | 'hidden' | null>(null);

  useEffect(() => {
    setCustomerId(selectedId || '');
  }, [selectedId]);

  const load = useCallback(async (id: string) => {
    if (!id) {
      setData(null);
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const res = await api.getRentalCustomerHistory(id);
      setData(res);
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
      setData(null);
    } finally {
      setBusy(false);
    }
  }, []);

  useEffect(() => {
    void load(customerId);
  }, [customerId, load]);

  const title = t('rental.historyTitle', { defaultValue: 'Renter history' });
  const filteredCustomers = useMemo(
    () => filterRentalCustomers(customers, query),
    [customers, query],
  );

  const openDossier = useCallback(
    (c: RentalCustomer) => {
      setCustomerId(c.id);
      onOpenCustomer?.(c);
    },
    [onOpenCustomer],
  );

  const backToList = () => {
    setCustomerId('');
    setData(null);
    onBack?.();
  };

  const listColumns: DataTableColumn[] = useMemo(
    () => [
      { id: 'name', label: t('rental.customer', { defaultValue: 'Customer' }) },
      { id: 'completed', label: t('rental.colCompleted', { defaultValue: 'Completed' }) },
      { id: 'avg', label: t('rental.colAvgScore', { defaultValue: 'Avg score' }) },
      { id: 'reviews', label: t('rental.reviews', { defaultValue: 'Reviews' }) },
      { id: 'status', label: t('common.status', { defaultValue: 'Status' }) },
    ],
    [t],
  );

  const listRows: DataTableRow[] = useMemo(
    () =>
      filteredCustomers.map((c) => {
        const [stLabel, stColor, stBg] = c.blacklisted
          ? [
              t('rental.blacklisted', { defaultValue: 'Blacklisted' }),
              'var(--red)',
              'var(--red-subtle)',
            ]
          : [
              t('rental.inGoodStanding', { defaultValue: 'In standing' }),
              'var(--green)',
              'var(--green-subtle)',
            ];
        return {
          id: c.id,
          onClick: () => openDossier(c),
          cells: {
            name: {
              kind: 'two-line',
              primary: c.name,
              secondary: c.email || c.phone || '',
            },
            completed: {
              kind: 'text',
              value: String(c.completedAgreementCount ?? 0),
            },
            avg: { kind: 'text', value: fmtAvgScore(c.avgOverall) },
            reviews: { kind: 'text', value: String(c.reviewCount ?? 0) },
            status: {
              kind: 'badge',
              label: stLabel,
              color: stColor,
              background: stBg,
              dot: true,
            },
          },
        };
      }),
    [filteredCustomers, openDossier, t],
  );

  const agreementColumns: DataTableColumn[] = useMemo(
    () => [
      { id: 'agreement', label: t('rental.agreement', { defaultValue: 'Agreement' }) },
      { id: 'status', label: t('common.status', { defaultValue: 'Status' }) },
      { id: 'vehicle', label: t('rental.vehicle', { defaultValue: 'Vehicle' }) },
      { id: 'window', label: t('rental.window', { defaultValue: 'Window' }) },
      { id: 'return', label: t('rental.return', { defaultValue: 'Return' }) },
      { id: 'review', label: t('rental.review', { defaultValue: 'Review' }) },
    ],
    [t],
  );

  const agreementRows: DataTableRow[] = useMemo(
    () =>
      (data?.recentAgreements || [])
        .filter((a) => a.id)
        .map((a) => {
          const [label, color, background] = rentalAgreementStatusMeta(a.status || 'draft');
          const [retLabel, retColor, retBg] = yesNoMeta(
            !!a.hasReturn,
            t('rental.returned', { defaultValue: 'Returned' }),
            t('rental.notReturned', { defaultValue: 'Open' }),
          );
          const [revLabel, revColor, revBg] = yesNoMeta(
            !!a.hasReview,
            t('rental.reviewed', { defaultValue: 'Reviewed' }),
            t('rental.reviewMissing', { defaultValue: 'Missing' }),
          );
          return {
            id: a.id!,
            cells: {
              agreement: { kind: 'text', value: a.id!, mono: true },
              status: { kind: 'badge', label, color, background, dot: true },
              vehicle: { kind: 'text', value: a.vehicleId || '—' },
              window: {
                kind: 'two-line',
                primary: fmtWhen(a.startAt),
                secondary: fmtWhen(a.endAt),
              },
              return: {
                kind: 'badge',
                label: retLabel,
                color: retColor,
                background: retBg,
              },
              review: {
                kind: 'badge',
                label: revLabel,
                color: a.hasReview ? revColor : 'var(--amber)',
                background: a.hasReview ? revBg : 'var(--amber-subtle)',
              },
            },
          };
        }),
    [data?.recentAgreements, t],
  );

  const closeDialog = () => {
    setDialog(null);
    setPendingReviewId(null);
    setPendingVisibility(null);
  };

  const flagReview = (reviewId: string) => {
    setPendingReviewId(reviewId);
    setDialog({
      kind: 'prompt',
      title: t('rental.flagTitle', { defaultValue: 'Flag review' }),
      message: t('rental.flagHint', {
        defaultValue: 'Describe why this review should be moderated.',
      }),
      fieldLabel: t('rental.flagReason', { defaultValue: 'Reason' }),
      placeholder: t('rental.flagPlaceholder', { defaultValue: 'e.g. inaccurate or abusive' }),
      confirmLabel: t('rental.flagSubmit', { defaultValue: 'Flag' }),
    });
  };

  const toggleVisibility = (reviewId: string, next: 'visible' | 'hidden') => {
    setPendingReviewId(reviewId);
    setPendingVisibility(next);
    setDialog({
      kind: 'confirm',
      title:
        next === 'hidden'
          ? t('rental.hideTitle', { defaultValue: 'Hide review' })
          : t('rental.unhideTitle', { defaultValue: 'Unhide review' }),
      message:
        next === 'hidden'
          ? t('rental.hideHint', { defaultValue: 'Hidden reviews are not shown on renter averages.' })
          : t('rental.unhideHint', { defaultValue: 'This review will be visible again.' }),
      confirmLabel:
        next === 'hidden'
          ? t('rental.hide', { defaultValue: 'Hide' })
          : t('rental.unhide', { defaultValue: 'Unhide' }),
      danger: next === 'hidden',
    });
  };

  if (planRequired) {
    return (
      <div className={styles.pageFull}>
        <PageHeader
          title={title}
          subtitle={t('rental.historySubtitle', { defaultValue: 'Averages and prior reviews' })}
        />
        <div className={styles.jobsBody}>
          <EmptyState
            title={t('rental.planRequired', { defaultValue: 'Rental plan required' })}
            hint={t('rental.planRequiredHint', {
              defaultValue: 'Renter history needs the rental entitlement.',
            })}
            icon="clipboard-list"
            action={
              onOpenBilling ? (
                <Button variant="primary" onClick={onOpenBilling}>
                  {t('rental.openBilling', { defaultValue: 'Open billing' })}
                </Button>
              ) : undefined
            }
          />
        </div>
      </div>
    );
  }

  const stats = data?.stats;
  const blacklisted = data?.customer?.blacklisted;
  const dossierName =
    data?.customer?.name || customers.find((c) => c.id === customerId)?.name || customerId;

  if (!customerId) {
    const emptyFilter = query.trim().length > 0;
    return (
      <div className={styles.pageFull}>
        <PageHeader
          title={title}
          subtitle={t('rental.historyListSubtitle', {
            defaultValue: 'Completed rentals and average scores — open a renter for the dossier',
          })}
          actions={
            onOpenCustomers ? (
              <Button variant="secondary" onClick={onOpenCustomers}>
                {t('rental.addCustomer', { defaultValue: 'Add customer' })}
              </Button>
            ) : undefined
          }
        />
        <div className={styles.jobsBody}>
          <div className={styles.listToolbar}>
            <SearchInput
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={t('rental.searchCustomers', {
                defaultValue: 'Search renters…',
              })}
              wrapperClassName={styles.listSearch}
            />
          </div>
          <DataTable
            columns={listColumns}
            rows={listRows}
            loading={loading}
            skeletonRows={8}
            emptyState={
              <EmptyState
                title={
                  emptyFilter
                    ? t('rental.emptyFilter', { defaultValue: 'No renters match this search' })
                    : t('rental.emptyList', { defaultValue: 'No renters yet' })
                }
                hint={
                  emptyFilter
                    ? t('rental.emptyFilterHint', {
                        defaultValue: 'Try another name, email, or phone.',
                      })
                    : t('rental.emptyListHint', {
                        defaultValue:
                          'Add a rental customer to start scoring completed agreements.',
                      })
                }
                icon="users"
                action={
                  !emptyFilter && onOpenCustomers ? (
                    <Button variant="primary" onClick={onOpenCustomers}>
                      {t('rental.addCustomer', { defaultValue: 'Add customer' })}
                    </Button>
                  ) : undefined
                }
              />
            }
          />
        </div>
      </div>
    );
  }

  return (
    <div className={styles.pageFull}>
      <PageHeader
        title={dossierName}
        subtitle={t('rental.historySubtitle', {
          defaultValue: 'Averages, completed rentals, and prior reviews',
        })}
        actions={
          <>
            <Button variant="secondary" onClick={backToList}>
              {t('rental.backToList', { defaultValue: 'All renters' })}
            </Button>
            <Button
              variant="secondary"
              onClick={() => void load(customerId)}
              disabled={!customerId || busy}
            >
              {t('common.refresh', { defaultValue: 'Refresh' })}
            </Button>
          </>
        }
      />
      <div className={styles.jobsBody}>
        {error ? <p className={styles.bannerWarn}>{error}</p> : null}

        {stats ? (
          <>
            <div className={styles.statsGrid}>
              <div className={styles.statCard}>
                <div className={styles.statCardHead}>
                  <div className={styles.statLabel}>
                    {t('rental.avgOverall', { defaultValue: 'Overall' })}
                  </div>
                  {blacklisted ? (
                    <Badge color="var(--red)" background="var(--red-subtle)" dot>
                      {t('rental.blacklisted', { defaultValue: 'Blacklisted' })}
                    </Badge>
                  ) : null}
                </div>
                <div className={styles.statValue}>{fmtAvgScore(stats.avgOverall)}</div>
                <div className={styles.statNote}>
                  {t('rental.outOfFive', { defaultValue: 'Average of 1–5 scores' })}
                </div>
              </div>
              <div className={styles.statCard}>
                <div className={styles.statLabel}>
                  {t('rental.reviews', { defaultValue: 'Reviews' })}
                </div>
                <div className={styles.statValue}>{stats.reviewCount ?? 0}</div>
              </div>
              <div className={styles.statCard}>
                <div className={styles.statLabel}>
                  {t('rental.completed', { defaultValue: 'Completed' })}
                </div>
                <div className={styles.statValue}>{stats.completedAgreementCount ?? 0}</div>
              </div>
              <div className={styles.statCard}>
                <div className={styles.statLabel}>
                  {t('rental.punctuality', { defaultValue: 'Punctuality' })}
                </div>
                <div className={styles.statValue}>{fmtAvgScore(stats.avgPunctuality)}</div>
              </div>
              <div className={styles.statCard}>
                <div className={styles.statLabel}>
                  {t('rental.cleanliness', { defaultValue: 'Cleanliness' })}
                </div>
                <div className={styles.statValue}>{fmtAvgScore(stats.avgCleanliness)}</div>
              </div>
              <div className={styles.statCard}>
                <div className={styles.statLabel}>
                  {t('rental.communication', { defaultValue: 'Communication' })}
                </div>
                <div className={styles.statValue}>{fmtAvgScore(stats.avgCommunication)}</div>
              </div>
              <div className={styles.statCard}>
                <div className={styles.statLabel}>
                  {t('rental.vehicleRespect', { defaultValue: 'Vehicle respect' })}
                </div>
                <div className={styles.statValue}>{fmtAvgScore(stats.avgVehicleRespect)}</div>
              </div>
            </div>

            <h2 className={styles.sectionHead}>
              {t('rental.agreements', { defaultValue: 'Agreements' })}
            </h2>
            <DataTable
              columns={agreementColumns}
              rows={agreementRows}
              loading={busy && !data}
              emptyState={
                <EmptyState
                  title={t('rental.noAgreements', { defaultValue: 'No agreements yet' })}
                  icon="file-text"
                />
              }
            />

            <h2 className={styles.sectionHead}>
              {t('rental.priorReviews', { defaultValue: 'Reviews' })}
            </h2>
            {(data?.recentReviews || []).length === 0 ? (
              <EmptyState
                title={t('rental.noReviews', { defaultValue: 'No reviews yet' })}
                hint={t('rental.noReviewsHint', {
                  defaultValue: 'Reviews appear after a returned agreement is scored.',
                })}
                icon="clipboard-list"
              />
            ) : (
              <div className={styles.reviewList}>
                {(data?.recentReviews || []).map((rev) => {
                  const hidden = rev.visibility === 'hidden';
                  return (
                    <article key={rev.id} className={styles.reviewCard}>
                      <div className={styles.reviewCardTop}>
                        <div>
                          <strong>
                            {fmtAvgScore(rev.overallScore)}{' '}
                            {t('rental.overall', { defaultValue: 'overall' })}
                          </strong>
                          <div className={styles.reviewMeta}>
                            {rev.agreementId ? `${rev.agreementId} · ` : ''}
                            {fmtWhen(rev.createdAt)}
                          </div>
                        </div>
                        {hidden ? (
                          <Badge color="var(--muted)" background="var(--surface-2)">
                            {t('rental.hidden', { defaultValue: 'Hidden' })}
                          </Badge>
                        ) : null}
                      </div>
                      <div className={styles.scoreChips}>
                        <Badge color="var(--text-2)" background="var(--surface-2)">
                          {t('rental.punctuality', { defaultValue: 'Punctuality' })}{' '}
                          {fmtAvgScore(rev.punctuality)}
                        </Badge>
                        <Badge color="var(--text-2)" background="var(--surface-2)">
                          {t('rental.cleanliness', { defaultValue: 'Cleanliness' })}{' '}
                          {fmtAvgScore(rev.cleanliness)}
                        </Badge>
                        <Badge color="var(--text-2)" background="var(--surface-2)">
                          {t('rental.communication', { defaultValue: 'Communication' })}{' '}
                          {fmtAvgScore(rev.communication)}
                        </Badge>
                        <Badge color="var(--text-2)" background="var(--surface-2)">
                          {t('rental.vehicleRespect', { defaultValue: 'Vehicle respect' })}{' '}
                          {fmtAvgScore(rev.vehicleRespect)}
                        </Badge>
                      </div>
                      {rev.comment ? <p className={styles.statNote}>{rev.comment}</p> : null}
                      {rev.id && (allowWrite || allowAdmin) ? (
                        <div className={styles.reviewActions}>
                          {allowWrite ? (
                            <Button variant="secondary" onClick={() => flagReview(rev.id!)}>
                              {t('rental.flag', { defaultValue: 'Flag' })}
                            </Button>
                          ) : null}
                          {allowAdmin ? (
                            <Button
                              variant="secondary"
                              onClick={() =>
                                toggleVisibility(rev.id!, hidden ? 'visible' : 'hidden')
                              }
                            >
                              {hidden
                                ? t('rental.unhide', { defaultValue: 'Unhide' })
                                : t('rental.hide', { defaultValue: 'Hide' })}
                            </Button>
                          ) : null}
                        </div>
                      ) : null}
                    </article>
                  );
                })}
              </div>
            )}
          </>
        ) : busy ? (
          <p className={styles.muted}>{t('common.loading', { defaultValue: 'Loading…' })}</p>
        ) : null}
      </div>

      <AppDialog
        options={dialog}
        onClose={closeDialog}
        onConfirm={() => {
          if (!pendingReviewId || !pendingVisibility) {
            closeDialog();
            return;
          }
          void api
            .setRentalRenterReviewVisibility(pendingReviewId, pendingVisibility)
            .then(() => load(customerId))
            .catch((e) => setError(e instanceof Error ? e.message : String(e)))
            .finally(closeDialog);
        }}
        onPromptSubmit={(reason) => {
          if (!pendingReviewId || !reason.trim()) {
            closeDialog();
            return;
          }
          void api
            .flagRentalRenterReview(pendingReviewId, { reason: reason.trim() })
            .then(() => load(customerId))
            .catch((e) => setError(e instanceof Error ? e.message : String(e)))
            .finally(closeDialog);
        }}
      />
    </div>
  );
}
