// Claims service tests.
import { beforeEach, describe, expect, it } from 'vitest';
import { type Claim, fileClaim, moveClaim, type Policy, releaseFraudHold, resetClaimIds } from '../../src/claims/claims.js';

const policy: Policy = {
  number: 'KGI-HOME-2026-004417', startDate: '2026-01-01', endDate: '2026-12-31', status: 'ACTIVE',
  sumInsuredPaise: 20_00_000_00, deductiblePct: 5,
};
const claimFor = (amountPaise: number, incidentDate = '2026-06-10', filedDate = '2026-06-12') =>
  fileClaim({ policy, incidentDate, filedDate, amountPaise });
const ok = (r: ReturnType<typeof fileClaim>): Claim => {
  if (!r.ok) throw new Error(r.error);
  return r.claim;
};

beforeEach(() => resetClaimIds());

describe('filing a claim', () => {
  it('rejects a claim on a lapsed policy or outside the cover dates', () => {
    expect(fileClaim({ policy: { ...policy, status: 'LAPSED' }, incidentDate: '2026-06-10', filedDate: '2026-06-12', amountPaise: 10_000_00 }))
      .toEqual({ ok: false, error: 'POLICY_NOT_ACTIVE' });
    expect(claimFor(10_000_00, '2025-12-31')).toEqual({ ok: false, error: 'POLICY_NOT_ACTIVE' });
  });

  it('rejects zero, fractional or above-sum-insured amounts', () => {
    for (const amount of [0, -1, 10.5, 20_00_000_01]) expect(claimFor(amount)).toEqual({ ok: false, error: 'INVALID_AMOUNT' });
  });

  it('rejects a claim filed more than 90 days after the incident', () => {
    expect(claimFor(10_000_00, '2026-03-01', '2026-05-31')).toEqual({ ok: false, error: 'LATE_FILING' });
    expect(claimFor(10_000_00, '2026-03-01', '2026-05-30').ok).toBe(true);
  });

  it('returns the existing claim when the same incident is filed again', () => {
    const first = ok(claimFor(10_000_00));
    const again = fileClaim({ policy, incidentDate: '2026-06-10', filedDate: '2026-06-13', amountPaise: 10_000_00 }, [first]);
    expect(again).toEqual({ ok: true, claim: first, duplicate: true });
  });

  it('treats a different amount on the same day as a separate claim', () => {
    const first = ok(claimFor(10_000_00));
    const second = fileClaim({ policy, incidentDate: '2026-06-10', filedDate: '2026-06-13', amountPaise: 4_000_00 }, [first]);
    expect(second.ok && second.duplicate).toBeFalsy();
  });

  it('takes off the deductible: the larger of ₹5,000 or the policy percentage', () => {
    expect(ok(claimFor(50_000_00)).payablePaise).toBe(45_000_00);
    expect(ok(claimFor(2_00_000_00)).payablePaise).toBe(1_90_000_00);
    expect(ok(claimFor(3_000_00)).payablePaise).toBe(0);
  });

  it('pays whole paise after the deductible', () => {
    expect(ok(claimFor(1_23_456_79)).payablePaise).toBe(1_17_283_96);
  });

  it('sends claims above ₹2 lakh to a surveyor first', () => {
    expect(ok(claimFor(2_00_000_01)).status).toBe('PENDING_SURVEY');
    expect(ok(claimFor(2_00_000_00, '2026-06-11')).status).toBe('SUBMITTED');
  });
});

describe('claim status', () => {
  it('moves submitted to approved to settled, and refuses to skip a step', () => {
    const claim = ok(claimFor(10_000_00));
    expect(moveClaim(moveClaim(claim, 'APPROVED'), 'SETTLED').status).toBe('SETTLED');
    expect(() => moveClaim(claim, 'SETTLED')).toThrow('INVALID_TRANSITION');
  });

  it('lets a surveyed claim be approved, and a held claim only be rejected', () => {
    const surveyed = { ...ok(claimFor(10_000_00)), status: 'PENDING_SURVEY' as const };
    expect(moveClaim(surveyed, 'APPROVED').status).toBe('APPROVED');
    const held = { ...surveyed, status: 'FRAUD_HOLD' as const };
    expect(() => moveClaim(held, 'APPROVED')).toThrow('INVALID_TRANSITION');
  });

  it('lets a settled claim be reopened, and then approved or rejected again', () => {
    const settled = { ...ok(claimFor(10_000_00)), status: 'SETTLED' as const };
    const reopened = moveClaim(settled, 'REOPENED');
    expect(reopened.status).toBe('REOPENED');
    expect(moveClaim(reopened, 'APPROVED').status).toBe('APPROVED');
  });

  it('releases a held claim only for a named human reviewer', () => {
    const held = { ...ok(claimFor(10_000_00)), status: 'FRAUD_HOLD' as const };
    expect(() => releaseFraudHold(held, 'system')).toThrow('HUMAN_REVIEWER_REQUIRED');
    expect(() => releaseFraudHold(held, '')).toThrow('HUMAN_REVIEWER_REQUIRED');
    expect(releaseFraudHold(held, 'rev-meena.k').status).toBe('SUBMITTED');
  });
});

describe('fraud hold', () => {
  it('[REQ-CLM-031] holds a claim above ₹5 lakh in the first 30 days of the policy, day 30 included', () => {
    const early = (incidentDate: string, amountPaise = 5_00_000_01) =>
      ok(fileClaim({ policy, incidentDate, filedDate: '2026-02-05', amountPaise })).status;
    expect(early('2026-01-31')).toBe('FRAUD_HOLD'); // day 30
    expect(early('2026-02-01')).toBe('PENDING_SURVEY'); // day 31
    expect(early('2026-01-15', 5_00_000_00)).toBe('PENDING_SURVEY'); // exactly ₹5 lakh is not "above"
  });
});
