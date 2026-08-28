// Notification tests.
import { describe, expect, it } from 'vitest';
import type { Claim } from '../../src/claims/claims.js';
import { acknowledge, maskPolicy } from '../../src/notifications/notifications.js';

const claim: Claim = {
  id: 'CLM-000042', policyNumber: 'KGI-HOME-2026-004417', incidentDate: '2026-06-10',
  amountPaise: 50_000_00, payablePaise: 45_000_00, status: 'SUBMITTED',
};
const asha = { name: 'Asha Rao', phone: '+919800000001', email: 'asha@example.com', language: 'en' };

describe('claim notifications', () => {
  it('acknowledges a new claim by SMS and email', () => {
    const msgs = acknowledge(claim, asha, '2026-06-12T10:15');
    expect(msgs.map((m) => m.channel)).toEqual(['SMS', 'EMAIL']);
    expect(msgs[0]?.text).toContain('received');
  });
});
