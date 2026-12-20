// Germany blocked account (Sperrkonto): how much a student must prove for a residence permit.
//
// The rule: Section 2(3) of the Residence Act (AufenthG) says a student's livelihood is secure with monthly
// funds equal to the BAföG monthly need under Sections 13 and 13a(1) of the BAföG law.
// The parts below were read from gesetze-im-internet.de on 2026-12-21.
// The other amounts (1,091) come from the official "Make it in Germany" overview, as of January 2026.
// If the BAföG rates change, update BAFOG_PARTS and the page that uses them.

export const BAFOG_PARTS = [
  { label: 'Basic need for students at a university (BAföG §13(1) no. 2)', euro: 475 },
  { label: 'Housing for students not living with their parents (BAföG §13(2) no. 2)', euro: 380 },
  { label: 'Health insurance supplement (BAföG §13a(1))', euro: 102 },
  { label: 'Care insurance supplement (BAföG §13a(1))', euro: 35 },
] as const;

export const STUDENT_MONTHLY = BAFOG_PARTS.reduce((s, p) => s + p.euro, 0);

export type Purpose = 'study' | 'applicant' | 'language';

export const PURPOSES: Record<Purpose, { label: string; monthly: number; basis: string }> = {
  study: {
    label: 'Studying at a university (also a Studienkolleg or a required preparatory language course)',
    monthly: STUDENT_MONTHLY,
    basis: 'Section 16b Residence Act',
  },
  applicant: {
    label: 'Looking for a university place in Germany',
    monthly: 1091,
    basis: 'Section 17(2) Residence Act',
  },
  language: {
    label: 'A German language course that does not prepare you for a degree',
    monthly: 1091,
    basis: 'Section 16f(1) Residence Act',
  },
};

export type BlockedInput = {
  purpose: Purpose;
  /** Months of funds to prove, usually 12. */
  months: number;
  /** Scholarship in euros per month that the German mission accepts as part of the proof. */
  scholarshipMonthly: number;
  /** The provider's one-time fee, in euros, if it comes on top of the deposit. */
  setupFee: number;
  /** The provider's monthly fee, in euros, if it comes on top of the deposit. */
  monthlyFee: number;
  /** Rupees for one euro. */
  rate: number;
  /** Percentage added in case the rupee weakens before you transfer. */
  bufferPct: number;
  /** Bank charges in India, in rupees. */
  bankChargesInr: number;
};

export type BlockedResult = {
  monthlyRequired: number;
  monthlyToBlock: number;
  blocked: number;
  providerFees: number;
  euroToSend: number;
  inrForEuro: number;
  bufferInr: number;
  totalInr: number;
};

const cents = (x: number) => Math.round(x * 100) / 100;

export function calculateBlocked(i: BlockedInput): BlockedResult {
  const monthlyRequired = PURPOSES[i.purpose].monthly;
  const monthlyToBlock = Math.max(0, monthlyRequired - i.scholarshipMonthly);
  const blocked = cents(monthlyToBlock * i.months);
  const providerFees = cents(i.setupFee + i.monthlyFee * i.months);
  const euroToSend = cents(blocked + providerFees);
  const inrForEuro = Math.round(euroToSend * i.rate);
  const bufferInr = Math.round((inrForEuro * i.bufferPct) / 100);
  return {
    monthlyRequired,
    monthlyToBlock,
    blocked,
    providerFees,
    euroToSend,
    inrForEuro,
    bufferInr,
    totalInr: inrForEuro + bufferInr + Math.round(i.bankChargesInr),
  };
}

export const inr = (x: number) => '₹' + Math.round(x).toLocaleString('en-IN');
export const eur = (x: number) =>
  '€' + x.toLocaleString('en-IN', { minimumFractionDigits: Number.isInteger(x) ? 0 : 2, maximumFractionDigits: 2 });
