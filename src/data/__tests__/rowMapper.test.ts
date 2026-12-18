import { describe, expect, it } from 'vitest';
import { mapRawRowsToParties } from '../rowMapper';

describe('mapRawRowsToParties', () => {
  it('skips header and blank rows and maps column letters defensively', () => {
    const raw = [
      {
        _row: 1,
        A: 'SR No.',
        B: 'Party',
        C: 'City',
        D: 'State',
        E: 'Standard Target',
        G: 'Standard Target Gift',
        P: 'Total Sale Till Now',
      },
      { _row: 2, A: '1' }, // blank partyName -> skipped
      {
        _row: 3,
        B: 'TULSYAN HEALTH CARE',
        C: 'GORAKHPUR',
        D: 'UTTAR PRADESH',
        E: '₹28,00,000',
        G: '123000',
        H: '6,000',
        I: '129000',
        P: '2848930',
        Q: '15000',
      },
      {
        _row: 4,
        B: 'MARUTI SURGICAL',
        C: 'MUMBAI',
        D: 'MAHARASHTRA',
        E: 600000,
        G: 'Lenovo tab 10.1 inch',
        H: 3600,
        I: 'Motorola Pad 60 Neo',
        P: '361560',
        Q: '2400',
      },
    ];

    const { parties, skippedRows } = mapRawRowsToParties(raw);
    expect(skippedRows).toBe(2);
    expect(parties).toHaveLength(2);
    expect(parties[0]).toMatchObject({
      partyName: 'TULSYAN HEALTH CARE',
      standardTarget: 2800000,
      giftStandard: 123000,
      dmtTargetQty: 6000,
      saleSoFar: 2848930,
      dmtSoldQty: 15000,
    });
    expect(parties[1]).toMatchObject({
      partyName: 'MARUTI SURGICAL',
      giftStandard: null,
      giftStandardLabel: 'Lenovo tab 10.1 inch',
      giftStandardDmt: null,
      giftStandardDmtLabel: 'Motorola Pad 60 Neo',
    });
  });
});
