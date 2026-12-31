import request from 'supertest'
import { beforeAll, expect, test } from 'vitest'
import { createApp } from '../app.ts'
import { createEmployee } from '../db/employees.ts'
import { createTestDatabase } from '../db/test-database.ts'

let app: ReturnType<typeof createApp>

beforeAll(async () => {
  const db = await createTestDatabase()
  const engineer = { countryCode: 'US', departmentId: 1, jobTitleId: 1 }
  const hired = { amountMinor: 9_000_000, currencyCode: 'USD', effectiveDate: '2026-01-01', reason: 'Hired' }
  await createEmployee(db, { ...engineer, fullName: 'Ana Silva', email: 'ana@example.com' }, hired)
  await createEmployee(db, { ...engineer, fullName: 'Bo Chen', email: 'bo@example.com' }, { ...hired, effectiveDate: '2026-04-01' })
  app = createApp({ db, today: () => '2026-03-15', webRoot: '.' })
})

test('lists the first page of employees when nothing else is asked for', async () => {
  const response = await request(app).get('/api/employees')

  expect(response.status).toBe(200)
  expect(response.body).toEqual({
    total: 2,
    employees: [
      {
        id: 1,
        fullName: 'Ana Silva',
        email: 'ana@example.com',
        country: 'United States',
        department: 'Engineering',
        jobTitle: 'Engineer',
        currentSalary: { amountMinor: 9_000_000, currencyCode: 'USD' },
      },
      // Starts in April, and today is in March
      expect.objectContaining({ fullName: 'Bo Chen', currentSalary: null }),
    ],
  })
})

test.each([
  { address: '?search= SILVA ', names: ['Ana Silva'], total: 1 },
  { address: '?country=JP', names: [], total: 0 },
  { address: '?departmentId=2', names: [], total: 0 },
  { address: '?jobTitleId=2', names: [], total: 0 },
  { address: '?sort=name&direction=desc', names: ['Bo Chen', 'Ana Silva'], total: 2 },
  { address: '?country=US&sort=salary&direction=desc', names: ['Ana Silva', 'Bo Chen'], total: 2 },
  { address: '?page=2&pageSize=1', names: ['Bo Chen'], total: 2 },
])('$address lists $names of $total', async ({ address, names, total }) => {
  const response = await request(app).get(`/api/employees${address}`)

  const body = response.body as { employees: { fullName: string }[]; total: number }
  expect(body.employees.map((employee) => employee.fullName)).toEqual(names)
  expect(body.total).toBe(total)
})

test.each([
  { address: '?page=0', fields: { page: 'Use a whole number from 1' } },
  { address: '?pageSize=101', fields: { pageSize: 'Use a whole number from 1 to 100' } },
  { address: '?departmentId=abc', fields: { departmentId: 'Use a whole number from 1' } },
  { address: '?departmentId=99999999999', fields: { departmentId: 'Use a whole number from 1' } },
  { address: '?sort=email', fields: { sort: 'Sort by name, country, department, jobTitle or salary' } },
  { address: '?direction=up', fields: { direction: 'Use asc or desc' } },
  { address: '?sort=salary', fields: { sort: 'Choose a country to sort by salary, because currencies differ' } },
])('$address is refused, and says which field is wrong', async ({ address, fields }) => {
  const response = await request(app).get(`/api/employees${address}`)

  expect(response.status).toBe(400)
  expect(response.body).toEqual({ error: { code: 'invalid_input', message: 'Some values are not valid', fields } })
})
