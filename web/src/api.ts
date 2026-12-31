import type { listChoices } from '../../server/src/db/choices.ts'
import type { listEmployees } from '../../server/src/db/employee-list.ts'
import type { findOutliers, payPerJobTitle } from '../../server/src/db/insights.ts'
import type { ApiError } from '../../server/src/routes/errors.ts'
import type { changeSalary as changeSalaryOnServer, openEmployee } from '../../server/src/services/employees.ts'
import type { payByCountry } from '../../server/src/services/insights.ts'

// The types come from the server, so the page and the API cannot drift apart.
export type Choices = Awaited<ReturnType<typeof listChoices>>
export type Employee = Awaited<ReturnType<typeof openEmployee>>
export type Salary = Employee['salaryHistory'][number]
export type EmployeeList = Awaited<ReturnType<typeof listEmployees>>
export type CountryPay = Awaited<ReturnType<typeof payByCountry>>
export type JobTitlePay = { jobTitles: Awaited<ReturnType<typeof payPerJobTitle>> }
export type Outliers = Awaited<ReturnType<typeof findOutliers>>

export function fetchChoices() {
  return request<Choices>('/api/choices')
}

export function fetchEmployees(query: URLSearchParams) {
  return request<EmployeeList>(`/api/employees?${query}`)
}

export function fetchEmployee(id: string) {
  return request<Employee>(`/api/employees/${id}`)
}

export function fetchCountryPay() {
  return request<CountryPay>('/api/insights/countries')
}

export function fetchJobTitlePay(countryCode: string) {
  return request<JobTitlePay>(`/api/insights/job-titles?${new URLSearchParams({ country: countryCode })}`)
}

export function fetchOutliers() {
  return request<Outliers>('/api/insights/outliers')
}

/** What the edit form sends. The version is the one that was opened, so newer changes are not overwritten. */
export type EmployeeEdit = Pick<Employee, 'version' | 'fullName' | 'email' | 'departmentId' | 'jobTitleId'>

export function saveEmployee(id: number, edit: EmployeeEdit) {
  return request<Employee>(`/api/employees/${id}`, 'PUT', edit)
}

/** What the form for a new employee sends. The amount is the text as typed, so no digits are lost. */
export type NewEmployee = Omit<EmployeeEdit, 'version'> & { countryCode: string; amount: string; effectiveDate: string }

export function addEmployee(employee: NewEmployee) {
  return request<Employee>('/api/employees', 'POST', employee)
}

export type SalaryChange = { version: number; amount: string; effectiveDate: string; reason: string }

export function changeSalary(id: number, change: SalaryChange) {
  type Result = Awaited<ReturnType<typeof changeSalaryOnServer>>
  return request<Result>(`/api/employees/${id}/salary-changes`, 'POST', change)
}

/** The API refused the request and explained why, in the format every API error has. */
export class Refusal extends Error {
  readonly code: ApiError['error']['code']
  readonly fields: Record<string, string>

  constructor({ code, message, fields = {} }: ApiError['error']) {
    super(message)
    this.code = code
    this.fields = fields
  }
}

async function request<Result>(address: string, method = 'GET', body?: object) {
  const response = await fetch(address, {
    method,
    headers: { 'Content-Type': 'application/json' },
    body: body && JSON.stringify(body),
  })
  // Fails when the answer is not from our API, such as an error page of the hosting service
  const answer = (await response.json()) as unknown
  if (!response.ok) throw new Refusal((answer as ApiError).error)

  return answer as Result
}
