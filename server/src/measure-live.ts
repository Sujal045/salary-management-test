import { measure } from './timing.ts'

// Times whole requests to a running site, network included. It only reads. Results are in docs/performance.md.
const [site, runs = '10'] = process.argv.slice(2)
if (!site) throw new Error('Give the address of the site, such as https://example.com')

const requests = {
  // Does not use the database, so it shows how much of the times below is only the network
  'Health check': '/api/health',
  'First page, by name': '/api/employees?pageSize=25',
  'Last page, by name': '/api/employees?pageSize=25&page=400',
  'Search "sato"': '/api/employees?pageSize=25&search=sato',
  'One country, highest salary first': '/api/employees?pageSize=25&country=JP&sort=salary&direction=desc',
  'One employee with history': '/api/employees/5000',
  'Pay by country': '/api/insights/countries',
  'Pay by job title in one country': '/api/insights/job-titles?country=IN',
  'People far from the median': '/api/insights/outliers',
}

for (const [name, path] of Object.entries(requests)) {
  await measure(name, Number(runs), async () => {
    const response = await fetch(new URL(path, site))
    if (!response.ok) throw new Error(`${path} answered ${response.status}`)
    await response.arrayBuffer()
  })
}
