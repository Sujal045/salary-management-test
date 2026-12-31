import { cleanup, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, expect, test, vi } from 'vitest'
import type { EmployeeList } from '../api.ts'
import { choices, failOnce, openApp } from '../test-app.tsx'

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})

const ana: EmployeeList['employees'][number] = {
  id: 1,
  fullName: 'Ana Silva',
  email: 'ana@example.com',
  country: 'United States',
  department: 'Engineering',
  jobTitle: 'Engineer',
  currentSalary: { amountMinor: 8_500_050, currencyCode: 'USD' },
}

function openList(address: string, listEmployees: (query: URLSearchParams) => EmployeeList) {
  openApp(address, ({ query }) => Response.json(listEmployees(query)))
}

/** 60 people on 3 pages, named after the page and sorting that were asked for. */
function sixtyPeople(query: URLSearchParams): EmployeeList {
  const sorting = `${query.get('sort') ?? 'name'} ${query.get('direction') ?? 'asc'}`
  return { employees: [{ ...ana, fullName: `Page ${query.get('page') ?? 1}, ${sorting}` }], total: 60 }
}

/** One person, named after everything that was asked for except the page size. */
function namedAfterQuery(query: URLSearchParams): EmployeeList {
  query.delete('pageSize')
  return { employees: [{ ...ana, fullName: `Asked for: ${query}` }], total: 60 }
}

/** Waits for the choices to load, because a filter cannot be used before that. */
async function choose(filter: string, option: string) {
  const select = screen.getByRole<HTMLSelectElement>('combobox', { name: filter })
  await waitFor(() => expect(select.disabled).toBe(false))
  await userEvent.selectOptions(select, option)
}

function button(name: string) {
  return screen.getByRole<HTMLButtonElement>('button', { name })
}

test('shows each employee with the current salary in its own currency', async () => {
  const kenji = { ...ana, id: 2, fullName: 'Kenji Sato', currentSalary: { amountMinor: 6_140_000, currencyCode: 'JPY' } }
  const zoe = { ...ana, id: 3, fullName: 'Zoe Roy', currentSalary: null }
  openList('/', () => ({ employees: [ana, kenji, zoe], total: 3 }))

  await screen.findByRole('table')

  const rows = screen.getAllByRole('row').map((row) => [...row.children].map((cell) => cell.textContent.replace('\u00a0', ' ')))
  expect(rows).toEqual([
    ['Name', 'Email', 'Country', 'Department', 'Job title', 'Current salary'],
    ['Ana Silva', 'ana@example.com', 'United States', 'Engineering', 'Engineer', 'USD 85,000.50'],
    ['Kenji Sato', 'ana@example.com', 'United States', 'Engineering', 'Engineer', 'JPY 6,140,000'],
    ['Zoe Roy', 'ana@example.com', 'United States', 'Engineering', 'Engineer', 'Not started yet'],
  ])
})

test('says so when the employees cannot be loaded', async () => {
  openApp('/', () => new Response(null, { status: 500 }))

  expect((await screen.findByRole('alert')).textContent).toBe('The employees could not be loaded.')
})

test('says that the employees are loading', () => {
  openApp('/', () => new Promise(() => {}))

  expect(screen.getByRole('status').textContent).toBe('Loading employees…')
})

test('can try again when loading failed', async () => {
  openApp('/', failOnce(() => Response.json({ employees: [ana], total: 1 })))

  await userEvent.click(await screen.findByRole('button', { name: 'Try again' }))

  expect(await screen.findByText('Ana Silva')).toBeTruthy()
  expect(screen.queryByRole('alert')).toBeNull()
})

test('says so when only the filters cannot be loaded, and can try again', async () => {
  const answerChoices = failOnce(() => Response.json(choices))
  openApp('/', () => Response.json({ employees: [ana], total: 1 }), answerChoices)
  expect((await screen.findByRole('alert')).textContent).toBe('The filters could not be loaded.')
  expect(await screen.findByText('Ana Silva')).toBeTruthy()

  await userEvent.click(button('Try again'))

  await choose('Country', 'Japan')
  expect(screen.queryByRole('alert')).toBeNull()
})

test('a damaged address says so, and leads back to all employees', async () => {
  const error = { code: 'invalid_input', message: 'Some values are not valid', fields: { page: 'Use a whole number from 1' } }
  openApp('/?page=abc', ({ query }) =>
    query.has('page') ? Response.json({ error }, { status: 400 }) : Response.json({ employees: [ana], total: 1 }),
  )
  expect((await screen.findByRole('alert')).textContent).toBe('This address is not valid.')

  await userEvent.click(screen.getByRole('link', { name: 'Show all employees' }))

  expect(await screen.findByText('Ana Silva')).toBeTruthy()
})

test('a page after the last one says so, and leads to the first page', async () => {
  openList('/?page=9', (query) => (query.get('page') === '9' ? { employees: [], total: 60 } : sixtyPeople(query)))
  expect(await screen.findByText('There are no employees on this page.')).toBeTruthy()
  expect(screen.queryByText(/of 60/)).toBeNull()

  await userEvent.click(button('Go to the first page'))

  expect(await screen.findByText('Page 1, name asc')).toBeTruthy()
})

test('says so when there are no employees at all', async () => {
  openList('/', () => ({ employees: [], total: 0 }))

  expect(await screen.findByText('There are no employees yet.')).toBeTruthy()
})

test('moves through the pages', async () => {
  openList('/', sixtyPeople)
  await screen.findByText('Page 1, name asc')
  expect(screen.getByText('1–25 of 60')).toBeTruthy()
  expect([button('First').disabled, button('Previous').disabled]).toEqual([true, true])

  await userEvent.click(button('Next'))
  await screen.findByText('Page 2, name asc')
  expect(screen.getByText('26–50 of 60')).toBeTruthy()

  await userEvent.click(button('Last'))
  await screen.findByText('Page 3, name asc')
  expect(screen.getByText('51–60 of 60')).toBeTruthy()
  expect([button('Next').disabled, button('Last').disabled]).toEqual([true, true])
})

test('sorts by a column, and the other way round on the second click', async () => {
  openList('/', sixtyPeople)
  await screen.findByText('Page 1, name asc')

  await userEvent.click(button('Country'))
  await screen.findByText('Page 1, country asc')
  expect(screen.getByRole('columnheader', { name: 'Country' }).getAttribute('aria-sort')).toBe('ascending')

  await userEvent.click(button('Country'))
  await screen.findByText('Page 1, country desc')
  expect(screen.getByRole('columnheader', { name: 'Country' }).getAttribute('aria-sort')).toBe('descending')
})

test('a new sorting starts at the first page again', async () => {
  openList('/?page=3', sixtyPeople)
  await screen.findByText('Page 3, name asc')

  await userEvent.click(button('Job title'))

  expect(await screen.findByText('Page 1, jobTitle asc')).toBeTruthy()
})

test('the address decides the page and sorting, so a refresh keeps them', async () => {
  openList('/?page=2&sort=department&direction=desc', sixtyPeople)

  expect(await screen.findByText('Page 2, department desc')).toBeTruthy()
})

test('searches by name or email, from the first page', async () => {
  openList('/?page=3', namedAfterQuery)

  await userEvent.type(screen.getByRole('searchbox', { name: 'Search by name or email' }), ' silva {Enter}')

  expect(await screen.findByText('Asked for: search=silva')).toBeTruthy()
})

test('filters by country, department and job title together, from the first page', async () => {
  openList('/?page=3', namedAfterQuery)

  await choose('Country', 'Japan')
  await choose('Department', 'Sales')
  await choose('Job title', 'Sales Manager')

  expect(await screen.findByText('Asked for: country=JP&departmentId=4&jobTitleId=7')).toBeTruthy()
})

test('a filter can be removed again', async () => {
  openList('/?country=JP&departmentId=4', namedAfterQuery)

  await choose('Country', 'All countries')

  expect(await screen.findByText('Asked for: departmentId=4')).toBeTruthy()
})

test('sorts by salary only when one country is chosen', async () => {
  openList('/', namedAfterQuery)
  await screen.findByRole('table')
  expect(screen.queryByRole('button', { name: 'Current salary' })).toBeNull()

  await choose('Country', 'Japan')
  await userEvent.click(await screen.findByRole('button', { name: 'Current salary' }))

  expect(await screen.findByText('Asked for: country=JP&sort=salary&direction=asc')).toBeTruthy()
})

test('sorting by salary ends when the country is removed', async () => {
  openList('/?country=JP&sort=salary&direction=desc', namedAfterQuery)

  await choose('Country', 'All countries')

  expect(await screen.findByText('Asked for:')).toBeTruthy()
})

test('the address fills in the search and the filters', async () => {
  openList('/?search=silva&country=JP&departmentId=4&jobTitleId=7', namedAfterQuery)
  await screen.findByRole('option', { name: 'Japan' })

  expect(screen.getByRole<HTMLInputElement>('searchbox').value).toBe('silva')
  const chosen = screen.getAllByRole<HTMLSelectElement>('combobox').map((filter) => filter.selectedOptions[0]?.text)
  expect(chosen).toEqual(['Japan', 'Sales', 'Sales Manager'])
})

test('clears the search and all filters at once, and keeps the sorting', async () => {
  openList('/?search=silva&country=JP&departmentId=4&jobTitleId=7&sort=department&direction=desc', namedAfterQuery)

  await userEvent.click(screen.getByRole('button', { name: 'Clear filters' }))

  expect(await screen.findByText('Asked for: sort=department&direction=desc')).toBeTruthy()
  expect(screen.getByRole<HTMLInputElement>('searchbox').value).toBe('')
  expect(screen.queryByRole('button', { name: 'Clear filters' })).toBeNull()
})

test('says so when nobody matches', async () => {
  openList('/?search=nobody', () => ({ employees: [], total: 0 }))

  expect(await screen.findByText('No employees match the search and filters.')).toBeTruthy()
})
