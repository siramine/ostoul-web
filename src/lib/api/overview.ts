import type { ApiOverviewStats } from './client';
import type { StatCard } from '../../data/types';

export function overviewToStatCards(s: ApiOverviewStats): StatCard[] {
  return [
    {
      label: 'Active vehicles',
      value: String(s.activeVehicles),
      unit: '',
      icon: 'truck',
      delta: 'live',
      dir: 'up',
      tone: 'good',
      note: 'From Ostoul API',
    },
    {
      label: 'Active trips',
      value: String(s.activeTrips),
      unit: '',
      icon: 'route',
      delta: 'live',
      dir: 'up',
      tone: 'neutral',
      note: 'Derived trips',
    },
    {
      label: 'Open alerts',
      value: String(s.openAlerts),
      unit: '',
      icon: 'triangle-alert',
      delta: 'live',
      dir: s.openAlerts > 0 ? 'up' : 'down',
      tone: s.openAlerts > 0 ? 'bad' : 'good',
      note: 'Needs attention',
    },
    {
      label: 'Distance 24h',
      value: s.distanceKm24h.toFixed(0),
      unit: 'km',
      icon: 'activity',
      delta: '24h',
      dir: 'up',
      tone: 'neutral',
      note: 'Completed trips',
    },
  ];
}
