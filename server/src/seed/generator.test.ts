import { expect, test } from 'vitest'
import { checkSalaryChange, currentSalaryDate } from '../domain/salary-change.ts'
import { generateEmployees } from './generator.ts'
import { countries, currencies, jobTitles } from './reference-data.ts'

const today = '2026-12-31'
const employees = generateEmployees({ count: 10_000, seed: 1, today })

test('the same seed always gives the same employees', () => {
  expect(generateEmployees({ count: 100, seed: 1, today })).toEqual(employees.slice(0, 100))
})

test('another seed gives other employees', () => {
  expect(generateEmployees({ count: 100, seed: 2, today })).not.toEqual(employees.slice(0, 100))
})

test('makes the number of employees asked for, each with a different email', () => {
  expect(new Set(employees.map((employee) => employee.email)).size).toBe(10_000)
})

test('emails use plain letters and a domain that cannot exist', () => {
  for (const { email } of employees) expect(email).toMatch(/^[a-z]+\.[a-z]+\.\d+@acme\.example$/)
})

test('every job title in every country has at least 5 people, so pay can be compared', () => {
  const groups = Map.groupBy(employees, (employee) => `${employee.countryCode} ${employee.jobTitle}`)

  expect(groups.size).toBe(countries.length * jobTitles.length)
  for (const [group, people] of groups) expect(people.length, group).toBeGreaterThanOrEqual(5)
})

test('salaries are positive whole amounts in the currency of the country', () => {
  const currencyOf = new Map(countries.map((country) => [country.code, country.currencyCode]))

  for (const { countryCode, salaries } of employees) {
    for (const { amountMinor, currencyCode } of salaries) {
      expect(Number.isSafeInteger(amountMinor) && amountMinor > 0).toBe(true)
      expect(currencyCode).toBe(currencyOf.get(countryCode))
    }
  }
})

test('each salary starts after the one before it, and planned raises are ones the app would accept', () => {
  for (const { salaries } of employees) {
    const dates = salaries.map((salary) => salary.effectiveDate)
    expect(dates).toEqual([...new Set(dates)].sort())

    const planned = salaries.slice(1).filter((salary) => salary.effectiveDate > today)
    for (const raise of planned) {
      const otherDates = dates.filter((date) => date !== raise.effectiveDate)
      expect(checkSalaryChange(raise, otherDates, today)).toEqual({})
    }
  }
})

test('there are examples of every situation the app must handle', () => {
  const started = employees.filter(({ salaries }) => salaries[0]!.effectiveDate <= today)
  const withPlannedRaise = started.filter(({ salaries }) => salaries.at(-1)!.effectiveDate > today)
  const withHistory = employees.filter(({ salaries }) => salaries.length > 2)

  expect(employees.length - started.length).toBeGreaterThan(10)
  expect(withPlannedRaise.length).toBeGreaterThan(100)
  expect(withHistory.length).toBeGreaterThan(1_000)
})

test('about 1 in 100 people are paid more than 40% away from the median of their group', () => {
  const groups = Map.groupBy(
    employees.filter(({ salaries }) => salaries[0]!.effectiveDate <= today),
    (employee) => `${employee.countryCode} ${employee.jobTitle}`,
  )

  let outliers = 0
  for (const people of groups.values()) {
    const amounts = people.map(({ salaries }) => {
      const date = currentSalaryDate(salaries.map((salary) => salary.effectiveDate), today)
      return salaries.find((salary) => salary.effectiveDate === date)!.amountMinor
    })
    const median = amounts.toSorted((a, b) => a - b)[Math.floor(amounts.length / 2)]!
    outliers += amounts.filter((amount) => Math.abs(amount - median) > 0.4 * median).length
  }

  expect(outliers).toBeGreaterThan(50)
  expect(outliers).toBeLessThan(200)
})

test.each(currencies)('$code has as many decimals here as in the browser, which shows the amounts', ({ code, minorDigits }) => {
  const format = new Intl.NumberFormat('en-US', { style: 'currency', currency: code })

  expect(format.resolvedOptions().maximumFractionDigits).toBe(minorDigits)
})
