import type { NavGroup } from './types';

export const NAV_GROUPS: NavGroup[] = [
  {
    group: 'Live',
    items: [
      { id: 'overview', label: 'Overview', icon: 'layout-dashboard' },
      { id: 'map', label: 'Live Map', icon: 'map' },
      { id: 'alerts', label: 'Alerts', icon: 'triangle-alert' },
      { id: 'exceptions', label: 'Exceptions', icon: 'octagon-alert' },
      { id: 'inbox', label: 'Inbox', icon: 'bell' },
      { id: 'reliability', label: 'Reliability', icon: 'activity' },
    ],
  },
  {
    group: 'Dispatch',
    items: [
      { id: 'jobs', label: 'Jobs', icon: 'file-text' },
      { id: 'trips', label: 'Trips', icon: 'route' },
      { id: 'jobTemplates', label: 'Templates', icon: 'clipboard-list' },
      { id: 'jobSchedules', label: 'Recurring', icon: 'calendar' },
      { id: 'jobFailureReasons', label: 'Failure reasons', icon: 'octagon-alert' },
      { id: 'jobImport', label: 'Import jobs', icon: 'upload' },
    ],
  },
  {
    group: 'Fleet',
    items: [
      { id: 'vehicles', label: 'Vehicles', icon: 'truck' },
      { id: 'assets', label: 'Assets', icon: 'container' },
      { id: 'classes', label: 'Vehicle Classes', icon: 'layers' },
      { id: 'groups', label: 'Vehicle Groups', icon: 'folders' },
      { id: 'fuelLogs', label: 'Fuel Logs', icon: 'fuel' },
    ],
  },
  {
    group: 'People',
    items: [
      { id: 'drivers', label: 'Driver Roster', icon: 'users' },
      { id: 'driverReminders', label: 'Expiry reminders', icon: 'bell' },
      { id: 'driverTraining', label: 'Training', icon: 'clipboard-list' },
      { id: 'driverIncidents', label: 'Incidents', icon: 'triangle-alert' },
      { id: 'copairs', label: 'Co-driver Pairs', icon: 'user-check' },
    ],
  },
  {
    group: 'Maintenance',
    items: [
      { id: 'maintenance', label: 'Maintenance', icon: 'wrench' },
      { id: 'maintenanceVendors', label: 'Vendors', icon: 'building-2' },
      { id: 'maintenanceTemplates', label: 'Service templates', icon: 'clipboard-list' },
      { id: 'complianceDocTypes', label: 'Doc types', icon: 'file-text' },
      { id: 'maintenanceReminders', label: 'Reminders', icon: 'bell' },
      { id: 'compliance', label: 'Compliance', icon: 'shield-check' },
    ],
  },
  {
    group: 'Field ops',
    items: [
      { id: 'hardwareStock', label: 'Hardware stock', icon: 'box' },
      { id: 'warranties', label: 'Warranties', icon: 'shield-check' },
      { id: 'rma', label: 'RMA', icon: 'rotate-cw' },
      { id: 'install', label: 'Install', icon: 'hard-hat' },
      { id: 'tickets', label: 'Support', icon: 'circle-help' },
      { id: 'onboarding', label: 'Onboarding', icon: 'list-checks' },
    ],
  },
  {
    group: 'Rental',
    items: [
      { id: 'rentalCustomers', label: 'Customers', icon: 'users' },
      { id: 'rentalRatePlans', label: 'Rate plans', icon: 'scroll-text' },
      { id: 'rentalAgreements', label: 'Agreements', icon: 'file-text' },
      { id: 'rentalAvailability', label: 'Availability', icon: 'calendar' },
      { id: 'rentalOverdue', label: 'Overdue', icon: 'clock' },
      { id: 'rentalStolen', label: 'Stolen cases', icon: 'octagon-alert' },
      { id: 'rentalUtilization', label: 'Utilization', icon: 'gauge' },
      { id: 'rentalCustomerHistory', label: 'Renter history', icon: 'clipboard-list' },
      { id: 'rentalReviewFlags', label: 'Review flags', icon: 'flag' },
      { id: 'immobilizeRequests', label: 'Immobilize', icon: 'shield-alert' },
    ],
  },
  {
    group: 'School',
    items: [
      { id: 'schoolStudents', label: 'Students', icon: 'users' },
      { id: 'schoolGuardians', label: 'Guardians', icon: 'user-plus' },
      { id: 'schoolAppInvites', label: 'App invites', icon: 'user-check' },
      { id: 'schoolRoutes', label: 'Routes', icon: 'route' },
      { id: 'schoolAssignments', label: 'Assignments', icon: 'truck' },
      { id: 'schoolRuns', label: "Today's runs", icon: 'list-checks' },
      { id: 'schoolCalendar', label: 'Calendar', icon: 'calendar' },
      { id: 'schoolAttendanceReport', label: 'Attendance report', icon: 'clipboard-list' },
      { id: 'schoolOnTimeReport', label: 'On-time report', icon: 'clock' },
      { id: 'schoolSafety', label: 'Safety', icon: 'shield-alert' },
      { id: 'schoolSettings', label: 'Transport settings', icon: 'settings' },
    ],
  },
  {
    group: 'Cold-chain',
    items: [
      { id: 'coldChainLive', label: 'Live probes', icon: 'activity' },
      { id: 'coldChainExcursions', label: 'Excursions', icon: 'triangle-alert' },
      { id: 'coldChainCalibrations', label: 'Calibrations', icon: 'clipboard-list' },
      { id: 'coldChainCompliance', label: 'Compliance export', icon: 'scroll-text' },
    ],
  },
  {
    group: 'Construction',
    items: [
      { id: 'constructionHours', label: 'Hour meters', icon: 'clock' },
      { id: 'constructionUtilization', label: 'Utilization', icon: 'gauge' },
      { id: 'constructionWorksites', label: 'Worksites', icon: 'hexagon' },
      { id: 'constructionMovement', label: 'Movement board', icon: 'triangle-alert' },
    ],
  },
  {
    group: 'Field service',
    items: [
      { id: 'fieldServiceBoard', label: 'Board', icon: 'file-text' },
      { id: 'fieldServicePresets', label: 'Presets', icon: 'clipboard-list' },
      { id: 'fieldServiceProofPacks', label: 'Proof packs', icon: 'scroll-text' },
      { id: 'fieldServiceSlaReport', label: 'SLA report', icon: 'scroll-text' },
    ],
  },
  {
    group: 'Waste',
    items: [
      { id: 'wasteContracts', label: 'Contracts', icon: 'clipboard-list' },
      { id: 'wasteRoutes', label: 'Routes', icon: 'route' },
      { id: 'wasteRuns', label: "Today's runs", icon: 'file-text' },
      { id: 'wasteMisses', label: 'Misses', icon: 'triangle-alert' },
      { id: 'wasteCompletionReports', label: 'Completion reports', icon: 'scroll-text' },
    ],
  },
  {
    group: 'Places',
    items: [
      { id: 'sites', label: 'Sites', icon: 'building-2' },
      { id: 'geofences', label: 'Geofences', icon: 'hexagon' },
    ],
  },
  {
    group: 'Organization',
    items: [
      { id: 'branches', label: 'Branches', icon: 'map-pin' },
      { id: 'users', label: 'Users & Roles', icon: 'users' },
      { id: 'roles', label: 'Custom roles', icon: 'shield-check' },
    ],
  },
  {
    group: 'Devices',
    items: [
      { id: 'devices', label: 'Devices', icon: 'cpu' },
      { id: 'models', label: 'Device Models', icon: 'box' },
      { id: 'firmware', label: 'Firmware', icon: 'memory-stick' },
      { id: 'ota', label: 'OTA Campaigns', icon: 'satellite-dish' },
      { id: 'webhooks', label: 'Webhooks', icon: 'webhook' },
    ],
  },
  {
    group: 'Administration',
    items: [
      { id: 'billing', label: 'Billing', icon: 'credit-card' },
      { id: 'reports', label: 'Reports', icon: 'scroll-text' },
      { id: 'sso', label: 'SSO & SCIM', icon: 'key-round' },
      { id: 'apikeys', label: 'API Keys', icon: 'settings' },
      { id: 'audit', label: 'Audit Log', icon: 'clipboard-list' },
      { id: 'flags', label: 'Feature Flags', icon: 'toggle-left' },
      { id: 'gdpr', label: 'GDPR', icon: 'lock' },
      { id: 'retention', label: 'Data retention', icon: 'clock' },
      { id: 'dlq', label: 'Dead Letter Queue', icon: 'archive' },
    ],
  },
];
