import request from 'supertest'
import { beforeAll, expect, test } from 'vitest'
import { createApp } from '../app.ts'
import { createEmployee } from '../db/employees.ts'
import { countries, currencies, jobTitles, salaryRecords } from '../db/schema.ts'
import { createEmptyTestDatabase, createTestDatabase } from '../db/test-database.ts'

const today = '2026-03-15'
const engineer = 1
const manager = 2

let db: Awaited<ReturnType<typeof createTestDatabase>>
let app: ReturnType<typeof createApp>

/** @param amounts one salary for each person, in minor units */
async function hire(countryCode: string, jobTitleId: number, amounts: number[], effectiveDate = '2026-01-01') {
  const ids: number[] = []
  for (const amountMinor of amounts) {
    const name = `${countryCode}-${jobTitleId}-${amountMinor}-${effectiveDate}-${ids.length}`
    const employee = { fullName: name, email: `${name}@example.com`, countryCode, departmentId: 1, jobTitleId }
    const currencyCode = countryCode === 'JP' ? 'JPY' : 'USD'
    ids.push(await createEmployee(db, employee, { amountMinor, currencyCode, effectiveDate, reason: 'Hired' }))
  }
  return ids
}

beforeAll(async () => {
  db = await createTestDatabase()
  await db.insert(currencies).values({ code: 'JPY', minorDigits: 0, usdMicrosPerUnit: 6_700, rateAsOf: '2025-12-30' })
  await db.insert(countries).values([
    { code: 'JP', name: 'Japan', currencyCode: 'JPY' },
    { code: 'ZZ', name: 'Nobody works here', currencyCode: 'USD' },
  ])
  await db.insert(jobTitles).values({ name: 'Manager' })

  const [first] = await hire('US', manager, [6_000_000, 7_000_001, 8_000_000, 11_000_000])
  // An old salary and a planned raise, which must not count today
  await db.insert(salaryRecords).values([
    { employeeId: first!, amountMinor: 1_000_000, currencyCode: 'USD', effectiveDate: '2025-01-01', reason: 'Hired' },
    { employeeId: first!, amountMinor: 90_000_000, currencyCode: 'USD', effectiveDate: '2026-06-01', reason: 'Raise' },
  ])
  await hire('US', manager, [70_000_000], '2026-04-01') // has not started yet
  await hire('JP', engineer, [5_000_000, 6_000_000, 7_000_000])

  app = createApp({ db, today: () => today, webRoot: '.' })
})

test('pay by country is in local currency, and the total is in USD', async () => {
  const response = await request(app).get('/api/insights/countries')

  expect(response.status).toBe(200)
  expect(response.body).toEqual({
    headcount: 7,
    totalUsdMinor: 44_060_001,
    ratesAsOf: '2025-12-30',
    countries: [
      {
        country: 'Japan',
        currencyCode: 'JPY',
        headcount: 3,
        medianMinor: 6_000_000,
        averageMinor: 6_000_000,
        minMinor: 5_000_000,
        maxMinor: 7_000_000,
        totalMinor: 18_000_000,
        totalUsdMinor: 12_060_000,
      },
      {
        country: 'United States',
        currencyCode: 'USD',
        headcount: 4,
        medianMinor: 7_500_001, // half a cent is rounded up
        averageMinor: 8_000_000,
        minMinor: 6_000_000,
        maxMinor: 11_000_000,
        totalMinor: 32_000_001,
        totalUsdMinor: 32_000_001,
      },
    ],
  })
})

test('pay by country is empty when there are no employees', async () => {
  const emptyApp = createApp({ db: await createEmptyTestDatabase(), today: () => today, webRoot: '.' })

  const response = await request(emptyApp).get('/api/insights/countries')

  expect(response.body).toEqual({ headcount: 0, totalUsdMinor: 0, ratesAsOf: null, countries: [] })
})

test('pay for each job title in one country', async () => {
  const response = await request(app).get('/api/insights/job-titles?country=US')

  expect(response.status).toBe(200)
  expect(response.body).toEqual({
    jobTitles: [
      {
        jobTitle: 'Manager',
        currencyCode: 'USD',
        headcount: 4,
        medianMinor: 7_500_001,
        averageMinor: 8_000_000,
        minMinor: 6_000_000,
        maxMinor: 11_000_000,
        totalMinor: 32_000_001,
      },
    ],
  })
})

test('pay by job title needs a country, because currencies differ', async () => {
  const response = await request(app).get('/api/insights/job-titles')

  expect(response.status).toBe(400)
  expect(response.body).toMatchObject({ error: { fields: { country: 'Choose a country' } } })
})
