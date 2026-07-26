import type { StatusSegment } from './types';

/** Status segment labels/colors; live counts are derived from API vehicles. */
export const statusRaw: StatusSegment[] = [
  { label: 'Moving', count: 0, color: 'var(--green)', icon: 'navigation' },
  { label: 'Idling', count: 0, color: 'var(--amber)', icon: 'clock' },
  { label: 'Parked', count: 0, color: 'var(--blue)', icon: 'parking' },
  { label: 'Offline', count: 0, color: 'var(--muted)', icon: 'wifi-off' },
  { label: 'Maintenance', count: 0, color: 'var(--violet)', icon: 'wrench' },
  { label: 'Critical', count: 0, color: 'var(--red)', icon: 'triangle-alert' },
];
