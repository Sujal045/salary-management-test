import { expect, test } from 'vitest'
import { convertToUsd } from './conversion.ts'

// Made-up rates. usdMicrosPerUnit is the value of one unit in millionths of a dollar.
const USD = { code: 'USD', minorDigits: 2, usdMicrosPerUnit: 1_000_000 }
const EUR = { code: 'EUR', minorDigits: 2, usdMicrosPerUnit: 1_100_000 }
const JPY = { code: 'JPY', minorDigits: 0, usdMicrosPerUnit: 6_700 }

test.each([
  { name: 'keeps USD as it is', amountMinor: 8_500_050, currency: USD, cents: 8_500_050 },
  { name: 'converts 100.00 EUR to 110.00 USD', amountMinor: 10_000, currency: EUR, cents: 11_000 },
  { name: 'converts 5,000,000 JPY to 33,500.00 USD', amountMinor: 5_000_000, currency: JPY, cents: 3_350_000 },
  { name: 'rounds 0.67 of a cent up', amountMinor: 1, currency: JPY, cents: 1 },
  { name: 'rounds 1.34 cents down', amountMinor: 2, currency: JPY, cents: 1 },
  { name: 'rounds exactly half a cent up', amountMinor: 5, currency: EUR, cents: 6 },
  // The multiplication passes the largest integer a JavaScript number can hold exactly
  { name: 'stays exact for very large totals', amountMinor: 900_719_925_474_097, currency: EUR, cents: 990_791_918_021_507 },
])('$name', ({ amountMinor, currency, cents }) => {
  expect(convertToUsd(amountMinor, currency)).toEqual({ amountMinor: cents, currencyCode: 'USD' })
})
