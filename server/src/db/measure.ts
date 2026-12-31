import { connectToDatabase } from './connect.ts'
import { type EmployeeQuery, listEmployees } from './employee-list.ts'
import { findEmployee } from './employees.ts'
import { findOutliers, payPerCountry, payPerJobTitle } from './insights.ts'
import { measure } from '../timing.ts'

// Times the real queries against the database in DATABASE_URL. It only reads. Results are in docs/performance.md.
const today = '2026-12-31'
const runs = Number(process.argv[2] ?? 30)
const firstPage = { page: 1, pageSize: 25 }
const lists: Record<string, EmployeeQuery> = {
  'First page, by name': firstPage,
  'Last page, by name': { ...firstPage, page: 400 },
  'Search "sato"': { ...firstPage, search: 'sato' },
  'One country, highest salary first': { ...firstPage, countryCode: 'JP', sort: { by: 'salary', direction: 'desc' } },
  'Country, department and job title': { ...firstPage, countryCode: 'IN', departmentId: 1, jobTitleId: 1 },
}

const { db, close } = connectToDatabase()

try {
  // Shows how much of the times below is only the network. A list makes two trips, and so does one employee.
  await measure('Empty query, one trip', runs, () => db.execute('select 1'))
  for (const [name, query] of Object.entries(lists)) await measure(name, runs, () => listEmployees(db, query, today))
  await measure('One employee with history', runs, () => findEmployee(db, 5_000, today))
  await measure('Pay by country', runs, () => payPerCountry(db, today))
  await measure('Pay by job title in one country', runs, () => payPerJobTitle(db, 'IN', today))
  await measure('People far from the median', runs, () => findOutliers(db, today))
} finally {
  await close()
}
