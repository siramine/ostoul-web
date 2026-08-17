import { api } from './api/client';

/** Overview “Active jobs” and the Jobs default filter share this set. */
export const ACTIVE_JOB_STATUSES = ['assigned', 'in_progress'] as const;

/** FilterMenu value for assigned + in_progress (API has no “active” status). */
export const DEFAULT_JOB_STATUS_FILTER = 'active';

export function isActiveJobFilter(filter: string): boolean {
  return filter === 'active' || filter === 'assigned,in_progress';
}

export function isActiveJobStatus(status: string): boolean {
  const s = status.toLowerCase().replace(/-/g, '_');
  return s === 'assigned' || s === 'in_progress' || s === 'active';
}

export function jobMatchesStatusFilter(status: string, filter: string): boolean {
  if (!filter) return true;
  if (isActiveJobFilter(filter)) return isActiveJobStatus(status);
  return status.toLowerCase().replace(/-/g, '_') === filter.toLowerCase().replace(/-/g, '_');
}

export function mergeJobPages(
  pages: Array<{ items?: Record<string, unknown>[] }>,
): Record<string, unknown>[] {
  const byId = new Map<string, Record<string, unknown>>();
  for (const page of pages) {
    for (const j of page.items || []) {
      const id = String(j.id || '');
      if (id) byId.set(id, j);
    }
  }
  return [...byId.values()];
}

const JOB_PAGE = 200;

/** Fetch jobs for the Jobs list / Overview using the same status filter. */
export async function listJobsForFilter(filter: string) {
  if (isActiveJobFilter(filter)) {
    const pages = await Promise.all(
      ACTIVE_JOB_STATUSES.map((status) => api.listJobs({ status, pageSize: JOB_PAGE })),
    );
    return { items: mergeJobPages(pages) };
  }
  return api.listJobs({
    status: filter || undefined,
    pageSize: JOB_PAGE,
  });
}
