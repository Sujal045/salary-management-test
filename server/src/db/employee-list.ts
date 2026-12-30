import { and, eq, ilike, or, sql } from 'drizzle-orm'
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

export type EmployeeQuery = EmployeeFilters & {
  /** The first page is 1. */
  page: number
  pageSize: number
  /** By name when left out. */
  sort?: { by: 'name' | 'country' | 'department' | 'jobTitle' | 'salary'; direction: 'asc' | 'desc' }
}

/** One page of employees, and how many match in total. The salary is null for someone who has not started yet. */
export async function listEmployees(db: Database, query: EmployeeQuery, today: string) {
  const { by, direction } = query.sort ?? { by: 'name', direction: 'asc' }
  if (by === 'salary' && !query.countryCode) {
    throw new Error('Sorting by salary needs one country, because currencies differ')
  }

  const current = salariesOn(db, today)
  const sortColumn = {
    name: employees.fullName,
    country: countries.name,
    department: departments.name,
    jobTitle: jobTitles.name,
    salary: current.amountMinor,
  }[by]

  const page = await db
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
    .where(matches(query))
    // Ends with the id, so that ties keep the same order on every page
    .orderBy(
      direction === 'desc' ? sql`${sortColumn} desc nulls last` : sql`${sortColumn} asc nulls last`,
      employees.fullName,
      employees.id,
    )
    .limit(query.pageSize)
    .offset((query.page - 1) * query.pageSize)
  const total = await db.$count(employees, matches(query))

  return { employees: page, total }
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
