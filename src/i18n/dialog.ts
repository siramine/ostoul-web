import i18n from './index';

/** Exact English dialog titles → confirm.* / prompt key prefixes. */
const TITLE_KEYS: Record<string, string> = {
  'Delete asset': 'confirm.deleteAsset',
  'Delete class': 'confirm.deleteClass',
  'Delete group': 'confirm.deleteGroup',
  'Delete webhook': 'confirm.deleteWebhook',
  'Delete model': 'confirm.deleteModel',
  'Delete flag': 'confirm.deleteFlag',
  'Delete alert rule': 'confirm.deleteAlertRule',
  'Delete site': 'confirm.deleteSite',
  'Delete geofence': 'confirm.deleteGeofence',
  'Delete SSO connection': 'confirm.deleteSso',
  'Revoke API key': 'confirm.revokeApiKey',
  'Replay DLQ entry': 'confirm.replayDlq',
  'Discard DLQ entry': 'confirm.discardDlq',
  'Mark installation failed?': 'confirm.installFail',
  'Mark installation passed?': 'confirm.installPass',
  'Save view': 'confirm.saveView',
  'Confirm immobilize': 'confirm.immobilize',
  'Approve immobilize': 'confirm.approveImmobilize',
  'Restore mobility': 'confirm.restoreMobility',
  'Declare stolen': 'confirm.declareStolen',
  'Resolve stolen case': 'confirm.resolveStolen',
  'Tracking link created': 'confirm.shareTracking',
};

const MESSAGE_KEYS: Record<string, string> = {
  'This ends the session as failed.': 'confirm.installFail.message',
  'Requires at least one evidence photo.': 'confirm.installPass.message',
  'Name this saved view so you can reopen it later.': 'confirm.saveView.message',
  'Copy and share this URL with your customer.': 'confirm.shareTracking.message',
};

const LABEL_KEYS: Record<string, string> = {
  Delete: 'common.delete',
  Revoke: 'common.revoke',
  Replay: 'common.replay',
  Discard: 'common.discard',
  Save: 'common.save',
  Cancel: 'common.cancel',
  'Request immobilize': 'confirm.immobilize.confirm',
  'Declare stolen': 'confirm.declareStolen.confirm',
  Resolve: 'confirm.resolveStolen.confirm',
  'Mark failed': 'confirm.installFail.confirm',
  'Mark passed': 'confirm.installPass.confirm',
};

function extractQuotedName(message: string): string | null {
  const m = message.match(/[“"]([^”"]+)[”"]/);
  return m?.[1] ?? null;
}

function extractId(message: string): string | null {
  const m = message.match(/\b([0-9a-f-]{8,})\b/i) || message.match(/\b(\d+)\b/);
  return m?.[1] ?? null;
}

export function localizeDialogTitle(title: string): string {
  const prefix = TITLE_KEYS[title];
  if (!prefix) return title;
  return String(i18n.t(`${prefix}.title`, { defaultValue: title }));
}

export function localizeDialogMessage(title: string, message: string): string {
  const exact = MESSAGE_KEYS[message];
  if (exact) return String(i18n.t(exact, { defaultValue: message }));

  const prefix = TITLE_KEYS[title];
  if (!prefix) return message;

  const name = extractQuotedName(message);
  if (name) {
    return String(
      i18n.t(`${prefix}.message`, { name, defaultValue: message }),
    );
  }
  const id = extractId(message);
  if (id) {
    return String(i18n.t(`${prefix}.message`, { id, defaultValue: message }));
  }
  return String(i18n.t(`${prefix}.message`, { defaultValue: message }));
}

export function localizeDialogLabel(
  title: string,
  label: string | undefined,
  which: 'confirm' | 'cancel',
): string | undefined {
  if (!label) {
    if (which === 'cancel') {
      return String(i18n.t('common.cancel', { defaultValue: 'Cancel' }));
    }
    const prefix = TITLE_KEYS[title];
    if (prefix) {
      return String(
        i18n.t(`${prefix}.confirm`, {
          defaultValue: which === 'confirm' ? 'Confirm' : 'Cancel',
        }),
      );
    }
    return undefined;
  }
  const key = LABEL_KEYS[label];
  if (key) return String(i18n.t(key, { defaultValue: label }));
  const prefix = TITLE_KEYS[title];
  if (prefix && which === 'confirm') {
    return String(i18n.t(`${prefix}.confirm`, { defaultValue: label }));
  }
  return label;
}
