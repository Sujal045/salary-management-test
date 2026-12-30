export type Currency = {
  code: string
  /** How many decimals the currency has: 2 for USD, 0 for JPY. */
  minorDigits: number
}

/** An exact amount: 85,000.50 USD is 8500050 minor units (cents). */
export type Money = {
  amountMinor: number
  currencyCode: string
}

/** Moves the decimal point by joining digits, because multiplying would use floating point. */
export function parseMoney(text: string, currency: Currency): Money {
  const [whole = '', fraction = ''] = text.split('.')

  if (!/^\d+(\.\d+)?$/.test(text) || fraction.length > currency.minorDigits) {
    const decimals = currency.minorDigits === 0 ? 'no' : `at most ${currency.minorDigits}`
    throw new Error(`Enter the ${currency.code} amount using digits and ${decimals} decimals`)
  }

  const amountMinor = Number(whole + fraction.padEnd(currency.minorDigits, '0'))
  if (!Number.isSafeInteger(amountMinor)) throw new Error('This amount is too large')

  return { amountMinor, currencyCode: currency.code }
}
