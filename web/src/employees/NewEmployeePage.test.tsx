import { cleanup, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, expect, test, vi } from 'vitest'
import { choices, failOnce, openApp } from '../test-app.tsx'

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})

const kenji = {
  fullName: 'Kenji Sato',
  email: 'kenji@example.com',
  countryCode: 'JP',
  departmentId: 4,
  jobTitleId: 7,
  amount: '6140000',
  effectiveDate: '2026-04-01',
}

async function fillIn() {
  await userEvent.type(await screen.findByRole('textbox', { name: 'Full name' }), kenji.fullName)
  await userEvent.type(screen.getByRole('textbox', { name: 'Email' }), kenji.email)
  await userEvent.selectOptions(screen.getByRole('combobox', { name: 'Country' }), 'Japan')
  await userEvent.selectOptions(screen.getByRole('combobox', { name: 'Department' }), 'Sales')
  await userEvent.selectOptions(screen.getByRole('combobox', { name: 'Job title' }), 'Sales Manager')
  await userEvent.type(screen.getByRole('textbox', { name: 'Yearly salary in JPY' }), kenji.amount)
  await userEvent.type(screen.getByLabelText('Start date'), kenji.effectiveDate)
}

function add() {
  return userEvent.click(screen.getByRole('button', { name: 'Add employee' }))
}

test('adds an employee from the list, and then shows the new employee', async () => {
  const sent: unknown[] = []
  openApp('/', ({ method, path, body }) => {
    if (path === '/api/employees' && method === 'GET') return Response.json({ employees: [], total: 0 })
    if (method === 'POST') sent.push(body)
    const salary = { amountMinor: 6_140_000, currencyCode: 'JPY', effectiveDate: '2026-04-01', reason: 'Hired' }
    return Response.json({ ...kenji, id: 43, version: 1, currentSalary: null, salaryHistory: [salary] })
  })

  await userEvent.click(await screen.findByRole('link', { name: 'Add employee' }))
  await fillIn()
  await add()

  expect(await screen.findByRole('heading', { name: 'Kenji Sato' })).toBeTruthy()
  expect(sent).toEqual([kenji])
})

test('nothing is chosen in advance, so HR cannot save a wrong guess', async () => {
  openApp('/employees/new', () => new Response(null, { status: 404 }))
  await screen.findByRole('textbox', { name: 'Yearly salary' })

  const chosen = screen.getAllByRole<HTMLSelectElement>('combobox').map((select) => select.value)

  expect(chosen).toEqual(['', '', ''])
})

test('shows each error beside its field, and keeps what was typed', async () => {
  const fields = { amount: 'Enter the JPY amount using digits and no decimals', effectiveDate: 'Enter a date from 1900 onwards' }
  openApp('/employees/new', () =>
    Response.json({ error: { code: 'invalid_input', message: 'Some values are not valid', fields } }, { status: 400 }),
  )

  await fillIn()
  await add()

  await screen.findByRole('textbox', { name: 'Yearly salary in JPY', description: fields.amount })
  expect(screen.getByText(fields.effectiveDate)).toBeTruthy()
  expect(screen.getByRole<HTMLInputElement>('textbox', { name: 'Full name' }).value).toBe('Kenji Sato')
  expect(screen.getByRole<HTMLSelectElement>('combobox', { name: 'Country' }).value).toBe('JP')
})

test('can try again when the form failed to load', async () => {
  openApp('/employees/new', () => new Response(null, { status: 404 }), failOnce(() => Response.json(choices)))
  await screen.findByText('The form could not be loaded.')

  await userEvent.click(screen.getByRole('button', { name: 'Try again' }))

  expect(await screen.findByRole('textbox', { name: 'Full name' })).toBeTruthy()
})
