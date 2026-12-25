import type { Product } from '../types.ts';

export const AUTO_RESTOCK_DAYS = 7;

export function getAutoRestockDate(days: number = AUTO_RESTOCK_DAYS): Date {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  d.setDate(d.getDate() + days);
  return d;
}

export function getAutoRestockIso(days: number = AUTO_RESTOCK_DAYS): string {
  const d = getAutoRestockDate(days);
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}

export function formatRestockDate(date: Date, options?: { short?: boolean }): string {
  if (options?.short) {
    return date.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
  }
  return date.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
}

export interface ProductRestockInfo {
  isSoldOut: boolean;
  isPreBook: boolean;
  restockDays: number;
  restockDateIso: string;
  restockLabel: string;
  restockShort: string;
  dispatchNote: string;
}

/**
 * Automatically treats any sold-out product (stock <= 0) as pre-bookable
 * with an automatic restock & dispatch date 7 days from today.
 */
export function getProductRestockInfo(
  product?: Pick<Product, 'stock' | 'preBook'> | null,
  days: number = AUTO_RESTOCK_DAYS
): ProductRestockInfo {
  const isSoldOut = Boolean(product && Number(product.stock) <= 0);
  const restockDate = getAutoRestockDate(days);
  const restockDateIso = getAutoRestockIso(days);
  const restockLabel = formatRestockDate(restockDate);
  const restockShort = formatRestockDate(restockDate, { short: true });
  const dispatchNote = `Pre-Book — Dispatches on ${restockLabel} (in ${days} days)`;

  return {
    isSoldOut,
    isPreBook: isSoldOut,
    restockDays: days,
    restockDateIso,
    restockLabel,
    restockShort,
    dispatchNote
  };
}
