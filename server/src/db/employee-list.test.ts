import { beforeAll, expect, test } from 'vitest'
import { type EmployeeQuery, listEmployees } from './employee-list.ts'
import { createEmployee } from './employees.ts'
import { countries, currencies, departments, jobTitles } from './schema.ts'
import { createTestDatabase } from './test-database.ts'

const today = '2026-03-15'
let db: Awaited<ReturnType<typeof createTestDatabase>>

beforeAll(async () => {
  db = await createTestDatabase()
  await db.insert(currencies).values({ code: 'JPY', minorDigits: 0, usdMicrosPerUnit: 6_700, rateAsOf: '2026-01-01' })
  await db.insert(countries).values({ code: 'JP', name: 'Japan', currencyCode: 'JPY' })
  await db.insert(departments).values({ name: 'Finance' })
  await db.insert(jobTitles).values({ name: 'Accountant' })

  const usd = { amountMinor: 9_000_000, currencyCode: 'USD', effectiveDate: '2026-01-01', reason: 'Hired' }
  const yen = { ...usd, amountMinor: 6_000_000, currencyCode: 'JPY' }
  const engineer = { countryCode: 'US', departmentId: 1, jobTitleId: 1 }
  const accountant = { countryCode: 'JP', departmentId: 2, jobTitleId: 2 }
  await createEmployee(db, { ...accountant, fullName: 'Yuki Sato', email: 'yuki@example.com' }, yen)
  await createEmployee(db, { ...engineer, fullName: 'Ana Silva', email: 'ana_silva@example.com' }, usd)
  await createEmployee(db, { ...engineer, fullName: 'Bo Chen', email: 'bo@example.com' }, { ...usd, amountMinor: 8_000_000, effectiveDate: '2026-04-01' })
})

function list(query: Partial<EmployeeQuery>, date = today) {
  return listEmployees(db, { page: 1, pageSize: 25, ...query }, date)
}

async function namesOf(query: Partial<EmployeeQuery>, date = today) {
  const result = await list(query, date)
  return result.employees.map((employee) => employee.fullName)
}

test('lists employees by name, with the salary in effect today', async () => {
  const result = await list({})

  expect(result.employees).toEqual([
    {
      id: 2,
      fullName: 'Ana Silva',
      email: 'ana_silva@example.com',
      country: 'United States',
      department: 'Engineering',
      jobTitle: 'Engineer',
      currentSalary: { amountMinor: 9_000_000, currencyCode: 'USD' },
    },
    // Bo starts in April, so there is no salary yet
    expect.objectContaining({ fullName: 'Bo Chen', currentSalary: null }),
    expect.objectContaining({ fullName: 'Yuki Sato', currentSalary: { amountMinor: 6_000_000, currencyCode: 'JPY' } }),
  ])
})

test.each([
  { search: 'silva', names: ['Ana Silva'], why: 'part of a name, in any letter case' },
  { search: 'YUKI@', names: ['Yuki Sato'], why: 'part of an email, in any letter case' },
  { search: 'nobody', names: [], why: 'no match' },
  // In SQL, _ means "any character" and % means "anything"
  { search: 'a_s', names: ['Ana Silva'], why: 'an underscore in an email' },
  { search: 'o_c', names: [], why: 'an underscore does not match the space in Bo Chen' },
  { search: '%', names: [], why: 'a percent sign is only a percent sign' },
])('searching "$search" finds $names ($why)', async ({ search, names }) => {
  expect(await namesOf({ search })).toEqual(names)
})

test.each([
  { filters: { countryCode: 'JP' }, names: ['Yuki Sato'] },
  { filters: { departmentId: 1 }, names: ['Ana Silva', 'Bo Chen'] },
  { filters: { jobTitleId: 2 }, names: ['Yuki Sato'] },
  { filters: { countryCode: 'US', search: 'bo' }, names: ['Bo Chen'] },
  { filters: { countryCode: 'JP', departmentId: 1 }, names: [] },
])('filtering by $filters finds $names', async ({ filters, names }) => {
  expect(await namesOf(filters)).toEqual(names)
})

test('returns one page, and the number of employees on all pages', async () => {
  expect(await namesOf({ page: 1, pageSize: 2 })).toEqual(['Ana Silva', 'Bo Chen'])
  expect(await namesOf({ page: 2, pageSize: 2 })).toEqual(['Yuki Sato'])
  expect(await list({ page: 2, pageSize: 2 })).toMatchObject({ total: 3 })
})

test('counts only the employees that match the filters', async () => {
  expect(await list({ countryCode: 'US', pageSize: 1 })).toMatchObject({ total: 2 })
})

test('a page after the last one is empty but still has the total', async () => {
  expect(await list({ page: 9 })).toEqual({ employees: [], total: 3 })
})

test.each([
  { by: 'name', direction: 'desc', names: ['Yuki Sato', 'Bo Chen', 'Ana Silva'] },
  { by: 'country', direction: 'asc', names: ['Yuki Sato', 'Ana Silva', 'Bo Chen'] },
  { by: 'department', direction: 'desc', names: ['Yuki Sato', 'Ana Silva', 'Bo Chen'] },
  { by: 'jobTitle', direction: 'desc', names: ['Ana Silva', 'Bo Chen', 'Yuki Sato'] },
] as const)('sorting by $by $direction gives $names', async ({ by, direction, names }) => {
  expect(await namesOf({ sort: { by, direction } })).toEqual(names)
})

test('sorts by the salary in effect today within one country', async () => {
  const lowestFirst = { countryCode: 'US', sort: { by: 'salary', direction: 'asc' } } as const
  const highestFirst = { countryCode: 'US', sort: { by: 'salary', direction: 'desc' } } as const

  expect(await namesOf(lowestFirst, '2026-04-01')).toEqual(['Bo Chen', 'Ana Silva'])
  expect(await namesOf(highestFirst, '2026-04-01')).toEqual(['Ana Silva', 'Bo Chen'])
  // In March, Bo has no salary yet and comes last in both directions
  expect(await namesOf(lowestFirst)).toEqual(['Ana Silva', 'Bo Chen'])
  expect(await namesOf(highestFirst)).toEqual(['Ana Silva', 'Bo Chen'])
})

test('refuses to sort by salary across countries, because the currencies differ', async () => {
  await expect(list({ sort: { by: 'salary', direction: 'asc' } })).rejects.toThrow('needs one country')
})

// Keep this test last, because it adds employees
test('people with the same name are listed by id, so the order is the same on every page', async () => {
  const sam = { fullName: 'Sam Lee', countryCode: 'US', departmentId: 1, jobTitleId: 1 }
  const salary = { amountMinor: 7_000_000, currencyCode: 'USD', effectiveDate: '2026-01-01', reason: 'Hired' }
  const ids: number[] = []
  for (const n of [1, 2, 3, 4, 5, 6]) {
    ids.push(await createEmployee(db, { ...sam, email: `sam${n}@example.com` }, salary))
  }

  const seen: number[] = []
  for (const page of [1, 2, 3]) {
    const result = await list({ search: 'Sam Lee', page, pageSize: 2 })
    seen.push(...result.employees.map((employee) => employee.id))
  }
  expect(seen).toEqual(ids)
})
