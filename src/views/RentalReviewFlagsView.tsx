import { useCallback, useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { AppDialog, type AppDialogOptions } from '../components/overlays/AppDialog';
import { Button } from '../components/ui/Button';
import { DataTable } from '../components/ui/DataTable';
import type { DataTableColumn, DataTableRow } from '../components/ui/DataTable';
import { EmptyState } from '../components/ui/EmptyState';
import { PageHeader } from '../components/ui/PageHeader';
import { SegmentedControl } from '../components/ui/SegmentedControl';
import { api } from '../lib/api/client';
import styles from './views.module.css';

export interface RentalReviewFlagsViewProps {
  planRequired?: boolean;
  onOpenBilling?: () => void;
  allowAdmin?: boolean;
}

type Flag = {
  id?: string;
  reviewId?: string;
  reason?: string;
  notes?: string;
  status?: string;
  createdBy?: string;
  createdAt?: string;
};

type FlagStatus = 'open' | 'resolved' | 'dismissed' | 'all';

function fmtWhen(iso?: string) {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString();
}

function flagStatusMeta(status: string): [string, string, string] {
  if (status === 'resolved') return ['Resolved', 'var(--green)', 'var(--green-subtle)'];
  if (status === 'dismissed') return ['Dismissed', 'var(--muted)', 'var(--surface-2)'];
  return ['Open', 'var(--amber)', 'var(--amber-subtle)'];
}

export function RentalReviewFlagsView({
  planRequired,
  onOpenBilling,
  allowAdmin,
}: RentalReviewFlagsViewProps) {
  const { t } = useTranslation();
  const [status, setStatus] = useState<FlagStatus>('open');
  const [items, setItems] = useState<Flag[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [dialog, setDialog] = useState<AppDialogOptions | null>(null);
  const [pending, setPending] = useState<{
    id: string;
    action: 'resolved' | 'dismissed' | 'hide';
    reviewId?: string;
  } | null>(null);

  const load = useCallback(async () => {
    setError(null);
    try {
      const res = await api.listRentalReviewFlags({
        status: status === 'all' ? undefined : status,
      });
      setItems(res.items || []);
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
      setItems([]);
    }
  }, [status]);

  useEffect(() => {
    void load();
  }, [load]);

  const title = t('rental.flagsTitle', { defaultValue: 'Review flags' });

  const columns: DataTableColumn[] = useMemo(
    () => [
      { id: 'reason', label: t('rental.flagReason', { defaultValue: 'Reason' }) },
      { id: 'review', label: t('rental.review', { defaultValue: 'Review' }) },
      { id: 'status', label: t('common.status', { defaultValue: 'Status' }) },
      { id: 'when', label: t('rental.reported', { defaultValue: 'Reported' }) },
      { id: 'actions', label: '', align: 'right' },
    ],
    [t],
  );

  const ask = useCallback((
    action: 'resolved' | 'dismissed' | 'hide',
    flag: Flag,
  ) => {
    if (!flag.id) return;
    setPending({ id: flag.id, action, reviewId: flag.reviewId });
    if (action === 'hide') {
      setDialog({
        kind: 'confirm',
        title: t('rental.hideReviewTitle', { defaultValue: 'Hide review' }),
        message: t('rental.hideReviewHint', {
          defaultValue: 'The review will be hidden from renter history averages.',
        }),
        confirmLabel: t('rental.hideReview', { defaultValue: 'Hide review' }),
        danger: true,
      });
      return;
    }
    setDialog({
      kind: 'confirm',
      title:
        action === 'resolved'
          ? t('rental.resolveFlag', { defaultValue: 'Resolve flag' })
          : t('rental.dismissFlag', { defaultValue: 'Dismiss flag' }),
      message:
        action === 'resolved'
          ? t('rental.resolveFlagHint', {
              defaultValue: 'Mark this report as handled. The review stays visible unless you hide it.',
            })
          : t('rental.dismissFlagHint', {
              defaultValue: 'Close this report without further action.',
            }),
      confirmLabel:
        action === 'resolved'
          ? t('rental.resolve', { defaultValue: 'Resolve' })
          : t('rental.dismiss', { defaultValue: 'Dismiss' }),
    });
  }, [t]);

  const rows: DataTableRow[] = useMemo(
    () =>
      items
        .filter((f) => f.id)
        .map((f) => {
          const [label, color, background] = flagStatusMeta(f.status || 'open');
          const open = f.status === 'open';
          return {
            id: f.id!,
            cells: {
              reason: {
                kind: 'two-line',
                primary: f.reason || '—',
                secondary: f.notes || f.createdBy || '',
              },
              review: { kind: 'text', value: f.reviewId || '—', mono: true },
              status: { kind: 'badge', label, color, background, dot: true },
              when: { kind: 'text', value: fmtWhen(f.createdAt) },
              actions: {
                kind: 'actions',
                actions: open
                  ? [
                      {
                        id: 'resolve',
                        label: t('rental.resolve', { defaultValue: 'Resolve' }),
                        icon: 'check' as const,
                        tone: 'success' as const,
                        disabled: busyId === f.id,
                        onClick: () => ask('resolved', f),
                      },
                      {
                        id: 'dismiss',
                        label: t('rental.dismiss', { defaultValue: 'Dismiss' }),
                        icon: 'x' as const,
                        disabled: busyId === f.id,
                        onClick: () => ask('dismissed', f),
                      },
                      ...(f.reviewId
                        ? [
                            {
                              id: 'hide',
                              label: t('rental.hideReview', { defaultValue: 'Hide review' }),
                              icon: 'lock' as const,
                              tone: 'warning' as const,
                              disabled: busyId === f.id,
                              onClick: () => ask('hide', f),
                            },
                          ]
                        : []),
                    ]
                  : [],
              },
            },
          };
        }),
    [items, busyId, t, ask],
  );

  if (planRequired) {
    return (
      <div className={styles.pageFull}>
        <PageHeader title={title} />
        <div className={styles.jobsBody}>
          <EmptyState
            title={t('rental.planRequired', { defaultValue: 'Rental plan required' })}
            icon="flag"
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

  if (!allowAdmin) {
    return (
      <div className={styles.pageFull}>
        <PageHeader title={title} />
        <div className={styles.jobsBody}>
          <EmptyState
            title={t('rental.adminOnly', { defaultValue: 'Admin only' })}
            hint={t('rental.adminOnlyHint', {
              defaultValue: 'Only admins can moderate flagged reviews.',
            })}
            icon="lock"
          />
        </div>
      </div>
    );
  }

  return (
    <div className={styles.pageFull}>
      <PageHeader
        title={title}
        subtitle={t('rental.flagsSubtitle', {
          defaultValue: 'Moderate reports on renter reviews',
        })}
        actions={
          <Button variant="secondary" onClick={() => void load()}>
            {t('common.refresh', { defaultValue: 'Refresh' })}
          </Button>
        }
      />
      <div className={styles.jobsBody}>
        <div className={styles.listToolbar}>
          <SegmentedControl
            aria-label={t('common.status', { defaultValue: 'Status' })}
            value={status}
            onChange={setStatus}
            options={[
              { value: 'open', label: t('rental.open', { defaultValue: 'Open' }) },
              { value: 'resolved', label: t('rental.resolved', { defaultValue: 'Resolved' }) },
              { value: 'dismissed', label: t('rental.dismissed', { defaultValue: 'Dismissed' }) },
              { value: 'all', label: t('common.all', { defaultValue: 'All' }) },
            ]}
          />
        </div>
        {error ? <p className={styles.bannerWarn}>{error}</p> : null}
        <DataTable
          columns={columns}
          rows={rows}
          emptyState={
            <EmptyState
              title={t('rental.noFlags', { defaultValue: 'No flags' })}
              hint={t('rental.noFlagsHint', {
                defaultValue: 'Flagged reviews from renter history appear here.',
              })}
              icon="flag"
            />
          }
        />
      </div>
      <AppDialog
        options={dialog}
        onClose={() => {
          setDialog(null);
          setPending(null);
        }}
        onConfirm={() => {
          if (!pending) {
            setDialog(null);
            return;
          }
          setBusyId(pending.id);
          const run =
            pending.action === 'hide' && pending.reviewId
              ? api.setRentalRenterReviewVisibility(pending.reviewId, 'hidden')
              : api.resolveRentalReviewFlag(pending.id, { status: pending.action });
          void run
            .then(() => load())
            .catch((e) => setError(e instanceof Error ? e.message : String(e)))
            .finally(() => {
              setBusyId(null);
              setDialog(null);
              setPending(null);
            });
        }}
        onPromptSubmit={() => {
          setDialog(null);
          setPending(null);
        }}
      />
    </div>
  );
}
