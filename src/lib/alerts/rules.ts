/** Alert rule catalog aligned with API AllowedAlertRuleTypes. */

export const ALERT_RULE_TYPES = [
  'overspeed',
  'idle_timeout',
  'harsh_braking',
  'offline',
  'geofence_enter',
  'geofence_exit',
  'battery_low',
  'ext_power_lost',
  'fuel_sudden_drop',
] as const;

export type AlertRuleType = (typeof ALERT_RULE_TYPES)[number];

const LABELS: Record<string, string> = {
  overspeed: 'Overspeed',
  idle_timeout: 'Idle timeout',
  harsh_braking: 'Harsh braking',
  offline: 'Device offline',
  geofence_enter: 'Geofence enter',
  geofence_exit: 'Geofence exit',
  battery_low: 'Battery low',
  ext_power_lost: 'External power lost',
  fuel_sudden_drop: 'Fuel sudden drop',
};

/** Default threshold when creating a rule (matches API defaults). */
export const ALERT_RULE_DEFAULT_THRESHOLD: Record<string, number> = {
  overspeed: 120,
  idle_timeout: 15,
  harsh_braking: 30,
  offline: 0,
  geofence_enter: 0,
  geofence_exit: 0,
  battery_low: 20,
  ext_power_lost: 0,
  fuel_sudden_drop: 15,
};

const THRESHOLD_HINT: Record<string, string> = {
  overspeed: 'Speed limit in km/h',
  idle_timeout: 'Idle duration in minutes',
  harsh_braking: 'Minimum speed drop (km/h) between samples',
  offline: 'Unused (0) — fires on device offline',
  geofence_enter: 'Unused (0) — fires on enter',
  geofence_exit: 'Unused (0) — fires on exit',
  battery_low: 'Battery percent floor (0–100)',
  ext_power_lost: 'Unused (0) — fires when external power is lost',
  fuel_sudden_drop: 'Minimum fuel % drop within lookback',
};

export function alertRuleTypeLabel(ruleType: string): string {
  return LABELS[ruleType] || ruleType;
}

export function alertRuleThresholdHint(ruleType: string): string {
  return THRESHOLD_HINT[ruleType] || 'Threshold for this rule type';
}

export function formatAlertRuleCond(ruleType: string, threshold: number): string {
  const label = alertRuleTypeLabel(ruleType);
  switch (ruleType) {
    case 'overspeed':
      return `${label} · > ${threshold} km/h`;
    case 'idle_timeout':
      return `${label} · ${threshold} min`;
    case 'harsh_braking':
      return `${label} · Δ ≥ ${threshold} km/h`;
    case 'battery_low':
      return `${label} · ≤ ${threshold}%`;
    case 'fuel_sudden_drop':
      return `${label} · drop ≥ ${threshold}%`;
    case 'offline':
    case 'geofence_enter':
    case 'geofence_exit':
    case 'ext_power_lost':
      return label;
    default:
      return `${label} · threshold ${threshold}`;
  }
}

export const alertRuleTypeOptions = ALERT_RULE_TYPES.map((value) => ({
  value,
  label: LABELS[value] ?? value,
}));
