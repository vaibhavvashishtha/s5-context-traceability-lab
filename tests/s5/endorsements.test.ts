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

  it('refuses a nominee under 18', () => {
    expect(endorse(policy, { kind: 'NOMINEE', name: 'Anya', age: 12 }, '2026-06-10', '2026-06-10'))
      .toEqual({ ok: false, error: 'MINOR_NOMINEE' });
  });
});
