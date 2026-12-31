import { DrizzleQueryError } from 'drizzle-orm'
import type { Database } from '../db/database.ts'
import {
  addSalaryRecord,
  createEmployee,
  type EmployeeChanges,
  findCurrency,
  findEmployee,
  type NewEmployee,
  updateEmployee,
} from '../db/employees.ts'
import { type Currency, parseMoney } from '../domain/money.ts'
import { checkSalaryChange } from '../domain/salary-change.ts'
import { Conflict, InvalidInput, NotFound } from './errors.ts'

/** A salary as the user typed it. */
type SalaryInput = { amount: string; effectiveDate: string; reason: string }

/** One employee with the salary in effect today and the full history. */
export async function openEmployee(db: Database, id: number, today: string) {
  const employee = await findEmployee(db, id, today)
  if (!employee) throw new NotFound('This employee does not exist')

  return employee
}

/** @returns the id of the new employee */
export async function addEmployee(
  db: Database,
  employee: NewEmployee,
  firstSalary: Omit<SalaryInput, 'reason'>,
  today: string,
) {
  const currency = await findCurrency(db, employee.countryCode)
  if (!currency) throw new InvalidInput({ countryCode: 'Choose a country' })

  const salary = readSalary({ ...firstSalary, reason: 'Hired' }, currency, [], today)

  return explainRefusal(createEmployee(db, employee, salary))
}

/** @param version the version the user had open, so that newer changes are never overwritten */
export async function editEmployee(
  db: Database,
  id: number,
  version: number,
  changes: EmployeeChanges,
  today: string,
) {
  const saved = await explainRefusal(updateEmployee(db, id, version, changes))
  const employee = await openEmployee(db, id, today)
  if (!saved) throw changedSinceOpened()

  return employee
}

/** @param version the version the user had open, so that every change is based on the latest history */
export async function changeSalary(db: Database, id: number, version: number, input: SalaryInput, today: string) {
  const employee = await openEmployee(db, id, today)
  // Checked before the rules, because their messages would be about a history the user has not seen
  if (employee.version !== version) throw changedSinceOpened()

  const currency = (await findCurrency(db, employee.countryCode))!
  const existingDates = employee.salaryHistory.map((salary) => salary.effectiveDate)
  const salary = readSalary(input, currency, existingDates, today)

  // Checks the version again, in case someone else saved in the meantime
  const saved = await addSalaryRecord(db, id, version, salary)
  if (!saved) throw changedSinceOpened()

  return {
    employee: await openEmployee(db, id, today),
    /** Raises that were already planned and will replace this salary, so the page can warn HR. */
    laterSalaries: employee.salaryHistory.filter((existing) => existing.effectiveDate > salary.effectiveDate),
  }
}

function changedSinceOpened() {
  return new Conflict(
    'This employee was changed after you opened it. Reload to see the latest details, then try again.',
  )
}

/** Turns the typed salary into one that can be saved, or refuses it with a message for each wrong field. */
function readSalary(input: SalaryInput, currency: Currency, existingDates: string[], today: string) {
  const salary = { ...input, ...readAmount(input.amount, currency) }
  const errors = checkSalaryChange(salary, existingDates, today)
  if (Object.keys(errors).length > 0) throw new InvalidInput(errors)

  return salary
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
