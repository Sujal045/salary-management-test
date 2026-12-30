import { expect, test } from 'vitest'
import { checkSalaryChange } from './salary-change.ts'

const latestDate = '2026-01-01'
const change = { amountMinor: 9_000_000, effectiveDate: '2026-04-01', reason: 'Annual review' }

test('accepts a change dated after the latest salary record', () => {
  expect(checkSalaryChange(change, latestDate)).toEqual({})
})

test('accepts a change on the same date, so a mistake can be corrected', () => {
  expect(checkSalaryChange({ ...change, effectiveDate: '2026-01-01' }, latestDate)).toEqual({})
})

test('refuses a change dated before the latest salary record', () => {
  expect(checkSalaryChange({ ...change, effectiveDate: '2025-12-31' }, latestDate)).toEqual({
    effectiveDate: 'Choose 2026-01-01 or later, because the latest salary starts on that date',
  })
})

test.each([0, -1])('refuses an amount of %i', (amountMinor) => {
  expect(checkSalaryChange({ ...change, amountMinor }, latestDate)).toEqual({
    amount: 'Enter an amount greater than zero',
  })
})

test.each(['', '   '])('refuses "%s" as a reason', (reason) => {
  expect(checkSalaryChange({ ...change, reason }, latestDate)).toEqual({
    reason: 'Enter a reason for the change',
  })
})

test('reports every problem at once', () => {
  const errors = checkSalaryChange({ amountMinor: 0, effectiveDate: '2025-12-31', reason: '' }, latestDate)

  expect(Object.keys(errors).sort()).toEqual(['amount', 'effectiveDate', 'reason'])
})
