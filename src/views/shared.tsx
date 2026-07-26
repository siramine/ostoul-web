import type { ReactNode } from 'react';
import type { CityTag, Vehicle, VehicleStatus } from '../data/types';
import { Icon } from '../lib/icons';
import { statusMeta } from '../lib/meta';
import styles from './views.module.css';

export interface FleetMapCanvasProps {
  height?: number | string;
  cities: CityTag[];
  vehicles: Vehicle[];
  onVehicleSelect?: (v: Vehicle) => void;
  selectedId?: string | null;
  showLabelOnSelected?: boolean;
  gridSize?: number;
  footer?: ReactNode;
  children?: ReactNode;
  heatmap?: boolean;
}

const HEAT_BLOBS = [
  { left: '18%', top: '35%', w: 120, h: 90 },
  { left: '42%', top: '28%', w: 100, h: 80 },
  { left: '55%', top: '52%', w: 140, h: 100 },
];

function markerColor(st: VehicleStatus): string {
  return statusMeta(st).color;
}

export function FleetMapCanvas({
  height = 288,
  cities,
  vehicles,
  onVehicleSelect,
  selectedId,
  showLabelOnSelected = false,
  gridSize = 34,
  footer,
  children,
  heatmap = false,
}: FleetMapCanvasProps) {
  return (
    <div className={styles.mapCanvas} style={{ height }}>
      <div
        className={styles.mapGrid}
        style={{ backgroundSize: `${gridSize}px ${gridSize}px` }}
      />
      <div className={styles.mapRoad} />
      {heatmap
        ? HEAT_BLOBS.map((b, i) => (
            <div
              key={i}
              aria-hidden
              style={{
                position: 'absolute',
                left: b.left,
                top: b.top,
                width: b.w,
                height: b.h,
                borderRadius: '50%',
                background: 'var(--accent)',
                opacity: 0.12,
                filter: 'blur(28px)',
                pointerEvents: 'none',
              }}
            />
          ))
        : null}
      {cities.map((c) => (
        <div
          key={c.name}
          className={styles.cityTag}
          style={{ left: `${c.x}%`, top: `${c.y}%` }}
        >
          <span
            style={{
              width: 5,
              height: 5,
              borderRadius: '50%',
              background: 'var(--muted)',
              flex: 'none',
            }}
          />
          {c.name}
        </div>
      ))}
      {vehicles.map((v) => {
        const color = markerColor(v.status);
        const selected = selectedId === v.id;
        const pulse = v.status === 'moving' || v.status === 'critical';
        return (
          <button
            key={v.id}
            type="button"
            className={styles.vehicleMarker}
            style={{ left: `${v.x}%`, top: `${v.y}%`, zIndex: selected ? 4 : 2 }}
            title={v.plate}
            onClick={() => onVehicleSelect?.(v)}
          >
            {selected ? (
              <span
                aria-hidden
                style={{
                  position: 'absolute',
                  inset: -10,
                  borderRadius: '50%',
                  border: '2px solid var(--accent)',
                  opacity: 0.45,
                }}
              />
            ) : null}
            {pulse ? (
              <span
                aria-hidden
                style={{
                  position: 'absolute',
                  inset: -6,
                  borderRadius: '50%',
                  background: color,
                  opacity: 0.25,
                  animation: 'om-ping 2.4s var(--ease) infinite',
                }}
              />
            ) : null}
            <span
              style={{
                display: 'block',
                width: 11,
                height: 11,
                borderRadius: '50%',
                background: color,
                boxShadow: '0 0 0 2px var(--surface), 0 1px 3px rgba(0,0,0,.25)',
              }}
            />
            {selected && showLabelOnSelected ? (
              <span
                style={{
                  position: 'absolute',
                  left: '50%',
                  top: '100%',
                  transform: 'translate(-50%, 6px)',
                  fontSize: '10px',
                  fontWeight: 600,
                  padding: '2px 6px',
                  borderRadius: 5,
                  background: 'var(--surface)',
                  border: '1px solid var(--border)',
                  whiteSpace: 'nowrap',
                  fontVariantNumeric: 'tabular-nums',
                }}
              >
                {v.plate}
              </span>
            ) : null}
          </button>
        );
      })}
      {children}
      {footer ? (
        <div
          style={{
            position: 'absolute',
            right: 8,
            bottom: 7,
            fontSize: '9.5px',
            color: 'var(--muted)',
            background: 'var(--glass)',
            padding: '2px 7px',
            borderRadius: 5,
          }}
        >
          {footer}
        </div>
      ) : null}
    </div>
  );
}

export function LivePulse({ label }: { label?: string }) {
  return (
    <span
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: 6,
        fontSize: '11.5px',
        fontWeight: 600,
        color: 'var(--text-2)',
      }}
    >
      <span style={{ position: 'relative', display: 'flex', width: 8, height: 8 }}>
        <span
          style={{
            position: 'absolute',
            inset: 0,
            borderRadius: '50%',
            background: 'var(--green)',
          }}
        />
        <span
          style={{
            position: 'absolute',
            inset: 0,
            borderRadius: '50%',
            background: 'var(--green)',
            animation: 'om-ping 2.4s var(--ease) infinite',
          }}
        />
      </span>
      {label}
    </span>
  );
}

export function DetailTitleRow({
  title,
  subtitle,
  badge,
}: {
  title: string;
  subtitle?: string;
  badge?: ReactNode;
}) {
  return (
    <div style={{ minWidth: 0 }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
        <h1 className={styles.detailTitle}>{title}</h1>
        {badge}
      </div>
      {subtitle ? <div className={styles.detailSub}>{subtitle}</div> : null}
    </div>
  );
}

export function StatusBadgeFromMeta(meta: { label: string; color: string; bg: string }) {
  return (
    <span
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: 5,
        height: 22,
        padding: '0 9px',
        borderRadius: 6,
        fontSize: '11.5px',
        fontWeight: 600,
        color: meta.color,
        background: meta.bg,
        whiteSpace: 'nowrap',
      }}
    >
      <span
        style={{
          width: 6,
          height: 6,
          borderRadius: '50%',
          background: meta.color,
          flex: 'none',
        }}
      />
      {meta.label}
    </span>
  );
}

export function MetaBadge({ triple }: { triple: [string, string, string] }) {
  const [label, color, background] = triple;
  return (
    <span
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: 5,
        height: 22,
        padding: '0 9px',
        borderRadius: 6,
        fontSize: '11.5px',
        fontWeight: 600,
        color,
        background,
        whiteSpace: 'nowrap',
      }}
    >
      <span
        style={{
          width: 6,
          height: 6,
          borderRadius: '50%',
          background: color,
          flex: 'none',
        }}
      />
      {label}
    </span>
  );
}

export function SectionLink({
  children,
  onClick,
}: {
  children: ReactNode;
  onClick?: () => void;
}) {
  return (
    <button type="button" className={styles.linkAction} onClick={onClick}>
      {children}
      <Icon name="arrow-right" size={14} />
    </button>
  );
}
