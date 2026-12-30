import { beforeAll, expect, test } from 'vitest'
import { currentSalaryDate } from '../domain/salary-change.ts'
import { addSalaryRecord, createEmployee, findEmployee, updateEmployee } from './employees.ts'
import { employees, salaryRecords } from './schema.ts'
import { createTestDatabase } from './test-database.ts'

let db: Awaited<ReturnType<typeof createTestDatabase>>
beforeAll(async () => {
  db = await createTestDatabase()
})

const ana = { fullName: 'Ana Silva', email: 'ana@example.com', countryCode: 'US', departmentId: 1, jobTitleId: 1 }
const hired = { amountMinor: 9_000_000, currencyCode: 'USD', effectiveDate: '2026-01-01', reason: 'Hired' }

test('a new employee is saved with the first salary', async () => {
  const id = await createEmployee(db, ana, hired)

  expect(await findEmployee(db, id, '2026-03-15')).toEqual({
    ...ana,
    id,
    version: 1,
    currentSalary: hired,
    salaryHistory: [hired],
  })
})

test('an employee is not saved when the first salary is refused', async () => {
  const email = 'refused@example.com'
  await expect(createEmployee(db, { ...ana, email }, { ...hired, amountMinor: 0 })).rejects.toThrow()

  const emails = await db.select({ email: employees.email }).from(employees)
  expect(emails).not.toContainEqual({ email })
})

test('a planned raise is in the history, and becomes the current salary on its date', async () => {
  const raise = { ...hired, amountMinor: 9_500_000, effectiveDate: '2026-06-01', reason: 'Promotion' }
  const id = await createEmployee(db, { ...ana, email: 'planned@example.com' }, hired)
  await db.insert(salaryRecords).values({ ...raise, employeeId: id })

  expect(await findEmployee(db, id, '2026-05-31')).toMatchObject({ currentSalary: hired, salaryHistory: [raise, hired] })
  expect(await findEmployee(db, id, '2026-06-01')).toMatchObject({ currentSalary: raise })
})

test('someone who has not started yet has no current salary', async () => {
  const id = await createEmployee(db, { ...ana, email: 'future@example.com' }, hired)

  expect(await findEmployee(db, id, '2025-12-31')).toMatchObject({ currentSalary: undefined, salaryHistory: [hired] })
})

test('an unknown employee is not found', async () => {
  expect(await findEmployee(db, 999, '2026-03-15')).toBeUndefined()
})

test('SQL and the salary change check agree on the current salary', async () => {
  const dates = ['2026-01-01', '2026-04-01', '2026-06-01']
  const id = await createEmployee(db, { ...ana, email: 'agree@example.com' }, hired)
  await db.insert(salaryRecords).values(
    ['2026-06-01', '2026-04-01'].map((effectiveDate) => ({ ...hired, effectiveDate, employeeId: id })),
  )

  for (const today of ['2025-12-31', '2026-01-01', '2026-03-31', '2026-04-01', '2026-05-31', '2026-06-01']) {
    const employee = await findEmployee(db, id, today)
    expect(employee?.currentSalary?.effectiveDate, today).toBe(currentSalaryDate(dates, today))
  }
})

test('of two edits based on the same version, only the first is saved', async () => {
  const id = await createEmployee(db, { ...ana, email: 'edits@example.com' }, hired)
  const changes = { email: 'edits@example.com', departmentId: 1, jobTitleId: 1 }

  expect(await updateEmployee(db, id, 1, { ...changes, fullName: 'First edit' })).toBe(true)
  expect(await updateEmployee(db, id, 1, { ...changes, fullName: 'Second edit' })).toBe(false)

  expect(await findEmployee(db, id, '2026-03-15')).toMatchObject({ fullName: 'First edit', version: 2 })
})

test('of two salary changes based on the same version, only the first is saved', async () => {
  const id = await createEmployee(db, { ...ana, email: 'raises@example.com' }, hired)
  const april = { ...hired, effectiveDate: '2026-04-01', reason: 'Annual review' }
  const may = { ...hired, effectiveDate: '2026-05-01', reason: 'Promotion' }

  expect(await addSalaryRecord(db, id, 1, april)).toBe(true)
  expect(await addSalaryRecord(db, id, 1, may)).toBe(false)

  expect(await findEmployee(db, id, '2026-03-15')).toMatchObject({ version: 2, salaryHistory: [april, hired] })
})

test('a refused salary record leaves the version as it was', async () => {
  const id = await createEmployee(db, { ...ana, email: 'same-date@example.com' }, hired)

  await expect(addSalaryRecord(db, id, 1, hired)).rejects.toThrow()

  expect(await findEmployee(db, id, '2026-03-15')).toMatchObject({ version: 1, salaryHistory: [hired] })
})
