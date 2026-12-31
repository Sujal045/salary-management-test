import { cleanup, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, expect, test, vi } from 'vitest'
import type { CountryPay, JobTitlePay, Outliers } from '../api.ts'
import { type ApiRequest, failOnce, openApp } from '../test-app.tsx'

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})

const figures = {
  currencyCode: 'JPY',
  headcount: 634,
  medianMinor: 5_200_000,
  averageMinor: 5_400_000,
  minMinor: 2_000_000,
  maxMinor: 18_350_000,
  totalMinor: 3_423_600_000,
}
const japan = { ...figures, country: 'Japan', totalUsdMinor: 2_293_812_000 }
const usa = { ...japan, country: 'United States', currencyCode: 'USD', headcount: 3_000, medianMinor: 9_000_050 }
const countryPay: CountryPay = {
  headcount: 3_634,
  totalUsdMinor: 4_587_624_000,
  ratesAsOf: '2026-12-30',
  countries: [japan, usa],
}
const jobTitlePay: Record<string, JobTitlePay> = {
  JP: { jobTitles: [{ ...figures, jobTitle: 'Engineer', headcount: 120 }] },
  US: { jobTitles: [{ ...figures, currencyCode: 'USD', jobTitle: 'Recruiter', headcount: 80 }] },
}
const olivia = {
  id: 7,
  fullName: 'Olivia Morin',
  country: 'Canada',
  jobTitle: 'Support Agent',
  currencyCode: 'CAD',
  salaryMinor: 7_300_000,
  medianMinor: 4_415_000,
  headcount: 138,
  percentFromMedian: 65.3,
}
const kenji = { ...olivia, id: 8, fullName: 'Kenji Sato', salaryMinor: 2_200_000, percentFromMedian: -50 }
const outliers: Outliers = { percentLimit: 40, smallestGroup: 5, employees: [olivia, kenji] }

function insights({ path, query }: ApiRequest) {
  if (path === '/api/insights/countries') return Response.json(countryPay)
  if (path === '/api/insights/job-titles') return Response.json(jobTitlePay[query.get('country')!])
  if (path === '/api/insights/outliers') return Response.json(outliers)
  return Response.json({ employees: [], total: 0 })
}

/** The rows of a table, with its headings first. */
async function rowsOf(name: string) {
  const table = await screen.findByRole('table', { name })
  const rows = within(table).getAllByRole('row')
  return rows.map((row) => [...row.children].map((cell) => cell.textContent.replace('\u00a0', ' ')))
}

test('shows pay by country in local currency, with the median before the average', async () => {
  openApp('/', insights)

  await userEvent.click(screen.getByRole('link', { name: 'Insights' }))

  expect(await rowsOf('Pay by country')).toEqual([
    ['Country', 'People', 'Median', 'Average', 'Lowest', 'Highest', 'Yearly total', 'Yearly total in USD'],
    ['Japan', '634', 'JPY 5,200,000', 'JPY 5,400,000', 'JPY 2,000,000', 'JPY 18,350,000', 'JPY 3,423,600,000', 'USD 22,938,120'],
    ['United States', '3,000', 'USD 90,000.50', 'USD 54,000', 'USD 20,000', 'USD 183,500', 'USD 34,236,000', 'USD 22,938,120'],
  ])
})

test('shows what the whole organization pays, for how many people, and the date of the rates', async () => {
  openApp('/insights', insights)

  const total = (await screen.findByText(/for 3,634 people/)).textContent.replace('\u00a0', ' ')

  expect(total).toBe('USD 45,876,240 a year for 3,634 people. Converted with fixed exchange rates of 2026-12-30.')
})

test('shows pay by job title for the first country, and for another one when chosen', async () => {
  openApp('/insights', insights)
  expect((await rowsOf('Pay by job title'))[1]?.slice(0, 3)).toEqual(['Engineer', '120', 'JPY 5,200,000'])

  await userEvent.selectOptions(screen.getByRole('combobox', { name: 'Country' }), 'United States')

  expect(await screen.findByText('Recruiter')).toBeTruthy()
  expect((await rowsOf('Pay by job title'))[1]?.slice(0, 3)).toEqual(['Recruiter', '80', 'USD 52,000'])
})

test('the address decides the country, so a refresh keeps it', async () => {
  openApp('/insights?country=US', insights)

  expect(await screen.findByText('Recruiter')).toBeTruthy()
  expect(screen.getByRole<HTMLSelectElement>('combobox', { name: 'Country' }).value).toBe('US')
})

test('lists people far from the median, explains the rule, and links to each person', async () => {
  openApp('/insights', insights)

  expect(await rowsOf('Far from the median')).toEqual([
    ['Name', 'Country', 'Job title', 'Salary', 'Median', 'Difference', 'People compared'],
    ['Olivia Morin', 'Canada', 'Support Agent', 'CAD 73,000', 'CAD 44,150', '+65.3%', '138'],
    ['Kenji Sato', 'Canada', 'Support Agent', 'CAD 22,000', 'CAD 44,150', '-50.0%', '138'],
  ])
  expect(screen.getByText(/more than 40% above or below the median/).textContent).toContain('fewer than 5 people')
  expect(screen.getByRole('link', { name: 'Olivia Morin' }).getAttribute('href')).toBe('/employees/7')
})

test('says so when nobody is far from the median', async () => {
  openApp('/insights', (request) =>
    request.path === '/api/insights/outliers' ? Response.json({ ...outliers, employees: [] }) : insights(request),
  )

  expect(await screen.findByText('Nobody is that far from the median.')).toBeTruthy()
})

test('when one part cannot be loaded, the others still show', async () => {
  openApp('/insights', (request) =>
    request.path === '/api/insights/countries' ? new Response(null, { status: 500 }) : insights(request),
  )

  expect((await screen.findByRole('alert')).textContent).toContain('could not be loaded')
  expect(await screen.findByRole('table', { name: 'Pay by job title' })).toBeTruthy()
  expect(await screen.findByRole('table', { name: 'Far from the median' })).toBeTruthy()
})

test('can try again for one part that failed to load', async () => {
  const answerCountries = failOnce(() => Response.json(countryPay))
  openApp('/insights', (request) => (request.path === '/api/insights/countries' ? answerCountries() : insights(request)))

  await userEvent.click(await screen.findByRole('button', { name: 'Try again' }))

  expect(await screen.findByRole('table', { name: 'Pay by country' })).toBeTruthy()
  expect(screen.queryByRole('alert')).toBeNull()
})

test('an unknown country in the address shows the first country instead', async () => {
  openApp('/insights?country=XX', insights)

  expect((await rowsOf('Pay by job title'))[1]?.slice(0, 3)).toEqual(['Engineer', '120', 'JPY 5,200,000'])
  expect(screen.getByRole<HTMLSelectElement>('combobox', { name: 'Country' }).value).toBe('JP')
})

test('says so when nobody has a salary yet', async () => {
  openApp('/insights', ({ path }) => {
    if (path === '/api/insights/countries') return Response.json({ headcount: 0, totalUsdMinor: 0, ratesAsOf: null, countries: [] })
    if (path === '/api/insights/job-titles') return Response.json({ jobTitles: [] })
    return Response.json({ ...outliers, employees: [] })
  })

  expect(await screen.findByText('Nobody has a salary yet.')).toBeTruthy()
  expect(await screen.findByText('Nobody has a salary in this country yet.')).toBeTruthy()
  expect(screen.queryByText(/exchange rates/)).toBeNull()
})
