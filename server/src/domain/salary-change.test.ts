import { expect, test } from 'vitest'
import { checkSalaryChange } from './salary-change.ts'

const today = '2026-03-15'
const existingDates = ['2026-01-01']
const change = { amountMinor: 9_000_000, effectiveDate: '2026-04-01', reason: 'Annual review' }

test('accepts a change dated after the current salary', () => {
  expect(checkSalaryChange(change, existingDates, today)).toEqual({})
})

test.each(['2026-01-01', '2025-12-31'])('refuses %s, because the current salary started on 2026-01-01', (effectiveDate) => {
  expect(checkSalaryChange({ ...change, effectiveDate }, existingDates, today)).toEqual({
    effectiveDate: 'Choose a date after 2026-01-01, when the current salary started',
  })
})

test('accepts a change in April when a raise is already planned for June', () => {
  expect(checkSalaryChange(change, ['2026-01-01', '2026-06-01'], today)).toEqual({})
})

test('the planned June raise still becomes the current salary on its date', () => {
  const dates = ['2026-01-01', '2026-04-01', '2026-06-01']
  const changeInMay = { ...change, effectiveDate: '2026-05-15' }

  expect(checkSalaryChange(changeInMay, dates, '2026-05-31')).toEqual({})
  expect(checkSalaryChange(changeInMay, dates, '2026-06-01')).toEqual({
    effectiveDate: 'Choose a date after 2026-06-01, when the current salary started',
  })
})

test('for someone who has not started yet, a change must come after the first salary', () => {
  const plannedDates = ['2026-07-01', '2026-05-01']

  expect(checkSalaryChange({ ...change, effectiveDate: '2026-04-30' }, plannedDates, today)).toEqual({
    effectiveDate: 'Choose a date after 2026-05-01, when the first salary starts',
  })
  expect(checkSalaryChange({ ...change, effectiveDate: '2026-05-02' }, plannedDates, today)).toEqual({})
})

test('accepts a date exactly 12 months ahead', () => {
  expect(checkSalaryChange({ ...change, effectiveDate: '2027-03-15' }, existingDates, today)).toEqual({})
})

test.each(['2027-03-16', '2206-04-01'])('refuses %s, because it is more than 12 months ahead', (effectiveDate) => {
  expect(checkSalaryChange({ ...change, effectiveDate }, existingDates, today)).toEqual({
    effectiveDate: 'Choose a date no more than 12 months from today',
  })
})

test('refuses the date of a planned change, because each date can have only one salary', () => {
  const changeInJune = { ...change, effectiveDate: '2026-06-01' }

  expect(checkSalaryChange(changeInJune, ['2026-01-01', '2026-06-01'], today)).toEqual({
    effectiveDate: 'Choose another date, because a salary change is already planned for 2026-06-01',
  })
})

test.each([0, -1])('refuses an amount of %i', (amountMinor) => {
  expect(checkSalaryChange({ ...change, amountMinor }, existingDates, today)).toEqual({
    amount: 'Enter an amount greater than zero',
  })
})

test.each(['', '   '])('refuses "%s" as a reason', (reason) => {
  expect(checkSalaryChange({ ...change, reason }, existingDates, today)).toEqual({
    reason: 'Enter a reason for the change',
  })
})

test('reports every problem at once', () => {
  const errors = checkSalaryChange({ amountMinor: 0, effectiveDate: '2025-12-31', reason: '' }, existingDates, today)

  expect(Object.keys(errors).sort()).toEqual(['amount', 'effectiveDate', 'reason'])
})
