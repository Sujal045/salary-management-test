import type { PgDatabase, PgQueryResultHKT } from 'drizzle-orm/pg-core'

/** Any PostgreSQL connection or transaction: PGlite in tests, Neon in production. */
export type Database = PgDatabase<PgQueryResultHKT>
