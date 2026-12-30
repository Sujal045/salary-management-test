import { expect, test } from 'vitest'
import { convertToUsd, totalInUsd } from './conversion.ts'

// Made-up rates. usdMicrosPerUnit is the value of one unit in millionths of a dollar.
const USD = { code: 'USD', minorDigits: 2, usdMicrosPerUnit: 1_000_000 }
const EUR = { code: 'EUR', minorDigits: 2, usdMicrosPerUnit: 1_100_000 }
const INR = { code: 'INR', minorDigits: 2, usdMicrosPerUnit: 12_000 }
const JPY = { code: 'JPY', minorDigits: 0, usdMicrosPerUnit: 6_700 }

test.each([
  { name: 'keeps USD as it is', amountMinor: 8_500_050, currency: USD, cents: 8_500_050 },
  { name: 'converts 100.00 EUR to 110.00 USD', amountMinor: 10_000, currency: EUR, cents: 11_000 },
  { name: 'converts 5,000,000 JPY to 33,500.00 USD', amountMinor: 5_000_000, currency: JPY, cents: 3_350_000 },
  { name: 'rounds 0.67 of a cent up', amountMinor: 1, currency: JPY, cents: 1 },
  { name: 'rounds 1.34 cents down', amountMinor: 2, currency: JPY, cents: 1 },
  { name: 'rounds exactly half a cent up', amountMinor: 5, currency: EUR, cents: 6 },
  // Multiplying by 0.012 in floating point gives 103
  { name: 'converts 86.25 INR to 1.04 USD', amountMinor: 8_625, currency: INR, cents: 104 },
  // The multiplication is too big for a JavaScript number, which would give one cent more
  { name: 'stays exact for a payroll of 120 million EUR', amountMinor: 12_000_069_407, currency: { ...EUR, usdMicrosPerUnit: 1_083_457 }, cents: 13_001_559_199 },
])('$name', ({ amountMinor, currency, cents }) => {
  expect(convertToUsd(amountMinor, currency)).toEqual({ amountMinor: cents, currencyCode: 'USD' })
})

test('the USD total is the sum of the rounded figures shown for each country', () => {
  // Shown as 0.01 and 0.06 USD. Rounding only the sum would give 0.06, which does not add up on screen.
  const totals = [
    { amountMinor: 1, currency: JPY },
    { amountMinor: 5, currency: EUR },
  ]

  expect(totalInUsd(totals)).toEqual({ amountMinor: 7, currencyCode: 'USD' })
})

test('the USD total of nothing is zero', () => {
  expect(totalInUsd([])).toEqual({ amountMinor: 0, currencyCode: 'USD' })
})
