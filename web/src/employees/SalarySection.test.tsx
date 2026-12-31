import { cleanup, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, expect, test, vi } from 'vitest'
import type { Employee } from '../api.ts'
import { openApp } from '../test-app.tsx'

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})

const hired = { amountMinor: 8_500_000, currencyCode: 'USD', effectiveDate: '2025-01-01', reason: 'Hired' }
const current = { amountMinor: 9_000_000, currencyCode: 'USD', effectiveDate: '2026-01-01', reason: 'Annual review' }
const planned = { amountMinor: 9_500_000, currencyCode: 'USD', effectiveDate: '2026-06-01', reason: 'Promotion' }
const ana: Employee = {
  id: 42,
  version: 1,
  fullName: 'Ana Silva',
  email: 'ana@example.com',
  countryCode: 'US',
  departmentId: 1,
  jobTitleId: 1,
  currentSalary: current,
  salaryHistory: [planned, current, hired],
}
const raise = { amountMinor: 9_200_050, currencyCode: 'USD', effectiveDate: '2026-03-01', reason: 'New role' }
const afterRaise = { ...ana, version: 2, currentSalary: raise, salaryHistory: [planned, raise, current, hired] }

/** Opens an employee's page. Every salary change gets the same answer. Returns what was sent. */
function openEmployee(employee: Employee, answerToChange = () => Response.json({ employee: afterRaise, laterSalaries: [planned] })) {
  const sent: unknown[] = []
  openApp('/employees/42', ({ method, path, body }) => {
    if (method === 'GET') return Response.json(employee)
    sent.push({ path, body })
    return path.endsWith('/salary-changes') ? answerToChange() : Response.json(afterRaise)
  })
  return sent
}

/** The rows of the history, without the heading. */
async function historyRows() {
  const table = await screen.findByRole('table', { name: 'Salary history' })
  const rows = within(table).getAllByRole('row').slice(1)
  return rows.map((row) => [...row.children].map((cell) => cell.textContent.replace('\u00a0', ' ')))
}

async function typeRaise() {
  await userEvent.type(await screen.findByRole('textbox', { name: 'New yearly salary in USD' }), '92000.50')
  await userEvent.type(screen.getByLabelText('Effective date'), '2026-03-01')
  await userEvent.type(screen.getByRole('textbox', { name: 'Reason' }), 'New role')
}

function save() {
  return userEvent.click(screen.getByRole('button', { name: 'Save salary change' }))
}

test('shows the history, newest first, with the planned and current salary marked', async () => {
  openEmployee(ana)

  expect(await historyRows()).toEqual([
    ['2026-06-01', 'Planned', 'USD 95,000', 'Promotion'],
    ['2026-01-01', 'Current', 'USD 90,000', 'Annual review'],
    ['2025-01-01', '', 'USD 85,000', 'Hired'],
  ])
})

test('someone who has not started yet has only planned salaries', async () => {
  openEmployee({ ...ana, currentSalary: null, salaryHistory: [planned] })

  expect(await historyRows()).toEqual([['2026-06-01', 'Planned', 'USD 95,000', 'Promotion']])
  expect(screen.getByText('Not started yet')).toBeTruthy()
})

test('saves a salary change, shows it in the history, and empties the form', async () => {
  const sent = openEmployee(ana)
  await typeRaise()

  await save()

  expect(await screen.findByText('Salary change saved')).toBeTruthy()
  expect(sent).toEqual([
    {
      path: '/api/employees/42/salary-changes',
      body: { version: 1, amount: '92000.50', effectiveDate: '2026-03-01', reason: 'New role' },
    },
  ])
  expect((await historyRows())[1]).toEqual(['2026-03-01', 'Current', 'USD 92,000.50', 'New role'])
  expect(screen.getByRole<HTMLInputElement>('textbox', { name: 'Reason' }).value).toBe('')
})

test('warns before saving that a later raise is already planned, and does not block', async () => {
  const sent = openEmployee(ana)
  await screen.findByRole('table', { name: 'Salary history' })
  expect(screen.queryByText(/already planned/)).toBeNull()

  await typeRaise()

  const warning = screen.getByText(/already planned/).textContent.replace('\u00a0', ' ')
  expect(warning).toBe('A change to USD 95,000 is already planned for 2026-06-01. It will replace this salary on that date.')
  expect(sent).toEqual([])
  await save()
  expect(await screen.findByText('Salary change saved')).toBeTruthy()
})

test('does not warn when the change comes after every planned raise', async () => {
  openEmployee(ana)

  await userEvent.type(await screen.findByLabelText('Effective date'), '2026-07-01')

  expect(screen.queryByText(/already planned/)).toBeNull()
})

test('shows each error beside its field, and keeps what was typed', async () => {
  const fields = { effectiveDate: 'Choose a date after 2026-01-01, when the current salary started' }
  openEmployee(ana, () =>
    Response.json({ error: { code: 'invalid_input', message: 'Some values are not valid', fields } }, { status: 400 }),
  )
  await typeRaise()

  await save()

  const date = await screen.findByLabelText<HTMLInputElement>('Effective date')
  expect(await screen.findByText(fields.effectiveDate)).toBeTruthy()
  expect([date.value, date.getAttribute('aria-invalid')]).toEqual(['2026-03-01', 'true'])
})

test('says so when someone else saved first, and can load the latest history', async () => {
  const message = 'This employee was changed after you opened it.'
  let saved = ana
  let changesSent = 0
  openApp('/employees/42', ({ method }) => {
    if (method === 'GET') return Response.json(saved)
    changesSent += 1
    saved = afterRaise // someone else was faster
    return Response.json({ error: { code: 'conflict', message } }, { status: 409 })
  })
  await typeRaise()

  await save()
  expect((await screen.findByRole('alert')).textContent).toBe(message)
  await userEvent.click(screen.getByRole('button', { name: 'Load the latest details' }))

  expect(await screen.findByText('New role')).toBeTruthy()
  expect(screen.queryByRole('alert')).toBeNull()
  expect(changesSent).toBe(1) // loading must not send the change again
})

test('a salary change keeps half-typed details, which can then be saved too', async () => {
  const sent = openEmployee(ana)
  const name = await screen.findByRole<HTMLInputElement>('textbox', { name: 'Full name' })
  await userEvent.clear(name)
  await userEvent.type(name, 'Ana Costa')
  await typeRaise()

  await save()
  await screen.findByText('Salary change saved')
  await userEvent.click(screen.getByRole('button', { name: 'Save' }))

  expect(sent[1]).toMatchObject({ path: '/api/employees/42', body: { version: 2, fullName: 'Ana Costa' } })
})
