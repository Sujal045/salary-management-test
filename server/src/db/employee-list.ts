import { eq, ilike, or } from 'drizzle-orm'
import type { Database } from './database.ts'
import { salariesOn } from './employees.ts'
import { countries, departments, employees, jobTitles } from './schema.ts'

export type EmployeeFilters = {
  /** Part of a name or an email, in any letter case. */
  search?: string
}

/** Employees in name order. The salary is null for someone who has not started yet. */
export async function listEmployees(db: Database, filters: EmployeeFilters, today: string) {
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
    .where(filters.search ? matchesSearch(filters.search) : undefined)
    .orderBy(employees.fullName, employees.id)
}

function matchesSearch(search: string) {
  // Escape the characters that have a special meaning in a SQL pattern
  const pattern = `%${search.replace(/[\\%_]/g, '\\$&')}%`

  return or(ilike(employees.fullName, pattern), ilike(employees.email, pattern))
}
