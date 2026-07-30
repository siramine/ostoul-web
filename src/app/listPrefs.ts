export interface SavedListView {
  id: string;
  name: string;
  query: string;
  filters: Record<string, string>;
  hiddenColumns: string[];
}

function colsKey(view: string) {
  return `ostoul_list_cols_${view}`;
}

function viewsKey(view: string) {
  return `ostoul_list_views_${view}`;
}

function notesKey(alertId: string) {
  return `ostoul_alert_note_${alertId}`;
}

export function loadHiddenColumns(view: string): string[] {
  try {
    const raw = localStorage.getItem(colsKey(view));
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    return Array.isArray(parsed)
      ? parsed.filter((x): x is string => typeof x === 'string')
      : [];
  } catch {
    return [];
  }
}

export function saveHiddenColumns(view: string, ids: string[]) {
  try {
    localStorage.setItem(colsKey(view), JSON.stringify(ids));
  } catch {
    /* ignore quota */
  }
}

export function loadSavedViews(view: string): SavedListView[] {
  try {
    const raw = localStorage.getItem(viewsKey(view));
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (v): v is SavedListView =>
        !!v &&
        typeof v === 'object' &&
        typeof (v as SavedListView).id === 'string' &&
        typeof (v as SavedListView).name === 'string',
    );
  } catch {
    return [];
  }
}

export function saveSavedViews(view: string, views: SavedListView[]) {
  try {
    localStorage.setItem(viewsKey(view), JSON.stringify(views));
  } catch {
    /* ignore */
  }
}

export function loadAlertNote(alertId: string): string {
  try {
    return localStorage.getItem(notesKey(alertId)) || '';
  } catch {
    return '';
  }
}

export function saveAlertNote(alertId: string, note: string) {
  try {
    if (!note.trim()) localStorage.removeItem(notesKey(alertId));
    else localStorage.setItem(notesKey(alertId), note);
  } catch {
    /* ignore */
  }
}
