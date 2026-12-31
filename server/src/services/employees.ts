import { DrizzleQueryError } from 'drizzle-orm'
import type { Database } from '../db/database.ts'
import { createEmployee, findCurrency, type NewEmployee } from '../db/employees.ts'
import { type Currency, parseMoney } from '../domain/money.ts'
import { checkSalaryChange } from '../domain/salary-change.ts'
import { InvalidInput } from './errors.ts'

/** @returns the id of the new employee */
export async function addEmployee(
  db: Database,
  employee: NewEmployee,
  firstSalary: { amount: string; effectiveDate: string },
  today: string,
) {
  const currency = await findCurrency(db, employee.countryCode)
  if (!currency) throw new InvalidInput({ countryCode: 'Choose a country' })

  const salary = {
    ...readAmount(firstSalary.amount, currency),
    effectiveDate: firstSalary.effectiveDate,
    reason: 'Hired',
  }
  const errors = checkSalaryChange(salary, [], today)
  if (Object.keys(errors).length > 0) throw new InvalidInput(errors)

  return explainRefusal(createEmployee(db, employee, salary))
}

function readAmount(text: string, currency: Currency) {
  try {
    return parseMoney(text, currency)
  } catch (error) {
    throw new InvalidInput({ amount: (error as Error).message })
  }
}

/** What to tell the user when the database refuses a save, by the name of the constraint in the migrations. */
const refusals: Record<string, Record<string, string>> = {
  employees_email_unique: { email: 'Another employee already uses this email' },
  employees_department_id_departments_id_fk: { departmentId: 'Choose a department' },
  employees_job_title_id_job_titles_id_fk: { jobTitleId: 'Choose a job title' },
}

/** Lets the database do the checking, because looking first would miss two saves at the same moment. */
async function explainRefusal<Result>(save: Promise<Result>) {
  try {
    return await save
  } catch (error) {
    const cause = error instanceof DrizzleQueryError ? (error.cause as { constraint?: string }) : undefined
    const fields = refusals[cause?.constraint ?? '']
    throw fields ? new InvalidInput(fields) : error
  }
}
