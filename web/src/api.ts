import type { listEmployees } from '../../server/src/db/employee-list.ts'

/** The type comes from the server, so the page and the API cannot drift apart. */
export type EmployeeList = Awaited<ReturnType<typeof listEmployees>>

export function fetchEmployees(query: URLSearchParams) {
  return getJson<EmployeeList>(`/api/employees?${query}`)
}

async function getJson<Result>(address: string) {
  const response = await fetch(address)
  if (!response.ok) throw new Error(`${address} answered ${response.status}`)

  return (await response.json()) as Result
}
