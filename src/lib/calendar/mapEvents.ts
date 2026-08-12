import type {
  JobSchedule,
  RentalVehicleBlock,
  SchoolCalendarException,
} from '../../data/domains';
import type { Vehicle } from '../../data/types';
import type {
  EventCalendarEventInput,
  EventCalendarResourceInput,
} from '../../components/ui/EventCalendar';
import { vehicleDisplayName } from '../vehicles';

export type CalendarDomain =
  | 'schoolCalendar'
  | 'rentalAvailability'
  | 'jobSchedules';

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
    editable: true,
    startEditable: true,
    durationEditable: false,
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
  if (block.customerName?.trim()) {
    return `${block.customerName} · ${kindLabel}`;
  }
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
  return blocks.map((b) => {
    const manual = !b.agreementId;
    return {
      id: b.id,
      title: rentalTitle(b, labels.get(b.vehicleId), tt),
      start: b.startAt,
      end: b.endAt,
      resourceId: b.vehicleId,
      // Manual blocks can be dragged/resized; agreement windows stay read-only.
      editable: manual,
      startEditable: manual,
      durationEditable: manual,
      classNames: [RENTAL_KIND_CLASS[b.kind] || 'ec-event--blocked'],
      extendedProps: {
        domain: 'rentalAvailability' as const,
        block: b,
      },
    };
  });
}

/** Build resource rows for rental timeline (full fleet when available). */
export function rentalResourcesFromBlocks(
  blocks: RentalVehicleBlock[],
  vehicles: Vehicle[],
): EventCalendarResourceInput[] {
  const labels = vehicleLabelById(vehicles);
  if (vehicles.length > 0) {
    return vehicles.map((v) => ({
      id: v.id,
      title: labels.get(v.id) || v.id,
    }));
  }
  const ids = new Set<string>();
  for (const b of blocks) ids.add(b.vehicleId);
  return [...ids].map((id) => ({
    id,
    title: labels.get(id) || id,
  }));
}

function scheduleTitle(s: JobSchedule): string {
  const name = s.name?.trim() || s.templateName?.trim() || s.id;
  return `${name} · ${s.intervalDays}d`;
}

/** Map recurring job schedules → point events at nextRunAt. */
export function jobSchedulesToEvents(
  schedules: JobSchedule[],
): EventCalendarEventInput[] {
  return schedules
    .filter((s) => !!s.nextRunAt)
    .map((s) => ({
      id: s.id,
      title: scheduleTitle(s),
      start: s.nextRunAt,
      end: s.nextRunAt,
      editable: true,
      startEditable: true,
      durationEditable: false,
      classNames: [
        s.active ? 'ec-event--schedule-active' : 'ec-event--schedule-inactive',
      ],
      extendedProps: {
        domain: 'jobSchedules' as const,
        schedule: s,
      },
    }));
}

export function isoDateOnly(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function toDateTimeLocalFromDate(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  const hh = String(d.getHours()).padStart(2, '0');
  const mm = String(d.getMinutes()).padStart(2, '0');
  return `${y}-${m}-${day}T${hh}:${mm}`;
}

export function mapRentalBlockFromApi(b: Record<string, unknown>): RentalVehicleBlock {
  return {
    id: String(b.id ?? ''),
    vehicleId: String(b.vehicleId ?? ''),
    agreementId: b.agreementId ? String(b.agreementId) : undefined,
    kind: String(b.kind ?? 'reserved'),
    startAt: String(b.startAt ?? ''),
    endAt: String(b.endAt ?? ''),
    notes: b.notes ? String(b.notes) : undefined,
    customerId: b.customerId ? String(b.customerId) : undefined,
    customerName: b.customerName ? String(b.customerName) : undefined,
    agreementStatus: b.agreementStatus ? String(b.agreementStatus) : undefined,
  };
}
