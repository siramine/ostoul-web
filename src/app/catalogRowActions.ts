import type { RowAction } from '../components/ui/RowActions';
import type {
  Asset,
  Branch,
  ComplianceDocType,
  CustomRole,
  DeviceModel,
  DriverIncident,
  DriverTraining,
  FeatureFlag,
  ImmobilizeRequest,
  InventoryItem,
  JobFailureReason,
  JobSchedule,
  JobTemplate,
  MaintenanceTemplate,
  MaintenanceVendor,
  RentalAgreement,
  RentalCustomer,
  RentalStolenCase,
  RmaCase,
  SupportTicket,
  VehicleClass,
  VehicleGroup,
  Webhook,
} from '../data/domains';
import type { ApiKey, WorkOrder } from '../data/types';
import type { OstoulContextValue } from './OstoulProvider';
import { linkReliabilityVehicle } from './entityLinks';
import {
  manageAsset,
  manageBranch,
  manageClass,
  manageComplianceDocType,
  manageDriverIncident,
  manageDriverTraining,
  manageFlag,
  manageGroup,
  manageImmobilizeRequest,
  manageInventoryItem,
  manageJobFailureReason,
  manageJobSchedule,
  manageJobTemplate,
  manageMaintenanceTemplate,
  manageMaintenanceVendor,
  manageModel,
  manageRentalAgreement,
  manageRentalCustomer,
  openRentalCustomerHistory,
  manageRma,
  manageRole,
  manageStolenCase,
  manageTicket,
  manageWebhook,
  manageWorkOrder,
  manageApiKey,
  uploadComplianceForEntity,
} from './catalogActions';
import i18n from '../i18n';

function tt(key: string, fallback: string): string {
  return String(i18n.t(key, { defaultValue: fallback }));
}

function edit(
  onClick: () => void,
  label = tt('common.edit', 'Edit'),
): RowAction {
  return {
    id: 'edit',
    label,
    icon: 'pencil',
    tone: 'accent',
    onClick,
  };
}

function del(onClick: () => void, label = tt('common.delete', 'Delete')): RowAction {
  return {
    id: 'delete',
    label,
    icon: 'trash',
    tone: 'danger',
    onClick,
  };
}

function act(
  id: string,
  label: string,
  icon: RowAction['icon'],
  onClick: () => void,
  tone?: RowAction['tone'],
): RowAction {
  return { id, label, icon, onClick, tone };
}

/** Simple entities: Edit + Delete */
export function rowActionsEditDelete(
  editClick: () => void,
  deleteClick: () => void,
): RowAction[] {
  return [edit(editClick), del(deleteClick)];
}

export function rentalCustomerRowActions(
  app: OstoulContextValue,
  c: RentalCustomer,
): RowAction[] {
  return [
    edit(() => void manageRentalCustomer(app, c)),
    act('history', 'History', 'clipboard-list', () =>
      openRentalCustomerHistory(app, c),
    ),
  ];
}

export function rentalAgreementRowActions(
  app: OstoulContextValue,
  a: RentalAgreement,
): RowAction[] {
  const run = (action: string) => () => void manageRentalAgreement(app, a, action);
  const actions: RowAction[] = [edit(run('edit'))];
  const status = String(a.status || '').toLowerCase();

  if (status === 'draft') {
    actions.push(
      act('reserve', 'Reserve', 'pin', run('reserve'), 'accent'),
      act('cancel', 'Cancel', 'ban', run('cancel'), 'danger'),
    );
  } else if (status === 'reserved') {
    actions.push(
      act('activate', 'Activate', 'play', run('activate'), 'accent'),
      act('checkout', 'Checkout', 'log-in', run('checkout'), 'accent'),
      act('cancel', 'Cancel', 'ban', run('cancel'), 'danger'),
    );
  } else if (status === 'active') {
    actions.push(
      act('checkout', 'Checkout', 'log-in', run('checkout'), 'accent'),
      act('return', 'Return', 'rotate-cw', run('return'), 'success'),
      act('extend', 'Extend', 'calendar', run('extend')),
      act('setLimits', 'Set limits', 'sliders-horizontal', run('setLimits')),
      act('damage', 'Log damage', 'triangle-alert', run('damage'), 'warning'),
      act('recomputeCharges', 'Recompute charges', 'credit-card', run('recomputeCharges')),
      act('declareStolen', 'Declare stolen', 'shield-alert', run('declareStolen'), 'danger'),
      act('requestImmobilize', 'Request immobilize', 'power', run('requestImmobilize'), 'danger'),
      act('cancel', 'Cancel', 'ban', run('cancel'), 'danger'),
      act('close', 'Close', 'archive', run('close')),
    );
  } else if (status === 'returned') {
    actions.push(
      act('reviewRenter', 'Review renter', 'star', run('reviewRenter'), 'accent'),
      act('damage', 'Log damage', 'triangle-alert', run('damage'), 'warning'),
      act('recomputeCharges', 'Recompute charges', 'credit-card', run('recomputeCharges')),
      act('close', 'Close', 'archive', run('close'), 'accent'),
    );
  } else if (status === 'closed') {
    actions.push(
      act('reviewRenter', 'Review renter', 'star', run('reviewRenter'), 'accent'),
    );
  }
  // stolen / cancelled / closed: edit only
  return actions;
}

export function immobilizeRequestRowActions(
  app: OstoulContextValue,
  req: ImmobilizeRequest,
): RowAction[] {
  const run = (action: string) => () =>
    void manageImmobilizeRequest(app, req, action);
  const status = String(req.status || '').toLowerCase();
  const actions: RowAction[] = [];

  if (status === 'pending_approval') {
    actions.push(
      act('approve', 'Approve', 'check', run('approve'), 'success'),
      act('reject', 'Reject', 'ban', run('reject'), 'danger'),
    );
  } else if (
    status === 'acked' ||
    status === 'approved' ||
    status === 'failed'
  ) {
    actions.push(
      act('restore', 'Restore', 'rotate-cw', run('restore'), 'accent'),
    );
  }
  return actions;
}

export function stolenCaseRowActions(
  app: OstoulContextValue,
  c: RentalStolenCase,
): RowAction[] {
  const run = (action: string) => () => void manageStolenCase(app, c, action);
  const status = String(c.status || '').toLowerCase();
  if (status !== 'open') {
    return [edit(run('edit'), 'View')];
  }
  return [
    edit(run('edit'), 'View'),
    act('resolve', 'Resolve', 'check', run('resolve'), 'success'),
    act(
      'requestImmobilize',
      'Request immobilize',
      'power',
      run('requestImmobilize'),
      'danger',
    ),
  ];
}

export function inventoryItemRowActions(
  app: OstoulContextValue,
  it: InventoryItem,
): RowAction[] {
  const run = (action: string) => () => void manageInventoryItem(app, it, action);
  const status = String(it.status || '').toLowerCase();
  const actions: RowAction[] = [edit(run('edit'))];

  if (status === 'in_stock' || status === 'returned') {
    actions.push(
      act('reserve', 'Reserve', 'pin', run('reserve'), 'accent'),
      act('assign', 'Assign', 'link', run('assign'), 'accent'),
      act('retire', 'Retire', 'archive', run('retire'), 'danger'),
    );
  } else if (status === 'reserved') {
    actions.push(
      act('assign', 'Assign', 'link', run('assign'), 'accent'),
      act('return', 'Return', 'rotate-cw', run('return')),
      act('retire', 'Retire', 'archive', run('retire'), 'danger'),
    );
  } else if (status === 'assigned') {
    actions.push(
      act('return', 'Return', 'rotate-cw', run('return'), 'accent'),
      act('retire', 'Retire', 'archive', run('retire'), 'danger'),
    );
  }
  return actions;
}

export function rmaRowActions(app: OstoulContextValue, c: RmaCase): RowAction[] {
  const run = (action: string) => () => void manageRma(app, c, action);
  return [
    edit(run('edit')),
    act('approve', 'Approve', 'check', run('approve'), 'success'),
    act('reject', 'Reject', 'ban', run('reject'), 'danger'),
    act('replace', 'Replace', 'rotate-cw', run('replace'), 'accent'),
    act('close', 'Close', 'archive', run('close')),
  ];
}

export function ticketRowActions(
  app: OstoulContextValue,
  t: SupportTicket,
): RowAction[] {
  const run = (action: string) => () => void manageTicket(app, t, action);
  const status = String(t.status || '').toLowerCase();
  const actions: RowAction[] = [];
  const openReliability = linkReliabilityVehicle(app, t.vehicleId);
  if (openReliability && (app.entitlements || []).includes('reliability')) {
    actions.push(act('reliability', 'View reliability', 'activity', openReliability, 'accent'));
  }
  actions.push(edit(run('edit')));
  if (status !== 'resolved' && status !== 'closed') {
    actions.push(
      act('resolve', 'Resolve', 'check', run('resolve'), 'success'),
      act('note', 'Add note', 'file-text', run('note')),
      act('close', 'Close', 'archive', run('close')),
    );
  } else if (status === 'resolved') {
    actions.push(act('close', 'Close', 'archive', run('close')));
  }
  return actions;
}

export function workOrderRowActions(
  app: OstoulContextValue,
  w: WorkOrder,
): RowAction[] {
  const run = (action: string) => () => void manageWorkOrder(app, w, action);
  const status = String(w.status || '').toLowerCase();
  const actions: RowAction[] = [edit(run('edit'))];
  if (status !== 'completed' && status !== 'cancelled') {
    actions.push(
      act('submitApproval', 'Submit approval', 'upload', run('submitApproval'), 'accent'),
      act('approve', 'Approve', 'check', run('approve'), 'success'),
      act('reject', 'Reject', 'ban', run('reject'), 'danger'),
      act('addLine', 'Add line', 'plus', run('addLine')),
    );
  }
  return actions;
}

export function apiKeyRowActions(app: OstoulContextValue, k: ApiKey): RowAction[] {
  if (k.status !== 'active' || !k.id) return [];
  return [
    act(
      'rotate',
      'Rotate',
      'rotate-cw',
      () => void manageApiKey(app, k, 'rotate'),
      'accent',
    ),
    act(
      'revoke',
      'Revoke',
      'ban',
      () => void manageApiKey(app, k, 'revoke'),
      'danger',
    ),
  ];
}

export function assetRowActions(app: OstoulContextValue, a: Asset): RowAction[] {
  return [
    act('open', tt('list.assets.open', 'Open'), 'box', () => app.openAssetDetail(a), 'accent'),
    edit(() => void manageAsset(app, a, 'edit')),
    act(
      'addDoc',
      tt('list.assets.addDocument', 'Add document'),
      'upload',
      () =>
        void uploadComplianceForEntity(app, {
          entityType: 'asset',
          entity: a.name || a.id,
          entityId: a.id,
        }),
    ),
    del(() => void manageAsset(app, a, 'delete')),
  ];
}

export function classRowActions(
  app: OstoulContextValue,
  c: VehicleClass,
): RowAction[] {
  return rowActionsEditDelete(
    () => void manageClass(app, c, 'edit'),
    () => void manageClass(app, c, 'delete'),
  );
}

export function groupRowActions(
  app: OstoulContextValue,
  g: VehicleGroup,
): RowAction[] {
  return rowActionsEditDelete(
    () => void manageGroup(app, g, 'edit'),
    () => void manageGroup(app, g, 'delete'),
  );
}

export function webhookRowActions(
  app: OstoulContextValue,
  w: Webhook,
): RowAction[] {
  return rowActionsEditDelete(
    () => void manageWebhook(app, w, 'edit'),
    () => void manageWebhook(app, w, 'delete'),
  );
}

export function modelRowActions(
  app: OstoulContextValue,
  m: DeviceModel,
): RowAction[] {
  return rowActionsEditDelete(
    () => void manageModel(app, m, 'edit'),
    () => void manageModel(app, m, 'delete'),
  );
}

export function flagRowActions(
  app: OstoulContextValue,
  f: FeatureFlag,
): RowAction[] {
  return rowActionsEditDelete(
    () => void manageFlag(app, f, 'edit'),
    () => void manageFlag(app, f, 'delete'),
  );
}

export function branchRowActions(
  app: OstoulContextValue,
  b: Branch,
): RowAction[] {
  return [
    edit(() => void manageBranch(app, b, 'edit')),
    act(
      'setMembers',
      'Set members',
      'users',
      () => void manageBranch(app, b, 'setMembers'),
    ),
    del(() => void manageBranch(app, b, 'delete')),
  ];
}

export function roleRowActions(
  app: OstoulContextValue,
  r: CustomRole,
): RowAction[] {
  return rowActionsEditDelete(
    () => void manageRole(app, r, 'edit'),
    () => void manageRole(app, r, 'delete'),
  );
}

export function vendorRowActions(
  app: OstoulContextValue,
  v: MaintenanceVendor,
): RowAction[] {
  return rowActionsEditDelete(
    () => void manageMaintenanceVendor(app, v, 'edit'),
    () => void manageMaintenanceVendor(app, v, 'delete'),
  );
}

export function maintenanceTemplateRowActions(
  app: OstoulContextValue,
  t: MaintenanceTemplate,
): RowAction[] {
  const actions: RowAction[] = [
    edit(() => void manageMaintenanceTemplate(app, t, 'edit')),
    act(
      'materialize',
      'Materialize',
      'play',
      () => void manageMaintenanceTemplate(app, t, 'materialize'),
      'accent',
    ),
  ];
  if (t.intervalHours > 0) {
    actions.push(
      act(
        'enrollHours',
        'Hour schedule',
        'clock',
        () => void manageMaintenanceTemplate(app, t, 'enrollHours'),
      ),
    );
  }
  actions.push(del(() => void manageMaintenanceTemplate(app, t, 'delete')));
  return actions;
}

export function complianceDocTypeRowActions(
  app: OstoulContextValue,
  d: ComplianceDocType,
): RowAction[] {
  return rowActionsEditDelete(
    () => void manageComplianceDocType(app, d, 'edit'),
    () => void manageComplianceDocType(app, d, 'delete'),
  );
}

export function driverTrainingRowActions(
  app: OstoulContextValue,
  t: DriverTraining,
): RowAction[] {
  return rowActionsEditDelete(
    () => void manageDriverTraining(app, t, 'edit'),
    () => void manageDriverTraining(app, t, 'delete'),
  );
}

export function driverIncidentRowActions(
  app: OstoulContextValue,
  i: DriverIncident,
): RowAction[] {
  return rowActionsEditDelete(
    () => void manageDriverIncident(app, i, 'edit'),
    () => void manageDriverIncident(app, i, 'delete'),
  );
}

export function jobTemplateRowActions(
  app: OstoulContextValue,
  t: JobTemplate,
): RowAction[] {
  return [
    edit(() => void manageJobTemplate(app, t, 'edit')),
    act(
      'materialize',
      'Materialize',
      'play',
      () => void manageJobTemplate(app, t, 'materialize'),
      'accent',
    ),
    del(() => void manageJobTemplate(app, t, 'delete')),
  ];
}

export function jobScheduleRowActions(
  app: OstoulContextValue,
  s: JobSchedule,
): RowAction[] {
  return rowActionsEditDelete(
    () => void manageJobSchedule(app, s, 'edit'),
    () => void manageJobSchedule(app, s, 'delete'),
  );
}

export function jobFailureReasonRowActions(
  app: OstoulContextValue,
  f: JobFailureReason,
): RowAction[] {
  return rowActionsEditDelete(
    () => void manageJobFailureReason(app, f, 'edit'),
    () => void manageJobFailureReason(app, f, 'delete'),
  );
}
