import type { AppView } from '../../data/types';
import { api } from './client';
import { getCreateFormSpec } from '../forms/specs';
import { numOr } from '../forms/helpers';
import {
  dateInputToRFC3339,
  datetimeLocalToRFC3339,
} from '../forms/dates';
import type { FormSpec, FormValues } from '../forms/types';
import { formFile, formString } from '../forms/types';
import { parseMapStopsValue } from '../../components/overlays/MapStopsField';
import { getStoredCurrency, majorToCents } from '../currency';

export type CreateFlowView =
  | AppView
  | 'alert-rule'
  | 'compliance'
  | 'sso'
  | 'fuel-log';

export type OpenFormFn = (spec: FormSpec) => Promise<FormValues | null>;

export function createSpecForView(view: CreateFlowView): FormSpec {
  const spec = getCreateFormSpec(view);
  if (!spec) {
    throw new Error(`No create form for view: ${view}`);
  }
  return spec;
}

type CreatedWithId = { id?: string } | null | undefined;

async function maybeUploadPhoto(
  entityType: 'vehicle' | 'driver' | 'asset',
  created: CreatedWithId,
  values: FormValues,
): Promise<{ photoWarning?: string }> {
  const photo = formFile(values, 'photo');
  const id = created && typeof created === 'object' ? created.id : undefined;
  if (!photo || !id) return {};
  try {
    await api.uploadEntityPhoto(entityType, id, photo);
    return {};
  } catch (err) {
    return {
      photoWarning:
        err instanceof Error ? err.message : 'Photo upload failed.',
    };
  }
}

/** Submit create API from collected form values. */
export async function submitCreateFlow(
  view: CreateFlowView,
  body: FormValues,
): Promise<unknown> {
  const s = (key: string) => formString(body, key);

  switch (view) {
    case 'vehicles': {
      const payload: {
        plate: string;
        model: string;
        fleetId?: string;
        vin?: string;
        classId?: string;
        groupId?: string;
        deviceId?: string;
        branchId?: string;
        fuelType?: string;
        year?: number;
        color?: string;
        notes?: string;
      } = {
        plate: s('plate'),
        model: s('model'),
      };
      if (s('fleetId').trim()) payload.fleetId = s('fleetId').trim();
      if (s('vin').trim()) payload.vin = s('vin').trim();
      if (s('classId').trim()) payload.classId = s('classId').trim();
      if (s('groupId').trim()) payload.groupId = s('groupId').trim();
      if (s('deviceId').trim()) payload.deviceId = s('deviceId').trim();
      if (s('branchId').trim()) payload.branchId = s('branchId').trim();
      if (s('fuelType').trim()) payload.fuelType = s('fuelType').trim();
      if (s('year').trim()) payload.year = numOr(s('year'), 0) || undefined;
      if (s('color').trim()) payload.color = s('color').trim();
      if (s('notes').trim()) payload.notes = s('notes').trim();
      const created = await api.createVehicle(payload);
      const { photoWarning } = await maybeUploadPhoto('vehicle', created, body);
      return photoWarning ? { ...created, photoWarning } : created;
    }
    case 'devices':
      return api.createDevice({
        imei: s('imei'),
        serial: s('serial'),
        model: s('model'),
      });
    case 'drivers': {
      const created = await api.createDriver({
        name: s('name'),
        phone: s('phone'),
        email: s('email') || undefined,
        employeeId: s('employeeId') || undefined,
        employmentStatus: s('employmentStatus') || 'active',
        license: s('license') || 'valid',
        licenseClass: s('licenseClass') || undefined,
        licenseNumber: s('licenseNumber') || undefined,
        licenseExpiry: s('licenseExpiry') || undefined,
        hireDate: s('hireDate') || undefined,
        notes: s('notes') || undefined,
      });
      const { photoWarning } = await maybeUploadPhoto(
        'driver',
        created as CreatedWithId,
        body,
      );
      return photoWarning ? { ...(created as object), photoWarning } : created;
    }
    case 'users':
      return api.createUser({
        name: s('name'),
        email: s('email'),
        role: s('customRoleId').trim() || s('role') || 'Dispatcher',
      });
    case 'apikeys':
      return api.createApiKey({
        name: s('name'),
        scopes: s('scopes') || 'read,write',
      });
    case 'maintenance':
      return api.createWorkOrder({
        vehicle: s('vehicle'),
        type: s('type'),
        priority: s('priority') || 'Medium',
        due: s('due'),
        assignee: s('assignee'),
        blocksDispatch: s('blocksDispatch') === 'true',
      });
    case 'branches':
      return api.createBranch({
        name: s('name'),
        code: s('code') || undefined,
        address: s('address') || undefined,
        city: s('city') || undefined,
        contact: s('contact') || undefined,
        notes: s('notes') || undefined,
        ...(s('lat').trim() && s('lng').trim()
          ? { lat: Number(s('lat')), lng: Number(s('lng')) }
          : {}),
      });
    case 'roles':
      return api.createRole({
        name: s('name'),
        description: s('description') || undefined,
        permissions: s('permissions')
          .split(/[,\n]+/)
          .map((p) => p.trim())
          .filter(Boolean),
      });
    case 'maintenanceVendors':
      return api.createMaintenanceVendor({
        name: s('name'),
        contact: s('contact') || undefined,
        phone: s('phone') || undefined,
        email: s('email') || undefined,
        address: s('address') || undefined,
        notes: s('notes') || undefined,
      });
    case 'maintenanceTemplates':
      return api.createMaintenanceTemplate({
        name: s('name'),
        serviceType: s('serviceType') || 'Service',
        priority: s('priority') || 'Medium',
        intervalDays: s('intervalDays') ? Number(s('intervalDays')) : 0,
        intervalKm: s('intervalKm') ? Number(s('intervalKm')) : 0,
        intervalHours: s('intervalHours') ? Number(s('intervalHours')) : 0,
        defaultVendorId: s('defaultVendorId') || undefined,
        notes: s('notes') || undefined,
        active: s('active') !== 'false',
      });
    case 'complianceDocTypes':
      return api.createComplianceDocType({
        name: s('name'),
        entityType: s('entityType') || 'vehicle',
        required: s('required') === 'true',
        notes: s('notes') || undefined,
      });
    case 'maintenanceReminders':
      return api.patchMaintenanceReminderSettings({
        daysBefore: s('daysBefore') ? Number(s('daysBefore')) : undefined,
        recipients: s('recipients')
          .split(/[,\n]+/)
          .map((p) => p.trim())
          .filter(Boolean),
        active: s('active') !== 'false',
      });
    case 'driverReminders':
      return api.patchDriverReminderSettings({
        daysBefore: s('daysBefore') ? Number(s('daysBefore')) : undefined,
        recipients: s('recipients')
          .split(/[,\n]+/)
          .map((p) => p.trim())
          .filter(Boolean),
        active: s('active') !== 'false',
      });
    case 'retention':
      return api.patchRetentionSettings({
        retentionDays: s('retentionDays') ? Number(s('retentionDays')) : undefined,
        legalHold: s('legalHold') === 'true',
      });
    case 'schoolSettings':
      return api.patchSchoolSettings({
        positionSource: s('positionSource') || 'hybrid',
        precisionM: s('precisionM') ? Number(s('precisionM')) : undefined,
        shareMedicalWithDriver: s('shareMedicalWithDriver') === 'true',
        autoBoard: s('autoBoard') === 'true',
        corridorRadiusM: s('corridorRadiusM')
          ? Number(s('corridorRadiusM'))
          : undefined,
        arrivalImminentM: s('arrivalImminentM')
          ? Number(s('arrivalImminentM'))
          : undefined,
        notifyParentOnDeviation: s('notifyParentOnDeviation') === 'true',
      });
    case 'schoolCalendar':
      return api.createSchoolCalendarException({
        date: s('date'),
        kind: s('kind') || 'no_service',
        routeId: s('routeId') || undefined,
        altRouteId: s('altRouteId') || undefined,
        name: s('name') || undefined,
        notes: s('notes') || undefined,
      });
    case 'rentalAvailability':
      return api.createRentalBlock({
        vehicleId: s('vehicleId'),
        kind: s('kind') || 'blocked',
        startAt: datetimeLocalToRFC3339(s('startAt')),
        endAt: datetimeLocalToRFC3339(s('endAt')),
        notes: s('notes') || undefined,
      });
    case 'driverTraining':
      return api.createDriverTraining(s('driverId'), {
        courseName: s('courseName'),
        provider: s('provider') || undefined,
        completedAt: s('completedAt') || undefined,
        expiresAt: s('expiresAt') || undefined,
        notes: s('notes') || undefined,
      });
    case 'driverIncidents':
      return api.createDriverIncident(s('driverId'), {
        occurredAt: s('occurredAt') || undefined,
        severity: s('severity') || 'medium',
        category: s('category'),
        description: s('description') || undefined,
        status: s('status') || 'open',
      });
    case 'jobTemplates': {
      const map = parseMapStopsValue(s('stopsMap'));
      const stops = [
        {
          seq: 1,
          kind: 'pickup',
          address: s('stop1Address'),
          lat: map.pickup?.lat ?? 0,
          lng: map.pickup?.lng ?? 0,
        },
        {
          seq: 2,
          kind: 'delivery',
          address: s('stop2Address'),
          lat: map.delivery?.lat ?? 0,
          lng: map.delivery?.lng ?? 0,
        },
      ];
      return api.createJobTemplate({
        name: s('name'),
        customerName: s('customerName') || undefined,
        priority: s('priority') || 'Medium',
        notes: s('notes') || undefined,
        branchId: s('branchId') || undefined,
        requiredPayloadKg: s('requiredPayloadKg')
          ? Number(s('requiredPayloadKg'))
          : undefined,
        requiredLicenseClass: s('requiredLicenseClass') || undefined,
        stops,
        active: s('active') !== 'false',
      });
    }
    case 'jobSchedules':
      return api.createJobSchedule({
        templateId: s('templateId'),
        name: s('name') || undefined,
        intervalDays: s('intervalDays') ? Number(s('intervalDays')) : 7,
        nextRunAt: s('nextRunAt')
          ? datetimeLocalToRFC3339(s('nextRunAt'))
          : undefined,
        active: s('active') !== 'false',
      });
    case 'jobFailureReasons':
      return api.createJobFailureReason({
        code: s('code'),
        label: s('label'),
        active: s('active') !== 'false',
      });
    case 'jobImport': {
      const file = formFile(body, 'file');
      if (!file) throw new Error('CSV file is required.');
      return api.importJobsCSV(file);
    }
    case 'jobs': {
      const map = parseMapStopsValue(s('stopsMap'));
      const stops = [
        {
          kind: 'pickup',
          address: s('stop1Address'),
          lat: map.pickup?.lat ?? 0,
          lng: map.pickup?.lng ?? 0,
        },
        {
          kind: 'delivery',
          address: s('stop2Address'),
          lat: map.delivery?.lat ?? 0,
          lng: map.delivery?.lng ?? 0,
        },
      ];
      return api.createJob({
        reference: s('reference') || undefined,
        customerName: s('customerName'),
        priority: s('priority') || 'Medium',
        notes: s('notes') || undefined,
        stops,
      });
    }
    case 'fuel-log':
      return api.createFuelLog({
        vehicleId: s('vehicleId'),
        jobId: s('jobId') || undefined,
        liters: Number(s('liters') || 0),
        costMad: Number(s('costMad') || 0),
        odometer: Number(s('odometer') || 0),
        notes: s('notes') || undefined,
      });
    case 'ota':
      return api.createCampaign({
        name: s('name'),
        model: s('model'),
        firmware: s('firmware'),
      });
    case 'assets': {
      const created = await api.createAsset({
        name: s('name'),
        type: s('type') || 'trailer',
        site: s('site'),
        plate: s('plate') || undefined,
        assignedVehicle: s('assignedVehicle') || undefined,
        serial: s('serial') || undefined,
        notes: s('notes') || undefined,
        status: 'active',
      });
      const { photoWarning } = await maybeUploadPhoto(
        'asset',
        created as CreatedWithId,
        body,
      );
      return photoWarning ? { ...(created as object), photoWarning } : created;
    }
    case 'hardwareStock': {
      const kind = s('kind') || 'item';
      if (kind === 'sim') {
        if (!s('iccid').trim()) throw new Error('ICCID is required.');
        return api.createHardwareStockSim({
          siteId: s('siteId'),
          iccid: s('iccid'),
          msisdn: s('msisdn') || undefined,
          carrier: s('carrier') || undefined,
          deviceId: s('deviceId') || undefined,
          notes: s('notes') || undefined,
        });
      }
      if (!s('deviceId').trim()) {
        if (!s('imei').trim()) throw new Error('IMEI is required.');
        if (!s('serial').trim()) throw new Error('Serial is required.');
        if (!s('model').trim() && !s('sku').trim()) {
          throw new Error('Model is required.');
        }
      }
      return api.createHardwareStockItem({
        siteId: s('siteId'),
        model: s('model') || undefined,
        sku: s('sku') || undefined,
        serial: s('serial') || undefined,
        imei: s('imei') || undefined,
        deviceId: s('deviceId') || undefined,
        notes: s('notes') || undefined,
      });
    }
    case 'warranties':
      return api.createWarranty({
        deviceId: s('deviceId'),
        startsAt: dateInputToRFC3339(s('startsAt'), 'start'),
        endsAt: dateInputToRFC3339(s('endsAt'), 'end'),
        provider: s('provider') || undefined,
        terms: s('terms') || undefined,
      });
    case 'rma':
      return api.createRma({
        deviceId: s('deviceId'),
        warrantyId: s('warrantyId') || undefined,
        reason: s('reason'),
        costCents: s('costAmount') ? majorToCents(s('costAmount')) : undefined,
        currency: s('currency') || getStoredCurrency(),
        notes: s('notes') || undefined,
      });
    case 'tickets':
      return api.createSupportTicket({
        subject: s('subject'),
        description: s('description'),
        severity: s('severity') || 'medium',
        vehicleId: s('vehicleId') || undefined,
        deviceId: s('deviceId') || undefined,
        assigneeUserId: s('assigneeUserId') || undefined,
        slaDueAt: s('slaDueAt')
          ? datetimeLocalToRFC3339(s('slaDueAt'))
          : undefined,
      });
    case 'rentalCustomers':
      return api.createRentalCustomer({
        name: s('name'),
        email: s('email') || undefined,
        phone: s('phone') || undefined,
        nationalId: s('nationalId') || undefined,
        licenseNo: s('licenseNo') || undefined,
        docsNotes: s('docsNotes') || undefined,
        blacklisted: s('blacklisted') === 'true',
        notes: s('notes') || undefined,
      });
    case 'rentalRatePlans':
      return api.createRentalRatePlan({
        name: s('name'),
        currency: s('currency') || getStoredCurrency(),
        dailyCents: majorToCents(s('dailyAmount')),
        hourlyCents: majorToCents(s('hourlyAmount')),
        perKmCents: majorToCents(s('perKmAmount')),
        overtimeCents: majorToCents(s('overtimeAmount')),
        excessKmCents: majorToCents(s('excessKmAmount')),
        includedKmPerDay: Number(s('includedKmPerDay') || 0),
        notes: s('notes') || undefined,
      });
    case 'rentalAgreements':
      return api.createRentalAgreement({
        customerId: s('customerId'),
        vehicleId: s('vehicleId') || undefined,
        ratePlanId: s('ratePlanId') || undefined,
        branchId: s('branchId') || undefined,
        startAt: s('startAt') ? datetimeLocalToRFC3339(s('startAt')) : undefined,
        endAt: s('endAt') ? datetimeLocalToRFC3339(s('endAt')) : undefined,
        depositCents: majorToCents(s('depositAmount')),
        currency: s('currency') || getStoredCurrency(),
        mileageLimitKm: s('mileageLimitKm')
          ? Number(s('mileageLimitKm'))
          : undefined,
        overdueGraceMinutes: s('overdueGraceMinutes')
          ? Number(s('overdueGraceMinutes'))
          : undefined,
        geofenceIds: s('geofenceIds')
          ? s('geofenceIds')
              .split(/[,\s]+/)
              .map((x) => x.trim())
              .filter(Boolean)
          : undefined,
        notes: s('notes') || undefined,
      });
    case 'schoolStudents':
      return api.createSchoolStudent({
        firstName: s('firstName'),
        lastName: s('lastName'),
        externalRef: s('externalRef') || undefined,
        grade: s('grade') || undefined,
        className: s('className') || undefined,
        status: s('status') || 'active',
        medicalNotes: s('medicalNotes') || undefined,
        notes: s('notes') || undefined,
      });
    case 'schoolGuardians':
      return api.createSchoolGuardian({
        name: s('name'),
        email: s('email') || undefined,
        phone: s('phone') || undefined,
        notifyEmail: s('notifyEmail') !== 'false',
        notifySms: s('notifySms') === 'true',
        notifyPush: s('notifyPush') !== 'false',
        notes: s('notes') || undefined,
      });
    case 'schoolRoutes':
      return api.createSchoolRoute({
        name: s('name'),
        code: s('code') || undefined,
        direction: s('direction') || 'outbound',
        active: s('active') !== 'false',
        notes: s('notes') || undefined,
      });
    case 'schoolAssignments':
      return api.createSchoolAssignment({
        routeId: s('routeId'),
        vehicleId: s('vehicleId') || undefined,
        driverId: s('driverId') || undefined,
        status: s('status') || 'active',
        effectiveFrom: s('effectiveFrom') || undefined,
        effectiveTo: s('effectiveTo') || undefined,
        notes: s('notes') || undefined,
      });
    case 'immobilizeRequests':
      return api.createImmobilizeRequest({
        vehicleId: s('vehicleId'),
        reason: s('reason'),
        agreementId: s('agreementId') || undefined,
      });
    case 'classes':
      return api.createVehicleClass({
        name: s('name'),
        capacity: s('capacity'),
        fuelType: s('fuelType'),
        markerColor: s('markerColor'),
      });
    case 'groups':
      return api.createVehicleGroup({
        name: s('name'),
        manager: s('manager'),
        region: s('region'),
      });
    case 'copairs':
      return api.createCoPair({
        primaryDriver: s('primaryDriver'),
        coDriver: s('coDriver'),
        vehicle: s('vehicle'),
        effectiveFrom: s('effectiveFrom'),
        status: 'active',
      });
    case 'webhooks':
      return api.createWebhook({
        name: s('name'),
        endpoint: s('endpoint'),
        events: s('events'),
        active: true,
      });
    case 'models': {
      const depth =
        s('capCan') === 'true' ||
        s('capFuelProbe') === 'true' ||
        s('capCamera') === 'true' ||
        s('capTemp') === 'true' ||
        s('capIo') === 'true' ||
        s('capBackupBattery') === 'true' ||
        s('capImmobilize') === 'true' ||
        !!s('certifications').trim() ||
        !!s('protocolNotes').trim() ||
        (s('compatibilityRules').trim() !== '' &&
          s('compatibilityRules').trim() !== '{}');
      const payload: Record<string, unknown> = {
        name: s('name'),
        manufacturer: s('manufacturer'),
        protocol: s('protocol'),
      };
      if (s('decoder').trim()) payload.decoder = s('decoder').trim();
      if (s('firmwareCompat').trim()) payload.firmwareCompat = s('firmwareCompat').trim();
      if (depth) {
        payload.catalogDepth = true;
        payload.capCan = s('capCan') === 'true';
        payload.capFuelProbe = s('capFuelProbe') === 'true';
        payload.capCamera = s('capCamera') === 'true';
        payload.capTemp = s('capTemp') === 'true';
        payload.capIo = s('capIo') === 'true';
        payload.capBackupBattery = s('capBackupBattery') === 'true';
        payload.capImmobilize = s('capImmobilize') === 'true';
        payload.certifications = s('certifications');
        payload.protocolNotes = s('protocolNotes');
        payload.compatibilityRules = s('compatibilityRules').trim() || '{}';
      }
      return api.createDeviceModel(payload);
    }
    case 'firmware':
      return api.createFirmware({
        version: s('version'),
        model: s('model'),
        notes: s('notes'),
        rollout: 'draft',
      });
    case 'flags':
      return api.createFeatureFlag({
        name: s('name'),
        env: s('env'),
        owner: s('owner'),
        enabled: false,
        rolloutPct: 0,
      });
    case 'gdpr':
      return api.createGdprRequest({
        type: s('type') || 'export',
        subject: s('subject'),
        due: s('due'),
        status: 'queued',
      });
    case 'sites':
      return api.createSite({
        name: s('name'),
        type: s('type') || 'depot',
        address: s('address'),
        city: s('city'),
        contact: s('contact'),
        ...(s('branchId').trim() ? { branchId: s('branchId').trim() } : {}),
        ...(s('x') ? { x: numOr(s('x'), 50) } : {}),
        ...(s('y') ? { y: numOr(s('y'), 50) } : {}),
      });
    case 'geofences':
      throw new Error(
        'Use New geofence on the map to draw a zone, then Save & name.',
      );
    case 'sso':
      return api.createSsoConnection({
        name: s('name'),
        protocol: s('protocol') || 'OIDC',
        domain: s('domain'),
        status: 'active',
        ...(s('metadataUrl') ? { metadataUrl: s('metadataUrl') } : {}),
        ...(s('clientId') ? { clientId: s('clientId') } : {}),
        ...(s('clientSecret') ? { clientSecret: s('clientSecret') } : {}),
        ...(s('redirectUri') ? { redirectUri: s('redirectUri') } : {}),
        ...(s('scimBaseUrl') ? { scimBaseUrl: s('scimBaseUrl') } : {}),
        ...(s('defaultRole') ? { defaultRole: s('defaultRole') } : {}),
      });
    case 'compliance': {
      const file = formFile(body, 'file');
      if (!file) throw new Error('Document file is required.');
      return api.uploadComplianceDocument({
        entityType: s('entityType') || 'vehicle',
        entity: s('entity'),
        doc: s('doc'),
        expiry: s('expiry'),
        file,
      });
    }
    case 'alert-rule':
    case 'alerts':
      return api.createAlertRule({
        name: s('name'),
        ruleType: s('ruleType') || 'overspeed',
        threshold: numOr(s('threshold'), 120),
        active: s('active') === 'true',
      });
    default:
      throw new Error(`No create flow for view: ${view}`);
  }
}

/**
 * Open the create form modal, then call the matching create API.
 * Returns the created entity, or null if the user cancelled.
 */
export async function runCreateFlow(
  view: CreateFlowView,
  apiConnected: boolean,
  openForm: OpenFormFn,
): Promise<unknown> {
  if (!apiConnected) {
    throw new Error('Not connected to the API.');
  }
  const values = await openForm(createSpecForView(view));
  if (!values) return null;
  return submitCreateFlow(view, values);
}
