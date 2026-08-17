import type { RentalCustomer } from '../data/domains';

/** Search the renter-history landing table (name, email, phone, national id). */
export function filterRentalCustomers(
  customers: RentalCustomer[],
  query: string,
): RentalCustomer[] {
  const sorted = [...customers].sort((a, b) => a.name.localeCompare(b.name));
  const q = query.trim().toLowerCase();
  if (!q) return sorted;
  return sorted.filter((c) =>
    [c.name, c.email, c.phone, c.nationalId]
      .filter(Boolean)
      .join(' ')
      .toLowerCase()
      .includes(q),
  );
}

export function fmtAvgScore(n?: number | null): string {
  return typeof n === 'number' && Number.isFinite(n) ? n.toFixed(2) : '—';
}
