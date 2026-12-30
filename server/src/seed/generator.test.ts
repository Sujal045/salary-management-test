import { expect, test } from 'vitest'
import { generateEmployees } from './generator.ts'
import { countries, jobTitles } from './reference-data.ts'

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
