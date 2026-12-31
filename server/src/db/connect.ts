import { drizzle } from 'drizzle-orm/node-postgres'
import { Pool } from 'pg'

/** Connects to the PostgreSQL named in DATABASE_URL. Call close() when done, or the process keeps running. */
export function connectToDatabase() {
  const connectionString = process.env.DATABASE_URL
  if (!connectionString) throw new Error('DATABASE_URL is not set')

  const pool = new Pool({ connectionString })

  return { db: drizzle(pool), close: () => pool.end() }
}
