import { join } from 'node:path'
import { drizzle } from 'drizzle-orm/pglite'
import { migrate } from 'drizzle-orm/pglite/migrator'
import { createApp } from './app.ts'
import { seedDatabase } from './seed/seed.ts'

// The real app for the browser journey in e2e/, with a PostgreSQL inside this process. Every start
// gives the same 200 employees on the same date, so the journey never depends on an earlier run.
const today = '2026-01-15'

const db = drizzle()
await migrate(db, { migrationsFolder: join(import.meta.dirname, '../migrations') })
await seedDatabase(db, { count: 200, seed: 1, today })

const app = createApp({ db, today: () => today, webRoot: join(import.meta.dirname, '../../web/dist') })
app.listen(4320, (error) => {
  if (error) throw error
})
