// Endorsement tests.
import { describe, expect, it } from 'vitest';
import { endorse, type PolicyState } from '../../src/endorsements/endorsements.js';

const policy: PolicyState = {
  number: 'KGI-HOME-2026-004417', startDate: '2026-01-01', endDate: '2026-12-31',
  sumInsuredPaise: 20_00_000_00, annualPremiumPaise: 36_500_00, openClaim: false, endorsementCount: 2,
};
const address = { kind: 'ADDRESS' as const, line1: '7 MG Road', city: 'Pune', pincode: '411001' };

describe('endorsements', () => {
  it('refuses a change that takes effect in the past', () => {
    expect(endorse(policy, address, '2026-06-09', '2026-06-10')).toEqual({ ok: false, error: 'BACKDATED' });
  });

  it('numbers endorsements in order for each policy', () => {
    const r = endorse(policy, address, '2026-06-10', '2026-06-10');
    expect(r.ok && r.number).toBe(3);
  });

  it('charges nothing for an address change', () => {
    const r = endorse(policy, address, '2026-06-10', '2026-06-10');
    expect(r.ok && r.premiumDeltaPaise).toBe(0);
  });

  it('refuses a nominee under 18 unless a guardian is named', () => {
    expect(endorse(policy, { kind: 'NOMINEE', name: 'Anya', age: 12 }, '2026-06-10', '2026-06-10'))
      .toEqual({ ok: false, error: 'MINOR_NOMINEE' });
    const r = endorse(policy, { kind: 'NOMINEE', name: 'Anya', age: 12, guardian: 'Ritu Shah' }, '2026-06-10', '2026-06-10');
    expect(r.ok).toBe(true);
  });

  it('charges extra premium for a higher sum insured, pro rata for the days left (both ends counted)', () => {
    const r = endorse(policy, { kind: 'SUM_INSURED', newSumInsuredPaise: 25_00_000_00 }, '2026-07-02', '2026-07-01');
    // 183 days left (2 Jul to 31 Dec), 25% more cover: ₹36,500 × 0.25 × 183/365 + ₹100 fee
    expect(r.ok && r.premiumDeltaPaise).toBe(4_575_00 + 100_00);
  });

  it('refers a sum insured increase of more than 50% to underwriting', () => {
    const r = endorse(policy, { kind: 'SUM_INSURED', newSumInsuredPaise: 31_00_000_00 }, '2026-07-02', '2026-07-01');
    expect(r.ok && r.status).toBe('PENDING_UNDERWRITING');
  });

  it('allows only an address change while a claim is open', () => {
    const busy = { ...policy, openClaim: true };
    expect(endorse(busy, { kind: 'NOMINEE', name: 'Anya', age: 30 }, '2026-06-10', '2026-06-10'))
      .toEqual({ ok: false, error: 'OPEN_CLAIM' });
    expect(endorse(busy, address, '2026-06-10', '2026-06-10').ok).toBe(true);
  });
});
