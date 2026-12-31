import { focusManager } from '@tanstack/react-query'
import { cleanup, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, expect, test, vi } from 'vitest'
import type { Employee } from '../api.ts'
import { choices, failOnce, openApp } from '../test-app.tsx'

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
  focusManager.setFocused(undefined)
})

const hired = { amountMinor: 8_500_050, currencyCode: 'USD', effectiveDate: '2026-01-01', reason: 'Hired' }
const ana: Employee = {
  id: 42,
  version: 1,
  fullName: 'Ana Silva',
  email: 'ana@example.com',
  countryCode: 'US',
  departmentId: 1,
  jobTitleId: 1,
  currentSalary: hired,
  salaryHistory: [hired],
}

const conflict = { code: 'conflict', message: 'This employee was changed after you opened it.' }

/** Opens Ana's page with an API that remembers what is saved. Returns everything that was sent to it. */
function openAna(refuse?: () => Response | undefined) {
  let saved = ana
  const sent: unknown[] = []
  openApp('/employees/42', ({ method, body }) => {
    if (method !== 'PUT') return Response.json(saved)
    sent.push(body)
    const refusal = refuse?.()
    if (refusal) return refusal
    saved = { ...saved, ...(body as object), version: saved.version + 1 }
    return Response.json(saved)
  })
  return { sent, changeElsewhere: (changes: Partial<Employee>) => (saved = { ...saved, ...changes, version: saved.version + 1 }) }
}

async function retype(label: string, text: string) {
  const input = await screen.findByRole('textbox', { name: label })
  await userEvent.clear(input)
  await userEvent.type(input, text)
}

function save() {
  return userEvent.click(screen.getByRole('button', { name: 'Save' }))
}

test('opens from the list, filled in with the details', async () => {
  const row = { id: 42, fullName: 'Ana Silva', email: '', country: '', department: '', jobTitle: '', currentSalary: null }
  openApp('/', ({ path }) => Response.json(path === '/api/employees/42' ? ana : { employees: [row], total: 1 }))

  await userEvent.click(await screen.findByRole('link', { name: 'Ana Silva' }))

  expect(await screen.findByRole('heading', { name: 'Ana Silva' })).toBeTruthy()
  expect(screen.getByRole<HTMLInputElement>('textbox', { name: 'Email' }).value).toBe('ana@example.com')
  const chosen = screen.getAllByRole<HTMLSelectElement>('combobox').map((select) => select.selectedOptions[0]?.text)
  expect(chosen).toEqual(['Engineering', 'Engineer', 'United States'])
})

test('saves the details, and can save again after that', async () => {
  const { sent } = openAna()

  await retype('Full name', 'Ana Costa')
  await userEvent.selectOptions(screen.getByRole('combobox', { name: 'Department' }), 'Sales')
  await save()
  expect(await screen.findByText('Saved')).toBeTruthy()
  expect(screen.getByRole('heading', { name: 'Ana Costa' })).toBeTruthy()

  await userEvent.selectOptions(screen.getByRole('combobox', { name: 'Job title' }), 'Sales Manager')
  expect(screen.queryByText('Saved')).toBeNull()
  await save()
  await screen.findByText('Saved')

  const first = { version: 1, fullName: 'Ana Costa', email: 'ana@example.com', departmentId: 4, jobTitleId: 1 }
  expect(sent).toEqual([first, { ...first, version: 2, jobTitleId: 7 }])
})

test('the country cannot be changed', async () => {
  openAna()

  const country = await screen.findByRole<HTMLSelectElement>('combobox', { name: 'Country' })

  expect(country.disabled).toBe(true)
})

test('shows each error beside its field, and keeps what was typed', async () => {
  const fields = { email: 'Another employee already uses this email' }
  openAna(() => Response.json({ error: { code: 'invalid_input', message: 'Some values are not valid', fields } }, { status: 400 }))

  await retype('Email', 'bo@example.com')
  await save()

  const email = await screen.findByRole<HTMLInputElement>('textbox', { name: 'Email', description: fields.email })
  expect(email.value).toBe('bo@example.com')
  expect(email.getAttribute('aria-invalid')).toBe('true')
  expect(screen.getByRole('textbox', { name: 'Full name' }).getAttribute('aria-invalid')).toBe('false')
})

test('says so when someone else saved first, and can load the latest details', async () => {
  const { changeElsewhere } = openAna(() => Response.json({ error: conflict }, { status: 409 }))
  await retype('Full name', 'My edit')
  changeElsewhere({ fullName: 'Their edit' })

  await save()
  expect((await screen.findByRole('alert')).textContent).toContain(conflict.message)
  expect(screen.getByRole<HTMLInputElement>('textbox', { name: 'Full name' }).value).toBe('My edit')

  await userEvent.click(screen.getByRole('button', { name: 'Load the latest details' }))
  expect(await screen.findByRole('heading', { name: 'Their edit' })).toBeTruthy()
  expect(screen.getByRole<HTMLInputElement>('textbox', { name: 'Full name' }).value).toBe('Their edit')
  expect(screen.queryByRole('alert')).toBeNull()
})

test('returning to the tab does not swap the version under a half-finished edit', async () => {
  const { sent, changeElsewhere } = openAna()
  await retype('Full name', 'My edit')
  changeElsewhere({ email: 'theirs@example.com' })

  focusManager.setFocused(false)
  focusManager.setFocused(true)
  await save()
  await screen.findByText('Saved')

  expect(sent).toMatchObject([{ version: 1 }])
})

test('says so when the save does not reach the server', async () => {
  openAna(() => new Response('Bad gateway', { status: 502 }))

  await retype('Full name', 'Ana Costa')
  await save()

  expect((await screen.findByRole('alert')).textContent).toBe('The employee could not be saved. Please try again.')
  expect(screen.getByRole<HTMLInputElement>('textbox', { name: 'Full name' }).value).toBe('Ana Costa')
})

test('an unknown employee gets a clear message', async () => {
  const error = { code: 'not_found', message: 'This employee does not exist' }
  openApp('/employees/999', () => Response.json({ error }, { status: 404 }))

  expect((await screen.findByRole('alert')).textContent).toBe('This employee does not exist')
})

test('a damaged address says so', async () => {
  const error = { code: 'invalid_input', message: 'Some values are not valid' }
  openApp('/employees/abc', () => Response.json({ error }, { status: 400 }))

  expect((await screen.findByRole('alert')).textContent).toBe('This address is not valid.')
  expect(screen.getByRole('link', { name: 'Show all employees' })).toBeTruthy()
})

test('can try again when the employee and the choices failed to load', async () => {
  openApp('/employees/42', failOnce(() => Response.json(ana)), failOnce(() => Response.json(choices)))
  await screen.findByText('The employee could not be loaded.')

  await userEvent.click(screen.getByRole('button', { name: 'Try again' }))

  expect(await screen.findByRole('heading', { name: 'Ana Silva' })).toBeTruthy()
})
