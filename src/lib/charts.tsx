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

export function TrendChart({ data, className }: TrendChartProps) {
  const W = 320;
  const H = 88;
  const pad = 6;
  const mx = Math.max(...data);
  const mn = Math.min(...data);
  const pts = data.map((v, i) => [
    (i / (data.length - 1)) * W,
    H - ((v - mn) / ((mx - mn) || 1)) * (H - 2 * pad) - pad,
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
