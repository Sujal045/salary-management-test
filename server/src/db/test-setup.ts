import { mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { drizzle } from 'drizzle-orm/pglite'
import { migrate } from 'drizzle-orm/pglite/migrator'
import type { TestProject } from 'vitest/node'

declare module 'vitest' {
  interface ProvidedContext {
    emptyDatabaseFile: string
  }
}

/**
 * Runs once before all tests. Starting PostgreSQL and running the migrations is slow, so it is done
 * here, and every test file starts from a copy of the result.
 */
export default async function setup(project: TestProject) {
  const db = drizzle()
  await migrate(db, { migrationsFolder: join(import.meta.dirname, '../../migrations') })
  const copy = await db.$client.dumpDataDir('none')
  await db.$client.close()

  const folder = await mkdtemp(join(tmpdir(), 'salary-tests-'))
  const file = join(folder, 'empty-database.tar')
  await writeFile(file, copy.stream())
  project.provide('emptyDatabaseFile', file)

  return () => rm(folder, { recursive: true })
}
