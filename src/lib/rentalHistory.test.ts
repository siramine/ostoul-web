import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import type { RentalCustomer } from '../data/domains';
import { filterRentalCustomers, fmtAvgScore } from './rentalHistory';

function customer(partial: Partial<RentalCustomer> & Pick<RentalCustomer, 'id' | 'name'>): RentalCustomer {
  return {
    blacklisted: false,
    ...partial,
  };
}

describe('filterRentalCustomers', () => {
  const rows = [
    customer({ id: '2', name: 'Zahra', email: 'z@atlas.ma', completedAgreementCount: 1 }),
    customer({ id: '1', name: 'Amine', phone: '0612', avgOverall: 4.2 }),
  ];

  it('sorts by name and keeps every renter when the query is blank', () => {
    expect(filterRentalCustomers(rows, '  ').map((c) => c.id)).toEqual(['1', '2']);
  });

  it('matches name, email, or phone', () => {
    expect(filterRentalCustomers(rows, 'zah').map((c) => c.id)).toEqual(['2']);
    expect(filterRentalCustomers(rows, 'ATLAS').map((c) => c.id)).toEqual(['2']);
    expect(filterRentalCustomers(rows, '0612').map((c) => c.id)).toEqual(['1']);
  });
});

describe('fmtAvgScore', () => {
  it('formats finite averages and dashes missing scores', () => {
    expect(fmtAvgScore(4.2)).toBe('4.20');
    expect(fmtAvgScore(0)).toBe('0.00');
    expect(fmtAvgScore(undefined)).toBe('—');
    expect(fmtAvgScore(Number.NaN)).toBe('—');
  });
});

describe('renter history landing', () => {
  it('lists customers instead of auto-picking the first renter', () => {
    const src = readFileSync('src/views/RentalCustomerHistoryView.tsx', 'utf8');
    expect(src).not.toMatch(/customers\[0\]\?\.id/);
    expect(src).toMatch(/filterRentalCustomers/);
    expect(src).toMatch(/searchCustomers/);
  });
});
