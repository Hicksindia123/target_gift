import { describe, expect, it } from 'vitest';
import { parseGiftCell, parseNumber } from '../parseNumber';

describe('parseNumber', () => {
  it('parses plain numbers and numeric strings', () => {
    expect(parseNumber(42000)).toBe(42000);
    expect(parseNumber('42000.5')).toBe(42000.5);
  });

  it('strips currency symbols, commas, and spaces', () => {
    expect(parseNumber('₹ 12,40,000')).toBe(1240000);
    expect(parseNumber('Rs. 64,500.25')).toBe(64500.25);
    expect(parseNumber('INR 1,500')).toBe(1500);
    expect(parseNumber('  9,000  ')).toBe(9000);
  });

  it('returns null for blank, dash, N/A, or non-numeric strings', () => {
    expect(parseNumber(null)).toBeNull();
    expect(parseNumber(undefined)).toBeNull();
    expect(parseNumber('')).toBeNull();
    expect(parseNumber('   ')).toBeNull();
    expect(parseNumber('-')).toBeNull();
    expect(parseNumber('N/A')).toBeNull();
    expect(parseNumber('Voltas 1.5 tan Ac')).toBeNull();
    expect(parseNumber(NaN)).toBeNull();
  });
});

describe('parseGiftCell', () => {
  it('returns numeric value for rupee amounts and textLabel for product descriptions', () => {
    expect(parseGiftCell('₹40,000')).toEqual({ value: 40000, textLabel: null });
    expect(parseGiftCell('Voltas 1.5 tan Ac')).toEqual({
      value: null,
      textLabel: 'Voltas 1.5 tan Ac',
    });
    expect(parseGiftCell('')).toEqual({ value: null, textLabel: null });
  });
});
