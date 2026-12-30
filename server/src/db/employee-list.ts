import { eq } from 'drizzle-orm'
import type { Database } from './database.ts'
import { salariesOn } from './employees.ts'
import { countries, departments, employees, jobTitles } from './schema.ts'

/** Employees in name order. The salary is null for someone who has not started yet. */
export async function listEmployees(db: Database, today: string) {
  const current = salariesOn(db, today)

  return db
    .select({
      id: employees.id,
      fullName: employees.fullName,
      email: employees.email,
      country: countries.name,
      department: departments.name,
      jobTitle: jobTitles.name,
      currentSalary: { amountMinor: current.amountMinor, currencyCode: current.currencyCode },
    })
    .from(employees)
    .innerJoin(countries, eq(countries.code, employees.countryCode))
    .innerJoin(departments, eq(departments.id, employees.departmentId))
    .innerJoin(jobTitles, eq(jobTitles.id, employees.jobTitleId))
    .leftJoin(current, eq(current.employeeId, employees.id))
    .orderBy(employees.fullName, employees.id)
}
