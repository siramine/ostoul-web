export type NavLiveBadge = { label: string; tone?: 'critical' | 'warn' };

/** Open-exception counts used to badge idle vertical groups (not every nav item). */
export type VerticalExceptionCounts = {
  rentalOverdue: number;
  wasteMisses: number;
  coldChainOpen: number;
};

export const EMPTY_VERTICAL_EXCEPTIONS: VerticalExceptionCounts = {
  rentalOverdue: 0,
  wasteMisses: 0,
  coldChainOpen: 0,
};

/**
 * Badge only Rental / Waste / Cold-chain when they have open exceptions.
 * Construction and field service stay quiet even when empty.
 */
export function verticalGroupBadges(
  counts: VerticalExceptionCounts,
): Partial<Record<string, NavLiveBadge>> {
  const out: Partial<Record<string, NavLiveBadge>> = {};
  if (counts.rentalOverdue > 0) {
    out.Rental = { label: String(counts.rentalOverdue), tone: 'warn' };
  }
  if (counts.wasteMisses > 0) {
    out.Waste = { label: String(counts.wasteMisses), tone: 'warn' };
  }
  if (counts.coldChainOpen > 0) {
    out['Cold-chain'] = { label: String(counts.coldChainOpen), tone: 'critical' };
  }
  return out;
}

export function todayISODate(now = new Date()): string {
  return now.toISOString().slice(0, 10);
}
