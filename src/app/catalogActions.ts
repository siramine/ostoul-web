import type { OstoulContextValue } from './OstoulProvider';
import { api } from '../lib/api/client';
import { editFormSpecs } from '../lib/forms/specs';
import { dateInputToRFC3339 } from '../lib/forms/dates';
import { formFile, formString } from '../lib/forms/types';
import type {
  Asset,
  CoPair,
  DeviceModel,
  DeviceWarranty,
  FeatureFlag,
  InventoryItem,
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
    await api.updateDeviceModel(m.id, {
      name: formString(values, 'name'),
      manufacturer: formString(values, 'manufacturer'),
      protocol: formString(values, 'protocol'),
    });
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
  const values = await app.openForm(
    editFormSpecs.editUser({
      name: u.name,
      role: u.role,
      status: u.status,
    }),
  );
  if (!values) return;
  try {
    await api.updateUser(id, {
      name: formString(values, 'name'),
      role: formString(values, 'role'),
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
  try {
    await api.updateWorkOrder(w.id, {
      status: formString(values, 'status'),
      priority: formString(values, 'priority'),
      assignee: formString(values, 'assignee'),
    });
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
