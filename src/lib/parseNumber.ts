/**
 * Defensively parses a spreadsheet cell into a finite number or null.
 * Strips currency symbols (₹, $, Rs, INR), commas, and whitespace.
 * Never fabricates missing values: blank, non-numeric, or invalid values return null.
 */
export function parseNumber(raw: unknown): number | null {
  if (raw === null || raw === undefined) return null;
  if (typeof raw === 'number') {
    return Number.isFinite(raw) ? raw : null;
  }

  const trimmed = String(raw).trim();
  if (!trimmed) return null;

  // Reject obvious placeholder dashes or N/A tokens
  if (/^[-–—]+$/.test(trimmed) || /^(n\/?a|na|nil|null|none)$/i.test(trimmed)) {
    return null;
  }

  // Strip currency symbols/prefixes, commas, and whitespace/NBSP
  const cleaned = trimmed
    .replace(/[\u00A0\s,]/g, '')
    .replace(/^(₹|\$|Rs\.?|INR)+/i, '')
    .replace(/₹|\$/g, '');

  if (!cleaned || !/^[+-]?(\d+\.?\d*|\.\d+)$/.test(cleaned)) {
    return null;
  }

  const num = Number(cleaned);
  return Number.isFinite(num) ? num : null;
}

export interface ParsedGiftCell {
  value: number | null;
  textLabel: string | null;
}

/**
 * Parses a gift column cell which may hold either a rupee value (e.g. 64000, "₹64,000")
 * or a physical product gift description (e.g. "Voltas 1.5 tan Ac", "Lenovo tab...").
 * Numeric gift amounts yield `{ value, textLabel: null }`.
 * Non-numeric descriptions yield `{ value: null, textLabel }` so numeric sums never fabricate amounts.
 */
export function parseGiftCell(raw: unknown): ParsedGiftCell {
  if (raw === null || raw === undefined) {
    return { value: null, textLabel: null };
  }

  const numeric = parseNumber(raw);
  if (numeric !== null) {
    return { value: numeric, textLabel: null };
  }

  const text = String(raw).trim();
  if (!text || /^[-–—]+$/.test(text) || /^(n\/?a|na|nil|null|none)$/i.test(text)) {
    return { value: null, textLabel: null };
  }

  return { value: null, textLabel: text };
}

/**
 * Cleans a string cell (party name, city, state). Returns empty string if blank.
 */
export function parseText(raw: unknown): string {
  if (raw === null || raw === undefined) return '';
  return String(raw).replace(/\s+/g, ' ').trim();
}
