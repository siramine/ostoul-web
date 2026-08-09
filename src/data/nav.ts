import type { NavGroup } from './types';

export const NAV_GROUPS: NavGroup[] = [
  {
    group: 'Operations',
    items: [
      { id: 'overview', label: 'Overview', icon: 'layout-dashboard' },
      { id: 'map', label: 'Live Map', icon: 'map' },
      { id: 'jobs', label: 'Jobs', icon: 'file-text' },
      { id: 'inbox', label: 'Inbox', icon: 'bell' },
      { id: 'exceptions', label: 'Exceptions', icon: 'octagon-alert' },
      { id: 'tickets', label: 'Support', icon: 'circle-help' },
      { id: 'reliability', label: 'Reliability', icon: 'activity' },
      { id: 'onboarding', label: 'Onboarding', icon: 'list-checks' },
      { id: 'trips', label: 'Trips', icon: 'route' },
      { id: 'alerts', label: 'Alerts', icon: 'triangle-alert' },
    ],
  },
  {
    group: 'Fleet',
    items: [
      { id: 'vehicles', label: 'Vehicles', icon: 'truck' },
      { id: 'assets', label: 'Assets', icon: 'container' },
      { id: 'classes', label: 'Vehicle Classes', icon: 'layers' },
      { id: 'groups', label: 'Vehicle Groups', icon: 'folders' },
      { id: 'maintenance', label: 'Maintenance', icon: 'wrench' },
      { id: 'hardwareStock', label: 'Hardware stock', icon: 'box' },
      { id: 'warranties', label: 'Warranties', icon: 'shield-check' },
      { id: 'rma', label: 'RMA', icon: 'rotate-cw' },
      { id: 'fuelLogs', label: 'Fuel Logs', icon: 'fuel' },
    ],
  },
  {
    group: 'Drivers',
    items: [
      { id: 'drivers', label: 'Driver Roster', icon: 'users' },
      { id: 'copairs', label: 'Co-driver Pairs', icon: 'user-check' },
      { id: 'compliance', label: 'Compliance', icon: 'shield-check' },
    ],
  },
  {
    group: 'Locations',
    items: [
      { id: 'sites', label: 'Sites', icon: 'building-2' },
      { id: 'geofences', label: 'Geofences', icon: 'hexagon' },
    ],
  },
  {
    group: 'Integrations',
    items: [
      { id: 'webhooks', label: 'Webhooks', icon: 'webhook' },
      { id: 'devices', label: 'Devices', icon: 'cpu' },
      { id: 'install', label: 'Install', icon: 'hard-hat' },
      { id: 'models', label: 'Device Models', icon: 'box' },
      { id: 'firmware', label: 'Firmware', icon: 'memory-stick' },
      { id: 'ota', label: 'OTA Campaigns', icon: 'satellite-dish' },
    ],
  },
  {
    group: 'Administration',
    items: [
      { id: 'users', label: 'Users & Roles', icon: 'users' },
      { id: 'billing', label: 'Billing', icon: 'credit-card' },
      { id: 'reports', label: 'Reports', icon: 'scroll-text' },
      { id: 'sso', label: 'SSO & SCIM', icon: 'key-round' },
      { id: 'apikeys', label: 'API Keys', icon: 'settings' },
      { id: 'audit', label: 'Audit Log', icon: 'clipboard-list' },
      { id: 'flags', label: 'Feature Flags', icon: 'toggle-left' },
      { id: 'gdpr', label: 'GDPR', icon: 'lock' },
      { id: 'dlq', label: 'Dead Letter Queue', icon: 'archive' },
    ],
  },
];
