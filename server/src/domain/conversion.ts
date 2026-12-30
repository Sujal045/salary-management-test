import type { Currency, Money } from './money.ts'

export type CurrencyWithRate = Currency & {
  /** What one unit is worth in millionths of a dollar: 6700 means 0.0067 USD. */
  usdMicrosPerUnit: number
}

/** Uses BigInt because the multiplication can pass the largest exact number. Rounds half a cent up. */
export function convertToUsd(amountMinor: number, currency: CurrencyWithRate): Money {
  const product = BigInt(amountMinor) * BigInt(currency.usdMicrosPerUnit)
  // Divide by the minor units in one unit, and by the 10,000 micros in one cent
  const divisor = 10n ** BigInt(currency.minorDigits) * 10_000n
  const cents = (product + divisor / 2n) / divisor

  return { amountMinor: Number(cents), currencyCode: 'USD' }
}

/** Adds the rounded figures, so the total always matches the country figures on screen. */
export function totalInUsd(totals: { amountMinor: number; currency: CurrencyWithRate }[]): Money {
  const cents = totals.map((total) => convertToUsd(total.amountMinor, total.currency).amountMinor)

  return { amountMinor: cents.reduce((sum, amount) => sum + amount, 0), currencyCode: 'USD' }
}
