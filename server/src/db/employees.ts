import { desc, eq, lte } from 'drizzle-orm'
import type { Database } from './database.ts'
import { employees, salaryRecords } from './schema.ts'

export type NewEmployee = Omit<typeof employees.$inferInsert, 'id' | 'version'>
export type NewSalary = Omit<typeof salaryRecords.$inferInsert, 'id' | 'employeeId' | 'createdAt'>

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
  const currentSalary = salaryHistory.find((salary) => salary.effectiveDate === currentDate)

  return { ...employee, currentSalary, salaryHistory }
}
