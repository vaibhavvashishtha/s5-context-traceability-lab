// Kavach General Insurance · claims service: filing, deductible, survey, fraud hold and status changes.
// Amounts are integers in paise. Dates are 'YYYY-MM-DD' strings.

export type ClaimStatus =
  | 'SUBMITTED' | 'PENDING_SURVEY' | 'FRAUD_HOLD' | 'APPROVED' | 'SETTLED' | 'REJECTED' | 'REOPENED';

export interface Policy {
  number: string;
  startDate: string;
  endDate: string;
  status: 'ACTIVE' | 'LAPSED';
  sumInsuredPaise: number;
  deductiblePct: number;
}

export interface ClaimInput {
  policy: Policy;
  incidentDate: string;
  filedDate: string;
  amountPaise: number;
}

export interface Claim {
  id: string;
  policyNumber: string;
  incidentDate: string;
  amountPaise: number;
  payablePaise: number;
  status: ClaimStatus;
}

export type FileResult = { ok: true; claim: Claim; duplicate?: boolean } | { ok: false; error: string };

const MS_PER_DAY = 86_400_000;
/** Whole days from `from` to `to`. */
export const days = (from: string, to: string) => Math.round((Date.parse(to) - Date.parse(from)) / MS_PER_DAY);

let seq = 0;
export const resetClaimIds = () => { seq = 0; };
const nextId = () => `CLM-${String(++seq).padStart(6, '0')}`;

export function fileClaim(input: ClaimInput, existing: Claim[] = []): FileResult {
  const { policy, incidentDate, filedDate, amountPaise } = input;
  if (policy.status !== 'ACTIVE' || incidentDate < policy.startDate || incidentDate > policy.endDate) {
    return { ok: false, error: 'POLICY_NOT_ACTIVE' };
  }
  if (!Number.isInteger(amountPaise) || amountPaise <= 0 || amountPaise > policy.sumInsuredPaise) {
    return { ok: false, error: 'INVALID_AMOUNT' };
  }
  if (days(incidentDate, filedDate) > 90) return { ok: false, error: 'LATE_FILING' };
  const dup = existing.find(
    (c) => c.policyNumber === policy.number && c.incidentDate === incidentDate && c.amountPaise === amountPaise,
  );
  if (dup) return { ok: true, claim: dup, duplicate: true };

  const claim: Claim = {
    id: nextId(), policyNumber: policy.number, incidentDate, amountPaise, payablePaise: amountPaise, status: 'SUBMITTED',
  };
  const deductible = Math.max(5_000_00, Math.floor((amountPaise * policy.deductiblePct) / 100));
  claim.payablePaise = Math.max(0, amountPaise - deductible);
  if (amountPaise > 2_00_000_00) claim.status = 'PENDING_SURVEY';
  if (amountPaise > 5_00_000_00 && days(policy.startDate, incidentDate) <= 30) claim.status = 'FRAUD_HOLD';
  return { ok: true, claim };
}

const NEXT: Partial<Record<ClaimStatus, ClaimStatus[]>> = {
  SUBMITTED: ['APPROVED', 'REJECTED'],
  PENDING_SURVEY: ['APPROVED', 'REJECTED'],
  FRAUD_HOLD: ['REJECTED'],
  APPROVED: ['SETTLED'],
  SETTLED: ['REOPENED'],
  REOPENED: ['APPROVED', 'REJECTED'],
};

export function moveClaim(claim: Claim, to: ClaimStatus): Claim {
  if (!(NEXT[claim.status] ?? []).includes(to)) throw new Error(`INVALID_TRANSITION ${claim.status} -> ${to}`);
  return { ...claim, status: to };
}

export function releaseFraudHold(claim: Claim, reviewerId: string): Claim {
  if (claim.status !== 'FRAUD_HOLD') throw new Error('NOT_ON_HOLD');
  if (!reviewerId || reviewerId === 'system') throw new Error('HUMAN_REVIEWER_REQUIRED');
  return { ...claim, status: 'SUBMITTED' };
}
