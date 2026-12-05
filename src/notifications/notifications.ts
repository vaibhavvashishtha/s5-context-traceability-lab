// Kavach General Insurance · customer notifications for claims (SMS and email).
// Times are IST wall-clock strings 'YYYY-MM-DDTHH:mm'.
import type { Claim, ClaimStatus } from '../claims/claims.js';

export interface Customer {
  name: string;
  phone: string;
  email: string;
  language?: string;
}

export interface Message {
  channel: 'SMS' | 'EMAIL';
  to: string;
  text: string;
  claimId: string;
  status: ClaimStatus;
  sendAt: string;
}

type Lang = 'en' | 'hi';

export const maskPolicy = (policyNumber: string) =>
  policyNumber.slice(0, -4).replace(/[A-Za-z0-9]/g, '*') + policyNumber.slice(-4);

const lang = (customer: Customer): Lang => (customer.language === 'hi' ? 'hi' : 'en');

const ACK: Record<Lang, (claimId: string, policy: string) => string> = {
  en: (id, policy) => `Kavach: we have received claim ${id} on policy ${policy}. We will keep you posted.`,
  hi: (id, policy) => `Kavach: policy ${policy} par aapka claim ${id} humein mil gaya hai. Hum aapko update karte rahenge.`,
};

const HOLD: Record<Lang, string> = {
  en: 'Your claim is under review. We will contact you if we need anything.',
  hi: 'Aapka claim review mein hai. Zaroorat hone par hum aapse sampark karenge.',
};

const STATUS: Record<Lang, Partial<Record<ClaimStatus, string>>> = {
  en: {
    PENDING_SURVEY: 'A surveyor will call you within 2 working days to arrange a visit.',
    APPROVED: 'Good news: your claim is approved.',
    REJECTED: 'Your claim was not approved. Your letter explains why and how to appeal.',
    SETTLED: 'Your claim is settled. The money reaches your bank in 1 to 2 working days.',
    REOPENED: 'Your claim has been reopened. We will update you within 5 working days.',
  },
  hi: {
    PENDING_SURVEY: 'Surveyor 2 working days mein aapko call karenge.',
    APPROVED: 'Khushkhabri: aapka claim approve ho gaya hai.',
    REJECTED: 'Aapka claim approve nahin hua. Patra mein kaaran aur appeal ka tareeka diya gaya hai.',
    SETTLED: 'Aapka claim settle ho gaya hai. Paisa 1 se 2 working days mein aapke bank mein aayega.',
    REOPENED: 'Aapka claim dobara khola gaya hai. Hum 5 working days mein update denge.',
  },
};

const smsTime = (now: string) => {
  const hour = Number(now.slice(11, 13));
  return hour >= 21 || hour < 8 ? nextEightAm(now) : now;
};

/** 08:00 on the same day if it's before 8, otherwise 08:00 the next day. */
function nextEightAm(now: string): string {
  const date = new Date(`${now.slice(0, 10)}T00:00:00Z`);
  if (Number(now.slice(11, 13)) >= 8) date.setUTCDate(date.getUTCDate() + 1);
  return `${date.toISOString().slice(0, 10)}T08:00`;
}

const both = (claim: Claim, customer: Customer, text: string, now: string): Message[] => [
  { channel: 'SMS', to: customer.phone, text, claimId: claim.id, status: claim.status, sendAt: smsTime(now) },
  { channel: 'EMAIL', to: customer.email, text, claimId: claim.id, status: claim.status, sendAt: now },
];

export function acknowledge(claim: Claim, customer: Customer, now: string): Message[] {
  return both(claim, customer, ACK[lang(customer)](claim.id, maskPolicy(claim.policyNumber)), now);
}

export function holdNotice(claim: Claim, customer: Customer, now: string): Message[] {
  return both(claim, customer, HOLD[lang(customer)], now);
}

export function onStatusChange(claim: Claim, customer: Customer, now: string, alreadySent: Message[] = []): Message[] {
  if (claim.status === 'FRAUD_HOLD') return dedupe(holdNotice(claim, customer, now), alreadySent);
  const text = STATUS[lang(customer)][claim.status];
  if (!text) return [];
  return dedupe(both(claim, customer, `Kavach: claim ${claim.id}. ${text}`, now), alreadySent);
}

const dedupe = (messages: Message[], alreadySent: Message[]) =>
  messages.filter(
    (m) => !alreadySent.some((s) => s.claimId === m.claimId && s.status === m.status && s.channel === m.channel),
  );
