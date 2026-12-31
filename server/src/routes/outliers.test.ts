import request from 'supertest'
import { beforeAll, expect, test } from 'vitest'
import { createApp } from '../app.ts'
import { createEmployee } from '../db/employees.ts'
import { countries, jobTitles } from '../db/schema.ts'
import { createTestDatabase } from '../db/test-database.ts'

const engineer = 1
const manager = 2

let db: Awaited<ReturnType<typeof createTestDatabase>>
beforeAll(async () => {
  db = await createTestDatabase()
  await db.insert(countries).values({ code: 'EC', name: 'Ecuador', currencyCode: 'USD' })
  await db.insert(jobTitles).values({ name: 'Manager' })

  // The median is 100.00. Exactly 40% away is still fine
  await hire('US', engineer, [5_800, 6_000, 10_000, 10_000, 10_000, 14_000, 14_100])
  // Four people today, because the fifth has not started yet
  await hire('US', manager, [100, 10_000, 10_000, 10_000])
  await hire('US', manager, [10_000], '2026-04-01')
  // Fine in Ecuador, although it would be far too low for an engineer in the US
  await hire('EC', engineer, [2_000, 2_000, 2_000, 2_000, 2_000])
})

/** @param amounts one salary for each person, in minor units */
async function hire(countryCode: string, jobTitleId: number, amounts: number[], effectiveDate = '2026-01-01') {
  for (const [index, amountMinor] of amounts.entries()) {
    const fullName = `${countryCode} ${jobTitleId} ${effectiveDate} ${index}`
    const email = `${fullName.replaceAll(' ', '-')}@example.com`
    const salary = { amountMinor, currencyCode: 'USD', effectiveDate, reason: 'Hired' }
    await createEmployee(db, { fullName, email, countryCode, departmentId: 1, jobTitleId }, salary)
  }
}

test('lists people paid more than 40% from the median of their job title and country, furthest first', async () => {
  const app = createApp({ db, today: () => '2026-03-15', webRoot: '.' })

  const response = await request(app).get('/api/insights/outliers')

  const group = { country: 'United States', jobTitle: 'Engineer', currencyCode: 'USD', medianMinor: 10_000, headcount: 7 }
  expect(response.status).toBe(200)
  expect(response.body).toEqual({
    percentLimit: 40,
    smallestGroup: 5,
    employees: [
      { ...group, id: 1, fullName: 'US 1 2026-01-01 0', salaryMinor: 5_800, percentFromMedian: -42 },
      { ...group, id: 7, fullName: 'US 1 2026-01-01 6', salaryMinor: 14_100, percentFromMedian: 41 },
    ],
  })
})

test('a group of 5 people is judged', async () => {
  const app = createApp({ db, today: () => '2026-04-01', webRoot: '.' }) // the fifth manager has started

  const response = await request(app).get('/api/insights/outliers')

  const { employees } = response.body as { employees: { jobTitle: string; salaryMinor: number }[] }
  expect(employees[0]).toMatchObject({ jobTitle: 'Manager', salaryMinor: 100, percentFromMedian: -99, headcount: 5 })
})
