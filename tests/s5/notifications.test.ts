// Notification tests.
import { describe, expect, it } from 'vitest';
import type { Claim } from '../../src/claims/claims.js';
import { acknowledge, holdNotice, maskPolicy, onStatusChange } from '../../src/notifications/notifications.js';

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

  it('shows only the last 4 characters of the policy number', () => {
    expect(maskPolicy('KGI-HOME-2026-004417')).toBe('***-****-****-**4417');
    for (const m of acknowledge(claim, asha, '2026-06-12T10:15')) expect(m.text).not.toContain('004417');
  });

  it('puts the claim id in the acknowledgement', () => {
    for (const m of acknowledge(claim, asha, '2026-06-12T10:15')) expect(m.text).toContain('CLM-000042');
  });

  it('never tells the customer a claim is on fraud hold', () => {
    const msgs = holdNotice({ ...claim, status: 'FRAUD_HOLD' }, asha, '2026-06-12T10:15');
    for (const m of msgs) {
      expect(m.text.toLowerCase()).not.toContain('fraud');
      expect(m.text).toContain('under review');
    }
  });

  it('holds a late-night SMS until 8 am, but sends the email now', () => {
    const [sms, email] = acknowledge(claim, asha, '2026-06-12T23:10');
    expect(sms?.sendAt).toBe('2026-06-13T08:00');
    expect(email?.sendAt).toBe('2026-06-12T23:10');
  });

  it('starts quiet hours at exactly 9 pm', () => {
    expect(acknowledge(claim, asha, '2026-06-12T21:00')[0]?.sendAt).toBe('2026-06-13T08:00');
    expect(acknowledge(claim, asha, '2026-06-12T20:59')[0]?.sendAt).toBe('2026-06-12T20:59');
  });

  it('writes in Hindi for customers who chose Hindi', () => {
    const msgs = acknowledge(claim, { ...asha, language: 'hi' }, '2026-06-12T10:15');
    expect(msgs[0]?.text).toContain('mil gaya hai');
  });

  it('falls back to English for a language we have no templates for', () => {
    const msgs = acknowledge(claim, { ...asha, language: 'ta' }, '2026-06-12T10:15');
    expect(msgs[0]?.text).toContain('received');
  });

  it('does not send the same status update twice on the same channel', () => {
    const approved = { ...claim, status: 'APPROVED' as const };
    const first = onStatusChange(approved, asha, '2026-06-20T11:00');
    expect(onStatusChange(approved, asha, '2026-06-20T11:05', first)).toEqual([]);
    const smsOnly = first.filter((m) => m.channel === 'SMS');
    expect(onStatusChange(approved, asha, '2026-06-20T11:05', smsOnly).map((m) => m.channel)).toEqual(['EMAIL']);
  });
});
