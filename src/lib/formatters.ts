import { config } from '../config';

const inrFormatter = new Intl.NumberFormat(config.LOCALE, {
  style: 'currency',
  currency: config.CURRENCY,
  maximumFractionDigits: 0,
});

const inrDecimalFormatter = new Intl.NumberFormat(config.LOCALE, {
  style: 'currency',
  currency: config.CURRENCY,
  minimumFractionDigits: 0,
  maximumFractionDigits: 2,
});

const numberFormatter = new Intl.NumberFormat(config.LOCALE, {
  maximumFractionDigits: 0,
});

/**
 * Formats a number as Indian Rupee currency (₹12,34,567).
 * Returns "—" for null, undefined, or non-finite numbers.
 */
export function formatINR(value: number | null | undefined, allowDecimals = false): string {
  if (value === null || value === undefined || !Number.isFinite(value)) {
    return '—';
  }
  return allowDecimals ? inrDecimalFormatter.format(value) : inrFormatter.format(Math.round(value));
}

/**
 * Formats large INR values compactly with Indian units (K, L for Lakh, Cr for Crore).
 * Returns "—" for missing values.
 */
export function formatINRCompact(value: number | null | undefined): string {
  if (value === null || value === undefined || !Number.isFinite(value)) {
    return '—';
  }
  const abs = Math.abs(value);
  const sign = value < 0 ? '-' : '';
  if (abs >= 1_00_00_000) {
    return `${sign}₹${(abs / 1_00_00_000).toFixed(2).replace(/\.00$/, '')} Cr`;
  }
  if (abs >= 1_00_000) {
    return `${sign}₹${(abs / 1_00_000).toFixed(2).replace(/\.00$/, '')} L`;
  }
  if (abs >= 1_000) {
    return `${sign}₹${(abs / 1_000).toFixed(1).replace(/\.0$/, '')} K`;
  }
  return inrFormatter.format(Math.round(value));
}

/**
 * Formats a quantity or count using Indian digit grouping.
 */
export function formatQty(value: number | null | undefined): string {
  if (value === null || value === undefined || !Number.isFinite(value)) {
    return '—';
  }
  return numberFormatter.format(Math.round(value));
}

/**
 * Formats a percentage value (0..100+) cleanly.
 */
export function formatPct(value: number | null | undefined, decimals = 1): string {
  if (value === null || value === undefined || !Number.isFinite(value)) {
    return '—';
  }
  return `${value.toFixed(decimals).replace(/\.0$/, '')}%`;
}
