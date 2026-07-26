import type { CityTag, StatusSegment } from './types';

/** Map city tags for overview/map filters (static geography; counts come from live vehicles). */
export const cities: CityTag[] = [
  { name: 'Tangier', lat: 35.7595, lng: -5.834 },
  { name: 'Fez', lat: 34.0181, lng: -5.0078 },
  { name: 'Rabat', lat: 34.0209, lng: -6.8416 },
  { name: 'Casablanca', lat: 33.5731, lng: -7.5898 },
  { name: 'Marrakech', lat: 31.6295, lng: -7.9811 },
  { name: 'Agadir', lat: 30.4278, lng: -9.5981 },
];

/** Status segment labels/colors; live counts are derived from API vehicles. */
export const statusRaw: StatusSegment[] = [
  { label: 'Moving', count: 0, color: 'var(--green)', icon: 'navigation' },
  { label: 'Idling', count: 0, color: 'var(--amber)', icon: 'clock' },
  { label: 'Parked', count: 0, color: 'var(--blue)', icon: 'parking' },
  { label: 'Offline', count: 0, color: 'var(--muted)', icon: 'wifi-off' },
  { label: 'Maintenance', count: 0, color: 'var(--violet)', icon: 'wrench' },
  { label: 'Critical', count: 0, color: 'var(--red)', icon: 'triangle-alert' },
];
