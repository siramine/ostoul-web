import type { OstoulContextValue } from './OstoulProvider';
import { api } from '../lib/api/client';
import { editFormSpecs } from '../lib/forms/specs';
import { dateInputToRFC3339, datetimeLocalToRFC3339 } from '../lib/forms/dates';
import { formFile, formString } from '../lib/forms/types';
import { parseMapStopsValue } from '../components/overlays/MapStopsField';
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
  RmaCase,
  SupportTicket,
  VehicleClass,
  VehicleGroup,
  Webhook,
} from '../data/domains';
import type { User, WorkOrder } from '../data/types';

async function requireConnected(app: OstoulContextValue): Promise<boolean> {
  if (app.apiConnected) return true;
  app.pushToast({
    tone: 'danger',
    title: 'API unavailable',
    msg: 'Connect to the API to continue.',
  });
  return false;
}

export async function manageAsset(app: OstoulContextValue, a: Asset) {
  if (!(await requireConnected(app))) return;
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
  const action = formString(values, 'action') || 'save';
  try {
    if (action === 'delete') {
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
      return;
    }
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

export async function manageClass(app: OstoulContextValue, c: VehicleClass) {
  if (!(await requireConnected(app))) return;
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
    if (formString(values, 'action') === 'delete') {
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
      return;
    }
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

export async function manageGroup(app: OstoulContextValue, g: VehicleGroup) {
  if (!(await requireConnected(app))) return;
  const values = await app.openForm(
    editFormSpecs.editGroup({
      name: g.name,
      manager: g.manager,
      region: g.region,
    }),
  );
  if (!values) return;
  try {
    if (formString(values, 'action') === 'delete') {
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
      return;
    }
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

export async function manageWebhook(app: OstoulContextValue, w: Webhook) {
  if (!(await requireConnected(app))) return;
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
    if (formString(values, 'action') === 'delete') {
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
      return;
    }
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

export async function manageModel(app: OstoulContextValue, m: DeviceModel) {
  if (!(await requireConnected(app))) return;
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
    if (formString(values, 'action') === 'delete') {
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
      return;
    }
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

export async function manageFlag(app: OstoulContextValue, f: FeatureFlag) {
  if (!(await requireConnected(app))) return;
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
    if (formString(values, 'action') === 'delete') {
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
      return;
    }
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

export async function manageWorkOrder(app: OstoulContextValue, w: WorkOrder) {
  if (!(await requireConnected(app))) return;
  const values = await app.openForm(
    editFormSpecs.editWorkOrder({
      status: w.status,
      priority: w.priority,
      assignee: w.assignee,
    }),
  );
  if (!values) return;
  const action = formString(values, 'action') || 'save';
  try {
    if (action === 'addLine') {
      await api.addWorkOrderLine(w.id, {
        kind: formString(values, 'lineKind') || 'parts',
        description: formString(values, 'lineDescription'),
        quantity: Number(formString(values, 'lineQuantity') || 1),
        unitCost: Number(formString(values, 'lineUnitCost') || 0),
        currency: formString(values, 'lineCurrency') || 'MAD',
      });
    } else if (action === 'submitApproval') {
      await api.submitWorkOrderApproval(w.id);
    } else if (action === 'approve') {
      await api.approveWorkOrder(w.id);
    } else if (action === 'reject') {
      await api.rejectWorkOrder(w.id);
    } else if (action === 'addAttachment') {
      await api.addWorkOrderAttachment(w.id, {
        storageKey: formString(values, 'attachmentStorageKey'),
        originalName: formString(values, 'attachmentName'),
        kind: formString(values, 'attachmentKind') || 'invoice',
        sizeBytes: 0,
      });
    } else {
      await api.updateWorkOrder(w.id, {
        status: formString(values, 'status'),
        priority: formString(values, 'priority'),
        assignee: formString(values, 'assignee'),
      });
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
) {
  if (!(await requireConnected(app))) return;
  const values = await app.openForm(
    editFormSpecs.editInventoryItem({
      notes: it.notes,
      status: it.status,
      reservedFor: it.reservedFor,
      vehicleId: it.vehicleId,
      deviceId: it.deviceId,
    }),
  );
  if (!values) return;
  const action = formString(values, 'action') || 'save';
  try {
    if (action === 'reserve') {
      await api.reserveHardwareStockItem(it.id, {
        reservedFor: formString(values, 'reservedFor') || undefined,
      });
    } else if (action === 'assign') {
      await api.assignHardwareStockItem(it.id, {
        vehicleId: formString(values, 'vehicleId'),
        deviceId: formString(values, 'deviceId') || undefined,
      });
    } else if (action === 'return') {
      await api.returnHardwareStockItem(it.id);
    } else if (action === 'retire') {
      await api.retireHardwareStockItem(it.id);
    } else {
      await api.updateHardwareStockItem(it.id, {
        notes: formString(values, 'notes') || undefined,
      });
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
      dailyCents: Number(formString(values, 'dailyCents') || 0),
      hourlyCents: Number(formString(values, 'hourlyCents') || 0),
      perKmCents: Number(formString(values, 'perKmCents') || 0),
      overtimeCents: Number(formString(values, 'overtimeCents') || 0),
      excessKmCents: Number(formString(values, 'excessKmCents') || 0),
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
) {
  if (!(await requireConnected(app))) return;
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
      const currency = String(items[0]?.currency || a.currency || 'MAD');
      chargeSummary = items
        .slice(0, 10)
        .map((c) => {
          const kind = String(c.kind || 'charge');
          const label = String(c.label || '');
          const amt = (Number(c.amountCents || 0) / 100).toFixed(2);
          return `${kind}${label ? ` (${label})` : ''}: ${amt} ${currency}`;
        })
        .join('\n');
      if (items.length > 10) chargeSummary += `\n… +${items.length - 10} more`;
      chargeSummary += `\n— total ${(total / 100).toFixed(2)} ${currency} (draft)`;
    } else {
      chargeSummary = '(none — use Recompute charges)';
    }
  } catch {
    chargeSummary = '(unavailable)';
  }
  const values = await app.openForm(
    editFormSpecs.editRentalAgreement({
      status: a.status,
      vehicleId: a.vehicleId,
      ratePlanId: a.ratePlanId,
      startAt: a.startAt,
      endAt: a.endAt,
      mileageLimitKm: a.mileageLimitKm,
      overdueGraceMinutes: a.overdueGraceMinutes,
      geofenceIds: (a.geofenceIds || []).join(', '),
      breaches: breachSummary,
      charges: chargeSummary,
      notes: a.notes,
    }),
  );
  if (!values) return;
  const action = formString(values, 'action') || 'save';
  try {
    if (action === 'reserve') await api.reserveRentalAgreement(a.id);
    else if (action === 'activate') await api.activateRentalAgreement(a.id);
    else if (action === 'cancel') await api.cancelRentalAgreement(a.id);
    else if (action === 'close') await api.closeRentalAgreement(a.id);
    else if (action === 'checkout') {
      const odo = formString(values, 'odoKm');
      await api.checkoutRentalAgreement(a.id, {
        odoKm: odo ? Number(odo) : undefined,
        fuelLevel: formString(values, 'fuelLevel') || undefined,
        notes: formString(values, 'notes') || undefined,
      });
    } else if (action === 'return') {
      const odo = formString(values, 'odoKm');
      await api.returnRentalAgreement(a.id, {
        odoKm: odo ? Number(odo) : undefined,
        fuelLevel: formString(values, 'fuelLevel') || undefined,
        notes: formString(values, 'notes') || undefined,
      });
    } else if (action === 'extend') {
      const endAt = formString(values, 'endAt');
      if (!endAt) throw new Error('endAt required to extend');
      await api.extendRentalAgreement(a.id, {
        endAt: datetimeLocalToRFC3339(endAt),
      });
    } else if (action === 'damage') {
      const label = formString(values, 'damageLabel') || 'Damage';
      const cents = Number(formString(values, 'damageCents') || 0);
      await api.createRentalDamage(a.id, {
        notes: formString(values, 'notes') || undefined,
        costLines: cents ? [{ label, amountCents: cents }] : [],
      });
    } else if (action === 'setLimits') {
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
    } else if (action === 'recomputeCharges') {
      await api.recomputeRentalCharges(a.id);
    } else if (action === 'declareStolen') {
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
      const caseNotes = policeRef ? notes.split('|').slice(1).join('|').trim() : notes;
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
    } else if (action === 'requestImmobilize') {
      const reason = formString(values, 'immobilizeReason');
      if (!reason) throw new Error('immobilize reason required');
      if (!a.vehicleId) throw new Error('agreement has no vehicle');
      const ok = await requestImmobilize(app, {
        vehicleId: a.vehicleId,
        reason,
        agreementId: a.id,
      });
      if (!ok) return;
      await app.refreshCatalog([
        'rentalAgreements',
        'rentalAvailability',
        'rentalOverdue',
        'rentalUtilization',
        'rentalStolen',
        'immobilizeRequests',
      ]);
      return;
    } else {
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
    }
    await app.refreshCatalog([
      'rentalAgreements',
      'rentalAvailability',
      'rentalOverdue',
      'rentalUtilization',
      'rentalStolen',
      'immobilizeRequests',
    ]);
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
  const values = await app.openForm(
    editFormSpecs.editImmobilizeRequest({
      status: req.status,
      vehicleId: req.vehicleId,
      reason: req.reason,
      agreementId: req.agreementId,
    }),
  );
  if (!values) return;
  const action = formString(values, 'action') || 'approve';
  try {
    if (action === 'approve') {
      const ok = await app.confirm({
        title: 'Approve immobilize',
        message: `${IMMOBILIZE_SPEED_GATE_MESSAGE}\n\nApprove request ${req.id} for vehicle ${req.vehicleId}?`,
        confirmLabel: 'Approve',
        danger: true,
      });
      if (!ok) return;
      await api.approveImmobilizeRequest(req.id);
    } else if (action === 'reject') {
      await api.rejectImmobilizeRequest(req.id, {
        reason: formString(values, 'rejectReason') || undefined,
      });
    } else if (action === 'restore') {
      const ok = await app.confirm({
        title: 'Restore mobility',
        message: `Restore mobility for vehicle ${req.vehicleId}? This queues a live Traccar engineResume command.`,
        confirmLabel: 'Restore',
        danger: true,
      });
      if (!ok) return;
      await api.restoreImmobilizeRequest(req.id);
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
  const values = await app.openForm(
    editFormSpecs.editStolenCase({
      status: c.status,
      agreementId: c.agreementId,
      vehicleId: c.vehicleId,
      customerId: c.customerId,
      policeRef: c.policeRef,
      notes: c.notes,
      immobilizeRequestId: c.immobilizeRequestId,
      immobilizeSkippedReason: c.immobilizeSkippedReason,
      resolution: c.resolution,
    }),
  );
  if (!values) return;
  const action = formString(values, 'action') || 'view';
  try {
    if (action === 'resolve') {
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
    } else if (action === 'requestImmobilize') {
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

export async function manageRma(app: OstoulContextValue, c: RmaCase) {
  if (!(await requireConnected(app))) return;
  const values = await app.openForm(
    editFormSpecs.editRma({
      status: c.status,
      notes: c.notes,
      replacementDeviceId: c.replacementDeviceId,
    }),
  );
  if (!values) return;
  const action = formString(values, 'action') || 'save';
  try {
    if (action === 'approve') await api.approveRma(c.id);
    else if (action === 'reject') await api.rejectRma(c.id);
    else if (action === 'replace') {
      await api.replaceRma(c.id, {
        replacementDeviceId: formString(values, 'replacementDeviceId'),
      });
    } else if (action === 'close') await api.closeRma(c.id);
    else {
      await api.updateRma(c.id, {
        notes: formString(values, 'notes') || undefined,
      });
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

export async function manageTicket(app: OstoulContextValue, t: SupportTicket) {
  if (!(await requireConnected(app))) return;
  const values = await app.openForm(
    editFormSpecs.editTicket({
      status: t.status,
      severity: t.severity,
      assigneeUserId: t.assigneeUserId,
    }),
  );
  if (!values) return;
  const action = formString(values, 'action') || 'save';
  try {
    if (action === 'note') {
      await api.addSupportTicketNote(t.id, {
        body: formString(values, 'note'),
        internal: true,
      });
    } else if (action === 'resolve') {
      await api.resolveSupportTicket(t.id);
    } else if (action === 'close') {
      await api.closeSupportTicket(t.id);
    } else {
      await api.updateSupportTicket(t.id, {
        status: formString(values, 'status') || undefined,
        severity: formString(values, 'severity') || undefined,
        assigneeUserId: formString(values, 'assigneeUserId') || undefined,
      });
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

export async function manageBranch(app: OstoulContextValue, b: Branch) {
  if (!(await requireConnected(app))) return;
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
    editFormSpecs.editBranch({
      name: b.name,
      code: b.code,
      address: b.address,
      city: b.city,
      contact: b.contact,
      notes: b.notes,
      memberUserIds,
    }),
  );
  if (!values) return;
  const action = formString(values, 'action') || 'save';
  try {
    if (action === 'delete') {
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
      return;
    }
    if (action === 'setMembers') {
      const userIds = formString(values, 'memberUserIds')
        .split(/[,\n]+/)
        .map((id) => id.trim())
        .filter(Boolean);
      await api.setBranchMembers(b.id, userIds);
      await app.refreshCatalog(['branches']);
      app.pushToast({ tone: 'success', title: 'Branch members updated', msg: b.name });
      return;
    }
    await api.patchBranch(b.id, {
      name: formString(values, 'name'),
      code: formString(values, 'code') || undefined,
      address: formString(values, 'address') || undefined,
      city: formString(values, 'city') || undefined,
      contact: formString(values, 'contact') || undefined,
      notes: formString(values, 'notes') || undefined,
    });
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

export async function manageRole(app: OstoulContextValue, r: CustomRole) {
  if (!(await requireConnected(app))) return;
  const values = await app.openForm(
    editFormSpecs.editRole({
      name: r.name,
      description: r.description,
      permissions: (r.permissions || []).join(', '),
    }),
  );
  if (!values) return;
  const action = formString(values, 'action') || 'save';
  try {
    if (action === 'delete') {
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
      return;
    }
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
) {
  if (!(await requireConnected(app))) return;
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
  const action = formString(values, 'action') || 'save';
  try {
    if (action === 'delete') {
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
      return;
    }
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
) {
  if (!(await requireConnected(app))) return;
  const values = await app.openForm(
    editFormSpecs.editMaintenanceTemplate({
      name: t.name,
      serviceType: t.serviceType,
      priority: t.priority,
      intervalDays: String(t.intervalDays || ''),
      intervalKm: String(t.intervalKm || ''),
      defaultVendorId: t.defaultVendorId,
      notes: t.notes,
      active: t.active,
    }),
  );
  if (!values) return;
  const action = formString(values, 'action') || 'save';
  try {
    if (action === 'delete') {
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
      return;
    }
    if (action === 'materialize') {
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

export async function manageComplianceDocType(
  app: OstoulContextValue,
  d: ComplianceDocType,
) {
  if (!(await requireConnected(app))) return;
  const values = await app.openForm(
    editFormSpecs.editComplianceDocType({
      name: d.name,
      entityType: d.entityType,
      required: d.required,
      notes: d.notes,
    }),
  );
  if (!values) return;
  const action = formString(values, 'action') || 'save';
  try {
    if (action === 'delete') {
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
      return;
    }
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
) {
  if (!(await requireConnected(app))) return;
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
  const action = formString(values, 'action') || 'save';
  try {
    if (action === 'delete') {
      const ok = await app.confirm({
        title: 'Delete training',
        message: `Delete training “${t.courseName}”?`,
        confirmLabel: 'Delete',
        danger: true,
      });
      if (!ok) return;
      await api.deleteDriverTraining(t.driverId, t.id);
      await app.refreshCatalog(['driverTraining']);
      app.pushToast({ tone: 'success', title: 'Training deleted', msg: t.courseName });
      return;
    }
    await api.patchDriverTraining(t.driverId, t.id, {
      courseName: formString(values, 'courseName'),
      provider: formString(values, 'provider') || undefined,
      completedAt: formString(values, 'completedAt') || undefined,
      expiresAt: formString(values, 'expiresAt') || undefined,
      notes: formString(values, 'notes') || undefined,
    });
    await app.refreshCatalog(['driverTraining']);
    app.pushToast({ tone: 'success', title: 'Training updated', msg: t.courseName });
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
) {
  if (!(await requireConnected(app))) return;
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
  const action = formString(values, 'action') || 'save';
  try {
    if (action === 'delete') {
      const ok = await app.confirm({
        title: 'Delete incident',
        message: `Delete incident “${i.category}”?`,
        confirmLabel: 'Delete',
        danger: true,
      });
      if (!ok) return;
      await api.deleteDriverIncident(i.driverId, i.id);
      await app.refreshCatalog(['driverIncidents']);
      app.pushToast({ tone: 'success', title: 'Incident deleted', msg: i.category });
      return;
    }
    await api.patchDriverIncident(i.driverId, i.id, {
      occurredAt: formString(values, 'occurredAt') || undefined,
      severity: formString(values, 'severity') || undefined,
      category: formString(values, 'category'),
      description: formString(values, 'description') || undefined,
      status: formString(values, 'status') || undefined,
    });
    await app.refreshCatalog(['driverIncidents']);
    app.pushToast({ tone: 'success', title: 'Incident updated', msg: i.category });
  } catch (e) {
    app.pushToast({
      tone: 'danger',
      title: 'Incident update failed',
      msg: e instanceof Error ? e.message : 'Request failed',
    });
  }
}

function templateStopsFromForm(values: {
  stop1Address: string;
  stop2Address: string;
  stopsMap: string;
}) {
  const map = parseMapStopsValue(values.stopsMap);
  return [
    {
      seq: 1,
      kind: 'pickup',
      address: values.stop1Address,
      lat: map.pickup?.lat ?? 0,
      lng: map.pickup?.lng ?? 0,
    },
    {
      seq: 2,
      kind: 'delivery',
      address: values.stop2Address,
      lat: map.delivery?.lat ?? 0,
      lng: map.delivery?.lng ?? 0,
    },
  ];
}

export async function manageJobTemplate(
  app: OstoulContextValue,
  t: JobTemplate,
) {
  if (!(await requireConnected(app))) return;
  const pickup = t.stops.find((s) => s.kind === 'pickup') || t.stops[0];
  const delivery =
    t.stops.find((s) => s.kind === 'delivery') || t.stops[1] || t.stops[0];
  const values = await app.openForm(
    editFormSpecs.editJobTemplate({
      name: t.name,
      customerName: t.customerName,
      priority: t.priority,
      notes: t.notes,
      branchId: t.branchId,
      requiredPayloadKg:
        t.requiredPayloadKg != null ? String(t.requiredPayloadKg) : '',
      requiredLicenseClass: t.requiredLicenseClass,
      pickupAddress: pickup?.address,
      deliveryAddress: delivery?.address,
      pickup: pickup ? { lat: pickup.lat, lng: pickup.lng } : undefined,
      delivery: delivery ? { lat: delivery.lat, lng: delivery.lng } : undefined,
      active: t.active,
    }),
  );
  if (!values) return;
  const action = formString(values, 'action') || 'save';
  try {
    if (action === 'delete') {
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
      return;
    }
    if (action === 'materialize') {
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
      return;
    }
    await api.patchJobTemplate(t.id, {
      name: formString(values, 'name'),
      customerName: formString(values, 'customerName') || undefined,
      priority: formString(values, 'priority') || undefined,
      notes: formString(values, 'notes') || undefined,
      branchId: formString(values, 'branchId') || undefined,
      requiredPayloadKg: formString(values, 'requiredPayloadKg')
        ? Number(formString(values, 'requiredPayloadKg'))
        : undefined,
      requiredLicenseClass:
        formString(values, 'requiredLicenseClass') || undefined,
      stops: templateStopsFromForm({
        stop1Address: formString(values, 'stop1Address'),
        stop2Address: formString(values, 'stop2Address'),
        stopsMap: formString(values, 'stopsMap'),
      }),
      active: formString(values, 'active') !== 'false',
    });
    await app.refreshCatalog(['jobTemplates']);
    app.pushToast({ tone: 'success', title: 'Template updated', msg: t.name });
  } catch (e) {
    app.pushToast({
      tone: 'danger',
      title: 'Template update failed',
      msg: e instanceof Error ? e.message : 'Request failed',
    });
  }
}

export async function manageJobSchedule(
  app: OstoulContextValue,
  s: JobSchedule,
) {
  if (!(await requireConnected(app))) return;
  const values = await app.openForm(
    editFormSpecs.editJobSchedule({
      name: s.name,
      intervalDays: String(s.intervalDays || 7),
      nextRunAt: s.nextRunAt,
      active: s.active,
    }),
  );
  if (!values) return;
  const action = formString(values, 'action') || 'save';
  try {
    if (action === 'delete') {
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
      return;
    }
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
) {
  if (!(await requireConnected(app))) return;
  const values = await app.openForm(
    editFormSpecs.editJobFailureReason({
      code: f.code,
      label: f.label,
      active: f.active,
    }),
  );
  if (!values) return;
  const action = formString(values, 'action') || 'save';
  try {
    if (action === 'delete') {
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
      return;
    }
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
