import { expect, test } from 'vitest'
import { formatMoney } from './format.ts'

test.each([
  { amountMinor: 8_500_000, currencyCode: 'USD', shown: 'USD 85,000' },
  { amountMinor: 8_500_050, currencyCode: 'USD', shown: 'USD 85,000.50' },
  { amountMinor: 5, currencyCode: 'USD', shown: 'USD 0.05' },
  { amountMinor: 6_140_000, currencyCode: 'JPY', shown: 'JPY 6,140,000' },
  // The largest exact number. Dividing it by 100 would change the last cent
  { amountMinor: 9_007_199_254_740_991, currencyCode: 'USD', shown: 'USD 90,071,992,547,409.91' },
])('$amountMinor minor units of $currencyCode is shown as $shown', ({ shown, ...money }) => {
  // The browser puts a non-breaking space after the currency code
  expect(formatMoney(money).replace('\u00a0', ' ')).toBe(shown)
})
