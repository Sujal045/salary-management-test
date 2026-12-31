import { and, desc, eq, lte } from 'drizzle-orm'
import type { Database } from './database.ts'
import { countries, currencies, employees, salaryRecords } from './schema.ts'

export type NewEmployee = Omit<typeof employees.$inferInsert, 'id' | 'version'>
/** The country is left out, because changing it would change the currency of the salary history. */
export type EmployeeChanges = Omit<NewEmployee, 'countryCode'>
export type NewSalary = Omit<typeof salaryRecords.$inferInsert, 'id' | 'employeeId' | 'createdAt'>

/** The currency that salaries in a country are paid in. */
export async function findCurrency(db: Database, countryCode: string) {
  const found = await db
    .select({ code: currencies.code, minorDigits: currencies.minorDigits })
    .from(countries)
    .innerJoin(currencies, eq(currencies.code, countries.currencyCode))
    .where(eq(countries.code, countryCode))

  return found[0]
}

/** Saves both or neither, so there is never an employee without a salary. */
export async function createEmployee(db: Database, employee: NewEmployee, firstSalary: NewSalary) {
  return db.transaction(async (tx) => {
    const created = await tx.insert(employees).values(employee).returning({ id: employees.id })
    const employeeId = created[0]!.id
    await tx.insert(salaryRecords).values({ ...firstSalary, employeeId })

    return employeeId
  })
}

/** The salary each employee has on a date: the latest record that starts on or before it. */
export function salariesOn(db: Database, date: string) {
  return db
    .selectDistinctOn([salaryRecords.employeeId])
    .from(salaryRecords)
    .where(lte(salaryRecords.effectiveDate, date))
    .orderBy(salaryRecords.employeeId, desc(salaryRecords.effectiveDate))
    .as('current_salary')
}

/** One employee with the salary in effect today and the full history, newest first. */
export async function findEmployee(db: Database, id: number, today: string) {
  const current = salariesOn(db, today)
  const found = await db
    .select({ employee: employees, currentDate: current.effectiveDate })
    .from(employees)
    .leftJoin(current, eq(current.employeeId, employees.id))
    .where(eq(employees.id, id))
  if (!found[0]) return undefined

  const { employee, currentDate } = found[0]
  const salaryHistory = await db
    .select({
      amountMinor: salaryRecords.amountMinor,
      currencyCode: salaryRecords.currencyCode,
      effectiveDate: salaryRecords.effectiveDate,
      reason: salaryRecords.reason,
    })
    .from(salaryRecords)
    .where(eq(salaryRecords.employeeId, id))
    .orderBy(desc(salaryRecords.effectiveDate))
  const currentSalary = salaryHistory.find((salary) => salary.effectiveDate === currentDate) ?? null

  return { ...employee, currentSalary, salaryHistory }
}

/** Returns false, and saves nothing, when the employee has changed since that version was read. */
export async function updateEmployee(db: Database, id: number, version: number, changes: EmployeeChanges) {
  const updated = await db
    .update(employees)
    .set({ ...changes, version: version + 1 })
    .where(and(eq(employees.id, id), eq(employees.version, version)))
    .returning({ id: employees.id })

  return updated.length === 1
}

/** Returns false, and saves nothing, when the employee has changed since that version was read. */
export async function addSalaryRecord(db: Database, employeeId: number, version: number, salary: NewSalary) {
  return db.transaction(async (tx) => {
    const updated = await tx
      .update(employees)
      .set({ version: version + 1 })
      .where(and(eq(employees.id, employeeId), eq(employees.version, version)))
      .returning({ id: employees.id })
    if (updated.length === 0) return false

    await tx.insert(salaryRecords).values({ ...salary, employeeId })
    return true
  })
}
