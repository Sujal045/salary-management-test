import { join } from 'node:path'
import { drizzle } from 'drizzle-orm/pglite'
import { migrate } from 'drizzle-orm/pglite/migrator'
import { countries, currencies, departments, jobTitles } from './schema.ts'

/** A new PostgreSQL inside the test process, built with the real migrations. All tables are empty. */
export async function createEmptyTestDatabase() {
  const db = drizzle()
  await migrate(db, { migrationsFolder: join(import.meta.dirname, '../../migrations') })

  return db
}

/** The same, with one country (US), one department (id 1) and one job title (id 1), but no employees. */
export async function createTestDatabase() {
  const db = await createEmptyTestDatabase()
  await db.insert(currencies).values({ code: 'USD', minorDigits: 2, usdMicrosPerUnit: 1_000_000, rateAsOf: '2026-01-01' })
  await db.insert(countries).values({ code: 'US', name: 'United States', currencyCode: 'USD' })
  await db.insert(departments).values({ name: 'Engineering' })
  await db.insert(jobTitles).values({ name: 'Engineer' })

  return db
}
