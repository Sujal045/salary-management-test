import { Router } from 'express'
import { z } from 'zod'
import type { Database } from '../db/database.ts'
import { listEmployees } from '../db/employee-list.ts'
import { addEmployee, changeSalary, editEmployee, openEmployee } from '../services/employees.ts'

/** The largest number that fits in the database's id columns. */
const maxId = 2_147_483_647

const fromOne = wholeNumber(maxId, 'Use a whole number from 1')

const address = z.object({ id: fromOne })

const listQuery = z
  .object({
    search: z.string().trim().optional(),
    country: z.string().optional(),
    departmentId: fromOne.optional(),
    jobTitleId: fromOne.optional(),
    sort: z
      .enum(['name', 'country', 'department', 'jobTitle', 'salary'], 'Sort by name, country, department, jobTitle or salary')
      .default('name'),
    direction: z.enum(['asc', 'desc'], 'Use asc or desc').default('asc'),
    page: fromOne.default(1),
    pageSize: wholeNumber(100, 'Use a whole number from 1 to 100').default(25),
  })
  .refine((query) => query.sort !== 'salary' || query.country, {
    path: ['sort'],
    message: 'Choose a country to sort by salary, because currencies differ',
  })

const openedVersion = chosenId('Send the version that was opened')

const employeeDetails = z.object({
  fullName: requiredText('Enter the full name'),
  email: z.string('Enter a valid email address').trim().pipe(z.email('Enter a valid email address')),
  departmentId: chosenId('Choose a department'),
  jobTitleId: chosenId('Choose a job title'),
})

const salaryStart = z.object({
  /** Text such as "85000.50", because a JavaScript number could lose digits. */
  amount: requiredText('Enter the salary'),
  effectiveDate: z
    .iso.date('Enter a date from 1900 onwards')
    .refine((date) => date >= '1900-01-01', 'Enter a date from 1900 onwards'),
})

const newEmployee = employeeDetails.extend({ countryCode: requiredText('Choose a country'), ...salaryStart.shape })

/** There is no country here, so one that is sent anyway is dropped. */
const employeeEdit = employeeDetails.extend({ version: openedVersion })

const salaryChange = salaryStart.extend({
  version: openedVersion,
  reason: requiredText('Enter a reason for the change'),
})

export function employeeRoutes(db: Database, today: () => string) {
  const routes = Router()

  routes.get('/', async (request, response) => {
    const { country, sort, direction, ...rest } = listQuery.parse(request.query)
    const query = { ...rest, countryCode: country, sort: { by: sort, direction } }

    response.json(await listEmployees(db, query, today()))
  })

  routes.get('/:id', async (request, response) => {
    const { id } = address.parse(request.params)

    response.json(await openEmployee(db, id, today()))
  })

  routes.post('/', async (request, response) => {
    const { amount, effectiveDate, ...employee } = newEmployee.parse(request.body ?? {})
    const id = await addEmployee(db, employee, { amount, effectiveDate }, today())

    response.status(201).json(await openEmployee(db, id, today()))
  })

  routes.put('/:id', async (request, response) => {
    const { id } = address.parse(request.params)
    const { version, ...changes } = employeeEdit.parse(request.body ?? {})

    response.json(await editEmployee(db, id, version, changes, today()))
  })

  routes.post('/:id/salary-changes', async (request, response) => {
    const { id } = address.parse(request.params)
    const { version, ...salary } = salaryChange.parse(request.body ?? {})

    response.status(201).json(await changeSalary(db, id, version, salary, today()))
  })

  return routes
}

/** Values in a web address are always text, so this turns them into numbers first. */
function wholeNumber(max: number, message: string) {
  return z.coerce.number(message).int(message).min(1, message).max(max, message)
}

function requiredText(message: string) {
  return z.string(message).trim().min(1, message)
}

/** An id picked from a list, sent as a number. */
function chosenId(message: string) {
  return z.int(message).min(1, message).max(maxId, message)
}
