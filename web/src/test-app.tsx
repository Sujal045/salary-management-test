import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { vi } from 'vitest'
import type { Choices } from './api.ts'
import { App } from './App.tsx'

const choices: Choices = {
  countries: [
    { code: 'JP', name: 'Japan', currencyCode: 'JPY', minorDigits: 0 },
    { code: 'US', name: 'United States', currencyCode: 'USD', minorDigits: 2 },
  ],
  departments: [
    { id: 1, name: 'Engineering' },
    { id: 4, name: 'Sales' },
  ],
  jobTitles: [
    { id: 1, name: 'Engineer' },
    { id: 7, name: 'Sales Manager' },
  ],
}

export type ApiRequest = { method: string; path: string; query: URLSearchParams; body: unknown }

/** Opens the app at an address. The function plays the part of the API, except for the choices. */
export function openApp(address: string, answer: (request: ApiRequest) => Response) {
  vi.stubGlobal('fetch', (url: string, options: { method?: string; body?: string } = {}) => {
    const { pathname, searchParams } = new URL(url, 'http://localhost')
    if (pathname === '/api/choices') return Promise.resolve(Response.json(choices))

    const body: unknown = options.body && JSON.parse(options.body)
    return Promise.resolve(answer({ method: options.method ?? 'GET', path: pathname, query: searchParams, body }))
  })

  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter initialEntries={[address]}>
        <App />
      </MemoryRouter>
    </QueryClientProvider>,
  )
}
