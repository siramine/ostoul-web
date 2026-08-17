import type { ApiOverviewStats } from './client';
import type { StatCard } from '../../data/types';

/** Stable i18n keys under overview.kpi.* (translated in OverviewView). */
export function overviewToStatCards(s: ApiOverviewStats): StatCard[] {
  return [
    {
      label: 'overview.kpi.activeVehicles',
      value: String(s.activeVehicles),
      unit: '',
      icon: 'truck',
      delta: '',
      dir: 'up',
      tone: s.activeVehicles > 0 ? 'good' : 'neutral',
      note: 'overview.kpi.activeVehiclesNote',
    },
    {
      label: 'overview.kpi.activeTrips',
      value: String(s.activeTrips),
      unit: '',
      icon: 'route',
      delta: '',
      dir: 'up',
      tone: 'neutral',
      note: 'overview.kpi.activeTripsNote',
    },
    {
      label: 'overview.kpi.openAlerts',
      value: String(s.openAlerts),
      unit: '',
      icon: 'triangle-alert',
      delta: '',
      dir: 'up',
      tone: s.openAlerts > 0 ? 'bad' : 'neutral',
      note: 'overview.kpi.openAlertsNote',
    },
    {
      label: 'overview.kpi.distance24h',
      value: s.distanceKm24h.toFixed(0),
      unit: 'km',
      icon: 'activity',
      delta: '',
      dir: 'up',
      tone: 'neutral',
      note: 'overview.kpi.distance24hNote',
    },
  ];
}
