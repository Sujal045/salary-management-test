import { beforeEach, expect, test } from 'vitest'
import { listEmployees } from '../db/employee-list.ts'
import { findEmployee } from '../db/employees.ts'
import { employees } from '../db/schema.ts'
import { createEmptyTestDatabase } from '../db/test-database.ts'
import { generateEmployees } from './generator.ts'
import { seedDatabase } from './seed.ts'

const options = { count: 200, seed: 1, today: '2026-12-31' }
let db: Awaited<ReturnType<typeof createEmptyTestDatabase>>
beforeEach(async () => {
  db = await createEmptyTestDatabase()
})

test('stores every generated employee with the whole salary history', async () => {
  await seedDatabase(db, options)

  const generated = generateEmployees(options)
  const { employees: stored, total } = await listEmployees(db, { page: 1, pageSize: 200 }, options.today)
  expect(total).toBe(200)

  for (const { id, email, country, department, jobTitle } of stored) {
    const expected = generated.find((employee) => employee.email === email)!
    const found = await findEmployee(db, id, options.today)
    expect(found).toMatchObject({ fullName: expected.fullName, countryCode: expected.countryCode })
    expect({ department, jobTitle }).toEqual({ department: expected.department, jobTitle: expected.jobTitle })
    expect(country).not.toBe('')
    expect(found?.salaryHistory).toEqual(expected.salaries.toReversed())
  }
})

test('refuses to touch a database that already has employees', async () => {
  await seedDatabase(db, options)

  await expect(seedDatabase(db, { ...options, seed: 2 })).rejects.toThrow('already has employees')
})

test('replaces everything when asked to, so the demo data can be restored', async () => {
  await seedDatabase(db, options)
  await db.update(employees).set({ fullName: 'Changed by a visitor' })

  await seedDatabase(db, { ...options, replace: true })

  const { employees: stored, total } = await listEmployees(db, { page: 1, pageSize: 200, search: 'visitor' }, options.today)
  expect({ stored, total }).toEqual({ stored: [], total: 0 })
  expect(await db.$count(employees)).toBe(200)
})
