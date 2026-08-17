import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { describe, expect, it } from 'vitest';
import { TrendChart, trendChartPoints } from './charts';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT =
  true;

function renderTrend(data: number[]): string {
  const el = document.createElement('div');
  document.body.appendChild(el);
  const root = createRoot(el);
  act(() => {
    root.render(<TrendChart data={data} />);
  });
  const html = el.innerHTML;
  act(() => {
    root.unmount();
  });
  el.remove();
  return html;
}

describe('trendChartPoints', () => {
  it('does not divide by length-1 for a single point', () => {
    const pts = trendChartPoints([0]);
    expect(pts).toHaveLength(2);
    for (const [x, y] of pts) {
      expect(Number.isFinite(x)).toBe(true);
      expect(Number.isFinite(y)).toBe(true);
    }
  });

  it('renders a flat line for an empty series', () => {
    const pts = trendChartPoints([]);
    expect(pts).toHaveLength(2);
    expect(pts[0]![0]).toBe(0);
    expect(pts[1]![0]).toBe(320);
    expect(pts[0]![1]).toBe(pts[1]![1]);
    for (const [x, y] of pts) {
      expect(Number.isFinite(x)).toBe(true);
      expect(Number.isFinite(y)).toBe(true);
    }
  });
});

describe('TrendChart', () => {
  it('does not emit SVG NaN for [0] or []', () => {
    expect(renderTrend([0])).not.toMatch(/NaN|Infinity/);
    expect(renderTrend([])).not.toMatch(/NaN|Infinity/);
  });
});
