import i18n from './index';

/** Map exact English toast titles → i18n keys (fallback keeps English). */
const TITLE_KEYS: Record<string, string> = {
  "{{count}} alert(s) acknowledged.": "toast.alertsAcked",
  "{{count}} alert(s) resolved.": "toast.alertsResolved",
  "{{id}} acknowledged.": "toast.alertAcked",
  "{{id}} resolved.": "toast.alertResolved",
  "Acknowledge failed": "toast.acknowledgeFailed",
  "Acknowledged": "toast.acknowledged",
  "Activated": "toast.activated",
  "Alert load failed": "toast.alertLoadFailed",
  "Alert rule created": "toast.alertRuleCreated",
  "API key action failed": "toast.apiKeyActionFailed",
  "API key revoked": "toast.apiKeyRevoked",
  "API key rotated": "toast.apiKeyRotated",
  "API refresh failed": "toast.apiRefreshFailed",
  "API unavailable": "toast.apiUnavailable",
  "Arrive failed": "toast.arriveFailed",
  "Asset action failed": "toast.assetActionFailed",
  "Asset deleted": "toast.assetDeleted",
  "Asset not loaded": "toast.assetNotLoaded",
  "Asset updated": "toast.assetUpdated",
  "Assign blocked": "toast.assignBlocked",
  "Assign failed": "toast.assignFailed",
  "Assigned": "toast.assigned",
  "Assigned with warning": "toast.assignedWithWarning",
  "Billing": "toast.billing",
  "Circle needs a center and radius on the map.": "toast.circleNeedsCenterMap",
  "Circle needs a center and radius.": "toast.circleNeedsCenter",
  "Class action failed": "toast.classActionFailed",
  "Class deleted": "toast.classDeleted",
  "Class updated": "toast.classUpdated",
  "Complete failed": "toast.completeFailed",
  "Compliance": "toast.compliance",
  "Configure queued": "toast.configureQueued",
  "Connected to Ostoul API": "toast.connected",
  "Copied": "toast.copied",
  "Create failed": "toast.createFailed",
  "Created": "toast.created",
  "Delete failed": "toast.deleteFailed",
  "Deleted": "toast.deleted",
  "Device assigned": "toast.deviceAssigned",
  "Device unassigned": "toast.deviceUnassigned",
  "Directory sync": "toast.directorySync",
  "Document uploaded": "toast.documentUploaded",
  "Discard failed": "toast.discardFailed",
  "Dismiss failed": "toast.dismissFailed",
  "DLQ load failed": "toast.dlqLoadFailed",
  "Download failed": "toast.downloadFailed",
  "Driver assigned": "toast.driverAssigned",
  "Driver updated": "toast.driverUpdated",
  "Dry-run complete": "toast.dryRunComplete",
  "DVIR failed": "toast.dvirFailed",
  "DVIR submitted": "toast.dvirSubmitted",
  "Queued offline": "toast.queuedOffline",
  "Offline queue synced": "toast.offlineQueueSynced",
  "Offline sync conflict": "toast.offlineSyncConflict",
  "Push enabled": "toast.pushEnabled",
  "Push enable failed": "toast.pushEnableFailed",
  "Entry discarded": "toast.entryDiscarded",
  "Exceptions load failed": "toast.exceptionsLoadFailed",
  "Export failed": "toast.exportFailed",
  "Export queued": "toast.exportQueued",
  "Export ready": "toast.exportReady",
  "Failed to load fleet data": "toast.fleetLoadFailed",
  "Failed to load vehicles": "toast.vehiclesLoadFailed",
  "Feature flag disabled": "toast.flagDisabled",
  "Flag action failed": "toast.flagActionFailed",
  "Flag deleted": "toast.flagDeleted",
  "Flag updated": "toast.flagUpdated",
  "Follow mode off": "toast.followOff",
  "Follow mode on": "toast.followOn",
  "Fuel log failed": "toast.fuelLogFailed",
  "Fuel logged": "toast.fuelLogged",
  "Fuel logs load failed": "toast.fuelLogsLoadFailed",
  "Geofence created": "toast.geofenceCreated",
  "Geofence deleted": "toast.geofenceDeleted",
  "Geofence updated": "toast.geofenceUpdated",
  "Group action failed": "toast.groupActionFailed",
  "Group deleted": "toast.groupDeleted",
  "Group updated": "toast.groupUpdated",
  "IdP reachable": "toast.idpReachable",
  "Import complete": "toast.importComplete",
  "Import failed": "toast.importFailed",
  "Import preview failed": "toast.importPreviewFailed",
  "Inbox load failed": "toast.inboxLoadFailed",
  "Install session load failed": "toast.installSessionLoadFailed",
  "Installation created": "toast.installationCreated",
  "Installation failed": "toast.installationFailed",
  "Installation passed": "toast.installationPassed",
  "Installation started": "toast.installationStarted",
  "Installations load failed": "toast.installationsLoadFailed",
  "Invalid quarter": "toast.invalidQuarter",
  "Job assigned": "toast.jobAssigned",
  "Job created": "toast.jobCreated",
  "Job load failed": "toast.jobLoadFailed",
  "Job updated": "toast.jobUpdated",
  "Jobs load failed": "toast.jobsLoadFailed",
  "Load failed": "toast.loadFailed",
  "Location updated": "toast.locationUpdated",
  "Map fitted": "toast.mapFitted",
  "Mapping failed": "toast.mappingFailed",
  "Mapping saved": "toast.mappingSaved",
  "Message failed": "toast.messageFailed",
  "Message sent": "toast.messageSent",
  "Model action failed": "toast.modelActionFailed",
  "Model deleted": "toast.modelDeleted",
  "Model updated": "toast.modelUpdated",
  "Move site": "toast.moveSite",
  "Name is required.": "toast.nameRequired",
  "No driver": "toast.noDriver",
  "No organizations": "toast.noOrganizations",
  "Not allowed": "toast.notAllowed",
  "Not connected to the API.": "toast.notConnected",
  "Not signed in.": "toast.notSignedIn",
  "Onboarding load failed": "toast.onboardingLoadFailed",
  "Org list failed": "toast.orgListFailed",
  "Organization switched": "toast.orgSwitched",
  "Organization updated": "toast.organizationUpdated",
  "Pairing update failed": "toast.pairingUpdateFailed",
  "Pairing updated": "toast.pairingUpdated",
  "Paused": "toast.paused",
  "Photo upload failed": "toast.photoUploadFailed",
  "Place on map": "toast.placeOnMap",
  "Place site": "toast.placeSite",
  "Plan required": "toast.planRequired",
  "POD failed": "toast.podFailed",
  "POD submitted": "toast.podSubmitted",
  "Polygon needs at least 3 points.": "toast.polygonMin",
  "Prefs not saved": "toast.prefsNotSaved",
  "Preview failed": "toast.previewFailed",
  "Reboot queued": "toast.rebootQueued",
  "Reliability load failed": "toast.reliabilityLoadFailed",
  "Replay failed": "toast.replayFailed",
  "Replay queued": "toast.replayQueued",
  "Report unavailable": "toast.reportUnavailable",
  "Reports load failed": "toast.reportsLoadFailed",
  "Request failed": "toast.requestFailed",
  "Resolve failed": "toast.resolveFailed",
  "Resolved": "toast.resolved",
  "Retry failed": "toast.retryFailed",
  "Retrying failures": "toast.retryingFailures",
  "Revoke failed": "toast.revokeFailed",
  "Rule deleted": "toast.ruleDeleted",
  "Rule disabled": "toast.ruleDisabled",
  "Rule enabled": "toast.ruleEnabled",
  "Rule has no API id.": "toast.noApiId",
  "Rule updated": "toast.ruleUpdated",
  "Run failed": "toast.runFailed",
  "Save failed": "toast.saveFailed",
  "Saved": "toast.saved",
  "Saved.": "toast.saved",
  "Schedule created": "toast.scheduleCreated",
  "Schedule failed": "toast.scheduleFailed",
  "Schedule unavailable": "toast.scheduleUnavailable",
  "SCIM token failed": "toast.scimTokenFailed",
  "SCIM token generated": "toast.scimTokenGenerated",
  "SCIM token rotated": "toast.scimTokenRotated",
  "Select a geofence to update, or click New geofence.": "toast.selectGeofence",
  "Service scheduled": "toast.serviceScheduled",
  "Session cleared.": "toast.sessionCleared",
  "Settings saved": "toast.settingsSaved",
  "Share failed": "toast.shareFailed",
  "Share unavailable": "toast.shareUnavailable",
  "Signal refresh failed": "toast.signalRefreshFailed",
  "Signed out": "toast.signedOut",
  "Site created": "toast.siteCreated",
  "Site deleted": "toast.siteDeleted",
  "Site updated": "toast.siteUpdated",
  "SMS failed": "toast.smsFailed",
  "SMS sent": "toast.smsSent",
  "SMS unavailable": "toast.smsUnavailable",
  "SSO": "toast.sso",
  "SSO connection created": "toast.ssoConnectionCreated",
  "SSO connection deleted": "toast.ssoDeleted",
  "SSO connection updated": "toast.ssoUpdated",
  "Start failed": "toast.startFailed",
  "Status update failed": "toast.statusUpdateFailed",
  "Step update failed": "toast.stepUpdateFailed",
  "Switch failed": "toast.switchFailed",
  "Sync failed": "toast.syncFailed",
  "Template download failed": "toast.templateDownloadFailed",
  "Test failed": "toast.testFailed",
  "Toggle failed": "toast.toggleFailed",
  "Tracking link created": "toast.trackingLinkCreated",
  "Trailer hitched": "toast.trailerHitched",
  "Trailer unhitched": "toast.trailerUnhitched",
  "Unavailable": "toast.unavailable",
  "Undo": "toast.undo",
  "Update failed": "toast.updateFailed",
  "User update failed": "toast.userUpdateFailed",
  "User updated": "toast.userUpdated",
  "Vehicle assigned": "toast.vehicleAssigned",
  "Vehicle created": "toast.vehicleCreated",
  "Vehicle updated": "toast.vehicleUpdated",
  "View saved": "toast.viewSaved",
  "Webhook action failed": "toast.webhookActionFailed",
  "Webhook deleted": "toast.webhookDeleted",
  "Webhook updated": "toast.webhookUpdated",
  "Work order created": "toast.workOrderCreated",
  "Work order update failed": "toast.workOrderUpdateFailed",
  "Work order updated": "toast.workOrderUpdated",
};

const MSG_KEYS: Record<string, string> = {
  "Job status will sync when you are back online.": "toast.queuedOfflineJobMsg",
  "DVIR will sync when you are back online.": "toast.queuedOfflineDvirMsg",
  "{{count}} mutation(s) synced.": "toast.offlineQueueSyncedMsg",
  "Server state won for one or more queued mutations.": "toast.offlineSyncConflictMsg",
  "{{action}} failed": "toast.actionFailed",
  "{{count}} alert(s) acknowledged.": "toast.acknowledgedCount",
  "{{count}} alert(s) resolved.": "toast.resolvedCount",
  "{{count}} crossing(s) in range — exporting compliance package.": "toast.quarterMsg",
  "{{count}} device(s) re-queued.": "toast.retryingFailuresMsg",
  "{{count}} vehicles in view": "toast.mapFittedMsg",
  "{{id}} — Traccar custom command sent.": "toast.configureQueuedMsg",
  "{{id}} — Traccar deviceReboot sent.": "toast.rebootQueuedMsg",
  "{{id}} → {{assignee}}": "toast.assignedMsg",
  "{{id}} acknowledged.": "toast.acknowledgedOne",
  "{{id}} resolved.": "toast.resolvedOne",
  "{{msg}}. Check your connection or contact your administrator.": "toast.fleetLoadFailedMsg",
  "{{type}} download started.": "toast.exportReadyMsg",
  "Add at least one recipient email (one per line; optional |fr, |ar, or |pdf).": "toast.recipientsRequired",
  "Assign a driver before messaging.": "toast.noDriverMsg",
  "Building {{type}} file…": "toast.exportQueuedMsg",
  "Choose a valid year and quarter.": "toast.invalidQuarterMsg",
  "Circle needs a center and radius on the map.": "toast.circleNeedsCenterMap",
  "Circle needs a center and radius.": "toast.circleNeedsCenter",
  "Click the map to relocate “{{name}}”.": "toast.moveSiteMsg",
  "Click the map to set the location.": "toast.placeSiteMsg",
  "Click to set the center, click again for radius (or switch to Polygon). Then Save & name.": "toast.placeOnMapMsg",
  "Connect to the API to continue.": "toast.apiUnavailableMsg",
  "Connect to the API to manage keys.": "toast.apiUnavailableKeysMsg",
  "Could not download compliance document.": "toast.downloadDocFailedMsg",
  "Created {{created}}, skipped {{skipped}}": "toast.importCompleteMsg",
  "Created successfully.": "toast.createdSuccessfully",
  "Draft discarded.": "toast.undoMsg",
  "Enable feature flag ota.enabled to start OTA campaigns.": "toast.flagDisabledMsg",
  "Map follow disabled.": "toast.followOffMsg",
  "Name is required.": "toast.nameRequired",
  "New secret (copy now): {{secret}}": "toast.apiKeySecret",
  "New secret issued — copy it from the API response if shown once.": "toast.apiKeySecretHidden",
  "Not connected to the API.": "toast.notConnected",
  "Not signed in.": "toast.notSignedIn",
  "Open Assets to load catalog, then retry ({{key}}).": "toast.assetNotLoadedMsg",
  "OTA campaigns require an Enterprise plan entitlement.": "toast.otaPlanMsg",
  "OTA download started.": "toast.otaExportReadyMsg",
  "Overview download started.": "toast.overviewExportReadyMsg",
  "Polygon needs at least 3 points.": "toast.polygonMin",
  "Preferences updated.": "toast.settingsSavedMsg",
  "Q{{quarter}} {{year}}": "toast.quarterTitle",
  "Ready to assign.": "toast.jobCreatedMsg",
  "Report schedule form is not configured.": "toast.scheduleUnavailableMsg",
  "Request failed": "toast.requestFailed",
  "Rows {{rows}}, skipped {{skipped}}": "toast.dryRunCompleteMsg",
  "Rule has no API id.": "toast.noApiId",
  "Scheduled successfully.": "toast.workOrderCreatedMsg",
  "Work order created.": "toast.workOrderCreatedMsg",
  "Select a geofence to update, or click New geofence.": "toast.selectGeofence",
  "Session cleared.": "toast.sessionCleared",
  "Signed in as {{email}}": "toast.connectedMsg",
  "The map will keep the selected vehicle centered.": "toast.followOnMsg",
  "Tracking link form is not configured.": "toast.shareUnavailableMsg",
  "Tracking links require Professional or Enterprise.": "toast.trackingPlanMsg",
  "Twilio is not configured on the API.": "toast.smsUnavailableMsg",
  "Organization profile saved.": "toast.organizationUpdatedMsg",
  "Your role cannot create or modify this resource.": "common.notAllowed",
  "Your user has no tenant memberships.": "toast.noOrganizationsMsg",
};

export function localizeToastTitle(title: string): string {
  const key = TITLE_KEYS[title];
  if (key) return String(i18n.t(key, { defaultValue: title }));
  const quarter = title.match(/^Q(\d+) (\d+)$/);
  if (quarter) {
    return String(
      i18n.t('toast.quarterTitle', {
        quarter: quarter[1],
        year: quarter[2],
        defaultValue: title,
      }),
    );
  }
  const failed = title.match(/^(.+) failed$/);
  if (failed && !TITLE_KEYS[title]) {
    return String(
      i18n.t('toast.actionFailed', {
        action: failed[1],
        defaultValue: title,
      }),
    );
  }
  return title;
}

export function localizeToastMsg(msg: string | undefined): string | undefined {
  if (msg == null || msg === '') return msg;
  const key = MSG_KEYS[msg];
  if (key) return String(i18n.t(key, { defaultValue: msg }));

  const fitted = msg.match(/^(\d+) vehicles? in view$/);
  if (fitted) {
    return String(
      i18n.t('toast.mapFittedMsg', {
        count: Number(fitted[1]),
        defaultValue: msg,
      }),
    );
  }

  const building = msg.match(/^Building (.+) file…$/);
  if (building) {
    return String(
      i18n.t('toast.exportQueuedMsg', {
        type: building[1],
        defaultValue: msg,
      }),
    );
  }

  const download = msg.match(/^(.+) download started\.$/);
  if (download) {
    return String(
      i18n.t('toast.exportReadyMsg', {
        type: download[1],
        defaultValue: msg,
      }),
    );
  }

  const crossings = msg.match(
    /^(\d+) crossing\(s\) in range — exporting compliance package\.$/,
  );
  if (crossings) {
    return String(
      i18n.t('toast.quarterMsg', {
        count: Number(crossings[1]),
        defaultValue: msg,
      }),
    );
  }

  const ackedCount = msg.match(/^(\d+) alert\(s\) acknowledged\.$/);
  if (ackedCount) {
    return String(
      i18n.t('toast.acknowledgedCount', {
        count: Number(ackedCount[1]),
        defaultValue: msg,
      }),
    );
  }

  const resolvedCount = msg.match(/^(\d+) alert\(s\) resolved\.$/);
  if (resolvedCount) {
    return String(
      i18n.t('toast.resolvedCount', {
        count: Number(resolvedCount[1]),
        defaultValue: msg,
      }),
    );
  }

  const ackedOne = msg.match(/^(.+) acknowledged\.$/);
  if (ackedOne) {
    return String(
      i18n.t('toast.acknowledgedOne', {
        id: ackedOne[1],
        defaultValue: msg,
      }),
    );
  }

  const resolvedOne = msg.match(/^(.+) resolved\.$/);
  if (resolvedOne) {
    return String(
      i18n.t('toast.resolvedOne', {
        id: resolvedOne[1],
        defaultValue: msg,
      }),
    );
  }

  const assigned = msg.match(/^(.+) → (.+)$/);
  if (assigned) {
    return String(
      i18n.t('toast.assignedMsg', {
        id: assigned[1],
        assignee: assigned[2],
        defaultValue: msg,
      }),
    );
  }

  const signedIn = msg.match(/^Signed in as (.+)$/);
  if (signedIn) {
    return String(
      i18n.t('toast.connectedMsg', {
        email: signedIn[1],
        defaultValue: msg,
      }),
    );
  }

  const configure = msg.match(/^(.+) — Traccar custom command sent\.$/);
  if (configure) {
    return String(
      i18n.t('toast.configureQueuedMsg', {
        id: configure[1],
        defaultValue: msg,
      }),
    );
  }

  const reboot = msg.match(/^(.+) — Traccar deviceReboot sent\.$/);
  if (reboot) {
    return String(
      i18n.t('toast.rebootQueuedMsg', {
        id: reboot[1],
        defaultValue: msg,
      }),
    );
  }

  const requeued = msg.match(/^(\d+) device\(s\) re-queued\.$/);
  if (requeued) {
    return String(
      i18n.t('toast.retryingFailuresMsg', {
        count: Number(requeued[1]),
        defaultValue: msg,
      }),
    );
  }

  const fleet = msg.match(
    /^(.+)\. Check your connection or contact your administrator\.$/,
  );
  if (fleet) {
    return String(
      i18n.t('toast.fleetLoadFailedMsg', {
        msg: fleet[1],
        defaultValue: msg,
      }),
    );
  }

  const relocate = msg.match(/^Click the map to relocate [“"](.+)[”"]\.$/);
  if (relocate) {
    return String(
      i18n.t('toast.moveSiteMsg', {
        name: relocate[1],
        defaultValue: msg,
      }),
    );
  }

  const dryRun = msg.match(/^Rows (\d+), skipped (\d+)$/);
  if (dryRun) {
    return String(
      i18n.t('toast.dryRunCompleteMsg', {
        rows: dryRun[1],
        skipped: dryRun[2],
        defaultValue: msg,
      }),
    );
  }

  const imported = msg.match(/^Created (\d+), skipped (\d+)/);
  if (imported) {
    return String(
      i18n.t('toast.importCompleteMsg', {
        created: imported[1],
        skipped: imported[2],
        defaultValue: msg,
      }),
    );
  }

  const photoWarn = msg.match(/^Created, but photo failed: (.+)$/);
  if (photoWarn) {
    return String(
      i18n.t('toast.createdPhotoFailedMsg', {
        error: photoWarn[1],
        defaultValue: msg,
      }),
    );
  }

  return msg;
}
