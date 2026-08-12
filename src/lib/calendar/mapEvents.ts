import type {
  RentalVehicleBlock,
  SchoolCalendarException,
} from '../../data/domains';
import type { Vehicle } from '../../data/types';
import type {
  EventCalendarEventInput,
  EventCalendarResourceInput,
} from '../../components/ui/EventCalendar';
import { vehicleDisplayName } from '../vehicles';

export type CalendarDomain = 'schoolCalendar' | 'rentalAvailability';

const SCHOOL_KIND_CLASS: Record<string, string> = {
  no_service: 'ec-event--no-service',
  alt_route: 'ec-event--alt-route',
};

const RENTAL_KIND_CLASS: Record<string, string> = {
  reserved: 'ec-event--reserved',
  out: 'ec-event--out',
  maintenance: 'ec-event--maintenance',
  blocked: 'ec-event--blocked',
};

function schoolTitle(
  ex: SchoolCalendarException,
  routeName?: string,
  tt?: (key: string, fallback: string) => string,
): string {
  const kindLabel =
    ex.kind === 'alt_route'
      ? tt?.('calendar.kind.altRoute', 'Alt route') ?? 'Alt route'
      : tt?.('calendar.kind.noService', 'No service') ?? 'No service';
  if (ex.name?.trim()) return `${ex.name} · ${kindLabel}`;
  if (routeName) return `${routeName} · ${kindLabel}`;
  return kindLabel;
}

/** Map school calendar exceptions → all-day EventCalendar events. */
export function schoolExceptionsToEvents(
  exceptions: SchoolCalendarException[],
  routeNameById: Map<string, string>,
  tt?: (key: string, fallback: string) => string,
): EventCalendarEventInput[] {
  return exceptions.map((ex) => ({
    id: ex.id,
    title: schoolTitle(
      ex,
      ex.routeId ? routeNameById.get(ex.routeId) : undefined,
      tt,
    ),
    start: ex.date,
    end: ex.date,
    allDay: true,
    classNames: [SCHOOL_KIND_CLASS[ex.kind] || 'ec-event--no-service'],
    extendedProps: {
      domain: 'schoolCalendar' as const,
      exception: ex,
    },
  }));
}

function rentalTitle(
  block: RentalVehicleBlock,
  vehicleLabel: string | undefined,
  tt?: (key: string, fallback: string) => string,
): string {
  const kindKey = `calendar.kind.${block.kind}`;
  const kindLabel = tt?.(kindKey, block.kind) ?? block.kind;
  const who = vehicleLabel || block.vehicleId;
  return `${who} · ${kindLabel}`;
}

function vehicleLabelById(vehicles: Vehicle[]): Map<string, string> {
  const m = new Map<string, string>();
  for (const v of vehicles) {
    m.set(v.id, vehicleDisplayName(v));
  }
  return m;
}

/** Map rental vehicle blocks → timed events bound to vehicle resources. */
export function rentalBlocksToEvents(
  blocks: RentalVehicleBlock[],
  vehicles: Vehicle[],
  tt?: (key: string, fallback: string) => string,
): EventCalendarEventInput[] {
  const labels = vehicleLabelById(vehicles);
  return blocks.map((b) => ({
    id: b.id,
    title: rentalTitle(b, labels.get(b.vehicleId), tt),
    start: b.startAt,
    end: b.endAt,
    resourceId: b.vehicleId,
    classNames: [RENTAL_KIND_CLASS[b.kind] || 'ec-event--blocked'],
    extendedProps: {
      domain: 'rentalAvailability' as const,
      block: b,
    },
  }));
}

/** Build resource rows for rental timeline (vehicles with blocks + known fleet). */
export function rentalResourcesFromBlocks(
  blocks: RentalVehicleBlock[],
  vehicles: Vehicle[],
): EventCalendarResourceInput[] {
  const labels = vehicleLabelById(vehicles);
  const ids = new Set<string>();
  for (const b of blocks) ids.add(b.vehicleId);
  return [...ids].map((id) => ({
    id,
    title: labels.get(id) || id,
  }));
}

export function isoDateOnly(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}
