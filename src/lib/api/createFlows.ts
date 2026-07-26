import type { AppView } from '../../data/types';
import { api } from './client';
import { getCreateFormSpec } from '../forms/specs';
import { numOr } from '../forms/helpers';
import type { FormSpec, FormValues } from '../forms/types';

export type CreateFlowView =
  | AppView
  | 'alert-rule'
  | 'geofences'
  | 'compliance'
  | 'sso';

export type OpenFormFn = (spec: FormSpec) => Promise<FormValues | null>;

export function createSpecForView(view: CreateFlowView): FormSpec {
  const spec = getCreateFormSpec(view);
  if (!spec) {
    throw new Error(`No create form for view: ${view}`);
  }
  return spec;
}

/** Submit create API from collected form values. */
export async function submitCreateFlow(
  view: CreateFlowView,
  body: FormValues,
): Promise<unknown> {
  switch (view) {
    case 'vehicles': {
      const payload: { plate: string; model: string; fleetId?: string } = {
        plate: body.plate,
        model: body.model,
      };
      if (body.fleetId?.trim()) payload.fleetId = body.fleetId.trim();
      return api.createVehicle(payload);
    }
    case 'devices':
      return api.createDevice({
        imei: body.imei,
        serial: body.serial,
        model: body.model,
      });
    case 'drivers':
      return api.createDriver({
        name: body.name,
        phone: body.phone,
        license: body.license || 'valid',
      });
    case 'users':
      return api.createUser({
        name: body.name,
        email: body.email,
        role: body.role || 'Dispatcher',
      });
    case 'apikeys':
      return api.createApiKey({
        name: body.name,
        scopes: body.scopes || 'read,write',
      });
    case 'maintenance':
      return api.createWorkOrder({
        vehicle: body.vehicle,
        type: body.type,
        priority: body.priority || 'Medium',
        due: body.due,
        assignee: body.assignee,
      });
    case 'ota':
      return api.createCampaign({
        name: body.name,
        model: body.model,
        firmware: body.firmware,
      });
    case 'assets':
      return api.createAsset({
        name: body.name,
        type: body.type || 'trailer',
        site: body.site,
        status: 'active',
      });
    case 'classes':
      return api.createVehicleClass({
        name: body.name,
        capacity: body.capacity,
        fuelType: body.fuelType,
        markerColor: body.markerColor,
      });
    case 'groups':
      return api.createVehicleGroup({
        name: body.name,
        manager: body.manager,
        region: body.region,
      });
    case 'copairs':
      return api.createCoPair({
        primaryDriver: body.primaryDriver,
        coDriver: body.coDriver,
        vehicle: body.vehicle,
        effectiveFrom: body.effectiveFrom,
        status: 'active',
      });
    case 'webhooks':
      return api.createWebhook({
        name: body.name,
        endpoint: body.endpoint,
        events: body.events,
        active: true,
      });
    case 'models':
      return api.createDeviceModel({
        name: body.name,
        manufacturer: body.manufacturer,
        protocol: body.protocol,
      });
    case 'firmware':
      return api.createFirmware({
        version: body.version,
        model: body.model,
        notes: body.notes,
        rollout: 'draft',
      });
    case 'flags':
      return api.createFeatureFlag({
        name: body.name,
        env: body.env,
        owner: body.owner,
        enabled: false,
        rolloutPct: 0,
      });
    case 'gdpr':
      return api.createGdprRequest({
        type: body.type || 'export',
        subject: body.subject,
        due: body.due,
        status: 'queued',
      });
    case 'sites':
      return api.createSite({
        name: body.name,
        type: body.type || 'depot',
        address: body.address,
        city: body.city,
        contact: body.contact,
      });
    case 'geofences': {
      const shape = (body.shape === 'polygon' ? 'polygon' : 'circle') as
        | 'circle'
        | 'polygon';
      return api.createGeofence({
        name: body.name,
        shape,
        centerLat: numOr(body.centerLat, 33.5731),
        centerLng: numOr(body.centerLng, -7.5898),
        radiusM: numOr(body.radiusM, 500),
      });
    }
    case 'sso':
      return api.createSsoConnection({
        name: body.name,
        protocol: body.protocol || 'OIDC',
        domain: body.domain,
        status: 'draft',
      });
    case 'compliance':
      return api.createDocument({
        entity: body.entity,
        entityType: body.entityType || 'vehicle',
        doc: body.doc,
        expiry: body.expiry,
        status: 'valid',
      });
    case 'alert-rule':
    case 'alerts':
      return api.createAlertRule({
        name: body.name,
        ruleType: body.ruleType || 'overspeed',
        threshold: numOr(body.threshold, 120),
        active: true,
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
