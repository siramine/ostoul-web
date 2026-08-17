/** Whether a list toolbar has an active search or filter (not “none yet”). */
export function listIsFiltered(
  query: string,
  filterValues: Record<string, string> = {},
): boolean {
  if (query.trim()) return true;
  return Object.values(filterValues).some((v) => !!v && v !== 'all');
}

export type ListEmptyTitleKey = 'list.emptyNone' | 'list.emptyFilter';
export type ListEmptyHintKey =
  | 'list.emptyNoneHint'
  | 'list.emptyNoneHintCreate'
  | 'list.emptyFilterHint';

/**
 * Empty copy for catalog tables (Alerts/Trips/Templates via ListView, etc.).
 * Matches Jobs: unfiltered “none yet” vs filter language; create verb is the action.
 */
export function listEmptyI18nKeys(
  query: string,
  filterValues: Record<string, string> = {},
  canCreate = false,
): { title: ListEmptyTitleKey; hint: ListEmptyHintKey } {
  if (listIsFiltered(query, filterValues)) {
    return { title: 'list.emptyFilter', hint: 'list.emptyFilterHint' };
  }
  return {
    title: 'list.emptyNone',
    hint: canCreate ? 'list.emptyNoneHintCreate' : 'list.emptyNoneHint',
  };
}
