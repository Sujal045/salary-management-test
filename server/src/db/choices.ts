import { eq } from 'drizzle-orm'
import type { Database } from './database.ts'
import { countries, currencies, departments, jobTitles } from './schema.ts'

/** Everything the filters and the employee form let HR choose from. */
export async function listChoices(db: Database) {
  return {
    countries: await db
      .select({
        code: countries.code,
        name: countries.name,
        currencyCode: countries.currencyCode,
        minorDigits: currencies.minorDigits,
      })
      .from(countries)
      .innerJoin(currencies, eq(currencies.code, countries.currencyCode))
      .orderBy(countries.name),
    departments: await db.select().from(departments).orderBy(departments.name),
    jobTitles: await db.select().from(jobTitles).orderBy(jobTitles.name),
  }
}
