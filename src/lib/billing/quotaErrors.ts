import type { TFunction } from 'i18next';
import { ApiError } from '../api/client';

export type QuotaMeta = {
  resource?: string;
  limit?: string;
  used?: string;
  reason?: string;
};

export function apiErrorMeta(err: unknown): Record<string, string> | undefined {
  if (!(err instanceof ApiError) || !err.meta) return undefined;
  return err.meta;
}

export function isQuotaExceededError(err: unknown): boolean {
  const meta = apiErrorMeta(err);
  return meta?.reason === 'quota_exceeded';
}

export function quotaMeta(err: unknown): QuotaMeta | null {
  if (!isQuotaExceededError(err)) return null;
  const meta = apiErrorMeta(err);
  if (!meta) return null;
  return {
    resource: meta.resource,
    limit: meta.limit,
    used: meta.used,
    reason: meta.reason,
  };
}

export function formatQuotaError(err: unknown, t: TFunction): string {
  const q = quotaMeta(err);
  if (!q?.resource) {
    return err instanceof Error ? err.message : t('billing.quota.generic');
  }
  const resourceLabel = t(`billing.quota.resources.${q.resource}`, {
    defaultValue: q.resource,
  });
  if (q.limit && q.used) {
    return t('billing.quota.exceededDetail', {
      resource: resourceLabel,
      used: q.used,
      limit: q.limit,
      defaultValue: `${resourceLabel} limit reached (${q.used}/${q.limit}).`,
    });
  }
  return t('billing.quota.exceeded', {
    resource: resourceLabel,
    defaultValue: `${resourceLabel} limit reached for your plan.`,
  });
}

export function isPlanRequiredError(err: unknown): boolean {
  return apiErrorMeta(err)?.reason === 'plan_required';
}
