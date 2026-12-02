/**
 * Money helpers. Amounts are integer sen (1/100 of a Ringgit) as bigint — never floats.
 * Convert to/from display strings only at the UI edge.
 */

/** Parse a user-entered amount like "1,234.50" or "1234.5" into sen (bigint). Throws on bad input. */
export function toSen(input: string | number): bigint {
  const raw = String(input).trim().replace(/,/g, '')
  if (!/^\d+(\.\d{1,2})?$/.test(raw)) {
    throw new Error(`Invalid money amount: "${input}"`)
  }
  const [whole, frac = ''] = raw.split('.')
  const cents = (frac + '00').slice(0, 2)
  return BigInt(whole) * 100n + BigInt(cents)
}

/** Format sen (bigint) as a plain decimal string, e.g. 123450n -> "1234.50". */
export function senToDecimalString(sen: bigint): string {
  const neg = sen < 0n
  const abs = neg ? -sen : sen
  const whole = abs / 100n
  const cents = abs % 100n
  return `${neg ? '-' : ''}${whole}.${cents.toString().padStart(2, '0')}`
}

/** Format sen (bigint) for display, e.g. 123450n -> "RM 1,234.50". */
export function formatMYR(sen: bigint, opts: { symbol?: string } = {}): string {
  const symbol = opts.symbol ?? 'RM'
  const neg = sen < 0n
  const abs = neg ? -sen : sen
  const whole = abs / 100n
  const cents = abs % 100n
  const grouped = whole.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ',')
  return `${neg ? '-' : ''}${symbol} ${grouped}.${cents.toString().padStart(2, '0')}`
}

/** Format an amount in a foreign currency (for remittance receive legs), e.g. (123450n, "BDT") -> "BDT 1,234.50". */
export function formatCurrency(minorUnits: bigint, currency: string): string {
  return formatMYR(minorUnits, { symbol: currency })
}
