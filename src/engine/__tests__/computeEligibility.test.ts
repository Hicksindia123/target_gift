import { describe, expect, it } from 'vitest';
import { computeEligibility } from '../computeEligibility';
import type { PartyInputRow } from '../../types';

function makeParty(overrides: Partial<PartyInputRow> = {}): PartyInputRow {
  return {
    id: 'row-1',
    rowNumber: 2,
    partyName: 'Test Surgicals',
    city: 'Lucknow',
    state: 'UTTAR PRADESH',
    standardTarget: 1000000,
    giftStandard: 40000,
    giftStandardLabel: null,
    dmtTargetQty: 3000,
    giftStandardDmt: 45000,
    giftStandardDmtLabel: null,
    altTarget: 1500000,
    giftAlt: 60000,
    giftAltLabel: null,
    altDmtQty: 4000,
    giftAltDmt: 65000,
    giftAltDmtLabel: null,
    saleSoFar: 0,
    dmtSoldQty: 0,
    ...overrides,
  };
}

describe('computeEligibility', () => {
  it('returns NONE when saleSoFar is below standardTarget', () => {
    const res = computeEligibility(makeParty({ saleSoFar: 950000, dmtSoldQty: 5000 }));
    expect(res.tier).toBe('NONE');
    expect(res.giftValue).toBe(0);
    expect(res.humanLabel).toBe('Not yet eligible');
    expect(res.saleMetStandard).toBe(false);
    expect(res.dmtMetStandard).toBe(true);
    expect(res.progress.saleVsStandardPct).toBeCloseTo(95);
    expect(res.nextUnlock.nextTier).toBe('STANDARD');
    expect(res.nextUnlock.saleRemaining).toBe(50000);
    expect(res.nextUnlock.text).toContain('₹50,000 more sale');
  });

  it('returns STANDARD when sale meets standardTarget but DMT is below dmtTargetQty', () => {
    const res = computeEligibility(makeParty({ saleSoFar: 1000000, dmtSoldQty: 2500 }));
    expect(res.tier).toBe('STANDARD');
    expect(res.giftValue).toBe(40000);
    expect(res.humanLabel).toBe('Standard ✓ (₹40,000)');
    expect(res.nextUnlock.nextTier).toBe('STANDARD_DMT');
    expect(res.nextUnlock.dmtRemaining).toBe(500);
    expect(res.nextUnlock.text).toContain('500 more DMT-102');
  });

  it('returns STANDARD_DMT when sale and DMT meet standard thresholds', () => {
    const res = computeEligibility(makeParty({ saleSoFar: 1200000, dmtSoldQty: 3000 }));
    expect(res.tier).toBe('STANDARD_DMT');
    expect(res.giftValue).toBe(45000);
    expect(res.humanLabel).toBe('Standard + DMT-102 ✓ (₹45,000)');
    expect(res.nextUnlock.nextTier).toBe('ALT');
    expect(res.nextUnlock.saleRemaining).toBe(300000);
  });

  it('returns ALT when altTarget is met without altDmtQty', () => {
    const res = computeEligibility(makeParty({ saleSoFar: 1500000, dmtSoldQty: 3500 }));
    expect(res.tier).toBe('ALT');
    expect(res.giftValue).toBe(60000);
    expect(res.humanLabel).toBe('Alternate ✓ (₹60,000)');
    expect(res.nextUnlock.nextTier).toBe('ALT_DMT');
    expect(res.nextUnlock.dmtRemaining).toBe(500);
  });

  it('returns ALT_DMT when both altTarget and altDmtQty are met', () => {
    const res = computeEligibility(makeParty({ saleSoFar: 1600000, dmtSoldQty: 4200 }));
    expect(res.tier).toBe('ALT_DMT');
    expect(res.giftValue).toBe(65000);
    expect(res.humanLabel).toBe('Alternate + DMT-102 ✓ (₹65,000)');
    expect(res.nextUnlock.nextTier).toBeNull();
    expect(res.nextUnlock.text).toBe('Top tier achieved ✓');
  });

  it('treats blank DMT threshold as N/A so base gift stands', () => {
    const res = computeEligibility(
      makeParty({
        dmtTargetQty: null,
        giftStandardDmt: 45000,
        altTarget: null,
        saleSoFar: 1100000,
        dmtSoldQty: 5000,
      })
    );
    expect(res.tier).toBe('STANDARD');
    expect(res.giftValue).toBe(40000);
    expect(res.nextUnlock.nextTier).toBeNull();
  });

  it('treats absent altTarget as unreachable', () => {
    const res = computeEligibility(
      makeParty({
        altTarget: null,
        giftAlt: 60000,
        saleSoFar: 9999999,
        dmtSoldQty: 99999,
      })
    );
    expect(res.tier).toBe('STANDARD_DMT');
    expect(res.giftValue).toBe(45000);
    expect(res.saleMetAlt).toBe(false);
    expect(res.nextUnlock.nextTier).toBeNull();
  });

  it('falls back to nearest lower defined gift when higher gift column is blank', () => {
    const resStdDmt = computeEligibility(
      makeParty({
        giftStandard: 40000,
        giftStandardDmt: null,
        saleSoFar: 1100000,
        dmtSoldQty: 3500,
      })
    );
    expect(resStdDmt.tier).toBe('STANDARD');
    expect(resStdDmt.giftValue).toBe(40000);

    const resAltBlank = computeEligibility(
      makeParty({
        giftStandard: 40000,
        giftStandardDmt: 45000,
        giftAlt: null,
        saleSoFar: 1550000,
        dmtSoldQty: 3500,
      })
    );
    expect(resAltBlank.tier).toBe('ALT');
    expect(resAltBlank.giftValue).toBe(45000);
  });

  it('supports additive gift stacking when ALT tier is reached', () => {
    const resAlt = computeEligibility(
      makeParty({ saleSoFar: 1500000, dmtSoldQty: 3000 }),
      { giftStacking: 'additive' }
    );
    expect(resAlt.tier).toBe('ALT');
    // Standard+DMT (45000) + Alt (60000) = 105000
    expect(resAlt.giftValue).toBe(105000);

    const resAltNoStdDmt = computeEligibility(
      makeParty({ saleSoFar: 1500000, dmtSoldQty: 1000 }),
      { giftStacking: 'additive' }
    );
    expect(resAltNoStdDmt.tier).toBe('ALT');
    // Standard (40000) + Alt (60000) = 100000
    expect(resAltNoStdDmt.giftValue).toBe(100000);

    const resAltDmt = computeEligibility(
      makeParty({ saleSoFar: 1600000, dmtSoldQty: 4500 }),
      { giftStacking: 'additive' }
    );
    expect(resAltDmt.tier).toBe('ALT_DMT');
    // Standard+DMT (45000) + Alt+DMT (65000) = 110000
    expect(resAltDmt.giftValue).toBe(110000);
  });

  it('supports non-numeric product gift descriptions without fabricating numeric value', () => {
    const res = computeEligibility(
      makeParty({
        giftStandard: null,
        giftStandardLabel: 'Lenovo tab 10.1inch 4Ram+128Rom',
        giftStandardDmt: null,
        giftStandardDmtLabel: 'Double Door Refrigerator',
        saleSoFar: 1050000,
        dmtSoldQty: 3200,
      })
    );
    expect(res.tier).toBe('STANDARD_DMT');
    expect(res.giftValue).toBeNull();
    expect(res.giftLabel).toBe('Double Door Refrigerator');
    expect(res.giftKind).toBe('ITEM');
    expect(res.humanLabel).toBe('Standard + DMT-102 ✓ (Double Door Refrigerator)');
  });

  it('handles null saleSoFar and null dmtSoldQty safely without false positives', () => {
    const res = computeEligibility(
      makeParty({
        standardTarget: 0,
        dmtTargetQty: 0,
        saleSoFar: null,
        dmtSoldQty: null,
      })
    );
    expect(res.tier).toBe('NONE');
    expect(res.saleMetStandard).toBe(false);
    expect(res.dmtMetStandard).toBe(false);
    expect(res.giftValue).toBe(0);
  });
});
