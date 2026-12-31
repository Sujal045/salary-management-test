import request from 'supertest'
import { beforeAll, expect, test } from 'vitest'
import { createApp } from '../app.ts'
import { countries, currencies } from '../db/schema.ts'
import { createTestDatabase } from '../db/test-database.ts'

let app: ReturnType<typeof createApp>
beforeAll(async () => {
  const db = await createTestDatabase()
  await db.insert(currencies).values({ code: 'JPY', minorDigits: 0, usdMicrosPerUnit: 6_700, rateAsOf: '2026-01-01' })
  await db.insert(countries).values({ code: 'JP', name: 'Japan', currencyCode: 'JPY' })
  app = createApp({ db, today: () => '2026-03-15', webRoot: '.' })
})

const ana = { fullName: 'Ana Silva', email: 'ana@example.com', countryCode: 'US', departmentId: 1, jobTitleId: 1 }
const firstSalary = { amount: '85000.50', effectiveDate: '2026-03-01' }

function create(input: object) {
  return request(app).post('/api/employees').send(input)
}

async function countEmployees() {
  const response = await request(app).get('/api/employees')
  return (response.body as { total: number }).total
}

test('creates an employee with a first salary in the currency of the country', async () => {
  const response = await create({ ...ana, ...firstSalary })

  const salary = { amountMinor: 8_500_050, currencyCode: 'USD', effectiveDate: '2026-03-01', reason: 'Hired' }
  expect(response.status).toBe(201)
  expect(response.body).toEqual({
    ...ana,
    id: expect.any(Number) as number,
    version: 1,
    currentSalary: salary,
    salaryHistory: [salary],
  })
})

test('spaces around the name and email are not saved', async () => {
  const response = await create({ ...ana, ...firstSalary, fullName: ' Bo Chen ', email: ' bo@example.com ' })

  expect(response.body).toMatchObject({ fullName: 'Bo Chen', email: 'bo@example.com' })
})

test('an empty form gets a message for every field', async () => {
  const response = await create({})

  expect(response.status).toBe(400)
  expect(response.body).toEqual({
    error: {
      code: 'invalid_input',
      message: 'Some values are not valid',
      fields: {
        fullName: 'Enter the full name',
        email: 'Enter a valid email address',
        countryCode: 'Choose a country',
        departmentId: 'Choose a department',
        jobTitleId: 'Choose a job title',
        amount: 'Enter the salary',
        effectiveDate: 'Enter a date from 1900 onwards',
      },
    },
  })
})

test.each([
  { wrong: { fullName: '   ' }, fields: { fullName: 'Enter the full name' } },
  { wrong: { email: 'ana' }, fields: { email: 'Enter a valid email address' } },
  { wrong: { email: 'ANA@example.com' }, fields: { email: 'Another employee already uses this email' } },
  { wrong: { countryCode: 'XX' }, fields: { countryCode: 'Choose a country' } },
  { wrong: { departmentId: 99 }, fields: { departmentId: 'Choose a department' } },
  { wrong: { jobTitleId: 99 }, fields: { jobTitleId: 'Choose a job title' } },
  { wrong: { amount: '0' }, fields: { amount: 'Enter an amount greater than zero' } },
  {
    wrong: { countryCode: 'JP', amount: '6140000.5' },
    fields: { amount: 'Enter the JPY amount using digits and no decimals' },
  },
  { wrong: { effectiveDate: '2026-02-30' }, fields: { effectiveDate: 'Enter a date from 1900 onwards' } },
  { wrong: { effectiveDate: '0202-03-01' }, fields: { effectiveDate: 'Enter a date from 1900 onwards' } },
  { wrong: { effectiveDate: '2027-03-16' }, fields: { effectiveDate: 'Choose a date no more than 12 months from today' } },
])('$wrong is refused beside its field, and nothing is saved', async ({ wrong, fields }) => {
  await create({ ...ana, ...firstSalary }) // so that Ana's email is taken, whichever test runs first
  const before = await countEmployees()

  const response = await create({ ...ana, ...firstSalary, email: 'new@example.com', ...wrong })

  expect(response.status).toBe(400)
  expect(response.body).toEqual({ error: { code: 'invalid_input', message: 'Some values are not valid', fields } })
  expect(await countEmployees()).toBe(before)
})

test('a request that is not valid JSON is refused', async () => {
  const response = await request(app).post('/api/employees').type('json').send('{"fullName":')

  expect(response.status).toBe(400)
  expect(response.body).toEqual({ error: { code: 'invalid_input', message: 'The request could not be read' } })
})

/** Creates an employee to edit, and returns the address and the values an edit form would send. */
async function openForm(email: string) {
  const response = await create({ ...ana, ...firstSalary, email })
  const { id, version } = response.body as { id: number; version: number }

  return { address: `/api/employees/${id}`, form: { version, fullName: 'Ana Silva', email, departmentId: 1, jobTitleId: 1 } }
}

test('saves an edit and answers with the new version', async () => {
  const { address, form } = await openForm('edit@example.com')

  const response = await request(app).put(address).send({ ...form, fullName: 'Ana Costa' })

  expect(response.status).toBe(200)
  expect(response.body).toMatchObject({ fullName: 'Ana Costa', version: 2, salaryHistory: [{ amountMinor: 8_500_050 }] })
})

test('an edit based on old data is refused, and the first edit stays', async () => {
  const { address, form } = await openForm('two-edits@example.com')
  await request(app).put(address).send({ ...form, fullName: 'First edit' })

  const response = await request(app).put(address).send({ ...form, fullName: 'Second edit' })

  expect(response.status).toBe(409)
  expect(response.body).toEqual({
    error: {
      code: 'conflict',
      message: 'This employee was changed after you opened it. Reload to see the latest details, then try again.',
    },
  })
  expect((await request(app).get(address)).body).toMatchObject({ fullName: 'First edit', version: 2 })
})

test('an edit cannot change the country', async () => {
  const { address, form } = await openForm('country@example.com')

  const response = await request(app).put(address).send({ ...form, countryCode: 'JP' })

  expect(response.body).toMatchObject({ countryCode: 'US', version: 2 })
})

test('an edit cannot take the email of another employee', async () => {
  await openForm('taken@example.com')
  const { address, form } = await openForm('mine@example.com')

  const response = await request(app).put(address).send({ ...form, email: 'Taken@example.com' })

  expect(response.status).toBe(400)
  expect(response.body).toMatchObject({ error: { fields: { email: 'Another employee already uses this email' } } })
})

test('an edit without values gets a message for every field', async () => {
  const { address } = await openForm('empty@example.com')

  const response = await request(app).put(address).send({})

  expect(response.status).toBe(400)
  expect(response.body).toMatchObject({
    error: {
      fields: {
        version: 'Send the version that was opened',
        fullName: 'Enter the full name',
        email: 'Enter a valid email address',
        departmentId: 'Choose a department',
        jobTitleId: 'Choose a job title',
      },
    },
  })
})

test('an unknown employee cannot be edited', async () => {
  const { form } = await openForm('unknown@example.com')

  const response = await request(app).put('/api/employees/999').send(form)

  expect(response.status).toBe(404)
  expect(response.body).toMatchObject({ error: { message: 'This employee does not exist' } })
})
