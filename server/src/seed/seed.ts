import { sql } from 'drizzle-orm'
import type { Database } from '../db/database.ts'
import { countries, currencies, departments, employees, jobTitles, salaryRecords } from '../db/schema.ts'
import { generateEmployees } from './generator.ts'
import * as reference from './reference-data.ts'

type Options = {
  count: number
  seed: number
  today: string
  /** Delete everything first. Without this, a database that has employees is left alone. */
  replace?: boolean
}

/** Fills the database with sample data. Everything happens in one transaction, so it all works or nothing changes. */
export async function seedDatabase(db: Database, { replace = false, ...options }: Options) {
  await db.transaction(async (tx) => {
    if (!replace && (await tx.$count(employees)) > 0) {
      throw new Error('The database already has employees. Nothing was changed.')
    }
    await tx.execute(
      sql`truncate ${currencies}, ${countries}, ${departments}, ${jobTitles}, ${employees}, ${salaryRecords} restart identity`,
    )

    await tx.insert(currencies).values(reference.currencies)
    await tx.insert(countries).values(reference.countries)
    const departmentNames = new Set(reference.jobTitles.map((jobTitle) => jobTitle.department))
    const savedDepartments = await tx.insert(departments).values([...departmentNames].map((name) => ({ name }))).returning()
    const savedJobTitles = await tx.insert(jobTitles).values(reference.jobTitles).returning()
    const departmentIds = new Map(savedDepartments.map(({ name, id }) => [name, id]))
    const jobTitleIds = new Map(savedJobTitles.map(({ name, id }) => [name, id]))

    // In groups, because PostgreSQL accepts at most 65,535 values in one statement
    for (const group of inGroupsOf(1_000, generateEmployees(options))) {
      const saved = await tx
        .insert(employees)
        .values(
          group.map((employee) => ({
            ...employee,
            departmentId: departmentIds.get(employee.department)!,
            jobTitleId: jobTitleIds.get(employee.jobTitle)!,
          })),
        )
        .returning({ id: employees.id, email: employees.email })
      const employeeIds = new Map(saved.map(({ email, id }) => [email, id]))

      await tx.insert(salaryRecords).values(
        group.flatMap(({ email, salaries }) =>
          salaries.map((salary) => ({ ...salary, employeeId: employeeIds.get(email)! })),
        ),
      )
    }
  })
}

function inGroupsOf<T>(size: number, items: T[]) {
  const groups = []
  for (let start = 0; start < items.length; start += size) groups.push(items.slice(start, start + size))

  return groups
}
