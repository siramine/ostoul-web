/** Browser API client for Ostoul Fleet Control */

const LEGACY_TOKEN_KEY = 'ostoul_token';
const REFRESH_KEY = 'ostoul_refresh';
const TENANT_KEY = 'ostoul_tenant';
const EMAIL_KEY = 'ostoul_email';
const REQUESTED_WITH = 'OstoulWeb';

/** Access JWT — memory only (IPC W1 / D1). */
let accessTokenMem: string | null = null;

/** Single-flight refresh so parallel 401s share one POST /auth/refresh. */
let refreshInFlight: Promise<boolean> | null = null;

try {
  const legacy = localStorage.getItem(LEGACY_TOKEN_KEY);
  if (legacy) {
    accessTokenMem = legacy;
    localStorage.removeItem(LEGACY_TOKEN_KEY);
  }
} catch {
  /* ignore */
}

export function apiBase(): string {
  const fromEnv = import.meta.env.VITE_API_BASE as string | undefined;
  return (fromEnv || '/api/v1').replace(/\/$/, '');
}

export function getToken(): string | null {
  return accessTokenMem;
}

export function getRefreshToken(): string | null {
  try {
    return localStorage.getItem(REFRESH_KEY);
  } catch {
    return null;
  }
}

export function setSession(
  token: string,
  tenantId: string,
  email?: string,
  refreshToken?: string | null,
) {
  accessTokenMem = token;
  try {
    localStorage.removeItem(LEGACY_TOKEN_KEY);
    localStorage.setItem(TENANT_KEY, tenantId);
    if (email) localStorage.setItem(EMAIL_KEY, email);
    if (refreshToken) localStorage.setItem(REFRESH_KEY, refreshToken);
  } catch {
    /* ignore quota / private mode */
  }
}

export function clearSession() {
  accessTokenMem = null;
  refreshInFlight = null;
  try {
    localStorage.removeItem(LEGACY_TOKEN_KEY);
    localStorage.removeItem(REFRESH_KEY);
    localStorage.removeItem(TENANT_KEY);
    localStorage.removeItem(EMAIL_KEY);
  } catch {
    /* ignore */
  }
}

export function getTenantId(): string | null {
  try {
    return localStorage.getItem(TENANT_KEY);
  } catch {
    return null;
  }
}

export function getStoredEmail(): string | null {
  try {
    return localStorage.getItem(EMAIL_KEY);
  } catch {
    return null;
  }
}

export class ApiError extends Error {
  status: number;
  code?: string;
  meta?: Record<string, string>;
  constructor(status: number, message: string, code?: string, meta?: Record<string, string>) {
    super(message);
    this.status = status;
    this.code = code;
    this.meta = meta;
  }
}

type UnauthorizedHandler = () => void;
let unauthorizedHandler: UnauthorizedHandler | null = null;

/** Register a listener for authenticated 401s (forces login shell). */
export function onUnauthorized(handler: UnauthorizedHandler | null) {
  unauthorizedHandler = handler;
}

function notifyUnauthorized() {
  clearSession();
  try {
    unauthorizedHandler?.();
  } catch {
    /* ignore listener errors */
  }
}

function isAuthBootstrapPath(path: string): boolean {
  return (
    path.startsWith('/auth/login') ||
    path.startsWith('/auth/refresh') ||
    path.startsWith('/auth/signup') ||
    path.startsWith('/auth/verify-email') ||
    path.startsWith('/auth/resend-verification') ||
    path.startsWith('/auth/forgot-password') ||
    path.startsWith('/auth/reset-password') ||
    path.startsWith('/auth/accept-invite') ||
    path.startsWith('/auth/sso/') ||
    path.startsWith('/auth/mfa/totp/verify')
  );
}

async function refreshAccessToken(): Promise<boolean> {
  if (refreshInFlight) return refreshInFlight;
  refreshInFlight = (async () => {
    const refresh = getRefreshToken();
    const headers = new Headers({
      'Content-Type': 'application/json',
      'X-Ostoul-Requested-With': REQUESTED_WITH,
    });
    try {
      const res = await fetch(`${apiBase()}/auth/refresh`, {
        method: 'POST',
        headers,
        credentials: 'include',
        body: JSON.stringify(refresh ? { refreshToken: refresh } : {}),
      });
      if (!res.ok) return false;
      const text = await res.text();
      let body: LoginResponse | null = null;
      if (text) {
        try {
          body = JSON.parse(text) as LoginResponse;
        } catch {
          return false;
        }
      }
      if (!body?.accessToken || !body.user?.tenantId) return false;
      setSession(
        body.accessToken,
        body.user.tenantId,
        body.user.email,
        body.refreshToken ?? null,
      );
      return true;
    } catch {
      return false;
    } finally {
      refreshInFlight = null;
    }
  })();
  return refreshInFlight;
}

async function request<T>(
  path: string,
  init: RequestInit = {},
  auth = true,
  retried = false,
): Promise<T> {
  const headers = new Headers(init.headers);
  const isFormData = typeof FormData !== 'undefined' && init.body instanceof FormData;
  if (!headers.has('Content-Type') && init.body && !isFormData) {
    headers.set('Content-Type', 'application/json');
  }
  if (!headers.has('X-Ostoul-Requested-With')) {
    headers.set('X-Ostoul-Requested-With', REQUESTED_WITH);
  }
  if (auth) {
    const token = getToken();
    if (token) headers.set('Authorization', `Bearer ${token}`);
    const tenant = getTenantId();
    if (tenant) headers.set('X-Org-Id', tenant);
  }
  const res = await fetch(`${apiBase()}${path}`, {
    ...init,
    headers,
    credentials: init.credentials ?? 'include',
  });
  if (res.status === 204) return undefined as T;
  const text = await res.text();
  let body: unknown = null;
  if (text) {
    try {
      body = JSON.parse(text);
    } catch {
      body = text;
    }
  }
  if (!res.ok) {
    if (
      res.status === 401 &&
      auth &&
      !retried &&
      !isAuthBootstrapPath(path)
    ) {
      const ok = await refreshAccessToken();
      if (ok) {
        return request<T>(path, init, auth, true);
      }
      notifyUnauthorized();
    } else if (res.status === 401 && auth) {
      notifyUnauthorized();
    } else if (res.status === 401) {
      clearSession();
    }
    const errObj = body as {
      error?: { message?: string; code?: string; meta?: Record<string, string> };
    } | null;
    throw new ApiError(
      res.status,
      errObj?.error?.message || res.statusText || 'request failed',
      errObj?.error?.code,
      errObj?.error?.meta,
    );
  }
  return body as T;
}

export interface LoginResponse {
  accessToken?: string;
  tokenType?: string;
  expiresIn?: number;
  refreshToken?: string;
  refreshExpiresIn?: number;
  user: AuthUser;
  mfaRequired?: boolean;
  mfaEnrollmentRequired?: boolean;
  mfaToken?: string;
}

export interface SignupResponse extends Partial<LoginResponse> {
  requiresEmailVerification?: boolean;
  email?: string;
  warning?: string;
}

export class EmailVerificationRequiredError extends Error {
  readonly email: string;

  constructor(email: string) {
    super('Email verification required');
    this.name = 'EmailVerificationRequiredError';
    this.email = email;
  }
}

export class MfaChallengeRequiredError extends Error {
  readonly mfaToken: string;
  readonly enrollment: boolean;
  readonly email: string;

  constructor(mfaToken: string, enrollment: boolean, email: string) {
    super(enrollment ? 'MFA enrollment required' : 'MFA required');
    this.name = 'MfaChallengeRequiredError';
    this.mfaToken = mfaToken;
    this.enrollment = enrollment;
    this.email = email;
  }
}

export interface AuthUser {
  userId: string;
  tenantId: string;
  email: string;
  name?: string;
  roles: string[];
  /** Linked catalog driver when user is a Driver role. */
  driverId?: string;
}

export interface NotificationPrefs {
  email: boolean;
  sms: boolean;
  webpush: boolean;
}

export interface NotifyProviders {
  email: boolean;
  sms: boolean;
  webpush: boolean;
}

export const emptyNotificationPrefs = (): NotificationPrefs => ({
  email: false,
  sms: false,
  webpush: false,
});

export const emptyNotifyProviders = (): NotifyProviders => ({
  email: false,
  sms: false,
  webpush: false,
});

export interface MeResponse {
  user: AuthUser;
  roles?: string[];
  notificationPrefs?: NotificationPrefs;
  providers?: NotifyProviders;
  mfaEnabled?: boolean;
  vapidPublicKey?: string;
}

export interface Page<T> {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
}

export interface AnalyticsHubTemplate {
  id: string;
  kind: 'scheduled' | 'on_demand' | 'vertical';
  titleKey: string;
  descriptionKey?: string;
  entitlement?: string;
  entitled: boolean;
  cadences?: string[];
  formats?: string[];
  path: string;
}

export interface AnalyticsHubSummary {
  periodStart?: string;
  periodEnd?: string;
  currency: string;
  source: string;
  operations: {
    distanceKm: number;
    completedJobs: number;
    lateJobs: number;
    openAlerts: number;
    maintenanceDue: number;
    activeVehicles: number;
    staleOrOffline: number;
  };
  fuel: {
    liters: number;
    costMad: number;
    idleLiters: number;
    idleCostMad: number;
    idleHours: number;
    anomalies?: number;
    idleDataQuality?: string;
  };
  maintenance?: {
    partsMad: number;
    labourMad: number;
    totalMad: number;
    workOrderCount: number;
  };
  reliability?: {
    totalVehicles: number;
    staleOrOffline: number;
    openSupportTickets?: number;
  };
  totalCostMad: number;
}

export interface ApiVehicle {
  id: string;
  tenantId: string;
  fleetId?: string;
  branchId?: string;
  plate: string;
  model: string;
  vin?: string;
  classId?: string;
  groupId?: string;
  fuelType?: string;
  year?: number;
  color?: string;
  notes?: string;
  photoUrl?: string;
  status: string;
  deviceId?: string;
  driverId?: string;
  hitchAssetId?: string;
  hitchAssetName?: string;
  schoolPositionSource?: string;
  updatedAt: string;
  deletedAt?: string;
  city?: string;
  odo?: number;
  fuel?: number;
}

export interface ApiPosition {
  id: string;
  tenantId: string;
  deviceId: string;
  vehicleId?: string;
  lat: number;
  lng: number;
  speedKmh: number;
  heading: number;
  recordedAt: string;
  receivedAt: string;
  attributes?: Record<string, unknown>;
  city?: string;
  fuel?: number;
  odo?: number;
  rentalAgreementId?: string;
  customerId?: string;
}

export interface ApiAlert {
  id: string;
  tenantId: string;
  severity: 'critical' | 'warning' | 'info';
  type: string;
  vehicleId?: string;
  status: 'active' | 'acknowledged' | 'resolved';
  assignedTo?: string;
  createdAt: string;
  time?: string;
  plate?: string;
  driverName?: string | null;
  city?: string | null;
  location?: string | null;
  acknowledgedAt?: string | null;
  resolvedAt?: string | null;
  acknowledgedBy?: string | null;
  resolvedBy?: string | null;
  notes?: string;
  lat?: number | null;
  lng?: number | null;
  rentalAgreementId?: string;
  customerId?: string;
}

export interface ApiAlertRule {
  id: string;
  tenantId: string;
  name: string;
  ruleType: string;
  threshold: number;
  active: boolean;
}

export interface ApiNotification {
  id: string;
  tenantId: string;
  userId: string;
  channel: string;
  title: string;
  body: string;
  sourceType: string;
  sourceId: string;
  readAt?: string | null;
  createdAt: string;
}

export interface ApiTrip {
  id: string;
  tenantId: string;
  vehicleId: string;
  driverId?: string;
  status: string;
  startedAt: string;
  endedAt?: string;
  distanceKm: number;
  /** Present when trip was finalized with OSRM match (R3b); distanceKm already uses this value. */
  matchedDistanceKm?: number;
  plate?: string;
  driverName?: string;
  from?: string;
  to?: string;
  duration?: string;
  maxSpeedKmh?: number;
  harshEvents?: number;
  avgSpeedKmh?: number;
  idleMinutes?: number;
  fuelUsedL?: number;
  stops?: number;
  rentalAgreementId?: string;
  customerId?: string;
}

export interface ApiTripRoute {
  tripId: string;
  points: Array<{ lat: number; lng: number; t: string }>;
  /** OSRM snap-to-road [[lng,lat],…] when GET ?matched=1 (stored R3b or ephemeral). */
  matchedGeometry?: [number, number][];
  matchedDistanceM?: number;
  /** `osrm_match` when matchedGeometry is present. */
  source?: string;
}

export interface ApiTripEvent {
  type: string;
  at: string;
  label?: string;
  lat?: number;
  lng?: number;
}

export interface ApiTripSeries {
  speed: number[];
  fuel: number[];
}

export interface ApiStatusSegment {
  label: string;
  count: number;
}

export interface ApiActiveTrip {
  id?: string;
  plate: string;
  driver: string;
  from: string;
  to: string;
  dist: string;
  dur: string;
}

export interface ApiDevice {
  id: string;
  tenantId: string;
  imei: string;
  serial: string;
  model: string;
  vehicleId?: string;
  state: string;
  mapped?: boolean;
  firmware?: string;
  lastMessageAt?: string;
  /** GSM/signal from VCS; omitted/null when not reported. */
  signal?: number | null;
  /** Battery % from VCS; omitted/null when not reported. */
  battery?: number | null;
  extPower?: boolean | null;
  diagUpdatedAt?: string | null;
}

export interface ApiDeviceAssignment {
  id: string;
  tenantId: string;
  deviceId: string;
  vehicleId: string;
  assignedAt: string;
  unassignedAt?: string | null;
  actorId?: string;
  reason?: string;
}

export interface ApiGeofence {
  id: string;
  tenantId: string;
  name: string;
  shape: 'polygon' | 'circle';
  active: boolean;
  centerLat?: number;
  centerLng?: number;
  radiusM?: number;
  ring?: { lat: number; lng: number }[];
}

export interface ApiFleet {
  id: string;
  tenantId: string;
  name: string;
  region: string;
}

export interface ApiOverviewStats {
  activeVehicles: number;
  activeTrips: number;
  openAlerts: number;
  distanceKm24h: number;
}

type Json = Record<string, unknown>;

export const api = {
  login(email: string, password: string) {
    return request<LoginResponse>(
      '/auth/login',
      { method: 'POST', body: JSON.stringify({ email, password }) },
      false,
    );
  },
  mfaTotpSetup(bearer?: string) {
    const headers = new Headers();
    if (bearer) headers.set('Authorization', `Bearer ${bearer}`);
    return request<{ secret: string; otpauthUri: string }>(
      '/auth/mfa/totp/setup',
      { method: 'POST', headers },
      !bearer,
    );
  },
  mfaTotpConfirm(code: string, bearer?: string) {
    const headers = new Headers();
    if (bearer) headers.set('Authorization', `Bearer ${bearer}`);
    return request<
      LoginResponse & { backupCodes?: string[]; mfaEnabled?: boolean }
    >(
      '/auth/mfa/totp/confirm',
      { method: 'POST', headers, body: JSON.stringify({ code }) },
      !bearer,
    );
  },
  mfaTotpDisable(body: { password?: string; backupCode?: string }) {
    return request<{ mfaEnabled: boolean }>('/auth/mfa/totp/disable', {
      method: 'POST',
      body: JSON.stringify(body),
    });
  },
  mfaTotpVerify(body: { mfaToken: string; code: string }) {
    return request<LoginResponse>(
      '/auth/mfa/totp/verify',
      { method: 'POST', body: JSON.stringify(body) },
      false,
    );
  },
  signup(body: {
    orgName: string;
    email: string;
    name: string;
    password: string;
    acceptTerms: boolean;
  }) {
    return request<SignupResponse>(
      '/auth/signup',
      { method: 'POST', body: JSON.stringify(body) },
      false,
    );
  },
  verifyEmail(body: { token: string }) {
    return request<{ verified: boolean }>(
      '/auth/verify-email',
      { method: 'POST', body: JSON.stringify(body) },
      false,
    );
  },
  resendVerification(body: { email: string }) {
    return request<{ ok: boolean }>(
      '/auth/resend-verification',
      { method: 'POST', body: JSON.stringify(body) },
      false,
    );
  },
  forgotPassword(body: { email: string }) {
    return request<{ ok: boolean }>(
      '/auth/forgot-password',
      { method: 'POST', body: JSON.stringify(body) },
      false,
    );
  },
  resetPassword(body: { token: string; newPassword: string }) {
    return request<{ ok: boolean }>(
      '/auth/reset-password',
      { method: 'POST', body: JSON.stringify(body) },
      false,
    );
  },
  changePassword(body: { currentPassword: string; newPassword: string }) {
    return request<{ ok: boolean }>('/auth/change-password', {
      method: 'POST',
      body: JSON.stringify(body),
    });
  },
  acceptInvite(body: { token: string; name: string; password: string }) {
    return request<LoginResponse>(
      '/auth/accept-invite',
      { method: 'POST', body: JSON.stringify(body) },
      false,
    );
  },
  ssoDiscover(email: string) {
    const q = new URLSearchParams({ email });
    return request<{
      found: boolean;
      domain?: string;
      connectionId?: string;
      name?: string;
      protocol?: string;
      tenantId?: string;
    }>(`/auth/sso/discover?${q}`, {}, false);
  },
  ssoStart(body: { email?: string; connectionId?: string; redirectUri: string }) {
    return request<{ authorizeUrl: string; state: string; connectionId: string }>(
      '/auth/sso/start',
      { method: 'POST', body: JSON.stringify(body) },
      false,
    );
  },
  ssoCallback(body: { code?: string; state: string; idToken?: string }) {
    return request<LoginResponse>(
      '/auth/sso/callback',
      { method: 'POST', body: JSON.stringify(body) },
      false,
    );
  },
  billingSubscription() {
    return request<{
      tenantId: string;
      plan: string;
      status: string;
      entitlements: string[];
      provider?: string;
      providerConfigured?: boolean;
      currentPeriodEnd?: string;
      cancelAtPeriodEnd?: boolean;
      checkoutAvailable?: boolean;
      portalAvailable?: boolean;
      trialEndsAt?: string;
      trialDaysLeft?: number;
      limits?: { maxVehicles: number; maxDevices: number; maxSeats: number };
      usage?: { vehicles: number; devices: number; seats: number };
    }>('/billing/subscription');
  },
  createBillingCheckoutSession(body: {
    plan: string;
    successUrl?: string;
    cancelUrl?: string;
  }) {
    return request<{ url: string }>('/billing/checkout-session', {
      method: 'POST',
      body: JSON.stringify(body),
    });
  },
  createBillingPortalSession(body: { returnUrl?: string } = {}) {
    return request<{ url: string }>('/billing/portal-session', {
      method: 'POST',
      body: JSON.stringify(body),
    });
  },
  patchBillingPlan(body: { plan: string; status?: string; trialEndsAt?: string }) {
    return request<{
      tenantId: string;
      plan: string;
      status: string;
      entitlements: string[];
      trialEndsAt?: string;
      trialDaysLeft?: number;
    }>('/billing/plan', {
      method: 'PATCH',
      body: JSON.stringify(body),
    });
  },
  me() {
    return request<MeResponse>('/auth/me');
  },
  updateNotificationPrefs(body: { email?: boolean; sms?: boolean; webpush?: boolean }) {
    return request<NotificationPrefs>('/auth/me/notification-prefs', {
      method: 'PATCH',
      body: JSON.stringify(body),
    });
  },
  registerWebPush(body: {
    endpoint: string;
    keys: { p256dh: string; auth: string };
    userAgent?: string;
  }) {
    return request<{ id: string; endpoint: string }>('/auth/me/web-push', {
      method: 'POST',
      body: JSON.stringify(body),
    });
  },
  unregisterWebPush(endpoint?: string) {
    return request<void>('/auth/me/web-push', {
      method: 'DELETE',
      body: JSON.stringify(endpoint ? { endpoint } : {}),
    });
  },
  logout() {
    return request<void>('/auth/logout', { method: 'POST' });
  },

  overviewStats() {
    return request<ApiOverviewStats>('/overview/stats');
  },
  overviewStatusDistribution() {
    return request<{ items: ApiStatusSegment[] }>('/overview/status-distribution');
  },
  overviewDistanceTrend(opts: { from?: string; to?: string } = {}) {
    const q = new URLSearchParams();
    if (opts.from) q.set('from', opts.from);
    if (opts.to) q.set('to', opts.to);
    const qs = q.toString();
    return request<{ points: number[] }>(
      `/overview/distance-trend${qs ? `?${qs}` : ''}`,
    );
  },
  overviewActiveTrips() {
    return request<{ items: ApiActiveTrip[] }>('/overview/active-trips');
  },
  overviewRecentAlerts(limit = 10) {
    return request<{ items: ApiAlert[] }>(
      `/overview/recent-alerts?limit=${limit}`,
    );
  },

  listFleets() {
    return request<{ items: ApiFleet[] }>('/fleets');
  },
  getFleet(id: string) {
    return request<ApiFleet>(`/fleets/${id}`);
  },
  createFleet(body: { name: string; region: string }) {
    return request<ApiFleet>('/fleets', {
      method: 'POST',
      body: JSON.stringify(body),
    });
  },

  listVehicles(opts: {
    page?: number;
    pageSize?: number;
    includeDeleted?: boolean;
  } = {}) {
    const page = opts.page ?? 1;
    const pageSize = opts.pageSize ?? 100;
    const q = new URLSearchParams({
      page: String(page),
      pageSize: String(pageSize),
    });
    if (opts.includeDeleted) q.set('includeDeleted', 'true');
    return request<Page<ApiVehicle>>(`/vehicles?${q}`);
  },
  /** Fetch every vehicle page until total is covered (pilot fleets ~500). */
  async listAllVehicles(pageSize = 500, includeDeleted = false) {
    const size = Math.min(Math.max(pageSize, 1), 1000);
    const first = await this.listVehicles({ page: 1, pageSize: size, includeDeleted });
    const items = [...(first.items || [])];
    const total = first.total ?? items.length;
    let page = 2;
    while (items.length < total) {
      const next = await this.listVehicles({ page, pageSize: size, includeDeleted });
      const batch = next.items || [];
      if (batch.length === 0) break;
      items.push(...batch);
      page += 1;
      if (page > 100) break;
    }
    return { items, total: first.total ?? items.length };
  },

  deleteVehicle(id: string) {
    return request<void>(`/vehicles/${encodeURIComponent(id)}`, { method: 'DELETE' });
  },
  restoreVehicle(id: string) {
    return request<void>(`/vehicles/${encodeURIComponent(id)}/restore`, {
      method: 'POST',
    });
  },

  getRetentionSettings() {
    return request<{
      tenantId: string;
      retentionDays: number;
      legalHold: boolean;
      updatedAt?: string;
    }>('/retention-settings');
  },
  patchRetentionSettings(body: {
    retentionDays?: number;
    legalHold?: boolean;
  }) {
    return request<{
      tenantId: string;
      retentionDays: number;
      legalHold: boolean;
      updatedAt?: string;
    }>('/retention-settings', {
      method: 'PATCH',
      body: JSON.stringify(body),
    });
  },
  getVehicle(id: string) {
    return request<ApiVehicle>(`/vehicles/${id}`);
  },
  getVehicleServiceHistory(id: string) {
    return request<{
      vehicleId: string;
      vehicle: string;
      summary: Record<string, unknown>;
      items: Record<string, unknown>[];
    }>(`/vehicles/${id}/service-history`);
  },
  createVehicle(body: {
    fleetId?: string;
    plate: string;
    model: string;
    vin?: string;
    classId?: string;
    groupId?: string;
    deviceId?: string;
    branchId?: string;
    fuelType?: string;
    year?: number;
    color?: string;
    notes?: string;
  }) {
    return request<ApiVehicle>('/vehicles', {
      method: 'POST',
      body: JSON.stringify(body),
    });
  },
  updateVehicle(
    id: string,
    patch: {
      fleetId?: string;
      plate?: string;
      model?: string;
      vin?: string;
      classId?: string;
      groupId?: string;
      status?: string;
      deviceId?: string;
      branchId?: string;
      fuelType?: string;
      year?: number;
      color?: string;
      notes?: string;
      schoolPositionSource?: string;
    },
  ) {
    return request<ApiVehicle>(`/vehicles/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(patch),
    });
  },
  uploadEntityPhoto(
    entityType: 'vehicle' | 'driver' | 'asset',
    id: string,
    file: File,
  ) {
    const fd = new FormData();
    fd.append('file', file);
    const path =
      entityType === 'vehicle'
        ? `/vehicles/${id}/photo`
        : entityType === 'driver'
          ? `/drivers/${id}/photo`
          : `/assets/${id}/photo`;
    return request<Record<string, unknown>>(path, { method: 'PUT', body: fd });
  },
  authFileUrl(path: string): string {
    const base = apiBase();
    const p = path.startsWith('/api/v1') ? path.slice('/api/v1'.length) : path;
    return `${base}${p.startsWith('/') ? p : `/${p}`}`;
  },
  async fetchAuthenticatedBlob(path: string): Promise<string> {
    const headers = new Headers();
    const token = getToken();
    if (token) headers.set('Authorization', `Bearer ${token}`);
    const tenant = getTenantId();
    if (tenant) headers.set('X-Org-Id', tenant);
    const url = this.authFileUrl(path);
    const res = await fetch(url, { headers });
    if (!res.ok) throw new ApiError(res.status, 'Failed to load file');
    const blob = await res.blob();
    return URL.createObjectURL(blob);
  },
  assignDriver(id: string, driverId: string) {
    return request<ApiVehicle>(`/vehicles/${id}/assign-driver`, {
      method: 'POST',
      body: JSON.stringify({ driverId }),
    });
  },
  listPositions() {
    return request<{ items: ApiPosition[] }>('/vehicles/positions');
  },

  listAlerts(opts: { page?: number; pageSize?: number; status?: string } = {}) {
    const page = opts.page ?? 1;
    const pageSize = opts.pageSize ?? 50;
    const q = new URLSearchParams({
      page: String(page),
      pageSize: String(pageSize),
    });
    if (opts.status) q.set('status', opts.status);
    return request<Page<ApiAlert>>(`/alerts?${q}`);
  },
  getAlert(id: string) {
    return request<ApiAlert>(`/alerts/${id}`);
  },
  acknowledgeAlert(id: string) {
    return request<ApiAlert>(`/alerts/${id}/acknowledge`, { method: 'POST' });
  },
  resolveAlert(id: string) {
    return request<ApiAlert>(`/alerts/${id}/resolve`, { method: 'POST' });
  },
  assignAlert(id: string, assignee: string) {
    return request<ApiAlert>(`/alerts/${id}/assign`, {
      method: 'POST',
      body: JSON.stringify({ assigneeUserId: assignee }),
    });
  },
  patchAlertNotes(id: string, notes: string) {
    return request<ApiAlert>(`/alerts/${id}/notes`, {
      method: 'PATCH',
      body: JSON.stringify({ notes }),
    });
  },
  bulkAcknowledge(ids: string[]) {
    return request<{ updated: number }>('/alerts/bulk-acknowledge', {
      method: 'POST',
      body: JSON.stringify({ ids }),
    });
  },
  bulkResolve(ids: string[]) {
    return request<{ updated: number }>('/alerts/bulk-resolve', {
      method: 'POST',
      body: JSON.stringify({ ids }),
    });
  },

  listAlertRules() {
    return request<{ items: ApiAlertRule[] }>('/alert-rules');
  },
  createAlertRule(body: {
    name: string;
    ruleType: string;
    threshold: number;
    active?: boolean;
  }) {
    return request<ApiAlertRule>('/alert-rules', {
      method: 'POST',
      body: JSON.stringify(body),
    });
  },
  updateAlertRule(
    id: string,
    body: {
      name?: string;
      ruleType?: string;
      threshold?: number;
      active?: boolean;
    },
  ) {
    return request<ApiAlertRule>(`/alert-rules/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(body),
    });
  },
  deleteAlertRule(id: string) {
    return request<void>(`/alert-rules/${id}`, { method: 'DELETE' });
  },

  listTrips() {
    return request<{ items: ApiTrip[] }>('/trips');
  },
  getTrip(id: string) {
    return request<ApiTrip>(`/trips/${id}`);
  },
  getTripRoute(id: string, opts?: { matched?: boolean }) {
    const qs = opts?.matched ? '?matched=1' : '';
    return request<ApiTripRoute>(`/trips/${id}/route${qs}`);
  },
  listTripEvents(id: string) {
    return request<{ items: ApiTripEvent[] }>(`/trips/${id}/events`);
  },
  getTripSeries(id: string) {
    return request<ApiTripSeries>(`/trips/${id}/series`);
  },

  listDevices() {
    return request<{ items: ApiDevice[] }>('/devices');
  },
  getDevice(id: string) {
    return request<ApiDevice>(`/devices/${id}`);
  },
  createDevice(body: { imei: string; serial: string; model: string }) {
    return request<ApiDevice>('/devices', {
      method: 'POST',
      body: JSON.stringify(body),
    });
  },
  assignDevice(id: string, body: { vehicleId: string; reason?: string }) {
    return request<ApiDevice>(`/devices/${id}/assign`, {
      method: 'POST',
      body: JSON.stringify(body),
    });
  },
  configureDevice(id: string, config: Record<string, unknown> = {}) {
    return request<Record<string, unknown>>(`/devices/${id}/configure`, {
      method: 'POST',
      body: JSON.stringify(config),
    });
  },
  rebootDevice(id: string) {
    return request<Record<string, unknown>>(`/devices/${id}/reboot`, {
      method: 'POST',
    });
  },
  unassignDevice(id: string, body: { reason?: string } = {}) {
    return request<ApiDevice>(`/devices/${id}/unassign`, {
      method: 'POST',
      body: JSON.stringify(body),
    });
  },
  listDeviceAssignments(id: string) {
    return request<{ items: ApiDeviceAssignment[] }>(
      `/devices/${id}/assignments`,
    );
  },

  listGeofences() {
    return request<{ items: ApiGeofence[] }>('/geofences');
  },
  getGeofence(id: string) {
    return request<ApiGeofence>(`/geofences/${id}`);
  },
  createGeofence(body: {
    name: string;
    shape: 'polygon' | 'circle';
    centerLat?: number;
    centerLng?: number;
    radiusM?: number;
    ring?: { lat: number; lng: number }[];
  }) {
    return request<ApiGeofence>('/geofences', {
      method: 'POST',
      body: JSON.stringify(body),
    });
  },
  updateGeofence(
    id: string,
    body: {
      name?: string;
      shape?: 'polygon' | 'circle';
      centerLat?: number;
      centerLng?: number;
      radiusM?: number;
      ring?: { lat: number; lng: number }[];
    },
  ) {
    return request<ApiGeofence>(`/geofences/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(body),
    });
  },
  deleteGeofence(id: string) {
    return request<void>(`/geofences/${id}`, { method: 'DELETE' });
  },
  setGeofenceActive(id: string, active: boolean) {
    return request<ApiGeofence>(`/geofences/${id}/active`, {
      method: 'PATCH',
      body: JSON.stringify({ active }),
    });
  },

  listDrivers() {
    return request<{ items: Record<string, unknown>[] }>('/drivers');
  },
  getDriver(id: string) {
    return request<Record<string, unknown>>(`/drivers/${id}`);
  },
  createDriver(body: Json) {
    return request<Record<string, unknown>>('/drivers', {
      method: 'POST',
      body: JSON.stringify(body),
    });
  },
  updateDriver(id: string, body: Json) {
    return request<Record<string, unknown>>(`/drivers/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(body),
    });
  },
  getDriverSafety(id: string) {
    return request<{
      driverId: string;
      date: string;
      score: number | null;
      components: {
        overspeed: number;
        harshBraking: number;
        idleTimeout: number;
        deduction: number;
      };
      updatedAt?: string;
      openCoachingCount?: number;
      explanation?: {
        formula: string;
        coachingThreshold: number;
        narrative: string;
        totalDeduction: number;
        score: number | null;
        lines: Array<{
          type: string;
          count: number;
          cap: number;
          weight: number;
          points: number;
        }>;
      };
    }>(`/drivers/${id}/safety`);
  },
  getSafetyFleetSummary() {
    return request<{
      date: string;
      driversScored: number;
      driversActive: number;
      averageScore: number | null;
      medianScore: number | null;
      belowThreshold: number;
      bands: { excellent: number; good: number; fair: number; poor: number };
      components: {
        overspeed: number;
        harshBraking: number;
        idleTimeout: number;
        deduction: number;
      };
      coaching: {
        open: number;
        acknowledged: number;
        done: number;
        dismissed: number;
        slaBreached: number;
        slaDueSoon: number;
        acknowledgeSlaHours: number;
        completeSlaHours: number;
      };
      lowestScores: Array<{
        driverId: string;
        name?: string;
        score: number;
        date: string;
      }>;
      explanation: {
        formula: string;
        coachingThreshold: number;
        narrative: string;
        totalDeduction: number;
        score: number | null;
        lines?: Array<{
          type: string;
          count: number;
          cap: number;
          weight: number;
          points: number;
        }>;
      };
      updatedAt?: string;
    }>('/safety/summary');
  },
  listDriverSafetyHistory(id: string, params?: { days?: number; from?: string; to?: string }) {
    const q = new URLSearchParams();
    if (params?.days) q.set('days', String(params.days));
    if (params?.from) q.set('from', params.from);
    if (params?.to) q.set('to', params.to);
    const qs = q.toString();
    return request<{ items: Array<{ date: string; score: number; components: Record<string, number> }> }>(
      `/drivers/${id}/safety/history${qs ? `?${qs}` : ''}`,
    );
  },
  listCoaching(params?: {
    driverId?: string;
    status?: string;
    sla?: string;
    page?: number;
    pageSize?: number;
  }) {
    const q = new URLSearchParams();
    if (params?.driverId) q.set('driverId', params.driverId);
    if (params?.status) q.set('status', params.status);
    if (params?.sla) q.set('sla', params.sla);
    if (params?.page) q.set('page', String(params.page));
    if (params?.pageSize) q.set('pageSize', String(params.pageSize));
    const qs = q.toString();
    return request<{
      items: Array<{
        id: string;
        driverId: string;
        alertId?: string;
        status: string;
        scoreDate?: string;
        notes: string;
        createdAt: string;
        updatedAt: string;
        sla: {
          acknowledgeDueAt?: string;
          completeDueAt?: string;
          state: string;
          phase: string;
        };
      }>;
      total: number;
      page: number;
      pageSize: number;
    }>(`/coaching${qs ? `?${qs}` : ''}`);
  },
  createCoaching(body: Json) {
    return request<Record<string, unknown>>('/coaching', {
      method: 'POST',
      body: JSON.stringify(body),
    });
  },
  patchCoaching(id: string, body: Json) {
    return request<Record<string, unknown>>(`/coaching/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(body),
    });
  },
  getDriverReminderSettings() {
    return request<Record<string, unknown>>('/drivers/reminder-settings');
  },
  patchDriverReminderSettings(body: Json) {
    return request<Record<string, unknown>>('/drivers/reminder-settings', {
      method: 'PATCH',
      body: JSON.stringify(body),
    });
  },
  listDriverDocuments(driverId: string) {
    return request<{ items: Record<string, unknown>[] }>(
      `/drivers/${driverId}/documents`,
    );
  },
  createDriverDocument(driverId: string, body: Json) {
    return request<Record<string, unknown>>(`/drivers/${driverId}/documents`, {
      method: 'POST',
      body: JSON.stringify(body),
    });
  },
  uploadDriverDocument(
    driverId: string,
    fields: {
      kind?: string;
      label: string;
      expiry?: string;
      notes?: string;
      file: File;
    },
  ) {
    const fd = new FormData();
    if (fields.kind) fd.append('kind', fields.kind);
    fd.append('label', fields.label);
    if (fields.expiry) fd.append('expiry', fields.expiry);
    if (fields.notes) fd.append('notes', fields.notes);
    fd.append('file', fields.file);
    return request<Record<string, unknown>>(
      `/drivers/${encodeURIComponent(driverId)}/documents`,
      { method: 'POST', body: fd },
    );
  },
  deleteDriverDocument(driverId: string, docId: string) {
    return request<void>(`/drivers/${driverId}/documents/${docId}`, {
      method: 'DELETE',
    });
  },
  async downloadDriverDocument(
    driverId: string,
    docId: string,
    filename?: string,
  ) {
    const headers = new Headers();
    const token = getToken();
    if (token) headers.set('Authorization', `Bearer ${token}`);
    const tenant = getTenantId();
    if (tenant) headers.set('X-Org-Id', tenant);
    const res = await fetch(
      `${apiBase()}/drivers/${encodeURIComponent(driverId)}/documents/${encodeURIComponent(docId)}/download`,
      { headers },
    );
    if (!res.ok) throw new ApiError(res.status, 'Download failed');
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename || 'document';
    a.click();
    URL.revokeObjectURL(url);
  },
  listDriverTraining(driverId: string) {
    return request<{ items: Record<string, unknown>[] }>(
      `/drivers/${driverId}/training`,
    );
  },
  createDriverTraining(driverId: string, body: Json) {
    return request<Record<string, unknown>>(`/drivers/${driverId}/training`, {
      method: 'POST',
      body: JSON.stringify(body),
    });
  },
  patchDriverTraining(driverId: string, trainingId: string, body: Json) {
    return request<Record<string, unknown>>(
      `/drivers/${driverId}/training/${trainingId}`,
      {
        method: 'PATCH',
        body: JSON.stringify(body),
      },
    );
  },
  deleteDriverTraining(driverId: string, trainingId: string) {
    return request<void>(`/drivers/${driverId}/training/${trainingId}`, {
      method: 'DELETE',
    });
  },
  listDriverIncidents(driverId: string) {
    return request<{ items: Record<string, unknown>[] }>(
      `/drivers/${driverId}/incidents`,
    );
  },
  createDriverIncident(driverId: string, body: Json) {
    return request<Record<string, unknown>>(`/drivers/${driverId}/incidents`, {
      method: 'POST',
      body: JSON.stringify(body),
    });
  },
  patchDriverIncident(driverId: string, incidentId: string, body: Json) {
    return request<Record<string, unknown>>(
      `/drivers/${driverId}/incidents/${incidentId}`,
      {
        method: 'PATCH',
        body: JSON.stringify(body),
      },
    );
  },
  deleteDriverIncident(driverId: string, incidentId: string) {
    return request<void>(`/drivers/${driverId}/incidents/${incidentId}`, {
      method: 'DELETE',
    });
  },
  assignDriverVehicle(id: string, vehicleId: string) {
    return request<Record<string, unknown>>(`/drivers/${id}/assign-vehicle`, {
      method: 'POST',
      body: JSON.stringify({ vehicleId }),
    });
  },
  listDriverMessages(id: string) {
    return request<{ items: Record<string, unknown>[] }>(
      `/drivers/${id}/messages`,
    );
  },
  markDriverMessageRead(id: string) {
    return request<{ ok: boolean }>(`/driver-messages/${id}/read`, {
      method: 'POST',
      body: '{}',
    });
  },
  sendDriverMessage(
    id: string,
    body: { body: string; channel?: 'log' | 'sms'; jobId?: string; direction?: string },
  ) {
    return request<Record<string, unknown>>(`/drivers/${id}/messages`, {
      method: 'POST',
      body: JSON.stringify(body),
    });
  },

  listJobs(params?: { status?: string; driverId?: string; vehicleId?: string; pageSize?: number }) {
    const q = new URLSearchParams();
    if (params?.status) q.set('status', params.status);
    if (params?.driverId) q.set('driverId', params.driverId);
    if (params?.vehicleId) q.set('vehicleId', params.vehicleId);
    if (params?.pageSize) q.set('pageSize', String(params.pageSize));
    const qs = q.toString();
    return request<{ items: Record<string, unknown>[]; total?: number }>(
      `/jobs${qs ? `?${qs}` : ''}`,
    );
  },
  listMyJobs() {
    return request<{ items: Record<string, unknown>[] }>('/drivers/me/jobs');
  },
  getJob(id: string) {
    return request<Record<string, unknown>>(`/jobs/${id}`);
  },
  getJobRoute(id: string, opts?: { etaMode?: 'free_flow' | 'traffic' }) {
    const qs = opts?.etaMode ? `?etaMode=${encodeURIComponent(opts.etaMode)}` : '';
    return request<{
      distanceM?: number;
      durationS?: number;
      geometry?: [number, number][];
      legs?: Array<{ distanceM: number; durationS: number }>;
      source?: string;
      etaSource?: string;
      freeFlow?: boolean;
      options?: {
        etaMode: string;
        trafficAwareAvailable: boolean;
        trafficAwareReason?: string;
        routingProvider: string;
        freeFlowDefault: boolean;
      };
      restrictions?: Array<{
        code: string;
        severity: string;
        status: string;
        message: string;
      }>;
      depots?: Array<{
        branchId: string;
        name: string;
        role?: string;
        distanceM: number;
        durationS: number;
        etaSource: string;
        freeFlow: boolean;
      }>;
      profitability?: {
        status: string;
        distanceKm?: number;
        estimatedCost?: number;
        quotedRevenue?: number;
        margin?: number;
        currency?: string;
        basis?: string;
        unavailableReason?: string;
      };
    }>(`/jobs/${encodeURIComponent(id)}/route${qs}`);
  },
  optimizeJob(id: string, body?: { apply?: boolean }, idempotencyKey?: string) {
    const headers = new Headers();
    if (idempotencyKey) headers.set('Idempotency-Key', idempotencyKey);
    return request<{
      suggestedStopIds: string[];
      savings: { durationS: number; distanceM: number };
      current?: { durationS: number; distanceM: number };
      suggested?: { durationS: number; distanceM: number };
      applied?: boolean;
      job?: Record<string, unknown>;
    }>(`/jobs/${encodeURIComponent(id)}/optimize`, {
      method: 'POST',
      headers,
      body: JSON.stringify(body || {}),
    });
  },
  applyJobOptimize(id: string, idempotencyKey?: string) {
    const headers = new Headers();
    if (idempotencyKey) headers.set('Idempotency-Key', idempotencyKey);
    return request<{
      suggestedStopIds: string[];
      savings: { durationS: number; distanceM: number };
      applied?: boolean;
      job?: Record<string, unknown>;
    }>(`/jobs/${encodeURIComponent(id)}/optimize/apply`, {
      method: 'POST',
      headers,
      body: '{}',
    });
  },
  createJob(body: Json) {
    return request<Record<string, unknown>>('/jobs', {
      method: 'POST',
      body: JSON.stringify(body),
    });
  },
  updateJob(id: string, body: Json) {
    return request<Record<string, unknown>>(`/jobs/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(body),
    });
  },

  listJobTemplates() {
    return request<{ items: Record<string, unknown>[] }>('/dispatch/templates');
  },
  createJobTemplate(body: Json) {
    return request<Record<string, unknown>>('/dispatch/templates', {
      method: 'POST',
      body: JSON.stringify(body),
    });
  },
  patchJobTemplate(id: string, body: Json) {
    return request<Record<string, unknown>>(`/dispatch/templates/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(body),
    });
  },
  deleteJobTemplate(id: string) {
    return request<void>(`/dispatch/templates/${id}`, { method: 'DELETE' });
  },
  materializeJobTemplate(id: string, body?: Json) {
    return request<Record<string, unknown>>(`/dispatch/templates/${id}/materialize`, {
      method: 'POST',
      body: JSON.stringify(body || {}),
    });
  },
  listJobSchedules() {
    return request<{ items: Record<string, unknown>[] }>('/dispatch/schedules');
  },
  createJobSchedule(body: Json) {
    return request<Record<string, unknown>>('/dispatch/schedules', {
      method: 'POST',
      body: JSON.stringify(body),
    });
  },
  patchJobSchedule(id: string, body: Json) {
    return request<Record<string, unknown>>(`/dispatch/schedules/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(body),
    });
  },
  deleteJobSchedule(id: string) {
    return request<void>(`/dispatch/schedules/${id}`, { method: 'DELETE' });
  },
  listJobFailureReasons() {
    return request<{ items: Record<string, unknown>[] }>('/dispatch/failure-reasons');
  },
  getDispatchSettings() {
    return request<{
      tenantId?: string;
      detourAlertEnabled?: boolean;
      detourCorridorRadiusM?: number;
      detourMinMinutes?: number;
      routeCostPerKm?: number;
      updatedAt?: string;
    }>('/dispatch/settings');
  },
  patchDispatchSettings(body: {
    detourAlertEnabled?: boolean;
    detourCorridorRadiusM?: number;
    detourMinMinutes?: number;
    routeCostPerKm?: number;
  }) {
    return request<Record<string, unknown>>('/dispatch/settings', {
      method: 'PATCH',
      body: JSON.stringify(body),
    });
  },
  createJobFailureReason(body: Json) {
    return request<Record<string, unknown>>('/dispatch/failure-reasons', {
      method: 'POST',
      body: JSON.stringify(body),
    });
  },
  patchJobFailureReason(id: string, body: Json) {
    return request<Record<string, unknown>>(`/dispatch/failure-reasons/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(body),
    });
  },
  deleteJobFailureReason(id: string) {
    return request<void>(`/dispatch/failure-reasons/${id}`, { method: 'DELETE' });
  },
  importJobsCSV(file: File) {
    const fd = new FormData();
    fd.append('file', file);
    return request<{
      created: number;
      failed: number;
      errors?: Array<{ line?: number; message?: string }>;
      jobs?: Record<string, unknown>[];
    }>('/dispatch/jobs/import', { method: 'POST', body: fd });
  },

  addJobStop(
    jobId: string,
    body: {
      kind: string;
      address?: string;
      lat: number;
      lng: number;
      siteId?: string;
      windowStart?: string;
      windowEnd?: string;
      geofenceId?: string;
    },
  ) {
    return request<Record<string, unknown>>(`/jobs/${jobId}/stops`, {
      method: 'POST',
      body: JSON.stringify(body),
    });
  },
  updateJobStop(
    jobId: string,
    stopId: string,
    body: {
      kind?: string;
      address?: string;
      lat: number;
      lng: number;
      siteId?: string;
      windowStart?: string;
      windowEnd?: string;
      geofenceId?: string;
    },
  ) {
    return request<Record<string, unknown>>(`/jobs/${jobId}/stops/${stopId}`, {
      method: 'PATCH',
      body: JSON.stringify(body),
    });
  },
  deleteJobStop(jobId: string, stopId: string) {
    return request<void>(`/jobs/${encodeURIComponent(jobId)}/stops/${encodeURIComponent(stopId)}`, {
      method: 'DELETE',
    });
  },
  reorderJobStops(jobId: string, stopIds: string[]) {
    return request<void>(`/jobs/${encodeURIComponent(jobId)}/stops/order`, {
      method: 'PUT',
      body: JSON.stringify({ stopIds }),
    });
  },
  assignJob(id: string, body: { vehicleId: string; driverId: string }) {
    return (async () => {
      const headers = new Headers();
      headers.set('Content-Type', 'application/json');
      const token = getToken();
      if (token) headers.set('Authorization', `Bearer ${token}`);
      const tenant = getTenantId();
      if (tenant) headers.set('X-Org-Id', tenant);
      const res = await fetch(`${apiBase()}/jobs/${id}/assign`, {
        method: 'POST',
        headers,
        body: JSON.stringify(body),
      });
      const text = await res.text();
      let parsed: Record<string, unknown> = {};
      if (text) {
        try {
          parsed = JSON.parse(text) as Record<string, unknown>;
        } catch {
          parsed = {};
        }
      }
      if (res.status === 409) {
        const err = new Error(String(parsed.message || 'assignment blocked')) as Error & {
          blockers?: Array<Record<string, string>>;
          status?: number;
        };
        err.blockers = (parsed.blockers as Array<Record<string, string>>) || [];
        err.status = 409;
        throw err;
      }
      if (!res.ok) {
        throw new Error(String((parsed as { error?: { message?: string } }).error?.message || res.statusText));
      }
      return parsed as {
        job: Record<string, unknown>;
        blockers?: Array<Record<string, string>>;
      };
    })();
  },
  setJobStatus(id: string, status: string, reason?: string, idempotencyKey?: string) {
    const headers = new Headers();
    if (idempotencyKey) headers.set('Idempotency-Key', idempotencyKey);
    return request<Record<string, unknown>>(`/jobs/${id}/status`, {
      method: 'POST',
      headers,
      body: JSON.stringify({ status, reason }),
    });
  },
  jobTimeline(id: string) {
    return request<{ items: Record<string, unknown>[] }>(`/jobs/${id}/timeline`);
  },
  arriveJobStop(jobId: string, stopId: string) {
    return request<Record<string, unknown>>(`/jobs/${jobId}/stops/${stopId}/arrive`, {
      method: 'POST',
      body: '{}',
    });
  },
  completeJobStop(jobId: string, stopId: string) {
    return request<Record<string, unknown>>(`/jobs/${jobId}/stops/${stopId}/complete`, {
      method: 'POST',
      body: '{}',
    });
  },
  submitJobPod(jobId: string, stopId: string, form: FormData) {
    return request<Record<string, unknown>>(`/jobs/${jobId}/stops/${stopId}/pod`, {
      method: 'POST',
      body: form,
    });
  },
  listExceptions(date?: string) {
    const qs = date ? `?date=${encodeURIComponent(date)}` : '';
    return request<{ items: Record<string, unknown>[] }>(`/ops/exceptions${qs}`);
  },
  reliabilitySummary() {
    return request<{
      totalVehicles: number;
      online: number;
      stale: number;
      offline: number;
      withDevice: number;
      withoutDevice: number;
      staleOrOffline: number;
      openSupportTickets?: number;
    }>('/reliability/summary');
  },
  reliabilityVehicles(params?: { presence?: string; q?: string; page?: number; pageSize?: number }) {
    const sp = new URLSearchParams();
    if (params?.presence) sp.set('presence', params.presence);
    if (params?.q) sp.set('q', params.q);
    if (params?.page) sp.set('page', String(params.page));
    if (params?.pageSize) sp.set('pageSize', String(params.pageSize));
    const qs = sp.toString();
    return request<Page<Record<string, unknown>>>(`/reliability/vehicles${qs ? `?${qs}` : ''}`);
  },
  reliabilityVehicleTimeline(id: string, params?: { limit?: number }) {
    const sp = new URLSearchParams();
    if (params?.limit) sp.set('limit', String(params.limit));
    const qs = sp.toString();
    return request<{
      vehicle: Record<string, unknown>;
      events: Array<Record<string, unknown>>;
    }>(`/reliability/vehicles/${encodeURIComponent(id)}/timeline${qs ? `?${qs}` : ''}`);
  },
  reliabilityVehicle(id: string) {
    return request<Record<string, unknown>>(`/reliability/vehicles/${encodeURIComponent(id)}`);
  },
  reliabilityVehicleOpsContext(id: string) {
    return request<{
      vehicle: Record<string, unknown>;
      openTickets: Array<Record<string, unknown>>;
      activeInstallSessions: Array<Record<string, unknown>>;
      warranty?: Record<string, unknown> | null;
      openRmaCases?: Array<Record<string, unknown>>;
      actions: Array<{ code: string; target?: string }>;
    }>(`/reliability/vehicles/${encodeURIComponent(id)}/ops-context`);
  },
  createReliabilitySupportTicket(id: string, body?: { recommendation?: string; note?: string }) {
    return request<Record<string, unknown>>(
      `/reliability/vehicles/${encodeURIComponent(id)}/support-ticket`,
      {
        method: 'POST',
        body: JSON.stringify(body || {}),
      },
    );
  },
  createTrackingLink(
    jobId: string,
    body?: {
      visibilityHours?: number;
      locationPrecisionM?: number;
      showPod?: boolean;
      showVehicleApprox?: boolean;
      label?: string;
    },
  ) {
    return request<Record<string, unknown>>(`/jobs/${encodeURIComponent(jobId)}/tracking-links`, {
      method: 'POST',
      body: JSON.stringify(body || {}),
    });
  },
  listTrackingLinks(jobId: string) {
    return request<{ items: Record<string, unknown>[] }>(
      `/jobs/${encodeURIComponent(jobId)}/tracking-links`,
    );
  },
  revokeTrackingLink(id: string) {
    return request<Record<string, unknown>>(`/tracking-links/${encodeURIComponent(id)}/revoke`, {
      method: 'POST',
      body: '{}',
    });
  },
  getTrackingLinksAnalytics(days?: 7 | 30) {
    const sp = new URLSearchParams();
    if (days === 30) sp.set('days', '30');
    const q = sp.toString();
    return request<{
      days?: number;
      asOf?: string;
      opens?: number;
      linksOpened?: number;
      linksActive?: number;
      topJobs?: Array<{ jobId?: string; reference?: string; opens?: number }>;
      honesty?: string;
    }>(`/tracking-links/analytics${q ? `?${q}` : ''}`);
  },
  getJobTrackingLinksAnalytics(jobId: string) {
    return request<{
      jobId?: string;
      links?: Array<{
        linkId?: string;
        label?: string;
        createdAt?: string;
        expiresAt?: string;
        revokedAt?: string;
        opens?: number;
        lastViewedAt?: string;
      }>;
    }>(`/tracking-links/by-job/${encodeURIComponent(jobId)}/analytics`);
  },
  getPortalSettings() {
    return request<{
      defaultLocale?: string;
      visibilityHours?: number;
      locationPrecisionM?: number;
      showPod?: boolean;
      showVehicleApprox?: boolean;
      showCustomerName?: boolean;
      showEtaWindow?: boolean;
      updatedAt?: string;
    }>('/portal/settings');
  },
  patchPortalSettings(body: Record<string, unknown>) {
    return request<Record<string, unknown>>('/portal/settings', {
      method: 'PATCH',
      body: JSON.stringify(body),
    });
  },
  publicTrack(token: string) {
    return request<Record<string, unknown>>(`/public/track/${encodeURIComponent(token)}`, {}, false);
  },
  publicTrackPodURL(token: string, kind: 'photo' | 'signature') {
    return `${apiBase()}/public/track/${encodeURIComponent(token)}/pod/${kind}`;
  },
  publicTrackLogoURL(token: string) {
    return `${apiBase()}/public/track/${encodeURIComponent(token)}/logo`;
  },
  getOnboarding() {
    return request<Record<string, unknown>>('/onboarding');
  },
  getOnboardingSummary() {
    return request<{
      completed: number;
      dismissed: number;
      pending: number;
      blocked: number;
      total: number;
      percentComplete: number;
      updatedAt: string;
    }>('/onboarding/summary');
  },
  completeOnboardingStep(id: string) {
    return request<Record<string, unknown>>(`/onboarding/steps/${encodeURIComponent(id)}/complete`, {
      method: 'POST',
      body: '{}',
    });
  },
  dismissOnboardingStep(id: string) {
    return request<Record<string, unknown>>(`/onboarding/steps/${encodeURIComponent(id)}/dismiss`, {
      method: 'POST',
      body: '{}',
    });
  },
  onboardingTemplateURL(entity: 'vehicles' | 'drivers') {
    return `${apiBase()}/onboarding/templates/${entity}`;
  },
  async downloadOnboardingTemplate(entity: 'vehicles' | 'drivers') {
    const headers = new Headers();
    const token = getToken();
    if (token) headers.set('Authorization', `Bearer ${token}`);
    const tenant = getTenantId();
    if (tenant) headers.set('X-Org-Id', tenant);
    const res = await fetch(`${apiBase()}/onboarding/templates/${entity}`, { headers });
    if (!res.ok) throw new ApiError(res.status, 'template download failed');
    const text = await res.text();
    const blob = new Blob([text], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `ostoul-${entity}-template.csv`;
    a.click();
    URL.revokeObjectURL(url);
  },
  importOnboardingCSV(entity: 'vehicles' | 'drivers', file: File) {
    const fd = new FormData();
    fd.append('file', file);
    return request<{
      created: number;
      skipped: number;
      errors?: Array<{ line?: number; message?: string }>;
    }>(`/onboarding/import/${entity}`, { method: 'POST', body: fd });
  },
  listReportSchedules() {
    return request<{ items: Record<string, unknown>[] }>('/report-schedules');
  },
  createReportSchedule(body: Record<string, unknown>) {
    return request<Record<string, unknown>>('/report-schedules', {
      method: 'POST',
      body: JSON.stringify(body),
    });
  },
  previewReportSchedule(opts?: {
    locale?: string;
    cadence?: string;
    template?: string;
    from?: string;
    to?: string;
  }) {
    const o = opts || {};
    return request<{ subject: string; html: string }>('/report-schedules/preview', {
      method: 'POST',
      body: JSON.stringify({
        locale: o.locale || 'en',
        cadence: o.cadence || 'weekly',
        ...(o.template ? { template: o.template } : {}),
        ...(o.from ? { from: o.from } : {}),
        ...(o.to ? { to: o.to } : {}),
      }),
    });
  },
  deleteReportSchedule(id: string) {
    return request<void>(`/report-schedules/${encodeURIComponent(id)}`, { method: 'DELETE' });
  },
  runReportSchedule(id: string) {
    return request<Record<string, unknown>>(`/report-schedules/${encodeURIComponent(id)}/run`, {
      method: 'POST',
      body: '{}',
    });
  },
  listReportRuns() {
    return request<{ items: Record<string, unknown>[] }>('/report-runs');
  },
  analyticsHubCatalog() {
    return request<{ templates: AnalyticsHubTemplate[] }>('/analytics/hub/catalog');
  },
  analyticsHubSummary(from?: string, to?: string) {
    const sp = new URLSearchParams();
    if (from) sp.set('from', from);
    if (to) sp.set('to', to);
    const qs = sp.toString();
    return request<AnalyticsHubSummary>(`/analytics/hub/summary${qs ? `?${qs}` : ''}`);
  },
  integrationHubSummary() {
    return request<Record<string, unknown>>('/integrations/hub/summary');
  },
  integrationApiKeyTemplates() {
    return request<{ templates: Record<string, unknown>[] }>('/integrations/api-key-templates');
  },
  integrationPartnerGuide() {
    return request<{ version: string; sections: Record<string, unknown>[] }>(
      '/integrations/hub/partner-guide',
    );
  },
  integrationImportJobs(limit?: number) {
    const qs = limit ? `?limit=${encodeURIComponent(String(limit))}` : '';
    return request<{ items: Record<string, unknown>[] }>(`/integrations/hub/import-jobs${qs}`);
  },
  retryWebhookDelivery(webhookId: string, deliveryId: string) {
    return request<Record<string, unknown>>(
      `/webhooks/${encodeURIComponent(webhookId)}/deliveries/${encodeURIComponent(deliveryId)}/retry`,
      { method: 'POST', body: '{}' },
    );
  },
  maintenanceCostRollup(from?: string, to?: string) {
    const sp = new URLSearchParams();
    if (from) sp.set('from', from);
    if (to) sp.set('to', to);
    const qs = sp.toString();
    return request<{
      currency: string;
      items: Array<{
        month: string;
        partsMad: number;
        labourMad: number;
        totalMad: number;
        workOrderCount: number;
      }>;
    }>(`/analytics/maintenance-costs${qs ? `?${qs}` : ''}`);
  },
  getReportRunHTML(id: string) {
    return request<{ subject: string; html: string }>(
      `/report-runs/${encodeURIComponent(id)}/html`,
    );
  },
  fuelAnalyticsSummary(from?: string, to?: string) {
    const sp = new URLSearchParams();
    if (from) sp.set('from', from);
    if (to) sp.set('to', to);
    const qs = sp.toString();
    return request<Record<string, unknown>>(`/fuel/analytics/summary${qs ? `?${qs}` : ''}`);
  },
  fuelAnalyticsByVehicle(from?: string, to?: string) {
    const sp = new URLSearchParams();
    if (from) sp.set('from', from);
    if (to) sp.set('to', to);
    const qs = sp.toString();
    return request<{ items: Record<string, unknown>[] }>(
      `/fuel/analytics/by-vehicle${qs ? `?${qs}` : ''}`,
    );
  },
  fuelProbeSeries(params: { vehicleId: string; from?: string; to?: string; bucket?: string }) {
    const sp = new URLSearchParams();
    sp.set('vehicleId', params.vehicleId);
    if (params.from) sp.set('from', params.from);
    if (params.to) sp.set('to', params.to);
    if (params.bucket) sp.set('bucket', params.bucket);
    return request<{
      vehicleId?: string;
      from?: string;
      to?: string;
      bucket?: string;
      currentPct?: number | null;
      currentUpdatedAt?: string | null;
      capFuelProbe?: boolean;
      points?: Array<{
        t?: string;
        avgPct?: number;
        minPct?: number;
        maxPct?: number;
        samples?: number;
      }>;
    }>(`/fuel/probe/series?${sp.toString()}`);
  },
  listFuelFraudExceptions(params?: {
    vehicleId?: string;
    risk?: string;
    status?: string;
    limit?: number;
  }) {
    const sp = new URLSearchParams();
    if (params?.vehicleId) sp.set('vehicleId', params.vehicleId);
    if (params?.risk) sp.set('risk', params.risk);
    if (params?.status) sp.set('status', params.status);
    if (params?.limit) sp.set('limit', String(params.limit));
    const q = sp.toString();
    return request<{
      summary: {
        openTotal?: number;
        openCostMad?: number;
        byRisk?: Record<string, number>;
        byFlag?: Record<string, number>;
      };
      items: Array<Record<string, unknown>>;
    }>(`/fuel/fraud/exceptions${q ? `?${q}` : ''}`);
  },
  getFuelFraudSummary() {
    return request<{
      openTotal?: number;
      openCostMad?: number;
      byRisk?: Record<string, number>;
      byFlag?: Record<string, number>;
    }>('/fuel/fraud/summary');
  },
  resolveFuelFraudException(id: string, body?: { note?: string }) {
    return request<void>(`/fuel/fraud/exceptions/${encodeURIComponent(id)}/resolve`, {
      method: 'POST',
      body: JSON.stringify(body || {}),
    });
  },
  getFuelSpendPolicy() {
    return request<Record<string, unknown>>('/fuel/fraud/policies');
  },
  putFuelSpendPolicy(body: Record<string, unknown>) {
    return request<Record<string, unknown>>('/fuel/fraud/policies', {
      method: 'PUT',
      body: JSON.stringify(body),
    });
  },
  coldChainLive(vehicleId: string) {
    const sp = new URLSearchParams();
    sp.set('vehicleId', vehicleId);
    return request<{
      vehicleId?: string;
      capTemp?: boolean;
      channels?: Array<Record<string, unknown>>;
    }>(`/cold-chain/live?${sp.toString()}`);
  },
  listConstructionAssets() {
    return request<{ items: Record<string, unknown>[] }>('/construction/assets');
  },
  getConstructionAsset(vehicleId: string) {
    return request<Record<string, unknown>>(
      `/construction/assets/${encodeURIComponent(vehicleId)}`,
    );
  },
  patchConstructionAsset(vehicleId: string, body: Record<string, unknown>) {
    return request<Record<string, unknown>>(
      `/construction/assets/${encodeURIComponent(vehicleId)}`,
      { method: 'PATCH', body: JSON.stringify(body) },
    );
  },
  listConstructionHours(params?: { vehicleId?: string; from?: string; to?: string }) {
    const sp = new URLSearchParams();
    if (params?.vehicleId) sp.set('vehicleId', params.vehicleId);
    if (params?.from) sp.set('from', params.from);
    if (params?.to) sp.set('to', params.to);
    const q = sp.toString();
    return request<{ items: Record<string, unknown>[] }>(
      `/construction/hours${q ? `?${q}` : ''}`,
    );
  },
  listConstructionUtilization(from: string, to: string, siteId?: string) {
    const sp = new URLSearchParams({ from, to });
    if (siteId) sp.set('siteId', siteId);
    return request<{ items: Record<string, unknown>[] }>(
      `/construction/reports/utilization?${sp}`,
    );
  },
  listConstructionWorksites() {
    return request<{ items: Record<string, unknown>[] }>('/construction/worksites');
  },
  createConstructionWorksite(body: Record<string, unknown>) {
    return request<Record<string, unknown>>('/construction/worksites', {
      method: 'POST',
      body: JSON.stringify(body),
    });
  },
  patchConstructionWorksite(id: string, body: Record<string, unknown>) {
    return request<Record<string, unknown>>(
      `/construction/worksites/${encodeURIComponent(id)}`,
      { method: 'PATCH', body: JSON.stringify(body) },
    );
  },
  listConstructionAssignments(params?: {
    worksiteId?: string;
    vehicleId?: string;
    active?: boolean;
  }) {
    const sp = new URLSearchParams();
    if (params?.worksiteId) sp.set('worksiteId', params.worksiteId);
    if (params?.vehicleId) sp.set('vehicleId', params.vehicleId);
    if (params?.active) sp.set('active', 'true');
    const q = sp.toString();
    return request<{ items: Record<string, unknown>[] }>(
      `/construction/assignments${q ? `?${q}` : ''}`,
    );
  },
  createConstructionAssignment(body: {
    worksiteId: string;
    vehicleId: string;
    startsAt?: string;
    endsAt?: string;
  }) {
    return request<Record<string, unknown>>('/construction/assignments', {
      method: 'POST',
      body: JSON.stringify(body),
    });
  },
  listConstructionMovementEvents(params?: {
    from?: string;
    to?: string;
    vehicleId?: string;
    worksiteId?: string;
    kind?: string;
    status?: string;
  }) {
    const sp = new URLSearchParams();
    if (params?.from) sp.set('from', params.from);
    if (params?.to) sp.set('to', params.to);
    if (params?.vehicleId) sp.set('vehicleId', params.vehicleId);
    if (params?.worksiteId) sp.set('worksiteId', params.worksiteId);
    if (params?.kind) sp.set('kind', params.kind);
    if (params?.status) sp.set('status', params.status);
    const q = sp.toString();
    return request<{ items: Record<string, unknown>[] }>(
      `/construction/movement-events${q ? `?${q}` : ''}`,
    );
  },
  ackConstructionMovementEvent(id: string) {
    return request<Record<string, unknown>>(
      `/construction/movement-events/${encodeURIComponent(id)}/ack`,
      { method: 'POST', body: '{}' },
    );
  },
  listFieldServicePresets() {
    return request<{ items: Record<string, unknown>[] }>('/field-service/presets');
  },
  getFieldServicePreset(id: string) {
    return request<Record<string, unknown>>(`/field-service/presets/${encodeURIComponent(id)}`);
  },
  createFieldServicePreset(body: Record<string, unknown>) {
    return request<Record<string, unknown>>('/field-service/presets', {
      method: 'POST',
      body: JSON.stringify(body),
    });
  },
  patchFieldServicePreset(id: string, body: Record<string, unknown>) {
    return request<Record<string, unknown>>(`/field-service/presets/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body: JSON.stringify(body),
    });
  },
  createFieldServiceJob(body: Record<string, unknown>) {
    return request<{ job: Record<string, unknown>; ext: Record<string, unknown> }>(
      '/field-service/jobs',
      { method: 'POST', body: JSON.stringify(body) },
    );
  },
  listFieldServiceBoard(params?: {
    date?: string;
    branchId?: string;
    sla?: string;
    status?: string;
    priority?: string;
  }) {
    const sp = new URLSearchParams();
    if (params?.date) sp.set('date', params.date);
    if (params?.branchId) sp.set('branchId', params.branchId);
    if (params?.sla) sp.set('sla', params.sla);
    if (params?.status) sp.set('status', params.status);
    if (params?.priority) sp.set('priority', params.priority);
    const q = sp.toString();
    return request<{ items: Record<string, unknown>[] }>(
      `/field-service/board${q ? `?${q}` : ''}`,
    );
  },
  createFieldServiceTrackingLink(jobId: string, body?: Record<string, unknown>) {
    return request<Record<string, unknown>>(
      `/field-service/jobs/${encodeURIComponent(jobId)}/tracking-link`,
      { method: 'POST', body: JSON.stringify(body || {}) },
    );
  },
  async downloadFieldServiceProofPack(
    jobId: string,
    format?: 'zip' | 'pdf',
    templateId?: string,
  ) {
    const sp = new URLSearchParams();
    if (format === 'pdf') sp.set('format', 'pdf');
    if (templateId) sp.set('templateId', templateId);
    const q = sp.toString();
    const headers = new Headers();
    const token = getToken();
    if (token) headers.set('Authorization', `Bearer ${token}`);
    const tenant = getTenantId();
    if (tenant) headers.set('X-Org-Id', tenant);
    headers.set('X-Requested-With', REQUESTED_WITH);
    const res = await fetch(
      `${apiBase()}/field-service/jobs/${encodeURIComponent(jobId)}/proof-pack${q ? `?${q}` : ''}`,
      { headers },
    );
    if (!res.ok) {
      if (res.status === 401) notifyUnauthorized();
      throw new ApiError(res.status, res.statusText || 'proof pack download failed');
    }
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = format === 'pdf' ? `proof-pack-${jobId}.pdf` : `proof-pack-${jobId}.zip`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  },
  listProofPackTemplates() {
    return request<{ items: Record<string, unknown>[] }>('/field-service/proof-pack-templates');
  },
  createProofPackTemplate(body: Record<string, unknown>) {
    return request<Record<string, unknown>>('/field-service/proof-pack-templates', {
      method: 'POST',
      body: JSON.stringify(body),
    });
  },
  patchProofPackTemplate(id: string, body: Record<string, unknown>) {
    return request<Record<string, unknown>>(
      `/field-service/proof-pack-templates/${encodeURIComponent(id)}`,
      { method: 'PATCH', body: JSON.stringify(body) },
    );
  },
  deleteProofPackTemplate(id: string) {
    return request<void>(`/field-service/proof-pack-templates/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    });
  },
  getFieldServiceSLAReport(params?: { from?: string; to?: string }) {
    const sp = new URLSearchParams();
    if (params?.from) sp.set('from', params.from);
    if (params?.to) sp.set('to', params.to);
    const q = sp.toString();
    return request<{
      from?: string;
      to?: string;
      jobsWithSla?: number;
      onTime?: number;
      breached?: number;
      rescued?: number;
      openBreached?: number;
      openOk?: number;
      onTimeRatePct?: number;
      items?: Record<string, unknown>[];
    }>(`/field-service/reports/sla${q ? `?${q}` : ''}`);
  },
  listWasteContracts() {
    return request<{ items: Record<string, unknown>[] }>('/waste/contracts');
  },
  createWasteContract(body: Record<string, unknown>) {
    return request<Record<string, unknown>>('/waste/contracts', {
      method: 'POST',
      body: JSON.stringify(body),
    });
  },
  getWasteContract(id: string) {
    return request<Record<string, unknown>>(`/waste/contracts/${encodeURIComponent(id)}`);
  },
  patchWasteContract(id: string, body: Record<string, unknown>) {
    return request<Record<string, unknown>>(`/waste/contracts/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body: JSON.stringify(body),
    });
  },
  listWasteRoutes(params?: { contractId?: string; active?: boolean }) {
    const sp = new URLSearchParams();
    if (params?.contractId) sp.set('contractId', params.contractId);
    if (params?.active != null) sp.set('active', String(params.active));
    const q = sp.toString();
    return request<{ items: Record<string, unknown>[] }>(
      `/waste/routes${q ? `?${q}` : ''}`,
    );
  },
  createWasteRoute(body: Record<string, unknown>) {
    return request<Record<string, unknown>>('/waste/routes', {
      method: 'POST',
      body: JSON.stringify(body),
    });
  },
  getWasteRoute(id: string) {
    return request<Record<string, unknown>>(`/waste/routes/${encodeURIComponent(id)}`);
  },
  patchWasteRoute(id: string, body: Record<string, unknown>) {
    return request<Record<string, unknown>>(`/waste/routes/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body: JSON.stringify(body),
    });
  },
  listWasteRouteStops(routeId: string) {
    return request<{ items: Record<string, unknown>[] }>(
      `/waste/routes/${encodeURIComponent(routeId)}/stops`,
    );
  },
  createWasteRouteStop(routeId: string, body: Record<string, unknown>) {
    return request<Record<string, unknown>>(
      `/waste/routes/${encodeURIComponent(routeId)}/stops`,
      { method: 'POST', body: JSON.stringify(body) },
    );
  },
  reorderWasteRouteStops(routeId: string, body: { stopIds: string[] }) {
    return request<{ items: Record<string, unknown>[] }>(
      `/waste/routes/${encodeURIComponent(routeId)}/reorder-stops`,
      { method: 'POST', body: JSON.stringify(body) },
    );
  },
  patchWasteStop(id: string, body: Record<string, unknown>) {
    return request<Record<string, unknown>>(`/waste/stops/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body: JSON.stringify(body),
    });
  },
  deleteWasteStop(id: string) {
    return request<void>(`/waste/stops/${encodeURIComponent(id)}`, { method: 'DELETE' });
  },
  generateWasteRuns(body: { date?: string; routeIds?: string[] }) {
    return request<{ items: Record<string, unknown>[] }>('/waste/runs/generate', {
      method: 'POST',
      body: JSON.stringify(body),
    });
  },
  listWasteRuns(params?: {
    date?: string;
    status?: string;
    routeId?: string;
    driverId?: string;
  }) {
    const sp = new URLSearchParams();
    if (params?.date) sp.set('date', params.date);
    if (params?.status) sp.set('status', params.status);
    if (params?.routeId) sp.set('routeId', params.routeId);
    if (params?.driverId) sp.set('driverId', params.driverId);
    const q = sp.toString();
    return request<{ items: Record<string, unknown>[] }>(
      `/waste/runs${q ? `?${q}` : ''}`,
    );
  },
  getWasteRun(id: string) {
    return request<Record<string, unknown>>(`/waste/runs/${encodeURIComponent(id)}`);
  },
  patchWasteRun(id: string, body: Record<string, unknown>) {
    return request<Record<string, unknown>>(`/waste/runs/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body: JSON.stringify(body),
    });
  },
  startWasteRun(id: string) {
    return request<Record<string, unknown>>(
      `/waste/runs/${encodeURIComponent(id)}/start`,
      { method: 'POST', body: '{}' },
    );
  },
  completeWasteRun(id: string) {
    return request<Record<string, unknown>>(
      `/waste/runs/${encodeURIComponent(id)}/complete`,
      { method: 'POST', body: '{}' },
    );
  },
  getWasteRunProgress(id: string) {
    return request<Record<string, unknown>>(
      `/waste/runs/${encodeURIComponent(id)}/progress`,
    );
  },
  serviceWasteRunStop(
    runId: string,
    stopId: string,
    body?: Record<string, unknown> | FormData,
  ) {
    const isForm = typeof FormData !== 'undefined' && body instanceof FormData;
    return request<Record<string, unknown>>(
      `/waste/runs/${encodeURIComponent(runId)}/stops/${encodeURIComponent(stopId)}/service`,
      {
        method: 'POST',
        body: isForm ? body : JSON.stringify(body || {}),
      },
    );
  },
  skipWasteRunStop(runId: string, stopId: string, body?: Record<string, unknown>) {
    return request<Record<string, unknown>>(
      `/waste/runs/${encodeURIComponent(runId)}/stops/${encodeURIComponent(stopId)}/skip`,
      { method: 'POST', body: JSON.stringify(body || {}) },
    );
  },
  listWasteMisses(params?: {
    date?: string;
    routeId?: string;
    runId?: string;
    contractId?: string;
  }) {
    const q = new URLSearchParams();
    if (params?.date) q.set('date', params.date);
    if (params?.routeId) q.set('routeId', params.routeId);
    if (params?.runId) q.set('runId', params.runId);
    if (params?.contractId) q.set('contractId', params.contractId);
    const qs = q.toString();
    return request<{ items: Record<string, unknown>[] }>(
      `/waste/misses${qs ? `?${qs}` : ''}`,
    );
  },
  getWasteCompletionReport(params: { contractId: string; from: string; to: string }) {
    const sp = new URLSearchParams();
    sp.set('contractId', params.contractId);
    sp.set('from', params.from);
    sp.set('to', params.to);
    return request<Record<string, unknown>>(`/waste/reports/completion?${sp}`);
  },
  async downloadWasteCompletionCsv(params: {
    contractId: string;
    from: string;
    to: string;
  }) {
    const sp = new URLSearchParams({
      format: 'csv',
      contractId: params.contractId,
      from: params.from,
      to: params.to,
    });
    const headers = new Headers();
    const token = getToken();
    if (token) headers.set('Authorization', `Bearer ${token}`);
    const tenant = getTenantId();
    if (tenant) headers.set('X-Org-Id', tenant);
    headers.set('Accept', 'text/csv');
    headers.set('X-Ostoul-Requested-With', REQUESTED_WITH);
    const res = await fetch(`${apiBase()}/waste/reports/completion?${sp}`, { headers });
    if (!res.ok) {
      if (res.status === 401) notifyUnauthorized();
      throw new ApiError(res.status, res.statusText || 'CSV download failed');
    }
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'waste-completion.csv';
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  },
  async downloadWasteCompletionPdf(params: {
    contractId: string;
    from: string;
    to: string;
  }) {
    const sp = new URLSearchParams({
      format: 'pdf',
      contractId: params.contractId,
      from: params.from,
      to: params.to,
    });
    const headers = new Headers();
    const token = getToken();
    if (token) headers.set('Authorization', `Bearer ${token}`);
    const tenant = getTenantId();
    if (tenant) headers.set('X-Org-Id', tenant);
    headers.set('X-Ostoul-Requested-With', REQUESTED_WITH);
    const res = await fetch(`${apiBase()}/waste/reports/completion?${sp}`, { headers });
    if (!res.ok) {
      if (res.status === 401) notifyUnauthorized();
      throw new ApiError(res.status, res.statusText || 'PDF download failed');
    }
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'waste-completion.pdf';
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  },
  coldChainSeries(params: {
    vehicleId: string;
    channel?: string;
    from?: string;
    to?: string;
    bucket?: string;
  }) {
    const sp = new URLSearchParams();
    sp.set('vehicleId', params.vehicleId);
    if (params.channel) sp.set('channel', params.channel);
    if (params.from) sp.set('from', params.from);
    if (params.to) sp.set('to', params.to);
    if (params.bucket) sp.set('bucket', params.bucket);
    return request<{
      vehicleId?: string;
      channel?: string;
      from?: string;
      to?: string;
      bucket?: string;
      current?: number | null;
      capTemp?: boolean;
      silent?: boolean;
      thresholdMin?: number | null;
      thresholdMax?: number | null;
      points?: Array<{ t?: string; avg?: number; min?: number; max?: number; samples?: number }>;
      doorIntervals?: Array<{ from?: string; to?: string }>;
      excursions?: Array<{
        id?: string;
        channelKey?: string;
        status?: string;
        startedAt?: string;
        openedAt?: string;
        endedAt?: string;
        doorOpenDuring?: boolean;
      }>;
    }>(`/cold-chain/series?${sp.toString()}`);
  },
  listColdChainChannels(vehicleId: string) {
    const sp = new URLSearchParams();
    sp.set('vehicleId', vehicleId);
    return request<{ items: Record<string, unknown>[] }>(`/cold-chain/channels?${sp.toString()}`);
  },
  createColdChainChannel(body: Json) {
    return request<Record<string, unknown>>('/cold-chain/channels', {
      method: 'POST',
      body: JSON.stringify(body),
    });
  },
  putColdChainThreshold(body: Json) {
    return request<Record<string, unknown>>('/cold-chain/thresholds', {
      method: 'PUT',
      body: JSON.stringify(body),
    });
  },
  listColdChainExcursions(params?: {
    vehicleId?: string;
    status?: string;
    from?: string;
    to?: string;
  }) {
    const sp = new URLSearchParams();
    if (params?.vehicleId) sp.set('vehicleId', params.vehicleId);
    if (params?.status) sp.set('status', params.status);
    if (params?.from) sp.set('from', params.from);
    if (params?.to) sp.set('to', params.to);
    const qs = sp.toString();
    return request<{ items: Record<string, unknown>[] }>(
      `/cold-chain/excursions${qs ? `?${qs}` : ''}`,
    );
  },
  ackColdChainExcursion(id: string) {
    return request<Record<string, unknown>>(`/cold-chain/excursions/${id}/ack`, {
      method: 'POST',
      body: '{}',
    });
  },
  listColdChainShipmentProfiles(params?: { jobId?: string; templates?: boolean }) {
    const sp = new URLSearchParams();
    if (params?.jobId) sp.set('jobId', params.jobId);
    if (params?.templates) sp.set('templates', 'true');
    const qs = sp.toString();
    return request<{ items: Record<string, unknown>[] }>(
      `/cold-chain/shipment-profiles${qs ? `?${qs}` : ''}`,
    );
  },
  createColdChainShipmentProfile(body: Json) {
    return request<Record<string, unknown>>('/cold-chain/shipment-profiles', {
      method: 'POST',
      body: JSON.stringify(body),
    });
  },
  linkJobColdChainProfile(jobId: string, body: Json) {
    return request<Record<string, unknown>>(`/jobs/${encodeURIComponent(jobId)}/cold-chain-profile`, {
      method: 'POST',
      body: JSON.stringify(body),
    });
  },
  getJobColdChain(jobId: string) {
    return request<{
      jobId?: string;
      vehicleId?: string;
      from?: string;
      to?: string;
      profile?: Record<string, unknown> | null;
      excursions?: Array<Record<string, unknown>>;
    }>(`/jobs/${encodeURIComponent(jobId)}/cold-chain`);
  },
  listColdChainCalibrations(params?: { vehicleId?: string; dueOnly?: boolean }) {
    const sp = new URLSearchParams();
    if (params?.vehicleId) sp.set('vehicleId', params.vehicleId);
    if (params?.dueOnly) sp.set('dueOnly', 'true');
    const qs = sp.toString();
    return request<{ items: Record<string, unknown>[] }>(
      `/cold-chain/calibrations${qs ? `?${qs}` : ''}`,
    );
  },
  createColdChainCalibration(body: Json) {
    return request<Record<string, unknown>>('/cold-chain/calibrations', {
      method: 'POST',
      body: JSON.stringify(body),
    });
  },
  patchColdChainCalibration(id: string, body: Json) {
    return request<Record<string, unknown>>(`/cold-chain/calibrations/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body: JSON.stringify(body),
    });
  },
  coldChainComplianceReport(params?: { vehicleId?: string; from?: string; to?: string }) {
    const sp = new URLSearchParams();
    if (params?.vehicleId) sp.set('vehicleId', params.vehicleId);
    if (params?.from) sp.set('from', params.from);
    if (params?.to) sp.set('to', params.to);
    const qs = sp.toString();
    return request<{
      from?: string;
      to?: string;
      generatedAt?: string;
      exportId?: string;
      summary?: Record<string, unknown>;
      excursions?: Array<Record<string, unknown>>;
      calibrations?: Array<Record<string, unknown>>;
    }>(`/cold-chain/reports/compliance${qs ? `?${qs}` : ''}`);
  },
  async downloadColdChainComplianceCsv(params?: {
    vehicleId?: string;
    from?: string;
    to?: string;
  }) {
    const sp = new URLSearchParams({ format: 'csv' });
    if (params?.vehicleId) sp.set('vehicleId', params.vehicleId);
    if (params?.from) sp.set('from', params.from);
    if (params?.to) sp.set('to', params.to);
    const headers = new Headers();
    const token = getToken();
    if (token) headers.set('Authorization', `Bearer ${token}`);
    const tenant = getTenantId();
    if (tenant) headers.set('X-Org-Id', tenant);
    headers.set('Accept', 'text/csv');
    const res = await fetch(`${apiBase()}/cold-chain/reports/compliance?${sp}`, { headers });
    if (!res.ok) {
      if (res.status === 401) notifyUnauthorized();
      throw new ApiError(res.status, res.statusText || 'CSV download failed');
    }
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'coldchain-compliance.csv';
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  },
  downloadFuelImportTemplate() {
    return (async () => {
      const headers = new Headers();
      const token = getToken();
      if (token) headers.set('Authorization', `Bearer ${token}`);
      const tenant = getTenantId();
      if (tenant) headers.set('X-Org-Id', tenant);
      const res = await fetch(`${apiBase()}/fuel/imports/template`, { headers });
      if (!res.ok) throw new ApiError(res.status, 'template download failed');
      const text = await res.text();
      const blob = new Blob([text], { type: 'text/csv' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'ostoul-fuel-card-template.csv';
      a.click();
      URL.revokeObjectURL(url);
    })();
  },
  listFuelSupplierMappings() {
    return request<{ items: Record<string, unknown>[] }>('/fuel/supplier-mappings');
  },
  createFuelSupplierMapping(body: { supplierName: string; columnMap?: Record<string, string> }) {
    return request<Record<string, unknown>>('/fuel/supplier-mappings', {
      method: 'POST',
      body: JSON.stringify(body),
    });
  },
  importFuelCSV(file: File, opts?: { dryRun?: boolean; mappingId?: string }) {
    const fd = new FormData();
    fd.append('file', file);
    fd.append('dryRun', opts?.dryRun === false ? 'false' : 'true');
    if (opts?.mappingId) fd.append('mappingId', opts.mappingId);
    return request<{
      id?: string;
      status?: string;
      dryRun?: boolean;
      stats?: { created?: number; skipped?: number; warnings?: number; rows?: number };
      errors?: Array<{ line?: number; message?: string }>;
      preview?: Array<Record<string, unknown>>;
    }>('/fuel/imports', { method: 'POST', body: fd });
  },
  listFuelImports() {
    return request<{ items: Record<string, unknown>[] }>('/fuel/imports');
  },
  listInstallations(params?: { status?: string; deviceId?: string }) {
    const sp = new URLSearchParams();
    if (params?.status) sp.set('status', params.status);
    if (params?.deviceId) sp.set('deviceId', params.deviceId);
    const qs = sp.toString();
    return request<{ items: Record<string, unknown>[] }>(
      `/installations${qs ? `?${qs}` : ''}`,
    );
  },
  getInstallation(id: string) {
    return request<Record<string, unknown>>(`/installations/${encodeURIComponent(id)}`);
  },
  createInstallation(body: { deviceId: string; vehicleId?: string; notes?: string }) {
    return request<Record<string, unknown>>('/installations', {
      method: 'POST',
      body: JSON.stringify(body),
    });
  },
  startInstallation(id: string) {
    return request<Record<string, unknown>>(`/installations/${encodeURIComponent(id)}/start`, {
      method: 'POST',
      body: '{}',
    });
  },
  updateInstallationStep(
    id: string,
    step: string,
    body?: { status?: string; note?: string; vehicleId?: string; notes?: string },
  ) {
    return request<Record<string, unknown>>(
      `/installations/${encodeURIComponent(id)}/steps/${encodeURIComponent(step)}`,
      {
        method: 'PATCH',
        body: JSON.stringify(body || {}),
      },
    );
  },
  refreshInstallationSignals(id: string) {
    return request<Record<string, unknown>>(
      `/installations/${encodeURIComponent(id)}/refresh-signals`,
      { method: 'POST', body: '{}' },
    );
  },
  uploadInstallationPhoto(id: string, file: File) {
    const fd = new FormData();
    fd.append('photo', file);
    return request<Record<string, unknown>>(
      `/installations/${encodeURIComponent(id)}/photos`,
      { method: 'POST', body: fd },
    );
  },
  completeInstallation(id: string, body: { result: 'passed' | 'failed'; notes?: string }) {
    return request<Record<string, unknown>>(
      `/installations/${encodeURIComponent(id)}/complete`,
      { method: 'POST', body: JSON.stringify(body) },
    );
  },
  installationReportURL(id: string) {
    return `${apiBase()}/installations/${encodeURIComponent(id)}/report`;
  },
  patchLocale(locale: string) {
    return request<{ locale: string }>('/auth/me/locale', {
      method: 'PATCH',
      body: JSON.stringify({ locale }),
    });
  },
  canAssign(vehicleId: string, driverId: string, jobId?: string) {
    const q = new URLSearchParams();
    q.set('vehicleId', vehicleId);
    q.set('driverId', driverId);
    if (jobId) q.set('jobId', jobId);
    return request<{
      ok: boolean;
      blockers: Array<Record<string, string>>;
      roadEtaSec?: number;
    }>(`/ops/can-assign?${q.toString()}`);
  },
  listDVIRTemplates() {
    return request<{ items: Record<string, unknown>[] }>('/dvir/templates');
  },
  submitDVIR(body: Json, idempotencyKey?: string) {
    const headers = new Headers();
    if (idempotencyKey) headers.set('Idempotency-Key', idempotencyKey);
    return request<Record<string, unknown>>('/dvir', {
      method: 'POST',
      headers,
      body: JSON.stringify(body),
    });
  },
  createFuelLog(body: Json) {
    return request<Record<string, unknown>>('/fuel-logs', {
      method: 'POST',
      body: JSON.stringify(body),
    });
  },
  listFuelLogs(params?: { vehicleId?: string }) {
    const q = new URLSearchParams();
    if (params?.vehicleId) q.set('vehicleId', params.vehicleId);
    const qs = q.toString();
    return request<{ items: Record<string, unknown>[] }>(
      `/fuel-logs${qs ? `?${qs}` : ''}`,
    );
  },
  hitchVehicle(id: string, assetId: string) {
    return request<Record<string, unknown>>(`/vehicles/${id}/hitch`, {
      method: 'POST',
      body: JSON.stringify({ assetId }),
    });
  },
  unhitchVehicle(id: string) {
    return request<Record<string, unknown>>(`/vehicles/${id}/unhitch`, {
      method: 'POST',
      body: '{}',
    });
  },
  scheduleVehicleService(id: string, body: Json) {
    return request<Record<string, unknown>>(`/vehicles/${id}/schedule-service`, {
      method: 'POST',
      body: JSON.stringify(body),
    });
  },
  createDriverShift(body: Json) {
    return request<Record<string, unknown>>('/driver-shifts', {
      method: 'POST',
      body: JSON.stringify(body),
    });
  },

  listOrgs() {
    return request<{
      items: Array<{
        id: string;
        name: string;
        plan?: string;
        role?: string;
        hq?: string;
        currency?: string;
        reportHeader?: string;
        reportFooter?: string;
        hasLogo?: boolean;
        mfaRequired?: boolean;
      }>;
    }>('/orgs');
  },

  patchOrg(body: {
    name: string;
    updateBranding?: boolean;
    reportHeader?: string;
    reportFooter?: string;
    currency?: string;
    mfaRequired?: boolean;
  }) {
    return request<{
      id: string;
      name: string;
      plan?: string;
      role?: string;
      hq?: string;
      currency?: string;
      reportHeader?: string;
      reportFooter?: string;
      hasLogo?: boolean;
    }>('/orgs', {
      method: 'PATCH',
      body: JSON.stringify(body),
    });
  },

  uploadOrgLogo(file: File) {
    const fd = new FormData();
    fd.append('file', file);
    return request<{
      id: string;
      name: string;
      hasLogo?: boolean;
      reportHeader?: string;
      reportFooter?: string;
    }>('/orgs/logo', { method: 'PUT', body: fd });
  },

  deleteOrgLogo() {
    return request<{
      id: string;
      name: string;
      hasLogo?: boolean;
    }>('/orgs/logo', { method: 'DELETE' });
  },

  listSavedViews(view: string) {
    return request<{
      items: Array<{
        id: string;
        view: string;
        name: string;
        query: string;
        filters: Record<string, string>;
        hiddenColumns: string[];
      }>;
    }>(`/saved-views?view=${encodeURIComponent(view)}`);
  },

  createSavedView(body: {
    view: string;
    name: string;
    query?: string;
    filters?: Record<string, string>;
    hiddenColumns?: string[];
  }) {
    return request<{
      id: string;
      view: string;
      name: string;
      query: string;
      filters: Record<string, string>;
      hiddenColumns: string[];
    }>('/saved-views', {
      method: 'POST',
      body: JSON.stringify(body),
    });
  },

  deleteSavedView(id: string) {
    return request<void>(`/saved-views/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    });
  },

  listAssets() {
    return request<{ items: Record<string, unknown>[] }>('/assets');
  },
  getAsset(id: string) {
    return request<Record<string, unknown>>(`/assets/${id}`);
  },
  createAsset(body: Json) {
    return request<Record<string, unknown>>('/assets', {
      method: 'POST',
      body: JSON.stringify(body),
    });
  },
  updateAsset(id: string, body: Json) {
    return request<Record<string, unknown>>(`/assets/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(body),
    });
  },
  deleteAsset(id: string) {
    return request<void>(`/assets/${id}`, { method: 'DELETE' });
  },

  listVehicleClasses() {
    return request<{ items: Record<string, unknown>[] }>('/vehicle-classes');
  },
  createVehicleClass(body: Json) {
    return request<Record<string, unknown>>('/vehicle-classes', {
      method: 'POST',
      body: JSON.stringify(body),
    });
  },
  updateVehicleClass(id: string, body: Json) {
    return request<Record<string, unknown>>(`/vehicle-classes/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(body),
    });
  },
  deleteVehicleClass(id: string) {
    return request<void>(`/vehicle-classes/${id}`, { method: 'DELETE' });
  },

  listVehicleGroups() {
    return request<{ items: Record<string, unknown>[] }>('/vehicle-groups');
  },
  createVehicleGroup(body: Json) {
    return request<Record<string, unknown>>('/vehicle-groups', {
      method: 'POST',
      body: JSON.stringify(body),
    });
  },
  updateVehicleGroup(id: string, body: Json) {
    return request<Record<string, unknown>>(`/vehicle-groups/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(body),
    });
  },
  deleteVehicleGroup(id: string) {
    return request<void>(`/vehicle-groups/${id}`, { method: 'DELETE' });
  },

  listCoPairs() {
    return request<{ items: Record<string, unknown>[] }>('/co-pairs');
  },
  createCoPair(body: Json) {
    return request<Record<string, unknown>>('/co-pairs', {
      method: 'POST',
      body: JSON.stringify(body),
    });
  },
  updateCoPair(id: string, body: Json) {
    return request<Record<string, unknown>>(`/co-pairs/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(body),
    });
  },

  /** Alias kept for catalog loaders; same data as work-orders. */
  listMaintenance() {
    return request<{ items: Record<string, unknown>[] }>('/maintenance');
  },
  listMaintenancePmDue() {
    return request<{
      daysBefore: number;
      summary: Record<string, unknown>;
      items: Record<string, unknown>[];
    }>('/maintenance/pm-due');
  },
  listFaultTriage(params?: { risk?: string; linked?: string; vehicleId?: string; q?: string }) {
    const qs = new URLSearchParams();
    if (params?.risk) qs.set('risk', params.risk);
    if (params?.linked) qs.set('linked', params.linked);
    if (params?.vehicleId) qs.set('vehicleId', params.vehicleId);
    if (params?.q) qs.set('q', params.q);
    const q = qs.toString();
    return request<{
      summary: { total: number; unlinked: number; byRisk: Record<string, number> };
      items: Array<Record<string, unknown>>;
    }>(`/maintenance/fault-triage${q ? `?${q}` : ''}`);
  },
  createFaultWorkOrder(body: {
    vehicleId: string;
    code: string;
    eventId?: string;
    due?: string;
    assignee?: string;
    note?: string;
  }) {
    return request<{
      workOrderId: string;
      created: boolean;
      workOrder: Record<string, unknown>;
      recommendedAction: Record<string, unknown>;
    }>('/maintenance/fault-triage/work-orders', {
      method: 'POST',
      body: JSON.stringify(body),
    });
  },
  listWorkOrders() {
    return request<{ items: Record<string, unknown>[] }>('/work-orders');
  },
  getWorkOrder(id: string) {
    return request<Record<string, unknown>>(`/work-orders/${id}`);
  },
  createWorkOrder(body: Json) {
    return request<Record<string, unknown>>('/work-orders', {
      method: 'POST',
      body: JSON.stringify(body),
    });
  },
  updateWorkOrder(id: string, body: Json) {
    return request<Record<string, unknown>>(`/work-orders/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(body),
    });
  },

  listHardwareStockItems() {
    return request<{ items: Record<string, unknown>[] }>('/hardware-stock/items');
  },
  createHardwareStockItem(body: Json) {
    return request<Record<string, unknown>>('/hardware-stock/items', {
      method: 'POST',
      body: JSON.stringify(body),
    });
  },
  updateHardwareStockItem(id: string, body: Json) {
    return request<Record<string, unknown>>(`/hardware-stock/items/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(body),
    });
  },
  reserveHardwareStockItem(id: string, body: Json = {}) {
    return request<Record<string, unknown>>(`/hardware-stock/items/${id}/reserve`, {
      method: 'POST',
      body: JSON.stringify(body),
    });
  },
  assignHardwareStockItem(id: string, body: Json) {
    return request<Record<string, unknown>>(`/hardware-stock/items/${id}/assign`, {
      method: 'POST',
      body: JSON.stringify(body),
    });
  },
  returnHardwareStockItem(id: string) {
    return request<Record<string, unknown>>(`/hardware-stock/items/${id}/return`, {
      method: 'POST',
      body: '{}',
    });
  },
  retireHardwareStockItem(id: string) {
    return request<Record<string, unknown>>(`/hardware-stock/items/${id}/retire`, {
      method: 'POST',
      body: '{}',
    });
  },
  createHardwareStockSim(body: Json) {
    return request<Record<string, unknown>>('/hardware-stock/sims', {
      method: 'POST',
      body: JSON.stringify(body),
    });
  },

  getHardwareLifecycleSummary(days?: 7 | 30) {
    const sp = new URLSearchParams();
    if (days === 30) sp.set('days', '30');
    const q = sp.toString();
    return request<{
      days?: number;
      asOf?: string;
      stock?: {
        itemsByStatus?: Array<{ status?: string; count?: number }>;
        simsByStatus?: Array<{ status?: string; count?: number }>;
      };
      installs?: {
        started?: number;
        completed?: number;
        passed?: number;
        failed?: number;
      };
      fleet?: {
        assignedDevices?: number;
        unassignedDevices?: number;
        online?: number;
        stale?: number;
        offline?: number;
      };
      rma?: { open?: number; openedInWindow?: number; closedInWindow?: number };
      warranty?: { active?: number; expiringSoon?: number };
      simAlerts?: { total?: number; byKind?: Record<string, number> };
      topFailedInstalls?: Array<{
        sessionId?: string;
        deviceId?: string;
        vehicleId?: string;
        finishedAt?: string;
      }>;
      honesty?: string;
    }>(`/hardware-lifecycle/summary${q ? `?${q}` : ''}`);
  },
  getHardwareLifecycleDevice(deviceId: string) {
    return request<Record<string, unknown>>(
      `/hardware-lifecycle/devices/${encodeURIComponent(deviceId)}`,
    );
  },
  getHardwareLifecycleSIMAlerts(kind?: string) {
    const sp = new URLSearchParams();
    if (kind) sp.set('kind', kind);
    const q = sp.toString();
    return request<{
      items?: Array<{
        simId?: string;
        iccid?: string;
        kind?: string;
        deviceId?: string;
        carrier?: string;
      }>;
    }>(`/hardware-lifecycle/sim-alerts${q ? `?${q}` : ''}`);
  },
  listHardwareLifecycleAccessories(params?: { deviceId?: string; vehicleId?: string }) {
    const sp = new URLSearchParams();
    if (params?.deviceId) sp.set('deviceId', params.deviceId);
    if (params?.vehicleId) sp.set('vehicleId', params.vehicleId);
    const q = sp.toString();
    return request<{ items: Record<string, unknown>[] }>(
      `/hardware-lifecycle/accessories${q ? `?${q}` : ''}`,
    );
  },
  createHardwareLifecycleAccessory(body: Record<string, unknown>) {
    return request<Record<string, unknown>>('/hardware-lifecycle/accessories', {
      method: 'POST',
      body: JSON.stringify(body),
    });
  },
  patchHardwareLifecycleAccessory(id: string, body: Record<string, unknown>) {
    return request<Record<string, unknown>>(`/hardware-lifecycle/accessories/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body: JSON.stringify(body),
    });
  },
  deleteHardwareLifecycleAccessory(id: string) {
    return request<void>(`/hardware-lifecycle/accessories/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    });
  },

  listWarranties() {
    return request<{ items: Record<string, unknown>[] }>('/warranties');
  },
  createWarranty(body: Json) {
    return request<Record<string, unknown>>('/warranties', {
      method: 'POST',
      body: JSON.stringify(body),
    });
  },
  updateWarranty(id: string, body: Json) {
    return request<Record<string, unknown>>(`/warranties/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(body),
    });
  },
  listRma() {
    return request<{ items: Record<string, unknown>[] }>('/rma');
  },
  createRma(body: Json) {
    return request<Record<string, unknown>>('/rma', {
      method: 'POST',
      body: JSON.stringify(body),
    });
  },
  updateRma(id: string, body: Json) {
    return request<Record<string, unknown>>(`/rma/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(body),
    });
  },
  approveRma(id: string) {
    return request<Record<string, unknown>>(`/rma/${id}/approve`, {
      method: 'POST',
      body: '{}',
    });
  },
  rejectRma(id: string) {
    return request<Record<string, unknown>>(`/rma/${id}/reject`, {
      method: 'POST',
      body: '{}',
    });
  },
  replaceRma(id: string, body: Json) {
    return request<Record<string, unknown>>(`/rma/${id}/replace`, {
      method: 'POST',
      body: JSON.stringify(body),
    });
  },
  closeRma(id: string) {
    return request<Record<string, unknown>>(`/rma/${id}/close`, {
      method: 'POST',
      body: '{}',
    });
  },

  listRentalCustomers(params?: { q?: string; blacklisted?: boolean }) {
    const q = new URLSearchParams();
    if (params?.q) q.set('q', params.q);
    if (params?.blacklisted != null) q.set('blacklisted', String(params.blacklisted));
    const qs = q.toString();
    return request<{ items: Record<string, unknown>[] }>(
      `/rental/customers${qs ? `?${qs}` : ''}`,
    );
  },
  createRentalCustomer(body: Json) {
    return request<Record<string, unknown>>('/rental/customers', {
      method: 'POST',
      body: JSON.stringify(body),
    });
  },
  updateRentalCustomer(id: string, body: Json) {
    return request<Record<string, unknown>>(`/rental/customers/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(body),
    });
  },
  listRentalRatePlans(params?: { active?: boolean }) {
    const q = new URLSearchParams();
    if (params?.active != null) q.set('active', String(params.active));
    const qs = q.toString();
    return request<{ items: Record<string, unknown>[] }>(
      `/rental/rate-plans${qs ? `?${qs}` : ''}`,
    );
  },
  createRentalRatePlan(body: Json) {
    return request<Record<string, unknown>>('/rental/rate-plans', {
      method: 'POST',
      body: JSON.stringify(body),
    });
  },
  updateRentalRatePlan(id: string, body: Json) {
    return request<Record<string, unknown>>(`/rental/rate-plans/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(body),
    });
  },
  listRentalAgreements(params?: { status?: string; customerId?: string; vehicleId?: string }) {
    const q = new URLSearchParams();
    if (params?.status) q.set('status', params.status);
    if (params?.customerId) q.set('customerId', params.customerId);
    if (params?.vehicleId) q.set('vehicleId', params.vehicleId);
    const qs = q.toString();
    return request<{ items: Record<string, unknown>[] }>(
      `/rental/agreements${qs ? `?${qs}` : ''}`,
    );
  },
  createRentalAgreement(body: Json) {
    return request<Record<string, unknown>>('/rental/agreements', {
      method: 'POST',
      body: JSON.stringify(body),
    });
  },
  updateRentalAgreement(id: string, body: Json) {
    return request<Record<string, unknown>>(`/rental/agreements/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(body),
    });
  },
  reserveRentalAgreement(id: string) {
    return request<Record<string, unknown>>(`/rental/agreements/${id}/reserve`, {
      method: 'POST',
      body: '{}',
    });
  },
  activateRentalAgreement(id: string) {
    return request<Record<string, unknown>>(`/rental/agreements/${id}/activate`, {
      method: 'POST',
      body: '{}',
    });
  },
  cancelRentalAgreement(id: string) {
    return request<Record<string, unknown>>(`/rental/agreements/${id}/cancel`, {
      method: 'POST',
      body: '{}',
    });
  },
  closeRentalAgreement(id: string) {
    return request<Record<string, unknown>>(`/rental/agreements/${id}/close`, {
      method: 'POST',
      body: '{}',
    });
  },
  checkoutRentalAgreement(id: string, body: Json) {
    return request<Record<string, unknown>>(`/rental/agreements/${id}/checkout`, {
      method: 'POST',
      body: JSON.stringify(body),
    });
  },
  returnRentalAgreement(id: string, body: Json) {
    return request<Record<string, unknown>>(`/rental/agreements/${id}/return`, {
      method: 'POST',
      body: JSON.stringify(body),
    });
  },
  uploadRentalReturnPhoto(id: string, file: File) {
    const fd = new FormData();
    fd.append('file', file);
    return request<{ key?: string; return?: Record<string, unknown> }>(
      `/rental/agreements/${id}/return/photos`,
      { method: 'POST', body: fd },
    );
  },
  createRentalRenterReview(
    id: string,
    body: {
      punctuality: number;
      cleanliness: number;
      communication: number;
      vehicleRespect: number;
      comment?: string;
    },
  ) {
    return request<Record<string, unknown>>(
      `/rental/agreements/${id}/renter-review`,
      { method: 'POST', body: JSON.stringify(body) },
    );
  },
  getRentalRenterReview(id: string) {
    return request<Record<string, unknown>>(
      `/rental/agreements/${id}/renter-review`,
    );
  },
  getRentalCustomerHistory(id: string) {
    return request<{
      customer?: Record<string, unknown>;
      stats?: Record<string, unknown>;
      recentAgreements?: Record<string, unknown>[];
      recentReviews?: Record<string, unknown>[];
    }>(`/rental/customers/${id}/history`);
  },
  flagRentalRenterReview(id: string, body: { reason: string; notes?: string }) {
    return request<Record<string, unknown>>(
      `/rental/renter-reviews/${id}/flags`,
      { method: 'POST', body: JSON.stringify(body) },
    );
  },
  listRentalReviewFlags(params?: { status?: string }) {
    const q = new URLSearchParams();
    if (params?.status) q.set('status', params.status);
    const qs = q.toString();
    return request<{ items: Record<string, unknown>[] }>(
      `/rental/renter-reviews/flags${qs ? `?${qs}` : ''}`,
    );
  },
  resolveRentalReviewFlag(
    id: string,
    body: { status?: string; notes?: string },
  ) {
    return request<Record<string, unknown>>(
      `/rental/renter-reviews/flags/${id}/resolve`,
      { method: 'POST', body: JSON.stringify(body) },
    );
  },
  setRentalRenterReviewVisibility(id: string, visibility: 'visible' | 'hidden') {
    return request<Record<string, unknown>>(
      `/rental/renter-reviews/${id}/visibility`,
      { method: 'POST', body: JSON.stringify({ visibility }) },
    );
  },
  extendRentalAgreement(id: string, body: Json) {
    return request<Record<string, unknown>>(`/rental/agreements/${id}/extend`, {
      method: 'POST',
      body: JSON.stringify(body),
    });
  },
  createRentalDamage(id: string, body: Json) {
    return request<Record<string, unknown>>(`/rental/agreements/${id}/damage`, {
      method: 'POST',
      body: JSON.stringify(body),
    });
  },
  listRentalBreaches(id: string) {
    return request<{ items: Record<string, unknown>[] }>(
      `/rental/agreements/${id}/breaches`,
    );
  },
  setRentalAgreementLimits(id: string, body: Json) {
    return request<Record<string, unknown>>(`/rental/agreements/${id}/limits`, {
      method: 'PUT',
      body: JSON.stringify(body),
    });
  },
  listRentalOverdue() {
    return request<{ items: Record<string, unknown>[] }>('/rental/overdue');
  },
  listRentalStolen(params?: { status?: string; agreementId?: string }) {
    const q = new URLSearchParams();
    if (params?.status) q.set('status', params.status);
    if (params?.agreementId) q.set('agreementId', params.agreementId);
    const qs = q.toString();
    return request<{ items: Record<string, unknown>[] }>(
      `/rental/stolen${qs ? `?${qs}` : ''}`,
    );
  },
  getRentalStolen(id: string) {
    return request<Record<string, unknown>>(`/rental/stolen/${id}`);
  },
  declareRentalStolen(
    agreementId: string,
    body: {
      notes?: string;
      policeRef?: string;
      requestImmobilize?: boolean;
    },
  ) {
    return request<Record<string, unknown>>(
      `/rental/agreements/${agreementId}/stolen`,
      { method: 'POST', body: JSON.stringify(body) },
    );
  },
	resolveRentalStolen(
    id: string,
    body?: {
      resolution?: string;
      notes?: string;
      agreementStatus?: string;
    },
  ) {
    return request<Record<string, unknown>>(`/rental/stolen/${id}/resolve`, {
      method: 'POST',
      body: JSON.stringify(body || {}),
    });
  },
  requestStolenImmobilize(id: string, body?: { reason?: string }) {
    return request<Record<string, unknown>>(`/rental/stolen/${id}/immobilize`, {
      method: 'POST',
      body: JSON.stringify(body || {}),
    });
  },
  listRentalCharges(id: string) {
    return request<{ items: Record<string, unknown>[] }>(
      `/rental/agreements/${id}/charges`,
    );
  },
  recomputeRentalCharges(id: string) {
    return request<{ items: Record<string, unknown>[] }>(
      `/rental/agreements/${id}/charges/recompute`,
      { method: 'POST', body: '{}' },
    );
  },
  listRentalUtilization(
    from: string,
    to: string,
    params?: { branchId?: string; vehicleId?: string },
  ) {
    const q = new URLSearchParams({ from, to });
    if (params?.branchId) q.set('branchId', params.branchId);
    if (params?.vehicleId) q.set('vehicleId', params.vehicleId);
    return request<{ items: Record<string, unknown>[] }>(
      `/rental/reports/utilization?${q}`,
    );
  },
  async downloadRentalUtilizationCsv(from: string, to: string) {
    const q = new URLSearchParams({ from, to, format: 'csv' });
    const headers = new Headers();
    const token = getToken();
    if (token) headers.set('Authorization', `Bearer ${token}`);
    const tenant = getTenantId();
    if (tenant) headers.set('X-Org-Id', tenant);
    headers.set('Accept', 'text/csv');
    const res = await fetch(
      `${apiBase()}/rental/reports/utilization?${q}`,
      { headers },
    );
    if (!res.ok) {
      if (res.status === 401) notifyUnauthorized();
      throw new ApiError(res.status, res.statusText || 'CSV download failed');
    }
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'rental-utilization.csv';
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  },
  listRentalAvailability(from: string, to: string, params?: { branchId?: string; vehicleId?: string }) {
    const q = new URLSearchParams({ from, to });
    if (params?.branchId) q.set('branchId', params.branchId);
    if (params?.vehicleId) q.set('vehicleId', params.vehicleId);
    return request<{ items: Record<string, unknown>[] }>(`/rental/availability?${q}`);
  },
  createRentalBlock(body: {
    vehicleId: string;
    kind: string;
    startAt: string;
    endAt: string;
    notes?: string;
  }) {
    return request<Record<string, unknown>>('/rental/blocks', {
      method: 'POST',
      body: JSON.stringify(body),
    });
  },
  getRentalBlock(id: string) {
    return request<Record<string, unknown>>(`/rental/blocks/${id}`);
  },
  patchRentalBlock(
    id: string,
    body: {
      vehicleId?: string;
      kind?: string;
      startAt?: string;
      endAt?: string;
      notes?: string;
    },
  ) {
    return request<Record<string, unknown>>(`/rental/blocks/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(body),
    });
  },
  deleteRentalBlock(id: string) {
    return request<void>(`/rental/blocks/${id}`, { method: 'DELETE' });
  },

  listImmobilizeRequests(params?: {
    vehicleId?: string;
    agreementId?: string;
    status?: string;
    limit?: number;
  }) {
    const q = new URLSearchParams();
    if (params?.vehicleId) q.set('vehicleId', params.vehicleId);
    if (params?.agreementId) q.set('agreementId', params.agreementId);
    if (params?.status) q.set('status', params.status);
    if (params?.limit) q.set('limit', String(params.limit));
    const qs = q.toString();
    return request<{ items: Record<string, unknown>[] }>(
      `/immobilize/requests${qs ? `?${qs}` : ''}`,
    );
  },
  createImmobilizeRequest(body: {
    vehicleId: string;
    reason: string;
    agreementId?: string;
  }) {
    return request<Record<string, unknown>>('/immobilize/requests', {
      method: 'POST',
      body: JSON.stringify(body),
    });
  },
  getImmobilizeRequest(id: string) {
    return request<Record<string, unknown>>(`/immobilize/requests/${id}`);
  },
  approveImmobilizeRequest(id: string) {
    return request<Record<string, unknown>>(`/immobilize/requests/${id}/approve`, {
      method: 'POST',
      body: '{}',
    });
  },
  rejectImmobilizeRequest(id: string, body?: { reason?: string }) {
    return request<Record<string, unknown>>(`/immobilize/requests/${id}/reject`, {
      method: 'POST',
      body: JSON.stringify(body || {}),
    });
  },
  restoreImmobilizeRequest(id: string) {
    return request<Record<string, unknown>>(`/immobilize/requests/${id}/restore`, {
      method: 'POST',
      body: '{}',
    });
  },
  getImmobilizePolicy() {
    return request<Record<string, unknown>>('/immobilize/policy');
  },
  patchImmobilizePolicy(body: { twoPersonRequired?: boolean; schoolAllowed?: boolean }) {
    return request<Record<string, unknown>>('/immobilize/policy', {
      method: 'PATCH',
      body: JSON.stringify(body),
    });
  },

  listSchoolStudents(params?: { q?: string; status?: string }) {
    const q = new URLSearchParams();
    if (params?.q) q.set('q', params.q);
    if (params?.status) q.set('status', params.status);
    const qs = q.toString();
    return request<{ items: Record<string, unknown>[] }>(
      `/school/students${qs ? `?${qs}` : ''}`,
    );
  },
  createSchoolStudent(body: Json) {
    return request<Record<string, unknown>>('/school/students', {
      method: 'POST',
      body: JSON.stringify(body),
    });
  },
  updateSchoolStudent(id: string, body: Json) {
    return request<Record<string, unknown>>(`/school/students/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(body),
    });
  },
  listSchoolStudentGuardians(studentId: string) {
    return request<{ items: Record<string, unknown>[] }>(
      `/school/students/${studentId}/guardians`,
    );
  },
  linkSchoolGuardian(studentId: string, body: Json) {
    return request<Record<string, unknown>>(`/school/students/${studentId}/guardians`, {
      method: 'POST',
      body: JSON.stringify(body),
    });
  },
  unlinkSchoolGuardian(studentId: string, guardianId: string) {
    return request<void>(`/school/students/${studentId}/guardians/${guardianId}`, {
      method: 'DELETE',
    });
  },
  listSchoolGuardians(params?: { q?: string }) {
    const q = new URLSearchParams();
    if (params?.q) q.set('q', params.q);
    const qs = q.toString();
    return request<{ items: Record<string, unknown>[] }>(
      `/school/guardians${qs ? `?${qs}` : ''}`,
    );
  },
  createSchoolGuardian(body: Json) {
    return request<Record<string, unknown>>('/school/guardians', {
      method: 'POST',
      body: JSON.stringify(body),
    });
  },
  updateSchoolGuardian(id: string, body: Json) {
    return request<Record<string, unknown>>(`/school/guardians/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(body),
    });
  },
  inviteSchoolGuardian(id: string, body?: Json) {
    return request<{
      guardian?: Record<string, unknown>;
      inviteUrl?: string;
      deepLink?: string;
      expiresIn?: number;
    }>(`/school/guardians/${id}/invite`, {
      method: 'POST',
      body: JSON.stringify(body || {}),
    });
  },
  listSchoolShareLinks(studentId: string) {
    return request<{ items: Record<string, unknown>[] }>(
      `/school/students/${studentId}/share-links`,
    );
  },
  createSchoolShareLink(studentId: string, body?: Json) {
    return request<{
      id?: string;
      token?: string;
      urlPath?: string;
      expiresAt?: string;
      label?: string;
    }>(`/school/students/${studentId}/share-links`, {
      method: 'POST',
      body: JSON.stringify(body || {}),
    });
  },
  revokeSchoolShareLink(id: string) {
    return request<Record<string, unknown>>(`/school/share-links/${id}/revoke`, {
      method: 'POST',
      body: JSON.stringify({}),
    });
  },
  listSchoolCalendarExceptions(params?: {
    from?: string;
    to?: string;
    routeId?: string;
    kind?: string;
  }) {
    const q = new URLSearchParams();
    if (params?.from) q.set('from', params.from);
    if (params?.to) q.set('to', params.to);
    if (params?.routeId) q.set('routeId', params.routeId);
    if (params?.kind) q.set('kind', params.kind);
    const qs = q.toString();
    return request<{ items: Record<string, unknown>[] }>(
      `/school/calendar-exceptions${qs ? `?${qs}` : ''}`,
    );
  },
  createSchoolCalendarException(body: Json) {
    return request<Record<string, unknown>>('/school/calendar-exceptions', {
      method: 'POST',
      body: JSON.stringify(body),
    });
  },
  updateSchoolCalendarException(id: string, body: Json) {
    return request<Record<string, unknown>>(`/school/calendar-exceptions/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(body),
    });
  },
  deleteSchoolCalendarException(id: string) {
    return request<void>(`/school/calendar-exceptions/${id}`, {
      method: 'DELETE',
    });
  },
  listSchoolAttendanceReport(
    from: string,
    to: string,
    params?: { routeId?: string; studentId?: string },
  ) {
    const q = new URLSearchParams({ from, to });
    if (params?.routeId) q.set('routeId', params.routeId);
    if (params?.studentId) q.set('studentId', params.studentId);
    return request<{ items: Record<string, unknown>[] }>(
      `/school/reports/attendance?${q}`,
    );
  },
  listSchoolOnTimeReport(from: string, to: string, params?: { routeId?: string }) {
    const q = new URLSearchParams({ from, to });
    if (params?.routeId) q.set('routeId', params.routeId);
    return request<{ items: Record<string, unknown>[] }>(
      `/school/reports/on-time?${q}`,
    );
  },
  async downloadSchoolAttendanceCsv(from: string, to: string) {
    const q = new URLSearchParams({ from, to, format: 'csv' });
    const headers = new Headers();
    const token = getToken();
    if (token) headers.set('Authorization', `Bearer ${token}`);
    const tenant = getTenantId();
    if (tenant) headers.set('X-Org-Id', tenant);
    headers.set('Accept', 'text/csv');
    const res = await fetch(`${apiBase()}/school/reports/attendance?${q}`, {
      headers,
    });
    if (!res.ok) {
      if (res.status === 401) notifyUnauthorized();
      throw new ApiError(res.status, res.statusText || 'CSV download failed');
    }
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'school-attendance.csv';
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  },
  async downloadSchoolOnTimeCsv(from: string, to: string) {
    const q = new URLSearchParams({ from, to, format: 'csv' });
    const headers = new Headers();
    const token = getToken();
    if (token) headers.set('Authorization', `Bearer ${token}`);
    const tenant = getTenantId();
    if (tenant) headers.set('X-Org-Id', tenant);
    headers.set('Accept', 'text/csv');
    const res = await fetch(`${apiBase()}/school/reports/on-time?${q}`, {
      headers,
    });
    if (!res.ok) {
      if (res.status === 401) notifyUnauthorized();
      throw new ApiError(res.status, res.statusText || 'CSV download failed');
    }
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'school-on-time.csv';
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  },
  listSchoolRoutes(params?: { active?: boolean }) {
    const q = new URLSearchParams();
    if (params?.active != null) q.set('active', String(params.active));
    const qs = q.toString();
    return request<{ items: Record<string, unknown>[] }>(
      `/school/routes${qs ? `?${qs}` : ''}`,
    );
  },
  createSchoolRoute(body: Json) {
    return request<Record<string, unknown>>('/school/routes', {
      method: 'POST',
      body: JSON.stringify(body),
    });
  },
  updateSchoolRoute(id: string, body: Json) {
    return request<Record<string, unknown>>(`/school/routes/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(body),
    });
  },
  listSchoolRouteStops(routeId: string) {
    return request<{ items: Record<string, unknown>[] }>(
      `/school/routes/${routeId}/stops`,
    );
  },
  getSchoolRouteGeometry(routeId: string) {
    return request<{
      distanceM?: number;
      durationS?: number;
      geometry?: [number, number][];
      source?: string;
    }>(`/school/routes/${routeId}/route`);
  },
  createSchoolRouteStop(routeId: string, body: Json) {
    return request<Record<string, unknown>>(`/school/routes/${routeId}/stops`, {
      method: 'POST',
      body: JSON.stringify(body),
    });
  },
  updateSchoolRouteStop(stopId: string, body: Json) {
    return request<Record<string, unknown>>(`/school/stops/${stopId}`, {
      method: 'PATCH',
      body: JSON.stringify(body),
    });
  },
  deleteSchoolRouteStop(stopId: string) {
    return request<void>(`/school/stops/${stopId}`, {
      method: 'DELETE',
    });
  },
  reorderSchoolRouteStops(routeId: string, stopIds: string[]) {
    return request<{ items: Record<string, unknown>[] }>(
      `/school/routes/${routeId}/stops/reorder`,
      {
        method: 'PUT',
        body: JSON.stringify({ stopIds }),
      },
    );
  },
  listSchoolStopPassengers(stopId: string) {
    return request<{ studentIds: string[] }>(`/school/stops/${stopId}/passengers`);
  },
  setSchoolStopPassengers(stopId: string, studentIds: string[]) {
    return request<{ studentIds: string[] }>(`/school/stops/${stopId}/passengers`, {
      method: 'PUT',
      body: JSON.stringify({ studentIds }),
    });
  },
  listSchoolAssignments(params?: {
    status?: string;
    routeId?: string;
    vehicleId?: string;
    driverId?: string;
  }) {
    const q = new URLSearchParams();
    if (params?.status) q.set('status', params.status);
    if (params?.routeId) q.set('routeId', params.routeId);
    if (params?.vehicleId) q.set('vehicleId', params.vehicleId);
    if (params?.driverId) q.set('driverId', params.driverId);
    const qs = q.toString();
    return request<{ items: Record<string, unknown>[] }>(
      `/school/assignments${qs ? `?${qs}` : ''}`,
    );
  },
  createSchoolAssignment(body: Json) {
    return request<Record<string, unknown>>('/school/assignments', {
      method: 'POST',
      body: JSON.stringify(body),
    });
  },
  updateSchoolAssignment(id: string, body: Json) {
    return request<Record<string, unknown>>(`/school/assignments/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(body),
    });
  },
  getSchoolSettings() {
    return request<{
      tenantId?: string;
      positionSource?: string;
      precisionM?: number;
      shareMedicalWithDriver?: boolean;
      autoBoard?: boolean;
      corridorRadiusM?: number;
      arrivalImminentM?: number;
      notifyParentOnDeviation?: boolean;
      updatedAt?: string;
    }>('/school/settings');
  },
  patchSchoolSettings(body: {
    positionSource?: string;
    precisionM?: number;
    shareMedicalWithDriver?: boolean;
    autoBoard?: boolean;
    corridorRadiusM?: number;
    arrivalImminentM?: number;
    notifyParentOnDeviation?: boolean;
  }) {
    return request<{
      tenantId?: string;
      positionSource?: string;
      precisionM?: number;
      shareMedicalWithDriver?: boolean;
      autoBoard?: boolean;
      corridorRadiusM?: number;
      arrivalImminentM?: number;
      notifyParentOnDeviation?: boolean;
      updatedAt?: string;
    }>('/school/settings', {
      method: 'PATCH',
      body: JSON.stringify(body),
    });
  },
  listSchoolSafety(params?: { status?: string; limit?: number }) {
    const q = new URLSearchParams();
    if (params?.status) q.set('status', params.status);
    if (params?.limit) q.set('limit', String(params.limit));
    const qs = q.toString();
    return request<{ items: Record<string, unknown>[] }>(
      `/school/safety${qs ? `?${qs}` : ''}`,
    );
  },
  listSchoolRuns(params?: {
    date?: string;
    status?: string;
    routeId?: string;
    driverId?: string;
    vehicleId?: string;
  }) {
    const q = new URLSearchParams();
    if (params?.date) q.set('date', params.date);
    if (params?.status) q.set('status', params.status);
    if (params?.routeId) q.set('routeId', params.routeId);
    if (params?.driverId) q.set('driverId', params.driverId);
    if (params?.vehicleId) q.set('vehicleId', params.vehicleId);
    const qs = q.toString();
    return request<{ items: Record<string, unknown>[] }>(
      `/school/runs${qs ? `?${qs}` : ''}`,
    );
  },
  materializeSchoolRuns(body: {
    date?: string;
    routeId?: string;
    assignmentId?: string;
  }) {
    return request<{ items: Record<string, unknown>[] }>('/school/runs/materialize', {
      method: 'POST',
      body: JSON.stringify(body),
    });
  },
  getSchoolRun(id: string) {
    return request<Record<string, unknown>>(`/school/runs/${id}`);
  },
  getSchoolRunBoard(id: string) {
    return request<{
      runId?: string;
      status?: string;
      runDate?: string;
      route?: { id?: string; name?: string; code?: string };
      vehicle?: { id?: string; label?: string };
      positionSource?: string;
      stops?: Array<{
        id?: string;
        seq?: number;
        name?: string;
        status?: string;
        students?: Array<{
          id?: string;
          displayName?: string;
          attendance?: { action?: string; recordedAt?: string } | null;
        }>;
      }>;
    }>(`/school/runs/${id}/board`);
  },
  patchSchoolRun(id: string, body: Json) {
    return request<Record<string, unknown>>(`/school/runs/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(body),
    });
  },

  listSupportTickets() {
    return request<{ items: Record<string, unknown>[] }>('/support/tickets');
  },
  createSupportTicket(body: Json) {
    return request<Record<string, unknown>>('/support/tickets', {
      method: 'POST',
      body: JSON.stringify(body),
    });
  },
  updateSupportTicket(id: string, body: Json) {
    return request<Record<string, unknown>>(`/support/tickets/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(body),
    });
  },
  resolveSupportTicket(id: string) {
    return request<Record<string, unknown>>(`/support/tickets/${id}/resolve`, {
      method: 'POST',
      body: '{}',
    });
  },
  closeSupportTicket(id: string) {
    return request<Record<string, unknown>>(`/support/tickets/${id}/close`, {
      method: 'POST',
      body: '{}',
    });
  },
  listSupportTicketNotes(id: string) {
    return request<{ items: Record<string, unknown>[] }>(
      `/support/tickets/${id}/notes`,
    );
  },
  addSupportTicketNote(id: string, body: Json) {
    return request<Record<string, unknown>>(`/support/tickets/${id}/notes`, {
      method: 'POST',
      body: JSON.stringify(body),
    });
  },

  listBranches() {
    return request<{ items: Record<string, unknown>[] }>('/branches');
  },
  createBranch(body: Json) {
    return request<Record<string, unknown>>('/branches', {
      method: 'POST',
      body: JSON.stringify(body),
    });
  },
  patchBranch(id: string, body: Json) {
    return request<Record<string, unknown>>(`/branches/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(body),
    });
  },
  deleteBranch(id: string) {
    return request<void>(`/branches/${id}`, { method: 'DELETE' });
  },
  listBranchMembers(id: string) {
    return request<{ items: Record<string, unknown>[] }>(`/branches/${id}/members`);
  },
  setBranchMembers(id: string, userIds: string[]) {
    return request<{ items: Record<string, unknown>[] }>(`/branches/${id}/members`, {
      method: 'PUT',
      body: JSON.stringify({ userIds }),
    });
  },
  listMyBranches() {
    return request<{ items: Record<string, unknown>[] }>('/me/branches');
  },
  getBranchReturnEta(branchId: string, vehicleId: string) {
    const q = new URLSearchParams({ vehicleId });
    return request<{
      vehicleId: string;
      branchId: string;
      branchName: string;
      distanceM: number;
      durationS: number;
      etaAt: string;
      etaSource: string;
      freeFlow: boolean;
    }>(`/branches/${branchId}/return-eta?${q}`);
  },
  getVehicleReturnToDepot(vehicleId: string, branchId?: string) {
    const q = new URLSearchParams();
    if (branchId) q.set('branchId', branchId);
    const qs = q.toString();
    return request<{
      vehicleId: string;
      branchId: string;
      branchName: string;
      distanceM: number;
      durationS: number;
      etaAt: string;
      etaSource: string;
      freeFlow: boolean;
    }>(`/vehicles/${vehicleId}/return-to-depot${qs ? `?${qs}` : ''}`);
  },

  listPermissions() {
    return request<{ items: Record<string, unknown>[] }>('/permissions');
  },
  listRoles() {
    return request<{ items: Record<string, unknown>[] }>('/roles');
  },
  createRole(body: Json) {
    return request<Record<string, unknown>>('/roles', {
      method: 'POST',
      body: JSON.stringify(body),
    });
  },
  patchRole(id: string, body: Json) {
    return request<Record<string, unknown>>(`/roles/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(body),
    });
  },
  deleteRole(id: string) {
    return request<void>(`/roles/${id}`, { method: 'DELETE' });
  },

  listBreakGlass(params?: { status?: string; limit?: number }) {
    const q = new URLSearchParams();
    if (params?.status) q.set('status', params.status);
    if (params?.limit) q.set('limit', String(params.limit));
    const qs = q.toString();
    return request<{
      items: Array<{
        id: string;
        tenantId: string;
        targetUserId: string;
        targetEmail?: string;
        grantedByUserId: string;
        reason: string;
        status: string;
        startsAt: string;
        expiresAt: string;
        revokedAt?: string;
        revokedByUserId?: string;
        createdAt: string;
        updatedAt: string;
      }>;
    }>(`/governance/break-glass${qs ? `?${qs}` : ''}`);
  },
  createBreakGlass(body: { targetUserId: string; reason: string; ttlMinutes?: number }) {
    return request<Record<string, unknown>>('/governance/break-glass', {
      method: 'POST',
      body: JSON.stringify(body),
    });
  },
  getBreakGlass(id: string) {
    return request<Record<string, unknown>>(`/governance/break-glass/${id}`);
  },
  revokeBreakGlass(id: string) {
    return request<Record<string, unknown>>(`/governance/break-glass/${id}/revoke`, {
      method: 'POST',
    });
  },
  getGovernanceTrustSummary() {
    return request<{
      asOf: string;
      honesty: string;
      breakGlass: { active: number; createdLast24h: number };
      exports: { createdLast24h: number };
      immobilize: { requestedLast24h: number; approvedLast24h: number };
      audit: { mutationsLast24h: number };
    }>('/governance/trust-summary');
  },

  listMaintenanceVendors() {
    return request<{ items: Record<string, unknown>[] }>('/maintenance/vendors');
  },
  createMaintenanceVendor(body: Json) {
    return request<Record<string, unknown>>('/maintenance/vendors', {
      method: 'POST',
      body: JSON.stringify(body),
    });
  },
  patchMaintenanceVendor(id: string, body: Json) {
    return request<Record<string, unknown>>(`/maintenance/vendors/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(body),
    });
  },
  deleteMaintenanceVendor(id: string) {
    return request<void>(`/maintenance/vendors/${id}`, { method: 'DELETE' });
  },

  listMaintenanceTemplates() {
    return request<{ items: Record<string, unknown>[] }>('/maintenance/templates');
  },
  createMaintenanceTemplate(body: Json) {
    return request<Record<string, unknown>>('/maintenance/templates', {
      method: 'POST',
      body: JSON.stringify(body),
    });
  },
  patchMaintenanceTemplate(id: string, body: Json) {
    return request<Record<string, unknown>>(`/maintenance/templates/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(body),
    });
  },
  deleteMaintenanceTemplate(id: string) {
    return request<void>(`/maintenance/templates/${id}`, { method: 'DELETE' });
  },
  materializeMaintenanceTemplate(id: string, body: Json) {
    return request<Record<string, unknown>>(`/maintenance/templates/${id}/materialize`, {
      method: 'POST',
      body: JSON.stringify(body),
    });
  },

  listMaintenanceHourSchedules(vehicleId?: string) {
    const q = vehicleId ? `?vehicleId=${encodeURIComponent(vehicleId)}` : '';
    return request<{ items: Record<string, unknown>[] }>(`/maintenance/hour-schedules${q}`);
  },
  createMaintenanceHourSchedule(body: Json) {
    return request<Record<string, unknown>>('/maintenance/hour-schedules', {
      method: 'POST',
      body: JSON.stringify(body),
    });
  },
  patchMaintenanceHourSchedule(id: string, body: Json) {
    return request<Record<string, unknown>>(`/maintenance/hour-schedules/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(body),
    });
  },
  deleteMaintenanceHourSchedule(id: string) {
    return request<void>(`/maintenance/hour-schedules/${id}`, { method: 'DELETE' });
  },

  listWorkOrderLines(workOrderId: string) {
    return request<{ items: Record<string, unknown>[] }>(
      `/maintenance/work-orders/${workOrderId}/lines`,
    );
  },
  addWorkOrderLine(workOrderId: string, body: Json) {
    return request<Record<string, unknown>>(
      `/maintenance/work-orders/${workOrderId}/lines`,
      { method: 'POST', body: JSON.stringify(body) },
    );
  },
  deleteWorkOrderLine(workOrderId: string, lineId: string) {
    return request<void>(
      `/maintenance/work-orders/${workOrderId}/lines/${lineId}`,
      { method: 'DELETE' },
    );
  },
  submitWorkOrderApproval(workOrderId: string) {
    return request<Record<string, unknown>>(
      `/maintenance/work-orders/${workOrderId}/submit-approval`,
      { method: 'POST', body: '{}' },
    );
  },
  approveWorkOrder(workOrderId: string) {
    return request<Record<string, unknown>>(
      `/maintenance/work-orders/${workOrderId}/approve`,
      { method: 'POST', body: '{}' },
    );
  },
  rejectWorkOrder(workOrderId: string) {
    return request<Record<string, unknown>>(
      `/maintenance/work-orders/${workOrderId}/reject`,
      { method: 'POST', body: '{}' },
    );
  },
  listWorkOrderAttachments(workOrderId: string) {
    return request<{ items: Record<string, unknown>[] }>(
      `/maintenance/work-orders/${workOrderId}/attachments`,
    );
  },
  addWorkOrderAttachment(workOrderId: string, body: Json) {
    return request<Record<string, unknown>>(
      `/maintenance/work-orders/${workOrderId}/attachments`,
      { method: 'POST', body: JSON.stringify(body) },
    );
  },

  listComplianceDocTypes() {
    return request<{ items: Record<string, unknown>[] }>('/maintenance/doc-types');
  },
  createComplianceDocType(body: Json) {
    return request<Record<string, unknown>>('/maintenance/doc-types', {
      method: 'POST',
      body: JSON.stringify(body),
    });
  },
  patchComplianceDocType(id: string, body: Json) {
    return request<Record<string, unknown>>(`/maintenance/doc-types/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(body),
    });
  },
  deleteComplianceDocType(id: string) {
    return request<void>(`/maintenance/doc-types/${id}`, { method: 'DELETE' });
  },
  verifyComplianceDocument(id: string, status: string) {
    return request<Record<string, unknown>>(`/compliance/documents/${id}/verify`, {
      method: 'POST',
      body: JSON.stringify({ status }),
    });
  },

  getMaintenanceReminderSettings() {
    return request<Record<string, unknown>>('/maintenance/reminder-settings');
  },
  patchMaintenanceReminderSettings(body: Json) {
    return request<Record<string, unknown>>('/maintenance/reminder-settings', {
      method: 'PATCH',
      body: JSON.stringify(body),
    });
  },

  listSites() {
    return request<{ items: Record<string, unknown>[] }>('/sites');
  },
  getSite(id: string) {
    return request<Record<string, unknown>>(`/sites/${id}`);
  },
  createSite(body: Json) {
    return request<Record<string, unknown>>('/sites', {
      method: 'POST',
      body: JSON.stringify(body),
    });
  },
  updateSite(id: string, body: Json) {
    return request<Record<string, unknown>>(`/sites/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(body),
    });
  },
  deleteSite(id: string) {
    return request<void>(`/sites/${id}`, { method: 'DELETE' });
  },

  listComplianceDocs() {
    return request<{ items: Record<string, unknown>[] }>('/compliance/documents');
  },
  createDocument(body: Json) {
    return request<Record<string, unknown>>('/compliance/documents', {
      method: 'POST',
      body: JSON.stringify(body),
    });
  },
  uploadComplianceDocument(fields: {
    entityType: string;
    entity: string;
    entityId?: string;
    doc: string;
    expiry?: string;
    file: File;
  }) {
    const fd = new FormData();
    fd.append('entityType', fields.entityType);
    fd.append('entity', fields.entity);
    if (fields.entityId) fd.append('entityId', fields.entityId);
    fd.append('doc', fields.doc);
    if (fields.expiry) fd.append('expiry', fields.expiry);
    fd.append('file', fields.file);
    return request<Record<string, unknown>>('/compliance/documents', {
      method: 'POST',
      body: fd,
    });
  },
  async downloadComplianceDocument(id: string, filename?: string) {
    const headers = new Headers();
    const token = getToken();
    if (token) headers.set('Authorization', `Bearer ${token}`);
    const tenant = getTenantId();
    if (tenant) headers.set('X-Org-Id', tenant);
    const res = await fetch(
      `${apiBase()}/compliance/documents/${id}/download`,
      { headers },
    );
    if (!res.ok) throw new ApiError(res.status, 'Download failed');
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename || 'document';
    a.click();
    URL.revokeObjectURL(url);
  },
  listIftaCrossings() {
    return request<{ items: Record<string, unknown>[] }>('/compliance/ifta/crossings');
  },

  listComplianceFilings() {
    return request<{ items: Record<string, unknown>[] }>('/compliance/filings');
  },
  getComplianceWorkspaceSummary() {
    return request<{
      asOf?: string;
      windowDays?: number;
      documents?: { expired?: number; expiringSoon?: number; unverified?: number };
      licences?: { expired?: number; expiringSoon?: number };
      training?: { expired?: number; expiringSoon?: number };
      dvir?: { openOos?: number };
      filings?: { draft?: number; packaged?: number; submitted?: number; archived?: number };
      drivers?: { missingQualification?: number };
      readiness?: { ready?: number; notReady?: number; unknown?: number };
      topIssues?: Array<{
        kind?: string;
        severity?: string;
        entityType?: string;
        entityId?: string;
        label?: string;
        detail?: string;
      }>;
    }>('/compliance/workspace/summary');
  },
  getComplianceWorkspaceExpiring(params?: { days?: number; branchId?: string }) {
    const sp = new URLSearchParams();
    if (params?.days) sp.set('days', String(params.days));
    if (params?.branchId) sp.set('branchId', params.branchId);
    const q = sp.toString();
    return request<{
      days?: number;
      asOf?: string;
      branches?: Array<{
        branchId?: string;
        branchName?: string;
        expired?: number;
        expiringSoon?: number;
        items?: Array<Record<string, unknown>>;
      }>;
    }>(`/compliance/workspace/expiring${q ? `?${q}` : ''}`);
  },
  getDriverQualificationFile(driverId: string) {
    return request<Record<string, unknown>>(
      `/compliance/workspace/drivers/${encodeURIComponent(driverId)}/qualification-file`,
    );
  },
  getComplianceInspectionReadiness(params?: { vehicleId?: string }) {
    const sp = new URLSearchParams();
    if (params?.vehicleId) sp.set('vehicleId', params.vehicleId);
    const q = sp.toString();
    return request<{
      asOf?: string;
      summary?: { ready?: number; notReady?: number; unknown?: number };
      vehicles?: Array<{
        vehicleId?: string;
        plate?: string;
        branchId?: string;
        status?: string;
        items?: Array<{ id?: string; pass?: boolean; unknown?: boolean; detail?: string }>;
      }>;
    }>(`/compliance/workspace/inspection-readiness${q ? `?${q}` : ''}`);
  },
  createComplianceFiling(body: {
    periodStart: string;
    periodEnd: string;
    notes?: string;
  }) {
    return request<Record<string, unknown>>('/compliance/filings', {
      method: 'POST',
      body: JSON.stringify(body),
    });
  },
  packageComplianceFiling(id: string) {
    return request<Record<string, unknown>>(`/compliance/filings/${id}/package`, {
      method: 'POST',
    });
  },
  submitComplianceFiling(
    id: string,
    body: { externalRef?: string; notes?: string } = {},
  ) {
    return request<Record<string, unknown>>(`/compliance/filings/${id}/submit`, {
      method: 'POST',
      body: JSON.stringify(body),
    });
  },
  archiveComplianceFiling(id: string) {
    return request<Record<string, unknown>>(`/compliance/filings/${id}/archive`, {
      method: 'POST',
    });
  },
  async downloadComplianceFiling(id: string, fileName?: string) {
    const headers = new Headers();
    const token = getToken();
    if (token) headers.set('Authorization', `Bearer ${token}`);
    const tenant = getTenantId();
    if (tenant) headers.set('X-Org-Id', tenant);
    const res = await fetch(`${apiBase()}/compliance/filings/${id}/download`, {
      headers,
    });
    if (!res.ok) {
      const text = await res.text();
      throw new ApiError(res.status, text || 'Download failed');
    }
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = fileName || 'jurisdiction-mileage-package.csv';
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  },

  listWebhooks() {
    return request<{ items: Record<string, unknown>[] }>('/webhooks');
  },
  getWebhook(id: string) {
    return request<Record<string, unknown>>(`/webhooks/${id}`);
  },
  listWebhookDeliveries(id: string) {
    return request<{ items: Record<string, unknown>[] }>(`/webhooks/${id}/deliveries`);
  },
  createWebhook(body: Json) {
    return request<Record<string, unknown>>('/webhooks', {
      method: 'POST',
      body: JSON.stringify(body),
    });
  },
  updateWebhook(id: string, body: Json) {
    return request<Record<string, unknown>>(`/webhooks/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(body),
    });
  },
  deleteWebhook(id: string) {
    return request<void>(`/webhooks/${id}`, { method: 'DELETE' });
  },

  listDeviceModels() {
    return request<{ items: Record<string, unknown>[] }>('/device-models');
  },
  createDeviceModel(body: Json) {
    return request<Record<string, unknown>>('/device-models', {
      method: 'POST',
      body: JSON.stringify(body),
    });
  },
  updateDeviceModel(id: string, body: Json) {
    return request<Record<string, unknown>>(`/device-models/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(body),
    });
  },
  deleteDeviceModel(id: string) {
    return request<void>(`/device-models/${id}`, { method: 'DELETE' });
  },

  listFirmware() {
    return request<{ items: Record<string, unknown>[] }>('/firmware');
  },
  createFirmware(body: Json) {
    return request<Record<string, unknown>>('/firmware', {
      method: 'POST',
      body: JSON.stringify(body),
    });
  },

  listOtaCampaigns() {
    return request<{ items: Record<string, unknown>[] }>('/ota/campaigns');
  },
  createCampaign(body: Json) {
    return request<Record<string, unknown>>('/ota/campaigns', {
      method: 'POST',
      body: JSON.stringify(body),
    });
  },
  getCampaign(id: string) {
    return request<Record<string, unknown>>(`/ota/campaigns/${id}`);
  },
  listCampaignDevices(id: string) {
    return request<{ items: Record<string, unknown>[] }>(
      `/ota/campaigns/${id}/devices`,
    );
  },
  startCampaign(id: string) {
    return request<Record<string, unknown>>(`/ota/campaigns/${id}/start`, {
      method: 'POST',
    });
  },
  pauseCampaign(id: string) {
    return request<Record<string, unknown>>(`/ota/campaigns/${id}/pause`, {
      method: 'POST',
    });
  },
  resumeCampaign(id: string) {
    return request<Record<string, unknown>>(`/ota/campaigns/${id}/resume`, {
      method: 'POST',
    });
  },
  cancelCampaign(id: string) {
    return request<Record<string, unknown>>(`/ota/campaigns/${id}/cancel`, {
      method: 'POST',
    });
  },
  retryFailedCampaign(id: string) {
    return request<Record<string, unknown>>(
      `/ota/campaigns/${id}/retry-failed`,
      { method: 'POST' },
    );
  },
  duplicateCampaign(id: string) {
    return request<Record<string, unknown>>(`/ota/campaigns/${id}/duplicate`, {
      method: 'POST',
    });
  },

  listUsers() {
    return request<{ items: Record<string, unknown>[] }>('/users');
  },
  createUser(body: Json) {
    return request<Record<string, unknown>>('/users', {
      method: 'POST',
      body: JSON.stringify(body),
    });
  },
  updateUser(id: string, body: Json) {
    return request<Record<string, unknown>>(`/users/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(body),
    });
  },

  listApiKeys() {
    return request<{ items: Record<string, unknown>[] }>('/api-keys');
  },
  createApiKey(body: Json) {
    return request<Record<string, unknown>>('/api-keys', {
      method: 'POST',
      body: JSON.stringify(body),
    });
  },
  rotateApiKey(id: string) {
    return request<Record<string, unknown>>(`/api-keys/${id}/rotate`, {
      method: 'POST',
    });
  },
  revokeApiKey(id: string) {
    return request<Record<string, unknown>>(`/api-keys/${id}/revoke`, {
      method: 'POST',
    });
  },

  listAudit() {
    return request<{ items: Record<string, unknown>[] }>('/audit');
  },

  listNotifications(opts: { unread?: boolean; limit?: number } = {}) {
    const q = new URLSearchParams();
    if (opts.unread) q.set('unread', 'true');
    if (opts.limit) q.set('limit', String(opts.limit));
    const qs = q.toString();
    return request<{ items: ApiNotification[] }>(
      `/notifications${qs ? `?${qs}` : ''}`,
    );
  },
  unreadNotificationCount() {
    return request<{ count: number }>('/notifications/unread-count');
  },
  markNotificationRead(id: string) {
    return request<ApiNotification>(`/notifications/${id}/read`, {
      method: 'POST',
    });
  },
  markAllNotificationsRead() {
    return request<{ updated: number }>('/notifications/read-all', {
      method: 'POST',
    });
  },

  listFeatureFlags() {
    return request<{ items: Record<string, unknown>[] }>('/feature-flags');
  },
  createFeatureFlag(body: Json) {
    return request<Record<string, unknown>>('/feature-flags', {
      method: 'POST',
      body: JSON.stringify(body),
    });
  },
  updateFeatureFlag(id: string, body: Json) {
    return request<Record<string, unknown>>(`/feature-flags/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(body),
    });
  },
  deleteFeatureFlag(id: string) {
    return request<void>(`/feature-flags/${id}`, { method: 'DELETE' });
  },

  listGdprRequests() {
    return request<{ items: Record<string, unknown>[] }>('/gdpr/requests');
  },
  createGdprRequest(body: Json) {
    return request<Record<string, unknown>>('/gdpr/requests', {
      method: 'POST',
      body: JSON.stringify(body),
    });
  },
  async downloadGdprRequest(id: string, fileName?: string) {
    const headers = new Headers();
    const token = getToken();
    if (token) headers.set('Authorization', `Bearer ${token}`);
    const tenant = getTenantId();
    if (tenant) headers.set('X-Org-Id', tenant);
    const res = await fetch(`${apiBase()}/gdpr/requests/${id}/download`, { headers });
    if (!res.ok) {
      const text = await res.text();
      throw new ApiError(res.status, text || 'Download failed');
    }
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = fileName || 'gdpr-export.json';
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  },

  listSsoConnections() {
    return request<{ items: Record<string, unknown>[] }>('/sso/connections');
  },
  createSsoConnection(body: Json) {
    return request<Record<string, unknown>>('/sso/connections', {
      method: 'POST',
      body: JSON.stringify(body),
    });
  },
  updateSsoConnection(id: string, body: Json) {
    return request<Record<string, unknown>>(`/sso/connections/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(body),
    });
  },
  deleteSsoConnection(id: string) {
    return request<void>(`/sso/connections/${id}`, { method: 'DELETE' });
  },
  testSsoConnection(id: string) {
    return request<Record<string, unknown>>(`/sso/connections/${id}/test`, {
      method: 'POST',
    });
  },
  syncSsoConnection(id: string) {
    return request<Record<string, unknown>>(`/sso/connections/${id}/sync`, {
      method: 'POST',
    });
  },
  rotateScimToken(id: string, body?: { scimBaseUrl?: string }) {
    return request<Record<string, unknown>>(`/sso/connections/${id}/scim-token`, {
      method: 'POST',
      body: JSON.stringify(body || {}),
    });
  },
  revokeAllTokens() {
    return request<void>('/auth/revoke-all', { method: 'POST' });
  },

  createExport(body: { type?: string; resource?: string; format?: string }) {
    return request<Record<string, unknown>>('/exports', {
      method: 'POST',
      body: JSON.stringify({
        resource: body.resource || body.type || 'overview',
        type: body.type || body.resource || 'overview',
        format: body.format || 'csv',
      }),
    });
  },
  getExport(id: string) {
    return request<Record<string, unknown>>(`/exports/${id}`);
  },
  async downloadExport(id: string, fileName?: string) {
    const headers = new Headers();
    const token = getToken();
    if (token) headers.set('Authorization', `Bearer ${token}`);
    const tenant = getTenantId();
    if (tenant) headers.set('X-Org-Id', tenant);
    const res = await fetch(`${apiBase()}/exports/${id}/download`, { headers });
    if (!res.ok) {
      const text = await res.text();
      throw new ApiError(res.status, text || 'Download failed');
    }
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = fileName || 'ostoul-export.csv';
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  },
  /** Queue an export, poll until ready, then download the file. */
  async exportAndDownload(resource: string, format = 'csv') {
    const job = await this.createExport({ resource, type: resource, format });
    const id = String(job.id || '');
    if (!id) throw new Error('Export job missing id');
    for (let i = 0; i < 40; i++) {
      await new Promise((r) => setTimeout(r, 400));
      const status = await this.getExport(id);
      const st = String(status.status || '');
      if (st === 'ready') {
        await this.downloadExport(
          id,
          String(status.fileName || `${resource}.${format}`),
        );
        return status;
      }
      if (st === 'failed') {
        throw new Error(String(status.error || 'Export failed'));
      }
    }
    throw new Error('Export timed out');
  },

  listDlq(opts: { status?: string; limit?: number } = {}) {
    const q = new URLSearchParams();
    if (opts.status) q.set('status', opts.status);
    if (opts.limit) q.set('limit', String(opts.limit));
    const qs = q.toString();
    return request<{ items: Record<string, unknown>[]; count?: number }>(
      `/admin/dlq${qs ? `?${qs}` : ''}`,
    );
  },
  replayDlq(id: string) {
    return request<Record<string, unknown>>(`/admin/dlq/${id}/replay`, {
      method: 'POST',
    });
  },
  discardDlq(id: string) {
    return request<Record<string, unknown>>(`/admin/dlq/${id}/discard`, {
      method: 'POST',
    });
  },
};

/** Restore session from memory access or refresh token via /auth/me. Returns null when signed out. */
export async function restoreSession(): Promise<{
  user: AuthUser;
  notificationPrefs: NotificationPrefs;
  providers: NotifyProviders;
} | null> {
  if (!getToken()) {
    if (!getRefreshToken()) return null;
    const refreshed = await refreshAccessToken();
    if (!refreshed) return null;
  }
  try {
    const me = await api.me();
    const user = me.user;
    if (!user.tenantId) {
      clearSession();
      return null;
    }
    // Keep an explicit org switch in localStorage when it still matches membership
    // (server returns the effective tenant after X-Org-Id validation).
    const token = getToken();
    if (!token) {
      clearSession();
      return null;
    }
    setSession(token, user.tenantId, user.email || getStoredEmail() || undefined);
    return {
      user,
      notificationPrefs: me.notificationPrefs ?? emptyNotificationPrefs(),
      providers: me.providers ?? emptyNotifyProviders(),
    };
  } catch {
    clearSession();
    return null;
  }
}

/** Explicit login used by the login form — never auto-called with seed credentials. */
export async function loginWithCredentials(
  email: string,
  password: string,
): Promise<AuthUser> {
  const login = await api.login(email, password);
  if (login.mfaRequired || login.mfaEnrollmentRequired) {
    if (!login.mfaToken) {
      throw new ApiError(401, 'MFA token missing', 'unauthorized');
    }
    throw new MfaChallengeRequiredError(
      login.mfaToken,
      Boolean(login.mfaEnrollmentRequired),
      login.user?.email || email,
    );
  }
  if (!login.accessToken || !login.user?.tenantId) {
    throw new ApiError(403, 'No organization membership', 'forbidden');
  }
  setSession(
    login.accessToken,
    login.user.tenantId,
    login.user.email,
    login.refreshToken,
  );
  return login.user;
}

/** Complete MFA challenge after password login. */
export async function completeMfaChallenge(
  mfaToken: string,
  code: string,
): Promise<AuthUser> {
  const login = await api.mfaTotpVerify({ mfaToken, code });
  if (!login.accessToken || !login.user?.tenantId) {
    throw new ApiError(403, 'No organization membership', 'forbidden');
  }
  setSession(
    login.accessToken,
    login.user.tenantId,
    login.user.email,
    login.refreshToken,
  );
  return login.user;
}

/** Enroll MFA during tenant-required login, then receive session from confirm. */
export async function completeMfaEnrollment(
  mfaToken: string,
  code: string,
): Promise<{ user: AuthUser; backupCodes: string[] }> {
  const res = await api.mfaTotpConfirm(code, mfaToken);
  if (!res.accessToken || !res.user?.tenantId) {
    throw new ApiError(403, 'No organization membership', 'forbidden');
  }
  setSession(
    res.accessToken,
    res.user.tenantId,
    res.user.email,
    res.refreshToken,
  );
  return { user: res.user, backupCodes: res.backupCodes ?? [] };
}

/** Self-serve signup — creates tenant + Admin; may require email verification first. */
export async function signupWithCredentials(input: {
  orgName: string;
  email: string;
  name: string;
  password: string;
  acceptTerms: boolean;
}): Promise<AuthUser> {
  const res = await api.signup(input);
  if (res.requiresEmailVerification) {
    const email = res.email || input.email;
    throw new EmailVerificationRequiredError(email);
  }
  if (!res.accessToken || !res.user?.tenantId) {
    throw new ApiError(403, 'No organization membership', 'forbidden');
  }
  setSession(
    res.accessToken,
    res.user.tenantId,
    res.user.email,
    res.refreshToken,
  );
  return res.user;
}

/** Complete SSO authorization-code callback and persist session. */
export async function loginWithSsoCallback(
  code: string,
  state: string,
): Promise<AuthUser> {
  const login = await api.ssoCallback({ code, state });
  if (!login.accessToken || !login.user.tenantId) {
    throw new ApiError(403, 'No organization membership', 'forbidden');
  }
  setSession(
    login.accessToken,
    login.user.tenantId,
    login.user.email,
    login.refreshToken,
  );
  return login.user;
}
