import type { OstoulContextValue } from './OstoulProvider';
import { api, apiBase } from '../lib/api/client';
import { editFormSpecs } from '../lib/forms/specs';
import { dateInputToRFC3339, datetimeLocalToRFC3339 } from '../lib/forms/dates';
import { formFile, formString } from '../lib/forms/types';
import { getStoredCurrency, majorToCents } from '../lib/currency';
import { formatCents } from '../i18n/format';
import type {
  Asset,
  Branch,
  CoPair,
  ComplianceDocType,
  CustomRole,
  DeviceModel,
  DeviceWarranty,
  FeatureFlag,
  InventoryItem,
  RentalAgreement,
  RentalCustomer,
  RentalRatePlan,
  ImmobilizeRequest,
  RentalStolenCase,
  SchoolStudent,
  SchoolGuardian,
  SchoolRoute,
  SchoolAssignment,
  SchoolRun,
  SchoolCalendarException,
  SchoolTenantSettings,
  MaintenanceReminderSettings,
  DriverReminderSettings,
  RetentionSettings,
  DriverTraining,
  DriverIncident,
  MaintenanceTemplate,
  MaintenanceVendor,
  JobTemplate,
  JobSchedule,
  JobFailureReason,
  RentalVehicleBlock,
  RmaCase,
  SupportTicket,
  VehicleClass,
  VehicleGroup,
  Webhook,
} from '../data/domains';
import type { ApiKey, User, WorkOrder } from '../data/types';

async function requireConnected(app: OstoulContextValue): Promise<boolean> {
  if (app.apiConnected) return true;
  app.pushToast({
    tone: 'danger',
    title: 'API unavailable',
    msg: 'Connect to the API to continue.',
  });
  return false;
}

function isFieldEdit(preferredAction?: string): boolean {
  return !preferredAction || preferredAction === 'edit' || preferredAction === 'save';
}

export async function manageApiKey(
  app: OstoulContextValue,
  k: ApiKey,
  preferredAction?: string,
) {
  if (!(await requireConnected(app))) return;
  const action = preferredAction || 'rotate';
  try {
    if (action === 'revoke') {
      const ok = await app.confirm({
        title: 'Revoke API key',
        message: `Revoke API key “${k.name}”? This cannot be undone.`,
        confirmLabel: 'Revoke',
        danger: true,
      });
      if (!ok) return;
      await api.revokeApiKey(k.id);
      await app.refreshCatalog(['apiKeys']);
      app.pushToast({
        tone: 'success',
        title: 'API key revoked',
        msg: k.name,
      });
      return;
    }
    const res = await api.rotateApiKey(k.id);
    await app.refreshCatalog(['apiKeys']);
    const secret = String(res.secret || res.key || res.token || res.rawKey || '');
    app.pushToast({
      tone: 'success',
      title: 'API key rotated',
      msg: secret
        ? `New secret (copy now): ${secret}`
        : 'New secret issued — copy it from the API response if shown once.',
    });
  } catch (e) {
    app.pushToast({
      tone: 'danger',
      title: 'API key action failed',
      msg: e instanceof Error ? e.message : 'Request failed',
    });
  }
}

export async function manageAsset(
  app: OstoulContextValue,
  a: Asset,
  preferredAction?: string,
) {
  if (!(await requireConnected(app))) return;
  if (preferredAction === 'delete') {
    try {
      const ok = await app.confirm({
        title: 'Delete asset',
        message: `Delete asset “${a.name}”?`,
        confirmLabel: 'Delete',
        danger: true,
      });
      if (!ok) return;
      await api.deleteAsset(a.id);
      await app.refreshCatalog(['assets']);
      app.pushToast({ tone: 'success', title: 'Asset deleted', msg: a.name });
    } catch (e) {
      app.pushToast({
        tone: 'danger',
        title: 'Asset action failed',
        msg: e instanceof Error ? e.message : 'Request failed',
      });
    }
    return;
  }
  const values = await app.openForm(
    editFormSpecs.editAsset({
      name: a.name,
      type: a.type,
      site: a.site,
      status: a.status,
      plate: a.plate,
      assignedVehicle: a.assignedVehicle,
      serial: a.serial,
      notes: a.notes,
    }),
  );
  if (!values) return;
  try {
    await api.updateAsset(a.id, {
      name: formString(values, 'name'),
      type: formString(values, 'type'),
      site: formString(values, 'site'),
      status: formString(values, 'status'),
      plate: formString(values, 'plate') || undefined,
      assignedVehicle: formString(values, 'assignedVehicle') || undefined,
      serial: formString(values, 'serial') || undefined,
      notes: formString(values, 'notes') || undefined,
    });
    const photo = formFile(values, 'photo');
    if (photo) {
      try {
        await api.uploadEntityPhoto('asset', a.id, photo);
      } catch (pe) {
        await app.refreshCatalog(['assets']);
        app.pushToast({
          tone: 'warning',
          title: 'Asset updated',
          msg:
            pe instanceof Error
              ? `Saved, but photo failed: ${pe.message}`
              : 'Saved, but photo upload failed.',
        });
        return;
      }
    }
    await app.refreshCatalog(['assets']);
    app.pushToast({
      tone: 'success',
      title: 'Asset updated',
      msg: formString(values, 'name') || a.name,
    });
  } catch (e) {
    app.pushToast({
      tone: 'danger',
      title: 'Asset action failed',
      msg: e instanceof Error ? e.message : 'Request failed',
    });
  }
}

export async function manageClass(
  app: OstoulContextValue,
  c: VehicleClass,
  preferredAction?: string,
) {
  if (!(await requireConnected(app))) return;
  if (preferredAction === 'delete') {
    try {
      const ok = await app.confirm({
        title: 'Delete class',
        message: `Delete class “${c.name}”?`,
        confirmLabel: 'Delete',
        danger: true,
      });
      if (!ok) return;
      await api.deleteVehicleClass(c.id);
      await app.refreshCatalog(['classes']);
      app.pushToast({ tone: 'success', title: 'Class deleted', msg: c.name });
    } catch (e) {
      app.pushToast({
        tone: 'danger',
        title: 'Class action failed',
        msg: e instanceof Error ? e.message : 'Request failed',
      });
    }
    return;
  }
  const values = await app.openForm(
    editFormSpecs.editClass({
      name: c.name,
      capacity: c.capacity,
      fuelType: c.fuelType,
      markerColor: c.markerColor,
    }),
  );
  if (!values) return;
  try {
    await api.updateVehicleClass(c.id, {
      name: formString(values, 'name'),
      capacity: formString(values, 'capacity'),
      fuelType: formString(values, 'fuelType'),
      markerColor: formString(values, 'markerColor'),
    });
    await app.refreshCatalog(['classes']);
    app.pushToast({
      tone: 'success',
      title: 'Class updated',
      msg: formString(values, 'name') || c.name,
    });
  } catch (e) {
    app.pushToast({
      tone: 'danger',
      title: 'Class action failed',
      msg: e instanceof Error ? e.message : 'Request failed',
    });
  }
}

export async function manageGroup(
  app: OstoulContextValue,
  g: VehicleGroup,
  preferredAction?: string,
) {
  if (!(await requireConnected(app))) return;
  if (preferredAction === 'delete') {
    try {
      const ok = await app.confirm({
        title: 'Delete group',
        message: `Delete group “${g.name}”?`,
        confirmLabel: 'Delete',
        danger: true,
      });
      if (!ok) return;
      await api.deleteVehicleGroup(g.id);
      await app.refreshCatalog(['groups']);
      app.pushToast({ tone: 'success', title: 'Group deleted', msg: g.name });
    } catch (e) {
      app.pushToast({
        tone: 'danger',
        title: 'Group action failed',
        msg: e instanceof Error ? e.message : 'Request failed',
      });
    }
    return;
  }
  const values = await app.openForm(
    editFormSpecs.editGroup({
      name: g.name,
      manager: g.manager,
      region: g.region,
    }),
  );
  if (!values) return;
  try {
    await api.updateVehicleGroup(g.id, {
      name: formString(values, 'name'),
      manager: formString(values, 'manager'),
      region: formString(values, 'region'),
    });
    await app.refreshCatalog(['groups']);
    app.pushToast({
      tone: 'success',
      title: 'Group updated',
      msg: formString(values, 'name') || g.name,
    });
  } catch (e) {
    app.pushToast({
      tone: 'danger',
      title: 'Group action failed',
      msg: e instanceof Error ? e.message : 'Request failed',
    });
  }
}

export async function manageCoPair(app: OstoulContextValue, p: CoPair) {
  if (!(await requireConnected(app))) return;
  const values = await app.openForm(
    editFormSpecs.editCoPair({ status: p.status }),
  );
  if (!values) return;
  try {
    await api.updateCoPair(p.id, { status: formString(values, 'status') });
    await app.refreshCatalog(['coPairs']);
    app.pushToast({
      tone: 'success',
      title: 'Pairing updated',
      msg: p.id,
    });
  } catch (e) {
    app.pushToast({
      tone: 'danger',
      title: 'Pairing update failed',
      msg: e instanceof Error ? e.message : 'Request failed',
    });
  }
}

export async function manageWebhook(
  app: OstoulContextValue,
  w: Webhook,
  preferredAction?: string,
) {
  if (!(await requireConnected(app))) return;
  if (preferredAction === 'delete') {
    try {
      const ok = await app.confirm({
        title: 'Delete webhook',
        message: `Delete webhook “${w.name}”?`,
        confirmLabel: 'Delete',
        danger: true,
      });
      if (!ok) return;
      await api.deleteWebhook(w.id);
      await app.refreshCatalog(['webhooks']);
      app.pushToast({ tone: 'success', title: 'Webhook deleted', msg: w.name });
    } catch (e) {
      app.pushToast({
        tone: 'danger',
        title: 'Webhook action failed',
        msg: e instanceof Error ? e.message : 'Request failed',
      });
    }
    return;
  }
  let deliveriesSummary = 'No recent deliveries.';
  try {
    const res = await api.listWebhookDeliveries(w.id);
    const items = res.items || [];
    if (items.length) {
      deliveriesSummary = items
        .slice(0, 20)
        .map((d) => {
          const at = d.attemptedAt ? String(d.attemptedAt) : '—';
          const status = String(d.status || '—');
          const event = String(d.event || '—');
          const http =
            d.httpStatus != null && d.httpStatus !== ''
              ? ` HTTP ${d.httpStatus}`
              : '';
          return `${at} · ${status}${http} · ${event}`;
        })
        .join('\n');
    }
  } catch {
    deliveriesSummary = 'Could not load deliveries.';
  }
  const values = await app.openForm(
    editFormSpecs.editWebhook({
      name: w.name,
      endpoint: w.endpoint,
      events: w.events,
      active: w.active,
      deliveriesSummary,
    }),
  );
  if (!values) return;
  try {
    await api.updateWebhook(w.id, {
      name: formString(values, 'name'),
      endpoint: formString(values, 'endpoint'),
      events: formString(values, 'events'),
      active: formString(values, 'active') === 'true',
    });
    await app.refreshCatalog(['webhooks']);
    app.pushToast({
      tone: 'success',
      title: 'Webhook updated',
      msg: formString(values, 'name') || w.name,
    });
  } catch (e) {
    app.pushToast({
      tone: 'danger',
      title: 'Webhook action failed',
      msg: e instanceof Error ? e.message : 'Request failed',
    });
  }
}

export async function manageModel(
  app: OstoulContextValue,
  m: DeviceModel,
  preferredAction?: string,
) {
  if (!(await requireConnected(app))) return;
  if (preferredAction === 'delete') {
    try {
      const ok = await app.confirm({
        title: 'Delete model',
        message: `Delete model “${m.name}”?`,
        confirmLabel: 'Delete',
        danger: true,
      });
      if (!ok) return;
      await api.deleteDeviceModel(m.id);
      await app.refreshCatalog(['deviceModels']);
      app.pushToast({ tone: 'success', title: 'Model deleted', msg: m.name });
    } catch (e) {
      app.pushToast({
        tone: 'danger',
        title: 'Model action failed',
        msg: e instanceof Error ? e.message : 'Request failed',
      });
    }
    return;
  }
  const values = await app.openForm(
    editFormSpecs.editModel({
      name: m.name,
      manufacturer: m.manufacturer,
      protocol: m.protocol,
      decoder: m.decoder,
      firmwareCompat: m.firmwareCompat,
      capCan: m.capCan,
      capFuelProbe: m.capFuelProbe,
      capCamera: m.capCamera,
      capTemp: m.capTemp,
      capIo: m.capIo,
      capBackupBattery: m.capBackupBattery,
      capImmobilize: m.capImmobilize,
      certifications: m.certifications,
      protocolNotes: m.protocolNotes,
      compatibilityRules: m.compatibilityRules || '{}',
    }),
  );
  if (!values) return;
  try {
    const hasCatalog = (app.entitlements || []).includes('hardware_catalog');
    const payload: Record<string, unknown> = {
      name: formString(values, 'name'),
      manufacturer: formString(values, 'manufacturer'),
      protocol: formString(values, 'protocol'),
      decoder: formString(values, 'decoder'),
      firmwareCompat: formString(values, 'firmwareCompat'),
    };
    if (hasCatalog) {
      payload.catalogDepth = true;
      payload.capCan = formString(values, 'capCan') === 'true';
      payload.capFuelProbe = formString(values, 'capFuelProbe') === 'true';
      payload.capCamera = formString(values, 'capCamera') === 'true';
      payload.capTemp = formString(values, 'capTemp') === 'true';
      payload.capIo = formString(values, 'capIo') === 'true';
      payload.capBackupBattery = formString(values, 'capBackupBattery') === 'true';
      payload.capImmobilize = formString(values, 'capImmobilize') === 'true';
      payload.certifications = formString(values, 'certifications');
      payload.protocolNotes = formString(values, 'protocolNotes');
      payload.compatibilityRules =
        formString(values, 'compatibilityRules').trim() || '{}';
    }
    await api.updateDeviceModel(m.id, payload);
    await app.refreshCatalog(['deviceModels']);
    app.pushToast({
      tone: 'success',
      title: 'Model updated',
      msg: formString(values, 'name') || m.name,
    });
  } catch (e) {
    app.pushToast({
      tone: 'danger',
      title: 'Model action failed',
      msg: e instanceof Error ? e.message : 'Request failed',
    });
  }
}

export async function manageFlag(
  app: OstoulContextValue,
  f: FeatureFlag,
  preferredAction?: string,
) {
  if (!(await requireConnected(app))) return;
  if (preferredAction === 'delete') {
    try {
      const ok = await app.confirm({
        title: 'Delete flag',
        message: `Delete flag “${f.name}”?`,
        confirmLabel: 'Delete',
        danger: true,
      });
      if (!ok) return;
      await api.deleteFeatureFlag(f.id);
      await app.refreshCatalog(['flags']);
      app.pushToast({ tone: 'success', title: 'Flag deleted', msg: f.name });
    } catch (e) {
      app.pushToast({
        tone: 'danger',
        title: 'Flag action failed',
        msg: e instanceof Error ? e.message : 'Request failed',
      });
    }
    return;
  }
  const values = await app.openForm(
    editFormSpecs.editFlag({
      name: f.name,
      env: f.env,
      enabled: f.enabled,
      rolloutPct: f.rolloutPct,
    }),
  );
  if (!values) return;
  try {
    await api.updateFeatureFlag(f.id, {
      name: formString(values, 'name'),
      env: formString(values, 'env'),
      enabled: formString(values, 'enabled') === 'true',
      rolloutPct: Number(formString(values, 'rolloutPct') || f.rolloutPct),
    });
    await app.refreshCatalog(['flags']);
    app.pushToast({
      tone: 'success',
      title: 'Flag updated',
      msg: formString(values, 'name') || f.name,
    });
  } catch (e) {
    app.pushToast({
      tone: 'danger',
      title: 'Flag action failed',
      msg: e instanceof Error ? e.message : 'Request failed',
    });
  }
}

export async function manageUser(app: OstoulContextValue, u: User) {
  if (!(await requireConnected(app))) return;
  const id = u.userId || u.id || u.email;
  if (!id) return;
  const builtIns = new Set(['Admin', 'Dispatcher', 'Manager', 'Viewer', 'Driver']);
  const isCustom = Boolean(u.role && !builtIns.has(u.role));
  const values = await app.openForm(
    editFormSpecs.editUser({
      name: u.name,
      role: isCustom ? 'Dispatcher' : u.role,
      status: u.status,
      customRoleId: isCustom ? u.role : '',
    }),
  );
  if (!values) return;
  try {
    await api.updateUser(id, {
      name: formString(values, 'name'),
      role:
        formString(values, 'customRoleId').trim() ||
        formString(values, 'role') ||
        u.role,
      status: formString(values, 'status'),
    });
    await app.refreshCatalog(['users']);
    app.pushToast({
      tone: 'success',
      title: 'User updated',
      msg: formString(values, 'name') || u.name,
    });
  } catch (e) {
    app.pushToast({
      tone: 'danger',
      title: 'User update failed',
      msg: e instanceof Error ? e.message : 'Request failed',
    });
  }
}

export async function manageWorkOrder(
  app: OstoulContextValue,
  w: WorkOrder,
  preferredAction?: string,
) {
  if (!(await requireConnected(app))) return;
  try {
    if (preferredAction === 'addLine') {
      const values = await app.openForm(editFormSpecs.workOrderAddLine());
      if (!values) return;
      await api.addWorkOrderLine(w.id, {
        kind: formString(values, 'lineKind') || 'parts',
        description: formString(values, 'lineDescription'),
        quantity: Number(formString(values, 'lineQuantity') || 1),
        unitCost: Number(formString(values, 'lineUnitCost') || 0),
        currency: formString(values, 'lineCurrency') || getStoredCurrency(),
      });
    } else if (preferredAction === 'submitApproval') {
      await api.submitWorkOrderApproval(w.id);
    } else if (preferredAction === 'approve') {
      await api.approveWorkOrder(w.id);
    } else if (preferredAction === 'reject') {
      await api.rejectWorkOrder(w.id);
    } else if (isFieldEdit(preferredAction)) {
      const values = await app.openForm(
        editFormSpecs.editWorkOrder({
          status: w.status,
          priority: w.priority,
          assignee: w.assignee,
        }),
      );
      if (!values) return;
      await api.updateWorkOrder(w.id, {
        status: formString(values, 'status'),
        priority: formString(values, 'priority'),
        assignee: formString(values, 'assignee'),
      });
    } else {
      return;
    }
    await app.refreshCatalog(['maintenance']);
    app.pushToast({
      tone: 'success',
      title: 'Work order updated',
      msg: w.id,
    });
  } catch (e) {
    app.pushToast({
      tone: 'danger',
      title: 'Work order update failed',
      msg: e instanceof Error ? e.message : 'Request failed',
    });
  }
}

export async function manageInventoryItem(
  app: OstoulContextValue,
  it: InventoryItem,
  preferredAction?: string,
) {
  if (!(await requireConnected(app))) return;
  try {
    if (preferredAction === 'reserve') {
      const values = await app.openForm(
        editFormSpecs.inventoryReserve({ reservedFor: it.reservedFor }),
      );
      if (!values) return;
      await api.reserveHardwareStockItem(it.id, {
        reservedFor: formString(values, 'reservedFor') || undefined,
      });
    } else if (preferredAction === 'assign') {
      const values = await app.openForm(
        editFormSpecs.inventoryAssign({
          vehicleId: it.vehicleId,
          deviceId: it.deviceId,
        }),
      );
      if (!values) return;
      await api.assignHardwareStockItem(it.id, {
        vehicleId: formString(values, 'vehicleId'),
        deviceId: formString(values, 'deviceId') || undefined,
      });
    } else if (preferredAction === 'return') {
      await api.returnHardwareStockItem(it.id);
    } else if (preferredAction === 'retire') {
      const ok = await app.confirm({
        title: 'Retire stock item',
        message: `Retire hardware stock item “${it.id}”?`,
        confirmLabel: 'Retire',
        danger: true,
      });
      if (!ok) return;
      await api.retireHardwareStockItem(it.id);
    } else if (isFieldEdit(preferredAction)) {
      const values = await app.openForm(
        editFormSpecs.editInventoryItem({ notes: it.notes }),
      );
      if (!values) return;
      await api.updateHardwareStockItem(it.id, {
        notes: formString(values, 'notes') || undefined,
      });
    } else {
      return;
    }
    await app.refreshCatalog(['hardwareStockItems', 'sites']);
    app.pushToast({ tone: 'success', title: 'Hardware stock updated', msg: it.id });
  } catch (e) {
    app.pushToast({
      tone: 'danger',
      title: 'Hardware stock update failed',
      msg: e instanceof Error ? e.message : 'Request failed',
    });
  }
}

export async function manageWarranty(
  app: OstoulContextValue,
  w: DeviceWarranty,
) {
  if (!(await requireConnected(app))) return;
  const values = await app.openForm(
    editFormSpecs.editWarranty({
      status: w.status,
      provider: w.provider,
      terms: w.terms,
      endsAt: w.endsAt,
    }),
  );
  if (!values) return;
  try {
    await api.updateWarranty(w.id, {
      status: formString(values, 'status') || undefined,
      provider: formString(values, 'provider') || undefined,
      terms: formString(values, 'terms') || undefined,
      endsAt: formString(values, 'endsAt')
        ? dateInputToRFC3339(formString(values, 'endsAt'), 'end')
        : undefined,
    });
    await app.refreshCatalog(['warranties']);
    app.pushToast({ tone: 'success', title: 'Warranty updated', msg: w.id });
  } catch (e) {
    app.pushToast({
      tone: 'danger',
      title: 'Warranty update failed',
      msg: e instanceof Error ? e.message : 'Request failed',
    });
  }
}

export async function manageRentalCustomer(
  app: OstoulContextValue,
  c: RentalCustomer,
) {
  if (!(await requireConnected(app))) return;
  const values = await app.openForm(
    editFormSpecs.editRentalCustomer({
      name: c.name,
      email: c.email,
      phone: c.phone,
      nationalId: c.nationalId,
      licenseNo: c.licenseNo,
      docsNotes: c.docsNotes,
      blacklisted: c.blacklisted,
      notes: c.notes,
    }),
  );
  if (!values) return;
  try {
    await api.updateRentalCustomer(c.id, {
      name: formString(values, 'name') || undefined,
      email: formString(values, 'email') || undefined,
      phone: formString(values, 'phone') || undefined,
      nationalId: formString(values, 'nationalId') || undefined,
      licenseNo: formString(values, 'licenseNo') || undefined,
      docsNotes: formString(values, 'docsNotes') || undefined,
      blacklisted: formString(values, 'blacklisted') === 'true',
      notes: formString(values, 'notes') || undefined,
    });
    await app.refreshCatalog(['rentalCustomers']);
    app.pushToast({ tone: 'success', title: 'Customer updated', msg: c.name });
  } catch (e) {
    app.pushToast({
      tone: 'danger',
      title: 'Customer update failed',
      msg: e instanceof Error ? e.message : 'Request failed',
    });
  }
}

export function openRentalCustomerHistory(
  app: OstoulContextValue,
  c: RentalCustomer,
) {
  app.goDetail('rentalCustomerHistory', { id: c.id, crumb: c.name });
}

export async function manageSchoolStudent(
  app: OstoulContextValue,
  s: SchoolStudent,
) {
  if (!(await requireConnected(app))) return;
  const values = await app.openForm(
    editFormSpecs.editSchoolStudent({
      firstName: s.firstName,
      lastName: s.lastName,
      externalRef: s.externalRef,
      grade: s.grade,
      className: s.className,
      status: s.status,
      medicalNotes: s.medicalNotes,
      notes: s.notes,
    }),
  );
  if (!values) return;
  try {
    await api.updateSchoolStudent(s.id, {
      firstName: formString(values, 'firstName') || undefined,
      lastName: formString(values, 'lastName') || undefined,
      externalRef: formString(values, 'externalRef') || undefined,
      grade: formString(values, 'grade') || undefined,
      className: formString(values, 'className') || undefined,
      status: formString(values, 'status') || undefined,
      medicalNotes: formString(values, 'medicalNotes') || undefined,
      notes: formString(values, 'notes') || undefined,
    });
    await app.refreshCatalog(['schoolStudents']);
    app.pushToast({
      tone: 'success',
      title: 'Student updated',
      msg: `${s.firstName} ${s.lastName}`,
    });
  } catch (e) {
    app.pushToast({
      tone: 'danger',
      title: 'Student update failed',
      msg: e instanceof Error ? e.message : 'Request failed',
    });
  }
}

export async function linkSchoolStudentGuardian(
  app: OstoulContextValue,
  s: SchoolStudent,
) {
  if (!(await requireConnected(app))) return;
  if (!(app.entitlements || []).includes('school_transport')) {
    app.pushToast({
      tone: 'danger',
      title: 'Plan required',
      msg: 'School transport requires Professional+.',
    });
    return;
  }
  await app.refreshCatalog(['schoolGuardians']);
  const values = await app.openForm(editFormSpecs.linkSchoolGuardian());
  if (!values) return;
  try {
    await api.linkSchoolGuardian(s.id, {
      guardianId: formString(values, 'guardianId'),
      relationship: formString(values, 'relationship') || 'guardian',
      primaryContact: formString(values, 'primaryContact') === 'true',
    });
    await app.refreshCatalog(['schoolStudents', 'schoolGuardians']);
    app.pushToast({
      tone: 'success',
      title: 'Guardian linked',
      msg: `${s.firstName} ${s.lastName}`,
    });
  } catch (e) {
    app.pushToast({
      tone: 'danger',
      title: 'Link failed',
      msg: e instanceof Error ? e.message : 'Request failed',
    });
  }
}

export async function manageSchoolGuardian(
  app: OstoulContextValue,
  g: SchoolGuardian,
) {
  if (!(await requireConnected(app))) return;
  const values = await app.openForm(
    editFormSpecs.editSchoolGuardian({
      name: g.name,
      email: g.email,
      phone: g.phone,
      notifyEmail: g.notifyEmail,
      notifySms: g.notifySms,
      notifyPush: g.notifyPush,
      notes: g.notes,
    }),
  );
  if (!values) return;
  try {
    await api.updateSchoolGuardian(g.id, {
      name: formString(values, 'name') || undefined,
      email: formString(values, 'email') || undefined,
      phone: formString(values, 'phone') || undefined,
      notifyEmail: formString(values, 'notifyEmail') !== 'false',
      notifySms: formString(values, 'notifySms') === 'true',
      notifyPush: formString(values, 'notifyPush') !== 'false',
      notes: formString(values, 'notes') || undefined,
    });
    await app.refreshCatalog(['schoolGuardians']);
    app.pushToast({ tone: 'success', title: 'Guardian updated', msg: g.name });
  } catch (e) {
    app.pushToast({
      tone: 'danger',
      title: 'Guardian update failed',
      msg: e instanceof Error ? e.message : 'Request failed',
    });
  }
}

export async function inviteSchoolGuardian(
  app: OstoulContextValue,
  g: SchoolGuardian,
) {
  if (!(await requireConnected(app))) return;
  if (!(app.entitlements || []).includes('school_transport')) {
    app.pushToast({
      tone: 'danger',
      title: 'Plan required',
      msg: 'School transport is not on this plan.',
    });
    return;
  }
  if (!g.email) {
    app.pushToast({
      tone: 'danger',
      title: 'Email required',
      msg: 'Add an email on the guardian before inviting.',
    });
    return;
  }
  const ok = await app.confirm({
    title: 'Invite to Parent app',
    message: `Send a Parent app magic-link invite to ${g.name} (${g.email})?`,
    confirmLabel: 'Send invite',
  });
  if (!ok) return;
  try {
    const out = await api.inviteSchoolGuardian(g.id);
    await app.refreshCatalog(['schoolGuardians']);
    const inviteUrl =
      typeof out.inviteUrl === 'string' ? out.inviteUrl : '';
    const deepLink =
      typeof out.deepLink === 'string' ? out.deepLink : '';
    if (inviteUrl && typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
      try {
        await navigator.clipboard.writeText(inviteUrl);
      } catch {
        /* ignore clipboard failures */
      }
    }
    app.pushToast({
      tone: 'success',
      title: 'Invite ready',
      msg: inviteUrl
        ? `Link copied for ${g.email}${deepLink ? ' · deep link available' : ''}`
        : g.email,
    });
  } catch (e) {
    app.pushToast({
      tone: 'danger',
      title: 'Invite failed',
      msg: e instanceof Error ? e.message : 'Request failed',
    });
  }
}

export async function createSchoolStudentShareLink(
  app: OstoulContextValue,
  s: SchoolStudent,
) {
  if (!(await requireConnected(app))) return;
  if (!(app.entitlements || []).includes('school_transport')) {
    app.pushToast({
      tone: 'danger',
      title: 'Plan required',
      msg: 'School transport requires Professional+.',
    });
    return;
  }
  const values = await app.openForm(editFormSpecs.createSchoolShareLink());
  if (!values) return;
  try {
    const out = await api.createSchoolShareLink(s.id, {
      label: formString(values, 'label') || undefined,
      visibilityHours: Number(formString(values, 'visibilityHours') || '24'),
      precisionM: Number(formString(values, 'precisionM') || '200'),
    });
    const path =
      typeof out.urlPath === 'string' && out.urlPath
        ? out.urlPath
        : out.token
          ? `/api/v1/public/school/share/${out.token}`
          : '';
    const origin =
      typeof window !== 'undefined' ? window.location.origin : '';
    // Prefer API host from VITE_API_BASE when absolute; else same-origin proxy path.
    const apiRoot = (() => {
      try {
        const base = apiBase();
        if (base.startsWith('http')) {
          return base.replace(/\/api\/v1\/?$/, '');
        }
      } catch {
        /* ignore */
      }
      return origin;
    })();
    const fullUrl = path.startsWith('http')
      ? path
      : `${apiRoot}${path.startsWith('/') ? path : `/${path}`}`;
    if (fullUrl && typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
      try {
        await navigator.clipboard.writeText(fullUrl);
      } catch {
        /* ignore */
      }
    }
    app.pushToast({
      tone: 'success',
      title: 'Share link created',
      msg: fullUrl
        ? `Copied for ${s.firstName} ${s.lastName}`
        : `${s.firstName} ${s.lastName}`,
    });
  } catch (e) {
    app.pushToast({
      tone: 'danger',
      title: 'Share link failed',
      msg: e instanceof Error ? e.message : 'Request failed',
    });
  }
}

export async function manageSchoolStudentShareLinks(
  app: OstoulContextValue,
  s: SchoolStudent,
) {
  if (!(await requireConnected(app))) return;
  if (!(app.entitlements || []).includes('school_transport')) {
    app.pushToast({
      tone: 'danger',
      title: 'Plan required',
      msg: 'School transport requires Professional+.',
    });
    return;
  }
  try {
    const res = await api.listSchoolShareLinks(s.id);
    const active = (res.items || []).filter((l) => !l.revokedAt);
    if (active.length === 0) {
      app.pushToast({
        tone: 'success',
        title: 'No active share links',
        msg: `${s.firstName} ${s.lastName}`,
      });
      return;
    }
    const lines = active
      .map((l) => {
        const id = String(l.id || '');
        const label = String(l.label || id);
        const exp = l.expiresAt ? String(l.expiresAt) : '';
        return `${label}${exp ? ` · expires ${exp}` : ''}`;
      })
      .join('\n');
    const ok = await app.confirm({
      title: 'Revoke all active share links?',
      message: `${active.length} active link(s) for ${s.firstName} ${s.lastName}:\n\n${lines}`,
      confirmLabel: 'Revoke all',
    });
    if (!ok) return;
    for (const l of active) {
      const id = String(l.id || '');
      if (id) await api.revokeSchoolShareLink(id);
    }
    app.pushToast({
      tone: 'success',
      title: 'Share links revoked',
      msg: `${active.length} link(s)`,
    });
  } catch (e) {
    app.pushToast({
      tone: 'danger',
      title: 'Share links failed',
      msg: e instanceof Error ? e.message : 'Request failed',
    });
  }
}

export async function manageSchoolRoute(app: OstoulContextValue, r: SchoolRoute) {
  if (!(await requireConnected(app))) return;
  const values = await app.openForm(
    editFormSpecs.editSchoolRoute({
      name: r.name,
      code: r.code,
      direction: r.direction,
      active: r.active,
      notes: r.notes,
    }),
  );
  if (!values) return;
  try {
    await api.updateSchoolRoute(r.id, {
      name: formString(values, 'name') || undefined,
      code: formString(values, 'code') || undefined,
      direction: formString(values, 'direction') || undefined,
      active: formString(values, 'active') !== 'false',
      notes: formString(values, 'notes') || undefined,
    });
    await app.refreshCatalog(['schoolRoutes']);
    app.pushToast({ tone: 'success', title: 'Route updated', msg: r.name });
  } catch (e) {
    app.pushToast({
      tone: 'danger',
      title: 'Route update failed',
      msg: e instanceof Error ? e.message : 'Request failed',
    });
  }
}

export async function addSchoolRouteStop(app: OstoulContextValue, r: SchoolRoute) {
  if (!(await requireConnected(app))) return;
  const values = await app.openForm(editFormSpecs.addSchoolStop());
  if (!values) return;
  try {
    const seqRaw = formString(values, 'seq');
    const latRaw = formString(values, 'lat');
    const lngRaw = formString(values, 'lng');
    const radiusRaw = formString(values, 'radiusM');
    await api.createSchoolRouteStop(r.id, {
      name: formString(values, 'name'),
      seq: seqRaw ? Number(seqRaw) : undefined,
      lat: latRaw ? Number(latRaw) : undefined,
      lng: lngRaw ? Number(lngRaw) : undefined,
      windowStart: formString(values, 'windowStart') || undefined,
      windowEnd: formString(values, 'windowEnd') || undefined,
      radiusM: radiusRaw ? Number(radiusRaw) : undefined,
      notes: formString(values, 'notes') || undefined,
    });
    await app.refreshCatalog(['schoolRoutes']);
    app.pushToast({ tone: 'success', title: 'Stop added', msg: r.name });
  } catch (e) {
    app.pushToast({
      tone: 'danger',
      title: 'Add stop failed',
      msg: e instanceof Error ? e.message : 'Request failed',
    });
  }
}

export async function setSchoolRouteStopPassengers(
  app: OstoulContextValue,
  r: SchoolRoute,
) {
  if (!(await requireConnected(app))) return;
  const values = await app.openForm(editFormSpecs.setSchoolStopPassengers());
  if (!values) return;
  try {
    const stopId = formString(values, 'stopId');
    const studentIds = formString(values, 'studentIds')
      .split(/[,\s\n]+/)
      .map((x) => x.trim())
      .filter(Boolean);
    await api.setSchoolStopPassengers(stopId, studentIds);
    await app.refreshCatalog(['schoolRoutes', 'schoolStudents']);
    app.pushToast({ tone: 'success', title: 'Passengers updated', msg: r.name });
  } catch (e) {
    app.pushToast({
      tone: 'danger',
      title: 'Passengers update failed',
      msg: e instanceof Error ? e.message : 'Request failed',
    });
  }
}

export async function manageSchoolAssignment(
  app: OstoulContextValue,
  a: SchoolAssignment,
) {
  if (!(await requireConnected(app))) return;
  await app.refreshCatalog(['schoolRoutes']);
  const values = await app.openForm(
    editFormSpecs.editSchoolAssignment({
      routeId: a.routeId,
      vehicleId: a.vehicleId,
      driverId: a.driverId,
      status: a.status,
      effectiveFrom: a.effectiveFrom,
      effectiveTo: a.effectiveTo,
      notes: a.notes,
    }),
  );
  if (!values) return;
  try {
    await api.updateSchoolAssignment(a.id, {
      routeId: formString(values, 'routeId') || undefined,
      vehicleId: formString(values, 'vehicleId') || undefined,
      driverId: formString(values, 'driverId') || undefined,
      status: formString(values, 'status') || undefined,
      effectiveFrom: formString(values, 'effectiveFrom') || null,
      effectiveTo: formString(values, 'effectiveTo') || null,
      notes: formString(values, 'notes') || undefined,
    });
    await app.refreshCatalog(['schoolAssignments', 'schoolRoutes']);
    app.pushToast({ tone: 'success', title: 'Assignment updated', msg: a.id });
  } catch (e) {
    app.pushToast({
      tone: 'danger',
      title: 'Assignment update failed',
      msg: e instanceof Error ? e.message : 'Request failed',
    });
  }
}

export async function materializeSchoolRuns(app: OstoulContextValue) {
  if (!(await requireConnected(app))) return;
  if (!(app.entitlements || []).includes('school_transport')) {
    app.pushToast({
      tone: 'danger',
      title: 'Plan required',
      msg: 'School transport requires Professional+.',
    });
    return;
  }
  const today = new Date().toISOString().slice(0, 10);
  const values = await app.openForm(editFormSpecs.materializeSchoolRuns({ date: today }));
  if (!values) return;
  try {
    const res = await api.materializeSchoolRuns({
      date: formString(values, 'date') || today,
      routeId: formString(values, 'routeId') || undefined,
      assignmentId: formString(values, 'assignmentId') || undefined,
    });
    await app.refreshCatalog(['schoolRuns', 'schoolRoutes', 'schoolAssignments']);
    app.pushToast({
      tone: 'success',
      title: 'Runs materialized',
      msg: `${(res.items || []).length} run(s) for ${formString(values, 'date') || today}`,
    });
  } catch (e) {
    app.pushToast({
      tone: 'danger',
      title: 'Materialize failed',
      msg: e instanceof Error ? e.message : 'Request failed',
    });
  }
}

export async function manageSchoolRun(
  app: OstoulContextValue,
  run: SchoolRun,
  preferredAction: 'view' | 'start' | 'complete' | 'cancel' = 'view',
) {
  if (!(await requireConnected(app))) return;
  if (!(app.entitlements || []).includes('school_transport')) {
    app.pushToast({
      tone: 'danger',
      title: 'Plan required',
      msg: 'School transport requires Professional+.',
    });
    return;
  }

  if (preferredAction === 'view') {
    let attendanceSummary = '';
    let positionSource = '';
    try {
      const board = await api.getSchoolRunBoard(run.id);
      positionSource = board.positionSource || '';
      const lines: string[] = [];
      for (const stop of board.stops || []) {
        const stopLabel = `${stop.seq ?? '?'}. ${stop.name || stop.id || 'Stop'} (${stop.status || 'pending'})`;
        lines.push(stopLabel);
        for (const stu of stop.students || []) {
          const att = stu.attendance?.action || 'waiting';
          lines.push(`  - ${stu.displayName || stu.id}: ${att}`);
        }
      }
      attendanceSummary = lines.length
        ? lines.join('\n')
        : 'No stops/passengers on this run yet.';
    } catch {
      attendanceSummary = 'Attendance board unavailable.';
    }
    const values = await app.openForm(
      editFormSpecs.viewSchoolRun({
        status: run.status,
        notes: run.notes,
        routeId: run.routeId,
        vehicleId: run.vehicleId,
        driverId: run.driverId,
        runDate: run.runDate,
        attendanceSummary,
        positionSource,
      }),
    );
    if (!values) return;
    const nextStatus = formString(values, 'status');
    const notes = formString(values, 'notes');
    if (nextStatus === run.status && notes === (run.notes || '')) return;
    try {
      await api.patchSchoolRun(run.id, {
        status: nextStatus || undefined,
        notes: notes || undefined,
      });
      await app.refreshCatalog(['schoolRuns']);
      app.pushToast({ tone: 'success', title: 'Run updated', msg: run.id });
    } catch (e) {
      app.pushToast({
        tone: 'danger',
        title: 'Run update failed',
        msg: e instanceof Error ? e.message : 'Request failed',
      });
    }
    return;
  }

  const statusMap = {
    start: 'in_progress',
    complete: 'completed',
    cancel: 'cancelled',
  } as const;
  const next = statusMap[preferredAction];
  const ok = await app.confirm({
    title:
      preferredAction === 'start'
        ? 'Start run'
        : preferredAction === 'complete'
          ? 'Complete run'
          : 'Cancel run',
    message: `${preferredAction} run ${run.id}?`,
    confirmLabel: preferredAction === 'cancel' ? 'Cancel run' : preferredAction,
    danger: preferredAction === 'cancel',
  });
  if (!ok) return;
  try {
    await api.patchSchoolRun(run.id, { status: next });
    await app.refreshCatalog(['schoolRuns']);
    app.pushToast({
      tone: 'success',
      title: 'Run updated',
      msg: `${run.id} → ${next}`,
    });
  } catch (e) {
    app.pushToast({
      tone: 'danger',
      title: 'Run update failed',
      msg: e instanceof Error ? e.message : 'Request failed',
    });
  }
}

export async function manageRentalRatePlan(
  app: OstoulContextValue,
  p: RentalRatePlan,
) {
  if (!(await requireConnected(app))) return;
  const values = await app.openForm(
    editFormSpecs.editRentalRatePlan({
      name: p.name,
      currency: p.currency,
      dailyCents: p.dailyCents,
      hourlyCents: p.hourlyCents,
      perKmCents: p.perKmCents,
      overtimeCents: p.overtimeCents,
      excessKmCents: p.excessKmCents,
      includedKmPerDay: p.includedKmPerDay,
      active: p.active,
      notes: p.notes,
    }),
  );
  if (!values) return;
  try {
    await api.updateRentalRatePlan(p.id, {
      name: formString(values, 'name') || undefined,
      currency: formString(values, 'currency') || undefined,
      dailyCents: majorToCents(formString(values, 'dailyAmount')),
      hourlyCents: majorToCents(formString(values, 'hourlyAmount')),
      perKmCents: majorToCents(formString(values, 'perKmAmount')),
      overtimeCents: majorToCents(formString(values, 'overtimeAmount')),
      excessKmCents: majorToCents(formString(values, 'excessKmAmount')),
      includedKmPerDay: Number(formString(values, 'includedKmPerDay') || 0),
      active: formString(values, 'active') !== 'false',
      notes: formString(values, 'notes') || undefined,
    });
    await app.refreshCatalog(['rentalRatePlans']);
    app.pushToast({ tone: 'success', title: 'Rate plan updated', msg: p.name });
  } catch (e) {
    app.pushToast({
      tone: 'danger',
      title: 'Rate plan update failed',
      msg: e instanceof Error ? e.message : 'Request failed',
    });
  }
}

export async function manageRentalAgreement(
  app: OstoulContextValue,
  a: RentalAgreement,
  preferredAction?: string,
) {
  if (!(await requireConnected(app))) return;
  const refreshKeys: Array<
    | 'rentalAgreements'
    | 'rentalAvailability'
    | 'rentalOverdue'
    | 'rentalUtilization'
    | 'rentalStolen'
    | 'immobilizeRequests'
    | 'rentalCustomers'
  > = [
    'rentalAgreements',
    'rentalAvailability',
    'rentalOverdue',
    'rentalUtilization',
    'rentalStolen',
    'immobilizeRequests',
    'rentalCustomers',
  ];

  try {
    if (preferredAction === 'reserve') {
      await api.reserveRentalAgreement(a.id);
    } else if (preferredAction === 'activate') {
      await api.activateRentalAgreement(a.id);
    } else if (preferredAction === 'cancel') {
      const ok = await app.confirm({
        title: 'Cancel agreement',
        message: `Cancel rental agreement ${a.id}?`,
        confirmLabel: 'Cancel agreement',
        danger: true,
      });
      if (!ok) return;
      await api.cancelRentalAgreement(a.id);
    } else if (preferredAction === 'close') {
      const ok = await app.confirm({
        title: 'Close agreement',
        message: `Close rental agreement ${a.id}?`,
        confirmLabel: 'Close',
      });
      if (!ok) return;
      await api.closeRentalAgreement(a.id);
    } else if (preferredAction === 'recomputeCharges') {
      await api.recomputeRentalCharges(a.id);
    } else if (preferredAction === 'checkout') {
      const values = await app.openForm(editFormSpecs.rentalCheckout());
      if (!values) return;
      const odo = formString(values, 'odoKm');
      await api.checkoutRentalAgreement(a.id, {
        odoKm: odo ? Number(odo) : undefined,
        fuelLevel: formString(values, 'fuelLevel') || undefined,
        notes: formString(values, 'notes') || undefined,
      });
    } else if (preferredAction === 'return') {
      const values = await app.openForm(editFormSpecs.rentalReturn());
      if (!values) return;
      const odo = formString(values, 'odoKm');
      const photoKeys: string[] = [];
      for (const key of ['photo1', 'photo2', 'photo3', 'photo4'] as const) {
        const file = formFile(values, key);
        if (!file) continue;
        const uploaded = await api.uploadRentalReturnPhoto(a.id, file);
        if (uploaded.key) photoKeys.push(String(uploaded.key));
      }
      await api.returnRentalAgreement(a.id, {
        odoKm: odo ? Number(odo) : undefined,
        fuelLevel: formString(values, 'fuelLevel') || undefined,
        damageStatus: formString(values, 'damageStatus') || 'none',
        damageNotes: formString(values, 'damageNotes') || undefined,
        photoKeys: photoKeys.length ? photoKeys : undefined,
        notes: formString(values, 'notes') || undefined,
      });
      await app.refreshCatalog(refreshKeys);
      app.pushToast({ tone: 'success', title: 'Vehicle returned', msg: a.id });
      const reviewNow = await app.confirm({
        title: 'Review renter?',
        message: 'Submit a renter review for this completed rental?',
        confirmLabel: 'Review renter',
      });
      if (reviewNow) {
        await manageRentalAgreement(app, { ...a, status: 'returned' }, 'reviewRenter');
      }
      return;
    } else if (preferredAction === 'reviewRenter') {
      const values = await app.openForm(editFormSpecs.rentalRenterReview());
      if (!values) return;
      await api.createRentalRenterReview(a.id, {
        punctuality: Number(formString(values, 'punctuality') || 5),
        cleanliness: Number(formString(values, 'cleanliness') || 5),
        communication: Number(formString(values, 'communication') || 5),
        vehicleRespect: Number(formString(values, 'vehicleRespect') || 5),
        comment: formString(values, 'comment') || undefined,
      });
      await app.refreshCatalog(['rentalAgreements', 'rentalCustomers']);
      app.pushToast({ tone: 'success', title: 'Renter reviewed', msg: a.id });
      return;
    } else if (preferredAction === 'extend') {
      const values = await app.openForm(
        editFormSpecs.rentalExtend({ endAt: a.endAt }),
      );
      if (!values) return;
      const endAt = formString(values, 'endAt');
      if (!endAt) throw new Error('endAt required to extend');
      await api.extendRentalAgreement(a.id, {
        endAt: datetimeLocalToRFC3339(endAt),
      });
    } else if (preferredAction === 'setLimits') {
      const values = await app.openForm(
        editFormSpecs.rentalSetLimits({
          mileageLimitKm: a.mileageLimitKm,
          overdueGraceMinutes: a.overdueGraceMinutes,
          geofenceIds: (a.geofenceIds || []).join(', '),
        }),
      );
      if (!values) return;
      const mileageRaw = formString(values, 'mileageLimitKm');
      const graceRaw = formString(values, 'overdueGraceMinutes');
      const geoRaw = formString(values, 'geofenceIds');
      const geofenceIds = geoRaw
        .split(/[,\s]+/)
        .map((s) => s.trim())
        .filter(Boolean);
      await api.setRentalAgreementLimits(a.id, {
        mileageLimitKm: mileageRaw ? Number(mileageRaw) : undefined,
        clearMileageLimit: mileageRaw === '' || mileageRaw === '0',
        overdueGraceMinutes: graceRaw ? Number(graceRaw) : undefined,
        geofenceIds,
      });
    } else if (preferredAction === 'damage') {
      const values = await app.openForm(editFormSpecs.rentalDamage());
      if (!values) return;
      const label = formString(values, 'damageLabel') || 'Damage';
      const cents = majorToCents(formString(values, 'damageAmount'));
      await api.createRentalDamage(a.id, {
        notes: formString(values, 'notes') || undefined,
        costLines: cents ? [{ label, amountCents: cents }] : [],
      });
    } else if (preferredAction === 'declareStolen') {
      const values = await app.openForm(editFormSpecs.rentalDeclareStolen());
      if (!values) return;
      const notes = formString(values, 'stolenNotes');
      const requestImmobilize =
        formString(values, 'requestImmobilizeOnStolen') === 'yes';
      const ok = await app.confirm({
        title: 'Declare stolen',
        message: `Mark agreement ${a.id} as stolen?${
          requestImmobilize
            ? '\n\nAn immobilize request will be created if entitlement and safety gates allow (stationary vehicle + capable device).'
            : ''
        }`,
        confirmLabel: 'Declare stolen',
        danger: true,
      });
      if (!ok) return;
      const policeRef = notes.includes('|')
        ? notes.split('|')[0]?.trim()
        : undefined;
      const caseNotes = policeRef
        ? notes.split('|').slice(1).join('|').trim()
        : notes;
      const created = await api.declareRentalStolen(a.id, {
        notes: caseNotes || undefined,
        policeRef: policeRef || undefined,
        requestImmobilize,
      });
      await app.refreshCatalog([
        'rentalAgreements',
        'rentalStolen',
        'rentalOverdue',
        'immobilizeRequests',
      ]);
      const skipped = String(created.immobilizeSkippedReason || '');
      app.pushToast({
        tone: skipped ? 'warning' : 'success',
        title: 'Stolen declared',
        msg: skipped
          ? `${String(created.id || a.id)} (immobilize skipped: ${skipped})`
          : String(created.id || a.id),
      });
      return;
    } else if (preferredAction === 'requestImmobilize') {
      const values = await app.openForm(editFormSpecs.rentalRequestImmobilize());
      if (!values) return;
      const reason = formString(values, 'immobilizeReason');
      if (!reason) throw new Error('immobilize reason required');
      if (!a.vehicleId) throw new Error('agreement has no vehicle');
      const ok = await requestImmobilize(app, {
        vehicleId: a.vehicleId,
        reason,
        agreementId: a.id,
      });
      if (!ok) return;
      await app.refreshCatalog(refreshKeys);
      return;
    } else if (isFieldEdit(preferredAction)) {
      let breachSummary = '';
      try {
        const res = await api.listRentalBreaches(a.id);
        const items = res.items || [];
        if (items.length) {
          breachSummary = items
            .slice(0, 8)
            .map((b) => {
              const kind = String(b.kind || 'breach');
              const at = String(b.occurredAt || '').slice(0, 16);
              const extra =
                kind === 'mileage'
                  ? ` ${b.distanceKm ?? '?'}/${b.limitKm ?? '?'} km`
                  : b.geofenceId
                    ? ` ${b.geofenceId}`
                    : '';
              return `${kind}${extra} @ ${at || '—'}`;
            })
            .join('\n');
          if (items.length > 8) breachSummary += `\n… +${items.length - 8} more`;
        } else {
          breachSummary = '(none)';
        }
      } catch {
        breachSummary = '(unavailable)';
      }
      let chargeSummary = '';
      try {
        const res = await api.listRentalCharges(a.id);
        const items = res.items || [];
        if (items.length) {
          const total = items.reduce(
            (sum, c) => sum + Number(c.amountCents || 0),
            0,
          );
          const currency = String(
            items[0]?.currency || a.currency || getStoredCurrency(),
          );
          chargeSummary = items
            .slice(0, 10)
            .map((c) => {
              const kind = String(c.kind || 'charge');
              const label = String(c.label || '');
              const amt = formatCents(Number(c.amountCents || 0), 'en', currency);
              return `${kind}${label ? ` (${label})` : ''}: ${amt}`;
            })
            .join('\n');
          if (items.length > 10) chargeSummary += `\n… +${items.length - 10} more`;
          chargeSummary += `\n— total ${formatCents(total, 'en', currency)} (draft)`;
        } else {
          chargeSummary = '(none — use Recompute charges)';
        }
      } catch {
        chargeSummary = '(unavailable)';
      }
      const values = await app.openForm(
        editFormSpecs.editRentalAgreement({
          vehicleId: a.vehicleId,
          ratePlanId: a.ratePlanId,
          startAt: a.startAt,
          endAt: a.endAt,
          breaches: breachSummary,
          charges: chargeSummary,
          notes: a.notes,
        }),
      );
      if (!values) return;
      await api.updateRentalAgreement(a.id, {
        vehicleId: formString(values, 'vehicleId') || undefined,
        ratePlanId: formString(values, 'ratePlanId') || undefined,
        startAt: formString(values, 'startAt')
          ? datetimeLocalToRFC3339(formString(values, 'startAt'))
          : undefined,
        endAt: formString(values, 'endAt')
          ? datetimeLocalToRFC3339(formString(values, 'endAt'))
          : undefined,
        notes: formString(values, 'notes') || undefined,
      });
    } else {
      return;
    }
    await app.refreshCatalog(refreshKeys);
    app.pushToast({ tone: 'success', title: 'Agreement updated', msg: a.id });
  } catch (e) {
    app.pushToast({
      tone: 'danger',
      title: 'Agreement update failed',
      msg: e instanceof Error ? e.message : 'Request failed',
    });
  }
}

const IMMOBILIZE_SPEED_GATE_MESSAGE =
  'Only immobilize when the vehicle is stationary (speed 0 km/h). If the vehicle is moving, the API returns 409 unsafe_to_immobilize. The assigned device model must have Immobilize capability. After approval, the worker sends a live Traccar engineStop; restore sends engineResume.';

export async function requestImmobilize(
  app: OstoulContextValue,
  opts: { vehicleId: string; reason: string; agreementId?: string },
): Promise<boolean> {
  if (!(await requireConnected(app))) return false;
  if (!(app.entitlements || []).includes('immobilize')) {
    app.pushToast({
      tone: 'danger',
      title: 'Plan required',
      msg: 'Remote immobilize requires the immobilize entitlement (Enterprise).',
    });
    return false;
  }
  const ok = await app.confirm({
    title: 'Confirm immobilize',
    message: `${IMMOBILIZE_SPEED_GATE_MESSAGE}\n\nVehicle: ${opts.vehicleId}${
      opts.agreementId ? `\nAgreement: ${opts.agreementId}` : ''
    }\nReason: ${opts.reason}`,
    confirmLabel: 'Request immobilize',
    danger: true,
  });
  if (!ok) return false;
  try {
    const created = await api.createImmobilizeRequest({
      vehicleId: opts.vehicleId,
      reason: opts.reason,
      agreementId: opts.agreementId,
    });
    await app.refreshCatalog(['immobilizeRequests']);
    app.pushToast({
      tone: 'success',
      title: 'Immobilize requested',
      msg: String(created.id || opts.vehicleId),
    });
    return true;
  } catch (e) {
    app.pushToast({
      tone: 'danger',
      title: 'Immobilize request failed',
      msg: e instanceof Error ? e.message : 'Request failed',
    });
    return false;
  }
}

export async function manageImmobilizeRequest(
  app: OstoulContextValue,
  req: ImmobilizeRequest,
  preferredAction?: string,
) {
  if (!(await requireConnected(app))) return;
  if (!(app.entitlements || []).includes('immobilize')) {
    app.pushToast({
      tone: 'danger',
      title: 'Plan required',
      msg: 'Remote immobilize requires the immobilize entitlement (Enterprise).',
    });
    return;
  }
  if (isFieldEdit(preferredAction)) {
    await app.openForm(
      editFormSpecs.editImmobilizeRequest({
        vehicleId: req.vehicleId,
        reason: req.reason,
        agreementId: req.agreementId,
      }),
    );
    return;
  }
  try {
    if (preferredAction === 'approve') {
      const ok = await app.confirm({
        title: 'Approve immobilize',
        message: `${IMMOBILIZE_SPEED_GATE_MESSAGE}\n\nApprove request ${req.id} for vehicle ${req.vehicleId}?`,
        confirmLabel: 'Approve',
        danger: true,
      });
      if (!ok) return;
      await api.approveImmobilizeRequest(req.id);
    } else if (preferredAction === 'reject') {
      const values = await app.openForm(editFormSpecs.immobilizeReject());
      if (!values) return;
      await api.rejectImmobilizeRequest(req.id, {
        reason: formString(values, 'rejectReason') || undefined,
      });
    } else if (preferredAction === 'restore') {
      const ok = await app.confirm({
        title: 'Restore mobility',
        message: `Restore mobility for vehicle ${req.vehicleId}? This queues a live Traccar engineResume command.`,
        confirmLabel: 'Restore',
        danger: true,
      });
      if (!ok) return;
      await api.restoreImmobilizeRequest(req.id);
    } else {
      return;
    }
    await app.refreshCatalog(['immobilizeRequests', 'rentalStolen']);
    app.pushToast({ tone: 'success', title: 'Immobilize updated', msg: req.id });
  } catch (e) {
    app.pushToast({
      tone: 'danger',
      title: 'Immobilize update failed',
      msg: e instanceof Error ? e.message : 'Request failed',
    });
  }
}

export async function manageStolenCase(
  app: OstoulContextValue,
  c: RentalStolenCase,
  preferredAction?: string,
) {
  if (!(await requireConnected(app))) return;
  if (!(app.entitlements || []).includes('rental')) {
    app.pushToast({
      tone: 'danger',
      title: 'Plan required',
      msg: 'Stolen cases require the rental entitlement (Professional+).',
    });
    return;
  }
  if (isFieldEdit(preferredAction) || preferredAction === 'view') {
    await app.openForm(
      editFormSpecs.editStolenCase({
        agreementId: c.agreementId,
        vehicleId: c.vehicleId,
        customerId: c.customerId,
        policeRef: c.policeRef,
        notes: c.notes,
        immobilizeRequestId: c.immobilizeRequestId,
        immobilizeSkippedReason: c.immobilizeSkippedReason,
      }),
    );
    return;
  }
  try {
    if (preferredAction === 'resolve') {
      const values = await app.openForm(
        editFormSpecs.stolenResolve({ resolution: c.resolution }),
      );
      if (!values) return;
      const ok = await app.confirm({
        title: 'Resolve stolen case',
        message: `Resolve case ${c.id} for agreement ${c.agreementId}?`,
        confirmLabel: 'Resolve',
        danger: true,
      });
      if (!ok) return;
      await api.resolveRentalStolen(c.id, {
        resolution: formString(values, 'resolution') || 'other',
        notes: formString(values, 'notes') || undefined,
        agreementStatus: formString(values, 'agreementStatus') || 'closed',
      });
    } else if (preferredAction === 'requestImmobilize') {
      const values = await app.openForm(editFormSpecs.stolenRequestImmobilize());
      if (!values) return;
      const reason = formString(values, 'immobilizeReason') || 'Stolen vehicle';
      if (!(app.entitlements || []).includes('immobilize')) {
        app.pushToast({
          tone: 'danger',
          title: 'Plan required',
          msg: 'Remote immobilize requires the immobilize entitlement (Enterprise).',
        });
        return;
      }
      const ok = await app.confirm({
        title: 'Confirm immobilize',
        message: `${IMMOBILIZE_SPEED_GATE_MESSAGE}\n\nStolen case: ${c.id}\nVehicle: ${c.vehicleId || '—'}\nReason: ${reason}`,
        confirmLabel: 'Request immobilize',
        danger: true,
      });
      if (!ok) return;
      const updated = await api.requestStolenImmobilize(c.id, { reason });
      const skipped = String(updated.immobilizeSkippedReason || '');
      if (skipped) {
        app.pushToast({
          tone: 'warning',
          title: 'Immobilize skipped',
          msg: skipped,
        });
      }
    } else {
      return;
    }
    await app.refreshCatalog([
      'rentalStolen',
      'rentalAgreements',
      'immobilizeRequests',
    ]);
    app.pushToast({ tone: 'success', title: 'Stolen case updated', msg: c.id });
  } catch (e) {
    app.pushToast({
      tone: 'danger',
      title: 'Stolen case update failed',
      msg: e instanceof Error ? e.message : 'Request failed',
    });
  }
}

export async function manageRma(
  app: OstoulContextValue,
  c: RmaCase,
  preferredAction?: string,
) {
  if (!(await requireConnected(app))) return;
  try {
    if (preferredAction === 'approve') {
      await api.approveRma(c.id);
    } else if (preferredAction === 'reject') {
      await api.rejectRma(c.id);
    } else if (preferredAction === 'close') {
      await api.closeRma(c.id);
    } else if (preferredAction === 'replace') {
      const values = await app.openForm(
        editFormSpecs.rmaReplace({
          replacementDeviceId: c.replacementDeviceId,
        }),
      );
      if (!values) return;
      await api.replaceRma(c.id, {
        replacementDeviceId: formString(values, 'replacementDeviceId'),
      });
    } else if (isFieldEdit(preferredAction)) {
      const values = await app.openForm(
        editFormSpecs.editRma({ notes: c.notes }),
      );
      if (!values) return;
      await api.updateRma(c.id, {
        notes: formString(values, 'notes') || undefined,
      });
    } else {
      return;
    }
    await app.refreshCatalog(['rma']);
    app.pushToast({ tone: 'success', title: 'RMA updated', msg: c.id });
  } catch (e) {
    app.pushToast({
      tone: 'danger',
      title: 'RMA update failed',
      msg: e instanceof Error ? e.message : 'Request failed',
    });
  }
}

export async function manageTicket(
  app: OstoulContextValue,
  t: SupportTicket,
  preferredAction?: string,
) {
  if (!(await requireConnected(app))) return;
  try {
    if (preferredAction === 'note') {
      const values = await app.openForm(editFormSpecs.ticketNote());
      if (!values) return;
      await api.addSupportTicketNote(t.id, {
        body: formString(values, 'note'),
        internal: true,
      });
    } else if (preferredAction === 'resolve') {
      await api.resolveSupportTicket(t.id);
    } else if (preferredAction === 'close') {
      await api.closeSupportTicket(t.id);
    } else if (isFieldEdit(preferredAction)) {
      const values = await app.openForm(
        editFormSpecs.editTicket({
          status: t.status,
          severity: t.severity,
          assigneeUserId: t.assigneeUserId,
        }),
      );
      if (!values) return;
      await api.updateSupportTicket(t.id, {
        status: formString(values, 'status') || undefined,
        severity: formString(values, 'severity') || undefined,
        assigneeUserId: formString(values, 'assigneeUserId') || undefined,
      });
    } else {
      return;
    }
    await app.refreshCatalog(['tickets']);
    app.pushToast({ tone: 'success', title: 'Ticket updated', msg: t.id });
  } catch (e) {
    app.pushToast({
      tone: 'danger',
      title: 'Ticket update failed',
      msg: e instanceof Error ? e.message : 'Request failed',
    });
  }
}

export async function manageBranch(
  app: OstoulContextValue,
  b: Branch,
  preferredAction?: string,
) {
  if (!(await requireConnected(app))) return;
  if (preferredAction === 'delete') {
    try {
      const ok = await app.confirm({
        title: 'Delete branch',
        message: `Delete branch “${b.name}”?`,
        confirmLabel: 'Delete',
        danger: true,
      });
      if (!ok) return;
      await api.deleteBranch(b.id);
      await app.refreshCatalog(['branches']);
      app.pushToast({ tone: 'success', title: 'Branch deleted', msg: b.name });
    } catch (e) {
      app.pushToast({
        tone: 'danger',
        title: 'Branch update failed',
        msg: e instanceof Error ? e.message : 'Request failed',
      });
    }
    return;
  }
  if (preferredAction === 'setMembers') {
    let memberUserIds = '';
    try {
      const members = await api.listBranchMembers(b.id);
      memberUserIds = (members.items || [])
        .map((m) => String(m.userId || ''))
        .filter(Boolean)
        .join(', ');
    } catch {
      /* optional prefetch */
    }
    const values = await app.openForm(
      editFormSpecs.branchSetMembers({ memberUserIds }),
    );
    if (!values) return;
    try {
      const userIds = formString(values, 'memberUserIds')
        .split(/[,\n]+/)
        .map((id) => id.trim())
        .filter(Boolean);
      await api.setBranchMembers(b.id, userIds);
      await app.refreshCatalog(['branches']);
      app.pushToast({
        tone: 'success',
        title: 'Branch members updated',
        msg: b.name,
      });
    } catch (e) {
      app.pushToast({
        tone: 'danger',
        title: 'Branch update failed',
        msg: e instanceof Error ? e.message : 'Request failed',
      });
    }
    return;
  }
  const values = await app.openForm(
    editFormSpecs.editBranch({
      name: b.name,
      code: b.code,
      address: b.address,
      city: b.city,
      contact: b.contact,
      notes: b.notes,
      lat: b.lat,
      lng: b.lng,
    }),
  );
  if (!values) return;
  try {
    const latRaw = formString(values, 'lat').trim();
    const lngRaw = formString(values, 'lng').trim();
    const body: Record<string, unknown> = {
      name: formString(values, 'name'),
      code: formString(values, 'code') || undefined,
      address: formString(values, 'address') || undefined,
      city: formString(values, 'city') || undefined,
      contact: formString(values, 'contact') || undefined,
      notes: formString(values, 'notes') || undefined,
    };
    if (latRaw && lngRaw) {
      body.lat = Number(latRaw);
      body.lng = Number(lngRaw);
    }
    await api.patchBranch(b.id, body);
    await app.refreshCatalog(['branches']);
    app.pushToast({ tone: 'success', title: 'Branch updated', msg: b.name });
  } catch (e) {
    app.pushToast({
      tone: 'danger',
      title: 'Branch update failed',
      msg: e instanceof Error ? e.message : 'Request failed',
    });
  }
}

export async function manageRole(
  app: OstoulContextValue,
  r: CustomRole,
  preferredAction?: string,
) {
  if (!(await requireConnected(app))) return;
  if (preferredAction === 'delete') {
    try {
      const ok = await app.confirm({
        title: 'Delete role',
        message: `Delete role “${r.name}”?`,
        confirmLabel: 'Delete',
        danger: true,
      });
      if (!ok) return;
      await api.deleteRole(r.id);
      await app.refreshCatalog(['roles']);
      app.pushToast({ tone: 'success', title: 'Role deleted', msg: r.name });
    } catch (e) {
      app.pushToast({
        tone: 'danger',
        title: 'Role update failed',
        msg: e instanceof Error ? e.message : 'Request failed',
      });
    }
    return;
  }
  const values = await app.openForm(
    editFormSpecs.editRole({
      name: r.name,
      description: r.description,
      permissions: (r.permissions || []).join(', '),
    }),
  );
  if (!values) return;
  try {
    await api.patchRole(r.id, {
      name: formString(values, 'name'),
      description: formString(values, 'description') || undefined,
      permissions: formString(values, 'permissions')
        .split(/[,\n]+/)
        .map((p) => p.trim())
        .filter(Boolean),
    });
    await app.refreshCatalog(['roles']);
    app.pushToast({ tone: 'success', title: 'Role updated', msg: r.name });
  } catch (e) {
    app.pushToast({
      tone: 'danger',
      title: 'Role update failed',
      msg: e instanceof Error ? e.message : 'Request failed',
    });
  }
}

export async function manageMaintenanceVendor(
  app: OstoulContextValue,
  v: MaintenanceVendor,
  preferredAction?: string,
) {
  if (!(await requireConnected(app))) return;
  if (preferredAction === 'delete') {
    try {
      const ok = await app.confirm({
        title: 'Delete vendor',
        message: `Delete vendor “${v.name}”?`,
        confirmLabel: 'Delete',
        danger: true,
      });
      if (!ok) return;
      await api.deleteMaintenanceVendor(v.id);
      await app.refreshCatalog(['maintenanceVendors']);
      app.pushToast({ tone: 'success', title: 'Vendor deleted', msg: v.name });
    } catch (e) {
      app.pushToast({
        tone: 'danger',
        title: 'Vendor update failed',
        msg: e instanceof Error ? e.message : 'Request failed',
      });
    }
    return;
  }
  const values = await app.openForm(
    editFormSpecs.editMaintenanceVendor({
      name: v.name,
      contact: v.contact,
      phone: v.phone,
      email: v.email,
      address: v.address,
      notes: v.notes,
    }),
  );
  if (!values) return;
  try {
    await api.patchMaintenanceVendor(v.id, {
      name: formString(values, 'name'),
      contact: formString(values, 'contact') || undefined,
      phone: formString(values, 'phone') || undefined,
      email: formString(values, 'email') || undefined,
      address: formString(values, 'address') || undefined,
      notes: formString(values, 'notes') || undefined,
    });
    await app.refreshCatalog(['maintenanceVendors']);
    app.pushToast({ tone: 'success', title: 'Vendor updated', msg: v.name });
  } catch (e) {
    app.pushToast({
      tone: 'danger',
      title: 'Vendor update failed',
      msg: e instanceof Error ? e.message : 'Request failed',
    });
  }
}

export async function manageMaintenanceTemplate(
  app: OstoulContextValue,
  t: MaintenanceTemplate,
  preferredAction?: string,
) {
  if (!(await requireConnected(app))) return;
  if (preferredAction === 'delete') {
    try {
      const ok = await app.confirm({
        title: 'Delete template',
        message: `Delete template “${t.name}”?`,
        confirmLabel: 'Delete',
        danger: true,
      });
      if (!ok) return;
      await api.deleteMaintenanceTemplate(t.id);
      await app.refreshCatalog(['maintenanceTemplates']);
      app.pushToast({ tone: 'success', title: 'Template deleted', msg: t.name });
    } catch (e) {
      app.pushToast({
        tone: 'danger',
        title: 'Template update failed',
        msg: e instanceof Error ? e.message : 'Request failed',
      });
    }
    return;
  }
  if (preferredAction === 'enrollHours') {
    const values = await app.openForm({
      id: 'enroll-hour-schedule',
      title: `Hour schedule · ${t.name}`,
      submitLabel: 'Enroll',
      fields: [
        {
          key: 'vehicleId',
          label: 'Vehicle',
          type: 'entity',
          entity: 'vehicleId',
          required: true,
        },
        {
          key: 'nextDueHours',
          label: 'Next due (engine hours)',
          type: 'number',
          required: false,
        },
      ],
    });
    if (!values) return;
    try {
      const nextRaw = formString(values, 'nextDueHours');
      await api.createMaintenanceHourSchedule({
        vehicleId: formString(values, 'vehicleId'),
        templateId: t.id,
        nextDueHours: nextRaw ? Number(nextRaw) : undefined,
      });
      app.pushToast({
        tone: 'success',
        title: 'Hour schedule enrolled',
        msg: t.name,
      });
    } catch (e) {
      app.pushToast({
        tone: 'danger',
        title: 'Hour schedule failed',
        msg: e instanceof Error ? e.message : 'Request failed',
      });
    }
    return;
  }
  const values = await app.openForm(
    editFormSpecs.editMaintenanceTemplate({
      name: t.name,
      serviceType: t.serviceType,
      priority: t.priority,
      intervalDays: String(t.intervalDays || ''),
      intervalKm: String(t.intervalKm || ''),
      intervalHours: String(t.intervalHours || ''),
      defaultVendorId: t.defaultVendorId,
      notes: t.notes,
      active: t.active,
    }),
  );
  if (!values) return;
  try {
    if (preferredAction === 'materialize') {
      await api.materializeMaintenanceTemplate(t.id, {
        vehiclePlate: formString(values, 'vehiclePlate'),
        due: formString(values, 'due'),
        assignee: formString(values, 'assignee') || undefined,
      });
      await app.refreshCatalog(['maintenanceTemplates', 'maintenance']);
      app.pushToast({
        tone: 'success',
        title: 'Work order created',
        msg: formString(values, 'vehiclePlate') || t.name,
      });
      return;
    }
    await api.patchMaintenanceTemplate(t.id, {
      name: formString(values, 'name'),
      serviceType: formString(values, 'serviceType') || undefined,
      priority: formString(values, 'priority') || undefined,
      intervalDays: formString(values, 'intervalDays')
        ? Number(formString(values, 'intervalDays'))
        : undefined,
      intervalKm: formString(values, 'intervalKm')
        ? Number(formString(values, 'intervalKm'))
        : undefined,
      intervalHours: formString(values, 'intervalHours')
        ? Number(formString(values, 'intervalHours'))
        : undefined,
      defaultVendorId: formString(values, 'defaultVendorId') || undefined,
      notes: formString(values, 'notes') || undefined,
      active: formString(values, 'active') !== 'false',
    });
    await app.refreshCatalog(['maintenanceTemplates']);
    app.pushToast({ tone: 'success', title: 'Template updated', msg: t.name });
  } catch (e) {
    app.pushToast({
      tone: 'danger',
      title: 'Template update failed',
      msg: e instanceof Error ? e.message : 'Request failed',
    });
  }
}

export async function uploadComplianceForEntity(
  app: OstoulContextValue,
  opts: {
    entityType: 'vehicle' | 'driver' | 'asset';
    entity: string;
    entityId?: string;
  },
) {
  if (!(await requireConnected(app))) return;
  const body = await app.openForm(
    editFormSpecs.uploadComplianceDocument({
      entityType: opts.entityType,
      entity: opts.entity,
      entityId: opts.entityId,
      locked: true,
    }),
  );
  if (!body) return;
  try {
    const file = formFile(body, 'file');
    if (!file) throw new Error('Document file is required.');
    await api.uploadComplianceDocument({
      entityType: formString(body, 'entityType') || opts.entityType,
      entity: formString(body, 'entity') || opts.entity,
      entityId: formString(body, 'entityId') || opts.entityId || undefined,
      doc: formString(body, 'doc'),
      expiry: formString(body, 'expiry') || undefined,
      file,
    });
    await app.refreshCatalog(['complianceDocs']);
    app.pushToast({
      tone: 'success',
      title: 'Document uploaded',
      msg: formString(body, 'doc') || opts.entity,
    });
  } catch (e) {
    app.pushToast({
      tone: 'danger',
      title: 'Upload failed',
      msg: e instanceof Error ? e.message : 'Request failed',
    });
  }
}

export async function uploadDriverProfileDocument(
  app: OstoulContextValue,
  driverId: string,
  driverName?: string,
): Promise<boolean> {
  if (!(await requireConnected(app))) return false;
  if (!(app.entitlements || []).includes('driver_compliance')) {
    app.pushToast({
      tone: 'warning',
      title: 'Plan required',
      msg: 'Driver profile documents need the driver_compliance entitlement.',
    });
    return false;
  }
  const body = await app.openForm(
    editFormSpecs.uploadDriverProfileDocument({ driverName }),
  );
  if (!body) return false;
  try {
    const file = formFile(body, 'file');
    if (!file) throw new Error('Document file is required.');
    await api.uploadDriverDocument(driverId, {
      kind: formString(body, 'kind') || 'other',
      label: formString(body, 'label'),
      expiry: formString(body, 'expiry') || undefined,
      notes: formString(body, 'notes') || undefined,
      file,
    });
    app.pushToast({
      tone: 'success',
      title: 'Profile document uploaded',
      msg: formString(body, 'label') || driverName || driverId,
    });
    return true;
  } catch (e) {
    app.pushToast({
      tone: 'danger',
      title: 'Upload failed',
      msg: e instanceof Error ? e.message : 'Request failed',
    });
    return false;
  }
}

export async function manageComplianceDocType(
  app: OstoulContextValue,
  d: ComplianceDocType,
  preferredAction?: string,
) {
  if (!(await requireConnected(app))) return;
  if (preferredAction === 'delete') {
    try {
      const ok = await app.confirm({
        title: 'Delete document type',
        message: `Delete type “${d.name}”?`,
        confirmLabel: 'Delete',
        danger: true,
      });
      if (!ok) return;
      await api.deleteComplianceDocType(d.id);
      await app.refreshCatalog(['complianceDocTypes']);
      app.pushToast({ tone: 'success', title: 'Doc type deleted', msg: d.name });
    } catch (e) {
      app.pushToast({
        tone: 'danger',
        title: 'Doc type update failed',
        msg: e instanceof Error ? e.message : 'Request failed',
      });
    }
    return;
  }
  const values = await app.openForm(
    editFormSpecs.editComplianceDocType({
      name: d.name,
      entityType: d.entityType,
      required: d.required,
      notes: d.notes,
    }),
  );
  if (!values) return;
  try {
    await api.patchComplianceDocType(d.id, {
      name: formString(values, 'name'),
      entityType: formString(values, 'entityType') || undefined,
      required: formString(values, 'required') === 'true',
      notes: formString(values, 'notes') || undefined,
    });
    await app.refreshCatalog(['complianceDocTypes']);
    app.pushToast({ tone: 'success', title: 'Doc type updated', msg: d.name });
  } catch (e) {
    app.pushToast({
      tone: 'danger',
      title: 'Doc type update failed',
      msg: e instanceof Error ? e.message : 'Request failed',
    });
  }
}

export async function manageMaintenanceReminders(
  app: OstoulContextValue,
  s: MaintenanceReminderSettings,
) {
  if (!(await requireConnected(app))) return;
  const values = await app.openForm(
    editFormSpecs.editMaintenanceReminders({
      daysBefore: String(s.daysBefore ?? 7),
      recipients: (s.recipients || []).join(', '),
      active: s.active,
    }),
  );
  if (!values) return;
  try {
    await api.patchMaintenanceReminderSettings({
      daysBefore: Number(formString(values, 'daysBefore') || 7),
      recipients: formString(values, 'recipients')
        .split(/[,\n]+/)
        .map((p) => p.trim())
        .filter(Boolean),
      active: formString(values, 'active') !== 'false',
    });
    await app.refreshCatalog(['maintenanceReminders']);
    app.pushToast({ tone: 'success', title: 'Reminders updated' });
  } catch (e) {
    app.pushToast({
      tone: 'danger',
      title: 'Reminders update failed',
      msg: e instanceof Error ? e.message : 'Request failed',
    });
  }
}

export async function manageDriverReminders(
  app: OstoulContextValue,
  s: DriverReminderSettings,
) {
  if (!(await requireConnected(app))) return;
  const values = await app.openForm(
    editFormSpecs.editDriverReminders({
      daysBefore: String(s.daysBefore ?? 7),
      recipients: (s.recipients || []).join(', '),
      active: s.active,
    }),
  );
  if (!values) return;
  try {
    await api.patchDriverReminderSettings({
      daysBefore: Number(formString(values, 'daysBefore') || 7),
      recipients: formString(values, 'recipients')
        .split(/[,\n]+/)
        .map((p) => p.trim())
        .filter(Boolean),
      active: formString(values, 'active') !== 'false',
    });
    await app.refreshCatalog(['driverReminders']);
    app.pushToast({ tone: 'success', title: 'Expiry reminders updated' });
  } catch (e) {
    app.pushToast({
      tone: 'danger',
      title: 'Reminders update failed',
      msg: e instanceof Error ? e.message : 'Request failed',
    });
  }
}

export async function manageSchoolSettings(
  app: OstoulContextValue,
  s: SchoolTenantSettings,
) {
  if (!(await requireConnected(app))) return;
  if (!(app.entitlements || []).includes('school_transport')) {
    app.pushToast({
      tone: 'danger',
      title: 'Plan required',
      msg: 'School transport requires Professional+.',
    });
    return;
  }
  const values = await app.openForm(
    editFormSpecs.editSchoolSettings({
      positionSource: s.positionSource || 'hybrid',
      precisionM: String(s.precisionM ?? 50),
      shareMedicalWithDriver: s.shareMedicalWithDriver,
      autoBoard: s.autoBoard,
      corridorRadiusM: String(s.corridorRadiusM ?? 200),
      arrivalImminentM: String(s.arrivalImminentM ?? 500),
      notifyParentOnDeviation: s.notifyParentOnDeviation,
    }),
  );
  if (!values) return;
  try {
    await api.patchSchoolSettings({
      positionSource: formString(values, 'positionSource') || 'hybrid',
      precisionM: Number(formString(values, 'precisionM') || 50),
      shareMedicalWithDriver:
        formString(values, 'shareMedicalWithDriver') === 'true',
      autoBoard: formString(values, 'autoBoard') === 'true',
      corridorRadiusM: Number(formString(values, 'corridorRadiusM') || 200),
      arrivalImminentM: Number(formString(values, 'arrivalImminentM') || 500),
      notifyParentOnDeviation:
        formString(values, 'notifyParentOnDeviation') === 'true',
    });
    await app.refreshCatalog(['schoolSettings', 'schoolRuns', 'schoolSafety']);
    app.pushToast({ tone: 'success', title: 'Transport settings updated' });
  } catch (e) {
    app.pushToast({
      tone: 'danger',
      title: 'Settings update failed',
      msg: e instanceof Error ? e.message : 'Request failed',
    });
  }
}

export async function manageRentalBlock(
  app: OstoulContextValue,
  block: RentalVehicleBlock,
  mode: 'edit' | 'delete' = 'edit',
) {
  if (!(await requireConnected(app))) return;
  if (!(app.entitlements || []).includes('rental')) {
    app.pushToast({
      tone: 'danger',
      title: 'Plan required',
      msg: 'Vehicle rental requires Professional+.',
    });
    return;
  }
  if (block.agreementId) {
    app.pushToast({
      tone: 'info',
      title: 'Agreement block',
      msg: 'Reserved/out windows are managed from the rental agreement.',
    });
    return;
  }
  if (mode === 'delete') {
    const ok = await app.confirm({
      title: 'Delete block',
      message: 'Remove this availability block?',
      confirmLabel: 'Delete',
      danger: true,
    });
    if (!ok) return;
    try {
      await api.deleteRentalBlock(block.id);
      await app.refreshCatalog(['rentalAvailability']);
      app.pushToast({ tone: 'success', title: 'Block deleted' });
    } catch (e) {
      app.pushToast({
        tone: 'danger',
        title: 'Delete failed',
        msg: e instanceof Error ? e.message : 'Request failed',
      });
    }
    return;
  }
  const values = await app.openForm(
    editFormSpecs.editRentalBlock({
      vehicleId: block.vehicleId,
      kind: block.kind,
      startAt: block.startAt,
      endAt: block.endAt,
      notes: block.notes,
    }),
  );
  if (!values) return;
  try {
    await api.patchRentalBlock(block.id, {
      vehicleId: formString(values, 'vehicleId') || undefined,
      kind: formString(values, 'kind') || undefined,
      startAt: formString(values, 'startAt')
        ? datetimeLocalToRFC3339(formString(values, 'startAt'))
        : undefined,
      endAt: formString(values, 'endAt')
        ? datetimeLocalToRFC3339(formString(values, 'endAt'))
        : undefined,
      notes: formString(values, 'notes') || undefined,
    });
    await app.refreshCatalog(['rentalAvailability']);
    app.pushToast({ tone: 'success', title: 'Block updated' });
  } catch (e) {
    app.pushToast({
      tone: 'danger',
      title: 'Update failed',
      msg: e instanceof Error ? e.message : 'Request failed',
    });
  }
}

export async function manageSchoolCalendarException(
  app: OstoulContextValue,
  ex: SchoolCalendarException,
  mode: 'edit' | 'delete' = 'edit',
) {
  if (!(await requireConnected(app))) return;
  if (!(app.entitlements || []).includes('school_transport')) {
    app.pushToast({
      tone: 'danger',
      title: 'Plan required',
      msg: 'School transport requires Professional+.',
    });
    return;
  }
  if (mode === 'delete') {
    const ok = await app.confirm({
      title: 'Delete exception',
      message: `Remove calendar exception for ${ex.date}?`,
      confirmLabel: 'Delete',
    });
    if (!ok) return;
    try {
      await api.deleteSchoolCalendarException(ex.id);
      await app.refreshCatalog(['schoolCalendar']);
      app.pushToast({ tone: 'success', title: 'Exception deleted' });
    } catch (e) {
      app.pushToast({
        tone: 'danger',
        title: 'Delete failed',
        msg: e instanceof Error ? e.message : 'Request failed',
      });
    }
    return;
  }
  const values = await app.openForm(
    editFormSpecs.editSchoolCalendarException({
      date: ex.date,
      kind: ex.kind,
      routeId: ex.routeId,
      altRouteId: ex.altRouteId,
      name: ex.name,
      notes: ex.notes,
    }),
  );
  if (!values) return;
  try {
    await api.updateSchoolCalendarException(ex.id, {
      date: formString(values, 'date') || undefined,
      kind: formString(values, 'kind') || undefined,
      routeId: formString(values, 'routeId') || '',
      altRouteId: formString(values, 'altRouteId') || '',
      name: formString(values, 'name') || undefined,
      notes: formString(values, 'notes') || undefined,
    });
    await app.refreshCatalog(['schoolCalendar']);
    app.pushToast({ tone: 'success', title: 'Exception updated' });
  } catch (e) {
    app.pushToast({
      tone: 'danger',
      title: 'Update failed',
      msg: e instanceof Error ? e.message : 'Request failed',
    });
  }
}

export async function manageRetention(
  app: OstoulContextValue,
  s: RetentionSettings,
) {
  if (!(await requireConnected(app))) return;
  const values = await app.openForm(
    editFormSpecs.editRetention({
      retentionDays: String(s.retentionDays ?? 90),
      legalHold: s.legalHold,
    }),
  );
  if (!values) return;
  try {
    await api.patchRetentionSettings({
      retentionDays: Number(formString(values, 'retentionDays') || 90),
      legalHold: formString(values, 'legalHold') === 'true',
    });
    await app.refreshCatalog(['retention']);
    app.pushToast({ tone: 'success', title: 'Retention settings updated' });
  } catch (e) {
    app.pushToast({
      tone: 'danger',
      title: 'Retention update failed',
      msg: e instanceof Error ? e.message : 'Request failed',
    });
  }
}

export async function restoreVehicleRow(
  app: OstoulContextValue,
  vehicleId: string,
  plate: string,
) {
  if (!(await requireConnected(app))) return;
  const ok = await app.confirm({
    title: 'Restore vehicle',
    message: `Restore ${plate} from soft-delete?`,
    confirmLabel: 'Restore',
  });
  if (!ok) return;
  try {
    await api.restoreVehicle(vehicleId);
    await app.refreshVehicles();
    app.pushToast({ tone: 'success', title: 'Vehicle restored', msg: plate });
  } catch (e) {
    app.pushToast({
      tone: 'danger',
      title: 'Restore failed',
      msg: e instanceof Error ? e.message : 'Request failed',
    });
  }
}

export async function manageDriverTraining(
  app: OstoulContextValue,
  t: DriverTraining,
  preferredAction?: string,
) {
  if (!(await requireConnected(app))) return;
  if (preferredAction === 'delete') {
    try {
      const ok = await app.confirm({
        title: 'Delete training',
        message: `Delete training “${t.courseName}”?`,
        confirmLabel: 'Delete',
        danger: true,
      });
      if (!ok) return;
      await api.deleteDriverTraining(t.driverId, t.id);
      await app.refreshCatalog(['driverTraining']);
      app.pushToast({
        tone: 'success',
        title: 'Training deleted',
        msg: t.courseName,
      });
    } catch (e) {
      app.pushToast({
        tone: 'danger',
        title: 'Training update failed',
        msg: e instanceof Error ? e.message : 'Request failed',
      });
    }
    return;
  }
  const values = await app.openForm(
    editFormSpecs.editDriverTraining({
      courseName: t.courseName,
      provider: t.provider,
      completedAt: t.completedAt,
      expiresAt: t.expiresAt,
      notes: t.notes,
    }),
  );
  if (!values) return;
  try {
    await api.patchDriverTraining(t.driverId, t.id, {
      courseName: formString(values, 'courseName'),
      provider: formString(values, 'provider') || undefined,
      completedAt: formString(values, 'completedAt') || undefined,
      expiresAt: formString(values, 'expiresAt') || undefined,
      notes: formString(values, 'notes') || undefined,
    });
    await app.refreshCatalog(['driverTraining']);
    app.pushToast({
      tone: 'success',
      title: 'Training updated',
      msg: t.courseName,
    });
  } catch (e) {
    app.pushToast({
      tone: 'danger',
      title: 'Training update failed',
      msg: e instanceof Error ? e.message : 'Request failed',
    });
  }
}

export async function manageDriverIncident(
  app: OstoulContextValue,
  i: DriverIncident,
  preferredAction?: string,
) {
  if (!(await requireConnected(app))) return;
  if (preferredAction === 'delete') {
    try {
      const ok = await app.confirm({
        title: 'Delete incident',
        message: `Delete incident “${i.category}”?`,
        confirmLabel: 'Delete',
        danger: true,
      });
      if (!ok) return;
      await api.deleteDriverIncident(i.driverId, i.id);
      await app.refreshCatalog(['driverIncidents']);
      app.pushToast({
        tone: 'success',
        title: 'Incident deleted',
        msg: i.category,
      });
    } catch (e) {
      app.pushToast({
        tone: 'danger',
        title: 'Incident update failed',
        msg: e instanceof Error ? e.message : 'Request failed',
      });
    }
    return;
  }
  const values = await app.openForm(
    editFormSpecs.editDriverIncident({
      occurredAt: i.occurredAt,
      severity: i.severity,
      category: i.category,
      description: i.description,
      status: i.status,
    }),
  );
  if (!values) return;
  try {
    await api.patchDriverIncident(i.driverId, i.id, {
      occurredAt: formString(values, 'occurredAt') || undefined,
      severity: formString(values, 'severity') || undefined,
      category: formString(values, 'category'),
      description: formString(values, 'description') || undefined,
      status: formString(values, 'status') || undefined,
    });
    await app.refreshCatalog(['driverIncidents']);
    app.pushToast({
      tone: 'success',
      title: 'Incident updated',
      msg: i.category,
    });
  } catch (e) {
    app.pushToast({
      tone: 'danger',
      title: 'Incident update failed',
      msg: e instanceof Error ? e.message : 'Request failed',
    });
  }
}

export async function manageJobTemplate(
  app: OstoulContextValue,
  t: JobTemplate,
  preferredAction?: string,
) {
  if (!(await requireConnected(app))) return;
  if (preferredAction === 'delete') {
    try {
      const ok = await app.confirm({
        title: 'Delete template',
        message: `Delete template “${t.name}”?`,
        confirmLabel: 'Delete',
        danger: true,
      });
      if (!ok) return;
      await api.deleteJobTemplate(t.id);
      await app.refreshCatalog(['jobTemplates']);
      app.pushToast({ tone: 'success', title: 'Template deleted', msg: t.name });
    } catch (e) {
      app.pushToast({
        tone: 'danger',
        title: 'Template update failed',
        msg: e instanceof Error ? e.message : 'Request failed',
      });
    }
    return;
  }
  if (preferredAction === 'materialize') {
    const values = await app.openForm({
      id: 'materialize-job-template',
      title: 'Create job from template',
      description: t.name,
      submitLabel: 'Create job',
      fields: [
        {
          key: 'reference',
          label: 'Reference',
          required: false,
          defaultValue: '',
        },
        {
          key: 'vehicleId',
          label: 'Vehicle',
          type: 'entity',
          entity: 'vehicleId',
          required: false,
          defaultValue: '',
        },
        {
          key: 'driverId',
          label: 'Driver',
          type: 'entity',
          entity: 'driverId',
          required: false,
          defaultValue: '',
        },
      ],
    });
    if (!values) return;
    try {
      const body: Record<string, unknown> = {};
      if (formString(values, 'reference').trim()) {
        body.reference = formString(values, 'reference').trim();
      }
      if (formString(values, 'vehicleId').trim()) {
        body.vehicleId = formString(values, 'vehicleId').trim();
      }
      if (formString(values, 'driverId').trim()) {
        body.driverId = formString(values, 'driverId').trim();
      }
      const job = await api.materializeJobTemplate(t.id, body);
      await app.refreshCatalog(['jobTemplates']);
      app.pushToast({
        tone: 'success',
        title: 'Job created',
        msg: String(job.reference || job.id || t.name),
      });
    } catch (e) {
      app.pushToast({
        tone: 'danger',
        title: 'Materialize failed',
        msg: e instanceof Error ? e.message : 'Request failed',
      });
    }
    return;
  }

  // Default: full-page multi-stop editor (COMP-10c)
  app.goDetail('jobTemplateEditor', { id: t.id, crumb: t.name || t.id });
}

export async function manageJobSchedule(
  app: OstoulContextValue,
  s: JobSchedule,
  preferredAction?: string,
) {
  if (!(await requireConnected(app))) return;
  if (preferredAction === 'delete') {
    try {
      const ok = await app.confirm({
        title: 'Delete schedule',
        message: `Delete schedule “${s.name || s.id}”?`,
        confirmLabel: 'Delete',
        danger: true,
      });
      if (!ok) return;
      await api.deleteJobSchedule(s.id);
      await app.refreshCatalog(['jobSchedules']);
      app.pushToast({
        tone: 'success',
        title: 'Schedule deleted',
        msg: s.name || s.id,
      });
    } catch (e) {
      app.pushToast({
        tone: 'danger',
        title: 'Schedule update failed',
        msg: e instanceof Error ? e.message : 'Request failed',
      });
    }
    return;
  }
  const values = await app.openForm(
    editFormSpecs.editJobSchedule({
      name: s.name,
      intervalDays: String(s.intervalDays || 7),
      nextRunAt: s.nextRunAt,
      active: s.active,
    }),
  );
  if (!values) return;
  try {
    await api.patchJobSchedule(s.id, {
      name: formString(values, 'name') || undefined,
      intervalDays: formString(values, 'intervalDays')
        ? Number(formString(values, 'intervalDays'))
        : undefined,
      nextRunAt: formString(values, 'nextRunAt')
        ? datetimeLocalToRFC3339(formString(values, 'nextRunAt'))
        : undefined,
      active: formString(values, 'active') !== 'false',
    });
    await app.refreshCatalog(['jobSchedules']);
    app.pushToast({
      tone: 'success',
      title: 'Schedule updated',
      msg: s.name || s.id,
    });
  } catch (e) {
    app.pushToast({
      tone: 'danger',
      title: 'Schedule update failed',
      msg: e instanceof Error ? e.message : 'Request failed',
    });
  }
}

export async function manageJobFailureReason(
  app: OstoulContextValue,
  f: JobFailureReason,
  preferredAction?: string,
) {
  if (!(await requireConnected(app))) return;
  if (preferredAction === 'delete') {
    try {
      const ok = await app.confirm({
        title: 'Delete failure reason',
        message: `Delete reason “${f.code}”?`,
        confirmLabel: 'Delete',
        danger: true,
      });
      if (!ok) return;
      await api.deleteJobFailureReason(f.id);
      await app.refreshCatalog(['jobFailureReasons']);
      app.pushToast({ tone: 'success', title: 'Reason deleted', msg: f.code });
    } catch (e) {
      app.pushToast({
        tone: 'danger',
        title: 'Reason update failed',
        msg: e instanceof Error ? e.message : 'Request failed',
      });
    }
    return;
  }
  const values = await app.openForm(
    editFormSpecs.editJobFailureReason({
      code: f.code,
      label: f.label,
      active: f.active,
    }),
  );
  if (!values) return;
  try {
    await api.patchJobFailureReason(f.id, {
      code: formString(values, 'code'),
      label: formString(values, 'label'),
      active: formString(values, 'active') !== 'false',
    });
    await app.refreshCatalog(['jobFailureReasons']);
    app.pushToast({ tone: 'success', title: 'Reason updated', msg: f.code });
  } catch (e) {
    app.pushToast({
      tone: 'danger',
      title: 'Reason update failed',
      msg: e instanceof Error ? e.message : 'Request failed',
    });
  }
}
