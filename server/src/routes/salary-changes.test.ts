import request from 'supertest'
import { beforeAll, expect, test } from 'vitest'
import { createApp } from '../app.ts'
import { createEmployee } from '../db/employees.ts'
import { countries, currencies } from '../db/schema.ts'
import { createTestDatabase } from '../db/test-database.ts'
import { changeSalary } from '../services/employees.ts'
import { Conflict } from '../services/errors.ts'

let db: Awaited<ReturnType<typeof createTestDatabase>>
let app: ReturnType<typeof createApp>
beforeAll(async () => {
  db = await createTestDatabase()
  await db.insert(currencies).values({ code: 'JPY', minorDigits: 0, usdMicrosPerUnit: 6_700, rateAsOf: '2026-01-01' })
  await db.insert(countries).values({ code: 'JP', name: 'Japan', currencyCode: 'JPY' })
  app = createApp({ db, today: () => '2026-03-15', webRoot: '.' })
})

const hired = { amountMinor: 9_000_000, currencyCode: 'USD', effectiveDate: '2026-01-01', reason: 'Hired' }
const raise = { version: 1, amount: '95000.50', effectiveDate: '2026-03-01', reason: 'Promotion' }
const savedRaise = { amountMinor: 9_500_050, currencyCode: 'USD', effectiveDate: '2026-03-01', reason: 'Promotion' }

/** Each test gets its own employee, hired on 2026-01-01. */
async function hire(name: string, countryCode = 'US', currencyCode = 'USD') {
  const employee = { fullName: name, email: `${name}@example.com`, countryCode, departmentId: 1, jobTitleId: 1 }
  const id = await createEmployee(db, employee, { ...hired, currencyCode })
  return `/api/employees/${id}`
}

function postChange(employee: string, input: object) {
  return request(app).post(`${employee}/salary-changes`).send(input)
}

test('adds a new salary and keeps the old one in the history', async () => {
  const response = await postChange(await hire('raise'), raise)

  expect(response.status).toBe(201)
  expect(response.body).toMatchObject({
    employee: { version: 2, currentSalary: savedRaise, salaryHistory: [savedRaise, hired] },
    laterSalaries: [],
  })
})

test('a raise planned for later does not change the current salary yet', async () => {
  const response = await postChange(await hire('planned'), { ...raise, effectiveDate: '2026-06-01' })

  expect(response.status).toBe(201)
  expect(response.body).toMatchObject({
    employee: { currentSalary: hired, salaryHistory: [{ effectiveDate: '2026-06-01' }, hired] },
  })
})

test('an earlier change is allowed, and the answer includes the raise already planned for later', async () => {
  const employee = await hire('earlier')
  await postChange(employee, { ...raise, effectiveDate: '2026-06-01', reason: 'Annual review' })

  const response = await postChange(employee, { ...raise, version: 2, effectiveDate: '2026-04-01' })

  expect(response.status).toBe(201)
  expect(response.body).toMatchObject({
    laterSalaries: [{ ...savedRaise, effectiveDate: '2026-06-01', reason: 'Annual review' }],
  })
})

test('the amount is read in the currency of the employee', async () => {
  const response = await postChange(await hire('yen', 'JP', 'JPY'), { ...raise, amount: '6140000' })

  expect(response.body).toMatchObject({
    employee: { currentSalary: { amountMinor: 6_140_000, currencyCode: 'JPY' } },
  })
})

test('a change based on old data is refused as a conflict, even when its date is no longer allowed either', async () => {
  const employee = await hire('stale')
  await postChange(employee, raise)

  const response = await postChange(employee, raise)

  expect(response.status).toBe(409)
  expect(response.body).toMatchObject({ error: { code: 'conflict' } })
  expect((await request(app).get(employee)).body).toMatchObject({ version: 2, salaryHistory: [savedRaise, hired] })
})

test('of two changes that both loaded the same version, only one is saved', async () => {
  const id = Number((await hire('same-moment')).split('/').at(-1))

  // Straight to the service, because two requests do not reliably overlap in a test
  const results = await Promise.allSettled(
    ['2026-04-01', '2026-05-01'].map((effectiveDate) => changeSalary(db, id, 1, { ...raise, effectiveDate }, '2026-03-15')),
  )

  expect(results.map((result) => result.status).sort()).toEqual(['fulfilled', 'rejected'])
  expect(results).toContainEqual({ status: 'rejected', reason: expect.any(Conflict) as Conflict })
})

test.each([
  { wrong: { amount: '0' }, fields: { amount: 'Enter an amount greater than zero' } },
  { wrong: { amount: '95000.505' }, fields: { amount: 'Enter the USD amount using digits and at most 2 decimals' } },
  {
    wrong: { effectiveDate: '2026-01-01' },
    fields: { effectiveDate: 'Choose a date after 2026-01-01, when the current salary started' },
  },
  { wrong: { effectiveDate: '2027-03-16' }, fields: { effectiveDate: 'Choose a date no more than 12 months from today' } },
  { wrong: { reason: '  ' }, fields: { reason: 'Enter a reason for the change' } },
  {
    wrong: { version: undefined, amount: undefined, effectiveDate: undefined, reason: undefined },
    fields: {
      version: 'Send the version that was opened',
      amount: 'Enter the salary',
      effectiveDate: 'Enter a date from 1900 onwards',
      reason: 'Enter a reason for the change',
    },
  },
])('$wrong is refused beside its field, and nothing is saved', async ({ wrong, fields }) => {
  const employee = await hire(`refused-${JSON.stringify(wrong)}`)

  const response = await postChange(employee, { ...raise, ...wrong })

  expect(response.status).toBe(400)
  expect(response.body).toEqual({ error: { code: 'invalid_input', message: 'Some values are not valid', fields } })
  expect((await request(app).get(employee)).body).toMatchObject({ version: 1, salaryHistory: [hired] })
})

test('the salary of an unknown employee cannot be changed', async () => {
  const response = await postChange('/api/employees/999', raise)

  expect(response.status).toBe(404)
  expect(response.body).toMatchObject({ error: { message: 'This employee does not exist' } })
})
