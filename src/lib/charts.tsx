export interface DonutSegment {
  label: string;
  count: number;
  color: string;
}

export interface TrendChartProps {
  data: number[];
  className?: string;
}

export interface DonutChartProps {
  segments: DonutSegment[];
  className?: string;
}

export interface SparklineProps {
  data: number[];
  color: string;
  fill?: boolean;
  className?: string;
  height?: number;
}

export interface ProgressRingProps {
  pct: number;
  className?: string;
  strokeWidth?: number;
  color?: string;
  trackColor?: string;
}

/** SVG polyline points. Length 0–1 is a flat line so we never divide by length-1. */
export function trendChartPoints(
  data: number[],
  width = 320,
  height = 88,
  pad = 6,
): Array<[number, number]> {
  if (data.length === 0) {
    const y = height * 0.5;
    return [
      [0, y],
      [width, y],
    ];
  }
  const mx = Math.max(...data);
  const mn = Math.min(...data);
  const range = mx - mn || 1;
  const yOf = (v: number) => height - ((v - mn) / range) * (height - 2 * pad) - pad;
  if (data.length === 1) {
    const y = yOf(data[0]!);
    return [
      [0, y],
      [width, y],
    ];
  }
  const span = data.length - 1;
  return data.map((v, i) => [(i / span) * width, yOf(v)]);
}

export function TrendChart({ data, className }: TrendChartProps) {
  const W = 320;
  const H = 88;
  const pts = trendChartPoints(data, W, H, 6);
  const line = pts.map((p) => `${p[0].toFixed(1)},${p[1].toFixed(1)}`).join(' ');
  const area =
    `M0,${H} ` +
    pts.map((p) => `L${p[0].toFixed(1)},${p[1].toFixed(1)}`).join(' ') +
    ` L${W},${H} Z`;

  return (
    <svg
      className={className}
      viewBox={`0 0 ${W} ${H}`}
      preserveAspectRatio="none"
      style={{ width: '100%', height: '112px', display: 'block' }}
    >
      <line
        x1={0}
        y1={H * 0.5}
        x2={W}
        y2={H * 0.5}
        stroke="var(--border)"
        strokeWidth={1}
        vectorEffect="non-scaling-stroke"
        opacity={0.6}
      />
      <path d={area} fill="var(--accent-subtle)" stroke="none" opacity={0.6} />
      <polyline
        points={line}
        fill="none"
        stroke="var(--accent)"
        strokeWidth={2}
        strokeLinejoin="round"
        strokeLinecap="round"
        vectorEffect="non-scaling-stroke"
      />
    </svg>
  );
}

export function DonutChart({ segments, className }: DonutChartProps) {
  const total = segments.reduce((a, s) => a + s.count, 0);
  const R = 54;
  const C = 2 * Math.PI * R;
  const cx = 64;
  const cy = 64;
  const SW = 15;
  let acc = 0;

  const arcs = segments.map((s, i) => {
    const len = (s.count / total) * C;
    const seg = Math.max(0, len - 2.5);
    const el = (
      <circle
        key={i}
        cx={cx}
        cy={cy}
        r={R}
        fill="none"
        stroke={s.color}
        strokeWidth={SW}
        strokeDasharray={`${seg.toFixed(2)} ${(C - seg).toFixed(2)}`}
        strokeDashoffset={(-acc).toFixed(2)}
        transform={`rotate(-90 ${cx} ${cy})`}
      />
    );
    acc += len;
    return el;
  });

  return (
    <svg
      className={className}
      viewBox="0 0 128 128"
      style={{ width: '100%', height: '100%', display: 'block' }}
    >
      <circle
        cx={cx}
        cy={cy}
        r={R}
        fill="none"
        stroke="var(--surface-2)"
        strokeWidth={SW}
      />
      {arcs}
    </svg>
  );
}

export function Sparkline({
  data,
  color,
  fill = false,
  className,
  height = 72,
}: SparklineProps) {
  const W = 300;
  const H = 64;
  const mxv = Math.max(...data);
  const mnv = Math.min(...data);
  const pts = data.map((v, ix) => [
    (ix / (data.length - 1)) * W,
    H - ((v - mnv) / ((mxv - mnv) || 1)) * (H - 8) - 4,
  ]);
  const line = pts.map((p) => `${p[0].toFixed(1)},${p[1].toFixed(1)}`).join(' ');
  const area =
    `M0,${H} ` +
    pts.map((p) => `L${p[0].toFixed(1)},${p[1].toFixed(1)}`).join(' ') +
    ` L${W},${H} Z`;

  return (
    <svg
      className={className}
      viewBox={`0 0 ${W} ${H}`}
      preserveAspectRatio="none"
      style={{ width: '100%', height, display: 'block' }}
    >
      {fill ? (
        <path d={area} fill={color} opacity={0.14} stroke="none" />
      ) : null}
      <polyline
        points={line}
        fill="none"
        stroke={color}
        strokeWidth={2}
        vectorEffect="non-scaling-stroke"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function ProgressRing({
  pct,
  className,
  strokeWidth = 12,
  color = 'var(--accent)',
  trackColor = 'var(--surface-2)',
}: ProgressRingProps) {
  const R = 52;
  const C = 2 * Math.PI * R;
  const dash = (pct / 100) * C;
  const cx = 64;
  const cy = 64;

  return (
    <svg
      className={className}
      viewBox="0 0 128 128"
      style={{ width: '100%', height: '100%', display: 'block' }}
    >
      <circle
        cx={cx}
        cy={cy}
        r={R}
        fill="none"
        stroke={trackColor}
        strokeWidth={strokeWidth}
      />
      <circle
        cx={cx}
        cy={cy}
        r={R}
        fill="none"
        stroke={color}
        strokeWidth={strokeWidth}
        strokeDasharray={`${dash.toFixed(1)} ${(C - dash).toFixed(1)}`}
        transform={`rotate(-90 ${cx} ${cy})`}
        strokeLinecap="round"
      />
    </svg>
  );
}

export interface ColdChainSeriesPoint {
  t: string;
  avg: number;
}

export interface ColdChainTimeWindow {
  from: string;
  to: string;
}

export interface ColdChainSeriesChartProps {
  points: ColdChainSeriesPoint[];
  from: string;
  to: string;
  doorIntervals?: ColdChainTimeWindow[];
  excursionWindows?: ColdChainTimeWindow[];
  thresholdMin?: number | null;
  thresholdMax?: number | null;
  className?: string;
  height?: number;
}

function xOf(iso: string, fromMs: number, spanMs: number, W: number): number {
  const t = Date.parse(iso);
  if (!Number.isFinite(t) || spanMs <= 0) return 0;
  return ((t - fromMs) / spanMs) * W;
}

/** Temp/humidity series with door-open bands + excursion overlays (O13 CC2). */
export function ColdChainSeriesChart({
  points,
  from,
  to,
  doorIntervals = [],
  excursionWindows = [],
  thresholdMin,
  thresholdMax,
  className,
  height = 160,
}: ColdChainSeriesChartProps) {
  const W = 480;
  const H = 120;
  const pad = 8;
  const fromMs = Date.parse(from);
  const toMs = Date.parse(to);
  const spanMs = Math.max(1, toMs - fromMs);

  const vals = points.map((p) => p.avg).filter((v) => Number.isFinite(v));
  let mn = vals.length ? Math.min(...vals) : 0;
  let mx = vals.length ? Math.max(...vals) : 1;
  if (typeof thresholdMin === 'number' && Number.isFinite(thresholdMin)) {
    mn = Math.min(mn, thresholdMin);
  }
  if (typeof thresholdMax === 'number' && Number.isFinite(thresholdMax)) {
    mx = Math.max(mx, thresholdMax);
  }
  if (mx === mn) {
    mx = mn + 1;
  }
  const yOf = (v: number) => H - ((v - mn) / (mx - mn)) * (H - 2 * pad) - pad;

  const pts = points
    .filter((p) => Number.isFinite(p.avg) && Number.isFinite(Date.parse(p.t)))
    .map((p) => [xOf(p.t, fromMs, spanMs, W), yOf(p.avg)] as const);
  const line = pts.map((p) => `${p[0].toFixed(1)},${p[1].toFixed(1)}`).join(' ');
  const area =
    pts.length > 0
      ? `M${pts[0][0].toFixed(1)},${H} ` +
        pts.map((p) => `L${p[0].toFixed(1)},${p[1].toFixed(1)}`).join(' ') +
        ` L${pts[pts.length - 1][0].toFixed(1)},${H} Z`
      : '';

  return (
    <svg
      className={className}
      viewBox={`0 0 ${W} ${H}`}
      preserveAspectRatio="none"
      style={{ width: '100%', height, display: 'block' }}
      role="img"
    >
      {doorIntervals.map((d, i) => {
        const x1 = xOf(d.from, fromMs, spanMs, W);
        const x2 = xOf(d.to, fromMs, spanMs, W);
        const w = Math.max(2, x2 - x1);
        return (
          <rect
            key={`door-${i}`}
            x={x1}
            y={0}
            width={w}
            height={H}
            fill="var(--warning, #c47800)"
            opacity={0.16}
          />
        );
      })}
      {excursionWindows.map((e, i) => {
        const x1 = xOf(e.from, fromMs, spanMs, W);
        const x2 = xOf(e.to, fromMs, spanMs, W);
        const w = Math.max(2, x2 - x1);
        return (
          <rect
            key={`exc-${i}`}
            x={x1}
            y={0}
            width={w}
            height={H}
            fill="var(--danger, #c0392b)"
            opacity={0.12}
          />
        );
      })}
      {typeof thresholdMin === 'number' && Number.isFinite(thresholdMin) ? (
        <line
          x1={0}
          y1={yOf(thresholdMin)}
          x2={W}
          y2={yOf(thresholdMin)}
          stroke="var(--muted)"
          strokeWidth={1}
          strokeDasharray="4 3"
          vectorEffect="non-scaling-stroke"
        />
      ) : null}
      {typeof thresholdMax === 'number' && Number.isFinite(thresholdMax) ? (
        <line
          x1={0}
          y1={yOf(thresholdMax)}
          x2={W}
          y2={yOf(thresholdMax)}
          stroke="var(--muted)"
          strokeWidth={1}
          strokeDasharray="4 3"
          vectorEffect="non-scaling-stroke"
        />
      ) : null}
      {area ? <path d={area} fill="var(--accent-subtle)" stroke="none" opacity={0.55} /> : null}
      {pts.length > 1 ? (
        <polyline
          points={line}
          fill="none"
          stroke="var(--accent)"
          strokeWidth={2}
          strokeLinejoin="round"
          strokeLinecap="round"
          vectorEffect="non-scaling-stroke"
        />
      ) : null}
    </svg>
  );
}
