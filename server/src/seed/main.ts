import { join } from 'node:path'
import { migrate } from 'drizzle-orm/node-postgres/migrator'
import { connectToDatabase } from '../db/connect.ts'
import { seedDatabase } from './seed.ts'

// The date is fixed, so the data is the same whenever the script runs
const options = { count: 10_000, seed: 1, today: '2026-12-31' }

const { db, close } = connectToDatabase()
try {
  await migrate(db, { migrationsFolder: join(import.meta.dirname, '../../migrations') })
  await seedDatabase(db, { ...options, replace: process.argv.includes('--replace') })
  console.log(`Stored ${options.count} employees`)
} finally {
  await close()
}
