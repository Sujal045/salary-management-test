import { connectToDatabase } from './connect.ts'
import { type EmployeeQuery, listEmployees } from './employee-list.ts'
import { findEmployee } from './employees.ts'
import { findOutliers, payPerCountry, payPerJobTitle } from './insights.ts'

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

async function measure(name: string, query: () => Promise<unknown>) {
  await query() // the first run also opens the connection
  const times = []
  for (let run = 0; run < runs; run++) {
    const start = performance.now()
    await query()
    times.push(performance.now() - start)
  }
  times.sort((a, b) => a - b)
  console.log(`${name}: median ${times[Math.floor(runs / 2)]!.toFixed(1)} ms, slowest ${times.at(-1)!.toFixed(1)} ms`)
}

try {
  // Shows how much of the times below is only the network. A list makes two trips, and so does one employee.
  await measure('Empty query, one trip', () => db.execute('select 1'))
  for (const [name, query] of Object.entries(lists)) await measure(name, () => listEmployees(db, query, today))
  await measure('One employee with history', () => findEmployee(db, 5_000, today))
  await measure('Pay by country', () => payPerCountry(db, today))
  await measure('Pay by job title in one country', () => payPerJobTitle(db, 'IN', today))
  await measure('People far from the median', () => findOutliers(db, today))
} finally {
  await close()
}
