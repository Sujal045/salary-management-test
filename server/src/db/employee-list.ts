import { and, eq, ilike, or } from 'drizzle-orm'
import type { Database } from './database.ts'
import { salariesOn } from './employees.ts'
import { countries, departments, employees, jobTitles } from './schema.ts'

/** Every filter is optional. An employee must match all the ones that are given. */
export type EmployeeFilters = {
  /** Part of a name or an email, in any letter case. */
  search?: string
  countryCode?: string
  departmentId?: number
  jobTitleId?: number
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
    .where(matches(filters))
    .orderBy(employees.fullName, employees.id)
}

function matches({ search, countryCode, departmentId, jobTitleId }: EmployeeFilters) {
  // and() skips the conditions that are undefined
  return and(
    search ? matchesSearch(search) : undefined,
    countryCode ? eq(employees.countryCode, countryCode) : undefined,
    departmentId ? eq(employees.departmentId, departmentId) : undefined,
    jobTitleId ? eq(employees.jobTitleId, jobTitleId) : undefined,
  )
}

function matchesSearch(search: string) {
  // Escape the characters that have a special meaning in a SQL pattern
  const pattern = `%${search.replace(/[\\%_]/g, '\\$&')}%`

  return or(ilike(employees.fullName, pattern), ilike(employees.email, pattern))
}
