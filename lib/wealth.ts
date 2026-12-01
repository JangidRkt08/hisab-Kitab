/** Pure money maths for the Grow wealth page (no I/O, safe on client and server). */

export const ASSUMPTIONS = {
  ppfRate: 7.1, // % a year, Oct–Dec 2026 quarter (Govt. of India; reviewed quarterly)
  indexFundRate: 11, // % a year — conservative long-term planning figure for a Nifty 50 index fund
  inflation: 6, // % a year, for "in today's money"
  asOf: "December 2026",
};

export type ProjectionPoint = { year: number; invested: number; value: number };

/**
 * Month-by-month SIP simulation: invest at the start of each month, grow at
 * annual rate r compounded monthly, raise the SIP by `stepUp`% every 12 months.
 */
export function sipProjection({ monthly, years, rate, stepUp = 0 }: { monthly: number; years: number; rate: number; stepUp?: number }) {
  const r = rate / 100 / 12;
  let sip = monthly;
  let invested = 0;
  let value = 0;
  const points: ProjectionPoint[] = [{ year: 0, invested: 0, value: 0 }];
  for (let m = 1; m <= years * 12; m++) {
    if (m > 1 && (m - 1) % 12 === 0) sip *= 1 + stepUp / 100;
    invested += sip;
    value = (value + sip) * (1 + r);
    if (m % 12 === 0) points.push({ year: m / 12, invested: Math.round(invested), value: Math.round(value) });
  }
  return { invested: Math.round(invested), value: Math.round(value), gain: Math.round(value - invested), points };
}

/** What a future amount is worth in today's rupees. */
export function inTodaysMoney(amount: number, years: number, inflation = ASSUMPTIONS.inflation) {
  return Math.round(amount / Math.pow(1 + inflation / 100, years));
}

export const INVESTMENT_KINDS = {
  sip: "Mutual fund SIP",
  ppf: "PPF",
  nps: "NPS",
  fd: "Fixed deposit",
  rd: "Recurring deposit",
  stocks: "Stocks",
  gold: "Gold",
  other: "Other",
} as const;
export type InvestmentKind = keyof typeof INVESTMENT_KINDS;
