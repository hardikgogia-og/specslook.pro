import type { Product } from '../types.ts';

export const AUTO_RESTOCK_DAYS = 7;
// 7 calendar days later means 6 full days between order and delivery (e.g. ordered 23rd -> estimated 30th)
export const ESTIMATED_DELIVERY_DAYS = 7;

export function toIsoDateString(date: Date): string {
  const yyyy = date.getFullYear();
  const mm = String(date.getMonth() + 1).padStart(2, '0');
  const dd = String(date.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}

export function parseDateLocal(input?: string | Date | number | null): Date | null {
  if (!input) return null;
  if (input instanceof Date) {
    if (Number.isNaN(input.getTime())) return null;
    const d = new Date(input.getTime());
    d.setHours(0, 0, 0, 0);
    return d;
  }
  if (typeof input === 'number') {
    const d = new Date(input);
    if (Number.isNaN(d.getTime())) return null;
    d.setHours(0, 0, 0, 0);
    return d;
  }
  const str = String(input).trim();
  if (!str) return null;
  // Exact YYYY-MM-DD parsed as local calendar date to avoid UTC midnight drift
  const isoDateOnly = str.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (isoDateOnly) {
    const d = new Date(Number(isoDateOnly[1]), Number(isoDateOnly[2]) - 1, Number(isoDateOnly[3]));
    d.setHours(0, 0, 0, 0);
    return Number.isNaN(d.getTime()) ? null : d;
  }
  const parsed = new Date(str);
  if (Number.isNaN(parsed.getTime())) return null;
  parsed.setHours(0, 0, 0, 0);
  return parsed;
}

export function addDaysToDate(base: Date, days: number): Date {
  const d = new Date(base.getTime());
  d.setHours(0, 0, 0, 0);
  d.setDate(d.getDate() + days);
  return d;
}

export function addDaysToIso(baseIso: string | undefined, days: number = AUTO_RESTOCK_DAYS): string {
  const base = parseDateLocal(baseIso) || parseDateLocal(new Date())!;
  return toIsoDateString(addDaysToDate(base, days));
}

export function getAutoRestockDate(days: number = AUTO_RESTOCK_DAYS): Date {
  return addDaysToDate(new Date(), days);
}

export function getAutoRestockIso(days: number = AUTO_RESTOCK_DAYS): string {
  return toIsoDateString(getAutoRestockDate(days));
}

export function formatRestockDate(date: Date, options?: { short?: boolean }): string {
  if (options?.short) {
    return date.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
  }
  return date.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
}

export function formatShortNumericDate(date: Date): string {
  const day = date.getDate();
  const month = date.getMonth() + 1;
  const yr = String(date.getFullYear()).slice(-2);
  return `${day}/${month}/${yr}`;
}

export function getEstimatedDeliveryDate(
  createdAt?: string | Date | number | null,
  days: number = ESTIMATED_DELIVERY_DAYS
): Date {
  const base = parseDateLocal(createdAt) || parseDateLocal(new Date())!;
  return addDaysToDate(base, days);
}

export function formatEstimatedDeliveryDate(
  createdAt?: string | Date | number | null,
  days: number = ESTIMATED_DELIVERY_DAYS
): string {
  return formatRestockDate(getEstimatedDeliveryDate(createdAt, days));
}

export function getEstimatedDeliveryIso(
  createdAt?: string | Date | number | null,
  days: number = ESTIMATED_DELIVERY_DAYS
): string {
  return toIsoDateString(getEstimatedDeliveryDate(createdAt, days));
}

export function formatDisplayDeliveryDate(raw?: string | Date | number | null): string | null {
  if (!raw) return null;
  if (typeof raw === 'string') {
    const trimmed = raw.trim();
    if (!trimmed) return null;
    if (trimmed.toLowerCase().includes('dispatches')) return trimmed;
    const parsed = parseDateLocal(trimmed);
    return parsed ? formatRestockDate(parsed) : trimmed;
  }
  const parsed = parseDateLocal(raw);
  return parsed ? formatRestockDate(parsed) : null;
}

export function toDateInputValue(raw?: string | Date | number | null): string {
  if (!raw) return '';
  if (typeof raw === 'string') {
    const trimmed = raw.trim();
    if (!trimmed) return '';
    if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) return trimmed;
    const parsed = parseDateLocal(trimmed);
    return parsed ? toIsoDateString(parsed) : '';
  }
  const parsed = parseDateLocal(raw);
  return parsed ? toIsoDateString(parsed) : '';
}

export function normalizePhoneDigits(phone?: string | null): string {
  return String(phone || '').replace(/\D/g, '');
}

export function isPhoneQuery(query: string): boolean {
  const digits = normalizePhoneDigits(query);
  // Treat as phone lookup if it contains at least 10 digits and only phone punctuation
  return digits.length >= 10 && /^[+\d\s\-()]+$/.test(query.trim());
}

export function phoneMatchesQuery(orderPhone?: string | null, query?: string | null): boolean {
  const queryDigits = normalizePhoneDigits(query);
  if (queryDigits.length < 10) return false;
  const orderDigits = normalizePhoneDigits(orderPhone);
  if (orderDigits.length < 10) return false;
  const qLast10 = queryDigits.slice(-10);
  const oLast10 = orderDigits.slice(-10);
  return oLast10 === qLast10 || orderDigits.includes(queryDigits);
}

export interface ProductRestockInfo {
  isSoldOut: boolean;
  isPreBook: boolean;
  restockDays: number;
  restockDateIso: string;
  restockLabel: string;
  restockShort: string;
  restockNumeric: string;
  dispatchNote: string;
}

/**
 * Automatically treats any sold-out product (stock <= 0) as pre-bookable
 * using its locked restockDate (set once when it went out of stock = soldOutAt + 7 days).
 * Never drifts forward with today's date.
 */
export function getProductRestockInfo(
  product?: Pick<Product, 'stock' | 'preBook' | 'restockDate' | 'soldOutAt' | 'updatedAt' | 'createdAt'> | null,
  days: number = AUTO_RESTOCK_DAYS
): ProductRestockInfo {
  const isSoldOut = Boolean(product && Number(product.stock) <= 0);

  let lockedDate: Date | null = null;
  // 1. Prefer explicitly locked restockDate on the product
  if (product?.restockDate) {
    lockedDate = parseDateLocal(product.restockDate);
  }
  // 2. Otherwise compute deterministically from soldOutAt + 7 days
  if (!lockedDate && product?.soldOutAt) {
    const soldOutDate = parseDateLocal(product.soldOutAt);
    if (soldOutDate) lockedDate = addDaysToDate(soldOutDate, days);
  }
  // 3. Fallback deterministically to product's last update / creation timestamp + 7 days (never shifts daily)
  if (!lockedDate && (product?.updatedAt || product?.createdAt)) {
    const fallbackBase = parseDateLocal(product?.updatedAt || product?.createdAt);
    if (fallbackBase) lockedDate = addDaysToDate(fallbackBase, days);
  }
  // 4. Final fallback if no metadata at all
  if (!lockedDate) {
    lockedDate = getAutoRestockDate(days);
  }

  const restockDateIso = toIsoDateString(lockedDate);
  const restockLabel = formatRestockDate(lockedDate);
  const restockShort = formatRestockDate(lockedDate, { short: true });
  const restockNumeric = formatShortNumericDate(lockedDate);
  const dispatchNote = `Pre-Book — Dispatches on ${restockLabel} (${restockNumeric})`;

  return {
    isSoldOut,
    isPreBook: isSoldOut,
    restockDays: days,
    restockDateIso,
    restockLabel,
    restockShort,
    restockNumeric,
    dispatchNote
  };
}
