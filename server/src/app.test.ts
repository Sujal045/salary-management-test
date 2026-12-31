import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import express from 'express'
import request from 'supertest'
import { afterAll, beforeAll, expect, test, vi } from 'vitest'
import { createApp } from './app.ts'
import { createEmptyTestDatabase } from './db/test-database.ts'
import { handleErrors } from './routes/errors.ts'

let webRoot: string
let app: ReturnType<typeof createApp>

beforeAll(async () => {
  webRoot = mkdtempSync(join(tmpdir(), 'web-'))
  writeFileSync(join(webRoot, 'index.html'), '<title>Built page</title>')
  app = createApp({ db: await createEmptyTestDatabase(), today: () => '2026-03-15', webRoot })
})

afterAll(() => {
  rmSync(webRoot, { recursive: true })
})

test('the health check says the service is up', async () => {
  const response = await request(app).get('/api/health')

  expect(response.status).toBe(200)
  expect(response.body).toEqual({ status: 'ok' })
})

test('the home address shows the built web page', async () => {
  const response = await request(app).get('/')

  expect(response.status).toBe(200)
  expect(response.text).toContain('Built page')
})

test('an unknown API address answers with an error in the shared format', async () => {
  const response = await request(app).get('/api/nothing-here')

  expect(response.status).toBe(404)
  expect(response.body).toEqual({ error: { code: 'not_found', message: 'There is nothing at this address' } })
})

test('an unexpected failure is logged, and its details are not sent to the browser', async () => {
  const log = vi.spyOn(console, 'error').mockImplementation(() => {})
  const brokenApp = express()
  brokenApp.get('/broken', () => {
    throw new Error('password=secret')
  })
  brokenApp.use(handleErrors)

  const response = await request(brokenApp).get('/broken')

  expect(response.status).toBe(500)
  expect(response.body).toEqual({
    error: { code: 'internal_error', message: 'Something went wrong. Please try again.' },
  })
  expect(log).toHaveBeenCalledWith(new Error('password=secret'))
  log.mockRestore()
})

test('an address inside the app gets the page, so a refresh works there too', async () => {
  const response = await request(app).get('/employees/42')

  expect(response.status).toBe(200)
  expect(response.text).toContain('Built page')
})
