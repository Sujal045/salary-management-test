import { expect, test } from 'vitest'
import { parseMoney } from './money.ts'

const USD = { code: 'USD', minorDigits: 2 }
const JPY = { code: 'JPY', minorDigits: 0 }

test.each([
  { text: '85000.50', currency: USD, amountMinor: 8500050 },
  { text: '85000.5', currency: USD, amountMinor: 8500050 },
  { text: '85000', currency: USD, amountMinor: 8500000 },
  // 0.29 * 100 is 28.999999999999996 in floating point
  { text: '0.29', currency: USD, amountMinor: 29 },
  { text: '5000000', currency: JPY, amountMinor: 5000000 },
])('reads $text $currency.code as $amountMinor minor units', ({ text, currency, amountMinor }) => {
  expect(parseMoney(text, currency)).toEqual({ amountMinor, currencyCode: currency.code })
})

test.each([
  { text: '85000.505', currency: USD, message: 'Enter the USD amount using digits and at most 2 decimals' },
  { text: '100.5', currency: JPY, message: 'Enter the JPY amount using digits and no decimals' },
  { text: '85,000', currency: USD, message: 'Enter the USD amount using digits and at most 2 decimals' },
  { text: '-5', currency: USD, message: 'Enter the USD amount using digits and at most 2 decimals' },
  { text: 'abc', currency: USD, message: 'Enter the USD amount using digits and at most 2 decimals' },
  { text: '', currency: USD, message: 'Enter the USD amount using digits and at most 2 decimals' },
  { text: '99999999999999999', currency: USD, message: 'This amount is too large' },
])('refuses "$text" $currency.code', ({ text, currency, message }) => {
  expect(() => parseMoney(text, currency)).toThrow(message)
})
