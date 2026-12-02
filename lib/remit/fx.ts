/**
 * Cross-border corridors and indicative FX. Rates are demo values (receive-currency units per 1 MYR).
 * In production these come from a payout-partner quote API with a short lock window.
 */
export interface CorridorInfo {
  country: string // ISO-3166 alpha-2
  countryName: string
  currency: string // ISO-4217
  rate: number // receive currency units per 1 MYR
}

export const CORRIDORS: Record<string, CorridorInfo> = {
  BD: { country: 'BD', countryName: 'Bangladesh', currency: 'BDT', rate: 25.8 },
  ID: { country: 'ID', countryName: 'Indonesia', currency: 'IDR', rate: 3450 },
  NP: { country: 'NP', countryName: 'Nepal', currency: 'NPR', rate: 30.1 },
  PH: { country: 'PH', countryName: 'Philippines', currency: 'PHP', rate: 12.6 },
  IN: { country: 'IN', countryName: 'India', currency: 'INR', rate: 19.3 },
}

// Dynamic remittance fee: 1% of the send amount, floored at RM3 and capped at RM15.
const FEE_PCT = 1n // percent
const FEE_MIN_SEN = 300n // RM3
const FEE_MAX_SEN = 1500n // RM15
export function feeFor(sendSen: bigint): bigint {
  const pct = (sendSen * FEE_PCT) / 100n
  return pct < FEE_MIN_SEN ? FEE_MIN_SEN : pct > FEE_MAX_SEN ? FEE_MAX_SEN : pct
}

export function corridorCode(country: string): string {
  return `MY_${country}`
}

export interface Quote {
  country: string
  countryName: string
  receiveCurrency: string
  rate: number
  feeSen: bigint
  receiveAmount: bigint // minor units of the receive currency
}

/** Quote a send: given a payout country and a MYR amount in sen, compute the payout. */
export function quote(country: string, sendSen: bigint): Quote {
  const c = CORRIDORS[country]
  if (!c) throw new Error(`Unsupported corridor: ${country}`)
  const sendMajor = Number(sendSen) / 100
  const receiveAmount = BigInt(Math.round(sendMajor * c.rate * 100))
  return {
    country: c.country,
    countryName: c.countryName,
    receiveCurrency: c.currency,
    rate: c.rate,
    feeSen: feeFor(sendSen),
    receiveAmount,
  }
}
