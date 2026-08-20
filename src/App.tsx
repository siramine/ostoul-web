import { useEffect, useMemo, useRef, useState, type MouseEvent, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import i18n, { getStoredLocale, isAppLocale, setAppLocale } from './i18n';
import { OstoulProvider, useOstoul } from './app/OstoulProvider';
import { buildListModel, isListView } from './app/listModel';
import {
  loadHiddenColumns,
  loadSavedViews,
  saveHiddenColumns,
  saveSavedViews,
  type SavedListView,
} from './app/listPrefs';
import {
  buildAlertTimeline,
  buildBreadcrumbs,
  buildCmdkResults,
  buildEntityModel,
  buildOtaModel,
  buildTripModel,
} from './app/viewModels';
import { AppShell } from './components/layout/AppShell';
import { Sidebar } from './components/layout/Sidebar';
import { Topbar } from './components/layout/Topbar';
import { TrialBanner } from './components/layout/TrialBanner';
import { OfflineBanner } from './components/layout/OfflineBanner';
import layoutStyles from './components/layout/layout.module.css';
import {
  AlertDrawer,
  CommandPalette,
  NotificationPanel,
  RentalBlockDrawer,
  ToastStack,
  VehicleDrawer,
} from './components/overlays';
import type { NotificationItem } from './components/overlays';
import type { ActionMenuItem } from './components/ui/ActionMenu';
import { Button } from './components/ui/Button';
import { NAV_GROUPS } from './data/nav';
import type { ActiveTrip, AppView, AssignmentBlocker, FaultTriageItem, FaultTriageResult, FuelFraudException, FuelFraudExceptionsResult, JobRouteIntel, OverviewAlert, StatusSegment, Vehicle } from './data/types';
import type { JobEditorInitial, JobEditorStop } from './views/JobEditorView';
import type { JobTemplateEditorInitial } from './views/JobTemplateEditorView';
import type { RentalVehicleBlock } from './data/domains';
import { api, ApiError } from './lib/api/client';
import { fleetSize, fleetStatusSegments, isCountedVehicle, unpairedDeviceCount } from './lib/fleet';
import { driverMapVehicles, orgChromeMode } from './lib/driverScope';
import {
  DEFAULT_JOB_STATUS_FILTER,
  isActiveJobStatus,
  jobMatchesStatusFilter,
  listJobsForFilter,
} from './lib/jobs';
import { ORG_TIMEZONE, latestRecordedAt, overviewUpdated } from './lib/overviewClock';
import { fuelCostsAligned, currentCalendarMonthDateRange, dateRangeToHubQuery } from './lib/reportingHubReconciliation';
import { subscribeWebPush, unsubscribeWebPush, webPushSupported } from './lib/webpush';
import { flushDriverMutationQueue } from './lib/offline/flush';
import { setJobStatusQueued, submitDVIRQueued } from './lib/offline/driverMutations';
import { isAllowedExternalRedirect } from './lib/security/redirectHosts';
import { mapAlert, latLngToMap } from './lib/api/mappers';
import { runCreateFlow } from './lib/api/createFlows';
import { billingPlanLabel } from './lib/billing/labels';
import { formatQuotaError, isQuotaExceededError } from './lib/billing/quotaErrors';
import { navItemEntitlement } from './lib/billing/navEntitlements';
import { PlanUpgradeEmpty } from './components/billing/PlanUpgradeEmpty';
import { editFormSpecs, getCreateFormSpec } from './lib/forms/specs';
import {
  requestImmobilize,
  materializeSchoolRuns,
  inviteSchoolGuardian,
  manageSchoolRoute,
  manageSchoolCalendarException,
  manageRentalAgreement,
  manageRentalBlock,
  manageJobSchedule,
  manageTicket,
  manageWorkOrder,
  uploadComplianceForEntity,
} from './app/catalogActions';
import { loadAlertsFromApi } from './app/bootstrapApi';
import { formFile, formString } from './lib/forms/types';
import { datetimeLocalToRFC3339, toDateTimeLocalValue } from './lib/forms/dates';
import {
  commitOrgCurrency,
  currencySelectOptions,
  getStoredCurrency,
  isCurrencyCode,
  pendingCurrencyMigration,
  resolveOrgCurrency,
  setStoredCurrency,
} from './lib/currency';
import {
  listMapStyleOptions,
  readStoredMapStyleId,
  setStoredMapStyleId,
  type MapStyleId,
} from './lib/map/config';
import { rememberTrackingUrl, trackingUrlPath } from './lib/trackingUrls';
import { canAdmin, canDriverWrite, canWrite, isDriverRole } from './lib/rbac';
import {
  EMPTY_VERTICAL_EXCEPTIONS,
  todayISODate,
  verticalGroupBadges,
  type VerticalExceptionCounts,
} from './lib/verticalExceptions';
import type { CatalogKey } from './app/catalogLoaders';
import { linkAsset, linkDriver, linkVehicle, RELIABILITY_VEHICLE_KEY } from './app/entityLinks';
import { BUILT_VIEWS, compass, statusMeta } from './lib/meta';
import {
  AlertsView,
  ComplianceView,
  DlqView,
  GovernanceView,
  EntityDetailView,
  ExceptionsView,
  FuelLogsView,
  GeofencesView,
  InboxView,
  JobDetailView,
  JobEditorView,
  JobTemplateEditorView,
  DispatchSettingsView,
  JobsView,
  CalendarView,
  ListView,
  MaintenanceView,
  LoginView,
  MapView,
  OtaDetailView,
  OverviewView,
  type OverviewActionItem,
  PlaceholderView,
  ReliabilityView,
  type ReliabilityOpsContext,
  DriverSafetyView,
  type DriverSafetyTab,
  type FleetSafetySummaryData,
  type CoachingQueueRow,
  ColdChainLiveView,
  ColdChainOpsView,
  ConstructionView,
  ConstructionWorksitesView,
  FieldServiceBoardView,
  FieldServicePresetsView,
  FieldServiceProofPacksView,
  FieldServiceSLAReportView,
  WasteContractsView,
  WasteRoutesView,
  WasteRunsView,
  WasteMissesView,
  WasteCompletionReportsView,
  RentalCustomerHistoryView,
  RentalReviewFlagsView,
  OnboardingView,
  InstallView,
  onboardingStepTargetView,
  ReportsView,
  IntegrationHubView,
  PublicTrackingPage,
  isPublicTrackingPath,
  AuthActionPage,
  matchAuthPath,
  LegalPage,
  matchLegalPath,
  SitesView,
  SchoolRoutesView,
  SsoView,
  BillingView,
  TripDetailView,
  type ComplianceTab,
  type DlqEntry,
  type DlqStatus,
  type ExceptionRow,
  type FuelLogRow,
  type GeofenceDrawTool,
  type JobRow,
  type OnboardingStepRow,
  type OnboardingSummaryMetrics,
  type InstallSessionRow,
  type ReliabilityPresenceFilter,
  type ReliabilitySummary,
  type ReliabilityVehicleRow,
  type ReportRunRow,
  type ReportScheduleRow,
  type ReportRecipient,
  type HubTemplateRow,
  type HubSummaryData,
  type ReportsHubTab,
  type IntegrationsHubTab,
  type IntegrationHubSummaryData,
  type ApiKeyTemplateRow,
  type ImportJobRow,
  type PartnerGuideSectionRow,
  type WebhookDeliveryRow,
} from './views';
import { apiKeyRowActions, webhookRowActions } from './app/catalogRowActions';
import type { LocationMapDraft } from './views/LocationMap';
import type { SchoolStop } from './data/domains';

function mapAssignmentBlockers(
  items: Array<Record<string, unknown>> | undefined,
): AssignmentBlocker[] {
  return (items || []).map((b) => ({
    code: String(b.code || ''),
    message: String(b.message || ''),
    severity: String(b.severity || 'block'),
    vehicleId: b.vehicleId ? String(b.vehicleId) : undefined,
    driverId: b.driverId ? String(b.driverId) : undefined,
    workOrderId: b.workOrderId ? String(b.workOrderId) : undefined,
    workOrderStatus: b.workOrderStatus ? String(b.workOrderStatus) : undefined,
    workOrderDue: b.workOrderDue ? String(b.workOrderDue) : undefined,
    dvirId: b.dvirId ? String(b.dvirId) : undefined,
  }));
}

function userInitials(user: { name?: string; email: string } | null): string {
  if (!user) return '—';
  const name = (user.name || '').trim();
  if (name) {
    const parts = name.split(/\s+/).filter(Boolean);
    if (parts.length >= 2) {
      return `${parts[0]![0] ?? ''}${parts[1]![0] ?? ''}`.toUpperCase();
    }
    return name.slice(0, 2).toUpperCase();
  }
  return user.email.slice(0, 2).toUpperCase();
}

/** Parse report recipient lines: `email`, `email|fr`, `email|ar`, `email|en|pdf`. */
function parseReportRecipientLines(text: string): ReportRecipient[] {
  const chunks = text
    .split(/[\r\n]+/)
    .flatMap((line) => line.split(/[,;]+/))
    .map((s) => s.trim())
    .filter(Boolean);
  const out: ReportRecipient[] = [];
  for (const chunk of chunks) {
    const parts = chunk
      .split('|')
      .map((p) => p.trim())
      .filter(Boolean);
    if (!parts.length) continue;
    const email = parts[0]!;
    if (!email.includes('@')) continue;
    let locale: string | undefined;
    let includePdf = false;
    for (const p of parts.slice(1)) {
      const low = p.toLowerCase();
      if (isAppLocale(low)) locale = low;
      else if (low === 'pdf') includePdf = true;
    }
    const row: ReportRecipient = { email };
    if (locale) row.locale = locale;
    if (includePdf) row.includePdf = true;
    out.push(row);
  }
  return out;
}

function mapReportRecipients(raw: unknown): ReportRecipient[] {
  if (!Array.isArray(raw)) return [];
  const out: ReportRecipient[] = [];
  for (const item of raw) {
    if (typeof item === 'string') {
      const email = item.trim();
      if (email) out.push({ email });
      continue;
    }
    if (item && typeof item === 'object') {
      const o = item as Record<string, unknown>;
      const email = String(o.email || '').trim();
      if (!email) continue;
      const locale = String(o.locale || '').toLowerCase();
      const row: ReportRecipient = { email };
      if (isAppLocale(locale)) row.locale = locale;
      if (o.includePdf) row.includePdf = true;
      out.push(row);
    }
  }
  return out;
}

function mapOverviewActiveJob(j: Record<string, unknown>) {
  const stops = Array.isArray(j.stops) ? j.stops : [];
  const next = stops.find(
    (s) =>
      s &&
      typeof s === 'object' &&
      ['pending', 'en_route', 'arrived'].includes(String((s as { status?: string }).status)),
  ) as { etaAt?: string } | undefined;
  return {
    id: String(j.id || ''),
    reference: String(j.reference || j.id || ''),
    customerName: String(j.customerName || ''),
    status: String(j.status || ''),
    priority: j.priority ? String(j.priority) : undefined,
    vehiclePlate: j.vehiclePlate ? String(j.vehiclePlate) : undefined,
    driverName: j.driverName ? String(j.driverName) : undefined,
    vehicleId: j.vehicleId ? String(j.vehicleId) : undefined,
    driverId: j.driverId ? String(j.driverId) : undefined,
    nextEta: next?.etaAt ? new Date(String(next.etaAt)).toLocaleString() : undefined,
  };
}

function exceptionSeverityRank(sev: string): number {
  const s = sev.toLowerCase();
  if (s === 'critical' || s === 'high') return 0;
  if (s === 'warn' || s === 'warning' || s === 'medium') return 1;
  return 2;
}

function actionSeverityFromRank(rank: number): OverviewActionItem['severity'] {
  if (rank === 0) return 'critical';
  if (rank === 1) return 'warning';
  return 'info';
}

function exceptionActionHint(
  kind: string,
  tr: (key: string) => string,
): string {
  const k = kind.toLowerCase();
  if (k.includes('fuel_tx_unmatched') || k.includes('fuel_tx_volume')) {
    return tr('exceptions.action.reconcileFuel');
  }
  if (k.includes('offline_on_job')) return tr('exceptions.action.checkVehicle');
  if (k.includes('blocking_wo')) return tr('exceptions.action.resolveMaintenance');
  if (k.includes('dvir')) return tr('exceptions.action.reviewDvir');
  if (k.includes('idle')) return tr('exceptions.action.reviewIdle');
  if (k.startsWith('hardware_')) return tr('exceptions.action.openReliability');
  return tr('exceptions.action.review');
}

function AppContent() {
  const app = useOstoul();
  const trackToken =
    typeof window !== 'undefined' ? isPublicTrackingPath(window.location.pathname) : null;
  const authPath =
    typeof window !== 'undefined' ? matchAuthPath(window.location.pathname) : null;
  const legalPath =
    typeof window !== 'undefined' ? matchLegalPath(window.location.pathname) : null;

  if (trackToken) {
    return (
      <>
        <PublicTrackingPage token={trackToken} />
        <ToastStack toasts={app.toasts} />
      </>
    );
  }

  if (authPath) {
    return (
      <>
        <AuthActionPage mode={authPath} />
        <ToastStack toasts={app.toasts} />
      </>
    );
  }

  if (legalPath) {
    return (
      <>
        <LegalPage mode={legalPath} />
        <ToastStack toasts={app.toasts} />
      </>
    );
  }

  if (app.authStatus === 'checking') {
    return (
      <div className={layoutStyles.sessionRestore}>
        {i18n.t('common.restoringSession')}
      </div>
    );
  }

  if (app.authStatus === 'unauthenticated') {
    return (
      <>
        <LoginView
          onLogin={app.login}
          onMfaVerify={app.completeMfaLogin}
          onMfaEnrollConfirm={app.completeMfaEnroll}
          onMfaEnrollDone={app.finishPendingMfaEnroll}
          onSignup={app.signup}
          onSsoComplete={app.completeSsoLogin}
        />
        <ToastStack toasts={app.toasts} />
      </>
    );
  }

  return <AuthenticatedApp />;
}

function AuthenticatedApp() {
  const { t, i18n } = useTranslation();
  const app = useOstoul();
  const [complianceTab, setComplianceTab] = useState<ComplianceTab>('workspace');
  const [pushPromptOpen, setPushPromptOpen] = useState(false);
  const pushPromptShownRef = useRef(false);
  const [geoSel, setGeoSel] = useState<string | null>(null);
  const [geoTool, setGeoTool] = useState<GeofenceDrawTool>(null);
  const [geoDirty, setGeoDirty] = useState(false);
  const [geoDraft, setGeoDraft] = useState<LocationMapDraft | null>(null);
  const [geoCreating, setGeoCreating] = useState(false);
  const [siteSel, setSiteSel] = useState<string | null>(null);
  const [sitePlacing, setSitePlacing] = useState(false);
  const [sitePlaceMode, setSitePlaceMode] = useState<'create' | 'relocate' | null>(
    null,
  );
  const [siteDraft, setSiteDraft] = useState<LocationMapDraft | null>(null);
  const [siteRelocateId, setSiteRelocateId] = useState<string | null>(null);
  const [schoolRouteSel, setSchoolRouteSel] = useState<string | null>(null);
  const [schoolStopSel, setSchoolStopSel] = useState<string | null>(null);
  const [schoolStops, setSchoolStops] = useState<SchoolStop[]>([]);
  const [schoolRouteGeometry, setSchoolRouteGeometry] = useState<
    [number, number][] | null
  >(null);
  const [schoolStopPlacing, setSchoolStopPlacing] = useState(false);
  const [schoolStopPlaceMode, setSchoolStopPlaceMode] = useState<
    'create' | 'relocate' | null
  >(null);
  const [schoolStopDraft, setSchoolStopDraft] =
    useState<LocationMapDraft | null>(null);
  const [schoolStopRelocateId, setSchoolStopRelocateId] = useState<string | null>(
    null,
  );
  const [schoolStopsEpoch, setSchoolStopsEpoch] = useState(0);
  const [hiddenColumns, setHiddenColumns] = useState<string[]>([]);
  const [savedViews, setSavedViews] = useState<SavedListView[]>([]);
  const [rentalBlockDrawer, setRentalBlockDrawer] =
    useState<RentalVehicleBlock | null>(null);
  const [alertNote, setAlertNote] = useState('');
  const [dlqStatus, setDlqStatus] = useState<DlqStatus>('pending');
  const [dlqEntries, setDlqEntries] = useState<DlqEntry[]>([]);
  const [dlqLoading, setDlqLoading] = useState(false);
  const [jobRows, setJobRows] = useState<JobRow[]>([]);
  const [jobStatusFilter, setJobStatusFilter] = useState(DEFAULT_JOB_STATUS_FILTER);
  const [jobQuery, setJobQuery] = useState('');
  const [jobsLoading, setJobsLoading] = useState(false);
  const [jobsPlanRequired, setJobsPlanRequired] = useState(false);
  const [selectedJobId, setSelectedJobId] = useState<string | null>(null);
  const driverMapListInit = useRef(false);
  const [jobDetail, setJobDetail] = useState<Record<string, unknown> | null>(null);
  const [jobDetailLoading, setJobDetailLoading] = useState(false);
  const [jobRouteGeometry, setJobRouteGeometry] = useState<[number, number][] | null>(null);
  const [jobRouteIntel, setJobRouteIntel] = useState<JobRouteIntel | null>(null);
  const [jobEditorBusy, setJobEditorBusy] = useState(false);
  const [jobEditorError, setJobEditorError] = useState<string | null>(null);
  const [jobEditorLoading, setJobEditorLoading] = useState(false);
  const [jobEditorInitial, setJobEditorInitial] = useState<JobEditorInitial | null>(null);
  const [templateEditorBusy, setTemplateEditorBusy] = useState(false);
  const [templateEditorError, setTemplateEditorError] = useState<string | null>(null);
  const [templateEditorLoading, setTemplateEditorLoading] = useState(false);
  const [templateEditorInitial, setTemplateEditorInitial] =
    useState<JobTemplateEditorInitial | null>(null);
  const [dispatchSettings, setDispatchSettings] = useState<{
    detourAlertEnabled: boolean;
    detourCorridorRadiusM: number;
    detourMinMinutes: number;
    routeCostPerKm: number;
  } | null>(null);
  const [dispatchSettingsLoading, setDispatchSettingsLoading] = useState(false);
  const [dispatchSettingsBusy, setDispatchSettingsBusy] = useState(false);
  const [dispatchSettingsError, setDispatchSettingsError] = useState<string | null>(null);
  const [depotEtaLabel, setDepotEtaLabel] = useState<string | null>(null);
  const [navOpen, setNavOpen] = useState(false);
  const [coreLoadedAt, setCoreLoadedAt] = useState<string | null>(null);
  const alertNoteTimer = useRef<number | null>(null);
  const [jobTimeline, setJobTimeline] = useState<
    Array<{ id: string; type: string; at: string; actorId?: string }>
  >([]);
  const [jobMessages, setJobMessages] = useState<
    Array<{ id: string; body: string; createdAt?: string; direction?: string }>
  >([]);
  const [jobBlockers, setJobBlockers] = useState<AssignmentBlocker[]>([]);
  const [jobTrackingLinks, setJobTrackingLinks] = useState<
    Array<{
      id: string;
      label?: string;
      expiresAt?: string;
      revokedAt?: string;
      locationPrecisionM?: number;
      visibilityHours?: number;
      urlPath?: string;
    }>
  >([]);
  const [exceptionRows, setExceptionRows] = useState<ExceptionRow[]>([]);
  const [exceptionsLoading, setExceptionsLoading] = useState(false);
  const [reliabilityLoading, setReliabilityLoading] = useState(false);
  const [reliabilityPlanRequired, setReliabilityPlanRequired] = useState(false);
  const [reliabilitySummary, setReliabilitySummary] = useState<ReliabilitySummary | null>(null);
  const [reliabilityRows, setReliabilityRows] = useState<ReliabilityVehicleRow[]>([]);
  const [reliabilityPresence, setReliabilityPresence] =
    useState<ReliabilityPresenceFilter>('all');
  const [reliabilitySelectedId, setReliabilitySelectedId] = useState<string | null>(null);
  const [reliabilityTimeline, setReliabilityTimeline] = useState<
    Array<{ id: string; at?: string; kind?: string; summary?: string; message?: string }>
  >([]);
  const [reliabilityTimelineLoading, setReliabilityTimelineLoading] = useState(false);
  const [reliabilityOpsContext, setReliabilityOpsContext] = useState<ReliabilityOpsContext | null>(
    null,
  );
  const [reliabilityOpsLoading, setReliabilityOpsLoading] = useState(false);
  const [reliabilityCreatingTicket, setReliabilityCreatingTicket] = useState(false);
  const [reliabilityCreatingFaultWo, setReliabilityCreatingFaultWo] = useState(false);
  const [reliabilityTotal, setReliabilityTotal] = useState(0);
  const [faultTriage, setFaultTriage] = useState<FaultTriageResult | null>(null);
  const [faultTriageLoading, setFaultTriageLoading] = useState(false);
  const [creatingFaultWoCode, setCreatingFaultWoCode] = useState<string | null>(null);
  const [driverSafetyTab, setDriverSafetyTab] = useState<DriverSafetyTab>('overview');
  const [driverSafetyLoading, setDriverSafetyLoading] = useState(false);
  const [driverSafetyPlanRequired, setDriverSafetyPlanRequired] = useState(false);
  const [driverSafetySummary, setDriverSafetySummary] = useState<FleetSafetySummaryData | null>(
    null,
  );
  const [driverSafetyCoaching, setDriverSafetyCoaching] = useState<CoachingQueueRow[]>([]);
  const [driverSafetyCoachingLoading, setDriverSafetyCoachingLoading] = useState(false);
  const [driverSafetyCoachingStatus, setDriverSafetyCoachingStatus] = useState('');
  const [driverSafetyCoachingSla, setDriverSafetyCoachingSla] = useState('');
  const [creatingCoachingFromAlert, setCreatingCoachingFromAlert] = useState(false);
  const [onboardingLoading, setOnboardingLoading] = useState(false);
  const [onboardingSteps, setOnboardingSteps] = useState<OnboardingStepRow[]>([]);
  const [onboardingReady, setOnboardingReady] = useState(false);
  const [onboardingCompleted, setOnboardingCompleted] = useState(0);
  const [onboardingTotal, setOnboardingTotal] = useState(0);
  const [onboardingSummary, setOnboardingSummary] = useState<OnboardingSummaryMetrics | null>(
    null,
  );
  const [installLoading, setInstallLoading] = useState(false);
  const [installPlanRequired, setInstallPlanRequired] = useState(false);
  const [installSessions, setInstallSessions] = useState<InstallSessionRow[]>([]);
  const [installSession, setInstallSession] = useState<InstallSessionRow | null>(null);
  const [reportsLoading, setReportsLoading] = useState(false);
  const [reportsPlanRequired, setReportsPlanRequired] = useState(false);
  const [reportSchedules, setReportSchedules] = useState<ReportScheduleRow[]>([]);
  const [reportRuns, setReportRuns] = useState<ReportRunRow[]>([]);
  const [reportPreviewHtml, setReportPreviewHtml] = useState<string | null>(null);
  const [reportPreviewSubject, setReportPreviewSubject] = useState<string | null>(null);
  const [reportsHubTab, setReportsHubTab] = useState<ReportsHubTab>('overview');
  const [hubCatalog, setHubCatalog] = useState<HubTemplateRow[]>([]);
  const [hubSummary, setHubSummary] = useState<HubSummaryData | null>(null);
  const [overviewHubSummary, setOverviewHubSummary] = useState<HubSummaryData | null>(null);
  const defaultHubMonth = currentCalendarMonthDateRange();
  const [hubPeriodFrom, setHubPeriodFrom] = useState(defaultHubMonth.fromDate);
  const [hubPeriodTo, setHubPeriodTo] = useState(defaultHubMonth.toDate);
  const [hubLoading, setHubLoading] = useState(false);
  const [hubPlanRequired, setHubPlanRequired] = useState(false);
  const [integrationsHubTab, setIntegrationsHubTab] = useState<IntegrationsHubTab>('overview');
  const [integrationHubSummary, setIntegrationHubSummary] = useState<IntegrationHubSummaryData | null>(null);
  const [integrationTemplates, setIntegrationTemplates] = useState<ApiKeyTemplateRow[]>([]);
  const [integrationGuide, setIntegrationGuide] = useState<PartnerGuideSectionRow[]>([]);
  const [integrationImportJobs, setIntegrationImportJobs] = useState<ImportJobRow[]>([]);
  const [integrationHubLoading, setIntegrationHubLoading] = useState(false);
  const [integrationPlanRequired, setIntegrationPlanRequired] = useState(false);
  const [integrationWebhookId, setIntegrationWebhookId] = useState<string | null>(null);
  const [integrationDeliveries, setIntegrationDeliveries] = useState<WebhookDeliveryRow[]>([]);
  const [integrationDeliveriesLoading, setIntegrationDeliveriesLoading] = useState(false);
  const [maintenanceMonthRollup, setMaintenanceMonthRollup] = useState<{
    month: string;
    totalMad: number;
    workOrderCount: number;
    currency: string;
  } | null>(null);
  const [fuelAnalytics, setFuelAnalytics] = useState<Record<string, unknown> | null>(null);
  const [fuelByVehicle, setFuelByVehicle] = useState<
    Array<{
      vehicleId: string;
      plate: string;
      liters: number;
      costMad: number;
      distanceKm: number;
      litersPer100Km: number;
      costPerKm: number;
    }>
  >([]);
  const [fuelProbeVehicleId, setFuelProbeVehicleId] = useState('');
  const [fuelProbeSeries, setFuelProbeSeries] = useState<{
    vehicleId: string;
    currentPct?: number | null;
    currentUpdatedAt?: string | null;
    capFuelProbe?: boolean;
    points: Array<{ t: string; avgPct: number }>;
    theftTip?: boolean;
  } | null>(null);
  const [inboxRows, setInboxRows] = useState<
    Array<{
      id: string;
      body: string;
      driverId?: string;
      driverName?: string;
      jobId?: string;
      direction?: string;
      createdAt?: string;
      readAt?: string;
    }>
  >([]);
  const [inboxLoading, setInboxLoading] = useState(false);
  const [fuelLogRows, setFuelLogRows] = useState<FuelLogRow[]>([]);
  const [fuelLogsLoading, setFuelLogsLoading] = useState(false);
  const [fuelLogQuery, setFuelLogQuery] = useState('');
  const [fuelMappings, setFuelMappings] = useState<Array<{ id: string; supplierName: string }>>(
    [],
  );
  const [fuelMappingId, setFuelMappingId] = useState('');
  const [fuelImportPreview, setFuelImportPreview] = useState<{
    stats?: { created?: number; skipped?: number; warnings?: number; rows?: number };
    errors?: Array<{ line?: number; message?: string }>;
    pendingFile?: File;
  } | null>(null);
  const [fuelImportBusy, setFuelImportBusy] = useState(false);
  const [fuelFraudExceptions, setFuelFraudExceptions] = useState<FuelFraudExceptionsResult | null>(
    null,
  );
  const [fuelFraudLoading, setFuelFraudLoading] = useState(false);
  const [resolvingFraudId, setResolvingFraudId] = useState<string | null>(null);
  const [currentOrg, setCurrentOrg] = useState<{
    id: string;
    name: string;
    plan?: string;
    currency?: string;
  } | null>(null);
  const [orgCount, setOrgCount] = useState(0);
  const [overviewCharts, setOverviewCharts] = useState<{
    loaded: boolean;
    statusSegments: StatusSegment[];
    trend: number[];
    trendAxis: [string, string, string];
    activeTrips: ActiveTrip[];
    activeJobs: Array<{
      id: string;
      reference: string;
      customerName: string;
      status: string;
      priority?: string;
      vehiclePlate?: string;
      driverName?: string;
      vehicleId?: string;
      driverId?: string;
      nextEta?: string;
    }>;
    recentAlerts: OverviewAlert[];
  }>({
    loaded: false,
    statusSegments: [],
    trend: [],
    trendAxis: ['14d ago', '7d ago', 'Today'],
    activeTrips: [],
    activeJobs: [],
    recentAlerts: [],
  });
  const [lateStopCount, setLateStopCount] = useState(0);
  const [verticalExceptions, setVerticalExceptions] = useState<VerticalExceptionCounts>(
    EMPTY_VERTICAL_EXCEPTIONS,
  );

  const geofenceItems = app.geofences;
  const siteItems = app.catalog.sites;
  const schoolRouteItems = app.catalog.schoolRoutes;

  useEffect(() => {
    if (!isListView(app.view)) return;
    setHiddenColumns(loadHiddenColumns(app.view));
    const cloud = (app.entitlements || []).includes('saved_views') && app.apiConnected;
    if (!cloud) {
      setSavedViews(loadSavedViews(app.view));
      return;
    }
    let cancelled = false;
    void (async () => {
      try {
        const res = await api.listSavedViews(app.view);
        if (cancelled) return;
        setSavedViews(
          (res.items || []).map((v) => ({
            id: v.id,
            name: v.name,
            query: v.query || '',
            filters: v.filters || {},
            hiddenColumns: v.hiddenColumns || [],
          })),
        );
      } catch {
        if (!cancelled) setSavedViews(loadSavedViews(app.view));
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [app.view, app.apiConnected, app.entitlements]);

  useEffect(() => {
    const id = app.alertDrawer?.id;
    if (!id || !app.alertDrawer) {
      setAlertNote('');
      return;
    }
    setAlertNote(app.alertDrawer.notes || '');
  }, [app.alertDrawer?.id, app.alertDrawer?.notes]);

  useEffect(() => {
    return () => {
      if (alertNoteTimer.current != null) {
        window.clearTimeout(alertNoteTimer.current);
      }
    };
  }, []);

  useEffect(() => {
    if (!navOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setNavOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [navOpen]);

  useEffect(() => {
    if (app.authStatus !== 'authenticated' || !app.apiConnected) return;

    const runFlush = () => {
      void flushDriverMutationQueue().then((res) => {
        if (res.synced > 0) {
          app.pushToast({
            tone: 'success',
            title: 'Offline queue synced',
            msg: `${res.synced} mutation(s) synced.`,
          });
        }
        if (res.failed > 0) {
          app.pushToast({
            tone: 'danger',
            title: 'Offline sync conflict',
            msg: 'Server state won for one or more queued mutations.',
          });
        }
      });
    };

    runFlush();
    const onOnline = () => runFlush();
    const onVis = () => {
      if (document.visibilityState === 'visible' && navigator.onLine) runFlush();
    };
    const onMsg = (event: MessageEvent) => {
      if (event.data?.type === 'ostoul-flush-driver-queue') runFlush();
    };
    window.addEventListener('online', onOnline);
    document.addEventListener('visibilitychange', onVis);
    navigator.serviceWorker?.addEventListener('message', onMsg);
    return () => {
      window.removeEventListener('online', onOnline);
      document.removeEventListener('visibilitychange', onVis);
      navigator.serviceWorker?.removeEventListener('message', onMsg);
    };
  }, [app.authStatus, app.apiConnected, app.pushToast]);

  useEffect(() => {
    if (app.authStatus !== 'authenticated' || !app.apiConnected) return;
    if (pushPromptShownRef.current) return;
    if (!webPushSupported()) return;
    if (typeof Notification === 'undefined' || Notification.permission !== 'default') {
      return;
    }
    try {
      if (sessionStorage.getItem('ostoul_push_prompt_dismissed') === '1') return;
    } catch {
      /* ignore */
    }
    let cancelled = false;
    void (async () => {
      try {
        const me = await api.me();
        if (cancelled) return;
        if (!me.providers?.webpush || !me.vapidPublicKey) return;
        if (me.notificationPrefs?.webpush) return;
        pushPromptShownRef.current = true;
        setPushPromptOpen(true);
      } catch {
        /* ignore */
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [app.authStatus, app.apiConnected]);

  useEffect(() => {
    if (app.apiConnected) {
      setCoreLoadedAt((prev) => prev ?? new Date().toISOString());
    } else {
      setCoreLoadedAt(null);
    }
  }, [app.apiConnected]);

  useEffect(() => {
    if (!app.apiConnected || app.authStatus !== 'authenticated') {
      setCurrentOrg(null);
      setOrgCount(0);
      return;
    }
    let cancelled = false;
    void (async () => {
      try {
        const res = await api.listOrgs();
        if (cancelled) return;
        setOrgCount(res.items?.length ?? 0);
        const tid = app.apiUser?.tenantId;
        const match =
          res.items?.find((o) => o.id === tid) || res.items?.[0] || null;
        setCurrentOrg(
          match
            ? {
                id: match.id,
                name: match.name,
                plan: match.plan,
                currency: match.currency,
              }
            : tid
              ? { id: tid, name: tid }
              : null,
        );
        if (match) {
          const migrate = pendingCurrencyMigration(match.currency);
          if (migrate && canAdmin(app.apiUser?.roles)) {
            try {
              const updated = await api.patchOrg({
                name: match.name,
                currency: migrate,
              });
              const next = updated.currency || migrate;
              commitOrgCurrency(
                isCurrencyCode(next) ? next : migrate,
              );
            } catch {
              resolveOrgCurrency(match.currency);
            }
          } else {
            resolveOrgCurrency(match.currency);
          }
        }
      } catch {
        if (!cancelled && app.apiUser?.tenantId) {
          setOrgCount(0);
          setCurrentOrg({
            id: app.apiUser.tenantId,
            name: app.apiUser.tenantId,
          });
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [app.apiConnected, app.authStatus, app.apiUser?.tenantId, app.apiUser?.roles]);

  const refreshDlq = async () => {
    if (!app.apiConnected) return;
    setDlqLoading(true);
    try {
      const res = await api.listDlq({
        status: dlqStatus === 'all' ? 'all' : dlqStatus,
        limit: 100,
      });
      setDlqEntries(
        (res.items || []).map((e) => ({
          id: String(e.id || ''),
          reason: String(e.reason || ''),
          attempts: Number(e.attempts || 0),
          status: String(e.status || ''),
          consumerName: String(e.consumerName || ''),
          createdAt: String(e.createdAt || ''),
          resolvedAt: e.resolvedAt != null ? String(e.resolvedAt) : undefined,
        })),
      );
    } catch (e) {
      app.pushToast({
        tone: 'danger',
        title: 'DLQ load failed',
        msg: e instanceof Error ? e.message : 'Request failed',
      });
    } finally {
      setDlqLoading(false);
    }
  };

  useEffect(() => {
    if (app.view !== 'dlq' || !app.apiConnected) return;
    void refreshDlq();
    // eslint-disable-next-line react-hooks/exhaustive-deps -- refresh when view/status changes
  }, [app.view, app.apiConnected, dlqStatus]);

  const mapJobRow = (j: Record<string, unknown>): JobRow => {
    const stops = Array.isArray(j.stops) ? j.stops : [];
    const next = stops.find(
      (s) =>
        s &&
        typeof s === 'object' &&
        ['pending', 'en_route', 'arrived'].includes(String((s as { status?: string }).status)),
    ) as { etaAt?: string } | undefined;
    return {
      id: String(j.id || ''),
      reference: String(j.reference || j.id || ''),
      customerName: String(j.customerName || ''),
      priority: String(j.priority || ''),
      status: String(j.status || ''),
      vehiclePlate: j.vehiclePlate ? String(j.vehiclePlate) : undefined,
      driverName: j.driverName ? String(j.driverName) : undefined,
      vehicleId: j.vehicleId ? String(j.vehicleId) : undefined,
      driverId: j.driverId ? String(j.driverId) : undefined,
      stopCount: stops.length,
      nextEta: next?.etaAt ? new Date(String(next.etaAt)).toLocaleString() : undefined,
    };
  };

  const refreshJobs = async () => {
    if (!app.apiConnected) return;
    if (!(app.entitlements || []).includes('dispatch')) {
      setJobsPlanRequired(true);
      setJobRows([]);
      return;
    }
    setJobsPlanRequired(false);
    setJobsLoading(true);
    try {
      const driverOnly = isDriverRole(app.apiUser?.roles);
      const res = driverOnly
        ? await api.listMyJobs()
        : await listJobsForFilter(jobStatusFilter);
      const items = (res.items || []).filter((j) =>
        driverOnly
          ? jobMatchesStatusFilter(String(j.status || ''), jobStatusFilter)
          : true,
      );
      setJobRows(items.map((j) => mapJobRow(j)));
    } catch (e) {
      if (e instanceof ApiError && e.status === 403) {
        setJobsPlanRequired(true);
        setJobRows([]);
      } else {
        app.pushToast({
          tone: 'danger',
          title: 'Jobs load failed',
          msg: e instanceof Error ? e.message : 'Request failed',
        });
      }
    } finally {
      setJobsLoading(false);
    }
  };

  const loadJobDetail = async (id: string) => {
    if (!app.apiConnected) return;
    setJobDetailLoading(true);
    try {
      const [j, tl, links] = await Promise.all([
        api.getJob(id),
        api.jobTimeline(id).catch(() => ({ items: [] as Record<string, unknown>[] })),
        api.listTrackingLinks(id).catch(() => ({ items: [] as Record<string, unknown>[] })),
      ]);
      setJobDetail(j);
      setJobTimeline(
        (tl.items || []).map((e) => ({
          id: String(e.id || ''),
          type: String(e.type || ''),
          at: String(e.at || ''),
          actorId: e.actorId ? String(e.actorId) : undefined,
        })),
      );
      setJobTrackingLinks(
        (links.items || []).map((l) => {
          const id = String(l.id || '');
          return {
            id,
            label: l.label ? String(l.label) : undefined,
            expiresAt: l.expiresAt ? String(l.expiresAt) : undefined,
            revokedAt: l.revokedAt ? String(l.revokedAt) : undefined,
            locationPrecisionM:
              typeof l.locationPrecisionM === 'number' ? l.locationPrecisionM : undefined,
            visibilityHours: typeof l.visibilityHours === 'number' ? l.visibilityHours : undefined,
            urlPath: trackingUrlPath(id) || (l.urlPath ? String(l.urlPath) : undefined),
          };
        }),
      );
      const driverId = String(j.driverId || '');
      const vehicleId = String(j.vehicleId || '');
      if (vehicleId) {
        const preview = await api
          .canAssign(vehicleId, driverId, id)
          .catch(() => ({ blockers: [] as Record<string, unknown>[] }));
        setJobBlockers(mapAssignmentBlockers(preview.blockers));
      } else {
        setJobBlockers([]);
      }
      if (driverId) {
        const msgs = await api.listDriverMessages(driverId).catch(() => ({ items: [] }));
        setJobMessages(
          (msgs.items || [])
            .filter((m) => !m.jobId || String(m.jobId) === id)
            .map((m) => ({
              id: String(m.id || ''),
              body: String(m.body || ''),
              createdAt: m.createdAt ? String(m.createdAt) : undefined,
              direction: m.direction ? String(m.direction) : undefined,
            })),
        );
      } else {
        setJobMessages([]);
      }
    } catch (e) {
      setJobDetail(null);
      setJobTrackingLinks([]);
      app.pushToast({
        tone: 'danger',
        title: 'Job load failed',
        msg: e instanceof Error ? e.message : 'Request failed',
      });
    } finally {
      setJobDetailLoading(false);
    }
  };

  const refreshExceptions = async () => {
    if (!app.apiConnected) return;
    setExceptionsLoading(true);
    try {
      const res = await api.listExceptions();
      setExceptionRows(
        (res.items || []).map((e) => ({
          id: String(e.id || ''),
          kind: String(e.kind || ''),
          severity: String(e.severity || ''),
          title: String(e.title || ''),
          detail: String(e.detail || ''),
          jobId: e.jobId ? String(e.jobId) : undefined,
          vehicleId: e.vehicleId ? String(e.vehicleId) : undefined,
          alertId: e.alertId ? String(e.alertId) : undefined,
          occurredAt: e.occurredAt ? String(e.occurredAt) : undefined,
        })),
      );
    } catch (e) {
      app.pushToast({
        tone: 'danger',
        title: 'Exceptions load failed',
        msg: e instanceof Error ? e.message : 'Request failed',
      });
    } finally {
      setExceptionsLoading(false);
    }
  };

  const refreshReliability = async () => {
    if (!app.apiConnected) return;
    const hasEntitlement = (app.entitlements || []).includes('reliability');
    if (!hasEntitlement) {
      setReliabilityPlanRequired(true);
      setReliabilitySummary(null);
      setReliabilityRows([]);
      setReliabilityTotal(0);
      return;
    }
    setReliabilityPlanRequired(false);
    setReliabilityLoading(true);
    try {
      const [summary, list] = await Promise.all([
        api.reliabilitySummary(),
        api.reliabilityVehicles({
          presence: reliabilityPresence === 'all' ? undefined : reliabilityPresence,
          page: app.listPage,
          pageSize: app.listPageSize,
        }),
      ]);
      setReliabilitySummary({
        totalVehicles: Number(summary.totalVehicles ?? 0),
        online: Number(summary.online ?? 0),
        stale: Number(summary.stale ?? 0),
        offline: Number(summary.offline ?? 0),
        withDevice: Number(summary.withDevice ?? 0),
        withoutDevice: Number(summary.withoutDevice ?? 0),
        staleOrOffline: Number(summary.staleOrOffline ?? 0),
        openSupportTickets:
          typeof summary.openSupportTickets === 'number'
            ? summary.openSupportTickets
            : undefined,
      });
      const items = list.items || [];
      setReliabilityTotal(Number(list.total ?? items.length));
      setReliabilityRows(
        items.map((r) => ({
          vehicleId: String(r.vehicleId || ''),
          plate: String(r.plate || ''),
          presence: String(r.presence || 'offline'),
          motion: String(r.motion || ''),
          status: String(r.status || 'offline'),
          deviceId: r.deviceId ? String(r.deviceId) : undefined,
          deviceState: r.deviceState ? String(r.deviceState) : undefined,
          firmware: r.firmware ? String(r.firmware) : undefined,
          lastMessageAt: r.lastMessageAt ? String(r.lastMessageAt) : undefined,
          lastPositionAt: r.lastPositionAt ? String(r.lastPositionAt) : undefined,
          lastOnlineAt: r.lastOnlineAt ? String(r.lastOnlineAt) : undefined,
          ignition: typeof r.ignition === 'boolean' ? r.ignition : null,
          extPower: typeof r.extPower === 'boolean' ? r.extPower : null,
          batteryPct: typeof r.batteryPct === 'number' ? r.batteryPct : null,
          gsmSignal: typeof r.gsmSignal === 'number' ? r.gsmSignal : null,
          satellites: typeof r.satellites === 'number' ? r.satellites : null,
          gpsAccuracyM: typeof r.gpsAccuracyM === 'number' ? r.gpsAccuracyM : null,
          diagUpdatedAt: r.diagUpdatedAt ? String(r.diagUpdatedAt) : undefined,
          activeFaultCodes: Array.isArray(r.activeFaultCodes)
            ? r.activeFaultCodes.map((c) => String(c))
            : [],
          recommendations: Array.isArray(r.recommendations)
            ? r.recommendations.map((c) => String(c))
            : [],
        })),
      );
    } catch (e) {
      if (e instanceof ApiError && e.status === 403) {
        setReliabilityPlanRequired(true);
        setReliabilitySummary(null);
        setReliabilityRows([]);
        setReliabilityTotal(0);
      } else {
        app.pushToast({
          tone: 'danger',
          title: 'Reliability load failed',
          msg: e instanceof Error ? e.message : 'Request failed',
        });
      }
    } finally {
      setReliabilityLoading(false);
    }
  };

  const refreshDriverSafety = async () => {
    if (!app.apiConnected) return;
    const hasEntitlement = (app.entitlements || []).includes('driver_safety');
    if (!hasEntitlement) {
      setDriverSafetyPlanRequired(true);
      setDriverSafetySummary(null);
      setDriverSafetyCoaching([]);
      return;
    }
    setDriverSafetyPlanRequired(false);
    setDriverSafetyLoading(true);
    try {
      const summary = await api.getSafetyFleetSummary();
      setDriverSafetySummary({
        date: String(summary.date || ''),
        driversScored: Number(summary.driversScored || 0),
        driversActive: Number(summary.driversActive || 0),
        averageScore: summary.averageScore == null ? null : Number(summary.averageScore),
        medianScore: summary.medianScore == null ? null : Number(summary.medianScore),
        belowThreshold: Number(summary.belowThreshold || 0),
        bands: {
          excellent: Number(summary.bands?.excellent || 0),
          good: Number(summary.bands?.good || 0),
          fair: Number(summary.bands?.fair || 0),
          poor: Number(summary.bands?.poor || 0),
        },
        components: {
          overspeed: Number(summary.components?.overspeed || 0),
          harshBraking: Number(summary.components?.harshBraking || 0),
          idleTimeout: Number(summary.components?.idleTimeout || 0),
          deduction: Number(summary.components?.deduction || 0),
        },
        coaching: {
          open: Number(summary.coaching?.open || 0),
          acknowledged: Number(summary.coaching?.acknowledged || 0),
          done: Number(summary.coaching?.done || 0),
          dismissed: Number(summary.coaching?.dismissed || 0),
          slaBreached: Number(summary.coaching?.slaBreached || 0),
          slaDueSoon: Number(summary.coaching?.slaDueSoon || 0),
          acknowledgeSlaHours: Number(summary.coaching?.acknowledgeSlaHours || 24),
          completeSlaHours: Number(summary.coaching?.completeSlaHours || 168),
        },
        lowestScores: (summary.lowestScores || []).map((r) => ({
          driverId: String(r.driverId || ''),
          name: r.name ? String(r.name) : undefined,
          score: Number(r.score || 0),
          date: String(r.date || ''),
        })),
        explanation: {
          formula: String(summary.explanation?.formula || ''),
          coachingThreshold: Number(summary.explanation?.coachingThreshold || 70),
          narrative: String(summary.explanation?.narrative || ''),
          totalDeduction: Number(summary.explanation?.totalDeduction || 0),
          score: summary.explanation?.score ?? null,
          lines: (summary.explanation?.lines || []).map((l) => ({
            type: String(l.type || ''),
            count: Number(l.count || 0),
            cap: Number(l.cap || 0),
            weight: Number(l.weight || 0),
            points: Number(l.points || 0),
          })),
        },
        updatedAt: summary.updatedAt ? String(summary.updatedAt) : undefined,
      });
    } catch (e) {
      const msg = e instanceof Error ? e.message : '';
      if (/403|plan_required|forbidden/i.test(msg)) {
        setDriverSafetyPlanRequired(true);
        setDriverSafetySummary(null);
      } else {
        app.pushToast({
          tone: 'danger',
          title: t('driverSafety.loadFailed', { defaultValue: 'Safety load failed' }),
          msg: msg || 'Request failed',
        });
      }
    } finally {
      setDriverSafetyLoading(false);
    }
  };

  const refreshDriverSafetyCoaching = async () => {
    if (!app.apiConnected) return;
    if (!(app.entitlements || []).includes('driver_safety')) return;
    setDriverSafetyCoachingLoading(true);
    try {
      const list = await api.listCoaching({
        status: driverSafetyCoachingStatus || undefined,
        sla: driverSafetyCoachingSla || undefined,
        pageSize: 100,
      });
      const drivers = app.catalog.drivers || [];
      let items = (list.items || []).map((c) => {
        const drv = drivers.find((d) => d.id === c.driverId);
        return {
          id: String(c.id || ''),
          driverId: String(c.driverId || ''),
          driverName: drv?.name,
          alertId: c.alertId ? String(c.alertId) : undefined,
          status: String(c.status || 'open'),
          scoreDate: c.scoreDate ? String(c.scoreDate) : undefined,
          notes: String(c.notes || ''),
          createdAt: String(c.createdAt || ''),
          updatedAt: String(c.updatedAt || ''),
          sla: {
            acknowledgeDueAt: c.sla?.acknowledgeDueAt
              ? String(c.sla.acknowledgeDueAt)
              : undefined,
            completeDueAt: c.sla?.completeDueAt ? String(c.sla.completeDueAt) : undefined,
            state: String(c.sla?.state || 'none'),
            phase: String(c.sla?.phase || 'closed'),
          },
        };
      });
      if (!driverSafetyCoachingStatus) {
        items = items.filter((c) => c.status === 'open' || c.status === 'acknowledged');
      }
      setDriverSafetyCoaching(items);
    } catch (e) {
      app.pushToast({
        tone: 'danger',
        title: t('driverSafety.coachingLoadFailed', { defaultValue: 'Coaching load failed' }),
        msg: e instanceof Error ? e.message : 'Request failed',
      });
    } finally {
      setDriverSafetyCoachingLoading(false);
    }
  };

  const loadReliabilityVehicleDetail = (vehicleId: string) => {
    setReliabilitySelectedId(vehicleId);
    setReliabilityTimelineLoading(true);
    setReliabilityOpsLoading(true);
    void Promise.all([
      api.reliabilityVehicleTimeline(vehicleId),
      api.reliabilityVehicleOpsContext(vehicleId),
    ])
      .then(([timelineRes, opsRes]) => {
        setReliabilityTimeline(
          (timelineRes.events || []).map((e, i) => ({
            id: String(e.id || `${vehicleId}-${i}`),
            at: e.at ? String(e.at) : undefined,
            kind: e.kind ? String(e.kind) : undefined,
            summary: e.summary ? String(e.summary) : undefined,
            message: e.summary
              ? String(e.summary)
              : e.message
                ? String(e.message)
                : undefined,
          })),
        );
        setReliabilityOpsContext({
          openTickets: (opsRes.openTickets || []).map((tk) => ({
            id: String(tk.id || ''),
            subject: String(tk.subject || ''),
            severity: String(tk.severity || ''),
            status: String(tk.status || ''),
            slaDueAt: tk.slaDueAt ? String(tk.slaDueAt) : undefined,
            createdAt: tk.createdAt ? String(tk.createdAt) : undefined,
          })),
          activeInstallSessions: (opsRes.activeInstallSessions || []).map((sess) => ({
            id: String(sess.id || ''),
            status: String(sess.status || ''),
            deviceId: String(sess.deviceId || ''),
            createdAt: sess.createdAt ? String(sess.createdAt) : undefined,
          })),
          actions: (opsRes.actions || []).map((a) => ({
            code: String(a.code || ''),
            target: a.target ? String(a.target) : undefined,
          })),
          warranty: opsRes.warranty
            ? {
                id: String((opsRes.warranty as Record<string, unknown>).id || ''),
                status: String((opsRes.warranty as Record<string, unknown>).status || ''),
                provider: (opsRes.warranty as Record<string, unknown>).provider
                  ? String((opsRes.warranty as Record<string, unknown>).provider)
                  : undefined,
                endsAt: (opsRes.warranty as Record<string, unknown>).endsAt
                  ? String((opsRes.warranty as Record<string, unknown>).endsAt)
                  : undefined,
              }
            : null,
          openRmaCases: (opsRes.openRmaCases || []).map((c) => ({
            id: String((c as Record<string, unknown>).id || ''),
            status: String((c as Record<string, unknown>).status || ''),
            reason: (c as Record<string, unknown>).reason
              ? String((c as Record<string, unknown>).reason)
              : undefined,
            createdAt: (c as Record<string, unknown>).createdAt
              ? String((c as Record<string, unknown>).createdAt)
              : undefined,
          })),
        });
      })
      .catch(() => {
        setReliabilityTimeline([]);
        setReliabilityOpsContext(null);
      })
      .finally(() => {
        setReliabilityTimelineLoading(false);
        setReliabilityOpsLoading(false);
      });
  };

  const openReliabilityVehicle = (vehicleId: string) => {
    sessionStorage.setItem(RELIABILITY_VEHICLE_KEY, vehicleId);
    app.navigate('reliability');
  };

  useEffect(() => {
    if (!app.apiConnected) return;
    const driverMap = app.view === 'map' && isDriverRole(app.apiUser?.roles);
    if (app.view !== 'jobs' && !driverMap) return;
    void refreshJobs();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [app.view, app.apiConnected, jobStatusFilter, app.apiUser?.roles]);

  useEffect(() => {
    if (!app.apiConnected) return;
    if (app.view === 'job') {
      const fromDetail = app.detail?.id ? String(app.detail.id) : '';
      const id = selectedJobId || fromDetail;
      if (!id) return;
      if (id !== selectedJobId) setSelectedJobId(id);
      void loadJobDetail(id);
      return;
    }
    if (app.view === 'map' && selectedJobId) {
      void loadJobDetail(selectedJobId);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [app.view, selectedJobId, app.detail?.id, app.apiConnected]);

  useEffect(() => {
    if (!app.apiConnected || !selectedJobId) {
      setJobRouteGeometry(null);
      setJobRouteIntel(null);
      return;
    }
    if (app.view !== 'map' && app.view !== 'job') return;
    let cancelled = false;
    void api
      .getJobRoute(selectedJobId)
      .then((res) => {
        if (cancelled) return;
        const geom = Array.isArray(res.geometry)
          ? res.geometry.filter(
              (c): c is [number, number] =>
                Array.isArray(c) &&
                c.length >= 2 &&
                Number.isFinite(c[0]) &&
                Number.isFinite(c[1]),
            )
          : [];
        setJobRouteGeometry(geom.length >= 2 ? geom : null);
        setJobRouteIntel({
          distanceM: res.distanceM,
          durationS: res.durationS,
          etaSource: res.etaSource,
          freeFlow: res.freeFlow,
          options: res.options,
          restrictions: res.restrictions,
          depots: res.depots,
          profitability: res.profitability,
        });
      })
      .catch(() => {
        if (!cancelled) {
          setJobRouteGeometry(null);
          setJobRouteIntel(null);
        }
      });
    return () => {
      cancelled = true;
    };
  }, [app.view, selectedJobId, app.apiConnected, jobDetail?.updatedAt]);

  useEffect(() => {
    if (app.view !== 'jobEditor') {
      setJobEditorInitial(null);
      setJobEditorError(null);
      setJobEditorLoading(false);
      return;
    }
    const editId = app.detail?.id ? String(app.detail.id) : '';
    if (!editId) {
      setJobEditorInitial(null);
      setJobEditorLoading(false);
      setJobEditorError(null);
      return;
    }
    if (!app.apiConnected) return;
    let cancelled = false;
    setJobEditorLoading(true);
    setJobEditorError(null);
    void api
      .getJob(editId)
      .then((job) => {
        if (cancelled) return;
        const rawStops = Array.isArray(job.stops)
          ? (job.stops as Array<Record<string, unknown>>)
          : [];
        const stops: JobEditorStop[] = rawStops
          .slice()
          .sort((a, b) => Number(a.seq || 0) - Number(b.seq || 0))
          .map((s) => {
            const lat = Number(s.lat);
            const lng = Number(s.lng);
            const kindRaw = String(s.kind || 'waypoint');
            const kind: JobEditorStop['kind'] =
              kindRaw === 'pickup' || kindRaw === 'delivery' || kindRaw === 'waypoint'
                ? kindRaw
                : 'waypoint';
            return {
              key: String(s.id || `stop-${s.seq}`),
              id: s.id ? String(s.id) : undefined,
              kind,
              address: String(s.address || ''),
              lat: Number.isFinite(lat) ? lat : undefined,
              lng: Number.isFinite(lng) ? lng : undefined,
              status: String(s.status || 'pending'),
            };
          });
        setJobEditorInitial({
          reference: String(job.reference || ''),
          customerName: String(job.customerName || ''),
          priority: String(job.priority || 'Medium'),
          notes: String(job.notes || ''),
          vehicleId: job.vehicleId ? String(job.vehicleId) : '',
          driverId: job.driverId ? String(job.driverId) : '',
          stops,
        });
      })
      .catch((e) => {
        if (cancelled) return;
        setJobEditorError(e instanceof Error ? e.message : 'Failed to load job');
        setJobEditorInitial(null);
      })
      .finally(() => {
        if (!cancelled) setJobEditorLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [app.view, app.detail?.id, app.apiConnected]);

  useEffect(() => {
    if (app.view !== 'jobTemplateEditor') {
      setTemplateEditorInitial(null);
      setTemplateEditorError(null);
      setTemplateEditorLoading(false);
      return;
    }
    const editId = app.detail?.id ? String(app.detail.id) : '';
    if (!editId) {
      setTemplateEditorInitial(null);
      setTemplateEditorLoading(false);
      setTemplateEditorError(null);
      return;
    }
    if (!app.apiConnected) return;
    let cancelled = false;
    setTemplateEditorLoading(true);
    setTemplateEditorError(null);
    void api
      .listJobTemplates()
      .then((res) => {
        if (cancelled) return;
        const raw = (res.items || []).find((t) => String(t.id) === editId);
        if (!raw) {
          setTemplateEditorError(t('jobTemplates.editor.notFound'));
          setTemplateEditorInitial(null);
          return;
        }
        const stopsRaw = Array.isArray(raw.stops) ? raw.stops : [];
        const stops = stopsRaw.map((s, idx) => {
          const row = (s || {}) as Record<string, unknown>;
          const lat = Number(row.lat);
          const lng = Number(row.lng);
          const kindRaw = String(row.kind || 'waypoint');
          const kind: 'pickup' | 'delivery' | 'waypoint' =
            kindRaw === 'pickup' || kindRaw === 'delivery' || kindRaw === 'waypoint'
              ? kindRaw
              : 'waypoint';
          return {
            key: `tpl-stop-${idx}`,
            kind,
            address: String(row.address || ''),
            lat: Number.isFinite(lat) ? lat : undefined,
            lng: Number.isFinite(lng) ? lng : undefined,
            status: 'pending' as const,
          };
        });
        setTemplateEditorInitial({
          name: String(raw.name || ''),
          customerName: raw.customerName ? String(raw.customerName) : '',
          priority: String(raw.priority || 'Medium'),
          notes: raw.notes ? String(raw.notes) : '',
          branchId: raw.branchId ? String(raw.branchId) : '',
          requiredPayloadKg:
            typeof raw.requiredPayloadKg === 'number' ? raw.requiredPayloadKg : undefined,
          requiredLicenseClass: raw.requiredLicenseClass
            ? String(raw.requiredLicenseClass)
            : '',
          active: raw.active !== false,
          stops,
        });
      })
      .catch((e) => {
        if (cancelled) return;
        setTemplateEditorError(
          e instanceof Error ? e.message : t('jobTemplates.editor.loadFailed'),
        );
        setTemplateEditorInitial(null);
      })
      .finally(() => {
        if (!cancelled) setTemplateEditorLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [app.view, app.detail?.id, app.apiConnected, t]);

  useEffect(() => {
    if (app.view !== 'dispatchSettings') {
      setDispatchSettingsError(null);
      return;
    }
    if (!app.apiConnected) return;
    let cancelled = false;
    setDispatchSettingsLoading(true);
    setDispatchSettingsError(null);
    void api
      .getDispatchSettings()
      .then((res) => {
        if (cancelled) return;
        setDispatchSettings({
          detourAlertEnabled: Boolean(res.detourAlertEnabled),
          detourCorridorRadiusM: Number(res.detourCorridorRadiusM) || 300,
          detourMinMinutes: Number(res.detourMinMinutes) || 5,
          routeCostPerKm: Number(res.routeCostPerKm) || 0,
        });
      })
      .catch((e) => {
        if (cancelled) return;
        setDispatchSettingsError(
          e instanceof Error ? e.message : t('dispatchSettings.loadFailed'),
        );
        setDispatchSettings(null);
      })
      .finally(() => {
        if (!cancelled) setDispatchSettingsLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [app.view, app.apiConnected, t]);

  useEffect(() => {
    if (app.view !== 'map' || !app.apiConnected) return;
    if (!isDriverRole(app.apiUser?.roles)) return;
    if (selectedJobId) return;
    const current = jobRows.find((j) => isActiveJobStatus(String(j.status)));
    if (current?.id) setSelectedJobId(current.id);
  }, [app.view, app.apiConnected, jobRows, selectedJobId, app.apiUser?.roles]);

  useEffect(() => {
    if (app.view !== 'map' || !isDriverRole(app.apiUser?.roles)) return;
    if (driverMapListInit.current) return;
    driverMapListInit.current = true;
    if (
      typeof window !== 'undefined' &&
      window.matchMedia('(max-width: 900px)').matches &&
      app.listOpen
    ) {
      app.toggleListOpen();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [app.view, app.apiUser?.roles]);

  useEffect(() => {
    if (app.view !== 'map' || !app.apiConnected || !app.selected) {
      setDepotEtaLabel(null);
      return;
    }
    if (!(app.entitlements || []).includes('branches')) {
      setDepotEtaLabel(null);
      return;
    }
    const vehicleId = app.selected;
    const veh = app.vehicles.find((v) => v.id === vehicleId);
    if (!veh?.branchId || veh.lat == null || veh.lng == null) {
      setDepotEtaLabel(null);
      return;
    }
    let cancelled = false;
    const load = () => {
      void api
        .getVehicleReturnToDepot(vehicleId)
        .then((res) => {
          if (cancelled) return;
          const mins = Math.max(1, Math.round((res.durationS || 0) / 60));
          setDepotEtaLabel(
            t('map.depotEtaFreeFlow', {
              minutes: mins,
              branch: res.branchName || 'depot',
            }),
          );
        })
        .catch(() => {
          if (!cancelled) setDepotEtaLabel(null);
        });
    };
    load();
    const timer = window.setInterval(load, 60_000);
    return () => {
      cancelled = true;
      window.clearInterval(timer);
    };
  }, [
    app.view,
    app.apiConnected,
    app.selected,
    app.entitlements,
    // Re-run when selected vehicle gains branch / first fix (not every SSE tick).
    app.vehicles.find((v) => v.id === app.selected)?.branchId,
    app.vehicles.find((v) => v.id === app.selected)?.lat == null,
    t,
  ]);

  useEffect(() => {
    if (app.view !== 'reliability' || !app.apiConnected) return;
    const pending = sessionStorage.getItem(RELIABILITY_VEHICLE_KEY);
    if (!pending) return;
    sessionStorage.removeItem(RELIABILITY_VEHICLE_KEY);
    loadReliabilityVehicleDetail(pending);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [app.view, app.apiConnected]);

  useEffect(() => {
    if (app.view !== 'exceptions' || !app.apiConnected) return;
    void refreshExceptions();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [app.view, app.apiConnected]);

  useEffect(() => {
    if (app.view !== 'reliability' || !app.apiConnected) return;
    void refreshReliability();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    app.view,
    app.apiConnected,
    reliabilityPresence,
    app.entitlements,
    app.listPage,
    app.listPageSize,
  ]);

  const refreshFaultTriage = async () => {
    if (!(app.entitlements || []).includes('maintenance_depth')) {
      setFaultTriage(null);
      return;
    }
    setFaultTriageLoading(true);
    try {
      const res = await api.listFaultTriage();
      const items: FaultTriageItem[] = (res.items || []).map((raw) => {
        const action = (raw.recommendedAction || {}) as Record<string, unknown>;
        return {
          vehicleId: String(raw.vehicleId || ''),
          vehicle: String(raw.vehicle || ''),
          deviceId: raw.deviceId ? String(raw.deviceId) : undefined,
          code: String(raw.code || ''),
          risk: String(raw.risk || 'medium'),
          category: String(raw.category || 'other'),
          recommendedAction: {
            summary: String(action.summary || ''),
            woType: String(action.woType || ''),
            woPriority: String(action.woPriority || 'Medium'),
            blocksDispatch: Boolean(action.blocksDispatch),
          },
          firstSeenAt: raw.firstSeenAt ? String(raw.firstSeenAt) : undefined,
          lastSeenAt: raw.lastSeenAt ? String(raw.lastSeenAt) : undefined,
          eventId: raw.eventId ? String(raw.eventId) : undefined,
          openWorkOrderId: raw.openWorkOrderId ? String(raw.openWorkOrderId) : undefined,
          openWorkOrderStatus: raw.openWorkOrderStatus
            ? String(raw.openWorkOrderStatus)
            : undefined,
        };
      });
      setFaultTriage({
        summary: {
          total: Number(res.summary?.total ?? items.length),
          unlinked: Number(res.summary?.unlinked ?? 0),
          byRisk: (res.summary?.byRisk || {}) as Record<string, number>,
        },
        items,
      });
    } catch (e) {
      if (e instanceof ApiError && e.status === 403) {
        setFaultTriage(null);
      } else {
        app.pushToast({
          tone: 'danger',
          title: t('maintenance.faults.loadFailed'),
          msg: e instanceof Error ? e.message : 'Request failed',
        });
      }
    } finally {
      setFaultTriageLoading(false);
    }
  };

  useEffect(() => {
    if (app.view !== 'maintenance' || !app.apiConnected) return;
    void refreshFaultTriage();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [app.view, app.apiConnected, app.entitlements]);

  useEffect(() => {
    if (app.view !== 'driverSafety' || !app.apiConnected) return;
    void refreshDriverSafety();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [app.view, app.apiConnected, app.entitlements]);

  useEffect(() => {
    if (app.view !== 'driverSafety' || !app.apiConnected) return;
    void refreshDriverSafetyCoaching();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    app.view,
    app.apiConnected,
    app.entitlements,
    driverSafetyTab,
    driverSafetyCoachingStatus,
    driverSafetyCoachingSla,
    app.catalog.drivers,
  ]);

  useEffect(() => {
    if (app.view !== 'onboarding' && app.view !== 'overview') return;
    if (!app.apiConnected) return;
    void refreshOnboarding();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [app.view, app.apiConnected]);

  useEffect(() => {
    if (app.view !== 'install' || !app.apiConnected) return;
    void refreshInstallations();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [app.view, app.apiConnected, app.entitlements, app.detail?.id]);

  useEffect(() => {
    if (app.view !== 'install' || !installSession || installSession.status !== 'in_progress') {
      return;
    }
    const timer = window.setInterval(() => {
      void api
        .refreshInstallationSignals(installSession.id)
        .then((sess) => setInstallSession(mapInstallSession(sess)))
        .catch(() => {});
    }, 8000);
    return () => window.clearInterval(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [app.view, installSession?.id, installSession?.status]);

  useEffect(() => {
    if (app.view !== 'reports' || !app.apiConnected) return;
    void refreshReports();
    void refreshReportsHub();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [app.view, app.apiConnected, app.entitlements]);

  useEffect(() => {
    if (app.view !== 'integrations' || !app.apiConnected) return;
    void refreshIntegrationsHub();
    void app.refreshCatalog(['apiKeys', 'webhooks']);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [app.view, app.apiConnected, app.entitlements]);

  useEffect(() => {
    if (!integrationWebhookId || !app.apiConnected) {
      setIntegrationDeliveries([]);
      return;
    }
    setIntegrationDeliveriesLoading(true);
    void api
      .listWebhookDeliveries(integrationWebhookId)
      .then((res) => {
        setIntegrationDeliveries(
          (res.items || []).map((d) => ({
            id: String(d.id || ''),
            event: String(d.event || ''),
            status: String(d.status || ''),
            httpStatus: typeof d.httpStatus === 'number' ? d.httpStatus : null,
            attempts: typeof d.attempts === 'number' ? d.attempts : undefined,
            lastError: d.lastError ? String(d.lastError) : undefined,
            attemptedAt: String(d.attemptedAt || ''),
          })),
        );
      })
      .catch(() => setIntegrationDeliveries([]))
      .finally(() => setIntegrationDeliveriesLoading(false));
  }, [integrationWebhookId, app.apiConnected]);

  useEffect(() => {
    if (!app.apiConnected) return;
    if (!(app.entitlements || []).includes('analytics')) return;
    if (!['overview', 'fuelLogs', 'maintenance'].includes(app.view)) return;
    void refreshOverviewHub();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [app.view, app.apiConnected, app.entitlements]);

  useEffect(() => {
    if (app.view !== 'maintenance' || !app.apiConnected) return;
    const ents = app.entitlements || [];
    if (!ents.includes('analytics') && !ents.includes('maintenance_depth')) {
      setMaintenanceMonthRollup(null);
      return;
    }
    const now = new Date();
    const monthStart = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1));
    const monthEnd = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 1, 1));
    void api
      .maintenanceCostRollup(monthStart.toISOString(), monthEnd.toISOString())
      .then((res) => {
        const monthKey = monthStart.toISOString().slice(0, 7);
        const row =
          (res.items || []).find((it) => String(it.month).startsWith(monthKey)) ||
          (res.items || [])[0];
        if (!row) {
          setMaintenanceMonthRollup(null);
          return;
        }
        setMaintenanceMonthRollup({
          month: String(row.month || monthKey),
          totalMad: Number(row.totalMad || 0),
          workOrderCount: Number(row.workOrderCount || 0),
          currency: String(res.currency || 'MAD'),
        });
      })
      .catch(() => setMaintenanceMonthRollup(null));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [app.view, app.apiConnected, app.entitlements]);

  useEffect(() => {
    if (app.view !== 'fuelLogs' || !app.apiConnected) return;
    if (!(app.entitlements || []).includes('fuel_analytics')) {
      setFuelAnalytics(null);
      setFuelByVehicle([]);
      setFuelMappings([]);
      setFuelImportPreview(null);
      setFuelProbeSeries(null);
      setFuelProbeVehicleId('');
      setFuelFraudExceptions(null);
      return;
    }
    setFuelFraudLoading(true);
    void Promise.all([
      (() => {
        const month = currentCalendarMonthDateRange();
        const { from, to } = dateRangeToHubQuery(month.fromDate, month.toDate);
        return api.fuelAnalyticsSummary(from, to);
      })(),
      (() => {
        const month = currentCalendarMonthDateRange();
        const { from, to } = dateRangeToHubQuery(month.fromDate, month.toDate);
        return api.fuelAnalyticsByVehicle(from, to);
      })(),
      api.listFuelSupplierMappings().catch(() => ({ items: [] as Record<string, unknown>[] })),
      api.listFuelFraudExceptions({ limit: 50 }).catch(() => null),
    ])
      .then(([s, by, maps, fraud]) => {
        setFuelAnalytics(s);
        const rows = (by.items || []).map((r) => ({
          vehicleId: String(r.vehicleId || ''),
          plate: String(r.plate || ''),
          liters: Number(r.liters || 0),
          costMad: Number(r.costMad || 0),
          distanceKm: Number(r.distanceKm || 0),
          litersPer100Km: Number(r.litersPer100Km || 0),
          costPerKm: Number(r.costPerKm || 0),
        }));
        setFuelByVehicle(rows);
        setFuelProbeVehicleId((prev) => {
          if (prev && rows.some((r) => r.vehicleId === prev)) return prev;
          return rows[0]?.vehicleId || prev || '';
        });
        setFuelMappings(
          (maps.items || []).map((m) => ({
            id: String(m.id || ''),
            supplierName: String(m.supplierName || m.id || ''),
          })),
        );
        if (fraud) {
          setFuelFraudExceptions({
            summary: {
              openTotal: Number(fraud.summary?.openTotal || 0),
              openCostMad: Number(fraud.summary?.openCostMad || 0),
              byRisk: (fraud.summary?.byRisk || {}) as Record<string, number>,
              byFlag: (fraud.summary?.byFlag || {}) as Record<string, number>,
            },
            items: (fraud.items || []).map((raw) => {
              const r = raw as Record<string, unknown>;
              return {
                transactionId: String(r.transactionId || ''),
                importId: r.importId ? String(r.importId) : undefined,
                vehicleId: String(r.vehicleId || ''),
                plate: String(r.plate || ''),
                loggedAt: String(r.loggedAt || ''),
                liters: Number(r.liters || 0),
                costMad: Number(r.costMad || 0),
                odometer: r.odometer != null ? Number(r.odometer) : undefined,
                station: r.station ? String(r.station) : undefined,
                cardNumber: r.cardNumber ? String(r.cardNumber) : undefined,
                reconciliationStatus: String(r.reconciliationStatus || ''),
                matchedFillEventId: r.matchedFillEventId
                  ? String(r.matchedFillEventId)
                  : undefined,
                telematicsMatchScore: Number(r.telematicsMatchScore || 0),
                risk: String(r.risk || 'low'),
                flags: Array.isArray(r.flags) ? r.flags.map((f) => String(f)) : [],
                fraudStatus: String(r.fraudStatus || 'open'),
                fillDetectedAt: r.fillDetectedAt ? String(r.fillDetectedAt) : undefined,
                fillEstLiters: r.fillEstLiters != null ? Number(r.fillEstLiters) : undefined,
              } satisfies FuelFraudException;
            }),
          });
        } else {
          setFuelFraudExceptions(null);
        }
      })
      .catch(() => {
        setFuelAnalytics(null);
        setFuelByVehicle([]);
        setFuelFraudExceptions(null);
      })
      .finally(() => setFuelFraudLoading(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [app.view, app.apiConnected, app.entitlements]);

  useEffect(() => {
    if (app.view !== 'fuelLogs' || !app.apiConnected) return;
    if (!(app.entitlements || []).includes('fuel_analytics')) {
      setFuelProbeSeries(null);
      return;
    }
    const vehicleId =
      fuelProbeVehicleId || fuelByVehicle[0]?.vehicleId || app.vehicles[0]?.id || '';
    if (!vehicleId) {
      setFuelProbeSeries(null);
      return;
    }
    if (!fuelProbeVehicleId) setFuelProbeVehicleId(vehicleId);
    void api
      .fuelProbeSeries({ vehicleId, bucket: '15m' })
      .then((res) => {
        const theftTip = app.alertsFull.some(
          (a) =>
            a.status === 'active' &&
            a.type === 'fuel_sudden_drop' &&
            String(a.vehicleId || '') === vehicleId,
        );
        setFuelProbeSeries({
          vehicleId: String(res.vehicleId || vehicleId),
          currentPct: typeof res.currentPct === 'number' ? res.currentPct : null,
          currentUpdatedAt: res.currentUpdatedAt ? String(res.currentUpdatedAt) : null,
          capFuelProbe: Boolean(res.capFuelProbe),
          points: Array.isArray(res.points)
            ? res.points.map((p) => ({
                t: String(p.t || ''),
                avgPct: Number(p.avgPct || 0),
              }))
            : [],
          theftTip,
        });
      })
      .catch(() => setFuelProbeSeries(null));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    app.view,
    app.apiConnected,
    app.entitlements,
    fuelProbeVehicleId,
    fuelByVehicle,
    app.vehicles,
    app.alertsFull,
  ]);

  const mapInstallSession = (raw: Record<string, unknown>): InstallSessionRow => {
    const checklist = Array.isArray(raw.checklist)
      ? (raw.checklist as Array<Record<string, unknown>>).map((s) => ({
          id: String(s.id || ''),
          title: String(s.title || s.id || ''),
          status: String(s.status || 'pending'),
          manual: Boolean(s.manual),
          note: s.note ? String(s.note) : undefined,
          photoKeys: Array.isArray(s.photoKeys) ? s.photoKeys.map(String) : undefined,
          completedAt: s.completedAt ? String(s.completedAt) : undefined,
        }))
      : [];
    const sigRaw = raw.signals as Record<string, unknown> | null | undefined;
    return {
      id: String(raw.id || ''),
      deviceId: String(raw.deviceId || ''),
      vehicleId: raw.vehicleId ? String(raw.vehicleId) : undefined,
      status: String(raw.status || 'draft'),
      deviceImei: raw.deviceImei ? String(raw.deviceImei) : undefined,
      vehiclePlate: raw.vehiclePlate ? String(raw.vehiclePlate) : undefined,
      notes: raw.notes ? String(raw.notes) : undefined,
      hasReport: Boolean(raw.hasReport),
      createdAt: raw.createdAt ? String(raw.createdAt) : undefined,
      startedAt: raw.startedAt ? String(raw.startedAt) : undefined,
      finishedAt: raw.finishedAt ? String(raw.finishedAt) : undefined,
      checklist,
      signals: sigRaw
        ? {
            presence: sigRaw.presence ? String(sigRaw.presence) : undefined,
            deviceState: sigRaw.deviceState ? String(sigRaw.deviceState) : undefined,
            extPower: typeof sigRaw.extPower === 'boolean' ? sigRaw.extPower : null,
            ignition: typeof sigRaw.ignition === 'boolean' ? sigRaw.ignition : null,
            lat: typeof sigRaw.lat === 'number' ? sigRaw.lat : null,
            lng: typeof sigRaw.lng === 'number' ? sigRaw.lng : null,
            lastPositionAt: sigRaw.lastPositionAt ? String(sigRaw.lastPositionAt) : undefined,
            lastMessageAt: sigRaw.lastMessageAt ? String(sigRaw.lastMessageAt) : undefined,
            batteryPct: typeof sigRaw.batteryPct === 'number' ? sigRaw.batteryPct : null,
            gsmSignal: typeof sigRaw.gsmSignal === 'number' ? sigRaw.gsmSignal : null,
          }
        : null,
    };
  };

  const refreshInstallations = async () => {
    if (!app.apiConnected) return;
    const hasEntitlement = (app.entitlements || []).includes('install_workflow');
    if (!hasEntitlement) {
      setInstallPlanRequired(true);
      setInstallSessions([]);
      setInstallSession(null);
      return;
    }
    setInstallPlanRequired(false);
    setInstallLoading(true);
    try {
      const list = await api.listInstallations();
      setInstallSessions((list.items || []).map((r) => mapInstallSession(r)));
      const detailId =
        app.detail && typeof app.detail.id === 'string' ? app.detail.id : null;
      if (detailId) {
        const sess = await api.getInstallation(detailId);
        setInstallSession(mapInstallSession(sess));
      } else {
        setInstallSession(null);
      }
    } catch (e) {
      if (e instanceof ApiError && e.status === 403) {
        setInstallPlanRequired(true);
        setInstallSessions([]);
        setInstallSession(null);
      } else {
        app.pushToast({
          tone: 'danger',
          title: 'Installations load failed',
          msg: e instanceof Error ? e.message : 'Request failed',
        });
      }
    } finally {
      setInstallLoading(false);
    }
  };

  const loadInstallSession = async (id: string) => {
    try {
      const sess = await api.getInstallation(id);
      setInstallSession(mapInstallSession(sess));
    } catch (e) {
      app.pushToast({
        tone: 'danger',
        title: 'Install session load failed',
        msg: e instanceof Error ? e.message : 'Request failed',
      });
    }
  };

  const refreshOnboarding = async () => {
    if (!app.apiConnected) return;
    setOnboardingLoading(true);
    try {
      const [st, summary] = await Promise.all([
        api.getOnboarding(),
        api.getOnboardingSummary(),
      ]);
      const defs = (st.definitions as Array<Record<string, unknown>>) || [];
      const stepsMap = (st.steps as Record<string, Record<string, unknown>>) || {};
      setOnboardingSteps(
        defs.map((d) => {
          const id = String(d.id || '');
          const cur = stepsMap[id] || {};
          return {
            id,
            title: String(d.title || id),
            optional: Boolean(d.optional),
            status: String(cur.status || 'pending'),
            blockedReason: cur.blockedReason ? String(cur.blockedReason) : undefined,
          };
        }),
      );
      setOnboardingReady(Boolean(st.ready));
      setOnboardingCompleted(Number(st.completedCount || 0));
      setOnboardingTotal(Number(st.totalCount || 0));
      setOnboardingSummary(summary);
    } catch (e) {
      app.pushToast({
        tone: 'danger',
        title: 'Onboarding load failed',
        msg: e instanceof Error ? e.message : 'Request failed',
      });
    } finally {
      setOnboardingLoading(false);
    }
  };

  const refreshReports = async () => {
    if (!app.apiConnected) return;
    if (!(app.entitlements || []).includes('scheduled_reports')) {
      setReportsPlanRequired(true);
      setReportSchedules([]);
      setReportRuns([]);
      return;
    }
    setReportsPlanRequired(false);
    setReportsLoading(true);
    try {
      const [sched, runs] = await Promise.all([api.listReportSchedules(), api.listReportRuns()]);
      setReportSchedules(
        (sched.items || []).map((s) => ({
          id: String(s.id || ''),
          template: s.template ? String(s.template) : 'executive',
          name: String(s.name || ''),
          cadence: String(s.cadence || ''),
          locale: String(s.locale || 'en'),
          recipients: mapReportRecipients(s.recipients),
          nextRunAt: s.nextRunAt ? String(s.nextRunAt) : undefined,
          active: Boolean(s.active),
        })),
      );
      setReportRuns(
        (runs.items || []).map((r) => ({
          id: String(r.id || ''),
          scheduleId: String(r.scheduleId || ''),
          status: String(r.status || ''),
          subject: r.subject ? String(r.subject) : undefined,
          createdAt: r.createdAt ? String(r.createdAt) : undefined,
          error: r.error ? String(r.error) : undefined,
        })),
      );
    } catch (e) {
      if (e instanceof ApiError && e.status === 403) {
        setReportsPlanRequired(true);
      } else {
        app.pushToast({
          tone: 'danger',
          title: 'Reports load failed',
          msg: e instanceof Error ? e.message : 'Request failed',
        });
      }
    } finally {
      setReportsLoading(false);
    }
  };

  const mapHubSummary = (sum: Awaited<ReturnType<typeof api.analyticsHubSummary>>): HubSummaryData => ({
    periodStart: sum.periodStart ? String(sum.periodStart) : undefined,
    periodEnd: sum.periodEnd ? String(sum.periodEnd) : undefined,
    currency: String(sum.currency || 'MAD'),
    source: String(sum.source || ''),
    operations: {
      distanceKm: Number(sum.operations?.distanceKm || 0),
      completedJobs: Number(sum.operations?.completedJobs || 0),
      lateJobs: Number(sum.operations?.lateJobs || 0),
      openAlerts: Number(sum.operations?.openAlerts || 0),
      maintenanceDue: Number(sum.operations?.maintenanceDue || 0),
      activeVehicles: Number(sum.operations?.activeVehicles || 0),
      staleOrOffline: Number(sum.operations?.staleOrOffline || 0),
    },
    fuel: {
      liters: Number(sum.fuel?.liters || 0),
      costMad: Number(sum.fuel?.costMad || 0),
      idleLiters: Number(sum.fuel?.idleLiters || 0),
      idleCostMad: Number(sum.fuel?.idleCostMad || 0),
      idleHours: Number(sum.fuel?.idleHours || 0),
      anomalies: sum.fuel?.anomalies != null ? Number(sum.fuel.anomalies) : undefined,
      idleDataQuality: sum.fuel?.idleDataQuality ? String(sum.fuel.idleDataQuality) : undefined,
    },
    maintenance: sum.maintenance
      ? {
          partsMad: Number(sum.maintenance.partsMad || 0),
          labourMad: Number(sum.maintenance.labourMad || 0),
          totalMad: Number(sum.maintenance.totalMad || 0),
          workOrderCount: Number(sum.maintenance.workOrderCount || 0),
        }
      : undefined,
    reliability: sum.reliability
      ? {
          totalVehicles: Number(sum.reliability.totalVehicles || 0),
          staleOrOffline: Number(sum.reliability.staleOrOffline || 0),
          openSupportTickets:
            sum.reliability.openSupportTickets != null
              ? Number(sum.reliability.openSupportTickets)
              : undefined,
        }
      : undefined,
    totalCostMad: Number(sum.totalCostMad || 0),
  });

  const refreshOverviewHub = async () => {
    if (!app.apiConnected) return;
    if (!(app.entitlements || []).includes('analytics')) {
      setOverviewHubSummary(null);
      return;
    }
    try {
      const month = currentCalendarMonthDateRange();
      const { from, to } = dateRangeToHubQuery(month.fromDate, month.toDate);
      const sum = await api.analyticsHubSummary(from, to);
      setOverviewHubSummary(mapHubSummary(sum));
    } catch {
      setOverviewHubSummary(null);
    }
  };

  const refreshReportsHub = async (fromDate?: string, toDate?: string) => {
    if (!app.apiConnected) return;
    if (!(app.entitlements || []).includes('analytics')) {
      setHubPlanRequired(true);
      setHubCatalog([]);
      setHubSummary(null);
      return;
    }
    setHubPlanRequired(false);
    setHubLoading(true);
    const rangeFrom = fromDate ?? hubPeriodFrom;
    const rangeTo = toDate ?? hubPeriodTo;
    const { from, to } = dateRangeToHubQuery(rangeFrom, rangeTo);
    try {
      const [cat, sum] = await Promise.all([
        api.analyticsHubCatalog(),
        api.analyticsHubSummary(from, to),
      ]);
      setHubCatalog(
        (cat.templates || []).map((tpl) => ({
          id: String(tpl.id || ''),
          kind: String(tpl.kind || ''),
          titleKey: String(tpl.titleKey || tpl.id || ''),
          descriptionKey: tpl.descriptionKey ? String(tpl.descriptionKey) : undefined,
          entitlement: tpl.entitlement ? String(tpl.entitlement) : undefined,
          entitled: Boolean(tpl.entitled),
          cadences: tpl.cadences?.map(String),
          formats: tpl.formats?.map(String),
          path: String(tpl.path || ''),
        })),
      );
      setHubSummary(mapHubSummary(sum));
    } catch (e) {
      if (e instanceof ApiError && e.status === 403) {
        setHubPlanRequired(true);
        setHubCatalog([]);
        setHubSummary(null);
      } else {
        app.pushToast({
          tone: 'danger',
          title: 'Reporting hub load failed',
          msg: e instanceof Error ? e.message : 'Request failed',
        });
      }
    } finally {
      setHubLoading(false);
    }
  };

  const refreshIntegrationsHub = async () => {
    if (!app.apiConnected) return;
    if (!(app.entitlements || []).includes('api_keys')) {
      setIntegrationPlanRequired(true);
      setIntegrationHubSummary(null);
      setIntegrationTemplates([]);
      setIntegrationGuide([]);
      setIntegrationImportJobs([]);
      return;
    }
    setIntegrationPlanRequired(false);
    setIntegrationHubLoading(true);
    try {
      const [summary, templates, guide, imports] = await Promise.all([
        api.integrationHubSummary(),
        api.integrationApiKeyTemplates(),
        api.integrationPartnerGuide(),
        api.integrationImportJobs(),
      ]);
      setIntegrationHubSummary({
        apiKeyCount: Number(summary.apiKeyCount || 0),
        webhookCount: Number(summary.webhookCount || 0),
        failedDeliveryCount: Number(summary.failedDeliveryCount || 0),
        recentFailed: Array.isArray(summary.recentFailed)
          ? summary.recentFailed.map((d) => {
              const row = d as Record<string, unknown>;
              return {
                id: String(row.id || ''),
                webhookId: String(row.webhookId || ''),
                webhookName: row.webhookName ? String(row.webhookName) : undefined,
                event: String(row.event || ''),
                httpStatus: typeof row.httpStatus === 'number' ? row.httpStatus : null,
                attempts: typeof row.attempts === 'number' ? row.attempts : undefined,
                lastError: row.lastError ? String(row.lastError) : undefined,
                attemptedAt: String(row.attemptedAt || ''),
              };
            })
          : [],
        hasFuelImportHistory: Boolean(summary.hasFuelImportHistory),
        hasOnboardingImports: Boolean(summary.hasOnboardingImports),
        hasDispatchImports: Boolean(summary.hasDispatchImports),
      });
      setIntegrationTemplates(
        (templates.templates || []).map((tpl) => ({
          id: String(tpl.id || ''),
          titleKey: String(tpl.titleKey || tpl.id || ''),
          descriptionKey: tpl.descriptionKey ? String(tpl.descriptionKey) : undefined,
          scopes: String(tpl.scopes || ''),
          recommended: Boolean(tpl.recommended),
        })),
      );
      setIntegrationGuide(
        (guide.sections || []).map((sec) => {
          const s = sec as Record<string, unknown>;
          return {
            id: String(s.id || ''),
            titleKey: String(s.titleKey || ''),
            bodyKey: String(s.bodyKey || ''),
            items: Array.isArray(s.items) ? s.items.map(String) : undefined,
          };
        }),
      );
      setIntegrationImportJobs(
        (imports.items || []).map((job) => {
          const j = job as Record<string, unknown>;
          return {
            id: String(j.id || ''),
            kind: String(j.kind || ''),
            entity: j.entity ? String(j.entity) : undefined,
            status: String(j.status || ''),
            label: j.label ? String(j.label) : undefined,
            actor: j.actor ? String(j.actor) : undefined,
            rowCount: typeof j.rowCount === 'number' ? j.rowCount : undefined,
            errorCount: typeof j.errorCount === 'number' ? j.errorCount : undefined,
            createdAt: String(j.createdAt || ''),
          };
        }),
      );
    } catch (e) {
      if (e instanceof ApiError && e.status === 403) {
        setIntegrationPlanRequired(true);
        setIntegrationHubSummary(null);
      } else {
        app.pushToast({
          tone: 'danger',
          title: 'Integration hub load failed',
          msg: e instanceof Error ? e.message : 'Request failed',
        });
      }
    } finally {
      setIntegrationHubLoading(false);
    }
  };

  const previewHubExport = (
    template: 'executive' | 'maintenance_monthly',
    cadence: 'weekly' | 'monthly' = template === 'maintenance_monthly' ? 'monthly' : 'weekly',
  ) => {
    const { from, to } = dateRangeToHubQuery(hubPeriodFrom, hubPeriodTo);
    void api
      .previewReportSchedule({
        locale: getStoredLocale(),
        cadence,
        template,
        from,
        to,
      })
      .then((res) => {
        setReportPreviewSubject(res.subject);
        setReportPreviewHtml(res.html);
      })
      .catch((e) =>
        app.pushToast({
          tone: 'danger',
          title: 'Preview failed',
          msg: e instanceof Error ? e.message : 'Request failed',
        }),
      );
  };

  const openHubTemplate = (tpl: HubTemplateRow) => {
    if (!tpl.entitled) {
      app.pushToast({
        tone: 'warning',
        title: 'Plan upgrade required',
        msg: tpl.entitlement ? `Requires ${tpl.entitlement}` : 'Not on current plan',
      });
      app.navigate('billing');
      return;
    }
    switch (tpl.id) {
      case 'executive':
      case 'maintenance_monthly':
        setReportsHubTab('overview');
        previewHubExport(
          tpl.id === 'maintenance_monthly' ? 'maintenance_monthly' : 'executive',
          tpl.id === 'maintenance_monthly' ? 'monthly' : 'weekly',
        );
        return;
      case 'fuel_efficiency':
      case 'fuel_reconciliation':
        app.navigate('fuelLogs');
        return;
      case 'maintenance_costs':
        app.navigate('maintenance');
        return;
      case 'overview_stats':
        app.navigate('overview');
        return;
      case 'driver_safety':
        app.navigate('driverSafety');
        setDriverSafetyTab('overview');
        return;
      case 'rental_utilization':
        app.navigate('rentalUtilization');
        return;
      case 'school_attendance':
        app.navigate('schoolAttendanceReport');
        return;
      case 'school_on_time':
        app.navigate('schoolOnTimeReport');
        return;
      case 'cold_chain_compliance':
        app.navigate('coldChainCompliance');
        return;
      case 'construction_utilization':
        app.navigate('constructionUtilization');
        return;
      case 'waste_completion':
        app.navigate('wasteCompletionReports');
        return;
      case 'field_service_sla':
        app.navigate('fieldServiceSlaReport');
        return;
      default:
        app.pushToast({
          tone: 'info',
          title: t('reports.hub.openReport', { defaultValue: 'Open' }),
          msg: tpl.path,
        });
    }
  };

  const refreshInbox = async () => {
    if (!app.apiConnected) return;
    setInboxLoading(true);
    try {
      const driverOnly = isDriverRole(app.apiUser?.roles);
      const myDriverId = app.apiUser?.driverId || '';
      const driverIds: Array<{ id: string; name?: string }> = [];
      if (driverOnly && myDriverId) {
        driverIds.push({ id: myDriverId });
      } else {
        await app.refreshCatalog(['drivers']);
        for (const d of app.catalog.drivers) {
          driverIds.push({ id: d.id, name: d.name });
        }
      }
      const all: typeof inboxRows = [];
      for (const d of driverIds.slice(0, 40)) {
        const res = await api.listDriverMessages(d.id).catch(() => ({ items: [] as Record<string, unknown>[] }));
        for (const m of res.items || []) {
          all.push({
            id: String(m.id || ''),
            body: String(m.body || ''),
            driverId: d.id,
            driverName: d.name,
            jobId: m.jobId ? String(m.jobId) : undefined,
            direction: m.direction ? String(m.direction) : undefined,
            createdAt: m.createdAt ? String(m.createdAt) : undefined,
            readAt: m.readAt ? String(m.readAt) : undefined,
          });
        }
      }
      all.sort((a, b) => String(b.createdAt || '').localeCompare(String(a.createdAt || '')));
      setInboxRows(all);
      for (const m of all) {
        if (!m.readAt && driverOnly) {
          void api.markDriverMessageRead(m.id).catch(() => {});
        }
      }
    } catch (e) {
      app.pushToast({
        tone: 'danger',
        title: 'Inbox load failed',
        msg: e instanceof Error ? e.message : 'Request failed',
      });
    } finally {
      setInboxLoading(false);
    }
  };

  useEffect(() => {
    if (app.view !== 'inbox' || !app.apiConnected) return;
    void refreshInbox();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [app.view, app.apiConnected]);

  const refreshFuelLogs = async () => {
    if (!app.apiConnected) return;
    setFuelLogsLoading(true);
    try {
      const res = await api.listFuelLogs();
      setFuelLogRows(
        (res.items || []).map((r) => ({
          id: String(r.id || ''),
          vehicleId: String(r.vehicleId || ''),
          vehiclePlate: r.vehiclePlate ? String(r.vehiclePlate) : undefined,
          jobId: r.jobId ? String(r.jobId) : undefined,
          liters: Number(r.liters || 0),
          costMad: Number(r.costMad || 0),
          odometer: Number(r.odometer || 0),
          notes: r.notes ? String(r.notes) : undefined,
          loggedBy: r.loggedBy ? String(r.loggedBy) : undefined,
          loggedAt: String(r.loggedAt || ''),
          varianceTip: r.varianceTip ? String(r.varianceTip) : undefined,
        })),
      );
    } catch (e) {
      app.pushToast({
        tone: 'danger',
        title: 'Fuel logs load failed',
        msg: e instanceof Error ? e.message : 'Request failed',
      });
    } finally {
      setFuelLogsLoading(false);
    }
  };

  useEffect(() => {
    if (app.view !== 'fuelLogs' || !app.apiConnected) return;
    void refreshFuelLogs();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [app.view, app.apiConnected]);

  const refreshOverviewCharts = async (opts?: { soft?: boolean }) => {
    const soft = opts?.soft === true;
    const hasAnalytics = (app.entitlements || []).includes('analytics');
    if (!hasAnalytics) {
      try {
        const jobsRes = await listJobsForFilter(DEFAULT_JOB_STATUS_FILTER).catch(() => ({
          items: [] as Record<string, unknown>[],
        }));
        const activeJobs = (jobsRes.items || []).slice(0, 8).map(mapOverviewActiveJob);
        if (!soft) {
          setOverviewCharts((s) => ({
            ...s,
            loaded: true,
            statusSegments: [],
            trend: [],
            activeTrips: [],
            activeJobs,
            recentAlerts: [],
          }));
        } else {
          setOverviewCharts((s) => ({ ...s, activeJobs, loaded: true }));
        }
      } catch {
        if (!soft) {
          setOverviewCharts((s) => ({ ...s, loaded: true }));
        }
      }
      return;
    }
    try {
      const [trendRes, activeRes, recentRes, jobsRes] = await Promise.all([
        api.overviewDistanceTrend(),
        api.overviewActiveTrips(),
        api.overviewRecentAlerts(8),
        listJobsForFilter(DEFAULT_JOB_STATUS_FILTER).catch(() => ({
          items: [] as Record<string, unknown>[],
        })),
      ]);
      const points = trendRes.points || [];
      const n = Math.max(1, points.length);
      const mid = Math.floor((n - 1) / 2);
      const activeJobs = (jobsRes.items || []).slice(0, 8).map(mapOverviewActiveJob);
      setOverviewCharts({
        loaded: true,
        statusSegments: [],
        trend: points,
        trendAxis: [
          n > 1 ? `${n - 1}d ago` : 'start',
          n > 2 ? `${n - 1 - mid}d ago` : 'mid',
          'Today',
        ],
        activeTrips: (activeRes.items || []).map((t) => ({
          id: t.id,
          plate: t.plate,
          driver: t.driver,
          from: t.from,
          to: t.to,
          dist: t.dist,
          dur: t.dur,
        })),
        activeJobs,
        recentAlerts: (recentRes.items || []).map((a) => {
          const mapped = mapAlert(a, app.plateByVehicle);
          return {
            id: mapped.id,
            sev: mapped.sev,
            type: mapped.type,
            plate: mapped.plate,
            city: mapped.city,
            driver: mapped.driver,
            ago: mapped.time,
          };
        }),
      });
    } catch {
      if (!soft) {
        setOverviewCharts((s) => ({ ...s, loaded: false }));
      }
    }
  };

  useEffect(() => {
    if (app.view !== 'overview' || !app.apiConnected) {
      if (!app.apiConnected) {
        setOverviewCharts((s) => (s.loaded ? { ...s, loaded: false } : s));
      }
      return;
    }
    let cancelled = false;
    void (async () => {
      await refreshOverviewCharts();
      if (cancelled) return;
    })();
    const id = window.setInterval(() => {
      void refreshOverviewCharts({ soft: true });
    }, 60000);
    return () => {
      cancelled = true;
      window.clearInterval(id);
    };
    // Do NOT depend on app.tick / plateByVehicle — both change on every SSE position.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [app.view, app.apiConnected, app.entitlements]);

  useEffect(() => {
    if (app.view !== 'overview' || !app.apiConnected) return;
    void refreshExceptions();
    void refreshInbox();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [app.view, app.apiConnected]);

  useEffect(() => {
    if (!geofenceItems.length) {
      setGeoSel(null);
      return;
    }
    if (!geoSel || !geofenceItems.some((g) => g.id === geoSel)) {
      setGeoSel(geofenceItems[0]!.id);
    }
  }, [geofenceItems, geoSel]);

  useEffect(() => {
    if (!siteItems.length) {
      setSiteSel(null);
      return;
    }
    if (!siteSel || !siteItems.some((s) => s.id === siteSel)) {
      setSiteSel(siteItems[0]!.id);
    }
  }, [siteItems, siteSel]);

  useEffect(() => {
    if (!schoolRouteItems.length) {
      setSchoolRouteSel(null);
      setSchoolStopSel(null);
      setSchoolStops([]);
      setSchoolRouteGeometry(null);
      return;
    }
    if (
      !schoolRouteSel ||
      !schoolRouteItems.some((r) => r.id === schoolRouteSel)
    ) {
      setSchoolRouteSel(schoolRouteItems[0]!.id);
    }
  }, [schoolRouteItems, schoolRouteSel]);

  useEffect(() => {
    if (app.view !== 'schoolRoutes' || !schoolRouteSel || !app.apiConnected) {
      return;
    }
    let cancelled = false;
    void (async () => {
      try {
        const [stopsRes, geomRes] = await Promise.all([
          api.listSchoolRouteStops(schoolRouteSel),
          api.getSchoolRouteGeometry(schoolRouteSel).catch(() => null),
        ]);
        if (cancelled) return;
        const items = (stopsRes.items || []).map((raw) => {
          const r = raw as Record<string, unknown>;
          return {
            id: String(r.id ?? ''),
            routeId: String(r.routeId ?? schoolRouteSel),
            seq: Number(r.seq ?? 0),
            name: String(r.name ?? ''),
            siteId: r.siteId ? String(r.siteId) : undefined,
            lat: typeof r.lat === 'number' ? r.lat : undefined,
            lng: typeof r.lng === 'number' ? r.lng : undefined,
            windowStart: r.windowStart ? String(r.windowStart) : undefined,
            windowEnd: r.windowEnd ? String(r.windowEnd) : undefined,
            geofenceId: r.geofenceId ? String(r.geofenceId) : undefined,
            radiusM: Number(r.radiusM ?? 50),
            notes: r.notes ? String(r.notes) : undefined,
          } satisfies SchoolStop;
        });
        setSchoolStops(items);
        setSchoolStopSel((prev) =>
          prev && items.some((s) => s.id === prev) ? prev : null,
        );
        const geom = Array.isArray(geomRes?.geometry)
          ? geomRes.geometry.filter(
              (p): p is [number, number] =>
                Array.isArray(p) &&
                p.length >= 2 &&
                typeof p[0] === 'number' &&
                typeof p[1] === 'number',
            )
          : [];
        setSchoolRouteGeometry(geom.length >= 2 ? geom : null);
      } catch (e) {
        if (cancelled) return;
        setSchoolStops([]);
        setSchoolRouteGeometry(null);
        app.pushToast({
          tone: 'danger',
          title: 'Failed to load stops',
          msg: e instanceof Error ? e.message : 'Request failed',
        });
      }
    })();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [app.view, schoolRouteSel, app.apiConnected, schoolStopsEpoch]);

  const breadcrumbs = useMemo(() => buildBreadcrumbs(app), [app]);
  const cmdkResults = useMemo(
    () => buildCmdkResults(app, { jobs: jobRows }),
    [app, jobRows],
  );
  const listModel = useMemo(
    () => buildListModel(app, app.vehicles),
    // Recompute list chrome when locale changes
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [app, i18n.language],
  );

  const notifCount =
    app.overviewStats?.openAlerts ??
    app.alertsFull.filter((a) => a.status === 'active').length;

  const [notifOpen, setNotifOpen] = useState(false);
  const [notifItems, setNotifItems] = useState<NotificationItem[]>([]);
  const [notifLoading, setNotifLoading] = useState(false);
  const [unreadNotifs, setUnreadNotifs] = useState(0);

  const refreshNotifications = async () => {
    if (!app.apiConnected) return;
    setNotifLoading(true);
    try {
      const [list, count] = await Promise.all([
        api.listNotifications({ limit: 40 }),
        api.unreadNotificationCount(),
      ]);
      setNotifItems(
        (list.items ?? []).map((n) => ({
          id: n.id,
          title: n.title,
          body: n.body,
          sourceType: n.sourceType,
          createdAt: n.createdAt,
          readAt: n.readAt,
        })),
      );
      setUnreadNotifs(count.count ?? 0);
    } catch {
      /* keep prior */
    } finally {
      setNotifLoading(false);
    }
  };

  useEffect(() => {
    if (!app.apiConnected) {
      setUnreadNotifs(0);
      setNotifItems([]);
      return;
    }
    void refreshNotifications();
    const id = window.setInterval(() => void refreshNotifications(), 30000);
    return () => window.clearInterval(id);
  }, [app.apiConnected]);

  const navBadges = useMemo(() => {
    const badges: Partial<
      Record<string, { label: string; tone?: 'critical' | 'warn' }>
    > = {};
    if (notifCount > 0) {
      badges.alerts = { label: String(notifCount), tone: 'critical' };
    }
    if (lateStopCount > 0) {
      badges.jobs = { label: String(lateStopCount), tone: 'critical' };
      badges.exceptions = { label: String(lateStopCount), tone: 'warn' };
    }
    if (app.hydrated.maintenance) {
      const openWo = app.catalog.maintenance.filter(
        (w) => w.status !== 'completed' && w.status !== 'cancelled',
      ).length;
      if (openWo > 0) {
        badges.maintenance = { label: String(openWo), tone: 'warn' };
      }
    }
    return badges;
  }, [
    notifCount,
    lateStopCount,
    app.hydrated.maintenance,
    app.catalog.maintenance,
  ]);

  const groupBadges = useMemo(
    () => verticalGroupBadges(verticalExceptions),
    [verticalExceptions],
  );

  useEffect(() => {
    if (!app.apiConnected) {
      setLateStopCount(0);
      return;
    }
    let cancelled = false;
    void (async () => {
      try {
        const res = await api.listExceptions();
        if (cancelled) return;
        const late = (res.items || []).filter(
          (r) => String(r.kind || '') === 'late_stop',
        ).length;
        setLateStopCount(late);
      } catch {
        if (!cancelled) setLateStopCount(0);
      }
    })();
    const id = window.setInterval(() => {
      void api
        .listExceptions()
        .then((res) => {
          const late = (res.items || []).filter(
            (r) => String(r.kind || '') === 'late_stop',
          ).length;
          setLateStopCount(late);
        })
        .catch(() => {});
    }, 60000);
    return () => {
      cancelled = true;
      window.clearInterval(id);
    };
    // Poll every 60s — do NOT depend on app.tick (SSE positions would hammer /ops/exceptions).
  }, [app.apiConnected]);

  const entitlementKey = (app.entitlements || []).slice().sort().join(',');
  useEffect(() => {
    if (!app.apiConnected) {
      setVerticalExceptions(EMPTY_VERTICAL_EXCEPTIONS);
      return;
    }
    const ents = new Set(entitlementKey ? entitlementKey.split(',') : []);
    let cancelled = false;
    const load = async () => {
      const next: VerticalExceptionCounts = { ...EMPTY_VERTICAL_EXCEPTIONS };
      const jobs: Array<Promise<void>> = [];
      if (ents.has('rental')) {
        jobs.push(
          api
            .listRentalOverdue()
            .then((res) => {
              next.rentalOverdue = (res.items || []).length;
            })
            .catch(() => {
              next.rentalOverdue = 0;
            }),
        );
      }
      if (ents.has('waste')) {
        jobs.push(
          api
            .listWasteMisses({ date: todayISODate() })
            .then((res) => {
              next.wasteMisses = (res.items || []).length;
            })
            .catch(() => {
              next.wasteMisses = 0;
            }),
        );
      }
      if (ents.has('cold_chain')) {
        jobs.push(
          api
            .listColdChainExcursions({ status: 'open' })
            .then((res) => {
              next.coldChainOpen = (res.items || []).length;
            })
            .catch(() => {
              next.coldChainOpen = 0;
            }),
        );
      }
      await Promise.all(jobs);
      if (!cancelled) setVerticalExceptions(next);
    };
    void load();
    const id = window.setInterval(() => void load(), 60000);
    return () => {
      cancelled = true;
      window.clearInterval(id);
    };
  }, [app.apiConnected, entitlementKey]);

  const mapGroupOptions = useMemo(() => {
    const groups = Array.from(
      new Set(app.vehicles.map((v) => v.group).filter((g) => g && g !== '—')),
    ).sort();
    return ['all', ...groups];
  }, [app.vehicles]);

  const mapSourceVehicles = useMemo(
    () =>
      driverMapVehicles(app.vehicles, {
        roles: app.apiUser?.roles,
        driverId: app.apiUser?.driverId,
        jobVehicleIds: jobRows.map((j) => j.vehicleId),
      }),
    [app.vehicles, app.apiUser?.roles, app.apiUser?.driverId, jobRows],
  );

  const mapList = useMemo(() => {
    const fq = (app.mapQuery || '').toLowerCase().trim();
    const stf = app.mapStatus || 'all';
    const group = app.mapGroup || 'all';
    const time = app.mapTimeWindow || 'all';
    const now = Date.now();
    return mapSourceVehicles.filter((v) => {
      if (!isCountedVehicle(v)) return false;
      if (stf !== 'all' && v.status !== stf) return false;
      if (group !== 'all' && v.group !== group) return false;
      if (time === '15m') {
        if (!v.recordedAt) return false;
        const t = Date.parse(v.recordedAt);
        if (Number.isNaN(t) || now - t > 15 * 60 * 1000) return false;
      }
      if (
        fq &&
        !`${v.plate} ${v.driver} ${v.device} ${v.city} ${v.model}`
          .toLowerCase()
          .includes(fq)
      ) {
        return false;
      }
      return true;
    });
  }, [
    mapSourceVehicles,
    app.mapQuery,
    app.mapStatus,
    app.mapGroup,
    app.mapTimeWindow,
  ]);

  const pagedListModel = useMemo(() => {
    if (!listModel) return null;
    if (app.view === 'vehicles') {
      return {
        ...listModel,
        rows: listModel.rows,
        count: app.listTotal || listModel.count,
      };
    }
    const total = listModel.rows.length;
    const start = (app.listPage - 1) * app.listPageSize;
    const rows = listModel.rows.slice(start, start + app.listPageSize);
    return {
      ...listModel,
      rows,
      count: total,
    };
  }, [listModel, app.view, app.listPage, app.listPageSize, app.listTotal]);

  const userRoles = app.apiUser?.roles;
  const allowWrite = canWrite(userRoles);
  const allowDriverWrite = canDriverWrite(userRoles);
  const allowAdmin = canAdmin(userRoles);
  const adminListViews = new Set([
    'users',
    'roles',
    'branches',
    'apikeys',
    'flags',
    'gdpr',
    'sso',
    'audit',
  ]);
  const listPrimaryLabel = (() => {
    if (!pagedListModel?.primaryLabel) return null;
    if (adminListViews.has(app.view)) return allowAdmin ? pagedListModel.primaryLabel : null;
    return allowWrite ? pagedListModel.primaryLabel : null;
  })();

  const listPagerTotal =
    app.view === 'vehicles'
      ? app.listTotal || pagedListModel?.count || 0
      : pagedListModel?.count || 0;

  const mapChips = useMemo(() => {
    const counts: Record<string, number> = {
      all: fleetSize(mapSourceVehicles),
      moving: 0,
      idling: 0,
      parked: 0,
      offline: 0,
      maintenance: 0,
      critical: 0,
    };
    for (const v of mapSourceVehicles) {
      if (!isCountedVehicle(v)) continue;
      counts[v.status] = (counts[v.status] || 0) + 1;
    }
    return (
      [
        { key: 'all', label: 'All' },
        { key: 'moving', label: 'Moving' },
        { key: 'idling', label: 'Idling' },
        { key: 'parked', label: 'Parked' },
        { key: 'offline', label: 'Offline' },
        { key: 'critical', label: 'Critical' },
      ] as const
    ).map((c) => ({
      id: c.key,
      label: c.label,
      count: counts[c.key] || 0,
      active: app.mapStatus === c.key,
      status: c.key as Vehicle['status'] | 'all',
      onSelect: () => app.setMapStatus(c.key),
    }));
  }, [mapSourceVehicles, app.mapStatus]);

  const legend = [
    { label: 'Moving', color: 'var(--green)' },
    { label: 'Idling', color: 'var(--amber)' },
    { label: 'Parked', color: 'var(--blue)' },
    { label: 'Offline', color: 'var(--muted)' },
    { label: 'Maintenance', color: 'var(--violet)' },
    { label: 'Critical', color: 'var(--red)' },
  ];

  const alertTabs = useMemo(() => {
    const cnt = { active: 0, acknowledged: 0, resolved: 0 };
    app.alertsFull.forEach((a) => {
      cnt[a.status] = (cnt[a.status] || 0) + 1;
    });
    return (
      [
        ['active', 'Active'],
        ['acknowledged', 'Acknowledged'],
        ['resolved', 'Resolved'],
        ['rules', 'Alert rules'],
      ] as const
    ).map(([k, l]) => ({
      id: k,
      label: l,
      count: k === 'rules' ? undefined : cnt[k],
      active: app.alertTab === k,
      onSelect: () => app.setAlertTab(k),
    }));
  }, [app]);

  const alertRows = useMemo(() => {
    const tab = app.alertTab;
    if (tab === 'rules') return [];
    const q = (app.alertQuery || '').toLowerCase().trim();
    let visible = app.alertsFull.filter((a) => a.status === tab);
    if (app.alertSeverity !== 'all') {
      visible = visible.filter((a) => a.sev === app.alertSeverity);
    }
    if (app.alertType && app.alertType !== 'all') {
      visible = visible.filter((a) => a.type === app.alertType);
    }
    if (q) {
      visible = visible.filter((a) =>
        `${a.type} ${a.plate} ${a.driver} ${a.city} ${a.id}`
          .toLowerCase()
          .includes(q),
      );
    }
    return visible.map((a) => ({
      id: a.id,
      sev: a.sev,
      type: a.type,
      plate: a.plate,
      driver: a.driver,
      location: `${a.city} · ${a.location}`,
      time: a.time,
      assigned: a.assigned || 'Unassigned',
      status: a.status,
      selected: app.alertSel.includes(a.id),
      onToggle: (e: MouseEvent) => {
        e.stopPropagation();
        app.toggleAlertSel(a.id);
      },
      onOpen: () => app.openAlert(a),
    }));
  }, [app]);

  const alertSeverityOptions = useMemo(
    () =>
      (['critical', 'warning', 'info'] as const).map((value) => ({
        value,
        label: value.charAt(0).toUpperCase() + value.slice(1),
      })),
    [],
  );

  const alertTypeOptions = useMemo(() => {
    const types = [
      ...new Set(app.alertsFull.map((a) => a.type).filter(Boolean)),
    ].sort((a, b) => a.localeCompare(b));
    return types.map((value) => ({
      value,
      label: value.replace(/[_-]+/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase()),
    }));
  }, [app.alertsFull]);

  const alertIds = alertRows.map((r) => r.id);

  const drawerMetrics = useMemo(() => {
    const dv = app.drawer;
    if (!dv) return [];
    return [
      { label: 'Speed', value: Math.round(dv.speed), unit: 'km/h', icon: 'gauge' as const },
      {
        label: 'Heading',
        value: dv.status === 'moving' ? compass(dv.heading) : '—',
        unit: '',
        icon: 'navigation' as const,
      },
      {
        label: 'Ignition',
        value: dv.status === 'moving' || dv.status === 'idling' ? 'On' : 'Off',
        unit: '',
        icon: 'power' as const,
      },
      {
        label: 'Fuel',
        value: dv.fuel ? dv.fuel : '—',
        unit: dv.fuel ? '%' : '',
        icon: 'fuel' as const,
      },
      {
        label: 'Odometer',
        value: dv.odo ? dv.odo.toLocaleString('en-US') : '—',
        unit: dv.odo ? 'km' : '',
        icon: 'activity' as const,
      },
      {
        label: 'Updated',
        value: dv.updated || '—',
        unit: '',
        icon: 'clock' as const,
      },
    ];
  }, [app.drawer]);

  const drawerAlerts = useMemo(() => {
    const dv = app.drawer;
    if (!dv) return [];
    return app.alertsFull
      .filter((a) => a.plate === dv.plate)
      .slice(0, 6)
      .map((a) => ({
        sev: a.sev,
        type: a.type,
        plate: a.plate,
        city: a.city,
        driver: a.driver,
        ago: a.time,
      }));
  }, [app.drawer, app.alertsFull]);

  const curNav = useMemo(() => {
    const baseId = (PARENT_VIEW_LOOKUP[app.view] || app.view) as string;
    return (
      NAV_GROUPS.flatMap((g) => g.items).find((it) => it.id === baseId) || {
        label: 'Overview',
        icon: 'layout-dashboard' as const,
      }
    );
  }, [app.view]);

  const entity = useMemo(() => buildEntityModel(app), [app]);
  const trip = useMemo(
    () => (app.view === 'trip' ? buildTripModel(app) : null),
    [app],
  );
  const [otaDevices, setOtaDevices] = useState<
    Array<{
      deviceId: string;
      serial: string;
      state: string;
      message?: string;
      updatedAt?: string;
    }>
  >([]);
  useEffect(() => {
    if (app.view !== 'otaDetail' || !app.apiConnected) {
      setOtaDevices([]);
      return;
    }
    const id = String((app.detail as { id?: string } | null)?.id || '');
    if (!id) {
      setOtaDevices([]);
      return;
    }
    let cancelled = false;
    void (async () => {
      try {
        const res = await api.listCampaignDevices(id);
        if (cancelled) return;
        setOtaDevices(
          (res.items || []).map((d) => ({
            deviceId: String(d.deviceId || ''),
            serial: String(d.serial || ''),
            state: String(d.state || 'pending'),
            message: d.message != null ? String(d.message) : undefined,
            updatedAt: d.updatedAt != null ? String(d.updatedAt) : undefined,
          })),
        );
      } catch {
        if (!cancelled) setOtaDevices([]);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [app.view, app.apiConnected, app.detail, app.catalog.ota]);
  const ota = useMemo(
    () => (app.view === 'otaDetail' ? buildOtaModel(app, otaDevices) : null),
    [app, otaDevices],
  );

  const requireApi = () => {
    if (app.apiConnected) return true;
    app.pushToast({
      tone: 'danger',
      title: 'Unavailable',
      msg: 'Not connected to the API.',
    });
    return false;
  };

  const runMutation = async (
    label: string,
    fn: () => Promise<unknown>,
    refresh?: () => Promise<void>,
  ) => {
    if (!requireApi()) return;
    try {
      const result = await fn();
      if (result === null) return;
      if (refresh) await refresh();
      app.pushToast({ tone: 'success', title: label, msg: 'Saved.' });
    } catch (e) {
      app.pushToast({
        tone: 'danger',
        title: `${label} failed`,
        msg: e instanceof Error ? e.message : 'Request failed',
      });
    }
  };

  const catalogKeyForListView = (view: AppView): CatalogKey[] => {
    switch (view) {
      case 'drivers':
        return ['drivers'];
      case 'assets':
        return ['assets'];
      case 'classes':
        return ['classes'];
      case 'groups':
        return ['groups'];
      case 'copairs':
        return ['coPairs'];
      case 'maintenance':
        return ['maintenance'];
      case 'maintenancePmDue':
        return ['maintenancePmDue', 'maintenance'];
      case 'hardwareStock':
        return ['hardwareStockItems', 'sites'];
      case 'warranties':
        return ['warranties'];
      case 'rma':
        return ['rma'];
      case 'tickets':
        return ['tickets'];
      case 'rentalCustomers':
        return ['rentalCustomers'];
      case 'rentalRatePlans':
        return ['rentalRatePlans'];
      case 'rentalAgreements':
        return ['rentalAgreements', 'rentalCustomers', 'rentalRatePlans'];
      case 'rentalAvailability':
        return ['rentalAvailability'];
      case 'rentalOverdue':
        return ['rentalOverdue', 'rentalCustomers'];
      case 'rentalStolen':
        return ['rentalStolen', 'rentalAgreements', 'immobilizeRequests'];
      case 'rentalUtilization':
        return ['rentalUtilization', 'rentalCustomers', 'rentalAgreements'];
      case 'rentalCustomerHistory':
        return ['rentalCustomers'];
      case 'rentalReviewFlags':
        return ['rentalCustomers'];
      case 'immobilizeRequests':
        return ['immobilizeRequests'];
      case 'schoolStudents':
        return ['schoolStudents', 'schoolGuardians'];
      case 'schoolGuardians':
        return ['schoolGuardians'];
      case 'schoolAppInvites':
        return ['schoolGuardians'];
      case 'schoolRoutes':
        return ['schoolRoutes'];
      case 'schoolAssignments':
        return ['schoolAssignments', 'schoolRoutes'];
      case 'schoolRuns':
        return ['schoolRuns', 'schoolRoutes', 'schoolAssignments', 'schoolSettings'];
      case 'schoolCalendar':
        return ['schoolCalendar', 'schoolRoutes'];
      case 'schoolAttendanceReport':
        return ['schoolAttendanceReport'];
      case 'schoolOnTimeReport':
        return ['schoolOnTimeReport'];
      case 'schoolSafety':
        return ['schoolSafety'];
      case 'schoolSettings':
        return ['schoolSettings'];
      case 'coldChainLive':
      case 'coldChainExcursions':
      case 'coldChainCalibrations':
      case 'coldChainCompliance':
      case 'constructionHours':
      case 'constructionUtilization':
      case 'constructionWorksites':
      case 'constructionMovement':
      case 'fieldServiceBoard':
      case 'fieldServicePresets':
      case 'fieldServiceProofPacks':
      case 'fieldServiceSlaReport':
      case 'wasteContracts':
      case 'wasteRoutes':
      case 'wasteRuns':
      case 'wasteMisses':
      case 'wasteCompletionReports':
        return [];
      case 'branches':
        return ['branches'];
      case 'roles':
        return ['roles'];
      case 'maintenanceVendors':
        return ['maintenanceVendors'];
      case 'maintenanceTemplates':
        return ['maintenanceTemplates', 'maintenanceVendors'];
      case 'complianceDocTypes':
        return ['complianceDocTypes'];
      case 'maintenanceReminders':
        return ['maintenanceReminders'];
      case 'driverReminders':
        return ['driverReminders'];
      case 'retention':
        return ['retention'];
      case 'driverTraining':
        return ['driverTraining', 'drivers'];
      case 'driverIncidents':
        return ['driverIncidents', 'drivers'];
      case 'jobTemplates':
        return ['jobTemplates', 'branches'];
      case 'jobSchedules':
        return ['jobSchedules', 'jobTemplates'];
      case 'jobFailureReasons':
        return ['jobFailureReasons'];
      case 'jobImport':
        return [];
      case 'webhooks':
        return ['webhooks'];
      case 'models':
        return ['deviceModels'];
      case 'firmware':
        return ['firmware'];
      case 'ota':
        return ['ota'];
      case 'users':
        return ['users'];
      case 'apikeys':
        return ['apiKeys'];
      case 'flags':
        return ['flags'];
      case 'gdpr':
        return ['gdpr'];
      default:
        return [];
    }
  };

  const handleListPrimary = async () => {
    if (!requireApi()) return;
    if (adminListViews.has(app.view) ? !allowAdmin : !allowWrite) {
      app.pushToast({
        tone: 'danger',
        title: 'Not allowed',
        msg: 'Your role cannot create or modify this resource.',
      });
      return;
    }
    const entitlementForView: Partial<Record<AppView, string>> = {
      map: 'fleet',
      vehicles: 'fleet',
      assets: 'fleet',
      devices: 'fleet',
      geofences: 'fleet',
      alerts: 'alerts',
      trips: 'trips',
      jobs: 'dispatch',
      exceptions: 'dispatch',
      reliability: 'reliability',
      driverSafety: 'driver_safety',
      fuelLogs: 'dispatch',
      hardwareStock: 'hardware_stock',
      warranties: 'warranty',
      rma: 'warranty',
      tickets: 'support',
      rentalCustomers: 'rental',
      rentalRatePlans: 'rental',
      rentalAgreements: 'rental',
      rentalAvailability: 'rental',
      rentalOverdue: 'rental',
      rentalStolen: 'rental',
      rentalUtilization: 'rental',
      rentalCustomerHistory: 'rental',
      rentalReviewFlags: 'rental',
      immobilizeRequests: 'immobilize',
      schoolStudents: 'school_transport',
      schoolGuardians: 'school_transport',
      schoolAppInvites: 'school_transport',
      schoolRoutes: 'school_transport',
      schoolAssignments: 'school_transport',
      schoolRuns: 'school_transport',
      schoolCalendar: 'school_transport',
      schoolAttendanceReport: 'school_transport',
      schoolOnTimeReport: 'school_transport',
      schoolSafety: 'school_transport',
      schoolSettings: 'school_transport',
      coldChainLive: 'cold_chain',
      coldChainExcursions: 'cold_chain',
      coldChainCalibrations: 'cold_chain',
      coldChainCompliance: 'cold_chain',
      constructionHours: 'construction',
      constructionUtilization: 'construction',
      constructionWorksites: 'construction',
      constructionMovement: 'construction',
      fieldServiceBoard: 'field_service',
      fieldServicePresets: 'field_service',
      fieldServiceProofPacks: 'field_service',
      fieldServiceSlaReport: 'field_service',
      wasteContracts: 'waste',
      wasteRoutes: 'waste',
      wasteRuns: 'waste',
      wasteMisses: 'waste',
      wasteCompletionReports: 'waste',
      branches: 'branches',
      roles: 'custom_roles',
      maintenanceVendors: 'maintenance_depth',
      maintenancePmDue: 'maintenance_depth',
      maintenanceTemplates: 'maintenance_depth',
      complianceDocTypes: 'maintenance_depth',
      maintenanceReminders: 'maintenance_depth',
      driverReminders: 'driver_compliance',
      retention: 'data_governance',
      driverTraining: 'driver_compliance',
      driverIncidents: 'driver_compliance',
      jobTemplates: 'dispatch_ops',
      jobSchedules: 'dispatch_ops',
      jobFailureReasons: 'dispatch_ops',
      jobImport: 'dispatch_ops',
      dispatchSettings: 'dispatch',
    };
    const need = entitlementForView[app.view];
    if (need && !(app.entitlements || []).includes(need)) {
      app.pushToast({
        tone: 'danger',
        title: 'Plan required',
        msg: `This feature requires the ${need} entitlement (Professional+).`,
      });
      return;
    }
    if (app.view === 'rentalUtilization') {
      try {
        const to = new Date().toISOString();
        const from = new Date(
          Date.now() - 30 * 24 * 60 * 60 * 1000,
        ).toISOString();
        await api.downloadRentalUtilizationCsv(from, to);
        app.pushToast({
          tone: 'success',
          title: 'CSV downloaded',
          msg: 'Draft utilization export (no Stripe)',
        });
      } catch (e) {
        app.pushToast({
          tone: 'danger',
          title: 'CSV download failed',
          msg: e instanceof Error ? e.message : 'Request failed',
        });
      }
      return;
    }
    if (app.view === 'schoolAttendanceReport') {
      try {
        const to = new Date().toISOString().slice(0, 10);
        const from = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000)
          .toISOString()
          .slice(0, 10);
        await api.downloadSchoolAttendanceCsv(from, to);
        app.pushToast({
          tone: 'success',
          title: 'CSV downloaded',
          msg: 'Attendance report (last 30 days)',
        });
      } catch (e) {
        app.pushToast({
          tone: 'danger',
          title: 'CSV download failed',
          msg: e instanceof Error ? e.message : 'Request failed',
        });
      }
      return;
    }
    if (app.view === 'schoolOnTimeReport') {
      try {
        const to = new Date().toISOString().slice(0, 10);
        const from = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000)
          .toISOString()
          .slice(0, 10);
        await api.downloadSchoolOnTimeCsv(from, to);
        app.pushToast({
          tone: 'success',
          title: 'CSV downloaded',
          msg: 'On-time report (last 30 days)',
        });
      } catch (e) {
        app.pushToast({
          tone: 'danger',
          title: 'CSV download failed',
          msg: e instanceof Error ? e.message : 'Request failed',
        });
      }
      return;
    }
    if (app.view === 'schoolAppInvites') {
      // Primary CTA mirrors row invite — pick first guardian without invite if any.
      const pending = (app.catalog.schoolGuardians || []).find((g) => !g.lastInvitedAt && g.email)
        || (app.catalog.schoolGuardians || []).find((g) => g.email);
      if (!pending) {
        app.pushToast({
          tone: 'danger',
          title: 'No guardian',
          msg: 'Add a guardian with email first.',
        });
        return;
      }
      await inviteSchoolGuardian(app, pending);
      return;
    }
    if (app.view === 'immobilizeRequests') {
      try {
        const spec = getCreateFormSpec('immobilizeRequests');
        if (!spec) return;
        const values = await app.openForm(spec);
        if (!values) return;
        await requestImmobilize(app, {
          vehicleId: formString(values, 'vehicleId'),
          reason: formString(values, 'reason'),
          agreementId: formString(values, 'agreementId') || undefined,
        });
      } catch (e) {
        app.pushToast({
          tone: 'danger',
          title: 'Immobilize request failed',
          msg: e instanceof Error ? e.message : 'Request failed',
        });
      }
      return;
    }
    if (app.view === 'schoolRuns') {
      try {
        await materializeSchoolRuns(app);
      } catch (e) {
        app.pushToast({
          tone: 'danger',
          title: 'Materialize failed',
          msg: e instanceof Error ? e.message : 'Request failed',
        });
      }
      return;
    }
    if (app.view === 'jobTemplates') {
      setTemplateEditorError(null);
      app.navigate('jobTemplateEditor');
      return;
    }
    try {
      const created = await runCreateFlow(app.view, app.apiConnected, app.openForm);
      if (created === null) return;
      if (app.view === 'vehicles') await app.refreshVehicles();
      else if (app.view === 'devices') await app.refreshDevices();
      else {
        const keys = catalogKeyForListView(app.view);
        if (keys.length) await app.refreshCatalog(keys);
      }
      const photoWarning =
        created &&
        typeof created === 'object' &&
        'photoWarning' in created &&
        typeof (created as { photoWarning?: unknown }).photoWarning === 'string'
          ? (created as { photoWarning: string }).photoWarning
          : null;
      const importSummary =
        app.view === 'jobImport' &&
        created &&
        typeof created === 'object' &&
        'created' in created
          ? `Created ${Number((created as { created?: unknown }).created) || 0}` +
            `, failed ${Number((created as { failed?: unknown }).failed) || 0}.`
          : null;
      app.pushToast({
        tone: photoWarning ? 'warning' : 'success',
        title: listModel?.primaryLabel || 'Created',
        msg: photoWarning
          ? `Created, but photo failed: ${photoWarning}`
          : importSummary || 'Created successfully.',
      });
    } catch (e) {
      const quota = isQuotaExceededError(e);
      app.pushToast({
        tone: 'danger',
        title: 'Create failed',
        msg: quota
          ? `${formatQuotaError(e, t)} ${t('billing.quota.openBilling')}`
          : e instanceof Error
            ? e.message
            : 'Request failed',
      });
    }
  };

  const handleExport = async (type: string) => {
    if (!requireApi()) return;
    try {
      app.pushToast({
        tone: 'info',
        title: 'Export queued',
        msg: `Building ${type} file…`,
      });
      await api.exportAndDownload(type, 'csv');
      app.pushToast({
        tone: 'success',
        title: 'Export ready',
        msg: `${type} download started.`,
      });
    } catch (e) {
      app.pushToast({
        tone: 'danger',
        title: 'Export failed',
        msg: e instanceof Error ? e.message : 'Request failed',
      });
    }
  };

  const handleExportIftaQuarter = async () => {
    if (!requireApi()) return;
    const values = await app.openForm(editFormSpecs.exportIftaQuarter());
    if (!values) return;
    const year = Number(formString(values, 'year'));
    const quarter = Number(formString(values, 'quarter'));
    if (!Number.isFinite(year) || quarter < 1 || quarter > 4) {
      app.pushToast({
        tone: 'danger',
        title: 'Invalid quarter',
        msg: 'Choose a valid year and quarter.',
      });
      return;
    }
    const startMonth = (quarter - 1) * 3 + 1;
    const endMonth = startMonth + 2;
    const pad = (n: number) => String(n).padStart(2, '0');
    const periodStart = `${year}-${pad(startMonth)}-01`;
    const lastDay = new Date(year, endMonth, 0).getDate();
    const periodEnd = `${year}-${pad(endMonth)}-${pad(lastDay)}`;
    try {
      const created = await api.createComplianceFiling({
        periodStart,
        periodEnd,
        notes: `Q${quarter} ${year}`,
      });
      const id = String(created.id || '');
      if (!id) throw new Error('Filing missing id');
      const packaged = await api.packageComplianceFiling(id);
      await app.refreshCatalog(['complianceFilings', 'iftaCrossings']);
      setComplianceTab('filings');
      app.pushToast({
        tone: 'success',
        title: `Q${quarter} ${year}`,
        msg: 'Quarter package created. Download from Filings — mark submitted after you file outside Ostoul.',
      });
      if (packaged.downloadUrl) {
        await api.downloadComplianceFiling(id);
      }
    } catch (e) {
      app.pushToast({
        tone: 'danger',
        title: 'Package failed',
        msg: e instanceof Error ? e.message : 'Request failed',
      });
    }
  };

  const openSettings = async () => {
    const mapOpts = listMapStyleOptions().map((o) => ({
      value: o.id,
      label: t(`map.styles.${o.labelKey}`),
    }));
    let orgCurrency = getStoredCurrency();
    let orgName = currentOrg?.name || '';
    let mfaRequired = false;
    let mfaEnabled = false;
    let vapidPublicKey = '';
    try {
      const res = await api.listOrgs();
      const tid = app.apiUser?.tenantId;
      const match =
        res.items?.find((o) => o.id === tid) || res.items?.[0] || null;
      if (match) {
        orgName = match.name;
        orgCurrency = resolveOrgCurrency(match.currency);
        mfaRequired = Boolean(
          (match as { mfaRequired?: boolean }).mfaRequired,
        );
      }
    } catch {
      /* keep local cache */
    }
    try {
      const me = await api.me();
      mfaEnabled = Boolean(me.mfaEnabled);
      vapidPublicKey = me.vapidPublicKey || '';
    } catch {
      /* ignore */
    }
    const values = await app.openForm(
      editFormSpecs.appSettings({
        theme: app.theme,
        density: app.density,
        account: app.apiUserEmail || app.apiUser?.name || undefined,
        notifyEmail: app.notificationPrefs.email,
        emailProvider: app.notifyProviders.email,
        notifyWebPush: app.notificationPrefs.webpush,
        webPushProvider: app.notifyProviders.webpush,
        locale: getStoredLocale(),
        currency: orgCurrency,
        currencyOptions: currencySelectOptions(),
        mapStyle: readStoredMapStyleId(),
        mapStyleOptions: mapOpts,
        mfaEnabled,
        mfaRequired,
        canAdminMfaPolicy: allowAdmin,
      }),
    );
    if (!values) return;
    const theme = formString(values, 'theme');
    const density = formString(values, 'density');
    const locale = formString(values, 'locale');
    const currency = formString(values, 'currency');
    const mapStyle = formString(values, 'mapStyle');
    if (theme === 'light' || theme === 'dark') {
      app.setTheme(theme);
    }
    if (density === 'calm' || density === 'operational') {
      app.setDensity(density);
    }
    if (isCurrencyCode(currency)) {
      if (allowAdmin && orgName) {
        try {
          const mfaRequiredVal = formString(values, 'mfaRequired');
          const updated = await api.patchOrg({
            name: orgName,
            currency,
            ...(mfaRequiredVal === 'true' || mfaRequiredVal === 'false'
              ? { mfaRequired: mfaRequiredVal === 'true' }
              : {}),
          });
          const next = updated.currency || currency;
          commitOrgCurrency(isCurrencyCode(next) ? next : currency);
          setCurrentOrg((prev) =>
            prev
              ? { ...prev, currency: isCurrencyCode(next) ? next : currency }
              : prev,
          );
        } catch (e) {
          app.pushToast({
            tone: 'danger',
            title: 'Currency not saved',
            msg: e instanceof Error ? e.message : 'Request failed',
          });
          return;
        }
      } else if (allowAdmin) {
        commitOrgCurrency(currency);
      } else {
        // Viewers keep a local display preference until an admin sets org currency.
        setStoredCurrency(currency);
      }
    }
    if (
      mapStyle === 'bright' ||
      mapStyle === 'liberty' ||
      mapStyle === 'positron' ||
      mapStyle === 'dark' ||
      mapStyle === 'fiord' ||
      mapStyle === 'custom'
    ) {
      setStoredMapStyleId(mapStyle as MapStyleId);
    }
    if (isAppLocale(locale)) {
      try {
        await setAppLocale(locale);
        await api.patchLocale(locale).catch(() => undefined);
      } catch {
        /* ignore */
      }
    }
    const wantEmail = formString(values, 'notifyEmail') === 'on';
    const wantPush = formString(values, 'notifyWebPush') === 'on';
    const hadPush = app.notificationPrefs.webpush;
    if (
      wantEmail !== app.notificationPrefs.email ||
      wantPush !== hadPush
    ) {
      try {
        const prefs = await api.updateNotificationPrefs({
          email: wantEmail,
          webpush: wantPush,
        });
        app.setNotificationPrefs(prefs);
      } catch (e) {
        app.pushToast({
          tone: 'danger',
          title: 'Prefs not saved',
          msg: e instanceof Error ? e.message : 'Request failed',
        });
      }
    }
    if (wantPush && app.notifyProviders.webpush) {
      if (!webPushSupported()) {
        app.pushToast({
          tone: 'danger',
          title: t('forms.app-settings.fields.notifyWebPush'),
          msg: t('forms.app-settings.hint.notifyWebPushUnsupported'),
        });
      } else {
        try {
          await subscribeWebPush(vapidPublicKey);
        } catch (e) {
          app.pushToast({
            tone: 'danger',
            title: t('forms.app-settings.fields.notifyWebPush'),
            msg: e instanceof Error ? e.message : t('forms.app-settings.hint.notifyWebPushFailed'),
          });
        }
      }
    } else if (!wantPush && hadPush) {
      try {
        await unsubscribeWebPush();
      } catch {
        /* already unsubscribed */
      }
    }
    const currentPassword = formString(values, 'currentPassword');
    const newPassword = formString(values, 'newPassword');
    if (currentPassword || newPassword) {
      if (!currentPassword || !newPassword) {
        app.pushToast({
          tone: 'danger',
          title: t('auth.changePassword.title'),
          msg: t('auth.changePassword.bothRequired'),
        });
        return;
      }
      if (newPassword.length < 12) {
        app.pushToast({
          tone: 'danger',
          title: t('auth.changePassword.title'),
          msg: t('auth.passwordHint'),
        });
        return;
      }
      try {
        await api.changePassword({ currentPassword, newPassword });
        app.pushToast({
          tone: 'success',
          title: t('auth.changePassword.title'),
          msg: t('auth.changePassword.success'),
        });
      } catch (e) {
        app.pushToast({
          tone: 'danger',
          title: t('auth.changePassword.title'),
          msg: e instanceof ApiError ? e.message : t('auth.changePassword.failed'),
        });
        return;
      }
    }
    const mfaAction = formString(values, 'mfaAction');
    if (mfaAction === 'enroll') {
      try {
        const setup = await api.mfaTotpSetup();
        const code = await app.prompt({
          title: t('auth.mfa.enrollLead'),
          message: `${t('auth.mfa.scanOrEnter')}\n${setup.secret}`,
          placeholder: t('auth.mfa.code'),
          confirmLabel: t('auth.mfa.verify'),
        });
        if (!code) return;
        const confirmed = await api.mfaTotpConfirm(code.trim());
        const codes = confirmed.backupCodes?.join(', ') || '';
        app.pushToast({
          tone: 'success',
          title: t('auth.mfa.enabled'),
          msg: codes
            ? `${t('auth.mfa.backupHint')} ${codes}`
            : t('auth.mfa.enabled'),
        });
      } catch (e) {
        app.pushToast({
          tone: 'danger',
          title: t('auth.mfa.setupFailed'),
          msg: e instanceof Error ? e.message : t('auth.mfa.failed'),
        });
        return;
      }
    } else if (mfaAction === 'disable') {
      const password = formString(values, 'currentPassword');
      if (!password) {
        app.pushToast({
          tone: 'danger',
          title: t('auth.mfa.disableTitle'),
          msg: t('auth.mfa.disableNeedPassword'),
        });
        return;
      }
      try {
        await api.mfaTotpDisable({ password });
        app.pushToast({
          tone: 'success',
          title: t('auth.mfa.disabled'),
          msg: t('auth.mfa.disabledMsg'),
        });
      } catch (e) {
        app.pushToast({
          tone: 'danger',
          title: t('auth.mfa.disableTitle'),
          msg: e instanceof Error ? e.message : t('auth.mfa.failed'),
        });
        return;
      }
    }
    if (formString(values, 'action') === 'logout') {
      await app.logout();
      return;
    }
    app.pushToast({
      tone: 'success',
      title: 'Settings saved',
      msg: 'Preferences updated.',
    });
  };

  const openOrgProfile = async () => {
    if (!requireApi()) return;
    if (!allowAdmin) {
      app.pushToast({
        tone: 'danger',
        title: 'Not allowed',
        msg: 'Your role cannot create or modify this resource.',
      });
      return;
    }
    try {
      const res = await api.listOrgs();
      const tid = app.apiUser?.tenantId;
      const match =
        res.items?.find((o) => o.id === tid) ||
        (currentOrg ? { id: currentOrg.id, name: currentOrg.name, plan: currentOrg.plan } : null) ||
        res.items?.[0] ||
        null;
      if (!match) {
        app.pushToast({
          tone: 'info',
          title: 'No organizations',
          msg: 'Your user has no tenant memberships.',
        });
        return;
      }
      const brandingEnabled = (app.entitlements || []).includes('org_branding');
      const values = await app.openForm(
        editFormSpecs.orgProfile({
          name: match.name,
          plan: match.plan,
          orgId: match.id,
          reportHeader: match.reportHeader,
          reportFooter: match.reportFooter,
          hasLogo: !!match.hasLogo,
          brandingEnabled,
        }),
      );
      if (!values) return;
      const name = formString(values, 'name').trim();
      if (!name) return;
      const patchBody: {
        name: string;
        updateBranding?: boolean;
        reportHeader?: string;
        reportFooter?: string;
      } = { name };
      if (brandingEnabled) {
        patchBody.updateBranding = true;
        patchBody.reportHeader = formString(values, 'reportHeader');
        patchBody.reportFooter = formString(values, 'reportFooter');
      }
      const updated = await api.patchOrg(patchBody);
      if (brandingEnabled) {
        const clearLogo = formString(values, 'clearLogo') === 'clear';
        const logo = formFile(values, 'logo');
        if (clearLogo) {
          await api.deleteOrgLogo();
        } else if (logo) {
          await api.uploadOrgLogo(logo);
        }
      }
      setCurrentOrg({
        id: updated.id,
        name: updated.name,
        plan: updated.plan ?? match.plan,
      });
      app.pushToast({
        tone: 'success',
        title: 'Organization updated',
        msg: brandingEnabled
          ? 'Organization profile and branding saved.'
          : 'Organization profile saved.',
      });
    } catch (e) {
      app.pushToast({
        tone: 'danger',
        title: 'Update failed',
        msg: e instanceof ApiError ? e.message : e instanceof Error ? e.message : 'Request failed',
      });
    }
  };

  const openOrgSwitcher = async () => {
    if (!requireApi()) return;
    try {
      const res = await api.listOrgs();
      const items = res.items || [];
      if (items.length === 0) {
        app.pushToast({
          tone: 'info',
          title: 'No organizations',
          msg: 'Your user has no tenant memberships.',
        });
        return;
      }
      const current =
        app.apiUser?.tenantId ||
        items.find((o) => o.id === app.apiUser?.tenantId)?.id ||
        items[0]!.id;
      const values = await app.openForm(
        editFormSpecs.switchOrg({
          orgId: current,
          options: items.map((o) => ({
            value: o.id,
            label: `${o.name}${o.plan ? ` · ${o.plan}` : ''}${o.role ? ` (${o.role})` : ''}`,
          })),
        }),
      );
      if (!values) return;
      const orgId = formString(values, 'orgId');
      if (!orgId || orgId === current) return;
      await app.switchOrg(orgId);
      const picked = items.find((o) => o.id === orgId);
      if (picked) {
        setCurrentOrg({
          id: picked.id,
          name: picked.name,
          plan: picked.plan,
        });
      }
    } catch (e) {
      app.pushToast({
        tone: 'danger',
        title: 'Org list failed',
        msg: e instanceof Error ? e.message : 'Request failed',
      });
    }
  };

  let content: ReactNode = null;

  if (app.view === 'overview') {
    const hasAnalytics = (app.entitlements || []).includes('analytics');
    const stats = hasAnalytics ? app.overviewStatCards : [];
    const useLiveCharts = hasAnalytics && overviewCharts.loaded && app.apiConnected;
    const recent = useLiveCharts
      ? overviewCharts.recentAlerts
      : app.alertsFull.slice(0, 8).map((a) => ({
          id: a.id,
          sev: a.sev,
          type: a.type,
          plate: a.plate,
          city: a.city,
          driver: a.driver,
          ago: a.time,
        }));
    const activeFromApi = useLiveCharts
      ? overviewCharts.activeTrips.map((t) => ({
          ...t,
          route: `${t.from} → ${t.to}`,
          onSelect: t.id
            ? () =>
                app.openTrip({
                  id: t.id!,
                  plate: t.plate,
                  driver: t.driver,
                  from: t.from,
                  to: t.to,
                  start: '',
                  dist: t.dist,
                  dur: t.dur,
                  maxSpeed: '—',
                  harsh: 0,
                  status: 'active',
                })
            : undefined,
        }))
      : hasAnalytics
        ? app.trips
            .filter((t) => t.status === 'active')
            .slice(0, 6)
            .map((t) => ({
              plate: t.plate,
              driver: t.driver,
              from: t.from,
              to: t.to,
              dist: t.dist,
              dur: t.dur,
              route: `${t.from} → ${t.to}`,
              onSelect: () => app.openTrip(t),
            }))
        : [];
    const statusSegments = hasAnalytics ? fleetStatusSegments(app.vehicles) : [];
    const dist24 = app.overviewStats?.distanceKm24h ?? 0;
    const trend = useLiveCharts ? overviewCharts.trend : [0];
    const trendSum = trend.reduce((a, b) => a + b, 0);
    const vehiclesInFleet = fleetSize(app.vehicles);
    const unpaired = unpairedDeviceCount(app.devices);
    const offlineFleet =
      statusSegments.find((s) => s.label.toLowerCase() === 'offline')?.count ?? 0;
    const unreadInbox = inboxRows.filter((m) => !m.readAt).length;
    const statNav = [
      () => app.navigate('map'),
      () => app.navigate('trips'),
      () => app.navigate('alerts'),
      () => app.navigate('trips'),
    ];
    const statsWithNav = stats.map((s, i) => ({
      ...s,
      onClick: statNav[i],
    }));
    const half = Math.max(1, Math.floor(trend.length / 2));
    const firstHalf = trend.slice(0, half).reduce((a, b) => a + b, 0);
    const secondHalf = trend.slice(half).reduce((a, b) => a + b, 0);
    const deltaPct =
      firstHalf > 0 ? Math.round(((secondHalf - firstHalf) / firstHalf) * 100) : undefined;
    const trendMeta =
      trend.length > 1
        ? {
            deltaPct,
            min: Math.min(...trend),
            max: Math.max(...trend),
            latest: trend[trend.length - 1],
          }
        : undefined;
    const pulse = {
      openAlerts: notifCount,
      exceptions: exceptionRows.length,
      unreadInbox,
      offline: offlineFleet,
      lateStops: lateStopCount,
    };
    const actionQueue: OverviewActionItem[] = [];
    const seenAction = new Set<string>();
    for (const a of app.alertsFull.filter((x) => x.status === 'active' && !x.assigned)) {
      if (seenAction.has(`alert-${a.id}`)) continue;
      seenAction.add(`alert-${a.id}`);
      const rank = a.sev === 'critical' ? 0 : a.sev === 'warning' ? 1 : 2;
      actionQueue.push({
        id: `alert-${a.id}`,
        kind: 'alert',
        severity: actionSeverityFromRank(rank),
        title: a.type,
        subtitle: `${a.plate} · ${a.driver}`,
        actionHint: t('alerts.stats.assignHint'),
        onSelect: () => app.openAlert(a),
      });
      if (actionQueue.filter((x) => x.kind === 'alert').length >= 3) break;
    }
    for (const e of [...exceptionRows].sort(
      (a, b) => exceptionSeverityRank(a.severity) - exceptionSeverityRank(b.severity),
    )) {
      if (seenAction.has(`ex-${e.id}`)) continue;
      seenAction.add(`ex-${e.id}`);
      actionQueue.push({
        id: `ex-${e.id}`,
        kind: 'exception',
        severity: actionSeverityFromRank(exceptionSeverityRank(e.severity)),
        title: e.title,
        subtitle: e.detail,
        actionHint: exceptionActionHint(e.kind, t),
        onSelect: () => {
          if (e.jobId) {
            setSelectedJobId(e.jobId);
            app.openJob(e.jobId);
            return;
          }
          if (e.alertId) {
            const alert = app.alertsFull.find((x) => x.id === e.alertId);
            if (alert) {
              app.openAlert(alert);
              return;
            }
          }
          app.navigate('exceptions');
        },
      });
      if (actionQueue.filter((x) => x.kind === 'exception').length >= 3) break;
    }
    for (const m of inboxRows.filter((row) => !row.readAt && row.direction === 'from_driver')) {
      if (seenAction.has(`inbox-${m.id}`)) continue;
      seenAction.add(`inbox-${m.id}`);
      actionQueue.push({
        id: `inbox-${m.id}`,
        kind: 'inbox',
        severity: 'warning',
        title: m.driverName
          ? `${t('inbox.fromDriver')} · ${m.driverName}`
          : t('inbox.fromDriver'),
        subtitle: m.body.length > 96 ? `${m.body.slice(0, 96)}…` : m.body,
        actionHint: m.jobId ? t('inbox.action.openJob') : t('inbox.action.reviewInbound'),
        onSelect: () => {
          if (m.jobId) {
            setSelectedJobId(m.jobId);
            app.openJob(m.jobId);
            return;
          }
          app.navigate('inbox');
        },
      });
      if (actionQueue.filter((x) => x.kind === 'inbox').length >= 2) break;
    }
    const actionQueueSorted = actionQueue
      .sort((a, b) => {
        const rank = { critical: 0, warning: 1, info: 2 };
        return rank[a.severity] - rank[b.severity];
      })
      .slice(0, 6);
    const stamp = latestRecordedAt(app.vehicles) ?? coreLoadedAt ?? undefined;
    const upd = overviewUpdated(stamp);
    const updatedLabel =
      upd.kind === 'justNow'
        ? t('overview.updatedJustNow')
        : upd.kind === 'minutes'
          ? t('overview.updatedMinutesAgo', { count: upd.minutes })
          : upd.kind === 'hours'
            ? t('overview.updatedHoursAgo', { count: upd.hours })
            : upd.kind === 'at'
              ? t('overview.updatedAt', { at: upd.at })
              : t('overview.updatedUnknown');
    content = (
      <OverviewView
        stats={statsWithNav}
        trend={trend}
        statusSegments={statusSegments}
        vehicles={app.vehicles}
        activeTrips={activeFromApi}
        actionQueue={actionQueueSorted}
        pulse={pulse}
        trendMeta={trendMeta}
        analyticsPlanRequired={!hasAnalytics}
        onOpenBilling={() => app.navigate('billing')}
        onboardingBanner={
          onboardingTotal > 0
            ? {
                completed: onboardingCompleted,
                total: onboardingTotal,
                ready: onboardingReady,
                percentComplete: onboardingSummary?.percentComplete,
              }
            : null
        }
        onOpenOnboarding={() => app.navigate('onboarding')}
        dueSoon={{
          workOrders: (() => {
            const pm = app.catalog.maintenancePmDueSummary;
            if (pm && (app.entitlements || []).includes('maintenance_depth')) {
              return pm.overdue + pm.dueSoon;
            }
            return app.catalog.maintenance.filter(
              (w) => w.status === 'due-soon' || w.status === 'overdue',
            ).length;
          })(),
          complianceDocs: app.catalog.complianceDocs.filter(
            (d) => d.status === 'expiring' || d.status === 'expired',
          ).length,
        }}
        onOpenMaintenance={() =>
          app.navigate(
            (app.entitlements || []).includes('maintenance_depth')
              ? 'maintenancePmDue'
              : 'maintenance',
          )
        }
        onOpenCompliance={() => app.navigate('compliance')}
        activeJobs={
          overviewCharts.loaded && app.apiConnected
            ? overviewCharts.activeJobs.map((j) => ({
                ...j,
                onSelect: () => {
                  setSelectedJobId(j.id);
                  app.openJob(j.id);
                },
              }))
            : []
        }
        recentAlerts={recent}
        subtitle={
          app.apiConnected
            ? unpaired > 0
              ? t('overview.subtitleLiveUnpaired', {
                  timezone: ORG_TIMEZONE,
                  updated: updatedLabel,
                  count: vehiclesInFleet,
                  unpaired,
                })
              : t('overview.subtitleLive', {
                  timezone: ORG_TIMEZONE,
                  updated: updatedLabel,
                  count: vehiclesInFleet,
                })
            : t('overview.subtitleOffline')
        }
        mapFooter={
          app.apiConnected
            ? t('overview.mapFooterLive')
            : t('overview.mapFooterOffline')
        }
        trendTitle={t('overview.trendTitleDistance')}
        trendCaption={t('overview.trendCaptionDistance')}
        trendValue={trendSum > 0 ? trendSum.toFixed(0) : dist24.toFixed(0)}
        trendAxis={overviewCharts.trendAxis}
        quickActions={
          allowWrite
            ? [
                {
                  label: t('overview.qa.newJob'),
                  icon: 'file-text',
                  onSelect: () =>
                    void (async () => {
                      if (!requireApi()) return;
                      try {
                        const created = await runCreateFlow(
                          'jobs',
                          app.apiConnected,
                          app.openForm,
                        );
                        if (created === null) return;
                        app.pushToast({
                          tone: 'success',
                          title: 'Job created',
                          msg: 'Ready to assign.',
                        });
                        app.navigate('jobs');
                      } catch (e) {
                        app.pushToast({
                          tone: 'danger',
                          title: 'Create failed',
                          msg: e instanceof Error ? e.message : 'Request failed',
                        });
                      }
                    })(),
                },
                {
                  label: t('overview.qa.viewExceptions'),
                  icon: 'octagon-alert',
                  onSelect: () => app.navigate('exceptions'),
                },
                {
                  label: t('overview.qa.openMap'),
                  icon: 'map',
                  onSelect: () => app.navigate('map'),
                },
                {
                  label: t('overview.qa.exportReport'),
                  icon: 'download',
                  onSelect: () => void handleExport('overview'),
                },
              ]
            : [
                {
                  label: t('overview.qa.openMap'),
                  icon: 'map',
                  onSelect: () => app.navigate('map'),
                },
                {
                  label: t('overview.qa.exportReport'),
                  icon: 'download',
                  onSelect: () => void handleExport('overview'),
                },
              ]
        }
        onOpenMap={() => app.navigate('map')}
        onOpenTrips={() => app.navigate('trips')}
        onOpenJobs={() => app.navigate('jobs')}
        onOpenAlerts={() => app.navigate('alerts')}
        onOpenExceptions={() => app.navigate('exceptions')}
        onOpenInbox={() => app.navigate('inbox')}
        onOpenReliability={() => app.navigate('reliability')}
        onOpenReportingHub={hasAnalytics ? () => app.navigate('reports') : undefined}
        hubSpendSummary={
          hasAnalytics && overviewHubSummary
            ? {
                totalCostMad: overviewHubSummary.totalCostMad,
                fuelCostMad: overviewHubSummary.fuel.costMad,
                maintenanceCostMad: overviewHubSummary.maintenance?.totalMad,
                currency: overviewHubSummary.currency,
                source: overviewHubSummary.source,
                periodStart: overviewHubSummary.periodStart,
                periodEnd: overviewHubSummary.periodEnd,
              }
            : null
        }
        onOpenAlert={(a) => {
          const byId = a.id
            ? app.alertsFull.find((x) => x.id === a.id)
            : undefined;
          const match =
            byId ||
            app.alertsFull.find(
              (x) => x.type === a.type && x.plate === a.plate,
            );
          if (match) {
            app.openAlert(match);
            return;
          }
          app.navigate('alerts');
        }}
        onVehicleSelect={(v) => app.openVehicle(v)}
      />
    );
  } else if (app.view === 'map') {
    const mapJobOverlay =
      selectedJobId &&
      jobDetail &&
      String(jobDetail.id) === selectedJobId
        ? (() => {
            const rawStops = Array.isArray(jobDetail.stops) ? jobDetail.stops : [];
            const stops = rawStops
              .map((s, i) => {
                if (!s || typeof s !== 'object') return null;
                const row = s as Record<string, unknown>;
                const lat = Number(row.lat);
                const lng = Number(row.lng);
                if (!Number.isFinite(lat) || !Number.isFinite(lng) || (lat === 0 && lng === 0)) {
                  return null;
                }
                return {
                  lat,
                  lng,
                  kind: String(row.kind || ''),
                  seq: Number(row.seq ?? i),
                };
              })
              .filter(Boolean) as Array<{
              lat: number;
              lng: number;
              kind?: string;
              seq?: number;
            }>;
            const next = rawStops.find(
              (s) =>
                s &&
                typeof s === 'object' &&
                ['pending', 'en_route', 'arrived'].includes(
                  String((s as { status?: string }).status),
                ),
            ) as { etaAt?: string } | undefined;
            return {
              stops,
              geometry: jobRouteGeometry ?? undefined,
              etaLabel: next?.etaAt
                ? new Date(String(next.etaAt)).toLocaleString()
                : undefined,
            };
          })()
        : null;
    content = (
      <MapView
        query={app.mapQuery}
        onQueryChange={app.setMapQuery}
        statusChips={mapChips}
        vehicles={mapList}
        onVehicleSelect={(v) => {
          app.setSelected(v.id);
          app.openVehicle(v);
        }}
        mapCount={mapList.length}
        listOpen={app.listOpen}
        onToggleList={app.toggleListOpen}
        selectedId={app.selected}
        heatmap={app.heatmap}
        follow={app.follow}
        cluster={app.cluster}
        onFit={() =>
          app.pushToast({
            tone: 'info',
            title: isDriverRole(userRoles) ? t('map.fitView') : t('map.fitToFleet'),
            msg: isDriverRole(userRoles)
              ? t('map.assigned', { count: mapList.length })
              : `${mapList.length} vehicle${mapList.length === 1 ? '' : 's'} in view`,
          })
        }
        onToggleHeatmap={app.toggleHeatmap}
        onToggleCluster={app.toggleCluster}
        onToggleFollow={app.toggleFollow}
        groupLabel={
          app.mapGroup === 'all' ? t('map.groupAll') : app.mapGroup
        }
        timeLabel={
          app.mapTimeWindow === '15m' ? t('map.time15m') : t('map.anyTime')
        }
        onGroupFilter={() => {
          const opts = mapGroupOptions;
          const i = opts.indexOf(app.mapGroup);
          const next = opts[(i + 1) % opts.length] ?? 'all';
          app.setMapGroup(next);
        }}
        onTimeFilter={() => app.cycleMapTimeWindow()}
        legend={legend}
        jobOverlay={mapJobOverlay}
        depotEtaLabel={depotEtaLabel}
        driverPersona={isDriverRole(userRoles)}
        onOpenReliability={() => app.navigate('reliability')}
      />
    );
  } else if (app.view === 'alerts') {
    const alertsNeedPlan = !(app.entitlements || []).includes('alerts');
    content = (
      <AlertsView
        planRequired={alertsNeedPlan}
        onOpenBilling={() => app.navigate('billing')}
        alertView={app.alertView}
        onAlertViewChange={app.setAlertView}
        tabs={alertTabs}
        rows={alertRows}
        rules={app.alertRules.map((r) => ({
          rule: r,
          onToggle: () => app.toggleRule(r.name),
          onDelete:
            allowWrite && r.id
              ? () => {
                  void (async () => {
                    const ok = await app.confirm({
                      title: 'Delete alert rule',
                      message: `Delete alert rule “${r.name}”?`,
                      confirmLabel: 'Delete',
                      danger: true,
                    });
                    if (!ok) return;
                    app.deleteRule(r.id!);
                  })();
                }
              : undefined,
          onEdit:
            allowWrite && r.id
              ? () =>
                  void (async () => {
                    const values = await app.openForm(
                      editFormSpecs.editAlertRule({
                        name: r.name,
                        ruleType: r.ruleType || 'overspeed',
                        threshold: String(r.threshold ?? 120),
                        active: r.active,
                      }),
                    );
                    if (!values) return;
                    try {
                      await api.updateAlertRule(r.id!, {
                        name: formString(values, 'name'),
                        ruleType: formString(values, 'ruleType') || 'overspeed',
                        threshold: Number(formString(values, 'threshold')) || 120,
                        active: formString(values, 'active') === 'true',
                      });
                      await app.refreshAlerts();
                      app.pushToast({
                        tone: 'success',
                        title: 'Rule updated',
                        msg: formString(values, 'name') || r.name,
                      });
                    } catch (e) {
                      app.pushToast({
                        tone: 'danger',
                        title: 'Update failed',
                        msg: e instanceof Error ? e.message : 'Request failed',
                      });
                    }
                  })()
              : undefined,
        }))}
        query={app.alertQuery}
        onQueryChange={app.setAlertQuery}
        selectedCount={app.alertSel.length}
        bulkVisible={app.alertSel.length > 0}
        onAckSelected={app.ackSel}
        onResolveSelected={app.resolveSel}
        onClearSelection={() => app.setAlertSel([])}
        onToggleAll={() => {
          void (async () => {
            const matchTotal = app.listTotal || alertIds.length;
            const fullySelected =
              matchTotal > 0 && app.alertSel.length >= matchTotal;
            if (fullySelected) {
              app.setAlertSel([]);
              return;
            }
            try {
              const plates: Record<string, string> = {};
              for (const v of app.vehicles) plates[v.id] = v.plate;
              const pageSize = Math.min(Math.max(matchTotal, 1), 2000);
              const tab = app.alertTab;
              const res = await loadAlertsFromApi(plates, {
                page: 1,
                pageSize,
                status:
                  tab === 'active' || tab === 'acknowledged' || tab === 'resolved'
                    ? tab
                    : undefined,
              });
              const q = (app.alertQuery || '').toLowerCase().trim();
              let visible = res.items;
              if (app.alertSeverity !== 'all') {
                visible = visible.filter((a) => a.sev === app.alertSeverity);
              }
              if (app.alertType && app.alertType !== 'all') {
                visible = visible.filter((a) => a.type === app.alertType);
              }
              if (q) {
                visible = visible.filter((a) =>
                  `${a.type} ${a.plate} ${a.driver} ${a.city} ${a.id}`
                    .toLowerCase()
                    .includes(q),
                );
              }
              app.setAlertSel(visible.map((a) => a.id));
            } catch (e) {
              app.pushToast({
                tone: 'danger',
                title: 'Select all failed',
                msg: e instanceof Error ? e.message : 'Request failed',
              });
            }
          })();
        }}
        allSelected={
          (app.listTotal || alertIds.length) > 0 &&
          app.alertSel.length >= (app.listTotal || alertIds.length)
        }
        someSelected={
          app.alertSel.length > 0 &&
          app.alertSel.length < (app.listTotal || alertIds.length)
        }
        onExport={() => void handleExport('alerts')}
        onNewRule={
          allowWrite
            ? () =>
                void runMutation(
                  'Alert rule created',
                  () => runCreateFlow('alert-rule', app.apiConnected, app.openForm),
                  () => app.refreshAlerts(),
                )
            : undefined
        }
        severityFilter={app.alertSeverity}
        typeFilter={app.alertType}
        severityOptions={alertSeverityOptions}
        typeOptions={alertTypeOptions}
        onSeverityChange={app.setAlertSeverity}
        onTypeChange={app.setAlertType}
        autoRefresh={app.alertAutoRefresh}
        onAutoRefreshChange={app.setAlertAutoRefresh}
        empty={app.alertTab !== 'rules' && alertRows.length === 0}
        page={app.listPage}
        pageSize={app.listPageSize}
        total={app.listTotal || alertRows.length}
        onPageChange={app.setListPage}
        onPageSizeChange={app.setListPageSize}
      />
    );
  } else if (app.view === 'jobs') {
    const q = jobQuery.trim().toLowerCase();
    const filtered = q
      ? jobRows.filter((j) =>
          [j.reference, j.customerName, j.vehiclePlate, j.driverName, j.status]
            .filter(Boolean)
            .join(' ')
            .toLowerCase()
            .includes(q),
        )
      : jobRows;
    content = (
      <JobsView
        persona={isDriverRole(userRoles) ? 'driver' : 'dispatcher'}
        rows={filtered}
        loading={jobsLoading}
        planRequired={jobsPlanRequired || !(app.entitlements || []).includes('dispatch')}
        onOpenBilling={() => app.navigate('billing')}
        statusFilter={jobStatusFilter}
        onStatusFilter={setJobStatusFilter}
        query={jobQuery}
        onQueryChange={setJobQuery}
        allowWrite={allowWrite && !isDriverRole(userRoles)}
        onCreate={
          allowWrite && !isDriverRole(userRoles)
            ? () => {
                setJobEditorError(null);
                app.navigate('jobEditor');
              }
            : undefined
        }
        onOpenJob={(id) => {
          setSelectedJobId(id);
          app.openJob(id);
        }}
      />
    );
  } else if (app.view === 'jobEditor') {
    const editId = app.detail?.id ? String(app.detail.id) : undefined;
    const vehicleOptions = app.vehicles.map((v) => ({
      id: v.id,
      label: v.plate ? `${v.plate}${v.model ? ` · ${v.model}` : ''}` : v.id,
    }));
    const driverOptions = (app.catalog.drivers || []).map((d) => ({
      id: d.id,
      label: d.name || d.id,
    }));
    const vehicleDriverById: Record<string, string> = {};
    for (const v of app.vehicles) {
      if (v.driverId) vehicleDriverById[v.id] = v.driverId;
    }
    content = (
      <JobEditorView
        mode={editId ? 'edit' : 'create'}
        jobId={editId}
        initial={editId ? jobEditorInitial : null}
        loading={Boolean(editId && jobEditorLoading)}
        busy={jobEditorBusy}
        error={jobEditorError}
        vehicles={vehicleOptions}
        drivers={driverOptions}
        vehicleDriverById={vehicleDriverById}
        onCancel={() => {
          if (editId) {
            setSelectedJobId(editId);
            app.openJob(editId);
          } else {
            app.navigate('jobs');
          }
        }}
        onSave={async (payload) => {
          setJobEditorBusy(true);
          setJobEditorError(null);
          try {
            const stopBodies = payload.stops
              .filter(
                (s) =>
                  s.lat != null &&
                  s.lng != null &&
                  Number.isFinite(s.lat) &&
                  Number.isFinite(s.lng),
              )
              .map((s) => ({
                kind: s.kind,
                address: s.address || undefined,
                lat: s.lat!,
                lng: s.lng!,
              }));
            if (!editId) {
              if (payload.vehicleId && payload.driverId) {
                const preview = await api.canAssign(
                  payload.vehicleId,
                  payload.driverId,
                );
                if (!preview.ok) {
                  setJobBlockers(mapAssignmentBlockers(preview.blockers));
                  throw new Error(
                    String(
                      preview.blockers?.[0]?.message ||
                        preview.blockers?.[0]?.code ||
                        t('jobs.editor.assignBlocked'),
                    ),
                  );
                }
              }
              const created = await api.createJob({
                reference: payload.reference || undefined,
                customerName: payload.customerName,
                priority: payload.priority || 'Medium',
                notes: payload.notes || undefined,
                vehicleId: payload.vehicleId || undefined,
                driverId: payload.driverId || undefined,
                stops: stopBodies,
              });
              const newId = String(created.id || '');
              app.pushToast({ tone: 'success', title: t('jobs.editor.created'), msg: '' });
              await refreshJobs();
              if (newId) {
                setSelectedJobId(newId);
                app.openJob(newId);
              } else {
                app.navigate('jobs');
              }
              return;
            }

            await api.updateJob(editId, {
              reference: payload.reference || undefined,
              customerName: payload.customerName,
              priority: payload.priority || 'Medium',
              notes: payload.notes || '',
            });

            const prevVehicle = jobEditorInitial?.vehicleId || '';
            const prevDriver = jobEditorInitial?.driverId || '';
            if (
              payload.vehicleId &&
              payload.driverId &&
              (payload.vehicleId !== prevVehicle || payload.driverId !== prevDriver)
            ) {
              try {
                const preview = await api.canAssign(
                  payload.vehicleId,
                  payload.driverId,
                  editId,
                );
                if (!preview.ok) {
                  setJobBlockers(mapAssignmentBlockers(preview.blockers));
                  throw new Error(
                    String(
                      preview.blockers?.[0]?.message ||
                        preview.blockers?.[0]?.code ||
                        t('jobs.editor.assignBlocked'),
                    ),
                  );
                }
                const res = await api.assignJob(editId, {
                  vehicleId: payload.vehicleId,
                  driverId: payload.driverId,
                });
                setJobBlockers(mapAssignmentBlockers(res.blockers));
              } catch (e) {
                throw e instanceof Error
                  ? e
                  : new Error(t('jobs.editor.assignBlocked'));
              }
            }

            const existing = (jobEditorInitial?.stops || []).filter((s) => s.id);
            const existingIds = new Set(existing.map((s) => s.id!));
            const nextIds: string[] = [];

            for (const s of payload.stops) {
              if (s.lat == null || s.lng == null || !Number.isFinite(s.lat) || !Number.isFinite(s.lng)) {
                continue;
              }
              const editable =
                !s.status || s.status === 'pending' || s.status === '';
              if (s.id && existingIds.has(s.id)) {
                if (editable) {
                  await api.updateJobStop(editId, s.id, {
                    kind: s.kind,
                    address: s.address || undefined,
                    lat: s.lat,
                    lng: s.lng,
                  });
                }
                nextIds.push(s.id);
              } else if (editable) {
                const createdStop = await api.addJobStop(editId, {
                  kind: s.kind,
                  address: s.address || undefined,
                  lat: s.lat,
                  lng: s.lng,
                });
                const sid = String(createdStop.id || '');
                if (sid) nextIds.push(sid);
              }
            }

            for (const old of existing) {
              const st = (old.status || 'pending').toLowerCase();
              const removable = st === 'pending' || st === '';
              if (removable && old.id && !nextIds.includes(old.id)) {
                await api.deleteJobStop(editId, old.id);
              }
            }

            if (nextIds.length > 0) {
              try {
                await api.reorderJobStops(editId, nextIds);
              } catch {
                // Order best-effort; header/stop mutations already applied.
              }
            }

            app.pushToast({ tone: 'success', title: t('jobs.editor.updated'), msg: '' });
            await refreshJobs();
            setSelectedJobId(editId);
            await loadJobDetail(editId);
            app.openJob(editId);
          } catch (e) {
            setJobEditorError(e instanceof Error ? e.message : t('jobs.editor.saveFailed'));
          } finally {
            setJobEditorBusy(false);
          }
        }}
      />
    );
  } else if (app.view === 'jobTemplateEditor') {
    const editId = app.detail?.id ? String(app.detail.id) : undefined;
    const branchOptions = (app.catalog.branches || []).map((b) => ({
      id: b.id,
      label: b.code ? `${b.name} · ${b.code}` : b.name || b.id,
    }));
    content = (
      <JobTemplateEditorView
        mode={editId ? 'edit' : 'create'}
        templateId={editId}
        initial={editId ? templateEditorInitial : null}
        loading={Boolean(editId && templateEditorLoading)}
        busy={templateEditorBusy}
        error={templateEditorError}
        branches={branchOptions}
        onCancel={() => app.navigate('jobTemplates')}
        onSave={async (payload) => {
          setTemplateEditorBusy(true);
          setTemplateEditorError(null);
          try {
            const stopBodies = payload.stops
              .filter(
                (s) =>
                  s.lat != null &&
                  s.lng != null &&
                  Number.isFinite(s.lat) &&
                  Number.isFinite(s.lng),
              )
              .map((s, idx) => ({
                seq: idx + 1,
                kind: s.kind,
                address: s.address || undefined,
                lat: s.lat!,
                lng: s.lng!,
              }));
            if (!editId) {
              await api.createJobTemplate({
                name: payload.name,
                customerName: payload.customerName || undefined,
                priority: payload.priority || 'Medium',
                notes: payload.notes || undefined,
                branchId: payload.branchId || undefined,
                requiredPayloadKg: payload.requiredPayloadKg,
                requiredLicenseClass: payload.requiredLicenseClass || undefined,
                stops: stopBodies,
                active: payload.active,
              });
              app.pushToast({
                tone: 'success',
                title: t('jobTemplates.editor.created'),
                msg: payload.name,
              });
            } else {
              await api.patchJobTemplate(editId, {
                name: payload.name,
                customerName: payload.customerName || undefined,
                priority: payload.priority || 'Medium',
                notes: payload.notes || undefined,
                branchId: payload.branchId || undefined,
                requiredPayloadKg: payload.requiredPayloadKg,
                requiredLicenseClass: payload.requiredLicenseClass || undefined,
                stops: stopBodies,
                active: payload.active,
              });
              app.pushToast({
                tone: 'success',
                title: t('jobTemplates.editor.updated'),
                msg: payload.name,
              });
            }
            await app.refreshCatalog(['jobTemplates']);
            app.navigate('jobTemplates');
          } catch (e) {
            setTemplateEditorError(
              e instanceof Error ? e.message : t('jobTemplates.editor.saveFailed'),
            );
          } finally {
            setTemplateEditorBusy(false);
          }
        }}
      />
    );
  } else if (app.view === 'dispatchSettings') {
    content = (
      <DispatchSettingsView
        initial={dispatchSettings}
        loading={dispatchSettingsLoading}
        busy={dispatchSettingsBusy}
        error={dispatchSettingsError}
        allowWrite={allowWrite}
        onSave={async (payload) => {
          setDispatchSettingsBusy(true);
          setDispatchSettingsError(null);
          try {
            const res = await api.patchDispatchSettings(payload);
            setDispatchSettings({
              detourAlertEnabled: Boolean(res.detourAlertEnabled ?? payload.detourAlertEnabled),
              detourCorridorRadiusM:
                Number(res.detourCorridorRadiusM ?? payload.detourCorridorRadiusM) || 300,
              detourMinMinutes:
                Number(res.detourMinMinutes ?? payload.detourMinMinutes) || 5,
              routeCostPerKm: Number(res.routeCostPerKm ?? payload.routeCostPerKm) || 0,
            });
            app.pushToast({
              tone: 'success',
              title: t('dispatchSettings.saved'),
              msg: '',
            });
          } catch (e) {
            setDispatchSettingsError(
              e instanceof Error ? e.message : t('dispatchSettings.saveFailed'),
            );
          } finally {
            setDispatchSettingsBusy(false);
          }
        }}
      />
    );
  } else if (app.view === 'job' && (jobDetailLoading || !jobDetail)) {
    content = (
      <div style={{ padding: 24, color: 'var(--muted)', fontSize: 13 }}>
        {jobDetailLoading ? 'Loading job…' : 'Select a job from the list.'}
      </div>
    );
  } else if (app.view === 'job' && jobDetail) {
    const stops = Array.isArray(jobDetail.stops)
      ? (jobDetail.stops as Array<Record<string, unknown>>).map((s) => ({
          id: String(s.id || ''),
          seq: Number(s.seq || 0),
          kind: String(s.kind || ''),
          address: String(s.address || ''),
          status: String(s.status || ''),
          etaAt: s.etaAt ? String(s.etaAt) : undefined,
          windowEnd: s.windowEnd ? String(s.windowEnd) : undefined,
          lat: (() => {
            const n = Number(s.lat);
            return Number.isFinite(n) ? n : undefined;
          })(),
          lng: (() => {
            const n = Number(s.lng);
            return Number.isFinite(n) ? n : undefined;
          })(),
          hasPod: Boolean(s.pod),
          photoUrl:
            s.pod && typeof s.pod === 'object' && (s.pod as { photoUrl?: string }).photoUrl
              ? String((s.pod as { photoUrl?: string }).photoUrl)
              : undefined,
          signatureUrl:
            s.pod &&
            typeof s.pod === 'object' &&
            (s.pod as { signatureUrl?: string }).signatureUrl
              ? String((s.pod as { signatureUrl?: string }).signatureUrl)
              : undefined,
        }))
      : [];
    const assigneeVehicle = jobDetail.vehicleId
      ? app.vehicles.find((v) => v.id === String(jobDetail.vehicleId))
      : undefined;
    const assigneeLocation =
      assigneeVehicle &&
      assigneeVehicle.lat != null &&
      assigneeVehicle.lng != null &&
      Number.isFinite(assigneeVehicle.lat) &&
      Number.isFinite(assigneeVehicle.lng)
        ? {
            plate: assigneeVehicle.plate || String(jobDetail.vehiclePlate || ''),
            lat: assigneeVehicle.lat,
            lng: assigneeVehicle.lng,
            color: statusMeta(assigneeVehicle.status).color,
            updated: assigneeVehicle.updated || undefined,
          }
        : null;
    content = (
      <JobDetailView
        job={{
          id: String(jobDetail.id || ''),
          reference: String(jobDetail.reference || ''),
          customerName: String(jobDetail.customerName || ''),
          priority: String(jobDetail.priority || ''),
          status: String(jobDetail.status || ''),
          vehicleId: jobDetail.vehicleId ? String(jobDetail.vehicleId) : undefined,
          driverId: jobDetail.driverId ? String(jobDetail.driverId) : undefined,
          vehiclePlate: jobDetail.vehiclePlate
            ? String(jobDetail.vehiclePlate)
            : undefined,
          driverName: jobDetail.driverName ? String(jobDetail.driverName) : undefined,
          notes: jobDetail.notes ? String(jobDetail.notes) : undefined,
          assetId: jobDetail.assetId ? String(jobDetail.assetId) : undefined,
        }}
        stops={stops}
        timeline={jobTimeline}
        messages={jobMessages}
        blockers={jobBlockers}
        onOpenBlockingWorkOrder={(workOrderId) => {
          app.navigate('maintenance');
          app.setListQuery(workOrderId);
        }}
        assigneeLocation={assigneeLocation}
        routeGeometry={jobRouteGeometry}
        routeIntel={jobRouteIntel}
        allowWrite={allowDriverWrite}
        isDriver={isDriverRole(userRoles)}
        coldChainEnabled={(app.entitlements || []).includes('cold_chain')}
        onStopsReordered={() => {
          void loadJobDetail(String(jobDetail.id));
          app.pushToast({
            tone: 'success',
            title: 'Stop order updated',
            msg: '',
          });
        }}
        onShowOnMap={() => {
          if (jobDetail.vehicleId) {
            const v = app.vehicles.find((x) => x.id === String(jobDetail.vehicleId));
            if (v) {
              app.setSelected(v.id);
              app.openVehicle(v);
            }
          }
          app.navigate('map');
        }}
        onShareTracking={() => {
          if (!(app.entitlements || []).includes('tracking_links')) {
            app.pushToast({
              tone: 'danger',
              title: 'Plan required',
              msg: 'Tracking links require Professional or Enterprise.',
            });
            return;
          }
          const jobId = String(jobDetail.id || '');
          void (async () => {
            const base = getCreateFormSpec('tracking-link');
            if (!base) {
              app.pushToast({
                tone: 'danger',
                title: 'Share unavailable',
                msg: 'Tracking link form is not configured.',
              });
              return;
            }
            const values = await app.openForm(base);
            if (!values) return;
            const showPod = formString(values, 'showPod') !== 'false';
            const showVehicleApprox = formString(values, 'showVehicleApprox') !== 'false';
            try {
              const link = await api.createTrackingLink(jobId, {
                visibilityHours: Number(formString(values, 'visibilityHours')) || 72,
                locationPrecisionM: Number(formString(values, 'locationPrecisionM')) || 200,
                showPod,
                showVehicleApprox,
                label: formString(values, 'label') || undefined,
              });
              const path = String(link.urlPath || (link.token ? `/t/${link.token}` : ''));
              const linkId = String(link.id || '');
              if (linkId && path) rememberTrackingUrl(linkId, path);
              const url = path ? `${window.location.origin}${path}` : '';
              if (url) {
                try {
                  await navigator.clipboard.writeText(url);
                } catch {
                  /* ignore */
                }
                await app.shareLink({
                  title: 'Tracking link created',
                  message: 'Copy and share this URL with your customer.',
                  url,
                });
              }
              app.pushToast({
                tone: 'success',
                title: 'Tracking link created',
                msg: url || 'Link ready',
              });
              await loadJobDetail(jobId);
            } catch (e) {
              app.pushToast({
                tone: 'danger',
                title: 'Share failed',
                msg: e instanceof Error ? e.message : 'Request failed',
              });
            }
          })();
        }}
        trackingLinks={jobTrackingLinks}
        onCopyTrackingLink={() => {
          app.pushToast({
            tone: 'success',
            title: t('tracking.copied'),
            msg: '',
          });
        }}
        onRevokeTrackingLink={(linkId) => {
          void api
            .revokeTrackingLink(linkId)
            .then(() => loadJobDetail(String(jobDetail.id)))
            .catch((e) =>
              app.pushToast({
                tone: 'danger',
                title: 'Revoke failed',
                msg: e instanceof Error ? e.message : 'Request failed',
              }),
            );
        }}
        onOpenVehicle={linkVehicle(
          app,
          jobDetail.vehicleId ? String(jobDetail.vehicleId) : undefined,
        )}
        onOpenDriver={linkDriver(
          app,
          jobDetail.driverId
            ? String(jobDetail.driverId)
            : jobDetail.driverName
              ? String(jobDetail.driverName)
              : undefined,
        )}
        onOpenAsset={linkAsset(
          app,
          jobDetail.assetId ? String(jobDetail.assetId) : undefined,
        )}
        onBack={() => app.navigate('jobs')}
        onEdit={
          allowWrite && !isDriverRole(userRoles)
            ? () => {
                const id = String(jobDetail.id);
                setJobEditorError(null);
                app.goDetail('jobEditor', { id, crumb: id });
              }
            : undefined
        }
        onAssign={
          allowWrite && !isDriverRole(userRoles)
            ? () =>
                void (async () => {
                  const spec = getCreateFormSpec('job-assign');
                  if (!spec) return;
                  const values = await app.openForm(spec);
                  if (!values) return;
                  const vehicleId = formString(values, 'vehicleId');
                  const driverId = formString(values, 'driverId');
                  try {
                    const preview = await api.canAssign(vehicleId, driverId, String(jobDetail.id));
                    if (typeof preview.roadEtaSec === 'number' && preview.roadEtaSec > 0) {
                      app.pushToast({
                        tone: 'info',
                        title: 'Road ETA',
                        msg: `~${Math.max(1, Math.round(preview.roadEtaSec / 60))} min to first stop (free-flow)`,
                      });
                    }
                    if (!preview.ok) {
                      setJobBlockers(mapAssignmentBlockers(preview.blockers));
                      const first = preview.blockers?.[0];
                      app.pushToast({
                        tone: 'danger',
                        title: 'Assign blocked',
                        msg: first
                          ? String(first.message || first.code || 'Assignment not allowed')
                          : 'Assignment not allowed',
                      });
                      return;
                    }
                    const res = await api.assignJob(String(jobDetail.id), {
                      vehicleId,
                      driverId,
                    });
                    const assignedBlockers = mapAssignmentBlockers(res.blockers);
                    setJobBlockers(assignedBlockers);
                    const warn = assignedBlockers.find((b) => b.severity === 'warn');
                    if (warn) {
                      app.pushToast({
                        tone: 'warning',
                        title: 'Assigned with warning',
                        msg: warn.message || warn.code,
                      });
                    } else {
                      app.pushToast({ tone: 'success', title: 'Job assigned', msg: '' });
                    }
                    await loadJobDetail(String(jobDetail.id));
                  } catch (e) {
                    const withBlockers = e as Error & {
                      blockers?: Array<Record<string, unknown>>;
                    };
                    if (withBlockers.blockers?.length) {
                      setJobBlockers(mapAssignmentBlockers(withBlockers.blockers));
                    }
                    const msg = e instanceof Error ? e.message : 'Request failed';
                    app.pushToast({ tone: 'danger', title: 'Assign blocked', msg });
                    await loadJobDetail(String(jobDetail.id));
                  }
                })()
            : undefined
        }
        onStatus={(status) =>
          void (async () => {
            try {
              const outcome = await setJobStatusQueued(String(jobDetail.id), status);
              if (outcome.queued) {
                app.pushToast({
                  tone: 'warning',
                  title: 'Queued offline',
                  msg: 'Job status will sync when you are back online.',
                });
                return;
              }
              await loadJobDetail(String(jobDetail.id));
            } catch (e) {
              app.pushToast({
                tone: 'danger',
                title: 'Status update failed',
                msg: e instanceof Error ? e.message : 'Request failed',
              });
            }
          })()
        }
        onArriveStop={(stopId) =>
          void (async () => {
            try {
              await api.arriveJobStop(String(jobDetail.id), stopId);
              await loadJobDetail(String(jobDetail.id));
            } catch (e) {
              app.pushToast({
                tone: 'danger',
                title: 'Arrive failed',
                msg: e instanceof Error ? e.message : 'Request failed',
              });
            }
          })()
        }
        onCompleteStop={(stopId) =>
          void (async () => {
            try {
              await api.completeJobStop(String(jobDetail.id), stopId);
              await loadJobDetail(String(jobDetail.id));
            } catch (e) {
              app.pushToast({
                tone: 'danger',
                title: 'Complete failed',
                msg: e instanceof Error ? e.message : 'Request failed',
              });
            }
          })()
        }
        onSubmitPod={(stopId) =>
          void (async () => {
            const spec = getCreateFormSpec('job-pod');
            if (!spec) return;
            const values = await app.openForm(spec);
            if (!values) return;
            try {
              const fd = new FormData();
              fd.set('signedBy', formString(values, 'signedBy'));
              fd.set('notes', formString(values, 'notes'));
              const photo = values.photo;
              if (photo instanceof File) fd.set('photo', photo);
              const signature = values.signature;
              if (signature instanceof File) fd.set('signature', signature);
              try {
                const pos = await new Promise<GeolocationPosition>((resolve, reject) => {
                  if (!navigator.geolocation) {
                    reject(new Error('no geo'));
                    return;
                  }
                  navigator.geolocation.getCurrentPosition(resolve, reject, {
                    timeout: 4000,
                    maximumAge: 60000,
                  });
                });
                fd.set('lat', String(pos.coords.latitude));
                fd.set('lng', String(pos.coords.longitude));
              } catch {
                /* optional */
              }
              await api.submitJobPod(String(jobDetail.id), stopId, fd);
              app.pushToast({ tone: 'success', title: 'POD submitted', msg: '' });
              await loadJobDetail(String(jobDetail.id));
            } catch (e) {
              app.pushToast({
                tone: 'danger',
                title: 'POD failed',
                msg: e instanceof Error ? e.message : 'Request failed',
              });
            }
          })()
        }
        onSendMessage={(body) =>
          void (async () => {
            const driverId = String(jobDetail.driverId || '');
            if (!driverId) {
              app.pushToast({
                tone: 'danger',
                title: 'No driver',
                msg: 'Assign a driver before messaging.',
              });
              return;
            }
            try {
              await api.sendDriverMessage(driverId, {
                body,
                jobId: String(jobDetail.id),
                direction: isDriverRole(userRoles) ? 'from_driver' : 'to_driver',
              });
              await loadJobDetail(String(jobDetail.id));
            } catch (e) {
              app.pushToast({
                tone: 'danger',
                title: 'Message failed',
                msg: e instanceof Error ? e.message : 'Request failed',
              });
            }
          })()
        }
        onAddFuel={
          allowWrite
            ? () =>
                void (async () => {
                  try {
                    const base = getCreateFormSpec('fuel-log');
                    if (!base) throw new Error('Fuel log form missing');
                    const vehicleId = String(jobDetail.vehicleId || '');
                    const values = await app.openForm({
                      ...base,
                      fields: base.fields.map((f) =>
                        f.key === 'vehicleId' && vehicleId
                          ? { ...f, defaultValue: vehicleId }
                          : f,
                      ),
                    });
                    if (!values) return;
                    const created = await api.createFuelLog({
                      vehicleId: formString(values, 'vehicleId'),
                      jobId: String(jobDetail.id || ''),
                      liters: Number(formString(values, 'liters') || 0),
                      costMad: Number(formString(values, 'costMad') || 0),
                      odometer: Number(formString(values, 'odometer') || 0),
                      notes: formString(values, 'notes') || undefined,
                    });
                    const tip =
                      created && typeof created === 'object' && 'varianceTip' in created
                        ? String((created as { varianceTip?: string }).varianceTip || '')
                        : '';
                    app.pushToast({
                      tone: 'success',
                      title: 'Fuel logged',
                      msg: tip || '',
                    });
                  } catch (e) {
                    app.pushToast({
                      tone: 'danger',
                      title: 'Fuel log failed',
                      msg: e instanceof Error ? e.message : 'Request failed',
                    });
                  }
                })()
            : undefined
        }
        onSubmitDvir={
          allowWrite && jobDetail.vehicleId
            ? () =>
                void (async () => {
                  let templateOpts: Array<{ value: string; label: string }> = [
                    { value: '', label: 'None' },
                  ];
                  try {
                    const res = await api.listDVIRTemplates();
                    templateOpts = [
                      { value: '', label: 'None' },
                      ...(res.items || []).map((t) => ({
                        value: String(t.id || ''),
                        label: String(t.name || t.id || 'Template'),
                      })),
                    ];
                  } catch {
                    /* keep None-only */
                  }
                  const values = await app.openForm(
                    editFormSpecs.dvir({
                      vehicleId: String(jobDetail.vehicleId || ''),
                      templates: templateOpts,
                    }),
                  );
                  if (!values) return;
                  try {
                    const severity = formString(values, 'defectSeverity');
                    const defects = severity
                      ? [
                          {
                            item: formString(values, 'defectItem') || 'Defect',
                            severity,
                            notes: formString(values, 'notes'),
                          },
                        ]
                      : [];
                    const outcome = await submitDVIRQueued({
                      vehicleId:
                        formString(values, 'vehicleId') ||
                        String(jobDetail.vehicleId || ''),
                      templateId: formString(values, 'templateId') || undefined,
                      status: formString(values, 'status') || 'passed',
                      notes: formString(values, 'notes') || undefined,
                      defects,
                    });
                    if (outcome.queued) {
                      app.pushToast({
                        tone: 'warning',
                        title: 'Queued offline',
                        msg: 'DVIR will sync when you are back online.',
                      });
                      return;
                    }
                    app.pushToast({
                      tone: 'success',
                      title: 'DVIR submitted',
                      msg: formString(values, 'status'),
                    });
                  } catch (e) {
                    app.pushToast({
                      tone: 'danger',
                      title: 'DVIR failed',
                      msg: e instanceof Error ? e.message : 'Request failed',
                    });
                  }
                })()
            : undefined
        }
      />
    );
  } else if (app.view === 'inbox') {
    content = (
      <InboxView
        title={isDriverRole(userRoles) ? 'My Inbox' : 'Driver Inbox'}
        messages={inboxRows}
        loading={inboxLoading}
        onRefresh={() => void refreshInbox()}
        onOpenJob={(jobId) => {
          setSelectedJobId(jobId);
          app.openJob(jobId);
        }}
      />
    );
  } else if (app.view === 'fuelLogs') {
    const q = fuelLogQuery.trim().toLowerCase();
    const filtered = q
      ? fuelLogRows.filter((r) =>
          [r.vehiclePlate, r.vehicleId, r.jobId, r.notes]
            .filter(Boolean)
            .join(' ')
            .toLowerCase()
            .includes(q),
        )
      : fuelLogRows;
    content = (
      <FuelLogsView
        rows={filtered}
        loading={fuelLogsLoading}
        query={fuelLogQuery}
        onQueryChange={setFuelLogQuery}
        allowWrite={allowDriverWrite}
        analytics={
          fuelAnalytics
            ? {
                liters: Number(fuelAnalytics.liters || 0),
                costMad: Number(fuelAnalytics.costMad || 0),
                distanceKm: Number(fuelAnalytics.distanceKm || 0),
                litersPer100Km: Number(fuelAnalytics.litersPer100Km || 0),
                costPerKm: Number(fuelAnalytics.costPerKm || 0),
                dataQuality: fuelAnalytics.dataQuality
                  ? String(fuelAnalytics.dataQuality)
                  : undefined,
                daily: Array.isArray(fuelAnalytics.daily)
                  ? (fuelAnalytics.daily as Array<Record<string, unknown>>).map((d) => ({
                      day: String(d.day || ''),
                      liters: Number(d.liters || 0),
                      distanceKm: Number(d.distanceKm || 0),
                      costMad: Number(d.costMad || 0),
                      lPer100: Number(d.lPer100 || 0),
                    }))
                  : [],
              }
            : null
        }
        byVehicle={fuelByVehicle}
        planRequired={!(app.entitlements || []).includes('fuel_analytics')}
        probeSeries={fuelProbeSeries}
        probeVehicles={
          fuelByVehicle.length > 0
            ? fuelByVehicle.map((v) => ({ vehicleId: v.vehicleId, plate: v.plate }))
            : app.vehicles.map((v) => ({ vehicleId: v.id, plate: v.plate }))
        }
        probeVehicleId={
          fuelProbeVehicleId ||
          fuelByVehicle[0]?.vehicleId ||
          app.vehicles[0]?.id ||
          ''
        }
        onProbeVehicleChange={setFuelProbeVehicleId}
        onOpenReportingHub={
          (app.entitlements || []).includes('analytics')
            ? () => app.navigate('reports')
            : undefined
        }
        hubReconciliation={
          fuelAnalytics &&
          overviewHubSummary &&
          (app.entitlements || []).includes('analytics')
            ? {
                dashboardCostMad: Number(fuelAnalytics.costMad || 0),
                hubCostMad: overviewHubSummary.fuel.costMad,
                currency: overviewHubSummary.currency,
                source: overviewHubSummary.source,
                periodStart: overviewHubSummary.periodStart,
                periodEnd: overviewHubSummary.periodEnd,
                aligned: fuelCostsAligned(
                  Number(fuelAnalytics.costMad || 0),
                  overviewHubSummary.fuel.costMad,
                ),
              }
            : null
        }
        mappings={fuelMappings}
        mappingId={fuelMappingId}
        onMappingChange={setFuelMappingId}
        importPreview={fuelImportPreview}
        importBusy={fuelImportBusy}
        onDownloadTemplate={
          (app.entitlements || []).includes('fuel_analytics')
            ? () => {
                void api.downloadFuelImportTemplate().catch((e) =>
                  app.pushToast({
                    tone: 'danger',
                    title: 'Template download failed',
                    msg: e instanceof Error ? e.message : 'Request failed',
                  }),
                );
              }
            : undefined
        }
        onCreateDefaultMapping={
          allowWrite && (app.entitlements || []).includes('fuel_analytics')
            ? () => {
                void api
                  .createFuelSupplierMapping({ supplierName: 'Ostoul Morocco' })
                  .then((m) => {
                    const id = String(m.id || '');
                    const name = String(m.supplierName || 'Ostoul Morocco');
                    setFuelMappings((prev) =>
                      prev.some((x) => x.id === id) ? prev : [...prev, { id, supplierName: name }],
                    );
                    setFuelMappingId(id);
                    app.pushToast({ tone: 'success', title: 'Mapping saved', msg: name });
                  })
                  .catch((e) =>
                    app.pushToast({
                      tone: 'danger',
                      title: 'Mapping failed',
                      msg: e instanceof Error ? e.message : 'Request failed',
                    }),
                  );
              }
            : undefined
        }
        onImportDryRun={
          allowWrite && (app.entitlements || []).includes('fuel_analytics')
            ? (file) => {
                setFuelImportBusy(true);
                void api
                  .importFuelCSV(file, {
                    dryRun: true,
                    mappingId: fuelMappingId || undefined,
                  })
                  .then((res) => {
                    setFuelImportPreview({
                      stats: res.stats,
                      errors: res.errors,
                      pendingFile: file,
                    });
                    app.pushToast({
                      tone: 'success',
                      title: 'Dry-run complete',
                      msg: `Rows ${res.stats?.rows ?? 0}, skipped ${res.stats?.skipped ?? 0}`,
                    });
                  })
                  .catch((e) =>
                    app.pushToast({
                      tone: 'danger',
                      title: 'Import preview failed',
                      msg: e instanceof Error ? e.message : 'Request failed',
                    }),
                  )
                  .finally(() => setFuelImportBusy(false));
              }
            : undefined
        }
        onImportConfirm={
          fuelImportPreview?.pendingFile && allowWrite
            ? () => {
                const file = fuelImportPreview.pendingFile!;
                setFuelImportBusy(true);
                void api
                  .importFuelCSV(file, {
                    dryRun: false,
                    mappingId: fuelMappingId || undefined,
                  })
                  .then(async (res) => {
                    setFuelImportPreview(null);
                    app.pushToast({
                      tone: 'success',
                      title: 'Import complete',
                      msg: `Created ${res.stats?.created ?? 0}, skipped ${res.stats?.skipped ?? 0}`,
                    });
                    await refreshFuelLogs();
                    if ((app.entitlements || []).includes('fuel_analytics')) {
                      const [s, by] = await Promise.all([
                        api.fuelAnalyticsSummary(),
                        api.fuelAnalyticsByVehicle(),
                      ]);
                      setFuelAnalytics(s);
                      setFuelByVehicle(
                        (by.items || []).map((r) => ({
                          vehicleId: String(r.vehicleId || ''),
                          plate: String(r.plate || ''),
                          liters: Number(r.liters || 0),
                          costMad: Number(r.costMad || 0),
                          distanceKm: Number(r.distanceKm || 0),
                          litersPer100Km: Number(r.litersPer100Km || 0),
                          costPerKm: Number(r.costPerKm || 0),
                        })),
                      );
                    }
                  })
                  .catch((e) =>
                    app.pushToast({
                      tone: 'danger',
                      title: 'Import failed',
                      msg: e instanceof Error ? e.message : 'Request failed',
                    }),
                  )
                  .finally(() => setFuelImportBusy(false));
              }
            : undefined
        }
        onImportCancel={() => setFuelImportPreview(null)}
        onCreate={
          allowWrite
            ? () =>
                void (async () => {
                  try {
                    await runCreateFlow('fuel-log', app.apiConnected, app.openForm);
                    app.pushToast({ tone: 'success', title: 'Fuel logged', msg: '' });
                    await refreshFuelLogs();
                  } catch (e) {
                    app.pushToast({
                      tone: 'danger',
                      title: 'Fuel log failed',
                      msg: e instanceof Error ? e.message : 'Request failed',
                    });
                  }
                })()
            : undefined
        }
        onOpenJob={(jobId) => {
          setSelectedJobId(jobId);
          app.openJob(jobId);
        }}
        onOpenVehicle={(vehicleId) => {
          const v = app.vehicles.find((x) => x.id === vehicleId);
          if (v) app.openVehicle(v);
          else app.navigate('vehicles');
        }}
        fraudExceptions={
          (app.entitlements || []).includes('fuel_analytics') ? fuelFraudExceptions : null
        }
        fraudExceptionsLoading={
          (app.entitlements || []).includes('fuel_analytics') && fuelFraudLoading
        }
        resolvingFraudId={resolvingFraudId}
        onOpenFraudVehicle={(vehicleId) => {
          const v = app.vehicles.find((x) => x.id === vehicleId);
          if (v) app.openVehicle(v);
          else app.navigate('vehicles');
        }}
        onResolveFraudException={
          allowDriverWrite && (app.entitlements || []).includes('fuel_analytics')
            ? (item) => {
                setResolvingFraudId(item.transactionId);
                void api
                  .resolveFuelFraudException(item.transactionId, {
                    note: 'Resolved from fuel exception queue',
                  })
                  .then(async () => {
                    app.pushToast({
                      tone: 'success',
                      title: 'Exception resolved',
                      msg: item.plate || item.transactionId,
                    });
                    const fraud = await api.listFuelFraudExceptions({ limit: 50 });
                    setFuelFraudExceptions({
                      summary: {
                        openTotal: Number(fraud.summary?.openTotal || 0),
                        openCostMad: Number(fraud.summary?.openCostMad || 0),
                        byRisk: (fraud.summary?.byRisk || {}) as Record<string, number>,
                        byFlag: (fraud.summary?.byFlag || {}) as Record<string, number>,
                      },
                      items: (fraud.items || []).map((raw) => {
                        const r = raw as Record<string, unknown>;
                        return {
                          transactionId: String(r.transactionId || ''),
                          importId: r.importId ? String(r.importId) : undefined,
                          vehicleId: String(r.vehicleId || ''),
                          plate: String(r.plate || ''),
                          loggedAt: String(r.loggedAt || ''),
                          liters: Number(r.liters || 0),
                          costMad: Number(r.costMad || 0),
                          reconciliationStatus: String(r.reconciliationStatus || ''),
                          telematicsMatchScore: Number(r.telematicsMatchScore || 0),
                          risk: String(r.risk || 'low'),
                          flags: Array.isArray(r.flags) ? r.flags.map((f) => String(f)) : [],
                          fraudStatus: String(r.fraudStatus || 'open'),
                        } satisfies FuelFraudException;
                      }),
                    });
                  })
                  .catch((e) =>
                    app.pushToast({
                      tone: 'danger',
                      title: 'Resolve failed',
                      msg: e instanceof Error ? e.message : 'Request failed',
                    }),
                  )
                  .finally(() => setResolvingFraudId(null));
              }
            : undefined
        }
      />
    );
  } else if (app.view === 'exceptions') {
    content = (
      <ExceptionsView
        rows={exceptionRows}
        loading={exceptionsLoading}
        onOpenJob={(jobId) => {
          setSelectedJobId(jobId);
          app.openJob(jobId);
        }}
        onOpenVehicle={(vehicleId) => {
          const v = app.vehicles.find((x) => x.id === vehicleId);
          if (v) app.openVehicle(v);
          else app.navigate('vehicles');
        }}
        onOpenAlert={(alertId) => {
          const existing = app.alertsFull.find((a) => a.id === alertId);
          if (existing) {
            app.openAlert(existing);
            return;
          }
          void api
            .getAlert(alertId)
            .then((raw) => {
              app.openAlert(mapAlert(raw, app.plateByVehicle));
            })
            .catch((e) => {
              app.pushToast({
                tone: 'danger',
                title: 'Alert load failed',
                msg: e instanceof Error ? e.message : 'Request failed',
              });
            });
        }}
        onOpenReliability={openReliabilityVehicle}
      />
    );
  } else if (app.view === 'reliability') {
    content = (
      <ReliabilityView
        summary={reliabilitySummary}
        rows={reliabilityRows}
        loading={reliabilityLoading}
        planRequired={reliabilityPlanRequired}
        fleetSize={fleetSize(app.vehicles)}
        unpairedDevices={unpairedDeviceCount(app.devices)}
        presenceFilter={reliabilityPresence}
        onPresenceFilterChange={(v) => {
          setReliabilityPresence(v);
          app.setListPage(1);
        }}
        page={app.listPage}
        pageSize={app.listPageSize}
        total={reliabilityTotal}
        onPageChange={app.setListPage}
        onPageSizeChange={app.setListPageSize}
        selectedVehicleId={reliabilitySelectedId}
        timelineEvents={reliabilityTimeline}
        timelineLoading={reliabilityTimelineLoading}
        onCloseTimeline={() => {
          setReliabilitySelectedId(null);
          setReliabilityTimeline([]);
          setReliabilityTimelineLoading(false);
          setReliabilityOpsContext(null);
          setReliabilityOpsLoading(false);
        }}
        onSelectVehicle={loadReliabilityVehicleDetail}
        opsContext={reliabilityOpsContext}
        opsContextLoading={reliabilityOpsLoading}
        canWrite={allowWrite}
        hasSupport={(app.entitlements || []).includes('support')}
        hasInstall={(app.entitlements || []).includes('install_workflow')}
        hasWarranty={(app.entitlements || []).includes('warranty')}
        hasMaintenanceDepth={(app.entitlements || []).includes('maintenance_depth')}
        creatingTicket={reliabilityCreatingTicket}
        creatingFaultWo={reliabilityCreatingFaultWo}
        onCreateSupportTicket={() => {
          if (!reliabilitySelectedId || !allowWrite) return;
          setReliabilityCreatingTicket(true);
          void api
            .createReliabilitySupportTicket(reliabilitySelectedId)
            .then((ticket) => {
              app.pushToast({
                tone: 'success',
                title: t('reliability.ops.ticketCreated'),
                msg: String(ticket.subject || ticket.id || ''),
              });
              loadReliabilityVehicleDetail(reliabilitySelectedId);
            })
            .catch((e) =>
              app.pushToast({
                tone: 'danger',
                title: t('reliability.ops.ticketFailed'),
                msg: e instanceof Error ? e.message : 'Request failed',
              }),
            )
            .finally(() => setReliabilityCreatingTicket(false));
        }}
        onCreateFaultWorkOrder={(code) => {
          if (!reliabilitySelectedId || !allowWrite) return;
          setReliabilityCreatingFaultWo(true);
          void api
            .createFaultWorkOrder({ vehicleId: reliabilitySelectedId, code })
            .then((res) => {
              app.pushToast({
                tone: 'success',
                title: res.created
                  ? t('reliability.ops.workOrderCreated')
                  : t('reliability.ops.workOrderExists'),
                msg: String(res.workOrderId || ''),
              });
              void app.refreshCatalog(['maintenance']);
              void refreshFaultTriage();
            })
            .catch((e) =>
              app.pushToast({
                tone: 'danger',
                title: t('reliability.ops.workOrderFailed'),
                msg: e instanceof Error ? e.message : 'Request failed',
              }),
            )
            .finally(() => setReliabilityCreatingFaultWo(false));
        }}
        onViewSupportTicket={(ticketId) => {
          const found = app.catalog.tickets.find((tk) => tk.id === ticketId);
          app.navigate('tickets');
          if (found) void manageTicket(app, found, 'edit');
        }}
        onCreateInstallSession={() => {
          const row = reliabilityRows.find((r) => r.vehicleId === reliabilitySelectedId);
          const deviceId = row?.deviceId;
          if (!deviceId) {
            app.pushToast({
              tone: 'warning',
              title: t('reliability.ops.installNeedsDevice'),
              msg: t('reliability.ops.installNeedsDeviceHint'),
            });
            app.navigate('install');
            return;
          }
          void api
            .createInstallation({ deviceId, vehicleId: reliabilitySelectedId || undefined })
            .then((sess) => {
              const mapped = mapInstallSession(sess);
              app.pushToast({
                tone: 'success',
                title: t('reliability.ops.installCreated'),
                msg: mapped.id,
              });
              app.goDetail('install', { id: mapped.id, crumb: mapped.id });
              setInstallSession(mapped);
              void refreshInstallations();
              loadReliabilityVehicleDetail(reliabilitySelectedId!);
            })
            .catch((e) =>
              app.pushToast({
                tone: 'danger',
                title: t('reliability.ops.installFailed'),
                msg: e instanceof Error ? e.message : 'Request failed',
              }),
            );
        }}
        onViewInstallSession={(sessionId) => {
          app.navigate('install');
          app.goDetail('install', { id: sessionId, crumb: sessionId });
          void loadInstallSession(sessionId);
        }}
        onViewWarranty={() => {
          app.navigate('warranties');
        }}
        onViewRma={() => {
          app.navigate('rma');
        }}
        onOpenVehicle={(vehicleId) => {
          const v = app.vehicles.find((x) => x.id === vehicleId);
          if (v) app.openVehicle(v);
          else app.navigate('vehicles');
        }}
        onOpenBilling={() => app.navigate('billing')}
      />
    );
  } else if (app.view === 'driverSafety') {
    content = (
      <DriverSafetyView
        tab={driverSafetyTab}
        onTabChange={setDriverSafetyTab}
        loading={driverSafetyLoading}
        planRequired={driverSafetyPlanRequired}
        summary={driverSafetySummary}
        coaching={driverSafetyCoaching}
        coachingLoading={driverSafetyCoachingLoading}
        coachingStatusFilter={driverSafetyCoachingStatus}
        coachingSlaFilter={driverSafetyCoachingSla}
        onCoachingStatusFilter={setDriverSafetyCoachingStatus}
        onCoachingSlaFilter={setDriverSafetyCoachingSla}
        canWrite={allowWrite}
        onPatchCoaching={(id, status) => {
          void api
            .patchCoaching(id, { status })
            .then(() => {
              app.pushToast({
                tone: 'success',
                title: t('driverSafety.patched', { defaultValue: 'Coaching updated' }),
                msg: status,
              });
              void refreshDriverSafetyCoaching();
              void refreshDriverSafety();
            })
            .catch((e) =>
              app.pushToast({
                tone: 'danger',
                title: t('driverSafety.patchFailed', { defaultValue: 'Update failed' }),
                msg: e instanceof Error ? e.message : 'Request failed',
              }),
            );
        }}
        onOpenDriver={(driverId) => {
          const open = linkDriver(app, driverId);
          if (open) open();
          else app.navigate('drivers');
        }}
        onOpenAlert={(alertId) => {
          const a = app.alertsFull.find((x) => x.id === alertId);
          if (a) app.openAlert(a);
          else app.navigate('alerts');
        }}
        onOpenBilling={() => app.navigate('billing')}
      />
    );
  } else if (
    app.view === 'coldChainLive' ||
    app.view === 'coldChainExcursions' ||
    app.view === 'coldChainCalibrations' ||
    app.view === 'coldChainCompliance'
  ) {
    const ccVehicles = app.vehicles.map((v) => ({ id: v.id, plate: v.plate }));
    if (app.view === 'coldChainCalibrations' || app.view === 'coldChainCompliance') {
      content = (
        <ColdChainOpsView
          vehicles={ccVehicles}
          mode={app.view === 'coldChainCompliance' ? 'compliance' : 'calibrations'}
          allowWrite={allowWrite}
        />
      );
    } else {
      content = (
        <ColdChainLiveView
          vehicles={ccVehicles}
          mode={app.view === 'coldChainExcursions' ? 'excursions' : 'live'}
        />
      );
    }
  } else if (
    app.view === 'constructionHours' ||
    app.view === 'constructionUtilization' ||
    app.view === 'constructionMovement'
  ) {
    content = (
      <ConstructionView
        mode={
          app.view === 'constructionUtilization'
            ? 'utilization'
            : app.view === 'constructionMovement'
              ? 'movement'
              : 'hours'
        }
        planRequired={!(app.entitlements || []).includes('construction')}
        onOpenBilling={() => app.navigate('billing')}
        onOpenWorksites={() => app.navigate('constructionWorksites')}
      />
    );
  } else if (app.view === 'constructionWorksites') {
    content = (
      <ConstructionWorksitesView
        planRequired={!(app.entitlements || []).includes('construction')}
        onOpenBilling={() => app.navigate('billing')}
        onOpenGeofences={() => app.navigate('geofences')}
      />
    );
  } else if (app.view === 'fieldServiceBoard') {
    content = (
      <FieldServiceBoardView
        planRequired={!(app.entitlements || []).includes('field_service')}
        onOpenBilling={() => app.navigate('billing')}
        onOpenJob={(id) => app.openJob(id)}
        onOpenPresets={() => app.navigate('fieldServicePresets')}
      />
    );
  } else if (app.view === 'fieldServicePresets') {
    content = (
      <FieldServicePresetsView
        planRequired={!(app.entitlements || []).includes('field_service')}
        onOpenBilling={() => app.navigate('billing')}
      />
    );
  } else if (app.view === 'fieldServiceProofPacks') {
    content = (
      <FieldServiceProofPacksView
        planRequired={!(app.entitlements || []).includes('field_service')}
        onOpenBilling={() => app.navigate('billing')}
        onOpenJob={(id) => app.openJob(id)}
        onOpenPresets={() => app.navigate('fieldServicePresets')}
      />
    );
  } else if (app.view === 'fieldServiceSlaReport') {
    content = (
      <FieldServiceSLAReportView
        planRequired={!(app.entitlements || []).includes('field_service')}
        onOpenBilling={() => app.navigate('billing')}
        onOpenJob={(id) => app.openJob(id)}
        onOpenPresets={() => app.navigate('fieldServicePresets')}
      />
    );
  } else if (app.view === 'wasteContracts') {
    content = (
      <WasteContractsView
        planRequired={!(app.entitlements || []).includes('waste')}
        onOpenBilling={() => app.navigate('billing')}
      />
    );
  } else if (app.view === 'wasteRoutes') {
    content = (
      <WasteRoutesView
        planRequired={!(app.entitlements || []).includes('waste')}
        onOpenBilling={() => app.navigate('billing')}
        onOpenGeofences={() => app.navigate('geofences')}
        onOpenContracts={() => app.navigate('wasteContracts')}
      />
    );
  } else if (app.view === 'wasteRuns') {
    content = (
      <WasteRunsView
        planRequired={!(app.entitlements || []).includes('waste')}
        onOpenBilling={() => app.navigate('billing')}
        onOpenContracts={() => app.navigate('wasteContracts')}
      />
    );
  } else if (app.view === 'wasteMisses') {
    content = (
      <WasteMissesView
        planRequired={!(app.entitlements || []).includes('waste')}
        onOpenBilling={() => app.navigate('billing')}
        onOpenContracts={() => app.navigate('wasteContracts')}
      />
    );
  } else if (app.view === 'wasteCompletionReports') {
    content = (
      <WasteCompletionReportsView
        planRequired={!(app.entitlements || []).includes('waste')}
        onOpenBilling={() => app.navigate('billing')}
        onOpenContracts={() => app.navigate('wasteContracts')}
      />
    );
  } else if (app.view === 'rentalCustomerHistory') {
    content = (
      <RentalCustomerHistoryView
        planRequired={!(app.entitlements || []).includes('rental')}
        onOpenBilling={() => app.navigate('billing')}
        customers={app.catalog.rentalCustomers}
        selectedId={typeof app.detail?.id === 'string' ? app.detail.id : undefined}
        loading={!app.hydrated.rentalCustomers}
        allowWrite={allowWrite}
        allowAdmin={allowAdmin}
        onOpenCustomer={(c) =>
          app.goDetail('rentalCustomerHistory', { id: c.id, crumb: c.name })
        }
        onBack={() => app.goDetail('rentalCustomerHistory', {})}
        onOpenCustomers={() => app.navigate('rentalCustomers')}
      />
    );
  } else if (app.view === 'rentalReviewFlags') {
    content = (
      <RentalReviewFlagsView
        planRequired={!(app.entitlements || []).includes('rental')}
        onOpenBilling={() => app.navigate('billing')}
        allowAdmin={allowAdmin}
      />
    );
  } else if (app.view === 'onboarding') {
    content = (
      <OnboardingView
        loading={onboardingLoading}
        ready={onboardingReady}
        completedCount={onboardingCompleted}
        totalCount={onboardingTotal}
        summary={onboardingSummary}
        steps={onboardingSteps}
        onGoTo={(id) => {
          if (id === 'org_profile') {
            void openOrgProfile();
            return;
          }
          const view = onboardingStepTargetView(id);
          if (view) app.navigate(view as AppView);
        }}
        onDownloadTemplate={(entity) => {
          void api.downloadOnboardingTemplate(entity).catch((e) =>
            app.pushToast({
              tone: 'danger',
              title: 'Template download failed',
              msg: e instanceof Error ? e.message : 'Request failed',
            }),
          );
        }}
        onImportCSV={(entity, file) => {
          void api
            .importOnboardingCSV(entity, file)
            .then((res) => {
              app.pushToast({
                tone: 'success',
                title: 'Import complete',
                msg: `Created ${res.created}, skipped ${res.skipped}${
                  (res.errors || []).length ? `, ${(res.errors || []).length} errors` : ''
                }`,
              });
              void refreshOnboarding();
            })
            .catch((e) =>
              app.pushToast({
                tone: 'danger',
                title: 'Import failed',
                msg: e instanceof Error ? e.message : 'Request failed',
              }),
            );
        }}
        onComplete={(id) => {
          void api
            .completeOnboardingStep(id)
            .then(() => refreshOnboarding())
            .catch((e) =>
              app.pushToast({
                tone: 'danger',
                title: 'Update failed',
                msg: e instanceof Error ? e.message : 'Request failed',
              }),
            );
        }}
        onDismiss={(id) => {
          void api
            .dismissOnboardingStep(id)
            .then(() => refreshOnboarding())
            .catch((e) =>
              app.pushToast({
                tone: 'danger',
                title: 'Dismiss failed',
                msg: e instanceof Error ? e.message : 'Request failed',
              }),
            );
        }}
      />
    );
  } else if (app.view === 'install') {
    content = (
      <InstallView
        loading={installLoading}
        planRequired={installPlanRequired}
        sessions={installSessions}
        session={installSession}
        devices={(app.devices || [])
          .filter((d) => Boolean(d.id))
          .map((d) => ({
            id: String(d.id),
            label: `${d.imei || d.serial || d.id}${d.vehicleId ? ` · ${d.vehicleId}` : ''}`,
          }))}
        vehicles={(app.vehicles || [])
          .filter((v) => Boolean(v.id))
          .map((v) => ({
            id: String(v.id),
            label: v.plate || v.id,
          }))}
        onOpenBilling={() => app.navigate('billing')}
        onSelectSession={(id) => {
          if (!id) {
            setInstallSession(null);
            app.navigate('install');
            return;
          }
          app.goDetail('install', { id, crumb: id });
          void loadInstallSession(id);
        }}
        onCreate={(deviceId, vehicleId) => {
          void api
            .createInstallation({ deviceId, vehicleId })
            .then((sess) => {
              const mapped = mapInstallSession(sess);
              app.pushToast({ tone: 'success', title: 'Installation created', msg: mapped.id });
              app.goDetail('install', { id: mapped.id, crumb: mapped.id });
              setInstallSession(mapped);
              void refreshInstallations();
            })
            .catch((e) =>
              app.pushToast({
                tone: 'danger',
                title: 'Create failed',
                msg: e instanceof Error ? e.message : 'Request failed',
              }),
            );
        }}
        onStart={() => {
          if (!installSession) return;
          void api
            .startInstallation(installSession.id)
            .then((sess) => setInstallSession(mapInstallSession(sess)))
            .catch((e) =>
              app.pushToast({
                tone: 'danger',
                title: 'Start failed',
                msg: e instanceof Error ? e.message : 'Request failed',
              }),
            );
        }}
        onRefreshSignals={() => {
          if (!installSession) return;
          void api
            .refreshInstallationSignals(installSession.id)
            .then((sess) => setInstallSession(mapInstallSession(sess)))
            .catch((e) =>
              app.pushToast({
                tone: 'danger',
                title: 'Signal refresh failed',
                msg: e instanceof Error ? e.message : 'Request failed',
              }),
            );
        }}
        onConfirmStep={(stepId, opts) => {
          if (!installSession) return;
          void api
            .updateInstallationStep(installSession.id, stepId, opts)
            .then((sess) => setInstallSession(mapInstallSession(sess)))
            .catch((e) =>
              app.pushToast({
                tone: 'danger',
                title: 'Step update failed',
                msg: e instanceof Error ? e.message : 'Request failed',
              }),
            );
        }}
        onUploadPhoto={(file) => {
          if (!installSession) return;
          void api
            .uploadInstallationPhoto(installSession.id, file)
            .then((sess) => setInstallSession(mapInstallSession(sess)))
            .catch((e) =>
              app.pushToast({
                tone: 'danger',
                title: 'Photo upload failed',
                msg: e instanceof Error ? e.message : 'Request failed',
              }),
            );
        }}
        onComplete={(result) => {
          if (!installSession) return;
          void (async () => {
            const ok =
              result === 'failed'
                ? await app.confirm({
                    title: 'Mark installation failed?',
                    message: 'This ends the session as failed.',
                    danger: true,
                    confirmLabel: 'Mark failed',
                  })
                : await app.confirm({
                    title: 'Mark installation passed?',
                    message: 'Requires at least one evidence photo.',
                    confirmLabel: 'Mark passed',
                  });
            if (!ok) return;
            try {
              const sess = await api.completeInstallation(installSession.id, { result });
              setInstallSession(mapInstallSession(sess));
              void refreshInstallations();
              app.pushToast({
                tone: result === 'passed' ? 'success' : 'info',
                title: result === 'passed' ? 'Installation passed' : 'Installation failed',
                msg: installSession.id,
              });
            } catch (e) {
              app.pushToast({
                tone: 'danger',
                title: 'Complete failed',
                msg: e instanceof Error ? e.message : 'Request failed',
              });
            }
          })();
        }}
        onOpenReport={() => {
          if (!installSession) return;
          void api
            .fetchAuthenticatedBlob(`/installations/${encodeURIComponent(installSession.id)}/report`)
            .then((url) => {
              window.open(url, '_blank', 'noopener,noreferrer');
            })
            .catch((e) =>
              app.pushToast({
                tone: 'danger',
                title: 'Report unavailable',
                msg: e instanceof Error ? e.message : 'Request failed',
              }),
            );
        }}
      />
    );
  } else if (app.view === 'reports') {
    content = (
      <ReportsView
        schedules={reportSchedules}
        runs={reportRuns}
        loading={reportsLoading}
        planRequired={reportsPlanRequired}
        hubTab={reportsHubTab}
        onHubTabChange={setReportsHubTab}
        hubCatalog={hubCatalog}
        hubSummary={hubSummary}
        hubLoading={hubLoading}
        hubPlanRequired={hubPlanRequired}
        hubPeriodFrom={hubPeriodFrom}
        hubPeriodTo={hubPeriodTo}
        onHubPeriodFromChange={setHubPeriodFrom}
        onHubPeriodToChange={setHubPeriodTo}
        onApplyHubPeriod={() => void refreshReportsHub()}
        onResetHubPeriod={() => {
          const month = currentCalendarMonthDateRange();
          setHubPeriodFrom(month.fromDate);
          setHubPeriodTo(month.toDate);
          void refreshReportsHub(month.fromDate, month.toDate);
        }}
        canPreviewScheduled={(app.entitlements || []).includes('scheduled_reports')}
        onPreviewExecutive={() => previewHubExport('executive')}
        onPreviewMaintenance={() => previewHubExport('maintenance_monthly', 'monthly')}
        previewHtml={reportPreviewHtml}
        previewSubject={reportPreviewSubject}
        onOpenTemplate={openHubTemplate}
        onClosePreview={() => {
          setReportPreviewHtml(null);
          setReportPreviewSubject(null);
        }}
        onOpenBilling={() => app.navigate('billing')}
        onPreview={() => {
          previewHubExport('executive');
        }}
        onCreate={() => {
          void (async () => {
            const base = getCreateFormSpec('report-schedule');
            if (!base) {
              app.pushToast({
                tone: 'danger',
                title: 'Schedule unavailable',
                msg: 'Report schedule form is not configured.',
              });
              return;
            }
            const values = await app.openForm({
              ...base,
              fields: base.fields.map((f) =>
                f.key === 'recipients' && app.apiUserEmail
                  ? { ...f, defaultValue: app.apiUserEmail }
                  : f.key === 'locale'
                    ? {
                        ...f,
                        defaultValue: getStoredLocale(),
                      }
                    : f,
              ),
            });
            if (!values) return;
            const recipients = parseReportRecipientLines(formString(values, 'recipients'));
            if (!recipients.length) {
              app.pushToast({
                tone: 'danger',
                title: 'Create failed',
                msg: 'Add at least one recipient email (one per line; optional |fr, |ar, or |pdf).',
              });
              return;
            }
            try {
              const template = formString(values, 'template') || 'executive';
              const cadence =
                template === 'maintenance_monthly'
                  ? 'monthly'
                  : formString(values, 'cadence') || 'weekly';
              const rawName = formString(values, 'name');
              const name =
                (!rawName ||
                (template === 'maintenance_monthly' && rawName === 'Weekly executive report')
                  ? ''
                  : rawName) ||
                (template === 'maintenance_monthly'
                  ? 'Maintenance costs (monthly)'
                  : 'Executive report');
              await api.createReportSchedule({
                template,
                name,
                cadence,
                timezone: formString(values, 'timezone') || 'Africa/Casablanca',
                dayOfWeek: Number(formString(values, 'dayOfWeek') || 1),
                hourLocal: Number(formString(values, 'hourLocal') || 8),
                locale: formString(values, 'locale') || 'en',
                recipients,
              });
              app.pushToast({
                tone: 'success',
                title: 'Schedule created',
                msg: recipients.map((r) => r.email).join(', '),
              });
              await refreshReports();
            } catch (e) {
              app.pushToast({
                tone: 'danger',
                title: 'Create failed',
                msg: e instanceof Error ? e.message : 'Request failed',
              });
            }
          })();
        }}
        onViewRun={(id) => {
          void api
            .getReportRunHTML(id)
            .then((res) => {
              setReportPreviewSubject(res.subject);
              setReportPreviewHtml(res.html);
            })
            .catch((e) =>
              app.pushToast({
                tone: 'danger',
                title: 'Load failed',
                msg: e instanceof Error ? e.message : 'Request failed',
              }),
            );
        }}
        onRun={(id) => {
          void api
            .runReportSchedule(id)
            .then(() => refreshReports())
            .catch((e) =>
              app.pushToast({
                tone: 'danger',
                title: 'Run failed',
                msg: e instanceof Error ? e.message : 'Request failed',
              }),
            );
        }}
        onDelete={(id) => {
          void api
            .deleteReportSchedule(id)
            .then(() => refreshReports())
            .catch((e) =>
              app.pushToast({
                tone: 'danger',
                title: 'Delete failed',
                msg: e instanceof Error ? e.message : 'Request failed',
              }),
            );
        }}
      />
    );
  } else if (app.view === 'integrations') {
    content = (
      <IntegrationHubView
        tab={integrationsHubTab}
        onTabChange={setIntegrationsHubTab}
        loading={integrationHubLoading}
        planRequired={integrationPlanRequired}
        summary={integrationHubSummary}
        templates={integrationTemplates}
        apiKeys={app.catalog.apiKeys.map((k) => ({
          id: k.id,
          name: k.name,
          prefix: k.prefix,
          scopes: k.scopes,
          created: k.created,
          lastUsed: k.lastUsed,
          status: k.status,
        }))}
        webhooks={app.catalog.webhooks.map((w) => ({
          id: w.id,
          name: w.name,
          endpoint: w.endpoint,
          events: w.events,
          active: w.active,
          successRate: w.successRate,
          lastDelivery: w.lastDelivery,
        }))}
        importJobs={integrationImportJobs}
        guideSections={integrationGuide}
        selectedWebhookId={integrationWebhookId}
        deliveries={integrationDeliveries}
        deliveriesLoading={integrationDeliveriesLoading}
        onSelectWebhook={setIntegrationWebhookId}
        onOpenBilling={() => app.navigate('billing')}
        apiKeyActions={(k) =>
          apiKeyRowActions(app, {
            id: k.id,
            name: k.name,
            prefix: k.prefix,
            scopes: k.scopes,
            created: k.created,
            lastUsed: k.lastUsed || '',
            status: k.status as 'active' | 'revoked',
          })
        }
        webhookActions={(w) => {
          const full = app.catalog.webhooks.find((x) => x.id === w.id);
          return full ? webhookRowActions(app, full) : [];
        }}
        onCreateApiKey={(templateScopes) => {
          void (async () => {
            const base = getCreateFormSpec('apikeys');
            if (!base) return;
            const values = await app.openForm({
              ...base,
              fields: base.fields.map((f) =>
                f.key === 'scopes' && templateScopes
                  ? { ...f, defaultValue: templateScopes }
                  : f,
              ),
            });
            if (!values) return;
            try {
              const res = await api.createApiKey({
                name: formString(values, 'name'),
                scopes: formString(values, 'scopes') || templateScopes || 'read,write',
              });
              await app.refreshCatalog(['apiKeys']);
              void refreshIntegrationsHub();
              const secret = String(res.secret || '');
              app.pushToast({
                tone: 'success',
                title: 'API key created',
                msg: secret
                  ? `Copy now: ${secret}`
                  : 'Secret issued — copy from response if shown once.',
              });
            } catch (e) {
              app.pushToast({
                tone: 'danger',
                title: 'Create failed',
                msg: e instanceof Error ? e.message : 'Request failed',
              });
            }
          })();
        }}
        onCreateWebhook={() => {
          void runCreateFlow('webhooks', app.apiConnected, app.openForm).then(() => {
            void app.refreshCatalog(['webhooks']);
            void refreshIntegrationsHub();
          });
        }}
        onRetryDelivery={(webhookId, deliveryId) => {
          void api
            .retryWebhookDelivery(webhookId, deliveryId)
            .then(() => {
              app.pushToast({
                tone: 'success',
                title: 'Delivery queued',
                msg: deliveryId,
              });
              if (integrationWebhookId === webhookId) {
                setIntegrationDeliveriesLoading(true);
                void api
                  .listWebhookDeliveries(webhookId)
                  .then((res) => {
                    setIntegrationDeliveries(
                      (res.items || []).map((d) => ({
                        id: String(d.id || ''),
                        event: String(d.event || ''),
                        status: String(d.status || ''),
                        httpStatus: typeof d.httpStatus === 'number' ? d.httpStatus : null,
                        attempts: typeof d.attempts === 'number' ? d.attempts : undefined,
                        lastError: d.lastError ? String(d.lastError) : undefined,
                        attemptedAt: String(d.attemptedAt || ''),
                      })),
                    );
                  })
                  .finally(() => setIntegrationDeliveriesLoading(false));
              }
              void refreshIntegrationsHub();
            })
            .catch((e) =>
              app.pushToast({
                tone: 'danger',
                title: 'Retry failed',
                msg: e instanceof Error ? e.message : 'Request failed',
              }),
            );
        }}
        onOpenWebhook={(webhookId) => {
          setIntegrationWebhookId(webhookId);
          setIntegrationsHubTab('deliveries');
        }}
      />
    );
  } else if (
    (app.view === 'schoolCalendar' ||
      app.view === 'rentalAvailability' ||
      app.view === 'jobSchedules') &&
    pagedListModel
  ) {
    content = (
      <CalendarView
        domain={app.view}
        title={t(`nav.${app.view}`, { defaultValue: pagedListModel.title })}
        subtitle={pagedListModel.subtitle}
        primaryLabel={listPrimaryLabel}
        searchPlaceholder={pagedListModel.searchPlaceholder}
        filters={pagedListModel.filters}
        filterValues={app.listFilters}
        columns={pagedListModel.columns}
        rows={pagedListModel.rows}
        count={pagedListModel.count}
        loading={app.loading}
        listQuery={app.listQuery}
        onListSearch={app.setListQuery}
        onPrimary={() => void handleListPrimary()}
        onExport={() => void handleExport(app.view)}
        onFilterChange={app.setListFilter}
        hiddenColumns={hiddenColumns}
        onToggleColumn={(columnId) => {
          setHiddenColumns((prev) => {
            const visibleCount = pagedListModel.columns.filter(
              (c) => !prev.includes(c.id),
            ).length;
            const next = prev.includes(columnId)
              ? prev.filter((id) => id !== columnId)
              : visibleCount <= 1
                ? prev
                : [...prev, columnId];
            saveHiddenColumns(app.view, next);
            return next;
          });
        }}
        savedViews={savedViews}
        onApplySavedView={(view) => {
          app.setListQuery(view.query);
          app.clearListFilters();
          Object.entries(view.filters).forEach(([id, value]) =>
            app.setListFilter(id, value),
          );
          setHiddenColumns(view.hiddenColumns);
          saveHiddenColumns(app.view, view.hiddenColumns);
        }}
        onSaveSavedView={() => {
          void (async () => {
            const name = await app.prompt({
              title: 'Save view',
              message: 'Name this saved view so you can reopen it later.',
              placeholder: 'My view',
              confirmLabel: 'Save',
            });
            if (!name?.trim()) return;
            const cloud =
              (app.entitlements || []).includes('saved_views') && app.apiConnected;
            try {
              if (cloud) {
                const created = await api.createSavedView({
                  view: app.view,
                  name: name.trim(),
                  query: app.listQuery,
                  filters: { ...app.listFilters },
                  hiddenColumns: [...hiddenColumns],
                });
                setSavedViews((prev) => [
                  ...prev,
                  {
                    id: created.id,
                    name: created.name,
                    query: created.query || '',
                    filters: created.filters || {},
                    hiddenColumns: created.hiddenColumns || [],
                  },
                ]);
              } else {
                const next: SavedListView[] = [
                  ...savedViews,
                  {
                    id: `sv_${Date.now()}`,
                    name: name.trim(),
                    query: app.listQuery,
                    filters: { ...app.listFilters },
                    hiddenColumns: [...hiddenColumns],
                  },
                ];
                setSavedViews(next);
                saveSavedViews(app.view, next);
              }
              app.pushToast({
                tone: 'success',
                title: 'View saved',
                msg: name.trim(),
              });
            } catch (e) {
              app.pushToast({
                tone: 'danger',
                title: 'Save failed',
                msg:
                  e instanceof ApiError
                    ? e.message
                    : e instanceof Error
                      ? e.message
                      : 'Request failed',
              });
            }
          })();
        }}
        onDeleteSavedView={(id) => {
          void (async () => {
            const cloud =
              (app.entitlements || []).includes('saved_views') && app.apiConnected;
            try {
              if (cloud) {
                await api.deleteSavedView(id);
              }
              const next = savedViews.filter((v) => v.id !== id);
              setSavedViews(next);
              if (!cloud) saveSavedViews(app.view, next);
            } catch (e) {
              app.pushToast({
                tone: 'danger',
                title: 'Delete failed',
                msg:
                  e instanceof ApiError
                    ? e.message
                    : e instanceof Error
                      ? e.message
                      : 'Request failed',
              });
            }
          })();
        }}
        page={app.listPage}
        pageSize={app.listPageSize}
        total={listPagerTotal}
        onPageChange={app.setListPage}
        onPageSizeChange={app.setListPageSize}
        dark={app.theme === 'dark'}
        schoolExceptions={app.catalog.schoolCalendar}
        schoolRoutes={app.catalog.schoolRoutes}
        onSchoolExceptionClick={(ex) => void manageSchoolCalendarException(app, ex)}
        onSchoolDateClick={(isoDate) => {
          void (async () => {
            if (!requireApi()) return;
            if (!allowWrite) {
              app.pushToast({
                tone: 'danger',
                title: 'Not allowed',
                msg: 'Your role cannot create or modify this resource.',
              });
              return;
            }
            const base = getCreateFormSpec('schoolCalendar');
            if (!base) return;
            const spec = {
              ...base,
              fields: base.fields.map((f) =>
                f.key === 'date' ? { ...f, defaultValue: isoDate } : f,
              ),
            };
            try {
              const values = await app.openForm(spec);
              if (!values) return;
              await api.createSchoolCalendarException({
                date: formString(values, 'date') || isoDate,
                kind: formString(values, 'kind') || 'no_service',
                routeId: formString(values, 'routeId') || undefined,
                altRouteId: formString(values, 'altRouteId') || undefined,
                name: formString(values, 'name') || undefined,
                notes: formString(values, 'notes') || undefined,
              });
              await app.refreshCatalog(['schoolCalendar', 'schoolRoutes']);
              app.pushToast({
                tone: 'success',
                title: t('list.schoolCalendar.primary', {
                  defaultValue: 'Add exception',
                }),
                msg: isoDate,
              });
            } catch (e) {
              app.pushToast({
                tone: 'danger',
                title: 'Create failed',
                msg: e instanceof Error ? e.message : 'Request failed',
              });
            }
          })();
        }}
        onSchoolExceptionReschedule={async (change) => {
          if (!requireApi()) throw new Error('Not connected');
          if (!allowWrite) {
            app.pushToast({
              tone: 'danger',
              title: 'Not allowed',
              msg: 'Your role cannot create or modify this resource.',
            });
            throw new Error('Not allowed');
          }
          try {
            await api.updateSchoolCalendarException(change.exception.id, {
              date: change.date,
            });
            await app.refreshCatalog(['schoolCalendar', 'schoolRoutes']);
            app.pushToast({
              tone: 'success',
              title: t('calendar.exceptionUpdated', {
                defaultValue: 'Exception updated',
              }),
              msg: change.date,
            });
          } catch (e) {
            app.pushToast({
              tone: 'danger',
              title: 'Update failed',
              msg: e instanceof Error ? e.message : 'Request failed',
            });
            throw e instanceof Error ? e : new Error('Update failed');
          }
        }}
        rentalBlocks={app.catalog.rentalAvailability}
        vehicles={app.vehicles}
        onRentalBlockClick={(block) => setRentalBlockDrawer(block)}
        onRentalSlotSelect={(slot) => {
          void (async () => {
            if (!requireApi()) return;
            if (!allowWrite) {
              app.pushToast({
                tone: 'danger',
                title: 'Not allowed',
                msg: 'Your role cannot create or modify this resource.',
              });
              return;
            }
            const base = getCreateFormSpec('rentalAvailability');
            if (!base) return;
            const spec = {
              ...base,
              fields: base.fields.map((f) => {
                if (f.key === 'vehicleId' && slot.vehicleId) {
                  return { ...f, defaultValue: slot.vehicleId };
                }
                if (f.key === 'startAt') {
                  return { ...f, defaultValue: slot.startAt };
                }
                if (f.key === 'endAt') {
                  return { ...f, defaultValue: slot.endAt };
                }
                return f;
              }),
            };
            try {
              const values = await app.openForm(spec);
              if (!values) return;
              await api.createRentalBlock({
                vehicleId: formString(values, 'vehicleId'),
                kind: formString(values, 'kind') || 'blocked',
                startAt: datetimeLocalToRFC3339(formString(values, 'startAt')),
                endAt: datetimeLocalToRFC3339(formString(values, 'endAt')),
                notes: formString(values, 'notes') || undefined,
              });
              await app.refreshCatalog(['rentalAvailability']);
              app.pushToast({
                tone: 'success',
                title: t('list.rentalAvailability.primary', {
                  defaultValue: 'Block vehicle',
                }),
                msg: formString(values, 'vehicleId'),
              });
            } catch (e) {
              app.pushToast({
                tone: 'danger',
                title: 'Create failed',
                msg: e instanceof Error ? e.message : 'Request failed',
              });
            }
          })();
        }}
        onRentalBlockReschedule={async (change) => {
          if (!requireApi()) throw new Error('Not connected');
          if (!allowWrite) {
            app.pushToast({
              tone: 'danger',
              title: 'Not allowed',
              msg: 'Your role cannot create or modify this resource.',
            });
            throw new Error('Not allowed');
          }
          try {
            await api.patchRentalBlock(change.block.id, {
              vehicleId: change.vehicleId,
              startAt: datetimeLocalToRFC3339(change.startAt),
              endAt: datetimeLocalToRFC3339(change.endAt),
            });
            await app.refreshCatalog(['rentalAvailability']);
            app.pushToast({
              tone: 'success',
              title: t('calendar.blockUpdated', {
                defaultValue: 'Block updated',
              }),
              msg: change.block.id,
            });
          } catch (e) {
            app.pushToast({
              tone: 'danger',
              title: 'Update failed',
              msg: e instanceof Error ? e.message : 'Request failed',
            });
            throw e instanceof Error ? e : new Error('Update failed');
          }
        }}
        jobSchedules={app.catalog.jobSchedules}
        onJobScheduleClick={(s) => void manageJobSchedule(app, s, 'edit')}
        onJobScheduleReschedule={async (change) => {
          if (!requireApi()) throw new Error('Not connected');
          if (!allowWrite) {
            app.pushToast({
              tone: 'danger',
              title: 'Not allowed',
              msg: 'Your role cannot create or modify this resource.',
            });
            throw new Error('Not allowed');
          }
          try {
            await api.patchJobSchedule(change.schedule.id, {
              nextRunAt: datetimeLocalToRFC3339(change.nextRunAt),
            });
            await app.refreshCatalog(['jobSchedules', 'jobTemplates']);
            app.pushToast({
              tone: 'success',
              title: t('calendar.scheduleUpdated', {
                defaultValue: 'Schedule updated',
              }),
              msg: change.schedule.name || change.schedule.id,
            });
          } catch (e) {
            app.pushToast({
              tone: 'danger',
              title: 'Update failed',
              msg: e instanceof Error ? e.message : 'Request failed',
            });
            throw e instanceof Error ? e : new Error('Update failed');
          }
        }}
        onJobScheduleDateClick={(isoDate) => {
          void (async () => {
            if (!requireApi()) return;
            if (!allowWrite) {
              app.pushToast({
                tone: 'danger',
                title: 'Not allowed',
                msg: 'Your role cannot create or modify this resource.',
              });
              return;
            }
            const base = getCreateFormSpec('jobSchedules');
            if (!base) return;
            const nextRun = toDateTimeLocalValue(`${isoDate}T08:00:00`);
            const spec = {
              ...base,
              fields: base.fields.map((f) =>
                f.key === 'nextRunAt' ? { ...f, defaultValue: nextRun } : f,
              ),
            };
            try {
              const values = await app.openForm(spec);
              if (!values) return;
              await api.createJobSchedule({
                templateId: formString(values, 'templateId'),
                name: formString(values, 'name') || undefined,
                intervalDays: formString(values, 'intervalDays')
                  ? Number(formString(values, 'intervalDays'))
                  : 7,
                nextRunAt: formString(values, 'nextRunAt')
                  ? datetimeLocalToRFC3339(formString(values, 'nextRunAt'))
                  : undefined,
                active: formString(values, 'active') !== 'false',
              });
              await app.refreshCatalog(['jobSchedules', 'jobTemplates']);
              app.pushToast({
                tone: 'success',
                title: t('list.jobSchedules.primary', {
                  defaultValue: 'Add schedule',
                }),
                msg: isoDate,
              });
            } catch (e) {
              app.pushToast({
                tone: 'danger',
                title: 'Create failed',
                msg: e instanceof Error ? e.message : 'Request failed',
              });
            }
          })();
        }}
      />
    );
  } else if (isListView(app.view) && pagedListModel) {
    const listEntNeed = navItemEntitlement(app.view);
    if (listEntNeed && !(app.entitlements || []).includes(listEntNeed)) {
      content = (
        <div style={{ padding: '24px 28px' }}>
          <h1 style={{ fontSize: 22, fontWeight: 650, margin: '0 0 8px' }}>
            {t(`nav.${app.view}`, { defaultValue: pagedListModel.title })}
          </h1>
          <p style={{ color: 'var(--muted)', margin: '0 0 24px' }}>
            {pagedListModel.subtitle}
          </p>
          <PlanUpgradeEmpty
            title={t('billing.planRequired', { defaultValue: 'Plan required' })}
            entitlement={listEntNeed}
            onOpenBilling={() => app.navigate('billing')}
          />
        </div>
      );
    } else {
      const ListComponent = app.view === 'maintenance' ? MaintenanceView : ListView;
      content = (
      <ListComponent
        {...(app.view === 'maintenance'
          ? {
              workOrders: app.catalog.maintenance.map((w) => ({
                id: w.id,
                status: w.status,
                priority: w.priority,
              })),
              onOpenReportingHub: (app.entitlements || []).includes('analytics')
                ? () => app.navigate('reports')
                : undefined,
              hubReconciliation:
                overviewHubSummary?.maintenance &&
                (app.entitlements || []).includes('analytics')
                  ? {
                      hubTotalMad: overviewHubSummary.maintenance.totalMad,
                      workOrderCount: overviewHubSummary.maintenance.workOrderCount,
                      currency: overviewHubSummary.currency,
                      source: overviewHubSummary.source,
                      periodStart: overviewHubSummary.periodStart,
                      periodEnd: overviewHubSummary.periodEnd,
                      monthTotalMad: maintenanceMonthRollup?.totalMad,
                      monthLabel: maintenanceMonthRollup?.month,
                    }
                  : null,
              faultTriage: (app.entitlements || []).includes('maintenance_depth')
                ? faultTriage
                : null,
              faultTriageLoading:
                (app.entitlements || []).includes('maintenance_depth') && faultTriageLoading,
              canWriteFaultWo: allowWrite,
              creatingFaultWoCode,
              onCreateFaultWorkOrder: (item: FaultTriageItem) => {
                if (!allowWrite) return;
                const key = `${item.vehicleId}:${item.code}`;
                setCreatingFaultWoCode(key);
                void api
                  .createFaultWorkOrder({
                    vehicleId: item.vehicleId,
                    code: item.code,
                    eventId: item.eventId,
                  })
                  .then((res) => {
                    app.pushToast({
                      tone: 'success',
                      title: res.created
                        ? t('maintenance.faults.woCreated')
                        : t('maintenance.faults.woExists'),
                      msg: String(res.workOrderId || ''),
                    });
                    void app.refreshCatalog(['maintenance']);
                    void refreshFaultTriage();
                  })
                  .catch((e) =>
                    app.pushToast({
                      tone: 'danger',
                      title: t('maintenance.faults.woFailed'),
                      msg: e instanceof Error ? e.message : 'Request failed',
                    }),
                  )
                  .finally(() => setCreatingFaultWoCode(null));
              },
              onViewFaultWorkOrder: (workOrderId: string) => {
                const found = app.catalog.maintenance.find((w) => w.id === workOrderId);
                if (found) void manageWorkOrder(app, found, 'edit');
                else app.navigate('maintenance');
              },
            }
          : {})}
        title={t(`nav.${app.view}`, { defaultValue: pagedListModel.title })}
        subtitle={pagedListModel.subtitle}
        primaryLabel={
          !listPrimaryLabel
            ? null
            : app.view === 'vehicles'
              ? t('vehicles.add')
              : app.view === 'maintenance'
                ? t('maintenance.new')
                : app.view === 'drivers'
                  ? t('drivers.add')
                  : listPrimaryLabel
        }
        searchPlaceholder={pagedListModel.searchPlaceholder}
        filters={pagedListModel.filters}
        filterValues={app.listFilters}
        columns={pagedListModel.columns}
        rows={pagedListModel.rows}
        count={pagedListModel.count}
        loading={app.loading}
        listQuery={app.listQuery}
        onListSearch={app.setListQuery}
        onPrimary={() => void handleListPrimary()}
        onExport={() => void handleExport(app.view)}
        onFilterChange={app.setListFilter}
        hiddenColumns={hiddenColumns}
        onToggleColumn={(columnId) => {
          setHiddenColumns((prev) => {
            const visibleCount = pagedListModel.columns.filter(
              (c) => !prev.includes(c.id),
            ).length;
            const next = prev.includes(columnId)
              ? prev.filter((id) => id !== columnId)
              : visibleCount <= 1
                ? prev
                : [...prev, columnId];
            saveHiddenColumns(app.view, next);
            return next;
          });
        }}
        savedViews={savedViews}
        onApplySavedView={(view) => {
          app.setListQuery(view.query);
          app.clearListFilters();
          Object.entries(view.filters).forEach(([id, value]) =>
            app.setListFilter(id, value),
          );
          setHiddenColumns(view.hiddenColumns);
          saveHiddenColumns(app.view, view.hiddenColumns);
        }}
        onSaveSavedView={() => {
          void (async () => {
            const name = await app.prompt({
              title: 'Save view',
              message: 'Name this saved view so you can reopen it later.',
              placeholder: 'My view',
              confirmLabel: 'Save',
            });
            if (!name?.trim()) return;
            const cloud =
              (app.entitlements || []).includes('saved_views') && app.apiConnected;
            try {
              if (cloud) {
                const created = await api.createSavedView({
                  view: app.view,
                  name: name.trim(),
                  query: app.listQuery,
                  filters: { ...app.listFilters },
                  hiddenColumns: [...hiddenColumns],
                });
                setSavedViews((prev) => [
                  ...prev,
                  {
                    id: created.id,
                    name: created.name,
                    query: created.query || '',
                    filters: created.filters || {},
                    hiddenColumns: created.hiddenColumns || [],
                  },
                ]);
              } else {
                const next: SavedListView[] = [
                  ...savedViews,
                  {
                    id: `sv_${Date.now()}`,
                    name: name.trim(),
                    query: app.listQuery,
                    filters: { ...app.listFilters },
                    hiddenColumns: [...hiddenColumns],
                  },
                ];
                setSavedViews(next);
                saveSavedViews(app.view, next);
              }
              app.pushToast({
                tone: 'success',
                title: 'View saved',
                msg: name.trim(),
              });
            } catch (e) {
              app.pushToast({
                tone: 'danger',
                title: 'Save failed',
                msg:
                  e instanceof ApiError
                    ? e.message
                    : e instanceof Error
                      ? e.message
                      : 'Request failed',
              });
            }
          })();
        }}
        onDeleteSavedView={(id) => {
          void (async () => {
            const cloud =
              (app.entitlements || []).includes('saved_views') && app.apiConnected;
            try {
              if (cloud) {
                await api.deleteSavedView(id);
              }
              const next = savedViews.filter((v) => v.id !== id);
              setSavedViews(next);
              if (!cloud) saveSavedViews(app.view, next);
            } catch (e) {
              app.pushToast({
                tone: 'danger',
                title: 'Delete failed',
                msg:
                  e instanceof ApiError
                    ? e.message
                    : e instanceof Error
                      ? e.message
                      : 'Request failed',
              });
            }
          })();
        }}
        page={app.listPage}
        pageSize={app.listPageSize}
        total={listPagerTotal}
        onPageChange={app.setListPage}
        onPageSizeChange={app.setListPageSize}
      />
    );
    }
  } else if (entity) {
    content = (
      <EntityDetailView
        entityKind={entity.entityKind}
        title={entity.title}
        subtitle={entity.subtitle}
        statusLabel={entity.statusLabel}
        statusColor={entity.statusColor}
        statusBackground={entity.statusBackground}
        backLabel={entity.backLabel}
        onBack={() => app.navigate(entity.parent as AppView)}
        tabs={entity.tabs}
        activeTab={entity.activeTab}
        onTabChange={app.setDetailTab}
        actions={entity.actions}
        metrics={entity.metrics}
        details={entity.details}
        related={entity.related}
        showMap={entity.showMap}
        address={entity.address}
        mapMarker={entity.mapMarker}
        photoUrl={entity.photoUrl}
        recordTitle={entity.recordTitle}
        recordNotice={entity.recordNotice}
        recordColumns={entity.recordColumns}
        recordRows={entity.recordRows}
        recordEmpty={
          entity.recordEmpty ? (
            <div style={{ padding: '44px 20px', textAlign: 'center', fontSize: 13, color: 'var(--text-2)' }}>
              Nothing to show here yet.
            </div>
          ) : undefined
        }
        moreActions={(() => {
          const items: ActionMenuItem[] = [
            {
              id: 'copy-title',
              label: 'Copy title',
              icon: 'copy',
              onSelect: () => {
                void navigator.clipboard?.writeText(entity.title);
                app.pushToast({
                  tone: 'success',
                  title: 'Copied',
                  msg: entity.title,
                });
              },
            },
            {
              id: 'export',
              label: 'Export related',
              icon: 'download',
              onSelect: () =>
                void handleExport(
                  entity.entityKind === 'vehicle'
                    ? 'vehicles'
                    : entity.entityKind === 'driver'
                      ? 'drivers'
                      : 'devices',
                ),
            },
          ];
          if (entity.entityKind === 'vehicle') {
            items.push({
              id: 'open-map',
              label: 'Show on map',
              icon: 'map',
              onSelect: () => {
                const v = app.vehicles.find((x) => x.plate === entity.title);
                if (v) {
                  app.setFollow(true);
                  app.navigate('map');
                  app.openVehicle(v);
                } else {
                  app.navigate('map');
                }
              },
            });
          }
          return items;
        })()}
      />
    );
  } else if (trip) {
    content = (
      <TripDetailView
        {...trip}
        onBack={() => app.navigate('trips')}
        onExport={() => void handleExport('trips')}
        onTogglePlay={app.togglePlay}
        onSeek={app.seek}
        onCycleSpeed={app.cyclePlaySpeed}
        moreActions={[
          {
            id: 'copy-id',
            label: 'Copy trip ID',
            icon: 'copy',
            onSelect: () => {
              void navigator.clipboard?.writeText(trip.tripId);
              app.pushToast({
                tone: 'success',
                title: 'Copied',
                msg: trip.tripId,
              });
            },
          },
          {
            id: 'open-vehicle',
            label: `Open vehicle ${trip.plate || ''}`.trim(),
            icon: 'truck',
            onSelect: () => {
              const v = app.vehicles.find((x) => x.plate === trip.plate);
              if (v) app.openVehicleDetail(v);
              else app.navigate('vehicles');
            },
          },
          {
            id: 'export',
            label: 'Export trip',
            icon: 'download',
            onSelect: () => void handleExport('trips'),
          },
        ]}
      />
    );
  } else if (ota) {
    content = (
      <OtaDetailView
        {...ota}
        onBack={() => app.navigate('ota')}
        onRetryFailed={() =>
          void (async () => {
            if (!requireApi() || !ota.campaignId) return;
            try {
              await api.retryFailedCampaign(ota.campaignId);
              await app.refreshCatalog(['ota']);
              app.pushToast({
                tone: 'success',
                title: 'Retrying failures',
                msg: `${ota.failedCount} device(s) re-queued.`,
              });
            } catch (e) {
              app.pushToast({
                tone: 'danger',
                title: 'Retry failed',
                msg: e instanceof Error ? e.message : 'Request failed',
              });
            }
          })()
        }
      />
    );
  } else if (app.view === 'governance') {
    content = (
      <GovernanceView
        enabled={(app.entitlements || []).includes('custom_roles')}
        allowAdmin={allowAdmin}
        onOpenAudit={() => app.navigate('audit')}
      />
    );
  } else if (app.view === 'compliance') {
    content = (
      <ComplianceView
        tab={complianceTab}
        onTabChange={setComplianceTab}
        docs={app.catalog.complianceDocs}
        crossings={app.catalog.iftaCrossings}
        filings={app.catalog.complianceFilings}
        query={app.listQuery}
        onQueryChange={app.setListQuery}
        allowWrite={allowWrite}
        workspaceEnabled={(app.entitlements || []).includes('driver_compliance')}
        onOpenDriver={(id) => {
          app.goDetail('driver', { id, crumb: id });
        }}
        onOpenVehicle={(id) => {
          app.goDetail('vehicle', { id, crumb: id });
        }}
        onAddVehicleDocument={(vehicleId, plate) => {
          void uploadComplianceForEntity(app, {
            entityType: 'vehicle',
            entity: plate || vehicleId,
            entityId: vehicleId,
          });
        }}
        onAddDriverDocument={(driverId, name) => {
          void uploadComplianceForEntity(app, {
            entityType: 'driver',
            entity: name || driverId,
            entityId: driverId,
          });
        }}
        onToast={(msg) => {
          if (msg === 'Upload document') {
            const entityType =
              complianceTab === 'driver'
                ? 'driver'
                : complianceTab === 'vehicle'
                  ? 'vehicle'
                  : 'vehicle';
            void (async () => {
              if (!requireApi()) return;
              const values = await app.openForm(
                editFormSpecs.uploadComplianceDocument({
                  entityType,
                  entity: '',
                  locked: false,
                }),
              );
              if (!values) return;
              await runMutation(
                'Document uploaded',
                async () => {
                  const file = formFile(values, 'file');
                  if (!file) throw new Error('Document file is required.');
                  return api.uploadComplianceDocument({
                    entityType: formString(values, 'entityType') || entityType,
                    entity: formString(values, 'entity'),
                    entityId: formString(values, 'entityId') || undefined,
                    doc: formString(values, 'doc'),
                    expiry: formString(values, 'expiry') || undefined,
                    file,
                  });
                },
                () => app.refreshCatalog(['complianceDocs']),
              );
            })();
            return;
          }
          if (
            msg === 'Create quarter package' ||
            msg === 'IFTA quarter export' ||
            msg === 'Export IFTA package'
          ) {
            void handleExportIftaQuarter();
            return;
          }
          if (msg === 'Export started — check your downloads') {
            void handleExport('compliance');
            return;
          }
          if (msg === 'Download failed') {
            app.pushToast({
              tone: 'danger',
              title: 'Download failed',
              msg: 'Could not download compliance document.',
            });
            return;
          }
          if (msg) {
            app.pushToast({ tone: 'info', title: 'Compliance', msg });
          }
        }}
        onPrimary={
          allowWrite
            ? () => {
                const entityType =
                  complianceTab === 'driver'
                    ? 'driver'
                    : complianceTab === 'vehicle'
                      ? 'vehicle'
                      : 'vehicle';
                void (async () => {
                  if (!requireApi()) return;
                  const values = await app.openForm(
                    editFormSpecs.uploadComplianceDocument({
                      entityType,
                      entity: '',
                      locked: false,
                    }),
                  );
                  if (!values) return;
                  await runMutation(
                    'Document uploaded',
                    async () => {
                      const file = formFile(values, 'file');
                      if (!file) throw new Error('Document file is required.');
                      return api.uploadComplianceDocument({
                        entityType: formString(values, 'entityType') || entityType,
                        entity: formString(values, 'entity'),
                        entityId: formString(values, 'entityId') || undefined,
                        doc: formString(values, 'doc'),
                        expiry: formString(values, 'expiry') || undefined,
                        file,
                      });
                    },
                    () => app.refreshCatalog(['complianceDocs']),
                  );
                })();
              }
            : undefined
        }
        onExport={() => void handleExport('compliance')}
        onCreateQuarterPackage={() => void handleExportIftaQuarter()}
        onPackageFiling={(f) => {
          void runMutation(
            'Package created',
            () => api.packageComplianceFiling(f.id),
            () => app.refreshCatalog(['complianceFilings']),
          );
        }}
        onMarkSubmitted={(f) => {
          void (async () => {
            const values = await app.openForm(
              editFormSpecs.markFilingSubmitted({
                externalRef: f.externalRef,
                notes: f.notes,
              }),
            );
            if (!values) return;
            await runMutation(
              'Marked submitted',
              () =>
                api.submitComplianceFiling(f.id, {
                  externalRef: formString(values, 'externalRef'),
                  notes: formString(values, 'notes'),
                }),
              () => app.refreshCatalog(['complianceFilings']),
            );
          })();
        }}
        onArchiveFiling={(f) => {
          void runMutation(
            'Filing archived',
            () => api.archiveComplianceFiling(f.id),
            () => app.refreshCatalog(['complianceFilings']),
          );
        }}
      />
    );
  } else if (app.view === 'sites') {
    const resetSitePlace = () => {
      setSitePlacing(false);
      setSitePlaceMode(null);
      setSiteDraft(null);
      setSiteRelocateId(null);
    };

    content = (
      <SitesView
        sites={app.catalog.sites}
        selectedId={siteSel}
        onSelect={setSiteSel}
        query={app.listQuery}
        onQueryChange={app.setListQuery}
        placing={sitePlacing}
        placingMode={sitePlaceMode}
        draft={siteDraft}
        onDraftChange={setSiteDraft}
        onCreate={
          allowWrite
            ? () => {
                setSitePlaceMode('create');
                setSiteRelocateId(null);
                setSiteDraft(null);
                setSitePlacing(true);
                app.pushToast({
                  tone: 'info',
                  title: 'Place site',
                  msg: 'Click the map to set the location.',
                });
              }
            : undefined
        }
        onPlaceCancel={resetSitePlace}
        onPlaceConfirm={
          allowWrite
            ? () =>
                void (async () => {
                  if (!requireApi()) return;
                  const pin = siteDraft?.points[0];
                  if (!pin) return;
                  const { x, y } = latLngToMap(pin.lat, pin.lng);

                  if (sitePlaceMode === 'relocate' && siteRelocateId) {
                    const existing = app.catalog.sites.find(
                      (s) => s.id === siteRelocateId,
                    );
                    if (!existing) {
                      resetSitePlace();
                      return;
                    }
                    try {
                      await api.updateSite(siteRelocateId, {
                        name: existing.name,
                        type: existing.type,
                        address: existing.address,
                        city: existing.city,
                        contact: existing.contact,
                        hours: existing.hours,
                        branchId: existing.branchId ?? '',
                        vehiclesPresent: existing.vehiclesPresent,
                        x,
                        y,
                      });
                      await app.refreshCatalog(['sites']);
                      setSiteSel(siteRelocateId);
                      resetSitePlace();
                      app.pushToast({
                        tone: 'success',
                        title: 'Location updated',
                        msg: existing.name,
                      });
                    } catch (e) {
                      app.pushToast({
                        tone: 'danger',
                        title: 'Update failed',
                        msg: e instanceof Error ? e.message : 'Request failed',
                      });
                    }
                    return;
                  }

                  const spec = getCreateFormSpec('sites');
                  if (!spec) return;
                  const values = await app.openForm({
                    ...spec,
                    description: `Location set at ${pin.lat.toFixed(5)}, ${pin.lng.toFixed(5)}`,
                  });
                  if (!values) return;
                  try {
                    const created = (await api.createSite({
                      name: formString(values, 'name'),
                      type: formString(values, 'type') || 'depot',
                      address: formString(values, 'address'),
                      city: formString(values, 'city'),
                      contact: formString(values, 'contact'),
                      ...(formString(values, 'branchId').trim()
                        ? { branchId: formString(values, 'branchId').trim() }
                        : {}),
                      x,
                      y,
                    })) as { id?: string };
                    await app.refreshCatalog(['sites']);
                    if (created?.id) setSiteSel(created.id);
                    resetSitePlace();
                    app.pushToast({
                      tone: 'success',
                      title: 'Site created',
                      msg: formString(values, 'name'),
                    });
                  } catch (e) {
                    app.pushToast({
                      tone: 'danger',
                      title: 'Create failed',
                      msg: e instanceof Error ? e.message : 'Request failed',
                    });
                  }
                })()
            : undefined
        }
        onRelocate={
          allowWrite
            ? (site) => {
                setSitePlaceMode('relocate');
                setSiteRelocateId(site.id);
                setSiteDraft(
                  Number.isFinite(site.lat) && Number.isFinite(site.lng)
                    ? {
                        shape: 'point',
                        points: [{ lat: site.lat, lng: site.lng }],
                      }
                    : null,
                );
                setSitePlacing(true);
                app.pushToast({
                  tone: 'info',
                  title: 'Move site',
                  msg: `Click the map to relocate “${site.name}”.`,
                });
              }
            : undefined
        }
        onEdit={
          allowWrite
            ? (site) =>
                void (async () => {
                  if (!requireApi()) return;
                  const values = await app.openForm(
                    editFormSpecs.editSite({
                      name: site.name,
                      type: site.type,
                      address: site.address,
                      city: site.city,
                      contact: site.contact,
                      hours: site.hours,
                      branchId: site.branchId,
                    }),
                  );
                  if (!values) return;
                  try {
                    const { x, y } =
                      Number.isFinite(site.lat) && Number.isFinite(site.lng)
                        ? latLngToMap(site.lat, site.lng)
                        : { x: site.x ?? 50, y: site.y ?? 50 };
                    await api.updateSite(site.id, {
                      name: formString(values, 'name'),
                      type: formString(values, 'type'),
                      address: formString(values, 'address'),
                      city: formString(values, 'city'),
                      contact: formString(values, 'contact'),
                      hours: formString(values, 'hours'),
                      branchId: formString(values, 'branchId').trim(),
                      vehiclesPresent: site.vehiclesPresent,
                      x,
                      y,
                    });
                    await app.refreshCatalog(['sites']);
                    app.pushToast({
                      tone: 'success',
                      title: 'Site updated',
                      msg: formString(values, 'name') || site.name,
                    });
                  } catch (e) {
                    app.pushToast({
                      tone: 'danger',
                      title: 'Update failed',
                      msg: e instanceof Error ? e.message : 'Request failed',
                    });
                  }
                })()
            : undefined
        }
        onDelete={
          allowWrite
            ? (site) => {
                void (async () => {
                  const ok = await app.confirm({
                    title: 'Delete site',
                    message: `Delete site “${site.name}”?`,
                    confirmLabel: 'Delete',
                    danger: true,
                  });
                  if (!ok) return;
                  if (!requireApi()) return;
                  try {
                    await api.deleteSite(site.id);
                    if (siteSel === site.id) setSiteSel(null);
                    await app.refreshCatalog(['sites']);
                    app.pushToast({
                      tone: 'success',
                      title: 'Site deleted',
                      msg: site.name,
                    });
                  } catch (e) {
                    app.pushToast({
                      tone: 'danger',
                      title: 'Delete failed',
                      msg: e instanceof Error ? e.message : 'Request failed',
                    });
                  }
                })();
              }
            : undefined
        }
      />
    );
  } else if (app.view === 'schoolRoutes') {
    const schoolEntitled = (app.entitlements || []).includes('school_transport');
    const canSchoolWrite = allowWrite && schoolEntitled;
    const requireSchoolWrite = () => {
      if (!requireApi()) return false;
      if (!allowWrite) {
        app.pushToast({
          tone: 'danger',
          title: 'Not allowed',
          msg: 'Your role cannot create or modify this resource.',
        });
        return false;
      }
      if (!schoolEntitled) {
        app.pushToast({
          tone: 'danger',
          title: 'Plan required',
          msg: 'This feature requires the school_transport entitlement (Professional+).',
        });
        return false;
      }
      return true;
    };
    const resetSchoolStopPlace = () => {
      setSchoolStopPlacing(false);
      setSchoolStopPlaceMode(null);
      setSchoolStopDraft(null);
      setSchoolStopRelocateId(null);
    };
    const reloadSchoolStops = () => setSchoolStopsEpoch((n) => n + 1);
    const selectedSchoolRoute =
      schoolRouteItems.find((r) => r.id === schoolRouteSel) ?? null;

    content = (
      <SchoolRoutesView
        routes={schoolRouteItems}
        stops={schoolStops}
        routeGeometry={schoolRouteGeometry ?? undefined}
        selectedRouteId={schoolRouteSel}
        selectedStopId={schoolStopSel}
        onSelectRoute={(id) => {
          setSchoolRouteSel(id);
          setSchoolStopSel(null);
          resetSchoolStopPlace();
        }}
        onSelectStop={setSchoolStopSel}
        query={app.listQuery}
        onQueryChange={app.setListQuery}
        placing={schoolStopPlacing}
        placingMode={schoolStopPlaceMode}
        draft={schoolStopDraft}
        onDraftChange={setSchoolStopDraft}
        onCreateRoute={
          canSchoolWrite
            ? () =>
                void (async () => {
                  if (!requireSchoolWrite()) return;
                  const created = await runCreateFlow(
                    'schoolRoutes',
                    app.apiConnected,
                    app.openForm,
                  );
                  await app.refreshCatalog(['schoolRoutes']);
                  if (
                    created &&
                    typeof created === 'object' &&
                    'id' in created &&
                    typeof (created as { id?: unknown }).id === 'string'
                  ) {
                    setSchoolRouteSel((created as { id: string }).id);
                  }
                })()
            : undefined
        }
        onEditRoute={
          canSchoolWrite
            ? (route) => void manageSchoolRoute(app, route)
            : undefined
        }
        onAddStop={
          canSchoolWrite && selectedSchoolRoute
            ? () => {
                if (!requireSchoolWrite()) return;
                setSchoolStopPlaceMode('create');
                setSchoolStopRelocateId(null);
                setSchoolStopDraft(null);
                setSchoolStopPlacing(true);
                app.pushToast({
                  tone: 'info',
                  title: t('schoolRoutes.placeStopTitle', {
                    defaultValue: 'Place stop',
                  }),
                  msg: t('schoolRoutes.hintClick', {
                    defaultValue: 'Click the map to place the stop',
                  }),
                });
              }
            : undefined
        }
        onPlaceCancel={resetSchoolStopPlace}
        onPlaceConfirm={
          canSchoolWrite
            ? () =>
                void (async () => {
                  if (!requireSchoolWrite()) return;
                  const pin = schoolStopDraft?.points[0];
                  if (!pin || !selectedSchoolRoute) return;

                  if (
                    schoolStopPlaceMode === 'relocate' &&
                    schoolStopRelocateId
                  ) {
                    const existing = schoolStops.find(
                      (s) => s.id === schoolStopRelocateId,
                    );
                    if (!existing) {
                      resetSchoolStopPlace();
                      return;
                    }
                    try {
                      await api.updateSchoolRouteStop(schoolStopRelocateId, {
                        lat: pin.lat,
                        lng: pin.lng,
                      });
                      setSchoolStopSel(schoolStopRelocateId);
                      resetSchoolStopPlace();
                      reloadSchoolStops();
                      app.pushToast({
                        tone: 'success',
                        title: t('schoolRoutes.locationUpdated', {
                          defaultValue: 'Stop moved',
                        }),
                        msg: existing.name,
                      });
                    } catch (e) {
                      app.pushToast({
                        tone: 'danger',
                        title: 'Update failed',
                        msg: e instanceof Error ? e.message : 'Request failed',
                      });
                    }
                    return;
                  }

                  const values = await app.openForm({
                    ...editFormSpecs.addSchoolStop(),
                    description: `Location set at ${pin.lat.toFixed(5)}, ${pin.lng.toFixed(5)}`,
                  });
                  if (!values) return;
                  try {
                    const radiusRaw = formString(values, 'radiusM');
                    const created = (await api.createSchoolRouteStop(
                      selectedSchoolRoute.id,
                      {
                        name: formString(values, 'name'),
                        lat: pin.lat,
                        lng: pin.lng,
                        windowStart:
                          formString(values, 'windowStart') || undefined,
                        windowEnd: formString(values, 'windowEnd') || undefined,
                        radiusM: radiusRaw ? Number(radiusRaw) : undefined,
                        notes: formString(values, 'notes') || undefined,
                      },
                    )) as { id?: string };
                    resetSchoolStopPlace();
                    reloadSchoolStops();
                    if (created?.id) setSchoolStopSel(created.id);
                    app.pushToast({
                      tone: 'success',
                      title: t('schoolRoutes.stopCreated', {
                        defaultValue: 'Stop added',
                      }),
                      msg: formString(values, 'name'),
                    });
                  } catch (e) {
                    app.pushToast({
                      tone: 'danger',
                      title: 'Create failed',
                      msg: e instanceof Error ? e.message : 'Request failed',
                    });
                  }
                })()
            : undefined
        }
        onRelocateStop={
          canSchoolWrite
            ? (stop) => {
                if (!requireSchoolWrite()) return;
                setSchoolStopPlaceMode('relocate');
                setSchoolStopRelocateId(stop.id);
                setSchoolStopDraft(
                  Number.isFinite(stop.lat) && Number.isFinite(stop.lng)
                    ? {
                        shape: 'point',
                        points: [
                          { lat: stop.lat as number, lng: stop.lng as number },
                        ],
                      }
                    : null,
                );
                setSchoolStopPlacing(true);
                app.pushToast({
                  tone: 'info',
                  title: t('schoolRoutes.moveStopTitle', {
                    defaultValue: 'Move stop',
                  }),
                  msg: t('schoolRoutes.hintClick', {
                    defaultValue: 'Click the map to place the stop',
                  }),
                });
              }
            : undefined
        }
        onEditStop={
          canSchoolWrite
            ? (stop) =>
                void (async () => {
                  if (!requireSchoolWrite()) return;
                  const values = await app.openForm(
                    editFormSpecs.editSchoolStop({
                      name: stop.name,
                      windowStart: stop.windowStart,
                      windowEnd: stop.windowEnd,
                      radiusM: stop.radiusM,
                      notes: stop.notes,
                    }),
                  );
                  if (!values) return;
                  try {
                    const radiusRaw = formString(values, 'radiusM');
                    await api.updateSchoolRouteStop(stop.id, {
                      name: formString(values, 'name'),
                      windowStart:
                        formString(values, 'windowStart') || undefined,
                      windowEnd: formString(values, 'windowEnd') || undefined,
                      radiusM: radiusRaw ? Number(radiusRaw) : undefined,
                      notes: formString(values, 'notes') || undefined,
                    });
                    reloadSchoolStops();
                    app.pushToast({
                      tone: 'success',
                      title: t('schoolRoutes.stopUpdated', {
                        defaultValue: 'Stop updated',
                      }),
                      msg: formString(values, 'name') || stop.name,
                    });
                  } catch (e) {
                    app.pushToast({
                      tone: 'danger',
                      title: 'Update failed',
                      msg: e instanceof Error ? e.message : 'Request failed',
                    });
                  }
                })()
            : undefined
        }
        onPassengers={
          canSchoolWrite
            ? (stop) =>
                void (async () => {
                  if (!requireSchoolWrite()) return;
                  await app.refreshCatalog(['schoolStudents']);
                  let currentIds: string[] = [];
                  try {
                    const res = await api.listSchoolStopPassengers(stop.id);
                    currentIds = res.studentIds || [];
                  } catch {
                    /* empty ok */
                  }
                  const values = await app.openForm(
                    editFormSpecs.setSchoolStopPassengers({
                      studentIds: currentIds,
                    }),
                  );
                  if (!values) return;
                  try {
                    const studentIds = formString(values, 'studentIds')
                      .split(/[,\s\n]+/)
                      .map((x) => x.trim())
                      .filter(Boolean);
                    await api.setSchoolStopPassengers(stop.id, studentIds);
                    app.pushToast({
                      tone: 'success',
                      title: t('schoolRoutes.passengersUpdated', {
                        defaultValue: 'Passengers updated',
                      }),
                      msg: stop.name,
                    });
                  } catch (e) {
                    app.pushToast({
                      tone: 'danger',
                      title: 'Passengers update failed',
                      msg: e instanceof Error ? e.message : 'Request failed',
                    });
                  }
                })()
            : undefined
        }
        onDeleteStop={
          canSchoolWrite
            ? (stop) => {
                void (async () => {
                  if (!requireSchoolWrite()) return;
                  const ok = await app.confirm({
                    title: t('schoolRoutes.deleteStopTitle', {
                      defaultValue: 'Delete stop',
                    }),
                    message: t('schoolRoutes.deleteStopConfirm', {
                      name: stop.name,
                      defaultValue: `Delete stop “${stop.name}”?`,
                    }),
                    confirmLabel: t('schoolRoutes.deleteStop', {
                      defaultValue: 'Delete',
                    }),
                    danger: true,
                  });
                  if (!ok) return;
                  try {
                    await api.deleteSchoolRouteStop(stop.id);
                    if (schoolStopSel === stop.id) setSchoolStopSel(null);
                    reloadSchoolStops();
                    app.pushToast({
                      tone: 'success',
                      title: t('schoolRoutes.stopDeleted', {
                        defaultValue: 'Stop deleted',
                      }),
                      msg: stop.name,
                    });
                  } catch (e) {
                    app.pushToast({
                      tone: 'danger',
                      title: 'Delete failed',
                      msg: e instanceof Error ? e.message : 'Request failed',
                    });
                  }
                })();
              }
            : undefined
        }
        onMoveStop={
          canSchoolWrite && selectedSchoolRoute
            ? (stop, direction) =>
                void (async () => {
                  if (!requireSchoolWrite()) return;
                  const ordered = [...schoolStops].sort(
                    (a, b) => a.seq - b.seq || a.name.localeCompare(b.name),
                  );
                  const idx = ordered.findIndex((s) => s.id === stop.id);
                  if (idx < 0) return;
                  const swapWith = direction === 'up' ? idx - 1 : idx + 1;
                  if (swapWith < 0 || swapWith >= ordered.length) return;
                  const next = [...ordered];
                  const tmp = next[idx]!;
                  next[idx] = next[swapWith]!;
                  next[swapWith] = tmp;
                  try {
                    await api.reorderSchoolRouteStops(
                      selectedSchoolRoute.id,
                      next.map((s) => s.id),
                    );
                    reloadSchoolStops();
                  } catch (e) {
                    app.pushToast({
                      tone: 'danger',
                      title: 'Reorder failed',
                      msg: e instanceof Error ? e.message : 'Request failed',
                    });
                  }
                })()
            : undefined
        }
      />
    );
  } else if (app.view === 'geofences') {
    content = (
      <GeofencesView
        geofences={geofenceItems}
        selectedId={geoSel}
        onSelect={(id) => {
          setGeoSel(id);
          setGeoCreating(false);
          setGeoDirty(false);
          setGeoTool(null);
          setGeoDraft(null);
        }}
        creating={geoCreating}
        activeTool={geoTool}
        onToolChange={(tool) => {
          setGeoTool(tool);
          if (!tool && !geoCreating) {
            setGeoDirty(false);
            setGeoDraft(null);
          }
        }}
        draft={geoDraft}
        onDraftChange={(d) => {
          setGeoDraft(d);
          setGeoDirty(Boolean(d && d.points.length > 0));
        }}
        query={app.listQuery}
        onQueryChange={app.setListQuery}
        dirty={geoDirty}
        onUndo={() => {
          if (geoDraft && geoDraft.points.length > 0) {
            const points = geoDraft.points.slice(0, -1);
            if (points.length === 0) {
              setGeoDraft({
                ...geoDraft,
                points: [],
                radiusM: geoDraft.shape === 'circle' ? undefined : geoDraft.radiusM,
              });
              setGeoDirty(false);
            } else {
              const next: LocationMapDraft = { ...geoDraft, points };
              if (next.shape === 'circle' && points.length === 1) {
                next.radiusM = next.radiusM ?? 500;
              }
              setGeoDraft(next);
              setGeoDirty(true);
            }
            return;
          }
          setGeoDirty(false);
          setGeoTool(null);
          setGeoDraft(null);
          setGeoCreating(false);
          app.pushToast({ tone: 'info', title: 'Undo', msg: 'Draft discarded.' });
        }}
        onCancel={() => {
          setGeoDirty(false);
          setGeoTool(null);
          setGeoDraft(null);
          setGeoCreating(false);
        }}
        onPrimary={
          allowWrite
            ? () => {
                setGeoCreating(true);
                setGeoDirty(false);
                setGeoTool('circle');
                setGeoDraft({ shape: 'circle', points: [] });
                app.pushToast({
                  tone: 'info',
                  title: 'Place on map',
                  msg: 'Click to set the center, click again for radius (or switch to Polygon). Then Save & name.',
                });
              }
            : undefined
        }
        onDelete={
          allowWrite
            ? (id) => {
          const g = geofenceItems.find((x) => x.id === id);
          if (!g) return;
          void (async () => {
            const ok = await app.confirm({
              title: 'Delete geofence',
              message: `Delete geofence “${g.name}”? This cannot be undone.`,
              confirmLabel: 'Delete',
              danger: true,
            });
            if (!ok) return;
            if (!requireApi()) return;
            try {
              await api.deleteGeofence(id);
              await app.refreshGeofences();
              if (geoSel === id) setGeoSel(null);
              app.pushToast({
                tone: 'success',
                title: 'Geofence deleted',
                msg: g.name,
              });
            } catch (e) {
              app.pushToast({
                tone: 'danger',
                title: 'Delete failed',
                msg: e instanceof Error ? e.message : 'Request failed',
              });
            }
          })();
        }
            : undefined
        }
        onSave={() => {
          void (async () => {
            if (!requireApi()) return;
            if (!geoDraft) return;
            try {
              if (geoCreating) {
                if (geoDraft.shape === 'polygon' && geoDraft.points.length < 3) {
                  app.pushToast({
                    tone: 'danger',
                    title: 'Save failed',
                    msg: 'Polygon needs at least 3 points.',
                  });
                  return;
                }
                if (
                  geoDraft.shape === 'circle' &&
                  (!geoDraft.points[0] || !(geoDraft.radiusM && geoDraft.radiusM > 0))
                ) {
                  app.pushToast({
                    tone: 'danger',
                    title: 'Save failed',
                    msg: 'Circle needs a center and radius on the map.',
                  });
                  return;
                }
                const shapeHint =
                  geoDraft.shape === 'circle'
                    ? `Circle · ${Math.round(geoDraft.radiusM ?? 0)} m radius`
                    : `Polygon · ${geoDraft.points.length} vertices`;
                const body = await app.openForm(
                  editFormSpecs.geofenceDetails({
                    shape: geoDraft.shape,
                    hint: `${shapeHint}. Geometry is taken from the map.`,
                  }),
                );
                if (!body) return;
                const name = formString(body, 'name').trim();
                if (!name) {
                  app.pushToast({
                    tone: 'danger',
                    title: 'Save failed',
                    msg: 'Name is required.',
                  });
                  return;
                }
                if (geoDraft.shape === 'polygon') {
                  const ring = geoDraft.points;
                  const center = ring[0]!;
                  await api.createGeofence({
                    name,
                    shape: 'polygon',
                    ring,
                    centerLat: center.lat,
                    centerLng: center.lng,
                  });
                } else {
                  const center = geoDraft.points[0]!;
                  await api.createGeofence({
                    name,
                    shape: 'circle',
                    centerLat: center.lat,
                    centerLng: center.lng,
                    radiusM: geoDraft.radiusM,
                  });
                }
                await app.refreshGeofences();
                setGeoDirty(false);
                setGeoTool(null);
                setGeoDraft(null);
                setGeoCreating(false);
                app.pushToast({
                  tone: 'success',
                  title: 'Geofence created',
                  msg: name,
                });
                return;
              }

              const selected = geoSel
                ? geofenceItems.find((g) => g.id === geoSel)
                : null;
              if (!selected) {
                app.pushToast({
                  tone: 'danger',
                  title: 'Save failed',
                  msg: 'Select a geofence to update, or click New geofence.',
                });
                return;
              }
              if (geoDraft.shape === 'polygon') {
                if (geoDraft.points.length < 3) {
                  app.pushToast({
                    tone: 'danger',
                    title: 'Save failed',
                    msg: 'Polygon needs at least 3 points.',
                  });
                  return;
                }
                const ring = geoDraft.points;
                const center = ring[0]!;
                await api.updateGeofence(selected.id, {
                  shape: 'polygon',
                  ring,
                  centerLat: center.lat,
                  centerLng: center.lng,
                });
              } else {
                const center = geoDraft.points[0];
                if (!center || !(geoDraft.radiusM && geoDraft.radiusM > 0)) {
                  app.pushToast({
                    tone: 'danger',
                    title: 'Save failed',
                    msg: 'Circle needs a center and radius.',
                  });
                  return;
                }
                await api.updateGeofence(selected.id, {
                  shape: 'circle',
                  centerLat: center.lat,
                  centerLng: center.lng,
                  radiusM: geoDraft.radiusM,
                });
              }
              await app.refreshGeofences();
              setGeoDirty(false);
              setGeoTool(null);
              setGeoDraft(null);
              app.pushToast({
                tone: 'success',
                title: 'Geofence updated',
                msg: selected.name,
              });
            } catch (e) {
              app.pushToast({
                tone: 'danger',
                title: 'Save failed',
                msg: e instanceof Error ? e.message : 'Request failed',
              });
            }
          })();
        }}
        onToggleActive={(id, active) => {
          if (!app.apiConnected) {
            app.pushToast({
              tone: 'danger',
              title: 'Update failed',
              msg: 'Not connected to the API.',
            });
            return;
          }
          app.setGeofences((prev) =>
            prev.map((g) => (g.id === id ? { ...g, active } : g)),
          );
          void api.setGeofenceActive(id, active).then(
            () =>
              app.pushToast({
                tone: 'success',
                title: active ? 'Activated' : 'Paused',
                msg: id,
              }),
            (err: unknown) => {
              app.setGeofences((prev) =>
                prev.map((g) => (g.id === id ? { ...g, active: !active } : g)),
              );
              app.pushToast({
                tone: 'danger',
                title: 'Update failed',
                msg: err instanceof Error ? err.message : 'Could not change geofence state.',
              });
            },
          );
        }}
      />
    );
  } else if (app.view === 'billing') {
    content = (
      <BillingView
        onToast={(msg) =>
          app.pushToast({
            tone: 'danger',
            title: 'Billing',
            msg: msg || 'Request failed',
          })
        }
      />
    );
  } else if (app.view === 'sso') {
    content = (
      <SsoView
        connections={app.catalog.sso}
        onAddConnection={() =>
          void runMutation(
            'SSO connection created',
            () => runCreateFlow('sso', app.apiConnected, app.openForm),
            () => app.refreshCatalog(['sso']),
          )
        }
        onTestConnection={(id) =>
          void (async () => {
            if (!requireApi()) return;
            try {
              const res = await api.testSsoConnection(id);
              const ok = res.success !== false;
              app.pushToast({
                tone: ok ? 'success' : 'danger',
                title: ok ? 'IdP reachable' : 'Test failed',
                msg: ok
                  ? String(res.issuer || res.metadataUrl || id)
                  : String(res.error || 'IdP metadata probe failed'),
              });
            } catch (e) {
              app.pushToast({
                tone: 'danger',
                title: 'Test failed',
                msg: e instanceof Error ? e.message : 'Request failed',
              });
            }
          })()
        }
        onSync={(id) =>
          void (async () => {
            if (!requireApi()) return;
            try {
              const res = await api.syncSsoConnection(id);
              await app.refreshCatalog(['sso', 'users']);
              app.pushToast({
                tone: 'success',
                title: 'Directory sync',
                msg: String(
                  res.message ||
                    `Imported ${String(res.imported ?? 0)} user(s)`,
                ),
              });
            } catch (e) {
              app.pushToast({
                tone: 'danger',
                title: 'Sync failed',
                msg: e instanceof Error ? e.message : 'Request failed',
              });
            }
          })()
        }
        onRotateScimToken={(c) =>
          void (async () => {
            if (!requireApi()) return;
            try {
              const apiRoot =
                (import.meta.env.VITE_API_BASE_URL as string | undefined)?.replace(
                  /\/$/,
                  '',
                ) ||
                (() => {
                  const base = (
                    (import.meta.env.VITE_API_BASE as string | undefined) || '/api/v1'
                  ).replace(/\/$/, '');
                  if (/^https?:\/\//i.test(base)) return base;
                  return `${window.location.origin}${base.startsWith('/') ? base : `/${base}`}`;
                })();
              const base =
                c.scimBaseUrl || `${apiRoot}/scim/v2`;
              const res = await api.rotateScimToken(c.id, { scimBaseUrl: base });
              await app.refreshCatalog(['sso']);
              const token = String(res.scimToken || '');
              if (token && navigator.clipboard?.writeText) {
                await navigator.clipboard.writeText(token);
              }
              app.pushToast({
                tone: 'success',
                title: c.scimTokenConfigured ? 'SCIM token rotated' : 'SCIM token generated',
                msg: token
                  ? `Secret copied to clipboard · base ${String(res.scimBaseUrl || base)}`
                  : 'Token issued — copy it from the API response if needed',
              });
            } catch (e) {
              app.pushToast({
                tone: 'danger',
                title: 'SCIM token failed',
                msg: e instanceof Error ? e.message : 'Request failed',
              });
            }
          })()
        }
        onSelect={
          allowAdmin
            ? (c) =>
                void (async () => {
                  if (!requireApi()) return;
                  const values = await app.openForm(
                    editFormSpecs.editSso({
                      name: c.name,
                      protocol: c.protocol,
                      domain: c.domain,
                      scimBaseUrl: c.scimBaseUrl,
                      defaultRole: c.defaultRole,
                    }),
                  );
                  if (!values) return;
                  try {
                    await api.updateSsoConnection(c.id, {
                      name: formString(values, 'name'),
                      protocol: (formString(values, 'protocol') || c.protocol).toLowerCase(),
                      domain: formString(values, 'domain'),
                      scimBaseUrl: formString(values, 'scimBaseUrl'),
                      defaultRole: formString(values, 'defaultRole') || 'Viewer',
                    });
                    await app.refreshCatalog(['sso']);
                    app.pushToast({
                      tone: 'success',
                      title: 'SSO connection updated',
                      msg: formString(values, 'name') || c.name,
                    });
                  } catch (e) {
                    app.pushToast({
                      tone: 'danger',
                      title: 'Update failed',
                      msg: e instanceof Error ? e.message : 'Request failed',
                    });
                  }
                })()
            : undefined
        }
        onDelete={
          allowAdmin
            ? (c) => {
                void (async () => {
                  const ok = await app.confirm({
                    title: 'Delete SSO connection',
                    message: `Delete SSO connection “${c.name}”?`,
                    confirmLabel: 'Delete',
                    danger: true,
                  });
                  if (!ok) return;
                  if (!requireApi()) return;
                  try {
                    await api.deleteSsoConnection(c.id);
                    await app.refreshCatalog(['sso']);
                    app.pushToast({
                      tone: 'success',
                      title: 'SSO connection deleted',
                      msg: c.name,
                    });
                  } catch (e) {
                    app.pushToast({
                      tone: 'danger',
                      title: 'Delete failed',
                      msg: e instanceof Error ? e.message : 'Request failed',
                    });
                  }
                })();
              }
            : undefined
        }
        onToast={(msg) => {
          if (msg === 'New SSO connection wizard') return;
          if (msg) {
            app.pushToast({ tone: 'info', title: 'SSO', msg });
          }
        }}
      />
    );
  } else if (app.view === 'dlq') {
    content = allowAdmin ? (
      <DlqView
        entries={dlqEntries}
        loading={dlqLoading}
        statusFilter={dlqStatus}
        onStatusFilterChange={setDlqStatus}
        onRefresh={() => void refreshDlq()}
        onReplay={(id) => {
          void (async () => {
            const ok = await app.confirm({
              title: 'Replay DLQ entry',
              message: `Replay DLQ entry ${id}?`,
              confirmLabel: 'Replay',
            });
            if (!ok) return;
            if (!requireApi()) return;
            try {
              await api.replayDlq(id);
              app.pushToast({
                tone: 'success',
                title: 'Replay queued',
                msg: id,
              });
              await refreshDlq();
            } catch (e) {
              app.pushToast({
                tone: 'danger',
                title: 'Replay failed',
                msg: e instanceof Error ? e.message : 'Request failed',
              });
            }
          })();
        }}
        onDiscard={(id) => {
          void (async () => {
            const ok = await app.confirm({
              title: 'Discard DLQ entry',
              message: `Discard DLQ entry ${id}?`,
              confirmLabel: 'Discard',
              danger: true,
            });
            if (!ok) return;
            if (!requireApi()) return;
            try {
              await api.discardDlq(id);
              app.pushToast({
                tone: 'success',
                title: 'Entry discarded',
                msg: id,
              });
              await refreshDlq();
            } catch (e) {
              app.pushToast({
                tone: 'danger',
                title: 'Discard failed',
                msg: e instanceof Error ? e.message : 'Request failed',
              });
            }
          })();
        }}
      />
    ) : (
      <PlaceholderView
        title={t('dlq.title')}
        description={t('dlq.adminRequired')}
        icon="archive"
        onBackToOverview={() => app.navigate('overview')}
        onOpenMap={() => app.navigate('map')}
      />
    );
  } else if (!BUILT_VIEWS.includes(app.view)) {
    content = (
      <PlaceholderView
        title={curNav.label}
        icon={curNav.icon}
        onBackToOverview={() => app.navigate('overview')}
        onOpenMap={() => app.navigate('map')}
      />
    );
  }

  const alertTimeline = app.alertDrawer
    ? buildAlertTimeline(app.alertDrawer)
    : [];

  return (
    <AppShell
      navOpen={navOpen}
      onNavClose={() => setNavOpen(false)}
      banner={
        <>
          <OfflineBanner />
          {app.billing?.status?.toLowerCase() === 'trialing' ? (
            <TrialBanner
              daysLeft={app.billing.trialDaysLeft ?? 0}
              endsAt={app.billing.trialEndsAt}
              checkoutAvailable={app.billing.checkoutAvailable}
              onOpenBilling={() => app.navigate('billing')}
              onContact={() => {
                window.location.href =
                  'mailto:sales@ostoul.com?subject=Convert%20Ostoul%20trial';
              }}
              onCheckout={() => {
                void (async () => {
                  const plan =
                    app.billing?.plan === 'starter' || !app.billing?.plan
                      ? 'professional'
                      : app.billing.plan;
                  try {
                    const sess = await api.createBillingCheckoutSession({
                      plan,
                      successUrl: `${window.location.origin}/billing?checkout=success`,
                      cancelUrl: `${window.location.origin}/billing?checkout=cancel`,
                    });
                    if (sess.url) {
                      if (!isAllowedExternalRedirect(sess.url, 'stripe')) {
                        app.pushToast({
                          tone: 'danger',
                          title: t('billing.redirectBlocked'),
                        });
                        return;
                      }
                      window.location.href = sess.url;
                      return;
                    }
                    app.navigate('billing');
                  } catch {
                    app.navigate('billing');
                  }
                })();
              }}
            />
          ) : null}
          {pushPromptOpen ? (
            <div className={layoutStyles.offlineBanner} role="status">
              <p className={layoutStyles.offlineBannerText}>
                {t('pwa.pushPrompt', {
                  defaultValue:
                    'Enable browser notifications for fleet alerts on this device?',
                })}
              </p>
              <div className={layoutStyles.trialBannerActions}>
                <Button
                  variant="primary"
                  onClick={() => {
                    void (async () => {
                      try {
                        const me = await api.me();
                        if (!me.vapidPublicKey) {
                          setPushPromptOpen(false);
                          return;
                        }
                        await api.updateNotificationPrefs({ webpush: true });
                        await subscribeWebPush(me.vapidPublicKey);
                        app.pushToast({
                          tone: 'success',
                          title: 'Push enabled',
                          msg: '',
                        });
                      } catch (e) {
                        app.pushToast({
                          tone: 'danger',
                          title: 'Push enable failed',
                          msg: e instanceof Error ? e.message : 'Request failed',
                        });
                      } finally {
                        setPushPromptOpen(false);
                      }
                    })();
                  }}
                >
                  {t('pwa.pushEnable', { defaultValue: 'Enable' })}
                </Button>
                <Button
                  variant="secondary"
                  onClick={() => {
                    try {
                      sessionStorage.setItem('ostoul_push_prompt_dismissed', '1');
                    } catch {
                      /* ignore */
                    }
                    setPushPromptOpen(false);
                  }}
                >
                  {t('pwa.pushLater', { defaultValue: 'Not now' })}
                </Button>
              </div>
            </div>
          ) : null}
        </>
      }
      sidebar={
        <Sidebar
          activeView={PARENT_VIEW_LOOKUP[app.view] || app.view}
          onNavigate={(view) => app.navigate(view as AppView)}
          onCloseNav={() => setNavOpen(false)}
          onOrgClick={
            orgChromeMode(orgCount, isDriverRole(userRoles)) === 'switcher'
              ? () => void openOrgSwitcher()
              : undefined
          }
          onSettingsClick={() => void openSettings()}
          orgName={currentOrg?.name}
          orgMeta={
            isDriverRole(userRoles)
              ? undefined
              : currentOrg?.plan
                ? billingPlanLabel(currentOrg.plan, t)
                : undefined
          }
          orgInitials={(currentOrg?.name || 'OR')
            .split(/\s+/)
            .map((w) => w[0])
            .join('')
            .slice(0, 2)
            .toUpperCase()}
          orgChrome={orgChromeMode(orgCount, isDriverRole(userRoles))}
          badges={navBadges}
          groupBadges={groupBadges}
          userName={
            app.apiUser?.name ||
            app.apiUserEmail?.split('@')[0] ||
            'Signed in'
          }
          userRole={app.apiUser?.roles?.[0] || '—'}
          userRoles={app.apiUser?.roles}
          entitlements={app.entitlements}
          userInitials={userInitials(app.apiUser)}
        />
      }
      topbar={
        <Topbar
          breadcrumbs={breadcrumbs}
          density={app.density}
          theme={app.theme}
          onOpenCommandPalette={app.openCmdk}
          onToggleDensity={app.toggleDensity}
          onToggleTheme={app.toggleTheme}
          searchPlaceholder={
            isDriverRole(userRoles) ? t('topbar.searchMyJobs') : undefined
          }
          showDensity={!isDriverRole(userRoles)}
          showCommandHint={!isDriverRole(userRoles)}
          onNavToggle={() => setNavOpen((o) => !o)}
          onNotifications={() => {
            setNotifOpen((o) => !o);
            if (!notifOpen) void refreshNotifications();
          }}
          onHelp={() => {
            const helpUrl =
              (import.meta.env.VITE_HELP_URL as string | undefined)?.trim() ||
              'https://github.com/siramine/ostoul-web/blob/main/README.md';
            window.open(helpUrl, '_blank', 'noopener,noreferrer');
          }}
          accountMenuItems={[
            {
              id: 'settings',
              label: t('account.menu.settings', { defaultValue: 'Profile & settings' }),
              onSelect: () => {
                void openSettings();
              },
            },
            ...(allowAdmin
              ? [
                  {
                    id: 'org-profile',
                    label: t('account.menu.orgProfile', {
                      defaultValue: 'Organization profile',
                    }),
                    onSelect: () => {
                      void openOrgProfile();
                    },
                  },
                ]
              : []),
            {
              id: 'change-password',
              label: t('account.menu.changePassword', { defaultValue: 'Change password' }),
              onSelect: () => {
                void openSettings();
              },
            },
            {
              id: 'logout',
              label: t('account.menu.logout', { defaultValue: 'Sign out' }),
              danger: true,
              onSelect: () => {
                void app.logout();
              },
            },
          ]}
          notificationCount={unreadNotifs}
          notificationPanel={
            <NotificationPanel
              open={notifOpen}
              items={notifItems}
              loading={notifLoading}
              onClose={() => setNotifOpen(false)}
              onMarkRead={(id) => {
                void (async () => {
                  try {
                    await api.markNotificationRead(id);
                    await refreshNotifications();
                  } catch {
                    /* ignore */
                  }
                })();
              }}
              onMarkAllRead={() => {
                void (async () => {
                  try {
                    await api.markAllNotificationsRead();
                    await refreshNotifications();
                  } catch {
                    /* ignore */
                  }
                })();
              }}
            />
          }
          connected={app.apiConnected}
          avatarInitials={userInitials(app.apiUser)}
        />
      }
      overlays={
        <>
          <CommandPalette
            open={app.cmdk}
            query={app.cmdkQuery}
            onQueryChange={app.setCmdkQuery}
            results={cmdkResults}
            onClose={app.closeCmdk}
          />
          <VehicleDrawer
            vehicle={app.drawer}
            metrics={drawerMetrics}
            alerts={drawerAlerts}
            onClose={app.closeDrawer}
            onFollow={() => {
              if (!app.drawer) return;
              const v = app.drawer;
              app.setFollow(true);
              if (app.view !== 'map') app.navigate('map');
              app.openVehicle(v);
            }}
            onOpenDetail={() => {
              if (app.drawer) app.openVehicleDetail(app.drawer);
            }}
          />
          <AlertDrawer
            alert={app.alertDrawer}
            timeline={alertTimeline}
            note={alertNote}
            onNoteChange={(value) => {
              setAlertNote(value);
              const alertId = app.alertDrawer?.id;
              if (!alertId) return;
              if (alertNoteTimer.current != null) {
                window.clearTimeout(alertNoteTimer.current);
              }
              alertNoteTimer.current = window.setTimeout(() => {
                void api.patchAlertNotes(alertId, value).catch(() => {
                  /* keep local draft; next edit retries */
                });
              }, 500);
            }}
            onClose={app.closeAlertDrawer}
            onAcknowledge={app.ackOne}
            onResolve={app.resolveOne}
            onAssign={app.assignOne}
            onOpenVehicle={linkVehicle(
              app,
              app.alertDrawer?.vehicleId || app.alertDrawer?.plate,
            )}
            canCreateCoaching={
              allowWrite &&
              (app.entitlements || []).includes('driver_safety') &&
              Boolean(app.alertDrawer?.id)
            }
            creatingCoaching={creatingCoachingFromAlert}
            onCreateCoaching={() => {
              const alert = app.alertDrawer;
              if (!alert?.id || !allowWrite) return;
              setCreatingCoachingFromAlert(true);
              void api
                .createCoaching({ alertId: alert.id })
                .then((item) => {
                  app.pushToast({
                    tone: 'success',
                    title: t('alertDrawer.coachingCreated', {
                      defaultValue: 'Coaching created',
                    }),
                    msg: String(item.id || ''),
                  });
                  app.navigate('driverSafety');
                  setDriverSafetyTab('coaching');
                })
                .catch((e) =>
                  app.pushToast({
                    tone: 'danger',
                    title: t('alertDrawer.coachingFailed', {
                      defaultValue: 'Could not create coaching',
                    }),
                    msg: e instanceof Error ? e.message : 'Request failed',
                  }),
                )
                .finally(() => setCreatingCoachingFromAlert(false));
            }}
          />
          <RentalBlockDrawer
            block={rentalBlockDrawer}
            vehicle={
              rentalBlockDrawer
                ? app.vehicles.find((v) => v.id === rentalBlockDrawer.vehicleId) ||
                  null
                : null
            }
            onClose={() => setRentalBlockDrawer(null)}
            onOpenVehicle={
              rentalBlockDrawer
                ? linkVehicle(app, rentalBlockDrawer.vehicleId)
                : undefined
            }
            onOpenAgreement={
              rentalBlockDrawer?.agreementId
                ? () => {
                    const block = rentalBlockDrawer;
                    const agreementId = block?.agreementId;
                    if (!agreementId) return;
                    const agreement = app.catalog.rentalAgreements.find(
                      (a) => a.id === agreementId,
                    );
                    setRentalBlockDrawer(null);
                    if (agreement) {
                      void manageRentalAgreement(app, agreement, 'edit');
                    } else {
                      app.pushToast({
                        tone: 'info',
                        title: agreementId,
                        msg: 'Open Agreements to manage this booking.',
                      });
                    }
                  }
                : undefined
            }
            onEditBlock={
              rentalBlockDrawer && !rentalBlockDrawer.agreementId && allowWrite
                ? () => {
                    const block = rentalBlockDrawer;
                    setRentalBlockDrawer(null);
                    void manageRentalBlock(app, block, 'edit');
                  }
                : undefined
            }
            onDeleteBlock={
              rentalBlockDrawer && !rentalBlockDrawer.agreementId && allowWrite
                ? () => {
                    const block = rentalBlockDrawer;
                    setRentalBlockDrawer(null);
                    void manageRentalBlock(app, block, 'delete');
                  }
                : undefined
            }
          />
          <ToastStack toasts={app.toasts} />
        </>
      }
    >
      {content}
    </AppShell>
  );
}

const PARENT_VIEW_LOOKUP: Partial<Record<AppView, AppView>> = {
  trip: 'trips',
  vehicle: 'vehicles',
  device: 'devices',
  driver: 'drivers',
  asset: 'assets',
  otaDetail: 'ota',
  job: 'jobs',
  jobEditor: 'jobs',
  jobTemplateEditor: 'jobTemplates',
  rentalCustomerHistory: 'rentalCustomers',
};

export default function App() {
  return (
    <OstoulProvider>
      <AppContent />
    </OstoulProvider>
  );
}
