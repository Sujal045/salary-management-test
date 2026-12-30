import { beforeAll, expect, test } from 'vitest'
import { countries, currencies, departments, employees, jobTitles, salaryRecords } from './schema.ts'
import { createTestDatabase } from './test-database.ts'

let db: Awaited<ReturnType<typeof createTestDatabase>>

const ana = { fullName: 'Ana Silva', email: 'ana@example.com', countryCode: 'US', departmentId: 1, jobTitleId: 1 }
const salary = {
  employeeId: 1,
  amountMinor: 9_000_000,
  currencyCode: 'USD',
  effectiveDate: '2026-01-01',
  reason: 'Hired',
}

beforeAll(async () => {
  db = await createTestDatabase()
  await db.insert(currencies).values({ code: 'USD', minorDigits: 2, usdMicrosPerUnit: 1_000_000, rateAsOf: '2026-01-01' })
  await db.insert(countries).values({ code: 'US', name: 'United States', currencyCode: 'USD' })
  await db.insert(departments).values({ name: 'Engineering' })
  await db.insert(jobTitles).values({ name: 'Engineer' })
  await db.insert(employees).values(ana)
  await db.insert(salaryRecords).values(salary)
})

test('two employees cannot share an email, whatever the letter case', async () => {
  const insert = db.insert(employees).values({ ...ana, email: 'ANA@example.com' })

  await expect(insert).rejects.toMatchObject({ cause: { constraint: 'employees_email_unique' } })
})

test.each([
  { problem: 'country', values: { countryCode: 'XX' }, constraint: 'employees_country_code_countries_code_fk' },
  { problem: 'department', values: { departmentId: 99 }, constraint: 'employees_department_id_departments_id_fk' },
  { problem: 'job title', values: { jobTitleId: 99 }, constraint: 'employees_job_title_id_job_titles_id_fk' },
])('an employee cannot have an unknown $problem', async ({ values, constraint }) => {
  const insert = db.insert(employees).values({ ...ana, email: 'new@example.com', ...values })

  await expect(insert).rejects.toMatchObject({ cause: { constraint } })
})

test.each([
  { problem: 'for an unknown employee', values: { employeeId: 99 }, constraint: 'salary_records_employee_id_employees_id_fk' },
  { problem: 'in an unknown currency', values: { currencyCode: 'XXX' }, constraint: 'salary_records_currency_code_currencies_code_fk' },
  { problem: 'on a date that already has one', values: { effectiveDate: '2026-01-01' }, constraint: 'salary_records_employee_date_unique' },
  { problem: 'of zero', values: { amountMinor: 0 }, constraint: 'salary_records_amount_positive' },
])('a salary cannot be $problem', async ({ values, constraint }) => {
  const insert = db.insert(salaryRecords).values({ ...salary, effectiveDate: '2026-02-01', ...values })

  await expect(insert).rejects.toMatchObject({ cause: { constraint } })
})
