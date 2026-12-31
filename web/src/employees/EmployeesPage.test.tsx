import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router'
import { afterEach, expect, test, vi } from 'vitest'
import type { EmployeeList } from '../api.ts'
import { App } from '../App.tsx'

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

/** Opens the app at an address. The function plays the part of the API. */
function openApp(address: string, listEmployees: (query: URLSearchParams) => EmployeeList) {
  vi.stubGlobal('fetch', (url: string) => {
    const { pathname, searchParams } = new URL(url, 'http://localhost')
    if (pathname !== '/api/employees') return Promise.resolve(new Response(null, { status: 404 }))
    return Promise.resolve(Response.json(listEmployees(searchParams)))
  })
  renderApp(address)
}

function renderApp(address: string) {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter initialEntries={[address]}>
        <App />
      </MemoryRouter>
    </QueryClientProvider>,
  )
}

/** 60 people on 3 pages, named after the page and sorting that were asked for. */
function sixtyPeople(query: URLSearchParams): EmployeeList {
  const sorting = `${query.get('sort') ?? 'name'} ${query.get('direction') ?? 'asc'}`
  return { employees: [{ ...ana, fullName: `Page ${query.get('page') ?? 1}, ${sorting}` }], total: 60 }
}

function button(name: string) {
  return screen.getByRole<HTMLButtonElement>('button', { name })
}

test('shows each employee with the current salary in its own currency', async () => {
  const kenji = { ...ana, id: 2, fullName: 'Kenji Sato', currentSalary: { amountMinor: 6_140_000, currencyCode: 'JPY' } }
  const zoe = { ...ana, id: 3, fullName: 'Zoe Roy', currentSalary: null }
  openApp('/', () => ({ employees: [ana, kenji, zoe], total: 3 }))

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
  vi.stubGlobal('fetch', () => Promise.resolve(new Response(null, { status: 500 })))
  renderApp('/')

  expect((await screen.findByRole('alert')).textContent).toContain('The employees could not be loaded')
})

test('moves through the pages', async () => {
  openApp('/', sixtyPeople)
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
  openApp('/', sixtyPeople)
  await screen.findByText('Page 1, name asc')

  await userEvent.click(button('Country'))
  await screen.findByText('Page 1, country asc')
  expect(screen.getByRole('columnheader', { name: 'Country' }).getAttribute('aria-sort')).toBe('ascending')

  await userEvent.click(button('Country'))
  await screen.findByText('Page 1, country desc')
  expect(screen.getByRole('columnheader', { name: 'Country' }).getAttribute('aria-sort')).toBe('descending')
})

test('a new sorting starts at the first page again', async () => {
  openApp('/?page=3', sixtyPeople)
  await screen.findByText('Page 3, name asc')

  await userEvent.click(button('Job title'))

  expect(await screen.findByText('Page 1, jobTitle asc')).toBeTruthy()
})

test('the address decides the page and sorting, so a refresh keeps them', async () => {
  openApp('/?page=2&sort=department&direction=desc', sixtyPeople)

  expect(await screen.findByText('Page 2, department desc')).toBeTruthy()
})
