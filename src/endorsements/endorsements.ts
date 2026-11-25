// Kavach General Insurance · endorsements: changes to a live policy (address, nominee, sum insured).
// Amounts are integers in paise. Dates are 'YYYY-MM-DD' strings.

export interface PolicyState {
  number: string;
  startDate: string;
  endDate: string;
  sumInsuredPaise: number;
  annualPremiumPaise: number;
  openClaim: boolean;
  endorsementCount: number;
}

export type Change =
  | { kind: 'ADDRESS'; line1: string; city: string; pincode: string }
  | { kind: 'NOMINEE'; name: string; age: number; guardian?: string }
  | { kind: 'SUM_INSURED'; newSumInsuredPaise: number };

export type EndorseResult =
  | { ok: true; number: number; status: 'DONE' | 'PENDING_UNDERWRITING'; premiumDeltaPaise: number }
  | { ok: false; error: string };

const ADMIN_FEE_PAISE = 100_00;
const MS_PER_DAY = 86_400_000;

/** Extra premium for raising the sum insured, for the days left on the policy (both ends included). */
export function proRataPaise(policy: PolicyState, newSumInsuredPaise: number, effectiveDate: string): number {
  const daysLeft = Math.round((Date.parse(policy.endDate) - Date.parse(effectiveDate)) / MS_PER_DAY) + 1;
  const rise = (newSumInsuredPaise - policy.sumInsuredPaise) / policy.sumInsuredPaise;
  return Math.round(policy.annualPremiumPaise * rise * (daysLeft / 365));
}

export function endorse(policy: PolicyState, change: Change, effectiveDate: string, today: string): EndorseResult {
  if (effectiveDate < today) return { ok: false, error: 'BACKDATED' };
  if (policy.openClaim && change.kind !== 'ADDRESS') return { ok: false, error: 'OPEN_CLAIM' };
  let delta = ADMIN_FEE_PAISE;
  let status: 'DONE' | 'PENDING_UNDERWRITING' = 'DONE';
  if (change.kind === 'ADDRESS') delta = 0;
  if (change.kind === 'NOMINEE' && change.age < 18 && !change.guardian) return { ok: false, error: 'MINOR_NOMINEE' };
  if (change.kind === 'SUM_INSURED') {
    delta += proRataPaise(policy, change.newSumInsuredPaise, effectiveDate);
    if (change.newSumInsuredPaise >= policy.sumInsuredPaise * 1.5) status = 'PENDING_UNDERWRITING';
  }
  return { ok: true, number: policy.endorsementCount + 1, status, premiumDeltaPaise: delta };
}
