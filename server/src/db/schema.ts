import { sql } from 'drizzle-orm'
import { bigint, check, date, integer, pgTable, text, timestamp, unique, uniqueIndex } from 'drizzle-orm/pg-core'

export const currencies = pgTable('currencies', {
  code: text().primaryKey(),
  /** How many decimals the currency has: 2 for USD, 0 for JPY. */
  minorDigits: integer('minor_digits').notNull(),
  /** What one unit is worth in millionths of a dollar: 6700 means 0.0067 USD. */
  usdMicrosPerUnit: bigint('usd_micros_per_unit', { mode: 'number' }).notNull(),
  rateAsOf: date('rate_as_of').notNull(),
})

export const countries = pgTable('countries', {
  code: text().primaryKey(),
  name: text().notNull(),
  currencyCode: text('currency_code').notNull().references(() => currencies.code),
})

export const departments = pgTable('departments', {
  id: integer().primaryKey().generatedAlwaysAsIdentity(),
  name: text().notNull().unique(),
})

export const jobTitles = pgTable('job_titles', {
  id: integer().primaryKey().generatedAlwaysAsIdentity(),
  name: text().notNull().unique(),
})

export const employees = pgTable(
  'employees',
  {
    id: integer().primaryKey().generatedAlwaysAsIdentity(),
    fullName: text('full_name').notNull(),
    email: text().notNull(),
    countryCode: text('country_code').notNull().references(() => countries.code),
    departmentId: integer('department_id').notNull().references(() => departments.id),
    jobTitleId: integer('job_title_id').notNull().references(() => jobTitles.id),
    /** Goes up on every change, so a save based on old data can be refused. */
    version: integer().notNull().default(1),
  },
  (table) => [uniqueIndex('employees_email_unique').on(sql`lower(${table.email})`)],
)

/** Rows are only ever added. The current salary is the latest one effective on or before today. */
export const salaryRecords = pgTable(
  'salary_records',
  {
    id: integer().primaryKey().generatedAlwaysAsIdentity(),
    employeeId: integer('employee_id').notNull().references(() => employees.id),
    amountMinor: bigint('amount_minor', { mode: 'number' }).notNull(),
    currencyCode: text('currency_code').notNull().references(() => currencies.code),
    effectiveDate: date('effective_date').notNull(),
    reason: text().notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    check('salary_records_amount_positive', sql`${table.amountMinor} > 0`),
    unique('salary_records_employee_date_unique').on(table.employeeId, table.effectiveDate),
  ],
)
