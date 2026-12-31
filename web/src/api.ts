import type { listChoices } from '../../server/src/db/choices.ts'
import type { listEmployees } from '../../server/src/db/employee-list.ts'

// The types come from the server, so the page and the API cannot drift apart.
export type Choices = Awaited<ReturnType<typeof listChoices>>
export type EmployeeList = Awaited<ReturnType<typeof listEmployees>>

export function fetchChoices() {
  return getJson<Choices>('/api/choices')
}

export function fetchEmployees(query: URLSearchParams) {
  return getJson<EmployeeList>(`/api/employees?${query}`)
}

async function getJson<Result>(address: string) {
  const response = await fetch(address)
  if (!response.ok) throw new Error(`${address} answered ${response.status}`)

  return (await response.json()) as Result
}
