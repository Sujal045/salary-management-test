import { cleanup, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, expect, test, vi } from 'vitest'
import { openApp } from './test-app.tsx'

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})

test('an unknown address says so, and leads back to the employees', async () => {
  openApp('/salaries', () => Response.json({ employees: [], total: 0 }))
  expect(screen.getByRole('alert').textContent).toBe('This page does not exist.')

  await userEvent.click(screen.getByRole('link', { name: 'Show all employees' }))

  expect(await screen.findByRole('heading', { name: 'Employees' })).toBeTruthy()
})
