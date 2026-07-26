import type { NavGroup } from './types';

export const NAV_GROUPS: NavGroup[] = [
  {
    group: 'Operations',
    items: [
      { id: 'overview', label: 'Overview', icon: 'layout-dashboard' },
      { id: 'map', label: 'Live Map', icon: 'map' },
      { id: 'trips', label: 'Trips', icon: 'route' },
      {
        id: 'alerts',
        label: 'Alerts',
        icon: 'triangle-alert',
        badge: '4',
        badgeTone: 'critical',
      },
    ],
  },
  {
    group: 'Fleet',
    items: [
      { id: 'vehicles', label: 'Vehicles', icon: 'truck' },
      { id: 'assets', label: 'Assets', icon: 'container' },
      { id: 'classes', label: 'Vehicle Classes', icon: 'layers' },
      { id: 'groups', label: 'Vehicle Groups', icon: 'folders' },
      {
        id: 'maintenance',
        label: 'Maintenance',
        icon: 'wrench',
        badge: '3',
        badgeTone: 'warn',
      },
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
      { id: 'models', label: 'Device Models', icon: 'box' },
      { id: 'firmware', label: 'Firmware', icon: 'memory-stick' },
      { id: 'ota', label: 'OTA Campaigns', icon: 'satellite-dish' },
    ],
  },
  {
    group: 'Administration',
    items: [
      { id: 'users', label: 'Users & Roles', icon: 'users' },
      { id: 'sso', label: 'SSO & SCIM', icon: 'key-round' },
      { id: 'apikeys', label: 'API Keys', icon: 'key-round' },
      { id: 'audit', label: 'Audit Log', icon: 'scroll-text' },
      { id: 'flags', label: 'Feature Flags', icon: 'flag' },
      { id: 'gdpr', label: 'GDPR', icon: 'lock' },
    ],
  },
];
