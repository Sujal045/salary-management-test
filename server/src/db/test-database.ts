import { join } from 'node:path'
import { drizzle } from 'drizzle-orm/pglite'
import { migrate } from 'drizzle-orm/pglite/migrator'

/** A new, empty PostgreSQL inside the test process, built with the real migrations. */
export async function createTestDatabase() {
  const db = drizzle()
  await migrate(db, { migrationsFolder: join(import.meta.dirname, '../../migrations') })

  return db
}
