import type { OstoulContextValue } from './OstoulProvider';
import { manageAsset } from './catalogActions';
import type { Device, Driver, Vehicle } from '../data/types';

const emptyVehicle = (partial: Partial<Vehicle> & { id: string; plate: string }): Vehicle => ({
  model: '—',
  driver: '—',
  group: '—',
  cls: '—',
  status: 'offline',
  speed: 0,
  heading: 0,
  city: '—',
  odo: 0,
  fuel: 0,
  device: '—',
  addr: '—',
  updated: '—',
  lat: null,
  lng: null,
  x: 0,
  y: 0,
  ...partial,
});

const emptyDriver = (
  partial: Partial<Driver> & { id: string; name: string },
): Driver => ({
  status: 'off-duty',
  vehicle: '—',
  phone: '—',
  license: 'valid',
  safety: null,
  lastTrip: '—',
  ...partial,
});

const emptyDevice = (
  partial: Partial<Device> & { id: string; serial: string },
): Device => ({
  imei: '—',
  model: '—',
  vehicle: '—',
  firmware: '—',
  state: 'offline',
  lastMsg: '—',
  signal: null,
  battery: null,
  mapped: false,
  ...partial,
});

/** Deep-link into reliability vehicle drawer (timeline + ops context). */
export const RELIABILITY_VEHICLE_KEY = 'ostoul.reliabilityVehicleId';

export function linkReliabilityVehicle(
  app: OstoulContextValue,
  vehicleId?: string | null,
): (() => void) | undefined {
  const key = String(vehicleId || '').trim();
  if (!key) return undefined;
  return () => {
    sessionStorage.setItem(RELIABILITY_VEHICLE_KEY, key);
    app.navigate('reliability');
  };
}

/** Open vehicle detail by id or plate. */
export function linkVehicle(
  app: OstoulContextValue,
  idOrPlate?: string | null,
): (() => void) | undefined {
  const key = String(idOrPlate || '').trim();
  if (!key || key === '—') return undefined;
  return () => {
    const found =
      app.vehicles.find((v) => v.id === key || v.plate === key) ||
      null;
    if (found) {
      app.openVehicleDetail(found);
      return;
    }
    app.openVehicleDetail(emptyVehicle({ id: key, plate: key }));
  };
}

/** Open driver detail by id or name. */
export function linkDriver(
  app: OstoulContextValue,
  idOrName?: string | null,
): (() => void) | undefined {
  const key = String(idOrName || '').trim();
  if (!key || key === '—') return undefined;
  return () => {
    const found =
      app.catalog.drivers.find((d) => d.id === key || d.name === key) || null;
    if (found) {
      app.openDriver(found);
      return;
    }
    app.openDriver(emptyDriver({ id: key, name: key }));
  };
}

/** Open device detail by id or serial. */
export function linkDevice(
  app: OstoulContextValue,
  idOrSerial?: string | null,
): (() => void) | undefined {
  const key = String(idOrSerial || '').trim();
  if (!key || key === '—') return undefined;
  return () => {
    const found =
      app.devices.find((d) => d.id === key || d.serial === key) || null;
    if (found) {
      app.openDevice(found);
      return;
    }
    app.openDevice(emptyDevice({ id: key, serial: key }));
  };
}

/** Open asset manage form by id (assets have no dedicated detail view). */
export function linkAsset(
  app: OstoulContextValue,
  assetId?: string | null,
): (() => void) | undefined {
  const key = String(assetId || '').trim();
  if (!key || key === '—') return undefined;
  return () => {
    const found = app.catalog.assets.find((a) => a.id === key);
    if (found) {
      void manageAsset(app, found);
      return;
    }
    app.pushToast({
      tone: 'warning',
      title: 'Asset not loaded',
      msg: `Open Assets to load catalog, then retry (${key}).`,
    });
    app.navigate('assets');
  };
}
